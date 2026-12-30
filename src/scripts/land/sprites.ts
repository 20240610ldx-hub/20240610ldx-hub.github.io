/**
 * The small things of the landscape, drawn point by point: a letter is half a cell in the flat colour
 * the letter stands for (INK), a space lets what is behind show through. On their way into the picture they
 * are cut twice as fine (`fine`); the dormitory is drawn at that grain from the start.
 */

/** the inks, in the order of the colours each hour has for them (stage.ts) */
export const INKS = ["ground", "disc", "halo", "far", "mid", "rock", "field", "stroke", "crop", "ink", "paper", "lamp", "seal", "glint", "wave", "wall", "pane", "star", "town", "crater", "bridge", "deep", "lit", "glow", "ember", "shade", "spark", "fleck", "bloom", "petal", "gold", "rust", "russet", "snow", "ice", "young", "shoot", "moss", "loam", "slate"] as const;
export const INK = Object.fromEntries(INKS.map((n, i) => [n, i])) as Record<(typeof INKS)[number], number>;
export const LETTER: Record<string, number> = { i: INK.ink, p: INK.paper, l: INK.lamp, r: INK.seal, w: INK.wall, k: INK.rock, n: INK.pane, t: INK.town, b: INK.bridge, s: INK.stroke, f: INK.field, d: INK.deep, g: INK.lit, h: INK.shade };

export type Sprite = string[];
/** twice as large, its steps cut finer: a corner goes with the two neighbours that agree on it (Scale2x) */
export const fine = (g: Sprite, round = true): Sprite => {
  const w = Math.max(...g.map((r) => r.length)), at = (x: number, y: number) => g[y]?.[x] ?? " ", out: string[] = [];
  for (let y = 0; y < g.length; y++) {
    let a = "", b = "";
    for (let x = 0; x < w; x++) {
      const p = at(x, y), n = at(x, y - 1), e = at(x + 1, y), s = at(x, y + 1), v = at(x - 1, y), on = round && v !== e && n !== s;
      a += (on && v === n ? v : p) + (on && n === e ? e : p);
      b += (on && v === s ? v : p) + (on && s === e ? e : p);
    }
    out.push(a, b);
  }
  return out;
};
const art = (s: string): Sprite => s.replace(/^\n|\n\s*$/g, "").split("\n");

/** a boat folded out of a sheet, a lantern at either end */
export const BOAT = art(`
                ii
               ipki
              ippkki
             ipppkkki
            ippppkkkki
           ipppppkkkkki
   l      ippppppkkkkkki      l
  lll    ipppppppkkkkkkki    lll
  lll   ippppppppkkkkkkkki   lll
   i   ipppppppppkkkkkkkkki   i
  iiiiiiiiiiiiiiiiiiiiiiiiiiiiii
   ippppppppppppppppppppppppkki
    ipppppppppppppppppppppkkki
     ippppppppppppppppppkkkki
      ipppppppppppppppkkkkki
       iiiiiiiiiiiiiiiiiiii`);
export const BOAT_SMALL = art(`
          ii
         ipki
        ippkki
  l    ipppkkki    l
 lll  ippppkkkki  lll
  i  ipppppkkkkki  i
 iiiiiiiiiiiiiiiiiiii
  ipppppppppppppkkki
   ippppppppppkkkki
    iiiiiiiiiiiiii`);
/** a magnifying glass, put down */
export const LOUPE = art(`
   iiiii
  ipppppi
 ippppppfi
 ipppppffi
 ippppffpi
 ipppffppi
  ippppppi
   iiiiiii
        iii
         iii
          iii
           ii`);
