/**
 * Where every block stands (scripts/heat-explore/field.ts draws it): each group a small hot town on
 * a plain of farmland, warmest at the back, coolest at the edge nearest the reader, so that none
 * hides another; an opened group parted into its own towns, the rest moved aside; and the plan, a
 * bed for every kind of farm in every climate.
 *
 * Towns are packed along the screen, not along the grid: `u` runs to the right, `v` toward the
 * reader. The names under them are measured in pixels and given their room here, so they never meet.
 */
import { CLIMS, ESTIMATES, TYPES, type Group, type Question, cellOf, typeOf } from "../../data/explore/heat";
import { WARM } from "../../lib/heat-scale";
import type { V3 } from "../gl";
import { N } from "./glsl";

/** world units to a kelvin */
export const RISE = 1.5;
export const YAW = 0.62;
export const PITCH = 0.74;
export const heightOf = (i: number) => -ESTIMATES[i].d * RISE;
/** half a block's side: the more patches behind the estimate, the wider */
export const halfOf = (i: number) => 0.21 + 0.255 * Math.sqrt(Math.min(1, (ESTIMATES[i].n - 10) / 330));

export interface Spot {
  /** the group, or the group's part, that is named here */
  id: string;
  at: V3;
  cls: string;
  text?: string;
  small?: string;
  /** pixels the name is wide, where the camera has to leave it room */
  w?: number;
}
export interface Layout {
  /** a cell for each block: column, row */
  cell: Int16Array;
  /** the ground: how much of it there is on each cell, a colour of its own (K; NaN for none), and water */
  there: Float32Array;
  tint: Float32Array;
  water: Float32Array;
  /** places with nothing on them */
  empty: [number, number][];
  spots: Spot[];
  /** what the camera has to hold, and how it looks */
  frame: V3[];
  yaw: number;
  pitch: number;
  /** how high the blocks stand: all the way in the field, pressed nearly flat in the plan */
  rise: number;
  /** which group and which part each block belongs to, by position in the lists */
  group: Int16Array;
  part: Int16Array;
}
export interface Room {
  w: number;
  h: number;
  /** pixels: a tag's width by its words, and its height */
  tag: (g: Group) => [number, number];
}

const S = Math.sin(YAW), C = Math.cos(YAW);
const world = (u: number, v: number): [number, number] => [u * C + v * S, -u * S + v * C];
const screen = (x: number, z: number): [number, number] => [x * C - z * S, x * S + z * C];
const at = (i: number) => i + 0.5 - N / 2;
const radius = (k: number) => Math.max(0.9, Math.sqrt(k / Math.PI));

/** how far a town's highest thing reaches over its own back edge, on the screen */
const over = (g: Group, r: number, posts: boolean) =>
  Math.max(0.6, Math.max(0, ...g.blocks.map((b) => (posts ? -ESTIMATES[b].lo * RISE : heightOf(b)))) * Math.cos(PITCH) - 0.5 * r * Math.sin(PITCH));

