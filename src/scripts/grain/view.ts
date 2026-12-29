/** Draws the pole, the grain and the wall. It is told the year, where the pad stands and where the eye is; it knows nothing
 *  of the page. Lengths are degrees of latitude. */
import { attributes, camera, cross, sub, unit, type Prog, type V3 } from "../gl";
import { DEEP, NX, SIZE, STEP, WIDE, X0, type Heap } from "./heap";
import { BACK, BACK_V, BLACK, BLUR, BULK, BULK_V, CAST_V, COAL, COAL_V, DOTS_V, FULL, GRAIN, GRAIN_V, PAINT, PAINT_V, PLASTER, POLE, POLE_V, RELIEF, REST, REST_V } from "./glsl";

export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const mixed = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** x, y: the point of the pole in the middle of the picture; w: how many degrees the picture is wide; how far above and to the side the eye is */
export interface Eye { x: number; y: number; w: number; pitch: number; yaw: number }
/** words painted on the wall: a picture of them, its corners there (below left, below right, above left, above right), and how far the brush has come */
export interface Sign { t: WebGLTexture; at: number[]; on: number; off: number }

export const WALL = -2.05, FLOOR = -6.7, BASE = -1.0, ENDS: [number, number] = [16.7, 48.9], FOV = 0.44;
const RIM = WIDE + 0.15, WALLS: [number, number, number, number] = [11, -7.6, 44, 22], SHADE: [number, number, number, number] = [12, -7, 42, 18];
const NODES = [18.5, 22.7, 27.3, 32.1, 36.9, 41.6, 46.3, 99];
const SLOTS = { wall: 0, shade: 1, leaf: 2, top: 3, mark: 4, words: 5, noise: 6 };

export class View {
  gl: WebGL2RenderingContext;
  canvas: HTMLCanvasElement;
  heap: Heap;
  W = 1;
  H = 1;
  px = 1;
  time = 0;
  night = 0;
  eye: Eye = { x: 33, y: 1.4, w: 35, pitch: 0.27, yaw: 0 };
  /** the pad's latitude, the foot of the staff (latitude, height off the ground), and the tilt of the pole */
  pad = 32.8;
  foot: [number, number] = [32.8, 0];
  tilt = 0;
  /** the hour: 0 early, 1 late in the afternoon */
  hour = 0.35;
  private sun: V3 = [0, 0, 1];
  private light: V3 = [1, 1, 1];
  signs: Sign[] = [];
  /** between these two heights on the wall the shadow of the bamboo ends */
  shade: [number, number] = [90, 100];
  /** lines drawn on the wall by hand, each with its colour and the year it has come to */
  lines: { mesh: { v: WebGLVertexArrayObject; n: number }; ink: V3; chalk: V3; upto: number }[] = [];
  M = new Float32Array(16);
  at: V3 = [0, 0, 1];
  private P: Record<string, Prog> = {};
  private T: Record<string, WebGLTexture> = {};
  private V: Record<string, { v: WebGLVertexArrayObject; n: number }> = {};
  private balls: { v: WebGLVertexArrayObject; n: number }[] = [];
  private kernels: WebGLBuffer;
  private near = new Float32Array(SIZE * 60000);
  private loose = spill();
  private shown = 0;
  private masks: { f: WebGLFramebuffer; t: WebGLTexture }[] = [];
  private stale = true;
  private cast = "";

