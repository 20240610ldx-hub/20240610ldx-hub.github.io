/**
 * The field of estimates (views/HeatExplore.astro): one block to a city's estimate for a kind of
 * farm, standing above the ground where the farms cool less than their reference and sunk into it
 * where they cool more. Every block and tile rides on a spring toward the place its layout gives it
 * (layout.ts), so a question can be changed, or a group opened, at any moment of a flight.
 *
 * WebGL2, no library, everything instanced from one buffer: the sun's shadow map, then what stands
 * and the ground round it, then the open ground, which needs no walls. It draws only while something
 * moves; `frame` says whether anything still does.
 */
import { ESTIMATES } from "../../data/explore/heat";
import { WARM } from "../../lib/heat-scale";
import { ahead, attributes, cross, look, mul, onScreen, program, sunView, type Prog, type V3 } from "../gl";
import { SUN } from "../heat.glsl";
import { F, N, SHADE_F, SHADE_V, V } from "./glsl";
import { RISE, halfOf, heightOf, type Layout } from "./layout";

/** corners of the head and its cut edges, without the walls */
const HEAD = 30;
const PLACES = ["v", "nor", "at", "as", "on"];
const B = ESTIMATES.length, WORDS = 12, FOV = 0.05;
const H = ESTIMATES.map((_, i) => heightOf(i)), HALF = ESTIMATES.map((_, i) => halfOf(i));
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const at = (i: number) => i + 0.5 - N / 2;

/** a value that goes to its target as if on a spring that does not swing back, whatever it was doing */
class Spring {
  v: Float32Array;
  s: Float32Array;
  to: Float32Array;
  constructor(n: number, first = 0) {
    this.v = new Float32Array(n).fill(first);
    this.s = new Float32Array(n);
    this.to = new Float32Array(n).fill(first);
  }
  step(i: number, w: number, dt: number) {
    const x = this.v[i] - this.to[i], a = this.s[i] + w * x, e = Math.exp(-w * dt);
    this.v[i] = this.to[i] + (x + a * dt) * e;
    this.s[i] = (this.s[i] - w * a * dt) * e;
    return Math.abs(this.v[i] - this.to[i]) + Math.abs(this.s[i]) * 0.1;
  }
  land(i: number) {
    this.v[i] = this.to[i];
    this.s[i] = 0;
  }
}

/** the box everything is made of, its upper edges cut: corner, normal and which ring it is on */
function solid() {
  const out: number[] = [];
  const quad = (n: number[], c: [number, number, number, number][]) => [0, 1, 2, 0, 2, 3].forEach((k) => out.push(c[k][0], c[k][1], c[k][2], ...n, c[k][3]));
  quad([0, 1, 0], [[-1, 1, -1, 1], [-1, 1, 1, 1], [1, 1, 1, 1], [1, 1, -1, 1]]);
  const q = Math.SQRT1_2;
  // the head and its cut edges first, then the walls
  for (const wall of [false, true]) for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    // the two corners of this side, left to right as seen from outside
    const a = [x + z, z - x], b = [x - z, z + x];
    if (!wall) quad([x * q, q, z * q], [[b[0], 1, b[1], 0], [a[0], 1, a[1], 0], [a[0], 1, a[1], 1], [b[0], 1, b[1], 1]]);
    else quad([x, 0, z], [[b[0], 0, b[1], 0], [a[0], 0, a[1], 0], [a[0], 1, a[1], 0], [b[0], 1, b[1], 0]]);
  }
  return new Float32Array(out);
}

export interface Look {
  paper: V3;
  ink: V3;
  night: boolean;
}
/** pixels of the stage kept free of the field: top, right, bottom, left */
export type Pad = [number, number, number, number];

