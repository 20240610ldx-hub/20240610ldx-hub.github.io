/**
 * The study of the Soviet economy and its end. Numbers this study works out or copies from the tables it cites are in
 * soviet-collapse-data.json (written by the study's export script); the long text is data/analysis/soviet-collapse.ts.
 */
import type { Study } from "../research";
import D from "./soviet-collapse-data.json";

const R = D.maddison.ratio, at = (y: number) => R.sun_usa[R.years.indexOf(y)].toFixed(1);
const S = D.stagnation;

export const sovietCollapse: Study = {
  slug: "soviet-collapse",
  field: "social",
  topic: "development",
  date: "2026-12-31",
  cover: { scene: "gv-eras", tone: "peach" },
  coverLabel: {
    zh: "一根旗杆占满画面，红旗滑到了底部，一道白色箭头从滑轮一路指向下方。",
    en: "A great flagpole fills the picture; the red flag has slid to the foot, and a white arrow traces its way down from the pulley.",
  },
  pages: ["overview", "download"],
  title: {
    zh: "苏联为什么走到头：两种制度的长跑",
    en: "Why the Soviet line ran out: a long race between two systems",
  },
  dek: {
    zh: "一列追得很快的火车为什么慢下来，慢下来又为什么散了架。沿着增长核算、计划内部、钱袋子和联邦结构找原因，再用同一把尺子量两种制度。",
    en: "Why did a train that gained so fast slow down, and why did slowing turn into breaking up? The study looks in growth accounting, inside the plan, in the purse and in the federation, and then measures both systems with one ruler.",
  },
  period: { zh: "1928—2022 年", en: "1928–2022" },
  hero: [
    {
      text: {
        zh: `苏联人均产出对美国的比值，1928 年 ${at(1928)}%，1975 年到顶 ${at(1975)}%，1991 年 ${at(1991)}%。`,
        en: `Soviet output per head was ${at(1928)}% of the American level in 1928, peaked at ${at(1975)}% in 1975 and was ${at(1991)}% in 1991.`,
      },
      from: { zh: "发现 01 · 长跑", en: "Finding 01 · The race" },
    },
    {
      text: {
        zh: "同一组数据，换一个生产函数，“生产率崩溃”就变成了“资本越堆越不顶用”。",
        en: "Change the production function, keep the data, and a collapse of productivity becomes capital that no longer pays.",
      },
      from: { zh: "发现 02 · 放缓", en: "Finding 02 · The slowdown" },
    },
    {
      text: {
        zh: `1975—1989 年苏联人均年增 ${S.ussr.toFixed(2)}%，在 ${S.n} 个经济体里有 ${S.slower} 个比它慢，它们多数没有解体。`,
        en: `Soviet output per head grew ${S.ussr.toFixed(2)}% a year in 1975–89. Of ${S.n} other economies, ${S.slower} grew more slowly, and most did not break up.`,
      },
      from: { zh: "发现 04 · 停滞与解体", en: "Finding 04 · Stagnation" },
    },
    {
      text: {
        zh: "1989 年国家预算赤字占 GDP 的 8.5%，硬通货外债 540 亿美元，居民手里的钱越来越多，货架越来越空。",
        en: "By 1989 the state budget deficit was 8.5% of GDP, debt in convertible currency $54 billion, and households held ever more money for ever emptier shelves.",
      },
      from: { zh: "发现 05 · 钱袋子", en: "Finding 05 · The purse" },
    },
  ],
  intro: {
    before: { zh: "1975 到 1989 年，", en: "Between 1975 and 1989," },
    count: String(S.n),
    after: { zh: "个经济体里有六十多个增长得比苏联还慢。", en: "economies can be compared, and more than sixty of them grew more slowly than the Soviet one." },
    tail: { zh: "停滞很常见，解体很少见。", en: "Stagnation is common. Breaking up is not." },
  },
  dots: {
    caption: {
      zh: `每个点是一个经济体：1975—1989 年人均 GDP 增速比苏联慢的 ${S.slower} 个，和不慢于它的 ${S.n - S.slower} 个。`,
      en: `Each dot is an economy: the ${S.slower} that grew more slowly than the USSR in 1975–89 and the ${S.n - S.slower} that did not.`,
    },
    unit: "个",
    key: [
      { tone: "clay", label: { zh: "比苏联慢", en: "Slower than the USSR" } },
      { tone: "gray", label: { zh: "不慢于苏联", en: "Not slower" } },
    ],
    groups: [
      { code: { zh: "慢于苏联", en: "Slower" }, n: S.slower, tone: "clay" },
      { code: { zh: "不慢于苏联", en: "Not slower" }, n: S.n - S.slower, tone: "gray" },
    ],
  },
  findings: [
    {
      id: "race",
      more: "race",
      title: { zh: "追得快过，也只追到三分之一多一点", en: "It gained fast, and only got a little past a third" },
      deck: [],
      body: [
        {
          zh: `按 Maddison Project 2023，苏联人均 GDP 对美国的比值从 1928 年的 ${at(1928)}% 升到 1975 年的 ${at(1975)}%，之后回落。比值上升的同时，两国每人每年的差额一直在扩大。`,
          en: `On the Maddison Project 2023 figures, the ratio of Soviet to American GDP per head rose from ${at(1928)}% in 1928 to ${at(1975)}% in 1975 and then fell. All the while the gap in dollars per head kept widening.`,
        },
      ],
    },
    {
      id: "slowdown",
      more: "slowdown",
      title: { zh: "堆资本的回报掉得特别快", en: "Returns to piling up capital fell unusually fast" },
      deck: [],
      body: [
        {
          zh: "Easterly 与 Fischer 的估计：资本和劳动的替代弹性只有 0.37，资本深化很快就碰到递减回报，全要素生产率则大体稳定在每年 1% 左右。Allen 不同意，认为问题出在投资用错了地方。",
          en: "Easterly and Fischer put the elasticity of substitution between capital and labour at 0.37, so that deepening capital ran quickly into diminishing returns while productivity growth held at about 1% a year. Allen disagrees and blames misdirected investment.",
        },
      ],
    },
    {
      id: "plan",
      more: "plan",
      title: { zh: "指标、棘轮和不会倒闭的工厂", en: "Targets, the ratchet and factories that cannot fail" },
      deck: [],
      body: [
        {
          zh: "厂长对指标负责，超额完成明年就加码，亏损有国家兜底。三条合在一起，藏产能、囤物资和不顾买家都是理性的选择。",
          en: "A manager answers to the target, beating it raises next year's, and losses are covered by the state. Together these make hiding capacity, hoarding and ignoring the buyer the rational choice.",
        },
      ],
    },
    {
      id: "not-collapse",
      more: "stagnation",
      title: { zh: "停滞本身解释不了解体", en: "Stagnation alone does not explain the break-up" },
      deck: [],
      body: [
        {
          zh: `1975—1989 年有 ${S.slower} 个经济体比苏联更慢，大部分国家没有因此消失。要解释解体，还要找只属于这套体制和这个联邦的东西。`,
          en: `In 1975–89, ${S.slower} economies grew more slowly than the Soviet one, and most states did not disappear. Explaining the break-up needs something particular to this system and this federation.`,
        },
      ],
    },
    {
      id: "purse",
      more: "purse",
      title: { zh: "1985 年以后，钱袋子先破了", en: "After 1985 the purse gave way first" },
      deck: [],
      body: [
        {
          zh: "油价下跌、税收流失、补贴膨胀和放权不放价叠在一起：预算赤字从 1985 年的 2.4% 升到 1989 年的 8.5%，超额流动性估计约 2500 亿卢布。",
          en: "A fall in the oil price, a shrinking tax take, rising subsidies and freedom for enterprises without free prices took the deficit from 2.4% of GDP in 1985 to 8.5% in 1989, with excess money balances estimated at about 250 billion roubles.",
        },
      ],
    },
    {
      id: "union",
      more: "union",
      title: { zh: "现成的分界线：十五个共和国", en: "Ready-made dividing lines: fifteen republics" },
      deck: [],
      body: [
        {
          zh: "联盟按民族分成共和国，各有议会和宪法上的退出权。1991 年 3 月公投中 76.4% 赞成保留联盟，九个月后联盟不存在了。",
          en: "The union was divided into republics by nationality, each with a parliament and a constitutional right to leave. In the referendum of March 1991, 76.4% voted to keep the union; nine months later it was gone.",
        },
      ],
    },
    {
      id: "china",
      more: "china",
      title: { zh: "另一列车：起点、顺序和组织都不同", en: "The other train: different start, sequence and organisation" },
      deck: [],
      body: [
        {
          zh: "中国改革时还有大量劳动力在农村，先放开边缘，用双轨制保住原有利益；苏联的经济按部委纵向切分，计划松了价格没动。今天的软预算、指标考核、投资回报和人口，仍要按同一把尺子看。",
          en: "China reformed with most of its workers still on the land, freed the margins first and kept earlier interests whole with a dual track; the Soviet economy was cut into ministries, loosened the plan and held prices. Soft budgets, targets, returns on investment and population still need the same ruler today.",
        },
      ],
    },
  ],
  method: {
    lead: {
      zh: "长期收入用 Maddison Project 2023；增长核算取 Easterly 与 Fischer（1995）的表格并复算；1985—1990 年的财政、货币和国际收支取四个国际机构 1990 年的联合研究；制度和改革部分依据美国国会图书馆的苏联国别研究与公开发表的论文。",
      en: "Long-run incomes come from the Maddison Project 2023; growth accounting from the tables of Easterly and Fischer (1995), recomputed; the budget, money and balance of payments of 1985–90 from the joint study of four international institutions of 1990; institutions and reforms from the Library of Congress country study and published papers.",
    },
    steps: [],
  },
  caveat: {
    zh: "苏联数据有系统性偏差，西方估计之间也不一致；Maddison 的购买力平价序列是一种换算，不是当年的市场价格。交互里的模拟（计划员、考核指标、棘轮、软预算）是为讲清机制而造的简化模型，不是对某家工厂或某一年的复原。书中的笑话用作假设来检验，不作证据。",
    en: "Soviet statistics were biased and Western estimates disagree with one another; the Maddison purchasing-power series is a conversion, not the prices of the day. The simulations (planner, targets, ratchet, soft budget) are simplified models built to show a mechanism, not reconstructions of any factory or year. The jokes are treated as hypotheses to be tested and never as evidence.",
  },
  avail: {
    line: {
      zh: "研究用到的数表和交互里的模型参数都可以下载，逐项核对。",
      en: "The tables used and the parameters of the interactive models can all be downloaded and checked.",
    },
  },
  closing: {
    statement: {
      zh: "停滞很常见；把停滞变成解体的，是一个只能靠指令运转的经济和一个现成可以拆开的联邦。",
      en: "Stagnation is common. What turned it into a break-up was an economy that could run only on orders and a federation that came with the seams already drawn.",
    },
    links: [],
  },
};
