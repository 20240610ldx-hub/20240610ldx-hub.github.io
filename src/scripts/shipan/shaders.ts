/**
 * The board's material. BAKE works out once, a texture a plate, how the lacquer has worn: chips down to
 * the wood, crackle, pits, and how much of the vermilion is left. LIGHT then lights the plates, the
 * marks in their channel and the table they lie on.
 */
/** chance, kept in one small texture that tiles: r and g are clouds, b is grit, a is finer cloud */
export const NOISE_FS = `#version 300 es
precision highp float;
in vec2 vAt; out vec4 o;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float cell(vec2 p, float n, float s){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(hash(mod(i, n) + s), hash(mod(i + vec2(1,0), n) + s), f.x), mix(hash(mod(i + vec2(0,1), n) + s), hash(mod(i + vec2(1,1), n) + s), f.x), f.y); }
float cloud(vec2 p, float n, float s){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a*cell(p*n, n, s); n *= 2.; s += 71.; a *= .5; } return v/.96875; }
void main(){ o = vec4(cloud(vAt, 8., 3.), cloud(vAt, 8., 401.), cloud(vAt, 64., 801.), cloud(vAt, 32., 1201.)); }`;
const NOISE = `
uniform sampler2D uNoise;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float fbm(vec2 p){ return texture(uNoise, p*.125).r; }
float noise(vec2 p){ return texture(uNoise, p*.015625).b; }
/** the same inside a branch, where the blur has to be given; k is how much finer than the board the cloud is */
uniform float uPix;
float cloud(vec2 p, float k){ return textureLod(uNoise, p*k*.125, log2(64.*k/uPix)).r; }`;

