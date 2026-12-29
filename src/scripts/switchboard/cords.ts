/** The cords of the shelf: their colours, and the way a plug takes from its seat to a jack. */
import type { V3 } from "../gl";
import { clamp, smooth, type Cord } from "./view";

/** cotton, which thread is woven in, the plug's shell */
export const COLOURS: [V3, number, V3][] = [[[0.78, 0.7, 0.52], 0, [0.115, 0.022, 0.014]], [[0.46, 0.075, 0.05], 1, [0.018, 0.015, 0.012]], [[0.13, 0.18, 0.105], 2, [0.024, 0.036, 0.024]], [[0.30, 0.37, 0.40], 2, [0.018, 0.015, 0.012]], [[0.66, 0.40, 0.09], 2, [0.018, 0.015, 0.012]]];
const ease = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** p: 0 standing in the shelf, 1 home in the jack; `to` is where the end of the plug comes to rest */
export function reach(seat: V3, to: V3 | null, p: number, kind: number, breath = 0): Cord {
  const A: V3 = [seat[0], seat[1] + 1.2, seat[2]], [colour, mark, shell] = COLOURS[kind], base = { seat, colour, mark, shell };
  if (!to || p <= 0.001) return { ...base, end: A, dir: [0, 1, 0], slack: 0, pull: [0, 0, 0], idle: true };
  const F: V3 = [to[0], to[1], to[2] + 46], a = clamp(p / 0.2), b = ease(clamp((p - 0.14) / 0.64)), d = clamp((p - 0.76) / 0.24);
  const up: V3 = [A[0], A[1] + 44 * ease(a), A[2] + 10 * a], arc = Math.sin(b * Math.PI) * 34;
  let end = lerp(up, F, b);
  end = lerp([end[0], end[1] - arc * 0.4, end[2] + arc], to, d * d);
  const t = ease(clamp((p - 0.2) / 0.5)) * (Math.PI / 2);
  return { ...base, end, dir: [0, Math.cos(t), -Math.sin(t)], slack: 46 * smooth(0.3, 1, p) + breath, pull: [(to[0] - seat[0]) * 0.1, 0, 26 * smooth(0.1, 0.6, p)] };
}
