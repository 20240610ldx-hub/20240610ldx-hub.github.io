/** What is drawn: a limewashed wall in the sun, a half of bamboo, the kernels in it, the pad and staff it rests on.
 *  World units are degrees of latitude; x runs along the pole, y up, z towards the reader. Colours are linear until film(). */
const HEAD = `#version 300 es
precision highp float;
uniform mat4 uM;
uniform vec3 uEye;
uniform vec4 uPole;     // where the pad touches the pole (x, y), cosine and sine of the tilt
uniform float uTime, uNight;
const float WALL = -2.05, FLOOR = -6.7;
uniform vec3 SUN, uSunlight;
`;
const LIGHT = `
uniform sampler2D uLeaf;
float hash(float n) { return fract(sin(n) * 43758.5453); }
uniform vec2 uLeafTop; uniform sampler2D uNoise; // r: one size of cell, g: four sizes together
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) { return texture(uNoise, p / 256.).r; }
float fbm(vec2 p) { return texture(uNoise, p / 16.).g; }
/** a point carried along the light on to the wall */
vec2 flung(vec3 p) { return p.xy - SUN.xy * ((p.z - WALL) / SUN.z); }
/** sun through bamboo that stands out of sight on the right: some of it near the wall, some far from it */
float leaves(vec2 w) {
  float sway = sin(uTime * .47 + w.y * .10) * .012 + sin(uTime * 1.13 + w.x * .31) * .0035;
  vec2 a = (w - vec2(50., 13.)) * .058 + vec2(sway, sway * .5) , b = (w - vec2(47., 14.)) * .041 + vec2(.37 + sway * 1.3, .52);
  float m = smoothstep(33., 47., w.x + w.y * .85), far = smoothstep(27., 44., w.x + w.y * .85);
  m *= smoothstep(uLeafTop.y, uLeafTop.x, w.y); far *= smoothstep(uLeafTop.y, uLeafTop.x, w.y);
  float s = textureLod(uLeaf, a, 1.9).r * m * .78 + textureLod(uLeaf, b, 4.1).r * far * .50;
  return 1. - min(s, .86);
}
vec3 sun() { return uSunlight; }
vec3 sky(vec3 n) {
  vec3 day = mix(vec3(.36, .31, .24), vec3(.44, .53, .68), n.y * .5 + .5) * .92 + vec3(.20, .17, .13) * max(-n.z, 0.);
  return mix(day, day * vec3(.105, .135, .20) + vec3(.012, .012, .016), uNight);
}
/** a paper lantern to the left, lit after dark */
vec3 lamp(vec3 p, vec3 n) {
  if (uNight < .01) return vec3(0.);
  vec3 d = vec3(27., 3.5, 7.) - p; float r = dot(d, d);
  return vec3(1.0, .60, .27) * (uNight * 21. * max(dot(n, d) / sqrt(r), 0.) / (r + 18.));
}
vec3 film(vec3 c) {
  c *= .74; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}
vec3 turn(vec3 p) { vec2 d = p.xy - uPole.xy; return vec3(uPole.xy + vec2(d.x * uPole.z - d.y * uPole.w, d.x * uPole.w + d.y * uPole.z), p.z); }
/** 0 where the words of the page stand, 1 a little way off: no grain comes down behind them */
uniform vec4 uKeep; // left, bottom, right, top, in the picture from −1 to 1
float kept(vec3 p) { vec4 c = uM * vec4(p, 1.); vec2 d = max(uKeep.xy - c.xy / c.w, c.xy / c.w - uKeep.zw); return smoothstep(.0, .05, max(d.x, d.y)); }
vec3 turnN(vec3 n) { return vec3(n.x * uPole.z - n.y * uPole.w, n.x * uPole.w + n.y * uPole.z, n.z); }
`;

