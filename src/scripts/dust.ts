/**
 * Particle dust for the study pages (views/StudyView.astro).
 *
 * After the reference microsite's particle field ("Your thoughts on AI", studied 2026-12-19). There,
 * one WebGL canvas sits behind the page and every particle has a place in each of a sequence of
 * formations: a wall of quote snippets after the hero, a globe of dots under the counted intro,
 * then a stippled illustration beside each finding. Scroll carries the field from one to the next.
 * The motion model is taken from it and rewritten here for Canvas 2D:
 *   - a particle sets off a little after the ones ahead of it in the direction of travel, so the
 *     leading edge goes first, with some wobble and chance in the order;
 *   - it eases with smootherstep along a path bowed sideways into an arc;
 *   - mid-flight a slow swirl stirs it, so a moving field reads as dust, and it dims a little;
 *   - size, colour and opacity cross over from its old place to its new one;
 *   - a settled wall breathes: a slow flow field plus a small circle per particle.
 * The stage follows scroll through a short ease, so a fling still reads as motion, not a jump.
 *
 * The opening follows the reference's too (measured 2026-12-19: a section pinned for about two
 * screens of scroll). The hero's sentence zooms out, its scale falling exponentially with scroll,
 * while the canvas draws the study's other quotes round it at the same scale, in the same type, on
 * a staggered masonry grid; the hero becomes one tile of a wall. As the text grows small, quote by
 * quote from the outside in, each turns into word-length strokes, and the hero last. The zoom
 * runs on a little, then the pin lets go and the strokes flow into the dot field.
 *
 * Formations here, in the site's own colours (taken from CSS, so they follow the light and dark
 * themes):
 *   - the wall's strokes, in wall units round the hero and scaled with the zoom; more strokes than
 *     particles on a wide screen, so the particles take a random share and the rest are drawn
 *     still, fading as the field sets off;
 *   - the dot field: one particle per SVG dot in its group's colour, the rest a fine tinted
 *     stipple disc behind each group, like the ocean dots on the reference's globe;
 *   - each finding's figure, drawn as its skeleton: straight rules as evenly dotted lines, data
 *     marks as a blue-noise stipple in the theme's tones, text left out, over a stippled ground
 *     with one accent woven through it. The image (transparent; a twin for the dark theme) fades
 *     in once the dots arrive; the drawn dots then fade under it and the ground stays;
 *   - a coda above the closing statement, a scene of its own per study, after the reference's
 *     closing crowd: a schoolyard crowd with a third of the children faint (population), or an
 *     isometric city ringed by farm plots with a blue reach of cooler air (cooling).
 *
 * Without it (reduced motion, no canvas) the page is unchanged: SVG dots, figures that fade in.
 */

import { scene, type Dot, type Inks, type Label } from "./scenes";
import { adults, kids, stipple } from "./figures";

type Place = {
  u: number;
  v: number;
  hx: number;
  hy: number;
  a: number;
  c: number;
  ink?: boolean;
  /** on the wall: centre and half sizes in wall units, and the tile (cell) it belongs to */
  w?: [number, number, number, number, number];
};

interface Formation {
  /** the element whose box the formation lives in */
  box: HTMLElement;
  u: Float32Array;
  v: Float32Array;
  hx: Float32Array;
  hy: Float32Array;
  a: Float32Array;
  c: Uint16Array;
  /** 1 where a particle draws the figure's ink (fades once the image is shown) */
  ink: Uint8Array;
  /** how much the settled formation drifts */
  loose: number;
  /** the figure revealed while this formation is settled */
  fig?: HTMLElement;
  /** the wall: places in wall units (scaled by the zoom about the hero's centre) and their cells */
  wall?: { x: Float32Array; y: Float32Array; hx: Float32Array; hy: Float32Array; cell: Uint16Array };
}

const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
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
  ground = 0;
  accents: number[] = [];
  /** every study tone, with its RGB, for mapping a figure's colours onto the theme */
  tones: { i: number; rgb: [number, number, number] }[] = [];
  constructor(root: HTMLElement) {
    const cs = getComputedStyle(root);
    const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
    this.ink = this.add(v("--fg-1", "#141413"));
    this.soft = this.add(v("--fg-3", "#87867f"));
    this.ground = this.soft;
    this.accents = ["--t-olive", "--t-sky", "--t-fig", "--t-clay"].map((t) => this.add(v(t, "#d97757")));
    this.tones = ["--t-olive", "--t-sky", "--t-fig", "--t-clay", "--t-kraft", "--t-heather"].map((t) => {
      const c = v(t, "#d97757");
      return { i: this.add(c), rgb: rgbOf(c) };
    });
  }
  /** the theme tone nearest a figure's colour, or -1 if none is near */
  tone(rgb: [number, number, number]): number {
    let best = -1, bd = 70;
    for (const t of this.tones) {
      const d = Math.hypot(t.rgb[0] - rgb[0], t.rgb[1] - rgb[1], t.rgb[2] - rgb[2]);
      if (d < bd) [best, bd] = [t.i, d];
    }
    return best;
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

/** Fill a formation from N places, sorted into a left-to-right sweep. Particle i takes the i-th
 *  place in every formation, so consecutive formations move as one coherent field. */
function pack(box: HTMLElement, places: Place[], n: number, loose: number, rand: () => number, fig?: HTMLElement): Formation {
  const list = places.slice();
  if (list.length === 0) list.push({ u: 0.5, v: 0.5, hx: 1, hy: 1, a: 0, c: 0 });
  // too many: keep a random subset; too few: pad with invisible copies of real places
  if (list.length > n) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    list.length = n;
  }
  const real = list.length;
  while (list.length < n) list.push({ ...list[Math.floor(rand() * real)], a: 0 });
  list.sort((p, q) => p.u + p.v * 0.35 - (q.u + q.v * 0.35));
  const f: Formation = {
    box,
    u: new Float32Array(n),
    v: new Float32Array(n),
    hx: new Float32Array(n),
    hy: new Float32Array(n),
    a: new Float32Array(n),
    c: new Uint16Array(n),
    ink: new Uint8Array(n),
    loose,
    fig,
  };
  if (list[0].w) {
    f.wall = { x: new Float32Array(n), y: new Float32Array(n), hx: new Float32Array(n), hy: new Float32Array(n), cell: new Uint16Array(n) };
  }
  list.forEach((p, i) => {
    if (f.wall && p.w) {
      f.wall.x[i] = p.w[0];
      f.wall.y[i] = p.w[1];
      f.wall.hx[i] = p.w[2];
      f.wall.hy[i] = p.w[3];
      f.wall.cell[i] = p.w[4];
    }
    f.u[i] = p.u;
    f.v[i] = p.v;
    f.hx[i] = p.hx;
    f.hy[i] = p.hy;
    f.a[i] = p.a;
    f.c[i] = p.c;
    f.ink[i] = p.ink ? 1 : 0;
  });
  return f;
}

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

