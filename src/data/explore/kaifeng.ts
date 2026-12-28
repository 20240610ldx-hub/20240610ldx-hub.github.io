/**
 * Build-time single source of truth for the Kaifeng study's interactive plates and Explore page.
 * Reads public/data/research/kaifeng/{cities,evidence,sources}.csv directly so every record ID,
 * measurement, datum, qualifier, and source citation stays locked to the downloadable tables.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Lang } from "../../i18n/ui";

export type MeasureKind = "depth" | "elevation" | "length" | "width" | "height" | "thickness" | "none";
export type ReferenceKind = "ground" | "street" | "amsl" | "trench" | "structure" | "gap" | "deposit" | "none";
export type QualifierKind = "value" | "about" | "nearly" | "over" | "deepest" | "interval" | "range" | "";
export type ClaimLevel = "observed" | "interpretation" | "synthesis";
export type SourceKind = "field" | "review" | "report" | "history";

export type SiteId =
  | "t1"
  | "ramp"
  | "jinglong"
  | "shuntian"
  | "zhouqiao"
  | "west-water"
  | "east-water"
  | "flood-net"
  | "daliang";

export interface KaifengCity {
  entry: number;
  period: Record<Lang, string>;
  name: Record<Lang, string>;
  caseText: Record<Lang, string>;
  records: string[];
  sources: string[];
}

export interface KaifengSource {
  id: string;
  year: number;
  kind: SourceKind;
  author: Record<Lang, string>;
  title: Record<Lang, string>;
  url: string;
  read: Record<Lang, string>;
}

export interface KaifengRecord {
  id: string;
  siteId: SiteId;
  site: Record<Lang, string>;
  period: Record<Lang, string>;
  periodKey: string;
  claim: Record<Lang, string>;
  level: ClaimLevel;
  measure: MeasureKind;
  reference: ReferenceKind;
  qualifier: QualifierKind;
  lowM: number | null;
  highM: number | null;
  source: string;
  locator: string;
  cities: number[];
  /** Human-readable measurement string keeping qualifier & unit intact */
  reading: Record<Lang, string>;
  /** Short category bucket for color coding */
  tone: "depth" | "dim" | "elev" | "rel";
}

export interface KaifengSite {
  id: SiteId;
  name: Record<Lang, string>;
  short: Record<Lang, string>;
  zone: Record<Lang, string>;
  summary: Record<Lang, string>;
  x: number;
  y: number;
  mapped: boolean;
  /** Schematic topology flag: positions are relative, never surveyed GIS coordinates */
  schematic: true;
  anchor?: string;
  hasFlood: boolean;
  hasReuse: boolean;
  recordIds: string[];
}

export interface KaifengGroup {
  id: string;
  label: Record<Lang, string>;
  sub: Record<Lang, string>;
  tone: "depth" | "dim" | "elev" | "rel" | "mixed";
  recordIds: string[];
}

export interface KaifengQuestion {
  id: string;
  no: number;
  label: Record<Lang, string>;
  ask: Record<Lang, string>;
  note: Record<Lang, string>;
  groups: KaifengGroup[];
}

