/**
 * The landscape's stage: keeps the hour, the eye and the things in it, and sets them down one behind the other on a
 * grid of points of flat colour (sixteen to a cell), of each of which it is known whose it is. The land is only a dark
 * shape there, with the edges of its terraces: what gives it light are the strokes laid over it (strokes.ts), and the
 * sun, its rings, the stars, the far hills and the ripples are strokes too, set anew for every picture. press.ts and
 * brush.ts print it all. It knows nothing of the page around it (index.ts does).
 *
 * Every cell is also given the sign it would have if the picture were set in type: that is what the magnifying glass
 * shows (cells.ts). Lengths are cells unless they are called points; x runs from the middle of the picture to the
 * right, y from its foot upward.
 */
import SHEETS from "../../data/land-sheets.json";
import { BELT, press } from "./press";
import { at } from "./signs";
import { BOAT as BOAT_, BOAT_SMALL as BOAT_SMALL_, CAT as CAT_, CRANE as CRANE_, FARMER as FARMER_, FLYER as FLYER_, fine, house, HUT as HUT_, INK, INKS, KITE as KITE_, LETTER, LOUPE as LOUPE_, STONES as STONES_, TOWN, TRAIN as TRAIN_, type House, type Sprite } from "./sprites";
import type { Field } from "./brush";
import { CUTS, edges, GROUND, HIGH, look, LONG, pack, STEP, strokes, type Painted } from "./strokes";
import { festival, hare } from "./festival";
import type { Feast } from "./year";
import { weather, type Air } from "./weather";

/** points to a cell, each way */
const F = 4;
const paint = (g: Sprite, f: (c: string, x: number, y: number) => string): Sprite => g.map((r, y) => [...r].map((c, x) => f(c, x, y)).join(""));
/** the folds of the paper lie in shade */
const folded = (g: Sprite, deck: number) => paint(fine(g), (c, x, y) => (c === "p" && y > deck + 2 && (y > deck + 6 ? (x + y) % 2 === 0 : x % 2 === 0 && y % 2 === 0) ? "h" : c === "k" && y < deck && (x + y * 3) % 7 === 0 ? "d" : c));
const BOAT = folded(BOAT_, 21), BOAT_SMALL = folded(BOAT_SMALL_, 13);
const CRANE = CRANE_.map((g) => fine(g)), CAT = { awake: fine(CAT_.awake), step: fine(CAT_.step), asleep: fine(CAT_.asleep) }, FARMER = FARMER_.map((g) => fine(g)), FLYER = fine(FLYER_), TRAIN = paint(fine(TRAIN_, false), (c, _, y) => (c === "b" && y === 9 ? "s" : c));
const HUT = paint(fine(HUT_), (c, x, y) => (c === "t" ? (y < 1 || y % 2 || (x + (y >> 1) * 2) % 4 ? "t" : "T") : c === "w" && (y === 6 || (x + y) % 5 === 0) ? "h" : c));
const KITE = paint(fine(KITE_, false), (c, x, y) => (c === "p" && (x < 1 || y < 1 || x > 24 || y > 20) ? "r" : c));
const LOUPE = fine(LOUPE_);
/** what is written on the stones: lines of small strokes */
const STONES = paint(fine(STONES_), (c, x, y) => (c === "p" ? (y % 2 ? "k" : (x * 7 + y * 5) % 6 ? "p" : "k") : c === "k" && (x + y * 5) % 17 === 0 ? "d" : c));

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const rgb = (s: string) => [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);

/** the four hours, each a poster of its own: a colour for every ink (sprites.ts), in their order */
//        ground disc   halo   far    mid    rock   field  stroke crop   ink    paper  lamp   seal   glint  wave   wall   pane   star   town   crater bridge deep   lit    glow   ember  shade  spark  fleck  bloom  petal  gold   rust   russet snow   ice    young  shoot  moss   loam   slate
const HOURS = [
  /* dawn  */ "faf9f5 d97757 e8ac95 aab4ab 6f837b 1f2d2c 7f9672 5c776d 5f7654 1f2d2c faf9f5 f2b94b c8412c d97757 bcc5bd efe3cc 3c4f4c faf9f5 7a3426 d97757 1f2d2c 3f5650 b7c39a eb9672 c05a36 d8c4a1 dfe6c6 e89674 f6c9c6 e2868c f2c14e d4583a a2542f f7f8f6 a9bec4 b5d07e 83a562 20302a 2c211c 1f2a33",
  /* day   */ "bcd5cd faf9f5 e6f0eb 8fb1a8 5c897d 14352f 6c9f86 3a6c5f 4b7d67 14352f faf9f5 f2b94b c8412c faf9f5 8bada3 f3e9d6 2f5a50 faf9f5 3f7065 faf9f5 14352f 2a5449 a6cbb6 ffffff dbeae4 d9caaf d6eadf cce2da fbd9da e893a0 f5d067 dc6c48 ad6440 ffffff b4d2d9 c9e59c 8cbd74 163a30 35281d 1c3444",
  /* dusk  */ "d97757 f8dfae f0b38b bd5e42 98432e 2a1416 8f3f2c 73302a 6b2c24 2a1416 fbeed2 ffd56b 2a1416 f8dfae b9593d 612721 2a1416 fbeed2 7a3426 f8dfae 2a1416 551f1d c97250 fff4d6 f2cb96 4c1f1d eda07a fff4d6 ffdcc4 f2a184 ffd56b ee8248 a8482a ffeeda e3b08f d0a05c 96602f 2a1416 2a1416 2b1820",
  /* night */ "141413 e8e6dc 5c5b54 53524c 86847b 1e1e1c 706e65 4f4e48 636159 b9b7ad e8e6dc ffc857 d97757 c8c6bc 41403b 32312e 191917 b9b7ad 605e56 c4c1b4 45443e 353430 96948a f4f2ea d6d4ca 262522 b8b6ac d4d2c7 d9c3c2 a08083 b89a55 9a5a45 664538 e6e8ea 8a9297 9aa381 686f54 1d1f1b 211d1a 1b1e22",
].map((h) => new Float32Array(h.split(" ").flatMap(rgb)));
if (HOURS.some((h) => h.length !== INKS.length * 3)) throw new Error("an ink without a colour");
/** how much of the lights is on */
const LIT = [0, 0, 0.72, 1];
const NIGHT = 3;

