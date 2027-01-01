/** Shaders of the lost-works opening: bamboo rolls that come apart, their tags, the shelves, and web pages. */

const HEAD = `#version 300 es
precision highp float;
uniform mat4 uVP;
uniform vec3 uEye;
`;

const LIGHT = `
uniform vec3 uKey, uAmb, uFog;
uniform vec2 uFogRange;
vec3 lit(vec3 base, vec3 n, float ao) {
  vec3 L = normalize(vec3(-0.42, 0.62, 0.66));
  float d = max(dot(n, L), 0.0);
  float back = max(dot(n, -L), 0.0) * 0.18;
  return base * (uAmb * (0.78 + 0.22 * n.y) + uKey * d + uAmb * back) * ao;
}
vec3 fogged(vec3 c, vec3 p) {
  float f = smoothstep(uFogRange.x, uFogRange.y, length(p - uEye));
  return mix(c, uFog, f);
}
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
`;

/** how far a slip has fallen: 0 on the shelf, 1 lying on the floor */
const FALL = `
uniform float uT1, uT2, uRise, uMinX, uSpanX, uFloor;
float gone(float fate, float x, float seed, float extra) {
  float wave = fate > 1.5 ? uT2 : fate > 0.5 ? uT1 : 0.0;
  // the last one must have landed when the wave is at 1: the start stays under 0.84
  float start = 0.55 * clamp((x - uMinX) / uSpanX, 0.0, 1.0) + 0.2 * seed + extra;
  return clamp((wave - start) / 0.16, 0.0, 1.0);
}
mat3 rx(float a) { float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
mat3 ry(float a) { float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
mat3 rz(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0, -s, c, 0, 0, 0, 1); }
`;

export const ROLL_V = `${HEAD}${FALL}
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
layout(location = 2) in vec2 aSlat; // slat number, part: 0 slip, 1 cord
layout(location = 3) in vec2 aCell;
layout(location = 4) in vec4 aInfo; // title, fate, excavated, seed
layout(location = 5) in vec2 aFlags; // page dead, returns at the end
uniform float uWeb, uSplit, uPick;
out vec3 vPos, vNor, vLocal;
out vec4 vTone; // part, fallen, slat hash, excavated-returned
out float vPick;
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  float id = aInfo.x, fate = aInfo.y, dug = aInfo.z, seed = aInfo.w;
  float s = aSlat.x, h = hash(id * 31.7 + s), h2 = hash(id * 7.3 + s * 3.1), h3 = hash(id * 13.1 + s * 5.7);
  float a = s / 13.0 * 6.28318 + seed * 0.6;
  float R = 0.33 + (seed - 0.5) * 0.03, H = 0.9 + (hash(id * 3.3) - 0.5) * 0.1;
  // the slip in its own frame: x along the roll's skin, y up, z outward
  vec3 local = vec3(aPos.x, aPos.y * (aSlat.y < 0.5 ? H * (0.97 + 0.05 * h) : 1.0), aPos.z);
  if (aSlat.y > 0.5) local.y += (aSlat.y > 1.5 ? -0.27 : 0.25) * H;
  mat3 turn = ry(a);
  vec3 centre = vec3(sin(a) * R, 0.0, cos(a) * R);
  float g = gone(fate, aCell.x, seed, 0.06 * h);
  if (dug > 0.5) g *= 1.0 - clamp((uRise - 0.35 * seed - 0.05 * h) / 0.55, 0.0, 1.0);
  vec3 base = vec3(aCell.x, aCell.y - 0.565 + H * 0.5, 0.0);
  vec3 p, n;
  float landed = 0.0;
  if (g <= 0.0) {
    p = base + centre + turn * local;
    n = turn * aNor;
  } else {
    float tau = g * 1.35;
    vec3 from = base + centre;
    float floorY = uFloor + 0.03 + h2 * h2 * 0.42;
    vec3 at = from;
    at.y = mix(from.y, floorY, min(1.0, g * g * 1.18));
    at.x += (h - 0.5) * 1.5 * min(tau, 1.0);
    at.z += (0.2 + h2 * 0.9) * min(tau * 1.4, 1.0);
    landed = smoothstep(floorY + 0.7, floorY, at.y);
    at.y = max(at.y, floorY);
    float spin = min(tau, 1.0);
    mat3 tumbling = ry(a + (h3 - 0.5) * 3.0 * spin) * rx((h - 0.3) * 4.5 * spin) * rz((h2 - 0.5) * 3.0 * spin);
    mat3 flat_ = ry(h3 * 6.28318) * rz(1.5708 + (h - 0.5) * 0.16) * rx(-1.5708 + (h2 - 0.5) * 0.2);
    mat3 m = landed > 0.999 ? flat_ : tumbling;
    p = at + m * local;
    n = m * aNor;
    if (landed > 0.0 && landed < 0.999) {
      p = mix(at + tumbling * local, at + flat_ * local, landed);
      n = normalize(mix(tumbling * aNor, flat_ * aNor, landed));
    }
  }
  // the whole roll turns away when the shelves give themselves to the web
  float web = uWeb * (1.0 - aFlags.y * clamp(uSplit * 1.6 - seed * 0.6, 0.0, 1.0));
  float w = clamp(web * 1.6 - seed * 0.6, 0.0, 1.0);
  if (w > 0.0 && g < 0.5) {
    vec3 c = base;
    p = c + ry(w * 1.9) * (p - c) * (1.0 - w);
  }
  vPos = p;
  vNor = n;
  vLocal = vec3(local.y / H, cos(a), aPos.x);
  vTone = vec4(aSlat.y, landed, h, dug > 0.5 ? clamp((uRise - 0.35 * seed) / 0.55, 0.0, 1.0) : 0.0);
  vPick = abs(uPick - id) < 0.5 ? 1.0 : 0.0;
  gl_Position = uVP * vec4(p, 1.0);
}`;

