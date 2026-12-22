/**
 * The population study's explore page, as a model (views/PeopleExplore.astro).
 *
 * Every question asks about the same children (or residents) and only sorts them differently: into
 * the fourteen cities, or into groups of county units by how far each falls. So the page keeps one
 * list of the 100 county units with their series, and a question is just a list of groups of units;
 * the dots on screen (scripts/people) stand for a fixed number of people each and travel with their
 * county from one question to the next.
 *
 * Numbers: liaoning.json, made by tools/research_explore.py from the study's published county
 * tables. Counties add up to the cities and the province. Nothing below county level.
 */
import type { Lang } from "../../i18n/ui";
import raw from "./liaoning.json";

/** one age band: 2025, the baseline for 2026–2030, then 2030 under other assumptions */
export interface Stage {
  y2025: number;
  base: number[];
  low: number;
  high: number;
  zero: number;
  p10: number;
  p90: number;
  /** change 2025–2030, per cent, baseline */
  change: number;
  /** that change split into cohort replacement and net migration, percentage points */
  decomp: [number, number];
}
export interface Total {
  y2010: number;
  y2020: number;
  y2025: number;
  base: number[];
  low: number;
  high: number;
  p10: number;
  p90: number;
  change: number;
}
type RawCity = { name: string; primary: Stage; junior: Stage; total: Total };
type RawCounty = RawCity & { code: string; city: string; grade: string };
const LN = raw as unknown as { years: number[]; province: Omit<RawCity, "name">; cities: RawCity[]; counties: RawCounty[] };

export type Series = "primary" | "junior" | "total";
export interface Unit {
  /** in the address: the county's code, or the city's name in pinyin */
  id: string;
  name: string;
  /** for a county, the index of its city */
  city?: number;
  grade?: string;
  primary: Stage;
  junior: Stage;
  total: Total;
}
export interface Group {
  id: string;
  label: string;
  /** indices into `counties` */
  units: number[];
}
export interface Question {
  id: string;
  label: string;
  /** what is sorted, and by what: the hint beside the question */
  ask: string;
  /** sits indented under the numbered question before it */
  sub?: boolean;
  /** whose dots these are */
  series: Series;
  /** the year the question opens on */
  year: number;
  groups: Group[];
  /** the groups are cities */
  cities?: boolean;
}

const CITY_EN: Record<string, string> = {
  沈阳市: "Shenyang", 大连市: "Dalian", 鞍山市: "Anshan", 抚顺市: "Fushun", 本溪市: "Benxi", 丹东市: "Dandong", 锦州市: "Jinzhou",
  营口市: "Yingkou", 阜新市: "Fuxin", 辽阳市: "Liaoyang", 盘锦市: "Panjin", 铁岭市: "Tieling", 朝阳市: "Chaoyang", 葫芦岛市: "Huludao",
};

/** groups of counties by a number of their own; the first cut whose test passes takes the county */
type Cut = { id: string; zh: string; en: string; test: (v: number) => boolean };
const DEPTH: Cut[] = [
  { id: "over-40", zh: "降四成以上", en: "Down more than 40%", test: (v) => v <= -40 },
  { id: "30-40", zh: "降三到四成", en: "Down 30–40%", test: (v) => v <= -30 },
  { id: "20-30", zh: "降两到三成", en: "Down 20–30%", test: (v) => v <= -20 },
  { id: "under-20", zh: "降不到两成", en: "Down less than 20%", test: () => true },
];
const MIGRATION: Cut[] = [
  { id: "pull-5", zh: "迁入抬高 5 个百分点以上", en: "Inflow adds more than 5 points", test: (v) => v >= 5 },
  { id: "pull", zh: "迁入抬高不到 5 个百分点", en: "Inflow adds up to 5 points", test: (v) => v >= 0 },
  { id: "push", zh: "迁出压低不到 5 个百分点", en: "Outflow takes up to 5 points", test: (v) => v > -5 },
  { id: "push-5", zh: "迁出压低 5 个百分点以上", en: "Outflow takes more than 5 points", test: () => true },
];
const JUNIOR: Cut[] = [
  { id: "up", zh: "初中仍在增加", en: "Lower secondary still rising", test: (v) => v > 0 },
  { id: "0-10", zh: "初中降一成以内", en: "Lower secondary down up to 10%", test: (v) => v > -10 },
  { id: "10-20", zh: "初中降一到两成", en: "Lower secondary down 10–20%", test: (v) => v > -20 },
  { id: "over-20", zh: "初中降两成以上", en: "Lower secondary down more than 20%", test: () => true },
];

