/**
 * The four models beside the headings of the cooling study's analysis (views/AnalysisView.astro),
 * one to a finding: what is on each, and how it stands at a moment of the scroll. They show the
 * direction of a finding, drawn larger than it is; they are not measurements.
 *
 *   rq1     a field and a leisure farm in the same town. Both are cool themselves; round the field
 *           the streets are cool too, round the farm hardly.
 *   rq2     the same pair on two pieces of ground: in one climate the two cool alike, in the other
 *           the farm falls well behind.
 *   rq3     a town with a hot middle. The farm lies at its edge, where few live, and is then
 *           carried to a bare lot beside the hot blocks.
 *   robust  the comparison made four ways, against fields, against woods, with the ring round
 *           each plot drawn elsewhere, in another town: every one tips the same way.
 */
import type { V3 } from "../gl";
import { Mesh, UP, shade } from "./mesh";
import { Town, off, type Plan, type Rect } from "./town";

export type Id = "rq1" | "rq2" | "rq3" | "robust";
export interface Pose {
  /** how far the model is put up */
  built: number;
  /** each group's place: shift, then a turn about z */
  groups: { by: V3; tip?: number; about?: V3 }[];
  /** per group: plot a's cooling and its reach, plot b's */
  cool: [number, number, number, number][];
}
export interface Model {
  mesh: Mesh;
  /** how far the slab goes down, and how far under that the paper lies */
  foot: number;
  floor: number;
  /** its extent at every moment, for the lights */
  lo: V3;
  hi: V3;
  pose: (p: number) => Pose;
}
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x: number) => ((x = clamp01(x)), x * x * (3 - 2 * x));
const span = (p: number, a: number, b: number) => smooth((p - a) / (b - a));
const FOOT = 0.62;
/** how far a plot's cooling reaches, in cells: the same for both, as in the study's curve; what differs is how strong it is */
const REACH = 6.4, FIELD = 4.1, FARM = 1.5;
/** a town a little warmer in one place than another */
const mild = (t: number, seed = 0) => (i: number, j: number) => t + 0.34 * Math.sin(i * 0.31 + seed) + 0.28 * Math.sin(j * 0.37 - seed * 1.7);

function rq1(): Model {
  const plan: Plan = { w: 38, d: 24, at: [-19, -12], base: mild(4.3), a: [5, 7, 14, 16], b: [24, 7, 33, 16], cols: [4, 14, 19, 23, 33], rows: [6, 16] };
  const m = new Mesh(Town.place(plan), (x, z) => 0.5 * clamp01(0.5 + (x + z * 0.6) / 52), 11), T = new Town(plan, m);
  T.ground(FOOT);
  T.fields(plan.a!);
  T.farm(plan.b!);
  T.block([0, 0, 4, 6], "homes");
  T.block([5, 0, 14, 3], "flats", 1.25);
  T.block([5, 3, 14, 6], "homes");
  T.block([15, 0, 19, 6], "court");
  T.block([20, 0, 23, 6], "flats", 1.2);
  T.block([24, 0, 28, 6], "court");
  T.block([28, 0, 33, 6], "towers", 0.8);
  T.block([34, 0, 38, 6], "flats", 1.2);
  T.block([0, 7, 4, 11], "court");
  T.block([0, 11, 4, 16], "homes");
  T.block([15, 7, 19, 12], "shops");
  T.block([15, 12, 19, 16], "homes");
  T.block([20, 7, 23, 11], "homes");
  T.block([20, 11, 23, 16], "flats", 0.8);
  T.block([34, 7, 38, 12], "homes");
  T.block([34, 12, 38, 16], "court");
  T.block([0, 17, 4, 24], "flats", 0.8);
  T.block([5, 17, 14, 20], "homes");
  T.block([5, 20, 14, 24], "homes");
  T.block([15, 17, 19, 21], "homes");
  T.block([15, 21, 19, 24], "green");
  T.block([20, 17, 23, 24], "homes");
  T.block([24, 17, 33, 20], "homes");
  T.block([24, 20, 29, 24], "works");
  T.block([29, 20, 33, 24], "homes");
  T.block([34, 17, 38, 24], "homes");
  T.streets(16);
  return {
    mesh: m, foot: FOOT, floor: -FOOT, lo: [-19, -FOOT, -12], hi: [19, 5, 12],
    pose: (p) => {
      const c = span(p, 0.44, 1);
      return { built: p / 0.66, groups: [{ by: [0, 0, 0] }], cool: [[FIELD * Math.min(1, c * 2), REACH * c, FARM * Math.min(1, c * 2), REACH * c]] };
    },
  };
}

