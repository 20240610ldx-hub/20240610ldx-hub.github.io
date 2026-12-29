/**
 * The river landscape that opens the local-governance study (views/JourneyView.astro).
 *
 * After the reference's "Evidence from scaling agents" (studied 2026-12-21): ink-grey ground on
 * paper, a tiny walker, one accent, a line of text at a time, the camera carried by scroll. The
 * landscape and what happens on it are this study's own: the gorges and the plain are tied by one
 * river, a leader walks into each, builds, and walks out, and the camera stays on what was built.
 *
 * WebGL2, no library. The ground's shape, its ink and its contact shadows are baked
 * (tools/terrain/bake.py); the shaders are in terrain.glsl.ts. Drawn here: a city that rises under
 * one low sun and casts its shadow (a shadow map, redrawn only while it rises), cranes, bridges,
 * village houses, trees set down like the "moss dots" of ink landscapes, and the river's flow.
 */
import META from "../data/terrain.json";
import { adults } from "./figures";
import { BOX, HOUSE, ahead, attributes, camera, flesh, inflate, onScreen, program, rgb, sunView, type Faces, type Prog, type Shaders, type V2, type V3 } from "./gl";
import * as GL from "./terrain.glsl";

export type Key = {
  /** camera position and what it looks at, in world units (x east, y up, z south) */
  eye: V3;
  at: V3;
  /** 0..1 each: contour lines, the city's rise, building sites, metro lines, roads */
  contour?: number;
  city?: number;
  sites?: number;
  metro?: number;
  roads?: number;
};

const { sx: SX, sy: SZ, w: GW, h: GH, zmin, zmax, shade: SH } = META;
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (t: number) => t * t * (3 - 2 * t);

/** the two triangles of a ribbon's segment: which side, which end */
const QUAD = [[-1, 0], [1, 0], [-1, 1], [-1, 1], [1, 0], [1, 1]];

const TEXTURES = ["light", "tall", "shore", "ao", "sun"];

const PLACES = ["v", "nor", "at", "up", "kind"];
const SHADERS: Shaders[] = [[GL.GROUND_V, GL.GROUND_F, PLACES], [GL.LINE_V, GL.LINE_F, PLACES], [GL.BUILT_V, GL.BUILT_F, PLACES], [GL.BUILT_V, GL.SUN_F, PLACES], [GL.CRANE_V, GL.CRANE_F, PLACES], [GL.DOT_V, GL.DOT_F, PLACES]];

export class Terrain {
  ready: Promise<void>;
  /** by night: 1 */
  night = 0;
  /** seconds, for what moves by itself */
  time = 0;
  private gl: WebGL2RenderingContext;
  private hgt = new Float32Array(GW * GH);
  private pg: Record<"ground" | "line" | "built" | "sun" | "crane" | "dot", Prog>;
  private vao: Record<string, { v: WebGLVertexArrayObject; n: number; inst?: number }> = {};
  private tex: Record<string, WebGLTexture> = {};
  private sunFbo: WebGLFramebuffer | null = null;
  private sunSize = 2560;
  private sunAt = -1;
  private S = sunView(GL.SUN, [SH[0], 0, SH[1]], [SH[2], 0.75, SH[3]]);
  private M = new Float32Array(16);
  private w = 1;
  private h = 1;
  private roadMax = 1;
  private metroMax = 1;
  private villages: V2[] = [];
  private tone: Record<string, V3> = {};
  private seed = 5;

