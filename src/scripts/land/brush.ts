/**
 * Lays the strokes (strokes.ts) over the flat points press.ts has printed. Each knows whose it is, and is cut
 * off wherever the sheet of points says that something else stands there. The wind and the hand turn them; when the
 * next hour comes they are lifted as it passes and come down in its colours; the next season is a wind from one side,
 * which carries them along and sets them down as what grows then; and at the beginning they fly in.
 */
import { program } from "../gl";
import { CUTS, LONG } from "./strokes";

const COLS = 12, ROWS = Math.ceil(CUTS.length / COLS);
const VERT = (inks: number, cell: number) => `#version 300 es
in vec2 aQuad;
in vec4 aAt;
in uvec2 aLook;
in vec2 aHow;
uniform vec2 uSize, uShift, uSun;
uniform vec3 uWave;            // its middle and how far it has come, in points
uniform vec3 uGale;            // how far the wind has got, from which side it comes, and how hard
uniform ivec2 uSeason;
uniform float uGloom, uBlow, uPoint, uTime, uSway, uBorn, uLate, uHush;
uniform vec4 uHand;            // where, and how fast
uniform vec4 uQuiet, uRoom;    // the page's words; the room made for a sentence
uniform float uClear;
uniform vec3 uOld[${inks}], uNew[${inks}];
out vec2 vUv;
flat out vec3 vInk;
flat out float vWhose, vAir;
float bump(float x) { return exp(-x * x); }
void main() {
  vec2 p = aAt.xy + uShift;
  float turn = aAt.z, size = aAt.w, k = aHow.x;
  // gusts go over the land one after the other
  float gust = sin(p.x * .017 + p.y * .006 - uTime * .85) * .6 + sin(p.x * .041 - p.y * .013 - uTime * 1.35) * .4;
  gust = gust * (1. + uBlow * 1.6) - uBlow * 1.1;
  turn -= uSway * gust * .16;
  p.x += uSway * gust * .5;
  // the hand parts them
  vec2 d = p - uHand.xy;
  float near = bump(length(d) / 26.) * (uSway > 0. ? 1. : 0.);
  turn += near * clamp(uHand.z * .02, -.7, .7);
  p += near * (normalize(d + 1e-3) * min(2.6, length(uHand.zw) * .04) + clamp(uHand.zw * .02, -2., 2.));
  // the next hour
  float far = distance(p, uWave.xy) - uWave.z, crest = uWave.z > -35. ? bump((far - 5.) / 15.) : 0.;
  bool now = far + (k - .5) * 14. < 0.;
  p += normalize(p - uWave.xy + 1e-3) * crest * (3. + 7. * k) - vec2(0., crest * 5. * k);
  size *= 1. + crest * .55;
  turn += crest * (k - .5) * 2.6;
  // the next season
  float lane = (uGale.y > 0. ? p.x : uSize.x / uPoint - p.x) + p.y * .32 + (k - .5) * 54., gone = lane - uGale.x, blow = uGale.z * bump(gone / (gone > 0. ? 20. : 46.));
  uint pair = (gone < 0. ? uSeason.y : uSeason.x) < 2 ? aLook.x : aLook.y;
  uint one = ((gone < 0. ? uSeason.y : uSeason.x) & 1) == 0 ? pair & 65535u : pair >> 16;
  p += blow * vec2(uGale.y * (16. + 74. * k * k), -(5. + 34. * fract(k * 17.)) + 12. * sin(k * 40. + uTime * 5.));
  turn += blow * (fract(k * 31.) - .5) * 8.;
  size *= 1. + blow * .4;
  int c = int(one & 127u), n = int(one >> 7);
  if (c == 127) size = 0.;
  // room for a sentence
  if (uClear > 0.) {
    vec2 a = max(vec2(0.), abs(p - uRoom.xy) - uRoom.zw * uClear + 8.);
    float in_ = smoothstep(14., 6., length(a) + (k - .5) * 5.);
    p += normalize(p - uRoom.xy + 1e-3) * in_ * 9.;
    size *= 1. - in_;
  }
  if (uHush > 0. && p.x > uQuiet.x && p.y > uQuiet.y && p.x < uQuiet.z && p.y < uQuiet.w && k < uHush) size = 0.;
  // the beginning: blown in from the side of the sun, those behind it last
  vAir = blow > .3 ? 1. : 0.;
  if (uBorn < 1.) {
    float t = clamp((uBorn * 1.45 - uLate - k * .22 - distance(p, uSun) / uSize.x * uPoint * .26) / .42, 0., 1.), e = 1. - pow(1. - t, 3.);
    vec2 from = vec2(-90. - 260. * fract(k * 13.), -60. - 150. * fract(k * 29.));
    p += (from + vec2(0., 70. * sin(e * 3.14))) * (1. - e);
    turn += (1. - e) * (k - .5) * 9.;
    size *= smoothstep(0., .25, t) * (1. + .5 * (1. - e));
    vAir = max(vAir, 1. - step(.97, t));
  }
  // a dot is given by its radius
  vec2 q = aQuad * (c == 0 ? size / ${(0.36).toFixed(2)} : size) * ${cell.toFixed(4)};
  float s = sin(turn), o = cos(turn);
  vec2 at = (p + mat2(o, s, -s, o) * q) * uPoint;
  gl_Position = vec4(at / uSize * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  vUv = (vec2(c % ${COLS}, c / ${COLS}) + aQuad + .5) / vec2(${COLS}., ${ROWS}.);
  vInk = (now ? uNew[n] : uOld[n]) * (1. - uGloom * vec3(.2, .15, .1));
  vWhose = aHow.y;
}`;
const FRAG = `#version 300 es
precision highp float;
precision highp usampler2D;
in vec2 vUv;
flat in vec3 vInk;
flat in float vWhose, vAir;
uniform sampler2D uCuts;
uniform usampler2D uBlocks, uWhose;
uniform vec2 uSize;
uniform float uPoint;
uniform ivec4 uOpen;
out vec4 o;
void main() {
  ivec2 p = ivec2(vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uPoint);
  int w = int(texelFetch(uWhose, p, 0).r), own = int(vWhose);
  // what is lit in the sky is seen before the sun and the far hills too
  bool there = own == ${200} ? w == uOpen.x || w == uOpen.y || w == uOpen.z || w == uOpen.w : w == own;
  if (vAir < .5 && own > 0 && (!there || texelFetch(uBlocks, p, 0).r == 255u)) discard;
  float a = texture(uCuts, vUv, -.4).r;
  o = vec4(vInk * a, a);
}`;