export const BAKE_VS = `#version 300 es
in vec2 aAt; out vec2 vAt; void main(){ vAt = aAt; gl_Position = vec4(aAt*2. - 1., 0., 1.); }`;
/** how high the lacquer stands, in two bytes; how it has worn; the paint that is left */
export const BAKE_FS = `#version 300 es
precision highp float;
in vec2 vAt; out vec4 o;
uniform sampler2D uPaint; uniform int uKind; uniform float uCover, uEdge; uniform vec3 uNick[8]; uniform vec2 uChannel;
${NOISE}
/** 1 where the lacquer has come away from the wood: along the edge in places, and where it was knocked */
float chip(vec2 p, float e){
  float s = float(uKind)*17., big = smoothstep(.55, .72, fbm(p*1.9 + s + 4.));
  float reach = -.006 + .012*smoothstep(.45, .7, fbm(p*7. + s)) + .022*big;
  float grit = .026*(fbm(p*31. + s) - .5) + .012*(noise(p*120. + s) - .5);
  float c = 1. - smoothstep(-.0016, .0016, e + grit*(.35 + big) - reach);
  for (int i = 0; i < 8; i++) { vec3 n = uNick[i]; if (n.z <= 0.) break;
    c = max(c, 1. - smoothstep(-.0016, .0016, length(p - n.xy) + n.z*.9*(fbm(p*21. + s) - .5) + .014*(noise(p*105.) - .5) - n.z*.92)); }
  float l = length(p), clear = uKind == 0 ? smoothstep(.60, .57, l) : uKind == 1 ? smoothstep(1.22, 1.26, l) : 0.;
  return max(c, clear*smoothstep(.785, .789, fbm(p*5.7 + s + 31.) + .05*(noise(p*61. + s) - .5)));
}
/** the crackle of old lacquer: long fine lines that run nearly side by side, in a few patches */
float crack(vec2 p){
  float s = float(uKind)*9.; vec2 q = p*vec2(7., 24.) + 1.9*vec2(fbm(p*3. + s), fbm(p*3. + 9. + s)), i = floor(q), f = fract(q);
  float a = 9., b = 9.;
  for (int k = 0; k < 9; k++) { vec2 g = vec2(k%3 - 1, k/3 - 1), r = g + vec2(hash(i + g), hash(i + g + 57.)) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return (1. - smoothstep(.0, .017, sqrt(b) - sqrt(a)))*smoothstep(.58, .72, fbm(p*1.7 + s + 12.));
}
void main(){
  vec2 p = (vAt - .5)*2.*uCover, sheet = texture(uPaint, vAt).rg;
  float e = uKind == 1 ? uEdge - max(abs(p.x), abs(p.y)) : uEdge - length(p);
  float ch = chip(p, e), cr = crack(p)*(1. - ch);
  float h = -.0060*ch - .00012*cr + ch*.0030*(texture(uNoise, p*vec2(.9, 14.)).a - .5) - .0065*sheet.g;
  if (uKind == 1) h -= .011*(1. - smoothstep(-.012, .004, abs(length(p) - uChannel.x) - uChannel.y));
  // the brush ran dry in places, and hands have rubbed the rest
  float worn = .6*fbm(p*5. + 3.) + .4*fbm(p*37.), left = smoothstep(.31, .39, (uKind == 2 ? .16 : .025) + worn + .05*(noise(p*190.) - .5));
  float thin = .74 + .26*smoothstep(.3, .6, fbm(p*vec2(50., 19.)));
  float paint = sheet.r*left*thin*(1. - ch)*(1. - .7*cr);
  float k = clamp((h + .024)/.032, 0., 1.)*255.;
  o = vec4(floor(k)/255., fract(k), ch > .02 ? .5 + .5*ch : .5*max(max(.34*cr, sheet.g), .5*smoothstep(.56, .74, fbm(p*9.))), paint);
}`;
/** the slopes between those heights */
export const SLOPE_FS = `#version 300 es
precision highp float;
in vec2 vAt; out vec4 o; uniform sampler2D uPaint; uniform float uTexel;
float h(ivec2 q){ vec2 t = texelFetch(uPaint, clamp(q, ivec2(0), textureSize(uPaint, 0) - 1), 0).rg; return (t.r*255. + t.g)/255.*.032; }
void main(){
  ivec2 q = ivec2(gl_FragCoord.xy); vec4 t = texelFetch(uPaint, q, 0);
  vec2 n = vec2(h(q + ivec2(1,0)) - h(q - ivec2(1,0)), h(q + ivec2(0,1)) - h(q - ivec2(0,1)))/(2.*uTexel);
  o = vec4(clamp(n, -1., 1.)*.5 + .5, t.a, t.b);
}`;

const SCENE = `
uniform vec3 uEye, uSun, uKey, uKeyU, uKeyV, uLamp, uSky, uLow; uniform vec4 uBox; uniform float uNight;
const float PI = 3.14159265;
float wrap(float a){ return mod(a + PI, 2.*PI) - PI; }
/** the room as the lacquer sees it: a pale ceiling, the dark below, and one long window */
vec3 room(vec3 d, float rough){
  vec3 c = mix(uLow, uSky, smoothstep(-.15 - rough, .75 + rough, d.y));
  float k = dot(d, uKey); if (k < .05) return c;
  vec2 q = vec2(dot(d, uKeyU), dot(d, uKeyV))/k; float s = .035 + rough*1.15;
  vec2 m = smoothstep(uBox.xy + s, uBox.xy - s, abs(q));
  float bars = 1. - uBox.z*(1. - smoothstep(.0, .02 + rough*.8, abs(abs(q.x) - uBox.x*.36) - .012))*(1. - min(rough*4., 1.));
  return c + uLamp*m.x*m.y*bars*(1. - .35*smoothstep(-uBox.y, uBox.y, -q.y));
}
vec3 film(vec3 x){ x *= 1.; return pow(clamp((x*(2.51*x + .03))/(x*(2.43*x + .59) + .14), 0., 1.), vec3(1./2.2)); }`;

