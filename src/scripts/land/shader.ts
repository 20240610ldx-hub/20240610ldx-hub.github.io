/**
 * The valley, sheet behind sheet, in three passes: the picture itself, small and soft, for the wash;
 * the same picture as ink, six points to a cell; and the page, which reads the ink and sets the signs.
 *
 * Every sheet stands at a depth z. The eye moves in by uDolly and sideways by uPan, and each sheet
 * answers by its own depth. Lengths are in screen heights, x from the middle, y from the bottom.
 */
export const VERT = `#version 300 es
void main() {
  vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0);
}`;

/** the colours of an hour, in the order scene() names them (stage.ts, HOURS) */
export const SCENE = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uAspect, uHor, uDolly, uTime, uNight, uInk, uWind, uDisc, uDrop, uCrown;
uniform vec2 uPan, uSun;
uniform vec3 uC[14];
uniform vec4 uBox[5];
uniform sampler2D uCliff, uTree, uHill, uSpit, uFlow;
out vec4 o;

#define TOP uC[0]
#define LOW uC[1]
#define GLOW uC[2]
#define DISC uC[3]
#define MIST uC[4]
#define FAR uC[5]
#define MID uC[6]
#define WATER uC[7]
#define HILLD uC[8]
#define HILLL uC[9]
#define TREED uC[10]
#define TREEL uC[11]
#define ROCKD uC[12]
#define ROCKL uC[13]

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return 0.52 * noise(p) + 0.27 * noise(p * 2.03 + 7.1) + 0.14 * noise(p * 4.1 + 3.7) + 0.07 * noise(p * 8.3 + 1.9); }

/** where a point of the screen lies on the sheet at depth z */
vec2 on(vec2 q, float z) { return uSun + (q + uPan / z - uSun) * (z - uDolly) / z; }

vec3 col; float tone, mat, ang, dep;
void lay(vec3 c, float t, float m, float a, float d, float cover) {
  col = mix(col, c, cover);
  if (cover > 0.5) { tone = t; mat = m; ang = a; dep = d; }
}

float ridge(float x, float i) {
  float side = (x - uSun.x - 0.05 * (i - 2.0)) / (0.5 * uAspect), v = smoothstep(0.02, 1.05, abs(side));
  float amp = mix(0.27, 0.125, i / 4.0) * (side < 0.0 ? 0.84 : 1.0);
  float f = fbm(vec2(x * (2.0 + i * 0.75) + i * 17.3, i * 3.1));
  return uHor + 0.062 - i * 0.012 + amp * v * (0.35 + 0.95 * f) + 0.05 * (f - 0.42);
}

/** a painted sheet: light on it, where it is, and which way the brush went */
void sheet(sampler2D tex, vec4 box, float z, int flow, bool flip, float m, float d, vec3 dark, vec3 light, float haze, vec2 q) {
  vec2 p = on(q, z);
  if (m == 3.0) p += uWind * vec2(0.004, 0.0015) * sin(uTime * 0.7 + p.x * 5.0 + p.y * 3.0) * smoothstep(0.35, 0.8, p.y);
  vec2 uv = (p - box.xy) / box.zw;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return;
  uv.y = 1.0 - uv.y;
  if (m == 3.0 && uv.y > uCrown) return;
  if (flip) uv.x = 1.0 - uv.x;
  float lod = log2(max(1.0, float(textureSize(tex, 0).y) * (z - uDolly) / z / (box.w * uSize.y)));
  vec4 t = textureLod(tex, uv, lod);
  // the wash is small and drawn large: a softer edge there, or it shows its steps
  float a = uInk > 0.5 ? smoothstep(0.35, 0.65, t.a) : smoothstep(0.12, 0.88, textureLod(tex, uv, lod + 0.7).a);
  if (a <= 0.0) return;
  vec4 b = textureLod(tex, uv, 5.2);
  float l = t.r / max(t.a, 0.2), lb = b.r / max(b.a, 0.2);
  vec2 s = q - uSun;
  float near = exp(-dot(s, s) * 2.2);
  vec3 c = mix(dark, light, smoothstep(0.05, 0.95, l));
  c = mix(c, GLOW, near * (0.10 + 0.30 * l) * (0.5 + 0.5 * uDisc));
  c = mix(c, MIST, haze * (1.0 - smoothstep(uHor - 0.18, uHor + 0.22, q.y)));
  float rim = clamp((t.a - b.a) * 1.6, 0.0, 1.0);
  float day = clamp((1.0 - l) * 0.34 + (lb - l) * 3.0 + rim * 0.12, 0.0, 0.95);
  float night = clamp((l - lb) * 2.2 + (l - 0.35) * 0.30 + rim * (0.20 + 0.7 * near), 0.0, 0.95) * (0.50 + 0.9 * near);
  float an = texture(uFlow, uv)[flow];
  // the crown and the trunk share a sheet
  float mm = m == 3.0 && (uv.y > 0.43 || uv.x > 0.82) ? 2.0 : m;
  float turn = floor(an * 3.999);
  if (flip && mod(turn, 2.0) > 0.5) turn = 4.0 - turn;
  lay(c, mix(day, night, uNight), mm, turn, d, a);
}

