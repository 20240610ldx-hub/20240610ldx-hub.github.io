/**
 * The river: one net hung in brown-green water, and the fish in it. Scrolling lets the reader down
 * from the surface. The nets and the fish are the same throughout: in each pose they are given
 * another place, and go there.
 *
 *   0  the whole net, 540 meshes for 540 m², and as many fish as such a net held
 *   1  two pieces of 100 m², before the ban and after it: as many fish in each, but not as big
 *   2  twelve nets, a reach to a rope and a year to a net, as wide as they were; where the net was
 *      changed the rope is cut
 *   3  a net to each stretch of water, pulled down as far as its catch weighed, year by year
 *   4  the eggs and fry that drifted past Jianli, one grain for ten million, in three bands of water
 *   5  the bed: eleven sturgeon, every one of them, and the porpoises passing over
 *   6  ashore: the water gone down, the boats hauled out, and the net hung to dry
 */
import { attributes, rgb, type Prog } from "../gl";
import { programs } from "./programs";
import { BOX, KINDS } from "./fish";
import { byAndBy, picture as album, tall } from "./album";
import type { Guest } from "./guests";
import { floatAt, poleAt, sinkerAt } from "./tackle";
import * as S from "./glsl";
import { DRIFT, FISHERS, LONGER, SHOAL, WATERS, YEARS, sizeOf, type Reach } from "../../data/forms/net";

interface Hang {
  x: number;
  y: number;
  w: number;
  h: number;
  turn: number;
  billow: number;
  slack: number;
  /** let down, 0..1 */
  drop: number;
  a: number;
  wide: number;
  /** how many times the head rope sags */
  spans: number;
  /** how far down the foot rope hangs at thirteen places along the net, as a share of its height */
  foot: number[];
}
/** the state of the river itself */
interface River {
  surf: number;
  bed: number;
  land: number;
  /** eggs and fry; sturgeon and porpoise; boats and poles */
  fry: number;
  deep: number;
  dry: number;
}
interface Swim {
  x: number;
  y: number;
  len: number;
  a: number;
  tilt: number;
  fog: number;
  front: boolean;
  /** it goes on its way rather than keeping its place */
  roam: number;
}
const HANG = ["x", "y", "w", "h", "turn", "billow", "slack", "drop", "a", "wide", "spans"] as const;
const RIVER = ["surf", "bed", "land", "fry", "deep", "dry"] as const;
const LEVEL = Array.from({ length: 13 }, () => 1);
/** thirteen places along a net from the values at its evenly spaced knots */
const thirteen = (v: number[]) => LEVEL.map((_, i) => {
  const g = (i / 12) * (v.length - 1), k = Math.min(v.length - 2, Math.floor(g));
  return v[k] + (v[k + 1] - v[k]) * (g - k);
});
const SWIM = ["x", "y", "len", "a", "tilt", "fog", "roam"] as const;
const REACHES: Reach[] = ["middle", "lower"];

const rand = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);

/** 0 鳊, 1 鲢, 2 三角鲂, 3 鳙, 4 鳜: the first eleven, and the same eleven again, fill the two nets */
const ELEVEN = [0, 1, 2, 3, 4, 1, 0, 4, 2, 1, 0];
const PER = YEARS.middle.length;
/** the nets: the whole one, the pair, the twelve years, the seven waters */
const FIRST = 3, WATER = FIRST + PER * 2;
const MAIN = WATERS.filter((w) => !w.lake).length;
const SLOTS = REACHES.flatMap((r, j) => YEARS[r].flatMap((y, i) => Array.from({ length: Math.round(y.fish * 10) }, (_, n) => ({ j, i, n, of: Math.round(y.fish * 10) }))));
const N = Math.max(SHOAL, SLOTS.length);
const kindOf = (() => {
  const r = rand(5);
  return Array.from({ length: N }, (_, k) => (k < 22 ? ELEVEN[k % 11] : Math.floor(r() * 5)));
})();

export function initNet(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>("[data-stage]")!;
  const canvas = stage.querySelector<HTMLCanvasElement>("canvas")!;
  const steps = Array.from(root.querySelectorAll<HTMLElement>("[data-pose]"));
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  const plain = () => {
    const n = stage.querySelector("noscript");
    const html = n?.textContent ?? "";
    if (n) n.outerHTML = document.documentElement.dataset.mode === "dark" ? html.replaceAll("net-day", "net-night") : html;
  };
  if (!gl) return plain();
  // the page takes its shape at once, over plain water; the nets come when the shaders are ready
  root.setAttribute("data-live", "");
  root.dataset.pose = "0";
  programs(gl, [
    [S.FULL, S.WATER, ["aAt"]],
    [S.MESH_V, S.MESH_F, ["aAt", "aSeg", "aK"]],
    [S.ROPE_V, S.ROPE_F, ["aAt"]],
    [S.TACK_V, S.TACK_F, ["aAt", "aSet"]],
    [S.FISH_V, S.FISH_F, ["aAt", "aPos", "aLook", "aGo"]],
    [S.FRY_V, S.FRY_F, ["aAt", "aSet"]],
    [S.PROP_V, S.PROP_F, ["aAt"]],
  ]).then((made) => {
    scene(root, stage, canvas, steps, gl, made);
    requestAnimationFrame(() => requestAnimationFrame(() => root.setAttribute("data-drawn", "")));
  }, (e) => {
    console.warn(e);
    root.removeAttribute("data-live");
    plain();
  });
}