export const PLATE_VS = `#version 300 es
in vec3 aPos, aNor; uniform mat4 uView; uniform vec2 uTurn; uniform float uUp;
out vec3 vP, vN, vL, vM;
void main(){
  // the plate's own place, then the turn it has made on its pin
  vL = aPos; vM = aNor; vec2 c = uTurn;
  vP = vec3(c.x*aPos.x - c.y*aPos.z, aPos.y + uUp, c.y*aPos.x + c.x*aPos.z);
  vN = vec3(c.x*aNor.x - c.y*aNor.z, aNor.y, c.y*aNor.x + c.x*aNor.z);
  gl_Position = uView*vec4(vP, 1.);
}`;
export const PLATE_FS = `#version 300 es
precision highp float;
in vec3 vP, vN, vL, vM; out vec4 o;
uniform sampler2D uWear; uniform int uKind; uniform float uCover, uTexel, uDiscH, uLit, uToday; uniform vec2 uTurn, uChannel;
uniform vec4 uNow[8]; uniform vec4 uWas[8]; uniform vec4 uArc;   // the marks: middle, half length, there or not, sort
uniform vec4 uShift[24]; uniform float uYear;   // how far each term's warmth has moved, its interval, how much of that is drawn
${NOISE}${SCENE}
float slip(vec2 p, vec2 m, float w){
  float a = wrap(atan(-p.x, p.y) - m.x), r = length(p);
  vec2 q = vec2(abs(a)*r - m.y*uChannel.x, abs(r - uChannel.x) - w) + .012;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .012;
}
void main(){
  vec3 N = normalize(vN), V = normalize(uEye - vP); vec2 p = vL.xz;
  bool top = vM.y > .35;
  float paint = 0., wood = 0., dirt = 0.; vec2 tilt = vec2(0.);
  if (top) {
    vec2 uv = p/(2.*uCover) + .5; vec4 t = texture(uWear, uv);
    tilt = t.rg*2. - 1.; tilt *= smoothstep(.004, .02, abs(tilt));
    float wide = clamp(length(fwidth(uv))/uTexel*.42, .10, .5);
    paint = smoothstep(.5 - wide, .5 + wide, t.b);
    wood = smoothstep(.5, .72, t.a); dirt = min(t.a*2., 1.)*(1. - wood);
  } else {
    float along = uKind == 1 ? (abs(p.x) > abs(p.y) ? p.y : p.x) : atan(p.y, p.x)*length(p);
    float e = .6*fbm(vec2(along*2.6 + float(uKind)*3., vL.y*9.)) + .4*fbm(vec2(along*24., vL.y*40. + 5.));
    wood = smoothstep(.625, .640, e + .075*smoothstep(-.03, .0, vL.y) + .05*smoothstep(-.13, -.17, vL.y));
    tilt = vec2(noise(vec2(along*60., vL.y*90.)) - .5)*.10;
  }
  tilt = vec2(uTurn.x*tilt.x - uTurn.y*tilt.y, uTurn.y*tilt.x + uTurn.x*tilt.y);
  // laid on by hand: the lacquer is never quite level
  vec2 w = vP.xz;
  vec2 sway = vec2(cos(w.x*7.1 + w.y*3.7) + .6*cos(w.x*17.3 - w.y*11.) , cos(w.y*6.3 - w.x*2.9) + .6*cos(w.y*19.1 + w.x*7.))*.0085;
  vec3 n = top ? normalize(vec3(-tilt.x + sway.x, 1., -tilt.y + sway.y) + vec3(N.x, 0., N.z)) : normalize(N + vec3(tilt.x, tilt.y*.5, tilt.x));

  // ---- what lies in shadow: under the round plate's rim, beside a mark, in the channel
  float shade = 1., near = 1.; vec2 off = -uSun.xz/uSun.y;
  if (uKind == 1 && top) {
    float d = length(w - off*uDiscH) - 1.; shade *= smoothstep(-.012, .03, d);
    near *= .35 + .65*smoothstep(0., .085, length(w) - 1.);
    if (length(w) < 1.24) for (int i = 0; i < 8; i++) if (uNow[i].z > .01) {
      float s = slip(w - off*.026, uNow[i].xy, .046), g = slip(w, uNow[i].xy, .046);
      shade *= 1. - .85*uNow[i].z*(1. - smoothstep(-.008, .014, s)); near *= 1. - .5*uNow[i].z*(1. - smoothstep(0., .03, g)); }
  } else if (uKind == 0 && top) {
    float d = length(w - off*.035) - 0.4; shade *= smoothstep(-.012, .022, d); near *= .5 + .5*smoothstep(0., .05, length(w) - .4);
  } else if (!top) near *= mix(.45, 1., smoothstep(-.17, 0., vP.y - (uKind == 1 ? 0. : uDiscH)));

  // ---- lacquer, vermilion, wood
  vec3 lac = mix(vec3(.0072, .0058, .0052), vec3(.040, .014, .008), .5*smoothstep(.5, .72, fbm(p*2.1 + float(uKind)*5.)) + .45*dirt);
  vec3 red = vec3(.55, .054, .018);
  if (paint > .01) red = mix(vec3(.66, .070, .022), vec3(.44, .038, .013), smoothstep(.3, .7, cloud(p, 17.)));
  if (paint > .01 && uKind == 0 && uLit > 0.) { float r = length(p), a = wrap(atan(-p.x, p.y) - uToday); red = mix(red, vec3(.93, .74, .42), uLit*step(abs(a), .121)*step(.617, r)*step(r, .903)); }
  vec3 timber = vec3(.1, .06, .03);
  if (wood > .01) {
    float grain = textureLod(uNoise, p*vec2(.6, 11.), log2(5600./uPix) - 1.).a;
    timber = mix(vec3(.050, .027, .015), vec3(.165, .098, .055), smoothstep(.22, .78, grain))*(.55 + .75*cloud(p, 11.));
    timber = mix(vec3(.105, .090, .072), timber, smoothstep(.35, .95, wood));
  }
  float gloss = .03 + .11*fbm(p*4. + 2.) + .25*dirt;
  if (uKind == 1 && top && abs(length(w) - uChannel.x) < .08) {
    // where a mark used to lie, its outline in dry vermilion; and the run of days between two dates
    float r = length(w), hand = .0042*(noise(w*38.) - .5);
    for (int i = 0; i < 8; i++) if (uWas[i].z > .01) {
      float s = abs(slip(w, uWas[i].xy, .046) + hand) - .0042, aa = fwidth(s) + .0008;
      paint = max(paint, uWas[i].z*(1. - smoothstep(-aa, aa, s))*smoothstep(.26, .4, fbm(w*52.)));
    }
    if (uArc.z > .01) {
      float a = wrap(atan(-w.x, w.y) - uArc.x), l = a*uChannel.x, s = max(abs(r - uChannel.x + .006*sin(l*9.) + hand) - .0125*(1. + .35*sin(l*23.)), max(-l, l - uArc.y*uChannel.x)), aa = fwidth(s) + .001;
      paint = max(paint, uArc.z*(1. - smoothstep(-aa, aa, s))*smoothstep(.27, .43, fbm(vec2(l*9., r*150.))));
    }
  }
  // the year's run of arcs, in two lanes outside the channel: each starts on its term's day and is brushed
  // back to where that warmth comes now, or forward; a thin line over its end shows the interval
  if (uKind == 1 && top && uYear > .001 && abs(length(w) - 1.276) < .075) {
    float r = length(w), a = atan(-w.x, w.y), hand = .005*(noise(w*31.) - .5), dry = smoothstep(.16, .30, cloud(vec2(a*6., r*95.), 1.)); int k0 = int(floor(a/(PI/12.) + 24.));
    for (int j = -2; j < 3; j++) {
      int i = (k0 + j)%24; vec4 t = uShift[i]; if (t.w <= 0.) continue;
      float way = sign(t.x), l = wrap(a - float(i)*PI/12.)*way*r, L = abs(t.x)*t.w*r, lane = i%2 == 0 ? 1.309 : 1.246, q = clamp(l/max(L, .001), 0., 1.);
      float s = max(abs(r - lane + hand) - .0245*(1. - .55*q), max(-l, l - L)), aa = fwidth(r) + .0008;
      float n0 = min(abs(t.y), abs(t.z))*r, n1 = max(abs(t.y), abs(t.z))*r, line = max(abs(r - lane) - .0026, max(n0 - l, l - n1)); line = min(line, max(abs(r - lane) - .0125, min(abs(l - n0), abs(l - n1)) - .0022));
      float body = (1. - smoothstep(-aa, aa, s))*dry, thin = (1. - smoothstep(-aa, aa, line))*smoothstep(.9, 1., t.w), got = max(body, thin)*uYear;
      vec3 ink = way < 0. ? red : vec3(.86, .78, .58);
      red = mix(red, mix(ink, vec3(.80, .72, .55), thin), step(paint*.99, got)*step(.01, got)); paint = max(paint, got);
    }
  }
  vec3 base = mix(mix(lac, red, paint), timber, wood);
  float rough = mix(mix(gloss, .34, paint), .8, wood);
  float f0 = mix(mix(.042, .022, paint), .015, wood);
  float nv = clamp(dot(n, V), 0., 1.), nl = clamp(dot(n, uSun), 0., 1.);
  float F = f0 + (1. - f0)*pow(1. - nv, 5.)*(1. - rough*.8);
  vec3 sky = mix(uLow, uSky, .5 + .5*n.y)*.85*near, sun = uLamp*nl*shade*.42;
  vec3 c = base*(sky + sun) + room(reflect(-V, n), rough)*F*mix(.35, 1., shade*near);
  o = vec4(film(c), 1.);
}`;

