/**
 * The explore pages' models (views/ExploreView.astro), after the reference's "Explore": a few
 * numbered questions; for each, a map of stippled cells sized by share, each cell opening onto the
 * cells inside it; and under the map, cards for whatever is selected.
 *
 * Numbers come from tools/research_explore.py (upa.json, liaoning.json), which reads the studies'
 * own result tables. UPA is shown only as aggregates (types, climate groups, city sizes; one unnamed
 * dot per city); Liaoning by city and county (no townships).
 */
import type { Lang } from "../../i18n/ui";
import type { L, Tone } from "../research";
import upaRaw from "./upa.json";
import lnRaw from "./liaoning.json";

/** a cell on the map; its children are what it opens onto */
export interface Node {
  id: string;
  label: string;
  /** a second, smaller line under the label */
  sub?: string;
  /** what the cell's size stands for */
  n: number;
  tone: Tone;
  children?: Node[];
}
export interface Question {
  id: string;
  label: string;
  /** sub-questions sit indented under the numbered one, as the reference's do */
  sub?: boolean;
  /** what the shares are shares of */
  of: string;
  /** what one unit of a cell's size is, after a number ("块斑块", "patches") */
  unit: string;
  nodes: Node[];
}
/** a card under the map; `in` lists the cells (question:node[:child]) it belongs to */
export interface Card {
  id: string;
  in: string[];
  title: string;
  meta: string;
  big: string;
  bigNote: string;
  lines: string[];
  /** a small chart drawn on the card */
  chart?: { kind: "spark"; values: number[]; band?: [number, number] } | { kind: "hist"; a: number[]; b: number[]; zero: number } | { kind: "dots"; dots: [number, number, number][] } | { kind: "bar"; parts: [number, Tone, string][] } | { kind: "stack"; parts: [number, Tone, string][] };
  tags: string[];
  flag?: string;
  search: string;
}
export interface CompareRow {
  label: string;
  meta: string;
  value: number;
  lo?: number;
  hi?: number;
  cells?: (number | null)[];
  tone: Tone;
}
export interface ExploreModel {
  h1: string;
  count: string;
  unit: string;
  note: string;
  questions: Question[];
  cards: Card[];
  compare: { title: string; note: string; kind: "matrix" | "ranked"; cols?: string[]; unit: string; rows: CompareRow[] };
}

