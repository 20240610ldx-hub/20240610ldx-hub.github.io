/** The river scene's shaders: the water, the net (its twine, ropes, floats and sinkers), and the fish. */

export const FULL = `#version 300 es
in vec2 aAt; void main(){ gl_Position = vec4(aAt*2. - 1., 0., 1.); }`;

/** Water laid on in flat bands, each edge broken as by a dry brush; silt going by; the far bank */
export const WATER = `#version 300 es
precision highp float;
uniform vec2 uSize; uniform float uDpr, uT, uSurf; uniform vec3 uC[8]; uniform vec3 uBank, uLine;
uniform vec3 uGround, uMud[3];   // the bed: its height, shore 1 or river bed 0, how much the shore rises to the right
out vec4 o;
float h(vec2 p){ p = fract(p*vec2(.1031, .1147)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y)*p.x*31.7); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y); }
float dash(vec2 p, vec2 cell, float go, float keep){
  p.x -= uT*go; float r = floor(p.y/cell.y); p.x += h(vec2(r, 7.))*cell.x*3.;
  vec2 id = vec2(floor(p.x/cell.x), r), f = vec2(mod(p.x, cell.x), p.y - r*cell.y);
  float k = h(id + 11.); if (k > keep) return 0.;
  float len = (.14 + .5*h(id + 3.))*cell.x, x = (f.x - (cell.x - len)*h(id + 5.))/len;
  if (x < 0. || x > 1.) return 0.;
  float y = f.y - cell.y*(.25 + .5*h(id + 9.)) - 1.6*sin(x*5. + k*40.);
  return 1. - smoothstep(0., .8, abs(y) - (.2 + 1.05*sin(3.1416*x)));
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uSize.y*uDpr - gl_FragCoord.y)/uDpr;
  float s = uSurf + 2.4*sin(p.x*.0112 + uT*.55) + 1.5*sin(p.x*.0271 - uT*.8) + .8*sin(p.x*.061 + uT*1.3);
  float d = p.y - s, aa = .7/uDpr;
  vec3 c = uC[0];
  if (d < 1.) {
    // the far bank: a low line of trees, one flat tone
    float b = 5. + 15.*n(vec2(p.x*.0042, 4.)) + 7.*n(vec2(p.x*.021, 9.)) + 3.5*n(vec2(p.x*.11, 2.));
    c = mix(c, uBank, smoothstep(-aa, aa, b + d));
  }
  if (d > -1.) {
    float D = d/uSize.y;
    float e = D + (n(vec2(p.x*.0031 - uT*.006, p.y*.011)) - .5)*.075 + (n(vec2(p.x*.0052 - uT*.016, p.y*.31)) - .5)*.05 + (n(vec2(p.x*.018 - uT*.03, p.y*.62)) - .5)*.016;
    vec3 w = uC[1];
    float t[6] = float[6](.055, .175, .345, .565, .87, 1.28);
    for (int i = 0; i < 6; i++) w = mix(w, uC[i + 2], smoothstep(t[i] - .0012, t[i] + .0012, e));
    // slabs of light leaning down from the surface
    float lean = n(vec2((p.x + d*.62)*.0062 + uT*.012, 3.)) + (n(vec2(p.x*.02, p.y*.24)) - .5)*.16;
    w *= 1. + .055*smoothstep(.6, .612, lean)*(1. - smoothstep(.1, .5, D));
    float silt = dash(p, vec2(210., 19.), 15., .3) + .7*dash(p + 77., vec2(130., 13.), 8., .22);
    w = mix(w, uC[1], .3*min(silt, 1.)*(1. - .55*smoothstep(0., 1.1, D)));
    // the surface: one brush line, and the light under it
    float lw = .7 + 1.1*n(vec2(p.x*.03 - uT*.2, 1.));
    w = mix(w, uC[0], .75*(1. - smoothstep(0., .9, abs(d - 6.5 - 2.*sin(p.x*.05 + uT)) - .9*n(vec2(p.x*.017 + uT*.25, 5.))))*step(.45, n(vec2(p.x*.013 - uT*.1, 8.))));
    w = mix(w, uLine, 1. - smoothstep(lw, lw + .8, abs(d - lw)));
    c = mix(c, w, smoothstep(-aa, aa, d));
  }
  float g = uGround.x - uGround.z*uGround.y*smoothstep(.5, .98, p.x/uSize.x) + (n(vec2(p.x*.0045, 21.)) - .5)*26.*(1. - .6*uGround.y) + (n(vec2(p.x*.03, 5.)) - .5)*7. + (n(vec2(p.x*.13, 2.)) - .5)*2.6;
  float G = p.y - g;
  if (G > -2.) {
    // silt and gravel, in three flat tones, the nearest darkest so that words can stand on it
    float e = G + (n(vec2(p.x*.006, p.y*.05)) - .5)*40. + (n(vec2(p.x*.021, p.y*.5)) - .5)*15.;
    vec3 m = mix(uMud[0], uMud[1], smoothstep(-.8, .8, e - 26.)); m = mix(m, uMud[2], smoothstep(-.8, .8, e - 84.));
    for (int k = 0; k < 2; k++) {
      vec2 cell = k == 0 ? vec2(58., 13.) : vec2(131., 31.), q = vec2(p.x + (k == 0 ? 0. : 40.), G + 2.);
      float r = floor(q.y/cell.y); q.x += h(vec2(r, 3. + float(k)))*cell.x; vec2 id = vec2(floor(q.x/cell.x), r), f = vec2(mod(q.x, cell.x), q.y - r*cell.y);
      float z = h(id + 31.); if (z > (k == 0 ? .3 : .17) - .022*r) continue;
      float rx = cell.x*(.05 + .13*h(id + 2.)), ry = min(rx*.5, cell.y*.36); vec2 d2 = (f - vec2(cell.x*(.25 + .5*h(id + 4.)), cell.y*.52))/vec2(rx, ry);
      float s2 = length(d2 + .13*vec2(sin(d2.y*3. + z*40.), sin(d2.x*4. + z*90.))), aa2 = 1.2*aa/ry;
      m = mix(m, uMud[2]*.72, (1. - smoothstep(1.1 - aa2, 1.1 + aa2, length(d2 - vec2(.08, .3))))*.8);
      m = mix(m, mix(uMud[0], uC[1], (.14 + .28*h(id + 6.))*(1. - .8*smoothstep(20., 90., G))), 1. - smoothstep(1. - aa2, 1. + aa2, s2));
      m = mix(m, uMud[1], (1. - smoothstep(1. - aa2, 1. + aa2, s2))*step(.25, d2.y + .3*d2.x)*.8);
    }
    // where the water laps on the shore it leaves a wet line
    float lap = 1. - smoothstep(1., 2., abs(G - 2.5 - 1.5*sin(p.x*.03 + uT*.8)) - .8*n(vec2(p.x*.04, uT*.1)));
    m = mix(m, uC[1], lap*.6*uGround.y);
    c = mix(c, m, smoothstep(-aa, aa, G));
  }
  // paper grain; none in the air, which has to meet the page above it
  c *= 1. + ((h(floor(gl_FragCoord.xy/max(1., uDpr*.75))) - .5)*.035 + (n(p*vec2(.02, .75)) - .5)*.02)*smoothstep(-16., 0., d);
  o = vec4(c, 1.);
}`;

