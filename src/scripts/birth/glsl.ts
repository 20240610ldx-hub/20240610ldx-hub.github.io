/** The opening's programs: a sea of 168 columns to a country, one to each hour of the week. The water stands at
 *  nature's height; a column that rises out of it holds more births than nature would give that hour, one that
 *  ends below it holds fewer. What stands above the water is exactly what the pools below it lack. */

const FIELD = `
uniform sampler2D uField;          // 48 x 14 texels, a country to a quarter: r = nature's height, g = this hour's; 1 = the mean hour
uniform vec2 uOrigin[4];
uniform float uAlpha[4];
uniform float uPortrait;
vec2 place(float h, float d) { return uPortrait > 0.5 ? vec2(d - 3.0, h - 11.5) : vec2(h - 11.5, d - 3.0); }
ivec2 texel(int c, int h, int d) { return ivec2(h + 24 * (c - (c / 2) * 2), d + 7 * (c / 2)); }
vec2 cellOf(vec2 p, int c) {       // (hour, day), whole at a column's centre
  vec2 q = p - uOrigin[c];
  return uPortrait > 0.5 ? vec2(q.y + 11.5, q.x + 3.0) : vec2(q.x + 11.5, q.y + 3.0);
}
`;

const LIGHT = `
precision highp sampler2DShadow;
uniform sampler2DShadow uShadow;
uniform vec3 uSun, uEye;
uniform float uNight, uTime, uFogNear, uFogFar, uCalm;   // uCalm: 1 seen from straight above, where ripples only clutter
float sunlit(vec4 sh) {
  vec3 s = sh.xyz / sh.w * 0.5 + 0.5;
  if (s.z > 1.0 || s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) return 1.0;
  s.z -= 0.0018;
  float sum = 0.0;
  for (int i = -1; i <= 1; i += 2) for (int j = -1; j <= 1; j += 2) sum += texture(uShadow, vec3(s.xy + vec2(i, j) * 0.0004, s.z));
  return sum * 0.25;
}
float sunlit1(vec4 sh) {   // for what covers the whole screen: one look, filtered by the hardware
  vec3 s = sh.xyz / sh.w * 0.5 + 0.5;
  if (s.z > 1.0 || s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0) return 1.0;
  return texture(uShadow, vec3(s.xy, s.z - 0.0018));
}
float fogged(vec3 p) { return smoothstep(uFogNear, uFogFar, distance(uEye, p)); }
uniform vec2 uCenter, uRim;
// the sea and its bed end softly in the paper round the columns
float shore(vec3 p) { return (1.0 - smoothstep(0.6, 1.0, length((p.xz - uCenter) / uRim))) * (1.0 - fogged(p)); }
// the light that ripples throw on whatever lies under them
float caustic(vec2 p) {
  float a = sin(p.x * 2.3 + 1.4 * sin(p.y * 1.5 + uTime * 0.7) + uTime * 0.5);
  float b = sin(p.y * 2.6 + 1.3 * sin(p.x * 1.2 - uTime * 0.6) - uTime * 0.4);
  return pow(1.0 - min(abs(a), abs(b)), 7.0);
}
`;

