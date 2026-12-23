/**
 * The small things of the landscape, drawn point by point: a letter is half a cell in the flat colour
 * the letter stands for (INK), a space lets what is behind show through.
 */

/** the inks, in the order of the colours each hour has for them (stage.ts) */
export const INKS = ["ground", "disc", "halo", "far", "mid", "rock", "field", "stroke", "crop", "ink", "paper", "lamp", "seal", "glint", "wave", "wall", "pane", "star", "town", "crater", "bridge"] as const;
export const INK = Object.fromEntries(INKS.map((n, i) => [n, i])) as Record<(typeof INKS)[number], number>;
export const LETTER: Record<string, number> = { i: INK.ink, p: INK.paper, l: INK.lamp, r: INK.seal, w: INK.wall, k: INK.rock, n: INK.pane, t: INK.town, b: INK.bridge, s: INK.stroke, f: INK.field };

export type Sprite = string[];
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
  const big = pane > 2, step = pane + gap, w = 8 * step + gap + 1, floor = step + (big ? 3 : 1), roof = 2, top = big ? 6 : 2, h = top + roof + floor * 2 + (big ? 3 : 1), side = big ? 5 : 2;
  const g = Array.from({ length: h }, () => Array<string>(w + side + 3).fill(" ")), windows: House["windows"] = [];
  const box = (x: number, y: number, bw: number, bh: number, c: string) => {
    for (let j = y; j < y + bh; j++) for (let i = x; i < x + bw; i++) if (g[j]?.[i] !== undefined) g[j][i] = c;
  };
  if (big) {
    // the stairs' head, a water tank on legs, an aerial
    box(w - 20, 2, 9, 4, "s");
    box(w - 21, 1, 11, 1, "k");
    box(8, 1, 7, 3, "k");
    box(9, 4, 1, 2, "k");
    box(13, 4, 1, 2, "k");
    box(w - 4, 0, 1, 6, "k");
    box(w - 6, 1, 5, 1, "k");
  } else box(w - 10, 0, 5, top, "k");
  box(0, top, w + side + 3, roof, "k");
  box(1, top + roof, w, h - top - roof, "w");
  box(w + 1, top + roof, side, h - top - roof, "s");
  for (let f = 0; f < 2; f++) {
    const y = top + roof + (big ? 2 : 1) + f * floor;
    for (let k = 0; k < 8; k++) {
      const x = 1 + gap + k * step;
      windows.push([x, y]);
      // under each window its rail, on some of them the washing
      if (big) box(x - 1, y + pane + 1, pane + 2, 1, "k");
      if (big && [1, 4, 6, 11, 13].includes(f * 8 + k)) ["r", "p", "l"].forEach((c, n) => (k + n) % 3 && box(x - 1 + n * 2, y + pane + 2, 1 + (n & 1), 2, c));
    }
  }
  box(Math.round(w / 2) - 1, h - (big ? 4 : 3), big ? 4 : 3, big ? 4 : 3, "k");
  return { rows: g.map((r) => r.join("")), windows, pane };
}
