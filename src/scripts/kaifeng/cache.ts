/** Persistent browser cache (Cache Storage) and single-stream progressive
 * fetcher for the Kaifeng opening film.
 * Bypasses GitHub Pages' 10-minute Cache-Control max-age so returning visitors
 * and visitors arriving on other pages play locally with zero stalling. */
export const CACHE_NAME = 'kaifeng-film-v3';

export const KAIFENG_MEDIA = [
  '/kaifeng/aperture.json',
  '/kaifeng/aperture.mp4',
] as const;

type NetworkInfo = { saveData?: boolean; effectiveType?: string };

let cachePromise: Promise<Cache | null> | null = null;

function openCache(): Promise<Cache | null> {
  if (typeof window === 'undefined' || typeof caches === 'undefined') {
    return Promise.resolve(null);
  }
  if (!cachePromise) {
    cachePromise = (async () => {
      try {
        const cache = await caches.open(CACHE_NAME);
        // Best-effort cleanup of superseded kaifeng-film-* versions.
        try {
          const keys = await caches.keys();
          await Promise.all(
            keys
              .filter((key) => key.startsWith('kaifeng-film-') && key !== CACHE_NAME)
              .map((key) => caches.delete(key)),
          );
        } catch {
          // Ignore cleanup errors.
        }
        return cache;
      } catch {
        return null;
      }
    })();
  }
  return cachePromise;
}

export async function fetchCachedJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const cache = await openCache();
  if (cache) {
    try {
      const hit = await cache.match(url);
      if (hit) return (await hit.json()) as T;
    } catch {
      // Fall through to network fetch.
    }
  }
  const resp = await fetch(url, { signal });
  if (!resp.ok) throw Error(`Failed to fetch ${url}: ${resp.status}`);
  if (cache) {
    try {
      await cache.put(url, resp.clone());
    } catch {
      // Quota or private-mode restriction; continue with response body.
    }
  }
  return (await resp.json()) as T;
}

async function saveVideoToCache(cache: Cache | null, url: string, blob: Blob, byteLength: number) {
  if (!cache) return;
  try {
    await cache.put(
      url,
      new Response(blob, {
        status: 200,
        headers: {
          'Content-Type': 'video/mp4',
          'Content-Length': String(byteLength),
        },
      }),
    );
  } catch {
    // Quota exceeded or private mode; skip persisting.
  }
}

export async function streamCachedVideo(
  url: string,
  totalHint: number,
  callbacks: {
    onBytes: (buf: Uint8Array, loaded: number, total: number) => void;
    onComplete: (buf: Uint8Array, blob: Blob) => void;
  },
  signal?: AbortSignal,
): Promise<void> {
  const cache = await openCache();
  if (cache) {
    try {
      const hit = await cache.match(url);
      if (hit) {
        const ab = await hit.arrayBuffer();
        if (signal?.aborted) return;
        const buf = new Uint8Array(ab);
        callbacks.onBytes(buf, buf.byteLength, buf.byteLength);
        callbacks.onComplete(buf, new Blob([ab], { type: 'video/mp4' }));
        return;
      }
    } catch {
      // Fall through to network stream.
    }
  }

  const resp = await fetch(url, { signal });
  if (!resp.ok) throw Error(`Failed to fetch ${url}: ${resp.status}`);
  const headerLen = Number(resp.headers.get('Content-Length')) || 0;
  const total = headerLen || totalHint;

  if (!resp.body || typeof resp.body.getReader !== 'function') {
    const ab = await resp.arrayBuffer();
    if (signal?.aborted) return;
    const buf = new Uint8Array(ab);
    const blob = new Blob([ab], { type: 'video/mp4' });
    void saveVideoToCache(cache, url, blob, buf.byteLength);
    callbacks.onBytes(buf, buf.byteLength, buf.byteLength);
    callbacks.onComplete(buf, blob);
    return;
  }

  const reader = resp.body.getReader();
  let buf = new Uint8Array(Math.max(total, 65536));
  let loaded = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (signal?.aborted) {
        void reader.cancel();
        return;
      }
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      if (loaded + value.byteLength > buf.length) {
        const nextSize = Math.max(buf.length * 2, loaded + value.byteLength);
        const grown = new Uint8Array(nextSize);
        grown.set(buf.subarray(0, loaded), 0);
        buf = grown;
      }
      buf.set(value, loaded);
      loaded += value.byteLength;
      callbacks.onBytes(buf, loaded, Math.max(total, loaded));
    }
  } finally {
    reader.releaseLock();
  }

  if (signal?.aborted) return;
  const finalBuf = loaded === buf.length ? buf : buf.slice(0, loaded);
  const blob = new Blob([finalBuf], { type: 'video/mp4' });
  void saveVideoToCache(cache, url, blob, finalBuf.byteLength);
  callbacks.onComplete(finalBuf, blob);
}

let prefetchScheduled = false;

export function prefetchKaifengFilm(): void {
  if (prefetchScheduled) return;
  if (typeof window === 'undefined' || typeof caches === 'undefined') return;
  const conn = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') return;
  if (location.pathname.includes('/research/kaifeng')) return;
  prefetchScheduled = true;

  const run = async () => {
    const cache = await openCache();
    if (!cache) return;
    for (const url of KAIFENG_MEDIA) {
      try {
        if (await cache.match(url)) continue;
        const resp = await fetch(url);
        if (!resp.ok) return;
        await cache.put(url, resp);
      } catch {
        return;
      }
    }
  };

  const schedule = () => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof win.requestIdleCallback === 'function') {
      win.requestIdleCallback(() => void run(), { timeout: 2500 });
    } else {
      window.setTimeout(() => void run(), 1800);
    }
  };

  if (document.readyState === 'complete') {
    schedule();
  } else {
    window.addEventListener('load', schedule, { once: true });
  }
}