export function peopleModel(lang: Lang) {
  const zh = lang === "zh";
  const cityName = (n: string) => (zh ? n : CITY_EN[n] ?? n);
  const cityId = (n: string) => (CITY_EN[n] ?? n).toLowerCase();
  const cities: Unit[] = LN.cities.map((c) => ({ id: cityId(c.name), name: cityName(c.name), primary: c.primary, junior: c.junior, total: c.total }));
  const counties: Unit[] = LN.counties.map((c) => ({
    id: c.code,
    // Chinese county names are kept in English pages: several share a pinyin spelling
    name: c.name,
    city: LN.cities.findIndex((x) => x.name === c.city),
    grade: c.grade,
    primary: c.primary,
    junior: c.junior,
    total: c.total,
  }));
  const byCity = (): Group[] => cities.map((c, k) => ({ id: c.id, label: c.name, units: counties.flatMap((u, i) => (u.city === k ? [i] : [])) }));
  const byCut = (cuts: Cut[], val: (u: Unit) => number): Group[] => {
    const out = cuts.map((c) => ({ id: c.id, label: c[lang], units: [] as number[] }));
    counties.forEach((u, i) => out[cuts.findIndex((c) => c.test(val(u)))].units.push(i));
    return out.filter((g) => g.units.length > 0);
  };
  const questions: Question[] = [
    { id: "q1", series: "primary", year: 2025, cities: true, groups: byCity(), ask: zh ? "2025 年的小学适龄儿童，按所在城市分开。" : "The primary-age children of 2025, sorted by city.", label: zh ? "小学适龄儿童在哪座城市？" : "Where are the primary-age children?" },
    { id: "q2", series: "primary", year: 2030, sub: true, groups: byCut(DEPTH, (u) => u.primary.change), ask: zh ? "同一批点，按所在县区到 2030 年的降幅重新分组。" : "The same dots, regrouped by how far their county falls by 2030.", label: zh ? "到 2030 年，各县降得有多深？" : "How deep does each county fall by 2030?" },
    { id: "q3", series: "primary", year: 2030, groups: byCut(MIGRATION, (u) => u.primary.decomp[1]), ask: zh ? "同一批点，按净迁移给所在县区加上或减去多少个百分点来分组。" : "The same dots, grouped by the points net migration adds to or takes from their county.", label: zh ? "迁移在推，还是在拉？" : "Is migration pushing or pulling?" },
    { id: "q4", series: "junior", year: 2030, groups: byCut(JUNIOR, (u) => u.junior.change), ask: zh ? "换成初中适龄人口，按所在县区到 2030 年的增减分组。" : "Lower-secondary-age children instead, grouped by their county's change to 2030.", label: zh ? "初中呢？" : "And lower secondary?" },
    { id: "q0", series: "total", year: 2025, cities: true, groups: byCity(), ask: zh ? "2025 年的常住人口，按所在城市分开。" : "The residents of 2025, sorted by city.", label: zh ? "常住人口在哪座城市？" : "Where do Liaoning's residents live?" },
  ];
  return {
    years: [2025, ...LN.years],
    province: LN.province,
    cities,
    counties,
    questions,
    h1: zh
      ? `我们把全省 ${counties.length} 个县级单元的推算按五个问题摆开。看看下降落在哪里，又从哪里来。`
      : `Five questions put to ${counties.length} county units: where the decline falls, and where it comes from.`,
    note: zh
      ? "数字是模型推算（规则估计），不是官方统计；学龄人口是常住适龄儿童，不是在校生数。"
      : "These are model projections (rule-based estimates), not official statistics; school-age means resident children of that age, not enrolment.",
  };
}
export type PeopleModel = ReturnType<typeof peopleModel>;
