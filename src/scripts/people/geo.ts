/**
 * Liaoning Geography interactive stippled dot-map (Anthropic Explore Geography architecture).
 *
 * - Exact Liaoning land coastline (from gary_district.shp) with crisp municipal white-space
 *   dividing channels between all 14 prefecture-level cities.
 * - Organic population-density layering: populous urban cores render thicker, deeper, and slightly
 *   larger dots than sparse mountain/rural counties.
 * - Soft pale-grey stippled neighboring provinces (Jilin, Inner Mongolia, Hebei, Beijing/Tianjin,
 *   Shandong Peninsula) feathering smoothly into the page background.
 * - Critically damped hyperbolic zoom-in (760ms) when clicking any of the 14 cities; 640ms reset;
 *   right-side + / - / reset control stack; drag-to-pan and Ctrl/Cmd+wheel zoom with spring damping.
 * - Exposes snapshotViewportDots() for seamless 60fps cross-mode WebGL 2 particle morphing.
 */
import type { Unit } from "../../data/explore/people";
import { program, type Prog } from "../gl";
import { loadLiaoningGeo } from "./geodata";
import type { DotCloud } from "./morph";

export type GeoMetric = "primary25" | "decline" | "migration" | "total25";

export interface GeoData {
  lang: "zh" | "en";
  cities: Unit[];
  counties: Unit[];
}

const VERT = `#version 300 es
precision highp float;
in vec2 aPos;     // geographic x, y
in vec4 aMeta;    // countyIdx (0..99 or -1 for neighbor), cityIdx (0..13 or -1), tier/fade [0..1], seed

uniform vec2 uView;
uniform vec4 uCam;      // cx, cy, scale, zoomFactor
uniform float uDpr;
uniform float uSize;
uniform vec4 uCol[100]; // per-county current rgba
uniform vec4 uPrev[100];// per-county previous rgba
uniform float uBlend;
uniform vec3 uBgCol;    // neighbor province pale-grey rgb
uniform float uBgAlpha; // base neighbor alpha
uniform float uFocusCity;
uniform float uFocusCounty;
uniform float uZoomCity;
uniform float uDim;
uniform vec3 uDeep;     // darkened hover accent rgb

flat out vec4 vCol;
flat out vec2 vPx;

void main() {
  vec2 screen = (aPos - uCam.xy) * uCam.z + uView * 0.5;
  float uIdx = aMeta.x;
  float cIdx = aMeta.y;
  float tier = aMeta.z;
  float sd = aMeta.w;

  vec4 col;
  float sz = uSize;

  if (uIdx < -0.5) {
    // Neighboring province context dot: soft pale-grey with smooth radial edge fade
    float bgFade = tier;
    float edgeX = smoothstep(0.0, 56.0, screen.x) * smoothstep(uView.x, uView.x - 56.0, screen.x);
    float edgeY = smoothstep(0.0, 44.0, screen.y) * smoothstep(uView.y, uView.y - 44.0, screen.y);
    float a = uBgAlpha * bgFade * edgeX * edgeY * mix(1.0, 0.42, uDim);
    col = vec4(uBgCol, a);
    sz = uSize * (0.78 + 0.1 * sd);
  } else {
    int idx = int(uIdx + 0.5);
    col = mix(uPrev[idx], uCol[idx], uBlend);
    // Expressive internal hierarchy: dense/high-tier dots are slightly crisper & richer
    sz = uSize * (0.80 + 0.34 * tier + 0.08 * sd);
    col.a *= (0.74 + 0.26 * tier);

    bool inZoomCity = uZoomCity < -0.5 || abs(cIdx - uZoomCity) < 0.25;
    bool isHot = (uFocusCounty >= -0.5 && abs(uIdx - uFocusCounty) < 0.25) ||
                 (uFocusCounty < -0.5 && uFocusCity >= -0.5 && abs(cIdx - uFocusCity) < 0.25);

    if (isHot) {
      col.rgb = mix(col.rgb, uDeep, 0.58);
      col.a = min(1.0, col.a + 0.18);
      sz *= 1.18;
    } else if (uDim > 0.005) {
      if (!inZoomCity) {
        col.a *= mix(1.0, 0.22, uDim);
      } else if (uFocusCity >= -0.5 || uFocusCounty >= -0.5) {
        col.a *= mix(1.0, 0.34, uDim);
      }
    } else if (!inZoomCity) {
      col.a *= 0.22;
    }
  }

  vPx = vec2(ceil(sz * uDpr) + 2.0, sz * uDpr);
  vCol = col;
  vec2 clip = (screen / uView) * 2.0 - 1.0;
  gl_Position = col.a < 0.005 ? vec4(2.0, 2.0, 0.0, 1.0) : vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = vPx.x;
}`;

