/**
 * The shaders of the field of estimates (scripts/heat-explore/field.ts). One solid, a box with a cut
 * edge, is drawn for everything: the ground's tiles, the blocks, and the posts of their intervals.
 * The light is the overview's (scripts/heat.glsl.ts); the colours are lib/heat-scale.ts, stop by stop.
 */
import { HEAT_STOPS } from "../../lib/heat-scale";
import { SUN } from "../heat.glsl";

const f = (x: number) => x.toFixed(4);
/** the ground's cells, along a side; a cell is one unit */
export const N = 144;
const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`;
const stops = HEAT_STOPS.map(({ k, c }) => ({ k, c: (c.match(/\d+/g) as string[]).map((v) => Number(v) / 255) }));
const HEAT = `
vec3 heat(float t) {
  vec3 c = vec3(${stops[0].c.map(f).join(", ")});
${stops.slice(1).map((s, i) => `  c = mix(c, vec3(${s.c.map(f).join(", ")}), clamp((t - ${f(stops[i].k)}) / ${f(s.k - stops[i].k)}, 0.0, 1.0));`).join("\n")}
  return c;
}
`;
/** kinds: 0 the ground, 1 a block, 2 a post, 3 an empty place */
const SOLID = `
in vec3 v;      // corner: x and z are -1 or 1; y is 0 at the foot, 1 at the head
in vec4 nor;    // the face's normal; w is 1 where the head is drawn in by the cut edge
in vec4 at;     // x, z, half a side, height of the head
in vec4 as;     // height of the foot, degrees on the scale, kind, how far it is quieted
in vec4 on;     // height of the interval's far end, how clearly it shows, marked, how much of it there is;
                // of a tile: whether anything stands near it, -, water, how much of it there is
uniform mat4 M;
vec3 place() {
  float e = as.z > 1.5 ? 0.0 : min(0.055, at.z * 0.16);
  float y = v.y > 0.5 ? at.w - (1.0 - nor.w) * e : as.x;
  return vec3(at.x + v.x * (at.z - nor.w * e), y, at.y + v.z * (at.z - nor.w * e));
}
`;

export const V = `${HEAD}${SOLID}
out vec3 p, n;
flat out vec4 A, B, C;
void main() {
  p = place();
  n = nor.xyz;
  A = at; B = as; C = on;
  gl_Position = M * vec4(p, 1.0);
}`;

export const F = `${HEAD}
in vec3 p, n;
flat in vec4 A, B, C;
uniform vec3 paper, ink;
uniform float night, plan;
uniform mat4 S;
uniform highp sampler2DShadow sun;
/** what stands on each cell: height of its head, half its side, height of the tile under it, and
    how much of a tile there is */