export class Field {
  w = 1;
  h = 1;
  private gl: WebGL2RenderingContext;
  private P: Prog;
  private Q: Prog;
  private vao: WebGLVertexArrayObject;
  private buf: WebGLBuffer;
  private verts: number;
  private data = new Float32Array(WORDS * (N * N + B * 4 + 64));
  private cells = new Float32Array(N * N * 4);
  private tex: WebGLTexture;
  private sun: WebGLTexture;
  private fbo: WebGLFramebuffer;
  private SUN_SIZE = 2048;
  private L: Layout | null = null;
  private x = new Spring(B);
  private z = new Spring(B);
  private up = new Spring(B);
  private quiet = new Spring(B);
  private wick = new Spring(B);
  private mark = new Spring(B);
  private wait = new Float32Array(B);
  private there = new Spring(N * N);
  private hush = new Spring(N * N);
  private water = new Spring(N * N);
  private tint = new Spring(N * N);
  private seat = new Float32Array(N * N);
  private near = new Uint8Array(N * N);
  private foot = new Float32Array(N * N);
  /** target x, y, z; log of the distance; round; down; how high the blocks stand */
  private cam = new Spring(7, 1);
  private M = new Float32Array(16);
  private eye: V3 = [0, 0, 0];
  private basis: [V3, V3, V3] = [[1, 0, 0], [0, 1, 0], [0, 0, -1]];
  private moving = true;

