/** What the Yangtze fishing-ban study's download page offers (data/downloads.ts). The tables hold this
 *  study's own readings and summary statistics; the raw samples stay with their authors on Dryad. */
import type { DownloadInfo } from "../downloads";

const base = "/data/research/yangtze-ban";
export const yangtzeBanDownload: DownloadInfo = {
  intro: [
    {
      zh: "这里是研究用到的七张表：从公报里读出的江段、湖泊和鱼苗数字，570 次采样重算后的汇总结果，江豚、中华鲟和退捕渔民的数字，以及全部出处。每一行都标明来自哪份材料；从图上量出来的，也写明了。",
      en: "These are the seven tables behind the study: figures for reaches, lakes and fry read from the bulletins, summary results from re-working the 570 samples, numbers for the porpoise, the sturgeon and the former fishers, and every source. Each row names the document it came from and says when it was measured off a chart.",
    },
    {
      zh: "资料读到 2026 年 12 月 23 日为止。",
      en: "Everything was read by 23 December 2026.",
    },
  ],
  files: [
    {
      path: `${base}/unit_biomass_by_water.csv`,
      title: { zh: "各江段、湖泊和支流的单位资源量", en: "Unit biomass by reach, lake and tributary" },
      format: "CSV",
      about: {
        zh: "14 处水域。干流、长江口和两湖为 2021—2025 年，支流为 2022—2025 年，另有两湖的 2020 年。",
        en: "Fourteen waters: 2021–2025 for the main river, the estuary and two lakes, 2022–2025 for tributaries, and 2020 for the two lakes.",
      },
      fields: [
        ["water_zh, water_en, kind", { zh: "水域；mainstem 干流，estuary 长江口，lake 湖泊，tributary 支流", en: "The water, and whether it is mainstem, estuary, lake or tributary" }],
        ["year", { zh: "年份", en: "Year" }],
        ["kg_per_1000m2_net_hour", { zh: "1000 平方米监测网作业 1 小时的渔获，千克", en: "Kilograms caught by 1,000 m² of monitoring net in one hour" }],
        ["read_from", { zh: "text 原文印出，chart 从图上量出（约数）", en: "text: printed; chart: measured off a chart, approximate" }],
        ["source, page", { zh: "出处编号（见 sources.csv）和页码", en: "Source id (see sources.csv) and page" }],
      ],
    },
    {
      path: `${base}/carp_fry_jianli.csv`,
      title: { zh: "监利断面的家鱼卵苗", en: "Carp eggs and fry passing Jianli" },
      format: "CSV",
      about: { zh: "2015—2025 年，每年一行。", en: "One row a year, 2015–2025." },
      fields: [
        ["hundred_million", { zh: "数量，亿", en: "Number, in hundreds of millions" }],
        ["counted_as", { zh: "fry 鱼苗（2020 年公报），eggs and fry 卵苗（2025 年公报）", en: "fry in the 2020 bulletin; eggs and fry in the 2025 bulletin" }],
        ["read_from, source, page", { zh: "同上表", en: "As in the table above" }],
      ],
    },
    {
      path: `${base}/catch_by_year.csv`,
      title: { zh: "570 次采样的逐年中位数", en: "The 570 samples: medians by year" },
      format: "CSV",
      about: { zh: "分全部、中游、下游，附每年用了多大的网。", en: "For all samples, the middle reach and the lower reach, with the size of net used each year." },
      fields: [
        ["reach, year", { zh: "江段（all 全部，middle 中游，lower 下游）和年份", en: "Reach (all, middle or lower) and year" }],
        ["measure", { zh: "指标：每 10 平方米网的重量、尾数、大型鱼重量、小型鱼重量", en: "Weight or number of fish per 10 m² of net, and the weight of large and small species" }],
        ["median, lo95, hi95", { zh: "中位数和 95% 区间", en: "Median and 95% interval" }],
        ["samples", { zh: "采样次数", en: "Number of samples" }],
        ["samples_net_540m2 / 375m2 / 400m2", { zh: "其中各用多大的网", en: "How many used each size of net" }],
      ],
    },
    {
      path: `${base}/before_after.csv`,
      title: { zh: "禁渔前后之比", en: "Before and after" },
      format: "CSV",
      about: { zh: "40 种比法的结果，包括只比同一种网的。", en: "Forty comparisons, including those that hold the net constant." },
      fields: [
        ["measure, comparison", { zh: "指标和比法", en: "The measure and how it was compared" }],
        ["fixed_in_advance", { zh: "yes 事先写下，no 看到数据以后加做", en: "yes: set down in advance; no: added after seeing the data" }],
        ["before, after", { zh: "前后两段的中位数；写明 means 的两行是平均数", en: "Medians before and after; means in the two rows that say so" }],
        ["ratio, lo95, hi95", { zh: "后与前之比和 95% 区间；1 表示没有变化", en: "After over before, with its 95% interval; 1 means no change" }],
        ["n_before, n_after", { zh: "采样次数，按采样点比较的行为采样点数", en: "Number of samples, or of sites where sites are compared" }],
      ],
    },
    {
      path: `${base}/porpoise_sturgeon.csv`,
      title: { zh: "江豚和中华鲟", en: "Porpoise and sturgeon" },
      format: "CSV",
      about: { zh: "江豚 2012—2025 年的四次普查，中华鲟 1983—2025 年的繁殖群体。没有查到区间的留空。", en: "Four porpoise surveys, 2012–2025, and the sturgeon’s spawning group, 1983–2025. Intervals that were not found are left blank." },
      fields: [
        ["animal, where, year", { zh: "物种、水域、年份", en: "Animal, water and year" }],
        ["number, lo95, hi95", { zh: "数量和 95% 区间", en: "Number and 95% interval" }],
        ["source", { zh: "出处编号", en: "Source id" }],
      ],
    },
    {
      path: `${base}/fishers_by_age.csv`,
      title: { zh: "退捕渔民，按年龄", en: "Former fishers by age" },
      format: "CSV",
      about: { zh: "3881 人的跟踪调查，数字取自论文的表 1。", en: "A follow-up of 3,881 people; figures from the paper’s Table 1." },
      fields: [
        ["age_at_start, people", { zh: "开始时的年龄组和人数", en: "Age group at the start, and number of people" }],
        ["employed_throughout_2021_2025_pct", { zh: "2021—2025 年一直有工作的，%", en: "In work throughout 2021–2025, %" }],
        ["income_below_local_rural_level_in_3plus_of_5_years_pct", { zh: "五年里至少三年收入低于当地农村人均水平的，%", en: "Income below the local rural average in at least three of five years, %" }],
      ],
    },
    {
      path: `${base}/sources.csv`,
      title: { zh: "全部出处", en: "Every source" },
      format: "CSV",
      about: { zh: "编号、性质、链接，以及读到什么程度。", en: "Id, kind, link, and how much of it was read." },
      fields: [
        ["id", { zh: "编号，其他各表用它指明出处", en: "The id the other tables use" }],
        ["kind", { zh: "official 官方，paper 论文，data 公开数据，press 报道，reference 参考资料", en: "official, paper, data, press or reference" }],
        ["how_read", { zh: "读了全文、正文、摘要还是片段", en: "Whether the full text, main text, abstract or passages were read" }],
      ],
    },
  ],
  steps: [
    {
      zh: "不要把 2020 年公报的干流数和 2025 年公报的连成一条线：前者是一条船一天的渔获，后者是一定面积的网一小时的渔获。",
      en: "Do not join the 2020 bulletin’s main-river figures to the 2025 bulletin’s: the first are a boat’s catch in a day, the second a net’s catch in an hour.",
    },
    {
      zh: "看 catch_by_year.csv 时，把后三列一起看。网从 540 平方米换成 375 平方米，再换成 400 平方米，正好跨过禁渔的起点。",
      en: "Read catch_by_year.csv with its last three columns. The net changed from 540 to 375 and then to 400 m² across the very years the ban began.",
    },
    {
      zh: "引用 before_after.csv 里 fixed_in_advance 为 no 的行时，请说明它是看到数据以后加做的。",
      en: "When quoting a row of before_after.csv whose fixed_in_advance is no, say that it was added after the data had been seen.",
    },
    {
      zh: "鱼苗在 2020 年和 2021 年之间换了统计对象，江豚 2022 年和 2025 年没有误差范围，比较时留出余地。",
      en: "What is counted as fry changed between 2020 and 2021, and the porpoise counts for 2022 and 2025 have no margin of error. Allow for both.",
    },
  ],
  left: [
    { zh: "570 次采样的原始记录。请到作者在 Dryad 的页面下载：doi.org/10.5061/dryad.wdbrv1635。", en: "The raw records of the 570 samples. Download them from the authors’ page on Dryad: doi.org/10.5061/dryad.wdbrv1635." },
    { zh: "公报的图和原文。表里只有数字、页码和链接。", en: "The bulletins’ charts and text. The tables hold only numbers, pages and links." },
    { zh: "湖南和鄱阳湖两项收入调查的数。它们的人群和算法不同，放进同一张表容易被拿来相减。", en: "Figures from the Hunan and Poyang income surveys. They cover different people and count differently, and in one table they would invite subtraction." },
    { zh: "刀鲚的历年数字。2020 年与以后各年用的网和单位不同，接不上。", en: "The yearly figures for estuarine tapertail anchovy: net and unit changed after 2020, and the years do not join." },
  ],
  version: { zh: "第 1 版 · 2026 年 12 月 23 日", en: "Version 1 · 23 December 2026" },
  bibtex: `@misc{lee2026yangtze,
  author = {Lee, Dongxu},
  title  = {Half-way through the ban: how much of the Yangtze's fish is back},
  year   = {2026},
  note   = {Version 1. Sources read by 23 December 2026},
  url    = {https://20240610ldx-hub.github.io/en/research/yangtze-ban/download}
}`,
};