/** where a point of a net lies: u along the head rope, v down to the foot rope */
const LIE = `
uniform vec2 uSize; uniform vec4 uBox, uForm, uRun; uniform float uT, uDpr, uFoot[13]; uniform vec3 uHand;
// how far down the foot rope hangs along the net, as a share of its height
float foot(float u){ float g = clamp(u, 0., 1.)*12.; int i = int(min(floor(g), 11.)); return mix(uFoot[i], uFoot[i + 1], g - float(i)); }
// uForm: turn, billow, slack between floats, -   uRun: surface, let down 0..1, seed, spans between floats
vec3 lie(vec2 q){
  float u = q.x, v = q.y*uRun.y, m = uForm.y, k = uRun.z;
  float f = .55*sin(u*5.2 + k + uT*.31) + .3*sin(u*11.7 - uT*.43 + v*2.1 + k*2.) + .5*sin(u*2.1 + v*1.7 + uT*.22 + k);
  float loose = .08 + .92*smoothstep(0., .95, v), belly = sin(3.1416*clamp(v*.84 + .02, 0., 1.));
  float x = uBox.x + u*uBox.z + m*(1.1*belly + .5*f*loose);
  float y = uBox.y + v*uBox.w*foot(u) + uForm.z*abs(sin(3.1416*u*uRun.w))*(1. - .55*v) - m*.1*belly;
  float cx = uBox.x + uBox.z*.5, p = 1./(1. + uForm.x*(u - .5));
  x = cx + (x - cx)*p; y = uRun.x + (y - uRun.x)*p;
  vec2 h = (vec2(x, y) - uHand.xy)/vec2(130., 100.); float b = uHand.z*exp(-dot(h, h));
  x += b*24.; y += b*6.;
  return vec3(x, y, f*loose + b);
}
vec4 clip(vec2 p){ return vec4(p.x/uSize.x*2. - 1., 1. - p.y/uSize.y*2., 0., 1.); }`;