void scene(vec2 q) {
  float up = clamp((q.y - uHor) / (1.0 - uHor), 0.0, 1.0);
  vec2 s = q - uSun;
  float r = length(s), R = 0.092 * (1.0 + uDolly * 0.10);
  col = mix(LOW, TOP, smoothstep(0.0, 0.62, up));
  col = mix(col, GLOW, exp(-r * r * 11.0) * 0.85);
  tone = 0.0; mat = 0.0; ang = 0.0; dep = 15.0;
  // the light: a round hole in the last sheet, its upper lip in shadow
  float lip = smoothstep(R * 0.80, R, length(s + vec2(0.0, 0.010)));
  float sea = fbm(s * 26.0 + 4.0);
  lay(mix(DISC, GLOW * 0.93, lip * step(0.0, s.y + 0.02) * 0.6), mix(0.05 + 0.55 * lip * smoothstep(-0.02, 0.05, s.y), 0.10 + 0.42 * smoothstep(0.42, 0.62, sea), uNight), 7.0, 0.0, 14.0, smoothstep(R + 0.0015, R - 0.0015, r));

  for (int k = 0; k < 5; k++) {
    float i = float(k), z = 13.0 - i * 2.35;
    vec2 p = on(q, z);
    float h = ridge(p.x, i), in_ = h - p.y;
    if (in_ < -0.002) continue;
    float slope = (ridge(p.x + 0.012, i) - ridge(p.x - 0.012, i)) / 0.024;
    float drift = fbm(vec2(p.x * 2.2 - uTime * 0.012 * (1.0 + i * 0.3), p.y * 7.0 + i * 5.0));
    float keep = exp(-in_ * (11.0 - i * 1.3)) * (0.72 + 0.56 * drift);
    vec3 c = mix(FAR, MID, i / 4.0);
    c = mix(MIST, c, clamp(keep, 0.0, 1.0));
    c = mix(c, GLOW, exp(-r * r * 9.0) * 0.35);
    // the valley floor lies in mist, and the river comes out of it
    float floor_ = 1.0 - smoothstep(-0.005, 0.085 + 0.03 * drift, q.y - uHor);
    c = mix(c, mix(MIST, LOW, 0.4), floor_ * 0.92);
    keep *= 1.0 - floor_;
    float n = noise(vec2(p.x * 46.0, p.y * 30.0) + i * 9.0);
    float day = (0.75 * exp(-in_ * 80.0) * (1.0 - floor_) + 0.55 * keep * keep * (0.35 + 0.65 * n)) * (0.50 + 0.13 * i);
    float night = (0.75 * exp(-in_ * 90.0) * (1.0 - floor_) + 0.22 * keep * n) * (0.42 + 0.10 * i) * (0.6 + 1.1 * exp(-r * r * 5.0));
    lay(c, mix(day, night, uNight), 5.0, abs(slope) < 0.22 ? 0.0 : slope > 0.0 ? 1.0 : 3.0, 13.0 - i, smoothstep(-0.001, 0.0015, in_));
  }

  float dy = uHor - q.y;
  if (dy > 0.0) {
    float far = 0.16 / (dy + 0.035), wx = (q.x + uPan.x * 0.3 - uSun.x) * far;
    float flow = uTime * 0.05 - uDolly * 1.2;
    float w1 = noise(vec2(wx * 5.0 + 0.3 * sin(far * 2.0 + uTime * 0.3), far * 11.0 + flow * 6.0));
    float w2 = noise(vec2(wx * 9.0 - uTime * 0.13, far * 23.0 + flow * 11.0));
    float width = 0.045 + dy * 0.36, road = exp(-pow((q.x - uSun.x) / width, 2.0));
    vec3 c = mix(LOW, WATER, smoothstep(0.0, 0.30, dy));
    c = mix(c, mix(GLOW, DISC, 0.55), road * (0.40 + 0.35 * smoothstep(0.35, 0.8, w1)));
    c = mix(mix(MIST, LOW, 0.4), c, smoothstep(-0.005, 0.085, dy));
    float t = 0.34 * smoothstep(0.66, 0.86, w1) * smoothstep(0.02, 0.10, dy) + road * 0.62 * smoothstep(0.50, 0.80, w2) * smoothstep(0.0, 0.04, dy);
    lay(c, t, 6.0, 0.0, 8.0, 1.0);
  }

  sheet(uHill, uBox[2], 2.7, 2, false, 4.0, 6.0, HILLD, HILLL, 0.55, q);
  sheet(uSpit, uBox[3], 1.9, 3, false, 4.0, 4.0, HILLD * 0.82, HILLL * 0.95, 0.25, q);
  sheet(uTree, uBox[1], 1.22, 1, false, 3.0, 2.0, TREED, TREEL, 0.0, q);
  sheet(uSpit, uBox[4], 1.1, 3, true, 4.0, 1.0, HILLD * 0.6, mix(HILLD, HILLL, 0.7), 0.0, q);
  sheet(uCliff, uBox[0], 1.0, 0, false, 1.0, 1.0, ROCKD, ROCKL, 0.10, q);
}