/** two plots of `n` cells side by side in a strip of town */
const pair = (at: [number, number], t: number, seed: number, w = 34, d = 15): Plan => ({ w, d, at, base: mild(t, seed), a: [5, 4, 12, 11], b: [22, 4, 29, 11], cols: [4, 12, 17, 21, 29], rows: [3, 11] });
function strip(T: Town, high: number, lush: boolean) {
  const o = 0;
  T.block([0, 0, 4, 3], "homes");
  T.block([5, 0, 12, 3], lush ? "homes" : "flats", high);
  T.block([13, 0, 17, 3], "court");
  T.block([18, 0, 21, 3], "homes");
  T.block([22, 0, 29, 3], lush ? "flats" : "homes", high);
  T.block([30, 0, 34, 3], "court");
  T.block([0, 4, 4, 11], "homes");
  T.block([13, 4, 17, 8], lush ? "court" : "homes");
  T.block([13, 8, 17, 11], lush ? "homes" : "flats", high);
  T.block([18, 4, 21, 11], "homes");
  T.block([30, 4, 34, 7 + o], "homes");
  T.block([30, 7, 34, 11], lush ? "green" : "works");
  T.block([0, 12, 4, 15], "homes");
  T.block([5, 12, 12, 15], "homes");
  T.block([13, 12, 17, 15], lush ? "green" : "shops", 0.7);
  T.block([18, 12, 21, 15], "homes");
  T.block([22, 12, 29, 15], "homes");
  T.block([30, 12, 34, 15], "homes");
}
function rq2(): Model {
  const back = pair([-17, -17.5], 4.5, 1), front = pair([-17, 2.5], 4.5, 1);
  const where = (x: number, z: number) => (z < 0 ? Town.place(back) : Town.place(front))(x, z);
  const m = new Mesh(where, (x, z) => 0.5 * clamp01(0.5 + (x + z * 0.6) / 56), 23);
  // one mild and green, with flooded fields; one drier, with grain and poplars
  const A = new Town(back, m), B = new Town(front, m);
  m.group = 0;
  A.ground(FOOT);
  A.fields(back.a!, "rice");
  A.farm(back.b!, "small");
  strip(A, 1, true);
  A.streets(8, 1.8);
  m.group = 1;
  B.ground(FOOT);
  B.fields(front.a!, "wheat");
  B.farm(front.b!, "small");
  strip(B, 0.9, false);
  B.streets(9, 2.6, "tall");
  return {
    mesh: m, foot: FOOT, floor: -FOOT, lo: [-17, -FOOT, -17.5], hi: [17, 3.4, 17.5],
    pose: (p) => {
      const c = span(p, 0.44, 1), k = Math.min(1, c * 2), r = 6 * c;
      return { built: p / 0.66, groups: [{ by: [0, 0, 0] }, { by: [0, 0, 0] }], cool: [[FIELD * k, r, FIELD * 0.9 * k, r], [FIELD * k, r, FIELD * 0.26 * k, r]] };
    },
  };
}

