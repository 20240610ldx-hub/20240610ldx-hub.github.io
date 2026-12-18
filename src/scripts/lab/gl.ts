/** A full-screen fragment shader on a canvas: compile, size to the element, draw with uniforms. */
const VERT = `#version 300 es
void main() {
  vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Shared GLSL: hashes, value noise, fbm, rotation. */
export const NOISE = `
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = rot(0.5) * p * 2.03 + 11.7; a *= 0.5; }
  return v;
}`;

export interface Shader {
  gl: WebGL2RenderingContext;
  /** Set a uniform by name: numbers → float/vecN, Float32Array → float array (vec4 arrays: pass `vec4`). */
  set(name: string, ...v: number[]): void;
  setVec4Array(name: string, data: Float32Array): void;
  draw(): void;
  /** Resize the drawing buffer to the element; returns [width, height, devicePixelRatio]. */
  resize(): [number, number, number];
}

export function shader(canvas: HTMLCanvasElement, frag: string, maxPixels = 2.2e6): Shader | null {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return null;
  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link");
  gl.useProgram(prog);
  gl.bindVertexArray(gl.createVertexArray());
  const loc = new Map<string, WebGLUniformLocation | null>();
  const at = (n: string) => {
    if (!loc.has(n)) loc.set(n, gl.getUniformLocation(prog, n));
    return loc.get(n)!;
  };
  return {
    gl,
    set(name, ...v) {
      const l = at(name);
      if (v.length === 1) gl.uniform1f(l, v[0]);
      else if (v.length === 2) gl.uniform2f(l, v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(l, v[0], v[1], v[2]);
      else gl.uniform4f(l, v[0], v[1], v[2], v[3]);
    },
    setVec4Array(name, data) {
      gl.uniform4fv(at(name), data);
    },
    draw() {
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    resize() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(maxPixels / Math.max(1, w * h)));
      const cw = Math.max(1, Math.round(w * dpr)), ch = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      gl.viewport(0, 0, cw, ch);
      return [cw, ch, dpr];
    },
  };
}

/** Run `frame(t, dt)` while the host is on screen; returns a stopper. */
export function loop(host: Element, frame: (t: number, dt: number) => void) {
  let raf = 0, last = 0, t = 0, on = false;
  const tick = (now: number) => {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    t += dt;
    frame(t, dt);
    if (on) raf = requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(([e]) => {
    on = e.isIntersecting;
    cancelAnimationFrame(raf);
    last = 0;
    if (on) raf = requestAnimationFrame(tick);
  });
  io.observe(host);
  return () => {
    io.disconnect();
    cancelAnimationFrame(raf);
  };
}

/** 0 → 1 as the host travels up through the viewport. */
export function scrollProgress(host: Element) {
  const r = host.getBoundingClientRect();
  return Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
}

export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Load an image into a mipmapped, edge-clamped texture on unit `unit`. */
export function loadTexture(gl: WebGL2RenderingContext, url: string, unit = 0): Promise<WebGLTexture> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      resolve(t);
    };
    img.onerror = () => reject(new Error(`texture ${url}`));
    img.src = url;
  });
}
