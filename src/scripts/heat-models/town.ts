/**
 * What stands on the cooling study's small models: streets with their houses, blocks of flats and
 * towers, a parcel of fields, a leisure farm. An imagined town at the scale of the measured ground,
 * one tile to a cell; nothing in it is a real place, and the degrees only have to look right beside
 * each other.
 */
import type { V3 } from "../gl";
import { MAT, Mesh, UP, blend, shade, type Place } from "./mesh";

/** cells from (i0, j0) up to, not including, (i1, j1) */
export type Rect = [number, number, number, number];
export interface Plan {
  w: number;
  d: number;
  /** where the slab's near-left corner lies in its group */
  at: [number, number];
  /** degrees of a cell before anything cools it */
  base: (i: number, j: number) => number;
  /** the two plots compared, and their own warmth */
  a?: Rect;
  b?: Rect;
  own?: [number, number];
  /** streets: columns that run away from the reader's left, rows that cross them */
  cols: number[];
  rows: number[];
  /** open ground that is not street or yard, with its colour */
  open?: { r: Rect; col: V3 }[];
  /** cells left out: another piece lies there */
  hole?: Rect;
}
const inside = (r: Rect | undefined, i: number, j: number) => !!r && i >= r[0] && j >= r[1] && i < r[2] && j < r[3];
/** from the middle of a cell to the edge of a plot */
export const off = (r: Rect | undefined, i: number, j: number) => {
  if (!r) return 99;
  const x = Math.max(r[0] - (i + 0.5), i + 0.5 - r[2], 0), z = Math.max(r[1] - (j + 0.5), j + 0.5 - r[3], 0);
  return Math.hypot(x, z);
};
const dust = (i: number, j: number) => {
  const s = Math.sin(i * 41.3 + j * 289.1) * 43758.5453;
  return s - Math.floor(s) - 0.5;
};

// ---------------------------------------------------------------- colours of things: paper, board, clay, slate, leaf
const WALLS: V3[] = [[254, 250, 241], [250, 244, 232], [246, 238, 224], [254, 251, 245], [241, 231, 214]];
const KRAFT: V3 = [226, 200, 166], CLAY: V3 = [212, 142, 110];
/** the town's roofs keep to paper and slate, so that warmth is only ever the ground's; the farm's are of clay */
const TILES: V3[] = [[226, 218, 204], [206, 199, 187], [178, 173, 165], [158, 155, 150], [232, 222, 203]];
const BARN: V3 = [196, 112, 82];
const DECK: V3[] = [[238, 232, 220], [226, 221, 211], [214, 208, 197]];
const LEAF: V3[] = [[122, 156, 92], [104, 142, 84], [138, 166, 96], [92, 130, 82]];
const DARK: V3[] = [[76, 114, 80], [88, 124, 82], [68, 104, 78]];
const TRUNK: V3 = [128, 104, 80], PATH: V3 = [240, 229, 206], SOIL: V3 = [178, 156, 116], GRASS: V3 = [150, 180, 116];
export const POND: V3 = [122, 178, 186];
const FILM: V3 = [246, 250, 247];

export class Town {
  readonly m: Mesh;
  constructor(readonly plan: Plan, m: Mesh) {
    this.m = m;
  }
  /** what the ground is like at a place, in its group */
  static place(p: Plan) {
    return (x: number, z: number): Place => {
      const i = Math.max(0, Math.min(p.w - 1, Math.floor(x - p.at[0]))), j = Math.max(0, Math.min(p.d - 1, Math.floor(z - p.at[1])));
      if (inside(p.a, i, j)) return { t: p.own?.[0] ?? -1.4, a: 99, b: 99 };
      if (inside(p.b, i, j)) return { t: p.own?.[1] ?? -1.4, a: 99, b: 99 };
      return { t: p.base(i, j) + 0.55 * dust(i, j), a: off(p.a, i, j), b: off(p.b, i, j) };
    };
  }
  private x = (i: number) => this.plan.at[0] + i;
  private z = (j: number) => this.plan.at[1] + j;
  private pick = <T,>(l: T[]) => l[Math.floor(this.m.rnd() * l.length) % l.length];

