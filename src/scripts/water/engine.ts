/** The water study's renderer. A set of forms under one sun: shadows, a mirrored pass where there is water, the solid
    world, water, light and vapour; then shade in the corners, glow, soft focus and shafts; and between two sets, the
    change from one into the other. */
import { ahead, camera, mul, program, sunView, type Prog } from "../gl";
import { AO_F, DEPTH_F, DEVELOP_F, DOF_F, DOWN_F, EVAP_F, EVAP_V, FINAL_F, FLOW_F, GLASS_F, LINE_F, LINE_V, PDEV_F, PLATE_F, PLATE_V, PMIX_F, PREP_F, POST_V, PUFF_F, PUFF_V, RAYS_F, SKY_F, SKY_V, SOLID_F, SOLID_V, UP_F, WATER_F } from "./glsl";
import { Geo, INST, STRIDE, crossv, norm, place, rng, sub, type V3 } from "./geo";
import type { Frame, PlateStage } from "./plates";

export interface Look {
  sun: V3; sunCol: V3; sky: V3; gnd: V3; fog: V3;
  /** density, height falloff, base height, sun glow */
  fogP: [number, number, number, number];
  stars: number; clouds: number;
  /** 1 by night: black floors, lit windows */
  dark: number;
  /** how bright the softboxes that reflections see (studio sets) */
  box: number;
  exposure: number; glow: number; thresh: number;
  /** strength, radius in world units */
  ao: [number, number];
  vignette: number; rays: number;
  lift: V3; gain: V3; sat: number; contrast: number;
}
export interface Cam { eye: V3; at: V3; fov: number; near: number; far: number; ox: number; oy: number; focus: number; blur: number }
export interface Lamp { p: V3; s: number; c: V3 }
export type Kind = "solid" | "glass" | "water" | "flow";
export interface Batch { vao: WebGLVertexArrayObject; count: number; n: number; inst: WebGLBuffer; kind: Kind; visible: boolean; cast: boolean; name?: string }
export interface PuffBatch { vao: WebGLVertexArrayObject; n: number; visible: boolean; amount: number; name?: string }
/** a particle: kind 0 vapour (from a, pushed by b - a, up to c), 1 a streak on a curve a b c, 2 a mote near a (reach c),
 *  3 dust turning about a, as high as c.y */
export interface Puff { a: V3; b: V3; c: V3; col: V3; phase: number; size: number; speed: number; kind: 0 | 1 | 2 | 3 }