function rq3(): Model {
  const W = 34, D = 32, was: Rect = [24, 23, 32, 30], then: Rect = [15, 14, 23, 21];
  const core = [12, 10];
  const base = (i: number, j: number) => {
    const d = Math.hypot(i - core[0], (j - core[1]) * 1.05);
    return 7.7 - 5.3 * smooth((d - 3) / 15) - 2.2 * smooth((i + j * 0.9 - 42) / 9);
  };
  const FIELDS: V3 = [176, 194, 128], plan: Plan = {
    w: W, d: D, at: [-17, -16], base, a: undefined, b: undefined, cols: [6, 14, 23], rows: [5, 13, 21],
    open: [{ r: then, col: [214, 190, 150] }, { r: was, col: [196, 190, 142] }, { r: [24, 14, 34, 21], col: FIELDS }, { r: [24, 22, 34, 32], col: FIELDS }, { r: [15, 22, 23, 32], col: FIELDS }],
  };
  const gate = Town.place(plan);
  /** the farm rides on a piece of ground of its own: the way from its old lot to its new one */
  const go: V3 = [then[0] - was[0], 0, then[1] - was[1]];
  const piece = (x: number, z: number) => x >= was[0] - 17 && x < was[2] - 17 && z >= was[1] - 16 && z < was[3] - 16;
  let lifted = false;
  const place = (x: number, z: number) => {
    if (lifted && piece(x, z)) return { t: -1.2, a: 99, b: 99 };
    const g = gate(x, z), i = Math.floor(x + 17), j = Math.floor(z + 16), lot = [was, then].some((r) => off(r, i, j) < 0.01);
    return lot ? { t: 2.2, a: 99, b: 99 } : { t: g.t, a: off(was, i, j), b: off(then, i, j) };
  };
  const m = new Mesh(place, (x, z) => 0.5 * clamp01(Math.hypot(x + 4, z + 6) / 30), 31), T = new Town(plan, m);
  T.ground(FOOT);
  T.bare(then);
  T.outline(was);
  T.block([0, 0, 6, 5], "homes");
  T.block([7, 0, 14, 5], "flats", 1.5);
  T.block([15, 0, 19, 5], "court");
  T.block([19, 0, 23, 5], "homes");
  T.block([24, 0, 34, 5], "homes");
  T.block([0, 6, 6, 9], "flats", 1.2);
  T.block([0, 9, 6, 13], "court");
  T.block([7, 6, 14, 13], "towers", 1.5);
  T.block([15, 6, 19, 13], "towers", 1.15);
  T.block([19, 6, 23, 9], "flats", 1.4);
  T.block([19, 9, 23, 13], "court");
  T.block([24, 6, 29, 13], "homes");
  T.block([29, 6, 34, 13], "green");
  T.block([0, 14, 6, 21], "homes");
  T.block([7, 14, 14, 17], "flats", 1.5);
  T.block([7, 17, 14, 21], "court");
  T.block([0, 22, 6, 27], "homes");
  T.block([7, 22, 14, 25], "homes");
  T.block([7, 25, 10, 32], "homes");
  T.block([10, 25, 14, 32], "green");
  T.block([0, 27, 6, 32], "homes");
  for (const [i, j] of [[32.9, 23.4], [33, 25.6], [32.8, 28], [33.1, 30.4], [30.6, 31.1], [27.4, 31.2], [24.6, 31]]) T.tree(i - 17, j - 16, 0.34, i > 33 ? "dark" : "round");
  T.fields([24, 14, 34, 21], "mixed");
  T.fields([15, 22, 23, 32], "wheat");
  T.streets(16);
  lifted = true;
  m.group = 1;
  const own: Plan = { w: 8, d: 7, at: [was[0] - 17, was[1] - 16], base: () => -1.2, a: [0, 0, 8, 7], own: [-1.2, -1.2], cols: [], rows: [] };
  const F = new Town(own, m);
  F.ground(-0.16);
  F.farm([0, 0, 8, 7]);
  return {
    mesh: m, foot: FOOT, floor: -FOOT, lo: [-17, -FOOT, -16], hi: [17, 7.5, 16],
    pose: (p) => {
      const g = span(p, 0.56, 0.86), up = Math.sin(Math.PI * g) * 3.6 + 0.74;
      const at = span(p, 0.32, 0.5) * (1 - span(p, 0.54, 0.68)), then_ = span(p, 0.78, 1), k = 4.2;
      return { built: p / 0.44, groups: [{ by: [0, 0, 0] }, { by: [go[0] * g, up, go[2] * g] }], cool: [[k * Math.min(1, at * 2), REACH * at, k * Math.min(1, then_ * 2), REACH * then_], [0, 1, 0, 1]] };
    },
  };
}

