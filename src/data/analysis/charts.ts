/**
 * The analysis pages' interactive figures (components/AnChart.astro), after the reference's
 * figure cards: a bold title, a gray line under it saying what was asked or measured, a switch
 * where there is more than one measure, the chart, and a numbered caption under the card.
 *
 * Every value is the study's own: UPA from the analysis's tables T2 and T3 (the report's tables
 * 3 and 4), Liaoning from the projection files (tools/data/liaoning.json and the explore data).
 * A figure without an entry here stays the report's own image.
 */
import { localize, type Lang } from "../../i18n/ui";
import { studyPagePath, type L, type Tone } from "../research";
import { T2, T3 } from "./upa";
import lnTools from "../../../tools/data/liaoning.json";
import lnEx from "../explore/liaoning.json";

/** a value with its 95% interval */
export type Est = [number, number, number];
export type ChartSpec =
  | { kind: "bars"; sub: string; unit: string; series: { id: string; label: string }[]; rows: { label: string; note?: string; tone: Tone; v: Record<string, Est> }[]; axis: [number, number]; ticks: number[] }
  | { kind: "scatter"; sub: string; x: string; y: string; unit: string; points: { label: string; x: number; y: number; n: number; tone: Tone }[]; axis: { x: [number, number]; y: [number, number] }; quads?: [string, string, string, string] }
  | { kind: "lines"; sub: string; unit: string; series: { id: string; label: string }[]; years: number[]; lines: { label: string; tone: Tone; dash?: boolean; band?: boolean; v: Record<string, (number | null)[]> }[]; split: number }
  | { kind: "diverge"; sub: string; unit: string; parts: { label: string; tone: Tone }[]; rows: { label: string; a: number; b: number; total: number; strong?: boolean }[]; axis: [number, number] }
  | { kind: "strip"; sub: string; unit: string; legend: { label: string; tone: Tone }[]; groups: { label: string; dots: { label: string; v: number; tone: Tone; href?: string }[] }[]; axis: [number, number]; ticks: number[] }
  | { kind: "versions"; sub: string; unit: string; dots: { label: string; v: number; tone: Tone; final?: boolean }[]; axis: [number, number] };

/** "−0.56 [−0.64, −0.47]" from the tables, as numbers */
const est = (s: string): Est => {
  const n = s.replace(/−/g, "-").match(/[-+]?\d+(\.\d+)?/g)!.map(Number);
  return [n[0], n[1], n[2]];
};
const t = (l: L, lang: Lang) => l[lang];

const TYPES: { name: L; tone: Tone }[] = [
  { name: { zh: "采摘园", en: "Pick-your-own" }, tone: "clay" },
  { name: { zh: "休闲农庄", en: "Leisure farms" }, tone: "olive" },
  { name: { zh: "科教基地", en: "Teaching farms" }, tone: "sky" },
  { name: { zh: "设施园艺", en: "Horticulture" }, tone: "fig" },
  { name: { zh: "畜禽养殖", en: "Livestock" }, tone: "kraft" },
  { name: { zh: "其他生产（描述）", en: "Other production (descriptive)" }, tone: "heather" },
  { name: { zh: "市民农园（探索）", en: "Allotments (exploratory)" }, tone: "olive" },
  { name: { zh: "水产养殖对小水体", en: "Aquaculture vs small water" }, tone: "sky" },
];
const T2N = [10868, 13254, 1016, 1228, 3627, 11826, 158, 2318];
const CLIM: { name: L; tone: Tone }[] = [
  { name: { zh: "六种合并", en: "Six types pooled" }, tone: "gray" },
  { name: { zh: "Cfa 湿润亚热带", en: "Cfa humid subtropical" }, tone: "olive" },
  { name: { zh: "Cw 冬干温和", en: "Cw dry-winter temperate" }, tone: "sky" },
  { name: { zh: "Dwa 冬干炎夏", en: "Dwa dry winter, hot summer" }, tone: "clay" },
  { name: { zh: "Dwb/c 冬干凉夏", en: "Dwb/c dry winter, cool summer" }, tone: "heather" },
  { name: { zh: "B 干旱半干旱", en: "B arid and semi-arid" }, tone: "kraft" },
];
const SERIES = (lang: Lang) => [
  { id: "all", label: lang === "zh" ? "全地表" : "All surfaces" },
  { id: "built", label: lang === "zh" ? "建成区" : "Built-up" },
];

