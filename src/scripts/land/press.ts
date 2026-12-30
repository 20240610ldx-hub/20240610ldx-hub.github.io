/**
 * Prints the landscape: a sheet of flat points (sixteen to a cell) and a sheet of signs (one to a cell),
 * both written by stage.ts, are laid on the canvas in the colours of the hour, and the strokes over them
 * (brush.ts). The next hour spreads from the sun, and comes through a belt of signs that grow heavier until they
 * have closed up: inside a sign the picture has the new colours already, and round it still the old ones.
 */
import { program } from "../gl";
import { brush, type Field, type Weather } from "./brush";
import { at, atlas, COLS } from "./signs";
import { INK } from "./sprites";

/** how wide the belt is through which an hour comes, in cells */
export const BELT = 9;
/** the belt, from its outer edge inwards: signs in the new colours, then signs left over from the old; so many cells wide */
const SIGNS = [1, 2, at(":"), at("+"), at("*"), at("#"), at("#"), at("*"), at("+"), at(":"), 2, 1], HALF = 6;

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;

const FRAG = (n: number) => `#version 300 es
precision highp float;
precision highp usampler2D;
uniform usampler2D uBlocks, uMarks, uWhose;
uniform sampler2D uAtlas;
uniform int uSoft[64], uCap[64];
uniform vec3 uGale;
uniform float uGloom;
uniform ivec2 uSeason;
uniform int uCell, uPoint, uHigh, uBelt[${SIGNS.length}];
uniform vec3 uOld[${n}], uNew[${n}], uCard;
uniform vec3 uWave; // its middle and how far it has come, in cells
out vec4 o;
int at(ivec2 t) { return int(texelFetch(uBlocks, clamp(t, ivec2(0), textureSize(uBlocks, 0) - 1), 0).r); }
bool soft(ivec2 t) { return uSoft[min(63, int(texelFetch(uWhose, clamp(t, ivec2(0), textureSize(uWhose, 0) - 1), 0).r))] > 0; }
float cut(int s, ivec2 q) { return texelFetch(uAtlas, ivec2(s % ${COLS}, s / ${COLS}) * uCell + q, 0).r; }
void main() {
  ivec2 p = ivec2(int(gl_FragCoord.x), uHigh - 1 - int(gl_FragCoord.y)), c = p / uCell, q = p - c * uCell;
  ivec2 t = p / uPoint;
  int b = int(texelFetch(uBlocks, t, 0).r);
  // the outlines of what grew by itself are finer than a point: where two neighbours of a corner agree against it, the corner is theirs
  vec2 in_ = (vec2(p - t * uPoint) + .5) / float(uPoint) - .5;
  if (abs(in_.x) + abs(in_.y) > .5) {
    ivec2 s = ivec2(in_.x < 0. ? -1 : 1, in_.y < 0. ? -1 : 1);
    int x1 = at(t + ivec2(s.x, 0)), y1 = at(t + ivec2(0, s.y));
    if (x1 == y1 && x1 != b && at(t - ivec2(s.x, 0)) != x1 && at(t - ivec2(0, s.y)) != x1 && (soft(t) || soft(t + ivec2(s.x, 0)) || soft(t + ivec2(0, s.y)))) b = x1;
  }
  uvec4 m = texelFetch(uMarks, c, 0);
  float now = 0.;
  if (uWave.z > -${BELT}.) {
    // a cell's own delay, always the same
    float late = fract(sin(dot(vec2(c), vec2(12.9898, 78.233))) * 43758.5453);
    float d = (distance(vec2(c) + .5, uWave.xy) - uWave.z + late * 2.4) / ${BELT}.;
    if (d <= 0.) now = 1.;
    else if (d < 1.) {
      int k = int((1. - d) * ${SIGNS.length}.);
      now = cut(uBelt[k], q);
      // from the middle of the belt on it is the signs that stay old
      if (k >= ${HALF}) now = 1. - now;
    }
  }
  // the land has another dress in every season, and in winter there is snow on whatever is open to the sky
  int w = min(63, int(texelFetch(uWhose, t, 0).r));
  if (uSoft[w] > 0 || uCap[w] > 0) {
    float k = fract(sin(float(t.x * 7 + t.y / 5) * 12.9898) * 43758.5453), lane = (uGale.y > 0. ? float(t.x) : float(textureSize(uWhose, 0).x - t.x)) + float(t.y) * .32 + (k - .5) * 30.;
    int s = lane < uGale.x ? uSeason.y : uSeason.x;
    if (uSoft[w] == 1) {
      if (b == ${INK.rock}) b = s == 0 ? ${INK.moss} : s == 1 ? b : s == 2 ? ${INK.loam} : ${INK.slate};
      else if (b == ${INK.lit}) b = s == 0 ? ${INK.young} : s == 1 ? b : s == 2 ? ${INK.gold} : ${INK.snow};
      else if (b == ${INK.field}) b = s == 0 ? ${INK.shoot} : s == 1 ? b : s == 2 ? ${INK.rust} : ${INK.ice};
    }
    if (s == 3 && uCap[w] > 0 && b != 255) {
      int deep = 0;
      for (int i = 1; i <= 3; i++) {
        int over = int(texelFetch(uWhose, max(t - ivec2(0, i), ivec2(0)), 0).r);
        if (over != w) {
          if (over < 64 && uCap[over] == 0 && over < 32) deep = i;
          break;
        }
      }
      if (deep == 1 || (deep == 2 && k < .8) || (deep == 3 && k < .3)) b = deep == 1 || k < .5 ? ${INK.snow} : ${INK.ice};
    }
  }
  vec3 col = b == 255 ? uCard : mix(uOld[b], uNew[b], now);
  // a sign that is only there for the magnifying glass has the upper bit of its ink set
  if (m.r > 0u && m.g < 128u) col = mix(col, mix(uOld[m.g], uNew[m.g], now), cut(int(m.r), q));
  o = vec4(col * (1. - uGloom * vec3(.2, .15, .1)), 1.);
}`;

