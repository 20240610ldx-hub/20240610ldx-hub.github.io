/**
 * The landscape's stage: keeps the hour, the eye and the things in it, sets them down one behind the
 * other on two grids (points of flat colour, sixteen to a cell, and signs, one to a cell, signs.ts) and
 * has them printed (press.ts). There are no tones in it: a painted sheet has four inks, and where two of
 * them mix a sign is set that is heavier the more there is of the second and turned the way the brush
 * went (typeset). What lies far off is dots. It knows nothing of the page around it (index.ts does).
 *
 * Lengths are cells unless they are called points; x runs from the middle of the picture to the right, y from its foot upward.
 */
import SHEETS from "../../data/land-sheets.json";
import { press } from "./press";
import { at } from "./signs";
import { BOAT as BOAT_, BOAT_SMALL as BOAT_SMALL_, CAT as CAT_, CRANE as CRANE_, FARMER as FARMER_, FLYER as FLYER_, fine, house, HUT as HUT_, INK, INKS, KITE as KITE_, LETTER, STONES as STONES_, TOWN, TRAIN as TRAIN_, type House, type Sprite } from "./sprites";

/** points to a cell, each way */
const F = 4;
const paint = (g: Sprite, f: (c: string, x: number, y: number) => string): Sprite => g.map((r, y) => [...r].map((c, x) => f(c, x, y)).join(""));
/** the folds of the paper lie in shade */
const folded = (g: Sprite, deck: number) => paint(fine(g), (c, x, y) => (c === "p" && y > deck + 2 && (y > deck + 6 ? (x + y) % 2 === 0 : x % 2 === 0 && y % 2 === 0) ? "h" : c === "k" && y < deck && (x + y * 3) % 7 === 0 ? "d" : c));
const BOAT = folded(BOAT_, 21), BOAT_SMALL = folded(BOAT_SMALL_, 13);
const CRANE = CRANE_.map((g) => fine(g)), CAT = { awake: fine(CAT_.awake), step: fine(CAT_.step), asleep: fine(CAT_.asleep) }, FARMER = FARMER_.map((g) => fine(g)), FLYER = fine(FLYER_), TRAIN = paint(fine(TRAIN_, false), (c, _, y) => (c === "b" && y === 9 ? "s" : c));
const HUT = paint(fine(HUT_), (c, x, y) => (c === "t" ? (y < 1 || y % 2 || (x + (y >> 1) * 2) % 4 ? "t" : "T") : c === "w" && (y === 6 || (x + y) % 5 === 0) ? "h" : c));
const KITE = paint(fine(KITE_, false), (c, x, y) => (c === "p" && (x < 1 || y < 1 || x > 24 || y > 20) ? "r" : c));
/** what is written on the stones: lines of small strokes */
const STONES = paint(fine(STONES_), (c, x, y) => (c === "p" ? (y % 2 ? "k" : (x * 7 + y * 5) % 6 ? "p" : "k") : c === "k" && (x + y * 5) % 17 === 0 ? "d" : c));

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const rgb = (s: string) => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);

