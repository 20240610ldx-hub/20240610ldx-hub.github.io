/** Light and materials of the switchboard. Millimetres; x right, y up, z towards the reader, the jacks at z = 0.
 *  The jacks, lamps and name slips were rendered once for each light by itself (tools/switchboard/cell.py), so here they are only
 *  mixed; wood, cloth, metal and wall are lit with the same three lights: the room's lamps above (top), the sky in a
 *  window on the left (side) and the sun through that window (sun). Every operator's lamp adds its own. */
const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform mat4 uView;
uniform vec3 uEye;
uniform vec3 uTop, uSide, uSun;   // strength and colour of each light
uniform vec4 uPane;               // where the window's light falls: across, up; how wide the soft edge is; how much of the tree outside is in it
uniform vec4 uBox;                // what the shade and glow pictures cover: left, bottom, width, height
uniform vec4 uCase;               // the cabinet's outline on the wall: left, bottom, right, top
uniform vec2 uExp;                // exposure, warmth of the lamps
uniform float uTime;
`;
const LIGHT = `
const vec3 T = vec3(.1466, .7820, .6061), W = vec3(-.7960, .2587, .5472), S = vec3(-.6008, .5007, .6208);
uniform sampler2D uShade, uGlow, uNoise;
/** the sun comes through a window of twelve panes, past a tree that moves a little */
float panes(vec3 p) {
  vec3 a = normalize(cross(vec3(0., 1., 0.), S)), b = cross(S, a);
  vec2 q = vec2(dot(p, a), dot(p, b)) - uPane.xy, h = vec2(132., 158.), k = q / h, f = abs(fract(k) - .5) * h;
  vec2 o = abs(q) - vec2(h.x * 2., h.y * 1.5); float e = uPane.z, w = smoothstep(e, -e, o.x) * smoothstep(e, -e, o.y);
  if (w <= 0.) return 0.;
  w *= smoothstep(h.x * .5 - 6. + e, h.x * .5 - 6. - e, f.x) * smoothstep(h.y * .5 - 6. + e, h.y * .5 - 6. - e, f.y);
  if (uPane.w > 0.) {
    vec2 sway = vec2(sin(uTime * .53) + .5 * sin(uTime * 1.21 + 1.), .6 * sin(uTime * .71 + 2.));
    float l = textureLod(uNoise, q / 620. + sway * .0045, 1.).g * .62 + textureLod(uNoise, q / 430. + sway.yx * .0085 + .37, 0.).g * .38;
    w *= 1. - uPane.w * smoothstep(.50, .62, l + .16 * smoothstep(-200., 240., q.x * .7 + q.y) - .06);
  }
  return w;
}
vec2 shade(vec2 p) { return textureLod(uShade, (p - uBox.xy) / uBox.zw, 0.).rg; }
/** what the operators' lamps throw on something z in front of the board */
vec3 glow(vec3 p) { return textureLod(uGlow, (p.xy - uBox.xy) / uBox.zw, clamp(log2(1. + abs(p.z) / 14.), 0., 4.)).rgb * exp(-max(p.z, 0.) / 70.); }
float rect(vec3 r, vec3 c, vec3 a, vec3 b, vec2 h, float soft, float bars) {
  float d = dot(r, c); if (d <= .02) return 0.;
  vec2 q = vec2(dot(r, a), dot(r, b)) / d, e = (h - abs(q)) / soft;
  float w = smoothstep(-.5, .5, e.x) * smoothstep(-.5, .5, e.y) * (h.x / (h.x + soft * .5)) * (h.y / (h.y + soft * .5));
  if (bars > 0.) { vec2 f = abs(fract(q / h * vec2(1., 1.5) + vec2(.5, 0.)) - .5); w *= 1. - bars * .8 * max(smoothstep(.45, .49, f.x), smoothstep(.45, .49, f.y)); }
  return w;
}
vec3 mirror(vec3 r, float rough) {
  float soft = .03 + rough * 1.5, bars = 1. - smoothstep(.05, .30, rough);
  vec3 c = uTop * 43.8 * rect(r, T, vec3(.9718, 0., -.2358), vec3(-.1844, .6233, -.7600), vec2(.30, .14), soft, 0.);
  c += uSide * 22.5 * rect(r, W, vec3(.5665, 0., .8241), vec3(.2132, .9660, -.1465), vec2(.233, .35), soft, bars);
  float up = r.y * .5 + .5;
  return c + uTop * mix(.05, .42, up * up) + uSide * mix(.06, .32, up);
}
/** light off a surface: colour, roughness, metal; ao is how open it stands; s is what the cords leave of top and sun */
vec3 lit(vec3 p, vec3 n, vec3 col, float rough, float metal, float ao, vec2 s) {
  vec3 v = normalize(uEye - p); float nv = max(dot(n, v), .02);
  float ns = max(dot(n, S), 0.), sun = uSun.r > .002 && ns > 0. ? panes(p) * s.y : 0.;
  vec3 dif = uTop * (2.34 * max(0., dot(n, T) * .82 + .18) * s.x + .32 * (n.z * .4 + .6)) * ao + uSide * (2.34 * max(0., dot(n, W) * .84 + .16) * mix(1., s.y, .5) + .18) * ao + uSun * 1.08 * ns * sun;
  dif += glow(p) * (n.z < 0. ? 1. : .55) * ao;
  vec3 f0 = mix(vec3(.04), col, metal), fr = f0 + (max(vec3(1. - rough), f0) - f0) * pow(1. - nv, 5.);
  vec3 r = reflect(-v, n), spec = mirror(r, rough) * mix(ao, 1., .25) * s.x;
  if (sun > 0.) { vec3 h = normalize(v + S); float a = max(rough * rough, .003), nh = max(dot(n, h), 0.), d = nh * nh * (a * a - 1.) + 1.; spec += uSun * 3.4 * sun * ns * min(a * a / (3.1416 * d * d), 60.) * .25 / max(mix(ns * nv, 1., .3), .1); }
  spec += glow(p) * .6 * pow(max(0., -r.z), 2.);
  return col * (1. - metal) * dif + fr * spec;
}
/** plaster gives nothing back but colour */
vec3 matt(vec3 p, vec3 n, vec3 col, float ao, vec2 s) {
  float sun = uSun.r > .002 ? panes(p) * s.y : 0.;
  return col * ((uTop * (2.34 * (dot(n, T) * .82 + .18) * s.x + .32) + uSide * (2.34 * (dot(n, W) * .84 + .16) + .18)) * ao + uSun * 1.08 * dot(n, S) * sun);
}
vec3 film(vec3 x) { x *= uExp.x; return pow(clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.), vec3(1. / 2.2)); }
float h12(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 out_(vec3 c) { return vec4(film(max(c, 0.)) + (h12(gl_FragCoord.xy) - .5) / 255., 1.); }
`;

/** wood, metal, shelf, wall: one mesh. m: 0 mahogany, 1 brass, 2 hard rubber, 3 the shelf's covering, 4 wall, 5 steel, 6 shade, 7 cloth */
export const CASE_V = `${HEAD}
in vec3 p; in vec3 n; in vec2 uv; in vec2 m;
uniform vec3 uMove;
out vec3 vP; out vec3 vN; out vec2 vU; flat out vec2 vM;
void main() { vP = p + uMove; vN = n; vU = uv; vM = m; gl_Position = uView * vec4(vP, 1.); }`;
export const CASE = `${HEAD}${LIGHT}
in vec3 vP; in vec3 vN; in vec2 vU; flat in vec2 vM;
uniform sampler2D uWood;
uniform vec3 uWall, uFoot;   // the telephone's foot on the desk: across, out, 1 when it is there
out vec4 o;
float box(vec2 q, vec4 b) { vec2 c = (b.xy + b.zw) * .5, d = abs(q - c) - (b.zw - b.xy) * .5; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }
void main() {
  // the soft shade a box throws on the page: how far outside the box this is
  if (vM.x > 5.5 && vM.x < 6.5) { float d = max(0., 1. - length(vU)); o = vec4(0., 0., 0., .42 * d * d); return; }
  vec3 n = normalize(vN), p = vP, col; float rough = .3, metal = 0., ao = 1.; vec2 s = vec2(1.);
  if (vM.x < .5) {
    vec3 w = texture(uWood, vU / vec2(420., 150.)).rgb; w *= w; float l = dot(w, vec3(.3, .59, .11));
    // old shellac: brown rather than orange, darker where hands never reach
    col = mix(vec3(l) * vec3(1.28, .93, .66), w, .46) * .50;
    float g = texture(uNoise, vU / 160.).g, f = texture(uNoise, vU / vec2(46., 9.)).b;
    rough = .20 + .16 * g + .10 * (1. - smoothstep(.10, .24, w.r)); n = normalize(n + vec3(f - .5, g - .5, 0.) * .035);
    float pore = texture(uNoise, vU / vec2(74., 5.2)).b; col *= (.78 + .40 * g) * (1. - .42 * smoothstep(.60, .80, pore)); rough += .12 * smoothstep(.60, .80, pore);
    if (p.z < 40. && abs(n.z) > .5) s = shade(p.xy);
    if (uFoot.z > .5) { float d = length(p.xz - uFoot.xy); ao = mix(.22, 1., smoothstep(52., 118., d)); s = vec2(mix(.4, 1., smoothstep(60., 105., length(p.xz - uFoot.xy - vec2(0., 14.)))), smoothstep(62., 74., length(p.xz - uFoot.xy - vec2(26., -20.)))); }
  } else if (vM.x < 1.5) {
    float g = texture(uNoise, vU / 60.).b; col = mix(vec3(.60, .37, .13), vec3(.84, .60, .28), g); rough = .24 + .2 * g; metal = 1.;
  } else if (vM.x < 2.5) {
    float g = texture(uNoise, vU / 90.).g; col = vec3(.014, .012, .010) * (.8 + .5 * g); rough = .24 + .12 * g; if (p.z < 40.) s = shade(p.xy);
  } else if (vM.x > 6.5) {
    // the same leathercloth, stretched on a board
    float g = texture(uNoise, vU / 9.).r, k = texture(uNoise, vU / 140.).g, e = texture(uNoise, vU / 3.7).b;
    col = mix(vec3(.022, .040, .031), vec3(.036, .056, .043), k) * (.80 + .40 * g); rough = .62; n = normalize(n + vec3(g - .5, e - .5, 0.) * .30); s = shade(p.xy);
  } else if (vM.x > 4.5) { col = vec3(.60, .58, .54); rough = .2; metal = 1.;
  } else if (vM.x < 3.5) {
    // green leathercloth, rubbed paler where wrists have lain
    vec2 q = vU; float g = texture(uNoise, q / 9.).r, k = texture(uNoise, q / 140.).g, e = texture(uNoise, q / 3.7).b;
    col = mix(vec3(.020, .034, .027), vec3(.034, .050, .039), k); col *= .80 + .40 * g; rough = .50 - .10 * g - .06 * k;
    n = normalize(n + vec3(g - .5, 0., e - .5) * .30); ao = mix(.42, 1., smoothstep(0., 55., p.z));
  } else {
    float g = texture(uNoise, vU / 900.).g, f = texture(uNoise, vU / 70.).b, h = texture(uNoise, vU / 17.).r;
    col = uWall * (.94 + .10 * g + .05 * (f - .5) + .025 * (h - .5)); rough = .72; n = normalize(n + vec3(f - .5, h - .5, 0.) * .06);
    float d = box(p.xy, uCase); ao = mix(.62, 1., smoothstep(-6., 62., d));
    float a = box(p.xy + S.xy / S.z * 30., uCase), b = box(p.xy + S.xy / S.z * 12., uCase);
    s.y = smoothstep(-5., 9., min(a, b)); s.x = mix(.68, 1., smoothstep(-16., 46., box(p.xy + T.xy / T.z * 26., uCase)));
    o = out_(matt(p, n, col, ao, s)); return;
  }
  o = out_(lit(p, n, col, rough, metal, ao * vM.y, s));
}`;

/** a place on the board. i0: x, y, picture before, picture after; i1: how far changed, how brightly lit, seed; i2: lamps left, right, above */
export const CELL_V = `${HEAD}
in vec3 p; in vec4 i0; in vec4 i1; in vec4 i2;
out vec2 vU; out vec3 vP; flat out vec4 a0; flat out vec4 a1; flat out vec4 a2;
void main() {
  float flat_ = mix(step(4.5, i0.z), step(4.5, i0.w), smoothstep(.3, .7, i1.x));
  vec3 q = vec3(p.xy, p.z * (1. - flat_));
  vU = vec2(p.x / 12.7 + .5, .5 - p.y / 21.); vP = q + vec3(i0.xy, 0.); a0 = i0; a1 = i1; a2 = i2;
  gl_Position = uView * vec4(vP, 1.);
}`;
export const CELL = `${HEAD}${LIGHT}
in vec2 vU; in vec3 vP; flat in vec4 a0; flat in vec4 a1; flat in vec4 a2;
uniform sampler2D uC0, uC1, uC2, uC3, uC4;
out vec4 o;
vec3 open(vec3 c) { return c * c * (c * .3 + .7) * 4.; }
vec3 place(float k, vec2 s, float sun, float lod) {
  k = k > 5.5 ? 0. : k; vec2 uv = vec2((k + clamp(vU.x, .004, .996)) / 6., vU.y);
  vec3 t = open(textureLod(uC0, uv, lod).rgb), w = open(textureLod(uC1, uv, lod).rgb), u = sun > 0. ? open(textureLod(uC2, uv, lod).rgb) : vec3(0.);
  vec3 g = a1.y > 0. ? textureLod(uC3, uv, lod).rgb : vec3(0.), n = textureLod(uC4, uv, lod).rgb;
  g = g * g * g * 2.; n = n * n * n * .5;
  vec3 c = t * uTop * s.x + w * uSide * mix(1., s.y, .5) + u * uSun * sun;
  // glass over a lamp that is out is grey: there is a dark hole behind it
  vec2 q = vec2((vU.x - .5) * 12.7, (.5 - vU.y) * 21. + 2.95); if (k < 4.5) c *= mix(1., mix(.22, 1., a1.y), smoothstep(3.15, 2.95, length(q)));
  if (q.y < -4.2) c *= .62;   // the slips have yellowed
  c += g * a1.y * uExp.y + dot(n, a2.xyz) * vec3(1., .70, .40) * uExp.y;
  return c;
}
void main() {
  vec2 s = shade(vP.xy), px = vec2(textureSize(uC0, 0)) * vec2(1. / 6., 1.), dx = dFdx(vU) * px, dy = dFdy(vU) * px;
  float sun = uSun.r > .002 ? panes(vP) * s.y : 0., t = a1.x, lod = .5 * log2(max(1., max(dot(dx, dx), dot(dy, dy)))) - .3;
  vec3 c = place(t < .5 ? a0.z : a0.w, s, sun, lod);
  if (t > .02 && t < .98) c = mix(place(a0.z, s, sun, lod), place(a0.w, s, sun, lod), smoothstep(.1, .9, t));
  // a jack and no lamp; and a jack with a peg driven into it, which shades the lamp below
  vec2 q = vec2((vU.x - .5) * 12.7, (.5 - vU.y) * 21. + 2.95);
  if (max(a0.z, a0.w) > 5.5) c = mix(c, place(5., s, sun, lod), smoothstep(4.3, 3.9, length(q)) * (t < .5 ? step(5.5, a0.z) : step(5.5, a0.w)));
  if (a1.z > 0.) c *= 1. - .72 * a1.z * smoothstep(8.2, 4.2, length(q - vec2(.9, 6.2)));
  // seen aslant the rubber is a dark mirror
  vec3 v = normalize(uEye - vP); float f = pow(1. - max(v.z, 0.), 5.);
  c += mirror(reflect(-v, vec3(0., 0., 1.)), .3) * f * .5;
  c += glow(vec3(vP.xy, 2.)) * vec3(.020, .017, .014);
  o = out_(c);
}`;

/** a plug. y runs from the cord's end to the tip, 66 long */
export const PLUG_V = `${HEAD}
in vec3 p; in vec3 n; in vec4 i0; in vec4 i1; in vec4 i2;   // place, how lit; direction, turn; colour
out vec3 vP; out vec3 vN; out vec3 vL; flat out vec4 vC;
void main() {
  vec3 d = normalize(i1.xyz), a = normalize(cross(d, vec3(.31, .17, .93))), b = cross(a, d);
  mat3 m = mat3(a, d, b); vP = i0.xyz + m * p * (i0.w > 0. ? i0.w : 1.); vN = m * n; vL = p; vC = i2; gl_Position = uView * vec4(vP, 1.);
}`;
export const PLUG = `${HEAD}${LIGHT}
in vec3 vP; in vec3 vN; in vec3 vL; flat in vec4 vC;
out vec4 o;
void main() {
  vec3 n = normalize(vN), col; float y = vL.y, rough, metal = 0., ao = 1.;
  float a = atan(vL.z, vL.x), g = texture(uNoise, vec2(a * .8, y / 40.)).b, f = texture(uNoise, vec2(a * .32, y / 160.)).g;
  if (vC.w > .5) { col = vC.rgb * (.55 + .70 * f); rough = .40 + .18 * g; ao = mix(.45, 1., smoothstep(0., 5., y)); }
  else if (y < 34.2) {
    // vulcanised fibre: dull, handled dark in the middle, rubbed pale at both ends
    float worn = smoothstep(.45, .75, texture(uNoise, vec2(a * .8, y / 8.)).g * .5 + f * .5 + .22 * smoothstep(9., 5.6, y) + .22 * smoothstep(29., 33., y)), scratch = smoothstep(.70, .82, texture(uNoise, vec2(a * 1.9, y / 210.)).b);
    col = vC.rgb * (.55 + .60 * f); col = mix(col, col * 1.5 + vec3(.022, .018, .014), worn * .5 + scratch * .22); rough = .40 + .22 * g + .10 * worn; if (y < 5.) { col = vec3(.05, .042, .034); rough = .7; } }
  else if (abs(y - 52.4) < .75) { col = vec3(.02); rough = .35; }
  else { col = mix(vec3(.50, .33, .14), vec3(.86, .67, .38), smoothstep(.25, .75, g * .6 + f * .4)); rough = .19 + .24 * g; metal = 1.; }
  vec2 s = vP.z < 16. ? shade(vP.xy) : vec2(1.);
  o = out_(lit(vP, n, col, rough, metal, ao, s));
}`;

/** a cord. t: along it, round it. c0..c3: the curve; w: colours */
export const CORD_V = `${HEAD}
in vec2 t; in vec4 c0; in vec4 c1; in vec4 c2; in vec4 c3; in vec4 w;   // c0.w radius, c1.w length, c2.w turn of the braid, c3.w strength
uniform vec4 uCast;   // 0: seen; else the light it is seen from: dx, dy for each mm off the board, softness, which channel
out vec3 vP; out vec3 vN; out vec3 vT; out vec2 vU; flat out vec4 vW; out vec3 vS;
void main() {
  float s = t.x, r = 1. - s;
  vec3 P = r * r * r * c0.xyz + 3. * r * r * s * c1.xyz + 3. * r * s * s * c2.xyz + s * s * s * c3.xyz;
  vec3 D = normalize(3. * r * r * (c1.xyz - c0.xyz) + 6. * r * s * (c2.xyz - c1.xyz) + 3. * s * s * (c3.xyz - c2.xyz) + vec3(0., 1e-4, 0.));
  vW = w; vT = D;
  if (uCast.w > .5) {
    vec2 q = P.xy - uCast.xy * max(P.z, 0.); vec2 d = normalize(D.xy - uCast.xy * D.z + vec2(1e-5)); float wide = c0.w + 1. + uCast.z * max(P.z, 0.);
    q += vec2(-d.y, d.x) * (t.y * 2. - 1.) * wide * 1.6;
    vS = vec3(t.y * 2. - 1., c0.w / wide * c3.w, step(0., P.z));
    vec2 u = (q - uBox.xy) / uBox.zw; gl_Position = vec4(u * 2. - 1., 0., 1.); return;
  }
  vec3 A = normalize(cross(D, vec3(1., .02, .13))), B = cross(D, A); float a = t.y * 6.28318;
  vN = A * cos(a) + B * sin(a); vP = P + vN * c0.w; vU = vec2(t.y, s * c1.w / 18.2 + c2.w); vS = vec3(0.);
  gl_Position = uView * vec4(vP, 1.);
}`;
export const CORD = `${HEAD}${LIGHT}
in vec3 vP; in vec3 vN; in vec3 vT; in vec2 vU; flat in vec4 vW; in vec3 vS;
uniform vec4 uCast;
uniform sampler2D uBraid;
out vec4 o;
void main() {
  if (uCast.w > .5) { float x = vS.x, k = exp(-x * x * 2.9) * vS.y * 1.15 * vS.z; o = uCast.w < 1.5 ? vec4(1. - min(k, .8), 1., 1., 1.) : vec4(1., 1. - min(k, .92), 1., 1.); return; }
  vec4 b = texture(uBraid, vec2(vU.x * 1., vU.y)); vec3 N = normalize(vN), Tn = normalize(vT), B = cross(N, Tn);
  vec2 g = (b.rg - .5) * 2.; vec3 n = normalize(N - (B * g.x + Tn * g.y) * .95);
  vec3 one = vW.rgb, two = vW.w < .5 ? vec3(.42, .045, .03) : vW.w < 1.5 ? vec3(.10, .13, .07) : vec3(.05, .045, .04);
  vec3 col = mix(one, two, smoothstep(.62, .92, b.a)) * mix(.34, 1.06, pow(b.b, 1.3));
  vec2 s = vP.z < 9. ? shade(vP.xy) : vec2(1.); vec3 v = normalize(uEye - vP);
  vec3 c = lit(vP, n, col, .85, 0., mix(.45, 1., b.b), s);
  c += col * pow(1. - max(dot(N, v), 0.), 3.) * (uTop * .5 + uSide * .45) * .6;   // loose cotton at the edge
  o = out_(c);
}`;

/** the dial of the telephone: a finger wheel with ten holes 4.6 mm above a plate with the figures on it. The square it is
 *  drawn on lies in the plane of the wheel; what is seen through the holes is found by following the eye down to the plate. */
export const DIAL_V = `${HEAD}
in vec2 p;
uniform vec3 uC, uR, uU, uN;
out vec3 vP; out vec2 vL;
void main() { vL = p * 48.; vP = uC + uR * vL.x + uU * vL.y + uN * 4.6; gl_Position = uView * vec4(vP, 1.); }`;
export const DIAL = `${HEAD}${LIGHT}
in vec3 vP; in vec2 vL;
uniform vec3 uC, uR, uU, uN;
uniform float uTurn;      // radians, clockwise
uniform float uHot;       // the hole under the finger, -1 none
uniform sampler2D uFace;
out vec4 o;
const float STEP = .46542, FIRST = 1.0472;
/** distance outside the metal of the wheel (negative on it), and which way is out */
vec3 wheel(vec2 q) {
  float r = length(q), d = r - 38.; vec2 n = q / max(r, 1e-3);
  float c = cos(uTurn), s = sin(uTurn); vec2 w = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  float a = atan(w.y, w.x), k = clamp(floor((mod(a - FIRST + STEP * .5, 6.28318)) / STEP), 0., 9.), t = FIRST + k * STEP;
  vec2 h = vec2(cos(t), sin(t)) * 27.6, e = w - h; float l = length(e), dh = 5.75 - l;
  if (dh > d) { d = dh; vec2 m = -e / max(l, 1e-3); n = vec2(c * m.x + s * m.y, -s * m.x + c * m.y); }
  return vec3(d, n);
}
vec3 out3(vec2 v, float z) { return uR * v.x + uU * v.y + uN * z; }
void main() {
  vec3 v = normalize(uEye - vP); vec2 tilt = vec2(dot(v, uR), dot(v, uU)) / max(dot(v, uN), .1);
  float r = length(vL), aa = fwidth(vL.x) * .7;
  if (r > 43.6) discard;
  vec3 Ll = vec3(dot(T, uR), dot(T, uU), dot(T, uN)), Sl = vec3(dot(S, uR), dot(S, uU), dot(S, uN));
  // the plate, enamelled, with the figures fired into it
  vec2 q = vL - tilt * 4.6; vec3 f = texture(uFace, q / 88. * vec2(1., -1.) + .5).rgb;
  float g = texture(uNoise, q / 30.).b, st = smoothstep(-.4, 1.6, wheel(q + Ll.xy / Ll.z * 4.6).x), ss = smoothstep(-.35, .35, wheel(q + Sl.xy / max(Sl.z, .2) * 4.6).x);
  float open = smoothstep(-3.5, 3., wheel(q).x); f = mix(f, vec3(.17), smoothstep(38.7, 39.2, length(q)));
  vec3 P = uC + out3(q, 0.);
  vec3 w = wheel(vL); float on = smoothstep(aa, -aa, w.x);
  vec3 c = on > .99 ? vec3(0.) : lit(P, normalize(out3((vec2(g, texture(uNoise, q / 30. + .4).b) - .5) * .02, 1.)), f * f * .93, .16, 0., mix(.30, 1., open), vec2(mix(.25, 1., st), ss));
  // the wheel, turned metal, rounded at every edge
  if (on > 0.) {
    float bev = clamp(1. + w.x / 1.1, 0., 1.), turn = texture(uNoise, vec2(r / 7., .3)).b, wear = texture(uNoise, vL / 60.).g;
    vec2 rad = vL / max(r, 1e-3); vec3 n = normalize(out3(w.yz * bev * bev * 1.1 + rad * (turn - .5) * .10, 1.));
    vec3 col = mix(vec3(.60, .575, .53), vec3(.74, .71, .66), wear); float rough = .24 + .10 * turn;
    float cap = smoothstep(aa, -aa, r - 13.2), rim = smoothstep(1.1, 0., abs(r - 14.2));
    n = normalize(n + out3(rad * rim * sign(r - 14.2) * .7, 0.));
    vec3 card = texture(uFace, vL / 88. * vec2(1., -1.) + .5).rgb, m = cap > .5 ? lit(vP, uN, card * card * .9, .4, 0., 1., vec2(1.)) : lit(vP, n, col, rough, 1., .9, vec2(1.));
    c = mix(c, m, on);
  }
  // the stop
  vec2 sd = vec2(cos(-.42), sin(-.42)), sp = vL - sd * 34.; float al = clamp(dot(sp, sd), -9., 9.), dd = length(sp - sd * al) - 2.1;
  float sh = smoothstep(2.4, -1., length(sp + Ll.xy * 2.4 - sd * clamp(dot(sp + Ll.xy * 2.4, sd), -9., 9.)) - 2.1);
  c *= 1. - .45 * sh;
  if (dd < aa) { vec2 nn = (sp - sd * al) / 2.1; vec3 n = normalize(out3(nn, sqrt(max(.02, 1. - dot(nn, nn))))); c = mix(c, lit(vP, n, vec3(.72, .69, .64), .2, 1., 1., vec2(1.)), smoothstep(aa, -aa, dd)); }
  o = out_(c);
}`;
