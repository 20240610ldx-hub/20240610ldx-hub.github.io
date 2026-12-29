/** The four things drawn for the row of cylinders: the hills, the stone, the glass with what is in it, the rain.
 *  Lengths along the row are metres; `p` and everything in uBg are CSS pixels from the top left. */
const HEAD = `#version 300 es
precision highp float;
uniform vec2 uSize;   // CSS px
uniform float uPx;    // device px to a CSS px
uniform vec4 uCam;    // metres at the screen's left edge, px a metre, CSS px of the ledge line, tilt
uniform vec4 uBg;     // the picture of the hills: left, top, width, height
uniform vec4 uNow;    // terraces, plants, storm, night
uniform float uTime;
uniform vec2 uFlow;   // how far the stirred water has drifted, metres
`;
const SCENE = `
uniform sampler2D uA, uB, uC, uK, uN, uL;
uniform vec2 uHave;   // the second and third pictures have come
const vec3 LUM = vec3(.3, .59, .11);
float grain(vec2 p) { return textureLod(uN, p, 0.).r; }
vec3 weather(vec3 c, float far, vec2 uv) {
  float storm = uNow.z, night = uNow.w;
  if (storm > .001) {
    float sky = step(.95, far);
    vec2 q = vec2((uv.x - .5) * 1.24, 1.) / (max(.385 - uv.y, .0) * .52 + .055);
    float n = textureLod(uN, q * .021 + vec2(uTime * .0016, 0.), 0.).g * .65 + textureLod(uN, q * .06 - vec2(uTime * .003, .1), 0.).b * .35;
    vec3 cloud = mix(vec3(.20, .22, .245), vec3(.53, .55, .56), smoothstep(.30, .78, n));
    cloud = mix(cloud, vec3(.58, .575, .55), smoothstep(.22, .36, uv.y) * .75);
    vec3 wet = mix(vec3(dot(c, LUM)), c, .74) * vec3(.50, .52, .55);
    wet = mix(wet, vec3(.50, .51, .505), clamp((far - .26) * 1.25, 0., .82));
    c = mix(c, mix(wet, cloud, sky), storm);
  }
  if (night > .001) {
    float sky = step(.95, far);
    vec3 d = mix(vec3(dot(c, LUM)), c, .62) * vec3(.27, .325, .44) + vec3(.012, .017, .03);
    vec3 s = mix(vec3(.045, .065, .115), vec3(.20, .245, .32), smoothstep(.02, .37, uv.y)) * (.62 + .6 * dot(c, LUM));
    c = mix(c, mix(d, s * mix(1., .62, storm), sky), night);
  }
  return c;
}
/** the hills at p, seen through whatever stretches a pixel to dx, dy */
vec3 hills(vec2 p, vec2 dx, vec2 dy) {
  vec2 uv = (p - uBg.xy) / uBg.zw, ax = dx / uBg.zw, ay = dy / uBg.zw;
  vec3 k = textureGrad(uK, uv, ax, ay).rgb, a = textureGrad(uA, uv, ax, ay).rgb;
  float b = smoothstep(k.r - .05, k.r + .05, uNow.x * 1.12 - .06) * uHave.x, c = smoothstep(k.g - .06, k.g + .06, uNow.y * 1.14 - .07) * uHave.y;
  if (b > .003) a = mix(a, textureGrad(uB, uv, ax, ay).rgb, b);
  if (c > .003) a = mix(a, textureGrad(uC, uv, ax, ay).rgb, c);
  // shadows of clouds go over the ground
  if (k.b < .95) {
    float d = k.b / .9, m = 230. + 7100. * d * d;
    vec2 g = vec2((uv.x - .5) * 1.24 * m, m);
    float s = textureLod(uN, g / 15000. + vec2(uTime * .0011, uTime * .0004), 0.).g;
    a *= 1. - .30 * smoothstep(.52, .66, s) * (1. - uNow.z) * smoothstep(930., 1100., m);
    if (m < 905.) { // the river moves
      float r = textureLod(uN, vec2(g.x / 1500. + uTime * .006, g.y / 900.), 2.).b;
      a *= .93 + .14 * r;
    }
  }
  return weather(a, k.b, uv);
}
vec3 stone(vec2 m, float lod) { // metres from the ledge line, up; the tile is 2.4 m by .4475 m, its back edge .0595 up
  vec3 c = textureLod(uL, vec2((m.x - .62) / 2.4, (.0595 - m.y) / .4475), lod).rgb;
  c *= .90 + .10 * smoothstep(-.35, -.05, m.y);
  c = mix(c, mix(vec3(dot(c, LUM)), c, .8) * vec3(.50, .52, .55), uNow.z);
  return mix(c, mix(vec3(dot(c, LUM)), c, .7) * vec3(.27, .32, .42), uNow.w);
}
`;
export const QUAD = `${HEAD}
in vec2 p;
void main() { gl_Position = vec4(p, 0., 1.); }`;