/** Strict RFC-4180 CSV parser handling quoted fields, commas, escaped quotes, and CRLF/LF. */
function parseCsv(text: string): Record<string, string>[] {
  const src = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      if (row.some((v) => v.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else if (ch !== "\r") {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((v) => v.length > 0)) rows.push(row);
  }

  const header = rows.shift() ?? [];
  return rows.map((vals) => {
    const obj: Record<string, string> = {};
    header.forEach((h, idx) => {
      obj[h] = (vals[idx] ?? "").trim();
    });
    return obj;
  });
}

const SITE_DEFS: Omit<KaifengSite, "hasFlood" | "hasReuse">[] = [
  {
    id: "t1",
    name: { zh: "外城西墙南段 T1", en: "Outer west wall, trench T1" },
    short: { zh: "西墙 T1", en: "Wall T1" },
    zone: { zh: "北宋外城西段（今城外西侧）", en: "Song outer west wall" },
    summary: {
      zh: "横穿北宋外城西墙南段的东西向探沟（长 46 m），墙内外始见宋代文化层的深度差近 3 m，但各从当地地表起量；东侧第九层同出宋钱与明瓷明钱。",
      en: "A 46 m east–west trench across the Song outer west wall. Song deposits appear at different depths on each side, each measured from local ground; Layer 9 mixes Song coins with Ming finds.",
    },
    x: 152,
    y: 350,
    mapped: true,
    schematic: true,
    anchor: "trench",
    recordIds: ["T1W", "T1E", "T1L", "T1B", "T1T", "T1H", "T1N", "T1M"],
  },
  {
    id: "ramp",
    name: { zh: "今西门北古马道", en: "Old ramp north of west gate" },
    short: { zh: "古马道", en: "West ramp" },
    zone: { zh: "明清城西门北侧 · 内城西墙线", en: "North of Daliang Gate (inner line)" },
    summary: {
      zh: "从当地地表向下追到生土：3 m 记明清西墙，3–11 m 为北宋内城西墙，11–11.4 m 为唐汴州西墙基础，未见战国魏都大梁。",
      en: "Follows the wall sequence down to natural soil: Ming–Qing wall at 3 m, Song inner wall 3–11 m, Tang Bianzhou footings 11–11.4 m. No Daliang wall appears here.",
    },
    x: 248,
    y: 256,
    mapped: true,
    schematic: true,
    anchor: "daliang",
    recordIds: ["R1", "R2", "R3"],
  },
  {
    id: "jinglong",
    name: { zh: "景龙门遗址", en: "Jinglong Gate" },
    short: { zh: "景龙门", en: "Jinglong Gate" },
    zone: { zh: "内城北墙中东段", en: "Inner north wall" },
    summary: {
      zh: "同一段夯土北墙始筑于晚唐，沿用至北宋；北宋晚期 T 形楼台台基南端压旧墙、北端被金南京皇城北墙所压，两处接缝不在同一铅直线上。",
      en: "A late Tang rammed-earth wall remained in use through the Northern Song. A T-shaped Song platform rests on the old wall at its south end and passes under the Jin wall at its north end.",
    },
    x: 382,
    y: 178,
    mapped: true,
    schematic: true,
    anchor: "gates",
    recordIds: ["J1", "J2", "J3", "J4"],
  },
  {
    id: "shuntian",
    name: { zh: "顺天门 / 新郑门", en: "Shuntian / Xinzheng Gate" },
    short: { zh: "顺天/新郑门", en: "Shuntian Gate" },
    zone: { zh: "北宋外城西门（明清已在城外）", en: "Song outer west gate (outside Ming wall)" },
    summary: {
      zh: "同一门址包含三组不同位置的记录：早年瓮城 T2 路土深浅、主城门后周一道叠压北宋三道与元明清五米路土，以及新郑门 S1 归于 1642 与 1841 年的洪水层及木炭海拔。",
      en: "Three separate operations share this gate: barbican trench T2 depths, main gate passages (Later Zhou to Song) with >5 m of Yuan–Qing road earth, and S1 flood layers plus charcoal elevations.",
    },
    x: 152,
    y: 256,
    mapped: true,
    schematic: true,
    anchor: "gates",
    recordIds: ["T2A", "T2B", "T2C", "T2D", "G1", "G2", "F1", "F2", "F3", "F4"],
  },
  {
    id: "zhouqiao",
    name: { zh: "州桥及附近汴河", en: "Zhou Bridge & Bian River" },
    short: { zh: "州桥汴河", en: "Zhou Bridge" },
    zone: { zh: "御街与汴河交会处（城心）", en: "Imperial Avenue × Bian River" },
    summary: {
      zh: "西侧桥面为明代重建拱桥（路面下约 4.3 m），北岸明代补砌砖壁下露北宋海马石雕（顶深约 6.8 m，通高 5.3 m），东侧探方唐宋河堤深 9.5–10 m、河底最深 14.5 m。",
      en: "The exposed brick arch is Ming (deck ~4.3 m below street). North-bank Song carvings sit ~6.8 m down (5.3 m high). East-area Tang–Song banks lie 9.5–10 m down; deepest bed 14.5 m below ground.",
    },
    x: 382,
    y: 298,
    mapped: true,
    schematic: true,
    anchor: "bridge",
    recordIds: ["Z1", "Z2", "Z3", "Z4", "Z5", "Z6", "Z7", "Z8"],
  },
  {
    id: "west-water",
    name: { zh: "外城西墙土城村南", en: "Outer west wall south of Tucheng" },
    short: { zh: "西水门候选", en: "West gap" },
    zone: { zh: "北宋外城西墙汴河通道候选", en: "Candidate west water gate" },
    summary: {
      zh: "勘探见约 25 m 宽的墙体缺口；是否确为北宋汴河西水门仍属推测。",
      en: "Surveyors recorded a ~25 m gap in the outer west wall; identifying it as the west water gate remains tentative.",
    },
    x: 152,
    y: 298,
    mapped: true,
    schematic: true,
    anchor: "bridge",
    recordIds: ["WW"],
  },
  {
    id: "east-water",
    name: { zh: "外城东墙汴河候选水门", en: "Outer east wall candidate gate" },
    short: { zh: "东水门候选", en: "East gap" },
    zone: { zh: "北宋外城东墙汴河出城处", en: "Candidate east water gate" },
    summary: {
      zh: "城墙见约 35 m 宽缺口，地表下 4.5–8 m 探到门址夯土；结合外围防御遗迹推测为东水门。",
      en: "A ~35 m wall gap with rammed earth probed at 4.5–8 m depth; outer defences suggest the east water gate (not an excavated sluice leaf).",
    },
    x: 610,
    y: 298,
    mapped: true,
    schematic: true,
    anchor: "bridge",
    recordIds: ["WE", "WED", "WEI"],
  },
  {
    id: "flood-net",
    name: { zh: "明城内外五处洪水剖面", en: "Five flood sections (S1–S5)" },
    short: { zh: "S1–S5 剖面", en: "S1–S5 floods" },
    zone: { zh: "跨明城墙内外综合对照", en: "Across the Ming perimeter" },
    summary: {
      zh: "Storozum 等（2020）对比五处剖面：五处均辨认出 1642 年洪水痕迹，明城墙内四处（S2–S5）未辨明 1841 年洪水层。",
      en: "Storozum et al. (2020) correlated 1642 flood traces across all five sites; none of the four inside the Ming wall showed a clear 1841 deposit.",
    },
    x: 470,
    y: 246,
    mapped: true,
    schematic: true,
    anchor: "floods",
    recordIds: ["F5"],
  },
  {
    id: "daliang",
    name: { zh: "魏都大梁（城址未定）", en: "Daliang (location unresolved)" },
    short: { zh: "魏大梁", en: "Daliang" },
    zone: { zh: "地方史推测偏西北，无实测探孔", en: "Proposed NW sector, unverified" },
    summary: {
      zh: "《开封地方文化全书》将“偏西北、地下约 12–14 m”明确写为推测，尚未给出可核对城墙夯土的钻孔编号与位置。",
      en: "The local cultural encyclopaedia expressly labels the north-westerly location and 12–14 m depth as estimates without a named borehole.",
    },
    x: 224,
    y: 122,
    mapped: false,
    schematic: true,
    anchor: "daliang",
    recordIds: ["DL"],
  },
];

const RECORD_TO_SITE = new Map<string, SiteId>();
for (const s of SITE_DEFS) {
  for (const rid of s.recordIds) RECORD_TO_SITE.set(rid, s.id);
}

export const LABELS = {
  measure: {
    depth: { zh: "埋深", en: "Depth" },
    elevation: { zh: "高程", en: "Elevation" },
    length: { zh: "长度", en: "Length" },
    width: { zh: "宽度", en: "Width" },
    height: { zh: "高度", en: "Height" },
    thickness: { zh: "厚度", en: "Thickness" },
    none: { zh: "无米数（关系/现象）", en: "No metric (relation)" },
  },
  reference: {
    ground: { zh: "当地地表起量", en: "Below local ground" },
    street: { zh: "当时路面起量", en: "Below street" },
    amsl: { zh: "平均海平面高程", en: "Above mean sea level" },
    trench: { zh: "探沟自身尺寸", en: "Trench dimension" },
    structure: { zh: "构筑物自身尺寸", en: "Structure dimension" },
    gap: { zh: "缺口自身宽度", en: "Gap width" },
    deposit: { zh: "堆积自身厚度", en: "Deposit thickness" },
    none: { zh: "不适用（无量值）", en: "Not applicable" },
  },
  level: {
    observed: { zh: "实测/所见", en: "Observed" },
    interpretation: { zh: "推断", en: "Interpretation" },
    synthesis: { zh: "跨点概括", en: "Synthesis" },
  },
  sourceKind: {
    field: { zh: "发掘者撰文 / 项目介绍 / 实测论文", en: "Field accounts & research" },
    review: { zh: "考古综述", en: "Archaeological review" },
    report: { zh: "新闻报道", en: "News reports" },
    history: { zh: "讲座纪要与地方史", en: "Lecture & local history" },
  },
  qualifier: {
    value: { zh: "", en: "" },
    about: { zh: "约 ", en: "~" },
    nearly: { zh: "近 ", en: "nearly " },
    over: { zh: "超过 ", en: ">" },
    deepest: { zh: "最深 ", en: "deepest " },
    interval: { zh: "区间 ", en: "interval " },
    range: { zh: "范围 ", en: "range " },
    "": { zh: "", en: "" },
  },
} as const;

function formatReading(
  measure: MeasureKind,
  qualifier: QualifierKind,
  low: number | null,
  high: number | null,
  lang: Lang,
): string {
  if (measure === "none" || low === null) {
    return lang === "zh" ? "无米数" : "No metre value";
  }
  const q = LABELS.qualifier[qualifier][lang];
  const unit = lang === "zh" ? " 米" : " m";
  if (high !== null) {
    return `${q}${low}–${high}${unit}`;
  }
  return `${q}${low}${unit}`;
}

function periodBucket(periodZh: string): string {
  if (periodZh.includes("战国")) return "daliang";
  if (periodZh === "唐") return "tang";
  if (periodZh.includes("晚唐") || periodZh.includes("唐宋")) return "tang-song";
  if (periodZh.includes("后周") || periodZh === "宋" || periodZh.includes("北宋")) return "song";
  if (periodZh.includes("金")) return "jin";
  if (periodZh.includes("元") && !periodZh.includes("明清")) return "yuan";
  if (periodZh.includes("明末") || periodZh === "明" || periodZh.includes("推测明")) return "ming";
  if (periodZh.includes("清") && !periodZh.includes("明")) return "qing";
  return "multi";
}

let cached: {
  cities: KaifengCity[];
  records: KaifengRecord[];
  sources: KaifengSource[];
  sites: KaifengSite[];
} | null = null;

function loadRaw() {
  if (cached) return cached;
  const dir = join(process.cwd(), "public", "data", "research", "kaifeng");
  const citiesRows = parseCsv(readFileSync(join(dir, "cities.csv"), "utf8"));
  const evidenceRows = parseCsv(readFileSync(join(dir, "evidence.csv"), "utf8"));
  const sourcesRows = parseCsv(readFileSync(join(dir, "sources.csv"), "utf8"));

  const cities: KaifengCity[] = citiesRows.map((r) => ({
    entry: Number(r.entry),
    period: { zh: r.period_zh, en: r.period_en },
    name: { zh: r.name_zh, en: r.name_en },
    caseText: { zh: r.case_zh, en: r.case_en },
    records: r.records ? r.records.split(";").map((x) => x.trim()).filter(Boolean) : [],
    sources: r.sources ? r.sources.split(";").map((x) => x.trim()).filter(Boolean) : [],
  }));

  const recordToCities = new Map<string, number[]>();
  for (const c of cities) {
    for (const rid of c.records) {
      const list = recordToCities.get(rid) ?? [];
      list.push(c.entry);
      recordToCities.set(rid, list);
    }
  }

  const sources: KaifengSource[] = sourcesRows.map((r) => ({
    id: r.id,
    year: Number(r.year),
    kind: r.kind as SourceKind,
    author: { zh: r.author_zh, en: r.author_en },
    title: { zh: r.title_zh, en: r.title_en },
    url: r.url,
    read: { zh: r.read_zh, en: r.read_en },
  }));

  const records: KaifengRecord[] = evidenceRows.map((r) => {
    const siteId = RECORD_TO_SITE.get(r.id);
    if (!siteId) throw new Error(`Unmapped Kaifeng record ID: ${r.id}`);
    const measure = r.measure as MeasureKind;
    const reference = r.reference as ReferenceKind;
    const qualifier = (r.qualifier ?? "") as QualifierKind;
    const lowM = r.low_m === "" ? null : Number(r.low_m);
    const highM = r.high_m === "" ? null : Number(r.high_m);
    const tone: KaifengRecord["tone"] =
      measure === "depth" ? "depth" : measure === "elevation" ? "elev" : measure === "none" ? "rel" : "dim";

    return {
      id: r.id,
      siteId,
      site: { zh: r.site_zh, en: r.site_en },
      period: { zh: r.period_zh, en: r.period_en },
      periodKey: periodBucket(r.period_zh),
      claim: { zh: r.claim_zh, en: r.claim_en },
      level: r.level as ClaimLevel,
      measure,
      reference,
      qualifier,
      lowM,
      highM,
      source: r.source,
      locator: r.locator,
      cities: recordToCities.get(r.id) ?? [],
      reading: {
        zh: formatReading(measure, qualifier, lowM, highM, "zh"),
        en: formatReading(measure, qualifier, lowM, highM, "en"),
      },
      tone,
    };
  });

  const floodIds = new Set(["F1", "F2", "F3", "F4", "F5", "Z8"]);
  const reuseIds = new Set(["R1", "R2", "R3", "J1", "J2", "J3", "J4", "G1", "G2", "Z2", "T1M"]);

  const sites: KaifengSite[] = SITE_DEFS.map((s) => ({
    ...s,
    hasFlood: s.recordIds.some((id) => floodIds.has(id)),
    hasReuse: s.recordIds.some((id) => reuseIds.has(id)),
  }));

  cached = { cities, records, sources, sites };
  return cached;
}

export function kaifengRaw() {
  return loadRaw();
}

export interface KaifengExplorePayload {
  lang: Lang;
  cities: {
    entry: number;
    period: string;
    name: string;
    caseText: string;
    records: string[];
    sources: string[];
  }[];
  sources: {
    id: string;
    year: number;
    kind: SourceKind;
    kindLabel: string;
    author: string;
    title: string;
    url: string;
    read: string;
  }[];
  sites: {
    id: SiteId;
    name: string;
    short: string;
    zone: string;
    summary: string;
    x: number;
    y: number;
    mapped: boolean;
    anchor?: string;
    hasFlood: boolean;
    hasReuse: boolean;
    recordIds: string[];
  }[];
  records: {
    id: string;
    siteId: SiteId;
    site: string;
    period: string;
    periodKey: string;
    claim: string;
    level: ClaimLevel;
    levelLabel: string;
    measure: MeasureKind;
    measureLabel: string;
    reference: ReferenceKind;
    referenceLabel: string;
    qualifier: QualifierKind;
    lowM: number | null;
    highM: number | null;
    reading: string;
    source: string;
    locator: string;
    cities: number[];
    tone: KaifengRecord["tone"];
  }[];
  questions: {
    id: string;
    no: number;
    label: string;
    ask: string;
    note: string;
    groups: {
      id: string;
      label: string;
      sub: string;
      tone: KaifengGroup["tone"];
      recordIds: string[];
    }[];
  }[];
  presets: { id: string; label: string; left: SiteId; right: SiteId }[];
}

export function kaifengExploreModel(lang: Lang): KaifengExplorePayload {
  const { cities, records, sources, sites } = loadRaw();
  const zh = lang === "zh";
  const srcById = new Map(sources.map((s) => [s.id, s]));

  const periodGroups: { id: string; label: Record<Lang, string>; sub: Record<Lang, string>; test: (r: KaifengRecord) => boolean }[] = [
    { id: "wei", label: { zh: "战国 · 大梁", en: "Warring States" }, sub: { zh: "城址推测未定", en: "Estimated, unverified" }, test: (r) => r.periodKey === "daliang" },
    { id: "tang", label: { zh: "唐及晚唐", en: "Tang & Late Tang" }, sub: { zh: "汴州基础与北墙", en: "Bianzhou wall & base" }, test: (r) => r.periodKey === "tang" || r.periodKey === "tang-song" },
    { id: "song", label: { zh: "后周至北宋", en: "Later Zhou & Song" }, sub: { zh: "东京城墙、门与石壁", en: "Dongjing walls & reliefs" }, test: (r) => r.periodKey === "song" },
    { id: "jin", label: { zh: "金代汴京", en: "Jin Bianjing" }, sub: { zh: "景龙门北端叠压", en: "Jin wall over platform" }, test: (r) => r.periodKey === "jin" },
    { id: "yuan", label: { zh: "元代层位", en: "Yuan context" }, sub: { zh: "顺天门路土与 S1", en: "Road earth & S1 sample" }, test: (r) => r.periodKey === "yuan" },
    { id: "ming", label: { zh: "明代开封", en: "Ming Kaifeng" }, sub: { zh: "桥面、层位与 1642", en: "Bridge, layers & 1642" }, test: (r) => r.periodKey === "ming" },
    { id: "qing", label: { zh: "清代开封", en: "Qing Kaifeng" }, sub: { zh: "1841 院落与样本", en: "1841 flood & sample" }, test: (r) => r.periodKey === "qing" },
    { id: "multi", label: { zh: "跨朝代 / 未定", en: "Multi-period / TBD" }, sub: { zh: "合记、连续堆积或勘探", en: "Grouped or continuous" }, test: (r) => r.periodKey === "multi" },
  ];

  const measureGroups: { id: string; label: Record<Lang, string>; sub: Record<Lang, string>; tone: KaifengGroup["tone"]; test: (r: KaifengRecord) => boolean }[] = [
    { id: "depth", label: { zh: "埋深（depth）", en: "Depth below datum" }, sub: { zh: "12 条 · 分地表与路面", en: "12 records · ground/street" }, tone: "depth", test: (r) => r.measure === "depth" },
    { id: "dim", label: { zh: "构筑与堆积尺寸", en: "Dimensions & thickness" }, sub: { zh: "12 条 · 长宽高厚", en: "12 records · L/W/H/T" }, tone: "dim", test: (r) => ["length", "width", "height", "thickness"].includes(r.measure) },
    { id: "elev", label: { zh: "海拔高程（amsl）", en: "Elevation (AMSL)" }, sub: { zh: "2 条 · 木炭取样点", en: "2 records · charcoal samples" }, tone: "elev", test: (r) => r.measure === "elevation" },
    { id: "none", label: { zh: "叠压与判断（无米数）", en: "Relations (no metres)" }, sub: { zh: "13 条 · 位置与关系", en: "13 records · contacts" }, tone: "rel", test: (r) => r.measure === "none" },
  ];

  const refGroups: { id: ReferenceKind; label: Record<Lang, string>; sub: Record<Lang, string>; tone: KaifengGroup["tone"] }[] = [
    { id: "ground", label: { zh: "当地地表", en: "Local ground" }, sub: { zh: "各探方起点未必等高", en: "Unaligned local surfaces" }, tone: "depth" },
    { id: "street", label: { zh: "当时路面", en: "Street at excavation" }, sub: { zh: "州桥早期试掘", en: "Zhou Bridge early trial" }, tone: "depth" },
    { id: "amsl", label: { zh: "平均海平面", en: "Mean sea level" }, sub: { zh: "论文 F 表 1 样本", en: "Study F table 1 samples" }, tone: "elev" },
    { id: "structure", label: { zh: "构筑物本身", en: "Structure itself" }, sub: { zh: "墙高、墙宽、石壁高", en: "Wall & facing dimensions" }, tone: "dim" },
    { id: "deposit", label: { zh: "堆积本身", en: "Deposit itself" }, sub: { zh: "路土与砖瓦层厚", en: "Road & debris thickness" }, tone: "dim" },
    { id: "gap", label: { zh: "墙体缺口", en: "Wall gap" }, sub: { zh: "东西水门候选宽度", en: "Candidate water gates" }, tone: "dim" },
    { id: "trench", label: { zh: "探沟本身", en: "Trench length" }, sub: { zh: "T1 东西长度 46 m", en: "T1 length 46 m" }, tone: "dim" },
    { id: "none", label: { zh: "不适用", en: "Not applicable" }, sub: { zh: "无数值关系与推断", en: "Non-numeric records" }, tone: "rel" },
  ];

  const questions: KaifengQuestion[] = [
    {
      id: "site",
      no: 1,
      label: { zh: "按发掘地点", en: "By excavation site" },
      ask: { zh: "39 条记录分别落在开封哪九处点位？", en: "Which nine loci hold the 39 records?" },
      note: {
        zh: "顺天门 / 新郑门汇集了三组不同位置的记录（T2 瓮城、主城门、S1 剖面），不可混用起算面。",
        en: "Shuntian/Xinzheng combines three separate operations (T2, main gate, S1) with distinct datums.",
      },
      groups: sites.map((s) => ({
        id: s.id,
        label: s.short,
        sub: s.zone,
        tone: "mixed",
        recordIds: s.recordIds,
      })),
    },
    {
      id: "period",
      no: 2,
      label: { zh: "按六城与年代", en: "By period" },
      ask: { zh: "每一朝代究竟留下了哪些具体记录？", en: "What records actually survive for each period?" },
      note: {
        zh: "“跨朝代 / 未定”包含明清合写、晚唐至金沿用以及未单列年代的堆积；元代在名单上被跳过，却见于路土与木炭层位。",
        en: "Multi-period entries reflect reused walls or grouped reporting; the Yuan is skipped in the list of six yet appears in road and sample layers.",
      },
      groups: periodGroups.map((g) => ({
        id: g.id,
        label: g.label,
        sub: g.sub,
        tone: "mixed",
        recordIds: records.filter(g.test).map((r) => r.id),
      })),
    },
    {
      id: "measure",
      no: 3,
      label: { zh: "按量测性质", en: "By measurement type" },
      ask: { zh: "哪些记录给出埋深、哪些只是尺寸或叠压关系？", en: "Which records give depths, dimensions, or relations?" },
      note: {
        zh: "全表 39 条中仅 12 条是埋深，12 条是构筑物或堆积自身尺寸，2 条是海拔，其余 13 条不填米数。",
        en: "Only 12 records report depths, 12 report sizes/thicknesses, 2 report elevations, and 13 carry no metre value.",
      },
      groups: measureGroups.map((g) => ({
        id: g.id,
        label: g.label,
        sub: g.sub,
        tone: g.tone,
        recordIds: records.filter(g.test).map((r) => r.id),
      })),
    },
    {
      id: "reference",
      no: 4,
      label: { zh: "按起算基准", en: "By datum & reference" },
      ask: { zh: "每一个米数，到底从哪里开始起量？", en: "Where does each measurement start?" },
      note: {
        zh: "地表、路面与海平面是三套彼此独立的标尺；在未统一测绘地表高程前，不同起点不能直接画在同一根纵轴上。",
        en: "Ground, street and AMSL are three incompatible datums. Without surveyed surface elevations they cannot share one axis.",
      },
      groups: refGroups.map((g) => ({
        id: g.id,
        label: g.label,
        sub: g.sub,
        tone: g.tone,
        recordIds: records.filter((r) => r.reference === g.id).map((r) => r.id),
      })),
    },
    {
      id: "level",
      no: 5,
      label: { zh: "按主张等级", en: "By claim grade" },
      ask: { zh: "哪些是材料所见，哪些属于推断或跨点概括？", en: "Which entries are observations vs interpretations?" },
      note: {
        zh: "等级针对该条主张本身，不代表本研究亲历发掘；经综述或报道转述处已在出处栏明示。",
        en: "Grades classify each claim itself, not first-hand excavation access. Secondary reviews and reports are labelled.",
      },
      groups: (["observed", "interpretation", "synthesis"] as ClaimLevel[]).map((lv) => ({
        id: lv,
        label: LABELS.level[lv],
        sub: {
          observed: { zh: "材料直接报告的所见与读数", en: "Directly reported finds" },
          interpretation: { zh: "基于缺口、位置或年代的推断", en: "Inferred function or date" },
          synthesis: { zh: "多处剖面的横向对照结论", en: "Cross-site comparison" },
        }[lv],
        tone: lv === "observed" ? "depth" : lv === "interpretation" ? "dim" : "elev",
        recordIds: records.filter((r) => r.level === lv).map((r) => r.id),
      })),
    },
    {
      id: "source",
      no: 6,
      label: { zh: "按出处类别", en: "By source type" },
      ask: { zh: "这些证据分别出自发掘文献、综述、报道还是史志？", en: "How many records rest on field papers vs news or history?" },
      note: {
        zh: "早期勘探与试掘均经孟凡人（M，2008）综述转引；G 原站未能直连，以转存文与检索摘录核对。",
        en: "Early trials pass through Meng (M, 2008). Source G could not be reached directly and was checked via archived text and excerpts.",
      },
      groups: (["field", "review", "report", "history"] as SourceKind[]).map((kind) => ({
        id: kind,
        label: LABELS.sourceKind[kind],
        sub: {
          zh: sources.filter((s) => s.kind === kind).map((s) => s.id).join(" · "),
          en: sources.filter((s) => s.kind === kind).map((s) => s.id).join(" · "),
        },
        tone: kind === "field" ? "depth" : kind === "review" ? "dim" : kind === "report" ? "elev" : "rel",
        recordIds: records.filter((r) => srcById.get(r.source)?.kind === kind).map((r) => r.id),
      })),
    },
  ];

  const presets: KaifengExplorePayload["presets"] = [
    { id: "t1-ramp", label: zh ? "西墙 T1 × 古马道" : "T1 × West ramp", left: "t1", right: "ramp" },
    { id: "ramp-shuntian", label: zh ? "古马道 × 顺天门" : "West ramp × Shuntian", left: "ramp", right: "shuntian" },
    { id: "zhouqiao-t1", label: zh ? "州桥 × 西墙 T1" : "Zhou Bridge × T1", left: "zhouqiao", right: "t1" },
    { id: "jinglong-shuntian", label: zh ? "景龙门 × 顺天门" : "Jinglong × Shuntian", left: "jinglong", right: "shuntian" },
  ];

  return {
    lang,
    cities: cities.map((c) => ({
      entry: c.entry,
      period: c.period[lang],
      name: c.name[lang],
      caseText: c.caseText[lang],
      records: c.records,
      sources: c.sources,
    })),
    sources: sources.map((s) => ({
      id: s.id,
      year: s.year,
      kind: s.kind,
      kindLabel: LABELS.sourceKind[s.kind][lang],
      author: s.author[lang],
      title: s.title[lang],
      url: s.url,
      read: s.read[lang],
    })),
    sites: sites.map((s) => ({
      id: s.id,
      name: s.name[lang],
      short: s.short[lang],
      zone: s.zone[lang],
      summary: s.summary[lang],
      x: s.x,
      y: s.y,
      mapped: s.mapped,
      anchor: s.anchor,
      hasFlood: s.hasFlood,
      hasReuse: s.hasReuse,
      recordIds: s.recordIds,
    })),
    records: records.map((r) => ({
      id: r.id,
      siteId: r.siteId,
      site: r.site[lang],
      period: r.period[lang],
      periodKey: r.periodKey,
      claim: r.claim[lang],
      level: r.level,
      levelLabel: LABELS.level[r.level][lang],
      measure: r.measure,
      measureLabel: LABELS.measure[r.measure][lang],
      reference: r.reference,
      referenceLabel: LABELS.reference[r.reference][lang],
      qualifier: r.qualifier,
      lowM: r.lowM,
      highM: r.highM,
      reading: r.reading[lang],
      source: r.source,
      locator: r.locator,
      cities: r.cities,
      tone: r.tone,
    })),
    questions: questions.map((q) => ({
      id: q.id,
      no: q.no,
      label: q.label[lang],
      ask: q.ask[lang],
      note: q.note[lang],
      groups: q.groups.map((g) => ({
        id: g.id,
        label: g.label[lang],
        sub: g.sub[lang],
        tone: g.tone,
        recordIds: g.recordIds,
      })),
    })),
    presets,
  };
}
