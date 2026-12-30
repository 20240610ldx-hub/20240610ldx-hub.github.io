/**
 * Client-side controller for the "源码与改稿" Claude Code × Solarized workbench.
 * Drives two live stages right beside the code:
 *   1) Machine stage: live glyphs.ts + machine.ts with 2×3 cell microscope & clip bar
 *   2) Landscape stage: live shanhai.js with 60fps cropped rebuilds, sprite editing, and decide() branch tracing
 */
import { apart, chooser, crisp, measure } from "./glyphs";
import {
  BENCH_CAMERAS,
  BENCH_FILES,
  BENCH_HUNKS,
  CARD_TO_MODULE,
  DEFAULT_CLOUD_CHARS,
  DEFAULT_RAMP,
  DEFAULT_SHAPES,
  SOURCE_MODULES,
  type CameraId,
  type FileId,
  type HunkId,
  type SourceModuleId,
  type StageMode,
} from "./bench-files";
import { DEFAULT_ENGINE, type MachineHandle } from "./machine";
import { DEFAULT_MODS, PART, shanhai } from "./shanhai.js";
import { FIXED, type Sky } from "./sky";

export interface BenchOptions {
  family: string;
  mainArt: any;
  machine: MachineHandle;
  isNight: () => boolean;
  getSky: () => Sky;
  onSyncScroll?: () => void;
}

export interface BenchHandle {
  syncSky: (night: boolean, sky: Sky) => void;
  focusHunk: (hunkId: HunkId) => void;
  inspectCell: (col: number, row: number) => void;
}

const P = PART as Record<string, number>;
const BRANCH_LABEL: Record<string, [string, string]> = {
  water: ["河", "water"],
  shore: ["水边", "shore"],
  flood: ["滩地", "flats"],
  field: ["田", "field"],
  sky: ["天", "sky"],
  hill: ["山", "hill"],
  black: ["浓墨近岸", "solid bank"],
  dark: ["近岸暗部", "dark bank"],
  ground: ["岸上", "ground"],
};

