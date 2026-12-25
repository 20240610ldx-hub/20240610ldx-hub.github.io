/**
 * The particle field behind the population study (views/StudyView.astro).
 *
 * After the reference microsite's ("Your thoughts on AI"). One field of dots sits behind the page
 * and has a place in each of a sequence of formations: a wall of the study's quotes after the
 * hero, a globe under the counted intro, the hundred county units, then a stippled picture beside
 * each finding, and a crowd at the end. Scroll carries it from one to the next.
 *
 * Two rules, both read off the reference frame by frame (2026-12-21):
 *   - the dots that fly are the dots of the picture. Nothing cross-fades: a picture is finished
 *     when its last dot sits down, and only its labels fade in after;
 *   - a picture is drawn with one mark, a dot of one size, and its tones come from spacing alone.
 *     The pictures are drawn ahead of time (tools/stipple) and arrive as lists of dots.
 * The motion itself is in the renderer (scripts/grains.ts).
 *
 * The opening: the hero's sentence zooms out, its scale falling exponentially with scroll, while a
 * second, 2D canvas writes the study's other quotes round it at the same scale and in the same
 * type; as the text grows small each quote turns into word-length strokes, which are dots of the
 * field, and once the pin lets go they gather into the globe.
 *
 * Without it (reduced motion, no WebGL) the pictures are painted once, in place.
 */

import { GrainField, MAX_CELLS, SLOTS, sceneDots, sceneMeta, type Grains, type SceneDots, type SceneMeta } from "./grains";
import { adults, covers, kids, stipple } from "./figures";

type Dot = { x: number; y: number; r: number; a: number; c: number };
type Place = {
  u: number;
  v: number;
  hx: number;
  hy: number;
  a: number;
  c: number;
  /** on the wall: centre and half sizes in wall units, and the tile (cell) it belongs to */
  w?: [number, number, number, number, number];
  /** on the globe: unit-sphere x, y, z and kind (>0 rotates in 3D, <0 stays on horizon rim) */
  s?: [number, number, number, number];
};

