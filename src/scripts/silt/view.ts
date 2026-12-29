/** The renderer behind the row of cylinders. It is told where the eye is and what is in each glass, and draws that. */
import { ahead, bitmap, program, type Prog } from "../gl";
import { BACK, CARDS, CARDS_V, GLASS, GLASS_V, QUAD, RAIN } from "./glsl";

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mixed = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** the point of the row in the middle of the screen, px a metre, and how far down one looks on it */
export interface Eye { x: number; y: number; s: number; tilt: number }
/** x (m), silt (m), how far settled, kg to a cubic metre */
export type Glass = [number, number, number, number];
export interface Now { terraces: number; plants: number; storm: number }

const PATH = "/silt/";
type Tex = { t: WebGLTexture; w: number };

export class View {
  private gl: WebGL2RenderingContext;
  private back: Prog;
  private glass: Prog;
  private cards: Prog;
  private rain: Prog | null = null;
  private full: WebGLVertexArrayObject;
  private many: WebGLVertexArrayObject;
  private pile: WebGLVertexArrayObject;
  private rows: WebGLBuffer;
  private heap: WebGLBuffer;
  private pics: Record<string, Tex> = {};
  private noise: WebGLTexture;
  private blank: WebGLTexture;
  private aniso: EXT_texture_filter_anisotropic | null;
  W = 1;
  H = 1;
  px = 1;
  time = 20;
  flow = [0.3, 0.1];
  night = 0;
  eye: Eye = { x: 0, y: 0.5, s: 400, tilt: 0.04 };
  now: Now = { terraces: 0, plants: 0, storm: 0 };
  glasses: Glass[] = [];
  piles: [number, number, number][] = [];
  /** 0 at the first cylinder, 1 at the last: how far along the picture of the hills */
  along = 0;
  onload = () => {};
  /** sharp pictures go to the card only when nothing is moving: each takes a frame or two to hand over */
  quiet = () => Promise.resolve();

