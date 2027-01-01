/**
 * The opening of the examinations study (views/ExaminationView.astro): the examination hall of Nanjing drawn as
 * 20,644 cells, one instance each, with a lamp in every one. The lamps go out list by list, and the same places
 * turn into the desks of a hall today. All of it is geometry made here: nothing is fetched but this code.
 */
export const CELLS = 20644;
/** who is still lit after each of the three examinations */
export const PASSED = [CELLS, 300, 15, 3] as const;

const PER_LANE = 43, BLOCKS = 6, LANES = 80, PITCH_X = 0.95, PITCH_Z = 3.2, BLOCK_GAP = 3.2, AXIS = 9;
const BLOCK_W = PER_LANE * PITCH_X;
const HALL_W = BLOCKS * BLOCK_W + (BLOCKS - 2) * BLOCK_GAP + AXIS, HALL_D = LANES * PITCH_Z;
const blockX = (b: number) => -HALL_W / 2 + b * (BLOCK_W + BLOCK_GAP) + (b >= BLOCKS / 2 ? AXIS - BLOCK_GAP : 0);
const laneZ = (l: number) => -HALL_D / 2 + (l + 0.5) * PITCH_Z;

type V3 = [number, number, number];
export interface Pose {
  eye: V3;
  at: V3;
  fov: number;
}
/** a tall screen sees as much across as a wide one by opening the lens */
export const lens = (fov: number, aspect: number) => (aspect < 1 ? (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.pow(1 / aspect, 0.62)) * 180) / Math.PI : fov);
export interface Look {
  pose: Pose;
  /** 0 all lit, 1 licentiates, 2 provincial graduates, 3 metropolitan graduates */
  level: number;
  /** 0 every lamp warm, 1 the last three take the colour of their family */
  kind: number;
  /** 0 the hall of cells, 1 the desks of today */
  morph: number;
  /** share of today's desks that are lit */
  share: number;
  /** 0 night, 1 dusk (the light theme) */
  day: number;
  /** how bright the moon is: low where words stand over it */
  moon: number;
  /** where the middle of the view falls on the screen, in clip units */
  shift: [number, number];
  time: number;
}

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** where each cell stands, the desk it becomes, the last list it passes and the family of the three who pass all */
export function places() {
  const hut = new Float32Array(CELLS * 2);
  for (let i = 0; i < CELLS; i++) {
    const main = BLOCKS * PER_LANE * LANES;
    let x: number, z: number;
    if (i < main) {
      const l = Math.floor(i / (BLOCKS * PER_LANE)), j = i % (BLOCKS * PER_LANE), b = Math.floor(j / PER_LANE);
      x = blockX(b) + ((j % PER_LANE) + 0.5) * PITCH_X;
      z = laneZ(l);
    } else {
      x = blockX(BLOCKS - 1) + BLOCK_W + (i - main + 0.5) * PITCH_X;
      z = laneZ(LANES - 1);
    }
    hut[i * 2] = x;
    hut[i * 2 + 1] = z;
  }
  // desks in rows of 172 with three aisles; cells are matched to them row by row so that nothing crosses the hall
  const COLS = 172, order = Array.from({ length: CELLS }, (_, i) => i).sort((a, b) => hut[a * 2 + 1] - hut[b * 2 + 1] || hut[a * 2] - hut[b * 2]);
  const desk = new Float32Array(CELLS * 2), rows = Math.ceil(CELLS / COLS);
  for (let r = 0; r < rows; r++) {
    const row = order.slice(r * COLS, (r + 1) * COLS).sort((a, b) => hut[a * 2] - hut[b * 2]);
    row.forEach((i, c) => {
      desk[i * 2] = (c - (COLS - 1) / 2) * 1.45 + (Math.floor(c / 43) - 1.5) * 2.6;
      desk[i * 2 + 1] = (r - (rows - 1) / 2) * 1.9;
    });
  }
  const R = rng(1873);
  const stage = new Uint8Array(CELLS), kind = new Uint8Array(CELLS);
  const at = (l: number, b: number, c: number) => l * BLOCKS * PER_LANE + b * PER_LANE + c;
  // the three stand near each other, left of the central way, towards the south gate
  const three = [at(58, 2, 17), at(57, 2, 29), at(59, 2, 34)];
  three.forEach((i) => (stage[i] = 3));
  kind[three[0]] = 1; // one of the three from a family without rank, after Ho's 37.6%
  const pick = (from: number, to: number, n: number, pool?: number[]) => {
    const out: number[] = [];
    while (out.length < n) {
      const i = pool ? pool[Math.floor(R() * pool.length)] : Math.floor(R() * CELLS);
      if (stage[i] === from) {
        stage[i] = to;
        out.push(i);
      }
    }
    return out;
  };
  const licentiates = pick(0, 1, PASSED[1] - PASSED[3]);
  pick(1, 2, PASSED[2] - PASSED[3], licentiates);
  const rnd = new Float32Array(CELLS), lot = new Float32Array(CELLS);
  const shuffled = Array.from({ length: CELLS }, (_, i) => i);
  for (let i = CELLS - 1; i > 0; i--) {
    const j = Math.floor(R() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  shuffled.forEach((i, k) => (lot[i] = (k + 0.5) / CELLS));
  for (let i = 0; i < CELLS; i++) rnd[i] = R();
  const centre: V3 = [0, 1, 0];
  three.forEach((i) => ((centre[0] += hut[i * 2] / 3), (centre[2] += hut[i * 2 + 1] / 3)));
  return { hut, desk, stage, kind, rnd, lot, three, centre };
}
export type Places = ReturnType<typeof places>;

/** the same rule as the shader's: whether a cell's lamp is still burning at a level */
export const burning = (stage: number, rnd: number, level: number) => level < stage + rnd * 0.75 + 0.1;

// ───────── matrices ─────────
const norm = (v: V3): V3 => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function lookAt(out: Float32Array, eye: V3, at: V3) {
  const z = norm([eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
  out.set([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
function perspective(out: Float32Array, fov: number, aspect: number, shift: [number, number]) {
  const f = 1 / Math.tan((fov * Math.PI) / 360), near = 0.6, far = 900;
  out.set([f / aspect, 0, 0, 0, 0, f, 0, 0, -shift[0], -shift[1], (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
}

// ───────── shaders ─────────
const HEAD = `#version 300 es
precision highp float;
`;
const FOG = `
uniform float uDay, uThin, uDim;
uniform vec3 uEye;
vec3 skyLow() { return mix(vec3(0.105, 0.125, 0.205), vec3(0.90, 0.62, 0.50), uDay); }
vec3 skyHigh() { return mix(vec3(0.022, 0.030, 0.072), vec3(0.13, 0.24, 0.52), uDay); }
vec3 moon() { return mix(vec3(0.50, 0.59, 0.82), vec3(1.02, 0.68, 0.52), uDay); }
vec3 ambient() { return mix(vec3(0.18, 0.20, 0.31), vec3(0.35, 0.43, 0.66), uDay) * (1.0 - 0.14 * uDim * uDay); }
vec3 haze() { return mix(vec3(0.078, 0.096, 0.170), vec3(0.37, 0.35, 0.50), uDay); }
vec3 farLand() { return mix(skyLow(), haze(), 0.78); }
vec3 fogged(vec3 c, vec3 p) {
  float d = length(p - uEye);
  float f = 1.0 - exp(-max(0.0, d - 80.0) * 0.0024 * uThin);
  c = mix(c, haze(), f);
  return mix(c, farLand(), smoothstep(300.0, 660.0, d)); // the far ground joins the nearest ridge, with no edge
}
`;
const LAMP = `
uniform float uLevel, uKind, uMorph, uShare;
vec3 lampColour(float kind, float stage) {
  vec3 warm = vec3(1.0, 0.70, 0.33);
  if (stage < 2.5) return warm;
  return mix(warm, kind > 0.5 ? vec3(0.50, 0.80, 1.0) : vec3(1.0, 0.42, 0.24), uKind);
}
float lampLevel(vec4 info, float lot) {
  float hall = 1.0 - smoothstep(info.x + info.z * 0.75, info.x + info.z * 0.75 + 0.2, uLevel);
  float today = 1.0 - smoothstep(uShare - 0.012, uShare + 0.012, lot);
  return mix(hall, today, smoothstep(0.35, 0.65, uMorph));
}
`;

const SKY_VS = `${HEAD}
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0;
  vUv = p;
  gl_Position = vec4(p, 1.0, 1.0); // at the far end of depth: drawn last, only where nothing stands
}`;
const SKY_FS = `${HEAD}${FOG}
uniform mat3 uCam;
uniform vec4 uLens;
uniform float uTime, uMoon;
in vec2 vUv;
out vec4 o;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wave(float x) {
  float i = floor(x), f = fract(x);
  return mix(hash(vec2(i, 7.0)), hash(vec2(i + 1.0, 7.0)), f * f * (3.0 - 2.0 * f));
}
float crest(float x) { return wave(x) * 0.6 + wave(x * 2.7 + 11.0) * 0.28 + wave(x * 7.1 + 3.0) * 0.12; }
void main() {
  vec3 d = normalize(uCam * vec3((vUv - uLens.zw) / uLens.xy, -1.0));
  float el = d.y / max(0.05, length(d.xz)), az = atan(d.x, -d.z);
  vec3 c = mix(skyLow(), skyHigh(), smoothstep(-0.01, 0.34, el));
  vec2 m = vec2(az + 0.17, el - 0.066);
  float r = length(m);
  // the mid-autumn moon: the last session fell on the fifteenth of the eighth month. Golden as it rises at dusk, pale at night
  c += mix(vec3(0.42, 0.50, 0.70), vec3(0.62, 0.38, 0.18), uDay) * exp(-r * 13.0) * 0.2 * uMoon;
  c = mix(c, mix(vec3(0.66, 0.73, 0.94), vec3(1.0, 0.86, 0.58), uDay), smoothstep(0.022, 0.019, r) * uMoon * 0.96);
  vec2 sky = vec2(az, el) * 130.0, g = floor(sky);
  vec2 off = fract(sky) - 0.2 - 0.6 * vec2(hash(g + 3.0), hash(g + 7.0));
  float star = step(0.988, hash(g)) * step(0.035, el) * (0.4 + 0.6 * hash(g.yx)) * (1.0 - smoothstep(0.04, 0.2, length(off)));
  c += vec3(0.8, 0.84, 1.0) * star * 1.3 * (1.0 - uDay) * (0.75 + 0.25 * sin(uTime * 1.7 + hash(g) * 40.0));
  // two ridges: the far one with the hump of Purple Mountain to the north-east, the near one low and dark
  float far = 0.012 + 0.034 * crest(az * 3.2) + 0.046 * exp(-(az - 0.62) * (az - 0.62) / 0.05);
  c = mix(c, mix(skyLow(), haze(), 0.5), smoothstep(0.0015, -0.0015, el - far));
  float near = 0.004 + 0.022 * crest(az * 7.0 + 20.0);
  c = mix(c, farLand(), smoothstep(0.0012, -0.0012, el - near));
  o = vec4(c, 1.0);
}`;

const GROUND_VS = `${HEAD}
uniform mat4 uView, uProj;
out vec3 vP;
void main() {
  vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vP = vec3(p.x * 620.0, -0.02, p.y * 620.0);
  gl_Position = uProj * uView * vec4(vP, 1.0);
}`;
const GROUND_FS = `${HEAD}${FOG}
uniform float uMorph;
in vec3 vP;
out vec4 o;
const float W = ${HALL_W.toFixed(3)}, D = ${HALL_D.toFixed(3)};
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  float inside = step(abs(vP.x), W * 0.5 + 7.0) * step(abs(vP.z), D * 0.5 + 7.0);
  float lane = fract((vP.z + D * 0.5) / ${PITCH_Z.toFixed(2)});
  float path = smoothstep(0.66, 0.70, lane) * (1.0 - smoothstep(0.97, 0.99, lane));
  float axis = 1.0 - smoothstep(3.0, 3.4, abs(vP.x));
  vec3 c = mix(vec3(0.135, 0.132, 0.150), vec3(0.30, 0.285, 0.285), max(path, axis));
  vec3 floorC = vec3(0.145, 0.160, 0.180);
  vec2 t = abs(fract(vP.xz / 5.8) - 0.5);
  floorC -= 0.022 * (step(0.485, t.x) + step(0.485, t.y));
  c = mix(c, floorC, smoothstep(0.2, 0.8, uMorph));
  // the city around: roofs in staggered rows, a lit window here and there
  vec2 cell = vP.xz / vec2(8.0, 5.5);
  cell.x += 0.5 * mod(floor(cell.y), 2.0);
  vec2 id = floor(cell), f = fract(cell);
  float h = hash(id), px = fwidth(cell.x) + fwidth(cell.y);
  float detail = 1.0 - smoothstep(0.18, 0.6, px);
  float roof = step(0.07, f.x) * step(f.x, 0.93) * step(0.14, f.y) * step(f.y, 0.9) * step(0.14, h);
  vec3 tile = mix(vec3(0.085, 0.095, 0.130), vec3(0.150, 0.152, 0.185), h) * (1.0 + 0.4 * (1.0 - smoothstep(0.0, 0.07, abs(f.y - 0.52))));
  vec3 town = mix(vec3(0.096, 0.100, 0.125), mix(vec3(0.062, 0.064, 0.080), tile, roof), detail);
  // farther off only the wards and a scatter of lamps can still be made out
  vec2 ward = vP.xz / vec2(47.0, 33.0);
  vec2 wid = floor(ward), wf = fract(ward);
  float seen = 1.0 - smoothstep(0.12, 0.45, fwidth(ward.x) + fwidth(ward.y));
  town *= 1.0 + seen * (hash(wid + 3.0) - 0.5) * 0.6;
  town += seen * (1.0 - smoothstep(0.02, 0.07, min(wf.x, wf.y))) * 0.045;
  vec3 lit = mix(town, c, inside) * (ambient() * 2.0 + moon() * 0.45);
  vec2 g = vP.xz / vec2(13.0, 9.0);
  vec2 gid = floor(g), gf = fract(g) - 0.5 - (vec2(hash(gid + 5.0), hash(gid + 9.0)) - 0.5) * 0.7;
  float dotR = max(0.035, length(fwidth(g)) * 0.8);
  float spark = step(0.92, hash(gid + 29.0)) * (1.0 - smoothstep(dotR * 0.4, dotR, length(gf))) * min(1.0, 0.13 / dotR);
  float r = max(0.09, px * 0.7);
  float window = step(0.9, hash(id + 17.0)) * (1.0 - smoothstep(r * 0.5, r, length((f - vec2(0.25 + 0.5 * h, 0.1)) * vec2(1.45, 1.0))));
  vec3 lamps = (1.0 - inside) * (window * pow(0.09 / r, 1.1) * 1.5 + spark * 1.3) * vec3(1.0, 0.66, 0.30);
  o = vec4(fogged(lit, vP) + lamps * exp(-length(vP - uEye) * 0.0022), 1.0);
}`;

const HUT_VS = `${HEAD}
uniform mat4 uView, uProj;
${LAMP}
layout(location = 0) in vec3 aP;
layout(location = 1) in vec3 aN;
layout(location = 2) in float aPart;
layout(location = 3) in vec4 aPlace;
layout(location = 4) in vec4 aInfo;
layout(location = 5) in float aLot;
out vec3 vP, vN, vLocal, vLamp;
out float vPart, vOn, vSeed;
void main() {
  float m = smoothstep(0.0, 1.0, uMorph);
  vec2 at = mix(aPlace.xy, aPlace.zw, m);
  float up = 1.0 - smoothstep(0.0, 0.55, uMorph);
  vec3 p = vec3(at.x + aP.x, aP.y * up, at.y + aP.z);
  vP = p;
  vN = aN;
  vLocal = aP;
  vPart = aPart;
  vOn = lampLevel(aInfo, aLot);
  vLamp = lampColour(aInfo.y, aInfo.x);
  vSeed = aInfo.z;
  gl_Position = up <= 0.001 ? vec4(2.0, 2.0, 2.0, 1.0) : uProj * uView * vec4(p, 1.0);
}`;
const HUT_FS = `${HEAD}${FOG}
in vec3 vP, vN, vLocal, vLamp;
in float vPart, vOn, vSeed;
out vec4 o;
void main() {
  vec3 n = normalize(vN);
  bool inner = gl_FrontFacing;
  if (!inner) n = -n;
  int part = int(vPart + 0.5);
  vec3 base = vec3(0.66, 0.62, 0.55) * (0.93 + 0.14 * vSeed);
  if (part == 1) {
    float rib = abs(fract(vLocal.x * 6.3) - 0.5);
    base = vec3(0.20, 0.23, 0.28) * (0.75 + 0.9 * rib) * (0.9 + 0.2 * vSeed);
    base *= 0.9 + 0.1 * step(0.08, fract(vLocal.z * 3.1));
  }
  if (part == 3) base = vec3(0.42, 0.28, 0.17);
  if (part == 4) base = vec3(0.26, 0.23, 0.21);
  float sun = max(0.0, dot(n, normalize(vec3(-0.42, 0.72, 0.55))));
  vec3 c = base * (ambient() * (0.8 + 0.35 * n.y) + moon() * sun * 0.75);
  // the lamp: on what lies inside the cell, falling off from the flame over the desk
  bool lit = (part == 3 || part == 4 || (part == 0 && inner) || (part == 2 && inner));
  if (part == 1 && !inner) lit = true;
  if (lit) {
    vec3 d = vec3(0.0, 1.12, -0.32) - vLocal;
    float fall = 1.0 / (1.0 + dot(d, d) * 3.2);
    c += base * vLamp * vOn * fall * 3.1;
  }
  o = vec4(fogged(c, vP), 1.0);
}`;

const DESK_VS = `${HEAD}
uniform mat4 uView, uProj;
${LAMP}
layout(location = 0) in vec3 aP;
layout(location = 1) in vec3 aN;
layout(location = 2) in float aPart;
layout(location = 3) in vec4 aPlace;
layout(location = 4) in vec4 aInfo;
layout(location = 5) in float aLot;
out vec3 vP, vN, vLamp;
out float vPart, vOn;
void main() {
  float m = smoothstep(0.0, 1.0, uMorph);
  vec2 at = mix(aPlace.xy, aPlace.zw, m);
  float up = smoothstep(0.3, 0.9, uMorph);
  vec3 p = vec3(at.x + aP.x, aP.y * up, at.y + aP.z);
  vP = p;
  vN = aN;
  vPart = aPart;
  vOn = lampLevel(aInfo, aLot);
  vLamp = vec3(1.0, 0.72, 0.35);
  gl_Position = uProj * uView * vec4(p, 1.0);
}`;
const DESK_FS = `${HEAD}${FOG}
in vec3 vP, vN, vLamp;
in float vPart, vOn;
out vec4 o;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float sun = max(0.0, dot(n, normalize(vec3(-0.3, 0.9, 0.35))));
  bool paper = vPart > 0.5;
  vec3 base = paper ? vec3(0.56, 0.63, 0.80) : vec3(0.24, 0.24, 0.27);
  vec3 c = base * (0.34 + 0.34 * sun);
  if (paper) c = mix(c, vLamp * 1.25, vOn);
  else c += vLamp * vOn * 0.20;
  o = vec4(fogged(c, vP), 1.0);
}`;

const GLOW_VS = `${HEAD}
uniform mat4 uView, uProj;
uniform float uBig, uBeam, uPx;
${LAMP}
layout(location = 3) in vec4 aPlace;
layout(location = 4) in vec4 aInfo;
layout(location = 5) in float aLot;
out vec2 vC;
out vec3 vCol;
void main() {
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  float on = lampLevel(aInfo, aLot);
  float m = smoothstep(0.0, 1.0, uMorph);
  vec2 at = mix(aPlace.xy, aPlace.zw, m);
  float hall = 1.0 - smoothstep(0.0, 0.4, uMorph);
  float three = step(2.5, aInfo.x) * smoothstep(1.6, 3.0, uLevel) * hall;
  // the fewer are left, the larger each of theirs burns
  float boost = 1.0 + hall * (0.9 * step(0.5, aInfo.x) * smoothstep(0.0, 1.0, uLevel) + 2.6 * step(1.5, aInfo.x) * smoothstep(1.0, 2.0, uLevel)) + three * uBig;
  vec4 v = uView * vec4(at.x, mix(1.12, 0.95, m), at.y + mix(0.52, 0.0, m), 1.0);
  float size = mix(0.66, 0.85, m) * min(boost, 1.9);
  float shade = 1.0;
  if (uBeam > 0.5) {
    v = uView * vec4(at.x, 0.0, at.y + 0.2, 1.0);
    vec3 up = (uView * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
    v.xyz += up * (c.y * 0.5 + 0.5) * mix(24.0, 19.0, three);
    float wide = max(mix(0.34, 0.5, three), -v.z * 17.0 / (uProj[1][1] * uPx));
    v.x += c.x * wide;
    on *= step(1.5, aInfo.x) * smoothstep(1.3, 2.0, uLevel) * mix(1.05, 0.62, three) * hall;
  } else {
    // drawn a little nearer along its own line of sight, so that the eaves in front do not cut it
    v.xyz *= (v.z + 2.4) / v.z;
    float least = (2.0 + 2.6 * (boost - 1.0)) * -v.z * 2.0 / (uProj[1][1] * uPx);
    shade = pow(min(1.0, size / least), 0.45);
    v.xy += c * max(size, least);
  }
  vC = c;
  vCol = lampColour(aInfo.y, aInfo.x) * on * shade * mix(0.66, 0.95, step(0.5, aInfo.x) * clamp(uLevel, 0.0, 1.0) * hall);
  gl_Position = on < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : uProj * v;
}`;
const GLOW_FS = `${HEAD}
uniform float uBeam;
in vec2 vC;
in vec3 vCol;
out vec4 o;
void main() {
  float a = uBeam > 0.5 ? exp(-vC.x * vC.x * 3.2) * (1.0 - smoothstep(-1.0, 1.0, vC.y)) : exp(-dot(vC, vC) * 4.6) - 0.01;
  o = vec4(vCol * max(0.0, a), 0.0);
}`;

const SOLID_VS = `${HEAD}
uniform mat4 uView, uProj;
uniform float uMorph;
layout(location = 0) in vec3 aP;
layout(location = 1) in vec3 aN;
layout(location = 2) in vec3 aC;
out vec3 vP, vN, vC;
void main() {
  float up = 1.0 - smoothstep(0.0, 0.5, uMorph);
  vP = vec3(aP.x, aP.y * up, aP.z);
  vN = aN;
  vC = aC;
  gl_Position = up <= 0.001 ? vec4(2.0, 2.0, 2.0, 1.0) : uProj * uView * vec4(vP, 1.0);
}`;
const SOLID_FS = `${HEAD}${FOG}
in vec3 vP, vN, vC;
out vec4 o;
void main() {
  vec3 n = normalize(vN);
  float sun = max(0.0, dot(n, normalize(vec3(-0.42, 0.72, 0.55))));
  bool window = vC.r > 0.9;
  vec3 c = window ? vec3(1.0, 0.68, 0.32) * 0.82 : vC * (ambient() * (0.85 + 0.3 * n.y) + moon() * sun * 0.8);
  o = vec4(fogged(c, vP), 1.0);
}`;

// ───────── meshes ─────────
/** position, normal, part */
function quad(out: number[], a: V3, b: V3, c: V3, d: V3, part: number) {
  const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w: V3 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const n = norm(cross(u, w));
  for (const p of [a, b, c, a, c, d]) out.push(...p, ...n, part);
}
function cellMesh() {
  const v: number[] = [], x = 0.45, back = -0.7, front = 0.34;
  quad(v, [-x, 0, back], [x, 0, back], [x, 1.56, back], [-x, 1.56, back], 0); // back wall, its face to the front
  quad(v, [-x, 0, front], [-x, 0, back], [-x, 1.56, back], [-x, 1.38, front], 2); // left wall, facing in
  quad(v, [x, 0, back], [x, 0, front], [x, 1.38, front], [x, 1.56, back], 2); // right wall, facing in
  const w = 0.475;
  // the roof faces up; its underside takes the lamp
  quad(v, [-w, 1.42, 0.56], [w, 1.42, 0.56], [w, 1.72, -0.86], [-w, 1.72, -0.86], 1);
  quad(v, [-w, 1.33, 0.56], [w, 1.33, 0.56], [w, 1.42, 0.56], [-w, 1.42, 0.56], 1);
  quad(v, [-x, 0.74, -0.42], [-x, 0.74, 0.06], [x, 0.74, 0.06], [x, 0.74, -0.42], 3); // the board that is desk by day and bed by night
  quad(v, [-x, 0.66, 0.06], [x, 0.66, 0.06], [x, 0.74, 0.06], [-x, 0.74, 0.06], 3);
  quad(v, [-x, 0.01, back], [-x, 0.01, front], [x, 0.01, front], [x, 0.01, back], 4);
  return new Float32Array(v);
}
function box(v: number[], cx: number, cy: number, cz: number, w: number, h: number, d: number, part: number) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  quad(v, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], part);
  quad(v, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], part);
  quad(v, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], part);
  quad(v, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], part);
  quad(v, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], part);
}
function deskMesh() {
  const v: number[] = [];
  box(v, 0, 0.72, 0, 1.02, 0.07, 0.66, 0);
  quad(v, [-0.24, 0.762, 0.2], [0.24, 0.762, 0.2], [0.24, 0.762, -0.2], [-0.24, 0.762, -0.2], 1);
  // the seat: its top and its near side are all that is ever seen
  quad(v, [-0.23, 0.45, 0.82], [0.23, 0.45, 0.82], [0.23, 0.45, 0.42], [-0.23, 0.45, 0.42], 0);
  quad(v, [-0.23, 0.2, 0.82], [0.23, 0.2, 0.82], [0.23, 0.45, 0.82], [-0.23, 0.45, 0.82], 0);
  return new Float32Array(v);
}
/** the walls, the watch tower on the central way and the hall of the examiners; position, normal, colour */
function solids() {
  const v: number[] = [];
  const paint = (mesh: number[], col: V3) => {
    for (let i = 0; i < mesh.length; i += 7) v.push(mesh[i], mesh[i + 1], mesh[i + 2], mesh[i + 3], mesh[i + 4], mesh[i + 5], ...col);
  };
  const block = (x: number, y: number, z: number, w: number, h: number, d: number, col: V3) => {
    const m: number[] = [];
    box(m, x, y, z, w, h, d, 0);
    paint(m, col);
  };
  /** a hipped roof: eaves at y0, ridge at y1 along x */
  const hip = (cx: number, cz: number, y0: number, y1: number, w: number, d: number, ridge: number, col: V3) => {
    const m: number[] = [], x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, r0 = cx - ridge / 2, r1 = cx + ridge / 2;
    quad(m, [x0, y0, z1], [x1, y0, z1], [r1, y1, cz], [r0, y1, cz], 0);
    quad(m, [x1, y0, z0], [x0, y0, z0], [r0, y1, cz], [r1, y1, cz], 0);
    quad(m, [x0, y0, z0], [x0, y0, z1], [r0, y1, cz], [r0, y1, cz], 0);
    quad(m, [x1, y0, z1], [x1, y0, z0], [r1, y1, cz], [r1, y1, cz], 0);
    paint(m, col);
  };
  const plaster: V3 = [0.50, 0.46, 0.40], tile: V3 = [0.17, 0.20, 0.25], wood: V3 = [0.36, 0.17, 0.12], light: V3 = [1, 0.7, 0.35];
  const W = HALL_W / 2 + 7, D = HALL_D / 2 + 7;
  for (const [x, z, w, d] of [[0, -D, W * 2, 1.2], [-W, 0, 1.2, D * 2], [W, 0, 1.2, D * 2], [-W / 2 - 4, D, W - 8, 1.2], [W / 2 + 4, D, W - 8, 1.2]]) {
    block(x, 1.6, z, w, 3.2, d, plaster);
    block(x, 3.35, z, w + 0.5, 0.35, d + 0.7, tile);
  }
  // the gate on the south side
  block(0, 2.4, D, 9, 4.8, 3, wood);
  hip(0, D, 4.8, 7.6, 13, 6, 7, tile);
  block(0, 1.7, D + 1.53, 2.6, 3.2, 0.04, light);
  // the tower from which the lanes were watched
  const tz = laneZ(66);
  block(0, 2.6, tz, 6.6, 5.2, 6.6, plaster);
  hip(0, tz, 5.2, 6.8, 10, 10, 3.2, tile);
  block(0, 7.8, tz, 5.0, 2.8, 5.0, wood);
  block(0, 7.8, tz + 2.53, 3.6, 1.5, 0.04, light);
  hip(0, tz, 9.2, 10.6, 8.2, 8.2, 2.6, tile);
  block(0, 11.6, tz, 3.6, 2.4, 3.6, wood);
  block(0, 11.6, tz + 1.83, 2.4, 1.2, 0.04, light);
  hip(0, tz, 12.8, 15.4, 6.4, 6.4, 0.3, tile);
  // the hall of the examiners at the north end
  const hz = -HALL_D / 2 - 1.5;
  block(0, 2.8, hz, 34, 5.6, 9, wood);
  block(0, 2.4, hz + 4.55, 28, 2.6, 0.05, light);
  hip(0, hz, 5.6, 10.4, 40, 14, 24, tile);
  return new Float32Array(v);
}

export class Hall {
  private gl: WebGL2RenderingContext;
  private view = new Float32Array(16);
  private proj = new Float32Array(16);
  private programs: Record<"sky" | "ground" | "hut" | "desk" | "glow" | "solid", { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }>;
  private vaos: Record<"hut" | "desk" | "glow" | "beam" | "solid" | "none", WebGLVertexArrayObject>;
  private counts = { hut: 0, desk: 0, solid: 0 };
  w = 0;
  h = 0;

  constructor(private canvas: HTMLCanvasElement, readonly at: Places) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("no WebGL2");
    this.gl = gl;
    const make = (vs: string, fs: string) => {
      const p = gl.createProgram()!;
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
        gl.attachShader(p, s);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
      const u: Record<string, WebGLUniformLocation | null> = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(p, i)!.name;
        u[name] = gl.getUniformLocation(p, name);
      }
      return { p, u };
    };
    this.programs = {
      sky: make(SKY_VS, SKY_FS),
      ground: make(GROUND_VS, GROUND_FS),
      hut: make(HUT_VS, HUT_FS),
      desk: make(DESK_VS, DESK_FS),
      glow: make(GLOW_VS, GLOW_FS),
      solid: make(SOLID_VS, SOLID_FS),
    };
    const buf = (data: Float32Array) => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return b;
    };
    // one record per cell: where it stands and its desk (4), its lists and family (4), its lot today (1)
    const inst = (idx: number[]) => {
      const a = new Float32Array(idx.length * 9);
      idx.forEach((i, k) => a.set([at.hut[i * 2], at.hut[i * 2 + 1], at.desk[i * 2], at.desk[i * 2 + 1], at.stage[i], at.kind[i], at.rnd[i], 0, at.lot[i]], k * 9));
      return buf(a);
    };
    // near lanes first (the camera stands to the south), so hidden cells are not shaded
    const all = inst(Array.from({ length: CELLS }, (_, i) => CELLS - 1 - i));
    const few = Array.from(at.stage.keys()).filter((i) => at.stage[i] >= 2), fifteen = inst(few);
    const vao = (mesh: Float32Array | null, records: WebGLBuffer | null, layout: "cell" | "solid") => {
      const v = gl.createVertexArray()!;
      gl.bindVertexArray(v);
      if (mesh) {
        buf(mesh);
        const stride = layout === "solid" ? 36 : 28;
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, layout === "solid" ? 3 : 1, gl.FLOAT, false, stride, 24);
      }
      if (records) {
        gl.bindBuffer(gl.ARRAY_BUFFER, records);
        for (const [loc, size, off] of [[3, 4, 0], [4, 4, 16], [5, 1, 32]]) {
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 36, off);
          gl.vertexAttribDivisor(loc, 1);
        }
      }
      return v;
    };
    const cell = cellMesh(), desk = deskMesh(), solid = solids();
    this.counts = { hut: cell.length / 7, desk: desk.length / 7, solid: solid.length / 9 };
    this.vaos = {
      hut: vao(cell, all, "cell"),
      desk: vao(desk, all, "cell"),
      glow: vao(null, all, "cell"),
      beam: vao(null, fifteen, "cell"),
      solid: vao(solid, null, "solid"),
      none: vao(null, null, "cell"),
    };
    gl.bindVertexArray(null);
  }

  /** draw once with every pass in play, so that none is first prepared in the middle of the reader's scroll */
  warm(k: Look) {
    this.draw({ ...k, level: 2, morph: 0.45 });
    this.draw(k);
  }

  size(w: number, h: number, dpr: number) {
    this.w = w;
    this.h = h;
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
  }

  draw(k: Look) {
    const gl = this.gl;
    const aspect = this.w / Math.max(1, this.h);
    const fov = lens(k.pose.fov, aspect);
    lookAt(this.view, k.pose.eye, k.pose.at);
    perspective(this.proj, fov, aspect, k.shift);
    const v = this.view;
    const cam = [v[0], v[4], v[8], v[1], v[5], v[9], v[2], v[6], v[10]];
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0.02, 0.03, 0.07, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const use = (name: keyof Hall["programs"]) => {
      const { p, u } = this.programs[name];
      gl.useProgram(p);
      if (u.uView) gl.uniformMatrix4fv(u.uView, false, this.view);
      if (u.uProj) gl.uniformMatrix4fv(u.uProj, false, this.proj);
      const set = (n: string, x: number) => u[n] && gl.uniform1f(u[n], x);
      set("uDay", k.day);
      set("uThin", 1 - 0.85 * k.morph);
      set("uDim", Math.min(1, k.level / 2) * (1 - k.morph));
      set("uPx", this.canvas.height);
      set("uMorph", k.morph);
      set("uLevel", k.level);
      set("uKind", k.kind);
      set("uShare", k.share);
      set("uTime", k.time);
      set("uMoon", k.moon);
      if (u.uCam) gl.uniformMatrix3fv(u.uCam, false, cam);
      if (u.uLens) gl.uniform4f(u.uLens, this.proj[0], this.proj[5], k.shift[0], k.shift[1]);
      if (u.uEye) gl.uniform3f(u.uEye, ...k.pose.eye);
      return u;
    };
    // what stands first, then the ground and the sky: their shading is paid only where they show
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.BLEND);
    if (k.morph < 0.999) {
      use("solid");
      gl.bindVertexArray(this.vaos.solid);
      gl.drawArrays(gl.TRIANGLES, 0, this.counts.solid);
      use("hut");
      gl.bindVertexArray(this.vaos.hut);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, this.counts.hut, CELLS);
    }
    if (k.morph > 0.001) {
      use("desk");
      gl.bindVertexArray(this.vaos.desk);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, this.counts.desk, CELLS);
    }
    gl.bindVertexArray(this.vaos.none);
    use("ground");
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    use("sky");
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    const u = use("glow");
    gl.uniform1f(u.uBig, 1.5);
    gl.uniform1f(u.uBeam, 0);
    gl.bindVertexArray(this.vaos.glow);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, CELLS);
    if (k.level > 1.3 && k.morph < 0.5) {
      gl.uniform1f(u.uBeam, 1);
      gl.bindVertexArray(this.vaos.beam);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, PASSED[2]);
    }
    gl.depthMask(true);
    gl.bindVertexArray(null);
  }

  /** where a cell's lamp falls on the screen, for a label */
  screen(i: number): { x: number; y: number } | null {
    const p: V3 = [this.at.hut[i * 2], 2.2, this.at.hut[i * 2 + 1]];
    const m = this.view, q = this.proj;
    const v = [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
    if (v[2] > -0.6) return null;
    const x = (q[0] * v[0] + q[8] * v[2]) / -v[2], y = (q[5] * v[1] + q[9] * v[2]) / -v[2];
    return { x: ((x + 1) / 2) * this.w, y: ((1 - y) / 2) * this.h };
  }
}
