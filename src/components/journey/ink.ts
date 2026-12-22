/**
 * Drawing helpers for the figures of the local-governance report: the pen strokes of its opening
 * (an ink landscape) as SVG paths, made at build time. Everything is seeded, so a build draws the
 * same picture every time. A path is kept short: one decimal, relative steps.
 */
import { adults } from "../../scripts/figures";

export type P = [number, number];
export const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
/** a number as short as SVG takes it */
export const n1 = (v: number) => {
  const s = (Math.round(v * 10) / 10).toString();
  return s === "-0" ? "0" : s;
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const smooth = (x: number, a: number, b: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** a slow curve through the points (Catmull–Rom), sampled `k` times between each two */
export function curve(pts: P[], k = 16): P[] {
  const out: P[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3)) as P);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
export const path = (pts: P[], close = false) => pts.map(([x, y], i) => `${i ? "L" : "M"}${n1(x)} ${n1(y)}`).join("") + (close ? "Z" : "");
/** height of a polyline (left to right) at x */
export const yAt = (line: P[], x: number) => {
  if (x <= line[0][0]) return line[0][1];
  for (let i = 1; i < line.length; i++) if (x <= line[i][0]) return lerp(line[i - 1][1], line[i][1], (x - line[i - 1][0]) / (line[i][0] - line[i - 1][0] || 1));
  return line[line.length - 1][1];
};

/** a ribbon along a centre line, `w(t)` wide: its two banks, its body and strokes of its current */
export function river(mid: P[], w: (t: number) => number, rnd: () => number, flow = 5) {
  const N = mid.length - 1;
  const nor = mid.map((_, i) => {
    const a = mid[Math.max(0, i - 1)], b = mid[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] as P;
  });
  const off = (i: number, k: number): P => [mid[i][0] + nor[i][0] * w(i / N) * 0.5 * k, mid[i][1] + nor[i][1] * w(i / N) * 0.5 * k];
  const side = (k: number) => mid.map((_, i) => off(i, k));
  let cur = "";
  for (let f = 0; f < flow; f++) {
    const k = lerp(-0.72, 0.72, flow > 1 ? f / (flow - 1) : 0.5);
    for (let i = Math.floor(rnd() * 10); i < N - 6; ) {
      const len = 9 + Math.floor(rnd() * 26), seg: P[] = [];
      for (let j = i; j <= Math.min(N, i + len); j += 3) seg.push(off(j, k + (rnd() - 0.5) * 0.06));
      cur += path(seg);
      i += len + 4 + Math.floor(rnd() * 16);
    }
  }
  return { body: path([...side(-1), ...side(1).reverse()], true), a: path(side(-1)), b: path(side(1)), flow: cur, off, nor };
}

/**
 * A range of hills as the opening draws it: fine strokes falling from the ridge, long and close in
 * the gullies and on the side away from the light, a few short ones on the lit side, dissolving
 * towards the foot. Three weights, light to dark.
 */
export function hill(ridge: P[], o: { foot: number | ((x: number) => number); rnd: () => number; step?: number; rows?: number; keep?: (x: number, y: number) => boolean }) {
  const { rnd, step = 1.8, rows = 4, keep = () => true } = o;
  const foot = typeof o.foot === "function" ? o.foot : () => o.foot as number;
  const out = ["", "", ""];
  const x0 = ridge[0][0], x1 = ridge[ridge.length - 1][0];
  // spurs run down from the ridge: a slow wave along x that widens with the drop
  const ph = rnd() * 9;
  const spur = (x: number, s: number) => Math.sin(x / 7.5 + ph + Math.sin(x / 19) * 1.7 + s * 0.9) * 0.6 + Math.sin(x / 3.1 + ph * 2 - s) * 0.4;
  for (let x = x0; x < x1; x += step * (0.7 + rnd() * 0.6)) {
    const y = yAt(ridge, x), drop = foot(x) - y;
    if (drop < 5) continue;
    const slope = (yAt(ridge, x + 7) - yAt(ridge, x - 7)) / 14;
    const gully = clamp((y - (yAt(ridge, x - 12) + yAt(ridge, x + 12)) / 2) / 5, -1, 1);
    for (let r = 0; r < rows; r++) {
      const s = (r + rnd()) / rows;
      const dark = clamp(0.46 + slope * 0.4 + gully * 0.3 + spur(x, s) * 0.3 - s * 0.2);
      if (rnd() > 0.16 + dark * 1.05) continue;
      const len = drop * (0.1 + dark * 0.32) * (0.6 + rnd() * 0.6) * (1 - s * 0.35);
      const lean = slope * drop * 0.4, sx = x + lean * s, sy = y + drop * s * 0.92 + rnd() * 2;
      const dx = slope * len * 0.5 + (rnd() - 0.5) * 1.2;
      if (sy + len > foot(sx) + 6 || !keep(sx, sy) || !keep(sx + dx, sy + len)) continue;
      const t = dark + (rnd() - 0.5) * 0.3 - s * 0.25;
      out[t > 0.62 ? 2 : t > 0.36 ? 1 : 0] += `M${n1(sx)} ${Math.round(sy)}l${n1(dx)} ${Math.round(len)}`;
    }
  }
  return out;
}
/** a ridge through the points with the small breaks of real rock */
export const crest = (pts: P[], seed: number, rough = 1): P[] => {
  const r = seeded(seed), a = r() * 9, b = r() * 9;
  return curve(pts, 12).map(([x, y]) => [x, y + (Math.sin(x / 5.3 + a) * 1.7 + Math.sin(x / 2.3 + b) * 0.9 + (r() - 0.5) * 1.4) * rough] as P);
};

/** a pen line that is not quite straight */
export function pen(a: P, b: P, rnd: () => number, amp = 0.8, k = 9): string {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / (k * 5)));
  const nx = -(b[1] - a[1]) / (l || 1), ny = (b[0] - a[0]) / (l || 1);
  let d = `M${n1(a[0])} ${n1(a[1])}`, px = a[0], py = a[1];
  for (let i = 1; i <= m; i++) {
    const t = i / m, o = i === m ? 0 : (rnd() - 0.5) * amp, x = lerp(a[0], b[0], t) + nx * o, y = lerp(a[1], b[1], t) + ny * o, c = (rnd() - 0.5) * amp * 1.6;
    d += `q${n1((x - px) / 2 + nx * c)} ${n1((y - py) / 2 + ny * c)} ${n1(x - px)} ${n1(y - py)}`;
    px += Number(n1(x - px));
    py += Number(n1(y - py));
  }
  return d;
}

/** a house of the opening, seen from the front: walls and a roof */
export const house = (x: number, y: number, w: number, h: number) => `M${n1(x)} ${n1(y)}v${n1(-h)}l${n1(w / 2)} ${n1(-h * 0.62)}l${n1(w / 2)} ${n1(h * 0.62)}v${n1(h)}z`;

/** an anonymous silhouette from the opening's sheet, feet at (0, 0), one unit tall */
export function person(i: number) {
  const k = adults()[i];
  return k.loops
    .map((L) => {
      let d = "";
      for (let a = 0; a < L.length; a += 2) d += `${a ? "L" : "M"}${(L[a] / k.h).toFixed(3)} ${(-L[a + 1] / k.h).toFixed(3)}`;
      return `${d}Z`;
    })
    .join("");
}
