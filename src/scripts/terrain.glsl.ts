/** The shaders of the river landscape (scripts/terrain.ts). */
import META from "../data/terrain.json";

const { sx: SX, sy: SZ, shade: SH } = META;
/** where the light comes from: north-west and low, as the ground was baked */
export const SUN: [number, number, number] = [-0.634, 0.581, -0.51];

const f = (x: number) => x.toFixed(4);
const HEAD = `#version 300 es
precision highp float;
`;

/** the air: far things pale into the paper, and mist lies in the valleys of the west */
const AIR = `
uniform vec3 paper, ink, eye;
uniform vec2 fog;
uniform float time, night;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
}
float mist(vec3 p) {
  float d = distance(p, eye);
  float far = 1.0 - exp(-pow(max(0.0, d - fog.x) / fog.y, 1.35));
  float n = vnoise(p.xz * 1.1 + vec2(time * 0.018, 0.0)) * 0.65 + vnoise(p.xz * 2.7 - vec2(0.0, time * 0.012)) * 0.35;
  float low = smoothstep(0.62, 0.05, p.y + (n - 0.5) * 0.55) * smoothstep(3.4, 7.5, d) * smoothstep(0.52, 0.40, p.x / ${f(SX)});
  return clamp(1.0 - (1.0 - far) * (1.0 - low * 0.72), 0.0, 1.0);
}
`;
/** the sun's shadow map, softened, and the baked shade between the buildings */
const SHADOW = `
uniform mat4 S;
uniform highp sampler2DShadow sun;
uniform sampler2D ao;
uniform float rise;
float lit(vec3 p) {
  vec3 q = (S * vec4(p, 1.0)).xyz * 0.5 + 0.5;
  if (any(lessThan(q.xy, vec2(0.0))) || any(greaterThan(q.xy, vec2(1.0)))) return 1.0;
  float s = 0.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) s += texture(sun, vec3(q.xy + vec2(i, j) * 0.00062, q.z - 0.0012));
  return s / 9.0;
}
float nook(vec2 p) {
  vec2 q = (p - vec2(${f(SH[0])}, ${f(SH[1])})) / vec2(${f(SH[2] - SH[0])}, ${f(SH[3] - SH[1])});
  float a = texture(ao, q).r;
  return any(lessThan(q, vec2(0.0))) || any(greaterThan(q, vec2(1.0))) ? 0.0 : a;
}
`;

