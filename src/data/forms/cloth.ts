/**
 * The cloth of the "necessity and chance" study (tools/cloth/make.py): 142 warp threads, one to a
 * country or territory, and 72 rows of weft, one to a year. Used while building (the figures) and in
 * the browser (scripts/cloth), so both draw from the same numbers.
 */
import type { Lang } from "../../i18n/ui";
import D from "./cloth.json";

const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export const N = D.iso.length;
export const FROM = D.from;
export const TO = D.to;
/** rows of weft: growth in 1951, 1952 … 2022 */
export const ROWS = TO - FROM;
export const DECADES = 7;

const q = new Uint16Array(bytes(D.income).buffer);
/** log income per head of thread `k` in year `y` */
export const logInc = (k: number, y: number) => D.base + q[k * (ROWS + 1) + y - FROM] / D.step;
export const income = (k: number, y: number) => Math.exp(logInc(k, y));
/** growth in the year ending row `r`, in per cent */
export const growth = (k: number, r: number) => 100 * (logInc(k, FROM + r + 1) - logInc(k, FROM + r));
/** mean growth a year over a stretch */
export const mean = (k: number, a: number, b: number) => (100 * (logInc(k, b) - logInc(k, a))) / (b - a);
/** growth over decade `d`, which begins in 1950 + 10d */
export const decade = (k: number, d: number) => mean(k, FROM + d * 10, FROM + d * 10 + 10);

export const thread = (iso: string) => D.iso.indexOf(iso);
export const nameOf = (k: number, lang: Lang) => D[lang][k];
/** which third the country's rule-of-law score fell in at the start of decade `d`: 0 low, 1, 2 high; 3 no score */
export const third = (k: number, d: number) => Number(D.third[Math.min(d, DECADES - 1)][k]);
export const FELL = D.fell;
export const SIZE = D.size;

/** threads in the order of `by`, smallest first */
export const order = (by: (k: number) => number) => {
  const v = Array.from({ length: N }, (_, k) => by(k));
  return v.map((_, k) => k).sort((a, b) => v[a] - v[b] || a - b);
};
/** a thread's place among all in decade `d`, 1 for the fastest */
export const ranks = (d: number) => {
  const r = new Array<number>(N);
  order((k) => -decade(k, d)).forEach((k, i) => (r[k] = i + 1));
  return r;
};

/** every pair of the guessing game: the starting year, the higher scorer, the lower */
const p = bytes(D.pairs);
export const PAIRS = p.length / 3;
export const AHEAD = D.ahead;
export const pair = (i: number) => ({ from: FROM + p[i * 3] * 10, high: p[i * 3 + 1], low: p[i * 3 + 2] });

/** growth in words */
export const said = (g: number, lang: Lang) => {
  const v = Math.abs(g).toFixed(1);
  if (v === "0.0") return lang === "zh" ? "没有变" : "no change";
  return lang === "zh" ? `${g > 0 ? "涨" : "跌"} ${v}%` : `${g > 0 ? "up" : "down"} ${v}%`;
};
