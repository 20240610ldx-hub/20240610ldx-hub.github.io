/**
 * What the plates of the urban-agriculture report draw (components/heat/). Every value is the
 * study's: the distributions and the type-by-climate estimates from the explore data
 * (data/explore/upa.json), the differences and the layout effects from the analysis's tables 2–4,
 * the scenarios from its table 6. The words of the four implications are the analysis's.
 */
import raw from "../explore/upa.json";
import { T2, T3, T4 } from "../analysis/upa";
import type { L } from "../research";

type Est = [number, number, number];
/** "−0.56 [−0.64, −0.47]" as numbers */
const est = (s: string) => (s.replace(/−/g, "-").match(/[-+]?\d+(\.\d+)?/g) as string[]).map(Number) as Est;
type Raw = {
  ref: { n: number; lci: number; hist: number[] };
  edges: number[];
  types: Record<string, { n: number; lci: number; hist: number[] }>;
  cells: Record<string, { n: number; cities: number; coef: number | null }>;
};
const U = raw as unknown as Raw;

export interface TypeRow {
  code: string;
  name: L;
  /** for narrow places */
  short: L;
  n: number;
  /** median cooling of neighbouring built-up land, K */
  lci: number;
  hist: number[];
  /** against farmland: all surfaces, built-up land, and the patch's own surface */
  all: Est;
  built: Est;
  patch: Est;
  note?: L;
}
const NAMES: [string, L, L, L?][] = [
  ["PICK", { zh: "采摘园", en: "Pick-your-own" }, { zh: "采摘", en: "Pick" }],
  ["LEIS", { zh: "休闲农庄", en: "Leisure farms" }, { zh: "休闲", en: "Leisure" }],
  ["EDU", { zh: "科教基地", en: "Teaching farms" }, { zh: "科教", en: "Teach" }],
  ["HORT", { zh: "设施园艺与苗圃", en: "Horticulture" }, { zh: "园艺", en: "Hort." }],
  ["LIVE", { zh: "畜禽养殖", en: "Livestock farms" }, { zh: "畜禽", en: "Stock" }],
  ["PROD", { zh: "其他生产基地", en: "Other production" }, { zh: "其他", en: "Other" }, { zh: "仅作描述", en: "descriptive" }],
  ["ALLOT", { zh: "市民农园", en: "Allotments" }, { zh: "市民", en: "Allot." }, { zh: "样本少，仅作探索", en: "small sample, exploratory" }],
];
export const TYPES: TypeRow[] = NAMES.map(([code, name, short, note], i) => ({
  code, name, short, note,
  n: U.types[code].n,
  lci: U.types[code].lci,
  hist: U.types[code].hist,
  all: est(T2[i][1]),
  built: est(T2[i][2]),
  patch: est(T2[i][3]),
}));
export const FARMLAND = U.ref;
export const EDGES = U.edges;

export const CLIMATES: { code: string; name: L; cities: number; pooled: Est; cells: { code: string; v: number; n: number; cities: number }[] }[] = (
  [
    ["B", { zh: "干旱半干旱", en: "Arid and semi-arid" }, 5],
    ["Cfa", { zh: "湿润亚热带", en: "Humid subtropical" }, 1],
    ["Dwa", { zh: "冬干炎夏", en: "Dry winter, hot summer" }, 3],
    ["Dwb/c", { zh: "冬干凉夏", en: "Dry winter, cool summer" }, 4],
    ["Cw", { zh: "冬干温和", en: "Dry-winter temperate" }, 2],
  ] as [string, L, number][]
).map(([code, name, row]) => ({
  code, name,
  cities: Number(T3[row][0]),
  pooled: est(T3[row][2]),
  cells: NAMES.slice(0, 6).map(([t]) => {
    const c = U.cells[`${t}|${code}`];
    return { code: t, v: c.coef as number, n: c.n, cities: c.cities };
  }),
}));

export const FACTORS: { name: L; v: Est }[] = (
  [
    [{ zh: "植被茂盛（NDVI）", en: "Greener (NDVI)" }, 0],
    [{ zh: "周边建成区更密", en: "Denser built-up land around it" }, 1],
    [{ zh: "面积更大", en: "Larger" }, 2],
    [{ zh: "水面更多", en: "More water" }, 3],
    [{ zh: "形状更破碎", en: "More ragged in shape" }, 6],
    [{ zh: "温室更多", en: "More greenhouse cover" }, 5],
    [{ zh: "离城市核心更远", en: "Farther from the city core" }, 4],
  ] as [L, number][]
).map(([name, i]) => ({ name, v: est(T4[i][0]) }));

export const SITING: { name: L; note: L; v: Est; tone: "now" | "cool" | "ghost" | "hot" }[] = [
  { name: { zh: "眼下的布局", en: "As it is now" }, note: { zh: "观测值，记作 1", en: "observed, set to 1" }, v: [1, 1, 1], tone: "now" },
  { name: { zh: "挪到热点旁", en: "Moved beside hot spots" }, note: { zh: "全部农园合计；被挪动的那些是 1.41", en: "all farms together; 1.41 for those that moved" }, v: [1.26, 1.14, 1.42], tone: "cool" },
  { name: { zh: "拿农田换：账面", en: "Traded for farmland: gross" }, note: { zh: "只看新农园送出的凉", en: "only what the new farms give" }, v: [3.31, 2.88, 3.84], tone: "ghost" },
  { name: { zh: "拿农田换：净值", en: "Traded for farmland: net" }, note: { zh: "扣掉农田原有的降温", en: "less the cooling the farmland gave" }, v: [0.74, 0.59, 0.87], tone: "hot" },
];

export const RULES: { head: L; body: L }[] = [
  {
    head: { zh: "把城边的普通农田当作降温资产", en: "Treat ordinary farmland at the edge as a cooling asset" },
    body: { zh: "陆地型城郊农业的周边降温普遍弱于农田，把农田改成农园，总的降温反而减少。不宜用设施化的农园大面积替代城郊农田。", en: "Land-based urban agriculture cools less than farmland, and converting farmland leaves less cooling overall. Greenhouse-heavy farms should not replace it at scale." },
  },
  {
    head: { zh: "按类型区分角色，管住温室", en: "Give the types different roles, and limit greenhouses" },
    body: { zh: "设施园艺、科教基地和采摘园差距最大，斑块自己也更热。要么控制温室覆盖，要么配上植被。", en: "Horticulture, teaching farms and pick-your-own trail most and run warmer themselves. Limit their greenhouse cover, or pair it with vegetation." },
  },
  {
    head: { zh: "新农园贴着街区、靠近热点、种满", en: "Put new farms beside city blocks, near hot spots, fully planted" },
    body: { zh: "植被是否茂盛、是否紧邻建成区，是最主要的两个布局因素。同样一块地，位置和种法比名目更要紧。", en: "Vegetation and closeness to built-up land are the two strongest layout factors. Where a farm is and how it is planted matter more than what it is called." },
  },
  {
    head: { zh: "因气候而异", en: "Adapt to climate" },
    body: { zh: "在湿润亚热带和冬干炎夏的城市，把农田改成农园，降温的代价较大，在冬干温和的城市较小。干旱区的结论还不稳，但那里灌溉农田的凉值得保住。", en: "Replacing farmland costs more cooling in humid subtropical and hot-summer cities, less in dry-winter temperate ones. The arid results are not yet robust, but the cooling of irrigated fields there is worth keeping." },
  },
];
