/** What the Soviet study's download page offers (data/downloads.ts). The CSV files are written by the study's export
 *  script from the same JSON the pages read. */
import type { DownloadInfo } from "../downloads";

const base = "/data/research/soviet-collapse";
export const sovietCollapseDownload: DownloadInfo = {
  intro: [
    {
      zh: "这里是研究里用到的数表：长期人均 GDP、1975—1989 年各经济体增速、增长核算与模型参数、1985—1990 年的财政货币与外贸、各共和国的数据、军费估计、粮食与油价、预期寿命与膳食，以及本研究自己算的对照数。",
      en: "The tables behind the study: long-run GDP per head, growth of every economy in 1975–89, growth accounting and model parameters, budget, money and trade in 1985–90, figures for the republics, estimates of defence spending, grain and the oil price, life expectancy and diet, and the comparisons this study worked out itself.",
    },
    {
      zh: "长期收入来自 Maddison Project Database 2023（CC BY 4.0）；预期寿命、热量与肉类来自 Our World in Data 整理的联合国与粮农组织数据；粮食来自美国农业部 PSD 数据库；油价来自圣路易斯联储 FRED。其余抄自文中列出的论文和报告。",
      en: "Long-run incomes are from the Maddison Project Database 2023 (CC BY 4.0); life expectancy, calories and meat from Our World in Data’s editions of UN and FAO data; grain from the USDA PSD database; oil prices from FRED at the St. Louis Fed. The rest is copied from the papers and reports named in the text.",
    },
  ],
  files: [
    {
      path: `${base}/gdp_per_head.csv`,
      title: { zh: "长期人均 GDP，1928—2022", en: "GDP per head, 1928–2022" },
      format: "CSV",
      about: { zh: "苏联、美国、西欧（16 国人口加权，自算）、日本、德国、中国、俄罗斯，2011 年美元；苏联对美国的比值算到 1991 年。", en: "USSR, USA, Western Europe (16 countries weighted by population, computed here), Japan, Germany, China and Russia in 2011 dollars; the Soviet–American ratio runs to 1991." },
      fields: [
        ["year", { zh: "年份", en: "Year" }],
        ["ussr … russia", { zh: "人均 GDP，2011 年美元；空格表示数据库没有", en: "GDP per head in 2011 dollars; empty where the database has none" }],
        ["ussr_as_pct_of_usa", { zh: "苏联为美国的百分之几", en: "Soviet level as a percentage of the American" }],
      ],
    },
    {
      path: `${base}/growth_1975_1989.csv`,
      title: { zh: "1975—1989 年各经济体人均增速", en: "Growth per head of every economy, 1975–89" },
      format: "CSV",
      about: { zh: "142 个经济体加苏联，末行是苏联。已解体的三个联邦的继承国不单列。", en: "142 economies and the USSR in the last row. Successor states of the three broken federations are left out." },
      fields: [
        ["iso3, name", { zh: "代码与名称（沿用数据库）", en: "Code and name, as in the database" }],
        ["gdp_per_head_1975, gdp_per_head_1989", { zh: "两端的水平，2011 年美元", en: "Levels at both ends, 2011 dollars" }],
        ["annual_growth_pct", { zh: "两端点之间的年均增速", en: "Annual rate between the two end points" }],
      ],
    },
    {
      path: `${base}/growth_accounting.csv`,
      title: { zh: "增长核算与计划员模型参数", en: "Growth accounting and the planner model" },
      format: "CSV",
      about: { zh: "Easterly 与 Fischer 表 1、4、5，以及交互模型用的 CES 参数。", en: "Tables 1, 4 and 5 of Easterly and Fischer and the CES parameters of the interactive model." },
      fields: [
        ["source", { zh: "出自哪张表", en: "Which table" }],
        ["period_or_item, series, value", { zh: "时期、序列、数值（百分比或参数）", en: "Period, series and value (per cent or parameter)" }],
      ],
    },
    {
      path: `${base}/budget_money_trade_1985_1990.csv`,
      title: { zh: "财政、货币与国际收支，1985—1990", en: "Budget, money and balance of payments, 1985–90" },
      format: "CSV",
      about: { zh: "IMF 等四机构 1990 年联合研究摘要本的表 2、表 3 和附表 I、II。", en: "Tables 2 and 3 and Appendix Tables I and II of the summary of the 1990 study by the IMF and three other institutions." },
      fields: [
        ["table", { zh: "原表与单位", en: "Source table and unit" }],
        ["item", { zh: "项目名", en: "Item" }],
        ["year, column_as_printed, value", { zh: "年份、原表列名、数值；1990 年是计划或预测值", en: "Year, column heading as printed and value; 1990 figures are plan or projection" }],
      ],
    },
    {
      path: `${base}/republics.csv`,
      title: { zh: "十五个加盟共和国", en: "The fifteen republics" },
      format: "CSV",
      about: { zh: "人口、产出、预算留成、区际调拨与对外出口占比，出自同一研究的附表 III。", en: "Population, output, retained budget revenue, deliveries to other republics and exports abroad, from Appendix Table III of the same study." },
      fields: [
        ["pop_pct_1989 … exports_abroad_pct_nmp", { zh: "均为百分比；RSFSR 农业份额原表印作 18.0，按全表合计应为 48.0，已改正", en: "All percentages; the RSFSR share of agriculture is printed as 18.0 and is 48.0 to add up, which is corrected here" }],
      ],
    },
    {
      path: `${base}/defence_share_estimates.csv`,
      title: { zh: "苏联军费占 GDP 的几种估计", en: "Estimates of the Soviet defence burden" },
      format: "CSV",
      about: { zh: "Easterly 与 Fischer 表 3 汇总的 Ofer、Brada 与 Graves、Steinberg 三组估计。", en: "The estimates of Ofer, Brada and Graves, and Steinberg as brought together in Table 3 of Easterly and Fischer." },
      fields: [["year, ofer_1987 … steinberg_1990", { zh: "占 GDP 百分比；空格表示该研究没有给", en: "Per cent of GDP; empty where the study gives none" }]],
    },
    {
      path: `${base}/grain_and_oil.csv`,
      title: { zh: "粮食产量、进口与油价", en: "Grain output, imports and the oil price" },
      format: "CSV",
      about: { zh: "粮食两列到 1986 年为止（之后数据库只分列继承国，进口含相互调运，未相加）；油价为 WTI 现货年均价，按美国 CPI 折成 1990 年美元。", en: "The grain columns end in 1986: later the database reports only successor states, whose imports include trade among themselves, so they are not added up. The oil price is the annual mean WTI spot price in 1990 dollars by the US CPI." },
      fields: [
        ["grain_production_mt, grain_imports_mt", { zh: "百万吨，市场年度", en: "Million tonnes, marketing year" }],
        ["oil_price_usd1990, oil_price_nominal", { zh: "美元一桶", en: "Dollars a barrel" }],
      ],
    },
    {
      path: `${base}/life_and_food.csv`,
      title: { zh: "预期寿命、热量与肉类，1950—2000", en: "Life expectancy, calories and meat, 1950–2000" },
      format: "CSV",
      about: { zh: "五国出生时预期寿命；1961—1991 年苏联、美国、中国人均热量与肉类供应。", en: "Life expectancy at birth for five countries; calories and meat supplied per person in the USSR, the USA and China, 1961–91." },
      fields: [
        ["le_*", { zh: "出生时预期寿命（岁）", en: "Life expectancy at birth, years" }],
        ["kcal_*, meat_kg_*", { zh: "人均每日千卡、人均每年公斤（供应口径，不是实际摄入）", en: "Kilocalories a day and kilograms a year per person (supply, not intake)" }],
      ],
    },
    {
      path: `${base}/own_calculations.csv`,
      title: { zh: "本研究自算的对照数", en: "Comparisons worked out for this study" },
      format: "CSV",
      about: { zh: "1928—1959 年和各年代的增速、与美国的差额、日韩超过苏联的年份、停滞比较换起止年份的结果、1990 年以后各国的谷底与回升、古巴和朝鲜、中俄人均比值、资本翻倍的产出增益、正文引用的几个预期寿命。", en: "Growth in 1928–59 and by decade, the gap with the United States, when Japan and Korea passed the USSR, the stagnation count for other end years, troughs and recoveries after 1990, Cuba and North Korea, China against Russia, what doubling capital adds, and the life expectancies quoted in the text." },
      fields: [
        ["item, entity, year_or_period", { zh: "算的是什么、对象、年份", en: "What was computed, for whom, and when" }],
        ["value, unit, basis", { zh: "数值、单位、所据数据", en: "Value, unit and the data behind it" }],
      ],
    },
  ],
  steps: [
    { zh: "Maddison 的比值随购买力平价换算而定，和 CIA 当年估的比例不同（如 1981—83 年 GNP 总量约为美国的 55%），引用时注明口径。", en: "Maddison ratios depend on the purchasing-power conversion and differ from the CIA’s estimates of the time (for example total GNP at about 55% of the American in 1981–83). Say which you use." },
    { zh: "财政和货币表的 1990 年列是计划或预测值。", en: "The 1990 columns of the budget and money tables are plan or projection." },
    { zh: "增长核算表里的百分比是年均值；模型参数只适用于 1950—1987 年的西方 GNP 序列。", en: "Percentages in the growth accounting file are annual rates; the model parameters apply only to the Western GNP series of 1950–87." },
    { zh: "热量与肉类是供应量，含浪费，不能直接当作摄入量。", en: "Calories and meat are supplies, including waste, and are not intake." },
  ],
  left: [
    { zh: "论文与报告的全文、扫描页和图。请按文中链接查阅。", en: "The papers and reports themselves, with their scans and figures. Follow the links in the text." },
    { zh: "盖达尔文章里的石油外汇收入。那组数读自一张图，只在图上使用。", en: "The oil earnings in Gaidar’s essay: they were read off a chart and are used only in the figure." },
    { zh: "交互里示意性的考核与博弈规则。它们写在页面脚本中，不是观测数据。", en: "The illustrative rules of the target and ratchet games: they live in the page scripts and are not observations." },
  ],
  version: { zh: "第 1 版 · 2026 年 12 月 31 日", en: "Version 1 · 31 December 2026" },
  bibtex: `@misc{lee2026soviet,
  author = {Lee, Dongxu},
  title  = {Why the Soviet line ran out: a long race between two systems},
  year   = {2026},
  note   = {Version 1. Sources read by 31 December 2026},
  url    = {https://20240610ldx-hub.github.io/en/research/soviet-collapse/download}
}`,
};