export const GROUND_V = `${HEAD}
in vec2 uv;
in float y;
uniform mat4 M;
out vec3 p;
out vec2 q;
void main() {
  p = vec3(uv.x * ${f(SX)}, y, uv.y * ${f(SZ)});
  q = uv;
  gl_Position = M * vec4(p, 1.0);
}`;
export const GROUND_F = `${HEAD}
in vec3 p;
in vec2 q;
uniform sampler2D light, tall, shore;
uniform float contour;
uniform vec3 water;
out vec4 o;
${AIR}${SHADOW}
// heights and shores smoothed by a cubic: cut from the mesh itself, their lines come out as zigzags
float cubic(sampler2D tall, vec2 u) {
  vec2 n = vec2(textureSize(tall, 0)), x = u * (n - 1.0) + 0.5, f = fract(x - 0.5), i = x - 0.5 - f;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  vec2 w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3, a = (i + w1 / g0 - 0.5) / n, b = (i + 2.0 + w3 / g1 - 0.5) / n;
  return g0.y * (g0.x * texture(tall, a).r + g1.x * texture(tall, vec2(b.x, a.y)).r)
       + g1.y * (g0.x * texture(tall, vec2(a.x, b.y)).r + g1.x * texture(tall, b).r);
}
void main() {
  float wet = (cubic(shore, q) - 0.5) * 0.5, px = max(fwidth(wet), 1e-4);
  float d = (1.0 - texture(light, q).r) * smoothstep(0.0, -0.05, wet);
  float hill = smoothstep(0.02, 0.35, p.y);
  float shade = lit(p + vec3(0.0, 0.004, 0.0));
  float dim = (1.0 - shade) * 0.34 + nook(p.xz) * rise * 0.30;
  vec3 c = mix(paper, ink, clamp(d * 0.86 + dim * (1.0 - d), 0.0, 1.0));
  // by night the same ground is lit, not inked: slopes that face the moon come up out of the dark
  vec3 n = mix(paper, ink, clamp(pow(1.0 - d, 1.7) * hill * 0.50 + (1.0 - hill) * 0.055, 0.0, 1.0)) * (1.0 - dim * 0.75);
  c = mix(c, n, night);
  // contours: one line every eighth of a unit, every fifth heavier, a constant width on screen
  float h = cubic(tall, q) * 8.0, w = fwidth(h);
  float a = 1.0 - smoothstep(0.5, 1.3, abs(fract(h - 0.5) - 0.5) / max(w, 1e-4));
  float five = 1.0 - smoothstep(0.6, 1.5, abs(fract(h / 5.0 - 0.5) - 0.5) / max(w / 5.0, 1e-4));
  float line = max(a * 0.30, five * 0.55) * (1.0 - smoothstep(0.35, 0.9, w)) * smoothstep(0.04, 0.10, p.y);
  c = mix(c, mix(paper, ink, 0.9), line * contour);
  // water: a breath of blue, with the ruled lines old maps draw along a shore
  float deep = smoothstep(0.0, 0.16, wet);
  vec3 wc = mix(paper, water, mix(0.27, 0.17, deep) * mix(1.0, 1.35, night));
  float rule = 0.0;
  for (int i = 0; i < 3; i++) {
    float k = float(i), at = 0.014 + 0.018 * k + 0.005 * k * k;
    rule += (1.0 - smoothstep(0.4, 1.2, abs(wet - at) / px)) * (0.34 - 0.10 * k) * smoothstep(0.007, 0.003, px);
  }
  wc = mix(wc, water, rule);
  wc = mix(wc, mix(ink, paper, night * 0.6), (1.0 - shade) * 0.20);
  c = mix(c, wc, smoothstep(-px * 0.7, px * 0.7, wet));
  c = mix(c, mix(paper, ink, 0.75), (1.0 - smoothstep(0.4, 1.3, abs(wet) / px)) * 0.55);
  // the sheet has no edge
  vec2 e = smoothstep(vec2(0.0), vec2(0.05, 0.09), q) * smoothstep(vec2(0.0), vec2(0.05, 0.05), 1.0 - q);
  float m = 1.0 - (1.0 - mist(p)) * e.x * e.y;
  o = vec4(mix(c, paper, m), 1.0);
}`;

/** lines in the world: each a ribbon a few pixels wide, drawn out from its start */
export const LINE_V = `${HEAD}
in vec3 a, b;
in vec3 k; // side, distance from the start, which end
uniform mat4 M;
uniform vec2 view;
uniform float width, lift, tallness;
out float d;
out vec3 p;
void main() {
  vec3 t = vec3(1.0, tallness, 1.0), u = vec3(0.0, lift, 0.0);
  vec4 A = M * vec4(a * t + u, 1.0), B = M * vec4(b * t + u, 1.0);
  vec2 s = (B.xy / B.w - A.xy / A.w) * view;
  vec2 n = length(s) > 1e-3 ? normalize(vec2(-s.y, s.x)) : vec2(0.0, 1.0);
  vec4 P = k.z < 0.5 ? A : B;
  P.xy += n * k.x * width / view * P.w;
  d = k.y;
  p = k.z < 0.5 ? a : b;
  gl_Position = P;
}`;
export const LINE_F = `${HEAD}
in float d;
in vec3 p;
uniform vec3 colour;
uniform float reach, alpha, mode; // mode 1: a tunnel under water; 2: the river's flow
uniform sampler2D shore;
out vec4 o;
${AIR}
void main() {
  if (d > reach) discard;
  float a = alpha;
  bool under = texture(shore, p.xz / vec2(${f(SX)}, ${f(SZ)})).r > 0.5;
  if (mode > 0.5 && mode < 1.5 && under && fract(d * 7.0) > 0.56) discard;
  if (mode > 1.5) {
    float lane = floor(d / 100.0), x = mod(d, 100.0), t = fract(x * 0.62 - time * 0.035 + lane * 0.381);
    a *= smoothstep(0.0, 0.16, t) * smoothstep(0.42, 0.20, t);
  }
  o = vec4(mix(colour, paper, mist(p)), 1.0) * a;
}`;