/** a mark: a slip of bone or gilt as long as its interval, domed, with the middle date cut across it */
export const SLIP_VS = `#version 300 es
in vec2 aAt; uniform mat4 uView; uniform vec4 uOne; uniform vec2 uChannel; uniform float uRise;
out vec3 vP, vN; out vec2 vAt;
const float H = .024, W = .046;
vec3 at(vec2 q){
  float L = uOne.y*uChannel.x, e = min(W - abs(q.y)*W, L - abs(q.x)*L);
  float k = clamp(e/.0062, 0., 1.); float h = H*(.62*step(.0001, e) + .38*sqrt(max(0., 1. - (1. - k)*(1. - k)))) + .0022*(1. - q.y*q.y);
  // the corners are rounded off
  vec2 c = vec2(abs(q.x)*L - L + .008, abs(q.y)*W - W + .008); vec2 s = q*vec2(L, W);
  if (c.x > 0. && c.y > 0.) { float l = length(c); if (l > .008) { vec2 m = c/l*.008 - c; s += sign(q)*m; } }
  float r = uChannel.x + s.y, b = uOne.x + s.x/uChannel.x;
  return vec3(-sin(b)*r, h - .010 + uRise, cos(b)*r);
}
void main(){
  vec2 q = aAt*2. - 1.; vP = at(q); vec2 e = vec2(.006, 0.);
  vec2 a = clamp(q, -.993, .993);
  vN = normalize(cross(at(a + e.yx) - at(a - e.yx), at(a + e) - at(a - e))); if (vN.y < 0.) vN = -vN;
  vAt = vec2(q.x*uOne.y*uChannel.x, q.y*W);
  gl_Position = uView*vec4(vP, 1.);
}`;
export const SLIP_FS = `#version 300 es
precision highp float;
in vec3 vP, vN; in vec2 vAt; out vec4 o; uniform vec4 uOne; uniform float uMid; uniform vec2 uChannel; uniform float uDiscH;
${NOISE}${SCENE}
void main(){
  vec3 N = normalize(vN), V = normalize(uEye - vP);
  float s = uOne.w*13. + 2.;
  float cut = abs(vAt.x - uMid*uChannel.x + .0016*sin(vAt.y*90.)) - .0036, aa = fwidth(cut) + .0004, line = 1. - smoothstep(-aa, aa, cut);
  vec2 g = vec2(vAt.x*60., vAt.y*640.) + s;
  bool gilt = uOne.w > .5;
  float pore = smoothstep(.60, .74, noise(g))*.6, stain = fbm(vAt*17. + s);
  vec3 n = normalize(N + vec3(noise(vAt*140. + s) - .5, 0., noise(vAt*150. + 9.) - .5)*(gilt ? .10 : .05));
  vec3 base = gilt ? mix(vec3(.95, .60, .20), vec3(.78, .42, .11), stain) : mix(vec3(.56, .475, .325), vec3(.32, .225, .115), smoothstep(.3, .8, stain)*.8 + pore*.7);
  // handled for a long time: darker at the edges, and a hair crack or two along the grain
  float end = min(uOne.y*uChannel.x - abs(vAt.x), .046 - abs(vAt.y)); base *= .58 + .42*smoothstep(-.001, .0085, end + .005*(stain - .5));
  if (!gilt) base *= 1. - .55*(1. - smoothstep(.0004, .0013, abs(vAt.y - .017*sin(s*3.) - .0035*sin(vAt.x*31. + s) - .0016*sin(vAt.x*97.))))*smoothstep(.44, .60, noise(vec2(vAt.x*70., s)));
  // the gilt has rubbed through to its red ground
  float rub = gilt ? smoothstep(.61, .67, fbm(vAt*95. + 4.)) : 0.; base = mix(base, vec3(.36, .06, .025), rub);
  base = mix(base, vec3(.50, .055, .022), line*.96);
  float metal = gilt ? (1. - rub)*(1. - line) : 0., rough = gilt ? .30 : .36, nv = clamp(dot(n, V), 0., 1.), nl = clamp(dot(n, uSun), 0., 1.);
  float d = length(vP.xz + uSun.xz/uSun.y*(uDiscH - .02)) - 1., shade = smoothstep(-.012, .03, d);
  vec3 F = mix(vec3(.045), base, metal) + (1. - rough)*pow(1. - nv, 5.)*.7;
  vec3 c = base*(1. - metal)*(mix(uLow, uSky, .5 + .5*n.y)*.8 + uLamp*nl*shade*.40) + room(reflect(-V, n), rough)*F*mix(.4, 1., shade);
  o = vec4(film(c), 1.);
}`;