const FRAG = `#version 300 es
precision highp float;
flat in vec4 vCol;
flat in vec2 vPx;
out vec4 o;
void main() {
  float d = length(gl_PointCoord - 0.5) * vPx.x;
  float a = vCol.a * clamp(vPx.y * 0.5 + 0.55 - d, 0.0, 1.0);
  if (a < 0.004) discard;
  o = vec4(vCol.rgb * a, a);
}`;

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const lerp3 = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Anthropic critically damped zoom curve */
const damped = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : (1 - (1 + 7.5 * t) * Math.exp(-7.5 * t)) / 0.9953);

export interface GeoController {
  prepareForMorph: () => void;
  revealCanvas: (animateLabels: boolean) => void;
  snapshotViewportDots: () => DotCloud;
  resize: () => void;
  setMetric: (m: GeoMetric) => void;
  resetView: () => void;
  refreshTheme: () => void;
}

export function initGeoMap(
  pane: HTMLElement,
  data: GeoData,
  opts: { onSelectUnit: (key: string) => void },
): GeoController {
  const geo = loadLiaoningGeo();
  const zh = data.lang === "zh";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const nf = (x: number) => Math.round(x).toLocaleString(zh ? "zh-CN" : "en-US");
  const pct = (x: number, d = 1) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toFixed(d)}%`;
  const pts = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toFixed(1)}`;

  const stage = pane.querySelector<HTMLElement>("[data-geo-stage]")!;
  const cv = pane.querySelector<HTMLCanvasElement>("[data-geo-cv]")!;
  const labelsEl = pane.querySelector<HTMLElement>("[data-geo-labels]")!;
  const tipEl = pane.querySelector<HTMLElement>("[data-geo-tip]")!;
  const crumbEl = pane.querySelector<HTMLElement>("[data-geo-crumb]")!;
  const metricBtns = Array.from(pane.querySelectorAll<HTMLButtonElement>("[data-geo-metric]"));
  const zoomInBtn = pane.querySelector<HTMLButtonElement>("[data-geo-zin]")!;
  const zoomOutBtn = pane.querySelector<HTMLButtonElement>("[data-geo-zout]")!;
  const resetBtn = pane.querySelector<HTMLButtonElement>("[data-geo-reset]")!;
  const legendEl = pane.querySelector<HTMLElement>("[data-geo-legend]")!;
  const listEl = pane.querySelector<HTMLElement>("[data-geo-list]")!;

  const gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  const c2 = gl ? null : cv.getContext("2d");

  // Spatial lookup grid over Liaoning [0..aspect, 0..1]
  const GRID = 128;
  const buckets = new Int16Array(GRID * GRID).fill(-1);
  for (let i = 0; i < geo.n; i++) {
    const gx = Math.min(GRID - 1, Math.max(0, Math.floor((geo.x[i] / geo.aspect) * GRID)));
    const gy = Math.min(GRID - 1, Math.max(0, Math.floor(geo.y[i] * GRID)));
    buckets[gy * GRID + gx] = geo.county[i];
  }
  const hitCountyAt = (gx: number, gy: number): number => {
    if (gx < -0.02 || gx > geo.aspect + 0.02 || gy < -0.02 || gy > 1.02) return -1;
    const cx = Math.min(GRID - 1, Math.max(0, Math.floor((gx / geo.aspect) * GRID)));
    const cy = Math.min(GRID - 1, Math.max(0, Math.floor(gy * GRID)));
    const exact = buckets[cy * GRID + cx];
    if (exact >= 0) return exact;
    for (let r = 1; r <= 2; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) continue;
          const v = buckets[ny * GRID + nx];
          if (v >= 0) return v;
        }
      }
    }
    return -1;
  };

  // Combine neighbor dots first (underneath), then Liaoning dots on top
  const totalPts = geo.nBg + geo.n;
  const posArr = new Float32Array(totalPts * 2);
  const metaArr = new Float32Array(totalPts * 4);
  const seed = (j: number) => {
    const s = Math.sin(j * 12.9898 + 4.13) * 43758.5453;
    return s - Math.floor(s);
  };
  for (let i = 0; i < geo.nBg; i++) {
    posArr[i * 2] = geo.bgX[i];
    posArr[i * 2 + 1] = geo.bgY[i];
    metaArr.set([-1, -1, geo.bgFade[i], seed(i + 17)], i * 4);
  }
  for (let i = 0; i < geo.n; i++) {
    const k = geo.nBg + i;
    const uIdx = geo.county[i];
    posArr[k * 2] = geo.x[i];
    posArr[k * 2 + 1] = geo.y[i];
    metaArr.set([uIdx, data.counties[uIdx].city ?? 0, geo.tier[i] / 3, seed(i * 3 + 5)], k * 4);
  }

  let prog: Prog | null = null;
  let vao: WebGLVertexArrayObject | null = null;
  if (gl) {
    prog = program(gl, VERT, FRAG, ["aPos", "aMeta"]);
    vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const bind = (idx: number, arr: Float32Array, size: number) => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(idx);
      gl.vertexAttribPointer(idx, size, gl.FLOAT, false, 0, 0);
    };
    bind(0, posArr, 2);
    bind(1, metaArr, 4);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  // Palette helpers
  let metric: GeoMetric = "primary25";
  const colCurr = new Float32Array(100 * 4);
  const colPrev = new Float32Array(100 * 4);
  let deepRgb: RGB = hex("#034f36");
  let bgRgb: RGB = hex("#c7c4ba");
  let bgAlpha = 0.56;
  let colorT0 = -1e9;
  const isDark = () => document.documentElement.dataset.mode === "dark";

  const computeColors = (animate: boolean) => {
    if (animate) colPrev.set(colCurr);
    const dark = isDark();
    bgRgb = dark ? hex("#545149") : hex("#c4c1b7");
    bgAlpha = dark ? 0.42 : 0.58;

    // Expressive 4-step Anthropic emerald ramp with wider contrast between low & high tiers
    const greenRamp: RGB[] = dark
      ? [hex("#1c4436"), hex("#267557"), hex("#38aa80"), hex("#65dfb0")]
      : [hex("#c3e3d6"), hex("#6ec1a2"), hex("#149368"), hex("#035c3d")];
    const clayRamp: RGB[] = dark
      ? [hex("#5c4438"), hex("#9c5d43"), hex("#d47451"), hex("#f39c79")]
      : [hex("#edd4c6"), hex("#da9676"), hex("#c05531"), hex("#7f250d")];

    deepRgb =
      metric === "decline"
        ? hex(dark ? "#ffc2aa" : "#5e1706")
        : hex(dark ? "#99f5cd" : "#02442e");

    const rampPick = (ramp: RGB[], t: number): RGB => {
      const u = Math.max(0, Math.min(1, t)) * (ramp.length - 1);
      const i = Math.min(ramp.length - 2, Math.floor(u));
      return lerp3(ramp[i], ramp[i + 1], u - i);
    };

    const maxP = Math.max(...data.counties.map((c) => c.primary.y2025));
    const maxT = Math.max(...data.counties.map((c) => c.total.y2025));

    for (let i = 0; i < data.counties.length; i++) {
      const u = data.counties[i];
      let rgb: RGB;
      let a = 0.94;
      if (metric === "primary25") {
        const t = Math.pow(u.primary.y2025 / maxP, 0.46);
        rgb = rampPick(greenRamp, t);
        a = 0.72 + 0.26 * t;
      } else if (metric === "total25") {
        const t = Math.pow(u.total.y2025 / maxT, 0.46);
        rgb = rampPick(greenRamp, t);
        a = 0.72 + 0.26 * t;
      } else if (metric === "decline") {
        const t = Math.max(0, Math.min(1, (-u.primary.change - 14) / 34));
        rgb = rampPick(clayRamp, t);
        a = 0.74 + 0.24 * t;
      } else {
        const m = u.primary.decomp[1];
        if (m >= 0) {
          const t = Math.min(1, m / 9);
          rgb = lerp3(dark ? hex("#324f45") : hex("#cbe4da"), dark ? hex("#65dfb0") : hex("#046c48"), Math.pow(t, 0.68));
          a = 0.76 + 0.22 * t;
        } else {
          const t = Math.min(1, -m / 7.5);
          rgb = lerp3(dark ? hex("#59443c") : hex("#ecd6ca"), dark ? hex("#ed8864") : hex("#a83b1b"), Math.pow(t, 0.68));
          a = 0.76 + 0.22 * t;
        }
      }
      colCurr[i * 4] = rgb[0];
      colCurr[i * 4 + 1] = rgb[1];
      colCurr[i * 4 + 2] = rgb[2];
      colCurr[i * 4 + 3] = a;
    }
    if (!animate) colPrev.set(colCurr);
    colorT0 = animate && !still ? performance.now() : -1e9;
    renderLegend();
  };

  const renderLegend = () => {
    const labels: Record<GeoMetric, [string, string, string]> = zh
      ? {
          primary25: ["小学适龄较少", "2025 年小学适龄人口", "人口集中"],
          decline: ["降幅较缓（<20%）", "2025—2030 小学降幅", "深降（>40%）"],
          migration: ["净迁出压低", "净迁移对小学降幅的贡献", "净迁入抬高"],
          total25: ["常住人口较少", "2025 年常住人口", "人口集中"],
        }
      : {
          primary25: ["Fewer pupils", "2025 primary-age children", "Dense"],
          decline: ["Mild (<20%)", "2025–2030 primary decline", "Steep (>40%)"],
          migration: ["Outflow drag", "Net migration effect", "Inflow lift"],
          total25: ["Sparse", "2025 residents", "Dense"],
        };
    const [lo, mid, hi] = labels[metric];
    legendEl.dataset.tone = metric;
    legendEl.innerHTML = `<span class="gl-lo">${lo}</span><i class="gl-bar" aria-hidden="true"></i><span class="gl-hi">${hi}</span><span class="gl-mid">${mid}</span>`;
  };

  // Camera & zoom state
  let W = 0, H = 0, dpr = 1;
  let baseScale = 400;
  const homeCam = () => ({ cx: geo.aspect * 0.5, cy: 0.5, z: 1 });
  let cam = homeCam();
  let targetCam = homeCam();
  let zoomAnim: { t0: number; dur: number; from: typeof cam; to: typeof cam } | null = null;
  let zoomedCity = -1;
  let hoveredCity = -1;
  let hoveredCounty = -1;
  let dimLevel = 0;

  const camForCity = (ci: number) => {
    const [x0, y0, x1, y1] = geo.cities[ci].b;
    const bw = Math.max(0.08, x1 - x0);
    const bh = Math.max(0.08, y1 - y0);
    const scaleNeeded = Math.min((W * 0.72) / bw, (H * 0.72) / bh);
    const z = Math.max(1.6, Math.min(5.2, scaleNeeded / baseScale));
    return { cx: (x0 + x1) * 0.5, cy: (y0 + y1) * 0.5, z };
  };
  const geoToScreen = (gx: number, gy: number) => {
    const sc = baseScale * cam.z;
    return [(gx - cam.cx) * sc + W * 0.5, (gy - cam.cy) * sc + H * 0.5] as const;
  };
  const screenToGeo = (sx: number, sy: number) => {
    const sc = baseScale * cam.z;
    return [(sx - W * 0.5) / sc + cam.cx, (sy - H * 0.5) / sc + cam.cy] as const;
  };
  const tweenTo = (to: typeof cam, dur: number) => {
    targetCam = { ...to };
    if (still) {
      cam = { ...to };
      zoomAnim = null;
      syncControls();
      positionLabels();
      kick();
      return;
    }
    zoomAnim = { t0: performance.now(), dur, from: { ...cam }, to: { ...to } };
    kick();
  };

  // Labels
  interface LabelNode {
    el: HTMLButtonElement;
    gx: number;
    gy: number;
    cityIdx: number;
    countyIdx: number;
  }
  let labelNodes: LabelNode[] = [];

  const metricText = (u: Unit) => {
    if (metric === "primary25") return nf(u.primary.y2025);
    if (metric === "total25") return nf(u.total.y2025);
    if (metric === "decline") return pct(u.primary.change);
    return `${pts(u.primary.decomp[1])}${zh ? " 点" : " pp"}`;
  };

  const buildLabels = () => {
    labelNodes = [];
    const frag = document.createDocumentFragment();
    if (zoomedCity < 0) {
      data.cities.forEach((city, ci) => {
        const [gx, gy] = geo.cities[ci].l;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "geo-lab";
        const shortName = zh ? city.name.replace(/市$/, "") : city.name;
        btn.innerHTML = `<span class="gl-n">${shortName}</span><span class="gl-v">${metricText(city)}</span>`;
        btn.addEventListener("mouseenter", () => {
          hoveredCity = ci;
          hoveredCounty = -1;
          syncLabelHot();
          kick();
        });
        btn.addEventListener("mouseleave", () => {
          if (hoveredCity === ci) {
            hoveredCity = -1;
            syncLabelHot();
            kick();
          }
        });
        btn.addEventListener("click", () => focusCity(ci));
        frag.appendChild(btn);
        labelNodes.push({ el: btn, gx, gy, cityIdx: ci, countyIdx: -1 });
      });
    } else {
      data.counties.forEach((u, ui) => {
        if (u.city !== zoomedCity) return;
        const [gx, gy] = geo.counties[ui].l;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "geo-lab geo-lab-sub";
        btn.innerHTML = `<span class="gl-n">${u.name}</span><span class="gl-v">${metricText(u)}</span>`;
        btn.addEventListener("mouseenter", () => {
          hoveredCounty = ui;
          hoveredCity = zoomedCity;
          syncLabelHot();
          kick();
        });
        btn.addEventListener("mouseleave", () => {
          if (hoveredCounty === ui) {
            hoveredCounty = -1;
            syncLabelHot();
            kick();
          }
        });
        btn.addEventListener("click", () => opts.onSelectUnit(`c${ui}`));
        frag.appendChild(btn);
        labelNodes.push({ el: btn, gx, gy, cityIdx: zoomedCity, countyIdx: ui });
      });
    }
    labelsEl.replaceChildren(frag);
    positionLabels();
    syncLabelHot();
  };

  const positionLabels = () => {
    const placed = labelNodes.map((node) => {
      const [sx, sy] = geoToScreen(node.gx, node.gy);
      return { node, sx, sy, w: zoomedCity >= 0 ? 84 : 68, h: zoomedCity >= 0 ? 36 : 32 };
    });
    if (zoomedCity >= 0 && placed.length > 1) {
      for (let iter = 0; iter < 28; iter++) {
        for (let i = 0; i < placed.length; i++) {
          for (let j = i + 1; j < placed.length; j++) {
            const a = placed[i], b = placed[j];
            const dx = b.sx - a.sx, dy = b.sy - a.sy;
            const ox = (a.w + b.w) * 0.5 - Math.abs(dx);
            const oy = (a.h + b.h) * 0.5 - Math.abs(dy);
            if (ox > 0 && oy > 0) {
              if (oy <= ox * 1.15) {
                const push = (dy >= 0 ? 1 : -1) * oy * 0.52;
                a.sy -= push;
                b.sy += push;
              } else {
                const push = (dx >= 0 ? 1 : -1) * ox * 0.45;
                a.sx -= push;
                b.sx += push;
              }
            }
          }
        }
      }
    }
    for (const p of placed) {
      const inside = p.sx > 24 && p.sx < W - 24 && p.sy > 18 && p.sy < H - 18;
      p.node.el.style.transform = `translate3d(${p.sx.toFixed(1)}px, ${p.sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
      p.node.el.style.opacity = inside ? "" : "0";
      p.node.el.style.pointerEvents = inside ? "" : "none";
    }
  };

  const syncLabelHot = () => {
    const anyHot = hoveredCity >= 0 || hoveredCounty >= 0;
    labelsEl.classList.toggle("is-lit", anyHot);
    for (const n of labelNodes) {
      const hot = zoomedCity >= 0 ? n.countyIdx === hoveredCounty : n.cityIdx === hoveredCity;
      n.el.classList.toggle("is-hot", hot);
    }
  };

  const renderCrumbAndCards = () => {
    if (zoomedCity < 0) {
      crumbEl.innerHTML = `<span class="gc-cur">${zh ? "辽宁全省 · 14 座城市" : "Liaoning · 14 cities"}</span><span class="gc-hint">${zh ? "点击任一城市放大查看区县" : "Click a city to zoom into its county units"}</span>`;
    } else {
      const city = data.cities[zoomedCity];
      const count = data.counties.filter((c) => c.city === zoomedCity).length;
      crumbEl.innerHTML = `<button type="button" class="gc-back" data-gc-back>← ${zh ? "返回全省" : "All Liaoning"}</button><span class="gc-sep">/</span><span class="gc-cur">${city.name}</span><span class="gc-hint">${zh ? `${count} 个县级单元 · 点击区县读档案` : `${count} county units · click any to read`}</span>`;
      crumbEl.querySelector("[data-gc-back]")?.addEventListener("click", resetView);
    }

    const items =
      zoomedCity < 0
        ? data.cities
            .map((u, i) => ({ u, key: `t${i}`, sub: `${data.counties.filter((c) => c.city === i).length}${zh ? " 个县级单元" : " units"}`, ci: i }))
            .sort((a, b) => b.u.primary.y2025 - a.u.primary.y2025)
        : data.counties
            .map((u, i) => ({ u, key: `c${i}`, sub: zh ? `证据 ${u.grade} 级` : `Grade ${u.grade}`, ci: -1 }))
            .filter((x) => x.u.city === zoomedCity)
            .sort((a, b) => a.u.primary.change - b.u.primary.change);

    listEl.innerHTML = items
      .map(
        ({ u, key, sub, ci }) => `
        <li class="geo-card">
          <button type="button" class="geo-card-hit" data-gkey="${key}" data-gci="${ci}">
            <span class="gct">${u.name}</span>
            <span class="gcs">${sub}</span>
            <span class="gcb">${metricText(u)}</span>
            <span class="gcm">${zh ? "小学 2025→2030" : "Primary 2025→2030"} ${pct(u.primary.change)} · ${zh ? "迁移" : "Mig."} ${pts(u.primary.decomp[1])}</span>
          </button>
        </li>`,
      )
      .join("");

    listEl.querySelectorAll<HTMLButtonElement>(".geo-card-hit").forEach((b) => {
      b.addEventListener("click", () => {
        const ci = Number(b.dataset.gci);
        if (ci >= 0) {
          focusCity(ci);
          stage.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "nearest" });
        } else {
          opts.onSelectUnit(b.dataset.gkey!);
        }
      });
    });
  };

  const syncControls = () => {
    const atHome = zoomedCity < 0 && targetCam.z <= 1.03;
    zoomOutBtn.disabled = targetCam.z <= 1.03;
    resetBtn.disabled = atHome;
    zoomInBtn.disabled = targetCam.z >= 5.0;
  };

  const focusCity = (ci: number) => {
    zoomedCity = ci;
    hoveredCity = -1;
    hoveredCounty = -1;
    tipEl.hidden = true;
    labelsEl.classList.add("is-fading");
    tweenTo(camForCity(ci), 760);
    syncControls();
    renderCrumbAndCards();
    window.setTimeout(() => {
      buildLabels();
      labelsEl.classList.remove("is-fading");
    }, still ? 0 : 210);
  };

  const resetView = () => {
    const wasCity = zoomedCity >= 0;
    zoomedCity = -1;
    hoveredCity = -1;
    hoveredCounty = -1;
    tipEl.hidden = true;
    if (wasCity) labelsEl.classList.add("is-fading");
    tweenTo(homeCam(), 640);
    syncControls();
    renderCrumbAndCards();
    window.setTimeout(() => {
      buildLabels();
      labelsEl.classList.remove("is-fading");
    }, still || !wasCity ? 0 : 180);
  };

  zoomInBtn.addEventListener("click", () => {
    tweenTo({ ...targetCam, z: Math.min(5.2, targetCam.z * 1.55) }, 420);
    syncControls();
  });
  zoomOutBtn.addEventListener("click", () => {
    const z = Math.max(1, targetCam.z / 1.55);
    if (z <= 1.04) resetView();
    else {
      tweenTo({ ...targetCam, z }, 420);
      syncControls();
    }
  });
  resetBtn.addEventListener("click", resetView);

  let dragging = false, moved = false, dragX = 0, dragY = 0;
  stage.addEventListener("pointerdown", (e) => {
    if ((e.target as HTMLElement).closest("button")) return;
    dragging = true;
    moved = false;
    dragX = e.clientX;
    dragY = e.clientY;
    zoomAnim = null;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect();
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    if (dragging) {
      const dx = e.clientX - dragX, dy = e.clientY - dragY;
      if (Math.hypot(dx, dy) > 4) moved = true;
      if (moved && targetCam.z > 1.02) {
        const sc = baseScale * targetCam.z;
        targetCam.cx = Math.max(0.05, Math.min(geo.aspect - 0.05, targetCam.cx - dx / sc));
        targetCam.cy = Math.max(0.05, Math.min(0.95, targetCam.cy - dy / sc));
        dragX = e.clientX;
        dragY = e.clientY;
        kick();
      }
      return;
    }
    if ((e.target as HTMLElement).closest(".geo-ctl")) {
      tipEl.hidden = true;
      return;
    }
    const [gx, gy] = screenToGeo(sx, sy);
    const ui = hitCountyAt(gx, gy);
    if (ui >= 0) {
      const u = data.counties[ui];
      const ci = u.city ?? 0;
      hoveredCity = ci;
      hoveredCounty = zoomedCity >= 0 && ci === zoomedCity ? ui : -1;
      const target = hoveredCounty >= 0 ? u : data.cities[ci];
      const extra = hoveredCounty >= 0 ? `${pct(u.primary.change)} · ${nf(u.primary.y2025)}` : `${metricText(target)} · ${pct(target.primary.change)}`;
      tipEl.innerHTML = `<b>${target.name}</b> ${extra}`;
      tipEl.hidden = false;
      tipEl.style.left = `${sx}px`;
      tipEl.style.top = `${sy}px`;
      tipEl.toggleAttribute("data-left", sx > W - 210);
      stage.style.cursor = "pointer";
    } else {
      hoveredCity = -1;
      hoveredCounty = -1;
      tipEl.hidden = true;
      stage.style.cursor = targetCam.z > 1.03 ? "grab" : "";
    }
    syncLabelHot();
    kick();
  });
  stage.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    if (!moved) {
      const r = stage.getBoundingClientRect();
      const [gx, gy] = screenToGeo(e.clientX - r.left, e.clientY - r.top);
      const ui = hitCountyAt(gx, gy);
      if (ui >= 0) {
        const ci = data.counties[ui].city ?? 0;
        if (zoomedCity >= 0 && ci === zoomedCity) opts.onSelectUnit(`c${ui}`);
        else focusCity(ci);
      }
    }
  });
  stage.addEventListener("pointerleave", () => {
    dragging = false;
    hoveredCity = -1;
    hoveredCounty = -1;
    tipEl.hidden = true;
    syncLabelHot();
    kick();
  });
  stage.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomAnim = null;
      const nz = Math.max(1, Math.min(5.2, targetCam.z * Math.exp(-e.deltaY * 0.003)));
      if (nz <= 1.02) targetCam = homeCam();
      else targetCam.z = nz;
      syncControls();
      kick();
    },
    { passive: false },
  );

  metricBtns.forEach((b) => b.addEventListener("click", () => setMetric(b.dataset.geoMetric as GeoMetric)));

  const setMetric = (m: GeoMetric) => {
    if (metric === m) return;
    metric = m;
    metricBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.geoMetric === m)));
    computeColors(true);
    buildLabels();
    renderCrumbAndCards();
    kick();
  };

  let raf = 0, lastNow = 0;
  const kick = () => {
    if (!raf && W > 0) raf = requestAnimationFrame(frame);
  };
  const baseDotSize = () => Math.max(2.0, Math.min(4.0, (W < 640 ? 2.0 : 2.55) * Math.pow(cam.z, 0.36)));

  const draw2D = (colorBlend: number) => {
    if (!c2) return;
    c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2.clearRect(0, 0, W, H);
    const sc = baseScale * cam.z;
    const sz = baseDotSize();
    // Neighbors
    c2.fillStyle = `rgb(${Math.round(bgRgb[0] * 255)},${Math.round(bgRgb[1] * 255)},${Math.round(bgRgb[2] * 255)})`;
    for (let i = 0; i < geo.nBg; i++) {
      const sx = (geo.bgX[i] - cam.cx) * sc + W * 0.5;
      const sy = (geo.bgY[i] - cam.cy) * sc + H * 0.5;
      if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue;
      c2.globalAlpha = bgAlpha * geo.bgFade[i];
      c2.fillRect(sx - sz * 0.35, sy - sz * 0.35, sz * 0.75, sz * 0.75);
    }
    // Liaoning
    for (let i = 0; i < geo.n; i++) {
      const sx = (geo.x[i] - cam.cx) * sc + W * 0.5;
      const sy = (geo.y[i] - cam.cy) * sc + H * 0.5;
      if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue;
      const u = geo.county[i];
      const tier = geo.tier[i] / 3;
      const r = colPrev[u * 4] + (colCurr[u * 4] - colPrev[u * 4]) * colorBlend;
      const g = colPrev[u * 4 + 1] + (colCurr[u * 4 + 1] - colPrev[u * 4 + 1]) * colorBlend;
      const b = colPrev[u * 4 + 2] + (colCurr[u * 4 + 2] - colPrev[u * 4 + 2]) * colorBlend;
      c2.globalAlpha = colCurr[u * 4 + 3] * (0.74 + 0.26 * tier);
      c2.fillStyle = `rgb(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)})`;
      const d = sz * (0.8 + 0.34 * tier);
      c2.beginPath();
      c2.arc(sx, sy, d * 0.5, 0, Math.PI * 2);
      c2.fill();
    }
    c2.globalAlpha = 1;
  };

  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(50, lastNow ? now - lastNow : 16);
    lastNow = now;
    let busy = false;

    if (zoomAnim) {
      const p = Math.min(1, (now - zoomAnim.t0) / zoomAnim.dur);
      const o = damped(p);
      const z0 = zoomAnim.from.z, z1 = zoomAnim.to.z;
      const z = z0 * Math.pow(z1 / z0, o);
      const a = Math.abs(z1 - z0) > 0.001 ? (1 / z0 - 1 / z) / (1 / z0 - 1 / z1) : o;
      cam.z = z;
      cam.cx = zoomAnim.from.cx + (zoomAnim.to.cx - zoomAnim.from.cx) * a;
      cam.cy = zoomAnim.from.cy + (zoomAnim.to.cy - zoomAnim.from.cy) * a;
      positionLabels();
      if (p < 1) busy = true;
      else zoomAnim = null;
    } else {
      const k = still ? 1 : 1 - Math.exp(-dt / 62);
      const diff = Math.abs(targetCam.cx - cam.cx) + Math.abs(targetCam.cy - cam.cy) + Math.abs(targetCam.z - cam.z);
      if (diff > 0.0005) {
        cam.cx += (targetCam.cx - cam.cx) * k;
        cam.cy += (targetCam.cy - cam.cy) * k;
        cam.z += (targetCam.z - cam.z) * k;
        positionLabels();
        busy = true;
      } else {
        cam.cx = targetCam.cx;
        cam.cy = targetCam.cy;
        cam.z = targetCam.z;
      }
    }

    const wantDim = hoveredCity >= 0 || hoveredCounty >= 0 || zoomedCity >= 0 ? 1 : 0;
    const dk = still ? 1 : 1 - Math.exp(-dt / 90);
    if (Math.abs(wantDim - dimLevel) > 0.004) {
      dimLevel += (wantDim - dimLevel) * dk;
      busy = true;
    } else dimLevel = wantDim;

    const colorBlend = still ? 1 : Math.min(1, (now - colorT0) / 380);
    if (colorBlend < 1) busy = true;

    if (gl && prog && vao) {
      gl.viewport(0, 0, cv.width, cv.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog.p);
      gl.bindVertexArray(vao);
      const u = prog.u;
      gl.uniform2f(u.uView, W, H);
      gl.uniform4f(u.uCam, cam.cx, cam.cy, baseScale * cam.z, cam.z);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uSize, baseDotSize());
      gl.uniform4fv(u["uCol[0]"], colCurr);
      gl.uniform4fv(u["uPrev[0]"], colPrev);
      gl.uniform1f(u.uBlend, colorBlend);
      gl.uniform3fv(u.uBgCol, bgRgb);
      gl.uniform1f(u.uBgAlpha, bgAlpha);
      gl.uniform1f(u.uFocusCity, hoveredCity);
      gl.uniform1f(u.uFocusCounty, hoveredCounty);
      gl.uniform1f(u.uZoomCity, zoomedCity);
      gl.uniform1f(u.uDim, dimLevel);
      gl.uniform3fv(u.uDeep, deepRgb);
      gl.drawArrays(gl.POINTS, 0, totalPts);
    } else {
      draw2D(colorBlend);
    }

    if (busy) kick();
    else lastNow = 0;
  };

  const resize = () => {
    const r = stage.getBoundingClientRect();
    const nw = Math.round(r.width), nh = Math.round(r.height);
    if (nw < 40 || nh < 40) return;
    W = nw;
    H = nh;
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    baseScale = Math.min((W - 88) / geo.aspect, (H - 44) / 1.0);
    if (zoomedCity >= 0) {
      targetCam = camForCity(zoomedCity);
      cam = { ...targetCam };
    }
    positionLabels();
    kick();
  };

  const snapshotViewportDots = (): DotCloud => {
    const r = stage.getBoundingClientRect();
    const sc = baseScale * cam.z;
    const sz = baseDotSize();
    const maxN = geo.n + Math.ceil(geo.nBg / 2);
    const x = new Float32Array(maxN);
    const y = new Float32Array(maxN);
    const rgba = new Float32Array(maxN * 4);
    const size = new Float32Array(maxN);
    let out = 0;

    // Sample visible Liaoning dots
    for (let i = 0; i < geo.n; i++) {
      const sx = (geo.x[i] - cam.cx) * sc + W * 0.5;
      const sy = (geo.y[i] - cam.cy) * sc + H * 0.5;
      if (sx < -10 || sx > W + 10 || sy < -10 || sy > H + 10) continue;
      const u = geo.county[i];
      const tier = geo.tier[i] / 3;
      x[out] = r.left + sx;
      y[out] = r.top + sy;
      rgba[out * 4] = colCurr[u * 4];
      rgba[out * 4 + 1] = colCurr[u * 4 + 1];
      rgba[out * 4 + 2] = colCurr[u * 4 + 2];
      rgba[out * 4 + 3] = colCurr[u * 4 + 3] * (0.74 + 0.26 * tier);
      size[out] = sz * (0.8 + 0.34 * tier);
      out++;
    }
    // Sample every 2nd visible neighbor dot
    for (let i = 0; i < geo.nBg; i += 2) {
      const sx = (geo.bgX[i] - cam.cx) * sc + W * 0.5;
      const sy = (geo.bgY[i] - cam.cy) * sc + H * 0.5;
      if (sx < 10 || sx > W - 10 || sy < 10 || sy > H - 10) continue;
      x[out] = r.left + sx;
      y[out] = r.top + sy;
      rgba[out * 4] = bgRgb[0];
      rgba[out * 4 + 1] = bgRgb[1];
      rgba[out * 4 + 2] = bgRgb[2];
      rgba[out * 4 + 3] = bgAlpha * geo.bgFade[i];
      size[out] = sz * 0.8;
      out++;
    }
    return {
      x: x.subarray(0, out),
      y: y.subarray(0, out),
      rgba: rgba.subarray(0, out * 4),
      size: size.subarray(0, out),
    };
  };

  computeColors(false);
  buildLabels();
  renderCrumbAndCards();
  syncControls();

  return {
    prepareForMorph: () => {
      resize();
      cv.style.opacity = "0";
      labelsEl.classList.add("is-entering");
    },
    revealCanvas: (animateLabels: boolean) => {
      cv.style.opacity = "";
      kick();
      if (animateLabels) {
        window.setTimeout(() => labelsEl.classList.remove("is-entering"), 60);
      } else {
        labelsEl.classList.remove("is-entering");
      }
    },
    snapshotViewportDots,
    resize,
    setMetric,
    resetView,
    refreshTheme: () => {
      computeColors(false);
      kick();
    },
  };
}
