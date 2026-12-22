/**
 * The names and numbers the urban-agriculture figures share. Estimates come from the analysis's own
 * tables (data/analysis/upa.ts); what the published pictures plotted beyond them is in
 * data/analysis/upa-figures.json, rounded to what is drawn, with no city named or linked.
 */
import type { Lang } from "../../i18n/ui";
import fig from "../../data/analysis/upa-figures.json";

export const F = fig;
export type Est = [number, number, number];
export const est = (s: string) => (s.replace(/−/g, "-").match(/[-+]?\d+(\.\d+)?/g) as string[]).map(Number) as Est;
type T = { code: string; zh: string; en: string; z1: string; e2: string };
/** in the order of the analysis's tables */
export const TYPES: T[] = [
  { code: "PICK", zh: "采摘园", en: "Pick-your-own", z1: "采", e2: "Pi" },
  { code: "LEIS", zh: "休闲农庄", en: "Leisure farms", z1: "休", e2: "Le" },
  { code: "EDU", zh: "科教基地", en: "Teaching farms", z1: "科", e2: "Te" },
  { code: "HORT", zh: "设施园艺", en: "Horticulture", z1: "园", e2: "Ho" },
  { code: "LIVE", zh: "畜禽养殖", en: "Livestock", z1: "畜", e2: "Li" },
  { code: "PROD", zh: "其他生产", en: "Other production", z1: "其", e2: "Ot" },
  { code: "ALLOT", zh: "市民农园", en: "Allotments", z1: "市", e2: "Al" },
  { code: "AQUA", zh: "水产养殖", en: "Aquaculture", z1: "塘", e2: "Po" },
];
export const CLIMS = [
  { code: "Cfa", zh: "湿润亚热带", en: "Humid subtropical", n: 38 },
  { code: "Cw", zh: "冬干温和", en: "Dry-winter temperate", n: 25 },
  { code: "Dwa", zh: "冬干炎夏", en: "Dry winter, hot summer", n: 24 },
  { code: "Dwb/c", zh: "冬干凉夏", en: "Dry winter, cool summer", n: 6 },
  { code: "B", zh: "干旱半干旱", en: "Arid and semi-arid", n: 9 },
] as const;
export type Clim = (typeof CLIMS)[number]["code"];
export const tn = (code: string, lang: Lang) => TYPES.find((t) => t.code === code)![lang];
