/**
 * The land set in type: nothing but signs on one dark ink. The painted sheets say of every point how light it is and
 * which way the brush went (tools/land/cells.py); a sign is set for every few points, heavier the lighter it is there
 * and turned the way of the brush. The signs stand a good deal closer than the cells of the picture, and each is a thing
 * of its own, so that wind, hand and hour can move it (brush.ts). What lies far off is dots.
 *
 * Every sign knows what it is in each of the four seasons, so that a year can blow over the land without anything being
 * set again.
 *
 * A stroke is eight numbers: x, y, turn, size; how it looks in spring and summer, in autumn and winter (two whole
 * numbers, sixteen bits to a season); its throw, and whose it is. Lengths are points.
 */
import { INK } from "./sprites";

export const LONG = 8;
/** those the strokes are made of: a dot first, its size given by its radius */
export const CUTS = "●-~=#'/\\|%^vV*&+o:;\".A,<>()[]{}!?@$_`0123456789abcdefghijklmnpqrstuwxyzBCDEFGHIJKLMNOPQRSTUWXYZ";
/** what a visitor can type into the picture */
export const known = (c: string) => c.length === 1 && c !== "●" && CUTS.includes(c);
/** a character in an ink, or nothing at all */
export const look = (c: string, ink: number) => (c ? CUTS.indexOf(c) : 127) | (ink << 7);
/** the numbers of many strokes, the fifth and sixth of each as whole ones */
export function pack(out: number[]): Float32Array {
  const f = Float32Array.from(out), u = new Uint32Array(f.buffer);
  for (let i = 4; i < out.length; i += LONG) [u[i], u[i + 1]] = [out[i], out[i + 1]];
  return f;
}

/** a kind of ground: which signs stand on it, from dark to light, for a brush that went /, \\, level, upright or no way in particular */
interface Ground {
  sets: [string, string, string, string, string];
  /** what else grows on level ground, a field of this and a field of that */
  crops?: string[];
}
export const GROUND: Record<"hill" | "bank" | "cliff" | "spit" | "bough", Ground> = {
  hill: { sets: ["'//%#", "'\\\\%#", "-~==#", "'|/%#", "':*%#"], crops: ["-~==#", "-~=VV", "-~~=#", "-~==#", "-~=\"="] },
  bank: { sets: ["'//%#", "'\\\\%#", "-~=##", "'|\"V#", "':\"*#"], crops: ["-~==#", "-~\"VV"] },
  cliff: { sets: ["'//%#", "'\\\\%#", "-~=##", "'|/%#", "':*%#"] },
  spit: { sets: ["--~=#", "--~=#", "--~=#", "-~\"=#", "--~=#"] },
  bough: { sets: ["~^V*&", "~^V*&", "~^VA&", "'^A*&", "~^V*&"] },
};
/** a sign has as much room as a cell of the picture, and is as high as those are (signs.ts), in points */
export const STEP = 4, HIGH = 5.2;
/** from which tone on the next sign, and the next ink, is taken */
const HEAVY = [0.13, 0.26, 0.38, 0.53, 0.72], INKS: [number, number][] = [[0.86, INK.spark], [0.5, INK.lit], [0.32, INK.field], [0.2, INK.stroke], [0, INK.deep]];

/** the inks of the other seasons */
const DRESS: [number, number][][] = [
  [[0.86, INK.spark], [0.5, INK.young], [0.32, INK.shoot], [0.2, INK.stroke], [0, INK.deep]],
  INKS,
  [[0.74, INK.gold], [0.48, INK.rust], [0.18, INK.russet], [0, INK.deep]],
  [[0.6, INK.snow], [0.36, INK.ice], [0, INK.stroke]],
];
/** what a sign of the summer is in another season: `field` says which crop grows there, `k` is the sign's own throw */
function turned(season: number, c: string, level: boolean, leafy: boolean, heavy: number, t: number, k: number, field: number): number {
  const ink = DRESS[season].find(([from]) => t >= from)![1];
  if (season === 0) {
    // the bough is in flower, rape on some of the fields, water on others; a wild peach here and there
    if (leafy) return heavy < 1 ? look("'", INK.petal) : look(heavy > 2 ? (k < 0.6 ? "*" : "o") : k < 0.5 ? "*" : "+", heavy > 3 || k > 0.7 ? INK.bloom : INK.petal);
    if (level && field < 0.42) return heavy > 1 ? look(k < 0.55 ? "*" : "o", INK.gold) : look(heavy ? "'" : "", INK.shoot);
    if (level && field > 0.74) return look(heavy > 2 ? "=" : heavy > 0 ? "~" : "-", INK.ice);
    if (!level && heavy > 1 && k > 0.955) return look("*", INK.bloom);
    return look(level && heavy > 1 ? (heavy > 2 ? "v" : '"') : c, ink);
  }
  if (season === 2) {
    // rice that is ripe, stubble with a stook on it here and there
    if (leafy) return look(heavy > 3 ? "&" : heavy > 1 ? "*" : "^", t > 0.66 ? INK.gold : t > 0.36 ? (k < 0.7 ? INK.rust : INK.gold) : INK.russet);
    if (level && field < 0.5) return look(["", "'", '"', "V", "V"][heavy], heavy > 1 ? INK.gold : INK.rust);
    if (level && field < 0.72) return k > 0.86 && heavy > 1 ? look("A", INK.gold) : look(k < 0.5 ? "" : ":", INK.russet);
    return look(c, ink);
  }
  if (season === 3) {
    if (leafy) return heavy < 2 ? look("", 0) : look(heavy > 2 ? "*" : "'", heavy > 3 || k > 0.75 ? INK.snow : INK.ice);
    if (level) return heavy < 1 || (heavy < 3 && k < 0.3) ? look("", 0) : look(["", "-", "~", "=", "#"][heavy], ink);
    return look(heavy < 1 && k < 0.6 ? "" : c, ink);
  }
  return look(c, ink);
}

