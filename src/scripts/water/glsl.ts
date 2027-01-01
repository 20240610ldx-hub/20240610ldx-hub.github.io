/** The shaders. Sunlit physically based surfaces with soft shadows, haze and a painted sky; water that mirrors the
    world; glass, vapour, running light; then shade in the corners, glow, soft focus, shafts of light, the change from
    one set to the next, and the film's tone. */

const COMMON = /* glsl */ `
precision highp float;
precision highp int;
uniform vec3 uSun, uSunCol, uSkyCol, uGndCol, uFogCol, uEye;
uniform vec4 uFog;        // density, height falloff, base height, sun glow
uniform float uTime, uNight, uBox;
uniform highp sampler2D uNoise;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f*f*(3.0-2.0*f); return texture(uNoise, (i + f + 0.5) / 256.0).r; }
float fbm(vec2 p){ return vn(p)*0.5333 + vn(p*2.03+17.1)*0.2667 + vn(p*4.11+3.7)*0.1333 + vn(p*8.23+9.3)*0.0667; }
vec3 skyColor(vec3 d){
  float h = d.y;
  vec3 c = mix(uFogCol, uSkyCol, pow(clamp(h*1.5, 0.0, 1.0), 0.55));
  c = mix(c, uSkyCol*0.55, smoothstep(0.45, 1.0, h));
  c = mix(c, uFogCol*0.85 + uGndCol*0.15, smoothstep(0.0, -0.3, h));
  float s = max(dot(d, uSun), 0.0);
  c += uSunCol * (pow(s, 6.0)*0.09 + pow(s, 48.0)*0.22) * uFog.w * (1.0 - 0.5*smoothstep(0.2, 0.9, h));
  return c;
}
vec3 haze(vec3 col, vec3 wp){
  if (uFog.x <= 0.0) return col;
  vec3 v = wp - uEye; float dist = length(v); vec3 d = v / max(dist, 1e-4);
  float hgt = exp(-max(0.0, (wp.y + uEye.y)*0.5 - uFog.z) * uFog.y);
  float f = 1.0 - exp(-pow(dist * uFog.x, 1.35) * (0.3 + 0.7*hgt));
  vec3 fc = skyColor(normalize(vec3(d.x, max(d.y, 0.035), d.z)));
  return mix(col, fc, clamp(f, 0.0, 1.0));
}
`;

/** noise in space, so nothing streaks across a sphere */
const NOISE3 = /* glsl */ `
float vn3(vec3 p){ vec3 i = floor(p), f = p - i; f = f*f*(3.0-2.0*f);
  float a = texture(uNoise, (i.xy + vec2(37.0, 17.0)*i.z + f.xy + 0.5) / 256.0).r;
  float b = texture(uNoise, (i.xy + vec2(37.0, 17.0)*(i.z+1.0) + f.xy + 0.5) / 256.0).r;
  return mix(a, b, f.z); }
float fbm3(vec3 p){ return vn3(p)*0.5333 + vn3(p*2.03+17.1)*0.2667 + vn3(p*4.11+3.7)*0.1333 + vn3(p*8.23+9.3)*0.0667; }
`;

/** softboxes that only reflections see: a wide one above, a tall strip to the left, a warm one behind */
const BOXES = /* glsl */ `
vec3 studioBox(vec3 d){
  if (uBox <= 0.0) return vec3(0.0);
  float a = smoothstep(0.78, 0.98, dot(d, vec3(0.25, 0.86, 0.45)));
  float b = smoothstep(0.90, 0.99, dot(normalize(vec3(d.x, d.y*0.3, d.z)), vec3(-0.952, 0.06, 0.30)));
  float c = smoothstep(0.93, 0.995, dot(normalize(vec3(d.x, d.y*0.4, d.z)), vec3(0.55, 0.12, -0.826)));
  return uBox * (vec3(1.5, 1.45, 1.38)*a + vec3(0.85, 0.98, 1.25)*b + vec3(1.35, 0.85, 0.55)*c);
}
`;

const SHADOW = /* glsl */ `
uniform highp sampler2DShadow uShadow;
uniform mat4 uSunVP;
uniform vec3 uShadowTexel;  // texel (uv), bias along the normal (world), softness (texels)
const vec2 POIS[16] = vec2[16](
  vec2(-0.942,-0.399), vec2(0.946,-0.769), vec2(-0.094,-0.929), vec2(0.345,0.294), vec2(-0.916,0.458), vec2(-0.815,-0.879), vec2(-0.383,0.277), vec2(0.975,0.756),
  vec2(0.443,-0.975), vec2(0.537,-0.474), vec2(-0.265,-0.419), vec2(0.792,0.191), vec2(-0.242,0.997), vec2(-0.814,0.914), vec2(0.200,0.786), vec2(0.144,-0.141));
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float shadowAt(vec3 wp, vec3 n){
  float slope = 1.0 - clamp(dot(n, uSun), 0.0, 1.0);
  vec4 p = uSunVP * vec4(wp + n * uShadowTexel.y * (0.6 + 1.6*slope), 1.0);
  vec3 q = p.xyz / p.w * 0.5 + 0.5;
  vec2 edge = abs(q.xy - 0.5);
  if (max(edge.x, edge.y) >= 0.499 || q.z >= 1.0) return 1.0;
  float a = ign(gl_FragCoord.xy) * 6.2831, ca = cos(a), sa = sin(a);
  mat2 R = mat2(ca, -sa, sa, ca);
  float s = 0.0;
  for (int i = 0; i < 16; i++) s += texture(uShadow, vec3(q.xy + R * POIS[i] * uShadowTexel.x * uShadowTexel.z, q.z - 0.0006));
  return mix(s / 16.0, 1.0, smoothstep(0.42, 0.499, max(edge.x, edge.y)));
}
`;

export const SOLID_V = /* glsl */ `#version 300 es
precision highp float;
layout(location=0) in vec3 p;
layout(location=1) in vec3 n;
layout(location=2) in vec3 col;
layout(location=3) in vec2 me;
layout(location=4) in vec4 m0;
layout(location=5) in vec4 m1;
layout(location=6) in vec4 m2;
layout(location=7) in vec3 tint;
layout(location=8) in vec4 par;
uniform mat4 uVP;
out vec3 vW; out vec3 vN; out vec3 vC; out vec2 vMe; out vec4 vPar; out vec3 vL;
void main(){
  vec4 q = vec4(p, 1.0);
  vec3 w = vec3(dot(m0, q), dot(m1, q), dot(m2, q));
  vec3 nn = vec3(dot(m0.xyz, n), dot(m1.xyz, n), dot(m2.xyz, n));
  vW = w; vN = nn; vC = col * tint; vMe = me; vPar = par; vL = p;
  gl_Position = uVP * vec4(w, 1.0);
}
`;

