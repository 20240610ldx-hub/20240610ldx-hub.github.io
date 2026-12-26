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
export const isoOf = (k: number) => D.iso[k];
export const nameOf = (k: number, lang: Lang) => D[lang][k];
/** which third the country's rule-of-law score fell in at the start of decade `d`: 0 low, 1, 2 high; 3 no score */
export const third = (k: number, d: number) => Number(D.third[Math.min(d, DECADES - 1)][k]);
export const FELL = D.fell;
export const SIZE = D.size;

export const REGIONS = [
  { id: "ea", zh: "东亚", en: "East Asia" },
  { id: "sea", zh: "东南亚", en: "Southeast Asia" },
  { id: "sa", zh: "南亚", en: "South Asia" },
  { id: "eu", zh: "欧洲", en: "Europe" },
  { id: "mena", zh: "中东与北非", en: "Middle East & N. Africa" },
  { id: "ssa", zh: "撒哈拉以南非洲", en: "Sub-Saharan Africa" },
  { id: "lac", zh: "拉美与加勒比", en: "Latin America & Caribbean" },
  { id: "nao", zh: "北美与大洋洲", en: "North America & Oceania" },
] as const;

export type RegionId = (typeof REGIONS)[number]["id"];

const REGION_LISTS: Record<RegionId, readonly string[]> = {
  ea: ["CHN", "HKG", "TWN", "JPN", "KOR", "MNG"],
  sea: ["IDN", "KHM", "LAO", "MMR", "MYS", "PHL", "SGP", "THA", "VNM"],
  sa: ["AFG", "BGD", "IND", "LKA", "NPL", "PAK"],
  eu: ["ALB", "AUT", "BEL", "BGR", "CHE", "CYP", "DEU", "DNK", "ESP", "FIN", "FRA", "GBR", "GRC", "HUN", "IRL", "ISL", "ITA", "LUX", "MLT", "NLD", "NOR", "POL", "PRT", "ROU", "RUS", "SWE"],
  mena: ["BHR", "DZA", "EGY", "IRN", "IRQ", "ISR", "JOR", "KWT", "LBN", "LBY", "MAR", "OMN", "PSE", "QAT", "SAU", "SYR", "TUN", "TUR", "YEM"],
  ssa: ["AGO", "BDI", "BEN", "BFA", "BWA", "CAF", "CIV", "CMR", "COD", "COG", "COM", "CPV", "DJI", "ETH", "GAB", "GHA", "GIN", "GMB", "GNB", "GNQ", "KEN", "LBR", "LSO", "MDG", "MLI", "MOZ", "MRT", "MUS", "MWI", "NAM", "NER", "NGA", "RWA", "SDN", "SEN", "SLE", "STP", "SWZ", "SYC", "TCD", "TGO", "TZA", "UGA", "ZAF", "ZMB", "ZWE"],
  lac: ["ARG", "BOL", "BRA", "BRB", "CHL", "COL", "CRI", "CUB", "DMA", "DOM", "ECU", "GTM", "HND", "HTI", "JAM", "LCA", "MEX", "NIC", "PAN", "PER", "PRI", "PRY", "SLV", "TTO", "URY", "VEN"],
  nao: ["AUS", "CAN", "NZL", "USA"],
};

const ISO_REGION = new Map<string, RegionId>();
for (const [id, list] of Object.entries(REGION_LISTS) as [RegionId, readonly string[]][]) {
  for (const iso of list) ISO_REGION.set(iso, id);
}

/** world region for thread `k` */
export const regionOf = (k: number): RegionId => ISO_REGION.get(D.iso[k]) ?? "eu";

/** 1950 income third for thread `k`: 0 poorest third, 1 middle third, 2 richest third */
let incTierCache: Uint8Array | null = null;
export const incomeThird = (k: number): 0 | 1 | 2 => {
  if (!incTierCache) {
    incTierCache = new Uint8Array(N);
    const sorted = order((i) => logInc(i, FROM));
    const cut1 = Math.round(N / 3);
    const cut2 = Math.round((2 * N) / 3);
    sorted.forEach((idx, pos) => {
      incTierCache![idx] = pos < cut1 ? 0 : pos < cut2 ? 1 : 2;
    });
  }
  return incTierCache[k] as 0 | 1 | 2;
};

/** representative countries shown before expanding all 142 */
export const FEATURED_ISOS = ["CHN", "USA", "JPN", "KOR", "DEU", "IND", "BRA", "BWA"] as const;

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
