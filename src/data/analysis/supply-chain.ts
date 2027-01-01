/**
 * The report of the supply study. Figures the page draws itself stand at { slot } blocks (views/SupplyView.astro);
 * every number that can be computed is read from studies/supply-chain-data.json or tools/supply/eia.json.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import D from "../studies/supply-chain-data.json";
import { byCommodity, byImporter, total as bill } from "../studies/supply-bill";
import EIA from "../../../tools/supply/eia.json";
import { ARRIVAL_MONTHS, LOAD_MONTHS, arrivals, fit, loadings } from "../studies/supply-series";
import { COMMODITY, IMPORTER, PARTNER } from "../forms/supply-labels";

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
// PortWatch shows Fujairah loading less; EIA has its pipeline-fed crude exports rising from 1.0 to 1.7 million barrels a day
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
const idnSum = (v: number[], from: string, to: string) => idn.months.reduce((s: number, m: string, i: number) => (m >= from && m <= to ? s + v[i] : s), 0);
/** the median replacement among one commodity’s cells */
const medRepl = (c: string) => {
  const v = (D.cells as { c: string; repl: number | null }[]).filter((x) => x.c === c && x.repl !== null).map((x) => x.repl as number).sort((a, b) => a - b);
  return v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
};
/** how many of the by-value variants hold, and how many are judged */
const byValue = (h: string) => {
  const v = variants.filter((x) => x.metric === "usd" && x[h] && x[h].holds !== null && x[h].holds !== undefined);
  return [v.filter((x) => x[h].holds === true).length, v.length];
};
const phos = (q: string) => chg("phosphates", q) * 1000; // thousand tonnes
const stocks = EIA.stocks.mb as Record<string, number[]>;
const jpnCrudeLost = (cell("JPN", "crude").w0 - cell("JPN", "crude").w1) / 1e9; // million tonnes
const indCrudeLost = (cell("IND", "crude").w0 - cell("IND", "crude").w1) / 1e9;

// ---------------------------------------------------------------- where each gap came from (totals of the sample)
const unit = (c: string) => (c === "raregas" ? 1e6 : 1e9); // rare gases in millions of dollars, the rest in Mt
const moved = (c: string, q: string) => ((S[c].by[q]?.[1] ?? 0) - (S[c].by[q]?.[0] ?? 0)) / unit(c);
const gap = (c: string) => {
  const [w0, w1] = S[c].world;
  const g = GULF.reduce((v, q) => v + moved(c, q), 0);
  return { w0: w0 / unit(c), total: (w1 - w0) / unit(c), gulf: g, other: (w1 - w0) / unit(c) - g };
};
const back = (c: string) => gap(c).other / -gap(c).gulf;
const GOODS = Object.keys(S).filter((c) => c !== "raregas" && c !== "acid");
const totals = GOODS.reduce((t, c) => {
  const g = gap(c), g0 = GULF.reduce((v, q) => v + (S[c].by[q]?.[0] ?? 0), 0) / 1e9;
  return { w0: t.w0 + g.w0, total: t.total + g.total, gulf: t.gulf + g.gulf, other: t.other + g.other, gulf0: t.gulf0 + g0 };
}, { w0: 0, total: 0, gulf: 0, other: 0, gulf0: 0 });
/** change of one supplier to one importer's cell, million tonnes */
const flow = (key: string, q: number) => (flowOf(key, q)[2] - flowOf(key, q)[1]) / 1e9;
const unitUp = (c: string) => {
  const v = cells.filter((x) => x.c === c && x.price !== null && (x.price as number) > 0.2).map((x) => x.price as number);
  return [Math.min(...v), Math.max(...v)];
};
const price4 = (k: string, y: number) => {
  const P = D.prices as unknown as Record<string, number[]> & { months: string[] };
  return mean(["04", "05", "06", "07"].map((mm) => P[k][P.months.indexOf(`${y}-${mm}`)]));
};
const bench = (k: string) => price4(k, 2026) / price4(k, 2025) - 1;
/** April–July 2026 against February 2026, the last month before the war */
const sinceWar = (k: string) => {
  const P = D.prices as unknown as Record<string, number[]> & { months: string[] };
  return price4(k, 2026) / P[k][P.months.indexOf("2026-02")] - 1;
};
const CAL = D.calibration;
const shipsChange = (iso: string) => {
  const m = CAL.missing.find((x) => x.r === iso)!;
  return { now: m.p1 / m.p0 - 1, before: m.p0 / m.p_1 - 1 };
};
const plus = (x: number) => `${x > 0 ? "+" : "−"}${pct(x)}`;

// ---------------------------------------------------------------- loadings against arrivals
const LOAD = loadings("all"), GOT = arrivals("all"), EVERY = arrivals("all", "all");
const FIT0 = fit(LOAD, GOT, 0), FIT1 = fit(LOAD, GOT, 1);
const span = (v: number[], months: string[], a: string, b: string) => {
  const x = v.slice(months.indexOf(a), months.indexOf(b) + 1);
  return [Math.min(...x), Math.max(...x)];
};
const loadLow = span(LOAD, LOAD_MONTHS, "2026-03", "2026-07"), gotLow = span(GOT, ARRIVAL_MONTHS, "2026-04", "2026-08"), everyLow = span(EVERY, ARRIVAL_MONTHS, "2026-03", "2026-08");

// ---------------------------------------------------------------- the whole distribution, and urea against planting
const short25 = (D.placebo as { short: number }[]).map((x) => x.short), short26 = cells.map((x) => x.short);
const middle = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
const beyond = (v: number[], x: number) => v.filter((q) => (x > 0 ? q > x : q < x)).length;
const urea = (iso: "PHL" | "IND", months: string[]) => {
  const u = (D.monthly.single as Record<string, { months: string[]; all: number[] }>)[`${iso}|urea`];
  return months.reduce((v, m) => v + u.all[u.months.indexOf(m)], 0) / 1e6; // thousand tonnes
};
const PHL25 = urea("PHL", ["202505", "202506"]), PHL26 = urea("PHL", ["202605", "202606"]);
const IND25 = urea("IND", ["202506", "202507"]), IND26 = urea("IND", ["202606", "202607"]);
const eiaQ = (series: number[], q: string) => series[EIA.quarters.indexOf(q)];
const stockFall = (k: string, a: string, b: string) => stocks[k][EIA.stocks.quarters.indexOf(a)] - stocks[k][EIA.stocks.quarters.indexOf(b)];
const lngGulf = (GULF.reduce((v, q) => v + (S.lng.by[q]?.[0] ?? 0), 0)) / S.lng.world[0];

/** April–July loadings of one producer's ports inside or outside the strait, million tonnes */
const loads = (iso: string, side: "in" | "out") => {
  const v = (D.ports.by as unknown as (Record<string, number> & { iso: string; side: string })[]).filter((p) => p.iso === iso && p.side === side);
  return [v.reduce((a, p) => a + (p["base.export"] ?? 0), 0) / 1e6, v.reduce((a, p) => a + (p["cur.export"] ?? 0), 0) / 1e6];
};
const SAUin = loads("SAU", "in"), SAUout = loads("SAU", "out"), AREin = loads("ARE", "in"), IRQ = loads("IRQ", "in"), CEY = loads("TUR", "out");
const KWT = loads("KWT", "in"), QAT = loads("QAT", "in"), IRN = loads("IRN", "in");
const saudiBack = (SAUout[1] - SAUout[0]) / (SAUin[0] - SAUin[1]);

/** non-Gulf suppliers, ranked by the net tonnes they added to the sample's arrivals (all goods but rare gases and acid) */
const movers = (() => {
  const t = new Map<string, Record<string, number>>();
  for (const c of GOODS)
    for (const [q, [a, b]] of Object.entries(S[c].by))
      if (!GULF.includes(q) && Number(q) >= 0) t.set(q, { ...(t.get(q) ?? {}), [c]: (b - a) / 1e9 });
  return [...t].map(([q, v]) => ({ q, net: Object.values(v).reduce((x, y) => x + y, 0), v })).sort((a, b) => b.net - a.net);
})();
const moversTable = (zh: boolean): Block => {
  const show = [...movers.slice(0, 6), ...movers.slice(-3)];
  const top = (v: Record<string, number>, sign: number) => {
    const [c, x] = Object.entries(v).sort((a, b) => (b[1] - a[1]) * sign)[0];
    return `${COMMODITY[c][zh ? "zh" : "en"]} ${x > 0 ? "+" : "−"}${f1(Math.abs(x))}`;
  };
  return {
    table: {
      head: zh ? ["海湾以外的供应方", "净增（百万吨）", "变化最大的一类（百万吨）"] : ["Supplier outside the Gulf", "Net change (Mt)", "Largest single change (Mt)"],
      rows: show.map((m) => [PARTNER[m.q]?.[zh ? "zh" : "en"] ?? m.q, `${m.net > 0 ? "+" : "−"}${f1(Math.abs(m.net))}`, top(m.v, m.net > 0 ? 1 : -1)]),
      caption: zh ? "表 1. 样本从海湾以外多进得最多和少进得最多的国家，4—7 月对上年同期，按净重合计。" : "Table 1. The suppliers outside the Gulf whose shipments to the sample rose or fell most, April–July against a year before, summed by weight.",
      num: [1],
      stack: true,
    },
  };
};
const V0 = (w: string, metric: string) => variants.find((v) => v.window === w && v.metric === metric && v.share === 0.1 && v.pctl === 95)!;
const rhos = variants.map((v) => v.h5?.rho as number).filter((v) => typeof v === "number");

/** how much of one cell's shortfall came from outside the Gulf */
const outside = (r: string, c: string) => {
  const d = cells.find((x) => x.r === r && x.c === c) as Cell & { g0: number; g1: number };
  return 1 - (d.g0 - d.g1) / (d.w0 - d.w1);
};

// ---------------------------------------------------------------- the bill
const yi = (v: number) => f0(Math.abs(v) / 1e8); // 亿美元
const bn = (v: number) => f0(Math.abs(v) / 1e9);
const paid = (list: typeof byImporter, id: string) => list.find((a) => a.id === id)!;

// ---------------------------------------------------------------- weights worked out from values
const FZ = D.frozen as unknown as { dropped: { r: string; c: string }[]; cells: number; big: number; h3: { byproduct: number; main: number; holds: boolean }; h5: { rho: number }; h2: { holds: boolean }; h4: { holds: boolean }; h6: { holds: boolean } };
const unchanged = (["h2", "h3", "h4", "h5", "h6"] as const).every((k) => (FZ[k] as { holds: boolean }).holds === (V[k] as { holds: boolean }).holds) && FZ.big === V.big;

// ---------------------------------------------------------------- the Red Sea had a way round
const yearly = (k: string, y: string, to = 12) => mean(Object.entries(m[k]).filter(([q]) => q.startsWith(y) && Number(q.slice(5)) <= to).map(([, v]) => v));
const BAB23 = yearly("bab", "2023", 10), BAB24 = yearly("bab", "2024"), CAPE23 = yearly("cape", "2023", 10), CAPE24 = yearly("cape", "2024");

// ---------------------------------------------------------------- how long strategic stocks would cover the April–July crude gap
const coverDays = (k: string, mt: number) => stocks[k][EIA.stocks.quarters.indexOf("3Q26")] / ((mt * 7.33) / 122);
const JPNdays = coverDays("Japan", jpnCrudeLost), INDdays = coverDays("India", indCrudeLost);

const calTable = (zh: boolean): Block => {
  const name = (r: string) => IMPORTER[r]?.[zh ? "zh" : "en"] ?? ({ CHN: ["中国", "China"], KOR: ["韩国", "South Korea"], TWN: ["中国台湾", "Taiwan"] } as Record<string, string[]>)[r][zh ? 0 : 1];
  return {
    table: {
      head: zh ? ["进口方", "海关：液体与气体货净重", "PortWatch：油轮到港"] : ["Importer", "Customs: liquids and gases, net weight", "PortWatch: tanker cargo landed"],
      rows: [
        ...CAL.rows.map((d) => [name(d.r), plus(d.c1 / d.c0 - 1), plus(d.p1 / d.p0 - 1)]),
        ...CAL.missing.map((d) => [name(d.r), "—", plus(d.p1 / d.p0 - 1)]),
      ],
      caption: zh ? "表 3. 两把尺子对账：4—7 月对上年同期的变化。后三行没有 2026 年海关月度数据。" : "Table 3. Two measures set side by side: April–July against a year before. The last three have no 2026 customs months.",
      num: [1, 2],
      stack: true,
    },
  };
};

const pct = (x: number) => `${Math.round(Math.abs(x) * 100)}%`;
const f0 = (x: number) => Math.round(x).toLocaleString("en-US");
const f1 = (x: number) => x.toFixed(1);
const f2 = (x: number) => x.toFixed(2).replace("-", "−");
const sh = (x: number) => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toFixed(2);
const wanT = (mt: number) => `${(Math.abs(mt) * 100).toFixed(0)} 万吨`;

const big = cells.filter((c) => c.short > V.cut).sort((x, y) => y.short - x.short);
const replaced = cells.filter((c) => c.repl !== null && c.repl >= 0.25).length;

// ---------------------------------------------------------------- sources
const notes = [
  `Congressional Research Service，${a("https://crsreports.congress.gov/product/pdf/R/R45281", "R45281")}，<i>The Strait of Hormuz: Security Developments and Impacts on Oil, Gas, and Other Commodities</i>，2026 年 8 月 7 日更新。时间线见第 3—6 页，护航与保险见第 7、15—17 页，份额与各类货见第 1、10、13—14 页。`,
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
  `世界银行，${a("https://www.worldbank.org/en/research/commodity-markets", "Commodity Price Data（Pink Sheet）")}，月度均价，读取日 2026 年 12 月 31 日。`,
  `FAO GIEWS，${a("https://www.fao.org/giews/countrybrief/country/PHL/pdf_archive/PHL_Archive.pdf", "Country Brief: The Philippines（存档）")}，2014 年 5 月 7 日期，存档 PDF 第 45 页。`,
  `FAO GIEWS，${a("https://www.fao.org/giews/countrybrief/country/IND/pdf_archive/IND_Archive.pdf", "Country Brief: India（存档）")}，2022 年 5 月 27 日期，存档 PDF 第 15 页。`,
  `The National，${a("https://www.thenationalnews.com/business/energy/2026/09/22/saudi-arabia-restarts-east-west-pipeline-for-crude-exports/", "Saudi Arabia restarts East-West pipeline for crude exports")}，2026 年 9 月 22 日。停运日期各家报道略有出入（9 月 11 日或 13 日）。`,
  `路透社（经 Kitco 转载），${a("https://www.kitco.com/news/off-the-wire/2026-04-14/indonesia-nickel-makers-trim-battery-feed-output-sulphur-squeeze-bites", "Indonesia nickel makers trim battery-feed output as sulphur squeeze bites")}，2026 年 4 月 14 日。减产数字据三名未具名人士。`,
  `半岛电视台，${a("https://www.aljazeera.com/news/2026/7/14/us-strikes-new-targets-in-iran-as-tehran-hits-gulf-states-hormuz", "US reimposes blockade on Iranian ports, launches more strikes")}，2026 年 7 月 14 日。`,
];
const notesEn = [
  `Congressional Research Service, ${a("https://crsreports.congress.gov/product/pdf/R/R45281", "R45281")}, <i>The Strait of Hormuz: Security Developments and Impacts on Oil, Gas, and Other Commodities</i>, updated 7 August 2026. Timeline on pp. 3–6; escorts and insurance on pp. 7 and 15–17; shares by commodity on pp. 1, 10 and 13–14.`,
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
  `World Bank, ${a("https://www.worldbank.org/en/research/commodity-markets", "Commodity Price Data (the Pink Sheet)")}, monthly averages, read 31 December 2026.`,
  `FAO GIEWS, ${a("https://www.fao.org/giews/countrybrief/country/PHL/pdf_archive/PHL_Archive.pdf", "Country Brief: The Philippines (archive)")}, issue of 7 May 2014, p. 45 of the archive PDF.`,
  `FAO GIEWS, ${a("https://www.fao.org/giews/countrybrief/country/IND/pdf_archive/IND_Archive.pdf", "Country Brief: India (archive)")}, issue of 27 May 2022, p. 15 of the archive PDF.`,
  `The National, ${a("https://www.thenationalnews.com/business/energy/2026/09/22/saudi-arabia-restarts-east-west-pipeline-for-crude-exports/", "Saudi Arabia restarts East-West pipeline for crude exports")}, 22 September 2026. Reports differ on the day of the shutdown (11 or 13 September).`,
  `Reuters via Kitco, ${a("https://www.kitco.com/news/off-the-wire/2026-04-14/indonesia-nickel-makers-trim-battery-feed-output-sulphur-squeeze-bites", "Indonesia nickel makers trim battery-feed output as sulphur squeeze bites")}, 14 April 2026. The cut in output rests on three unnamed sources.`,
  `Al Jazeera, ${a("https://www.aljazeera.com/news/2026/7/14/us-strikes-new-targets-in-iran-as-tehran-hits-gulf-states-hormuz", "US reimposes blockade on Iranian ports, launches more strikes")}, 14 July 2026.`,
];

