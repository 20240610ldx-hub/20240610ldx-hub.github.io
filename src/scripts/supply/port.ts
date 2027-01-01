/**
 * The close shot: a berth off Ras Tanura with a very large crude carrier alongside, tugs, the causeway to the shore,
 * tank farms, a refinery and its flares, tankers waiting at anchor. Built in code (models.ts) and placed on the
 * relief's own shore; a picture of such a place, not a survey of this one. Positions are metres in the port's frame:
 * x east, z south, y up, its origin at the platform.
 */
import { ahead, attributes, program, sunView, type Prog, type V3 } from "../gl";
import * as Models from "./models";
import { METRES, unworld, world, type View } from "./camera";
import { HAZE, HEAD, SHADOW, SKY } from "./shaders";
import type { Frame, Scene } from "./scene";
import { PLATFORM, type LL } from "../../data/forms/supply";

const HEADING = (100 * Math.PI) / 180; // the ship's bow points east, the platform on her starboard side
const CAUSEWAY = (258 * Math.PI) / 180;
const fwd = (h: number): V3 => [Math.sin(h), 0, -Math.cos(h)];
const right = (h: number): V3 => [Math.cos(h), 0, Math.sin(h)];
const add = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
/** where the moored ship lies: a berth's width off the platform, on the seaward side */
export const SHIP_AT: V3 = add([0, 0, 0], right(HEADING), -48);

/** tankers under way, sailing out of the sunset for the strait: metres each has come along a course of 058° from the
 *  platform, the nearest the camera first */
const COURSE = (58 * Math.PI) / 180;
const CONVOY = [1100, 2000, 2950, 3950, 5000];
const LADEN = -12; // they sit deep: the red bottom paint and some of the black are under water

const rand = (i: number) => {
  const x = Math.sin(i * 91.7 + 13.1) * 43758.5453;
  return x - Math.floor(x);
};

