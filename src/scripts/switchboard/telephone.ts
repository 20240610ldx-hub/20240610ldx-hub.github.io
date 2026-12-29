/** The telephone of the last scene. It comes after the board: its shapes, its materials and its dial are all in this file.
 *  The body is one skin over a foot, a neck, the housing of the dial and a cradle; the receiver lies on the cradle, a cloth
 *  cord hanging from it. Shapes are distances in space, meshed once while nothing else is going on. Millimetres from the
 *  middle of the dial's plate. */
import { ahead, program, type Prog, type V3 } from "../gl";
import { CASE_V, HEAD, LIGHT } from "./glsl";
import { FOOT, TILT, TURN } from "./set";
import type { Buf, Cord, View } from "./view";

const { hypot, max, min, sin, cos, abs, sqrt } = Math;
const N: V3 = [0, sin(TILT), cos(TILT)];
const join = (a: number, b: number, k: number) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
/** a disc with a round edge: how far from its axis, how far along it */
const disc = (r: number, h: number, R: number, H: number, e: number) => {
  const x = r - R + e, y = abs(h) - H + e;
  return hypot(max(x, 0), max(y, 0)) + min(max(x, y), 0) - e;
};
const rod = (x: number, y: number, z: number, a: V3, b: V3, r: number, r2 = r) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = min(1, max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
  return hypot(px - dx * t, py - dy * t, pz - dz * t) - r - (r2 - r) * t;
};
/** where the handle lies: across the cradle, a little above its bar */
const HAND: V3 = [0, 67, -47];
function set(x: number, y: number, z: number) {
  const ax = abs(x);
  // the foot, a low oval, and the rim it stands on
  const f = hypot(x * 0.93, z + 26), foot = disc(f, y - FOOT - 9, 70, 9, 8), rim = disc(f, y - FOOT - 2.4, 74, 2.4, 1.6);
  const neck = rod(x, y, z, [0, FOOT + 8, -30], [0, -14, -30], 40, 24);
  const h = x * N[0] + y * N[1] + z * N[2], r = sqrt(max(x * x + y * y + z * z - h * h, 0)), house = disc(r, h + 15, 44.4, 15, 4.5);
  let d = join(join(foot, neck, 46), rim, 5);
  d = join(d, house, 20);
  // the cradle: a post, a bar, two forks that the handle lies in
  const post = rod(x, y, z, [0, 14, -38], [0, 44, -46], 18, 11), bar = rod(ax, y, z, [0, 47, -47], [31, 48, -47], 8, 6.4);
  const forks = min(rod(ax, y, z, [31, 48, -47], [33, 69, -29], 5.6, 3.9), rod(ax, y, z, [31, 48, -47], [33, 69, -65], 5.6, 3.9));
  return join(d, join(join(post, bar, 14), forks, 7), 22);
}
/** the receiver: a handle, thicker in the middle, with the ear-piece at the right and the mouth-piece at the left */
function hand(x: number, y: number, z: number) {
  const ax = abs(x), sag = 0.0011 * x * x, Y = y - HAND[1] + sag, Z = z - HAND[2];
  const grip = hypot(max(ax - 50, 0), hypot(Y, Z * 0.92) - 10.6 + 0.0009 * x * x);
  const handle = ax < 50 ? hypot(Y, Z * 0.92) - 10.6 + 0.0009 * x * x : grip;
  // both caps look down and towards the speaker
  const A: V3 = [0, -0.86, 0.51], cx = ax - 60, cy = y - HAND[1] + 13, cz = z - HAND[2] - 5, k = cy * A[1] + cz * A[2], q = sqrt(max(cx * cx + cy * cy + cz * cz - k * k, 0));
  const shell = disc(q, k - 2, 21.5, 8, 5), cap = disc(q, k - 11.2, x < 0 ? 24.5 : 23.5, 4.6, 3.2);
  return join(join(handle, shell, 17), cap, 3);
}
/** p3 n3 uv2 m2, as the cabinet's mesh; a breath is taken whenever eight milliseconds are gone */
async function skin(far: (x: number, y: number, z: number) => number, lo: V3, hi: V3, step: number, material: number, V: View) {
  const [a, b, c] = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / step) + 1), g = new Float32Array(a * b * c), id = new Int32Array(a * b * c).fill(-1), v: number[] = [], i: number[] = [], o = (x: number, y: number, z: number) => (z * b + y) * a + x;
  let t0 = performance.now();
  const breath = async () => { if (performance.now() - t0 > 8) await new Promise((go) => setTimeout(go, V.hurry ? 0 : 12)), (t0 = performance.now()); };
  for (let z = 0; z < c; z++) for (let y = 0; y < b; y++) {
    for (let x = 0; x < a; x++) g[o(x, y, z)] = far(lo[0] + x * step, lo[1] + y * step, lo[2] + z * step);
    if (y % 8 === 7) await breath();
  }
  const slope = (x: number, y: number, z: number): V3 => {
    const e = 0.4, p = far(x + e, y, z) - far(x - e, y, z), q = far(x, y + e, z) - far(x, y - e, z), r = far(x, y, z + e) - far(x, y, z - e), l = hypot(p, q, r) || 1;
    return [p / l, q / l, r / l];
  };
  const ct = cos(TURN), sn = sin(TURN);
  for (let z = 0; z < c - 1; z++) for (let y = 0; y < b - 1; y++) {
    for (let x = 0; x < a - 1; x++) {
      let k = 0, sx = 0, sy = 0, sz = 0;
      // the twelve edges of the cell: along x, y, z
      for (let e = 0; e < 12; e++) {
        const w = e >> 2, p = e & 1, q = (e >> 1) & 1, A = w === 0 ? [0, p, q] : w === 1 ? [p, 0, q] : [p, q, 0], B = [...A];
        B[w] = 1;
        const f = g[o(x + A[0], y + A[1], z + A[2])], h = g[o(x + B[0], y + B[1], z + B[2])];
        if (f < 0 === h < 0) continue;
        const t = f / (f - h); k++;
        sx += A[0] + (B[0] - A[0]) * t; sy += A[1] + (B[1] - A[1]) * t; sz += A[2] + (B[2] - A[2]) * t;
      }
      if (!k) continue;
      let P: V3 = [lo[0] + (x + sx / k) * step, lo[1] + (y + sy / k) * step, lo[2] + (z + sz / k) * step], m = slope(...P);
      for (let r = 0; r < 2; r++) { const d = far(...P); P = [P[0] - m[0] * d, P[1] - m[1] * d, P[2] - m[2] * d]; m = slope(...P); }
      id[o(x, y, z)] = v.length / 10;
      // uv keep the place on the thing itself: across, up; z goes with the material
      v.push(P[0] * ct + P[2] * sn, P[1], P[2] * ct - P[0] * sn, m[0] * ct + m[2] * sn, m[1], m[2] * ct - m[0] * sn, P[0], P[1], material, P[2]);
    }
    await breath();
  }
  const dx = [1, 0, 0], dy = [0, 1, 0], dz = [0, 0, 1];
  for (let z = 1; z < c - 1; z++) {
    for (let y = 1; y < b - 1; y++) for (let x = 1; x < a - 1; x++) for (let w = 0; w < 3; w++) {
      const f = g[o(x, y, z)], h = g[o(x + +(w === 0), y + +(w === 1), z + +(w === 2))];
      if (f < 0 === h < 0) continue;
      const u = w === 0 ? dy : w === 1 ? dz : dx, t = w === 0 ? dz : w === 1 ? dx : dy;
      const q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([r, s]) => id[o(x - u[0] * r - t[0] * s, y - u[1] * r - t[1] * s, z - u[2] * r - t[2] * s)]);
      f < 0 ? i.push(q[0], q[1], q[2], q[0], q[2], q[3]) : i.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
    await breath();
  }
  return { v, i };
}

