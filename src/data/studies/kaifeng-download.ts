/** The list of cities, site records and bibliography join by ID, never by depth. */
import type { DownloadInfo } from "../downloads";

const base = "/data/research/kaifeng";
export const kaifengDownload: DownloadInfo = {
  intro: [
    {
      zh: "第一张表列出常说的六座城。第二张表按地点记下墙、路、河岸和洪水留下的痕迹。第三张表列出所依据的九份材料和链接。三张表都附有英文。",
      en: "The first table gives one familiar list of six cities. The second records walls, roads, riverbanks and flood deposits by site. The third links to the nine sources. All three tables are bilingual.",
    },
    {
      zh: "39 条记录中，12 条给出地表或路面以下的深度，2 条给出样本海拔，12 条给出长、宽、高或厚度。其余 13 条只记位置、叠压关系或判断，不填米数。",
      en: "Of the 39 records, 12 give depths below ground or street level, 2 give sample elevations and 12 give lengths, widths, heights or thicknesses. The other 13 describe locations, relationships or interpretations without a measurement in metres.",
    },
  ],
  files: [
    {
      path: `${base}/cities.csv`,
      title: { zh: "六座城怎样数", en: "Counting the six cities" },
      format: "CSV",
      about: { zh: "按河南博物院所记刘春迎讲座的分法排列。序号不是地层号。", en: "In the order given in Henan Museum’s account of Liu Chunying’s lecture. The numbers do not identify strata." },
      fields: [
        ["entry, period, name", { zh: "序号、时期和城名；_zh 和 _en 分别为中文、英文", en: "Entry number, period and name. The suffixes _zh and _en mark Chinese and English" }],
        ["case", { zh: "一处或几处遗迹能说明什么，还缺什么", en: "What particular remains can tell us and what is missing" }],
        ["records, sources", { zh: "另两张表中的记录号、出处代号；多项用分号隔开", en: "Record and source IDs in the other two tables, separated by semicolons" }],
      ],
    },
    {
      path: `${base}/evidence.csv`,
      title: { zh: "逐处核对的 39 条记录", en: "39 records by site" },
      format: "CSV",
      about: { zh: "一条记录只记一项量值或关系。同一遗迹可以占多行，不等于多次发掘。", en: "One measurement or relationship per row. Several rows may describe one feature, not separate excavations." },
      fields: [
        ["id, site, period, claim", { zh: "记录号、地点、所涉年代和具体所见或判断", en: "Record ID, location, period and the observation or inference" }],
        ["level", { zh: "observed 材料报告的所见，interpretation 推断，synthesis 跨点概括。等级针对本条主张，不表示亲历发掘", en: "observed: a reported observation; interpretation: an inference; synthesis: comparison across sites. These describe the claim, not first-hand access" }],
        ["measure", { zh: "depth 埋深，elevation 高程，length 长，width 宽，height 高，thickness 厚，none 无量值", en: "Depth, elevation, length, width, height or thickness. none means no measurement" }],
        ["reference", { zh: "ground 当地地表，street 当时路面，amsl 平均海平面。其余量的是探沟 trench、构筑物 structure、缺口 gap 或堆积 deposit 本身；none 不适用", en: "ground: local surface; street: road at excavation; amsl: mean sea level. Other dimensions refer to the trench, structure, gap or deposit itself. none: not applicable" }],
        ["qualifier", { zh: "value 原报单值，about 约，nearly 近，over 超过，deepest 最深处，interval 同一遗迹所占区间，range 多处见到的数值范围", en: "value: reported single figure; about, nearly, over and deepest preserve the source’s wording. interval spans one feature; range covers variation in reported values" }],
        ["low_m, high_m", { zh: "单位米。单值和门槛只填 low_m，配合 qualifier 读；双值由小到大。空格不是零", en: "Metres. Single figures and thresholds use low_m with qualifier. Pairs run from smaller to larger. Blanks are not zeros" }],
        ["source, locator", { zh: "出处代号和刊页、图表或段落", en: "Source ID and printed page, figure, table or passage" }],
      ],
    },
    {
      path: `${base}/sources.csv`,
      title: { zh: "九份材料的出处", en: "The nine sources" },
      format: "CSV",
      about: { zh: "转存或转载另作说明。G 只列原站链接，未能直连。题名附另一种语言的释名。", en: "Reprints are noted. G links only to the original site, which could not be reached directly. Translated titles are supplied for reference." },
      fields: [
        ["id, year, kind", { zh: "代号、刊发或上网年份、类别。field 发掘者撰文、项目介绍或实测论文，review 综述，report 报道，history 讲座纪要或地方史", en: "ID, publication or posting year and type: field accounts and research, review, news report or historical account" }],
        ["author, title, url, read", { zh: "作者或发布机构、题名、链接，以及本研究读了哪里、怎样使用", en: "Author or institution, title, link and what was consulted and used" }],
      ],
    },
  ],
  steps: [
    {
      zh: "先在六城表选一个名字。比如汴州，沿 records 找到 R3 和 J1，一个在西门，一个在北墙，不能首尾相接。",
      en: "Pick a name in the cities table. For Bianzhou, follow records to R3 and J1. One is at the west gate and the other at the north wall. They cannot be stacked end to end.",
    },
    {
      zh: "再读记录的 measure 和 reference。地下 3 至 11 米是 R2 一段墙体占的区间。WED 的 4.5 至 8 米是勘探见到夯土的深度范围。只有前一组数能用来读出一段墙体占了多高。",
      en: "Read measure and reference together. At R2 a wall extends from 3 to 11 m down. At WED probing encountered rammed earth at depths ranging from 4.5 to 8 m. Only the first pair describes the vertical extent of a wall.",
    },
    {
      zh: "按 source 回查出处。新郑门论文图 3 的纵轴有采样深度，图 9c 用的是海拔。表 1 的两个样本按原报高程录入，未从插图反算。",
      en: "Follow source back to the publication. In the Xinzheng study, figure 3 includes sampling depth and figure 9c uses elevation. The two sample elevations come from table 1, not measurements off a drawing.",
    },
  ],
  left: [
    { zh: "原文、照片、剖面图和探方图。可按出处链接查阅。", en: "Source texts, photographs, sections and trench plans. Follow the source links." },
    { zh: "统一的全城深度表。不同地点的地表高程未能逐一核对，大梁的估计埋深也没有当作实测。", en: "A city-wide depth scale. Surface elevations could not be verified for every site, and the estimate for Daliang was not treated as a measurement." },
  ],
  version: { zh: "第 1 版 · 2026 年 12 月 26 日", en: "Version 1 · 26 December 2026" },
  bibtex: `@misc{lee2026kaifeng,
  author = {Lee, Dongxu},
  title  = {The six cities beneath Kaifeng},
  year   = {2026},
  note   = {Version 1. Sources checked by 26 December 2026},
  url    = {https://20240610ldx-hub.github.io/en/research/kaifeng/download}
}`,
};
