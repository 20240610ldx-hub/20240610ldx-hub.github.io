/** Path-traced sets. tools/water/film/ renders a shot as a few keyframes, each a picture and a grid of depths. Here the
 *  grid is stood up in the world and looked at from the reader's own camera, so that between keyframes near things still
 *  move against far ones. Frames are fetched as they are needed, nearest first. */
import type { V3 } from "./geo";

export interface PlateKey { p: number; pos: V3; r: V3; u: V3; f: V3; tx: number; ty: number; near: number; far: number; grid: [number, number]; mask?: number }
export interface PathKey { p: number; at: V3; to: V3; tx: number; ty: number }
export interface PlateShot { w: number; h: number; overscan: number; keys: PlateKey[]; path: PathKey[] }
export interface PlateDoc { shots: Record<string, PlateShot>; emitters?: { steam: number[][]; stack: number[][]; devil: number[][] }; lines?: number[]; sun?: V3 }
export interface Frame { key: PlateKey; vao: WebGLVertexArrayObject; vbo: WebGLBuffer; ibo: WebGLBuffer; tex: WebGLTexture; halo: WebGLTexture; mask: WebGLTexture | null; plain: number; front: number; back: number; used: number }

const BASE = "/water/plates/";
// frames held on the graphics card at once: fewer on a phone, whose memory is shared and small
const MOST = matchMedia("(max-width: 760px)").matches ? 20 : 34;
const TRIES = 3; // and then a frame or a set that will not come is left alone