/** phenolic resin that has been picked up a few hundred thousand times. vM: 0 the set, 1 the receiver; vU, vM.y: the place on it */
const SHELL_V = CASE_V.replace("flat out vec2 vM", "out vec2 vM");
const SHELL = `${HEAD}${LIGHT}
in vec3 vP; in vec3 vN; in vec2 vU; in vec2 vM;
out vec4 o;
void main() {
  vec3 q = vec3(vU, vM.y), n = normalize(vN); bool ear = vM.x > .5;
  float big = texture(uNoise, q.xy / 150. + q.z / 210.).g, mid = texture(uNoise, q.xy / 43. + q.z / 57. + .3).g, dust = texture(uNoise, q.xz / 31. + q.y / 47.).b;
  // hairlines: most run the way a sleeve or a duster goes, some do not
  vec2 a = vec2(q.x + .3 * q.z, q.y - .4 * q.z), b = vec2(.82 * a.x + .57 * a.y, -.57 * a.x + .82 * a.y);
  float s1 = texture(uNoise, vec2(a.x / 900., a.y / 34.)).b, s2 = texture(uNoise, vec2(b.x / 700., b.y / 29.) + .4).b, s3 = texture(uNoise, vec2(b.y / 800., b.x / 41.) + .7).b, near = smoothstep(.9, .3, fwidth(a.y));
  float hair = near * (smoothstep(.66, .80, s1) + .8 * smoothstep(.70, .82, s2) + .7 * smoothstep(.72, .84, s3));
  // where hands have been: round the handle, on the forks, along the edge of the housing and the rim of the foot
  float rim = length(q - vec3(0., sin(${TILT}), cos(${TILT})) * dot(q, vec3(0., sin(${TILT}), cos(${TILT}))));
  float hand = ear ? smoothstep(56., 22., abs(q.x)) * (.55 + .6 * big) : max(smoothstep(52., 66., q.y), .8 * smoothstep(41., 44., rim) * step(-14., q.y + q.z * .7) * step(-60., q.y)) + .7 * smoothstep(${(FOOT + 13).toFixed(1)}, ${(FOOT + 5).toFixed(1)}, q.y) * mid;
  hand = clamp(hand, 0., 1.);
  vec3 col = mix(vec3(.0105, .0080, .0066), vec3(.030, .0175, .0110), clamp(.75 * big - .1 + .6 * hand, 0., 1.)) + vec3(.012, .011, .010) * (.6 * hair + .4 * smoothstep(.5, .9, big) * smoothstep(.3, .95, n.y));
  float rough = clamp(.10 + .16 * mid + .16 * hair + .26 * hand + .06 * dust, .1, .8);
  n = normalize(n + (vec3(s1 - .5, s2 - .5, s3 - .5) * .05 * near + vec3(mid - .5, big - .5, dust - .5) * .022));
  // the receiver keeps the light off what lies under it, and the foot stands in its own shade
  float ao = ear ? mix(.45, 1., smoothstep(-.9, .2, n.y)) : mix(.34, 1., smoothstep(2., 34., length(vec2(max(abs(q.x) - 62., 0.), length(q.yz - vec2(${HAND[1]}., ${HAND[2]}.)) - 11.)))) * mix(.4, 1., smoothstep(${FOOT}., ${FOOT + 26}., q.y));
  // the caps are screwed on: a line where they meet the receiver
  if (ear) { vec3 c = vec3(abs(q.x) - 60., q.y - ${HAND[1] - 13}., q.z - ${HAND[2] + 5}.); float k = dot(c, vec3(0., -.86, .51)); ao *= 1. - .85 * smoothstep(.75, .2, abs(k - 6.9)) * step(20.5, length(c - k * vec3(0., -.86, .51))); }
  vec2 s = vec2(ao, ear ? 1. : smoothstep(-2., 9., length(q.yz - vec2(${HAND[1]}., ${HAND[2]}.)) - 11.));
  o = out_(lit(vP, n, col, rough, 0., ao, s));
}`;