export const FULL = `#version 300 es
in vec2 p; out vec2 v; void main() { v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
const LIME = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform vec4 uBox; // x0, y0, wide, high
uniform sampler2D uDust; // a number for every cell
float cell(ivec2 i) { return texelFetch(uDust, i & 255, 0).r; }
float vn(vec2 p) { vec2 f = fract(p); ivec2 i = ivec2(floor(p)); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(cell(i), cell(i + ivec2(1, 0)), f.x), mix(cell(i + ivec2(0, 1)), cell(i + 1), f.x), f.y); }
vec2 on(vec2 p) { return mat2(1.62, 1.18, -1.18, 1.62) * p + 5.7; }
float f2(vec2 p) { return (vn(p) + .52 * vn(on(p))) / 1.52; }
float f4(vec2 p) { float s = 0., a = 1.; for (int i = 0; i < 4; i++) { s += a * vn(p); p = on(p); a *= .52; } return s / 1.931; }
float f6(vec2 p) { float s = 0., a = 1.; for (int i = 0; i < 6; i++) { s += a * vn(p); p = on(p); a *= .52; } return s / 2.042; }
`;
/** how high the wash stands (two bytes), the sweeps of the brush, and where it has come off */
export const RELIEF = `${LIME}
/** sweeps of a wide brush, each its own way */
float sweep(vec2 p) {
  float s = 0., w = 0.;
  ivec2 g = ivec2(floor(p / vec2(3.6, 1.7)));
  for (int k = 0; k < 9; k++) {
    ivec2 c = g + ivec2(k % 3, k / 3) - 1; vec2 h = vec2(cell(c + 31), cell(c * 3 + 97)), d = p - (vec2(c) + .5 + (h - .5) * .7) * vec2(3.6, 1.7);
    float a = (h.x - .5) * 1.5, ca = cos(a), sa = sin(a); d = vec2(d.x * ca + d.y * sa, -d.x * sa + d.y * ca);
    d.y += .09 * d.x * d.x * (h.y - .5);
    float q = smoothstep(2.6, 1.4, abs(d.x)) * smoothstep(.95, .70, abs(d.y)) * (.4 + h.y);
    s += q * (f2(vec2(d.x * .32 + h.x * 40., d.y * 11. + h.y * 30.)) - .5); w += q;
  }
  return s / max(w, .5);
}
void main() {
  vec2 p = uBox.xy + v * uBox.zw;
  float low = smoothstep(-4.6, -6.7, p.y) * .24, right = smoothstep(47., 54., p.x) * .12, up = smoothstep(-5.0, -2.6, p.y) * .10 + smoothstep(-3., -1., p.y) * .10;
  float f = f6(p * .52 + 11.) + .10 * f4(p * 2.3) - .785 + low + right - up, s = sweep(p);
  float lime = .050 * (f4(p * .55) - .5) + .030 * s + .006 * f2(p * 11.), mud = -.055 + .050 * f6(p * 2.6 + 4.) + .020 * f2(p * 12.);
  float h = clamp(mix(lime, mud, smoothstep(.0, .012, f)) * 5. + .5, 0., 1.) * 255.;
  o = vec4(floor(h) / 255., fract(h), s + .5, clamp(f * 4. + .5, 0., 1.));
}`;
/** the wall once, into a picture: limewash over mud and straw */
export const PLASTER = `${LIME}
uniform sampler2D uRelief;
float high(ivec2 i) { vec2 q = texelFetch(uRelief, clamp(i, ivec2(0), textureSize(uRelief, 0) - 1), 0).rg; return (q.r + q.g / 255. - .5) / 5.; }
void main() {
  vec2 p = uBox.xy + v * uBox.zw; ivec2 at = ivec2(gl_FragCoord.xy); float e = uBox.z / float(textureSize(uRelief, 0).x);
  float h = high(at); vec3 n = normalize(vec3(-(high(at + ivec2(1, 0)) - h) / e * .85, -(high(at + ivec2(0, 1)) - h) / e * .85, 1.));
  vec4 q = texelFetch(uRelief, at, 0); float s = texelFetch(uRelief, (at + ivec2(1700, 420)) % textureSize(uRelief, 0), 0).b - .5, f = (q.a - .5) / 4., on_ = smoothstep(0., .010, f);
  float a = f4(p * .22 + 2.), b = f4(p * 1.3 + 8.);
  vec3 lime = mix(vec3(.76, .735, .665), vec3(.86, .84, .785), smoothstep(.36, .64, a));
  lime *= 1. + .20 * s + .09 * (b - .5);
  lime = mix(lime, vec3(.74, .685, .565), smoothstep(.54, .80, f6(p * .5 + 31.)) * .55);
  lime = mix(lime, vec3(.66, .62, .53), smoothstep(.60, .80, f4(vec2(p.x * 1.7, p.y * .09 + 3.))) * smoothstep(-2., 12., p.y) * .32);
  lime = mix(lime, vec3(.62, .52, .38), smoothstep(-.10, .0, f) * .35);             // where the wash is thin the mud shows through
  lime *= 1. - .42 * smoothstep(.0045, .0, abs(f4(p * .42 + 17.) - .5)) * smoothstep(.55, .72, f2(p * .16 + 40.));
  vec3 mud = mix(vec3(.30, .205, .125), vec3(.47, .345, .220), f4(p * 1.7));
  // chopped straw in the mud
  for (int i = 0; i < 3; i++) {
    float k = float(i); vec2 z = p * (3.4 + k * 1.3) + k * 13.; ivec2 c = ivec2(floor(z)); float r = cell(c + i * 71), t = r * 6.283;
    vec2 d = fract(z) - .5 - (vec2(cell(c + 17), cell(c + 141)) - .5) * .5; d = vec2(d.x * cos(t) + d.y * sin(t), -d.x * sin(t) + d.y * cos(t));
    mud = mix(mud, vec3(.62, .49, .30) * (.8 + .4 * r), smoothstep(.035, .015, abs(d.y)) * smoothstep(.36, .30, abs(d.x)) * step(.45, r) * .85);
  }
  vec3 c = mix(lime, mud, on_);
  c *= 1. - .30 * smoothstep(-5.5, -6.7, p.y) * (.5 + b);                              // splashed by the rain
  float shade = max(dot(n, vec3(-.52, .56, .646)), 0.) / .646;
  o = vec4(sqrt(c * mix(1., shade, .92) * .92), 1.);
}`;