const docs = new Map<string, Promise<PlateDoc>>();
export const plateDoc = (set: string) => {
  let d = docs.get(set);
  if (!d) docs.set(set, (d = fetch(`${BASE}${set}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status} ${set}`))))));
  return d;
};
const bytes = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.blob();
};
const picture = async (url: string) => createImageBitmap(await bytes(url), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
/** the grids of disparities (near, then near minus far), each packed as zigzagged second differences across and down;
 *  returned in 65535ths of the nearest thing's */
async function depths(url: string, w: number, h: number) {
  const blob = await bytes(url);
  const raw = new Uint16Array(await new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const q = new Uint16Array(raw.length);
  for (let i = 0, row = 0; i < raw.length; i++) {
    const x = i % w, y = ((i / w) | 0) % h;
    if (!x) row = 0;
    row += (raw[i] >>> 1) ^ -(raw[i] & 1);
    q[i] = row + (y ? q[i - w] : 0);
  }
  for (let i = 0; i < q.length; i++) q[i] *= 16;
  return q;
}

interface Job { stage: PlateStage; i: number; rank: number }
let queue: Job[] = [];
let busy = 0;
const held: Frame[] = [];
function pump() {
  while (busy < 3 && queue.length) {
    queue.sort((a, b) => b.rank - a.rank);
    const j = queue.shift()!;
    if (j.stage.frames[j.i] !== undefined) continue;
    j.stage.frames[j.i] = null;
    busy++;
    j.stage
      .load(j.i)
      .catch((e) => {
        console.warn(e);
        const n = (j.stage.tries[j.i] = (j.stage.tries[j.i] ?? 0) + 1);
        if (n < TRIES) delete j.stage.frames[j.i];
      })
      .finally(() => {
        busy--;
        pump();
      });
  }
}

/** how early each frame is wanted: both ends first, then the middle, then ever finer, so that wherever the reader is
 *  there is soon something near */
function levels(n: number) {
  const L = new Array<number>(n).fill(0);
  const split = (a: number, b: number, d: number) => {
    if (b - a < 2) return;
    const m = (a + b) >> 1;
    L[m] = d;
    split(a, m, d + 1);
    split(m, b, d + 1);
  };
  split(0, n - 1, 1);
  return L;
}

export class PlateStage {
  /** by keyframe: undefined not asked for, null on its way */
  frames: (Frame | null | undefined)[] = [];
  shot: PlateShot | null = null;
  doc: PlateDoc | null = null;
  still: WebGLTexture | null = null;
  tries: number[] = [];
  private opened = 0;
  p = 0;
  private asked = false;
  private ranked = 0;
  private at = -1;

  constructor(public gl: WebGL2RenderingContext, public set: string, public name: string, public tall: boolean, private changed: () => void) {}

  private async open() {
    if (this.asked) return;
    this.asked = true;
    picture(`/water/still-${this.name}.avif`).then((b) => ((this.still = this.texture(b)), this.changed()), () => {});
    try {
      this.doc = await plateDoc(this.set);
      this.shot = this.doc.shots[this.name + (this.tall ? "-tall" : "")] ?? this.doc.shots[this.name];
      this.want(this.p);
    } catch (e) {
      console.warn(e);
      docs.delete(this.set);
      if (++this.opened < TRIES) setTimeout(() => ((this.asked = false), this.changed()), 2500 * this.opened);
    }
    this.changed();
  }

  /** whether there is anything of this shot to look at */
  get ready() {
    return !!this.still || this.frames.some(Boolean);
  }

  /** ask for the frames of this shot, those round p first */
  want(p: number, rank = 100, deepest = 99) {
    this.p = p;
    if (!this.asked) return void this.open();
    if (!this.shot || (rank === this.ranked && Math.abs(p - this.at) < 0.08 && this.shot.keys.every((_, i) => this.frames[i] !== undefined))) return;
    this.ranked = rank;
    this.at = p;
    queue = queue.filter((j) => j.stage !== this);
    const L = levels(this.shot.keys.length);
    this.shot.keys.forEach((k, i) => this.frames[i] === undefined && L[i] <= deepest && queue.push({ stage: this, i, rank: rank - L[i] * 4 - Math.abs(k.p - p) * 14 }));
    pump();
  }

  private texture(src: TexImageSource, exact = false) {
    const gl = this.gl, t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, exact ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, exact ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  async load(i: number) {
    const key = this.shot!.keys[i], tag = `${this.name}${this.tall && this.doc!.shots[`${this.name}-tall`] ? "-tall" : ""}-${i}`;
    const [gx, gy] = key.grid;
    const [pic, raw, halo, mask] = await Promise.all([
      picture(`${BASE}${tag}.avif`),
      depths(`${BASE}${tag}.bin`, gx + 1, gy + 1),
      picture(`${BASE}${tag}-h.png`),
      key.mask ? picture(`${BASE}${tag}-m.avif`) : Promise.resolve(null),
    ]);
    const gl = this.gl;
    // The grid stood up: each corner along its ray, as far as its disparity says. A corner beside a silhouette has two,
    // the near surface's and, `drop` below it, the background's. A cell with two at all four corners is drawn twice, the
    // near sheet showing its own pixels and the far sheet the rest (the map says which is which), so that an edge is cut
    // where the picture has it and nothing is stretched across it.
    const n = (gx + 1) * (gy + 1), W = gx + 1, S = 5;
    const q = raw.subarray(0, n), drop = raw.subarray(n);
    const verts = new Float32Array(n * S), extra: number[] = [];
    const stand = (k: number, d: number, out: number[] | Float32Array, o: number) => {
      const x = k % W, j = (k / W) | 0;
      const nx = (2 * x) / gx - 1, ny = 1 - (2 * j) / gy;
      const z = d ? Math.min(18000, (key.near * 65535) / d) : 18000;
      for (let a = 0; a < 3; a++) out[o + a] = key.pos[a] + (key.f[a] + key.r[a] * nx * key.tx + key.u[a] * ny * key.ty) * z;
      out[o + 3] = x / gx;
      out[o + 4] = j / gy;
    };
    for (let k = 0; k < n; k++) stand(k, q[k], verts, k * S);
    const two = (k: number) => drop[k] > 2 + 0.04 * q[k];
    const behind = new Map<number, number>();
    const far = (k: number) => {
      let i = behind.get(k);
      if (i === undefined) {
        i = n + extra.length / S;
        const o = extra.length;
        extra.length += S;
        stand(k, q[k] - drop[k], extra, o);
        behind.set(k, i);
      }
      return i;
    };
    const plain: number[] = [], front: number[] = [], back: number[] = [];
    const quad = (list: number[], a: number, b: number, c: number, d: number) => list.push(a, c, d, a, d, b);
    for (let j = 0; j < gy; j++)
      for (let x = 0; x < gx; x++) {
        const a = j * W + x, b = a + 1, c = a + W, d = c + 1;
        const twos = +two(a) + +two(b) + +two(c) + +two(d);
        if (!twos) quad(plain, a, b, c, d);
        else if (twos === 4) {
          quad(front, a, b, c, d);
          quad(back, far(a), far(b), far(c), far(d));
        } else {
          // beside an edge, not across it: every corner takes the side that its single neighbours are on
          const ref = [a, b, c, d].reduce((sum, k) => sum + (two(k) ? 0 : q[k]), 0) / (4 - twos);
          const side = (k: number) => (two(k) && Math.abs(q[k] - drop[k] - ref) < Math.abs(q[k] - ref) ? far(k) : k);
          quad(plain, side(a), side(b), side(c), side(d));
        }
      }
    const all = new Float32Array(verts.length + extra.length);
    all.set(verts);
    all.set(extra, verts.length);
    const index = new Uint32Array(plain.length + front.length + back.length);
    index.set(plain);
    index.set(front, plain.length);
    index.set(back, plain.length + front.length);
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, all, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    const ibo = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const f: Frame = { key, vao, vbo, ibo, tex: this.texture(pic), halo: this.texture(halo, true), mask: mask ? this.texture(mask) : null, plain: plain.length, front: front.length, back: back.length, used: performance.now() };
    pic.close();
    halo.close();
    mask?.close();
    this.frames[i] = f;
    held.push(f);
    this.release();
    this.changed();
  }

  /** let go of the frames looked at longest ago */
  private release() {
    const gl = this.gl;
    while (held.length > MOST) {
      let at = -1;
      held.forEach((f, i) => !this.frames.includes(f) && (at < 0 || f.used < held[at].used) && (at = i));
      if (at < 0) return;
      const [f] = held.splice(at, 1);
      gl.deleteTexture(f.tex);
      gl.deleteTexture(f.halo);
      if (f.mask) gl.deleteTexture(f.mask);
      gl.deleteBuffer(f.vbo);
      gl.deleteBuffer(f.ibo);
      gl.deleteVertexArray(f.vao);
      f.used = -1;
    }
  }

  /** frames let go of are asked for again */
  private check() {
    this.frames.forEach((f, i) => f && f.used < 0 && delete this.frames[i]);
  }

  /** the nearest frames that have arrived on either side of p and how far between them, or the one there is */
  pick(p: number): { a: Frame; b: Frame | null; s: number } | null {
    const keys = this.shot?.keys;
    if (!keys) return null;
    this.check();
    let lo: Frame | null = null, hi: Frame | null = null;
    for (let i = 0; i < keys.length; i++) {
      const f = this.frames[i];
      if (!f) continue;
      if (keys[i].p <= p + 1e-6) lo = f;
      else {
        hi = f;
        break;
      }
    }
    const now = performance.now();
    if (lo) lo.used = now;
    if (hi) hi.used = now;
    if (lo && hi) return { a: lo, b: hi, s: Math.min(1, Math.max(0, (p - lo.key.p) / Math.max(1e-6, hi.key.p - lo.key.p))) };
    const one = lo ?? hi;
    return one ? { a: one, b: null, s: 0 } : null;
  }

  /** the reader's camera at p, on the path the keyframes were taken along */
  camera(p: number, aspect: number, t: number) {
    const path = this.shot?.path;
    if (!path) return { eye: [0, 80, 300] as V3, at: [0, 10, 0] as V3, fov: 0.7 };
    let i = 0;
    while (i < path.length - 2 && p > path[i + 1].p) i++;
    const k = [path[Math.max(0, i - 1)], path[i], path[i + 1], path[Math.min(path.length - 1, i + 2)]];
    const s = Math.min(1, Math.max(0, (p - k[1].p) / Math.max(1e-6, k[2].p - k[1].p)));
    const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s * s + (3 * b - a - 3 * c + d) * s * s * s);
    const along = (get: (k: PathKey) => V3): V3 => [0, 1, 2].map((j) => cr(get(k[0])[j], get(k[1])[j], get(k[2])[j], get(k[3])[j])) as V3;
    const eye = along((q) => q.at), at = along((q) => q.to);
    const tx = k[1].tx + (k[2].tx - k[1].tx) * s, ty = k[1].ty + (k[2].ty - k[1].ty) * s;
    // fill the screen with what was rendered
    const half = aspect >= tx / ty ? tx / aspect : ty;
    // the lightest breathing, so that a still page is not a still picture
    const reach = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
    eye[0] += Math.sin(t * 0.23) * Math.min(0.35, reach * 0.0012);
    eye[1] += Math.sin(t * 0.31 + 1) * Math.min(0.22, reach * 0.0008);
    return { eye, at, fov: 2 * Math.atan(half) };
  }
}
