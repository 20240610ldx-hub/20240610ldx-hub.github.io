/**
 * The joinery of the cooling study's small models (scripts/heat-models/): walls, roofs, tunnels of
 * film, trees, rows of a crop, each cut from flat faces and set down on the measured ground.
 *
 * One cell of the ground is one unit. Whatever is made between `on()` and the next `on()` belongs to
 * one thing: it stands where it is put, rises and sinks with the ground there, takes its warmth, and
 * comes up at its own moment.
 */
import { ball as sphere, type V3 } from "../gl";

/** what a face is made of (scripts/heat-models/glsl.ts) */
export const MAT = { plain: 0, wall: 1, tiled: 2, film: 3, leaf: 4, crop: 5, water: 6, ground: 7, road: 8, land: 9 } as const;
type Mat = (typeof MAT)[keyof typeof MAT];
/** how a thing comes up: out of the ground, or from nothing where it stands; the ground's own tiles */
export const UP = { rise: 0, grow: 1, tile: 2 } as const;
/** a place on the ground: degrees against farmland before any cooling, and how far off the two plots are */
export interface Place {
  t: number;
  a: number;
  b: number;
}
/** floats to a corner: place 3, paint 2, foot 2 and moment, warmth 3; then three words of bytes */
export const STRIDE = 14;

export class Mesh {
  private f = new Float32Array(STRIDE * 4096);
  private b = new Int8Array(this.f.buffer);
  private u = new Uint8Array(this.f.buffer);
  private idx: number[] = [];
  n = 0;
  private seed: number;
  // the thing being made
  private x = 0;
  private z = 0;
  private c = 1;
  private s = 0;
  private when = 0;
  private start = 0;
  private how: number = UP.rise;
  private at: Place = { t: 0, a: 99, b: 99 };
  group = 0;

  constructor(private place: (x: number, z: number) => Place, private moment: (x: number, z: number) => number, seed = 5) {
    this.seed = seed;
  }
  rnd = () => ((this.seed = (this.seed * 16807) % 2147483647) / 2147483647);
  /** set to work at a place, turned by quarter turns (or any angle, in them) */
  on(x: number, z: number, turn = 0, how: number = UP.rise, late = 0) {
    [this.x, this.z, this.how] = [x, z, how];
    [this.c, this.s] = [Math.cos((turn * Math.PI) / 2), Math.sin((turn * Math.PI) / 2)];
    this.at = this.place(x, z);
    this.start = this.moment(x, z);
    // the ground first, then what stands on it
    this.when = Math.min(1, this.start + 0.1 + late);
    return this;
  }
  get data() {
    return { v: this.f.subarray(0, this.n * STRIDE), i: new Uint32Array(this.idx) };
  }