export const ROLL_F = `#version 300 es
precision highp float;
uniform vec3 uEye, uBamboo, uBambooDark, uCord, uSoil;
${LIGHT}
in vec3 vPos, vNor, vLocal;
in vec4 vTone;
in float vPick;
out vec4 o;
void main() {
  float y = vLocal.x, facing = vLocal.y, h = vTone.z;
  vec3 base = mix(uBamboo, uBambooDark, h * h * 0.85);
  // the grain of bamboo, and a node or two
  base *= 0.93 + 0.07 * sin(vLocal.z * 260.0 + h * 40.0);
  base *= 1.0 - 0.22 * smoothstep(0.012, 0.0, abs(y - (h - 0.5) * 0.7));
  if (vTone.x > 0.5) base = uCord * (0.85 + 0.3 * h);
  // shade where the shelf above, the board below and the back of the roll keep the light off
  float ao = mix(0.62, 1.0, smoothstep(-0.52, -0.22, y)) * mix(0.74, 1.0, smoothstep(0.52, 0.2, y)) * mix(0.55, 1.0, smoothstep(-0.55, 0.45, facing));
  float fallen = vTone.y;
  ao = mix(ao, 0.92, fallen);
  base = mix(base, uSoil, fallen * 0.62 + vTone.w * 0.45);
  vec3 n = normalize(vNor) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 c = lit(base, n, ao);
  c += vPick * vec3(0.18, 0.12, 0.04);
  o = vec4(fogged(c, vPos), 1.0);
}`;

