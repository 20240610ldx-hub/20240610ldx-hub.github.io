/**
 * The First Bend's opening: a block cut out of the mountains round Shigu, as the makers of relief
 * models and natural-colour maps would build it, from real heights and real land cover.
 *
 * What is baked (tools/bend): the ground's colour, a soft afternoon sun with the shadows it throws, the
 * open sky, and the light the slopes give one another. Drawn here: the block and its cut sides, the map
 * it was once known by, the routes the papers propose, the cut across the wide valley, the country to
 * the south, and the river held back until it runs over the sill. WebGL2, no library.
 * Heights are 1.8 times too tall throughout. The world is in tens of kilometres, x east and z south of Shigu.
 */
import DATA from "../../data/forms/bend-scene.json";
import { ahead, bitmap, camera, inflate, onScreen, program, rgb, unit, type Prog, type V3 } from "../gl";
import * as G from "./glsl";

type Pt = [number, number, number];
const { meta: META, lines: LINES } = DATA as unknown as {
  meta: Record<"first" | "main" | "south" | "lake", { w: number; h: number; step: number; base: number; cell: number; nw: [number, number] }> & { lakes: [number, number, number][] };
  lines: { river: Pt[]; valley: Pt[]; kong: Pt[]; clark: Pt[]; wall: Pt[]; sill: number };
};
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mixed = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const smooth = (a: number, b: number, x: number) => ((x = clamp((x - a) / (b - a))), x * x * (3 - 2 * x));
export const yOf = (z: number) => ((z - 1000) * 1.8) / 10000;

export const RIVER = 1817, SILL = 2398, FULL = 2394, FLOW = 1640;
/** the lake behind the wall, from the study's table: km² and km³ at a level */
export function lakeAt(level: number) {
  const T = META.lakes, z = clamp(level, 1800, FULL);
  if (z <= T[0][0]) return { area: (T[0][1] * (z - 1800)) / 20, volume: (T[0][2] * (z - 1800)) / 20 };
  let i = 1;
  while (i < T.length - 1 && T[i][0] < z) i++;
  const [a, b] = [T[i - 1], T[i]], k = (z - a[0]) / (b[0] - a[0]);
  return { area: mixed(a[1], b[1], k), volume: mixed(a[2], b[2], k) };
}
export const yearsOf = (km3: number) => (km3 * 1e9) / FLOW / 31557600;

/** what the picture is made of at one moment; km east and north of Shigu, metres, degrees, tens of km */
export interface Look {
  e: number; n: number; z: number;
  /** the way the reader faces (compass), how far down, from how far */
  az: number; pitch: number; dist: number;
  /** where on the stage the point looked at stands, from its centre (-1..1) */
  ox: number; oy: number; fov: number;
  /** the piece cut out of the country: its west, east, south and north sides */
  cw: number; ce: number; cs: number; cn: number;
  map: number; flat: number; south: number; wall: number;
  ren: number; kong: number; clark: number; post: number; drill: number; asks: number;
  haze: number;
}
const REST: Look = { e: 4, n: 14, z: 2200, az: 8, pitch: 33, dist: 17, ox: 0.2, oy: 0, fov: 18, cw: -24, ce: 39.8, cs: -49.8, cn: 60.8, map: 0, flat: 0, south: 0, wall: 0, ren: 0, kong: 0, clark: 0, post: 0, drill: 0, asks: 0, haze: 0.78 };
/** [on a wide stage, what a tall one changes] */
export const LOOKS: Record<string, [Partial<Look>, Partial<Look>]> = {
  all: [{ e: 5.5, n: 14, z: 2100, az: 14, pitch: 28, dist: 21.8, ox: 0.31, oy: -0.07, cs: -20, ce: 33, cw: -22 }, { e: 5.5, n: 12, dist: 42, ox: 0, oy: 0.38 }],
  map: [{ e: 7.9, n: 5.5, az: 0, pitch: 88.6, dist: 37, ox: 0.3, oy: 0, map: 1, flat: 1, asks: 1, haze: 0 }, { dist: 61, ox: 0, oy: 0.36 }],
  field: [{ e: 0.5, n: -17, z: 2100, az: 207, pitch: 25, dist: 14, ox: 0.31, oy: 0, cw: -12, ce: 12, cn: 9, cs: -46, ren: 1, post: 1, haze: 0.8 }, { e: 0, n: -16, dist: 27, ox: 0.02, oy: 0.36 }],
  stones: [{ e: 0.6, n: -18, z: 1990, az: 13, pitch: 20, dist: 3.4, ox: 0.32, oy: 0, cw: -3.6, ce: 4.4, cs: -21.99, cn: 3, drill: 1, haze: 0.4 }, { dist: 6.8, ox: 0.13, oy: 0.36 }],
  sand: [{ e: 14, n: -77, z: 1600, az: 24, pitch: 46, dist: 86, ox: 0.31, oy: 0, south: 1, kong: 1, clark: 1, haze: 0.5 }, { e: 10, n: -76, dist: 128, ox: 0, oy: 0.38 }],
  water: [{ e: 4, n: 8, z: 2050, az: 14, pitch: 30, dist: 19.4, ox: 0.31, oy: 0, wall: 1, cs: -28, cn: 46, ce: 25, cw: -19 }, { dist: 36, ox: 0.02, oy: 0.2 }],
  hand: [{ e: 5, n: 2, z: 2100, az: 28, pitch: 34, dist: 28, ox: 0.31, oy: 0, wall: 1, cs: -49.8, cw: -22, ce: 30 }, { dist: 47, ox: 0, oy: 0.3 }],
};