/** The globe the wall's strokes gather into, after the reference's dotted Earth, but with no map:
 *  its "lands" are the field's own groups, one ragged patch per group, as large as the group is
 *  many, in dark stipple with the group's dots on it in their colour (cities by climate, counties
 *  by city); round them a faint "sea" of fine dots that crowds toward the rim, so the ball reads
 *  as round. The patches then break apart into the field's groups below. */
function globePlaces(box: HTMLElement, cluster: HTMLElement, n: number, pal: Palette, rand: () => number): Place[] {
  const R = box.getBoundingClientRect();
  if (R.width === 0) return [];
  const groups: { colour: number; n: number }[] = [];
  for (const svg of Array.from(cluster.querySelectorAll("svg"))) {
    const circles = svg.querySelectorAll("circle");
    if (circles.length > 0) groups.push({ colour: pal.add(getComputedStyle(circles[0]).fill), n: circles.length });
  }
  const total = groups.reduce((a, g) => a + g.n, 0) || 1;
  // patch centres on the near face: the largest near the middle, the rest round it
  const order = groups.map((_, i) => i).sort((a, b) => groups[b].n - groups[a].n);
  const dir = (pol: number, az: number): [number, number, number] => [Math.sin(pol) * Math.cos(az), Math.sin(pol) * Math.sin(az), Math.cos(pol)];
  const ang = (a: [number, number, number], b: [number, number, number]) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  const patches: { c: [number, number, number]; r: number; g: number }[] = [];
  order.forEach((g, k) => {
    const r = 0.16 + 0.62 * Math.sqrt(groups[g].n / total);
    let best: { c: [number, number, number]; gap: number } | null = null;
    for (let t = 0; t < 48; t++) {
      const pol = k === 0 ? 0.25 + rand() * 0.15 : 0.45 + rand() * 0.6;
      const c = dir(pol, rand() * TAU);
      const gap = Math.min(...patches.map((q) => ang(q.c, c) - q.r - r), 9);
      if (!best || gap > best.gap) best = { c, gap };
      if (gap > 0.12) break;
    }
    patches.push({ c: best!.c, r, g });
  });
  // a jittered Fibonacci sphere, near face only; land where a patch's ragged edge takes it
  const rag = (p: [number, number, number]) => 1 + 0.22 * Math.sin(p[0] * 9.1 + p[1] * 4.3) * Math.cos(p[1] * 7.7 - p[2] * 5.2) + 0.08 * Math.sin(p[0] * 23 + p[2] * 17);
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
      // jitter along the surface, so the lattice's spirals do not show
      p = [p[0] + (jr() - 0.5) * step * 0.7, p[1] + (jr() - 0.5) * step * 0.7, p[2] + (jr() - 0.5) * step * 0.7];
      const m = Math.hypot(...p);
      p = [p[0] / m, p[1] / m, p[2] / m];
      if (p[2] < 0) continue;
      let hit = -1, hd = 0;
      for (let q = 0; q < patches.length; q++) {
        const d = ang(p, patches[q].c) / (patches[q].r * rag(p));
        if (d < 1 && (hit < 0 || d < hd)) [hit, hd] = [q, d];
      }
      if (hit >= 0) land.push({ p, g: patches[hit].g, d: hd });
      else if (jr() < 0.3) sea.push(p);
    }
    return { land, sea };
  };
  let M = n * 2.2;
  let set = make(M);
  for (let it = 0; it < 4; it++) {
    const got = set.land.length + set.sea.length;
    if (Math.abs(got / n - 0.97) < 0.03) break;
    M *= (n * 0.97) / Math.max(1, got);
    set = make(M);
  }
  const rad = Math.min(R.width, R.height) / 2;
  const cx = R.width / 2, cy = R.height / 2;
  const at = (p: [number, number, number]) => ({ u: (cx + p[0] * rad) / R.width, v: (cy - p[1] * rad) / R.height });
  const out: Place[] = [];
  // each group's dots on its own land, away from the coast
  const dotR = Math.max(1.6, rad * 0.0105);
  const taken = new Set<number>();
  groups.forEach((g, gi) => {
    const mine = set.land.map((l, i) => i).filter((i) => set.land[i].g === gi && set.land[i].d < 0.8);
    for (let i = mine.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [mine[i], mine[j]] = [mine[j], mine[i]];
    }
    for (const i of mine.slice(0, g.n)) taken.add(i);
  });
  set.land.forEach((l, i) => {
    const z = l.p[2];
    if (taken.has(i)) out.push({ ...at(l.p), hx: dotR, hy: dotR, a: 0.95, c: groups[l.g].colour });
    else out.push({ ...at(l.p), hx: 0.7 + 0.3 * z, hy: 0.7 + 0.3 * z, a: 0.4 + 0.42 * Math.sqrt(z), c: pal.ink });
  });
  for (const p of set.sea) out.push({ ...at(p), hx: 0.6, hy: 0.6, a: 0.12 + 0.16 * (1 - p[2]), c: pal.soft });
  return out.slice(0, n);
}

type Pt = { u: number; v: number };
/** What a figure is drawn with, read from its pixels once. */
type FigMap = {
  /** straight gray lines (axes, gridlines, reference lines) as evenly spaced dots */
  lines: (Pt & { lum: number })[];
  /** coloured or filled marks (points, bars, error bars), thinned to an even stipple */
  marks: (Pt & { rgb: [number, number, number]; lum: number })[];
  /** the drawing's extent, as fractions of the image */
  ext: [number, number, number, number];
};

/** 3×3 erosion (all neighbours set) or dilation (any set), as two 1-D passes. */
function morph(m: Uint8Array, W: number, H: number, erode: boolean) {
  const t = new Uint8Array(m.length);
  const o = new Uint8Array(m.length);
  const pass = (src: Uint8Array, dst: Uint8Array, step: number, len: number, at: (i: number) => number) => {
    for (let i = 0; i < m.length; i++) {
      const k = at(i);
      const a = k > 0 ? src[i - step] : 0;
      const b = k < len - 1 ? src[i + step] : 0;
      dst[i] = erode ? src[i] & a & b : src[i] | a | b;
    }
  };
  pass(m, t, 1, W, (i) => i % W);
  pass(t, o, W, H, (i) => Math.floor(i / W));
  return o;
}

/** Read a figure: its straight lines become dotted rules on a shared grid, its marks a blue-noise
 *  stipple (Poisson-disc thinned), and text is left out, so the particles draw the chart's
 *  skeleton and data, and the image brings the words. */
