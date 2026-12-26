/** What the First Bend study's download page offers (data/downloads.ts). The tables hold this study's own
 *  summaries and measurements; no text, figure or data table is copied from the papers. */
import type { DownloadInfo } from "../downloads";

const base = "/data/research/first-bend";
export const firstBendDownload: DownloadInfo = {
  intro: [
    {
      zh: "这里是研究用到的四张表：24 份材料各说了什么、读到哪一步，在地形上量得的数，江和宽谷的纵剖面，还有堵江时水位与湖面的对应。论文的说法是本研究的概括，不是原文。",
      en: "These are the four tables behind the study: what each of the 24 works says and how much of it was read, the numbers measured on the terrain, long profiles of the river and the wide valley, and how large the lake would be at each level if the river were blocked. What the papers say is summarised here in this study’s words, not theirs.",
    },
    {
      zh: "资料读到 2026 年 12 月 23 日为止。高程来自 Copernicus DEM GLO-30：produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.",
      en: "Everything was read by 23 December 2026. Heights are from Copernicus DEM GLO-30, produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.",
    },
  ],
  files: [
    {
      path: `${base}/sources.csv`,
      title: { zh: "24 份材料", en: "The 24 works" },
      format: "CSV",
      about: { zh: "1933—2026 年，每份一行，中英对照。", en: "1933–2026, one row each, in Chinese and English." },
      fields: [
        ["year, authors, published_in, doi", { zh: "年份、作者、刊物、DOI；没有查到的留空", en: "Year, authors, journal and DOI; blank where not found" }],
        ["read", { zh: "full 读过全文，part 读了主要部分，quoted 只见到摘要或引述", en: "full: read through; part: main parts read; quoted: abstract or quotation only" }],
        ["looked_at, says", { zh: "看的是什么，结论是什么", en: "What it looked at and what it concludes" }],
        ["old_river_went_to", { zh: "认为江从前往哪里去", en: "Where it has the old river go" }],
        ["when, limits", { zh: "年代和限制", en: "The date it gives, and what limits it" }],
      ],
    },
    {
      path: `${base}/measurements.csv`,
      title: { zh: "量得的数", en: "Measurements" },
      format: "CSV",
      about: { zh: "19 个数：分水处、谷宽、虎跳峡和堵江的水位。", en: "Nineteen numbers: the high point, valley widths, Tiger Leaping Gorge and the levels of the blocked river." },
      fields: [
        ["what, value, unit", { zh: "量的是什么、数值、单位", en: "What was measured, its value and unit" }],
        ["low, high", { zh: "范围；含义见 how 一栏", en: "Range; its meaning is given under how" }],
        ["how", { zh: "怎样量的", en: "How it was measured" }],
      ],
    },
    {
      path: `${base}/profiles.csv`,
      title: { zh: "江和宽谷的纵剖面", en: "Long profiles of the river and the wide valley" },
      format: "CSV",
      about: { zh: "金沙江从石鼓以上 148 公里到大具，宽谷从江边到剑湖。", en: "The Jinsha from 148 km above Shigu down to Daju, and the wide valley from the river to the lake at Jianchuan." },
      fields: [
        ["line", { zh: "哪一条线", en: "Which line" }],
        ["km", { zh: "沿线距离，公里。江以石鼓为 0，上游为负；宽谷以江边为 0", en: "Distance along the line. For the river, Shigu is 0 and upstream is negative; for the valley, the river is 0" }],
        ["elevation_m", { zh: "海拔，米（EGM2008）。江是水面，宽谷是附近的最低处", en: "Metres above sea level (EGM2008): the water surface for the river, the lowest ground near by for the valley" }],
      ],
    },
    {
      path: `${base}/blocked_river.csv`,
      title: { zh: "堵江：水位、湖面和水量", en: "The blocked river: level, area and volume" },
      format: "CSV",
      about: { zh: "一道假想的坝，用今天的地形算，不是复原。", en: "An imaginary dam on today’s ground, not a reconstruction." },
      fields: [
        ["water_level_m", { zh: "水位，米", en: "Water level, metres" }],
        ["lake_area_km2, lake_volume_km3", { zh: "湖的面积和水量", en: "Area and volume of the lake" }],
        ["cut_off_at_data_edge", { zh: "yes 表示湖伸出了数据北缘，两个数都是下限", en: "yes: the lake runs past the northern edge of the data, and both figures are minimums" }],
      ],
    },
  ],
  steps: [
    {
      zh: "先看 sources.csv 的 read 一栏。写着 quoted 的，是从别人的文章里见到的，引用时请找原文。",
      en: "Start with the read column of sources.csv. Rows marked quoted were seen only in other people’s work; find the original before citing them.",
    },
    {
      zh: "不要按行数给各家算票。它们测的是不同的石头，用的是不同的方法，有几篇还共用同一批数据。",
      en: "Do not count rows as votes. The works date different rocks by different methods, and some of them share data.",
    },
    {
      zh: "宽谷和江的纵剖面可以画在同一张图上：两条线的高程基准相同，宽谷的 0 公里在石鼓下游的江边。",
      en: "The profiles of the valley and the river can be drawn on one chart. Their heights share a datum; the valley’s 0 km is at the river, a little below Shigu.",
    },
    {
      zh: "581 米是今天的高差。拿它当江的下切量之前，要先加上谷底埋着的沉积物。",
      en: "The 581 m is a difference in height today. Before using it as the depth the river has cut, add the sediment buried under the valley floor.",
    },
  ],
  left: [
    { zh: "论文里的图、数据表和原文。请按 DOI 去找。", en: "The papers’ figures, data tables and text. Follow the DOIs." },
    { zh: "高程栅格。可以从 Copernicus 数据空间免费取得。", en: "The elevation grids, which are free from the Copernicus Data Space." },
    { zh: "各家古河道的坐标。论文多半只有示意图，从图上量下来的线误差有几公里，不宜当数据用。", en: "Coordinates for the old courses. Most papers give only a sketch, and a line read off one is out by kilometres and should not be used as data." },
  ],
  version: { zh: "第 1 版 · 2026 年 12 月 23 日", en: "Version 1 · 23 December 2026" },
  bibtex: `@misc{lee2026firstbend,
  author = {Lee, Dongxu},
  title  = {The First Bend of the Yangtze: why the river turned},
  year   = {2026},
  note   = {Version 1. Sources read by 23 December 2026},
  url    = {https://20240610ldx-hub.github.io/en/research/first-bend/download}
}`,
};
