/**
 * 藻井 — looking up into a caisson ceiling. Square frame, octagon, a ring of sixteen petals, a ring
 * of eight, a bright mirror at the heart; each tier painted in the stepped shading of Chinese
 * architectural colour painting (退晕), and each turning at its own pace. Scrolling lifts you
 * into the dome; dragging turns it.
 */
import { NOISE, loop, scrollProgress, shader, still } from "./gl";

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uSpin;
uniform float uZoom;
out vec4 o;
${NOISE}
const float PI = 3.14159265;
const vec3 QD = vec3(0.08, 0.15, 0.30);
const vec3 QING = vec3(0.16, 0.36, 0.62);
const vec3 LU = vec3(0.12, 0.49, 0.39);
const vec3 ZHU = vec3(0.80, 0.27, 0.17);
const vec3 JIN = vec3(0.91, 0.71, 0.28);
const vec3 BAI = vec3(0.96, 0.94, 0.88);

float px;
// a flat colour with a pale outer rim: 退晕 cut down to two steps
vec3 band(vec3 c, float t) { return mix(c, mix(c, BAI, 0.55), step(0.74, t)); }
// a gold hairline along d = 0
float ln(float d) { return 1.0 - smoothstep(0.0035, 0.0035 + px, abs(d)); }
float ngon(vec2 p, float n) {
  float a = atan(p.y, p.x), seg = 2.0 * PI / n;
  return length(p) * cos(mod(a + seg * 0.5, seg) - seg * 0.5);
}
void main() {
  float m = 0.5 * min(uRes.x, uRes.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / m / uZoom;
  px = 1.4 / m / uZoom;
  float r = length(p), a = atan(p.y, p.x);
  vec3 col;
  float line = 0.0;
  float sq = max(abs(p.x), abs(p.y));

  if (sq > 1.12) {
    // the coffered ceiling around the well: square panels, each with a cinnabar boss
    vec2 c = (fract(p / 0.28) - 0.5) * 0.28;
    vec2 id = floor(p / 0.28);
    float e = max(abs(c.x), abs(c.y));
    col = mod(id.x + id.y, 2.0) < 1.0 ? LU : QING;
    col = band(col, e / 0.11);
    col = mix(col, QD, step(0.11, e));
    line = max(line, ln(e - 0.11));
    float boss = length(c);
    col = mix(col, ZHU, 1.0 - smoothstep(0.034, 0.034 + px, boss));
    line = max(line, ln(boss - 0.034));
  } else if (sq > 0.9) {
    // the frame: deep blue between gold rules, a row of gold studs
    col = QD;
    line = max(line, max(ln(sq - 0.92), ln(sq - 1.10)));
    float t = abs(p.x) > abs(p.y) ? p.y : p.x;
    vec2 d = vec2((fract(t / 0.07) - 0.5) * 0.07, sq - 1.01);
    col = mix(col, JIN, 1.0 - smoothstep(0.011, 0.011 + px, length(d)));
  } else {
    vec2 q = rot(uSpin * 0.4 + uTime * 0.012) * p;
    float oc = ngon(q, 8.0);
    if (oc > 0.8) {
      // corners between the square and the octagon
      col = ZHU;
      line = max(line, ln(oc - 0.8));
    } else if (oc > 0.68) {
      // octagon tier: sixteen panels, blue and green by turns
      float qa = atan(q.y, q.x) + PI;
      float k = floor(qa / (PI / 8.0));
      col = band(mod(k, 2.0) < 1.0 ? QING : LU, (oc - 0.68) / 0.12);
      float seam = (0.5 - abs(fract(qa / (PI / 8.0)) - 0.5)) * (PI / 8.0) * r;
      line = max(line, max(ln(seam), ln(oc - 0.68)));
      vec2 dc = vec2(cos((k + 0.5) * PI / 8.0 - PI), sin((k + 0.5) * PI / 8.0 - PI)) * 0.74;
      col = mix(col, JIN, 1.0 - smoothstep(0.016, 0.016 + px, length(q - dc)));
    } else if (r > 0.42) {
      // sixteen lotus lobes on cinnabar, turning the other way
      float b = a - uSpin * 0.7 - uTime * 0.03;
      float petal = 0.5 + 0.15 * sqrt(abs(cos(b * 8.0)));
      float k = floor(b * 8.0 / PI + 0.5);
      if (r < petal) col = band(mod(k, 2.0) < 1.0 ? LU : QING, (r - 0.42) / (petal - 0.42));
      else col = ZHU;
      line = max(line, max(ln(r - petal), ln(r - 0.42)));
    } else if (r > 0.2) {
      // eight cinnabar petals on deep blue
      float b = a + uSpin * 1.1 + uTime * 0.05;
      float petal = 0.27 + 0.12 * pow(abs(cos(b * 4.0)), 0.6);
      col = r < petal ? band(ZHU, (r - 0.2) / (petal - 0.2)) : QD;
      line = max(line, max(ln(r - petal), ln(r - 0.2)));
    } else {
      // the well's heart: a dark mirror ringed in gold, a pearl in the middle
      col = QD;
      line = max(line, ln(r - 0.165));
      float b = a + uTime * 0.08;
      float dots = 1.0 - smoothstep(0.009, 0.009 + px, length(vec2((fract(b * 8.0 / (2.0 * PI)) - 0.5) * 2.0 * PI / 8.0 * 0.182, r - 0.182)));
      col = mix(col, JIN, dots);
      float pearl = 1.0 - smoothstep(0.045, 0.045 + px, r);
      col = mix(col, mix(JIN, BAI, smoothstep(0.045, 0.0, length(p - vec2(-0.012, 0.012)))), pearl);
    }
  }
  col = mix(col, JIN, clamp(line, 0.0, 1.0));
  // soft light from the well, a painted-plaster tooth, no more
  col *= 0.86 + 0.14 * smoothstep(1.8, 0.0, r);
  col *= 0.95 + 0.07 * fbm(p * 7.0);
  col += (hash21(gl_FragCoord.xy + uTime) - 0.5) * 0.02;
  o = vec4(col, 1.0);
}`;

export function mount(canvas: HTMLCanvasElement, host: HTMLElement) {
  const sh = shader(canvas, FRAG);
  if (!sh) return;
  let spin = 0, vel = 0, clock = 0, grab: number | null = null;
  const angleOf = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
  };
  canvas.addEventListener("pointerdown", (e) => {
    grab = angleOf(e);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (grab === null) return;
    const a = angleOf(e);
    let d = a - grab;
    d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
    spin -= d;
    vel = -d * 60;
    grab = a;
  });
  canvas.addEventListener("pointerup", () => (grab = null));
  const draw = () => {
    const [w, h] = sh.resize();
    const sp = scrollProgress(host);
    sh.set("uRes", w, h);
    sh.set("uTime", clock);
    sh.set("uSpin", spin + sp * 1.2);
    sh.set("uZoom", 1.05 + sp * 0.9);
    sh.draw();
  };
  if (still()) return draw();
  loop(host, (t, dt) => {
    clock += dt;
    if (grab === null) {
      spin += vel * dt;
      vel *= Math.exp(-2.5 * dt);
    }
    draw();
  });
}