// ---------------------------------------------------------------- shaders
const PLACE = `
in vec3 a_p, a_n, a_c; in float a_mat; in vec4 a_i0, a_i1;
uniform float u_exag, u_time;
vec3 placed(vec3 p){
  float h = a_i0.w; vec3 F = vec3(sin(h), 0.0, -cos(h)), R = vec3(cos(h), 0.0, sin(h)), U = vec3(0.0, 1.0, 0.0);
  vec3 q = p * a_i1.xyz;
  return F * q.x + U * q.y + R * q.z + vec3(a_i0.x, a_i0.y * u_exag, a_i0.z);
}
vec3 turned(vec3 n){
  float h = a_i0.w; vec3 F = vec3(sin(h), 0.0, -cos(h)), R = vec3(cos(h), 0.0, sin(h));
  vec3 m = n / a_i1.xyz;
  return normalize(F * m.x + vec3(0.0, m.y, 0.0) + R * m.z);
}
`;
const THING_V = `#version 300 es
precision highp float;
` + PLACE + `
uniform mat4 u_m; uniform vec3 u_origin; uniform float u_metres, u_mirror; uniform sampler2D u_ao;
out vec3 v_n, v_c, v_rel, v_port, v_model; out float v_mat, v_ao, v_y;
void main(){
  vec4 a = texelFetch(u_ao, ivec2(gl_VertexID & 255, gl_VertexID >> 8), 0);
  v_ao = a.g > 0.002 ? clamp(a.r / a.g, 0.0, 1.0) : 0.3;
  vec3 port = placed(a_p);
  v_y = port.y; v_port = port; v_n = turned(a_n); v_c = a_c; v_mat = a_mat; v_model = a_p;
  if (u_mirror > .5) port.y = -port.y;
  v_rel = u_origin + port / u_metres;
  gl_Position = u_m * vec4(v_rel, 1.0);
}`;
const THING_F = HEAD + SKY + HAZE + SHADOW + `
in vec3 v_n, v_c, v_rel, v_port, v_model; in float v_mat, v_ao, v_y;
uniform float u_mirror, u_metres;
out vec4 o;
void main(){
  if (u_mirror > .5 && v_y < .25) discard;
  vec3 V = normalize(-v_rel);
  if (u_mirror > .5) V.y = -V.y;
  vec3 n = normalize(v_n);
  if (dot(n, V) < -.2) n = -n;
  float sv = u_mirror > .5 ? 1.0 : lit(v_port + n * .7);
  vec3 sc = sunCol() * mix(.82, .55, u_night);
  float up = n.y * .5 + .5;
  vec3 amb = mix(mix(vec3(.17,.13,.10), vec3(.30,.42,.68), up), mix(vec3(.022,.026,.038), vec3(.062,.086,.160), up), u_night) * (.3 + .7 * v_ao);
  float mat = v_mat, plate = 0.0;
  vec3 base = v_c;
  if (mat > 4.5) {
    plate = 1.0;
    // a hull's plating: butts every 12 m, strakes every 2.7 m, rust weeping down from the deck
    mat = 0.0;
    float bx = abs(fract(v_model.x / 12.0 + .5) - .5) * 12.0, by = abs(fract(v_model.y / 2.7 + .5) - .5) * 2.7;
    float seam = max(1.0 - smoothstep(0.0, fwidth(v_model.x) * 1.5, bx), 1.0 - smoothstep(0.0, fwidth(v_model.y) * 1.5, by));
    float rust = smoothstep(.64, .92, vnoise(vec2(v_model.x * .6, v_model.y * .05))) * smoothstep(5.0, 16.0, v_model.y);
    base = mix(v_c * (1.0 - .2 * seam), vec3(.22,.085,.03), rust * .4);
    // weed and scum just above the water
    float foul = 1.0 - smoothstep(.5, 2.2 + 1.6 * vnoise(vec2(v_model.x * .35, v_model.z * .35)), v_model.y);
    base = mix(base, vec3(.050,.040,.026), foul * .7);
    // draft marks up each bow, a tick to the metre, and the mark that warns a tug of the bulb below
    float ticks = step(abs(v_model.x - 158.5), .5) * step(1.5, v_model.y) * step(v_model.y, 17.0) * step(fract(v_model.y), .24);
    vec2 d = vec2(v_model.x - 149.0, v_model.y - 13.0);
    float nose = step(abs(length(d) - 1.25), .17) * step(0.0, d.x) + step(abs(abs(d.y) - 1.25), .17) * step(-1.9, d.x) * step(d.x, 0.0)
               + step(abs(d.x + 1.9), .17) * step(abs(d.y), 1.4);
    base = mix(base, vec3(.62,.62,.60), clamp(ticks + nose, 0.0, 1.0));
  }
  vec3 col = base * (sc * max(dot(n, u_sun), 0.0) * sv + amb * 1.25);
  vec3 R = reflect(-V, n);
  vec3 Ru = normalize(vec3(R.x, abs(R.y) + .02, R.z));
  if (mat > .5 && mat < 1.5) col += skyBase(Ru) * .07 * (.4 + .6 * v_ao) + sc * pow(max(dot(R, u_sun), 0.0), 48.0) * .35 * sv;
  else if (mat > 1.5 && mat < 2.5) {
    col = mix(col, sky(Ru, 0.0) * .42, .6);
    col += sc * pow(max(dot(R, u_sun), 0.0), 200.0) * 2.0 * sv;
    float w = hash21(floor(v_port.xz * .9) + floor(v_port.y * .7));
    col += vec3(1.0, .72, .42) * step(.45, w) * mix(.10, 1.1, u_night);
  } else if (mat < .5) col += sc * pow(max(dot(R, u_sun), 0.0), 20.0) * .05 * sv;
  // steel painted black still holds the sky, most of all where the side turns away
  if (plate > .5) col += skyBase(Ru) * (.012 + .13 * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0)) * (.35 + .65 * v_ao);
  if (mat < .5) {
    float streak = vnoise(vec2((v_port.x + v_port.z) * .23, v_port.y * .035)), blot = vnoise(v_port.xz * .045 + v_port.y * .1);
    col *= .84 + .24 * streak + .10 * blot;
  }
  col += v_c * mix(vec3(.55,.24,.09), vec3(.015,.025,.055), u_night) * (1.0 - abs(n.y)) * smoothstep(30.0, 1.0, v_port.y) * (.4 + .6 * v_ao) * .7;
  // the low sun catching edges from behind
  col += sc * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0) * pow(max(dot(-V, u_sun), 0.0), 2.0) * .16 * sv * (.4 + .6 * up);
  // at night the platform's lamps spill a warm light over what stands near them
  float spill = u_night * smoothstep(160.0, 30.0, length(v_port.xz)) * max(dot(n, normalize(vec3(-v_port.x, 16.0, -v_port.z))), 0.0);
  col += (base + .015) * vec3(1.0, .64, .32) * spill * (.35 + .65 * v_ao) * .55;
  // and floodlights off to the jetty side pick out the ship's flank and bow
  vec3 to = vec3(195.0, 30.0, 70.0) - v_port;
  float d2 = dot(to, to);
  col += (base + .012) * vec3(1.0, .66, .36) * u_night * max(dot(n, to * inversesqrt(d2)), 0.0) / (1.0 + d2 / 6400.0) * (.35 + .65 * v_ao) * 1.7;
  if (mat > 2.5 && mat < 3.5) col = v_c * mix(2.4, 5.0, u_night);
  col = tone(hazed(col, v_rel, u_metres));
  o = vec4(col, 1.0);
}`;
const SHADOW_V = `#version 300 es
precision highp float;
` + PLACE + `
uniform mat4 u_sm;
void main(){ gl_Position = u_sm * vec4(placed(a_p), 1.0); }`;
const EMPTY_F = `#version 300 es
precision highp float;
out vec4 o;
void main(){ o = vec4(0.0); }`;
// ambient occlusion gathered on the card: each vertex asks, from two dozen directions, whether it can see the sky
const DEPTH_V = `#version 300 es
in vec3 a_p; uniform mat4 u_sm;
void main(){ gl_Position = u_sm * vec4(a_p, 1.0); }`;
const AO_V = `#version 300 es
precision highp float;
in vec3 a_p, a_n; uniform mat4 u_sm; uniform vec3 u_dir; uniform vec2 u_size; uniform float u_bias;
out vec3 v_q; out float v_w;
void main(){
  vec2 px = (vec2(gl_VertexID & 255, gl_VertexID >> 8) + .5) / u_size;
  gl_Position = vec4(px * 2.0 - 1.0, 0.0, 1.0); gl_PointSize = 1.0;
  vec4 s = u_sm * vec4(a_p + a_n * u_bias, 1.0);
  v_q = s.xyz * .5 + .5; v_w = max(dot(a_n, u_dir), 0.0);
}`;
const AO_F = HEAD + `
in vec3 v_q; in float v_w; uniform sampler2DShadow u_depth; uniform float u_n;
out vec4 o;
void main(){ float vis = texture(u_depth, vec3(v_q.xy, v_q.z - .003)); o = vec4(vis * v_w, v_w, 0.0, 1.0) / u_n; }`;
const LAMP_V = `#version 300 es
precision highp float;
in vec3 a_p; in vec4 a_c;
uniform mat4 u_m; uniform vec3 u_origin; uniform float u_metres, u_mirror, u_focal, u_exag, u_time, u_night;
out vec4 v_c;
void main(){
  vec3 p = a_p; if (u_mirror > .5) p.y = -p.y;
  vec3 rel = u_origin + p / u_metres;
  gl_Position = u_m * vec4(rel, 1.0);
  float d = length(rel) * u_metres;
  float size = a_c.a * u_focal / d;
  gl_PointSize = clamp(size, 1.6, 90.0);
  float flicker = 1.0 + .06 * sin(u_time * 7.0 + a_p.x * 1.7 + a_p.z);
  v_c = vec4(a_c.rgb * flicker, clamp(size / 1.6, .25, 1.0) * exp(-d / 26000.0));
}`;
const LAMP_F = `#version 300 es
precision highp float;
in vec4 v_c; uniform float u_night;
out vec4 o;
void main(){
  float d = length(gl_PointCoord - .5) * 2.0;
  float a = exp(-d * d * 5.0) * v_c.a * mix(.6, 1.0, u_night);
  o = vec4(v_c.rgb * a, a * .5);
}`;
const FLAME_V = `#version 300 es
precision highp float;
in vec2 a_c; in vec4 a_i0;
uniform mat4 u_m; uniform vec3 u_origin, u_r; uniform float u_metres, u_mirror, u_time;
out vec2 v_uv; out float v_seed;
void main(){
  vec3 p = a_i0.xyz + u_r * a_c.x * a_i0.w * .5 + vec3(0.0, a_c.y * a_i0.w * 2.4, 0.0);
  if (u_mirror > .5) p.y = -p.y;
  v_uv = a_c; v_seed = a_i0.x;
  gl_Position = u_m * vec4(u_origin + p / u_metres, 1.0);
}`;
const FLAME_F = `#version 300 es
precision highp float;
in vec2 v_uv; in float v_seed; uniform float u_time, u_night;
out vec4 o;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){
  float y = v_uv.y, t = u_time;
  float w = n(vec2(v_uv.x * 2.2 + v_seed, y * 3.2 - t * 3.3)) * .6 + n(vec2(v_uv.x * 5.0, y * 7.0 - t * 6.0 + v_seed)) * .4;
  float x = v_uv.x + (w - .5) * .9 * y + sin(t * 2.1 + y * 5.0) * .12 * y;
  float width = (1.0 - y) * (.62 + .2 * sin(t * 5.0 + v_seed)) + .06;
  float body = smoothstep(width, width * .25, abs(x)) * smoothstep(0.0, .09, y) * smoothstep(1.0, .45, y + (w - .5) * .7);
  vec3 c = mix(vec3(1.0,.27,.03), vec3(1.0,.80,.38), smoothstep(.2, 1.0, body * (1.1 - y)));
  c = mix(c, vec3(1.0,.96,.82), smoothstep(.75, 1.0, body) * (1.0 - smoothstep(.0, .35, y)));
  float a = body * mix(.85, 1.0, u_night);
  o = vec4(c * a * 1.25, a);
}`;
const PUFF_V = `#version 300 es
precision highp float;
in vec2 a_c; in vec4 a_i0; in vec4 a_i1;
uniform mat4 u_m; uniform vec3 u_origin, u_r, u_u; uniform float u_metres, u_time;
out vec2 v_uv; out float v_a, v_seed;
void main(){
  float p = fract(u_time * a_i1.y + a_i1.x);
  vec3 wind = vec3(.83, 0.0, .24);
  vec3 c = a_i0.xyz + wind * p * a_i1.z + vec3(0.0, p * a_i1.w, 0.0) + vec3(sin(a_i1.x * 40.0), 0.0, cos(a_i1.x * 23.0)) * p * 9.0;
  float size = a_i0.w * (.35 + p * 2.4);
  vec3 pos = c + (u_r * a_c.x + u_u * a_c.y) * size;
  v_uv = a_c; v_a = (1.0 - p) * smoothstep(0.0, .08, p); v_seed = a_i1.x * 17.0;
  gl_Position = u_m * vec4(u_origin + pos / u_metres, 1.0);
}`;
const PUFF_F = `#version 300 es
precision highp float;
in vec2 v_uv; in float v_a, v_seed; uniform float u_night;
out vec4 o;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){
  float r = length(v_uv);
  float k = n(v_uv * 2.3 + v_seed) * .6 + n(v_uv * 5.1 - v_seed) * .4;
  float a = smoothstep(1.0, .15, r + (k - .5) * .8) * v_a * .26;
  vec3 c = mix(vec3(.56,.47,.45), vec3(1.0,.78,.55), clamp(.5 + v_uv.x * .5 + v_uv.y * .3, 0.0, 1.0));
  c = mix(c, vec3(.07,.08,.11), u_night);
  o = vec4(c * a, a);
}`;
const GULL_V = `#version 300 es
precision highp float;
in vec3 a_p; in vec4 a_i0;
uniform mat4 u_m; uniform vec3 u_origin, u_center; uniform float u_metres, u_time;
void main(){
  float t = u_time * a_i0.z + a_i0.y;
  vec3 c = u_center + vec3(cos(t) * a_i0.x, a_i0.w + sin(t * 2.3 + a_i0.y) * 4.0, sin(t) * a_i0.x * .7);
  vec3 F = normalize(vec3(-sin(t), 0.0, cos(t) * .7)) * sign(a_i0.z), R = vec3(F.z, 0.0, -F.x);
  // a wingbeat in two parts, the outer half a little behind the inner; now and then the bird only glides
  float beat = u_time * 7.5 + a_i0.y * 9.0, on = .18 + .82 * step(0.0, sin(u_time * .7 + a_i0.y * 3.0));
  float ax = abs(a_p.x), inner = .24 + sin(beat) * .5 * on, outer = -.22 + sin(beat - 1.1) * .7 * on;
  float lift = inner * min(ax, .57) + outer * max(ax - .57, 0.0);
  vec3 p = c + (R * a_p.x + vec3(0.0, a_p.y + lift, 0.0) + F * a_p.z) * .72;
  gl_Position = u_m * vec4(u_origin + p / u_metres, 1.0);
}`;
const GULL_F = `#version 300 es
precision highp float;
uniform float u_night;
out vec4 o;
void main(){ o = vec4(mix(vec3(.22,.16,.15), vec3(.05,.06,.09), u_night), 1.0); }`;
/** a gull from above: two wings in two parts each, and a body (metres before scaling) */
const GULL = [1, -1]
  .flatMap((s) => {
    const a = [0.07 * s, 0, 0.17], b = [0.07 * s, 0, -0.14], c = [0.58 * s, 0, 0.22], d = [0.56 * s, 0, -0.07], e = [1.24 * s, 0, -0.2];
    return [...a, ...c, ...d, ...a, ...d, ...b, ...c, ...e, ...d];
  })
  .concat([0, 0, 0.48, 0.1, 0, 0.02, 0, 0, -0.52, 0, 0, 0.48, 0, 0, -0.52, -0.1, 0, 0.02]);
