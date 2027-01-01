/** Path-traced sets. tools/water/film/ renders a shot as a few keyframes, each a picture and its depth. The engine stands
 *  each up in the world and looks at it from the reader's own camera, so that between keyframes near things still move
 *  against far ones. Frames are fetched as they are needed, nearest first. */
import type { Renderer } from "./engine";
import type { V3 } from "./geo";

export interface PlateKey { p: number; pos: V3; r: V3; u: V3; f: V3; tx: number; ty: number; near: number; far: number; mask?: number }
export interface PathKey { p: number; at: V3; to: V3; tx: number; ty: number }
export interface PlateShot { w: number; h: number; overscan: number; keys: PlateKey[]; path: PathKey[] }
export interface PlateDoc { shots: Record<string, PlateShot>; emitters?: { steam: number[][]; stack: number[][]; devil: number[][] }; lines?: number[]; sun?: V3 }
export interface Frame { key: PlateKey; tex: WebGLTexture; depth: WebGLTexture; mask: WebGLTexture | null; w: number; h: number; used: number }

const BASE = "/water/plates/";
// frames held on the graphics card at once: fewer on a phone, whose memory is shared and small
const MOST = matchMedia("(max-width: 760px)").matches ? 16 : 26;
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
/** pictures go to the graphics card one to a frame: several at once stop a slow machine for a tenth of a second */
let turn: Promise<unknown> = Promise.resolve();
const ownFrame = () => (turn = turn.then(() => new Promise((go) => requestAnimationFrame(go))));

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

  constructor(public R: Renderer, public set: string, public name: string, public tall: boolean, private changed: () => void) {}
  private get gl() {
    return this.R.gl;
  }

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

  private texture(src: TexImageSource) {
    const gl = this.gl, t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  async load(i: number) {
    const key = this.shot!.keys[i], tag = `${this.name}${this.tall && this.doc!.shots[`${this.name}-tall`] ? "-tall" : ""}-${i}`;
    const [pic, depth, mask] = await Promise.all([
      picture(`${BASE}${tag}.avif`),
      picture(`${BASE}${tag}-z.avif`),
      key.mask ? picture(`${BASE}${tag}-m.avif`) : Promise.resolve(null),
    ]);
    await ownFrame();
    const tex = this.texture(pic);
    await ownFrame();
    const z = this.R.plateDepth(depth);
    let marked: WebGLTexture | null = null;
    if (mask) {
      await ownFrame();
      marked = this.texture(mask);
    }
    const f: Frame = { key, tex, depth: z, mask: marked, w: depth.width, h: depth.height, used: performance.now() };
    pic.close();
    depth.close();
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
      gl.deleteTexture(f.depth);
      if (f.mask) gl.deleteTexture(f.mask);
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
