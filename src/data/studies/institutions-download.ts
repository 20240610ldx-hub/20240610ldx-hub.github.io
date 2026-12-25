/** What the "necessity and chance" study's download page offers (data/downloads.ts). The files are
 *  results only: the yearly country data behind them belong to their makers and are linked, not copied. */
import type { DownloadInfo } from "../downloads";
import type { L } from "../research";
import D from "./institutions-data.json";

const base = "/data/research/necessity-and-chance";
const variant: [string, L] = [
  "variant",
  {
    zh: "算法：main 主结果；poly 换选举民主指数；admin 换行政公正得分；big 去掉人口不足 100 万的；nooil 去掉石油出口国；pwt11 换 Penn World Table 11.0；shift5 起始年挪五年；from1960 从 1960 年起",
    en: "Version: main; poly, electoral-democracy score; admin, impartial-administration score; big, without populations under a million; nooil, without oil exporters; pwt11, Penn World Table 11.0; shift5, starting years moved by five; from1960, starting in 1960",
  },
];
const range: L = { zh: "95% 区间的两端", en: "Ends of the 95% interval" };

export const institutionsDownload: DownloadInfo = {
  intro: [
    {
      zh: `这里是研究的结果表：${D.countries} 个国家和地区、八种算法，每种算法下的预测误差、配对胜率、下跌的比例和区间。报告里的统计图和表都可以在这里找到对应的行。`,
      en: `These are the study's result tables: ${D.countries} countries and territories, eight versions of the calculation, and for each the prediction errors, the outcome of the pairs, the share of falls and their intervals. Every statistical chart and table in the report has its rows here.`,
    },
    {
      zh: "各国逐年的收入和得分不在这里。它们属于原来的编者，可以从各自的网站免费下载，链接在报告末尾。概览页的布和几对国家的比值，用的就是那里的逐年收入。",
      en: "The yearly incomes and scores of single countries are not here. They belong to those who compiled them and can be had free from their own sites, linked at the end of the report. The cloth on the overview page and the ratios of the named pairs are drawn from those yearly incomes.",
    },
  ],
  files: [
    {
      path: `${base}/horizon.csv`,
      title: { zh: "多知道一样，猜得更准多少", en: "How much one more thing helps" },
      format: "CSV",
      about: { zh: "每种算法、每个年数一行。", en: "One row to a version and a distance in years." },
      fields: [
        variant,
        ["years_ahead", { zh: "往前看多少年", en: "Years looked ahead" }],
        ["windows, observations, countries", { zh: "窗口数、观测数、国家数", en: "Number of windows, observations and countries" }],
        ["rmse_income, rmse_income_and_score", { zh: "只用起点收入、再加得分时的均方根误差，单位是每年百分点", en: "Root mean square error with starting income alone, and with the score added, in percentage points a year" }],
        ["gain_score_pct, gain_score_lo, gain_score_hi", { zh: "加上得分后误差减少多少（%）及 95% 区间", en: "Fall in the error from adding the score (%), with its 95% interval" }],
        ["gain_school_pct, gain_school_lo, gain_school_hi", { zh: "加上受教育年限后误差减少多少（%）及 95% 区间；只算有教育数据的国家", en: "The same for years of schooling, over the countries that have them" }],
      ],
    },
    {
      path: `${base}/pairs.csv`,
      title: { zh: "起点相近的配对", en: "Pairs that started level" },
      format: "CSV",
      about: { zh: "起点收入相差 10% 以内的两国，过若干年后谁领先。", en: "Which of two countries that began within 10% of each other is ahead some years later." },
      fields: [
        variant,
        ["years_later, pairs", { zh: "过了多少年，配对数", en: "Years later, and the number of pairs" }],
        ["higher_score_ahead_pct, lo, hi", { zh: "得分高的一方领先的比例（%）及区间", en: "Share in which the higher scorer is ahead (%), with its interval" }],
        ["top_third_gap_pct, top_lo, top_hi", { zh: "只看得分差最大的三分之一配对", en: "The same for the third of pairs with the widest gap in scores" }],
        ["median_ratio", { zh: "得分高的一方与低的一方收入之比，中位数", en: "Median income ratio, higher scorer to lower" }],
        ["twofold_apart_pct", { zh: "相差一倍以上的配对（%）", en: "Pairs more than twofold apart (%)" }],
      ],
    },
    {
      path: `${base}/decades.csv`,
      title: { zh: "跌与冲", en: "Falls and spurts" },
      format: "CSV",
      about: { zh: "按每个十年开始时的得分分成三组。", en: "Countries in three groups by their score at the start of each decade." },
      fields: [
        variant,
        ["score_third, decades", { zh: "得分组：low、middle、high；十年的个数", en: "Group by score, and the number of decades in it" }],
        ["fell_pct, fell_lo, fell_hi", { zh: "人均收入下降的十年（%）及区间", en: "Decades in which income per head fell (%), with the interval" }],
        ["over5_pct, over5_lo, over5_hi", { zh: "年均增长超过 5% 的十年（%）及区间", en: "Decades of growth above 5% a year (%), with the interval" }],
        ["mean_growth, sd_growth", { zh: "年均增长的平均与标准差（%）", en: "Mean and standard deviation of growth a year (%)" }],
      ],
    },
    {
      path: `${base}/persistence.csv`,
      title: { zh: "相邻两个十年", en: "Neighbouring decades" },
      format: "CSV",
      about: { zh: "前后两个十年增长率的相关。", en: "Correlation of growth in one decade and the next." },
      fields: [
        variant,
        ["first_decade, next_decade, countries", { zh: "前一个十年，后一个十年，国家数", en: "The two decades, and the number of countries" }],
        ["correlation, lo, hi", { zh: "相关系数及 95% 区间", en: "Correlation, with its 95% interval" }],
        ["rank_correlation", { zh: "按名次算的相关", en: "Correlation of ranks" }],
      ],
    },
    {
      path: `${base}/countries.csv`,
      title: { zh: "每根经线的七个十年", en: "Seven decades of every thread" },
      format: "CSV",
      about: { zh: "每个国家或地区一行：七个十年各自的增长和名次。由 Maddison Project Database 2023（CC BY 4.0）算出。", en: "One row to a country or territory: growth and rank in each of seven decades. Worked out from the Maddison Project Database 2023 (CC BY 4.0)." },
      fields: [
        ["iso, name_zh, name_en", { zh: "三位代码与中英文名称", en: "Three-letter code, and the name in Chinese and English" }],
        ["growth_1950s … growth_2010s", { zh: "该十年人均 GDP 的年均增长（%）", en: "Growth of GDP per head over the decade, % a year" }],
        ["rank_1950s … rank_2010s", { zh: "该十年的增长名次，1 为最快", en: "Rank by growth in the decade, 1 being the fastest" }],
        ["decades_fell", { zh: "人均收入下降过几个十年", en: "Number of decades that ended with lower income per head" }],
      ],
    },
    {
      path: `${base}/direction.csv`,
      title: { zh: "哪个预告哪个", en: "Which foretells which" },
      format: "CSV",
      about: { zh: "收入预告得分的变化，与得分预告增长，两个方向各算一遍。这项检验是看过主结果以后加的。", en: "Income as a guide to changes in the score, and the score as a guide to growth. This test was added after the main result was known." },
      fields: [
        ["score, sample", { zh: "得分：rule_of_law 法治，electoral_democracy 选举民主；样本：all 全部，nooil 去掉石油出口国", en: "Score: rule of law or electoral democracy; sample: all, or without oil exporters" }],
        ["years_ahead", { zh: "往前看多少年", en: "Years looked ahead" }],
        ["income_to_score_change_pct, lo, hi", { zh: "知道收入后，猜得分变化的误差减少多少（%）及区间", en: "Fall in the error in guessing the change in the score once income is known (%), with its interval" }],
        ["score_to_growth_pct, g_lo, g_hi", { zh: "知道得分后，猜增长的误差减少多少（%）及区间", en: "Fall in the error in guessing growth once the score is known (%), with its interval" }],
      ],
    },
  ],
  steps: [
    { zh: "先看 variant 为 main 的行，那是事先定好的主结果；其余七种用来看它稳不稳。", en: "Read the rows marked main first: they are the result fixed beforehand. The other seven show how steady it is." },
    { zh: "区间包含 0（配对是 50）的，不要当作有差别。", en: "Where an interval includes 0, or 50 for the pairs, do not read a difference into it." },
    { zh: "pwt11 的 70 年一行只有一个窗口、配对很少，不宜单独引用。", en: "The seventy-year rows of pwt11 rest on one window and few pairs, and are best not quoted alone." },
  ],
  left: [
    { zh: "各国逐年的收入、得分和教育数据：请从原处下载。", en: `Yearly income, scores and schooling by country: please take them from their sources.` },
    { zh: `没有逐年数据的国家：1950 年以后缺年份的不在 ${D.countries} 个之内，朝鲜和俄罗斯以外的前苏联加盟国因此没有进入。`, en: `Countries without yearly data: those missing any year after 1950 are not among the ${D.countries}, which leaves out North Korea and the former Soviet republics other than Russia.` },
    { zh: "AI 一节：那里只有论点和别人的研究，没有本研究自己的数据。", en: "The section on AI: it holds arguments and other people's findings, and no data of this study's own." },
  ],
  version: { zh: "第 1 版 · 2026 年 12 月 23 日", en: "Version 1 · 23 December 2026" },
  bibtex: `@misc{lee2026necessity,
  author = {Lee, Dongxu},
  title  = {Necessity and chance in the fortunes of nations, 1950--2020},
  year   = {2026},
  note   = {Version 1, 23 December 2026},
  url    = {https://20240610ldx-hub.github.io/en/research/necessity-and-chance/download}
}`,
};
