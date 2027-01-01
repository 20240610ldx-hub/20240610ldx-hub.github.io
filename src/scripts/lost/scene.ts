/** Draws the library: every title of the Han list as a roll of bamboo slips on its shelf. */
import { ahead, camera, program, rgb, type Prog, type V3 } from "../gl";
import { CH, CW, type Layout } from "./layout";
import { BOX_F, BOX_V, PAGE_F, PAGE_V, PLATE_F, PLATE_V, ROLL_F, ROLL_V, TAG_F, TAG_V } from "./glsl";

export interface Atlas {
  w: number;
  h: number;
  cw: number;
  ch: number;
  cols: number;
  board: { y: number; h: number; step: number; w: number };
}
export interface Look {
  eye: V3;
  at: V3;
  fov: number;
  ox: number;
  oy: number;
}
export interface Frame extends Look {
  t1: number;
  t2: number;
  rise: number;
  web: number;
  dead: number;
  split: number;
  pick: number;
}

const SLATS = 13, R = 0.33;

/** a box as positions and normals; `faces` picks among +x -x +y -y +z -z */
function box(cx: number, cy: number, cz: number, w: number, h: number, d: number, push: (p: V3, n: V3) => void, faces = 63) {
  const F: [V3, V3, V3][] = [
    [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
  ];
  F.forEach(([n, u, v], k) => {
    if (!(faces & (1 << k))) return;
    const q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    for (const [a, b] of q) push([cx + ((n[0] + u[0] * a + v[0] * b) * w) / 2, cy + ((n[1] + u[1] * a + v[1] * b) * h) / 2, cz + ((n[2] + u[2] * a + v[2] * b) * d) / 2], n);
  });
}

function rollMesh() {
  const out: number[] = [];
  const w = ((2 * Math.PI * R) / SLATS) * 0.93;
  for (let s = 0; s < SLATS; s++) {
    // no underside: it is never seen. The cords are a strip on the outer face.
    box(0, 0, 0, w, 1, 0.03, (p, n) => out.push(...p, ...n, s, 0), 1 | 2 | 4 | 16 | 32);
    for (const part of [1, 2]) box(0, 0, 0.022, w * 1.1, 0.032, 0.018, (p, n) => out.push(...p, ...n, s, part), 16);
  }
  return new Float32Array(out);
}

const SHADERS = [[ROLL_V, ROLL_F], [TAG_V, TAG_F], [BOX_V, BOX_F], [PLATE_V, PLATE_F], [PAGE_V, PAGE_F]] as const;
// a dense screen smooths edges by itself; multisampling there only costs
const context = (canvas: HTMLCanvasElement) => canvas.getContext("webgl2", { antialias: devicePixelRatio < 1.5, alpha: false, preserveDrawingBuffer: false });

export class Scene {
  /** have the driver build the shaders while the page goes on, so that the first scroll does not wait for them */
  static async warm(canvas: HTMLCanvasElement) {
    const gl = context(canvas);
    if (gl) await ahead(gl, SHADERS);
  }
  private gl: WebGL2RenderingContext;
  private roll: Prog;
  private tag: Prog;
  private boxes: Prog;
  private plate: Prog;
  private page: Prog;
  private rollVao!: WebGLVertexArrayObject;
  private rollCount = 0;
  private tagVao!: WebGLVertexArrayObject;
  private pageVao!: WebGLVertexArrayObject;
  private boxVao!: WebGLVertexArrayObject;
  private boxCount = 0;
  private plateVao!: WebGLVertexArrayObject;
  private plateCount = 0;
  private inst: WebGLBuffer;
  private text: WebGLTexture;
  private n: number;
  L!: Layout;
  private colors: Record<string, V3> = {};
  private night = 0;
  private W = 1;
  private H = 1;
  private vp = new Float32Array(16);

  constructor(
    private canvas: HTMLCanvasElement,
    private atlas: Atlas,
    image: ImageBitmap,
    private fates: Uint8Array,
    private dug: Uint8Array,
    private deadWeb: Uint8Array,
    private lues: number[],
  ) {
    const gl = context(canvas);
    if (!gl) throw new Error("no WebGL2");
    this.gl = gl;
    this.n = fates.length;
    this.roll = program(gl, ROLL_V, ROLL_F);
    this.tag = program(gl, TAG_V, TAG_F);
    this.boxes = program(gl, BOX_V, BOX_F);
    this.plate = program(gl, PLATE_V, PLATE_F);
    this.page = program(gl, PAGE_V, PAGE_F);
    this.inst = gl.createBuffer()!;
    this.text = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.text);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  private buffer(data: Float32Array) {
    const gl = this.gl, b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  }

  private attr(loc: number, size: number, stride: number, offset: number, divisor = 0) {
    const gl = this.gl;
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(loc, divisor);
  }

  private instanced() {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
    this.attr(3, 2, 8, 0, 1);
    this.attr(4, 4, 8, 2, 1);
    this.attr(5, 2, 8, 6, 1);
  }

  /** (re)build everything that depends on where things stand */
  lay(L: Layout) {
    const gl = this.gl;
    this.L = L;
    const data = new Float32Array(this.n * 8);
    for (let i = 0; i < this.n; i++) {
      const seed = Math.abs((Math.sin((i + 1) * 91.7) * 4375.85) % 1);
      // the bays left of the middle go back to bamboo in the last shot
      const b = L.bays.find((q) => q.lue === this.lues[i])!;
      data.set([L.xy[i * 2], L.xy[i * 2 + 1], i, this.fates[i], this.dug[i], seed, this.deadWeb[i], b.x + (b.cols * CW) / 2 < 0 ? 1 : 0], i * 8);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

    for (const v of [this.rollVao, this.tagVao, this.pageVao, this.boxVao, this.plateVao]) if (v) gl.deleteVertexArray(v);
    // the rolls
    const mesh = rollMesh();
    this.rollCount = mesh.length / 8;
    this.rollVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.rollVao);
    this.buffer(mesh);
    this.attr(0, 3, 8, 0);
    this.attr(1, 3, 8, 3);
    this.attr(2, 2, 8, 6);
    this.instanced();
    // tags and pages: one quad each, hung on the same instances
    this.tagVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.tagVao);
    this.buffer(new Float32Array([-0.5, -1, 0.5, -1, 0.5, 0, -0.5, -1, 0.5, 0, -0.5, 0]));
    this.attr(0, 2, 2, 0);
    this.instanced();
    this.pageVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.pageVao);
    this.buffer(new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, -0.5, 0.5, 0.5, -0.5, 0.5]));
    this.attr(0, 2, 2, 0);
    this.instanced();
    // shelves, wall and floor
    const out: number[] = [];
    const add = (cx: number, cy: number, cz: number, w: number, h: number, d: number, mat: number, shade: number, faces = 63) =>
      box(cx, cy, cz, w, h, d, (p, n) => out.push(...p, ...n, mat, shade), faces);
    for (const b of L.bays) {
      const w = b.cols * CW;
      for (let r = 0; r <= b.rows; r++) add(b.x + w / 2, b.y - r * CH, -0.02, w + 0.3, 0.09, 1.08, 0, 1);
      for (const x of [b.x - 0.13, b.x + w + 0.13]) add(x, b.y - (b.rows * CH) / 2, -0.04, 0.13, b.rows * CH + 0.09, 1.06, 0, 0.9);
      add(b.x + w / 2, b.y - (b.rows * CH) / 2, -0.57, w + 0.3, b.rows * CH, 0.02, 3, b.y, 16);
    }
    const wide = L.maxX - L.minX + 40, mid = (L.maxX + L.minX) / 2, top = L.maxY + 30;
    add(mid, (top + L.floor) / 2, -0.66, wide, top - L.floor, 0.02, 1, 1, 16);
    add(mid, L.floor - 0.05, 2.4, wide + 600, 0.1, 6.2, 2, 1, 4);
    this.boxCount = out.length / 8;
    this.boxVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.boxVao);
    this.buffer(new Float32Array(out));
    this.attr(0, 3, 8, 0);
    this.attr(1, 3, 8, 3);
    this.attr(2, 2, 8, 6);
    // the name boards over the bays
    const p: number[] = [];
    const A = this.atlas;
    for (const b of L.bays) {
      const w = b.cols * CW, bw = Math.min(4.4, Math.max(3.4, w * 0.4)), bh = (bw * A.board.h) / A.board.w;
      const x = b.x + w / 2, y = b.y + 0.12 + bh / 2 + 0.06;
      const u0 = (b.lue * A.board.step + 135 - A.board.w / 2) / A.w, u1 = u0 + A.board.w / A.w;
      const v0 = A.board.y / A.h, v1 = (A.board.y + A.board.h) / A.h;
      const q = [[x - bw / 2, y - bh / 2, u0, v1], [x + bw / 2, y - bh / 2, u1, v1], [x + bw / 2, y + bh / 2, u1, v0], [x - bw / 2, y - bh / 2, u0, v1], [x + bw / 2, y + bh / 2, u1, v0], [x - bw / 2, y + bh / 2, u0, v0]];
      for (const [px, py, u, v] of q) p.push(px, py, 0.55, u, v);
    }
    this.plateCount = p.length / 5;
    this.plateVao = gl.createVertexArray()!;
    gl.bindVertexArray(this.plateVao);
    this.buffer(new Float32Array(p));
    this.attr(0, 3, 5, 0);
    this.attr(1, 2, 5, 3);
    gl.bindVertexArray(null);
  }

  colour(read: (name: string) => string, night: boolean) {
    for (const k of ["ground", "wall", "wood", "floor", "bamboo", "bamboo-dark", "cord", "soil", "tag", "tag-ink", "page", "page-ink", "link", "dead", "rust", "key-light", "amb-light"]) this.colors[k] = rgb(read(`--lw-${k}`)) as V3;
    this.night = night ? 1 : 0;
  }

  size(w: number, h: number, dpr: number) {
    this.W = w;
    this.H = h;
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch) (this.canvas.width = cw), (this.canvas.height = ch);
    this.gl.viewport(0, 0, cw, ch);
  }

  private uniforms(P: Prog, f: Frame, dist: number) {
    const gl = this.gl, c = this.colors, u = (n: string) => P.u[n] ?? (P.u[n] = gl.getUniformLocation(P.p, n));
    gl.useProgram(P.p);
    gl.uniformMatrix4fv(u("uVP"), false, this.vp);
    gl.uniform3fv(u("uEye"), f.eye);
    gl.uniform3fv(u("uKey"), c["key-light"]);
    gl.uniform3fv(u("uAmb"), c["amb-light"]);
    gl.uniform3fv(u("uFog"), c.ground);
    // what is much farther than what we look at sinks into the paper
    gl.uniform2f(u("uFogRange"), dist * 1.25, dist * 2.6 + 12);
    gl.uniform1f(u("uT1"), f.t1);
    gl.uniform1f(u("uT2"), f.t2);
    gl.uniform1f(u("uRise"), f.rise);
    gl.uniform1f(u("uWeb"), f.web);
    gl.uniform1f(u("uDead"), f.dead);
    gl.uniform1f(u("uSplit"), f.split);
    gl.uniform1f(u("uPick"), f.pick);
    gl.uniform1f(u("uMinX"), this.L.minX);
    gl.uniform1f(u("uSpanX"), this.L.maxX - this.L.minX);
    gl.uniform1f(u("uFloor"), this.L.floor);
    return u;
  }

  draw(f: Frame) {
    const gl = this.gl, c = this.colors;
    const aspect = this.W / this.H;
    const dist = Math.hypot(f.eye[0] - f.at[0], f.eye[1] - f.at[1], f.eye[2] - f.at[2]);
    this.vp = camera(f.eye, f.at, f.fov, aspect, f.ox, f.oy, Math.max(0.05, dist * 0.05), dist * 4 + 60);
    gl.clearColor(c.ground[0], c.ground[1], c.ground[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.text);

    let u = this.uniforms(this.roll, f, dist);
    gl.uniform3fv(u("uBamboo"), c.bamboo);
    gl.uniform3fv(u("uBambooDark"), c["bamboo-dark"]);
    gl.uniform3fv(u("uCord"), c.cord);
    gl.uniform3fv(u("uSoil"), c.soil);
    gl.bindVertexArray(this.rollVao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, this.rollCount, this.n);

    u = this.uniforms(this.tag, f, dist);
    gl.uniform3fv(u("uTag"), c.tag);
    gl.uniform3fv(u("uInk"), c["tag-ink"]);
    gl.uniform1i(u("uText"), 0);
    gl.uniform4f(u("uAtlas"), this.atlas.cols, this.atlas.cw, this.atlas.ch, 0);
    gl.uniform2f(u("uSize"), this.atlas.w, this.atlas.h);
    gl.bindVertexArray(this.tagVao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.n);

    if (f.web > 0) {
      u = this.uniforms(this.page, f, dist);
      gl.uniform3fv(u("uPage"), c.page);
      gl.uniform3fv(u("uPageInk"), c["page-ink"]);
      gl.uniform3fv(u("uLink"), c.link);
      gl.uniform3fv(u("uDeadPage"), c.dead);
      gl.uniform3fv(u("uRust"), c.rust);
      gl.bindVertexArray(this.pageVao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.n);
    }

    u = this.uniforms(this.plate, f, dist);
    gl.uniform3fv(u("uWood"), c.wood);
    gl.uniform3fv(u("uTag"), c.tag);
    gl.uniform1i(u("uText"), 0);
    gl.bindVertexArray(this.plateVao);
    gl.drawArrays(gl.TRIANGLES, 0, this.plateCount);

    u = this.uniforms(this.boxes, f, dist);
    gl.uniform3fv(u("uWood"), c.wood);
    gl.uniform3fv(u("uWall"), c.wall);
    gl.uniform3fv(u("uGround"), c.floor);
    gl.uniform4f(u("uShelf"), CH, this.L.bays[0].y, this.L.floor, this.night);
    gl.bindVertexArray(this.boxVao);
    gl.drawArrays(gl.TRIANGLES, 0, this.boxCount);
    gl.bindVertexArray(null);
  }

  /** the driver finishes each program on its first use: do that now, not half-way down the scroll */
  warmUp(f: Frame) {
    this.draw({ ...f, web: 0.5, dead: 0.5 });
  }

  /** where a point of the world is on screen, in CSS pixels */
  project(p: V3) {
    const m = this.vp, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
    return w > 0 ? { x: ((x / w + 1) / 2) * this.W, y: ((1 - y / w) / 2) * this.H } : null;
  }

  /** the title under a pointer, or -1 */
  pick(px: number, py: number) {
    let best = -1, d2 = Infinity;
    const L = this.L;
    for (let i = 0; i < this.n; i++) {
      const s = this.project([L.xy[i * 2], L.xy[i * 2 + 1] - 0.05, 0.36]);
      if (!s) continue;
      const dx = s.x - px, dy = (s.y - py) * 0.7, d = dx * dx + dy * dy;
      if (d < d2) (d2 = d), (best = i);
    }
    if (best < 0) return -1;
    const a = this.project([L.xy[best * 2], L.xy[best * 2 + 1], 0.36]), b = this.project([L.xy[best * 2] + CW, L.xy[best * 2 + 1], 0.36]);
    const cell = a && b ? Math.abs(b.x - a.x) : 20;
    return d2 < (cell * 0.75) ** 2 ? best : -1;
  }
}