export const TAG_V = `${HEAD}${FALL}
layout(location = 0) in vec2 aPos; // -0.5..0.5 by 0..-1
layout(location = 3) in vec2 aCell;
layout(location = 4) in vec4 aInfo;
layout(location = 5) in vec2 aFlags;
uniform float uWeb, uSplit, uPick;
uniform vec4 uAtlas; // cols, cell w, cell h, unused
uniform vec2 uSize;  // atlas size
out vec3 vPos, vNor;
out vec2 vUv, vQ;
out float vFallen, vPick;
float hash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  float id = aInfo.x, fate = aInfo.y, dug = aInfo.z, seed = aInfo.w;
  float H = 0.9 + (hash(id * 3.3) - 0.5) * 0.1;
  float g = gone(fate, aCell.x, seed, 0.03);
  if (dug > 0.5) g *= 1.0 - clamp((uRise - 0.35 * seed) / 0.55, 0.0, 1.0);
  vec3 base = vec3(aCell.x, aCell.y - 0.565 + H * 0.5, 0.0);
  float tw = 0.21, th = 0.7;
  vec3 local = vec3(aPos.x * tw, aPos.y * th, 0.0);
  vec3 hang = base + vec3((seed - 0.5) * 0.07, 0.29 * H, 0.395);
  mat3 m = rz((seed - 0.5) * 0.09);
  vec3 p = hang + m * local, n = vec3(0, 0, 1);
  vFallen = 0.0;
  if (g > 0.0) {
    float tau = g * 1.35, h = hash(id * 2.2), h2 = hash(id * 5.9);
    float floorY = uFloor + 0.14 + h2 * 0.36;
    vec3 at = hang + vec3((h - 0.5) * 1.3 * min(tau, 1.0), 0.0, (0.2 + h2 * 1.0) * min(tau * 1.4, 1.0));
    at.y = mix(hang.y, floorY, min(1.0, g * g * 1.18));
    float landed = smoothstep(floorY + 0.7, floorY, at.y);
    at.y = max(at.y, floorY);
    mat3 fall = ry((h - 0.5) * 3.0 * tau) * rx(h2 * 4.0 * tau);
    mat3 flat_ = ry((h - 0.5) * 2.4) * rx(-1.5708);
    vec3 q = vec3(local.x, local.y + th * 0.5, 0.0);
    p = at + mix(fall * q, flat_ * q, landed);
    n = normalize(mix(fall * vec3(0, 0, 1), vec3(0, 1, 0), landed));
    vFallen = landed;
  }
  float web = uWeb * (1.0 - aFlags.y * clamp(uSplit * 1.6 - seed * 0.6, 0.0, 1.0));
  float w = clamp(web * 1.6 - seed * 0.6, 0.0, 1.0);
  if (w > 0.0 && g < 0.5) p = base + ry(w * 1.9) * (p - base) * (1.0 - w);
  float col = mod(id, uAtlas.x), row = floor(id / uAtlas.x);
  vUv = (vec2(col, row) * uAtlas.yz + vec2(aPos.x + 0.5, -aPos.y) * uAtlas.yz) / uSize;
  vQ = vec2(aPos.x + 0.5, -aPos.y);
  vPos = p;
  vNor = n;
  vPick = abs(uPick - id) < 0.5 ? 1.0 : 0.0;
  gl_Position = uVP * vec4(p, 1.0);
}`;

export const TAG_F = `#version 300 es
precision highp float;
uniform vec3 uEye, uTag, uInk;
uniform sampler2D uText;
${LIGHT}
in vec3 vPos, vNor;
in vec2 vUv, vQ;
in float vFallen, vPick;
out vec4 o;
void main() {
  // a Han name tag: rounded at the top, a hole for its cord
  vec2 q = vQ - vec2(0.5, 0.11);
  if (vQ.y < 0.11 && length(q * vec2(1.0, 3.5)) > 0.5) discard;
  if (length((vQ - vec2(0.5, 0.045)) * vec2(1.0, 3.5)) < 0.11) discard;
  float ink = texture(uText, vUv).r;
  vec2 e = min(vQ, 1.0 - vQ);
  float edge = smoothstep(0.0, 0.07, e.x);
  vec3 base = uTag * (0.96 + 0.04 * sin(vQ.x * 90.0 + vQ.y * 3.0)) * mix(0.8, 1.0, edge);
  base = mix(base, uInk, ink * 0.95);
  vec3 c = lit(base, normalize(vNor) * (gl_FrontFacing ? 1.0 : -1.0), mix(1.0, 0.72, vFallen));
  c = mix(c, c * 1.08 + vec3(0.02), 0.5);
  c += vPick * vec3(0.2, 0.14, 0.05);
  o = vec4(fogged(c, vPos), 1.0);
}`;

