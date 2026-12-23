/**
 * The signs the landscape on the home page is drawn with, and which one goes where.
 *   atlas   every printable sign once, at the exact size of a cell, so that none is ever scaled
 *   shapes  for a cell with an edge in it: the sign whose ink lies where the edge does
 *   flats   for an even cell: a few signs per material, tone and direction of the brush
 * Letters are left out of both tables; they only appear in things built by hand (sprites.ts).
 */
import { apart, measure } from "../ascii/glyphs";

const SIGNS = " .,:;'`\"^~-_=+*<>/\\|()[]{}!#%";
export const COLS = 16;
export const ROWS = 6;
/** a sign's place in the atlas */
export const at = (c: string) => c.charCodeAt(0) - 32;

export function atlas(w: number, h: number, family: string, weight: number): HTMLCanvasElement {
  const c = document.createElement("canvas"), x = c.getContext("2d")!;
  [c.width, c.height] = [w * COLS, h * ROWS];
  x.font = `${weight} ${(w / 0.6) * 1.04}px ${family}`;
  [x.textAlign, x.textBaseline, x.fillStyle] = ["center", "alphabetic", "#fff"];
  for (let i = 0; i < 95; i++) x.fillText(String.fromCharCode(32 + i), ((i % COLS) + 0.5) * w, (Math.floor(i / COLS) + 0.5) * h + w * 0.6);
  return c;
}

/** four tones for each of a cell's six parts: 4096 cases, each with its sign */
export function shapes(family: string, weight: number, ratio: number): Uint8Array {
  const all = measure(family, weight, ratio, 1 / 0.6, SIGNS), out = new Uint8Array(4096), v = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 4096; i++) {
    for (let k = 0, n = i; k < 6; k++, n >>= 2) v[k] = (n & 3) / 3;
    let best = all[0], e = Infinity;
    for (const s of all) {
      const d = apart(s.v, v, e);
      if (d < e) [best, e] = [s, d];
    }
    out[i] = at(best.c);
  }
  return out;
}

/** material → brush direction (flat, rising, upright, falling) → six tones, light to dark, of up to four signs */
const same = (...t: string[]) => [t, t, t, t];
const FLATS: string[][][] = [
  /* 0 sky   */ same(".", ".", ".", ".", ".", "."),
  /* 1 rock  */ [[".", "-", "-_", "=-", "=", "#="], ["'", "/", "/'", "//;", "/", "#/"], [".", ":", "|:", "|!", "|", "#|"], ["`", "\\", "\\`", "\\\\;", "\\", "#\\"]],
  /* 2 bark  */ [[".", "~", "-~", "=~", "=", "#"], [",", "/", "/(", "/(", "/", "%"], [".", ":", "|)", "|(", "{|", "#"], ["`", "\\", "\\)", "\\)", "\\", "%"]],
  /* 3 leaf  */ same("'`", "\"'", "*\"", "*^", "*%", "%#"),
  /* 4 grass */ [[".", ",.", "-\"", "=\"", "=", "#"], [".", "'", "/\"", "/", "/", "%"], [",", "\"'", "\";", ";!", "!|", "|"], [".", "`", "\\\"", "\\", "\\", "%"]],
  /* 5 ridge */ [[".", ".:", ":", ":-", "=", "="], [".", "':", ":/", "/", "/", "%"], [".", ":", ":", ":|", "|", "|"], [".", "`:", ":\\", "\\", "\\", "%"]],
  /* 6 water */ same("-", "~-", "-~", "~=", "=~", "="),
  /* 7 light */ same(".", ".:", ":+", "+*", "*", "#"),
];
export const FLAT_W = 24;
export const FLAT_H = 32;
export function flats(): Uint8Array {
  const out = new Uint8Array(FLAT_W * FLAT_H);
  FLATS.forEach((m, i) => m.forEach((tones, a) => tones.forEach((s, t) => [0, 1, 2, 3].forEach((k) => (out[(i * 4 + a) * FLAT_W + t * 4 + k] = at(s[k % s.length]))))));
  return out;
}

/** 32 × 32 ranks, evenly scattered at every tone (void and cluster): where the marks of a thin tone fall */
export const BLUE = Uint8Array.from(atob("4UbwvxNMnjkVSnv9jbsKQOQWV2y28HyVvi/g0iVfPReSrABoiS3K6I6nAitH2oLKKLL7AIgcOORRp3VGgrembFrMezz9rnYhYMPgs3Mho2aVeTiix16wcA3zF5joBPMvD+gj1JtYC/SEUTuY6Vj4BdZc30fsKtdDishhN79OfMU/i1O1FeBFuSnRDGkVrzVMvR2PEXSbCf6iI9yrbifanbv4bjSCZJPXbY/3wIjPeJ7xMLHPUoO3ZzF9Vgn2kxRlHqcIwe8lpgM8rCBSPibiDm2GYPk6wh3TSbPrh0DNVeSDTduZQ852+l3ed53wYJDDQtQWlgbrWpHiGMUvqHizN+0reRpbshRMwDERttcBrVQh5qpLcqczdgOba1wc/gKVuWPI/Y025H6f7YdIbzb/g5wter7fI876r0LxjNlJbtIRPKUEbdOXKQdm0SSYxhpozPJcDD2LY1GFK8sQuqInWJx96VC4HVn1qz+8W959TbYGRJHJ9qEQxBveTno144L0G9coiuFDxm/bjBn5CansNN9wsR9pSLXubJ6yYpQJQcFzSK5nEqKED08ypHpFKWKLnxLWNuF5LZI8CPse6c+oXpAG78I4+Si07spo55PTwBz4gE6qiQLQ51l/xUJwUyr80DCdVXjSYZZ1CiVUtBNxP1nHJ2H+vVIcrtgul7uFE7hqgNkfjQFK3T6t2oM49aTcuAXqmBdBoW+NEWbsANugPRj3Rrfspb4V/F6awQJQfS5liDtxzYDwMrr2Tak5YOZPmbAPZTZxLH6OMRrqauCWD/ef3bQsXQrHRCOHcsQmfMhyKojN41fyx03RdEOpH86vRSJTDueq2pNk380X/5EO7VvcS6AKlR2sB6Dxu4Y1VXPVgcRriUobd7AFnFquSr03B/O6Ina8QWriWRIoX/vAGO0zpv06mvIzVOo/fzDiaqWUfjpi2P6FzDB8lNijBYxnmQxdH9YBvM6PJr/xC4ogzEcYyaRQKhRVqfg+a8ZJ5juw0nu2T2yAXg3VdWS02Vb6rWnvBI6x5pYAvyDqE3+5JFTyQpDlpCL3qkuZGUWgeCvhhzTccT5j03VGhqxTMtCSdAbDLhDLRDGG4y38yzcBwhRLnyTD9iC5L/Nfyppr/xndoWb6iVrutW4Wr1d+5ZJbd9S3XIEOjE6j2Awp5QOoXTuBIas5cpcDz1+Owg1nuvUulAjlR6jeaRaQdLg9iknGtelM2bwaxVDdOeslSKseQclk+TpzyTL7vkDvVtZ66ycNj2IIe+cshKESd57U6IWj2xmEsiKRBFiBJJsQrRuccNE09JpApmj8RLP0VjNvB1F5LJ1X1e5tsdDjZcg1YfVSpX/BJtVPC8seY4sLxJf/vQ=="), (c) => c.charCodeAt(0));