uniform sampler2D cells;
out vec4 o;
${HEAT}
float lit(vec3 q) {
  vec3 s = (S * vec4(q, 1.0)).xyz * 0.5 + 0.5;
  if (any(lessThan(s.xy, vec2(0.0))) || any(greaterThan(s.xy, vec2(1.0)))) return 1.0;
  float k = 0.0;
  for (int i = 0; i < 4; i++) k += texture(sun, vec3(s.xy + (vec2(i & 1, i >> 1) - 0.5) * 0.0009, s.z - 0.0009));
  return k * 0.25;
}
vec4 cell(ivec2 i) {
  if (i.x < 0 || i.y < 0 || i.x >= ${N} || i.y >= ${N}) return vec4(-9.0, 0.0, 0.0, 0.0);
  return texelFetch(cells, i, 0);
}
/** how much of the sky the neighbours take from a level place: each by its height and how near its wall is */
float open(vec3 q, bool own) {
  ivec2 c = ivec2(floor(q.xz + ${f(N / 2)}));
  float s = 1.0;
  for (int j = -1; j <= 1; j++)
    for (int i = -1; i <= 1; i++) {
      if (own && i == 0 && j == 0) continue;
      vec4 k = cell(c + ivec2(i, j));
      vec2 m = vec2(c + ivec2(i, j)) + 0.5 - ${f(N / 2)};
      float d = length(max(abs(q.xz - m) - k.y, 0.0)), up = clamp((k.x - q.y) * 1.6, 0.0, 1.0);
      s *= 1.0 - 0.42 * up * exp(-d * 5.5);
      // and a pit's own walls, where the tile beside it stands higher
      d = length(max(abs(q.xz - m) - 0.5, 0.0));
      s *= 1.0 - 0.34 * clamp((k.z - q.y) * 1.4, 0.0, 1.0) * exp(-d * 5.0);
    }
  return s;
}
// darker without going grey: the colour deepens on itself
vec3 deep(vec3 c, float s) { return mix(c * c * vec3(0.66, 0.60, 0.68), c, s); }
float hash(vec2 q) { return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5453); }
void main() {
  float kind = B.z, there = C.w;
  if (there < 0.004) discard;
  vec3 N = normalize(n);
  bool top = N.y > 0.9, edge = N.y > 0.3 && !top;
  float face = max(dot(N, vec3(${SUN.map(f).join(", ")})), 0.0);
  float sh = kind > 1.5 ? 1.0 : lit(p + (plan > 0.5 && kind < 0.5 ? vec3(0.0, 0.02, 0.0) : N * 0.02));
  vec3 c = heat(B.y);
  vec2 l = (p.xz - A.xy) / A.z;
  if (kind < 0.5) {
    // the ground is the reference itself: level, in the scale's own colour for nought, laid out in
    // fields; under aquaculture it is water
    vec2 lot = floor(vec2(p.x + 3.0 * floor(p.z / 4.0), p.z) / vec2(6.0, 4.0));
    float h = hash(lot), water = C.z;
    vec3 g = mix(c, paper, top || edge ? 0.06 + 0.20 * h : 0.12);
    g = mix(g, vec3(0.70, 0.84, 0.88) + 0.02 * h, water);
    float a = (h > 0.5 ? p.x : p.z) * 5.0, w = fwidth(a);
    float row = mix(smoothstep(0.30, 0.42, abs(fract(a) - 0.5)), 0.34, smoothstep(0.25, 0.7, w));
    if (top || edge) g *= 1.0 - row * 0.06 * (1.0 - water) * (1.0 - plan);
    if (water > 0.01) {
      float r = p.z * 2.6 + 0.22 * sin(p.x * 2.1) + 0.1 * sin(p.x * 5.3 + p.z), rw = fwidth(r);
      g *= 1.0 + water * 0.05 * (smoothstep(0.36, 0.48, abs(fract(r) - 0.5)) - 0.2) * (1.0 - smoothstep(0.2, 0.6, rw));
    }
    c = mix(g, mix(c, paper, 0.12), plan);
  }
  if (kind > 1.5 && kind < 2.5) {
    c = mix(ink, paper, 0.12);
  } else if (top || edge) {
    float s = mix(0.52, 1.0, sh) * (kind < 0.5 ? (C.x > 0.5 ? open(vec3(p.x, A.w, p.z), false) : 1.0) : top ? open(p, true) : 1.0);
    c = deep(c, s) * mix(vec3(0.95, 0.97, 1.05), vec3(1.02), s);
    // the cut edge takes the light on the sun's side and loses it on the other
    if (edge) c = mix(c, c * mix(0.90, 1.10, smoothstep(0.35, 0.95, face)) + 0.012 * smoothstep(0.5, 0.95, face), kind < 0.5 ? 0.16 * (1.0 - plan) : 1.0);
  } else {
    ivec2 to = ivec2(floor(p.xz + N.xz * 0.6 + ${f(N / 2)}));
    vec4 k = cell(ivec2(floor(A.xy + ${f(N / 2)}))), b = cell(to);
    float s = 0.18 + 0.98 * face * sh;
    s *= 1.0 - 0.50 * exp(-max(0.0, p.y - k.z) / 0.16);
    s *= 1.0 - 0.35 * clamp((b.x - p.y) * 1.5, 0.0, 1.0);
    c = deep(c, clamp(s, 0.0, 1.0));
    // the interval's near end, drawn on the wider of the faces the reader sees: a line from the head
    // down to it, as thin as the post above
    if (kind > 0.5 && kind < 1.5 && C.y > 0.01 && N.z > 0.5) {
      float x = abs(p.x - A.x), w = fwidth(p.x), u = fwidth(p.y);
      float line = (1.0 - smoothstep(0.3 * w, 1.1 * w, x)) * smoothstep(C.x - u, C.x + u, p.y);
      line = max(line, (1.0 - smoothstep(2.6 * w, 3.4 * w, x)) * (1.0 - smoothstep(0.3 * u, 1.1 * u, abs(p.y - C.x))));
      c = mix(c, mix(ink, c, 0.12), line * C.y * step(0.0, p.y) * smoothstep(0.10, 0.05, w));
    }
  }
  if (kind > 2.5) {
    // a place with nothing on it: a dashed square on the paper
    float m = max(abs(l.x), abs(l.y)), w = fwidth(m), t = (abs(l.x) > abs(l.y) ? l.y : l.x) * 2.5;
    c = mix(paper, mix(ink, paper, 0.45), smoothstep(0.86 - w, 0.86 + w, m) * step(0.5, fract(t)));
  }
  // the one being looked at has a line round its head
  if (kind > 0.5 && kind < 1.5 && C.z > 0.01 && (top || edge)) {
    float m = A.z - max(abs(p.x - A.x), abs(p.z - A.y)), w = fwidth(m);
    c = mix(c, ink, (1.0 - smoothstep(1.4 * w, 2.4 * w, m)) * C.z);
  }
  c = mix(c, kind < 0.5 ? mix(c * 0.42 + vec3(0.02, 0.035, 0.025), c * 0.94, plan) : c * mix(0.88, 0.94, plan), night);
  c = mix(c, paper, (kind < 0.5 ? 0.45 : mix(0.76, 0.45, plan)) * B.w);
  // where the ground ends it has no wall, only paper
  if (kind < 0.5 && !top && !edge) there *= smoothstep(0.0, 0.5, cell(ivec2(floor(p.xz + N.xz * 0.6 + ${f(N / 2)}))).w);
  c = mix(paper, c, kind < 1.5 || kind > 2.5 ? there : 1.0);
  float d = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  o = vec4(c + d / 255.0 * step(0.02, there), 1.0);
}`;

export const SHADE_V = `${HEAD}${SOLID}
flat out float there;
void main() {
  there = on.w * (as.z > 2.5 ? 0.0 : 1.0);
  gl_Position = M * vec4(place(), 1.0);
}`;
export const SHADE_F = `${HEAD}
flat in float there;
void main() { if (there < 0.25) discard; }`;