export function initBench(root: HTMLElement, opts: BenchOptions): BenchHandle {
  const { family, mainArt, machine, isNight, getSky, onSyncScroll } = opts;
  const zh = document.documentElement.lang.startsWith("zh");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const cb = root.querySelector<HTMLElement>(".cb")!;
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector(s) as T;
  const $$ = <T extends HTMLElement = HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));

  // ---------------------------------------------------------------- state
  let activeFile: FileId = "glyphs";
  let stageMode: StageMode = "machine";
  let solPinned = false;
  let stageNight = isNight();
  let activeCam: CameraId = "peak";
  let activeSprite: "boat" | "ox" = "boat";
  let started = false;
  let statusTimer = 0;

  const engine = { ...DEFAULT_ENGINE, cellWidth: 0.6 };
  const mods = { ...DEFAULT_MODS, boatLines: null as string[] | null, oxLines: null as string[] | null };
  const defaults = mainArt.defaultSprites() as { boat: string[]; draftBoat: string[]; ox: string[] };
  const reverted = new Set<HunkId>();

  const say = (msg: string) => {
    const el = $("[data-bench-status]");
    el.textContent = msg;
    clearTimeout(statusTimer);
    if (msg) statusTimer = window.setTimeout(() => (el.textContent = ""), 3600);
  };

  // ---------------------------------------------------------------- Solarized theme
  const setSol = (mode: "light" | "dark", manual = false) => {
    if (manual) solPinned = true;
    cb.dataset.sol = mode;
    $$<HTMLButtonElement>("[data-sol-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.solSet === mode)));
  };
  $$<HTMLButtonElement>("[data-sol-set]").forEach((b) =>
    b.addEventListener("click", () => setSol(b.dataset.solSet as "light" | "dark", true)),
  );
  setSol(isNight() ? "dark" : "light", false);

  // ---------------------------------------------------------------- dirty indicators
  const updateDirty = () => {
    const dirtyFiles = new Set<FileId>();
    const hunkDirty: Record<HunkId, boolean> = {
      "shape-match": reverted.has("shape-match") || engine.flatSpan !== 1.5,
      clip: reverted.has("clip") || engine.clipLo !== 0.015 || engine.clipHi !== 0.985,
      cloud: reverted.has("cloud") || mods.cloudChars !== DEFAULT_CLOUD_CHARS,
      hill: reverted.has("hill"),
      sail: reverted.has("sail") || mods.boatLines !== null || mods.oxLines !== null,
      bank: reverted.has("bank"),
    };
    if (engine.ramp !== DEFAULT_RAMP || engine.shapes !== DEFAULT_SHAPES || engine.crispBy !== 1.6 || hunkDirty["shape-match"]) {
      dirtyFiles.add("glyphs");
    }
    if (hunkDirty.clip || Math.abs(engine.cellWidth - 0.6) > 0.005) dirtyFiles.add("machine");
    if (mods.seed !== DEFAULT_MODS.seed || mods.shade !== 1 || mods.mist !== 1 || mods.waterDensity !== 1) dirtyFiles.add("decide");
    (["cloud", "hill", "sail", "bank"] as HunkId[]).forEach((id) => {
      if (hunkDirty[id]) dirtyFiles.add("redone");
    });

    $$("[data-dirty-dot]").forEach((el) => el.toggleAttribute("data-on", dirtyFiles.has(el.dataset.dirtyDot as FileId)));
    $$("[data-hunk-dot]").forEach((el) => el.toggleAttribute("data-on", !!hunkDirty[el.dataset.hunkDot as HunkId]));
    const count = dirtyFiles.size;
    const badge = $("[data-dirty-count]");
    badge.hidden = count === 0;
    badge.textContent = zh ? `已改 ${count} 处` : `${count} modified`;
  };

  // ---------------------------------------------------------------- file & stage switching
  let spyLockedUntil = 0;
  const setStageMode = (mode: StageMode, manual = false) => {
    if (manual) spyLockedUntil = performance.now() + 900;
    stageMode = mode;
    cb.dataset.stageMode = mode;
    $$<HTMLButtonElement>("[data-stage-btn]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.stageBtn === mode)));
    $$<HTMLElement>("[data-stage-pane]").forEach((p) => (p.hidden = p.dataset.stagePane !== mode));
    if (started) {
      if (mode === "machine") {
        cancelAnimationFrame(landRaf);
        renderMachineStage();
      } else {
        drawLandFrame();
        startLandLoop();
      }
    }
  };
  $$<HTMLButtonElement>("[data-stage-btn]").forEach((b) => b.addEventListener("click", () => setStageMode(b.dataset.stageBtn as StageMode, true)));

  const setFileExpanded = (id: FileId, expanded: boolean) => {
    const body = root.querySelector<HTMLElement>(`[data-file-body="${id}"]`);
    const toggle = root.querySelector<HTMLButtonElement>(`[data-fold-file="${id}"]`);
    if (body) body.hidden = !expanded;
    if (toggle) toggle.setAttribute("aria-expanded", String(expanded));
  };
  $$<HTMLButtonElement>("[data-fold-file]").forEach((b) =>
    b.addEventListener("click", () => {
      const id = b.dataset.foldFile as FileId;
      const expanded = b.getAttribute("aria-expanded") === "true";
      setFileExpanded(id, !expanded);
    }),
  );

  const highlightFile = (id: FileId) => {
    activeFile = id;
    cb.dataset.activeFile = id;
    $$<HTMLButtonElement>("[data-file-btn]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fileBtn === id)));
    $$<HTMLElement>("[data-file-panel]").forEach((p) => p.toggleAttribute("data-active", p.dataset.filePanel === id));
  };

  const setFile = (id: FileId, scrollToCard = true, focusStage = true) => {
    spyLockedUntil = performance.now() + 900;
    setFileExpanded(id, true);
    highlightFile(id);
    const meta = BENCH_FILES.find((f) => f.id === id)!;
    if (focusStage) {
      if (meta.defaultCamera) setCamera(meta.defaultCamera);
      setStageMode(meta.stageMode);
    }
    if (scrollToCard) {
      root.querySelector(`[data-file-panel="${id}"]`)?.scrollIntoView({ block: "start", behavior: still.matches ? "auto" : "smooth" });
    }
  };
  $$<HTMLButtonElement>("[data-file-btn]").forEach((b) => b.addEventListener("click", () => setFile(b.dataset.fileBtn as FileId, true, true)));

  // Interaction-spy: clicking or focusing inside a stacked file card activates it and its live stage
  $$<HTMLElement>("[data-file-panel]").forEach((panel) => {
    const id = panel.dataset.filePanel as FileId;
    const onInteract = () => {
      if (activeFile === id) return;
      highlightFile(id);
      const meta = BENCH_FILES.find((f) => f.id === id)!;
      if (meta.stageMode !== stageMode) setStageMode(meta.stageMode);
    };
    panel.addEventListener("pointerdown", onInteract);
    panel.addEventListener("focusin", onInteract);
  });

  // Scroll-spy: as the reader scrolls across stacked cards, automatically sync active file & live stage
  const spy = new IntersectionObserver(
    (entries) => {
      if (performance.now() < spyLockedUntil) return;
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (!visible.length) return;
      const id = (visible[0].target as HTMLElement).dataset.filePanel as FileId;
      if (id === activeFile) return;
      highlightFile(id);
      const meta = BENCH_FILES.find((f) => f.id === id)!;
      if (meta.stageMode !== stageMode) setStageMode(meta.stageMode);
    },
    { rootMargin: "-28% 0px -52% 0px", threshold: [0, 0.25, 0.5] },
  );
  $$<HTMLElement>("[data-file-panel]").forEach((panel) => spy.observe(panel));

  // Folded context rows
  $$<HTMLButtonElement>("[data-fold]").forEach((b) =>
    b.addEventListener("click", () => {
      const target = $(`[data-folded="${b.dataset.fold}"]`);
      const next = target.hidden;
      target.hidden = !next;
      b.setAttribute("aria-expanded", String(next));
    }),
  );

  // ---------------------------------------------------------------- MACHINE LIVE STAGE
  const mCanvas = $<HTMLCanvasElement>("[data-bench-machine]");
  const mCtx = mCanvas.getContext("2d")!;
  const microEl = $("[data-bench-micro]");
  const histBand = $("[data-hist-band]");
  const histLo = $("[data-hist-lo]");
  const histHi = $("[data-hist-hi]");

  let picMode: "current" | "moon" | string = "current";
  let loadedImg: HTMLImageElement | null = null;
  let lastGrid: { cols: number; rows: number; cw: number; ch: number; sixth: Float32Array; shapes: ReturnType<typeof measure>; pick: ReturnType<typeof chooser> } | null = null;

  const moonCanvas = (() => {
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 180;
    const g = c.getContext("2d")!;
    g.fillStyle = "#161614";
    g.fillRect(0, 0, 320, 180);
    g.strokeStyle = "#f4f2ea";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(178, 56, 36, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = "#161614";
    g.beginPath();
    g.moveTo(0, 180);
    for (let x = 0; x <= 320; x += 4) {
      const u = x / 13;
      const y = 166 - 92 * Math.exp(-(((u - 7) / 3.8) ** 2)) - 60 * Math.exp(-(((u - 16.8) / 3.2) ** 2)) + 2.5 * Math.sin(u * 1.2);
      g.lineTo(x, y);
    }
    g.lineTo(320, 180);
    g.closePath();
    g.fill();
    g.stroke();
    return c;
  })();

  const activeSource = (): { src: CanvasImageSource; sw: number; sh: number; dark: boolean } | null => {
    if (picMode === "moon") return { src: moonCanvas, sw: moonCanvas.width, sh: moonCanvas.height, dark: true };
    if (picMode === "current") {
      const cur = machine.getPicture();
      if (cur.src) return { src: cur.src, sw: cur.sw, sh: cur.sh, dark: cur.ink !== "paper" };
    }
    if (loadedImg) return { src: loadedImg, sw: loadedImg.naturalWidth, sh: loadedImg.naturalHeight, dark: true };
    return { src: moonCanvas, sw: moonCanvas.width, sh: moonCanvas.height, dark: true };
  };

  const updateHistBar = () => {
    const lo = engine.noClip ? 0 : engine.clipLo;
    const hi = engine.noClip ? 1 : engine.clipHi;
    histBand.style.left = `${lo * 100}%`;
    histBand.style.width = `${Math.max(2, (hi - lo) * 100)}%`;
    histLo.style.left = `${lo * 100}%`;
    histHi.style.left = `${hi * 100}%`;
  };

  const mSmall = document.createElement("canvas");
  const mSmallCtx = mSmall.getContext("2d", { willReadFrequently: true })!;
  const renderMachineStage = () => {
    updateHistBar();
    if (!started || stageMode !== "machine") return;
    const pic = activeSource();
    if (!pic) return;
    const cols = 80;
    const rows = Math.max(10, Math.min(54, Math.round((cols * pic.sh) / pic.sw / 2)));
    const K = 2;
    mSmall.width = cols * 2 * K;
    mSmall.height = rows * 3 * K;
    mSmallCtx.fillStyle = "#fff";
    mSmallCtx.fillRect(0, 0, mSmall.width, mSmall.height);
    mSmallCtx.drawImage(pic.src, 0, 0, pic.sw, pic.sh, 0, 0, mSmall.width, mSmall.height);
    const data = mSmallCtx.getImageData(0, 0, mSmall.width, mSmall.height).data;
    const n = mSmall.width * mSmall.height;
    const L = new Float32Array(n);
    for (let i = 0; i < n; i++) L[i] = (0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]) / 255;
    let lo = 0, hi = 1;
    if (!engine.noClip) {
      const sorted = Float32Array.from(L).sort();
      lo = sorted[Math.floor(n * Math.max(0, Math.min(0.45, engine.clipLo)))];
      hi = sorted[Math.min(n - 1, Math.floor(n * Math.max(0.55, Math.min(1, engine.clipHi))))];
    }
    const span = Math.max(0.12, hi - lo);
    const paperInk = cb.dataset.sol === "light" && picMode !== "moon" && !pic.dark;
    for (let i = 0; i < n; i++) {
      const x = Math.max(0, Math.min(1, (L[i] - lo) / span));
      const y = Math.max(0, Math.min(1, (x - 0.5) * 1.25 + 0.5));
      L[i] = paperInk ? 1 - y : y;
    }

    const dpr = Math.min(2, devicePixelRatio || 1);
    const cssW = Math.max(260, mCanvas.parentElement!.clientWidth || 340);
    const W = Math.round(cssW * dpr);
    const cw = W / cols;
    const ch = cw * 2;
    const H = Math.round(ch * rows);
    mCanvas.width = W;
    mCanvas.height = H;
    mCtx.fillStyle = paperInk ? "#fdf6e3" : "#161614";
    mCtx.fillRect(0, 0, W, H);
    const fill = 1 / Math.max(0.35, engine.cellWidth);
    const shapes = measure(family, 600, 2, fill, engine.shapes);
    const flatSpan = reverted.has("shape-match") ? 99 : engine.flatSpan;
    const pick = chooser(shapes, engine.ramp, flatSpan);
    mCtx.font = `600 ${cw * fill}px ${family}`;
    mCtx.textAlign = "center";
    const sixth = new Float32Array(cols * 2 * rows * 3);
    const v = new Float32Array(6);
    const base = cw * fill * 0.36;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        v.fill(0);
        let R = 0, G = 0, B = 0;
        for (let y = 0; y < 3 * K; y++) {
          for (let x = 0; x < 2 * K; x++) {
            const idx = (r * 3 * K + y) * mSmall.width + c * 2 * K + x;
            v[Math.floor(y / K) * 2 + Math.floor(x / K)] += L[idx] / (K * K);
            if (!paperInk && picMode !== "moon") {
              R += data[idx * 4];
              G += data[idx * 4 + 1];
              B += data[idx * 4 + 2];
            }
          }
        }
        const mean = (v[0] + v[1] + v[2] + v[3] + v[4] + v[5]) / 6;
        for (let i = 0; i < 6; i++) sixth[(r * 3 + (i >> 1)) * cols * 2 + c * 2 + (i & 1)] = v[i];
        const chOut = flatSpan >= 50 ? pick.tone(v) : pick.shape(crisp(v, engine.crispBy));
        if (chOut === " ") continue;
        if (!paperInk && picMode !== "moon") {
          const mx = Math.max(R, G, B, 1);
          const up = (Math.max(0.5, Math.min(1, 0.45 + mean)) * 255) / mx;
          mCtx.fillStyle = `rgb(${Math.round(R * up)},${Math.round(G * up)},${Math.round(B * up)})`;
        } else {
          mCtx.fillStyle = paperInk ? "#073642" : "#eee8d5";
        }
        mCtx.globalAlpha = 0.5 + 0.5 * Math.min(1, mean * 1.5);
        mCtx.fillText(chOut, (c + 0.5) * cw, (r + 0.5) * ch + base);
      }
    }
    mCtx.globalAlpha = 1;
    lastGrid = { cols, rows, cw, ch, sixth, shapes, pick };
  };

  const inspectCell = (e: PointerEvent) => {
    if (!lastGrid) return;
    const rect = mCanvas.getBoundingClientRect();
    const c = Math.max(0, Math.min(lastGrid.cols - 1, Math.floor(((e.clientX - rect.left) / rect.width) * lastGrid.cols)));
    const r = Math.max(0, Math.min(lastGrid.rows - 1, Math.floor(((e.clientY - rect.top) / rect.height) * lastGrid.rows)));
    const v = new Float32Array(6);
    for (let i = 0; i < 6; i++) v[i] = lastGrid.sixth[(r * 3 + (i >> 1)) * lastGrid.cols * 2 + c * 2 + (i & 1)];
    const vc = crisp(Float32Array.from(v), engine.crispBy);
    const toneOnly = reverted.has("shape-match");
    const chosen = toneOnly ? lastGrid.pick.tone(v) : lastGrid.pick.shape(vc);
    const top = lastGrid.shapes
      .map((s) => ({ s, e: Math.sqrt(apart(s.v, vc)) }))
      .sort((a, b) => a.e - b.e)
      .slice(0, 4);
    const esc = (s: string) => (s === " " ? (zh ? "空" : "sp") : s.replace(/&/g, "&amp;").replace(/</g, "&lt;"));
    const six = `<span class="cb-m-six">${Array.from(vc, (x) => `<i style="--v:${x.toFixed(2)}"></i>`).join("")}</span>`;
    microEl.innerHTML = `<div class="cb-m-row">${six}<span class="cb-m-cands">${
      toneOnly
        ? `<span class="cb-m-cand won"><b>${esc(chosen)}</b><small>${zh ? "仅按明暗" : "tone"}</small></span>`
        : top.map((it, idx) => `<span class="cb-m-cand ${idx === 0 ? "won" : ""}"><b>${esc(it.s.c)}</b><small>${it.e.toFixed(2)}</small></span>`).join("")
    }</span></div>`;
  };
  mCanvas.addEventListener("pointermove", inspectCell);

  $$<HTMLButtonElement>("[data-pic]").forEach((b) =>
    b.addEventListener("click", () => {
      $$<HTMLButtonElement>("[data-pic]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const p = b.dataset.pic!;
      picMode = p;
      if (p !== "current" && p !== "moon") {
        const img = new Image();
        img.onload = () => {
          loadedImg = img;
          renderMachineStage();
        };
        img.src = p;
      } else {
        renderMachineStage();
      }
    }),
  );

  // ---------------------------------------------------------------- LANDSCAPE LIVE STAGE
  const lCanvas = $<HTMLCanvasElement>("[data-bench-land]");
  const lCtx = lCanvas.getContext("2d")!;
  const probeEl = $("[data-bench-probe]");
  const offLand = document.createElement("canvas");
  let benchArt: any = null;
  let landRaf = 0;
  let fullTimer = 0;
  let pinnedCell: [number, number] | null = null;
  let customFocus: { x: number; y: number; zoom: number } | null = null;

  const sceneForBench = (): Sky => {
    const base = getSky();
    return stageNight ? { ...base, ...FIXED.night } : { ...base, ...(base.phase === "night" ? FIXED.day : {}) };
  };

  const drawLandFrame = () => {
    if (!benchArt || stageMode !== "landscape") return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    const cssW = Math.max(260, lCanvas.parentElement!.clientWidth || 340);
    const cssH = Math.round(cssW * 0.92);
    const pw = Math.round(cssW * dpr);
    const ph = Math.round(cssH * dpr);
    if (lCanvas.width !== pw || lCanvas.height !== ph) {
      lCanvas.width = pw;
      lCanvas.height = ph;
    }
    const view = customFocus ?? BENCH_CAMERAS.find((c) => c.id === activeCam)!;
    const zoom = view.zoom * (cssW / 340) * dpr;
    benchArt.look(lCtx, view.x, view.y, zoom, pw, ph, performance.now() / 1000);
    if (pinnedCell) {
      const [pc, pr] = pinnedCell;
      lCtx.save();
      lCtx.strokeStyle = stageNight ? "#f0a07e" : "#c6613f";
      lCtx.lineWidth = 2 / (view.zoom * (cssW / 340));
      lCtx.strokeRect(pc * 5, pr * 6, 5, 6);
      lCtx.restore();
    }
  };

  const startLandLoop = () => {
    cancelAnimationFrame(landRaf);
    if (!started || still.matches || stageMode !== "landscape") return;
    const tick = () => {
      if (stageMode !== "landscape") return;
      drawLandFrame();
      landRaf = requestAnimationFrame(tick);
    };
    landRaf = requestAnimationFrame(tick);
  };

  const rebuildLand = (fastCrop = false, skipTerrain = false) => {
    if (!benchArt) return;
    const cam = BENCH_CAMERAS.find((c) => c.id === activeCam)!;
    const crop = fastCrop && cam.crop ? cam.crop : null;
    benchArt.remake(mods, crop, skipTerrain);
    drawLandFrame();
    if (fastCrop && crop && !skipTerrain) {
      clearTimeout(fullTimer);
      fullTimer = window.setTimeout(() => {
        benchArt?.remake(mods, null, false);
        drawLandFrame();
      }, 170);
    }
  };

  const setCamera = (id: CameraId) => {
    activeCam = id;
    customFocus = null;
    pinnedCell = null;
    $$<HTMLButtonElement>("[data-cam]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cam === id)));
    drawLandFrame();
  };
  $$<HTMLButtonElement>("[data-cam]").forEach((b) => b.addEventListener("click", () => setCamera(b.dataset.cam as CameraId)));

  const nightBtn = $<HTMLButtonElement>("[data-stage-night]");
  nightBtn.addEventListener("click", () => {
    stageNight = !stageNight;
    nightBtn.setAttribute("aria-pressed", String(stageNight));
    if (benchArt) {
      benchArt.turn(false);
      drawLandFrame();
    }
  });

  // Cell probe -> highlight decide() branch & trace values
  const clearTrace = () => {
    $$("[data-decide-code] [data-hit]").forEach((el) => el.removeAttribute("data-hit"));
    $$("[data-trace]").forEach((el) => (el.textContent = ""));
  };
  const traceCell = (col: number, row: number): string => {
    if (!benchArt) return "sky";
    const cell = benchArt.decideAt(col, row);
    const branch = cell.branch || "sky";
    const lbl = BRANCH_LABEL[branch]?.[zh ? 0 : 1] ?? branch;
    const ch = Math.round((cell.chance || 0) * 100);
    const rl = Math.min(99, Math.floor((cell.roll || 0) * 100));
    const got = cell.char || (zh ? "空" : "blank");
    probeEl.textContent = zh
      ? `(${col}, ${row}) · ${lbl} · 机会 ${ch}% · 掷出 ${rl} → ${got}`
      : `(${col}, ${row}) · ${lbl} · chance ${ch}% · roll ${rl} → ${got}`;
    clearTrace();
    const line = root.querySelector(`[data-branch="${branch}"]`);
    if (line) {
      line.setAttribute("data-hit", "");
      const trace = line.querySelector(`[data-trace="${branch}"]`);
      if (trace) {
        trace.textContent = `// col=${col} row=${row} shade=${(cell.shade || 0).toFixed(2)} chance=${ch}% roll=${rl} → '${got}'`;
      }
    }
    return branch;
  };
  lCanvas.addEventListener("pointermove", (e) => {
    if (!benchArt) return;
    const rect = lCanvas.getBoundingClientRect();
    const view = customFocus ?? BENCH_CAMERAS.find((c) => c.id === activeCam)!;
    const cssW = rect.width;
    const zoom = view.zoom * (cssW / 340);
    const px = view.x + (e.clientX - rect.left - rect.width / 2) / zoom;
    const py = view.y + (e.clientY - rect.top - rect.height / 2) / zoom;
    const col = Math.max(0, Math.min(191, Math.floor(px / 5)));
    const row = Math.max(0, Math.min(201, Math.floor(py / 6)));
    pinnedCell = null;
    traceCell(col, row);
  });
  lCanvas.addEventListener("pointerleave", () => {
    if (pinnedCell) traceCell(pinnedCell[0], pinnedCell[1]);
    else clearTrace();
  });

  // ---------------------------------------------------------------- SPRITE EDITORS (boat & ox)
  const boatEd = $<HTMLTextAreaElement>('[data-sprite-editor="boat"]');
  const oxEd = $<HTMLTextAreaElement>('[data-sprite-editor="ox"]');
  boatEd.value = defaults.boat.join("\n");
  oxEd.value = defaults.ox.join("\n");

  const setSpriteTab = (tab: "boat" | "ox") => {
    activeSprite = tab;
    $$<HTMLButtonElement>("[data-sprite-tab]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.spriteTab === tab)));
    boatEd.hidden = tab !== "boat";
    oxEd.hidden = tab !== "ox";
    setCamera(tab === "boat" ? "boat" : "bank");
  };
  $$<HTMLButtonElement>("[data-sprite-tab]").forEach((b) => b.addEventListener("click", () => setSpriteTab(b.dataset.spriteTab as "boat" | "ox")));

  boatEd.addEventListener("input", () => {
    mods.boatLines = boatEd.value.split("\n").slice(0, 12).map((l) => l.padEnd(25, " ").slice(0, 28));
    updateDirty();
    rebuildLand(false, true);
  });
  oxEd.addEventListener("input", () => {
    mods.oxLines = oxEd.value.split("\n").slice(0, 10).map((l) => l.padEnd(27, " ").slice(0, 30));
    updateDirty();
    rebuildLand(false, true);
  });
  $("[data-reset-sprite]").addEventListener("click", () => {
    if (activeSprite === "boat") {
      mods.boatLines = null;
      boatEd.value = (mods.draftSail ? defaults.draftBoat : defaults.boat).join("\n");
    } else {
      mods.oxLines = null;
      oxEd.value = defaults.ox.join("\n");
    }
    updateDirty();
    rebuildLand(false, true);
  });

  // ---------------------------------------------------------------- HUNK REVERT / APPLY
  const setHunkReverted = (id: HunkId, rev: boolean, focusCam = false) => {
    const meta = BENCH_HUNKS.find((h) => h.id === id)!;
    const hunkEl = $(`[data-hunk="${id}"]`);
    const btn = $<HTMLButtonElement>(`[data-toggle-hunk="${id}"]`);
    if (rev) reverted.add(id);
    else reverted.delete(id);
    hunkEl.toggleAttribute("data-reverted", rev);
    btn.setAttribute("aria-pressed", String(rev));
    btn.textContent = rev ? (zh ? meta.redoLabel.zh : meta.redoLabel.en) : zh ? meta.undoLabel.zh : meta.undoLabel.en;

    if (id === "clip") engine.noClip = rev;
    if (id === "cloud") mods.draftCloud = rev;
    if (id === "hill") mods.draftHill = rev;
    if (id === "sail") {
      mods.draftSail = rev;
      if (!mods.boatLines) boatEd.value = (rev ? defaults.draftBoat : defaults.boat).join("\n");
    }
    if (id === "bank") mods.draftBank = rev;

    updateDirty();
    if (meta.fileId === "glyphs" || meta.fileId === "machine") {
      setStageMode("machine");
      renderMachineStage();
    } else {
      if (focusCam && meta.camera) setCamera(meta.camera);
      setStageMode("landscape");
      rebuildLand(false, id === "sail");
    }
  };
  $$<HTMLButtonElement>("[data-toggle-hunk]").forEach((b) => {
    const id = b.dataset.toggleHunk as HunkId;
    b.addEventListener("click", () => setHunkReverted(id, !reverted.has(id), true));
  });
  $$<HTMLButtonElement>("[data-tree-hunk]").forEach((b) => {
    const id = b.dataset.treeHunk as HunkId;
    b.addEventListener("click", () => {
      spyLockedUntil = performance.now() + 900;
      setFileExpanded("redone", true);
      highlightFile("redone");
      setStageMode("landscape");
      const meta = BENCH_HUNKS.find((h) => h.id === id)!;
      if (meta.camera) setCamera(meta.camera);
      root.querySelector(`[data-hunk="${id}"]`)?.scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" });
    });
  });

  // ---------------------------------------------------------------- STRING TOKENS & PRESETS
  const strInputs = $$<HTMLInputElement>("[data-tok]");
  const fitStr = (inp: HTMLInputElement) => {
    inp.style.width = `${Math.max(2, inp.value.length + 0.6)}ch`;
  };
  const applyStrToken = (key: string, val: string) => {
    if (key === "ramp") {
      engine.ramp = val;
      renderMachineStage();
    } else if (key === "shapes") {
      engine.shapes = val;
      renderMachineStage();
    } else if (key === "cloudChars") {
      mods.cloudChars = val;
      setCamera("cloud");
      setStageMode("landscape");
      rebuildLand(true);
    }
    updateDirty();
  };
  strInputs.forEach((inp) => {
    fitStr(inp);
    inp.addEventListener("input", () => {
      fitStr(inp);
      applyStrToken(inp.dataset.tok!, inp.value);
    });
  });
  $$<HTMLButtonElement>("[data-preset-target]").forEach((b) =>
    b.addEventListener("click", () => {
      const target = b.dataset.presetTarget!;
      const value = b.dataset.presetValue!;
      const inp = $<HTMLInputElement>(`[data-tok="${target}"]`);
      inp.value = value;
      fitStr(inp);
      applyStrToken(target, value);
    }),
  );

  // ---------------------------------------------------------------- SCRUBBABLE NUMBERS
  const applyScrub = (key: string, val: number, dragging = false, silent = false) => {
    const el = $<HTMLElement>(`[data-scrub="${key}"]`);
    el.dataset.value = String(val);
    el.setAttribute("aria-valuenow", String(val));
    el.textContent = key === "seed" ? val.toFixed(2) : key === "clipLo" || key === "clipHi" ? val.toFixed(3) : key === "cellWidth" ? val.toFixed(2) : val.toFixed(key === "shade" || key === "mist" ? 2 : 1);

    if (silent) return;
    if (key === "flatSpan") {
      engine.flatSpan = val;
      renderMachineStage();
    } else if (key === "crispBy") {
      engine.crispBy = val;
      renderMachineStage();
    } else if (key === "cellWidth") {
      engine.cellWidth = val;
      renderMachineStage();
    } else if (key === "clipLo") {
      engine.clipLo = Math.min(val, engine.clipHi - 0.1);
      renderMachineStage();
    } else if (key === "clipHi") {
      engine.clipHi = Math.max(val, engine.clipLo + 0.1);
      renderMachineStage();
    } else if (key === "seed") {
      mods.seed = val;
      setStageMode("landscape");
      rebuildLand(dragging);
    } else if (key === "shade") {
      mods.shade = val;
      setStageMode("landscape");
      rebuildLand(dragging);
    } else if (key === "mist") {
      mods.mist = val;
      setStageMode("landscape");
      rebuildLand(dragging);
    } else if (key === "waterDensity") {
      mods.waterDensity = val;
      setStageMode("landscape");
      rebuildLand(dragging);
    }
    updateDirty();
  };

  $$<HTMLElement>("[data-scrub]").forEach((el) => {
    const key = el.dataset.scrub!;
    const min = Number(el.dataset.min);
    const max = Number(el.dataset.max);
    const step = Number(el.dataset.step);
    let dragX = 0, startVal = 0, active = false;
    el.addEventListener("pointerdown", (e) => {
      active = true;
      dragX = e.clientX;
      startVal = Number(el.dataset.value);
      el.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    el.addEventListener("pointermove", (e) => {
      if (!active) return;
      const dx = e.clientX - dragX;
      const steps = Math.round(dx / (key === "seed" ? 2 : 6));
      const next = Math.max(min, Math.min(max, Number((startVal + steps * step).toFixed(4))));
      if (next !== Number(el.dataset.value)) applyScrub(key, next, true);
    });
    const end = () => {
      if (!active) return;
      active = false;
      if (["seed", "shade", "mist", "waterDensity"].includes(key)) rebuildLand(false);
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("keydown", (e) => {
      const cur = Number(el.dataset.value);
      if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        e.preventDefault();
        applyScrub(key, Math.min(max, Number((cur + step).toFixed(4))), false);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        e.preventDefault();
        applyScrub(key, Math.max(min, Number((cur - step).toFixed(4))), false);
      }
    });
  });

  $("[data-roll-seed]").addEventListener("click", () => {
    const next = Math.round((10000 + Math.random() * 80000) * 100) / 100;
    applyScrub("seed", next, false);
    say(zh ? `新种子 ${next}` : `Seed ${next}`);
  });

  // ---------------------------------------------------------------- APPLY TO MAIN PAGE & RESET
  $("[data-apply-machine]").addEventListener("click", () => {
    machine.applyEngine({
      ramp: engine.ramp,
      shapes: engine.shapes,
      crispBy: engine.crispBy,
      flatSpan: reverted.has("shape-match") ? 99 : engine.flatSpan,
      clipLo: engine.clipLo,
      clipHi: engine.clipHi,
      noClip: engine.noClip,
      fill: 1 / Math.max(0.35, engine.cellWidth),
    });
    say(zh ? "已应用到上方字符机" : "Applied above");
  });

  $("[data-sync-scroll]").addEventListener("click", () => {
    mainArt.remake(mods, null, false);
    onSyncScroll?.();
    say(zh ? "已同步到页首大画卷" : "Synced to top scroll");
  });

  $("[data-reset]").addEventListener("click", () => {
    reverted.clear();
    Object.assign(engine, DEFAULT_ENGINE, { cellWidth: 0.6 });
    Object.assign(mods, DEFAULT_MODS, { boatLines: null, oxLines: null });
    ($<HTMLInputElement>('[data-tok="ramp"]')).value = DEFAULT_RAMP;
    ($<HTMLInputElement>('[data-tok="shapes"]')).value = DEFAULT_SHAPES;
    ($<HTMLInputElement>('[data-tok="cloudChars"]')).value = DEFAULT_CLOUD_CHARS;
    strInputs.forEach(fitStr);
    boatEd.value = defaults.boat.join("\n");
    oxEd.value = defaults.ox.join("\n");
    applyScrub("flatSpan", 1.5, false, true);
    applyScrub("crispBy", 1.6, false, true);
    applyScrub("cellWidth", 0.6, false, true);
    applyScrub("clipLo", 0.015, false, true);
    applyScrub("clipHi", 0.985, false, true);
    applyScrub("seed", DEFAULT_MODS.seed, false, true);
    applyScrub("shade", 1, false, true);
    applyScrub("mist", 1, false, true);
    applyScrub("waterDensity", 1, false, true);
    BENCH_HUNKS.forEach((h) => {
      $(`[data-hunk="${h.id}"]`).removeAttribute("data-reverted");
      const btn = $<HTMLButtonElement>(`[data-toggle-hunk="${h.id}"]`);
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = zh ? h.undoLabel.zh : h.undoLabel.en;
    });
    machine.applyEngine(null);
    mainArt.remake(null, null, false);
    onSyncScroll?.();
    if (benchArt) benchArt.remake(null, null, false);
    updateDirty();
    renderMachineStage();
    drawLandFrame();
    say(zh ? "已还原定稿" : "Reset to final");
  });

  // ---------------------------------------------------------------- SPOTLIGHT ONBOARDING TOUR
  const TOUR_KEY = "ascii-bench-tour-seen";
  const TOUR_STEPS = zh
    ? [
        {
          target: "1",
          title: "代码里的字符和数字都能直接改",
          body: "点引号里的字就能增删字库，按住带虚线的数字左右拖动就能调阈值，右边实机会实时重排。",
          next: "下一步 →",
        },
        {
          target: "2",
          title: "点「退回」可重现当时的废稿",
          body: "每处红绿对比右上角都能一键退回初稿（只看明暗、斜杠雨云或方帆），直观对比为什么要改。",
          next: "开始试试",
        },
      ]
    : [
        {
          target: "1",
          title: "Characters and numbers are live",
          body: "Click inside quotes to edit the glyph set, or drag any underlined number left and right — the live stage redraws at once.",
          next: "Next →",
        },
        {
          target: "2",
          title: "Revert any diff to its first draft",
          body: "Use the Revert button on any diff hunk — tone-only, slash clouds, or square sail — to compare the rejected first draft.",
          next: "Try it out",
        },
      ];
  const tourLayer = $<HTMLElement>("[data-tour-layer]");
  const tourSpot = $<HTMLElement>("[data-tour-spot]");
  const tourBubble = $<HTMLElement>("[data-tour-bubble]");
  const tourTitle = $<HTMLElement>("[data-tour-title]");
  const tourBody = $<HTMLElement>("[data-tour-body]");
  const tourStepLabel = $<HTMLElement>("[data-tour-step]");
  const tourNextBtn = $<HTMLButtonElement>("[data-tour-next]");
  const tourSkipBtn = $<HTMLButtonElement>("[data-tour-skip]");
  const tourStartBtn = $<HTMLButtonElement>("[data-tour-start]");
  let tourIndex = -1;
  let tourHideTimer = 0;

  const placeTour = () => {
    if (tourIndex < 0) return;
    const step = TOUR_STEPS[tourIndex];
    const targetEl = cb.querySelector<HTMLElement>(`[data-tour-target="${step.target}"]`);
    if (!targetEl) return;
    setFileExpanded("glyphs", true);
    const cbRect = cb.getBoundingClientRect();
    const tRect = targetEl.getBoundingClientRect();
    const padX = 6;
    const padY = 4;
    const left = Math.max(4, tRect.left - cbRect.left - padX);
    const top = Math.max(4, tRect.top - cbRect.top - padY);
    const width = Math.min(cbRect.width - left - 4, tRect.width + padX * 2);
    const height = tRect.height + padY * 2;
    tourSpot.style.left = `${left}px`;
    tourSpot.style.top = `${top}px`;
    tourSpot.style.width = `${width}px`;
    tourSpot.style.height = `${height}px`;

    const bw = Math.min(312, cbRect.width - 24);
    const bh = tourBubble.offsetHeight || 132;
    const placeAbove = top + height + bh + 20 > cbRect.height && top > bh + 18;
    const bTop = placeAbove ? Math.max(10, top - bh - 12) : top + height + 12;
    const bLeft = Math.max(12, Math.min(cbRect.width - bw - 12, left + 16));
    const beakX = Math.max(18, Math.min(bw - 26, left + Math.min(width, 220) * 0.45 - bLeft - 6));
    tourBubble.style.top = `${bTop}px`;
    tourBubble.style.left = `${bLeft}px`;
    tourBubble.style.setProperty("--beak-x", `${beakX}px`);
    tourBubble.toggleAttribute("data-above", placeAbove);
  };

  const closeTour = () => {
    if (tourIndex < 0) return;
    tourIndex = -1;
    try {
      sessionStorage.setItem(TOUR_KEY, "1");
    } catch {}
    cb.removeAttribute("data-tour-open");
    clearTimeout(tourHideTimer);
    tourHideTimer = window.setTimeout(() => {
      if (tourIndex < 0) tourLayer.hidden = true;
    }, 240);
  };

  const openTour = (idx = 0) => {
    clearTimeout(tourHideTimer);
    setFileExpanded("glyphs", true);
    tourIndex = idx;
    const step = TOUR_STEPS[idx];
    tourTitle.textContent = step.title;
    tourBody.textContent = step.body;
    tourStepLabel.textContent = `${idx + 1} / ${TOUR_STEPS.length}`;
    tourNextBtn.textContent = step.next;
    tourLayer.hidden = false;
    placeTour();
    requestAnimationFrame(() => {
      placeTour();
      cb.setAttribute("data-tour-open", "");
    });
  };

  tourNextBtn.addEventListener("click", () => {
    if (tourIndex + 1 < TOUR_STEPS.length) openTour(tourIndex + 1);
    else closeTour();
  });
  tourSkipBtn.addEventListener("click", closeTour);
  tourStartBtn.addEventListener("click", () => {
    setFileExpanded("glyphs", true);
    const panel = cb.querySelector<HTMLElement>("#code-glyphs");
    const rect = panel?.getBoundingClientRect();
    if (rect && (rect.top < 12 || rect.top > innerHeight * 0.6)) {
      panel!.scrollIntoView({ block: "start", behavior: still.matches ? "auto" : "smooth" });
      window.setTimeout(() => openTour(0), still.matches ? 20 : 320);
    } else {
      openTour(0);
    }
  });

  // Allow direct click-through into spotlighted target; clicking dimmed backdrop dismisses
  cb.addEventListener(
    "pointerdown",
    (e) => {
      if (tourIndex < 0) return;
      const target = e.target as Node;
      if (tourBubble.contains(target)) return;
      const activeEl = cb.querySelector<HTMLElement>(`[data-tour-target="${TOUR_STEPS[tourIndex].target}"]`);
      if (activeEl?.contains(target)) {
        closeTour();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      closeTour();
    },
    true,
  );
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && tourIndex >= 0) closeTour();
  });

  let tourAutoTimer = 0;
  const tourObs = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      let seen = false;
      try {
        seen = !!sessionStorage.getItem(TOUR_KEY);
      } catch {}
      if (seen) {
        tourObs.disconnect();
        return;
      }
      tourObs.disconnect();
      clearTimeout(tourAutoTimer);
      tourAutoTimer = window.setTimeout(() => {
        const r = cb.getBoundingClientRect();
        if (tourIndex < 0 && r.top < innerHeight * 0.85 && r.bottom > 160) openTour(0);
      }, 260);
    },
    { threshold: 0.18, rootMargin: "-10% 0px -15% 0px" },
  );
  tourObs.observe(cb);

  // ---------------------------------------------------------------- FULL SOURCE VIEWER (Scheme A + B)
  let sourcesPromise: Promise<Record<SourceModuleId, string>> | null = null;
  const loadSources = () => {
    if (!sourcesPromise) sourcesPromise = import("./bench-sources").then((m) => m.RAW_SOURCES);
    return sourcesPromise;
  };
  const escHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const TOKEN_RE = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:import|export|from|const|let|var|function|return|if|else|for|of|in|while|new|try|catch|finally|async|await|type|interface|class|extends|true|false|null|undefined|void|typeof|as)\b|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_$][\w$]*(?=\s*\())/g;
  const highlightLine = (line: string): string => {
    let out = "";
    let last = 0;
    TOKEN_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = TOKEN_RE.exec(line)) !== null) {
      if (m.index > last) out += escHtml(line.slice(last, m.index));
      const tok = m[0];
      const safe = escHtml(tok);
      if (tok.startsWith("//") || tok.startsWith("/*")) out += `<span class="cm">${safe}</span>`;
      else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith("`")) out += `<span class="st">${safe}</span>`;
      else if (/^\d/.test(tok)) out += `<span class="num">${safe}</span>`;
      else if (/^(?:import|export|from|const|let|var|function|return|if|else|for|of|in|while|new|try|catch|finally|async|await|type|interface|class|extends|true|false|null|undefined|void|typeof|as)$/.test(tok)) out += `<span class="kw">${safe}</span>`;
      else out += `<span class="fn">${safe}</span>`;
      last = m.index + tok.length;
    }
    if (last < line.length) out += escHtml(line.slice(last));
    return out;
  };
  const isEditableLine = (modId: SourceModuleId, ln: number) => {
    const ranges = SOURCE_MODULES.find((m) => m.id === modId)?.interactiveRanges;
    return !!ranges?.some(([a, b]) => ln >= a && ln <= b);
  };
  const renderedIn = new WeakMap<HTMLElement, SourceModuleId>();
  const scrollToLine = (container: HTMLElement, ln: number) => {
    const row = container.querySelector<HTMLElement>(`[data-ln="${ln}"]`);
    if (!row) return;
    const top = Math.max(0, row.offsetTop - Math.round(container.clientHeight * 0.22));
    container.scrollTo({ top, behavior: still.matches ? "auto" : "smooth" });
    row.setAttribute("data-flash", "");
    window.setTimeout(() => row.removeAttribute("data-flash"), 1400);
  };
  const renderFullCode = async (container: HTMLElement, modId: SourceModuleId, targetLine?: number) => {
    if (renderedIn.get(container) !== modId) {
      container.innerHTML = `<p class="cb-full-loading">${zh ? "正在载入完整源码…" : "Loading full source…"}</p>`;
      const rawAll = await loadSources();
      const lines = rawAll[modId].split("\n");
      const html = new Array<string>(lines.length);
      for (let i = 0; i < lines.length; i++) {
        const ln = i + 1;
        const editAttr = isEditableLine(modId, ln) ? " data-editable-line" : "";
        html[i] = `<div class="cb-fline" data-ln="${ln}"${editAttr}><span class="ln">${ln}</span><code>${highlightLine(lines[i])}</code></div>`;
      }
      container.innerHTML = html.join("");
      renderedIn.set(container, modId);
    }
    if (targetLine) requestAnimationFrame(() => scrollToLine(container, targetLine));
  };
  const copySource = async (modId: SourceModuleId, btn?: HTMLElement | null) => {
    try {
      const rawAll = await loadSources();
      await navigator.clipboard.writeText(rawAll[modId]);
      say(zh ? `已复制 ${modId} 源码` : `Copied ${modId}`);
      if (btn) {
        const prev = btn.textContent;
        btn.textContent = zh ? "已复制" : "Copied";
        window.setTimeout(() => (btn.textContent = prev), 1400);
      }
    } catch {
      say(zh ? "浏览器未允许复制" : "Clipboard blocked");
    }
  };

  // Scheme A: inline card full-source toggle
  const setCardFullMode = async (cardId: FileId, openFull: boolean, jumpLine?: number) => {
    const diffPane = root.querySelector<HTMLElement>(`[data-diff-pane="${cardId}"]`);
    const fullPane = root.querySelector<HTMLElement>(`[data-full-pane="${cardId}"]`);
    const toggleBtn = root.querySelector<HTMLButtonElement>(`[data-full-toggle="${cardId}"]`);
    if (!diffPane || !fullPane) return;
    setFileExpanded(cardId, true);
    diffPane.hidden = openFull;
    fullPane.hidden = !openFull;
    toggleBtn?.setAttribute("aria-pressed", String(openFull));
    if (openFull) {
      const map = CARD_TO_MODULE[cardId];
      const scroller = root.querySelector<HTMLElement>(`[data-full-scroll="${cardId}"]`)!;
      await renderFullCode(scroller, map.moduleId, jumpLine ?? map.defaultLine);
    }
  };
  $$<HTMLButtonElement>("[data-full-toggle]").forEach((b) =>
    b.addEventListener("click", () => {
      const cardId = b.dataset.fullToggle as FileId;
      const isOpen = b.getAttribute("aria-pressed") === "true";
      setCardFullMode(cardId, !isOpen);
    }),
  );
  $$<HTMLButtonElement>("[data-close-full]").forEach((b) =>
    b.addEventListener("click", () => setCardFullMode(b.dataset.closeFull as FileId, false)),
  );
  $$<HTMLButtonElement>("[data-jump-card][data-jump-line]").forEach((b) =>
    b.addEventListener("click", () => {
      const cardId = b.dataset.jumpCard as FileId;
      const ln = Number(b.dataset.jumpLine);
      const scroller = root.querySelector<HTMLElement>(`[data-full-scroll="${cardId}"]`);
      if (scroller) scrollToLine(scroller, ln);
    }),
  );
  $$<HTMLButtonElement>("[data-copy-source]").forEach((b) =>
    b.addEventListener("click", () => copySource(b.dataset.copySource as SourceModuleId, b)),
  );

  // Scheme B: full 14-module reader card
  const readerCard = root.querySelector<HTMLElement>("[data-reader-card]");
  const readerExt = root.querySelector<HTMLElement>("[data-reader-ext]");
  const readerName = root.querySelector<HTMLElement>("[data-reader-name]");
  const readerLines = root.querySelector<HTMLElement>("[data-reader-lines]");
  const readerSelect = root.querySelector<HTMLSelectElement>("[data-reader-select]");
  const readerChapters = root.querySelector<HTMLElement>("[data-reader-chapters]");
  const readerScroll = root.querySelector<HTMLElement>("[data-reader-scroll]");
  const mobileModSelect = root.querySelector<HTMLSelectElement>("[data-module-select]");
  let activeModule: SourceModuleId | null = null;

  const openModuleReader = async (modId: SourceModuleId, targetLine?: number) => {
    const meta = SOURCE_MODULES.find((m) => m.id === modId);
    if (!meta || !readerCard || !readerScroll) return;
    activeModule = modId;
    spyLockedUntil = performance.now() + 950;
    readerCard.hidden = false;
    if (readerExt) {
      readerExt.textContent = meta.ext.toUpperCase();
      readerExt.dataset.ext = meta.ext;
    }
    if (readerName) readerName.textContent = meta.filename;
    if (readerSelect) readerSelect.value = modId;
    if (mobileModSelect) mobileModSelect.value = modId;
    $$<HTMLButtonElement>("[data-read-module]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.readModule === modId)));
    setStageMode(meta.stageMode);

    if (readerChapters) {
      const sum = `<span class="cb-full-summary">${escHtml(zh ? meta.summary.zh : meta.summary.en)}</span>`;
      const pills = (meta.chapters ?? [])
        .map((ch) => `<button type="button" class="cb-pill" data-reader-jump="${ch.line}">${escHtml(zh ? ch.label.zh : ch.label.en)}</button>`)
        .join("");
      readerChapters.innerHTML = sum + pills;
      readerChapters.querySelectorAll<HTMLButtonElement>("[data-reader-jump]").forEach((btn) =>
        btn.addEventListener("click", () => scrollToLine(readerScroll, Number(btn.dataset.readerJump))),
      );
    }

    await renderFullCode(readerScroll, modId, targetLine ?? 1);
    const rawAll = await loadSources();
    if (readerLines) {
      const count = rawAll[modId].split("\n").length;
      readerLines.textContent = zh ? `src/scripts/ascii · ${count} 行` : `src/scripts/ascii · ${count} lines`;
    }
    readerCard.scrollIntoView({ block: "start", behavior: still.matches ? "auto" : "smooth" });
  };

  $$<HTMLButtonElement>("[data-read-module]").forEach((b) =>
    b.addEventListener("click", () => openModuleReader(b.dataset.readModule as SourceModuleId)),
  );
  mobileModSelect?.addEventListener("change", () => {
    if (mobileModSelect.value) openModuleReader(mobileModSelect.value as SourceModuleId);
  });
  readerSelect?.addEventListener("change", () => {
    if (readerSelect.value) openModuleReader(readerSelect.value as SourceModuleId);
  });
  root.querySelector<HTMLButtonElement>("[data-reader-copy]")?.addEventListener("click", (e) => {
    if (activeModule) copySource(activeModule, e.currentTarget as HTMLElement);
  });
  root.querySelector<HTMLButtonElement>("[data-reader-close]")?.addEventListener("click", () => {
    if (readerCard) readerCard.hidden = true;
    activeModule = null;
    if (mobileModSelect) mobileModSelect.value = "";
    $$<HTMLButtonElement>("[data-read-module]").forEach((b) => b.setAttribute("aria-pressed", "false"));
  });

  // ---------------------------------------------------------------- LAZY START
  const start = async () => {
    if (started) return;
    started = true;
    loadSources().catch(() => {});
    await document.fonts.load(`600 16px ${family}`).catch(() => {});
    benchArt = shanhai(offLand, { family, strokes: mainArt.strokes(), scene: sceneForBench, size: 1 });
    await benchArt.ready;
    nightBtn.setAttribute("aria-pressed", String(stageNight));
    machine.onPicture(() => renderMachineStage());
    renderMachineStage();
    drawLandFrame();
    startLandLoop();
  };

  new IntersectionObserver(
    ([entry], obs) => {
      if (!entry.isIntersecting) return;
      obs.disconnect();
      start();
    },
    { rootMargin: "350px" },
  ).observe(root);

  new ResizeObserver(() => {
    if (tourIndex >= 0) placeTour();
    if (!started) return;
    if (stageMode === "machine") renderMachineStage();
    else drawLandFrame();
  }).observe(cb);

  return {
    syncSky(night: boolean) {
      if (!solPinned) setSol(night ? "dark" : "light", false);
      if (stageNight !== night) {
        stageNight = night;
        nightBtn.setAttribute("aria-pressed", String(stageNight));
        if (benchArt) {
          benchArt.turn(false);
          drawLandFrame();
        }
      }
    },
    focusHunk(hunkId: HunkId) {
      const meta = BENCH_HUNKS.find((h) => h.id === hunkId);
      if (!meta) return;
      spyLockedUntil = performance.now() + 1000;
      setFileExpanded(meta.fileId, true);
      highlightFile(meta.fileId);
      if (meta.camera) setCamera(meta.camera);
      setStageMode(meta.fileId === "glyphs" || meta.fileId === "machine" ? "machine" : "landscape");
      start().then(() => {
        if (stageMode === "landscape") startLandLoop();
        root.querySelector(`[data-hunk="${hunkId}"]`)?.scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" });
      });
    },
    inspectCell(col: number, row: number) {
      if (tourIndex >= 0) closeTour();
      spyLockedUntil = performance.now() + 1100;
      setFileExpanded("decide", true);
      highlightFile("decide");
      const camId: CameraId = row < 52 ? "cloud" : row < 108 ? "peak" : row < 155 ? "boat" : "bank";
      activeCam = camId;
      $$<HTMLButtonElement>("[data-cam]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cam === camId)));
      pinnedCell = [col, row];
      customFocus = {
        x: Math.max(130, Math.min(830, (col + 0.5) * 5)),
        y: Math.max(110, Math.min(1102, (row + 0.5) * 6)),
        zoom: 1.08,
      };
      setStageMode("landscape");
      start().then(() => {
        startLandLoop();
        drawLandFrame();
        const branch = traceCell(col, row);
        const line = root.querySelector(`[data-branch="${branch}"]`) ?? root.querySelector("#code-decide");
        line?.scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" });
      });
    },
  };
}