/** the four hours, each a poster of its own: a colour for every ink (sprites.ts), in their order */
//        ground disc   halo   far    mid    rock   field  stroke crop   ink    paper  lamp   seal   glint  wave   wall   pane   star   town   crater bridge deep   lit    glow   ember  shade  spark  fleck
const HOURS = [
  /* dawn  */ "faf9f5 d97757 e8ac95 aab4ab 6f837b 1f2d2c 7f9672 5c776d 5f7654 1f2d2c faf9f5 f2b94b c8412c d97757 bcc5bd efe3cc 3c4f4c faf9f5 7a3426 d97757 1f2d2c 3f5650 b7c39a eb9672 c05a36 d8c4a1 dfe6c6 e89674",
  /* day   */ "bcd5cd faf9f5 e6f0eb 8fb1a8 5c897d 14352f 6c9f86 3a6c5f 4b7d67 14352f faf9f5 f2b94b c8412c faf9f5 8bada3 f3e9d6 2f5a50 faf9f5 3f7065 faf9f5 14352f 2a5449 a6cbb6 ffffff dbeae4 d9caaf d6eadf cce2da",
  /* dusk  */ "d97757 f8dfae f0b38b bd5e42 98432e 2a1416 8f3f2c 73302a 6b2c24 2a1416 fbeed2 ffd56b 2a1416 f8dfae b9593d 612721 2a1416 fbeed2 7a3426 f8dfae 2a1416 551f1d c97250 fff4d6 f2cb96 4c1f1d eda07a fff4d6",
  /* night */ "141413 e8e6dc 5c5b54 53524c 86847b 1e1e1c 706e65 4f4e48 636159 b9b7ad e8e6dc ffc857 d97757 c8c6bc 41403b 32312e 191917 b9b7ad 605e56 c4c1b4 45443e 353430 96948a f4f2ea d6d4ca 262522 b8b6ac d4d2c7",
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
/** which edges of a sheet go on for ever */
const L = 1, Rt = 2, U = 4, D = 8;
/** farmhouses on the hill, by the points of its sheet */
const HUTS = [[84, 71], [46, 84]];
/** bars of cloud about the disc: where each begins its way past it, and at what height, in its own radii */
const CLOUD = [[0.44, -0.62], [0.62, -0.4], [0.3, -0.12], [0.7, 0.06], [0.1, 0.3]];

/** an even order of thresholds, so that a tone in between is a pattern and not a noise */
const EVEN = (() => {
  let m = [0];
  for (let n = 1; n < 8; n *= 2)
    m = Array.from({ length: n * n * 4 }, (_, i) => {
      const x = i % (n * 2), y = Math.floor(i / (n * 2));
      return m[(y % n) * n + (x % n)] * 4 + [0, 2, 3, 1][(x >= n ? 1 : 0) + (y >= n ? 2 : 0)];
    });
  return Float32Array.from(m, (v) => (v + 0.5) / 64);
})();
const even = (x: number, y: number) => EVEN[(y & 7) * 8 + (x & 7)];

export async function stage(canvas: HTMLCanvasElement, sheets: string, family: string) {
  const im = new Image();
  im.src = sheets;
  // one missing face of the family (its stand-in is a font of the system's, which not every one has) is no reason to go without the picture
  await Promise.all([im.decode(), document.fonts.load(`600 16px ${family}`).catch(() => [])]);
  const cut = document.createElement("canvas"), cx = cut.getContext("2d", { willReadFrequently: true })!;
  [cut.width, cut.height] = [im.width, im.height];
  cx.drawImage(im, 0, 0);
  const data = cx.getImageData(0, 0, im.width, im.height).data;
  const paper = Uint8Array.from({ length: im.width * im.height }, (_, i) => Math.round(data[i * 4] / 50)), brush = Uint8Array.from(paper, (_, i) => Math.round(data[i * 4 + 1] / 30));
  const plate = press(canvas, INKS.length, family);

  // ---- the grid: C × R cells, q wide, each with one sign and F × F points of the width `point`
  let W = 0, H = 0, dpr = 1, q = 10, point = 0, C = 0, R = 0, X = 0, Y = 0, half = 0, narrow = false;
  let blocks = new Uint8Array(0), marks = new Uint8Array(0), whose = new Uint8Array(0), grain = new Uint8Array(0), place = 0;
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
      home = house(4, 4);
    } else {
      hor = Math.round(R * 0.335);
      sunX = Math.round(16 + (half - 72) * 0.5);
      discs = [[13, 27], [35, 17], [6, 30], [31, 19]];
      set = { cliff: [-half - 24, -12], hill: [half - 80, hor + 42 - 70], bough: [half + 39 - 99, R + 5 - 40], spit: [-half + 4, 9], bank: [half - 80, -14], boat: [sunX - 22, 12], bridge: [sunX + 22, hor + 8], town: [sunX - 8, hor], stones: [-half + 31, 17] };
      home = house(8, 6);
    }
    const w = C + 24, k = narrow ? 0.62 : 1, sun = sunX + w / 2;
    far = range(w, ([[-64, 22, 26], [-46, 26, 24], [-27, 21, 20], [-98, 27, 34], [-128, 22, 30]] as const).map(([x, h, b]) => [x * k + w / 2, h * k, b * k]), sun, 3, 4);
    mid = range(w, ([[-58, 22, 20], [-37, 15, 17], [-78, 17, 24], [-18, 8, 14], [-112, 20, 30]] as const).map(([x, h, b]) => [x * k + w / 2, h * k, b * k]), sun, 21, 5);
  };
  const fit = () => {
    const b = canvas.getBoundingClientRect();
    if (!b.width || !b.height) return false;
    // ninety cells to the height, or some sixty to the width of a narrow screen. A point has to be a whole number of
    // the canvas's own; where that is far from the size it should have, the canvas is set finer than the screen
    const own = Math.min(devicePixelRatio || 1, 2), size = clamp(Math.min(b.height / 90, b.width / 60), 5, 20) / F, even_ = Math.max(1, Math.round(size * own)), good = Math.abs(even_ / (size * own) - 1) < 0.05;
    const p = good ? even_ : Math.ceil(size * own), k = good ? own : p / size, w = Math.round(b.width * k), h = Math.round(b.height * k);
    if (w === W && h === H && p === point) return false;
    [W, H, point, q, dpr] = [w, h, p, p * F, k];
    [C, R] = [Math.ceil(W / q), Math.ceil(H / q)];
    [X, Y] = [C * F, R * F];
    [blocks, marks, whose, grain] = [new Uint8Array(X * Y), new Uint8Array(C * R * 2), new Uint8Array(X * Y), new Uint8Array(C * R)];
    plate.size(W, H, point, F);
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
    quietFade: 1,
  };
  const leaves: Bit[] = [], lanterns: { x: number; y: number; t: number }[] = [], puffs: Bit[] = [];
  const hourly = (list: number[]) => {
    const i = Math.min(2, Math.floor(s.hour));
    return mix(list[i], list[i + 1], s.hour - i);
  };
  const sun = () => ({ x: sunX - (s.pan[0] * R) / Z.disc, y: hor + hourly(discs.map((d) => d[0])), r: hourly(discs.map((d) => d[1])) * ease(clamp(s.born * 1.6)) });
  /** the wave the next hour comes in as: its middle in cells from the upper left, and how far it is */
  const wave = (): [number, number, number] => {
    const d = sun(), x = half + d.x, y = R - d.y, u = s.hour - Math.min(2, Math.floor(s.hour)), reach = Math.hypot(Math.max(x, C - x), Math.max(y, R - y)) + 8;
    return [x, y, u <= 0 ? -9 : u * reach];
  };
  /** which hour's colours a point has, in CSS pixels */
  const hourOf = (x: number, y: number) => {
    const w = wave(), i = Math.min(2, Math.floor(s.hour));
    return Math.hypot((x * dpr) / q - w[0], (y * dpr) / q - w[1]) < w[2] ? i + 1 : i;
  };

  // ---- setting things down. (px, py) count points from the upper left
  const spots = new Map<number, [x0: number, y0: number, x1: number, y1: number]>();
  const block = (px: number, py: number, ink: number) => {
    if (px < 0 || py < 0 || px >= X || py >= Y) return;
    const i = py * X + px;
    blocks[i] = ink;
    whose[i] = place;
    marks[((py >> 2) * C + (px >> 2)) * 2] = 0;
  };
  const mark = (x: number, y: number, sign: number, ink: number) => {
    if (x < 0 || y < 0 || x >= C || y >= R) return;
    const i = (y * C + x) * 2;
    [marks[i], marks[i + 1]] = [sign, ink];
  };
  /** only where nothing has been set down yet */
  const bare = (x: number, y: number) => x >= 0 && y >= 0 && x < C && y < R && !marks[(y * C + x) * 2] && !blocks[y * F * X + x * F] && !blocks[(y * F + F - 1) * X + x * F + F - 1];
  const spot = (n: number, x0: number, y0: number, x1: number, y1: number) => spots.set(n, [x0 / F, y0 / F, x1 / F, y1 / F]);
  /** from the picture's own lengths to points: `z` away, moved by (ax, ay) as one walks in, and coming
   *  in from (fx, fy) off its place when the picture is first set up, the far things before the near */
  const to = (x: number, y: number, z: number, ax = 0, ay = 0, fx = 0, fy = -10): [number, number] => {
    const off = 1 - ease(clamp(s.born * 1.9 - (z > 5 ? 0.1 : z > 2.2 ? 0.45 : 0.75)));
    return [Math.round((half + x - (s.pan[0] * R) / z + ax * s.dolly + fx * off) * F), Math.round((R - y + (s.pan[1] * R) / z - ay * s.dolly - fy * off) * F)];
  };
  const stamp = (g: Sprite, x: number, y: number, inks: Record<string, number> = LETTER) =>
    g.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (r[i] !== " ") block(x + i, y + j, inks[r[i]]);
    });
  const TONES = [0, INK.rock, INK.deep, INK.field, INK.lit];
  /** a painted sheet, its lower left corner at (px, py) */
  const lay = (name: Sheet, [px, py]: [number, number], more: number, sway = 0) => {
    const [top, w, h] = SHEETS[name], y0 = py - h, leafy = name.startsWith("bough") ? 1 : 0;
    // where the foot of the sheet begins: below it the shore draws back
    const foot = (top + h - 1) * im.width, rim = more & Rt ? paper.subarray(foot, foot + w).findIndex((v) => v > 0) : 0;
    const [from, till] = [more & L ? 0 : Math.max(0, px), more & Rt ? X : Math.min(X, px + w)];
    for (let y = more & U ? 0 : Math.max(0, y0); y < (more & D ? Y : Math.min(Y, py)); y++) {
      const under = y >= y0 + h, row = (top + clamp(y - y0, 0, h - 1)) * im.width, line = y * X, cells = (y >> 2) * C, middle = (y & 3) === 2;
      const lean = sway && y < y0 + h * 0.5 ? Math.round(sway * (1 - (y - y0) / (h * 0.5))) : 0;
      // under its foot there is only rock, and it draws back in uneven steps
      const back = under && more & Rt ? rim + (y - y0 - h) * 0.8 + 6 * n1(y * 0.2, 12) : -1e9;
      for (let x = from; x < till; x++) {
        const o = x - px + lean;
        if (o < back) continue;
        // past its right edge a sheet goes on as in a mirror
        const u = clamp(o < w ? o : w * 2 - 1 - o, 0, w - 1), v = paper[row + u];
        if (!v) continue;
        const i = line + x;
        blocks[i] = under ? INK.rock : TONES[v];
        whose[i] = place;
        const c = cells + (x >> 2);
        marks[c * 2] = 0;
        if (middle && (x & 3) === 2) {
          const b = brush[row + u];
          grain[c] = under ? 0 : (o >= w && (b === 1 || b === 2) ? 3 - b : b) + leafy * 8;
        }
      }
    }
  };
  /** whether a cell lies under the page's own words (dissolves cleanly in ordered halftone as title fades) */
  const hushed = (x: number, y: number) => {
    if (s.quietFade <= 0.01) return false;
    const k = dpr / q;
    if (!(x > s.quiet[0] * k && y > s.quiet[1] * k && x < s.quiet[2] * k && y < s.quiet[3] * k)) return false;
    if (s.quietFade >= 0.99) return true;
    return even(Math.floor(x), Math.floor(y)) < s.quietFade;
  };
  const ridge = (g: Range, ink: number, z: number) => {
    const [ox, oy] = to(-g.w / 2, hor, z, 0, 0, 0, -32), x0 = ox >> 2, foot = oy >> 2;
    for (let x = Math.max(0, x0); x < Math.min(C, x0 + g.w); x++)
      for (let y = 0; y < g.top[x - x0]; y++) {
        const j = foot - 1 - y;
        if (j < 0 || j >= R) continue;
        for (let b = j * F, i = b * X + x * F; b < j * F + F; b++, i += X) {
          blocks.fill(INK.ground, i, i + F);
          whose.fill(place, i, i + F);
        }
        const d = g.dot[y * g.w + x - x0];
        marks[(j * C + x) * 2] = 0;
        if (d && !hushed(x, j)) mark(x, j, d, ink);
      }
  };

  // ---- the disc, printed once for every size it has and set down where it stands
  let face = new Uint8Array(0), faceOf = "";
  const discAt = (rad: number, night_: boolean) => {
    const key = `${rad}${night_}`, side = rad * 2;
    if (key === faceOf) return face;
    faceOf = key;
    face = new Uint8Array(side * side).fill(255);
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const a = x - rad, b = y - rad;
        if ((a + 0.5) ** 2 + (b + 0.5) ** 2 > rad * rad) continue;
        const u = a / rad, v = b / rad, e = even(a, b);
        // light from the upper left, thickening towards the foot
        const t = v * 0.72 + u * 0.3 + 0.1 * (n2(u * 5 + 9, v * 14 + 9, 3) - 0.5);
        let ink: number = t < -0.12 && (-0.12 - t) * 1.25 > e ? INK.glow : t > 0.02 && (t - 0.02) * 1.35 > e ? INK.ember : INK.disc;
        // what the moon has on its face
        if (night_ && -9 * Math.min(Math.hypot(u + 0.36, v + 0.3) - 0.27, Math.hypot(u + 0.12, v + 0.06) - 0.24, Math.hypot(u - 0.34, v - 0.34) - 0.2, Math.hypot(u + 0.42, v - 0.38) - 0.12, Math.hypot(u - 0.36, v + 0.42) - 0.1) > e) ink = INK.crater;
        face[y * side + x] = ink;
      }
    return face;
  };

  const furnish = () => {
    blocks.fill(0);
    marks.fill(0);
    grain.fill(0);
    whose.fill(NO.mountains);
    spots.clear();
    const T = s.time, on = hourly(LIT), small = narrow, d = sun(), dx = Math.round((half + d.x) * F), dy = Math.round((R - d.y) * F), dr = d.r * F, water = (R - hor) * F;
    const [, , q2, q3] = s.quiet.map((v) => (v * dpr) / point);

    // ---- the sky
    const dark = clamp((s.hour - 2.1) * 2);
    if (dark) {
      for (let i = 0; i < C * 1.2; i++) {
        const x = Math.floor(hash(i, 1) * C), y = Math.floor(hash(i, 2) ** 1.3 * (R - hor)), tw = Math.sin(T * (0.5 + hash(i, 3)) + i * 2.4);
        if (hash(i, 5) < dark && !hushed(x, y)) mark(x, y, hash(i, 4) > 0.9 ? (tw > 0 ? at("+") : 2) : hash(i, 4) > 0.8 ? (tw > 0 ? 3 : 2) : hash(i, 4) > 0.4 ? (tw > -0.5 ? 2 : 1) : 1, INK.star);
      }
      // and one near enough to have points
      const [x, y] = [Math.round(half + (small ? 0.5 : 0.1) * half) - 34, Math.round(R * (small ? 0.5 : 0.12))], arm = Math.sin(T * 0.8) > 0.2 ? 4 : 3;
      if (dark > 0.6) for (let k = -arm; k <= arm; k++) for (const [a, b] of [[k, 0], [0, k]]) mark(x + a, y + b, Math.max(1, 4 - Math.abs(k)), INK.star);
      // Restrained occasional shooting star across the upper-left night sky
      if (dark > 0.45) {
        const cyc = (T + 5.5) % 14.5;
        if (cyc < 0.72) {
          const seq = Math.floor((T + 5.5) / 14.5), t_ = cyc / 0.72;
          const sx0 = Math.round(C * (0.20 + hash(seq, 71) * 0.34)), sy0 = Math.round((R - hor) * (0.08 + hash(seq, 72) * 0.20));
          const head = t_ * 14, tail = Math.max(0, head - 5 * (1 - t_ * 0.65));
          for (let st_ = Math.floor(tail); st_ <= Math.floor(head); st_++) {
            const sx = sx0 - st_, sy = sy0 + Math.round(st_ * 0.45);
            if (sx < 0 || sx >= C || sy < 0 || sy >= R - hor || hushed(sx, sy) || !bare(sx, sy)) continue;
            const frac = (st_ - tail) / Math.max(0.5, head - tail);
            mark(sx, sy, frac > 0.72 ? at("/") : frac > 0.38 ? at("-") : 1, INK.star);
          }
        }
      }
    }
    // rings of dots going out from the disc, smaller the farther they are
    const sx = dx / F, sy = dy / F, sr = dr / F, step = small ? 4 : 5, go = (T * 0.22) % 1, reach = sr + step * 5;
    if (s.born > 0.5)
      for (let y = Math.max(0, Math.floor(sy - reach)); y < Math.min(R - hor, sy + reach); y++)
        for (let x = Math.max(0, Math.floor(sx - reach)); x < Math.min(C, sx + reach); x++) {
          const u = (Math.hypot(x + 0.5 - sx, y + 0.5 - sy) - sr) / step - go, k = Math.round(u);
          if (k < 0 || u * step < 0.6 - go * step || Math.abs(u - k) * step > 0.55 || k > 4 * clamp(s.born * 2 - 1) || hushed(x, y) || hushed(x, y - 7)) continue;
          // a disc that is half set has its rings above it only
          if (d.y - hor < d.r && sy - y < (u * step + sr) * 0.3) continue;
          mark(x, y, clamp(Math.round(4.5 - (k + go) * 0.85), 1, 4), INK.halo);
        }
    place = NO.disc;
    const rad = Math.round(dr), print = rad > 0 ? discAt(rad, s.hour > 2.02) : face;
    for (let y = Math.max(0, dy - rad); y < Math.min(water, dy + rad); y++)
      for (let x = Math.max(0, dx - rad); x < Math.min(X, dx + rad); x++) {
        const ink = print[(y - dy + rad) * rad * 2 + x - dx + rad];
        if (ink < 255) block(x, y, ink);
      }
    // bars of cloud: cut out of the disc, drawn in dashes beside it; each is a few lines of unequal length
    place = NO.mountains;
    for (let i = 0; i < CLOUD.length; i++) {
      const len = Math.round(dr * (0.7 + hash(i, 40) * 0.6)), span = dr * 4.4, x0 = Math.floor(dx - span / 2 - len / 2 + ((CLOUD[i][0] * span + T * (0.3 + hash(i, 42) * 0.4) * F) % span)), y = Math.round(dy + CLOUD[i][1] * dr);
      for (const [j, a, b] of [[-2, 0.34, 0.72], [-1, 0.12, 0.9], [0, 0, 1], [3, 0.3, 0.82], [5, 0.52, 0.7]] as const)
        for (let x = Math.max(0, Math.round(x0 + a * len)); x < Math.min(X, x0 + b * len); x++) {
          if (y + j < 0 || y + j >= water || hash(Math.floor((x - x0) / 5), 50 + i * 5 + j) < 0.1) continue;
          if (Math.hypot(x + 0.5 - dx, y + j + 0.5 - dy) < dr - 1) block(x, y + j, INK.ground);
          else if (!j && (x & 3) === 1) {
            const [m, n] = [x >> 2, y >> 2];
            if (!hushed(m, n) && bare(m, n)) mark(m, n, at("-"), INK.halo);
          }
        }
    }
    ridge(far, INK.far, Z.far);

    // ---- across the water: the town, the nearer hills, the viaduct
    const [tx, ty] = to(...set.town, Z.town, 0, 0, 0, -22), k = small ? 0.6 : 1, cityOn = clamp((s.hour - 1.2) / 1.5);
    place = NO.city;
    for (const [i, [x, w, h]] of TOWN.entries()) {
      const x0 = tx + Math.round((x - 45) * k * 2), hh = Math.round(h * (small ? 0.7 : 1)) * 2 + (i % 3), ww = Math.max(1, Math.round(w * k * 2));
      for (let a = 0; a < ww; a++)
        for (let b = 1; b <= hh; b++) {
          // the light comes round the edge of each house, and there are windows in it
          const pane = ww > 4 && a > 1 && a < ww - 2 && a % 3 === 0 && b % 4 > 1 && b < hh - 2 && b > 3, lamp = pane && cityOn > 0.02 && hash(i * 7 + a, b >> 2) < cityOn * 0.66;
          block(x0 + a, ty - b, lamp ? INK.lamp : (pane && hash(i * 5 + a, b >> 2) < 0.6) || (a < 1 && ww > 4) || (b === hh && ww > 4 && a % 2) ? INK.ember : INK.town);
        }
    }
    spot(NO.city, tx - 90 * k, ty - 60 * k, tx + 90 * k, ty);
    place = NO.mountains;
    ridge(mid, INK.mid, Z.mid);

    const [bx, by] = to(...set.bridge, Z.bridge, 0, 0, -C, 0), arch = small ? 20 : 32, deep = small ? 18 : 32, n = Math.ceil((bx + 8) / arch);
    place = NO.viaduct;
    for (let x = Math.max(0, bx - n * arch); x < bx; x++) {
      const u = (((bx - x) % arch) + arch) % arch, a = Math.abs(u + 0.5 - arch / 2), pier = a > arch / 2 - (small ? 3 : 4);
      // the rail, the deck with its ledge, and the arches, each with a lighter ring of stone
      if (!small && u % 4 === 0) block(x, by - 2, INK.bridge);
      if (!small) block(x, by - 3, INK.bridge);
      for (let y = 0; y < deep; y++) {
        const e = arch / 2 - y + 2, ring = Math.hypot(a, e) - (arch / 2 - 2), solid = y < 4 || pier || (y < arch / 2 + 2 && ring > 0);
        if (!solid) continue;
        const light = y === 4 || (y > 4 && !pier && ring < 1) || (pier && y > arch / 2 && u < arch / 2 && (x + y) % 2 === 0 && y % 6 !== 0);
        block(x, by + y, light ? INK.deep : INK.bridge);
      }
    }
    spot(NO.viaduct, bx - n * arch, by - 4, bx, by + deep);
    if (s.train >= 0) {
      place = NO.train;
      const len = TRAIN[1].length, x0 = Math.round(mix(-len, bx, s.train));
      TRAIN.forEach((r, j) => {
        for (let i = 0; i < r.length; i++) if (r[i] !== " " && x0 + i < bx) block(x0 + i, by - TRAIN.length + j, r[i] === "l" ? (on > 0.2 ? INK.lamp : INK.paper) : LETTER[r[i]]);
      });
      spot(NO.train, x0, by - 12, Math.min(bx, x0 + len), by);
    }
    place = NO.mountains;
    for (const p of puffs) {
      const [x, y] = to(p.x, p.y, Z.bridge), size = p.life > 0.7 ? 4 : p.life > 0.35 ? 6 : 5;
      for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) if (Math.hypot(a - size / 2 + 0.5, b - size / 2 + 0.5) < size / 2 && even(a, b) < p.life * 1.5) block(x + a, y - b, INK.far);
    }

    // ---- the water: the disc reflected in crisp ASCII ripples (=, ~, -), wider apart the nearer they are
    place = NO.water;
    blocks.fill(0, water * X);
    whose.fill(place, water * X);
    marks.fill(0, (R - hor) * C * 2);
    grain.fill(0, (R - hor) * C);
    const waterRow = R - hor, up = d.y - hor, chord = up < d.r ? Math.sqrt(d.r * d.r - up * up) : 0, wide = Math.max(chord, d.r * 0.68);
    for (let y = waterRow; y < R; y++) {
      const e = y - waterRow, near = e / Math.max(1, hor);
      const w_ = wide * (1 - 0.32 * near) * (e < 1 ? 1.0 : 0.50 + 0.64 * n1(y * 2.9 + T * 0.32, 4));
      const mid_ = sx + 0.75 * Math.sin(y * 0.85 + T * 0.48);
      if (e === 0 || e % 2 === 0 || n1(y * 4.3, 19) > 0.48) {
        for (let x = Math.max(0, Math.floor(mid_ - w_)); x <= Math.min(C - 1, Math.ceil(mid_ + w_)); x++) {
          const dist = Math.abs(x - mid_) / Math.max(1, w_);
          const v = n1(x * 0.22 + y * 5.7 + T * (y & 1 ? 0.26 : -0.20), 6);
          if (v > 0.18 + 0.44 * near + 0.24 * dist) {
            const ch = v > 0.58 - 0.08 * dist ? "=" : v > 0.40 ? "~" : "-";
            mark(x, y, at(ch), INK.glint);
          }
        }
      }
    }
    for (let y = waterRow + 1; y < R; y++)
      for (let x = 0; x < C; x++) {
        const row = y * 7, u = x + Math.floor(T * (y & 1 ? 0.9 : -0.7)) + 4000, seg = Math.floor(u / 6), h = hash(seg, row);
        if (h < 0.1 && bare(x, y)) mark(x, y, at(h < 0.04 ? "~" : u % 6 ? "-" : "."), INK.wave);
      }
    // Faint twinkling starlight points mirrored across the night river
    if (dark > 0.5) {
      for (let i = 0; i < Math.round(C * 0.08); i++) {
        const x = Math.floor(hash(i, 81) * C), y = waterRow + 1 + Math.floor(hash(i, 82) * Math.max(1, hor - 2));
        if (y >= R || !bare(x, y)) continue;
        const tw = Math.sin(T * (1.2 + hash(i, 83) * 1.1) + i * 3.7);
        if (tw > 0.55) mark(x, y, 1, INK.star);
      }
    }

    // cranes: five in a loose line, and off in all directions when they are startled
    place = NO.crane;
    const high = hor + (small ? 24 : 17), low = q3 / F, dip = low + 8 < R - hor - 9 ? Math.max(0, low + 4 - (R - high - 5)) : 0;
    for (let i = 0; i < (small ? 3 : 5); i++) {
      const u = ((T * 0.012 + 0.36) % 1.25) - 0.12, x = -half + u * C + i * (small ? 7 : 8.4) - Math.abs(i - 1.6) * 2 + s.fled * Math.cos(i * 2.2) * 30;
      const y = high - dip * ease(clamp((q2 / F + 14 - half - x) / 14)) + 1.6 * Math.sin(T * 0.23 + i * 0.7) + (i % 2) * 3.4 + s.fled * (10 + 26 * Math.abs(Math.sin(i * 1.7)));
      const [px, py] = to(x, y, 6), g = CRANE[Math.floor(T * (s.fled > 0.05 ? 9 : 3.2) + i * 1.3) % 4];
      if (!dip && hushed((px - 14) / F, (py - 6) / F)) continue;
      stamp(g, px - 12, py - 6);
      if (s.fled < 0.4) spot(WINDOW + 20 + i, px - 14, py - 8, px + 16, py + 8);
    }

    // ---- the hill with its fields, the dormitory on top; windows come on one by one as it gets dark
    const n_ = small ? "-s" : "", [hx, hy] = to(...set.hill, Z.hill, 0, small ? 0 : -2, 90, -8);
    place = NO.fields;
    lay(`hill${n_}` as Sheet, [hx, hy], Rt | D);
    const scale = small ? 1.32 : 2, field = (x: number, y: number) => [hx + Math.round(x * scale), hy - (small ? 184 : 280) + Math.round(y * scale)] as const;
    for (const [x, y] of small ? HUTS.slice(0, 1) : HUTS) {
      const [a, b] = field(x, y);
      stamp(HUT, a, b - HUT.length, { ...LETTER, T: INK.ember, n: on > 0.25 ? INK.lamp : INK.pane });
    }
    const step_ = Math.sin(T * 0.07), [ax, ay] = field(66 + 9 * step_, 70);
    stamp(FARMER[Math.abs(Math.cos(T * 0.07)) > 0.2 ? Math.floor(T * 2.5) & 1 : 0], ax, ay - 8);
    const [sw, sh] = [home.rows[0].length, home.rows.length], [rx, ry] = small ? [Math.round(hx + 128), hy - 184 + 54 - sh] : [Math.round(hx + 176), hy - 280 + 96 - sh];
    place = NO.dormitory;
    stamp(home.rows, rx, ry);
    spot(NO.dormitory, rx, ry, rx + sw, ry + sh);
    home.windows.forEach(([x, y], k) => {
      const lit = s.lit.has(k) !== on * 1.25 > ((k * 7) % 16) / 16 + 0.12, m = home.pane;
      place = WINDOW + k;
      // a cross of wood, a curtain drawn to one side or a glint on the glass
      for (let a = 0; a < m; a++)
        for (let b = 0; b < m; b++) {
          const bar = m > 4 && (a === m >> 1 || b === 3), veil = m > 4 && (k % 3 ? a < 1 + (k % 2) : a > m - 2) && b > 3, shine = m > 4 && a + b === 4 + (k % 3);
          block(rx + x + a, ry + y + b, bar ? INK.shade : lit ? (veil ? INK.shade : INK.lamp) : veil ? INK.paper : shine ? INK.stroke : INK.pane);
        }
      spot(place, rx + x - 2, ry + y - 2, rx + x + m + 2, ry + y + m + 2);
    });
    // on its roof, by day asleep
    const wake = on > 0.6 || s.catUp > 0, u = T * 0.3, walk = wake ? Math.round(sw * (0.42 + 0.14 * Math.sin(u))) : Math.round(sw * 0.44), roof = ry + (small ? 4 : 12);
    place = NO.cat;
    const cat = !wake ? CAT.asleep : Math.abs(Math.cos(u)) > 0.3 && Math.floor(T * 5) & 1 ? CAT.step : CAT.awake, left = Math.cos(u) > 0;
    stamp(cat.map((r) => (left && wake ? [...r.padEnd(18)].reverse().join("") : r)), rx + walk, roof - cat.length - (s.catUp > 0.6 ? 4 : 0), { i: on > 0.6 ? INK.paper : INK.ink });
    spot(NO.cat, rx + walk - 2, roof - 16, rx + walk + 20, roof + 2);

    // a kite over the fields, on a line
    if (s.hour < 2.8) {
      place = NO.kite;
      const top = ry + (small ? 4 : 12), [fx, fy] = [rx + Math.round(sw * 0.36), top - 8], up_ = top - (small ? 28 : 32) + Math.round(6 * Math.sin(T * 0.83)), over = up_ < q3 + 4;
      // it keeps clear of the page's words: beside them on a wide screen, under them on a narrow one
      const [kx, ky] = [Math.max(rx - (small ? 60 : 168), over && !small ? Math.round(q2) + 24 : 0) + Math.round(8 * Math.sin(T * 0.5)), over && small ? Math.round(q3) + 4 : up_];
      stamp(FLYER, fx, top - 10);
      const steps = Math.max(Math.abs(kx - fx), Math.abs(ky - fy));
      for (let i = 0; i < steps; i += 1) if (i % 4 < 2) block(Math.round(mix(kx, fx, i / steps)), Math.round(mix(ky + 22, fy, i / steps) + Math.sin((i / steps) * 3.14) * (small ? 8 : 18)), INK.ink);
      stamp(KITE, kx - 12, ky);
      for (const [side, long] of [[-6, 13], [4, 18]]) for (let i = 1; i < long; i++) for (const a of [0, 1]) if (i % 6 || a) block(kx + side + a + Math.round(1.6 * Math.sin(T * 3 + i * 0.45)), ky + 21 + i, INK.seal);
      spot(NO.kite, kx - 16, ky - 4, kx + 18, ky + 24);
    }

    // ---- the boat, its lanterns, and what the water keeps of it
    const [ox, oy] = to(set.boat[0] + 1.6 * Math.sin(T * 0.11), set.boat[1], Z.boat, small ? 0 : -6, 1, 0, -30), boat = small ? BOAT_SMALL : BOAT, bw = boat[boat.length - 1].length, bob = Math.sin(T * 1.1) > 0.3 ? 1 : 0;
    place = NO.boat;
    for (let j = 2; j < 16; j += 3) {
      const w = bw * (0.62 - j * 0.032) + 4 * Math.sin(T * 1.7 + j);
      for (let i = -w; i < w; i++) if (n1(i * 0.15 + j * 9 + T, 8) > 0.24 + j * 0.02) for (const a of j < 6 ? [0, 1] : [0]) block(Math.round(ox + i * 0.8), oy + j + a, INK.rock);
    }
    stamp(boat, ox - (bw >> 1), oy - boat.length + bob);
    spot(NO.boat, ox - (bw >> 1), oy - boat.length, ox + (bw >> 1), oy + 2);
    for (const l of lanterns) {
      const v = l.t, y = mix(l.y, hor - 0.6, 1 - (1 - v) ** 1.6), x = mix(l.x, sunX - 12, v) + 1.1 * Math.sin(v * 14 + l.x), [px, py] = to(x, y, mix(1.6, 7, v)), a = v < 0.3 ? 8 : v < 0.65 ? 6 : 4;
      place = NO.water;
      for (let i = 0; i < a; i++) for (let j = 0; j < a; j++) if ((i > 0 && i < a - 1) || (j > 0 && j < a - 1)) block(px + i, py - j, j < 1 ? INK.seal : INK.lamp);
      if (Math.floor(T * 3 + l.x) % 3) for (let i = 1; i < a - 1; i++) block(px + i, py + 3, INK.lamp);
    }

    // ---- the banks and the rock at the sides, and the bough overhead
    place = NO.steles;
    lay(`spit${n_}` as Sheet, to(...set.spit, Z.spit, -12, -2, -70, 0), L);
    const [qx, qy] = to(...set.stones, Z.spit, -12, -2, -70, 0);
    stamp(STONES, qx - 28, qy - STONES.length);
    spot(NO.steles, qx - 28, qy - 28, qx + 30, qy);
    place = NO.gorge;
    lay(`cliff${n_}` as Sheet, to(...set.cliff, Z.cliff, -20, 0, -34, 0), L | D);
    place = NO.fields;
    lay(`bank${n_}` as Sheet, to(...set.bank, Z.bank, 12, -9, 20, -26), Rt | D, Math.round(2.8 * Math.sin(T * 0.9)));
    place = NO.tree;
    lay(`bough${n_}` as Sheet, to(...set.bough, Z.bough, 26, 16, 24, 34), U | Rt);
    place = NO.mountains;
    typeset(sx, sy, sr, rx / F, ry / F, (rx + sw) / F, (ry + sh) / F, hx / F, (hy - (small ? 184 : 280)) / F);
    for (const l of leaves) {
      const [x, y] = to(l.x, l.y, 1.15), turned = Math.sin(T * 5 + l.sway);
      for (let i = 0; i < (turned > 0 ? 4 : 2); i++) for (let j = 0; j < 2; j++) if (turned <= 0 || (i + j) % 5) block(x + i, y + j, l.ink);
    }
    if (s.snow > 0.02)
      for (let i = 0; i < C * 1.5 * s.snow; i++) {
        const near = hash(i, 63), y = ((hash(i, 62) + T * (0.03 + near * 0.06)) % 1) * Y, x = (((hash(i, 61) + 0.014 * Math.sin(T * 0.6 + i) - T * 0.004 * near) % 1) + 1) % 1;
        const [px, py] = [Math.floor(x * X), Math.floor(y)], size = near > 0.93 ? 3 : near > 0.5 ? 2 : 1;
        if (!hushed(px / F, py / F)) for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) block(px + a, py + b, INK.paper);
      }

    // ---- room for a sentence: whole cells step back
    if (s.clear > 0.02) {
      const [fx, fy, fw, fh] = s.focus.map((v) => (v * dpr) / q), e = ease(clamp(s.clear));
      for (let y = Math.max(0, Math.floor(fy - fh - 3)); y < Math.min(R, fy + fh + 3); y++)
        for (let x = Math.max(0, Math.floor(fx - fw - 3)); x < Math.min(C, fx + fw + 3); x++) {
          const a = Math.max(0, Math.abs(x + 0.5 - fx) - fw * e + 2), b = Math.max(0, Math.abs(y + 0.5 - fy) - fh * e + 2);
          if (Math.hypot(a, b) + (hash(x, y) - 0.5) * 1.6 > 2.4) continue;
          marks[(y * C + x) * 2] = 0;
          for (let j = y * F, i = j * X + x * F; j < y * F + F; j++, i += X) blocks.fill(255, i, i + F);
        }
    }
  };

  // ---- tones become signs:
  // Option A (甲·山坡全用符号): painted sheets (hill, bough, cliff, spit, bank) flatten to deep dark
  // INK.rock silhouettes with razor-thin 1-point terrace contour rims, while their 4-ink quarter-cell
  // luminance & brush direction from sheets.webp are printed purely as directional ASCII symbols.
  // The sun/moon disc (kin === 2) keeps its exact 8×8 Bayer dither and . + o * RAYS typesetting.
  /** by the way the brush went (tools/land/cells.py): 1 / 2 \\ 3 – 4 | 5 none; for leaves the same and 8 */
  const RAMP: Record<number, string[]> = {
    0: [".", ":", "+", "*"], 1: ["'", "/", "/", "%"], 2: ["'", "\\", "\\", "%"], 3: ["-", "~", "=", "#"], 4: ["'", "|", "!", "#"], 5: [":", ";", "+", "*"],
    8: ["'", "^", "*", "&"], 9: ["'", "^", "V", "*"], 10: ["'", "^", "V", "*"], 11: ["~", "^", "*", "&"], 12: ["'", "\"", "^", "*"], 13: ["'", "\"", "*", "&"],
  };
  /** where the light lies: stubble, furrows, blades */
  const BRIGHT: Record<number, string[]> = { 0: [".", ":", "+", "*"], 1: ["'", "/", "/", "V"], 2: ["'", "\\", "\\", "V"], 3: ["-", "\"", "~", "="], 4: ["'", "\"", "|", "!"], 5: [".", ":", "\"", "+"] };
  const RAMPS = Array.from({ length: 16 }, (_, i) => (RAMP[i] ?? RAMP[0]).map(at)), BRIGHTS = Array.from({ length: 16 }, (_, i) => (BRIGHT[i] ?? RAMP[i] ?? RAMP[0]).map(at)), RAYS = [".", "+", "o", "*"].map(at);
  /** 1 for the inks of the land, 2 for those of the disc */
  const KIN = Uint8Array.from(INKS, (_, i) => ([INK.rock, INK.deep, INK.field, INK.lit].includes(i) ? 1 : [INK.disc, INK.glow, INK.ember].includes(i) ? 2 : 0)), KINDS = [[], [INK.rock, INK.deep, INK.field, INK.lit], [INK.disc, INK.glow, INK.ember]];
  const PAINTED = Uint8Array.from({ length: 256 }, (_, i) => +[NO.fields, NO.tree, NO.gorge, NO.steles].includes(i));
  /** how many of the disc cells that are all one tone carry a sign */
  const DENSE = 0.55;
  /** the ink a disc sign is written in, by the one it stands on and the one that was mixed in */
  const pen = (a: number, b: number) => (a === INK.ember ? INK.disc : b === INK.ember ? INK.ember : INK.fleck);
  const tally = new Uint8Array(256);
  const toneVal = (b: number) => (b === INK.lit ? 3 : b === INK.field ? 2 : b === INK.deep ? 1 : 0);
  const typeset = (sx: number, sy: number, sr: number, dormL: number, dormT: number, dormR: number, dormB: number, hillL: number, hillT: number) => {
    // 1. Mark continuous razor-thin 1-point terrace & ridge contour rims directly from sheets.webp:
    //    any field/lit point backed above by field/lit that drops onto rock/deep with dark rock within 2 pts below.
    for (let y = 1; y < Y - 3; y++) {
      const row = y * X;
      for (let x = 1; x < X - 1; x++) {
        const i = row + x, b = blocks[i];
        if (whose[i] !== NO.fields || toneVal(b) < 2) continue;
        if (whose[i - X] !== NO.fields || whose[i + X] !== NO.fields || whose[i + 2 * X] !== NO.fields) continue;
        if (toneVal(blocks[i - X]) >= 2 && toneVal(blocks[i + X]) <= 1 && (toneVal(blocks[i + X]) === 0 || toneVal(blocks[i + 2 * X]) === 0)) {
          blocks[i] = b === INK.lit ? 253 : 254;
        }
      }
    }
    const rimRow = new Uint8Array(C * R), wv = wave(), baseH = Math.min(2, Math.floor(s.hour));
    const landW = new Uint8Array(C * R), landFull = new Uint8Array(C * R), landG = new Uint8Array(C * R);
    const landDeep = new Uint8Array(C * R), landField = new Uint8Array(C * R), landLit = new Uint8Array(C * R);
    // 2a. Flatten painted land sheets to INK.rock (preserving 1-point contour rims) and record exact 4-tone counts
    for (let y = 0; y < R; y++)
      for (let x = 0; x < C; x++) {
        const i0 = y * F * X + x * F, c = y * C + x, w = whose[i0];
        let nDeep = 0, nField = 0, nLit = 0, nLand = 0, nRim = 0;
        for (let j = 0, i = i0; j < F; j++, i += X - F)
          for (let k = 0; k < F; k++, i++) {
            if (!PAINTED[whose[i]]) continue;
            const v = blocks[i];
            if (v === 253) {
              blocks[i] = INK.lit;
              nLit++;
              nLand++;
              nRim++;
            } else if (v === 254) {
              blocks[i] = INK.field;
              nField++;
              nLand++;
              nRim++;
            } else if (KIN[v] === 1) {
              if (v === INK.deep) nDeep++;
              else if (v === INK.field) nField++;
              else if (v === INK.lit) nLit++;
              nLand++;
              blocks[i] = INK.rock;
            }
          }
        if (nLand > 0) {
          landW[c] = w;
          if (nRim >= 2) rimRow[c] = 1;
          if (nLand === 16 && nRim < 2) {
            landFull[c] = 1;
            landDeep[c] = nDeep;
            landField[c] = nField;
            landLit[c] = nLit;
            landG[c] = grain[c];
          }
        }
      }
    // 2b. Coherent orientation smoothing: kill isolated 1-cell brush glitches along horizontal runs
    for (let y = 1; y < R - 1; y++)
      for (let x = 1; x < C - 1; x++) {
        const c = y * C + x;
        if (!landFull[c] || landG[c] >= 8) continue;
        const gl = landG[c - 1], gr = landG[c + 1];
        if (gl && gl === gr && landG[c] !== gl) landG[c] = gl;
      }
    // 2c. Typeset every cell directly from sheets.webp's native 4-ink counts & brush direction
    for (let y = 0; y < R; y++)
      for (let x = 0; x < C; x++) {
        const i0 = y * F * X + x * F, c = y * C + x, first = blocks[i0], w = whose[i0];
        if (landW[c]) {
          if (!landFull[c]) continue;
          const g = landG[c], nDeep = landDeep[c], nField = landField[c], nLit = landLit[c];
          const sunPts = nField + nLit, score = (nDeep + nField * 2 + nLit * 3) / 48, h = hash(x, y);
          if (g >= 8) {
            // Pine bough: keep thin dark twigs pure silhouette; calibrated A/V/&/* crowns
            const up = y > 0 && whose[(y - 1) * F * X + x * F + 2] === NO.tree;
            const dn = y < R - 1 && whose[(y + 1) * F * X + x * F + 2] === NO.tree;
            if ((!up && !dn) || score < 0.22) continue;
            if (score >= 0.70) mark(x, y, at(h < 0.52 ? "&" : "*"), score >= 0.84 ? INK.spark : INK.lit);
            else if (score >= 0.50) mark(x, y, at(h < 0.48 ? "V" : h < 0.80 ? "A" : "*"), score >= 0.60 ? INK.lit : INK.field);
            else if (score >= 0.32) mark(x, y, at(h < 0.40 ? "V" : h < 0.72 ? "A" : "*"), INK.field);
            else mark(x, y, at(h < 0.55 ? "^" : "~"), INK.stroke);
            continue;
          }
          if (!g) {
            if (h < 0.12) mark(x, y, at(":"), INK.deep);
            continue;
          }
          // Spit under the three standing stones: pure sleek horizontal strata (- ~ = #)
          if (w === NO.steles) {
            if (sunPts === 0 && nDeep < 8) continue;
            if (sunPts === 0) mark(x, y, at("-"), INK.stroke);
            else if (sunPts <= 7) mark(x, y, at(sunPts > 3 ? "~" : "-"), INK.stroke);
            else if (nLit < 4) mark(x, y, at(sunPts > 11 ? "=" : "~"), INK.field);
            else mark(x, y, at(nLit >= 8 ? "#" : "="), nLit >= 9 ? INK.lit : INK.field);
            continue;
          }
          // Gorge / left cliff: crisp diagonal/vertical relief without cluttering dark rock
          if (w === NO.gorge) {
            if (sunPts === 0) {
              if (nDeep >= 10 && h < 0.38) mark(x, y, at(g === 2 ? "\\" : g === 4 ? "|" : "/"), INK.deep);
              continue;
            }
            if (sunPts <= 4) mark(x, y, at(g === 2 ? "\\" : g === 3 ? "~" : "/"), INK.stroke);
            else if (sunPts <= 10) mark(x, y, at(g === 3 ? "=" : "%"), INK.field);
            else mark(x, y, at(nLit >= 6 ? "#" : "%"), nLit >= 6 ? INK.lit : INK.field);
            continue;
          }
          // ---- Hill & bank (NO.fields)
          const hx_ = x - hillL, hy_ = y - hillT;
          // Clean dark shadow trough (1 row) directly beneath every bright 1-pt contour rim
          const under1 = y > 0 && rimRow[c - C], under2 = y > 1 && rimRow[c - 2 * C];
          if (under1 && nLit < 10) continue;
          if (under2 && sunPts === 0) continue;
          // Dark rounded shrub knob immediately left of the dormitory stone foundation (& * V / V A A *)
          if (x >= dormL - 6 && x < dormL && y >= dormB - 4 && y <= dormB - 1 && nDeep >= 3) {
            if (nDeep + sunPts >= 6) mark(x, y, at(h < 0.28 ? "&" : h < 0.56 ? "*" : h < 0.80 ? "V" : "A"), sunPts > 0 || nDeep >= 9 ? INK.field : INK.stroke);
            continue;
          }
          // Single neat ledge row directly under the dormitory stone foundation: clustered stubble "
          if (x >= dormL - 1 && x <= dormR && y >= dormB - 1 && y <= dormB) {
            if (sunPts >= 3 && (n1(x * 0.55 + y * 7, 11) > 0.20 || (x > dormL + 10 && x < dormL + 19))) {
              mark(x, y, at("\""), nLit >= 5 ? INK.lit : INK.field);
            }
            continue;
          }
          // Wooded flank immediately right of the dormitory: restrained V/&/* shrubs with dark shadow notches
          if (x >= dormR - 1 && y >= dormT + 3 && y <= dormB + 1) {
            if (sunPts < 4 || h < 0.22 || (x < dormR + 2 && y > dormT + 8 && h < 0.68)) continue;
            if (nLit >= 6) mark(x, y, at(h < 0.52 ? "V" : h < 0.78 ? "&" : "*"), INK.lit);
            else if (sunPts >= 9) mark(x, y, at(h < 0.54 ? "V" : h < 0.80 ? "&" : "*"), INK.field);
            else mark(x, y, at(h < 0.55 ? "*" : "^"), INK.stroke);
            continue;
          }
          // Signature lush 'V' crop terrace ribbon directly left of the upper farmhouse down to Rim 3
          if (hx_ > 2 && hx_ < 34 && hy_ >= 33 && hy_ <= 36 && sunPts >= 4) {
            mark(x, y, at(hy_ === 33 && hx_ > 8 && nLit >= 6 ? "#" : "V"), nLit >= 3 ? INK.lit : INK.field);
            continue;
          }
          // Pure rock + deep shadow (NO field, NO lit):
          // Keep the upper concave bowl & terrace troughs pure dark INK.rock; quiet dark / | strokes only in the deep lower valley!
          if (sunPts === 0) {
            if (hy_ > 42 && nDeep >= 2 && g !== 3) {
              if (nDeep >= 11) mark(x, y, at(g === 2 ? "\\" : "/"), INK.field);
              else if (nDeep >= 7) mark(x, y, at(g === 2 ? "\\" : "/"), INK.stroke);
              else if (h < 0.58) mark(x, y, at(g === 2 ? "\\" : h < 0.34 ? "|" : "/"), INK.deep);
            } else if (hy_ > 42 && g === 3 && nDeep >= 8 && h < 0.45) {
              mark(x, y, at("-"), INK.deep);
            }
            continue;
          }
          // Native horizontal terrace brush (g === 3 from sheets.webp): airy stepped - ~ = # and bright " stubble
          if (g === 3) {
            // Clean horizontal stubble row (") along the lower edge of the middle terrace band (matching 837e44b BRIGHT[3])
            if (hy_ >= 25 && hy_ <= 27 && hx_ > 8 && hx_ < 42 && sunPts >= 8 && (hy_ === 26 || (hy_ === 27 && hx_ > 15 && hx_ < 30))) {
              if (n1(x * 0.65, 17) > 0.16 || nLit >= 8) mark(x, y, at("\""), nLit >= 6 ? INK.lit : INK.field);
              continue;
            }
            if (sunPts <= 4) {
              mark(x, y, at(sunPts >= 3 ? "~" : "-"), INK.stroke);
            } else if (sunPts <= 10) {
              mark(x, y, at(sunPts >= 8 ? "=" : "~"), INK.field);
            } else if (nLit < 5) {
              // Pure field interior: crisp = / ~ instead of overcrowded solid #### blocks
              mark(x, y, at((x + y) % 3 === 0 ? "~" : "="), INK.field);
            } else if (nLit < 11) {
              // Sunlit field+lit crest: # punctuated cleanly with =
              mark(x, y, at((x * 3 + y) % 5 === 0 && nLit < 9 ? "=" : "#"), nLit >= 7 ? INK.lit : INK.field);
            } else {
              // Brightest pure-lit terrace cap: alternating ~ / = / #
              mark(x, y, at(hy_ <= 22 ? (h < 0.45 ? "=" : "~") : h < 0.35 ? "=" : "#"), INK.lit);
            }
            continue;
          }
          // Native diagonal ridge & lower valley ribs (g === 1 / 2 / 4 from sheets.webp):
          const sl = g === 2 ? "\\" : g === 4 ? "|" : "/";
          const lowerRib = hy_ > 42;
          if (sunPts <= (lowerRib ? 1 : 3)) {
            mark(x, y, at(sl), sunPts >= 2 || lowerRib ? INK.field : INK.stroke);
          } else if (sunPts <= (lowerRib ? 4 : 8) && nLit < 2) {
            mark(x, y, at(sunPts >= (lowerRib ? 2 : 5) ? "%" : sl), lowerRib ? INK.lit : INK.field);
          } else if (sunPts <= (lowerRib ? 7 : 12) && nLit < 5) {
            mark(x, y, at(sunPts >= (lowerRib ? 5 : 10) ? "#" : "%"), INK.lit);
          } else {
            mark(x, y, at("#"), nLit >= 9 ? INK.spark : INK.lit);
          }
          continue;
        }
        // Sun / Moon disc: concentric spherical * -> o -> + -> dot(2) -> dot(1) graduated bands
        const cellH = Math.hypot(x + 0.5 - wv[0], y + 0.5 - wv[1]) + (even(x, y) - 0.5) * 5.2 - wv[2] < 0 ? baseH + 1 : baseH;
        let nDisc = 0, blocked = false;
        for (let j = 0, i = i0; j < F; j++, i += X - F)
          for (let k = 0; k < F; k++, i++) {
            if (whose[i] === NO.disc && (KIN[blocks[i]] === 2 || blocks[i] === INK.crater)) nDisc++;
            else if (whose[i] !== NO.mountains && whose[i] !== NO.disc) blocked = true;
          }
        if (nDisc === 0) continue;
        if (cellH === 3) {
          // Night moon: clean luminous silver face with engraved lunar maria and graduated lower-left crescent dots
          if (nDisc < 16 || blocked) continue;
          const own = KINDS[2];
          for (const v of own) tally[v] = 0;
          let hasCrater = false;
          for (let j = 0, i = i0; j < F; j++, i += X - F)
            for (let k = 0; k < F; k++, i++) {
              if (blocks[i] === INK.crater) hasCrater = true;
              else tally[blocks[i]]++;
            }
          if (hasCrater) continue;
          let a = first, b = -1;
          for (const v of own) if (tally[v] > tally[a]) a = v;
          for (const v of own) if (v !== a && tally[v] && (b < 0 || tally[v] > tally[b])) b = v;
          if (b < 0) {
            if (a === INK.glow) {
              for (let j = 0, i = i0; j < F; j++, i += X) blocks.fill(INK.disc, i, i + F);
              continue;
            }
            if (hash(x, y) > DENSE * 0.42) continue;
            mark(x, y, 1, pen(a, a));
            continue;
          }
          if (a === INK.glow || b === INK.glow) {
            for (let j = 0, i = i0; j < F; j++, i += X) blocks.fill(INK.disc, i, i + F);
            if (hash(x, y) < 0.22) mark(x, y, 1, INK.fleck);
            continue;
          }
          const heavy = Math.min(3, Math.floor(((F * F - tally[a] - 0.5) / (F * F * 0.55)) * 4 + 0.35));
          for (let j = 0, i = i0; j < F; j++, i += X) blocks.fill(a, i, i + F);
          mark(x, y, heavy === 0 ? 1 : RAYS[heavy], pen(a, b));
          continue;
        }
        // Dawn / Day / Dusk sun: flatten disc points to clean INK.disc (keeping cloud cutouts untouched)
        for (let j = 0, i = i0; j < F; j++, i += X - F)
          for (let k = 0; k < F; k++, i++) if (whose[i] === NO.disc && (KIN[blocks[i]] === 2 || blocks[i] === INK.crater)) blocks[i] = INK.disc;
        if (blocked || nDisc < 15) continue;
        const u = (x + 0.5 - sx) / Math.max(1, sr), v = (y + 0.5 - sy) / Math.max(1, sr);
        if (u * u + v * v > 0.96) continue;
        const fe = (even(x, y) - 0.5) * 0.11, sp = hash(x * 3 + 17, y * 5 + 31);
        if (cellH === 1) {
          // Day: radiant porcelain-white upper-left, graduated celadon (* -> o -> + -> progressively sparser dot3/2/1 -> smooth disc)
          const s_ = -v * 0.68 - u * 0.44 + 0.18 * (u * u + v * v) + fe;
          if (s_ < -0.50) mark(x, y, RAYS[3], INK.fleck);
          else if (s_ < -0.28) mark(x, y, RAYS[2], INK.fleck);
          else if (s_ < -0.08) mark(x, y, RAYS[1], INK.fleck);
          else if (s_ < 0.04) { if (sp < 0.84 - (s_ + 0.08) * 1.8) mark(x, y, 3, INK.fleck); }
          else if (s_ < 0.18) { if (sp < 0.58 - (s_ - 0.04) * 2.4) mark(x, y, 2, INK.fleck); }
          else if (s_ < 0.36) { if (sp < 0.24 - (s_ - 0.18) * 1.32) mark(x, y, 1, INK.fleck); }
        } else {
          // Dawn & Dusk: matches Reference illumination (v*0.68 + u*0.44 + slight spherical curve):
          // * -> o -> + across upper-left, then dot3 -> dot2 -> dot1 progressively sparsening to pure smooth INK.disc beside the mountain
          const s_ = v * 0.68 + u * 0.44 + 0.18 * (u * u + v * v) + fe;
          if (s_ < -0.50) mark(x, y, RAYS[3], INK.glow);
          else if (s_ < -0.28) mark(x, y, RAYS[2], INK.glow);
          else if (s_ < -0.08) mark(x, y, RAYS[1], INK.glow);
          else if (s_ < 0.04) { if (sp < 0.84 - (s_ + 0.08) * 1.8) mark(x, y, 3, INK.glow); }
          else if (s_ < 0.18) { if (sp < 0.58 - (s_ - 0.04) * 2.4) mark(x, y, 2, INK.glow); }
          else if (s_ < 0.36) { if (sp < 0.24 - (s_ - 0.18) * 1.32) mark(x, y, 1, INK.glow); }
        }
      }
  };

  /** what stands at a point of the canvas, in CSS pixels */
  const find = (cx_: number, cy: number): Hit => {
    const x = (cx_ * dpr) / q, y = (cy * dpr) / q, i = clamp(Math.floor(y * F), 0, Y - 1) * X + clamp(Math.floor(x * F), 0, X - 1);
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
