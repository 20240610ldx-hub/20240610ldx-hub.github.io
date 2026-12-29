/** What the operators study's download page offers (data/downloads.ts). The CSV files are written by the
 *  study's export script from the same checked JSON the pages read. Counts are from publications of the
 *  United States government; estimates are cited from a paper, with intervals worked out here. */
import type { DownloadInfo } from "../downloads";

const base = "/data/research/switchboard-operators";
export const switchboardDownload: DownloadInfo = {
  intro: [
    {
      zh: "这里是研究用到的五张表：割接时在册的人各去了哪里，在岗的人十年后怎样，后来的年轻人做了什么，四种职业一百多年的人数，以及交换台在哪些地方。",
      en: "These are the five tables behind the study: what became of the people on the books when the dial came, where those at the board were ten years later, what the young women who came after did instead, more than a century of numbers in four occupations, and where the switchboards were.",
    },
    {
      zh: "人数来自美国劳工部、普查局和劳工统计局的出版物，另有一段国会证词。两张估计表取自 Feigenbaum 与 Gross 的论文，用的是 2021 年 7 月会议稿的数，区间和余数由本研究算出。全部资料读到 2026 年 12 月 29 日为止。",
      en: "The counts are from publications of the US Department of Labor, the Census Bureau and the Bureau of Labor Statistics, with one passage of testimony to Congress. The two tables of estimates cite the paper by Feigenbaum and Gross, using the figures in its conference draft of July 2021; the intervals and remainders were worked out here. Everything was read by 29 December 2026.",
    },
  ],
  files: [
    {
      path: `${base}/what_became_of_them.csv`,
      title: { zh: "割接以后的去向", en: "What became of them" },
      format: "CSV",
      about: { zh: "1930 年一座城市的 534 人，和 1949—1954 年两个州的数，共 24 行。", en: "The 534 people in one city in 1930, and two states in 1949–1954; 24 rows." },
      fields: [
        ["where_and_when, operators_before", { zh: "哪里、什么时候；割接前有多少接线员", en: "Where and when; operators before the change" }],
        ["kind", { zh: "regular 正式工，temporary 临时工，occasional 替班；工会的数没有分", en: "Regular, temporary or occasional; the union’s figures do not separate them" }],
        ["outcome, number", { zh: "去向和人数。not_accounted_for 是总数减去各项的差", en: "The outcome and the number. not_accounted_for is the total less the outcomes listed" }],
        ["source", { zh: "出处", en: "Source" }],
      ],
    },
    {
      path: `${base}/ten_years_later.csv`,
      title: { zh: "在岗的人，十年以后", en: "Those at the board, ten years later" },
      format: "CSV",
      about: { zh: "四个年龄组，各五种去向，与没有改自动的城市相差多少。", en: "Four age groups and five outcomes, as differences from cities that had not changed." },
      fields: [
        ["age_at_start", { zh: "起点年份的年龄；all 是全部", en: "Age in the starting year; all is everyone" }],
        ["outcome", { zh: "十年后的状态。同一年龄组五行相加为零", en: "State ten years later. The five rows of an age group sum to zero" }],
        ["difference_pp, low95, high95", { zh: "相差的百分点和 95% 区间；other_work_residual 是余数，没有区间", en: "Difference in percentage points and its 95% interval; other_work_residual is a remainder and has none" }],
      ],
    },
    {
      path: `${base}/those_who_came_after.csv`,
      title: { zh: "后来的人", en: "Those who came after" },
      format: "CSV",
      about: { zh: "割接以后，三个年龄组的年轻女性各做什么工作，比例变了多少。", en: "How the jobs of young women in three age groups shifted after the change to dial." },
      fields: [
        ["age", { zh: "年龄组", en: "Age group" }],
        ["base", { zh: "分母：share_of_those_working 是有工作的人，share_of_age_group 是这个年龄的全部人", en: "The denominator: those working, or everyone of that age" }],
        ["job, difference_pp, standard_error", { zh: "职业、相差的百分点、标准误；余数没有标准误", en: "Job, difference in percentage points and standard error; the remainder has none" }],
      ],
    },
    {
      path: `${base}/occupations.csv`,
      title: { zh: "四种职业的人数，1900—2025", en: "Four occupations, 1900–2025" },
      format: "CSV",
      about: { zh: "接线员、打字员、银行柜员、排字工，共 54 个数。", en: "Operators, typists, bank tellers and typesetters; 54 figures." },
      fields: [
        ["occupation, year, number", { zh: "职业、年份、人数（1999 年以后是雇主调查的岗位数）", en: "Occupation, year and number (jobs, in the employers’ survey from 1999)" }],
        ["segment", { zh: "A 普查 1900—1950，B 普查 1950—1970，C 人口调查，D 雇主调查，check 只用来核对", en: "A: census 1900–1950. B: census 1950–1970. C: household survey. D: employers’ survey. check: used only as a check" }],
        ["basis, source", { zh: "口径和出处", en: "Basis and source" }],
      ],
    },
    {
      path: `${base}/where_the_boards_were.csv`,
      title: { zh: "交换台在哪里，1910—1940", en: "Where the boards were, 1910–1940" },
      format: "CSV",
      about: { zh: "电话公司里和其他行业的接线员，四个普查年份。", en: "Operators inside the telephone companies and in other industries, in four census years." },
      fields: [
        ["telephone_companies_thousand, elsewhere_thousand", { zh: "千人", en: "Thousands" }],
        ["elsewhere_pct", { zh: "电话公司以外占多少，百分比", en: "Share outside the telephone companies, per cent" }],
      ],
    },
  ],
  steps: [
    {
      zh: "occupations.csv 只能在同一个 segment 里前后比。1999 年雇主调查的接线员比同期人口调查多出一倍上下，这是统计口径的差别，不是人数变了。",
      en: "In occupations.csv, compare years only within a segment. In 1999 the employers’ survey had about twice as many operators as the household survey of those years. That is a difference in how they count, not in how many there were.",
    },
    {
      zh: "三张关于人的表说的是不同的人，不要拿职业人数去推个人的去向，也不要把两张估计表相加。",
      en: "The three tables about people cover different people. Do not work out from the headcounts where anyone went, or add the two tables of estimates together.",
    },
    {
      zh: "1930 年的名单没有对照，只是一座城市的记录。两张估计表有对照，但只包括 10 万人以下的城市。",
      en: "The 1930 list is a record of one city with nothing to compare it to. The two tables of estimates have a comparison, but cover only cities of up to 100,000.",
    },
    {
      zh: "引用论文的估计时，请引原文，并核对正式发表版的表。",
      en: "To use the paper’s estimates, cite the paper, and check them against the tables in the published version.",
    },
  ],
  left: [
    { zh: "拨号电话比例的曲线。它是从论文的一张图上读出来的，有一两个百分点的误差；1930 年 32%、1940 年 60% 是论文正文里写明的。", en: "The curve of telephones with a dial. It was read off a figure in the paper and may be out by a point or two; the 32% for 1930 and 60% for 1940 are stated in the paper’s text." },
    { zh: "论文和报告的原文、扫描页和图。请按报告里的链接去找。", en: "The papers and reports themselves, with their scans and figures. Follow the links in the report." },
    { zh: "关于今天 AI 的研究数字。它们口径不同，列在报告的表 6 里，不宜合成一张数据表。", en: "Figures from the studies of AI today. They are on different bases; they are set out in Table 6 of the report and should not be merged into one data table." },
    { zh: "中国的话务员人数。没有查到全国的数。", en: "Numbers of operators in China. No national figure was found." },
  ],
  version: { zh: "第 1 版 · 2026 年 12 月 29 日", en: "Version 1 · 29 December 2026" },
  bibtex: `@misc{lee2026operators,
  author = {Lee, Dongxu},
  title  = {Where the operators went: when a job disappears, who is on the list},
  year   = {2026},
  note   = {Version 1. Sources read by 29 December 2026},
  url    = {https://20240610ldx-hub.github.io/en/research/switchboard-operators/download}
}`,
};
