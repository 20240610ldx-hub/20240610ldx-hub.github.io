/** Draws the switchboard. It is told where the eye is, how light it is, who sits where and how brightly each lamp burns. */
import { attributes, camera, onScreen, program, type Prog, type V3 } from "../gl";
import { place, plan, PLUG as PLUG_SHAPE, PLUG_FAR, PEG, type Plan } from "./build";
import { TURN, body } from "./phone";
import { CASE, CASE_V, CELL, CELL_V, CORD, CORD_V, DIAL, DIAL_V, PLUG, PLUG_V } from "./glsl";

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mixed = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** what is looked at, from how far, from what side (radians), and where on the stage it falls (-1..1) */
export interface Eye { at: V3; far: number; yaw: number; pitch: number; ox: number; oy: number }
export interface Light { top: V3; side: V3; sun: V3; pane: [number, number, number]; tree: number; wall: V3; exposure: number; lamps: number }
/** a cord from its seat on the shelf to its plug: where the plug's end is, which way the plug points */
export interface Cord { seat: V3; end: V3; dir: V3; slack: number; pull: V3; colour: V3; mark: number; shell: V3; r?: number; /** the plug only, standing in the shelf */ idle?: boolean; /** the cord only */ bare?: boolean; /** a course given outright: four points, its length, where the braid begins */ raw?: [V3, V3, V3, V3, number, number] }
const PATH = "/switchboard/", FOV = 0.42;

type Buf = { vao: WebGLVertexArrayObject; n: number; insts: WebGLBuffer[] };

export class View {
  gl: WebGL2RenderingContext;
  private cell: Prog; private case_: Prog; private plug: Prog; private cord: Prog; private dial: Prog;
  private near!: Buf; private wood!: Buf; private plugs!: Buf; private plugsFar!: Buf; private tube!: Buf; private tubeFar!: Buf; private ribbon!: Buf; private desk: Buf | null = null; private set_: Buf | null = null; private pegs_!: Buf;
  private laid = new Map<Plan, { wood: Buf; desk: Buf | null }>(); private disc!: Buf; private face: WebGLTexture;
  private tex: Record<string, { t: WebGLTexture; w: number }> = {};
  private shade: { f: WebGLFramebuffer; t: WebGLTexture }; private glowT: WebGLTexture; private noise: WebGLTexture;
  private glow = new Uint8Array(96 * 48 * 4); private acc = new Float32Array(96 * 48 * 3); private tmp = new Float32Array(96 * 48 * 3);
  private fixed = new Float32Array(0); private live = new Float32Array(0); private side = new Float32Array(0);
  private cover: [number, number, number, number] = [0, 0, 1, 1];
  private told = NaN; private culled = false;
  P!: Plan;
  W = 1; H = 1; px = 1; time = 0;
  M: ArrayLike<number> = [];
  eye: Eye = { at: [0, 0, 0], far: 900, yaw: 0, pitch: 0, ox: 0, oy: 0 };
  light: Light = { top: [1, 0.8, 0.56], side: [0, 0, 0], sun: [0, 0, 0], pane: [0, 0, 8], tree: 0, wall: [0.5, 0.5, 0.45], exposure: 1, lamps: 1 };
  /** for every seat, by who sits there: picture before, picture after, how far changed, how bright */
  a = new Float32Array(534); b = new Float32Array(534); t = new Float32Array(534); on = new Float32Array(534);
  /** how far a peg is in the jack: 0 none, 1 home */
  peg = new Float32Array(534);
  /** the three calls: picture is always opal */
  pilots = [0, 0, 0];
  cords: Cord[] = [];
  /** the telephone in front: where it stands (nothing if it is away), how far the wheel is turned */
  phone: { at: V3; turn: number } | null = null;
  onload = () => {};

