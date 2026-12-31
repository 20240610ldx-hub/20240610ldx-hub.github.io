/** What the sets share: the light of day and of night, camera moves, and the things that recur. */
import { Geo, M, add, hex, mix3, norm, place, rng, scale, sub, type V3 } from "../geo";
import type { Cam, Lamp, Look, Renderer, World } from "../engine";

export interface State {
  night: boolean;
  /** whose evaporation: 0 all to power, 1 split among the dam's purposes, 2 none */
  rule: 0 | 1 | 2;
  /** the trial at the end: PUE and on-site litres for two halls, and the grid's litres per kWh */
  pue: [number, number];
  site: [number, number];
  grid: number;
  load: number;
}
export const initial = (): State => ({ night: false, rule: 1, pue: [1.35, 1.2], site: [0.02, 0.7], grid: 4.52, load: 1 });

export interface Scene {
  id: string;
  /** sets that share a world are one continuous space: the camera flies from one to the next */
  world: string;
  /** how this set gives way to the next (see FINAL_F); 0: the camera simply flies */
  wipe: number;
  /** where on the screen the change is centred: a mark of this or the next world */
  focus?: { mark: string; of: "from" | "to" };
  /** the colour of the change's edge */
  edge?: V3;
  build(r: Renderer): World;
  look(night: boolean): Look;
  cam(p: number, aspect: number, s: State, t: number): Cam;
  tick?(r: Renderer, w: World, p: number, t: number, s: State): void;
}

// ---------------------------------------------------------------- light
export function day(o: Partial<Look> = {}): Look {
  return {
    sun: [-0.76, 0.52, 0.22], sunCol: [3.8, 3.1, 2.35], sky: [0.24, 0.42, 0.82], gnd: [0.26, 0.22, 0.18],
    fog: [0.78, 0.74, 0.70], fogP: [0.0011, 0.018, 0, 1], stars: 0, clouds: 1, dark: 0, box: 0, exposure: 0.95, glow: 0.45, thresh: 1.6, ao: [0.9, 1], vignette: 0.12, rays: 0.35,
    lift: [0.006, 0.010, 0.022], gain: [1.02, 1.0, 0.975], sat: 1.34, contrast: 1.32, ...o,
  };
}
export function night(o: Partial<Look> = {}): Look {
  return {
    sun: [0.45, 0.5, -0.55], sunCol: [0.24, 0.34, 0.62], sky: [0.010, 0.022, 0.060], gnd: [0.010, 0.009, 0.012],
    fog: [0.016, 0.026, 0.055], fogP: [0.0011, 0.018, 0, 0.7], stars: 1, clouds: 0.35, dark: 1, box: 0, exposure: 1.3, glow: 0.95, thresh: 0.9, ao: [0.7, 1], vignette: 0.3, rays: 0.2,
    lift: [0.004, 0.008, 0.020], gain: [0.98, 1.0, 1.04], sat: 1.18, contrast: 1.14, ...o,
  };
}

// ---------------------------------------------------------------- camera
export type Key = [p: number, eye: V3, at: V3, fov: number];
const cr = (a: number, b: number, c: number, d: number, t: number) => {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
};
export function move(keys: Key[], p: number, ease = true): { eye: V3; at: V3; fov: number } {
  let q = Math.min(1, Math.max(0, p));
  if (ease) q = q * q * (3 - 2 * q) * 0.55 + q * 0.45;
  let i = 0;
  while (i < keys.length - 2 && q > keys[i + 1][0]) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)];
  const t = Math.min(1, Math.max(0, (q - k1[0]) / (k2[0] - k1[0] || 1)));
  const v = (j: 1 | 2): V3 => [0, 1, 2].map((c) => cr(k0[j][c], k1[j][c], k2[j][c], k3[j][c], t)) as V3;
  return { eye: v(1), at: v(2), fov: cr(k0[3], k1[3], k2[3], k3[3], t) };
}
/** a camera for a screen: on a tall one the view widens and the subject moves up, clear of the words below; on a wide
    one the subject moves right, clear of the words at the left */
