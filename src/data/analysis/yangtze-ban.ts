/**
 * The report of the fishing-ban study. Its sentences are the study's own (studies/yangtze-ban.ts),
 * set out at length: each finding, what it rests on, and the place of its figure; then the method and
 * the sources, which come from the public table.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import { yangtzeBan as S } from "../studies/yangtze-ban";
import SOURCES from "../forms/net-sources.json";

const FIGURES: Record<string, string> = { "a-year-early": "years", "which-reaches": "reaches", fry: "fry", "not-back": "animals", ashore: "fishers" };
const evidence = (id: string, l: Lang): Block[] => {
  const f = S.findings.find((x) => x.id === id)!;
  return [{ h3: l === "zh" ? "依据" : "What this rests on" }, { list: f.deck.map((e) => `<b>${e.source[l]}</b>${l === "zh" ? "：" : ": "}${e.quote[l]}`) }];
};
const blocks = (l: Lang): Block[] => {
  const zh = l === "zh";
  return [
    { h: zh ? "为什么做" : "Why", id: "why" },
    `${S.intro.before[l]}${zh ? "" : " "}${S.intro.count}${zh ? "" : " "}${S.intro.after[l]}`,
    ...S.findings.flatMap((f): Block[] => [
      { h: f.title[l], id: f.id },
      ...f.body.map((b) => b[l]),
      ...(FIGURES[f.id] ? [{ slot: FIGURES[f.id] }] : []),
      ...evidence(f.id, l),
    ]),
    { h: zh ? "能说到哪一步" : "How far this goes", id: "limits" },
    S.caveat[l],
    S.closing.statement[l],
    { h: zh ? "附录：怎样做的" : "Appendix: How it was done", id: "method" },
    ...S.method.steps.flatMap((m): Block[] => [{ h3: m.title[l] }, ...m.body.map((b) => b[l])]),
    { h: zh ? "附录：出处" : "Appendix: Sources", id: "sources" },
    zh ? "全部在 2026 年 12 月 23 日读取。括号里写明读到什么程度。" : "All were read on 23 December 2026; the brackets say how much of each.",
    { list: SOURCES.map((x) => `<a href="${x.url}" rel="noopener">${zh ? x.title_zh : x.title_en}</a>${zh ? "（" : " ("}${zh ? READ[x.how_read] ?? x.how_read : x.how_read}${zh ? "）" : ")"}`) },
  ];
};
const READ: Record<string, string> = {
  "full text, checked page by page": "全文，逐页核对",
  "news release only": "只有新闻稿",
  "full text": "全文",
  "web transcript": "网页实录",
  passages: "相关段落",
  "main text; supplement not read": "正文；补充材料没有读到",
  "re-analysed": "重算",
  "abstract only": "只有摘要",
  abstract: "摘要",
  table: "表格",
  "abstract and passages": "摘要和相关段落",
};
const report = (l: Lang): Analysis => ({
  title: S.title[l],
  dek: S.dek[l],
  date: l === "zh" ? "2026 年 12 月" : "December 2026",
  minutes: l === "zh" ? 9 : 11,
  blocks: blocks(l),
  notes: [],
});
export const yangtzeBan: Record<Lang, Analysis> = { zh: report("zh"), en: report("en") };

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
export const yangtzeBanLayout: Record<Lang, AnalysisLayout> = { zh: layout("zh"), en: layout("en") };