export const SOLID_F = /* glsl */ `#version 300 es
${COMMON}
${NOISE3}
${BOXES}
${SHADOW}
in vec3 vW; in vec3 vN; in vec3 vC; in vec2 vMe; in vec4 vPar; in vec3 vL;
uniform float uScan;      // the heat camera's line across the chip (below -900: off)
uniform float uHeat;
uniform float uClipY, uMirror;
uniform vec4 uLamp[8];
uniform vec3 uLampCol[8];
uniform highp sampler2D uBoard, uDie, uEarth;
out vec4 o;

vec3 heatRamp(float t){
  t = clamp(t, 0.0, 1.0);
  vec3 a = vec3(0.008, 0.01, 0.10), b = vec3(0.12, 0.015, 0.32), c = vec3(0.70, 0.05, 0.10), d = vec3(1.5, 0.42, 0.015), e = vec3(2.4, 1.8, 0.7);
  if (t < 0.25) return mix(a, b, t*4.0);
  if (t < 0.5) return mix(b, c, (t-0.25)*4.0);
  if (t < 0.75) return mix(c, d, (t-0.5)*4.0);
  return mix(d, e, (t-0.75)*4.0);
}
vec3 bumpy(vec3 N, vec2 p, float scale, float amp){
  float e = 0.35 / scale;
  float h = fbm(p*scale), hx = fbm((p + vec2(e, 0.0))*scale), hz = fbm((p + vec2(0.0, e))*scale);
  return normalize(N + vec3(h - hx, 0.0, h - hz) * amp);
}

void main(){
  if (vW.y < uClipY) discard;
  vec3 N = normalize(vN);
  bool front = gl_FrontFacing; if (uMirror > 0.5) front = !front;
  if (!front) N = -N;
  vec3 V = normalize(uEye - vW);
  int m = int(vMe.x + 0.5);
  if (m == 20) {                             // the planet: day, night, the lights of the night side, a rim of air
    vec3 n = normalize(vL);
    vec2 uv = vec2(atan(-n.z, n.x)/6.2831853 + 0.5, 0.5 - asin(clamp(n.y, -1.0, 1.0))/3.1415927);
    vec4 e = textureLod(uEarth, uv, 0.0);    // land, lights, dryness
    float nl = dot(N, uSun);
    float dayk = smoothstep(-0.10, 0.22, nl);
    vec3 surf = mix(vec3(0.008, 0.035, 0.095), mix(vec3(0.045, 0.085, 0.028), vec3(0.30, 0.22, 0.11), e.b), e.r);
    surf = mix(surf, vec3(0.75, 0.78, 0.82), smoothstep(0.86, 0.95, abs(n.y) + 0.05*fbm3(n*30.0)));
    vec3 cp = n*4.2;
    float cl = smoothstep(0.50, 0.80, fbm3(cp + fbm3(cp*2.3 + 7.0)*1.6) * 0.75 + 0.25*fbm3(cp*5.0));
    float coast = abs(e.r - textureLod(uEarth, uv + vec2(0.0011, 0.0), 0.0).r) + abs(e.r - textureLod(uEarth, uv + vec2(0.0, 0.0022), 0.0).r);
    vec3 lit = mix(surf, vec3(0.62, 0.65, 0.70), cl*0.82) * (max(nl, 0.0)*uSunCol + 0.015);
    lit += uSunCol * pow(max(dot(reflect(-uSun, N), V), 0.0), 60.0) * (1.0 - e.r) * (1.0 - cl) * 0.25;
    float lv = pow(e.g, 2.1);
    vec3 lights = mix(vec3(0.95, 0.52, 0.2), vec3(1.0, 0.82, 0.55), lv) * lv * 0.62 * (1.0 - cl*0.7);
    vec3 nightc = mix(vec3(0.0009, 0.0028, 0.010), vec3(0.0075, 0.0105, 0.017) + surf*0.04, e.r) + vec3(0.006, 0.018, 0.038)*min(coast, 1.0) + lights + vec3(0.003, 0.0055, 0.011)*cl;
    vec3 c = mix(nightc, lit, dayk);
    c += vec3(0.35, 0.13, 0.03) * smoothstep(0.14, 0.0, abs(nl - 0.02)) * 0.035;
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.2);
    c += vec3(0.12, 0.36, 1.0) * rim * (0.10 + 1.1*smoothstep(-0.35, 0.5, nl));
    o = vec4(c, 1.0);
    return;
  }
  vec3 base = vC;
  float rough = 0.78, metal = 0.0, ao = 1.0, wrap = 0.0;
  vec3 emit = vec3(0.0);
  float far = smoothstep(60.0, 260.0, distance(uEye, vW));

  if (m == 1) {                              // brushed steel
    metal = 1.0; rough = 0.30 + 0.16*vn(vec2(vW.x*0.7 + vW.z*0.7, vW.y*38.0));
  } else if (m == 4) { emit = base * (1.0 + vPar.x); base *= 0.04; rough = 0.3; }
  else if (m == 5) {                         // open ground: mottle at several sizes, a little relief
    float a = fbm(vW.xz * 0.021), b = fbm(vW.xz * 0.17), c = vn(vW.xz * 1.9);
    base *= 0.70 + 0.42*a + 0.22*b + 0.10*c*(1.0-far);
    base = mix(base, base*vec3(1.16, 1.02, 0.74), smoothstep(0.5, 0.75, fbm(vW.xz*0.008 + 31.0)));
    N = bumpy(N, vW.xz, 0.35, 0.5*(1.0-far)); rough = 0.94;
  } else if (m == 6) {                       // the die: its floorplan, a film that turns colour, the work as heat
    vec2 u = vL.xz / vec2(4.3, 3.6) + 0.5;
    vec4 t = texture(uDie, u);
    float facing = 1.0 - max(dot(N, V), 0.0);
    vec3 film = 0.5 + 0.5*cos(6.2831*(vec3(0.0, 0.33, 0.67) + facing*2.1 + t.r*1.4 + u.x*0.25));
    base = mix(vec3(0.010, 0.012, 0.018), film*0.30, t.g) * (0.55 + 0.75*t.b);
    metal = 1.0; rough = 0.14 + 0.2*(1.0 - t.g);
    float load = uHeat * t.a * (0.80 + 0.2*sin(uTime*2.6 + t.r*40.0));
    emit += heatRamp(load*0.92) * load * 0.75;
  } else if (m == 7) {                       // the board: copper under green, pads, printed marks
    vec2 u = vW.xz / 40.0;
    vec4 t = texture(uBoard, u);
    base = t.rgb; metal = t.a; rough = mix(0.36, 0.24, t.a);
    N = bumpy(N, vW.xz, 2.4, 0.05);
  } else if (m == 8) {                       // concrete: lifts, stains, pits
    vec2 s = vec2(vW.x + vW.z, vW.y);
    float a = fbm(vW.xz*0.09 + vW.y*0.07), st = fbm(vec2(s.x*0.45, s.y*0.035));
    float lift = smoothstep(0.06, 0.0, fract(vW.y / 3.0));
    base *= 0.80 + 0.38*a - 0.22*smoothstep(0.5, 0.78, st) - 0.12*lift + 0.08*(vn(s*4.0)-0.5)*(1.0-far);
    N = bumpy(N, s, 0.9, 0.35*(1.0-far)); rough = 0.88;
  } else if (m == 9) {                       // a wall of windows: lit at night
    vec2 s = vec2(abs(N.x) > abs(N.z) ? vW.z : vW.x, vW.y);
    vec2 cell = vec2(s.x / 1.6, s.y / 3.2);
    vec2 f = fract(cell);
    float pane = step(0.12, f.x) * step(f.x, 0.88) * step(0.22, f.y) * step(f.y, 0.82) * step(abs(N.y), 0.5);
    float on = step(0.56, hash(floor(cell) + floor(vW.x*0.05 + vW.z*0.05)*7.0));
    base = mix(base, vec3(0.03, 0.045, 0.06), pane);
    metal = pane*0.85; rough = mix(0.8, 0.08, pane);
    emit = vec3(1.25, 0.82, 0.42) * pane * on * uNight * (0.5 + 0.5*hash(floor(cell)+3.0));
  } else if (m == 10) { rough = 0.42 + 0.2*vn(vW.xz*2.0 + vW.y*2.0); base *= 0.94 + 0.12*fbm(vW.xz*0.8 + vW.y); }
  else if (m == 11) {                        // sand with wind ripples
    float a = fbm(vW.xz*0.05), r = sin(dot(vW.xz, vec2(2.2, 0.9)) + fbm(vW.xz*0.25)*7.0);
    base *= 0.86 + 0.26*a + 0.05*r*(1.0-far);
    N = normalize(N + vec3(0.09, 0.0, 0.035)*cos(dot(vW.xz, vec2(2.2, 0.9)) + fbm(vW.xz*0.25)*7.0)*(1.0-far)); rough = 0.95;
  } else if (m == 12) { float a = fbm(vW.xz*0.12); base *= 0.92 + 0.16*a; rough = 0.55; N = bumpy(N, vW.xz, 0.8, 0.25);
    float sparkle = step(0.996, vn(vW.xz*7.0 + V.xz*3.0)); emit += uSunCol*sparkle*0.25*(1.0-far); wrap = 0.25; }
  else if (m == 13) {                        // leaves: light comes through them
    float a = vn(vW.xz*2.3 + vW.y*3.1), b = vn(vW.xz*0.13);
    base *= 0.55 + 0.6*a + 0.35*b; rough = 0.85; wrap = 0.5; N = normalize(N + (vec3(a, vn(vW.zy*4.0), b) - 0.5)*0.9);
    emit += base * uSunCol * pow(max(dot(-V, uSun), 0.0), 3.0) * 0.35;
  } else if (m == 14) {                      // copper, turned and polished
    metal = 1.0; float brush = vn(vec2(vL.x*60.0, vL.z*1.4)); rough = 0.22 + 0.2*brush; base *= 0.88 + 0.24*vn(vL.xz*0.9);
  } else if (m == 15) {                      // asphalt
    base *= 0.82 + 0.3*fbm(vW.xz*0.4) + 0.2*(vn(vW.xz*9.0)-0.5)*(1.0-far); rough = 0.86;
  } else if (m == 16) {                      // rock and hillside: grass where it is flat, stone where it is steep
    float a = fbm(vW.xz*0.035), b = fbm(vW.xz*0.22 + vW.y*0.13);
    float steep = smoothstep(0.80, 0.55, N.y + (b - 0.5)*0.35);
    vec3 grass = mix(vec3(0.055, 0.085, 0.022), vec3(0.17, 0.155, 0.055), smoothstep(0.35, 0.68, a));
    vec3 stone = mix(vec3(0.13, 0.11, 0.09), vec3(0.34, 0.30, 0.25), b) * (0.75 + 0.5*vn(vec2(vW.x*0.08 + vW.z*0.08, vW.y*0.6)));
    base = mix(grass*(0.7 + 0.6*b), stone, steep) * (vC*2.0);
    N = bumpy(N, vW.xz, 0.11, 2.2*(1.0 - far*0.6)); rough = 0.93;
  } else if (m == 17) {                      // fields
    vec2 g = vW.xz / vec2(34.0, 52.0); vec2 id = floor(g + 0.35*vn(g.yx*0.7)); float h = hash(id);
    vec3 c = h < 0.3 ? vec3(0.085, 0.12, 0.028) : h < 0.55 ? vec3(0.26, 0.20, 0.07) : h < 0.8 ? vec3(0.13, 0.155, 0.035) : vec3(0.20, 0.13, 0.055);
    float rows = 0.9 + 0.1*sin((h < 0.5 ? vW.x : vW.z)*2.6)*(1.0-far);
    vec2 e = fract(g + 0.35*vn(g.yx*0.7)); float hedge = smoothstep(0.035, 0.0, min(e.x, e.y));
    base = mix(c*rows*(0.8 + 0.4*fbm(vW.xz*0.12)), vec3(0.035, 0.06, 0.016), hedge) * (vC*2.0); rough = 0.95;
  } else if (m == 18) { metal = 1.0; rough = 0.24 + 0.12*vn(vL.xz*3.0); }           // gold
  else if (m == 19) { rough = 0.28; base *= 0.96 + 0.08*vn(vW.xz*6.0); }           // glazed plastic

  if (m != 4 && m != 6) {                    // things that give off heat glow with it
    float h = vPar.y * uHeat;
    if (h > 0.001) emit += heatRamp(h) * h * 0.5;
  }

  // ---------- light
  float sh = shadowAt(vW, N);
  float ndl = dot(N, uSun), ndlw = clamp((ndl + wrap) / (1.0 + wrap), 0.0, 1.0);
  ndl = max(ndl, 0.0);
  float ndv = max(dot(N, V), 1e-3);
  vec3 H = normalize(uSun + V);
  float ndh = max(dot(N, H), 0.0), vh = max(dot(V, H), 0.0);
  rough = clamp(rough, 0.05, 1.0);
  float a = rough*rough, a2 = a*a;
  float dd = ndh*ndh*(a2 - 1.0) + 1.0;
  float D = a2 / (3.14159*dd*dd);
  float k = a*0.5;
  float Vis = 0.25 / ((ndv*(1.0-k) + k) * (ndl*(1.0-k) + k) + 1e-4);
  vec3 F0 = mix(vec3(0.04), base, metal);
  vec3 F = F0 + (1.0 - F0) * pow(clamp(1.0 - vh, 0.0, 1.0), 5.0);
  vec3 spec = min(D*Vis, 24.0) * F * 3.14159;
  vec3 diff = base * (1.0 - metal);
  vec3 col = (diff * (1.0 - F) * ndlw + spec * ndl) * uSunCol * sh;
  float up = N.y*0.5 + 0.5;
  vec3 irr = mix(uGndCol, uSkyCol, up) + uGndCol * uSunCol * 0.16 * (1.0 - up);
  ao *= 1.0 - 0.22 * exp(-max(vW.y, 0.0) * 1.4) * (1.0 - max(N.y, 0.0));
  col += diff * irr * ao;
  vec3 R = reflect(-V, N);
  vec3 env = R.y > 0.0 ? skyColor(R) : mix(skyColor(vec3(R.x, 0.0, R.z)), uGndCol*1.1, smoothstep(0.0, -0.4, R.y));
  env = mix(env, irr, rough*rough) + studioBox(R) * (1.0 - rough);
  vec3 Fe = F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(clamp(1.0 - ndv, 0.0, 1.0), 5.0);
  col += env * Fe * ao * mix(0.55, 1.0, metal);
  for (int i = 0; i < 8; i++) {
    if (uLamp[i].w <= 0.0) continue;
    vec3 L = uLamp[i].xyz - vW; float d2 = dot(L, L); L *= inversesqrt(d2);
    float at = uLamp[i].w / (1.0 + d2);
    vec3 Hl = normalize(L + V);
    float nh = max(dot(N, Hl), 0.0), d1 = nh*nh*(a2 - 1.0) + 1.0;
    col += uLampCol[i] * at * (diff * max(dot(N, L), 0.0) + F0 * min(a2/(d1*d1), 16.0) * 0.12);
  }
  col += emit;
  if (uScan > -900.0) {                      // the thermal camera: a line sweeping in from the right, heat behind it
    float d = vW.x - uScan;
    float line = exp(-d*d*22.0);
    float behind = smoothstep(0.0, 0.12, d);
    if (behind > 0.0) {
      vec2 q = vec2(abs(vW.x) - 10.5, mod(vW.z + 32.0, 16.0) - 8.0);
      float field = exp(-dot(q, q) / 26.0) * step(abs(vW.z), 33.0);
      float t = 0.13 + uHeat*(0.34*field + 0.55*vPar.y) + 0.05*N.y;
      if (m == 6) t = 0.55 + 0.45*uHeat*texture(uDie, vL.xz/vec2(4.3,3.6)+0.5).a;
      if (m == 14) t += 0.10;
      float detail = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 therm = heatRamp(t) * (0.55 + 0.45*up) * (0.75 + 0.5*clamp(detail, 0.0, 1.0));
      col = mix(col, therm, behind);
    }
    col += vec3(2.6, 1.4, 0.6) * line;
  }
  o = vec4(haze(col, vW), 1.0);
}
`;

