/** The opening of the hour-of-birth study (components/birth/Opening.astro). Every hour of the week is a column in a
 *  sea that stands at nature's height. The page opens low among Japan's real columns, lays them level as nature
 *  would have them while the eye rises, lets them take their real heights again, brings the eye down among the
 *  walls at nine and one, then out to four countries. The reader can pour what stands above the water back into
 *  the hollows, find the hour of their own birth, and read any column. Scroll is driven by scripts/opening.ts. */
import { runOpening, cssVar, clamp01, type Stage } from "../opening";
import { camera, mul, program, rgb, sunView, unit, ahead, type V3, type Prog } from "../gl";
import * as G from "./glsl";

interface Country {
  id: string;
  name: string;
  /** for the narrow column a phone gives each country */
  short: string;
  week: number[];
  natural: number[];
  tv: number;
  cs: number;
}
interface Data {
  countries: Country[];
  days: string[];
  daysShort: string[];
  hour: string;
  moved: string;
  cs: string;
  actual: string;
  natural: string;
  more: string;
  fewer: string;
  same: string;
  left: string;
  pour: [string, string];
  notes: { weekend: string; nine: string; one: string };
}

const TALL = 2.1; // the height of the mean hour, and so of the water
const FOOT = 0.72; // a column's side; hours and days are one apart
const BLOCKS = 320; // the pieces in which the excess is carried back
const CELLS = 168;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** position and normal of a box: x, z from −½ to ½; y from `y0` to `y0 + 1`; without its floor when `open` */
function box(y0: number, open: boolean) {
  const out: number[] = [];
  const face = (n: V3, a: V3, b: V3, c: V3, d: V3) => {
    for (const p of [a, b, c, a, c, d]) out.push(p[0], p[1] + y0, p[2], ...n);
  };
  const h = 0.5;
  face([0, 1, 0], [-h, 1, h], [h, 1, h], [h, 1, -h], [-h, 1, -h]);
  face([0, 0, 1], [-h, 0, h], [h, 0, h], [h, 1, h], [-h, 1, h]);
  face([0, 0, -1], [h, 0, -h], [-h, 0, -h], [-h, 1, -h], [h, 1, -h]);
  face([1, 0, 0], [h, 0, h], [h, 0, -h], [h, 1, -h], [h, 1, h]);
  face([-1, 0, 0], [-h, 0, -h], [-h, 0, h], [-h, 1, h], [-h, 1, -h]);
  if (!open) face([0, -1, 0], [-h, 0, -h], [h, 0, -h], [h, 0, h], [-h, 0, h]);
  return new Float32Array(out);
}

/** the sea's mesh: fine near the columns, coarse towards the horizon */
function sea() {
  const axis: number[] = [];
  for (let x = -118; x < -34; x += 7) axis.push(x);
  for (let x = -34; x <= 34; x += 0.5) axis.push(x);
  for (let x = 41; x <= 118; x += 7) axis.push(x);
  const n = axis.length, at = new Float32Array(n * n * 2), index = new Uint16Array((n - 1) * (n - 1) * 6);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) at.set([axis[i], axis[j]], (j * n + i) * 2);
  let k = 0;
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = j * n + i;
      index.set([a, a + n, a + 1, a + 1, a + n, a + n + 1], k);
      k += 6;
    }
  return { at, index };
}

/** which pieces go from which column to which, so that together they take every column back to nature's height */
function carry(nat: number[], act: number[]) {
  const excess = act.map((v, i) => v - nat[i]);
  const total = excess.reduce((s, v) => s + Math.max(0, v), 0);
  const q = total / BLOCKS;
  const list = (sign: 1 | -1) => {
    const out: number[] = [];
    let run = 0, done = 0;
    // by hour and then by day, so that pieces cross the week to the hollow nearest in time
    for (let h = 0; h < 24; h++)
      for (let d = 0; d < 7; d++) {
        const i = d * 24 + h, v = Math.max(0, excess[i] * sign);
        run += v;
        const upTo = Math.min(BLOCKS, Math.round(run / q));
        while (done < upTo) out.push(i), done++;
      }
    while (out.length < BLOCKS) out.push(out[out.length - 1] ?? 0);
    return out;
  };
  const from = list(1), to = list(-1);
  const seenFrom = new Array(CELLS).fill(0), seenTo = new Array(CELLS).fill(0);
  return {
    q,
    blocks: from.map((a, k) => {
      const b = to[k], r = Math.abs(Math.sin((k + 1) * 12.9898) * 43758.5453) % 1;
      return { from: a, to: b, na: seenFrom[a]++, nb: seenTo[b]++, start: (k / BLOCKS) * 0.72, rise: 0.8 + 2.6 * r };
    }),
  };
}

