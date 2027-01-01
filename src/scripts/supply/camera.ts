/**
 * The opening's camera: keys on one long take, from a hull at a berth to the whole peninsula. Everything is drawn
 * relative to the eye, so that a lamp on a ship and a mountain a thousand kilometres off both stay still.
 */
import { camera, type V3 } from "../gl";
import type { LL } from "../../data/forms/supply";

export const SCALE = 100;
const mx = (lon: number) => (lon + 180) / 360;
const my = (lat: number) => (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;
const X0 = mx(48), Z0 = my(25);
/** world units: x east, z south (Web Mercator, scaled) */
export const world = ([lon, lat]: LL): [number, number] => [(mx(lon) - X0) * SCALE, (my(lat) - Z0) * SCALE];
/** and back again */
export const unworld = (x: number, z: number): LL => [(X0 + x / SCALE) * 360 - 180, (Math.atan(Math.sinh((1 - 2 * (Z0 + z / SCALE)) * Math.PI)) * 180) / Math.PI];
/** metres in one world unit at 25° north */
export const METRES = (40075016 * Math.cos((25 * Math.PI) / 180)) / SCALE;

export interface Key {
  at: LL;
  /** height of the point looked at, metres */
  h: number;
  /** distance to it, metres */
  dist: number;
  /** degrees from straight down */
  pitch: number;
  /** compass bearing from the point to the camera, degrees */
  yaw: number;
  /** vertical field of view, degrees */
  fov: number;
  /** where the point lands on screen, as shares of the half-width and half-height */
  off: [number, number];
  /** how soon the point looked at gets here from the key before: 2 is by half-way, and the camera then turns about it */
  lead?: number;
}
export interface View {
  eye: V3;
  /** projection × view for positions given relative to the eye */
  M: Float32Array;
  r: V3;
  u: V3;
  f: V3;
  tan: number;
  aspect: number;
  off: [number, number];
  dist: number;
  alt: number;
  key: Key;
}

const RAD = Math.PI / 180;
export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 at lo, 1 at hi, on a log scale, eased */
export const logStep = (x: number, lo: number, hi: number) => smooth(clamp01(Math.log(x / lo) / Math.log(hi / lo)));

/** a key between two: distance on a log scale; a long pull keeps the near end on screen while it is near */
export function between(a: Key, b: Key, t: number): Key {
  const dist = Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), t));
  const zoom = Math.abs(Math.log(b.dist / a.dist)) > 0.9;
  const w = zoom ? clamp01((dist - a.dist) / (b.dist - a.dist)) : b.lead ? smooth(clamp01(t * b.lead)) : t;
  const turn = ((b.yaw - a.yaw + 540) % 360) - 180;
  return {
    at: [lerp(a.at[0], b.at[0], w), lerp(a.at[1], b.at[1], w)],
    h: lerp(a.h, b.h, w),
    dist,
    pitch: lerp(a.pitch, b.pitch, t),
    yaw: a.yaw + turn * t,
    fov: lerp(a.fov, b.fov, t),
    off: [lerp(a.off[0], b.off[0], t), lerp(a.off[1], b.off[1], t)],
  };
}

/**
 * A move from `a` to `b` that passes through `c` half-way. Each setting follows one smooth curve through the three, so
 * nothing jerks as it passes and nothing overshoots where a value turns back (the camera may draw out past both ends).
 * Across a long pull the point looked at keeps pace with the distance, as in `between`.
 */
export function through(a: Key, c: Key, b: Key, t: number): Key {
  const first = t < 0.5, u = first ? t * 2 : t * 2 - 1;
  const curve = (p0: number, p1: number, p2: number) => {
    const s1 = p1 - p0, s2 = p2 - p1;
    // the tangent at c: flat where the value turns back, else the mean slope, short enough not to overshoot
    const m = s1 * s2 <= 0 ? 0 : Math.sign(s1) * Math.min(Math.abs(s1 + s2) / 2, 3 * Math.min(Math.abs(s1), Math.abs(s2)));
    const [x0, x1, m0, m1] = first ? [p0, p1, s1, m] : [p1, p2, m, s2];
    const u2 = u * u, u3 = u2 * u;
    return x0 * (2 * u3 - 3 * u2 + 1) + m0 * (u3 - 2 * u2 + u) + x1 * (3 * u2 - 2 * u3) + m1 * (u3 - u2);
  };
  const dist = Math.exp(curve(Math.log(a.dist), Math.log(c.dist), Math.log(b.dist)));
  const [p, q] = first ? [a, c] : [c, b];
  const zoom = Math.abs(Math.log(q.dist / p.dist)) > 0.9;
  const w = zoom ? clamp01((dist - p.dist) / (q.dist - p.dist)) : 0;
  const place = (x0: number, x1: number, x2: number) => (zoom ? (first ? lerp(x0, x1, w) : lerp(x1, x2, w)) : curve(x0, x1, x2));
  const yc = a.yaw + (((c.yaw - a.yaw + 540) % 360) - 180);
  const yb = yc + (((b.yaw - c.yaw + 540) % 360) - 180);
  return {
    at: [place(a.at[0], c.at[0], b.at[0]), place(a.at[1], c.at[1], b.at[1])],
    h: place(a.h, c.h, b.h),
    dist,
    pitch: curve(a.pitch, c.pitch, b.pitch),
    yaw: curve(a.yaw, yc, yb),
    fov: curve(a.fov, c.fov, b.fov),
    off: [curve(a.off[0], c.off[0], b.off[0]), curve(a.off[1], c.off[1], b.off[1])],
  };
}

export function view(k: Key, aspect: number): View {
  const [x, z] = world(k.at), p = k.pitch * RAD, b = k.yaw * RAD, d = k.dist / METRES;
  const at: V3 = [x, k.h / METRES, z];
  const rel: V3 = [d * Math.sin(p) * Math.sin(b), d * Math.cos(p), -d * Math.sin(p) * Math.cos(b)];
  const eye: V3 = [at[0] + rel[0], at[1] + rel[1], at[2] + rel[2]];
  const fov = k.fov * RAD, tan = Math.tan(fov / 2);
  const near = Math.max(0.6, k.dist * 0.004) / METRES, far = Math.max(90000, k.dist * 40) / METRES;
  // the eye at the origin: the point looked at is its offset
  const M = camera([0, 0, 0], [-rel[0], -rel[1], -rel[2]], fov, aspect, k.off[0], k.off[1], near, far);
  const f: V3 = [-rel[0] / d, -rel[1] / d, -rel[2] / d];
  const rl = Math.hypot(f[2], f[0]) || 1;
  const r: V3 = [-f[2] / rl, 0, f[0] / rl];
  const u: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  return { eye, M, r, u, f, tan, aspect, off: k.off, dist: k.dist, alt: eye[1] * METRES, key: k };
}
