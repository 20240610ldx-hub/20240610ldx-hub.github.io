/**
 * The things on the opening's close shot, built in code (nothing to download): a very large crude carrier and its
 * low-detail twin, a tug, a loading platform, the causeway out to it, storage tanks, gas spheres, refinery columns,
 * a chimney, a flare stack and a building. Metres, y up, x forward (the bow), z to starboard. Proportions follow the
 * usual ones of such ships and terminals; no particular ship or berth is portrayed.
 */
type P = [number, number, number];
/** material ids read by the shader */
export const PAINT = 0, METAL = 1, GLASS = 2, LAMP = 3, DECK = 4, HULL = 5;
export interface Model {
  /** position 3, normal 3, colour 3 (linear), material 1 */
  data: Float32Array;
  index: Uint32Array;
  count: number;
  /** where the lamps are, for their glow: position and colour */
  lamps: [P, P][];
}

const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: P, b: P): P => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: P) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: P): P => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const linspace = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
const range = (a: number, b: number, step: number) => {
  const out: number[] = [];
  for (let x = a; x < b - 1e-6; x += step) out.push(x);
  return out;
};

class Mesh {
  v: number[] = [];
  f: number[] = [];
  lamps: [P, P][] = [];
  private vertex(p: P, n: P, c: P, m: number) {
    this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], m);
    return this.v.length / 10 - 1;
  }
  /** a polygon with its own flat normal */
  poly(pts: P[], c: P, m = PAINT) {
    let n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
    if (pts.length === 4 && len(n) < 1e-9) n = cross(sub(pts[2], pts[0]), sub(pts[3], pts[0]));
    n = unit(n);
    const ids = pts.map((p) => this.vertex(p, n, c, m));
    for (let k = 1; k + 1 < ids.length; k++) this.f.push(ids[0], ids[k], ids[k + 1]);
  }
  /** vertices with smooth normals, faces as index lists into them */
  soft(pts: P[], normals: P[], faces: number[][], c: P, m = PAINT) {
    const ids = pts.map((p, i) => this.vertex(p, unit(normals[i]), c, m));
    for (const f of faces) for (let k = 1; k + 1 < f.length; k++) this.f.push(ids[f[0]], ids[f[k]], ids[f[k + 1]]);
  }
  box(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, c: P, m = PAINT, yaw = 0) {
    const x = sx / 2, y = sy / 2, z = sz / 2, co = Math.cos(yaw), si = Math.sin(yaw);
    const p = ([[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]] as P[]).map(
      ([a, b, d]) => [cx + a * co + d * si, cy + b, cz - a * si + d * co] as P,
    );
    for (const f of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]]) this.poly(f.map((i) => p[i]), c, m);
    if (m === LAMP) this.lamps.push([[cx, cy, cz], c]);
  }
  tube(p0: P, p1: P, r0: number, c: P, m = PAINT, sides = 10, r1 = r0, cap = true) {
    const axis = unit(sub(p1, p0));
    const u = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const w = cross(axis, u);
    const ring = Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * Math.PI * 2;
      return add([u[0] * Math.cos(a), u[1] * Math.cos(a), u[2] * Math.cos(a)], w, Math.sin(a));
    });
    const pts = [...ring.map((d) => add(p0, d, r0)), ...ring.map((d) => add(p1, d, r1))];
    this.soft(pts, [...ring, ...ring], ring.map((_, i) => [i, (i + 1) % sides, sides + ((i + 1) % sides), sides + i]), c, m);
    if (!cap) return;
    for (const [centre, r, n, flip] of [[p0, r0, [-axis[0], -axis[1], -axis[2]] as P, true], [p1, r1, axis, false]] as const) {
      if (r <= 0) continue;
      const tip = [...ring.map((d) => add(centre, d, r)), centre];
      this.soft(tip, tip.map(() => n), ring.map((_, i) => (flip ? [(i + 1) % sides, i, sides] : [i, (i + 1) % sides, sides])), c, m);
    }
  }
  /** a guard rail along a line: posts and a top bar */
  rail(pts: P[], height: number, c: P, every = 3, thick = 0.09) {
    for (let s = 0; s + 1 < pts.length; s++) {
      const a = pts[s], d = sub(pts[s + 1], a), L = len(d);
      if (L < 1e-3) continue;
      const n = Math.max(1, Math.floor(L / every));
      for (let k = 0; k < n; k++) {
        const q = add(a, d, k / n);
        this.box(q[0], q[1] + height / 2, q[2], thick, height, thick, c, METAL);
      }
      const mid = add(a, d, 0.5);
      this.box(mid[0], mid[1] + height, mid[2], Math.hypot(d[0], d[2]), thick, thick, c, METAL, Math.atan2(-d[2], d[0]));
    }
  }
  done(): Model {
    return { data: new Float32Array(this.v), index: new Uint32Array(this.f), count: this.f.length, lamps: this.lamps };
  }
}

