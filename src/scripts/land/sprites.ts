/**
 * The small things of the landscape, drawn point by point: a letter is half a cell (or quarter-cell
 * for the fine desktop dormitory and kite) in the flat colour the letter stands for (INK), while a
 * space lets what is behind show through.
 */

/** the inks, in the order of the colours each hour has for them (stage.ts) */
export const INKS = ["ground", "disc", "halo", "far", "mid", "rock", "field", "stroke", "crop", "ink", "paper", "lamp", "seal", "glint", "wave", "wall", "pane", "star", "town", "crater", "bridge", "rim", "dim", "brick", "roof", "sunhi", "sunlo"] as const;
export const INK = Object.fromEntries(INKS.map((n, i) => [n, i])) as Record<(typeof INKS)[number], number>;
export const LETTER: Record<string, number> = { i: INK.ink, p: INK.paper, l: INK.lamp, r: INK.seal, w: INK.wall, k: INK.rock, n: INK.pane, t: INK.town, b: INK.bridge, s: INK.stroke, f: INK.field, d: INK.brick, m: INK.rim, v: INK.wave, u: INK.roof };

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
   ipvpvpvpvpvpvpvpvpvpvpvppkki
    ipppppppppppppppppppppkkki
     ipvpvpvpvpvpvpvpvpvkkkki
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
  ipvpvpvpvpvpvpkkki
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
/** my seal, flown as a kite (quarter-cell precision: 26×22 = 65×55px at q=10) */
export const KITE = art(`
rrrrrrrrrrrrrrrrrrrrrrrrrr
rppppppppppppppppppppppppr
rprrrrrrrrrrrrrrrrrrrrrrpr
rprrrrrrrrrrrrrrrrrrrrrrpr
rprrrrrrrrrrrrrrrrrrrrrrpr
rprrppppppprrrrppprrrrrrpr
rprrpppppppprrrppprrrrrrpr
rprrpprrrppprrrppprrrrrrpr
rprrpprrrppprrrppprrrrrrpr
rprrpprrrppprrrppprrrrrrpr
rprrpprrrppprrrppprrrrrrpr
rprrpprrrppprrrppprrrrrrpr
rprrpprrrppprrrppprrrrrrpr
rprrpprrrppprrrppprrrrrrpr
rprrpppppppprrrpppppppprpr
rprrppppppprrrrpppppppprpr
rprrrrrrrrrrrrrrrrrrrrrrpr
rprrrrrrrrrrrrrrrrrrrrrrpr
rprrrrrrrrrrrrrrrrrrrrrrpr
rppppppppppppppppppppppppr
rrrrrrrrrrrrrrrrrrrrrrrrrr`);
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
   uuuuuu
  uruuuuru
 uuuuuruuuu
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
  /** where each of the sixteen windows is, in sprite coordinates */
  windows: [x: number, y: number][];
  /** window width and height in sprite coordinates */
  paneW: number;
  paneH: number;
  /** true when coordinates are quarter-cells (desktop), false for half-cells (mobile) */
  fine: boolean;
  /** y of the roof top inside the sprite */
  roofY: number;
}

/**
 * Desktop dormitory at quarter-cell precision (2.5px per unit at q=10):
 * Exact 1:1 match to reference measurements:
 *  - Roof: 136 qcells wide (340px), 3 qcells thick
 *  - Front wall: 120 qcells wide (300px), 47 qcells tall (117.5px)
 *  - East side wall: 12 qcells wide (30px) with stone courses
 *  - 2 floors × 8 four-pane mullioned windows (7×8 qcells, step 14 qcells = 35px)
 *  - 12×4 qcell framed iron balconies with 6 crisp vertical pickets under each window
 *  - 9-qcell masonry stone plinth + 5 descending stone steps (11..19 qcells = 28..47px)
 */
