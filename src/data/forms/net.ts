/**
 * The numbers the "one net" study is drawn from (tools/net/make.py, out of the study's public tables):
 * the median catch of each year and reach, how many fish were in it, and which net was used. A fish's
 * weight here is the median weight of a catch over the median number in it, which is a way of sizing
 * the drawing and not a measurement of any fish.
 */
import D from "./net.json";

export type Net = 540 | 375 | 400;
export type Reach = "middle" | "lower";
export interface Year {
  y: number;
  /** grams per 10 m² of net, with its 95% interval */
  g: number;
  lo: number;
  hi: number;
  /** fish per 10 m² */
  fish: number;
  /** samples, the net most of them used, and how many did */
  n: number;
  net: Net;
  of: number;
}
export const YEARS = D.years as Record<Reach | "all", Year[]>;
export const { weight, count, middle540, lower375, both400 } = D;
/** what 100 m² of net held, before and after: fish (the medians, not whole numbers), grams */
export const HUNDRED = [
  { fish: (count.a * 10).toFixed(1), g: Math.round(weight.a * 10) },
  { fish: (count.b * 10).toFixed(1), g: Math.round(weight.b * 10) },
];
/** weight goes up with the cube of length: how much longer the fish are drawn */
export const LONGER = Math.cbrt(weight.v);
/** the size a fish is drawn at in a year's net, in units of length */
export const sizeOf = (y: Year) => Math.cbrt(y.g / y.fish);
/** the stretches of years that used one net */
export const runs = (r: Reach) =>
  YEARS[r].reduce<{ net: Net; from: number; to: number }[]>((a, y, i) => {
    const last = a[a.length - 1];
    if (last?.net === y.net) last.to = i;
    else a.push({ net: y.net, from: i, to: i });
    return a;
  }, []);
/** every mesh of the opening net stands for a square metre */
export const WHOLE = 540;
export const SHOAL = Math.round((WHOLE / 10) * count.a);

/** catch by stretch of water, 2021 to 2025, in kilograms an hour from 1,000 m² of monitoring net; a figure
 *  that is not printed in the bulletin was read off its chart */
export const WATERS = D.waters as { zh: string; en: string; lake: boolean; kg: number[]; printed: boolean[] }[];
/** eggs and fry of the four major carps passing Jianli, in hundred millions: before 2021 only fry were counted */
export const FRY = D.fry as { y: number; n: number; eggs: boolean; printed: boolean }[];
/** the three years the scene shows, one grain for ten million */
export const DRIFT = [2020, 2021, 2025].map((y) => FRY.find((f) => f.y === y)!).map((f) => ({ ...f, grains: Math.round(f.n * 10) }));
export const PORPOISE = D.porpoise as { y: number; n: number; lo?: number; hi?: number }[];
export const STURGEON = D.sturgeon as { y: number[]; n: number }[];
/** former fishers by age when they gave up their boats: people, and the shares in work throughout 2021–2025
 *  and with an income below the local rural level in at least three of the five years */
export const FISHERS = D.fishers as { age: string; n: number; work: number; poor: number }[];
