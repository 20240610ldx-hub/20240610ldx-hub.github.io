/**
 * The city's edge that opens the urban-agriculture study (views/HeatView.astro): first a model of
 * a town among its fields, then, as a satellite's scan line crosses it, the same ground measured,
 * one tile to a 30 m cell, each as high as it is hot. Farms press the tiles round them down; how
 * far, and where, is what the scroll changes.
 *
 * The town and the land are imagined (tools/heat/bake.py) and so is each tile's temperature; the
 * sizes of the effects are drawn to the study's own numbers (data/forms/heat.ts). WebGL2, no
 * library; the shaders are in heat.glsl.ts.
 */
import META from "../data/heat.json";
import { BOX, HOUSE, ahead, attributes, ball, camera, flesh, inflate, onScreen, program, rgb, sunView, whole, type Faces, type Prog, type Shaders, type V2, type V3 } from "./gl";
import * as GL from "./heat.glsl";

const { sx: SX, sz: SZ, nx: NX, nz: NZ, cell: CELL, farms: FARMS } = META;
/** world units to a kelvin; a tile's side is 0.08 */
const RISE = 0.085;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x: number) => ((x = clamp01(x)), x * x * (3 - 2 * x));

export interface View {
  eye: V3;
  at: V3;
  /** how far the scan has got; 1 is measured, 0 is the model */
  scan: number;
  /** farms at work round the city, 0..1 */
  farms: number;
  /** the farm under study: 0 is a field, 1 a farm, and how strongly either cools */
  swap: number;
  /** the houses round it and the crop on the field, standing on the measured ground, 0..1 */
  stand: number;
  /** rings running out from it, 0..1 */
  rings: number;
  /** residents, 0..1 */
  people: number;
  /** farms carried to hotter places, 0..1 */
  move: number;
  /** farmland given up for farms, 0..1 */
  convert: number;
}

const PLACES = ["v", "nor", "at", "up", "a", "who"];
const SHADERS: Shaders[] = [[GL.TILE_V, GL.TILE_F], [GL.TOWN_V, GL.TOWN_F], [GL.TOWN_V, GL.SUN_F], [GL.TREE_V, GL.TREE_F], [GL.TREE_V, GL.BARE_F], [GL.DOT_V, GL.DOT_F], [GL.ARC_V, GL.ARC_F], [GL.BEAM_V, GL.BEAM_F]].map(([v, f]) => [v, f, PLACES]);

export class HeatField {
  ready: Promise<void>;
  night = 0;
  time = 0;
  private gl: WebGL2RenderingContext;
  private pg: Record<"tile" | "town" | "sun" | "tree" | "bare" | "dot" | "arc" | "beam", Prog>;
  private vao: Record<string, { v: WebGLVertexArrayObject; n: number; inst?: number }> = {};
  private tex: Record<string, WebGLTexture> = {};
  private all = sunView(GL.SUN, [2, 0, 0.5], [15, 0.5, 9.5]);
  private S = this.all;
  private M = new Float32Array(16);
  private sunFbo: WebGLFramebuffer | null = null;
  private sunSize = 2048;
  private sunAt = "";
  private w = 1;
  private h = 1;
  private tone: Record<string, V3> = {};
  /** degrees against farmland before any farm cools it; what a cell is; whose it is */
  private base = new Float32Array(NX * NZ);
  private kind = new Uint8Array(0);
  private farm = new Uint8Array(0);
  /** per farm: how much of its cooling reaches each cell, at its old place and its new one */
  private near: { i: number; k: number }[][] = [];
  private moved: { i: number; k: number }[][] = [];
  /** how warm the ground is, on the whole, where a farm is set down */
  private there: number[] = [];
  /** how far up each owner's things are (heat.glsl.ts) */
  private show = new Float32Array(GL.OWNERS);
  /** how close a built cell is to open farmland, and to the farms that would replace it */
  private edge = new Float32Array(NX * NZ);
  private fringe = new Float32Array(NX * NZ);
  private state = new Float32Array(NX * NZ * 4);
  private lastState = "";
  private seed = 7;

