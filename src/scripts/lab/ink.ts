/**
 * 水墨晕染 — ink blooming on rice paper. The blooms themselves are painted (a generated specimen
 * sheet of six: four inks, one azurite, one cinnabar); the code only lets each one arrive as ink
 * does: outward from where it fell, the dense parts first, the pale wash last, its edge running
 * ahead along the fibres. Drops fall on their own; a click drops one where you are. Old ones fade.
 */
import { NOISE, loadTexture, loop, scrollProgress, shader, still } from "./gl";

const MAX = 12;
const SHEET = "/fx/lab/ink.webp";

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uFlow;
uniform sampler2D uSheet;
uniform vec4 uDrops[${MAX}]; // x, y (short-side units, centred), birth time, cell 0..5
uniform vec4 uShape[${MAX}]; // radius, rotation, mirror, unused
uniform float uCount;
out vec4 o;
${NOISE}
const vec3 PAPER = vec3(0.945, 0.922, 0.871);
void main() {
  float s = min(uRes.x, uRes.y);
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / s;
  float fib = vnoise(uv * vec2(420.0, 60.0)) * 0.5 + vnoise(uv * vec2(60.0, 380.0)) * 0.5;
  vec3 col = vec3(0.955, 0.935, 0.89) * (0.975 + 0.035 * fbm(uv * 4.0) + 0.02 * (fib - 0.5));
  for (int i = 0; i < ${MAX}; i++) {
    if (float(i) >= uCount) break;
    vec4 d = uDrops[i];
    vec4 sh = uShape[i];
    float age = uTime - d.z;
    if (age < 0.0) continue;
    vec2 p = uv - d.xy;
    p += uFlow * 0.012 * vec2(fbm(p * 3.0 + d.z), fbm(p * 3.0 - d.z));
    p = rot(sh.y) * p / sh.x;
    p.x *= sh.z;
    vec2 q = p * 0.5;
    if (abs(q.x) > 0.5 || abs(q.y) > 0.5) continue;
    float cell = d.w;
    vec2 t = vec2((mod(cell, 3.0) + 0.5 + q.x) / 3.0, (floor(cell / 3.0) + 0.5 - q.y) / 2.0);
    vec3 f = clamp(texture(uSheet, t).rgb / PAPER, 0.0, 1.0);
    float dens = 1.0 - min(f.r, min(f.g, f.b)); // how much pigment this spot holds
    // arrival: outward from the centre, dense pigment before pale wash, the edge ragged with fibre
    float arrive = length(p) * 0.78 + (1.0 - smoothstep(0.0, 0.7, dens)) * 0.3 + (fbm(p * 9.0 + d.z) - 0.5) * 0.14;
    float grow = (1.0 - exp(-age * 0.75)) * 1.08 + 0.004 * age;
    float wet = smoothstep(arrive - 0.07, arrive + 0.01, grow);
    // the leading edge is wetter: a touch darker for a moment, then it settles
    float front = smoothstep(0.12, 0.0, grow - arrive) * wet * smoothstep(3.5, 0.5, age);
    float fade = exp(-age * 0.045);
    vec3 ink = pow(f, vec3(1.0 + 0.35 * front));
    col *= mix(vec3(1.0), ink, wet * fade);
  }
  col += (hash21(gl_FragCoord.xy + uTime) - 0.5) * 0.016;
  o = vec4(col, 1.0);
}`;

export async function mount(canvas: HTMLCanvasElement, host: HTMLElement) {
  const sh = shader(canvas, FRAG);
  if (!sh) return;
  await loadTexture(sh.gl, SHEET);
  const drops: { pos: number[]; shape: number[] }[] = [];
  let clock = 0;
  const pickCell = () => {
    const r = Math.random();
    return r < 0.8 ? Math.floor(Math.random() * 4) : r < 0.9 ? 4 : 5;
  };
  const add = (x: number, y: number, t: number, cell = pickCell(), radius = 0.16 + Math.random() * 0.2) => {
    drops.push({ pos: [x, y, t, cell], shape: [radius, Math.random() * 6.28, Math.random() < 0.5 ? -1 : 1, 0] });
    if (drops.length > MAX) drops.shift();
  };
  // a first composition: a deep bloom off centre left, a pale wash above right, one cinnabar
  add(-0.5, 0.06, -6, 0, 0.4);
  add(0.55, 0.24, -3, 2, 0.3);
  add(0.62, -0.26, -1, 5, 0.16);
  let next = 1.5;
  canvas.addEventListener("pointerdown", (e) => {
    const r = canvas.getBoundingClientRect();
    const s = Math.min(r.width, r.height);
    add((e.clientX - r.left - r.width / 2) / s, -(e.clientY - r.top - r.height / 2) / s, clock);
  });
  const pos = new Float32Array(MAX * 4), shape = new Float32Array(MAX * 4);
  const draw = () => {
    const [w, h] = sh.resize();
    sh.set("uRes", w, h);
    sh.set("uTime", clock);
    sh.set("uFlow", 0.5 + scrollProgress(host));
    sh.set("uCount", drops.length);
    drops.forEach((d, i) => {
      pos.set(d.pos, i * 4);
      shape.set(d.shape, i * 4);
    });
    sh.setVec4Array("uDrops", pos);
    sh.setVec4Array("uShape", shape);
    sh.draw();
  };
  if (still()) {
    clock = 10;
    return draw();
  }
  loop(host, (t, dt) => {
    clock += dt;
    if (clock > next) {
      // fall away from the title, mostly toward the sides
      const side = Math.random() < 0.5 ? -1 : 1;
      add(side * (0.35 + Math.random() * 0.45), (Math.random() - 0.5) * 0.8, clock);
      next = clock + 2.6 + Math.random() * 2.4;
    }
    draw();
  });
}