// ---------------------------------------------------------------- tables
const hypTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["假设（算结果前写定）", "怎样算不成立", "结果", "54 种量法里"] : ["Hypothesis (set before any result)", "Fails if", "Result", "Of 54 measures"],
    rows: zh
      ? [
          ["H1 绕行补回不到海湾少运量的一半", "补回超过一半", `成立：按吨补回 ${pct(H1.export.back ?? 0)}`, "只看装船量"],
          ["H2 缺口看货不看国", "进口方能解释的不少于货类", `不成立：两者调整 R² 都接近零（${f2(V.h2.commodity)}、${f2(V.h2.reporter)}）`, `${count("h2")}/${judged("h2")} 成立`],
          ["H3 副产品更难补", "副产品替代率中位数不低于主产品", `成立：${pct(V.h3.byproduct ?? 0)} 对 ${pct(V.h3.main ?? 0)}`, `${count("h3")}/${judged("h3")}`],
          ["H4 有买不到，也有不买了", "超出平常的格子单价一律大涨", `成立：${V.h4.n} 格里 ${V.h4.jumped} 格大涨、${V.h4.flat} 格持平`, `${count("h4")}/${judged("h4")}`],
          ["H5 海湾份额排不出缺口次序", "秩相关不低于 0.6", `成立：秩相关 ${sh(V.h5.rho ?? 0)}`, `${count("h5")}/${judged("h5")}`],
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
    caption: zh ? "表 4. 六条假设及判定。主量法：4—7 月、按净重、海湾份额不低于 10%、第 95 百分位。" : "Table 4. The six hypotheses and their verdicts. Main measure: April–July, net weight, Gulf share at least 10%, 95th percentile.",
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
  minutes: 34,
  blocks: [
    { h: "问题", id: "why" },
    `2026 年 2 月 28 日，美国和以色列开始打击伊朗，霍尔木兹海峡随即几乎停航[^1]。2025 年，船舶定位信号平均每天记录到 ${f0(avg2025)} 艘船过峡；3 月 2 日只剩 4 艘[^2]。此后十个月海峡时开时关，始终没有回到原来的样子。`,
    "这一年里，人们反复引用同一类数字：全球海运石油的四分之一、液化天然气的近五分之一要经过这里[^1]。这些份额说的是危机之前有多少货走这条路，常被直接读成“这么多货会没有”。可是货不是水管里的水。买家会换卖家，卖家会换出口，储备会放出来，有人干脆不买了。",
    "所以这项研究问的是：<b>经霍尔木兹运出的货，缺口最后由谁补上？为什么有些补得上，有些补不上？</b>做法是对 16 个进口方和 14 类货，比较海关记下的 2026 年 4—7 月与 2025 年同月的进口量，再配上港口装船量和海峡过船数。开场末尾那个问题的答案就在下面。",
    { slot: "guess" },
    `先说最要紧的一条：<b>海湾份额排不出缺口的次序。</b>这里的份额按原产国算，是样本基期进口里来自海湾的比重，绕开海峡运出的货也算在内；主量法的秩相关是 ${sh(V.h5.rho ?? 0)}，只有 13 类货，样本小。样本里液化石油气基期有 ${pct(com.lpg.share)} 来自海湾，进口只少了 ${pct(com.lpg.short)}；成品油的海湾份额不到三成，却少了 ${pct(com.products.short)}。缺口大小取决于别的东西：有没有别的出口，别处能不能增产，买家能不能放储备、抢货源，以及这种货是不是别的产品的副产品。`,

    { h: "海峡几乎空了", id: "strait" },
    `按 PortWatch 的估计，2025 年平均每天 ${f0(avg2025)} 艘船过峡，其中一半多是油轮。2026 年 3 月以后的平均数是 ${f1(after)} 艘[^2]。`,
    "停航以后的经过，据美国国会研究服务部的梳理[^1]：4 月 7 日美伊停火两周，通行没有恢复；4 月 13 日美国开始封锁伊朗港口，持续到 6 月中旬；5 月 3 日美方尝试护航通行（“自由计划”），两天后暂停；6 月 17 日两国签署谅解备忘录，伊朗承诺在 60 天内安排商船免费通行；7 月 7—8 日冲突再起，备忘录作废；7 月 14 日美国恢复封锁[^20]。与此同时，胡塞武装 7 月 20 日宣布对沙特实施海上禁运，红海一侧也不安全了[^6]。",
    `备忘录之后有过一次回升：6 月日均 ${f1(m.hormuz["2026-06"])} 艘，7 月 ${f1(m.hormuz["2026-07"])} 艘，8 月以后回到每天三到五艘。`,
    { slot: "transits" },
    `和 2023 年底开始的红海危机放在一起看，差别很清楚。胡塞开始袭击商船以后，曼德海峡的日均过船从 2023 年前十个月的 ${f0(BAB23)} 艘降到 2024 年的 ${f0(BAB24)} 艘，好望角从 ${f0(CAPE23)} 艘增到 ${f0(CAPE24)} 艘，两处合计从 ${f0(BAB23 + CAPE23)} 艘到 ${f0(BAB24 + CAPE24)} 艘，几乎没变。船绕路走了，路长了，货还到得了。霍尔木兹没有这样的好望角：3 月以后日均 ${f1(after)} 艘，比 2025 年少 ${pct(1 - after / avg2025)}，别处没有一条水道多出相应的船。海上没有第二条路，能绕开的只有少数几条管道。后面反复碰到这一点：缺口大小首先看有没有别的门（判断）。`,
    `别的水道没有同样的断崖。马六甲海峡从 2025 年平均每天约 ${f0(mean(Object.entries(m.malacca).filter(([k]) => k.startsWith("2025")).map(([, v]) => v)))} 艘降到 2026 年 11 月的 ${f0(m.malacca["2026-11"])} 艘，苏伊士运河 11 月还高于上年平均。这说明霍尔木兹的下降不是全球航运一起放缓。`,
    "不同机构数出来的绝对值差别很大。据引用 Kpler 数据的报道，3 月 1 日至 12 月 27 日日均 24.3 艘，比 2 月少 81%[^8]；PortWatch 同一段时间只有 5 艘多。两家统计的船型和补漏办法不同，方向一致。读任何一个过船数，都要先问它数的是什么、漏掉了什么。",

    { h: "护航和保险，为什么没把海峡撑开", id: "escort" },
    "这不是海峡第一次成为战场。两伊战争末期的“油轮战”里，伊朗在海湾（包括霍尔木兹）布雷，两伊互相袭击对方和第三国的油轮。美国从 1987 年 7 月起给改挂美国旗的科威特油轮护航，第一批护航船队里就有一艘触雷；1988 年 4 月又打击伊朗的石油平台。当时护航起了作用：伊朗不愿和美国直接对抗，军舰在旁就能吓住它。国会研究服务部认为这条经验这次未必管用，因为这次交战的一方正是美国[^1]。5 月 3 日开始护航的“自由计划”，两天后就暂停了。",
    "保险这条路也走过。3 月 3 日特朗普宣布由美国国际开发金融公司（DFC）为过海湾的船提供政治风险保险，后来和私营保险商一起把再保险额度加到 400 亿美元。据 CRS 引述的新闻报道，到它 8 月成文时，这笔额度还没有承保过一单：承保方说护航没有落实，额度启动不了；航运界起初也说，拦住船的是遇袭风险和船员安全，不是保费。也有分析认为战争险市场从未关闭，只是变贵了[^1]。",
    "对这项研究来说，这意味着海峡开不开主要由安全决定，钱和保单改变不了多少。缺口能补多少，就更要看海峡以外有没有别的门（判断）。",

    { h: "看不见的船", id: "dark" },
    "船舶定位信号有一个缺陷：船可以把应答器关掉。2026 年的海湾，关应答器成了常事。EIA 写明，自 2 月底起霍尔木兹的 AIS 数据“尤其不可靠”，它改用装货港、卸货港等其他信息把过峡的货追出来[^3]。",
    `两种读法差得很远。第三季度，PortWatch 看到的过峡油轮只有上年同期的 ${pct(ais("3Q26"))}，EIA 估计的石油通过量是上年同期的 ${pct(eiaOil("3Q26"))}（9.1 对 21.4 百万桶/日）。第二季度是 ${pct(ais("2Q26"))} 对 ${pct(eiaOil("2Q26"))}。`,
    { slot: "readings" },
    `把两种读数相除，可以估一估看不见的部分有多大。假如单船载量没有大变，第二季度过峡的石油里约 ${pct(1 - ais("2Q26") / eiaOil("2Q26"))}、第三季度约 ${pct(1 - ais("3Q26") / eiaOil("3Q26"))} 走的是定位信号看不到的船（估算）。开场里的“暗船”按同样的思路补画（那里按全部船型计）。`,
    `红海这一侧一样。路透社 8 月 12 日报道：7 月 23 日以来，从沙特延布装出的原油，没有一船全程开着应答器[^6]。在本研究用的 PortWatch 装船数据里，延布从 6 月的 ${f0(outlet("yanbu", "2026-06"))} 万吨跌到 8 月的 ${f0(outlet("yanbu", "2026-08"))} 万吨。这是观测失明，不是停运：EIA 的估计显示，延布 3—11 月平均仍在大量装船[^4]。`,
    { side: "对做分析的人，这是今年最容易踩的坑：把“看到的下降”当成“实际的下降”。凡是只靠船舶信号得出的数，本文只当下限用。", title: "边注 · 观测和事实" },

    { h: "只有石油有别的门", id: "doors" },
    `把海湾产油国的港口分成海峡内外两组。4—7 月，海峡内的港口比上年同期少装了 ${f0(lost("export"))} 百万吨；海峡外的港口（延布、富查伊拉、杰伊汉、阿曼各港等）只多装了 ${f0(gained("export"))} 百万吨，补回 ${pct(H1.export.back ?? 0)}[^2]。油轮装的货补回 ${pct(H1.export_tanker.back ?? 0)}；干散货（化肥、硫磺、铝）没有补回；集装箱几乎没有。受观测失明影响，这组比例偏低，量级可信。`,
    `富查伊拉是一处明显的分歧。PortWatch 显示它 4—7 月全港的装船量从 ${f1(FUJ["base.export"] / 1e6)} 百万吨降到 ${f1(FUJ["cur.export"] / 1e6)} 百万吨。EIA 给的是另一个口径：经阿布扎比原油管道到富查伊拉再出口的原油，3—11 月平均从上年的 100 万桶/日升到 170 万[^4]。一个是全港吨数，一个只算管道供应的原油，时段也不同，两者不能直接相减；可是方向相反，多半是有关了应答器的船没被看到（判断）。假定全港装船也按这个增幅放大，补回比例升到 ${pct(H1fuj)}，仍远不到一半，H1 不受影响（情景）。`,
    { slot: "outlets" },
    "石油是例外，因为沙特和阿联酋早就修了绕开海峡的管道。战前（2025 年 6 月）EIA 估计，两国管道能腾出的余量约 260 万桶/日[^5]。实际走得更多：2026 年 3—11 月，经延布、富查伊拉（只算管道供应的部分）和杰伊汉出口的原油平均约 550 万桶/日，比 2025 年的 240 万多出 310 万；其中延布从 130 万升到 360 万[^4]。",
    `按产油国拆开，这扇后门几乎只属于沙特。4—7 月，沙特在海峡内各港的装船从 ${f0(SAUin[0] * 100)} 万吨降到 ${f0(SAUin[1] * 100)} 万吨，延布等红海港口从 ${f0(SAUout[0] * 100)} 万吨增到 ${f0(SAUout[1] * 100)} 万吨，补回了海峡内损失的 ${pct(saudiBack)}。阿联酋海峡内少了 ${f0((AREin[0] - AREin[1]) * 100)} 万吨，海峡外的富查伊拉按 PortWatch 反而少了（上面说过可能漏记）。伊拉克少了 ${f0((IRQ[0] - IRQ[1]) * 100)} 万吨，经土耳其杰伊汉只多出 ${f0((CEY[1] - CEY[0]) * 100)} 万吨。科威特和卡塔尔几乎没有别的出口，装船只剩上年的 ${pct(KWT[1] / KWT[0])} 和 ${pct(QAT[1] / QAT[0])}。伊朗在美国封锁下从 ${f0(IRN[0] * 100)} 万吨降到 ${f0(IRN[1] * 100)} 万吨。同一场中断，各产油国受的打击差出几倍，差别主要在几十年前有没有修那条管道（判断）。`,
    "即便按 EIA 的数，绕行出去的约 550 万桶/日也远低于原来经海峡的约 2000 万。管道这条路也不安全：胡塞武装袭击沙特油轮，9 月 11 日东西管道遭无人机袭击，22 日才恢复低量输送[^7][^18]。下面可以自己试一次调度。",
    { slot: "dispatch" },
    "液化天然气没有管道可绕。卡塔尔能源公司 3 月初停止液化生产并宣布不可抗力[^1]。也没有战略天然气储备可放，海湾以外的液化装置大多已接近满负荷[^1]。干散货同样没有像样的另一个出口。",

    { h: "装船先停，到货后停", id: "timing" },
    "海关记的是到货，不是装船。一船货从海湾开到亚洲要两三周，到欧洲更久，所以三月靠岸的多是二月装的。要把港口的数和海关的数对起来，得先知道两者差几个月。下图把海湾装船量和样本从海湾的到货画在一起，可以自己把到货线往前挪，看挪几个月最贴合。",
    { slot: "timing" },
    `挪一个月最贴合：两条线的相关系数从 ${f2(FIT0.r)} 升到 ${f2(FIT1.r)}，开战以后的平均差距从 ${Math.round(FIT0.gap * 100)} 个点缩到 ${Math.round(FIT1.gap * 100)} 个点。本研究用 4—7 月的到货，对应的装船大体在 3—6 月，正是海峡中断最严重的几个月。`,
    `3 到 7 月，海湾装船只有 2025 年月均的 ${pct(loadLow[0])}—${pct(loadLow[1])}；晚一个月的 4 到 8 月，到货还有 ${pct(gotLow[0])}—${pct(gotLow[1])}。到货按原产国记，经延布、富查伊拉绕出的货仍算海湾货；PortWatch 漏掉关应答器的装船，也会让装船线偏低（判断）。样本的总到货从未低于 2025 年月均的 ${pct(everyLow[0])}：海湾货原来占样本进口的 ${pct(totals.gulf0 / totals.w0)}，4—7 月少了 ${pct(totals.gulf / totals.gulf0)}，别处补回其中的 ${pct(totals.other / totals.gulf)}，总量于是只少了 ${pct(totals.total / totals.w0)}。`,

    { h: `进口总量只少了 ${pct(totals.total / totals.w0)}`, id: "imports" },
    `海关记录讲的是另一回事。样本 16 方合计，原油进口从 ${f0(world("crude")[0])} 百万吨降到 ${f0(world("crude")[1])} 百万吨，只少 ${pct(1 - world("crude")[1] / world("crude")[0])}。从海湾少进了 ${f0(-chg("crude", "gulf"))} 百万吨，从委内瑞拉、美国、巴西、俄罗斯分别多进 ${f0(chg("crude", "862"))}、${f0(chg("crude", "842"))}、${f0(chg("crude", "76"))}、${f0(chg("crude", "643"))} 百万吨。液化天然气几乎持平（${f1(world("lng")[0])} 对 ${f1(world("lng")[1])} 百万吨）：卡塔尔少 ${f1(-chg("lng", "634"))} 百万吨，美国多 ${f1(chg("lng", "842"))} 百万吨，挪威、阿曼、加拿大也多了一点。尿素的总量没有变（${f1(world("urea")[0])} 百万吨），来源从海湾和俄罗斯换到土库曼斯坦、尼日利亚、埃及。`,
    { slot: "matrix" },
    `大买家的换法各不相同。日本原油九成以上原本来自海湾，4—7 月仍少进 ${pct(cell("JPN", "crude").short)}；来自美国的从 ${f1(flowOf("JPN|crude", 842)[1] / 1e9)} 百万吨增到 ${f1(flowOf("JPN|crude", 842)[2] / 1e9)} 百万吨。印度少进 ${pct(cell("IND", "crude").short)}，从伊拉克少了 ${f1((flowOf("IND|crude", 368)[1] - flowOf("IND|crude", 368)[2]) / 1e9)} 百万吨，委内瑞拉和俄罗斯补了一部分。欧盟的成品油少了 ${pct(cell("EUR", "products").short)}，少掉的来自科威特、沙特，还有印度（印度同期原油进口也少了一成多，两者可能有关）。`,
    `海关少收的原油，有一部分由储备顶上。EIA 估计日本的战略石油库存从一季度末的 ${stocks.Japan[1]} 百万桶降到二季度末的 ${stocks.Japan[2]} 百万桶，减少 ${stocks.Japan[1] - stocks.Japan[2]} 百万桶；4—7 月日本少进原油约 ${f1(jpnCrudeLost)} 百万吨，按每吨约 7.3 桶折算约 ${f0(jpnCrudeLost * 7.33)} 百万桶[^3]。两者的时间口径不完全一致，只能说量级相当。印度少进约 ${f1(indCrudeLost)} 百万吨原油，战略库存没有动。`,
    `放到全球看，EIA 估计世界石油供应从 2025 年第三季度的 ${eiaQ(EIA.world_oil_supply_mbd, "3Q25")} 百万桶/日降到 2026 年第一季度的 ${eiaQ(EIA.world_oil_supply_mbd, "1Q26")}，第三季度回到 ${eiaQ(EIA.world_oil_supply_mbd, "3Q26")} 百万桶/日[^3]。缺的部分里有一块靠储备顶住：从一季度末到三季度末，美国战略库存少了 ${stockFall("United States", "1Q26", "3Q26")} 百万桶，日本少了 ${stockFall("Japan", "1Q26", "3Q26")} 百万桶，中国少了 ${stockFall("China", "1Q26", "3Q26")} 百万桶（EIA 把中国的商业库存也算作战略库存）。储备能顶几个季度，顶不了几年（判断）。`,
    `（情景）如果原油缺口按 4—7 月的速度持续、只靠战略储备来补，日本 9 月底的战略库存（${stocks.Japan[3]} 百万桶）大约能撑 ${f0(JPNdays)} 天，印度（${stocks.India[3]} 百万桶）只能撑 ${f0(INDdays)} 天左右[^3]。这是两个很粗的假设：没算商业库存，也没算买家找到更多货源让缺口缩小。可是两个数差出近十倍，同样性质的缺口，各国能扛的时间很不一样。`,
    { note: "样本里没有中国、韩国和中国台湾：它们 2026 年的月度数据还没有进 Comtrade，而它们是海湾原油的大买家。样本里的国家从别处多买到的货，可能正是别人少买到的。样本缺口小，推不出全世界缺口小。", title: "这一节的限定" },

    { h: "缺口从哪里来", id: "from" },
    "进口方少收的总量可以拆成两半：从海湾少进了多少，从其他地方多进或少进了多少。拆开以后，“缺口”两个字里混着的几件事就分开了。下图把每一类货的两半并排放在一起。这里算的是所有有记录的进口方，不限进表的格子，同一类货的百分比可能和前面几张图略有出入。",
    { slot: "from" },
    `有三类货几乎原样补回。液化天然气从海湾少进 ${f1(-gap("lng").gulf)} 百万吨，别处多进 ${f1(gap("lng").other)} 百万吨；尿素少 ${f1(-gap("urea").gulf)}、多 ${f1(gap("urea").other)} 百万吨，增量来自土库曼斯坦、尼日利亚、埃及和越南；乙二醇少 ${wanT(gap("glycol").gulf)}、多 ${wanT(gap("glycol").other)}，几乎全是美国货。我的判断是，这三类在海湾之外本来就有现成的大供应国，缺的只是把货挪过来。`,
    `液化天然气的“原样补回”要小心读。EIA 估计第二季度过峡的液化天然气只有上年同期的 ${pct(eiaQ(EIA.hormuz_lng_bcfd, "2Q26") / eiaQ(EIA.hormuz_lng_bcfd, "2Q25"))}[^3]。样本几乎持平，是因为样本里的海湾来货本来就只占 ${pct(lngGulf)}；卡塔尔的液化天然气约 24% 销往中国[^1]，中国不在样本里。样本补回来的货，有一部分可能是从别人手里抢来的（判断）。`,
    `原油、液化石油气、聚乙烯、硫磺、合成氨和甲醇只补回一部分。原油从海湾少进 ${f0(-gap("crude").gulf)} 百万吨，别处多进 ${f0(gap("crude").other)} 百万吨，补回 ${pct(back("crude"))}；液化石油气补回 ${pct(back("lpg"))}，聚乙烯 ${pct(back("polyethylene"))}，硫磺 ${pct(back("sulphur"))}，合成氨 ${pct(back("ammonia"))}，甲醇只有 ${pct(back("methanol"))}。聚乙烯的增量主要是中国货（+${wanT(moved("polyethylene", "156"))}），硫磺主要靠加拿大（+${wanT(moved("sulphur", "124"))}）。`,
    `还有几类，海湾以外的供应方也在缩。磷酸铵肥总共少进 ${wanT(gap("phosphates").total)}，海湾只占 ${wanT(gap("phosphates").gulf)}；摩洛哥少 ${wanT(moved("phosphates", "504"))}，中国少 ${wanT(moved("phosphates", "156"))}，俄罗斯少 ${wanT(moved("phosphates", "643"))}。成品油少进 ${wanT(gap("products").total)}，海湾占 ${wanT(gap("products").gulf)}，中国、俄罗斯、印度合计另少 ${wanT(moved("products", "156") + moved("products", "643") + moved("products", "699"))}，美国、马来西亚、委内瑞拉多出的货没能填平。原铝从海湾少进 ${wanT(gap("aluminium").gulf)}，别处合计几乎没动：加拿大、印尼、阿根廷和中国多出来的，被俄罗斯和莫桑比克的减少抵掉了。`,
    `所以“海峡造成了多少缺口”没法从总量上直接读出。磷酸铵肥看上去少了 ${pct(gap("phosphates").total / gap("phosphates").w0)}，缺口的 ${pct(gap("phosphates").other / gap("phosphates").total)} 在海湾以外；只盯着海湾份额，会把原因看反。这是份额排不出缺口的原因之一。`,
    `按供应方合计，补位的主要是两个国家：美国多供 ${f1(movers[0].net)} 百万吨，委内瑞拉 ${f1(movers[1].net)} 百万吨，两家加起来超过了海湾以外全部的净增量（${f1(totals.other)} 百万吨）；往下是巴西、阿曼、加拿大和马来西亚。与此同时，印度、尼日利亚和中国对样本的供货反而减少。补缺的能力集中在少数几个有闲置产能或库存的出口国手里（判断）。`,
    moversTable(true),
    "某一类货里每个供应方两年各送来多少，可以在下图里逐类看。",
    { slot: "stepped" },

    { h: "多大的缺口才算超出平常", id: "ordinary" },
    `单个“进口方×货类”的进口量本来就起伏很大，一船货早到晚到就能差出两三成。为了划一条线，把同样的算法用在海峡开着的一年（2025 年 4—7 月对 2024 年同月），缺口的第 95 百分位是 ${pct(V.cut)}。`,
    { slot: "sampler" },
    `按这条线，进表的 ${cells.length} 个格子里只有 ${big.length} 个超出平常：印度硫磺（少 ${pct(cell("IND", "sulphur").short)}）、巴西硫磺（${pct(cell("BRA", "sulphur").short)}）、马来西亚甲醇（${pct(cell("MYS", "methanol").short)}）、菲律宾尿素（${pct(cell("PHL", "urea").short)}）和菲律宾稀有气体（${pct(cell("PHL", "raregas").short)}）。这条线偏高，下面说“超出平常”时是保守的。`,
    `超出平常的缺口不一定出在海湾。印度硫磺的缺口里 ${pct(outside("IND", "sulphur"))} 在海湾以外（阿曼和俄罗斯少供），马来西亚甲醇是 ${pct(outside("MYS", "methanol"))}（主要是阿曼），菲律宾尿素是 ${pct(outside("PHL", "urea"))}（印尼、马来西亚和中国），菲律宾稀有气体是 ${pct(outside("PHL", "raregas"))}（主要是日本）；只有巴西硫磺的缺口主要来自海湾。阿曼在海峡外，但它少供的原因本研究没有查，不能算到海峡头上，也不能排除。`,
    `线划得高，不等于这一年和平常一样。进表格子的缺口中位数，2025 年是 ${pct(middle(short25))}，2026 年是 ${pct(middle(short26))}；缺两成以上的格子从 ${beyond(short25, 0.2)} 个增到 ${beyond(short26, 0.2)} 个（两年进表 ${short25.length}、${short26.length} 个），反过来多进两成以上的从 ${beyond(short25, -0.2)} 个减到 ${beyond(short26, -0.2)} 个。整个分布向缺的一侧移了，只是多数格子单独看还没有超出平常年份的极端情形。`,

    { h: "海湾份额排不出缺口次序", id: "share" },
    `如果份额能说明问题，海湾份额越高的货应该缺得越多。实际上排不出缺口次序：主量法秩相关 ${sh(V.h5.rho ?? 0)}，只有 13 类货，样本小；换 54 种量法，在 ${sh(Math.min(...rhos))} 到 ${sh(Math.max(...rhos))} 之间，都低于 0.6。`,
    { slot: "share" },
    `几个例子。液化石油气的海湾份额最高（${pct(com.lpg.share)}），缺口只有 ${pct(com.lpg.short)}，印度用美国货顶掉了一大块阿联酋和卡塔尔的缺口（美国货从 ${f1(flowOf("IND|lpg", 842)[1] / 1e9)} 增到 ${f1(flowOf("IND|lpg", 842)[2] / 1e9)} 百万吨），自己仍少了 ${pct(cell("IND", "lpg").short)}。尿素的海湾份额 ${pct(com.urea.share)}，进表的格子合计反而多进了 ${pct(com.urea.short)}：印度进口增到原来的 ${f1(cell("IND", "urea").w1 / cell("IND", "urea").w0)} 倍，单价涨了 ${pct(cell("IND", "urea").price ?? 0)}。成品油的海湾份额在 13 类里最低之一（${pct(com.products.share)}），缺口却有 ${pct(com.products.short)}：同一时期俄罗斯和中国的来货也少了（样本合计各少约 ${f0(-chg("products", "643") * 100)} 万吨和 ${f0(-chg("products", "156") * 100)} 万吨），原因与海峡不一定有关。`,
    "份额只说了一件事：危机以前依赖谁。它没说运输有没有别的门，别处能不能增产，买家有没有库存、有没有钱抢货，也没说下游会不会间接受影响。",
    `另一条假设也没有通过。原先猜缺口主要看货类、少看国家；结果只按货类分组，或只按进口方分组，调整后的 R² 都接近零（${f2(V.h2.commodity)} 和 ${f2(V.h2.reporter)}）。缺口很少由单一因素决定，同一种货在不同国家可以一个大跌、一个反增。`,

    { h: "缺口大的，多半是买不到", id: "price" },
    `缺口有两种：想买买不到，或者不买了。前一种单价会大涨，后一种单价不大动。超出平常的 ${big.length} 个格子里，单价涨两成以上的 ${V.h4.jumped} 个，持平的 ${V.h4.flat} 个。印度硫磺单价涨 ${pct(cell("IND", "sulphur").price ?? 0)}，巴西涨 ${pct(cell("BRA", "sulphur").price ?? 0)}，马来西亚甲醇涨 ${pct(cell("MYS", "methanol").price ?? 0)}。持平的是菲律宾稀有气体：量少了 ${pct(cell("PHL", "raregas").short)}，单价只动了 ${pct(cell("PHL", "raregas").price ?? 0)}，更像需求问题或订单挪动。`,
    { slot: "price" },
    "两种缺口要用不同的办法应对：买不到要找货源，不买了要问为什么不买。海关数据分不开价格太贵、下游停工还是压库存，这里只能指出哪个格子像哪一类。",
    `再把单价放到国际基准价旁边看[^15]。2026 年 4—7 月的均价比上年同期：迪拜原油高 ${pct(bench("dubai"))}，欧洲天然气高 ${pct(bench("gas_europe"))}，尿素高 ${pct(bench("urea"))}，原铝高 ${pct(bench("aluminium"))}，磷酸二铵高 ${pct(bench("dap"))}。铜不经过霍尔木兹，同期也高了 ${pct(bench("copper"))}。可是铜的涨价几乎全在开战以前：和 2026 年 2 月比，4—7 月的铜价只高 ${pct(sinceWar("copper"))}，迪拜原油高 ${pct(sinceWar("dubai"))}，欧洲天然气高 ${pct(sinceWar("gas_europe"))}，尿素高 ${pct(sinceWar("urea"))}，原铝高 ${pct(sinceWar("aluminium"))}。单价和上年同期比出来的涨幅因此混着两样东西，开战前就有的普涨和开战后的涨价。`,
    { slot: "bench" },
    `进口方付的单价多数涨得比基准价多：主要买家的原油单价涨了 ${pct(unitUp("crude")[0])} 到 ${pct(unitUp("crude")[1])}，基准只涨 ${pct(bench("dubai"))}；印度的尿素涨 ${pct(cell("IND", "urea").price ?? 0)}，基准涨 ${pct(bench("urea"))}。超出的部分里有运费、保险、品种和临时采购的溢价（判断）。同样一吨货，急着买的人付得更多。`,
    `铝价最能说明这一点。多数进口方的原铝单价比上年同期涨了 ${pct(unitUp("aluminium")[0])} 到 ${pct(unitUp("aluminium")[1])}，伦敦铝价涨 ${pct(bench("aluminium"))}，铜涨 ${pct(bench("copper"))}：按上年同期比，铝价里看不出海峡的痕迹。改和开战前的 2 月比，铝高 ${pct(sinceWar("aluminium"))}，铜高 ${pct(sinceWar("copper"))}，多出来的部分可能和海湾停供有关，单凭价格证明不了（判断）。`,

    { h: "账单：多付的钱从哪来", id: "bill" },
    `把单价和数量合起来看一笔账。这些进口方 4—7 月为表中货类（稀有气体除外）付了 ${yi(bill.v1)} 亿美元，上年同期是 ${yi(bill.v0)} 亿美元，多了 ${yi(bill.v1 - bill.v0)} 亿。拆开看，单价上涨让账单多出 ${yi(bill.price)} 亿，少买的货省下 ${yi(bill.qty)} 亿。按去年的单价算，货少了 ${pct(-bill.qty / bill.v0)}，钱却多花了 ${pct((bill.v1 - bill.v0) / bill.v0)}。`,
    { slot: "bill" },
    `原油占大头：账单多了 ${yi(paid(byCommodity, "crude").v1 - paid(byCommodity, "crude").v0)} 亿美元，其中单价多出 ${yi(paid(byCommodity, "crude").price)} 亿。成品油多 ${yi(paid(byCommodity, "products").v1 - paid(byCommodity, "products").v0)} 亿，单价多出 ${yi(paid(byCommodity, "products").price)} 亿，可是少买省下了 ${yi(paid(byCommodity, "products").qty)} 亿。硫磺的账单从 ${yi(paid(byCommodity, "sulphur").v0)} 亿涨到 ${yi(paid(byCommodity, "sulphur").v1)} 亿，进表格子的量少了 ${pct(com.sulphur.short)}，钱翻了一倍多。`,
    `按进口方看，欧盟多付 ${yi(paid(byImporter, "EUR").v1 - paid(byImporter, "EUR").v0)} 亿美元，印度 ${yi(paid(byImporter, "IND").v1 - paid(byImporter, "IND").v0)} 亿。日本的账单几乎没涨（多 ${yi(paid(byImporter, "JPN").v1 - paid(byImporter, "JPN").v0)} 亿），可那是少买压下来的：单价让它多出 ${yi(paid(byImporter, "JPN").price)} 亿，数量少了省下 ${yi(paid(byImporter, "JPN").qty)} 亿。对日本这样缺口大的国家，账单看着平稳，缺的那部分才是代价（判断）。`,
    "价格里混着两件事：海峡中断的溢价，和开战前就有的普涨。上一节的基准价说明原油、气和尿素的涨价多数发生在开战以后；这张账单不再细分两者，读它时应把它当作这一年进口账单变了多少，而不是海峡让各国多付了多少。",

    { h: "逐类看：同样是缺，补法不同", id: "goods" },
    "前面的数把 16 个进口方合在一起。分开看，补法差别很大。",
    { h3: "原油与成品油：换卖家，付溢价" },
    `印度从伊拉克少进原油 ${wanT(flow("IND|crude", 368))}，委内瑞拉和巴西合计多供 ${wanT(flow("IND|crude", 862) + flow("IND|crude", 76))}，同时从美国少买 ${wanT(flow("IND|crude", 842))}，总量比上年少 ${pct(cell("IND", "crude").short)}。日本的原油 ${pct(cell("JPN", "crude").share)} 原来自海湾，从阿联酋和沙特各少进约 700 万吨，美国只补上 ${wanT(flow("JPN|crude", 842))}。欧盟从伊拉克和尼日利亚少进的货，由美国和巴西多供的 ${wanT(flow("EUR|crude", 842) + flow("EUR|crude", 76))}补了回来，总量反而多了 ${pct(cell("EUR", "crude").short)}。埃及的原油进口按金额是上年的 ${f1(cell("EGY", "crude").w1 / cell("EGY", "crude").w0)} 倍，增量大部分来自俄罗斯。`,
    `成品油缺得更深。欧盟少 ${pct(cell("EUR", "products").short)}，来自科威特和印度的货分别少了 ${wanT(flow("EUR|products", 414))}和 ${wanT(flow("EUR|products", 699))}，美国、尼日利亚只补回一小部分。日本少 ${pct(cell("JPN", "products").short)}，阿联酋和卡塔尔少掉的货，阿尔及利亚和美国各补了约 ${wanT(flow("JPN|products", 842))}。美国少 ${pct(cell("USA", "products").short)}，减量主要来自荷兰等海湾以外的来源。`,
    { h3: "气：卡塔尔的缺口，美国接了大半" },
    `卡塔尔停产以后，印度从卡塔尔少进液化天然气 ${wanT(flow("IND|lng", 634))}，美国多供 ${wanT(flow("IND|lng", 842))}、尼日利亚多供 ${wanT(flow("IND|lng", 566))}，进口总量反而多了 ${pct(cell("IND", "lng").short)}，单价涨 ${pct(cell("IND", "lng").price ?? 0)}。液化石油气更依赖海湾：印度 ${pct(cell("IND", "lpg").share)} 的进口来自海湾，从阿联酋和卡塔尔少进 ${wanT(flow("IND|lpg", 784) + flow("IND|lpg", 634))}，美国多供 ${wanT(flow("IND|lpg", 842))}，缺口仍有 ${pct(cell("IND", "lpg").short)}。印尼和菲律宾靠美国货，进口反而多了。`,
    { h3: "化肥原料：付得起的买到了" },
    `尿素总量没变，分布很不均匀。印度进口是上年的 ${f1(cell("IND", "urea").w1 / cell("IND", "urea").w0)} 倍，埃及和土库曼斯坦增得最多，单价涨 ${pct(cell("IND", "urea").price ?? 0)}。澳大利亚从沙特和阿联酋少进 ${wanT(flow("AUS|urea", 682) + flow("AUS|urea", 784))}，尼日利亚和马来西亚补回 ${wanT(flow("AUS|urea", 566) + flow("AUS|urea", 458))}，缺 ${pct(cell("AUS", "urea").short)}，单价涨 ${pct(cell("AUS", "urea").price ?? 0)}。巴西少 ${pct(cell("BRA", "urea").short)}，菲律宾少 ${pct(cell("PHL", "urea").short)}。我的读法是：愿意付现货价的多半买到了，其余的少买了。`,
    `合成氨单价涨得最凶：印度少进 ${pct(cell("IND", "ammonia").short)}，单价涨 ${pct(cell("IND", "ammonia").price ?? 0)}，中国多供了 ${wanT(flow("IND|ammonia", 156))}。磷酸铵肥少掉的主要是摩洛哥货：印度少 ${wanT(flow("IND|phosphates", 504))}，巴西少 ${wanT(flow("BRA|phosphates", 504))}。硫磺放到下一节单独讲。`,
    { h3: "化肥还要看月份" },
    `缺口落在哪个月，比总量更要紧。菲律宾的主季水稻和玉米通常在 4 月初到 6 月中播种[^16]，今年 5、6 月菲律宾只到了 ${f0(PHL26)} 千吨尿素，上年同期 ${f0(PHL25)} 千吨，少了 ${pct(1 - PHL26 / PHL25)}。印度相反：主季 Kharif 作物大约从 5 月底随季风开播[^17]，6、7 月印度尿素到货 ${f0(IND26 / 10)} 万吨，是上年同期的 ${f1(IND26 / IND25)} 倍。4—7 月的总量把这两件事都抹平了。`,
    "进口记录说不出这对收成意味着什么：农民可能动用了库存、少施了肥，或改用别的氮肥（判断）。能确定的只是，同样的缺口落在播种前和落在播种后，分量不同。",
    { h3: "铝与化工品：美国和中国在补位" },
    `原铝的缺口分散在很多进口方：欧盟少 ${pct(cell("EUR", "aluminium").short)}（莫桑比克和俄罗斯货减少），土耳其少 ${pct(cell("TUR", "aluminium").short)}（阿联酋和俄罗斯），日本少 ${pct(cell("JPN", "aluminium").short)}（阿联酋）。甲醇是补得最差的一类：印度少 ${pct(cell("IND", "methanol").short)}，主要是伊朗少供 ${wanT(flow("IND|methanol", 364))}，委内瑞拉和中国各补约 ${wanT(flow("IND|methanol", 862))}，单价涨 ${pct(cell("IND", "methanol").price ?? 0)}。乙二醇相反，印度、土耳其、欧盟和埃及的缺口几乎都由美国货顶上。聚乙烯换进了中国货，印度、印尼、马来西亚和菲律宾从中国合计多进约 ${wanT(["IND", "IDN", "MYS", "PHL"].reduce((v, r) => v + flow(`${r}|polyethylene`, 156), 0))}。稀有气体（含氦）按金额看，欧盟少 ${pct(cell("EUR", "raregas").short)}，主要是卡塔尔货少了 ${f0(-flow("EUR|raregas", 634) * 1e5)} 万美元；日本几乎没少，美国货顶上了卡塔尔的位置。`,


    { h: "副产品补回的比例更低", id: "byproduct" },
    `硫磺主要是炼油和处理天然气时脱出来的；氦气来自天然气液化和气田。它们的产量跟着主产品走，价格再高也很难单独增产。2025 年海湾五国（沙特、阿联酋、卡塔尔、科威特、伊朗）合计约占全球硫产量的四分之一，卡塔尔一国约占全球氦产量的三分之一[^10]。`,
    `结果支持这一点：按格子中位数，副产品补回的比例低于主产品（${pct(V.h3.byproduct ?? 0)} 对 ${pct(V.h3.main ?? 0)}），54 种量法里 ${count("h3")} 种成立。换成样本合计就不是这样：硫磺补回 ${pct(back("sulphur"))}，高于合成氨的 ${pct(back("ammonia"))}、甲醇的 ${pct(back("methanol"))} 和原铝的 ${pct(back("aluminium"))}；稀有气体的格子中位数 ${pct(medRepl("raregas"))} 也高于原油的 ${pct(medRepl("crude"))}。所以这里比的是两组格子的中位数，不是说哪一种货补得最少。硫磺样本合计少了 ${pct(1 - world("sulphur")[1] / world("sulphur")[0])}。加拿大多供了 ${wanT(chg("sulphur", "124"))}，卡塔尔少 ${wanT(chg("sulphur", "634"))}、沙特少 ${wanT(chg("sulphur", "682"))}。`,
    `氦是另一种典型的副产品。USGS 估计 2025 年全球氦产量约 1.9 亿立方米，卡塔尔约 6,300 万，美国约 8,100 万[^10]。美国的氦主要用在实验室与特种气体、半导体与光纤的气氛控制、浮升气和核磁共振上[^10]。卡塔尔的氦随液化天然气生产，液化一停，氦跟着停。它装在特制的保温高压集装箱里由集装箱船运走[^1]，而海峡内港口的集装箱装船 4—7 月从 ${f0(H1.export_container.in0 / 1e4)} 万吨降到 ${f0(H1.export_container.in1 / 1e4)} 万吨。样本的稀有气体进口按金额少了 ${pct(gap("raregas").total / gap("raregas").w0)}，海湾少掉的 ${f0(-gap("raregas").gulf * 100)} 万美元别处合计几乎没有补上：日本靠美国货顶住了，欧盟没有。`,
    `这里要扣掉一层与海峡无关的原因：俄罗斯自 2025 年 11 月起禁止硫磺出口[^11]，样本从俄罗斯少进 ${wanT(chg("sulphur", "643"))}，几乎和沙特一样多。硫磺在开战前就已经偏紧：印尼的到货单价 2025 年 4 月是 ${f0(idnPrice("202504"))} 美元/吨，2026 年 1 月已到 ${f0(idnPrice("202601"))} 美元。`,
    `硫磺顺着产业链往下走。印尼用高压酸浸法从红土镍矿里提镍，要大量硫酸。先说一个反向的数：4—7 月印尼硫磺总进口 ${f0(idnSum(idn.all, "202604", "202607") / 1e7)} 万吨，比上年同期的 ${f0(idnSum(idn.all, "202504", "202507") / 1e7)} 万吨还多 ${pct(idnSum(idn.all, "202604", "202607") / idnSum(idn.all, "202504", "202507") - 1)}；其中 4—6 月少约 ${pct(1 - idnSum(idn.all, "202604", "202606") / idnSum(idn.all, "202504", "202506"))}，7 月大批到货；少了的只是来自海湾的部分，降了 ${pct(1 - idnSum(idn.gulf, "202604", "202607") / idnSum(idn.gulf, "202504", "202507"))}。4—6 月从海湾进口的硫磺分别只有 ${f0(idnGulf("202604"))}、${f0(idnGulf("202605"))}、${f0(idnGulf("202606"))} 千吨，备忘录之后 7 月到了一批（${f0(idnGulf("202607"))} 千吨）。供应紧、价格高确实影响到了生产：路透社 4 月 14 日引三名未具名人士说，数家镍厂因缺硫磺把混合氢氧化镍钴减产至少 10%[^19]。同期镍中间品出口（HS 750120），4—7 月合计 ${f0(nkSum("2026"))} 千吨，比上年同期的 ${f0(nkSum("2025"))} 千吨少 ${pct(1 - nkSum("2026") / nkSum("2025"))}，8 月以后回升。这个降幅不能都记在硫磺头上：2026 年的镍矿开采配额年初从上年的 3.79 亿湿吨下调到 2.5—2.7 亿[^19]，缺硫磺和缺矿这两种原因，用这些数分不开。中国 5 月起停止硫酸出口[^12]也在同一时段，4 月中国硫酸的最大去向正是印尼。`,
    { slot: "sulphur" },
    `磷肥是另一条链。样本的磷酸铵肥进口少了 ${pct(1 - world("phosphates")[1] / world("phosphates")[0])}，少掉的主要不在海湾，而在摩洛哥（${f0(-phos("504"))} 千吨）和中国（${f0(-phos("156"))} 千吨）。中国的部分有政策原因：3—8 月暂停磷酸铵出口审批[^13]。摩洛哥的 OCP 是用进口硫磺的大户，路透社 4 月引两名未具名的公司人士说，它二季度产量预计下降约三成，做法是把下半年的检修提前[^14]。硫磺短缺在其中占多少，公开材料说不清，这里不下结论。`,

    { h: "换一种量法，结论翻不翻", id: "robust" },
    `单一量法的结论容易是量法造出来的。下面的开关可以改窗口、改用金额、改海湾份额的门槛和“平常”的边界。海湾份额排不出缺口（H5）在全部 ${judged("h5")} 种组合里成立，副产品更难补（H3）在 ${count("h3")}/${judged("h3")} 种里成立。“看货不看国”（H2，${count("h2")}/${judged("h2")}）和“有买不到也有不买了”（H4，${count("h4")}/${judged("h4")}）随量法翻面，不能当结论用。`,
    `把几种主要变法并排看。主量法是按重量、4—7 月：进表 ${V0("apr-jul", "kg").cells} 格，超出平常的 ${V0("apr-jul", "kg").big} 格。改按金额，进表变成 ${V0("apr-jul", "usd").cells} 格，超出的只剩 ${V0("apr-jul", "usd").big} 格，“看货不看国”反倒成立，补货后来源更集中的格子也过了半（${V0("apr-jul", "usd").h6.up}/${V0("apr-jul", "usd").h6.n}）。窗口拉到各方最新月份、又按金额算时，超出平常的只剩 ${V0("apr-last", "usd").big} 格，“有买不到也有不买了”也不再成立。海湾份额与缺口的秩相关，在全部变法里从 ${sh(Math.min(...rhos))} 到 ${sh(Math.max(...rhos))}，都远低于 0.6。经得起所有换法的，主要是“份额排不出缺口”这一条；格子层面的数，要连着量法一起读。`,
    { slot: "definitions" },
    `一条原先以为会成立的假设被否了：<b>补回来的货并没有普遍换成更集中的依赖。</b>（这是按净重算的结果；改按金额，${byValue("h6")[1]} 种组合里有 ${byValue("h6")[0]} 种反过来。）在补回缺口四分之一以上的 ${replaced} 个格子里，只有 ${V.h6!.up} 个的来源比上年更集中。样本进口国多半是分头找货，没有全部转向某一个新卖家。`,

    { h: "怀疑者会怎么说", id: "doubts" },
    `<b>“份额不等于缺口，这本来就是常识。”</b>是常识。但两者的关系弱到什么程度、弱在哪里，要看账：主量法下 13 类货的秩相关是 ${sh(V.h5.rho ?? 0)}，方向还是反的。原因能逐类拆开：有的货补得回（液化天然气、尿素、乙二醇），有的货缺口本来就在别处（磷酸铵肥、成品油、原铝）。`,
    `<b>“样本里没有中国和韩国，结论不完整。”</b>是的。我试过用 PortWatch 的油轮到港量替它们估算：4—7 月，中国比上年同期少 ${pct(shipsChange("CHN").now)}（上一年同期是 ${plus(shipsChange("CHN").before)}），韩国 ${plus(shipsChange("KOR").now)}，中国台湾 ${plus(shipsChange("TWN").now)}[^2]。但这把尺子在能对账的 ${CAL.rows.length} 个进口方上不够准：两者变化的秩相关只有 ${f2(CAL.rho)}，中位偏差 ${Math.round(CAL.mae * 100)} 个百分点（见附录表 3）。中国少收的方向大概可信，幅度和货类都不知道，所以这个数不进任何结论。`,
    `<b>“价格涨得比数量跌得多，短缺比数字显示的严重。”</b>单价里混着运费、保险、品种和全年大宗商品的普涨（铜 +${pct(bench("copper"))}）。数量和价格要分开读，本文只把单价大涨、到货又大减的格子读作买不到。`,
    "<b>“四个月的窗口太短。”</b>海关数据到得慢。换成 3—7 月，或到各方报到的最新月份，海湾份额排不出缺口、副产品补回更低这两条基本不变；缺口看货不看国、有买不到也有不买了这两条会翻面，所以本文不拿它们下结论。依赖有没有换得更集中（H6）改按金额也会翻，那一条只按净重读。",
    `<b>“缺口是俄罗斯禁令、中国暂停出口造成的，不是海峡。”</b>有一部分是。磷酸铵肥缺口的 ${pct(gap("phosphates").other / gap("phosphates").total)} 在海湾以外；硫磺里俄罗斯少供 ${wanT(moved("sulphur", "643"))}；成品油里中、俄、印合计少了 ${wanT(moved("products", "156") + moved("products", "643") + moved("products", "699"))}。上一年的同样比较只量出平常的起伏，证明不了因果。`,

    { h: "哪些话不能说过头", id: "limits" },
    {
      list: [
        "<b>缺口不等于海峡造成的缺口。</b>关税、需求、中国的出口暂停、俄罗斯的禁令都在同一时间起作用。上一年的同样比较只量出“平常的起伏”，量不出因果。",
        "<b>样本代表不了全世界。</b>缺了中国、韩国、中国台湾，它们是海湾货的大买家。EIA 估计中国的战略库存（它把商业库存也算在内）在二、三季度略有下降。",
        "<b>海关数据会修订。</b>部分重量是估计值；欧盟等方的个别合计行没有重量，用分项补齐；墨西哥自美国进口的成品油补不齐，没有进表。",
        "<b>单价不是市场价。</b>到货金额除以净重，混着品位、合同和运费。埃及全部、加拿大大部分重量是由金额推出的（见方法）。稀有气体没有统一重量，按金额算，价格变动会混进缺口。",
        "<b>船舶信号会失明。</b>PortWatch 的装船量是下限，8—11 月的延布尤其如此。",
        "<b>4—7 月的到货多是 3—6 月装的船。</b>更晚的情况要等海关数据补上。",
        "<b>转口会改名。</b>到货按原产国记，经第三国中转、再出口的海湾货，可能记在别国名下。",
        "<b>合计数由原油主导。</b>按重量加总时，原油占样本的大半，任何总量结论都主要是原油的结论。",
      ],
    },

    { h: "读一个咽喉要道，先问三个问题", id: "meaning" },
    "这一节是作者判断。下一次再看到“全球某某的百分之几经过某地”，我会先问三件事：这个数说的是流量，还是依赖？这种货有没有别的出口、别的产地，手里有没有库存？我看到的下降，是货没了，还是看不见了？",
    threeTable(true),
    "按这三问，霍尔木兹最脆的环节不是量最大的原油。原油有管道、有储备、有别的产地；价格高了，货总能挪过来，代价是钱和库存。脆的是附带生产的东西：硫磺、氦，以及靠它们的下游，湿法镍、磷肥、芯片用气。这些货量小、价值占比低，几乎没有战略储备，短缺会从一个意想不到的行业冒出来（判断）。",
    "如果要为下一次中断准备一张仪表盘，我会放五个读数（判断）：海峡内港口的装船量，最早；主要进口方的到货单价，晚一两个月，能分清买不到和不买了；副产品的进口量，按格子中位数它们补得比主产品少；大国的战略库存；以及出口国自己的禁令和暂停。前两个告诉你缺口有多大，后三个告诉你缺口会往哪里传。",
    `还有一件事值得单记。中国不在进口样本里，却在别人的账上两头出现：样本从中国多进了聚乙烯（+${wanT(moved("polyethylene", "156"))}）、合成氨（+${wanT(moved("ammonia", "156"))}）和甲醇（+${wanT(moved("methanol", "156"))}），少进了成品油（−${wanT(moved("products", "156"))}）、磷酸铵肥（−${wanT(moved("phosphates", "156"))}）和硫酸（−${wanT(moved("acid", "156"))}）。同一个国家，既在替别人补缺，也在给别人造缺口。做政策的人除了问“我有多少货经过海峡”，还该记一张“我的出口限制会传给谁”的表。`,

    { h: "问题、数据与指标", id: "method" },
    "进口量按 HS 6 位编码取 UN Comtrade 月度数据[^9]。海湾来货指原产沙特、阿联酋、卡塔尔、科威特、伊拉克、伊朗、巴林的进口；阿曼港口在海峡外，不计入。报告方为欧盟 27 国（按对外进口）、印度、日本、美国、巴西、印尼、土耳其、埃及、澳大利亚、马来西亚、菲律宾、英国、加拿大、智利、墨西哥、新西兰。",
    { eq: "\\begin{gathered}S=1-\\frac{M_1}{M_0}\\\\[6pt] R=\\frac{(M_1-G_1)-(M_0-G_0)}{G_0-G_1}\\\\[6pt] P=\\frac{v_1/M_1}{v_0/M_0}-1\\end{gathered}", n: "1" },
    "$M$ 是总进口净重，$G$ 是其中来自海湾的部分，$v$ 是进口金额，下标 0、1 是 2025 年与 2026 年 4—7 月。$S$ 是缺口，$R$ 是替代率（非海湾来货的增量除以海湾来货的减量），$P$ 是单价变化。进表条件：基期海湾份额不低于 10%，基期总进口不少于 1 万吨（稀有气体不少于 100 万美元）。",
    "为什么拿 2026 年 4—7 月和 2025 年同月比，而不是和开战前几个月比：进口有季节性，同一季节相比，才不会把季节当成缺口。为什么用净重不用金额：这一年价格涨得快，按金额算会把涨价当成多买；稀有气体没有可比的重量，只能按金额，它的缺口因此要打折看。为什么取 4—7 月：开战后头一个月到的货多是战前装的，8 月以后各方报到的月份不齐。",
    "“平常的起伏”用同样的 $S$ 算 2025 年对 2024 年，取第 95 百分位。替代之后来源是否更集中，用点名供应方的赫芬达尔指数。敏感性检验改四样：窗口（4—7 月、3—7 月、4 月到各方最新月）、计量（重量或金额）、海湾份额门槛（5%、10%、20%）、百分位（90、95、99），共 54 种组合。",
    `有一个缺陷要单独说。海关没有报重量时，Comtrade 会用金额和一个固定单价推出重量。埃及的重量全部是这样推的，加拿大九成以上。如果某一类货两个窗口里月度单价纹丝不动，它的“重量缺口”其实是金额缺口，单价变化恒为零。进表的 ${cells.length} 格里有 ${FZ.dropped.length} 格如此（埃及和加拿大的若干格，马来西亚一格）。把它们从两年里都剔掉重算：进表 ${FZ.cells} 格，超出平常的仍是 ${FZ.big} 格，${unchanged ? "五条判定都不变" : "有判定改变"}，副产品替代率中位数从 ${pct(V.h3.byproduct ?? 0)} 变成 ${pct(FZ.h3.byproduct)}，秩相关 ${sh(FZ.h5.rho)}。埃及和加拿大在各图里的单格数字，请当作按金额读（本条是看到结果之后发现的，研究规则里记了一笔）。`,

    `样本缺中国、韩国，能不能用船舶信号补？我先在两种数都有的进口方上对账：下表把 4—7 月海关记下的液体和气体货（原油、成品油、液化天然气、液化石油气、甲醇、乙二醇、合成氨）净重变化，和 PortWatch 油轮到港量的变化并排。欧盟内部也走海运，无法和它的对外进口对账，不列；缺重量行的进口方也不列。两者变化的秩相关 ${f2(CAL.rho)}，中位偏差 ${Math.round(CAL.mae * 100)} 个百分点，不足以外推。`,
    calTable(true),

    { h: "规则与假设", id: "hyps" },
    "研究规则（问题、数据、指标、假设和否定条件）写在全量下载之前。写的时候已经看过各国报了哪些月份，试查过一格（印尼 2026 年 2 月硫磺进口 21.4 万吨），也读过几条没有核对原文的搜索摘要。之后有六处修订，每一处都记下当时看过什么：扩大报告方与货类、H5 的份额口径、H4 的阈值、H6 和样本覆盖、H3 与 H2 的分组，以及缺重量行的补齐办法。最后一处是在看到缺口之后改的，放宽后多出 3 个格子，五条判定都没有变。完整文本在站点仓库的 tools/supply/rule.md。",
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
  minutes: 34,
  blocks: [
    { h: "The question", id: "why" },
    `On 28 February 2026 the United States and Israel began striking Iran, and traffic through the Strait of Hormuz all but stopped[^1]. In 2025 ship receivers recorded an average of ${f0(avg2025)} transits a day; on 2 March, four[^2]. For ten months since, the strait has opened and shut and never returned to what it was.`,
    "All year the same kind of figure went round: a quarter of the world’s seaborne oil and nearly a fifth of its liquefied natural gas pass through here[^1]. These shares say how much used the route before the crisis, and they are often read as how much would go missing. Cargo is not water in a pipe. Buyers change sellers, sellers change outlets, reserves are released, and some simply stop buying.",
    "So this study asks: <b>who finally filled the gap in cargo that used to leave through Hormuz, and why was some of it replaced and some not?</b> For sixteen importers and fourteen commodities we compare customs records of April–July 2026 with the same months of 2025, beside port loadings and strait transits. The answer to the question at the end of the opening is below.",
    { slot: "guess" },
    `The most important finding first: <b>the Gulf share does not rank the shortfalls.</b> The share is by country of origin, the part of the sample’s base-period imports that came from the Gulf, so it includes cargo that left by routes round the strait; the rank correlation under the main measure is ${sh(V.h5.rho ?? 0)}, across only 13 goods, a small sample. In the sample, ${pct(com.lpg.share)} of liquefied petroleum gas came from the Gulf, and imports fell only ${pct(com.lpg.short)}; oil products had a Gulf share under three tenths and fell ${pct(com.products.short)}. What mattered was other things: another way out, spare output elsewhere, reserves and the means to bid for supply, and whether the good is a by-product of something else.`,

    { h: "The strait all but empty", id: "strait" },
    `By PortWatch’s estimate, ${f0(avg2025)} ships a day passed in 2025, over half of them tankers. From March 2026 the average is ${f1(after)}[^2].`,
    "The course of events, after the Congressional Research Service[^1]: a two-week ceasefire on 7 April did not restore traffic; the United States blockaded Iranian ports from 13 April to mid-June; an escorted passage (“Project Freedom”) began on 3 May and was paused two days later; on 17 June the two governments signed a memorandum under which Iran was to arrange free passage for 60 days; fighting resumed on 7–8 July and the memorandum lapsed; the blockade was reimposed on 14 July[^20]. Meanwhile the Houthis declared a maritime embargo on Saudi Arabia on 20 July, and the Red Sea side grew unsafe too[^6].",
    `The memorandum brought a brief recovery: ${f1(m.hormuz["2026-06"])} a day in June, ${f1(m.hormuz["2026-07"])} in July, then three to five from August.`,
    { slot: "transits" },
    `Set beside the Red Sea crisis that began in late 2023, the difference is plain. After the Houthis began attacking shipping, daily transits of Bab el-Mandeb fell from ${f0(BAB23)} (January–October 2023) to ${f0(BAB24)} in 2024, while the Cape of Good Hope rose from ${f0(CAPE23)} to ${f0(CAPE24)}: together ${f0(BAB23 + CAPE23)} and then ${f0(BAB24 + CAPE24)}, nearly unchanged. Ships took the long way round; the cargo still arrived. Hormuz has no Cape: from March 2026 it averaged ${f1(after)} a day, ${pct(1 - after / avg2025)} fewer than in 2025, and no other waterway gained ships to match. By sea there is no second route; only a few pipelines go around. The point returns throughout: the size of a gap depends first on whether there is another door (judgment).`,
    `No other waterway fell off a cliff. Malacca went from about ${f0(mean(Object.entries(m.malacca).filter(([k]) => k.startsWith("2025")).map(([, v]) => v)))} a day in 2025 to ${f0(m.malacca["2026-11"])} in November 2026, and Suez in November ran above its 2025 mean. The fall at Hormuz is not a general slowdown in shipping.`,
    "Counts differ widely between trackers. One report using Kpler data puts the 1 March to 27 December average at 24.3 vessels a day, 81% below February[^8]; PortWatch has just over five for the same period. They count different ships and fill gaps differently, and point the same way. Before reading any transit count, ask what it counts and what it misses.",

    { h: "Why escorts and insurance did not hold the strait open", id: "escort" },
    "This is not the strait’s first war. In the “tanker war” at the end of the Iran–Iraq war, Iran laid mines across the Gulf, Hormuz included, and both sides attacked tankers, third countries’ among them. From July 1987 the United States escorted Kuwaiti tankers re-flagged as American, and one struck a mine on the first convoy; in April 1988 it hit Iranian oil platforms. Escorts worked then: Iran did not want a direct fight with the United States, and warships alongside deterred it. The Congressional Research Service doubts the lesson carries over, since this time the United States is a party to the war[^1]. The escort begun on 3 May, “Project Freedom”, was paused after two days.",
    "Insurance was tried too. On 3 March President Trump ordered the US International Development Finance Corporation (DFC) to offer political-risk insurance to ships in the Gulf, and with private insurers the reinsurance facility grew to &#36;40 billion. News accounts cited by CRS had it writing no business by the time that report appeared in August: the underwriter said the promised escorts had not appeared, and the shipping industry’s first answer was that what kept ships away was the attacks and the crews’ safety, not premiums. One analysis held that the war-risk market never closed, it only got expensive[^1].",
    "For this study it means that whether the strait is open turns mainly on security, which money and policies can do little about. How much of a gap gets filled then depends all the more on whether there is a door elsewhere (judgment).",

    { h: "Ships you cannot see", id: "dark" },
    "Position signals have a flaw: a ship can switch its transponder off, and in the Gulf in 2026 many did. EIA writes that AIS data at Hormuz have been “especially unreliable” since the end of February, and it traces cargoes through loading and discharge ports and other information instead[^3].",
    `The two readings are far apart. In the third quarter PortWatch saw ${pct(ais("3Q26"))} as many tankers as a year before; EIA estimates ${pct(eiaOil("3Q26"))} as much oil went through (9.1 against 21.4 million barrels a day). In the second quarter it was ${pct(ais("2Q26"))} against ${pct(eiaOil("2Q26"))}.`,
    { slot: "readings" },
    `Dividing one reading by the other gives a rough size for the unseen. If the load per ship did not change much, about ${pct(1 - ais("2Q26") / eiaOil("2Q26"))} of the oil through the strait in the second quarter, and ${pct(1 - ais("3Q26") / eiaOil("3Q26"))} in the third, went in ships no receiver saw (estimate). The dark ships in the opening are added on the same reasoning (there for all ship types).`,
    `The Red Sea side is the same. Reuters reported on 12 August that no crude loaded at Yanbu since 23 July had sailed with its transponder on throughout[^6]. In the PortWatch loadings used here Yanbu falls from ${f1(outlet("yanbu", "2026-06") / 100)} million tonnes in June to ${f1(outlet("yanbu", "2026-08") / 100)} in August. That is blindness, not a stoppage: EIA’s estimate has Yanbu loading heavily on average from March to November[^4].`,
    { side: "For anyone doing analysis, this was the year’s easiest trap: reading an observed fall as a real one. Where a figure rests on ship signals alone, we treat it as a lower bound.", title: "Margin note · Observation and fact" },

    { h: "Only oil had another door", id: "doors" },
    `Sort the Gulf producers’ ports into inside and outside the strait. In April–July, ports inside loaded ${f0(lost("export"))} million tonnes less than a year before; ports outside (Yanbu, Fujairah, Ceyhan, Oman’s and others) loaded only ${f0(gained("export"))} million more, winning back ${pct(H1.export.back ?? 0)}[^2]. For tanker cargo it was ${pct(H1.export_tanker.back ?? 0)}; dry bulk (fertiliser, sulphur, aluminium) won back nothing, containers almost nothing. Blindness pulls these shares down; their order of size holds.`,
    `Fujairah is where the sources part. PortWatch shows loadings across the whole port falling from ${f1(FUJ["base.export"] / 1e6)} to ${f1(FUJ["cur.export"] / 1e6)} million tonnes in April–July. EIA measures something narrower: crude exported from Fujairah that came through the Abu Dhabi pipeline, up from 1.0 million barrels a day in 2025 to an average of 1.7 million over March–November[^4]. One is tonnage for the whole port and the other pipeline crude only, over a different window, so they cannot be netted; but they move in opposite directions, most likely because ships with transponders off went unseen (judgment). Even if the whole port’s loadings had risen by EIA’s ratio, the share won back would be ${pct(H1fuj)}, still well short of half, so H1 stands (scenario).`,
    { slot: "outlets" },
    "Oil was the exception because Saudi Arabia and the Emirates had long since built lines around the strait. Before the war (June 2025) EIA put their spare capacity at about 2.6 million barrels a day[^5]. More actually went: from March to November 2026 crude shipments through Yanbu, Fujairah (the pipeline-fed part) and Ceyhan averaged about 5.5 million barrels a day against 2.4 million in 2025, Yanbu alone rising from 1.3 to 3.6 million[^4].",
    `Split by producer, the back door belongs almost entirely to Saudi Arabia. In April–July its ports inside the strait loaded ${f1(SAUin[1])} million tonnes against ${f1(SAUin[0])} a year before, while Yanbu and other Red Sea ports rose from ${f1(SAUout[0])} to ${f1(SAUout[1])}, winning back ${pct(saudiBack)} of the loss inside. The Emirates lost ${f0(AREin[0] - AREin[1])} million inside, and PortWatch shows Fujairah falling too (likely undercounted, as above). Iraq lost ${f0(IRQ[0] - IRQ[1])} million and gained ${f1(CEY[1] - CEY[0])} million through Ceyhan in Türkiye. Kuwait and Qatar had almost no other outlet: they loaded ${pct(KWT[1] / KWT[0])} and ${pct(QAT[1] / QAT[0])} of the year before. Iran, under an American blockade, fell from ${f0(IRN[0])} to ${f0(IRN[1])} million. One disruption hit producers several times harder or lighter, mostly according to whether a pipeline had been built decades ago (judgment).`,
    "Even on EIA’s count, the 5.5 million barrels a day going round is far short of the 20 million that used to pass the strait, and the pipeline route was not safe: the Houthis attacked Saudi tankers, and a drone attack around 11 September shut the East–West line, which restarted at a low rate only on the 22nd[^7][^18]. You can try the dispatching yourself.",
    { slot: "dispatch" },
    "Gas had no pipeline around. QatarEnergy stopped liquefaction in early March and declared force majeure[^1]. Nor is there a strategic gas reserve to release, and most liquefaction plants outside the Gulf already run near capacity[^1]. Dry bulk had no real second outlet either.",

    { h: "Loadings stopped first, arrivals later", id: "timing" },
    "Customs record arrivals, not loadings. A cargo takes two or three weeks from the Gulf to Asia and longer to Europe, so what landed in March was mostly loaded in February. To set port figures against customs figures we need to know the lag. The figure puts Gulf loadings beside the sample’s arrivals from the Gulf; slide the arrivals back and see which shift fits best.",
    { slot: "timing" },
    `One month fits best: the correlation rises from ${f2(FIT0.r)} to ${f2(FIT1.r)} and the mean gap since the war shrinks from ${Math.round(FIT0.gap * 100)} to ${Math.round(FIT1.gap * 100)} points. The April–July arrivals used here were loaded roughly from March to June, the worst months of the closure.`,
    `From March to July Gulf loadings ran at ${pct(loadLow[0])}–${pct(loadLow[1])} of their 2025 monthly mean; arrivals a month later, April to August, were still ${pct(gotLow[0])}–${pct(gotLow[1])}. Arrivals are counted by country of origin, so cargo leaving by Yanbu or Fujairah still counts as Gulf cargo, and PortWatch misses loadings with transponders off, which pulls its line down (judgment). The sample’s total arrivals never fell below ${pct(everyLow[0])} of the 2025 mean: Gulf goods had been ${pct(totals.gulf0 / totals.w0)} of its imports, fell ${pct(totals.gulf / totals.gulf0)} in April–July, and others made up ${pct(totals.other / totals.gulf)} of that, leaving the total only ${pct(totals.total / totals.w0)} lower.`,

    { h: `Total imports fell only ${pct(totals.total / totals.w0)}`, id: "imports" },
    `Customs records tell a different story. The sample’s crude imports went from ${f0(world("crude")[0])} to ${f0(world("crude")[1])} million tonnes, down only ${pct(1 - world("crude")[1] / world("crude")[0])}. From the Gulf it took ${f0(-chg("crude", "gulf"))} million tonnes less; Venezuela, the United States, Brazil and Russia added ${f0(chg("crude", "862"))}, ${f0(chg("crude", "842"))}, ${f0(chg("crude", "76"))} and ${f0(chg("crude", "643"))} million. LNG was about flat (${f1(world("lng")[0])} against ${f1(world("lng")[1])} million tonnes): Qatar ${f1(-chg("lng", "634"))} million less, the United States ${f1(chg("lng", "842"))} million more, with a little from Norway, Oman and Canada. Urea held at ${f1(world("urea")[0])} million tonnes, its sources moving from the Gulf and Russia to Turkmenistan, Nigeria and Egypt.`,
    { slot: "matrix" },
    `The large buyers switched in different ways. Over nine tenths of Japan’s crude had come from the Gulf, and it still took ${pct(cell("JPN", "crude").short)} less in April–July; from the United States it went from ${f1(flowOf("JPN|crude", 842)[1] / 1e9)} to ${f1(flowOf("JPN|crude", 842)[2] / 1e9)} million tonnes. India took ${pct(cell("IND", "crude").short)} less, ${f1((flowOf("IND|crude", 368)[1] - flowOf("IND|crude", 368)[2]) / 1e9)} million tonnes less from Iraq, partly made up from Venezuela and Russia. The EU’s oil products fell ${pct(cell("EUR", "products").short)}, the loss coming from Kuwait, Saudi Arabia and also India (whose own crude imports fell, which may be connected).`,
    `Part of what customs did not record came out of storage. EIA puts Japan’s strategic oil stocks at ${stocks.Japan[1]} million barrels at the end of the first quarter and ${stocks.Japan[2]} at the end of the second, ${stocks.Japan[1] - stocks.Japan[2]} million fewer; in April–July Japan imported about ${f1(jpnCrudeLost)} million tonnes less crude, roughly ${f0(jpnCrudeLost * 7.33)} million barrels at about 7.3 barrels a tonne[^3]. The periods do not match exactly, so only the order of size is meant. India imported about ${f1(indCrudeLost)} million tonnes less, and its strategic stock did not move.`,
    `Across the world, EIA puts oil supply at ${eiaQ(EIA.world_oil_supply_mbd, "3Q25")} million barrels a day in the third quarter of 2025, ${eiaQ(EIA.world_oil_supply_mbd, "1Q26")} in the first quarter of 2026 and ${eiaQ(EIA.world_oil_supply_mbd, "3Q26")} by the third[^3]. Reserves carried part of the gap: from the end of the first quarter to the end of the third, US strategic stocks fell by ${stockFall("United States", "1Q26", "3Q26")} million barrels, Japan’s by ${stockFall("Japan", "1Q26", "3Q26")} and China’s, which EIA counts together with commercial stocks, by ${stockFall("China", "1Q26", "3Q26")}. Reserves can carry quarters, not years (judgment).`,
    `(Scenario.) If the crude gap went on at its April–July rate and only strategic stocks filled it, Japan’s stocks at the end of September (${stocks.Japan[3]} million barrels) would last about ${f0(JPNdays)} days and India’s (${stocks.India[3]} million) about ${f0(INDdays)}[^3]. Both assumptions are rough: commercial stocks are left out, and so is the chance that buyers find more sellers and the gap narrows. Still, the two differ nearly tenfold: the same kind of gap can be borne for very different lengths of time.`,
    { note: "China, South Korea and Taiwan are not in the sample: their 2026 months are not yet in Comtrade, and they are among the largest buyers of Gulf crude. What the sample’s buyers found elsewhere may be what others went without. A small shortfall in the sample does not mean a small one in the world.", title: "What this section cannot say" },

    { h: "Where the gaps came from", id: "from" },
    "What importers received less of splits in two: how much less came from the Gulf, and how much more or less from everywhere else. Split this way, the several things mixed in the word “gap” come apart. The figure sets the two halves side by side for each good. It counts every importer with records, not only the cells in the table, so a good’s percentages can differ a little from the earlier figures.",
    { slot: "from" },
    `Three goods were made up almost in full. LNG from the Gulf fell by ${f1(-gap("lng").gulf)} million tonnes and came from elsewhere by ${f1(gap("lng").other)} million more; urea ${f1(-gap("urea").gulf)} less and ${f1(gap("urea").other)} more, from Turkmenistan, Nigeria, Egypt and Vietnam; ethylene glycol ${f0(-gap("glycol").gulf * 1000)} thousand less and ${f0(gap("glycol").other * 1000)} thousand more, nearly all American. My reading is that each had large suppliers ready outside the Gulf; the task was only to move the cargo.`,
    `Read LNG’s full recovery with care. EIA estimates that only ${pct(eiaQ(EIA.hormuz_lng_bcfd, "2Q26") / eiaQ(EIA.hormuz_lng_bcfd, "2Q25"))} as much LNG passed the strait in the second quarter as a year before[^3]. The sample barely moved because the Gulf was only ${pct(lngGulf)} of its LNG; about 24% of Qatar’s goes to China[^1], which is not in the sample. Some of what the sample found may have been taken from others (judgment).`,
    `Crude, LPG, polyethylene, sulphur, ammonia and methanol were made up only in part. Crude from the Gulf fell by ${f0(-gap("crude").gulf)} million tonnes and rose elsewhere by ${f0(gap("crude").other)} million, ${pct(back("crude"))} made up; LPG ${pct(back("lpg"))}, polyethylene ${pct(back("polyethylene"))}, sulphur ${pct(back("sulphur"))}, ammonia ${pct(back("ammonia"))}, methanol only ${pct(back("methanol"))}. The extra polyethylene was mostly Chinese (+${f0(moved("polyethylene", "156") * 1000)} thousand tonnes); sulphur leaned on Canada (+${f0(moved("sulphur", "124") * 1000)}).`,
    `For others, suppliers outside the Gulf shrank too. Ammonium phosphate imports fell by ${f0(-gap("phosphates").total * 1000)} thousand tonnes, only ${f0(-gap("phosphates").gulf * 1000)} thousand of it from the Gulf; Morocco sent ${f0(-moved("phosphates", "504") * 1000)} thousand less, China ${f0(-moved("phosphates", "156") * 1000)}, Russia ${f0(-moved("phosphates", "643") * 1000)}. Oil products fell by ${f1(-gap("products").total)} million tonnes, ${f1(-gap("products").gulf)} million from the Gulf, while China, Russia and India together sent ${f1(-(moved("products", "156") + moved("products", "643") + moved("products", "699")))} million less; extra American, Malaysian and Venezuelan cargo did not fill it. Aluminium from the Gulf fell by ${f0(-gap("aluminium").gulf * 1000)} thousand tonnes and the rest barely moved: what Canada, Indonesia, Argentina and China added, Russia and Mozambique took away.`,
    `So how much of a gap the strait caused cannot be read off the total. Ammonium phosphates look ${pct(gap("phosphates").total / gap("phosphates").w0)} short, but ${pct(gap("phosphates").other / gap("phosphates").total)} of that lies outside the Gulf; watching the Gulf share alone would get the cause backwards. It is one reason the share does not rank the gaps.`,
    `Summed by supplier, two countries did most of the filling: the United States added ${f1(movers[0].net)} million tonnes and Venezuela ${f1(movers[1].net)} million, together more than the whole net gain from outside the Gulf (${f1(totals.other)} million); Brazil, Oman, Canada and Malaysia came next. India, Nigeria and China sent the sample less. The ability to fill a gap sits with a few exporters holding spare output or stocks (judgment).`,
    moversTable(false),
    "The figure below shows, good by good, what each supplier sent in the two years.",
    { slot: "stepped" },

    { h: "How large a gap is unusual", id: "ordinary" },
    `A single importer-commodity cell swings a lot by itself; one cargo landing early or late can move it by two or three tenths. To draw a line we run the same arithmetic on a year with the strait open (April–July 2025 against 2024): the 95th percentile of the shortfall is ${pct(V.cut)}.`,
    { slot: "sampler" },
    `By that line only ${big.length} of ${cells.length} cells are beyond the ordinary: India’s sulphur (down ${pct(cell("IND", "sulphur").short)}), Brazil’s sulphur (${pct(cell("BRA", "sulphur").short)}), Malaysia’s methanol (${pct(cell("MYS", "methanol").short)}), the Philippines’ urea (${pct(cell("PHL", "urea").short)}) and rare gases (${pct(cell("PHL", "raregas").short)}). The line is high, so “unusual” below is said conservatively.`,
    `An unusual gap need not have come from the Gulf. Outside it lay ${pct(outside("IND", "sulphur"))} of India’s sulphur gap (less from Oman and Russia), ${pct(outside("MYS", "methanol"))} of Malaysia’s methanol gap (mainly Oman), ${pct(outside("PHL", "urea"))} of the Philippines’ urea gap (Indonesia, Malaysia, China) and ${pct(outside("PHL", "raregas"))} of its rare-gas gap (mainly Japan); only Brazil’s sulphur gap was mostly the Gulf’s. Oman lies outside the strait, but this study did not look into why it sent less, so the strait can neither be blamed nor ruled out.`,
    `A high line does not mean an ordinary year. The median shortfall of the cells was ${pct(middle(short25))} in 2025 and ${pct(middle(short26))} in 2026; cells more than a fifth short went from ${beyond(short25, 0.2)} to ${beyond(short26, 0.2)} (of ${short25.length} and ${short26.length}), and cells more than a fifth up from ${beyond(short25, -0.2)} to ${beyond(short26, -0.2)}. The whole distribution moved towards shortfall, though most cells alone stayed inside the extremes of an ordinary year.`,

    { h: "The Gulf share does not rank the gaps", id: "share" },
    `If the share told the story, goods more dependent on the Gulf would fall further. It does not rank them. Across thirteen commodities, a small sample, the rank correlation is ${sh(V.h5.rho ?? 0)} under the main measure and runs from ${sh(Math.min(...rhos))} to ${sh(Math.max(...rhos))} across 54, always below 0.6.`,
    { slot: "share" },
    `Some cases. LPG had the highest Gulf share (${pct(com.lpg.share)}) and fell only ${pct(com.lpg.short)}: India made up much of its lost Emirati and Qatari cargo from the United States (${f1(flowOf("IND|lpg", 842)[1] / 1e9)} to ${f1(flowOf("IND|lpg", 842)[2] / 1e9)} million tonnes) and still took ${pct(cell("IND", "lpg").short)} less. Urea had a Gulf share of ${pct(com.urea.share)}, and the cells in the table took ${pct(com.urea.short)} more: India’s imports rose ${f1(cell("IND", "urea").w1 / cell("IND", "urea").w0)}-fold at a unit price up ${pct(cell("IND", "urea").price ?? 0)}. Oil products had one of the lowest Gulf shares (${pct(com.products.share)}) and still fell ${pct(com.products.short)}: supplies from Russia and China fell in the same months (by ${f1(-chg("products", "643"))} and ${f1(-chg("products", "156"))} million tonnes), not necessarily because of the strait.`,
    "The share says one thing: whom you depended on before. It does not say whether transport has another door, whether others can produce more, whether the buyer has stocks or money to bid, or what reaches it indirectly.",
    `Another hypothesis failed. We expected the shortfall to depend on the good more than the country; grouping by commodity or by importer alone, both adjusted R² are near zero (${f2(V.h2.commodity)} and ${f2(V.h2.reporter)}). No single factor decides much: the same good can fall sharply in one country and rise in another.`,

    { h: "Large gaps were mostly cargo that could not be had", id: "price" },
    `A gap can mean two things: cargo wanted and not found, or not wanted. In the first the unit price jumps; in the second it barely moves. Of the ${big.length} cells beyond the ordinary, ${V.h4.jumped} saw unit prices rise more than a fifth and ${V.h4.flat} held. India paid ${pct(cell("IND", "sulphur").price ?? 0)} more a tonne for sulphur, Brazil ${pct(cell("BRA", "sulphur").price ?? 0)}, Malaysia ${pct(cell("MYS", "methanol").price ?? 0)} more for methanol. The one that held is the Philippines’ rare gases: ${pct(cell("PHL", "raregas").short)} less at a unit price that moved ${pct(cell("PHL", "raregas").price ?? 0)}, which looks more like demand or a shifted order.`,
    { slot: "price" },
    "The two call for different responses: one needs supply, the other a reason. Customs data cannot separate too dear from downstream stoppage from running down stocks; here we only say which cell looks like which.",
    `Set the unit values beside international benchmarks[^15]. April–July 2026 averaged against a year before: Dubai crude up ${pct(bench("dubai"))}, European gas ${pct(bench("gas_europe"))}, urea ${pct(bench("urea"))}, aluminium ${pct(bench("aluminium"))}, DAP ${pct(bench("dap"))}. Copper, which does not pass Hormuz, rose ${pct(bench("copper"))} in the same months. Nearly all of copper’s rise came before the war: against February 2026, copper in April–July was only ${pct(sinceWar("copper"))} higher, while Dubai crude was up ${pct(sinceWar("dubai"))}, European gas ${pct(sinceWar("gas_europe"))}, urea ${pct(sinceWar("urea"))} and aluminium ${pct(sinceWar("aluminium"))}. A unit value set against the year before therefore mixes two things: rises already under way before the war, and rises after it.`,
    { slot: "bench" },
    `Most importers’ unit values rose more than the benchmarks: the main buyers’ crude by ${pct(unitUp("crude")[0])} to ${pct(unitUp("crude")[1])} against ${pct(bench("dubai"))} for Dubai; India’s urea by ${pct(cell("IND", "urea").price ?? 0)} against ${pct(bench("urea"))}. The excess holds freight, insurance, grade and the premium of buying in a hurry (judgment). The same tonne cost more to those who needed it at once.`,
    `Aluminium shows it best. Most importers paid ${pct(unitUp("aluminium")[0])} to ${pct(unitUp("aluminium")[1])} more a tonne than a year before and the London price rose ${pct(bench("aluminium"))}, against ${pct(bench("copper"))} for copper: year on year, the strait leaves no mark on aluminium. Against February, just before the war, aluminium was up ${pct(sinceWar("aluminium"))} and copper ${pct(sinceWar("copper"))}; the difference may come from the Gulf’s lost supply, but price alone cannot prove it (judgment).`,

    { h: "The bill: where the extra money went", id: "bill" },
    `Take price and quantity together. In April–July these importers paid &#36;${bn(bill.v1)} billion for the goods in the table (rare gases aside), against &#36;${bn(bill.v0)} billion a year before, &#36;${bn(bill.v1 - bill.v0)} billion more. Split, dearer cargo added &#36;${bn(bill.price)} billion and buying less saved &#36;${bn(bill.qty)} billion. At last year’s unit values the goods were ${pct(-bill.qty / bill.v0)} fewer; the bill was ${pct((bill.v1 - bill.v0) / bill.v0)} higher.`,
    { slot: "bill" },
    `Crude dominates: its bill rose &#36;${bn(paid(byCommodity, "crude").v1 - paid(byCommodity, "crude").v0)} billion, &#36;${bn(paid(byCommodity, "crude").price)} billion of it price. Oil products rose &#36;${bn(paid(byCommodity, "products").v1 - paid(byCommodity, "products").v0)} billion: price added &#36;${bn(paid(byCommodity, "products").price)} billion, buying less took off &#36;${bn(paid(byCommodity, "products").qty)} billion. Sulphur went from &#36;${f1(paid(byCommodity, "sulphur").v0 / 1e9)}bn to &#36;${f1(paid(byCommodity, "sulphur").v1 / 1e9)}bn, in the cells of the table the money more than doubled on ${pct(com.sulphur.short)} less sulphur.`,
    `By importer, the EU paid &#36;${bn(paid(byImporter, "EUR").v1 - paid(byImporter, "EUR").v0)} billion more and India &#36;${bn(paid(byImporter, "IND").v1 - paid(byImporter, "IND").v0)} billion. Japan’s bill barely rose (&#36;${bn(paid(byImporter, "JPN").v1 - paid(byImporter, "JPN").v0)} billion), but only because it bought less: price added &#36;${bn(paid(byImporter, "JPN").price)} billion and less cargo took off &#36;${bn(paid(byImporter, "JPN").qty)} billion. For a country with a large gap a steady bill can hide the cost, which sits in what did not arrive (judgment).`,
    "Two things are mixed in the price: the premium of the closed strait and rises under way before the war. The benchmarks above show that most of the rise in crude, gas and urea came after the war began; this bill does not split them further, so read it as how much the year’s import bill changed, not how much the strait made anyone pay.",

    { h: "Good by good: the same gap, filled differently", id: "goods" },
    "The figures so far add up sixteen importers. Apart, they filled their gaps very differently.",
    { h3: "Crude and products: new sellers at a premium" },
    `India took ${f1(-flow("IND|crude", 368))} million tonnes less crude from Iraq; Venezuela and Brazil together added ${f1(flow("IND|crude", 862) + flow("IND|crude", 76))}, while India also bought ${f1(-flow("IND|crude", 842))} million less from the United States, leaving the total ${pct(cell("IND", "crude").short)} lower. ${pct(cell("JPN", "crude").share)} of Japan’s crude had come from the Gulf; about 7 million tonnes less arrived from each of the Emirates and Saudi Arabia, and the United States made up only ${f1(flow("JPN|crude", 842))} million. The EU replaced lost Iraqi and Nigerian crude with ${f1(flow("EUR|crude", 842) + flow("EUR|crude", 76))} million more from the United States and Brazil, and ended ${pct(cell("EUR", "crude").short)} higher. By value (its weights are worked out from values), Egypt imported ${f1(cell("EGY", "crude").w1 / cell("EGY", "crude").w0)} times as much crude as a year before, most of the increase from Russia.`,
    `Oil products fell further. The EU’s were down ${pct(cell("EUR", "products").short)}, with ${f1(-flow("EUR|products", 414))} million tonnes less from Kuwait and ${f1(-flow("EUR|products", 699))} million less from India, and only a little made up by the United States and Nigeria. Japan’s were down ${pct(cell("JPN", "products").short)}; Algeria and the United States each made up about ${f1(flow("JPN|products", 842))} million of the lost Emirati and Qatari cargo. The United States took ${pct(cell("USA", "products").short)} less, mostly from outside the Gulf, the Netherlands above all.`,
    { h3: "Gas: America took over much of Qatar’s share" },
    `With Qatar shut in, India received ${f1(-flow("IND|lng", 634))} million tonnes less LNG from it, ${f1(flow("IND|lng", 842))} million more from the United States and ${f1(flow("IND|lng", 566))} million more from Nigeria: ${pct(cell("IND", "lng").short)} more in all, at ${pct(cell("IND", "lng").price ?? 0)} more a tonne. LPG leaned harder on the Gulf: ${pct(cell("IND", "lpg").share)} of India’s came from there; it received ${f1(-(flow("IND|lpg", 784) + flow("IND|lpg", 634)))} million tonnes less from the Emirates and Qatar, ${f1(flow("IND|lpg", 842))} million more from the United States, and still ${pct(cell("IND", "lpg").short)} less in total. Indonesia and the Philippines, on American cargo, took more.`,
    { h3: "Fertiliser inputs: those who could pay, got it" },
    `Urea held in total but moved unevenly. India imported ${f1(cell("IND", "urea").w1 / cell("IND", "urea").w0)} times as much as a year before, Egypt and Turkmenistan adding most, at ${pct(cell("IND", "urea").price ?? 0)} more a tonne. Australia received ${f0(-(flow("AUS|urea", 682) + flow("AUS|urea", 784)) * 1000)} thousand tonnes less from Saudi Arabia and the Emirates and ${f0((flow("AUS|urea", 566) + flow("AUS|urea", 458)) * 1000)} thousand more from Nigeria and Malaysia, ending ${pct(cell("AUS", "urea").short)} short at ${pct(cell("AUS", "urea").price ?? 0)} more a tonne. Brazil took ${pct(cell("BRA", "urea").short)} less, the Philippines ${pct(cell("PHL", "urea").short)}. My reading: those ready to pay spot prices mostly got cargo; the rest bought less.`,
    `Ammonia’s unit value rose most: India received ${pct(cell("IND", "ammonia").short)} less at ${pct(cell("IND", "ammonia").price ?? 0)} more a tonne, with China adding ${f0(flow("IND|ammonia", 156) * 1000)} thousand tonnes. The lost ammonium phosphates were mainly Moroccan: ${f0(-flow("IND|phosphates", 504) * 1000)} thousand tonnes less for India, ${f0(-flow("BRA|phosphates", 504) * 1000)} for Brazil. Sulphur has the next section to itself.`,
    { h3: "For fertiliser, the month matters" },
    `When the gap falls matters more than its size. The Philippines usually plants its main-season rice and maize from early April to mid-June[^16]; this May and June it received ${f0(PHL26)} thousand tonnes of urea against ${f0(PHL25)} thousand a year before, ${pct(1 - PHL26 / PHL25)} less. India was the opposite: its main Kharif crops go in from about late May with the monsoon[^17], and in June and July it received ${f1(IND26 / 1000)} million tonnes, ${f1(IND26 / IND25)} times the year before. The April–July totals smooth both away.`,
    "Import records cannot say what this means for harvests: farmers may have drawn stocks, used less or switched nitrogen (judgment). What is certain is that the same gap weighs differently before sowing and after it.",
    { h3: "Metal and chemicals: America and China filled in" },
    `Aluminium gaps were spread across many: the EU down ${pct(cell("EUR", "aluminium").short)} (less from Mozambique and Russia), Türkiye ${pct(cell("TUR", "aluminium").short)} (the Emirates and Russia), Japan ${pct(cell("JPN", "aluminium").short)} (the Emirates). Methanol was among the worst filled: India took ${pct(cell("IND", "methanol").short)} less, mainly ${f0(-flow("IND|methanol", 364) * 1000)} thousand tonnes less from Iran, with about ${f0(flow("IND|methanol", 862) * 1000)} thousand more from each of Venezuela and China, at ${pct(cell("IND", "methanol").price ?? 0)} more a tonne. Ethylene glycol was the opposite: American cargo covered nearly all the gap in India, Türkiye, the EU and Egypt. Polyethylene took in Chinese supply: about ${f0(["IND", "IDN", "MYS", "PHL"].reduce((v, r) => v + flow(`${r}|polyethylene`, 156), 0) * 1000)} thousand tonnes more from China to India, Indonesia, Malaysia and the Philippines. In rare gases (helium among them), by value, the EU was ${pct(cell("EUR", "raregas").short)} short, mostly &#36;${f0(-flow("EUR|raregas", 634) * 1e3)} million less from Qatar; Japan barely fell, American supply taking Qatar’s place.`,


    { h: "By-products were replaced less", id: "byproduct" },
    `Sulphur is mostly stripped out in refining oil and processing gas; helium comes from liquefying gas and from gas fields. Their output follows the main product, and no price makes much more of them alone. In 2025 the five Gulf producers (Saudi Arabia, the Emirates, Qatar, Kuwait, Iran) made about a quarter of the world’s sulphur, and Qatar about a third of its helium[^10].`,
    `The results bear this out: by the median cell, by-products were replaced less than main products (${pct(V.h3.byproduct ?? 0)} against ${pct(V.h3.main ?? 0)}), and this holds under ${count("h3")} of 54 measures. Sample totals tell a different story: sulphur won back ${pct(back("sulphur"))}, more than ammonia (${pct(back("ammonia"))}), methanol (${pct(back("methanol"))}) and aluminium (${pct(back("aluminium"))}), and the median rare-gas cell (${pct(medRepl("raregas"))}) did better than the median crude cell (${pct(medRepl("crude"))}). The finding compares the median cells of two groups; it does not say which good was replaced least. The sample’s sulphur fell ${pct(1 - world("sulphur")[1] / world("sulphur")[0])}. Canada added ${f0(chg("sulphur", "124") * 1000)} thousand tonnes; Qatar supplied ${f0(-chg("sulphur", "634") * 1000)} thousand fewer, Saudi Arabia ${f0(-chg("sulphur", "682") * 1000)}.`,
    `Helium is the other by-product of the kind. USGS puts world output in 2025 at about 190 million cubic metres, Qatar 63 million and the United States 81 million[^10]. In the United States it goes mainly into laboratory and specialty gases, controlled atmospheres for chips and fibre, lifting gas and MRI[^10]. Qatar’s helium comes with its LNG, and stops when liquefaction stops. It leaves in special insulated, pressurised containers on container ships[^1], and container cargo loaded at ports inside the strait fell from ${f1(H1.export_container.in0 / 1e6)} to ${f1(H1.export_container.in1 / 1e6)} million tonnes in April–July. The sample’s rare-gas imports fell ${pct(gap("raregas").total / gap("raregas").w0)} by value, and the ${f0(-gap("raregas").gulf)} million dollars lost from the Gulf were hardly made up elsewhere: Japan held on American supply, the EU did not.`,
    `One cause has nothing to do with the strait and must be set aside: Russia has banned sulphur exports since November 2025[^11], and the sample received ${f0(-chg("sulphur", "643") * 1000)} thousand tonnes less from it, about as much as from Saudi Arabia. Sulphur was also tight before the war: Indonesia’s unit price was &#36;${f0(idnPrice("202504"))} a tonne in April 2025 and already &#36;${f0(idnPrice("202601"))} in January 2026.`,
    `Sulphur carries downstream. Indonesia wins nickel from laterite by high-pressure acid leaching, which takes a great deal of sulphuric acid. One figure points the other way and comes first: Indonesia’s total sulphur imports in April–July were ${f0(idnSum(idn.all, "202604", "202607") / 1e6)} thousand tonnes, ${pct(idnSum(idn.all, "202604", "202607") / idnSum(idn.all, "202504", "202507") - 1)} more than the ${f0(idnSum(idn.all, "202504", "202507") / 1e6)} of a year before. April–June ran about ${pct(1 - idnSum(idn.all, "202604", "202606") / idnSum(idn.all, "202504", "202506"))} short and a large volume landed in July; what fell was the Gulf’s part, by ${pct(1 - idnSum(idn.gulf, "202604", "202607") / idnSum(idn.gulf, "202504", "202507"))}. From the Gulf, April, May and June brought only ${f0(idnGulf("202604"))}, ${f0(idnGulf("202605"))} and ${f0(idnGulf("202606"))} thousand tonnes; after the memorandum a batch landed in July (${f0(idnGulf("202607"))}). Tight supply and high prices did reach production: on 14 April Reuters, citing three unnamed sources, reported that several nickel processors had cut output of mixed hydroxide precipitate by at least 10% for want of sulphur[^19]. Exports of nickel intermediates (HS 750120) in April–July were ${f0(nkSum("2026"))} thousand tonnes, ${pct(1 - nkSum("2026") / nkSum("2025"))} below the ${f0(nkSum("2025"))} of a year before, recovering from August. Not all of that fall can be charged to sulphur: early in the year the 2026 nickel-ore mining quota was cut to 250–270 million wet tonnes from 379 million[^19], and these figures cannot separate a shortage of sulphur from a shortage of ore. China’s halt of sulphuric acid exports from May falls in the same months too[^12], and Indonesia had been its largest customer in April.`,
    { slot: "sulphur" },
    `Phosphates are another chain. The sample’s ammonium phosphate imports fell ${pct(1 - world("phosphates")[1] / world("phosphates")[0])}, mostly not from the Gulf but from Morocco (${f0(-phos("504"))} thousand tonnes) and China (${f0(-phos("156"))} thousand). China’s part is policy: it stopped approving ammonium phosphate exports from March to August[^13]. Morocco’s OCP is a large user of imported sulphur; Reuters reported in April, citing two unnamed company sources, that it expected output down about three tenths in the second quarter and was bringing later maintenance forward[^14]. How much of that was sulphur the public record does not settle, and we do not say.`,

    { h: "Measure it another way", id: "robust" },
    `A finding from one way of measuring may be made by the measure. The switches below change the window, use value instead of weight, and move the Gulf-share floor and the edge of “ordinary”. That the share does not rank the gaps (H5) holds in all ${judged("h5")} combinations, and by-products being harder to replace (H3) in ${count("h3")} of ${judged("h3")}. “The good, not the country” (H2, ${count("h2")}/${judged("h2")}) and “some could not buy, some did not” (H4, ${count("h4")}/${judged("h4")}) flip with the measure and should not be quoted.`,
    `Side by side: the main measure, weight over April–July, has ${V0("apr-jul", "kg").cells} cells, ${V0("apr-jul", "kg").big} beyond the ordinary. By value there are ${V0("apr-jul", "usd").cells} cells and only ${V0("apr-jul", "usd").big} beyond; “the good, not the country” then holds, and more concentrated sources become the majority (${V0("apr-jul", "usd").h6.up} of ${V0("apr-jul", "usd").h6.n}). Stretch the window to each reporter’s latest month and use value, and only ${V0("apr-last", "usd").big} cell is beyond the ordinary, while “some could not buy, some did not” fails. The rank correlation between Gulf share and shortfall runs from ${sh(Math.min(...rhos))} to ${sh(Math.max(...rhos))} across all measures, far below 0.6. What survives every change is mainly that the share does not rank the gaps; cell-level figures must be read with their measure.`,
    { slot: "definitions" },
    `One hypothesis we expected to hold did not: <b>replacement did not generally concentrate dependence elsewhere.</b> (That is by weight; by value the verdict reverses in ${byValue("h6")[0]} of ${byValue("h6")[1]} combinations.) Of the ${replaced} cells that replaced a quarter or more of their gap, only ${V.h6!.up} got their cargo from a more concentrated set of suppliers than before. Buyers mostly scattered their searches rather than all turning to one new seller.`,

    { h: "What a sceptic would say", id: "doubts" },
    `<b>“Of course a share is not a shortfall.”</b> Of course. How weak the link is, and where it breaks, takes an account: under the main measure the rank correlation across thirteen goods is ${sh(V.h5.rho ?? 0)}, the wrong sign. The reasons come apart good by good: some were replaced (LNG, urea, glycol), and some gaps lie elsewhere (ammonium phosphates, oil products, aluminium).`,
    `<b>“Without China and Korea the picture is incomplete.”</b> It is. I tried to estimate them from PortWatch’s tanker cargo landed: April–July, China was down ${pct(shipsChange("CHN").now)} on a year before (it had been ${plus(shipsChange("CHN").before)} the year before), South Korea ${plus(shipsChange("KOR").now)}, Taiwan ${plus(shipsChange("TWN").now)}[^2]. But across the ${CAL.rows.length} importers where both measures exist, the ruler is not good enough: rank correlation ${f2(CAL.rho)}, median miss ${Math.round(CAL.mae * 100)} points (Table 3). That China received less is probably right; how much less, and of what, is unknown, so the figure enters no conclusion.`,
    `<b>“Prices rose more than quantities fell, so the shortage was worse than it looks.”</b> Unit values mix freight, insurance, grade and a year of rising commodities (copper +${pct(bench("copper"))}). Quantity and price have to be read apart; only cells with both a jump in unit value and a large fall in arrivals are read here as cargo that could not be had.`,
    "<b>“Four months is a short window.”</b> Customs data come late. With March–July, or each reporter’s latest month, the share still does not rank the gaps and by-products are still harder to replace; “the good, not the country” and “some could not buy, some did not” flip, so no conclusion rests on them. The concentration verdict (H6) also reverses by value, and is to be read by weight only.",
    `<b>“Russia’s ban and China’s halts did this, not the strait.”</b> Partly. ${pct(gap("phosphates").other / gap("phosphates").total)} of the ammonium phosphate gap lies outside the Gulf; Russia sent ${f0(-moved("sulphur", "643") * 1000)} thousand tonnes less sulphur; in oil products China, Russia and India sent ${f1(-(moved("products", "156") + moved("products", "643") + moved("products", "699")))} million tonnes less. The year-before comparison measures ordinary swings; it cannot prove causes.`,

    { h: "What not to read into this", id: "limits" },
    {
      list: [
        "<b>A shortfall is not a shortfall caused by the strait.</b> Tariffs, demand, China’s halts and Russia’s ban acted at the same time. The year-before comparison measures ordinary swings, not causes.",
        "<b>The sample is not the world.</b> China, South Korea and Taiwan, large buyers of Gulf cargo, are missing. EIA, which counts China’s commercial stocks as strategic, has them falling a little in the second and third quarters.",
        "<b>Customs data are revised.</b> Some weights are estimates; a few EU and other totals lacked weight and were added up from partners; Mexico’s imports of US oil products could not be filled and are left out.",
        "<b>Unit values are not prices.</b> Value over net weight mixes grade, contract and freight. All of Egypt’s and most of Canada’s weights are worked out from values (see the method). Rare gases lack consistent weights and are measured by value, so price moves enter their shortfall.",
        "<b>Ship signals go blind.</b> PortWatch loadings are lower bounds, above all at Yanbu from August to November.",
        "<b>April–July arrivals mostly loaded in March–June.</b> Later months await customs data.",
        "<b>Transhipment renames cargo.</b> Arrivals are by country of origin; Gulf cargo relayed and re-exported through a third country may be booked to it.",
        "<b>Totals are mostly crude.</b> Summed by weight, crude is over half the sample, so any total is mainly a statement about crude.",
      ],
    },

    { h: "Three questions before reading a chokepoint", id: "meaning" },
    "This section is the author’s judgment. The next time a figure says some percentage of the world’s something passes through somewhere, I would ask three things first. Is it a flow or a dependence? Does this cargo have another outlet, other producers, stocks in hand? And is the fall I see cargo that has gone, or cargo I cannot see?",
    threeTable(false),
    "By these questions the weakest link at Hormuz was not crude, the largest flow. Crude had pipelines, reserves and other producers; at a high enough price it moved, paid for in money and stocks. The weak links were things made on the side: sulphur, helium, and what depends on them, wet-process nickel, phosphates, gases for chips. Small in volume and value, with little in the way of strategic stocks, their shortage surfaces in some industry nobody was watching (judgment).",
    "For a dashboard against the next closure I would watch five readings (judgment): loadings at ports inside the strait, which come first; importers’ unit values, a month or two later, which tell cargo that cannot be had from cargo not wanted; imports of by-products, replaced less than main products in the median cell; the large strategic stocks; and exporters’ own bans and halts. The first two say how big the gap is, the last three where it will travel.",
    `One more thing is worth noting. China is not among the sample’s importers, yet it appears on both sides of their books: they took more Chinese polyethylene (+${f0(moved("polyethylene", "156") * 1000)} thousand tonnes), ammonia (+${f0(moved("ammonia", "156") * 1000)}) and methanol (+${f0(moved("methanol", "156") * 1000)}), and less of its oil products (−${f0(-moved("products", "156") * 1000)}), ammonium phosphates (−${f0(-moved("phosphates", "156") * 1000)}) and sulphuric acid (−${f0(-moved("acid", "156") * 1000)}). The same country filled others’ gaps and opened new ones. Beside asking how much of my supply passes a strait, a policymaker should keep a list of whom my export limits reach.`,

    { h: "Question, data and measures", id: "method" },
    "Imports by six-digit HS code from UN Comtrade monthly data[^9]. Gulf cargo means imports originating in Saudi Arabia, the Emirates, Qatar, Kuwait, Iraq, Iran and Bahrain; Oman’s ports lie outside the strait and are not counted. Reporters: the EU of 27 (extra-EU imports), India, Japan, the United States, Brazil, Indonesia, Türkiye, Egypt, Australia, Malaysia, the Philippines, the United Kingdom, Canada, Chile, Mexico and New Zealand.",
    { eq: "\\begin{gathered}S=1-\\frac{M_1}{M_0}\\\\[6pt] R=\\frac{(M_1-G_1)-(M_0-G_0)}{G_0-G_1}\\\\[6pt] P=\\frac{v_1/M_1}{v_0/M_0}-1\\end{gathered}", n: "1" },
    "$M$ is total import net weight, $G$ its Gulf part, $v$ import value; subscripts 0 and 1 are April–July 2025 and 2026. $S$ is the shortfall, $R$ the replacement ratio (rise in non-Gulf arrivals over fall in Gulf arrivals), $P$ the change in unit value. A cell enters if its base Gulf share is 10% or more and its base imports 10,000 tonnes or more ($1 million for rare gases).",
    "Why compare April–July 2026 with the same months of 2025 rather than the months before the war: imports are seasonal, and comparing like with like keeps a season from passing as a gap. Why weight rather than value: prices moved fast this year, and value would count dearer cargo as more of it; rare gases lack comparable weights and are measured by value, so their shortfall should be discounted. Why April–July: cargo landing in the first month of the war mostly loaded before it, and after August reporters’ months run out unevenly.",
    "The ordinary range is the 95th percentile of the same $S$ for 2025 against 2024. Whether replacement concentrated dependence is judged by the Herfindahl index over named suppliers. Sensitivity varies the window (April–July, March–July, April to each reporter’s latest), measure (weight or value), Gulf-share floor (5, 10, 20%) and percentile (90, 95, 99): 54 combinations.",
    `One flaw needs saying. Where customs reports no weight, Comtrade works one out from the value at a fixed unit price. All of Egypt’s weights are made this way, and over nine tenths of Canada’s. Where a good’s monthly unit value does not move at all across both windows, its “shortfall by weight” is really one by value, and its price change is always nought. Of the ${cells.length} cells ${FZ.dropped.length} are like this (several of Egypt’s and Canada’s, one of Malaysia’s). Taking them out of both years: ${FZ.cells} cells, still ${FZ.big} beyond the ordinary, ${unchanged ? "no verdict changes" : "some verdicts change"}, median replacement of by-products ${pct(V.h3.byproduct ?? 0)} becomes ${pct(FZ.h3.byproduct)}, rank correlation ${sh(FZ.h5.rho)}. Read Egypt’s and Canada’s single cells in the figures as values. (Found after the results were seen; noted in the rules.)`,

    `The sample lacks China and Korea; can ship signals fill them in? First a check on the importers that have both: the table sets the change in customs net weight of liquids and gases (crude, products, LNG, LPG, methanol, glycol, ammonia) beside the change in PortWatch’s tanker cargo landed, April–July. The EU, which ships within itself, cannot be set against its outside imports and is left out, as are importers with rows lacking weight. The two changes have a rank correlation of ${f2(CAL.rho)} and miss by ${Math.round(CAL.mae * 100)} points at the median: not enough to extrapolate from.`,
    calTable(false),

    { h: "Rules and hypotheses", id: "hyps" },
    "The rules (question, data, measures, hypotheses and failing conditions) were written before the full download. By then I had seen which months each country had filed, queried one cell as a trial (Indonesia’s sulphur imports in February 2026, 214 thousand tonnes) and read a few search summaries not checked against their sources. Six amendments followed, each recording what had been seen: more reporters and commodities, the share used by H5, the H4 thresholds, H6 and sample coverage, the groups for H2 and H3, and how rows lacking weight are filled. The last came after the shortfalls were seen; loosening it added three cells and changed no verdict. The full text is tools/supply/rule.md in the site’s repository.",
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
      { num: sh(V.h5.rho ?? 0), lbl: "海湾份额与缺口的秩相关", sub: `13 类货，样本小；54 种量法里 ${sh(Math.min(...rhos))} 到 ${sh(Math.max(...rhos))}` },
      { num: `${big.length} / ${cells.length}`, lbl: "超出平常起伏的“进口方×货类”", sub: "其中两个是硫磺" },
    ],
    patterns: [
      "<b>海峡几乎空了，可是能看见的船远少于实际。</b>第三季度定位信号上的油轮只有上年同期的百分之几，EIA 估计石油还过了四成多。",
      "<b>只有石油有别的门。</b>管道和红海、阿曼湾的港口补回一部分石油；化肥、硫磺、铝几乎没有另一个出口。",
      `<b>进口总量掉得比装船浅得多。</b>海湾货原来只占样本进口的 ${pct(totals.gulf0 / totals.w0)}，少了 ${pct(totals.gulf / totals.gulf0)}，别处又补回其中的 ${pct(totals.other / totals.gulf)}；中国、韩国还不在样本里。`,
      "<b>海湾份额排不出缺口次序；按格子中位数，副产品补得比主产品少。</b>硫磺涨价突出，印尼部分镍厂减产。",
    ],
    setupPlacement: "back",
    setup: [],
    findings: [
      { id: "strait", h: "海峡几乎空了", kicker: "通行" },
      { id: "escort", h: "护航和保险都没能撑开海峡", kicker: "先例" },
      { id: "dark", h: "能看见的船少了九成多，石油没有少九成多", kicker: "观测" },
      { id: "doors", h: "只有石油有别的门，而且开得比战前估计的大", kicker: "出口" },
      { id: "timing", h: "装船先停，到货晚一个月才停", kicker: "时间" },
      { id: "imports", h: `进口总量只少了 ${pct(totals.total / totals.w0)}，远没有装船跌得深`, kicker: "到货" },
      { id: "from", h: "缺口从哪里来：有的货，别处也在缩", kicker: "来源" },
      { id: "ordinary", h: "多大的缺口才算超出平常", kicker: "尺度" },
      { id: "share", h: "海湾份额排不出缺口的次序", kicker: "份额" },
      { id: "price", h: "缺口大的，多半是买不到", kicker: "价格" },
      { id: "bill", h: "多付的钱，主要是单价", kicker: "账单" },
      { id: "goods", h: "同样是缺，补法不同", kicker: "逐类" },
      { id: "byproduct", h: "副产品补得更少，硫磺传到下游", kicker: "传导" },
      { id: "robust", h: "换一种量法，两条站得住，三条会翻", kicker: "稳健性" },
    ],
    after: ["doubts", "limits", "meaning"],
    afterMeta: { doubts: { kicker: "质疑" }, limits: { kicker: "局限" }, meaning: { kicker: "判断" } },
    appendix: ["method", "hyps", "sources"],
    authors: ["选题：Dongxu Lee。资料查找、研究规则、计算脚本、开场与初稿借助了 AI 助手，文中的判断由作者负责。"],
  },
  en: {
    intro: "why",
    stats: [
      { num: pct(H1.export.back ?? 0), lbl: "of lost Gulf loadings left by another door", sub: "April–July, by weight (IMF PortWatch)" },
      { num: `${pct(eiaOil("3Q26"))} / ${pct(ais("3Q26"))}`, lbl: "oil through the strait and tankers seen, Q3", sub: "of a year before: EIA estimate and ship signals" },
      { num: sh(V.h5.rho ?? 0), lbl: "rank correlation of Gulf share and shortfall", sub: `13 commodities, a small sample; ${sh(Math.min(...rhos))} to ${sh(Math.max(...rhos))} across 54 measures` },
      { num: `${big.length} / ${cells.length}`, lbl: "cells short beyond the ordinary", sub: "two of them sulphur" },
    ],
    patterns: [
      "<b>The strait emptied, but far more went through than could be seen.</b> In the third quarter signals showed a few per cent of last year’s tankers; EIA estimates over two fifths of the oil.",
      "<b>Only oil had another door.</b> Pipelines and ports on the Red Sea and Gulf of Oman won back part of the oil; fertiliser, sulphur and aluminium had almost none.",
      `<b>Total imports fell much less than loadings.</b> The Gulf had supplied only ${pct(totals.gulf0 / totals.w0)} of the sample’s imports; it lost ${pct(totals.gulf / totals.gulf0)} of that, and others made up ${pct(totals.other / totals.gulf)} of the loss. China and Korea are not in the sample.`,
      "<b>The Gulf share does not rank the gaps, and in the median cell by-products were replaced less than main products.</b> Sulphur jumped in price, and some Indonesian nickel plants cut output.",
    ],
    setupPlacement: "back",
    setup: [],
    findings: [
      { id: "strait", h: "The strait all but empty", kicker: "Transits" },
      { id: "escort", h: "Neither escorts nor insurance held it open", kicker: "Precedent" },
      { id: "dark", h: "Visible ships fell over ninety per cent; oil did not", kicker: "Observation" },
      { id: "doors", h: "Only oil had another door, and it opened wider than expected", kicker: "Outlets" },
      { id: "timing", h: "Arrivals stopped a month after loadings", kicker: "Timing" },
      { id: "imports", h: `Total imports fell only ${pct(totals.total / totals.w0)}, far less than loadings`, kicker: "Arrivals" },
      { id: "from", h: "Where the gaps came from: some shrank elsewhere too", kicker: "Sources" },
      { id: "ordinary", h: "How large a gap is unusual", kicker: "Scale" },
      { id: "share", h: "The Gulf share does not rank the gaps", kicker: "Shares" },
      { id: "price", h: "Large gaps were mostly cargo that could not be had", kicker: "Prices" },
      { id: "bill", h: "The extra money was mostly price", kicker: "Bill" },
      { id: "goods", h: "The same gap, filled differently", kicker: "Goods" },
      { id: "byproduct", h: "By-products were replaced less, and sulphur reached downstream", kicker: "Transmission" },
      { id: "robust", h: "Measure it another way: two findings stand, three flip", kicker: "Robustness" },
    ],
    after: ["doubts", "limits", "meaning"],
    afterMeta: { doubts: { kicker: "Objections" }, limits: { kicker: "Limits" }, meaning: { kicker: "Judgment" } },
    appendix: ["method", "hyps", "sources"],
    authors: ["Topic: Dongxu Lee. An AI assistant helped with finding sources, the research rules, the scripts, the opening and the first draft; the judgments are the author’s own."],
  },
};
