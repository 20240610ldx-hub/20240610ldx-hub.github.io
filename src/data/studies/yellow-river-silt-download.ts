import type { DownloadInfo } from "../downloads";

const base = "/data/research/yellow-river-silt";
export const yellowRiverSiltDownload: DownloadInfo = {
  intro: [
    {
      zh: "这里是研究用到的十张表：潼关和下游两站的逐年水沙，各时段的平均，水量相近年份的配对，泥沙账，下游河道与小浪底的冲淤，几篇论文的归因和预测，以及全部出处。",
      en: "These are the ten tables behind the study: yearly water and sediment at Tongguan and at two stations downstream, period means, years matched by runoff, the sediment account, scour and silting in the lower channel and at Xiaolangdi, shares and forecasts from papers, and every source.",
    },
    {
      zh: "资料读到 2026 年 12 月 29 日为止。列名里的 1e8_t 是亿吨，1e8_m3 是亿立方米。",
      en: "Everything was read by 29 December 2026. In column names, 1e8_t means units of 100 million tonnes and 1e8_m3 units of 100 million cubic metres (0.1 km³).",
    },
  ],
  files: [
    {
      path: `${base}/tongguan_by_year.csv`,
      title: { zh: "潼关站逐年水沙", en: "Tongguan, year by year" },
      format: "CSV",
      about: { zh: "1956—2025 年，每年一行，附玻璃筒里的沙有多厚。", en: "One row a year, 1956–2025, with the thickness of silt in the cylinder." },
      fields: [
        ["runoff_1e8_m3, sediment_1e8_t", { zh: "年径流量（亿立方米）和年输沙量（亿吨）", en: "Yearly runoff and sediment load" }],
        ["kg_per_m3", { zh: "年平均含沙量，输沙量除以径流量", en: "Mean concentration: load divided by runoff" }],
        ["silt_mm_under_1m_of_water", { zh: "一米深的水沉下的沙，毫米，按每立方米 1350 公斤", en: "Silt settled from a metre of water, mm, at 1,350 kg/m³" }],
        ["silt_mm_low, silt_mm_high", { zh: "改按 1500 和 1200 公斤的结果", en: "The same at 1,500 and at 1,200 kg/m³" }],
        ["source", { zh: "出处编号，见 sources.csv；mwr 加年份指那一年的水利部公报", en: "Source id, see sources.csv; mwr plus a year is that year’s ministry bulletin" }],
      ],
    },
    {
      path: `${base}/tongguan_periods.csv`,
      title: { zh: "潼关站各时段平均", en: "Tongguan, by period" },
      format: "CSV",
      about: { zh: "八个时段，有的互相重叠。降水只到 2019 年，之后留空。", en: "Eight periods, some overlapping. Rainfall ends in 2019 and is blank after that." },
      fields: [
        ["runoff, sediment, kg_per_m3, silt_mm", { zh: "同上表，时段平均", en: "As above, averaged over the period" }],
        ["grams_in_500ml", { zh: "500 毫升水里的沙，克", en: "Grams of silt in 500 ml" }],
        ["rain_above_tongguan_mm", { zh: "潼关以上年降水，毫米", en: "Yearly rain above Tongguan, mm" }],
      ],
    },
    {
      path: `${base}/how_much_less.csv`,
      title: { zh: "少了多少：六种算法", en: "How much less: six ways of counting" },
      format: "CSV",
      about: { zh: "三个起点乘两段“现在”。", en: "Three baselines by two versions of now." },
      fields: [
        ["baseline, baseline_years, baseline_1e8_t", { zh: "起点的代号、站与年份、平均年输沙量", en: "Baseline, its station and years, and its mean load" }],
        ["now_years, now_1e8_t, less_pct", { zh: "“现在”的年份、平均年输沙量、减少的百分数", en: "The later years, their mean load, and the fall in per cent" }],
      ],
    },
    {
      path: `${base}/like_runoff_pairs.csv`,
      title: { zh: "水量相近的年份", en: "Years with similar runoff" },
      format: "CSV",
      about: { zh: "2016—2025 年与 1956—1969 年里，径流量相差不超过一成的 24 对。", en: "Twenty-four pairs between 2016–2025 and 1956–1969 whose runoff differs by no more than a tenth." },
      fields: [
        ["recent_year, early_year", { zh: "近年和早年", en: "The later and the earlier year" }],
        ["runoff, sediment, early_runoff, early_sediment", { zh: "各自的径流量（亿立方米）和输沙量（亿吨）", en: "Runoff and load of each, in the units above" }],
        ["ratio", { zh: "近年输沙量除以早年输沙量", en: "Later load over earlier load" }],
      ],
    },
    {
      path: `${base}/sediment_ledger.csv`,
      title: { zh: "泥沙账", en: "The sediment account" },
      format: "CSV",
      about: { zh: "潼关以上五站，1919—2019 年分七段，每年平均，亿吨。取自刘晓燕等 2021 年表 3。", en: "Above five stations, in seven periods from 1919 to 2019, 100 million tonnes a year, from Table 3 of Liu et al., 2021." },
      fields: [
        ["produced", { zh: "坡面和沟道冲下来的沙", en: "Silt washed off slopes and gullies" }],
        ["check_dams, tributary_reservoirs, main_reservoirs, irrigation", { zh: "淤地坝、支流水库、干流水库留下的，和灌溉引走的", en: "Kept by check dams, tributary and main-river reservoirs, or drawn off for irrigation" }],
        ["ningxia_inner_mongolia_channel", { zh: "宁蒙河段；正数为淤，负数为冲", en: "The channel through Ningxia and Inner Mongolia: positive silting, negative scouring" }],
        ["passed_five_stations", { zh: "流过龙门、河津、咸阳、张家山、状头五站的沙", en: "Load passing Longmen, Hejin, Xianyang, Zhangjiashan and Zhuangtou" }],
      ],
    },
    {
      path: `${base}/lower_river_by_year.csv`,
      title: { zh: "花园口和利津逐年水沙", en: "Huayuankou and Lijin, year by year" },
      format: "CSV",
      about: { zh: "1956—2025 年。两站都在小浪底水库下游，不要和潼关接成一条线。", en: "1956–2025. Both lie below Xiaolangdi Reservoir and should not be joined to Tongguan." },
      fields: [
        ["huayuankou_*, lijin_*", { zh: "两站的年径流量和年输沙量", en: "Yearly runoff and load at each" }],
        ["source", { zh: "出处编号", en: "Source id" }],
      ],
    },
    {
      path: `${base}/channel_and_reservoir.csv`,
      title: { zh: "下游河道与小浪底的冲淤", en: "Scour and silting: lower channel and Xiaolangdi" },
      format: "CSV",
      about: { zh: "2008—2025 年，亿立方米。正数为淤，负数为冲。小浪底 2011 年没有读到，留空。", en: "2008–2025, in 100 million m³; positive is silting, negative scouring. Xiaolangdi for 2011 was not found and is blank." },
      fields: [
        ["lower_channel_1e8_m3", { zh: "黄河下游河道当年冲淤量", en: "Change in the lower channel in the year" }],
        ["xiaolangdi_1e8_m3", { zh: "小浪底库区当年冲淤量", en: "Change in Xiaolangdi Reservoir in the year" }],
      ],
    },
    {
      path: `${base}/attribution.csv`,
      title: { zh: "归因：几篇论文并列", en: "Causes: the papers side by side" },
      format: "CSV",
      about: { zh: "六条结果。论文没有拆开的份额留空，拆法写在 note 里。", en: "Six results. Shares a paper does not separate are left blank and explained under note." },
      fields: [
        ["area, baseline, later_period", { zh: "范围、基准期、变化期", en: "Area, base period and later period" }],
        ["rain_pct … reservoirs_diversion_pct", { zh: "各因子占减沙量的份额，%", en: "Share of the fall given to each factor, %" }],
        ["how_read, source", { zh: "读到什么程度，出处编号", en: "How much was read, and the source id" }],
      ],
    },
    {
      path: `${base}/forecasts.csv`,
      title: { zh: "各家对今后沙量的预测", en: "Forecasts of the load to come" },
      format: "CSV",
      about: { zh: "六家。最后一行是给大型工程定设计沙量的建议，不是平均值预测。", en: "Six. The last row is advice on what to design large works for and not a forecast of the mean." },
      fields: [
        ["low_1e8_t, high_1e8_t", { zh: "预测的低值和高值，亿吨每年", en: "Low and high, 100 million tonnes a year" }],
        ["note", { zh: "时间范围或中间值", en: "Time horizon or central value" }],
      ],
    },
    {
      path: `${base}/sources.csv`,
      title: { zh: "全部出处", en: "Every source" },
      format: "CSV",
      about: { zh: "编号、性质、链接，以及读到什么程度。", en: "Id, kind, link, and how much of it was read." },
      fields: [
        ["id", { zh: "编号，其他各表用它指明出处", en: "The id the other tables use" }],
        ["kind", { zh: "official 官方，paper 论文，data 公开数据，press 新闻，history 史书", en: "official, paper, data, press or history" }],
        ["how_read", { zh: "全文、相关页、摘要，还是检索摘录", en: "Full text, relevant pages, abstract, or search extracts" }],
      ],
    },
  ],
  steps: [
    {
      zh: "先分清输沙量和含沙量。前者是一年过去多少沙，后者是每立方米水里有多少沙；一个减半，另一个可以不变。",
      en: "Keep load and concentration apart. One is the silt that passes in a year, the other the silt in each cubic metre; one can halve while the other stays put.",
    },
    {
      zh: "算“少了多少”时写明起点和“现在”各是哪几年。how_much_less.csv 给了六种算法。",
      en: "When saying how much less, give the years at both ends. how_much_less.csv shows six ways.",
    },
    {
      zh: "attribution.csv 各行的范围、基准和分法都不同，不要相加、相减或取平均。",
      en: "The rows of attribution.csv differ in area, baseline and how the shares are divided. Do not add, subtract or average them.",
    },
    {
      zh: "tongguan_periods.csv 的降水、sediment_ledger.csv 的三项拆分和下游冲淤的累加，是看到数据以后加做的，引用时请说明。",
      en: "The rainfall in tongguan_periods.csv, the three-way split of sediment_ledger.csv and the running sum of the lower channel were added after the data had been seen. Please say so when quoting them.",
    },
  ],
  left: [
    { zh: "公报和论文的原文、原图。表里只有数字、出处编号和链接。", en: "The text and charts of the bulletins and papers. The tables hold only numbers, source ids and links." },
    { zh: "1919—1955 年的逐年数。陕县的老记录只用了平均值；潼关 1952—1955 年不同版本的公报对不上。", en: "Yearly figures for 1919–1955. Only the mean of the old Shanxian record is used, and for Tongguan in 1952–1955 editions of the bulletin disagree." },
    { zh: "2025 年公报里“近 5 年平均”一行。它与逐年数对不上。", en: "The “five-year mean” row of the 2025 bulletin, which does not agree with the yearly figures." },
    { zh: "逐年降水。它是别人整理的格点数据，请到原处下载：doi.org/10.6084/m9.figshare.16383600.v1。", en: "Yearly rainfall, which is someone else’s gridded product. Download it at the source: doi.org/10.6084/m9.figshare.16383600.v1." },
  ],
  version: { zh: "第 1 版 · 2026 年 12 月 29 日", en: "Version 1 · 29 December 2026" },
  bibtex: `@misc{lee2026yellowriver,
  author = {Lee, Dongxu},
  title  = {Is the Yellow River still yellow?},
  year   = {2026},
  note   = {Version 1. Sources read by 29 December 2026},
  url    = {https://20240610ldx-hub.github.io/en/research/yellow-river-silt/download}
}`,
};