// ---------------------------------------------------------------- the ships
const RED: P = [0.36, 0.075, 0.045], BLACK: P = [0.028, 0.03, 0.038], DECK_C: P = [0.2, 0.072, 0.055];
const WHITE: P = [0.74, 0.74, 0.72], GREY: P = [0.34, 0.36, 0.37], DARK: P = [0.07, 0.07, 0.08];
const ORANGE: P = [0.78, 0.26, 0.04], YELLOW: P = [0.72, 0.5, 0.06], PIPE: P = [0.46, 0.47, 0.46], GREEN: P = [0.07, 0.24, 0.17];
const WARM: P = [1.0, 0.82, 0.52];

// in ballast, arriving to load: about 21 m from water to deck, the red bottom paint well clear of the sea
export const SHIP = { L: 333, B: 30, FREE: 21 };
const { L, B, FREE } = SHIP;
/** half breadth along the hull; the deck flares out a little past the waterline at the bow */
function halfBeam(x: number, deck: boolean) {
  const stern = -L / 2, bow = L / 2 + (deck ? 3 : -2);
  if (x < -128) return B - (deck ? 9 : 14) * Math.min(1, (-128 - x) / (-128 - stern)) ** 2.2;
  if (x > 108) return Math.max(0.6, B * Math.sqrt(Math.max(0, 1 - Math.min(1, (x - 108) / (bow - 108)) ** (deck ? 2.1 : 1.7))));
  return B;
}
function stations(deck: boolean, nBow: number, nMid: number, nSt: number) {
  const stern = -L / 2 + (deck ? 0 : 3), bow = L / 2 + (deck ? 3 : -2);
  return [...linspace(stern, -128, nSt), ...linspace(-128, 108, nMid).slice(1, -1), ...linspace(0, Math.PI / 2, nBow).map((a) => 108 + (bow - 108) * Math.sin(a))];
}
/** the sides band by band (each band one colour), the stern and the deck */
function hull(m: Mesh, ys: number[], cols: P[], n: [number, number, number], deck: boolean) {
  const xsD = stations(true, ...n), xsW = stations(false, ...n);
  const wD = xsD.map((x) => halfBeam(x, true)), wW = xsW.map((x) => halfBeam(x, false));
  const levels = ys.map((y) => {
    const t = Math.min(1, Math.max(0, (y - 1) / (FREE - 1)));
    const xs = xsW.map((x, i) => x + (xsD[i] - x) * t);
    const ws = xsW.map((_, i) => (wW[i] * (1 - t) + wD[i] * t) * (y < 0 ? 0.985 : 1));
    return { xs, ws, y };
  });
  const slope = (xs: number[], ws: number[], i: number) => {
    const a = Math.max(0, i - 1), b = Math.min(xs.length - 1, i + 1);
    return (ws[b] - ws[a]) / (xs[b] - xs[a] || 1);
  };
  for (let k = 0; k + 1 < levels.length; k++) {
    const a = levels[k], b = levels[k + 1];
    for (const side of [1, -1]) {
      const pts: P[] = [], nrm: P[] = [];
      for (const q of [a, b])
        q.xs.forEach((x, i) => {
          pts.push([x, q.y, side * q.ws[i]]);
          nrm.push([-slope(q.xs, q.ws, i), 0.08, side]);
        });
      const c = a.xs.length;
      m.soft(pts, nrm, Array.from({ length: c - 1 }, (_, i) => (side > 0 ? [i, i + 1, c + i + 1, c + i] : [i, c + i, c + i + 1, i + 1])), cols[k], HULL);
    }
    m.poly([[a.xs[0], a.y, -a.ws[0]], [a.xs[0], a.y, a.ws[0]], [b.xs[0], b.y, b.ws[0]], [b.xs[0], b.y, -b.ws[0]]], cols[k]);
    // the stem, shaded with the normals of the two sides it joins, so that no seam runs down the bow
    const e = a.xs.length - 1;
    const side = (q: typeof a, s: number): P => [-slope(q.xs, q.ws, e), 0.08, s];
    m.soft(
      [[a.xs[e], a.y, a.ws[e]], [a.xs[e], a.y, -a.ws[e]], [b.xs[e], b.y, -b.ws[e]], [b.xs[e], b.y, b.ws[e]]],
      [side(a, 1), side(a, -1), side(b, -1), side(b, 1)],
      [[0, 1, 2, 3]],
      cols[k],
      HULL,
    );
  }
  if (!deck) return;
  const { xs, ws, y } = levels[levels.length - 1];
  const across = linspace(-1, 1, 5), c = across.length;
  const pts: P[] = [];
  xs.forEach((x, i) => across.forEach((t) => pts.push([x, y, ws[i] * t])));
  const faces: number[][] = [];
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < c; j++) faces.push([i * c + j, i * c + j + 1, (i + 1) * c + j + 1, (i + 1) * c + j]);
  m.soft(pts, pts.map(() => [0, 1, 0] as P), faces, DECK_C, DECK);
  for (const side of [1, -1]) {
    m.rail(xs.map((x, i) => [x, y, side * (ws[i] - 0.35)] as P), 1.15, [0.66, 0.66, 0.64], 6);
    // a pale line under the deck edge
    const line: P[] = [...xs.map((x, i) => [x, y - 0.55, side * (ws[i] + 0.06)] as P), ...xs.map((x, i) => [x, y - 0.15, side * (ws[i] + 0.06)] as P)];
    const k = xs.length;
    m.soft(line, line.map(() => [0, 0, side] as P), Array.from({ length: k - 1 }, (_, i) => (side > 0 ? [i, i + 1, k + i + 1, k + i] : [i, k + i, k + i + 1, i + 1])), [0.5, 0.5, 0.47]);
  }
}
/** the bulbous bow: an upright oval in section, rounding to a nose a little under the water */
function bulb(m: Mesh) {
  const n = 20, xs = [150, 156, 161, 165, 168.5, 171.5, 174, 175.8, 176.9, 177.4];
  const pts: P[] = [], nrm: P[] = [];
  xs.forEach((x) => {
    const t = Math.max(0, (x - 165) / (177.5 - 165)), k = Math.sqrt(Math.max(0.015, 1 - t * t));
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a);
      pts.push([x, -1.6 + 5.6 * k * d, 3.7 * k * c]);
      // the ellipse's own normal, tipped forward as the section closes
      nrm.push([t > 0 ? (2.4 * t) / (12.5 * k) : 0, d / 5.6, c / 3.7]);
    }
  });
  const faces: number[][] = [];
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j < n; j++) faces.push([i * n + j, (i + 1) * n + j, (i + 1) * n + ((j + 1) % n), i * n + ((j + 1) % n)]);
  faces.push(Array.from({ length: n }, (_, j) => (xs.length - 1) * n + j));
  m.soft(pts, nrm, faces, RED, HULL);
}
/** the white house aft: five storeys with rows of windows, the bridge and its wings, the funnel behind */
function house(m: Mesh, x0: number) {
  let y = FREE;
  [40, 34, 30, 30, 28].forEach((w, i) => {
    const depth = i < 1 ? 17 : 14;
    m.box(x0, y + 1.6, 0, depth, 3.1, w, WHITE);
    m.box(x0, y + 3.2, 0, depth + 1.4, 0.25, w + 1.4, [0.55, 0.55, 0.53]);
    for (const face of [1, -1]) for (const z of range(-w / 2 + 2.2, w / 2 - 1.6, 3.1)) m.box(x0 + face * (depth / 2 + 0.05), y + 1.9, z, 0.12, 1.05, 1.25, DARK, GLASS);
    for (const side of [1, -1]) for (const x of range(-depth / 2 + 2, depth / 2 - 1.4, 3.1)) m.box(x0 + x, y + 1.9, side * (w / 2 + 0.05), 1.25, 1.05, 0.12, DARK, GLASS);
    const a = depth / 2 + 0.6, b = w / 2 + 0.6;
    m.rail([[x0 - a, y + 3.35, -b], [x0 + a, y + 3.35, -b], [x0 + a, y + 3.35, b], [x0 - a, y + 3.35, b]], 1, WHITE, 3.4, 0.07);
    // a warm lamp at each corner of the deck
    for (const side of [1, -1]) m.box(x0 + a - 0.3, y + 3.0, side * (b - 0.3), 0.35, 0.35, 0.35, WARM, LAMP);
    y += 3.25;
  });
  m.box(x0 + 1, y + 0.25, 0, 11, 0.5, 56, WHITE);
  m.box(x0 + 1, y + 2.3, 0, 9, 3.6, 22, WHITE);
  m.box(x0 + 5.55, y + 2.75, 0, 0.2, 1.5, 20.5, DARK, GLASS);
  for (const side of [1, -1]) {
    m.box(x0 + 1, y + 2.75, side * 11.05, 7.5, 1.5, 0.2, DARK, GLASS);
    m.box(x0 + 1, y + 1.1, side * 27.4, 3, 1.6, 1.2, WHITE);
    m.box(x0 + 1, y + 2.1, side * 27.4, 0.5, 0.5, 0.5, side < 0 ? [1, 0.2, 0.15] : [0.15, 1, 0.35], LAMP);
  }
  m.box(x0 + 1, y + 4.4, 0, 10, 0.5, 24, [0.62, 0.62, 0.6]);
  m.tube([x0, y + 4.6, 0], [x0 - 1.5, y + 15, 0], 0.55, WHITE, PAINT, 8, 0.3);
  for (const [h, w] of [[8.5, 7], [11.5, 4.5]]) {
    m.box(x0 - 0.8, y + h, 0, 0.5, 0.35, w, WHITE);
    m.box(x0 - 0.8, y + h + 0.45, 0, 2.6, 0.35, 0.5, DARK, METAL);
  }
  m.box(x0 - 1.5, y + 15.3, 0, 0.6, 0.6, 0.6, [1, 0.95, 0.8], LAMP);
  const fx = x0 - 16;
  m.box(fx, FREE + 7, 0, 11, 14, 15, WHITE);
  m.box(fx - 0.5, FREE + 17.5, 0, 8.5, 7, 10.5, BLACK);
  m.box(fx - 0.5, FREE + 17.6, 0, 8.7, 2.3, 10.7, GREEN);
  for (const z of [-2.5, 0, 2.5]) m.tube([fx - 2, FREE + 21, z], [fx - 2.8, FREE + 24, z], 0.75, DARK, METAL, 8);
  m.box(-161, FREE + 4.2, 0, 10, 0.4, 4.6, GREY, METAL);
  m.tube([-166, FREE + 3.6, 0], [-157.5, FREE + 7, 0], 1.9, ORANGE, PAINT, 10, 1.5);
  for (const side of [1, -1]) {
    m.tube([x0 - 8, FREE + 8.2, side * 21.5], [x0 + 1, FREE + 8.2, side * 21.5], 1.7, ORANGE);
    for (const dx of [-7, 0]) m.tube([x0 + dx, FREE, side * 20], [x0 + dx, FREE + 10.5, side * 22.2], 0.25, WHITE, METAL, 6);
  }
}
export function ship(): Model {
  const m = new Mesh();
  hull(m, [-3, 0, 9.4, 10, 13.5, 17, FREE], [RED, RED, [0.55, 0.55, 0.53], BLACK, BLACK, BLACK], [30, 30, 14], true);
  house(m, -133);
  bulb(m);
  for (let y = 2.5; y < 17; y += 1.6) m.box(halfBeam(164, false) > 0 ? 163.9 + Math.max(0, y - 1) * 0.25 : 164, y, 0, 0.25, 0.5, 1.5, [0.7, 0.7, 0.68]);
  // deck lines running forward on their supports
  for (const [z, r, c] of [[-9, 0.75, PIPE], [-5.2, 0.95, PIPE], [-1.6, 0.95, PIPE], [2, 0.75, [0.38, 0.25, 0.18]], [9.5, 0.45, [0.42, 0.1, 0.06]]] as [number, number, P][])
    m.tube([-108, FREE + 1.7, z], [128, FREE + 1.7, z], r, c, METAL);
  for (const x of range(-104, 128, 11)) {
    m.box(x, FREE + 0.75, -3.6, 0.8, 1.5, 14.5, DARK, METAL);
    m.box(x, FREE + 0.75, 9.5, 0.5, 1.5, 1.6, DARK, METAL);
  }
  for (const x of range(-96, 112, 26))
    for (const side of [1, -1]) {
      m.tube([x, FREE, side * 18], [x, FREE + 1.6, side * 18], 2.1, [0.27, 0.1, 0.075], DECK, 12);
      m.tube([x, FREE + 1.6, side * 18], [x, FREE + 2, side * 18], 2.4, GREY, METAL, 12);
      m.tube([x + 9, FREE, side * 13], [x + 9, FREE + 3, side * 13], 0.3, YELLOW, METAL, 6);
      m.box(x + 9, FREE + 3.2, side * 13, 1.1, 0.5, 1.1, YELLOW, METAL);
      m.box(x - 7, FREE + 0.45, side * 23.5, 3, 0.9, 1.6, GREY, METAL);
    }
  // the catwalk
  m.box(-2, FREE + 4.4, 5.6, 232, 0.3, 2, [0.48, 0.48, 0.45], METAL);
  m.rail([[-118, FREE + 4.55, 4.65], [114, FREE + 4.55, 4.65]], 1.1, YELLOW, 5);
  m.rail([[-118, FREE + 4.55, 6.55], [114, FREE + 4.55, 6.55]], 1.1, YELLOW, 5);
  for (const x of range(-112, 114, 14)) m.box(x, FREE + 2.2, 5.6, 0.45, 4.4, 0.45, GREY, METAL);
  // the manifold amidships and its two hose cranes
  for (const x of [-9, -5.5, -2, 1.5, 5]) {
    m.tube([x, FREE + 2.6, -27.6], [x, FREE + 2.6, 27.6], 0.6, PIPE, METAL);
    for (const side of [1, -1]) m.tube([x, FREE + 2.6, side * 27.6], [x, FREE + 2.6, side * 28.6], 0.95, DARK, METAL);
  }
  for (const side of [1, -1]) {
    m.box(-2, FREE + 0.55, side * 27, 19, 1.1, 3.4, GREY, METAL);
    m.tube([-16, FREE, side * 14], [-16, FREE + 17, side * 14], 1.1, WHITE, METAL, 10, 0.85);
    m.box(-16, FREE + 17.8, side * 14, 3, 2.2, 3, WHITE);
    m.tube([-16, FREE + 17.5, side * 14], [7, FREE + 12.5, side * 20], 0.55, YELLOW, METAL, 8, 0.35);
  }
  // forecastle: break water, winches, foremast, anchors
  m.box(132, FREE + 0.9, 0, 0.5, 1.8, 34, BLACK);
  for (const [x, z] of [[141, -9], [141, 9], [152, -5], [152, 5], [-152, -16], [-152, 16], [-160, -8], [-160, 8]]) {
    m.tube([x, FREE + 1.1, z - 2.4], [x, FREE + 1.1, z + 2.4], 0.9, DARK, METAL);
    m.box(x, FREE + 0.55, z + 3, 2.2, 1.1, 1, GREY, METAL);
  }
  m.tube([146, FREE, 0], [146, FREE + 15, 0], 0.5, WHITE, METAL, 8, 0.25);
  m.box(146, FREE + 11, 0, 0.4, 0.4, 6, WHITE, METAL);
  m.box(146, FREE + 15.4, 0, 0.5, 0.5, 0.5, [1, 0.95, 0.8], LAMP);
  // a stockless anchor hauled home in its hawse on each bow: ring, shank, crown, two flukes
  for (const side of [1, -1]) {
    const iron: P = [0.15, 0.13, 0.12], rusty: P = [0.2, 0.12, 0.08];
    const at = (x: number, y: number, out: number): P => {
      const t = Math.min(1, Math.max(0, (y - 1) / (FREE - 1)));
      return [x, y, side * (halfBeam(x, false) * (1 - t) + halfBeam(x, true) * t + out)];
    };
    const x = 153, top = FREE - 4.4, low = FREE - 10.4;
    m.tube(at(x, top, -0.9), at(x, top, 0.12), 1.4, DARK, METAL, 14);
    m.tube(at(x, top + 0.3, 0.3), at(x, low, 0.45), 0.34, iron, METAL, 8, 0.5);
    m.tube(at(x - 1.5, low, 0.45), at(x + 1.5, low, 0.45), 0.6, iron, METAL, 8);
    for (const d of [-1, 1]) {
      const p: P[] = [at(x + d * 0.5, low - 0.2, 0.62), at(x + d * 2.1, low + 0.3, 0.62), at(x + d * 2.9, low + 3.8, 0.45)];
      const q = p.map(([px, py, pz]) => [px, py, pz - side * 0.45] as P);
      m.poly(p, rusty, METAL);
      m.poly(q, rusty, METAL);
      for (let k = 0; k < 3; k++) m.poly([p[k], p[(k + 1) % 3], q[(k + 1) % 3], q[k]], rusty, METAL);
    }
  }
  for (const x of range(-118, 124, 22)) for (const side of [1, -1]) for (const dx of [0, 1.6]) m.tube([x + dx, FREE, side * 28.3], [x + dx, FREE + 0.9, side * 28.3], 0.38, DARK, METAL, 7);
  for (const x of range(-100, 124, 34)) {
    m.tube([x, FREE, -12.5], [x, FREE + 8, -12.5], 0.18, GREY, METAL, 5);
    m.box(x, FREE + 8.2, -12.5, 0.9, 0.35, 0.9, [1, 0.9, 0.68], LAMP);
  }
  return m.done();
}
/** the same ship for distances: hull, house, funnel, deck lines */
export function farShip(): Model {
  const m = new Mesh();
  hull(m, [-1, 9.6, FREE], [RED, BLACK], [7, 4, 4], false);
  const xs = stations(true, 7, 4, 4), k = xs.length;
  const pts: P[] = [...xs.map((x) => [x, FREE, halfBeam(x, true)] as P), ...xs.map((x) => [x, FREE, -halfBeam(x, true)] as P)];
  m.soft(pts, pts.map(() => [0, 1, 0] as P), Array.from({ length: k - 1 }, (_, i) => [i, k + i, k + i + 1, i + 1]), DECK_C, DECK);
  m.box(-133, FREE + 9, 0, 14, 18, 32, WHITE);
  m.box(-132, FREE + 19, 0, 9, 3, 54, WHITE);
  m.box(-150, FREE + 13, 0, 8, 16, 10, BLACK);
  for (const z of [-5, 1]) m.box(10, FREE + 1.6, z, 236, 1.2, 1.6, PIPE, METAL);
  m.box(-2, FREE + 3, 0, 14, 1.4, 56, PIPE, METAL);
  m.box(146, FREE + 15.4, 0, 0.8, 0.8, 0.8, [1, 0.95, 0.8], LAMP);
  m.box(-132, FREE + 21, 26, 0.8, 0.8, 0.8, [1, 0.8, 0.5], LAMP);
  return m.done();
}
export function tug(): Model {
  const m = new Mesh();
  const prof: [number, number][] = [[-15, 4.6], [-12, 5.4], [6, 5.4], [11, 3.8], [15, 0.6]];
  const k = prof.length;
  for (const [y0, y1, c] of [[-1.5, 0.6, RED], [0.6, 3, [0.08, 0.09, 0.13]]] as [number, number, P][]) {
    for (const side of [1, -1]) {
      const pts: P[] = [...prof.map(([x, w]) => [x, y0, side * w] as P), ...prof.map(([x, w]) => [x, y1, side * w * 1.04] as P)];
      m.soft(pts, pts.map(() => [0.15, 0.1, side] as P), Array.from({ length: k - 1 }, (_, i) => (side > 0 ? [i, i + 1, k + i + 1, k + i] : [i, k + i, k + i + 1, i + 1])), c);
    }
    m.poly([[-15, y0, -4.6], [-15, y0, 4.6], [-15, y1, 4.8], [-15, y1, -4.8]], c);
  }
  const deck: P[] = [...prof.map(([x, w]) => [x, 3, w * 1.04] as P), ...prof.map(([x, w]) => [x, 3, -w * 1.04] as P)];
  m.soft(deck, deck.map(() => [0, 1, 0] as P), Array.from({ length: k - 1 }, (_, i) => [i, k + i, k + i + 1, i + 1]), [0.2, 0.22, 0.23], DECK);
  for (const [x, w] of prof.slice(0, -1)) for (const side of [1, -1]) m.box(x + 1.5, 2.4, side * (w * 1.04 + 0.3), 1.8, 1.1, 0.7, DARK);
  m.box(2, 4.6, 0, 9, 3.2, 7, WHITE);
  m.box(3, 7.4, 0, 6, 2.4, 5.4, WHITE);
  m.box(6.1, 7.8, 0, 0.12, 1.1, 5, DARK, GLASS);
  for (const side of [1, -1]) {
    m.box(3, 7.8, side * 2.75, 5.4, 1.1, 0.12, DARK, GLASS);
    m.tube([-2.5, 3, side * 2.2], [-3, 10.5, side * 2.2], 0.9, ORANGE, PAINT, 8, 0.7);
    m.box(0, 6.4, side * 3.7, 0.4, 0.4, 0.4, WARM, LAMP);
  }
  m.tube([3, 8.6, 0], [3, 14.5, 0], 0.22, WHITE, METAL, 6);
  m.box(3, 14.7, 0, 0.5, 0.5, 0.5, [1, 0.95, 0.8], LAMP);
  m.rail([[-15, 3, -4.8], [-15, 3, 4.8], [6, 3, 5.6], [11, 3, 3.9], [15, 3, 0.5]], 1, WHITE, 3, 0.08);
  return m.done();
}