export const CRANE = [
  art(`
i           i
ii         ii
 iii     iii
   iiiiiii
     iii`),
  art(`

iiii     iiii
 iiiiiiiiiii
    iiiii
     iii`),
  art(`

     iii
  iiiiiiiii
 iii     iii
 i         i`),
  art(`

iiii     iiii
 iiiiiiiiiii
    iiiii
     iii`),
];
export const CAT = {
  awake: art(`
i i
iii    i
iii    i
 iiiiiii
 iiiiii
 i i i i`),
  step: art(`
i i
iii     i
iii    i
 iiiiiii
 iiiiii
  i ii i`),
  asleep: art(`



  iiii
iiiiiiii
iiiiiiiii`),
};
/** my seal, flown as a kite */
export const KITE = art(`
ppppppppppppp
prrrrrrrrrrrp
prrrrrrrrrrrp
prpprrrprrrrp
prprprrprrrrp
prprprrprrrrp
prprprrprrrrp
prpprrrppprrp
prrrrrrrrrrrp
prrrrrrrrrrrp
ppppppppppppp`);
/** three standing stones, written over */
export const STONES = art(`
  kkkkk
 kkkkkkk
 kpppppk
 kkkkkkk    kkkkk
 kppppkk   kkkkkkk
 kkkkkkk   kpppppk
 kpppppk   kkkkkkk    kkkkk
 kkkkkkk   kppppkk   kkkkkkk
 kpppkkk   kkkkkkk   kpppppk
 kkkkkkk   kpppppk   kkkkkkk
 kpppppk   kkkkkkk   kpppkkk
 kkkkkkk   kpppkkk   kkkkkkk
 kppppkk   kkkkkkk   kppppkk
kkkkkkkkk kkkkkkkkk kkkkkkkkk`);
/** engine first, then two carriages; it runs to the right */
export const TRAIN = art(`
 bbbbbbbbbbbbbb   bbbbbbbbbbbbbb   bbbbbbbbbbb
bbbbbbbbbbbbbbbb bbbbbbbbbbbbbbbb bbbbbbbbbbbbbb
bbllbbllbbllbbbb bbllbbllbbllbbbb bbllbbllbblllbb
bbllbbllbbllbbbbbbbllbbllbbllbbbbbbbllbbllbblllbbb
bbbbbbbbbbbbbbbb bbbbbbbbbbbbbbbb bbbbbbbbbbbbbbbb
  bb        bb     bb        bb     bb        bb`);
/** whoever holds the line */
export const FLYER = art(`
 i  
iiii
 i
i i`);
/** a farmhouse among the fields, its window lit in the evening, and whoever works there */
export const HUT = art(`
   tttttt
  tttttttt
 tttttttttt
  wwwwwwww
  wnnwwkkw
  wnnwwkkw`);
export const FARMER = [art(`
 l
lll
 i
i i`), art(`
 l
lll
 i
 i`)];
/** the far town: where each block begins, how wide and how high it is */
export const TOWN: [x: number, w: number, h: number][] = [
  [0, 6, 7], [6, 4, 13], [11, 6, 17], [17, 5, 11], [23, 5, 24], [28, 3, 15], [32, 7, 19], [40, 5, 30], [42, 1, 40], [46, 6, 21], [53, 4, 14], [57, 6, 26], [64, 5, 16], [70, 7, 20], [78, 5, 11], [84, 6, 6],
];