export const MESH_V = `#version 300 es
precision highp float;
in vec2 aAt; in vec4 aSeg; in vec2 aK;       // two ends in net terms; thickness, chance
uniform float uWide; out float vS, vA;${LIE}
void main(){
  vec3 a = lie(aSeg.xy), b = lie(aSeg.zw);
  vec2 d = normalize(b.xy - a.xy + vec2(1e-3, 0.)), n = vec2(-d.y, d.x);
  float w = uWide*aK.x, px = 1./uDpr;
  vec2 p = mix(a.xy, b.xy, aAt.x) + n*aAt.y*max(w, px) + n*sin(aAt.x*3.1416)*(aK.y - .5)*2.2;
  vS = mix(a.z, b.z, aAt.x); vA = min(1., w/px);
  gl_Position = clip(p);
}`;
export const MESH_F = `#version 300 es
precision highp float;
in float vS, vA; uniform vec3 uCol; uniform float uAlpha; out vec4 o;
void main(){ float a = uAlpha*vA*(.74 + .2*vS); o = vec4(uCol*(.9 + .14*vS)*a, a); }`;

export const ROPE_V = `#version 300 es
precision highp float;
in vec2 aAt; uniform vec4 uRope; uniform vec2 uCut; out vec2 vAt; out float vOver;${LIE}
vec2 on(float t){
  float u = mix(uRope.x, uRope.y, t); vec3 p = lie(vec2(u, uRope.z));
  // past a cut end the rope hangs loose
  float r = max(u - 1., 0.)*uCut.y, l = max(-u, 0.)*uCut.x, z = (r + l)*uBox.z;
  p.y += z*1.5 + 3.*sin(z*.12 + uT)*step(.001, z); p.x += (l - r)*uBox.z*.62;
  return p.xy;
}
void main(){
  vec2 p = on(aAt.x), d = normalize(on(aAt.x + .004) - on(aAt.x - .004) + vec2(1e-4, 0.));
  float u = mix(uRope.x, uRope.y, aAt.x);
  vOver = max(max(u - 1., 0.)*uCut.y/max(uRope.y - 1., 1e-3), max(-u, 0.)*uCut.x/max(-uRope.x, 1e-3));
  float w = uRope.w*(1. + 1.1*smoothstep(.6, 1., vOver));
  vAt = vec2((u*uBox.z), aAt.y*2.);
  gl_Position = clip(p + vec2(-d.y, d.x)*aAt.y*w);
}`;
export const ROPE_F = `#version 300 es
precision highp float;
in vec2 vAt; in float vOver; uniform vec3 uCol, uInk; uniform float uAlpha; out vec4 o;
void main(){
  // three strands laid together; at a cut end they come apart
  float lay = fract(vAt.x*.13 + vAt.y*.34), s = smoothstep(.0, .22, lay)*(1. - smoothstep(.72, 1., lay));
  vec3 c = mix(mix(uCol, uInk, .55), uCol, s)*(1. - .28*vAt.y*step(0., vAt.y));
  float a = uAlpha;
  if (vOver > .6) a *= step(.42, abs(fract(vAt.y*1.5 + .25) - .5)*2.*(1. - (vOver - .6)) + .12);
  o = vec4(c*a, a);
}`;

