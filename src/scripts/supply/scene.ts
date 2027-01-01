/**
 * The world under the opening: a sky, five layers of relief from a berth's shore to the whole peninsula (ray-traced
 * light packed by tools/supply/pack.py), the sea on them, the ships on the lanes, the pipelines, the columns at the
 * ports and the clouds passed through on the way up. World: x east, z south (camera.ts), y up; everything is drawn
 * relative to the eye. The close things (ships at the berth, the terminal) are scripts/supply/port.ts.
 */
import META from "../../data/forms/supply-terrain.json";
import { ahead, attributes, bitmap, onScreen, program, type Prog, type V3 } from "../gl";
import type { LL } from "../../data/forms/supply";
import { METRES, world, type View } from "./camera";
import { HAZE, HEAD, SHADOW, SKY } from "./shaders";
import type { Port } from "./port";

export type Layer = "arabia" | "strait" | "west" | "coast" | "port";
/** drawn coarse to fine; each finer one is laid over the coarser with a soft edge */
const LAYERS: { name: Layer; fade: number; grid: [number, number]; maxDist: number }[] = [
  { name: "arabia", fade: 0.07, grid: [300, 270], maxDist: Infinity },
  { name: "strait", fade: 0.08, grid: [300, 286], maxDist: Infinity },
  { name: "west", fade: 0.08, grid: [260, 242], maxDist: Infinity },
  { name: "coast", fade: 0.09, grid: [160, 156], maxDist: 1.6e6 },
  { name: "port", fade: 0.12, grid: [150, 118], maxDist: 1.6e5 },
];
const box = (name: Layer) => {
  const m = META[name];
  const [x0, z0] = world([m.w, m.n]), [x1, z1] = world([m.e, m.s]);
  return [x0, z0, x1, z1] as const;
};

// ---------------------------------------------------------------- the sea
/** waves as slopes of value noise, each octave fading out once it is finer than a pixel */
const SEA = `
vec3 noised(vec2 x){
  vec2 i = floor(x), f = fract(x), u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
  float a = hash21(i), b = hash21(i + vec2(1,0)), c = hash21(i + vec2(0,1)), d = hash21(i + vec2(1,1));
  return vec3(a + (b-a)*u.x + (c-a)*u.y + (a-b-c+d)*u.x*u.y, du * (vec2(b-a, c-a) + (a-b-c+d)*u.yx));
}
vec2 waves(vec2 p, float fp){
  vec2 g = vec2(0.0);
  mat2 R = mat2(.80, .60, -.60, .80);
  p += (vec2(vnoise(p / 71.0), vnoise(p / 59.0 + 19.1)) - .5) * 40.0;
  vec2 W = vec2(.38, 1.0);
  if (fp < .5 * 97.0) g += noised(p * W / 97.0 + u_time * vec2(.035, .021)).yz * W * .026 * (1.0 - smoothstep(.12, .5, fp / 97.0));
  vec2 q = R * p;
  if (fp < .5 * 31.0) g += (noised(q * W / 31.0 - u_time * vec2(.11, .07)).yz * W) * R * .052 * (1.0 - smoothstep(.12, .5, fp / 31.0));
  q = R * q;
  if (fp < .5 * 11.3) g += noised(q / 11.3 + u_time * vec2(.21, -.17)).yz * R * R * .085 * (1.0 - smoothstep(.12, .5, fp / 11.3));
  q = R * q;
  if (fp < .5 * 3.9) g += noised(q / 3.9 - u_time * vec2(.42, .33)).yz * R * R * R * .065 * (1.0 - smoothstep(.12, .5, fp / 3.9));
  q = R * q;
  if (fp < .5 * 1.45) g += noised(q / 1.45 + u_time * vec2(.86, .52)).yz * R * R * R * R * .055 * (1.0 - smoothstep(.12, .5, fp / 1.45));
  q = R * q;
  if (fp < .5 * .52) g += noised(q / .52 - u_time * vec2(1.6, -1.1)).yz * R * R * R * R * R * .04 * (1.0 - smoothstep(.12, .5, fp / .52));
  return g;
}
vec3 seaColor(float d){
  vec3 c = mix(vec3(.66,.83,.77), vec3(.49,.74,.73), smoothstep(2.0, 18.0, d));
  c = mix(c, vec3(.31,.62,.66), smoothstep(18.0, 60.0, d));
  c = mix(c, vec3(.18,.47,.57), smoothstep(60.0, 160.0, d));
  c = mix(c, vec3(.12,.33,.46), smoothstep(160.0, 900.0, d));
  return mix(c, vec3(.08,.23,.37), smoothstep(900.0, 3600.0, d));
}
/** the sea as it looks near at hand: the sky in it, the sun's path across it. rel: from the eye, pm: metres of the
 *  world, fp: metres a pixel covers */
vec4 g_body = vec4(0.0); // what the satellite saw in the shallows, and how far to believe it
vec3 water(vec3 rel, vec2 pm, float fp, float depth, float sunVis, out vec3 N){
  vec2 g = waves(pm, fp);
  N = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 V = normalize(-rel);
  float NdV = max(dot(N, V), 0.0);
  float far = smoothstep(.4, 5.0, fp);
  float F = (.02 + .98 * pow(1.0 - NdV, 5.0)) * mix(1.0, .74, far);
  // small ripples near at hand: they break the sky's glow and the sun's path into separate glints
  vec2 j = vec2(0.0);
  if (fp < .9) j += noised(pm / .9 + u_time * vec2(1.3, -1.7)).yz * .2 * (1.0 - smoothstep(.15, .9, fp));
  if (fp < 2.8) j += noised(pm / 2.7 - u_time * vec2(.7, .9)).yz * .13 * (1.0 - smoothstep(.5, 2.8, fp));
  vec3 Nr = normalize(N - vec3(j.x, 0.0, j.y));
  vec3 R = reflect(-V, Nr); R.y = abs(R.y) + .01; R = normalize(R);
  vec3 body = mix(linear(seaColor(depth)) * mix(.23, .026, u_night), g_body.rgb, g_body.a);
  vec3 refl = skyBase(R);
  if (far < .999) refl = mix(sky(R, 0.0), refl, far);
  vec3 c = mix(body, refl, F);
  // the glitter: a Beckmann lobe that widens as the waves grow too fine to see
  float m = mix(.085, .32, clamp(fp / 40.0, 0.0, 1.0));
  vec3 H = normalize(V + u_sun);
  float nh = max(dot(Nr, H), 1e-3), nh2 = nh * nh;
  float D = exp((nh2 - 1.0) / (m * m * nh2)) / (3.14159 * m * m * nh2 * nh2);
  float Fh = .02 + .98 * pow(1.0 - max(dot(V, H), 0.0), 5.0);
  c += sunCol() * min(D * Fh / (4.0 * max(NdV, .12)), mix(1.9, .9, clamp(fp / 6.0, 0.0, 1.0))) * mix(1.0, .35, smoothstep(8.0, 45.0, fp)) * sunVis * mix(.8, .2, u_night);
  N = Nr;
  return c;
}
`;