export const DEPTH_F = /* glsl */ `#version 300 es
precision highp float;
void main(){}
`;

export const SKY_V = /* glsl */ `#version 300 es
precision highp float;
out vec2 v;
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); v = p*2.0-1.0; gl_Position = vec4(p*2.0-1.0, 1.0, 1.0); }
`;

export const SKY_F = /* glsl */ `#version 300 es
${COMMON}
${NOISE3}
in vec2 v;
uniform mat3 uRays;
uniform float uStars, uClouds;
out vec4 o;
void main(){
  vec3 d = normalize(uRays * vec3(v, 1.0));
  vec3 c = skyColor(d);
  float sd = max(dot(d, uSun), 0.0);
  c += uSunCol * smoothstep(0.99965, 0.99985, sd) * 5.0 * uClouds;      // the sun itself
  if (uClouds > 0.0 && d.y > -0.02) {
    vec2 q = d.xz / (abs(d.y) + 0.12);
    vec2 w = vec2(uTime*0.006, uTime*0.002);
    float n = fbm(q*1.1 + w) * 0.72 + fbm(q*3.1 - w*2.0 + 11.0) * 0.28;
    float cov = smoothstep(0.50, 0.74, n) * smoothstep(0.0, 0.16, d.y);
    float thick = smoothstep(0.55, 0.86, n);
    float lit = fbm(q*1.1 + w + normalize(uSun.xz + 1e-4)*0.06) - n;
    vec3 cloud = mix(uSkyCol*0.55 + uFogCol*0.45, uSunCol*0.55 + uFogCol*0.55, clamp(0.55 - lit*7.0, 0.0, 1.0));
    cloud += uSunCol * pow(sd, 6.0) * (1.0 - thick) * 0.5;
    c = mix(c, cloud * (1.0 - 0.25*thick), cov * 0.9 * uClouds);
  }
  if (uStars > 0.0 && (d.y > 0.02 || uStars > 1.5)) {
    vec2 s = vec2(atan(d.z, d.x)*220.0, asin(d.y)*220.0);
    vec2 id = floor(s); float h = hash(id);
    float star = step(0.985, h) * smoothstep(0.30, 0.0, length(fract(s) - 0.5 - (vec2(hash(id+1.7), hash(id+9.1)) - 0.5)*0.4));
    c += mix(vec3(0.7,0.8,1.0), vec3(1.0,0.86,0.7), hash(id+4.0)) * star * min(uStars, 1.0) * (uStars > 1.5 ? 0.8 : smoothstep(0.02, 0.35, d.y)) * (0.35 + 1.4*pow(fract(h*97.0), 6.0));
    c += vec3(0.05, 0.06, 0.09) * smoothstep(0.55, 0.9, uStars > 1.5 ? fbm3(d*3.0) : fbm(d.xz*4.0 + d.y*3.0)) * min(uStars, 1.0) * (uStars > 1.5 ? 0.25 : abs(d.y));
  }
  o = vec4(c, 1.0);
}
`;

export const GLASS_F = /* glsl */ `#version 300 es
${COMMON}
${BOXES}
in vec3 vW; in vec3 vN; in vec3 vC; in vec2 vMe; in vec4 vPar; in vec3 vL;
out vec4 o;
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(uEye - vW);
  if (int(vMe.x + 0.5) == 21) {
    float nv = clamp(dot(normalize(vN), V), 0.0, 1.0);
    float a = smoothstep(0.0, 0.16, nv) * exp(-nv*9.0) * 1.7;
    float l = smoothstep(-0.35, 0.45, dot(normalize(vN), uSun));
    vec3 col = mix(vec3(0.02, 0.07, 0.22), vec3(0.25, 0.62, 1.6), l);
    o = vec4(col*a, a*0.35);
    return;
  }
  float f = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.6);
  vec3 R = reflect(-V, N);
  vec3 env = (R.y > 0.0 ? skyColor(R) : uGndCol) + studioBox(R) * 0.8;
  float hl = pow(max(dot(R, uSun), 0.0), 160.0) * 2.0 + pow(max(dot(R, normalize(vec3(-uSun.x, uSun.y*0.6, -uSun.z))), 0.0), 60.0) * 0.5;
  float a = clamp(0.02 + f*0.16 + vPar.x, 0.0, 0.96);
  vec3 col = vC * (0.35 + 0.4*(N.y*0.5+0.5)) * a + env * (0.015 + 0.24*f) + uSunCol * hl * 0.6;
  o = vec4(haze(col, vW), clamp(a + hl*0.4, 0.0, 1.0));
}
`;

