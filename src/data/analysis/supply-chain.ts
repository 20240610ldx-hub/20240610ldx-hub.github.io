/**
 * The report of the supply study. Figures the page draws itself stand at { slot } blocks (views/SupplyView.astro);
 * every number that can be computed is read from studies/supply-chain-data.json or tools/supply/eia.json.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import D from "../studies/supply-chain-data.json";
import EIA from "../../../tools/supply/eia.json";

const a = (href: string, text: string) => `<a href="${href}" rel="noopener">${text}</a>`;

// ---------------------------------------------------------------- numbers
type Cell = { r: string; c: string; share: number; short: number; repl: number | null; price: number | null; w0: number; w1: number };
const cells = D.cells as Cell[];
const cell = (r: string, c: string) => cells.find((x) => x.r === r && x.c === c)!;
const com = D.commodities as Record<string, { share: number; short: number; repl: number | null; n: number }>;
const S = D.stepped as Record<string, { world: number[]; by: Record<string, number[]> }>;
const GULF = ["682", "784", "634", "414", "368", "364", "48"];
/** the sample's arrivals from one supplier (or the whole Gulf), million tonnes, both windows */
const from = (c: string, q: string) => {
  const v = q === "gulf" ? GULF.reduce((s, g) => [s[0] + (S[c].by[g]?.[0] ?? 0), s[1] + (S[c].by[g]?.[1] ?? 0)], [0, 0]) : S[c].by[q] ?? [0, 0];
  return [v[0] / 1e9, v[1] / 1e9];
};
const world = (c: string) => [S[c].world[0] / 1e9, S[c].world[1] / 1e9];
const chg = (c: string, q: string) => from(c, q)[1] - from(c, q)[0];
const flowOf = (key: string, q: number) => (D.cellFlows as Record<string, number[][]>)[key]?.find((f) => f[0] === q) ?? [q, 0, 0];
const V = D.verdicts;
const variants = D.variants as Record<string, any>[];
const count = (h: string) => variants.filter((v) => v[h]?.holds === true).length;
const judged = (h: string) => variants.filter((v) => v[h] && v[h].holds !== null && v[h].holds !== undefined).length;

const h = D.hormuz;
const t0 = Date.parse(h.start);
const at = (d: string) => Math.round((Date.parse(d) - t0) / 864e5);
const mean = (x: number[]) => x.reduce((s, v) => s + v, 0) / x.length;
const avg2025 = mean(h.total.slice(at("2025-01-01"), at("2026-01-01")));
const after = mean(h.total.slice(at("2026-03-01")));
const m = D.hormuz.monthly as Record<string, Record<string, number>>;
const pw = D.readings.portwatch as Record<string, Record<string, number[]>>;
const ais = (q: string) => pw.hormuz[q][1] / pw.hormuz[q.replace("26", "25")][1];
const eiaOil = (q: string) => EIA.oil_mbd.hormuz[EIA.quarters.indexOf(q)] / EIA.oil_mbd.hormuz[EIA.quarters.indexOf(q.replace("26", "25"))];
const H1 = D.h1;
// PortWatch shows Fujairah loading less; EIA's tanker tracking has it rising from 1.0 to 1.7 million barrels a day
const FUJ = D.ports.by.find((x) => x.id === "port362")!;
const H1fuj = (H1.export.out1 - H1.export.out0 - FUJ["cur.export"] + FUJ["base.export"] * 1.7) / (H1.export.in0 - H1.export.in1);
const lost = (k: "export" | "export_tanker" | "export_dry_bulk" | "export_container") => (H1[k].in0 - H1[k].in1) / 1e6;
const gained = (k: "export" | "export_tanker" | "export_dry_bulk" | "export_container") => (H1[k].out1 - H1[k].out0) / 1e6;
const O = D.outlets;
const outlet = (k: "yanbu", month: string) => O[k][O.months.indexOf(month)] / 1e4; // 万吨
const nk = D.nickel as { months: string[]; "750120": number[] };
const nkSum = (y: string) => ["04", "05", "06", "07"].reduce((s, mm) => s + nk["750120"][nk.months.indexOf(`${y}${mm}`)], 0) / 1e3;
const idn = D.monthly.single["IDN|sulphur"];
const idnGulf = (month: string) => idn.gulf[idn.months.indexOf(month)] / 1e6;
const idnPrice = (month: string) => (idn.value[idn.months.indexOf(month)] / idn.all[idn.months.indexOf(month)]) * 1000;
const phos = (q: string) => chg("phosphates", q) * 1000; // thousand tonnes
const stocks = EIA.stocks.mb as Record<string, number[]>;
const jpnCrudeLost = (cell("JPN", "crude").w0 - cell("JPN", "crude").w1) / 1e9; // million tonnes
const indCrudeLost = (cell("IND", "crude").w0 - cell("IND", "crude").w1) / 1e9;

const pct = (x: number) => `${Math.round(Math.abs(x) * 100)}%`;
const f0 = (x: number) => Math.round(x).toLocaleString("en-US");
const f1 = (x: number) => x.toFixed(1);
const f2 = (x: number) => x.toFixed(2);
const sh = (x: number) => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toFixed(2);
const wanT = (mt: number) => `${(Math.abs(mt) * 100).toFixed(0)} 万吨`;

const big = cells.filter((c) => c.short > V.cut).sort((x, y) => y.short - x.short);
const replaced = cells.filter((c) => c.repl !== null && c.repl >= 0.25).length;