export function frame(m: { eye: V3; at: V3; fov: number }, aspect: number, near: number, far: number, o: { ox?: number; oy?: number; focus?: number; blur?: number; tall?: number } = {}): Cam {
  let fov = (m.fov * Math.PI) / 180;
  const tall = aspect < 0.9;
  if (tall) fov = 2 * Math.atan(Math.tan(fov / 2) * Math.min(o.tall ?? 1.75, 0.98 / Math.max(aspect, 0.42)));
  return {
    eye: m.eye, at: m.at, fov, near, far,
    ox: tall ? 0 : (o.ox ?? 0.2) * Math.min(1, Math.max(0, (aspect - 0.9) / 0.5)),
    oy: tall ? (o.oy ?? 0.3) : 0,
    focus: o.focus ?? Math.hypot(...sub(m.eye, m.at)),
    blur: o.blur ?? 0,
  };
}

// ---------------------------------------------------------------- colours
export const C = {
  ivory: hex("#e6ddcb"), stone: hex("#bfb5a2"), concrete: hex("#aaa396"), dark: hex("#2a2e34"), black: hex("#0d0e11"), steel: hex("#8f969f"), white: hex("#eeece6"),
  copper: hex("#d0834a"), gold: hex("#e0b256"), chip: hex("#262a31"), rubber: hex("#17171a"),
  blue: hex("#2c74c9"), teal: hex("#27918f"), amber: hex("#e89a26"), orange: hex("#d65a26"), red: hex("#b63a2b"), green: hex("#3f7f43"), yellow: hex("#e0b020"),
  earth: hex("#8a7758"), sand: hex("#d3ab78"), pine: hex("#24401f"), water: hex("#0c3b46"), deep: hex("#062430"), roof: hex("#96492f"), snow: hex("#e6ecf2"), rock: hex("#808080"),
};
/** glowing colours (brighter than white, so that they bloom) */
export const E = { cold: [0.08, 0.55, 1.5] as V3, warm: [1.7, 0.42, 0.06] as V3, power: [2.0, 1.1, 0.18] as V3, water: [0.1, 0.8, 1.4] as V3, vapour: [0.93, 0.95, 0.98] as V3, red: [1.8, 0.16, 0.07] as V3, green: [0.15, 1.5, 0.5] as V3, white: [1.3, 1.3, 1.3] as V3 };

// ---------------------------------------------------------------- lines
export function smoothPath(pts: V3[], per = 8): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((c) => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)) as V3);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
export function sag(a: V3, b: V3, drop: number, n = 24): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  });
}
/** a glowing flow along a line */
export function flow(r: Renderer, w: World, pts: V3[], radius: number, col: V3, o: { bright?: number; speed?: number; dash?: number; seg?: number } = {}) {
  const g = new Geo();
  g.tube(pts, radius, o.seg ?? 7, col, M.glow, false);
  return r.batch(w, g, [place([0, 0, 0], 0, 1, [1, 1, 1], [o.bright ?? 1, 0, o.speed ?? 0.6, o.dash ?? 4])], "flow");
}
/** streaks of light running along a line (as particles) */
export function streaks(pts: V3[], col: V3, n: number, size: number, speed: number, seed = 1) {
  const R = rng(seed), out = [];
  const segs = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const k = Math.floor(R() * segs);
    const a = pts[k], c = pts[k + 1];
    const b: V3 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
    out.push({ a, b, c, col, phase: R(), size, speed: speed * (0.7 + 0.6 * R()), kind: 1 as const });
  }
  return out;
}
/** motes hanging in the air of a box */
export function motes(at: V3, box: V3, n: number, size: number, col: V3, seed = 3) {
  const R = rng(seed);
  return Array.from({ length: n }, () => ({
    a: [at[0] + (R() - 0.5) * box[0], at[1] + (R() - 0.5) * box[1], at[2] + (R() - 0.5) * box[2]] as V3,
    b: [0, 0, 0] as V3,
    c: [size * 12, size * 10, size * 12] as V3,
    col,
    phase: R(),
    size: size * (0.5 + R()),
    speed: 0.02 + R() * 0.04,
    kind: 2 as const,
  }));
}
/** vapour from a mouth */
export function plume(list: any[], at: V3, n: number, height: number, size: number, drift: V3, seed: number, speed = 0.06, col: V3 = E.vapour, spread = 1) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const a: V3 = [at[0] + (R() - 0.5) * size * 0.9 * spread, at[1], at[2] + (R() - 0.5) * size * 0.9 * spread];
    list.push({ a, b: [a[0] + drift[0], a[1], a[2] + drift[2]], c: [a[0] + drift[0] * 0.3 + (R() - 0.5) * size, a[1] + height * (0.7 + 0.6 * R()), a[2] + drift[2] * 0.3 + (R() - 0.5) * size], col, phase: i / n + R() * 0.02, size: size * (0.7 + 0.6 * R()), speed: speed * (0.75 + 0.5 * R()), kind: 0 });
  }
}