/** how a picture is drawn while the page is being scrolled, from full to coarsest: scale and multisampling */
export const STEPS: readonly (readonly [number, number])[] = [[1, 4], [0.82, 2], [0.68, 0], [0.55, 0], [0.45, 0]];
const CONTEXT: WebGLContextAttributes = { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" };
let ids = 0;
export class World {
  id = ++ids;
  batches: Batch[] = [];
  puffs: PuffBatch[] = [];
  lamps: Lamp[] = [];
  lo: V3 = [-20, 0, -20];
  hi: V3 = [20, 10, 20];
  soft = 2.2;
  scan = -999;
  heat = 1;
  flow = 1;
  /** how far vapour fades out against what is behind it, in world units */
  psoft = 1.5;
  /** the height of the water that mirrors, if any */
  mirrorY: number | null = null;
  marks: Record<string, V3> = {};
  /** a planet about the origin: marks on its far side are not named */
  globe = false;
  /** water ruled into cells: share charged, strength, cell size, _ */
  paint: [number, number, number, number] = [0, 0, 1, 0];
  dirty = true;
  /** a path-traced set: the frames to show, the lines to draw over them */
  plate: PlateStage | null = null;
  lines: { vao: WebGLVertexArrayObject; n: number } | null = null;
  /** how far a plate is turned towards dusk */
  dusk = 0;
  /** things a scene moves or shows from frame to frame */
  parts: Record<string, any> = {};
}

interface Tex { fb: WebGLFramebuffer; t: WebGLTexture; w: number; h: number }
interface Layer { col: Tex; dep: Tex }
interface Target {
  /** a path-traced set paints each keyframe apart before the two are made one */
  layers?: Layer[];
  w: number; h: number;
  ms: WebGLFramebuffer; msC: WebGLRenderbuffer; msD: WebGLRenderbuffer;
  col: Tex; dep: Tex; occ: Tex; mips: Tex[]; dof: Tex; rays: Tex; out: Tex;
  refl: Tex; reflD: WebGLRenderbuffer;
}
export interface Change { mix: number; wipe: number; at: [number, number, number, number]; edge: V3 }

export class Renderer {
  gl: WebGL2RenderingContext;
  private float: boolean;
  private P: Record<string, Prog> = {};
  private T: Target[] = [];
  private quad: WebGLVertexArrayObject;
  private corner: WebGLBuffer;
  private noise: WebGLTexture; private board: WebGLTexture; private die: WebGLTexture; private earth: WebGLTexture | null = null;
  W = 1; H = 1;
  shadowSize = 2048;
  samples = 4;
  most = 4;
  lost = false;
  M: Float32Array[] = [new Float32Array(16), new Float32Array(16)];

  /** the programs are compiled while the page goes on, then the renderer is made */
  static async make(canvas: HTMLCanvasElement, art: () => { board: TexImageSource; die: TexImageSource }) {
    const gl = canvas.getContext("webgl2", CONTEXT);
    if (!gl) throw new Error("no webgl2");
    const loc = ["p", "n", "col", "me", "m0", "m1", "m2", "tint", "par"];
    await ahead(gl, [
      [SOLID_V, SOLID_F, loc], [SOLID_V, DEPTH_F, loc], [SOLID_V, GLASS_F, loc], [SOLID_V, WATER_F, loc], [SOLID_V, FLOW_F, loc],
      [SKY_V, SKY_F], [PUFF_V, PUFF_F, ["c", "a0", "a1", "a2", "a3"]], [POST_V, AO_F], [POST_V, DOWN_F], [POST_V, UP_F], [POST_V, DOF_F],
      [POST_V, RAYS_F], [POST_V, DEVELOP_F], [POST_V, FINAL_F], [EVAP_V, EVAP_F, ["c"]], [PLATE_V, PLATE_F], [LINE_V, LINE_F, ["c", "a", "b", "r", "tint"]], [POST_V, PDEV_F], [POST_V, PMIX_F], [POST_V, PREP_F],
    ]);
    return new Renderer(canvas, art());
  }

  constructor(public canvas: HTMLCanvasElement, art: { board: TexImageSource; die: TexImageSource }) {
    const gl = canvas.getContext("webgl2", CONTEXT);
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    this.float = !!gl.getExtension("EXT_color_buffer_float");
    this.samples = this.most = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) as number);
    const loc = ["p", "n", "col", "me", "m0", "m1", "m2", "tint", "par"];
    const P = this.P;
    P.solid = program(gl, SOLID_V, SOLID_F, loc);
    P.depth = program(gl, SOLID_V, DEPTH_F, loc);
    P.glass = program(gl, SOLID_V, GLASS_F, loc);
    P.water = program(gl, SOLID_V, WATER_F, loc);
    P.flow = program(gl, SOLID_V, FLOW_F, loc);
    P.sky = program(gl, SKY_V, SKY_F);
    P.puff = program(gl, PUFF_V, PUFF_F, ["c", "a0", "a1", "a2", "a3"]);
    P.ao = program(gl, POST_V, AO_F);
    P.down = program(gl, POST_V, DOWN_F);
    P.up = program(gl, POST_V, UP_F);
    P.dof = program(gl, POST_V, DOF_F);
    P.rays = program(gl, POST_V, RAYS_F);
    P.dev = program(gl, POST_V, DEVELOP_F);
    P.fin = program(gl, POST_V, FINAL_F);
    P.evap = program(gl, EVAP_V, EVAP_F, ["c"]);
    P.plate = program(gl, PLATE_V, PLATE_F);
    P.prep = program(gl, POST_V, PREP_F);
    P.line = program(gl, LINE_V, LINE_F, ["c", "a", "b", "r", "tint"]);
    P.pdev = program(gl, POST_V, PDEV_F);
    P.pmix = program(gl, POST_V, PMIX_F);
    this.quad = gl.createVertexArray()!;
    this.corner = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.corner);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    // a tile of random values, read by every shader that wants grain or ripples
    const R = rng(19), bytes = new Uint8Array(256 * 256 * 4);
    for (let i = 0; i < bytes.length; i++) bytes[i] = (R() * 256) | 0;
    this.noise = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE8);
    gl.bindTexture(gl.TEXTURE_2D, this.noise);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    const picture = (unit: number, src: TexImageSource, internal: number) => {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, internal, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      return t;
    };
    this.board = picture(9, art.board, gl.SRGB8_ALPHA8);
    this.die = picture(10, art.die, gl.RGBA8);
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.lost = true; });
  }

  /** the planet's picture: land, lights, dryness (made when the planet is first built) */
  setEarth(src: ImageData) {
    const gl = this.gl;
    this.earth ??= gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE12);
    gl.bindTexture(gl.TEXTURE_2D, this.earth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  // ---------------------------------------------------------------- what is drawn
  batch(w: World, geo: Geo, inst: number[] | number[][] = [place([0, 0, 0])], kind: Kind = "solid", cast = kind === "solid"): Batch {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const vb = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(geo.v), gl.STATIC_DRAW);
    const s = STRIDE * 4;
    const at = (i: number, n: number, off: number) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, s, off * 4); };
    at(0, 3, 0); at(1, 3, 3); at(2, 3, 6); at(3, 2, 9);
    const ib = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(geo.ix), gl.STATIC_DRAW);
    const inb = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, inb);
    const data = new Float32Array(Array.isArray(inst[0]) ? (inst as number[][]).flat() : (inst as number[]));
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const it = INST * 4;
    const per = (i: number, n: number, off: number) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, it, off * 4); gl.vertexAttribDivisor(i, 1); };
    per(4, 4, 0); per(5, 4, 4); per(6, 4, 8); per(7, 3, 12); per(8, 4, 15);
    gl.bindVertexArray(null);
    const b: Batch = { vao, count: geo.ix.length, n: data.length / INST, inst: inb, kind, visible: true, cast };
    w.batches.push(b);
    w.dirty = true;
    return b;
  }

  update(w: World, b: Batch, inst: number[][], reshadow = true) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, b.inst);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inst.flat()), gl.DYNAMIC_DRAW);
    b.n = inst.length;
    if (b.cast && reshadow) w.dirty = true;
  }

  puffs(w: World, list: Puff[], name?: string): PuffBatch {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.corner);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    const d = new Float32Array(list.length * 16);
    list.forEach((p, i) => d.set([...p.a, p.phase, ...p.b, p.size, ...p.c, p.speed, ...p.col, p.kind], i * 16));
    gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    for (let k = 0; k < 4; k++) {
      gl.enableVertexAttribArray(1 + k);
      gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, 64, k * 16);
      gl.vertexAttribDivisor(1 + k, 1);
    }
    gl.bindVertexArray(null);
    const pb = { vao, n: list.length, visible: true, amount: 1, name };
    w.puffs.push(pb);
    return pb;
  }

  /** lines for a plate: eight numbers each, two ends, a radius and a tint */
  lines(w: World, data: number[]) {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.corner);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()!);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    [[1, 3, 0], [2, 3, 12], [3, 1, 24], [4, 1, 28]].forEach(([i, n, off]) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, off);
      gl.vertexAttribDivisor(i, 1);
    });
    gl.bindVertexArray(null);
    w.lines = { vao, n: data.length / 8 };
  }

  /** a depth picture of a path-traced frame, made ready for drawing (see PREP_F) */
  plateDepth(src: ImageBitmap): WebGLTexture {
    const gl = this.gl;
    const out = this.float ? this.tex(src.width, src.height, gl.RG16F, gl.RG, gl.HALF_FLOAT, gl.NEAREST) : this.tex(src.width, src.height, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST);
    const raw = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, raw);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out.fb);
    gl.viewport(0, 0, out.w, out.h);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(this.P.prep.p);
    gl.uniform1i(this.P.prep.u.uSrc, 7);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    gl.deleteTexture(raw);
    gl.deleteFramebuffer(out.fb);
    return out.t;
  }

  /** the indices of a sheet of w by h vertices, strip under strip; one for each size of depth picture */
  private sheets = new Map<string, { vao: WebGLVertexArrayObject; n: number }>();
  private sheet(w: number, h: number) {
    const gl = this.gl, k = `${w}x${h}`;
    let s = this.sheets.get(k);
    if (!s) {
      const ix = new Uint32Array((h - 1) * (2 * w + 1));
      for (let y = 0, i = 0; y < h - 1; y++) {
        for (let x = 0; x < w; x++) (ix[i++] = y * w + x), (ix[i++] = (y + 1) * w + x);
        ix[i++] = 0xffffffff;
      }
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()!);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      this.sheets.set(k, (s = { vao, n: ix.length }));
    }
    return s;
  }

  /** draw the path-traced pipeline once, unseen, so that the driver does not stop to finish it in mid-scroll */
  async warmPlates() {
    const c = new OffscreenCanvas(8, 8);
    c.getContext("2d")!.fillRect(0, 0, 8, 8);
    const pic = await createImageBitmap(c);
    const depth = this.plateDepth(pic);
    const gl = this.gl, tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    const key = { p: 0, pos: [0, 0, 0] as V3, r: [1, 0, 0] as V3, u: [0, 1, 0] as V3, f: [0, 0, -1] as V3, tx: 1, ty: 1, near: 1, far: 10 };
    const frame = { key, tex, depth, mask: null, w: 8, h: 8, used: 0 };
    const w = new World();
    w.plate = { p: 0.5, pick: () => ({ a: frame, b: frame, s: 0.5 }), still: null } as unknown as PlateStage;
    this.lines(w, [0, 0, -3, 1, 0, -3, 0.01, 0]);
    const look: Look = { sun: [0, 1, 0], sunCol: [1, 1, 1], sky: [0.5, 0.5, 0.5], gnd: [0.3, 0.3, 0.3], fog: [0.5, 0.5, 0.5], fogP: [0, 0, 0, 0], stars: 0, clouds: 0, dark: 0, box: 0, exposure: 1, glow: 0, thresh: 9, ao: [0, 1], vignette: 0, rays: 0, lift: [0, 0, 0], gain: [1, 1, 1], sat: 1, contrast: 1 };
    this.render(1, w, look, { eye: [0, 0, 0], at: [0, 0, -1], fov: 1, near: 0.1, far: 100, ox: 0, oy: 0, focus: 0, blur: 0 }, 0);
    gl.deleteTexture(tex);
    gl.deleteTexture(depth);
    pic.close();
  }

  // ---------------------------------------------------------------- the surfaces drawn on
  private tex(w: number, h: number, internal: number, format: number, type: number, filter: number): Tex {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE7);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    const depth = format === gl.DEPTH_COMPONENT;
    gl.framebufferTexture2D(gl.FRAMEBUFFER, depth ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (depth) { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
    return { fb, t, w, h };
  }
  private hdr(w: number, h: number) {
    const gl = this.gl;
    w = Math.max(1, w); h = Math.max(1, h);
    return this.float ? this.tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR) : this.tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
  }
  private rbuf(w: number, h: number, format: number, samples: number) {
    const gl = this.gl, r = gl.createRenderbuffer()!;
    gl.bindRenderbuffer(gl.RENDERBUFFER, r);
    if (samples > 1) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, w, h);
    else gl.renderbufferStorage(gl.RENDERBUFFER, format, w, h);
    return r;
  }

  /** while the reader scrolls on a machine that cannot keep up: shadows of moving parts are redrawn less often */
  coarse = false;
  private frameNo = 0;
  private sets = new Map<string, Target[]>();
  /** one shadow map to each slot, whatever size the picture is drawn: redrawn only when the set or its sun changes */
  private shade: { map: Tex; for: string }[] = [];

  resize(w: number, h: number, samples = this.most) {
    if (w === this.W && h === this.H && samples === this.samples && this.T.length) return;
    this.samples = samples;
    this.W = this.canvas.width = w;
    this.H = this.canvas.height = h;
    const key = `${w}x${h}x${samples}`;
    let set = this.sets.get(key);
    if (set) this.sets.delete(key);
    else set = [0, 1].map(() => this.target(w, h));
    this.sets.set(key, set);
    while (this.sets.size > STEPS.length) {
      const [oldest, gone] = this.sets.entries().next().value as [string, Target[]];
      this.sets.delete(oldest);
      this.drop(gone);
    }
    this.T = set;
  }

  private shadowMap() {
    const gl = this.gl, t = this.tex(this.shadowSize, this.shadowSize, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR);
    gl.bindTexture(gl.TEXTURE_2D, t.t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    return { map: t, for: "" };
  }

  private target(w: number, h: number): Target {
    const gl = this.gl;
    const msC = this.rbuf(w, h, this.float ? gl.RGBA16F : gl.RGBA8, this.samples), msD = this.rbuf(w, h, gl.DEPTH_COMPONENT24, this.samples);
    const ms = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, msC);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, msD);
    const W2 = Math.max(1, w >> 1), H2 = Math.max(1, h >> 1);
    const refl = this.hdr(W2, H2), reflD = this.rbuf(W2, H2, gl.DEPTH_COMPONENT24, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, refl.fb);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, reflD);
    return {
      w, h, ms, msC, msD,
      col: this.hdr(w, h),
      dep: this.tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST),
      occ: this.tex(W2, H2, gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.LINEAR),
      mips: [1, 2, 3, 4, 5].map((k) => this.hdr(w >> k, h >> k)),
      dof: this.hdr(W2, H2),
      rays: this.hdr(w >> 2, h >> 2),
      out: this.hdr(w, h),
      refl, reflD,
    };
  }

  private layer(w: number, h: number): Layer {
    const gl = this.gl;
    const col = this.tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST);
    const dep = this.tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, col.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dep.t, 0);
    return { col, dep };
  }

  private drop(set: Target[]) {
    const gl = this.gl;
    for (const t of set) {
      for (const l of t.layers ?? []) for (const x of [l.col, l.dep]) { gl.deleteFramebuffer(x.fb); gl.deleteTexture(x.t); }
      gl.deleteFramebuffer(t.ms);
      for (const r of [t.msC, t.msD, t.reflD]) gl.deleteRenderbuffer(r);
      for (const x of [t.col, t.dep, t.occ, t.dof, t.rays, t.out, t.refl, ...t.mips]) { gl.deleteFramebuffer(x.fb); gl.deleteTexture(x.t); }
    }
  }

  // ---------------------------------------------------------------- drawing
  private common(p: Prog, L: Look, eye: V3, time: number) {
    const gl = this.gl;
    gl.useProgram(p.p);
    gl.uniform3fv(p.u.uSun, norm(L.sun));
    gl.uniform3fv(p.u.uSunCol, L.sunCol);
    gl.uniform3fv(p.u.uSkyCol, L.sky);
    gl.uniform3fv(p.u.uGndCol, L.gnd);
    gl.uniform3fv(p.u.uFogCol, L.fog);
    gl.uniform4fv(p.u.uFog, L.fogP);
    gl.uniform3fv(p.u.uEye, eye);
    gl.uniform1f(p.u.uTime, time);
    gl.uniform1f(p.u.uNight, L.dark);
    if (p.u.uBox) gl.uniform1f(p.u.uBox, L.box);
    gl.uniform1i(p.u.uNoise, 8);
  }

  private draw(w: World, kind: Kind, onlyCast = false) {
    const gl = this.gl;
    for (const b of w.batches) {
      if (b.kind !== kind || !b.visible || !b.n || (onlyCast && !b.cast)) continue;
      gl.bindVertexArray(b.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, b.count, gl.UNSIGNED_INT, 0, b.n);
    }
    gl.bindVertexArray(null);
  }

  private solidPass(w: World, L: Look, eye: V3, M: Float32Array, sunVP: Float32Array, shadow: Tex, time: number, clipY: number, mirror: boolean) {
    const gl = this.gl, p = this.P.solid;
    this.common(p, L, eye, time);
    const span = Math.max(w.hi[0] - w.lo[0], w.hi[2] - w.lo[2]);
    gl.uniformMatrix4fv(p.u.uVP, false, M);
    gl.uniformMatrix4fv(p.u.uSunVP, false, sunVP);
    gl.uniform3f(p.u.uShadowTexel, 1 / this.shadowSize, (span / this.shadowSize) * 0.9, w.soft);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, shadow.t);
    gl.uniform1i(p.u.uShadow, 0);
    gl.uniform1i(p.u.uBoard, 9);
    gl.uniform1i(p.u.uDie, 10);
    gl.uniform1i(p.u.uEarth, 12);
    gl.uniform1f(p.u.uScan, w.scan);
    gl.uniform1f(p.u.uHeat, w.heat);
    gl.uniform1f(p.u.uClipY, clipY);
    gl.uniform1f(p.u.uMirror, mirror ? 1 : 0);
    const lamps = new Float32Array(32), cols = new Float32Array(24);
    w.lamps.slice(0, 8).forEach((l, i) => { lamps.set([...l.p, l.s], i * 4); cols.set(l.c, i * 3); });
    gl.uniform4fv(p.u["uLamp[0]"], lamps);
    gl.uniform3fv(p.u["uLampCol[0]"], cols);
    this.draw(w, "solid");
  }

  private skyPass(L: Look, cam: Cam, time: number, aspect: number, mirror: boolean) {
    const gl = this.gl, p = this.P.sky;
    this.common(p, L, cam.eye, time);
    const f = norm(sub(cam.at, cam.eye)), r = norm(crossv(f, [0, 1, 0])), u = crossv(r, f);
    const th = Math.tan(cam.fov / 2);
    const rx = r.map((x) => x * aspect * th), uy = u.map((x) => x * th);
    const fw = [0, 1, 2].map((i) => f[i] - rx[i] * cam.ox - uy[i] * cam.oy);
    const flip = mirror ? -1 : 1;
    gl.uniformMatrix3fv(p.u.uRays, false, new Float32Array([rx[0], rx[1] * flip, rx[2], uy[0], uy[1] * flip, uy[2], fw[0], fw[1] * flip, fw[2]]));
    gl.uniform1f(p.u.uStars, L.stars);
    gl.uniform1f(p.u.uClouds, L.clouds);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private particles(w: World, L: Look, cam: Cam, M: Float32Array, T: Target, time: number) {
    const gl = this.gl, live = w.puffs.filter((b) => b.visible && b.n && b.amount * w.flow > 0.002);
    if (!live.length) return;
    const p = this.P.puff;
    this.common(p, L, cam.eye, time);
    const f = norm(sub(cam.at, cam.eye)), r = norm(crossv(f, [0, 1, 0])), u = crossv(r, f);
    gl.uniformMatrix4fv(p.u.uVP, false, M);
    gl.uniform3fv(p.u.uCamR, r);
    gl.uniform3fv(p.u.uCamU, u);
    gl.uniform4f(p.u.uScreen, 1 / T.w, 1 / T.h, cam.near, cam.far);
    gl.uniform1f(p.u.uSoft, w.psoft);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, T.dep.t);
    gl.uniform1i(p.u.uDepth, 1);
    for (const b of live) {
      gl.uniform1f(p.u.uFlow, b.amount * w.flow);
      gl.bindVertexArray(b.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n);
    }
    gl.bindVertexArray(null);
  }

  /** a path-traced set into slot 0 or 1. False while there is nothing of it to show yet (the slot keeps what it had) */
  private plate(slot: 0 | 1, w: World, L: Look, cam: Cam, time: number): boolean {
    const gl = this.gl, T = this.T[slot], stage = w.plate!;
    const M = camera(cam.eye, cam.at, cam.fov, T.w / T.h, 0, 0, cam.near, cam.far) as Float32Array;
    this.M[slot] = M;
    const got = stage.pick(stage.p);
    const p = this.P.plate;
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
    gl.viewport(0, 0, T.w, T.h);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clearBufferfv(gl.DEPTH, 0, [1]);
    gl.clearBufferfv(gl.COLOR, 0, [...L.fog, 1]);
    if (!got) {
      // the small picture of the set, until its first frame is here; before that, a plain ground of the set's colour
      if (!stage.still) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.out.fb);
        gl.clearBufferfv(gl.COLOR, 0, [L.fog[0] * 0.5, L.fog[1] * 0.5, L.fog[2] * 0.5, 1]);
        return false;
      }
      const still = this.P.pdev, over = (16 / 9) / (T.w / T.h);
      gl.useProgram(still.p);
      gl.activeTexture(gl.TEXTURE8);
      gl.bindTexture(gl.TEXTURE_2D, this.noise);
      gl.uniform1i(still.u.uNoise, 8);
      gl.uniform1i(still.u.uDepth, 8);
      gl.uniform2f(still.u.uCover, over > 1 ? 1 / over : 1, over < 1 ? -over : -1);
      gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.out.fb);
      gl.viewport(0, 0, T.w, T.h);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, stage.still);
      gl.uniform1i(this.P.pdev.u.uTex, 2);
      gl.uniform4f(this.P.pdev.u.uCam, cam.near, cam.far, time, 0);
      gl.bindVertexArray(this.quad);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    }
    T.layers ??= [this.layer(T.w, T.h), this.layer(T.w, T.h)];
    const { a, b, s: along } = got;
    const two = !!b && along > 0.002 && along < 0.998;
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(p.u.uVP, false, M);
    gl.uniform1i(p.u.uTex, 2);
    gl.uniform1i(p.u.uMask, 3);
    gl.uniform1i(p.u.uZ, 4);
    gl.uniform1f(p.u.uDusk, w.dusk);
    /** one keyframe into its layer */
    const paint = (f: Frame, layer: Layer) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, layer.col.fb);
      gl.clearBufferfv(gl.DEPTH, 0, [1]);
      gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, f.tex);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, f.mask ?? f.tex);
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, f.depth);
      gl.uniform4f(p.u.uPaint, w.paint[0], w.paint[1], w.paint[2], f.mask ? 1 : 0);
      const k = f.key;
      gl.uniform3fv(p.u.uPos, k.pos);
      gl.uniform3fv(p.u.uR, k.r);
      gl.uniform3fv(p.u.uU, k.u);
      gl.uniform3fv(p.u.uF, k.f);
      gl.uniform3f(p.u.uLens, k.tx, k.ty, k.near);
      const s = this.sheet(f.w, f.h);
      gl.bindVertexArray(s.vao);
      gl.drawElements(gl.TRIANGLE_STRIP, s.n, gl.UNSIGNED_INT, 0);
    };
    paint(two || !b || along < 0.5 ? a : b, T.layers[0]);
    if (two) paint(b!, T.layers[1]);
    const m = this.P.pmix, x = Math.min(1, Math.max(0, (along - 0.18) / 0.64));
    gl.useProgram(m.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
    gl.depthFunc(gl.ALWAYS);
    ([["uA", T.layers[0].col, 2], ["uB", T.layers[1].col, 3], ["uDA", T.layers[0].dep, 4], ["uDB", T.layers[1].dep, 5]] as [string, Tex, number][]).forEach(([name, t, unit]) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t.t);
      gl.uniform1i(m.u[name], unit);
    });
    gl.uniform4f(m.u.uCam, cam.near, cam.far, x * x * (3 - 2 * x), two ? 1 : 0);
    gl.uniform3fv(m.u.uBack, L.fog);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthFunc(gl.LEQUAL);
    gl.bindVertexArray(null);
    const resolveDepth = () => {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.dep.fb);
      gl.blitFramebuffer(0, 0, T.w, T.h, 0, 0, T.w, T.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
    };
    resolveDepth();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    if (w.lines) {
      const l = this.P.line;
      gl.useProgram(l.p);
      gl.uniformMatrix4fv(l.u.uVP, false, M);
      gl.uniform2f(l.u.uView, T.w, T.h);
      gl.uniform1f(l.u.uFocal, T.h / 2 / Math.tan(cam.fov / 2));
      gl.uniform3fv(l.u.uSun, norm(L.sun));
      gl.uniform3fv(l.u.uEye, cam.eye);
      gl.uniform3fv(l.u.uHaze, L.fog);
      gl.uniform1f(l.u.uDusk, w.dusk);
      gl.bindVertexArray(w.lines.vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.lines.n);
      gl.bindVertexArray(null);
    }
    this.particles(w, L, cam, M, T, time);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.col.fb);
    gl.blitFramebuffer(0, 0, T.w, T.h, 0, 0, T.w, T.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    const d = this.P.pdev;
    gl.useProgram(d.p);
    gl.uniform4f(d.u.uCam, cam.near, cam.far, time, 1 - w.dusk);
    gl.uniform2f(d.u.uCover, 1, 1);
    gl.activeTexture(gl.TEXTURE8);
    gl.bindTexture(gl.TEXTURE_2D, this.noise);
    gl.uniform1i(d.u.uNoise, 8);
    this.pass(d, T.out, [["uTex", T.col, 2], ["uDepth", T.dep, 1]]);
    gl.depthMask(true);
    return true;
  }

  /** the world as seen, developed, into slot 0 or 1 */
  render(slot: 0 | 1, w: World, L: Look, cam: Cam, time: number): boolean {
    if (w.plate) return this.plate(slot, w, L, cam, time);
    const gl = this.gl, T = this.T[slot];
    const aspect = T.w / T.h;
    const M = camera(cam.eye, cam.at, cam.fov, aspect, cam.ox, cam.oy, cam.near, cam.far) as Float32Array;
    this.M[slot] = M;
    const sunVP = sunView(norm(L.sun), w.lo, w.hi) as Float32Array;
    const key = `${w.id}:${[...L.sun, ...w.lo, ...w.hi].map((x) => x.toFixed(2)).join()}`;

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    this.frameNo++;
    const S = (this.shade[slot] ??= this.shadowMap());
    if ((w.dirty && (!this.coarse || this.frameNo % 4 === 0)) || S.for !== key) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, S.map.fb);
      gl.viewport(0, 0, this.shadowSize, this.shadowSize);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.5, 3.0);
      gl.useProgram(this.P.depth.p);
      gl.uniformMatrix4fv(this.P.depth.u.uVP, false, sunVP);
      this.draw(w, "solid", true);
      gl.disable(gl.POLYGON_OFFSET_FILL);
      S.for = key;
      const other = this.shade[1 - slot];
      if (w.dirty && other?.for.startsWith(`${w.id}:`)) other.for = "";
      w.dirty = false;
    }

    // what the water will mirror
    const mirrored = w.mirrorY !== null && cam.eye[1] > w.mirrorY;
    // while coarse the floor's reflection is kept for a few frames, and corner shade and soft focus wait for the stop
    if (mirrored && (!this.coarse || this.frameNo % 3 === 0)) {
      const h = w.mirrorY!;
      const Mr = mul(M, [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * h, 0, 1]) as Float32Array;
      const eye: V3 = [cam.eye[0], 2 * h - cam.eye[1], cam.eye[2]];
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.refl.fb);
      gl.viewport(0, 0, T.refl.w, T.refl.h);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      this.solidPass(w, L, eye, Mr, sunVP, S.map, time, h + 0.05, true);
      this.skyPass(L, cam, time, aspect, true);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
    gl.viewport(0, 0, T.w, T.h);
    gl.clearBufferfv(gl.DEPTH, 0, [1]);
    gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 1]);
    this.solidPass(w, L, cam.eye, M, sunVP, S.map, time, -1e9, false);
    gl.depthMask(false);
    this.skyPass(L, cam, time, aspect, false);
    gl.depthMask(true);

    const resolveDepth = () => {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.dep.fb);
      gl.blitFramebuffer(0, 0, T.w, T.h, 0, 0, T.w, T.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
    };
    resolveDepth();

    if (w.batches.some((b) => b.kind === "water" && b.visible)) {
      const p = this.P.water;
      this.common(p, L, cam.eye, time);
      gl.uniformMatrix4fv(p.u.uVP, false, M);
      gl.uniformMatrix4fv(p.u.uSunVP, false, sunVP);
      gl.uniform3f(p.u.uShadowTexel, 1 / this.shadowSize, (Math.max(w.hi[0] - w.lo[0], w.hi[2] - w.lo[2]) / this.shadowSize) * 0.9, w.soft);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, S.map.t);
      gl.uniform1i(p.u.uShadow, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, T.dep.t);
      gl.uniform1i(p.u.uDepth, 1);
      gl.activeTexture(gl.TEXTURE11);
      gl.bindTexture(gl.TEXTURE_2D, T.refl.t);
      gl.uniform1i(p.u.uRefl, 11);
      gl.uniform1f(p.u.uHasRefl, mirrored ? 1 : 0);
      gl.uniform4f(p.u.uScreen, 1 / T.w, 1 / T.h, cam.near, cam.far);
      gl.uniform4fv(p.u.uPaint, w.paint);
      this.draw(w, "water");
      resolveDepth();
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (const kind of ["flow", "glass"] as const) {
      if (!w.batches.some((b) => b.kind === kind && b.visible)) continue;
      const p = this.P[kind];
      this.common(p, L, cam.eye, time);
      gl.uniformMatrix4fv(p.u.uVP, false, M);
      if (p.u.uClipY) gl.uniform1f(p.u.uClipY, -1e9);
      this.draw(w, kind);
    }
    this.particles(w, L, cam, M, T, time);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.col.fb);
    gl.blitFramebuffer(0, 0, T.w, T.h, 0, 0, T.w, T.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    this.develop(T, slot, L, cam);
    return true;
  }

  private pass(p: Prog, out: Tex | null, binds: [string, Tex, number][]) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null);
    gl.viewport(0, 0, out ? out.w : this.W, out ? out.h : this.H);
    gl.useProgram(p.p);
    for (const [name, t, unit] of binds) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t.t);
      gl.uniform1i(p.u[name], unit);
    }
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private develop(T: Target, slot: number, L: Look, cam: Cam) {
    const gl = this.gl, P = this.P;
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    const tanY = Math.tan(cam.fov / 2), tanX = tanY * (T.w / T.h);
    if (L.ao[0] > 0 && !this.coarse) {
      gl.useProgram(P.ao.p);
      gl.uniform4f(P.ao.u.uCam, cam.near, cam.far, L.ao[1], 0);
      gl.uniform4f(P.ao.u.uProj, tanX, tanY, cam.ox, cam.oy);
      this.pass(P.ao, T.occ, [["uDepth", T.dep, 1]]);
    }
    // glow: what is brightest, spread out through ever smaller copies and gathered back
    gl.useProgram(P.down.p);
    gl.uniform1f(P.down.u.uThresh, L.thresh);
    this.pass(P.down, T.mips[0], [["uTex", T.col, 2]]);
    gl.uniform1f(P.down.u.uThresh, -1);
    for (let i = 1; i < T.mips.length; i++) this.pass(P.down, T.mips[i], [["uTex", T.mips[i - 1], 2]]);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = T.mips.length - 2; i >= 0; i--) this.pass(P.up, T.mips[i], [["uTex", T.mips[i + 1], 2]]);
    gl.disable(gl.BLEND);
    if (cam.blur > 0.001 && !this.coarse) {
      gl.useProgram(P.dof.p);
      gl.uniform4f(P.dof.u.uCam, cam.near, cam.far, cam.focus, cam.blur);
      this.pass(P.dof, T.dof, [["uTex", T.col, 2], ["uDepth", T.dep, 1]]);
    }
    let shafts = 0;
    if (L.rays > 0) {
      const s = norm(L.sun);
      const at = this.project(slot as 0 | 1, [cam.eye[0] + s[0] * 4000, cam.eye[1] + s[1] * 4000, cam.eye[2] + s[2] * 4000]);
      if (at && at[0] > -0.4 && at[0] < 1.4 && at[1] > -0.5 && at[1] < 1.2) {
        shafts = L.rays * Math.max(0, 1 - Math.max(0, Math.abs(at[0] - 0.5) - 0.5) * 2.5) * Math.max(0, 1 - Math.max(0, -at[1]) * 2);
        gl.useProgram(P.rays.p);
        gl.uniform2f(P.rays.u.uSunAt, at[0], 1 - at[1]);
        gl.uniform1f(P.rays.u.uAspect, T.w / T.h);
        this.pass(P.rays, T.rays, [["uTex", T.col, 2], ["uDepth", T.dep, 1]]);
      }
    }
    const d = P.dev;
    gl.useProgram(d.p);
    this.grade(d, L);
    gl.uniform4f(d.u.uCam, cam.near, cam.far, cam.focus, cam.blur > 0.001 && !this.coarse ? cam.blur : 0);
    gl.uniform3f(d.u.uMixes, this.coarse ? 0 : L.ao[0], L.glow, shafts);
    this.pass(d, T.out, [["uTex", T.col, 2], ["uGlow", T.mips[0], 3], ["uDof", T.dof, 4], ["uOcc", T.occ, 5], ["uRays", T.rays, 6], ["uDepth", T.dep, 1]]);
  }

  private grade(p: Prog, L: Look) {
    const gl = this.gl;
    gl.uniform3fv(p.u.uLift, L.lift);
    gl.uniform3fv(p.u.uGain, L.gain);
    gl.uniform1f(p.u.uExposure, L.exposure);
    gl.uniform1f(p.u.uSat, L.sat);
    gl.uniform1f(p.u.uContrast, L.contrast);
  }

  /** slot 0 (and on the way to slot 1) onto the screen */
  present(c: Change, L: Look, time: number) {
    const gl = this.gl, P = this.P;
    const p = P.fin;
    gl.useProgram(p.p);
    gl.uniform1f(p.u.uMix, c.mix);
    gl.uniform1i(p.u.uWipe, c.wipe);
    gl.uniform4fv(p.u.uWipeAt, c.at);
    gl.uniform3fv(p.u.uEdge, c.edge);
    gl.uniform1f(p.u.uTime, time);
    gl.uniform1f(p.u.uVignette, L.vignette);
    gl.uniform1f(p.u.uGrain, 0.016);
    gl.uniform1f(p.u.uAspect, this.W / this.H);
    gl.uniform1f(p.u.uFade, 1);
    this.pass(p, null, [["uA", this.T[0].out, 2], ["uB", this.T[1].out, 3]]);
    if (c.wipe === 7 && c.mix > 0) {
      const e = P.evap;
      gl.useProgram(e.p);
      const nx = Math.round(170 * Math.min(1.6, Math.max(0.7, this.W / this.H))), ny = Math.round(nx / (this.W / this.H));
      gl.uniform2i(e.u.uGrid, nx, ny);
      gl.uniform1f(e.u.uMix, c.mix);
      gl.uniform1f(e.u.uTime, time);
      gl.uniform1f(e.u.uAspect, this.W / this.H);
      gl.uniform3fv(e.u.uEdge, c.edge);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.T[0].out.t);
      gl.uniform1i(e.u.uA, 2);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.corner);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nx * ny);
      gl.bindVertexArray(null);
      gl.deleteVertexArray(vao);
      gl.disable(gl.BLEND);
    }
  }

  /** where a place falls on the screen, in fractions from the top left; behind the eye gives null */
  project(slot: 0 | 1, p: V3): [number, number] | null {
    const M = this.M[slot];
    const w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15];
    if (w <= 0) return null;
    const x = (M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w;
    const y = (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w;
    return [x * 0.5 + 0.5, 0.5 - y * 0.5];
  }
}