interface Place {
  g: Group;
  u: number;
  v: number;
  r: number;
}
/** rows of towns, as large as the room allows */
function pack(groups: Group[], room: Room, posts = false): { places: Place[]; w: number; d: number } {
  const n = groups.length, R = groups.map((g) => radius(g.blocks.length) + 0.4), T = groups.map(room.tag), O = groups.map((g, i) => over(g, R[i], posts));
  const sin = Math.sin(PITCH), GAP = 2;
  let best: { s: number; rows: number[][] } | null = null, most = 0;
  const widthOf = (row: number[], s: number) => row.reduce((a, i) => a + Math.max(2 * R[i] + 0.6, T[i][0] / s), 0) + GAP * (row.length - 1);
  // a town's height on the screen, its tallest blocks and the name in front of it included
  const deep = (row: number[], s: number) => Math.max(...row.map((i) => 2 * R[i] * sin + O[i])) + Math.max(...row.map((i) => T[i][1])) / s + 1.1;
  for (let k = 1; k <= Math.min(4, n); k++) {
    // every way of cutting the list into k rows, in its own order
    const cuts = (from: number, left: number): number[][][] => {
      if (left === 1) return [[Array.from({ length: n - from }, (_, i) => from + i)]];
      const out: number[][][] = [];
      for (let e = from + 1; e <= n - left + 1; e++) for (const rest of cuts(e, left - 1)) out.push([Array.from({ length: e - from }, (_, i) => from + i), ...rest]);
      return out;
    };
    for (const rows of cuts(0, k)) {
      let s = 14;
      for (let t = 0; t < 12; t++) s = Math.min(46, Math.min(room.w / Math.max(...rows.map((r) => widthOf(r, s))), room.h / rows.reduce((a, r) => a + deep(r, s), 0)));
      // a row more has to be worth it, and so has a lopsided one
      const len = rows.map((r) => r.length), score = s * (1 - 0.03 * k - 0.05 * Math.max(0, Math.max(...len) - Math.min(...len) - 1));
      if (score > most) [best, most] = [{ s, rows }, score];
    }
  }
  const { s, rows } = best!;
  const W = Math.max(...rows.map((r) => widthOf(r, s)), (room.w / s) * 0.86), D = rows.reduce((a, r) => a + deep(r, s), 0) / sin;
  const places: Place[] = [];
  let v = -D / 2;
  for (const row of rows) {
    const d = deep(row, s) / sin, front = v + d - (Math.max(...row.map((i) => T[i][1])) / s + 0.5) / sin;
    const spare = Math.min(row.length > 1 ? 5 : 0, (W - widthOf(row, s)) / Math.max(1, row.length));
    let u = -(widthOf(row, s) + spare * (row.length - 1)) / 2;
    for (const i of row) {
      const w = Math.max(2 * R[i] + 0.6, T[i][0] / s);
      places.push({ g: groups[i], u: u + w / 2, v: front - R[i], r: R[i] });
      u += w + GAP + spare;
    }
    v += d;
  }
  return { places, w: Math.max(...rows.map((r) => widthOf(r, s))), d: D };
}

const blank = (): Layout => ({
  cell: new Int16Array(ESTIMATES.length * 2),
  there: new Float32Array(N * N),
  tint: new Float32Array(N * N).fill(NaN),
  water: new Float32Array(N * N),
  empty: [],
  spots: [],
  frame: [],
  yaw: YAW,
  pitch: PITCH,
  rise: 1,
  group: new Int16Array(ESTIMATES.length).fill(-1),
  part: new Int16Array(ESTIMATES.length).fill(-1),
});

/** a town: the nearest cells to its middle, the warmest blocks a little behind it */
function town(L: Layout, blocks: number[], u: number, v: number, taken: Set<number>) {
  const [x, z] = world(u, v), ci = Math.round(x + N / 2 - 0.5), cj = Math.round(z + N / 2 - 0.5), k = Math.max(1, blocks.length), R = Math.ceil(radius(k)) + 3;
  const near: { c: number; i: number; j: number; d: number }[] = [];
  for (let j = cj - R; j <= cj + R; j++)
    for (let i = ci - R; i <= ci + R; i++) {
      const c = j * N + i;
      if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1 || taken.has(c)) continue;
      // a town's edge is not a compass's
      const a = Math.atan2(j - cj, i - ci);
      near.push({ c, i, j, d: Math.hypot(i - ci, j - cj) * (1 + 0.07 * Math.sin(3 * a + ci) + 0.05 * Math.sin(5 * a + cj)) });
    }
  near.sort((a, b) => a.d - b.d);
  const mine = near.slice(0, k), r = radius(k), [px, pz] = world(0, -0.42 * r);
  const from = (q: { i: number; j: number }) => Math.hypot(q.i - ci - px, q.j - cj - pz);
  mine.sort((a, b) => from(a) - from(b));
  mine.forEach((q) => taken.add(q.c));
  blocks.forEach((b, q) => {
    L.cell[b * 2] = mine[q].i;
    L.cell[b * 2 + 1] = mine[q].j;
  });
  if (!blocks.length) L.empty.push([mine[0].i, mine[0].j]);
  return { x: at(ci), z: at(cj), r: r + 0.4 };
}
/** fields round the towns, thinning out into the paper */
function ground(L: Layout, wet: Set<number> | null, reach = 5.5) {
  const near = new Float32Array(N * N).fill(99);
  const put = (i: number, j: number, water: boolean) => {
    const R = 11;
    for (let b = Math.max(0, j - R); b <= Math.min(N - 1, j + R); b++)
      for (let a = Math.max(0, i - R); a <= Math.min(N - 1, i + R); a++) {
        const d = Math.hypot(a - i, b - j), c = b * N + a;
        if (d < near[c]) [near[c], L.water[c]] = [d, water && d < 4.2 ? 1 : 0];
      }
  };
  for (let b = 0; b < ESTIMATES.length; b++) put(L.cell[b * 2], L.cell[b * 2 + 1], !!wet?.has(b));
  L.empty.forEach(([i, j]) => put(i, j, false));
  for (let c = 0; c < N * N; c++) {
    const h = Math.sin((c % N) * 12.9 + Math.floor(c / N) * 78.2) * 43758.5, e = h - Math.floor(h);
    const t = Math.min(1, Math.max(0, (near[c] + e * 1.8 - 1.7) / reach));
    // past the last field the paper goes on for a few cells, or a pit would be seen from below
    L.there[c] = near[c] > 90 ? 0 : Math.max(0.006, 1 - t * t * (3 - 2 * t));
  }
}
const label = (g: Group, id: string, cls: string): Omit<Spot, "at"> => ({ id, cls, text: g.short, small: g.tag });
const hold = (t: { x: number; z: number; r: number }, up: number): V3[] => {
  const [ax, az] = world(t.r, 0), [bx, bz] = world(0, t.r);
  return [[t.x - ax, 0, t.z - az], [t.x + ax, 0, t.z + az], [t.x + bx, 0, t.z + bz], [t.x - bx, 0, t.z - bz], [t.x - bx * 0.4, up, t.z - bz * 0.4]];
};
const tall = (blocks: number[]) => Math.max(0.4, ...blocks.map(heightOf));
const tallest = (blocks: number[]) => Math.max(0.4, ...blocks.map((b) => -ESTIMATES[b].lo * RISE));