  /** null where there is no WebGL2 */
  static async make(canvas: HTMLCanvasElement, heap: Heap, ends: [string, string]) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
    return gl ? new View(gl, canvas, heap, ends, await programs(gl)) : null;
  }
  private constructor(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, heap: Heap, ends: [string, string], made: Record<string, Prog>) {
    this.gl = gl;
    this.canvas = canvas;
    this.heap = heap;
    this.P = made;
    this.kernels = gl.createBuffer()!;
    this.V.full = this.mesh([-1, -1, 3, -1, -1, 3], [["p", 2]], "back");
    this.V.quad = this.mesh(strip(16, 6).map((v, i) => (i % 2 ? v / 2 + 0.5 : v)), [["q", 2]], "paint");
    this.V.pole = this.mesh(pole(), [["q", 3], ["n", 3], ["a", 3]], "pole");
    this.V.rest = this.mesh(rest(), [["q", 3], ["n", 3], ["a", 3]], "rest");
    this.V.bulk = this.mesh(strip(360, 7), [["q", 2]], "bulk");
    for (const cuts of [0, 1, 2]) this.balls.push(this.ball(cuts));
    this.T.top = this.texture(NX, 1, gl.R16F, gl.RED, gl.FLOAT, null, false);
    for (let i = 0; i < 2; i++) {
      const t = this.texture(1344, 576, gl.R8, gl.RED, gl.UNSIGNED_BYTE, null, false), f = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      this.masks.push({ f, t });
    }
    this.T.noise = this.cloud();
    this.T.leaf = this.picture(foliage(), true);
    this.T.mark = this.picture(brand(ends), false);
    this.plaster();
  }

  // ---- making things
  /** burn the marks in again, now that the right type has come */
  rebrand(ends: [string, string]) {
    this.gl.deleteTexture(this.T.mark);
    this.T.mark = this.picture(brand(ends), false);
  }
  private mesh(d: number[] | Float32Array, list: [string, number][], prog: string) {
    const gl = this.gl, v = gl.createVertexArray()!, stride = list.reduce((s, [, n]) => s + n, 0), a = d instanceof Float32Array ? d : new Float32Array(d);
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    attributes(gl, this.P[prog], list);
    return { v, n: a.length / stride };
  }
  private ball(cuts: number) {
    const gl = this.gl, { points, faces } = sphere(cuts), v = gl.createVertexArray()!;
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.kernels);
    attributes(gl, this.P.grain, [["aP", 3], ["aQ", 3]], 1);
    return { v, n: faces.length };
  }
  private texture(w: number, h: number, inner: number, format: number, type: number, data: ArrayBufferView | null, repeat: boolean) {
    const gl = this.gl, t = gl.createTexture()!, e = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, data);
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, e], [gl.TEXTURE_WRAP_T, e]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    return t;
  }
  /** a canvas as a texture, one channel, with its smaller sizes */
  picture(c: HTMLCanvasElement, repeat: boolean) {
    const gl = this.gl, t = gl.createTexture()!, e = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE, any = gl.getExtension("EXT_texture_filter_anisotropic");
    gl.activeTexture(gl.TEXTURE0 + 7);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, e], [gl.TEXTURE_WRAP_T, e]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    if (any) gl.texParameterf(gl.TEXTURE_2D, any.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }
  /** a tile of smooth noise. r: one size of cell; g: four sizes together */
  private cloud() {
    const gl = this.gl, n = 256, px = new Uint8Array(n * n * 4).fill(255);
    let s = 1949;
    const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff), g = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) px[i * 4] = r() * 255;
    [16, 32, 64, 128].forEach((c, k) => {
      const q = Float32Array.from({ length: c * c }, r), amp = 0.53 / 2 ** k;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const X = (x / n) * c, Y = (y / n) * c, i = Math.floor(X), j = Math.floor(Y), a = smooth(0, 1, X - i), b = smooth(0, 1, Y - j), at = (u: number, v: number) => q[((j + v) % c) * c + ((i + u) % c)];
        g[y * n + x] += amp * mixed(mixed(at(0, 0), at(1, 0), a), mixed(at(0, 1), at(1, 1), a), b);
      }
    });
    g.forEach((v, i) => (px[i * 4 + 1] = v * 255));
    const t = this.texture(n, n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, px, true), any = gl.getExtension("EXT_texture_filter_anisotropic");
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (any) gl.texParameterf(gl.TEXTURE_2D, any.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }
  /** the wall, made in two passes: first its relief, then its colours in the light */
  private plaster() {
    const gl = this.gl, w = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), h = Math.round((w * WALLS[3]) / WALLS[2]), f = gl.createFramebuffer()!;
    const made = () => this.texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null, false), relief = made(), wall = made();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.viewport(0, 0, w, h);
    for (const [name, to] of [["relief", relief], ["plaster", wall]] as const) {
      const p = this.P[name];
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to, 0);
      gl.useProgram(p.p);
      gl.uniform4fv(p.u.uBox, WALLS);
      this.tex(SLOTS.noise, this.T.noise);
      gl.uniform1i(p.u.uDust, SLOTS.noise);
      if (to === wall) this.tex(7, relief), gl.uniform1i(p.u.uRelief, 7);
      gl.bindVertexArray(this.V.full.v);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.deleteProgram(p.p);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(f);
    gl.deleteTexture(relief);
    this.tex(SLOTS.wall, wall);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
    this.T.wall = wall;
  }
  /** strokes of charcoal or chalk: from, to, half their width, and the year in which each was made */
  strokes(list: [number, number, number, number, number, number][], ink: V3, chalk: V3) {
    const d: number[] = [];
    let run = 0;
    for (const [x0, y0, x1, y1, w, year] of list) {
      const l = Math.hypot(x1 - x0, y1 - y0) || 1, n = [(-(y1 - y0) / l) * w, ((x1 - x0) / l) * w], c = (x: number, y: number, s: number, r: number) => [x + n[0] * s, y + n[1] * s, year, r, s];
      const [p, q, r, s] = [c(x0, y0, -1, run), c(x0, y0, 1, run), c(x1, y1, -1, run + l), c(x1, y1, 1, run + l)];
      d.push(...p, ...r, ...q, ...q, ...r, ...s);
      run += l * 1.37 + 0.3;
    }
    const o = { mesh: this.mesh(d, [["q", 3], ["a", 2]], "coal"), ink, chalk, upto: 0 };
    this.lines.push(o);
    return o;
  }

  size(W: number, H: number, dpr: number) {
    this.W = W;
    this.H = H;
    this.px = dpr;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
  }
  /** the grain has changed: hand it over */
  fresh() {
    this.stale = true;
  }

  // ---- where things are
  aim(e = this.eye) {
    const { W, H } = this, a = W / H, far = e.w / a / 2 / Math.tan(FOV / 2), look: V3 = [e.x, e.y, 0];
    const d: V3 = [Math.sin(e.yaw) * Math.cos(e.pitch), Math.sin(e.pitch), Math.cos(e.yaw) * Math.cos(e.pitch)];
    const eye: V3 = [look[0] + d[0] * far, look[1] + d[1] * far, look[2] + d[2] * far];
    const f = unit(sub(look, eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), t = Math.tan(FOV / 2);
    return { eye, M: camera(eye, look, FOV, a, 0, 0, Math.max(0.3, far * 0.2), far * 4 + 30), plane: { f, r: r.map((v) => v * t * a) as V3, u: u.map((v) => v * t) as V3 } };
  }
  /** a point of the world on the screen, in CSS pixels */
  screen(p: V3, M: ArrayLike<number> = this.M) {
    const c = [0, 1, 3].map((r) => M[r] * p[0] + M[4 + r] * p[1] + M[8 + r] * p[2] + M[12 + r]);
    return { x: (c[0] / c[2] / 2 + 0.5) * this.W, y: (0.5 - c[1] / c[2] / 2) * this.H };
  }
  /** the point of an upright plane (the wall unless told otherwise) seen at a place on the screen */
  onWall(x: number, y: number, e = this.eye, z = WALL): [number, number] {
    const { eye, plane } = this.aim(e), a = (x / this.W) * 2 - 1, b = 1 - (y / this.H) * 2, d = [0, 1, 2].map((i) => plane.f[i] + plane.r[i] * a + plane.u[i] * b), t = (z - eye[2]) / d[2];
    return [eye[0] + d[0] * t, eye[1] + d[1] * t];
  }
  /** a point given on the level pole, where it is now that the pole tips */
  onPole(p: V3): V3 {
    const c = Math.cos(this.tilt), s = Math.sin(this.tilt), dx = p[0] - this.pad, dy = p[1] - BASE;
    return [this.pad + dx * c - dy * s, BASE + dx * s + dy * c, p[2]];
  }

  // ---- drawing
  private use(name: string) {
    const gl = this.gl, p = this.P[name], u = p.u;
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(u.uM, false, this.M);
    gl.uniform3fv(u.uEye, this.at);
    gl.uniform4f(u.uPole, this.pad, BASE, Math.cos(this.tilt), Math.sin(this.tilt));
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1f(u.uNight, this.night);
    gl.uniform2fv(u.uLeafTop, this.shade);
    gl.uniform4fv(u.uBox, WALLS);
    gl.uniform4fv(u.uWin, SHADE);
    gl.uniform3fv(u.SUN, this.sun);
    gl.uniform3fv(u.uSunlight, this.light);
    const s: [string, number][] = [["uWall", SLOTS.wall], ["uShade", SLOTS.shade], ["uLeaf", SLOTS.leaf], ["uTop", SLOTS.top], ["uMark", SLOTS.mark], ["uWords", SLOTS.words], ["uNoise", SLOTS.noise]];
    for (const [k, i] of s) if (u[k] !== undefined) gl.uniform1i(u[k], i);
    return p;
  }
  private put(o: { v: WebGLVertexArrayObject; n: number }) {
    this.gl.bindVertexArray(o.v);
    this.gl.drawArrays(this.gl.TRIANGLES, 0, o.n);
  }
  private tex(slot: number, t: WebGLTexture) {
    this.gl.activeTexture(this.gl.TEXTURE0 + slot);
    this.gl.bindTexture(this.gl.TEXTURE_2D, t);
  }
  /** only the kernels in the picture are handed on, but all of them throw shadows on a wide view */
  private hand() {
    const gl = this.gl, { out, count } = this.heap, half = this.eye.w / 2 + 1.2 + Math.abs(this.eye.yaw) * 3, a = this.eye.x - half, b = this.eye.x + half;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.kernels);
    if (this.eye.w > 30) {
      this.near.set(out.subarray(0, count * SIZE));
      this.near.set(this.loose, count * SIZE);
      this.shown = count + this.loose.length / SIZE;
      gl.bufferData(gl.ARRAY_BUFFER, this.near.subarray(0, this.shown * SIZE), gl.DYNAMIC_DRAW);
      return;
    }
    const o = this.near;
    let c = 0;
    for (let i = 0; i < count; i++) {
      const s = i * SIZE;
      if (out[s] < a || out[s] > b) continue;
      const d = c++ * SIZE;
      for (let k = 0; k < SIZE; k++) o[d + k] = out[s + k];
    }
    gl.bufferData(gl.ARRAY_BUFFER, o.subarray(0, c * SIZE), gl.DYNAMIC_DRAW);
    this.shown = c;
  }
  private shadows() {
    const gl = this.gl, [a, b] = this.masks;
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, a.f);
    gl.viewport(0, 0, 1344, 576);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    let p = this.use("cast");
    gl.uniform1f(p.u.uFixed, 0);
    this.put(this.V.pole);
    gl.uniform1f(p.u.uFixed, 1);
    this.put(this.standing());
    p = this.use("dots");
    gl.uniform1f(p.u.uDot, 4);
    gl.bindVertexArray(this.balls[0].v);
    // one point for each kernel
    gl.drawArraysInstanced(gl.POINTS, 0, 1, this.shown);
    p = this.use("blur");
    for (const [from, to, x, y] of [[a, b, 1.6 / 1344, 0], [b, a, 0, 1.6 / 576]] as const) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.f);
      this.tex(7, from.t);
      gl.uniform1i(p.u.uT, 7);
      gl.uniform2f(p.u.uStep, x, y);
      this.put(this.V.full);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  /** the pad and staff as a shadow: a few rectangles where they stand */
  private standing() {
    const [fx] = this.foot, x = this.pad, y = BASE - 0.3, d: number[] = [], w = 0.15;
    const q = (a: V3, b: V3, c: V3, e: V3) => d.push(...a, ...b, ...c, ...a, ...c, ...e);
    q([x - w, y, 0.1], [x + w, y, 0.1], [fx + w, FLOOR, 0.1], [fx - w, FLOOR, 0.1]);
    q([x - 0.85, y + 0.4, 0.4], [x + 0.85, y + 0.4, 0.4], [x + 0.8, y - 0.35, 0.4], [x - 0.8, y - 0.35, 0.4]);
    q([x - 0.85, y + 0.6, 1.4], [x + 0.85, y + 0.6, 1.4], [x + 0.8, y - 0.1, 0.4], [x - 0.8, y - 0.1, 0.4]);
    const gl = this.gl, a = new Float32Array(d);
    if (!this.V.stand) {
      const v = gl.createVertexArray()!;
      gl.bindVertexArray(v);
      this.standBuffer = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.standBuffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      this.V.stand = { v, n: a.length / 3 };
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.standBuffer!);
    gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW);
    return this.V.stand;
  }
  private standBuffer: WebGLBuffer | null = null;

  render() {
    const gl = this.gl, { eye, M, plane } = this.aim();
    this.at = eye;
    this.M = M;
    const h = this.hour, az = mixed(-0.95, -0.42, h), el = mixed(0.46, 0.74, Math.sin(clamp(h * 1.15) * Math.PI * 0.72));
    this.sun = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
    const warm = Math.abs(h - 0.45) * 1.5, k = 1 - warm * 0.04;
    this.light = this.night > 0.5 ? [0.1, 0.135, 0.21] : [2.45 * k, (2.2 - warm * 0.16) * k, (1.82 - warm * 0.34) * k];
    const moved = this.stale;
    if (this.stale) {
      this.tex(SLOTS.top, this.T.top);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, NX, 1, gl.RED, gl.FLOAT, this.heap.top);
      this.hand();
      this.stale = false;
    }
    this.tex(SLOTS.leaf, this.T.leaf);
    this.tex(SLOTS.mark, this.T.mark);
    this.tex(SLOTS.wall, this.T.wall);
    this.tex(SLOTS.noise, this.T.noise);
    gl.disable(gl.BLEND);
    const cast = [this.pad, this.tilt, ...this.foot, this.hour].map((v) => v.toFixed(4)).join();
    if (cast !== this.cast || moved) this.shadows();
    this.cast = cast;
    this.tex(SLOTS.shade, this.masks[0].t);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0.8, 0.79, 0.74, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    let p = this.use("back");
    gl.uniform3fv(p.u.uR, plane.r);
    gl.uniform3fv(p.u.uU, plane.u);
    gl.uniform3fv(p.u.uF, plane.f);
    gl.uniform2fv(p.u["uStaff[0]"], [this.foot[0], this.foot[1] > 0.02 ? 0.6 : 1, 0, 0]);
    this.put(this.V.full);

    // paint and charcoal darken the wall they are on
    gl.enable(gl.BLEND);
    const dark = this.night > 0.5;
    if (dark) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    else gl.blendFunc(gl.DST_COLOR, gl.ZERO);
    const ink = dark ? [0.9, 0.85, 0.75] : [0.115, 0.17, 0.33];
    p = this.use("paint");
    gl.uniform3fv(p.u.uInk, ink);
    for (const s of this.signs) {
      if (s.on <= 0 || s.off >= 1.05) continue;
      this.tex(SLOTS.words, s.t);
      gl.uniform2fv(p.u["uAt[0]"], s.at);
      gl.uniform2f(p.u.uWipe, s.on, s.off);
      this.put(this.V.quad);
    }
    for (const l of this.lines) {
      if (!l.upto) continue;
      p = this.use("coal");
      gl.uniform1f(p.u.uYear, l.upto);
      gl.uniform3fv(p.u.uInk, dark ? l.chalk : l.ink);
      this.put(l.mesh);
    }
    gl.disable(gl.BLEND);

    gl.enable(gl.DEPTH_TEST);
    p = this.use("pole");
    gl.uniform4fv(p.u["uNode[0]"], NODES.flatMap((x) => [x, 0, 0, 0]));
    this.put(this.V.pole);
    p = this.use("rest");
    gl.uniform3f(p.u.uRest, this.pad, 0, 0);
    gl.uniform2f(p.u.uFoot, this.foot[0] - this.pad, this.foot[1]);
    gl.uniform3f(p.u.uDye, 0.034, 0.06, 0.125);
    gl.uniform1f(p.u.uFade, 1);
    this.put(this.V.rest);
    this.use("bulk");
    this.put(this.V.bulk);
    p = this.use("grain");
    gl.uniform1f(p.u.uGrow, 1);
    const s = (this.W / this.eye.w) * this.px, b = this.balls[s < 95 ? 0 : s < 260 ? 1 : 2];
    gl.bindVertexArray(b.v);
    gl.drawElementsInstanced(gl.TRIANGLES, b.n, gl.UNSIGNED_SHORT, 0, this.shown);
  }
}

