/**
 * Anthropic-style Side-by-Side City Compare Studio (compare.js + globes.js architecture).
 *
 * - Giant 2/3-bleed circular hemispheres on left (emerald #05825a) and right (plum #a42ea3),
 *   protruding ~34% off the outer edges just like Anthropic's Compare view so Liaoning's 14
 *   cities are large, generously spaced, separated by crisp white-space municipal channels,
 *   flanked by light-grey neighboring provinces and sparse Bohai/Yellow Sea pale-blue ocean dots.
 * - O(1) spatial-grid hover detection with deeper darkened hover highlight (#034f36 left /
 *   #6e156d right) + compact 23px hover tooltip + live caption preview + click-to-switch.
 * - Center PAV anti-collision slopegraph with 480ms cubic ease-out transitions & 160ms hover dim.
 * - Exposes snapshotViewportDots() for seamless 60fps cross-mode WebGL 2 particle morphing.
 */
import type { Unit } from "../../data/explore/people";
import { loadLiaoningGeo } from "./geodata";
import type { DotCloud } from "./morph";

export interface CompareData {
  lang: "zh" | "en";
  province: Omit<Unit, "id" | "name">;
  cities: Unit[];
  counties: Unit[];
}

interface SlopeRow {
  id: string;
  label: string;
  vL: number;
  vR: number;
  fmt: (v: number) => string;
}

interface Lens {
  id: string;
  title: string;
  unit: "pct-share" | "pct-signed" | "index";
  closeGap: number;
  rows: (idxL: number, idxR: number) => SlopeRow[];
}

const cubicOut = (t: number) => 1 - (1 - t) ** 3;
const cubicInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Pool Adjacent Violators (PAV) non-overlapping Y-position solver (Anthropic compare.js) */
function solvePAV(targets: number[], minGap: number, lo: number, hi: number): number[] {
  const n = targets.length;
  if (!n) return [];
  const order = targets.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y);
  const blocks: { sum: number; count: number }[] = [];
  for (let k = 0; k < n; k++) {
    blocks.push({ sum: order[k].y - k * minGap, count: 1 });
    while (blocks.length >= 2) {
      const b = blocks[blocks.length - 1];
      const a = blocks[blocks.length - 2];
      if (a.sum / a.count > b.sum / b.count) {
        a.sum += b.sum;
        a.count += b.count;
        blocks.pop();
      } else break;
    }
  }
  const solved = new Array<number>(n);
  let k = 0;
  for (const blk of blocks) {
    const avg = blk.sum / blk.count;
    for (let j = 0; j < blk.count; j++, k++) solved[k] = avg + k * minGap;
  }
  const topOver = lo - solved[0];
  if (topOver > 0) for (let i = 0; i < n; i++) solved[i] += topOver;
  const botOver = solved[n - 1] - hi;
  if (botOver > 0) for (let i = 0; i < n; i++) solved[i] -= botOver;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[order[i].i] = Math.max(lo, Math.min(hi, solved[i]));
  return out;
}

export interface CompareController {
  prepareForMorph: () => void;
  revealCanvas: (animateChrome: boolean) => void;
  snapshotViewportDots: () => DotCloud;
  resize: () => void;
  refreshTheme: () => void;
}

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