export const WATER_F = /* glsl */ `#version 300 es
${COMMON}
${SHADOW}
in vec3 vW; in vec3 vN; in vec3 vC; in vec2 vMe; in vec4 vPar; in vec3 vL;
uniform highp sampler2D uDepth, uRefl;
uniform float uHasRefl;
uniform vec4 uScreen;   // 1/width, 1/height, near, far
uniform vec4 uPaint;    // share charged to power, how strongly shown, cell size
out vec4 o;
float lin(float d){ float n = uScreen.z, f = uScreen.w; return 2.0*n*f/(f+n-(d*2.0-1.0)*(f-n)); }
void main(){
  if (vPar.w < -0.5) {                       // a studio sweep: silver by day, black by night, mirroring softly what stands on it
    vec3 Vd = normalize(uEye - vW);
    vec2 uv = gl_FragCoord.xy * uScreen.xy;
    float r = length(vW.xz) / vPar.z;
    float rad = 0.0035 + 0.012 * smoothstep(0.0, 1.0, r);
    vec3 acc = vec3(0.0);
    float a0 = hash(gl_FragCoord.xy) * 6.2831;
    for (int i = 0; i < 20; i++) {
      float fi = (float(i) + 0.5) / 20.0, a = a0 + float(i)*2.39996;
      acc += texture(uRefl, clamp(uv + vec2(cos(a)*uScreen.x/uScreen.y, sin(a)) * sqrt(fi) * rad, vec2(0.002), vec2(0.998))).rgb;
    }
    vec3 refl = uHasRefl > 0.5 ? acc / 20.0 : skyColor(vec3(-Vd.x, Vd.y, -Vd.z));
    float fres = pow(1.0 - clamp(Vd.y, 0.0, 1.0), 4.0);
    float kr = mix(0.15, 0.13, uNight) + fres * 0.4;
    vec3 base = mix(vec3(0.82, 0.845, 0.89), vec3(0.0012, 0.0015, 0.0022), uNight);
    float sh = shadowAt(vW, vec3(0.0, 1.0, 0.0));
    vec3 lit = base * (uSunCol * max(uSun.y, 0.0) * mix(0.25, 0.5, sh) + uSkyCol * 0.62 + uGndCol * 0.2);
    lit *= 1.0 + 0.10 * (1.0 - smoothstep(0.0, 0.7, r));
    vec3 col = lit * (1.0 - kr) + refl * kr;
    col = mix(col, skyColor(normalize(vec3(-Vd.x, 0.002, -Vd.z))), smoothstep(0.55, 1.5, r));
    o = vec4(col, 1.0);
    return;
  }
  vec3 V = normalize(uEye - vW);
  float k = max(0.02, vPar.z);
  float dist = distance(uEye, vW);
  float calm = 1.0 / (1.0 + dist * k * 0.012);
  vec2 p = vW.xz * k;
  float t = uTime;
  vec2 g = vec2(0.0);
  float a = 0.55;
  mat2 M = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    vec2 q = p + vec2(t*0.09, t*0.055)*(1.0 + float(i)*0.6);
    float h = vn(q), hx = vn(q + vec2(0.18, 0.0)), hz = vn(q + vec2(0.0, 0.18));
    g += vec2(hx - h, hz - h) * a / 0.18;
    p = M * p * 2.03 + 4.7; a *= 0.56;
  }
  float gust = smoothstep(0.35, 0.65, vn(vW.xz*k*0.09 + t*0.012));
  g *= (0.12 + 0.20*gust) * calm * max(0.25, vPar.w);
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  float fres = 0.02 + 0.98*pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 5.0);
  vec3 R = reflect(-V, N); R.y = abs(R.y);
  vec2 uv = gl_FragCoord.xy * uScreen.xy;
  vec3 refl = uHasRefl > 0.5 ? texture(uRefl, clamp(uv + vec2(N.x, N.z) * 0.06, vec2(0.002), vec2(0.998))).rgb : skyColor(R);
  float thick = max(0.0, lin(texture(uDepth, uv).r) - lin(gl_FragCoord.z));
  float sh = shadowAt(vW, vec3(0.0, 1.0, 0.0));
  float deep = 1.0 - exp(-thick * 0.22);
  vec3 body = mix(vC*2.6 + vec3(0.012, 0.03, 0.02), vC, deep) * (uSunCol*(0.18 + 0.32*sh) + uSkyCol*0.9);
  vec3 col = mix(body, refl, clamp(fres*1.05, 0.0, 1.0));
  float gl = pow(max(dot(R, uSun), 0.0), 420.0) * 9.0 * sh * (0.6 + 0.8*gust);
  col += uSunCol * gl;
  float foam = smoothstep(0.9, 0.0, thick + (vn(vW.xz*1.7 + t*0.4) - 0.5)*0.9) * step(0.5, vPar.w);
  col = mix(col, (uSunCol*0.45 + uSkyCol*0.6), foam*0.75);
  if (vPar.x > 0.5 && uPaint.y > 0.001) {   // the lake ruled into hexagons; some are written off to power
    vec2 hp = vW.xz / uPaint.z;
    vec2 s = vec2(1.0, 1.7320508);
    vec2 h1 = mod(hp, s) - s*0.5, h2 = mod(hp - s*0.5, s) - s*0.5;
    vec2 gv = dot(h1, h1) < dot(h2, h2) ? h1 : h2;
    vec2 id = floor((hp - gv)*2.0 + 0.5);
    float d = 0.5 - max(abs(gv.x), dot(abs(gv), normalize(s)));
    float aa = max(fwidth(hp.x), 0.01);
    float line = 1.0 - smoothstep(0.02, 0.02 + aa*1.5, d);
    float charged = step(hash(id*0.731 + 4.2), uPaint.x);
    vec3 amber = vec3(1.55, 0.72, 0.08), pale = vec3(0.30, 0.55, 0.62);
    col = mix(col, amber*(0.30 + 0.55*(uSunCol.r*0.12 + 0.5)), charged*uPaint.y*0.62);
    col = mix(col, mix(pale, amber*1.6, charged), line*uPaint.y*0.75);
  }
  o = vec4(haze(col, vW), 1.0);
}
`;

/** floating things: vapour, streaks of light along a curve, motes of dust */
export const PUFF_V = /* glsl */ `#version 300 es
precision highp float;
layout(location=0) in vec2 c;
layout(location=1) in vec4 a0;   // start, phase
layout(location=2) in vec4 a1;   // control, size
layout(location=3) in vec4 a2;   // end, speed
layout(location=4) in vec4 a3;   // colour, kind
uniform mat4 uVP;
uniform vec3 uCamR, uCamU, uEye;
uniform float uTime;
uniform float uFlow;
out vec2 vC; out vec4 vCol; out float vKind; out vec3 vW; out float vSeed;
void main(){
  float t = fract(uTime * a2.w + a0.w);
  float kind = a3.w;
  vec3 p; float size = a1.w; float alpha = 1.0;
  vec3 R = uCamR, U = uCamU;
  float s = fract(a0.w * 17.3);
  if (kind < 0.5) {
    p = mix(a0.xyz, a2.xyz, 1.0 - (1.0-t)*(1.0-t));
    vec3 drift = vec3(sin(t*6.0 + s*20.0), 0.0, cos(t*5.0 + s*31.0)) * size * 0.6 * t;
    p += drift + (a1.xyz - a0.xyz) * t * t;
    size *= 0.5 + 1.9*t;
    alpha = smoothstep(0.0, 0.10, t) * (1.0 - smoothstep(0.5, 1.0, t)) * uFlow;
  } else if (kind < 1.5) {
    float u = t;
    p = (1.0-u)*(1.0-u)*a0.xyz + 2.0*u*(1.0-u)*a1.xyz + u*u*a2.xyz;
    vec3 d = normalize(2.0*(1.0-u)*(a1.xyz-a0.xyz) + 2.0*u*(a2.xyz-a1.xyz));
    R = d; U = normalize(cross(d, normalize(uEye - p)));
    alpha = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.94, 1.0, t)) * uFlow;
    p += (R * c.x * size * 5.0 + U * c.y * size);
    vC = c; vCol = vec4(a3.rgb, alpha); vKind = kind; vW = p; vSeed = a0.w;
    gl_Position = uVP * vec4(p, 1.0); return;
  } else if (kind > 2.5) {
    float h = t, ang = uTime*(0.9 + s) + a0.w*6.2831*7.0;
    float rad = size*(0.5 + 3.5*h) * (0.75 + 0.5*s);
    p = a0.xyz + vec3(cos(ang)*rad + sin(h*5.0 + uTime*0.6)*size, h*a2.y, sin(ang)*rad);
    size *= 0.7 + 1.6*h;
    alpha = smoothstep(0.0, 0.06, t) * (1.0 - smoothstep(0.55, 1.0, t)) * uFlow;
    kind = 0.0;
  } else {
    p = a0.xyz + vec3(sin(uTime*a2.w*3.0 + s*30.0), sin(uTime*a2.w*2.0 + s*17.0), cos(uTime*a2.w*2.6 + s*11.0)) * a2.xyz;
    alpha = 0.35 + 0.65*abs(sin(uTime*a2.w*4.0 + s*50.0));
  }
  vec3 w = p + (R * c.x + U * c.y) * size;
  vC = c; vCol = vec4(a3.rgb, alpha); vKind = kind; vW = w; vSeed = a0.w;
  gl_Position = uVP * vec4(w, 1.0);
}
`;

export const PUFF_F = /* glsl */ `#version 300 es
${COMMON}
in vec2 vC; in vec4 vCol; in float vKind; in vec3 vW; in float vSeed;
uniform highp sampler2D uDepth;
uniform vec4 uScreen;
uniform float uSoft;
out vec4 o;
float lin(float d){ float n = uScreen.z, f = uScreen.w; return 2.0*n*f/(f+n-(d*2.0-1.0)*(f-n)); }
void main(){
  float r = length(vC);
  if (vKind < 0.5) {
    if (r > 1.0) discard;
    float n = fbm(vC*2.1 + vec2(vSeed*91.0, uTime*0.06));
    float n2 = fbm(vC*4.3 - vec2(vSeed*13.0, uTime*0.09));
    float a = smoothstep(1.0, 0.1, r + (n - 0.5)*1.25) * (0.55 + 0.9*n2) * 0.30 * vCol.a;
    vec3 nn = normalize(vec3(vC.x + (n-0.5), vC.y + (n2-0.5), sqrt(max(0.0, 1.0 - r*r))));
    vec3 V = normalize(uEye - vW);
    vec3 X = normalize(cross(vec3(0,1,0), V)), Y = cross(V, X);
    float lit = clamp(dot(nn, vec3(dot(uSun, X), dot(uSun, Y), dot(uSun, V)))*0.55 + 0.5, 0.0, 1.0);
    float back = pow(max(dot(-V, uSun), 0.0), 8.0);
    vec3 col = vCol.rgb * (uSkyCol*0.8 + uGndCol*0.3 + uSunCol*(0.18 + 0.62*lit + 1.2*back*(1.0-r)));
    float sd = lin(texture(uDepth, gl_FragCoord.xy * uScreen.xy).r), pd = lin(gl_FragCoord.z);
    a *= clamp((sd - pd) / uSoft + 0.15, 0.0, 1.0);
    o = vec4(haze(col, vW)*a, a);
  } else if (vKind < 1.5) {
    float a = exp(-vC.y*vC.y*7.0) * smoothstep(-1.0, 0.75, vC.x) * smoothstep(1.0, 0.75, vC.x) * vCol.a;
    o = vec4(haze(vCol.rgb*mix(1.35, 3.2, uNight), vW)*a, a*mix(0.8, 0.15, uNight));
  } else {
    float a = smoothstep(1.0, 0.0, r) * vCol.a;
    o = vec4(vCol.rgb*a, a*0.2);
  }
}
`;