export const BACK = `${HEAD}${SCENE}
out vec4 o;
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uPx - gl_FragCoord.y) / uPx;
  vec2 m = vec2(uCam.x + p.x / uCam.y, (uCam.z - p.y) / uCam.y);
  // a few egrets over the hills on a dry day
  float flock = 0.;
  if (p.y < uSize.y * .42 && uNow.z < .5) for (int i = 0; i < 7; i++) {
    float k = float(i), sp = 17. + 3. * sin(k * 2.1), x = mod(uTime * sp + 330. + k * 41. + 23. * sin(k * 5.3), uSize.x * 1.7) - uSize.x * .3;
    vec2 b = p - vec2(x, uSize.y * .285 + 13. * sin(k * 3.7) + 5. * sin(uTime * .5 + k) - x * .035);
    float z = 6.6 + 1.3 * sin(k * 1.9), a = abs(b.x) / z;
    if (a > 1.) continue;
    float beat = sin(uTime * 5.2 + k * 1.7), wing = b.y / z + a * (.18 + .62 * beat) - a * a * .42 * beat - .05;
    flock = max(flock, smoothstep(.20 + .10 * (1. - a), .02, abs(wing)) * smoothstep(1., .82, a));
  }
  float edge = clamp((.0595 - m.y) * uCam.y * uPx + .5, 0., 1.);
  vec3 c = edge < 1. ? hills(p, vec2(1. / uPx, 0.), vec2(0., 1. / uPx)) : vec3(0.);
  c = mix(c, mix(vec3(.985, .98, .965), vec3(.55, .60, .68), uNow.w), flock * .92 * (1. - uNow.z * 2.));
  if (edge > 0.) {
    float lod = max(0., log2(1280. / (uCam.y * uPx)));
    vec3 s = stone(m, lod);
    float near = smoothstep(900., 2200., uCam.y);
    if (near > 0.) s *= 1. + near * .34 * (grain(m * vec2(11., 38.)) * .35 + grain(m * vec2(29., 97.) + .3) * .65 - .5);
    s *= .80 + .20 * smoothstep(.0595, .045, m.y);
    c = mix(c, s, edge);
  }
  o = vec4(c, 1.);
}`;