  /** `clear`: nothing behind the boards but the page */
  static make(canvas: HTMLCanvasElement, clear = false) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: clear, powerPreference: "high-performance" });
    return gl ? new View(gl, canvas, clear) : null;
  }
  private constructor(gl: WebGL2RenderingContext, private canvas: HTMLCanvasElement, private clear: boolean) {
    this.gl = gl;
    this.cell = program(gl, CELL_V, CELL, ["p", "i0", "i1", "i2"]);
    this.case_ = program(gl, CASE_V, CASE, ["p", "n", "uv", "m"]);
    this.plug = program(gl, PLUG_V, PLUG, ["p", "n", "i0", "i1", "i2"]);
    this.cord = program(gl, CORD_V, CORD, ["t", "c0", "c1", "c2", "c3", "w"]);
    this.dial = program(gl, DIAL_V, DIAL, ["p"]);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    this.disc = this.shape(this.dial, { v: new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), i: new Uint16Array([0, 1, 2, 0, 2, 3]) }, [["p", 2]], []);
    this.face = this.enamel();
    this.near = this.shape(this.cell, place(20), [["p", 3]], [[["i0", 4]], [["i1", 4]], [["i2", 4]]]);
    this.plugs = this.shape(this.plug, PLUG_SHAPE, [["p", 3], ["n", 3]], [[["i0", 4], ["i1", 4], ["i2", 4]]]);
    this.plugsFar = this.shape(this.plug, PLUG_FAR, [["p", 3], ["n", 3]], [[["i0", 4], ["i1", 4], ["i2", 4]]], this.plugs.insts);
    this.pegs_ = this.shape(this.plug, PEG, [["p", 3], ["n", 3]], [[["i0", 4], ["i1", 4], ["i2", 4]]]);
    const strip = (N: number, C: number, share?: WebGLBuffer[]) => {
      const t: number[] = [], i: number[] = [];
      for (let s = 0; s <= N; s++) for (let a = 0; a <= C; a++) {
        t.push(s / N, a / C);
        if (s && a) { const e = s * (C + 1) + a; i.push(e, e - 1, e - C - 2, e, e - C - 2, e - C - 1); }
      }
      return this.shape(this.cord, { v: new Float32Array(t), i: new Uint16Array(i) }, [["t", 2]], [[["c0", 4], ["c1", 4], ["c2", 4], ["c3", 4], ["w", 4]]], share);
    };
    this.tube = strip(48, 14); this.tubeFar = strip(30, 7, this.tube.insts); this.ribbon = strip(30, 1, this.tube.insts);
    this.noise = this.grain();
    this.glowT = this.blank(gl.LINEAR_MIPMAP_LINEAR);
    const st = this.blank(gl.LINEAR), f = gl.createFramebuffer()!;
    gl.bindTexture(gl.TEXTURE_2D, st);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 768, 768, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, st, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.shade = { f, t: st };
  }
  /** the plate under the wheel: ten figures on white enamel, and the card in the middle */
  enamel() {
    const gl = this.gl, n = 512, c = document.createElement("canvas"), x = c.getContext("2d")!, k = n / 88;
    c.width = c.height = n;
    x.fillStyle = "#efeadd"; x.fillRect(0, 0, n, n);
    x.translate(n / 2, n / 2); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#15120f";
    x.font = `600 ${7.6 * k}px "Hanken Grotesk Variable", "Hanken Grotesk", Arial, sans-serif`;
    for (let i = 0; i < 10; i++) { const a = 1.0472 + i * 0.46542; x.fillText(String((i + 1) % 10), Math.cos(a) * 27.6 * k, -Math.sin(a) * 27.6 * k + 0.4 * k); }
    x.fillStyle = "#e9dfc6"; x.beginPath(); x.arc(0, 0, 13.4 * k, 0, 7); x.fill();
    x.strokeStyle = "#8c2f1f"; x.lineWidth = 0.5 * k; x.beginPath(); x.arc(0, 0, 11.4 * k, 0, 7); x.stroke();
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    return t;
  }
  private blank(filter: number) {
    const gl = this.gl, t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  private shape(p: Prog, m: { v: Float32Array; i: Uint16Array | Uint32Array }, per: [string, number][], inst: [string, number][][], share?: WebGLBuffer[]): Buf {
    const gl = this.gl, vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
    attributes(gl, p, per);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW);
    const insts = inst.map((list, k) => {
      const b = share?.[k] ?? gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      attributes(gl, p, list, 1);
      return b;
    });
    gl.bindVertexArray(null);
    return { vao, n: m.i.length, insts };
  }
  /** smooth noise that repeats, made here. r: one size of cell; g: broad; b: fine */
  private grain() {
    const gl = this.gl, n = 256, px = new Uint8Array(n * n * 4).fill(255);
    let s = 1930;
    const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (const [ch, sizes] of [[0, [64, 128]], [1, [4, 8, 16, 32]], [2, [16, 32, 64, 128]]] as [number, number[]][]) {
      const out = new Float32Array(n * n);
      sizes.forEach((c, k) => {
        const g = Float32Array.from({ length: c * c }, r), amp = 0.6 ** k;
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const u = (x / n) * c, v = (y / n) * c, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, e = a * a * (3 - 2 * a), f = b * b * (3 - 2 * b), q = (p: number, o: number) => g[(o % c) * c + (p % c)];
          out[y * n + x] += amp * mixed(mixed(q(i, j), q(i + 1, j), e), mixed(q(i, j + 1), q(i + 1, j + 1), e), f);
        }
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
    const r = await fetch(PATH + name);
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    const im = await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    const gl = this.gl, old = this.tex[slot], w = im.width;
    if (old && old.w >= w) return;
    const t = gl.createTexture()!, tile = slot === "wood" || slot === "braid", an = gl.getExtension("EXT_texture_filter_anisotropic");
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
    im.close();
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, tile ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    if (old) gl.deleteTexture(old.t);
    this.tex[slot] = { t, w };
    this.onload();
  }
  async load(told = () => {}) {
    const five = ["top", "side", "sun", "own", "near"], all = (n: number) => Promise.all(five.map((k) => this.fetch(k, `cell-${k}-${n}.avif`)));
    await Promise.all([all(256), this.fetch("wood", "wood.avif"), this.fetch("braid", "braid.avif")]);
    told();
    await all(512);
  }
  get ready() {
    return ["top", "side", "sun", "own", "near", "wood", "braid"].every((k) => this.tex[k]);
  }
  lay(tall: boolean, counts: number[]) {
    this.use(plan(tall, counts));
  }
  use(P: Plan) {
    const gl = this.gl, solid = (m: { v: number[]; i: number[] }) => this.shape(this.case_, { v: new Float32Array(m.v), i: new Uint32Array(m.i) }, [["p", 3], ["n", 3], ["uv", 2], ["m", 2]], []);
    this.P = P;
    if (!this.laid.has(P)) this.laid.set(P, { wood: solid(P.mesh), desk: P.desk ? solid(P.desk) : null });
    const had = this.laid.get(P)!, people = P.seats.reduce((a, s) => Math.max(a, s.n + 1), 0);
    this.wood = had.wood; this.desk = had.desk;
    if (this.on.length !== people) [this.a, this.b, this.t, this.on, this.peg] = [0, 0, 0, 0, 0].map(() => new Float32Array(people));
    const n = P.seats.length + P.calls.length;
    this.fixed = new Float32Array(n * 4); this.live = new Float32Array(n * 4); this.side = new Float32Array(n * 4);
    [...P.seats, ...P.calls].forEach((s, i) => { this.fixed[i * 4] = s.x; this.fixed[i * 4 + 1] = s.y; });
    for (const [k, d] of [[1, this.live], [2, this.side]] as const) { gl.bindBuffer(gl.ARRAY_BUFFER, this.near.insts[k]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); }
    this.told = NaN;
    const [x0, , x1, y1] = P.field, m = 50;
    this.cover = P.cover ?? [x0 - m, P.shelf - 20, x1 - x0 + 2 * m, y1 + m - P.shelf + 20];
  }
  size(W: number, H: number, dpr: number) {
    this.W = W; this.H = H; this.px = dpr;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
  }
  /** px a millimetre at the board, straight on */
  static scale(far: number, H: number) {
    return H / (2 * Math.tan(FOV / 2) * far);
  }
  static away(scale: number, H: number) {
    return H / (2 * Math.tan(FOV / 2) * scale);
  }
  at(p: V3) {
    return onScreen(this.M, p, this.W, this.H);
  }
  /** what the lamps throw round them, on a coarse grid over the board */
  private shine() {
    const gl = this.gl, w = 96, h = 48, a = this.acc, b = this.tmp, [X, Y, WW, HH] = this.cover, k = this.light.lamps;
    a.fill(0);
    const add = (x: number, y: number, v: number, amber: number) => {
      const u = ((x - X) / WW) * w - 0.5, q = ((y - 2.95 - Y) / HH) * h - 0.5, i = Math.floor(u), j = Math.floor(q), f = u - i, g = q - j;
      if (i < 0 || j < 0 || i > w - 2 || j > h - 2) return;
      const c = [1, mixed(0.62, 0.36, amber), mixed(0.32, 0.06, amber)], per = (v * 46 * w * h) / (WW * HH);
      for (const [p, o, z] of [[0, 0, (1 - f) * (1 - g)], [1, 0, f * (1 - g)], [0, 1, (1 - f) * g], [1, 1, f * g]]) for (let ch = 0; ch < 3; ch++) a[((j + o) * w + i + p) * 3 + ch] += per * z * c[ch];
    };
    this.P.seats.forEach((s) => s.n >= 0 && this.on[s.n] > 0.01 && add(s.x, s.y, this.on[s.n], (this.t[s.n] < 0.5 ? this.a : this.b)[s.n] > 2.5 ? 1 : 0));
    this.P.calls.forEach((s, i) => this.pilots[i] > 0.01 && add(s.x, s.y, this.pilots[i] * 1.4, 0));
    for (let pass = 0; pass < 2; pass++) for (const [src, dst, step, n, m] of [[a, b, 3, w, h], [b, a, w * 3, h, w]] as [Float32Array, Float32Array, number, number, number][]) {
      const line = step === 3 ? w * 3 : 3;
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) {
        const o = j * line + i * step + c, l = i ? o - step : o, r = i < n - 1 ? o + step : o;
        dst[o] = (src[l] + 2 * src[o] + src[r]) / 4;
      }
    }
    for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) this.glow[i * 4 + c] = Math.min(255, a[i * 3 + c] * k * 90);
    gl.bindTexture(gl.TEXTURE_2D, this.glowT);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.glow);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  private set(p: Prog) {
    const gl = this.gl, L = this.light, T = this.tex, u = p.u, b = this.P.box;
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(u.uView, false, this.M as Float32Array);
    gl.uniform3fv(u.uEye, this.pos);
    gl.uniform3fv(u.uTop, L.top); gl.uniform3fv(u.uSide, L.side); gl.uniform3fv(u.uSun, L.sun);
    gl.uniform4f(u.uPane, ...L.pane, L.tree);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform4f(u.uBox, ...this.cover);
    gl.uniform4f(u.uCase, ...b);
    gl.uniform2f(u.uExp, L.exposure, L.lamps);
    if (u.uWall) gl.uniform3fv(u.uWall, L.wall);
    if (u.uCast) gl.uniform4f(u.uCast, 0, 0, 0, 0);
    if (u.uMove) gl.uniform3f(u.uMove, 0, 0, 0), gl.uniform3f(u.uFoot, 0, 0, 0);
    ([["uShade", this.shade.t], ["uGlow", this.glowT], ["uNoise", this.noise], ["uWood", T.wood?.t], ["uBraid", T.braid?.t], ["uC0", T.top?.t], ["uC1", T.side?.t], ["uC2", T.sun?.t], ["uC3", T.own?.t], ["uC4", T.near?.t], ["uFace", this.face]] as const).forEach(([name, t], i) => {
      if (!u[name]) return;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t ?? this.noise);
      gl.uniform1i(u[name], i);
    });
    gl.activeTexture(gl.TEXTURE0 + 15);
  }
  /** how wide the lens is, in radians */
  lens = FOV;
  pos: V3 = [0, 0, 1];
  aim() {
    const e = this.eye, c = Math.cos(e.pitch);
    this.pos = [e.at[0] + e.far * Math.sin(e.yaw) * c, e.at[1] + e.far * Math.sin(e.pitch), e.at[2] + e.far * Math.cos(e.yaw) * c];
    this.M = camera(this.pos, e.at, this.lens, this.W / this.H, e.ox, e.oy, Math.max(4, e.far * 0.05), e.far * 6 + 1500);
  }
  render() {
    const gl = this.gl, P = this.P;
    this.aim();
    // who is where, if anything has changed since
    const { live, side, on } = this;
    P.seats.forEach((s, i) => {
      const o = i * 4, f = this.fixed;
      if (s.n < 0) { f[o + 2] = f[o + 3] = 5; return; }
      f[o + 2] = this.a[s.n]; f[o + 3] = this.b[s.n]; live[o] = this.t[s.n]; live[o + 1] = on[s.n]; live[o + 2] = smooth(0.4, 1, this.peg[s.n]);
      side[o] = s.left < 0 ? 0 : on[P.seats[s.left].n] || 0; side[o + 1] = s.right < 0 ? 0 : on[P.seats[s.right].n] || 0; side[o + 2] = s.above < 0 ? 0 : on[P.seats[s.above].n] || 0;
    });
    P.calls.forEach((_, i) => { live[(P.seats.length + i) * 4 + 1] = this.pilots[i]; this.fixed[(P.seats.length + i) * 4 + 2] = this.fixed[(P.seats.length + i) * 4 + 3] = i; });
    let sum = this.light.lamps;
    for (let i = 0; i < live.length; i += 4) sum += (live[i] * 1.7 + live[i + 1] + live[i + 2] * 0.7 + this.fixed[i + 2] * 0.013 + this.fixed[i + 3] * 0.017) * (1 + (i % 509) * 0.013);
    // close to, a place is a shape with a thousand faces: only those in view are drawn
    const close = (this.H / (2 * Math.tan(this.lens / 2) * this.eye.far)) * this.px > 3.2;
    let many = live.length / 4, put = [this.fixed, live, side];
    if (sum !== this.told) this.shine();
    if (close) {
      const keep: number[] = [], m = this.M;
      for (let i = 0; i < many; i++) {
        const x = this.fixed[i * 4], y = this.fixed[i * 4 + 1], w = m[3] * x + m[7] * y + m[15], a = (m[0] * x + m[4] * y + m[12]) / w, b = (m[1] * x + m[5] * y + m[13]) / w, e = 24 / (this.H / this.W) * 2 / w;
        if (w > 0 && Math.abs(a) < 1 + e * 2 && Math.abs(b) < 1 + e * 4) keep.push(i);
      }
      put = put.map((d) => { const o = new Float32Array(keep.length * 4); keep.forEach((i, k) => { for (let c = 0; c < 4; c++) o[k * 4 + c] = d[i * 4 + c]; }); return o; });
      many = keep.length;
    }
    if (close || this.culled || sum !== this.told) put.forEach((d, k) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.near.insts[k]); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); });
    this.told = sum; this.culled = close;
    // cords and plugs
    const cs = this.cords.filter((c) => !c.idle), ps = this.cords.filter((c) => !c.bare), cd = new Float32Array(cs.length * 20), pd = new Float32Array(ps.length * 12);
    ps.forEach((c, i) => pd.set([...c.end, 0, ...c.dir, 0, ...c.shell, 0], i * 12));
    cs.forEach((c, i) => {
      if (c.raw) {
        const [a, b, d, e, len, from] = c.raw;
        return cd.set([...a, c.r ?? 2.9, ...b, len, ...d, from, ...e, 1, ...c.colour, c.mark], i * 20);
      }
      const E = c.end, D = c.dir, S = c.seat, len = Math.hypot(E[0] - S[0], E[1] - S[1], E[2] - S[2]), k = c.slack;
      const p1: V3 = [S[0] + c.pull[0], S[1] + Math.max(6, len * 0.34) + c.pull[1], S[2] + 0.12 * len + c.pull[2]], p2: V3 = [E[0] - D[0] * len * 0.42, E[1] - D[1] * len * 0.42 - k * 0.55, E[2] - D[2] * len * 0.42 + k * 0.18];
      cd.set([...S, c.r ?? 2.9, ...p1, len * 1.18, ...p2, i * 0.37, ...E, 1, ...c.colour, c.mark], i * 20);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tube.insts[0]); gl.bufferData(gl.ARRAY_BUFFER, cd, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.plugs.insts[0]); gl.bufferData(gl.ARRAY_BUFFER, pd, gl.DYNAMIC_DRAW);
    const stops: number[] = [];
    P.seats.forEach((s) => {
      const p = s.n < 0 ? 0 : this.peg[s.n];
      if (p > 0.001) stops.push(s.x, s.y + 5.05, 0.4 + 46 * (1 - p) ** 2, smooth(0, 0.3, p) + 1e-3, 0.02, 0.05, 1, 0, 0.19, 0.03, 0.018, 1);
    });
    if (stops.length) gl.bindBuffer(gl.ARRAY_BUFFER, this.pegs_.insts[0]), gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(stops), gl.DYNAMIC_DRAW);
    // their shade on the board, for the room's lamps and for the window
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shade.f);
    gl.viewport(0, 0, 768, 768);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    if (cs.length) {
      this.set(this.cord);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.noise);
      gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO);
      gl.bindVertexArray(this.ribbon.vao);
      gl.uniform4f(this.cord.u.uCast, 0.242, 1.29, 0.30, 1);
      gl.drawElementsInstanced(gl.TRIANGLES, this.ribbon.n, gl.UNSIGNED_SHORT, 0, cs.length);
      gl.uniform4f(this.cord.u.uCast, -0.968, 0.807, 0.05, 2);
      if (this.light.sun[0] > 0.002) gl.drawElementsInstanced(gl.TRIANGLES, this.ribbon.n, gl.UNSIGNED_SHORT, 0, cs.length);
      gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.enable(gl.DEPTH_TEST);
    this.clear ? gl.clearColor(0, 0, 0, 0) : gl.clearColor(0.02, 0.016, 0.012, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const plugs = close ? this.plugs : this.plugsFar, tube = close ? this.tube : this.tubeFar;
    this.set(this.cell);
    gl.bindVertexArray(this.near.vao);
    // from across the room a place is a flat picture: the first two triangles
    gl.drawElementsInstanced(gl.TRIANGLES, close ? this.near.n : 6, gl.UNSIGNED_SHORT, 0, many);
    if (stops.length) {
      this.set(this.plug);
      gl.bindVertexArray(this.pegs_.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, this.pegs_.n, gl.UNSIGNED_SHORT, 0, stops.length / 12);
    }
    if (ps.length) {
      this.set(this.plug);
      gl.bindVertexArray(plugs.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, plugs.n, gl.UNSIGNED_SHORT, 0, ps.length);
    }
    if (cs.length) {
      this.set(this.cord);
      gl.bindVertexArray(tube.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, tube.n, gl.UNSIGNED_SHORT, 0, cs.length);
    }
    if (this.phone) {
      const { at, turn } = this.phone, D = P.dial;
      this.set(this.case_);
      gl.uniform3fv(this.case_.u.uMove, at);
      gl.uniform3f(this.case_.u.uFoot, at[0] - 26 * Math.sin(TURN), at[2] - 26, 1);
      this.set_ ??= this.shape(this.case_, body(2), [["p", 3], ["n", 3], ["uv", 2], ["m", 2]], []);
      for (const b of [this.set_, this.desk!]) gl.bindVertexArray(b.vao), gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_INT, 0);
      this.set(this.dial);
      const u = this.dial.u;
      gl.uniform3f(u.uC, at[0] + D.c[0], at[1] + D.c[1], at[2] + D.c[2]); gl.uniform3fv(u.uR, D.r); gl.uniform3fv(u.uU, D.u); gl.uniform3fv(u.uN, D.n); gl.uniform1f(u.uTurn, turn);
      gl.bindVertexArray(this.disc.vao);
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
    }
    // the wall last: most of it is hidden
    this.set(this.case_);
    gl.bindVertexArray(this.wood.vao);
    if (this.clear) gl.enable(gl.BLEND), gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.drawElements(gl.TRIANGLES, this.wood.n, gl.UNSIGNED_INT, 0);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
}