/** glowing lines: par.x brightness, par.z how fast, par.w dash length */
export const FLOW_F = /* glsl */ `#version 300 es
${COMMON}
in vec3 vW; in vec3 vN; in vec3 vC; in vec2 vMe; in vec4 vPar; in vec3 vL;
uniform float uClipY;
out vec4 o;
void main(){
  if (vW.y < uClipY) discard;
  vec3 N = normalize(vN); vec3 V = normalize(uEye - vW);
  float along = vMe.y;
  float len = max(vPar.w, 0.001);
  float d = fract(along / len - uTime * vPar.z);
  float dash = smoothstep(0.0, 0.5, d) * smoothstep(1.0, 0.82, d);
  float core = pow(abs(dot(N, V)), 1.4);
  vec3 col = vC * (0.22 + 1.5*dash) * (0.35 + 0.65*core) * vPar.x;
  float a = clamp((0.28 + 0.62*dash) * (0.3 + 0.7*core), 0.0, 1.0);
  o = vec4(haze(col * mix(0.7, 1.0, uNight), vW) * a, a * mix(0.92, 0.62, uNight));
}
`;

export const POST_V = SKY_V;

export const AO_F = /* glsl */ `#version 300 es
precision highp float;
in vec2 v;
uniform highp sampler2D uDepth;
uniform vec4 uCam;   // near, far, radius, _
uniform vec4 uProj;  // tanX, tanY, ox, oy
out vec4 o;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float lin(float d){ float n = uCam.x, f = uCam.y; return 2.0*n*f/(f+n-(d*2.0-1.0)*(f-n)); }
vec3 viewPos(vec2 uv, float z){ return vec3((uv*2.0-1.0 - uProj.zw)*uProj.xy*z, -z); }
vec3 at(vec2 uv){ return viewPos(uv, lin(texture(uDepth, uv).r)); }
void main(){
  vec2 uv = v*0.5+0.5;
  float d = texture(uDepth, uv).r;
  if (d >= 0.99999) { o = vec4(1.0); return; }
  vec3 P = viewPos(uv, lin(d));
  vec2 px = 1.0/vec2(textureSize(uDepth,0));
  vec3 Pr = at(uv + vec2(px.x,0.0)) - P, Pl = P - at(uv - vec2(px.x,0.0));
  vec3 Pu = at(uv + vec2(0.0,px.y)) - P, Pd = P - at(uv - vec2(0.0,px.y));
  vec3 dx = abs(Pr.z) < abs(Pl.z) ? Pr : Pl;
  vec3 dy = abs(Pu.z) < abs(Pd.z) ? Pu : Pd;
  vec3 N = normalize(cross(dx, dy));
  float z = -P.z, rad = uCam.z;
  float ang = ign(gl_FragCoord.xy) * 6.2831;
  float occ = 0.0;
  for (int i = 0; i < 16; i++) {
    float fi = (float(i) + 0.5) / 16.0;
    float a = ang + float(i) * 2.39996;
    float r = fi * fi * 0.8 + 0.2 * fi;
    vec2 q = uv + vec2(cos(a), sin(a)) * r * rad / (uProj.xy * z) * 0.5;
    vec3 V = at(q) - P;
    float l2 = dot(V, V);
    float c = max(dot(V, N) - 0.002*z - 0.02*rad, 0.0) / sqrt(l2 + 1e-5);
    occ += c * smoothstep(rad*1.6, rad*0.4, sqrt(l2));
  }
  o = vec4(clamp(1.0 - occ / 16.0 * 2.3, 0.0, 1.0));
}
`;

/** down the glow's chain: thirteen taps, no fireflies */
export const DOWN_F = /* glsl */ `#version 300 es
precision highp float;
in vec2 v; uniform sampler2D uTex; uniform float uThresh; out vec4 o;
vec3 s(vec2 uv){ return texture(uTex, uv).rgb; }
float w(vec3 c){ return uThresh >= 0.0 ? 1.0 / (1.0 + max(c.r, max(c.g, c.b))) : 1.0; }
void main(){
  vec2 uv = v*0.5+0.5; vec2 p = 1.0/vec2(textureSize(uTex,0));
  vec3 a = s(uv + p*vec2(-2,-2)), b = s(uv + p*vec2(0,-2)), c = s(uv + p*vec2(2,-2));
  vec3 d = s(uv + p*vec2(-2,0)), e = s(uv), f = s(uv + p*vec2(2,0));
  vec3 g = s(uv + p*vec2(-2,2)), h = s(uv + p*vec2(0,2)), i = s(uv + p*vec2(2,2));
  vec3 j = s(uv + p*vec2(-1,-1)), k = s(uv + p*vec2(1,-1)), l = s(uv + p*vec2(-1,1)), m = s(uv + p*vec2(1,1));
  vec3 g0 = (j+k+l+m)*0.25, g1 = (a+b+d+e)*0.25, g2 = (b+c+e+f)*0.25, g3 = (d+e+g+h)*0.25, g4 = (e+f+h+i)*0.25;
  float w0 = w(g0)*0.5, w1 = w(g1)*0.125, w2 = w(g2)*0.125, w3 = w(g3)*0.125, w4 = w(g4)*0.125;
  vec3 r = (g0*w0 + g1*w1 + g2*w2 + g3*w3 + g4*w4) / (w0+w1+w2+w3+w4);
  if (uThresh >= 0.0) { float br = max(r.r, max(r.g, r.b)); float soft = clamp(br - uThresh + 0.5, 0.0, 1.0); soft = soft*soft*0.5; r *= max(soft, br - uThresh) / max(br, 1e-4); }
  o = vec4(r, 1.0);
}
`;

export const UP_F = /* glsl */ `#version 300 es
precision highp float;
in vec2 v; uniform sampler2D uTex; out vec4 o;
void main(){
  vec2 uv = v*0.5+0.5; vec2 p = 1.0/vec2(textureSize(uTex,0));
  vec3 r = texture(uTex, uv).rgb*4.0;
  r += (texture(uTex, uv + p*vec2(-1,0)).rgb + texture(uTex, uv + p*vec2(1,0)).rgb + texture(uTex, uv + p*vec2(0,-1)).rgb + texture(uTex, uv + p*vec2(0,1)).rgb)*2.0;
  r += texture(uTex, uv + p*vec2(-1,-1)).rgb + texture(uTex, uv + p*vec2(1,-1)).rgb + texture(uTex, uv + p*vec2(-1,1)).rgb + texture(uTex, uv + p*vec2(1,1)).rgb;
  o = vec4(r/16.0 * 0.82, 1.0);
}
`;

/** the lens out of focus: samples gathered over a disc, each counted only if its own blur reaches this far */
export const DOF_F = /* glsl */ `#version 300 es
precision highp float;
in vec2 v; uniform sampler2D uTex; uniform highp sampler2D uDepth;
uniform vec4 uCam;   // near, far, focus, strength
out vec4 o;
float lin(float d){ float n = uCam.x, f = uCam.y; return 2.0*n*f/(f+n-(d*2.0-1.0)*(f-n)); }
float coc(float z){ return clamp(abs(z - uCam.z) / max(z, 1e-3) * uCam.w, 0.0, 1.0); }
void main(){
  vec2 uv = v*0.5+0.5;
  vec2 size = vec2(textureSize(uTex, 0));
  float maxR = size.y * 0.022;
  float zc = lin(texture(uDepth, uv).r), cc = coc(zc);
  vec3 acc = texture(uTex, uv).rgb; float tot = 1.0;
  float spin = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831;
  for (int i = 1; i < 48; i++) {
    float fi = float(i);
    float r = sqrt(fi / 48.0) * maxR, a = fi * 2.39996 + spin;
    vec2 q = uv + vec2(cos(a), sin(a)) * r / size;
    float zs = lin(texture(uDepth, q).r), cs = coc(zs);
    float reach = (zs < zc ? cs : min(cs, cc)) * maxR;
    float got = smoothstep(r - 1.5, r + 1.5, reach);
    vec3 s = texture(uTex, q).rgb;
    float boost = 1.0 + min(2.0, 0.25*max(0.0, max(s.r, max(s.g, s.b)) - 1.0));
    vec3 val = mix(acc/tot, s, got);
    float wv = mix(1.0, boost, got);
    acc += val*wv; tot += wv;
  }
  o = vec4(acc/tot, max(cc, 0.0));
}
`;

/** shafts of light: the sky around the sun, drawn out along the lines that run from it */
export const RAYS_F = /* glsl */ `#version 300 es
precision highp float;
in vec2 v; uniform sampler2D uTex; uniform highp sampler2D uDepth; uniform vec2 uSunAt; uniform float uAspect; out vec4 o;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  vec2 uv = v*0.5+0.5;
  vec2 d = (uSunAt - uv) / 36.0;
  vec2 q = uv + d*ign(gl_FragCoord.xy);
  vec3 acc = vec3(0.0); float decay = 1.0;
  for (int i = 0; i < 36; i++) {
    float sky = step(0.99999, texture(uDepth, q).r);
    float near = exp(-length((q - uSunAt)*vec2(uAspect, 1.0))*4.5);
    acc += texture(uTex, q).rgb * sky * near * decay;
    decay *= 0.955; q += d;
  }
  o = vec4(acc / 14.0, 1.0);
}
`;

/** the film: a filmic curve with soft shoulders (AgX), the look's own grade */
const TONE = /* glsl */ `
uniform vec3 uLift, uGain;
uniform float uExposure, uSat, uContrast;
vec3 agxCurve(vec3 x){ vec3 x2 = x*x, x4 = x2*x2; return 15.5*x4*x2 - 40.14*x4*x + 31.96*x4 - 6.868*x2*x + 0.4298*x2 + 0.1191*x - 0.00232; }
vec3 film(vec3 c){
  c *= uExposure;
  const mat3 A = mat3(0.842479, 0.042328, 0.042376, 0.078434, 0.878469, 0.078434, 0.079224, 0.079166, 0.879143);
  const mat3 B = mat3(1.196879, -0.052897, -0.052972, -0.098021, 1.151903, -0.098043, -0.099030, -0.098961, 1.151074);
  c = A * max(c, vec3(1e-5));
  c = clamp(log2(c), -12.47393, 4.026069);
  c = (c + 12.47393) / 16.499999;
  c = agxCurve(c);
  c = pow(max(c, 0.0), vec3(uContrast));
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = l + (c - l) * uSat;
  c = B * c;
  c = clamp(c, 0.0, 1.0);
  c = c * uGain + uLift * (1.0 - c);
  return clamp(c, 0.0, 1.0);
}
`;