  static async make(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (gl) await ahead(gl, [[QUAD, BACK, ["p"]], [GLASS_V, GLASS, ["q", "a"]], [CARDS_V, CARDS, ["q", "a"]]]);
    return gl ? new View(gl, canvas) : null;
  }
  private constructor(gl: WebGL2RenderingContext, private canvas: HTMLCanvasElement) {
    this.gl = gl;
    this.aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    this.back = program(gl, QUAD, BACK, ["p"]);
    this.glass = program(gl, GLASS_V, GLASS, ["q", "a"]);
    this.cards = program(gl, CARDS_V, CARDS, ["q", "a"]);
    const buf = (d: number[]) => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
      return b;
    };
    this.full = gl.createVertexArray()!;
    gl.bindVertexArray(this.full);
    buf([-1, -1, 3, -1, -1, 3]);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const quad = buf([0, 0, 1, 0, 0, 1, 1, 1]);
    const instanced = (): [WebGLVertexArrayObject, WebGLBuffer] => {
      const v = gl.createVertexArray()!, b = gl.createBuffer()!;
      gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
      gl.vertexAttribDivisor(1, 1);
      return [v, b];
    };
    [this.many, this.rows] = instanced();
    [this.pile, this.heap] = instanced();
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    this.noise = this.grain();
    this.blank = this.flat([196, 160, 110]);
  }
  private flat(c: number[]) {
    const gl = this.gl, t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...c, 255]));
    return t;
  }
  /** tiles of smooth noise, made here rather than fetched. r: one size of cell, eight px across; g, b: several sizes together */
  private grain() {
    const gl = this.gl, n = 256, px = new Uint8Array(n * n * 4).fill(255);
    let s = 1977;
    const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const at = (g: Float32Array, c: number, x: number, y: number) => {
      const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10);
      const q = (p: number, o: number) => g[(o % c) * c + (p % c)];
      return mixed(mixed(q(i, j), q(i + 1, j), a), mixed(q(i, j + 1), q(i + 1, j + 1), a), b);
    };
    for (const [ch, sizes] of [[0, [32]], [1, [8, 16, 32, 64]], [2, [16, 32, 64, 128]]] as [number, number[]][]) {
      const out = new Float32Array(n * n);
      sizes.forEach((c, k) => {
        const g = Float32Array.from({ length: c * c }, r), amp = 0.58 ** k;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out[y * n + x] += amp * at(g, c, (x / n) * c, (y / n) * c);
      });
      let lo = 9, hi = -9;
      for (const v of out) (lo = Math.min(lo, v)), (hi = Math.max(hi, v));
      out.forEach((v, i) => (px[i * 4 + ch] = ((v - lo) / (hi - lo)) * 255));
    }
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return t;
  }
  private async fetch(slot: string, name: string) {
    const im = await bitmap(PATH + name);
    if (im.width > 2000) await this.quiet();
    const gl = this.gl, old = this.pics[slot], w = im.width;
    if (old && old.w >= w) return;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im);
    im.close();
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, slot === "ledge" ? gl.REPEAT : gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    // through a glass the hills are squeezed sideways thirty to one
    if (this.aniso && slot !== "ledge") gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 16);
    if (old) gl.deleteTexture(old.t);
    this.pics[slot] = { t, w };
    this.onload();
  }
  /** in the order in which they will be wanted; then again, sharp */
  async load(told = () => {}) {
    await Promise.all([this.fetch("bare", "hills-bare-1536.avif"), this.fetch("ledge", "ledge-1536.avif")]);
    await Promise.all([this.fetch("key", "hills-key.avif"), this.fetch("built", "hills-built-1536.avif")]);
    await this.fetch("green", "hills-green-1536.avif");
    told();
    void ahead(this.gl, [[QUAD, RAIN, ["p"]]]);
    if (this.canvas.height > 900) for (const [s, n] of [["bare", "hills-bare"], ["ledge", "ledge"], ["built", "hills-built"], ["green", "hills-green"]]) await this.fetch(s, `${n}-3072.avif`);
  }
  get ready() {
    return !!this.pics.bare && !!this.pics.ledge;
  }
  size(W: number, H: number, dpr: number) {
    this.W = W;
    this.H = H;
    this.px = dpr;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }
  /** where a point of the row falls on the screen */
  at(x: number, y: number) {
    return { x: this.W / 2 + (x - this.eye.x) * this.eye.s, y: this.H / 2 - (y - this.eye.y) * this.eye.s };
  }
  render() {
    const gl = this.gl, { W, H, eye, now } = this, s = eye.s, left = eye.x - W / 2 / s, line = H / 2 + eye.y * s;
    const near = 1 + 0.085 * clamp(Math.log2(s / (H * 0.52)), 0, 3), bw = Math.max(2.4 * H, 1.1 * W) * near, bh = bw / 2.4;
    const set = (p: Prog) => {
      gl.useProgram(p.p);
      gl.uniform2f(p.u.uSize, W, H);
      gl.uniform1f(p.u.uPx, this.px);
      gl.uniform4f(p.u.uCam, left, s, line, eye.tilt);
      gl.uniform4f(p.u.uBg, -(bw - W) * clamp(this.along), (H - bh) * 0.6, bw, bh);
      gl.uniform4f(p.u.uNow, now.terraces, now.plants, now.storm, this.night);
      gl.uniform1f(p.u.uTime, this.time);
      gl.uniform2f(p.u.uFlow, this.flow[0], this.flow[1]);
      const P = this.pics, use = [["uA", P.bare], ["uB", P.built], ["uC", P.green], ["uK", P.key], ["uL", P.ledge]] as const;
      use.forEach(([name, t], i) => {
        if (p.u[name] === undefined) return;
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t?.t ?? this.blank);
        gl.uniform1i(p.u[name], i);
      });
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, this.noise);
      gl.uniform1i(p.u.uN, 5);
      gl.uniform2f(p.u.uHave, P.built && P.key ? 1 : 0, P.green && P.key ? 1 : 0);
    };
    const inside = s > 12000;
    gl.disable(gl.BLEND);
    if (!inside) {
      set(this.back);
      gl.bindVertexArray(this.full);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.enable(gl.BLEND);
    const seen = this.glasses.filter((g) => g[0] > left - 0.4 && g[0] < left + W / s + 0.1);
    if (seen.length) {
      set(this.glass);
      gl.bindVertexArray(this.many);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.rows);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(seen.flat()), gl.DYNAMIC_DRAW);
      if (!inside) {
        gl.uniform1f(this.glass.u.uShade, 1);
        gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, seen.length);
      }
      gl.uniform1f(this.glass.u.uShade, 0);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, seen.length);
    }
    const piles = this.piles.filter((p) => p[1] > 0.01 && p[2] > 0.01);
    if (piles.length) {
      set(this.cards);
      gl.bindVertexArray(this.pile);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.heap);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(piles.flatMap(([x, n, a]) => [x, n, 0, a])), gl.DYNAMIC_DRAW);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, piles.length);
    }
    if (now.storm > 0.01) {
      this.rain ??= program(gl, QUAD, RAIN, ["p"]);
      set(this.rain);
      gl.bindVertexArray(this.full);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
}
