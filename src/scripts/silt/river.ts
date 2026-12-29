/**
 * The year's silt as a river: what comes off the slopes enters at one end, what is caught on the way turns out of it,
 * and the rest passes the five stations. Every width is an amount, so one river can swell or shrink into another.
 * The figure draws it once at build and figures.ts redraws it as the decades change.
 */
/** washed off, check dams, tributary reservoirs, main reservoirs, irrigation, laid down in the Ningxia–Inner Mongolia channel (+) or scoured from it (−), passed */
export type Flow = [number, number, number, number, number, number, number];
export interface Shape { wide: boolean; long: number; top: number; unit: number; turn: number; out: number[]; up: number; end: number; edge: number }
export const WIDE: Shape = { wide: true, long: 956, top: 86, unit: 8.4, turn: 12, out: [268, 404, 540, 676], up: 128, end: 318, edge: 30 };
export const TALL: Shape = { wide: false, long: 540, top: 40, unit: 6.2, turn: 9, out: [150, 228, 306, 384], up: 70, end: 206, edge: 8 };

const n = (x: number) => x.toFixed(1);

export function river(f: Flow, s: Shape) {
  const { unit: u, turn: r } = s, p = (a: number, c: number) => (s.wide ? `${n(a)} ${n(c)}` : `${n(c)} ${n(a)}`);
  // a quarter turn is swept the other way when the drawing stands on its end
  const arc = (R: number, cw: boolean, a: number, c: number) => `A${n(R)} ${n(R)} 0 0 ${(cw ? 1 : 0) ^ (s.wide ? 0 : 1)} ${p(a, c)}`;
  const [born, , , , , nm] = f, gone = Math.max(nm, 0) * u, gain = Math.max(-nm, 0) * u;
  const lo = s.top + born * u;
  let hi = s.top, d = `M${p(0, lo)}L${p(0, hi)}`;
  // far bank: a little is left upstream, or fetched from there
  if (gone > 0.05) {
    d += `L${p(s.up, hi)}${arc(r, false, s.up + r, hi - r)}L${p(s.up + r, s.edge)}L${p(s.up + r + gone, s.edge)}L${p(s.up + r + gone, hi - r)}${arc(r + gone, true, s.up, hi + gone)}`;
    hi += gone;
  } else if (gain > 0.05) {
    d += `L${p(s.up, hi)}L${p(s.up, s.edge)}L${p(s.up + gain, s.edge)}L${p(s.up + gain, hi - gain - r)}${arc(r, false, s.up + gain + r, hi - gain)}`;
    hi -= gain;
  }
  const taken = [f[1], f[2], f[3], f[4]].map((x) => x * u), last = s.out[3] + r + 60;
  const stay = lo - hi - taken.reduce((a, b) => a + b, 0), pass = f[6] * u;
  d += `L${p(last, hi)}L${p(s.long, hi)}L${p(s.long, hi + pass)}L${p(last + 90, hi + pass)}L${p(last, hi + stay)}`;
  // near bank, back up the river: each branch turns out of it
  let b = hi + stay;
  for (let i = 3; i >= 0; i--) {
    const w = taken[i], a = s.out[i];
    if (w < 0.05) continue;
    d += `L${p(a, b)}${arc(r + w, true, a + r + w, b + r + w)}L${p(a + r + w, s.end)}L${p(a + r, s.end)}L${p(a + r, b + w + r)}${arc(r, false, a, b + w)}`;
    b += w;
  }
  return `${d}L${p(0, lo)}Z`;
}
/** where the labels of the branches stand along the river */
export const mid = (f: Flow, s: Shape, i: number) => s.out[i] + s.turn + (f[i + 1] * s.unit) / 2;
