/** Small WebGL2 helpers shared by the drawn openings (scripts/terrain.ts, scripts/heatfield.ts). */
export type V3 = [number, number, number];
export type V2 = [number, number];

// ---------------------------------------------------------------- a little matrix arithmetic
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: V3): V3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const mul = (P: ArrayLike<number>, V: ArrayLike<number>) => {
  const M = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) for (let k = 0; k < 4; k++) M[c * 4 + q] += P[k * 4 + q] * V[c * 4 + k];
  return M;
};
export const look = (r: V3, u: V3, f: V3, eye: V3) => [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1];
/** projection × view, column-major, with the picture's centre slid sideways and down by (ox, oy) */
export function camera(eye: V3, at: V3, fov: number, aspect: number, ox: number, oy: number, n = 0.05, far = 60) {
  const f = unit(sub(at, eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f);
  const t = 1 / Math.tan(fov / 2);
  return mul([t / aspect, 0, 0, 0, 0, t, 0, 0, -ox, -oy, (far + n) / (n - far), -1, 0, 0, (2 * far * n) / (n - far), 0], look(r, u, f, eye));
}
/** the sun's own view of a box of the world, straight-on and as tight as the box allows */
export function sunView(sun: V3, lo: V3, hi: V3) {
  const f = unit([-sun[0], -sun[1], -sun[2]]), r = unit(cross(f, [0, 1, 0])), u = cross(r, f);
  const V = look(r, u, f, [0, 0, 0]);
  const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
  for (const x of [lo[0], hi[0]])
    for (const y of [lo[1], hi[1]])
      for (const z of [lo[2], hi[2]])
        for (let i = 0; i < 3; i++) {
          const v = V[i] * x + V[4 + i] * y + V[8 + i] * z;
          a[i] = Math.min(a[i], v);
          b[i] = Math.max(b[i], v);
        }
  const S = [0, 1, 2].map((i) => 2 / (b[i] - a[i])), C = [0, 1, 2].map((i) => -(b[i] + a[i]) / (b[i] - a[i]));
  return mul([S[0], 0, 0, 0, 0, S[1], 0, 0, 0, 0, -S[2], 0, C[0], C[1], -C[2], 1], V);
}

// ---------------------------------------------------------------- programs, buffers, files
export type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null>; a: Record<string, number> };
/** What `program` is called with: the two sources and the attributes with fixed places. */
export type Shaders = readonly [vertex: string, fragment: string, bind?: string[]];
const built = new WeakMap<WebGL2RenderingContext, Map<string, WebGLProgram>>();
const nameOf = (v: string, f: string, bind: string[]) => [v, f, ...bind].join("\0");
/**
 * Has the driver build these programs while the page goes on: a large shader takes it one to six seconds on Windows, and
 * asking for the result any earlier stops everything until it is there, the scroll and the waiting mark with it.
 * `program` then finds them made. Where a browser cannot say when they are done, nothing is made ahead.
 */
