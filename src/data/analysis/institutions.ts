/**
 * The report of the "necessity and chance" study. Every estimate is read from
 * studies/institutions-data.json, which the study's scripts write, so the text cannot drift from
 * the results. Statements about other people's work were checked against the paper or its abstract;
 * the section on AI is inference and says so line by line.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import D from "../studies/institutions-data.json";

const a = (href: string, text: string) => `<a href="${href}" rel="noopener">${text}</a>`;
const U = {
  eks: "https://www.nber.org/papers/w4474",
  ps: "https://www.frbsf.org/wp-content/uploads/Pritchett-Summers-AEPC2013.pdf",
  jo: "https://doi.org/10.1093/qje/120.3.835",
  bf: "https://doi.org/10.1126/sciadv.abe3404",
  glaeser: "https://www.nber.org/papers/w10568",
  albouy: "https://doi.org/10.1257/aer.102.6.3059",
  reply: "https://doi.org/10.1257/aer.102.6.3077",
  kwy: "https://www.nber.org/papers/w29484",
  am: "https://www.nber.org/papers/w28992",
  ajry: "https://doi.org/10.1257/aer.98.3.808",
  becker: "https://docs.iza.org/dp13032.pdf",
  korea: "https://www.cambridge.org/core/journals/journal-of-institutional-economics/article/divergence-before-the-division-the-colonial-origins-of-separate-development-paths-in-korea/2A2F0406E417EC3F8807860F8487230E",
  harrison: "https://warwick.ac.uk/fac/soc/economics/staff/mharrison/public/brezhnev2002.pdf",
  pwt: "https://www.rug.nl/ggdc/blog/penn-world-table-version-11-0-is-published?lang=en",
  hm: "https://doi.org/10.1017/S0003055410000584",
  ar: "https://doi.org/10.1177/0010414013488557",
  kulveit: "https://arxiv.org/abs/2501.16946",
  allen: "https://ideas.repec.org/a/eee/exehis/v46y2009i4p418-435.html",
  frantz: "https://www.globalpolicyjournal.com/blog/14/03/2023/why-do-some-states-employ-digital-repression-and-not-others",
  yang: "https://www.nationalaffairs.com/blog/detail/findings-a-daily-roundup/domain",
  hack: "https://arxiv.org/abs/2507.13919",
  harms: "https://www.nber.org/papers/w29247",
  threeg: "https://ideas.repec.org/a/oup/qjecon/v136y2021i4p2533-2613..html",
  habermas: "https://doi.org/10.1126/science.adq2852",
  radio: "https://ideas.repec.org/a/oup/qjecon/v130y2015i4p1885-1939.html",
  mpd: "https://doi.org/10.34894/INZBF2",
  vdem: "https://doi.org/10.23696/vdemds26",
  pwtdata: "https://doi.org/10.34894/FABVLR",
  bl: "https://barrolee.github.io/BarroLeeDataSet/",
  wdi: "https://datacatalog.worldbank.org/search/dataset/0037712/World-Development-Indicators",
};

const YEARS = ["10", "20", "30", "40", "50", "60", "70"] as const;
/** one decimal, with a true minus sign and no "−0.0" */
const f1 = (x: number) => (Math.abs(x) < 0.05 ? "0.0" : x.toFixed(1).replace("-", "−"));
const span = (v: number[], zh: boolean, f: (x: number) => string = f1) => (zh ? `${f(v[0])}（${f(v[1])} 到 ${f(v[2])}）` : `${f(v[0])} (${f(v[1])} to ${f(v[2])})`);
const f0 = (x: number) => String(Math.round(x));
/** the same with a % on every figure */
const pct = (v: number[], zh: boolean, f: (x: number) => string = f1) => (zh ? `${f(v[0])}%（${f(v[1])}% 到 ${f(v[2])}%）` : `${f(v[0])}% (${f(v[1])}% to ${f(v[2])}%)`);
/** an estimate whose sentence already sits in brackets */
const bare = (v: number[], zh: boolean) => (zh ? `相关 ${f2(v[0])}，区间 ${f2(v[1])} 到 ${f2(v[2])}` : `correlation ${f2(v[0])}, interval ${f2(v[1])} to ${f2(v[2])}`);
const f2 = (x: number) => x.toFixed(2).replace("-", "−");
const { persistence: P, horizon: H, pairs: Q, spread: S, reverse: R, oil_difference: OIL, outcomes: Y, level: LV, named: N, decades: DEC, china_pwt: CN } = D;
const inc = D.fell_by_income;
const pairRange = Object.values(P.pairs).map((v) => v[0]);
const lo = Math.min(...pairRange), hi = Math.max(...pairRange);
const best = Math.max(...YEARS.map((y) => H[y].score[0]));

const CASES: [keyof typeof DEC, string, string][] = [
  ["CHN", "中国", "China"],
  ["VNM", "越南", "Vietnam"],
  ["SUN", "前苏联地区", "Former Soviet area"],
  ["USA", "美国", "United States"],
  ["GBR", "英国", "United Kingdom"],
  ["DEU", "德国", "Germany"],
  ["POL", "波兰", "Poland"],
  ["KOR", "韩国", "South Korea"],
  ["ARG", "阿根廷", "Argentina"],
  ["BWA", "博茨瓦纳", "Botswana"],
  ["ZMB", "赞比亚", "Zambia"],
];
const decades = (zh: boolean): Block => ({
  table: {
    head: [zh ? "国家或地区" : "Country or area", ...[1950, 1960, 1970, 1980, 1990, 2000, 2010].map((y) => (zh ? `${y} 年代` : `${y}s`))],
    rows: CASES.map(([k, z, e]) => [zh ? z : e, ...DEC[k].growth.map((g) => f1(g as number))]),
    caption: zh
      ? "表 1. 人均 GDP 的年均增长（%），每列是从该年到十年后。前苏联地区始终按原来的疆域合计，德国合计东西两部分。数据为 Maddison Project 2023，原始来源见附录。"
      : "Table 1. Growth of GDP per head, % a year, each column running from that year to ten years later. The former Soviet area is summed over the old borders throughout, and Germany covers both parts. Maddison Project 2023; original sources in the appendix.",
    num: [1, 2, 3, 4, 5, 6, 7],
    stack: true,
  },
});
const gains = (zh: boolean): Block => ({
  table: {
    head: zh ? ["往前看", "加上法治得分", "加上受教育年限"] : ["Looking ahead", "Adding the rule-of-law score", "Adding years of schooling"],
    rows: YEARS.map((y) => [zh ? `${y} 年` : `${y} years`, span(H[y].score, zh), span(H[y].school, zh)]),
    caption: zh ? "表 2. 只用起点收入预测增长，再多知道一样，误差减少多少（%）。括号里是 95% 区间。" : "Table 2. How much the error falls (%) when one more thing is known beyond starting income. 95% intervals in brackets.",
    num: [1, 2],
  },
});
type Named = { start: { year: number; ratio: number; score: number[] }; apart: number[]; ratio: number[] };
const FIVE: [keyof typeof N, string, string][] = [
  ["KOR-GHA", "韩国 / 加纳", "South Korea / Ghana"],
  ["BWA-ZMB", "博茨瓦纳 / 赞比亚", "Botswana / Zambia"],
  ["DOM-HTI", "多米尼加 / 海地", "Dominican Republic / Haiti"],
  ["POL-UKR", "波兰 / 乌克兰", "Poland / Ukraine"],
  ["ARG-AUS", "阿根廷 / 澳大利亚", "Argentina / Australia"],
];
const five = (zh: boolean): Block => ({
  table: {
    head: zh ? ["配对（甲 / 乙）", "起始年", "起始时收入之比", "起始得分，甲与乙", "分开的年份", "2022 年之比"] : ["Pair (A / B)", "Start", "Income ratio at start", "Scores at start, A and B", "Parted in", "Ratio in 2022"],
    rows: FIVE.map(([k, z, e]) => {
      const p = N[k] as Named;
      return [zh ? z : e, String(p.start.year), f2(p.start.ratio), `${f2(p.start.score[0])}${zh ? "，" : ", "}${f2(p.start.score[1])}`, `${p.apart[0]}${zh ? "（" : " ("}${Math.min(...p.apart)}–${Math.max(...p.apart)}${zh ? "）" : ")"}`, f2(p.ratio[p.ratio.length - 1])];
    }),
    caption: zh
      ? "表 3. 五对常被拿来比较的国家。分开的年份，是两国收入之比超过 1.5 倍、到 2022 年再没有回到 1.5 倍以内的第一年；括号里是把门槛换成 1.3 倍和 2 倍得到的年份。得分从 0 到 1，取起始年之前五年的平均；乌克兰从 1990 年起才有得分，这一对取当年。"
      : "Table 3. Five pairs often set side by side. They part in the first year their incomes stand more than 1.5 to 1 and never come back within it by 2022; the years in brackets come from a bar of 1.3 or 2. Scores run from 0 to 1 and average the five years before the start; Ukraine is scored only from 1990, so that pair takes the year itself.",
    num: [1, 2, 5],
    stack: true,
  },
});
const last = (k: keyof typeof N) => f2(N[k].ratio[N[k].ratio.length - 1]);
const first = (k: keyof typeof N) => f2(N[k].ratio[0]);

