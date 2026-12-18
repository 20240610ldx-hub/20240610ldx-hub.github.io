/**
 * 莫尔纹 — two printed screens of fine rings, one azurite, one cinnabar, laid over rice paper.
 * Neither moves much, but where they cross, broad bands of interference sweep and bloom; the
 * pointer slides the second screen, scroll turns the first.
 */
import { loop, scrollProgress, shader, still } from "./gl";

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uPx;
uniform vec2 uA;
uniform vec2 uB;
uniform float uTurn;
uniform float uTime;
out vec4 o;
float lines(float v, float pitch, float width) {
  float f = abs(fract(v / pitch) - 0.5) * pitch; // distance to the line centre, px
  return 1.0 - smoothstep(width * 0.5 - 0.6 * uPx, width * 0.5 + 0.6 * uPx, f);
}
void main() {
  vec2 p = gl_FragCoord.xy - 0.5 * uRes;
  float pitch = 11.0 * uPx, width = 5.2 * uPx; // nearly half-and-half, so crossings swing hard
  vec2 a = p - uA * uRes;
  float c = cos(uTurn), s = sin(uTurn);
  a = mat2(c, -s, s, c) * a;
  a.y *= 1.03;
  float la = lines(length(a), pitch, width);
  float lb = lines(length(p - uB * uRes), pitch, width);
  vec3 paper = vec3(0.955, 0.935, 0.89);
  vec3 col = paper;
  col *= mix(vec3(1.0), vec3(0.17, 0.36, 0.62), la * 0.62);
  col *= mix(vec3(1.0), vec3(0.86, 0.32, 0.2), lb * 0.62);
  // a clearing of paper behind the title, and a soft fade to the edges
  vec2 q = p / (0.5 * uRes);
  float clear = smoothstep(0.62, 0.28, length(q * vec2(1.0, 1.55)));
  col = mix(col, paper, clear * 0.9);
  col = mix(col, paper, smoothstep(0.85, 1.25, length(q * vec2(0.85, 1.0))) * 0.7);
  o = vec4(col, 1.0);
}`;

export function mount(canvas: HTMLCanvasElement, host: HTMLElement) {
  const sh = shader(canvas, FRAG, 3e6);
  if (!sh) return;
  let clock = 0;
  const target = { x: 0.012, y: 0.004 }, b = { x: 0.012, y: 0.004 };
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    target.x = 0.012 + ((e.clientX - r.left) / r.width - 0.5) * 0.06;
    target.y = 0.004 - ((e.clientY - r.top) / r.height - 0.5) * 0.06;
  });
  const draw = () => {
    const [w, h, dpr] = sh.resize();
    sh.set("uRes", w, h);
    sh.set("uPx", dpr);
    sh.set("uTime", clock);
    sh.set("uA", -0.012 + 0.008 * Math.sin(clock * 0.13), 0.006 * Math.cos(clock * 0.11));
    sh.set("uB", b.x + 0.008 * Math.cos(clock * 0.09), b.y + 0.006 * Math.sin(clock * 0.15));
    sh.set("uTurn", scrollProgress(host) * 0.5);
    sh.draw();
  };
  if (still()) return draw();
  loop(host, (t, dt) => {
    clock += dt;
    b.x += (target.x - b.x) * Math.min(1, dt * 2);
    b.y += (target.y - b.y) * Math.min(1, dt * 2);
    draw();
  });
}
