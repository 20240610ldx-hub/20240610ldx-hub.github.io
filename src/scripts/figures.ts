/**
 * Children drawn in dots, after the reference's crowd: a dense row of dots along each outline, a
 * sparser, even scatter inside, and a faint shadow cast back to the left along the ground.
 *
 * The outlines come from two generated silhouette sheets (tools/kids_figures.py → data/kids.ts).
 * A figure is drawn at its age's height, so a toddler stands at about half a teenager's height.
 */

import { KIDS } from "../data/kids";
import { ADULTS } from "../data/adults";

/** a figure as data/kids.ts and data/adults.ts store it */
export type FigureCode = { w: number; h: number; ax: number; kind: string; pose: string; age: number; body: number; loops: string };

const AL = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
const DEC: Record<string, number> = {};
for (let i = 0; i < AL.length; i++) DEC[AL[i]] = i;

/** median standing height in cm by age, 0 to 16 (China, both sexes, rounded) */
export const STATURE = [50, 75, 88, 96, 104, 110, 117, 123, 129, 134, 140, 146, 152, 158, 163, 167, 169];
/** standing height for any age: a child's from the table, an adult's 166 cm, an older person's 160 */
export const statureAt = (age: number) => (age <= 16 ? STATURE[Math.max(0, Math.round(age))] : age >= 65 ? 160 : 166);

export type Kid = {
  i: number;
  kind: string;
  pose: string;
  age: number;
  /** sheet height of the figure */
  h: number;
  /** the share of the figure's height that is the person standing */
  body: number;
  /** the figure's whole height in cm (more than the person where a hand or a kite reaches up) */
  cm: number;
  /** outline loops: x from the feet, y up from them, in sheet pixels */
  loops: Float32Array[];
};

const decode = (list: FigureCode[]): Kid[] =>
  list.map((k, i) => {
    const loops = k.loops.split(" ").map((s) => {
      const a = new Float32Array(s.length / 2);
      for (let j = 0; j < s.length; j += 4) {
        a[j / 2] = DEC[s[j]] * 64 + DEC[s[j + 1]] - k.ax;
        a[j / 2 + 1] = DEC[s[j + 2]] * 64 + DEC[s[j + 3]];
      }
      return a;
    });
    // the mother with her child on the kids' sheet stands at an adult's height
    const tall = k.pose === "adult" ? 162 : statureAt(k.age);
    return { i, kind: k.kind, pose: k.pose, age: k.age, h: k.h, body: k.body, cm: tall / k.body, loops };
  });

let kidCache: Kid[] | null = null;
let adultCache: Kid[] | null = null;
/** the children: school, home and play, aged 2 to 15 */
export const kids = () => (kidCache ??= decode(KIDS));
/** the adults: town and country life, young to old */
export const adults = () => (adultCache ??= decode(ADULTS));

/** even-odd test against all of a figure's loops (sheet units) */
function inside(k: Kid, x: number, y: number) {
  let n = false;
  for (const L of k.loops) {
    for (let a = 0, b = L.length - 2; a < L.length; b = a, a += 2) {
      const ya = L[a + 1], yb = L[b + 1];
      if (ya > y !== yb > y && x < ((L[b] - L[a]) * (y - ya)) / (yb - ya) + L[a]) n = !n;
    }
  }
  return n;
}

export type Stipple = {
  /** dots on the outline and inside, relative to the feet, screen y down */
  edge: [number, number][];
  fill: [number, number][];
  /** the shadow on the ground, with each dot's distance from the feet (0..1) */
  shadow: [number, number, number][];
};

export type StippleOpts = {
  /** dots along the outline this far apart (output units) */
  gap: number;
  /** the inside's spacing, as a multiple of gap */
  fill?: number;
  mirror?: boolean;
  /** keep only the top share of the figure (a pupil behind a desk) */
  top?: number;
  /** cast a shadow, this long as a share of the height (0: none) */
  shadow?: number;
};

