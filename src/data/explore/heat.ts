/**
 * What the cooling study's explore page shows (views/HeatExplore.astro, scripts/heat-explore/): the
 * 525 estimates, one to a city and a kind of farm, and what is known of every way of grouping them.
 * All of it comes from upa.json (tools/research_explore.py), which holds aggregates only: no patch,
 * no coordinate, and no city's name.
 *
 * A difference is a difference in cooling intensity: below zero, the kind of farm cools the built-up
 * land around it less than its reference does (ordinary farmland; for aquaculture, small water bodies).
 */
import raw from "./upa.json";
import type { Lang } from "../../i18n/ui";
import type { L } from "../research";
import { signed } from "../../lib/heat-scale";

type Type = { n: number; cities: number; built: number[]; lci: number; hist: number[]; byTier: Record<string, number>; verdict: number[] };
type Cell = { n: number; cities: number; coef: number | null; lci: number | null; dots: [number, number, number, number, string][] };
const U = raw as unknown as {
  total: number;
  cities: number;
  ref: { n: number; lci: number; hist: number[] };
  edges: number[];
  types: Record<string, Type>;
  cells: Record<string, Cell>;
  clims: Record<string, { n: number; cities: number }>;
  tiers: Record<string, { n: number; cities: number }>;
};

interface Item {
  /** in the address, as the page before this one wrote it */
  id: string;
  code: string;
  name: L;
  /** for narrow places */
  short?: L;
}
export const TYPES: (Item & { flag?: L })[] = [
  { id: "pick", code: "PICK", name: { zh: "采摘园", en: "Pick-your-own" } },
  { id: "leis", code: "LEIS", name: { zh: "休闲农庄", en: "Leisure farms" } },
  { id: "prod", code: "PROD", name: { zh: "其他生产基地", en: "Other production" }, flag: { zh: "分类精度未达预设标准：只描述，不解读", en: "Missed the typing accuracy bar: described, not interpreted" } },
  { id: "live", code: "LIVE", name: { zh: "畜禽养殖", en: "Livestock farms" } },
  { id: "aqua", code: "AQUA", name: { zh: "水产养殖", en: "Aquaculture" } },
  { id: "hort", code: "HORT", name: { zh: "设施园艺与苗圃", en: "Horticulture and nurseries" }, short: { zh: "园艺苗圃", en: "Horticulture" } },
  { id: "edu", code: "EDU", name: { zh: "科教基地", en: "Teaching farms" } },
  { id: "allot", code: "ALLOT", name: { zh: "市民农园", en: "Allotments" } },
];
export const CLIMS: Item[] = [
  { id: "cfa", code: "Cfa", name: { zh: "湿润亚热带", en: "Humid subtropical" } },
  { id: "dwa", code: "Dwa", name: { zh: "冬干炎夏", en: "Dry winter, hot summer" } },
  { id: "cw", code: "Cw", name: { zh: "冬干温和", en: "Dry-winter temperate" } },
  { id: "b", code: "B", name: { zh: "干旱半干旱", en: "Arid and semi-arid" } },
  { id: "dwb-c", code: "Dwb/c", name: { zh: "冬干凉夏", en: "Dry winter, cool summer" } },
];
export const TIERS: Item[] = [
  { id: "super", code: "super", name: { zh: "超大城市", en: "Megacities" } },
  { id: "mega", code: "mega", name: { zh: "特大城市", en: "Super-large cities" } },
  { id: "large1", code: "large1", name: { zh: "Ⅰ型大城市", en: "Large cities, type I" } },
  { id: "large2", code: "large2", name: { zh: "Ⅱ型大城市", en: "Large cities, type II" } },
  { id: "medium", code: "medium", name: { zh: "中等城市", en: "Medium cities" } },
];
export const VERDICTS: (Item & { sub: L; word: L })[] = [
  { id: "less", code: "less", name: { zh: "降温弱于对照", en: "Cools less than its reference" }, sub: { zh: "置信区间在 0 以下", en: "interval below zero" }, word: { zh: "更弱", en: "weaker" } },
  { id: "unclear", code: "unclear", name: { zh: "看不出差别", en: "No clear difference" }, sub: { zh: "区间跨过 0", en: "interval spans zero" }, word: { zh: "看不出差别", en: "no clear difference" } },
  { id: "more", code: "more", name: { zh: "降温强于对照", en: "Cools more than its reference" }, sub: { zh: "区间在 0 以上", en: "interval above zero" }, word: { zh: "更强", en: "stronger" } },
];

