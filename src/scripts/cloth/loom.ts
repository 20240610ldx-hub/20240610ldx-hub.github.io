/**
 * The loom: 142 warp threads hanging from a rod, woven through with 72 years of weft. Kesi, the
 * Chinese silk tapestry, keeps its warp whole and cuts the weft wherever the colour changes; so here
 * a thread is a country, whole from top to bottom, and its colour changes with every year.
 *
 * Each thread is drawn in seven lengths, one to a decade, so that the cloth can be re-threaded in
 * another order, or cut into seven strips and each laid in an order of its own. JS keeps where every
 * length lies; the shaders give it weave, folds and light. Below the last row the warp hangs bare.
 */
import { ahead, program, attributes, type Prog } from "../gl";
import { DECADES, FROM, N, ROWS, decade, growth, logInc, nameOf, order, said, third, thread } from "../../data/forms/cloth";
import { DYES, dyes } from "./dye";
import type { PickerElement } from "./picker";
import type { Lang } from "../../i18n/ui";

const LEN = N * DECADES;
/** rows to a length: ten, and the last one runs on to 2022 */
const rowsOf = (d: number) => (d === DECADES - 1 ? ROWS - d * 10 : 10);
const CUTS = 12;

const VS = `#version 300 es
precision highp float;
in vec2 aAt;                       // across 0..1, along 0..1
in vec2 aId;                       // thread, decade
in vec4 aNow;                      // x, width, lift, dim   (CSS px)
uniform vec2 uSize; uniform vec4 uCloth;  // top, row height, gap between strips, shift up
uniform float uT, uWind, uShadow; uniform vec3 uHand;
out vec2 vCell; out float vS, vDim, vLift, vDecade; flat out float vThread; out vec3 vN; out vec2 vPx;
float len(float d){ return d > 5.5 ? 12. : 10.; }
float wave(vec2 p){
  float k = smoothstep(0., 520., p.y - uCloth.x + uCloth.w) ;
  float w = sin(p.x*.0068 + uT*.42 + p.y*.0031)*9. + sin(p.x*.0151 - uT*.31 + p.y*.0082)*4.2 + sin(p.x*.0032 - uT*.2 - p.y*.006)*7.;
  vec2 h = (p - uHand.xy)/vec2(74., 60.);
  return w*uWind*(.35 + .65*k) - uHand.z*20.*exp(-dot(h,h));
}
void main(){
  float d = aId.y, row = d*10. + aAt.y*len(d);
  vec2 p = vec2(aNow.x + aAt.x*aNow.y, uCloth.x + row*uCloth.y + d*uCloth.z - uCloth.w);
  float z = wave(p) + aNow.z*26.;
  float e = 5.;
  float zx = wave(p + vec2(e,0.)) - wave(p - vec2(e,0.)), zy = wave(p + vec2(0.,e)) - wave(p - vec2(0.,e));
  vN = normalize(vec3(-zx/(2.*e), zy/(2.*e), 1.));
  vec2 c = vec2(uSize.x*.5, uSize.y*.36);
  vec2 q = c + (p - c)*(1. + z/1500.);
  if (uShadow > .5) q += vec2(5., 9.)*aNow.z;
  vCell = vec2(row, aAt.y); vS = aAt.x; vDim = aNow.w; vLift = aNow.z; vThread = aId.x; vDecade = d; vPx = vec2(aNow.y, uCloth.y);
  gl_Position = vec4(q.x/uSize.x*2. - 1., 1. - q.y/uSize.y*2., -clamp(aNow.z, 0., 2.)*(uShadow > .5 ? .12 : .3), 1.);
}`;
const FS = `#version 300 es
precision highp float;
in vec2 vCell; in float vS, vDim, vLift, vDecade; flat in float vThread; in vec3 vN; in vec2 vPx;
uniform highp sampler2D uG;        // r: growth, g: fell over the decade, b: third
uniform vec3 uDye[11]; uniform float uWoven, uDpr, uShadow, uRod; uniform vec3 uShow; // colours by year, by fall, by score
out vec4 o;
float h1(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453); }
vec3 ramp(float g){
  float a = min(abs(g), 12.); bool up = g >= 0.;
  vec3 c1 = up ? uDye[1] : uDye[4], c2 = up ? uDye[2] : uDye[5], c3 = up ? uDye[3] : uDye[6];
  return a < 2.5 ? mix(uDye[0], c1, a/2.5) : a < 6. ? mix(c1, c2, (a-2.5)/3.5) : mix(c2, c3, (a-6.)/6.);
}
void main(){
  if (gl_FragCoord.y > uRod) discard;   // what is finished has been wound on to the beam
  float row = min(floor(vCell.x), 71.);
  // the weft goes in from the top, one pass to the right and the next to the left
  float at = floor(uWoven), f = uWoven - at, pos = (vThread + vS)/142.;
  if (row > at || (row == at && (mod(at, 2.) < .5 ? pos > f : pos < 1. - f))) discard;
  if (uShadow > .5) { if (vLift < .02) discard; o = vec4(uDye[10], 1.)*(.26*min(vLift*1.6, 1.)); return; }
  vec4 t = texelFetch(uG, ivec2(int(vThread), int(row)), 0);
  vec3 c = ramp(t.r)*uShow.x;
  c += (t.g > .5 && row < 70. ? uDye[5] : uDye[0])*uShow.y;
  c += (t.b < .5 ? uDye[0] : t.b < 1.5 ? uDye[7] : t.b < 2.5 ? uDye[8] : mix(uDye[0], uDye[10], .12))*uShow.z;
  c = mix(c, uDye[0], vDim);
  // packed weft over a round thread: ribs along the warp, fine passes across it
  float wide = vPx.x*uDpr, pick = vPx.y*uDpr/3.;
  float rib = smoothstep(2.4, 6., wide), fine = smoothstep(1.5, 2.6, pick);
  float s = vS*2. - 1.;
  float passes = vCell.x*3.;
  float yarn = h1(vec2(floor(passes), vThread*.37));
  float lie = fract(passes + .12*sin(vThread*2.4)) - .5;
  c *= 1. + (yarn - .5)*.11*fine + (h1(vec2(vThread, 7.)) - .5)*.05;
  vec3 n = normalize(vN*vec3(1.6, 1.6, 1.) + vec3(s*.42*rib, -lie*.8*fine, 0.));
  vec3 L = normalize(vec3(-.45, .62, .82));
  float dif = dot(n, L)/L.z;
  float sheen = pow(max(dot(n, normalize(L + vec3(0., 0., 1.))), 0.), 26.);
  c *= .63 + .37*dif;
  c += (sheen - .55)*.085;
  c *= 1. - rib*.34*smoothstep(.7, 1., abs(s));
  if (row == at) c *= .82;
  o = vec4(clamp(c, 0., 1.), 1.);
}`;
/** the bare warp behind and below the cloth */
const WVS = `#version 300 es
precision highp float;
in vec2 aAt; in vec3 aLine;        // x, width, phase
uniform vec2 uSize; uniform vec4 uCloth; uniform float uT, uWind, uEnd, uDpr; uniform vec3 uHand;
out float vY, vK;
void main(){
  float y = mix(uCloth.x - 14., uEnd + aLine.z*16., aAt.y);
  float below = max(0., y - (uCloth.x + 72.*uCloth.y + 6.*uCloth.z - uCloth.w));
  float sway = (sin(uT*.8 + aLine.x*.013 + y*.011) + .5*sin(uT*1.27 + aLine.x*.031 - y*.017))*min(below*.045, 13.)*uWind;
  vec2 h = (vec2(aLine.x, y) - uHand.xy)/vec2(60., 90.);
  sway += uHand.z*exp(-dot(h,h))*min(below*.12, 22.)*(aLine.x < uHand.x ? -1. : 1.);
  float x = aLine.x + sway + (aAt.x - .5)*max(aLine.y, 1./uDpr);
  vY = y; vK = aLine.z;
  gl_Position = vec4(x/uSize.x*2. - 1., 1. - y/uSize.y*2., .6, 1.);
}`;
const WFS = `#version 300 es
precision highp float;
in float vY, vK; uniform vec3 uDye[11]; uniform float uEnd; out vec4 o;
void main(){
  float a = (.55 + .45*fract(vK*7.3))*(1. - smoothstep(uEnd - 40., uEnd + 16., vY)*.75);
  o = vec4(uDye[9]*a, a);
}`;