async function readFigure(img: HTMLImageElement, rand: () => number): Promise<FigMap | null> {
  const src = new Image();
  src.src = img.currentSrc || img.src;
  await src.decode();
  const W = 560;
  const H = Math.max(1, Math.round((W * src.naturalHeight) / src.naturalWidth));
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  if (!cx) return null;
  cx.drawImage(src, 0, 0, W, H);
  const px = cx.getImageData(0, 0, W, H).data;
  const n = W * H;
  const on = new Uint8Array(n); // drawn
  const hue = new Uint8Array(n); // drawn in a colour rather than a gray
  const lum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (px[i * 4 + 3] < 115) continue;
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    on[i] = 1;
    hue[i] = Math.max(r, g, b) - Math.min(r, g, b) > 30 ? 1 : 0;
    lum[i] = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
  }
  // filled gray marks (dots, bars) survive an opening by a 5×5 square; text, thinner, does not
  const solid = morph(morph(morph(morph(on, W, H, true), W, H, true), W, H, false), W, H, false);
  const flat = (i: number) => on[i] === 1 && hue[i] === 0 && solid[i] === 0;
  // straight lines: long runs of gray, across (bit 1) or down (bit 2)
  const rule = new Uint8Array(n);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; ) {
      if (!flat(y * W + x)) { x++; continue; }
      let e = x;
      while (e < W && flat(y * W + e)) e++;
      if (e - x >= W * 0.1) for (let k = x; k < e; k++) rule[y * W + k] |= 1;
      x = e;
    }
  }
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; ) {
      if (!flat(y * W + x)) { y++; continue; }
      let e = y;
      while (e < H && flat(e * W + x)) e++;
      if (e - y >= H * 0.12) for (let k = y; k < e; k++) rule[k * W + x] |= 2;
      y = e;
    }
  }
  let u0 = 1, v0 = 1, u1 = 0, v1 = 0;
  const grow = (x: number, y: number) => {
    u0 = Math.min(u0, x / W); u1 = Math.max(u1, x / W);
    v0 = Math.min(v0, y / H); v1 = Math.max(v1, y / H);
  };
  // one dot every GAP pixels on a grid shared by all lines, so parallel rules line up;
  // a line two pixels thick keeps only its first row (column)
  const GAP = 4;
  const lines: FigMap["lines"] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const across = rule[i] & 1 && !(y > 0 && rule[i - W] & 1) && x % GAP === 0;
      const down = rule[i] & 2 && !(x > 0 && rule[i - 1] & 2) && y % GAP === 0 && !(rule[i] & 1);
      if (!across && !down) continue;
      lines.push({ u: (x + 0.5) / W, v: (y + 0.5) / H, lum: lum[i] });
      grow(x, y);
    }
  }
  // marks: Poisson-disc thinning, in order of weight: coloured pixels, then dark fills, then light
  // fills (gray bars and the like) at a wider spacing, so a big pale area cannot crowd out the data.
  // Each class is visited in random order; consumers take the list from the front.
  const D = 2.5;
  const cell = D / Math.SQRT2;
  const gw = Math.ceil(W / cell), gh = Math.ceil(H / cell);
  const grid = new Int32Array(gw * gh).fill(-1);
  const marks: FigMap["marks"] = [];
  const sow = (cand: number[], d: number) => {
    for (let i = cand.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [cand[i], cand[j]] = [cand[j], cand[i]];
    }
    const reach = Math.ceil(d / cell);
    for (const i of cand) {
      const x = (i % W) + rand() * 0.6, y = Math.floor(i / W) + rand() * 0.6;
      const gx = Math.floor(x / cell), gy = Math.floor(y / cell);
      if (grid[gy * gw + gx] >= 0) continue;
      let free = true;
      for (let yy = Math.max(0, gy - reach); free && yy <= Math.min(gh - 1, gy + reach); yy++) {
        for (let xx = Math.max(0, gx - reach); xx <= Math.min(gw - 1, gx + reach); xx++) {
          const k = grid[yy * gw + xx];
          if (k >= 0 && Math.hypot(marks[k].u * W - x, marks[k].v * H - y) < d) { free = false; break; }
        }
      }
      if (!free) continue;
      grid[gy * gw + gx] = marks.length;
      marks.push({ u: x / W, v: y / H, rgb: [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]], lum: lum[i] });
      grow(x, y);
    }
  };
  const coloured: number[] = [], dark: number[] = [], light: number[] = [];
  for (let i = 0; i < n; i++) {
    if (hue[i]) coloured.push(i);
    else if (solid[i]) (lum[i] < 0.75 ? dark : light).push(i);
  }
  sow(coloured, D);
  sow(dark, D);
  sow(light, D * 1.7);
  if (u1 <= u0) return null;
  return { lines, marks, ext: [u0, v0, u1, v1] };
}

/** "#rrggbb" or "rgb(r, g, b)" from any CSS colour, through a canvas's own parser. */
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

/** Jittered grid points inside a shape, spaced about sp apart. */
function fill(x0: number, y0: number, w: number, h: number, sp: number, inside: (x: number, y: number) => boolean, rand: () => number) {
  const out: [number, number][] = [];
  for (let y = y0 + sp / 2; y < y0 + h; y += sp) {
    for (let x = x0 + sp / 2; x < x0 + w; x += sp) {
      const px = x + (rand() - 0.5) * sp * 0.5, py = y + (rand() - 0.5) * sp * 0.5;
      if (inside(px, py)) out.push([px, py]);
    }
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
  const gap = 2.55, fillK = 1.55;
  const tones = pal.tones.map((t) => t.i);
  const hole = holes.map((h) => ({ x0: h.left - R.left - 64 * scale, x1: h.right - R.left + 64 * scale, y0: h.top - R.top - 40, y1: h.bottom - R.top + pitchY * 0.85 }));
  const dots: Dot[] = [];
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
      const c = !gone && roll < 0.14 ? tones[Math.floor(rand() * 4)] : pal.soft;
      const st = stipple(k, h, rand, { gap: gone ? gap * 1.35 : gap, fill: fillK, mirror, shadow: gone ? 0 : 0.6 });
      const a = gone ? 0.3 : c === pal.soft ? 0.95 : 0.92;
      for (const [px, py] of st.edge) dots.push({ x: cx + px, y: fy + py, r: 1.0, a, c });
      if (!gone) for (const [px, py] of st.fill) dots.push({ x: cx + px, y: fy + py, r: 0.92, a: a * 0.88, c });
      for (const [px, py, t] of st.shadow) if (rand() < 0.7) dots.push({ x: cx + px, y: fy + py, r: 0.9, a: 0.38 * (1 - 0.6 * t), c: pal.soft });
    }
  }
  return dots.filter((d) => d.x > -2 && d.x < W + 2 && d.y > -2 && d.y < H + 2);
}

