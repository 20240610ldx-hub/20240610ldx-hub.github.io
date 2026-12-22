/**
 * The bench the four models stand on (scripts/heat-models/models.ts): one WebGL2 context, off the
 * page, that draws whichever model is asked for and hands the picture over to that model's own
 * canvas. Nothing is drawn unless something has moved.
 */
import { dot, look, mul, program, sub, sunView, unit, cross, type Prog, type V3 } from "../gl";
import { SUN } from "../heat.glsl";
import * as GL from "./glsl";
import { STRIDE } from "./mesh";
import { MODELS, type Id, type Model, type Pose } from "./models";

/** the explore page's view of its field, straight on: no nearer part is larger */
const YAW = 0.62, PITCH = 0.66;
const SUN_N = 1024, SKY_N = 512;
/** the sun as a disc of lamps; the sky as evenly spread directions, none quite level or upright */
const lamps = Array.from({ length: GL.SUNS }, (_, i): V3 => {
  const r = 0.062 * Math.sqrt((i + 0.5) / GL.SUNS), a = i * 2.39996, side = unit(cross(SUN, [0, 1, 0])), up = cross(side, SUN);
  return unit(SUN.map((x, k) => x + (side[k] * Math.cos(a) + up[k] * Math.sin(a)) * r) as V3);
});
const sky = Array.from({ length: GL.SKIES }, (_, i): V3 => {
  const y = 0.12 + 0.86 * ((i + 0.5) / GL.SKIES), a = i * 2.39996 + 0.7, r = Math.sqrt(1 - y * y);
  return [Math.cos(a) * r, y, Math.sin(a) * r];
});

interface Made {
  model: Model;
  vao: WebGLVertexArrayObject;
  n: number;
  /** the finished model's extent as the reader sees it: x0, y0, x1, y1 in units */
  seen: [number, number, number, number];
  lights: Float32Array;
  skies: Float32Array;
}
const turn = (g: Pose["groups"][number]) => {
  const t = g.tip ?? 0, c = Math.cos(t), s = Math.sin(t), [ax, ay] = g.about ?? [0, 0, 0];
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, g.by[0] + ax - (c * ax - s * ay), g.by[1] + ay - (s * ax + c * ay), g.by[2], 1];
};

export class Bench {
  night = 0;
  private main: Prog;
  private depth: Prog;
  private paper: Prog;
  private made = new Map<Id, Made>();
  private maps: { tex: WebGLTexture; fbo: WebGLFramebuffer[]; n: number }[] = [];
  private r: V3;
  private u: V3;
  private f: V3;
  /** what each shade map was last drawn for */
  private fresh: string[] = Array(GL.SUNS + GL.SKIES).fill("");