const BIND = ["a_p", "a_n", "a_c", "a_mat", "a_i0", "a_i1"];

// what a ship under way leaves on the water: its own wash along the sides, churned water astern, the two arms
const WAKE_V = `#version 300 es
precision highp float;
in vec2 a_c; in vec4 a_i0;
uniform mat4 u_m; uniform vec3 u_origin; uniform float u_metres;
out vec2 v_m; out vec3 v_rel; out float v_seed;
void main(){
  vec2 F = vec2(sin(a_i0.z), -cos(a_i0.z)), R = vec2(cos(a_i0.z), sin(a_i0.z));
  float along = mix(-180.0, 2600.0, a_c.x);
  float across = a_c.y * (48.0 + max(along, 0.0) * .2);
  vec2 p = a_i0.xy - F * along + R * across;
  v_m = vec2(along, across); v_seed = a_i0.w;
  v_rel = u_origin + vec3(p.x, .8, p.y) / u_metres;
  gl_Position = u_m * vec4(v_rel, 1.0);
}`;
const WAKE_F = HEAD + SKY + HAZE + `
in vec2 v_m; in vec3 v_rel; in float v_seed; uniform float u_metres;
out vec4 o;
void main(){
  float along = v_m.x, across = abs(v_m.y);
  vec2 q = vec2(v_m.y, along - u_time * 7.0);
  float n = vnoise(q / vec2(9.0, 22.0) + v_seed) * .62 + vnoise(q / vec2(3.2, 7.0) - v_seed) * .38;
  // the wash, following the bow's curve and running back along each side
  float hull = mix(5.0, 33.0, smoothstep(-172.0, -105.0, along)) + max(along + 105.0, 0.0) * .06;
  float side = (1.0 - smoothstep(2.0, 11.0 + (along + 180.0) * .03, abs(across - hull))) * step(-174.0, along) * (1.0 - smoothstep(110.0, 420.0, along));
  // churned water astern, widening as it fades
  float cw = 26.0 + along * .045;
  float churn = (1.0 - smoothstep(cw * .3, cw, across)) * smoothstep(150.0, 205.0, along) * exp(-max(along - 170.0, 0.0) / 800.0);
  float arm = 42.0 + max(along, 0.0) * .17;
  float arms = (1.0 - smoothstep(0.0, 6.0 + along * .016, abs(across - arm))) * smoothstep(-30.0, 220.0, along) * exp(-max(along, 0.0) / 650.0);
  float a = max(max(side * (.45 + .55 * n), churn * smoothstep(.22, .66, n + churn * .3)), arms * .6 * smoothstep(.28, .62, n));
  a *= .82 * (1.0 - smoothstep(1900.0, 2600.0, along));
  if (a < .01) discard;
  vec3 c = mix(vec3(.54,.45,.44) + sunCol() * .045, vec3(.035,.05,.085), u_night);
  o = vec4(tone(hazed(c, v_rel, u_metres)), a);
}`;

