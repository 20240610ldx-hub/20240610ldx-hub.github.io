/**
 * Shared Viewport-Aligned WebGL 2 Particle Flight Bridge (Anthropic pix.js uSwarm morphing).
 *
 * Bridges seamless 60fps particle flights across ALL three Explore modes:
 *   Groups (Voronoi dot-field) <-> Geography (Liaoning stippled map) <-> Compare (Twin 2/3 globes)
 *
 * Sleeps (display: none, 0% CPU/GPU) at rest; wakes only for the ~1080ms cross-mode transition,
 * pairing source and target screen-space dots by spatial order (or left/right split when entering/
 * leaving Compare) so dots flow like a single coherent flock with zero abrupt canvas cut.
 */
import { program, type Prog } from "../gl";

export interface DotCloud {
  /** viewport CSS x coordinates */
  x: Float32Array;
  /** viewport CSS y coordinates */
  y: Float32Array;
  /** packed RGBA [0..1], length = n * 4 */
  rgba: Float32Array;
  /** CSS dot diameter per particle (or single number) */
  size: Float32Array;
}

const VERT = `#version 300 es
precision highp float;
in vec2 aFrom, aTo;
in vec4 aColFrom, aColTo;
in vec2 aSize;   // fromSize, toSize (CSS px)
in vec4 aRand;   // delay [0..1], scatterX, scatterY, seed

uniform vec2 uView;
uniform float uT;
uniform float uDpr;
uniform float uScatter;
uniform float uSwirl;

flat out vec4 vCol;
flat out vec2 vPx;

vec2 swirl(vec2 p, float t) {
  return vec2(
    sin(p.y * 0.011 + t * 4.4) + 0.5 * cos(p.x * 0.008 - t * 3.1),
    cos(p.x * 0.010 - t * 3.9) + 0.5 * sin(p.y * 0.009 + t * 2.8)
  );
}

void main() {
  // Anthropic pix.js staggered asymmetric easing: fast launch, silky long settle
  float dur = 0.72;
  float u = clamp((uT - aRand.x * (1.0 - dur)) / dur, 0.0, 1.0);
  float ea = pow(max(u, 0.0001), 1.55);
  float eb = pow(max(1.0 - u, 0.0001), 2.6);
  float e = u <= 0.0 ? 0.0 : (u >= 1.0 ? 1.0 : ea / (ea + eb));

  // Initial radial scatter burst (0..420ms)
  float burst = 1.0 - clamp(uT / 0.42, 0.0, 1.0);
  float apart = (1.0 - burst * burst * burst) * (1.0 - smoothstep(0.25, 0.86, u));

  vec2 d = aTo - aFrom;
  float dist = length(d);
  // Subtle <=4% (max 12px) settle overshoot
  float over = min(0.04, 12.0 / max(dist, 1.0)) * pow(sin(3.14159265 * clamp((u - 0.6) / 0.4, 0.0, 1.0)), 2.0);
  vec2 at = mix(aFrom, aTo, e) + d * over;
  at += aRand.yz * uScatter * apart;
  at += swirl(at, uT) * uSwirl * (0.45 + 0.55 * 4.0 * e * (1.0 - e)) * (1.0 - u * 0.85);

  vec4 col = mix(aColFrom, aColTo, smoothstep(0.1, 0.9, e));
  float sz = mix(aSize.x, aSize.y, e);
  vPx = vec2(ceil(sz * uDpr) + 2.0, sz * uDpr);
  vCol = col;
  vec2 clip = (at / uView) * 2.0 - 1.0;
  gl_Position = col.a < 0.004 ? vec4(2.0, 2.0, 0.0, 1.0) : vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = vPx.x;
}`;

const FRAG = `#version 300 es
precision highp float;
flat in vec4 vCol;
flat in vec2 vPx;
out vec4 o;
void main() {
  float d = length(gl_PointCoord - 0.5) * vPx.x;
  float a = vCol.a * clamp(vPx.y * 0.5 + 0.55 - d, 0.0, 1.0);
  if (a < 0.004) discard;
  o = vec4(vCol.rgb * a, a);
}`;

const seed = (j: number) => {
  const s = Math.sin(j * 12.9898 + 4.17) * 43758.5453;
  return s - Math.floor(s);
};

/** Sort indices by spatial band key so source->target pairs travel coherently without tangled crossing */
function spatialOrder(cloud: DotCloud, splitX?: number): Int32Array {
  const n = cloud.x.length;
  const idx = new Int32Array(n);
  const key = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    idx[i] = i;
    const x = cloud.x[i], y = cloud.y[i];
    if (splitX !== undefined) {
      // Split left half and right half cleanly (Anthropic splitMatch feel)
      const side = x < splitX ? 0 : 1e6;
      key[i] = side + Math.floor(y / 36) * 2000 + x;
    } else {
      key[i] = Math.floor(x / 48) * 2000 + y;
    }
  }
  idx.sort((a, b) => key[a] - key[b]);
  return idx;
}

