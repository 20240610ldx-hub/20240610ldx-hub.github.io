/** The shaders of the heat field (scripts/heatfield.ts). */
import META from "../data/heat.json";

const { sx: SX, sz: SZ, nx: NX, nz: NZ, cell: CELL } = META;
/** where the light comes from: half past ten on a summer morning, from the south-east */
const L = Math.hypot(0.66, 0.62, 0.34);
export const SUN: [number, number, number] = [0.66 / L, 0.62 / L, 0.34 / L];

const f = (x: number) => x.toFixed(4);
const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
`;
/** the scan: a line that crosses the ground from the west and leaves it measured behind itself */
const SCAN = `
uniform float scan;
float swept(vec2 p) {
  float at = scan * ${f(SX + 5)} - 1.6, x = p.x + (p.y - ${f(SZ / 2)}) * 0.16;
  return smoothstep(0.0, 1.0, (at - x) / 1.1);
}
float front(vec2 p) {
  float at = scan * ${f(SX + 5)} - 1.6, x = p.x + (p.y - ${f(SZ / 2)}) * 0.16;
  return exp(-pow((at - x) / 0.07, 2.0)) * step(0.001, scan) * step(scan, 0.999);
}
`;
/** the state of every cell, written each frame: height, degrees against farmland, farm's mark, and the
    height below which something may stand between it and the sun */
const CELLS = `
uniform sampler2D cells;
vec4 cellAt(vec2 p) {
  ivec2 i = ivec2(floor(p / ${f(CELL)}));
  if (i.x < 0 || i.y < 0 || i.x >= ${NX} || i.y >= ${NZ}) return vec4(0.0);
  return texelFetch(cells, i, 0);
}
`;
/** what stands on the ground, by whose it is: 0 the land's own, 1-11 the farms, 12-22 the same farms at
    their new places, 23 the farms that take the fields, 24 the houses round the farm under study,
    25 its crop while it is still a field */
export const OWNERS = 26;
const STAND = `
uniform float show[${OWNERS}];
uniform vec2 centre;
// how far a thing is up: on the drawn ground until the scan has passed, on the measured one by its owner
vec2 stands(vec2 p, int who, float chance) {
  float g = swept(p), wait = who == 24 ? clamp(distance(p, centre) / 1.7, 0.0, 1.0) : chance;
  float on = clamp(show[who] * 1.7 - wait * 0.7, 0.0, 1.0);
  on = on * on * (3.0 - 2.0 * on);
  return vec2(who < 12 ? 1.0 - g : 0.0, on * g);
}
`;
const COLOUR = `
uniform vec3 paper, eye;
uniform float night;
// cool water, farmland, warm stone, brick
vec3 heat(float t) {
  vec3 c = vec3(0.16, 0.36, 0.45);
  c = mix(c, vec3(0.42, 0.63, 0.64), smoothstep(-5.0, -2.2, t));
  c = mix(c, vec3(0.75, 0.83, 0.71), smoothstep(-2.2, 0.0, t));
  c = mix(c, vec3(0.95, 0.89, 0.74), smoothstep(0.0, 1.9, t));
  c = mix(c, vec3(0.94, 0.70, 0.47), smoothstep(1.9, 3.9, t));
  c = mix(c, vec3(0.85, 0.42, 0.28), smoothstep(3.9, 5.7, t));
  return mix(c, vec3(0.60, 0.17, 0.13), smoothstep(5.7, 8.0, t));
}
// the plate has no edge: it thins into the paper all round, and with distance
float fade(vec3 p) {
  vec2 q = p.xz / vec2(${f(SX)}, ${f(SZ)});
  vec2 e = smoothstep(vec2(0.0), vec2(0.13, 0.16), q) * smoothstep(vec2(0.0), vec2(0.13, 0.10), 1.0 - q);
  float d = distance(p, eye);
  return e.x * e.y * exp(-pow(max(0.0, d - 7.5) / 11.0, 1.6));
}
`;
const SHADOW = `
uniform mat4 S;
uniform highp sampler2DShadow sun;
float lit(vec3 p) {
  vec3 q = (S * vec4(p, 1.0)).xyz * 0.5 + 0.5;
  if (any(lessThan(q.xy, vec2(0.0))) || any(greaterThan(q.xy, vec2(1.0)))) return 1.0;
  // four taps, each already the mean of four
  float s = 0.0;
  for (int i = 0; i < 4; i++) s += texture(sun, vec3(q.xy + vec2(i & 1, i >> 1) * 0.0008 - 0.0004, q.z - 0.0012));
  return s * 0.25;
}
`;

/** the ground: one tile to a cell. Unmeasured they make up one drawn plate; measured, they part
    and stand as high as they are hot */
export const TILE_V = `${HEAD}
in vec3 v, nor;
uniform mat4 M;
${CELLS}${SCAN}
out vec3 p, n;
out vec2 l;
flat out vec4 st;
flat out float g;
void main() {
  // the near rows first, so that what they hide need not be coloured
  ivec2 i = ivec2(gl_InstanceID % ${NX}, ${NZ - 1} - gl_InstanceID / ${NX});
  vec2 c = (vec2(i) + 0.5) * ${f(CELL)};
  st = texelFetch(cells, i, 0);
  g = swept(c);
  // parted at the top, closed at the foot, so that nothing shows through between them
  float half_ = ${f(CELL / 2)} * (1.0 - 0.055 * g * step(0.5, v.y));
  l = v.xz;
  p = vec3(c.x + v.x * half_, v.y > 0.5 ? st.x : -0.12, c.y + v.z * half_);
  n = nor;
  gl_Position = M * vec4(p, 1.0);
}`;
export const TILE_F = `${HEAD}
in vec3 p, n;
in vec2 l;
flat in vec4 st;
flat in float g;
uniform sampler2D land, ao;
uniform float ring, ringOn, steps, hush, models;
uniform vec2 centre;
uniform vec3 leaf, straw;
out vec4 o;
${CELLS}${SCAN}${COLOUR}${SHADOW}
// is the sun behind a taller tile? walk toward it from cell to cell, meeting each at its edge
float open(vec3 q, float roof) {
  if (q.y > roof) return 1.0;
  const vec2 D = vec2(${f(SUN[0] / Math.hypot(SUN[0], SUN[2]))}, ${f(SUN[2] / Math.hypot(SUN[0], SUN[2]))});
  vec2 at = q.xz / ${f(CELL)}, inv = 1.0 / D, next = (1.0 - fract(at)) * inv;
  ivec2 i = ivec2(floor(at));
  float s = 1.0;
  for (float k = 0.0; k < steps; k++) {
    float t;
    if (next.x < next.y) { t = next.x; next.x += inv.x; i.x++; }
    else { t = next.y; next.y += inv.y; i.y++; }
    float ray = q.y + t * ${f((CELL * SUN[1]) / Math.hypot(SUN[0], SUN[2]))};
    if (i.x >= ${NX} || i.y >= ${NZ} || ray > roof) break;
    float over = texelFetch(cells, i, 0).x - ray;
    s = min(s, 1.0 - smoothstep(0.0, 0.004 + t * 0.004, over));
  }
  return s;
}
// darker without going grey: the colour deepens on itself
vec3 deep(vec3 c, float s) { return mix(c * c * vec3(0.66, 0.60, 0.68), c, s); }
void main() {
  bool top = n.y > 0.5;
  float a = fade(p) * mix(1.0, top ? 1.0 : 0.0, 1.0 - g);
  if (a < 0.002) {
    o = vec4(paper, 1.0);
    return;
  }
  vec2 q = p.xz / vec2(${f(SX)}, ${f(SZ)}), qx = dFdx(q), qy = dFdy(q);
  // drawn: the land from above, under the town's shadows
  vec3 drawn = vec3(1.0);
  if (g < 0.999) {
    drawn = textureGrad(land, q, qx, qy).rgb;
    drawn *= mix(vec3(0.66, 0.68, 0.76), vec3(1.0), lit(p + vec3(0.0, 0.003, 0.0))) * (1.0 - textureGrad(ao, q, qx, qy).r * 0.36 * (1.0 - g));
    drawn = mix(drawn, drawn * vec3(0.30, 0.33, 0.38), night);
  }
  // measured: one colour to a tile
  vec3 c = heat(st.y);
  if (g < 0.001) c = drawn;
  else if (top) {
    float s = open(p + vec3(0.0, 0.002, 0.0), st.w);
    if (models > 0.0) s = min(s, lit(p + vec3(0.0, 0.003, 0.0)));
    vec3 k = mix(deep(c, 0.46) * vec3(0.96, 0.97, 1.06), c * 1.02, s);
    // a taller neighbour shades the edge it stands on
    vec2 a = (1.0 - abs(l)) * 0.5;
    vec2 e = sign(l) * ${f(CELL)};
    float hx = cellAt(p.xz * vec2(0.0, 1.0) + vec2(p.x + e.x, 0.0)).x - p.y, hz = cellAt(vec2(p.x, p.z + e.y)).x - p.y;
    k *= 1.0 - 0.30 * clamp(hx * 9.0, 0.0, 1.0) * exp(-a.x * 5.0) - 0.30 * clamp(hz * 9.0, 0.0, 1.0) * exp(-a.y * 5.0);
    // the lit rim
    float px = fwidth(l.x) + fwidth(l.y), rim = min(a.x, a.y) * 2.0;
    k = mix(k, k * 1.10 + 0.02, (1.0 - smoothstep(0.03, 0.03 + px, rim)) * 0.8 * smoothstep(0.5, 0.1, px));
    // a farm's tiles are planted: grass under a farm, straw under a field
    if (abs(st.z) > 0.01) {
      float m = max(abs(l.x), abs(l.y)), w = fwidth(m), r = 0.86 * sqrt(clamp(abs(st.z), 0.0, 1.0));
      k = mix(k, (st.z > 0.0 ? leaf : straw) * mix(0.62, 1.0, s), (1.0 - smoothstep(r - w, r + w, m)) * (st.z > 0.0 ? 0.62 : 0.5));
    }
    // rings, one tile wide, going out from the farm under study
    float d = distance(p.xz, centre);
    float w = 1.0 - smoothstep(0.030, 0.075, abs(d - ring)), w2 = 1.0 - smoothstep(0.020, 0.060, abs(d - ring * 0.62));
    k = mix(k, vec3(1.0), (w * 0.60 + w2 * 0.30) * ringOn);
    c = k;
  } else {
    float face = max(dot(n, vec3(${SUN.map(f).join(", ")})), 0.0);
    vec4 below = cellAt(p.xz + n.xz * ${f(CELL * 0.6)});
    float s = 0.16 + (face > 0.0 ? 0.98 * face * open(p + n * 0.004, below.w) : 0.0);
    s *= 1.0 - 0.45 * exp(-max(0.0, p.y - below.x) / 0.06);
    c = deep(c, clamp(s, 0.0, 1.0));
  }
  c = mix(c, c * 0.80, night);
  // while the residents are on it the ground steps back
  c = mix(c, mix(c, paper, 0.62), hush);
  c = mix(drawn, c, g);
  c = mix(c, vec3(1.0, 0.98, 0.92), front(p.xz) * 0.85);
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  o = vec4(mix(paper, c, a) + grain / 255.0 * step(0.002, a), 1.0);
}`;

/** the town and the farms' sheds: paper models that fold down as the scan passes. On the measured
    ground some stand again, each on its own tile */
export const TOWN_V = `${HEAD}
in vec3 v, nor;
in vec4 at; // x, z, half width, half depth
in vec4 up; // height, angle, kind + 10 x owner, chance
uniform mat4 M;
${CELLS}${SCAN}${STAND}
out vec3 p, n, l;
out vec4 dims;
out float kind;
flat out float warm, seen;
void main() {
  int who = int(up.z / 10.0);
  vec2 s2 = stands(at.xy, who, up.w);
  float g = max(s2.x * s2.x * (3.0 - 2.0 * s2.x), s2.y);
  float foot = cellAt(at.xy).x * step(0.0001, s2.y);
  float c = cos(up.y), s = sin(up.y);
  vec2 q = v.xz * at.zw;
  l = vec3(q.x, v.y * up.x, q.y);
  p = vec3(at.x + q.x * c - q.y * s, foot + v.y * up.x * g - (foot > 0.0 ? 0.02 * (1.0 - v.y) : 0.003), at.y + q.x * s + q.y * c);
  n = vec3(nor.x * c - nor.z * s, nor.y, nor.x * s + nor.z * c);
  dims = vec4(at.zw, up.x * g, up.w);
  kind = mod(up.z, 10.0);
  seen = step(0.0001, s2.y);
  warm = who == 24 ? cellAt(at.xy).y : -99.0;
  gl_Position = M * vec4(p, 1.0);
}`;
export const TOWN_F = `${HEAD}
in vec3 p, n, l;
in vec4 dims;
in float kind;
flat in float warm, seen;
uniform float hush;
out vec4 o;
${COLOUR}${SHADOW}
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
void main() {
  if (dims.z < 0.0015) discard;
  vec3 N = normalize(n);
  float face = max(dot(N, vec3(${SUN.map(f).join(", ")})), 0.0), sh = lit(p + N * 0.004);
  bool roof = N.y > 0.5;
  // plaster and stone; village roofs of tile; the farms' tunnels of film
  vec3 wall = mix(vec3(0.995, 0.98, 0.945), vec3(0.955, 0.925, 0.875), dims.w);
  // a few in kraft board and in clay
  float h = fract(dims.w * 97.0);
  wall = mix(wall, vec3(0.90, 0.80, 0.67), step(0.86, h));
  wall = mix(wall, vec3(0.86, 0.60, 0.48), step(0.965, h));
  vec3 c = kind > 1.5 ? vec3(0.93, 0.96, 0.95) : kind > 0.5 && roof ? mix(vec3(0.80, 0.52, 0.40), vec3(0.62, 0.60, 0.57), step(0.45, dims.w)) : wall;
  // a strip of standing crop
  if (kind > 3.5) c = mix(vec3(0.80, 0.75, 0.48), vec3(0.58, 0.67, 0.38), dims.w);
  float s = roof ? mix(0.78, 1.02, sh * clamp(0.40 + face, 0.0, 1.0)) : mix(0.72, 1.0, clamp(face * sh * 1.5, 0.0, 1.0));
  if (!roof) s *= 1.0 - 0.20 * exp(-max(l.y, 0.0) / 0.022);
  float px = length(fwidth(l.xz)) + 1e-5, win = 0.0;
  if (roof) {
    vec2 e = dims.xy - abs(l.xz);
    s *= 1.0 - (1.0 - smoothstep(0.5, 1.4, abs(min(e.x, e.y) - 0.0052) / px)) * 0.10 * smoothstep(0.0024, 0.0010, px) * step(kind, 0.5);
  } else if (kind < 0.5) {
    float a = l.y * 72.0, w = fwidth(a), x = abs(abs(l.x) - dims.x) < 1e-4 ? l.z : l.x, b = x * 78.0, bw = fwidth(b), piers = step(0.45, dims.w);
    float row = smoothstep(0.18, 0.30, fract(a)) * smoothstep(0.86, 0.74, fract(a));
    float col = mix(1.0, smoothstep(0.16, 0.30, fract(b)) * smoothstep(0.88, 0.74, fract(b)), piers);
    win = row * col * (1.0 - smoothstep(0.22, 0.55, w)) * (1.0 - smoothstep(0.22, 0.6, bw * piers));
    s *= 1.0 - win * 0.17;
    win *= step(0.72, hash(vec2(floor(a), floor(b)) + floor(p.xz * 9.0)));
  }
  if (kind > 1.5 && kind < 3.5) s *= 0.95 + 0.05 * step(0.5, fract(l.x * 34.0));
  c *= mix(vec3(1.0, 0.975, 0.965), vec3(1.0), clamp(s * 2.2 - 1.2, 0.0, 1.0)) * s;
  // a house on a hot tile takes some of its colour from below
  if (warm > -90.0) c = mix(c, c * mix(vec3(1.0), heat(warm) * 1.25, 0.55), exp(-max(l.y, 0.0) / 0.030) * (roof ? 0.25 : 0.8));
  // at night the drawn town goes dark; on the measured ground the things keep its light
  vec3 k = c * mix(vec3(0.27, 0.29, 0.34), kind > 1.5 ? vec3(0.76) : vec3(0.56, 0.54, 0.53), seen);
  c = mix(c, mix(k, vec3(0.98, 0.76, 0.44), win * 0.8), night);
  c = mix(c, paper, 0.55 * hush);
  o = vec4(mix(paper, c, fade(p)), 1.0);
}`;
export const SUN_F = `${HEAD}
in vec4 dims;
void main() { if (dims.z < 0.0015) discard; }`;

/** trees: lumpy balls with a sunny side, on the drawn ground and on the farms' tiles */
export const TREE_V = `${HEAD}
in vec3 v, nor;
in vec4 a; // x, z, size, chance
in float who;
uniform mat4 M;
${CELLS}${SCAN}${STAND}
out vec3 p, n;
flat out float k, fruit, seen;
void main() {
  int w = int(who + 0.5);
  vec2 s = stands(a.xy, w, a.w);
  float r = a.z * max(s.x, s.y * 1.25);
  vec3 q = v * (0.97 + 0.17 * sin(v.x * 5.0 + a.w * 40.0) * sin(v.y * 4.0 - a.w * 70.0) + 0.11 * sin(v.z * 6.0 + a.w * 90.0));
  r *= 0.84 + 0.34 * fract(a.w * 61.0);
  p = vec3(a.x, cellAt(a.xy).x * step(0.0001, s.y) + r * 0.95, a.y) + q * r * vec3(1.0, 1.08, 1.0);
  n = v;
  k = a.w;
  seen = step(0.0001, s.y);
  fruit = who == 1.0 ? s.y : 0.0;
  gl_Position = M * vec4(p, 1.0);
}`;
export const TREE_F = `${HEAD}
in vec3 p, n;
flat in float k, fruit, seen;
uniform float hush;
out vec4 o;
${COLOUR}${SHADOW}
float hash(vec3 q) { return fract(sin(dot(q, vec3(41.3, 289.1, 97.7))) * 43758.5453); }
void main() {
  vec3 N = normalize(n);
  float d = dot(N, vec3(${SUN.map(f).join(", ")})), t = clamp(0.5 + 0.5 * d, 0.0, 1.0) * mix(0.58, 1.0, lit(p + N * 0.004));
  vec3 c = mix(vec3(0.26, 0.39, 0.27), vec3(0.62, 0.74, 0.47), smoothstep(0.20, 1.0, t));
  c = mix(c, c * vec3(1.08, 1.01, 0.84), step(0.72, k));
  c = mix(c, c * vec3(0.84, 0.94, 0.98), step(k, 0.25));
  // an orchard's trees bear
  c = mix(c, vec3(0.80, 0.27, 0.17) * mix(0.65, 1.05, t), step(0.94, hash(floor(N * 3.6) + k)) * fruit);
  c = mix(c, c * mix(vec3(0.34, 0.38, 0.40), vec3(0.80), seen), night);
  c = mix(c, paper, 0.55 * hush);
  o = vec4(mix(paper, c, fade(p)), 1.0);
}`;
export const BARE_F = `${HEAD}
void main() {}`;

/** the residents: dots that face the reader */
export const DOT_V = `${HEAD}
in vec4 a; // x, z, -, chance
in float mark;
uniform mat4 M;
uniform float people, dpr;
${CELLS}
out vec3 p;
out float big, on, blue;
void main() {
  blue = mark;
  on = clamp(people * 1.5 - a.w * 0.5, 0.0, 1.0);
  p = vec3(a.x, cellAt(a.xy).x + 0.012 + 0.10 * (1.0 - on), a.y);
  gl_Position = M * vec4(p, 1.0);
  gl_Position.z -= 0.00025 * gl_Position.w; // over the tile it stands on, not cut by it
  big = (mark > 0.5 ? 13.0 : 5.4) * dpr;
  gl_PointSize = max(big, 1.0);
}`;
export const DOT_F = `${HEAD}
in vec3 p;
in float big, on, blue;
uniform vec3 ink, sky;
out vec4 o;
${COLOUR}
void main() {
  float d = length(gl_PointCoord - 0.5);
  vec3 c = blue > 0.5 ? mix(sky, vec3(1.0), smoothstep(0.32, 0.36, d)) : ink;
  float a = (1.0 - smoothstep(0.5 - min(0.35, 1.0 / max(big, 1.0)), 0.5, d)) * min(1.0, on * 1.5) * min(1.0, big / 1.5);
  if (blue < 0.5) a *= 0.80;
  a *= fade(p);
  o = vec4(c * a, a);
}`;

/** the way a farm travels to its new place */
export const ARC_V = `${HEAD}
in vec3 a, b;
in vec3 k; // side, part of the way, which end
uniform mat4 M;
uniform vec2 view;
uniform float width;
out float d;
out vec3 p;
void main() {
  vec4 A = M * vec4(a, 1.0), B = M * vec4(b, 1.0);
  vec2 s = (B.xy / B.w - A.xy / A.w) * view;
  vec2 n = length(s) > 1e-3 ? normalize(vec2(-s.y, s.x)) : vec2(0.0, 1.0);
  vec4 P = k.z < 0.5 ? A : B;
  P.xy += n * k.x * width / view * P.w;
  d = k.y;
  p = k.z < 0.5 ? a : b;
  gl_Position = P;
}`;
export const ARC_F = `${HEAD}
in float d;
in vec3 p;
uniform vec3 leaf;
uniform float reach, alpha;
out vec4 o;
${COLOUR}
void main() {
  if (d > reach || fract(d * 22.0) > 0.62) discard;
  o = vec4(leaf, 1.0) * alpha * fade(p);
}`;

/** the scan itself: a sheet of light standing on its line */
export const BEAM_V = `${HEAD}
uniform mat4 M;
uniform float scan;
out vec2 q;
out vec3 p;
void main() {
  q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1));
  float z = mix(-0.2, ${f(SZ + 0.2)}, q.x), x = scan * ${f(SX + 5)} - 1.6 - (z - ${f(SZ / 2)}) * 0.16;
  p = vec3(x, q.y * 2.6, z);
  gl_Position = M * vec4(p, 1.0);
}`;
export const BEAM_F = `${HEAD}
in vec2 q;
in vec3 p;
uniform vec3 sky;
uniform float scan;
out vec4 o;
${COLOUR}
void main() {
  float up = 1.0 - q.y, rays = 0.75 + 0.25 * sin(p.z * 61.0) * sin(p.z * 23.0 + 1.0);
  float a = (0.34 * pow(up, 2.4) * rays + 0.5 * smoothstep(0.985, 1.0, up)) * fade(vec3(p.x, 0.0, p.z));
  a *= smoothstep(0.0, 0.08, scan) * smoothstep(1.0, 0.92, scan);
  o = vec4(mix(sky, vec3(1.0), 0.35) * a, a);
}`;
