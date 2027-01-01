/** What the supply study's download page offers (data/downloads.ts). The CSV files are written by
 *  tools/supply/analyse.py from the files tools/supply/fetch.py downloads; the rules are tools/supply/rule.md. */
import type { DataFile, DownloadInfo } from "../downloads";
import D from "./supply-chain-data.json";

const base = "/data/research/supply-chain";

export const supplyDownload: DownloadInfo = {
  intro: [
    {
      zh: "这里是研究的计算结果：每个“进口方×货类”格子的缺口、替代率和单价变化，上一年的同样比较，换定义后的 54 种结果，各供应方的到货量，以及海峡和港口的逐日、逐月序列。",
      en: "These are the study’s computed results: the shortfall, replacement and unit price of every importer-by-commodity cell, the same comparison a year earlier, the 54 results under changed definitions, arrivals by supplier, and the daily and monthly series for the strait and the ports.",
    },
    {
      zh: "原始贸易记录来自 UN Comtrade 的公开接口，港口与海峡数据来自 IMF PortWatch。两者都可能在事后修订；这里是 2026 年 12 月 31 日读到的版本。下载脚本和写在全量下载之前的研究规则都在站点仓库的 tools/supply 目录里。",
      en: "The raw trade records come from UN Comtrade’s public interface and the port and strait series from IMF PortWatch. Both may be revised later; this is what they showed on 31 December 2026. The download script and the rules written before the full download are in tools/supply in the site’s repository.",
    },
  ],
  files: [
    {
      path: `${base}/cells.csv`,
      title: { zh: "进口方 × 货类", en: "Importer by commodity" },
      format: "CSV",
      about: { zh: "主窗口（2026 年与 2025 年 4—7 月）里进表的每个格子。", en: "Every cell that entered the table in the main window, April–July 2026 against 2025." },
      fields: [
        ["r, c", { zh: "进口方（ISO 三字母，EUR 为欧盟 27 国）与货类", en: "Importer (ISO alpha-3, EUR for the EU of 27) and commodity" }],
        ["w0, w1", { zh: "两期总进口净重（千克）；稀有气体看价值", en: "Total imports in the two windows, net kilograms; rare gases are judged by value" }],
        ["g0, g1", { zh: "两期自沙特、阿联酋、卡塔尔、科威特、伊拉克、伊朗、巴林的进口", en: "Imports from Saudi Arabia, the Emirates, Qatar, Kuwait, Iraq, Iran and Bahrain" }],
        ["v0, v1", { zh: "两期总进口价值（美元）", en: "Value of total imports, US dollars" }],
        ["share, short, repl, price", { zh: "基期海湾份额、缺口、替代率、单价变化（定义见研究规则）", en: "Gulf share a year earlier, shortfall, replacement ratio, unit-value change, as defined in the rules" }],
        ["hhi0, hhi1", { zh: "两期供应方集中度（赫芬达尔指数）", en: "Supplier concentration in the two windows (Herfindahl index)" }],
      ],
    },
    {
      path: `${base}/placebo.csv`,
      title: { zh: "上一年的同样比较", en: "The same comparison a year earlier" },
      format: "CSV",
      about: { zh: "2025 年对 2024 年 4—7 月，海峡开着。用来划出平常起伏。", en: "April–July 2025 against 2024, with the strait open: the ordinary range." },
      fields: [["r, c, short", { zh: "进口方、货类、缺口", en: "Importer, commodity, shortfall" }]],
    },
    {
      path: `${base}/variants.csv`,
      title: { zh: "换定义以后", en: "Under changed definitions" },
      format: "CSV",
      about: { zh: "窗口、计量（重量或金额）、份额门槛、百分位的全部组合，以及每种组合下各条假设是否通过。", en: "Every combination of window, measure (weight or value), share threshold and percentile, and whether each hypothesis holds under it." },
      fields: [
        ["window, metric, share, pctl", { zh: "窗口、计量、基期海湾份额门槛、安慰剂百分位", en: "Window, measure, Gulf-share threshold, placebo percentile" }],
        ["cells, cut, big", { zh: "格子数、超出平常的缺口门槛、超出的格子数", en: "Cells, the ordinary-range cut, cells beyond it" }],
        ["h2 … h6", { zh: "各假设的统计量与是否通过", en: "The statistic and verdict of each hypothesis" }],
      ],
    },
    {
      path: `${base}/suppliers.csv`,
      title: { zh: "从哪里来", en: "Where it came from" },
      format: "CSV",
      about: { zh: "两个 4—7 月窗口里，每个进口方、每类货按点名供应方的到货量。", en: "Arrivals by named supplier for each importer and commodity in the two April–July windows." },
      fields: [["r, c, partner, base, current", { zh: "进口方、货类、供应方（联合国数字代码）、2025 年与 2026 年的量", en: "Importer, commodity, supplier (UN numeric code), 2025 and 2026 quantities" }]],
    },
    {
      path: `${base}/hormuz-daily.csv`,
      title: { zh: "海峡逐日过船", en: "Daily transits of the strait" },
      format: "CSV",
      about: { zh: "IMF PortWatch 按船舶定位信号估计的每日过船数，2024 年 1 月起。关掉应答器的船不在内。", en: "IMF PortWatch’s daily transit estimate from ship signals since January 2024. Ships that switched off are not in it." },
      fields: [["date, total, tanker, dry_bulk, container, other", { zh: "日期与各类船数", en: "Date and ships by type" }]],
    },
    {
      path: `${base}/ports-monthly.csv`,
      title: { zh: "海峡内外的装船量", en: "Cargo loaded inside and outside the strait" },
      format: "CSV",
      about: { zh: "海湾产油国港口按在海峡内（in）、海峡外（out）和阿曼（oman）分组的月度装船量（吨）。", en: "Monthly tonnes loaded at Gulf producers’ ports, grouped as inside the strait (in), outside it (out) and Oman." },
      fields: [["month, side, export, export_tanker, export_dry_bulk, export_container", { zh: "月份、分组、总量与分船型", en: "Month, group, total and by ship type" }]],
    },
    {
      path: `${base}/arrivals-monthly.csv`,
      title: { zh: "样本逐月到货", en: "The sample’s monthly arrivals" },
      format: "CSV",
      about: { zh: "2025 年 1 月至 2026 年 8 月，样本进口方每类货的总到货与从海湾的到货（千克；稀有气体为美元）。缺任一月记录的进口方不计入该类。", en: "January 2025 to August 2026: each commodity’s arrivals in the sample, in all and from the Gulf (kilograms; rare gases in US dollars). An importer missing any month is left out of that commodity." },
      fields: [["month, commodity, all, from_gulf", { zh: "月份、货类、总到货、来自海湾", en: "Month, commodity, all arrivals, from the Gulf" }]],
    },
    {
      path: `${base}/portwatch-check.csv`,
      title: { zh: "海关与船舶信号对账", en: "Customs set against ship signals" },
      format: "CSV",
      about: { zh: "4—7 月，海关记下的液体与气体货净重，与 PortWatch 估计的油轮到港量并排。最后三行（中国、韩国、中国台湾）只有后者。", en: "April–July: customs net weight of liquids and gases beside PortWatch’s tanker cargo landed. The last three rows (China, South Korea, Taiwan) have only the latter." },
      fields: [["importer, customs_2025, customs_2026, portwatch_2025, portwatch_2026", { zh: "进口方，海关两年（千克），PortWatch 两年（吨）", en: "Importer; customs, both years (kg); PortWatch, both years (tonnes)" }]],
    },
    // listed once the monthly nickel exports have been downloaded
    ...(D.nickel.months.length
      ? [
    {
      path: `${base}/indonesia-nickel.csv`,
      title: { zh: "印尼镍产品出口", en: "Indonesia’s nickel exports" },
      format: "CSV",
      about: { zh: "高压酸浸产品的下游：印尼逐月出口的镍冶炼中间品、镍锍和硫酸镍（吨）。", en: "Downstream of sulphur: Indonesia’s monthly exports of nickel intermediates, matte and sulphate, tonnes." },
      fields: [["month, hs750110_t, hs750120_t, hs750300_t, hs282540_t", { zh: "月份与四个税号的出口吨数", en: "Month and tonnes under four tariff codes" }]],
    },
        ] satisfies DataFile[]
      : []),
  ],
  steps: [
    { zh: "读 tools/supply/rule.md：问题、数据、指标、假设，以及每一次修订时已经看过什么。", en: "Read tools/supply/rule.md: the question, data, measures, hypotheses, and what had been seen at each amendment." },
    { zh: "python -I tools/supply/fetch.py <目录>：下载 PortWatch、Comtrade 和世界银行价格表。Comtrade 公开接口有按小时的调用配额，脚本会自己等。", en: "python -I tools/supply/fetch.py <folder> downloads PortWatch, Comtrade and the World Bank price sheet. Comtrade’s public interface has an hourly quota, which the script waits out." },
    { zh: "python -I tools/supply/analyse.py <目录>：生成页面读的 JSON 和这里的 CSV。", en: "python -I tools/supply/analyse.py <folder> writes the JSON the pages read and the CSVs here." },
  ],
  left: [
    { zh: "中国、韩国和中国台湾没有进入月度样本：Comtrade 里还没有它们 2026 年的月度记录。", en: "China, Korea and Taiwan are not in the monthly sample: Comtrade has no 2026 months for them yet." },
    { zh: "自阿曼的进口不算海湾来货；阿曼港口在海峡外。", en: "Imports from Oman are not counted as Gulf supply; its ports lie outside the strait." },
    { zh: "暗船只用 EIA 的季度石油通量，不自行估计。", en: "Dark ships are taken only from EIA’s quarterly oil flows, not estimated here." },
  ],
  version: { zh: "2026-12-31 版", en: "Version of 31 December 2026" },
  bibtex: `@misc{lee2027strait,
  author = {Dongxu Lee},
  title = {After the strait shut: which cargoes were replaced},
  year = {2027},
  month = jan,
  url = {https://20240610ldx-hub.github.io/en/research/supply-chain}
}`,
};
