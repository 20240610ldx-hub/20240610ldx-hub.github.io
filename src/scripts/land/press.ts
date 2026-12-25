/**
 * Prints the landscape: a sheet of flat points (sixteen to a cell) and a sheet of signs (one to a cell),
 * both written by stage.ts, are laid on the canvas in the colours of the hour. The next hour comes in
 * as a wave of cells that spreads from the sun; a cell has either the old colours or the new ones.
 */
import { program } from "../gl";
import { atlas, COLS } from "./signs";

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`;

const FRAG = (n: number) => `#version 300 es
precision highp float;
precision highp usampler2D;
uniform usampler2D uBlocks, uMarks;
uniform sampler2D uAtlas;
uniform int uCell, uPoint, uHigh, uFront;
uniform vec3 uOld[${n}], uNew[${n}], uCard;
uniform vec3 uWave; // its middle and how far it has come, in cells
out vec4 o;
float bayer4(ivec2 p) {
  int x = p.x & 3, y = p.y & 3;
  int a = (x & 1) ^ (y & 1), b = y & 1;
  int c2 = ((x >> 1) & 1) ^ ((y >> 1) & 1), d2 = (y >> 1) & 1;
  return float((a << 3) | (b << 2) | (c2 << 1) | d2) / 16.0;
}
void main() {
  ivec2 p = ivec2(int(gl_FragCoord.x), uHigh - 1 - int(gl_FragCoord.y)), c = p / uCell, q = p - c * uCell;
  int b = int(texelFetch(uBlocks, p / uPoint, 0).r);
  uvec4 m = texelFetch(uMarks, c, 0);
  float bd = bayer4(c) - 0.5;
  float dist = distance(vec2(c) + .5, uWave.xy) - uWave.z;
  float d = dist + bd * 5.2;
  bool now = d < 0.;
  vec3 col = b == 255 ? uCard : now ? uNew[b] : uOld[b];
  if (m.r > 0u) {
    int s = int(m.r), k = int(m.g);
    col = mix(col, now ? uNew[k] : uOld[k], texelFetch(uAtlas, ivec2(s % ${COLS}, s / ${COLS}) * uCell + q, 0).r);
  } else if (b == 0 && uWave.z > 0. && dist > -1.2 && dist < 3.4) {
    int s = dist < 0.8 ? 3 : dist < 2.1 ? 2 : 1;
    if (bd < 0.18 - dist * 0.14) {
      float a = texelFetch(uAtlas, ivec2(s % ${COLS}, s / ${COLS}) * uCell + q, 0).r;
      col = mix(col, uNew[uFront], a * 0.76);
    }
  }
  o = vec4(col, 1.);
}`;

export function press(canvas: HTMLCanvasElement, inks: number, family: string) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
  if (!gl) throw new Error("no webgl2");
  const { p, u } = program(gl, VERT, FRAG(inks));
  gl.bindVertexArray(gl.createVertexArray());
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  [0, 1, 2].forEach((n) => {
    gl.activeTexture(gl.TEXTURE0 + n);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  });
  gl.useProgram(p);
  gl.uniform1i(u.uBlocks, 0);
  gl.uniform1i(u.uMarks, 1);
  gl.uniform1i(u.uAtlas, 2);
  let C = 0, R = 0, F = 1;
  return {
    /** a canvas of w × h pixels, with points of `point` and `f` × `f` of them to a cell */
    size(w: number, h: number, point: number, f: number) {
      const q = point * f;
      [canvas.width, canvas.height, C, R, F] = [w, h, Math.ceil(w / q), Math.ceil(h / q), f];
      gl.viewport(0, 0, w, h);
      gl.uniform1i(u.uCell, q);
      gl.uniform1i(u.uPoint, point);
      gl.uniform1i(u.uHigh, h);
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, C * F, R * F, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, null);
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8UI, C, R, 0, gl.RG_INTEGER, gl.UNSIGNED_BYTE, null);
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, atlas(q, family, 600));
    },
    print(blocks: Uint8Array, marks: Uint8Array, was: Float32Array, now: Float32Array, card: ArrayLike<number>, wave: [number, number, number], front: number) {
      gl.activeTexture(gl.TEXTURE0);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, C * F, R * F, gl.RED_INTEGER, gl.UNSIGNED_BYTE, blocks);
      gl.activeTexture(gl.TEXTURE1);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, C, R, gl.RG_INTEGER, gl.UNSIGNED_BYTE, marks);
      gl.uniform3fv(u["uOld[0]"], was);
      gl.uniform3fv(u["uNew[0]"], now);
      gl.uniform3f(u.uCard, card[0], card[1], card[2]);
      gl.uniform3f(u.uWave, ...wave);
      gl.uniform1i(u.uFront, front);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