export const BOX_V = `${HEAD}
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNor;
layout(location = 2) in vec2 aKind; // material, shade
out vec3 vPos, vNor;
out vec2 vKind;
void main() {
  vPos = aPos;
  vNor = aNor;
  vKind = aKind;
  gl_Position = uVP * vec4(aPos, 1.0);
}`;

export const BOX_F = `#version 300 es
precision highp float;
uniform vec3 uEye, uWood, uWall, uGround;
uniform vec4 uShelf; // shelf pitch, first shelf top, floor, night
${LIGHT}
in vec3 vPos, vNor;
in vec2 vKind;
out vec4 o;
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(dot(i, vec2(1.0, 57.0))), b = hash(dot(i + vec2(1, 0), vec2(1.0, 57.0)));
  float c = hash(dot(i + vec2(0, 1), vec2(1.0, 57.0))), d = hash(dot(i + vec2(1, 1), vec2(1.0, 57.0)));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
void main() {
  vec3 n = normalize(vNor);
  vec3 base;
  float ao = vKind.y;
  if (vKind.x < 0.5) {
    // shelf wood: long grain along the board
    float g = noise(vec2(vPos.x * 1.3, (vPos.y + vPos.z) * 38.0)) * 0.6 + noise(vec2(vPos.x * 7.0, vPos.y * 90.0)) * 0.4;
    base = uWood * (0.82 + 0.34 * g);
  } else if (vKind.x < 1.5) {
    // the wall behind is the page itself, with only a breath of plaster: unlit, so no edge shows against it
    o = vec4(uWall * (0.985 + 0.03 * noise(vPos.xy * 1.6)), 1.0);
    return;
  } else if (vKind.x > 2.5) {
    // the back of a bookcase: darker just under each shelf; vKind.y holds the top of its bay
    float g = noise(vPos.xy * 3.1);
    base = uWall * (0.93 + 0.05 * g);
    float k = fract((vKind.y - vPos.y) / uShelf.x);
    ao = mix(0.6, 1.0, smoothstep(0.02, 0.5, k));
  } else {
    float g = noise(vPos.xz * 1.7) * 0.6 + noise(vPos.xz * 9.0) * 0.4;
    base = uGround * (0.94 + 0.1 * g);
    ao *= mix(0.62, 1.0, smoothstep(0.0, 1.6, vPos.z));
    // the floor gives out into the page towards the reader
    o = vec4(mix(lit(base, n, ao), uWall, smoothstep(2.6, 5.4, vPos.z)), 1.0);
    return;
  }
  vec3 c = lit(base, n, ao);
  o = vec4(fogged(c, vPos), 1.0);
}`;

export const PLATE_V = `${HEAD}
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec2 aUv;
out vec2 vUv, vQ;
out vec3 vPos;
void main() {
  vPos = aPos;
  vUv = aUv;
  vQ = vec2(mod(float(gl_VertexID), 4.0) > 1.5 ? 1.0 : 0.0, mod(float(gl_VertexID), 2.0));
  gl_Position = uVP * vec4(aPos, 1.0);
}`;