export async function ahead(gl: WebGL2RenderingContext, list: readonly Shaders[]) {
  const done = gl.getExtension("KHR_parallel_shader_compile");
  if (!done) return;
  const store = built.get(gl) ?? new Map<string, WebGLProgram>();
  built.set(gl, store);
  const made = list.map(([v, f, bind = []]) => {
    const p = gl.createProgram() as WebGLProgram;
    for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const s = gl.createShader(t) as WebGLShader;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    bind.forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
    store.set(nameOf(v, f, bind), p);
    return p;
  });
  gl.flush();
  for (const p of made) while (!gl.isContextLost() && !gl.getProgramParameter(p, done.COMPLETION_STATUS_KHR)) await new Promise((go) => setTimeout(go, 12));
}
/** `bind`: attributes that must keep the same places in every program that shares their buffers */
export function program(gl: WebGL2RenderingContext, v: string, f: string, bind: string[] = []): Prog {
  const name = nameOf(v, f, bind), here = built.get(gl)?.get(name), p = here ?? (gl.createProgram() as WebGLProgram);
  built.get(gl)?.delete(name);
  if (!here) for (const [t, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
    const s = gl.createShader(t) as WebGLShader;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    gl.attachShader(p, s);
  }
  if (!here) {
    bind.forEach((n, i) => gl.bindAttribLocation(p, i, n));
    gl.linkProgram(p);
  }
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "program");
  const u: Prog["u"] = {}, a: Prog["a"] = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const n = gl.getActiveUniform(p, i)!.name;
    u[n] = gl.getUniformLocation(p, n);
  }
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) {
    const n = gl.getActiveAttrib(p, i)!.name;
    a[n] = gl.getAttribLocation(p, n);
  }
  return { p, u, a };
}
/** attributes packed one after another in the buffer just filled: [name, size] */
export function attributes(gl: WebGL2RenderingContext, p: Prog, list: [string, number][], per = 0) {
  const stride = list.reduce((s, [, n]) => s + n, 0) * 4;
  let at = 0;
  for (const [name, n] of list) {
    const l = p.a[name];
    if (l !== undefined && l >= 0) {
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, n, gl.FLOAT, false, stride, at);
      gl.vertexAttribDivisor(l, per);
    }
    at += n * 4;
  }
}
/** a colour as the page's CSS gives it: #rrggbb or rgb(...) */
export function rgb(c: string): V3 {
  let m = c.trim();
  if (/^#[\da-f]{3,4}$/i.test(m)) m = "#" + [...m.slice(1)].map((x) => x + x).join(""); // the build shortens #000000 to #000
  const h = m.startsWith("#") ? [1, 3, 5].map((i) => parseInt(m.slice(i, i + 2), 16)) : (m.match(/[\d.]+/g) ?? ["128", "128", "128"]).slice(0, 3).map(Number);
  return [h[0] / 255, h[1] / 255, h[2] / 255];
}
/** A file, asked for once more if the line drops it. Read whole: a preload still coming down fails in Chrome when it is
 *  read as a blob. */
export async function whole(url: string): Promise<ArrayBuffer> {
  const get = async () => {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    return r.arrayBuffer();
  };
  return get().catch(() => new Promise<void>((go) => setTimeout(go, 400)).then(get));
}
/** A picture for a texture, its colours as they are in the file. */
export const bitmap = async (url: string, alpha: PremultiplyAlpha = "none") => createImageBitmap(new Blob([await whole(url)], { type: `image/${url.split(".").pop()}` }), { colorSpaceConversion: "none", premultiplyAlpha: alpha });
/** A .gz asset may already be transparently decoded by a dev server or CDN. */
export const inflate = async (url: string) => {
  const b = new Uint8Array(await whole(url));
  if (b[0] !== 0x1f || b[1] !== 0x8b) return b;
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
};
/** a point of the world on screen, in CSS pixels; null if it is behind the eye */
export function onScreen(M: ArrayLike<number>, p: V3, w: number, h: number) {
  const c = [0, 1, 3].map((r) => M[r] * p[0] + M[4 + r] * p[1] + M[8 + r] * p[2] + M[12 + r]);
  return c[2] <= 0.05 ? null : { x: ((c[0] / c[2]) * 0.5 + 0.5) * w, y: (0.5 - (c[1] / c[2]) * 0.5) * h, w: c[2] };
}

// ---------------------------------------------------------------- two solids, face by face
export type Faces = [V3, V3[]][];
export const BOX: Faces = [
  [[0, 1, 0], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]],
  [[0, 0, 1], [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]]],
  [[0, 0, -1], [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]]],
  [[1, 0, 0], [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]]],
  [[-1, 0, 0], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]]],
];
/** a house: walls to `E` of its height, and a roof with eaves */
const E = 0.55;
export const HOUSE: Faces = [
  [[0, 0.74, 0.67], [[-1.12, E - 0.06, 1.2], [1.12, E - 0.06, 1.2], [1.12, 1, 0], [-1.12, 1, 0]]],
  [[0, 0.74, -0.67], [[1.12, E - 0.06, -1.2], [-1.12, E - 0.06, -1.2], [-1.12, 1, 0], [1.12, 1, 0]]],
  [[0, 0, 1], [[-1, 0, 1], [1, 0, 1], [1, E, 1], [-1, E, 1]]],
  [[0, 0, -1], [[1, 0, -1], [-1, 0, -1], [-1, E, -1], [1, E, -1]]],
  [[1, 0, 0], [[1, 0, 1], [1, 0, -1], [1, E, -1], [1, E, 1]]],
  [[1, 0, 0], [[1, E, 1], [1, E, -1], [1, 0.97, 0], [1, 0.97, 0]]],
  [[-1, 0, 0], [[-1, 0, -1], [-1, 0, 1], [-1, E, 1], [-1, E, -1]]],
  [[-1, 0, 0], [[-1, E, -1], [-1, E, 1], [-1, 0.97, 0], [-1, 0.97, 0]]],
];
/** a round thing out of flat faces: an icosahedron, each face cut in four `cuts` times; corner, normal */
export function ball(cuts: number) {
  const g = (1 + Math.sqrt(5)) / 2;
  const P = ([[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]] as V3[]).map(unit);
  let T = "0,11,5 0,5,1 0,1,7 0,7,10 0,10,11 1,5,9 5,11,4 11,10,2 10,7,6 7,1,8 3,9,4 3,4,2 3,2,6 3,6,8 3,8,9 4,9,5 2,4,11 6,2,10 8,6,7 9,8,1".split(" ").map((t) => t.split(",").map((i) => P[Number(i)]));
  const mid = (a: V3, b: V3) => unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
  for (let k = 0; k < cuts; k++)
    T = T.flatMap(([a, b, c]) => {
      const [x, y, z] = [mid(a, b), mid(b, c), mid(c, a)];
      return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]];
    });
  return new Float32Array(T.flat().flatMap((p) => [...p, ...p]));
}
/** the triangles of a solid: corner, normal */
export const flesh = (faces: Faces) => new Float32Array(faces.flatMap(([n, c]) => [0, 1, 2, 0, 2, 3].flatMap((i) => [...c[i], ...n])));