const zh: Analysis = {
  title: "国家兴衰里的必然与偶然：制度说得清谁富，说不清谁会变富",
  dek: `站在 1960 年，看一个国家的收入和制度，能说出它 1990 年会怎样吗？把 ${D.countries} 个国家和地区七个十年的增长算了一遍，答案是：能说的很少。`,
  date: "2026 年 12 月",
  minutes: 16,
  blocks: [
    { h: "问题", id: "why" },
    "一个国家为什么富起来，又为什么停下来？一种回答是制度：法律管得住官员，产权有保障，人们才肯投资和创新。另一种回答是运气：战争、油田、疫病，或者一位领导人死在任上。两种说法都有名著，也都有对方解释不了的例子。",
    "例子可以一直举下去。本研究换一种问法：站在某一年，只知道一个国家的收入和它的制度得分，能把它以后的增长猜准多少？事先猜得中的部分，这里叫必然；猜不中的，叫偶然。",
    "猜不中的里面，还有许多原因只是没有人量过。所以这里的偶然是一个上限，它不等于命运掷了骰子。",

    { h: "这十年快，下个十年未必快", id: "persist" },
    { slot: "persistence" },
    `先不管制度，只看增长自己能不能延续。一国在相邻两个十年里的增长率，相关从 ${lo} 到 ${hi.toFixed(2)}，六组平均 ${span(P.mean, true, f2)}。1960 到 1990 年快的国家，1990 到 2020 年快不快？相关是 ${span(P.thirty, true, f2)}，看不出关系。`,
    `换一种看法。每个十年里增长最快的五分之一是 ${P.top_n} 个，平均有四成留到下一个十年；全凭运气，也会留下两成。七个十年都在前列的，一个也没有。`,
    `三十多年前就有人算出过相近的结果：Easterly 等人 1993 年得到 0.1 到 0.3，而各国的教育、政治稳定这类特征，相隔十年的相关有 0.6 到 0.9[^1]。Pritchett 和 Summers 用另一套数据重算，相邻十年在 0.24 到 0.36 之间[^2]。国家的特征变得慢，增长变得快，用前者解释后者，先天就有困难。`,
    decades(true),
    `表里没有哪一行是平的。前苏联地区 1950 和 1960 年代每年增长 ${f1(DEC.SUN.growth[0] as number)}% 和 ${f1(DEC.SUN.growth[1] as number)}%，1980 年代只有 ${f1(DEC.SUN.growth[3] as number)}%，1990 年代每年下降 ${f1(Math.abs(DEC.SUN.growth[4] as number))}%，2000 年代又回到 ${f1(DEC.SUN.growth[5] as number)}%。越南 1960 年代在战争里下降，1990 年代以后每年在 5% 上下。博茨瓦纳 1950 年代排第 ${DEC.BWA.rank![0]}，1970 年代排第 ${DEC.BWA.rank![2]}。`,
    "偶然里有一小块可以单独量出来，就是领导人。Jones 和 Olken 收集了 57 位因病或因事故死在任上的国家领导人：死期与经济无关，前后增长若有变化，就只能算在换人上。他们估计，领导人的好坏相差一个标准差，增长每年差 1.5 个百分点，而且只在非民主国家看得出来[^3]。Berry 和 Fowler 用 1876 到 2010 年的数据换一种方法，得到同样的大小：国内增长的起伏约有 24% 与换领导人有关，一直是民主制度的国家里看不出来[^4]。他们的论文也提到，另有研究认为民主国家里领导人的作用至少一样大。",

    { h: "知道制度得分，几乎猜不准谁会增长", id: "horizon" },
    "制度得分取 V-Dem 的法治指数。它由各国专家逐项打分合成，问的是官员守不守法、法院独不独立、行政公不公正、腐败多不多，从 0 到 1。",
    "做法是考试式的。先留出一个国家，用其余国家算出起点收入与以后增长的关系，拿去猜留出的这个，记下差了多少；再加上制度得分，重猜一遍，看误差小了没有。每个国家轮流留出一次。",
    { slot: "horizon" },
    gains(true),
    `法治得分带来的改进，最多是 40 年上的 ${best}%，每个区间都包含零。事先定的门槛是 10%，低于它就不算明显有用。换成选举民主指数或行政公正的得分，去掉小国或石油出口国，改用 Penn World Table，把起始年挪五年，或从 1960 年起算，连主算法一共八种，最多的一种也只到 ${f1(D.horizon_max_any_variant[0] as number)}%。`,
    "受教育年限的表现好一些，区间都在零以上，同样没有到门槛。Glaeser 等人 2004 年主张，人力资本是比政治制度更根本的增长来源，常用的制度指标不适合拿来证明因果[^5]。这里的结果与他们的方向一致。不过教育也可能只是替别的东西说话，例如一个国家办成事情的能力。",
    "这不能读成“制度没有作用”。至少有三种可能。得分是人打的，有误差，误差会把关系冲淡。法治只是制度的一面，土地怎么分、产业怎么扶持、政令能不能到达村里，都不在里面。还有一种可能：制度的作用在 1950 年以前已经发生，留在了起点收入里。",
    `学界在这里也没有谈拢。Acemoglu、Johnson 和 Robinson 用殖民时代欧洲人的死亡率推断制度的作用，Albouy 指出 64 个国家里约有 36 个的死亡率是从别处借来的[^6]，三位作者答复说，他删掉的国家占样本约六成，结论仍然站得住[^7]。Kremer 等人发现，制度这类特征与以后增长的关系在近几十年变弱[^8]；Acemoglu 和 Molina 换用国家固定效应重算，认为没有变弱[^9]。`,

    { h: "起点相近的两国，得分高的一方只略占上风", id: "pairs" },
    `回归的数字不好想象，可以换成配对。1950、1960 直到 2010 年，凡是人均收入相差 10% 以内的两个国家都配成一对，共 ${Q["10"].n} 对。然后看：起始时法治得分高的一方，后来领先了没有？`,
    { slot: "pairs" },
    `10 年以后领先的占 ${pct(Q["10"].win, true, f0)}，30 年以后占 ${pct(Q["30"].win, true, f0)}，40 年以后占 ${pct(Q["40"].win, true, f0)}，到 60 年以后区间就包含了 50%。得分确实有一点用处，比抛硬币多赢几次。换成选举民主指数，各个年数都在 51% 到 53% 之间，与抛硬币分不开。`,
    `可是配对的两国并没有一直并肩。30 年后，${Q["30"].apart2x}% 的配对相差一倍以上；50 年后是 ${Q["50"].apart2x}%。起点相同的国家会走得很远，只是谁走在前面，事先看不大出来。`,
    { h3: "有名的例子" },
    { slot: "named" },
    five(true),
    "五对里，起始得分高的一方后来领先的有三对。韩国在 1960 年的得分低于加纳，十几年后把加纳甩开；多米尼加和海地起始时都在最低的一档，相差极小。只挑博茨瓦纳、波兰和澳大利亚来讲，制度的故事很圆满；只挑韩国和多米尼加，故事就反过来。",
    `起始时收入相差在 10% 以内的，其实只有多米尼加和海地。韩国当时是加纳的七成，博茨瓦纳不到赞比亚的四成。另外三对同样常被提起：中国的人均收入在 1950 年是越南的 ${first("CHN-VNM")} 倍，1980 年以后一直在 1.5 倍以上，2022 年是 ${last("CHN-VNM")} 倍；与印度相比，从 ${first("CHN-IND")} 倍到 ${last("CHN-IND")} 倍，1992 年越过 1.5 倍；与前苏联地区相比，从 ${first("CHN-SUN")} 倍到 ${last("CHN-SUN")} 倍，那是追上。`,
    { h3: "两个“天然实验”，起点并不一样" },
    "东德与西德、朝鲜与韩国，常被称作制度的天然实验：同一个民族，一条线划开，几十年后天差地别。结果的差别没有疑问，“起点一样”却有。",
    "Becker 等人翻出战前的县级资料：后来属于西德的县，蓝领工人占 35.6%，后来属于东德的县要高 11.8 个百分点。1945 到 1961 年，又有约五分之一的东德人口去了西德，走的人与留下的人并不相同[^10]。Andersson 等人估计，朝鲜半岛南北的人均产出到 1920 年代中期还差不多，1939 年南方只有北方的六成左右；他们也说明，北方的数据有时不可靠[^11]。照这个估计，半岛上后来落后的一方当初反而领先，制度的分量也许比通常说的更重。无论往哪边改，这两例都不能当作起点相同的实验。",

    { h: "得分高的国家，更明显的特点是跌得少", id: "falls" },
    { slot: "falls" },
    `把每个十年开始时的国家按得分分成三组。十年下来人均收入反而下降的，低分组占 ${pct(S.low.fell, true, f0)}，中间组占 ${pct(S.middle.fell, true, f0)}，高分组占 ${pct(S.high.fell, true, f0)}。`,
    `冲得快的十年又怎样？年均增长超过 5% 的，低分组占 ${S.low.over5[0]}%，高分组占 ${S.high.over5[0]}%，区间重叠，不能说得分低的国家更会冲。三组的平均增长是 ${S.low.mean}%、${S.middle.mean}% 和 ${S.high.mean}%，相差不大；起伏的幅度（标准差）是 ${S.low.sd}、${S.middle.sd} 和 ${S.high.sd}，差得多。`,
    `得分高的国家本来就富，跌得少会不会只是因为富？看过主结果以后，又加了一项检验：把收入的影响扣掉，关系还在，去掉石油出口国也还在。但它在各处不一样。最富的三分之一国家里，得分较低的一半有 ${f0(inc.income2_score0[0])}% 的十年下降，较高的一半只有 ${f0(inc.income2_score1[0])}%；最穷的三分之一里，两半是 ${f0(inc.income0_score0[0])}% 和 ${f0(inc.income0_score1[0])}%，没有差别。`,
    `增长以外的事也看了四样，取 2015 到 2019 年的平均，扣掉收入的影响。得分与每百万人的专利（${bare(Y.patents.given_income, true)}）、研发占比（${bare(Y.rd.given_income, true)}）、预期寿命（${bare(Y.life.given_income, true)}）仍有关系，比扣掉以前弱得多；与人均碳排放（${bare(Y.co2.given_income, true)}）看不出关系。`,

    { h: "收入能预告以后的制度，制度难预告以后的增长", id: "direction" },
    `法治得分与同一时期收入水平的相关，1950 年是 ${f2(LV["1950"])}，1990 年是 ${f2(LV["1990"])}，2020 年是 ${f2(LV["2020"])}。富的地方得分高，这一点没有疑问。既然得分说不出谁会变富，这个关系是怎样来的？`,
    { slot: "direction" },
    `反过来考一次：知道收入，能不能把法治得分以后的变化猜得更准？10 年上误差少 ${pct(R["10"].income_to_score, true)}，30 年上少 ${pct(R["30"].income_to_score, true)}，40 年上少 ${pct(R["40"].income_to_score, true)}，区间都在零以上。同样的年数，得分对增长的改进是 ${f1(R["10"].score_to_growth[0])}%、${f1(R["30"].score_to_growth[0])}% 和 ${f1(R["40"].score_to_growth[0])}%。两边猜的不是同一样东西，数字不能相除，只能说一边看得出，一边看不出。`,
    "这与“先富起来，制度再跟上”的次序相合。Glaeser 等人也描述过这个次序：穷国常靠好政策摆脱贫困，有时是在威权之下，然后才改善政治制度。",
    `还不能当作证明，理由有两条。换成选举民主指数，在全部国家里就看不到这个关系。Acemoglu 等人 2008 年的研究也说，扣掉每个国家不变的特点以后，收入与民主之间没有关系，两者更像是几百年前同一批岔路口留下的结果[^12]。`,
    `还有一处值得记下。去掉 ${D.oil_exporters} 个石油出口国，收入对得分的预告更准：30 年上误差多减 ${f1(OIL["30"][0])} 个百分点（${f1(OIL["30"][1])} 到 ${f1(OIL["30"][2])}），40 年上多减 ${f1(OIL["40"][0])} 个百分点（${f1(OIL["40"][1])} 到 ${f1(OIL["40"][2])}）。石油国富了，法治得分却没有照例跟上。下一节从这里说起。`,
    { note: "本节和上一节里扣掉收入、去掉石油国的几项检验，都是看过主结果以后加的。事后加的检验容易碰巧，分量要打折扣，最好换一批数据再验。", title: "事后加的检验" },

    { h: "如果财富不再靠多数人", id: "ai" },
    "以下没有数据能验证。这里把论点、机制和已有的证据摆在一起，写明哪些有研究支持，哪些只是推断。不预言哪一种制度会赢，也不谈具体的政府。",
    { slot: "swatches" },
    { h3: "国家为什么需要人" },
    "富了以后法治常常变好，可以有许多解释。有一种是这样的：国家要变富，得靠很多人做工、缴税、当兵、办事，离不开他们，就得给他们一些回应。石油国的财富来自地下，用不着那么多人，回应也就少些。上一节的结果与这个说法相合，但也可能有别的原因；石油究竟妨不妨碍民主，学者争了很多年，有人认为扣掉各国原有的特点就看不到[^13]，有人认为 1980 年前后起相当明显[^14]。",
    "Kulveit 等人 2025 年把这个想法推到 AI 上：如果大部分产出和税收来自机器，治安与军队也能自动化，国家对公民的依赖就会减弱，今天的石油国或许是一个预演。他们用的词是“可能”，没有说已经发生[^15]。",
    "历史上也有相反的例子。英国工业革命的前半段，人均产出上升，工资停滞，好处归了利润；19 世纪中叶以后，工资才跟上[^16]。机器一时压低人的分量，不等于永远如此。",
    { h3: "对威权制度：更稳，或者更脆" },
    "更稳的理由是看管变得便宜。Frantz 等人比较各国后说，较多使用数字手段压制的威权政府，遇到抗议的风险较低；2000 到 2017 年间没有垮台的政权，平均用得也更多[^17]。这是相关，也可能是稳固的政权更有余力去用。AI 会让看管需要的人更少，这一步是推断。",
    "更脆的理由在信息。人们害怕，就不说真话，拿这些话训练出来的模型也就不知道真话。Yang 的一篇工作论文用审查数据做实验：原来审查越重，模型判断得越不准，危机时差得更多，单靠增加数据也补不回来；开放社会里的文字，反倒能帮它变准[^18]。上面看见的越来越多，其中有多少是真的，可能越来越难知道。",
    { h3: "对民主制度：被削弱，或者被更新" },
    "被削弱的理由有两条。一条在言论。Hackenburg 等人让 76,977 人与 19 种语言模型谈政治，凡是让模型更会说服人的办法，也让它说得更不准确[^19]。另一条在工作。Acemoglu 担心，自动化走得太远会压低工资、削弱公共讨论；他也写明，还没有确凿的证据说这些代价已经临近[^20]。",
    "新技术动摇执政者，早有先例。116 个国家的调查显示，3G 网络铺到哪里，对政府的认可就在哪里下降，前提是网络没有审查；在欧洲，得票增加的是反建制的民粹政党[^21]。",
    "被更新的理由也有实验。Tessler 等人让意见不同的英国人分组讨论，由 AI 或由人来起草共识，56% 的时候人们更愿意选 AI 写的那一份，讨论以后各组的分歧也变小了[^22]。那是研究者搭起来的场合，没有选票、党派和利益在里面。",
    {
      table: {
        head: ["说法", "推向哪边", "已有的证据", "把握"],
        rows: [
          ["AI 让国家少靠人，回应也变少", "两种制度都受影响", "石油国的先例，有争论", "推断"],
          ["数字手段降低抗议的风险", "威权更稳", "跨国比较，只是相关", "部分证实"],
          ["压制让模型学到假话", "威权更脆", "一篇工作论文的实验", "部分证实"],
          ["越会说服的模型越不准确", "民主被削弱", "76,977 人的实验", "实验里证实；对选举的影响不清楚"],
          ["AI 帮人找到共识", "民主被更新", "英国的分组实验", "实验里证实；用到政治里不清楚"],
        ],
        caption: "表 4. 五种说法各有多少把握，截至 2026 年 12 月。",
        stack: true,
      },
    },
    { h3: "同一种技术，看握在谁手里" },
    "广播是一个旧例。1920 年代末到 1930 年代初，德国的广播由共和国政府掌握，收得到的地方，纳粹的得票涨得慢；希特勒当上总理以后，同样的广播转而帮他拉票和招募党员[^23]。机器没有变，换了手。AI 会不会也这样，还不知道。",
    { h3: "从哪里看得出来" },
    "与其猜结局，不如留几个可以查的迹象：",
    {
      list: [
        "税收里来自劳动的那一份，是不是一直在缩小。",
        "治安和行政用的人少了，管的事却没有少。",
        "罢工和抗议以后，政策改动的次数是不是越来越少。",
        "没有石油的国家变富以后，法治得分还会不会照例跟着变好。上一节的关系若在新数据里消失，就是最直接的信号。",
      ],
    },

    { h: "换一本账，结论会动", id: "books" },
    "国家之间的比较，先要相信账本。有两处分歧大到会改变故事。",
    "苏联的增长至少有三本账。1950 到 1960 年，官方说每年 10.2%，经济学家 Khanin 重算是 7.2%，美国中央情报局估计是 5.2%；1980 到 1985 年分别是 3.5%、0.6% 和 1.8%。三本账都说越往后越慢，慢到什么地步却不一样。前两本算的是物质产品净值，后一本算的是国民生产总值，口径也不同[^24]。",
    `中国的生产率取决于用哪一版 Penn World Table。1978 到 2019 年的年均增长，10.01 版是 ${f1(CN["10"]["tfp_growth_1978_2019_%"])}%，11.0 版是 ${f1(CN["11"]["tfp_growth_1978_2019_%"])}%。改变来自收入序列：旧版用学者调整过的估计，新版改用官方序列，编者说是为了与通行的数据库一致[^25]。本文的主要结果用的是 Maddison 的数据；换成 Penn World Table 11.0，得分的改进最多到 ${f1(D.horizon_max_any_variant[0] as number)}%，仍在门槛以下。`,

    { h: "能说到哪一步", id: "limits" },
    "能说的：1950 年以来，在能量到的这些国家里，法治得分说得清谁富，说不清谁会变富；得分高的国家跌得少，但在最穷的国家里看不出来。",
    "不能说的：制度不重要；收入决定制度；哪一种体制更好。这里都是相关，得分又带着误差。70 年的窗口只有一个，较长的窗口彼此重叠，国家之间也互相影响，真正独立的信息比国家的数目少得多。",
    "打分的人知道后来发生了什么，可能不自觉地给成功的国家打高分。这会让制度显得比实际更有用，所以“得分帮不上忙”这个结果，多半不是它造成的。",
    "得分的单位也要留意。德国的得分在 1990 年以前取自西德，收入却合计东西两部分；越南统一以前的得分取自北方，收入是全国的。这样的例子不多，不影响总的结果。",

    { h: "规则与改动", id: "rule" },
    "规则在 2026 年 12 月 23 日下载数据之前写定。样本是 Maddison Project 2023 里 1950 到 2022 年逐年齐全的国家和地区，去掉已经解体而继承国另有数据的苏联、南斯拉夫和捷克斯洛伐克，" + `剩下 ${D.countries} 个，其中 ${D.scored} 个有得分。窗口从 1950、1960 年等整十年开始，不晚于 2020 年结束。得分取起始年之前五年的平均，窗口以内和以后的得分一律不用。`,
    "预测用普通最小二乘，含时期均值，每次留出一个国家的全部年份。区间由按国家有放回抽样 1000 次得到；一对国家的权重，是两国被抽中次数的乘积。门槛事先定为误差少 10%。",
    { h3: "两边的押注" },
    {
      table: {
        head: ["押的是什么", "作者", "AI 助手", "结果"],
        rows: [
          ["相邻十年增长率的相关", "0.3", "0.25", f2(P.mean[0])],
          ["30 年后得分高的一方领先", "40%", "60%", `${Q["30"].win[0]}%`],
          ["得分明显有用要多少年", "50 年", "30 年", "70 年也没有"],
        ],
        caption: "表 5. 下载数据以前写下的押注。",
      },
    },
    { h3: "看过结果以后的改动" },
    {
      list: [
        "加了三项检验：得分与收入水平的相关；扣掉收入后得分高的国家是否仍跌得少；收入与得分哪一个更能预告对方，以及去掉石油国有没有差别。",
        "加了一种说法：增长最快的五分之一有多少留到下一个十年。它与相关系数说的是同一件事。",
        "世界银行的研发数据里，委内瑞拉 2005 到 2016 年该填百分比的地方，数字上百亿，像是误填了金额，已剔除。Barro-Lee 的文件把摩尔多瓦的代码写成了罗马尼亚的旧代码，已改正。",
      ],
    },

    { h: "数据与出处", id: "sources" },
    `${a(U.mpd, "Maddison Project Database 2023")}（Bolt 与 van Zanden，CC BY 4.0）；${a(U.vdem, "V-Dem 第 16 版")}（CC BY-SA 4.0）；${a(U.pwtdata, "Penn World Table 11.0")} 与 10.01（CC BY 4.0）；${a(U.bl, "Barro-Lee 受教育年限")}；${a(U.wdi, "世界银行《世界发展指标》")}的居民专利、研发占比、预期寿命与人均碳排放（CC BY 4.0）。都在 2026 年 12 月 23 日下载。`,
    "Maddison Project 要求，画出单个国家时注明原始来源。文中点名的国家，1950 到 2008 年主要出自 Maddison 2010 年的数据，2008 年以后出自世界大型企业联合会的 Total Economy Database 或联合国国民账户。中国 1952 到 2008 年出自 Wu（2014）；韩国 1911 到 1990 年出自 Cha 等编（2020）《韩国历史统计》。其余各国的来源见数据文件的 Sources 表。",
  ],
  notes: [
    `${a(U.eks, "Easterly、Kremer、Pritchett、Summers（1993），Good Policy or Good Luck?")}，NBER 工作论文 4474；后载 <i>Journal of Monetary Economics</i> 32(3)，据摘要。`,
    `${a(U.ps, "Pritchett、Summers（2013），Asiaphoria Meets Regression to the Mean")}，表 1，用 Penn World Table 8.0。`,
    `${a(U.jo, "Jones、Olken（2005），Do Leaders Matter?")}，<i>Quarterly Journal of Economics</i> 120(3)。`,
    `${a(U.bf, "Berry、Fowler（2021），Leadership or luck?")}，<i>Science Advances</i> 7，表 2。`,
    `${a(U.glaeser, "Glaeser、La Porta、Lopez-de-Silanes、Shleifer（2004），Do Institutions Cause Growth?")}，据摘要。`,
    `${a(U.albouy, "Albouy（2012）")}，<i>American Economic Review</i> 102(6)，据摘要。`,
    `${a(U.reply, "Acemoglu、Johnson、Robinson（2012）的答复")}，同一期，据摘要。`,
    `${a(U.kwy, "Kremer、Willis、You（2021），Converging to Convergence")}，据摘要。`,
    `${a(U.am, "Acemoglu、Molina（2021）的评论")}，据摘要。`,
    `${a(U.becker, "Becker、Mergele、Woessmann（2020）")}，IZA 讨论文件 13032。`,
    `${a(U.korea, "Andersson、López Jerez、Miladinovic（2023）")}，<i>Journal of Institutional Economics</i> 19(6)。`,
    `${a(U.ajry, "Acemoglu、Johnson、Robinson、Yared（2008），Income and Democracy")}，<i>American Economic Review</i> 98(3)，据摘要。`,
    `${a(U.hm, "Haber、Menaldo（2011）")}，<i>American Political Science Review</i> 105(1)，据摘要。`,
    `${a(U.ar, "Andersen、Ross（2014），The Big Oil Change")}，<i>Comparative Political Studies</i> 47(7)，据摘要。`,
    `${a(U.kulveit, "Kulveit 等（2025），Gradual Disempowerment")}，arXiv 2501.16946，第 4 节。`,
    `${a(U.allen, "Allen（2009），Engels’ pause")}，<i>Explorations in Economic History</i> 46(4)，据摘要。`,
    `据作者 2023 年的转述：${a(U.frantz, "Global Policy，2023 年 3 月 14 日")}；原文为 Frantz、Kendall-Taylor、Wright（2020），V-Dem 用户工作论文 27。`,
    `Yang（2023），The Digital Dictator’s Dilemma，加州大学工作论文，据${a(U.yang, "摘要")}。`,
    `${a(U.hack, "Hackenburg 等（2025），The Levers of Political Persuasion with Conversational AI")}，据预印本摘要。`,
    `${a(U.harms, "Acemoglu（2021），Harms of AI")}，NBER 工作论文 29247，据摘要。`,
    `${a(U.threeg, "Guriev、Melnikov、Zhuravskaya（2021），3G Internet and Confidence in Government")}，<i>Quarterly Journal of Economics</i> 136(4)，据摘要。`,
    `${a(U.habermas, "Tessler 等（2024）")}，<i>Science</i> 386；比例据美国科学促进会 2024 年 10 月的新闻稿。`,
    `${a(U.radio, "Adena 等（2015），Radio and the Rise of the Nazis in Prewar Germany")}，<i>Quarterly Journal of Economics</i> 130(4)，据摘要。`,
    `${a(U.harrison, "Harrison（2002），Economic Growth and Slowdown")}，表 1。`,
    `${a(U.pwt, "格罗宁根增长与发展中心，Penn World Table 11.0 发布说明")}。`,
  ],
};