interface Formation {
  /** the element whose box the formation lives in */
  box: HTMLElement;
  places: Place[];
  /** what gets the "in" class while this formation is settled */
  fig?: HTMLElement;
  wall?: boolean;
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** small seeded generator (mulberry32), so a page draws the same field every visit */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Colours, read from CSS so they follow the theme. Indexes are stable for a build. */
class Palette {
  list: string[] = [];
  private at = new Map<string, number>();
  ink = 0;
  soft = 0;
  accents: number[] = [];
  /** the pictures' colour slots, in tools/stipple's order */
  slots: number[] = [];
  constructor(root: HTMLElement) {
    const cs = getComputedStyle(root);
    const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
    this.ink = this.add(v("--fg-1", "#141413"));
    this.soft = this.add(v("--fg-3", "#87867f"));
    this.slots = SLOTS.map((s) => this.add(v(s, "#55534e")));
    this.accents = [4, 5, 3].map((k) => this.slots[k]);
  }
  add(colour: string): number {
    const key = colour.replace(/\s+/g, "");
    let i = this.at.get(key);
    if (i === undefined) {
      i = this.list.length;
      this.list.push(colour);
      this.at.set(key, i);
    }
    return i;
  }
}

/** Places as the renderer takes them, n of them, in a left-to-right sweep. Dot i takes the i-th
 *  place in every formation, so neighbours stay neighbours on the way. Spare dots wait unseen on
 *  top of real ones. */
function pack(places: Place[], n: number, pal: Palette, rand: () => number): Grains {
  const list = places.slice(0, n);
  if (list.length === 0) list.push({ u: 0.5, v: 0.5, hx: 1, hy: 1, a: 0, c: 0 });
  const real = list.length;
  while (list.length < n) list.push({ ...list[Math.floor(rand() * real)], a: 0 });
  list.sort((p, q) => p.u + p.v * 0.35 - (q.u + q.v * 0.35));
  const pos = new Float32Array(n * 4), col = new Uint8Array(n * 4);
  const wall = list.some((p) => p.w) ? new Float32Array(n * 3) : undefined;
  const sphere = list.some((p) => p.s) ? new Float32Array(n * 4) : undefined;
  const rgb = pal.list.map(rgbOf);
  list.forEach((p, i) => {
    pos.set([p.u, p.v, p.w ? p.w[2] : p.hx, p.w ? p.w[3] : p.hy], i * 4);
    const [r, g, b] = rgb[p.c];
    col.set([r, g, b, Math.round(clamp01(p.a) * 255)], i * 4);
    if (wall && p.w) wall.set([p.w[0], p.w[1], p.w[4]], i * 3);
    if (sphere && p.s) sphere.set(p.s, i * 4);
  });
  return { pos, col, wall, sphere };
}

/** a picture fitted into its box: its solid part fills the space set aside, and it is centred */
function fit(m: SceneMeta, w: number, h: number) {
  const [x0, y0, x1, y1] = m.box;
  const k = Math.min(w / (x1 - x0), h / (y1 - y0));
  return { k, ox: (w - (x1 - x0) * k) / 2 - x0 * k, oy: (h - (y1 - y0) * k) / 2 - y0 * k };
}
const editionFor = (w: number) => (w < 460 ? "sm" : "lg") as "sm" | "lg";
/** a dot is about 1.9px across at full size, and shrinks a little with the picture */
const dotR = (k: number, ed: "sm" | "lg") => 0.95 * Math.min(1.25, Math.max(0.72, ed === "sm" ? k / 0.6 : k));

/** the picture's labels, as real text over it */
function labels(box: HTMLElement, m: SceneMeta, f: { k: number; ox: number; oy: number }, zh: boolean, small: boolean) {
  box.querySelectorAll(".scene-label").forEach((e) => e.remove());
  for (const l of m.labels) {
    const el = document.createElement("span");
    el.className = "scene-label";
    el.dataset.align = l.align;
    if (l.big) el.dataset.big = "";
    if (l.tone) el.style.color = `var(--dot-${l.tone})`;
    el.textContent = small && l.short ? l.short : zh ? l.zh : l.en;
    el.style.left = `${(f.ox + l.x * f.k).toFixed(1)}px`;
    el.style.top = `${(f.oy + l.y * f.k).toFixed(1)}px`;
    box.append(el);
  }
  // on a narrow screen a label near the edge can run past the page and make it scroll sideways:
  // slide any such label back inside its picture
  const b = box.getBoundingClientRect();
  if (b.width === 0) return;
  box.querySelectorAll<HTMLElement>(".scene-label").forEach((el) => {
    const r = el.getBoundingClientRect();
    const shift = r.right > b.right ? b.right - r.right : r.left < b.left ? b.left - r.left : 0;
    if (shift) el.style.left = `${(parseFloat(el.style.left) + shift).toFixed(1)}px`;
  });
}

/** Reduced motion, or no WebGL: each picture is painted once, whole, where it belongs. */
export function paintStill(root: HTMLElement) {
  const boxes = Array.from(root.querySelectorAll<HTMLElement>(".scene[data-scene]"));
  if (boxes.length === 0) return;
  root.dataset.still = "";
  const zh = root.lang !== "en";
  const paint = () => {
    const pal = new Palette(root);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    for (const box of boxes) {
      const name = box.dataset.scene as string, m = sceneMeta(name);
      const w = box.clientWidth, h = box.clientHeight;
      if (!m || w === 0) continue;
      const ed = editionFor(w), f = fit(m, w, h), r = dotR(f.k, ed);
      labels(box, m, f, zh, ed === "sm");
      void sceneDots(name, ed).then((d) => {
        const cv = box.querySelector("canvas") ?? box.appendChild(document.createElement("canvas"));
        const pad = 40;
        cv.width = (w + pad * 2) * dpr;
        cv.height = (h + pad * 2) * dpr;
        cv.style.cssText = `position:absolute;left:${-pad}px;top:${-pad}px;width:${w + pad * 2}px;height:${h + pad * 2}px;pointer-events:none`;
        const g = cv.getContext("2d");
        if (!g) return;
        g.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
        for (let i = 0; i < d.n; i++) {
          g.globalAlpha = d.a[i] / 255;
          g.fillStyle = pal.list[pal.slots[d.c[i]]];
          g.beginPath();
          g.arc(f.ox + d.x[i] * f.k, f.oy + d.y[i] * f.k, r, 0, TAU);
          g.fill();
        }
      });
    }
  };
  paint();
  let timer = 0;
  addEventListener("resize", () => {
    clearTimeout(timer);
    timer = window.setTimeout(paint, 160);
  });
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
}

const rgbOf = (() => {
  let c: CanvasRenderingContext2D | null = null;
  return (colour: string): [number, number, number] => {
    c ??= document.createElement("canvas").getContext("2d");
    if (!c) return [128, 128, 128];
    c.fillStyle = "#808080";
    c.fillStyle = colour;
    const s = String(c.fillStyle);
    if (s[0] === "#") return [1, 3, 5].map((k) => parseInt(s.slice(k, k + 2), 16)) as [number, number, number];
    const m = s.match(/[\d.]+/g) ?? ["128", "128", "128"];
    return [+m[0], +m[1], +m[2]];
  };
})();

/** The dot field: one particle on each SVG dot, in its group's colour; the rest a fine stipple
 *  disc behind each group, tinted with the group's colour and fading toward its rim. */
function fieldPlaces(cluster: HTMLElement, n: number, pal: Palette, rand: () => number): Place[] {
  const R = cluster.getBoundingClientRect();
  if (R.width === 0) return [];
  // read the geometry from the SVG itself: the circles may still be scaled down for their reveal
  const groups = Array.from(cluster.querySelectorAll("svg")).map((svg) => {
    const b = svg.getBoundingClientRect();
    const vb = svg.viewBox.baseVal;
    const k = vb.width ? b.width / vb.width : 1;
    const circles = Array.from(svg.querySelectorAll("circle"));
    const colour = circles[0] ? pal.add(getComputedStyle(circles[0]).fill) : pal.accents[3];
    const dots = circles.map((c) => ({
      x: b.left - R.left + (c.cx.baseVal.value - vb.x) * k,
      y: b.top - R.top + (c.cy.baseVal.value - vb.y) * k,
      r: c.r.baseVal.value * k,
    }));
    const cx = b.left - R.left + (0 - vb.x) * k;
    const cy = b.top - R.top + (0 - vb.y) * k;
    const reach = Math.max(8, ...dots.map((d) => Math.hypot(d.x - cx, d.y - cy) + d.r));
    return { colour, dots, cx, cy, reach };
  });
  const out: Place[] = [];
  for (const g of groups) for (const d of g.dots) out.push({ u: d.x / R.width, v: d.y / R.height, hx: d.r, hy: d.r, a: 1, c: g.colour });
  // the stipple: shared out by disc area
  const left = Math.max(0, n - out.length);
  const area = groups.reduce((s, g) => s + g.reach * g.reach, 0) || 1;
  for (const g of groups) {
    const m = Math.round((left * g.reach * g.reach) / area);
    const rad = g.reach * 1.32;
    for (let i = 0; i < m; i++) {
      const t = (i + 0.5) / m;
      const r = rad * Math.sqrt(t) + (rand() - 0.5) * 3;
      const ang = i * GOLDEN + rand() * 0.3;
      const fade = 1 - t * 0.65;
      out.push({
        u: (g.cx + Math.cos(ang) * r) / R.width,
        v: (g.cy + Math.sin(ang) * r) / R.height,
        hx: 0.95,
        hy: 0.95,
        a: (0.22 + rand() * 0.16) * fade,
        c: g.colour,
      });
    }
  }
  return out;
}

/** The 3D rotating stipple globe the wall's strokes gather into, after Anthropic's dotted Earth.
 *  Its continents are the study's own groups distributed across the full 3D sphere (largest facing
 *  the viewer initially), surrounded by a 3D latitude/longitude dotted graticule and a delicate
 *  horizon rim. The shader rotates the sphere live in 3D, starts it in monochrome ink matching the
 *  dissolving quotes, and blooms it into the groups' colours just before it breaks into the field. */
function globePlaces(box: HTMLElement, cluster: HTMLElement, n: number, pal: Palette, rand: () => number): Place[] {
  const R = box.getBoundingClientRect();
  if (R.width === 0) return [];
  const groups: { colour: number; n: number }[] = [];
  for (const svg of Array.from(cluster.querySelectorAll("svg"))) {
    const circles = svg.querySelectorAll("circle");
    if (circles.length > 0) groups.push({ colour: pal.add(getComputedStyle(circles[0]).fill), n: circles.length });
  }
  const total = groups.reduce((a, g) => a + g.n, 0) || 1;
  // distribute patches across the full 3D sphere, weighting the largest groups onto the opening face
  const order = groups.map((_, i) => i).sort((a, b) => groups[b].n - groups[a].n);
  const dir = (pol: number, az: number): [number, number, number] => [Math.sin(pol) * Math.cos(az), Math.sin(pol) * Math.sin(az), Math.cos(pol)];
  const ang = (a: [number, number, number], b: [number, number, number]) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  const patches: { c: [number, number, number]; r: number; g: number }[] = [];
  order.forEach((g, k) => {
    const r = 0.22 + 0.44 * Math.sqrt(groups[g].n / total);
    let best: { c: [number, number, number]; gap: number } | null = null;
    for (let t = 0; t < 240; t++) {
      const pol = k < 3 ? 0.22 + rand() * 0.72 : k < Math.ceil(order.length * 0.6) ? 0.45 + rand() * 1.15 : 0.7 + rand() * 2.1;
      const c = dir(pol, rand() * TAU);
      const gap = Math.min(...patches.map((q) => ang(q.c, c) - q.r - r), 9);
      if (!best || gap > best.gap) best = { c, gap };
      if (gap > 0.16) break;
    }
    patches.push({ c: best!.c, r, g });
  });
  // full jittered Fibonacci sphere so both hemispheres carry real 3D stipple continents
  const rag = (p: [number, number, number]) => 1 + 0.24 * Math.sin(p[0] * 7.3 + p[1] * 4.7) * Math.cos(p[1] * 6.9 - p[2] * 5.4) + 0.09 * Math.sin(p[0] * 19 + p[2] * 15);
  const make = (M: number) => {
    const land: { p: [number, number, number]; g: number; d: number }[] = [];
    const sea: [number, number, number][] = [];
    const jr = rng(77);
    const step = Math.sqrt((4 * Math.PI) / M);
    for (let k = 0; k < M; k++) {
      const y = 1 - (2 * (k + 0.5)) / M;
      const r = Math.sqrt(1 - y * y);
      const th = k * GOLDEN;
      let p: [number, number, number] = [Math.cos(th) * r, y, Math.sin(th) * r];
      p = [p[0] + (jr() - 0.5) * step * 0.65, p[1] + (jr() - 0.5) * step * 0.65, p[2] + (jr() - 0.5) * step * 0.65];
      const m = Math.hypot(...p);
      p = [p[0] / m, p[1] / m, p[2] / m];
      let hit = -1, hd = 0;
      for (let q = 0; q < patches.length; q++) {
        const d = ang(p, patches[q].c) / (patches[q].r * rag(p));
        if (d < 1 && (hit < 0 || d < hd)) [hit, hd] = [q, d];
      }
      if (hit >= 0) land.push({ p, g: patches[hit].g, d: hd });
    }
    return { land, sea };
  };
  let M = n * 2.4;
  let set = make(M);
  for (let it = 0; it < 4; it++) {
    const got = set.land.length;
    if (Math.abs(got / n - 0.84) < 0.03) break;
    M *= (n * 0.84) / Math.max(1, got);
    set = make(M);
  }
  // 3D dotted latitude parallels & meridians for the open ocean
  for (let la = -75; la <= 75; la += 15) {
    const c = Math.cos((la * Math.PI) / 180), y = Math.sin((la * Math.PI) / 180);
    const m = Math.max(8, Math.round(c * 44));
    for (let k = 0; k < m; k++) {
      const lo = (k / m) * TAU;
      const p: [number, number, number] = [c * Math.sin(lo), y, c * Math.cos(lo)];
      if (!patches.some((q) => ang(p, q.c) / (q.r * rag(p)) < 1.06)) set.sea.push(p);
    }
  }
  const rad = Math.min(R.width, R.height) / 2;
  const cx = R.width / 2, cy = R.height / 2;
  const at = (p: [number, number, number]) => ({ u: (cx + p[0] * rad) / R.width, v: (cy - p[1] * rad) / R.height });
  const out: Place[] = [];
  // each group's highlight dots on its own continent
  const dotR = Math.max(1.8, rad * 0.0115);
  const taken = new Set<number>();
  groups.forEach((g, gi) => {
    const mine = set.land.map((l, i) => i).filter((i) => set.land[i].g === gi && set.land[i].d < 0.82);
    for (let i = mine.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [mine[i], mine[j]] = [mine[j], mine[i]];
    }
    for (const i of mine.slice(0, g.n)) taken.add(i);
  });
  set.land.forEach((l, i) => {
    if (taken.has(i)) {
      out.push({ ...at(l.p), hx: dotR, hy: dotR, a: 0.96, c: groups[l.g].colour, s: [l.p[0], l.p[1], l.p[2], 1] });
    } else {
      const tint = (i * 7) % 10 < 7 ? groups[l.g].colour : pal.slots[0];
      out.push({ ...at(l.p), hx: 0.95, hy: 0.95, a: 0.86, c: tint, s: [l.p[0], l.p[1], l.p[2], 0.5] });
    }
  });
  for (const p of set.sea) {
    out.push({ ...at(p), hx: 0.8, hy: 0.8, a: 0.48, c: pal.slots[2], s: [p[0], p[1], p[2], 0] });
  }
  // subtle viewer-aligned horizon rim so the sphere's circular edge always reads cleanly
  for (let k = 0; k < 200; k++) {
    const a = (k / 200) * TAU;
    const rx = Math.cos(a), ry = Math.sin(a);
    out.push({ u: (cx + rx * rad) / R.width, v: (cy + ry * rad) / R.height, hx: 0.82, hy: 0.82, a: 0.36, c: pal.slots[1], s: [rx, ry, 0, -1] });
  }
  return out;
}

/** Coda for the population study, after the reference's closing crowd: children of every school
 *  age in staggered rows across the page, studying, at home and at play, each in dots, a dense
 *  row on the outline, an even scatter inside and a faint shadow laid back to the left. The top
 *  rows open round the links above them. A third of the children are only outlines, faint: the
 *  share of primary-age children the projection no longer counts by 2030 (-34.8%). Most are in
 *  the page's grey; a few wear the study's colours. Returns dots in box pixels.
 *  For a study of people at large ("folk") the crowd is townsfolk, adults with a child here and
 *  there, all drawn in full: nobody in it stands for a share that is lost. */
function crowdArt(box: HTMLElement, holes: DOMRect[], pal: Palette, rand: () => number, who: "kids" | "folk" = "kids"): Dot[] {
  const R = box.getBoundingClientRect();
  const W = R.width, H = R.height;
  if (W === 0) return [];
  const all = kids();
  const folk = who === "folk";
  const pool = folk ? [...adults(), ...all.filter((k) => k.pose !== "adult").slice(0, 12)] : all.filter((k) => k.pose !== "adult");
  // a ten-year-old (140 cm) about 100 px tall on a wide screen, as the reference's adults
  const scale = Math.min(1, Math.max(0.62, W / 1440));
  const perCm = 0.72 * scale;
  const pitchY = (folk ? 112 : 96) * scale, gapX = (folk ? 26 : 34) * scale, top = (folk ? 150 : 132) * scale;
  const gap = 2.4, fillK = 1.45;
  const tones = [4, 5, 3, 7].map((k) => pal.slots[k]);
  const hole = holes.map((h) => ({ x0: h.left - R.left - 64 * scale, x1: h.right - R.left + 64 * scale, y0: h.top - R.top - 40, y1: h.bottom - R.top + pitchY * 0.85 }));
  let dots: Dot[] = [];
  const order = pool.map((_, i) => i);
  let at = 0;
  const next = () => {
    if (at % order.length === 0) {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
    }
    return pool[order[at++ % order.length]];
  };
  const rows = Math.max(3, Math.floor((H - top) / pitchY) + 1);
  for (let r = 0; r < rows; r++) {
    const feet = top + r * pitchY;
    let x = -30 * scale + (r % 2 ? 48 : 0) * scale + rand() * 24 * scale;
    while (x < W + 40 * scale) {
      const k = next();
      const h = k.cm * perCm * (0.96 + rand() * 0.08);
      const s = h / k.h;
      const mirror = rand() < 0.45;
      // the figure's half widths about its feet, from its outline
      let lo = 0, hi = 0;
      for (const L of k.loops) for (let a = 0; a < L.length; a += 2) [lo, hi] = [Math.min(lo, L[a]), Math.max(hi, L[a])];
      const left = (mirror ? -hi : lo) * s, right = (mirror ? -lo : hi) * s;
      const cx = x - left;
      x = cx + right + gapX * (0.65 + rand() * 0.9);
      const fy = feet + (rand() - 0.5) * 8 * scale;
      const box0 = { x0: cx + left, x1: cx + right, y0: fy - h, y1: fy };
      if (hole.some((o) => box0.x1 > o.x0 && box0.x0 < o.x1 && box0.y1 > o.y0 && box0.y0 < o.y1)) continue;
      const gone = !folk && rand() < 0.348;
      const roll = rand();
      const c = !gone && roll < 0.14 ? tones[Math.floor(rand() * 4)] : pal.slots[0];
      // nearer figures hide what stands behind them, with a hair of paper round their edge
      const cv = covers(k, h, mirror, 0, 1.8);
      const [bx0, by0, bx1, by1] = cv.box;
      dots = dots.filter((d) => {
        const x = d.x - cx, y = d.y - fy;
        return x < bx0 || x > bx1 || y < by0 || y > by1 || !cv.at(x, y);
      });
      const st = stipple(k, h, rand, { gap: gone ? gap * 1.35 : gap, fill: fillK, mirror, shadow: gone ? 0 : 0.6 });
      const a = gone ? 0.3 : c === pal.slots[0] ? 0.95 : 0.92;
      for (const [px, py] of st.edge) dots.push({ x: cx + px, y: fy + py, r: 1.0, a, c });
      // the light comes from the right: the far side keeps more of its dots
      if (!gone) for (const [px, py] of st.fill) if (rand() < 0.86 - (0.34 * px) / Math.max(1, (right - left) / 2)) dots.push({ x: cx + px, y: fy + py, r: 0.92, a: a * 0.88, c });
      for (const [px, py, t] of st.shadow) if (rand() < 0.7) dots.push({ x: cx + px, y: fy + py, r: 0.9, a: 0.38 * (1 - 0.6 * t), c: pal.slots[0] });
    }
  }
  return dots.filter((d) => d.x > -2 && d.x < W + 2 && d.y > -2 && d.y < H + 2);
}


export function initField(root: HTMLElement): boolean {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const hero = root.querySelector<HTMLElement>("[data-hero]");
  const cluster = root.querySelector<HTMLElement>(".clusters");
  const figs = Array.from(root.querySelectorAll<HTMLElement>(".find .fig"));
  const wall = root.querySelector<HTMLElement>(".dust-wall");
  const opening = root.querySelector<HTMLElement>("[data-opening]");
  const pinEl = root.querySelector<HTMLElement>("[data-pin]");
  const says = hero?.querySelector<HTMLElement>("[data-says]");
  if (!hero || !cluster || !wall || !opening || !pinEl || !says) return false;
  const templates = Array.from(wall.querySelectorAll<HTMLElement>(".wq"));
  if (templates.length === 0) return false;
  const zh = root.lang !== "en";
  const ctl = Array.from(hero.querySelectorAll<HTMLElement>(".hero-ctl, .down"));
  const globe = root.querySelector<HTMLElement>("[data-globe]");
  const leadBox = root.querySelector<HTMLElement>(".pin-lead");
  const leads = Array.from(root.querySelectorAll<HTMLElement>("[data-lead]"));
  if (!globe || !leadBox) return false;
  // behind everything in the study, above the page background: text, cards, the study bar and
  // opaque surfaces all paint over it. The dots on one canvas, the wall's words on another.
  const layer = (name: string) => {
    const c = document.createElement("canvas");
    c.className = name;
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none";
    return c;
  };
  const canvas = layer("dust"), words = layer("dust-words");
  const field = GrainField.make(canvas);
  const ctx = words.getContext("2d");
  if (!field || !ctx) return false;
  root.prepend(canvas, words);
  // the quotes are measured in the hero's type, off screen
  wall.hidden = false;

  // ------------------------------------------------------------------------------- the opening
  /** a quote set as a tile: its lines (for the canvas to write) and word strokes (for when it
   *  turns to dust), all from the tile's centre, in wall units (CSS px at zoom 1) */
  type Line = { text: string; x: number; y: number; cap: boolean };
  type Run = { x: number; y: number; hx: number; hy: number; cap: boolean };
  type Tile = { w: number; h: number; lines: Line[]; runs: Run[] };
  /** a tile on the wall: centre in wall units (the hero's at 0, 0), its quote (-1: the hero), its
   *  radial distance from centre (for staggered fade-in), and the zoom progress at which it turns
   *  from text to segmented word strokes */
  type Cell = { x: number; y: number; t: number; rho: number; tau: number };
  type Ink = { family: string; style: string; weight: string; size: number; color: string };
  const S_END = 0.14; // the wall's scale when the zoom is done
  const P_A = 0.50, P_B = 0.84; // progress at which the outermost, then the hero, turn to strokes
  /** scale for zoom progress p: falls exponentially, slowing toward the end (fitted to Anthropic's) */
  const scaleAt = (p: number) => Math.exp(Math.log(S_END) * (1 - Math.pow(1 - p, 1.32)));
  const smooth = (x: number) => {
    const t = clamp01(x);
    return t * t * (3 - 2 * t);
  };
  let tiles: Tile[] = [];
  let cells: Cell[] = [];
  let inkText: Ink | null = null, inkCap: Ink | null = null;
  let cellTA = new Float32Array(0), cellSA = new Float32Array(0);
  let zoomLen = 1800; // scroll the pin holds for
  let zA = 0, zB = 1, release = 0; // page scroll where the zoom starts and ends, and the pin lets go
  let stickY = 0, holdLen = 1; // page scroll where the pin sticks, and for how long

  const inkOf = (el: Element): Ink => {
    const c = getComputedStyle(el);
    return { family: c.fontFamily, style: c.fontStyle, weight: c.fontWeight, size: parseFloat(c.fontSize), color: c.color };
  };
  const font = (k: Ink, px: number) => `${k.style} ${k.weight} ${px.toFixed(2)}px ${k.family}`;
  /** the font's ascent, as a share of its size: where the baseline sits in a line box */
  const ascent = (k: Ink) => {
    ctx.font = font(k, 100);
    const m = ctx.measureText(zh ? "国Hg" : "Hg");
    return (m.fontBoundingBoxAscent || 82) / 100;
  };
  /** Read a set quote back from the page: lines from where its words fall, strokes from the words
   *  (Latin) or from runs of two to four characters (Chinese). */
  const measureTile = (fig: HTMLElement, rand: () => number): Tile => {
    const box = fig.getBoundingClientRect();
    const cx = box.left + box.width / 2, cy = box.top + box.height / 2;
    const lines: Line[] = [], runs: Run[] = [];
    const range = document.createRange();
    for (const [el, cap] of [[fig.querySelector("p"), false], [fig.querySelector("figcaption"), true]] as [Element | null, boolean][]) {
      if (!el) continue;
      const k = inkOf(el);
      const fs = k.size;
      const asc = ascent(k);
      type Tok = { x0: number; x1: number; top: number; h: number; s: string };
      const toks: Tok[] = [];
      // the hero, typed (study.ts), has a span per character and its Latin words in .w blocks:
      // a word is one token there, read off its letters' boxes (not the block's line box)
      const words = zh ? [] : Array.from(el.querySelectorAll<HTMLElement>(".w"));
      if (words.length > 0) {
        for (const w of words) {
          range.selectNodeContents(w);
          const r = range.getBoundingClientRect();
          if (r.width > 0) toks.push({ x0: r.left, x1: r.right, top: r.top, h: r.height, s: w.textContent ?? "" });
        }
      } else {
        // skip the hero's whole-sentence copy kept for screen readers
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
          acceptNode: (n) => (n.parentElement?.closest(".visually-hidden") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
        });
        for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
          for (const m of n.data.matchAll(zh ? /\S/gu : /\S+/g)) {
            const a = m.index ?? 0;
            range.setStart(n, a);
            range.setEnd(n, a + m[0].length);
            const r = Array.from(range.getClientRects()).find((q) => q.width > 0);
            if (r) toks.push({ x0: r.left, x1: r.right, top: r.top, h: r.height, s: m[0] });
          }
        }
      }
      const rows: Tok[][] = [];
      for (const t of toks) {
        const row = rows[rows.length - 1];
        if (row && Math.abs(row[0].top - t.top) < t.h * 0.4) row.push(t);
        else rows.push([t]);
      }
      const thick = fs * (cap ? 0.048 : 0.06);
      const punct = /[，。；：、！？“”‘’（）《》·—…]/;
      for (const row of rows) {
        const f = row[0], l = row[row.length - 1];
        // a space wherever the page leaves one between tokens (words; "到 2030 年")
        const text = row.map((t, k) => (k > 0 && t.x0 - row[k - 1].x1 > fs * 0.15 ? " " : "") + t.s).join("");
        const base = f.top + asc * fs - cy;
        lines.push({ text, x: (f.x0 + l.x1) / 2 - cx, y: base, cap });
        // a stroke sits on the letters' middle, broken into rhythmic word/phrase dashes so Chinese
        // lines dissolve into crisp dashes (- -- -) instead of fusing into unbroken bars
        const y = base - fs * (zh ? 0.36 : 0.3);
        for (let a = 0; a < row.length; ) {
          if (zh && punct.test(row[a].s)) {
            a++;
            continue;
          }
          let b = a;
          if (zh) {
            const len = 2 + Math.floor(rand() * 2);
            while (
              b + 1 < row.length &&
              b - a + 1 < len &&
              !punct.test(row[b + 1].s) &&
              row[b + 1].x0 - row[b].x1 < fs * 0.28
            ) b++;
          }
          const rawHx = (row[b].x1 - row[a].x0) / 2;
          const inset = zh ? fs * 0.2 : fs * 0.06;
          runs.push({ x: (row[a].x0 + row[b].x1) / 2 - cx, y, hx: Math.max(fs * 0.24, rawHx - inset), hy: thick, cap });
          a = b + 1;
        }
      }
    }
    return { w: box.width, h: box.height, lines, runs };
  };
  /** The wall: rows of tiles, each row offset half a column from the last and set a gap below the
   *  tiles it overlaps (above the hero's row, a gap above), out to where the zoom ends. Quotes come
   *  off a shuffled deck, never the same as a neighbour's. */
  const layoutCells = (cellW: number, heroH: number, heroT: number) => {
    const r = rng(9);
    const pitch = cellW * 1.32, gap = cellW * 0.13;
    const ex = (vw / 2) / S_END + cellW, ey = (vh / 2) / S_END + cellW * 0.5;
    const K = Math.ceil(ex / pitch) + 1;
    let deck: number[] = [];
    const deal = (avoid: number[]) => {
      for (let tries = 0; ; tries++) {
        if (deck.length === 0) {
          deck = tiles.map((_, i) => i);
          for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(r() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
          }
        }
        const i = deck.pop() as number;
        if (!avoid.includes(i) || tries > deck.length + 2) return i;
        deck.unshift(i);
      }
    };
    type Placed = { x: number; top: number; bottom: number; t: number };
    const out: Placed[] = [];
    const xsOf = (row: number) => {
      const xs: number[] = [];
      for (let k = -K; k <= K; k++) xs.push((k + (row & 1) * 0.5) * pitch + (row === 0 && k === 0 ? 0 : (r() - 0.5) * cellW * 0.05));
      return xs;
    };
    const near = (row: Placed[], x: number) => row.filter((p) => Math.abs(p.x - x) < cellW * 1.45);
    const tid = (t: number) => (t < 0 ? heroT : t);
    // the hero's row, centred on its middle
    const row0: Placed[] = [];
    for (const x of xsOf(0)) {
      const hero = Math.abs(x) < 1;
      const left = row0[row0.length - 1];
      const t = hero ? -1 : deal([heroT, ...(left ? [tid(left.t)] : [])]);
      const h = hero ? heroH : tiles[t].h;
      const top = hero ? -h / 2 : -h / 2 + (r() - 0.5) * gap * 0.5;
      row0.push({ x, top, bottom: top + h, t });
    }
    out.push(...row0);
    for (const dir of [1, -1]) {
      let prev = row0;
      for (let row = dir; Math.abs(row) < 80; row += dir) {
        const placed: Placed[] = [];
        for (const x of xsOf(row)) {
          const over = near(prev, x);
          const left = placed[placed.length - 1];
          const t = deal([...over.map((p) => tid(p.t)), ...(left ? [tid(left.t)] : [])]);
          const h = tiles[t].h;
          const jit = gap * (1 + 0.3 * r());
          const top = dir > 0 ? Math.max(...over.map((p) => p.bottom)) + jit : Math.min(...over.map((p) => p.top)) - jit - h;
          placed.push({ x, top, bottom: top + h, t });
        }
        out.push(...placed);
        prev = placed;
        if (dir > 0 ? Math.min(...placed.map((p) => p.top)) > ey : Math.max(...placed.map((p) => p.bottom)) < -ey) break;
      }
    }
    // outermost first: a tile turns as it nears the screen's edge at P_A's scale; the hero last
    const edge = 1 / scaleAt(P_A);
    cells = out.map((p) => {
      const x = p.x, y = (p.top + p.bottom) / 2;
      const rho = Math.max(Math.abs(x) / (vw / 2), Math.abs(y) / (vh / 2));
      const tau = p.t < 0 ? P_B + 0.02 : P_B - (P_B - P_A) * clamp01(rho / edge) + (r() - 0.5) * 0.05;
      return { x, y, t: p.t, rho, tau };
    });
    // the hero first, so its index is 0
    cells.sort((a, b) => (a.t < 0 ? -1 : b.t < 0 ? 1 : 0));
    // the renderer fades so many quotes one by one; the outermost past that never show
    if (cells.length > MAX_CELLS) cells = [cells[0], ...cells.slice(1).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)).slice(0, MAX_CELLS - 1)];
    cellTA = new Float32Array(cells.length);
    cellSA = new Float32Array(cells.length);
  };
  /** the wall as a formation: every stroke still on screen when the zoom ends */
  const wallForm = (rand: () => number): Formation => {
    const pr = pinEl.getBoundingClientRect();
    const ox = says.offsetLeft + says.offsetWidth / 2, oy = hero.offsetTop + says.offsetTop + says.offsetHeight / 2;
    // the hero, measured unscaled
    const keep = says.style.transform;
    says.style.transform = "";
    const slide = Array.from(says.querySelectorAll<HTMLElement>("[data-slide]")).find((e) => !e.hidden) ?? says;
    const heroTile = measureTile(slide, rng(3));
    says.style.transform = keep;
    const heroT = Array.from(says.querySelectorAll("[data-slide]")).indexOf(slide);
    layoutCells(slide.getBoundingClientRect().width || 720, heroTile.h, heroT);
    const places: Place[] = [];
    const limX = vw / 2 + 30, limY = vh / 2 + 30;
    cells.forEach((cell, ci) => {
      const tile = cell.t < 0 ? heroTile : tiles[cell.t];
      for (const run of tile.runs) {
        const x = cell.x + run.x, y = cell.y + run.y;
        if (Math.abs(x * S_END) > limX || Math.abs(y * S_END) > limY) continue;
        const accent = !run.cap && rand() < 0.07;
        const c = run.cap ? pal.soft : accent ? pal.accents[Math.floor(rand() * pal.accents.length)] : pal.ink;
        places.push({
          u: (ox + x * S_END) / pr.width,
          v: (oy + y * S_END) / pr.height,
          hx: run.hx,
          hy: run.hy,
          a: run.cap ? 0.62 : 0.8,
          c,
          w: [x, y, run.hx, run.hy, ci],
        });
      }
    });
    return { box: pinEl, places, wall: true };
  };
  const measureTiles = () => {
    wall.style.setProperty("--cell-w", `${(Array.from(says.querySelectorAll<HTMLElement>("[data-slide]")).find((e) => !e.hidden) ?? says).offsetWidth || 720}px`);
    const r = rng(4);
    tiles = templates.map((q) => measureTile(q, r));
    const p = templates[0].querySelector("p"), f = templates[0].querySelector("figcaption");
    if (p) inkText = inkOf(p);
    if (f) inkCap = inkOf(f);
  };

  const coda = root.querySelector<HTMLElement>("[data-coda-slot]");
  root.dataset.dust = "";

  let N = 0;
  let pal = new Palette(root);
  let forms: Formation[] = [];
  // where the viewport's centre line must be (page y) for each formation to be fully formed
  let segs: { a: number; h: number }[] = [];
  let vw = 0, vh = 0, dpr = 1;
  const ready = new Map<number, SceneDots>();

  /** a picture's dots as places in its box */
  const scenePlaces = (k: number, box: HTMLElement): Place[] => {
    const d = ready.get(k), m = sceneMeta(box.dataset.scene as string);
    const w = box.clientWidth, h = box.clientHeight;
    if (!m || w === 0) return [];
    const ed = editionFor(w), f = fit(m, w, h), r = dotR(f.k, ed);
    labels(box, m, f, zh, ed === "sm");
    if (!d) return [];
    const out: Place[] = new Array(d.n);
    for (let i = 0; i < d.n; i++) out[i] = { u: (f.ox + d.x[i] * f.k) / w, v: (f.oy + d.y[i] * f.k) / h, hx: r, hy: r, a: d.a[i] / 255, c: pal.slots[d.c[i]] };
    return out;
  };

  const crowdPlaces = (slot: HTMLElement): Place[] => {
    const R = slot.getBoundingClientRect();
    const holes = Array.from(root.querySelectorAll<HTMLElement>(".avail .pills li")).map((li) => li.getBoundingClientRect());
    const head = root.querySelector(".avail-h");
    if (head) {
      const range = document.createRange();
      range.selectNodeContents(head);
      holes.push(...Array.from(range.getClientRects()));
    }
    return crowdArt(slot, holes, pal, rng(41), root.dataset.crowd === "folk" ? "folk" : "kids").map((d) => ({ u: d.x / R.width, v: d.y / R.height, hx: d.r, hy: d.r, a: d.a, c: d.c }));
  };

  /** send the formations to the renderer: all of them, or just one that has changed */
  const upload = (only?: number) => {
    const most = Math.max(...forms.map((f) => f.places.length), 1);
    if (only === undefined || most > N) {
      N = most;
      field.reset(N, rng(7));
      only = undefined;
    }
    forms.forEach((f, k) => {
      if (only === undefined || only === k) field.load(k, pack(f.places, N, pal, rng(100 + k)));
    });
  };

  const build = () => {
    vw = document.documentElement.clientWidth;
    vh = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    field.size(vw, vh, dpr);
    words.width = Math.round(vw * dpr);
    words.height = Math.round(vh * dpr);
    const rand = rng(7);
    pal = new Palette(root);
    zoomLen = Math.round(Math.max(1850, vh * 2.5));
    root.style.setProperty("--zoom", `${zoomLen}px`);
    measureTiles();
    // the globe: below the pinned sentence, sized generously with clean breathing room
    {
      const pinH = pinEl.clientHeight, pinW = pinEl.clientWidth;
      const top = leadBox.offsetTop + leadBox.offsetHeight + 20;
      const bottom = pinH - 28;
      const d = Math.max(150, Math.min(bottom - top, pinW * (pinW < 768 ? 0.84 : 0.56), 500));
      globe.style.cssText = `left:${Math.round((pinW - d) / 2)}px;top:${Math.round(top + Math.max(0, bottom - top - d) / 2)}px;width:${Math.round(d)}px;height:${Math.round(d)}px`;
    }
    const small = vw < 768;
    forms = [
      wallForm(rand),
      { box: globe, places: globePlaces(globe, cluster, small ? 2400 : 5800, pal, rand) },
      { box: cluster, places: fieldPlaces(cluster, small ? 2600 : 7000, pal, rand) },
    ];
    figs.forEach((fig, k) => {
      const box = fig.querySelector<HTMLElement>(".scene") ?? fig;
      forms.push({ box, places: scenePlaces(k, box), fig });
    });
    if (coda) forms.push({ box: coda, places: crowdPlaces(coda), fig: coda });
    upload();
    measure();
    fetchScenes();
  };

  /** the pictures come one after another, the nearest first; each is set in place as it lands */
  let fetching = "";
  const fetchScenes = () => {
    const eds = figs.map((fig) => editionFor(fig.querySelector<HTMLElement>(".scene")?.clientWidth ?? 0)).join();
    if (eds === fetching) return;
    fetching = eds;
    ready.clear();
    const s = stageAt() - 3;
    const order = figs.map((_, k) => k).sort((a, b) => Math.abs(a - s) - Math.abs(b - s));
    void (async () => {
      for (const k of order) {
        const box = figs[k].querySelector<HTMLElement>(".scene");
        if (!box?.dataset.scene) continue;
        try {
          const d = await sceneDots(box.dataset.scene, editionFor(box.clientWidth));
          if (fetching !== eds) return;
          ready.set(k, d);
          forms[3 + k].places = scenePlaces(k, box);
          upload(3 + k);
          kick();
        } catch {
          /* the finding's text stands without its picture */
        }
      }
    })();
  };

  const measure = () => {
    const y0 = scrollY;
    const top = (el: Element) => el.getBoundingClientRect().top + y0;
    const wide = matchMedia("(min-width: 1024px)").matches;
    const cb = cluster.getBoundingClientRect();
    const fieldMid = cb.top + y0 + cb.height / 2;
    // the pin holds from when it sticks under the study bar until the opening's end:
    //   0.00–0.62: hero zooms out into the brick wall and dissolves cell-by-cell into dashed strokes
    //   0.52–0.70: dashed strokes curve inward into the rotating 3D monochrome globe + Lead Line 1
    //   0.70–0.96: globe spins, tightens, Lead Line 2 glides in, dots bloom into group colours
    //   0.96–1.00+: pin releases smoothly as the coloured globe disperses into the sunflower clusters
    const stick = top(opening) - 60; // the study bar is 60px
    const hold = opening.offsetHeight - pinEl.offsetHeight;
    zA = stick + hold * 0.02;
    zB = stick + hold * 0.62;
    release = stick + hold;
    stickY = stick;
    holdLen = Math.max(1, hold);
    segs = [{ a: -Infinity, h: stick + hold * 0.52 + vh * 0.5 }];
    segs.push({ a: stick + hold * 0.70 + vh * 0.5, h: release + vh * 0.14 });
    segs.push({ a: Math.max(fieldMid - vh * 0.06, segs[1].h + 1), h: fieldMid + vh * 0.28 });
    figs.forEach((fig) => {
      const sec = fig.closest(".find") as HTMLElement;
      const sTop = top(sec);
      const sBot = sTop + sec.getBoundingClientRect().height;
      // wide screens: the figure is sticky beside the text, formed as the section arrives;
      // narrow: it follows the text, formed as it reaches the upper half of the screen
      const fb = fig.getBoundingClientRect();
      let a = wide ? sTop + vh * 0.30 : fb.top + y0 + fb.height / 2 - vh * 0.1;
      a = Math.max(a, segs[segs.length - 1].h + 1);
      segs.push({ a, h: Math.max(sBot - vh * 0.42, a + vh * 0.25) });
    });
    if (coda) {
      // the last figure holds through the methods; the dust gathers again only as the coda nears
      const r = coda.getBoundingClientRect();
      const a = Math.max(r.top + y0 + r.height / 2 - vh * 0.06, segs[segs.length - 1].h + 1);
      segs[segs.length - 1].h = Math.max(segs[segs.length - 1].h, a - vh * 0.85);
      segs.push({ a, h: Infinity });
    }
    segs[segs.length - 1].h = Infinity;
  };

  const stageAt = () => {
    const c = scrollY + vh * 0.5;
    if (c <= segs[0].h) return 0;
    for (let k = 0; k < segs.length - 1; k++) {
      if (c < segs[k + 1].a) return k + clamp01((c - segs[k].h) / (segs[k + 1].a - segs[k].h));
      if (c <= segs[k + 1].h) return k + 1;
    }
    return segs.length - 1;
  };

  let pin: number | null = null; // dev: hold a stage, without revealing figures
  let zpin: number | null = null; // dev: hold the zoom
  let shown = -1; // the stage on screen, easing toward the scroll's stage
  let zShown = -1; // the zoom progress on screen, likewise
  let zDrawn = -1; // what the hero tile and controls were last set for
  let last = 0;

  /** the opening's zoom: the hero tile scales in the DOM, the wall's text is written on the canvas */
  const zoom = (zp: number, f: number, stage: number) => {
    const sc = scaleAt(zp);
    for (let k = 0; k < cells.length; k++) {
      // inner neighbours enter smoothly right after zoom begins, outer rows ripple in softly behind
      const radialIn = k === 0 ? 1 : smooth((zp - 0.022 - Math.min(cells[k].rho, 4) * 0.018) / 0.085);
      const d = zp - cells[k].tau;
      // clean non-colliding handoff: text finishes fading out before strokes fade in
      const textFade = 1 - smooth(d / 0.038);
      const strokeIn = smooth((d - 0.022) / 0.042);
      cellTA[k] = textFade * radialIn;
      cellSA[k] = strokeIn * radialIn;
    }
    if (zp !== zDrawn) {
      zDrawn = zp;
      says.style.transform = zp > 0 ? `scale(${sc.toFixed(5)})` : "";
      says.style.opacity = zp > 0 ? cellTA[0].toFixed(3) : "";
      const c = 1 - clamp01(zp / 0.045);
      for (const e of ctl) {
        e.style.opacity = c < 1 ? c.toFixed(3) : "";
        e.style.visibility = c <= 0 ? "hidden" : "";
      }
      // the carousel waits while the wall is out (study.ts reads this)
      if (zp > 0) hero.dataset.zoom = "";
      else delete hero.dataset.zoom;
    }
    // scroll-coupled lead choreography: Line 1 glides in as the strokes fold into the monochrome
    // globe, then Line 2 rises as the globe tightens and blooms into the study's group colours
    const q = clamp01((scrollY - stickY) / holdLen);
    const l1 = smooth((q - 0.62) / 0.12);
    const l2 = smooth((q - 0.76) / 0.12);
    const lift = smooth((q - 0.74) / 0.18) * 14;
    leadBox.style.transform = lift > 0.1 ? `translate3d(0,${(-lift).toFixed(1)}px,0)` : "";
    if (leads[0]) {
      leads[0].style.opacity = l1.toFixed(3);
      leads[0].style.transform = `translate3d(0,${((1 - l1) * 14).toFixed(1)}px,0)`;
    }
    if (leads[1]) {
      leads[1].style.opacity = l2.toFixed(3);
      leads[1].style.transform = `translate3d(0,${((1 - l2) * 14).toFixed(1)}px,0)`;
    }
    globe.classList.toggle("active", stage > 0.6 && stage < 1.35);
    // the centre the wall scales about: the hero tile's, wherever the pin is
    const pr = pinEl.getBoundingClientRect();
    const cx = pr.left + says.offsetLeft + says.offsetWidth / 2;
    const cy = pr.top + hero.offsetTop + says.offsetTop + says.offsetHeight / 2;
    if (stage < 1 && zp > 0 && inkText && inkCap) {
      // the wall's text, tile by tile while it lasts; the hero is the DOM tile
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      for (const [ink, cap] of [[inkText, false], [inkCap, true]] as [Ink, boolean][]) {
        const px = ink.size * sc;
        if (px < 1.2) continue;
        ctx.font = font(ink, px);
        ctx.fillStyle = ink.color;
        for (let k = 1; k < cells.length; k++) {
          const a = cellTA[k] * (1 - f);
          if (a < 0.02) continue;
          const cell = cells[k], tile = tiles[cell.t];
          const X = cx + cell.x * sc, Y = cy + cell.y * sc;
          if (X + (tile.w / 2) * sc < 0 || X - (tile.w / 2) * sc > vw || Y + (tile.h / 2) * sc < 0 || Y - (tile.h / 2) * sc > vh) continue;
          ctx.globalAlpha = a;
          for (const ln of tile.lines) if (ln.cap === cap) ctx.fillText(ln.text, X + ln.x * sc, Y + ln.y * sc);
        }
      }
      ctx.globalAlpha = 1;
    }
    return { sc, cx, cy, pr, q };
  };

  // interactive grab-to-spin on the 3D globe, matching Anthropic's tactile feel
  let dragRot = 0;
  let dragging = false;
  let dragX = 0;
  globe.addEventListener("pointerdown", (e) => {
    if (!globe.classList.contains("active")) return;
    dragging = true;
    dragX = e.clientX;
    globe.setPointerCapture(e.pointerId);
    globe.classList.add("grabbing");
    kick();
  });
  globe.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    dragRot += (e.clientX - dragX) * 0.008;
    dragX = e.clientX;
    kick();
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    globe.classList.remove("grabbing");
  };
  globe.addEventListener("pointerup", endDrag);
  globe.addEventListener("pointercancel", endDrag);

  const draw = (now: number) => {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
    last = now;
    const target = pin ?? stageAt();
    if (shown < 0 || Math.abs(target - shown) > 2.5) shown = target; // first frame, or a long jump
    else shown += (target - shown) * (1 - Math.exp(-dt / 0.14));
    if (Math.abs(target - shown) < 0.0004) shown = target;
    const stage = shown;
    const zTarget = zpin ?? clamp01((scrollY - zA) / (zB - zA));
    if (zShown < 0 || Math.abs(zTarget - zShown) > 0.6) zShown = zTarget;
    else zShown += (zTarget - zShown) * (1 - Math.exp(-dt / 0.12));
    if (Math.abs(zTarget - zShown) < 0.0005) zShown = zTarget;

    // labels show while their picture is whole
    forms.forEach((fm, k) => fm.fig?.classList.toggle("in", Math.abs(stage - k) < 0.05));

    const s = Math.min(Math.floor(stage), forms.length - 1);
    const f = stage - s;
    const P = forms[s];
    const Q = forms[Math.min(s + 1, forms.length - 1)];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (s === 0 || wordsOn) ctx.clearRect(0, 0, vw, vh);
    wordsOn = s === 0;
    const Z = zoom(zShown, s === 0 ? f : 1, stage);
    const pr = P.box.getBoundingClientRect();
    // a formation scrolled far above sets off from just above the screen, so its dust falls in
    // from the top edge instead of streaking across from thousands of pixels away
    const pTop = f > 0 && pr.bottom < -vh * 0.04 ? -vh * 0.04 - pr.height : pr.top;
    const qr = Q.box.getBoundingClientRect();
    // and one still far below is met at the bottom edge, for the same reason
    const qTop = f > 0 && qr.top > vh * 1.1 ? vh * 1.1 : qr.top;
    // live 3D globe parameters: monochrome charcoal while forming, blooming into group colours as
    // Lead Line 2 enters and the globe prepares to disperse into the sunflower clusters
    const globeColor = smooth((Z.q - 0.72) / 0.18);
    const globeScale = 1 - 0.11 * smooth((Z.q - 0.74) / 0.18);
    const globeRot = (now / 1000) * 0.16 + Math.max(0, Z.q - 0.55) * 0.75 + dragRot;
    const globeOn = stage > 0.05 && stage < 1.98;
    field.draw(s, Math.min(s + 1, forms.length - 1), {
      from: { x: pr.left, y: pTop, w: pr.width, h: pr.height },
      to: { x: qr.left, y: qTop, w: qr.width, h: qr.height },
      f,
      t: now / 1000,
      wall: P.wall ? { x: Z.cx, y: Z.cy + (pTop - pr.top), s: Z.sc, cells: cellSA } : undefined,
      globe: globeOn ? { rot: globeRot, color: globeColor, scale: globeScale, ink: rgbOf(pal.list[pal.slots[0]]) } : undefined,
    });
    return f > 0 || shown !== target || zShown !== zTarget || (globeOn && !dragging && stage >= 0.45 && stage <= 1.55);
  };
  let wordsOn = true;

  let raf = 0;
  let lastKick = 0;
  const frame = (now: number) => {
    raf = 0;
    if (document.hidden) {
      last = 0;
      return;
    }
    const moving = draw(now);
    if (moving || now - lastKick < 600) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const kick = () => {
    lastKick = performance.now();
    if (!raf) raf = requestAnimationFrame(frame);
  };

  let resizeTimer = 0;
  const rebuild = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      build();
      kick();
    }, 120);
  };

  build();
  kick();
  // dev only: lets a test script read the stage it scrolls to
  if (import.meta.env.DEV) {
    const w = window as unknown as { __dustStage: () => number; __dustPin: (s: number | null) => void };
    w.__dustStage = stageAt;
    w.__dustPin = (s) => {
      pin = s;
      kick();
    };
    (window as unknown as { __dustZoom: (p: number | null) => void }).__dustZoom = (p) => {
      zpin = p;
      kick();
    };
  }
  // a new hero sentence changes the middle tile: set the wall again, if it is not out
  hero.addEventListener("slide", () => {
    if (zShown > 0 || forms.length === 0) return;
    forms[0] = wallForm(rng(8));
    upload(0);
    kick();
  });
  document.fonts?.ready.then(rebuild);
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", rebuild);
  addEventListener("load", rebuild);
  document.addEventListener("visibilitychange", kick);
  // the stages hang on page positions: measure again whenever the study's height changes
  let measureTimer = 0;
  new ResizeObserver(() => {
    window.clearTimeout(measureTimer);
    measureTimer = window.setTimeout(() => {
      measure();
      kick();
    }, 100);
  }).observe(root);
  // theme switch: colours come from CSS, so rebuild the formations with the new ones
  new MutationObserver(rebuild).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });

  return true;
}