/** Coda for the cooling study: a city seen from above at an angle, ringed by farm plots in crop
 *  rows, each with a faint blue reach of cooler air around it, all on a stippled ground. */
function plotsPlaces(box: HTMLElement, n: number, pal: Palette, rand: () => number): Place[] {
  const R = box.getBoundingClientRect();
  const W = R.width, H = R.height;
  if (W === 0) return [];
  const S = Math.min(W * 0.47, (H * 0.9) / 1.16);
  const cx = W / 2, cy = H * 0.5;
  const K = Math.SQRT1_2;
  // plan (px, py) in a unit disc, turned 45° and flattened, like an isometric ground
  const iso = (px: number, py: number): [number, number] => [cx + (px - py) * S * K, cy + (px + py) * S * K * 0.58];
  const out: Place[] = [];
  const put = (px: number, py: number, r: number, a: number, c: number) => {
    const [x, y] = iso(px, py);
    out.push({ u: x / W, v: y / H, hx: r, hy: r, a, c });
  };
  const [olive, sky, fig, , kraft] = pal.tones.map((t) => t.i);
  const dot = Math.max(1, S * 0.0032);
  // spacing in plan units from the budget, by element
  const step = (count: number, area: number) => Math.sqrt(area / Math.max(count, 1));
  // the city: a block grid in the middle, some blocks dense ink, some soft
  const blocks: [number, number, number][] = [];
  for (let i = -2; i < 2; i++) for (let j = -2; j < 2; j++) if (Math.hypot(i + 0.5, j + 0.5) < 2.3) blocks.push([i * 0.12 + 0.02, j * 0.12 + 0.02, rand()]);
  const bs = step(n * 0.16, blocks.length * 0.08 * 0.08);
  for (const [bx, by, r] of blocks) {
    for (const [x, y] of fill(bx, by, 0.08, 0.08, bs, () => true, rand)) put(x, y, dot, r < 0.45 ? 0.8 : 0.55, r < 0.45 ? pal.ink : pal.soft);
  }
  // the plots: rectangles round the city, crop rows along their long side
  type Plot = { x: number; y: number; w: number; h: number; c: number };
  const plots: Plot[] = [];
  const hues = [olive, olive, kraft, olive, fig, olive, kraft, olive];
  for (let tries = 0; plots.length < 13 && tries < 400; tries++) {
    const ang = rand() * TAU, rad = 0.42 + rand() * 0.42;
    const w = 0.12 + rand() * 0.12, h = 0.08 + rand() * 0.08;
    const x = Math.cos(ang) * rad - w / 2, y = Math.sin(ang) * rad - h / 2;
    if (Math.hypot(x + w / 2, y + h / 2) + Math.max(w, h) / 2 > 0.95) continue;
    if (plots.some((p) => x < p.x + p.w + 0.06 && x + w + 0.06 > p.x && y < p.y + p.h + 0.06 && y + h + 0.06 > p.y)) continue;
    plots.push({ x, y, w, h, c: hues[plots.length % hues.length] });
  }
  const plotArea = plots.reduce((s, p) => s + p.w * p.h, 0);
  const ps = step(n * 0.38, plotArea);
  for (const p of plots) {
    const along = p.w >= p.h;
    const rowGap = ps * 1.25, dotGap = ps * 0.8;
    for (let a = rowGap / 2; a < (along ? p.h : p.w); a += rowGap) {
      for (let b = dotGap / 2; b < (along ? p.w : p.h); b += dotGap) {
        const x = p.x + (along ? b : a), y = p.y + (along ? a : b);
        put(x + (rand() - 0.5) * dotGap * 0.2, y, dot, 0.9, p.c);
      }
    }
  }
  // cooler air: a thin blue band round each plot, thinning outward
  const halo = Math.round(n * 0.16);
  for (let i = 0; i < halo && plots.length; i++) {
    const p = plots[i % plots.length];
    const reach = 0.015 + Math.pow(rand(), 1.6) * 0.07;
    const side = rand() * 2 * (p.w + p.h);
    let x: number, y: number;
    if (side < p.w) [x, y] = [p.x + side, p.y - reach];
    else if (side < p.w + p.h) [x, y] = [p.x + p.w + reach, p.y + side - p.w];
    else if (side < 2 * p.w + p.h) [x, y] = [p.x + side - p.w - p.h, p.y + p.h + reach];
    else [x, y] = [p.x - reach, p.y + side - 2 * p.w - p.h];
    put(x, y, dot * 0.9, 0.85 - reach * 6, sky);
  }
  // the ground disc takes the rest
  const m = Math.max(0, n - out.length);
  for (let i = 0; i < m; i++) {
    const t = (i + 0.5) / m;
    const d = Math.sqrt(t);
    put(Math.cos(i * GOLDEN) * d, Math.sin(i * GOLDEN) * d, dot * 0.85, (0.3 + rand() * 0.16) * (1 - 0.55 * d), pal.soft);
  }
  return out;
}