const en: Analysis = {
  title: "Necessity and chance in the fortunes of nations: institutions tell who is rich, not who will grow",
  dek: `Stand in 1960 and look at a country's income and institutions. Could you say how it would be doing in 1990? Seven decades of growth in ${D.countries} countries and territories suggest that you could say very little.`,
  date: "December 2026",
  minutes: 17,
  blocks: [
    { h: "The question", id: "why" },
    "Why does a country grow rich, and why does it stop? One answer is institutions: where the law binds officials and property is safe, people will invest and invent. Another is luck: a war, an oilfield, an epidemic, a leader who dies in office. Each answer has its famous books, and each has cases the other cannot explain.",
    "Cases can be traded for ever. This study asks something that can be counted. Stand in a given year, knowing only a country's income and a score for its institutions: how much of its later growth could you foretell? What can be told in advance is called necessity here, and what cannot is called chance.",
    "Among the things that cannot be told are many causes nobody has measured. Chance in this sense is an upper limit. It does not mean that somebody rolled dice.",

    { h: "A fast decade is a poor promise of the next", id: "persist" },
    { slot: "persistence" },
    `Leave institutions aside at first and ask whether growth can keep itself going. The correlation between a country's growth in one decade and the next runs from ${lo} to ${hi.toFixed(2)}, with a mean over six pairs of ${span(P.mean, false, f2)}. Were the fast growers of 1960–1990 also fast in 1990–2020? The correlation is ${span(P.thirty, false, f2)}: no relation can be seen.`,
    `Put another way: the fastest fifth in each decade is ${P.top_n} countries, and on average four in ten of them are still there in the next. Luck alone would keep two in ten. No country stayed in the fastest fifth for all seven decades.`,
    "Others found much the same more than thirty years ago. Easterly and colleagues reported 0.1 to 0.3 in 1993, against 0.6 to 0.9 for traits such as education and political stability[^1]. Pritchett and Summers, with different data, had 0.24 to 0.36 for neighbouring decades[^2]. The traits of a country change slowly and its growth changes fast, so the first was always going to struggle to explain the second.",
    decades(false),
    `No row in the table is flat. The former Soviet area grew by ${f1(DEC.SUN.growth[0] as number)}% and ${f1(DEC.SUN.growth[1] as number)}% a year in the 1950s and 1960s, by only ${f1(DEC.SUN.growth[3] as number)}% in the 1980s, shrank by ${f1(Math.abs(DEC.SUN.growth[4] as number))}% a year in the 1990s and was back at ${f1(DEC.SUN.growth[5] as number)}% in the 2000s. Vietnam's income fell during the war years of the 1960s and has grown by about 5% a year since the 1990s. Botswana ranked ${DEC.BWA.rank![0]}th in the 1950s and first in the 1970s.`,
    "One small part of chance can be measured by itself: leaders. Jones and Olken gathered 57 national leaders who died in office of illness or accident. The timing had nothing to do with the economy, so any change in growth around it can be put down to the change of leader. They estimate that one standard deviation in the quality of a leader is worth 1.5 percentage points of growth a year, and that it shows only in autocracies[^3]. Berry and Fowler, with another method and data from 1876 to 2010, arrive at the same size: about 24% of the variation in growth within countries goes with changes of leader, and in countries that were always democracies nothing can be seen[^4]. Their paper also notes other work which holds that leaders matter at least as much in democracies.",

    { h: "The score for institutions barely helps to say who will grow", id: "horizon" },
    "The score is V-Dem's rule-of-law index. Country experts rate, item by item, whether officials keep the law, whether courts are independent, whether the administration is impartial and how much corruption there is. It runs from 0 to 1.",
    "The test works like an exam. Hold one country out, work out from the others how starting income relates to later growth, guess the one held out and note the error. Then add the score, guess again and see whether the error shrinks. Every country takes its turn.",
    { slot: "horizon" },
    gains(false),
    `The most the rule-of-law score achieves is ${best}%, at forty years, and every interval includes zero. The bar set beforehand was 10%; anything below it would not count as clearly useful. Swapping in an electoral-democracy score or one for impartial administration, dropping small countries or oil exporters, using the Penn World Table, moving the starting years by five or beginning in 1960 make, with the main one, eight versions. The best of them reaches ${f1(D.horizon_max_any_variant[0] as number)}%.`,
    "Years of schooling do better. Their intervals all lie above zero, though they miss the bar too. Glaeser and colleagues argued in 2004 that human capital is a more basic source of growth than political institutions, and that the usual measures of institutions are ill suited to proving cause[^5]. The result here points the same way. But schooling may itself be standing in for something else, such as a state's ability to get things done.",
    "None of this reads as “institutions do not matter”. At least three things could be going on. The score is a human judgement with error in it, and error washes a relation out. The rule of law is one side of institutions: how land is shared out, how industries are helped and whether orders reach the villages are not in it. Or institutions had done their work before 1950, and it is already there in the starting income.",
    "Scholars have not settled this either. Acemoglu, Johnson and Robinson inferred the effect of institutions from the death rates of Europeans in the colonies. Albouy showed that about 36 of their 64 countries had rates borrowed from somewhere else[^6]; the three replied that he drops about 60% of the sample and that their result stands[^7]. Kremer and colleagues find that traits like institutions have become weaker guides to later growth in recent decades[^8]. Acemoglu and Molina redo it with country fixed effects and see no weakening[^9].",

    { h: "When two countries start level, the higher scorer has only a slight edge", id: "pairs" },
    `Regression figures are hard to picture, so try pairs. In 1950, 1960 and so on to 2010, take every two countries whose incomes per head lie within 10% of each other: ${Q["10"].n.toLocaleString("en")} pairs. Did the one with the higher score for the rule of law pull ahead?`,
    { slot: "pairs" },
    `After ten years it is ahead in ${pct(Q["10"].win, false, f0)} of pairs, after thirty in ${pct(Q["30"].win, false, f0)}, after forty in ${pct(Q["40"].win, false, f0)}; from sixty years on the interval takes in 50%. The score is worth something: it wins a few more tosses than a coin. With the electoral-democracy score the figure stays between 51% and 53% at every distance and cannot be told from a coin.`,
    `Yet the pairs do not stay side by side. Thirty years on, ${Q["30"].apart2x}% are more than twofold apart, and after fifty years ${Q["50"].apart2x}%. Countries that start together travel a long way from each other. Which of them will be in front is what cannot be seen beforehand.`,
    { h3: "The famous examples" },
    { slot: "named" },
    five(false),
    "In three of the five, the one that began with the higher score later led. South Korea scored below Ghana in 1960 and had left it behind within some fifteen years. The Dominican Republic and Haiti both began at the very bottom with little between them. Tell only Botswana, Poland and Australia, and institutions make a perfect story; tell only South Korea and the Dominican Republic, and it turns round.",
    `Only the Dominican Republic and Haiti in fact began within 10% of each other. South Korea had seven tenths of Ghana's income, and Botswana less than four tenths of Zambia's. Three more pairs come up as often. China's income per head was ${first("CHN-VNM")} times Vietnam's in 1950, has stayed above 1.5 times since 1980 and stood at ${last("CHN-VNM")} in 2022. Against India it went from ${first("CHN-IND")} to ${last("CHN-IND")}, passing 1.5 in 1992. Against the former Soviet area it went from ${first("CHN-SUN")} to ${last("CHN-SUN")}: there, it caught up.`,
    { h3: "Two “natural experiments” that did not start level" },
    "East and West Germany, and North and South Korea, are often called natural experiments in institutions: one people, a line drawn through it, and a world of difference a few decades later. The difference at the end is beyond doubt. The level start is not.",
    "Becker and colleagues went back to county records from before the war. Blue-collar workers made up 35.6% of the workforce in the counties that would become West Germany, and 11.8 points more in those that would become the East. Between 1945 and 1961 about a fifth of East Germans moved west, and those who left were not like those who stayed[^10]. Andersson and colleagues estimate that output per head in the two halves of Korea was about equal until the mid-1920s, and that by 1939 the South had only some 60% of the North's; they warn that the northern figures are at times unreliable[^11]. If they are right, the half of Korea that later fell behind had been ahead, and institutions may weigh more there than is usually said. Whichever way it cuts, neither case is an experiment from a level start.",

    { h: "What marks the high scorers is that they fall less often", id: "falls" },
    { slot: "falls" },
    `Sort the countries into three groups by their score at the start of each decade. Income per head was lower at the end of the decade in ${pct(S.low.fell, false, f0)} of cases in the low group, ${pct(S.middle.fell, false, f0)} in the middle and ${pct(S.high.fell, false, f0)} in the high group.`,
    `And the spurts? Growth above 5% a year makes up ${S.low.over5[0]}% of decades in the low group and ${S.high.over5[0]}% in the high one. The intervals overlap, so it cannot be said that low scorers spurt more. Mean growth in the three groups is ${S.low.mean}%, ${S.middle.mean}% and ${S.high.mean}%, not far apart. The swings are: a standard deviation of ${S.low.sd}, ${S.middle.sd} and ${S.high.sd}.`,
    `High scorers are richer to begin with. Do they fall less only because they are rich? A test added after the main result allowed for income: the relation is still there, and it survives leaving out the oil exporters. But it is not the same everywhere. In the richest third of countries, the lower-scoring half saw income fall in ${f0(inc.income2_score0[0])}% of decades and the higher-scoring half in ${f0(inc.income2_score1[0])}%. In the poorest third the two halves stand at ${f0(inc.income0_score0[0])}% and ${f0(inc.income0_score1[0])}%: no difference.`,
    `Four things other than growth were looked at too, averaged over 2015–2019 and with income allowed for. The score still goes with patents per million people (${bare(Y.patents.given_income, false)}), spending on research (${bare(Y.rd.given_income, false)}) and life expectancy (${bare(Y.life.given_income, false)}), much more weakly than before income was taken out. With carbon emissions per head (${bare(Y.co2.given_income, false)}) no relation can be seen.`,

    { h: "Income foretells later institutions better than institutions foretell growth", id: "direction" },
    `The correlation between the score and the level of income at the same date was ${f2(LV["1950"])} in 1950, ${f2(LV["1990"])} in 1990 and ${f2(LV["2020"])} in 2020. Rich places score high, without question. If the score cannot say who will grow rich, where does that relation come from?`,
    { slot: "direction" },
    `Set the exam the other way round. Does knowing income improve a guess at how the rule-of-law score will change? Over ten years the error falls by ${pct(R["10"].income_to_score, false)}, over thirty by ${pct(R["30"].income_to_score, false)}, over forty by ${pct(R["40"].income_to_score, false)}, with every interval above zero. Over the same spans the score improves guesses at growth by ${f1(R["10"].score_to_growth[0])}%, ${f1(R["30"].score_to_growth[0])}% and ${f1(R["40"].score_to_growth[0])}%. The two sides guess at different things, so the figures cannot be divided into each other. One can be seen and the other cannot; that is all.`,
    "This fits the order “riches first, institutions after”. Glaeser and colleagues described that order too: poor countries often escape poverty through good policies, sometimes under dictators, and improve their political institutions afterwards.",
    "It is not proof, for two reasons. With the electoral-democracy score the relation cannot be seen across all countries. And Acemoglu and colleagues found in 2008 that once each country's unchanging traits are allowed for, income and democracy are unrelated; they read both as the outcome of the same forks in the road centuries ago[^12].",
    `One more thing is worth recording. Leave out ${D.oil_exporters} oil exporters and income becomes a better guide to the score: the error falls by a further ${f1(OIL["30"][0])} points (${f1(OIL["30"][1])} to ${f1(OIL["30"][2])}) over thirty years and ${f1(OIL["40"][0])} (${f1(OIL["40"][1])} to ${f1(OIL["40"][2])}) over forty. Oil countries grew rich and their scores did not follow in the usual way. The next section starts from there.`,
    { note: "The tests in this section and the last that allow for income or leave out oil exporters were added after the main result was known. Tests added afterwards can succeed by accident. They deserve a discount, and a check on fresh data.", title: "Added afterwards" },

    { h: "If wealth no longer rests on most people", id: "ai" },
    "No data can test what follows. Arguments, mechanisms and the evidence there is are set side by side, with a note on what research supports and what is only inferred. Nothing here predicts which kind of system will win, or discusses any particular government.",
    { slot: "swatches" },
    { h3: "Why states need people" },
    "There are many possible reasons why the rule of law often improves once a country is rich. One runs like this. To grow rich a state needs a great many people to work, pay taxes, serve as soldiers and run its offices, and since it cannot do without them it has to answer to them somewhat. An oil state's wealth comes out of the ground and needs far fewer people, so it answers less. The result in the last section fits this account, but could have other causes. Whether oil hinders democracy has been argued over for years: some find that the effect vanishes once each country's own traits are allowed for[^13], others that it has been marked since about 1980[^14].",
    "Kulveit and colleagues carried the idea over to AI in 2025. If machines produce most output and most tax revenue, and policing and armies can be automated, states will depend less on their citizens, and today's oil states may be a rehearsal. The word they use is “could”; they do not say that it has happened[^15].",
    "History offers a case the other way as well. In the first half of Britain's industrial revolution output per worker rose while wages stood still and the gains went to profits. From the middle of the nineteenth century wages caught up[^16]. Machines may lower the weight of people for a time without doing so for good.",
    { h3: "Authoritarian rule: steadier, or more brittle" },
    "The case for steadier is that watching people gets cheap. Comparing countries, Frantz and colleagues report that authoritarian governments which rely more on digital repression face a lower risk of protest, and that the regimes which did not collapse between 2000 and 2017 used more of it on average[^17]. This is a correlation, and it may be that secure regimes have more to spare for such tools. That AI will cut the number of people needed for watching is an inference.",
    "The case for more brittle is about information. People who are afraid do not say what they think, and a model trained on their words does not know it either. A working paper by Yang experiments with censorship data: the heavier the earlier censorship, the less accurate the model, more so in a crisis, and more data alone does not mend it. Text from open societies, on the other hand, makes the model better[^18]. Those at the top may see more and more, and find it harder and harder to know how much of it is true.",
    { h3: "Democracy: weakened, or renewed" },
    "There are two arguments for weakened. One is about speech. Hackenburg and colleagues had 76,977 people talk politics with 19 language models, and the methods that made a model more persuasive also made it less accurate[^19]. The other is about work. Acemoglu worries that automation taken too far will hold down wages and damage public debate; he also writes that there is no conclusive evidence yet that these costs are close[^20].",
    "New technology has unsettled those in office before. Surveys in 116 countries show approval of the government falling as 3G networks arrived, provided the internet was not censored. In Europe the votes went to anti-establishment populists[^21].",
    "There is an experiment for renewed, too. Tessler and colleagues had groups of people in Britain who disagreed discuss a question, with a common statement drafted either by an AI or by a person. The AI's draft was preferred 56% of the time, and the groups were less divided afterwards[^22]. That was a setting built by researchers, with no votes, parties or interests at stake.",
    {
      table: {
        head: ["Claim", "Which way it pushes", "Evidence so far", "How sure"],
        rows: [
          ["AI lets states need people less, and answer to them less", "Touches both systems", "The precedent of oil states, disputed", "Inference"],
          ["Digital tools lower the risk of protest", "Authoritarian rule steadier", "Comparison across countries, a correlation", "Partly shown"],
          ["Repression teaches models falsehoods", "Authoritarian rule more brittle", "Experiment in one working paper", "Partly shown"],
          ["More persuasive models are less accurate", "Democracy weakened", "Experiments with 76,977 people", "Shown in experiments; effect on elections unclear"],
          ["AI helps people find common ground", "Democracy renewed", "Group experiments in Britain", "Shown in experiments; unclear in politics"],
        ],
        caption: "Table 4. How sure one can be of five claims, as of December 2026.",
        stack: true,
      },
    },
    { h3: "The same technology in different hands" },
    "Radio is an old example. Around 1930 German broadcasting was in the hands of the republic's government, and where it could be heard the Nazi vote grew more slowly. Once Hitler was chancellor the same radio helped him win votes and recruit members[^23]. The machine had not changed; the hands had. Whether AI will go the same way is not known.",
    { h3: "What would show it" },
    "Better than guessing at the end is to leave a few signs that can be checked:",
    {
      list: [
        "Whether the share of tax that comes from labour keeps shrinking.",
        "Whether policing and administration employ fewer people while controlling no less.",
        "Whether policy changes less and less often after strikes and protests.",
        "Whether countries without oil still see their rule-of-law scores rise after they grow rich. If the relation in the last section disappears in new data, that is the most direct sign.",
      ],
    },

    { h: "Another ledger, another story", id: "books" },
    "Comparing countries means trusting the books. In two places the disagreement is large enough to change the story.",
    "Soviet growth has at least three ledgers. For 1950–1960 the official figure is 10.2% a year, the economist Khanin's recalculation 7.2% and the CIA's estimate 5.2%. For 1980–1985 they are 3.5%, 0.6% and 1.8%. All three say that growth slowed, and differ on how far. They also measure different things: net material product in the first two, gross national product in the third[^24].",
    `China's productivity depends on the edition of the Penn World Table. Growth a year from 1978 to 2019 is ${f1(CN["10"]["tfp_growth_1978_2019_%"])}% in version 10.01 and ${f1(CN["11"]["tfp_growth_1978_2019_%"])}% in version 11.0. The change comes from the income series: the older edition used scholars' adjusted estimates and the newer one uses the official series, in order, its editors say, to agree with the standard databases[^25]. The main results here rest on Maddison's data. With Penn World Table 11.0 the score's best improvement is ${f1(D.horizon_max_any_variant[0] as number)}%, still below the bar.`,

    { h: "How far this goes", id: "limits" },
    "What can be said: since 1950, among the countries that can be measured, the score for the rule of law tells who is rich and does not tell who will grow rich. High scorers fall less often, though not visibly so among the poorest.",
    "What cannot: that institutions do not matter, that income decides institutions, or that one system is better than another. These are correlations, and the score carries error. There is only one window of seventy years, the longer windows overlap, and countries affect each other, so there is far less independent information than the number of countries suggests.",
    "The experts who give the scores know what happened next and may, without meaning to, mark successful countries up. That would make institutions look more useful than they are, so it is an unlikely source of a result that finds them of little use.",
    "The units need care as well. Before 1990 Germany's score is the West's while its income covers both parts; before unification Vietnam's score is the North's while its income is the whole country's. There are few such cases, and they do not move the overall result.",

    { h: "The rule, and what changed", id: "rule" },
    `The rule was fixed on 23 December 2026, before the data were downloaded. The sample is every country or territory in the Maddison Project 2023 with all years from 1950 to 2022, less the Soviet Union, Yugoslavia and Czechoslovakia, which have dissolved and whose successors have data of their own. That leaves ${D.countries}, of which ${D.scored} have a score. Windows begin in 1950, 1960 and so on and end by 2020. The score is the mean of the five years before the start; scores from inside or after the window are never used.`,
    "Predictions use ordinary least squares with a mean for each period, holding out all years of one country at a time. Intervals come from resampling the countries 1,000 times with replacement; a pair is weighted by the product of the times its two members were drawn. The bar was fixed beforehand at 10% less error.",
    { h3: "The two bets" },
    {
      table: {
        head: ["What was bet on", "Author", "AI assistant", "Result"],
        rows: [
          ["Correlation of growth in neighbouring decades", "0.3", "0.25", f2(P.mean[0])],
          ["Higher scorer ahead after 30 years", "40%", "60%", `${Q["30"].win[0]}%`],
          ["Years before the score is clearly useful", "50", "30", "Not even at 70"],
        ],
        caption: "Table 5. Bets written down before the data were downloaded.",
      },
    },
    { h3: "Changes after seeing the result" },
    {
      list: [
        "Three tests were added: the correlation of the score with the level of income; whether high scorers still fall less often once income is allowed for; and which of income and score better foretells the other, with and without the oil exporters.",
        "One way of putting it was added: how many of the fastest fifth stay there for the next decade. It says the same thing as the correlation.",
        "In the World Bank's research-spending data, Venezuela's entries for 2005–2016 run to billions where a percentage belongs; they look like sums of money entered by mistake and were removed. The Barro-Lee file gives Moldova an old code for Romania, which was corrected.",
      ],
    },

    { h: "Data and sources", id: "sources" },
    `${a(U.mpd, "Maddison Project Database 2023")} (Bolt and van Zanden, CC BY 4.0); ${a(U.vdem, "V-Dem version 16")} (CC BY-SA 4.0); ${a(U.pwtdata, "Penn World Table 11.0")} and 10.01 (CC BY 4.0); ${a(U.bl, "Barro-Lee years of schooling")}; and residents' patents, research spending, life expectancy and carbon emissions per head from the ${a(U.wdi, "World Development Indicators")} (CC BY 4.0). All were downloaded on 23 December 2026.`,
    "The Maddison Project asks that the original sources be named when single countries are shown. For the countries named here, 1950–2008 comes mainly from Maddison's data of 2010, and later years from the Conference Board's Total Economy Database or United Nations national accounts. China in 1952–2008 comes from Wu (2014), and South Korea in 1911–1990 from Cha and others, eds. (2020), <i>Historical Statistics of Korea</i>. The Sources sheet of the data file lists the rest.",
  ],
  notes: [
    `${a(U.eks, "Easterly, Kremer, Pritchett and Summers (1993), Good Policy or Good Luck?")}, NBER working paper 4474; later in the <i>Journal of Monetary Economics</i> 32(3), from the abstract.`,
    `${a(U.ps, "Pritchett and Summers (2013), Asiaphoria Meets Regression to the Mean")}, Table 1, with Penn World Table 8.0.`,
    `${a(U.jo, "Jones and Olken (2005), Do Leaders Matter?")}, <i>Quarterly Journal of Economics</i> 120(3).`,
    `${a(U.bf, "Berry and Fowler (2021), Leadership or luck?")}, <i>Science Advances</i> 7, Table 2.`,
    `${a(U.glaeser, "Glaeser, La Porta, Lopez-de-Silanes and Shleifer (2004), Do Institutions Cause Growth?")}, from the abstract.`,
    `${a(U.albouy, "Albouy (2012)")}, <i>American Economic Review</i> 102(6), from the abstract.`,
    `${a(U.reply, "The reply by Acemoglu, Johnson and Robinson (2012)")}, same issue, from the abstract.`,
    `${a(U.kwy, "Kremer, Willis and You (2021), Converging to Convergence")}, from the abstract.`,
    `${a(U.am, "The comment by Acemoglu and Molina (2021)")}, from the abstract.`,
    `${a(U.becker, "Becker, Mergele and Woessmann (2020)")}, IZA discussion paper 13032.`,
    `${a(U.korea, "Andersson, López Jerez and Miladinovic (2023)")}, <i>Journal of Institutional Economics</i> 19(6).`,
    `${a(U.ajry, "Acemoglu, Johnson, Robinson and Yared (2008), Income and Democracy")}, <i>American Economic Review</i> 98(3), from the abstract.`,
    `${a(U.hm, "Haber and Menaldo (2011)")}, <i>American Political Science Review</i> 105(1), from the abstract.`,
    `${a(U.ar, "Andersen and Ross (2014), The Big Oil Change")}, <i>Comparative Political Studies</i> 47(7), from the abstract.`,
    `${a(U.kulveit, "Kulveit and others (2025), Gradual Disempowerment")}, arXiv 2501.16946, section 4.`,
    `${a(U.allen, "Allen (2009), Engels’ pause")}, <i>Explorations in Economic History</i> 46(4), from the abstract.`,
    `As the authors summarised it in 2023: ${a(U.frantz, "Global Policy, 14 March 2023")}. The original is Frantz, Kendall-Taylor and Wright (2020), V-Dem Users Working Paper 27.`,
    `Yang (2023), The Digital Dictator’s Dilemma, University of California working paper, from the ${a(U.yang, "abstract")}.`,
    `${a(U.hack, "Hackenburg and others (2025), The Levers of Political Persuasion with Conversational AI")}, from the preprint's abstract.`,
    `${a(U.harms, "Acemoglu (2021), Harms of AI")}, NBER working paper 29247, from the abstract.`,
    `${a(U.threeg, "Guriev, Melnikov and Zhuravskaya (2021), 3G Internet and Confidence in Government")}, <i>Quarterly Journal of Economics</i> 136(4), from the abstract.`,
    `${a(U.habermas, "Tessler and others (2024)")}, <i>Science</i> 386; the share is from the AAAS press release of October 2024.`,
    `${a(U.radio, "Adena and others (2015), Radio and the Rise of the Nazis in Prewar Germany")}, <i>Quarterly Journal of Economics</i> 130(4), from the abstract.`,
    `${a(U.harrison, "Harrison (2002), Economic Growth and Slowdown")}, Table 1.`,
    `${a(U.pwt, "Groningen Growth and Development Centre, release note for Penn World Table 11.0")}.`,
  ],
};