export function house(narrow: boolean): House {
  if (narrow) {
    // Compact half-cell dormitory for narrow mobile viewports
    const pane = 2, gap = 2, step = 4, w = 8 * step + gap + 1, floor = 5, roof = 2, top = 2, plinth = 2, side = 2;
    const h = top + roof + floor * 2 + 2 + plinth;
    const g = Array.from({ length: h }, () => Array<string>(w + side + 3).fill(" ")), windows: House["windows"] = [];
    const box = (x: number, y: number, bw: number, bh: number, c: string) => {
      for (let j = y; j < y + bh; j++) for (let i = x; i < x + bw; i++) if (g[j]?.[i] !== undefined) g[j][i] = c;
    };
    box(w - 10, 0, 5, top, "k");
    box(0, top, w + side + 3, roof, "k");
    box(1, top + roof, w, h - top - roof - plinth, "w");
    box(w + 1, top + roof, side, h - top - roof - plinth, "s");
    for (let f = 0; f < 2; f++) {
      const y = top + roof + 1 + f * floor;
      for (let k = 0; k < 8; k++) windows.push([1 + gap + k * step, y]);
    }
    const midX = Math.round(w / 2);
    box(midX - 1, h - plinth - 3, 3, 3, "k");
    box(1, h - plinth, w + side, plinth, "s");
    box(midX - 2, h - plinth, 5, 1, "w");
    box(midX - 3, h - plinth + 1, 7, 1, "d");
    return { rows: g.map((r) => r.join("")), windows, paneW: pane, paneH: pane, fine: false, roofY: top };
  }

  // Quarter-cell high-precision desktop dormitory (136 wide × 76 tall qcells = 340×190px)
  const W = 136, top = 12, roof = 3, wallW = 120, sideW = 12, wallH = 47, plinth = 9, extraStep = 4;
  const wallX = 2, wallY = top + roof, plinthY = wallY + wallH, H = plinthY + plinth + extraStep;
  const g = Array.from({ length: H }, () => Array<string>(W).fill(" ")), windows: House["windows"] = [];
  const box = (x: number, y: number, bw: number, bh: number, c: string) => {
    for (let j = y; j < y + bh; j++) for (let i = x; i < x + bw; i++) if (g[j]?.[i] !== undefined) g[j][i] = c;
  };

  // Rooftop structures: ribbed water tank on braced legs (left), stairwell penthouse (right), aerial
  // Water tank (x=14..28)
  box(13, 3, 16, 1, "k");
  box(14, 4, 14, 4, "k");
  for (let i = 16; i <= 26; i += 2) box(i, 4, 1, 4, "s");
  box(14, 8, 14, 1, "k");
  box(16, 9, 1, 3, "k");
  box(25, 9, 1, 3, "k");
  box(17, 10, 8, 1, "k");
  // Stairwell penthouse (x=82..104)
  box(80, 4, 26, 1, "k");
  box(82, 5, 22, 7, "s");
  box(86, 7, 4, 5, "k");
  box(95, 7, 1, 2, "k");
  box(98, 7, 1, 2, "k");
  box(101, 7, 1, 2, "k");
  // Aerial pole on far right
  box(116, 1, 1, 11, "k");
  box(112, 3, 9, 1, "k");

  // Overhanging roof slab
  box(0, top, W, roof, "k");
  // Cream front facade and shaded east side wall
  box(wallX, wallY, wallW, wallH, "w");
  box(wallX + wallW, wallY, sideW, wallH, "s");
  // Warm subtle dither frieze under eaves & along right facade edge
  for (let j = wallY; j < wallY + 3; j++)
    for (let i = wallX; i < wallX + wallW; i++) if ((i + j) & 1) g[j][i] = "d";
  for (let j = wallY; j < wallY + wallH; j++)
    for (let i = wallX + wallW - 4; i < wallX + wallW; i++) if ((i + j) & 1) g[j][i] = "d";
  // Horizontal masonry courses on east side wall
  for (let j = wallY + 2; j < wallY + wallH; j += 3) {
    box(wallX + wallW, j, sideW, 1, "k");
    for (let i = wallX + wallW + ((j / 3) & 1 ? 2 : 5); i < wallX + wallW + sideW; i += 6) g[j][i] = "s";
  }

  // Two floors × 8 mullioned windows + framed 6-picket iron balconies
  const paneW = 7, paneH = 8, stepX = 14, startX = wallX + 7;
  for (let f = 0; f < 2; f++) {
    const wy = wallY + 5 + f * 20;
    for (let k = 0; k < 8; k++) {
      const wx = startX + k * stepX;
      windows.push([wx, wy]);
      // Subtle 1-qcell window frame sill
      box(wx - 1, wy + paneH, paneW + 2, 1, "d");
      // Framed iron balcony (12 wide × 4 tall: top rail, 2 rows of 6 pickets, bottom rail)
      const bx = wx - 2, by = wy + paneH + 2;
      box(bx, by, 12, 1, "k");
      for (let i = 0; i < 12; i++) {
        const c = (i & 1) === 0 ? "k" : "w";
        g[by + 1][bx + i] = c;
        g[by + 2][bx + i] = c;
      }
      box(bx, by + 3, 12, 1, "k");
      // Colourful laundry draped over selected balconies
      if ([1, 4, 6, 11, 13].includes(f * 8 + k)) {
        ["r", "p", "l"].forEach((c, n) => {
          if ((k + n) % 3) box(bx + 1 + n * 4, by + 1, 3, 3, c);
        });
      }
    }
  }

  // Double front door centered on facade (clears center balconies slightly)
  const midX = wallX + Math.round(wallW / 2), doorW = 9, doorH = 11, doorX = midX - (doorW >> 1), doorY = plinthY - doorH;
  box(doorX - 1, doorY - 1, doorW + 2, doorH + 1, "d");
  box(doorX, doorY, doorW, doorH, "k");
  box(midX, doorY, 1, doorH, "s");

  // Masonry stone foundation plinth (3 courses of staggered blocks with thin 1-qcell mortar lines)
  box(wallX, plinthY, wallW + sideW, plinth, "s");
  for (let c = 0; c < 3; c++) {
    const py = plinthY + c * 3;
    box(wallX, py, wallW + sideW, 1, "k");
    for (let i = wallX + (c % 2) * 5; i < wallX + wallW + sideW; i += 10) box(i, py, 1, 3, "k");
  }

  // 5 descending stone steps matching exact reference widths (11, 13, 15, 17, 19 qcells = 28..47px)
  const stepWidths = [11, 13, 15, 17, 19];
  stepWidths.forEach((sw, idx) => {
    const sy = plinthY + idx * 2;
    box(midX - (sw >> 1), sy, sw, 1, "w");
    box(midX - (sw >> 1), sy + 1, sw, 1, "d");
  });
  box(midX - 9, plinthY + 10, 19, 1, "w");

  return { rows: g.map((r) => r.join("")), windows, paneW, paneH, fine: true, roofY: top };
}