/** built things: boxes and gabled houses that rise from the ground */
export const BUILT_V = `${HEAD}
in vec3 v, nor;
in vec4 at; // x, z, half width, half depth
in vec4 up; // height, angle, foot, delay
in float kind;
uniform mat4 M;
uniform float rise;
out vec3 p, n, l;
out vec4 dims;
out float site;
void main() {
  float g = clamp(rise * 1.7 - up.w * 0.7, 0.0, 1.0);
  g = 1.0 - pow(1.0 - g, 3.0);
  float c = cos(up.y), s = sin(up.y);
  vec2 q = v.xz * at.zw;
  l = vec3(q.x, v.y * up.x, q.y);
  p = vec3(at.x + q.x * c - q.y * s, (up.z + v.y * up.x) * g - 0.004 * step(up.z, 0.0), at.y + q.x * s + q.y * c);
  n = vec3(nor.x * c - nor.z * s, nor.y, nor.x * s + nor.z * c);
  dims = vec4(at.zw, up.x * g, up.w);
  site = kind;
  gl_Position = M * vec4(p, 1.0);
}`;
export const BUILT_F = `${HEAD}
in vec3 p, n, l;
in vec4 dims;
in float site;
uniform vec3 clay;
uniform float works;
out vec4 o;
${AIR}${SHADOW}
void main() {
  if (dims.z < 0.0008) discard;
  vec3 N = normalize(n);
  float face = max(dot(N, vec3(${SUN.map(f).join(", ")})), 0.0);
  float sh = lit(p + N * 0.004);
  bool roof = N.y > 0.5;
  float px = length(fwidth(l.xz)) + 1e-5, py = fwidth(l.y) + 1e-5;
  float s, edge, win = 0.0;
  if (roof) {
    s = 0.015 + (1.0 - sh) * 0.26 + (0.68 - min(face, 0.68)) * 0.5 * step(N.y, 0.9);
    vec2 e = dims.xy - abs(l.xz);
    float d = min(e.x, e.y);
    // the parapet, and the drawn edge
    edge = (1.0 - smoothstep(0.6, 1.5, abs(d - 0.0052) / px)) * 0.22 * smoothstep(0.0022, 0.0010, px) + (1.0 - smoothstep(0.3, 1.2, d / px)) * 0.30;
  } else {
    s = 0.46 - 0.40 * face * sh - 0.08 * dims.w;
    s += 0.12 * exp(-p.y / 0.022) * step(p.y, 0.5) * step(0.5, rise); // the foot of the wall is in the street's shade
    s -= 0.07 * smoothstep(0.0, 0.5, l.y);
    // storeys, and windows between the piers, where there is room to see them
    float f = l.y * 72.0, w = fwidth(f);
    float x = abs(abs(l.x) - dims.x) < 1e-4 ? l.z : l.x;
    float g = x * 78.0, gw = fwidth(g), piers = step(0.45, dims.w);
    float row = smoothstep(0.18, 0.30, fract(f)) * smoothstep(0.86, 0.74, fract(f));
    float col = mix(1.0, smoothstep(0.16, 0.30, fract(g)) * smoothstep(0.88, 0.74, fract(g)), piers);
    float room = (1.0 - smoothstep(0.22, 0.55, w)) * (1.0 - smoothstep(0.22, 0.6, gw * piers));
    win = row * col * room;
    s += win * 0.13 - room * 0.03;
    win *= step(0.74, hash(vec2(floor(f), floor(g)) + floor(p.xz * 9.0))); // at night some are lit
    edge = (1.0 - smoothstep(0.3, 1.2, (dims.z - p.y) / py)) * 0.12;
  }
  vec3 c = mix(paper, ink, clamp(s + edge, 0.0, 1.0));
  vec3 k = mix(paper * 0.62, ink, roof ? 0.10 + 0.26 * sh : 0.03 + 0.30 * face * sh) + edge * 0.10;
  k = mix(k, vec3(0.95, 0.72, 0.42), win * 0.75);
  c = mix(c, k, night);
  c = mix(c, clay, site * works * (roof ? 0.55 : 0.42));
  o = vec4(mix(c, paper, mist(p)), 1.0);
}`;
export const SUN_F = `${HEAD}
in vec4 dims;
void main() { if (dims.z < 0.0008) discard; }`;

