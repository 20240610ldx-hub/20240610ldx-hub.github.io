/**
 * 花窗光影 — afternoon sun through a moon window with ice-crack lattice (冰裂纹), thrown across a
 * whitewashed wall. The window and two sprays of bamboo are painted stencils (a generated sheet,
 * one per colour channel); the code casts them: a low sun skews the patch, the shadow softens the
 * farther it falls from the sill (sampled from blurrier mip levels), the bamboo sways outside, and
 * the sun creeps along with time and scroll.
 */
import { NOISE, loadTexture, loop, scrollProgress, shader, still } from "./gl";

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uSun;
uniform sampler2D uMask; // r: window, g: bamboo spray A, b: bamboo spray B (1 = solid)
out vec4 o;
${NOISE}
const float WIN = 0.62; // window radius on the wall, in projected units
float lodFor(float blur) { return log2(1.0 + blur / (2.0 * WIN) * 1024.0 * 0.7); }
// a spray's shadow: base point on the wall, base point in its stencil, size, sway angle
float spray(vec2 w, vec2 base, vec2 tbase, float size, float sway, float lod, int ch) {
  vec2 l = rot(-sway) * (w - base) / size;
  vec2 t = tbase + vec2(l.x, -l.y);
  if (t.x < 0.0 || t.x > 1.0 || t.y < 0.0 || t.y > 1.0) return 0.0;
  vec4 m = textureLod(uMask, t, lod);
  return ch == 1 ? m.g : m.b;
}
void main() {
  float s = min(uRes.x, uRes.y);
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / s;
  vec3 wall = vec3(0.955, 0.94, 0.9) * (0.95 + 0.07 * fbm(uv * 5.0) + 0.025 * vnoise(uv * 140.0));

  // project the window onto the wall: a low sun skews and stretches it
  vec2 centre = vec2(0.12 - 0.25 * uSun, 0.02);
  float sk = 0.55 + 0.45 * uSun;
  vec2 q = (uv - centre) * 1.45;
  vec2 w = vec2((q.x - sk * q.y) / 1.25, q.y / 0.82);
  float pen = 0.004 + 0.026 * clamp(0.6 - w.y, 0.0, 1.2); // softer farther from the sill
  vec2 t = vec2(0.5 + w.x / (2.0 * WIN), 0.5 - w.y / (2.0 * WIN));
  float r = length(t - 0.5);
  float inside = 1.0 - smoothstep(0.468 - pen, 0.468 + pen, r);
  float wood = textureLod(uMask, t, lodFor(pen)).r;
  float light = inside * (1.0 - wood);

  // bamboo outside: farther from the wall than the lattice, so softer still
  float sway = sin(uTime * 0.6) * 0.035 + sin(uTime * 1.7 + 1.0) * 0.012;
  float lb = lodFor(pen * 0.8 + 0.006);
  float leaves = max(
    spray(w, vec2(-1.05, -0.45), vec2(0.0, 0.82), 1.75, sway, lb, 1),
    spray(w, vec2(1.1, -0.9), vec2(0.97, 0.93), 1.4, -sway * 1.2, lb, 2));
  light *= 1.0 - 0.88 * leaves;

  vec3 shade = wall * vec3(0.93, 0.915, 0.885);
  vec3 sun = wall * vec3(1.07, 0.93, 0.68) + vec3(0.04, 0.025, 0.0);
  vec3 col = mix(shade, sun, light);
  col *= 1.0 - 0.1 * smoothstep(0.5, 1.3, length(uv * vec2(0.8, 1.0)));
  col += (hash21(gl_FragCoord.xy + uTime) - 0.5) * 0.015;
  o = vec4(col, 1.0);
}`;

export async function mount(canvas: HTMLCanvasElement, host: HTMLElement) {
  const sh = shader(canvas, FRAG);
  if (!sh) return;
  await loadTexture(sh.gl, "/fx/lab/lattice.webp");
  let clock = 0;
  const draw = () => {
    const [w, h] = sh.resize();
    sh.set("uRes", w, h);
    sh.set("uTime", clock);
    sh.set("uSun", Math.sin(clock * 0.03) * 0.3 + scrollProgress(host) * 0.8 - 0.3);
    sh.draw();
  };
  if (still()) return draw();
  loop(host, (t, dt) => {
    clock += dt;
    draw();
  });
}