  static async make(canvas: HTMLCanvasElement, colours: () => Record<string, string>) {
    if (typeof DecompressionStream === "undefined") return null;
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "low-power" });
    if (gl) await ahead(gl, SHADERS);
    return gl ? new HeatField(gl, colours, innerWidth < 768) : null;
  }
  private constructor(gl: WebGL2RenderingContext, private colours: () => Record<string, string>, private small: boolean) {
    this.gl = gl;
    this.recolour();
    const mk = (v: string, f: string) => program(gl, v, f, PLACES);
    this.pg = { tile: mk(GL.TILE_V, GL.TILE_F), town: mk(GL.TOWN_V, GL.TOWN_F), sun: mk(GL.TOWN_V, GL.SUN_F), tree: mk(GL.TREE_V, GL.TREE_F), bare: mk(GL.TREE_V, GL.BARE_F), dot: mk(GL.DOT_V, GL.DOT_F), arc: mk(GL.ARC_V, GL.ARC_F), beam: mk(GL.BEAM_V, GL.BEAM_F) };
    this.ready = this.load();
  }
  recolour() {
    const c = this.colours();
    for (const k in c) this.tone[k] = rgb(c[k]);
  }
  private rnd = () => ((this.seed = (this.seed * 16807) % 2147483647) / 2147483647);

  // ---------------------------------------------------------------- loading and building
  private buf(data: ArrayBufferView) {
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.gl.createBuffer());
    this.gl.bufferData(this.gl.ARRAY_BUFFER, data, this.gl.STATIC_DRAW);
  }
  private shape(name: string, n: number, fill: () => void, inst?: number) {
    const v = this.gl.createVertexArray() as WebGLVertexArrayObject;
    this.gl.bindVertexArray(v);
    fill();
    this.gl.bindVertexArray(null);
    this.vao[name] = { v, n, inst };
  }
  private async load() {
    const gl = this.gl, base = import.meta.env.BASE_URL.replace(/\/$/, "") + "/heat/";
    const pic = async (f: string) => {
      const i = new Image();
      i.src = base + f;
      await i.decode();
      return i;
    };
    const ints = (f: string) => whole(base + f).then((b) => new Int16Array(b));
    const [cells, town, trees, land, shade] = await Promise.all([inflate(base + "cells.gz"), inflate(base + "town.gz").then((b) => new Int16Array(b.buffer, b.byteOffset, b.byteLength >> 1)), ints("trees.bin"), pic("land.avif"), pic("shade.avif")]);
    const n = NX * NZ;
    for (let i = 0; i < n; i++) this.base[i] = (cells[i] / 255) * 20 - 8;
    this.kind = cells.slice(n, 2 * n);
    this.farm = cells.slice(2 * n, 3 * n);
    this.reach();

    const texture = (name: string, fill: () => void, min: number, mag: number = gl.LINEAR) => {
      gl.bindTexture(gl.TEXTURE_2D, (this.tex[name] = gl.createTexture() as WebGLTexture));
      fill();
      if (min === gl.LINEAR_MIPMAP_LINEAR) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
      for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
    };
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    texture("land", () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, land), gl.LINEAR_MIPMAP_LINEAR);
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    texture("ao", () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, shade), gl.LINEAR_MIPMAP_LINEAR);
    texture("cells", () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, NX, NZ, 0, gl.RGBA, gl.FLOAT, null), gl.NEAREST, gl.NEAREST);
    const N = (this.sunSize = this.small ? 1536 : 2048);
    texture("sun", () => gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, N, N), gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.sunFbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sunFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tex.sun, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    // the tiles: one solid, once for every cell
    const box = flesh(BOX);
    this.shape("tile", box.length / 6, () => {
      this.buf(box);
      attributes(gl, this.pg.tile, [["v", 3], ["nor", 3]]);
    }, n);
    // buildings: boxes in the town, gables in the villages, tunnels and barns on the farms
    const flat: number[] = [], gable: number[] = [], near: number[] = [];
    const owner = (x: number, z: number) => this.farm[Math.floor(z / CELL) * NX + Math.floor(x / CELL)] ?? 0;
    // where a farm goes, in whole cells, so that its things keep their places on the tiles
    const there = (k: number) => {
      const f = FARMS[k - 1];
      return f?.to ? [Math.round((f.to[0] - f.at[0]) / CELL) * CELL, Math.round((f.to[1] - f.at[1]) / CELL) * CELL] : null;
    };
    for (let i = 0; i < town.length; i += 7) {
      const [x, z, hw, hd, h, ang, kind] = META.town.map((k, j) => town[i + j] / k), who = kind === 2 ? owner(x, z) : 0, c = this.rnd(), to = there(who);
      (kind === 0 ? flat : gable).push(x, z, hw, hd, h, ang, kind + 10 * who, c);
      if (to) gable.push(x + to[0], z + to[1], hw, hd, h, ang, kind + 10 * (who + 11), c);
    }
    this.street(near);
    const solids = (name: string, faces: Faces, rows: number[]) => {
      const v = flesh(faces);
      this.shape(name, v.length / 6, () => {
        this.buf(v);
        attributes(gl, this.pg.town, [["v", 3], ["nor", 3]]);
        this.buf(new Float32Array(rows));
        attributes(gl, this.pg.town, [["at", 4], ["up", 4]], 1);
      }, rows.length / 8);
    };
    solids("town", BOX, flat);
    solids("gable", HOUSE, gable);
    solids("near", BOX, near);
    const dots = (name: string, rows: number[]) =>
      this.shape(name, rows.length / 5, () => {
        this.buf(new Float32Array(rows));
        attributes(gl, this.pg.dot, [["a", 4], ["mark", 1]]);
      });
    const wood: number[] = [], young: number[] = [];
    for (let i = 0; i < trees.length; i += 3) {
      const [x, z, r] = META.trees.map((k, j) => trees[i + j] / k), who = owner(x, z), c = this.rnd(), to = there(who);
      wood.push(x, z, r, c, who);
      if (to) wood.push(x + to[0], z + to[1], r, c, who + 11);
    }
    // the farms that take the fields: four young trees to a tile
    this.fringe.forEach((f, i) => {
      if (f) for (const [u, v] of [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]]) young.push(((i % NX) + u) * CELL, (Math.floor(i / NX) + v) * CELL, 0.0125 + 0.003 * this.rnd(), (i * 0.61803) % 1, 23);
    });
    const woods = (name: string, v: Float32Array, rows: number[]) =>
      this.shape(name, v.length / 6, () => {
        this.buf(v);
        attributes(gl, this.pg.tree, [["v", 3], ["nor", 3]]);
        this.buf(new Float32Array(rows));
        attributes(gl, this.pg.tree, [["a", 4], ["who", 1]], 1);
      }, rows.length / 5);
    woods("trees", ball(this.small ? 0 : 1), wood);
    woods("young", ball(0), young);
    this.residents(dots);
    this.shape("beam", 4, () => {});
    this.arcs();
  }

  /** the streets beside the farm under study, a house or two to a tile, and the crop that stands on
      it while it is a field: for the measured ground only */
  private street(out: number[]) {
    const [x0, z0] = FARMS[0].at, R = this.rnd;
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const c = j * NX + i, x = (i + 0.5) * CELL, z = (j + 0.5) * CELL, d = Math.hypot(x - x0, z - z0);
        if (this.farm[c] === 1)
          for (const v of [0.2, 0.5, 0.8]) out.push(x, (j + v) * CELL, CELL * 0.45, 0.0075, 0.014 + 0.004 * R(), 0, 4 + 250, R());
        // the blocks within the 480 m that the study measures
        if (this.kind[c] !== 1 || d > 1.62 || R() < 0.16) continue;
        const tall = 0.022 + 0.030 * R() + 0.05 * clamp01((this.base[c] - 3) / 4) * R();
        if (R() < 0.55) out.push(x, z, 0.019 + 0.010 * R(), 0.018 + 0.010 * R(), tall, 0, 240, R());
        else {
          const along = R() < 0.5, s = 0.018;
          for (const q of [-1, 1]) out.push(x + (along ? q * s : 0), z + (along ? 0 : q * s), along ? 0.010 : 0.026, along ? 0.026 : 0.010, tall * (0.75 + 0.5 * R()), 0, 240, R());
        }
      }
  }

  /** how far each farm's cooling reaches: falling in a straight line to nothing, as the study's curve does */
  private reach() {
    const CD = 0.72;
    const from = (cells: number[], r: number) => {
      const out: { i: number; k: number }[] = [];
      const [x0, z0] = [cells.reduce((s, i) => s + (i % NX), 0) / cells.length, cells.reduce((s, i) => s + Math.floor(i / NX), 0) / cells.length];
      const R = Math.ceil((r * 1.6 + CD) / CELL);
      for (let j = Math.max(0, Math.floor(z0 - R)); j < Math.min(NZ, z0 + R); j++)
        for (let i = Math.max(0, Math.floor(x0 - R)); i < Math.min(NX, x0 + R); i++) {
          let d = 1e9;
          for (const c of cells) d = Math.min(d, Math.hypot((c % NX) - i, Math.floor(c / NX) - j));
          const k = 1 - (d * CELL) / CD;
          if (k > 0) out.push({ i: j * NX + i, k });
        }
      return out;
    };
    FARMS.forEach((f, k) => {
      const mine: number[] = [];
      this.farm.forEach((v, i) => v === k + 1 && mine.push(i));
      this.near.push(from(mine, f.r));
      // one farm, one surface: its tiles lie nearly level
      const level = (cells: number[]) => cells.reduce((s, i) => s + this.base[i], 0) / cells.length;
      const own = level(mine);
      for (const i of mine) this.base[i] = own + (this.base[i] - own) * 0.12;
      if (!f.to) return void (this.there.push(0), this.moved.push([]));
      // the same shape, set down in its new place
      const di = Math.round((f.to[0] - f.at[0]) / CELL), dj = Math.round((f.to[1] - f.at[1]) / CELL);
      const new_ = mine.map((i) => i + di + dj * NX);
      this.there.push(level(new_));
      this.moved.push(from(new_, f.r));
    });
    // built cells by their distance to open farmland, for what is lost when the fields go
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const c = j * NX + i;
        if (this.kind[c] !== 1 && this.kind[c] !== 0) continue;
        const want = this.kind[c] === 1 ? 0 : 1;
        let d = 1e9;
        for (let v = -9; v <= 9; v++)
          for (let u = -9; u <= 9; u++) {
            const q = (j + v) * NX + i + u;
            if (i + u >= 0 && i + u < NX && j + v >= 0 && j + v < NZ && this.kind[q] === want) d = Math.min(d, Math.hypot(u, v));
          }
        const k = clamp01(1 - (d * CELL) / 0.72);
        if (want === 0) this.edge[c] = k;
        else this.fringe[c] = d < 5.5 ? 1 : 0;
      }
  }
  /** a thousand dots for the residents; the ones a farm cools by a tenth of a degree or more are blue */
  private residents(dots: (name: string, rows: number[]) => void) {
    const cool = new Float32Array(NX * NZ);
    for (const list of this.near) for (const { i, k } of list) if (this.kind[i] === 1) cool[i] = Math.max(cool[i], k);
    const homes: { x: number; z: number; c: number }[] = [];
    while (homes.length < 1000) {
      const x = this.rnd() * SX, z = this.rnd() * SZ, i = Math.floor(z / CELL) * NX + Math.floor(x / CELL);
      if (this.kind[i] !== 1 || this.base[i] < 2 || homes.some((h) => Math.hypot(h.x - x, h.z - z) < 0.055)) continue;
      homes.push({ x, z, c: cool[i] });
    }
    // 1.63% of them: sixteen of a thousand, those nearest the farms
    const line = homes.map((h) => h.c).sort((a, b) => b - a)[15];
    dots("people", homes.flatMap((h) => [h.x, h.z, 0, this.rnd(), h.c >= line ? 1 : 0]));
  }
  private arcs() {
    const out: number[] = [];
    for (const f of FARMS) {
      if (!f.to) continue;
      const n = 40, L = Math.hypot(f.to[0] - f.at[0], f.to[1] - f.at[1]);
      const p = Array.from({ length: n + 1 }, (_, i): V3 => {
        const t = i / n;
        return [f.at[0] + (f.to![0] - f.at[0]) * t, 0.16 + 0.55 * t + Math.sin(Math.PI * t) * L * 0.24, f.at[1] + (f.to![1] - f.at[1]) * t];
      });
      for (let i = 0; i < n; i++) for (const [s, e] of [[-1, 0], [1, 0], [-1, 1], [-1, 1], [1, 0], [1, 1]]) out.push(...p[i], ...p[i + 1], s, (i + e) / n, e);
    }
    this.shape("arcs", out.length / 9, () => {
      this.buf(new Float32Array(out));
      attributes(this.gl, this.pg.arc, [["a", 3], ["b", 3], ["k", 3]]);
    });
  }

  // ---------------------------------------------------------------- the field
  /** every tile's height, temperature and mark, for one moment of the story */
  private settle(v: View) {
    const key = [v.scan, v.farms, v.swap, v.stand, v.move, v.convert].map((x) => x.toFixed(4)).join();
    if (key === this.lastState) return;
    this.lastState = key;
    const S = this.state, n = NX * NZ;
    for (let i = 0; i < n; i++) {
      S[i * 4 + 1] = this.base[i] + this.edge[i] * 1.5 * v.convert - this.edge[i] * 0.35 * (1 - v.convert);
      S[i * 4 + 2] = this.fringe[i] * smooth(v.convert * 1.3 - ((i * 0.61803) % 1) * 0.3);
    }
    FARMS.forEach((f, k) => {
      // the first farm is the one looked at closely: a field first, which cools more, then a farm
      const first = k === 0, on = first ? 1 : v.farms;
      const cools = first ? 3.4 - 1.07 * v.swap : 2.1;
      const go = f.to ? smooth(v.move * 1.25 - (k / FARMS.length) * 0.25) : 0;
      for (const c of this.near[k]) S[c.i * 4 + 1] -= c.k * cools * on * (1 - go) * (this.kind[c.i] === 1 ? 1 : 0.25);
      for (const c of this.moved[k]) S[c.i * 4 + 1] -= c.k * 2.9 * go * (1 - v.convert);
      for (const c of this.near[k])
        if (this.farm[c.i] === k + 1) {
          // its own surface: a farm of this kind runs a little warmer than the field did
          S[c.i * 4 + 1] += first ? 0.25 * v.swap - 0.9 * (1 - v.swap) : 0;
          S[c.i * 4 + 2] = (first ? (v.swap - 0.5) * 2 || 0.02 : on) * (1 - go);
        }
      for (const c of this.moved[k])
        if (c.k > 0.999) {
          const on = go * (1 - v.convert);
          S[c.i * 4 + 2] = Math.max(S[c.i * 4 + 2], on);
          S[c.i * 4 + 1] += (this.there[k] - this.base[c.i]) * 0.88 * on;
        }
      this.show[k + 1] = (first ? v.swap : on) * (1 - go);
      this.show[k + 12] = go * (1 - v.convert);
    });
    this.show[23] = v.convert;
    this.show[24] = v.stand;
    this.show[25] = v.stand * (1 - v.swap);
    for (let i = 0; i < n; i++) {
      const x = ((i % NX) + 0.5) * CELL, z = (Math.floor(i / NX) + 0.5) * CELL;
      const g = smooth((v.scan * (SX + 5) - 1.6 - (x + (z - SZ / 2) * 0.16)) / 1.1);
      // the plate sinks to nothing at its rim, so that no wall shows
      const rim = smooth(x / 2) * smooth((SX - x) / 2) * smooth(z / 1.5) * smooth((SZ - z) / 1);
      S[i * 4] = Math.max(0.004, (S[i * 4 + 1] + 4.6) * RISE) * g * rim;
    }
    // how high a thing must be here to be sure of the sun, passed on from the sun's side
    const drop = (0.55 * CELL * GL.SUN[1]) / Math.hypot(GL.SUN[0], GL.SUN[2]);
    for (let j = NZ - 1; j >= 0; j--)
      for (let i = NX - 1; i >= 0; i--) {
        const c = (j * NX + i) * 4;
        let w = 0;
        if (i < NX - 1) w = Math.max(S[c + 4], S[c + 7] - drop);
        if (j < NZ - 1) w = Math.max(w, S[c + NX * 4], S[c + NX * 4 + 3] - drop);
        S[c + 3] = w;
      }
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.cells);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NX, NZ, gl.RGBA, gl.FLOAT, S);
  }
  /** the top of the ground at a place */
  height(x: number, z: number) {
    const i = Math.min(NZ - 1, Math.max(0, Math.floor(z / CELL))) * NX + Math.min(NX - 1, Math.max(0, Math.floor(x / CELL)));
    return this.state[i * 4];
  }

  // ---------------------------------------------------------------- drawing
  size(w: number, h: number, dpr: number) {
    const c = this.gl.canvas as HTMLCanvasElement;
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    [this.w, this.h] = [w, h];
  }
  project = (x: number, z: number, up = 0) => onScreen(this.M, [x, this.height(x, z) + up, z], this.w, this.h);

  /** what is drawn at a moment of the story */
  private standing(v: View) {
    const up = (a: number, b: number) => this.show.subarray(a, b).some((x) => x > 0.001), model = v.scan < 0.999;
    return {
      solids: [...(model ? ["town"] : []), ...(model || up(1, 23) ? ["gable"] : []), ...(up(24, 26) ? ["near"] : [])],
      woods: [...(model || up(1, 23) ? ["trees"] : []), ...(up(23, 24) ? ["young"] : [])],
    };
  }
  /** the models as the sun sees them: the whole town while it is drawn, and on the measured ground
      only what the reader looks at, so that a tree's shadow stays sharp */
  private cast(v: View, on: ReturnType<HeatField["standing"]>) {
    const wide = v.scan < 0.999, key = wide ? `${this.lastState}` : `${this.lastState} ${[...v.eye, ...v.at].map((x) => x.toFixed(3))}`;
    if (key === this.sunAt) return;
    this.sunAt = key;
    if (wide) this.S = this.all;
    else {
      const r = Math.min(6.5, Math.max(1.5, 0.46 * Math.hypot(...v.eye.map((x, i) => x - v.at[i]))));
      this.S = sunView(GL.SUN, [v.at[0] - r, 0, v.at[2] - r], [v.at[0] + r, 1, v.at[2] + r]);
    }
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sunFbo);
    gl.viewport(0, 0, this.sunSize, this.sunSize);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 3);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex.cells);
    for (const [P, list] of [[this.pg.sun, on.solids], [this.pg.bare, on.woods]] as const) {
      gl.useProgram(P.p);
      gl.uniformMatrix4fv(P.u.M, false, this.S);
      gl.uniform1f(P.u.scan, v.scan);
      gl.uniform1i(P.u.cells, 0);
      gl.uniform1fv(P.u["show[0]"], this.show);
      gl.uniform2f(P.u.centre, FARMS[0].at[0], FARMS[0].at[1]);
      for (const n of list) {
        gl.bindVertexArray(this.vao[n].v);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, this.vao[n].n, this.vao[n].inst ?? 0);
      }
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  draw(v: View, shift: V2, fov: number) {
    const gl = this.gl, T = this.tone, ready = !!this.vao.arcs;
    this.M = camera(v.eye, v.at, fov, this.w / this.h, shift[0], shift[1]);
    if (ready) this.settle(v);
    const on = this.standing(v);
    if (ready) this.cast(v, on);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(...T.paper, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!ready) return;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    const names = ["cells", "land", "ao", "sun"];
    names.forEach((n, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[n]);
    });
    const dpr = gl.drawingBufferWidth / this.w;
    const use = (p: Prog, o: Record<string, number | V3> = {}) => {
      const u = p.u;
      gl.useProgram(p.p);
      gl.uniformMatrix4fv(u.M, false, this.M);
      if (u.S) gl.uniformMatrix4fv(u.S, false, this.S);
      if (u["show[0]"]) gl.uniform1fv(u["show[0]"], this.show);
      if (u.view) gl.uniform2f(u.view, this.w, this.h);
      if (u.centre) gl.uniform2f(u.centre, FARMS[0].at[0], FARMS[0].at[1]);
      names.forEach((n, i) => u[n] && gl.uniform1i(u[n], i));
      const all: Record<string, number | V3> = { ...T, eye: v.eye, night: this.night, scan: v.scan, dpr, ...o };
      for (const n in all) {
        const l = u[n], x = all[n];
        if (!l) continue;
        if (typeof x === "number") gl.uniform1f(l, x);
        else gl.uniform3fv(l, x);
      }
    };
    const go = (n: string, mode: number = gl.TRIANGLES) => {
      const a = this.vao[n];
      gl.bindVertexArray(a.v);
      if (a.inst !== undefined) gl.drawArraysInstanced(mode, 0, a.n, a.inst);
      else gl.drawArrays(mode, 0, a.n);
    };
    // rings go out from the farm's edge to where its cooling ends, and start again
    const t = (this.time * 0.22) % 1;
    use(this.pg.tile, { ring: 0.36 + t * 0.95, ringOn: v.rings * Math.sin(Math.PI * t), steps: this.small ? 9 : 18, hush: v.people, models: v.scan >= 0.999 && on.solids.length + on.woods.length ? 1 : 0 });
    gl.enable(gl.CULL_FACE);
    go("tile");
    gl.disable(gl.CULL_FACE);
    use(this.pg.town, { hush: v.people });
    on.solids.forEach((n) => go(n));
    use(this.pg.tree, { hush: v.people });
    on.woods.forEach((n) => go(n));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    if (v.people > 0.001) {
      use(this.pg.dot, { people: v.people });
      go("people", gl.POINTS);
    }
    if (v.move > 0.001 && v.convert < 0.999) {
      gl.disable(gl.DEPTH_TEST);
      use(this.pg.arc, { reach: smooth(v.move * 1.1), width: 2.6, alpha: 0.95 * (1 - v.convert) });
      go("arcs");
      gl.enable(gl.DEPTH_TEST);
    }
    if (v.scan > 0.001 && v.scan < 0.999) {
      use(this.pg.beam);
      gl.bindVertexArray(this.vao.beam.v);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }
}
