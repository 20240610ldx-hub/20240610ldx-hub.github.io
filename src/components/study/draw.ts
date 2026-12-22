/**
 * Small drawing helpers for the study figures (components/study/): scales, a beeswarm, label
 * spacing, and the page's fixed colours. Every figure is drawn at build time, twice where a phone
 * needs its own layout: `wide` in a 1096-unit frame, `narrow` in a 320-unit one; Plate.astro shows
 * the one that fits, so text stays at its set size.
 */
import { heatColor } from "../../lib/heat-scale";

export const WIDE = 1096;
export const NARROW = 320;

export const scale = (d0: number, d1: number, r0: number, r1: number) => (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);
export const f1 = (n: number) => +n.toFixed(1);

/** what a colour stands for on the urban-agriculture pages, the same in every figure */
export const FARM = "var(--c-farm)";
export const UPA = "var(--c-upa)";
/** a difference of a few tenths of a kelvin on the study's heat scale, enlarged as on the overview */
export const heatDiff = (k: number) => heatColor(k * 6.2);

/** dots of radius r at x, pushed off the centre line only as far as they must be; returns offsets */
export function swarm(xs: number[], r: number, gap = 0.6): number[] {
  const D = 2 * r + gap;
  const order = xs.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]);
  const placed: { x: number; y: number }[] = [];
  const out = new Array<number>(xs.length).fill(0);
  for (const [x, i] of order) {
    const near = placed.filter((p) => Math.abs(p.x - x) < D);
    const cand = [0];
    for (const p of near) {
      const dy = Math.sqrt(Math.max(0, D * D - (p.x - x) ** 2));
      cand.push(p.y + dy, p.y - dy);
    }
    cand.sort((a, b) => Math.abs(a) - Math.abs(b));
    const y = cand.find((c) => near.every((p) => (p.x - x) ** 2 + (p.y - c) ** 2 >= D * D - 0.01)) ?? 0;
    placed.push({ x, y });
    out[i] = f1(y);
  }
  return out;
}

/** move labels apart along one axis until each keeps `gap`, the group staying where it was */
export function spread(ys: number[], gap: number, lo = -Infinity, hi = Infinity): number[] {
  const idx = ys.map((_, i) => i).sort((a, b) => ys[a] - ys[b]);
  const y = idx.map((i) => ys[i]);
  for (let it = 0; it < 200; it++) {
    let moved = false;
    for (let i = 1; i < y.length; i++) {
      const d = gap - (y[i] - y[i - 1]);
      if (d > 0.05) {
        y[i] += d / 2;
        y[i - 1] -= d / 2;
        moved = true;
      }
    }
    if (y[0] < lo) y[0] = lo;
    if (y[y.length - 1] > hi) y[y.length - 1] = hi;
    if (!moved) break;
  }
  const out = new Array<number>(ys.length);
  idx.forEach((i, k) => (out[i] = f1(y[k])));
  return out;
}
export const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