export function initDust(root: HTMLElement): boolean {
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
  const canvas = document.createElement("canvas");
  canvas.className = "dust";
  canvas.setAttribute("aria-hidden", "true");
  // behind everything in the study, above the page background: text, cards, the study bar and
  // opaque surfaces all paint over it
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none";
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  root.prepend(canvas);
  // the quotes are measured in the hero's type, off screen
  wall.hidden = false;

  // ------------------------------------------------------------------------------- the opening
  /** a quote set as a tile: its lines (for the canvas to write) and word strokes (for when it
   *  turns to dust), all from the tile's centre, in wall units (CSS px at zoom 1) */
  type Line = { text: string; x: number; y: number; cap: boolean };
  type Run = { x: number; y: number; hx: number; hy: number; cap: boolean };
  type Tile = { w: number; h: number; lines: Line[]; runs: Run[] };
  /** a tile on the wall: centre in wall units (the hero's at 0, 0), its quote (-1: the hero), and
   *  the zoom progress at which it turns from text to strokes */
  type Cell = { x: number; y: number; t: number; tau: number };
  type Ink = { family: string; style: string; weight: string; size: number; color: string };
  const S_END = 0.16; // the wall's scale when the zoom is done
  const P_A = 0.55, P_B = 0.88; // progress at which the outermost, then the hero, turn to strokes
  /** scale for zoom progress p: falls exponentially, slowing toward the end (fitted to the reference's) */
  const scaleAt = (p: number) => Math.exp(Math.log(S_END) * (1 - Math.pow(1 - p, 1.25)));
  const smooth = (x: number) => {
    const t = clamp01(x);
    return t * t * (3 - 2 * t);
  };
  let tiles: Tile[] = [];
  let cells: Cell[] = [];
  let inkText: Ink | null = null, inkCap: Ink | null = null;
  // strokes the particles do not take, drawn still: centre and half sizes in wall units, cell, colour
  let still = { x: new Float32Array(0), y: new Float32Array(0), hx: new Float32Array(0), hy: new Float32Array(0), cell: new Uint16Array(0), c: new Uint16Array(0) };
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
      const thick = fs * (cap ? 0.06 : 0.075);
      for (const row of rows) {
        const f = row[0], l = row[row.length - 1];
        // a space wherever the page leaves one between tokens (words; "到 2030 年")
        const text = row.map((t, k) => (k > 0 && t.x0 - row[k - 1].x1 > fs * 0.15 ? " " : "") + t.s).join("");
        const base = f.top + asc * fs - cy;
        lines.push({ text, x: (f.x0 + l.x1) / 2 - cx, y: base, cap });
        // a stroke sits on the letters' middle, not the line box's
        const y = base - fs * (zh ? 0.38 : 0.3);
        for (let a = 0; a < row.length; ) {
          let b = a;
          if (zh) {
            const len = 2 + Math.floor(rand() * 3);
            while (b + 1 < row.length && b - a + 1 < len && row[b + 1].x0 - row[b].x1 < fs * 0.25) b++;
          }
          runs.push({ x: (row[a].x0 + row[b].x1) / 2 - cx, y, hx: (row[b].x1 - row[a].x0) / 2, hy: thick, cap });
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
    const near = (row: Placed[], x: number) => row.filter((p) => Math.abs(p.x - x) < cellW * 1.02);
    // the hero's row, centred on its middle
    const row0: Placed[] = [];
    for (const x of xsOf(0)) {
      const hero = Math.abs(x) < 1;
      const left = row0[row0.length - 1];
      const t = hero ? -1 : deal([heroT, ...(left ? [left.t] : [])]);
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
          const t = deal([...over.map((p) => p.t), ...(left ? [left.t] : [])]);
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
      const tau = p.t < 0 ? P_B + 0.03 : P_B - (P_B - P_A) * clamp01(rho / edge) + (r() - 0.5) * 0.06;
      return { x, y, t: p.t, tau };
    });
    // the hero first, so its index is 0
    cells.sort((a, b) => (a.t < 0 ? -1 : b.t < 0 ? 1 : 0));
    cellTA = new Float32Array(cells.length);
    cellSA = new Float32Array(cells.length);
  };
  /** the wall as a formation: every stroke still on screen when the zoom ends; the particles take
   *  a random share of them, the rest are drawn still */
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
    // a random share for the particles, the rest still
    for (let i = places.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [places[i], places[j]] = [places[j], places[i]];
    }
    const rest = places.slice(N);
    still = {
      x: Float32Array.from(rest, (q) => q.w![0]),
      y: Float32Array.from(rest, (q) => q.w![1]),
      hx: Float32Array.from(rest, (q) => q.w![2]),
      hy: Float32Array.from(rest, (q) => q.w![3]),
      cell: Uint16Array.from(rest, (q) => q.w![4]),
      c: Uint16Array.from(rest, (q) => q.c),
    };
    stillA = Float32Array.from(rest, (q) => q.a);
    return pack(pinEl, places.slice(0, N), N, 0, rand);
  };
  let stillA = new Float32Array(0);
  const measureTiles = () => {
    wall.style.setProperty("--cell-w", `${(Array.from(says.querySelectorAll<HTMLElement>("[data-slide]")).find((e) => !e.hidden) ?? says).offsetWidth || 720}px`);
    const r = rng(4);
    tiles = templates.map((q) => measureTile(q, r));
    const p = templates[0].querySelector("p"), f = templates[0].querySelector("figcaption");
    if (p) inkText = inkOf(p);
    if (f) inkCap = inkOf(f);
  };

  // the coda: a last formation of its own under the "data available" lines, after the reference's
  // crowd; the page leaves a slot for it, sized by its CSS
  const motif = root.dataset.coda;
  const coda = motif === "crowd" || motif === "plots" ? root.querySelector<HTMLElement>("[data-coda-slot]") : null;
  root.dataset.dust = "";

  const hasRoundRect = typeof Path2D.prototype.roundRect === "function";
  let N = 0;
  let pal = new Palette(root);
  let forms: Formation[] = [];
  let seeds = { r1: new Float32Array(0), r2: new Float32Array(0) };
  const maps: (FigMap | null)[] = figs.map(() => null);
  // per formation: how visible its drawn dots are (1 while forming, 0 once the image shows)
  let inkVis: number[] = [];
  // where the viewport's centre line must be (page y) for each formation to be fully formed
  let segs: { a: number; h: number }[] = [];
  let vw = 0, vh = 0, dpr = 1;

  /** A figure as particles: its rules and marks in theme tones (these fade under the image once it
   *  shows), over a stippled ground, densest at the drawing's centre, of soft gray with one accent
   *  woven through it; the accent turns from figure to figure and is never the figure's own. */
  const figPlaces = (k: number, box: HTMLElement): Place[] => {
    const b = box.getBoundingClientRect();
    const rand = rng(31 + k);
    const map = maps[k];
    const out: Place[] = [];
    let dominant = -1;
    let ext: [number, number, number, number] = [0.12, 0.1, 0.92, 0.86];
    if (map) {
      ext = map.ext;
      const nL = Math.min(map.lines.length, Math.round(N * 0.26));
      for (let j = 0; j < nL; j++) {
        // an even stride keeps the dotted rules evenly dotted
        const p = map.lines[Math.floor((j * map.lines.length) / nL)];
        const dark = p.lum < 0.45;
        out.push({ u: p.u, v: p.v, hx: 0.8, hy: 0.8, a: dark ? 0.7 : 0.55, c: dark ? pal.ink : pal.soft, ink: true });
      }
      // marks come weightiest first: the budget keeps the data and lets pale fills go
      const marks = map.marks.slice(0, Math.round(N * 0.44));
      const r = Math.max(1.1, b.width * 0.0021);
      const count = new Map<number, number>();
      for (const p of marks) {
        const [R, G, B] = p.rgb;
        const coloured = Math.max(R, G, B) - Math.min(R, G, B) > 30;
        let c: number, a: number;
        if (coloured) {
          c = pal.tone(p.rgb);
          if (c < 0) c = pal.add(`rgb(${R},${G},${B})`);
          else count.set(c, (count.get(c) ?? 0) + 1);
          a = 0.95;
        } else if (p.lum < 0.45) [c, a] = [pal.ink, 0.92];
        else if (p.lum < 0.75) [c, a] = [pal.soft, 0.85];
        else [c, a] = [pal.soft, 0.42];
        out.push({ u: p.u, v: p.v, hx: r, hy: r, a, c, ink: true });
      }
      for (const [c, m] of count) if (dominant < 0 || m > (count.get(dominant) ?? 0)) dominant = c;
    }
    // the ground: a golden-angle spiral in an ellipse round the drawing, packed toward the middle
    const pick = [0, 1, 2, 5].map((t) => pal.tones[t].i).filter((c) => c !== dominant);
    const accent = pick[k % pick.length];
    const [u0, v0, u1, v1] = ext;
    const cx = ((u0 + u1) / 2) * b.width, cy = ((v0 + v1) / 2) * b.height;
    const RX = ((u1 - u0) / 2) * b.width * 1.08 + 10, RY = ((v1 - v0) / 2) * b.height * 1.08 + 10;
    const m = Math.max(0, N - out.length);
    for (let i = 0; i < m; i++) {
      const t = (i + 0.5) / m;
      const d = Math.pow(t, 0.62);
      const ang = i * GOLDEN + rand() * 0.25;
      const x = cx + Math.cos(ang) * d * RX + (rand() - 0.5) * 3;
      const y = cy + Math.sin(ang) * d * RY + (rand() - 0.5) * 3;
      const tinted = rand() < 0.2;
      out.push({
        u: x / b.width,
        v: y / b.height,
        hx: 0.9,
        hy: 0.9,
        a: (tinted ? 0.5 + rand() * 0.2 : 0.34 + rand() * 0.16) * (1 - 0.7 * d),
        c: tinted ? accent : pal.ground,
      });
    }
    return out;
  };

  /** a scene's labels, as real text over its canvas, in when the figure is */
  const labelScene = (box: HTMLElement, labels: Label[], f: { kk: number; ox: number; oy: number }) => {
    box.querySelectorAll(".scene-label").forEach((e) => e.remove());
    for (const l of labels) {
      const el = document.createElement("span");
      el.className = "scene-label";
      el.dataset.align = l.align;
      if (l.tone) el.style.color = `var(--t-${l.tone})`;
      el.textContent = zh ? l.zh : l.en;
      el.style.left = `${(f.ox + l.x * f.kk).toFixed(1)}px`;
      el.style.top = `${(f.oy + l.y * f.kk).toFixed(1)}px`;
      box.append(el);
    }
    // on a narrow screen a label near the edge can run past the page and make it scroll sideways:
    // slide any such label back inside its scene
    const b = box.getBoundingClientRect();
    if (b.width === 0) return;
    box.querySelectorAll<HTMLElement>(".scene-label").forEach((el) => {
      const r = el.getBoundingClientRect();
      const shift = r.right > b.right ? b.right - r.right : r.left < b.left ? b.left - r.left : 0;
      if (shift) el.style.left = `${(parseFloat(el.style.left) + shift).toFixed(1)}px`;
    });
  };
  /** a scene at full grain on its own canvas in the scene box, shown when the figure is in */
  const paintScene = (box: HTMLElement, dots: Dot[], f: { kk: number; ox: number; oy: number }, w: number, h: number) => {
    let cv = box.querySelector<HTMLCanvasElement>("canvas.scene-art");
    if (!cv) {
      cv = document.createElement("canvas");
      cv.className = "scene-art";
      box.append(cv);
    }
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    const g = cv.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const buckets = new Map<number, Path2D>();
    for (const d of dots) {
      const key = d.c * 32 + Math.round(clamp01(d.a) * 31);
      let path = buckets.get(key);
      if (!path) buckets.set(key, (path = new Path2D()));
      const x = f.ox + d.x * f.kk, y = f.oy + d.y * f.kk, r = d.r * 0.82;
      path.moveTo(x + r, y);
      path.arc(x, y, r, 0, TAU);
    }
    for (const [key, path] of buckets) {
      g.globalAlpha = (key % 32) / 31;
      g.fillStyle = pal.list[Math.floor(key / 32)];
      g.fill(path);
    }
  };

  const build = () => {
    vw = document.documentElement.clientWidth;
    vh = innerHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    N = vw < 768 ? 1000 : 2400;
    const rand = rng(7);
    seeds = { r1: new Float32Array(N).map(() => rand()), r2: new Float32Array(N).map(() => rand()) };
    pal = new Palette(root);
    zoomLen = Math.round(Math.max(1300, vh * 2));
    root.style.setProperty("--zoom", `${zoomLen}px`);
    measureTiles();
    // the globe: below the pinned sentence, as large as the space under it allows
    {
      const pinH = pinEl.clientHeight, pinW = pinEl.clientWidth;
      const top = leadBox.offsetTop + leadBox.offsetHeight + 28;
      const bottom = pinH - 36;
      const d = Math.max(120, Math.min(bottom - top, pinW * (pinW < 768 ? 0.84 : 0.6), 520));
      globe.style.cssText = `left:${Math.round((pinW - d) / 2)}px;top:${Math.round(top + Math.max(0, bottom - top - d) / 2)}px;width:${Math.round(d)}px;height:${Math.round(d)}px`;
    }
    forms = [wallForm(rand), pack(globe, globePlaces(globe, cluster, N, pal, rand), N, 0, rand), pack(cluster, fieldPlaces(cluster, N, pal, rand), N, 0, rand)];
    const inks: Inks = {
      ink: pal.ink,
      soft: pal.soft,
      olive: pal.tones[0].i,
      sky: pal.tones[1].i,
      fig: pal.tones[2].i,
      clay: pal.tones[3].i,
      kraft: pal.tones[4].i,
      heather: pal.tones[5].i,
    };
    figs.forEach((fig, k) => {
      // a finding with a scene: the particles arrive on a share of the scene's dots, then the
      // scene itself, drawn once at full grain on a canvas of its own, fades in over them (as the
      // reference's stippled pictures do) and the particles fade under it
      const box = fig.querySelector<HTMLElement>(".scene");
      if (box?.dataset.scene && box.getClientRects().length > 0) {
        const R = box.getBoundingClientRect();
        // fitted on the scene's solid part, not its ground haze, which may run past the box: the
        // picture fills the space set aside for it, as the reference's do
        const fit = (core: number[]) => {
          const [x0, y0, x1, y1] = core;
          const kk = Math.min((R.width * 0.97) / Math.max(1e-6, x1 - x0), (R.height * 0.95) / Math.max(1e-6, y1 - y0));
          return { kk, ox: R.width / 2 - ((x0 + x1) / 2) * kk, oy: R.height / 2 - ((y0 + y1) / 2) * kk };
        };
        const name = box.dataset.scene;
        const coarse = scene(name, N, inks, 61 + k);
        const f1 = fit(coarse.core);
        // full grain: dots under 2.5px apart on screen, as dense as the reference's pictures
        const want = Math.round(Math.min(72000, Math.max(N, N * ((coarse.sp * f1.kk) / 2.4) ** 2)));
        const art = scene(name, want, inks, 61 + k);
        const f2 = fit(art.core);
        paintScene(box, art.dots, f2, R.width, R.height);
        labelScene(box, art.labels, f2);
        const r = rng(71 + k);
        const share = art.dots.filter(() => r() < N / art.dots.length);
        const places = share.map((d) => ({ u: (f2.ox + d.x * f2.kk) / R.width, v: (f2.oy + d.y * f2.kk) / R.height, hx: d.r, hy: d.r, a: d.a, c: d.c, ink: true }));
        forms.push(pack(box, places, N, 0, rand, fig));
        return;
      }
      // the image on show (light or dark twin; the other is display: none), not the figure,
      // which carries padding on wide screens
      const img = Array.from(fig.querySelectorAll("img")).find((i) => i.getClientRects().length > 0) ?? fig;
      forms.push(pack(img, figPlaces(k, img), N, 0, rand, fig));
    });
    if (coda) {
      if (motif === "crowd") {
        // the crowd, like a scene: drawn once at full grain in the slot, the particles arriving
        // on a share of its dots and fading under it once it shows
        const R = coda.getBoundingClientRect();
        const holes = Array.from(root.querySelectorAll<HTMLElement>(".avail .pills li")).map((li) => li.getBoundingClientRect());
        const head = root.querySelector(".avail-h");
        if (head) {
          const range = document.createRange();
          range.selectNodeContents(head);
          holes.push(...Array.from(range.getClientRects()));
        }
        const art = crowdArt(coda, holes, pal, rng(41), root.dataset.crowd === "folk" ? "folk" : "kids");
        paintScene(coda, art, { kk: 1, ox: 0, oy: 0 }, R.width, R.height);
        const r = rng(73);
        const share = art.filter(() => r() < N / art.length);
        const places = share.map((d) => ({ u: d.x / R.width, v: d.y / R.height, hx: d.r, hy: d.r, a: d.a, c: d.c, ink: true }));
        forms.push(pack(coda, places, N, 0, rand, coda));
      } else forms.push(pack(coda, plotsPlaces(coda, N, pal, rng(43)), N, 0.1, rand));
    }
    inkVis = forms.map((_, k) => inkVis[k] ?? 1);
    measure();
  };

  const measure = () => {
    const y0 = scrollY;
    const top = (el: Element) => el.getBoundingClientRect().top + y0;
    const wide = matchMedia("(min-width: 1024px)").matches;
    const cb = cluster.getBoundingClientRect();
    const fieldMid = cb.top + y0 + cb.height / 2;
    // the pin holds from when it sticks under the study bar until the opening's end: the zoom runs
    // through most of that, the strokes hold a moment, then the pin lets go and they gather
    const stick = top(opening) - 60; // the study bar is 60px
    const hold = opening.offsetHeight - pinEl.offsetHeight;
    zA = stick + hold * 0.03;
    zB = stick + hold * 0.82;
    release = stick + hold;
    stickY = stick;
    holdLen = Math.max(1, hold);
    // the strokes gather into the globe while the pin holds and the zoom runs out; once the pin
    // lets go, the globe breaks into the field as it arrives
    segs = [{ a: -Infinity, h: stick + hold * 0.66 + vh * 0.5 }];
    segs.push({ a: stick + hold * 0.88 + vh * 0.5, h: release + vh * 0.55 });
    segs.push({ a: Math.max(fieldMid - vh * 0.04, segs[1].h + 1), h: fieldMid + vh * 0.28 });
    figs.forEach((fig) => {
      const sec = fig.closest(".find") as HTMLElement;
      const sTop = top(sec);
      const sBot = sTop + sec.getBoundingClientRect().height;
      // wide screens: the figure is sticky beside the text, formed as the section arrives;
      // narrow: it follows the text, formed as it reaches the upper half of the screen
      const fb = fig.getBoundingClientRect();
      let a = wide ? sTop + vh * 0.35 : fb.top + y0 + fb.height / 2 - vh * 0.1;
      a = Math.max(a, segs[segs.length - 1].h + 1);
      segs.push({ a, h: Math.max(sBot - vh * 0.5, a + vh * 0.25) });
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
    // the wall comes in once the zoom is under way, as on the reference: no ghost text at full size
    const wallIn = smooth((zp - 0.02) / 0.08);
    for (let k = 0; k < cells.length; k++) {
      const d = zp - cells[k].tau;
      cellTA[k] = (1 - smooth(d / 0.05)) * (k === 0 ? 1 : wallIn);
      cellSA[k] = smooth((d + 0.015) / 0.05) * (k === 0 ? 1 : wallIn);
    }
    if (zp !== zDrawn) {
      zDrawn = zp;
      says.style.transform = zp > 0 ? `scale(${sc.toFixed(5)})` : "";
      says.style.opacity = zp > 0 ? cellTA[0].toFixed(3) : "";
      const c = 1 - clamp01(zp / 0.03);
      for (const e of ctl) {
        e.style.opacity = c < 1 ? c.toFixed(3) : "";
        e.style.visibility = c <= 0 ? "hidden" : "";
      }
      // the carousel waits while the wall is out (study.ts reads this)
      if (zp > 0) hero.dataset.zoom = "";
      else delete hero.dataset.zoom;
    }
    // the sentence over the globe: in once the strokes have gathered, the second line after
    const q = (scrollY - stickY) / holdLen;
    leads.forEach((e, k) => e.classList.toggle("in", q > (k === 0 ? 0.8 : 0.9)));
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
    return { sc, cx, cy, pr };
  };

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

    // figures show while their dots are settled; their ink dots fade under them, and back
    let settling = false;
    forms.forEach((fm, k) => {
      const on = pin === null && Math.abs(stage - k) < 0.03;
      fm.fig?.classList.toggle("in", on);
      const goal = fm.fig && on ? 0 : 1;
      const v = inkVis[k] + (goal - inkVis[k]) * (1 - Math.exp(-dt / 0.22));
      inkVis[k] = Math.abs(goal - v) < 0.01 ? goal : v;
      if (inkVis[k] !== goal) settling = true;
    });

    const s = Math.min(Math.floor(stage), forms.length - 1);
    const f = stage - s;
    const P = forms[s];
    const Q = forms[Math.min(s + 1, forms.length - 1)];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);
    const Z = zoom(zShown, s === 0 ? f : 1, stage);
    const pr = P.box.getBoundingClientRect();
    // a formation scrolled far above sets off from just above the screen, so its dust falls in
    // from the top edge instead of streaking across from thousands of pixels away
    const pTop = f > 0 && pr.bottom < -vh * 0.04 ? -vh * 0.04 - pr.height : pr.top;
    const lift = pTop - pr.top;
    const qr = Q.box.getBoundingClientRect();
    const size = Math.max(160, Math.min(qr.width, qr.height || qr.width));
    const t = now / 1000;
    const pv = inkVis[s], qv = inkVis[Math.min(s + 1, forms.length - 1)];
    const paths = new Map<number, Path2D>();
    const bucket = (c: number, a: number) => {
      const key = c * 16 + Math.round(a * 15);
      let p = paths.get(key);
      if (!p) paths.set(key, (p = new Path2D()));
      return p;
    };
    const W = s === 0 ? P.wall : undefined;
    if (W && f < 1) {
      // the strokes no particle took: still, fading as the field sets off
      const k = (1 - f) * (1 - f);
      for (let i = 0; i < still.x.length; i++) {
        const a = stillA[i] * cellSA[still.cell[i]] * k;
        if (a < 0.03) continue;
        const x = Z.cx + still.x[i] * Z.sc, y = Z.cy + lift + still.y[i] * Z.sc;
        const hx = Math.max(0.7, still.hx[i] * Z.sc), hy = Math.max(0.6, still.hy[i] * Z.sc);
        if (y < -hy || y > vh + hy || x < -hx || x > vw + hx) continue;
        bucket(still.c[i], a).rect(x - hx, y - hy, hx * 2, hy * 2);
      }
    }
    const { r1, r2 } = seeds;
    for (let i = 0; i < N; i++) {
      const up = P.u[i], vp = P.v[i];
      let ax: number, ay: number, phx: number, phy: number, wa = 1;
      if (W) {
        ax = Z.cx + W.x[i] * Z.sc;
        ay = Z.cy + lift + W.y[i] * Z.sc;
        phx = Math.max(0.7, W.hx[i] * Z.sc);
        phy = Math.max(0.6, W.hy[i] * Z.sc);
        wa = cellSA[W.cell[i]];
      } else {
        ax = pr.left + up * pr.width;
        ay = pTop + vp * pr.height;
        phx = P.hx[i];
        phy = P.hy[i];
      }
      let x = ax, y = ay, e = 0, w = 0;
      if (f > 0) {
        const bx = qr.left + Q.u[i] * qr.width, by = qr.top + Q.v[i] * qr.height;
        const dx = bx - ax, dy = by - ay;
        const len = Math.hypot(dx, dy) + 1;
        // the leading edge leaves first, then a wobble and some chance
        const lead = ((up - 0.5) * dx + (vp - 0.5) * dy) / len;
        const wob = Math.sin(up * 7 + vp * 3 + 1) + Math.sin(vp * 6 - up * 4 + 2);
        const dly = clamp01(0.5 * (0.5 - lead) + 0.3 * (0.5 + 0.25 * wob) + 0.2 * r1[i]);
        e = smoother(clamp01(f * 1.75 - dly * 0.75));
        w = Math.sin(Math.PI * e);
        const arc = (Math.sin(up * 4.3 + vp * 2.1 + 0.7) + Math.sin(vp * 5.1 - up * 1.7 + 2.3)) * 0.13 + (r2[i] - 0.5) * 0.09;
        const along = w * (r1[i] - 0.5) * 0.07;
        x = ax + dx * (e + along) - dy * w * arc;
        y = ay + dy * (e + along) + dx * w * arc;
        // the swirl that makes a moving field read as dust
        const sw = w * w * size * 0.04;
        x += Math.sin(y * 0.011 + t * 0.5 + up * 5) * sw;
        y += Math.cos(x * 0.012 - t * 0.4 + vp * 5) * sw;
      }
      const loose = P.loose + (Q.loose - P.loose) * e;
      if (loose > 0) {
        const fx = x / size, fy = y / size;
        const cx = Math.sin(fy * 5 + t * 0.46 + 1.7) + 0.6 * Math.sin(fx * 9 - t * 0.37);
        const cy = Math.cos(fx * 5 - t * 0.41) + 0.6 * Math.cos(fy * 8 + t * 0.31 + 0.9);
        const ox = Math.sin(t * (0.5 + 0.8 * r1[i]) + r2[i] * TAU);
        const oy = Math.cos(t * (0.45 + 0.8 * r2[i]) + r1[i] * TAU);
        x += (cx * 0.0065 + ox * 0.0042) * size * loose;
        y += (cy * 0.0065 + oy * 0.0042) * size * loose;
      }
      const pa = P.a[i] * (P.ink[i] ? pv : 1) * wa;
      const qa = Q.a[i] * (Q.ink[i] ? qv : 1);
      // in flight a particle dims a little, but faint ground dots catch the light, so the
      // stream between formations reads as dust rather than thinning to nothing
      const a = (pa + (qa - pa) * e) * (1 - 0.4 * w) + (pa > 0.02 || qa > 0.02 ? 0.26 * w * w : 0);
      if (a < 0.03) continue;
      const hx = phx + (Q.hx[i] - phx) * e;
      const hy = phy + (Q.hy[i] - phy) * e;
      if (y < -hy - 8 || y > vh + hy + 8 || x < -hx - 8 || x > vw + hx + 8) continue;
      const p = bucket(e < 0.5 ? P.c[i] : Q.c[i], a);
      const r = Math.min(hx, hy);
      // a dot under about two pixels across reads the same as a square, and costs far less
      if (hx - hy < 0.5 && r < 1.05) p.rect(x - r, y - r, r * 2, r * 2);
      else if (hx - hy < 0.5) {
        p.moveTo(x + r, y);
        p.arc(x, y, r, 0, TAU);
      } else if (hasRoundRect && r > 0.9) p.roundRect(x - hx, y - hy, hx * 2, hy * 2, r);
      else p.rect(x - hx, y - hy, hx * 2, hy * 2);
    }
    for (const [key, p] of paths) {
      ctx.globalAlpha = (key % 16) / 15;
      ctx.fillStyle = pal.list[Math.floor(key / 16)];
      ctx.fill(p);
    }
    ctx.globalAlpha = 1;
    // keep animating while the field moves, eases, settles, or the zoom eases
    const breathing = f === 0 && P.loose > 0 && pr.bottom > 0 && pr.top < vh;
    return f > 0 || shown !== target || zShown !== zTarget || settling || breathing;
  };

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

  // read each figure once its image is available, then swap its dots in
  figs.forEach((fig, k) => {
    const img = fig.querySelector("img");
    if (!img || fig.querySelector(".scene")) return;
    readFigure(img, rng(11 + k))
      .then((m) => {
        maps[k] = m;
        rebuild();
      })
      .catch(() => {});
  });
  return true;
}