/** the dial of the telephone: a finger wheel with ten holes 4.6 mm above a plate with the figures on it. The square it is
 *  drawn on lies in the plane of the wheel; what is seen through the holes is found by following the eye down to the plate. */
const DIAL_V = `${HEAD}
in vec2 p;
uniform vec3 uC, uR, uU, uN;
out vec3 vP; out vec2 vL;
void main() { vL = p * 48.; vP = uC + uR * vL.x + uU * vL.y + uN * 4.6; gl_Position = uView * vec4(vP, 1.); }`;
const DIAL = `${HEAD}${LIGHT}
in vec3 vP; in vec2 vL;
uniform vec3 uC, uR, uU, uN;
uniform float uTurn;      // radians, clockwise
uniform float uHot;       // the hole under the finger, -1 none
uniform sampler2D uFace;
out vec4 o;
const float STEP = .46542, FIRST = 1.0472;
/** distance outside the metal of the wheel (negative on it), and which way is out */
vec3 wheel(vec2 q) {
  float r = length(q), d = r - 38.; vec2 n = q / max(r, 1e-3);
  float c = cos(uTurn), s = sin(uTurn); vec2 w = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  float a = atan(w.y, w.x), k = clamp(floor((mod(a - FIRST + STEP * .5, 6.28318)) / STEP), 0., 9.), t = FIRST + k * STEP;
  vec2 h = vec2(cos(t), sin(t)) * 27.6, e = w - h; float l = length(e), dh = 5.75 - l;
  if (dh > d) { d = dh; vec2 m = -e / max(l, 1e-3); n = vec2(c * m.x + s * m.y, -s * m.x + c * m.y); }
  return vec3(d, n);
}
vec3 out3(vec2 v, float z) { return uR * v.x + uU * v.y + uN * z; }
void main() {
  vec3 v = normalize(uEye - vP); vec2 tilt = vec2(dot(v, uR), dot(v, uU)) / max(dot(v, uN), .1);
  float r = length(vL), aa = fwidth(vL.x) * .7;
  if (r > 43.6) discard;
  vec3 Ll = vec3(dot(T, uR), dot(T, uU), dot(T, uN)), Sl = vec3(dot(S, uR), dot(S, uU), dot(S, uN));
  // the plate, enamelled, with the figures fired into it
  vec2 q = vL - tilt * 4.6; vec3 f = texture(uFace, q / 88. * vec2(1., -1.) + .5).rgb;
  float g = texture(uNoise, q / 30.).b, st = smoothstep(-.4, 1.6, wheel(q + Ll.xy / Ll.z * 4.6).x), ss = smoothstep(-.35, .35, wheel(q + Sl.xy / max(Sl.z, .2) * 4.6).x);
  float open = smoothstep(-3.5, 3., wheel(q).x); f = mix(f, vec3(.17), smoothstep(38.7, 39.2, length(q)));
  vec3 P = uC + out3(q, 0.);
  vec3 w = wheel(vL); float on = smoothstep(aa, -aa, w.x);
  vec3 c = on > .99 ? vec3(0.) : lit(P, normalize(out3((vec2(g, texture(uNoise, q / 30. + .4).b) - .5) * .02, 1.)), f * f * .93, .16, 0., mix(.62, 1., open), vec2(mix(.25, 1., st), ss));
  // the wheel, turned metal, rounded at every edge
  if (on > 0.) {
    float bev = clamp(1. + w.x / 1.1, 0., 1.), turn = texture(uNoise, vec2(r / 7., .3)).b, wear = texture(uNoise, vL / 60.).g;
    vec2 rad = vL / max(r, 1e-3); vec3 n = normalize(out3(w.yz * bev * bev * 1.1 + rad * (turn - .5) * .10, 1.));
    float rub = smoothstep(9., 3., abs(r - 27.6)) * smoothstep(.35, .7, texture(uNoise, vL / 38. + .3).g), nick = smoothstep(.74, .84, texture(uNoise, vec2(dot(vL, vec2(.8, .6)) / 260., dot(vL, vec2(-.6, .8)) / 6.)).b);
    vec3 col = mix(vec3(.50, .47, .42), vec3(.70, .665, .61), wear); float rough = .27 + .12 * turn + .14 * rub + .12 * nick;
    float cap = smoothstep(aa, -aa, r - 13.2), rim = smoothstep(1.1, 0., abs(r - 14.2));
    n = normalize(n + out3(rad * rim * sign(r - 14.2) * .7, 0.));
    vec3 card = texture(uFace, vL / 88. * vec2(1., -1.) + .5).rgb, m = cap > .5 ? lit(vP, uN, card * card * .9, .4, 0., 1., vec2(1.)) : lit(vP, n, col, rough, 1., .9, vec2(1.));
    c = mix(c, m, on);
  }
  // the stop
  vec2 sd = vec2(cos(-.42), sin(-.42)), sp = vL - sd * 34.; float al = clamp(dot(sp, sd), -9., 9.), dd = length(sp - sd * al) - 2.1;
  float sh = smoothstep(2.4, -1., length(sp + Ll.xy * 2.4 - sd * clamp(dot(sp + Ll.xy * 2.4, sd), -9., 9.)) - 2.1);
  c *= 1. - .45 * sh;
  if (dd < aa) { vec2 nn = (sp - sd * al) / 2.1; vec3 n = normalize(out3(nn, sqrt(max(.02, 1. - dot(nn, nn))))); c = mix(c, lit(vP, n, vec3(.72, .69, .64), .2, 1., 1., vec2(1.)), smoothstep(aa, -aa, dd)); }
  o = out_(c);
}`;