// ---------------------------------------------------------------- the sky behind everything
const SKY_V = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
const SKY_F = HEAD + SKY + HAZE + SEA + `
uniform vec3 u_r, u_u, u_f; uniform vec2 u_off, u_res; uniform float u_tan, u_aspect, u_eyeY, u_metres, u_cine;
uniform vec2 u_eyeW; uniform vec3 u_mapBg; uniform vec4 u_cover; uniform float u_far;
out vec4 o;
void main(){
  vec2 ndc = gl_FragCoord.xy / u_res * 2.0 - 1.0;
  vec3 d = normalize(u_f + u_r * (ndc.x - u_off.x) * u_tan * u_aspect + u_u * (ndc.y - u_off.y) * u_tan);
  vec3 c;
  if (d.y >= -0.0005) c = sky(d, 1.0);
  else {
    // open sea out to the horizon, where no relief is drawn
    float t = u_eyeY / -d.y; vec3 rel = d * t;
    // (a pixel the relief covers only in part shows what is painted here, so give it a plain far sea, not the backdrop)
    if (d.y < -.004 && t < u_far && all(greaterThan(rel.xz, u_cover.xy)) && all(lessThan(rel.xz, u_cover.zw))) {
      o = vec4(mix(u_mapBg, tone(hazed(skyBase(vec3(d.x, -d.y, d.z)) * .45, rel, u_metres)), u_cine), 1.0); return;
    }
    vec2 pm = (rel.xz + u_eyeW) * u_metres;
    float fp = max(length(fwidth(rel.xz)) * u_metres, 1.0);
    vec3 N;
    c = water(rel, pm, min(fp, 1e5), 60.0, 1.0, N);
    c = hazed(c, rel, u_metres);
  }
  o = vec4(mix(u_mapBg, tone(c), d.y >= -0.0005 ? max(u_cine, .0) : u_cine), 1.0);
}`;

