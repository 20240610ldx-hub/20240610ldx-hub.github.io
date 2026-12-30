/**
 * Going through the glass: it opens over the whole screen, and the characters the valley was made of leave their
 * places and are set again as the character landscape, where that stands on its own page. The hour it is there
 * spreads from the same point, with an edge. Then the page itself is opened.
 */
import drawn from "../../assets/ascii/shanhai.gz?url";
import { inflate, program } from "../gl";
import { CHARS, shanhai, unpack } from "../ascii/shanhai.js";
import { skyAt } from "../ascii/sky";
import { glowOf, PAPER, rgb } from "../ascii/tones";
import type { reader } from "./cells";
import type { Stage } from "./stage";

const SIDE = 16, CELL = 64, EM = 46;
const VERT = `#version 300 es
in vec2 aQuad;
in vec4 aFrom, aTo;   // where it is, how large, how dark
in vec4 aSign;        // which character before and after, a throw, whether it is there from the start
uniform vec2 uSize, uEye;
uniform float uZoom, uOpen, uT, uReach;
out vec2 vUv;
out float vA;
void main() {
  vec2 a = uEye + (aFrom.xy - uEye) * uZoom;
  float late = distance(aFrom.xy, uEye) / uReach * .34 + aSign.z * .22;
  float t = clamp((uT - late) / .44, 0., 1.), e = t * t * t * (t * (t * 6. - 15.) + 10.), air = sin(3.14159 * e);
  vec2 go = aTo.xy - aFrom.xy, side = normalize(vec2(-go.y, go.x) + 1e-3);
  vec2 p = mix(a, aTo.xy, e) + side * air * (aSign.z - .5) * min(190., length(go) * .5) - vec2(0., air * 46. * fract(aSign.z * 7.));
  float size = mix(aFrom.z * uZoom, aTo.z, e) * (1. + air * .3), turn = air * (aSign.z - .5) * 5.;
  vec2 q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * (aQuad * size * ${(CELL / EM).toFixed(4)});
  vec2 at = p + q;
  gl_Position = vec4(at / uSize * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
  float n = e < .5 ? aSign.x : aSign.y;
  vUv = (vec2(mod(n, ${SIDE}.), floor(n / ${SIDE}.)) + aQuad + .5) / ${SIDE}.;
  float inside = step(distance(a, uEye), uOpen);
  vA = mix(aFrom.w * aSign.w * inside, aTo.w, e);
}`;
const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
in float vA;
uniform sampler2D uAtlas;
uniform vec2 uEye;
uniform float uTurn, uHigh, uDpr;
uniform vec3 uInk, uThen;
out vec4 o;
void main() {
  float a = texture(uAtlas, vUv).r * vA, d = distance(vec2(gl_FragCoord.x, uHigh - gl_FragCoord.y) / uDpr, uEye);
  o = vec4(mix(uThen, uInk, clamp((d - uTurn) * uDpr + .5, 0., 1.)) * a, a);
}`;
const PLATE = `#version 300 es
in vec2 aQuad;
void main() { gl_Position = vec4(aQuad * 2., 0., 1.); }`;
const DISC = `#version 300 es
precision highp float;
uniform vec2 uEye;
uniform float uOpen, uTurn, uHigh, uDpr;
uniform vec3 uPaper, uThen, uRim;
out vec4 o;
void main() {
  float d = distance(vec2(gl_FragCoord.x, uHigh - gl_FragCoord.y) / uDpr, uEye), a = clamp((uOpen - d) * uDpr + .5, 0., 1.);
  vec3 c = mix(uThen, uPaper, clamp((d - uTurn) * uDpr + .5, 0., 1.));
  c = mix(c, uRim, step(1., uTurn) * clamp((2. - abs(d - uTurn)) * uDpr, 0., 1.));
  o = vec4(c * a, a);
}`;

/** where the picture will stand on its page: the grid of .hang in views/AsciiView.astro, worked out beforehand */
export function stands() {
  const css = getComputedStyle(document.documentElement), len = (n: string) => parseFloat(css.getPropertyValue(n));
  const vw = document.documentElement.clientWidth, vh = innerHeight, head = len("--header-h"), margin = len("--grid-margin"), page = Math.min(vw, len("--grid-max"));
  const inner = page - 2 * margin, left = (vw - page) / 2 + margin, tall = Math.max(520, Math.min(1212, vh - head)), gap = Math.max(28, Math.min(64, vw * 0.03));
  if (vw < 1000) return { x: 0, y: parseFloat(css.scrollPaddingTop) || head, w: vw }; // where #picture is scrolled to
  if (vw < 1180) {
    const w = Math.min((tall * 960) / 1212, inner - 270 - gap);
    return { x: left + inner - w, y: head, w };
  }
  const w = Math.min((tall * 960) / 1212, inner - 490 - 2 * gap), free = inner - 490 - 2 * gap - w, a = Math.min(90, Math.max(free / 2, free - 160)), b = Math.min(160, free - a);
  return { x: left + 250 + a + gap + (free - a - b) / 2, y: head, w };
}

/** all that can be done before the click: the strokes fetched, the picture drawn, the characters cut */
async function lay(family: string) {
  const strokes = (await inflate(drawn).then(unpack)) as { n: number; x: number[]; y: number[]; char: number[]; depth: number[]; face: number[]; part: number[] };
  const canvas = document.createElement("canvas"), pict = document.createElement("canvas"), dpr = Math.min(2, devicePixelRatio || 1);
  const art = shanhai(pict, { family, strokes, scene: () => skyAt(Date.now()), size: Math.min(2, (stands().w / 960) * dpr) } as never) as any;
  await art.ready;
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true })!, plate = program(gl, PLATE, DISC, ["aQuad"]), type = program(gl, VERT, FRAG, ["aQuad", "aFrom", "aTo", "aSign"]);
  const sheet = document.createElement("canvas"), g = sheet.getContext("2d")!, signs = new Map<string, number>();
  sheet.width = sheet.height = SIDE * CELL;
  g.fillStyle = "#fff";
  g.font = `600 ${EM}px ${family}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  let cut = 0;
  const no = (c: string) => {
    const had = signs.get(c);
    if (had !== undefined) return had;
    const i = signs.size, x = ((i % SIDE) + 0.5) * CELL, y = (Math.floor(i / SIDE) + 0.5) * CELL;
    signs.set(c, i);
    if (c[0] === "█") {
      g.fillRect(x - EM / 2, y - EM / 2, EM, EM);
      // a sign that is taken out of its block again
      if (c[1]) {
        g.globalCompositeOperation = "destination-out";
        g.fillText(c[1], x, y);
        g.globalCompositeOperation = "source-over";
      }
    } else g.fillText(c, x, y);
    return i;
  };
  /** the sheet of characters goes to the card again only if one was added */
  const send = () => {
    if (cut === signs.size) return;
    cut = signs.size;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  for (const c of CHARS) no(c);
  for (let i = 33; i < 127; i++) no(String.fromCharCode(i));
  no("█");
  send();
  return { strokes, canvas, pict, art, dpr, gl, plate, type, no, send };
}
let laid: ReturnType<typeof lay> | undefined;
/** as soon as the glass is in the hand */
export const ready = (family: string) => (laid ??= lay(family));