export const DEVELOP_F = /* glsl */ `#version 300 es
precision highp float;
in vec2 v;
uniform sampler2D uTex, uGlow, uDof, uOcc, uRays;
uniform highp sampler2D uDepth;
uniform vec4 uCam;    // near, far, focus, soft focus
uniform vec3 uMixes;  // shade, glow, shafts
${TONE}
out vec4 o;
float lin(float d){ float n = uCam.x, f = uCam.y; return 2.0*n*f/(f+n-(d*2.0-1.0)*(f-n)); }
void main(){
  vec2 uv = v*0.5+0.5;
  vec3 c = texture(uTex, uv).rgb;
  float d = texture(uDepth, uv).r;
  if (uMixes.x > 0.0 && d < 0.99999) {
    vec2 px = 1.0/vec2(textureSize(uOcc,0));
    float z = lin(d), acc = 0.0, tot = 0.0;
    for (int i = -2; i <= 1; i++) for (int j = -2; j <= 1; j++) {
      vec2 q = uv + (vec2(float(i), float(j)) + 0.5)*px;
      float w = exp(-abs(lin(texture(uDepth, q).r) - z) / (z*0.02 + 0.02));
      acc += texture(uOcc, q).r*w; tot += w;
    }
    c *= mix(1.0, tot > 1e-4 ? acc/tot : 1.0, uMixes.x);
  }
  if (uCam.w > 0.0) {
    float z = lin(d);
    float coc = clamp(abs(z - uCam.z) / max(z, 1e-3) * uCam.w, 0.0, 1.0);
    vec2 hp = 0.75/vec2(textureSize(uDof,0));
    vec4 b = 0.25*(texture(uDof, uv+vec2(-hp.x,-hp.y)) + texture(uDof, uv+vec2(hp.x,-hp.y)) + texture(uDof, uv+vec2(-hp.x,hp.y)) + texture(uDof, uv+vec2(hp.x,hp.y)));
    c = mix(c, b.rgb, smoothstep(0.06, 0.4, max(coc, b.a*0.8)));
  }
  c += texture(uGlow, uv).rgb * uMixes.y;
  if (uMixes.z > 0.0) c += texture(uRays, uv).rgb * uMixes.z;
  o = vec4(film(c), 1.0);
}
`;

/** onto the screen: one finished picture, or the change from one set to the next */
export const FINAL_F = /* glsl */ `#version 300 es
precision highp float;
in vec2 v;
uniform sampler2D uA, uB;
uniform float uMix;
uniform int uWipe;
uniform vec4 uWipeAt;
uniform float uTime, uVignette, uGrain, uAspect, uFade;
uniform vec3 uEdge;
out vec4 o;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
float grain(uvec2 p, uint t){ uint n = p.x*1597334673u + p.y*3812015801u + t*2798796415u; n = (n ^ (n >> 16u))*2246822519u; n ^= n >> 13u; return float(n >> 8u) / 16777215.0; }
vec2 mir(vec2 u){ return 1.0 - abs(1.0 - mod(u, 2.0)); }
vec3 A(vec2 uv){ return texture(uA, mir(uv)).rgb; }
vec3 B(vec2 uv){ return texture(uB, mir(uv)).rgb; }
void main(){
  vec2 uv = v*0.5+0.5;
  float asp = uAspect;
  vec3 c;
  float m = uMix;
  vec3 edge = vec3(0.0);
  float fringe = 1.0;
  if (m <= 0.0 || uWipe == 7) {
    // a little colour fringe towards the corners
    vec2 d = (uv - 0.5); float k = dot(d, d) * 0.0042;
    c = m <= 0.0 ? vec3(A(uv - d*k).r, A(uv).g, A(uv + d*k).b) : B(uv);
  } else if (uWipe == 1) {                     // fly in: A rushes past towards a point, B grows out of it
    vec2 q = uWipeAt.xy;
    float e = m*m*(3.0-2.0*m);
    vec2 ua = q + (uv - q) / (1.0 + e*e*7.0);
    vec2 ub = 0.5 + (uv - 0.5) * mix(0.78, 1.0, e) + (q - 0.5) * (1.0 - e) * 0.18;
    float r = length((uv - q) * vec2(asp, 1.0));
    float R = e*e*1.9 + e*0.12;
    float open = smoothstep(R + 0.012, R - 0.045, r);
    vec3 a = vec3(0.0); for (int i = 0; i < 12; i++) a += A(mix(ua, q, float(i)/12.0 * e * 0.16));
    a /= 12.0;
    c = mix(a, B(ub), open);
    edge = uEdge * exp(-pow((r - R + 0.016)*55.0, 2.0)) * e * (1.0-e) * 0.55;
  } else if (uWipe == 2) {                     // heat: the picture wavers and rises, the next comes up from below
    float n = vnoise(vec2(uv.x*18.0, uv.y*7.0 - uTime*2.0)), n2 = vnoise(vec2(uv.x*47.0, uv.y*19.0 - uTime*3.5));
    float front = m*1.6 - 0.3;
    float d = uv.y - front - (n-0.5)*0.24 - (n2-0.5)*0.09;
    float k = smoothstep(0.05, -0.05, d);
    float w = smoothstep(0.35, 0.0, abs(d));
    vec2 wav = vec2((n-0.5)*0.045 + (n2-0.5)*0.015, (n2-0.5)*0.02) * w;
    c = mix(A(uv + wav + vec2(0.0, -m*0.05)), B(uv - wav*0.6 + vec2(0.0, (1.0-m)*0.06)), k);
    edge = uEdge * (exp(-d*d*380.0)*1.8 + exp(-d*d*25.0)*0.25) * sin(m*3.14159);
  } else if (uWipe == 3) {                     // along a sagging wire, a spark running on it
    float sag = (uv.x - 0.5)*(uv.x - 0.5)*0.55;
    float front = mix(-0.45, 1.45, m*m*(3.0-2.0*m));
    float d = uv.x + (uv.y - 0.5)*0.35 - front + sag;
    float k = smoothstep(0.004, -0.004, d);
    c = mix(A(0.5 + (uv - 0.5)*(1.0 - 0.24*m) + vec2(m*0.12, 0.0)), B(0.5 + (uv - 0.5)*(0.76 + 0.24*m) - vec2((1.0-m)*0.12, 0.0)), k);
    float spark = exp(-pow((uv.y - (0.12 + 0.76*fract(uTime*0.5)))*9.0, 2.0));
    float jag = vnoise(vec2(uv.y*60.0, uTime*18.0)) - 0.5;
    float dj = d + jag*0.012*spark;
    edge = uEdge * (exp(-dj*dj*26000.0) * (1.2 + 5.0*spark) + exp(-d*d*900.0)*0.25) * sin(m*3.14159);
  } else if (uWipe == 4) {                     // upright slats turning over
    float n = 13.0;
    float i = floor(uv.x*n), f = fract(uv.x*n);
    float t = clamp(m*1.65 - i/n*0.65, 0.0, 1.0);
    t = t*t*(3.0-2.0*t);
    float w = abs(cos(t*3.14159));
    float fx = (f - 0.5) / max(w, 0.02) + 0.5;
    float persp = 1.0 + (f - 0.5)*(1.0 - w)*(t < 0.5 ? 0.35 : -0.35);
    vec2 u2 = vec2((i + fx)/n, (uv.y - 0.5)*persp + 0.5);
    if (fx < 0.0 || fx > 1.0 || u2.y < 0.0 || u2.y > 1.0) c = vec3(0.003);
    else c = (t < 0.5 ? A(u2) : B(u2)) * (0.22 + 0.78*w);
    edge = uEdge * smoothstep(0.03, 0.0, min(fx, 1.0-fx)) * (1.0 - w) * 0.6 * step(0.0, fx) * step(fx, 1.0);
  } else if (uWipe == 5) {                     // an iris closing on one point and opening on the next
    vec2 q = uWipeAt.xy;
    float r = length((uv - q) * vec2(asp, 1.0));
    float k = m < 0.5 ? mix(1.9, 0.0, smoothstep(0.0, 0.5, m)) : mix(0.0, 1.9, smoothstep(0.5, 1.0, m));
    c = (m < 0.5 ? A(uv) : B(uv)) * smoothstep(k + 0.003, k - 0.003, r);
    edge = uEdge * exp(-pow((r - k)*120.0, 2.0)) * 1.4;
  } else if (uWipe == 6) {                     // a drop of water: the next seen through it, then filling the frame
    vec2 q = uWipeAt.xy;
    float e = m*m*(3.0-2.0*m);
    vec2 d = (uv - q) * vec2(asp, 1.0);
    float r = length(d), R = e*e*2.2 + e*0.09;
    float inside = smoothstep(R + 0.002, R - 0.002, r);
    float k = clamp(r / max(R, 1e-3), 0.0, 1.0);
    float lens = 1.0 - (1.0 - e)*0.55*(1.0 - k*k);
    vec2 base = q + (uv - q) * mix(lens, 1.0, e);
    vec3 b = vec3(B(base + (uv-q)*0.006*(1.0-e)*k*k).r, B(base).g, B(base - (uv-q)*0.006*(1.0-e)*k*k).b);
    b *= 1.0 - 0.45*pow(k, 8.0)*(1.0-e);
    float glint = exp(-pow(length(d/max(R,1e-3) - vec2(-0.40, 0.45))*6.0, 2.0)) * (1.0 - e);
    float glint2 = exp(-pow(length(d/max(R,1e-3) - vec2(0.35, -0.55))*11.0, 2.0)) * (1.0 - e);
    vec3 a = A(uv) * (1.0 - 0.35*exp(-pow((r - R*1.06)*30.0, 2.0))*(1.0-e));
    c = mix(a, b + glint*2.2 + glint2, inside);
    edge = uEdge * exp(-pow((r - R)*180.0, 2.0)) * (1.0 - e) * 0.8;
  } else if (uWipe == 8) {                     // water rises over the picture and drains away from the next
    float level = m < 0.5 ? mix(-0.12, 1.14, smoothstep(0.0, 0.5, m)) : mix(1.14, -0.12, smoothstep(0.5, 1.0, m));
    float wave = (vnoise(vec2(uv.x*7.0 + uTime*0.8, uTime*0.5)) - 0.5)*0.07 + sin(uv.x*23.0 - uTime*3.0)*0.006;
    float d = uv.y - level - wave;
    float under = smoothstep(0.004, -0.004, d);
    vec2 refr = vec2(vnoise(uv*14.0 + uTime*0.9) - 0.5, vnoise(uv*14.0 - uTime*0.7 + 7.0) - 0.5) * 0.05;
    vec3 above = m < 0.5 ? A(uv) : B(uv);
    vec2 u2 = uv + refr;
    vec3 below = m < 0.5 ? A(u2) : B(u2);
    float depth = clamp(-d*1.6, 0.0, 1.0);
    float caust = pow(1.0 - abs(vnoise(uv*9.0 + refr*30.0 + uTime*0.6) - 0.5)*2.0, 12.0);
    below = mix(below, below*vec3(0.20, 0.62, 0.72) + vec3(0.004, 0.035, 0.055), 0.35 + 0.6*depth) + vec3(0.15, 0.45, 0.5)*caust*(1.0-depth)*0.35;
    c = mix(above, below, under);
    edge = uEdge * (exp(-d*d*16000.0)*1.3 + exp(-d*d*600.0)*0.2);
  } else if (uWipe == 9) {                     // shrinking away into a point of the next: a change of scale
    vec2 q = uWipeAt.xy;
    float e = m*m*(3.0-2.0*m);
    float s = exp(-e*4.2);
    vec2 ua = (uv - mix(vec2(0.5), q, e)) / s + 0.5;
    vec2 ub = 0.5 + (uv - 0.5) * mix(0.72, 1.0, e);
    vec3 b = vec3(0.0); for (int i = 0; i < 6; i++) b += B(mix(ub, q, float(i)/6.0*(1.0-e)*0.10));
    b /= 6.0;
    vec2 ed = min(ua, 1.0 - ua);
    float inA = smoothstep(0.0, 0.04, min(ed.x, ed.y)) * (1.0 - smoothstep(0.72, 1.0, m));
    c = mix(b, A(ua), inA);
    edge = uEdge * smoothstep(0.02, 0.0, abs(min(ed.x, ed.y))) * step(0.0, min(ed.x,ed.y)+0.02) * (1.0-e) * 0.7;
  } else {                                     // through light
    c = mix(A(uv), B(uv), smoothstep(0.0, 1.0, m));
    c += uEdge * sin(m*3.14159) * 0.12;
  }
  c += edge / (1.0 + 0.55*edge);
  float vg = smoothstep(1.35, 0.3, length((uv - 0.5) * vec2(asp > 1.0 ? 1.0 : 1.25, 1.0)) * 1.45);
  c *= mix(1.0 - uVignette, 1.0, vg);
  c += (grain(uvec2(gl_FragCoord.xy), uint(uTime*24.0)) - 0.5) * uGrain;
  o = vec4(c, uFade);
}
`;