// ---------------------------------------------------------------- the relief
const DECODE = `float decodeH(float v){ float d = v * 255.0 - 128.0; float a = max(abs(d) - 12.0, 0.0) / 115.0; return sign(d) * a * a * 6000.0; }
`;
const LAND_V = `#version 300 es
precision highp float;
` + DECODE + `
in vec2 a_uv;
uniform mat4 u_m; uniform vec4 u_box; uniform sampler2D u_tex; uniform float u_zk, u_half, u_eyeY, u_sink;
out vec2 v_uv; out vec3 v_rel;
void main(){
  float v = (2.0 + clamp(a_uv.y, u_half, 1.0 - u_half)) / 3.0;
  float h = decodeH(textureLod(u_tex, vec2(a_uv.x, v), 0.0).r);
  vec3 w = vec3(mix(u_box.x, u_box.z, a_uv.x), max(h, 0.0) * u_zk - u_eyeY - u_sink, mix(u_box.y, u_box.w, a_uv.y));
  v_uv = a_uv; v_rel = w;
  gl_Position = u_m * vec4(w, 1.0);
}`;
const LAND_F = HEAD + DECODE + SKY + HAZE + SEA + SHADOW + `
in vec2 v_uv; in vec3 v_rel;
uniform sampler2D u_tex, u_refl, u_img; uniform float u_imgOn; uniform float u_half, u_fade, u_cine, u_dim, u_metres, u_reflOn, u_dist;
uniform vec4 u_hole[4]; uniform vec2 u_eyeW, u_res; uniform vec3 u_originRel;
out vec4 o;
float plane(float i){ return texture(u_tex, vec2(v_uv.x, (i + clamp(v_uv.y, u_half, 1.0 - u_half)) / 3.0)).r; }
vec3 land(float h){
  vec3 c = mix(vec3(.86,.78,.63), vec3(.80,.70,.53), smoothstep(10.0, 200.0, h));
  c = mix(c, vec3(.71,.59,.44), smoothstep(250.0, 700.0, h));
  c = mix(c, vec3(.61,.50,.40), smoothstep(800.0, 1600.0, h));
  c = mix(c, vec3(.55,.48,.43), smoothstep(1700.0, 2600.0, h));
  return mix(c, vec3(.76,.73,.69), smoothstep(2900.0, 3900.0, h));
}
vec3 mapLand(float h){
  vec3 c = mix(vec3(.80,.66,.47), vec3(.73,.57,.38), smoothstep(20.0, 300.0, h));
  c = mix(c, vec3(.62,.45,.31), smoothstep(300.0, 900.0, h));
  c = mix(c, vec3(.52,.40,.33), smoothstep(900.0, 1800.0, h));
  c = mix(c, vec3(.50,.43,.40), smoothstep(1800.0, 2800.0, h));
  return mix(c, vec3(.80,.76,.74), smoothstep(3200.0, 4300.0, h));
}
vec3 mapSea(float d){
  vec3 c = mix(vec3(.30,.50,.52), vec3(.16,.38,.46), smoothstep(2.0, 25.0, d));
  c = mix(c, vec3(.10,.27,.40), smoothstep(25.0, 80.0, d));
  c = mix(c, vec3(.07,.19,.33), smoothstep(80.0, 300.0, d));
  return mix(c, vec3(.04,.11,.23), smoothstep(300.0, 3000.0, d));
}
void main(){
  for (int i = 0; i < 4; i++) if (v_rel.x > u_hole[i].x && v_rel.x < u_hole[i].z && v_rel.z > u_hole[i].y && v_rel.z < u_hole[i].w) discard;
  float s = plane(0.0), sun = s * s * 3.0, sk = plane(1.0) * 1.2, hv = plane(2.0);
  float h = decodeH(hv);
  float wet = 1.0 - smoothstep(122.0, 134.0, hv * 255.0);
  float soft = decodeH(textureLod(u_tex, vec2(v_uv.x, (2.0 + clamp(v_uv.y, u_half * 24.0, 1.0 - u_half * 24.0)) / 3.0), 3.4).r);
  vec2 pm = (v_rel.xz + u_eyeW) * u_metres;
  float fp = length(fwidth(v_rel.xz)) * u_metres;
  vec3 port = (v_rel - u_originRel) * u_metres;

  // the satellite's colours, once they have come. Over water they are kept only where the bottom shows (bright and
  // turquoise): shoals and reefs, not the grey swaths of the open sea
  vec3 sat = texture(u_img, v_uv).rgb;
  float satL = dot(sat, vec3(.299, .587, .114));
  float shoal = smoothstep(.10, .22, sat.g - sat.r) * smoothstep(.22, .38, satL) * u_imgOn;
  // the mosaic burns the deserts towards yellow-white: ease them
  vec3 satEased = mix(vec3(satL), sat, .8);
  // piers and causeways the heights call land but the satellite sees as water would stand as black slabs: let them be
  float seen = smoothstep(.0, .05, sat.b - sat.r) * (1.0 - smoothstep(.34, .46, satL)) * (1.0 - smoothstep(4.0, 9.0, h)) * u_imgOn;
  wet = max(wet, smoothstep(.12, .4, seen));
  soft = mix(soft, min(soft, -14.0), seen);

  // ---- as a map at dusk: a low golden sun against a cool blue shade, the sea deep and catching the light
  vec3 mapCol = vec3(0.0);
  if (u_cine < .999) {
    vec3 sunC = mix(vec3(1.24,.96,.68), vec3(.50,.62,.90), u_night);
    vec3 skyC = mix(vec3(.30,.40,.66), vec3(.24,.31,.53), u_night);
    vec3 ground = mix(mapLand(max(h, 0.0)), pow(satEased, vec3(1.35)) * vec3(.90, .83, .76), u_imgOn);
    // streaks and wadis too fine for the mesh, until the satellite brings its own
    if (u_imgOn < .999) {
      float tex = vnoise(pm / 2600.0) * .6 + vnoise(pm / 900.0) * .4;
      ground *= mix(.92 + .16 * mix(.5, tex, 1.0 - smoothstep(.3, .9, fp / 900.0)), 1.0, u_imgOn);
    }
    ground = mix(ground, ground * vec3(.34,.36,.44), u_night);
    mapCol = clamp(ground * (sunC * min(sun, 1.8) * mix(.66,.50,u_night) + skyC * sk * mix(.60,.64,u_night)), 0.0, 1.0);
    if (wet > 0.0) {
      vec3 deep = mix(mapSea(max(-soft, 0.0)), sat * vec3(.62, .74, .86), shoal * .85);
      deep = mix(deep, deep * vec3(.30,.36,.55), u_night);
      // the sun's broad path on the water, from a sun drawn a little higher than the one that lights the land
      vec3 Vm = normalize(-v_rel);
      vec2 gw = vec2(vnoise(pm / 3100.0 + u_time * .015), vnoise(pm / 2900.0 - u_time * .012)) - .5;
      gw += (vec2(vnoise(pm / 23000.0 + 3.1), vnoise(pm / 19000.0 + 7.7)) - .5) * 1.4;
      float nh = max(dot(normalize(vec3(gw.x * .09, 1.0, gw.y * .09)), normalize(Vm + normalize(vec3(-.86, .58, .08)))), 0.0);
      vec3 seaMap = deep * min(.80 + .14 * sk + .10 * sun, 1.08);
      seaMap += mix(vec3(1.0,.72,.40), vec3(.45,.55,.85), u_night) * (pow(nh, 130.0) * .50 + pow(nh, 18.0) * .09) * mix(1.0, .45, u_night);
      mapCol = mix(mapCol, clamp(seaMap, 0.0, 1.0), wet);
      mapCol *= 1.0 - .18 * smoothstep(0.0, .5, wet) * (1.0 - smoothstep(.5, 1.0, wet));
    }
    // drifting cloud shadows give the land its size
    float cs = smoothstep(.56, .8, vnoise(pm / 52000.0 + vec2(u_time * .004, 0.0)) * .65 + vnoise(pm / 17000.0) * .35);
    mapCol *= 1.0 - .07 * cs;
    // the air between: past the point looked at the land goes blue and soft, so the far side reads as distance
    float far = smoothstep(.02, .75, length(v_rel) * u_metres / u_dist - 1.0);
    mapCol = mix(mapCol, mix(vec3(.40,.47,.64), vec3(.045,.075,.15), u_night), far * .74);
  }

  // ---- as film: linear light from one low sun, the sea holding the sky
  vec3 col = mapCol;
  if (u_cine > 0.0) {
    float sv = lit(port);
    vec3 film = vec3(0.0);
    vec3 N = vec3(0,1,0);
    g_body = vec4(linear(sat) * mix(.34, .035, u_night), shoal * .9);
    if (wet > .02) film = water(v_rel, pm, max(fp, .05), max(-soft, 0.0), sv, N);
    if (wet < .75) {
      vec3 alb = linear(land(max(h, 0.0))) * vec3(.70, .66, .60);
      float near = 1.0 - smoothstep(.3, .9, fp / 45.0);
      float scrub = smoothstep(.56, .72, vnoise(pm / 190.0) * .6 + vnoise(pm / 61.0) * .4);
      float salt = smoothstep(.60, .70, vnoise(pm / 1300.0 + 7.0)) * (1.0 - smoothstep(20.0, 80.0, h));
      float track = smoothstep(.014, .002, abs(vnoise(pm / 820.0) * .7 + vnoise(pm / 290.0) * .3 - .5));
      alb = mix(alb, alb * vec3(.52,.60,.46), scrub * .8 * near);
      alb = mix(alb, vec3(.50,.45,.38), salt * .7);
      alb *= 1.0 - track * .45 * near;
      float g = mix(.5, vnoise(pm / 42.0), 1.0 - smoothstep(.3, .9, fp / 42.0)) * .6 + mix(.5, vnoise(pm / 7.5), 1.0 - smoothstep(.3, .9, fp / 7.5)) * .4;
      alb *= .78 + .44 * g;
      alb = mix(alb, linear(satEased) * vec3(.49, .44, .40) * (.9 + .2 * g), u_imgOn);
      // sand darkens where the sea has been
      alb *= 1.0 - .35 * smoothstep(0.0, .45, wet);
      vec3 dry = alb * (sunCol() * sun * mix(.17, .34, u_night) * sv + mix(vec3(.27,.36,.60), vec3(.05,.07,.13), u_night) * sk * .8);
      film = wet > .02 ? mix(dry, film, smoothstep(.35, .75, wet)) : dry;
    }
    // a thin line of foam along the shore
    if (wet > .15 && wet < .8) {
      float shore = smoothstep(.15, .45, wet) * (1.0 - smoothstep(.45, .8, wet));
      float foam = shore * smoothstep(.45, .75, vnoise(pm / 5.0 + vec2(u_time * .35, -u_time * .2))) * (1.0 - smoothstep(3.0, 20.0, fp));
      film = mix(film, vec3(.9,.82,.72) * mix(1.0, .2, u_night), foam * .6);
    }
    film = tone(hazed(film, v_rel, u_metres));
    if (u_reflOn > .5 && wet > .3) {
      // the berth in the water: ripples that lie across the view cut the picture into thin slivers, and the roughness
      // between them smears it towards the eye
      vec2 uv = gl_FragCoord.xy / u_res;
      float fall = 1.0 / (1.0 + length(v_rel) * u_metres / 320.0);
      vec2 toEye = normalize(-v_rel.xz), across = vec2(-toEye.y, toEye.x);
      vec2 q = vec2(dot(port.xz, across), dot(port.xz, toEye));
      float ripple = vnoise(q / vec2(3.6, .9) + u_time * vec2(.25, 1.0)) - .5 + (vnoise(q / vec2(1.5, .42) - u_time * vec2(.4, 1.3)) - .5) * .55;
      float swell = vnoise(q / vec2(13.0, 4.5) + u_time * vec2(.08, .3)) - .5;
      uv.y -= (ripple * .030 + swell * .036 + clamp(dot(N.xz, toEye), -.1, .1) * .22) * fall;
      uv.x += (swell * .006 + dot(N.xz, across) * .035) * fall;
      float px = 1.0 / u_res.y;
      vec4 r = texture(u_refl, uv) * .26
             + (texture(u_refl, uv + vec2(0.0, 5.0 * px)) + texture(u_refl, uv - vec2(0.0, 5.0 * px))) * .19
             + (texture(u_refl, uv + vec2(px, 13.0 * px)) + texture(u_refl, uv - vec2(px, 13.0 * px))) * .12
             + (texture(u_refl, uv + vec2(-px, 24.0 * px)) + texture(u_refl, uv - vec2(-px, 24.0 * px))) * .06;
      float V = max(dot(N, normalize(-v_rel)), 0.0);
      // what is reflected comes back dimmed by the water, not laid over the sky the water already holds
      vec3 under = mix(vec3(.13,.11,.10), vec3(.014,.020,.034), u_night);
      film = mix(film, mix(under, r.rgb / max(r.a, 1e-3) * .86, clamp(.86 - V * 1.5, .25, .78)), r.a * smoothstep(.3, .8, wet));
    }
    col = mix(mapCol, film, u_cine);
  }
  col = mix(col, vec3(dot(col, vec3(.299,.587,.114))), u_dim * .55) * (1.0 - u_dim * .12);
  vec2 e = min(v_uv, 1.0 - v_uv);
  float a = smoothstep(0.0, u_fade, min(e.x, e.y));
  o = vec4(col * a, a);
}`;

