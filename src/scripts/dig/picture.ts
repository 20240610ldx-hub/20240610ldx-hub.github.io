/** The renderer behind the dig: one rectangle, the pictures of the six cities, and the cut face below them. */
import { program, rgb, type Prog, type V3 } from "../gl";
import { FRAG, VERT } from "./glsl";

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mixed = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** from the top down: the order they are met in digging. Levels as in tools/kaifeng/deep/scene.py */
export const ERAS = ["qing", "ming", "jin", "song", "tang", "liang"] as const;
export type Era = (typeof ERAS)[number];
export const LEVEL = [-0.6, -4.3, -6.2, -8, -11, -13];
const HAZE: V3[] = [[0.92, 0.89, 0.82], [0.83, 0.88, 0.92], [0.94, 0.86, 0.74], [0.84, 0.9, 0.95], [0.86, 0.89, 0.9], [0.92, 0.87, 0.78]];
const REACH = [800, 950, 780, 1150, 900, 430];
const EYE = 24.5, WIDE = 100, DEEP = 14.9;
const PATH = "/kaifeng/deep/";

type Tex = { t: WebGLTexture; row: number; rows: number; w: number; h: number; sharp: number };
/** how black the sky is, part of the way from one city to the next */
export const storming = (f: number, flood: number) => clamp(flood * smooth(1.02, 0.8, f) * smooth(0.08, 0.4, f));
/** all that a moment of the picture depends on */
export interface State {
  /** 0 the Qing city … 5 Daliang, and every depth between */
  at: number;
  /** the ground is coming back under water, not going away in the wind */
  flood: number;
  dust: number;
  paper: number;
}

export class Picture {
  private gl: WebGL2RenderingContext;
  private p: Prog;
  private light: (Tex | null)[] = ERAS.map(() => null);
  private keys: (Tex | null)[] = ERAS.map(() => null);
  private cut: WebGLTexture;
  private noise: WebGLTexture;
  private boats: WebGLTexture | null = null;
  /** px a metre and the px where today's ground lies, in CSS px */
  m = 15;
  zero = 500;
  left = -50;
  W = 1;
  H = 1;
  time = 40;
  state: State = { at: 0, flood: 0, dust: 0, paper: 0 };
  night = 0;
  live = 1;
  paper: V3 = [0.97, 0.96, 0.92];
  onload = () => {};

