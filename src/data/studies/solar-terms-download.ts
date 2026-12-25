/** What the solar terms study's download page offers (data/downloads.ts). */
import type { DownloadInfo } from "../downloads";

const base = "/data/research/solar-terms";
export const SOLAR_TERMS_DOWNLOAD: DownloadInfo = {
  intro: [
    {
      zh: "这里是研究算出来的三张表：24 个节气在两段时期的气温和差别，12 个名字的判定，以及 12 个站历年的初霜日。报告里的日期和度数都能在表里找到。",
      en: "These are the three tables the study produced: the temperature of the 24 terms in two periods and the change between them, the results for 12 names, and the first-frost date of every year at 12 stations. The dates and degrees in the report can all be found in them.",
    },
    {
      zh: "逐日的原始气温不在这里，请到 NOAA 的 GHCN-Daily 取；用来核对的 ERA5 再分析资料来自 Open-Meteo（CC BY 4.0）。",
      en: "The daily temperatures themselves are not here; they can be had from NOAA's GHCN-Daily. The ERA5 reanalysis used as a check came through Open-Meteo (CC BY 4.0).",
    },
  ],
  files: [
    {
      path: `${base}/names.csv`,
      title: { zh: "名字的判定", en: "Results for the names" },
      format: "CSV",
      about: { zh: "每个名字、每种标准、每个地点一行。", en: "One row to a name, a standard and a place." },
      fields: [
        ["place, place_zh", { zh: "地点：十一站合计、武汉，或单个站", en: "The eleven stations together, Wuhan, or a single station" }],
        ["term, term_zh", { zh: "节气", en: "Solar term" }],
        ["standard", { zh: "判定标准：名字或古书的本义，或国家标准 GB/T 42074-2022", en: "What it is judged by: the name or old text, or the national standard GB/T 42074-2022" }],
        ["test, test_zh", { zh: "换成了哪件量得出的事", en: "The measurable event the name was turned into" }],
        ["date_1951_1980, date_1996_2025", { zh: "那件事的日期（月-日）；小寒、大寒、小暑、大暑是名次。空白表示平均来看不发生", en: "Date of the event (month-day); for the two Colds and two Heats, a rank. Blank where it does not happen on average" }],
        ["lo_…, hi_…", { zh: "95% 区间，按年份重抽样 2000 次得出；单个站没有算", en: "95% interval from resampling the years 2,000 times; not worked out for single stations" }],
        ["result_…, result_…_zh", { zh: "判定。单个站只看日期，没有“说不准”", en: "The result. Single stations are judged on the date alone and are never “undecided”" }],
      ],
    },
    {
      path: `${base}/terms.csv`,
      title: { zh: "节气的气温", en: "Temperature of the terms" },
      format: "CSV",
      about: { zh: "每个节气两行：十一站中位数和武汉。", en: "Two rows to a term: the median of the eleven stations, and Wuhan." },
      fields: [
        ["sun_longitude", { zh: "太阳黄经（度）", en: "Longitude of the Sun, in degrees" }],
        ["date_1951_1980, date_1996_2025", { zh: "节气日在该段的平均位置", en: "Average date of the term in each period" }],
        ["temp_1951_1980, temp_1996_2025", { zh: "这十五天的平均气温（℃）", en: "Mean temperature over the fifteen days (°C)" }],
        ["change_c, change_lo, change_hi", { zh: "各站变化的中位数和 95% 区间（℃）；先算各站的差再取中位数，所以不等于前两列相减", en: "Median of the stations' own changes with its 95% interval (°C); differences are taken station by station first, so it is not the previous two columns subtracted" }],
        ["shift_days, shift_lo, shift_hi", { zh: "同样的气温早到（负）或晚到（正）几天；冬夏两头气温变化平缓，不算", en: "Days the same temperature arrives sooner (negative) or later (positive); left out near midwinter and midsummer, where the curve is flat" }],
      ],
    },
    {
      path: `${base}/first_frost.csv`,
      title: { zh: "历年初霜日", en: "First frost, year by year" },
      format: "CSV",
      about: { zh: "每年一行，每站一列：9 月 15 日起，日最低气温第一次不高于 2℃ 的日子。", en: "One row to a year, one column to a station: the first day from 15 September on with a minimum of 2 °C or less." },
      fields: [
        ["year", { zh: "年份", en: "Year" }],
        ["Huimin … Wuhan", { zh: "日期（月-日）；空白表示那年秋天缺测超过三天，或到年底也没有", en: "Date (month-day); blank if more than three autumn days are missing that year, or if it had not come by the end of December" }],
      ],
    },
  ],
  steps: [
    { zh: "看十一站合计的结果，用 place 为 Eleven stations 的行；武汉不在这十一站里。", en: "For the overall result use the rows where place is Eleven stations; Wuhan is not one of them." },
    { zh: "引用日期时连同区间一起引用。", en: "Quote a date together with its interval." },
    { zh: "初霜表在 2013—2019 年是空的，西安从 2009 年起就是空的，因为最低气温缺测太多；算趋势时不要把空白当成没有霜。", en: "The frost table is empty for 2013–2019, and for Xi'an from 2009 on, because too many daily minimums are missing. Do not read the blanks as years without frost." },
  ],
  left: [
    { zh: "逐日原始气温：由原发布机构提供，这里不转载。", en: "The daily temperatures: they belong to their publishers and are not reposted here." },
    { zh: "不判的 12 个节气的名字：缺少物候、湿度或降雪资料，它们的气温仍在 terms.csv 里。", en: "Results for the 12 names not judged, for want of records of plants, humidity or snow; their temperatures are still in terms.csv." },
    { zh: "迁站的订正：多数站的迁站年份没有查到。", en: "Corrections for station moves: for most stations the years of the moves could not be traced." },
  ],
  version: { zh: "第 1 版 · 2026 年 12 月 23 日", en: "Version 1 · 23 December 2026" },
  bibtex: `@misc{lee2026solarterms,
  author = {Lee, Dongxu},
  title  = {Do the solar terms still hold? Twelve names against 75 years of temperature},
  year   = {2026},
  note   = {Version 1. Eleven stations of the middle and lower Yellow River, and Wuhan},
  url    = {https://20240610ldx-hub.github.io/en/research/solar-terms/download}
}`,
};