// ---------------------------------------------------------------- sources
const notes = [
  `Congressional Research Service，${a("https://crsreports.congress.gov/product/pdf/R/R45281", "R45281")}，<i>The Strait of Hormuz: Security Developments and Impacts on Oil, Gas, and Other Commodities</i>，2026 年 8 月 7 日更新。时间线见第 3—6 页，份额与各类货见第 1、13—14 页。`,
  `IMF PortWatch，${a("https://portwatch.imf.org/datasets/daily-chokepoints-data/explore", "Daily Chokepoints Data")} 与 ${a("https://portwatch.imf.org/", "Daily Ports Data")}，2026 年 12 月 29 日更新，读取日 12 月 31 日。来源：UN Global Platform、IMF PortWatch。`,
  `EIA，${a("https://www.eia.gov/outlooks/steo/report/energysecurity/article.php", "Global Energy Security Data")}（《短期能源展望》2026 年 11 月版所附），表 1、2、4。`,
  `EIA，${a("https://www.eia.gov/todayinenergy/detail.php?id=68684", "Pipelines bypassing Strait of Hormuz provide critical outlets for Middle East crude oil")}，2026 年 12 月 30 日。`,
  `EIA，${a("https://www.eia.gov/todayinenergy/detail.php?id=65504", "Amid regional conflict, the Strait of Hormuz remains critical oil chokepoint")}，2025 年 6 月 16 日。`,
  `路透社（经 MarineLink 转载），${a("https://www.marinelink.com/news/saudi-red-sea-crude-exports-go-dark-542044", "Saudi Red Sea Crude Exports Go Dark Amidst Houthi Threat")}，2026 年 8 月 12 日。引 Kpler 与 Vortexa 分析师。`,
  `半岛电视台，${a("https://www.aljazeera.com/news/2026/9/12/saudi-arabia-shuts-critical-oil-pipeline-after-drone-attack-what-happened", "Saudi Arabia shuts critical oil pipeline after drone attack")}，2026 年 9 月 12 日。`,
  `Middle East Monitor，${a("https://www.middleeastmonitor.com/20261231-strait-of-hormuz-traffic-remains-81-below-pre-war-levels-amid-war-blockades-in-2026/", "Strait of Hormuz traffic remains 81% below pre-war levels")}，2026 年 12 月 31 日。据阿纳多卢通讯社与 Kpler。`,
  `UN Comtrade，${a("https://comtradeplus.un.org/", "月度商品贸易数据")}，经公开接口读取，2026 年 12 月 31 日至 2027 年 1 月 1 日。`,
  `USGS，Mineral Commodity Summaries 2026：${a("https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-sulfur.pdf", "硫")}、${a("https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-helium.pdf", "氦与稀有气体")}。`,
  `Global Trade Alert，${a("https://globaltradealert.org/state-act/95109-russia-temporary-ban-on-export-of-certain-types-of-sulfur-4-november-to-31-december-2025/", "Russia: temporary ban on export of certain types of sulphur")}：2025 年 11 月 4 日起，现延至 2027 年 3 月 31 日。`,
  `CRU，${a("https://www.bcinsight.crugroup.com/2026/05/27/chinas-sulphuric-acid-export-halt-tightens-global-supply/", "China’s sulphuric acid export halt tightens global supply")}，2026 年 5 月 27 日。`,
  `ECHEMI，${a("https://www.echemi.com/cms/2963218.html", "市场快讯")}，2026 年 4 月 15 日：中国自 3 月 1 日至 8 月 31 日暂停磷酸一铵、磷酸二铵出口审批。`,
  `路透社（经 The Western Producer 转载），${a("https://www.producer.com/daily/moroccan-fertilizer-maker-ocp-expects-output-to-drop-30-per-cent-in-q2-sources-say/", "Moroccan fertilizer maker OCP expects output to drop 30 per cent in Q2")}，2026 年 4 月 7 日。`,
];
const notesEn = [
  `Congressional Research Service, ${a("https://crsreports.congress.gov/product/pdf/R/R45281", "R45281")}, <i>The Strait of Hormuz: Security Developments and Impacts on Oil, Gas, and Other Commodities</i>, updated 7 August 2026. Timeline on pp. 3–6; shares by commodity on pp. 1 and 13–14.`,
  `IMF PortWatch, ${a("https://portwatch.imf.org/datasets/daily-chokepoints-data/explore", "Daily Chokepoints Data")} and ${a("https://portwatch.imf.org/", "Daily Ports Data")}, updated 29 December 2026, read 31 December. Sources: UN Global Platform; IMF PortWatch.`,
  `EIA, ${a("https://www.eia.gov/outlooks/steo/report/energysecurity/article.php", "Global Energy Security Data")} (with the November 2026 Short-Term Energy Outlook), Tables 1, 2 and 4.`,
  `EIA, ${a("https://www.eia.gov/todayinenergy/detail.php?id=68684", "Pipelines bypassing Strait of Hormuz provide critical outlets for Middle East crude oil")}, 30 December 2026.`,
  `EIA, ${a("https://www.eia.gov/todayinenergy/detail.php?id=65504", "Amid regional conflict, the Strait of Hormuz remains critical oil chokepoint")}, 16 June 2025.`,
  `Reuters via MarineLink, ${a("https://www.marinelink.com/news/saudi-red-sea-crude-exports-go-dark-542044", "Saudi Red Sea Crude Exports Go Dark Amidst Houthi Threat")}, 12 August 2026, quoting analysts at Kpler and Vortexa.`,
  `Al Jazeera, ${a("https://www.aljazeera.com/news/2026/9/12/saudi-arabia-shuts-critical-oil-pipeline-after-drone-attack-what-happened", "Saudi Arabia shuts critical oil pipeline after drone attack")}, 12 September 2026.`,
  `Middle East Monitor, ${a("https://www.middleeastmonitor.com/20261231-strait-of-hormuz-traffic-remains-81-below-pre-war-levels-amid-war-blockades-in-2026/", "Strait of Hormuz traffic remains 81% below pre-war levels")}, 31 December 2026, citing Anadolu and Kpler.`,
  `UN Comtrade, ${a("https://comtradeplus.un.org/", "monthly merchandise trade")}, read through the public interface between 31 December 2026 and 1 January 2027.`,
  `USGS, Mineral Commodity Summaries 2026: ${a("https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-sulfur.pdf", "sulfur")}; ${a("https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-helium.pdf", "helium and rare gases")}.`,
  `Global Trade Alert, ${a("https://globaltradealert.org/state-act/95109-russia-temporary-ban-on-export-of-certain-types-of-sulfur-4-november-to-31-december-2025/", "Russia: temporary ban on export of certain types of sulphur")}: from 4 November 2025, now to 31 March 2027.`,
  `CRU, ${a("https://www.bcinsight.crugroup.com/2026/05/27/chinas-sulphuric-acid-export-halt-tightens-global-supply/", "China’s sulphuric acid export halt tightens global supply")}, 27 May 2026.`,
  `ECHEMI, ${a("https://www.echemi.com/cms/2963218.html", "market flash")}, 15 April 2026: China stopped approving MAP and DAP exports from 1 March to 31 August.`,
  `Reuters via The Western Producer, ${a("https://www.producer.com/daily/moroccan-fertilizer-maker-ocp-expects-output-to-drop-30-per-cent-in-q2-sources-say/", "Moroccan fertilizer maker OCP expects output to drop 30 per cent in Q2")}, 7 April 2026.`,
];

// ---------------------------------------------------------------- tables
const hypTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["假设（写在看数之前）", "怎样算不成立", "结果", "54 种量法里"] : ["Hypothesis (written before the data)", "Fails if", "Result", "Of 54 measures"],
    rows: zh
      ? [
          ["H1 绕行补回不到海湾少运量的一半", "补回超过一半", `成立：按吨补回 ${pct(H1.export.back ?? 0)}`, "只看装船量"],
          ["H2 缺口看货不看国", "进口方能解释的不少于货类", `不成立：两者调整 R² 都接近零（${f2(V.h2.commodity)}、${f2(V.h2.reporter)}）`, `${count("h2")}/${judged("h2")} 成立`],
          ["H3 副产品更难补", "副产品替代率中位数不低于主产品", `成立：${pct(V.h3.byproduct ?? 0)} 对 ${pct(V.h3.main ?? 0)}`, `${count("h3")}/${judged("h3")}`],
          ["H4 有买不到，也有不买了", "超出平常的格子单价一律大涨", `成立：${V.h4.n} 格里 ${V.h4.jumped} 格大涨、${V.h4.flat} 格持平`, `${count("h4")}/${judged("h4")}`],
          ["H5 经海峡份额排不出缺口次序", "秩相关不低于 0.6", `成立：秩相关 ${sh(V.h5.rho ?? 0)}`, `${count("h5")}/${judged("h5")}`],
          ["H6 补回来的依赖更集中", "来源更集中的格子不过半", `不成立：${V.h6!.n} 格里只有 ${V.h6!.up} 格更集中`, `${count("h6")}/${judged("h6")}`],
        ]
      : [
          ["H1 Bypass wins back under half of what Gulf ports lost", "more than half", `Holds: ${pct(H1.export.back ?? 0)} by weight`, "loadings only"],
          ["H2 The shortfall depends on the good, not the importer", "importer explains as much or more", `Fails: both adjusted R² near zero (${f2(V.h2.commodity)}, ${f2(V.h2.reporter)})`, `holds in ${count("h2")}/${judged("h2")}`],
          ["H3 By-products are harder to replace", "median replacement not below main products’", `Holds: ${pct(V.h3.byproduct ?? 0)} against ${pct(V.h3.main ?? 0)}`, `${count("h3")}/${judged("h3")}`],
          ["H4 Some could not buy, some did not", "every large shortfall came with a price jump", `Holds: of ${V.h4.n}, ${V.h4.jumped} jumped, ${V.h4.flat} held`, `${count("h4")}/${judged("h4")}`],
          ["H5 The Gulf share does not rank shortfalls", "rank correlation 0.6 or more", `Holds: ${sh(V.h5.rho ?? 0)}`, `${count("h5")}/${judged("h5")}`],
          ["H6 Replacement concentrates dependence", "under half of replaced cells more concentrated", `Fails: ${V.h6!.up} of ${V.h6!.n}`, `${count("h6")}/${judged("h6")}`],
        ],
    caption: zh ? "表 1. 六条假设及判定。主量法：4—7 月、按净重、海湾份额不低于 10%、第 95 百分位。" : "Table 1. The six hypotheses and their verdicts. Main measure: April–July, net weight, Gulf share at least 10%, 95th percentile.",
    stack: true,
  },
});

const threeTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["货类", "别的出口", "别处增产", "现成库存", "样本里看到的"] : ["Cargo", "Another way out", "Other producers", "Stocks to draw", "In the sample"],
    rows: zh
      ? [
          ["原油", "有：两条管道、富查伊拉、杰伊汉", "美国、委内瑞拉、巴西、俄罗斯", "多国有战略储备", `合计少 ${pct(1 - world("crude")[1] / world("crude")[0])}，日本少 ${pct(cell("JPN", "crude").short)}`],
          ["液化天然气", "没有", "美国、挪威等", "库存周期短", `合计几乎持平`],
          ["尿素", "没有（干散货）", "土库曼斯坦、尼日利亚、埃及等", "因国而异", `合计持平；印度反而多进`],
          ["硫磺", "没有", "加拿大（油气副产，增产慢）", "摩洛哥等有备货", `合计少 ${pct(1 - world("sulphur")[1] / world("sulphur")[0])}，单价大涨`],
          ["氦等稀有气体", "没有", "美国（气田副产）", "洞穴储氦有限", "按金额下降，单价变化不一"],
        ]
      : [
          ["Crude oil", "Yes: two pipelines, Fujairah, Ceyhan", "US, Venezuela, Brazil, Russia", "Strategic reserves in several", `down ${pct(1 - world("crude")[1] / world("crude")[0])}; Japan ${pct(cell("JPN", "crude").short)}`],
          ["LNG", "No", "US, Norway and others", "Short cycle", "about flat in total"],
          ["Urea", "No (dry bulk)", "Turkmenistan, Nigeria, Egypt and others", "Varies", "flat in total; India bought more"],
          ["Sulphur", "No", "Canada (a by-product, slow to grow)", "Morocco held stocks", `down ${pct(1 - world("sulphur")[1] / world("sulphur")[0])}, prices jumped`],
          ["Helium and rare gases", "No", "US (from gas fields)", "Limited cavern storage", "down by value, unit prices mixed"],
        ],
    caption: zh ? "表 2. 读一个咽喉时先填的三列。前三列是本文作者按出处所作的归纳（判断），最后一列是样本 16 方合计（计算）。" : "Table 2. Three columns to fill in before reading a chokepoint. The first three are the author’s reading of the sources (judgment); the last is the sample’s total (computation).",
    stack: true,
  },
});