/** floats and sinkers: pictures set along the two ropes */
export const TACK_V = `#version 300 es
precision highp float;
in vec2 aAt; in vec4 aSet; out vec2 vUv; out float vShade;${LIE}  // u, v, picture, size
void main(){
  vec3 p = lie(aSet.xy); vec3 q = lie(aSet.xy + vec2(.01, 0.));
  float t = atan(q.y - p.y, q.x - p.x)*.8 + .12*sin(aSet.x*61. + uT*.5), c = cos(t), s = sin(t);
  float k = 1./(1. + uForm.x*(aSet.x - .5));
  vec2 e = (aAt - .5)*vec2(2., 1.)*aSet.w*k; e.y += (aSet.y > .5 ? .3 : -.06)*aSet.w*k;
  vUv = vec2((mod(aSet.z, 4.) + aAt.x)/4., (floor(aSet.z/4.) + aAt.y)/2.); vShade = p.z;
  gl_Position = clip(p.xy + vec2(e.x*c - e.y*s, e.x*s + e.y*c));
}`;
export const TACK_F = `#version 300 es
precision highp float;
in vec2 vUv; in float vShade; uniform sampler2D uPic; uniform vec3 uFog; uniform float uAlpha, uDim; out vec4 o;
void main(){ vec4 t = texture(uPic, vUv)*uAlpha; o = vec4(mix(t.rgb*uDim, uFog*t.a, .12), t.a); }`;

/** a fish: one picture on a strip that swims from the shoulders back */
export const FISH_V = `#version 300 es
precision highp float;
in vec2 aAt; in vec4 aPos, aLook; in vec2 aGo;   // x, y, length, alpha; kind, way, tilt, fog; phase, vigour
uniform vec2 uSize; uniform float uT, uUp; uniform vec4 uTile;   // the picture's box in thousandths; 1 if it swims up and down
out vec2 vUv; out float vA, vFog, vS;
void main(){
  float lx = uTile.x + aAt.x*uTile.z, ly = uTile.y + aAt.y*uTile.w, t = clamp(lx/1000., 0., 1.);
  float ph = t*5.2 - uT*(2.1 + aGo.y*2.6) + aGo.x, amp = (.006 + .05*t*t)*(.45 + aGo.y);
  float turn = sin(ph)*amp*1000., slope = cos(ph)*(t*t);
  // seen from the side the swing of the tail shows as a foreshortening and a slight rise and fall
  vec2 q = vec2((lx - 430.)*(1. - .05*t*slope) + turn*.5*t, ly*(1. - .05*abs(slope)) + turn*mix(.42, 1.25, uUp))*aPos.z*.001;
  q.x *= aLook.y;
  float a = aLook.z*aLook.y + .035*sin(uT*.5 + aGo.x), c = cos(a), s = sin(a);
  vec2 p = aPos.xy + vec2(q.x*c - q.y*s, q.x*s + q.y*c);
  float k = aLook.x;
  vUv = vec2((mod(k, 2.) + aAt.x)/2., (floor(k/2.) + aAt.y)/3.);
  vA = aPos.w; vFog = aLook.w; vS = slope;
  gl_Position = vec4(p.x/uSize.x*2. - 1., 1. - p.y/uSize.y*2., 0., 1.);
}`;
export const FISH_F = `#version 300 es
precision highp float;
in vec2 vUv; in float vA, vFog, vS; uniform sampler2D uPic; uniform vec3 uFog; uniform float uDim; out vec4 o;
void main(){
  vec4 t = texture(uPic, vUv);
  vec3 c = t.rgb*uDim*(1. + .1*vS);
  o = vec4(mix(c, uFog*t.a, vFog), t.a)*vA;
}`;

