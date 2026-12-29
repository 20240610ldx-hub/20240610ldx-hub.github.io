/**
 * The dots of the explore map: draws a layout from solve.ts and moves between layouts.
 *
 * A dot belongs to a county, and a county keeps its dots. So between two questions every county's
 * dots fly from where they stood to where the new question puts them, and when a cell opens each of
 * its dots splits into the smaller units the new scale counts in. A move can be cut short: the next
 * one starts from wherever the dots are at that moment.
 *
 * The year is counted out per county: `lead` is how many of its dots the chosen year still holds,
 * `lag` follows a little behind, and the dots between the two are the ones turning colour as they
 * go. Gone dots stay as faint marks, so a cell keeps its 2025 outline.
 *
 * WebGL2 points, one draw call; nothing runs while nothing moves. Without WebGL2 the same states
 * are drawn on a 2D canvas, without the flights.
 */
import { ahead, program, type Prog } from "../gl";
import type { DotCloud } from "./morph";
import type { Solved } from "./solve";

const VERT = `#version 300 es
precision highp float;
in vec2 aFrom, aTo;
in vec4 aWho;   // cell, county, turn, seed
in vec3 aFade;  // alpha at the start, at the end; when it sets off
uniform vec2 uView, uOff;
uniform float uT, uClock, uDpr, uSize, uGhost;
uniform vec4 uCell[64];              // focus, quiet, label x, y
uniform vec4 uLead[26], uLag[26], uBase[26];
uniform vec3 uInk, uHue, uNew;
flat out vec4 vCol;
flat out vec2 vPx; // the square drawn, and the dot in it, device px
float of(vec4 a[26], int i) { return a[i >> 2][i & 3]; }
void main() {
  int c = int(aWho.x), p = int(aWho.y);
  float t = clamp((uT - aFade.z) / 0.62, 0., 1.);
  float e = t < .5 ? 8. * t * t * t * t : 1. - pow(-2. * t + 2., 4.) / 2.;
  vec2 d = aTo - aFrom;
  float len = length(d);
  // each county's flock bends its own way
  vec2 side = len > 1. ? vec2(-d.y, d.x) / len : vec2(0.);
  float sway = (fract(aWho.y * .618 + .3) - .5) * .5 + (aWho.w - .5) * .05;
  vec2 at = mix(aFrom, aTo, e) + side * sin(3.14159 * e) * len * sway * .6;

  vec4 C = uCell[c];
  float focus = C.x, quiet = C.y;
  // under the pointer the dots drift round the label, ring after ring
  vec2 r = aTo - C.zw;
  float rl = max(length(r * vec2(.8, 1.2)), 1.);
  float w = uClock * 1.9 - rl * .085;
  at += (r / rl * sin(w) * 1.5 + vec2(-r.y, r.x) / rl * cos(w * .8 + aWho.w) * 1.9) * focus * smoothstep(0., 26., rl);

  float lead = of(uLead, p), lag = of(uLag, p), base = of(uBase, p);
  float turn = aWho.z + .5;
  vec3 col = mix(uInk, uHue, focus);
  float a = .86, size = uSize;
  float lo = min(lead, lag), hi = max(lead, lag);
  if (turn > hi) {
    a = turn <= base ? uGhost : 0.;
    col = uHue;
    size *= .95;
  } else if (turn > lo) {
    float k = (turn - lo) / max(hi - lo, .001);
    if (lag > lead) { // leaving
      col = uHue;
      a = mix(1., uGhost, k * k);
      size *= 1. + .55 * (1. - k);
    } else {          // arriving
      col = mix(col, uNew, k);
      a = mix(.86, .2, k * k);
      size *= 1. + .4 * (1. - k);
    }
  }
  a *= mix(1., .3, quiet) * mix(aFade.x, aFade.y, smoothstep(aFade.x > aFade.y ? .1 : 0., aFade.x > aFade.y ? .8 : .45, t));
  vPx = vec2(ceil(size * uDpr) + 2., size * uDpr);
  vCol = vec4(col, a);
  vec2 q = (at + uOff) / uView * 2. - 1.;
  gl_Position = a < .004 ? vec4(2., 2., 0., 1.) : vec4(q.x, -q.y, 0., 1.);
  gl_PointSize = vPx.x;
}`;
const FRAG = `#version 300 es
precision highp float;
flat in vec4 vCol;
flat in vec2 vPx;
out vec4 o;
void main() {
  float d = length(gl_PointCoord - .5) * vPx.x;
  float a = vCol.a * clamp(vPx.y * .5 + .5 - d, 0., 1.);
  if (a < .003) discard;
  o = vec4(vCol.rgb * a, a);
}`;