const fmt = (lang: Lang) => (x: number) => x.toLocaleString(lang === "zh" ? "zh-CN" : "en-US");
const sgn = (x: number, d = 2) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toFixed(d)}`;
const pick = (l: L, lang: Lang) => l[lang];
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, "-").replace(/^-|-$/g, "");

/* ------------------------------------------------------------------ UPA */
type UpaTypeRaw = { n: number; cities: number; built: number[] | null; all: number[] | null; lci: number; hist: number[]; byClim: Record<string, number>; byTier: Record<string, number>; verdict: number[] };
type UpaCellRaw = { n: number; cities: number; coef: number | null; lci: number | null; dots: [number, number, number, number, string | null][] };
const U = upaRaw as unknown as {
  total: number;
  cities: number;
  ref: { n: number; lci: number; hist: number[] };
  edges: number[];
  types: Record<string, UpaTypeRaw>;
  cells: Record<string, UpaCellRaw>;
  clims: Record<string, { n: number; cities: number }>;
  tiers: Record<string, { n: number; cities: number }>;
};
const TYPES: { code: string; name: L; tone: Tone; flag?: L }[] = [
  { code: "PICK", name: { zh: "采摘园", en: "Pick-your-own" }, tone: "clay" },
  { code: "LEIS", name: { zh: "休闲农庄", en: "Leisure farms" }, tone: "olive" },
  { code: "PROD", name: { zh: "其他生产基地", en: "Other production" }, tone: "heather", flag: { zh: "分类精度未达预设标准：只描述，不解读", en: "Missed the typing accuracy bar: described, not interpreted" } },
  { code: "LIVE", name: { zh: "畜禽养殖", en: "Livestock farms" }, tone: "kraft" },
  { code: "AQUA", name: { zh: "水产养殖", en: "Aquaculture" }, tone: "sky" },
  { code: "HORT", name: { zh: "设施园艺与苗圃", en: "Horticulture and nurseries" }, tone: "fig" },
  { code: "EDU", name: { zh: "科教基地", en: "Teaching farms" }, tone: "sky" },
  { code: "ALLOT", name: { zh: "市民农园", en: "Allotments" }, tone: "olive" },
];
const CLIMS: { code: string; name: L; tone: Tone }[] = [
  { code: "Cfa", name: { zh: "湿润亚热带", en: "Humid subtropical" }, tone: "olive" },
  { code: "Dwa", name: { zh: "冬干炎夏", en: "Dry winter, hot summer" }, tone: "clay" },
  { code: "Cw", name: { zh: "冬干温和", en: "Dry-winter temperate" }, tone: "sky" },
  { code: "B", name: { zh: "干旱半干旱", en: "Arid and semi-arid" }, tone: "kraft" },
  { code: "Dwb/c", name: { zh: "冬干凉夏", en: "Dry winter, cool summer" }, tone: "heather" },
];
const TIERS: { code: string; name: L; tone: Tone }[] = [
  { code: "super", name: { zh: "超大城市", en: "Super-large cities" }, tone: "clay" },
  { code: "mega", name: { zh: "特大城市", en: "Megacities" }, tone: "fig" },
  { code: "large1", name: { zh: "Ⅰ型大城市", en: "Large cities, type I" }, tone: "olive" },
  { code: "large2", name: { zh: "Ⅱ型大城市", en: "Large cities, type II" }, tone: "sky" },
  { code: "medium", name: { zh: "中等城市", en: "Medium cities" }, tone: "kraft" },
];

function upaModel(lang: Lang): ExploreModel {
  const zh = lang === "zh";
  const f = fmt(lang);
  const tname = (c: string) => pick(TYPES.find((t) => t.code === c)!.name, lang);
  const ttone = (c: string) => TYPES.find((t) => t.code === c)!.tone;
  const cname = (c: string) => pick(CLIMS.find((t) => t.code === c)!.name, lang);
  const refName = (t: string) => (t === "AQUA" ? (zh ? "小水体" : "small water bodies") : zh ? "普通农田" : "farmland");
  const other = U.total - CLIMS.reduce((s, c) => s + U.clims[c.code].n, 0);
  const verdictN = [0, 1, 2].map((k) => TYPES.reduce((s, t) => s + U.types[t.code].verdict[k], 0));
  const VERDICT: { name: L; tone: Tone; sub: L }[] = [
    { name: { zh: "降温弱于对照", en: "Cools less than its reference" }, tone: "clay", sub: { zh: "置信区间在 0 以下", en: "interval below zero" } },
    { name: { zh: "看不出差别", en: "No clear difference" }, tone: "gray", sub: { zh: "区间跨过 0", en: "interval spans zero" } },
    { name: { zh: "降温强于对照", en: "Cools more than its reference" }, tone: "olive", sub: { zh: "区间在 0 以上", en: "interval above zero" } },
  ];

  const questions: Question[] = [
    {
      id: "q1",
      label: zh ? "这是哪一类城郊农业？" : "What kind of farm is it?",
      of: zh ? "分析样本中的斑块" : "of the patches analysed",
      unit: zh ? "块斑块" : "patches",
      nodes: TYPES.map((t) => ({
        id: slugify(t.code),
        label: pick(t.name, lang),
        sub: t.code,
        n: U.types[t.code].n,
        tone: t.tone,
        children: CLIMS.map((c) => ({ id: slugify(c.code), label: pick(c.name, lang), sub: c.code, n: U.cells[`${t.code}|${c.code}`].n, tone: c.tone })).filter((x) => x.n > 0),
      })),
    },
    {
      id: "q2",
      label: zh ? "它在哪一种气候里？" : "Which climate is it in?",
      of: zh ? "分析样本中的斑块" : "of the patches analysed",
      unit: zh ? "块斑块" : "patches",
      nodes: [
        ...CLIMS.map((c) => ({
          id: slugify(c.code),
          label: pick(c.name, lang),
          sub: `${c.code} · ${f(U.clims[c.code].cities)} ${zh ? "城" : "cities"}`,
          n: U.clims[c.code].n,
          tone: c.tone,
          children: TYPES.map((t) => ({ id: slugify(t.code), label: pick(t.name, lang), sub: t.code, n: U.cells[`${t.code}|${c.code}`].n, tone: t.tone })).filter((x) => x.n > 0),
        })),
        { id: "am", label: zh ? "热带季风" : "Tropical monsoon", sub: zh ? "Am · 1 城，不单独比较" : "Am · 1 city, not compared", n: other, tone: "gray" as Tone },
      ],
    },
    {
      id: "q3",
      label: zh ? "它在多大的城市里？" : "How big is its city?",
      of: zh ? "分析样本中的斑块" : "of the patches analysed",
      unit: zh ? "块斑块" : "patches",
      nodes: TIERS.map((t) => ({
        id: t.code,
        label: pick(t.name, lang),
        sub: `${f(U.tiers[t.code].cities)} ${zh ? "城" : "cities"}`,
        n: U.tiers[t.code].n,
        tone: t.tone,
        children: TYPES.map((ty) => ({ id: slugify(ty.code), label: pick(ty.name, lang), sub: ty.code, n: U.types[ty.code].byTier[t.code], tone: ty.tone })).filter((x) => x.n > 0),
      })),
    },
    {
      id: "q4",
      label: zh ? "城市逐个看，它比对照凉还是热？" : "City by city, is it cooler than its reference?",
      of: zh ? "城市 × 类型的组合" : "of city-and-type pairs",
      unit: zh ? "个城市 × 类型组合" : "city-and-type pairs",
      nodes: VERDICT.map((v, k) => ({
        id: ["less", "unclear", "more"][k],
        label: pick(v.name, lang),
        sub: pick(v.sub, lang),
        n: verdictN[k],
        tone: v.tone,
        children: TYPES.map((t) => ({ id: slugify(t.code), label: pick(t.name, lang), sub: t.code, n: U.types[t.code].verdict[k], tone: t.tone })).filter((x) => x.n > 0),
      })),
    },
  ];

  // cards: one per type, one per climate, one per city size, and one per type in each climate
  const cards: Card[] = [];
  for (const t of TYPES) {
    const v = U.types[t.code];
    const b = v.built!;
    const id = slugify(t.code);
    const tierIn = TIERS.filter((x) => v.byTier[x.code] > 0).flatMap((x) => [`q3:${x.code}`, `q3:${x.code}:${id}`]);
    const verdictIn = [0, 1, 2].filter((k) => v.verdict[k] > 0).flatMap((k) => [`q4:${["less", "unclear", "more"][k]}`, `q4:${["less", "unclear", "more"][k]}:${id}`]);
    cards.push({
      id: `t-${id}`,
      in: ["q1", "q4", `q1:${id}`, ...verdictIn, ...tierIn],
      title: tname(t.code),
      meta: `${t.code} · ${f(v.n)} ${zh ? "块斑块" : "patches"} · ${f(v.cities)} ${zh ? "城" : "cities"}`,
      big: `${sgn(b[0])} K`,
      bigNote: zh ? `建成区降温，与${refName(t.code)}相比；95% 区间 [${sgn(b[1])}, ${sgn(b[2])}]` : `built-up cooling against ${refName(t.code)}; 95% interval [${sgn(b[1])}, ${sgn(b[2])}]`,
      lines: [
        zh ? `逐城看：${v.verdict[0]} 城更弱，${v.verdict[1]} 城看不出差别，${v.verdict[2]} 城更强` : `City by city: weaker in ${v.verdict[0]}, no clear difference in ${v.verdict[1]}, stronger in ${v.verdict[2]}`,
        zh ? `降温强度中位数 ${sgn(v.lci)} K（${refName(t.code)} ${sgn(U.ref.lci)} K）` : `Median cooling intensity ${sgn(v.lci)} K (${refName(t.code)}: ${sgn(U.ref.lci)} K)`,
      ],
      chart: { kind: "hist", a: v.hist, b: U.ref.hist, zero: (0 - U.edges[0]) / (U.edges[U.edges.length - 1] - U.edges[0]) },
      tags: [zh ? "类型" : "Type"],
      flag: t.flag ? pick(t.flag, lang) : undefined,
      search: `${tname(t.code)} ${t.code}`,
    });
  }
  for (const c of CLIMS) {
    const cc = U.clims[c.code];
    cards.push({
      id: `c-${slugify(c.code)}`,
      in: ["q2", `q2:${slugify(c.code)}`],
      title: cname(c.code),
      meta: `${c.code} · ${f(cc.n)} ${zh ? "块斑块" : "patches"} · ${f(cc.cities)} ${zh ? "城" : "cities"}`,
      big: `${((cc.n / U.total) * 100).toFixed(1)}%`,
      bigNote: zh ? "占分析样本的斑块" : "of the patches analysed",
      lines: [zh ? "各类型与农田的建成区降温差值（K）：" : "Built-up cooling against farmland by type (K):"],
      chart: { kind: "bar", parts: TYPES.filter((t) => U.cells[`${t.code}|${c.code}`].coef != null).map((t) => [U.cells[`${t.code}|${c.code}`].coef as number, t.tone, t.code]) },
      tags: [zh ? "气候" : "Climate"],
      search: `${cname(c.code)} ${c.code}`,
    });
  }
  for (const t of TIERS) {
    const tt = U.tiers[t.code];
    cards.push({
      id: `s-${t.code}`,
      in: ["q3"],
      title: pick(t.name, lang),
      meta: `${f(tt.n)} ${zh ? "块斑块" : "patches"} · ${f(tt.cities)} ${zh ? "城" : "cities"}`,
      big: `${((tt.n / U.total) * 100).toFixed(1)}%`,
      bigNote: zh ? "占分析样本的斑块，按类型分：" : "of the patches analysed, by type:",
      lines: [],
      chart: { kind: "stack", parts: TYPES.map((ty) => [U.types[ty.code].byTier[t.code] / tt.n, ty.tone, ty.code]) },
      tags: [zh ? "城市规模" : "City size"],
      search: pick(t.name, lang),
    });
  }
  for (const t of TYPES) {
    for (const c of CLIMS) {
      const cell = U.cells[`${t.code}|${c.code}`];
      if (!cell.n) continue;
      const dots = cell.dots.map((d) => [d[0], d[1], d[2]] as [number, number, number]);
      cards.push({
        id: `x-${slugify(t.code)}-${slugify(c.code)}`,
        in: [`q1:${slugify(t.code)}:${slugify(c.code)}`, `q2:${slugify(c.code)}:${slugify(t.code)}`, `q1:${slugify(t.code)}`, `q2:${slugify(c.code)}`],
        title: `${tname(t.code)} · ${cname(c.code)}`,
        meta: `${t.code} · ${c.code} · ${f(cell.n)} ${zh ? "块斑块" : "patches"} · ${f(cell.cities)} ${zh ? "城" : "cities"}`,
        big: cell.coef != null ? `${sgn(cell.coef)} K` : "—",
        bigNote: cell.coef != null ? (zh ? `建成区降温，与${refName(t.code)}相比` : `built-up cooling against ${refName(t.code)}`) : zh ? "样本太少，不估计" : "too few to estimate",
        lines: [zh ? `每个点是一座城市自己的估计（不具名），共 ${dots.length} 城；竖线为 0。` : `Each dot is one city's own estimate (unnamed), ${dots.length} cities; the rule marks zero.`],
        chart: dots.length ? { kind: "dots", dots } : undefined,
        tags: [zh ? "类型 × 气候" : "Type × climate"],
        flag: t.flag ? pick(t.flag, lang) : undefined,
        search: `${tname(t.code)} ${cname(c.code)} ${t.code} ${c.code}`,
      });
    }
  }
  return {
    h1: zh ? `我们按四个问题，把 ${f(U.total)} 块斑块分开来看。看看它们在每个问题下怎样分布。` : `We sorted ${f(U.total)} patches by four questions. See how they divide under each.`,
    count: f(U.total),
    unit: zh ? "块斑块" : "patches",
    note: zh ? "这里只有汇总结果：没有单块斑块、兴趣点或坐标，城市一律不具名。" : "Only aggregates are shown here: no single patch, point of interest or coordinate, and no city is named.",
    questions,
    cards,
    compare: {
      title: zh ? "八种类型 × 五个气候组：建成区降温与对照之差（K）" : "Eight types × five climate groups: built-up cooling against the reference (K)",
      note: zh ? "负值表示降温弱于对照。最右一列为全样本，带 95% 区间；空格表示该组合样本不足。" : "Negative means it cools less than its reference. The last column pools all cities, with its 95% interval; a blank means too few patches.",
      kind: "matrix",
      cols: [...CLIMS.map((c) => c.code), zh ? "全样本" : "Pooled"],
      unit: "K",
      rows: TYPES.map((t) => {
        const b = U.types[t.code].built!;
        return { label: tname(t.code), meta: t.code, value: b[0], lo: b[1], hi: b[2], cells: CLIMS.map((c) => U.cells[`${t.code}|${c.code}`].coef), tone: t.tone };
      }),
    },
  };
}