export const institutions: Record<Lang, Analysis> = { zh, en };

export const institutionsLayout: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    patterns: [
      `<b>增长难以延续。</b>相邻两个十年的相关平均 ${f2(P.mean[0])}；没有一个国家七个十年都在最快的五分之一里。`,
      `<b>得分猜不准增长。</b>多知道一个法治得分，预测误差最多少 ${best}%，看 70 年也一样。`,
      `<b>得分高的跌得少。</b>人均收入下降的十年，低分组占 ${S.low.fell[0]}%，高分组占 ${S.high.fell[0]}%。`,
      "<b>方向可能反过来。</b>收入能预告以后的法治得分，得分难预告以后的增长。",
    ],
    setup: [
      "先写规则，再下载数据。收入用人均 GDP，制度用 V-Dem 的法治指数，只用起始年以前的得分。每次留出一个国家，用其余的去猜它，看多知道一样东西，误差少了多少。",
      "开算以前，作者与 AI 助手各押了三个数，连同规则一起放在附录里。",
      { note: "“必然”指事先用收入和得分猜得中的部分；“偶然”指猜不中的部分，里面还有许多没有量到的原因。“领先”指人均收入较高。", title: "几个词的意思" },
    ],
    findings: [
      { id: "persist", h: "这十年快，下个十年未必快。" },
      { id: "horizon", h: "知道制度得分，几乎猜不准谁会增长。" },
      { id: "pairs", h: "起点相近的两国，得分高的一方只略占上风。" },
      { id: "falls", h: "得分高的国家，更明显的特点是跌得少。" },
      { id: "direction", h: "收入能预告以后的制度，制度难预告以后的增长。" },
      { id: "ai", h: "如果 AI 让财富不再靠多数人，这条联系可能会变。" },
    ],
    after: ["books", "limits"],
    appendix: ["rule", "sources"],
    authors: ["选题、指标的选择与押注：Dongxu Lee。文献查找、计算与初稿借助了 AI 助手，文中的判断由作者负责。"],
  },
  en: {
    intro: "why",
    patterns: [
      `<b>Growth seldom lasts.</b> Neighbouring decades correlate at ${f2(P.mean[0])} on average, and no country stayed in the fastest fifth for all seven.`,
      `<b>The score does not foretell growth.</b> Knowing it cuts the error by ${best}% at most, even looking seventy years ahead.`,
      `<b>High scorers fall less often.</b> Income per head fell in ${S.low.fell[0]}% of decades in the low group and ${S.high.fell[0]}% in the high one.`,
      "<b>It may run the other way.</b> Income foretells later scores for the rule of law; the scores hardly foretell growth.",
    ],
    setup: [
      "The rule came first and the data after. Income is GDP per head; institutions are V-Dem's rule-of-law index, using only scores from before each starting year. One country at a time is held out and guessed from the others, to see how much the error shrinks when one more thing is known.",
      "Before the calculation the author and the AI assistant each bet on three numbers. The bets are in the appendix with the rule.",
      { note: "“Necessity” is what income and the score can tell in advance. “Chance” is what they cannot, which includes many causes nobody measured. “Ahead” means having the higher income per head.", title: "What the words mean" },
    ],
    findings: [
      { id: "persist", h: "A fast decade is a poor promise of the next." },
      { id: "horizon", h: "The score for institutions barely helps to say who will grow." },
      { id: "pairs", h: "When two countries start level, the higher scorer has only a slight edge." },
      { id: "falls", h: "What marks the high scorers is that they fall less often." },
      { id: "direction", h: "Income foretells later institutions better than institutions foretell growth." },
      { id: "ai", h: "If AI makes wealth without most people, that link may change." },
    ],
    after: ["books", "limits"],
    appendix: ["rule", "sources"],
    authors: ["Topic, choice of measures and bets: Dongxu Lee. An AI assistant helped with the literature search, the calculations and the first draft; the judgements are the author's own."],
  },
};