/** `soft`: whose outlines are finer than a point, 1 for the land and 2 for the rest; `cap`: on what the snow lies */
export function press(canvas: HTMLCanvasElement, inks: number, family: string, soft: Record<number, number>, cap: number[]) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) throw new Error("no webgl2");
  const { p, u } = program(gl, VERT, FRAG(inks));
  gl.bindVertexArray(gl.createVertexArray());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  [0, 1, 2, 3].forEach((n) => {
    gl.activeTexture(gl.TEXTURE0 + n);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  });
  gl.useProgram(p);
  gl.uniform1i(u.uBlocks, 0);
  gl.uniform1i(u.uMarks, 1);
  gl.uniform1i(u.uAtlas, 2);
  gl.uniform1i(u.uWhose, 3);
  gl.uniform1iv(u["uSoft[0]"], Array.from({ length: 64 }, (_, i) => soft[i] ?? 0));
  gl.uniform1iv(u["uCap[0]"], Array.from({ length: 64 }, (_, i) => +cap.includes(i)));
  gl.uniform1iv(u["uBelt[0]"], SIGNS);
  const flat = gl.getParameter(gl.VERTEX_ARRAY_BINDING), fine = brush(gl, inks, family);
  let C = 0, R = 0, F = 1;
  return {
    /** a canvas of w × h pixels, with points of `point` and `f` × `f` of them to a cell */
    size(w: number, h: number, point: number, f: number) {
      const q = point * f;
      [canvas.width, canvas.height, C, R, F] = [w, h, Math.ceil(w / q), Math.ceil(h / q), f];
      gl.viewport(0, 0, w, h);
      gl.useProgram(p);
      gl.uniform1i(u.uCell, q);
      gl.uniform1i(u.uPoint, point);
      gl.uniform1i(u.uHigh, h);
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, C * F, R * F, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, null);
      gl.activeTexture(gl.TEXTURE3);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, C * F, R * F, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, null);
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8UI, C, R, 0, gl.RG_INTEGER, gl.UNSIGNED_BYTE, null);
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, atlas(q, family, 600));
      fine.size(w, h, point);
      fine.forget();
    },
    print(blocks: Uint8Array, marks: Uint8Array, whose: Uint8Array, was: Float32Array, now: Float32Array, card: ArrayLike<number>, wave: [number, number, number], fields: Field[], air: Float32Array, many: number, weather: Weather) {
      gl.useProgram(p);
      gl.bindVertexArray(flat);
      gl.activeTexture(gl.TEXTURE0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, C * F, R * F, gl.RED_INTEGER, gl.UNSIGNED_BYTE, blocks);
      gl.activeTexture(gl.TEXTURE3);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, C * F, R * F, gl.RED_INTEGER, gl.UNSIGNED_BYTE, whose);
      gl.activeTexture(gl.TEXTURE1);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, C, R, gl.RG_INTEGER, gl.UNSIGNED_BYTE, marks);
      gl.uniform3fv(u["uOld[0]"], was);
      gl.uniform3fv(u["uNew[0]"], now);
      gl.uniform3f(u.uCard, card[0], card[1], card[2]);
      gl.uniform3f(u.uWave, ...wave);
      gl.uniform3fv(u.uGale, weather.gale);
      gl.uniform2iv(u.uSeason, weather.season);
      gl.uniform1f(u.uGloom, weather.gloom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      fine.paint(fields, air, many, was, now, [wave[0] * F, wave[1] * F, wave[2] * F], weather);
    },
  };
}