function scene(root: HTMLElement, stage: HTMLElement, canvas: HTMLCanvasElement, steps: HTMLElement[], gl: WebGL2RenderingContext, [W1, M, R, T, F, E, O]: Prog[]) {
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // ---- shapes
  const buf = (data: Float32Array, use: number = gl.STATIC_DRAW) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, use);
    return b;
  };
  const vao = () => {
    const v = gl.createVertexArray()!;
    gl.bindVertexArray(v);
    return v;
  };
  const quad = buf(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
  const thin = buf(new Float32Array([0, -0.5, 1, -0.5, 0, 0.5, 1, 0.5]));
  const LONG = 72, along = buf(new Float32Array(Array.from({ length: LONG + 1 }, (_, i) => [i / LONG, -0.5, i / LONG, 0.5]).flat()));
  const CUTS = 26, strip = buf(new Float32Array(Array.from({ length: CUTS + 1 }, (_, i) => [i / CUTS, 0, i / CUTS, 1]).flat()));
  const full = vao();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  attributes(gl, W1, [["aAt", 2]]);
  const rope = vao();
  gl.bindBuffer(gl.ARRAY_BUFFER, along);
  attributes(gl, R, [["aAt", 2]]);

  /** a net knotted by hand: `c` meshes along and `j` rows of them, no two quite alike */
  function knit(c: number, j: number, floats: number, sinkers: number, seed: number, size: [number, number]) {
    const r = rand(seed), at: [number, number][] = [];
    const cols = Math.ceil(c), id = (i: number, k: number) => k * (cols * 2 + 1) + i;
    for (let k = 0; k <= j + 1; k++)
      for (let i = 0; i <= cols * 2; i++) {
        const edge = k === 0 || k === j + 1, side = i === 0 || i >= c * 2;
        at.push([Math.min(1, i / 2 / c) + (side ? 0 : ((r() - 0.5) * 0.2) / c), k / (j + 1) + (edge ? 0 : ((r() - 0.5) * 0.3) / (j + 1))]);
      }
    const seg: number[] = [];
    for (let k = 0; k <= j; k++)
      for (let i = k % 2; i <= cols * 2; i += 2)
        for (const d of [-1, 1]) {
          if (i + d < 0 || i + d > cols * 2 || i / 2 / c > 1.001 || r() < 0.005) continue;
          const a = at[id(i, k)], b = at[id(i + d, k + 1)], w = 0.72 + r() * 0.56;
          seg.push(...a, ...b, w, r());
          // the knot at its upper end
          if (d === 1 && k) seg.push(a[0], a[1], a[0] + (b[0] - a[0]) * 0.09, a[1] + (b[1] - a[1]) * 0.09, 2.5 + r(), 0.5);
        }
    const mesh = vao();
    gl!.bindBuffer(gl!.ARRAY_BUFFER, thin);
    attributes(gl!, M, [["aAt", 2]]);
    buf(new Float32Array(seg));
    attributes(gl!, M, [["aSeg", 4], ["aK", 2]], 1);
    const set: number[] = [];
    for (let i = 0; i <= floats; i++) set.push(i / floats, 0, Math.floor(r() * 4), size[0] * (0.88 + r() * 0.24));
    for (let i = 0; i <= sinkers; i++) set.push(clamp(i / sinkers + (r() - 0.5) * 0.012), 1, 4 + Math.floor(r() * 4), size[1] * (0.85 + r() * 0.3));
    const tack = vao();
    gl!.bindBuffer(gl!.ARRAY_BUFFER, quad);
    attributes(gl!, T, [["aAt", 2]]);
    buf(new Float32Array(set));
    attributes(gl!, T, [["aSet", 4]], 1);
    return { mesh, segs: seg.length / 6, tack, tacks: set.length / 4, floats, seed: seed * 1.7 };
  }
  type Knit = ReturnType<typeof knit>;
  let nets: Knit[] = [];
  const colour = [0, 0, 0, ...REACHES.flatMap((r) => YEARS[r].map((y) => ({ 540: 0, 375: 1, 400: 2 })[y.net])), ...WATERS.map(() => 3)];

  const now = new Float32Array(N * 10);
  const shoal = vao();
  gl.bindBuffer(gl.ARRAY_BUFFER, strip);
  attributes(gl, F, [["aAt", 2]]);
  const nowBuf = buf(now, gl.DYNAMIC_DRAW);
  attributes(gl, F, [["aPos", 4], ["aLook", 4], ["aGo", 2]], 1);

  // eggs and fry: spread evenly to begin with, each then going at its own pace
  const grains = DRIFT.map((d, n) => {
    const r = rand(60 + n), v = vao(), at = new Float32Array(d.grains * 4);
    for (let i = 0; i < d.grains; i++) at.set([(0.5 + i * 0.7548776662) % 1, 0.03 + 0.94 * ((0.5 + i * 0.5698402909) % 1), r(), d.eggs && r() < 0.5 ? 1 : 0], i * 4);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    attributes(gl, E, [["aAt", 2]]);
    buf(at);
    attributes(gl, E, [["aSet", 4]], 1);
    return v;
  });
  const guests = vao();
  gl.bindBuffer(gl.ARRAY_BUFFER, strip);
  attributes(gl, F, [["aAt", 2]]);
  const guestNow = new Float32Array(16 * 10), guestBuf = buf(guestNow, gl.DYNAMIC_DRAW);
  attributes(gl, F, [["aPos", 4], ["aLook", 4], ["aGo", 2]], 1);
  const prop = vao();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  attributes(gl, O, [["aAt", 2]]);

  // ---- pictures: the five fish on one sheet, the other animals and the boats on a second, and small gear
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const texture = (w: number, h: number, paint?: (c: CanvasRenderingContext2D) => void) => {
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (paint) {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      paint(c.getContext("2d")!);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    const x = gl.getExtension("EXT_texture_filter_anisotropic");
    if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };
  const tile = Math.min(innerWidth, 1600) * Math.min(2, devicePixelRatio || 1) < 1000 ? 640 : 1024;
    // two across and three down; a tile is filled when its turn comes, and the animal then fades in
  const SHEET: Guest[] = ["sturgeon", "porpoise", "boat", "turned"];
  const fishPic = texture(tile * 2, tall(tile) * 3), guestPic = texture(tile * 2, tall(tile) * 3);
  const born: number[] = [];
  const place = (t: WebGLTexture, i: number, c: HTMLCanvasElement) => {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, (i % 2) * tile, Math.floor(i / 2) * tall(tile), gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  const tackPic = texture(1024, 256, (c) => {
    for (let i = 0; i < 4; i++) {
      c.setTransform(1, 0, 0, 1, i * 256, 0);
      floatAt(c, 256, 128, i + 3);
      c.setTransform(1, 0, 0, 1, i * 256, 128);
      sinkerAt(c, 256, 128, i + 9);
    }
  });
  const polePic = texture(32, 1024, (c) => poleAt(c, 32, 1024));

  // ---- the stage, and where things lie in each pose
  let W = 0, H = 0, dpr = 1, phone = false;
  let pose = 0, moving = 1, t0 = 0, let0 = still.matches ? 1 : 0, letAt = 0;
  let river = {} as River, riverWas = river, riverNext = river;
  let hang: Hang[] = [], hangWas: Hang[] = [], hangNext: Hang[] = [];
  let swim: Swim[] = [], swimWas: Swim[] = [], swimNext: Swim[] = [];
  /** where the words of each pose begin: nothing that matters goes under them */
  let floors: number[] = [];
  const label = (k: string, v: Record<string, number>) => {
    for (const e of stage.querySelectorAll<HTMLElement>(`[data-at="${k}"]`)) for (const [p, x] of Object.entries(v)) e.style.setProperty(`--${p}`, `${Math.round(x)}px`);
  };

  const surface = (p: number) => (p === 0 ? (phone ? 58 : clamp(H * 0.125, 74, 118)) : p === 6 ? (phone ? 44 : clamp(H * 0.085, 54, 84)) : -H * [0, 0.3, 0.62, 0.82, 1, 1.22][p]);
  const flow = (p: number): River => ({ surf: surface(p), bed: p === 6 ? shore() : p === 5 ? floors[5] - (phone ? 30 : 44) : H * (p === 4 ? 1.3 : 1.7), land: p === 6 ? 1 : 0, fry: p === 4 ? 1 : 0, deep: p === 5 ? 1 : 0, dry: p === 6 ? 1 : 0 });
  /** the edge of the water once it has gone down; the shares stand on the ground below it */
  const shore = () => floors[6] - (phone ? 74 : 86);
  const rise = () => (phone ? 10 : clamp(H * 0.07, 36, 64));
  const ground = (x: number) => {
    const t = clamp((x / W - 0.5) / 0.48);
    return river.bed - rise() * river.land * t * t * (3 - 2 * t);
  };
  // its near side hangs lower than its far side: that is the side that has to clear the words
  const big = (): Hang => ({ x: phone ? W * 0.03 : W * 0.2, y: surface(0) - 3, w: phone ? W * 0.9 : W * 0.71, h: (floors[0] - surface(0) - (phone ? 26 : 30)) * (1 - (phone ? 0.05 : 0.15)), turn: phone ? 0.1 : 0.3, billow: phone ? 10 : 30, slack: phone ? 3 : 5, drop: 1, a: 1, wide: phone ? 1 : 1.25, spans: nets[0].floats, foot: LEVEL });
  const pair = (i: number): Hang => {
    const m = phone ? 24 : Math.max(64, W * 0.075), gap = phone ? 42 : 72, top = phone ? 46 : clamp(H * 0.12, 74, 112);
    const floor = floors[1], w = phone ? W - m * 2 - 8 : (W - m * 2 - gap) / 2, room = floor - top - 30, h = phone ? (floor - top - gap - 14) / 2 : Math.min(room, w * 1.15);
    // a tall window leaves water over and under them rather than pulling the meshes long
    return { x: phone ? m : m + i * (w + gap), y: phone ? top + i * (h + gap) : top + (room - h) / 2, w, h, turn: 0, billow: phone ? 5 : 11, slack: phone ? 3 : 6, drop: 1, a: 1, wide: phone ? 1.1 : 1.7, spans: nets[1].floats, foot: LEVEL };
  };
  const cell = (j: number, i: number): Hang => {
    const y = YEARS[REACHES[j]][i], floor = floors[2], spans = nets[FIRST + j * PER + i].floats;
    if (phone) {
      // two reaches side by side and the years going down; what it weighed stands at the right of a net
      const left = 58, top = 84, cw = (W - left - 14) / 2, rh = (floor - top) / PER;
      return { x: left + j * cw, y: top + i * rh, w: (cw - 68) * (y.net / 540), h: rh - 16, turn: 0, billow: 2, slack: 1.5, drop: 1, a: 1, wide: 0.75, spans, foot: LEVEL };
    }
    const left = clamp(W * 0.1, 96, 160), cw = (W - left - Math.max(40, W * 0.045)) / PER, top0 = clamp(H * 0.115, 76, 104), room = (floor - top0 - 172) / 2, h = Math.min(room, cw * 1.3), top = top0 + (room - h) * 0.8;
    return { x: left + i * cw, y: top + j * (h + 106), w: (cw - 12) * (y.net / 540), h, turn: 0, billow: 4, slack: 3, drop: 1, a: 1, wide: 0.95, spans, foot: LEVEL };
  };
  /** a net to each stretch of water, all to one scale: how far it hangs down is what it caught */
  const deepest = Math.max(...WATERS.flatMap((w) => w.kg)), mainDeepest = Math.max(...WATERS.filter((w) => !w.lake).flatMap((w) => w.kg));
  const water = (n: number): Hang & { scale: number } => {
    const w = WATERS[n], most = Math.max(...w.kg), floor = floors[3], base = { turn: 0, billow: phone ? 2 : 5, slack: phone ? 1.5 : 3, drop: 1, a: 1, spans: 4, foot: thirteen(w.kg.map((k) => k / most)) };
    if (phone) {
      const scale = (floor - 34 - 62 - 28) / (mainDeepest + deepest), cw = (W - 34) / MAIN, at = w.lake ? n - MAIN + 2 : n;
      return { ...base, x: 30 + at * cw, y: w.lake ? 34 + mainDeepest * scale + 62 : 34, w: cw - 23, h: most * scale, wide: 0.8, scale };
    }
    const m = clamp(W * 0.055, 56, 96), part = clamp(W * 0.035, 30, 60), top = clamp(H * 0.125, 74, 106), cw = (W - m * 2 - part) / WATERS.length, scale = Math.min((floor - top - 50) / deepest, cw * 0.62);
    return { ...base, x: m + n * cw + (w.lake ? part : 0), y: top, w: cw - clamp(cw * 0.2, 28, 40), h: most * scale, wide: 1, scale };
  };
  /** hung to dry between four poles, let down as far as the share of each age still in work */
  const drying = (): Hang => {
    const y = surface(6) + (phone ? 26 : 34), h = (shore() - y - (phone ? 16 : 26)) / 0.95;
    return { x: phone ? W * 0.09 : W * 0.085, y, w: phone ? W * 0.76 : W * 0.6, h, turn: 0, billow: phone ? 3 : 7, slack: phone ? 7 : 15, drop: 1, a: 1, wide: phone ? 0.8 : 1.1, spans: 3, foot: thirteen(FISHERS.map((f) => f.work / 100)) };
  };
  function nettle(p: number): Hang[] {
    const g = big(), out: Hang[] = [];
    // coming nearer, the whole net passes by on either side
    out.push(p === 0 ? g : p === 6 ? drying() : { ...g, ...(p === 5 ? { y: -H * 0.6, h: H * 0.5 } : {}), x: g.x - g.w * 0.55, w: g.w * 2.1, y: g.y - H * 0.5, h: g.h * 2.1, a: 0, wide: g.wide * 1.8 });
    for (const i of [0, 1]) {
      const q = pair(i);
      out.push(p === 1 ? q : p === 0 ? { ...q, x: q.x + q.w * 0.22, y: q.y + q.h * 0.2, w: q.w * 0.5, h: q.h * 0.5, a: 0, drop: 0.4 } : { ...q, y: q.y - H * 0.7, a: 0 });
    }
    for (const j of [0, 1]) for (let i = 0; i < PER; i++) out.push(p === 2 ? cell(j, i) : { ...cell(j, i), ...(p < 2 ? { y: cell(j, i).y - 26, drop: 0.02 } : { y: cell(j, i).y - H * 0.3 }), a: 0 });
    WATERS.forEach((_, n) => out.push(p === 3 ? water(n) : { ...water(n), ...(p < 3 ? { y: water(n).y - 20, drop: 0.02 } : { y: water(n).y - H * 0.3 }), a: 0 }));
    return out;
  }

  /** three bands of water of one size, a year in each; the count changed between the first and the second */
  const band = (n: number) => {
    const top = phone ? 40 : clamp(H * 0.045, 26, 44), cut = phone ? 74 : clamp(H * 0.115, 78, 108), gap = phone ? 30 : 16, x = phone ? 16 : clamp(W * 0.17, 180, 300);
    const h = (floors[4] - 8 - top - cut - gap) / 3;
    return { x, y: top + n * h + (n > 0 ? cut : 0) + (n > 1 ? gap : 0), w: W - x - (phone ? 16 : 0), h };
  };
  /** the eleven sturgeon and three porpoises: across, down between the light and the bed, length */
  const DEEP: [number, number, number][] = [
    [0.25, 0.975, 0.25], [0.67, 0.99, 0.215], [0.885, 0.9, 0.15], [0.47, 0.885, 0.135], [0.085, 0.86, 0.11], [0.585, 0.815, 0.09], [0.345, 0.81, 0.084], [0.955, 0.79, 0.07], [0.205, 0.775, 0.062], [0.775, 0.785, 0.066], [0.47, 0.76, 0.052],
    [0.6, 0.2, 0.17], [0.775, 0.33, 0.15], [0.5, 0.36, 0.095],
  ];
  const DEEP_SM: typeof DEEP = [
    [0.37, 0.985, 0.56], [0.76, 0.875, 0.42], [0.22, 0.83, 0.34], [0.6, 0.79, 0.25], [0.88, 0.775, 0.2], [0.13, 0.76, 0.18], [0.4, 0.735, 0.17], [0.74, 0.72, 0.15], [0.93, 0.695, 0.13], [0.22, 0.705, 0.13], [0.54, 0.685, 0.11],
    [0.66, 0.3, 0.38], [0.3, 0.375, 0.32], [0.78, 0.395, 0.19],
  ];

  /** eleven places in a net of 100 m², in four rows */
  const PLACES: [number, number][] = [[0.17, 0.16], [0.5, 0.13], [0.815, 0.18], [0.135, 0.41], [0.475, 0.385], [0.785, 0.445], [0.22, 0.655], [0.545, 0.64], [0.825, 0.7], [0.36, 0.885], [0.695, 0.9]];
  const ORDER = [2, 0, 1, 3, 4, 5, 6, 7, 8, 9, 10];
  /** the opening: five to look at, some farther off, the rest a shoal in the haze */
  const NEAR: [number, number, number, boolean, number][] = [
    // x, y, length (of the stage), before the net, tilt: 鳊 鲢 三角鲂 鳙 鳜
    [0.435, 0.6, 0.19, true, 0.02],
    [0.3, 0.27, 0.185, false, -0.03],
    [0.655, 0.36, 0.18, false, 0.03],
    [0.125, 0.52, 0.25, true, 0.02],
    [0.79, 0.66, 0.2, true, -0.04],
  ];
  const NEAR_SM: typeof NEAR = [
    [0.68, 0.7, 0.44, true, 0.02],
    [0.35, 0.22, 0.44, false, -0.03],
    [0.7, 0.39, 0.42, false, 0.03],
    [0.29, 0.55, 0.52, true, 0.02],
    [0.34, 0.88, 0.46, true, -0.04],
  ];
  const scatter = (near: typeof NEAR) => {
    // the shoal is scattered so that no two sit on each other, or on the five
    const r = rand(41), at: [number, number][] = [];
    while (at.length < SHOAL) {
      let best: [number, number] = [0, 0], d = -1;
      for (let k = 0; k < 26; k++) {
        const q: [number, number] = [r(), r()], m = Math.min(9, ...at.map((p) => Math.hypot((p[0] - q[0]) * 1.9, p[1] - q[1])), ...near.map((n) => Math.hypot((n[0] - q[0]) * 0.75, n[1] - 0.12 - q[1]) - 0.06));
        if (m > d) [best, d] = [q, m];
      }
      at.push(best);
    }
    return at;
  };
  const far = scatter(NEAR), farSmall = scatter(NEAR_SM);
  const spread = SLOTS.reduce<Record<string, [number, number][]>>((m, s) => {
    const k = `${s.j}-${s.i}`;
    if (m[k]) return m;
    const r = rand(90 + s.j * 10 + s.i), at: [number, number][] = [];
    while (at.length < s.of) {
      let best: [number, number] = [0, 0], d = -1;
      for (let t = 0; t < 24; t++) {
        const q: [number, number] = [r(), r()], n = Math.min(9, ...at.map((p) => Math.hypot(p[0] - q[0], (p[1] - q[1]) * 1.7)));
        if (n > d) [best, d] = [q, n];
      }
      at.push(best);
    }
    m[k] = at;
    return m;
  }, {});
  const way = Array.from({ length: N }, (_, k) => (k > 26 && k % 9 === 4 ? -1 : 1));
  const luck = (() => {
    const r = rand(17);
    return Array.from({ length: N }, () => [r(), r(), r()]);
  })();

  function shoalAt(p: number): Swim[] {
    const gone = (k: number, s: Swim): Swim => ({ ...s, x: s.x + (s.x < W / 2 ? -1 : 1) * W * 0.4, len: s.len * 1.7, a: 0, roam: 0 });
    const deep = floors[0] - surface(0);
    const first = Array.from({ length: N }, (_, k): Swim => {
      const [a, b, c] = luck[k];
      if (k < 5) {
        const n = (phone ? NEAR_SM : NEAR)[k];
        return { x: n[0] * W, y: surface(0) + (n[1] - 0.06) * deep, len: n[2] * W * (phone ? 1 : clamp(1440 / W, 0.8, 1.25) ** 0.35), a: 1, tilt: n[4], fog: n[3] ? 0 : 0.1, front: n[3], roam: 0 };
      }
      const q = (phone ? farSmall : far)[k % SHOAL], mid = k < 19, shown = k < SHOAL;
      const u = phone ? 1 : clamp(W / 1440, 0.75, 1.3);
      return { x: q[0] * W, y: surface(0) + 24 + q[1] * (deep - 60), len: (mid ? 104 + a * 46 : 46 + a * 34) * u * (phone ? 0.56 : 1), a: shown ? 1 : 0, tilt: (b - 0.5) * 0.14, fog: mid ? 0.24 + c * 0.14 : 0.5 + c * 0.2, front: mid && c > 0.62, roam: mid ? 0.7 : 1 };
    });
    if (p === 0) return first;
    const one = [0, 1].map(pair), base = phone ? one[0].w * 0.242 : Math.min(one[0].w * 0.285, one[0].h * 0.4);
    const second = first.map((s, k): Swim => {
      if (k >= 22) return gone(k, s);
      const i = k < 11 ? 0 : 1, b = one[i], n = ORDER[k % 11], [u, v] = PLACES[n];
      return { x: b.x + u * b.w + b.billow * 0.8, y: b.y + (v * 0.95 + 0.03) * b.h, len: i ? base : base / LONGER, a: 1, tilt: (luck[k % 11][1] - 0.5) * 0.16, fog: 0, front: true, roam: 0 };
    });
    if (p === 1) return second;
    if (p > 2) {
      // the caught fish are gone from here on. A few keep on far off; over the fry pass two old carp
      const from = shoalAt(2), u = phone ? 0.6 : clamp(W / 1440, 0.75, 1.3), b = band(0), c = band(1), mid = (b.y + b.h + c.y) / 2;
      return from.map((s, k): Swim => {
        if (p === 3 && k >= 100 && k < 111) return { x: luck[k][0] * W, y: 40 + luck[k][1] * (floors[3] - 80), len: (40 + 30 * luck[k][2]) * u, a: 1, tilt: 0, fog: 0.74, front: false, roam: 1 };
        if (p === 4 && (k === 1 || k === 3)) return { x: W * (phone ? (k === 1 ? 0.62 : 0.83) : k === 1 ? 0.72 : 0.86), y: mid + (k === 1 ? -3 : 5), len: (k === 1 ? 150 : 178) * (phone ? 0.44 : u), a: 1, tilt: 0.02, fog: 0.05, front: true, roam: 0 };
        return { ...gone(k, s), a: 0 };
      });
    }
    const unit = cell(0, 0).h * (phone ? 0.088 : 0.054);
    return second.map((s, k): Swim => {
      const t = SLOTS[k];
      if (!t) return gone(k, s);
      const b = cell(t.j, t.i), y = YEARS[REACHES[t.j]][t.i], len = sizeOf(y) * unit, [u, v] = spread[`${t.j}-${t.i}`][t.n];
      const px = Math.min(0.32, (len * 0.5) / b.w), py = Math.min(0.24, (len * 0.24) / b.h);
      return { x: b.x + b.billow + (px + u * (1 - 2 * px)) * b.w, y: b.y + (py + 0.02 + v * (0.96 - 2 * py)) * b.h, len, a: 1, tilt: (luck[k][1] - 0.5) * 0.3, fog: 0, front: true, roam: 0 };
    });
  }

  function measure() {
    const r = stage.getBoundingClientRect();
    W = r.width;
    H = r.height;
    phone = W < 768;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const says = stage.querySelector<HTMLElement>("[data-says]")!;
    floors = Array.from(says.children, (e) => says.offsetTop + (e as HTMLElement).offsetTop - 16);
    // the opening net: 540 meshes, laid out long or tall
    const [c, j] = phone ? [18, 30] : [36, 15], small = phone ? [9, 11] : [15, 17];
    nets = [
      knit(c, j, phone ? 6 : 12, phone ? 9 : 22, 3, phone ? [15, 9] : [27, 15]),
      knit(10, 10, phone ? 5 : 6, phone ? 8 : 10, 8, phone ? [15, 9] : [25, 15]),
      knit(10, 10, phone ? 5 : 6, phone ? 8 : 10, 12, phone ? [15, 9] : [25, 15]),
      ...REACHES.flatMap((q, k) => YEARS[q].map((y, i) => knit((phone ? 8 : 9) * (y.net / 540), 7, y.net === 540 ? 3 : 2, y.net === 540 ? 6 : 4, 20 + k * 9 + i, small as [number, number]))),
      ...WATERS.map((w, i) => knit(phone ? 5 : 9, Math.round(Math.max(...w.kg) * (phone ? 2.4 : 3.3)), 4, 4, 50 + i, small as [number, number])),
    ];
    river = flow(pose);
    signs();
    hang = nettle(pose);
    hangNext = hang;
    swim = shoalAt(pose);
    swimNext = swim;
    river = riverNext = flow(pose);
    moving = 1;
  }
  /** the words that go with a thing hang where it hangs */
  function signs() {
    for (const i of [0, 1]) {
      const q = pair(i);
      label(`pair-${i}`, { x: q.x, y: q.y, w: q.w, b: q.y + q.h });
    }
    REACHES.forEach((r, j) => {
      YEARS[r].forEach((_, i) => {
        const q = cell(j, i);
        label(`${r}-${i}`, { x: q.x, y: q.y + q.h, w: q.w, t: q.y, h: q.h });
      });
      const a = cell(j, 0);
      label(r, { x: phone ? a.x : 0, y: a.y, h: a.h, w: phone ? a.w : a.x });
    });
    WATERS.forEach((w, n) => {
      const q = water(n);
      label(`water-${n}`, { x: q.x, y: q.y, w: q.w, a: w.kg[0] * q.scale, b: Math.max(...w.kg.slice(-2, w.kg[4] < w.kg[3] ? undefined : -1), w.kg[4]) * q.scale });
    });
    DRIFT.forEach((_, n) => label(`fry-${n}`, band(n)));
    label("cut", { x: band(0).x, y: band(0).y + band(0).h, h: band(1).y - band(0).y - band(0).h, w: band(0).w });
    const line = floors[5] - (phone ? 30 : 44);
    label("porpoise", { x: phone ? 20 : W * 0.056, y: phone ? 18 : H * 0.07 });
    label("sturgeon", { x: phone ? 20 : W * 0.056, y: line * (phone ? 0.45 : 0.46) });
    const d = drying();
    FISHERS.forEach((_, n) => label(`age-${n}`, { x: d.x + (d.w * n) / 3, y: shore() + (phone ? 12 : 16), w: d.w / 3 }));
    stage.style.setProperty("--col", `${phone ? cell(1, 0).x - cell(0, 0).x : cell(0, 1).x - cell(0, 0).x}px`);
  }

  const TURN = 1700;
  function take(i: number) {
    if (i === pose) return;
    hangWas = hang.map((h) => ({ ...h }));
    swimWas = swim.map((s) => ({ ...s }));
    riverWas = { ...river };
    pose = i;
    hangNext = nettle(i);
    swimNext = shoalAt(i);
    riverNext = flow(i);
    moving = 0;
    t0 = performance.now();
    root.dataset.pose = String(i);
    if (still.matches) {
      moving = 1;
      settle(1, 0);
      draw(3000);
    }
    wake();
  }
  /** everything on its way from where it was to where it is to be */
  function settle(at: number, sec: number) {
    if (at >= 1) river = { ...riverNext };
    else for (const k of RIVER) river[k] = riverWas[k] + (riverNext[k] - riverWas[k]) * ease(at);
    hang = hangNext.map((b, n) => {
      const a = hangWas[n];
      if (!a || at >= 1) return { ...b };
      // the twelve are let down one after another, year by year
      const wait = n >= WATER ? (n - WATER) * 0.06 : n >= FIRST ? ((n - FIRST) % PER) * 0.07 : 0, e = ease(clamp((at - wait) / (1 - (n >= FIRST ? 0.42 : 0.1))));
      const o = {} as Hang;
      for (const k of HANG) o[k] = a[k] + (b[k] - a[k]) * e;
      o.foot = a.foot === b.foot ? b.foot : a.foot.map((f, i) => f + (b.foot[i] - f) * e);
      if (n === 0 && a.a < 0.01) Object.assign(o, { ...b, y: b.y + (1 - e) * 24, drop: 0.2 + 0.8 * e });
      // what leaves is gone early; what comes shows at once and is let down
      o.a = b.a > a.a ? b.a * clamp(e * 5) : a.a * (1 - clamp(e * 2.2));
      return o;
    });
    swim = swimNext.map((b, k) => {
      const go = roam(b, k, sec), a = swimWas[k];
      if (!a || at >= 1) return { ...b, x: go[0], y: go[1] };
      const wait = luck[k][2] * 0.28, e = ease(clamp((at - wait) / 0.72)), o = { ...b };
      const to = { ...b, x: go[0], y: go[1] };
      for (const f of SWIM) o[f] = a[f] + (to[f] - a[f]) * e;
      // it does not go straight there
      o.y += Math.sin(Math.PI * e) * (luck[k][0] - 0.5) * 70;
      o.front = e < 0.5 ? a.front : b.front;
      return o;
    });
  }
  /** a fish that is on its way holds its nose to the current and gains on it slowly */
  function roam(s: Swim, k: number, sec: number): [number, number] {
    const [a, b] = luck[k], dy = Math.sin(sec * (0.22 + a * 0.2) + b * 9) * (3 + s.len * 0.02);
    if (!s.roam) return [s.x + (Math.sin(sec * 0.31 + a * 9) + 0.5 * Math.sin(sec * 0.17 + b * 5)) * s.len * 0.024, s.y + dy * 0.5];
    const room = W + s.len * 2.2, v = -way[k] * s.roam * (7 + 9 * a);
    const x = (((s.x + v * sec + s.len * 1.1) % room) + room) % room;
    return [x - s.len * 1.1, s.y + dy];
  }

  // ---- drawing
  let C: Record<string, Float32Array | [number, number, number]> = {}, dim = 1;
  const twine: [number, number, number][] = [];
  function paint() {
    const cs = getComputedStyle(root), v = (n: string) => rgb(cs.getPropertyValue(n));
    C = { water: new Float32Array(["--ground", "--w1", "--w2", "--w3", "--w4", "--w5", "--w6", "--w7"].flatMap(v)), bank: v("--bank"), line: v("--waterline"), ink: v("--rope-ink"), fog: v("--w3"), far: v("--w5"), grain: v("--grain"), bed: new Float32Array(["--bed-1", "--bed-2", "--bed-3"].flatMap(v)), shore: new Float32Array(["--shore-1", "--shore-2", "--shore-3"].flatMap(v)), deepFog: v("--w6") };
    twine.splice(0, 4, v("--hemp"), v("--tan"), v("--lead"), v("--twine"));
    dim = Number(cs.getPropertyValue("--dim")) || 1;
  }
  const hand = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 };
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const v3 = (l: WebGLUniformLocation | null, c: ArrayLike<number>) => gl.uniform3f(l, c[0], c[1], c[2]);
  function net(n: number, sec: number, over: boolean) {
    const h = hang[n], k = nets[n], drop = h.drop * (n === 0 ? ease(let0) : 1);
    if (h.a < 0.01) return;
    const set = (p: Prog) => {
      gl!.useProgram(p.p);
      gl!.uniform2f(p.u.uSize, W, H);
      gl!.uniform4f(p.u.uBox, h.x, h.y, h.w, h.h);
      gl!.uniform4f(p.u.uForm, h.turn, h.billow, h.slack, 0);
      gl!.uniform4f(p.u.uRun, n === 0 ? river.surf : h.y, drop, k.seed, h.spans);
      gl!.uniform1fv(p.u["uFoot[0]"], h.foot);
      gl!.uniform1f(p.u.uT, sec);
      gl!.uniform1f(p.u.uDpr, dpr);
      gl!.uniform3f(p.u.uHand, hand.x, hand.y, hand.z);
    };
    const col = twine[colour[n]];
    set(M);
    v3(M.u.uCol, col);
    gl!.uniform1f(M.u.uWide, h.wide);
    gl!.uniform1f(M.u.uAlpha, h.a * (over ? 0.5 : 0.9));
    gl!.bindVertexArray(k.mesh);
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, k.segs);
    if (over) return;
    set(R);
    v3(R.u.uCol, col);
    v3(R.u.uInk, C.ink);
    gl!.uniform1f(R.u.uAlpha, h.a);
    gl!.bindVertexArray(rope);
    // on a rope of years, a net runs on to the next one, or ends where another kind begins
    let a = 0, b = 1, cl = 0, cr = 0;
    if (n >= WATER) {
      // one rope down the main river, and one for the two lakes
      const i = n - WATER, last = i === MAIN - 1 || i === WATERS.length - 1, edge = phone ? 0.04 : 0.09;
      a = i === 0 || i === MAIN ? -edge : 0;
      b = last ? 1 + edge : (water(i + 1).x - h.x) / h.w;
    } else if (n >= FIRST) {
      const i = (n - FIRST) % PER, ys = YEARS[REACHES[Math.floor((n - FIRST) / PER)]], pitch = phone ? 0 : (cell(0, 1).x - cell(0, 0).x) / h.w;
      const next = ys[i + 1]?.net === ys[i].net, prev = ys[i - 1]?.net === ys[i].net;
      cr = next || i === PER - 1 ? 0 : 1;
      cl = prev || i === 0 ? 0 : 1;
      b = phone ? 1 : next ? pitch : i === PER - 1 ? 1.1 : 1.16;
      a = phone || prev ? 0 : i === 0 ? -0.12 : -0.1;
    }
    gl!.uniform2f(R.u.uCut, cl, cr);
    const thick = (phone ? 2.4 : 3.6) * (n >= FIRST ? 0.72 : 1);
    gl!.uniform4f(R.u.uRope, a, b, 0, thick);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, (LONG + 1) * 2);
    gl!.uniform2f(R.u.uCut, 0, 0);
    gl!.uniform4f(R.u.uRope, 0, 1, 1, thick * 0.8);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, (LONG + 1) * 2);
    set(T);
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, tackPic);
    gl!.uniform1f(T.u.uAlpha, h.a);
    gl!.uniform1f(T.u.uDim, dim);
    v3(T.u.uFog, C.fog);
    gl!.bindVertexArray(k.tack);
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, k.tacks);
  }
  function fish(front: boolean, sec: number) {
    let n = 0;
    const list = swim.map((s, k) => ({ s, k })).filter(({ s }) => s.front === front && s.a > 0.01).sort((p, q) => q.s.fog - p.s.fog || p.s.len - q.s.len);
    const shown = clamp((let0 - 0.35) / 0.5);
    const seen = born.map((t) => (still.matches ? 1 : clamp((performance.now() - t) / 500)));
    for (const { s, k } of list) now.set([s.x, s.y, s.len, s.a * shown * (seen[kindOf[k]] ?? 0), kindOf[k], way[k], s.tilt, s.fog, luck[k][0] * 6.28, 0.25 + 0.4 * s.roam + 0.2 * luck[k][1]], n++ * 10);
    if (!n) return;
    gl!.useProgram(F.p);
    gl!.uniform2f(F.u.uSize, W, H);
    gl!.uniform1f(F.u.uT, sec);
    gl!.uniform4f(F.u.uTile, BOX[0], BOX[1], BOX[2], BOX[3]);
    gl!.uniform1f(F.u.uDim, dim);
    gl!.uniform1f(F.u.uUp, 0);
    // the haze a distant fish fades into is the colour of the water at that depth
    const low = clamp(-river.surf / H / 0.7);
    v3(F.u.uFog, [0, 1, 2].map((i) => (C.fog[i] as number) * (1 - low) + (C.far[i] as number) * low));
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, fishPic);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, nowBuf);
    gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, now.subarray(0, n * 10));
    gl!.bindVertexArray(shoal);
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, (CUTS + 1) * 2, n);
  }
  /** the sturgeon near the bed, then the porpoises; each comes in from downstream and holds its place */
  function bottom(sec: number) {
    const on = river.deep;
    if (on < 0.02 || born[KINDS.length] === undefined) return;
    const line = (floors[5] - (phone ? 30 : 44)), list = phone ? DEEP_SM : DEEP;
    gl!.useProgram(F.p);
    gl!.uniform2f(F.u.uSize, W, H);
    gl!.uniform1f(F.u.uT, sec);
    gl!.uniform4f(F.u.uTile, BOX[0], BOX[1], BOX[2], BOX[3]);
    gl!.uniform1f(F.u.uDim, dim);
    v3(F.u.uFog, C.deepFog);
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, guestPic);
    gl!.bindBuffer(gl!.ARRAY_BUFFER, guestBuf);
    gl!.bindVertexArray(guests);
    const small = [...list.keys()].reverse();
    for (const whale of [false, true]) {
      let n = 0;
      for (const k of small) {
        if (k > 10 !== whale) continue;
        const [u, v, l] = list[k], [a, b, c] = luck[k + 30], e = ease(clamp(on * 1.5 - c * 0.5)), len = l * W * (phone ? 1 : clamp(1440 / W, 0.8, 1.25) ** 0.4);
        const x = u * W + (whale ? Math.sin(sec * 0.09 + k) * W * 0.035 : Math.sin(sec * 0.14 + a * 9) * len * 0.05);
        const y = v * line - (whale ? 0 : len * 0.07) + Math.sin(sec * (whale ? 0.5 : 0.23) + b * 9) * (whale ? 9 : 2.4);
        guestNow.set([x + (1 - e) * W * 0.34, y, len, e, whale ? 1 : 0, 1, whale ? 0.05 * Math.sin(sec * 0.4 + a * 7) - 0.03 : (b - 0.5) * 0.07, whale ? (k === 13 ? 0.12 : 0.04) : clamp(0.62 - (l / list[0][2]) * 0.62), a * 6.28, whale ? 0.12 : 0.12 * b], n++ * 10);
      }
      gl!.uniform1f(F.u.uUp, whale ? 1 : 0);
      gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, guestNow.subarray(0, n * 10));
      gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, (CUTS + 1) * 2, n);
    }
  }
  function drift(sec: number) {
    if (river.fry < 0.02) return;
    gl!.useProgram(E.p);
    gl!.uniform2f(E.u.uSize, W, H);
    gl!.uniform1f(E.u.uT, sec);
    gl!.uniform1f(E.u.uDpr, dpr);
    gl!.uniform1f(E.u.uBig, phone ? 0.56 : clamp(band(0).h / 118, 0.72, 1.1));
    gl!.uniform1f(E.u.uAlpha, clamp(river.fry * 1.4));
    gl!.uniform1f(E.u.uIn, pose === 4 ? river.fry : 1);
    v3(E.u.uCol, C.grain);
    v3(E.u.uInk, C.ink);
    DRIFT.forEach((d, n) => {
      const q = band(n);
      gl!.uniform4f(E.u.uBand, q.x, q.y, q.w, q.h);
      gl!.bindVertexArray(grains[n]);
      gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, d.grains);
    });
  }
  const put = (t: WebGLTexture, x: number, y: number, w: number, h: number, turn: number, uv: [number, number, number, number], a: number, far = 0) => {
    gl!.useProgram(O.p);
    gl!.uniform2f(O.u.uSize, W, H);
    gl!.uniform2f(O.u.uTurn, Math.cos(turn), Math.sin(turn));
    gl!.uniform4f(O.u.uRect, x, y, w, h);
    gl!.uniform4f(O.u.uUv, ...uv);
    gl!.uniform1f(O.u.uAlpha, a);
    gl!.uniform1f(O.u.uFar, far);
    gl!.uniform1f(O.u.uDim, dim);
    v3(O.u.uFog, C.fog);
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, t);
    gl!.bindVertexArray(prop);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
  };
  function poles() {
    const a = clamp(river.dry * 2 - 1);
    if (a <= 0) return;
    const d = drying();
    FISHERS.forEach((_, n) => {
      const x = d.x + (d.w * n) / 3, top = d.y - (phone ? 12 : 22) - luck[n][0] * 10, foot = ground(x) + (phone ? 7 : 12), w = phone ? 5 : 8.5;
      put(polePic, x, (top + foot) / 2, w, foot - top, (luck[n][1] - 0.5) * 0.035, [0, n * 0.03, 1, 0.9], a);
    });
  }
  function boats() {
    const a = clamp(river.dry * 2 - 1);
    if (a <= 0 || born[KINDS.length + 2] === undefined) return;
    const s = 1 / 2, t = 1 / 3, one = (k: number, x: number, len: number, turn: number, sink: number, far: number) => {
      const h = (len * BOX[3]) / BOX[2];
      // the keel is 146 thousandths below the middle line, and the picture's middle is 75 above it
      put(guestPic, x, ground(x) + sink - len * 0.21 + (1 - a) * 30, len, h, turn, [(k % 2) * s, Math.floor(k / 2) * t, s, t], a, far);
    };
    if (phone) return one(2, W * 0.77, W * 0.42, -0.05, 12, 0);
    const z = clamp(1440 / W, 0.85, 1.15) * W;
    if (born[KINDS.length + 3] !== undefined) one(3, W * 0.945, z * 0.165, 0.02, 8, 0.16);
    one(2, W * 0.812, z * 0.235, -0.045, 40, 0);
  }
  const names = KINDS.map((k) => stage.querySelector<HTMLElement>(`[data-name="${k.id}"]`));
  function draw(ms: number) {
    const sec = ms / 1000;
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.useProgram(W1.p);
    gl!.uniform2f(W1.u.uSize, W, H);
    gl!.uniform1f(W1.u.uDpr, dpr);
    gl!.uniform1f(W1.u.uT, sec);
    gl!.uniform1f(W1.u.uSurf, river.surf);
    gl!.uniform3f(W1.u.uGround, river.bed, river.land, rise());
    gl!.uniform3fv(W1.u["uMud[0]"], (C.bed as Float32Array).map((x, i) => x + ((C.shore as Float32Array)[i] - x) * river.land));
    gl!.uniform3fv(W1.u["uC[0]"], C.water as Float32Array);
    v3(W1.u.uBank, C.bank);
    v3(W1.u.uLine, C.line);
    gl!.bindVertexArray(full);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    fish(false, sec);
    drift(sec);
    poles();
    for (let n = 0; n < nets.length; n++) net(n, sec, false);
    fish(true, sec);
    // the twine passes in front of what it holds
    for (let n = 1; n < WATER; n++) net(n, sec, true);
    bottom(sec);
    boats();
    names.forEach((e, k) => {
      const s = swim[k];
      if (!e || !s || pose) return;
      // over the nape, before the back fin; on a phone a long name goes under the belly, clear of the fish beside it
      const under = phone && e.textContent!.length > 14;
      const x = under ? s.x + s.len * 0.02 : s.x - s.len * [0.09, 0.08, 0.07, 0.06, 0.16][k];
      const y = under ? s.y + s.len * 0.17 : s.y - s.len * [0.165, 0.135, 0.205, 0.15, 0.17][k] - 4;
      e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      e.toggleAttribute("data-under", under);
      e.toggleAttribute("data-deep", (y - river.surf) / H > 0.25);
    });
  }
  let raf = 0, seen = false, last = 0, clock = 0;
  const frame = (ms: number) => {
    raf = 0;
    if (!seen || document.hidden) return;
    const dt = Math.min(50, ms - last || 16);
    last = ms;
    clock += dt;
    if (letAt && let0 < 1) let0 = clamp((ms - letAt) / 2600);
    if (moving < 1) moving = clamp((ms - t0) / TURN);
    settle(moving, clock / 1000);
    const f = 1 - Math.exp(-dt / 160);
    hand.x += (hand.tx - hand.x) * (hand.z < 0.03 ? 1 : f);
    hand.y += (hand.ty - hand.y) * (hand.z < 0.03 ? 1 : f);
    hand.z += (hand.tz - hand.z) * f;
    draw(clock);
    raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (still.matches) {
      settle(1, 3);
      return seen && draw(3000);
    }
    if (!raf && seen) raf = requestAnimationFrame(frame);
  };
  stage.addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect();
    hand.tx = e.clientX - r.left;
    hand.ty = e.clientY - r.top;
    hand.tz = 1;
  });
  stage.addEventListener("pointerleave", () => (hand.tz = 0));
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen && !letAt) letAt = performance.now() + 150;
    if (seen) wake();
  }).observe(stage);
  document.addEventListener("visibilitychange", wake);
  new MutationObserver(() => {
    paint();
    wake();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  still.addEventListener("change", () => {
    let0 = 1;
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

  paint();
  measure();
  read();
  const fit = new ResizeObserver(() => {
    measure();
    wake();
  });
  fit.observe(stage);
  fit.observe(stage.querySelector("[data-says]")!);
  byAndBy([
    ...KINDS.map((k, i) => () => {
      place(fishPic, i, album(k.id, tile));
      born[i] = performance.now();
      wake();
    }),
    ...SHEET.map((g, i) => () => {
      place(guestPic, i, album(g, tile));
      born[KINDS.length + i] = performance.now();
      wake();
    }),
  ]);
  // for the pictures taken of this page: stand still in a given pose
  (root as HTMLElement & { net?: unknown }).net = { take, finish: () => ((let0 = 1), (moving = 1), wake()), time: () => { const a = performance.now(); for (let i = 0; i < 60; i++) { settle(0.5, i / 60); draw(i * 16); } gl.finish(); return (performance.now() - a) / 60; } };
}