// ---------------------------------------------------------------- things
export function screw(g: Geo, at: V3, r: number, col: V3 = C.steel) {
  g.cyl(at, [at[0], at[1] + r * 0.25, at[2]], r * 1.45, r * 1.45, 14, col, M.metal);
  g.cyl([at[0], at[1] + r * 0.25, at[2]], [at[0], at[1] + r * 0.9, at[2]], r, r * 0.92, 6, col, M.metal);
  g.cyl([at[0], at[1] + r * 0.9, at[2]], [at[0], at[1] + r * 0.92, at[2]], r * 0.45, r * 0.45, 6, C.black, M.matte);
}
/** a pipe with flanged joints */
export function pipe(g: Geo, pts: V3[], r: number, col: V3, o: { every?: number; mat?: number; seg?: number } = {}) {
  const line = smoothPath(pts, 6);
  g.tube(line, r, o.seg ?? 14, col, o.mat ?? M.paint);
  let run = 0;
  const every = o.every ?? r * 14;
  for (let i = 1; i < line.length; i++) {
    run += Math.hypot(...sub(line[i], line[i - 1]));
    if (run >= every) {
      run = 0;
      const d = norm(sub(line[i], line[i - 1]));
      g.cyl(add(line[i], scale(d, -r * 0.18)), add(line[i], scale(d, r * 0.18)), r * 1.28, r * 1.28, o.seg ?? 14, col, M.metal);
    }
  }
}
export function valve(g: Geo, at: V3, r: number, col: V3 = C.red) {
  g.cyl([at[0], at[1], at[2]], [at[0], at[1] + r * 2.6, at[2]], r * 0.22, r * 0.22, 8, C.steel, M.metal);
  const ring: V3[] = Array.from({ length: 25 }, (_, i) => [at[0] + Math.cos((i / 24) * 6.283) * r * 1.2, at[1] + r * 2.6, at[2] + Math.sin((i / 24) * 6.283) * r * 1.2]);
  g.tube(ring, r * 0.14, 8, col, M.paint, false);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI;
    g.cyl([at[0] - Math.cos(a) * r * 1.15, at[1] + r * 2.6, at[2] - Math.sin(a) * r * 1.15], [at[0] + Math.cos(a) * r * 1.15, at[1] + r * 2.6, at[2] + Math.sin(a) * r * 1.15], r * 0.08, r * 0.08, 6, col, M.paint);
  }
}
export function railing(g: Geo, pts: V3[], h: number, col: V3 = C.yellow, post = 1.5, r = 0.035) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const len = Math.hypot(...sub(b, a)), n = Math.max(1, Math.round(len / post));
    for (let k = 0; k <= n; k++) {
      const p: V3 = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n];
      g.cyl(p, [p[0], p[1] + h, p[2]], r, r, 6, col, M.paint, false);
    }
    for (const y of [h, h * 0.55]) g.cyl([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], r, r, 6, col, M.paint, false);
  }
}
export function person(g: Geo, at: V3, col: V3 = C.dark, h = 1.75, hat?: V3) {
  const k = h / 1.75;
  for (const s of [-1, 1]) g.cyl([at[0] + s * 0.09 * k, at[1], at[2]], [at[0] + s * 0.07 * k, at[1] + 0.86 * k, at[2]], 0.07 * k, 0.085 * k, 8, C.chip);
  g.cyl([at[0], at[1] + 0.84 * k, at[2]], [at[0], at[1] + 1.48 * k, at[2]], 0.16 * k, 0.2 * k, 10, col);
  for (const s of [-1, 1]) g.cyl([at[0] + s * 0.24 * k, at[1] + 1.42 * k, at[2]], [at[0] + s * 0.29 * k, at[1] + 0.86 * k, at[2]], 0.055 * k, 0.045 * k, 6, col);
  g.ball([at[0], at[1] + 1.64 * k, at[2]], 0.115 * k, 10, 8, hex("#c89c80"));
  if (hat) g.ball([at[0], at[1] + 1.71 * k, at[2]], [0.14 * k, 0.09 * k, 0.14 * k], 10, 6, hat, M.paint);
}
export function car(col: V3) {
  const g = new Geo();
  g.box([0, 0.62, 0], [1.85, 0.62, 4.4], col, M.paint, 0.26);
  g.box([0, 1.13, -0.25], [1.68, 0.56, 2.3], col, M.paint, 0.24);
  g.box([0, 1.16, -0.25], [1.72, 0.36, 2.0], hex("#1b2530"), M.window, 0.05);
  for (const x of [-0.86, 0.86])
    for (const z of [-1.45, 1.45]) {
      g.cyl([x - 0.13, 0.34, z], [x + 0.13, 0.34, z], 0.34, 0.34, 16, C.rubber);
      g.cyl([x - 0.14, 0.34, z], [x + 0.14, 0.34, z], 0.18, 0.18, 10, C.steel, M.metal);
    }
  g.box([-0.6, 0.66, 2.21], [0.34, 0.14, 0.02], [1.6, 1.5, 1.2], M.glow);
  g.box([0.6, 0.66, 2.21], [0.34, 0.14, 0.02], [1.6, 1.5, 1.2], M.glow);
  g.box([-0.62, 0.7, -2.21], [0.3, 0.12, 0.02], [1.2, 0.08, 0.04], M.glow);
  g.box([0.62, 0.7, -2.21], [0.3, 0.12, 0.02], [1.2, 0.08, 0.04], M.glow);
  return g;
}
export function house(seed: number) {
  const g = new Geo(), R = rng(seed);
  const w = 6 + R() * 4, d = 8 + R() * 4, h = 3 + R() * 1.6;
  const wall = [hex("#e4d8c0"), hex("#c9b79a"), hex("#a85b45"), hex("#d9dfe2")][Math.floor(R() * 4)];
  g.box([0, h / 2, 0], [w, h, d], wall, M.window);
  const roof = [C.roof, hex("#3d4550"), hex("#6d3b2a")][Math.floor(R() * 3)];
  const rise = w * 0.32, o = 0.45;
  g.face([[-w / 2 - o, h - 0.1, d / 2 + o], [0, h + rise, d / 2 + o], [0, h + rise, -d / 2 - o], [-w / 2 - o, h - 0.1, -d / 2 - o]], roof, M.matte);
  g.face([[0, h + rise, d / 2 + o], [w / 2 + o, h - 0.1, d / 2 + o], [w / 2 + o, h - 0.1, -d / 2 - o], [0, h + rise, -d / 2 - o]], roof, M.matte);
  for (const s of [-1, 1]) {
    const a = g.vert([-w / 2, h, (s * d) / 2], [0, 0, s], wall, M.matte), b = g.vert([w / 2, h, (s * d) / 2], [0, 0, s], wall, M.matte), c = g.vert([0, h + rise, (s * d) / 2], [0, 0, s], wall, M.matte);
    s > 0 ? g.tri(a, b, c) : g.tri(a, c, b);
  }
  g.box([w * 0.22, h + rise * 0.75, d * 0.2], [0.5, 1.2, 0.6], hex("#7a4a3a"), M.matte);
  return g;
}
export function conifer(seed = 1) {
  const g = new Geo(), R = rng(seed);
  g.cyl([0, 0, 0], [0, 0.25, 0], 0.035, 0.028, 6, hex("#4a3526"), M.matte, false);
  const trunkTop = 7;
  for (let i = 0; i < trunkTop; i++) {
    const t = i / trunkTop, y = 0.14 + t * 0.74, r = (0.245 - 0.19 * t) * (0.85 + 0.3 * R());
    const k = 9, pts: V3[] = [];
    for (let j = 0; j < k; j++) {
      const a = (j / k) * 6.283 + R(), rr = r * (0.7 + 0.55 * R());
      pts.push([Math.cos(a) * rr, y + (R() - 0.5) * 0.05, Math.sin(a) * rr]);
    }
    const top: V3 = [(R() - 0.5) * 0.03, y + 0.23, (R() - 0.5) * 0.03];
    const col = mix3(hex("#1f3a1c"), hex("#48662f"), R());
    for (let j = 0; j < k; j++) {
      const a = pts[j], b = pts[(j + 1) % k];
      const n = norm([a[0] + b[0], 0.6 * r * 2, a[2] + b[2]]);
      g.tri(g.vert(a, n, col, M.foliage), g.vert(top, n, col, M.foliage), g.vert(b, n, col, M.foliage));
    }
  }
  return g;
}
export function broadleaf(seed = 2) {
  const g = new Geo(), R = rng(seed);
  g.cyl([0, 0, 0], [0, 0.4, 0], 0.045, 0.03, 6, hex("#4a3526"), M.matte, false);
  for (let i = 0; i < 16; i++) {
    const p: V3 = [(R() - 0.5) * 0.46, 0.46 + R() * 0.42, (R() - 0.5) * 0.46];
    g.ball(p, 0.09 + R() * 0.085, 8, 6, mix3(hex("#3c5a22"), hex("#7e8a34"), R()), M.foliage);
  }
  return g;
}

