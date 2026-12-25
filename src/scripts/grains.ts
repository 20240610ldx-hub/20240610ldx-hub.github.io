/**
 * The particle field's renderer: one WebGL draw call moves every dot from its place in one
 * formation to its place in the next. The dots that fly are the dots the picture is made of, so
 * nothing is ever cross-faded.
 *
 * A formation is stored as fractions of an element's box (u, v) plus half sizes in pixels, so
 * scrolling only changes two rectangles; the vertex shader does the rest. The motion (studied on
 * the reference microsite, rewritten here):
 *   - the dots nearest the way out leave first, so a front passes through the old picture and,
 *     half a screen later, the new one sets from the same side;
 *   - each eases along a path bowed into an arc, and mid-flight is thrown wide by a slow swirl and
 *     a little chance, so the crowd thins to a drift before it gathers;
 *   - size, colour and opacity cross over on the way.
 */

export interface Grains {
  /** u, v (fractions of the box), half width, half height (px); four per dot */
  pos: Float32Array;
  /** r, g, b, a; four bytes per dot */
  col: Uint8Array;
  /** the opening wall only: x, y in wall units and the quote (cell) a stroke belongs to */
  wall?: Float32Array;
  /** the globe only: unit-sphere x, y, z and kind (>0 rotates in 3D, <0 stays on the horizon rim) */
  sphere?: Float32Array;
}

export interface View {
  from: Rect;
  to: Rect;
  /** 0: at `from`; 1: at `to` */
  f: number;
  /** seconds, for the swirl */
  t: number;
  /** the wall's zoom: its centre on screen, scale, and each quote's opacity as strokes */
  wall?: { x: number; y: number; s: number; cells: Float32Array };
  /** the globe's live 3D spin, colour bloom (0: monochrome ink, 1: group colours), and tightening */
  globe?: { rot: number; color: number; scale: number; ink: [number, number, number] };
}
type Rect = { x: number; y: number; w: number; h: number };

/** quotes on the wall the shader can fade one by one (packed four to a vector) */
const CELLS = 640;