/* ------------------------------------------------------------------ Liaoning */
type Stage = { y2025: number; base: number[]; low: number; high: number; zero: number; p10: number; p90: number; change: number; decomp: [number, number] | null };
/** total resident population (three-scenario tables of 2026-11-03) */
type Total = { y2010: number; y2020: number; y2025: number; base: number[]; low: number; high: number; p10: number; p90: number; change: number };
const LN = lnRaw as unknown as {
  years: number[];
  province: { primary: Stage; junior: Stage; total: Total };
  cities: { name: string; primary: Stage; junior: Stage; total: Total }[];
  counties: { code: string; name: string; city: string; grade: string; primary: Stage; junior: Stage; total: Total }[];
};
/** Chinese place names in English: the city by its pinyin, the county kept with its code */
const CITY_EN: Record<string, string> = {
  沈阳市: "Shenyang", 大连市: "Dalian", 鞍山市: "Anshan", 抚顺市: "Fushun", 本溪市: "Benxi", 丹东市: "Dandong", 锦州市: "Jinzhou",
  营口市: "Yingkou", 阜新市: "Fuxin", 辽阳市: "Liaoyang", 盘锦市: "Panjin", 铁岭市: "Tieling", 朝阳市: "Chaoyang", 葫芦岛市: "Huludao",
};
const CITY_TONE: Tone[] = ["clay", "olive", "sky", "fig", "kraft", "heather"];