// ---------------------------------------------------------------- text
const zh: Analysis = {
  title: "海峡关上以后：哪些货补得回来",
  dek: "霍尔木兹中断十个月。经它运出的石油、天然气、化肥、硫磺和铝，缺口最后由谁补上？把海湾装了多少、别处多装了多少、16 个进口方实际收到多少，一笔一笔对起来。",
  date: "2027 年 1 月",
  minutes: 24,
  blocks: [
    { h: "问题", id: "why" },
    `2026 年 2 月 28 日，美国和以色列开始打击伊朗，霍尔木兹海峡随即几乎停航[^1]。2025 年，船舶定位信号平均每天记录到 ${f0(avg2025)} 艘船过峡；3 月 2 日只剩 4 艘[^2]。此后十个月海峡时开时关，始终没有回到原来的样子。`,
    "这一年里，人们反复引用同一类数字：全球海运石油的四分之一、液化天然气的近五分之一要经过这里[^1]。这些份额说的是危机之前有多少货走这条路，常被直接读成“这么多货会没有”。可是货不是水管里的水。买家会换卖家，卖家会换出口，储备会放出来，有人干脆不买了。",
    "所以这项研究问的是：<b>经霍尔木兹运出的货，缺口最后由谁补上？为什么有些补得上，有些补不上？</b>做法是对 16 个进口方和 14 类货，比较海关记下的 2026 年 4—7 月与 2025 年同月的进口量，再配上港口装船量和海峡过船数。开场末尾那个问题的答案就在下面。",
    { slot: "guess" },
    `先说最要紧的一条：<b>经海峡的份额几乎排不出缺口的次序。</b>样本里液化石油气基期有 ${pct(com.lpg.share)} 来自海湾，进口只少了 ${pct(com.lpg.short)}；成品油的海湾份额不到三成，却少了 ${pct(com.products.short)}。缺口大小取决于别的东西：有没有别的出口，别处能不能增产，买家能不能放储备、抢货源，以及这种货是不是别的产品的副产品。`,

    { h: "海峡几乎空了", id: "strait" },
    `按 PortWatch 的估计，2025 年平均每天 ${f0(avg2025)} 艘船过峡，其中一半多是油轮。2026 年 3 月以后的平均数是 ${f1(after)} 艘[^2]。`,
    "停航以后的经过，据美国国会研究服务部的梳理[^1]：4 月 7 日美伊停火两周，通行没有恢复；4 月 13 日美国开始封锁伊朗港口，持续到 6 月中旬；5 月 3 日美方尝试护航通行（“自由计划”），两天后暂停；6 月 17 日两国签署谅解备忘录，伊朗承诺在 60 天内安排商船免费通行；7 月 7—8 日冲突再起，备忘录作废；8 月初美国重新封锁。与此同时，胡塞武装 7 月 20 日宣布对沙特实施海上禁运，红海一侧也不安全了[^6]。",
    `备忘录之后有过一次回升：6 月日均 ${f1(m.hormuz["2026-06"])} 艘，7 月 ${f1(m.hormuz["2026-07"])} 艘，8 月以后回到每天三到五艘。`,
    { slot: "transits" },
    `别的水道没有同样的断崖。马六甲海峡从 2025 年平均每天约 ${f0(mean(Object.entries(m.malacca).filter(([k]) => k.startsWith("2025")).map(([, v]) => v)))} 艘降到 2026 年 11 月的 ${f0(m.malacca["2026-11"])} 艘，苏伊士运河 11 月还略多于上年平均。这说明霍尔木兹的下降不是全球航运一起放缓。`,
    "不同机构数出来的绝对值差别很大。据引用 Kpler 数据的报道，3 月 1 日至 12 月 27 日日均 24.3 艘，比 2 月少 81%[^8]；PortWatch 同一段时间只有 5 艘多。两家统计的船型和补漏办法不同，方向一致。读任何一个过船数，都要先问它数的是什么、漏掉了什么。",

    { h: "看不见的船", id: "dark" },
    "船舶定位信号有一个缺陷：船可以把应答器关掉。2026 年的海湾，关应答器成了常事。EIA 写明，自 2 月底起霍尔木兹的 AIS 数据“尤其不可靠”，它改用装货港、卸货港等其他信息把过峡的货追出来[^3]。",
    `两种读法差得很远。第三季度，PortWatch 看到的过峡油轮只有上年同期的 ${pct(ais("3Q26"))}，EIA 估计的石油通过量是上年同期的 ${pct(eiaOil("3Q26"))}（9.1 对 21.4 百万桶/日）。第二季度是 ${pct(ais("2Q26"))} 对 ${pct(eiaOil("2Q26"))}。`,
    { slot: "readings" },
    `红海这一侧一样。路透社 8 月 12 日报道：7 月 23 日以来，从沙特延布装出的原油，没有一船全程开着应答器[^6]。在本研究用的 PortWatch 装船数据里，延布从 6 月的 ${f0(outlet("yanbu", "2026-06"))} 万吨跌到 8 月的 ${f0(outlet("yanbu", "2026-08"))} 万吨。这是观测失明，不是停运：EIA 的估计显示，延布 3—11 月平均仍在大量装船[^4]。`,
    { side: "对做分析的人，这是今年最容易踩的坑：把“看到的下降”当成“实际的下降”。凡是只靠船舶信号得出的数，本文只当下限用。", title: "边注 · 观测和事实" },

    { h: "只有石油有别的门", id: "doors" },
    `把海湾产油国的港口分成海峡内外两组。4—7 月，海峡内的港口比上年同期少装了 ${f0(lost("export"))} 百万吨；海峡外的港口（延布、富查伊拉、杰伊汉、阿曼各港等）只多装了 ${f0(gained("export"))} 百万吨，补回 ${pct(H1.export.back ?? 0)}[^2]。油轮装的货补回 ${pct(H1.export_tanker.back ?? 0)}；干散货（化肥、硫磺、铝）没有补回；集装箱几乎没有。受观测失明影响，这组比例偏低，量级可信。`,
    `富查伊拉是一处明显的分歧。PortWatch 显示它 4—7 月的装船量从 ${f1(FUJ["base.export"] / 1e6)} 百万吨降到 ${f1(FUJ["cur.export"] / 1e6)} 百万吨；EIA 的油轮跟踪却说，它 3—11 月平均从 100 万桶/日升到 170 万[^4]。时段不完全一样，差得仍然太多，多半是关了应答器的船没被看到。把富查伊拉改按 EIA 的增幅重算，补回比例升到 ${pct(H1fuj)}，仍远不到一半，H1 不受影响。`,
    { slot: "outlets" },
    "石油是例外，因为沙特和阿联酋早就修了绕开海峡的管道。战前（2025 年 6 月）EIA 估计，两国管道能腾出的余量约 260 万桶/日[^5]。实际走得更多：2026 年 3—11 月，延布、富查伊拉和杰伊汉装船平均约 550 万桶/日，比 2025 年的 240 万多出 310 万；其中延布从 130 万升到 360 万[^4]。",
    "550 万仍远低于原来的 2000 万。这条路也不安全：胡塞武装袭击沙特油轮，9 月 11 日东西管道遭无人机袭击，关了几个星期[^7][^4]。下面可以自己试一次调度。",
    { slot: "dispatch" },
    "液化天然气没有管道可绕。卡塔尔能源公司 3 月初停止液化生产并宣布不可抗力[^1]。干散货同样没有像样的另一个出口。",

    { h: "进口国少收的，远少于海湾少装的", id: "imports" },
    `海关记录讲的是另一回事。样本 16 方合计，原油进口从 ${f0(world("crude")[0])} 百万吨降到 ${f0(world("crude")[1])} 百万吨，只少 ${pct(1 - world("crude")[1] / world("crude")[0])}。从海湾少进了 ${f0(-chg("crude", "gulf"))} 百万吨，从委内瑞拉、美国、巴西、俄罗斯分别多进 ${f0(chg("crude", "862"))}、${f0(chg("crude", "842"))}、${f0(chg("crude", "76"))}、${f0(chg("crude", "643"))} 百万吨。液化天然气几乎持平（${f1(world("lng")[0])} 对 ${f1(world("lng")[1])} 百万吨）：卡塔尔少 ${f1(-chg("lng", "634"))} 百万吨，美国多 ${f1(chg("lng", "842"))} 百万吨，挪威、阿曼、加拿大也多了一点。尿素的总量没有变（${f1(world("urea")[0])} 百万吨），来源从海湾和俄罗斯换到土库曼斯坦、尼日利亚、埃及。`,
    { slot: "matrix" },
    `大买家的换法各不相同。日本原油九成以上原本来自海湾，4—7 月仍少进 ${pct(cell("JPN", "crude").short)}；来自美国的从 ${f1(flowOf("JPN|crude", 842)[1] / 1e9)} 百万吨增到 ${f1(flowOf("JPN|crude", 842)[2] / 1e9)} 百万吨。印度少进 ${pct(cell("IND", "crude").short)}，从伊拉克少了 ${f1((flowOf("IND|crude", 368)[1] - flowOf("IND|crude", 368)[2]) / 1e9)} 百万吨，委内瑞拉和俄罗斯补了一部分。欧盟的成品油少了 ${pct(cell("EUR", "products").short)}，少掉的来自科威特、沙特，还有印度（印度同期原油进口也少了一成多，两者可能有关）。`,
    { slot: "stepped" },
    `海关少收的原油，有一部分由储备顶上。EIA 估计日本的战略石油库存从一季度末的 ${stocks.Japan[1]} 百万桶降到二季度末的 ${stocks.Japan[2]} 百万桶，减少 ${stocks.Japan[1] - stocks.Japan[2]} 百万桶；4—7 月日本少进原油约 ${f1(jpnCrudeLost)} 百万吨，按每吨约 7.3 桶折算约 ${f0(jpnCrudeLost * 7.33)} 百万桶[^3]。两者的时间口径不完全一致，只能说量级相当。美国的战略库存从一季度末的 ${stocks["United States"][1]} 百万桶降到三季度末的 ${stocks["United States"][3]} 百万桶。印度少进约 ${f1(indCrudeLost)} 百万吨原油，战略库存没有动。`,
    { note: "样本里没有中国、韩国和中国台湾：它们 2026 年的月度数据还没有进 Comtrade，而它们是海湾原油的大买家。样本里的国家从别处多买到的货，可能正是别人少买到的。样本缺口小，推不出全世界缺口小。", title: "这一节的限定" },

    { h: "多大的缺口才算超出平常", id: "ordinary" },
    `单个“进口方×货类”的进口量本来就起伏很大，一船货早到晚到就能差出两三成。为了划一条线，把同样的算法用在海峡开着的一年（2025 年 4—7 月对 2024 年同月），缺口的第 95 百分位是 ${pct(V.cut)}。`,
    { slot: "sampler" },
    `按这条线，进表的 ${cells.length} 个格子里只有 ${big.length} 个超出平常：印度硫磺（少 ${pct(cell("IND", "sulphur").short)}）、巴西硫磺（${pct(cell("BRA", "sulphur").short)}）、马来西亚甲醇（${pct(cell("MYS", "methanol").short)}）、菲律宾尿素（${pct(cell("PHL", "urea").short)}）和菲律宾稀有气体（${pct(cell("PHL", "raregas").short)}）。这条线偏高，下面说“超出平常”时是保守的。`,

    { h: "经海峡的份额，排不出缺口", id: "share" },
    `如果份额能说明问题，海湾份额越高的货应该缺得越多。事实上 13 类货的秩相关是 ${sh(V.h5.rho ?? 0)}，没有这个关系；换 54 种量法，秩相关都低于 0.6。`,
    { slot: "share" },
    `几个例子。液化石油气的海湾份额最高（${pct(com.lpg.share)}），缺口只有 ${pct(com.lpg.short)}，印度用美国货顶掉了一大块阿联酋和卡塔尔的缺口（美国货从 ${f1(flowOf("IND|lpg", 842)[1] / 1e9)} 增到 ${f1(flowOf("IND|lpg", 842)[2] / 1e9)} 百万吨），自己仍少了 ${pct(cell("IND", "lpg").short)}。尿素的海湾份额 ${pct(com.urea.share)}，进表的格子合计反而多进了 ${pct(com.urea.short)}：印度进口增到原来的 ${f1(cell("IND", "urea").w1 / cell("IND", "urea").w0)} 倍，单价涨了 ${pct(cell("IND", "urea").price ?? 0)}。成品油的海湾份额在 13 类里最低之一（${pct(com.products.share)}），缺口却有 ${pct(com.products.short)}：同一时期俄罗斯和中国的来货也少了（样本合计各少约 ${f0(-chg("products", "643") * 100)} 万吨和 ${f0(-chg("products", "156") * 100)} 万吨），原因与海峡不一定有关。`,
    "份额只说了一件事：危机以前依赖谁。它没说运输有没有别的门，别处能不能增产，买家有没有库存、有没有钱抢货，也没说下游会不会间接受影响。",
    `另一条假设也没有通过。原先猜缺口主要看货类、少看国家；结果只按货类分组，或只按进口方分组，调整后的 R² 都接近零（${f2(V.h2.commodity)} 和 ${f2(V.h2.reporter)}）。缺口很少由单一因素决定，同一种货在不同国家可以一个大跌、一个反增。`,

    { h: "缺口大的，多半是买不到", id: "price" },
    `缺口有两种：想买买不到，或者不买了。前一种单价会大涨，后一种单价不大动。超出平常的 ${big.length} 个格子里，单价涨两成以上的 ${V.h4.jumped} 个，持平的 ${V.h4.flat} 个。印度硫磺单价涨 ${pct(cell("IND", "sulphur").price ?? 0)}，巴西涨 ${pct(cell("BRA", "sulphur").price ?? 0)}，马来西亚甲醇涨 ${pct(cell("MYS", "methanol").price ?? 0)}。持平的是菲律宾稀有气体：量少了 ${pct(cell("PHL", "raregas").short)}，单价只动了 ${pct(cell("PHL", "raregas").price ?? 0)}，更像需求问题或订单挪动。`,
    { slot: "price" },
    "两种缺口要用不同的办法应对：买不到要找货源，不买了要问为什么不买。海关数据分不开价格太贵、下游停工还是压库存，这里只能指出哪个格子像哪一类。",

    { h: "副产品最难补", id: "byproduct" },
    `硫磺主要是炼油和处理天然气时脱出来的；氦气来自天然气液化和气田。它们的产量跟着主产品走，价格再高也很难单独增产。2025 年海湾五国（沙特、阿联酋、卡塔尔、科威特、伊朗）合计约占全球硫产量的四分之一，卡塔尔一国约占全球氦产量的三分之一[^10]。`,
    `结果支持这一点：副产品格子的替代率中位数 ${pct(V.h3.byproduct ?? 0)}，主产品 ${pct(V.h3.main ?? 0)}；54 种量法里 ${count("h3")} 种成立。硫磺样本合计少了 ${pct(1 - world("sulphur")[1] / world("sulphur")[0])}。加拿大多供了 ${wanT(chg("sulphur", "124"))}，卡塔尔少 ${wanT(chg("sulphur", "634"))}、沙特少 ${wanT(chg("sulphur", "682"))}。`,
    `这里要扣掉一层与海峡无关的原因：俄罗斯自 2025 年 11 月起禁止硫磺出口[^11]，样本从俄罗斯少进 ${wanT(chg("sulphur", "643"))}，几乎和沙特一样多。硫磺在开战前就已经偏紧：印尼的到货单价 2025 年 4 月是 ${f0(idnPrice("202504"))} 美元/吨，2026 年 1 月已到 ${f0(idnPrice("202601"))} 美元。`,
    `硫磺顺着产业链往下走。印尼用高压酸浸法从红土镍矿里提镍，要大量硫酸。4—6 月，印尼从海湾进口的硫磺分别只有 ${f0(idnGulf("202604"))}、${f0(idnGulf("202605"))}、${f0(idnGulf("202606"))} 千吨；备忘录之后 7 月到了一批（${f0(idnGulf("202607"))} 千吨）。同期它的镍中间品出口（HS 750120），4—7 月合计 ${f0(nkSum("2026"))} 千吨，比上年同期的 ${f0(nkSum("2025"))} 千吨少 ${pct(1 - nkSum("2026") / nkSum("2025"))}，8 月以后回升。这中间还夹着中国 5 月起停止硫酸出口[^12]，4 月中国硫酸的最大去向正是印尼。`,
    { slot: "sulphur" },
    `磷肥是另一条链。样本的磷酸铵肥进口少了 ${pct(1 - world("phosphates")[1] / world("phosphates")[0])}，少掉的主要不在海湾，而在摩洛哥（${f0(-phos("504"))} 千吨）和中国（${f0(-phos("156"))} 千吨）。中国的部分有政策原因：3—8 月暂停磷酸铵出口审批[^13]。摩洛哥的 OCP 是用进口硫磺的大户，路透社 4 月报道它二季度产量预计下降约三成，公司方面的说法是把下半年的检修提前[^14]。硫磺短缺在其中占多少，公开材料说不清，这里不下结论。`,

    { h: "换一种量法，结论翻不翻", id: "robust" },
    `单一量法的结论容易是量法造出来的。下面的开关可以改窗口、改用金额、改海湾份额的门槛和“平常”的边界。经海峡份额排不出缺口（H5）在全部 ${judged("h5")} 种组合里成立，副产品更难补（H3）在 ${count("h3")}/${judged("h3")} 种里成立。“看货不看国”（H2，${count("h2")}/${judged("h2")}）和“有买不到也有不买了”（H4，${count("h4")}/${judged("h4")}）随量法翻面，不能当结论用。`,
    { slot: "definitions" },
    `一条原先以为会成立的假设被否了：<b>补回来的货并没有普遍换成更集中的依赖。</b>在补回缺口四分之一以上的 ${replaced} 个格子里，只有 ${V.h6!.up} 个的来源比上年更集中。样本进口国多半是分头找货，没有全部转向某一个新卖家。`,

    { h: "哪些话不能说过头", id: "limits" },
    {
      list: [
        "<b>缺口不等于海峡造成的缺口。</b>关税、需求、中国的出口暂停、俄罗斯的禁令都在同一时间起作用。上一年的同样比较只量出“平常的起伏”，量不出因果。",
        "<b>样本代表不了全世界。</b>缺了中国、韩国、中国台湾，它们是海湾货的大买家。EIA 估计中国的战略库存在二、三季度略有下降。",
        "<b>海关数据会修订。</b>部分重量是估计值；欧盟等方的个别合计行没有重量，用分项补齐；墨西哥自美国进口的成品油补不齐，没有进表。",
        "<b>单价不是市场价。</b>到货金额除以净重，混着品位、合同和运费。稀有气体没有统一重量，按金额算，价格变动会混进缺口。",
        "<b>船舶信号会失明。</b>PortWatch 的装船量是下限，8—11 月的延布尤其如此。",
        "<b>4—7 月的到货多是 3—6 月装的船。</b>更晚的情况要等海关数据补上。",
      ],
    },

    { h: "读一个咽喉要道，先问三个问题", id: "meaning" },
    "这一节是作者判断。下一次再看到“全球某某的百分之几经过某地”，我会先问三件事：这个数说的是流量，还是依赖？这种货有没有别的出口、别的产地，手里有没有库存？我看到的下降，是货没了，还是看不见了？",
    threeTable(true),
    "按这三问，霍尔木兹最脆的环节不是量最大的原油。原油有管道、有储备、有别的产地；价格高了，货总能挪过来，代价是钱和库存。脆的是附带生产的东西：硫磺、氦，以及靠它们的下游，湿法镍、磷肥、芯片用气。这些货量小、价值占比低，没有单独的储备，短缺会从一个意想不到的行业冒出来。",

    { h: "问题、数据与指标", id: "method" },
    "进口量按 HS 6 位编码取 UN Comtrade 月度数据[^9]。海湾来货指原产沙特、阿联酋、卡塔尔、科威特、伊拉克、伊朗、巴林的进口；阿曼港口在海峡外，不计入。报告方为欧盟 27 国（按对外进口）、印度、日本、美国、巴西、印尼、土耳其、埃及、澳大利亚、马来西亚、菲律宾、英国、加拿大、智利、墨西哥、新西兰。",
    { eq: "S=1-\\frac{M_1}{M_0},\\qquad R=\\frac{(M_1-G_1)-(M_0-G_0)}{G_0-G_1},\\qquad P=\\frac{v_1/M_1}{v_0/M_0}-1", n: "1" },
    "$M$ 是总进口净重，$G$ 是其中来自海湾的部分，$v$ 是进口金额，下标 0、1 是 2025 年与 2026 年 4—7 月。$S$ 是缺口，$R$ 是替代率（非海湾来货的增量除以海湾来货的减量），$P$ 是单价变化。进表条件：基期海湾份额不低于 10%，基期总进口不少于 1 万吨（稀有气体不少于 100 万美元）。",
    "“平常的起伏”用同样的 $S$ 算 2025 年对 2024 年，取第 95 百分位。替代之后来源是否更集中，用点名供应方的赫芬达尔指数。敏感性检验改四样：窗口（4—7 月、3—7 月、4 月到各方最新月）、计量（重量或金额）、海湾份额门槛（5%、10%、20%）、百分位（90、95、99），共 54 种组合。",

    { h: "规则与假设", id: "hyps" },
    "研究规则（问题、数据、指标、假设和否定条件）写在下载任何进口数值之前，当时只看过各国报了哪些月份。之后有六处修订，每一处都记下当时看过什么：扩大报告方与货类、H5 的份额口径、H4 的阈值、H6 和样本覆盖、H3 与 H2 的分组，以及缺重量行的补齐办法。最后一处是在看到缺口之后改的，放宽后多出 3 个格子，五条判定都没有变。完整文本在站点仓库的 tools/supply/rule.md。",
    hypTable(true),

    { h: "数据与复算", id: "sources" },
    "页面上的数都由两个脚本生成：tools/supply/fetch.py 下载 PortWatch、Comtrade 和世界银行价格表，tools/supply/analyse.py 计算并写出页面读的 JSON 和下载页的 CSV。EIA 三张表抄录在 tools/supply/eia.json。开场里的地形来自公开的高程瓦片（Tilezen/Mapzen，含 SRTM 与 ETOPO1），地表颜色来自 EOX 的 Sentinel-2 cloudless 2016（含经修改的 2016 年哥白尼哨兵数据，CC BY 4.0），两者只作场景，不进任何计算；港口、油轮和厂区是按常见形制建的模型。",
  ],
  notes,
};