const VERT = `#version 300 es
precision highp float;
in vec2 corner;
in vec4 posA, posB, colA, colB;
in vec3 wallA;
in vec4 sphereA, sphereB;
in vec4 seed;
uniform vec2 view;
uniform vec4 boxA, boxB, zoom;
uniform vec4 globeParam; // x: rot, y: colorMix, z: scale, w: unused
uniform vec3 globeInk;
uniform float f, t, isWall, isSphA, isSphB, reach;
uniform vec4 cells[${CELLS / 4}];
out vec2 p;
out vec2 half_;
out vec4 ink;
const float PI = 3.14159265;
float smoother(float x) { return x * x * x * (x * (x * 6.0 - 15.0) + 10.0); }
void projectSphere(vec4 sph, vec4 box, vec4 pos, vec4 col, out vec2 pt, out vec2 hs, out vec4 rgba) {
  float rad = min(box.z, box.w) * 0.5 * globeParam.z;
  vec2 ctr = box.xy + box.zw * 0.5;
  if (sph.w < 0.0) {
    // subtle circular horizon rim stays aligned to the viewer
    pt = ctr + sph.xy * rad;
    hs = pos.zw;
    rgba = vec4(mix(globeInk, col.rgb, globeParam.y), col.a);
    return;
  }
  float ca = cos(globeParam.x), sa = sin(globeParam.x);
  vec3 r1 = vec3(sph.x * ca + sph.z * sa, sph.y, -sph.x * sa + sph.z * ca);
  // gentle axial tilt toward the reader so parallels curve in 3D
  float ct = 0.9759, st = 0.2182;
  vec3 r2 = vec3(r1.x, r1.y * ct - r1.z * st, r1.y * st + r1.z * ct);
  float depth = smoothstep(-0.35, 0.95, r2.z);
  pt = ctr + vec2(r2.x, -r2.y) * rad;
  float sizeK = mix(0.68, 1.08, depth);
  hs = pos.zw * sizeK;
  float vis = r2.z >= 0.0 ? mix(0.32, 1.0, sqrt(max(r2.z, 0.0))) : mix(0.05, 0.22, clamp(1.0 + r2.z * 1.6, 0.0, 1.0));
  // accent dots bloom from monochrome ink into group colour as globeParam.y rises
  vec3 rgb = mix(globeInk, col.rgb, globeParam.y);
  rgba = vec4(rgb, col.a * vis);
}
void main() {
  vec2 a = boxA.xy + posA.xy * boxA.zw;
  vec2 ha = posA.zw;
  vec4 ca = colA;
  float seen = 1.0;
  if (isWall > 0.5) {
    a = zoom.xy + wallA.xy * zoom.z;
    ha = max(vec2(0.7, 0.55), posA.zw * zoom.z);
    int c = int(wallA.z);
    seen = cells[c / 4][c % 4];
  } else if (isSphA > 0.5) {
    projectSphere(sphereA, boxA, posA, colA, a, ha, ca);
  }
  vec2 b = boxB.xy + posB.xy * boxB.zw;
  vec2 hb = posB.zw;
  vec4 cb = colB;
  if (isSphB > 0.5) {
    projectSphere(sphereB, boxB, posB, colB, b, hb, cb);
  }
  vec2 at = a;
  float e = 0.0, w = 0.0;
  if (f > 0.0) {
    vec2 d = b - a;
    float len = length(d) + 1.0;
    // the leading edge goes first, with a wobble in the front and some chance in the order
    float lead = dot(posA.xy - 0.5, d) / len;
    float wob = sin(posA.x * 7.0 + posA.y * 3.0 + 1.0) + sin(posA.y * 6.0 - posA.x * 4.0 + 2.0);
    float wait = clamp(0.62 * (0.5 - lead) + 0.22 * (0.5 + 0.25 * wob) + 0.16 * seed.x, 0.0, 1.0);
    // when strokes fold into the globe, pull from the outer rim inward along curved latitudes
    if (isWall > 0.5 && isSphB > 0.5) {
      float rim = clamp(length(posA.xy - 0.5) * 1.45, 0.0, 1.0);
      wait = clamp(0.62 * (1.0 - rim) + 0.20 * (0.5 + 0.25 * wob) + 0.18 * seed.x, 0.0, 1.0);
    }
    e = smoother(clamp(f * 1.9 - wait * 0.9, 0.0, 1.0));
    w = sin(PI * e);
    float arc = (sin(posA.x * 4.3 + posA.y * 2.1 + 0.7) + sin(posA.y * 5.1 - posA.x * 1.7 + 2.3)) * 0.12 + (seed.y - 0.5) * 0.16;
    if (isWall > 0.5 && isSphB > 0.5) arc *= 0.85;
    float along = w * (seed.x - 0.5) * 0.14;
    at = a + d * (e + along) + vec2(-d.y, d.x) * w * arc;
    // thrown wide at mid-flight: a swirl shared by neighbours, and each dot's own drift
    float sw = w * w * reach * (isWall > 0.5 && isSphB > 0.5 ? 0.55 : 1.0);
    at += vec2(sin(at.y * 0.0085 + t * 0.35 + posA.x * 4.0), cos(at.x * 0.0078 - t * 0.3 + posA.y * 4.0)) * sw * 0.075;
    at += (seed.zw - 0.5) * sw * 0.26;
  }
  float pa = ca.a * seen, pb = cb.a;
  float alpha = mix(pa, pb, e);
  // in flight a dot dims a little, while the faintest catch some light, so the stream reads as dust
  alpha = alpha * (1.0 - 0.36 * w) + (pa > 0.02 || pb > 0.02 ? 0.10 * w * w : 0.0);
  ink = vec4(mix(ca.rgb, cb.rgb, smoothstep(0.28, 0.72, e)), alpha);
  half_ = mix(ha, hb, e);
  p = corner * (half_ + 1.0);
  if (alpha < 0.02) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); return; }
  vec2 q = (at + p) / view * 2.0 - 1.0;
  gl_Position = vec4(q.x, -q.y, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec2 p;
in vec2 half_;
in vec4 ink;
uniform float dpr;
out vec4 o;
void main() {
  float r = min(half_.x, half_.y);
  float d = length(max(abs(p) - half_ + r, 0.0)) - r;
  float a = clamp(0.5 - d * dpr, 0.0, 1.0) * ink.a;
  o = vec4(ink.rgb * a, a);
}`;

