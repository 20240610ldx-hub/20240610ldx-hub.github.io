/** The body of the telephone: one skin over a foot, a neck, the housing of the dial and an empty cradle. The receiver is
 *  off, as it is while somebody dials. The shape is a distance in space, meshed once when the page is idle. Millimetres
 *  from the middle of the dial's plate; `tilt` is how far the dial leans back, `turn` how far the whole set is turned. */
import type { V3 } from "../gl";

export const TILT = 0.6, TURN = 0.2, FOOT = -92;
const { hypot, max, min, sin, cos, abs, sqrt } = Math;
const N: V3 = [0, sin(TILT), cos(TILT)];
const join = (a: number, b: number, k: number) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
/** a disc with a round edge: how far from its axis, how far along it */
const disc = (r: number, h: number, R: number, H: number, e: number) => {
  const x = r - R + e, y = abs(h) - H + e;
  return hypot(max(x, 0), max(y, 0)) + min(max(x, y), 0) - e;
};
const rod = (x: number, y: number, z: number, a: V3, b: V3, r: number, r2 = r) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], p = [x - a[0], y - a[1], z - a[2]], t = min(1, max(0, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)));
  return hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - r - (r2 - r) * t;
};
function far(x: number, y: number, z: number) {
  const ax = abs(x);
  // the foot, a low oval, and the rim it stands on
  const f = hypot(x * 0.93, z + 26), foot = disc(f, y - FOOT - 9, 70, 9, 8), rim = disc(f, y - FOOT - 2.4, 74, 2.4, 1.6);
  const neck = rod(x, y, z, [0, FOOT + 8, -30], [0, -14, -30], 40, 24);
  const h = x * N[0] + y * N[1] + z * N[2], r = sqrt(max(x * x + y * y + z * z - h * h, 0)), house = disc(r, h + 15, 44.4, 15, 4.5);
  let d = join(join(foot, neck, 46), rim, 5);
  d = join(d, house, 20);
  // the cradle: a post, a bar, four horns
  const post = rod(x, y, z, [0, 18, -38], [0, 58, -46], 17, 10), bar = rod(ax, y, z, [0, 60, -46], [36, 60, -46], 8.4, 7.2);
  const horns = min(rod(ax, y, z, [36, 60, -46], [41, 84, -26], 6.6, 4.8), rod(ax, y, z, [36, 60, -46], [41, 85, -68], 6.6, 4.8));
  return join(d, join(join(post, bar, 12), horns, 7), 22);
}
/** p3 n3 uv2 m2, as the cabinet's mesh */
export function body(material: number) {
  const lo: V3 = [-82, FOOT - 3, -106], step = 3.4, n = [49, 56, 49], [a, b, c] = n, g = new Float32Array(a * b * c), id = new Int32Array(a * b * c).fill(-1), v: number[] = [], i: number[] = [];
  const o = (x: number, y: number, z: number) => (z * b + y) * a + x;
  for (let z = 0; z < c; z++) for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) g[o(x, y, z)] = far(lo[0] + x * step, lo[1] + y * step, lo[2] + z * step);
  const slope = (x: number, y: number, z: number): V3 => {
    const e = 0.4, d: V3 = [far(x + e, y, z) - far(x - e, y, z), far(x, y + e, z) - far(x, y - e, z), far(x, y, z + e) - far(x, y, z - e)], l = hypot(...d) || 1;
    return [d[0] / l, d[1] / l, d[2] / l];
  };
  const ct = cos(TURN), sn = sin(TURN);
  for (let z = 0; z < c - 1; z++) for (let y = 0; y < b - 1; y++) for (let x = 0; x < a - 1; x++) {
    let k = 0, sx = 0, sy = 0, sz = 0;
    for (let e = 0; e < 12; e++) {
      // the twelve edges of the cell: along x, y, z
      const w = e >> 2, p = e & 1, q = (e >> 1) & 1, A = w === 0 ? [0, p, q] : w === 1 ? [p, 0, q] : [p, q, 0], B = [...A];
      B[w] = 1;
      const f = g[o(x + A[0], y + A[1], z + A[2])], h = g[o(x + B[0], y + B[1], z + B[2])];
      if (f < 0 === h < 0) continue;
      const t = f / (f - h); k++;
      sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t;
    }
    if (!k) continue;
    let P: V3 = [lo[0] + (x + sx / k) * step, lo[1] + (y + sy / k) * step, lo[2] + (z + sz / k) * step], m = slope(...P);
    for (let r = 0; r < 2; r++) { const d = far(...P); P = [P[0] - m[0] * d, P[1] - m[1] * d, P[2] - m[2] * d]; m = slope(...P); }
    id[o(x, y, z)] = v.length / 10;
    v.push(P[0] * ct + P[2] * sn, P[1], P[2] * ct - P[0] * sn, m[0] * ct + m[2] * sn, m[1], m[2] * ct - m[0] * sn, P[0] + P[2] * 0.6, P[1] + P[2] * 0.3, material, 1);
  }
  const dx = [1, 0, 0], dy = [0, 1, 0];
  for (let z = 1; z < c - 1; z++) for (let y = 1; y < b - 1; y++) for (let x = 1; x < a - 1; x++) for (let w = 0; w < 3; w++) {
    const e = [0, 0, 0]; e[w] = 1;
    const f = g[o(x, y, z)], h = g[o(x + e[0], y + e[1], z + e[2])];
    if (f < 0 === h < 0) continue;
    const u = w === 0 ? dy : w === 1 ? [0, 0, 1] : dx, t = w === 0 ? [0, 0, 1] : w === 1 ? dx : dy;
    const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([r, s]) => id[o(x - u[0] * r - t[0] * s, y - u[1] * r - t[1] * s, z - u[2] * r - t[2] * s)]);
    f < 0 ? i.push(q[0], q[1], q[2], q[0], q[2], q[3]) : i.push(q[0], q[2], q[1], q[0], q[3], q[2]);
  }
  return { v: new Float32Array(v), i: new Uint32Array(i) };
}