  ground(foot: number) {
    const { plan: p, m } = this;
    for (let j = 0; j < p.d; j++)
      for (let i = 0; i < p.w; i++) {
        if (inside(p.hole, i, j)) continue;
        m.on(this.x(i) + 0.5, this.z(j) + 0.5);
        const col = p.cols.includes(i), row = p.rows.includes(j), open = p.open?.find((o) => inside(o.r, i, j));
        const rim = i === 0 || j === 0 || i === p.w - 1 || j === p.d - 1;
        if (inside(p.a, i, j) || inside(p.b, i, j)) m.tile(shade([172, 190, 128], 0.97 + 0.06 * dust(j, i)), MAT.land, foot, 0, 0, rim);
        else if (open) m.tile(open.col, MAT.land, foot, 0, 0, rim);
        else if (col && row) m.tile([255, 255, 255], MAT.road, foot, 0.05, 0, rim);
        else if (col || row) m.tile([255, 255, 255], MAT.road, foot, 0.05, col ? 1 : 0, rim);
        else m.tile([255, 255, 255], MAT.ground, foot, 0, 0, rim);
      }
  }

  // ---------------------------------------------------------------- green things
  tree(x: number, z: number, r = 0.34, kind: "round" | "tall" | "dark" | "fruit" = "round") {
    const m = this.m, R = m.rnd;
    m.on(x, z, R() * 4, UP.grow, 0.12 + 0.1 * R());
    r *= 0.85 + 0.35 * R();
    const c = shade(kind === "dark" ? this.pick(DARK) : this.pick(LEAF), 0.94 + 0.14 * R());
    m.stem(r * 0.13, r * 0.9, TRUNK);
    if (kind === "tall") {
      m.lump(0, r * 2.1, 0, r * 0.72, c, 2.1);
      return;
    }
    m.lump(0, r * 1.45, 0, r, c, 0.98);
    if (r > 0.3) m.lump(r * 0.52, r * 1.12, r * 0.3, r * 0.62, shade(c, 0.96), 0.95);
    if (kind === "fruit")
      for (let i = 0; i < 5; i++) {
        const a = R() * 6.28, y = 0.2 + 0.7 * R(), q = Math.sqrt(1 - y * y * 0.6);
        m.lump(Math.cos(a) * r * q * 0.95, r * (1.3 + y * 0.6), Math.sin(a) * r * q * 0.95, 0.055, [200, 74, 48], 1, 0);
      }
  }
  hedge(x0: number, z0: number, x1: number, z1: number, h = 0.24) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1)), a = (Math.atan2(z1 - z0, x1 - x0) * 2) / Math.PI;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n;
      this.m.on(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, a, UP.rise, 0.1);
      this.m.row(-L / n / 2 + 0.02, L / n / 2 - 0.02, 0, 0.2, h, shade(DARK[1], 1.06 + 0.1 * this.m.rnd()));
    }
  }
  car(x: number, z: number, turn = 0) {
    const m = this.m, c = this.pick<V3>([[250, 247, 240], [214, 96, 66], [96, 128, 150], [70, 70, 68], [232, 190, 110], [250, 247, 240]]);
    m.on(x, z, turn, UP.grow, 0.25);
    m.box(0, 0, 0.44, 0.21, 0.0, 0.1, c);
    m.box(-0.02, 0, 0.25, 0.18, 0.1, 0.18, [84, 98, 108], MAT.plain, shade(c, 1.02));
  }

  // ---------------------------------------------------------------- houses
  private wall = () => {
    const k = this.m.rnd();
    return k > 0.975 ? CLAY : k > 0.9 ? KRAFT : this.pick(WALLS);
  };
  /** a house of two storeys, some with a wing or a chimney */
  house(x: number, z: number, turn: number, w = 1.05, d = 0.82) {
    const m = this.m, R = m.rnd, wall = this.wall(), roof = shade(this.pick(TILES), 0.96 + 0.1 * R());
    m.on(x, z, turn, UP.rise, 0.05 * R());
    const y = R() < 0.4 ? 0.36 : 0.62;
    m.gable(0, 0, w, d, y, 0.34 + 0.06 * R(), wall, roof);
    if (R() < 0.5) m.box(w * 0.24, -d * 0.18, 0.12, 0.12, y, y + 0.46, shade(wall, 0.93));
    if (R() < 0.45) m.gable(-w * 0.34, d * 0.62, 0.42, 0.46, 0.3, 0.17, wall, shade(roof, 0.97), MAT.wall, 0.05);
  }
  /** the small things on a flat roof */
  private roof(w: number, d: number, y: number) {
    const m = this.m, R = m.rnd;
    m.box((R() - 0.5) * w * 0.5, 0, 0.36, 0.3, y, y + 0.24, WALLS[1]);
    for (let i = 0; i < Math.round(w * 1.1); i++) if (R() < 0.55) m.box((i / (w * 1.1) - 0.45) * w, (R() < 0.5 ? -1 : 1) * d * 0.22, 0.14, 0.12, y, y + 0.09, [206, 204, 198]);
    if (R() < 0.4) m.post(w * 0.36, -d * 0.16, 0.11, y, y + 0.2, [196, 190, 178], 8, 0.05);
  }
  /** a long block of flats, along x */
  flats(x: number, z: number, turn: number, w: number, d: number, storeys: number) {
    const m = this.m, wall = this.wall(), y = storeys * 0.3 + 0.04;
    m.on(x, z, turn, UP.rise, 0.06 * m.rnd());
    m.flat(0, 0, w, d, y, wall, this.pick(DECK));
    // stair towers stand proud of the front
    const n = Math.max(1, Math.round(w / 1.3));
    for (let i = 0; i < n; i++) m.box(((i + 0.5) / n - 0.5) * w, d / 2 + 0.05, 0.26, 0.12, -0.7, y + 0.06, shade(wall, 0.985));
    this.roof(w, d, y);
  }
  /** a shop row with a deep canopy */
  shops(x: number, z: number, turn: number, w: number, d: number) {
    const m = this.m, wall = this.pick(WALLS);
    m.on(x, z, turn, UP.rise);
    m.flat(0, 0, w, d, 0.46, wall, this.pick(DECK));
    const n = Math.round(w / 0.62);
    for (let i = 0; i < n; i++) {
      const c = i % 3 === 0 ? CLAY : i % 3 === 1 ? KRAFT : WALLS[0], X = ((i + 0.5) / n - 0.5) * w, h = w / n / 2 - 0.02;
      m.quad([[X - h, 0.24, d / 2 + 0.24], [X + h, 0.24, d / 2 + 0.24], [X + h, 0.36, d / 2], [X - h, 0.36, d / 2]], c);
    }
    this.roof(w, d, 0.46);
  }
  /** a tower on a podium, stepping back on its way up */
  tower(x: number, z: number, turn: number, w: number, h: number) {
    const m = this.m, R = m.rnd, wall = this.pick(WALLS), floor = this.pick(DECK);
    m.on(x, z, turn, UP.rise, 0.05 * R());
    m.flat(0, 0, w * 1.5, w * 1.42, 0.62, shade(wall, 0.985), floor);
    const cut = h * (0.62 + 0.14 * R());
    m.flat(0, 0, w, w * 0.94, cut, wall, floor);
    m.flat(-w * 0.06, 0, w * 0.76, w * 0.7, h, wall, floor);
    m.box(-w * 0.06, 0, w * 0.34, w * 0.3, h, h + 0.26, shade(wall, 0.98));
    if (R() < 0.4) m.post(-w * 0.06, 0, 0.025, h + 0.26, h + 0.95, [150, 146, 138], 4);
  }
  /** an old block round a court */
  court(r: Rect, storeys: number) {
    const m = this.m, [x0, z0, x1, z1] = [this.x(r[0]) + 0.4, this.z(r[1]) + 0.4, this.x(r[2]) - 0.4, this.z(r[3]) - 0.4], d = 0.86, wall = this.wall(), roof = this.pick(TILES);
    const w = x1 - x0, l = z1 - z0, y = storeys * 0.3 + 0.03, c: [number, number] = [(x0 + x1) / 2, (z0 + z1) / 2];
    for (const [x, z, turn, len, k] of [[c[0], z0 + d / 2, 0, w, 0], [c[0], z1 - d / 2, 0, w, 0.02], [x0 + d / 2, c[1], 1, l - d, -0.1], [x1 - d / 2, c[1], 1, l - d, -0.1]] as const) {
      m.on(x, z, turn, UP.rise);
      m.gable(0, 0, len, d, y + k, 0.34, wall, shade(roof, 0.97 + 0.05 * m.rnd()), MAT.wall, 0.06);
    }
    if (w > 3.4 && l > 3.4) this.tree(c[0], c[1], 0.36);
  }
  /** a workshop under a row of sheds */
  works(x: number, z: number, turn: number, w: number, d: number) {
    const m = this.m, n = Math.max(2, Math.round(w / 0.8)), s = w / n, wall = this.pick(WALLS);
    m.on(x, z, turn, UP.rise);
    m.box(0, 0, w, d, -0.7, 0.5, wall, MAT.plain, null);
    for (let i = 0; i < n; i++) {
      const a = -w / 2 + i * s, b = a + s, h = 0.5, t = 0.84;
      m.quad([[a, h, d / 2], [b, h, d / 2], [b, h, -d / 2], [a, t, -d / 2]].map((p, k) => (k === 0 ? [a, t, d / 2] : k === 3 ? [a, t, -d / 2] : p)) as [V3, V3, V3, V3], [178, 174, 166], MAT.tiled);
      m.quad([[a, h, d / 2], [b, h, d / 2], [a, t, d / 2], [a, t, d / 2]], wall);
      m.quad([[b, h, -d / 2], [a, h, -d / 2], [a, t, -d / 2], [a, t, -d / 2]], wall);
      m.quad([[a, h, -d / 2], [a, h, d / 2], [a, t, d / 2], [a, t, -d / 2]], [188, 206, 212]);
    }
  }

  // ---------------------------------------------------------------- filling a block
  /** a block of the town, in cells, by what kind of place it is */
  block(r: Rect, kind: "homes" | "flats" | "court" | "shops" | "works" | "towers" | "green" | "mixed", high = 1) {
    const m = this.m, R = m.rnd, [x0, z0, x1, z1] = [this.x(r[0]), this.z(r[1]), this.x(r[2]), this.z(r[3])], w = x1 - x0, d = z1 - z0;
    if (w < 1.5 || d < 1.5) return;
    if (kind === "court" && w >= 3 && d >= 3) return this.court(r, 2 + Math.round(2 * R()) * high);
    if (kind === "homes" || (kind === "court" && (w < 3 || d < 3))) {
      const across = w >= d, L = across ? w : d, S = across ? d : w, rows = Math.max(1, Math.round(S / 2.3)), n = Math.max(1, Math.round(L / 1.62));
      for (let k = 0; k < rows; k++)
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) / n) * L, b = ((k + 0.5) / rows) * S, [x, z] = across ? [x0 + a, z0 + b] : [x0 + b, z0 + a];
          if (R() < 0.13) {
            this.tree(x, z, 0.4);
            continue;
          }
          this.house(x + (R() - 0.5) * 0.16, z + (R() - 0.5) * 0.16, (across ? 0 : 1) + (R() < 0.25 ? 1 : 0));
          const g = 0.5 * (S / rows), e = (L / n) * 0.5;
          if (R() < 0.6) this.tree(across ? x + e * 0.9 : x + g * 0.72, across ? z + g * 0.72 : z + e * 0.9, 0.21 + 0.08 * R());
        }
      return;
    }
    if (kind === "flats") {
      const across = w >= d, L = (across ? w : d) - 0.9, S = across ? d : w, n = Math.max(1, Math.round(S / 2.7));
      for (let k = 0; k < n; k++) {
        const b = ((k + 0.42) / n) * S, st = Math.round((3 + 2.4 * R()) * high);
        const parts = L > 5.4 ? 2 : 1;
        for (let q = 0; q < parts; q++) {
          const l = L / parts - (parts > 1 ? 0.25 : 0), a = 0.45 + (q + 0.5) * (L / parts);
          this.flats(across ? x0 + a : x0 + b, across ? z0 + b : z0 + a, across ? 0 : 1, l, 0.92, Math.max(2, st - q));
        }
        for (let t = 0.8; t < L + 0.4; t += 1.15) if (R() < 0.72) this.tree(across ? x0 + t : x0 + b + S / n * 0.52, across ? z0 + b + S / n * 0.52 : z0 + t, 0.24 + 0.07 * R());
      }
      return;
    }
    if (kind === "shops") {
      const across = w >= d;
      this.shops((x0 + x1) / 2, across ? z1 - 0.8 : (z0 + z1) / 2, across ? 0 : 1, (across ? w : d) - 0.5, 0.95);
      if ((across ? d : w) > 2.8) this.flats(across ? (x0 + x1) / 2 : x0 + 0.8, across ? z0 + 0.8 : (z0 + z1) / 2, across ? 0 : 1, (across ? w : d) - 0.9, 0.92, Math.round(4 * high));
      return;
    }
    if (kind === "works") {
      this.works((x0 + x1) / 2, (z0 + z1) / 2 - 0.1, w >= d ? 0 : 1, Math.max(w, d) - 0.8, Math.min(w, d) * 0.58);
      return;
    }
    if (kind === "towers") {
      const n = Math.max(1, Math.round(w / 2.9)), l = Math.max(1, Math.round(d / 2.9));
      for (let j = 0; j < l; j++) for (let i = 0; i < n; i++) this.tower(x0 + ((i + 0.5) / n) * w, z0 + ((j + 0.5) / l) * d, Math.round(R() * 3), 1.12 + 0.24 * R(), (2.3 + 2.3 * R()) * high);
      return;
    }
    if (kind === "green") {
      m.on((x0 + x1) / 2, (z0 + z1) / 2);
      for (let i = 0; i < w * d * 0.42; i++) this.tree(x0 + 0.4 + R() * (w - 0.8), z0 + 0.4 + R() * (d - 0.8), 0.28 + 0.16 * R(), R() < 0.3 ? "dark" : "round");
      return;
    }
    // mixed: a long block behind, houses in front
    const h = d * 0.44;
    this.flats((x0 + x1) / 2, z0 + 0.86, 0, w - 0.9, 0.92, Math.round(4 * high));
    if (d - h > 1.6) this.block([r[0], r[1] + h, r[2], r[3]] as Rect, "homes");
  }
  /** trees along the kerbs, and a few cars */
  streets(cars = 10, gap = 2.3, kind: "round" | "tall" = "round") {
    const { plan: p, m } = this, R = m.rnd;
    const free = (i: number, j: number) => i >= 0 && j >= 0 && i < p.w && j < p.d && !inside(p.a, i, j) && !inside(p.b, i, j) && !inside(p.hole, i, j) && !p.open?.some((o) => inside(o.r, i, j)) && !p.cols.includes(i) && !p.rows.includes(j);
    for (const c of p.cols) for (let z = 0.9; z < p.d; z += gap) for (const s of [-0.62, 0.62]) if (free(Math.floor(c + 0.5 + s * 1.2), Math.floor(z)) && R() < 0.62) this.tree(this.x(c) + 0.5 + s, this.z(z), 0.23, kind);
    for (const c of p.rows) for (let x = 1.2; x < p.w; x += gap) for (const s of [-0.62, 0.62]) if (free(Math.floor(x), Math.floor(c + 0.5 + s * 1.2)) && R() < 0.62) this.tree(this.x(x), this.z(c) + 0.5 + s, 0.23, kind);
    for (let i = 0; i < cars; i++) {
      const s = R() < 0.5 ? -0.22 : 0.22;
      if (R() < 0.5 && p.rows.length) this.car(this.x(0.6 + R() * (p.w - 1.2)), this.z(this.pick(p.rows)) + 0.5 + s, 0);
      else if (p.cols.length) this.car(this.x(this.pick(p.cols)) + 0.5 + s, this.z(0.6 + R() * (p.d - 1.2)), 1);
    }
  }

  // ---------------------------------------------------------------- the two plots
  /** ordinary farmland: parcels of rows, a ditch between them, a hut with its pump */
  fields(r: Rect, crops: "wheat" | "rice" | "mixed" = "mixed") {
    const m = this.m, R = m.rnd, [x0, z0] = [this.x(r[0]), this.z(r[1])], w = r[2] - r[0], d = r[3] - r[1];
    const COL: Record<string, V3> = { wheat: [216, 188, 108], young: [152, 182, 92], deep: [112, 152, 82], pale: [190, 200, 118] };
    const sets = { wheat: ["wheat", "young", "wheat", "pale"], rice: ["young", "deep", "pale", "young"], mixed: ["wheat", "young", "deep", "wheat"] }[crops];
    const cx = w * 0.54, cz = d * 0.46, g = 0.2;
    const parcels: [number, number, number, number][] = [[g, g, cx - 0.22, cz - 0.16], [cx + 0.22, g, w - g, cz - 0.16], [g, cz + 0.16, cx - 0.22, d - g], [cx + 0.22, cz + 0.16, w - g, d - g]];
    parcels.forEach(([a, b, c, e], k) => {
      const col = COL[sets[k]], along = k === 0 || k === 3, L = along ? c - a : e - b, S = along ? e - b : c - a, n = Math.round(S / 0.36);
      if (crops === "rice" && k % 2 === 0) {
        // a flooded parcel, its seedlings in lines
        m.on(x0 + (a + c) / 2, z0 + (b + e) / 2, 0, UP.rise, 0.05);
        m.sheet(0, 0, c - a, e - b, 0.035, POND, MAT.water);
      }
      for (let i = 0; i < n; i++) {
        const o = ((i + 0.5) / n) * S, parts = Math.max(1, Math.round(L / 1.1));
        for (let q = 0; q < parts; q++) {
          const u = ((q + 0.5) / parts) * L;
          m.on(x0 + (along ? a + u : a + o), z0 + (along ? b + o : b + u), along ? 0 : 1, UP.rise, 0.1 + 0.12 * R());
          const flood = crops === "rice" && k % 2 === 0;
          m.row(-L / parts / 2, L / parts / 2, 0, flood ? 0.12 : 0.27, (flood ? 0.12 : 0.15) + 0.05 * R(), shade(col, 0.95 + 0.1 * R()));
        }
      }
    });
    // the ditch, and the lane across it
    for (let q = 0; q < d; q++) {
      m.on(x0 + cx, z0 + q + 0.5, 0, UP.rise);
      m.sheet(0, 0, 0.24, 1, 0.03, POND, MAT.water);
    }
    for (let q = 0; q < w; q++) {
      m.on(x0 + q + 0.5, z0 + cz, 0, UP.rise);
      m.box(0, 0, 1, 0.2, 0, 0.055, PATH);
    }
    m.on(x0 + cx + 0.55, z0 + cz + 0.02, 0, UP.rise);
    m.gable(0, 0, 0.5, 0.42, 0.26, 0.17, WALLS[1], BARN, MAT.plain, 0.05);
    this.tree(x0 + cx + 1.05, z0 + cz - 0.02, 0.3);
    this.tree(x0 + 0.25, z0 + d - 0.3, 0.27);
  }
  /** a wood, for a reference of other green */
  wood(r: Rect) {
    const R = this.m.rnd, [x0, z0] = [this.x(r[0]), this.z(r[1])], w = r[2] - r[0], d = r[3] - r[1], n = Math.round(w / 0.62), l = Math.round(d / 0.62);
    for (let j = 0; j < l; j++)
      for (let i = 0; i < n; i++) {
        if (R() < 0.12) continue;
        this.tree(x0 + ((i + 0.5 + (R() - 0.5) * 0.7) / n) * w, z0 + ((j + 0.5 + (R() - 0.5) * 0.7) / l) * d, 0.3 + 0.1 * R(), R() < 0.55 ? "dark" : "round");
      }
  }
  /** a leisure farm: a lodge by its pond, an orchard, two tunnels of film, beds, a yard for cars.
      Drawn for nine cells by nine and drawn in for a smaller plot */
  farm(r: Rect, kind: "full" | "small" = "full") {
    const m = this.m, R = m.rnd, [x0, z0] = [this.x(r[0]), this.z(r[1])], w = r[2] - r[0], d = r[3] - r[1], X = (u: number) => x0 + u * w, Z = (v: number) => z0 + v * d;
    const big = kind === "full";
    // paths first
    for (const [a, b, c, e] of [[0.0, 0.52, 1.0, 0.52], [0.47, 0.0, 0.47, 1.0]] as const) {
      const n = Math.round(Math.max((c - a) * w, (e - b) * d));
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n;
        m.on(X(a + (c - a) * k), Z(b + (e - b) * k), a === c ? 1 : 0, UP.rise);
        m.box(0, 0, 1, 0.24, 0, 0.04, PATH);
      }
    }
    // the tunnels, at the back left
    const nT = big ? 3 : 2, tw = (0.46 * d) / nT;
    for (let i = 0; i < nT; i++) {
      m.on(X(0.23), Z(0.03) + tw * (i + 0.5), 0, UP.rise, 0.12);
      m.tunnel(0, 0, w * 0.38, tw * 0.8, tw * 0.44, FILM);
    }
    // the orchard, front left
    const no = big ? 4 : 3;
    for (let j = 0; j < no; j++) for (let i = 0; i < no; i++) this.tree(X(0.055 + (0.38 * (i + 0.5)) / no), Z(0.58 + (0.38 * (j + 0.5)) / no), Math.min(0.3, 0.036 * w), "fruit");
    // the lodge and its wing, back right; the pond in front of it
    m.on(X(0.73), Z(0.2), 0, UP.rise, 0.06);
    m.gable(0, 0, Math.min(1.9, 0.26 * w), Math.min(1.0, 0.15 * d), 0.52, 0.42, WALLS[0], BARN);
    m.on(X(0.9), Z(0.27), 1, UP.rise, 0.1);
    m.gable(0, 0, Math.min(1.35, 0.2 * d), Math.min(0.72, 0.1 * w), 0.36, 0.3, KRAFT, shade(BARN, 0.94), MAT.wall, 0.07);
    const px = X(0.745), pz = Z(0.745), rx = 0.19 * w, rz = 0.17 * d;
    m.on(px, pz, 0, UP.grow, 0.04);
    const ring = (k: number, y: number, i: number): V3 => {
      const a = (i / 22) * 6.2832, q = k * (1 + 0.09 * Math.sin(a * 2 + 0.6) + 0.05 * Math.sin(a * 3));
      return [Math.cos(a) * rx * q, y, -Math.sin(a) * rz * q];
    };
    for (let i = 0; i < 22; i++) {
      const p = [ring(1.13, 0, i), ring(1.13, 0, i + 1), ring(1.06, 0.07, i + 1), ring(1.06, 0.07, i)] as [V3, V3, V3, V3];
      m.quad(p, GRASS);
      m.quad([ring(1.06, 0.07, i), ring(1.06, 0.07, i + 1), ring(0.97, 0.03, i + 1), ring(0.97, 0.03, i)], PATH);
      const [a, b] = [ring(0.97, 0.03, i), ring(0.97, 0.03, i + 1)];
      m.quad([[0, 0.03, 0], [0, 0.03, 0], a, b], POND, MAT.water, [[0, 0], [0, 0], [a[0], a[2]], [b[0], b[2]]]);
    }
    m.on(px - rx * 0.55, pz - rz * 0.4, 0, UP.rise, 0.1);
    m.box(0, 0, 0.62, 0.16, 0.05, 0.1, [214, 184, 142]);
    this.tree(px + rx * 1.15, pz - rz * 0.9, 0.3);
    this.tree(px + rx * 1.12, pz + rz * 0.9, 0.34);
    this.tree(px - rx * 1.22, pz + rz * 0.95, 0.26);
    this.tree(X(0.56), Z(0.09), 0.32, "dark");
    this.tree(X(0.955), Z(0.07), 0.3);
    // beds before the lodge, and the yard for cars
    for (let i = 0; i < (big ? 4 : 2); i++) {
      m.on(X(0.56) + i * 0.38, Z(0.385), 1, UP.rise, 0.14);
      m.row(-0.07 * d, 0.07 * d, 0, 0.24, 0.13, shade(i % 2 ? LEAF[0] : [206, 150, 112], 1));
    }
    if (big) for (let i = 0; i < 3; i++) this.car(X(0.97), Z(0.38) + i * 0.32, 0);
    // a hedge on the two far sides, a low one with a gate in front
    this.hedge(X(0), Z(0) + 0.1, X(1), Z(0) + 0.1);
    this.hedge(X(0) + 0.1, Z(0), X(0) + 0.1, Z(1));
    this.hedge(X(0), Z(1) - 0.1, X(0.42), Z(1) - 0.1, 0.16);
    this.hedge(X(0.52), Z(1) - 0.1, X(1), Z(1) - 0.1, 0.16);
    void R;
  }
  /** where a plot was, or will be: a dashed line round it */
  outline(r: Rect, col: V3 = [92, 112, 70]) {
    const { m } = this, w = r[2] - r[0], d = r[3] - r[1], n = [Math.round(w / 0.8), Math.round(d / 0.8)];
    for (const [k, len, across] of [[n[0], w, true], [n[1], d, false]] as const)
      for (let i = 0; i < k; i++)
        for (const s of [0.12, (across ? d : w) - 0.12]) {
          const u = ((i + 0.5) / k) * len;
          m.on(this.x(r[0]) + (across ? u : s), this.z(r[1]) + (across ? s : u), across ? 0 : 1, UP.rise, 0.1);
          m.box(0, 0, (len / k) * 0.56, 0.085, 0, 0.05, col);
        }
  }
  /** an empty lot: bare ground, worn paths, weeds */
  bare(r: Rect) {
    const m = this.m, R = m.rnd;
    for (let i = 0; i < 9; i++) {
      const x = this.x(r[0]) + 0.5 + R() * (r[2] - r[0] - 1), z = this.z(r[1]) + 0.5 + R() * (r[3] - r[1] - 1);
      m.on(x, z, R() * 4, UP.grow, 0.2);
      m.lump(0, 0.05, 0, 0.13 + 0.06 * R(), blend(SOIL, LEAF[0], R()), 0.7, 0);
    }
  }
}