type Loaded = { pos: WebGLBuffer; col: WebGLBuffer; wall: WebGLBuffer | null; sphere: WebGLBuffer | null };

export class GrainField {
  private gl: WebGL2RenderingContext;
  private prog!: WebGLProgram;
  private at: Record<string, number> = {};
  private un: Record<string, WebGLUniformLocation | null> = {};
  private corner!: WebGLBuffer;
  private seeds!: WebGLBuffer;
  private forms: (Loaded | null)[] = [];
  private n = 0;
  private dpr = 1;
  private w = 0;
  private h = 0;

  static make(canvas: HTMLCanvasElement): GrainField | null {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) return null;
    try {
      return new GrainField(gl);
    } catch {
      return null;
    }
  }

  private constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type) as WebGLShader;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const prog = gl.createProgram() as WebGLProgram;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
    this.prog = prog;
    for (const a of ["corner", "posA", "posB", "colA", "colB", "wallA", "sphereA", "sphereB", "seed"]) this.at[a] = gl.getAttribLocation(prog, a);
    for (const u of ["view", "boxA", "boxB", "zoom", "globeParam", "globeInk", "f", "t", "isWall", "isSphA", "isSphB", "reach", "cells", "dpr"]) this.un[u] = gl.getUniformLocation(prog, u);
    this.corner = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.corner);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.seeds = gl.createBuffer() as WebGLBuffer;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** set how many dots there are; forgets the formations */
  reset(n: number, rand: () => number) {
    const gl = this.gl;
    this.n = n;
    for (const f of this.forms) this.free(f);
    this.forms = [];
    gl.bindBuffer(gl.ARRAY_BUFFER, this.seeds);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(n * 4).map(() => rand()), gl.STATIC_DRAW);
  }

  size(w: number, h: number, dpr: number) {
    const c = this.gl.canvas as HTMLCanvasElement;
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (c.width !== W) c.width = W;
    if (c.height !== H) c.height = H;
    [this.w, this.h, this.dpr] = [w, h, dpr];
  }

  private free(f: Loaded | null) {
    if (!f) return;
    this.gl.deleteBuffer(f.pos);
    this.gl.deleteBuffer(f.col);
    if (f.wall) this.gl.deleteBuffer(f.wall);
    if (f.sphere) this.gl.deleteBuffer(f.sphere);
  }

  load(k: number, g: Grains) {
    const gl = this.gl;
    const put = (data: ArrayBufferView) => {
      const b = gl.createBuffer() as WebGLBuffer;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return b;
    };
    this.free(this.forms[k] ?? null);
    this.forms[k] = {
      pos: put(g.pos),
      col: put(g.col),
      wall: g.wall ? put(g.wall) : null,
      sphere: g.sphere ? put(g.sphere) : null,
    };
  }

  draw(a: number, b: number, v: View) {
    const gl = this.gl;
    const A = this.forms[a], B = this.forms[b] ?? A;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!A || !B) return;
    gl.useProgram(this.prog);
    const bind = (name: string, buf: WebGLBuffer | null, size: number, byte = false, per = 1) => {
      const loc = this.at[name];
      if (loc < 0) return;
      if (!buf) {
        gl.disableVertexAttribArray(loc);
        gl.vertexAttrib4f(loc, 0, 0, 0, 0);
        return;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, byte ? gl.UNSIGNED_BYTE : gl.FLOAT, byte, 0, 0);
      gl.vertexAttribDivisor(loc, per);
    };
    bind("corner", this.corner, 2, false, 0);
    bind("posA", A.pos, 4);
    bind("colA", A.col, 4, true);
    bind("posB", B.pos, 4);
    bind("colB", B.col, 4, true);
    bind("seed", this.seeds, 4);
    const wall = A.wall && v.wall ? v.wall : null;
    const sphA = A.sphere && v.globe ? A.sphere : null;
    const sphB = B.sphere && v.globe ? B.sphere : null;
    bind("wallA", wall ? A.wall : null, 3);
    bind("sphereA", sphA, 4);
    bind("sphereB", sphB, 4);
    gl.uniform2f(this.un.view, this.w, this.h);
    gl.uniform4f(this.un.boxA, v.from.x, v.from.y, v.from.w, v.from.h);
    gl.uniform4f(this.un.boxB, v.to.x, v.to.y, v.to.w, v.to.h);
    gl.uniform1f(this.un.f, v.f);
    gl.uniform1f(this.un.t, v.t);
    gl.uniform1f(this.un.dpr, this.dpr);
    gl.uniform1f(this.un.reach, Math.max(260, Math.min(this.w, 1500) * 0.52));
    gl.uniform1f(this.un.isWall, wall ? 1 : 0);
    gl.uniform1f(this.un.isSphA, sphA ? 1 : 0);
    gl.uniform1f(this.un.isSphB, sphB ? 1 : 0);
    if (v.globe) {
      gl.uniform4f(this.un.globeParam, v.globe.rot, v.globe.color, v.globe.scale, 0);
      gl.uniform3f(this.un.globeInk, v.globe.ink[0] / 255, v.globe.ink[1] / 255, v.globe.ink[2] / 255);
    } else {
      gl.uniform4f(this.un.globeParam, 0, 1, 1, 0);
      gl.uniform3f(this.un.globeInk, 0.33, 0.32, 0.31);
    }
    if (wall) {
      gl.uniform4f(this.un.zoom, wall.x, wall.y, wall.s, 0);
      const c = new Float32Array(CELLS);
      c.set(wall.cells.subarray(0, CELLS));
      gl.uniform4fv(this.un.cells, c);
    }
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
  }
}

