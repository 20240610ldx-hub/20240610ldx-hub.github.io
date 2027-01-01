/**
 * GLSL shared by the opening's scene (scripts/supply/scene.ts): one sky for the backdrop, the water, the haze and
 * the lit things, so that everything belongs to one evening (or one moonlit night, in the dark theme).
 */
export const HEAD = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
`;

export const SKY = `
uniform vec3 u_sun; uniform float u_night, u_time;
// (the lattice wraps every 289 cells: metres of the world divided by a ripple's length run to six figures, where a
// float has no fraction left to hash; within 144 cells of nought the values are unchanged)
float hash21(vec2 p){ p -= 289.0 * floor((p + 144.0) / 289.0); p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1,0)), f.x), mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), f.x), f.y); }
float fbm4(vec2 p){ float a = .5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; } return s; }
vec3 skyBase(vec3 d){
  float t = max(d.y, 0.0);
  float s = max(dot(normalize(d.xz + vec2(1e-5)), normalize(u_sun.xz)), 0.0);
  float s3 = s * s * s, s8 = s3 * s3 * s * s;
  vec3 zen = mix(vec3(.022,.060,.19), vec3(.0022,.0045,.015), u_night);
  vec3 mid = mix(vec3(.15,.21,.41), vec3(.008,.015,.040), u_night);
  vec3 away = mix(vec3(.50,.34,.39), vec3(.018,.028,.058), u_night);
  vec3 near = mix(vec3(1.32,.46,.11), vec3(.070,.092,.16), u_night);
  vec3 c = mix(mix(away, near, mix(s3, s8, .4)), mid, smoothstep(0.0, .21, t));
  return mix(c, zen, smoothstep(.12, .70, t));
}
vec3 sunCol(){ return mix(vec3(4.2, 2.05, .76), vec3(.55, .66, .95), u_night); }
float cloudAt(vec2 uv){ return fbm4(uv * vec2(.5, 1.3) + vec2(u_time * .004, 0.0)) + .28 * fbm4(uv * 2.9 - vec2(u_time * .006)); }
vec3 sky(vec3 d, float detail){
  vec3 c = skyBase(d);
  float ca = max(dot(d, u_sun), 0.0);
  c += sunCol() * (pow(ca, 8.0) * .022 + pow(ca, 90.0) * .11 + pow(ca, 1100.0) * .6) * mix(1.0, .3, u_night);
  if (d.y > 0.003) {
    vec2 uv = d.xz / (d.y + 0.065);
    float n = cloudAt(uv);
    float cover = smoothstep(.58, .90, n) * smoothstep(.003, .05, d.y) * (1.0 - smoothstep(.32, .70, d.y));
    if (cover > 0.001) {
      // where the cloud thins toward the sun, its edge catches the light
      float rim = clamp((n - cloudAt(uv + normalize(u_sun.xz) * .13)) * 3.6, 0.0, 1.0);
      vec3 body = mix(vec3(.15,.11,.19), vec3(.60,.24,.14), pow(ca, 4.0));
      vec3 lit = mix(vec3(.88,.42,.30), vec3(2.7,1.25,.40), pow(ca, 3.0));
      vec3 cc = mix(body, lit, clamp(rim + pow(ca, 26.0) * .7, 0.0, 1.0));
      cc = mix(cc, mix(vec3(.018,.026,.052), vec3(.09,.12,.20), rim * .6), u_night);
      c = mix(c, cc, cover * .92);
    }
  }
  if (detail > 0.5) {
    c += sunCol() * smoothstep(.999972, .999986, dot(d, u_sun)) * mix(20.0, 6.0, u_night);
    if (u_night > .5 && d.y > 0.02) {
      // points of light, each somewhere within its cell, some brighter, twinkling a little
      vec2 sp = d.xz / (d.y + .35) * 190.0, cell = floor(sp); float h = hash21(cell);
      vec2 at = fract(sp) - .5 - (vec2(hash21(cell + 3.1), hash21(cell + 7.7)) - .5) * .6;
      float star = step(.993, h) * smoothstep(.17, .03, length(at)) * (.25 + .75 * hash21(cell + 11.3) * hash21(cell + 5.9));
      c += mix(vec3(.75,.84,1.0), vec3(1.0,.9,.78), hash21(cell + 2.2)) * star * (.85 + .15 * sin(u_time * 1.7 + h * 60.0)) * .9 * smoothstep(.02, .22, d.y);
    }
  }
  return c;
}
float aces(float x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0.0, 1.0); }
// half the filmic curve, half the same curve on brightness alone, so a bright orange stays orange
vec3 tone(vec3 x){
  x = max(x, 0.0) * .8;
  vec3 y = vec3(aces(x.r), aces(x.g), aces(x.b));
  float L = dot(x, vec3(.2126, .7152, .0722));
  vec3 h = x * (aces(L) / max(L, 1e-4));
  h /= max(1.0, max(h.r, max(h.g, h.b)));
  return pow(clamp(mix(y, h, .45), 0.0, 1.0), vec3(1.0 / 2.2));
}
vec3 linear(vec3 c){ return pow(max(c, 0.0), vec3(2.2)); }
`;

/** haze that thickens with distance (metres), tinted like the horizon behind it */
export const HAZE = `
uniform float u_haze;
vec3 hazed(vec3 c, vec3 rel, float metres){
  // the air lies low: from high up only the last stretch of a sight line runs through it
  float up = max(-rel.y * metres, 1.0) / 2500.0;
  float d = length(rel) * metres * (1.0 - exp(-up)) / up;
  // and what lies several times further than that all but dissolves (a far shore was a hairline on the horizon)
  float k = d / u_haze;
  float f = (1.0 - exp(-k)) * .9 + .085 * smoothstep(2.0, 4.0, k);
  return mix(c, skyBase(normalize(vec3(rel.x, .015 * length(rel.xz), rel.z))), f);
}
`;

/** how deep in the sun's shadow a point of the port lies (port frame, metres) */
export const SHADOW = `
uniform sampler2DShadow u_shadow; uniform mat4 u_sm; uniform float u_shadowOn;
float lit(vec3 port){
  if (u_shadowOn < .5) return 1.0;
  vec4 s = u_sm * vec4(port, 1.0); vec3 q = s.xyz * .5 + .5;
  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0 || q.z > 1.0) return 1.0;
  // eight taps on a disc (each already a blend of four texels), so the edge stays soft where the low sun stretches them
  vec2 px = 2.6 / vec2(textureSize(u_shadow, 0));
  const vec2 D[8] = vec2[](vec2(-.33,-.94), vec2(.55,-.63), vec2(-.85,-.34), vec2(.94,-.15), vec2(-.12,.06), vec2(-.62,.62), vec2(.62,.48), vec2(.06,.86));
  float z = q.z - .0016, sum = 0.0;
  for (int i = 0; i < 8; i++) sum += texture(u_shadow, vec3(q.xy + D[i] * px, z));
  return sum / 8.0;
}
`;
