/**
 * A screen made of characters: any picture handed to it as a texture comes out as type.
 *
 * Most ASCII renderers look up one brightness per cell in a ramp (" .:-=+*#%@"), which blurs every
 * edge to the size of a letter. Here each cell is sampled in six places, two across and three down,
 * and the character chosen is the one whose own ink lies most like that: a roof line finds "/",
 * a window sill finds "_", a corner "L". The shapes are not assumed; every glyph is drawn once in
 * the real font and measured. The choice is a table of 6^6 entries made at the start, so a frame
 * costs two small passes on the graphics card.
 *
 *   picture (2 × 3 samples to a cell, each the mean of `fine` × `fine`)
 *     → cells: which character, how strong, how warm   (one pixel to a cell)
 *     → page:  the character's own pixels, from the atlas
 *
 * Text can be written straight into cells (`write`), a CJK character taking two.
 *
 * The picture's channels: r brightness, g warm light, b cool light, a day (0 light ink on a dark
 * page, 1 dark ink on paper), so night can turn to day cell by cell.
 */
import { program, type Prog, type Shaders } from "../gl";
import { chooser, measure } from "./glyphs";

export const LEVELS = 6;
const W = LEVELS ** 3; // the table is a W × W texture
const PRINTABLE = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i));

export interface Look {
  /** page and ink, by night and by day; the two lights by night and by day: 0..1 each */
  night: [number, number, number];
  nightInk: [number, number, number];
  day: [number, number, number];
  dayInk: [number, number, number];
  warm: [number, number, number];
  cool: [number, number, number];
  warmDay: [number, number, number];
  coolDay: [number, number, number];
}

const QUAD = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`;

const CELLS = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
uniform sampler2D src;
uniform usampler2D lut, words;
uniform ivec2 dims;
uniform float crisp, gain;
layout(location = 0) out vec4 a;
layout(location = 1) out vec4 b;
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy); // row 0 is the top one
  float v[6];
  float m = 0.0;
  vec4 s = vec4(0.0);
  for (int i = 0; i < 6; i++) {
    vec2 q = (vec2(c) + (vec2(i % 2, i / 2) + 0.5) / vec2(2.0, 3.0)) / vec2(dims);
    vec4 t = texture(src, vec2(q.x, 1.0 - q.y));
    s += t;
    v[i] = clamp(mix(t.r, 1.0 - t.r, step(0.5, t.a)) * gain, 0.0, 1.0);
    m = max(m, v[i]);
  }
  s /= 6.0;
  uint k = 0u, p = 1u;
  float mean = 0.0;
  for (int i = 0; i < 6; i++) {
    // the cell's own contrast is raised, so that an edge falls on one side of it or the other
    float x = m > 0.0 ? pow(v[i] / m, crisp) * m : 0.0;
    mean += v[i] / 6.0;
    k += uint(clamp(x * ${(LEVELS - 1).toFixed(1)} + 0.5, 0.0, ${(LEVELS - 1).toFixed(1)})) * p;
    p *= ${LEVELS}u;
  }
  uint slot = texelFetch(lut, ivec2(int(k) % ${W}, int(k) / ${W}), 0).r;
  float force = mix(0.34, 1.0, smoothstep(0.02, 0.62, mean));
  vec2 light = s.gb;
  uvec4 w = texelFetch(words, c, 0);
  float turned = float(w.a);
  if (w.r > 0u) {
    slot = w.r;
    force = float(w.g) / 255.0;
    light = vec2(w.b == 1u ? 1.0 : 0.0, w.b == 2u ? 1.0 : 0.0);
  }
  a = vec4(float(slot & 255u) / 255.0, float(slot >> 8) / 255.0, light);
  b = vec4(force, step(0.5, s.a), mean, turned);
}`;

