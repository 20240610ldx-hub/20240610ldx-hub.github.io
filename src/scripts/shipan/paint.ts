/**
 * What is painted on the board, in vermilion: drawn once to a canvas a plate, red where there is
 * paint and green where a pit is sunk. scripts/shipan/shaders.ts lays it over the lacquer and wears it away.
 */
import { TERMS, at } from "../../data/forms/shipan";
import { dice, letter, stroke } from "./brush";

/** the plates, in units of the round plate's radius; the square's side is to its diameter as 13.5 to 9.4 */
export const R = 1, E = 1.436, CAP = 0.4;
/** the channel the marks slide in: its middle and half its width */
export const CHANNEL = 1.125, CHANNEL_W = 0.062;
/** what each texture covers, from the middle to the edge */
export const COVER = { disc: 1.01, earth: 1.445, cap: 0.41 };
const rad = Math.PI / 180;
/** a place on the board: `b` degrees clockwise from due north, `r` from the middle; north is +y on the canvas */
export const spot = (b: number, r: number): [number, number] => [-Math.sin(b * rad) * r, Math.cos(b * rad) * r];

type Ctx = CanvasRenderingContext2D;
function sheet(size: number, cover: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d")!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, size, size);
  x.fillStyle = "#f00";
  const k = size / (2 * cover);
  x.setTransform(k, 0, 0, k, size / 2, size / 2);
  return [c, x];
}
/** a line drawn by hand: it wavers and its weight changes, and it may miss a little where it starts */
function line(x: Ctx, pts: [number, number][], w: number, rnd: () => number) {
  const a = rnd() * 6, b = rnd() * 6;
  let run = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / (w * 0.35)));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      run += d / n;
      const q = w * (0.5 + 0.16 * Math.sin(run * 17 + a) + 0.1 * Math.sin(run * 53 + b));
      const off = w * 0.3 * Math.sin(run * 6 + b);
      x.beginPath();
      x.arc(x0 + (x1 - x0) * t + (off * (y1 - y0)) / d, y0 + (y1 - y0) * t - (off * (x1 - x0)) / d, q, 0, 7);
      x.fill();
    }
  }
}
const ring = (x: Ctx, r: number, w: number, rnd: () => number, from = 0, to = 361) =>
  line(x, Array.from({ length: Math.ceil((to - from) / 1.5) + 1 }, (_, i) => spot(from + Math.min(to - from, i * 1.5), r)), w, rnd);

/** the days of a year, a small pit each round the rim: where the Sun stands at noon */
const pits = () => {
  const out: number[] = [];
  for (let m = 1; m <= 12; m++) for (let d = 1; d <= [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; d++) out.push(at([m, d]));
  return out;
};

export function paintDisc(size: number) {
  const [c, x] = sheet(size, COVER.disc), rnd = dice(24);
  ring(x, 0.915, 0.0062, rnd);
  ring(x, 0.6, 0.0075, rnd);
  ring(x, 0.578, 0.0035, rnd);
  TERMS.forEach((t, i) => {
    const eighth = i % 3 === 0;
    // the eight that begin the seasons and stand at their middles are ruled double, out to the rim
    if (eighth) for (const s of [-1, 1]) line(x, [0.602, 0.99].map((r) => spot(i * 15 + (s * 0.42) / r, r)), 0.0044, rnd);
    else line(x, [spot(i * 15, 0.602), spot(i * 15, 0.912)], 0.0042, rnd);
    [...t.zh].forEach((ch, j) => {
      const b = i * 15 + 7.5 + (rnd() - 0.5) * 0.7, r = j ? 0.685 : 0.832, [px, py] = spot(b, r), [ox, oy] = spot(b, 1);
      const k = (j ? 0.126 : 0.134) / 100;
      x.save();
      x.transform(oy * -k, ox * k, -ox * k * 0.9, -oy * k * 0.9, px, py);
      letter(x, ch, rnd);
      x.restore();
    });
  });
  x.fillStyle = "#0f0";
  for (const b of pits()) {
    const [px, py] = spot(b + (rnd() - 0.5) * 0.12, 0.957 + (rnd() - 0.5) * 0.002);
    x.beginPath();
    x.arc(px, py, 0.0046 + rnd() * 0.0012, 0, 7);
    x.fill();
  }
  return c;
}

export function paintEarth(size: number) {
  const [c, x] = sheet(size, COVER.earth), rnd = dice(4);
  const box = (e: number, w: number) => line(x, [[-e, -e], [e, -e], [e, e], [-e, e], [-e, -e]], w, rnd);
  box(1.372, 0.0085);
  box(1.345, 0.0038);
  for (let q = 0; q < 4; q++) {
    // the four cords to the corners: 立春, 立夏, 立秋 and 立冬 begin on them
    for (const s of [-1, 1]) line(x, [1.222, 1.86].map((r) => spot(45 + q * 90 + (s * 0.62) / r, r)), 0.0052, rnd);
    // and the hooks that stand in the corners
    const [sx, sy] = spot(45 + q * 90, 1).map(Math.sign);
    for (const e of [1.285]) line(x, [[sx * (e - 0.2), sy * e], [sx * e, sy * e], [sx * e, sy * (e - 0.2)]], 0.0075, rnd);
    for (const s of [-1, 1]) line(x, [1.222, 1.342].map((r) => spot(q * 90 + (s * 0.55) / r, r)), 0.0048, rnd);
  }
  ring(x, 1.205, 0.0042, rnd);
  ring(x, 1.045, 0.0042, rnd);
  return c;
}

/** the Dipper as it stands in the sky, from its right ascensions and declinations; the handle's last length points up */
const STARS = [[165.93, 61.75], [165.46, 56.38], [178.46, 53.69], [183.86, 57.03], [193.51, 55.96], [200.98, 54.93], [206.89, 49.31]];
export function paintCap(size: number) {
  const [c, x] = sheet(size, COVER.cap), rnd = dice(7);
  const flat = STARS.map(([a, d]) => [-(a - 183.86) * Math.cos(56 * rad), -(d - 57.03)] as [number, number]);
  const turn = Math.atan2(flat[6][0] - flat[3][0], -(flat[6][1] - flat[3][1]));
  const pts = flat.map(([a, d]) => [(a * Math.cos(turn) + d * Math.sin(turn)) * 0.0212, (-a * Math.sin(turn) + d * Math.cos(turn)) * 0.0212 + 0.05] as [number, number]);
  ring(x, 0.372, 0.0055, rnd);
  ring(x, 0.356, 0.003, rnd);
  for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]]) line(x, [pts[a], pts[b]], 0.0065, rnd);
  pts.forEach(([a, b]) => {
    x.beginPath();
    x.ellipse(a, b, 0.0185 + rnd() * 0.004, 0.0175 + rnd() * 0.004, rnd(), 0, 7);
    x.fill();
  });
  // a short stroke on the rim that the handle runs out to
  stroke(x, [[pts[6][0] * 0.4, -0.345], [0, -0.31]], 0.014, false, rnd);
  return c;
}