// ---------------------------------------------------------------- the things and where they stand
interface Kind {
  name: string;
  model: Models.Model;
  inst: Float32Array;
  n: number;
  vao: WebGLVertexArrayObject;
  shadowVao: WebGLVertexArrayObject;
  buf: WebGLBuffer;
  ao: WebGLTexture;
  shadows: boolean;
  near: number;
}

export class Port {
  private gl: WebGL2RenderingContext;
  private thing!: Prog;
  private shadowProg!: Prog;
  private lampProg!: Prog;
  private flameProg!: Prog;
  private puffProg!: Prog;
  private gullProg!: Prog;
  private wakeProg!: Prog;
  private wakes!: { vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number };
  private wayLamps!: { vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number };
  private depthProg?: Prog;
  private aoProg?: Prog;
  private kinds: Kind[] = [];
  private shadowTex!: WebGLTexture;
  private shadowFbo!: WebGLFramebuffer;
  private shadowM = new Float32Array(16);
  private shadowSize = 2048;
  private lamps!: { vao: WebGLVertexArrayObject; n: number };
  private flames!: { vao: WebGLVertexArrayObject; n: number };
  private puffs!: { vao: WebGLVertexArrayObject; n: number };
  private gulls!: { vao: WebGLVertexArrayObject; n: number; verts: number };
  private refl: { fbo: WebGLFramebuffer; tex: WebGLTexture; depth: WebGLRenderbuffer; w: number; h: number } | null = null;
  readonly origin: [number, number] = world(PLATFORM);

  private constructor(readonly scene: Scene) {
    this.gl = scene.gl;
  }

  /** built once the shore's heights are in (scene.load("port")) */
  static async make(scene: Scene, sun: V3) {
    const P = new Port(scene);
    const gl = scene.gl;
    // compiled while the page goes on, so that the waiting mark keeps moving
    await ahead(gl, [[THING_V, THING_F, BIND], [SHADOW_V, EMPTY_F, BIND], [LAMP_V, LAMP_F], [FLAME_V, FLAME_F], [PUFF_V, PUFF_F], [GULL_V, GULL_F], [WAKE_V, WAKE_F], [DEPTH_V, EMPTY_F, ["a_p"]], [AO_V, AO_F, ["a_p", "a_n"]]]);
    P.thing = program(gl, THING_V, THING_F, BIND);
    P.shadowProg = program(gl, SHADOW_V, EMPTY_F, BIND);
    P.lampProg = program(gl, LAMP_V, LAMP_F);
    P.flameProg = program(gl, FLAME_V, FLAME_F);
    P.puffProg = program(gl, PUFF_V, PUFF_F);
    P.gullProg = program(gl, GULL_V, GULL_F);
    P.wakeProg = program(gl, WAKE_V, WAKE_F);
    P.shadowSize = scene.small ? 1024 : Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    P.build();
    P.buildShadow(sun);
    return P;
  }

  private ground(x: number, z: number) {
    return this.scene.elevation(unworld(this.origin[0] + x / METRES, this.origin[1] + z / METRES));
  }
  private meters(at: LL): [number, number] {
    const [x, z] = world(at);
    return [(x - this.origin[0]) * METRES, (z - this.origin[1]) * METRES];
  }