/** one block of the field: a city's own estimate for one kind of farm */
export interface Est {
  /** the difference from the reference, K, and its 95% interval */
  d: number;
  lo: number;
  hi: number;
  /** patches behind it */
  n: number;
  type: number;
  clim: number;
  tier: number;
  verdict: number;
}
export const ESTIMATES: Est[] = TYPES.flatMap((t, type) =>
  CLIMS.flatMap((c, clim) =>
    U.cells[`${t.code}|${c.code}`].dots.map(([d, lo, hi, n, size]) => ({ d, lo, hi, n, type, clim, tier: TIERS.findIndex((x) => x.code === size), verdict: hi < 0 ? 0 : lo > 0 ? 2 : 1 })),
  ),
);
export const EDGES = U.edges;
export const FARMLAND = U.ref;
export const TOTAL = U.total;
export const typeOf = (i: number) => U.types[TYPES[i].code];
export const cellOf = (t: number, c: number) => U.cells[`${TYPES[t].code}|${CLIMS[c].code}`];
/** the reference's median cooling intensity: farmland, or for aquaculture small water bodies (the analysis, §04) */
const refLci = (t: number) => (TYPES[t].code === "AQUA" ? 5.12 : U.ref.lci);

/** how the blocks are sorted: into these, and each of them into those */
export type By = "type" | "clim" | "tier" | "verdict";
export const SORTS: { id: string; by: By; then: By; ask: L }[] = [
  { id: "q1", by: "type", then: "clim", ask: { zh: "这是哪一类城郊农业？", en: "What kind of farm is it?" } },
  { id: "q2", by: "clim", then: "type", ask: { zh: "它在哪一种气候里？", en: "Which climate is it in?" } },
  { id: "q3", by: "tier", then: "type", ask: { zh: "它在多大的城市里？", en: "How big is its city?" } },
  { id: "q4", by: "verdict", then: "type", ask: { zh: "城市逐个看，它比对照凉还是热？", en: "City by city, is it cooler than its reference?" } },
];
const LISTS: Record<By, Item[]> = { type: TYPES, clim: CLIMS, tier: TIERS, verdict: VERDICTS };

/** what is said of a group, or of one block */
export interface Reading {
  title: string;
  /** codes and counts, small */
  meta: string;
  big: string;
  bigNote: string;
  /** the pooled estimate or the block's own, for the scale beside it */
  est?: [number, number, number];
  facts: { k: string; v: string; note?: string }[];
  /** cities weaker, unclear, stronger */
  verdict?: [number, number, number];
  flag?: string;
}
export interface Group {
  id: string;
  /** which of its list */
  at: number;
  label: string;
  short: string;
  sub: string;
  /** what the share in the list is a share of: patches, or city-and-type pairs */
  n: number;
  share: string;
  /** a word for the tag on the field: the pooled difference where there is one */
  tag: string;
  blocks: number[];
  read: Reading;
  /** nothing is compared here: one city only */
  empty?: boolean;
  children: Group[];
}
export interface Question {
  id: string;
  ask: string;
  of: string;
  /** what `n` counts, after a number */
  unit: string;
  groups: Group[];
}