/** a server rack, 0.6 wide, 1.1 deep, 2.2 tall, facing +z, with its lamps */
export function rack(g: Geo, at: V3, yaw: number, seed: number, lit = true) {
  const R = rng(seed);
  const b = new Geo();
  b.box([0, 1.1, -0.55], [0.6, 2.2, 0.04], C.dark, M.paint, 0.008);
  for (const x of [-0.285, 0.285]) b.box([x, 1.1, -0.02], [0.03, 2.2, 1.08], C.dark, M.paint, 0.01);
  b.box([0, 2.185, -0.02], [0.6, 0.03, 1.08], C.dark, M.paint, 0.01);
  b.box([0, 0.03, -0.02], [0.6, 0.06, 1.08], C.dark, M.paint, 0.01);
  let y = 0.1;
  while (y < 2.1) {
    const h = [1, 1, 2, 2, 4][Math.floor(R() * 5)] * 0.0445;
    if (y + h > 2.14) break;
    b.box([0, y + h / 2, 0.47], [0.52, h - 0.008, 0.06], R() < 0.08 ? C.black : C.chip, M.metal, 0.005);
    for (let s = 0; s < 14; s++) b.box([-0.2 + s * 0.019, y + h / 2, 0.503], [0.009, h * 0.55, 0.006], C.black, M.matte);
    for (const s of [-0.245, 0.245]) b.box([s, y + h / 2, 0.51], [0.012, h * 0.6, 0.02], C.steel, M.metal, 0.003);
    if (lit) {
      const n = 2 + Math.floor(R() * 4);
      for (let i = 0; i < n; i++) b.box([0.1 + i * 0.026, y + h / 2, 0.505], [0.009, 0.007, 0.006], R() < 0.6 ? E.green : R() < 0.6 ? E.cold : E.power, M.glow);
    }
    y += h;
  }
  g.add(b, at, yaw);
}