/** Dots for figure k standing `height` output units tall (its whole outline, hands up and all). */
export function stipple(k: Kid, height: number, rand: () => number, o: StippleOpts): Stipple {
  const s = height / k.h;
  const m = o.mirror ? -1 : 1;
  const cut = o.top ? k.h * (1 - o.top) : -1;
  const gap = o.gap;
  const fillGap = gap * (o.fill ?? 1.7);
  const edge: [number, number][] = [];
  // along each loop, evenly, from a random start
  for (const L of k.loops) {
    let carry = rand() * gap;
    for (let a = 0; a < L.length; a += 2) {
      const b = (a + 2) % L.length;
      const x0 = L[a] * s, y0 = L[a + 1] * s, x1 = L[b] * s, y1 = L[b + 1] * s;
      const len = Math.hypot(x1 - x0, y1 - y0);
      let t = carry;
      while (t < len) {
        const x = x0 + ((x1 - x0) * t) / len, y = y0 + ((y1 - y0) * t) / len;
        if (y >= cut * s) edge.push([m * x, -y]);
        t += gap;
      }
      carry = t - len;
    }
  }
  // inside: shuffled candidates on a fine grid, kept when no kept dot is near (an even scatter),
  // and a little more than the outline's own spacing in from the outline
  const cell = fillGap;
  type Grid = Map<number, [number, number][]>;
  const eg: Grid = new Map(), fg: Grid = new Map();
  const add = (g: Grid, x: number, y: number) => {
    const q = Math.floor(x / cell) * 4096 + Math.floor(y / cell);
    let l = g.get(q);
    if (!l) g.set(q, (l = []));
    l.push([x, y]);
  };
  const near = (g: Grid, x: number, y: number, r: number) => {
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const l = g.get((cx + i) * 4096 + cy + j);
        if (l) for (const [px, py] of l) if ((px - x) ** 2 + (py - y) ** 2 < r * r) return true;
      }
    return false;
  };
  for (const [x, y] of edge) add(eg, x, y);
  const step = fillGap * 0.45;
  let x0 = Infinity, x1 = -Infinity;
  for (const L of k.loops) for (let a = 0; a < L.length; a += 2) [x0, x1] = [Math.min(x0, L[a]), Math.max(x1, L[a])];
  const cand: [number, number][] = [];
  for (let y = Math.max(0, cut) + step / (2 * s); y < k.h; y += step / s) {
    for (let x = x0; x < x1; x += step / s) {
      const px = x + ((rand() - 0.5) * step) / s, py = y + ((rand() - 0.5) * step) / s;
      if (inside(k, px, py)) cand.push([m * px * s, -py * s]);
    }
  }
  for (let i = cand.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cand[i], cand[j]] = [cand[j], cand[i]];
  }
  const fill: [number, number][] = [];
  const edgeKeep = gap * 1.05;
  for (const [x, y] of cand) {
    if (near(fg, x, y, fillGap) || near(eg, x, y, edgeKeep)) continue;
    fill.push([x, y]);
    add(fg, x, y);
  }
  // the shadow: the figure laid back along the ground to the left, thinning with height; none
  // where it would fall on the figure itself
  const shadow: [number, number, number][] = [];
  if (o.shadow) {
    const lx = -0.78 * o.shadow, ly = -0.2 * o.shadow;
    for (const [x, y] of [...fill, ...edge]) {
      const t = -y / height;
      if (rand() > 0.62 * (1 - 0.55 * t)) continue;
      const sx = x + lx * t * height, sy = ly * t * height + (rand() - 0.5) * gap * 0.6;
      if (inside(k, (m * sx) / s, -sy / s)) continue;
      shadow.push([sx, sy, t]);
    }
  }
  return { edge, fill, shadow };
}

/** A test for the area figure k covers when drawn `height` tall (relative to its feet, screen y
 *  down), grown by `pad` all round, and the box that holds it. */
export function covers(k: Kid, height: number, mirror = false, top = 0, pad = 0) {
  const s = height / k.h;
  const m = mirror ? -1 : 1;
  let x0 = Infinity, x1 = -Infinity;
  for (const L of k.loops) for (let a = 0; a < L.length; a += 2) [x0, x1] = [Math.min(x0, L[a]), Math.max(x1, L[a])];
  const lo = Math.min(m * x0, m * x1) * s - pad, hi = Math.max(m * x0, m * x1) * s + pad;
  const cut = top ? k.h * (1 - top) : -Infinity;
  const one = (px: number, py: number) => {
    const fy = -py / s;
    return fy >= cut && inside(k, (m * px) / s, fy);
  };
  return {
    box: [lo, -height - pad, hi, pad] as [number, number, number, number],
    at: (px: number, py: number) => one(px, py) || (pad > 0 && (one(px - pad, py) || one(px + pad, py) || one(px, py - pad) || one(px, py + pad))),
  };
}

/** how tall to draw figure k (hands up and all) for a child `cm` tall */
export const wholeFor = (k: Kid, cm: number) => cm / k.body;