/** the change by evaporation: the picture breaks into drops that rise and leave the next one */
export const EVAP_V = /* glsl */ `#version 300 es
precision highp float;
layout(location=0) in vec2 c;
uniform sampler2D uA;
uniform float uMix, uTime, uAspect;
uniform ivec2 uGrid;
out vec2 vC; out vec2 vUv; out float vA; out float vR;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  ivec2 id = ivec2(gl_InstanceID % uGrid.x, gl_InstanceID / uGrid.x);
  vec2 cell = 1.0 / vec2(uGrid);
  vec2 home = (vec2(id) + 0.5) * cell;
  float h = hash(vec2(id)*0.173 + 3.1);
  float roll = sin(home.x*7.3 + 1.7)*0.5 + sin(home.x*17.9 + uTime*0.6)*0.3 + sin(home.x*41.0 - uTime*1.1)*0.2;
  float order = home.y*0.78 + roll*0.09 + h*0.09 + 0.06;
  float t = clamp((uMix*1.62 - order) / 0.5, 0.0, 1.0);
  vec2 p = home;
  p.y += t*t*(0.18 + 0.5*h) + t*0.025;
  p.x += sin(t*6.0 + h*31.0)*0.012*t + (h - 0.5)*0.05*t*t;
  float round = smoothstep(0.0, 0.07, t);
  float size = mix(1.06, 0.62*h*h + 0.16, smoothstep(0.0, 0.16, t)) * (1.0 - 0.6*t);
  vec2 q = p + c * cell * 0.5 * size * vec2(1.0, mix(1.0, 1.35, round));
  vC = c; vR = round;
  vUv = home + c * cell * 0.5;   // each drop carries its own piece of the picture
  vA = 1.0 - smoothstep(0.3, 0.92, t);
  gl_Position = vec4(q*2.0 - 1.0, 0.0, 1.0);
}
`;
export const EVAP_F = /* glsl */ `#version 300 es
precision highp float;
in vec2 vC; in vec2 vUv; in float vA; in float vR;
uniform sampler2D uA;
uniform float uMix, uVignette;
uniform vec3 uEdge;
out vec4 o;
void main(){
  float r = length(vC);
  float box = max(abs(vC.x), abs(vC.y));
  float d = mix(box, r, vR);
  float a = smoothstep(1.02, 0.94, d) * vA;
  if (a <= 0.0) discard;
  vec3 col = texture(uA, vUv).rgb;
  col += uEdge * vR * (smoothstep(0.55, 1.0, r)*0.18 + exp(-pow(length(vC - vec2(-0.3, 0.35))*4.0, 2.0))*0.45) * sin(uMix*3.14159);
  o = vec4(col * a, a);
}
`;