// ---------------------------------------------------------------- ships on the lanes, pipelines, columns, clouds
const SHIP_V = `#version 300 es
precision highp float;
in vec2 a_c; in vec4 a_p; in vec4 a_s;
uniform mat4 u_m; uniform float u_wake, u_size;
out vec2 v_c; out vec4 v_s; out float v_seed;
void main(){
  float len = u_size * a_s.x;
  vec2 d = vec2(cos(a_p.w), sin(a_p.w)), n = vec2(-d.y, d.x);
  vec2 q = a_c, p = a_p.xz;
  if (u_wake > 1.5) p += (d * q.x + n * q.y) * len * 2.3;
  else if (u_wake > .5) p += d * (-1.0 - (1.0 - q.x) * 3.4) * len + n * q.y * len * (.16 + (1.0 - q.x) * .40);
  else p += d * q.x * len + n * q.y * len * .34;
  v_c = q; v_s = a_s; v_seed = fract(float(gl_InstanceID) * .618);
  gl_Position = u_m * vec4(p.x, a_p.y, p.y, 1.0);
}`;
const SHIP_F = `#version 300 es
precision highp float;
in vec2 v_c; in vec4 v_s; in float v_seed; uniform float u_wake, u_night, u_alpha, u_time;
out vec4 o;
void main(){
  float alpha = v_s.z * u_alpha;
  bool ghost = v_s.y > 2.5 && v_s.w > .5;
  vec3 tint = ghost ? vec3(1.0,.72,.28) : v_s.y < .5 ? vec3(1.0,.50,.30) : v_s.y < 1.5 ? vec3(.92,.95,1.0) : v_s.y < 2.5 ? vec3(1.0,.82,.50) : vec3(.72,.80,.92);
  if (u_wake > 1.5) {
    // a soft light round each ship, added to the sea
    float a = exp(-dot(v_c, v_c) * 5.0) * alpha * (ghost ? .13 + .06 * sin(u_time * 2.6 + v_seed * 6.28) : mix(.20, .42, u_night));
    o = vec4(tint * a, 0.0); return;
  }
  if (u_wake > .5) {
    if (ghost) discard;
    float w = (1.0 - smoothstep(.45, 1.0, abs(v_c.y))) * smoothstep(-1.0, .9, v_c.x);
    vec3 c = mix(vec3(1.0,.96,.90), vec3(.55,.70,.95), u_night);
    float a = w * w * alpha * mix(.66, .46, u_night);
    o = vec4(c * a, a); return;
  }
  float half_w = v_c.x > .35 ? (1.0 - v_c.x) / .65 : 1.0;
  float edge = fwidth(v_c.y) * 1.2;
  float inside = 1.0 - smoothstep(half_w - edge, half_w + edge, abs(v_c.y));
  if (ghost) {
    // no receiver saw these: an outline only, breathing
    float core = (1.0 - smoothstep(half_w * .42 - edge, half_w * .42 + edge, abs(v_c.y))) * smoothstep(-.82, -.66, v_c.x) * (1.0 - smoothstep(.5, .66, v_c.x));
    float a = clamp(inside - core * .86, 0.0, 1.0) * alpha * (.82 + .18 * sin(u_time * 2.6 + v_seed * 6.28));
    o = vec4(tint * a, a); return;
  }
  vec3 c = v_s.y < .5 ? vec3(.74,.27,.13) : v_s.y < 1.5 ? vec3(.95,.93,.88) : v_s.y < 2.5 ? vec3(.62,.44,.24) : vec3(.34,.38,.42);
  if (abs(v_c.y) > half_w * .55) c *= .66;
  c = mix(c, vec3(1.0,.93,.80), smoothstep(-.55, -.62, v_c.x) * step(abs(v_c.y), half_w * .62));  // the house aft
  if (u_night > .5) c = mix(c * .7, tint, .5);
  float a = inside * alpha;
  o = vec4(c * a, a);
}`;
const PIPE_V = `#version 300 es
precision highp float;
in vec3 a_w; in vec2 a_n; in vec2 a_t;
uniform mat4 u_m; uniform vec3 u_eye; uniform float u_width;
out vec2 v_t;
void main(){ v_t = a_t; gl_Position = u_m * vec4(a_w - u_eye + vec3(a_n.x, 0.0, a_n.y) * a_t.x * u_width, 1.0); }`;
const PIPE_F = `#version 300 es
precision highp float;
in vec2 v_t; uniform float u_done, u_time, u_night, u_alpha, u_len, u_period;
out vec4 o;
void main(){
  if (v_t.y > u_done * u_len) discard;
  float e = 1.0 - smoothstep(.55, 1.0, abs(v_t.x));
  float k = fract(v_t.y / u_period - u_time * .9);
  float dash = smoothstep(.35, .5, k) * (1.0 - smoothstep(.85, 1.0, k));
  vec3 c = mix(mix(vec3(.72,.38,.10), vec3(1.0,.70,.32), u_night), vec3(1.0,.93,.76), dash * .85);
  o = vec4(c * e * u_alpha, e * u_alpha);
}`;
const COL_V = `#version 300 es
precision highp float;
in vec3 a_v; in vec3 a_n; in vec4 a_b; in vec4 a_c;
uniform mat4 u_m; uniform vec3 u_eye;
out vec3 v_n; out vec4 v_c; out vec3 v_v;
void main(){
  vec3 w = vec3(a_b.x + a_v.x * a_b.w, max(a_v.y, 0.0) * a_b.z + .004, a_b.y + a_v.z * a_b.w);
  v_n = a_n; v_c = a_c; v_v = a_v;
  gl_Position = u_m * vec4(w - u_eye, 1.0);
}`;
const COL_F = `#version 300 es
precision highp float;
in vec3 v_n; in vec4 v_c; in vec3 v_v; uniform float u_alpha, u_night;
out vec4 o;
void main(){
  float l = .68 + .32 * max(dot(v_n, normalize(vec3(-.8,.5,.35))), 0.0) + .06 * v_n.y;
  vec3 c = v_c.rgb * l * mix(1.0, .85, u_night);
  float a = u_alpha;
  if (v_c.a > 1.5) { c = v_c.rgb; a *= .45; }
  else if (v_c.a > .5) { float ex = step(.68, abs(v_v.x)) + step(.68, abs(v_v.z)) + step(.97, v_v.y); c = mix(v_c.rgb, vec3(1.0), .78); a *= ex > 1.5 ? .95 : .2; }
  o = vec4(c * a, a);
}`;
const VEIL_F = `#version 300 es
precision highp float;
uniform vec2 u_res; uniform float u_veil, u_phase, u_night, u_time;
out vec4 o;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.02 + 7.3; a *= .5; } return s; }
void main(){
  vec2 uv = (gl_FragCoord.xy - .5 * u_res) / u_res.y;
  float a = 0.0; vec3 c = vec3(0.0);
  // three layers of cloud rushing outward, one after another, as if passed through on the way up
  for (int i = 0; i < 3; i++) {
    float t = fract(u_phase + float(i) / 3.0);
    float z = mix(4.2, .35, t);
    float d = fbm(uv * z * 2.1 + vec2(float(i) * 9.1, u_time * .015));
    float k = smoothstep(.46, .78, d) * sin(t * 3.14159) * u_veil;
    vec3 cc = mix(mix(vec3(1.0,.93,.85), vec3(1.0,.78,.55), smoothstep(.6,.9,d)), vec3(.20,.24,.34), u_night);
    c = c * (1.0 - k) + cc * k;
    a = a * (1.0 - k) + k;
  }
  o = vec4(c, a);
}`;

