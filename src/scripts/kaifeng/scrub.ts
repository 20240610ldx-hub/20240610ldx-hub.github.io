/** Two-tier progressive H.264 scrubber using WebCodecs.
 * Each GOP is independently decodable (1 GOP per Range page).
 * Loads the compact preview tier first, then upgrades silently to HD.
 * Never aborts in-flight Range requests on scroll; keeps a demand slot
 * plus one sequential background prefetch slot per tier. */
interface Index {
  width: number;
  height: number;
  fps?: number;
  description: number[];
  packets: Array<[offset: number, size: number, key: number, display: number]>;
}

interface Tier {
  rank: 1 | 2;
  src: string;
  width: number;
  height: number;
  fps: number;
  packets: Index['packets'];
  starts: number[];
  totalBytes: number;
  pages: Map<number, ArrayBuffer>;
  pageSizes: number[];
  loadedBytes: number;
  demandCtrl: AbortController | null;
  demandPage: number;
  prefetchCtrl: AbortController | null;
  prefetchPage: number;
  prefetchCursor: number;
  cache: Map<number, HTMLCanvasElement>;
  capacity: number;
  decoder: VideoDecoder;
  busy: boolean;
  decodingPage: number;
  closed: boolean;
  allDownloaded: boolean;
  hasFailed: boolean;
}

