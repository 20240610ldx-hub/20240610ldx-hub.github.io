/**
 * The report of the First Bend study. Its sentences are the study's own (studies/first-bend.ts), set out
 * at length: each finding with its figures between the paragraphs they belong to, what it rests on, then
 * the limits, the method and the sources, which come from the public table.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import { firstBend as S } from "../studies/first-bend";
import SOURCES from "../forms/bend-sources.json";

/** which figure follows which paragraph of a finding */
const FIGURES: Record<string, Record<number, string>> = {
  map: { 0: "turn" },
  field: { 1: "profile" },
  stones: { 0: "pebbles", 2: "valleys" },
  sand: { 1: "dates" },
  twice: { 1: "caves" },
};
/** only a paper's own sentence stands in quotation marks: its source begins 原话 / Verbatim */
const evidence = (id: string, l: Lang): Block[] => {
  const zh = l === "zh", f = S.findings.find((x) => x.id === id)!;
  const said = (e: (typeof f.deck)[number]) => (e.source.zh.startsWith("原话") ? (zh ? `“${e.quote.zh}”` : `“${e.quote.en}”`) : e.quote[l]);
  return [{ h3: zh ? "依据" : "What this rests on" }, { list: f.deck.map((e) => `<b>${e.source[l]}</b>${zh ? "：" : ": "}${said(e)}`) }];
};
const READ: Record<string, { zh: string; en: string }> = {
  full: { zh: "读过全文", en: "read in full" },
  part: { zh: "读了主要部分", en: "main parts read" },
  quoted: { zh: "只见到摘要或引述", en: "abstract or quotation only" },
};
const source = (x: (typeof SOURCES)[number], zh: boolean) => {
  const by = `${zh ? x.authors_zh : x.authors_en}${zh ? "，" : ", "}${x.year}${zh ? " 年" : ""}`, r = READ[x.read];
  const named = x.doi ? `<a href="https://doi.org/${x.doi}" rel="noopener">${by}</a>` : by;
  return zh ? `${named}${x.published_in ? `，${x.published_in}` : ""}（${r.zh}）` : `${named}${x.published_in ? `, ${x.published_in.replace("（录用稿）", " (accepted manuscript)")}` : ""} (${r.en})`;
};
const blocks = (l: Lang): Block[] => {
  const zh = l === "zh";
  return [
    { h: zh ? "为什么做" : "Why", id: "why" },
    `${S.intro.before[l]}${zh ? "" : " "}${S.intro.count}${zh ? "" : " "}${S.intro.after[l]}`,
    ...S.findings.flatMap((f): Block[] => [
      { h: f.title[l], id: f.id },
      ...f.body.flatMap((b, i): Block[] => (FIGURES[f.id]?.[i] ? [b[l], { slot: FIGURES[f.id][i] }] : [b[l]])),
      ...evidence(f.id, l),
    ]),
    { h: zh ? "能说到哪一步" : "How far this goes", id: "limits" },
    S.caveat[l],
    S.closing.statement[l],
    { h: zh ? "附录：怎样做的" : "Appendix: How it was done", id: "method" },
    ...S.method.steps.flatMap((m): Block[] => [{ h3: m.title[l] }, ...m.body.map((b) => b[l])]),
    { h: zh ? "附录：出处" : "Appendix: Sources", id: "sources" },
    zh ? "按年份排，括号里写明读到什么程度。每份材料看的是什么、说江往哪里去、有什么限制，都在可下载的表里。" : "In order of year; the brackets say how much of each was read. What each looked at, where it sends the river and what limits it are in the tables to download.",
    { list: SOURCES.map((x) => source(x, zh)) },
    { h3: zh ? "地表与地名" : "Land cover and place names" },
    (zh ? "开场地形的地表颜色依据 " : "Land colours in the opening relief are based on ") +
      '<a href="https://esa-worldcover.org/en" rel="noopener">ESA WorldCover 2021</a> (<a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.',
    (zh ? "地名坐标：" : "Place coordinates: ") + '© <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a> (ODbL).',

  ];
};
const report = (l: Lang): Analysis => ({
  title: S.title[l],
  dek: S.dek[l],
  date: l === "zh" ? "2026 年 12 月" : "December 2026",
  minutes: l === "zh" ? 10 : 12,
  blocks: blocks(l),
  notes: [],
});
export const firstBend: Record<Lang, Analysis> = { zh: report("zh"), en: report("en") };

const layout = (l: Lang): AnalysisLayout => ({
  intro: "why",
  patterns: S.hero.map((h) => h.text[l]),
  setup: [S.method.lead[l]],
  findings: S.findings.map((f) => ({ id: f.id, h: f.title[l] })),
  after: ["limits"],
  appendix: ["method", "sources"],
  authors: [
    l === "zh"
      ? "选题、判断与写作：Dongxu Lee。文献查找、计算与初稿借助了 AI 助手，文中的判断由作者负责。"
      : "Topic, judgements and writing: Dongxu Lee. An AI assistant helped with the literature search, the calculations and the first draft; the judgements are the author's own.",
  ],
});
export const firstBendLayout: Record<Lang, AnalysisLayout> = { zh: layout("zh"), en: layout("en") };