export function initCompareStudio(
  pane: HTMLElement,
  data: CompareData,
  opts: { onSelectUnit: (key: string) => void },
): CompareController {
  const geo = loadLiaoningGeo();
  const zh = data.lang === "zh";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nf = (x: number) => Math.round(x).toLocaleString(zh ? "zh-CN" : "en-US");
  const signed = (x: number, d = 1) => `${x > 0.04 ? "+" : x < -0.04 ? "−" : ""}${Math.abs(x).toFixed(d)}%`;
  const shareFmt = (x: number) => `${x >= 10 || x === 0 ? Math.round(x) : x.toFixed(1)}%`;
  const idxFmt = (x: number) => `${x.toFixed(1)}`;

  const entityName = (idx: number) => (idx < 0 ? (zh ? "辽宁全省" : "All Liaoning") : data.cities[idx].name);
  const entityUnit = (idx: number) => (idx < 0 ? (data.province as Unit) : data.cities[idx]);
  const entityCounties = (idx: number) => (idx < 0 ? data.counties : data.counties.filter((c) => c.city === idx));

  const shareOf = (idx: number, fn: (u: Unit) => boolean) => {
    const cs = entityCounties(idx);
    const all = cs.reduce((a, u) => a + u.primary.y2025, 0);
    if (!all) return 0;
    return (100 * cs.filter(fn).reduce((a, u) => a + u.primary.y2025, 0)) / all;
  };

  // Spatial grid for exact city hit-testing on the 2/3 hemispheres
  const GRID = 128;
  const cityGrid = new Int8Array(GRID * GRID).fill(-1);
  for (let i = 0; i < geo.n; i++) {
    const gx = Math.min(GRID - 1, Math.max(0, Math.floor((geo.x[i] / geo.aspect) * GRID)));
    const gy = Math.min(GRID - 1, Math.max(0, Math.floor(geo.y[i] * GRID)));
    cityGrid[gy * GRID + gx] = data.counties[geo.county[i]].city ?? 0;
  }
  const hitCityGeo = (gx: number, gy: number): number => {
    if (gx < -0.02 || gx > geo.aspect + 0.02 || gy < -0.02 || gy > 1.02) return -1;
    const cx = Math.min(GRID - 1, Math.max(0, Math.floor((gx / geo.aspect) * GRID)));
    const cy = Math.min(GRID - 1, Math.max(0, Math.floor(gy * GRID)));
    if (cityGrid[cy * GRID + cx] >= 0) return cityGrid[cy * GRID + cx];
    for (let r = 1; r <= 2; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) continue;
          const v = cityGrid[ny * GRID + nx];
          if (v >= 0) return v;
        }
      }
    }
    return -1;
  };

  // Precompute Bohai & Yellow Sea sparse blue ocean graticule dots (Anthropic globes.js style)
  // Any point inside geo window that does NOT fall on Liaoning or neighbor land is sea water
  const SEA_GRID = 60;
  const landMask = new Uint8Array(SEA_GRID * SEA_GRID);
  const xMinS = -0.52, xMaxS = geo.aspect + 0.52, yMinS = -0.34, yMaxS = 1.34;
  const markLand = (gx: number, gy: number) => {
    const ix = Math.floor(((gx - xMinS) / (xMaxS - xMinS)) * SEA_GRID);
    const iy = Math.floor(((gy - yMinS) / (yMaxS - yMinS)) * SEA_GRID);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = ix + dx, ny = iy + dy;
        if (nx >= 0 && nx < SEA_GRID && ny >= 0 && ny < SEA_GRID) landMask[ny * SEA_GRID + nx] = 1;
      }
    }
  };
  for (let i = 0; i < geo.n; i++) markLand(geo.x[i], geo.y[i]);
  for (let i = 0; i < geo.nBg; i++) markLand(geo.bgX[i], geo.bgY[i]);

  const seaPts: number[] = [];
  for (let gy = yMinS + 0.04; gy < yMaxS - 0.04; gy += 0.088) {
    for (let gx = xMinS + 0.04; gx < xMaxS - 0.04; gx += 0.088) {
      const ix = Math.floor(((gx - xMinS) / (xMaxS - xMinS)) * SEA_GRID);
      const iy = Math.floor(((gy - yMinS) / (yMaxS - yMinS)) * SEA_GRID);
      if (ix >= 0 && ix < SEA_GRID && iy >= 0 && iy < SEA_GRID && !landMask[iy * SEA_GRID + ix]) {
        seaPts.push(gx, gy);
      }
    }
  }

  const LENSES: Lens[] = [
    {
      id: "shares",
      title: zh ? "1. 县级风险与迁移结构占比" : "1. Share of pupils by county trajectory",
      unit: "pct-share",
      closeGap: 4.5,
      rows: (a, b) => [
        { id: "mig-pos", label: zh ? "净迁移拉动县区" : "Net-inflow counties", vL: shareOf(a, (u) => u.primary.decomp[1] > 0), vR: shareOf(b, (u) => u.primary.decomp[1] > 0), fmt: shareFmt },
        { id: "jun-up", label: zh ? "初中仍在增长县区" : "Lower secondary rising", vL: shareOf(a, (u) => u.junior.change > 0), vR: shareOf(b, (u) => u.junior.change > 0), fmt: shareFmt },
        { id: "d3040", label: zh ? "小学降 30%—40%" : "Primary down 30–40%", vL: shareOf(a, (u) => u.primary.change > -40 && u.primary.change <= -30), vR: shareOf(b, (u) => u.primary.change > -40 && u.primary.change <= -30), fmt: shareFmt },
        { id: "d2030", label: zh ? "小学降 20%—30%" : "Primary down 20–30%", vL: shareOf(a, (u) => u.primary.change > -30 && u.primary.change <= -20), vR: shareOf(b, (u) => u.primary.change > -30 && u.primary.change <= -20), fmt: shareFmt },
        { id: "du20", label: zh ? "小学降不到 20%" : "Primary down <20%", vL: shareOf(a, (u) => u.primary.change > -20), vR: shareOf(b, (u) => u.primary.change > -20), fmt: shareFmt },
        { id: "mig-neg", label: zh ? "净迁移压低县区" : "Net-outflow counties", vL: shareOf(a, (u) => u.primary.decomp[1] <= 0), vR: shareOf(b, (u) => u.primary.decomp[1] <= 0), fmt: shareFmt },
        { id: "d40", label: zh ? "小学深降超 40%" : "Primary down >40%", vL: shareOf(a, (u) => u.primary.change <= -40), vR: shareOf(b, (u) => u.primary.change <= -40), fmt: shareFmt },
      ],
    },
    {
      id: "shifts",
      title: zh ? "2. 人口与学龄五年变动拆解" : "2. Five-year population & school-age shifts",
      unit: "pct-signed",
      closeGap: 1.6,
      rows: (a, b) => {
        const A = entityUnit(a), B = entityUnit(b);
        const h10 = (u: Unit) => (u.total.y2020 / u.total.y2010 - 1) * 100;
        return [
          { id: "h1020", label: zh ? "2010—2020 常住变化" : "2010–2020 residents", vL: h10(A), vR: h10(B), fmt: (v) => signed(v, 1) },
          { id: "jun", label: zh ? "2025—2030 初中变化" : "Lower secondary 25–30", vL: A.junior.change, vR: B.junior.change, fmt: (v) => signed(v, 1) },
          { id: "jmig", label: zh ? "初中净迁移贡献" : "Lower-sec. migration", vL: A.junior.decomp[1], vR: B.junior.decomp[1], fmt: (v) => signed(v, 1) },
          { id: "pmig", label: zh ? "小学净迁移贡献" : "Primary migration", vL: A.primary.decomp[1], vR: B.primary.decomp[1], fmt: (v) => signed(v, 1) },
          { id: "tot", label: zh ? "2025—2030 常住变化" : "Residents 25–30", vL: A.total.change, vR: B.total.change, fmt: (v) => signed(v, 1) },
          { id: "pri", label: zh ? "2025—2030 小学变化" : "Primary 25–30", vL: A.primary.change, vR: B.primary.change, fmt: (v) => signed(v, 1) },
          { id: "pcoh", label: zh ? "小学队列更替贡献" : "Primary cohort effect", vL: A.primary.decomp[0], vR: B.primary.decomp[0], fmt: (v) => signed(v, 1) },
        ];
      },
    },
    {
      id: "primary-path",
      title: zh ? "3. 小学适龄逐年留存（2025=100）" : "3. Primary-age retention (2025 = 100)",
      unit: "index",
      closeGap: 1.5,
      rows: (a, b) => {
        const A = entityUnit(a).primary, B = entityUnit(b).primary;
        const r = (v: number, y0: number) => (v / y0) * 100;
        return [
          { id: "y26", label: zh ? "2026 年留存" : "2026 retention", vL: r(A.base[0], A.y2025), vR: r(B.base[0], B.y2025), fmt: idxFmt },
          { id: "y27", label: zh ? "2027 年留存" : "2027 retention", vL: r(A.base[1], A.y2025), vR: r(B.base[1], B.y2025), fmt: idxFmt },
          { id: "y28", label: zh ? "2028 年留存" : "2028 retention", vL: r(A.base[2], A.y2025), vR: r(B.base[2], B.y2025), fmt: idxFmt },
          { id: "y29", label: zh ? "2029 年留存" : "2029 retention", vL: r(A.base[3], A.y2025), vR: r(B.base[3], B.y2025), fmt: idxFmt },
          { id: "p90", label: zh ? "2030 乐观上限（P90）" : "2030 high (P90)", vL: r(A.p90, A.y2025), vR: r(B.p90, B.y2025), fmt: idxFmt },
          { id: "y30", label: zh ? "2030 基准留存" : "2030 baseline", vL: r(A.base[4], A.y2025), vR: r(B.base[4], B.y2025), fmt: idxFmt },
          { id: "z30", label: zh ? "2030 零迁移对照" : "2030 zero migration", vL: r(A.zero, A.y2025), vR: r(B.zero, B.y2025), fmt: idxFmt },
          { id: "p10", label: zh ? "2030 悲观下限（P10）" : "2030 low (P10)", vL: r(A.p10, A.y2025), vR: r(B.p10, B.y2025), fmt: idxFmt },
        ];
      },
    },
    {
      id: "junior-path",
      title: zh ? "4. 初中适龄逐年走势（2025=100）" : "4. Lower-secondary path (2025 = 100)",
      unit: "index",
      closeGap: 2.0,
      rows: (a, b) => {
        const A = entityUnit(a).junior, B = entityUnit(b).junior;
        const r = (v: number, y0: number) => (v / y0) * 100;
        return [
          { id: "y26", label: zh ? "2026 年水平" : "2026 level", vL: r(A.base[0], A.y2025), vR: r(B.base[0], B.y2025), fmt: idxFmt },
          { id: "y27", label: zh ? "2027 年水平" : "2027 level", vL: r(A.base[1], A.y2025), vR: r(B.base[1], B.y2025), fmt: idxFmt },
          { id: "y28", label: zh ? "2028 年水平" : "2028 level", vL: r(A.base[2], A.y2025), vR: r(B.base[2], B.y2025), fmt: idxFmt },
          { id: "y29", label: zh ? "2029 年水平" : "2029 level", vL: r(A.base[3], A.y2025), vR: r(B.base[3], B.y2025), fmt: idxFmt },
          { id: "p90", label: zh ? "2030 乐观上限（P90）" : "2030 high (P90)", vL: r(A.p90, A.y2025), vR: r(B.p90, B.y2025), fmt: idxFmt },
          { id: "y30", label: zh ? "2030 基准水平" : "2030 baseline", vL: r(A.base[4], A.y2025), vR: r(B.base[4], B.y2025), fmt: idxFmt },
          { id: "z30", label: zh ? "2030 零迁移对照" : "2030 zero migration", vL: r(A.zero, A.y2025), vR: r(B.zero, B.y2025), fmt: idxFmt },
          { id: "p10", label: zh ? "2030 悲观下限（P10）" : "2030 low (P10)", vL: r(A.p10, A.y2025), vR: r(B.p10, B.y2025), fmt: idxFmt },
        ];
      },
    },
  ];

  let leftIdx = 0; // Shenyang
  let rightIdx = 1; // Dalian
  let lensIdx = 0;
  let hoverCityL = -1;
  let hoverCityR = -1;

  const ddL = pane.querySelector<HTMLElement>("[data-cm-dd='left']")!;
  const ddR = pane.querySelector<HTMLElement>("[data-cm-dd='right']")!;
  const ddQ = pane.querySelector<HTMLElement>("[data-cm-dd='lens']")!;
  const cvL = pane.querySelector<HTMLCanvasElement>("[data-cm-globe='left']")!;
  const cvR = pane.querySelector<HTMLCanvasElement>("[data-cm-globe='right']")!;
  const capL = pane.querySelector<HTMLElement>("[data-cm-cap='left']")!;
  const capR = pane.querySelector<HTMLElement>("[data-cm-cap='right']")!;
  const tipL = pane.querySelector<HTMLElement>("[data-cm-tip='left']")!;
  const tipR = pane.querySelector<HTMLElement>("[data-cm-tip='right']")!;
  const slopeHost = pane.querySelector<HTMLElement>("[data-cm-slope]")!;
  const colsHost = pane.querySelector<HTMLElement>("[data-cm-cols]")!;

  // Custom Anthropic dropdowns
  const allDropdowns = [ddL, ddR, ddQ];
  const closeAllDD = (except?: HTMLElement) => {
    for (const d of allDropdowns) {
      if (d === except) continue;
      d.removeAttribute("data-open");
      d.querySelector<HTMLButtonElement>(".cm-ddb")?.setAttribute("aria-expanded", "false");
      const list = d.querySelector<HTMLElement>(".cm-ddl");
      if (list) list.hidden = true;
    }
  };
  document.addEventListener("click", (e) => {
    if (!allDropdowns.some((d) => d.contains(e.target as Node))) closeAllDD();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllDD();
  });

  const setupDD = (
    dd: HTMLElement,
    options: { value: number; label: string }[],
    getVal: () => number,
    onPick: (v: number) => void,
  ) => {
    const btn = dd.querySelector<HTMLButtonElement>(".cm-ddb")!;
    const lab = dd.querySelector<HTMLElement>(".cm-dd-t")!;
    const list = dd.querySelector<HTMLElement>(".cm-ddl")!;
    const sync = () => {
      const cur = getVal();
      lab.textContent = options.find((o) => o.value === cur)?.label ?? "";
      list.querySelectorAll<HTMLButtonElement>("[role='option']").forEach((o) => {
        o.setAttribute("aria-selected", String(Number(o.dataset.val) === cur));
      });
    };
    list.innerHTML = options
      .map((o) => `<button type="button" role="option" class="cm-ddi" data-val="${o.value}" aria-selected="${o.value === getVal()}">${o.label}</button>`)
      .join("");
    list.querySelectorAll<HTMLButtonElement>(".cm-ddi").forEach((o) => {
      o.addEventListener("click", () => {
        const v = Number(o.dataset.val);
        closeAllDD();
        if (v !== getVal()) {
          onPick(v);
          sync();
        }
      });
    });
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = !dd.hasAttribute("data-open");
      closeAllDD(willOpen ? dd : undefined);
      dd.toggleAttribute("data-open", willOpen);
      btn.setAttribute("aria-expanded", String(willOpen));
      list.hidden = !willOpen;
    });
    sync();
    return sync;
  };

  const cityOpts = [
    { value: -1, label: entityName(-1) },
    ...data.cities.map((c, i) => ({ value: i, label: c.name })),
  ];
  const lensOpts = LENSES.map((l, i) => ({ value: i, label: l.title }));

  // ───────── Twin 2/3-Bleed Circular Hemispheres (Left Emerald, Right Plum) ─────────
  interface MiniCam {
    cx: number;
    cy: number;
    z: number;
    t0: number;
    from: { cx: number; cy: number; z: number };
    to: { cx: number; cy: number; z: number };
  }
  const targetFor = (idx: number) => {
    if (idx < 0) return { cx: geo.aspect * 0.5, cy: 0.5, z: 1.04 };
    const [lx, ly] = geo.cities[idx].l;
    // Gently gravitate toward chosen city while keeping ALL 14 Liaoning cities clickable inside the 2/3 dome
    return {
      cx: geo.aspect * 0.5 + (lx - geo.aspect * 0.5) * 0.24,
      cy: 0.5 + (ly - 0.5) * 0.24,
      z: 1.14,
    };
  };
  const makeCam = (idx: number): MiniCam => {
    const t = targetFor(idx);
    return { ...t, t0: -1e9, from: { ...t }, to: { ...t } };
  };
  const camL = makeCam(leftIdx);
  const camR = makeCam(rightIdx);

  /** Compute hemisphere projection geometry (shifts Liaoning inward toward slopegraph on wide 2/3 bleed) */
  const globeMetrics = (cv: HTMLCanvasElement, cam: MiniCam, side: "left" | "right") => {
    const r = cv.getBoundingClientRect();
    const w = Math.round(r.width), h = Math.round(r.height);
    const rad = Math.min(w, h) * 0.485;
    // On desktop (>1023px), outer 32% of disc bleeds past viewport/column edge -> shift Liaoning inward +16%R
    const desktop = innerWidth >= 1024;
    const shiftX = desktop ? (side === "left" ? rad * 0.22 : -rad * 0.22) : 0;
    const cx0 = w * 0.5, cy0 = h * 0.5;
    const sc = Math.min((rad * 1.48) / geo.aspect, rad * 1.48) * cam.z;
    return { r, w, h, rad, cx0, cy0, mapX: cx0 + shiftX, mapY: cy0, sc };
  };

  let miniRaf = 0;
  const kickMini = () => {
    if (!miniRaf) miniRaf = requestAnimationFrame(drawMinis);
  };

  const palette = (side: "left" | "right", dark: boolean) => {
    if (side === "left") {
      return {
        // Active chosen city (rich emerald) vs Hover highlight (deeper darker forest emerald!)
        active: dark ? "#4fd19e" : "#05825a",
        hover: dark ? "#86f2c7" : "#024c34",
        hoverPreview: dark ? "#38b585" : "#046344",
        otherLn: dark ? "#7a776f" : "#9c998f",
        neighbor: dark ? "#47453f" : "#d0cec5",
        sea: dark ? "rgba(122,172,255,0.45)" : "rgba(18,87,212,0.52)",
      };
    }
    return {
      active: dark ? "#d975d8" : "#a42ea3",
      hover: dark ? "#f5a6f4" : "#671266",
      hoverPreview: dark ? "#c35ec2" : "#7e1d7d",
      otherLn: dark ? "#7a776f" : "#9c998f",
      neighbor: dark ? "#47453f" : "#d0cec5",
      sea: dark ? "rgba(122,172,255,0.45)" : "rgba(18,87,212,0.52)",
    };
  };

  const drawOneMini = (
    cv: HTMLCanvasElement,
    cam: MiniCam,
    activeIdx: number,
    hoveredIdx: number,
    side: "left" | "right",
    now: number,
  ): boolean => {
    const m = globeMetrics(cv, cam, side);
    if (m.w < 20 || m.h < 20) return false;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(m.w * dpr) || cv.height !== Math.round(m.h * dpr)) {
      cv.width = Math.round(m.w * dpr);
      cv.height = Math.round(m.h * dpr);
    }
    const ctx = cv.getContext("2d");
    if (!ctx) return false;

    let busy = false;
    const p = still ? 1 : Math.min(1, (now - cam.t0) / 520);
    const e = cubicInOut(p);
    cam.cx = cam.from.cx + (cam.to.cx - cam.from.cx) * e;
    cam.cy = cam.from.cy + (cam.to.cy - cam.from.cy) * e;
    cam.z = cam.from.z + (cam.to.z - cam.from.z) * e;
    if (p < 1) busy = true;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, m.w, m.h);

    const dark = document.documentElement.dataset.mode === "dark";
    const pal = palette(side, dark);
    const { rad, cx0, cy0, mapX, mapY, sc } = m;

    // 1. Subtle hemisphere ground wash + crisp horizon arc
    ctx.beginPath();
    ctx.arc(cx0, cy0, rad, 0, Math.PI * 2);
    ctx.fillStyle = dark ? "rgba(255,255,255,0.022)" : "rgba(20,20,19,0.018)";
    ctx.fill();

    // 2. Sparse Bohai & Yellow Sea blue ocean graticule dots (Anthropic globes.js)
    ctx.fillStyle = pal.sea;
    for (let i = 0; i < seaPts.length; i += 2) {
      const sx = (seaPts[i] - cam.cx) * sc + mapX;
      const sy = (seaPts[i + 1] - cam.cy) * sc + mapY;
      const d = Math.hypot(sx - cx0, sy - cy0);
      if (d > rad - 4) continue;
      const horizon = Math.max(0, 1 - Math.max(0, d - rad * 0.78) / (rad * 0.22));
      ctx.globalAlpha = 0.72 * horizon;
      ctx.beginPath();
      ctx.arc(sx, sy, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Neighboring provinces pale-grey stipple context
    ctx.fillStyle = pal.neighbor;
    for (let i = 0; i < geo.nBg; i++) {
      const sx = (geo.bgX[i] - cam.cx) * sc + mapX;
      const sy = (geo.bgY[i] - cam.cy) * sc + mapY;
      const d = Math.hypot(sx - cx0, sy - cy0);
      if (d > rad - 2) continue;
      const horizon = Math.max(0, 1 - Math.max(0, d - rad * 0.80) / (rad * 0.20));
      ctx.globalAlpha = 0.56 * geo.bgFade[i] * horizon;
      ctx.fillRect(sx - 0.65, sy - 0.65, 1.3, 1.3);
    }

    // 4. All 14 Liaoning cities (with crisp baked white-space municipal gaps!)
    for (let i = 0; i < geo.n; i++) {
      const sx = (geo.x[i] - cam.cx) * sc + mapX;
      const sy = (geo.y[i] - cam.cy) * sc + mapY;
      const d = Math.hypot(sx - cx0, sy - cy0);
      if (d > rad - 2) continue;
      const horizon = Math.max(0, 1 - Math.max(0, d - rad * 0.84) / (rad * 0.16));
      const u = geo.county[i];
      const ci = data.counties[u].city ?? 0;
      const tier = geo.tier[i] / 3;
      const isSelected = activeIdx < 0 || ci === activeIdx;
      const isHovered = hoveredIdx >= 0 && ci === hoveredIdx;

      let col: string;
      let alpha: number;
      let rDot: number;
      if (isHovered && isSelected) {
        col = pal.hover;
        alpha = 1.0;
        rDot = 1.12 + 0.34 * tier;
      } else if (isHovered) {
        // Unselected city hovered -> dark vivid preview highlight!
        col = pal.hoverPreview;
        alpha = 0.96;
        rDot = 1.08 + 0.32 * tier;
      } else if (isSelected) {
        col = pal.active;
        alpha = (hoveredIdx >= 0 ? 0.62 : 0.94) * (0.76 + 0.24 * tier);
        rDot = 0.96 + 0.30 * tier;
      } else {
        col = pal.otherLn;
        alpha = (hoveredIdx >= 0 ? 0.48 : 0.72) * (0.78 + 0.22 * tier);
        rDot = 0.78 + 0.20 * tier;
      }
      ctx.globalAlpha = alpha * horizon;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(sx, sy, rDot, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    return busy;
  };

  const drawMinis = (now: number) => {
    miniRaf = 0;
    const bL = drawOneMini(cvL, camL, leftIdx, hoverCityL, "left", now);
    const bR = drawOneMini(cvR, camR, rightIdx, hoverCityR, "right", now);
    if (bL || bR) kickMini();
  };

  const retargetMini = (cam: MiniCam, idx: number) => {
    cam.from = { cx: cam.cx, cy: cam.cy, z: cam.z };
    cam.to = targetFor(idx);
    cam.t0 = performance.now();
    kickMini();
  };

  const formatCap = (idx: number, preview = false) => {
    const u = entityUnit(idx);
    const nUnits = entityCounties(idx).length;
    if (preview) {
      return zh
        ? `${entityName(idx)} · ${nf(u.primary.y2025)} 名小学适龄`
        : `${entityName(idx)} · ${nf(u.primary.y2025)} primary-age`;
    }
    return zh
      ? `${nf(u.primary.y2025)} 名小学适龄 · ${nUnits} 个县级单元`
      : `${nf(u.primary.y2025)} primary-age · ${nUnits} units`;
  };

  // Interactive hover highlight + tooltip + click-to-switch on both 2/3 hemispheres
  const bindHemisphere = (
    cv: HTMLCanvasElement,
    tip: HTMLElement,
    cap: HTMLElement,
    cam: MiniCam,
    side: "left" | "right",
    getActive: () => number,
    setHover: (ci: number) => void,
    onPick: (ci: number) => void,
  ) => {
    const hitFromEvent = (e: PointerEvent | MouseEvent) => {
      const m = globeMetrics(cv, cam, side);
      const sx = e.clientX - m.r.left, sy = e.clientY - m.r.top;
      if (Math.hypot(sx - m.cx0, sy - m.cy0) > m.rad) return { ci: -1, sx, sy, m };
      const gx = (sx - m.mapX) / m.sc + cam.cx;
      const gy = (sy - m.mapY) / m.sc + cam.cy;
      return { ci: hitCityGeo(gx, gy), sx, sy, m };
    };

    cv.addEventListener("pointermove", (e) => {
      const { ci, sx, sy } = hitFromEvent(e);
      setHover(ci);
      if (ci >= 0) {
        cv.style.cursor = "pointer";
        const isCur = ci === getActive();
        const cname = entityName(ci);
        tip.innerHTML = isCur
          ? `<b>${cname}</b> ${zh ? "当前选中" : "Selected"}`
          : `<b>${cname}</b> ${zh ? "点击切换" : "Click to switch"}`;
        tip.hidden = false;
        const wrapRect = cv.parentElement!.getBoundingClientRect();
        const tx = e.clientX - wrapRect.left;
        const ty = e.clientY - wrapRect.top;
        tip.style.left = `${tx}px`;
        tip.style.top = `${ty}px`;
        tip.toggleAttribute("data-left", side === "right" || sx > wrapRect.width - 150);
        cap.textContent = formatCap(ci, true);
      } else {
        cv.style.cursor = "";
        tip.hidden = true;
        cap.textContent = formatCap(getActive(), false);
      }
      kickMini();
    });

    cv.addEventListener("pointerleave", () => {
      setHover(-1);
      cv.style.cursor = "";
      tip.hidden = true;
      cap.textContent = formatCap(getActive(), false);
      kickMini();
    });

    cv.addEventListener("click", (e) => {
      const { ci } = hitFromEvent(e);
      if (ci >= 0 && ci !== getActive()) onPick(ci);
    });
  };

  // ───────── Center Slopegraph with PAV Anti-Collision + 480ms Tween ─────────
  interface DrawnRow {
    id: string;
    g: SVGGElement;
    line: SVGLineElement;
    grab: SVGLineElement;
    dotL: SVGCircleElement;
    dotR: SVGCircleElement;
    leadL: SVGPathElement;
    leadR: SVGPathElement;
    labL: HTMLDivElement;
    labR: HTMLDivElement;
    yL: number;
    yR: number;
    lyL: number;
    lyR: number;
  }

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "cm-svg");
  const axL = document.createElementNS(NS, "line");
  axL.setAttribute("class", "cm-ax");
  const axR = document.createElementNS(NS, "line");
  axR.setAttribute("class", "cm-ax");
  const linesG = document.createElementNS(NS, "g");
  svg.append(axL, axR, linesG);
  const labsLayer = document.createElement("div");
  labsLayer.className = "cm-labs";
  slopeHost.replaceChildren(svg, labsLayer);

  const drawn = new Map<string, DrawnRow>();
  let slopeRaf = 0;

  const renderSlope = (animate: boolean) => {
    const lens = LENSES[lensIdx];
    const rows = lens.rows(leftIdx, rightIdx);
    const rect = slopeHost.getBoundingClientRect();
    const W = Math.max(260, Math.round(rect.width));
    const H = Math.max(400, Math.round(rect.height || 476));
    const padY = 26;
    const isNarrow = W < 540;
    const isPhone = W < 480;
    const labelW = isPhone ? Math.round(W * 0.375) : isNarrow ? Math.round(W * 0.34) : Math.min(204, Math.round(W * 0.31));
    const leadGap = isPhone ? 11 : 20;
    const xL = labelW + leadGap;
    const xR = W - labelW - leadGap;

    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    axL.setAttribute("x1", String(xL));
    axL.setAttribute("x2", String(xL));
    axL.setAttribute("y1", String(padY - 12));
    axL.setAttribute("y2", String(H - padY + 12));
    axR.setAttribute("x1", String(xR));
    axR.setAttribute("x2", String(xR));
    axR.setAttribute("y1", String(padY - 12));
    axR.setAttribute("y2", String(H - padY + 12));

    const vals = rows.flatMap((r) => [r.vL, r.vR]);
    let lo = Math.min(...vals);
    let hi = Math.max(...vals);
    if (lens.unit === "pct-share") {
      lo = Math.min(0, lo);
      hi = Math.max(25, hi);
    }
    const span = Math.max(1e-3, hi - lo);
    const yOf = (v: number) => padY + (H - padY * 2) * (1 - (v - lo) / span);

    const rawYL = rows.map((r) => yOf(r.vL));
    const rawYR = rows.map((r) => yOf(r.vR));
    const minGap = isPhone ? 24 : isNarrow ? 26 : 30;
    const labYL = solvePAV(rawYL, minGap, padY - 4, H - padY + 4);
    const labYR = solvePAV(rawYR, minGap, padY - 4, H - padY + 4);

    const sameSet = rows.length === drawn.size && rows.every((r) => drawn.has(r.id));
    if (!sameSet) {
      drawn.clear();
      linesG.replaceChildren();
      labsLayer.replaceChildren();
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const g = document.createElementNS(NS, "g");
        g.setAttribute("class", "cm-ln");
        g.dataset.row = r.id;
        const grab = document.createElementNS(NS, "line");
        grab.setAttribute("class", "cm-grab");
        const line = document.createElementNS(NS, "line");
        line.setAttribute("class", "cm-li");
        const dotL = document.createElementNS(NS, "circle");
        dotL.setAttribute("class", "cm-dot");
        dotL.setAttribute("r", "3.5");
        const dotR = document.createElementNS(NS, "circle");
        dotR.setAttribute("class", "cm-dot");
        dotR.setAttribute("r", "3.5");
        const leadL = document.createElementNS(NS, "path");
        leadL.setAttribute("class", "cm-lead");
        const leadR = document.createElementNS(NS, "path");
        leadR.setAttribute("class", "cm-lead");
        g.append(leadL, leadR, line, dotL, dotR, grab);
        linesG.appendChild(g);

        const labL = document.createElement("div");
        labL.className = "cm-lab cm-lab-l";
        const labR = document.createElement("div");
        labR.className = "cm-lab cm-lab-r";
        labsLayer.append(labL, labR);

        const setHot = (id: string) => {
          slopeHost.classList.toggle("lit", !!id);
          for (const item of drawn.values()) {
            const on = item.id === id;
            item.g.classList.toggle("on", on);
            item.labL.classList.toggle("on", on);
            item.labR.classList.toggle("on", on);
          }
        };
        [g, labL, labR].forEach((el) => {
          el.addEventListener("mouseenter", () => setHot(r.id));
          el.addEventListener("mouseleave", () => setHot(""));
        });

        drawn.set(r.id, {
          id: r.id,
          g,
          line,
          grab,
          dotL,
          dotR,
          leadL,
          leadR,
          labL,
          labR,
          yL: rawYL[i],
          yR: rawYR[i],
          lyL: labYL[i],
          lyR: labYR[i],
        });
      }
    }

    const targets = rows.map((r, i) => {
      const diff = r.vL - r.vR;
      const absDiff = Math.abs(diff);
      const tone = absDiff < lens.closeGap ? "close" : diff > 0 ? "up0" : "up1";
      const sw = tone === "close" ? 2.1 : 1.45 + Math.min(1.1, (absDiff / Math.max(span * 0.45, 5)) * 1.1);
      const d = drawn.get(r.id)!;
      d.g.classList.remove("up0", "up1", "close");
      d.g.classList.add(tone);
      d.labL.classList.remove("up0", "up1", "close");
      d.labL.classList.add(tone);
      d.labR.classList.remove("up0", "up1", "close");
      d.labR.classList.add(tone);
      d.line.style.strokeWidth = `${sw.toFixed(2)}px`;
      d.labL.style.width = `${labelW}px`;
      d.labR.style.width = `${labelW}px`;
      d.labL.innerHTML = `<span class="cm-lt">${r.label}</span><span class="cm-lv">${r.fmt(r.vL)}</span>`;
      d.labR.innerHTML = `<span class="cm-lv">${r.fmt(r.vR)}</span><span class="cm-lt">${r.label}</span>`;
      return {
        d,
        from: { yL: d.yL, yR: d.yR, lyL: d.lyL, lyR: d.lyR },
        to: { yL: rawYL[i], yR: rawYR[i], lyL: labYL[i], lyR: labYR[i] },
      };
    });

    const applyAt = (t: number) => {
      const e = cubicOut(t);
      for (const { d, from, to } of targets) {
        const yL = from.yL + (to.yL - from.yL) * e;
        const yR = from.yR + (to.yR - from.yR) * e;
        const lyL = from.lyL + (to.lyL - from.lyL) * e;
        const lyR = from.lyR + (to.lyR - from.lyR) * e;
        d.yL = yL;
        d.yR = yR;
        d.lyL = lyL;
        d.lyR = lyR;
        d.line.setAttribute("x1", String(xL));
        d.line.setAttribute("y1", yL.toFixed(1));
        d.line.setAttribute("x2", String(xR));
        d.line.setAttribute("y2", yR.toFixed(1));
        d.grab.setAttribute("x1", String(xL));
        d.grab.setAttribute("y1", yL.toFixed(1));
        d.grab.setAttribute("x2", String(xR));
        d.grab.setAttribute("y2", yR.toFixed(1));
        d.dotL.setAttribute("cx", String(xL));
        d.dotL.setAttribute("cy", yL.toFixed(1));
        d.dotR.setAttribute("cx", String(xR));
        d.dotR.setAttribute("cy", yR.toFixed(1));
        d.leadL.setAttribute("d", `M${(xL - 5).toFixed(1)} ${yL.toFixed(1)}L${(labelW + 5).toFixed(1)} ${lyL.toFixed(1)}`);
        d.leadR.setAttribute("d", `M${(xR + 5).toFixed(1)} ${yR.toFixed(1)}L${(W - labelW - 5).toFixed(1)} ${lyR.toFixed(1)}`);
        d.labL.style.transform = `translate3d(0, ${lyL.toFixed(1)}px, 0) translateY(-50%)`;
        d.labR.style.transform = `translate3d(0, ${lyR.toFixed(1)}px, 0) translateY(-50%)`;
      }
    };

    cancelAnimationFrame(slopeRaf);
    if (!animate || still || !sameSet) applyAt(1);
    else {
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / 480);
        applyAt(p);
        if (p < 1) slopeRaf = requestAnimationFrame(step);
      };
      slopeRaf = requestAnimationFrame(step);
    }
  };

  // Twin city profile columns below slopegraph
  const renderMeta = () => {
    capL.textContent = formatCap(leftIdx, false);
    capR.textContent = formatCap(rightIdx, false);

    const colHTML = (idx: number, side: "left" | "right") => {
      const u = entityUnit(idx);
      const cs = entityCounties(idx)
        .map((c) => ({ c, i: data.counties.indexOf(c) }))
        .sort((a, b) => b.c.primary.y2025 - a.c.primary.y2025)
        .slice(0, 4);
      return `
        <div class="cm-col cm-col-${side}">
          <div class="cm-col-h">
            <span class="cm-col-name"><i class="cm-dot-sm" aria-hidden="true"></i>${entityName(idx)}</span>
            ${idx >= 0 ? `<button type="button" class="cm-open" data-cm-open="t${idx}">${zh ? "读整市档案 →" : "City profile →"}</button>` : ""}
          </div>
          <p class="cm-col-sum">
            ${
              zh
                ? `小学适龄 ${nf(u.primary.y2025)} → ${nf(u.primary.base[4])}（${signed(u.primary.change, 1)}），初中 ${signed(u.junior.change, 1)}，常住人口 ${signed(u.total.change, 1)}。`
                : `Primary ${nf(u.primary.y2025)} → ${nf(u.primary.base[4])} (${signed(u.primary.change, 1)}), lower secondary ${signed(u.junior.change, 1)}, residents ${signed(u.total.change, 1)}.`
            }
          </p>
          <ul class="cm-mini-cards" role="list">
            ${cs
              .map(
                ({ c, i }) => `
              <li>
                <button type="button" class="cm-mc" data-cm-open="c${i}">
                  <span class="mc-n">${c.name}</span>
                  <span class="mc-v">${signed(c.primary.change, 1)}</span>
                  <span class="mc-s">${nf(c.primary.y2025)} → ${nf(c.primary.base[4])}</span>
                </button>
              </li>`,
              )
              .join("")}
          </ul>
        </div>`;
    };
    colsHost.innerHTML = colHTML(leftIdx, "left") + colHTML(rightIdx, "right");
    colsHost.querySelectorAll<HTMLButtonElement>("[data-cm-open]").forEach((b) => {
      b.addEventListener("click", () => opts.onSelectUnit(b.dataset.cmOpen!));
    });
  };

  const syncL = setupDD(ddL, cityOpts, () => leftIdx, (v) => {
    leftIdx = v;
    retargetMini(camL, v);
    renderSlope(true);
    renderMeta();
  });
  const syncR = setupDD(ddR, cityOpts, () => rightIdx, (v) => {
    rightIdx = v;
    retargetMini(camR, v);
    renderSlope(true);
    renderMeta();
  });
  setupDD(ddQ, lensOpts, () => lensIdx, (v) => {
    lensIdx = v;
    renderSlope(true);
  });

  bindHemisphere(
    cvL,
    tipL,
    capL,
    camL,
    "left",
    () => leftIdx,
    (ci) => (hoverCityL = ci),
    (ci) => {
      leftIdx = ci;
      syncL();
      retargetMini(camL, ci);
      renderSlope(true);
      renderMeta();
    },
  );
  bindHemisphere(
    cvR,
    tipR,
    capR,
    camR,
    "right",
    () => rightIdx,
    (ci) => (hoverCityR = ci),
    (ci) => {
      rightIdx = ci;
      syncR();
      retargetMini(camR, ci);
      renderSlope(true);
      renderMeta();
    },
  );

  /** Snapshot both 2/3 hemispheres in viewport CSS coordinates for cross-mode particle flight */
  const snapshotViewportDots = (): DotCloud => {
    const dark = document.documentElement.dataset.mode === "dark";
    const maxPts = Math.ceil(geo.n / 2) * 2 + 2000;
    const x = new Float32Array(maxPts);
    const y = new Float32Array(maxPts);
    const rgba = new Float32Array(maxPts * 4);
    const size = new Float32Array(maxPts);
    let out = 0;

    const pushSide = (cv: HTMLCanvasElement, cam: MiniCam, activeIdx: number, side: "left" | "right") => {
      const m = globeMetrics(cv, cam, side);
      if (m.w < 20) return;
      const pal = palette(side, dark);
      const actRGB = hex(pal.active);
      const othRGB = hex(pal.otherLn);
      const neiRGB = hex(pal.neighbor);

      for (let i = 0; i < geo.n; i += 2) {
        if (out >= maxPts) break;
        const sx = (geo.x[i] - cam.cx) * m.sc + m.mapX;
        const sy = (geo.y[i] - cam.cy) * m.sc + m.mapY;
        const d = Math.hypot(sx - m.cx0, sy - m.cy0);
        if (d > m.rad - 2) continue;
        const vx = m.r.left + sx, vy = m.r.top + sy;
        if (vx < -20 || vx > innerWidth + 20) continue;
        const ci = data.counties[geo.county[i]].city ?? 0;
        const sel = activeIdx < 0 || ci === activeIdx;
        const rgb = sel ? actRGB : othRGB;
        x[out] = vx;
        y[out] = vy;
        rgba[out * 4] = rgb[0];
        rgba[out * 4 + 1] = rgb[1];
        rgba[out * 4 + 2] = rgb[2];
        rgba[out * 4 + 3] = sel ? 0.92 : 0.65;
        size[out] = sel ? 2.4 : 1.8;
        out++;
      }
      for (let i = 0; i < geo.nBg; i += 5) {
        if (out >= maxPts) break;
        const sx = (geo.bgX[i] - cam.cx) * m.sc + m.mapX;
        const sy = (geo.bgY[i] - cam.cy) * m.sc + m.mapY;
        const d = Math.hypot(sx - m.cx0, sy - m.cy0);
        if (d > m.rad - 2) continue;
        const vx = m.r.left + sx, vy = m.r.top + sy;
        if (vx < -20 || vx > innerWidth + 20) continue;
        x[out] = vx;
        y[out] = vy;
        rgba[out * 4] = neiRGB[0];
        rgba[out * 4 + 1] = neiRGB[1];
        rgba[out * 4 + 2] = neiRGB[2];
        rgba[out * 4 + 3] = 0.45 * geo.bgFade[i];
        size[out] = 1.6;
        out++;
      }
    };

    pushSide(cvL, camL, leftIdx, "left");
    pushSide(cvR, camR, rightIdx, "right");
    return {
      x: x.subarray(0, out),
      y: y.subarray(0, out),
      rgba: rgba.subarray(0, out * 4),
      size: size.subarray(0, out),
    };
  };

  renderMeta();

  return {
    prepareForMorph: () => {
      renderMeta();
      renderSlope(false);
      cvL.style.opacity = "0";
      cvR.style.opacity = "0";
      pane.classList.add("cm-morphing");
    },
    revealCanvas: (animateChrome: boolean) => {
      cvL.style.opacity = "";
      cvR.style.opacity = "";
      kickMini();
      pane.classList.remove("cm-morphing");
      if (animateChrome && !still) {
        pane.classList.add("cm-entering");
        window.setTimeout(() => pane.classList.remove("cm-entering"), 650);
      }
    },
    snapshotViewportDots,
    resize: () => {
      renderSlope(false);
      kickMini();
    },
    refreshTheme: () => {
      kickMini();
    },
  };
}
