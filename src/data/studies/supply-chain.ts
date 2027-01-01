/**
 * "After the strait shut": which of the goods that used to leave through the Strait of Hormuz were replaced, and
 * which were not. Every number is read from supply-chain-data.json, written by tools/supply/analyse.py from IMF
 * PortWatch and UN Comtrade records, or from EIA's tables (tools/supply/eia.json); the rules were written before the
 * full download of the trade figures (tools/supply/rule.md).
 */
import type { DotGroup, Study, Tone } from "../research";
import D from "./supply-chain-data.json";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });
const cells = D.cells as { r: string; c: string; short: number; share: number }[];
const cut = D.verdicts.cut;
const big = cells.filter((c) => c.short > cut).length;
const more = cells.filter((c) => c.short < -0.1).length;
const flat = cells.filter((c) => c.short >= -0.1 && c.short <= 0.1).length;
const less = cells.length - big - more - flat;
const pct = (x: number) => Math.round(Math.abs(x) * 100);
const back = pct(D.h1.export.back ?? 0);
const rho = (D.verdicts.h5.rho ?? 0).toFixed(2).replace("-", "−");

export const supplyChain: Study = {
  slug: "supply-chain",
  field: "social",
  topic: "politics",
  date: "2027-01-01",
  cover: { scene: "gv-rules", tone: "gray" },
  coverLabel: {
    zh: "一只黑白网点的阀门手轮，轮心伸出一道红线，穿过白色细环伸向黑色色块。",
    en: "A halftone valve handwheel, a red stroke running from its hub through a white loop into a black field.",
  },
  pages: ["overview", "download"],
  title: {
    zh: "海峡关上以后：哪些货补得回来",
    en: "After the strait shut: which cargoes were replaced",
  },
  dek: {
    zh: `霍尔木兹中断十个月。经它运出的石油、天然气、化肥、硫磺和铝，缺口最后由谁补上？海湾港口少装的货只有 ${back}% 换了出口，16 个进口方少收的却远没有那么多。`,
    en: `Hormuz has been disrupted for ten months. Who filled the gap in the oil, gas, fertiliser, sulphur and aluminium that used to leave through it? Only ${back}% of what Gulf ports stopped loading left another way, yet sixteen importers went short of far less.`,
  },
  period: { zh: "2025—2026 年", en: "2025–2026" },
  hero: [
    { text: { zh: `海湾少装的货，只有 ${back}% 经别的出口走了。`, en: `Only ${back}% of what Gulf ports stopped loading left by another door.` }, from: { zh: "发现 03 · 出口", en: "Finding 03 · Outlets" } },
    { text: { zh: "能看见的过峡油轮不到一成，石油还过了四成多。", en: "Visible tankers fell below a tenth; over two fifths of the oil still went through." }, from: { zh: "发现 02 · 观测", en: "Finding 02 · Observation" } },
    { text: { zh: `海湾份额排不出缺口次序：秩相关 ${rho}，样本小。`, en: `The Gulf share does not rank the shortfalls: rank correlation ${rho}, on a small sample.` }, from: { zh: "发现 06 · 份额", en: "Finding 06 · Shares" } },
    { text: { zh: "硫磺涨价，印尼部分镍厂减产。", en: "Sulphur jumped in price, and some Indonesian nickel plants cut output." }, from: { zh: "发现 08 · 传导", en: "Finding 08 · Transmission" } },
    { text: { zh: `${cells.length} 个“进口方×货类”里，${big} 个缺口超出平常。`, en: `Of ${cells.length} importer-commodity cells, ${big} fell beyond the ordinary.` }, from: { zh: "发现 05 · 尺度", en: "Finding 05 · Scale" } },
  ],
  intro: {
    before: { zh: "这项研究对照了", en: "This study set " },
    count: String(cells.length),
    after: { zh: "组“进口方×货类”的海关记录，查霍尔木兹中断以后少收了什么、从哪里补。", en: " importer-commodity cells of customs records side by side, to see what went missing after Hormuz was disrupted and who filled it." },
    tail: { zh: "下面从那道题的答案说起。", en: "It starts with the answer to the question." },
  },
  dots: {
    caption: { zh: `每个点是一个“进口方×货类”，按 4—7 月到货比上年同期的变化归堆（超出平常指缺口大于 ${pct(cut)}%）。`, en: `Each dot is one importer-commodity cell, grouped by how arrivals in April–July changed from a year before (beyond the ordinary: a shortfall over ${pct(cut)}%).` },
    unit: "个",
    key: [
      { tone: "clay", label: { zh: "超出平常的缺口", en: "Beyond the ordinary" } },
      { tone: "kraft", label: { zh: "少收一成以上", en: "Down over a tenth" } },
      { tone: "gray", label: { zh: "一成以内", en: "Within a tenth" } },
      { tone: "sky", label: { zh: "多收一成以上", en: "Up over a tenth" } },
    ],
    groups: [C("超出平常", "Beyond ordinary", big, "clay"), C("少收", "Less", less, "kraft"), C("大致持平", "About flat", flat, "gray"), C("多收", "More", more, "sky")],
  },
  findings: [
    { id: "doors", more: "doors", title: { zh: "只有石油有别的门", en: "Only oil had another door" }, deck: [], body: [{ zh: `4—7 月海湾里的港口比上年少装 ${Math.round((D.h1.export.in0 - D.h1.export.in1) / 1e6)} 百万吨，海峡外只多装 ${Math.round((D.h1.export.out1 - D.h1.export.out0) / 1e6)} 百万吨。`, en: `In April–July Gulf ports inside the strait loaded ${Math.round((D.h1.export.in0 - D.h1.export.in1) / 1e6)} million tonnes less; ports outside only ${Math.round((D.h1.export.out1 - D.h1.export.out0) / 1e6)} million more.` }] },
    { id: "share", more: "share", title: { zh: "海湾份额排不出缺口次序", en: "The Gulf share does not rank the gaps" }, deck: [], body: [{ zh: `13 类货里，海湾份额与缺口的秩相关是 ${rho}。`, en: `Across 13 commodities the rank correlation of Gulf share and shortfall is ${rho}.` }] },
    { id: "byproduct", more: "byproduct", title: { zh: "副产品补回的比例更低", en: "By-products were replaced less" }, deck: [], body: [{ zh: `按格子中位数，副产品补回比例低于主产品（${pct(D.verdicts.h3.byproduct ?? 0)}% 对 ${pct(D.verdicts.h3.main ?? 0)}%）。`, en: `In the median cell by-products were replaced less than main products (${pct(D.verdicts.h3.byproduct ?? 0)}% against ${pct(D.verdicts.h3.main ?? 0)}%).` }] },
    { id: "robust", more: "robust", title: { zh: "两条结论经得起换量法，三条会翻", en: "Two findings survive other measures; three flip" }, deck: [], body: [{ zh: "54 种量法逐一重判。", en: "Each hypothesis judged again under 54 measures." }] },
  ],
  method: {
    lead: { zh: "规则写在全量下载之前；当时已看过各国报了哪些月份、试查过一格、几条未核原文的搜索摘要。", en: "The rules were written before the full download; by then I had seen which months each country had filed, queried one cell as a trial and read a few unchecked search summaries." },
    steps: [
      { title: { zh: "三层账", en: "Three ledgers" }, body: [{ zh: "装船量和过船数用 IMF PortWatch 的船舶信号估计，只当下限；到货量用 UN Comtrade 的月度海关记录；暗船只用 EIA 的估计。", en: "Loadings and transits come from IMF PortWatch’s ship-signal estimates, read as lower bounds; arrivals from UN Comtrade’s monthly customs records; dark ships only from EIA’s estimates." }] },
      { title: { zh: "两个年份对照", en: "Two years compared" }, body: [{ zh: "同样的算法先用在海峡开着的一年，划出平常的起伏。", en: "The same arithmetic on the year with the strait open draws the ordinary range." }] },
      { title: { zh: "换量法复核", en: "Other measures" }, body: [{ zh: "窗口、计量、门槛和百分位各换几种，54 种组合全部列出。", en: "Window, measure, floor and percentile are each varied; all 54 combinations are listed." }] },
    ],
  },
  avail: { line: { zh: "每个格子、每种量法和每天的过船数都可以下载。", en: "Every cell, every variant and the daily transits can be downloaded." } },
  caveat: {
    zh: "缺口不等于海峡造成的缺口：关税、需求、中国的出口暂停和俄罗斯的硫磺禁令同时在起作用。样本里没有中国、韩国和中国台湾，看不到全世界。PortWatch 的船舶信号会漏掉关闭应答器的船。单价是到货金额除以净重，不是市场价。",
    en: "A shortfall is not one caused by the strait: tariffs, demand, China’s export halts and Russia’s sulphur ban acted at the same time. China, South Korea and Taiwan are not in the sample, so it is not the world. PortWatch misses ships that switch off. Unit values are value over weight, not market prices.",
  },
  closing: {
    statement: { zh: "看一个咽喉要道，先分清数的是流量、依赖，还是看得见的那部分。", en: "Before reading a chokepoint, ask whether the figure counts a flow, a dependence, or only what can be seen." },
    links: [{ label: { zh: "下载数据", en: "Download the data" }, href: "/research/supply-chain/download" }],
  },
};