const CLOUD_V = `#version 300 es
precision highp float;
in vec2 a_c;
uniform mat4 u_m; uniform float u_y, u_half;
out vec3 v_rel;
void main(){
  v_rel = vec3(a_c.x * u_half, u_y, a_c.y * u_half);
  gl_Position = u_m * vec4(v_rel, 1.0);
}`;
const CLOUD_F = `#version 300 es
precision highp float;
in vec3 v_rel;
uniform float u_time, u_night, u_strength, u_metres, u_seed, u_gap; uniform vec3 u_sun; uniform vec2 u_eyeW;
out vec4 o;
float h(vec2 p){ p -= 289.0 * floor((p + 144.0) / 289.0); p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
// fp: cells a pixel covers; a finer octave goes to its mean, so that from above the sheet does not turn to grain
float fine(vec2 p, float fp){ if (fp >= .45) return .5; return mix(.5, n(p), 1.0 - smoothstep(.12, .45, fp)); }
float fbm(vec2 p, float fp){ float a = .5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * fine(p, fp); p = p * 2.03 + 7.3; a *= .5; fp *= 2.03; } return s; }
// drawn out along the wind
float field(vec2 pm, float fp){ vec2 q = vec2(pm.x * .72 + pm.y * .14, pm.y * 1.12 - pm.x * .12); return fbm(q / 2900.0 + u_seed, fp / 2900.0) * .70 + fbm(q / 13000.0 - u_seed, fp / 13000.0) * .48; }
void main(){
  vec2 pm = (v_rel.xz + u_eyeW) * u_metres + vec2(u_time * 16.0, u_time * 4.0);
  float fp = length(fwidth(v_rel.xz)) * u_metres;
  float m = field(pm, fp), d = smoothstep(.66, .88, m - .12 * fine(pm / 380.0, fp / 380.0) - .07 * fine(pm / 130.0, fp / 130.0) + .095);
  if (d <= .002) discard;
  float dist = length(v_rel) * u_metres;
  float a = d * u_strength * smoothstep(60.0, 700.0, dist) * smoothstep(20.0, 400.0, u_gap) * (1.0 - smoothstep(55000.0, 150000.0, dist))
    * (1.0 - .6 * smoothstep(9000.0, 42000.0, u_gap)) * .85;
  float lit = clamp((m - field(pm + normalize(u_sun.xz) * 700.0, max(fp, 700.0))) * 4.0 + .45, 0.0, 1.0);
  vec3 c = mix(vec3(.55,.48,.56), vec3(1.0,.89,.79), lit);
  c = mix(c, mix(vec3(.05,.07,.13), vec3(.22,.27,.42), lit), u_night);
  o = vec4(c * a, a);
}`;
const FLARE_F = `#version 300 es
precision highp float;
uniform vec2 u_res, u_at; uniform float u_k; uniform vec3 u_col;
out vec4 o;
void main(){
  vec2 p = (gl_FragCoord.xy - u_at) / u_res.y;
  float streak = exp(-abs(p.y) * 150.0) * exp(-abs(p.x) * 5.0) * .26 + exp(-abs(p.y) * 42.0) * exp(-abs(p.x) * 6.0) * .06;
  float bloom = exp(-length(p) * 17.0) * .26 + exp(-length(p) * 5.0) * .05;
  vec3 col = u_col * bloom + mix(u_col, vec3(.55, .70, 1.0), .5) * streak;
  o = vec4(col * u_k, 0.0);
}`;

/** altitudes of the cloud sheets, metres */
export const CLOUDS = [5200, 7600, 11000];

export interface ShipDraw { p: Float32Array; s: Float32Array; n: number }
/** kind: 0 solid, 1 glass outline, 2 shade on the ground */
export interface Column { at: LL; height: number; width: number; color: V3; kind: 0 | 1 | 2 }
export interface Frame {
  /** 1 near at hand (film light), 0 as a map */
  cine: number;
  /** how much the relief is raised */
  exag: number;
  haze: number;
  sun: V3;
  dim: number;
  ships?: ShipDraw;
  shipPx: number;
  shipAlpha: number;
  cssH: number;
  pipes?: Record<string, number>;
  pipeAlpha: number;
  columns: Column[];
  colAlpha: number;
  veil: number;
  clouds: number;
  port?: Port;
  portAlpha: number;
  /** metres the tankers under way have come */
  sail: number;
}

export class Scene {
  readonly gl: WebGL2RenderingContext;
  private sky!: Prog;
  private land!: Prog;
  private ship!: Prog;
  private pipe!: Prog;
  private col!: Prog;
  private veil!: Prog;
  private flare!: Prog;
  private cloud!: Prog;
  private quad!: WebGLVertexArrayObject;
  private tex: Partial<Record<Layer, WebGLTexture>> = {};
  private grids: Partial<Record<Layer, { vao: WebGLVertexArrayObject; n: number; half: number }>> = {};
  private heights: Partial<Record<Layer, { data: Uint8ClampedArray; w: number; h: number }>> = {};
  private shipVao!: WebGLVertexArrayObject;
  private shipBuf!: { p: WebGLBuffer; s: WebGLBuffer };
  private pipes: { vao: WebGLVertexArrayObject; n: number; len: number; id: string }[] = [];
  private pipeExag = 0;
  private colVao!: WebGLVertexArrayObject;
  private colBuf!: { b: WebGLBuffer; c: WebGLBuffer };
  private empty!: WebGLVertexArrayObject;
  w = 1;
  h = 1;
  time = 0;
  night = 0;
  mapBg: V3 = [0.08, 0.23, 0.37];
  private shade = 0;