export const PLATE_F = `#version 300 es
precision highp float;
uniform vec3 uEye, uWood, uTag;
uniform sampler2D uText;
${LIGHT}
in vec2 vUv, vQ;
in vec3 vPos;
out vec4 o;
void main() {
  float ink = texture(uText, vUv).r;
  vec3 c = lit(mix(uWood * 0.85, uTag * 1.05, ink), vec3(0, 0, 1), 1.0);
  o = vec4(fogged(c, vPos), 1.0);
}`;

export const PAGE_V = `${HEAD}
layout(location = 0) in vec2 aPos;
layout(location = 3) in vec2 aCell;
layout(location = 4) in vec4 aInfo;
layout(location = 5) in vec2 aFlags;
uniform float uWeb, uSplit, uDead, uMinX, uSpanX, uPick;
out vec2 vQ;
out vec3 vPos;
out float vDead, vSeed, vShown, vPick;
void main() {
  float seed = aInfo.w;
  float web = uWeb * (1.0 - aFlags.y * clamp(uSplit * 1.6 - seed * 0.6, 0.0, 1.0));
  float w = clamp(web * 1.7 - 0.45 - seed * 0.25, 0.0, 1.0);
  float d = clamp((uDead - 0.55 * clamp((aCell.x - uMinX) / uSpanX, 0.0, 1.0) - 0.25 * seed) / 0.12, 0.0, 1.0) * aFlags.x;
  float flip = 1.0 - w;
  vec3 p = vec3(aCell.x + aPos.x * 0.78 * cos(flip * 1.57), aCell.y + 0.02 + aPos.y * 0.94, 0.42 + aPos.x * sin(flip * 1.57) * 0.3);
  p.z -= d * 0.22;
  vQ = aPos + 0.5;
  vPos = p;
  vDead = d;
  vSeed = seed;
  vShown = w;
  vPick = abs(uPick - aInfo.x) < 0.5 ? 1.0 : 0.0;
  gl_Position = w > 0.0 ? uVP * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`;

export const PAGE_F = `#version 300 es
precision highp float;
uniform vec3 uEye, uPage, uPageInk, uLink, uDeadPage, uRust;
${LIGHT}
in vec2 vQ;
in vec3 vPos;
in float vDead, vSeed, vShown, vPick;
out vec4 o;
float box(vec2 p, vec2 a, vec2 b) { vec2 s = step(a, p) * step(p, b); return s.x * s.y; }
void main() {
  vec2 q = vQ;
  vec3 c = uPage;
  // a title bar, a picture and a few lines of text
  c = mix(c, uLink, box(q, vec2(0.0, 0.84), vec2(1.0, 1.0)));
  c = mix(c, uPageInk, 0.9 * box(q, vec2(0.1, 0.72), vec2(0.45 + 0.4 * hash(vSeed * 3.0), 0.79)));
  c = mix(c, uPageInk, 0.35 * box(q, vec2(0.1, 0.45), vec2(0.9, 0.7)) * step(0.4, hash(vSeed * 5.0)));
  for (int i = 0; i < 4; i++) {
    float y = 0.34 - float(i) * 0.08;
    c = mix(c, uPageInk, 0.75 * box(q, vec2(0.1, y), vec2(0.55 + 0.35 * hash(vSeed * 7.0 + float(i)), y + 0.035)));
  }
  if (vDead > 0.0) {
    vec3 gone_ = uDeadPage;
    vec2 m = q - vec2(0.5, 0.55);
    float x = min(abs(m.x - m.y * 0.82), abs(m.x + m.y * 0.82));
    gone_ = mix(gone_, uRust, smoothstep(0.065, 0.045, x) * step(abs(m.y), 0.2));
    c = mix(c, gone_, vDead);
  }
  vec2 e = min(q, 1.0 - q);
  c *= mix(0.6, 1.0, smoothstep(0.0, 0.06, min(e.x, e.y)));
  c = lit(c, vec3(0, 0, 1), 1.02);
  c += vPick * vec3(0.12, 0.09, 0.03);
  o = vec4(fogged(c, vPos), 1.0);
}`;