/** tower cranes: a few strokes each, that swing slowly */
export const CRANE_V = `${HEAD}
in vec3 a, b;
in vec2 k; // side, which end
in vec4 at; // x, z, height, angle
uniform mat4 M;
uniform vec2 view;
uniform float width, rise, time;
out vec3 p;
void main() {
  float h = at.z * smoothstep(0.0, 1.0, clamp(rise * 1.8 - fract(at.w * 7.3) * 0.8, 0.0, 1.0));
  float w = at.w + sin(time * 0.09 + at.w * 5.0) * 0.9, c = cos(w), s = sin(w);
  vec3 u = vec3(at.x, 0.0, at.y);
  vec3 A = u + vec3(a.x * c, a.y, a.x * s) * h, B = u + vec3(b.x * c, b.y, b.x * s) * h;
  vec4 P = M * vec4(A, 1.0), Q = M * vec4(B, 1.0);
  vec2 d = (Q.xy / Q.w - P.xy / P.w) * view;
  vec2 n = length(d) > 1e-3 ? normalize(vec2(-d.y, d.x)) : vec2(1.0, 0.0);
  vec4 R = k.y < 0.5 ? P : Q;
  R.xy += n * k.x * width * step(1e-4, h) / view * R.w;
  p = k.y < 0.5 ? A : B;
  gl_Position = R;
}`;
export const CRANE_F = `${HEAD}
in vec3 p;
uniform vec3 colour;
uniform float alpha;
out vec4 o;
${AIR}
void main() { o = vec4(mix(colour, paper, mist(p)), 1.0) * alpha; }`;

/** dots: building sites in clay, and trees in ink with the light on their upper left */
export const DOT_V = `${HEAD}
in vec3 a;
in vec2 r; // chance; size in world units (0: a size on screen)
uniform mat4 M;
uniform float show, size, scale;
out vec3 p;
out float on, big;
void main() {
  p = a;
  gl_Position = M * vec4(a, 1.0);
  on = clamp(show * 1.4 - r.x * 0.4, 0.0, 1.0);
  big = r.y > 0.0 ? r.y * scale / gl_Position.w : size * on;
  gl_PointSize = max(big, 1.0);
}`;
export const DOT_F = `${HEAD}
in vec3 p;
in float on, big;
uniform vec3 colour;
uniform float tree;
out vec4 o;
${AIR}
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q);
  if (tree > 0.5) {
    // a crown is not a ball: its edge is a few lobes, turned differently for each tree
    float w = atan(q.y, q.x), k = fract(p.x * 91.7 + p.z * 57.3) * 6.28;
    d *= 1.12 + 0.13 * sin(w * 3.0 + k) + 0.08 * sin(w * 7.0 - k * 2.0);
  }
  float a = (1.0 - smoothstep(0.5 - min(0.35, 1.0 / max(big, 1.0)), 0.5, d)) * on;
  vec3 c = colour;
  if (tree > 0.5) {
    float t = clamp(0.62 + dot(q, vec2(0.55, 0.75)), 0.0, 1.0);
    c = mix(paper, ink, mix(0.46 + 0.46 * t, 0.34 - 0.30 * t, night));
    a *= min(1.0, big / 1.6);
  }
  a *= 1.0 - mist(p);
  o = vec4(c * a, a);
}`;