/** a lattice mast with three cross-arms; returns the places where the wires hang (relative to its foot) */
export function pylon(g: Geo, H = 42): V3[] {
  const k = H / 42, waist = H * 0.64;
  const half = (y: number) => (y <= waist ? 5.2 + (1.55 - 5.2) * (y / waist) : 1.55 + (1.0 - 1.55) * ((y - waist) / (H - waist))) * k;
  const lv = [0, 0.14, 0.27, 0.39, 0.5, 0.58, 0.64, 0.7, 0.76, 0.82, 0.88, 0.94, 1].map((t) => t * H);
  const corner = (y: number): V3[] => [[-half(y), y, -half(y)], [half(y), y, -half(y)], [half(y), y, half(y)], [-half(y), y, half(y)]];
  for (let j = 0; j < lv.length - 1; j++) {
    const a = corner(lv[j]), b = corner(lv[j + 1]);
    for (let i = 0; i < 4; i++) {
      const n = (i + 1) % 4;
      g.cyl(a[i], b[i], 0.2 * k, 0.19 * k, 4, C.steel, M.metal, false);
      g.cyl(a[i], b[n], 0.08 * k, 0.08 * k, 3, C.steel, M.metal, false);
      g.cyl(a[n], b[i], 0.08 * k, 0.08 * k, 3, C.steel, M.metal, false);
      g.cyl(b[i], b[n], 0.09 * k, 0.09 * k, 3, C.steel, M.metal, false);
    }
  }
  for (const s of [-1, 1]) g.cyl([s * half(H), H, 0], [0, H + 3.4 * k, 0], 0.14 * k, 0.09 * k, 4, C.steel, M.metal, false);
  const ends: V3[] = [];
  for (const [t, reach] of [[0.7, 9.8], [0.82, 8.6], [0.94, 7.4]]) {
    const y = t * H;
    for (const s of [-1, 1]) {
      const tip: V3 = [s * reach * k, y, 0];
      for (const z of [-half(y), half(y)]) {
        g.cyl([s * half(y), y, z], tip, 0.12 * k, 0.1 * k, 4, C.steel, M.metal, false);
        g.cyl([s * half(y + 2.2 * k), y + 2.2 * k, z * 0.95], tip, 0.08 * k, 0.07 * k, 3, C.steel, M.metal, false);
      }
      for (let d = 0; d < 7; d++) g.cyl([tip[0], y - (0.3 + d * 0.3) * k, 0], [tip[0], y - (0.46 + d * 0.3) * k, 0], 0.26 * k, 0.26 * k, 8, hex("#3f6d60"), M.paint);
      ends.push([tip[0], y - 2.45 * k, 0]);
    }
  }
  ends.push([0, H + 3.4 * k, 0]);
  return ends;
}
/** wires between masts standing at `spots` (foot, turn about y); returns the lines for what runs along them */
export function wires(g: Geo, spots: [V3, number][], ends: V3[], radius: number, drop: number): V3[][] {
  const lines: V3[][] = [];
  const at = ([p, yaw]: [V3, number], e: V3): V3 => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    return [p[0] + e[0] * c + e[2] * s, p[1] + e[1], p[2] - e[0] * s + e[2] * c];
  };
  for (let i = 0; i < spots.length - 1; i++)
    ends.forEach((e, k) => {
      const pts = sag(at(spots[i], e), at(spots[i + 1], e), k === ends.length - 1 ? drop * 0.6 : drop, 20);
      g.tube(pts, radius, 4, C.dark, M.metal, false);
      if (k < ends.length - 1) lines.push(pts);
    });
  return lines;
}
/** a cheaper broad tree, for woods seen from afar */
export function broadLite(seed = 4) {
  const g = new Geo(), R = rng(seed);
  g.cyl([0, 0, 0], [0, 0.4, 0], 0.045, 0.03, 5, hex("#4a3526"), M.matte, false);
  for (let i = 0; i < 5; i++) g.ball([(R() - 0.5) * 0.34, 0.52 + R() * 0.3, (R() - 0.5) * 0.34], 0.17 + R() * 0.09, 7, 5, mix3(hex("#3c5a22"), hex("#7e8a34"), R()), M.foliage);
  return g;
}