export interface House {
  rows: Sprite;
  /** where each of the sixteen windows is, and how large they all are */
  windows: [x: number, y: number][];
  pane: number;
}
/** the dormitory: two floors of eight windows, one for each person interviewed */
export function house(pane: number, gap: number): House {
  const big = pane > 4, step = pane + gap, w = 8 * step + gap + 2, floor = step + (big ? 6 : 2), roof = 4, top = big ? 12 : 4, h = top + roof + floor * 2 + (big ? 6 : 2), side = big ? 10 : 4;
  const g = Array.from({ length: h }, () => Array<string>(w + side + 6).fill(" ")), windows: House["windows"] = [];
  const box = (x: number, y: number, bw: number, bh: number, c: string) => {
    for (let j = y; j < y + bh; j++) for (let i = x; i < x + bw; i++) if (g[j]?.[i] !== undefined) g[j][i] = c;
  };
  if (big) {
    // the stairs' head with its door, a water tank on legs, an aerial
    box(w - 40, 3, 18, 9, "s");
    box(w - 42, 2, 22, 1, "k");
    box(w - 36, 6, 4, 6, "k");
    for (let i = 0; i < 4; i++) box(w - 29 + i * 2, 5, 1, 3, "d");
    box(17, 2, 12, 6, "k");
    box(16, 1, 14, 1, "k");
    for (let i = 0; i < 5; i++) box(18 + i * 2, 3, 1, 4, "s");
    for (const x of [18, 27]) box(x, 8, 1, 4, "k");
    for (let i = 0; i < 4; i++) box(19 + i * 2, 11 - i, 2, 1, "k");
    box(w - 8, 0, 1, 12, "k");
    box(w - 12, 2, 9, 1, "k");
    box(w - 11, 5, 7, 1, "k");
  } else box(w - 20, 0, 10, top, "k");
  box(0, top, w + side + 6, roof - 1, "k");
  box(1, top + roof - 1, w + side + 4, 1, "d");
  box(2, top + roof, w, h - top - roof, "w");
  box(w + 2, top + roof, side, h - top - roof, "s");
  // under the eaves and down one side the wall lies in shade; courses of brick here and there
  for (let y = top + roof; y < h; y++)
    for (let x = 2; x < w + 2; x++) {
      const under = y - top - roof;
      if (under < 1 || (under < 3 && (x + y) & 1) || (x > w - 4 && (x + y) & 1)) g[y][x] = "h";
    }
  if (big) for (let i = 0; i < 26; i++) box(4 + ((i * 53) % (w - 8)), top + roof + 4 + ((i * 29) % (h - top - roof - 6)), 3, 1, "h");
  // Crisp corner seam separating sunlit front facade from shaded side wall
  if (big) for (let y = top + roof; y < h; y++) g[y][w + 2] = "d";
  for (let y = top + roof + 2; y < h; y += 3) for (let x = w + 3; x < w + 2 + side; x++) if ((x + (y % 2)) % 4) g[y][x] = "d";
  for (let f = 0; f < 2; f++) {
    const y = top + roof + (big ? 4 : 2) + f * floor;
    for (let k = 0; k < 8; k++) {
      const x = 2 + gap + k * step;
      windows.push([x, y]);
      if (!big) continue;
      // a sill, a rail of bars, on some of them the washing on its line
      box(x - 1, y - 1, pane + 2, pane + 2, "h");
      box(x - 2, y + pane + 2, pane + 4, 1, "k");
      for (let i = 0; i < pane + 4; i += 2) box(x - 2 + i, y + pane + 3, 1, 2, "k");
      box(x - 2, y + pane + 5, pane + 4, 1, "k");
      if ([1, 4, 6, 11, 13].includes(f * 8 + k)) ["r", "p", "l"].forEach((c, n) => (k + n) % 3 && (box(x - 2 + n * 4, y + pane + 3, 3, 3 + (n & 1), c), box(x - 2 + n * 4, y + pane + 3, 1, 1, "k")));
    }
  }
  const dw = big ? 9 : 5, dh = big ? 9 : 5, dx = Math.round(w / 2) - 2;
  box(dx - 1, h - dh - 1, dw + 2, dh + 1, "h");
  box(dx, h - dh, dw, dh, "k");
  if (big) box(dx + 4, h - dh + 1, 1, dh - 1, "s");
  if (big) {
    // Two-course ashlar stone foundation wall, cap ledge, hanging grass apron, and 5 wide 2-point front steps
    const extra = 14;
    for (let j = 0; j < extra; j++) g.push(Array<string>(w + side + 6).fill(" "));
    // Row 0: protruding stone cap ledge; Row 1: crisp shadow line beneath ledge
    box(1, h, w + 1, 1, "h");
    box(w + 2, h, side + 1, 1, "d");
    box(1, h + 1, w + side + 2, 1, "k");
    // Course 1 (rows 2..4): giant ashlar blocks with dark mortar joints
    for (let j = 2; j <= 4; j++) {
      for (let x = 2; x < w + 2; x++) {
        const joint = (x - 2) % 11 === 0, blk = Math.floor((x - 2) / 11);
        g[h + j][x] = joint ? "k" : j === 2 ? (blk & 1 ? "f" : "s") : j === 4 && (blk + x) % 3 === 0 ? "d" : "s";
      }
      for (let x = w + 2; x < w + 2 + side; x++) g[h + j][x] = x === w + 2 || (x - w - 2) % 7 === 0 ? "k" : "d";
    }
    // Row 5: horizontal mortar seam between stone courses
    box(2, h + 5, w + side, 1, "k");
    // Course 2 (rows 6..8): staggered half-block ashlar course
    for (let j = 6; j <= 8; j++) {
      for (let x = 2; x < w + 2; x++) {
        const joint = (x + 3) % 11 === 0, blk = Math.floor((x + 3) / 11);
        g[h + j][x] = joint ? "k" : j === 6 ? (blk & 1 ? "s" : "f") : j === 8 && (blk + x) % 3 === 0 ? "d" : "s";
      }
      for (let x = w + 2; x < w + 2 + side; x++) g[h + j][x] = x === w + 2 || (x - w + 1) % 7 === 0 ? "k" : "d";
    }
    // Row 9: base mortar line; Rows 10..12: hanging grass tufts along foot of foundation wall
    box(2, h + 9, w + side, 1, "k");
    for (let x = 2; x < w + 2; x++) {
      const tuft = (x * 7 + 3) % 5;
      if (tuft < 3) g[h + 10][x] = tuft === 0 ? "f" : "s";
      if (tuft === 0 || (x % 6 === 2)) g[h + 11][x] = "s";
      if (x % 7 === 1) g[h + 12][x] = "d";
    }
    // Five symmetrical two-point-tall front steps widening down from doorway to grass foot
    for (let st = 0; st < 5; st++) {
      const sw_ = dw + 2 + st * 2, sx_ = dx - 1 - st;
      box(sx_, h + st * 2, sw_, 1, "w");
      box(sx_, h + st * 2 + 1, sw_, 1, "h");
    }
    box(dx - 6, h + 10, dw + 12, 1, "w");
    box(dx - 6, h + 11, dw + 12, 1, "h");
  }
  return { rows: g.map((r) => r.join("")), windows, pane };
}
