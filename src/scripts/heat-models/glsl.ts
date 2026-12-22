/**
 * The shaders of the cooling study's small models (scripts/heat-models/models.ts). The light is the
 * overview's (scripts/heat.glsl.ts) and the ground's colours are lib/heat-scale.ts, stop by stop.
 *
 * What is finer here is the shade. A model is small on the screen, so every point of it can ask many
 * lights whether it sees them: a dozen places on a sun as wide as a lamp, and two dozen spread over
 * the sky. Shadows then go soft with distance, corners and the feet of things darken, and all of it
 * keeps up while the model moves.
 */
import { HEAT_STOPS } from "../../lib/heat-scale";
import { SUN } from "../heat.glsl";

export const SUNS = 12, SKIES = 24;
/** plots of ground that move by themselves: a slab, a piece of one */
export const GROUPS = 5;
/** units to a degree, and the degrees at which the ground lies level with the slab's foot line */
export const RISE = 0.17, LOW = 3;

const f = (x: number) => x.toFixed(4);
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArrayShadow;
`;
const stops = HEAT_STOPS.map(({ k, c }) => ({ k, c: (c.match(/\d+/g) as string[]).map((v) => Number(v) / 255) }));
const HEAT = `
vec3 heat(float t) {
  vec3 c = vec3(${stops[0].c.map(f).join(", ")});
${stops.slice(1).map((s, i) => `  c = mix(c, vec3(${s.c.map(f).join(", ")}), clamp((t - ${f(stops[i].k)}) / ${f(s.k - stops[i].k)}, 0.0, 1.0));`).join("\n")}
  return c;
}
`;
/** the ground under a thing and the thing on it, at one moment */
const STAND = `
in vec3 pos;
in vec2 uv;
in vec3 foot;   // x, z, and the moment it comes up
in vec3 warm;   // degrees before cooling; how far off plot a and plot b are
in vec4 nor;
in vec4 col;
in vec4 kin;    // group, how it comes up, fixed to the slab's foot, material
uniform mat4 G[${GROUPS}];
uniform vec4 cool[${GROUPS}]; // plot a's cooling at its edge and its reach, plot b's
uniform float built;
out float vT, vG;
out vec3 vL;
vec3 stand() {
  int g = int(kin.x + 0.5);
  vec4 k = cool[g];
  // ground that is cool already has little left to give
  vT = warm.x - clamp(warm.x / 3.4, 0.16, 1.0) * (k.x * max(0.0, 1.0 - warm.y / max(k.y, 0.01)) + k.z * max(0.0, 1.0 - warm.z / max(k.w, 0.01)));
  float up = clamp((built * 1.34 - foot.z) / 0.34, 0.0, 1.0);
  up = 1.0 - pow(1.0 - up, 3.0);
  float h = (vT + ${f(LOW)}) * ${f(RISE)};
  vec3 p = pos;
  if (kin.y > 1.5) {
    p.xz = foot.xy + (p.xz - foot.xy) * up;
    p.y = (kin.z > 0.5 ? p.y : h + p.y) - (1.0 - up) * 1.4;
  } else {
    if (kin.y > 0.5) p.xz = foot.xy + (p.xz - foot.xy) * up;
    // a fixed thing stands on the paper, not on the ground
    p.y = kin.z > 0.5 ? p.y : h + p.y * up;
  }
  vL = vec3(p.x, p.y, p.z);
  vG = up;
  return (G[g] * vec4(p, 1.0)).xyz;
}
`;

export const V = `${HEAD}${STAND}
uniform mat4 M;
invariant gl_Position;
out vec3 p, n;
out vec2 q;
flat out vec4 C;
flat out vec3 K; // material, moment, whether it stands on the paper
void main() {
  p = stand();
  n = mat3(G[int(kin.x + 0.5)]) * nor.xyz;
  q = uv;
  C = vec4(col.rgb, foot.x * 0.37 + foot.y * 0.71);
  K = vec3(kin.w, foot.z, kin.y < 1.5 ? kin.z : 0.0);
  gl_Position = M * vec4(p, 1.0);
  if (vG < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // not yet there
}`;
/** a light's own view, which is all but flat: only its depth is kept */
export const DEPTH_V = `${HEAD}${STAND}
uniform mat4 M;
invariant gl_Position;
void main() {
  vec3 p = stand();
  gl_Position = M * vec4(p, 1.0);
  if (vG < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;
export const DEPTH_F = `${HEAD}
void main() {}`;

const LIGHT = `
uniform mat4 sunM[${SUNS}], skyM[${SKIES}];
uniform vec3 skyD[${SKIES}];
uniform sampler2DArrayShadow suns, skies;
float seen(sampler2DArrayShadow s, mat4 m, float i, vec3 p) {
  vec3 q = (m * vec4(p, 1.0)).xyz * 0.5 + 0.5;
  // past the edge of what a light was drawn for, nothing stands in its way
  if (max(abs(q.x - 0.5), abs(q.y - 0.5)) > 0.4985) return 1.0;
  return texture(s, vec4(q.xy, i, q.z));
}
/** how much of the lamp a point sees, and how much of the sky */
vec2 light(vec3 p, vec3 N) {
  float k = 0.0, a = 0.0, w = 0.0;
  if (dot(N, vec3(${SUN.map(f).join(", ")})) > 0.0) {
    vec3 o = p + N * 0.030;
    for (int i = 0; i < ${SUNS}; i++) k += seen(suns, sunM[i], float(i), o);
  }
  vec3 o = p + N * 0.085;
  for (int i = 0; i < ${SKIES}; i++) {
    float d = dot(N, skyD[i]);
    w += skyD[i].y;
    if (d > 0.02) a += d * seen(skies, skyM[i], float(i), o);
  }
  return vec2(k / ${f(SUNS)}, a / w);
}
`;

export const F = `${HEAD}
in vec3 p, n, vL;
in vec2 q;
in float vT, vG;
flat in vec4 C;
flat in vec3 K;
uniform float night;
out vec4 o;
${HEAT}${LIGHT}
// darker without going grey: the colour deepens on itself
vec3 deep(vec3 c, float s) { return mix(c * c * vec3(0.67, 0.625, 0.625), c, s); }
float hash(vec2 v) { return fract(sin(dot(v, vec2(41.3, 289.1))) * 43758.5453); }
/** a line as wide as it is told, or as thin as the screen can show, never flickering */
float line(float d, float half_, float w) { return (1.0 - smoothstep(half_ - 0.5 * w, half_ + 0.5 * w, d)) * min(1.0, 2.6 * half_ / w); }
void main() {
  vec3 N = normalize(n);
  float m = K.x, r = fract(C.w * 7.31);
  vec3 c = C.rgb, H = heat(vT);
  float glow = 0.0, wet = 0.0;
  bool top = N.y > 0.9;

  if (m > 6.5) {
    // the ground: the measured tile, a street's a little worn, a plot's under what grows on it
    c = H;
    if (m > 8.5) c = mix(H, C.rgb, 0.46);
    else if (m > 7.5) {
      c = mix(H, H * vec3(0.90, 0.89, 0.90), 1.0);
      // the line down the middle of the road
      if (q.x < 5.0) c = mix(c, vec3(1.0, 0.985, 0.95), 0.62 * line(abs(q.y), 0.045, fwidth(q.y)) * step(abs(q.x), 0.55));
    } else c = mix(H, vec3(1.0, 0.99, 0.96), 0.14);
    if (N.y < 0.2) {
      // the cut face of the slab: warm ground on a plinth of paper board, a fine groove between
      float y = vL.y;
      c = mix(H, C.rgb, m > 8.5 ? 0.3 : 0.0);
      c = mix(vec3(0.945, 0.925, 0.880), c, step(0.0, y));
      c *= 1.0 - 0.42 * line(abs(y), 0.022, fwidth(y));
    }
  } else if (m < 0.5) {
  } else if (m < 1.5) {
    // windows: a storey is 0.30 high; houses have single ones, long blocks bands of them
    vec2 g = vec2(q.x / 0.27, q.y / 0.30), w = fwidth(g), e = abs(fract(g) - 0.5);
    float band = step(0.62, r);
    float win = (1.0 - smoothstep(0.24, 0.24 + w.y * 1.2, abs(e.y - 0.02))) * mix(1.0 - smoothstep(0.25, 0.25 + w.x * 1.2, e.x), 0.86, band);
    win *= step(0.0, q.y) * (1.0 - smoothstep(0.35, 0.9, max(w.y, w.x * (1.0 - band))));
    c = mix(c, c * vec3(0.66, 0.69, 0.72), win * 0.62);
    glow = win * step(0.86, hash(floor(g) + C.w));
  } else if (m < 2.5) {
    // courses of tile
    float a = q.y / 0.085, w = fwidth(a);
    c *= 1.0 - 0.13 * smoothstep(0.55, 0.95, fract(a)) * (1.0 - smoothstep(0.3, 0.8, w));
    c *= 0.97 + 0.05 * r;
  } else if (m < 3.5) {
    // film or glass over hoops: brighter toward its ridge, the crop showing through low down
    float a = q.x / 0.30, w = fwidth(a);
    c = mix(c, vec3(0.80, 0.88, 0.80), 0.55 * (1.0 - smoothstep(0.0, 0.36, min(q.y, 1.0 - q.y))));
    c = mix(c, c * vec3(0.80, 0.84, 0.85), line(abs(fract(a) - 0.5), 0.07, w));
  } else if (m < 4.5) {
    float y = 0.5 + 0.5 * N.y;
    c = mix(c * vec3(0.62, 0.72, 0.70), c * vec3(1.10, 1.07, 0.92), smoothstep(0.15, 0.95, y));
    c *= 0.93 + 0.14 * hash(floor(N.xz * 3.5 + p.xz * 5.0));
  } else if (m < 5.5) {
    c *= 0.90 + 0.18 * hash(floor(vec2(q.x * 5.0, C.w * 40.0)));
    c = mix(c * 0.86, c * 1.04, smoothstep(0.1, 0.6, q.y));
  } else {
    // water: the sky in it, a few ripples
    float a = q.y * 3.1 + 0.30 * sin(q.x * 2.3 + C.w), w = fwidth(a);
    c = mix(c, vec3(0.86, 0.94, 0.95), 0.34 * smoothstep(0.34, 0.5, abs(fract(a) - 0.5)) * (1.0 - smoothstep(0.25, 0.7, w)));
    wet = 1.0;
  }

  vec2 l = light(p, N);
  float key = max(dot(N, vec3(${SUN.map(f).join(", ")})), 0.0) / ${f(SUN[1])} * l.x;
  // what the ground throws back under eaves and on walls, in the ground's own colour
  float back = 0.5 - 0.5 * N.y, low = (1.0 - K.z) * exp(-max(vL.y - (vT + ${f(LOW)}) * ${f(RISE)}, 0.0) / 0.55);
  if (m > 3.5 && m < 4.5) key = mix(key, smoothstep(-0.35, 1.0, dot(N, vec3(${SUN.map(f).join(", ")}))) * 1.35 * l.x, 0.7);
  float s = 0.42 * l.y + 0.58 * key + 0.19 * back * (0.4 + 0.6 * l.y);
  if (wet > 0.5) s = mix(s, 1.0, 0.35);
  c = deep(c, clamp(s, 0.0, 1.06)) * mix(vec3(0.955, 0.970, 1.020), vec3(1.022, 1.004, 0.985), clamp(key, 0.0, 1.0));
  if (m < 6.5) c = mix(c, c * mix(vec3(1.0), H * 1.32, 0.62), low * (N.y > 0.5 ? 0.22 : 0.9));
  // by night the model keeps its colours in a lower light, and a few windows are lit
  c = mix(c, c * mix(vec3(0.70, 0.69, 0.685), vec3(0.80, 0.79, 0.78), step(6.5, m)), night);
  c = mix(c, vec3(1.0, 0.80, 0.48), glow * 0.85 * night);
  float d = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  o = vec4(c + d / 255.0, 1.0);
}`;

/** the paper under the slab: nothing but the shade that falls on it */
export const PAPER_V = `${HEAD}
uniform mat4 M;
uniform vec4 box; // x0, z0, x1, z1
uniform float floor_;
out vec3 p;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  p = vec3(mix(box.x, box.z, c.x), floor_, mix(box.y, box.w, c.y));
  gl_Position = M * vec4(p, 1.0);
}`;
export const PAPER_F = `${HEAD}
in vec3 p;
uniform float night;
uniform vec4 box;
uniform vec2 view;
out vec4 o;
${LIGHT}
void main() {
  // the lights are few and the paper is plain, so every dot of it looks from a slightly different
  // place toward each: the steps between them turn into the grain of the paper
  float h = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), k = 0.0, s = 0.0, w = 0.0;
  for (int i = 0; i < ${SUNS}; i += 2) {
    float t = 6.2832 * fract(h + float(i) * 0.618), r = 0.17 * sqrt(fract(h * 7.0 + float(i) * 0.755));
    k += seen(suns, sunM[i], float(i), p + vec3(cos(t) * r, 0.03, sin(t) * r));
  }
  for (int i = 0; i < ${SKIES}; i += 2) {
    float t = 6.2832 * fract(h + float(i) * 0.618), y = skyD[i].y, r = 2.8 * (1.0 - y) * sqrt(fract(h * 5.0 + float(i) * 0.755));
    w += y;
    s += y * seen(skies, skyM[i], float(i), p + vec3(cos(t) * r, 0.05, sin(t) * r));
  }
  vec2 l = vec2(k / ${f(SUNS / 2)}, s / w), e = min(p.xz - box.xy, box.zw - p.xz), g = min(gl_FragCoord.xy, view - gl_FragCoord.xy) / view;
  // and it thins out before the picture ends
  float a = (0.44 * (1.0 - l.x) + 0.66 * (1.0 - l.y)) * smoothstep(0.0, 5.0, min(e.x, e.y)) * smoothstep(0.0, 0.07, min(g.x, g.y));
  a *= mix(0.62, 0.85, night);
  o = vec4(vec3(0.20, 0.13, 0.10) * a * (1.0 - night), a);
}`;