export async function scrubber(
  canvas: HTMLCanvasElement,
  src: string,
  previewSrc?: string,
  onError?: () => void,
  onProgress?: (ratio: number, done: boolean) => void,
) {
  if (!('VideoDecoder' in window)) throw Error('VideoDecoder unavailable');
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw Error('No display surface');

  const isMobile = matchMedia('(max-width:767px)').matches;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

  let target = -1;
  let displayed = -1;
  let displayedTier: 0 | 1 | 2 = 0;
  let direction = 1;
  let closed = false;
  let errored = false;
  let hdStarted = false;
  let preview: Tier | null = null;
  let hd: Tier | null = null;
  const hasPreview = Boolean(previewSrc && previewSrc !== src);

  function failAll() {
    if (closed || errored) return;
    errored = true;
    dispose();
    onError?.();
  }

  function reportProgress() {
    if (!onProgress) return;
    const pvFrac = !hasPreview
      ? 1
      : preview
        ? preview.allDownloaded
          ? 1
          : preview.totalBytes > 0
            ? Math.min(1, preview.loadedBytes / preview.totalBytes)
            : 0
        : hdStarted
          ? 1
          : 0;
    const hdFrac = hd
      ? hd.allDownloaded
        ? 1
        : hd.totalBytes > 0
          ? Math.min(1, hd.loadedBytes / hd.totalBytes)
          : 0
      : 0;
    const ratio = hasPreview ? 0.2 * pvFrac + 0.8 * hdFrac : hdFrac;
    const done = Boolean(hd && hd.allDownloaded);
    onProgress(done ? 1 : Math.min(0.99, ratio), done);
  }

  function pageOf(t: Tier, frameIndex: number): number {
    if (frameIndex < 0) return 0;
    if (frameIndex >= t.packets.length) return t.starts.length - 2;
    const idx = t.starts.findIndex((start) => start > frameIndex) - 1;
    return Math.max(0, Math.min(t.starts.length - 2, idx));
  }

  function cacheSlot(t: Tier, i: number): HTMLCanvasElement {
    const existing = t.cache.get(i);
    if (existing) return existing;
    if (t.cache.size >= t.capacity) {
      let far = -1;
      let farScore = -1;
      for (const k of t.cache.keys()) {
        const score = Math.abs(k - target) + (direction * (k - target) < 0 ? t.capacity : 0);
        if (score > farScore) {
          farScore = score;
          far = k;
        }
      }
      if (far >= 0) {
        const slot = t.cache.get(far)!;
        t.cache.delete(far);
        return slot;
      }
    }
    const slot = document.createElement('canvas');
    slot.width = t.width;
    slot.height = t.height;
    return slot;
  }

  function drawFrame(frame: HTMLCanvasElement, i: number, rank: 1 | 2) {
    if (closed) return;
    if (i === displayed && rank < displayedTier) return;
    if (canvas.width !== frame.width || canvas.height !== frame.height) {
      canvas.width = frame.width;
      canvas.height = frame.height;
    }
    ctx!.drawImage(frame, 0, 0);
    displayed = i;
    displayedTier = rank;
    canvas.dataset.frame = String(i);
  }

  function paint(i: number) {
    if (closed || i < 0) return;

    // 1. Exact frame match: prefer HD over preview.
    const hdExact = hd && !hd.closed ? hd.cache.get(i) : undefined;
    if (hdExact) {
      if (i !== displayed || displayedTier < 2) drawFrame(hdExact, i, 2);
      return;
    }
    const pvExact = preview && !preview.closed ? preview.cache.get(i) : undefined;
    if (pvExact) {
      if (i !== displayed || displayedTier < 1) drawFrame(pvExact, i, 1);
      return;
    }

    // 2. Nearest-frame fallback across HD (preferred) then preview.
    let bestFrame: HTMLCanvasElement | null = null;
    let bestIndex = -1;
    let bestTier: 0 | 1 | 2 = 0;
    let bestDist = displayed >= 0 ? Math.abs(displayed - i) : Infinity;

    const consider = (t: Tier | null) => {
      if (!t || t.closed) return;
      for (const [k, slot] of t.cache) {
        const d = Math.abs(k - i);
        if (d < bestDist || (d === bestDist && t.rank > bestTier && k === displayed)) {
          bestDist = d;
          bestIndex = k;
          bestTier = t.rank;
          bestFrame = slot;
        }
      }
    };

    consider(hd);
    consider(preview);

    if (bestFrame && (bestIndex !== displayed || bestTier > displayedTier)) {
      drawFrame(bestFrame, bestIndex, bestTier as 1 | 2);
    }
  }

  function advancePrefetch(t: Tier) {
    if (closed || t.closed || t.hasFailed || t.allDownloaded || t.prefetchCtrl) return;
    if (saveData && t.pages.size > 0) return;
    const totalPages = t.starts.length - 1;
    while (t.prefetchCursor < totalPages) {
      const p = t.prefetchCursor++;
      if (!t.pages.has(p) && t.demandPage !== p) {
        void fetchPage(t, p, 'prefetch');
        return;
      }
    }
    if (t.pages.size >= totalPages) {
      t.allDownloaded = true;
      reportProgress();
      if (t.rank === 1) void startHD();
    }
  }

  function scheduleFetches(t: Tier) {
    if (closed || t.closed || t.hasFailed) return;
    const totalPages = t.starts.length - 1;
    if (t.pages.size >= totalPages) {
      if (!t.allDownloaded) {
        t.allDownloaded = true;
        reportProgress();
        if (t.rank === 1) void startHD();
      }
      return;
    }

    // Demand slot: always prioritize the page containing target (or page 0).
    const wantedPage = target >= 0 ? pageOf(t, target) : 0;
    if (!t.demandCtrl && !t.pages.has(wantedPage) && t.prefetchPage !== wantedPage) {
      void fetchPage(t, wantedPage, 'demand');
    }

    // Sequential background prefetch slot (never aborted on scroll).
    advancePrefetch(t);
  }

  async function fetchPage(t: Tier, page: number, slot: 'demand' | 'prefetch') {
    const totalPages = t.starts.length - 1;
    if (closed || t.closed || t.hasFailed || page < 0 || page >= totalPages) return;
    if (t.pages.has(page)) return;
    if (t.demandPage === page || t.prefetchPage === page) return;

    const ctrl = new AbortController();
    if (slot === 'demand') {
      t.demandCtrl = ctrl;
      t.demandPage = page;
    } else {
      t.prefetchCtrl = ctrl;
      t.prefetchPage = page;
    }

    const start = t.packets[t.starts[page]][0];
    const [lastOffset, lastSize] = t.packets[t.starts[page + 1] - 1];
    const end = lastOffset + lastSize - 1;
    const expectedLen = end - start + 1;

    try {
      const r = await fetch(t.src, {
        headers: { Range: `bytes=${start}-${end}` },
        signal: ctrl.signal,
      });
      if (r.status !== 206 || !r.headers.get('Content-Range')?.startsWith(`bytes ${start}-${end}/`)) {
        void r.body?.cancel();
        throw Error('Range unsupported');
      }
      const bytes = await r.arrayBuffer();
      if (closed || t.closed || ctrl.signal.aborted) return;
      if (bytes.byteLength !== expectedLen) throw Error('Incomplete range');
      if (!t.pages.has(page)) {
        t.pages.set(page, bytes);
        t.loadedBytes += expectedLen;
      }
      if (t.pages.size >= totalPages) {
        t.allDownloaded = true;
      }
      reportProgress();
      if (t.rank === 1 && t.allDownloaded) void startHD();
      decodeTier(t);
    } catch {
      if (ctrl.signal.aborted || closed || t.closed) return;
      handleTierFailure(t);
    } finally {
      if (slot === 'demand' && t.demandCtrl === ctrl) {
        t.demandCtrl = null;
        t.demandPage = -1;
      } else if (slot === 'prefetch' && t.prefetchCtrl === ctrl) {
        t.prefetchCtrl = null;
        t.prefetchPage = -1;
      }
      if (!closed && !t.closed && !t.hasFailed) {
        scheduleFetches(t);
      }
    }
  }

  function closeTier(t: Tier | null) {
    if (!t || t.closed) return;
    t.closed = true;
    t.demandCtrl?.abort();
    t.prefetchCtrl?.abort();
    t.demandCtrl = null;
    t.prefetchCtrl = null;
    t.demandPage = -1;
    t.prefetchPage = -1;
    for (const slot of t.cache.values()) {
      slot.width = 0;
      slot.height = 0;
    }
    t.cache.clear();
    t.pages.clear();
    if (t.decoder.state !== 'closed') {
      try {
        t.decoder.close();
      } catch {
        // Ignore decoder close errors during teardown.
      }
    }
  }

  function handleTierFailure(t: Tier) {
    if (closed || t.hasFailed) return;
    t.hasFailed = true;
    closeTier(t);
    if (t.rank === 1) {
      preview = null;
      reportProgress();
      void startHD();
    } else {
      hd = null;
      failAll();
    }
  }

  function decodeTier(t: Tier | null) {
    if (!t || closed || t.closed || t.hasFailed || target < 0 || target >= t.packets.length) return;
    scheduleFetches(t);
    if (t.busy) return;

    // If exact target is already cached for this tier, check a small lookahead GOP.
    let at = target;
    if (t.cache.has(at)) {
      if (t.rank >= displayedTier || displayed !== at) paint(target);
      const next = target + direction * 4;
      if (next < 0 || next >= t.packets.length) return;
      if (t.cache.has(next)) return;
      at = next;
    }

    const p = pageOf(t, at);
    const bytes = t.pages.get(p);
    if (!bytes) return;

    // Decode the entire GOP containing `at`.
    let startIdx = t.starts[p];
    const endIdx = t.starts[p + 1];
    const base = t.packets[startIdx][0];
    t.busy = true;
    t.decodingPage = p;
    try {
      while (startIdx < endIdx) {
        const [offset, size, key, display] = t.packets[startIdx];
        t.decoder.decode(
          new EncodedVideoChunk({
            type: key ? 'key' : 'delta',
            timestamp: Math.round((display * 1e6) / t.fps),
            data: new Uint8Array(bytes, offset - base, size),
          }),
        );
        startIdx++;
      }
      t.decoder
        .flush()
        .then(() => {
          t.busy = false;
          t.decodingPage = -1;
          if (closed || t.closed || t.hasFailed || target < 0) return;
          paint(target);
          // Continue decoding if target moved to another GOP during flush.
          const wantedPage = pageOf(t, target);
          if (!t.cache.has(target) && wantedPage !== p) {
            decodeTier(t);
          }
        })
        .catch(() => {
          if (!closed && !t.closed) handleTierFailure(t);
        });
    } catch {
      handleTierFailure(t);
    }
  }

  async function createTier(tierSrc: string, rank: 1 | 2): Promise<Tier> {
    const response = await fetch(tierSrc.replace(/\.mp4$/, '.json'));
    if (!response.ok) throw Error(`No frame index for ${tierSrc}`);
    const index: Index = await response.json();
    const { width, height, description, packets } = index;
    const fps = index.fps ?? 30;
    const codec = 'avc1.' + description.slice(1, 4).map((v) => v.toString(16).padStart(2, '0')).join('');
    const config: VideoDecoderConfig = {
      codec,
      description: new Uint8Array(description),
      optimizeForLatency: true,
    };
    const support = await VideoDecoder.isConfigSupported(config);
    if (!support.supported) throw Error(`AVC decoder unavailable for ${codec}`);

    // 1 GOP per page.
    const starts: number[] = [];
    packets.forEach((packet, i) => {
      if (packet[2]) starts.push(i);
    });
    starts.push(packets.length);
    if (starts[0] !== 0) throw Error('Missing first keyframe');

    const pageSizes: number[] = [];
    let totalBytes = 0;
    for (let p = 0; p < starts.length - 1; p++) {
      const start = packets[starts[p]][0];
      const [lastOffset, lastSize] = packets[starts[p + 1] - 1];
      const size = lastOffset + lastSize - start;
      pageSizes.push(size);
      totalBytes += size;
    }

    const capacity = rank === 2 ? (isMobile ? 12 : 24) : 24;
    let tier!: Tier;

    const decoder = new VideoDecoder({
      output(frame) {
        const i = Math.round((frame.timestamp * fps) / 1e6);
        try {
          if (closed || tier.closed || target < 0) return;
          const slot = cacheSlot(tier, i);
          slot.getContext('2d', { alpha: false })!.drawImage(frame, 0, 0);
          tier.cache.set(i, slot);
          if (i === target) {
            paint(target);
          } else if (displayed < 0) {
            paint(target);
          }
        } finally {
          frame.close();
        }
      },
      error() {
        handleTierFailure(tier);
      },
    });
    decoder.configure(config);

    tier = {
      rank,
      src: tierSrc,
      width,
      height,
      fps,
      packets,
      starts,
      totalBytes,
      pages: new Map(),
      pageSizes,
      loadedBytes: 0,
      demandCtrl: null,
      demandPage: -1,
      prefetchCtrl: null,
      prefetchPage: -1,
      prefetchCursor: 0,
      cache: new Map(),
      capacity,
      decoder,
      busy: false,
      decodingPage: -1,
      closed: false,
      allDownloaded: false,
      hasFailed: false,
    };
    return tier;
  }

  async function startHD() {
    if (closed || hdStarted) return;
    hdStarted = true;
    try {
      const t = await createTier(src, 2);
      if (closed) {
        closeTier(t);
        return;
      }
      hd = t;
      reportProgress();
      if (target >= 0) {
        decodeTier(hd);
      } else {
        scheduleFetches(hd);
      }
    } catch {
      failAll();
    }
  }

  // Boot: load preview first (if provided), otherwise go straight to HD.
  if (hasPreview && previewSrc) {
    try {
      const t = await createTier(previewSrc, 1);
      if (closed) {
        closeTier(t);
      } else {
        preview = t;
        reportProgress();
        scheduleFetches(preview);
      }
    } catch {
      preview = null;
      await startHD();
    }
  } else {
    await startHD();
  }

  if (!preview && !hd) {
    throw Error('Unable to initialize scrubber');
  }

  function clearCache(t: Tier | null) {
    if (!t || t.closed) return;
    for (const slot of t.cache.values()) {
      slot.width = 0;
      slot.height = 0;
    }
    t.cache.clear();
  }

  function hide() {
    target = -1;
    displayed = -1;
    displayedTier = 0;
    delete canvas.dataset.frame;
    // Free decoded RGBA surfaces, but preserve downloaded byte pages and
    // let sequential background prefetch finish for instant return.
    clearCache(preview);
    clearCache(hd);
  }

  function dispose() {
    closed = true;
    target = -1;
    displayed = -1;
    displayedTier = 0;
    delete canvas.dataset.frame;
    closeTier(preview);
    closeTier(hd);
    preview = null;
    hd = null;
  }

  return {
    hide,
    dispose,
    get frame() {
      return displayed;
    },
    seek(i: number) {
      if (closed) return;
      const maxLen = Math.max(hd?.packets.length ?? 0, preview?.packets.length ?? 0);
      const clamped = maxLen > 0 ? Math.max(0, Math.min(maxLen - 1, i)) : Math.max(0, i);
      if (clamped === target) return;
      direction = clamped >= target ? 1 : -1;
      target = clamped;
      paint(clamped);
      if (hd && !hd.closed) decodeTier(hd);
      if (preview && !preview.closed) {
        // Skip decoding preview GOPs once HD already has the exact target frame.
        if (!hd?.cache.has(clamped)) decodeTier(preview);
        else scheduleFetches(preview);
      }
    },
  };
}