export const BACK_V = `${HEAD}
in vec2 p;
uniform vec3 uR, uU, uF; // the picture plane
out vec3 d;
void main() { d = uF + uR * p.x + uU * p.y; gl_Position = vec4(p, .99999, 1.); }`;
export const BACK = `${HEAD}${LIGHT}
in vec3 d; out vec4 o;
uniform sampler2D uWall, uShade;
uniform vec4 uBox, uWin; // the plaster picture; the part of the wall the shadows were drawn for
uniform vec2 uStaff[2];
float dark(vec2 w) { vec2 q = (w - uWin.xy) / uWin.zw; return textureLod(uShade, q, 0.).r * step(0., q.x) * step(q.x, 1.) * step(0., q.y) * smoothstep(1., .86, q.y); }
void main() {
  float t = (WALL - uEye.z) / d.z; vec3 p = uEye + d * t;
  float fl = (FLOOR - uEye.y) / d.y, lod = max(0., log2(length(vec2(dFdx(p.x), dFdy(p.y))) * 93.)); vec3 c;
  if (p.y > FLOOR) {
    // above the picture of the wall its clean part again and again, to and fro
    float up = mod(max(p.y - 14., 0.), 32.), wy = p.y > 14. ? (up < 16. ? 14. - up : up - 18.) : p.y;
    vec3 a = textureLod(uWall, (vec2(p.x, wy) - uBox.xy) / uBox.zw, lod - .5).rgb; a *= a;
    a *= .985 + .05 * (vnoise(p.xy * 46.) - .5) + .06 * (vnoise(p.xy * vec2(9., 60.)) - .5);
    float s = dark(p.xy), lit = (1. - s) * leaves(p.xy);
    // what stands close to the wall also keeps the sky from it
    float near = smoothstep(2.4, .2, abs(p.y + .9)) * smoothstep(15.6, 17.2, p.x) * smoothstep(50.4, 48.6, p.x);
    vec3 e = sun() * .646 * lit + sky(vec3(0., .1, 1.)) * (1. - .34 * near) * (.90 + .10 * smoothstep(-6.7, -3.6, p.y));
    c = a * (e + lamp(p, vec3(0., 0., 1.)));
    c *= 1. - .35 * smoothstep(.5, 0., p.y - FLOOR);
  } else {
    p = uEye + d * fl; vec2 q = p.xz;
    float g = fbm(q * 1.1), h = fbm(q * 5. + 3.);
    vec3 a = mix(vec3(.185, .135, .092), vec3(.315, .245, .172), smoothstep(.15, .85, g * .75 + h * .25));
    a *= .80 + .24 * h + .16 * vnoise(q * 14.) * smoothstep(.45, .6, h); a *= 1. - .3 * smoothstep(.012, .0, abs(fbm(q * .7 + 5.) - .5)) * smoothstep(.45, .6, g); a = mix(a, vec3(.46, .38, .26), smoothstep(.66, .78, vnoise(vec2(q.x * 5. + q.y * 9., q.y * 34. - q.x * 12.))) * .5);
    float s = 0.;
    for (int i = 0; i < 2; i++) { vec2 r = q - vec2(uStaff[i].x, .1); float along = dot(r, normalize(-SUN.xz)), off = abs(dot(r, normalize(vec2(-SUN.z, SUN.x)))); s = max(s, uStaff[i].y * smoothstep(.34, .16, off) * smoothstep(-.1, .1, along)); s = max(s, uStaff[i].y * smoothstep(.5, .0, length(r)) * .8); }
    float lit = (1. - s) * leaves(flung(p));
    vec3 e = sun() * SUN.y * lit + sky(vec3(0., 1., 0.)) * (.62 + .38 * smoothstep(WALL, WALL + 1.6, p.z));
    c = a * (e + lamp(p, vec3(0., 1., 0.)));
  }
  o = vec4(film(c), 1.);
}`;