/** a quad for each cylinder. a: x, silt (m), how far settled 0..1, kg of silt in a cubic metre */
export const GLASS_V = `${HEAD}
in vec2 q;
in vec4 a;
uniform float uShade;  // 1: the shadow it throws on the stone
out vec2 v;
flat out vec4 vA;
void main() {
  vec2 m = uShade > .5 ? vec2(mix(-.14, .33, q.x), mix(-.075, .0605, q.y)) : vec2(mix(-.084, .084, q.x), mix(-.034, 1.085, q.y));
  v = m; vA = a;
  vec2 s = vec2((a.x + m.x - uCam.x) * uCam.y, uCam.z - m.y * uCam.y);
  gl_Position = vec4(s.x / uSize.x * 2. - 1., 1. - s.y / uSize.y * 2., 0., 1.);
}`;
export const GLASS = `${HEAD}${SCENE}
in vec2 v;
flat in vec4 vA;
uniform float uShade;
out vec4 o;
const float R = .06;
/** noise whose grain stays the same size on the screen however near the eye: octaves come and go with the zoom */
float zoomed(vec2 m, float lead) {
  float L = log2(uCam.y) - lead, k = floor(L), f = L - k, sum = 0., tot = 0.;
  for (int i = 0; i < 6; i++) {
    float w = i == 0 ? 1. - f : i == 5 ? f : 1.;
    float h = exp2(float(i) - f), g = w * pow(.60, float(i) - f);
    sum += g * grain(m * exp2(k + float(i)) / 32. + float(i) * vec2(.37, .71)); tot += g;
  }
  return sum / tot;
}
/** water with silt in it, still turning over */
vec3 mud(vec2 m, out float dens) {
  vec2 f = uFlow, z = vec2(140.) / uCam.y;
  vec2 w = vec2(zoomed(m * vec2(1., .8) + f, 8.4), zoomed(m * vec2(.8, 1.) - f.yx * .7 + 3.1, 8.4)) - .5;
  float n = zoomed(m * vec2(.62, 1.) + w * z * 3.0 + f * .5, 8.0);
  float r = zoomed(m * vec2(.7, 1.25) + w * z * 4.6 - f * .8 + 1.7, 7.5);
  dens = n;
  float fold = 1. - abs(2. * r - 1.);
  vec3 c = mix(vec3(.585, .405, .200), vec3(.790, .605, .350), smoothstep(.30, .70, n));
  c = mix(c, vec3(.905, .760, .520), smoothstep(.60, .99, fold) * smoothstep(.30, .64, n) * .58);
  c = mix(c, vec3(.455, .295, .130), smoothstep(.44, .24, r) * .34);
  return c;
}
void main() {
  float s = uCam.y, aa = 1. / (s * uPx), x = v.x, y = v.y, u = x / R;
  float storm = uNow.z, night = uNow.w, lamp = mix(1., .56, storm) * mix(1., .40, night);
  float T = vA.z, C = vA.w;
  float murk = C * exp(-T * 14.) * step(T, .999);           // silt still hanging near the top, kg to a cubic metre
  if (uShade > .5) {
    // to the right and back, away from the sun; where the water is clear it gathers the light into a streak
    float d = (y + .022) / .26, c = x - d * 1.06, w = abs(c) / R;
    float on = smoothstep(1.12, .86, w) * smoothstep(-.10, .02, d) * smoothstep(.0595 + aa, .0595 - aa, y);
    float foot = 1. - .58 * smoothstep(1.62, .80, length(vec2(x / .080, (y + .022) / .016)));
    float clear = exp(-murk * 6.);
    vec3 k = mix(vec3(1.), vec3(.60, .585, .57), on * (1. - storm * .8));
    k += on * (1. - storm) * (1. - .5 * night) * clear * (smoothstep(.34, .0, w) * .62 + smoothstep(.12, .0, abs(w - .5)) * .12) * vec3(1., .93, .78);
    o = vec4(k * mix(1., foot, .75) * .5, 1.);
    return;
  }
  float tilt = uCam.w, b = R * tilt, e = sqrt(max(0., 1. - u * u));
  vec2 p = vec2((vA.x + x - uCam.x) * s, uCam.z - y * s);
  vec3 sky = mix(mix(vec3(.93, .955, .97), vec3(.62, .64, .66), storm), vec3(.30, .36, .46), night);

  // the foot
  float fx = x / .078, fe = sqrt(max(0., 1. - fx * fx)), top = -.0085 + .078 * tilt * fe, low = -.022 - .078 * tilt * fe;
  float foot = clamp((.078 - abs(x)) / aa + .5, 0., 1.) * clamp((top - y) / aa + .5, 0., 1.) * clamp((y - low) / aa + .5, 0., 1.);
  vec3 col = vec3(0.);
  float A = 0.;
  if (foot > 0.) {
    float t = (y - low) / max(top - low, 1e-4);
    vec3 g = stone(vec2(vA.x - x * .8, -.03 + .03 * t), 2.) * vec3(.80, .87, .84);
    float ray = textureLod(uN, vec2(fx * .33 + vA.x * .1, .37), 1.).g;
    g *= .62 + .75 * smoothstep(.38, .72, ray);
    g += sky * lamp * (.52 * smoothstep(.80, .96, t) + .30 * smoothstep(.20, .02, t) * smoothstep(1., .3, abs(fx - .1)));
    g *= 1. - .45 * smoothstep(.86, 1., abs(fx));
    g += sky * lamp * .55 * smoothstep(.10, .0, abs(fx + .62)) * smoothstep(.1, .5, t);
    col = g; A = foot;
  }

  // the tube
  float rim = 1.072, body = clamp((R - abs(x)) / aa + .5, 0., 1.) * clamp((rim + b * e - y) / aa + .5, 0., 1.) * clamp((y + .010 + b * e) / aa + .5, 0., 1.);
  if (body > 0.) {
    float ui = clamp(u / .955, -.992, .992), ei = sqrt(1. - ui * ui), si = ui / 1.333, er = sqrt(1. - si * si);
    float ang = 2. * (asin(ui) - asin(si)), tn = tan(ang * .92), F = uBg.z / 1.24 * .40;
    float surf = 1. + b * ei, wet = step(y, surf);
    // full of water it is a lens: what stands behind comes through turned left for right
    float off = clamp(-tn * F, -3. * uBg.z, 3. * uBg.z), d = F * (1. + tn * tn) * 2. * (1. / ei - .75 / er) / (R * .955 * s * uPx);
    vec2 pp = vec2(p.x + off, p.y);
    vec3 c;
    float back = uCam.z - .0595 * s;
    if (wet > .5) {
      vec3 h = hills(pp, vec2(min(d, uBg.z * .5), 0.), vec2(0., 1.6 / uPx));
      float under = clamp((p.y - back) * uPx + .5, 0., 1.);
      if (under > 0.) h = mix(h, stone(vec2(vA.x - ui * .22, y * .7), max(0., log2(5200. / (s * uPx)))) * .93, under);
      c = h * vec3(.935, .955, .925);
      c *= 1. - .30 * smoothstep(.55, 1., abs(ui));
    } else {
      c = hills(p, vec2(1. / uPx, 0.), vec2(0., 1. / uPx)) * mix(1., .93, smoothstep(.5, 1., abs(u)));
    }

    // what hangs in it, what has settled
    float lam = .50 + .60 * clamp(-ui * .72 + ei * .69, 0., 1.);
    float silt = vA.y * smoothstep(.0, .97, T), rate = 1. - pow(1. - T, 1.5);
    float line = mix(1.02, silt, smoothstep(.02, 1., rate));
    vec3 day = mix(vec3(1.), vec3(.60, .60, .61), storm) * mix(vec3(1.), vec3(.40, .43, .52), night);
    if (wet > .5 && T < .999) {
      float dens; vec3 m = mud(vec2(x * 1.25 + vA.x, y), dens) * mix(lam, 1., smoothstep(3000., 9000., s)) * day;
      float path = 2. * R * ei;
      float wob = (dens - .5) * .11 * smoothstep(0., .1, T) * smoothstep(1., .7, T);
      float below = smoothstep(.018, -.018, y - line - wob);
      float k = murk * (.55 + .9 * dens) * (1. - .6 * smoothstep(0., 1., (y - line)));
      float hang = max(1. - exp(-k * path * 330.), below * (1. - smoothstep(.93, .999, T)));
      c = mix(c, m * mix(1., 1.10, (1. - below) * smoothstep(.1, .5, T)), hang);
    }
    float bed = clamp((silt - b * ei - y) / aa + .5, 0., 1.), lid = clamp((silt + b * ei - y) / aa + .5, 0., 1.);
    if (lid > 0. && silt > 0.) {
      float g1 = zoomed(vec2(x * 1.3 + vA.x * 3., y * 1.3), 4.6), g2 = zoomed(vec2(x * .5 + vA.x, y * 5.5), 6.2);
      vec3 z = mix(vec3(.505, .375, .225), vec3(.755, .610, .410), smoothstep(.34, .66, g1 * .6 + g2 * .4));
      z = mix(z, vec3(.415, .300, .175), smoothstep(.56, .70, g2) * .40);
      z = mix(z, vec3(.840, .715, .515), smoothstep(-.012, .0, y - silt + b * ei) * .5);   // the finest comes down last
      z *= .92 + .16 * smoothstep(0., .02, y);
      vec3 f = vec3(.90, .755, .53) * (.92 + .16 * g1);
      c = mix(c, mix(f, z, bed) * lam * day * 1.04, lid);
    }

    // where the water ends
    if (abs(y - 1.) < b + .004) {
      float r = abs(length(vec2(ui, (y - 1.) / max(b, 1e-4))) - 1.) * b;
      c = mix(c, mix(sky * lamp, c, .45), wet * step(1. - b * ei, y) * .8);
      c += sky * lamp * .45 * smoothstep(.0022 + aa, 0., abs(y - 1. + b * ei));
      c *= 1. - .35 * smoothstep(.004 + aa, 0., abs(y - 1. + b * ei + .003));
    }
    // etched marks: every ten centimetres; near to, every one
    float big = abs(fract(y * 10. + .5) - .5) / 10., wide = step(abs(fract(y * 2. + .5) - .5), .02) * .30 + .30;
    float mark = smoothstep(.0007 + aa, .0007, big) * step(.02, y) * step(y, 1.02) * step(-.02, u) * step(u, wide) * min(1., .0022 / aa);
    if (s > 1100.) {
      float cm = abs(fract(y * 100. + .5) - .5) / 100.;
      mark = max(mark, smoothstep(.00035 + aa, .00035, cm) * step(-.0005, y) * step(y, .2) * step(-.02, u) * step(u, .20) * smoothstep(1100., 1700., s));
    }
    c = mix(c, mix(vec3(.97, .965, .94), vec3(.62, .66, .72), night) * mix(1., .75, storm), mark * .80);

    // the glass
    float au = abs(u), wall = smoothstep(.945 - aa / R, .955, au);
    c = mix(c, c * .62 + sky * lamp * .20, wall * .75);
    float fr = pow(1. - e, 3.2);
    c = mix(c, sky * lamp * .92, fr * .34);
    float j = 1.4 * aa / R;
    float fine = smoothstep(900., 2200., s);
    float shine = mix(.66, .46, fine) * mix(1., .55, smoothstep(3000., 7000., s)) * smoothstep(mix(.040, .030, fine) + j, .008, abs(u + .665)) + .17 * smoothstep(.20, .02, abs(u + .69)) + .26 * smoothstep(.03 + j, .0, abs(u - .885)) + .09 * smoothstep(.12, .0, abs(u - .60));
    shine *= .80 + .20 * smoothstep(-.02, .3, y);
    c += sky * lamp * shine * mix(1., .62, step(1.0, y));
    c *= 1. - .50 * smoothstep(1. - 1.6 * aa / R, 1., au);
    // its lip, and the thick bottom
    float lip = smoothstep(.0035 + aa, .0, abs(y - rim + b * e)) + .6 * smoothstep(.002 + aa, 0., abs(y - rim - b * e + .001));
    c = mix(c, sky * lamp * 1.02, clamp(lip, 0., 1.) * .72);
    float bot = smoothstep(aa, -aa, y + b * e);
    c = mix(c, stone(vec2(vA.x - x, -.02), 3.) * .52 + sky * lamp * (.10 + .34 * smoothstep(-.0092, -.0078, y + b * e) + .22 * smoothstep(-.0016, -.0004, y + b * e)), bot);
    col = mix(col, c, body); A = max(A, body);
  }
  // as near as this there is nothing but the water
  float in_ = smoothstep(5200., 12000., s);
  if (in_ > 0. && T < .5) { float dn; col = mix(col, mud(vec2(x * 1.25 + vA.x, y), dn) * mix(1., .50, night), in_); }
  o = vec4(col * A, A);
}`;