const PAGE = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D cellA, cellB, atlas;
uniform ivec2 dims, cell;
uniform int across;
uniform float high;
uniform vec3 night, nightInk, day, dayInk, warm, cool, warmDay, coolDay;
uniform vec4 calm; // from, to (in columns; from > to: none), how much is left there, the same for the foot in rows
uniform float alpha;
out vec4 o;
void main() {
  ivec2 p = ivec2(int(gl_FragCoord.x), int(high - gl_FragCoord.y));
  ivec2 c = p / cell;
  bool off = c.x >= dims.x || c.y >= dims.y;
  if (off) c = min(c, dims - 1);
  vec4 A = texelFetch(cellA, c, 0), B = texelFetch(cellB, c, 0);
  int slot = int(A.r * 255.0 + 0.5) + int(A.g * 255.0 + 0.5) * 256;
  ivec2 at = ivec2(slot % across, slot / across) * cell + p % cell;
  float ink = off ? 0.0 : texelFetch(atlas, at, 0).r;
  // turned over: a lit panel with the character cut out of it
  if (B.a > 0.5) ink = off ? 0.0 : 1.0 - ink * 0.92;
  float left = calm.x < calm.y ? mix(calm.z, 1.0, smoothstep(calm.x, calm.y, float(c.x))) : 1.0;
  float d = B.g;
  vec3 paper = mix(night, day, d), tone = mix(nightInk, dayInk, d);
  tone = mix(tone, mix(warm, warmDay, d), clamp(A.b, 0.0, 1.0));
  tone = mix(tone, mix(cool, coolDay, d), clamp(A.a, 0.0, 1.0));
  o = vec4(mix(paper, tone, ink * B.r * left), 1.0) * alpha;
}`;

export interface Font {
  family: string;
  /** cell in css pixels and the size of the type in it */
  cell: [number, number];
  size: number;
  weight?: number;
  /** characters the picture may use for shapes and for even tones, dark to light */
  chars?: string;
  ramp?: string;
}

const wide = (ch: string) => /[\u1100-\u115f\u2e80-\u9fff\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]|[“”‘’…—·]/.test(ch);

export class Screen {
  cols = 1;
  rows = 1;
  /** cell in device pixels */
  cw = 7;
  ch = 14;
  dpr = 1;
  private slot = new Map<string, number>([[" ", 0]]);
  private words = new Uint16Array(4);
  private stale = true;
  private cells: Prog;
  private page: Prog;
  private tex: Record<"lut" | "words" | "atlas" | "a" | "b", WebGLTexture>;
  private fbo: WebGLFramebuffer;
  private across = 1;
  private font: Font;
  private more = "";
  private made = "";

  /** what it is drawn with, for `ahead` */
  static readonly shaders: Shaders[] = [[QUAD, CELLS], [QUAD, PAGE]];
  /** `text`: everything that will ever be written into cells, so its characters can be drawn beforehand */
  constructor(readonly gl: WebGL2RenderingContext, font: Font, text = "") {
    this.font = font;
    this.more = text;
    this.cells = program(gl, QUAD, CELLS);
    this.page = program(gl, QUAD, PAGE);
    this.tex = Object.fromEntries(["lut", "words", "atlas", "a", "b"].map((k) => [k, gl.createTexture()])) as Screen["tex"];
    this.fbo = gl.createFramebuffer() as WebGLFramebuffer;
  }
  /** another cell and type size, from the next `fit` on */
  set(cell: [number, number], size: number) {
    this.font = { ...this.font, cell, size };
  }
  /** the page's size in css pixels; draws the type again when the pixel ratio changes */
  fit(w: number, h: number, dpr: number) {
    const f = this.font;
    this.dpr = dpr;
    this.cw = Math.max(3, Math.round(f.cell[0] * dpr));
    this.ch = Math.max(5, Math.round(f.cell[1] * dpr));
    this.cols = Math.max(1, Math.ceil((w * dpr) / this.cw));
    this.rows = Math.max(1, Math.ceil((h * dpr) / this.ch));
    const key = `${this.cw}x${this.ch}`;
    if (key !== this.made) this.cut(key);
    this.words = new Uint16Array(this.cols * this.rows * 4);
    this.stale = true;
    const gl = this.gl;
    for (const k of ["a", "b"] as const) {
      gl.bindTexture(gl.TEXTURE_2D, this.tex[k]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.cols, this.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      this.near();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex.a, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.tex.b, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  private near() {
    const gl = this.gl;
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  /** draws every character, measures the ASCII ones, and makes the table from shapes to characters */
  private cut(key: string) {
    this.made = key;
    const { gl, cw, ch, dpr, font } = this;
    const extra = [...new Set([...this.more])].filter((c) => c > "~" || c < " ").filter((c) => c.trim());
    const need = PRINTABLE.length + extra.reduce((n, c) => n + (wide(c) ? 2 : 1), 0) + 8;
    this.across = Math.floor(2048 / cw) & ~1;
    const canvas = document.createElement("canvas");
    canvas.width = this.across * cw;
    canvas.height = Math.ceil(need / this.across) * ch;
    const g = canvas.getContext("2d", { willReadFrequently: true })!;
    g.fillStyle = "#fff";
    g.textBaseline = "alphabetic";
    const size = font.size * dpr, base = Math.round(ch * 0.5 + size * 0.36), face = (px: number) => `${font.weight ?? 500} ${px}px ${font.family}`;
    let n = 0;
    this.slot = new Map();
    const put = (c: string, w: number) => {
      if (n % this.across > this.across - w) n = Math.ceil(n / this.across) * this.across;
      this.slot.set(c, n);
      const x = (n % this.across) * cw, y = Math.floor(n / this.across) * ch;
      g.save();
      g.beginPath();
      g.rect(x, y, cw * w, ch);
      g.clip();
      // a wide character is set as large as its two cells allow
      g.font = face(w > 1 ? Math.min(cw * 2, size * 1.12) : size);
      g.fillText(c, x + (cw * w - g.measureText(c).width) / 2, y + base);
      g.restore();
      n += w;
    };
    PRINTABLE.forEach((c) => put(c, 1));
    extra.forEach((c) => put(c, wide(c) ? 2 : 1));
    gl.bindTexture(gl.TEXTURE_2D, this.tex.atlas);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const all = g.getImageData(0, 0, canvas.width, canvas.height).data, red = new Uint8Array(canvas.width * canvas.height);
    for (let i = 0; i < red.length; i++) red[i] = all[i * 4 + 3];
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, canvas.width, canvas.height, 0, gl.RED, gl.UNSIGNED_BYTE, red);
    this.near();

    // the table from six tones to a character, for every combination of levels
    const pick = chooser(measure(font.family, font.weight ?? 500, ch / cw, size / cw, font.chars), font.ramp);
    const table = new Uint8Array(W * W), q = new Float32Array(6);
    for (let k = 0; k < table.length; k++) {
      for (let i = 0, r = k; i < 6; i++, r = Math.floor(r / LEVELS)) q[i] = (r % LEVELS) / (LEVELS - 1);
      table[k] = this.slot.get(pick.shape(q)) ?? 0;
    }
    gl.bindTexture(gl.TEXTURE_2D, this.tex.lut);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, W, W, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, table);
    this.near();
  }

  // ---------------------------------------------------------------- words in cells
  clear() {
    this.words.fill(0);
    this.stale = true;
  }
  /** how many cells a string takes */
  static width = (s: string) => [...s].reduce((n, c) => n + (wide(c) ? 2 : 1), 0);
  /** writes from a cell to the right, `light` 0 plain, 1 warm, 2 cool; blanks cover the picture too when
      `solid`; `turned`: the characters are cut out of a lit panel */
  write(x: number, y: number, s: string, force = 1, light = 0, solid = false, turned = false) {
    if (y < 0 || y >= this.rows) return;
    for (const c of s) {
      const w = wide(c) ? 2 : 1, slot = this.slot.get(c);
      for (let k = 0; k < w; k++) {
        const q = x + k;
        if (q < 0 || q >= this.cols) continue;
        // slot 0 means "the picture": a solid blank is written as the last, empty slot
        const v = slot ? slot + k : solid ? 65535 : 0;
        if (v) this.words.set([v === 65535 ? this.blank : v, Math.round(Math.max(0, Math.min(1, force)) * 255), light, turned ? 1 : 0], (y * this.cols + q) * 4);
      }
      x += w;
    }
    this.stale = true;
  }
  /** an empty slot that is not slot 0 */
  private get blank() {
    return Math.max(...this.slot.values()) + 3;
  }

  // ---------------------------------------------------------------- drawing
  /** the size the picture should be drawn at, `fine` samples to each of a cell's six parts, each way */
  size = (fine = 2): [number, number] => [this.cols * 2 * fine, this.rows * 3 * fine];
  draw(src: WebGLTexture, look: Look, o: { crisp?: number; gain?: number; calm?: [number, number, number]; alpha?: number } = {}) {
    const gl = this.gl;
    if (this.stale) {
      gl.bindTexture(gl.TEXTURE_2D, this.tex.words);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16UI, this.cols, this.rows, 0, gl.RGBA_INTEGER, gl.UNSIGNED_SHORT, this.words);
      this.near();
      this.stale = false;
    }
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    const set = (P: Prog, t: [string, WebGLTexture][]) => {
      gl.useProgram(P.p);
      t.forEach(([n, x], i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, x);
        gl.uniform1i(P.u[n], i);
      });
      gl.uniform2i(P.u.dims, this.cols, this.rows);
    };
    set(this.cells, [["src", src], ["lut", this.tex.lut], ["words", this.tex.words]]);
    gl.uniform1f(this.cells.u.crisp, o.crisp ?? 1.7);
    gl.uniform1f(this.cells.u.gain, o.gain ?? 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.viewport(0, 0, this.cols, this.rows);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const P = this.page;
    set(P, [["cellA", this.tex.a], ["cellB", this.tex.b], ["atlas", this.tex.atlas]]);
    gl.uniform2i(P.u.cell, this.cw, this.ch);
    gl.uniform1i(P.u.across, this.across);
    gl.uniform1f(P.u.high, gl.canvas.height);
    for (const [k, v] of Object.entries(look)) gl.uniform3fv(P.u[k], v as number[]);
    const c = o.calm ?? [1, 0, 1];
    gl.uniform4f(P.u.calm, c[0], c[1], c[2], 0);
    gl.uniform1f(P.u.alpha, o.alpha ?? 1);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /** what is on the screen, as text */
  read(): string {
    const gl = this.gl, d = new Uint8Array(this.cols * this.rows * 4), of = new Map([...this.slot].map(([c, s]) => [s, c]));
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.readPixels(0, 0, this.cols, this.rows, gl.RGBA, gl.UNSIGNED_BYTE, d);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const out: string[] = [];
    for (let y = 0; y < this.rows; y++) {
      let line = "";
      for (let x = 0; x < this.cols; x++) {
        const i = (y * this.cols + x) * 4, c = of.get(d[i] + d[i + 1] * 256) ?? " ";
        line += c;
        if (wide(c)) x++;
      }
      out.push(line.replace(/\s+$/, ""));
    }
    return out.join("\n");
  }
}

/** a picture to draw into, read back smoothly by the screen */
export class Plate {
  tex: WebGLTexture;
  fbo: WebGLFramebuffer;
  w = 0;
  h = 0;
  constructor(private gl: WebGL2RenderingContext) {
    this.tex = gl.createTexture() as WebGLTexture;
    this.fbo = gl.createFramebuffer() as WebGLFramebuffer;
  }
  fit(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    const gl = this.gl;
    [this.w, this.h] = [w, h];
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}
export const hex = (s: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255) as [number, number, number];