  static async make(canvas: HTMLCanvasElement, colours: () => Record<string, string>) {
    if (typeof DecompressionStream === "undefined") return null;
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "low-power" });
    if (gl) await ahead(gl, SHADERS);
    return gl ? new Terrain(gl, colours, innerWidth < 768 ? 2 : 1) : null;
  }

  /** `stride`: every how many grid points the mesh takes one; phones take fewer */
  private constructor(gl: WebGL2RenderingContext, private colours: () => Record<string, string>, private stride: number) {
    this.gl = gl;
    this.recolour();
    const mk = (v: string, f: string) => program(gl, v, f, PLACES);
    this.pg = {
      ground: mk(GL.GROUND_V, GL.GROUND_F),
      line: mk(GL.LINE_V, GL.LINE_F),
      built: mk(GL.BUILT_V, GL.BUILT_F),
      sun: mk(GL.BUILT_V, GL.SUN_F),
      crane: mk(GL.CRANE_V, GL.CRANE_F),
      dot: mk(GL.DOT_V, GL.DOT_F),
    };
    this.ready = this.load();
  }

  recolour() {
    const c = this.colours();
    for (const k in c) this.tone[k] = rgb(c[k]);
  }

  /** the ground's height at a point of the sheet (u, v in 0..1) */
  height(u: number, v: number) {
    const x = clamp01(u) * (GW - 1), y = clamp01(v) * (GH - 1);
    const i = Math.min(GW - 2, Math.floor(x)), j = Math.min(GH - 2, Math.floor(y));
    const a = x - i, b = y - j, H = this.hgt;
    return (H[j * GW + i] * (1 - a) + H[j * GW + i + 1] * a) * (1 - b) + (H[(j + 1) * GW + i] * (1 - a) + H[(j + 1) * GW + i + 1] * a) * b;
  }
  private on = (u: number, v: number): V3 => [u * SX, Math.max(0, this.height(u, v)), v * SZ];
  private rnd = () => ((this.seed = (this.seed * 16807) % 2147483647) / 2147483647);

  // ---------------------------------------------------------------- loading and building
  private buf(data: ArrayBufferView, target: number = this.gl.ARRAY_BUFFER) {
    this.gl.bindBuffer(target, this.gl.createBuffer());
    this.gl.bufferData(target, data, this.gl.STATIC_DRAW);
  }
  private attrs = (p: Prog, list: [string, number][], per = 0) => attributes(this.gl, p, list, per);
  private shape(name: string, n: number, fill: () => void, inst?: number) {
    const v = this.gl.createVertexArray() as WebGLVertexArrayObject;
    this.gl.bindVertexArray(v);
    fill();
    this.gl.bindVertexArray(null);
    this.vao[name] = { v, n, inst };
  }

  private async load() {
    const gl = this.gl;
    const base = import.meta.env.BASE_URL.replace(/\/$/, "") + "/terrain/";
    const pic = async (f: string) => {
      const i = new Image();
      i.src = base + f;
      await i.decode();
      return i;
    };
    const [raw, city, ink, shore, ao] = await Promise.all([
      inflate(base + "land.gz"),
      inflate(base + "city.gz"),
      pic("ink.avif"),
      pic("shore.avif"),
      pic("shade.avif"),
    ]);
    // each height, in thirteen bits, was stored as its step from left + up - corner, all low bytes first, then high
    const q = raw, n = GW * GH, col = new Int32Array(GW);
    for (let j = 0, k = 0; j < GH; j++)
      for (let i = 0, run = 0; i < GW; i++, k++) {
        const z = q[k] | (q[k + n] << 8);
        run += (z >>> 1) ^ -(z & 1);
        col[i] += run;
        this.hgt[k] = zmin + (col[i] / 8191) * (zmax - zmin);
      }
    const texture = (name: string, fill: () => void, min: number = gl.LINEAR) => {
      gl.bindTexture(gl.TEXTURE_2D, (this.tex[name] = gl.createTexture() as WebGLTexture));
      fill();
      if (min === gl.LINEAR_MIPMAP_LINEAR) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
    };
    const grey = (i: HTMLImageElement) => () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, i);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    texture("light", grey(ink), gl.LINEAR_MIPMAP_LINEAR);
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    texture("shore", grey(shore));
    texture("ao", grey(ao), gl.LINEAR_MIPMAP_LINEAR);
    texture("tall", () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, GW, GH, 0, gl.RED, gl.FLOAT, this.hgt));
    // the sun's picture of the city: depths, compared in hardware
    const N = (this.sunSize = this.stride > 1 ? 1536 : 2560);
    texture("sun", () => gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, N, N));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.sunFbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sunFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tex.sun, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.ground();
    this.roads();
    this.metro();
    this.flow();
    this.built(new Int16Array(city.buffer, city.byteOffset, city.byteLength >> 1));
    this.homes();
    this.trees(); // the last: draw() waits for it
  }

  private ground() {
    const st = this.stride, w = Math.floor((GW - 1) / st) + 1, h = Math.floor((GH - 1) / st) + 1;
    const v = new Float32Array(w * h * 3), ix = new Uint32Array((w - 1) * (h - 1) * 6);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) v.set([(i * st) / (GW - 1), (j * st) / (GH - 1), Math.max(-0.02, this.hgt[j * st * GW + i * st])], (j * w + i) * 3);
    let k = 0;
    for (let j = 0; j < h - 1; j++)
      for (let i = 0; i < w - 1; i++, k += 6) {
        const a = j * w + i;
        ix.set([a, a + w, a + 1, a + 1, a + w, a + w + 1], k);
      }
    this.shape("ground", ix.length, () => {
      this.buf(v);
      this.attrs(this.pg.ground, [["uv", 2], ["y", 1]]);
      this.buf(ix, this.gl.ELEMENT_ARRAY_BUFFER);
    });
  }

  /** lines through points in the world as ribbons; `start` is the distance each begins at */
  private ribbons(name: string, lines: { p: V3[]; start: number }[]) {
    const out: number[] = [];
    let max = 0;
    for (const { p, start } of lines) {
      let d = start;
      for (let i = 0; i < p.length - 1; i++) {
        const a = p[i], b = p[i + 1], e = d + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        for (const [s, end] of QUAD) out.push(...a, ...b, s, end ? e : d, end);
        d = e;
      }
      max = Math.max(max, d);
    }
    this.shape(name, out.length / 9, () => {
      this.buf(new Float32Array(out));
      this.attrs(this.pg.line, [["a", 3], ["b", 3], ["k", 3]]);
    });
    return max;
  }
  /** a line on the sheet, resampled finely enough to follow the ground */
  private drape(p: V2[], step = 0.035) {
    const o: V3[] = [];
    for (let i = 0; i < p.length - 1; i++) {
      const n = Math.max(1, Math.ceil(Math.hypot((p[i + 1][0] - p[i][0]) * SX, (p[i + 1][1] - p[i][1]) * SZ) / step));
      for (let k = 0; k < n; k++) o.push(this.on(p[i][0] + ((p[i + 1][0] - p[i][0]) * k) / n, p[i][1] + ((p[i + 1][1] - p[i][1]) * k) / n));
    }
    o.push(this.on(...p[p.length - 1]));
    return o;
  }
  private curve(p: V2[], n = 10) {
    const o: V2[] = [];
    for (let i = 0; i < p.length - 1; i++) {
      const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
      for (let k = 0; k < n; k++) {
        const t = k / n;
        o.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as V2);
      }
    }
    return [...o, p[p.length - 1]];
  }
  private roads() {
    const s = META.seat;
    const lines = (META.roads as { d: number; p: number[] }[]).map((r) => {
      const p: V2[] = [];
      for (let i = 0; i < r.p.length; i += 2) p.push([r.p[i], r.p[i + 1]]);
      this.villages.push(p[p.length - 1]);
      return { p: this.drape(p), start: Math.hypot((p[0][0] - s[0]) * SX, (p[0][1] - s[1]) * SZ) * 1.15 };
    });
    this.roadMax = this.ribbons("roads", lines);
  }
  private metro() {
    const L: V2[][] = [
      [[0.575, 0.40], [0.62, 0.42], [0.665, 0.455], [0.70, 0.50], [0.74, 0.60], [0.80, 0.74], [0.86, 0.80]],
      [[0.60, 0.66], [0.64, 0.60], [0.69, 0.555], [0.75, 0.50], [0.80, 0.44], [0.86, 0.36]],
      [[0.655, 0.30], [0.662, 0.42], [0.68, 0.53], [0.685, 0.66], [0.70, 0.82]],
    ];
    this.metroMax = this.ribbons("metro", L.map((p, i) => ({ p: this.drape(this.curve(p)), start: i * 1.2 })));
  }
  /** the current: short strokes along the river, in lanes (a lane's number is hundreds of its distance) */
  private flow() {
    const R = this.curve(META.river as V2[], 4);
    const half = (u: number) => 0.1 + 0.15 * ease(clamp01((u - 0.4) / 0.22));
    const lanes = [-0.62, -0.42, -0.2, 0.02, 0.24, 0.44, 0.64].map((o, k) => ({
      start: k * 100,
      p: R.map(([u, v], i): V3 => {
        const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)];
        const x = (b[0] - a[0]) * SX, z = (b[1] - a[1]) * SZ, l = Math.hypot(x, z) || 1, h = half(u) * (o + 0.05 * Math.sin(i * 0.31 + k * 2));
        return [u * SX - (z / l) * h, 0, v * SZ + (x / l) * h];
      }),
    }));
    this.ribbons("flow", lanes);
  }

  /** rows of x, z, half width, half depth, height, angle, foot, delay, kind */
  private solids(name: string, faces: Faces, rows: number[]) {
    const f = flesh(faces);
    const fill = () => {
      this.buf(f);
      this.attrs(this.pg.built, [["v", 3], ["nor", 3]]);
      this.buf(new Float32Array(rows));
      this.attrs(this.pg.built, [["at", 4], ["up", 4], ["kind", 1]], 1);
    };
    this.shape(name, f.length / 6, fill, rows.length / 9);
  }
  /** the city as bake.py laid it out: buildings, sites with their cranes, bridges */
  private built(c: Int16Array) {
    const rnd = this.rnd, boxes: number[] = [], cables: { p: V3[]; start: number }[] = [], sites: V2[] = [], lots: V2[] = [];
    for (let i = 0; i < c.length; i += 7) {
      const [x, z, hw, hd, h, ang, kind] = META.city.map((k, j) => c[i + j] / k);
      const late = rnd();
      if (kind === 2) boxes.push(x, z, hw, hd, 0.008, ang, 0.046, 0.3, 0);
      else if (kind === 3) {
        // a pylon is a pair of posts with the deck between them, and its stays
        const cs = Math.cos(ang), sn = Math.sin(ang);
        for (const o of [-0.021, 0.021]) boxes.push(x - sn * o, z + cs * o, 0.006, 0.0045, h, ang, 0.0001, 0.3, 0);
        for (const o of [-0.02, 0.02])
          for (const e of [-1, 1])
            for (let k = 1; k <= 7; k++) {
              const r = e * k * 0.0195;
              cables.push({ start: 0, p: [[x - sn * o, h * (1 - (7 - k) * 0.055), z + cs * o], [x + cs * r - sn * o, 0.054, z + sn * r + cs * o]] });
            }
      } else {
        boxes.push(x, z, hw, hd, h, ang, 0, late, kind);
        if (kind === 1) sites.push([x, z]);
        else if (rnd() < 0.5) lots.push([x, z]);
      }
    }
    this.solids("city", BOX, boxes);
    this.ribbons("cables", cables);

    // five hundred dots for five thousand sites: the lots at work, then lots among the rest
    for (let i = lots.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [lots[i], lots[j]] = [lots[j], lots[i]];
    }
    this.dots("sites", [...sites, ...lots].slice(0, 500).flatMap(([x, z]) => [x, 0.05, z, rnd(), 0]));

    // cranes over the sites: mast, jib and counter-jib, two ties, hook, counterweight
    const strokes = [[0, 0, 0, 1.06], [-0.3, 0.94, 0.86, 0.94], [0, 1.06, 0.62, 0.945], [0, 1.06, -0.27, 0.945], [0.58, 0.94, 0.58, 0.6], [-0.29, 0.94, -0.29, 0.86], [-0.24, 0.94, -0.24, 0.86]];
    const v = strokes.flatMap(([ax, ay, bx, by]) => QUAD.flatMap(([sd, end]) => [ax, ay, 0, bx, by, 0, sd, end]));
    const at = sites.slice(0, 120).flatMap(([x, z]) => [x, z, 0.15 + rnd() * 0.16, rnd() * 6.28]);
    const fill = () => {
      this.buf(new Float32Array(v));
      this.attrs(this.pg.crane, [["a", 3], ["b", 3], ["k", 2]]);
      this.buf(new Float32Array(at));
      this.attrs(this.pg.crane, [["at", 4]], 1);
    };
    this.shape("cranes", v.length / 8, fill, at.length / 4);
  }
  /** the villages at the ends of the roads, and the county seat: small houses along the slope */
  private homes() {
    const rnd = this.rnd, rows: number[] = [];
    const settle = (u: number, v: number, n: number, spread: number) => {
      const e = 0.004, gx = this.height(u + e, v) - this.height(u - e, v), gz = this.height(u, v + (e * SX) / SZ) - this.height(u, v - (e * SX) / SZ);
      const along = Math.atan2(gx, -gz), c = Math.cos(along), s = Math.sin(along);
      const put: V2[] = [];
      for (let t = 0; t < n * 14 && put.length < n; t++) {
        const a = (rnd() + rnd() - 1) * spread, b = (rnd() + rnd() - 1) * spread * 0.55;
        const x = u * SX + a * c - b * s, z = v * SZ + a * s + b * c, y = this.height(x / SX, z / SZ);
        if (y < 0.015 || put.some(([p, q]) => Math.hypot(p - x, q - z) < 0.034)) continue;
        put.push([x, z]);
        rows.push(x, z, 0.013 + rnd() * 0.007, 0.0085 + rnd() * 0.003, 0.018 + rnd() * 0.008, along + (rnd() - 0.5) * 0.35, y - 0.004, 0, 0);
      }
    };
    for (const [u, v] of this.villages) settle(u, v, 6 + Math.floor(rnd() * 6), 0.13);
    settle(META.seat[0], META.seat[1], 54, 0.42);
    this.solids("homes", HOUSE, rows);
  }
  private dots(name: string, d: number[]) {
    this.shape(name, d.length / 5, () => {
      this.buf(new Float32Array(d));
      this.attrs(this.pg.dot, [["a", 3], ["r", 2]]);
    });
  }
  /** trees: in woods on the gentler slopes, scattered on the plain, none on water */
  private trees() {
    const rnd = this.rnd, d: number[] = [], want = this.stride > 1 ? 11000 : 26000;
    const wood = (x: number, z: number) => Math.sin(x * 2.1 + Math.sin(z * 1.7) * 1.4) * Math.sin(z * 2.6 + Math.sin(x * 1.3) * 1.2) * 0.5 + Math.sin(x * 6.3 + z * 4.1) * Math.sin(z * 7.7 - x * 3.2) * 0.35;
    for (let t = 0; t < want * 9 && d.length / 5 < want; t++) {
      const u = 0.03 + rnd() * 0.94, v = 0.05 + rnd() * 0.92, y = this.height(u, v);
      if (y < 0.0008) continue;
      const e = 0.003, slope = Math.hypot(this.height(u + e, v) - this.height(u - e, v), this.height(u, v + e * 2) - this.height(u, v - e * 2)) / (2 * e * SX);
      const hill = u < 0.6 && y > 0.03;
      if (!hill && rnd() > 0.1) continue;
      if (hill && (slope > 1.25 || rnd() > 0.05 + 0.95 * clamp01(wood(u * SX, v * SZ) * 2.2 + 0.1))) continue;
      const r = 0.0055 + rnd() * rnd() * 0.0075;
      d.push(u * SX, y + r * 0.45, v * SZ, 0, r);
    }
    this.dots("trees", d);
  }

  // ---------------------------------------------------------------- drawing
  size(w: number, h: number, dpr: number) {
    const c = this.gl.canvas as HTMLCanvasElement;
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    [this.w, this.h] = [w, h];
  }

  /** where a point of the sheet, `up` above the ground, falls on screen; null if behind */
  project(u: number, v: number, up = 0): { x: number; y: number; w: number } | null {
    const p = this.on(u, v);
    return onScreen(this.M, [p[0], p[1] + up, p[2]], this.w, this.h);
  }

  /** the city as the sun sees it; this only needs doing again while it is rising */
  private cast(rise: number) {
    if (Math.abs(rise - this.sunAt) < 1e-4) return;
    this.sunAt = rise;
    const gl = this.gl, P = this.pg.sun, city = this.vao.city;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sunFbo);
    gl.viewport(0, 0, this.sunSize, this.sunSize);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    if (rise > 0.001) {
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 3);
      gl.useProgram(P.p);
      gl.uniformMatrix4fv(P.u.M, false, this.S);
      gl.uniform1f(P.u.rise, rise);
      gl.bindVertexArray(city.v);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, city.n, city.inst ?? 0);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  draw(k: Required<Key>, shift: V2, fov: number) {
    const gl = this.gl, T = this.tone;
    // never inside the hill
    const eye: V3 = [...k.eye];
    eye[1] = Math.max(eye[1], this.height(eye[0] / SX, eye[2] / SZ) + 0.25);
    this.M = camera(eye, k.at, fov, this.w / this.h, shift[0], shift[1]);
    const built = !!this.vao.trees;
    if (built) this.cast(k.city);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(...T.paper, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!built) return;
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    TEXTURES.forEach((n, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[n]);
    });
    const use = (p: Prog, o: Record<string, number | V3> = {}) => {
      const u = p.u;
      gl.useProgram(p.p);
      gl.uniformMatrix4fv(u.M, false, this.M);
      if (u.S) gl.uniformMatrix4fv(u.S, false, this.S);
      if (u.fog) gl.uniform2f(u.fog, 3.4, 9.5);
      if (u.view) gl.uniform2f(u.view, this.w, this.h);
      TEXTURES.forEach((n, i) => u[n] && gl.uniform1i(u[n], i));
      const all: Record<string, number | V3> = { paper: T.paper, ink: T.ink, eye, time: this.time, night: this.night, rise: k.city, ...o };
      for (const n in all) {
        const l = u[n], v = all[n];
        if (!l) continue;
        if (typeof v === "number") gl.uniform1f(l, v);
        else gl.uniform3fv(l, v);
      }
    };
    const go = (n: string, mode: number = gl.TRIANGLES) => {
      const a = this.vao[n];
      gl.bindVertexArray(a.v);
      if (a.inst !== undefined) gl.drawArraysInstanced(mode, 0, a.n, a.inst);
      else gl.drawArrays(mode, 0, a.n);
    };
    use(this.pg.ground, { contour: k.contour, water: T.sky });
    gl.bindVertexArray(this.vao.ground.v);
    gl.drawElements(gl.TRIANGLES, this.vao.ground.n, gl.UNSIGNED_INT, 0);
    if (k.city > 0.001) {
      use(this.pg.built, { clay: T.clay, works: k.sites });
      go("city");
    }
    use(this.pg.built, { clay: T.clay, works: 0, rise: 1 });
    go("homes");

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    const line = (name: string, o: Record<string, number | V3>) => {
      use(this.pg.line, { lift: 0.012, tallness: 1, reach: 1e6, alpha: 1, mode: 0, ...o });
      go(name);
    };
    const dpr = gl.drawingBufferWidth / this.w;
    const dots = (name: string, show: number, tree: number) => {
      use(this.pg.dot, { show, tree, size: 6.4 * dpr, scale: gl.drawingBufferHeight / Math.tan(fov / 2), colour: T.clay });
      go(name, gl.POINTS);
    };
    line("flow", { colour: T.sky, width: 1.1, alpha: 0.5, mode: 2, lift: 0.004 });
    dots("trees", 1, 1);
    if (k.metro > 0.001) line("metro", { reach: this.metroMax * k.metro, colour: T.sky, width: 2.4, mode: 1 });
    if (k.roads > 0.001) line("roads", { reach: this.roadMax * k.roads, colour: T.clay, width: 1.7 });
    if (k.city > 0.02) line("cables", { colour: T.ink, width: 0.7, alpha: 0.75, tallness: 1 - (1 - Math.min(1, Math.max(0, k.city * 1.7 - 0.21))) ** 3, lift: 0 });
    if (k.sites > 0.001) {
      // each dot stands for ten sites, and none may hide behind a roof
      gl.disable(gl.DEPTH_TEST);
      dots("sites", k.sites, 0);
      gl.enable(gl.DEPTH_TEST);
      use(this.pg.crane, { rise: k.sites, width: 1.05, alpha: Math.min(1, k.sites * 2), colour: T.clay });
      go("cranes");
    }
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }
}

/** a figure from the silhouette sheets as an SVG path, feet at (0, 0), one unit tall */
export function figurePath(i: number) {
  const k = adults()[i];
  let d = "";
  for (const L of k.loops) {
    for (let a = 0; a < L.length; a += 2) d += `${a ? "L" : "M"}${(L[a] / k.h).toFixed(3)} ${(-L[a + 1] / k.h).toFixed(3)}`;
    d += "Z";
  }
  return d;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** the state between two keys; cameras move on a slow curve through their neighbours */
export function between(keys: Key[], at: number): Required<Key> {
  const i = Math.max(0, Math.min(keys.length - 2, Math.floor(at)));
  const t = ease(clamp01(at - i));
  const A = keys[i], B = keys[i + 1];
  const v = (p: V3, q: V3): V3 => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
  const s = (n: "contour" | "city" | "sites" | "metro" | "roads") => lerp(A[n] ?? 0, B[n] ?? 0, t);
  return { eye: v(A.eye, B.eye), at: v(A.at, B.at), contour: s("contour"), city: s("city"), sites: s("sites"), metro: s("metro"), roads: s("roads") };
}