export function model(lang: Lang) {
  const zh = lang === "zh";
  const nf = (x: number) => x.toLocaleString(zh ? "zh-CN" : "en-US");
  const share = (n: number, all: number) => {
    const p = (n / all) * 100;
    return p >= 1 ? `${Math.round(p)}%` : p > 0 ? "<1%" : "0%";
  };
  const patches = (n: number) => (zh ? `${nf(n)} 块斑块` : `${nf(n)} patches`);
  const cities = (n: number) => (zh ? `${nf(n)} 城` : `${nf(n)} ${n === 1 ? "city" : "cities"}`);
  const refName = (t: number) => (TYPES[t].code === "AQUA" ? (zh ? "小水体" : "small water bodies") : zh ? "普通农田" : "farmland");
  const name = (by: By, i: number) => LISTS[by][i].name[lang];
  const range = (lo: number, hi: number, d = 2) => `[${signed(lo, d)}, ${signed(hi, d)}]`;
  const pick = (f: (e: Est) => boolean) => ESTIMATES.flatMap((e, i) => (f(e) ? [i] : [])).sort((a, b) => ESTIMATES[a].d - ESTIMATES[b].d);
  /** how a set of blocks falls on either side of its reference, by counting them */
  const split = (blocks: number[]) => [0, 1, 2].map((k) => blocks.filter((b) => ESTIMATES[b].verdict === k).length) as [number, number, number];
  const drawn = (blocks: number[]) => ({ k: F.drawn, v: nf(blocks.length), note: zh ? "一座城市、一类农园，各一个" : "one for each city and kind of farm" });
  const other = U.total - CLIMS.reduce((s, c) => s + U.clims[c.code].n, 0);
  const pairs = [0, 1, 2].map((k) => TYPES.reduce((s, t) => s + U.types[t.code].verdict[k], 0));
  const F = {
    share: zh ? "占比" : "Share",
    patches: zh ? "斑块" : "Patches",
    cities: zh ? "城市" : "Cities",
    lci: zh ? "降温强度中位数" : "Median cooling intensity",
    drawn: zh ? "图中方块" : "Blocks drawn",
  };
  const ofSample = zh ? "占分析样本的斑块" : "of the patches analysed";

  /** a kind of farm in a climate, whichever was asked first */
  const crossed = (t: number, c: number): Reading => {
    const x = cellOf(t, c), mine = pick((e) => e.type === t && e.clim === c);
    return {
      title: `${name("type", t)} · ${name("clim", c)}`,
      meta: `${TYPES[t].code} · ${CLIMS[c].code}`,
      big: x.coef != null ? `${signed(x.coef)}\u00a0K` : "—",
      bigNote: x.coef != null ? (zh ? `建成区降温，与${refName(t)}相比` : `built-up cooling against ${refName(t)}`) : zh ? "样本太少，不估计" : "too few to estimate",
      facts: [
        { k: F.patches, v: nf(x.n) },
        { k: F.cities, v: nf(x.cities) },
        ...(x.lci != null ? [{ k: F.lci, v: `${signed(x.lci)}\u00a0K` }] : []),
        { k: F.drawn, v: nf(x.dots.length), note: zh ? "每座城市自己的估计，不具名" : "each city’s own estimate, unnamed" },
      ],
      verdict: mine.length ? split(mine) : undefined,
      flag: TYPES[t].flag?.[lang],
    };
  };
  const typeRead = (t: number): Reading => {
    const v = typeOf(t), b = v.built;
    return {
      title: name("type", t),
      meta: TYPES[t].code,
      big: `${signed(b[0])}\u00a0K`,
      bigNote: zh ? `建成区降温，与${refName(t)}相比；95% 区间 ${range(b[1], b[2])}` : `built-up cooling against ${refName(t)}; 95% interval ${range(b[1], b[2])}`,
      est: [b[0], b[1], b[2]],
      facts: [
        { k: F.patches, v: nf(v.n), note: `${share(v.n, U.total)} ${zh ? "的样本" : "of the sample"}` },
        { k: F.cities, v: nf(v.cities) },
        { k: F.lci, v: `${signed(v.lci)}\u00a0K`, note: zh ? `${refName(t)} ${signed(refLci(t))}\u00a0K` : `${refName(t)}: ${signed(refLci(t))}\u00a0K` },
      ],
      verdict: v.verdict as [number, number, number],
      flag: TYPES[t].flag?.[lang],
    };
  };
  const climRead = (c: number): Reading => {
    const x = U.clims[CLIMS[c].code], mine = pick((e) => e.clim === c);
    return { title: name("clim", c), meta: CLIMS[c].code, big: `${((x.n / U.total) * 100).toFixed(1)}%`, bigNote: ofSample, facts: [{ k: F.patches, v: nf(x.n) }, { k: F.cities, v: nf(x.cities) }, drawn(mine)], verdict: split(mine) };
  };
  const tierRead = (s: number): Reading => {
    const x = U.tiers[TIERS[s].code], mine = pick((e) => e.tier === s);
    return { title: name("tier", s), meta: "", big: `${((x.n / U.total) * 100).toFixed(1)}%`, bigNote: ofSample, facts: [{ k: F.patches, v: nf(x.n) }, { k: F.cities, v: nf(x.cities) }, drawn(mine)], verdict: split(mine) };
  };

  const kids = (by: By, at: number, of: (t: number) => number): Group[] =>
    TYPES.flatMap((t, k) => {
      const n = of(k), blocks = pick((e) => e[by] === at && e.type === k);
      if (!n) return [];
      const all = TYPES.reduce((s, _, j) => s + of(j), 0);
      const read: Reading =
        by === "clim"
          ? crossed(k, at)
          : {
              title: `${t.name[lang]} · ${name(by, at)}`,
              meta: t.code,
              big: nf(n),
              bigNote: by === "tier" ? (zh ? "块斑块" : "patches") : zh ? "个城市 × 类型组合" : `city-and-type pair${n === 1 ? "" : "s"}`,
              facts: [{ k: F.share, v: share(n, all), note: by === "tier" ? (zh ? `${name(by, at)}的斑块` : "of this size’s patches") : zh ? "本组的组合" : "of this group’s pairs" }, { k: F.drawn, v: nf(blocks.length) }],
              verdict: by === "tier" && blocks.length ? split(blocks) : undefined,
              flag: t.flag?.[lang],
            };
      return [{ id: t.id, at: k, label: t.name[lang], short: (t.short ?? t.name)[lang], sub: t.code, n, share: share(n, all), tag: by === "clim" ? (cellOf(k, at).coef != null ? `${signed(cellOf(k, at).coef!)}\u00a0K` : zh ? "样本太少" : "too few") : by === "tier" ? patches(n) : zh ? `${n} 组` : `${n} pair${n === 1 ? "" : "s"}`, blocks, read, children: [] }];
    });

  const groups: Record<By, Group[]> = {
    type: TYPES.map((t, k) => ({
      id: t.id, at: k, label: t.name[lang], short: (t.short ?? t.name)[lang], sub: t.code, n: typeOf(k).n, share: share(typeOf(k).n, U.total),
      tag: `${signed(typeOf(k).built[0])}\u00a0K`,
      blocks: pick((e) => e.type === k),
      read: typeRead(k),
      children: CLIMS.flatMap((c, j) => {
        const x = cellOf(k, j);
        return x.n ? [{ id: c.id, at: j, label: c.name[lang], short: c.name[lang], sub: c.code, n: x.n, share: share(x.n, typeOf(k).n), tag: x.coef != null ? `${signed(x.coef)}\u00a0K` : zh ? "样本太少" : "too few", blocks: pick((e) => e.type === k && e.clim === j), read: crossed(k, j), children: [] }] : [];
      }),
    })),
    clim: [
      ...CLIMS.map((c, k) => {
        const x = U.clims[c.code];
        return { id: c.id, at: k, label: c.name[lang], short: c.name[lang], sub: `${c.code} · ${cities(x.cities)}`, n: x.n, share: share(x.n, U.total), tag: cities(x.cities), blocks: pick((e) => e.clim === k), read: climRead(k), children: kids("clim", k, (t) => cellOf(t, k).n) };
      }),
      {
        id: "am", at: CLIMS.length, label: zh ? "热带季风" : "Tropical monsoon", short: zh ? "热带季风" : "Tropical monsoon", sub: zh ? "Am · 1 城，不单独比较" : "Am · 1 city, not compared", n: other, share: share(other, U.total),
        tag: zh ? "1 城，不单独比较" : "1 city, not compared", blocks: [], empty: true, children: [],
        read: { title: zh ? "热带季风" : "Tropical monsoon", meta: "Am", big: share(other, U.total), bigNote: ofSample, facts: [{ k: F.patches, v: nf(other) }, { k: F.cities, v: "1", note: zh ? "不单独比较" : "not compared" }] },
      },
    ],
    tier: TIERS.map((s, k) => {
      const x = U.tiers[s.code];
      return { id: s.id, at: k, label: s.name[lang], short: s.name[lang], sub: cities(x.cities), n: x.n, share: share(x.n, U.total), tag: cities(x.cities), blocks: pick((e) => e.tier === k), read: tierRead(k), children: kids("tier", k, (t) => typeOf(t).byTier[s.code]) };
    }),
    verdict: VERDICTS.map((v, k) => ({
      id: v.id, at: k, label: v.name[lang], short: v.name[lang], sub: v.sub[lang], n: pairs[k], share: share(pairs[k], pairs[0] + pairs[1] + pairs[2]),
      tag: v.sub[lang],
      blocks: pick((e) => e.verdict === k),
      read: { title: v.name[lang], meta: v.sub[lang], big: share(pairs[k], pairs[0] + pairs[1] + pairs[2]), bigNote: zh ? "占城市 × 类型的组合" : "of city-and-type pairs", facts: [{ k: zh ? "组合" : "Pairs", v: nf(pairs[k]) }] },
      children: kids("verdict", k, (t) => typeOf(t).verdict[k]),
    })),
  };
  const questions: Question[] = SORTS.map((s) => ({
    id: s.id,
    ask: s.ask[lang],
    of: s.by === "verdict" ? (zh ? "城市 × 类型的组合" : "of city-and-type pairs") : zh ? "分析样本中的斑块" : "of the patches analysed",
    unit: s.by === "verdict" ? (zh ? "个城市 × 类型组合" : "city-and-type pairs") : zh ? "块斑块" : "patches",
    groups: groups[s.by],
  }));

  /** one block; `among` is the group it is being looked at in */
  const block = (i: number, among: Group): Reading => {
    const e = ESTIMATES[i], at = among.blocks.indexOf(i) + 1;
    return {
      title: `${name("type", e.type)} · ${name("clim", e.clim)}`,
      meta: zh ? `一座${name("tier", e.tier)}（不具名）` : `One unnamed city: ${name("tier", e.tier).replace("Large cities", "large city").replace("Megacities", "megacity").replace("Super-large cities", "super-large city").replace("Medium cities", "medium city")}`,
      big: `${signed(e.d)}\u00a0K`,
      bigNote: zh ? `建成区降温，与${refName(e.type)}相比；95% 区间 ${range(e.lo, e.hi)}` : `built-up cooling against ${refName(e.type)}; 95% interval ${range(e.lo, e.hi)}`,
      est: [e.d, e.lo, e.hi],
      facts: [
        { k: F.patches, v: nf(e.n) },
        { k: zh ? "结论" : "Verdict", v: VERDICTS[e.verdict].name[lang], note: VERDICTS[e.verdict].sub[lang] },
        { k: zh ? "在本组中" : "In its group", v: `${at} / ${among.blocks.length}`, note: zh ? "从降温最弱的数起" : "counted from the weakest cooling" },
      ],
      flag: TYPES[e.type].flag?.[lang],
    };
  };

  return {
    h1: zh ? `我们按四个问题，把 ${nf(U.total)} 块斑块分开来看。看看它们在每个问题下怎样分布。` : `We sorted ${nf(U.total)} patches by four questions. See how they divide under each.`,
    note: zh ? "这里只有汇总结果：没有单块斑块、兴趣点或坐标，城市一律不具名。" : "Only aggregates are shown here: no single patch, point of interest or coordinate, and no city is named.",
    total: U.total,
    /** the sample as a whole */
    sample: [
      { k: F.patches, v: nf(U.total) },
      { k: F.cities, v: nf(U.cities) },
      { k: zh ? "城市 × 类型的组合" : "City-and-type pairs", v: nf(pairs[0] + pairs[1] + pairs[2]), note: zh ? "热带季风气候只有一座城市，它的 5 个不画方块" : "five, in the one tropical-monsoon city, have no block" },
    ],
    questions,
    block,
    patches,
    cities,
    refName,
    plan: {
      title: zh ? "八种类型 × 五个气候组：建成区降温与对照之差（K）" : "Eight types × five climate groups: built-up cooling against the reference (K)",
      note: zh ? "负值表示降温弱于对照。最右一列为全样本，带 95% 区间；空格表示该组合样本不足。" : "Negative means it cools less than its reference. The last column pools all cities, with its 95% interval; a blank means too few patches.",
      /** the same where the pooled values lie in a row under the others */
      noteBelow: zh ? "负值表示降温弱于对照。最下一行为全样本，带 95% 区间；空格表示该组合样本不足。" : "Negative means it cools less than its reference. The bottom row pools all cities, with its 95% interval; a blank means too few patches.",
      pooled: zh ? "全样本" : "Pooled",
    },
  };
}
export type Model = ReturnType<typeof model>;