/** by day letters and charcoal darken what is there; after dark they are in lime and chalk, and cover it */
export const PAINT_V = `${HEAD}
in vec2 q; uniform vec2 uAt[4]; out vec2 v; out vec2 w;
void main() { v = q; w = mix(mix(uAt[0], uAt[1], q.x), mix(uAt[2], uAt[3], q.x), q.y); gl_Position = uM * vec4(w, WALL + .002, 1.); }`;
export const PAINT = `${HEAD}${LIGHT}
in vec2 v; in vec2 w; out vec4 o;
uniform sampler2D uWords, uWall; uniform vec4 uBox; uniform vec2 uWipe; uniform vec3 uInk;
void main() {
  float m = textureLod(uWords, vec2(v.x, 1. - v.y), 0.).r;
  if (m < .004) discard;
  // laid on with a brush: thin where it ran dry, missing the pits in the plaster
  float dry = fbm(vec2(w.x * .8, w.y * 9.)), pit = fbm(w * 6.);
  float edge = v.x + .035 * (vnoise(vec2(3., w.y * 7.)) - .5) + .02 * (vnoise(w * vec2(2., 30.)) - .5);
  float on = smoothstep(uWipe.x, uWipe.x - .02, edge), off = smoothstep(uWipe.y, uWipe.y - .03, edge);
  float k = m * on * (.93 - .30 * smoothstep(.56, .78, dry) - .34 * smoothstep(.60, .76, pit)) * (1. - .955 * off);
  o = uNight > .5 ? vec4(uInk * k, k) : vec4(mix(vec3(1.), uInk, k), 1.);
}`;
export const COAL_V = `${HEAD}
in vec3 q; in vec2 a; out vec3 v;
void main() { v = vec3(a, q.z); gl_Position = uM * vec4(q.xy, WALL + .004, 1.); }`;
export const COAL = `${HEAD}${LIGHT}
in vec3 v; out vec4 o; uniform float uYear; uniform vec3 uInk;
void main() {
  if (v.z > uYear) discard;
  float k = smoothstep(1., .35, abs(v.y)) * (.62 + .5 * vnoise(v.xy * vec2(26., 3.)) - .55 * smoothstep(.55, .8, vnoise(v.xy * vec2(60., 7.) + 9.)));
  k = clamp(k, 0., .92); o = uNight > .5 ? vec4(uInk * k, k) : vec4(mix(vec3(1.), uInk, k), 1.);
}`;