/** a windowless data hall with plant on its roof and louvres down its long sides */
export function hall(g: Geo, at: V3, w: number, h: number, d: number, o: { units?: boolean; louvres?: boolean; col?: V3; band?: V3 } = {}) {
  const col = o.col ?? C.ivory;
  g.box([at[0], at[1] + h / 2, at[2]], [w, h, d], col, M.paint, 0.2);
  g.box([at[0], at[1] + h + 0.3, at[2]], [w + 0.6, 0.6, d + 0.6], C.stone, M.matte, 0.12);
  g.box([at[0], at[1] + 0.5, at[2]], [w + 0.3, 1.0, d + 0.3], C.dark, M.matte, 0.1);
  if (o.band) g.box([at[0], at[1] + h * 0.86, at[2]], [w + 0.08, h * 0.05, d + 0.08], o.band, M.paint);
  const seams = Math.floor(d / 4);
  for (let i = 0; i <= seams; i++) for (const s of [-1, 1]) g.box([at[0] + (s * w) / 2, at[1] + h / 2, at[2] - d / 2 + (i * d) / seams], [0.08, h, 0.12], C.stone, M.matte);
  if (o.louvres !== false) {
    const n = Math.floor(d / 8);
    for (let i = 0; i < n; i++) {
      const z = at[2] - d / 2 + 4 + i * 8;
      for (const s of [-1, 1]) {
        g.box([at[0] + s * (w / 2 + 0.02), at[1] + h * 0.4, z], [0.1, h * 0.46, 4.6], C.black, M.matte);
        for (let k = 0; k < 10; k++) g.box([at[0] + s * (w / 2 + 0.12), at[1] + h * 0.19 + k * h * 0.047, z], [0.16, h * 0.012, 4.7], C.steel, M.metal);
      }
    }
  }
  // the end walls: louvres, doors, a lit strip
  const m = Math.floor(w / 6);
  for (let i = 0; i < m; i++) {
    const x = at[0] - w / 2 + (i + 0.5) * (w / m);
    for (const s of [-1, 1]) {
      g.box([x, at[1] + h * 0.56, at[2] + s * (d / 2 + 0.02)], [3.6, h * 0.34, 0.1], C.black, M.matte);
      for (let k = 0; k < 7; k++) g.box([x, at[1] + h * 0.41 + k * h * 0.05, at[2] + s * (d / 2 + 0.12)], [3.7, h * 0.012, 0.16], C.steel, M.metal);
      if (i % 3 === 1) {
        g.box([x, at[1] + 1.5, at[2] + s * (d / 2 + 0.05)], [2.4, 3.0, 0.12], C.dark, M.paint, 0.05);
        g.box([x, at[1] + 3.25, at[2] + s * (d / 2 + 0.35)], [2.8, 0.12, 0.7], C.steel, M.metal, 0.03);
        g.box([x, at[1] + 3.12, at[2] + s * (d / 2 + 0.5)], [1.4, 0.06, 0.2], [2.2, 1.7, 1.0], M.glow);
      }
    }
  }
  if (o.units !== false) {
    const nx = Math.max(1, Math.floor(w / 9)), nz = Math.max(1, Math.floor(d / 9));
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x = at[0] - w / 2 + (i + 0.5) * (w / nx), z = at[2] - d / 2 + (j + 0.5) * (d / nz), y = at[1] + h + 0.6;
        g.box([x, y + 0.6, z], [5.4, 1.2, 3.6], C.steel, M.metal, 0.15);
        for (const dx of [-1.35, 1.35]) {
          g.cyl([x + dx, y + 1.2, z], [x + dx, y + 1.55, z], 1.15, 1.1, 18, C.stone, M.paint, false);
          g.cyl([x + dx, y + 1.2, z], [x + dx, y + 1.3, z], 1.05, 1.05, 18, C.black, M.matte);
        }
      }
  }
}

export { Geo, M, hex, mix3, norm, place, rng, scale, sub, add, type V3, type Lamp };