function robust(): Model {
  const w = 16, d = 10, gx = 3, gz = 3.8;
  const at = (k: number): [number, number] => [k % 2 ? gx / 2 : -w - gx / 2, k > 1 ? gz / 2 : -d - gz / 2];
  const plans = [0, 1, 2, 3].map((k): Plan => {
    const a: Rect = [2, 2, 7, 7], b: Rect = [10, 2, 15, 7];
    return { w, d, at: at(k), base: mild(4.5, k), a, b, cols: [8], rows: [7] };
  });
  const which = (x: number, z: number) => (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0), grounds = plans.map((p) => Town.place(p));
  const m = new Mesh((x, z) => grounds[which(x, z)](x, z), (x, z) => 0.5 * clamp01(0.5 + (x + z * 0.6) / 56), 47);
  plans.forEach((p, k) => {
    const T = new Town(p, m);
    m.group = k;
    T.ground(FOOT);
    if (k === 1) T.wood(p.a!);
    else T.fields(p.a!, k === 3 ? "rice" : "wheat");
    T.farm(p.b!, "small");
    // the third counts the streets out to another distance
    if (k === 2) for (const r of [p.a!, p.b!]) T.outline([r[0] - 0.9, r[1] - 0.9, r[2] + 0.9, r[3] + 0.9], [84, 80, 72]);
    const up = k === 3;
    if (up) {
      T.block([0, 0, 8, 2], "flats", 1.5);
      T.block([9, 0, 12, 2], "towers", 0.8);
      T.block([12, 0, 16, 2], "flats", 1.2);
      T.block([0, 2, 2, 7], "flats", 1);
      T.block([0, 8, 8, 10], "shops");
      T.block([9, 8, 16, 10], "homes");
    } else {
      T.block([0, 0, 4, 2], "homes");
      T.block([4, 0, 8, 2], "homes");
      T.block([9, 0, 12, 2], "homes");
      T.block([12, 0, 16, 2], "homes");
      T.block([0, 2, 2, 7], "homes");
      T.block([0, 8, 8, 10], "homes");
      T.block([9, 8, 16, 10], "homes");
    }
    T.streets(2, 1.9);
  });
  // each on a wedge of the same board as its plinth
  m.group = 4;
  const board: V3 = [244, 238, 227], H = 1.75;
  plans.forEach((p) => {
    const x = p.at[0] + w / 2, z = p.at[1] + d / 2;
    m.on(x, z, 0, UP.rise, -1);
    wedge(m, d + 0.7, H, board);
    level(m, w, d + 0.9, H + FOOT, board);
  });
  return {
    mesh: m, foot: FOOT, floor: -FOOT - H - 0.16, lo: [-w - gx / 2, -FOOT - H - 0.16, -d - gz / 2], hi: [w + gx / 2, 3, d + gz / 2],
    pose: (p) => {
      const c = span(p, 0.5, 0.9), k = Math.min(1, c * 2), r = 4.6 * c;
      return {
        built: p / 0.6,
        groups: [
          ...plans.map((q, i) => {
            // down on the side that cools more, one after another, each settling once
            const e = clamp01((p - 0.56 - i * 0.05) / 0.29), t = 1 - Math.exp(-5.5 * e) * Math.cos(7.5 * e);
            return { by: [0, 0, 0] as V3, tip: 0.13 * (e >= 1 ? 1 : t), about: [q.at[0] + w / 2, -FOOT, 0] as V3 };
          }),
          { by: [0, 0, 0] as V3 },
        ],
        cool: [...plans.map((): [number, number, number, number] => [FIELD * k, r, FARM * k, r]), [0, 1, 0, 1]],
      };
    },
  };
}
/** the level board each wedge stands on, to see the tipping by */
function level(m: Mesh, w: number, d: number, y: number, col: V3) {
  const [a, b, h, t] = [w / 2, d / 2, -y, -y - 0.16], f: [number, number, number, number] = [1, 1, 1, 1];
  m.quad([[-a, h, b], [a, h, b], [a, h, -b], [-a, h, -b]], col, 0, undefined, f);
  m.quad([[-a, t, b], [a, t, b], [a, h, b], [-a, h, b]], col, 0, undefined, f);
  m.quad([[a, t, b], [a, t, -b], [a, h, -b], [a, h, b]], col, 0, undefined, f);
}
/** a long wedge, edge up, along z; it stands on the paper, not on the measured ground */
function wedge(m: Mesh, len: number, h: number, col: V3) {
  const a = 0.95, z = len / 2, y0 = -FOOT - h, y1 = -FOOT;
  const f: [number, number, number, number] = [1, 1, 1, 1];
  m.quad([[a, y0, z], [a, y0, -z], [0, y1, -z], [0, y1, z]], col, 0, undefined, f);
  m.quad([[-a, y0, -z], [-a, y0, z], [0, y1, z], [0, y1, -z]], col, 0, undefined, f);
  m.quad([[-a, y0, z], [a, y0, z], [0, y1, z], [0, y1, z]], shade(col, 0.98), 0, undefined, f);
  m.quad([[a, y0, -z], [-a, y0, -z], [0, y1, -z], [0, y1, -z]], shade(col, 0.98), 0, undefined, f);
}

export const MODELS: Record<Id, () => Model> = { rq1, rq2, rq3, robust };