/** bank cards in a pile beside the foot: a.x x, a.y how many */
export const CARDS_V = `${HEAD}
in vec2 q;
in vec4 a;
out vec2 v;
flat out vec4 vA;
void main() {
  vec2 m = vec2(mix(-.0440, .0440, q.x), mix(-.034, a.y * .00076 + .002, q.y));
  v = m; vA = a;
  vec2 s = vec2((a.x + m.x - uCam.x) * uCam.y, uCam.z - m.y * uCam.y);
  gl_Position = vec4(s.x / uSize.x * 2. - 1., 1. - s.y / uSize.y * 2., 0., 1.);
}`;
export const CARDS = `${HEAD}${SCENE}
in vec2 v;
flat in vec4 vA;
out vec4 o;
void main() {
  float aa = 1. / (uCam.y * uPx), n = v.y / .00076, i = floor(n), f = n - i, top = vA.y * .00076;
  float sh = fract(sin((i + vA.x * 40.) * 12.9898) * 43758.5), x = v.x + (sh - .5) * .0016;
  float on = clamp((.0428 - abs(x)) / aa + .5, 0., 1.) * clamp((top - v.y) / aa + .5, 0., 1.) * clamp(v.y / aa + .5, 0., 1.) * vA.w;
  vec3 c = sh < .34 ? vec3(.93, .905, .845) : sh < .58 ? vec3(.30, .40, .46) : sh < .80 ? vec3(.76, .34, .22) : vec3(.55, .60, .45);
  c *= .72 + .34 * smoothstep(.0428, -.03, x);
  float line = smoothstep(.5, .5 - max(.16, aa / .00076 * .5), abs(f - .5));
  c *= mix(1., mix(.45, 1.06, line), clamp(.00076 / aa / 2.2, 0., 1.));
  c = mix(c, mix(vec3(dot(c, LUM)), c, .7) * vec3(.34, .39, .50), uNow.w);
  float box = clamp((.0438 - abs(v.x)) / aa + .5, 0., 1.) * clamp(-v.y / aa + .5, 0., 1.) * clamp((v.y + .0235) / aa + .5, 0., 1.) * vA.w;
  if (box > 0.) {
    float g = grain(vec2(v.x * 3. + vA.x, v.y * 60.)) * .6 + grain(vec2(v.x * 14., v.y * 190. + vA.x)) * .4;
    vec3 w = mix(vec3(.40, .285, .18), vec3(.60, .45, .30), g) * (.80 + .30 * smoothstep(.0438, -.03, v.x));
    w *= .72 + .40 * smoothstep(-.0235, -.002, v.y);
    w += .16 * smoothstep(-.0022, -.0006, v.y);
    w = mix(w, mix(vec3(dot(w, LUM)), w, .7) * vec3(.34, .39, .50), uNow.w);
    c = mix(w, c, on); on = max(on, box);
  }
  float shade = .5 * smoothstep(-.034, -.0225, v.y) * smoothstep(.044, .034, abs(v.x)) * vA.w;
  o = vec4(c * on, on + (1. - on) * shade);
}`;

export const RAIN = `${HEAD}
out vec4 o;
float h(float n) { return fract(sin(n * 91.345) * 47453.5453); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uPx - gl_FragCoord.y) / uPx;
  float sum = 0.;
  for (int i = 0; i < 3; i++) {
    float k = float(i), w = 5. + k * 5., len = 190. + k * 130., sp = 900. + k * 520.;
    float x = p.x + p.y * .10 + k * 37., c = floor(x / w), y = p.y / len - uTime * sp / len * (.85 + .3 * h(c + k * 7.)) + h(c * 1.7 + k) * 9.;
    float r = floor(y), on = step(.70 + .06 * k, h(c * 3.1 + r * 5.7 + k)), f = fract(y);
    float fx = abs(fract(x / w) - .5) * w;
    sum += on * smoothstep(.75 + k * .22, .0, fx) * smoothstep(0., .55, f) * smoothstep(1., .92, f) * (.16 + .09 * k);
  }
  o = vec4(vec3(.80, .83, .86) * mix(1., .55, uNow.w), 1.) * sum * uNow.z;
}`;