const DAY = {
  warm: [2.05, 1.72, 1.2], cool: [0.37, 0.45, 0.63], back: [0.7, 0.58, 0.44], haze: "#d3dbd8", jade: "#3f8f88", valley: 0.15,
  earth: "#c9bba6", deep: "#8d8179", soil: "#6a5d45", rule: "#fbf7ee", fill: "#ecd28a", shoal: "#7fbdb0", deepW: "#1f5c62",
  paper: "#efe6d0", line: "#a8713f", lineW: "#6f9db0", plaster: "#efe9dd", floor: [0.16, 0.13, 0.12, 0.42],
};
const NIGHT: typeof DAY = {
  warm: [0.62, 0.72, 0.98], cool: [0.085, 0.115, 0.2], back: [0.16, 0.2, 0.3], haze: "#1c2430", jade: "#4c9aa0", valley: 0.3,
  earth: "#5f5a56", deep: "#33302f", soil: "#241f1a", rule: "#cdbfa8", fill: "#a3915f", shoal: "#4f9ba0", deepW: "#0f3440",
  paper: "#262a31", line: "#80664f", lineW: "#5d8ea3", plaster: "#a9a8ac", floor: [0, 0, 0, 0.6],
};
const lin = (c: string): V3 => rgb(c).map((x) => x ** 2.2) as V3;

interface Block { w: number; h: number; H: Float32Array; x0: number; z0: number; cell: number; tex: Record<string, WebGLTexture>; ix: { b: WebGLBuffer; w: number; h: number; k: number }[]; box: Box }
type Box = [number, number, number, number];
interface Line { v: WebGLVertexArrayObject; n: number; long: number }

const PARTS = [["ground", G.GROUND_V, G.GROUND_F], ["side", G.SIDE_V, G.SIDE_F], ["lake", G.LAKE_V, G.LAKE_F], ["line", G.LINE_V, G.LINE_F], ["floor", G.FLOOR_V, G.FLOOR_F], ["wall", G.WALL_V, G.WALL_F]] as const;

export class Relief {
  look: Look = { ...REST };
  level = 0;
  spill = 0;
  time = 0;
  night = 0;
  /** the middle of what the reader sees, for the tags */
  M = new Float32Array(16);
  eye: V3 = [0, 1, 1];
  W = 1; HH = 1;
  main?: Block; south?: Block;
  private lake?: { tex: WebGLTexture; H: Float32Array };
  private p: Record<string, Prog> = {};
  private lines: Record<string, Line> = {};
  private wall?: { v: WebGLVertexArrayObject; n: number };
  /** the piece that is cut out now, in the world's own measure */
  private crop: Box = [0, 0, 1, 1];
  /** the same cut, grown out over the country to the south */
  private grown: Box = [0, 0, 1, 1];
  private none: WebGLVertexArrayObject;
  private page: V3 = [1, 1, 1];
  private ink: Record<string, V3> = {};
  private base = import.meta.env.BASE_URL.replace(/\/$/, "") + "/bend/";

  static async make(canvas: HTMLCanvasElement) {
    if (typeof DecompressionStream === "undefined") return null;
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (gl) await ahead(gl, PARTS.map(([, v, f]) => [v, f]));
    return gl ? new Relief(gl, canvas) : null;
  }
  private constructor(private gl: WebGL2RenderingContext, private canvas: HTMLCanvasElement) {
    this.none = gl.createVertexArray()!;
    for (const [n, v, f] of PARTS) this.p[n] = program(gl, v, f);
  }