const CITY_EN: Record<string, string> = {
  沈阳市: "Shenyang", 大连市: "Dalian", 鞍山市: "Anshan", 抚顺市: "Fushun", 本溪市: "Benxi", 丹东市: "Dandong", 锦州市: "Jinzhou",
  营口市: "Yingkou", 阜新市: "Fuxin", 辽阳市: "Liaoyang", 盘锦市: "Panjin", 铁岭市: "Tieling", 朝阳市: "Chaoyang", 葫芦岛市: "Huludao",
};
type Stage = { y2025: number; change: number; decomp: [number, number] | null };
const LX = lnEx as unknown as { province: { primary: Stage }; cities: { name: string; primary: Stage }[]; counties: { name: string; code: string; city: string; primary: Stage }[] };
const LT = lnTools as unknown as { path: Record<string, Record<string, [number, number]>>; versions: { label: string; primary: number }[] };

export function chartsFor(slug: string, lang: Lang): Record<string, ChartSpec> {
  const zh = lang === "zh";
  if (slug === "urban-agriculture-cooling") {
    return {
      contrast: {
        kind: "bars",
        sub: zh ? "降温强度（LCI，0—480 米）与同城、同背景的对照之差，K；模型 A，城市聚类 95% 区间" : "Cooling intensity (LCI, 0–480 m) minus that of the reference in the same city and setting, K; Model A, 95% intervals clustered by city",
        unit: "K",
        series: SERIES(lang),
        rows: TYPES.map((ty, i) => ({ label: t(ty.name, lang), note: zh ? `${T2[i][0]} 斑块 / 城市` : `${T2[i][0]} patches / cities`, tone: ty.tone, v: { all: est(T2[i][1]), built: est(T2[i][2]) } })),
        axis: [-1, 0.4],
        ticks: [-1, -0.75, -0.5, -0.25, 0, 0.25],
      },
      climate: {
        kind: "bars",
        sub: zh ? "六种陆地型合并，与普通农田之差，K；各气候组内分别拟合" : "Six land-based types pooled, against farmland, K; fitted within each climate group",
        unit: "K",
        series: [SERIES(lang)[1], SERIES(lang)[0]],
        rows: CLIM.map((c, i) => ({ label: t(c.name, lang), note: zh ? `${T3[i][0]} 城` : `${T3[i][0]} cities`, tone: c.tone, v: { all: est(T3[i][1]), built: est(T3[i][2]) } })),
        axis: [-1.1, 0.4],
        ticks: [-1, -0.75, -0.5, -0.25, 0, 0.25],
      },
      patch: {
        kind: "scatter",
        sub: zh ? "每点一类，面积按分析斑块数；均为与对照之差，K" : "One dot per type, sized by patches analysed; both against the reference, K",
        x: zh ? "斑块自身温度之差 →  更热" : "Patch temperature difference →  hotter",
        y: zh ? "建成区降温之差 ↑ 更凉" : "Built-up cooling difference ↑ cooler",
        unit: "K",
        points: TYPES.map((ty, i) => ({ label: t(ty.name, lang), x: est(T2[i][3])[0], y: est(T2[i][2])[0], n: T2N[i], tone: ty.tone })),
        axis: { x: [-0.6, 0.7], y: [-0.85, 0.15] },
        quads: zh ? ["斑块更凉，周边也更凉", "斑块更热，周边更凉", "斑块更凉，周边不如农田", "斑块更热，周边也不如农田"] : ["Cooler patch, more cooling", "Hotter patch, more cooling", "Cooler patch, less cooling", "Hotter patch, less cooling"],
      },
    };
  }
  if (slug === "liaoning-school-age") {
    const P = LT.path;
    const years = Array.from({ length: 11 }, (_, i) => 2020 + i);
    const take = (key: string, k: 0 | 1) => years.map((y) => P[key]?.[String(y)]?.[k] ?? null);
    const line = (key: string, label: L, tone: Tone, opts: { dash?: boolean; band?: boolean; join?: boolean } = {}) => {
      const v = { primary: take(key, 0), junior: take(key, 1) };
      // a scenario starts from the calibrated 2025, so its line joins the path
      if (opts.join) for (const s of ["primary", "junior"] as const) v[s][5] = P["2021—2025校准路径"]["2025"][s === "primary" ? 0 : 1];
      return { label: t(label, lang), tone, dash: opts.dash, band: opts.band, v };
    };
    const calib = line("2021—2025校准路径", { zh: "校准路径", en: "Calibrated path" }, "gray");
    const c2020 = P["2020普查（省级单岁结构校正）"]["2020"];
    calib.v.primary[0] = c2020[0];
    calib.v.junior[0] = c2020[1];
    const cityRows = [...LX.cities].sort((a, b) => b.primary.change - a.primary.change);
    const migIn = { zh: "净迁入", en: "Net migration in" };
    const migOut = { zh: "净迁出", en: "Net migration out" };
    return {
      path: {
        kind: "lines",
        sub: zh ? "常住学龄人口，人；2026—2030 年为规则估计" : "Resident school-age population, persons; 2026–2030 are rule-based estimates",
        unit: zh ? "人" : "persons",
        series: [
          { id: "primary", label: zh ? "小学 6—11 岁" : "Primary, 6–11" },
          { id: "junior", label: zh ? "初中 12—14 岁" : "Lower secondary, 12–14" },
        ],
        years,
        split: 2025,
        lines: [
          calib,
          line("高情景", { zh: "高情景", en: "High" }, "olive", { join: true }),
          line("基准情景", { zh: "基准情景", en: "Baseline" }, "clay", { join: true }),
          line("低情景", { zh: "低情景", en: "Low" }, "sky", { join: true }),
          line("参照：2025年不变", { zh: "参照：2025 年不变", en: "Reference: 2025 held" }, "gray", { dash: true, join: true }),
        ],
      },
      decomp: {
        kind: "diverge",
        sub: zh ? "2025—2030 年小学适龄人口变化的两部分，百分点；竖线为总变化" : "The two parts of the change in primary-age population, 2025–2030, percentage points; the tick marks the total",
        unit: zh ? "个百分点" : "points",
        parts: [
          { label: zh ? "队列更替与死亡" : "Cohort replacement and mortality", tone: "gray" },
          { label: zh ? "净迁移" : "Net migration", tone: "clay" },
        ],
        rows: [
          ...cityRows.map((c) => ({ label: zh ? c.name : (CITY_EN[c.name] ?? c.name), a: c.primary.decomp![0], b: c.primary.decomp![1], total: c.primary.change })),
          { label: zh ? "全省" : "Province", a: LX.province.primary.decomp![0], b: LX.province.primary.decomp![1], total: LX.province.primary.change, strong: true },
        ],
        axis: [-50, 15],
      },
      counties: {
        kind: "strip",
        sub: zh ? "2025—2030 年小学适龄人口变化，基准情景，%；每点一个县级单元" : "Change in primary-age population, 2025–2030, baseline, %; one dot per county unit",
        unit: "%",
        legend: [
          { label: t(migIn, lang), tone: "gray" },
          { label: t(migOut, lang), tone: "clay" },
        ],
        groups: cityRows.map((c) => ({
          label: zh ? c.name : (CITY_EN[c.name] ?? c.name),
          dots: LX.counties.filter((k) => k.city === c.name).map((k) => ({ label: zh ? k.name : `${k.name} (${k.code})`, href: `${localize(studyPagePath("liaoning-school-age", "explore"), lang)}#unit-${k.code}`, v: k.primary.change, tone: ((k.primary.decomp?.[1] ?? 0) >= 0 ? "gray" : "clay") as Tone })),
        })),
        axis: [-55, -10],
        ticks: [-50, -40, -30, -20, -10],
      },
      versions: {
        kind: "versions",
        sub: zh ? "2030 年全省小学适龄人口，基准情景，人" : "Provincial primary-age population in 2030, baseline, persons",
        unit: zh ? "人" : "persons",
        dots: LT.versions.map((v, i) => ({
          label: zh
            ? ["首次交付（均匀拆分）", "单岁队列", "县际偏离中心化", "定稿：再做省级单岁校正", "敏感性：定稿改回均匀拆分"][i]
            : ["First delivery (even split)", "Single-year cohorts", "County deviations centred", "Final: provincial single-year raking", "Sensitivity: final with an even split"][i],
          v: v.primary,
          tone: (i === 3 ? "clay" : i === 4 ? "sky" : "gray") as Tone,
          final: i === 3,
        })),
        axis: [1180000, 1310000],
      },
    };
  }
  return {};
}
