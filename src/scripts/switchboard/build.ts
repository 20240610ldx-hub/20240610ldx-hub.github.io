/** The shapes the switchboard is made of, in millimetres. */
import type { V3 } from "../gl";
import { GAP, PX, PY, TALL, WIDE } from "../../data/forms/switchboard-size";
import { FOOT, TILT, TURN } from "./set";

const { PI, sin, cos, hypot, min, max } = Math;
/** p3 n3 uv2 m2 */
export class Mesh {
  v: number[] = [];
  i: number[] = [];
  put(p: V3, n: V3, u: number, w: number, m: number, ao: number) {
    this.v.push(...p, ...n, u, w, m, ao);
    return this.v.length / 10 - 1;
  }
  /** a block with rounded edges; `grain` is the axis its grain runs along */
  block(lo: V3, hi: V3, r: number, m: number, grain = 0, ao = 1) {
    const at = (a: number, b: number) => [a, a + r * 0.3, a + r, b - r, b - r * 0.3, b];
    // where in the board this piece was cut
    const cut = (k: number) => { const v = sin(lo[0] * 12.9898 + lo[1] * 78.233 + hi[0] * 37.719 + hi[1] * 4.581 + k) * 43758.5453; return v - Math.floor(v); }, from = cut(1) * 900, off = cut(2) * 300;
    for (let w = 0; w < 3; w++)
      for (const side of [0, 1]) {
        if (w === 2 && !side) continue; // nobody sees the back
        const u = (w + 1) % 3, v = (w + 2) % 3, U = at(lo[u], hi[u]), V = at(lo[v], hi[v]), base = this.v.length / 10;
        for (const b of V)
          for (const a of U) {
            const p = [0, 0, 0] as V3;
            p[u] = a; p[v] = b; p[w] = side ? hi[w] : lo[w];
            const q = p.map((x, k) => min(hi[k] - r, max(lo[k] + r, x))) as V3, d = p.map((x, k) => x - q[k]) as V3, l = hypot(...d) || 1, n = d.map((x) => x / l) as V3;
            const s = q.map((x, k) => x + n[k] * r) as V3, along = s[grain], across = grain === 1 ? s[0] + s[2] : s[1] + s[2];
            this.put(s, n, along + from, across + off, m, ao);
          }
        for (let b = 0; b < 5; b++) for (let a = 0; a < 5; a++) {
          const k = base + b * 6 + a, t = side ? [k, k + 1, k + 7, k, k + 7, k + 6] : [k, k + 7, k + 1, k, k + 6, k + 7];
          this.i.push(...t);
        }
      }
  }
  /** a profile of [radius, height] turned about an axis */
  ring(o: V3, d: V3, prof: [number, number][], m: number, n: number, ao = 1) {
    const f = hypot(d[1], d[2]), b: V3 = [0, d[2] / f, -d[1] / f], a: V3 = [b[1] * d[2] - b[2] * d[1], b[2] * d[0] - b[0] * d[2], b[0] * d[1] - b[1] * d[0]], base = this.v.length / 10;
    prof.forEach(([r, h], k) => {
      const p = prof[max(0, k - 1)], q = prof[min(prof.length - 1, k + 1)], tr = q[0] - p[0], th = q[1] - p[1], l = hypot(tr, th) || 1;
      for (let j = 0; j <= n; j++) {
        const t = (j / n) * 2 * PI, c = cos(t), s = sin(t), e = a.map((x, i) => x * c + b[i] * s);
        this.put(e.map((x, i) => o[i] + x * r + d[i] * h) as V3, e.map((x, i) => (x * th - d[i] * tr) / l) as V3, t * r * 0.6 + h, h * 1.7 + r, m, ao);
        if (k && j) {
          const i = base + k * (n + 1) + j;
          this.i.push(i, i - 1, i - n - 2, i, i - n - 2, i - n - 1);
        }
      }
    });
  }
  quad(a: V3, b: V3, c: V3, d: V3, n: V3, uv: (p: V3) => [number, number], m: number, ao = 1) {
    const k = [a, b, c, d].map((p) => this.put(p, n, ...uv(p), m, ao));
    this.i.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }
}

