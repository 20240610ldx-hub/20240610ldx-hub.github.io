/**
 * The landscape's stage: keeps the hour, the eye and the things in it, sets them down one behind the
 * other on two grids (quarter-cell flat blocks and whole-cell crisp ASCII signs, signs.ts) and has
 * them printed (press.ts). The hillside, cliff, spit, bank, and bough are rendered purely in
 * directional ASCII symbols on dark rock silhouettes with razor-thin 1-quarter-cell contour rims;
 * the sun/moon carry Lambertian 3D sphere Bayer dot-matrices; far hills are graduated dots.
 *
 * Lengths are cells; x runs from the middle of the picture to the right, y from its foot upward.
 */
import SHEETS from "../../data/land-sheets.json";
import { press } from "./press";
import { at } from "./signs";
import { BOAT, BOAT_SMALL, CAT, CRANE, FARMER, FLYER, house, HUT, INK, INKS, KITE, LETTER, STONES, TOWN, TRAIN, type House, type Sprite } from "./sprites";

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const rgb = (s: string) => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);

/** the four hours, each a poster of its own: a colour for every ink (sprites.ts), in their order */
//        ground disc   halo   far    mid    rock   field  stroke crop   ink    paper  lamp   seal   glint  wave   wall   pane   star   town   crater bridge rim    dim    brick  roof   sunhi  sunlo
const HOURS = [
  /* dawn  */ "faf9f5 d97757 e8ac95 aab4ab 6f837b 1f2d2c 8ea885 5c776d 5f7654 1f2d2c faf9f5 f2b94b c8412c d97757 bcc5bd efe3cc 3c4f4c faf9f5 7a3426 d97757 1f2d2c c8d6bc 384c48 dcd0b8 983d28 eb9976 c86544",
  /* day   */ "c6dcd4 faf9f5 edf5f1 84aba0 4c7d70 13332d 7db697 417a67 4b7d67 13332d faf9f5 f2b94b c8412c faf9f5 7ea398 f6efe0 254a42 faf9f5 3c6c61 faf9f5 13332d d4ead8 244e44 e2d8c3 a84430 cbe1d8 b7d4ca",
  /* dusk  */ "d97757 f8dfae e9a97e bd5e42 98432e 2a1416 a55c48 78342d 6b2c24 2a1416 fbeed2 ffd56b 2a1416 f8dfae b9593d 612721 2a1416 fbeed2 7a3426 f8dfae 2a1416 d18f75 4c2220 4d1e1a 6e291f fff6dc e8be86",
  /* night */ "141413 e8e6dc 5e5d56 4d4c46 86847b 1e1e1c 76746b 4a4942 5c5b53 b9b7ad e8e6dc ffc857 d97757 dcdad0 3a3934 2d2c29 191917 e8e6dc 5c5a52 dcdad0 3d3c37 a8a69c 2c2b28 21201e 3b2823 a09e94 b8b6ac",
].map((h) => new Float32Array(h.split(" ").flatMap(rgb)));
if (HOURS.some((h) => h.length !== INKS.length * 3)) throw new Error("an ink without a colour");
/** how much of the lights is on */
const LIT = [0, 0, 0.72, 1];
const NIGHT = 3;

const PLACES = ["", "gorge", "fields", "steles", "city", "mountains", "viaduct", "dormitory", "tree", "boat", "crane", "cat", "kite", "disc", "water", "train", "window"] as const;
export type Place = Exclude<(typeof PLACES)[number], "">;
const NO = Object.fromEntries(PLACES.map((p, i) => [p, i])) as Record<Place, number>;
/** a window says which one it is */
const WINDOW = 32;
/** small things are given some room around them for the pointer */
const SMALL: Place[] = ["window", "cat", "crane", "kite", "train", "boat", "steles", "city"];
/** … as long as the pointer is on one of these, and not on something nearer */
const BEHIND: Place[] = ["mountains", "water", "disc", "dormitory", "fields", "city"];

export interface Hit {
  place: Place;
  n?: number;
  /** where a made thing begins and ends, in CSS pixels */
  top?: number;
  foot?: number;
}

/** how far off each layer stands: the eye's steps aside move it by so much less */
const Z = { disc: 40, far: 14, mid: 9, town: 9, bridge: 7, hill: 2.7, boat: 2.4, spit: 2, cliff: 1.4, bank: 1.25, bough: 1.1 };

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ink: number;
  life: number;
  sway: number;
}
interface Range {
  w: number;
  h: number;
  /** how high it stands over each column, and the size of the dot in every cell */
  top: Uint8Array;
  dot: Uint8Array;
}

// ---- even noise
const table = (seed: number) => {
  let s = seed;
  return Float32Array.from({ length: 1024 }, () => (s = (s * 16807) % 2147483647) / 2147483647);
};
const RND = table(7919);
const n1 = (x: number, k = 0) => {
  const i = Math.floor(x), f = ease(x - i);
  return mix(RND[(i + k * 97) & 1023], RND[(i + 1 + k * 97) & 1023], f);
};
const hash = (i: number, j = 0) => RND[(i * 131 + j * 719 + ((i * j) % 61)) & 1023];

/** a range of mountains as dots: the side of each that looks to the sun is thick with them */
function range(w: number, peaks: [x: number, h: number, half: number][], light: number, seed: number, most: number): Range {
  const h = Math.ceil(Math.max(...peaks.map((p) => p[1])) + 6), top = new Uint8Array(w), dot = new Uint8Array(w * h);
  for (let i = 0; i < w; i++) {
    let high = 0;
    for (const [x, ph, half] of peaks) high = Math.max(high, ph * (1 - (Math.abs(i - x) / half) ** 1.15));
    top[i] = Math.round(Math.max(0, high + (n1(i * 0.42, seed) - 0.5) * 2.6 + (n1(i * 0.13, seed + 1) - 0.5) * 3));
  }
  for (let i = 0; i < w; i++)
    for (let y = 0; y < top[i]; y++) {
      let t = 0;
      for (const [k, [x, ph, half]] of peaks.entries()) {
        const here = ph * (1 - (Math.abs(i - x) / half) ** 1.15);
        if (y > here + 1.5) continue;
        const side = Math.sign(light - x) || 1, crest = x + (n1((ph - y) * 0.33, seed + 5 + k) - 0.5) * half * 0.5, s = (i - crest) * side, down = (ph - y) / ph;
        const rib = n1((s - (ph - y) * 0.9) * 0.34 + 40, seed + 9 + k);
        const lit = s >= 0 ? (1.05 - s / (half * 0.62)) * (0.35 + 1.05 * rib) : 0.13 + 0.2 * rib * (1 - down);
        t = Math.max(t, lit * mix(1, 0.32, down ** 1.6));
      }
      if (y === top[i] - 1) t = Math.max(t, 0.3);
      dot[y * w + i] = Math.min(most, t > 0.82 ? 5 : t > 0.62 ? 4 : t > 0.42 ? 3 : t > 0.24 ? 2 : t > 0.1 ? 1 : 0);
    }
  return { w, h, top, dot };
}