  static make() {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
    return gl ? new Bench(canvas, gl) : null;
  }
  private constructor(readonly canvas: HTMLCanvasElement, private gl: WebGL2RenderingContext) {
    const names = ["pos", "uv", "foot", "warm", "nor", "col", "kin"];
    this.main = program(gl, GL.V, GL.F, names);
    this.depth = program(gl, GL.DEPTH_V, GL.DEPTH_F, names);
    this.paper = program(gl, GL.PAPER_V, GL.PAPER_F);
    this.maps = [[SUN_N, GL.SUNS], [SKY_N, GL.SKIES]].map(([n, layers]) => {
      const tex = gl.createTexture() as WebGLTexture;
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT16, n, n, layers);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
      const fbo = Array.from({ length: layers }, (_, i) => {
        const b = gl.createFramebuffer() as WebGLFramebuffer;
        gl.bindFramebuffer(gl.FRAMEBUFFER, b);
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, tex, 0, i);
        return b;
      });
      return { tex, fbo, n };
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const e: V3 = [Math.sin(YAW) * Math.cos(PITCH), Math.sin(PITCH), Math.cos(YAW) * Math.cos(PITCH)];
    this.f = unit(sub([0, 0, 0], e));
    this.r = unit(cross(this.f, [0, 1, 0]));
    this.u = cross(this.r, this.f);
  }
  /** cuts a model and lays it in a buffer, the first time it is asked for */
  private get(id: Id): Made {
    const old = this.made.get(id);
    if (old) return old;
    const gl = this.gl, model = MODELS[id](), { v, i } = model.mesh.data, vao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    const F = gl.FLOAT, B = gl.UNSIGNED_BYTE;
    for (const [n, size, type, norm, at] of [["pos", 3, F, false, 0], ["uv", 2, F, false, 12], ["foot", 3, F, false, 20], ["warm", 3, F, false, 32], ["nor", 4, gl.BYTE, true, 44], ["col", 4, B, true, 48], ["kin", 4, B, false, 52]] as const) {
      gl.enableVertexAttribArray(this.main.a[n]);
      gl.vertexAttribPointer(this.main.a[n], size, type, norm, STRIDE * 4, at);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const seen: Made["seen"] = [1e9, 1e9, -1e9, -1e9], bytes = new Uint8Array(v.buffer, v.byteOffset), G = model.pose(1).groups.map(turn);
    for (let k = 0; k < v.length; k += STRIDE) {
      const g = G[bytes[(k + 13) * 4]], y = bytes[(k + 13) * 4 + 2] ? v[k + 1] : v[k + 1] + (v[k + 8] + GL.LOW) * GL.RISE;
      if (y < model.floor) continue;
      const w: V3 = [0, 1, 2].map((q) => g[q] * v[k] + g[4 + q] * y + g[8 + q] * v[k + 2] + g[12 + q]) as V3, X = dot(w, this.r), Y = dot(w, this.u);
      seen[0] = Math.min(seen[0], X);
      seen[1] = Math.min(seen[1], Y);
      seen[2] = Math.max(seen[2], X);
      seen[3] = Math.max(seen[3], Y);
    }
    const lo = model.lo.map((x, q) => x - 0.4) as V3, hi = model.hi.map((x) => x + 0.4) as V3;
    lo[1] = model.floor - 0.1;
    const all = (d: V3[]) => new Float32Array(d.flatMap((x) => [...sunView(x, lo, hi)]));
    const m = { model, vao, n: i.length, seen, lights: all(lamps), skies: all(sky) };
    this.made.set(id, m);
    return m;
  }
  /** The ways the shade falls. While a model moves only a quarter of them are drawn again each time,
      the ones that have waited longest; what is still behind is made up as soon as it rests. */
  private shades(id: Id, m: Made, pose: Pose, p: number) {
    const key = `${id} ${p.toFixed(5)}`, due = this.fresh.map((k, i) => (k === key ? -1 : i)).filter((i) => i >= 0);
    if (!due.length) return true;
    // another model's shade is no use at all
    const now = this.fresh.some((k) => !k.startsWith(`${id} `)) ? due : due.sort((a, b) => ((a - this.turn + 36) % 36) - ((b - this.turn + 36) % 36)).slice(0, 9);
    this.turn = (now[now.length - 1] + 1) % 36;
    const gl = this.gl, P = this.depth;
    gl.useProgram(P.p);
    this.stand(P, pose);
    gl.bindVertexArray(m.vao);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.4, 2);
    // interleaved, so that every quarter has some of the lamps and some of the sky
    for (const j of now) {
      const sun = j % 3 === 0, i = sun ? j / 3 : j - Math.floor(j / 3) - 1, s = this.maps[sun ? 0 : 1];
      this.fresh[j] = key;
      gl.viewport(0, 0, s.n, s.n);
      gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo[i]);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(P.u.M, false, sun ? m.lights : m.skies, i * 16, 16);
      gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return now.length === due.length;
  }
  private turn = 0;
  private stand(P: Prog, pose: Pose) {
    const gl = this.gl, G = new Float32Array(16 * GL.GROUPS), C = new Float32Array(4 * GL.GROUPS);
    pose.groups.forEach((g, i) => G.set(turn(g), i * 16));
    pose.cool.forEach((c, i) => C.set(c, i * 4));
    gl.uniformMatrix4fv(P.u["G[0]"], false, G);
    gl.uniform4fv(P.u["cool[0]"], C);
    gl.uniform1f(P.u.built, pose.built);
  }
  /** a model at a moment, w by h pixels of the page at `dpr`, clear of the edges by `pad`; whether its shade is all there */
  draw(id: Id, p: number, w: number, h: number, dpr: number, pad: [number, number, number, number]) {
    const gl = this.gl, m = this.get(id), pose = m.model.pose(p), W = Math.round(w * dpr), H = Math.round(h * dpr);
        const done = this.shades(id, m, pose, p);
    if (this.canvas.width !== W || this.canvas.height !== H) [this.canvas.width, this.canvas.height] = [W, H];
    // the finished model fills the box; on the way there it keeps its place
    const [x0, y0, x1, y1] = m.seen, iw = w - pad[1] - pad[3], ih = h - pad[0] - pad[2], k = Math.min(iw / (x1 - x0), ih / (y1 - y0));
    const cx = (x0 + x1) / 2 - (pad[1] - pad[3]) / 2 / k, cy = (y0 + y1) / 2 - (pad[2] - pad[0]) / 2 / k;
    const V = look(this.r, this.u, this.f, [0, 0, 0]), sx = (2 * k) / w, sy = (2 * k) / h;
    const M = mul([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, -1 / 90, 0, -cx * sx, -cy * sy, 0, 1], V);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    this.maps.forEach((s, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, s.tex);
    });
    gl.bindVertexArray(m.vao);
    // what is nearest is settled first, by depth alone, so that no hidden point asks after its light
    gl.useProgram(this.depth.p);
    this.stand(this.depth, pose);
    gl.uniformMatrix4fv(this.depth.u.M, false, M);
    gl.colorMask(false, false, false, false);
    gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
    gl.colorMask(true, true, true, true);
    for (const P of [this.main, this.paper]) {
      gl.useProgram(P.p);
      gl.uniformMatrix4fv(P.u.M, false, M);
      gl.uniformMatrix4fv(P.u["sunM[0]"], false, m.lights);
      gl.uniformMatrix4fv(P.u["skyM[0]"], false, m.skies);
      gl.uniform3fv(P.u["skyD[0]"], sky.flat());
      gl.uniform1i(P.u.suns, 0);
      gl.uniform1i(P.u.skies, 1);
      gl.uniform1f(P.u.night, this.night);
    }
    gl.useProgram(this.main.p);
    this.stand(this.main, pose);
    gl.depthFunc(gl.EQUAL);
    gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(this.paper.p);
    gl.uniform1f(this.paper.u.floor_, m.model.floor);
    const { lo, hi } = m.model;
    gl.uniform4f(this.paper.u.box, lo[0] - 9, lo[2] - 9, hi[0] + 9, hi[2] + 9);
    gl.uniform2f(this.paper.u.view, W, H);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    return done;
  }
}