  // ---------------------------------------------------------------- corners and faces
  private corner(p: V3, n: V3, col: V3, mat: Mat, u: number, v: number, fixed = 0) {
    if ((this.n + 1) * STRIDE > this.f.length) {
      const more = new Float32Array(this.f.length * 2);
      more.set(this.f);
      this.f = more;
      this.b = new Int8Array(more.buffer);
      this.u = new Uint8Array(more.buffer);
    }
    const o = this.n * STRIDE, { c, s } = this;
    this.f.set([this.x + p[0] * c - p[2] * s, p[1], this.z + p[0] * s + p[2] * c, u, v, this.x, this.z, this.when, this.at.t, this.at.a, this.at.b], o);
    const q = (o + 11) * 4, l = Math.hypot(n[0], n[1], n[2]) || 1;
    this.b.set([((n[0] * c - n[2] * s) / l) * 127, (n[1] / l) * 127, ((n[0] * s + n[2] * c) / l) * 127, 0], q);
    this.u.set([col[0], col[1], col[2], 255], q + 4);
    this.u.set([this.group, this.how, fixed, mat], q + 8);
    return this.n++;
  }
  /** four corners, counter-clockwise from outside; paint runs in units along the first side and up the second */
  quad(p: [V3, V3, V3, V3], col: V3, mat: Mat = MAT.plain, uv?: [number, number][], fixed: number[] = [0, 0, 0, 0]) {
    const e = [0, 1, 2].map((k) => p[1][k] - p[0][k]) as V3, g = [0, 1, 2].map((k) => p[3][k] - p[0][k]) as V3;
    let n: V3 = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]];
    if (Math.hypot(...n) < 1e-9) {
      // the first two corners are one: a triangle
      const a = [0, 1, 2].map((k) => p[2][k] - p[1][k]) as V3, b = [0, 1, 2].map((k) => p[3][k] - p[1][k]) as V3;
      n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    }
    const L = Math.hypot(...e), H = Math.hypot(...g);
    const q = uv ?? [[0, 0], [L, 0], [L, H], [0, H]];
    const a = p.map((x, i) => this.corner(x, n, col, mat, q[i][0], q[i][1], fixed[i]));
    this.idx.push(a[0], a[1], a[2], a[0], a[2], a[3]);
  }

  // ---------------------------------------------------------------- solids
  /** four walls and a flat top; `k` is what the walls are made of */
  box(x: number, z: number, w: number, d: number, y0: number, y1: number, col: V3, k: Mat = MAT.plain, top: V3 | null = col) {
    const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
    // walls are painted from their own foot, so that windows keep to their storeys
    const wall = (p: V3, q: V3) => {
      const L = Math.hypot(q[0] - p[0], q[2] - p[2]);
      this.quad([[p[0], y0, p[2]], [q[0], y0, q[2]], [q[0], y1, q[2]], [p[0], y1, p[2]]], col, k, [[0, y0], [L, y0], [L, y1], [0, y1]]);
    };
    wall([a, 0, e], [b, 0, e]);
    wall([b, 0, e], [b, 0, c]);
    wall([b, 0, c], [a, 0, c]);
    wall([a, 0, c], [a, 0, e]);
    if (top) this.quad([[a, y1, e], [b, y1, e], [b, y1, c], [a, y1, c]], top);
  }
  /** a flat roof lying a little below its parapet */
  flat(x: number, z: number, w: number, d: number, y: number, wall: V3, floor: V3, k: Mat = MAT.wall, y0 = -0.7) {
    const r = 0.07, up = 0.1;
    this.box(x, z, w, d, y0, y + up, wall, k, null);
    const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2], h = y + up;
    const rim = shade(wall, 1.02);
    this.quad([[a, h, e], [b, h, e], [b - r, h, e - r], [a + r, h, e - r]], rim);
    this.quad([[b, h, e], [b, h, c], [b - r, h, c + r], [b - r, h, e - r]], rim);
    this.quad([[b, h, c], [a, h, c], [a + r, h, c + r], [b - r, h, c + r]], rim);
    this.quad([[a, h, c], [a, h, e], [a + r, h, e - r], [a + r, h, c + r]], rim);
    const [A, B, C, E] = [a + r, b - r, c + r, e - r], i = shade(wall, 0.94);
    this.quad([[B, y, E], [A, y, E], [A, h, E], [B, h, E]], i);
    this.quad([[B, y, C], [B, y, E], [B, h, E], [B, h, C]], i);
    this.quad([[A, y, C], [B, y, C], [B, h, C], [A, h, C]], i);
    this.quad([[A, y, E], [A, y, C], [A, h, C], [A, h, E]], i);
    this.quad([[A, y, E], [B, y, E], [B, y, C], [A, y, C]], floor);
  }
  /** a pitched roof with eaves, its ridge along x, on walls that end in gables */
  gable(x: number, z: number, w: number, d: number, y: number, rise: number, wall: V3, roof: V3, k: Mat = MAT.wall, over = 0.09) {
    this.box(x, z, w, d, -0.7, y, wall, k, null);
    const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2], m = z, h = y + rise;
    this.quad([[b, y, e], [b, y, c], [b, h, m], [b, h, m]], wall);
    this.quad([[a, y, c], [a, y, e], [a, h, m], [a, h, m]], wall);
    // the roof has a thickness, seen at its eaves and its verges
    const o = over, drop = (rise * o) / (d / 2), t = 0.055;
    const [x0, x1, z0, z1, ye] = [a - o, b + o, c - o, e + o, y - drop];
    const L = x1 - x0, S = Math.hypot(d / 2 + o, rise + drop);
    this.quad([[x0, ye + t, z1], [x1, ye + t, z1], [x1, h + t, m], [x0, h + t, m]], roof, MAT.tiled, [[0, 0], [L, 0], [L, S], [0, S]]);
    this.quad([[x1, ye + t, z0], [x0, ye + t, z0], [x0, h + t, m], [x1, h + t, m]], roof, MAT.tiled, [[0, 0], [L, 0], [L, S], [0, S]]);
    const edge = shade(roof, 0.86);
    this.quad([[x0, ye, z1], [x1, ye, z1], [x1, ye + t, z1], [x0, ye + t, z1]], edge);
    this.quad([[x1, ye, z0], [x0, ye, z0], [x0, ye + t, z0], [x1, ye + t, z0]], edge);
    for (const [q, s] of [[x1, 1], [x0, -1]]) {
      const f = (p: [V3, V3, V3, V3]) => this.quad(s > 0 ? p : [p[1], p[0], p[3], p[2]], edge);
      f([[q, ye, z1], [q, h, m], [q, h + t, m], [q, ye + t, z1]]);
      f([[q, h, m], [q, ye, z0], [q, ye + t, z0], [q, h + t, m]]);
    }
  }
  /** a tunnel of film, or a barrel roof: half a cylinder along x */
  tunnel(x: number, z: number, len: number, w: number, h: number, col: V3, k: Mat = MAT.film, y = 0) {
    const n = 9, a = x - len / 2, b = x + len / 2, r = w / 2;
    const at = (i: number): [number, number] => [z + Math.cos((Math.PI * i) / n) * r, y + Math.sin((Math.PI * i) / n) ** 0.8 * h];
    for (let i = 0; i < n; i++) {
      const [z0, y0] = at(i), [z1, y1] = at(i + 1);
      this.quad([[a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1]], col, k, [[0, i / n], [len, i / n], [len, (i + 1) / n], [0, (i + 1) / n]]);
      this.quad([[b, y, z], [b, y, z], [b, y0, z0], [b, y1, z1]], shade(col, 0.95));
      this.quad([[a, y, z], [a, y, z], [a, y1, z1], [a, y0, z0]], shade(col, 0.95));
    }
  }
  /** a round thing standing up: a tank, a trunk, a silo */
  post(x: number, z: number, r: number, y0: number, y1: number, col: V3, n = 8, tip = 0) {
    for (let i = 0; i < n; i++) {
      const [p, q] = [(i / n) * 6.2832, ((i + 1) / n) * 6.2832], P = (t: number, y: number): V3 => [x + Math.cos(t) * r, y, z - Math.sin(t) * r];
      this.quad([P(p, y0), P(q, y0), P(q, y1), P(p, y1)], col);
      this.quad([[x, y1 + tip, z], [x, y1 + tip, z], P(p, y1), P(q, y1)], col);
    }
  }
  /** a tree's trunk */
  stem(r: number, h: number, col: V3) {
    const P = [0.3, 2.4, 4.5].map((a) => [Math.cos(a) * r, -Math.sin(a) * r]);
    P.forEach((p, i) => {
      const q = P[(i + 1) % 3];
      this.quad([[p[0], -0.2, p[1]], [q[0], -0.2, q[1]], [q[0], h, q[1]], [p[0], h, p[1]]], col);
    });
  }
  /** a lump of leaves, no two alike */
  lump(x: number, y: number, z: number, r: number, col: V3, tall = 1, cuts = 1) {
    const { p, t } = CLUMP[cuts], k = this.rnd() * 40, base = this.n;
    for (let i = 0; i < p.length; i += 3) {
      const v: V3 = [p[i], p[i + 1], p[i + 2]];
      const w = 0.94 + 0.15 * Math.sin(v[0] * 4.6 + k) * Math.sin(v[1] * 4.1 - k * 1.7) + 0.09 * Math.sin(v[2] * 6 + k * 2.3);
      this.corner([x + v[0] * r * w, y + v[1] * r * w * tall, z + v[2] * r * w], [v[0], v[1] / tall, v[2]], col, MAT.leaf, k, 0);
    }
    for (const i of t) this.idx.push(base + i);
  }
  /** one row of a standing crop, from (x0, z0) along x: a ridge with cut ends */
  row(x0: number, x1: number, z: number, w: number, h: number, col: V3, y = 0) {
    const a = w / 2, t = w * 0.24;
    const uv = (u: number): [number, number][] => [[x0, u], [x1, u], [x1, u + 0.3], [x0, u + 0.3]];
    this.quad([[x0, y, z + a], [x1, y, z + a], [x1, y + h, z + t], [x0, y + h, z + t]], col, MAT.crop, uv(0));
    this.quad([[x1, y, z - a], [x0, y, z - a], [x0, y + h, z - t], [x1, y + h, z - t]], col, MAT.crop, uv(0));
    this.quad([[x0, y + h, z + t], [x1, y + h, z + t], [x1, y + h, z - t], [x0, y + h, z - t]], col, MAT.crop, uv(0.6));
    this.quad([[x1, y, z + a], [x1, y, z - a], [x1, y + h, z - t], [x1, y + h, z + t]], col, MAT.crop);
    this.quad([[x0, y, z - a], [x0, y, z + a], [x0, y + h, z + t], [x0, y + h, z - t]], col, MAT.crop);
  }
  /** a flat piece laid on the ground: a path, a yard, water */
  sheet(x: number, z: number, w: number, d: number, y: number, col: V3, k: Mat = MAT.plain) {
    const [a, b, c, e] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
    this.quad([[a, y, e], [b, y, e], [b, y, c], [a, y, c]], col, k, [[a, e], [b, e], [b, c], [a, c]]);
  }
  /** the ground's own tile: a cut-edged top that rides the heat, on a column that goes down to the slab's foot */
  tile(col: V3, k: Mat, foot: number, sink = 0, along = 0, rim = true) {
    const e = 0.055, a = 0.5, h = -sink, b = 0.5 - e;
    this.how = UP.tile;
    this.when = this.start;
    const uv: [number, number][] = along ? [[-1, 1], [-1, -1], [1, -1], [1, 1]] : [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    this.quad([[-b, h, b], [b, h, b], [b, h, -b], [-b, h, -b]], col, k, uv);
    const ring: [number, number][] = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    for (let i = 0; i < 4; i++) {
      const [p, q] = [ring[i], ring[(i + 1) % 4]], y = h - e * 0.8;
      this.quad([[p[0] * a, y, p[1] * a], [q[0] * a, y, q[1] * a], [q[0] * b, h, q[1] * b], [p[0] * b, h, p[1] * b]], col, k, [[9, 9], [9, 9], [9, 9], [9, 9]]);
      // inside the slab nobody sees the two walls that face away
      if (!rim && i > 1) continue;
      this.quad([[p[0] * a, -foot, p[1] * a], [q[0] * a, -foot, q[1] * a], [q[0] * a, y, q[1] * a], [p[0] * a, y, p[1] * a]], col, k, [[9, 9], [9, 9], [9, 9], [9, 9]], [1, 1, 0, 0]);
    }
  }
}
/** a round thing with shared corners, so that it shades smoothly */
const CLUMP = [0, 1, 2].map((cuts) => {
  const all = sphere(cuts), p: number[] = [], t: number[] = [], seen = new Map<string, number>();
  for (let i = 0; i < all.length; i += 6) {
    const k = [0, 1, 2].map((j) => all[i + j].toFixed(4)).join();
    if (!seen.has(k)) {
      seen.set(k, p.length / 3);
      p.push(all[i], all[i + 1], all[i + 2]);
    }
    t.push(seen.get(k)!);
  }
  return { p, t };
});
/** the same colour, lighter or darker */
export const shade = (c: V3, k: number): V3 => c.map((x) => Math.max(0, Math.min(255, x * k))) as V3;
export const blend = (a: V3, b: V3, k: number): V3 => a.map((x, i) => x + (b[i] - x) * k) as V3;