const PLACES = ["", "gorge", "fields", "steles", "city", "mountains", "viaduct", "dormitory", "tree", "boat", "crane", "cat", "kite", "disc", "water", "train", "window", "glass"] as const;
export type Place = Exclude<(typeof PLACES)[number], "">;
/** layers of the picture that are no places of their own, and the places they belong to */
const LAYERS = { sky: "mountains", far: "mountains", mid: "mountains", bank: "fields", farm: "fields", lamps: "water", race: "boat" } as const;
const ALL = [...PLACES, ...(Object.keys(LAYERS) as (keyof typeof LAYERS)[])];
const NO = Object.fromEntries(ALL.map((p, i) => [p, i])) as Record<Place | keyof typeof LAYERS, number>;
/** a window says which one it is */
const WINDOW = 32;
/** small things are given some room around them for the pointer */
const SMALL: Place[] = ["glass", "window", "cat", "crane", "kite", "train", "boat", "steles", "city"];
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
  /** in points */
  w: number;
  /** how high it stands, in points, column by column of dots */
  top: Uint8Array;
  dots: Float32Array;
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

/** from one dot of the far hills to the next, in points */
const GAP = 4;
/** a range of mountains as dots: the side of each that looks to the sun is thick with them. Lengths are cells */
function range(w: number, peaks: [x: number, h: number, half: number][], light: number, seed: number, most: number, whose: number, ink: number): Range {
  const m = Math.floor((w * F) / GAP), top = new Uint8Array(m), dots: number[] = [];
  for (let c = 0; c < m; c++) {
    const i = (c * GAP) / F;
    let high = 0;
    for (const [x, ph, half] of peaks) high = Math.max(high, ph * (1 - (Math.abs(i - x) / half) ** 1.15));
    top[c] = Math.round((Math.max(0, high + (n1(i * 0.42, seed) - 0.5) * 2.6 + (n1(i * 0.13, seed + 1) - 0.5) * 3) * F) / GAP);
    for (let n = 0; n < top[c]; n++) {
      const y = (n * GAP) / F;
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
      if (n === top[c] - 1) t = Math.max(t, 0.34);
      if (t > 0.1) dots.push(c * GAP + GAP / 2, -n * GAP - GAP / 2, 0, Math.min(most, 0.2 + t * 1.35), look("●", ink) * 65537, look("●", ink) * 65537, hash(c, n), whose);
    }
  }
  return { w: w * F, top: top.map((n) => Math.round(n * GAP)), dots: pack(dots) };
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
  const paper = Uint8Array.from({ length: im.width * im.height }, (_, i) => Math.round(data[i * 4] / 50)), brush = Uint8Array.from(paper, (_, i) => Math.round(data[i * 4 + 1] / 30)), light = Uint8Array.from(paper, (_, i) => Math.round(data[i * 4 + 2] / 10));
  for (const [name, [top, w, h]] of Object.entries(SHEETS)) if (!name.startsWith("bough")) edges(paper, im.width, top, w, h);
  const plate = press(canvas, INKS.length, family, { [NO.fields]: 1, [NO.bank]: 1, [NO.tree]: 1, [NO.gorge]: 1, [NO.steles]: 1, [NO.disc]: 2, [NO.crane]: 2, [NO.race]: 2, [NO.lamps]: 2 }, [NO.fields, NO.bank, NO.tree, NO.gorge, NO.steles, NO.farm, NO.dormitory, NO.viaduct, NO.city, NO.train]);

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
      set = { cliff: [-half - 11, -4], hill: [half - 45, hor + 28 - 46], bough: [half + 30 - 62, R + 5 - 25], spit: [-half + 2, hor - 22], bank: [half - 46, 0], boat: [6, 19], bridge: [sunX + 16, hor + 6], town: [sunX - 5, hor], stones: [-half + 17, hor - 18] };
      home = house(4, 4);
    } else {
      hor = Math.round(R * 0.335);
      sunX = Math.round(16 + (half - 72) * 0.5);
      discs = [[13, 27], [35, 17], [6, 30], [31, 19]];
      set = { cliff: [-half - 24, -12], hill: [half - 80, hor + 42 - 70], bough: [half + 39 - 99, R + 5 - 40], spit: [-half + 4, 9], bank: [half - 80, -14], boat: [sunX - 22, 12], bridge: [sunX + 22, hor + 8], town: [sunX - 8, hor], stones: [-half + 31, 17] };
      home = house(8, 6);
    }
    land = null;
    const w = C + 24, k = narrow ? 0.62 : 1, sun = sunX + w / 2;
    far = range(w, ([[-64, 22, 26], [-46, 26, 24], [-27, 21, 20], [-98, 27, 34], [-128, 22, 30]] as const).map(([x, h, b]) => [x * k + w / 2, h * k, b * k]), sun, 3, 1.12, NO.far, INK.far);
    mid = range(w, ([[-58, 22, 20], [-37, 15, 17], [-78, 17, 24], [-18, 8, 14], [-112, 20, 30]] as const).map(([x, h, b]) => [x * k + w / 2, h * k, b * k]), sun, 21, 1.44, NO.mid, INK.mid);
  };
  /** the strokes of the five sheets, made when they are first wanted; `more` cells are seen past the right edge of some */
  let land: Record<keyof typeof GROUND, Float32Array> | null = null;
  const drawn = () => {
    if (land) return land;
    const one = (name: keyof typeof GROUND, whose: number, more = 0, below = 0) => {
      const [top, w, h] = SHEETS[`${name}${narrow ? "-s" : ""}` as Sheet], at_ = (x: number, y: number) => (top + y) * im.width + x, sheet: Painted = { w, h, ink: (x, y) => paper[at_(x, y)], way: (x, y) => brush[at_(x, y)], tone: (x, y) => (light[at_(x, y)] - 1) / 24 };
      return strokes(sheet, GROUND[name], whose, more * F, below * F, hash);
    };
    return (land = { hill: one("hill", NO.fields, 26, 14), bank: one("bank", NO.bank, 26, 12), bough: one("bough", NO.tree, 14), cliff: one("cliff", NO.gorge, 0, 12), spit: one("spit", NO.steles) });
  };
  let coarse = false;
  const fit = () => {
    const b = canvas.getBoundingClientRect();
    if (!b.width || !b.height) return false;
    // The canvas is at least twice as fine as the page, or the signs would be no clearer than smoke, unless that proves too much (`coarse`).
    // Ninety cells to the height, or some sixty to the width of a narrow screen. A point has to be a whole number of
    // the canvas's own; where that is far from the size it should have, the canvas is set finer than the screen
    const own = Math.max(coarse ? 1 : 2, Math.min(devicePixelRatio || 1, 2)), size = clamp(Math.min(b.height / 90, b.width / 60), 5, 20) / F, even_ = Math.max(1, Math.round(size * own)), good = Math.abs(even_ / (size * own) - 1) < 0.05;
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
    fled: 0,
    catUp: 0,
    /** the magnifying glass has been picked up */
    taken: false,
    /** where the page's own words stand, in CSS pixels: no dots there */
    quiet: [0, 0, 0, 0] as [number, number, number, number],
    quietFade: 1,
    /** where the hand is, and how fast it goes, in CSS pixels and seconds */
    hand: [-999, -999, 0, 0] as [number, number, number, number],
    /** 0 spring … 3 winter; the one that is coming; how far the wind that brings it has got, 0 … 1; and from which side it blows */
    season: 1,
    next: 1,
    gale: 0,
    wind: 1,
    /** what is being kept, how much of it is there, for how many seconds, and what the fireworks spell */
    feast: "" as Feast | "",
    fete: 0,
    age: 0,
    word: "",
  };
  /** how much of a season there is, and of a feast */
  const much = (n: number) => (s.season === n ? 1 - s.gale : 0) + (s.next === n ? s.gale : 0), kept = (n: Feast) => (s.feast === n ? ease(s.fete) : 0);
  /** how far the wind has got, in points, along its way (the same line as in brush.ts and press.ts) */
  const front = () => mix(-90, X + Y * 0.32 + 90, s.gale);
  // ---- the strokes that are set anew for every picture
  let air = new Float32Array(8192 * LONG), looks = new Uint32Array(air.buffer), many = 0;
  /** a character at a point of the canvas (in points), turned, so many points high; a dot is given by its radius. It is only seen where `whose` stands, or everywhere */
  const stroke = (x: number, y: number, turn: number, size: number, c: string, ink: number, seed: number, whose = 0) => {
    if (x < -9 || y < -9 || x > X + 9 || y > Y + 9 || size < 0.12) return;
    if ((many + 1) * LONG > air.length) {
      const more = new Float32Array(air.length * 2);
      more.set(air);
      air = more;
      looks = new Uint32Array(air.buffer);
    }
    const i = many++ * LONG;
    air[i] = x;
    air[i + 1] = y;
    air[i + 2] = turn;
    air[i + 3] = size;
    looks[i + 4] = looks[i + 5] = look(c, ink) * 65537;
    air[i + 6] = seed;
    air[i + 7] = whose;
  };
  let fields: Field[] = [];
  /** what has been typed and is on its way down: its column, how far down, how fast, how long it has lain */
  const typed: { c: string; x: number; y: number; to: number; v: number; lain: number; float: boolean }[] = [];
  const leaves: Bit[] = [], lanterns: { x: number; y: number; t: number; fest?: boolean }[] = [], puffs: Bit[] = [];
  const hourly = (list: number[]) => {
    const i = Math.min(2, Math.floor(s.hour));
    return mix(list[i], list[i + 1], s.hour - i);
  };
  const sun = () => ({ x: sunX + (narrow ? 0 : 6.5 * kept("moon") + 4 * kept("qixi") + 5 * kept("spring") + 2 * (kept("lantern") + kept("newyear"))) - (s.pan[0] * R) / Z.disc, y: hor + hourly(discs.map((d) => d[0])) + (narrow ? -3 * kept("moon") : 3 * kept("moon") + 5 * kept("spring")), r: hourly(discs.map((d) => d[1])) * ease(clamp(s.born * 1.6)) * (1 + ((narrow ? 0.18 : 0.24) * kept("moon") - (narrow ? 0.3 : 0.38) * kept("qixi") - 0.42 * kept("spring")) * clamp((s.hour - 2.1) * 2)) });
  /** the wave the next hour comes in as: its middle in cells from the upper left, and how far it is */
  const wave = (): [number, number, number] => {
    const d = sun(), x = half + d.x, y = R - d.y, u = s.hour - Math.min(2, Math.floor(s.hour)), reach = Math.hypot(Math.max(x, C - x), Math.max(y, R - y)) + 8;
    return [x, y, u <= 0 ? -BELT : u * (reach + BELT) - BELT];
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
  /** the sign of a cell. `SHY`: only the magnifying glass sees it, because strokes stand there */
  const SHY = 128;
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
  /** the last two: the edges of the terraces (strokes.ts) */
  const TONES = [0, INK.rock, INK.deep, INK.field, INK.lit, 254, 253];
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
  const ridge = (g: Range, whose_: number, z: number) => {
    const [ox, oy] = to(-g.w / 2 / F, hor, z, 0, 0, 0, -32);
    for (const [c, high] of g.top.entries())
      for (let x = Math.max(0, ox + Math.floor(c * GAP)); x < Math.min(X, ox + Math.floor((c + 1) * GAP)); x++)
        for (let y = Math.max(0, oy - high), i = y * X + x; y < Math.min(Y, oy); y++, i += X) {
          [blocks[i], whose[i]] = [INK.ground, whose_];
          if ((x & 3) === 1 && (y & 3) === 1) marks[((y >> 2) * C + (x >> 2)) * 2] = 0;
        }
    for (let i = 0; i < g.dots.length; i += LONG * 3) {
      const x = (ox + g.dots[i]) >> 2, y = (oy + g.dots[i + 1]) >> 2, a = g.dots[i + 3];
      if (y < R - hor && whose[clamp(y * F + 1, 0, Y - 1) * X + clamp(x * F + 1, 0, X - 1)] === whose_) mark(x, y, a > 0.9 ? 4 : a > 0.65 ? 3 : a > 0.45 ? 2 : 1, (whose_ === NO.far ? INK.far : INK.mid) | SHY);
    }
    fields.push({ list: g.dots, shift: [ox, oy], sway: 0, late: 0 });
  };

  // ---- the disc, printed once for every size it has and set down where it stands
  let face = new Uint8Array(0), faceOf = "";
  /** `full`: how much of the moon is lit, from the right as it grows */
  const discAt = (rad: number, night_: boolean, hare_: boolean, full: number) => {
    const key = `${rad}${night_}${hare_}${full}`, side = rad * 2;
    if (key === faceOf) return face;
    faceOf = key;
    face = new Uint8Array(side * side).fill(255);
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const a = x - rad, b = y - rad;
        if ((a + 0.5) ** 2 + (b + 0.5) ** 2 > rad * rad) continue;
        const u = a / rad, v = b / rad;
        // what the moon has on its face
        const ink = u < (1 - 2 * full) * Math.sqrt(Math.max(0, 1 - v * v)) ? INK.wave : hare_ ? (hare(u, v) ? INK.crater : INK.disc) : night_ && -9 * Math.min(Math.hypot(u + 0.36, v + 0.3) - 0.27, Math.hypot(u + 0.12, v + 0.06) - 0.24, Math.hypot(u - 0.34, v - 0.34) - 0.2, Math.hypot(u + 0.42, v - 0.38) - 0.12, Math.hypot(u - 0.36, v + 0.42) - 0.1) > even(a, b) ? INK.crater : INK.disc;
        face[y * side + x] = ink;
      }
    return face;
  };
  /** its light: characters where it is brightest, and dots that shrink away towards the side that lies in the haze */
  const shine = (dx: number, dy: number, rad: number) => {
    const [wx, wy, far_] = wave().map((v) => v * F), base = Math.min(2, Math.floor(s.hour)), step = STEP;
    for (let j = 0, v = -rad + step / 2; v < rad; j++, v += step)
      for (let i = 0, u = -rad + step / 2; u < rad; i++, u += step) {
        const a = u / rad, b = v / rad, rr = a * a + b * b;
        if (rr > 0.965 || dy + v > (R - hor) * F) continue;
        const hour = Math.hypot(dx + u - wx, dy + v - wy) < far_ ? base + 1 : base, k = hash(i, j + 31);
        if (hour === NIGHT) {
          const t = b * 0.72 + a * 0.36 + 0.24 * rr;
          if (t > 0.05) stroke(dx + u, dy + v, 0, Math.min(1.2, (t - 0.05) * 1.6), "●", INK.ember, k, NO.disc);
          continue;
        }
        const t = (hour === 1 ? -1 : 1) * (b * 0.68 + a * 0.44) + 0.18 * rr, ink = hour === 1 ? INK.fleck : INK.glow;
        const c = t > -0.56 && t < -0.36 ? "o" : t >= -0.36 && t < -0.16 ? "+" : "●", size = c === "●" ? (t < -0.3 ? 1.4 : (0.26 - t) * 1.9) : HIGH;
        if (size > 0.2) stroke(dx + u, dy + v, 0, size, c, ink, k, NO.disc);
        if ((Math.round(u) & 3) < 3 && (Math.round(v) & 3) < 3) mark((dx + u) >> 2, (dy + v) >> 2, c === "●" ? (size > 0.6 ? 2 : 1) : at(c), ink | SHY);
      }
  };

  const shows = festival({ stroke, block, stamp, hash, sky: NO.sky, water: NO.water });
  const airs = weather({ stroke, block, hash, n1, on: (x, y) => blocks[clamp(y | 0, 0, Y - 1) * X + clamp(x | 0, 0, X - 1)], sky: NO.sky, water: NO.water });

  const furnish = () => {
    blocks.fill(0);
    marks.fill(0);
    grain.fill(0);
    whose.fill(NO.sky);
    spots.clear();
    many = 0;
    fields = [];
    const T = s.time, on = hourly(LIT), small = narrow, d = sun(), dx = Math.round((half + d.x) * F), dy = Math.round((R - d.y) * F), dr = d.r * F, water = (R - hor) * F;
    const [, , q2, q3] = s.quiet.map((v) => (v * dpr) / point);

    // ---- the sky
    const dark = clamp((s.hour - 2.1) * 2);
    if (dark) {
      for (let i = 0; i < C * 1.7; i++) {
        const k = hash(i, 4);
        if (hash(i, 5) < dark) stroke(hash(i, 1) * X, hash(i, 2) ** 1.3 * (R - hor) * F, 0, (k > 0.93 ? 3.4 : k > 0.75 ? 0.95 : k > 0.4 ? 0.7 : 0.48) * (0.86 + 0.14 * Math.sin(T * (0.5 + hash(i, 3)) + i * 2.4)), k > 0.93 ? "+" : "●", INK.star, hash(i, 6), NO.sky);
      }
      // and one near enough to have points
      const [x, y] = [(half + (small ? 0.5 : 0.1) * half - 34) * F, R * (small ? 0.5 : 0.12) * F], arm = 5 + 0.7 * Math.sin(T * 0.8);
      if (dark > 0.6) for (let k = 0; k <= arm; k++) for (const [a, b] of k ? [[k, 0], [-k, 0], [0, k], [0, -k]] : [[0, 0]]) stroke(x + a * 3, y + b * 3, 0, 1.5 * (1 - k / (arm + 1)), "●", INK.star, 1, NO.sky);
      // now and then one falls
      const cyc = (T + 5.5) % 14.5, seq = Math.floor((T + 5.5) / 14.5), go = cyc / 0.8;
      if (dark > 0.45 && go < 1)
        for (let i = 0; i < 14; i++) {
          const at_ = (go * 74 - i * 2.6 * (1.3 - go)) as number;
          if (at_ > 0) stroke(X * (0.2 + hash(seq, 71) * 0.34) - at_, (R - hor) * F * (0.08 + hash(seq, 72) * 0.2) + at_ * 0.45, -0.42, 3.6 * (1 - i / 15) * Math.min(1, (1 - go) * 4), "-", INK.star, 1, NO.sky);
        }
    }
    // rings of dots going out from the disc, smaller the farther they are
    const sx = dx / F, sy = dy / F, sr = dr / F, step = (small ? 4 : 5) * F, go = (T * 0.22) % 1;
    if (s.born > 0.5)
      for (let k = 0; k < 6; k++) {
        const u = k + go, r_ = dr + u * step, n = Math.round((r_ * 6.2832) / 4), size = 1.5 * (1 - u / 6.4) * Math.min(1, u * 2.2) * clamp((s.born * 2 - 1) * 6 - k);
        for (let i = 0; i < n; i++) {
          const a = ((i + (k & 1) * 0.5) / n) * 6.2832, up_ = -Math.sin(a) * r_;
          // a disc that is half set has its rings above it only
          if (d.y - hor < d.r && up_ < r_ * 0.3) continue;
          stroke(dx + Math.cos(a) * r_, dy - up_, 0, size, "●", INK.halo, hash(i, k), NO.sky);
        }
      }
    place = NO.disc;
    // on the first of the month there is hardly a moon, on the seventh half of one
    const full = s.hour <= 2.02 ? 1 : kept("spring") > 0.4 || (small && kept("newyear") > 0.4) ? 0.09 : kept("qixi") > 0.4 ? 0.46 : 1, rad = Math.round(dr), print = rad > 0 ? discAt(rad, s.hour > 2.02, s.hour > 2.02 && kept("moon") > 0.3, full) : face;
    for (let y = Math.max(0, dy - rad); y < Math.min(water, dy + rad); y++)
      for (let x = Math.max(0, dx - rad); x < Math.min(X, dx + rad); x++) {
        const ink = print[(y - dy + rad) * rad * 2 + x - dx + rad];
        if (ink < 255) block(x, y, ink);
      }
    if (rad > 4 && full === 1) shine(dx, dy, rad);
    // bars of cloud: cut out of the disc, drawn in dashes beside it; each is a few lines of unequal length
    place = NO.sky;
    for (let i = 0; i < CLOUD.length; i++) {
      const len = Math.round(dr * (0.7 + hash(i, 40) * 0.6)), span = dr * 4.4, x0 = Math.floor(dx - span / 2 - len / 2 + ((CLOUD[i][0] * span + T * (0.3 + hash(i, 42) * 0.4) * F) % span)), y = Math.round(dy + CLOUD[i][1] * dr);
      for (const [j, a, b] of [[-2, 0.34, 0.72], [-1, 0.12, 0.9], [0, 0, 1], [3, 0.3, 0.82], [5, 0.52, 0.7]] as const)
        for (let x = Math.max(0, Math.round(x0 + a * len)); x < Math.min(X, x0 + b * len); x++) {
          if (y + j < 0 || y + j >= water || hash(Math.floor((x - x0) / 5), 50 + i * 5 + j) < 0.1) continue;
          if (Math.hypot(x + 0.5 - dx, y + j + 0.5 - dy) < dr - 1) block(x, y + j, INK.ground);
          else if (!j && (x - x0) % 3 === 0) stroke(x, y, 0, 2.8, "-", INK.halo, hash(x - x0, i), NO.sky);
        }
    }
    ridge(far, NO.far, Z.far);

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
    ridge(mid, NO.mid, Z.mid);
    const quiet = s.quietFade > 0.4 ? s.quiet.map((v) => (v * dpr) / point) : [0, 0, 0, 0];
    const air_: Air = { T, X, Y, C, water, hour: s.hour, small, much: [0, 1, 2, 3].map(much), sun: [dx, dy, dr], quiet };
    const fete: Parameters<typeof shows.lamps>[0] = { T, age: s.age, quiet, much: ease(s.fete), dark, X, Y, water, small, moon: [dx, dy, dr] };
    if (kept("newyear") || kept("spring")) shows.fireworks(fete, s.word);
    if (kept("qixi")) {
      place = NO.lamps;
      shows.bridge(fete);
    }
    if (kept("lantern")) {
      place = NO.lamps;
      shows.lamps(fete);
    }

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
    if (kept("spring")) for (let i = 0; bx - i * arch > -arch; i++) shows.hang(bx - i * arch - (arch >> 1), by + 5, T, clamp(kept("spring") * 2 - (i % 9) * 0.1), small);
    if (s.train >= 0) {
      place = NO.train;
      const len = TRAIN[1].length, x0 = Math.round(mix(-len, bx, s.train));
      TRAIN.forEach((r, j) => {
        for (let i = 0; i < r.length; i++) if (r[i] !== " " && x0 + i < bx) block(x0 + i, by - TRAIN.length + j, r[i] === "l" ? (on > 0.2 ? INK.lamp : INK.paper) : LETTER[r[i]]);
      });
      spot(NO.train, x0, by - 12, Math.min(bx, x0 + len), by);
    }
    place = NO.sky;
    for (const p of puffs) {
      const [x, y] = to(p.x, p.y, Z.bridge), size = p.life > 0.7 ? 4 : p.life > 0.35 ? 6 : 5;
      for (let a = 0; a < size; a++) for (let b = 0; b < size; b++) if (Math.hypot(a - size / 2 + 0.5, b - size / 2 + 0.5) < size / 2 && even(a, b) < p.life * 1.5) block(x + a, y - b, INK.far);
    }

    // ---- the water: the disc in it, broken into ripples (=, ~, -) that are longer and farther apart the nearer they are
    place = NO.water;
    blocks.fill(0, water * X);
    whose.fill(place, water * X);
    marks.fill(0, (R - hor) * C * 2);
    grain.fill(0, (R - hor) * C);
    const up = d.y - hor, chord = up < d.r ? Math.sqrt(d.r * d.r - up * up) : 0, wide = Math.max(chord, d.r * 0.68) * F;
    for (let y = water + 2, row = 0; y < Y; row++) {
      const near = (y - water) / Math.max(1, hor * F), size = HIGH, gap = STEP;
      if (row && row % 2 && n1(row * 4.3, 19) < 0.4) {
        y += STEP;
        continue;
      }
      const w_ = wide * (1 - 0.32 * near) * (row < 1 ? 1 : 0.5 + 0.64 * n1(row * 1.9 + T * 0.32, 4)), mid_ = dx + 3 * Math.sin(row * 0.62 + T * 0.48), drift = T * (row & 1 ? 1.3 : -1), first = Math.ceil((mid_ - w_ - drift) / gap);
      for (let i = first; i * gap + drift < mid_ + w_; i++) {
        const x = i * gap + drift, dist = Math.abs(x - mid_) / Math.max(1, w_), v = n1(i * 0.22 + row * 5.7 + T * 0.12, 6) - (0.14 + 0.3 * near + 0.26 * dist);
        if (v <= 0) continue;
        const c = v > 0.24 ? "=" : v > 0.1 ? "~" : "-";
        stroke(x, y, 0, size * Math.min(1, 0.4 + v * 12), c, INK.glint, hash(i & 511, row), NO.water);
        mark(x >> 2, y >> 2, at(c), INK.glint | SHY);
      }
      // and elsewhere a line of it here and there
      for (let g = Math.floor((-9 - drift * 1.6) / (gap * 9)), h; g * gap * 9 + drift * 1.6 < X; g++)
        if ((h = hash(g & 1023, row * 7 + 3)) < 0.1)
          for (let i = 0; i < 3 + h * 50; i++) {
            const x = (g * 9 + i) * gap + drift * 1.6;
            if (Math.abs(x - mid_) < w_ * 0.8 && row > 0) continue;
            stroke(x, y, 0, size * (i ? 0.95 : 0.8), h < 0.04 ? "~" : "-", INK.wave, h, NO.water);
            if (bare(x >> 2, y >> 2)) mark(x >> 2, y >> 2, at(h < 0.04 ? "~" : "-"), INK.wave | SHY);
          }
      y += STEP;
    }
    // stars in it, at night
    if (dark > 0.5)
      for (let i = 0; i < C * 0.3; i++) {
        const tw = Math.sin(T * (1.2 + hash(i, 83) * 1.1) + i * 3.7);
        if (tw > 0) stroke(hash(i, 81) * X, water + 4 + hash(i, 82) * hor * F, 0, 0.75 * tw, "●", INK.star, 1, NO.water);
      }

    if (kept("dragon")) {
      // the one farther off is ahead at first
      place = NO.race;
      const lap = ((s.age * 0.062) % 1.12) - 0.06, k = small ? 0.62 : 0.86;
      shows.boat(Math.round(mix(-110, X * 1.05, clamp(lap + 0.05 * Math.sin(lap * 5), -0.2, 1.2))), water + (small ? 38 : 46), T, k, INK.seal);
    }

    // cranes: five in a loose line, and off in all directions when they are startled
    place = NO.crane;
    const autumn_ = ease(much(2)), high = hor + (small ? 24 : 17), low = q3 / F, dip = low + 8 < R - hor - 9 ? Math.max(0, low + 4 - (R - high - 5)) : 0;
    for (let i = 0; i < (small ? 3 : 5); i++) {
      const u = ((T * 0.012 + 0.36) % 1.25) - 0.12, x = -half + u * C + i * (small ? 7 : 8.4) - Math.abs(i - 1.6) * 2 * (1 - autumn_) - (Math.abs(i - (small ? 1 : 2)) * 6 + i * (small ? 7 : 8.4) - 20) * autumn_ + s.fled * Math.cos(i * 2.2) * 30;
      const y = high - dip * ease(clamp((q2 / F + 14 - half - x) / 14)) + 1.6 * Math.sin(T * 0.23 + i * 0.7) + (i % 2) * 3.4 * (1 - autumn_) + (i - (small ? 1 : 2)) * 4.4 * autumn_ + s.fled * (10 + 26 * Math.abs(Math.sin(i * 1.7)));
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
    place = NO.farm;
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
    if (kept("spring") > 0.2) {
      place = NO.dormitory;
      const step = home.pane + (small ? 4 : 6), top = ry + (small ? 4 : 12) + 4, size = small ? 2 : 3;
      for (let i = 0; i < 9; i++) {
        const x = rx + 2 + i * step + (small ? 1 : 1);
        for (let a = 0; a < size; a++) for (let b = 0; b < size + 1; b++) block(x + a, top + b, b < 1 ? INK.lamp : INK.seal);
      }
      if (!small) for (const x of [53, 71]) for (let a = 0; a < 3; a++) for (let b = 0; b < 10; b++) block(rx + x + a, ry + home.rows.length - 24 + b, a === 1 && b % 3 === 1 ? INK.lamp : INK.seal);
    }
    // on its roof, by day asleep
    const wake = on > 0.6 || s.catUp > 0, u = T * 0.3, walk = wake ? Math.round(sw * (0.42 + 0.14 * Math.sin(u))) : Math.round(sw * 0.44), roof = ry + (small ? 4 : 12);
    place = NO.cat;
    const cat = !wake ? CAT.asleep : Math.abs(Math.cos(u)) > 0.3 && Math.floor(T * 5) & 1 ? CAT.step : CAT.awake, left = Math.cos(u) > 0;
    stamp(cat.map((r) => (left && wake ? [...r.padEnd(18)].reverse().join("") : r)), rx + walk, roof - cat.length - (s.catUp > 0.6 ? 4 : 0), { i: on > 0.6 ? INK.paper : INK.ink });
    spot(NO.cat, rx + walk - 2, roof - 16, rx + walk + 20, roof + 2);

    place = NO.lamps;
    airs.bars(air_);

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
    if (kept("dragon")) {
      place = NO.race;
      const lap = (((s.age - 0.7) * 0.058) % 1.12) - 0.06, k = small ? 0.8 : 1.12;
      shows.boat(Math.round(mix(-130, X * 1.05, clamp(lap, -0.2, 1.2))), small ? Y - 66 : Y - 22, T, k, INK.shoot);
    }
    place = NO.water;
    for (let j = 2; j < 16; j += 3) {
      const w = bw * (0.62 - j * 0.032) + 4 * Math.sin(T * 1.7 + j);
      for (let i = -w; i < w; i++) if (n1(i * 0.15 + j * 9 + T, 8) > 0.24 + j * 0.02) for (const a of j < 6 ? [0, 1] : [0]) block(Math.round(ox + i * 0.8), oy + j + a, INK.rock);
    }
    place = NO.boat;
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
    const spitAt = to(...set.spit, Z.spit, -12, -2, -70, 0);
    lay(`spit${n_}` as Sheet, spitAt, L);
    const [qx, qy] = to(...set.stones, Z.spit, -12, -2, -70, 0);
    stamp(STONES, qx - 28, qy - STONES.length);
    spot(NO.steles, qx - 28, qy - 28, qx + 30, qy);
    if (!s.taken) {
      // left lying past the stones; now and then the light runs over it
      place = NO.glass;
      const [lx, ly] = [qx + (small ? 34 : 46), qy + (small ? 3 : 6) - LOUPE.length], run = (T * 26) % 150;
      stamp(LOUPE.map((r, y) => [...r].map((c, x) => (c === "f" ? "p" : c === "p" && Math.abs(x + y - run) < 3 ? "l" : c)).join("")), lx, ly);
      spot(NO.glass, lx - 3, ly - 3, lx + 28, ly + LOUPE.length + 2);
    } else spots.delete(NO.glass);
    place = NO.gorge;
    const cliffAt = to(...set.cliff, Z.cliff, -20, 0, -34, 0);
    lay(`cliff${n_}` as Sheet, cliffAt, L | D);
    place = NO.bank;
    const bankAt = to(...set.bank, Z.bank, 12, -9, 20, -26);
    lay(`bank${n_}` as Sheet, bankAt, Rt | D);
    place = NO.tree;
    const boughAt = to(...set.bough, Z.bough, 26, 16, 24, 34);
    lay(`bough${n_}` as Sheet, boughAt, U | Rt);
    typeset();
    const own = drawn(), over = (name: keyof typeof GROUND, [x, y]: [number, number], sway: number, late: number) => fields.push({ list: own[name], shift: [x, y - SHEETS[`${name}${n_}` as Sheet][2]], sway, late });
    over("hill", [hx, hy], 0.55, 0.06);
    over("spit", spitAt, 0.35, 0.14);
    over("cliff", cliffAt, 0.4, 0.18);
    over("bank", bankAt, 1, 0.2);
    over("bough", boughAt, 0.9, 0.22);
    for (const l of leaves) {
      const [x, y] = to(l.x, l.y, 1.15);
      stroke(x, y, T * 2.2 + l.sway * 3, 4.4 * (0.72 + 0.28 * Math.sin(T * 5 + l.sway)), l.sway % 1 < 0.5 ? "v" : "^", l.ink, 1);
    }
    airs.draw(air_);
    // what the wind has with it
    if (s.gale > 0 && s.gale < 1)
      for (let i = 0, at_ = front(); i < C * 1.6; i++) {
        const k = hash(i, 301), y = hash(i, 302) * Y, lane = at_ - 70 * hash(i, 303) ** 2 + 26 * k - y * 0.32, x = s.wind > 0 ? lane : X - lane, spin = T * 7 * (k - 0.5) + i;
        const [c_, ink, size] = s.next === 0 ? [k > 0.5 ? "v" : "'", k > 0.4 ? INK.petal : INK.bloom, 4] : s.next === 1 ? [k > 0.6 ? "/" : "'", k > 0.5 ? INK.field : INK.stroke, 4.4] : s.next === 2 ? [k > 0.5 ? "v" : "^", k > 0.6 ? INK.gold : INK.rust, 5] : ["●", k > 0.5 ? INK.snow : INK.ice, 0.6 + k];
        stroke(x, y + 9 * Math.sin(T * 5 + i), s.next === 3 ? 0 : spin, size as number, c_ as string, ink as number, 1);
      }
    // sweet osmanthus comes down on the night of the hare
    if (kept("moon")) for (let i = 0; i < C * 0.5 * kept("moon"); i++) {
      const k = hash(i, 311), y = ((hash(i, 312) + T * (0.025 + 0.03 * k)) % 1) * Y;
      stroke((0.34 + 0.68 * hash(i, 313)) * X - y * 0.16 + 5 * Math.sin(T * 0.8 + i), y, T + i, 2.4 + 1.4 * k, k > 0.5 ? "+" : "'", INK.gold, 1);
    }

    // ---- what is typed comes down letter by letter: it stays where it falls on something, and on the water it drifts
    for (const l of typed) {
      const b = blocks[clamp(Math.round(l.y * F), 0, Y - 1) * X + clamp(Math.round(l.x * F), 0, X - 1)], going = l.lain > 6 ? 1 - (l.lain - 6) / 2 : 1;
      const dark_ = [INK.rock, INK.ink, INK.bridge, INK.deep, INK.town, INK.stroke].includes(b), afloat = l.float ? Math.sin(T * 1.6 + l.to) : 0;
      stroke(l.x * F, l.y * F + afloat * 0.8, l.lain ? 0.1 * afloat + (l.to % 5) * 0.05 - 0.1 : Math.sin(l.y * 0.21 + l.to) * 0.7, 7.5 * going, l.c, dark_ ? INK.spark : INK.ink, 1);
      if (l.float) {
        // rings go out from where it touched the water
        const u = l.lain * 0.9;
        if (u < 1) for (let i = 0; i < 26; i++) stroke(l.x * F + Math.cos(i * 0.2417) * (4 + u * 26), l.y * F + 2 + Math.sin(i * 0.2417) * (1.5 + u * 8), 0, 3.4 * (1 - u), i % 13 > 3 && i % 13 < 10 ? "~" : "-", INK.wave, 1, NO.water);
        for (const e of [-1, 1]) stroke(l.x * F + e * 5, l.y * F + 4 + afloat * 0.4, 0, 3 * going, "~", INK.wave, 1, NO.water);
      }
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

  // ---- the land is made one dark ink, but for the edges of its terraces; what tone it had is kept as a sign for the magnifying glass
  /** by the way the brush went (tools/land/cells.py): 1 / 2 \\ 3 – 4 | 5 none; for leaves the same and 8 */
  const RAMP: Record<number, string> = { 0: ".:+*", 1: "'//%", 2: "'\\\\%", 3: "-~=#", 4: "'|!#", 5: ":;+*", 8: "'^*&", 9: "'^V*", 10: "'^V*", 11: "~^*&", 12: "'\"^*", 13: "'\"*&" };
  const RAMPS = Array.from({ length: 16 }, (_, i) => [...(RAMP[i] ?? RAMP[0])].map(at));
  const PAINTED = Uint8Array.from({ length: 256 }, (_, i) => +([NO.fields, NO.bank, NO.tree, NO.gorge, NO.steles] as number[]).includes(i));
  const TONE = new Uint8Array(256);
  [TONE[INK.deep], TONE[INK.field], TONE[INK.lit]] = [1, 2, 3];
  const typeset = () => {
    for (let y = 0; y < R; y++)
      for (let x = 0; x < C; x++) {
        let land_ = 0, sum = 0;
        for (let j = 0, i = y * F * X + x * F; j < F; j++, i += X - F)
          for (let k = 0; k < F; k++, i++) {
            if (!PAINTED[whose[i]]) continue;
            const v = blocks[i];
            if (v === 253 || v === 254) blocks[i] = v === 253 ? INK.lit : INK.field;
            else if (v === INK.rock || TONE[v]) {
              land_++;
              sum += TONE[v];
              blocks[i] = INK.rock;
            }
          }
        if (land_ < 14) continue;
        const t = sum / land_ / 3, way_ = RAMPS[grain[y * C + x]];
        if (t > 0.16) mark(x, y, way_[Math.min(3, Math.floor((t - 0.16) * 4.8))], (t > 0.66 ? INK.lit : t > 0.36 ? INK.field : INK.stroke) | SHY);
      }
  };

  /** what stands at a point of the canvas, in CSS pixels */
  const find = (cx_: number, cy: number): Hit => {
    const x = (cx_ * dpr) / q, y = (cy * dpr) / q, i = clamp(Math.floor(y * F), 0, Y - 1) * X + clamp(Math.floor(x * F), 0, X - 1);
    const css = (v: number) => (v * q) / dpr, name = (n: number): Place => (n >= WINDOW + 20 ? "crane" : n >= WINDOW ? "window" : (LAYERS[ALL[n] as keyof typeof LAYERS] ?? (ALL[n] as Place)));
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
    for (const l of lanterns) l.t += dt * (l.fest && s.feast !== "lantern" ? 0.3 : 0.028);
    for (const l of typed) {
      if (l.lain) {
        l.lain += dt;
        if (l.float) l.x += (Math.sign(half + sunX - l.x) * 0.5 + 0.4 * Math.sin(s.time * 0.8 + l.to)) * dt;
        continue;
      }
      const from = Math.round(l.y);
      l.v = Math.min(46, l.v + dt * 34);
      l.y += dt * l.v;
      for (let y = from; y <= Math.round(l.y); y++) {
        if (y < 0) continue;
        const n = y >= R ? 0 : whose[y * F * X + Math.round(l.x) * F + 1 + X * 2], wet = y >= R - hor && n === NO.water;
        if (y < R - 1 && !(wet ? y >= l.to : [NO.fields, NO.bank, NO.farm, NO.tree, NO.gorge, NO.steles, NO.dormitory, NO.viaduct, NO.boat, NO.city, NO.train].includes(n) || n >= WINDOW)) continue;
        [l.y, l.lain, l.float] = [Math.min(R - 1, y), 0.01, wet];
        break;
      }
    }
    for (const p of puffs) [p.x, p.y, p.life] = [p.x + p.vx * dt, p.y + p.vy * dt, p.life - dt * 0.4];
    const sweep = <T>(a: T[], gone: (x: T) => boolean) => {
      for (let i = a.length; i--; ) if (gone(a[i])) a.splice(i, 1);
    };
    sweep(leaves, (l) => l.life <= 0);
    sweep(lanterns, (l) => l.t >= 1);
    sweep(typed, (l) => l.lain > 8);
    sweep(puffs, (p) => p.life <= 0);
    s.fled = Math.max(0, s.fled - dt * 0.16);
    s.catUp = Math.max(0, s.catUp - dt * 0.25);
    if (s.gale || s.season !== s.next) {
      s.gale = Math.min(1, s.gale + dt / 2.1);
      if (s.gale >= 1) [s.season, s.gale] = [s.next, 0];
    }
    if (s.feast) s.age += dt;
    if (dt && s.born >= 1) airs.pass(dt, s.next, s.hour, !!s.feast && s.feast !== "dragon");
    furnish();
    const i = Math.min(2, Math.floor(s.hour));
    card.set(HOURS[night() ? NIGHT : Math.min(2, hourOf(s.focus[0], s.focus[1]))].subarray(0, 3));
    const k = dpr / point, e = ease(clamp(s.clear)), d = sun();
    plate.print(blocks, marks, whose, HOURS[i], HOURS[i + 1], card, wave(), fields, air, many, {
      gale: [s.gale ? front() : -999, s.wind, s.gale ? Math.min(1, s.gale * 8, (1 - s.gale) * 8) : 0], season: [s.season, s.next], open: [NO.sky, NO.disc, NO.far, NO.mid],
      gloom: airs.now.gloom, blow: airs.now.blow, time: s.time, born: s.born, hush: s.quietFade, quiet: s.quiet.map((v) => v * k), clear: s.clear > 0.02 ? e : 0,
      room: s.focus.map((v) => v * k), hand: s.hand.map((v) => v * k), sun: [(half + d.x) * F, (R - d.y) * F],
    });
  };
  /** whether the page's own words, at the head of the picture, stand on the night */
  const night = () => hourOf(W / dpr / 2, 40) === NIGHT;

  return {
    state: s,
    /** the weather: what there is, and a way to ask for some */
    weather: airs,
    fit,
    /** for a computer that cannot keep up */
    coarsen() {
      if (coarse) return false;
      coarse = true;
      return fit();
    },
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
    /** and one somewhere by itself */
    drift() {
      if (lanterns.length < 24) lanterns.push({ x: set.boat[0] + (Math.random() - 0.45) * (narrow ? 26 : 60), y: 1 + Math.random() * (hor - 12), t: 0, fest: true });
    },
    /** a character typed on the keyboard comes down in a column (counted in cells) */
    type(ch: string, x: number) {
      if (CUTS.includes(ch) && typed.length < 90) typed.push({ c: ch, x: clamp(x, 1, C - 1), y: -1, to: R - 3 - Math.floor(Math.random() * hor * 0.62), v: 9, lain: 0, float: false });
    },
    /** a column over the open water to begin a line of typing at */
    column: () => Math.round(half + set.boat[0] - (narrow ? 14 : 6) + Math.random() * (narrow ? 6 : 14)),
    /** the picture as it stands, for the magnifying glass: points, signs, and the colours of a cell */
    sheet: () => ({ C, R, F, X, cell: q / dpr, blocks, marks, colours: (x: number, y: number) => HOURS[hourOf(((x + 0.5) * q) / dpr, ((y + 0.5) * q) / dpr)] }),
    /** what can only be read through the glass stands on the water here, in CSS pixels */
    hidden(): [number, number] {
      const [x, y] = to(set.boat[0] + (narrow ? 2 : 21), set.boat[1] + (narrow ? 22 : 2), Z.boat);
      return [((x / F) * q) / dpr, ((y / F) * q) / dpr];
    },
    puff() {
      puffs.push({ x: mix(-half - 18, set.bridge[0], s.train) + 17, y: set.bridge[1] + 4, vx: -2.6, vy: 3.4, ink: INK.far, life: 1, sway: 0 });
    },
  };
}
export type Stage = Awaited<ReturnType<typeof stage>>;