void main() {
  vec2 q = vec2((gl_FragCoord.x / uSize.x - 0.5) * uAspect, gl_FragCoord.y / uSize.y + uDrop);
  scene(q);
  o = uInk > 0.5 ? vec4(tone, (mat * 4.0 + ang) / 255.0, dep / 255.0, 1.0) : vec4(col, 1.0);
}`;

export const PAGE = `#version 300 es
precision highp float;
precision highp usampler2D;
uniform sampler2D uWash, uInkMap, uAtlas;
uniform usampler2D uShapes, uFlats, uBlue, uThings;
uniform ivec2 uCell;      // device pixels
uniform ivec2 uGrid;      // columns, rows
uniform vec2 uSize;
uniform ivec2 uShift[16]; // how far each sheet has moved, in cells: its marks go with it
uniform vec3 uPal[16];
uniform vec4 uFocus;      // centre, half size (px, from the top)
uniform float uClear, uNight, uBorn, uTime;
uniform vec3 uPaper, uSky;
uniform float uTop; // the header's height, device pixels
out vec4 o;

float sign_(int g, ivec2 in_) { return texelFetch(uAtlas, ivec2(g % 16, g / 16) * uCell + in_, 0).r; }
void main() {
  ivec2 px = ivec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  ivec2 cell = min(px / uCell, uGrid - 1), in_ = px - cell * uCell;
  vec3 wash = texture(uWash, gl_FragCoord.xy / uSize).rgb;
  vec2 mid = (vec2(cell) + 0.5) * vec2(uCell);
  vec3 here = texture(uWash, vec2(mid.x, uSize.y - mid.y) / uSize).rgb;

  // the six parts of the cell; the map is upside down, as pictures drawn by the machine are
  float v[6]; float lo = 1.0, hi = 0.0, sum = 0.0;
  for (int k = 0; k < 6; k++) {
    ivec2 t = ivec2(cell.x * 2 + (k & 1), uGrid.y * 3 - 1 - (cell.y * 3 + (k >> 1)));
    v[k] = texelFetch(uInkMap, t, 0).r; lo = min(lo, v[k]); hi = max(hi, v[k]); sum += v[k];
  }
  vec4 info = texelFetch(uInkMap, ivec2(cell.x * 2 + 1, uGrid.y * 3 - 1 - (cell.y * 3 + 1)), 0);
  int kind = int(info.g * 255.0 + 0.5), dep = int(info.b * 255.0 + 0.5);
  float mean = sum / 6.0, ink = 0.0; int g = 0;
  ivec2 own = cell - uShift[dep];
  float rank = (float(texelFetch(uBlue, ivec2((own % 32 + 32) % 32), 0).r) + 0.5) / 256.0;
  if (hi - lo > 0.20) {
    int code = 0;
    for (int k = 5; k >= 0; k--) code = code * 4 + int(clamp(v[k] * mix(0.92, 1.3, uNight), 0.0, 1.0) * 3.0 + 0.5);
    g = int(texelFetch(uShapes, ivec2(code & 63, code >> 6), 0).r);
    ink = 0.62 + 0.38 * hi;
  } else if (mean > 0.03 && rank < mean * 2.7) {
    int level = int(clamp(mean * mix(5.2, 7.0, uNight) + rank * 1.2 - 0.6, 0.0, 5.0));
    int turn = int(uint(own.x * 7 + own.y * 13) & 3u);
    if (kind / 4 == 6) turn = int(uint(own.x * 7 + own.y * 13 + int(uTime * 1.5 + rank * 9.0)) & 3u);
    g = int(texelFetch(uFlats, ivec2(level * 4 + turn, kind), 0).r);
    ink = 0.42 + 0.58 * min(1.0, mean * 1.8);
  }
  // signs are the picture's own colour, deeper by day and brighter by night
  // (by day the wash is thinned with paper, so that the signs carry the drawing)
  vec3 deep = pow(here, vec3(1.25)) * 0.62, lit = clamp(here * 1.8 + 0.15, 0.0, 1.0);
  vec3 colour = mix(deep, lit, uNight);
  wash = mix(mix(wash, uPaper, 0.30), wash, uNight);

  uvec4 thing = texelFetch(uThings, cell, 0);
  vec3 ground = wash;
  bool made = thing.r > 0u && int(thing.b) <= dep;
  if (made) {
    g = int(thing.r) - 1;
    ink = float(thing.a) / 255.0;
    colour = uPal[thing.g & 15u];
    if ((thing.g >> 4u) != 15u) ground = mix(ground, uPal[thing.g >> 4u], 0.94);
  }
  // cloud at the top, for the header to lie on
  float cloud = 1.0 - smoothstep(0.35, 1.0, (float(px.y) + 26.0 * sin(float(px.x) / uSize.x * 9.0 + 1.0) * uTop / 90.0) / (uTop * 1.55));
  ground = mix(ground, uSky, cloud * 0.93);
  ink *= 1.0 - cloud;
  // where something is being read, the signs step back
  vec2 f = (vec2(px) - uFocus.xy) / uFocus.zw;
  float calm = uClear * (1.0 - smoothstep(0.55, 1.0, length(f)));
  ground = mix(ground, uPaper, made ? min(1.0, calm * 1.6) * 0.97 : calm * 0.88);
  ink *= 1.0 - calm;
  // at first the signs arrive from the light outwards
  ink *= smoothstep(0.0, 0.12, uBorn - rank * 0.35 - 0.65 * distance(mid / uSize, vec2(0.62, 0.6)));
  o = vec4(mix(ground, colour, sign_(g, in_) * ink), 1.0);
}`;