export async function enter(st: Stage, family: string, read: ReturnType<typeof reader>, eye: [number, number], r: number, zoom: number, href: string) {
  const { strokes, canvas, pict, art, dpr, gl, plate, type, no, send } = await ready(family);
  const root = document.createElement("div"), glow = document.createElement("i"), header = document.querySelector<HTMLElement>("[data-site-header]"), was = header?.dataset.theme;
  root.className = "through";
  root.style.cssText = "position:fixed;inset:0;z-index:49;overflow:clip";
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const vw = document.documentElement.clientWidth, vh = innerHeight, to = stands(), k = to.w / 960;
  pict.style.cssText = `position:absolute;left:${to.x}px;top:${to.y}px;width:${to.w}px;height:${k * 1212}px;opacity:0;transition:opacity 420ms ease-in-out`;
  glow.style.cssText = `position:absolute;inset-inline:0;top:${to.y}px;height:${k * 1212}px;opacity:0;transition:opacity 420ms ease-in-out`;
  root.append(canvas, glow, pict);
  // coming back with the browser's own button finds the valley as it was
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    root.remove();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    laid = undefined;
    if (header && was) header.dataset.theme = was;
  }, { once: true });
  const tones = art.tones(), s = st.sheet(), own = s.colours(Math.max(0, Math.min(s.C - 1, Math.floor(eye[0] / s.cell))), Math.max(0, Math.min(s.R - 1, Math.floor(eye[1] / s.cell))));

  // ---- the characters, before and after
  const before: number[][] = [], after: number[][] = [];
  for (let y = 0; y < s.R; y++)
    for (let x = 0; x < s.C; x++) {
      const c = read(s, x, y);
      if (c) before.push([(x + 0.5) * s.cell, (y + 0.5) * s.cell, c.c === "█" ? s.cell : s.cell * 1.3, c.a, no(c.c + (c.cut ?? ""))]);
    }
  const FACE = [8, 8, 9, 5, 4];
  for (let i = 0; i < strokes.n; i++) {
    if (strokes.part[i] & 128) continue;
    const c = CHARS[strokes.char[i]], solid = c === "█" || c === "▪", f = solid ? (c === "█" ? 5.5 : 3.5) : FACE[strokes.face[i]];
    const y = to.y + (strokes.y[i] + (solid ? f / 2 : f * 0.56)) * k;
    if (y > vh + 20) continue;
    after.push([to.x + (strokes.x[i] + (solid ? f / 2 : f * 0.3)) * k, y, f * k, Math.pow(strokes.depth[i] / 255, 0.9) * (tones.night && strokes.y[i] > 840 ? 1 - 0.72 * Math.min(1, (strokes.y[i] - 840) / 220) : 1), no(solid ? "█" : c)]);
  }
  // each goes to a place about as high as its own, and keeps its order from left to right
  const bands = (list: number[][]) => {
    list.sort((a, b) => a[1] - b[1]);
    const per = list.length / 26;
    return Array.from({ length: 26 }, (_, i) => list.slice(Math.floor(i * per), Math.floor((i + 1) * per)).sort((a, b) => a[0] - b[0])).flat();
  };
  const A = bands(before), Z = bands(after), n = Math.max(A.length, Z.length), data = new Float32Array(n * 12), used = new Set<number>();
  for (let i = 0; i < n; i++) {
    const p = Math.floor((i * A.length) / n), q = Math.floor((i * Z.length) / n), a = A[p], z = Z[q], extra = i > 0 && Math.floor(((i - 1) * Z.length) / n) === q;
    data.set([a[0], a[1], a[2], a[3], z[0], z[1], z[2], extra ? 0 : z[3], a[4], z[4], Math.random(), used.has(p) ? 0 : 1], i * 12);
    used.add(p);
  }

  // ---- printing them
  [canvas.width, canvas.height] = [Math.round(vw * dpr), Math.round(vh * dpr)];
  send();
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  // the plate's corners are the same four, twice as far out
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  [1, 2, 3].forEach((l, i) => {
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, i * 16);
    gl.vertexAttribDivisor(l, 1);
  });
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.viewport(0, 0, canvas.width, canvas.height);

  const reach = Math.hypot(Math.max(eye[0], vw - eye[0]), Math.max(eye[1], vh - eye[1])), smooth = (a: number, b: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const from = (i: number) => [own[i * 3], own[i * 3 + 1], own[i * 3 + 2]] as const, then = (c: number[]) => [c[0] / 255, c[1] / 255, c[2] / 255] as const;
  const [paper, ink, paper2, ink2] = [from(0), from(9), then(tones.paper), then(tones.ink)];
  const OPEN = 900, FLY = 2200;
  if (glowOf(tones) !== "none") glow.style.backgroundImage = glowOf(tones);
  try {
    sessionStorage.setItem(PAPER, JSON.stringify({ at: Date.now(), paper: rgb(tones.paper), ink: rgb(tones.ink), night: tones.night }));
  } catch {
    /* the page works its own out */
  }
  await new Promise<void>((done) => {
    // whoever is in a hurry clicks again
    root.addEventListener("click", () => done());
    let t0 = 0;
    const tick = (now: number) => {
      t0 ||= now;
      if (!root.isConnected) document.body.append(root);
      const t = now - t0, o = smooth(0, OPEN, t), f = Math.max(0, (t - OPEN * 0.8) / FLY), open = r + (reach + 20 - r) * o * o, turn = (reach + 20) * smooth(0.06, 0.66, f) ** 1.4;
      if (header && turn > eye[1] - 32) header.dataset.theme = tones.night ? "slate" : "ivory";
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(plate.p);
      gl.uniform2f(plate.u.uEye, ...eye);
      gl.uniform1f(plate.u.uOpen, open);
      gl.uniform1f(plate.u.uHigh, canvas.height);
      gl.uniform1f(plate.u.uDpr, dpr);
      gl.uniform1f(plate.u.uTurn, turn);
      gl.uniform3f(plate.u.uPaper, ...paper);
      gl.uniform3f(plate.u.uThen, ...paper2);
      gl.uniform3f(plate.u.uRim, ...ink2);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.useProgram(type.p);
      gl.uniform1i(type.u.uAtlas, 0);
      gl.uniform2f(type.u.uSize, vw, vh);
      gl.uniform2f(type.u.uEye, ...eye);
      gl.uniform1f(type.u.uZoom, zoom + (1 - zoom) * smooth(0, OPEN * 1.1, t));
      gl.uniform1f(type.u.uOpen, open);
      gl.uniform1f(type.u.uReach, reach);
      gl.uniform1f(type.u.uT, f);
      gl.uniform1f(type.u.uTurn, turn);
      gl.uniform1f(type.u.uHigh, canvas.height);
      gl.uniform1f(type.u.uDpr, dpr);
      gl.uniform3f(type.u.uInk, ...ink);
      gl.uniform3f(type.u.uThen, ...ink2);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      if (f >= 1 && !pict.dataset.on) {
        pict.dataset.on = "";
        pict.style.opacity = glow.style.opacity = "1";
        art.run(true);
        setTimeout(done, 460);
      }
      if (f < 1.3) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  location.href = vw < 1000 ? `${href}#picture` : href;
}
