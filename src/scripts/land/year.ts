/**
 * The year the landscape goes through: the solar one, from 立春 to 立春, a quarter to each season; and the days in it
 * that are kept. Those of the Chinese calendar are worked out beforehand (tools/land/feasts.py).
 */
import DAYS from "../../data/land-feasts.json";
import { skyAt } from "../ascii/sky";

export type Feast = "newyear" | "spring" | "lantern" | "dragon" | "qixi" | "moon";
export const FEASTS: Feast[] = ["newyear", "spring", "lantern", "dragon", "qixi", "moon"];
/** how many days before and after its own a feast is kept */
const KEPT: Record<Feast, [number, number]> = { newyear: [1, 1], spring: [1, 6], lantern: [1, 1], dragon: [1, 1], qixi: [1, 0], moon: [1, 1] };
/** the hour each belongs to, 0 dawn … 3 night */
export const HOUR: Record<Feast, number> = { newyear: 3, spring: 3, lantern: 3, dragon: 1, qixi: 3, moon: 3 };
const DAY = 864e5, noon = (iso: string) => Date.parse(`${iso}T12:00:00+08:00`), today = (ms: number) => Math.floor((ms + 8 * 36e5) / DAY);

export interface Year {
  /** where in the year it is now, 0 … 1 */
  at: number;
  feasts: { name: Feast; at: number; year: number }[];
  /** the one that is being kept */
  now?: Feast;
}
export function yearOf(now: number): Year {
  const y = new Date(now + 8 * 36e5).getUTCFullYear(), at = skyAt(now).year, start = now - at * 365.2422 * DAY, table = DAYS as Record<string, Record<string, string>>;
  const feasts = FEASTS.flatMap((name) => {
    const all = [y - 1, y, y + 1].flatMap((n) => (name === "newyear" ? [[n, noon(`${n}-01-01`)]] : table[n] ? [[n, noon(table[n][name])]] : [])), far = (ms: number) => Math.abs(ms - now) + (ms >= start && ms < start + 365.2422 * DAY ? 0 : 1e12);
    const [best] = all.sort((a, b) => far(a[1]) - far(b[1]));
    return best ? [{ name, at: skyAt(best[1]).year, year: best[0], ms: all.map((a) => a[1]) }] : [];
  });
  const kept = feasts.find((f) => f.ms.some((ms) => today(now) >= today(ms) - KEPT[f.name][0] && today(now) <= today(ms) + KEPT[f.name][1]));
  return { at, feasts, now: kept?.name };
}