/** eggs and fry, one grain for ten million, carried down past the counting line */
export const FRY_V = `#version 300 es
precision highp float;
in vec2 aAt; in vec4 aSet;   // along, across, chance, egg
uniform vec2 uSize; uniform vec4 uBand; uniform float uT, uBig, uIn; out vec2 vP; out float vEgg, vA, vK;
void main(){
  float k = aSet.z, u = fract(aSet.x + uT*(8. + 5.*k)/uBand.z);
  vec2 c = uBand.xy + vec2(u*uBand.z, aSet.y*uBand.w + 2.6*sin(uT*.8 + k*31.));
  float a = .55*sin(k*77.) + .2*sin(uT*1.1 + k*19.), co = cos(a), si = sin(a);
  vP = (aAt - .5)*vec2(15., 9.); vec2 e = vP*uBig; vEgg = aSet.w; vK = k;
  vA = min(1., min(u, 1. - u)*uBand.z/10.)*smoothstep(0., .12, uIn*1.2 - u);
  vec2 p = c + vec2(e.x*co - e.y*si, e.x*si + e.y*co);
  gl_Position = vec4(p.x/uSize.x*2. - 1., 1. - p.y/uSize.y*2., 0., 1.);
}`;
export const FRY_F = `#version 300 es
precision highp float;
in vec2 vP; in float vEgg, vA, vK; uniform float uT, uBig, uDpr, uAlpha; uniform vec3 uCol, uInk; out vec4 o;
void main(){
  float px = .8/(uBig*uDpr); vec3 c = uCol; float a;
  if (vEgg > .5) {
    float r = length(vP), R = 2.9 + .5*vK;
    a = max((1. - smoothstep(.3, .3 + px, abs(r - R)))*.6, (1. - smoothstep(R - px, R, r))*.2);
    float y = 1. - smoothstep(1.05, 1.05 + px, length(vP - vec2(.5, .4))); a = max(a, y*.85);
  } else {
    float t = (vP.x + 5.2)/11., y = vP.y - 1.1*t*t*sin(vP.x*.75 - uT*7. + vK*40.);
    float w = mix(1.25, .22, smoothstep(.05, .75, t));
    a = (1. - smoothstep(w, w + px, abs(y)))*step(0., t)*(1. - smoothstep(.97, 1., t))*.95;
    float e = 1. - smoothstep(.85, .85 + px, length(vec2(vP.x + 4.1, y))); c = mix(c, uInk, e); a = max(a, e);
  }
  a *= vA*uAlpha; if (a < .004) discard; o = vec4(c*a, a);
}`;

/** a picture set down where it is told: the boats, the poles */
export const PROP_V = `#version 300 es
precision highp float;
in vec2 aAt; uniform vec2 uSize, uTurn; uniform vec4 uRect, uUv; out vec2 vUv;
void main(){
  vec2 e = (aAt - .5)*uRect.zw, p = uRect.xy + vec2(e.x*uTurn.x - e.y*uTurn.y, e.x*uTurn.y + e.y*uTurn.x);
  vUv = uUv.xy + aAt*uUv.zw; gl_Position = vec4(p.x/uSize.x*2. - 1., 1. - p.y/uSize.y*2., 0., 1.);
}`;
export const PROP_F = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D uPic; uniform vec3 uFog; uniform float uFar, uAlpha, uDim; out vec4 o;
void main(){ vec4 t = texture(uPic, vUv)*uAlpha; o = vec4(mix(t.rgb*uDim, uFog*t.a, uFar), t.a); }`;