  // ---------------------------------------------------------------- loading
  private async heights(name: "first" | "main" | "south" | "lake") {
    const m = META[name], q = await inflate(`${this.base}${name}.gz`), n = m.w * m.h, col = new Int32Array(m.w), H = new Float32Array(n);
    for (let j = 0, k = 0; j < m.h; j++)
      for (let i = 0, run = 0; i < m.w; i++, k++) {
        const z = q[k] | (q[k + n] << 8);
        run += (z >>> 1) ^ -(z & 1);
        col[i] += run;
        H[k] = m.base + m.step * (col[i] & 65535);
      }
    return H;
  }
  private field(H: Float32Array, w: number, h: number) {
    const gl = this.gl, t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, w, h, 0, gl.RED, gl.FLOAT, H);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    return t;
  }
  private async picture(name: string, rgba = false) {
    const gl = this.gl, im = await bitmap(`${this.base}${name}.${name.startsWith("first") ? "avif" : "webp"}`);
    const t = gl.createTexture()!, any = gl.getExtension("EXT_texture_filter_anisotropic");
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (rgba) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (any) gl.texParameterf(gl.TEXTURE_2D, any.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    return t;
  }
  private async block(name: "first" | "main" | "south", thin: number): Promise<Block> {
    const m = META[name], [H, land, sun, sky, back] = await Promise.all([this.heights(name), this.picture(`${name}-land`, true), this.picture(`${name}-sun`), this.picture(`${name}-sky`), this.picture(`${name}-back`)]);
    const gl = this.gl, cell = m.cell / 10000, x0 = m.nw[0] / 10000, z0 = -m.nw[1] / 10000;
    // the grid as it is, and every other point of it for the far views
    const ix = [thin, thin * 2].map((k) => {
      const w = Math.ceil((m.w - 1) / k) + 1, h = Math.ceil((m.h - 1) / k) + 1, d = new Uint32Array((h - 1) * (2 * w + 1)), b = gl.createBuffer()!;
      for (let j = 0, n = 0; j < h - 1; j++) {
        for (let i = 0; i < w; i++) (d[n++] = j * w + i), (d[n++] = (j + 1) * w + i);
        d[n++] = 0xffffffff;
      }
      gl.bindVertexArray(this.none);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW);
      return { b, w, h, k };
    });
    return { w: m.w, h: m.h, H, x0, z0, cell, tex: { h: this.field(H, m.w, m.h), land, sun, sky, back }, ix, box: [x0, z0, x0 + m.w * cell, z0 + m.h * cell] };
  }
  /** a small copy of the block first, so that a slow line soon has something true to show; then the full one */
  async load(thin: number, step: () => void) {
    const rough = (this.main = await this.block("first", 1));
    this.drape();
    step();
    const lev = await this.heights("lake");
    this.lake = { tex: this.field(lev, META.lake.w, META.lake.h), H: lev };
    this.main = await this.block("main", thin);
    this.drape();
    Object.values(rough.tex).forEach((t) => this.gl.deleteTexture(t));
    rough.ix.forEach((x) => this.gl.deleteBuffer(x.b));
    step();
  }
  /** everything that is laid on the ground, laid on the ground there is now */
  private drape() {
    const on = (p: Pt, up = 12): V3 => [p[0] / 10, yOf(Math.max(this.ground(p[0], p[1]), p[2] > 1000 ? p[2] : 0) + up), -p[1] / 10];
    const shigu = LINES.river.reduce((b, p, i) => (Math.hypot(p[0], p[1]) < Math.hypot(LINES.river[b][0], LINES.river[b][1]) ? i : b), 0);
    if (this.south) this.drapeFar();
    else this.line("river", LINES.river.map((p) => on(p, 6)));
    this.shiguAt = this.along(LINES.river, shigu);
    const v = LINES.valley.map((p) => on(p, 14));
    this.line("ren", v);
    this.line("spill", v.slice(LINES.sill));
    const foot = this.at(0, 0, RIVER), top = this.at(0, 0, SILL), sill = LINES.valley[LINES.sill];
    this.line("post", [foot, top]);
    this.line("sight", [top, this.at(sill[0], sill[1], SILL + 8)]);
    this.line("drill", [this.at(-0.286, -21.99, 2275), this.at(-0.286, -21.99, 2265 - 97)], 2.203);
    // the two ways the maps of the 1930s sent it, from Shigu to the edge of the sheet and a question
    this.line("askA", this.arc([[0.6, -1.2], [2.4, -15], [-1.6, -29], [-8, -42]]));
    this.line("askB", this.arc([[0.6, -1.2], [3, -15], [4.4, -29], [11, -42]]));
    const W = LINES.wall, d: number[] = [];
    W.forEach((p, i) => { const u = i * 0.03; d.push(p[0] / 10, -p[1] / 10, p[2], 2397, 0, u, p[0] / 10, -p[1] / 10, p[2], 2397, 1, u); });
    const gl = this.gl, a = gl.createVertexArray()!;
    gl.bindVertexArray(a);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0), gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1), gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
    gl.bindVertexArray(null);
    this.wall = { v: a, n: W.length * 2 };
  }
  private going?: Promise<void>;
  /** the country to the south is only fetched when the story gets near it */
  far() {
    return (this.going ??= this.block("south", 2).then((b) => {
      this.south = b;
      this.drapeFar();
    }));
  }
  private drapeFar() {
    const on = (p: Pt): V3 => this.at(p[0], p[1], this.ground(p[0], p[1]) + 40);
    this.line("kong", LINES.kong.filter((p) => p[1] > -201).map(on));
    this.line("clark", LINES.clark.filter((p) => p[1] > -201).map(on));
    this.line("river", LINES.river.map((p) => this.at(p[0], p[1], Math.max(this.ground(p[0], p[1]), p[2]) + 6)));
  }
  shiguAt = 0;
  private along(P: Pt[], to: number) {
    let s = 0;
    for (let i = 1; i <= to; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    return s;
  }
  private arc(K: [number, number][]) {
    const out: V3[] = [];
    for (let i = 0; i < K.length - 1; i++) {
      const p = [K[Math.max(0, i - 1)], K[i], K[i + 1], K[Math.min(K.length - 1, i + 2)]];
      for (let t = 0; t < 1; t += 0.05) {
        const f = (q: number) => 0.5 * (2 * p[1][q] + (p[2][q] - p[0][q]) * t + (2 * p[0][q] - 5 * p[1][q] + 4 * p[2][q] - p[3][q]) * t * t + (3 * p[1][q] - p[0][q] - 3 * p[2][q] + p[3][q]) * t * t * t);
        out.push(this.at(f(0), f(1), 2400));
      }
    }
    return out;
  }
  private line(name: string, P: V3[], z?: number) {
    const gl = this.gl, d = new Float32Array((P.length - 1) * 8);
    let s = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 10;
      // where the river leaves the ground we have and comes back, the two ends are not joined
      if (name !== "river" || l < 3) d.set([a[0], a[1], z ?? a[2], s, b[0], b[1], z ?? b[2], s + l], i * 8);
      s += l;
    }
    const v = gl.createVertexArray()!;
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    for (const k of [0, 1]) gl.enableVertexAttribArray(k), gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, k * 16), gl.vertexAttribDivisor(k, 1);
    gl.bindVertexArray(null);
    if (this.lines[name]) gl.deleteVertexArray(this.lines[name].v);
    this.lines[name] = { v, n: P.length - 1, long: s };
  }

  // ---------------------------------------------------------------- places
  at = (e: number, n: number, z: number): V3 => [e / 10, yOf(z), -n / 10];
  /** metres above the sea at a place, from the finer block where there is one */
  ground(e: number, n: number) {
    for (const b of [this.main, this.south]) {
      if (!b) continue;
      const x = (e / 10 - b.x0) / b.cell - 0.5, y = (-n / 10 - b.z0) / b.cell - 0.5;
      if (x < 0 || y < 0 || x > b.w - 1.01 || y > b.h - 1.01) continue;
      const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, H = b.H, k = j * b.w + i;
      return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + b.w] * (1 - u) + H[k + b.w + 1] * u) * v;
    }
    return 1000;
  }
  /** has the lake reached this place? */
  drowned(e: number, n: number) {
    const m = META.lake, i = Math.floor((e * 1000 - m.nw[0]) / m.cell), j = Math.floor((m.nw[1] - n * 1000) / m.cell);
    return !!this.lake && i >= 0 && j >= 0 && i < m.w && j < m.h && this.lake.H[j * m.w + i] <= this.level;
  }
  /** a place as it stands in the picture now: the map lies flat */
  put(e: number, n: number, z: number): V3 {
    const p = this.at(e, n, z);
    p[1] = mixed(p[1], 0.036, this.look.flat);
    return p;
  }
  screen = (p: V3) => onScreen(this.M, p, this.W, this.HH);
  /** is there a mountain in the way? */
  hidden(p: V3) {
    if (this.look.flat > 0.5) return false;
    const d: V3 = [this.eye[0] - p[0], this.eye[1] - p[1], this.eye[2] - p[2]], l = Math.hypot(...d);
    for (let s = 0.06; s < Math.min(l, 7); s += 0.03) {
      const x = p[0] + (d[0] / l) * s, y = p[1] + (d[1] / l) * s, z = p[2] + (d[2] / l) * s;
      if (y > 0.82) return false;
      const c = this.crop;
      if (this.look.south < 0.5 && (x < c[0] || x > c[2] || z < c[1] || z > c[3])) return false;
      if (yOf(this.ground(x * 10, -z * 10)) > y + 0.006) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- one drop of water
  drop = 0;
  private down?: { w: number; h: number; k: number; b: Block; to: Int32Array };
  /** for every cell, the next one its water goes to: hollows are filled from the block's edge inward, lowest first */
  private falls() {
    const b = this.main!;
    if (this.down?.b === b) return this.down;
    const k = Math.max(1, Math.round(0.024 / b.cell)), w = Math.floor(b.w / k), h = Math.floor(b.h / k), n = w * h, z = new Float32Array(n), to = new Int32Array(n).fill(-2);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        let m = 1e9;
        for (let q = 0; q < k; q++) for (let p = 0; p < k; p++) m = Math.min(m, b.H[(j * k + q) * b.w + i * k + p]);
        z[j * w + i] = m;
      }
    // a heap of cells by height, and by turn where the height is the same, so that flats drain the short way
    const at = new Int32Array(n), key = new Float64Array(n);
    let size = 0, turn = 0;
    const push = (c: number, v: number) => {
      let i = size++;
      const q = v * 1e6 + turn++;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (key[p] <= q) break;
        (key[i] = key[p]), (at[i] = at[p]), (i = p);
      }
      (key[i] = q), (at[i] = c);
    };
    const pop = () => {
      const c = at[0], q = key[--size], l = at[size];
      let i = 0;
      for (;;) {
        let s = 2 * i + 1;
        if (s >= size) break;
        if (s + 1 < size && key[s + 1] < key[s]) s++;
        if (key[s] >= q) break;
        (key[i] = key[s]), (at[i] = at[s]), (i = s);
      }
      (key[i] = q), (at[i] = l);
      return c;
    };
    const full = z.slice();
    for (let c = 0; c < n; c++) if (c < w || c >= n - w || c % w === 0 || c % w === w - 1) (to[c] = -1), push(c, z[c]);
    while (size) {
      const c = pop(), i = c % w, j = (c / w) | 0;
      for (let q = -1; q < 2; q++)
        for (let p = -1; p < 2; p++) {
          const x = i + p, y = j + q, d = y * w + x;
          if (x < 0 || y < 0 || x >= w || y >= h || to[d] !== -2) continue;
          to[d] = c;
          push(d, (full[d] = Math.max(z[d], full[c])));
        }
    }
    return (this.down = { w, h, k, b, to });
  }
  /** lets a drop fall at a place (km) and lays its way on the land; says where it ends */
  let(e: number, n: number): { long: number; end: "river" | "south" | "out" } | null {
    const D = this.falls(), b = D.b, cell = b.cell * D.k, x = Math.floor((e / 10 - b.x0) / cell), y = Math.floor((-n / 10 - b.z0) / cell);
    if (x < 0 || y < 0 || x >= D.w || y >= D.h) return null;
    const way: [number, number][] = [[e, n]], near = (p: [number, number]) => LINES.river.some((r) => Math.hypot(r[0] - p[0], r[1] - p[1]) < 0.75);
    let c = D.to[y * D.w + x], end: "river" | "south" | "out" = "out";
    for (let i = 0; c >= 0 && i < 4000; i++, c = D.to[c]) {
      const p: [number, number] = [((c % D.w) + 0.5) * cell * 10 + b.x0 * 10, -(((c / D.w) | 0) + 0.5) * cell * 10 - b.z0 * 10];
      way.push(p);
      if (near(p)) { end = "river"; break; }
    }
    const last = way[way.length - 1];
    if (end !== "river" && last[1] < -48.5 && Math.abs(last[0] + 3) < 9) end = "south";
    // the steps of the grid are smoothed out of it
    const P = way.map((_, i) => {
      let a = 0, q = 0, s = 0;
      for (let k = Math.max(0, i - 3); k <= Math.min(way.length - 1, i + 3); k++) (a += way[k][0]), (q += way[k][1]), s++;
      return i === 0 ? way[0] : ([a / s, q / s] as [number, number]);
    });
    if (P.length < 3) P.push([last[0] + 0.02, last[1]], [last[0] + 0.04, last[1]]);
    this.line("drop", P.map((p) => this.at(p[0], p[1], this.ground(p[0], p[1]) + 16)));
    this.fell = P;
    return { long: P.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0), end };
  }
  fell: [number, number][] = [];
  /** where on the land a point of the picture is, km */
  under(x: number, y: number): [number, number] | null {
    const L = this.look, t = Math.tan((L.fov * Math.PI) / 360), a = (L.az * Math.PI) / 180, q = (L.pitch * Math.PI) / 180, c = Math.cos(q), s = Math.sin(q);
    const u = ((x / this.W) * 2 - 1 - L.ox) * t * (this.W / this.HH), v = (1 - (y / this.HH) * 2 + L.oy) * t;
    const d: V3 = [Math.sin(a) * c + Math.cos(a) * u + Math.sin(a) * s * v, -s + c * v, -Math.cos(a) * c + Math.sin(a) * u - Math.cos(a) * s * v];
    if (d[1] > -0.02) return null;
    const b = this.crop;
    for (let k = Math.max(0, (this.eye[1] - 0.85) / -d[1]), end = this.eye[1] / -d[1]; k < end; k += 0.012) {
      const X = this.eye[0] + d[0] * k, Z = this.eye[2] + d[2] * k;
      if (X > b[0] && X < b[2] && Z > b[1] && Z < b[3] && yOf(this.ground(X * 10, -Z * 10)) >= this.eye[1] + d[1] * k) return [X * 10, -Z * 10];
    }
    return null;
  }

  /** the foot of the block at a place on its edge */
  foot = (e: number, n: number): V3 => [e / 10, 0, -n / 10];
  /** the whole country's edges, km: west, east, south, north */
  get edge() {
    const b = (this.south ?? this.main!).box;
    return [b[0] * 10, b[2] * 10, -b[3] * 10, -b[1] * 10];
  }
  /** does this point of the picture show land, or the paper round it? */
  over(x: number, y: number) {
    const L = this.look;
    if (L.flat > 0.5) return false;
    const t = Math.tan((L.fov * Math.PI) / 360), a = (L.az * Math.PI) / 180, q = (L.pitch * Math.PI) / 180, c = Math.cos(q), s = Math.sin(q);
    const u = ((x / this.W) * 2 - 1 - L.ox) * t * (this.W / this.HH), v = (1 - (y / this.HH) * 2 + L.oy) * t;
    // forward, right and up of the eye
    const d: V3 = [Math.sin(a) * c + Math.cos(a) * u + Math.sin(a) * s * v, -s + c * v, -Math.cos(a) * c + Math.sin(a) * u - Math.cos(a) * s * v];
    if (d[1] > -0.02) return false;
    const b = L.south > 0.5 && this.south ? this.south.box : this.crop, step = L.south > 0.5 ? 0.12 : 0.04;
    for (let k = (this.eye[1] - 0.85) / -d[1], end = this.eye[1] / -d[1]; k < end; k += step) {
      const X = this.eye[0] + d[0] * k, Z = this.eye[2] + d[2] * k;
      if (X > b[0] && X < b[2] && Z > b[1] && Z < b[3] && yOf(this.ground(X * 10, -Z * 10)) >= this.eye[1] + d[1] * k) return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- drawing
  recolour(page: string, night: boolean) {
    this.night = night ? 1 : 0;
    const P = night ? NIGHT : DAY;
    // the page's own colour, taken back through the picture's tone curve
    this.page = rgb(page).map((v) => { const t = v ** 2.2 / 1.1; return t / (1 - 0.26 * t); }) as V3;
    for (const k of ["haze", "jade", "earth", "deep", "soil", "rule", "fill", "shoal", "deepW", "paper", "line", "lineW", "plaster"] as const) this.ink[k] = lin(P[k]);
    this.ink.rust = lin(night ? "#f08a63" : "#b23c1c");
    this.ink.sand = lin(night ? "#f0c777" : "#e0a02c");
    this.ink.clark = lin(night ? "#9dbdf0" : "#24508f");
    this.ink.case = lin(night ? "#14161b" : "#fdf9ef");
    this.ink.drop = lin(night ? "#b9f3ea" : P.deepW);
    this.ink.mark = lin(night ? "#f2ece0" : "#1f2023");
  }
  size(w: number, h: number, dpr: number) {
    this.W = w; this.HH = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
  }
  private wide = 1;
  private clip = [0, 0, 0, 0];
  frame() {
    const L = this.look, a = (L.az * Math.PI) / 180, q = (L.pitch * Math.PI) / 180;
    this.crop = [L.cw / 10, -L.cn / 10, L.ce / 10, -L.cs / 10];
    const at: V3 = [L.e / 10, mixed(yOf(L.z), 0.03, L.flat), -L.n / 10], c = Math.cos(q);
    this.eye = [at[0] - Math.sin(a) * c * L.dist, at[1] + Math.sin(q) * L.dist, at[2] + Math.cos(a) * c * L.dist];
    this.M = camera(this.eye, at, (L.fov * Math.PI) / 180, this.W / this.HH, L.ox, -L.oy, L.dist * 0.25, L.dist * 2.4 + 8) as Float32Array;
  }
  private use(name: string) {
    const gl = this.gl, p = this.p[name], u = p.u, L = this.look, P = this.night ? NIGHT : DAY;
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(u.uM, false, this.M);
    if (u.uEye) gl.uniform3fv(u.uEye, this.eye), gl.uniform3fv(u.uAir, this.page), gl.uniform2f(u.uFog, L.dist * 1.02, (0.085 * L.haze * 16) / Math.max(L.dist, 8));
    const az = (247 * Math.PI) / 180, al = (33 * Math.PI) / 180;
    if (u.uSun) gl.uniform3fv(u.uSun, unit([Math.sin(az) * Math.cos(al), Math.sin(al), -Math.cos(az) * Math.cos(al)]));
    if (u.uWarm) gl.uniform3fv(u.uWarm, P.warm);
    if (u.uTime) gl.uniform1f(u.uTime, this.time);
    if (u.uFlat) gl.uniform1f(u.uFlat, L.flat);
    if (u.uLevel) gl.uniform1f(u.uLevel, this.level);
    const names: Record<string, string> = { uHaze: "haze", uJade: "jade", uPaper: "paper", uLine: "line", uLineW: "lineW", uEarth: "earth", uDeep: "deep", uSoil: "soil", uRule: "rule", uFill: "fill", uShoal: "shoal", uDeepW: "deepW", uPlaster: "plaster" };
    for (const k in names) if (u[k]) gl.uniform3fv(u[k], this.ink[names[k]]);
    return u;
  }
  private hang(u: Prog["u"], names: [string, WebGLTexture][]) {
    const gl = this.gl;
    names.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[n], i); });
    gl.activeTexture(gl.TEXTURE0);
  }
  private land(b: Block) {
    const gl = this.gl, L = this.look, P = this.night ? NIGHT : DAY, u = this.use("ground"), first = b === this.main, G = b.ix[L.dist > 11 && first ? 1 : 0];
    this.hang(u, [["uH", b.tex.h], ["uCover", b.tex.land], ["uSunT", b.tex.sun], ["uSkyT", b.tex.sky], ["uBackT", b.tex.back]]);
    gl.uniform3i(u.uG, G.w, G.h, G.k);
    gl.uniform2i(u.uFull, b.w, b.h);
    gl.uniform3f(u.uAt, b.x0, b.z0, b.cell);
    gl.uniform1f(u.uRise, 1);
    gl.uniform4f(u.uCrop, ...(first ? this.crop : this.grown));
    gl.uniform3fv(u.uCool, P.cool);
    gl.uniform3fv(u.uBack, P.back);
    gl.uniform1f(u.uValley, P.valley * (1 - L.map));
    gl.uniform1f(u.uMap, L.map);
    gl.uniform1f(u.uNight, this.night);
    const m = this.crop, k = this.main!.cell * 1.5;
    gl.uniform4f(u.uHole, ...(first ? ([0, 0, 0, 0] as const) : ([m[0] + k, m[1] + k, m[2] - k, m[3] - k] as const)));
    gl.bindVertexArray(this.none);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.b);
    // only the rows that the cut-out piece holds
    const row = 2 * G.w + 1, c = first ? this.crop : this.grown, j = (z: number) => (z - b.z0) / b.cell / G.k;
    const j0 = clamp(Math.floor(j(c[1])) - 1, 0, G.h - 1), j1 = clamp(Math.ceil(j(c[3])) + 1, 0, G.h - 1);
    gl.drawElements(gl.TRIANGLE_STRIP, (j1 - j0) * row, gl.UNSIGNED_INT, j0 * row * 4);
  }
  /** the four sides, west to north; the sun stands in the west-south-west */
  private edges(b: Block) {
    const gl = this.gl, u = this.use("side"), n = 1400, first = b === this.main;
    this.hang(u, [["uH", b.tex.h], ["uL", this.lake?.tex ?? b.tex.h]]);
    gl.uniform1f(u.uRise, 1);
    gl.uniform1f(u.uWet, first && this.lake && this.look.wall > 0.5 ? 1 : 0);
    gl.uniform3f(u.uAt, b.x0, b.z0, b.cell);
    gl.uniform1i(u.uN, n);
    // what the boreholes found in the valley at the cut: as deep as they say, its shape a guess
    gl.uniform4f(u.uLens, -0.1, 1.15, 97, 0);
    gl.bindVertexArray(this.none);
    const [x0, z0, x1, z1] = first ? this.crop : this.grown;
    for (const [l, shade, cut] of [[[x0, z0, x0, z1], 1, 0], [[x1, z0, x1, z1], 0.52, 0], [[x0, z0, x1, z0], 0.5, 0], [[x0, z1, x1, z1], 0.84, Math.abs(z1 - 2.199) < 0.004 ? 1 : 0]] as [Box, number, number][]) {
      gl.uniform4f(u.uLine2, ...l);
      gl.uniform1f(u.uShade, shade * (this.night ? 0.7 : 1));
      gl.uniform1f(u.uCutFace, first ? cut : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2);
    }
  }
  private draw1(name: string, ink: string, wide: number, o: { a?: number; from?: number; to?: number; dash?: [number, number, number]; behind?: number; lift?: number } = {}) {
    const l = this.lines[name];
    if (!l || (o.a ?? 1) <= 0.003) return;
    const gl = this.gl, u = this.use("line");
    gl.uniform2f(u.uSize, this.canvas.width / 2, this.canvas.height / 2);
    gl.uniform1f(u.uWide, wide * this.wide);
    gl.uniform1f(u.uLift, o.lift ?? 0.0005);
    const c = this.clip;
    gl.uniform4f(u.uClip, c[0], c[1], c[2], c[3]);
    gl.uniform3f(u.uDash, ...(o.dash ?? ([0, 1, 0] as [number, number, number])));
    gl.uniform2f(u.uRun, (o.from ?? 0) * l.long, (o.to ?? 1) * l.long);
    gl.bindVertexArray(l.v);
    const put = (alpha: number) => { gl.uniform4f(u.uInk, ...(this.ink[ink] as V3), alpha); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, l.n); };
    put(o.a ?? 1);
    // where a mountain stands in front, the line shows through it faintly
    if (o.behind) { gl.depthFunc(gl.GREATER); put(o.behind * (o.a ?? 1)); gl.depthFunc(gl.LEQUAL); }
  }
  /** a line with a thin margin of light paper on both sides, so that it reads on any ground */
  private cased(name: string, ink: string, wide: number, o: Parameters<Relief["draw1"]>[3] = {}) {
    this.draw1(name, "case", wide + 2.6, { ...o, a: (o.a ?? 1) * 0.72, behind: 0 });
    this.draw1(name, ink, wide, { ...o, lift: (o.lift ?? 0.0005) + 0.0003 });
  }
  render() {
    const gl = this.gl, L = this.look, m = this.main;
    this.frame();
    this.wide = (this.canvas.width / this.W) * (this.W < 768 ? 0.68 : 1);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    const t = this.page.map((c) => ((c / (1 + 0.26 * c)) * 1.1) ** (1 / 2.2));
    gl.clearColor(t[0], t[1], t[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!m) return;
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
    gl.disable(gl.DEPTH_TEST);
    const f = this.use("floor"), F = (this.night ? NIGHT : DAY).floor, S = this.south && L.south > 0.002 ? this.south : null;
    gl.uniform4f(f.uInk, F[0], F[1], F[2], F[3] * (1 - 0.6 * L.flat));
    const c = this.crop, e = (this.south?.cell ?? 0) * 0.51, bx = (this.grown = c.map((v, i) => (S ? mixed(v, S.box[i] + (i < 2 ? e : -e), L.south) : v)) as Box);
    gl.uniform4f(f.uBox, bx[0], bx[1], bx[2], bx[3]);
    gl.bindVertexArray(this.none);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.clip = S ? bx : [c[0] - 0.002, c[1] - 0.002, c[2] + 0.002, c[3] + 0.006];
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    this.land(m);
    if (S) this.land(S), this.edges(S);
    else this.edges(m);
    const dam = (this.shiguAt + 44) / (this.lines.river?.long ?? 1), held = L.wall * smooth(1835, 1880, this.level), flat = L.map;
    this.draw1("river", flat > 0.5 ? "lineW" : "jade", mixed(3.1, 2.5, L.south), { to: dam, a: 1 - held, behind: 0.32 });
    this.draw1("river", flat > 0.5 ? "lineW" : "jade", mixed(2.7, 2.2, L.south), { from: dam, behind: 0.32 });
    if (L.wall > 0.01 && this.wall) {
      const u = this.use("wall");
      gl.uniform1f(u.uUp, L.wall);
      gl.uniform1f(u.uShade, 0.9);
      gl.bindVertexArray(this.wall.v);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.wall.n);
    }
    if (this.level > RIVER - 22 && this.lake && L.wall > 0.5) {
      const u = this.use("lake");
      this.hang(u, [["uH", m.tex.h], ["uL", this.lake.tex]]);
      gl.uniform4f(u.uBox, ...m.box);
      gl.uniform4f(u.uCrop, ...this.crop);
      gl.bindVertexArray(this.none);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.depthMask(false);
    this.cased("spill", "shoal", 4.4, { to: this.spill, a: this.spill > 0 ? 1 : 0, behind: 0.25, lift: 0.0008 });
    this.cased("ren", "rust", 3.2, { to: L.ren, a: smooth(0, 0.04, L.ren), behind: 0.28, lift: 0.0008 });
    this.cased("askA", "rust", 3, { to: L.asks, a: smooth(0, 0.04, L.asks), dash: [2.4, 0.6, 0], lift: 0.002 });
    this.cased("askB", "rust", 3, { to: L.asks, a: smooth(0, 0.04, L.asks), dash: [2.4, 0.6, 0], lift: 0.002 });
    this.cased("drop", "drop", 3.6, { to: this.drop, a: this.drop > 0 ? 1 : 0, behind: 0.4, lift: 0.001 });
    this.draw1("post", "mark", 2, { to: L.post, a: smooth(0, 0.05, L.post), behind: 0.5 });
    this.draw1("sight", "mark", 1.5, { to: smooth(0.4, 1, L.post), a: smooth(0.4, 0.5, L.post), dash: [0.5, 0.55, 0], behind: 0.35 });
    this.draw1("drill", "mark", 3, { to: L.drill, a: smooth(0, 0.05, L.drill), lift: 0.002 });
    this.cased("clark", "clark", 3.2, { to: L.clark, a: smooth(0, 0.04, L.clark), behind: 0.3, lift: 0.0006 });
    this.cased("kong", "rust", 3.2, { to: L.kong, a: smooth(0, 0.04, L.kong), behind: 0.3, lift: 0.0006 });
    gl.depthMask(true);
  }
}

/** every setting of a pose, for a stage of this shape */
export function lookOf(pose: string, wide: boolean): Look {
  const [w, t] = LOOKS[pose];
  return { ...REST, ...w, ...(wide ? {} : t) };
}
export { clamp, ease, mixed, smooth };