/** a sheet as points: its ink (0 nothing, 1 … 4 from dark to light, more on the edge of a terrace), which way the brush went (1 … 5), and how light it is, 0 … 1 */
export interface Painted {
  w: number;
  h: number;
  ink: (x: number, y: number) => number;
  way: (x: number, y: number) => number;
  tone: (x: number, y: number) => number;
}

/** Where light ground ends over dark there is the edge of a terrace: one bright line, without gaps or crumbs. It is written into the sheet, two more than the ink that was there */
export function edges(sheet: Uint8Array, wide: number, top: number, w: number, h: number) {
  const at = (x: number, y: number) => (top + y) * wide + x, on = new Uint8Array(w * h);
  for (let y = 1; y < h - 2; y++)
    for (let x = 0; x < w; x++) {
      const under = sheet[at(x, y + 1)];
      if (sheet[at(x, y)] > 2 && sheet[at(x, y - 1)] > 2 && (under === 1 || (under === 2 && sheet[at(x, y + 2)] === 1))) on[y * w + x] = 1;
    }
  // a gap of a few points is closed; what goes on for less than a sign or two is no edge
  const seen = new Uint8Array(w * h);
  for (let x = 0; x < w; x++)
    for (let y = 1; y < h - 2; y++) {
      if (!on[y * w + x] || seen[y * w + x]) continue;
      const line: [number, number][] = [[x, y]];
      for (let u = x, v = y, go = true; go; ) {
        go = false;
        find: for (let d = 1; d <= 5 && u + d < w; d++)
          for (const j of [0, -1, 1, -2, 2, -3, 3]) {
            if (Math.abs(j) > d + 1 || v + j < 1 || v + j >= h || !on[(v + j) * w + u + d]) continue;
            for (let i = 1; i <= d; i++) line.push([u + i, Math.round(v + (j * i) / d)]);
            [u, v, go] = [u + d, v + j, true];
            break find;
          }
      }
      for (const [u, v] of line) seen[v * w + u] = 1;
      if (line.length > 9) for (const [u, v] of line) if (sheet[at(u, v)]) sheet[at(u, v)] = sheet[at(u, v)] > 3 || line.length > 34 ? 6 : 5;
    }
}

/** the signs of one sheet, its upper left corner at (0, 0). `more` points past its right edge go on as in a mirror, and so many below its foot, where they thin out */
export function strokes(p: Painted, g: Ground, whose: number, more: number, below: number, rnd: (i: number, j: number) => number): Float32Array {
  const W = p.w + more, H = p.h + below, out: number[] = [], seen = [0, 0, 0, 0, 0, 0], leafy = g === GROUND.bough;
  for (let y0 = 0; y0 < H; y0 += STEP)
    for (let x0 = 0; x0 < W; x0 += STEP) {
      let sum = 0, n = 0, dim = 0, edge = 0;
      seen.fill(0);
      for (let y = y0; y < y0 + STEP; y++)
        for (let x = x0; x < x0 + STEP; x++) {
          const u = Math.max(0, x < p.w ? x : p.w * 2 - 1 - x), v = Math.max(0, y < p.h ? y : p.h * 2 - 1 - y), w = p.way(u, v);
          if (!w) continue;
          const l = p.tone(u, v);
          sum += l;
          n++;
          if (l < 0.26) dim++;
          if (p.ink(u, v) > 4) edge++;
          // in a mirror / is \\
          seen[(x < p.w) !== (y < p.h) && w < 3 ? 3 - w : w]++;
          // the line under a terrace has its shade beneath it
          if (y === y0) for (let d = 1; d < 4; d++) if (v >= d && p.ink(u, v - d) > 4) dim += 2;
        }
      if (n < 14 || edge > 1) continue;
      const k = rnd(x0 + 3, y0 + 5);
      let way = 5, t = (sum / n) * (y0 < p.h ? 1 : 1 - (y0 - p.h) / below) + (k - 0.5) * 0.07;
      for (let w = 1; w < 5; w++) if (seen[w] >= seen[way]) way = w;
      // on a slope the ribs catch the light, and what is between them does not
      if (g.crops && way !== 3) t += (t - 0.27) * 1.1;
      if (t < HEAVY[0] || (!leafy && dim > n * 0.45 && t > 0.24 && way === 3)) continue;
      // in the dark there is only a sign here and there
      if (t < HEAVY[1] && k > 0.2 + (t - HEAVY[0]) * 4) continue;
      let heavy = 0;
      while (heavy < 4 && t >= HEAVY[heavy + 1]) heavy++;
      // the fields lie along the slope, some twenty signs long and a few deep
      const row = Math.floor((y0 + 7 * Math.sin(x0 * 0.021)) / 17), field = rnd(Math.floor(x0 / 76 + rnd(row, 9) * 5), row), level = way === 3 && !!g.crops, set = level ? g.crops![(field * g.crops!.length) | 0] : g.sets[way - 1];
      const [a, b, c, d] = [0, 1, 2, 3].map((n) => turned(n, set[heavy], level, leafy, heavy, t, k, field));
      out.push(x0 + STEP / 2, y0 + STEP / 2, 0, HIGH, a + b * 65536, c + d * 65536, k, whose);
    }
  return pack(out);
}