export const MAX_CELLS = CELLS;

// ------------------------------------------------------------------------------------ the scenes
import META from "../data/scenes.json";

export type SceneLabel = { x: number; y: number; zh: string; en: string; tone: string | null; align: string; big: boolean; short: string | null };
export type SceneMeta = { lg: number; sm: number; box: number[]; labels: SceneLabel[] };
export const sceneMeta = (name: string) => (META as unknown as Record<string, SceneMeta>)[name];

/** a scene's dots as tools/stipple wrote them: drawing units, a colour slot, an alpha */
export type SceneDots = { n: number; x: Float32Array; y: Float32Array; c: Uint8Array; a: Uint8Array };
const cache = new Map<string, Promise<SceneDots>>();
export function sceneDots(name: string, edition: "lg" | "sm"): Promise<SceneDots> {
  const key = `${name}-${edition}`;
  let p = cache.get(key);
  if (!p) {
    p = fetch(`${import.meta.env.BASE_URL.replace(/\/$/, "")}/scenes/${key}.bin`).then(async (r) => {
      if (!r.ok) throw new Error(`${key}: ${r.status}`);
      const v = new DataView(await r.arrayBuffer());
      const n = Math.floor(v.byteLength / 6);
      const d: SceneDots = { n, x: new Float32Array(n), y: new Float32Array(n), c: new Uint8Array(n), a: new Uint8Array(n) };
      for (let i = 0; i < n; i++) {
        d.x[i] = v.getUint16(i * 6, true) / 16 - 64;
        d.y[i] = v.getUint16(i * 6 + 2, true) / 16 - 64;
        d.c[i] = v.getUint8(i * 6 + 4);
        d.a[i] = v.getUint8(i * 6 + 5);
      }
      return d;
    });
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

/** the colour slots of tools/stipple/core.py, as custom properties on the study */
export const SLOTS = ["--dot-ink", "--dot-soft", "--dot-haze", "--dot-clay", "--dot-olive", "--dot-sky", "--dot-fig", "--dot-kraft"];
