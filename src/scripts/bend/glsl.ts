/** The First Bend's shaders. Heights are metres above the sea; the world is in tens of kilometres, x east, z south. */
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
const float BASE = 1000., K = 1.8/10000., FLAT = .035;
float yOf(float z){ return (z - BASE)*K; }
`;
const NOISE = `
float h2(vec2 p){ p = fract(p*vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y)*p.x); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h2(i), h2(i + vec2(1,0)), f.x), mix(h2(i + vec2(0,1)), h2(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return .5*vn(p) + .28*vn(p*2.03 + 7.1) + .15*vn(p*4.1 + 3.7) + .07*vn(p*8.3); }
`;
/** air between the reader and the land: the far edge goes into the colour of the page */
const AIR = `
uniform vec3 uEye, uAir; uniform vec2 uFog;
vec3 seen(vec3 c, vec3 p){ float d = distance(p, uEye); return mix(c, uAir, 1. - exp(-pow(max(0., d - uFog.x)*uFog.y, 1.7))); }
vec3 tone(vec3 c){ c = c/(1. + c*.26)*1.1; return pow(clamp(c, 0., 1.), vec3(1./2.2)); }
`;

export const GROUND_V = `${HEAD}
uniform sampler2D uH; uniform ivec3 uG; uniform ivec2 uFull; uniform vec3 uAt; uniform mat4 uM; uniform float uFlat, uRise;
out vec2 vUv; out float vZ; out vec3 vP;
void main(){
  ivec2 c = min(ivec2(gl_VertexID % uG.x, gl_VertexID / uG.x)*uG.z, uFull - 1);
  vZ = texelFetch(uH, c, 0).r; vUv = (vec2(c) + .5)/vec2(uFull);
  vP = vec3(uAt.x + (float(c.x) + .5)*uAt.z, mix(yOf(vZ), FLAT, uFlat)*uRise, uAt.y + (float(c.y) + .5)*uAt.z);
  gl_Position = uM*vec4(vP, 1.);
}`;
export const GROUND_F = `${HEAD}${AIR}${NOISE}
uniform sampler2D uCover, uSunT, uSkyT, uBackT;
uniform vec3 uWarm, uCool, uBack, uHaze, uJade, uSun, uPaper, uLine, uLineW; uniform float uValley, uMap, uTime, uNight; uniform vec4 uHole;
uniform vec4 uCrop; in vec2 vUv; in float vZ; in vec3 vP; out vec4 o;
float ruled(float z, float by){ float q = z/by; return 1. - smoothstep(.5, 1.35, abs(fract(q - .5) - .5)/fwidth(q)); }
void main(){
  if (vP.x < uCrop.x || vP.x > uCrop.z || vP.z < uCrop.y || vP.z > uCrop.w) discard;
  if (vP.x > uHole.x && vP.x < uHole.z && vP.z > uHole.y && vP.z < uHole.w) discard;
  vec4 t = texture(uCover, vUv); vec3 a = pow(t.rgb, vec3(2.2));
  float s = texture(uSunT, vUv).r, k = texture(uSkyT, vUv).r, b = texture(uBackT, vUv).r, wet = smoothstep(.1, .75, (1. - t.a)*2.);
  s *= s; k = mix(.3, 1., k);
  // close to, the woods get their crowns and the open ground its grain, lit from where the sun stands
  float px = max(length(dFdx(vP.xz)), length(dFdy(vP.xz))), wood = smoothstep(.0, .035, a.g - a.r*1.02), near1 = 1. - smoothstep(.0011, .0036, px), near2 = 1. - smoothstep(.003, .0085, px);
  if (near2 > 0. && uMap < 1.) {
    vec2 q = vP.xz, l = normalize(uSun.xz)*.55; float e1 = vn(q*270.) - vn(q*270. + l), e2 = vn(q*96. + 9.) - vn(q*96. + 9. + l);
    a *= 1. - (e1*near1*1.05 + e2*near2*.5)*mix(.26, 1., wood)*(1. - wet)*(.35 + .65*s);
  }
  vec3 c = a*(s*uWarm + k*uCool + b*uBack);
  c *= mix(vec3(.90, .97, 1.13), vec3(1.05, 1.015, .92), smoothstep(.08, .55, s));
  // Keep the relief legible at the first glance: the river plain is quiet,
  // while high slopes retain the mineral contrast that makes the bend readable.
  float high = smoothstep(1900., 4300., vZ); vec3 grey = vec3(dot(c, vec3(.3, .59, .11)));
  c = mix(mix(c, grey, .08), c*(1. + .13*high), high);
  c = mix(c, c * vec3(1.04, .98, .90), smoothstep(1760., 2100., vZ) * .18);
  c = mix(c, uHaze, smoothstep(3100., 1750., vZ)*uValley);
  if (wet > 0.) {
    vec3 v = normalize(uEye - vP); vec2 q = vP.xz*90.; float w = vn(q + vec2(uTime*.35, uTime*.2)) + vn(q*2.1 - uTime*.3) - 1.;
    vec3 n = normalize(vec3(w*.09, 1., w*.07)), r = normalize(uSun + v); float g = pow(max(0., dot(n, r)), 90.), f = pow(1. - max(0., v.y), 4.);
    vec3 j = uJade*(.70 + .58*k) + uHaze*f*.42 + uWarm*g*.62; c = mix(c, j, wet);
  }
  if (uMap > 0.) {
    vec3 m = uPaper; float sh = clamp(s*.9 + k*.35, 0., 1.);
    m *= mix(1., .80 + .24*sh, .55);
    m = mix(m, uLine, ruled(vZ, 200.)*.34); m = mix(m, uLine, ruled(vZ, 1000.)*.55); m = mix(m, uLineW, wet);
    c = mix(c, m, uMap);
  }
  o = vec4(tone(seen(c, vP)), 1.);
}`;

/** the cut sides of the block: a curtain hung from the ground along a line drawn anywhere across it */
export const SIDE_V = `${HEAD}
uniform sampler2D uH, uL; uniform vec4 uLine2; uniform vec3 uAt; uniform mat4 uM; uniform float uFlat, uRise, uLevel, uWet; uniform int uN;
out float vE, vTop, vU, vK; out vec3 vP;
float g(vec2 w){ vec2 n = vec2(textureSize(uH, 0)), p = clamp((w - uAt.xy)/uAt.z - .5, vec2(0.), n - 1.001); ivec2 i = ivec2(p); vec2 f = p - vec2(i);
  return mix(mix(texelFetch(uH,i,0).r, texelFetch(uH,i+ivec2(1,0),0).r, f.x), mix(texelFetch(uH,i+ivec2(0,1),0).r, texelFetch(uH,i+ivec2(1,1),0).r, f.x), f.y); }
void main(){
  vec2 w = mix(uLine2.xy, uLine2.zw, float(gl_VertexID >> 1)/float(uN - 1)); vK = float(gl_VertexID & 1); vTop = g(w);
  float lev = uWet > .5 ? texelFetch(uL, clamp(ivec2((w - uAt.xy)/uAt.z*.5), ivec2(0), textureSize(uL, 0) - 1), 0).r : 9999.;
  vE = mix(BASE, max(vTop, lev <= uLevel ? uLevel : 0.), vK); vU = 10.*(abs(uLine2.x - uLine2.z) > abs(uLine2.y - uLine2.w) ? w.x : w.y);
  vP = vec3(w.x, mix(yOf(vE), FLAT*vK, uFlat)*uRise, w.y); gl_Position = uM*vec4(vP, 1.);
}`;
export const SIDE_F = `${HEAD}${AIR}${NOISE}
uniform vec3 uEarth, uDeep, uSoil, uRule, uJade, uFill; uniform float uShade, uFlat, uCutFace; uniform vec4 uLens; // fill: centre, half width, depth there, floor
in float vE, vTop, vU, vK; in vec3 vP; out vec4 o;
void main(){
  float d = vTop - vE; vec3 c;
  if (d < -1.) { c = mix(uJade*1.15, uJade*.55, smoothstep(0., 420., -d)); }
  else {
    // rock, drawn as rock is: slow folded beds of unequal tone, grit, and joints across them. An illustration, not a survey
    float fold = 210.*(vn(vec2(vU*.23, 2.)) - .5) + 70.*(vn(vec2(vU*.9, 5.)) - .5), e = vE + fold, lay = e/170., id = floor(lay), in1 = fract(lay);
    float hue = h2(vec2(id, 3.)), thin = vn(vec2(vU*2.2, e/11.)), grit = vn(vec2(vU*210., vE*.42)), blot = fbm(vec2(vU*3.1, vE/130.));
    c = mix(uEarth, uDeep, clamp(smoothstep(150., 1900., d)*.62 + (hue - .5)*.62 + (blot - .5)*.35, 0., 1.));
    c *= .90 + .13*thin + .13*(grit - .5) + .10*(blot - .5);
    c *= 1. - .16*smoothstep(.10, .0, in1)*step(.3, hue);
    float jx = vU*2.6 + .5*vn(vec2(vE/90., id)), joint = 1. - smoothstep(.0, .06 + .1*fwidth(jx), abs(fract(jx + h2(vec2(id, floor(jx)))*.6) - .5));
    c *= 1. - .13*joint*step(.45, h2(vec2(floor(jx), id + 7.)));
    if (uCutFace > 0.) { float x = (vU - uLens.x)/uLens.y, dep = uLens.z*sqrt(max(0., 1. - x*x)); if (abs(x) < 1. && d < dep) c = uFill*(.86 + .16*vn(vec2(vU*9., vE*.2)) + .14*(grit - .5));
      if (abs(x) < 1.) c = mix(c, uDeep*.35, (1. - smoothstep(.6, 1.7, abs(d - dep)/fwidth(d)))*step(.45, fract(vU*7.))*.9); }
    c = mix(uSoil, c, smoothstep(8., 46., d));
    float r = vE/500., w = fwidth(r); c = mix(c, uRule, (1. - smoothstep(.3, 1., abs(fract(r - .5) - .5)/w))*.38*(1. - uFlat));
    c *= mix(1., .74, smoothstep(.55, 0., vK));
  }
  o = vec4(tone(seen(c*uShade, vP)), 1.);
}`;

/** the river held back: its shore is wherever the ground comes up through the level */
export const LAKE_V = `${HEAD}
uniform mat4 uM; uniform vec4 uBox; uniform float uLevel; out vec2 vUv; out vec3 vP;
void main(){ vUv = vec2(gl_VertexID & 1, gl_VertexID >> 1); vP = vec3(mix(uBox.x, uBox.z, vUv.x), yOf(uLevel), mix(uBox.y, uBox.w, vUv.y)); gl_Position = uM*vec4(vP, 1.); }`;
export const LAKE_F = `${HEAD}${AIR}${NOISE}
uniform sampler2D uH, uL; uniform vec4 uCrop; uniform float uLevel, uTime; uniform vec3 uJade, uShoal, uDeepW, uHaze, uSun, uWarm; in vec2 vUv; in vec3 vP; out vec4 o;
float g(vec2 u){ vec2 n = vec2(textureSize(uH, 0)), p = clamp(u*n - .5, vec2(0.), n - 1.001); ivec2 i = ivec2(p); vec2 f = p - vec2(i);
  return mix(mix(texelFetch(uH,i,0).r, texelFetch(uH,i+ivec2(1,0),0).r, f.x), mix(texelFetch(uH,i+ivec2(0,1),0).r, texelFetch(uH,i+ivec2(1,1),0).r, f.x), f.y); }
void main(){
  if (vP.x < uCrop.x || vP.x > uCrop.z || vP.z < uCrop.y || vP.z > uCrop.w) discard;
  if (texelFetch(uL, ivec2(vUv*vec2(textureSize(uL, 0))), 0).r > uLevel) discard;
  float d = uLevel - g(vUv); if (d < 0.) discard;
  vec3 v = normalize(uEye - vP); vec2 q = vP.xz*46.; float w = vn(q + uTime*.12) + vn(q*2.3 - uTime*.16) + .6*vn(q*5.1 + uTime*.2) - 1.3;
  vec3 n = normalize(vec3(w*.07, 1., w*.055)), r = normalize(uSun + v); float s = pow(max(0., dot(n, r)), 140.), f = .04 + .96*pow(1. - max(0., dot(v, n)), 5.);
  vec3 c = mix(uShoal, uJade, 1. - exp(-d/38.)); c = mix(c, uDeepW, 1. - exp(-d/300.)); c = mix(c, uHaze, f*.75) + uWarm*s*.55;
  float edge = 1. - smoothstep(0., 1.6, d/fwidth(d)); c = mix(c, vec3(.93, .95, .92), edge*.55);
  o = vec4(tone(seen(c, vP)), mix(.80, .97, smoothstep(0., 40., d)));
}`;

/** lines drawn on the land: rivers, routes, levels, the drill. A run of segments, as wide on screen as it is told */
export const LINE_V = `${HEAD}
layout(location=0) in vec4 p0; layout(location=1) in vec4 p1; uniform mat4 uM; uniform vec2 uSize; uniform float uWide, uLift, uFlat;
out float vS, vX; out vec3 vP;
vec3 put(vec3 p){ return vec3(p.x, mix(p.y, FLAT + .001, uFlat), p.z); }
void main(){
  int k = gl_VertexID % 6; float e = k == 1 || k == 3 || k == 4 ? 1. : 0., s = k == 2 || k == 4 || k == 5 ? 1. : -1.;
  vec3 a = put(p0.xyz), b = put(p1.xyz); vec4 A = uM*vec4(a, 1.), B = uM*vec4(b, 1.);
  vec2 d = (B.xy/B.w - A.xy/A.w)*uSize; d = length(d) > 1e-4 ? normalize(d) : vec2(1., 0.);
  vec4 P = e < .5 ? A : B; vP = e < .5 ? a : b; vS = mix(p0.w, p1.w, e); vX = s;
  P.xy += (vec2(-d.y, d.x)*s + d*(e*2. - 1.)*.42)*uWide/uSize*P.w; P.z -= uLift*P.w; gl_Position = P;
}`;
export const LINE_F = `${HEAD}${AIR}
uniform vec4 uInk, uClip; uniform vec3 uDash; uniform vec2 uRun; uniform float uWide; in float vS, vX; in vec3 vP; out vec4 o; // dash: length, share, offset; run: from, to
void main(){
  if (vS < uRun.x || vS > uRun.y || vP.x < uClip.x || vP.x > uClip.z || vP.z < uClip.y || vP.z > uClip.w) discard;
  float a = smoothstep(1., 1. - 2./max(uWide, 2.), abs(vX));
  if (uDash.x > 0.) { float q = fract((vS + uDash.z)/uDash.x), w = fwidth(vS/uDash.x); a *= smoothstep(0., w, q)*(1. - smoothstep(uDash.y, uDash.y + w, q)); }
  o = vec4(tone(seen(uInk.rgb, vP)), uInk.a*a);
}`;

/** what the block lays on the table */
export const FLOOR_V = `${HEAD}
uniform mat4 uM; uniform vec4 uBox; out vec2 vP;
void main(){ vec2 u = vec2(gl_VertexID & 1, gl_VertexID >> 1)*2. - 1.; vec2 c = (uBox.xy + uBox.zw)*.5, h = (uBox.zw - uBox.xy)*.5 + 2.4; vP = c + u*h; gl_Position = uM*vec4(vP.x, -.004, vP.y, 1.); }`;
export const FLOOR_F = `${HEAD}
uniform vec4 uBox, uInk; in vec2 vP; out vec4 o;
float ramp(float x, float s){ return .5 + .5*tanh(x/s); }
float box(vec2 p, vec4 b, float s){ return ramp(p.x - b.x, s)*ramp(b.z - p.x, s)*ramp(p.y - b.y, s)*ramp(b.w - p.y, s); }
void main(){ vec4 b = uBox + vec4(.10, -.06, .22, .04); float a = .55*box(vP, b, .10) + .45*box(vP, b + vec4(.1, 0., .2, .0), .5);
  float far = max(max(uBox.x - vP.x, vP.x - uBox.z), max(uBox.y - vP.y, vP.y - uBox.w)); o = vec4(uInk.rgb, uInk.a*a*smoothstep(2.3, .5, far)); }`;

/** a wall nobody built */
export const WALL_V = `${HEAD}
layout(location=0) in vec4 a; layout(location=1) in vec2 b; uniform mat4 uM; uniform float uUp; out float vE, vU, vTop; out vec3 vP;
void main(){ float foot = a.z - 30.; vE = mix(foot, max(foot, mix(1790., a.w, uUp)), b.x); vU = b.y; vTop = max(foot, mix(1790., a.w, uUp)); vP = vec3(a.x, yOf(vE), a.y); gl_Position = uM*vec4(vP, 1.); }`;
export const WALL_F = `${HEAD}${AIR}
uniform vec3 uPlaster; uniform float uShade; in float vE, vU, vTop; in vec3 vP; out vec4 o;
void main(){ float q = vE/100., r = 1. - smoothstep(.4, 1.3, abs(fract(q - .5) - .5)/fwidth(q)), t = 1. - smoothstep(.6, 2., (vTop - vE)/fwidth(vE));
  vec3 c = uPlaster*uShade; c = mix(c, c*.72, r*.6); c = mix(c, c*.4, t*.6); o = vec4(tone(seen(c, vP)), .93); }`;