export class MorphBridge {
  private cv: HTMLCanvasElement;
  private gl: WebGL2RenderingContext | null;
  private prog: Prog | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private bufs: WebGLBuffer[] = [];
  private raf = 0;
  private onDone: (() => void) | null = null;

  constructor() {
    this.cv = document.createElement("canvas");
    this.cv.className = "people-morph-cv";
    this.cv.setAttribute("aria-hidden", "true");
    this.cv.style.cssText =
      "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:45;display:none;";
    document.body.appendChild(this.cv);
    this.gl = this.cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
    if (this.gl) this.setup();
  }

  private setup() {
    const gl = this.gl!;
    this.prog = program(gl, VERT, FRAG, ["aFrom", "aTo", "aColFrom", "aColTo", "aSize", "aRand"]);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    const dims = [2, 2, 4, 4, 2, 4];
    this.bufs = dims.map((dim, i) => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, dim, gl.FLOAT, false, 0, 0);
      return b;
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  cancel() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.cv.style.display = "none";
    const cb = this.onDone;
    this.onDone = null;
    cb?.();
  }

  fly(
    from: DotCloud,
    to: DotCloud,
    opts: { split?: boolean; duration?: number; onReveal?: () => void; onDone?: () => void } = {},
  ): boolean {
    if (!this.gl || !this.prog || !this.vao || !from.x.length || !to.x.length) {
      opts.onReveal?.();
      opts.onDone?.();
      return false;
    }
    this.cancel();

    const W = innerWidth, H = innerHeight;
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.cv.width = Math.round(W * dpr);
    this.cv.height = Math.round(H * dpr);
    this.cv.style.display = "block";
    this.cv.style.opacity = "1";

    const splitX = opts.split ? W * 0.5 : undefined;
    const oA = spatialOrder(from, splitX);
    const oB = spatialOrder(to, splitX);
    const nA = oA.length, nB = oB.length;
    // Cap at 11,500 particles for locked 60fps across all GPUs
    const N = Math.min(11500, Math.max(nA, nB));

    const aFrom = new Float32Array(N * 2);
    const aTo = new Float32Array(N * 2);
    const aColFrom = new Float32Array(N * 4);
    const aColTo = new Float32Array(N * 4);
    const aSize = new Float32Array(N * 2);
    const aRand = new Float32Array(N * 4);

    for (let i = 0; i < N; i++) {
      const ia = oA[Math.floor((i * nA) / N)];
      const ib = oB[Math.floor((i * nB) / N)];
      const fx = from.x[ia], fy = from.y[ia];
      const tx = to.x[ib], ty = to.y[ib];
      aFrom[i * 2] = fx;
      aFrom[i * 2 + 1] = fy;
      aTo[i * 2] = tx;
      aTo[i * 2 + 1] = ty;
      aColFrom.set(from.rgba.subarray(ia * 4, ia * 4 + 4), i * 4);
      aColTo.set(to.rgba.subarray(ib * 4, ib * 4 + 4), i * 4);
      aSize[i * 2] = from.size[ia];
      aSize[i * 2 + 1] = to.size[ib];
      const ang = seed(i * 3 + 1) * Math.PI * 2;
      const rad = 0.3 + 0.7 * seed(i * 3 + 2);
      const spatialWave = Math.min(1, Math.hypot(fx - W * 0.5, fy - H * 0.5) / (Math.hypot(W, H) * 0.55));
      aRand[i * 4] = spatialWave * 0.55 + seed(i * 5 + 3) * 0.45;
      aRand[i * 4 + 1] = Math.cos(ang) * rad;
      aRand[i * 4 + 2] = Math.sin(ang) * rad;
      aRand[i * 4 + 3] = seed(i * 7 + 5);
    }

    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    const arrays = [aFrom, aTo, aColFrom, aColTo, aSize, aRand];
    arrays.forEach((arr, idx) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufs[idx]);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW);
    });

    const dur = opts.duration ?? 1080;
    const t0 = performance.now();
    const scaleK = Math.max(0.5, Math.min(1, W / 1200));
    let revealed = false;
    this.onDone = opts.onDone ?? null;

    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      gl.viewport(0, 0, this.cv.width, this.cv.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.prog!.p);
      gl.bindVertexArray(this.vao);
      const u = this.prog!.u;
      gl.uniform2f(u.uView, W, H);
      gl.uniform1f(u.uT, p);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform1f(u.uScatter, 38 * scaleK);
      gl.uniform1f(u.uSwirl, 13 * scaleK);
      gl.drawArrays(gl.POINTS, 0, N);

      if (!revealed && p >= 0.88) {
        revealed = true;
        opts.onReveal?.();
      }
      if (p < 1) {
        // Gentle handoff cross-fade over final 12%
        if (p > 0.88) this.cv.style.opacity = String(Math.max(0, 1 - (p - 0.88) / 0.12));
        this.raf = requestAnimationFrame(tick);
      } else {
        this.raf = 0;
        this.cv.style.display = "none";
        const cb = this.onDone;
        this.onDone = null;
        cb?.();
      }
    };
    this.raf = requestAnimationFrame(tick);
    return true;
  }
}