export interface Field {
  /** the strokes, and where their corner is now, in points */
  list: Float32Array;
  shift: [number, number];
  sway: number;
  /** how late it is at the beginning */
  late: number;
}
/** a stroke of this is seen wherever the sky is, and the sun and the far hills in it */
export const OPEN = 200;
export interface Weather {
  /** how far the wind of the next season has got (points), from which side, how hard; which season it was, and will be */
  gale: [number, number, number];
  gloom: number;
  blow: number;
  season: [number, number];
  open: number[];
  time: number;
  born: number;
  hush: number;
  quiet: number[];
  room: number[];
  clear: number;
  hand: number[];
  sun: [number, number];
}

export function brush(gl: WebGL2RenderingContext, inks: number, family: string) {
  let W = 0, H = 0, point = 1, prog: ReturnType<typeof program>, cuts: WebGLTexture | null = null;
  const quad = gl.createBuffer(), kept = new Map<Float32Array, WebGLVertexArrayObject>(), bufs: WebGLBuffer[] = [];
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  const CELL = 1.5;
  const { p, u } = (prog = program(gl, VERT(inks, CELL), FRAG, ["aQuad", "aAt", "aLook", "aHow"]));
  gl.useProgram(p);
  gl.uniform1i(u.uBlocks, 0);
  gl.uniform1i(u.uWhose, 3);
  gl.uniform1i(u.uCuts, 4);
  const array = (data: Float32Array | null) => {
    const vao = gl.createVertexArray()!, buf = gl.createBuffer()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (const l of [1, 2, 3]) {
      gl.enableVertexAttribArray(l);
      if (l === 2) gl.vertexAttribIPointer(l, 2, gl.UNSIGNED_INT, LONG * 4, 16);
      else gl.vertexAttribPointer(l, l < 2 ? 4 : 2, gl.FLOAT, false, LONG * 4, l < 2 ? 0 : 24);
      gl.vertexAttribDivisor(l, 1);
    }
    return { vao, buf };
  };
  const loose = array(null);
  void prog;
  return {
    size(w: number, h: number, pt: number) {
      [W, H] = [w, h];
      if (pt === point && cuts) return;
      point = pt;
      // cut at about twice the size they are printed in
      const em = Math.max(24, Math.min(96, Math.round(pt * 3.4 * 2))), cell = Math.round(em * CELL), sheet = document.createElement("canvas"), x = sheet.getContext("2d")!;
      [sheet.width, sheet.height] = [cell * COLS, cell * ROWS];
      x.font = `600 ${em}px ${family}`;
      [x.textAlign, x.textBaseline, x.fillStyle] = ["center", "alphabetic", "#fff"];
      [...CUTS].forEach((c, n) => {
        const a = ((n % COLS) + 0.5) * cell, b = (Math.floor(n / COLS) + 0.5) * cell;
        if (!n) {
          x.beginPath();
          x.arc(a, b, em * 0.36, 0, 7);
          return x.fill();
        }
        const m = x.measureText(c);
        x.fillText(c, a, b + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      });
      gl.activeTexture(gl.TEXTURE4);
      cuts ??= gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, cuts);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, sheet);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    },
    /** the strokes of a sheet that is no longer used */
    forget() {
      for (const v of kept.values()) gl.deleteVertexArray(v);
      for (const b of bufs) gl.deleteBuffer(b);
      kept.clear();
      bufs.length = 0;
    },
    paint(fields: Field[], air: Float32Array, many: number, was: Float32Array, now: Float32Array, wave: [number, number, number], w: Weather) {
      gl.useProgram(p);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(u.uSize, W, H);
      gl.uniform1f(u.uPoint, point);
      gl.uniform1f(u.uTime, w.time);
      gl.uniform1f(u.uBorn, w.born);
      gl.uniform1f(u.uClear, w.clear);
      gl.uniform4fv(u.uQuiet, w.quiet);
      gl.uniform4fv(u.uRoom, w.room);
      gl.uniform4fv(u.uHand, w.hand);
      gl.uniform2fv(u.uSun, w.sun);
      gl.uniform3fv(u.uGale, w.gale);
      gl.uniform2iv(u.uSeason, w.season);
      gl.uniform1f(u.uGloom, w.gloom);
      gl.uniform1f(u.uBlow, w.blow);
      gl.uniform4iv(u.uOpen, w.open);
      gl.uniform3fv(u.uWave, wave);
      gl.uniform3fv(u["uOld[0]"], was);
      gl.uniform3fv(u["uNew[0]"], now);
      const lay = (n: number, f: Omit<Field, "list">, hush: number) => {
        gl.uniform2f(u.uShift, ...f.shift);
        gl.uniform1f(u.uSway, f.sway);
        gl.uniform1f(u.uLate, f.late);
        gl.uniform1f(u.uHush, hush);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      };
      for (const f of fields) {
        let vao = kept.get(f.list);
        if (!vao) {
          const a = array(f.list);
          kept.set(f.list, (vao = a.vao));
          bufs.push(a.buf);
        }
        gl.bindVertexArray(vao);
        lay(f.list.length / LONG, f, f.sway ? 0 : w.hush);
      }
      // the sun, its rings, the far hills' dots and the ripples are set anew for every picture
      gl.bindVertexArray(loose.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, loose.buf);
      gl.bufferData(gl.ARRAY_BUFFER, air.subarray(0, many * LONG), gl.DYNAMIC_DRAW);
      lay(many, { shift: [0, 0], sway: 0, late: -1 }, w.hush);
      gl.disable(gl.BLEND);
    },
  };
}