export function field(q: Question, room: Room, open: Group | null, part: Group | null, one: number | null): Layout {
  const L = blank(), taken = new Set<number>();
  const all = pack(q.groups, room);
  q.groups.forEach((g, k) => {
    g.blocks.forEach((b) => (L.group[b] = k));
    g.children.forEach((c, j) => c.blocks.forEach((b) => (L.part[b] = j)));
  });
  const wet = q.id === "q1" ? new Set(q.groups.find((g) => g.id === "aqua")!.blocks) : null;
  if (!open) {
    for (const p of all.places) {
      const t = town(L, p.g.blocks, p.u, p.v, taken);
      const [fx, fz] = world(0, t.r + 0.5);
      L.spots.push({ ...label(p.g, p.g.id, "under"), w: room.tag(p.g)[0], at: [t.x + fx, 0, t.z + fz] });
      L.frame.push(...hold(t, tall(p.g.blocks)));
    }
    ground(L, wet);
    return L;
  }
  // the opened group is parted where it stands; the others make room for it
  const me = all.places.find((p) => p.g === open)!, inner = pack(open.children.length ? open.children : [open], room, true);
  const frames = new Map<Group, V3[]>();
  for (const p of inner.places) {
    const t = town(L, p.g.blocks, me.u + p.u, me.v + p.v, taken);
    const [fx, fz] = world(0, t.r + 0.5);
    L.spots.push({ ...label(p.g, p.g === open ? open.id : `${open.id}-${p.g.id}`, "under"), w: part ? undefined : room.tag(p.g)[0], at: [t.x + fx, 0, t.z + fz] });
    frames.set(p.g, hold(t, tallest(p.g.blocks)));
  }
  for (const p of all.places) {
    if (p === me) continue;
    const du = p.u - me.u, dv = p.v - me.v, n = Math.hypot(du / (inner.w / 2 + p.r + 5), dv / (inner.d / 2 + p.r + 5)) || 0.01;
    const f = n < 1 ? 1 / n : 1, lim = N / 2 - p.r - 4;
    const [x, z] = world(me.u + du * f, me.v + dv * f), m = Math.max(1, Math.abs(x) / lim, Math.abs(z) / lim);
    const [u, v] = screen(x / m, z / m);
    town(L, p.g.blocks, u, v, taken);
  }
  L.frame = part ? (frames.get(part) ?? []) : [...frames.values()].flat();
  if (one != null) {
    const x = at(L.cell[one * 2]), z = at(L.cell[one * 2 + 1]), h = heightOf(one);
    L.frame = [...hold({ x, z, r: 3.2 }, Math.max(1, -ESTIMATES[one].lo * RISE)), [x, Math.min(0, h), z]];
  } else if (part) {
    const t = L.frame, m = t[0].map((_, k) => (t[0][k] + t[1][k]) / 2), r = Math.max(4.2, Math.hypot(t[1][0] - t[0][0], t[1][2] - t[0][2]) / 2);
    L.frame = hold({ x: m[0], z: m[2], r }, tallest(part.blocks));
  }
  ground(L, wet);
  return L;
}

