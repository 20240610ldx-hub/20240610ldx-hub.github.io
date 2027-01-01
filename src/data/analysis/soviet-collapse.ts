/**
 * The Soviet study's long report. Figure places (slots): guess, levels, elasticity, planner, nails, ratchet, bailout,
 * stagnation, life, grain, budget, oil, republics, weights, ruler, sequence, defence, court. The numbers this study works
 * out are read from soviet-collapse-data.json; other people's figures are written in the text with a footnote.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import { zhBlocks, zhNotes } from "./soviet-collapse-zh";
import { enBlocks, enNotes } from "./soviet-collapse-en";

const zh: Analysis = {
  title: "苏联为什么走到头：两种制度的长跑",
  dek: "一列追得很快的火车为什么慢下来，慢下来又为什么散了架。从增长核算、计划内部、钱袋子和联邦结构找原因，再用同一把尺子量两种制度，最后看中国走了哪条不同的路。",
  date: "2026 年 12 月",
  minutes: 40,
  blocks: zhBlocks,
  notes: zhNotes,
};
const en: Analysis = {
  title: "Why the Soviet line ran out: a long race between two systems",
  dek: "Why did a train that gained so fast slow down, and why did slowing turn into breaking up? The study looks in growth accounting, inside the plan, in the purse and in the federation, measures both systems with one ruler, and ends with the different road China took.",
  date: "December 2026",
  minutes: 48,
  blocks: enBlocks,
  notes: enNotes,
};
export const sovietCollapse: Record<Lang, Analysis> = { zh, en };

const section = (id: string, h: string, kicker?: string) => ({ id, h, kicker });
export const sovietCollapseLayout: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    patterns: [
      "<b>追得快过，停在了半路。</b>苏联对美国的人均产出比值在 1975 年到顶，此后回落；顶点有多高，下面第一张图先请你画。",
      "<b>停滞很常见。</b>1975—1989 年，142 个经济体里有 65 个人均增速比苏联还慢，多数国家并没有解体。",
      "<b>慢下来是资本不再顶用。</b>按弹性 0.37 的估计，生产率增速基本没变，增长放缓来自资本的递减回报；这一估计有争议。",
      "<b>钱袋子先破。</b>1985—89 年预算赤字从 2.4% 到 8.5%，油价下跌和放权不放价叠在一起。",
      "<b>现成的裂缝。</b>十五个共和国各有议会和宪法退出权，相互依赖靠中央指令维持。",
    ],
    setupPlacement: "back",
    setupTitle: "先说好怎么量",
    setup: [
      "苏联的统计不能直接用：官方增速系统性偏高，西方研究者之间也不一致。本研究的做法是：长期收入用 Maddison Project 2023 的购买力平价序列；增长核算直接取 Easterly 与 Fischer（1995）整理的几套估计，并用他们给出的参数复算；财政、货币和国际收支用 IMF、世界银行、OECD 与欧洲复兴开发银行 1990 年的联合研究——这是在苏联解体之前、用苏联官方提供的数据写成的。",
      "本研究自己算出来的数（比值、增速排名、反事实）附数表下载；凡是抄自别人的数，脚注里写出处。交互里的工厂、棘轮和救助，是为讲清机制造的简化模型，不是史料。",
      { note: "文中把“事实”（可核对的记录和数字）、“估计”（依赖模型或口径的推算）和“判断”（本文的看法）分开说。判断一律用“本文认为”开头。", title: "三种话分开说" },
    ],
    findings: [
      { id: "race", kicker: "长跑", h: "追了半个世纪，它到底追到了哪里" },
      { id: "start", kicker: "起点", h: "一次退却，一次急转弯：后来的毛病从第一天就在" },
      { id: "slowdown", kicker: "放缓", h: "同一组数字，换一个生产函数，“生产率崩溃”就变成了“资本越堆越不顶用”" },
      { id: "plan", kicker: "计划内部", h: "指标、棘轮和不会倒闭的工厂：藏产能、囤物资都是理性的" },
      { id: "compute", kicker: "算力", h: "算得过来吗：苏联的电脑网络倒在信息和权力上" },
      { id: "reforms", kicker: "改革", h: "修了又修：价格不放、亏损兜底，每一轮都回到原地" },
      { id: "stagnation", kicker: "停滞与解体", h: "停滞很常见，解体很少见；慢下来解释不了散架" },
      { id: "farm", kicker: "农业", h: "土地最多的国家要买粮：投资越堆越多，餐桌没有跟上" },
      { id: "survivors", kicker: "没有散的", h: "经济更惨的几个国家为什么没有散" },
      { id: "purse", kicker: "钱袋子", h: "1985 年以后，财政、货币和外汇一起失控" },
      { id: "endgame", kicker: "终局", h: "1990—1991：钱没了，货没了，权也没了" },
      { id: "union", kicker: "联邦", h: "十五个共和国：危机找到了现成的分界线" },
      { id: "weigh", kicker: "几种解释", h: "五种解释各管一段，单拿哪一个都不够" },
      { id: "ruler", kicker: "同一把尺子", h: "拿同一把尺子量两种制度，差距的大小取决于量什么" },
      { id: "after-ussr", kicker: "分岔", h: "解体之后：同一个起点，很不同的结局" },
      { id: "china", kicker: "通向中国", h: "另一列车：起点、顺序、价格、结构和外部条件" },
      { id: "court", kicker: "笑话法庭", h: "笑话抓现象很准，量分寸很差" },
    ],
    after: ["limits"],
    afterMeta: { limits: { kicker: "局限", h: "这项研究不能说明什么" } },
    appendix: ["sources", "appendix"],
    authors: [
      "研究设计、数据核对、建模与写作：Dongxu Lee。",
      "长期收入数据来自 Maddison Project Database（Bolt 与 van Zanden），按 CC BY 4.0 使用。笑话来自解密文件与公开著作，用作待检验的说法。",
    ],
  },
  en: {
    intro: "why",
    patterns: [
      "<b>It gained fast and stopped half way.</b> The ratio of Soviet to American output per head peaked in 1975 and then slid; the first figure below asks you to draw how high it got.",
      "<b>Stagnation is ordinary.</b> In 1975–89, 65 of 142 economies grew more slowly per head than the Soviet one, and most states did not break up.",
      "<b>The slowdown is capital that no longer paid.</b> On an estimate with elasticity 0.37, productivity growth hardly changed and diminishing returns did the work; the estimate is disputed.",
      "<b>The purse gave way first.</b> The deficit went from 2.4% of GDP in 1985 to 8.5% in 1989 as the oil price fell and enterprises were freed without prices.",
      "<b>Seams already drawn.</b> Fifteen republics had parliaments and a right to leave, and depended on one another through central orders.",
    ],
    setupPlacement: "back",
    setupTitle: "How we measured",
    setup: [
      "Soviet statistics cannot be taken as they stand: official growth was systematically high, and Western scholars disagreed with one another. Long-run incomes here are the purchasing-power series of the Maddison Project 2023; growth accounting takes the estimates assembled by Easterly and Fischer (1995) and recomputes them with their own parameters; budget, money and balance of payments come from the 1990 joint study of the IMF, World Bank, OECD and EBRD, written before the break-up from data the Soviet authorities supplied.",
      "Numbers this study computed itself (the ratios, the growth ranking, the counterfactual) come with tables to download; numbers taken from others are footnoted. The factory, ratchet and bailout in the interactive figures are simplified models built to show a mechanism, not records.",
      { note: "Facts (records and figures that can be checked), estimates (which depend on a model or a basis) and judgments (this study’s view) are kept apart. Judgments begin with “this study’s view is”.", title: "Three kinds of statement" },
    ],
    findings: [
      { id: "race", kicker: "The race", h: "After half a century of chasing, how close did it get?" },
      { id: "start", kicker: "The start", h: "One retreat, one sharp turn: the later ailments were there from the first day" },
      { id: "slowdown", kicker: "Slowing", h: "The same figures, another production function, and a collapse of productivity becomes capital that no longer paid" },
      { id: "plan", kicker: "Inside the plan", h: "Targets, the ratchet and factories that cannot fail: hiding and hoarding were rational" },
      { id: "compute", kicker: "Computing", h: "Could it be computed? The Soviet computer network foundered on information and power" },
      { id: "reforms", kicker: "Reform", h: "Mended again and again: prices held, losses covered, and back to the start" },
      { id: "stagnation", kicker: "Stagnation", h: "Stagnation is ordinary and break-up rare; slowing does not explain falling apart" },
      { id: "farm", kicker: "Farming", h: "The most farmland and still buying grain: investment piled up and the table did not follow" },
      { id: "survivors", kicker: "Still standing", h: "Why states with worse economies did not fall" },
      { id: "purse", kicker: "The purse", h: "After 1985 the budget, the money and the foreign currency ran out of control together" },
      { id: "endgame", kicker: "Endgame", h: "1990–91: no money, no goods, no power" },
      { id: "union", kicker: "Federation", h: "Fifteen republics: the crisis found its dividing lines ready-made" },
      { id: "weigh", kicker: "Explanations", h: "Five explanations, each covering part of the story and none all of it" },
      { id: "ruler", kicker: "One ruler", h: "Measure both systems with one ruler and the gap depends on what you measure" },
      { id: "after-ussr", kicker: "Divergence", h: "After the break-up: one starting point, very different ends" },
      { id: "china", kicker: "Toward China", h: "The other train: starting point, sequence, prices, structure and the world outside" },
      { id: "court", kicker: "The joke court", h: "Jokes catch the thing and miss the size" },
    ],
    after: ["limits"],
    afterMeta: { limits: { kicker: "Limits", h: "What this study cannot show" } },
    appendix: ["sources", "appendix"],
    authors: [
      "Study design, checking, modelling and writing: Dongxu Lee.",
      "Long-run incomes are from the Maddison Project Database (Bolt and van Zanden), used under CC BY 4.0. The jokes are from declassified documents and published work and are treated as claims to be tested.",
    ],
  },
};
export type { Block };