type Show = "years" | "falls" | "score";
export interface Pose {
  /** what the threads are laid by: one order for the whole length, or one to a decade */
  by: "income" | { decade: number } | "score";
  show: Show;
  /** threads pulled forward, by code */
  pull?: string[];
  /** the bare warp fills the stage */
  bare?: boolean;
  /** how far the other threads fade behind the pulled ones */
  fade?: number;
  /** the note that goes with the way it is laid, and the frame round one decade */
  note?: string;
}

export async function initLoom(root: HTMLElement) {
  const lang = root.dataset.lang as Lang, zh = lang === "zh";
  const stage = root.querySelector<HTMLElement>("[data-stage]")!;
  const canvas = stage.querySelector<HTMLCanvasElement>("canvas")!;
  const steps = Array.from(root.querySelectorAll<HTMLElement>("[data-pose]"));
  const poses = steps.map((s) => JSON.parse(s.dataset.pose!) as Pose);
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  /** without WebGL the picture meant for a page without scripts takes its place */
  const plain = () => {
    root.removeAttribute("data-live");
    const n = stage.querySelector("noscript");
    if (n) n.outerHTML = n.textContent ?? "";
  };
  if (!gl) return plain();
  await ahead(gl, [[VS, FS, ["aAt", "aId", "aNow"]], [WVS, WFS, ["aAt", "aLine"]]]);
  let P: Prog, Q: Prog;
  try {
    P = program(gl, VS, FS, ["aAt", "aId", "aNow"]);
    Q = program(gl, WVS, WFS, ["aAt", "aLine"]);
  } catch (e) {
    console.warn(e);
    return plain();
  }
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // ---- the numbers, one texel to a thread and year
  const tex = new Float32Array(N * ROWS * 4);
  for (let k = 0; k < N; k++)
    for (let r = 0; r < ROWS; r++) {
      const d = Math.min(DECADES - 1, Math.floor(r / 10));
      tex.set([growth(k, r), decade(k, d) < 0 ? 1 : 0, third(k, d), 1], (r * N + k) * 4);
    }
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, ROWS, 0, gl.RGBA, gl.FLOAT, tex);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);

  // ---- shapes
  const strip = new Float32Array(Array.from({ length: CUTS + 1 }, (_, i) => [0, i / CUTS, 1, i / CUTS]).flat());
  const ids = new Float32Array(Array.from({ length: LEN }, (_, i) => [i % N, Math.floor(i / N)]).flat());
  const now = new Float32Array(LEN * 4), was = new Float32Array(LEN * 4), next = new Float32Array(LEN * 4);
  const lines = new Float32Array(N * 3);
  const buf = (data: Float32Array, use: number) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, use);
    return b;
  };
  const cloth = gl.createVertexArray()!;
  gl.bindVertexArray(cloth);
  const shape = buf(strip, gl.STATIC_DRAW);
  attributes(gl, P, [["aAt", 2]]);
  buf(ids, gl.STATIC_DRAW);
  attributes(gl, P, [["aId", 2]], 1);
  const nowBuf = buf(now, gl.DYNAMIC_DRAW);
  attributes(gl, P, [["aNow", 4]], 1);
  const warp = gl.createVertexArray()!;
  gl.bindVertexArray(warp);
  gl.bindBuffer(gl.ARRAY_BUFFER, shape);
  attributes(gl, Q, [["aAt", 2]]);
  const lineBuf = buf(lines, gl.DYNAMIC_DRAW);
  attributes(gl, Q, [["aLine", 3]], 1);

  // ---- the stage
  let W = 0, H = 0, dpr = 1;
  /** left edge, width, top of the cloth, height of a row */
  let X = 0, B = 0, Y = 0, R = 0;
  const g = { gap: 0, shift: 0, end: 0, years: 1, falls: 0, score: 0 };
  let a = { ...g }, b = { ...g };
  let pose = 0, moving = 1, t0 = 0, woven = still.matches ? ROWS + 1 : 0, weaving = 0;
  let marked: number[] = [];
  const income = order((k) => logInc(k, FROM));
  const byDecade = Array.from({ length: DECADES }, (_, d) => order((k) => decade(k, d)));
  const byScore = Array.from({ length: DECADES }, (_, d) => order((k) => third(k, d) * 1000 + income.indexOf(k)));

  /** where every length lies in a pose */
  function lay(p: Pose, into: Float32Array) {
    const pulled = new Set([...(p.pull ?? []).map(thread), ...(p.by !== "score" ? marked : [])]);
    const fat = Math.max(2.2, Math.min(5, 26 / (B / N)));
    for (let d = 0; d < DECADES; d++) {
      const o = p.by === "income" ? income : p.by === "score" ? byScore[d] : byDecade[p.by.decade];
      const isWide = (k: number) => pulled.has(k) && p.by !== "score";
      const unit = B / (N + (fat - 1) * o.filter(isWide).length + (p.by === "score" ? 6 : 0));
      let x = X, last = -1;
      for (const k of o) {
        const w = isWide(k) ? unit * fat : unit;
        const q3 = third(k, d);
        if (p.by === "score") {
          if (last >= 0 && q3 !== last) x += unit * 2;
          last = q3;
        }
        const i = (d * N + k) * 4;
        into[i] = x;
        into[i + 1] = w;
        into[i + 2] = isWide(k) ? 1 : 0;
        const other = pulled.size && !isWide(k) ? (p.pull?.length ? (p.fade ?? 0.78) : 0.45) : 0;
        into[i + 3] = p.by === "score" && q3 === 3 ? 0.9 : other;
        x += w;
      }
    }
  }
  const goal = (p: Pose): typeof g => ({
    gap: p.by === "score" ? Math.max(5, R * 0.9) : 0,
    shift: p.bare ? ROWS * R * 0.8 : 0,
    end: Y + ROWS * R + 6 * Math.max(5, R * 0.9) + Math.min(60, H * 0.08),
    years: p.show === "years" ? 1 : 0,
    falls: p.show === "falls" ? 1 : 0,
    score: p.show === "score" ? 1 : 0,
  });

  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width;
    H = r.height;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const box = stage.querySelector<HTMLElement>("[data-cloth]")!.getBoundingClientRect();
    X = box.left - r.left;
    B = box.width;
    Y = box.top - r.top;
    // six gaps are kept free for when the cloth is cut into strips
    R = Math.min((box.height * 0.93) / ROWS, 11);
    for (const [k, v] of [["--row", R], ["--x", X], ["--y", Y], ["--w", B]] as const) stage.style.setProperty(k, `${v}px`);
    lay(poses[pose], next);
    was.set(next);
    now.set(next);
    b = goal(poses[pose]);
    a = { ...b };
    Object.assign(g, b);
    moving = 1;
    for (let k = 0; k < N; k++) lines.set([0, Math.max(0.9, Math.min(1.5, (B / N) * 0.16)), (k * 0.61803) % 1], k * 3);
    upload();
    signs();
  }
  function upload() {
    gl!.bindBuffer(gl!.ARRAY_BUFFER, nowBuf);
    gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, now);
    // the bare warp comes out from under each thread's last length
    for (let k = 0; k < N; k++) {
      const i = ((DECADES - 1) * N + k) * 4;
      lines[k * 3] = now[i] + now[i + 1] / 2;
    }
    gl!.bindBuffer(gl!.ARRAY_BUFFER, lineBuf);
    gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, lines);
  }
  const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);
  const TURN = 1500, SPREAD = 0.45;
  function move(at: number) {
    // threads leave one after another, from the left; those that go far rise over the rest
    for (let i = 0; i < LEN; i++) {
      const o = i * 4, wait = ((i % N) / N) * SPREAD;
      const t = ease(Math.min(1, Math.max(0, (at - wait) / (1 - SPREAD))));
      const far = Math.min(1, Math.abs(next[o] - was[o]) / (B * 0.3));
      for (let c = 0; c < 4; c++) now[o + c] = was[o + c] + (next[o + c] - was[o + c]) * t;
      now[o + 2] += Math.sin(Math.PI * t) * far * 0.9;
    }
    const e = ease(at);
    for (const k of Object.keys(g) as (keyof typeof g)[]) g[k] = a[k] + (b[k] - a[k]) * e;
    upload();
  }
  function take(i: number, force = false) {
    if (i === pose && !force) return;
    pose = i;
    was.set(now);
    a = { ...g };
    lay(poses[i], next);
    b = goal(poses[i]);
    moving = 0;
    t0 = performance.now();
    root.dataset.pose = String(i);
    root.dataset.show = poses[i].note ?? "years";
    steps.forEach((s, j) => s.toggleAttribute("data-on", j === i));
    if (still.matches) {
      move(1);
      moving = 1;
      draw(0);
    }
    const off = poses[i].by === "score" || poses[i].show === "score" || !!poses[i].bare;
    find.toggleAttribute("data-picker-disabled", off);
    find.setPickerDisabled?.(off);
    signs();
    probe(null);
    wake();
  }

  // ---- what is written about the cloth: tags at the ends of the pulled threads
  const find = root.querySelector<PickerElement>("[data-find]")!;
  const tags = stage.querySelector<HTMLElement>("[data-tags]")!;
  function signs() {
    const p = poses[pose];
    stage.style.setProperty("--gap", `${b.gap}px`);
    const ks = p.by === "score" || p.show === "score" || p.bare ? [] : [...new Set([...(p.pull ?? []).map(thread), ...marked])];
    const end = Y + ROWS * R;
    const at = ks.map((k) => ({ k, x: next[((DECADES - 1) * N + k) * 4] + next[((DECADES - 1) * N + k) * 4 + 1] / 2 })).sort((m, n) => m.x - n.x);
    let right = -1e9, row = 0;
    tags.replaceChildren(
      ...at.map(({ k, x }, i) => {
        const el = document.createElement("span");
        el.textContent = nameOf(k, lang);
        el.style.left = `${x}px`;
        // of two that would touch, the first turns to the left; a third hangs lower
        const near = (n?: { x: number }) => !!n && Math.abs(n.x - x) < 124;
        const left = x > W - 90 || (near(at[i + 1]) && !near(at[i - 1]) && x > 130);
        row = near(at[i - 1]) && (left || x - right < 20 || near(at[i - 2])) ? row + 1 : 0;
        right = x;
        el.style.top = `${end}px`;
        el.style.setProperty("--drop", `${14 + row * 34}px`);
        if (left) el.dataset.side = "left";
        return el;
      }),
    );
    stage.style.setProperty("--end", `${end}px`);
  }

  // ---- reading a thread: pointer, touch, or the list of names
  const say = stage.querySelector<HTMLElement>("[data-probe]")!;
  const hand = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };
  function probe(e: PointerEvent | null) {
    const p = poses[pose];
    let hit = false;
    if (e && !p.bare && moving >= 1) {
      const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      hand.tx = x;
      hand.ty = y;
      for (let d = 0; d < DECADES && !hit; d++) {
        const top = Y + d * (10 * R + g.gap), bottom = top + rowsOf(d) * R;
        if (y < top || y >= bottom) continue;
        for (let k = 0; k < N; k++) {
          const i = (d * N + k) * 4;
          if (x < now[i] || x >= now[i] + now[i + 1]) continue;
          const row = d * 10 + Math.floor((y - top) / R), v = growth(k, row);
          const who = p.by === "score" || p.show === "score" ? (zh ? ["得分低的三分之一", "中间的三分之一", "得分高的三分之一", "没有得分"] : ["Lowest third by score", "Middle third", "Highest third by score", "No score"])[third(k, d)] : nameOf(k, lang);
          const did = p.show === "score" ? "" : p.show === "falls" ? (row < 70 ? (decade(k, d) < 0 ? (zh ? "这十年收入下降" : "fell over the decade") : zh ? "这十年没有下降" : "did not fall over the decade") : "") : said(v, lang);
          say.replaceChildren(Object.assign(document.createElement("b"), { textContent: who }), ` ${p.show === "score" ? (zh ? `${FROM + d * 10} 年代初` : `at the start of the ${FROM + d * 10}s`) : zh ? `${FROM + row + 1} 年` : FROM + row + 1}${did ? (zh ? "　" : "  ") + did : ""}`);
          say.style.left = `${x}px`;
          say.style.top = `${y}px`;
          say.toggleAttribute("data-left", x > W - 240);
          stage.style.setProperty("--rx", `${now[i]}px`);
          stage.style.setProperty("--rw", `${now[i + 1]}px`);
          stage.style.setProperty("--ry", `${top + (row - d * 10) * R}px`);
          hit = true;
          break;
        }
      }
    }
    stage.toggleAttribute("data-reading", hit);
    hand.tz = hit ? 1 : 0;
    if (hit) wake();
  }
  stage.addEventListener("pointermove", probe);
  stage.addEventListener("pointerdown", probe);
  stage.addEventListener("pointerleave", () => probe(null));
  find.addEventListener("picker-change", (e) => {
    marked = (e as CustomEvent<{ selected: number[] }>).detail.selected;
    take(pose, true);
  });

  // ---- drawing
  let col = new Float32Array(33);
  const paint = () => {
    const D = dyes(root);
    col = new Float32Array(DYES.flatMap((d) => D[d]));
  };
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  const set = (p: Prog, t: number) => {
    gl.useProgram(p.p);
    gl.uniform2f(p.u.uSize, W, H);
    gl.uniform4f(p.u.uCloth, Y, R, g.gap, g.shift);
    gl.uniform1f(p.u.uT, t);
    gl.uniform1f(p.u.uWind, still.matches ? 0.6 : 1);
    gl.uniform1f(p.u.uDpr, dpr);
    gl.uniform3f(p.u.uHand, hand.x, hand.y, hand.z);
    gl.uniform3fv(p.u["uDye[0]"], col);
  };
  function draw(ms: number) {
    const t = ms / 1000;
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    set(Q, t);
    gl!.uniform1f(Q.u.uEnd, g.end);
    gl!.bindVertexArray(warp);
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, (CUTS + 1) * 2, N);
    set(P, t);
    gl!.uniform1f(P.u.uWoven, woven);
    gl!.uniform1f(P.u.uRod, (H - Y + 14) * dpr);
    gl!.uniform3f(P.u.uShow, g.years, g.falls, g.score);
    gl!.bindVertexArray(cloth);
    gl!.uniform1f(P.u.uShadow, 0);
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, (CUTS + 1) * 2, LEN);
    // what is lifted throws a shadow on what lies flat; the lifted threads themselves stand nearer
    gl!.depthMask(false);
    gl!.uniform1f(P.u.uShadow, 1);
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, (CUTS + 1) * 2, LEN);
    gl!.depthMask(true);
  }
  let raf = 0, seen = false, last = 0;
  const frame = (ms: number) => {
    raf = 0;
    if (!seen || document.hidden) return;
    const dt = Math.min(50, ms - last || 16);
    last = ms;
    if (weaving && woven < ROWS + 1) {
      woven = Math.min(ROWS + 1, ((ms - weaving) / 3600) * (ROWS + 1));
      if (woven >= ROWS + 1) root.setAttribute("data-woven", "");
    }
    if (moving < 1) {
      moving = Math.min(1, Math.max(0, ms - t0) / TURN);
      move(moving);
    }
    const f = 1 - Math.exp(-dt / 110);
    hand.x += (hand.tx - hand.x) * (hand.z < 0.03 ? 1 : f);
    hand.y += (hand.ty - hand.y) * (hand.z < 0.03 ? 1 : f);
    hand.z += (hand.tz - hand.z) * f;
    draw(ms);
    raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (still.matches) return seen && draw(0);
    if (!raf && seen) raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen && !weaving) weaving = performance.now() + 250;
    if (seen) wake();
  }).observe(stage);
  document.addEventListener("visibilitychange", wake);
  new MutationObserver(() => {
    paint();
    wake();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  still.addEventListener("change", () => {
    woven = ROWS + 1;
    wake();
  });

  // ---- the pose follows the page
  const read = () => {
    const line = innerHeight * 0.62;
    let i = 0;
    steps.forEach((s, j) => {
      if (s.getBoundingClientRect().top <= line) i = j;
    });
    take(i);
    document.documentElement.toggleAttribute("data-past-opening", root.getBoundingClientRect().bottom < 80);
  };
  let due = 0;
  addEventListener("scroll", () => (due ||= requestAnimationFrame(() => ((due = 0), read()))), { passive: true });
  new ResizeObserver(() => {
    measure();
    wake();
  }).observe(stage);

  paint();
  steps[0]?.toggleAttribute("data-on", true);
  root.setAttribute("data-live", "");
  measure();
  read();
  if (still.matches) root.setAttribute("data-woven", "");
  requestAnimationFrame(() => requestAnimationFrame(() => root.setAttribute("data-drawn", "")));
  // for the pictures taken of this page (tools/cloth): stand still in a given pose
  (root as HTMLElement & { loom?: unknown }).loom = { take, finish: () => ((woven = ROWS + 1), wake()) };
}