/** the field from straight above: a bed for each kind of farm in each climate, on its pooled colour */
export function plan(tall_: boolean, names: { types: string[]; clims: string[]; codes: string[]; pooled: string; tight: boolean }, value: (v: number | null) => string): Layout {
  const L = blank();
  L.yaw = 0;
  L.pitch = Math.PI / 2;
  L.rise = 0.3;
  // a bed is so many cells wide and deep, with a strip at its head for the number
  const [bw, bd, head] = tall_ ? [6, 7, 2] : [8, 5, 2];
  const [pw, pd] = tall_ ? [bw + 1, bd + head + 3] : [bw + 1, bd + head + 1];
  const [cols, rows] = tall_ ? [CLIMS.length + 1, TYPES.length] : [TYPES.length, CLIMS.length + 1];
  const W = cols * pw - 1, D = tall_ ? rows * pd : (rows - 1) * pd + 4;
  const i0 = Math.round((N - W) / 2), j0 = Math.round((N - D) / 2);
  for (let t = 0; t < TYPES.length; t++)
    for (let c = 0; c <= CLIMS.length; c++) {
      const [a, b] = tall_ ? [c, t] : [t, c], i = i0 + a * pw, j = j0 + b * pd, whole = c === CLIMS.length;
      const cell = whole ? null : cellOf(t, c), v = whole ? typeOf(t).built[0] : cell!.coef;
      const deep = whole ? (tall_ ? bd + head : 4) : bd + head;
      for (let y = 0; y < deep; y++)
        for (let x = 0; x < bw; x++) {
          const k = (j + y) * N + i + x;
          L.there[k] = v == null ? 0.35 : 1;
          L.tint[k] = v == null ? NaN : -v * WARM;
        }
      const id = whole ? `~${TYPES[t].id}` : `${TYPES[t].id}-${CLIMS[c].id}`, ci = whole && typeOf(t).built;
      L.spots.push({ id, cls: `${whole ? "whole" : "bed"}${v != null && -v * WARM > 5.2 ? " hot" : ""}`, text: value(v), small: ci && !names.tight ? `${value(ci[1])}, ${value(ci[2])}` : undefined, at: [i - N / 2, 0, j - N / 2] });
      if (whole) continue;
      const list = ESTIMATES.flatMap((e, q) => (e.type === t && e.clim === c ? [q] : []));
      list.forEach((q, k) => {
        L.cell[q * 2] = i + (k % bw);
        L.cell[q * 2 + 1] = j + head + Math.floor(k / bw);
        L.group[q] = t;
        L.part[q] = c;
      });
    }
  const x0 = i0 - N / 2, z0 = j0 - N / 2;
  if (tall_) {
    [...names.codes, names.pooled].forEach((s, c) => L.spots.push({ id: `c${c}`, cls: "col", text: s, at: [x0 + c * pw + bw / 2, 0, z0 - 2.4] }));
    names.types.forEach((s, t) => L.spots.push({ id: `t${t}`, cls: "lane", text: s, at: [x0, 0, z0 + t * pd] }));
  } else {
    names.types.forEach((s, t) => L.spots.push({ id: `t${t}`, cls: "col", text: s, at: [x0 + t * pw + bw / 2, 0, z0] }));
    [...names.clims, names.pooled].forEach((s, c) => L.spots.push({ id: `c${c}`, cls: "rowname", text: names.tight ? (names.codes[c] ?? s) : s, small: names.tight ? undefined : names.codes[c], at: [x0, 0, z0 + c * pd + (c === CLIMS.length ? 2 : (bd + head) / 2)] }));
  }
  L.frame = [[x0, 0, z0 - (tall_ ? 4 : 0)], [x0 + W, 0, z0 + D]];
  return L;
}
