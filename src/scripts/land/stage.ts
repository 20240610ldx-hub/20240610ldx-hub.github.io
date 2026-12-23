/**
 * The landscape's stage: keeps the hour, the eye and the things in it, sets them down one behind the
 * other on two grids (flat blocks and signs, signs.ts) and has them printed (press.ts). Nothing in it
 * is shaded: a thing has one flat colour or two, and what lies far off is dots. It knows nothing of the
 * page around it (index.ts does).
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
//        ground disc   halo   far    mid    rock   field  stroke crop   ink    paper  lamp   seal   glint  wave   wall   pane   star   town   crater bridge
const HOURS = [
  /* dawn  */ "faf9f5 d97757 e8ac95 aab4ab 6f837b 1f2d2c 7f9672 5c776d 5f7654 1f2d2c faf9f5 f2b94b c8412c d97757 bcc5bd efe3cc 3c4f4c faf9f5 7a3426 d97757 1f2d2c",
  /* day   */ "bcd5cd faf9f5 e6f0eb 8fb1a8 5c897d 14352f 6c9f86 3a6c5f 4b7d67 14352f faf9f5 f2b94b c8412c faf9f5 8bada3 f3e9d6 2f5a50 faf9f5 3f7065 faf9f5 14352f",
  /* dusk  */ "d97757 f8dfae f0b38b bd5e42 98432e 2a1416 8f3f2c 73302a 6b2c24 2a1416 fbeed2 ffd56b 2a1416 f8dfae b9593d 612721 2a1416 fbeed2 7a3426 f8dfae 2a1416",
  /* night */ "141413 e8e6dc 5c5b54 53524c 86847b 2b2b28 4d4c46 77756c 6f6d64 b9b7ad e8e6dc ffc857 d97757 d6d4c9 41403b 3d3c37 1c1c1a b9b7ad 66645c c6c3b6 4b4a44",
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
const n2 = (x: number, y: number, k = 0) => {
  const j = Math.floor(y);
  return mix(n1(x, k + j * 13), n1(x, k + (j + 1) * 13), ease(y - j));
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
      // the mountain in front is the lower one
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
/** the signs a sheet carries where its paint was busy: in its dark, in its light */
const SIGNED: Record<string, [string, string]> = { cliff: ["\\\\;", "\\'\\"], hill: ["//'", "\"'\""], bough: ["*'", "\"*^"], spit: ["'", "\"'"], bank: ["'/", "\"'"] };
/** which edges of a sheet go on for ever */
const L = 1, Rt = 2, U = 4, D = 8;
/** farmhouses on the hill, by the points of its sheet */
const HUTS = [[84, 71], [46, 84]];
/** bars of cloud about the disc: where each begins its way past it, and at what height, in its own radii */
const CLOUD = [[0.44, -0.62], [0.62, -0.4], [0.3, -0.12], [0.7, 0.06], [0.1, 0.3]];

export async function stage(canvas: HTMLCanvasElement, sheets: string, family: string) {
  const im = new Image();
  im.src = sheets;
  await Promise.all([im.decode(), document.fonts.load(`600 16px ${family}`)]);
  const cut = document.createElement("canvas"), cx = cut.getContext("2d", { willReadFrequently: true })!;
  [cut.width, cut.height] = [im.width, im.height];
  cx.drawImage(im, 0, 0);
  const paper = Uint8Array.from({ length: im.width * im.height }, ((d) => (_, i) => Math.round(d[i * 4] / 60))(cx.getImageData(0, 0, im.width, im.height).data));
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
      set = { cliff: [-half - 11, -4], hill: [half - 45, hor + 28 - 46], bough: [half + 30 - 62, R + 5 - 25], spit: [-half + 2, hor - 22], bank: [half - 46, 0], boat: [0, 14], bridge: [sunX + 16, hor + 6], town: [sunX - 5, hor], stones: [-half + 17, hor - 18] };
      home = house(2, 2);
    } else {
      hor = Math.round(R * 0.335);
      sunX = Math.round(16 + (half - 72) * 0.5);
      discs = [[13, 27], [35, 17], [6, 30], [31, 19]];
      set = { cliff: [-half - 24, -12], hill: [half - 80, hor + 42 - 70], bough: [half + 39 - 99, R + 5 - 40], spit: [-half + 4, 9], bank: [half - 80, -14], boat: [sunX - 22, 12], bridge: [sunX + 22, hor + 8], town: [sunX - 8, hor], stones: [-half + 31, 17] };
      home = house(4, 3);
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
    [blocks, marks, whose] = [new Uint8Array(C * R * 4), new Uint8Array(C * R * 2), new Uint8Array(C * R * 4)];
    plate.size(W, H, q);
    setting();
    return true;
  };

  // ---- what changes
  const s = {
    /** 0 dawn … 3 night */
    hour: 0,
    /** how far one has walked in, 0..1 */
    dolly: 0,
    /** the eye's steps aside, in screen heights */
    pan: [0, 0] as [number, number],
    time: 0,
    /** 0 an empty sheet … 1 all is there */
    born: 0,
    focus: [0, 0, 1, 1] as [number, number, number, number],
    clear: 0,
    /** windows lit by hand, by number */
    lit: new Set<number>(),
    /** the train's place on the bridge, 0..1; off it otherwise */
    train: -1,
    snow: 0,
    fled: 0,
    catUp: 0,
    /** where the page's own words stand, in CSS pixels: no dots there */
    quiet: [0, 0, 0, 0] as [number, number, number, number],
  };
  const leaves: Bit[] = [], lanterns: { x: number; y: number; t: number }[] = [], puffs: Bit[] = [];
  const hourly = (list: number[]) => {
    const i = Math.min(2, Math.floor(s.hour));
    return mix(list[i], list[i + 1], s.hour - i);
  };
  const sun = () => ({ x: sunX - (s.pan[0] * R) / Z.disc, y: hor + hourly(discs.map((d) => d[0])), r: hourly(discs.map((d) => d[1])) * ease(clamp(s.born * 1.6)) });
  /** the wave the next hour comes in as: its middle in cells from the upper left, and how far it is */
  const wave = (): [number, number, number] => {
    const d = sun(), x = half + d.x, y = R - d.y, u = s.hour - Math.min(2, Math.floor(s.hour)), reach = Math.hypot(Math.max(x, C - x), Math.max(y, R - y)) + 3;
    return [x, y, u <= 0 ? -9 : ease(u) * reach];
  };
  /** which hour's colours a point has, in CSS pixels */
  const hourOf = (x: number, y: number) => {
    const w = wave(), i = Math.min(2, Math.floor(s.hour));
    return Math.hypot((x * dpr) / q - w[0], (y * dpr) / q - w[1]) < w[2] ? i + 1 : i;
  };

  // ---- setting things down. (px, py) count half cells from the upper left
  const spots = new Map<number, [x0: number, y0: number, x1: number, y1: number]>();
  const block = (px: number, py: number, ink: number) => {
    if (px < 0 || py < 0 || px >= C * 2 || py >= R * 2) return;
    const i = py * C * 2 + px;
    blocks[i] = ink;
    whose[i] = place;
    marks[((py >> 1) * C + (px >> 1)) * 2] = 0;
  };
  const mark = (x: number, y: number, sign: number, ink: number) => {
    if (x < 0 || y < 0 || x >= C || y >= R) return;
    const i = (y * C + x) * 2;
    [marks[i], marks[i + 1]] = [sign, ink];
  };
  /** only where nothing has been set down yet */
  const bare = (x: number, y: number) => x >= 0 && y >= 0 && x < C && y < R && !blocks[(y * 4 * C) + x * 2] && !blocks[(y * 4 + 2) * C + x * 2 + 1] && !marks[(y * C + x) * 2];
  const spot = (n: number, x0: number, y0: number, x1: number, y1: number) => spots.set(n, [x0 / 2, y0 / 2, x1 / 2, y1 / 2]);
  /** from the picture's own lengths to half cells: `z` away, moved by (ax, ay) as one walks in, and coming
   *  in from (fx, fy) off its place when the picture is first set up, the far things before the near */
  const to = (x: number, y: number, z: number, ax = 0, ay = 0, fx = 0, fy = -10): [number, number] => {
    const off = 1 - ease(clamp(s.born * 1.9 - (z > 5 ? 0.1 : z > 2.2 ? 0.45 : 0.75)));
    return [Math.round((half + x - (s.pan[0] * R) / z + ax * s.dolly + fx * off) * 2), Math.round((R - y + (s.pan[1] * R) / z - ay * s.dolly - fy * off) * 2)];
  };
  const stamp = (g: Sprite, x: number, y: number, inks: Record<string, number> = LETTER) =>
    g.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (r[i] !== " ") block(x + i, y + j, inks[r[i]]);
    });
  /** a painted sheet, its lower left corner at (px, py) */
  const lay = (name: Sheet, [px, py]: [number, number], more: number, sway = 0) => {
    const [top, w, h] = SHEETS[name], [dark, light] = SIGNED[name.replace("-s", "")], y0 = py - h;
    // where the foot of the sheet begins: below it the shore draws back
    const foot = (top + h - 1) * im.width, rim = more & Rt ? paper.subarray(foot, foot + w).findIndex((v) => v > 0) : 0;
    const [from, till] = [more & L ? 0 : Math.max(0, px), more & Rt ? C * 2 : Math.min(C * 2, px + w)];
    for (let y = more & U ? 0 : Math.max(0, y0); y < (more & D ? R * 2 : Math.min(R * 2, py)); y++) {
      const row = (top + clamp(y - y0, 0, h - 1)) * im.width;
      for (let x = from; x < till; x++) {
        const o = x - px + (sway && y < y0 + h * 0.5 ? Math.round(sway * (1 - (y - y0) / (h * 0.5))) : 0);
        // past its right edge a sheet goes on as in a mirror
        if (y >= y0 + h && more & Rt && o < rim + (y - y0 - h) * 0.8 + 3 * n1(y * 0.4, 12)) continue;
        const u = clamp(o < w ? o : w * 2 - 1 - o, 0, w - 1), v = paper[row + u];
        if (!v) continue;
        // and under its foot there is only rock
        block(x, y, v & 1 || y >= y0 + h ? INK.rock : INK.field);
        if (v > 2 && y < y0 + h && x & 1 && y & 1) {
          const k = hash((o + 512) >> 1, (y - y0 + 512) >> 1), list = v === 3 ? dark : light;
          if (k < 0.8) mark(x >> 1, y >> 1, at(list[Math.floor((k / 0.8) * list.length)]), v === 3 ? INK.stroke : INK.crop);
        }
      }
    }
  };
  /** whether a cell lies under the page's own words */
  const hushed = (x: number, y: number) => ((k) => x > s.quiet[0] * k && y > s.quiet[1] * k && x < s.quiet[2] * k && y < s.quiet[3] * k)(dpr / q);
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
    const dark = clamp((s.hour - 2.1) * 2);
    if (dark) {
      for (let i = 0; i < C * 0.9; i++) {
        const x = Math.floor(hash(i, 1) * C), y = Math.floor(hash(i, 2) ** 1.3 * water), tw = Math.sin(T * (0.5 + hash(i, 3)) + i * 2.4);
        if (hash(i, 5) < dark && !hushed(x, y)) mark(x, y, hash(i, 4) > 0.8 ? (tw > 0 ? 3 : 2) : hash(i, 4) > 0.4 ? (tw > -0.5 ? 2 : 1) : 1, INK.star);
      }
      // and one near enough to have points
      const [x, y] = [Math.round(half + (small ? 0.5 : 0.1) * half) - 34, Math.round(R * (small ? 0.5 : 0.12))], arm = Math.sin(T * 0.8) > 0.2 ? 4 : 3;
      if (dark > 0.6) for (let k = -arm; k <= arm; k++) for (const [a, b] of [[k, 0], [0, k]]) mark(x + a, y + b, Math.max(1, 4 - Math.abs(k)), INK.star);
    }
    // rings of dots going out from the disc, smaller the farther they are
    const step = small ? 4 : 5, go = (T * 0.22) % 1, reach = d.r + step * 5;
    if (s.born > 0.5)
      for (let y = Math.max(0, Math.floor(dy - reach)); y < Math.min(water, dy + reach); y++)
        for (let x = Math.max(0, Math.floor(dx - reach)); x < Math.min(C, dx + reach); x++) {
          const u = (Math.hypot(x + 0.5 - dx, y + 0.5 - dy) - d.r) / step - go, k = Math.round(u);
          if (k < 0 || u * step < 0.6 - go * step || Math.abs(u - k) * step > 0.55 || k > 4 * clamp(s.born * 2 - 1) || hushed(x, y) || hushed(x, y - 7)) continue;
          // a disc that is half set has its rings above it only
          if (d.y - hor < d.r && dy - y < (u * step + d.r) * 0.3) continue;
          mark(x, y, clamp(Math.round(4.5 - (k + go) * 0.85), 1, 4), INK.halo);
        }
    place = NO.disc;
    const r2 = d.r * d.r;
    for (let y = Math.max(0, Math.floor((dy - d.r) * 2)); y < Math.min(water * 2, (dy + d.r) * 2); y++)
      for (let x = Math.max(0, Math.floor((dx - d.r) * 2)); x < Math.min(C * 2, (dx + d.r) * 2); x++) {
        const a = (x + 0.5) / 2 - dx, b = (y + 0.5) / 2 - dy;
        if (a * a + b * b > r2) continue;
        // what the moon has on its face; by day the two inks are one
        const u = a / d.r, v = b / d.r, sea = Math.hypot(u + 0.36, v + 0.3) < 0.27 || Math.hypot(u + 0.12, v + 0.06) < 0.24 || Math.hypot(u - 0.34, v - 0.34) < 0.2 || Math.hypot(u + 0.42, v - 0.38) < 0.12 || Math.hypot(u - 0.36, v + 0.42) < 0.1;
        block(x, y, sea ? INK.crater : INK.disc);
      }
    // bars of cloud: cut out of the disc, drawn in dashes beside it
    place = NO.mountains;
    for (let i = 0; i < CLOUD.length; i++) {
      const len = Math.round(d.r * (0.7 + hash(i, 40) * 0.6)), span = d.r * 4.4, x0 = Math.floor(dx - span / 2 - len / 2 + ((CLOUD[i][0] * span + T * (0.3 + hash(i, 42) * 0.4)) % span)), y = Math.round(dy + CLOUD[i][1] * d.r);
      for (let x = Math.max(0, x0); x < Math.min(C, x0 + len); x++) {
        if (y < 0 || y >= water || (hash(x - x0, 50 + i) < 0.12 && x > x0 + 2)) continue;
        const inside = Math.hypot(x + 0.5 - dx, y + 0.5 - dy) < d.r - 0.4;
        if (inside) for (const k of [0, 1]) block(x * 2 + k, y * 2, INK.ground);
        else if (!hushed(x, y) && bare(x, y)) mark(x, y, at("-"), INK.halo);
      }
    }
    ridge(far, INK.far, Z.far, 0);

    // ---- across the water: the town, the nearer hills, the viaduct
    const [tx, ty] = to(...set.town, Z.town, 0, 0, 0, -22), k = small ? 0.6 : 1;
    place = NO.city;
    for (const [i, [x, w, h]] of TOWN.entries()) {
      const x0 = tx + Math.round((x - 45) * k), hh = Math.round(h * (small ? 0.7 : 1)), ww = Math.max(1, Math.round(w * k));
      for (let a = 0; a < ww; a++)
        for (let b = 1; b <= hh; b++) {
          const lamp = on > 0.3 && ww > 2 && a > 0 && a < ww - 1 && a % 2 === 1 && b % 2 === 0 && b < hh && hash(i * 7 + a, b) < on * 0.62;
          block(x0 + a, ty - b, lamp ? INK.lamp : INK.town);
        }
    }
    spot(NO.city, tx - 45 * k, ty - 30 * k, tx + 45 * k, ty);
    place = NO.mountains;
    ridge(mid, INK.mid, Z.mid, 0);

    const [bx, by] = to(...set.bridge, Z.bridge, 0, 0, -C, 0), arch = small ? 10 : 16, deep = small ? 9 : 16, n = Math.ceil((bx + 4) / arch);
    place = NO.viaduct;
    for (let x = Math.max(0, bx - n * arch); x < bx; x++) {
      const u = (((bx - x) % arch) + arch) % arch, a = Math.abs(u - arch / 2), pier = a > arch / 2 - (small ? 1.5 : 2);
      block(x, by, INK.bridge);
      block(x, by + 1, INK.bridge);
      for (let y = 2; y < deep; y++) if (pier || (y < arch / 2 && Math.hypot(a, arch / 2 - y + 1) > arch / 2 - 1)) block(x, by + y, INK.bridge);
    }
    spot(NO.viaduct, bx - n * arch, by - 2, bx, by + deep);
    if (s.train >= 0) {
      place = NO.train;
      const len = TRAIN[1].length, x0 = Math.round(mix(-len, bx, s.train));
      TRAIN.forEach((r, j) => {
        for (let i = 0; i < r.length; i++) if (r[i] !== " " && x0 + i < bx) block(x0 + i, by - TRAIN.length + j, r[i] === "l" ? (on > 0.2 ? INK.lamp : INK.paper) : LETTER[r[i]]);
      });
      spot(NO.train, x0, by - 6, Math.min(bx, x0 + len), by);
    }
    place = NO.mountains;
    for (const p of puffs) {
      const [x, y] = to(p.x, p.y, Z.bridge), size = p.life > 0.7 ? 2 : p.life > 0.35 ? 3 : 2;
      for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) if (p.life > 0.35 || (a + b) & 1) block(x + a, y - b, INK.far);
    }

    // ---- the water: the disc in it, one bar under another
    place = NO.water;
    for (let i = water * 4 * C; i < blocks.length; i++) [blocks[i], whose[i]] = [0, place];
    marks.fill(0, water * C * 2);
    const up = d.y - hor, chord = up < d.r ? Math.sqrt(r2 - up * up) : 0, wide = Math.max(chord, d.r * 0.62);
    for (let y = water; y < R; y++) {
      const e = y - water, deepness = e / hor;
      if (e < 1 || e % 2 === 0) {
        const w = wide * (1 - 0.35 * deepness) * (e < 1 ? 1.02 : 0.5 + 0.62 * n1(y * 3.1 + T * 0.35, 4)), mid_ = dx + 0.7 * Math.sin(y * 0.9 + T * 0.5);
        for (let x = Math.floor((mid_ - w) * 2); x < (mid_ + w) * 2; x++)
          if (n1(x * 0.12 + y * 7.7 + T * (y & 2 ? 0.28 : -0.22), 6) > 0.14 + 0.72 * deepness) for (const a of [0, 1]) block(x, y * 2 + a, INK.glint);
      } else
        for (let x = 0; x < C; x++) {
          const u = x + Math.floor(T * (y & 2 ? 0.9 : -0.7)) + 4000, seg = Math.floor(u / 5);
          if (hash(seg, y) < 0.17 && bare(x, y)) mark(x, y, at("-"), INK.wave);
        }
    }

    // cranes: five in a loose line, and off in all directions when they are startled
    // they pass under the page's words where there is room above the bridge, all by as much; else behind them
    place = NO.crane;
    const high = hor + (small ? 24 : 17), dip = q3 + 8 < water - 9 ? Math.max(0, q3 + 4 - (R - high - 5)) : 0;
    for (let i = 0; i < (small ? 3 : 5); i++) {
      const u = ((T * 0.012 + 0.36) % 1.25) - 0.12, x = -half + u * C + i * (small ? 7 : 8.4) - Math.abs(i - 1.6) * 2 + s.fled * Math.cos(i * 2.2) * 30;
      const y = high - dip * ease(clamp((q2 + 14 - half - x) / 14)) + 1.6 * Math.sin(T * 0.23 + i * 0.7) + (i % 2) * 3.4 + s.fled * (10 + 26 * Math.abs(Math.sin(i * 1.7)));
      const [px, py] = to(x, y, 6), g = CRANE[Math.floor(T * (s.fled > 0.05 ? 9 : 3.2) + i * 1.3) % 4];
      if (!dip && hushed((px - 7) / 2, (py - 3) / 2)) continue;
      stamp(g, px - 6, py - 3);
      if (s.fled < 0.4) spot(WINDOW + 20 + i, px - 7, py - 4, px + 8, py + 4);
    }

    // ---- the hill with its fields, the dormitory on top; windows come on one by one as it gets dark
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
    const [sw, sh] = [home.rows[0].length, home.rows.length], [rx, ry] = small ? [Math.round(hx + 64), hy - 92 + 27 - sh] : [Math.round(hx + 88), hy - 140 + 41 - sh];
    place = NO.dormitory;
    stamp(home.rows, rx, ry);
    spot(NO.dormitory, rx, ry, rx + sw, ry + sh);
    home.windows.forEach(([x, y], k) => {
      const lit = s.lit.has(k) !== on * 1.25 > ((k * 7) % 16) / 16 + 0.12;
      place = WINDOW + k;
      for (let a = 0; a < home.pane; a++) for (let b = 0; b < home.pane; b++) block(rx + x + a, ry + y + b, lit ? INK.lamp : INK.pane);
      spot(place, rx + x - 1, ry + y - 1, rx + x + home.pane + 1, ry + y + home.pane + 1);
    });
    // on its roof, by day asleep
    const wake = on > 0.6 || s.catUp > 0, u = T * 0.3, walk = wake ? Math.round(sw * (0.42 + 0.14 * Math.sin(u))) : Math.round(sw * 0.44), roof = ry + (small ? 2 : 6);
    place = NO.cat;
    const cat = !wake ? CAT.asleep : Math.abs(Math.cos(u)) > 0.3 && Math.floor(T * 5) & 1 ? CAT.step : CAT.awake, left = Math.cos(u) > 0;
    stamp(cat.map((r) => (left && wake ? [...r.padEnd(9)].reverse().join("") : r)), rx + walk, roof - cat.length - (s.catUp > 0.6 ? 2 : 0), { i: on > 0.6 ? INK.paper : INK.ink });
    spot(NO.cat, rx + walk - 1, roof - 8, rx + walk + 10, roof + 1);

    // a kite over the fields, on a line
    if (s.hour < 2.8) {
      place = NO.kite;
      const top = ry + (small ? 2 : 6), [fx, fy] = [rx + Math.round(sw * 0.36), top - 4], up_ = top - (small ? 14 : 16) + Math.round(3 * Math.sin(T * 0.83)), over = up_ < q3 * 2 + 2;
      // it keeps clear of the page's words: beside them on a wide screen, under them on a narrow one
      const [kx, ky] = [Math.max(rx - (small ? 30 : 84), over && !small ? Math.round(q2 * 2) + 12 : 0) + Math.round(4 * Math.sin(T * 0.5)), over && small ? Math.round(q3 * 2) + 2 : up_];
      stamp(FLYER, fx, top - 5);
      const steps = Math.max(Math.abs(kx - fx), Math.abs(ky - fy));
      for (let i = 0; i < steps; i += 3) block(Math.round(mix(kx, fx, i / steps)), Math.round(mix(ky + 11, fy, i / steps) + Math.sin((i / steps) * 3.14) * (small ? 4 : 9)), INK.ink);
      stamp(KITE, kx - 6, ky);
      for (let i = 1; i < 6; i++) for (const a of [0, 1]) block(kx + a + Math.round(2 * Math.sin(T * 3 + i * 1.3)), ky + 10 + i * 2, INK.seal);
      spot(NO.kite, kx - 8, ky - 2, kx + 9, ky + 12);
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
          for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) blocks[(y * 2 + j) * C * 2 + x * 2 + i] = 255;
        }
    }
  };

  /** what stands at a point of the canvas, in CSS pixels */
  const find = (cx_: number, cy: number): Hit => {
    const x = (cx_ * dpr) / q, y = (cy * dpr) / q, i = clamp(Math.floor(y * 2), 0, R * 2 - 1) * C * 2 + clamp(Math.floor(x * 2), 0, C * 2 - 1);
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
    plate.print(blocks, marks, HOURS[i], HOURS[i + 1], card, wave(), INK.disc);
  };
  /** whether the page's own words, at the head of the picture, stand on the night */
  const night = () => hourOf(W / dpr / 2, 40) === NIGHT;

  return {
    state: s,
    fit,
    draw,
    find,
    night,
    /** a handful of leaves comes down */
    shake(n: number) {
      for (let i = 0; i < n; i++) {
        const r = Math.random(), w = narrow ? 44 : 78;
        leaves.push({ x: set.bough[0] + 4 + r * w, y: R - (narrow ? 2 : 8) - Math.random() * (narrow ? 8 : 16) * r, vx: -2.6 - Math.random() * 3.4, vy: 5 + Math.random() * 6, ink: Math.random() < 0.5 ? INK.rock : INK.field, life: 1.6 + Math.random(), sway: Math.random() * 9 });
      }
    },
    /** a lantern is set on the water at a point of the canvas, in CSS pixels */
    float(cx_: number, cy: number) {
      if (lanterns.length < 24) lanterns.push({ x: (cx_ * dpr) / q - half, y: Math.min(R - (cy * dpr) / q, hor - 2), t: 0 });
    },
    puff() {
      puffs.push({ x: mix(-half - 18, set.bridge[0], s.train) + 17, y: set.bridge[1] + 4, vx: -2.6, vy: 3.4, ink: INK.far, life: 1, sway: 0 });
    },
  };
}
export type Stage = Awaited<ReturnType<typeof stage>>;
