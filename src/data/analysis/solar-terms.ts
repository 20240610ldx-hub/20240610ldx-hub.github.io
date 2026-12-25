/**
 * The report of the solar terms study. Its sentences are the approved ones in studies/solar-terms.ts,
 * laid out in the order of a long report and not rewritten here: the findings with the old texts they
 * are set against, the first half of the method before them and the second half in the appendix.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import { solarTerms as s } from "../studies/solar-terms";

/** the figure a finding carries, and the paragraph it follows */
const FIGURES: Record<string, { slot: string; after: number }> = {
  thaw: { slot: "thaw", after: 2 },
  "spring-and-autumn": { slot: "shift", after: 1 },
  frost: { slot: "frost", after: 1 },
  wuhan: { slot: "move", after: 2 },
};
const [dates, names, stations, warming] = s.method.steps;
const a = (href: string, text: string) => `<a href="${href}" rel="noopener">${text}</a>`;
const MPI = "https://www.mpiwg-berlin.mpg.de/feature-story/chinese-maps-cosmographs", HUAINAN = "https://zh.wikisource.org/zh-hans/淮南子/天文訓";
/** what the drawing at the head of the page is made after; not part of the study's own text */
const board = {
  title: { zh: "关于这只盘", en: "About the board" },
  body: [
    {
      zh: `页首的盘仿的是汉代的式盘：圆板叠在方板上，圆的是天，方的是地，古人用它推算时日。参照的是安徽阜阳双古堆汝阴侯墓出土的一件${a(MPI, "漆木六壬式盘")}，那座墓在公元前 165 年封上，方盘边长 13.5 厘米，圆盘直径不到 10 厘米。这里只取它的形制和大致比例，文字、纹样和残损都是重画的，不是复原。`,
      en: `The board at the head of the page is drawn after the diviners' boards of the Han, a round plate laid on a square one, the round for heaven and the square for earth, with which days and hours were reckoned. The one it follows is ${a(MPI, "a lacquered liuren board")} from the tomb of the Marquis of Ruyin at Shuanggudui, Fuyang, sealed in 165 BC; its square plate is 13.5 cm across and its round one just under 10 cm. Only the form and the rough proportions come from it. The lettering, the ornament and the wear are drawn anew, and this is no reconstruction.`,
    },
    {
      zh: `二十四节气的方位照${a(HUAINAN, "《淮南子·天文训》")}：斗柄指着子是冬至，每过十五天挪一格，绕一圈是一年。原物的北斗直接画在天盘上，这里把它抬成一只单独转的小盘；天盘边上的一圈小孔、槽里的骨片和金片，也是为这项研究加的。`,
      en: `The places of the terms follow ${a(HUAINAN, "the Huainanzi, “Tianwen”")}: the Dipper's handle points to zi, due north, at the winter solstice and moves on one place every fifteen days, once round in a year. On the original the Dipper is painted straight on the plate of heaven; here it is raised on a small plate that turns by itself. The ring of pits on the rim and the slips of bone and gilt in the channel were also added for this study.`,
    },
  ],
};
const PARTS = { stations, warming, board };

const blocks = (lang: Lang): Block[] => [
  { h: lang === "zh" ? "要查什么" : "What is being checked", id: "why" },
  `${s.intro.before[lang]}${lang === "zh" ? "" : " "}${s.intro.count}${lang === "zh" ? "" : " "}${s.intro.after[lang]}`,
  ...s.findings.flatMap((f): Block[] => {
    const at = FIGURES[f.id], body: Block[] = f.body.map((p) => p[lang]);
    if (at) body.splice(at.after, 0, { slot: at.slot });
    return [{ h: f.title[lang], id: f.id }, ...f.deck.map((d) => ({ quote: d.quote[lang], by: d.source[lang] })), ...body];
  }),
  ...Object.entries(PARTS).flatMap(([id, m]): Block[] => [{ h: m.title[lang], id }, ...m.body.map((p) => p[lang])]),
];
const analysis = (lang: Lang): Analysis => ({
  title: s.title[lang],
  dek: s.dek[lang],
  date: lang === "zh" ? "2026 年 12 月" : "December 2026",
  minutes: lang === "zh" ? 7 : 8,
  blocks: blocks(lang),
  notes: [],
});
export const solarTermsReport: Record<Lang, Analysis> = { zh: analysis("zh"), en: analysis("en") };

const layout = (lang: Lang): AnalysisLayout => ({
  intro: "why",
  patterns: s.hero.map((h) => h.text[lang]),
  setup: [s.method.lead[lang], ...[dates, names].flatMap((m): Block[] => [{ h3: m.title[lang] }, ...m.body.map((p) => p[lang])])],
  findings: s.findings.map((f) => ({ id: f.id, h: f.title[lang] })),
  after: [],
  appendix: Object.keys(PARTS),
  authors: [
    lang === "zh"
      ? "选题与取舍：Dongxu Lee。资料查找、计算与初稿借助了 AI 助手，文中的判断由作者负责。"
      : "Topic and choices: Dongxu Lee. An AI assistant helped with the search for sources, the calculations and the first draft; the judgements are the author's own.",
  ],
});
export const solarTermsLayout: Record<Lang, AnalysisLayout> = { zh: layout("zh"), en: layout("en") };