/** a profile of [radius, height] turned about the y axis: p3 n3 */
export function lathe(prof: [number, number][], n: number) {
  const v: number[] = [], i: number[] = [];
  prof.forEach(([r, y], k) => {
    const a = prof[max(0, k - 1)], b = prof[min(prof.length - 1, k + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = hypot(tx, ty) || 1;
    for (let j = 0; j <= n; j++) {
      const t = (j / n) * 2 * PI;
      v.push(r * cos(t), y, r * sin(t), (ty / l) * cos(t), -tx / l, (ty / l) * sin(t));
      if (k && j) {
        const e = k * (n + 1) + j;
        i.push(e, e - 1, e - n - 2, e, e - n - 2, e - n - 1);
      }
    }
  });
  return { v: new Float32Array(v), i: new Uint16Array(i) };
}
/** sharp corners in a profile: the point twice */
const SHAPE: [number, number][] = [[2.6, 0], [3.1, 0], [3.3, 5], [3.3, 5.01], [5.5, 5.4], [5.9, 6.6], [5.9, 9.5], [5.6, 10], [5.6, 30], [5.4, 32.6], [4.6, 34], [4.6, 34.1], [4.7, 34.6], [4.7, 36], [4.4, 36.4], [2.72, 36.5], [2.72, 36.6], [2.7, 51.5], [2.62, 51.7], [2.62, 53.1], [2.7, 53.3], [2.6, 57.5], [1.75, 59.2], [1.7, 60.2], [2.3, 61.6], [2.35, 62.8], [1.9, 64.8], [1.0, 65.8], [0, 66]];
export const PLUG = lathe(SHAPE, 22);
/** seen from across the room */
export const PLUG_FAR = lathe([[3.2, 0], [3.3, 5], [5.9, 6.4], [5.6, 30], [4.6, 34.1], [4.6, 36.4], [2.72, 36.6], [2.65, 57.5], [1.75, 59.6], [2.35, 62], [0, 66]], 9);

/** a peg that stops a jack: a short turned dowel with a flat head, its edge taken off */
export const PEG = lathe([[2.9, -6], [2.9, 0.4], [4.7, 0.42], [4.75, 0.5], [4.85, 0.6], [4.85, 4.2], [4.8, 4.35], [4.3, 4.85], [4.2, 4.9], [0, 4.9]], 20);

/** the raised parts of a place: base, jack, lamp. The picture is laid on from the front. */
export function place(n: number) {
  const v: number[] = [], i: number[] = [], ring = (cy: number, prof: [number, number][]) => {
    const base = v.length / 3;
    prof.forEach(([r, z], k) => {
      for (let j = 0; j <= n; j++) {
        const t = (j / n) * 2 * PI;
        v.push(r * cos(t), cy + r * sin(t), z);
        if (k && j) {
          const e = base + k * (n + 1) + j;
          i.push(e, e - 1, e - n - 2, e, e - n - 2, e - n - 1);
        }
      }
    });
  };
  v.push(-PX / 2, -PY / 2, 0, PX / 2, -PY / 2, 0, PX / 2, PY / 2, 0, -PX / 2, PY / 2, 0);
  i.push(0, 1, 2, 0, 2, 3);
  ring(5.05, n > 12 ? [[4.02, 0], [4.02, 0.3], [3.74, 0.53], [3.55, 0.55], [3.5, 0.9], [3.24, 1.36], [2.98, 1.2], [2.87, 0.5], [2.87, 0]] : [[4.02, 0], [3.7, 0.5], [3.24, 1.36], [2.87, 0]]);
  ring(-2.95, n > 12 ? [[3.54, 0], [3.5, 0.4], [3.2, 0.46], [3.05, 0.2], [2.8, 0.55], [2.3, 0.84], [1.5, 1.08], [0, 1.22]] : [[3.54, 0], [3.2, 0.46], [2.2, 0.88], [0, 1.22]]);
  return { v: new Float32Array(v), i: new Uint16Array(i) };
}

export interface Plan {
  tall?: boolean;
  /** a place for each of the 534, panel by panel, and the empty ones; n is who sits there, -1 nobody */
  seats: { x: number; y: number; n: number; left: number; right: number; above: number }[];
  /** the places in the narrow strip where the calls come in */
  calls: { x: number; y: number }[];
  panels: { x0: number; x1: number; y0: number; y1: number }[];
  /** the jack field, the shelf's height, the whole cabinet */
  field: [number, number, number, number];
  shelf: number;
  deep?: number;
  /** what the pictures of shade and lamplight cover: left, bottom, width, height */
  cover?: [number, number, number, number];
  /** where the cords come up through the shelf */
  holes: [number, number][];
  /** the telephone in front: the middle of its dial, right, up, out */
  dial: { c: V3; r: V3; u: V3; n: V3 };
  desk?: Mesh;
  box: [number, number, number, number];
  mesh: Mesh;
}

export function plan(tall: boolean, counts: number[]): Plan {
  const seats: Plan["seats"] = [], panels: Plan["panels"] = [], m = new Mesh(), rails: [number, number, number, number][] = [];
  const G = tall ? 30 : GAP;
  let X: number, Y: number;
  const fill = (cols: number, rows: number, x0: number, y1: number, first: number, n: number) => {
    const at = seats.length;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const k = r * cols + c, who = k < n ? first + k : -1;
      seats.push({ x: x0 + (c + 0.5) * PX, y: y1 - (r + 0.5) * PY, n: who, left: c && who >= 0 ? at + k - 1 : -1, right: c < cols - 1 && k + 1 < n ? at + k + 1 : -1, above: r && who >= 0 ? at + k - cols : -1 });
    }
  };
  let first = 0;
  if (tall) {
    const w = TALL.cols * PX, rows = counts.map((n) => Math.ceil(n / TALL.cols));
    Y = (rows.reduce((a, b) => a + b, 0) * PY + G * (rows.length - 1)) / 2; X = w / 2;
    let y = Y;
    counts.forEach((n, k) => {
      fill(TALL.cols, rows[k], -X, y, first, n);
      const y0 = y - rows[k] * PY;
      panels.push({ x0: -X, x1: X, y0, y1: y });
      if (k < counts.length - 1) rails.push([-X, y0 - G, X, y0]);
      y = y0 - G; first += n;
    });
  } else {
    const w = WIDE.cols.reduce((a, b) => a + b, 0) * PX + G * (WIDE.cols.length - 1);
    X = w / 2; Y = (WIDE.rows * PY) / 2;
    let x = -X;
    counts.forEach((n, k) => {
      const x1 = x + WIDE.cols[k] * PX;
      fill(WIDE.cols[k], WIDE.rows, x, Y, first, n);
      panels.push({ x0: x, x1, y0: -Y, y1: Y });
      if (k < counts.length - 1) rails.push([x1, -Y, x1 + G, Y]);
      x = x1 + G; first += n;
    });
  }
  // the strip the calls come in on, under the first panel
  const low = -Y - 5 - 13, callY = low - PY / 2, cols = Math.round((2 * X) / PX), calls: Plan["calls"] = [], stripX = (-cols * PX) / 2;
  const spots = tall ? [10, 13, 16] : [6, 12, 18];
  for (let c = 0; c < cols; c++) {
    const x = stripX + (c + 0.5) * PX, k = spots.indexOf(c);
    if (k >= 0) calls.push({ x, y: callY });
    else seats.push({ x, y: callY, n: -1, left: -1, right: -1, above: -1 });
  }
  const shelf = low - PY - 14, side = tall ? 26 : 40, top = tall ? 34 : 38, deep = 190;
  const L = -X - 6, R = X + 6, T = Y + 6;
  m.quad([-X - 8, shelf, -0.3], [X + 8, shelf, -0.3], [X + 8, Y + 8, -0.3], [-X - 8, Y + 8, -0.3], [0, 0, 1], (p) => [p[0], p[1]], 2);
  m.block([L - side, shelf - 160, -24], [L, T + top, 17], 3.2, 0, 1);
  m.block([R, shelf - 160, -24], [R + side, T + top, 17], 3.2, 0, 1);
  m.block([L - 1, T, -24], [R + 1, T + top, 13], 3, 0, 0);
  m.block([L - side - 7, T + top - 1, -24], [R + side + 7, T + top + 9, 25], 4, 0, 0);
  m.block([L - side - 3, T + top + 8, -24], [R + side + 3, T + top + 15, 20], 3, 0, 0);
  // a bead round the field, the rail over the strip, the rail under it
  for (const [a, b] of [[L - 0.5, L + 5], [R - 5, R + 0.5]]) m.block([a, shelf, -4], [b, T, 6], 2.2, 0, 1);
  m.block([L, T - 5, -4], [R, T + 0.5, 6], 2.2, 0, 0);
  m.block([L, -Y - 5 - 12.5, -4], [R, -Y - 0.6, 7], 2.6, 0, 0);
  m.block([L, shelf - 2, -4], [R, low - PY - 0.6, 8], 2.6, 0, 0);
  for (const [a, b, c, d] of rails) tall ? m.block([a - 4, b + 0.5, -4], [c + 4, d - 0.5, 7], 2.6, 0, 0) : m.block([a + 0.6, b - 4, -4], [c - 0.6, d + 4, 7], 2.6, 0, 1);
  // the shelf: covered, with a wooden nose, and the front below it
  m.quad([L - side, shelf, deep], [R + side, shelf, deep], [R + side, shelf, 0], [L - side, shelf, 0], [0, 1, 0], (p) => [p[0], p[2]], 3);
  m.block([L - side - 6, shelf - 26, deep - 2], [R + side + 6, shelf + 1.6, deep + 20], 6, 0, 0);
  m.block([L - side, shelf - 700, 60], [R + side, shelf - 24, 90], 2, 0, 0, 0.5);
  const holes: Plan["holes"] = [], many = tall ? 9 : 20, step = (2 * X - 30) / (many - 1);
  for (const z of [62, 112]) for (let k = 0; k < many; k++) holes.push([-X + 15 + k * step, z]);
  for (const [x, z] of holes) m.ring([x, shelf, z], [0, 1, 0], [[9.2, 0], [9, 0.9], [8, 1.5], [6.9, 1.1], [6.6, -6]], 1, 20);
  // a desk in front for the last scene; the telephone on it is in phone.ts
  const desk = new Mesh(), away = (x: number, y: number, z: number): V3 => [x * cos(TURN) + z * sin(TURN), y, z * cos(TURN) - x * sin(TURN)], n = away(0, sin(TILT), cos(TILT)), u = away(0, cos(TILT), -sin(TILT)), c: V3 = [0, 0, 0];
  desk.block([-900, FOOT - 64, -190], [900, FOOT, 420], 7, 0, 0);
  // the steel ring that holds the plate
  desk.ring(c, n, [[45.6, -5], [45.8, 3], [45.3, 5.2], [44.3, 6], [43.2, 5.4], [42.8, 4], [42.7, 0]], 5, 96);
  const box: Plan["box"] = [L - side, shelf - 200, R + side, T + top + 14];
  const F = 6000, z = -24;
  m.quad([-F, -F, z], [F, -F, z], [F, F, z], [-F, F, z], [0, 0, 1], (p) => [p[0], p[1]], 4);
  return { tall, seats, calls, panels, field: [-X, -Y, X, Y], shelf, deep, box, mesh: m, holes, desk, dial: { c, r: away(1, 0, 0), u, n } };
}