/** everything that throws a shadow, laid flat on the wall along the light */
export const CAST_V = `${HEAD}${LIGHT}
in vec3 q; uniform vec4 uWin; uniform float uFixed;
void main() { vec3 p = uFixed > .5 ? q : turn(q); vec2 w = (flung(p) - uWin.xy) / uWin.zw; gl_Position = vec4(w * 2. - 1., 0., 1.); gl_PointSize = 1.; }`;
export const DOTS_V = `${HEAD}${LIGHT}
in vec3 aP; in vec3 aQ; uniform vec4 uWin; uniform float uDot;
void main() { vec2 f = flung(turn(aP)), w = (f - uWin.xy) / uWin.zw; gl_Position = vec4(aQ.z < 0. && kept(vec3(f, WALL)) < 1. ? vec2(3.) : w * 2. - 1., 0., 1.); gl_PointSize = uDot; }`;
export const BLACK = `#version 300 es
precision mediump float; out vec4 o; void main() { o = vec4(1.); }`;
export const BLUR = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uT; uniform vec2 uStep;
void main() { float s = texture(uT, v).r * .204; vec2 d = uStep;
  s += (texture(uT, v + d * 1.41).r + texture(uT, v - d * 1.41).r) * .304 + (texture(uT, v + d * 3.29).r + texture(uT, v - d * 3.29).r) * .094;
  o = vec4(s); }`;

// ---------------------------------------------------------------- bamboo
export const POLE_V = `${HEAD}${LIGHT}
in vec3 q; in vec3 n; in vec3 a; // a: along, across (0 the outer edge at the back … 1 at the front), which face
out vec3 vP, vN, vA, vO;
void main() { vec3 p = turn(q); vP = p; vN = turnN(n); vA = a; vO = q; gl_Position = uM * vec4(p, 1.); }`;
export const POLE = `${HEAD}${LIGHT}
in vec3 vP, vN, vA, vO; out vec4 o;
uniform sampler2D uTop, uMark; uniform vec4 uNode[8];
float node(float x, out float side) { float m = 9.; side = 0.; for (int i = 0; i < 8; i++) { float d = x - uNode[i].x; if (abs(d) < abs(m)) { m = d; side = float(i); } } return m; }
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP);
  float x = vA.x, y = vA.y, face = vA.z, side, d = node(x, side);
  float fib = fbm(vec2(x * .9, y * 90.)), fine = vnoise(vec2(x * 4., y * 420.)), big = fbm(vec2(x * .35 + side * 3., y * 3.));
  vec3 a; float gloss, ao = 1.;
  if (face < .5) {                                             // the skin
    a = mix(vec3(.44, .275, .075), vec3(.60, .405, .135), smoothstep(.3, .7, big));
    a = mix(a, vec3(.33, .285, .075), smoothstep(.48, .75, fbm(vec2(x * .22 + 9., y * 1.2))) * .7);
    a *= .86 + .26 * fib + .08 * (fine - .5);
    a = mix(a, vec3(.66, .58, .40), smoothstep(.36, .05, -d) * step(d, 0.) * .55 * (.6 + .6 * fib));   // bloom under a node
    a *= 1. - .60 * smoothstep(.055, .012, abs(d)) ;
    a = mix(a, vec3(.40, .235, .09), smoothstep(.60, .80, fbm(vec2(x * 1.3 + 3., y * 9.))) * .35);
    // burnt in with an iron
    vec2 u = vec2((vO.x - 16.2) / 33.2, (y * .7854 - .035) / .64);
    if (u.y > 0. && u.y < 1.) { float k = texture(uMark, u).r; a = mix(a, vec3(.035, .018, .010), k * (.80 + .3 * fib)); }
    gloss = .22; ao = .62 + .38 * smoothstep(-1.05, -.2, vO.y);
  } else if (face < 1.5) {                                     // where it was split
    a = mix(vec3(.50, .36, .19), vec3(.68, .53, .32), fib); a *= .82 + .3 * vnoise(vec2(x * 7., y * 300.)); gloss = .5;
  } else {                                                     // the hollow
    a = mix(vec3(.50, .37, .20), vec3(.64, .51, .31), fib * .7 + big * .3); a *= 1. - .45 * smoothstep(.10, .02, abs(d)); gloss = .5;
    float top = texture(uTop, vec2((x - 16.2) / 33.2, .5)).r;
    ao = mix(.45, 1., smoothstep(-.85, .05, vO.y)) * (1. - .5 * smoothstep(.30, .0, vO.y - top) * step(-.80, top));
  }
  N = normalize(N + vec3(0., (fib - .5) * .10, 0.));
  float lit = leaves(flung(vP)), nl = max(dot(N, SUN), 0.);
  if (face > 1.5) lit *= smoothstep(-.12, .10, vO.y + (1.5 - vO.z) * .969 + .02);
  vec3 H = normalize(SUN + V); float nh = max(dot(N, H), 0.), fr = pow(1. - max(dot(N, V), 0.), 5.);
  float sp = pow(nh, mix(160., 20., gloss)) * mix(1.7, .22, gloss);
  vec3 c = a * (sun() * nl * lit + sky(N) * ao + lamp(vP, N)) + sun() * sp * lit * .35 + sky(reflect(-V, N)) * (.045 + .42 * fr) * (1. - gloss) * ao;
  o = vec4(film(c), 1.);
}`;

// ---------------------------------------------------------------- the pad and the staff
export const REST_V = `${HEAD}${LIGHT}
in vec3 q; in vec3 n; in vec3 a; uniform vec3 uRest; uniform vec2 uFoot; // where the pad is; the foot of the staff from there
out vec3 vP, vN, vA;
void main() {
  vec3 p = q; float k = clamp(a.z - 1., 0., 1.);
  if (a.z < .5) { float c = uPole.z, s = uPole.w * .8; vec2 d = p.xy - vec2(0., uPole.y); p.xy = vec2(0., uPole.y) + vec2(d.x * c - d.y * s, d.x * s + d.y * c); }
  p += uRest + vec3(uFoot * k, 0.); vP = p; vN = n; vA = a; gl_Position = uM * vec4(p, 1.);
}`;
export const REST = `${HEAD}${LIGHT}
in vec3 vP, vN, vA; out vec4 o; uniform vec3 uDye; uniform float uFade;
void main() {
  if (uFade < 1. && hash2(gl_FragCoord.xy) > uFade) discard;
  vec3 N = normalize(vN), V = normalize(uEye - vP), a; float rough = 1., ao = 1.;
  if (vA.z < .5) {                                             // quilted cotton
    vec2 t = vA.xy * vec2(1., 1.); float wx = sin(t.x * 150.), wy = sin(t.y * 150.);
    float weave = .5 + .25 * wx * wy, f = fbm(t * 3.);
    a = uDye * (.66 + .40 * weave + .60 * (f - .4)); a = mix(a, vec3(.115, .145, .195), smoothstep(.48, .74, fbm(t * 2.6 + 4.)) * .55);
    float row = abs(fract(t.y * 6.5 + .5) - .5) / 6.5, dash = step(.36, fract(t.x * 7. + floor(t.y * 6.5 + .5) * .5));
    float st = smoothstep(.016, .008, row) * dash; a = mix(a, vec3(.62, .60, .53), st * .85);
    N = normalize(N + vec3(wx * .05, (fract(t.y * 6.5) - .5) * -.36, wy * .03));
    ao = .55 + .45 * smoothstep(-.62, -.05, vA.x * 0. + (vP.y - uPole.y));
  } else {                                                     // a stick worn by hands
    float g = fbm(vec2(vA.x * 7., vA.y * .7)), k = vnoise(vec2(vA.x * 40., vA.y * 1.6));
    a = mix(vec3(.13, .072, .037), vec3(.34, .215, .12), g); a *= .8 + .35 * k; rough = .5;
    N = normalize(N + vec3((g - .5) * .4, 0., (k - .5) * .3)); ao = .45 + .55 * smoothstep(-.3, -1.6, vP.y - uPole.y);
  }
  float lit = leaves(flung(vP)); lit *= smoothstep(-.02, -.55 - 1.1 * max(vP.z, 0.) * 0. , (vP.y - uPole.y) + (vA.z < .5 ? -.34 : .55) );
  float nl = max(dot(N, SUN), 0.); vec3 H = normalize(SUN + V);
  vec3 c = a * (sun() * nl * lit + sky(N) * ao + lamp(vP, N)) + sun() * pow(max(dot(N, H), 0.), 28.) * .10 * lit * (1. - rough);
  o = vec4(film(c), 1.);
}`;

// ---------------------------------------------------------------- grain
/** under the kernels one sees, the rest of the heap in their shade */
export const BULK_V = `${HEAD}${LIGHT}
in vec2 q; uniform sampler2D uTop; out float vX; out vec2 vG;
void main() {
  float x = 16.2 + q.x * 33.2, h = texture(uTop, vec2(q.x, .5)).r, D = .82, W = 1.5, t = h > 0. ? h - .17 : h - .12;
  float w = h > 0. ? W * mix(.97, .90, clamp(h, 0., 1.)) : W * sqrt(max(t + D, 0.) / D), y = h > 0. ? t * (1. - q.y * q.y) : t;
  vX = t + D; vG = vec2(x, q.y * (w + max(h, 0.))); gl_Position = uM * vec4(turn(vec3(x, y, q.y * w)), 1.);
}`;
export const BULK = `${HEAD}${LIGHT}
in float vX; in vec2 vG; out vec4 o; void main() {
  if (vX < .03) discard;
  float n = vnoise(vG * vec2(9., 14.)) * .6 + vnoise(vG * vec2(21., 17.) + 5.) * .4;
  vec3 c = mix(vec3(.115, .060, .022), vec3(.40, .235, .075), smoothstep(.38, .66, n));
  o = vec4(film(c * (sky(vec3(0., .5, .8)) * .9 + uSunlight * .13)), 1.);
}`;

export const GRAIN_V = `${HEAD}${LIGHT}
in vec3 q;              // a point of a ball
in vec3 aP; in vec3 aQ; // where; seed, kind, how deep
uniform sampler2D uTop;
out vec3 vP, vN, vL, vO; out float vLit; flat out vec4 vQ;
void main() {
  float s = aQ.x, h1 = hash(s * 91.7), h2 = hash(s * 37.3 + 4.), h3 = hash(s * 71.1 + 9.);
  int k = int(aQ.y + .5);
  if (k > 3) k -= 4; vec3 r = k == 0 ? vec3(.104, .036, .030) : k == 1 ? vec3(.076, .040, .036) : k == 2 ? vec3(.066, .055, .031) : vec3(.045, .042, .040);
  r *= (.99 + .28 * h2) * (aQ.z < 0. ? kept(turn(aP)) : 1.);
  vec3 p = q;
  if (k == 0) p.yz *= 1. - .34 * abs(p.x * p.x * p.x);
  if (k == 1) { p.yz *= 1. - .16 * p.x * p.x; p.z -= .34 * exp(-p.y * p.y * 26.) * max(p.z, 0.); }
  if (k == 2) { p.y *= .80 + .24 * p.x; p.x = sign(p.x) * pow(abs(p.x), .80); p.z *= 1. - .34 * smoothstep(.2, 1., p.x) * (1. - abs(q.y)); }
  vec3 n = normalize(q / r);
  if (k == 1) n = normalize(n + vec3(0., sign(q.y) * -1.3 * exp(-q.y * q.y * 14.) * step(.0, q.z), 0.));
  p *= r;
  // it lies on the slope of the heap, turned as it fell
  vec2 t = textureLod(uTop, vec2((aP.x - 16.2) / 33.2, .5), 0.).rg; // how high the heap stands here, how steep
  vec3 up = normalize(vec3(-t.g, 1., max(t.r, 0.) * 2. * aP.z / 2.25)), e1 = normalize(cross(vec3(0., 0., 1.), up)) , e2 = cross(e1, up);
  float a = h1 * 6.283 + s * 3., b = (h3 - .5) * 1.0, c = h2 * 6.283;
  mat3 A = mat3(cos(a), 0., sin(a), 0., 1., 0., -sin(a), 0., cos(a)), B = mat3(cos(b), sin(b), 0., -sin(b), cos(b), 0., 0., 0., 1.), C = mat3(1., 0., 0., 0., cos(c), sin(c), 0., -sin(c), cos(c));
  mat3 R = mat3(e1, up, e2) * A * B * C;
  if (aQ.y > 3.5) R = A * B * C; vO = aP + R * p; vec3 w = aQ.y > 3.5 ? vO : turn(vO); if (aQ.y > 3.5) vO.y = 9.;
  vP = w; vN = aQ.y > 3.5 ? R * n : turnN(R * n); vL = q; vQ = vec4(hash(s * 53.1), float(k), max(aQ.z, 0.), hash(s * 17.7 + 2.));
  vLit = leaves(flung(w)); // soft, and a kernel is small: once for each corner will do
  gl_Position = uM * vec4(w, 1.);
}`;
export const GRAIN = `${HEAD}${LIGHT}
in vec3 vP, vN, vL, vO; in float vLit; flat in vec4 vQ; out vec4 o;
void main() {
  vec3 N = normalize(vN), V = normalize(uEye - vP), a; float h = vQ.x, k = vQ.y, h2 = vQ.w, shine = .3, through = .0;
  if (k < .5) {        // paddy rice in its husk
    float rib = abs(fract(atan(vL.z, vL.y) * 1.1 + .1) - .5);
    a = mix(vec3(.60, .385, .125), vec3(.80, .575, .245), h); a *= .80 + .30 * smoothstep(.0, .22, rib);
    a = mix(a, vec3(.50, .33, .12), smoothstep(.80, 1., abs(vL.x)) * .55); a = mix(a, vec3(.58, .54, .22), step(.95, h2) * .35); shine = .16; through = .10;
  } else if (k < 1.5) { // wheat
    a = mix(vec3(.47, .235, .085), vec3(.68, .39, .165), h); float cr = exp(-vL.y * vL.y * 60.) * step(0., vL.z);
    a *= 1. - .62 * cr; a = mix(a, vec3(.80, .60, .36), smoothstep(.72, .98, vL.x) * .55); shine = .34; through = .06;
  } else if (k < 2.5) { // maize
    a = mix(vec3(.80, .335, .018), vec3(.90, .475, .045), h); a = mix(a, vec3(.88, .69, .33), smoothstep(-.30, -1., vL.x) * .8);
    a = mix(a, vec3(.94, .66, .20), smoothstep(.75, 1., vL.x) * .4); shine = .62; through = .16;
  } else {             // beans, sorghum, millet and the rest
    a = h2 < .45 ? mix(vec3(.66, .50, .27), vec3(.74, .60, .36), h) : mix(vec3(.25, .075, .038), vec3(.40, .155, .07), h); shine = .40;
  }
  float ao = mix(1., .16, vQ.z * .92) , open = mix(.46, 1., smoothstep(-.80, .15, vO.y));
  float lit = vLit * mix(1., .30, vQ.z); lit *= smoothstep(-.16, .06, vO.y + (1.5 - vO.z) * .969);
  float nl = dot(N, SUN), wrap = max((nl + .22) / 1.22, 0.);
  vec3 H = normalize(SUN + V), E = sun() * lit; float rim = 1. - max(dot(N, V), 0.); rim *= rim;
  vec3 c = a * (E * mix(max(nl, 0.), wrap, .5) + sky(N) * ao * open + lamp(vP, N) * ao) + a * a * E * through * max(-nl, 0.);
  c += a * vec3(.60, .42, .20) * .20 * (1. - uNight) * ao;                         // light handed on by the grain around it
  c += E * pow(max(dot(N, H), 0.), 46.) * shine * .40 + sky(reflect(-V, N)) * (.03 + .25 * rim * rim) * shine * ao;
  o = vec4(film(c), 1.);
}`;