/** the table: nothing but the shadow the board throws, and in the dark a little of the light */
export const TABLE_VS = `#version 300 es
in vec2 aAt; uniform mat4 uView; uniform float uFloor; out vec2 vP;
void main(){ vP = (aAt*2. - 1.)*9.; gl_Position = uView*vec4(vP.x, uFloor, vP.y, 1.); }`;
export const TABLE_FS = `#version 300 es
precision highp float;
in vec2 vP; out vec4 o; uniform float uEdge, uFloor; uniform vec3 uPool;
${NOISE}${SCENE}
float box(vec2 p, float r){ vec2 q = abs(p) - uEdge + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main(){
  vec2 off = uSun.xz/uSun.y*uFloor;
  float hard = 1. - smoothstep(-.045, .075, box(vP - off, .1)), soft = 1. - smoothstep(-.3, .55, box(vP - off*1.5, .3)), touch = exp(-max(box(vP, .02), 0.)*13.);
  float a = 1. - (1. - .42*hard)*(1. - .20*soft)*(1. - .62*touch);
  float g = hash(gl_FragCoord.xy) - .5;
  vec2 q = vP - uPool.xy; float pool = exp(-dot(q, q)*.16)*uPool.z*(1. - hard)*(1. - .7*soft);
  vec3 c = vec3(.30, .37, .47)*pool;
  a = clamp(a*(1. - .35*uNight) + g/255., 0., 1.);
  o = vec4(mix(vec3(.050, .072, .110)*a, c*(1. - a) + g/255., uNight), a);
}`;