/** the plate under the wheel: ten figures on white enamel, and the card in the middle */
function enamel(gl: WebGL2RenderingContext) {
  const n = 512, c = document.createElement("canvas"), x = c.getContext("2d")!, k = n / 88;
  c.width = c.height = n;
  x.fillStyle = "#e6dfcd"; x.fillRect(0, 0, n, n);
  x.translate(n / 2, n / 2); x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#1a1613";
  x.font = `600 ${7.6 * k}px "Hanken Grotesk Variable", "Hanken Grotesk", Arial, sans-serif`;
  for (let i = 0; i < 10; i++) { const a = 1.0472 + i * 0.46542; x.fillText(String((i + 1) % 10), Math.cos(a) * 27.6 * k, -Math.sin(a) * 27.6 * k + 0.4 * k); }
  // the finger has worn the enamel round each figure a little grey
  for (let i = 0; i < 10; i++) { const a = 1.0472 + i * 0.46542, X = Math.cos(a) * 27.6 * k, Y = -Math.sin(a) * 27.6 * k, g = x.createRadialGradient(X, Y, 1.2 * k, X, Y, 6 * k); g.addColorStop(0, "rgb(120 104 82 / 0.20)"); g.addColorStop(1, "rgb(120 104 82 / 0)"); x.fillStyle = g; x.fillRect(X - 6 * k, Y - 6 * k, 12 * k, 12 * k); }
  x.fillStyle = "#e0d4b6"; x.beginPath(); x.arc(0, 0, 13.4 * k, 0, 7); x.fill();
  x.strokeStyle = "#8c2f1f"; x.lineWidth = 0.5 * k; x.beginPath(); x.arc(0, 0, 11.4 * k, 0, 7); x.stroke();
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
  return t;
}
const away = ([x, y, z]: V3): V3 => [x * cos(TURN) + z * sin(TURN), y, z * cos(TURN) - x * sin(TURN)];