const en: Analysis = {
  title: "After the strait shut: which cargoes were replaced",
  dek: "Hormuz has been disrupted for ten months. Who filled the gap in the oil, gas, fertiliser, sulphur and aluminium that used to leave through it? We set what Gulf ports loaded, what other ports added, and what sixteen importers actually received side by side.",
  date: "January 2027",
  minutes: 24,
  blocks: [
    { h: "The question", id: "why" },
    `On 28 February 2026 the United States and Israel began striking Iran, and traffic through the Strait of Hormuz all but stopped[^1]. In 2025 ship receivers recorded an average of ${f0(avg2025)} transits a day; on 2 March, four[^2]. For ten months since, the strait has opened and shut and never returned to what it was.`,
    "All year the same kind of figure went round: a quarter of the world’s seaborne oil and nearly a fifth of its liquefied natural gas pass through here[^1]. These shares say how much used the route before the crisis, and they are often read as how much would go missing. Cargo is not water in a pipe. Buyers change sellers, sellers change outlets, reserves are released, and some simply stop buying.",
    "So this study asks: <b>who finally filled the gap in cargo that used to leave through Hormuz, and why was some of it replaced and some not?</b> For sixteen importers and fourteen commodities we compare customs records of April–July 2026 with the same months of 2025, beside port loadings and strait transits. The answer to the question at the end of the opening is below.",
    { slot: "guess" },
    `The most important finding first: <b>the share through the strait does not rank the shortfalls.</b> In the sample, ${pct(com.lpg.share)} of liquefied petroleum gas came from the Gulf, and imports fell only ${pct(com.lpg.short)}; oil products had a Gulf share under three tenths and fell ${pct(com.products.short)}. What mattered was other things: another way out, spare output elsewhere, reserves and the means to bid for supply, and whether the good is a by-product of something else.`,

    { h: "The strait all but empty", id: "strait" },
    `By PortWatch’s estimate, ${f0(avg2025)} ships a day passed in 2025, over half of them tankers. From March 2026 the average is ${f1(after)}[^2].`,
    "The course of events, after the Congressional Research Service[^1]: a two-week ceasefire on 7 April did not restore traffic; the United States blockaded Iranian ports from 13 April to mid-June; an escorted passage (“Project Freedom”) began on 3 May and was paused two days later; on 17 June the two governments signed a memorandum under which Iran was to arrange free passage for 60 days; fighting resumed on 7–8 July and the memorandum lapsed; the blockade returned in early August. Meanwhile the Houthis declared a maritime embargo on Saudi Arabia on 20 July, and the Red Sea side grew unsafe too[^6].",
    `The memorandum brought a brief recovery: ${f1(m.hormuz["2026-06"])} a day in June, ${f1(m.hormuz["2026-07"])} in July, then three to five from August.`,
    { slot: "transits" },
    `No other waterway fell off a cliff. Malacca went from about ${f0(mean(Object.entries(m.malacca).filter(([k]) => k.startsWith("2025")).map(([, v]) => v)))} a day in 2025 to ${f0(m.malacca["2026-11"])} in November 2026, and Suez in November ran slightly above its 2025 mean. The fall at Hormuz is not a general slowdown in shipping.`,
    "Counts differ widely between trackers. One report using Kpler data puts the 1 March to 27 December average at 24.3 vessels a day, 81% below February[^8]; PortWatch has just over five for the same period. They count different ships and fill gaps differently, and point the same way. Before reading any transit count, ask what it counts and what it misses.",

    { h: "Ships you cannot see", id: "dark" },
    "Position signals have a flaw: a ship can switch its transponder off, and in the Gulf in 2026 many did. EIA writes that AIS data at Hormuz have been “especially unreliable” since the end of February, and it traces cargoes through loading and discharge ports and other information instead[^3].",
    `The two readings are far apart. In the third quarter PortWatch saw ${pct(ais("3Q26"))} as many tankers as a year before; EIA estimates ${pct(eiaOil("3Q26"))} as much oil went through (9.1 against 21.4 million barrels a day). In the second quarter it was ${pct(ais("2Q26"))} against ${pct(eiaOil("2Q26"))}.`,
    { slot: "readings" },
    `The Red Sea side is the same. Reuters reported on 12 August that no crude loaded at Yanbu since 23 July had sailed with its transponder on throughout[^6]. In the PortWatch loadings used here Yanbu falls from ${f1(outlet("yanbu", "2026-06") / 100)} million tonnes in June to ${f1(outlet("yanbu", "2026-08") / 100)} in August. That is blindness, not a stoppage: EIA’s estimate has Yanbu loading heavily on average from March to November[^4].`,
    { side: "For anyone doing analysis, this was the year’s easiest trap: reading an observed fall as a real one. Where a figure rests on ship signals alone, we treat it as a lower bound.", title: "Margin note · Observation and fact" },

    { h: "Only oil had another door", id: "doors" },
    `Sort the Gulf producers’ ports into inside and outside the strait. In April–July, ports inside loaded ${f0(lost("export"))} million tonnes less than a year before; ports outside (Yanbu, Fujairah, Ceyhan, Oman’s and others) loaded only ${f0(gained("export"))} million more, winning back ${pct(H1.export.back ?? 0)}[^2]. For tanker cargo it was ${pct(H1.export_tanker.back ?? 0)}; dry bulk (fertiliser, sulphur, aluminium) won back nothing, containers almost nothing. Blindness pulls these shares down; their order of size holds.`,
    `Fujairah is where the sources part. PortWatch shows its April–July loadings falling from ${f1(FUJ["base.export"] / 1e6)} to ${f1(FUJ["cur.export"] / 1e6)} million tonnes; EIA’s tanker tracking has it rising from 1.0 to 1.7 million barrels a day over March–November[^4]. The windows differ, but not by enough to explain that; ships with transponders off are the likely gap. Redoing the sum with EIA’s rise for Fujairah lifts the share won back to ${pct(H1fuj)}, still well short of half, so H1 stands.`,
    { slot: "outlets" },
    "Oil was the exception because Saudi Arabia and the Emirates had long since built lines around the strait. Before the war (June 2025) EIA put their spare capacity at about 2.6 million barrels a day[^5]. More actually went: from March to November 2026 Yanbu, Fujairah and Ceyhan loaded about 5.5 million barrels a day against 2.4 million in 2025, Yanbu alone rising from 1.3 to 3.6 million[^4].",
    "5.5 million is still far short of 20 million, and the route was not safe: the Houthis attacked Saudi tankers, and a drone attack on 11 September shut the East–West line for weeks[^7][^4]. You can try the dispatching yourself.",
    { slot: "dispatch" },
    "Gas had no pipeline around. QatarEnergy stopped liquefaction in early March and declared force majeure[^1]. Dry bulk had no real second outlet either.",

    { h: "Importers lost far less than Gulf ports did", id: "imports" },
    `Customs records tell a different story. The sample’s crude imports went from ${f0(world("crude")[0])} to ${f0(world("crude")[1])} million tonnes, down only ${pct(1 - world("crude")[1] / world("crude")[0])}. From the Gulf it took ${f0(-chg("crude", "gulf"))} million tonnes less; Venezuela, the United States, Brazil and Russia added ${f0(chg("crude", "862"))}, ${f0(chg("crude", "842"))}, ${f0(chg("crude", "76"))} and ${f0(chg("crude", "643"))} million. LNG was about flat (${f1(world("lng")[0])} against ${f1(world("lng")[1])} million tonnes): Qatar ${f1(-chg("lng", "634"))} million less, the United States ${f1(chg("lng", "842"))} million more, with a little from Norway, Oman and Canada. Urea held at ${f1(world("urea")[0])} million tonnes, its sources moving from the Gulf and Russia to Turkmenistan, Nigeria and Egypt.`,
    { slot: "matrix" },
    `The large buyers switched in different ways. Over nine tenths of Japan’s crude had come from the Gulf, and it still took ${pct(cell("JPN", "crude").short)} less in April–July; from the United States it went from ${f1(flowOf("JPN|crude", 842)[1] / 1e9)} to ${f1(flowOf("JPN|crude", 842)[2] / 1e9)} million tonnes. India took ${pct(cell("IND", "crude").short)} less, ${f1((flowOf("IND|crude", 368)[1] - flowOf("IND|crude", 368)[2]) / 1e9)} million tonnes less from Iraq, partly made up from Venezuela and Russia. The EU’s oil products fell ${pct(cell("EUR", "products").short)}, the loss coming from Kuwait, Saudi Arabia and also India (whose own crude imports fell, which may be connected).`,
    { slot: "stepped" },
    `Part of what customs did not record came out of storage. EIA puts Japan’s strategic oil stocks at ${stocks.Japan[1]} million barrels at the end of the first quarter and ${stocks.Japan[2]} at the end of the second, ${stocks.Japan[1] - stocks.Japan[2]} million fewer; in April–July Japan imported about ${f1(jpnCrudeLost)} million tonnes less crude, roughly ${f0(jpnCrudeLost * 7.33)} million barrels at about 7.3 barrels a tonne[^3]. The periods do not match exactly, so only the order of size is meant. US strategic stocks fell from ${stocks["United States"][1]} million barrels at the end of the first quarter to ${stocks["United States"][3]} at the end of the third. India imported about ${f1(indCrudeLost)} million tonnes less, and its strategic stock did not move.`,
    { note: "China, South Korea and Taiwan are not in the sample: their 2026 months are not yet in Comtrade, and they are among the largest buyers of Gulf crude. What the sample’s buyers found elsewhere may be what others went without. A small shortfall in the sample does not mean a small one in the world.", title: "What this section cannot say" },

    { h: "How large a gap is unusual", id: "ordinary" },
    `A single importer-commodity cell swings a lot by itself; one cargo landing early or late can move it by two or three tenths. To draw a line we run the same arithmetic on a year with the strait open (April–July 2025 against 2024): the 95th percentile of the shortfall is ${pct(V.cut)}.`,
    { slot: "sampler" },
    `By that line only ${big.length} of ${cells.length} cells are beyond the ordinary: India’s sulphur (down ${pct(cell("IND", "sulphur").short)}), Brazil’s sulphur (${pct(cell("BRA", "sulphur").short)}), Malaysia’s methanol (${pct(cell("MYS", "methanol").short)}), the Philippines’ urea (${pct(cell("PHL", "urea").short)}) and rare gases (${pct(cell("PHL", "raregas").short)}). The line is high, so “unusual” below is said conservatively.`,

    { h: "The share through the strait does not rank the gaps", id: "share" },
    `If the share told the story, goods more dependent on the Gulf would fall further. Across thirteen commodities the rank correlation is ${sh(V.h5.rho ?? 0)}: no such relation, and it stays below 0.6 under all 54 measures.`,
    { slot: "share" },
    `Some cases. LPG had the highest Gulf share (${pct(com.lpg.share)}) and fell only ${pct(com.lpg.short)}: India made up much of its lost Emirati and Qatari cargo from the United States (${f1(flowOf("IND|lpg", 842)[1] / 1e9)} to ${f1(flowOf("IND|lpg", 842)[2] / 1e9)} million tonnes) and still took ${pct(cell("IND", "lpg").short)} less. Urea had a Gulf share of ${pct(com.urea.share)}, and the cells in the table took ${pct(com.urea.short)} more: India’s imports rose ${f1(cell("IND", "urea").w1 / cell("IND", "urea").w0)}-fold at a unit price up ${pct(cell("IND", "urea").price ?? 0)}. Oil products had one of the lowest Gulf shares (${pct(com.products.share)}) and still fell ${pct(com.products.short)}: supplies from Russia and China fell in the same months (by ${f1(-chg("products", "643"))} and ${f1(-chg("products", "156"))} million tonnes), not necessarily because of the strait.`,
    "The share says one thing: whom you depended on before. It does not say whether transport has another door, whether others can produce more, whether the buyer has stocks or money to bid, or what reaches it indirectly.",
    `Another hypothesis failed. We expected the shortfall to depend on the good more than the country; grouping by commodity or by importer alone, both adjusted R² are near zero (${f2(V.h2.commodity)} and ${f2(V.h2.reporter)}). No single factor decides much: the same good can fall sharply in one country and rise in another.`,

    { h: "Large gaps were mostly cargo that could not be had", id: "price" },
    `A gap can mean two things: cargo wanted and not found, or not wanted. In the first the unit price jumps; in the second it barely moves. Of the ${big.length} cells beyond the ordinary, ${V.h4.jumped} saw unit prices rise more than a fifth and ${V.h4.flat} held. India paid ${pct(cell("IND", "sulphur").price ?? 0)} more a tonne for sulphur, Brazil ${pct(cell("BRA", "sulphur").price ?? 0)}, Malaysia ${pct(cell("MYS", "methanol").price ?? 0)} more for methanol. The one that held is the Philippines’ rare gases: ${pct(cell("PHL", "raregas").short)} less at a unit price that moved ${pct(cell("PHL", "raregas").price ?? 0)}, which looks more like demand or a shifted order.`,
    { slot: "price" },
    "The two call for different responses: one needs supply, the other a reason. Customs data cannot separate too dear from downstream stoppage from running down stocks; here we only say which cell looks like which.",

    { h: "By-products were hardest to replace", id: "byproduct" },
    `Sulphur is mostly stripped out in refining oil and processing gas; helium comes from liquefying gas and from gas fields. Their output follows the main product, and no price makes much more of them alone. In 2025 the five Gulf producers (Saudi Arabia, the Emirates, Qatar, Kuwait, Iran) made about a quarter of the world’s sulphur, and Qatar about a third of its helium[^10].`,
    `The results bear this out: median replacement in by-product cells was ${pct(V.h3.byproduct ?? 0)}, against ${pct(V.h3.main ?? 0)} for main products, and it holds under ${count("h3")} of 54 measures. The sample’s sulphur fell ${pct(1 - world("sulphur")[1] / world("sulphur")[0])}. Canada added ${f0(chg("sulphur", "124") * 1000)} thousand tonnes; Qatar supplied ${f0(-chg("sulphur", "634") * 1000)} thousand fewer, Saudi Arabia ${f0(-chg("sulphur", "682") * 1000)}.`,
    `One cause has nothing to do with the strait and must be set aside: Russia has banned sulphur exports since November 2025[^11], and the sample received ${f0(-chg("sulphur", "643") * 1000)} thousand tonnes less from it, about as much as from Saudi Arabia. Sulphur was also tight before the war: Indonesia’s unit price was $${f0(idnPrice("202504"))} a tonne in April 2025 and already $${f0(idnPrice("202601"))} in January 2026.`,
    `Sulphur carries downstream. Indonesia wins nickel from laterite by high-pressure acid leaching, which takes a great deal of sulphuric acid. Its sulphur from the Gulf in April, May and June came to only ${f0(idnGulf("202604"))}, ${f0(idnGulf("202605"))} and ${f0(idnGulf("202606"))} thousand tonnes; after the memorandum a batch landed in July (${f0(idnGulf("202607"))}). Its exports of nickel intermediates (HS 750120) in April–July were ${f0(nkSum("2026"))} thousand tonnes, ${pct(1 - nkSum("2026") / nkSum("2025"))} below the ${f0(nkSum("2025"))} of a year before, recovering from August. China’s halt of sulphuric acid exports from May falls in the same months[^12], and Indonesia had been its largest customer in April.`,
    { slot: "sulphur" },
    `Phosphates are another chain. The sample’s ammonium phosphate imports fell ${pct(1 - world("phosphates")[1] / world("phosphates")[0])}, mostly not from the Gulf but from Morocco (${f0(-phos("504"))} thousand tonnes) and China (${f0(-phos("156"))} thousand). China’s part is policy: it stopped approving ammonium phosphate exports from March to August[^13]. Morocco’s OCP is a large user of imported sulphur; Reuters reported in April that it expected output down about three tenths in the second quarter, saying it was bringing later maintenance forward[^14]. How much of that was sulphur the public record does not settle, and we do not say.`,

    { h: "Measure it another way", id: "robust" },
    `A finding from one way of measuring may be made by the measure. The switches below change the window, use value instead of weight, and move the Gulf-share floor and the edge of “ordinary”. That the share does not rank the gaps (H5) holds in all ${judged("h5")} combinations, and by-products being harder to replace (H3) in ${count("h3")} of ${judged("h3")}. “The good, not the country” (H2, ${count("h2")}/${judged("h2")}) and “some could not buy, some did not” (H4, ${count("h4")}/${judged("h4")}) flip with the measure and should not be quoted.`,
    { slot: "definitions" },
    `One hypothesis we expected to hold did not: <b>replacement did not generally concentrate dependence elsewhere.</b> Of the ${replaced} cells that replaced a quarter or more of their gap, only ${V.h6!.up} got their cargo from a more concentrated set of suppliers than before. Buyers mostly scattered their searches rather than all turning to one new seller.`,

    { h: "What not to read into this", id: "limits" },
    {
      list: [
        "<b>A shortfall is not a shortfall caused by the strait.</b> Tariffs, demand, China’s halts and Russia’s ban acted at the same time. The year-before comparison measures ordinary swings, not causes.",
        "<b>The sample is not the world.</b> China, South Korea and Taiwan, large buyers of Gulf cargo, are missing. EIA has China’s strategic stocks falling a little in the second and third quarters.",
        "<b>Customs data are revised.</b> Some weights are estimates; a few EU and other totals lacked weight and were added up from partners; Mexico’s imports of US oil products could not be filled and are left out.",
        "<b>Unit values are not prices.</b> Value over net weight mixes grade, contract and freight. Rare gases lack consistent weights and are measured by value, so price moves enter their shortfall.",
        "<b>Ship signals go blind.</b> PortWatch loadings are lower bounds, above all at Yanbu from August to November.",
        "<b>April–July arrivals mostly loaded in March–June.</b> Later months await customs data.",
      ],
    },

    { h: "Three questions before reading a chokepoint", id: "meaning" },
    "This section is the author’s judgment. The next time a figure says some percentage of the world’s something passes through somewhere, I would ask three things first. Is it a flow or a dependence? Does this cargo have another outlet, other producers, stocks in hand? And is the fall I see cargo that has gone, or cargo I cannot see?",
    threeTable(false),
    "By these questions the weakest link at Hormuz was not crude, the largest flow. Crude had pipelines, reserves and other producers; at a high enough price it moved, paid for in money and stocks. The weak links were things made on the side: sulphur, helium, and what depends on them, wet-process nickel, phosphates, gases for chips. Small in volume and value, with no reserves of their own, their shortage surfaces in some industry nobody was watching.",

    { h: "Question, data and measures", id: "method" },
    "Imports by six-digit HS code from UN Comtrade monthly data[^9]. Gulf cargo means imports originating in Saudi Arabia, the Emirates, Qatar, Kuwait, Iraq, Iran and Bahrain; Oman’s ports lie outside the strait and are not counted. Reporters: the EU of 27 (extra-EU imports), India, Japan, the United States, Brazil, Indonesia, Türkiye, Egypt, Australia, Malaysia, the Philippines, the United Kingdom, Canada, Chile, Mexico and New Zealand.",
    { eq: "S=1-\\frac{M_1}{M_0},\\qquad R=\\frac{(M_1-G_1)-(M_0-G_0)}{G_0-G_1},\\qquad P=\\frac{v_1/M_1}{v_0/M_0}-1", n: "1" },
    "$M$ is total import net weight, $G$ its Gulf part, $v$ import value; subscripts 0 and 1 are April–July 2025 and 2026. $S$ is the shortfall, $R$ the replacement ratio (rise in non-Gulf arrivals over fall in Gulf arrivals), $P$ the change in unit value. A cell enters if its base Gulf share is 10% or more and its base imports 10,000 tonnes or more ($1 million for rare gases).",
    "The ordinary range is the 95th percentile of the same $S$ for 2025 against 2024. Whether replacement concentrated dependence is judged by the Herfindahl index over named suppliers. Sensitivity varies the window (April–July, March–July, April to each reporter’s latest), measure (weight or value), Gulf-share floor (5, 10, 20%) and percentile (90, 95, 99): 54 combinations.",

    { h: "Rules and hypotheses", id: "hyps" },
    "The rules (question, data, measures, hypotheses and failing conditions) were written before any import figure was downloaded; only which months each country had filed had been seen. Six amendments followed, each recording what had been seen: more reporters and commodities, the share used by H5, the H4 thresholds, H6 and sample coverage, the groups for H2 and H3, and how rows lacking weight are filled. The last came after the shortfalls were seen; loosening it added three cells and changed no verdict. The full text is tools/supply/rule.md in the site’s repository.",
    hypTable(false),

    { h: "Data and recomputation", id: "sources" },
    "Every figure here comes from two scripts: tools/supply/fetch.py downloads PortWatch, Comtrade and the World Bank price sheet; tools/supply/analyse.py computes and writes the JSON the pages read and the CSVs on the download page. The three EIA tables are transcribed in tools/supply/eia.json. The relief in the opening is from public elevation tiles (Tilezen/Mapzen, including SRTM and ETOPO1) and the ground colour from EOX’s Sentinel-2 cloudless 2016 (contains modified Copernicus Sentinel data 2016, CC BY 4.0); both are scenery and enter no calculation. The berth, ships and works are models of the usual kind.",
  ],
  notes: notesEn,
};