// ---------------------------------------------------------------- programs
/** All compiled at once, side by side where the browser can, and never holding up the page while they are. */
async function programs(gl: WebGL2RenderingContext) {
  const list: [string, string, string, string[]][] = [
    ["back", BACK_V, BACK, ["p"]], ["paint", PAINT_V, PAINT, ["q"]], ["coal", COAL_V, COAL, ["q", "a"]], ["cast", CAST_V, BLACK, ["q"]], ["dots", DOTS_V, BLACK, ["q", "aP", "aQ"]], ["blur", FULL, BLUR, ["p"]],
    ["pole", POLE_V, POLE, ["q", "n", "a"]], ["rest", REST_V, REST, ["q", "n", "a"]], ["bulk", BULK_V, BULK, ["q"]], ["grain", GRAIN_V, GRAIN, ["q", "aP", "aQ"]], ["relief", FULL, RELIEF, ["p"]], ["plaster", FULL, PLASTER, ["p"]],
  ];
  const side = gl.getExtension("KHR_parallel_shader_compile"), pause = () => new Promise((k) => setTimeout(k, 12));
  const started = list.map(([name, v, f, bind]) => {
    const p = gl.createProgram()!, parts = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([type, src]) => {
      const s = gl.createShader(type as number)!;
      gl.shaderSource(s, src as string);
      gl.compileShader(s);
      gl.attachShader(p, s);
      return s;
    });
    bind.forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    return { name, p, parts };
  });
  const out: Record<string, Prog> = {};
  for (const { name, p, parts } of started) {
    if (side) while (!gl.getProgramParameter(p, side.COMPLETION_STATUS_KHR) && !gl.isContextLost()) await pause();
    else await pause();
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${parts.map((s) => gl.getShaderInfoLog(s)).join(" ")} ${gl.getProgramInfoLog(p)}`);
    const u: Prog["u"] = {}, a: Prog["a"] = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i)!.name; u[n] = gl.getUniformLocation(p, n); }
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i)!.name; a[n] = gl.getAttribLocation(p, n); }
    out[name] = { p, u, a };
  }
  return out;
}

// ---------------------------------------------------------------- shapes
/** a sheet of quads over (i, j), each corner a point, its normal and three more numbers */
function sheet(nu: number, nv: number, at: (i: number, j: number) => [V3, V3], flip = false) {
  const P: V3[][] = [], A: V3[][] = [], d: number[] = [];
  for (let i = 0; i <= nu; i++) {
    P.push([]);
    A.push([]);
    for (let j = 0; j <= nv; j++) {
      const [p, a] = at(i, j);
      P[i].push(p);
      A[i].push(a);
    }
  }
  const N = P.map((row, i) =>
    row.map((_, j) => {
      const a = P[Math.max(i - 1, 0)][j], b = P[Math.min(i + 1, nu)][j], c = P[i][Math.max(j - 1, 0)], e = P[i][Math.min(j + 1, nv)], n = unit(cross(sub(b, a), sub(e, c)));
      return (flip ? n.map((v) => -v) : n) as V3;
    }),
  );
  const put = (i: number, j: number) => d.push(...P[i][j], ...N[i][j], ...A[i][j]);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) put(i, j), put(i + 1, j), put(i, j + 1), put(i, j + 1), put(i + 1, j), put(i + 1, j + 1);
  return d;
}
/** half of a stem of bamboo, split lengthwise, the partitions knocked out */
function pole() {
  // cross-sections close together at the nodes, far apart between them
  const [a, b] = ENDS, xs = [...Array.from({ length: 91 }, (_, i) => a + ((b - a) * i) / 90), ...NODES.flatMap((c) => Array.from({ length: 17 }, (_, i) => c + ((i - 8) / 8) ** 3 * 0.4 + 0.02))].filter((v) => v >= a && v <= b).sort((p, q) => p - q);
  const nu = xs.length - 1, nv = 20, x = (i: number) => xs[i];
  const swell = (v: number) => NODES.reduce((s, c) => { const d = v - c; return s + 0.075 * Math.exp(-((d - 0.05) ** 2) / 0.0035) + 0.05 * Math.exp(-((d + 0.12) ** 2) / 0.012) - 0.02 * Math.exp(-(d ** 2) / 0.0008); }, 0);
  const wave = (v: number, k: number) => 0.012 * Math.sin(v * 1.7 + k) + 0.008 * Math.sin(v * 4.1 + k * 2);
  const outer = (i: number, t: number): V3 => { const v = x(i), s = 1 + swell(v); return [v, -Math.sin(t) * 1.0 * s, Math.cos(t) * RIM * s]; };
  const inner = (i: number, t: number): V3 => { const v = x(i), s = 1 - swell(v) * 0.5; return [v, -Math.sin(t) * DEEP * s, Math.cos(t) * WIDE * s]; };
  const skin = sheet(nu, nv, (i, j) => { const t = (Math.PI * j) / nv; return [outer(i, t), [x(i), (t / Math.PI) * 4, 0]]; }, true);
  const hollow = sheet(nu, nv, (i, j) => { const t = (Math.PI * j) / nv; return [inner(i, t), [x(i), (t / Math.PI) * 4, 2]]; });
  const lip = (side: number) => sheet(nu, 2, (i, j) => { const t = side > 0 ? 0 : Math.PI, o = outer(i, t), n = inner(i, t), k = j / 2; return [[x(i), wave(x(i), side) + 0.02 * Math.sin(Math.PI * k), mixed(o[2], n[2], k)], [x(i), k * 0.15 + (side > 0 ? 3 : 0), 1]]; }, side < 0);
  const end = (i: number, flip: boolean) => sheet(nv, 2, (j, k) => { const t = (Math.PI * j) / nv, o = outer(i, t), n = inner(i, t), m = k / 2; return [[x(i), mixed(o[1], n[1], m), mixed(o[2], n[2], m)], [t * 2, m * 0.2, 1]]; }, flip);
  return new Float32Array([...skin, ...hollow, ...lip(1), ...lip(-1), ...end(0, true), ...end(nu, false)]);
}
/** the porter's pad, folded over the head of a staff; the third number is 0 for cloth, 1 for wood */
function rest() {
  const d: number[] = [], nx = 40, nt = 44;
  const face = (s: number) => (i: number, j: number): [V3, V3] => {
    const u = (i / nx) * 2 - 1, v = (j / nt) * 2 - 1, t = Math.PI / 2 + v * (1.16 + 0.03 * Math.sin(u * 4.1 + 1));
    const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 5)), 0.5) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 7)), 0.5);
    const lump = 1 + 0.10 * Math.sin(u * 5 + v * 3) + 0.07 * Math.sin(u * 11 - v * 6 + 1), th = 0.05 + (s > 0 ? 0.40 * e * lump : 0);
    const x = u * (0.86 + 0.05 * Math.sin(v * 4 + 1)) , c = Math.cos(t), q = Math.sin(t);
    return [[x, -q * (1.02 + th), c * (RIM + 0.02 + th)], [u * 0.86, v * 1.7, 0]];
  };
  d.push(...sheet(nx, nt, face(1)));
  // the staff: a natural stick, thicker at the head, bound with cloth
  const r = (k: number) => 0.155 - 0.045 * k + 0.13 * Math.exp(-k * 16) + 0.012 * Math.sin(k * 31) + 0.010 * Math.sin(k * 13 + 1);
  const y0 = BASE - 0.36, ny = 48, na = 16;
  d.push(...sheet(ny, na, (i, j) => { const k = i / ny, a = (j / na) * Math.PI * 2, R = r(k); return [[Math.cos(a) * R + 0.05 * Math.sin(k * 5) * (1 - k) * k * 4, mixed(y0, FLOOR, k), 0.1 + Math.sin(a) * R], [a / 6.283, k * 6, 1 + k]]; }, true));
  // a short bar across its head, end on to the reader
  d.push(...sheet(14, 12, (i, j) => { const z = -0.95 + (2.1 * i) / 14, a = (j / 12) * Math.PI * 2, R = 0.19 * (i === 14 ? 0.02 : i > 12 ? 0.86 : 1); return [[Math.cos(a) * R, y0 - 0.05 + Math.sin(a) * R * 0.8, Math.min(z, 1.12)], [a / 6.283 + 2, z, 1]]; }));
  return new Float32Array(d);
}
/** what was spilled on the ground: thick under the pole, thinner further off; kinds 4 to 7 lie still when the pole tips */
function spill() {
  const d: number[] = [];
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 520; i++) {
    const c = [21, 25.5, 30.4, 34, 37, 41.5, 45][Math.floor(r() * 7)], a = r() * 6.28, q = Math.sqrt(-2 * Math.log(r() + 1e-6)) * (r() < 0.6 ? 0.75 : 2.6);
    const z = clamp(0.6 + Math.sin(a) * q * 0.8, -1.95, 3.2), n = c + Math.cos(a) * q;
    d.push(n, FLOOR + 0.03, z, r(), 4 + (n < 32 ? (r() < 0.85 ? 0 : 3) : n < 38 ? (r() < 0.6 ? 1 : 2) : r() < 0.6 ? 2 : r() < 0.7 ? 0 : 3), 0);
  }
  return new Float32Array(d);
}
/** cells of (0…1, −1…1) for the surface of the grain */
function strip(nu: number, nv: number) {
  const d: number[] = [], c = (i: number, j: number) => d.push(i / nu, (j / nv) * 2 - 1);
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) c(i, j), c(i + 1, j), c(i, j + 1), c(i, j + 1), c(i + 1, j), c(i + 1, j + 1);
  return d;
}
function sphere(cuts: number) {
  const g = (1 + Math.sqrt(5)) / 2, P = ([[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]] as V3[]).map(unit);
  let F = "0,11,5 0,5,1 0,1,7 0,7,10 0,10,11 1,5,9 5,11,4 11,10,2 10,7,6 7,1,8 3,9,4 3,4,2 3,2,6 3,6,8 3,8,9 4,9,5 2,4,11 6,2,10 8,6,7 9,8,1".split(" ").map((t) => t.split(",").map(Number));
  for (let k = 0; k < cuts; k++) {
    const seen = new Map<string, number>(), mid = (a: number, b: number) => {
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      if (!seen.has(key)) seen.set(key, P.push(unit([P[a][0] + P[b][0], P[a][1] + P[b][1], P[a][2] + P[b][2]])) - 1);
      return seen.get(key)!;
    };
    F = F.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; });
  }
  return { points: new Float32Array(P.flat()), faces: new Uint16Array(F.flat()) };
}

// ---------------------------------------------------------------- pictures made with a pen
const sheetOf = (w: number, h: number) => {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, w, h);
  g.fillStyle = g.strokeStyle = "#fff";
  return [c, g] as const;
};
/** sprays of bamboo, drawn so that the sheet can be laid edge to edge */
function foliage() {
  const n = 1024, [c, g] = sheetOf(n, n);
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const all = (f: (x: number, y: number) => void, x: number, y: number) => { for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) if (x + ox > -170 && x + ox < n + 170 && y + oy > -170 && y + oy < n + 170) f(x + ox, y + oy); };
  const leaf = (x: number, y: number, a: number, l: number) => all((X, Y) => {
    g.save();
    g.translate(X, Y);
    g.rotate(a);
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(l * 0.1, -l * 0.085, l * 0.45, -l * 0.085, l, l * 0.03);
    g.bezierCurveTo(l * 0.5, l * 0.075, l * 0.12, l * 0.075, 0, 0);
    g.fill();
    g.restore();
  }, x, y);
  for (let k = 0; k < 15; k++) {
    let x = r() * n, y = r() * n, a = Math.PI * 0.5 + (r() - 0.3) * 1.9;
    for (let i = 0; i < 9; i++) {
      const l = 34 + r() * 16, X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l;
      g.lineWidth = 4.2 - i * 0.35;
      all((p, q) => (g.beginPath(), g.moveTo(p, q), g.lineTo(p + X - x, q + Y - y), g.stroke()), x, y);
      (x = X), (y = Y), (a += (Math.PI * 0.5 - a) * 0.06 + (r() - 0.5) * 0.25);
      if (i < 1) continue;
      const many = 3 + Math.floor(r() * 3), side = i % 2 ? 1 : -1;
      for (let m = 0; m < many; m++) leaf(x, y, a + side * (0.25 + m * 0.34) + (r() - 0.5) * 0.3, 74 + r() * 62);
    }
  }
  return c;
}
/** latitudes for the iron: a stroke a degree, a longer one and a figure every five */
function brand(ends: [string, string]) {
  const w = 8192, h = 158, [c, g] = sheetOf(w, h), k = w / (STEP * NX), at = (v: number) => (v - X0) * k;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.font = `700 104px Georgia, "Times New Roman", serif`;
  for (let v = 18; v <= 47; v++) {
    const long = v % 5 === 0;
    g.fillRect(at(v) - (long ? 6 : 4), 0, long ? 12 : 7, long ? 44 : 30);
    if (long) g.fillText(`${v}°`, at(v) + 14, 146);
  }
  // which way is which, at the two ends
  g.font = `900 112px "Grain Wall", "Songti SC", "SimSun", serif`;
  ends.forEach((t, i) => g.fillText(t, at(i ? 48.05 : 17.45), 140));
  return c;
}