  static async make(canvas: HTMLCanvasElement, look: () => Look) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "low-power" });
    if (gl) await ahead(gl, [[V, F, PLACES], [SHADE_V, SHADE_F, PLACES]]);
    return gl ? new Field(gl, look) : null;
  }
  private constructor(gl: WebGL2RenderingContext, private look: () => Look) {
    this.gl = gl;
    this.P = program(gl, V, F, PLACES);
    this.Q = program(gl, SHADE_V, SHADE_F, PLACES);
    const box = solid();
    this.verts = box.length / 7;
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, box, gl.STATIC_DRAW);
    attributes(gl, this.P, [["v", 3], ["nor", 4]]);
    gl.bindBuffer(gl.ARRAY_BUFFER, (this.buf = gl.createBuffer()!));
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    attributes(gl, this.P, [["at", 4], ["as", 4], ["on", 4]], 1);
    gl.bindVertexArray(null);
    const texture = (filter: number) => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      return t;
    };
    this.tex = texture(gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, N, N);
    this.sun = texture(gl.LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.SUN_SIZE, this.SUN_SIZE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sun, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  size(w: number, h: number, dpr: number) {
    const c = this.gl.canvas as HTMLCanvasElement;
    [this.w, this.h] = [w, h];
    [c.width, c.height] = [Math.round(w * dpr), Math.round(h * dpr)];
    this.moving = true;
  }
  wake() {
    this.moving = true;
  }

  // ---------------------------------------------------------------- where things go
  /** send every block to its place in a layout; `jump` puts it there at once */
  arrange(L: Layout, pad: Pad, jump: boolean) {
    const first = !this.L;
    this.L = L;
    for (let b = 0; b < B; b++) {
      const x = at(L.cell[b * 2]), z = at(L.cell[b * 2 + 1]);
      if (Math.abs(this.x.to[b] - x) + Math.abs(this.z.to[b] - z) > 0.1) {
        // those at the front of a town leave first, a few at a time
        const h = Math.sin(b * 12.9898) * 43758.5453;
        this.wait[b] = jump || first ? 0 : 0.30 * (h - Math.floor(h)) + 0.12 * ((b % 17) / 17);
      }
      this.x.to[b] = x;
      this.z.to[b] = z;
    }
    for (let c = 0; c < N * N; c++) {
      this.there.to[c] = L.there[c];
      this.water.to[c] = L.water[c];
      if (!Number.isNaN(L.tint[c])) {
        if (this.there.v[c] < 0.02) this.tint.v[c] = L.tint[c];
        this.tint.to[c] = L.tint[c];
      } else this.tint.to[c] = 0;
    }
    this.aim(pad);
    if (jump || first) this.land();
    this.moving = true;
  }
  /** what is quiet, what shows its interval, and which one is marked */
  tone(quiet: (b: number) => number, wick: (b: number) => boolean, mark: number, ground: (c: number) => boolean, jump: boolean) {
    for (let b = 0; b < B; b++) {
      this.quiet.to[b] = quiet(b);
      this.wick.to[b] = wick(b) ? 1 : 0;
      this.mark.to[b] = b === mark ? 1 : 0;
    }
    for (let c = 0; c < N * N; c++) this.hush.to[c] = ground(c) ? 1 : 0;
    if (jump) this.land();
    this.moving = true;
  }
  private land() {
    for (const s of [this.x, this.z, this.up, this.quiet, this.wick, this.mark, this.there, this.hush, this.water, this.tint, this.cam]) for (let i = 0; i < s.v.length; i++) s.land(i);
    this.wait.fill(0);
    this.up.v.fill(0);
  }
  /** the camera that holds the layout's frame inside the free part of the stage */
  private aim([top, right, bottom, left]: Pad) {
    const L = this.L!, T = this.cam.to;
    const W = this.w, Hh = this.h, w = Math.max(80, W - left - right), h = Math.max(80, Hh - top - bottom);
    let m: V3 = [0, 1, 2].map((k) => L.frame.reduce((s, p) => s + p[k], 0) / L.frame.length) as V3, d = 900;
    for (let k = 0; k < 14; k++) {
      const { M, r, u } = this.view(m, d, L.yaw, L.pitch);
      let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9];
      for (const p of L.frame) {
        const s = onScreen(M, p, W, Hh);
        if (!s) continue;
        [x0, x1, y0, y1] = [Math.min(x0, s.x), Math.max(x1, s.x), Math.min(y0, s.y), Math.max(y1, s.y)];
      }
      for (const { at, w } of L.spots) {
        const s = w ? onScreen(M, at, W, Hh) : null;
        if (s && w) [x0, x1] = [Math.min(x0, s.x - w / 2), Math.max(x1, s.x + w / 2)];
      }
      const per = Hh / (2 * d * Math.tan(FOV / 2));
      const dx = ((x0 + x1) / 2 - (left + w / 2)) / per, dy = ((y0 + y1) / 2 - (top + h / 2)) / per;
      m = [0, 1, 2].map((q) => m[q] + r[q] * dx - u[q] * dy) as V3;
      d = Math.max(40, d * Math.max((x1 - x0) / w, (y1 - y0) / h));
    }
    T.set([...m, Math.log(d), L.yaw, L.pitch, L.rise]);
  }
  private view(m: V3, d: number, yaw: number, pitch: number) {
    const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
    const r: V3 = [cy, 0, -sy], f: V3 = [-sy * cp, -sp, -cy * cp], u = cross(r, f);
    const eye = [0, 1, 2].map((k) => m[k] - f[k] * d) as V3, t = 1 / Math.tan(FOV / 2), n = Math.max(1, d - 110), far = d + 110;
    const M = mul([t / (this.w / this.h), 0, 0, 0, 0, t, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, (2 * far * n) / (n - far), 0], look(r, u, f, eye));
    return { M, r, u, f, eye };
  }

  // ---------------------------------------------------------------- one frame
  /** moves everything on by `dt` seconds and draws; says whether there is more to come */
  frame(dt: number): boolean {
    if (!this.L || !this.moving) return false;
    let left = 0;
    const L = this.L;
    this.seat.fill(0);
    for (let b = 0; b < B; b++) {
      const dx = this.x.to[b] - this.x.v[b], dz = this.z.to[b] - this.z.v[b], d = Math.hypot(dx, dz);
      if (this.wait[b] > 0) {
        this.wait[b] -= dt;
        left = 1;
      } else if (d > 0.002 || this.up.v[b] > 0.002) {
        // the farther it still has to go the higher it flies, so that it comes down where it stops
        this.up.to[b] = Math.min(5.5, 1.5 * d ** 0.62) * (d > 0.02 ? 1 : 0);
        this.up.step(b, d > 1.2 ? 9 : 13, dt);
        const clear = clamp01((this.up.v[b] - 0.1) / 0.9) * 0.9 + 0.1, w = d > 1.2 ? 5 * clear : 7.5;
        this.x.step(b, w, dt);
        this.z.step(b, w, dt);
        left = 1;
      } else {
        this.x.land(b);
        this.z.land(b);
        this.up.v[b] = 0;
      }
      left = Math.max(left, +(this.quiet.step(b, 11, dt) > 0.004), +(this.wick.step(b, 8, dt) > 0.004), +(this.mark.step(b, 14, dt) > 0.004));
      const c = L.cell[b * 2 + 1] * N + L.cell[b * 2], near = 1 - clamp01(d * 1.3);
      this.seat[c] = Math.min(this.seat[c], (Math.min(0, this.high(b)) - 0.07) * near * near * (3 - 2 * near));
    }
    for (let k = 0; k < 7; k++) if (this.cam.step(k, 4.4, dt) > (k > 2 ? 0.0004 : 0.002)) left = 1;
    for (let c = 0; c < N * N; c++) {
      if (this.there.to[c] === 0 && this.there.v[c] < 0.004) {
        this.there.v[c] = 0;
        continue;
      }
      const m = this.there.step(c, 5, dt) + this.hush.step(c, 11, dt) + this.water.step(c, 5, dt) + this.tint.step(c, 6, dt) * 0.2;
      if (m > 0.01) left = 1;
    }
    this.moving = left > 0;
    this.draw();
    return this.moving;
  }

  /** a block's height now */
  private high = (b: number) => H[b] * this.cam.v[6];
  private fill() {
    const D = this.data, S = this.cells, rise = RISE * this.cam.v[6];
    // a post is about a pixel wide, whatever the distance
    const px = (2 * Math.exp(this.cam.v[3]) * Math.tan(FOV / 2)) / this.h;
    let n = 0;
    const put = (...v: number[]) => {
      D.set(v, n * WORDS);
      n++;
    };
    for (let c = 0; c < N * N; c++) S[c * 4] = -9;
    // the blocks first: what they hide of the ground need not be coloured
    for (let b = 0; b < B; b++) {
      const up = this.up.v[b], own = this.high(b), h = own + up;
      put(this.x.v[b], this.z.v[b], HALF[b], h, Math.min(0, own) - 0.5 + up, -ESTIMATES[b].d * WARM, 1, this.quiet.v[b], -ESTIMATES[b].hi * rise + up, this.wick.v[b], this.mark.v[b], 1);
      const i = Math.floor(this.x.v[b] + N / 2), j = Math.floor(this.z.v[b] + N / 2), c = j * N + i;
      if (up < 1.5 && S[c * 4] < h) {
        S[c * 4] = h - up * 6;
        S[c * 4 + 1] = HALF[b];
      }
    }
    for (let b = 0; b < B; b++) {
      const w = this.wick.v[b];
      if (w < 0.01) continue;
      const up = this.up.v[b], own = this.high(b), h = own + up, to = h + (-ESTIMATES[b].lo * rise - own) * w, k = this.mark.v[b], q = this.quiet.v[b];
      put(this.x.v[b], this.z.v[b], Math.min(0.03, 0.55 * px) + 0.35 * k * px, to, h - 0.02, 0, 2, q, 0, 0, 0, 1);
      put(this.x.v[b], this.z.v[b], (Math.min(0.09, 1.6 * px) + 1.6 * k * px) * Math.min(1, w * 2), to + Math.min(0.03, 0.5 * px), to - Math.min(0.03, 0.5 * px), 0, 2, q, 0, 0, 0, 1);
    }
    for (const [i, j] of this.L!.empty) put(at(i), at(j), 0.46, 0.03, 0, 0, 3, this.hush.v[j * N + i], 0, 0, 0, this.there.v[j * N + i]);
    const near = this.near.fill(0), foot = this.foot.fill(-0.2);
    for (let c = 0; c < N * N; c++) {
      S[c * 4 + 2] = this.seat[c];
      S[c * 4 + 3] = this.there.v[c];
      if (S[c * 4] > -9 || this.seat[c] < 0) for (let y = -N; y <= N; y += N) for (let x = -1; x <= 1; x++) {
        near[c + y + x] = 1;
        // a tile goes as deep as the pit beside it, no deeper
        foot[c + y + x] = Math.min(foot[c + y + x], this.seat[c] - 0.2);
      }
    }
    const tile = (c: number) => put(at(c % N), at(Math.floor(c / N)), 0.5, this.seat[c], foot[c], this.tint.v[c], 0, this.hush.v[c], near[c], 0, this.water.v[c], this.there.v[c]);
    for (let c = 0; c < N * N; c++) if (near[c] && this.there.v[c] > 0.004) tile(c);
    const close = n;
    for (let c = 0; c < N * N; c++) if (!near[c] && this.there.v[c] > 0.004) tile(c);
    return [close, n];
  }
  draw() {
    const gl = this.gl, C = this.cam.v, [close, n] = this.fill();
    const { M, r, u, f, eye } = this.view([C[0], C[1], C[2]], Math.exp(C[3]), C[4], C[5]);
    [this.M, this.eye, this.basis] = [M, eye, [r, u, f]];
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, n * WORDS);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.FLOAT, this.cells);
    // the sun's view, as tight round what is on the screen as it can be
    const d = Math.exp(C[3]), R = Math.min(N / 2, d * Math.tan(FOV / 2) * Math.max(this.w / this.h, 1 / Math.max(0.5, Math.sin(C[5]))) * 1.08 + 2);
    const S = sunView(SUN, [C[0] - R, -3, C[2] - R], [C[0] + R, 9, C[2] + R]);
    gl.bindVertexArray(this.vao);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    gl.enable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, this.SUN_SIZE, this.SUN_SIZE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 3);
    gl.useProgram(this.Q.p);
    gl.uniformMatrix4fv(this.Q.u.M, false, S);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, this.verts, close);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    const T = this.look(), U = this.P.u;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(...T.paper, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.P.p);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.sun);
    gl.uniform1i(U.cells, 0);
    gl.uniform1i(U.sun, 1);
    gl.uniformMatrix4fv(U.M, false, M);
    gl.uniformMatrix4fv(U.S, false, S);
    gl.uniform3fv(U.paper, T.paper);
    gl.uniform3fv(U.ink, T.ink);
    gl.uniform1f(U.night, T.night ? 1 : 0);
    gl.uniform1f(U.plan, clamp01((1 - C[6]) / 0.7));
    gl.drawArraysInstanced(gl.TRIANGLES, 0, this.verts, close);
    this.rows(close);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, HEAD, n - close);
    this.rows(0);
    gl.bindVertexArray(null);
  }
  /** which row of the buffer the first instance reads */
  private rows(first: number) {
    const gl = this.gl;
    ["at", "as", "on"].forEach((name, k) => gl.vertexAttribPointer(this.P.a[name], 4, gl.FLOAT, false, WORDS * 4, (first * WORDS + k * 4) * 4));
  }

  // ---------------------------------------------------------------- between the screen and the field
  project = (p: V3) => onScreen(this.M, p, this.w, this.h);
  /** a block's head on the screen, or the head of its interval's post */
  head = (b: number, post = false) => this.project([this.x.v[b], (post ? Math.max(this.high(b), -ESTIMATES[b].lo * RISE * this.cam.v[6] * this.wick.v[b]) : this.high(b)) + this.up.v[b], this.z.v[b]]);
  /** the block under a point of the stage; near ones count when `slack` pixels are given */
  hit(sx: number, sy: number, slack = 0): number {
    const [r, u, f] = this.basis, t = Math.tan(FOV / 2), a = ((sx / this.w) * 2 - 1) * t * (this.w / this.h), b = (1 - (sy / this.h) * 2) * t;
    const dir = [0, 1, 2].map((k) => f[k] + r[k] * a + u[k] * b), o = this.eye;
    let best = -1, far = 1e9;
    for (let i = 0; i < B; i++) {
      const lo = [this.x.v[i] - HALF[i], Math.min(0, this.high(i)) + this.up.v[i] - 0.1, this.z.v[i] - HALF[i]], hi = [this.x.v[i] + HALF[i], this.high(i) + this.up.v[i], this.z.v[i] + HALF[i]];
      let t0 = 0, t1 = 1e9;
      for (let k = 0; k < 3; k++) {
        const p = (lo[k] - o[k]) / dir[k], q = (hi[k] - o[k]) / dir[k];
        t0 = Math.max(t0, Math.min(p, q));
        t1 = Math.min(t1, Math.max(p, q));
      }
      if (t0 <= t1 && t0 < far) [best, far] = [i, t0];
    }
    if (best >= 0 || !slack) return best;
    far = slack;
    for (let i = 0; i < B; i++) {
      const p = this.head(i), d = p ? Math.hypot(p.x - sx, p.y - sy) : 1e9;
      if (d < far) [best, far] = [i, d];
    }
    return best;
  }
}