  private constructor(readonly canvas: HTMLCanvasElement, readonly small: boolean) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, depth: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
  }

  static async make(canvas: HTMLCanvasElement, small: boolean) {
    const s = new Scene(canvas, small);
    const gl = s.gl;
    await ahead(gl, [[SKY_V, SKY_F], [LAND_V, LAND_F], [SHIP_V, SHIP_F], [PIPE_V, PIPE_F], [COL_V, COL_F], [SKY_V, VEIL_F], [SKY_V, FLARE_F], [CLOUD_V, CLOUD_F]]);
    s.sky = program(gl, SKY_V, SKY_F);
    s.land = program(gl, LAND_V, LAND_F);
    s.ship = program(gl, SHIP_V, SHIP_F);
    s.pipe = program(gl, PIPE_V, PIPE_F);
    s.col = program(gl, COL_V, COL_F);
    s.veil = program(gl, SKY_V, VEIL_F);
    s.flare = program(gl, SKY_V, FLARE_F);
    s.cloud = program(gl, CLOUD_V, CLOUD_F);
    s.quad = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(s.quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    attributes(gl, s.cloud, [["a_c", 2]]);
    gl.bindVertexArray(null);
    s.empty = gl.createVertexArray() as WebGLVertexArrayObject;
    s.buildShips();
    s.buildColumns();
    return s;
  }

  /** one layer of the relief: its texture, its mesh and its heights on this side of the card */
  async load(name: Layer) {
    const gl = this.gl, m = META[name], [tw, th] = this.small ? m.sm : m.lg;
    const img = await bitmap(`/supply/${name}${this.small ? "-sm" : ""}.avif`);
    const t = gl.createTexture() as WebGLTexture;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    // (one channel: as RGBA a relief of 4,000 rows took 150 ms to go up)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    // the heights again for everything that stands on the ground: in full near the berth, where things are built on
    // them, and at half size for the far land, where they only hold labels (reading it back is slow)
    const k2 = name === "port" || name === "coast" ? 1 : 2, hw = Math.round(tw / k2), hh = Math.round(th / k2);
    const cv = document.createElement("canvas");
    cv.width = hw;
    cv.height = hh;
    const c2 = cv.getContext("2d", { willReadFrequently: true })!;
    c2.drawImage(img, 0, 2 * th, tw, th, 0, 0, hw, hh);
    this.heights[name] = { data: c2.getImageData(0, 0, hw, hh).data, w: hw, h: hh };
    img.close();
    this.tex[name] = t;

    const cfg = LAYERS.find((l) => l.name === name)!;
    const k = this.small ? 0.5 : 1;
    const nx = Math.round(cfg.grid[0] * k), ny = Math.round(cfg.grid[1] * k);
    const uv = new Float32Array((nx + 1) * (ny + 1) * 2);
    for (let j = 0, p = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) (uv[p++] = i / nx), (uv[p++] = j / ny);
    const ix = new Uint32Array(nx * ny * 6);
    for (let j = 0, p = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
        ix.set([a, c, b, b, c, d], p);
        p += 6;
      }
    const vao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    attributes(gl, this.land, [["a_uv", 2]]);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.grids[name] = { vao, n: ix.length, half: 0.5 / th };
  }

  has(name: Layer) {
    return !!this.grids[name];
  }

  private sat: Partial<Record<Layer, { tex: WebGLTexture; at: number }>> = {};
  private blank?: WebGLTexture;
  /** the satellite picture of a layer; until it comes the ground keeps its drawn colours */
  async drape(name: Layer, instant = false) {
    const gl = this.gl;
    const img = await bitmap(`/supply/${name}-sat${this.small ? "-sm" : ""}.avif`);
    const t = gl.createTexture() as WebGLTexture;
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const ext = gl.getExtension("EXT_texture_filter_anisotropic");
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    img.close();
    this.sat[name] = { tex: t, at: instant ? -1e4 : performance.now() };
  }

  /** metres above the sea at a place, from the finest relief that covers it */
  elevation(at: LL) {
    const [x, z] = world(at);
    for (let l = LAYERS.length - 1; l >= 0; l--) {
      const H = this.heights[LAYERS[l].name];
      if (!H) continue;
      const [x0, z0, x1, z1] = box(LAYERS[l].name);
      const u = (x - x0) / (x1 - x0), v = (z - z0) / (z1 - z0);
      if (u < 0 || v < 0 || u > 1 || v > 1) continue;
      const i = Math.min(H.w - 1, Math.round(u * (H.w - 1))), j = Math.min(H.h - 1, Math.round(v * (H.h - 1)));
      const d = H.data[(j * H.w + i) * 4] - 128, a = Math.max(Math.abs(d) - 12, 0) / 115;
      return Math.sign(d) * a * a * 6000;
    }
    return 0;
  }

  size(cssW: number, cssH: number, dpr: number) {
    this.w = Math.max(1, Math.round(cssW * dpr));
    this.h = Math.max(1, Math.round(cssH * dpr));
    this.canvas.width = this.w;
    this.canvas.height = this.h;
  }

  /** the uniforms that make the sky, shared by every program that sees it */
  skyUniforms(p: Prog, f: Frame) {
    const gl = this.gl;
    if (p.u.u_sun !== undefined) gl.uniform3fv(p.u.u_sun, f.sun);
    if (p.u.u_night !== undefined) gl.uniform1f(p.u.u_night, this.night);
    if (p.u.u_time !== undefined) gl.uniform1f(p.u.u_time, this.time);
    if (p.u.u_haze !== undefined) gl.uniform1f(p.u.u_haze, f.haze);
  }

  draw(v: View, f: Frame) {
    const gl = this.gl;
    const port = f.port && f.portAlpha > 0 ? f.port : undefined;
    // the port's own reflection first, into its own picture
    const refl = port && v.dist < 6000 ? port.mirror(this, v, f) : null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.w, this.h);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // the coarsest relief to be drawn hides all the sea inside its box
    const drawn = LAYERS.filter((l) => this.grids[l.name] && v.dist < l.maxDist);
    const rel = (name: Layer) => {
      const [x0, z0, x1, z1] = box(name);
      return [x0 - v.eye[0], z0 - v.eye[2], x1 - v.eye[0], z1 - v.eye[2]];
    };
    const cover = [1, 1, -1, -1];
    if (drawn.length) {
      const [x0, z0, x1, z1] = rel(drawn[0].name), mx = (x1 - x0) * drawn[0].fade * 1.1, mz = (z1 - z0) * drawn[0].fade * 1.1;
      cover.splice(0, 4, x0 + mx, z0 + mz, x1 - mx, z1 - mz);
    }
    // ---- the sky
    const K = this.sky;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(K.p);
    this.skyUniforms(K, f);
    gl.uniform3fv(K.u.u_r, v.r);
    gl.uniform3fv(K.u.u_u, v.u);
    gl.uniform3fv(K.u.u_f, v.f);
    gl.uniform2fv(K.u.u_off, v.off);
    gl.uniform2f(K.u.u_res, this.w, this.h);
    gl.uniform1f(K.u.u_tan, v.tan);
    gl.uniform1f(K.u.u_aspect, v.aspect);
    gl.uniform1f(K.u.u_eyeY, v.eye[1]);
    gl.uniform2f(K.u.u_eyeW, v.eye[0], v.eye[2]);
    gl.uniform1f(K.u.u_metres, METRES);
    gl.uniform1f(K.u.u_cine, f.cine);
    gl.uniform3fv(K.u.u_mapBg, this.mapBg);
    gl.uniform4fv(K.u.u_cover, cover);
    // well short of the far plane of camera.ts
    gl.uniform1f(K.u.u_far, (0.5 * Math.max(90000, v.dist * 40)) / METRES);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // ---- the relief
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    const L = this.land;
    gl.useProgram(L.p);
    this.skyUniforms(L, f);
    gl.uniformMatrix4fv(L.u.u_m, false, v.M);
    gl.uniform1i(L.u.u_tex, 0);
    gl.uniform1i(L.u.u_refl, 1);
    gl.uniform1i(L.u.u_shadow, 2);
    gl.uniform1f(L.u.u_zk, f.exag / METRES);
    gl.uniform1f(L.u.u_eyeY, v.eye[1]);
    gl.uniform2f(L.u.u_eyeW, v.eye[0], v.eye[2]);
    gl.uniform2f(L.u.u_res, this.w, this.h);
    gl.uniform1f(L.u.u_metres, METRES);
    gl.uniform1f(L.u.u_cine, f.cine);
    gl.uniform1f(L.u.u_dim, f.dim);
    gl.uniform1f(L.u.u_reflOn, refl ? 1 : 0);
    gl.uniform1f(L.u.u_dist, v.dist);
    if (refl) {
      // the port's reflection for the water near it
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, refl);
    }
    if (port) port.bindShadow(L, v);
    else {
      gl.uniform1f(L.u.u_shadowOn, 0);
      gl.uniform3f(L.u.u_originRel, 0, 0, 0);
      this.dummyShadow();
    }
    drawn.forEach((l, i) => {
      const g = this.grids[l.name]!;
      const holes = new Float32Array(16).fill(0);
      const later = drawn.slice(i + 1);
      for (let h = 0; h < 4; h++) {
        const q = later[h];
        if (!q) {
          holes.set([1e9, 1e9, -1e9, -1e9], h * 4);
          continue;
        }
        const [x0, z0, x1, z1] = rel(q.name), mx = (x1 - x0) * q.fade * 1.05, mz = (z1 - z0) * q.fade * 1.05;
        holes.set([x0 + mx, z0 + mz, x1 - mx, z1 - mz], h * 4);
      }
      const sat = this.sat[l.name];
      gl.activeTexture(gl.TEXTURE3);
      if (!this.blank) {
        this.blank = gl.createTexture() as WebGLTexture;
        gl.bindTexture(gl.TEXTURE_2D, this.blank);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(3));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      }
      gl.bindTexture(gl.TEXTURE_2D, sat?.tex ?? this.blank);
      gl.uniform1i(L.u.u_img, 3);
      // it fades in over the drawn colours rather than switching
      gl.uniform1f(L.u.u_imgOn, sat ? Math.min(1, (performance.now() - sat.at) / 700) : 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.tex[l.name]!);
      gl.uniform4fv(L.u.u_box, rel(l.name));
      gl.uniform4fv(L.u["u_hole[0]"], holes);
      gl.uniform1f(L.u.u_half, g.half);
      gl.uniform1f(L.u.u_fade, l.fade);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(L.u.u_sink, ((drawn.length - 1 - i) * Math.max(0.5, v.dist * 0.00018)) / METRES);
      gl.bindVertexArray(g.vao);
      gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0);
    });

    // ---- the port: ships at the berth, the terminal, their lamps and flames
    if (port) port.draw(this, v, f);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.disable(gl.DEPTH_TEST);
    // ---- the pipelines
    if (f.pipes && f.pipeAlpha > 0.01 && this.pipes.length) {
      const P = this.pipe;
      gl.useProgram(P.p);
      gl.uniformMatrix4fv(P.u.u_m, false, v.M);
      gl.uniform3fv(P.u.u_eye, v.eye);
      gl.uniform1f(P.u.u_time, this.time);
      gl.uniform1f(P.u.u_night, this.night);
      gl.uniform1f(P.u.u_alpha, f.pipeAlpha);
      gl.uniform1f(P.u.u_width, this.px(v, 2.4, f.cssH));
      gl.uniform1f(P.u.u_period, this.px(v, 16, f.cssH));
      for (const q of this.pipes) {
        const done = f.pipes[q.id] ?? 0;
        if (done <= 0) continue;
        gl.uniform1f(P.u.u_done, done);
        gl.uniform1f(P.u.u_len, q.len);
        gl.bindVertexArray(q.vao);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, q.n);
      }
    }
    // ---- the ships on the lanes: wakes, then hulls
    if (f.ships && f.ships.n && f.shipAlpha > 0.01) {
      const S = this.ship, d = f.ships;
      gl.useProgram(S.p);
      gl.uniformMatrix4fv(S.u.u_m, false, v.M);
      gl.uniform1f(S.u.u_night, this.night);
      gl.uniform1f(S.u.u_alpha, f.shipAlpha);
      gl.uniform1f(S.u.u_time, this.time);
      gl.uniform1f(S.u.u_size, this.px(v, f.shipPx, f.cssH));
      gl.bindBuffer(gl.ARRAY_BUFFER, this.shipBuf.p);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.p, 0, d.n * 4);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.shipBuf.s);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, d.s, 0, d.n * 4);
      gl.bindVertexArray(this.shipVao);
      for (const wake of [2, 1, 0]) {
        gl.uniform1f(S.u.u_wake, wake);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, d.n);
      }
    }
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);
    this.drawColumns(v, f);
    this.drawClouds(v, f);
    if (f.veil > 0.01) {
      const C = this.veil;
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(C.p);
      gl.uniform2f(C.u.u_res, this.w, this.h);
      gl.uniform1f(C.u.u_veil, f.veil);
      gl.uniform1f(C.u.u_phase, Math.log(Math.max(1, v.alt)) * 0.9);
      gl.uniform1f(C.u.u_night, this.night);
      gl.uniform1f(C.u.u_time, this.time);
      gl.bindVertexArray(this.empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    // the lens, while the camera is near and the sun in front of it
    if (f.cine > 0.02) {
      const at = onScreen(v.M, [f.sun[0] * 50, f.sun[1] * 50, f.sun[2] * 50], this.w, this.h);
      if (at) {
        const off = Math.max(Math.abs(at.x / this.w - 0.5), Math.abs(at.y / this.h - 0.5));
        const hidden = port && port.hides(v, f.sun) ? 1 : 0;
        this.shade += (hidden - this.shade) * 0.2;
        const k = f.cine * Math.max(0, Math.min(1, (0.72 - off) / 0.2)) * (1 - f.veil) * (this.night ? 0.45 : 1) * (1 - 0.88 * this.shade);
        if (k > 0.01) {
          const F = this.flare;
          gl.disable(gl.DEPTH_TEST);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE);
          gl.useProgram(F.p);
          gl.uniform2f(F.u.u_res, this.w, this.h);
          gl.uniform2f(F.u.u_at, at.x, this.h - at.y);
          gl.uniform1f(F.u.u_k, k);
          gl.uniform3fv(F.u.u_col, this.night ? [0.45, 0.55, 0.85] : [1.0, 0.6, 0.28]);
          gl.bindVertexArray(this.empty);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      }
    }
    gl.bindVertexArray(null);
  }

  /** world units covered by `px` screen pixels at the point looked at */
  px(v: View, px: number, cssH: number) {
    return (px * 2 * (v.dist / METRES) * v.tan) / cssH;
  }

  private shadowDummy?: WebGLTexture;
  /** a depth texture to keep the shadow sampler happy while there is no port */
  private dummyShadow() {
    const gl = this.gl;
    if (!this.shadowDummy) {
      this.shadowDummy = gl.createTexture() as WebGLTexture;
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, this.shadowDummy);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, 1, 1, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, new Uint32Array([0xffffffff]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    }
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowDummy);
  }

  private buildShips(max = 1600) {
    const gl = this.gl, S = this.ship;
    this.shipVao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(this.shipVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    attributes(gl, S, [["a_c", 2]]);
    const make = (name: string) => {
      const b = gl.createBuffer() as WebGLBuffer;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, max * 16, gl.DYNAMIC_DRAW);
      attributes(gl, S, [[name, 4]], 1);
      return b;
    };
    this.shipBuf = { p: make("a_p"), s: make("a_s") };
    gl.bindVertexArray(null);
  }

  /** ribbons along the pipelines, lying on the ground at the given height scale */
  buildPipes(list: { id: string; path: LL[] }[], exag: number) {
    if (this.pipeExag === exag) return;
    this.pipeExag = exag;
    const gl = this.gl;
    this.pipes = list.map(({ id, path }) => {
      const pts: [number, number, number][] = [];
      const height = (at: LL) => (Math.max(0, this.elevation(at)) * exag) / METRES + 0.012;
      for (let k = 0; k + 1 < path.length; k++)
        for (let i = 0; i < 24; i++) {
          const t = i / 24, at: LL = [path[k][0] + (path[k + 1][0] - path[k][0]) * t, path[k][1] + (path[k + 1][1] - path[k][1]) * t];
          const [x, z] = world(at);
          pts.push([x, height(at), z]);
        }
      const last = path[path.length - 1], [lx, lz] = world(last);
      pts.push([lx, height(last), lz]);
      for (let pass = 0; pass < 3; pass++) for (let i = 1; i < pts.length - 1; i++) pts[i][1] = Math.max(pts[i][1], (pts[i - 1][1] + pts[i + 1][1]) / 2);
      const data: number[] = [];
      let along = 0;
      pts.forEach((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        let dx = b[0] - a[0], dz = b[2] - a[2];
        const l = Math.hypot(dx, dz) || 1;
        [dx, dz] = [dx / l, dz / l];
        if (i) along += Math.hypot(p[0] - pts[i - 1][0], p[2] - pts[i - 1][2]);
        for (const side of [-1, 1]) data.push(p[0], p[1], p[2], -dz, dx, side, along);
      });
      const vao = gl.createVertexArray() as WebGLVertexArrayObject;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      attributes(gl, this.pipe, [["a_w", 3], ["a_n", 2], ["a_t", 2]]);
      gl.bindVertexArray(null);
      return { vao, n: data.length / 7, len: along, id };
    });
  }

  private buildColumns() {
    const gl = this.gl, C = this.col;
    const faces: [V3, V3[]][] = [
      [[0, 1, 0], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]],
      [[0, 0, 1], [[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]]],
      [[0, 0, -1], [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]]],
      [[1, 0, 0], [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]]],
      [[-1, 0, 0], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]]],
      [[0, -1, 0], [[-1, 0, 1], [-1, 0, -1], [1, 0, -1], [1, 0, 1]]],
    ];
    const v = new Float32Array(faces.flatMap(([n, c]) => [0, 1, 2, 0, 2, 3].flatMap((i) => [...c[i], ...n])));
    this.colVao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(this.colVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    attributes(gl, C, [["a_v", 3], ["a_n", 3]]);
    const b = gl.createBuffer() as WebGLBuffer, c = gl.createBuffer() as WebGLBuffer;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, 16 * 64, gl.DYNAMIC_DRAW);
    attributes(gl, C, [["a_b", 4]], 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, c);
    gl.bufferData(gl.ARRAY_BUFFER, 16 * 64, gl.DYNAMIC_DRAW);
    attributes(gl, C, [["a_c", 4]], 1);
    this.colBuf = { b, c };
    gl.bindVertexArray(null);
  }

  private drawClouds(v: View, f: Frame) {
    if (f.clouds <= 0.01) return;
    const gl = this.gl, C = this.cloud;
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(C.p);
    gl.uniformMatrix4fv(C.u.u_m, false, v.M);
    gl.uniform1f(C.u.u_time, this.time);
    gl.uniform1f(C.u.u_night, this.night);
    gl.uniform1f(C.u.u_strength, f.clouds);
    gl.uniform1f(C.u.u_metres, METRES);
    gl.uniform3fv(C.u.u_sun, f.sun);
    gl.uniform2f(C.u.u_eyeW, v.eye[0], v.eye[2]);
    gl.uniform1f(C.u.u_half, 160000 / METRES);
    gl.bindVertexArray(this.quad);
    // the farthest sheet first
    const sheets = CLOUDS.map((alt, i) => ({ alt, i })).sort((a, b) => Math.abs(b.alt - v.alt) - Math.abs(a.alt - v.alt));
    for (const { alt, i } of sheets) {
      gl.uniform1f(C.u.u_y, alt / METRES - v.eye[1]);
      gl.uniform1f(C.u.u_gap, Math.abs(alt - v.alt));
      gl.uniform1f(C.u.u_seed, i * 13.7 + 2.1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.depthMask(true);
  }

  private drawColumns(v: View, f: Frame) {
    const gl = this.gl, cols = f.columns;
    if (!cols.length || f.colAlpha <= 0.01) return;
    const C = this.col;
    gl.useProgram(C.p);
    gl.uniformMatrix4fv(C.u.u_m, false, v.M);
    gl.uniform3fv(C.u.u_eye, v.eye);
    gl.uniform1f(C.u.u_alpha, f.colAlpha);
    gl.uniform1f(C.u.u_night, this.night);
    const b = new Float32Array(cols.length * 4), c = new Float32Array(cols.length * 4);
    cols.forEach((k, i) => {
      const [x, z] = world(k.at);
      b.set([x, z, k.height, k.width], i * 4);
      c.set([...k.color, k.kind], i * 4);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, this.colBuf.b);
    gl.bufferData(gl.ARRAY_BUFFER, b, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.colBuf.c);
    gl.bufferData(gl.ARRAY_BUFFER, c, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(this.colVao);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.CULL_FACE);
    for (const kind of [2, 0, 1]) {
      gl.depthMask(kind === 0);
      cols.forEach((k, i) => {
        if (k.kind !== kind) return;
        gl.bindBuffer(gl.ARRAY_BUFFER, this.colBuf.b);
        gl.vertexAttribPointer(C.a.a_b, 4, gl.FLOAT, false, 16, i * 16);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.colBuf.c);
        gl.vertexAttribPointer(C.a.a_c, 4, gl.FLOAT, false, 16, i * 16);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, 1);
      });
    }
    gl.disable(gl.CULL_FACE);
    gl.depthMask(true);
  }
}