export const COLUMN_VS = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec3 aInst;   // country, hour, day
uniform mat4 uVP, uLight;
uniform float uH, uFoot;
uniform vec3 uPick;
${FIELD}
out vec3 vWorld, vNormal, vLocal;
out vec4 vShadow;
out float vNat, vTop;
flat out float vSeed, vPick;
void main() {
  int c = int(aInst.x), h = int(aInst.y), d = int(aInst.z);
  vec2 f = texelFetch(uField, texel(c, h, d), 0).rg;
  float a = uAlpha[c];
  float top = max(f.g * uH + 0.015, 0.02) * a;
  vec2 at = place(aInst.y, aInst.z) + uOrigin[c];
  vec3 p = vec3(aPos.x * uFoot + at.x, aPos.y * top, aPos.z * uFoot + at.y);
  gl_Position = a < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : uVP * vec4(p, 1.0);
  vWorld = p;
  vNormal = aNormal;
  vLocal = vec3((aPos.x + 0.5) * uFoot, aPos.y * top, (aPos.z + 0.5) * uFoot);
  vNat = f.r * uH * a;
  vTop = top;
  vSeed = aInst.y * 7.0 + aInst.z * 31.0 + aInst.x * 101.0;
  vPick = aInst == uPick ? 1.0 : 0.0;
  vShadow = uLight * vec4(p, 1.0);
}`;

export const COLUMN_FS = `#version 300 es
precision highp float;
${LIGHT}
uniform vec3 uStone, uGlass, uHot, uLampCol, uSkyCol, uBounce;
uniform float uFoot, uClip;
in vec3 vWorld, vNormal, vLocal;
in vec4 vShadow;
in float vNat, vTop;
flat in float vSeed, vPick;
out vec4 o;
float hash(vec3 p) { p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main() {
  if (vWorld.y < uClip) discard;   // the mirror sees only what stands above the water
  bool roof = vNormal.y > 0.5;
  float over = smoothstep(0.035, 0.13, vWorld.y - vNat);
  float high = clamp((vWorld.y - vNat) / 2.6, 0.0, 1.0);
  vec3 base = mix(uStone, mix(uHot, uHot * vec3(0.9, 0.72, 0.72), high), over);
  // four windows across each wall, a floor to every 0.2 of height
  float along = abs(vNormal.x) > 0.5 ? vLocal.z : vLocal.x;
  vec2 g = vec2(along / uFoot * 4.0, vLocal.y / 0.2);
  vec2 f = fract(g);
  float pane = roof ? 0.0 : step(0.2, f.x) * step(f.x, 0.8) * step(0.26, f.y) * step(f.y, 0.78);
  float blur = clamp((fwidth(g.x) + fwidth(g.y)) * 0.9 - 0.25, 0.0, 1.0);   // far off they would only shimmer
  pane = mix(pane, roof ? 0.0 : 0.3, blur);
  float lamp = mix(step(0.45, hash(vec3(floor(g), vSeed + vNormal.x * 3.0 + vNormal.z * 5.0))), 0.55, blur);
  vec3 n = normalize(vNormal);
  float shade = sunlit(vShadow);
  float sun = max(dot(n, uSun), 0.0) * shade;
  vec3 amb = mix(uBounce, uSkyCol, n.y * 0.5 + 0.5);
  float ao = mix(0.74, 1.0, smoothstep(0.0, 1.5, vWorld.y));
  vec3 day = base * (amb * 0.72 * ao + sun * 0.6);
  day = mix(day, uGlass * (amb * 0.75 + sun * 0.3), pane * (0.7 - 0.34 * over));
  vec3 night = base * (amb * 0.62 * ao + sun * 0.3);
  night = mix(night, uLampCol * (0.86 + 0.14 * sin(uTime * 0.7 + vSeed + floor(g.y) * 2.7)), pane * lamp * (1.0 - over));
  night = mix(night, uHot * (0.72 + 0.2 * sun + 0.18 * n.y + 0.22 * pane * lamp), over);
  vec3 col = mix(day, night, uNight);
  // a line round each tall column where the water would stand
  float mark = roof ? 0.0 : 1.0 - smoothstep(0.012, 0.03, abs(vWorld.y - vNat));
  col = mix(col, mix(vec3(1.0, 0.99, 0.96), uLampCol, uNight), mark * 0.8 * step(vNat + 0.05, vTop));
  if (roof) {   // a light edge, so that neighbours of one height still read as separate
    float e = min(min(vLocal.x, uFoot - vLocal.x), min(vLocal.z, uFoot - vLocal.z));
    col = mix(col, vec3(1.0, 0.97, 0.92), (1.0 - smoothstep(0.015, 0.05, e)) * mix(0.34, 0.16, uNight));
  }
  col = mix(col, vec3(1.0, 0.82, 0.3), vPick * (0.55 + 0.25 * sin(uTime * 5.0)));
  col += (1.0 - step(vNat - 0.03, vWorld.y)) * caustic(vWorld.xz * 1.3 + vWorld.y) * mix(0.16, 0.07, uNight) * (1.0 - uCalm);
  o = vec4(col, 1.0) * (1.0 - fogged(vWorld));
}`;

export const DEPTH_FS = `#version 300 es
precision highp float;
void main() {}`;

export const WATER_VS = `#version 300 es
layout(location = 0) in vec2 aXZ;
uniform mat4 uVP, uLight;
uniform float uH;
${FIELD}
out vec3 vWorld;
out vec4 vShadow;
float natAt(vec2 p) {
  for (int c = 0; c < 4; c++) {
    if (uAlpha[c] < 0.01) continue;
    vec2 g = cellOf(p, c);
    if (g.x < -1.6 || g.x > 24.6 || g.y < -1.6 || g.y > 7.6) continue;
    vec2 i = floor(g), f = g - i;
    int h0 = int(clamp(i.x, 0.0, 23.0)), h1 = int(clamp(i.x + 1.0, 0.0, 23.0));
    int d0 = int(clamp(i.y, 0.0, 6.0)), d1 = int(clamp(i.y + 1.0, 0.0, 6.0));
    float v = mix(mix(texelFetch(uField, texel(c, h0, d0), 0).r, texelFetch(uField, texel(c, h1, d0), 0).r, f.x),
                  mix(texelFetch(uField, texel(c, h0, d1), 0).r, texelFetch(uField, texel(c, h1, d1), 0).r, f.x), f.y);
    float inside = smoothstep(-1.5, 0.0, g.x) * smoothstep(24.5, 23.0, g.x) * smoothstep(-1.5, 0.0, g.y) * smoothstep(7.5, 6.0, g.y);
    return mix(1.0, v, inside * uAlpha[c]);
  }
  return 1.0;
}
void main() {
  vec3 p = vec3(aXZ.x, natAt(aXZ) * uH, aXZ.y);
  gl_Position = uVP * vec4(p, 1.0);
  vWorld = p;
  vShadow = uLight * vec4(p, 1.0);
}`;

export const WATER_FS = `#version 300 es
precision highp float;
${LIGHT}
uniform vec3 uShallow, uDeep, uSkyCol, uLampCol;
uniform sampler2D uMirror;
uniform vec2 uView;
${FIELD}
in vec3 vWorld;
in vec4 vShadow;
out vec4 o;
void main() {
  // which hour lies under this spot, and how far short of nature it falls
  float depth = 0.0, grid = 0.0, foam = 0.0;
  for (int c = 0; c < 4; c++) {
    if (uAlpha[c] < 0.01) continue;
    vec2 g = cellOf(vWorld.xz, c);
    vec2 k = floor(g + 0.5);
    if (k.x < 0.0 || k.x > 23.0 || k.y < 0.0 || k.y > 6.0) continue;
    vec2 f = texelFetch(uField, texel(c, int(k.x), int(k.y)), 0).rg;
    vec2 e = abs(g - k);
    float m = max(e.x, e.y);
    depth = max(f.r - f.g, 0.0) * (1.0 - smoothstep(0.37, 0.46, m)) * uAlpha[c];
    grid = smoothstep(0.455, 0.5, m) * uAlpha[c];
    foam = smoothstep(0.02, 0.12, f.g - f.r) * smoothstep(0.52, 0.37, m) * step(0.34, m) * uAlpha[c];
  }
  vec2 p = vWorld.xz;
  float t = uTime;
  vec3 n = normalize(vec3(
    0.045 * sin(p.x * 2.3 + t * 0.9) + 0.028 * sin((p.x + p.y) * 4.1 - t * 1.3) + 0.016 * sin(p.y * 7.7 + t * 1.7),
    1.0,
    0.042 * cos(p.y * 2.9 - t * 0.7) + 0.028 * sin((p.x - p.y) * 3.7 + t * 1.1) + 0.016 * cos(p.x * 8.3 - t * 1.9)));
  vec3 view = normalize(uEye - vWorld);
  float g2 = 1.0 - max(dot(n, view), 0.0);
  g2 *= g2;
  float fres = g2 * g2;
  float deep = smoothstep(0.02, 0.5, depth);
  float shade = sunlit1(vShadow);
  vec3 col = mix(uShallow, uDeep, deep);
  col *= mix(0.84, 1.0, shade);
  col *= 1.0 + dot(n.xz, vec2(-1.2, 0.8)) * mix(1.0, 0.7, uNight) * (1.0 - uCalm);
  col = mix(col, uSkyCol, clamp(fres * 0.9, 0.0, 0.85));
  float gleam = max(dot(reflect(-uSun, n), view), 0.0);
  float spec = gleam > 0.9 ? pow(gleam, 90.0) * shade : 0.0;
  col += spec * mix(vec3(0.55, 0.5, 0.4), uLampCol * 0.5, uNight);
  col = mix(col, uSkyCol, grid * 0.22);
  // a quiet mirror: little distortion, broken into bands, and taking the water's own colour
  vec4 seen = texture(uMirror, gl_FragCoord.xy / uView + n.xz * vec2(0.04, 0.09));
  float band = 0.7 + 0.3 * sin(p.y * 8.0 + p.x * 1.1 + t * 1.5);
  float shine = clamp(0.18 + fres * 1.2, 0.0, 0.44) * band * (1.0 - uCalm);
  col = col * (1.0 - seen.a * shine) + mix(seen.rgb, uShallow * seen.a, 0.45) * shine;
  foam *= 0.62 + 0.38 * sin(t * 2.1 + p.x * 11.0 + p.y * 8.0);
  col = mix(col, mix(vec3(0.98, 0.97, 0.94), uLampCol, uNight * 0.6), foam * mix(0.8, 0.5, uNight));
  float alpha = clamp(mix(0.68, 0.92, deep) + fres * 0.3 + seen.a * shine * 0.35 + foam, 0.0, 0.97);
  alpha = mix(alpha, mix(0.3, 0.94, deep), uCalm);   // from above only the hollows need to be dark
  o = vec4(col * alpha, alpha) * shore(vWorld);
}`;

export const FLOOR_VS = `#version 300 es
layout(location = 0) in vec2 aXZ;
uniform mat4 uVP, uLight;
out vec3 vWorld;
out vec4 vShadow;
void main() {
  vec3 p = vec3(aXZ.x, -0.002, aXZ.y);
  gl_Position = uVP * vec4(p, 1.0);
  vWorld = p;
  vShadow = uLight * vec4(p, 1.0);
}`;

export const FLOOR_FS = `#version 300 es
precision highp float;
${LIGHT}
uniform vec3 uFloor;
in vec3 vWorld;
in vec4 vShadow;
out vec4 o;
void main() {
  vec3 col = uFloor * mix(0.8, 1.0, sunlit1(vShadow));
  o = vec4(col, 1.0) * shore(vWorld);
}`;

export const BLOCK_VS = `#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec4 aInst;   // where, and how large (0 = not there)
layout(location = 3) in float aSide;
uniform mat4 uVP, uLight;
uniform vec3 uSide;
out vec3 vWorld, vNormal;
out vec4 vShadow;
void main() {
  vec3 p = aPos * vec3(uSide.x, uSide.y, uSide.z) * aInst.w + aInst.xyz;
  gl_Position = aInst.w < 0.001 ? vec4(2.0, 2.0, 2.0, 1.0) : uVP * vec4(p, 1.0);
  vWorld = p;
  vNormal = aNormal;
  vShadow = uLight * vec4(p, 1.0);
}`;

export const BLOCK_FS = `#version 300 es
precision highp float;
${LIGHT}
uniform vec3 uHot, uSkyCol, uBounce;
in vec3 vWorld, vNormal;
in vec4 vShadow;
out vec4 o;
void main() {
  vec3 n = normalize(vNormal);
  float sun = max(dot(n, uSun), 0.0) * sunlit(vShadow);
  vec3 amb = mix(uBounce, uSkyCol, n.y * 0.5 + 0.5);
  vec3 col = mix(uHot * (amb * 0.7 + sun * 0.6), uHot * (0.9 + 0.2 * n.y), uNight);
  o = vec4(col, 1.0) * (1.0 - fogged(vWorld));
}`;