function lnModel(lang: Lang): ExploreModel {
  const zh = lang === "zh";
  const f = fmt(lang);
  const city = (n: string) => (zh ? n : CITY_EN[n] ?? n);
  const county = (c: { name: string; code: string }) => (zh ? c.name : `${c.name} (${c.code})`);
  const toneOf = (n: string) => CITY_TONE[LN.cities.findIndex((c) => c.name === n) % CITY_TONE.length];
  const pct = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${Math.abs(x).toFixed(1)}%`;
  const bins = <T,>(items: T[], val: (x: T) => number, cuts: { id: string; name: L; tone: Tone; test: (v: number) => boolean }[]) =>
    cuts.map((b) => ({ b, items: items.filter((x) => b.test(val(x))) })).filter((x) => x.items.length > 0);
  const countyNode = (c: (typeof LN.counties)[number]) => ({ id: c.code, label: county(c), sub: city(c.city), n: c.primary.y2025, tone: toneOf(c.city) });
  const countyNodeCount = (c: (typeof LN.counties)[number]) => ({ ...countyNode(c), n: 1 });

  const DEPTH = [
    { id: "over-40", name: { zh: "降四成以上", en: "Down more than 40%" }, tone: "clay" as Tone, test: (v: number) => v <= -40 },
    { id: "30-40", name: { zh: "降三到四成", en: "Down 30–40%" }, tone: "fig" as Tone, test: (v: number) => v > -40 && v <= -30 },
    { id: "20-30", name: { zh: "降两到三成", en: "Down 20–30%" }, tone: "kraft" as Tone, test: (v: number) => v > -30 && v <= -20 },
    { id: "under-20", name: { zh: "降不到两成", en: "Down less than 20%" }, tone: "olive" as Tone, test: (v: number) => v > -20 },
  ];
  const MIG = [
    { id: "pull-5", name: { zh: "迁入抬高 5 个百分点以上", en: "Inflow adds more than 5 points" }, tone: "olive" as Tone, test: (v: number) => v >= 5 },
    { id: "pull", name: { zh: "迁入抬高不到 5 个百分点", en: "Inflow adds up to 5 points" }, tone: "sky" as Tone, test: (v: number) => v >= 0 && v < 5 },
    { id: "push", name: { zh: "迁出压低不到 5 个百分点", en: "Outflow takes up to 5 points" }, tone: "kraft" as Tone, test: (v: number) => v < 0 && v > -5 },
    { id: "push-5", name: { zh: "迁出压低 5 个百分点以上", en: "Outflow takes more than 5 points" }, tone: "clay" as Tone, test: (v: number) => v <= -5 },
  ];
  const JR = [
    { id: "up", name: { zh: "初中仍在增加", en: "Lower secondary still rising" }, tone: "olive" as Tone, test: (v: number) => v > 0 },
    { id: "0-10", name: { zh: "初中降一成以内", en: "Lower secondary down up to 10%" }, tone: "sky" as Tone, test: (v: number) => v <= 0 && v > -10 },
    { id: "10-20", name: { zh: "初中降一到两成", en: "Lower secondary down 10–20%" }, tone: "kraft" as Tone, test: (v: number) => v <= -10 && v > -20 },
    { id: "over-20", name: { zh: "初中降两成以上", en: "Lower secondary down more than 20%" }, tone: "clay" as Tone, test: (v: number) => v <= -20 },
  ];
  const mig = (c: (typeof LN.counties)[number]) => c.primary.decomp?.[1] ?? 0;
  const depth = bins(LN.counties, (c) => c.primary.change, DEPTH);
  const migB = bins(LN.counties, mig, MIG);
  const jrB = bins(LN.counties, (c) => c.junior.change, JR);
  const asNodes = (bs: ReturnType<typeof depth.slice>) =>
    bs.map(({ b, items }) => ({ id: b.id, label: pick(b.name, lang), sub: `${items.length} ${zh ? "个县级单元" : "county units"}`, n: items.length, tone: b.tone, children: items.map(countyNodeCount) }));

  const questions: Question[] = [
    {
      id: "q0",
      label: zh ? "2030 年的常住人口在哪座城市？" : "Where will Liaoning's residents live in 2030?",
      of: zh ? "全省 2030 年常住人口（基准情景）" : "of the province's residents in 2030 (baseline)",
      unit: zh ? "名常住人口（2030 年，基准）" : "residents (2030, baseline)",
      nodes: LN.cities.map((c) => ({
        id: slugify(CITY_EN[c.name] ?? c.name),
        label: city(c.name),
        sub: pct(c.total.change),
        n: c.total.base[4],
        tone: toneOf(c.name),
        children: LN.counties.filter((k) => k.city === c.name).map((k) => ({ ...countyNode(k), n: k.total.base[4] })),
      })),
    },
    {
      id: "q1",
      label: zh ? "2025 年的小学适龄儿童在哪座城市？" : "Where are the primary-age children of 2025?",
      of: zh ? "全省 2025 年小学适龄人口" : "of the province's primary-age children in 2025",
      unit: zh ? "名小学适龄儿童（2025 年）" : "primary-age children (2025)",
      nodes: LN.cities.map((c) => ({
        id: slugify(CITY_EN[c.name] ?? c.name),
        label: city(c.name),
        sub: pct(c.primary.change),
        n: c.primary.y2025,
        tone: toneOf(c.name),
        children: LN.counties.filter((k) => k.city === c.name).map(countyNode),
      })),
    },
    {
      id: "q2",
      label: zh ? "到 2030 年，各县降得有多深？" : "How deep does each county fall by 2030?",
      sub: true,
      of: zh ? "县级单元" : "of county units",
      unit: zh ? "个县级单元" : "county units",
      nodes: asNodes(depth),
    },
    {
      id: "q3",
      label: zh ? "迁移在推，还是在拉？" : "Is migration pushing or pulling?",
      of: zh ? "县级单元" : "of county units",
      unit: zh ? "个县级单元" : "county units",
      nodes: asNodes(migB),
    },
    {
      id: "q4",
      label: zh ? "初中呢？" : "And lower secondary?",
      sub: true,
      of: zh ? "县级单元" : "of county units",
      unit: zh ? "个县级单元" : "county units",
      nodes: asNodes(jrB),
    },
  ];

  const years = [2025, ...LN.years];
  const cards: Card[] = [];
  for (const c of LN.cities) {
    const p = c.primary;
    cards.push({
      id: `city-${slugify(CITY_EN[c.name] ?? c.name)}`,
      in: ["q0", "q1"],
      title: city(c.name),
      meta: `${f(LN.counties.filter((k) => k.city === c.name).length)} ${zh ? "个县级单元" : "county units"}`,
      big: pct(p.change),
      bigNote: zh ? `小学适龄 ${f(p.y2025)} → ${f(p.base[4])}（2025→2030，基准情景）` : `primary age ${f(p.y2025)} → ${f(p.base[4])} (2025→2030, baseline)`,
      lines: [
        zh ? `队列更替 ${sgn(p.decomp![0], 1)} 个百分点，净迁移 ${sgn(p.decomp![1], 1)} 个百分点` : `Cohort replacement ${sgn(p.decomp![0], 1)} points, net migration ${sgn(p.decomp![1], 1)} points`,
        zh ? `情景区间 ${f(p.low)}—${f(p.high)}；初中 ${pct(c.junior.change)}` : `Scenario range ${f(p.low)}–${f(p.high)}; lower secondary ${pct(c.junior.change)}`,
        zh ? `常住人口 ${f(c.total.y2025)} → ${f(c.total.base[4])}（${pct(c.total.change)}）` : `Residents ${f(c.total.y2025)} → ${f(c.total.base[4])} (${pct(c.total.change)})`,
      ],
      chart: { kind: "spark", values: [p.y2025, ...p.base], band: [p.p10, p.p90] },
      tags: [zh ? "地级市" : "City"],
      search: `${c.name} ${CITY_EN[c.name] ?? ""}`,
    });
  }
  const findIn = (bs: typeof depth, qid: string, c: (typeof LN.counties)[number]) => {
    const hit = bs.find((x) => x.items.includes(c));
    return hit ? [`${qid}:${hit.b.id}`, `${qid}:${hit.b.id}:${c.code}`, qid] : [];
  };
  for (const c of LN.counties) {
    const p = c.primary;
    const cid = slugify(CITY_EN[c.city] ?? c.city);
    cards.push({
      id: `county-${c.code}`,
      in: [`q0:${cid}`, `q0:${cid}:${c.code}`, `q1:${cid}`, `q1:${cid}:${c.code}`, ...findIn(depth, "q2", c), ...findIn(migB, "q3", c), ...findIn(jrB, "q4", c)],
      title: county(c),
      meta: `${city(c.city)} · ${zh ? "证据等级" : "evidence grade"} ${c.grade}`,
      big: pct(p.change),
      bigNote: zh ? `小学适龄 ${f(p.y2025)} → ${f(p.base[4])}（基准）` : `primary age ${f(p.y2025)} → ${f(p.base[4])} (baseline)`,
      lines: [
        p.decomp ? (zh ? `队列更替 ${sgn(p.decomp[0], 1)}，净迁移 ${sgn(p.decomp[1], 1)} 个百分点` : `Cohort replacement ${sgn(p.decomp[0], 1)}, net migration ${sgn(p.decomp[1], 1)} points`) : "",
        zh ? `P10—P90：${f(p.p10)}—${f(p.p90)}；零迁移对照 ${f(p.zero)}` : `P10–P90: ${f(p.p10)}–${f(p.p90)}; zero migration ${f(p.zero)}`,
        zh ? `初中 ${f(c.junior.y2025)} → ${f(c.junior.base[4])}（${pct(c.junior.change)}）` : `Lower secondary ${f(c.junior.y2025)} → ${f(c.junior.base[4])} (${pct(c.junior.change)})`,
        zh ? `常住人口 ${f(c.total.y2025)} → ${f(c.total.base[4])}（${pct(c.total.change)}）` : `Residents ${f(c.total.y2025)} → ${f(c.total.base[4])} (${pct(c.total.change)})`,
      ].filter(Boolean),
      chart: { kind: "spark", values: [p.y2025, ...p.base], band: [p.p10, p.p90] },
      tags: [zh ? "县级单元" : "County unit", city(c.city)],
      search: `${c.name} ${c.code} ${c.city} ${CITY_EN[c.city] ?? ""}`,
    });
  }
  void years;
  const ranked = [...LN.counties].sort((a, b) => a.primary.change - b.primary.change);
  return {
    h1: zh ? `我们把全省 ${LN.counties.length} 个县级单元的推算按五个问题摆开。看看下降落在哪里，又从哪里来。` : `We laid out the projections for all ${LN.counties.length} county units under five questions. See where the decline falls, and where it comes from.`,
    count: String(LN.counties.length),
    unit: zh ? "个县级单元" : "county units",
    note: zh ? "数字是模型推算（规则估计），不是官方统计；学龄人口是常住适龄儿童，不是在校生数。" : "These are model projections (rule-based estimates), not official statistics; school-age means resident children of that age, not enrolment.",
    questions,
    cards,
    compare: {
      title: zh ? "100 个县级单元：2025—2030 年小学适龄人口变化（基准情景）" : "All 100 county units: change in primary-age population, 2025–2030 (baseline)",
      note: zh ? "条为基准情景的变化率，细线为 P10—P90 区间（不可跨县相加）。" : "Bars are the baseline change; the thin line spans P10–P90 (which cannot be summed across counties).",
      kind: "ranked",
      unit: "%",
      rows: ranked.map((c) => ({
        label: county(c),
        meta: city(c.city),
        value: c.primary.change,
        lo: (c.primary.p10 / c.primary.y2025 - 1) * 100,
        hi: (c.primary.p90 / c.primary.y2025 - 1) * 100,
        tone: toneOf(c.city),
      })),
    },
  };
}

export const EXPLORE: Record<string, (lang: Lang) => ExploreModel> = {
  "urban-agriculture-cooling": upaModel,
  "liaoning-school-age": lnModel,
};
