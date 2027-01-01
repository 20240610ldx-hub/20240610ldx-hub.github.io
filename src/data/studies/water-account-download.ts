/** What the water study's download page offers. Files are written by tools/water/export.py. */
import type { DownloadInfo } from "../downloads";

const t = (zh: string, en: string) => ({ zh, en });
const base = "/data/research/ai-water-energy";

export const waterDownload: DownloadInfo = {
  intro: [
    t(
      "这里是研究用到的全部数字：公开的“每次回答”数字、美国数据中心总账、各燃料耗水系数、水库分摊表、八个电网区的三种换算、站点表和爱尔兰年度序列，外加两座假想机房的情景表和出处清单。",
      "Every number the study uses: the public per-answer figures, the US data-centre account, water factors by fuel, the reservoir allocation tables, three recalculations for eight grid regions, the site table and Ireland's series, plus the scenario table for two hypothetical halls and the list of sources.",
    ),
    t(
      "情景表与区域表是本文换算或设定的结果，其余为引述；引述的数字请按来源的口径和许可使用。",
      "The scenario and region tables are the study's own calculations and settings; the rest are quoted, and carry their sources' definitions and terms.",
    ),
  ],
  files: [
    {
      path: `${base}/water-figures.json`, format: "JSON", title: t("全部数字（图表数据）", "All numbers behind the figures"),
      about: t("按图分组，字段名即含义。", "Grouped by figure; field names say what they hold."),
      fields: [
        ["answers", t("每次回答的公开数字：毫升、假设电量（瓦时）、边界（site 现场，both 现场加发电，lca 生命周期，unstated 未说明）。", "Per-answer figures: mL, assumed Wh, scope (site, both, lca, unstated).")],
        ["lbnl, fuels", t("美国 2023 年总账（太瓦时、十亿升、升/度）；各燃料耗水中位数（原单位 gal/MWh）。", "US 2023 account (TWh, billion L, L/kWh); median water by fuel (gal/MWh).")],
        ["bakken, allocation", t("一座水库八种分摊（升/度）；按装机和用途数的分摊系数。", "One reservoir under eight rules (L/kWh); allocation shares by size and number of purposes.")],
        ["grid, egrid2023", t("八个区域和全美在三种水库规则下的系数（升/度）；各子区域燃料占比（%）。", "Factors for eight regions and the US under three rules (L/kWh); fuel mix by subregion (%).")],
        ["meta, cooling, iea, ireland, dalles", t("站点用电与估计耗水、冷却方案读图值、国际能源署指标、爱尔兰年度序列、达尔斯份额。", "Site electricity and estimated water, cooling systems read from a chart, IEA indicators, Irish series, The Dalles shares.")],
      ],
    },
    {
      path: `${base}/water-regions.csv`, format: "CSV", title: t("八个电网区的三种换算", "Eight grid regions, three rules"),
      about: t("本文按 Lee 等 2018 的表换算。", "Our recalculation from Lee et al. 2018."),
      fields: [
        ["region, name_zh, name_en", t("区域代号与中英文名；US 为全美。", "Region code and names in Chinese and English; US is the national grid.")],
        ["none_…, shared_…, all_L_per_kWh", t("水库蒸发不记、按用途分摊、全记时的电网系数（升/度）。", "Grid factor with none, shared or all reservoir evaporation charged (L/kWh).")],
        ["hydro_share_pct", t("水电占该区发电量的百分比。", "Hydro's share of generation in the region, %.")],
      ],
    },
    {
      path: `${base}/water-halls.csv`, format: "CSV", title: t("两座假想机房的情景表", "Scenario table for two hypothetical halls"),
      about: t("1 兆瓦 IT 负载、全年运行；甲 PUE 1.35、现场 0.02 升/度，乙 1.20、0.70。", "1 MW of IT all year; A: PUE 1.35, 0.02 L/kWh on site; B: 1.20, 0.70."),
      fields: [
        ["power_factor_L_per_kWh, case", t("发电端系数及其出处标签。", "Power factor and which figure it is.")],
        ["A_site_thousand_m3 … B_total_thousand_m3", t("甲、乙一年现场、发电端与合计耗水（千立方米）。", "A and B: yearly water on site, at generation and in total (thousand m³).")],
        ["A_minus_B_m3", t("甲减乙（立方米）；负数表示甲更省水。", "A minus B (m³); negative means A consumes less.")],
      ],
    },
    {
      path: `${base}/water-sources.csv`, format: "CSV", title: t("出处清单", "Sources"),
      about: t("与报告注释相同。", "The same as the report's notes."),
      fields: [["key, source, url", t("引用键、出处名称、链接。", "Citation key, source and link.")]],
    },
  ],
  steps: [
    t("区域系数：电网系数减去水电贡献得热电等部分；水电贡献除以分摊系数得水电份额；乘以不分摊系数即“全记”，不加水电即“不记”。", "Region factors: grid factor minus hydro's contribution gives the rest; contribution over the shared factor gives hydro's share; times the unshared factor gives “all”, leaving hydro out gives “none”."),
    t("两座机房：一年水量 = 8,760,000 度 IT 电 ×（现场强度 + PUE × 发电端系数），单位升。", "The halls: yearly litres = 8,760,000 IT kWh × (site intensity + PUE × power factor)."),
    t("打平点：（乙现场 − 甲现场）÷（甲 PUE − 乙 PUE）。", "Tie point: (B site − A site) ÷ (A PUE − B PUE)."),
    t("站点表：加权平均 = 估计耗水之和 ÷ 用电之和；剔除一处时分子分母同时扣除。", "Site table: weighted mean = summed water over summed electricity; drop a site from both."),
  ],
  left: [
    t("中国数据中心与水库的数据没有纳入，因为没有找到可逐项核对的公开序列。", "Chinese data centres and reservoirs are left out for lack of public series that can be checked line by line."),
    t("报纸的邮件估计、国际能源署 2026 年总量、USGS 的人均用水和达尔斯的市政年水量只读到二手资料，已在出处中标明。", "The newspaper email estimate, the IEA's 2026 totals, the USGS per-person figure and The Dalles' yearly city records were read second-hand, as the sources say."),
  ],
  version: t("2026 年 12 月 · 第三版（重写）", "December 2026 · Third edition (rebuilt)"),
  bibtex: `@misc{lee2026water,\n  author = {Lee, Dongxu},\n  title = {A bottle or five drops: whose water is it when AI answers},\n  year = {2026},\n  url = {https://20240610ldx-hub.github.io/en/research/ai-water-energy/}\n}`,
};