/** a keyframe stood up in the world, a vertex to every pixel of its depth, and seen from the reader's camera */
export const PLATE_V = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D uZ;      // r: root of the disparity (1 at the nearest thing); g: which side of an edge
uniform mat4 uVP;
uniform vec3 uPos, uR, uU, uF;   // where the frame was taken from and which way it looked
uniform vec3 uLens;              // half width and height at unit distance, the nearest distance
out vec2 vUv; out vec3 vW; out vec2 vJump;
void main(){
  ivec2 size = textureSize(uZ, 0);
  ivec2 q = ivec2(gl_VertexID % size.x, gl_VertexID / size.x);
  vec4 t = texelFetch(uZ, q, 0);
  vec2 uv = (vec2(q) + 0.5)/vec2(size);
  // the rim of the sheet reaches the edge of the picture
  uv = mix(uv, step(0.5, uv), vec2(float(q.x == 0 || q.x == size.x - 1), float(q.y == 0 || q.y == size.y - 1)));
  float z = min(18000.0, uLens.z / max(t.r*t.r, 1e-5));
  vec2 n = vec2(uv.x*2.0 - 1.0, 1.0 - uv.y*2.0);
  vec3 w = uPos + (uF + uR*(n.x*uLens.x) + uU*(n.y*uLens.y))*z;
  int code = int(t.g*4.0 + 0.5);
  vJump = vec2(float(code & 1), float(code >> 1));
  vUv = uv; vW = w;
  gl_Position = uVP*vec4(w, 1.0);
}
`;

/** a depth picture made ready: its eight-bit steps smoothed away on surfaces, and the two sides of every edge marked */
export const PREP_F = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D uSrc;
out vec4 o;
float D(ivec2 p){ float s = texelFetch(uSrc, clamp(p, ivec2(0), textureSize(uSrc, 0) - 1), 0).r; return s*s; }
void main(){
  ivec2 p = ivec2(gl_FragCoord.xy), last = textureSize(uSrc, 0) - 1;
  float s0 = texelFetch(uSrc, p, 0).r, d0 = s0*s0, sum = 0.0, n = 0.0;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    float s = texelFetch(uSrc, clamp(p + ivec2(i, j), ivec2(0), last), 0).r;
    if (abs(s - s0) < 0.0095) { sum += s*s; n += 1.0; }
  }
  // an edge: a step to the next pixel far larger than the steps on either side of it (a slope steps evenly)
  float front = 0.0, back = 0.0;
  for (int k = 0; k < 4; k++) {
    ivec2 e = k == 0 ? ivec2(1, 0) : k == 1 ? ivec2(-1, 0) : k == 2 ? ivec2(0, 1) : ivec2(0, -1);
    float a = D(p + e), jump = abs(d0 - a);
    if (jump > 0.002 + 0.03*max(d0, a) && jump > 2.5*min(abs(a - D(p + 2*e)), abs(d0 - D(p - e))) + 0.001) {
      if (d0 > a) front = 1.0; else back = 1.0;
    }
  }
  o = vec4(sqrt(sum/n), (front + 2.0*back)/4.0, 0.0, 1.0);
}
`;
export const PLATE_F = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUv; in vec3 vW; in vec2 vJump;
uniform sampler2D uTex, uMask;
uniform float uDusk;
uniform vec4 uPaint;   // share charged, strength, cell size, has mask
out vec4 o;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  // a triangle stretched from the near side of an edge to the far side shows nothing real
  if (vJump.x > 0.0 && vJump.y > 0.0) discard;
  vec3 c = texture(uTex, vUv).rgb;
  if (uPaint.w > 0.5 && uPaint.y > 0.0) {
    float m = smoothstep(0.35, 0.65, texture(uMask, vUv).r);
    if (m > 0.0) {
      vec2 g = vW.xz / uPaint.z, r = vec2(1.0, 1.7320508), h = r*0.5;
      vec2 a = mod(g, r) - h, b = mod(g - h, r) - h;
      vec2 gv = dot(a, a) < dot(b, b) ? a : b, id = g - gv;
      float edge = 0.5 - max(abs(gv.x), dot(abs(gv), normalize(r)));
      float line = 1.0 - smoothstep(0.03, 0.07, edge);
      float charged = step(h21(floor(id*2.0 + 0.5)), uPaint.x - 1e-3);
      vec3 amber = vec3(0.96, 0.62, 0.16);
      vec3 lit = mix(c, amber * (0.55 + 0.75*dot(c, vec3(0.333))), charged*0.72);
      lit = mix(lit, mix(vec3(0.75, 0.85, 0.92), vec3(1.0, 0.86, 0.6), charged), line*0.55);
      c = mix(c, lit, m*uPaint.y);
    }
  }
  if (uDusk > 0.0) {
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    vec3 d = mix(vec3(l), c, 0.62) * vec3(0.36, 0.46, 0.70);
    d += vec3(1.0, 0.62, 0.28) * smoothstep(0.78, 0.98, l) * 0.2;
    c = mix(c, d, uDusk);
  }
  float e = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  o = vec4(c, 0.5 + 0.5*smoothstep(0.0, 0.045, e));
}
`;

/** members and wires drawn as lines that keep their weight: thinner than a pixel, they fade instead of breaking */
export const LINE_V = /* glsl */ `#version 300 es
precision highp float;
layout(location=0) in vec2 c;
layout(location=1) in vec3 a;
layout(location=2) in vec3 b;
layout(location=3) in float r;
layout(location=4) in float tint;
uniform mat4 uVP;
uniform vec2 uView;
uniform float uFocal;
uniform vec3 uSun, uEye;
out float vCov, vSide, vKind, vSun, vDist;
void main(){
  vec4 pa = uVP*vec4(a, 1.0), pb = uVP*vec4(b, 1.0);
  if (pa.w < 2.0 || pb.w < 2.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float t = c.x*0.5 + 0.5;
  vec4 p = mix(pa, pb, t);
  vec2 sa = pa.xy/pa.w*uView*0.5, sb = pb.xy/pb.w*uView*0.5;
  vec2 dir = normalize(sb - sa + vec2(1e-4, 0.0)), n = vec2(-dir.y, dir.x);
  float px = r * uFocal / p.w, hw = max(px, 0.7);
  // nothing looms: what comes too near the eye fades out
  vCov = clamp(px / 0.7, 0.12, 1.0) * smoothstep(5.0, 18.0, min(pa.w, pb.w));
  vSide = c.y; vKind = tint;
  vec3 along = normalize(b - a), wp = mix(a, b, t);
  vec3 across = normalize(cross(along, normalize(uEye - wp)));
  vSun = dot(across, uSun);
  vDist = p.w;
  p.xy += (n*c.y*hw + dir*c.x*min(hw, 1.5)*0.6) / (uView*0.5) * p.w;
  gl_Position = p;
}
`;
export const LINE_F = /* glsl */ `#version 300 es
precision highp float;
in float vCov, vSide, vKind, vSun, vDist;
uniform vec3 uHaze;
uniform float uDusk;
out vec4 o;
void main(){
  float lit = clamp(vSide*vSun*1.3 + 0.35, 0.0, 1.0);
  vec3 col = mix(vec3(0.16, 0.14, 0.13), vec3(0.74, 0.58, 0.42), lit*lit);
  if (vKind > 1.5) col = mix(vec3(0.30, 0.19, 0.05), vec3(0.93, 0.66, 0.18), lit);
  else if (vKind > 0.5) col = mix(vec3(0.11, 0.06, 0.04), vec3(0.52, 0.27, 0.16), lit);
  col *= mix(vec3(1.0), vec3(0.36, 0.46, 0.70), uDusk);
  col = mix(col, uHaze, 1.0 - exp(-vDist/5200.0));
  float a = vCov * (1.0 - smoothstep(0.75, 1.0, abs(vSide))*0.45);
  o = vec4(col*a, a);
}
`;

/** a finished plate to the screen: the air shimmers over far ground */
export const PDEV_F = /* glsl */ `#version 300 es
precision highp float;
in vec2 v;
uniform sampler2D uTex;
uniform highp sampler2D uDepth, uNoise;
uniform vec4 uCam;    // near, far, time, shimmer
uniform vec2 uCover;  // how much of the picture the frame shows, about its middle
out vec4 o;
float lin(float d){ float n = uCam.x, f = uCam.y; return 2.0*n*f/(f+n-(d*2.0-1.0)*(f-n)); }
void main(){
  vec2 uv = v*0.5*uCover+0.5;
  float z = lin(texture(uDepth, uv).r);
  float k = uCam.w * smoothstep(260.0, 1500.0, z) * (1.0 - smoothstep(5000.0, 9000.0, z));
  if (k > 0.0) {
    vec2 q = uv*vec2(3.0, 9.0) + vec2(0.0, -uCam.z*0.35);
    vec2 n = vec2(texture(uNoise, q).r, texture(uNoise, q + 0.37).r) - 0.5;
    uv += n * k * vec2(0.0016, 0.0028);
  }
  o = vec4(texture(uTex, uv).rgb, 1.0);
}
`;

/** two reprojected keyframes made into one: where both see the same surface they dissolve from the first into the
 *  second, where one sees something nearer it wins, and where only one sees at all it is taken */
export const PMIX_F = /* glsl */ `#version 300 es
precision highp float;
in vec2 v;
uniform sampler2D uA, uB;
uniform highp sampler2D uDA, uDB;
uniform vec4 uCam;   // near, far, weight of the second, there is a second
uniform vec3 uBack;
out vec4 o;
float lin(float d){ float n = uCam.x, f = uCam.y; return 2.0*n*f/(f+n-(d*2.0-1.0)*(f-n)); }
/** how much of the ground round a pixel this layer truly saw: its word counts for less towards the edge of what it knows */
float cover(sampler2D t, vec2 uv, vec2 px){
  return (step(0.4, texture(t, uv + px*vec2( 5.0,  2.0)).a) + step(0.4, texture(t, uv + px*vec2(-2.0,  5.0)).a)
        + step(0.4, texture(t, uv + px*vec2(-5.0, -2.0)).a) + step(0.4, texture(t, uv + px*vec2( 2.0, -5.0)).a)
        + step(0.4, texture(t, uv + px*vec2(13.0, -5.0)).a) + step(0.4, texture(t, uv + px*vec2(-13.0, 5.0)).a)
        + step(0.4, texture(t, uv + px*vec2( 5.0, 13.0)).a) + step(0.4, texture(t, uv + px*vec2(-5.0,-13.0)).a)) / 8.0;
}
/** how much lighter the first frame is than the second round here, on surfaces both see at this distance: water and other
 *  glossy things catch a different light from each viewpoint */
vec3 tone(vec2 uv, float z, vec2 px){
  vec3 sum = vec3(0.0); float n = 0.0;
  for (int i = 0; i < 20; i++) {
    float g = float(i)*2.39996, r = 5.0 + 1.9*float(i);
    vec2 q = uv + vec2(cos(g), sin(g))*r*px;
    vec4 a = texture(uA, q), b = texture(uB, q);
    if (a.a < 0.4 || b.a < 0.4) continue;
    float za = lin(texture(uDA, q).r), zb = lin(texture(uDB, q).r);
    if (abs(za - z) > 0.08*z || abs(zb - z) > 0.08*z) continue;
    sum += a.rgb - b.rgb; n += 1.0;
  }
  return n > 0.0 ? sum / n : vec3(0.0);
}
void main(){
  vec2 uv = v*0.5+0.5;
  vec4 a = texture(uA, uv), b = uCam.w > 0.5 ? texture(uB, uv) : vec4(0.0);
  float da = texture(uDA, uv).r, db = uCam.w > 0.5 ? texture(uDB, uv).r : 1.0;
  vec3 c; float d;
  float w = uCam.z;   // how much of the second frame this pixel takes
  if (a.a > 0.4 && b.a > 0.4) {
    float za = lin(da), zb = lin(db), tol = 0.02*min(za, zb) + 0.25;
    vec2 px = 1.0/vec2(textureSize(uA, 0));
    float ca = cover(uA, uv, px), cb = cover(uB, uv, px);
    float fa = ((a.a*2.0 - 1.0) + 0.002) * (ca*ca*ca + 0.001), fb = ((b.a*2.0 - 1.0) + 0.002) * (cb*cb*cb + 0.001);
    w = uCam.z*fb / ((1.0 - uCam.z)*fa + uCam.z*fb);
    w = mix(w, 1.0, smoothstep(0.6*tol, 1.4*tol, za - zb));
    w = mix(w, 0.0, smoothstep(0.6*tol, 1.4*tol, zb - za));
    c = mix(a.rgb, b.rgb, w);
    d = w > 0.5 ? db : da;
  } else if (a.a > 0.4) { w = 0.0; c = a.rgb; d = da; }
  else if (b.a > 0.4) { w = 1.0; c = b.rgb; d = db; }
  else {
    // neither saw behind here: borrow from whatever stands farthest close by
    vec2 px = 1.0/vec2(textureSize(uA, 0));
    c = uBack; d = 0.99999;
    float best = -1.0;
    for (int r = 1; r <= 7 && best < 0.0; r++) {
      for (int k = 0; k < 8; k++) {
        float g = float(k)*0.7854 + float(r)*0.4;
        vec2 q = uv + vec2(cos(g), sin(g))*float(r*r)*px;
        vec4 s = texture(uA, q); float z = texture(uDA, q).r;
        if (s.a > 0.4 && z > best) { best = z; c = s.rgb; d = z; }
        if (uCam.w > 0.5) { s = texture(uB, q); z = texture(uDB, q).r; if (s.a > 0.4 && z > best) { best = z; c = s.rgb; d = z; } }
      }
    }
  }
  if (uCam.w > 0.5 && abs(w - uCam.z) > 0.04) c += (w - uCam.z) * tone(uv, lin(d), 1.0/vec2(textureSize(uA, 0)));
  o = vec4(c, 1.0);
  gl_FragDepth = d;
}
`;