export async function initBirth(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>("[data-field]")!;
  const json = root.querySelector("[data-birth-json]")?.textContent;
  const gl = canvas?.getContext("webgl2", { antialias: true, premultipliedAlpha: true });
  // without WebGL the stage is not driven: the opening lies flat, a still of the week over its lines (Opening.astro)
  const none = () => {
    root.setAttribute("data-nogl", "");
    root.setAttribute("data-flat", "");
    root.setAttribute("data-drawn", "");
  };
  if (!json || !gl) return none();
  const D: Data = JSON.parse(json);
  const small = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const sources = [[G.COLUMN_VS, G.COLUMN_FS], [G.COLUMN_VS, G.DEPTH_FS], [G.WATER_VS, G.WATER_FS], [G.FLOOR_VS, G.FLOOR_FS], [G.BLOCK_VS, G.BLOCK_FS]] as const;
  let column: Prog, depth: Prog, water: Prog, floor: Prog, block: Prog;
  try {
    await ahead(gl, sources);
    [column, depth, water, floor, block] = sources.map(([v, f]) => program(gl, v, f));
  } catch (e) {
    console.warn(e);
    return none();
  }

  // ------------------------------------------------------------------ the numbers, in natural hours
  const N = D.countries.map((c) => ({
    nat: c.natural.map((v) => (v / 100000) * CELLS),
    act: c.week.map((v) => (v / 100000) * CELLS),
  }));
  const moves = N.map((c) => carry(c.nat, c.act));
  const now = N.map((c) => c.act.slice());

  // ------------------------------------------------------------------ buffers
  const buffer = (data: BufferSource, usage: number = gl.STATIC_DRAW, target: number = gl.ARRAY_BUFFER) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(target, b);
    gl.bufferData(target, data, usage);
    return b;
  };
  const attrib = (loc: number, size: number, stride: number, offset: number, divisor = 0) => {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride * 4, offset * 4);
    gl.vertexAttribDivisor(loc, divisor);
  };
  const columnVao = gl.createVertexArray()!;
  gl.bindVertexArray(columnVao);
  buffer(box(0, true));
  attrib(0, 3, 6, 0);
  attrib(1, 3, 6, 3);
  const inst = new Float32Array(4 * CELLS * 3);
  for (let c = 0; c < 4; c++) for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) inst.set([c, h, d], (c * CELLS + d * 24 + h) * 3);
  buffer(inst);
  attrib(2, 3, 3, 0, 1);

  const seaMesh = sea();
  const waterVao = gl.createVertexArray()!;
  gl.bindVertexArray(waterVao);
  buffer(seaMesh.at);
  attrib(0, 2, 2, 0);
  buffer(seaMesh.index, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER);

  const floorVao = gl.createVertexArray()!;
  gl.bindVertexArray(floorVao);
  buffer(new Float32Array([-130, -130, -130, 130, 130, -130, 130, -130, -130, 130, 130, 130]));
  attrib(0, 2, 2, 0);

  const blockVao = gl.createVertexArray()!;
  gl.bindVertexArray(blockVao);
  buffer(box(-0.5, false));
  attrib(0, 3, 6, 0);
  attrib(1, 3, 6, 3);
  const flying = new Float32Array(BLOCKS * 4);
  const flyingBuffer = buffer(flying, gl.DYNAMIC_DRAW);
  attrib(2, 4, 4, 0, 1);
  gl.bindVertexArray(null);

  // the heights, one texel a column
  const field = new Float32Array(48 * 14 * 2);
  const fieldTex = gl.createTexture()!;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, fieldTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, 48, 14, 0, gl.RG, gl.FLOAT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  // the sun's depth
  const SHADOW = small ? 1024 : 2048;
  const shadowTex = gl.createTexture()!;
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, shadowTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW, SHADOW, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const shadowBuffer = gl.createFramebuffer()!;
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadowBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  // what the water reflects: the columns, seen from under it, at half size
  const mirrorTex = gl.createTexture()!, mirrorDepth = gl.createRenderbuffer()!, mirrorBuffer = gl.createFramebuffer()!;
  let mirrorW = 0, mirrorH = 0;
  const mirrorSize = () => {
    const w = Math.max(1, canvas.width >> 1), h = Math.max(1, canvas.height >> 1);
    if (w === mirrorW && h === mirrorH) return;
    mirrorW = w;
    mirrorH = h;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, mirrorTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindRenderbuffer(gl.RENDERBUFFER, mirrorDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, mirrorBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mirrorTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, mirrorDepth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  const flip = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 2 * TALL, 0, 1]);

  // ------------------------------------------------------------------ the page's side of it
  const $ = <T extends Element = HTMLElement>(q: string) => root.querySelector<T>(q);
  const all = <T extends Element = HTMLElement>(q: string) => [...root.querySelectorAll<T>(q)];
  const stageEl = $<HTMLElement>("[data-stage]")!;
  const overlay = $<HTMLElement>("[data-labels]")!;
  const readout = $<HTMLElement>("[data-readout]")!;
  const meter = $<HTMLElement>("[data-meter]")!, meterName = meter.querySelector("span")!, meterShare = meter.querySelector("b")!;
  let said = "";
  const controls = $<HTMLElement>("[data-controls]")!;
  const pourButton = $<HTMLButtonElement>("[data-pour]")!;
  const modeButtons = all<HTMLButtonElement>("[data-mode-set]");
  const countryButtons = all<HTMLButtonElement>("[data-country]");
  const myDay = $<HTMLSelectElement>("[data-my-day]")!;
  const myHour = $<HTMLSelectElement>("[data-my-hour]")!;

  const label = (cls: string, html: string) => {
    const el = document.createElement("span");
    el.className = cls;
    el.innerHTML = html;
    overlay.append(el);
    return el;
  };
  const dayL = D.days.map((d, i) => label(i > 4 ? "l day rest" : "l day", d));
  const hourL = [0, 6, 9, 13, 18, 23].map((h) => ({ h, el: label("l hour", D.hour.replace("{h}", String(h))) }));
  const noteL = [label("l note", D.notes.nine), label("l note", D.notes.one), label("l note", D.notes.weekend)];
  const panelL = D.countries.map((c) => label("l panel", `<b><span class="long">${c.name}</span><span class="short">${c.short}</span></b><i>${D.moved} ${Math.round(c.tv * 100)}%</i><i>${D.cs} ${Math.round(c.cs * 100)}%</i>`));

  // ------------------------------------------------------------------ state
  let cur = 0, override: number | null = null, scene = -1, levelGoal = 0, level = 0, morph = 1;
  let picked: { c: number; h: number; d: number } | null = null, hovered: typeof picked = null;
  let px = 0, py = 0, sx = 0, sy = 0, clock = 0, last = performance.now();
  let dirty = true, lastKey = "";
  let tone = {} as Record<string, V3> & { night: number };
  const recolour = () => {
    const names = ["stone", "glass", "hot", "lamp", "sea", "sea-deep", "sky-fill", "bounce", "floor"];
    tone = Object.fromEntries(names.map((n) => [n, rgb(cssVar(root, `--${n}`))])) as typeof tone;
    tone.night = document.documentElement.dataset.mode === "dark" ? 1 : 0;
  };
  recolour();

  let W = 1, H = 1;
  const size = (s: Stage) => {
    W = canvas.clientWidth || s.vw;
    H = canvas.clientHeight || s.vh;
    const dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.5, Math.sqrt((small ? 1.3e6 : 1.7e6) / Math.max(1, W * H))) * s.fine;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
  };
  const portrait = () => W < 768 && H > W * 1.05;

  // ------------------------------------------------------------------ the eye
  interface Key { tgt: V3; dist: number; elev: number; azim: number; fov: number; ox: number; oy: number }
  /** the part of the stage the picture may use: the words keep the rest */
  // on a phone the right fifth is left for the running share and the notes
  const region = () => (W < 768 ? [0.07, 0.39, 0.82, 0.82] : [W < 1100 ? 0.46 : 0.43, 0.13, 0.99, 0.84]);
  const eyeOf = (k: Key): V3 => [
    k.tgt[0] + Math.cos(k.elev) * Math.sin(k.azim) * k.dist,
    k.tgt[1] + Math.sin(k.elev) * k.dist,
    k.tgt[2] + Math.cos(k.elev) * Math.cos(k.azim) * k.dist,
  ];
  const matrix = (k: Key) => camera(eyeOf(k), k.tgt, k.fov, W / H, k.ox, k.oy, 0.4, 600);
  const project = (M: Float32Array, p: V3) => {
    const w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15];
    return { x: ((M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w) * 0.5 * W + W / 2, y: H / 2 - ((M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w) * 0.5 * H, w };
  };
  /** the eye that sets a box of the world into the region, seen from a bearing */
  const fit = (mid: V3, bw: number, bh: number, bd: number, elev: number, azim: number, r = region()): Key => {
    const nx0 = r[0] * 2 - 1, nx1 = r[2] * 2 - 1, ny0 = 1 - r[3] * 2, ny1 = 1 - r[1] * 2;
    const k: Key = { tgt: mid, dist: 40, elev, azim, fov: 0.34, ox: 0, oy: 0 };
    let b = [0, 0, 0, 0];
    for (let it = 0; it < 5; it++) {
      const M = matrix(k);
      b = [1e9, 1e9, -1e9, -1e9];
      for (const x of [-0.5, 0.5])
        for (const y of [-0.5, 0.5])
          for (const z of [-0.5, 0.5]) {
            const p = project(M, [mid[0] + x * bw, mid[1] + y * bh, mid[2] + z * bd]);
            const u = (p.x / W) * 2 - 1, v = 1 - (p.y / H) * 2;
            b = [Math.min(b[0], u), Math.min(b[1], v), Math.max(b[2], u), Math.max(b[3], v)];
          }
      k.dist *= Math.max((b[2] - b[0]) / (nx1 - nx0), (b[3] - b[1]) / (ny1 - ny0));
    }
    k.ox = (nx0 + nx1) / 2 - (b[0] + b[2]) / 2;
    k.oy = (ny0 + ny1) / 2 - (b[1] + b[3]) / 2;
    return k;
  };
  const lerpKey = (a: Key, b: Key, t: number): Key => ({
    tgt: mix3(a.tgt, b.tgt, t), dist: mix(a.dist, b.dist, t), elev: mix(a.elev, b.elev, t), azim: mix(a.azim, b.azim, t),
    fov: mix(a.fov, b.fov, t), ox: mix(a.ox, b.ox, t), oy: mix(a.oy, b.oy, t),
  });
  /** where each country stands when the four are shown */
  const quarter = (i: number): [number, number] => (portrait() ? [(i - 1.5) * 8.4, 0] : [(i % 2 ? 1 : -1) * 13.2, (i > 1 ? 1 : -1) * 10]);
  const placeOf = (h: number, d: number): [number, number] => (portrait() ? [d - 3, h - 11.5] : [h - 11.5, d - 3]);

  let keys: Key[] = [];
  const frameKeys = () => {
    const tall = portrait(), w = tall ? 7 : 24, d = tall ? 24 : 7;
    const many: [number, number] = tall ? [3 * 8.4 + 7, 24] : [2 * 13.2 + 24, 2 * 10 + 7];
    // the first view: low over the water, the week's real heights standing out of it like a city
    const first: Key = tall
      ? { tgt: [0.5, 3.4, -1], dist: 27, elev: 0.1, azim: -0.5, fov: 0.74, ox: 0, oy: -0.34 }
      : { tgt: [0.6, 3.2, 0], dist: 20, elev: 0.085, azim: -0.72, fov: 0.66, ox: 0.3, oy: -0.08 };
    keys = [
      first,
      fit([0, TALL * 0.8, 0], w, TALL * 1.6, d, tall ? 0.95 : 0.8, tall ? -0.16 : -0.58),
      fit([0, TALL * 1.25, 0], w, TALL * 2.5, d, tall ? 0.72 : 0.56, tall ? -0.28 : -0.64),
      tall
        ? fit([0, TALL * 1.3, 0], w, TALL * 2.6, d, 0.36, -0.56)
        // among the walls: close, low and along the hours, so that nine and one stand one behind the other
        : { tgt: [-1.2, TALL * 1.3, 0], dist: 27, elev: 0.19, azim: -0.92, fov: 0.5, ox: 0.36, oy: -0.04 },
      fit([0, TALL, 0], many[0], TALL * 2, many[1], tall ? 0.82 : 0.74, tall ? -0.1 : -0.12),
      fit([0, TALL, 0], many[0], 0.6, many[1], 1.5, 0),
    ];
  };

  // ------------------------------------------------------------------ drawing
  const sun = unit([-0.62, 0.55, 0.42]);
  const uniforms = (p: Prog, VP: Float32Array, light: Float32Array, key: Key, origin: Float32Array, alpha: Float32Array) => {
    gl.useProgram(p.p);
    gl.uniformMatrix4fv(p.u.uVP, false, VP);
    gl.uniformMatrix4fv(p.u.uLight, false, light);
    gl.uniform3fv(p.u.uSun, sun);
    gl.uniform3fv(p.u.uEye, eyeOf(key));
    gl.uniform1i(p.u.uField, 0);
    gl.uniform1i(p.u.uShadow, 1);
    gl.uniform1i(p.u.uMirror, 2);
    gl.uniform2f(p.u.uView, canvas.width, canvas.height);
    gl.uniform1f(p.u.uClip, -100);
    gl.uniform2fv(p.u["uOrigin[0]"], origin);
    gl.uniform1fv(p.u["uAlpha[0]"], alpha);
    gl.uniform1f(p.u.uPortrait, portrait() ? 1 : 0);
    gl.uniform1f(p.u.uNight, tone.night);
    gl.uniform1f(p.u.uCalm, calm);
    gl.uniform1f(p.u.uTime, clock);
    gl.uniform1f(p.u.uFogNear, key.dist * 1.3);
    gl.uniform1f(p.u.uFogFar, key.dist * 3.4);
    gl.uniform1f(p.u.uH, TALL);
    gl.uniform2f(p.u.uCenter, 0, 0);
    gl.uniform2f(p.u.uRim, rim[0], rim[1]);
    gl.uniform1f(p.u.uFoot, FOOT);
    gl.uniform3fv(p.u.uStone, tone.stone);
    gl.uniform3fv(p.u.uGlass, tone.glass);
    gl.uniform3fv(p.u.uHot, tone.hot);
    gl.uniform3fv(p.u.uLampCol, tone.lamp);
    gl.uniform3fv(p.u.uShallow, tone.sea);
    gl.uniform3fv(p.u.uDeep, tone["sea-deep"]);
    gl.uniform3fv(p.u.uSkyCol, tone["sky-fill"]);
    gl.uniform3fv(p.u.uBounce, tone.bounce);
    gl.uniform3fv(p.u.uFloor, tone.floor);
  };

  const shown = { origin: new Float32Array(8), alpha: new Float32Array(4), key: null as Key | null, M: new Float32Array(16), panels: 0 };
  /** how far the sea reaches from the middle: to the horizon at first, then a pool round the columns */
  const rim = [400, 400];
  let calm = 0;

  const S = runOpening(root, {
    lens: [1.15, 1.35, 1.35, 1.45, 1.0],
    lag: 0.2,
    size: (s) => {
      size(s);
      frameKeys();
      dirty = true;
    },
    recolour: () => {
      recolour();
      dirty = true;
    },
    draw: (rawAt, s) => {
      const stamp = performance.now(), dt = Math.min(0.05, (stamp - last) / 1000);
      last = stamp;
      const moving = !s.still && !s.slow;
      if (moving) clock += dt;
      const at = s.still ? 1.92 : rawAt;
      const step = Math.min(4, Math.max(0, Math.floor(at)));
      if (step !== scene) {
        scene = step;
        override = null;
        levelGoal = 0;
        picked = null;
        modeButtons.forEach((b) => b.setAttribute("aria-pressed", "false"));
      }
      // the week: real at the start, level as nature would have it, real again
      const scripted = at < 1 ? 1 - smooth(0.06, 0.7, at) : smooth(1.1, 1.82, at);
      const goal = override ?? scripted;
      morph = override === null ? scripted : s.still ? override : morph + (goal - morph) * (1 - Math.exp(-dt / 0.25));
      level += Math.max(-dt / 3.4, Math.min(dt / 3.4, levelGoal - level));
      const panels = smooth(3.02, 3.72, at), top = smooth(3.88, 4.5, at);
      calm = top;

      let key = lerpKey(keys[0], keys[1], smooth(0.04, 0.82, at));
      key = lerpKey(key, keys[2], smooth(1.04, 1.78, at));
      key = lerpKey(key, keys[3], smooth(2.04, 2.74, at));
      key = lerpKey(key, keys[4], panels);
      key = lerpKey(key, keys[5], top);
      // the eye gives a little to the pointer, which is what tells near from far
      sx += (px - sx) * (1 - Math.exp(-dt / 0.3));
      sy += (py - sy) * (1 - Math.exp(-dt / 0.3));
      if (moving) key = { ...key, azim: key.azim + sx * 0.05 * (1 - top), elev: key.elev + sy * 0.025 * (1 - top) };
      if (moving && at < 0.1) key.azim += Math.sin(clock * 0.09) * 0.03;

      const origin = new Float32Array(8), alpha = new Float32Array(4);
      D.countries.forEach((_, i) => {
        const [qx, qz] = quarter(i), mine = i === cur;
        origin.set([mine ? qx * panels : qx, mine ? qz * panels : qz], i * 2);
        alpha[i] = mine ? 1 : panels;
      });

      // ---------------- heights
      const k = [morph, level, cur, panels].map((v) => v.toFixed(4)).join();
      if (k !== lastKey || dirty) {
        lastKey = k;
        dirty = true;
        N.forEach((c, i) => {
          const h = now[i];
          for (let j = 0; j < CELLS; j++) h[j] = mix(c.nat[j], c.act[j], morph);
          if (i === cur && level > 0.0005) {
            const { q, blocks } = moves[i];
            for (const b of blocks) {
              const p = clamp01((level - b.start) / 0.28);
              h[b.from] -= q * smooth(0, 0.2, p);
              h[b.to] += q * smooth(0.8, 1, p);
            }
          }
          for (let j = 0; j < CELLS; j++) {
            const x = (j % 24) + 24 * (i % 2), y = Math.floor(j / 24) + 7 * Math.floor(i / 2);
            field[(y * 48 + x) * 2] = c.nat[j];
            field[(y * 48 + x) * 2 + 1] = h[j];
          }
        });
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, fieldTex);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 48, 14, gl.RG, gl.FLOAT, field);
      }

      const tall = portrait();
      const pool = tall ? [mix(10, 27, panels), mix(23, 25, panels)] : [mix(23, 52, panels), mix(13, 31, panels)];
      const wide = 1 + 14 * (1 - smooth(0.04, 0.9, at));
      rim[0] = pool[0] * wide;
      rim[1] = pool[1] * wide;
      const reach = panels > 0.01 ? (tall ? 17 : 28) : tall ? 5 : 13.5;
      const deep = panels > 0.01 ? (tall ? 13 : 11) : tall ? 13.5 : 5;
      const light = sunView(sun, [-reach, 0, -deep], [reach, 11, deep]);
      const VP = matrix(key);

      // ---------------- the sun's view, only when something has moved
      if (dirty) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, shadowBuffer);
        gl.viewport(0, 0, SHADOW, SHADOW);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        uniforms(depth, light, light, key, origin, alpha);
        gl.uniform3f(depth.u.uPick, -1, 0, 0);
        gl.bindVertexArray(columnVao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, 4 * CELLS);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        dirty = false;
      }

      // ---------------- the mirror
      mirrorSize();
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, shadowTex);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, null);   // not to be read while it is drawn into
      gl.bindFramebuffer(gl.FRAMEBUFFER, mirrorBuffer);
      gl.viewport(0, 0, mirrorW, mirrorH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      uniforms(column, mul(VP, flip), light, key, origin, alpha);
      gl.uniform1f(column.u.uClip, TALL);
      gl.uniform3f(column.u.uPick, -1, 0, 0);
      gl.bindVertexArray(columnVao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, 4 * CELLS);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, mirrorTex);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, shadowTex);

      uniforms(floor, VP, light, key, origin, alpha);
      gl.bindVertexArray(floorVao);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      uniforms(column, VP, light, key, origin, alpha);
      const lit = hovered ?? picked;
      gl.uniform3f(column.u.uPick, lit ? lit.c : -1, lit ? lit.h : 0, lit ? lit.d : 0);
      gl.bindVertexArray(columnVao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 30, 4 * CELLS);

      // ---------------- pieces on their way back
      if (level > 0 && level < 1) {
        const { q, blocks } = moves[cur], c = N[cur];
        flying.fill(0);
        blocks.forEach((b, i) => {
          const p = clamp01((level - b.start) / 0.28);
          if (p <= 0 || p >= 1) return;
          const e = p * p * (3 - 2 * p);
          const [ax, az] = placeOf(b.from % 24, Math.floor(b.from / 24)), [bx, bz] = placeOf(b.to % 24, Math.floor(b.to / 24));
          const ay = (mix(c.nat[b.from], c.act[b.from], morph) - q * (b.na + 0.5)) * TALL;
          const by = (mix(c.nat[b.to], c.act[b.to], morph) + q * (b.nb + 0.5)) * TALL;
          flying.set([mix(ax, bx, e) + origin[cur * 2], mix(ay, by, e) + Math.sin(Math.PI * p) * b.rise, mix(az, bz, e) + origin[cur * 2 + 1], 1], i * 4);
        });
        gl.bindBuffer(gl.ARRAY_BUFFER, flyingBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, flying);
        uniforms(block, VP, light, key, origin, alpha);
        gl.uniform3f(block.u.uSide, FOOT * 0.7, Math.max(0.09, q * TALL), FOOT * 0.7);
        gl.bindVertexArray(blockVao);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, BLOCKS);
      }

      // ---------------- the water, over everything that stands in it
      gl.depthMask(false);
      uniforms(water, VP, light, key, origin, alpha);
      gl.bindVertexArray(waterVao);
      gl.drawElements(gl.TRIANGLES, seaMesh.index.length, gl.UNSIGNED_SHORT, 0);
      gl.depthMask(true);
      gl.bindVertexArray(null);

      shown.origin = origin;
      shown.alpha = alpha;
      shown.key = key;
      shown.M = VP;
      shown.panels = panels;
      place(at, panels, top);
      if (!root.hasAttribute("data-drawn")) root.setAttribute("data-drawn", "");
      const visible = root.getBoundingClientRect().bottom > 0;
      return visible && (moving || Math.abs(levelGoal - level) > 0.001 || Math.abs(goal - morph) > 0.002);
    },
  });

  // ------------------------------------------------------------------ words hung in the picture
  const was = new WeakMap<HTMLElement, string>(), wide = new WeakMap<HTMLElement, number>();
  let spoken = "";
  // write only on change: a new text node every frame makes the browser re-match every :has() rule on the page
  const write = (el: Element, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };
  function put(el: HTMLElement, p: { x: number; y: number; w: number } | null, o: number) {
    if (!p || p.w <= 0 || o < 0.03) {
      if (was.get(el) !== "") (el.style.visibility = "hidden"), was.set(el, "");
      return;
    }
    // a note hangs by its middle: keep the whole of it on the stage
    let x = p.x;
    if (el.classList.contains("note")) {
      let half = wide.get(el);
      if (!half) wide.set(el, (half = el.offsetWidth / 2));
      x = el.hasAttribute("data-side") ? Math.min(x, W - 2 * half - 6) : Math.max(half + 6, Math.min(W - half - 6, x));
    }
    const now = `${Math.min(1, o).toFixed(2)} ${x.toFixed(1)} ${p.y.toFixed(1)}`;
    if (was.get(el) === now) return;
    was.set(el, now);
    el.style.visibility = "visible";
    el.style.opacity = String(Math.min(1, o));
    el.style.transform = `translate(${x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
  }

  function place(at: number, panels: number, top: number) {
    const tall = portrait(), ox = shown.origin[cur * 2], oz = shown.origin[cur * 2 + 1], M = shown.M, h = now[cur];
    const one = 1 - smooth(0, 0.35, panels);
    // among the walls the notes speak; the names on the ground step back
    const ground = smooth(0.45, 0.8, at) * one * (1 - smooth(2.1, 2.55, at));
    // names on the ground are dropped where they would fall on the words or the controls
    const on = (q: { x: number; y: number; w: number }, o: number) => (q.y < H - 118 && (tall || q.x > W * 0.36) ? o : 0);
    // among four, the first quarter carries the two scales for all of them
    const four = smooth(0.8, 1, panels);
    dayL.forEach((el, d) => {
      write(el, tall ? D.daysShort[d] : D.days[d]);
      const x = four ? shown.origin[0] : ox, z = four ? shown.origin[1] : oz;
      const q = project(M, tall ? [x + d - 3, TALL, z - 12.6] : [x - 12.7, TALL, z + d - 3]);
      // on a phone "Monday" would sit on the first hour: the weekend pair alone gives the direction
      put(el, q, four ? (d >= 5 || (d === 0 && !tall) ? four : 0) : on(q, ground));
    });
    hourL.forEach(({ h: hour, el }) => {
      const x = four ? shown.origin[0] : ox, z = four ? shown.origin[1] : oz;
      const q = project(M, tall ? [x - 4.3, TALL, z + hour - 11.5] : [x + hour - 11.5, TALL, z + (four ? -4.5 : 4.3)]);
      put(el, q, four ? (hour === 0 || hour === 13 || hour === 23 ? four : 0) : on(q, ground));
    });
    const tip = (hour: number, d: number): V3 => {
      const [x, z] = placeOf(hour, d);
      return [ox + x, Math.max(h[d * 24 + hour], 1) * TALL + 0.35, oz + z];
    };
    const notes = smooth(1.55, 1.9, at) * one * smooth(0.6, 1, morph) * (1 - level);
    // on a phone the notes stand beside the week, not over it
    noteL.forEach((el) => el.toggleAttribute("data-side", tall));
    const beside = (hour: number): V3 => [ox + 4, TALL + 0.6, oz + hour - 11.5];
    put(noteL[0], project(M, tall ? beside(9) : tip(9, 1)), cur === 0 ? notes : 0);
    put(noteL[1], project(M, tall ? beside(13.5) : tip(14, 1)), cur === 0 ? notes : 0);
    put(noteL[2], project(M, tall ? beside(21) : tip(20, 6)), cur === 0 || cur === 1 ? notes : 0);
    panelL.forEach((el, i) => {
      // under the quarter's own near edge, whatever the angle
      const x = shown.origin[i * 2], z = shown.origin[i * 2 + 1], hx = tall ? 3.5 : 12, hz = tall ? 12 : 3.5;
      const a = project(M, [x - hx, TALL, z + hz]), b = project(M, [x + hx, TALL, z + hz]);
      put(el, { x: (a.x + b.x) / 2, y: Math.max(a.y, b.y) + 6, w: 1 }, smooth(0.75, 1, panels));
    });
    // the share of births still in an hour other than nature's
    let off = 0;
    for (let j = 0; j < CELLS; j++) off += Math.abs(h[j] - N[cur].nat[j]);
    const shownState = `${at > 1.02 && panels < 0.4} ${levelGoal || level > 0} ${Math.round((off / 2 / CELLS) * 100)} ${at > 1.1} ${panels > 0.4} ${morph > 0.95 && panels < 0.05} ${levelGoal} ${override === null ? morph > 0.5 : "set"}`;
    if (shownState !== said) {
      said = shownState;
      meter.hidden = !(at > 1.02 && panels < 0.4);
      write(meterName, levelGoal || level > 0 ? D.left : D.moved);
      write(meterShare, `${Math.round((off / 2 / CELLS) * 100)}%`);
      controls.toggleAttribute("data-on", at > 1.1);
      controls.toggleAttribute("data-many", panels > 0.4);
      pourButton.disabled = !(morph > 0.95 && panels < 0.05);
      write(pourButton, D.pour[levelGoal]);
      if (override === null) modeButtons.forEach((b) => b.setAttribute("aria-pressed", String((morph > 0.5) === (b.dataset.modeSet === "1"))));
    }
    const lit = hovered ?? picked;
    if (lit && panels < 0.95 && lit.c === cur) {
      const [x, z] = placeOf(lit.h, lit.d), i = lit.d * 24 + lit.h, c = D.countries[lit.c];
      const p = project(M, [ox + x, Math.max(now[cur][i], 1) * TALL, oz + z]);
      const r = c.week[i] / c.natural[i] - 1, more = Math.round(Math.abs(r) * 100);
      readout.hidden = false;
      const words = `<b>${D.days[lit.d]} ${D.hour.replace("{h}", String(lit.h))}</b><span>${D.actual} ${(c.week[i] / 1000).toFixed(2)}% · ${D.natural} ${(c.natural[i] / 1000).toFixed(2)}%</span><em class="${r > 0 ? "up" : "down"}">${more < 3 ? D.same : (r > 0 ? D.more : D.fewer).replace("{n}", String(more))}</em>`;
      if (words !== spoken) readout.innerHTML = spoken = words;
      readout.style.transform = `translate(${Math.max(8, Math.min(p.x + 14, W - readout.offsetWidth - 8)).toFixed(0)}px, ${Math.max(8, p.y - readout.offsetHeight - 14).toFixed(0)}px)`;
    } else if (!readout.hidden) readout.hidden = true;
  }

  // ------------------------------------------------------------------ the reader's hand
  const act = () => S?.kick();
  modeButtons.forEach((b) =>
    b.addEventListener("click", () => {
      override = Number(b.dataset.modeSet);
      if (!override) levelGoal = 0;
      modeButtons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      act();
    }),
  );
  pourButton.addEventListener("click", () => {
    levelGoal = levelGoal ? 0 : 1;
    if (levelGoal) override = 1;
    pourButton.textContent = D.pour[levelGoal];
    if (still) level = levelGoal;
    act();
  });
  countryButtons.forEach((b) =>
    b.addEventListener("click", () => {
      cur = D.countries.findIndex((c) => c.id === b.dataset.country);
      countryButtons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      level = levelGoal = 0;
      picked = picked && { ...picked, c: cur };
      morph = override ?? 0.15;
      dirty = true;
      act();
    }),
  );
  const choose = () => {
    if (myDay.value === "" || myHour.value === "") return;
    picked = { c: cur, d: Number(myDay.value), h: Number(myHour.value) };
    act();
  };
  myDay.addEventListener("change", choose);
  myHour.addEventListener("change", choose);

  stageEl.addEventListener("pointermove", (e) => {
    const b = stageEl.getBoundingClientRect();
    const mx = e.clientX - b.left, my = e.clientY - b.top;
    if (e.pointerType === "mouse") (px = (mx / b.width) * 2 - 1), (py = (my / b.height) * 2 - 1);
    const over = (e.target as Element).closest("button, a, select, .controls");
    let best: typeof hovered = null, near = 26 * 26;
    if (!over && scene >= 1 && shown.panels < 0.05 && shown.key) {
      const ox = shown.origin[cur * 2], oz = shown.origin[cur * 2 + 1];
      for (let i = 0; i < CELLS; i++) {
        const h = i % 24, d = Math.floor(i / 24), [x, z] = placeOf(h, d);
        const p = project(shown.M, [ox + x, Math.max(now[cur][i], 1) * TALL, oz + z]);
        const dist = (p.x - mx) ** 2 + (p.y - my) ** 2;
        if (dist < near) (near = dist), (best = { c: cur, h, d });
      }
    }
    hovered = best;
    act();
  });
  stageEl.addEventListener("pointerleave", () => {
    hovered = null;
    px = py = 0;
    act();
  });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    none();
  });
}