// ---------------------------------------------------------------- the terminal
const CONCRETE: P = [0.34, 0.32, 0.28], STEEL: P = [0.24, 0.25, 0.27];
/** the loading platform of a berth: a deck on piles, loading arms, a cabin, lamps, two mooring dolphins; −z faces the ship */
export function platform(): Model {
  const m = new Mesh();
  m.box(0, 6, 0, 70, 2, 30, CONCRETE, DECK);
  for (const x of range(-32, 33, 9)) for (const z of [-12, 0, 12]) m.tube([x, -3, z], [x, 5.2, z], 0.85, STEEL, METAL, 8);
  for (const [z, r] of [[-4, 0.9], [0, 0.9], [4, 0.6]]) m.tube([-35, 8.2, z], [35, 8.2, z], r, PIPE, METAL);
  m.box(-28, 9.6, -9, 10, 5.2, 8, WHITE);
  for (const z of range(-12, -5, 2.6)) m.box(-22.9, 10.2, z, 0.12, 1.4, 1.6, DARK, GLASS);
  for (const x of [-33, 33])
    for (const z of [-14, 14]) {
      m.tube([x, 7, z], [x, 24, z], 0.25, GREY, METAL, 6);
      m.box(x, 24.4, z, 1.3, 0.6, 1.3, [1, 0.86, 0.6], LAMP);
    }
  m.rail([[-35, 7, -15], [35, 7, -15], [35, 7, 15], [-35, 7, 15], [-35, 7, -15]], 1.1, YELLOW, 4.5, 0.1);
  for (const x of [-118, 118]) {
    m.box(x, 4.6, -6, 17, 3.2, 17, CONCRETE, DECK);
    for (const dx of [-5, 5]) for (const dz of [-11, -1]) m.tube([x + dx, -3, dz], [x + dx, 3.2, dz], 1, STEEL, METAL, 8);
    m.tube([x, 6.2, -6], [x, 8.6, -6], 0.8, DARK, METAL, 8);
    m.tube([x, 6.2, -10], [x, 15, -10], 0.22, GREY, METAL, 5);
    m.box(x, 15.3, -10, 1, 0.5, 1, [1, 0.86, 0.6], LAMP);
    for (let k = 1; k < 9; k++) m.box(x - Math.sign(x) * (8.5 + k * 9), 6.3, 2, 9.2, 0.35, 2, STEEL, METAL);
    m.rail([[x - Math.sign(x) * 8.5, 6.5, 1.1], [x - Math.sign(x) * 83, 6.5, 1.1]], 1, YELLOW, 6);
    m.tube([x - Math.sign(x) * 46, -3, 2], [x - Math.sign(x) * 46, 6, 2], 0.7, STEEL, METAL, 8);
  }
  for (const x of range(-30, 31, 12)) m.tube([x, 1, -15.8], [x, 6, -15.8], 1.1, DARK);
  return m.done();
}
/** the loading arms on the platform, reaching over to the ship's manifold */
export function arms(): Model {
  const m = new Mesh();
  [-18, -6, 6, 18].forEach((x, i) => {
    m.tube([x, 7, 10], [x, 19, 10], 0.75, WHITE, METAL);
    m.box(x, 19.6, 10, 2, 1.6, 2, WHITE, METAL);
    m.tube([x, 19.6, 10], [x + 1, 32 + (i % 2), 0], 0.6, WHITE, METAL, 8);
    m.tube([x + 1, 32 + (i % 2), 0], [x + 1.4, FREE + 3, -20], 0.55, WHITE, METAL, 8);
    m.tube([x, 19.6, 10], [x - 0.6, 15, 15], 0.9, DARK, METAL, 8);
  });
  return m.done();
}
/** twenty metres of the causeway: deck, piles, pipes, a lamp; its long side is x */
export function trestle(): Model {
  const m = new Mesh();
  m.box(0, 5.6, 0, 20.1, 0.9, 11, CONCRETE, DECK);
  for (const x of [-5, 5]) for (const z of [-4, 4]) m.tube([x, -3, z], [x, 5.2, z], 0.6, STEEL, METAL, 7);
  for (const [z, r] of [[-2.6, 0.55], [-0.8, 0.55], [1, 0.4]]) m.tube([-10, 6.8, z], [10, 6.8, z], r, PIPE, METAL, 8, r, false);
  m.rail([[-10, 6.05, 5.3], [10, 6.05, 5.3]], 1, YELLOW, 5);
  m.tube([0, 6, -5.2], [0, 13, -5.2], 0.16, GREY, METAL, 5);
  m.box(0, 13.2, -5.2, 0.7, 0.35, 0.7, [1, 0.8, 0.48], LAMP);
  return m.done();
}
/** a storage tank of radius 1 and height 1, scaled where it is placed */
export function tank(): Model {
  const m = new Mesh();
  const sides = 36;
  m.tube([0, 0, 0], [0, 1, 0], 1, [0.7, 0.67, 0.58], PAINT, sides, 1, false);
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2, b = ((i + 1) / sides) * Math.PI * 2;
    m.poly([[Math.cos(a), 1, Math.sin(a)], [0, 1.075, 0], [Math.cos(b), 1, Math.sin(b)]], [0.6, 0.59, 0.54]);
  }
  for (const y of [0.33, 0.66, 0.99]) m.tube([0, y, 0], [0, y + 0.012, 0], 1.012, [0.45, 0.43, 0.39], METAL, sides, 1.012, false);
  for (let k = 0; k < 16; k++) {
    const a = 0.35 + k * 0.085;
    m.box(1.03 * Math.cos(a), 0.05 + k * 0.061, 1.03 * Math.sin(a), 0.085, 0.02, 0.085, GREY, METAL, -a);
  }
  return m.done();
}
export function sphere(): Model {
  const m = new Mesh();
  const ph = linspace(-Math.PI / 2, Math.PI / 2, 11), th = Array.from({ length: 20 }, (_, i) => (i / 20) * Math.PI * 2);
  const pts: P[] = [], nrm: P[] = [];
  for (const p of ph)
    for (const t of th) {
      const v: P = [10 * Math.cos(p) * Math.cos(t), 13 + 10 * Math.sin(p), 10 * Math.cos(p) * Math.sin(t)];
      pts.push(v);
      nrm.push([v[0], v[1] - 13, v[2]]);
    }
  const k = th.length, faces: number[][] = [];
  for (let i = 0; i + 1 < ph.length; i++) for (let j = 0; j < k; j++) faces.push([i * k + j, (i + 1) * k + j, (i + 1) * k + ((j + 1) % k), i * k + ((j + 1) % k)]);
  m.soft(pts, nrm, faces, [0.74, 0.72, 0.66]);
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * Math.PI * 2;
    m.tube([8.4 * Math.cos(t), 0, 8.4 * Math.sin(t)], [8.4 * Math.cos(t), 12, 8.4 * Math.sin(t)], 0.45, STEEL, METAL, 6);
  }
  return m.done();
}
/** a refinery unit: columns with their platforms, a pipe rack, a furnace */
export function columns(): Model {
  const m = new Mesh();
  for (const [x, z, r, h] of [[0, 0, 2.6, 52], [9, 4, 1.7, 38], [-8, 3, 2.1, 30], [4, -9, 1.3, 44], [-12, -8, 3, 22]]) {
    m.tube([x, 0, z], [x, h, z], r, [0.56, 0.56, 0.54], METAL, 12);
    m.tube([x, h, z], [x, h + r * 0.7, z], r, [0.5, 0.5, 0.48], METAL, 12, 0.2);
    for (const y of range(9, h, 10)) {
      m.tube([x, y, z], [x, y + 0.35, z], r + 1.1, STEEL, METAL, 12);
      m.box(x + r + 0.7, y + 1, z, 0.45, 0.45, 0.45, [1, 0.8, 0.46], LAMP);
    }
    m.tube([x + r * 0.75, 0, z + r * 0.75], [x + r * 0.75, h * 0.9, z + r * 0.75], 0.35, PIPE, METAL, 6);
    m.box(x, h + r * 0.7 + 1, z, 0.6, 0.6, 0.6, [1, 0.25, 0.15], LAMP);
  }
  for (const y of [6, 9.5]) for (const z of [10, 12.5, 15]) m.tube([-24, y, z], [24, y, z], 0.6, PIPE, METAL, 7);
  for (const x of range(-24, 25, 8)) for (const z of [9, 16]) m.box(x, 5, z, 0.5, 10, 0.5, STEEL, METAL);
  m.box(17, 4, -6, 12, 8, 14, [0.36, 0.33, 0.29]);
  m.tube([17, 8, -6], [17, 24, -6], 1.2, STEEL, METAL);
  return m.done();
}
export function chimney(): Model {
  const m = new Mesh();
  for (let k = 0; k < 10; k++) {
    const c: P = k >= 6 && k % 2 === 1 ? [0.55, 0.09, 0.05] : [0.64, 0.61, 0.54];
    m.tube([0, k * 9, 0], [0, (k + 1) * 9, 0], 3.6 - k * 0.14, c, PAINT, 12, 3.6 - (k + 1) * 0.14, k === 0 || k === 9);
  }
  m.box(0, 91, 0, 1.2, 1.2, 1.2, [1, 0.14, 0.08], LAMP);
  return m.done();
}
/** the flare stack: a riser braced by a lattice (the flame itself is drawn by the scene) */
export function flareStack(): Model {
  const m = new Mesh();
  m.tube([0, 0, 0], [0, 86, 0], 1.1, [0.32, 0.3, 0.28], METAL);
  const legs = [Math.PI / 6, (Math.PI * 5) / 6, (Math.PI * 3) / 2].map((a) => [Math.cos(a), Math.sin(a)]);
  const foot = legs.map(([x, z]) => [7.5 * x, 7.5 * z]), top = legs.map(([x, z]) => [2.2 * x, 2.2 * z]);
  for (let i = 0; i < 3; i++) m.tube([foot[i][0], 0, foot[i][1]], [top[i][0], 80, top[i][1]], 0.35, [0.45, 0.12, 0.08], METAL, 6);
  for (let k = 0; k < 8; k++) {
    const t0 = k / 8, t1 = (k + 1) / 8;
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      const a: P = [foot[i][0] + (top[i][0] - foot[i][0]) * t0, t0 * 80, foot[i][1] + (top[i][1] - foot[i][1]) * t0];
      const b: P = [foot[j][0] + (top[j][0] - foot[j][0]) * t1, t1 * 80, foot[j][1] + (top[j][1] - foot[j][1]) * t1];
      m.tube(a, b, 0.14, [0.45, 0.12, 0.08], METAL, 4, 0.14, false);
    }
  }
  m.tube([0, 86, 0], [0, 89, 0], 1.6, DARK, METAL);
  return m.done();
}
/** a unit block (1 × 1 × 1 on the ground) with rows of windows, scaled where it is placed */
export function building(): Model {
  const m = new Mesh();
  m.box(0, 0.5, 0, 1, 1, 1, [0.62, 0.54, 0.4]);
  m.box(0, 1.02, 0, 1.04, 0.05, 1.04, [0.46, 0.4, 0.3]);
  for (const y of [0.3, 0.62])
    for (const side of [1, -1])
      for (const x of [-0.33, -0.11, 0.11, 0.33]) {
        m.box(x, y, side * 0.505, 0.1, 0.14, 0.012, DARK, GLASS);
        m.box(side * 0.505, y, x, 0.012, 0.14, 0.1, DARK, GLASS);
      }
  return m.done();
}
