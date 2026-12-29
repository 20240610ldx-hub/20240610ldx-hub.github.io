/** What the granary study's download page offers (data/downloads.ts). The tables are written by a
 *  script from official figures and two published compilations; every row names its source. */
import type { DownloadInfo } from "../downloads";

const base = "/data/research/grain-moves-north";
export const grainMovesNorthDownload: DownloadInfo = {
  intro: [
    {
      zh: "这里是研究用到的八张表：分省的产量、面积和人口，每年的平衡点，北移的拆分，按人均算的余缺，1953—1988 年的计划调拨，以及全部出处。",
      en: "These are the eight tables behind the study: output, area and population by province, the balance point for each year, the shift taken apart, surplus and deficit per head, planned transfers for 1953–1988, and every source.",
    },
    {
      zh: "原始数字来自国家统计局和两种公开出版的数据汇编，资料读到 2026 年 12 月 29 日为止。平衡点、拆分和余缺是本研究算的。",
      en: "The underlying figures come from the National Bureau of Statistics and two published compilations, read by 29 December 2026. The balance points, the breakdown and the surpluses are this study’s own calculations.",
    },
  ],
  files: [
    {
      path: `${base}/balance_points.csv`,
      title: { zh: "逐年的平衡点", en: "Balance points by year" },
      format: "CSV",
      about: { zh: "粮食 1949—2026 年，稻谷、小麦、玉米 1949—2025 年，人口按三种口径分开。", en: "Grain for 1949–2026; rice, wheat and maize for 1949–2025; population on three separate bases." },
      fields: [
        ["what, year", { zh: "grain 粮食，rice 稻谷，wheat 小麦，maize 玉米，population 人口；年份", en: "Grain, rice, wheat, maize or population, and the year" }],
        ["lat_capitals, lon_capitals", { zh: "以省会代表各省时的纬度和经度，正文用这一组", en: "Latitude and longitude with provinces placed at their capitals; the text uses these" }],
        ["lat_centroids, lon_centroids", { zh: "以各省几何中心代替省会", en: "The same with provinces at their geometric centres" }],
        ["north_share_pct", { zh: "北方 15 省区市的占比，%", en: "Share of the 15 northern provinces, %" }],
        ["north_share_with_jiangsu_anhui_pct", { zh: "把江苏、安徽也算进北方时的占比，%", en: "The share if Jiangsu and Anhui are counted as northern, %" }],
        ["basis", { zh: "口径。口径不同的行不要相减", en: "How it was counted. Do not subtract rows on different bases" }],
      ],
    },
    {
      path: `${base}/province_output.csv`,
      title: { zh: "分省产量和面积", en: "Output and area by province" },
      format: "CSV",
      about: { zh: "一省一年一行，1949—2026 年，共 2349 行。查不到的留空。", en: "One row per province and year, 1949–2026, 2,349 in all. What could not be found is left blank." },
      fields: [
        ["side", { zh: "north 北方，south 南方", en: "north or south" }],
        ["lat_capital, lon_capital", { zh: "省会的纬度和经度", en: "Latitude and longitude of the capital" }],
        ["grain_10kt, rice_10kt, wheat_10kt, maize_10kt", { zh: "产量，万吨", en: "Output, in units of 10,000 tonnes" }],
        ["grain_area_kha, rice_area_kha, wheat_area_kha, maize_area_kha", { zh: "播种面积，千公顷", en: "Sown area, thousand hectares" }],
        ["irrigated_area_kha", { zh: "有效灌溉面积，千公顷", en: "Irrigated area, thousand hectares" }],
        ["source_of_grain", { zh: "粮食产量一栏的出处编号，见 sources.csv", en: "Source id for the grain column; see sources.csv" }],
      ],
    },
    {
      path: `${base}/province_population.csv`,
      title: { zh: "分省人口", en: "Population by province" },
      format: "CSV",
      about: { zh: "只收研究里用到的年份：1953、1964、1980、1982 年的年末总人口，1990—2020 年的四次普查，2016 年以后四个年份的常住人口。", en: "Only the years the study uses: year-end totals for 1953, 1964, 1980 and 1982, the four censuses of 1990–2020, and residents for four years since 2016." },
      fields: [
        ["population_10k", { zh: "人口，万人", en: "Population, in units of 10,000" }],
        ["basis", { zh: "census 普查，resident population 常住人口，year-end total 汇编里的年末总人口", en: "Census, resident population, or the year-end total as compiled" }],
        ["source", { zh: "出处编号", en: "Source id" }],
      ],
    },
    {
      path: `${base}/who_moved_the_balance_point.csv`,
      title: { zh: "各省让平衡点移动了多少", en: "How far each province moved the balance point" },
      format: "CSV",
      about: { zh: "粮食和人口各 29 个单位，四川与重庆、广东与海南合并。各行相加等于总位移。看到结果以后加做。", en: "Twenty-nine units each for grain and population, with Sichuan–Chongqing and Guangdong–Hainan merged. The rows add up to the whole shift. Added after seeing the results." },
      fields: [
        ["share_start_pct, share_end_pct", { zh: "首尾两段在全国的占比，%", en: "Share of the national total at the start and the end, %" }],
        ["degrees", { zh: "推动平衡点的度数，正数向北", en: "Degrees by which it moved the balance point; positive is north" }],
      ],
    },
    {
      path: `${base}/decomposition.csv`,
      title: { zh: "北移的拆分", en: "The shift taken apart" },
      format: "CSV",
      about: { zh: "面积、作物结构、单产三项，分全部粮食和三大主粮，分时段，两种代表点都有。", en: "Area, crop mix and yield, for all grain and for three staples, by period, with both ways of placing provinces." },
      fields: [
        ["measure", { zh: "平衡点的度数，或北方占比的百分点", en: "Degrees of the balance point, or points of the northern share" }],
        ["contribution", { zh: "六种替换次序的平均", en: "Mean over the six orders of substitution" }],
        ["lowest_order, highest_order", { zh: "六种次序里的最小值和最大值", en: "Smallest and largest value among the six orders" }],
        ["share_pct, total_change", { zh: "占总变化的比例，%；总变化", en: "Share of the total change, %, and the total itself" }],
      ],
    },
    {
      path: `${base}/equal_share.csv`,
      title: { zh: "假如人人分到一样多", en: "If everyone had an equal share" },
      format: "CSV",
      about: { zh: "六个年份，各省产量减去“人口 × 全国人均产量”。这是算出来的余缺，不是调运量。", en: "Six years: each province’s output less its population times the national average per head. A surplus on paper, not a shipment." },
      fields: [
        ["over_or_under_10kt", { zh: "余为正，缺为负，万吨", en: "Over (positive) or under (negative), in units of 10,000 tonnes" }],
        ["national_kg_per_head", { zh: "当年全国人均产量，千克", en: "National output per head that year, kg" }],
        ["population_basis", { zh: "人口用的是哪种口径", en: "Which population count was used" }],
      ],
    },
    {
      path: `${base}/planned_transfers_1953_1988.csv`,
      title: { zh: "1953—1988 年的国家计划调拨", en: "Planned state transfers, 1953–1988" },
      format: "CSV",
      about: { zh: "由分省数加总成南方、北方和东北三省。粮食年度，贸易粮，计划数。", en: "Provincial figures added up for the south, the north and the three northeastern provinces. Grain years, trade grain, planned quantities." },
      fields: [
        ["south_net_out_10kt, north_net_out_10kt, northeast_three_net_out_10kt", { zh: "净调出，万吨；负数为净调入。东北三省已含在北方里", en: "Net outflow in units of 10,000 tonnes; negative is inflow. The northeastern three are part of the north" }],
        ["provinces_blank_in_source", { zh: "原表当年空缺的省份，加总时没有计入", en: "Provinces left blank in the source that year, and so not in the sums" }],
      ],
    },
    {
      path: `${base}/sources.csv`,
      title: { zh: "全部出处", en: "Every source" },
      format: "CSV",
      about: { zh: "编号、性质、链接，以及读到什么程度。", en: "Id, kind, link, and how much of it was read." },
      fields: [
        ["id", { zh: "编号，其他各表用它指明出处", en: "The id the other tables use" }],
        ["kind", { zh: "official 官方，paper 论文，data 数据汇编，press 报道，archive 史料", en: "official, paper, data, press or archive" }],
        ["how_read", { zh: "读了全文、有关段落、摘要，还是只用了其中的表", en: "Whether the full text, passages, the abstract or only a table was used" }],
      ],
    },
  ],
  steps: [
    {
      zh: "先看 balance_points.csv 的 basis 一栏。年末总人口、普查人口和常住人口是三种数法，不要连成一条线。",
      en: "Start with the basis column of balance_points.csv. Year-end totals, census counts and residents are counted differently; do not join them into one line.",
    },
    {
      zh: "1978 年的粮食平衡点用的是当年的区划，内蒙古东部那时不在内蒙古。不要拿这一年作起点。",
      en: "The grain point for 1978 rests on the borders of that year, when eastern Inner Mongolia belonged to its neighbours. Do not start a comparison there.",
    },
    {
      zh: "平衡点是平均数。想知道是谁让它移动的，看 who_moved_the_balance_point.csv；想知道是地还是单产，看 decomposition.csv。",
      en: "The balance point is an average. For who moved it, see who_moved_the_balance_point.csv; for whether it was land or yield, see decomposition.csv.",
    },
    {
      zh: "equal_share.csv 没有算饲料、加工、库存和进出口，引用时请写明它不是调运量。",
      en: "equal_share.csv leaves out feed, processing, stocks and trade. When quoting it, say that it is not a shipment.",
    },
  ],
  left: [
    { zh: "1988 年以后的分省调运量。没有找到公开的来源。", en: "Transfers between provinces after 1988. No public source was found." },
    { zh: "1953—1988 年调拨的分省明细。请看东京大学《中国粮食数据集》表 3-7。", en: "Province-by-province transfers for 1953–1988. See Table 3-7 of the University of Tokyo’s China Grain Data Assembly." },
    { zh: "地下水、收益和财政的数。它们来自不同的论文和报道，口径各不相同，放进一张表容易被拿来相减。", en: "Figures on groundwater, returns and government revenue. They come from separate papers and reports, counted in separate ways, and one table would invite subtraction." },
    { zh: "港澳台。国家统计局的这组分省数据不包括它们。", en: "Hong Kong, Macao and Taiwan, which this provincial series does not cover." },
  ],
  version: { zh: "第 1 版 · 2026 年 12 月 29 日", en: "Version 1 · 29 December 2026" },
  bibtex: `@misc{lee2026granary,
  author = {Lee, Dongxu},
  title  = {The granary moves north: 45 years, more than 300 kilometres},
  year   = {2026},
  note   = {Version 1. Sources read by 29 December 2026},
  url    = {https://20240610ldx-hub.github.io/en/research/grain-moves-north/download}
}`,
};
