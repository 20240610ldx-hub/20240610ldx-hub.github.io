/**
 * The board of the solar terms study: where the Sun stands on a day, which of the twenty-four terms
 * that is, and the marks of warmth and cold (tools/shipan/make.py). Used while building (the figures)
 * and in the browser (scripts/shipan), so both draw from the same numbers.
 */
import type { Lang } from "../../i18n/ui";
import D from "./shipan.json";

/** the terms in the order of the board: 冬至 stands at 子, due north, and they follow clockwise */
export const TERMS: Record<Lang, string>[] = [
  ["冬至", "Winter Solstice"],
  ["小寒", "Lesser Cold"],
  ["大寒", "Greater Cold"],
  ["立春", "Start of Spring"],
  ["雨水", "Rain Water"],
  ["惊蛰", "Awakening of Insects"],
  ["春分", "Spring Equinox"],
  ["清明", "Clear and Bright"],
  ["谷雨", "Grain Rain"],
  ["立夏", "Start of Summer"],
  ["小满", "Grain Full"],
  ["芒种", "Grain in Ear"],
  ["夏至", "Summer Solstice"],
  ["小暑", "Lesser Heat"],
  ["大暑", "Greater Heat"],
  ["立秋", "Start of Autumn"],
  ["处暑", "End of Heat"],
  ["白露", "White Dew"],
  ["秋分", "Autumn Equinox"],
  ["寒露", "Cold Dew"],
  ["霜降", "Frost’s Descent"],
  ["立冬", "Start of Winter"],
  ["小雪", "Lesser Snow"],
  ["大雪", "Greater Snow"],
].map(([zh, en]) => ({ zh, en }));

const rad = Math.PI / 180;
/** the Sun's apparent longitude in degrees, good to about 0.01° (Meeus, Astronomical Algorithms, ch. 25) */
export const sun = (ms: number) => {
  // about 70 s between the clock and the time the formula runs on, over the years in question
  const T = ((ms + 70e3) / 86400e3 + 2440587.5 - 2451545) / 36525;
  const M = (357.52911 + 35999.05029 * T) * rad;
  const C = (1.914602 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  const l = 280.46646 + 36000.76983 * T + C - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * T) * rad);
  return ((l % 360) + 360) % 360;
};
/** degrees round the board from due north, 0 at the winter solstice */
export const bearing = (ms: number) => (sun(ms) + 90) % 360;
/** an hour of a day, Beijing time, in the year the board is set to: one whose terms fall on their commonest dates */
const YEAR = 2001;
export const at = ([m, d]: number[], hour = 12) => bearing(Date.UTC(YEAR, m - 1, d, hour - 8));
/** the term that holds a moment: a term begins on the day the Sun reaches it */
export const termOn = (ms: number) => {
  const day = Math.floor((ms + 8 * 3600e3) / 86400e3) * 86400e3 - 8 * 3600e3;
  return Math.floor(bearing(day + 86400e3 - 1) / 15);
};

export type MarkId = "thaw" | "five" | "warm" | "cool" | "frost";
export const MARKS: MarkId[] = ["thaw", "five", "warm", "cool", "frost"];
/** a day, with the 95% interval where one was worked out */
type Day = [number[], number[]?, number[]?] | null;
export interface Place {
  zh: string;
  en: string;
  marks: Record<MarkId, { at: [Day, Day]; word: (number | null)[] }>;
  /** first frost: which of the thirty years of each period are on record */
  years?: [string, string];
}
export const PLACES = D.places as unknown as Place[];
export const ELEVEN = PLACES[0];
export const placeOf = (en: string) => PLACES.find((p) => p.en === en)!;
/** days the temperature of each term arrives sooner (negative) or later, and its interval; none near midwinter and midsummer */
export const SHIFTS = D.shifts as ([number, number, number] | null)[];

const EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const day = ([m, d]: number[], lang: Lang) => (lang === "zh" ? `${m} 月 ${d} 日` : `${d} ${EN[m - 1]}`);
/** the same where there is little room: on the board and beside it */
export const tagDay = ([m, d]: number[], lang: Lang) => (lang === "zh" ? day([m, d], lang) : `${d} ${EN[m - 1].slice(0, 3)}`);