  static make(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    return gl ? new Picture(gl, canvas) : null;
  }
  private constructor(gl: WebGL2RenderingContext, private canvas: HTMLCanvasElement) {
    this.gl = gl;
    this.p = program(gl, VERT, FRAG);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(this.p.a.p);
    gl.vertexAttribPointer(this.p.a.p, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    this.cut = this.flat([150, 118, 84]);
    this.noise = this.grain();
  }
  private flat(c: number[]) {
    const gl = this.gl, t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...c, 255]));
    return t;
  }
  /** four tiles of smooth noise in one, made here rather than fetched */
  private grain() {
    const gl = this.gl, n = 256, px = new Uint8Array(n * n * 4);
    let s = 1642;
    const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let c = 0; c < 4; c++) {
      const out = new Float32Array(n * n);
      let amp = 1;
      for (let cells = 8; cells <= 64; cells *= 2, amp *= 0.55) {
        const g = Float32Array.from({ length: cells * cells }, r), k = n / cells;
        for (let y = 0; y < n; y++)
          for (let x = 0; x < n; x++) {
            const i = Math.floor(x / k), j = Math.floor(y / k), u = x / k - i, v = y / k - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
            const at = (p: number, q: number) => g[(q % cells) * cells + (p % cells)];
            out[y * n + x] += amp * mixed(mixed(at(i, j), at(i + 1, j), a), mixed(at(i, j + 1), at(i + 1, j + 1), a), b);
          }
      }
      let lo = 9, hi = -9;
      for (const v of out) (lo = Math.min(lo, v)), (hi = Math.max(hi, v));
      out.forEach((v, i) => (px[i * 4 + c] = ((v - lo) / (hi - lo)) * 255));
    }
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return t;
  }
  private async fetch(name: string, alpha: PremultiplyAlpha = "none") {
    const r = await fetch(PATH + name);
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: alpha });
  }
  private texture(im: ImageBitmap, grey: boolean) {
    const gl = this.gl, t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (grey) gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (grey) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    } else {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    im.close();
    return t;
  }
  private swap(list: (Tex | null)[], i: number, next: Tex) {
    const old = list[i];
    if (old && old.sharp >= next.sharp) return;
    list[i] = next;
    if (old && old.rows === 1) this.gl.deleteTexture(old.t);
  }
  /** one city at a time, in the order the reader will meet them; first all six small */
  async load(told = () => {}) {
    const era = async (i: number, size: number) => {
      const [c, k] = await Promise.all([this.fetch(`${ERAS[i]}-${size}.avif`), size === 1600 ? this.fetch(`${ERAS[i]}-key.avif`) : null]);
      const [w, h] = [c.width, c.height];
      if (k) {
        const kw = k.width, kh = k.height;
        this.swap(this.keys, i, { t: this.texture(k, true), row: 0, rows: 1, w: kw, h: kh, sharp: 2 });
      }
      this.swap(this.light, i, { t: this.texture(c, false), row: 0, rows: 1, w, h, sharp: size });
      this.onload();
    };
    const face = async (n: number) => {
      const t = this.texture(await this.fetch(`cut-${n}.avif`), false);
      this.gl.deleteTexture(this.cut);
      this.cut = t;
      this.onload();
    };
    await Promise.all([era(0, 1600), face(1600)]);
    const all = Promise.all([this.fetch("small.avif"), this.fetch("small-key.avif")]).then(([c, k]) => {
      const w = c.width, h = c.height / 6, a = this.texture(c, false), b = this.texture(k, true);
      ERAS.forEach((_, i) => {
        this.swap(this.light, i, { t: a, row: i, rows: 6, w, h, sharp: 1 });
        this.swap(this.keys, i, { t: b, row: i, rows: 6, w, h, sharp: 1 });
      });
      this.onload();
    });
    await all;
    told();
    void this.fetch("boats.webp", "premultiply").then((b) => {
      const gl = this.gl, t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      this.boats = t;
      this.onload();
    }, () => {});
    for (let i = 1; i < 6; i++) await era(i, 1600);
    if (this.canvas.width > 1750) {
      await face(4800);
      for (let i = 0; i < 6; i++) await era(i, 2560);
    }
  }
  get ready() {
    return !!this.light[0];
  }
  /** how far down the pictures have come: the page never shows a city it does not have */
  get reach() {
    const n = this.light.findIndex((t) => !t);
    return n < 0 ? 5 : Math.max(0, n - 1);
  }
  size(W: number, H: number, dpr: number) {
    this.W = W;
    this.H = H;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    // the horizon stands about 30% down on a wide page, lower on a tall one, and the cut reaches the foot
    const tall = W / H < 0.9, hz = tall ? 0.37 : 0.3;
    this.m = Math.max(((1 - hz) * H) / (EYE + DEEP), W / (WIDE - 0.6));
    this.zero = H - DEEP * this.m;
    const wide = W / this.m, mid = clamp(7, -50 + wide / 2 + 0.3, 50 - wide / 2 - 0.3);
    this.left = (wide > 80 ? clamp(0, -50 + wide / 2 + 0.3, 50 - wide / 2 - 0.3) : mid) - wide / 2;
  }
  colours(paper: string, night: boolean) {
    this.paper = rgb(paper);
    this.night = night ? 1 : 0;
  }
  /** the level of the open ground at the front edge, for the staff beside it */
  front = 0;

  render() {
    const gl = this.gl, { u } = this.p, s = this.state, at = clamp(s.at, 0, this.reach);
    // between two cities the lower one (a) is being uncovered, the upper (b) is on its way out
    const i = Math.min(4, Math.floor(at)), f = at - i, a = i + 1, b = i;
    const lb = LEVEL[b], la = LEVEL[a];
    const A = this.light[a] ?? this.light[b], KA = this.keys[a] ?? this.keys[b], B = this.light[b], KB = this.keys[b];
    if (!A || !KA || !B || !KB) return;
    const up = 1 - smooth(0.02, 0.32, f), open = 1 - smooth(0.12, 0.36, f);
    const soil = f < 0.24 ? lb : mixed(lb, la - 4.4, Math.pow(smooth(0.2, 1, f), 0.92));
    this.front = f < 0.24 ? lb : Math.max(soil, la);
    const px = this.canvas.width / this.W;
    gl.useProgram(this.p.p);
    const tex = (n: number, name: string, t: WebGLTexture) => {
      gl.activeTexture(gl.TEXTURE0 + n);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform1i(u[name], n);
    };
    tex(0, "uA", A.t);
    tex(1, "uB", B.t);
    tex(2, "uKA", KA.t);
    tex(3, "uKB", KB.t);
    tex(4, "uCut", this.cut);
    tex(5, "uN", this.noise);
    // light and key may come from different files; both are cut to the same frame
    const place = (name: string, t: Tex) => gl.uniform4f(u[name], t.row / t.rows, 1 / t.rows, 1 / t.w, 1 / t.h);
    for (const [n, t] of [["uRA", A], ["uRB", B], ["uRKA", KA], ["uRKB", KB]] as const) place(n, t);
    // two boats on whichever canal is open; they are moored before the ground closes
    const city = f < 0.5 ? b : a, near = Math.abs(at - city), afloat = this.boats && city > 0 && near < 0.16 && !s.paper ? 1 - smooth(0.1, 0.16, near) : 0;
    if (this.boats) tex(6, "uS", this.boats);
    const float = [[19, 0.62, 20], [23.4, -0.45, 62]].flatMap(([y, v, x0]) => {
      const k = 95 / (95 + y), x = ((((x0 + v * this.time) % 170) + 170) % 170) - 85;
      return [x * k, EYE + (LEVEL[city] - 2.3 - EYE) * k, Math.sign(v), afloat];
    });
    gl.uniform4fv(u["uBoat[0]"], float);
    gl.uniform2f(u.uSize, this.canvas.width, this.canvas.height);
    gl.uniform3f(u.uView, this.left, this.zero / this.m, 1 / (this.m * px));
    gl.uniform2f(u.uLev, la, lb);
    gl.uniform4f(u.uSoil, soil, up, open, s.flood);
    // the water runs ahead of the silt it leaves, and is gone before the next city stands
    const rise = s.flood * smooth(1, 0.8, f) * smooth(0.12, 0.42, f);
    gl.uniform4f(u.uWater, Math.max(soil, la - 2.3) + 4.6 * rise, clamp(rise * 4), 1, this.time);
    const mid = Math.sin(Math.PI * clamp(f)) ** 1.4;
    gl.uniform4f(u.uAir, clamp(s.dust * mid * (1 - s.flood)), storming(f, s.flood), this.night, s.paper);
    gl.uniform3f(u.uHazeA, ...HAZE[b]);
    gl.uniform3f(u.uHazeB, ...HAZE[a]);
    gl.uniform3f(u.uPaper, ...this.paper);
    gl.uniform1f(u.uMix, smooth(0.15, 0.85, f));
    gl.uniform1f(u.uReach, mixed(REACH[b], REACH[a], f));
    gl.uniform1f(u.uLive, this.live);
    gl.uniform1f(u.uOut, 0.02 + 90 * smooth(0.2, 1, f) ** 1.7);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