type Sheet = keyof typeof SHEETS;
/** exact glyph table matching tools/land/cells.py (G channel, 1-indexed) */
const GLYPHS = ' #=~-"^VA&*%/\\|:;.\'+n';
/** ink tiers matching tools/land/cells.py (B channel, 1..4) */
const TIERS = [0, INK.dim, INK.stroke, INK.field, INK.rim];
/** which edges of a sheet go on for ever */
const L = 1, Rt = 2, U = 4, D = 8;
/** farmhouses on the hill, by the points of its sheet */
const HUTS = [[84, 71], [46, 84]];
/** bars of cloud about the disc: where each begins its way past it, and at what height, in its own radii */
const CLOUD = [[0.44, -0.62], [0.62, -0.4], [0.3, -0.12], [0.7, 0.06], [0.1, 0.3]];
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export async function stage(canvas: HTMLCanvasElement, sheets: string, family: string) {
  const im = new Image();
  im.src = sheets;
  await Promise.all([im.decode(), document.fonts.load(`600 16px ${family}`).catch(() => [])]);
  const cut = document.createElement("canvas"), cx = cut.getContext("2d", { willReadFrequently: true })!;
  [cut.width, cut.height] = [im.width, im.height];
  cx.drawImage(im, 0, 0);
  const paper = cx.getImageData(0, 0, im.width, im.height).data;
  const plate = press(canvas, INKS.length, family);

  // ---- the grid
  let W = 0, H = 0, dpr = 1, q = 10, C = 0, R = 0, half = 0, narrow = false;
  let blocks = new Uint8Array(0), marks = new Uint8Array(0), whose = new Uint8Array(0), place = 0;
  let far: Range, mid: Range, home: House;
  /** x and y of each layer when the eye is at rest, and where it goes as one walks in */
  let set: Record<"cliff" | "hill" | "bough" | "spit" | "bank" | "boat" | "bridge" | "town" | "stones", [x: number, y: number]>;
  let hor = 30, sunX = 18, discs: [up: number, r: number][] = [];
  const setting = () => {
    half = C / 2;
    narrow = C < 96;
    if (narrow) {
      hor = Math.round(R * 0.34);
      sunX = Math.round(half * 0.12);
      discs = [[8, 17], [17, 12], [4, 19], [18, 12]];
      set = { cliff: [-half - 11, -4], hill: [half - 45, hor + 28 - 46], bough: [half + 31 - 62, R + 7 - 25], spit: [-half + 2, hor - 22], bank: [half - 46, 0], boat: [0, 14], bridge: [sunX + 16, hor + 6], town: [sunX - 5, hor], stones: [-half + 17, hor - 18] };
      home = house(true);
    } else {
      hor = Math.round(R * 0.335);
      sunX = Math.round(16 + (half - 72) * 0.5);
      discs = [[13, 27], [35, 17], [6, 30], [31, 19]];
      set = { cliff: [-half - 24, -12], hill: [half - 80, hor + 42 - 70], bough: [half + 40 - 99, R + 7.5 - 40], spit: [-half + 4, 9], bank: [half - 80, -14], boat: [sunX - 22, 12], bridge: [sunX + 22, hor + 8], town: [sunX - 8, hor], stones: [-half + 31, 17] };
      home = house(false);
    }
    const w = C + 24, k = narrow ? 0.62 : 1, sun = sunX + w / 2;
    far = range(w, ([[-64, 22, 26], [-46, 26, 24], [-27, 21, 20], [-98, 27, 34], [-128, 22, 30]] as const).map(([x, h, b]) => [x * k + w / 2, h * k, b * k]), sun, 3, 4);
    mid = range(w, ([[-58, 22, 20], [-37, 15, 17], [-78, 17, 24], [-18, 8, 14], [-112, 20, 30]] as const).map(([x, h, b]) => [x * k + w / 2, h * k, b * k]), sun, 21, 5);
  };
  const fit = () => {
    const b = canvas.getBoundingClientRect();
    if (!b.width || !b.height) return false;
    dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(b.width * dpr), h = Math.round(b.height * dpr);
    // ninety cells to the height, or some sixty to the width of a narrow screen; always an even number of points
    const cell = Math.max(4, Math.round((clamp(Math.min(b.height / 90, b.width / 60), 5, 20) * dpr) / 2) * 2);
    if (w === W && h === H && cell === q) return false;
    [W, H, q] = [w, h, cell];
    [C, R] = [Math.ceil(W / q), Math.ceil(H / q)];
    [blocks, marks, whose] = [new Uint8Array(C * R * 16), new Uint8Array(C * R * 2), new Uint8Array(C * R * 16)];
    plate.size(W, H, q);
    setting();
    return true;
  };

  // ---- what changes
  const s = {
    hour: 0,
    dolly: 0,
    pan: [0, 0] as [number, number],
    time: 0,
    born: 0,
    focus: [0, 0, 1, 1] as [number, number, number, number],
    clear: 0,
    lit: new Set<number>(),
    train: -1,
    snow: 0,
    fled: 0,
    catUp: 0,
    quiet: [0, 0, 0, 0] as [number, number, number, number],
    quietFade: 1,
  };
  const leaves: Bit[] = [], lanterns: { x: number; y: number; t: number }[] = [], puffs: Bit[] = [];
  const hourly = (list: number[]) => {
    const i = Math.min(2, Math.floor(s.hour));
    return mix(list[i], list[i + 1], s.hour - i);
  };
  const sun = () => ({ x: sunX - (s.pan[0] * R) / Z.disc, y: hor + hourly(discs.map((d) => d[0])), r: hourly(discs.map((d) => d[1])) * ease(clamp(s.born * 1.6)) });
  const wave = (): [number, number, number] => {
    const d = sun(), x = half + d.x, y = R - d.y, u = s.hour - Math.min(2, Math.floor(s.hour)), reach = Math.hypot(Math.max(x, C - x), Math.max(y, R - y)) + 8;
    return [x, y, u <= 0 ? -9 : u * reach];
  };
  const hourOf = (x: number, y: number) => {
    const w = wave(), i = Math.min(2, Math.floor(s.hour));
    return Math.hypot((x * dpr) / q - w[0], (y * dpr) / q - w[1]) < w[2] ? i + 1 : i;
  };

  // ---- setting things down: qblock operates in quarter-cells (4 per cell), block in half-cells (2 per cell)
  const spots = new Map<number, [x0: number, y0: number, x1: number, y1: number]>();
  const qblock = (qx: number, qy: number, ink: number) => {
    if (qx < 0 || qy < 0 || qx >= C * 4 || qy >= R * 4) return;
    const i = qy * C * 4 + qx;
    blocks[i] = ink;
    whose[i] = place;
    marks[((qy >> 2) * C + (qx >> 2)) * 2] = 0;
  };
  const block = (px: number, py: number, ink: number) => {
    if (px < 0 || py < 0 || px >= C * 2 || py >= R * 2) return;
    const qx = px * 2, qy = py * 2, stride = C * 4;
    const i0 = qy * stride + qx, i1 = i0 + stride;
    blocks[i0] = blocks[i0 + 1] = blocks[i1] = blocks[i1 + 1] = ink;
    whose[i0] = whose[i0 + 1] = whose[i1] = whose[i1 + 1] = place;
    marks[((py >> 1) * C + (px >> 1)) * 2] = 0;
  };
  const mark = (x: number, y: number, sign: number, ink: number) => {
    if (x < 0 || y < 0 || x >= C || y >= R) return;
    const i = (y * C + x) * 2;
    [marks[i], marks[i + 1]] = [sign, ink];
  };
  const bare = (x: number, y: number) => x >= 0 && y >= 0 && x < C && y < R && !blocks[y * 4 * C * 4 + x * 4] && !blocks[(y * 4 + 2) * C * 4 + x * 4 + 2] && !marks[(y * C + x) * 2];
  const spot = (n: number, x0: number, y0: number, x1: number, y1: number) => spots.set(n, [x0 / 2, y0 / 2, x1 / 2, y1 / 2]);
  const spotQ = (n: number, x0: number, y0: number, x1: number, y1: number) => spots.set(n, [x0 / 4, y0 / 4, x1 / 4, y1 / 4]);
  const to = (x: number, y: number, z: number, ax = 0, ay = 0, fx = 0, fy = -10): [number, number] => {
    const off = 1 - ease(clamp(s.born * 1.9 - (z > 5 ? 0.1 : z > 2.2 ? 0.45 : 0.75)));
    return [Math.round((half + x - (s.pan[0] * R) / z + ax * s.dolly + fx * off) * 2), Math.round((R - y + (s.pan[1] * R) / z - ay * s.dolly - fy * off) * 2)];
  };
  const stamp = (g: Sprite, x: number, y: number, inks: Record<string, number> = LETTER) =>
    g.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (r[i] !== " ") block(x + i, y + j, inks[r[i]]);
    });
  const stampQ = (g: Sprite, x: number, y: number, inks: Record<string, number> = LETTER) =>
    g.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (r[i] !== " ") qblock(x + i, y + j, inks[r[i]]);
    });
  /** a painted sheet in dark rock silhouette + thin 1-qcell contour rim + directional ASCII symbols */
  const lay = (name: Sheet, [px, py]: [number, number], more: number, sway = 0) => {
    const [top, w, h] = SHEETS[name], y0 = py - h;
    const foot = (top + h - 1) * im.width;
    let rim = 0;
    if (more & Rt) for (let i = 0; i < w; i++) if (paper[(foot + i) * 4] > 0) { rim = i; break; }
    const [from, till] = [more & L ? 0 : Math.max(0, px), more & Rt ? C * 2 : Math.min(C * 2, px + w)];
    for (let y = more & U ? 0 : Math.max(0, y0); y < (more & D ? R * 2 : Math.min(R * 2, py)); y++) {
      const row = (top + clamp(y - y0, 0, h - 1)) * im.width;
      for (let x = from; x < till; x++) {
        const o = x - px + (sway && y < y0 + h * 0.5 ? Math.round(sway * (1 - (y - y0) / (h * 0.5))) : 0);
        if (y >= y0 + h && more & Rt && o < rim + (y - y0 - h) * 0.8 + 3 * n1(y * 0.4, 12)) continue;
        const u = clamp(o < w ? o : w * 2 - 1 - o, 0, w - 1), p = (row + u) * 4;
        const r = paper[p];
        if (!r) continue;
        if (r === 2 && y < y0 + h) {
          // Razor-thin 1-quarter-cell (2.5px) bright terrace hairline on dark rock
          qblock(x * 2, y * 2, INK.rock);
          qblock(x * 2 + 1, y * 2, INK.rock);
          qblock(x * 2, y * 2 + 1, INK.rim);
          qblock(x * 2 + 1, y * 2 + 1, INK.rim);
        } else {
          block(x, y, INK.rock);
        }
        if (x & 1 && y & 1) {
          const sx = (o + 512) >> 1, sy = (y - y0 + 512) >> 1;
          if (y < y0 + h) {
            const g = paper[p + 1], tier = paper[p + 2];
            if (g > 0 && tier > 0) mark(x >> 1, y >> 1, at(GLYPHS[g]), TIERS[tier]);
          } else {
            const k = hash(sx, sy);
            if (k < 0.24) mark(x >> 1, y >> 1, at(":;/|"[Math.floor((k / 0.24) * 4)]), INK.dim);
          }
        }
      }
    }
  };
  const hushed = (x: number, y: number) => {
    if (s.quietFade <= 0.01) return false;
    const k = dpr / q;
    if (!(x > s.quiet[0] * k && y > s.quiet[1] * k && x < s.quiet[2] * k && y < s.quiet[3] * k)) return false;
    if (s.quietFade >= 0.99) return true;
    return BAYER4[((Math.floor(y) & 3) << 2) | (Math.floor(x) & 3)] / 16 < s.quietFade;
  };
  const ridge = (g: Range, ink: number, z: number, rise: number) => {
    const [ox, oy] = to(-g.w / 2, hor, z, 0, 0, 0, -32), x0 = ox >> 1, foot = (oy >> 1) + rise;
    for (let x = Math.max(0, x0); x < Math.min(C, x0 + g.w); x++)
      for (let y = 0; y < g.top[x - x0]; y++) {
        const j = foot - 1 - y;
        if (j < 0 || j >= R) continue;
        for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) block(x * 2 + a, j * 2 + b, INK.ground);
        const d = g.dot[y * g.w + x - x0];
        if (d && !hushed(x, j)) mark(x, j, d, ink);
      }
  };

  const furnish = () => {
    blocks.fill(0);
    marks.fill(0);
    whose.fill(NO.mountains);
    spots.clear();
    const T = s.time, on = hourly(LIT), small = narrow, d = sun(), dx = half + d.x, dy = R - d.y, water = R - hor;
    const [, , q2, q3] = s.quiet.map((v) => (v * dpr) / q);

    // ---- the sky
    const dark = clamp((s.hour - 2.1) * 2), dawn = clamp(1 - s.hour * 1.35), dayLift = clamp(1 - Math.abs(s.hour - 1) * 1.4);
    if (dark) {
      for (let i = 0; i < C * 0.9; i++) {
        const x = Math.floor(hash(i, 1) * C), y = Math.floor(hash(i, 2) ** 1.3 * water), tw = Math.sin(T * (0.5 + hash(i, 3)) + i * 2.4);
        if (hash(i, 5) < dark && !hushed(x, y)) mark(x, y, hash(i, 4) > 0.8 ? (tw > 0 ? 3 : 2) : hash(i, 4) > 0.4 ? (tw > -0.5 ? 2 : 1) : 1, INK.star);
      }
      const [x, y] = [Math.round(half + (small ? 0.5 : 0.1) * half) - 34, Math.round(R * (small ? 0.5 : 0.12))], arm = Math.sin(T * 0.8) > 0.2 ? 4 : 3;
      if (dark > 0.6) for (let k = -arm; k <= arm; k++) for (const [a, b] of [[k, 0], [0, k]]) mark(x + a, y + b, Math.max(1, 4 - Math.abs(k)), INK.star);
      // Restrained occasional shooting star across the upper-left night sky
      if (dark > 0.45) {
        const cyc = (T + 5.5) % 14.5;
        if (cyc < 0.72) {
          const seq = Math.floor((T + 5.5) / 14.5), t_ = cyc / 0.72;
          const sx0 = Math.round(C * (0.20 + hash(seq, 71) * 0.34)), sy0 = Math.round(water * (0.08 + hash(seq, 72) * 0.20));
          const head = t_ * 14, tail = Math.max(0, head - 5 * (1 - t_ * 0.65));
          for (let st_ = Math.floor(tail); st_ <= Math.floor(head); st_++) {
            const sx = sx0 - st_, sy = sy0 + Math.round(st_ * 0.45);
            if (sx < 0 || sx >= C || sy < 0 || sy >= water || hushed(sx, sy) || !bare(sx, sy)) continue;
            const frac = (st_ - tail) / Math.max(0.5, head - tail);
            mark(sx, sy, frac > 0.72 ? at("/") : frac > 0.38 ? at("-") : 1, INK.star);
          }
        }
      }
    }
    const step = small ? 4 : 5, go = (T * 0.22) % 1, reach = d.r + step * 5;
    if (s.born > 0.5)
      for (let y = Math.max(0, Math.floor(dy - reach)); y < Math.min(water, dy + reach); y++)
        for (let x = Math.max(0, Math.floor(dx - reach)); x < Math.min(C, dx + reach); x++) {
          const u = (Math.hypot(x + 0.5 - dx, y + 0.5 - dy) - d.r) / step - go, k = Math.round(u);
          if (k < 0 || u * step < 0.6 - go * step || Math.abs(u - k) * step > 0.55 || k > 4 * clamp(s.born * 2 - 1) || hushed(x, y) || hushed(x, y - 7)) continue;
          if (d.y - hor < d.r && dy - y < (u * step + d.r) * 0.3) continue;
          mark(x, y, clamp(Math.round(4.5 - (k + go) * 0.85), 1, 4), INK.halo);
        }
    place = NO.disc;
    const r2 = d.r * d.r;
    for (let y = Math.max(0, Math.floor((dy - d.r) * 2)); y < Math.min(water * 2, (dy + d.r) * 2); y++)
      for (let x = Math.max(0, Math.floor((dx - d.r) * 2)); x < Math.min(C * 2, (dx + d.r) * 2); x++) {
        const a = (x + 0.5) / 2 - dx, b = (y + 0.5) / 2 - dy;
        if (a * a + b * b > r2) continue;
        const u = a / d.r, v = b / d.r, sea = Math.hypot(u + 0.36, v + 0.3) < 0.27 || Math.hypot(u + 0.12, v + 0.06) < 0.24 || Math.hypot(u - 0.34, v - 0.34) < 0.2 || Math.hypot(u + 0.42, v - 0.38) < 0.12 || Math.hypot(u - 0.36, v + 0.42) < 0.1;
        block(x, y, sea ? INK.crater : INK.disc);
      }
    // Lambertian 3D sphere halftone inside the disc with 4×4 Bayer ordered dot-matrix,
    // synced cell-by-cell to the radial Bayer wave so the disc pattern never hard-pops mid-transition
    const wv = wave(), baseH = Math.min(2, Math.floor(s.hour)), dr = Math.max(1, d.r);
    for (let y = Math.max(0, Math.floor(dy - d.r)); y < Math.min(water, Math.ceil(dy + d.r)); y++)
      for (let x = Math.max(0, Math.floor(dx - d.r)); x < Math.min(C, Math.ceil(dx + d.r)); x++) {
        const a = x + 0.5 - dx, b = y + 0.5 - dy;
        if (Math.hypot(a, b) > d.r - 0.65) continue;
        const u = a / dr, v = b / dr, z = Math.sqrt(Math.max(0, 1 - u * u - v * v));
        const bayer = BAYER4[((y & 3) << 2) | (x & 3)] / 16 - 0.5;
        const cellH = Math.hypot(x + 0.5 - wv[0], y + 0.5 - wv[1]) + bayer * 5.2 - wv[2] < 0 ? baseH + 1 : baseH;
        if (cellH === 3) {
          const wobble = (n1(x * 0.45 + y * 0.31, 31) - 0.5) * 0.22;
          const maria = Math.min(
            Math.hypot(u + 0.36, v + 0.3) / 0.30,
            Math.hypot(u + 0.12, v + 0.06) / 0.28,
            Math.hypot(u - 0.34, v - 0.34) / 0.24,
            Math.hypot(u + 0.42, v - 0.38) / 0.16,
            Math.hypot(u - 0.36, v + 0.42) / 0.14,
          ) + wobble;
          const limb = Math.hypot(u - 0.48, v - 0.62) + bayer * 0.16;
          const m = maria + bayer * 0.14;
          if (m < 0.56) mark(x, y, at("0"), INK.sunhi);
          else if (m < 0.84) mark(x, y, at("+"), INK.sunhi);
          else if (m < 1.04) mark(x, y, 1, INK.sunhi);
          else if (limb < 0.72) mark(x, y, at("+"), INK.sunhi);
          else if (limb < 1.02) mark(x, y, 1, INK.sunhi);
        } else if (cellH === 1) {
          // Day: pure radiant porcelain-white upper-left, soft reverse celadon Lambertian shade on lower-right
          const shade = 0.42 * u + 0.84 * v + 0.10 * z + bayer * 0.14;
          const sign = shade > 0.64 ? at("*") : shade > 0.40 ? at("o") : shade > 0.18 ? at("+") : shade > 0.02 ? 1 : 0;
          if (sign) mark(x, y, sign, shade > 0.44 ? INK.sunlo : INK.sunhi);
        } else if (cellH === 2) {
          // Dusk: luminous pale-cream upper-left crown fading smoothly into warm golden-peach mid/lower halftone
          const lum = -0.38 * u - 0.82 * v + 0.12 * z + bayer * 0.14;
          if (lum > 0.56) {
            mark(x, y, lum > 0.78 ? at("*") : at("o"), INK.sunhi);
          } else if (lum > 0.04) {
            const sign = lum > 0.36 ? at("o") : lum > 0.18 ? at("+") : 1;
            mark(x, y, sign, INK.sunlo);
          }
        } else {
          // Dawn: velvety coral-peach upper-left halftone (* -> o -> + -> .) fading cleanly into calm lower-right disc
          const lum = -0.38 * u - 0.82 * v + 0.12 * z + bayer * 0.14;
          const sign = lum > 0.70 ? at("*") : lum > 0.44 ? at("o") : lum > 0.18 ? at("+") : lum > 0.00 ? 1 : 0;
          if (sign) mark(x, y, sign, INK.sunhi);
        }
      }
    // Thin 1-qcell tapered bars of cloud cutting cleanly across the disc
    place = NO.mountains;
    for (let i = 0; i < CLOUD.length; i++) {
      const len = Math.round(d.r * (0.7 + hash(i, 40) * 0.6)), span = d.r * 4.4, x0 = Math.floor(dx - span / 2 - len / 2 + ((CLOUD[i][0] * span + T * (0.3 + hash(i, 42) * 0.4)) % span)), y = Math.round(dy + CLOUD[i][1] * d.r);
      for (let x = Math.max(0, x0); x < Math.min(C, x0 + len); x++) {
        if (y < 0 || y >= water || (hash(x - x0, 50 + i) < 0.12 && x > x0 + 2)) continue;
        const inside = Math.hypot(x + 0.5 - dx, y + 0.5 - dy) < d.r - 0.4;
        if (inside) {
          for (let qx = 0; qx < 4; qx++) qblock(x * 4 + qx, y * 4, INK.ground);
          // subtle thin second cloud wisp on longer center bars
          if (x > x0 + 2 && x < x0 + len - 3 && (i & 1)) for (let qx = 0; qx < 4; qx++) qblock(x * 4 + qx, y * 4 + 2, INK.ground);
        } else if (!hushed(x, y) && bare(x, y)) mark(x, y, at("-"), INK.halo);
      }
    }
    ridge(far, INK.far, Z.far, 0);

    // ---- across the water: the town, the nearer hills, the viaduct
    const [tx, ty] = to(...set.town, Z.town, 0, 0, 0, -22), k = small ? 0.6 : 1, cityOn = clamp((s.hour - 1.2) / 1.5);
    place = NO.city;
    for (const [i, [x, w, h]] of TOWN.entries()) {
      const x0 = tx + Math.round((x - 45) * k), hh = Math.round(h * (small ? 0.7 : 1)), ww = Math.max(1, Math.round(w * k));
      for (let a = 0; a < ww; a++)
        for (let b = 1; b <= hh; b++) {
          const isWin = ww > 2 && a > 0 && a < ww - 1 && a % 2 === 1 && b % 2 === 0 && b < hh;
          const lamp = cityOn > 0.02 && isWin && hash(i * 7 + a, b) < cityOn * 0.68;
          const glintWin = !lamp && isWin && hash(i * 11 + a, b) < 0.25;
          block(x0 + a, ty - b, lamp ? INK.lamp : glintWin ? INK.disc : INK.town);
        }
    }
    spot(NO.city, tx - 45 * k, ty - 30 * k, tx + 45 * k, ty);
    place = NO.mountains;
    ridge(mid, INK.mid, Z.mid, 0);

    const [bx, by] = to(...set.bridge, Z.bridge, 0, 0, -C, 0), arch = small ? 10 : 16, deep = small ? 9 : 16, n = Math.ceil((bx + 4) / arch);
    place = NO.viaduct;
    for (let x = Math.max(0, bx - n * arch); x < bx; x++) {
      const u = (((bx - x) % arch) + arch) % arch, a = Math.abs(u - arch / 2), pier = a > arch / 2 - (small ? 1.5 : 2);
      // Sleek 1-qcell open parapet handrail & posts above bridge deck
      qblock(x * 2, by * 2 - 2, INK.bridge);
      qblock(x * 2 + 1, by * 2 - 2, INK.bridge);
      if (u % 2 === 0) qblock(x * 2, by * 2 - 1, INK.bridge);
      block(x, by, INK.bridge);
      block(x, by + 1, INK.bridge);
      for (let y = 2; y < deep; y++) if (pier || (y < arch / 2 && Math.hypot(a, arch / 2 - y + 1) > arch / 2 - 1)) block(x, by + y, INK.bridge);
    }
    spot(NO.viaduct, bx - n * arch, by - 2, bx, by + deep);
    if (s.train >= 0) {
      place = NO.train;
      const len = TRAIN[1].length, x0 = Math.round(mix(-len, bx, s.train));
      TRAIN.forEach((r, j) => {
        for (let i = 0; i < r.length; i++) if (r[i] !== " " && x0 + i < bx) block(x0 + i, by - 1 - TRAIN.length + j, r[i] === "l" ? (on > 0.2 ? INK.lamp : INK.paper) : LETTER[r[i]]);
      });
      spot(NO.train, x0, by - 7, Math.min(bx, x0 + len), by - 1);
    }
    place = NO.mountains;
    for (const p of puffs) {
      const [x, y] = to(p.x, p.y, Z.bridge), size = p.life > 0.7 ? 2 : p.life > 0.35 ? 3 : 2;
      for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) if (p.life > 0.35 || (a + b) & 1) block(x + a, y - b, INK.far);
    }

    // ---- the water: the disc reflected in pure ASCII ripples (=, -, ~)
    place = NO.water;
    for (let i = water * 16 * C; i < blocks.length; i++) [blocks[i], whose[i]] = [0, place];
    marks.fill(0, water * C * 2);
    const up = d.y - hor, chord = up < d.r ? Math.sqrt(r2 - up * up) : 0, wide = Math.max(chord, d.r * 0.74);
    for (let y = water; y < R; y++) {
      const e = y - water, deepness = e / Math.max(1, hor);
      const w = wide * (1 - 0.28 * deepness) * (e < 1 ? 0.98 : 0.50 + 0.68 * n1(y * 2.9 + T * 0.32, 4));
      const mid_ = dx + 0.8 * Math.sin(y * 0.85 + T * 0.48);
      if (e === 0 || e % 2 === 0 || n1(y * 4.3, 19) > 0.46) {
        for (let x = Math.max(0, Math.floor(mid_ - w)); x <= Math.min(C - 1, Math.ceil(mid_ + w)); x++) {
          const dist = Math.abs(x - mid_) / Math.max(1, w);
          const v = n1(x * 0.22 + y * 5.7 + T * (y & 1 ? 0.26 : -0.20), 6);
          if (v > 0.16 + 0.46 * deepness + 0.24 * dist) {
            const ch = v > 0.58 - 0.10 * dist ? "=" : v > 0.40 ? "~" : "-";
            mark(x, y, at(ch), INK.glint);
          }
        }
      }
      if (e % 2 === 1) {
        for (let x = 0; x < C; x++) {
          if (!bare(x, y)) continue;
          const u = x + Math.floor(T * (y & 2 ? 0.7 : -0.55)) + 4000, seg = Math.floor(u / 4);
          if (hash(seg, y) < 0.14 && (u % 4) < 3) mark(x, y, at(hash(x, y) < 0.75 ? "~" : "-"), INK.wave);
        }
      }
    }
    // Delicate morning valley mist drifting above the water at dawn, fading out as day rises
    if (dawn > 0.15) {
      for (let i = 0; i < 3; i++) {
        const my = water - 1 - (i % 2), drift = T * (0.28 + i * 0.08);
        const mx0 = Math.floor(((i * 0.27 + 0.08 + drift / C) % 0.68) * C), mlen = 3 + (i % 2);
        for (let k_ = 0; k_ < mlen; k_++) {
          const mx = mx0 + k_;
          if (mx >= 0 && mx < C && my >= 0 && bare(mx, my) && !hushed(mx, my) && hash(mx, i + 90) < dawn)
            mark(mx, my, at(k_ === 1 ? "~" : "-"), INK.wave);
        }
      }
    }
    // Faint twinkling starlight points mirrored across the night river
    if (dark > 0.5) {
      for (let i = 0; i < Math.round(C * 0.14); i++) {
        const x = Math.floor(hash(i, 81) * C), y = water + 1 + Math.floor(hash(i, 82) * Math.max(1, hor - 2));
        if (y >= R || !bare(x, y)) continue;
        const tw = Math.sin(T * (1.2 + hash(i, 83) * 1.1) + i * 3.7);
        if (tw > 0.45) mark(x, y, tw > 0.82 ? 2 : 1, INK.star);
      }
    }

    // cranes: five in a loose line (gliding slightly higher in the open day sky)
    place = NO.crane;
    const high = hor + (small ? 24 : 17) + 2.8 * dayLift, dip = q3 + 8 < water - 9 ? Math.max(0, q3 + 4 - (R - high - 5)) : 0;
    for (let i = 0; i < (small ? 3 : 5); i++) {
      const u = ((T * 0.012 + 0.36) % 1.25) - 0.12, x = -half + u * C + i * (small ? 7 : 8.4) - Math.abs(i - 1.6) * 2 + s.fled * Math.cos(i * 2.2) * 30;
      const y = high - dip * ease(clamp((q2 + 14 - half - x) / 14)) + 1.6 * Math.sin(T * 0.23 + i * 0.7) + (i % 2) * 3.4 + s.fled * (10 + 26 * Math.abs(Math.sin(i * 1.7)));
      const [px, py] = to(x, y, 6), g = CRANE[Math.floor(T * (s.fled > 0.05 ? 9 : 3.2) + i * 1.3) % 4];
      if (!dip && hushed((px - 7) / 2, (py - 3) / 2)) continue;
      stamp(g, px - 6, py - 3);
      if (s.fled < 0.4) spot(WINDOW + 20 + i, px - 7, py - 4, px + 8, py + 4);
    }

    // ---- the hill with its fields, the dormitory on top
    const n_ = small ? "-s" : "", [hx, hy] = to(...set.hill, Z.hill, 0, small ? 0 : -2, 90, -8);
    place = NO.fields;
    lay(`hill${n_}` as Sheet, [hx, hy], Rt | D);
    const scale = small ? 0.66 : 1, field = (x: number, y: number) => [hx + Math.round(x * scale), hy - (small ? 92 : 140) + Math.round(y * scale)] as const;
    for (const [x, y] of small ? HUTS.slice(0, 1) : HUTS) {
      const [a, b] = field(x, y);
      stamp(HUT, a, b - HUT.length, { ...LETTER, n: on > 0.25 ? INK.lamp : INK.pane });
    }
    const step_ = Math.sin(T * 0.07), [ax, ay] = field(66 + 9 * step_, 70);
    stamp(FARMER[Math.abs(Math.cos(T * 0.07)) > 0.2 ? Math.floor(T * 2.5) & 1 : 0], ax, ay - 4);

    // Dormitory: quarter-cell precision on desktop, exact alignment to reference (roof at y=260px -> qy=104)
    const [sw, sh] = [home.rows[0].length, home.rows.length];
    let roofHalfX = 0, roofHalfY = 0, dormHalfW = 0;
    place = NO.dormitory;
    if (home.fine) {
      // hx=128, hy=176 at 1440x900 => qx = (hx + 88) * 2 = 432 (=1080px!), roof top aligned to y=261px matching reference
      const rx = (hx + 88) * 2, ry = (hy - 140 + 46) * 2 - sh;
      stampQ(home.rows, rx, ry);
      spotQ(NO.dormitory, rx, ry, rx + sw, ry + sh);
      home.windows.forEach(([x, y], k) => {
        const lit = s.lit.has(k) !== on * 1.15 > ((k * 7 + 3) % 16) / 16 + 0.14;
        place = WINDOW + k;
        const mullion = lit ? INK.brick : INK.wall;
        for (let a = 0; a < home.paneW; a++)
          for (let b = 0; b < home.paneH; b++) qblock(rx + x + a, ry + y + b, a === 3 || b === 3 ? mullion : lit ? INK.lamp : INK.pane);
        spotQ(place, rx + x - 2, ry + y - 2, rx + x + home.paneW + 2, ry + y + home.paneH + 2);
      });
      roofHalfX = Math.round(rx / 2);
      roofHalfY = Math.round((ry + home.roofY) / 2);
      dormHalfW = Math.round(sw / 2);
    } else {
      const rx = Math.round(hx + 64), ry = hy - 92 + 29 - sh;
      stamp(home.rows, rx, ry);
      spot(NO.dormitory, rx, ry, rx + sw, ry + sh);
      home.windows.forEach(([x, y], k) => {
        const lit = s.lit.has(k) !== on * 1.15 > ((k * 7 + 3) % 16) / 16 + 0.14;
        place = WINDOW + k;
        for (let a = 0; a < home.paneW; a++) for (let b = 0; b < home.paneH; b++) block(rx + x + a, ry + y + b, lit ? INK.lamp : INK.pane);
        spot(place, rx + x - 1, ry + y - 1, rx + x + home.paneW + 1, ry + y + home.paneH + 1);
      });
      roofHalfX = rx;
      roofHalfY = ry + home.roofY;
      dormHalfW = sw;
    }

    // Cat on the roof
    const wake = s.hour > 1.82 || s.catUp > 0, u = T * 0.3, walk = wake ? Math.round(dormHalfW * (0.42 + 0.14 * Math.sin(u))) : Math.round(dormHalfW * 0.44);
    place = NO.cat;
    const cat = !wake ? CAT.asleep : Math.abs(Math.cos(u)) > 0.3 && Math.floor(T * 5) & 1 ? CAT.step : CAT.awake, left = Math.cos(u) > 0;
    stamp(cat.map((r) => (left && wake ? [...r.padEnd(9)].reverse().join("") : r)), roofHalfX + walk, roofHalfY - cat.length - (s.catUp > 0.6 ? 2 : 0), { i: on > 0.6 ? INK.paper : INK.ink });
    spot(NO.cat, roofHalfX + walk - 1, roofHalfY - 8, roofHalfX + walk + 10, roofHalfY + 1);

    // Kite over the fields, on a delicate 1-qcell dotted line (lifts slightly in the daytime breeze)
    if (s.hour < 2.8) {
      place = NO.kite;
      const [fx, fy] = [roofHalfX + Math.round(dormHalfW * 0.36), roofHalfY - 4], up_ = roofHalfY - (small ? 14 : 16) - Math.round(4 * dayLift) + Math.round((3 + dayLift) * Math.sin(T * 0.83)), over = up_ < q3 * 2 + 2;
      const [kx, ky] = [Math.max(roofHalfX - (small ? 30 : 80), over && !small ? Math.round(q2 * 2) + 12 : 0) + Math.round(4 * Math.sin(T * 0.5)), over && small ? Math.round(q3 * 2) + 2 : up_];
      stamp(FLYER, fx, roofHalfY - 5);
      // Thin 1-qcell dotted catenary string sweeping gently from kite to roof eaves
      const qkx = kx * 2, qky = ky * 2 + 19, qfx = fx * 2, qfy = fy * 2 + 4;
      const steps = Math.max(Math.abs(qkx - qfx), Math.abs(qky - qfy));
      for (let i = 0; i < steps; i += 4) qblock(Math.round(mix(qkx, qfx, i / steps)), Math.round(mix(qky, qfy, i / steps) + Math.sin((i / steps) * 3.14) * (small ? 6 : 12)), INK.ink);
      stampQ(KITE, kx * 2 - 13, ky * 2);
      for (let i = 1; i < 8; i++) {
        qblock(kx * 2 - 4 + Math.round(2.5 * Math.sin(T * 3 + i * 1.1)), ky * 2 + 21 + i * 2, INK.seal);
        qblock(kx * 2 + 4 + Math.round(2.8 * Math.sin(T * 3 + i * 0.9 + 1.2)), ky * 2 + 21 + i * 2, INK.seal);
      }
      spotQ(NO.kite, kx * 2 - 15, ky * 2 - 4, kx * 2 + 15, ky * 2 + 24);
    }

    // ---- the boat, its lanterns, and what the water keeps of it
    const [ox, oy] = to(set.boat[0] + 1.6 * Math.sin(T * 0.11), set.boat[1], Z.boat, small ? 0 : -6, 1, 0, -30), boat = small ? BOAT_SMALL : BOAT, bw = boat[boat.length - 1].length, bob = Math.sin(T * 1.1) > 0.3 ? 1 : 0;
    place = NO.boat;
    for (let j = 1; j < 7; j += 2) {
      const w = bw * (0.62 - j * 0.07) + 2 * Math.sin(T * 1.7 + j);
      for (let i = -w; i < w; i++) if (n1(i * 0.3 + j * 9 + T, 8) > 0.3) block(Math.round(ox + i * 0.8), oy + j + 1, INK.rock);
    }
    stamp(boat, ox - (bw >> 1), oy - boat.length + bob);
    spot(NO.boat, ox - (bw >> 1), oy - boat.length, ox + (bw >> 1), oy + 1);
    for (const l of lanterns) {
      const v = l.t, y = mix(l.y, hor - 0.6, 1 - (1 - v) ** 1.6), x = mix(l.x, sunX - 12, v) + 1.1 * Math.sin(v * 14 + l.x), [px, py] = to(x, y, mix(1.6, 7, v)), a = v < 0.3 ? 4 : v < 0.65 ? 3 : 2;
      place = NO.water;
      for (let i = 0; i < a; i++) for (let j = 0; j < a; j++) block(px + i, py - j, INK.lamp);
      if (Math.floor(T * 3 + l.x) % 3) for (let i = 0; i < a; i++) block(px + i, py + 2, INK.lamp);
    }

    // ---- the banks and the rock at the sides, and the bough overhead
    place = NO.steles;
    lay(`spit${n_}` as Sheet, to(...set.spit, Z.spit, -12, -2, -70, 0), L);
    const [qx, qy] = to(...set.stones, Z.spit, -12, -2, -70, 0);
    stamp(STONES, qx - 14, qy - STONES.length);
    spot(NO.steles, qx - 14, qy - 14, qx + 15, qy);
    place = NO.gorge;
    lay(`cliff${n_}` as Sheet, to(...set.cliff, Z.cliff, -20, 0, -34, 0), L | D);
    place = NO.fields;
    lay(`bank${n_}` as Sheet, to(...set.bank, Z.bank, 12, -9, 20, -26), Rt | D, Math.round(1.4 * Math.sin(T * 0.9)));
    place = NO.tree;
    lay(`bough${n_}` as Sheet, to(...set.bough, Z.bough, 26, 16, 24, 34), U | Rt);
    place = NO.mountains;
    for (const l of leaves) {
      const [x, y] = to(l.x, l.y, 1.15);
      block(x, y, l.ink);
      if (Math.sin(T * 5 + l.sway) > 0) block(x + 1, y, l.ink);
    }
    if (s.snow > 0.02)
      for (let i = 0; i < C * 0.75 * s.snow; i++) {
        const near = hash(i, 63), y = ((hash(i, 62) + T * (0.03 + near * 0.06)) % 1) * R * 2, x = (((hash(i, 61) + 0.014 * Math.sin(T * 0.6 + i) - T * 0.004 * near) % 1) + 1) % 1;
        const [px, py] = [Math.floor(x * C * 2), Math.floor(y)];
        if (!hushed(px / 2, py / 2)) for (let a = 0; a < (near > 0.93 ? 2 : 1); a++) for (let b = 0; b < (near > 0.93 ? 2 : 1); b++) block(px + a, py + b, INK.paper);
      }

    // ---- room for a sentence: whole cells step back
    if (s.clear > 0.02) {
      const [fx, fy, fw, fh] = s.focus.map((v) => (v * dpr) / q), e = ease(clamp(s.clear));
      for (let y = Math.max(0, Math.floor(fy - fh - 3)); y < Math.min(R, fy + fh + 3); y++)
        for (let x = Math.max(0, Math.floor(fx - fw - 3)); x < Math.min(C, fx + fw + 3); x++) {
          const a = Math.max(0, Math.abs(x + 0.5 - fx) - fw * e + 2), b = Math.max(0, Math.abs(y + 0.5 - fy) - fh * e + 2);
          if (Math.hypot(a, b) + (hash(x, y) - 0.5) * 1.6 > 2.4) continue;
          marks[(y * C + x) * 2] = 0;
          for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) blocks[(y * 4 + j) * C * 4 + x * 4 + i] = 255;
        }
    }
  };

  /** what stands at a point of the canvas, in CSS pixels */
  const find = (cx_: number, cy: number): Hit => {
    const x = (cx_ * dpr) / q, y = (cy * dpr) / q, i = clamp(Math.floor(y * 4), 0, R * 4 - 1) * C * 4 + clamp(Math.floor(x * 4), 0, C * 4 - 1);
    const css = (v: number) => (v * q) / dpr, name = (n: number): Place => (n >= WINDOW + 20 ? "crane" : n >= WINDOW ? "window" : (PLACES[n] as Place));
    const near = [...spots].filter(([n, b]) => SMALL.includes(name(n)) && x >= b[0] - 0.5 && x < b[2] + 0.5 && y >= b[1] - 0.5 && y < b[3] + 0.5).sort((a, b) => (a[1][2] - a[1][0]) * (a[1][3] - a[1][1]) - (b[1][2] - b[1][0]) * (b[1][3] - b[1][1]));
    const n = whose[i], hit = near.find(([k]) => k === n || n >= WINDOW || BEHIND.includes(name(n)))?.[0] ?? n, frame = spots.get(name(hit) === "window" ? NO.dormitory : hit);
    return { place: name(hit), n: name(hit) === "window" ? hit - WINDOW : undefined, top: frame && css(frame[1]), foot: frame && css(frame[3]) };
  };

  const card = new Float32Array(3);
  const draw = (dt: number) => {
    s.time += dt;
    for (const l of leaves) {
      l.x += (l.vx + 1.6 * Math.sin(s.time * 2.1 + l.sway)) * dt;
      l.y -= l.vy * dt;
      l.life -= dt * 0.09;
      if (l.y < 9 + (l.sway % 1) * 10) l.vy = l.vx = 0;
    }
    for (const l of lanterns) l.t += dt * 0.028;
    for (const p of puffs) [p.x, p.y, p.life] = [p.x + p.vx * dt, p.y + p.vy * dt, p.life - dt * 0.4];
    const sweep = <T>(a: T[], gone: (x: T) => boolean) => {
      for (let i = a.length; i--; ) if (gone(a[i])) a.splice(i, 1);
    };
    sweep(leaves, (l) => l.life <= 0);
    sweep(lanterns, (l) => l.t >= 1);
    sweep(puffs, (p) => p.life <= 0);
    s.fled = Math.max(0, s.fled - dt * 0.16);
    s.catUp = Math.max(0, s.catUp - dt * 0.25);
    furnish();
    const i = Math.min(2, Math.floor(s.hour));
    card.set(HOURS[night() ? NIGHT : Math.min(2, hourOf(s.focus[0], s.focus[1]))].subarray(0, 3));
    plate.print(blocks, marks, HOURS[i], HOURS[i + 1], card, wave(), INK.ground);
  };
  const night = () => hourOf(W / dpr / 2, 40) === NIGHT;

  return {
    state: s,
    fit,
    draw,
    find,
    night,
    shake(n: number) {
      for (let i = 0; i < n; i++) {
        const r = Math.random(), w = narrow ? 44 : 78;
        leaves.push({ x: set.bough[0] + 4 + r * w, y: R - (narrow ? 2 : 8) - Math.random() * (narrow ? 8 : 16) * r, vx: -2.6 - Math.random() * 3.4, vy: 5 + Math.random() * 6, ink: Math.random() < 0.5 ? INK.rock : INK.field, life: 1.6 + Math.random(), sway: Math.random() * 9 });
      }
    },
    float(cx_: number, cy: number) {
      if (lanterns.length < 24) lanterns.push({ x: (cx_ * dpr) / q - half, y: Math.min(R - (cy * dpr) / q, hor - 2), t: 0 });
    },
    puff() {
      puffs.push({ x: mix(-half - 18, set.bridge[0], s.train) + 17, y: set.bridge[1] + 4, vx: -2.6, vy: 3.4, ink: INK.far, life: 1, sway: 0 });
    },
  };
}
export type Stage = Awaited<ReturnType<typeof stage>>;