export const supplyChainReport: Record<Lang, Analysis> = { zh, en };

export const supplyChainLayout: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    stats: [
      { num: pct(H1.export.back ?? 0), lbl: "海湾少装的货，经别的出口补回的", sub: "4—7 月，按装船吨数（IMF PortWatch）" },
      { num: `${pct(eiaOil("3Q26"))} / ${pct(ais("3Q26"))}`, lbl: "第三季度过峡石油与可见油轮", sub: "相当于上年同期：EIA 估计与船舶信号" },
      { num: sh(V.h5.rho ?? 0), lbl: "经海峡份额与缺口的秩相关", sub: "13 类货；54 种量法里都低于 0.6" },
      { num: `${big.length} / ${cells.length}`, lbl: "超出平常起伏的“进口方×货类”", sub: "其中两个是硫磺" },
    ],
    patterns: [
      "<b>海峡几乎空了，可是能看见的船远少于实际。</b>第三季度定位信号上的油轮只有上年同期的百分之几，EIA 估计石油还过了四成多。",
      "<b>只有石油有别的门。</b>管道和红海、阿曼湾的港口补回一部分石油；化肥、硫磺、铝几乎没有另一个出口。",
      "<b>进口国少收的远少于海湾少装的。</b>样本靠换卖家、放储备补上大半，但中国、韩国不在样本里。",
      "<b>份额排不出缺口，副产品补得最少。</b>硫磺的缺口和涨价最突出，顺链传到镍。",
    ],
    setupPlacement: "back",
    setup: [],
    findings: [
      { id: "strait", h: "海峡几乎空了", kicker: "通行" },
      { id: "dark", h: "能看见的船少了九成多，石油没有少九成多", kicker: "观测" },
      { id: "doors", h: "只有石油有别的门，而且开得比战前估计的大", kicker: "出口" },
      { id: "imports", h: "进口国少收的，远少于海湾少装的", kicker: "到货" },
      { id: "ordinary", h: "多大的缺口才算超出平常", kicker: "尺度" },
      { id: "share", h: "经海峡的份额，排不出缺口的次序", kicker: "份额" },
      { id: "price", h: "缺口大的，多半是买不到", kicker: "价格" },
      { id: "byproduct", h: "副产品最难补，缺口顺着产业链往下传", kicker: "传导" },
      { id: "robust", h: "换一种量法，两条站得住，两条会翻", kicker: "稳健性" },
    ],
    after: ["limits", "meaning"],
    afterMeta: { limits: { kicker: "局限" }, meaning: { kicker: "判断" } },
    appendix: ["method", "hyps", "sources"],
    authors: ["选题、规则、判断与写作：Dongxu Lee。资料查找、计算脚本、开场与初稿借助了 AI 助手，文中的判断由作者负责。"],
  },
  en: {
    intro: "why",
    stats: [
      { num: pct(H1.export.back ?? 0), lbl: "of lost Gulf loadings left by another door", sub: "April–July, by weight (IMF PortWatch)" },
      { num: `${pct(eiaOil("3Q26"))} / ${pct(ais("3Q26"))}`, lbl: "oil through the strait and tankers seen, Q3", sub: "of a year before: EIA estimate and ship signals" },
      { num: sh(V.h5.rho ?? 0), lbl: "rank correlation of Gulf share and shortfall", sub: "13 commodities; below 0.6 under all 54 measures" },
      { num: `${big.length} / ${cells.length}`, lbl: "cells short beyond the ordinary", sub: "two of them sulphur" },
    ],
    patterns: [
      "<b>The strait emptied, but far more went through than could be seen.</b> In the third quarter signals showed a few per cent of last year’s tankers; EIA estimates over two fifths of the oil.",
      "<b>Only oil had another door.</b> Pipelines and ports on the Red Sea and Gulf of Oman won back part of the oil; fertiliser, sulphur and aluminium had almost none.",
      "<b>Importers lost far less than Gulf ports did.</b> The sample changed sellers and drew reserves, but China and Korea are not in it.",
      "<b>The share does not rank the gaps, and by-products were hardest to replace.</b> Sulphur stands out in gap and price, and carried down to nickel.",
    ],
    setupPlacement: "back",
    setup: [],
    findings: [
      { id: "strait", h: "The strait all but empty", kicker: "Transits" },
      { id: "dark", h: "Visible ships fell over ninety per cent; oil did not", kicker: "Observation" },
      { id: "doors", h: "Only oil had another door, and it opened wider than expected", kicker: "Outlets" },
      { id: "imports", h: "Importers lost far less than Gulf ports did", kicker: "Arrivals" },
      { id: "ordinary", h: "How large a gap is unusual", kicker: "Scale" },
      { id: "share", h: "The share through the strait does not rank the gaps", kicker: "Shares" },
      { id: "price", h: "Large gaps were mostly cargo that could not be had", kicker: "Prices" },
      { id: "byproduct", h: "By-products were hardest to replace, and the gap travelled", kicker: "Transmission" },
      { id: "robust", h: "Measure it another way: two findings stand, two flip", kicker: "Robustness" },
    ],
    after: ["limits", "meaning"],
    afterMeta: { limits: { kicker: "Limits" }, meaning: { kicker: "Judgment" } },
    appendix: ["method", "hyps", "sources"],
    authors: ["Topic, rules, judgments and writing: Dongxu Lee. An AI assistant helped with finding sources, the scripts, the opening and the first draft; the judgments are the author’s."],
  },
};