  private layout() {
    type I = [number, number, number, number, number, number, number, number];
    const one = (x: number, y: number, z: number, h: number, s: number | V3 = 1, ph = 0): I => {
      const [sx, sy, sz] = typeof s === "number" ? [s, s, s] : s;
      return [x, y, z, h, sx, sy, sz, ph];
    };
    const F = fwd(HEADING), R = right(HEADING);
    const ship = [one(SHIP_AT[0], 0, SHIP_AT[2], HEADING)];
    const platform = [one(0, 0, 0, HEADING)];
    // the causeway, west-south-west from the back of the platform until it has run a little onto the shore
    const trestle: I[] = [];
    let ashore = 0;
    for (let k = 0; k < 220 && ashore < 7; k++) {
      const p = add([0, 0, 0], fwd(CAUSEWAY), 30 + 20 * k);
      trestle.push(one(p[0], 0, p[2], CAUSEWAY));
      if (this.ground(p[0], p[2]) > 0.8) ashore++;
    }
    const tugs = [
      one(215, 0, -128, (196 * Math.PI) / 180), // standing off her port bow
      (() => {
        const p = add(add(SHIP_AT, F, -175), R, -95);
        return one(p[0], 0, p[2], HEADING + Math.PI * 0.18);
      })(),
    ];
    // tankers riding at anchor off the port, all lying the same way to the wind
    const anchored: I[] = [];
    for (let k = 0; anchored.length < 14 && k < 200; k++) {
      const a = rand(k) * Math.PI * 2, d = 2200 + rand(k + 7) ** 0.7 * 15000;
      const x = Math.sin(a) * d, z = -Math.cos(a) * d;
      const C = fwd(COURSE), X = right(COURSE), on = x * C[0] + z * C[2], off = Math.abs(x * X[0] + z * X[2]);
      if (on > 500 && on < 6000 && off < 900) continue;
      if (this.ground(x, z) < -2 && anchored.every((q) => Math.hypot(q[0] - x, q[2] - z) > 900)) anchored.push(one(x, 0, z, ((335 + rand(k + 3) * 14) * Math.PI) / 180));
    }
    const convoy = CONVOY.map((s) => { const p = add([0, 0, 0], fwd(COURSE), s); return one(p[0], LADEN, p[2], COURSE); });
    // ---- ashore
    const taken: [number, number, number][] = [];
    const free = (x: number, z: number, r: number) => taken.every(([a, b, s]) => Math.hypot(a - x, b - z) > r + s);
    const land = (x: number, z: number, r: number) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].every(([a, b]) => this.ground(x + a, z + b) > 0.9);
    const scatter = (at: LL, radius: number, step: number, seed: number, make: (x: number, y: number, z: number, i: number) => I | null, size: number, out: I[], max = 1e9) => {
      const [cx, cz] = this.meters(at);
      let i = seed;
      for (let gx = -radius; gx <= radius; gx += step)
        for (let gz = -radius; gz <= radius; gz += step) {
          i++;
          const x = cx + gx + (rand(i) - 0.5) * step * 0.25, z = cz + gz + (rand(i + 1000) - 0.5) * step * 0.25;
          if (Math.hypot(x - cx, z - cz) > radius || out.length >= max || !free(x, z, size) || !land(x, z, size)) continue;
          const it = make(x, this.ground(x, z), z, i);
          if (it) {
            out.push(it);
            taken.push([x, z, size]);
          }
        }
    };
    const flares: I[] = [], columns: I[] = [], chimneys: I[] = [], spheres: I[] = [], tanks: I[] = [], buildings: I[] = [];
    const arc = (b0: number, b1: number, d0: number, d1: number, size: number, max: number, seed: number, out: I[], make: (x: number, y: number, z: number, i: number) => I) => {
      const end = out.length + max;
      for (let i = seed; i < seed + 600 && out.length < end; i++) {
        const a = ((b0 + rand(i) * (b1 - b0)) * Math.PI) / 180, d = d0 + rand(i + 17) * (d1 - d0);
        const x = Math.sin(a) * d, z = -Math.cos(a) * d;
        if (!free(x, z, size) || !land(x, z, size)) continue;
        out.push(make(x, this.ground(x, z), z, i));
        taken.push([x, z, size]);
      }
    };
    arc(262, 296, 4100, 6400, 14, 4, 5, flares, (x, y, z) => one(x, y, z, 0, 1.15));
    arc(258, 298, 4200, 7000, 34, 16, 900, columns, (x, y, z, i) => one(x, y, z, rand(i) * 6.28, 1.25 + rand(i + 5) * 0.7));
    arc(264, 300, 4600, 7400, 10, 7, 1700, chimneys, (x, y, z, i) => one(x, y, z, 0, 1.1 + rand(i) * 0.7));
    arc(248, 268, 3900, 5600, 13, 10, 2500, spheres, (x, y, z) => one(x, y, z, 0, 1.2));
    const farm = (at: LL, r: number, seed: number, max: number) =>
      scatter(at, r, 104, seed, (x, y, z, i) => {
        const radius = 24 + rand(i + 2) * 18;
        return one(x, y, z, rand(i + 4) * 6.28, [radius, 13 + rand(i + 3) * 8, radius]);
      }, 46, tanks, max);
    farm([50.157, 26.643], 650, 41, 30);
    farm([50.102, 26.698], 1100, 43, 110);
    farm([50.064, 26.716], 1500, 47, 190);
    const block = (at: LL, r: number, step: number, seed: number, max: number) =>
      scatter(at, r, step, seed, (x, y, z, i) => {
        if (rand(i + 9) < 0.28) return null;
        const w = 12 + rand(i + 1) * 26, d = 10 + rand(i + 2) * 18, h = 5 + rand(i + 3) ** 2 * 16;
        return one(x, y, z, (rand(i + 4) < 0.5 ? 0 : 1.571) + 0.35, [w, h, d]);
      }, 20, buildings, max);
    block([50.146, 26.657], 420, 46, 53, 70);
    block([50.085, 26.706], 900, 50, 59, 300);
    block([50.045, 26.722], 1600, 58, 61, 620);
    return { ship, platform, trestle, tugs, anchored, convoy, flares, columns, chimneys, spheres, tanks, buildings };
  }

  private build() {
    const gl = this.gl, at = this.layout(), laden = Models.ship(), far = Models.farShip();
    const occlusion = new Map<Models.Model, WebGLTexture>();
    const list: [string, Models.Model, number[][], boolean, number, number][] = [
      ["ship", laden, at.ship, true, 1e9, 0.35],
      ["convoy", laden, at.convoy.slice(0, 2), false, 1.5e5, 0.35],
      ["convoyFar", far, at.convoy.slice(2), false, 1.5e5, 0.8],
      ["platform", Models.platform(), at.platform, true, 1e9, 0.35],
      ["arms", Models.arms(), at.platform, false, 1e9, 0.35],
      ["trestle", Models.trestle(), at.trestle, true, 2e4, 0.25],
      ["tug", Models.tug(), at.tugs, true, 2e4, 0.2],
      ["far", far, at.anchored, false, 1e9, 0.8],
      ["tank", Models.tank(), at.tanks, false, 6e4, 0.02],
      ["sphere", Models.sphere(), at.spheres, false, 3e4, 0.3],
      ["columns", Models.columns(), at.columns, false, 4e4, 0.3],
      ["chimney", Models.chimney(), at.chimneys, false, 4e4, 0.4],
      ["flare", Models.flareStack(), at.flares, false, 4e4, 0.3],
      ["building", Models.building(), at.buildings, false, 3e4, 0.01],
    ];
    const lamps: number[] = [];
    for (const [name, model, inst, shadows, near, bias] of list) {
      const n = inst.length;
      if (!n) continue;
      const data = new Float32Array(inst.flat());
      const vb = gl.createBuffer() as WebGLBuffer;
      gl.bindBuffer(gl.ARRAY_BUFFER, vb);
      gl.bufferData(gl.ARRAY_BUFFER, model.data, gl.STATIC_DRAW);
      const ib = gl.createBuffer() as WebGLBuffer;
      const buf = gl.createBuffer() as WebGLBuffer;
      const make = (prog: Prog) => {
        const vao = gl.createVertexArray() as WebGLVertexArrayObject;
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vb);
        attributes(gl, prog, [["a_p", 3], ["a_n", 3], ["a_c", 3], ["a_mat", 1]]);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
        attributes(gl, prog, [["a_i0", 4], ["a_i1", 4]], 1);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model.index, gl.STATIC_DRAW);
        gl.bindVertexArray(null);
        return vao;
      };
      const vao = make(this.thing), shadowVao = make(this.shadowProg);
      const ao = occlusion.get(model) ?? this.bakeAO(model, vb, ib, bias);
      occlusion.set(model, ao);
      this.kinds.push({ name, model, inst: data, n, vao, shadowVao, buf, ao, shadows, near });
      // the lamps of every copy, at their places (those under way carry theirs with them, see underway())
      for (const q of name.startsWith("convoy") ? [] : inst) {
        const [x, y, z, h, sx, sy, sz] = q;
        const F = fwd(h), R = right(h);
        for (const [p, c] of model.lamps) {
          const px = x + F[0] * p[0] * sx + R[0] * p[2] * sz, pz = z + F[2] * p[0] * sx + R[2] * p[2] * sz;
          const big = name === "columns" || name === "chimney" ? 3.4 : name === "far" ? 5 : 2.6;
          lamps.push(px, y + p[1] * sy + 0.4, pz, c[0], c[1], c[2], big);
        }
      }
    }
    // the town's own lights, one or two to a building
    at.buildings.forEach(([x, y, z, , sx, sy], i) => {
      if (rand(i + 70) < 0.55) lamps.push(x + sx * 0.5, y + sy * 0.6, z, 1, 0.78, 0.48, 1.8);
    });
    // lamps along the roads inland of the berth, and scattered among the works
    const road = (from: LL, to: LL, every: number, seed: number) => {
      const [ax, az] = this.meters(from), [bx, bz] = this.meters(to), n = Math.floor(Math.hypot(bx - ax, bz - az) / every);
      for (let i = 0; i <= n; i++) {
        const t = i / n, wig = Math.sin(t * 7 + seed) * 60;
        const x = ax + (bx - ax) * t + wig * 0.4, z = az + (bz - az) * t + wig;
        if (this.ground(x, z) > 0.9) lamps.push(x, this.ground(x, z) + 9, z, 1, 0.72, 0.36, 2.2);
      }
    };
    road([50.158, 26.645], [50.12, 26.7], 70, 1);
    road([50.12, 26.7], [50.03, 26.735], 80, 2);
    road([50.158, 26.645], [50.05, 26.66], 90, 3);
    road([50.108, 26.69], [50.09, 26.63], 90, 4);
    road([50.09, 26.63], [50.02, 26.58], 120, 5);
    road([50.03, 26.735], [50.0, 26.8], 100, 6);
    for (let i = 0; i < 900; i++) {
      const [cx, cz] = this.meters([50.085, 26.7]);
      const x = cx + (rand(i + 5000) - 0.5) * 9000, z = cz + (rand(i + 6000) - 0.5) * 9000;
      if (this.ground(x, z) > 0.9) lamps.push(x, this.ground(x, z) + 7, z, 1, 0.8, 0.5, 1.4);
    }
    // glows round the flares
    for (const [x, y, z] of at.flares) lamps.push(x, y + 100, z, 1.0, 0.5, 0.16, 46);
    const pts = (data: number[], prog: Prog, layout: [string, number][]) => {
      const vao = gl.createVertexArray() as WebGLVertexArrayObject;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      attributes(gl, prog, layout);
      gl.bindVertexArray(null);
      return vao;
    };
    this.lamps = { vao: pts(lamps, this.lampProg, [["a_p", 3], ["a_c", 4]]), n: lamps.length / 7 };

    // the lamps and wakes of the ships under way, rewritten as they move
    const live = (prog: Prog, layout: [string, number][], divisor: number, corners?: number[]) => {
      const vao = gl.createVertexArray() as WebGLVertexArrayObject, buf = gl.createBuffer() as WebGLBuffer;
      gl.bindVertexArray(vao);
      if (corners) {
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
        attributes(gl, prog, [["a_c", 2]]);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, 4096, gl.DYNAMIC_DRAW);
      attributes(gl, prog, layout, divisor);
      gl.bindVertexArray(null);
      return { vao, buf, n: 0 };
    };
    this.wayLamps = live(this.lampProg, [["a_p", 3], ["a_c", 4]], 0);
    this.wakes = live(this.wakeProg, [["a_i0", 4]], 1, [0, -1, 0, 1, 1, -1, 1, 1]);

    // instanced quads for flames and smoke, and the gulls
    const quad = (prog: Prog, corners: number[], inst: number[], layout: [string, number][]) => {
      const vao = gl.createVertexArray() as WebGLVertexArrayObject;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW);
      attributes(gl, prog, [["a_c", 2]]);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inst), gl.STATIC_DRAW);
      attributes(gl, prog, layout, 1);
      gl.bindVertexArray(null);
      return vao;
    };
    const flames = at.flares.flatMap(([x, y, z]) => [x, y + 89, z, 13]);
    this.flames = { vao: quad(this.flameProg, [-1, 0, 1, 0, -1, 1, 1, 1], flames, [["a_i0", 4]]), n: at.flares.length };
    const puffs: number[] = [];
    const plume = (x: number, y: number, z: number, size: number, rate: number, reach: number, rise: number, count: number) => {
      for (let i = 0; i < count; i++) puffs.push(x, y, z, size, i / count + rand(i + x) * 0.02, rate, reach, rise);
    };
    const F = fwd(HEADING);
    const funnel = add(SHIP_AT, F, -151);
    plume(funnel[0], 33, funnel[2], 3.2, 0.045, 130, 36, 22);
    for (const [x, y, z, , s] of at.chimneys) plume(x, y + 91 * s, z, 6, 0.028, 420, 90, 26);
    for (const [x, y, z] of at.flares) plume(x, y + 118, z, 7, 0.03, 380, 110, 18);
    this.puffs = { vao: quad(this.puffProg, [-1, -1, 1, -1, -1, 1, 1, 1], puffs, [["a_i0", 4], ["a_i1", 4]]), n: puffs.length / 8 };
    const flock: number[] = [];
    for (let i = 0; i < 14; i++) flock.push(30 + rand(i) * 150, rand(i + 1) * 6.28, (rand(i + 2) < 0.5 ? -1 : 1) * (0.05 + rand(i + 3) * 0.09), 14 + rand(i + 4) * 46);
    const gvao = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(gvao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(GULL), gl.STATIC_DRAW);
    attributes(gl, this.gullProg, [["a_p", 3]]);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(flock), gl.STATIC_DRAW);
    attributes(gl, this.gullProg, [["a_i0", 4]], 1);
    gl.bindVertexArray(null);
    this.gulls = { vao: gvao, n: 14, verts: GULL.length / 3 };
  }

  /** ambient occlusion per vertex, gathered by looking from 24 directions of the sky (see AO_V) */
  private bakeAO(model: Models.Model, vb: WebGLBuffer, ib: WebGLBuffer, bias: number) {
    const gl = this.gl;
    const depthProg = (this.depthProg ??= program(gl, DEPTH_V, EMPTY_F, ["a_p"])), aoProg = (this.aoProg ??= program(gl, AO_V, AO_F, ["a_p", "a_n"]));
    const nv = model.data.length / 10, w = 256, h = Math.ceil(nv / 256);
    const lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9];
    for (let i = 0; i < nv; i++)
      for (let k = 0; k < 3; k++) {
        const v = model.data[i * 10 + k];
        lo[k] = Math.min(lo[k], v);
        hi[k] = Math.max(hi[k], v);
      }
    lo[1] = Math.min(lo[1], 0);
    const size = 1024;
    const depth = gl.createTexture() as WebGLTexture;
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, depth);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const fbo = gl.createFramebuffer() as WebGLFramebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    const half = gl.getExtension("EXT_color_buffer_float");
    const out = gl.createTexture() as WebGLTexture;
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, out);
    gl.texStorage2D(gl.TEXTURE_2D, 1, half ? gl.RGBA16F : gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    const acc = gl.createFramebuffer() as WebGLFramebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, acc);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    // positions and normals as plain vertex arrays
    const va = gl.createVertexArray() as WebGLVertexArrayObject;
    gl.bindVertexArray(va);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model.index, gl.STATIC_DRAW);
    const dirs: V3[] = [];
    const N = 24;
    for (let i = 0; i < N; i++) {
      const y = 0.12 + (0.86 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      dirs.push([r * Math.cos(a), y, r * Math.sin(a)]);
    }
    for (const d of dirs) {
      const M = sunView(d, lo, hi);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, size, size);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(depthProg.p);
      gl.uniformMatrix4fv(depthProg.u.u_sm, false, M);
      gl.drawElements(gl.TRIANGLES, model.count, gl.UNSIGNED_INT, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, acc);
      gl.viewport(0, 0, w, h);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(aoProg.p);
      gl.uniformMatrix4fv(aoProg.u.u_sm, false, M);
      gl.uniform3fv(aoProg.u.u_dir, d);
      gl.uniform2f(aoProg.u.u_size, w, h);
      gl.uniform1f(aoProg.u.u_bias, bias);
      gl.uniform1f(aoProg.u.u_n, N);
      gl.uniform1i(aoProg.u.u_depth, 3);
      gl.drawArrays(gl.POINTS, 0, nv);
    }
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fbo);
    gl.deleteFramebuffer(acc);
    gl.deleteTexture(depth);
    return out;
  }

  private buildShadow(sun: V3) {
    const gl = this.gl;
    this.shadowTex = gl.createTexture() as WebGLTexture;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.shadowSize, this.shadowSize);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.shadowFbo = gl.createFramebuffer() as WebGLFramebuffer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.shadowTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.setSun(sun);
  }

  /** the shadows of the berth, drawn once for each sun */
  setSun(sun: V3) {
    const gl = this.gl;
    // the ship, the platform and the nearer part of the causeway
    this.shadowM = sunView(sun, [-520, -4, -300], [250, 95, 300]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowFbo);
    gl.viewport(0, 0, this.shadowSize, this.shadowSize);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 3);
    const S = this.shadowProg;
    gl.useProgram(S.p);
    gl.uniformMatrix4fv(S.u.u_sm, false, this.shadowM);
    gl.uniform1f(S.u.u_exag, 1);
    for (const k of this.kinds) {
      if (!k.shadows) continue;
      gl.bindVertexArray(k.shadowVao);
      gl.drawElementsInstanced(gl.TRIANGLES, k.model.count, gl.UNSIGNED_INT, 0, k.n);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** whether the moored ship stands between the eye and the sun */
  hides(v: View, sun: V3) {
    const F = fwd(HEADING), R = right(HEADING);
    const e: V3 = [(v.eye[0] - this.origin[0]) * METRES - SHIP_AT[0], v.eye[1] * METRES, (v.eye[2] - this.origin[1]) * METRES - SHIP_AT[2]];
    const o = [e[0] * F[0] + e[2] * F[2], e[1], e[0] * R[0] + e[2] * R[2]];
    const d = [sun[0] * F[0] + sun[2] * F[2], sun[1], sun[0] * R[0] + sun[2] * R[2]];
    // the hull, and the house aft
    return [[-166, -2, -30, 172, Models.SHIP.FREE, 30], [-150, Models.SHIP.FREE, -28, -124, Models.SHIP.FREE + 24, 28]].some((b) => {
      let lo = 0, hi = 1e9;
      for (let k = 0; k < 3; k++) {
        const a = (b[k] - o[k]) / d[k], c = (b[k + 3] - o[k]) / d[k];
        lo = Math.max(lo, Math.min(a, c));
        hi = Math.min(hi, Math.max(a, c));
      }
      return lo < hi;
    });
  }

  private origin3(v: View): V3 {
    return [this.origin[0] - v.eye[0], -v.eye[1], this.origin[1] - v.eye[2]];
  }

  bindShadow(p: Prog, v: View) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.shadowTex);
    if (p.u.u_shadow !== undefined) gl.uniform1i(p.u.u_shadow, 2);
    gl.uniformMatrix4fv(p.u.u_sm, false, this.shadowM);
    gl.uniform1f(p.u.u_shadowOn, 1);
    if (p.u.u_originRel !== undefined) gl.uniform3fv(p.u.u_originRel, this.origin3(v));
  }

  /** the tugs edge about */
  private move(time: number) {
    const gl = this.gl, k = this.kinds.find((q) => q.name === "tug");
    if (!k) return;
    const d = new Float32Array(k.inst);
    for (let i = 0; i < k.n; i++) {
      const h = d[i * 8 + 3], a = Math.sin(time * 0.11 + i * 2.6) * (i ? 26 : 9), F = fwd(h);
      d[i * 8] += F[0] * a;
      d[i * 8 + 2] += F[2] * a;
      d[i * 8 + 3] = h + Math.sin(time * 0.07 + i) * 0.08;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, k.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, d);
  }

  /** the ships under way, `sail` metres further on than where they were laid out */
  private underway(sail: number) {
    const gl = this.gl, F = fwd(COURSE), R = right(COURSE), lamps: number[] = [], wakes: number[] = [];
    for (const k of this.kinds) {
      if (!k.name.startsWith("convoy")) continue;
      const d = new Float32Array(k.inst);
      for (let i = 0; i < k.n; i++) {
        const x = (d[i * 8] += F[0] * sail), y = d[i * 8 + 1], z = (d[i * 8 + 2] += F[2] * sail);
        for (const [p, c] of k.model.lamps) lamps.push(x + F[0] * p[0] + R[0] * p[2], y + p[1] + 0.4, z + F[2] * p[0] + R[2] * p[2], c[0], c[1], c[2], 5);
        wakes.push(x, z, COURSE, wakes.length * 1.7 + 0.3);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, k.buf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, d);
    }
    for (const [to, data, size] of [[this.wayLamps, lamps, 7], [this.wakes, wakes, 4]] as const) {
      gl.bindBuffer(gl.ARRAY_BUFFER, to.buf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(data));
      to.n = data.length / size;
    }
  }

  private wake(v: View, f: Frame) {
    const gl = this.gl, W = this.wakeProg;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.useProgram(W.p);
    this.scene.skyUniforms(W, f);
    gl.uniformMatrix4fv(W.u.u_m, false, v.M);
    gl.uniform3fv(W.u.u_origin, this.origin3(v));
    gl.uniform1f(W.u.u_metres, METRES);
    gl.bindVertexArray(this.wakes.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.wakes.n);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  private things(v: View, f: Frame, mirror: boolean) {
    const gl = this.gl, S = this.thing;
    gl.useProgram(S.p);
    this.scene.skyUniforms(S, f);
    gl.uniformMatrix4fv(S.u.u_m, false, v.M);
    gl.uniform3fv(S.u.u_origin, this.origin3(v));
    gl.uniform1f(S.u.u_metres, METRES);
    gl.uniform1f(S.u.u_exag, f.exag);
    gl.uniform1f(S.u.u_mirror, mirror ? 1 : 0);
    gl.uniform1i(S.u.u_ao, 4);
    this.bindShadow(S, v);
    for (const k of this.kinds) {
      if (v.dist > k.near) continue;
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, k.ao);
      gl.bindVertexArray(k.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, k.model.count, gl.UNSIGNED_INT, 0, k.n);
    }
  }

  private lights(v: View, f: Frame, mirror: boolean) {
    const gl = this.gl;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    const L = this.lampProg;
    gl.useProgram(L.p);
    gl.uniformMatrix4fv(L.u.u_m, false, v.M);
    gl.uniform3fv(L.u.u_origin, this.origin3(v));
    gl.uniform1f(L.u.u_metres, METRES);
    gl.uniform1f(L.u.u_mirror, mirror ? 1 : 0);
    gl.uniform1f(L.u.u_focal, (gl.drawingBufferHeight * (mirror ? 0.5 : 1)) / (2 * v.tan));
    gl.uniform1f(L.u.u_time, this.scene.time);
    gl.uniform1f(L.u.u_night, this.scene.night);
    gl.bindVertexArray(this.lamps.vao);
    gl.drawArrays(gl.POINTS, 0, this.lamps.n);
    gl.bindVertexArray(this.wayLamps.vao);
    gl.drawArrays(gl.POINTS, 0, this.wayLamps.n);
    const M = this.flameProg;
    gl.useProgram(M.p);
    gl.uniformMatrix4fv(M.u.u_m, false, v.M);
    gl.uniform3fv(M.u.u_origin, this.origin3(v));
    gl.uniform3fv(M.u.u_r, v.r);
    gl.uniform1f(M.u.u_metres, METRES);
    gl.uniform1f(M.u.u_mirror, mirror ? 1 : 0);
    gl.uniform1f(M.u.u_time, this.scene.time);
    gl.uniform1f(M.u.u_night, this.scene.night);
    gl.bindVertexArray(this.flames.vao);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.flames.n);
    gl.depthMask(true);
  }

  draw(_scene: Scene, v: View, f: Frame) {
    const gl = this.gl;
    // (the reflection, drawn just before, is a frame behind, which no eye can tell)
    this.move(this.scene.time);
    this.underway(f.sail);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    this.things(v, f, false);
    if (v.dist < 1.5e5) this.wake(v, f);
    // gulls over the berth, only near enough to see
    if (v.dist < 2500) {
      const G = this.gullProg;
      gl.useProgram(G.p);
      gl.uniformMatrix4fv(G.u.u_m, false, v.M);
      gl.uniform3fv(G.u.u_origin, this.origin3(v));
      gl.uniform3fv(G.u.u_center, add(SHIP_AT, fwd(HEADING), 110));
      gl.uniform1f(G.u.u_metres, METRES);
      gl.uniform1f(G.u.u_time, this.scene.time);
      gl.uniform1f(G.u.u_night, this.scene.night);
      gl.bindVertexArray(this.gulls.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, this.gulls.verts, this.gulls.n);
    }
    // smoke, then the lights over it
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    const P = this.puffProg;
    gl.useProgram(P.p);
    gl.uniformMatrix4fv(P.u.u_m, false, v.M);
    gl.uniform3fv(P.u.u_origin, this.origin3(v));
    gl.uniform3fv(P.u.u_r, v.r);
    gl.uniform3fv(P.u.u_u, v.u);
    gl.uniform1f(P.u.u_metres, METRES);
    gl.uniform1f(P.u.u_time, this.scene.time);
    gl.uniform1f(P.u.u_night, this.scene.night);
    gl.bindVertexArray(this.puffs.vao);
    if (v.dist < 3e4) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.puffs.n);
    gl.depthMask(true);
    if (v.dist < 4e4) this.lights(v, f, false);
    gl.bindVertexArray(null);
  }

  /** the berth seen from below the water, for the reflections near at hand */
  mirror(scene: Scene, v: View, f: Frame) {
    const gl = this.gl, w = Math.max(2, scene.w >> 1), h = Math.max(2, scene.h >> 1);
    if (!this.refl || this.refl.w !== w || this.refl.h !== h) {
      if (this.refl) {
        gl.deleteFramebuffer(this.refl.fbo);
        gl.deleteTexture(this.refl.tex);
        gl.deleteRenderbuffer(this.refl.depth);
      }
      const tex = gl.createTexture() as WebGLTexture;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const depth = gl.createRenderbuffer() as WebGLRenderbuffer;
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      const fbo = gl.createFramebuffer() as WebGLFramebuffer;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      this.refl = { fbo, tex, depth, w, h };
    }
    const R = this.refl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.fbo);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // the texture being drawn into must not be bound for reading meanwhile
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, null);
    this.things(v, f, true);
    this.lights(v, f, true);
    gl.bindVertexArray(null);
    return R.tex;
  }
}