export class Telephone {
  private constructor(private V: View, private shell: Prog, private dial: Prog, private skins: Buf[], private disc: Buf, private face: WebGLTexture) {}
  static async make(V: View) {
    const { gl } = V, list: [string, number][] = [["p", 3], ["n", 3], ["uv", 2], ["m", 2]];
    await ahead(gl, [[SHELL_V, SHELL, ["p", "n", "uv", "m"]], [DIAL_V, DIAL, ["p"]]]);
    const parts = [await skin(set, [-82, FOOT - 3, -106], [82, 80, 42], 3, 0, V), await skin(hand, [-90, 26, -80], [90, 84, -8], 2.1, 1, V)];
    const shell = program(gl, SHELL_V, SHELL, ["p", "n", "uv", "m"]), dial = program(gl, DIAL_V, DIAL, ["p"]);
    const skins = parts.map((m) => V.shape(shell, { v: new Float32Array(m.v), i: new Uint32Array(m.i) }, list, []));
    return new Telephone(V, shell, dial, skins, V.shape(dial, { v: new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), i: new Uint16Array([0, 1, 2, 0, 2, 3]) }, [["p", 2]], []), enamel(gl));
  }
  /** the cord from the mouth-piece down to the back of the foot */
  cord(at: V3): Cord {
    const p = (q: V3): V3 => { const r = away(q); return [at[0] + r[0], at[1] + r[1], at[2] + r[2]]; }, O: V3 = [0, 0, 0];
    return { seat: O, end: O, dir: O, slack: 0, pull: O, colour: [0.105, 0.05, 0.026], mark: 2, shell: O, r: 2.7, bare: true, raw: [p([-66, 50, -56]), p([-96, 6, -70]), p([-112, FOOT + 2, -40]), p([-58, FOOT + 9, -44]), 235, 0.2] };
  }
  draw(at: V3, turn: number) {
    const { V, face } = this, { gl } = V, D = V.P.dial;
    V.set(this.shell);
    gl.uniform3fv(this.shell.u.uMove, at);
    for (const b of this.skins) gl.bindVertexArray(b.vao), gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_INT, 0);
    V.set(this.dial);
    const u = this.dial.u;
    gl.activeTexture(gl.TEXTURE0 + 14); gl.bindTexture(gl.TEXTURE_2D, face); gl.uniform1i(u.uFace, 14);
    gl.uniform3f(u.uC, at[0] + D.c[0], at[1] + D.c[1], at[2] + D.c[2]); gl.uniform3fv(u.uR, D.r); gl.uniform3fv(u.uU, D.u); gl.uniform3fv(u.uN, D.n); gl.uniform1f(u.uTurn, turn);
    gl.bindVertexArray(this.disc.vao);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);
  }
}