export type RGB = [number, number, number];
export interface Counts {
  /** per county: dots in the chosen year, and in 2025 */
  lead: Float32Array;
  base: Float32Array;
}
/** a move's particles; `keep` maps each dot of the layout to the particle that will be it */
interface Flight {
  n: number;
  from: Float32Array;
  to: Float32Array;
  who: Float32Array;
  fade: Float32Array;
  keep: Int32Array;
}
const PLACES = ["aFrom", "aTo", "aWho", "aFade"];
const KIND: WebGLContextAttributes = { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" };
const PAD = 48; // room round the map for dots in flight
const quart = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
const seedOf = (j: number) => {
  const s = Math.sin(j * 12.9898 + 4.1) * 43758.5453;
  return s - Math.floor(s);
};

export class Field {
  readonly still: boolean;
  L: Solved | null = null;
  private gl: WebGL2RenderingContext | null;
  private c2: CanvasRenderingContext2D | null = null;
  private prog!: Prog;
  private vao!: WebGLVertexArrayObject;
  private buf: WebGLBuffer[] = [];
  private n = 0;
  private flight: Flight | null = null;
  private t0 = 0;
  private dur = 1500;
  private raf = 0;
  private last = 0;
  private on = true;
  private focus = new Float32Array(64);
  private quiet = new Float32Array(64);
  private hot = -1;
  private held = -1;
  private lead = new Float32Array(104);
  private lag = new Float32Array(104);
  private goal = new Float32Array(104);
  private base = new Float32Array(104);
  private hush = 0;
  private W = 0;
  private H = 0;
  private dpr = 1;
  private ink: RGB = [0.08, 0.08, 0.07];
  private hue: RGB = [0.78, 0.38, 0.25];
  private grow: RGB = [0.47, 0.55, 0.36];
  private ghost = 0.2;

  /** to be waited for before the field is made: its program, built while the page goes on */
  static async prepare(cv: HTMLCanvasElement) {
    const gl = cv.getContext("webgl2", KIND);
    if (gl) await ahead(gl, [[VERT, FRAG, PLACES]]);
  }
  constructor(private cv: HTMLCanvasElement, still: boolean) {
    this.still = still;
    this.gl = cv.getContext("webgl2", KIND);
    if (this.gl) this.setup();
    else this.c2 = cv.getContext("2d");
    cv.style.inset = `-${PAD}px`;
    cv.addEventListener("webglcontextlost", (e) => e.preventDefault());
    cv.addEventListener("webglcontextrestored", () => {
      this.setup();
      if (this.L) this.place(this.L);
    });
    new IntersectionObserver(([e]) => {
      this.on = e.isIntersecting;
      if (this.on) this.kick();
    }).observe(cv);
  }
  private setup() {
    const gl = this.gl!;
    const names = PLACES;
    this.prog = program(gl, VERT, FRAG, names);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    this.buf = [2, 2, 4, 3].map((size, i) => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 0, 0);
      return b;
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  size(w: number, h: number) {
    this.W = w;
    this.H = h;
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.cv.style.width = `${w + PAD * 2}px`;
    this.cv.style.height = `${h + PAD * 2}px`;
    this.cv.width = Math.round((w + PAD * 2) * this.dpr);
    this.cv.height = Math.round((h + PAD * 2) * this.dpr);
  }
  colours(ink: RGB, hue: RGB, grow: RGB, ghost: number) {
    Object.assign(this, { ink, hue, grow, ghost });
    this.kick();
  }

  // ---------------------------------------------------------------- where the dots go
  private upload(F: Flight) {
    this.flight = F;
    this.n = F.n;
    const gl = this.gl;
    if (!gl) return;
    [F.from, F.to, F.who, F.fade].forEach((d, i) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf[i]);
      gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    });
  }
  /** put a layout up without a move */
  place(L: Solved) {
    const n = L.n, from = new Float32Array(n * 2), who = new Float32Array(n * 4), fade = new Float32Array(n * 3), keep = new Int32Array(n);
    for (let j = 0; j < n; j++) {
      from[j * 2] = L.x[j];
      from[j * 2 + 1] = L.y[j];
      who.set([L.cell[j], L.part[j], L.rank[j], seedOf(j)], j * 4);
      fade.set([1, 1, 0], j * 3);
      keep[j] = j;
    }
    this.L = L;
    this.upload({ n, from, to: from, who, fade, keep });
    this.t0 = -1e9;
    this.focus.fill(0);
    this.quiet.fill(0);
    this.kick();
  }
  /** where a particle is `t` of the way through the move under way: the shader's own sums */
  private now(k: number, t: number, out: Float32Array) {
    const F = this.flight!;
    const u = Math.min(1, Math.max(0, (t - F.fade[k * 3 + 2]) / 0.62)), e = quart(u);
    const ax = F.from[k * 2], ay = F.from[k * 2 + 1], dx = F.to[k * 2] - ax, dy = F.to[k * 2 + 1] - ay;
    const p = F.who[k * 4 + 1] * 0.618 + 0.3;
    const s = Math.sin(Math.PI * e) * ((p - Math.floor(p) - 0.5) * 0.5 + (F.who[k * 4 + 3] - 0.5) * 0.05) * 0.6;
    out[0] = ax + dx * e - dy * s;
    out[1] = ay + dy * e + dx * s;
    const f0 = F.fade[k * 3], f1 = F.fade[k * 3 + 1];
    const v = f0 > f1 ? Math.min(1, Math.max(0, (u - 0.1) / 0.7)) : Math.min(1, u / 0.45);
    out[2] = f0 + (f1 - f0) * v * v * (3 - 2 * v);
  }
  /**
   * Fly to another layout. `heart` is where the opened cell stood: the dots without a place in the
   * new layout move away from it, and the move spreads outward from there.
   */
  fly(L: Solved, heart?: { x: number; y: number }) {
    const O = this.L, F = this.flight;
    if (!O || !F || this.still || !this.gl || document.hidden) return this.place(L);
    const t = Math.min(1, (performance.now() - this.t0) / this.dur);
    const p = new Float32Array(3);
    const hx = heart?.x ?? this.W / 2, hy = heart?.y ?? this.H / 2, far = Math.hypot(this.W, this.H);
    const units = Math.max(O.span.length, L.span.length) / 2;
    let n = 0;
    const count = (S: Solved, u: number) => (u * 2 < S.span.length ? S.span[u * 2 + 1] - S.span[u * 2] : 0);
    for (let u = 0; u < units; u++) {
      const a = count(O, u), b = count(L, u);
      n += b === 0 ? a : Math.max(a, b);
    }
    // particles still fading out of the last move fade on
    const strays: number[] = [];
    if (t < 1) for (let k = 0; k < F.n; k++) if (F.fade[k * 3 + 1] === 0) strays.push(k);
    n += strays.length;
    const from = new Float32Array(n * 2), to = new Float32Array(n * 2), who = new Float32Array(n * 4), fade = new Float32Array(n * 3), keep = new Int32Array(L.n);
    let k = 0;
    const away = (x: number, y: number, j: number) => {
      const dx = x - hx, dy = y - hy, l = Math.hypot(dx, dy) || 1, go = 46 + 50 * seedOf(j + 7);
      to[k * 2] = x + (dx / l) * go;
      to[k * 2 + 1] = y + (dy / l) * go;
    };
    for (let u = 0; u < units; u++) {
      const a = count(O, u), b = count(L, u), oa = a ? O.span[u * 2] : 0, ob = b ? L.span[u * 2] : 0;
      const m = b === 0 ? a : Math.max(a, b);
      for (let i = 0; i < m; i++, k++) {
        const o = a ? oa + Math.floor((i * a) / m) : -1, d = b ? ob + Math.floor((i * b) / m) : -1;
        const oNew = o >= 0 && (i === 0 || Math.floor(((i - 1) * a) / m) !== o - oa), dNew = d >= 0 && (i === 0 || Math.floor(((i - 1) * b) / m) !== d - ob);
        if (o >= 0) this.now(F.keep[o], t, p);
        else {
          p[0] = L.x[d] + (hx - L.x[d]) * 0.12;
          p[1] = L.y[d] + (hy - L.y[d]) * 0.12;
        }
        from[k * 2] = p[0];
        from[k * 2 + 1] = p[1];
        if (d >= 0) {
          to[k * 2] = L.x[d];
          to[k * 2 + 1] = L.y[d];
          if (dNew) keep[d] = k;
          who.set([L.cell[d], u, L.rank[d], seedOf(k)], k * 4);
        } else {
          away(p[0], p[1], k);
          // its county is not in the new layout: no turn to wait for, it goes from what it was
          who.set([63, u, -1, seedOf(k)], k * 4);
        }
        const off = Math.hypot(p[0] - hx, p[1] - hy) / far;
        const was = d < 0 && O.rank[o] + 0.5 > this.lead[u] ? this.ghost / 0.86 : 1;
        fade.set([o < 0 ? 0 : oNew ? was : 0, dNew ? 1 : 0, d < 0 ? 0 : 0.3 * off + 0.08 * seedOf(k + 3)], k * 3);
      }
    }
    for (const s of strays) {
      this.now(s, t, p);
      from[k * 2] = p[0];
      from[k * 2 + 1] = p[1];
      to[k * 2] = F.to[s * 2];
      to[k * 2 + 1] = F.to[s * 2 + 1];
      who.set(F.who.subarray(s * 4, s * 4 + 4), k * 4);
      fade.set([p[2], 0, 0], k * 3);
      k++;
    }
    this.L = L;
    this.upload({ n, from, to, who, fade, keep });
    this.focus.fill(0);
    this.quiet.fill(0);
    this.t0 = performance.now();
    this.kick();
  }
  get flying() {
    return performance.now() - this.t0 < this.dur;
  }

  // ---------------------------------------------------------------- states
  /**
   * The year's counts. After a `fly` (`moved`) they are counts of other units: each county keeps the
   * part of itself it was showing while it flies, and only then counts on to the new year.
   */
  counts(c: Counts, moved = false) {
    if (this.still) return this.settle(c);
    if (moved) {
      for (let u = 0; u < c.base.length; u++) this.lead[u] = this.lag[u] = c.base[u] * (this.base[u] > 0 ? this.lead[u] / this.base[u] : 1);
      this.hush = performance.now() + this.dur * 0.72;
    }
    this.goal.set(c.lead);
    this.base.set(c.base);
    this.kick();
  }
  /** the counts at once, for a layout re-made at another size */
  settle(c: Counts) {
    this.goal.set(c.lead);
    this.base.set(c.base);
    this.lead.set(c.lead);
    this.lag.set(c.lead);
    this.hush = 0;
    this.kick();
  }
  /** the cell under the pointer, and the one chosen */
  mark(hot: number, held: number) {
    this.hot = hot;
    this.held = held;
    this.kick();
  }

  /** Snapshot currently visible dots in viewport CSS coordinates for cross-mode particle flights */
  snapshotViewportDots(): DotCloud {
    const L = this.L;
    if (!L || !L.n) {
      return { x: new Float32Array(0), y: new Float32Array(0), rgba: new Float32Array(0), size: new Float32Array(0) };
    }
    const r = this.cv.getBoundingClientRect();
    const ox = r.left + PAD, oy = r.top + PAD;
    const n = L.n;
    const x = new Float32Array(n);
    const y = new Float32Array(n);
    const rgba = new Float32Array(n * 4);
    const size = new Float32Array(n);
    const s = this.dot;
    let out = 0;
    for (let j = 0; j < n; j++) {
      const p = L.part[j];
      const here = L.rank[j] < this.lead[p];
      if (!here && L.rank[j] >= this.base[p]) continue;
      x[out] = ox + L.x[j];
      y[out] = oy + L.y[j];
      const col = here ? this.ink : this.hue;
      rgba[out * 4] = col[0];
      rgba[out * 4 + 1] = col[1];
      rgba[out * 4 + 2] = col[2];
      rgba[out * 4 + 3] = here ? 0.86 : this.ghost;
      size[out] = s;
      out++;
    }
    return {
      x: x.subarray(0, out),
      y: y.subarray(0, out),
      rgba: rgba.subarray(0, out * 4),
      size: size.subarray(0, out),
    };
  }

  setHidden(hide: boolean) {
    this.cv.style.opacity = hide ? "0" : "";
  }

  // ---------------------------------------------------------------- frames
  kick() {
    if (!this.raf && this.on) this.raf = requestAnimationFrame(this.frame);
  }
  private frame = (now: number) => {
    this.raf = 0;
    const L = this.L;
    if (!L) return;
    const dt = Math.min(0.05, (now - (this.last || now)) / 1000);
    this.last = now;
    let busy = false;
    const lit = this.hot >= 0 ? this.hot : this.held;
    const k = this.still ? 1 : 1 - Math.exp(-dt * 11);
    for (let i = 0; i < L.places.length; i++) {
      const f = i === lit ? 1 : 0, q = lit >= 0 && i !== lit ? 1 : 0;
      this.focus[i] += (f - this.focus[i]) * k;
      this.quiet[i] += (q - this.quiet[i]) * k;
      if (Math.abs(f - this.focus[i]) + Math.abs(q - this.quiet[i]) > 0.004) busy = true;
      else {
        this.focus[i] = f;
        this.quiet[i] = q;
      }
    }
    if (now >= this.hush) {
      const a = 1 - Math.exp(-dt * 3.4), b = 1 - Math.exp(-dt * 2.6);
      for (let u = 0; u < this.goal.length; u++) {
        const d = this.goal[u] - this.lead[u];
        this.lead[u] = Math.abs(d) < 0.4 ? this.goal[u] : this.lead[u] + d * a;
        const g = this.lead[u] - this.lag[u];
        this.lag[u] = Math.abs(g) < 0.4 ? this.lead[u] : this.lag[u] + g * b;
        if (this.lag[u] !== this.goal[u]) busy = true;
      }
    } else busy = true;
    const t = Math.min(1, (now - this.t0) / this.dur);
    if (t < 1 || (lit >= 0 && !this.still)) busy = true;
    if (this.gl) this.draw(t, now);
    else this.draw2();
    if (busy) this.kick();
    else this.last = 0;
  };
  private draw(t: number, now: number) {
    const gl = this.gl!, u = this.prog.u, L = this.L!;
    gl.viewport(0, 0, this.cv.width, this.cv.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog.p);
    gl.bindVertexArray(this.vao);
    gl.uniform2f(u.uView, this.W + PAD * 2, this.H + PAD * 2);
    gl.uniform2f(u.uOff, PAD, PAD);
    gl.uniform1f(u.uT, t);
    gl.uniform1f(u.uClock, (now / 1000) % 3600);
    gl.uniform1f(u.uDpr, this.dpr);
    gl.uniform1f(u.uSize, this.dot);
    gl.uniform1f(u.uGhost, this.ghost);
    const cells = new Float32Array(256);
    for (let i = 0; i < L.places.length; i++) cells.set([this.focus[i], this.quiet[i], L.places[i].x, L.places[i].y], i * 4);
    gl.uniform4fv(u["uCell[0]"], cells);
    gl.uniform4fv(u["uLead[0]"], this.lead);
    gl.uniform4fv(u["uLag[0]"], this.lag);
    gl.uniform4fv(u["uBase[0]"], this.base);
    gl.uniform3fv(u.uInk, this.ink);
    gl.uniform3fv(u.uHue, this.hue);
    gl.uniform3fv(u.uNew, this.grow);
    gl.drawArrays(gl.POINTS, 0, this.n);
  }
  /** a dot's width, CSS px: a little finer on a phone, where the dots stand closer */
  private get dot() {
    return this.W < 480 ? 1.3 : 1.5;
  }
  private draw2() {
    const c = this.c2, L = this.L;
    if (!c || !L) return;
    c.setTransform(this.dpr, 0, 0, this.dpr, PAD * this.dpr, PAD * this.dpr);
    c.clearRect(-PAD, -PAD, this.W + PAD * 2, this.H + PAD * 2);
    const css = (v: RGB) => `rgb(${v.map((x) => Math.round(x * 255)).join(" ")})`;
    const s = this.dot;
    for (let j = 0; j < L.n; j++) {
      const i = L.cell[j], p = L.part[j], here = L.rank[j] < this.lead[p];
      if (!here && L.rank[j] >= this.base[p]) continue;
      c.globalAlpha = (here ? 0.86 : this.ghost) * (1 - 0.7 * this.quiet[i]);
      c.fillStyle = css(!here || this.focus[i] > 0.5 ? this.hue : this.ink);
      c.fillRect(L.x[j] - s / 2, L.y[j] - s / 2, s, s);
    }
  }
}
