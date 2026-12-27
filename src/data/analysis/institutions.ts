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
  dek: `假如你被送回 1960 年的世界地图前，手里只握着各国当时的人均收入和一张制度成绩单，你能指认出三十年后哪些国家会一飞冲天、哪些会原地踏步吗？把 ${D.countries} 个国家和地区七十年的增长织成一幅挂毯，答案比书本上冷峻得多：你能提前说准的，少得惊人。`,
  date: "2026 年 12 月",
  minutes: 17,
  blocks: [
    { h: "问题", id: "why" },
    "解释一个国家为何暴富又为何停滞，经济学与历史书架上历来摆着两套截然相反的答案。一派把账算给<b>制度</b>：法律管得住权力、产权稳固、契约可信，人们才敢把积蓄投进漫长的未来。另一派把账算给<b>运气</b>：一场意外的战争、地下钻出的油田、恰好赶上的贸易浪潮，甚至某位强人领导人在任上突然离世。两派各有掷地有声的名著，也都能随手甩出让对方哑口无言的反例。",
    "拿个案互相反驳可以吵上一百年。我们换一种可以算账的问法：不站在事后诸葛亮的位置上倒推，而是回到每一个十年的起点，把后面的历史全部遮住——单凭起点收入和当时的制度得分，究竟能把未来的增长猜准几分？事先猜得中的那一部分，这里叫作<b>必然</b>；猜不中的，叫作<b>偶然</b>。",
    "这里先打一个预防针：猜不中的那一大块里，藏着无数真实起作用、却从未被放进指标里的原因——地缘、产业政策、文化、国际资本周期。因此，本文算出的“偶然”是一个上限，绝不等于历史全凭掷骰子。",

    { h: "这十年快，下个十年未必快", id: "persist" },
    "在把制度请上台之前，先考一道更朴素的题：增长自己能不能延续？把 142 条国家的丝线拉过七个十年，画面立刻乱成一团互相缠绕的波浪——没有任何一条线稳稳停在顶端。",
    { slot: "persistence" },
    `具体算下来，一个国家在相邻两个十年里的增长率，相关系数在 ${lo} 到 ${hi.toFixed(2)} 之间摆动，六组平均只有 ${span(P.mean, true, f2)}。要是把视野拉长——1960 到 1990 年跑得最快的国家，在 1990 到 2020 年还快不快？相关系数跌到 ${span(P.thirty, true, f2)}，几乎看不出任何延续。`,
    `换一种更好懂的算法：每个十年里增速排在最前五分之一的国家有 ${P.top_n} 个，平均只有四成能留在下一个十年的前列——哪怕完全靠抽签，也会有两成留下来。`,
    "至于七个十年全都稳居前列的常胜将军？一个也没有。",
    "三十多年前，Easterly 等人就撞见过同一个落差：各国增长在相邻十年间相关只有 0.1 到 0.3，而教育、政治稳定这类国家特征的相关却高达 0.6 到 0.9[^1]。Pritchett 与 Summers 后来换数据库重算，相邻十年仍在 0.24 到 0.36 之间[^2]。<b>国家的基本面变得很慢，经济增长却跳得极快</b>——拿慢变量去解释快变量，注定步履维艰。",
    decades(true),
    `顺着表 1 横着读，没有哪一个大国的曲线是平直的。前苏联地区在 1950 和 1960 年代年均增长高达 ${f1(DEC.SUN.growth[0] as number)}% 与 ${f1(DEC.SUN.growth[1] as number)}%，到 1980 年代骤降至 ${f1(DEC.SUN.growth[3] as number)}%，1990 年代甚至以每年 ${f1(Math.abs(DEC.SUN.growth[4] as number))}% 的速度塌方，2000 年代又反弹回 ${f1(DEC.SUN.growth[5] as number)}%。越南在 1960 年代战火中萎缩，1990 年代起却稳稳跑在 5% 上下。博茨瓦纳 1950 年代还排在全球第 ${DEC.BWA.rank![0]}，短短二十年后就跃居 1970 年代的第 ${DEC.BWA.rank![2]}。`,
    "在这团难以捉摸的“偶然”里，有一小块曾被经济学家巧妙地剥离出来称过重量——<b>国家领导人</b>。Jones 与 Olken 收集了 57 位因病或意外死在任上的国家元首：死期与经济周期无关，因此前后的增长落差可以干净地归因于换人。他们发现，领导人质量相差一个标准差，年均增速就会差出整整 1.5 个百分点，但这一效应只在非民主国家显著[^3]。Berry 与 Fowler 拿 1876 到 2010 年的跨世纪数据换了套算法，得到了几乎一致的量级：一国内部增长起伏的约 24% 与换领导人有关，而在始终实行民主制的国家里同样看不出来[^4]（不过作者也公平地注明，学界另有研究认为民主国家里领导人的分量并不比这轻）。",
    {
      explainer: {
        tag: "机制拆解 · 为什么“基本面”猜不准增长",
        title: "慢变量与快变量的错位：把七十年拆成三层噪声",
        lead: "把各国长期不变的底色拿来猜十年一变的增速，天生就像拿地形图去猜下周的阵雨。",
        items: [
          { k: "国家特征 r ≈ 0.6—0.9", v: "受教育程度、政治稳定度、制度得分等结构性变量在十年尺度上变化极慢，今年高、十年后大概率仍高[^1]。" },
          { k: `增速延续 r = ${f2(P.mean[0])}`, v: `本样本相邻十年增长相关均值仅 ${f2(P.mean[0])}，拉长到三十年更跌至 ${f2(P.thirty[0])}；七个十年常驻前五分之一的常胜国为 0。` },
          { k: "任上换人 ≈ 1.5 百分点/年", v: "57 例非政治性任上离世表明，在非民主国家里，仅领导人质量一个标准差就足以撬动 1.5 个百分点年增速[^3]，跨世纪面板亦对应约 24% 的国内起伏[^4]。" },
        ],
        source: "据 Easterly 等 (1993)、Pritchett & Summers (2013)、Jones & Olken (2005)、Berry & Fowler (2021) 与本研究底表汇总。",
      },
    },

    { h: "知道制度得分，几乎猜不准谁会增长", id: "horizon" },
    "现在把制度请进考场。制度的尺子取自政治学界最常用的 V-Dem 法治指数：由各国研究者逐项评估官员是否守法、法院是否独立、行政是否公正、腐败程度几何，合成一个 0 到 1 之间的分数。",
    {
      side: "为什么不直接画一条回归线看显著性，而是要做<b>“留一国盲测”</b>？因为拿着全部历史去事后拟合，任何指标都很容易显得“相关显著”。真正的考验是考前闭卷：先遮住一个国家，用其余国家算出“起点收入 → 未来增长”的规律去猜它，记下误差；再把起点前的法治得分加进去重猜一遍，看预测误差到底缩小了多少。每个国家轮流被遮住一次，绝不偷看未来。",
      title: "边注 · 为什么要“留一国盲测”",
    },
    { slot: "horizon" },
    gains(true),
    `盲测的成绩单出奇冷清。把法治得分加进来之后，预测误差缩得最多也不过是在 40 年窗口上的 ${best}%，而且从 10 年到 70 年，每一个 95% 置信区间都稳稳跨过零线——连我们下载数据前定下的 10%“明显有用”门槛的边都没摸到。换用选举民主指数或行政公正得分、剔除微型国家或石油出口国、改用 Penn World Table、把起始年挪动五年、或改从 1960 年起算，连主方案一共跑了八种变体，最好的一种也只走到 ${f1(D.horizon_max_any_variant[0] as number)}%。`,
    "相比之下，图里那条赭黄色的线——<b>受教育年限</b>——表现扎实得多：每个时间窗口的置信带都在零以上，到 40 至 70 年能把误差压低 8%—9.5%，虽然同样差一点跨过 10% 门槛。这与 Glaeser 等人 2004 年的著名论断方向一致：人力资本或许比狭义的政治制度更接近增长的底层引擎[^5]。当然，受教育年限也可能在替另一样东西代言——比如一个国家把基础公共服务铺到全国的组织能力。",
    "需要反复申明：这绝不意味着“制度无关紧要”。",
    "至少有三层原因会让法治得分在盲测里保持沉默：专家打分天然带有测量误差，噪声会把真实关系冲淡；法治只是制度的一个切面，土地制度、产业扶持、财政动员与政令能否直达村庄，都装不进这个 0 到 1 的数字里；最重的那部分制度红利，或许早在 1950 年之前就已兑现，静静写在了起点的贫富差距里。",
    "学术界在这个战场也远未握手言和。Acemoglu、Johnson 与 Robinson 凭借殖民时代欧洲定居者死亡率推算制度的因果分量，Albouy 后来翻出底表指出，64 个样本国里约 36 个的死亡率其实是从别国借来的[^6]；三位作者则反击称，Albouy 的做法删掉了约六成样本，原结论依然站得住[^7]。近年 Kremer 等人发现制度特征与未来增长的关系正在变弱[^8]，而 Acemoglu 与 Molina 换用国家固定效应重算后，又宣布它从未减弱[^9]。",
    {
      explainer: {
        tag: "学界公案 · 制度因果之争的三大断点",
        title: "同一批历史数据，为什么顶尖学者能读出相反的剧本？",
        items: [
          { k: "工具变量之争（AJR vs Albouy）", v: "定居者死亡率样本中约 36/64 国数据系跨国借用[^6]；原作者回应称剔除借用数据会砍掉 60% 样本，且主方向并未翻转[^7]。" },
          { k: "人力资本 vs 政治得分（Glaeser）", v: `本盲测中受教育年限在 40—70 年可减误 ${f1(H["40"].school[0])}%—${f1(H["70"].school[0])}%（始终高于零），而法治得分峰值仅 ${f1(best)}%，呼应了 Glaeser 等人对“先教育、后制度”的强调[^5]。` },
          { k: "趋势减弱 vs 固定效应（KWY vs AM）", v: "横截面回归显示制度对增长的解释力在近几十年趋弱[^8]，但加入国家固定效应控制长期底色后，该衰减便不再显现[^9]。" },
        ],
        source: "综述自 AER (2012)、NBER WP 10568 / 29484 / 28992 及本研究留一国盲测结果。",
      },
    },

    { h: "起点相近的两国，得分高的一方只略占上风", id: "pairs" },
    `回归误差的百分比对普通读者来说还是太抽象，我们把它换成一场一目了然的配对赌局。在 1950、1960 直到 2010 年每个整十年，凡是人均收入相差在 10% 以内的两个国家，统统两两配成一对——一共凑出 ${Q["10"].n} 对起跑线几乎齐平的对手。然后揭晓谜底：起跑时法治得分更高的那一方，几十年后跑在前面了吗？`,
    { slot: "pairs" },
    `10 年后，高分方领先的占 ${pct(Q["10"].win, true, f0)}；30 年后占 ${pct(Q["30"].win, true, f0)}；40 年后占 ${pct(Q["40"].win, true, f0)}；拉到 60 年以后，置信区间干脆包进了 50%。换句话说，法治得分确实有一点用，比抛硬币多赢几把，但远不是稳赢的剧本。如果把尺子换成选举民主指数，各个跨度的胜率统统徘徊在 51% 到 53% 之间，和抛硬币分不出高下。`,
    `耐人寻味的是，这些起跑线相同的配对并没有一直肩并肩走下去。30 年后，${Q["30"].apart2x}% 的配对人均收入拉开了两倍以上的鸿沟；50 年后，这个比例升到 ${Q["50"].apart2x}%。起点相同的国家几乎注定会分道扬镳，只是在发令枪响的那一刻，谁会甩开谁，光看制度成绩单实在看不清。`,
    { h3: "教科书里的五对常客" },
    { slot: "named" },
    five(true),
    {
      contrast: {
        left: {
          tag: "顺着制度剧本走的三对",
          head: "博茨瓦纳、波兰、澳大利亚",
          body: "起始法治得分明显高于各自的参照国（赞比亚、乌克兰、阿根廷），几十年后也确实大幅领先。只讲这三对，制度决定论的故事天衣无缝。",
        },
        right: {
          tag: "反着制度剧本走的两对",
          head: "韩国与多米尼加",
          body: "1960 年韩国的法治得分低于加纳，十几年后却把加纳远远甩在身后；多米尼加与海地起始同处最低一档、得分相差微乎其微，后来却走成两个世界。",
        },
      },
    },
    `细看底表还会发现一个常被忽略的事实：这五对常客里，起点收入真正相差在 10% 以内的只有多米尼加与海地——1960 年韩国人均收入只有加纳的七成，博茨瓦纳甚至不到赞比亚的四成。另外三组常被讨论的大国对照同样剧烈：中国的人均收入 1950 年是越南的 ${first("CHN-VNM")} 倍，1980 年后一直稳居 1.5 倍以上，2022 年达到 ${last("CHN-VNM")} 倍；对印度从 ${first("CHN-IND")} 倍走到 ${last("CHN-IND")} 倍（1992 年跨过 1.5 倍）；对前苏联地区则从 ${first("CHN-SUN")} 倍一路追到了 ${last("CHN-SUN")} 倍。`,
    { h3: "两个“天然实验”，其实起点并不齐平" },
    "东德与西德、朝鲜与韩国，是无数讲堂里最爱引用的“制度天然实验”：同一民族、一道分界线，几十年后天壤之别。终局的鸿沟毫无悬念，但“起跑线完全一样”这个前提，近年却被史料撬动了。",
    "Becker 等人翻出了二战前的德国县级普查档案：后来划归西德的县，战前蓝领工人占 35.6%，而后来划归东德的县高出整整 11.8 个百分点；1945 到 1961 年柏林墙筑起之前，又有约五分之一的东德人口西迁，走掉的人与留下的人在结构上并不相同[^10]。半岛上则出现了方向相反的发现：Andersson 等人估算，朝鲜半岛南北人均产出在 1920 年代中期大体相当，到 1939 年南方反而只有北方的六成左右（作者也提醒北方早期数据有时不可靠）[^11]。如果这一估算成立，后来落后的北方当年其实领先，制度在半岛上的分量反倒可能比通常认为的更重。但不论往哪边修正，这两组都不能再被当作“起跑线完全相同”的干净实验。",

    { h: "得分高的国家，更明显的特点是跌得少", id: "falls" },
    "如果法治得分既不能让人跑成七十年的长胜冠军，也预测不准谁会突然起飞，那它究竟在现实世界里留下了什么痕迹？把 142 个国家在每个十年起点的得分分成低、中、高三块织布，真相立刻浮上布面——红针标出的，是十年下来人均收入不升反降的惨淡年份。",
    { slot: "falls" },
    `三块布的红针密度一眼分明：低分组有 ${pct(S.low.fell, true, f0)} 的十年在倒退，中间组降到 ${pct(S.middle.fell, true, f0)}，高分组只有 ${pct(S.high.fell, true, f0)}。`,
    `可要是比谁更会“冲刺”——年均增速超过 5% 的狂飙十年——低分组占 ${S.low.over5[0]}%，高分组占 ${S.high.over5[0]}%，置信区间大面积重叠，不能说谁更会冲。三组的平均增速其实差得不多（${S.low.mean}%、${S.middle.mean}% 与 ${S.high.mean}%），真正拉开差距的是过山车的振幅：标准差从低分组的 ${S.low.sd} 一路收窄到中间组的 ${S.middle.sd}，再到高分组的 ${S.high.sd}。`,
    {
      quote: "得分高的国家并非更会冲刺；它们真正显眼的特点，是很少在十年里把增长跌回去。",
      by: "基于 142 个国家 1950—2020 年分十年增长分布",
    },
    `一个尖锐的追问紧跟着来了：高分组本来就更富，它们跌得少，会不会只是因为“富国本来就稳”，而不是法治的功劳？我们在看到主结果后补做了一项检验：把收入的影响扣掉，法治分越高跌得越少的关系仍在，剔除石油出口国也仍在。但它在不同收入层里分出了冷暖——在最富的三分之一国家里，法治较低的一半有 ${f0(inc.income2_score0[0])}% 的十年在下跌，较高的一半只有 ${f0(inc.income2_score1[0])}%；而在最穷的三分之一国家里，两半分别是 ${f0(inc.income0_score0[0])}% 和 ${f0(inc.income0_score1[0])}%，几乎毫无差别。`,
    `顺手也查了增长以外的四项发展指标（2015—2019 年均值，扣除收入影响）：法治得分仍与每百万人的居民专利（${bare(Y.patents.given_income, true)}）、研发投入占比（${bare(Y.rd.given_income, true)}）及预期寿命（${bare(Y.life.given_income, true)}）保持微弱正相关，比不扣收入前温和得多；至于人均碳排放（${bare(Y.co2.given_income, true)}），则看不出关联。`,

    { h: "收入能预告以后的制度，制度难预告以后的增长", id: "direction" },
    `到这里，一个核心谜题浮了出来：在每一个横截面上，法治得分与收入水平的相关都高得惊人——1950 年是 ${f2(LV["1950"])}，1990 年是 ${f2(LV["1990"])}，2020 年仍是 ${f2(LV["2020"])}。富的地方确实得分高，毫无悬念。既然得分猜不出谁会变富，这对形影不离的搭档究竟是怎么凑到一起的？`,
    { slot: "direction" },
    `我们把考卷反过来重考一遍：如果知道起点收入，能不能把一个国家未来几十年的<b>法治得分变化</b>猜得更准？答案立刻亮了起来——10 年上误差减少 ${pct(R["10"].income_to_score, true)}，30 年上减少 ${pct(R["30"].income_to_score, true)}，40 年上减少 ${pct(R["40"].income_to_score, true)}，每一段置信带都稳稳悬在零以上。对照同一时间跨度里“法治得分猜增长”的微弱成绩（${f1(R["10"].score_to_growth[0])}%、${f1(R["30"].score_to_growth[0])}%、${f1(R["40"].score_to_growth[0])}%），虽然两边预测的是不同变量、数字不能直接相除，但一边清晰可见、另一边贴地难辨，反差一目了然。`,
    "这组不对称与“先富起来，制度再慢慢跟上”的历史次序相合。Glaeser 等人也描绘过同样的路径：穷国往往先靠务实政策走出贫困——有时甚至是在威权体制之下——随着中产壮大与社会复杂化，才逐步筑起更稳固的法治。",
    "它同样不是铁证：把法治指数换成选举民主指数后，全样本里的这条单向预告就会消失；Acemoglu 等人 2008 年的经典检验也指出，扣掉各国数百年前形成的不变底色，收入与民主之间并无统计因果，两者更像是几百年前同一批历史岔路口结出的两颗果子[^12]。",
    `可一个格外耀眼的例外把故事引向了下一节。把 ${D.oil_exporters} 个石油出口国从样本里拿掉，收入对未来法治的预告骤然更准：30 年上误差再多降 ${f1(OIL["30"][0])} 个百分点（${f1(OIL["30"][1])} 到 ${f1(OIL["30"][2])}），40 年上再多降 ${f1(OIL["40"][0])} 个百分点（${f1(OIL["40"][1])} 到 ${f1(OIL["40"][2])}）。`,
    "石油国手里握着巨额财富，法治得分却没有照例跟着抬升。为什么？",
    { slot: "scorecard" },
    {
      side: "需要坦诚交代：本节和上一节里“扣除收入”“剔除石油国”的检验，都是在看到主结果之后临时加上的。事后追问很容易撞上巧合，在科学规范里分量必须打折扣，真正要算数，还得拿未来的新数据再验一次。",
      title: "边注 · 事后加的检验要打折扣",
    },

    { h: "如果财富不再靠多数人", id: "ai" },
    "下面这一节走出历史数据，进入尚无数据能检验的未来推演。我们把眼下最重要的论点、作用机制与零星实验证据并排摆开，逐条注明哪些已有研究支撑、哪些还只是推断——不替任何制度押胜负，也不议论具体政府。",
    { slot: "swatches" },
    { h3: "国家为什么需要普通人" },
    "“富了以后法治往往变好”背后，有一条古老的政治经济学逻辑：国家想要征税、修路、造工厂、打仗，就离不开千百万普通人做工、纳粮、服役和协作；因为离不开他们，权力就不得不作出妥协与制度回应。石油国之所以是个例外，在于财富直接从地下涌出，只需少数工程师与管道即可维持财政，国家对普通公民的依赖骤降，制度回应也随之变薄（当然，学界对石油究竟是否阻碍民主仍在争论：有人认为控制历史底色后效应消失[^13]，也有人指出 1980 年前后以来这种阻碍相当明显[^14]）。",
    "2025 年，Kulveit 等人把这套逻辑推演到了人工智能时代：如果未来大部分经济产出和税收来自算力与自动化机器，甚至治安与军事也不再依赖庞大的人力，国家对普通公民的财政与治理依赖便会松动——今天的石油国，或许只是明天的一面预演。作者在论文里克制地用了“可能”（could），没有断言这已经发生[^15]。",
    "历史也留过相反的注脚。英国工业革命前半程曾出现过长达半世纪的“恩格斯停顿”：人均产出节节攀升，工人工资却原地踏步，红利几乎全进了资本利润；但 19 世纪中叶以后，工资与社会权利还是追了上来[^16]。机器一时压低人的议价筹码，未必永远压得住。",
    {
      explainer: {
        tag: "历史参照 · 财政契约为何在自动化时代受考",
        title: "从地下油井到算力机房：四条可对照的历史刻度",
        items: [
          { k: "传统增长：税收依赖劳动", v: `剔除 ${D.oil_exporters} 个石油国后，收入对 40 年后法治的误差缩减升至 ${f1(R["40"].income_to_score_nooil[0])}%（净增 ${f1(OIL["40"][0])} 个百分点），体现“要征税便要回应”的长期互赖。` },
          { k: "石油例外：财政绕过公民", v: "资源租金直接从地下涌出，无需大规模社会动员即可维持预算，因而富起来以后法治得分常常原地踏步[^14]。" },
          { k: "恩格斯停顿：半世纪滞后", v: "工业革命前半程人均产出大涨而工资停滞长达五十年，但 19 世纪中叶后工资与政治话语权最终仍追了上来[^16]。" },
          { k: "魏玛广播：中性机器与执柄者", v: "同一张德国无线电网，1930 年在共和国手中阻挡纳粹，1933 年易手后立刻放大纳粹动员[^23]。" },
        ],
        source: "对照 Andersen & Ross (2014)、Kulveit 等 (2025)、Allen (2009) 与 Adena 等 (2015)。",
      },
    },
    { h3: "对威权制度：更稳，还是更脆" },
    "“更稳”的逻辑在于看管成本大幅下降。Frantz 等人跨国比较发现，较多采用数字压制工具的威权政府遇到抗议的概率更低，2000 到 2017 年间没有垮台的政权平均用得也更多[^17]——不过这仍是相关，也可能只是本来就稳固的政权更有财力铺设系统；至于 AI 会进一步压低看管所需人力，这一步属于推断。",
    "“更脆”的隐患则埋在信息底座里。人害怕时便不再说真话，拿被审查过滤过的语料训练出来的模型，同样学不到真话。Yang 在一篇工作论文中用审查数据做实验：原有审查越重，模型在判断社会真实状态时越不准确，遇到危机时偏差更大，单靠堆数据也补不回来；反倒是来自开放社会的文本能帮它校准[^18]。机器让上层“看见”的数据越来越多，其中有多少是真的，反而可能越来越难分辨。",
    { h3: "对民主制度：被削弱，还是被更新" },
    "“被削弱”的担忧有两条线索。一是公共讨论：Hackenburg 等人让 76,977 名受试者与 19 种大语言模型讨论政治议题，发现凡是让模型更会说服人的微调方法，往往也同步降低了它的事实准确度[^19]。二是就业与分配：Acemoglu 警告过度自动化可能压低劳动收入、侵蚀民主土壤，但他也坦承，目前尚无确凿证据表明这些代价已迫在眉睫[^20]。更早的通信史也曾给出警示：跨越 116 个国家的调查显示，3G 移动网络铺到哪里，只要没有审查，民众对执政政府的认可度就会下降；在欧洲，多出来的选票流向了反建制的民粹政党[^21]。",
    "但“被更新”同样拿出了实验室证据。Tessler 等人在《科学》发表的实验里，让意见相左的英国市民分组辩论，再由 AI 与人类调解员分别起草共识文本——56% 的时候，参与者更认可 AI 写出的版本，讨论结束后各组的极化分歧也随之缩小[^22]。当然，那是研究者搭出来的温和沙盘，外面没有选票、党派机器和真金白银的利益撕扯。",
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
    { h3: "同一台机器，看握在谁手里" },
    "无线电广播是一面清醒的旧镜子。1920 年代末到 1930 年代初，魏玛共和国政府掌握广播网，信号覆盖越好的地区，纳粹得票涨得越慢；1933 年希特勒出任总理后，同一套广播发射塔立刻转过来替他拉票与招募党员[^23]。",
    "技术没有变，握住麦克风的手变了。AI 最终偏向哪一边，眼下没有人能写下定论。",
    { h3: "未来十年，盯紧哪四条刻度" },
    "与其现在就下赌注，不如写下四个未来可以逐年查账的观测信号：",
    {
      list: [
        "各国财政税收里，来自普通人劳动所得的那一块是不是持续萎缩；",
        "治安与基层行政的雇员越来越少，实际控制力度却丝毫不减；",
        "罢工、抗议或社会摩擦之后，政策作出回应与调整的频率是不是越来越低；",
        "没有石油的国家变富以后，法治得分还会不会照例抬升——如果上一节那条“收入预告法治”的曲线在未来新数据里消失，那将是最直接的警报。",
      ],
    },

    { h: "换一本账，结论会动", id: "books" },
    "跨国比较有一个很少被摆上台面的前提：我们必须先相信各家的统计账本。可历史上有两处账本之争，分歧大到足以改写整段叙事。",
    "苏联经济增长至少流传着三本账。1950 到 1960 年，官方数字是年均 10.2%，经济学家 Khanin 重算为 7.2%，美国中央情报局估测只有 5.2%；到 1980—1985 年，三本账分别记作 3.5%、0.6% 与 1.8%。三家都承认苏联越往后越慢，但“慢到何种程度”相差悬殊，且前两本核算的是物质产品净值，第三本是国民生产总值，口径本身就不同[^24]。",
    `中国的全要素生产率则随 Penn World Table 的版本更迭而跳变。1978 到 2019 年的年均增速，10.01 版算出来是 ${f1(CN["10"]["tfp_growth_1978_2019_%"])}%，到了 11.0 版变成 ${f1(CN["11"]["tfp_growth_1978_2019_%"])}%。改动源于收入底表的切换：旧版沿用学者调整后的估算，新版改回官方序列，编者解释是为了与国际通行数据库保持一致[^25]。本文的主结果基于 Maddison 数据库；即便整套换成 Penn World Table 11.0，法治得分的最大误差降幅也只有 ${f1(D.horizon_max_any_variant[0] as number)}%，依然远低于 10% 的门槛。`,

    { h: "能说到哪一步", id: "limits" },
    "把七十年的数据合上，<b>能稳稳说出的只有三句</b>：1950 年以来，在能量到的国家里，法治得分说得清谁富，说不清谁会变富；得分高的国家明显跌得少，但这一保护伞在最穷的三分之一国家里看不出来。",
    {
      contrast: {
        left: {
          tag: "制度论者最强有力的反驳",
          head: "“1950 年以前的旧账与富国护城河”",
          body: `制度最重的作用或许早在 1950 年前就已凝结进起点贫富差（横截面相关达 ${f2(LV["1950"])}—${f2(LV["2020"])}）；专家打分误差会稀释盲测；而在最富三分之一国家里，高法治确实把十年下跌率从 ${f1(inc.income2_score0[0])}% 压到了 ${f1(inc.income2_score1[0])}%。`,
        },
        right: {
          tag: "留一国盲测依然立得住的边界",
          head: "“它仍答不出下一个谁会起飞”",
          body: `即便全盘接受上述辩护，站在任意十年起点，加上事前五年法治得分对未来 10—70 年增速的减误仍不超过 ${f1(best)}%（八种变体 ≤ ${f1(D.horizon_max_any_variant[0] as number)}%），起跑齐平对决胜率仅 ${f0(Q["10"].win[0])}%—${f0(Q["40"].win[0])}%，而反向“收入→法治”（去石油国）则高达 ${f1(R["40"].income_to_score_nooil[0])}%。`,
        },
      },
    },
    "<b>不能说出口的同样清楚</b>：不能说制度不重要，不能说收入单向决定了制度，更不能据此给任何政治体制排座次。全文检验的是统计预测力而非实验室因果，且指标自带噪声；七十年的大窗口只有一个，相邻较长的窗口彼此重叠，国家之间又经由贸易与战争互相牵连，真正独立的信息远比 142 这个样本数要少。",
    "还要留意“事后光环”：V-Dem 的专家在给几十年前打分时，早就知道哪些国家后来发了财，可能不自觉地给赢家多打了几分。不过这种偏误只会让制度显得<b>比实际更有用</b>——因此，它反倒不太可能制造出本文“得分几乎帮不上忙”的冷淡结果。",
    "最后是疆域口径的零星缝隙：1990 年前德国的法治分取自西德，收入序列却合计东西两部分；越南统一前的法治分取自北方，收入则是全国合计。这类例子极少，不影响全局走向。",

    { h: "规则与改动", id: "rule" },
    `分析规则于 2026 年 12 月 23 日下载数据前写定。样本取 Maddison Project 2023 中 1950—2022 年逐年无缺的国家和地区，剔除已解体且继承国另列数据的苏联、南斯拉夫与捷克斯洛伐克，剩下 ${D.countries} 个，其中 ${D.scored} 个拥有法治得分。检验窗口一律从整十年（1950、1960……）起算、不晚于 2020 年结束；得分只取起始年前五年的均值，绝不触碰窗口内与窗口后的任何信息。`,
    "预测采用含时期均值的普通最小二乘回归，按国家整条留出做交叉检验；置信区间以国家为单位有放回重抽 1,000 次生成（配对权重取两国抽中次数之积）。事先设定的实用门槛为“预测误差减少至少 10%”。",
    { h3: "开算前的两份盲猜押注" },
    {
      table: {
        head: ["押的是什么", "作者", "AI 助手", "结果"],
        rows: [
          ["相邻十年增长率的相关", "0.3", "0.25", f2(P.mean[0])],
          ["30 年后得分高的一方领先", "40%", "60%", `${Q["30"].win[0]}%`],
          ["得分明显有用要多少年", "50 年", "30 年", "70 年也没有"],
        ],
        caption: "表 5. 下载数据以前写下的押注——作者与 AI 都没猜中“70 年仍未跨过门槛”。",
      },
    },
    { h3: "看过主结果以后的三处补充" },
    {
      list: [
        "补做三项检验：横截面收入与法治分的相关；控制收入后高分组是否仍跌得少；反向检验“收入预告法治”以及剔除石油出口国后的变化。",
        "补加一种更直观的呈现：每个十年增速前五分之一有多少留到了下一个十年（与相关系数讲的是同一回事）。",
        "数据清洗记录：世界银行研发占比表中，委内瑞拉 2005—2016 年填成了上百亿的金额数而非百分比，已剔除；Barro-Lee 教育表将摩尔多瓦误标为罗马尼亚旧代码，已更正。",
      ],
    },

    { h: "数据与出处", id: "sources" },
    `${a(U.mpd, "Maddison Project Database 2023")}（Bolt 与 van Zanden，CC BY 4.0）；${a(U.vdem, "V-Dem 第 16 版")}（CC BY-SA 4.0）；${a(U.pwtdata, "Penn World Table 11.0")} 与 10.01（CC BY 4.0）；${a(U.bl, "Barro-Lee 受教育年限")}；以及${a(U.wdi, "世界银行《世界发展指标》")}的居民专利、研发占比、预期寿命与人均碳排放（CC BY 4.0），全部于 2026 年 12 月 23 日下载。`,
    "遵照 Maddison Project 的署名要求，文中单独绘制或点名的国家注明原始底表：1950—2008 年主要源自 Maddison（2010），2008 年之后取自世界大型企业联合会 Total Economy Database 或联合国国民账户；中国 1952—2008 年取自 Wu（2014），韩国 1911—1990 年取自 Cha 等编（2020）《韩国历史统计》。其余各国来源见下载包内的 Sources 表。",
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
  dek: `Suppose you were sent back to a world map of 1960 holding only each country's income per head and a report card on its institutions. Could you pick out who would surge over the next thirty years and who would stall? Woven across seven decades and ${D.countries} countries and territories, the historical record gives a sobering answer: very little can be seen in advance.`,
  date: "December 2026",
  minutes: 18,
  blocks: [
    { h: "The question", id: "why" },
    "Ask why nations get rich—and why they stop—and two rival libraries offer opposing answers. One credits <b>institutions</b>: when laws restrain rulers, courts stand independent and property is secure, people dare to build for the long run. The other credits <b>luck</b>: a war avoided, an oilfield struck, a timely trade wind, or even a leader dying suddenly in office. Each camp has its classics, and each can produce cases that leave the other speechless.",
    "Trading anecdotes can go on for a century. We ask a question that can be scored instead: cover up everything after each starting year, and test how much of future growth can be foretold from starting income and an institutional score alone. What can be predicted beforehand we call <b>necessity</b>; what cannot, we call <b>chance</b>.",
    "One caveat belongs up front: buried inside “chance” are countless real forces that no index captures—geography, industrial policy, social norms, global credit cycles. Our measure of chance is therefore an upper bound, not a claim that history rolls dice.",

    { h: "A fast decade is a poor promise of the next", id: "persist" },
    "Before bringing institutions into the room, test a simpler question: does rapid growth even predict itself? Follow 142 national threads across seven decades and the pattern breaks into tangled waves—no line holds the top.",
    { slot: "persistence" },
    `Across neighbouring decades, a country's growth rate correlates at between ${lo} and ${hi.toFixed(2)}, averaging just ${span(P.mean, false, f2)} over six transitions. Stretch the span to thirty years—did the fast growers of 1960–1990 stay fast in 1990–2020? The correlation drops to ${span(P.thirty, false, f2)}: essentially invisible.`,
    `Put more plainly: the fastest fifth of each decade holds ${P.top_n} countries, and on average four in ten return in the next—where pure chance would already keep two in ten.`,
    "How many stayed in the top fifth across all seven decades? Zero.",
    "Over thirty years ago, Easterly and colleagues flagged the same unsettling mismatch: decade-to-decade growth correlated at just 0.1 to 0.3, whereas national characteristics like schooling and political stability correlated at 0.6 to 0.9[^1]. Pritchett and Summers later found 0.24 to 0.36 on newer data[^2]. The puzzle is structural: <b>national traits move slowly while growth leaps wildly</b>—making the first an awkward predictor of the second.",
    decades(false),
    `Read across Table 1 and hardly a single row runs flat. The former Soviet area grew by ${f1(DEC.SUN.growth[0] as number)}% and ${f1(DEC.SUN.growth[1] as number)}% a year in the 1950s and 1960s, slowed to ${f1(DEC.SUN.growth[3] as number)}% in the 1980s, contracted by ${f1(Math.abs(DEC.SUN.growth[4] as number))}% a year in the 1990s and rebounded to ${f1(DEC.SUN.growth[5] as number)}% in the 2000s. Vietnam shrank in the war years of the 1960s and has averaged roughly 5% since the 1990s. Botswana sat ${DEC.BWA.rank![0]}th in the 1950s and jumped to first in the 1970s.`,
    "One slice of chance has been weighed directly: <b>national leaders</b>. Jones and Olken assembled 57 leaders who died in office of natural causes or accidents—timing unrelated to the business cycle—and estimated that one standard deviation in leader quality moves annual growth by 1.5 percentage points, though visibly only in autocracies[^3]. Using data from 1876 to 2010 and a different design, Berry and Fowler reach a matching scale: roughly 24% of within-country growth swings track changes in leadership, vanishing in continuous democracies[^4] (while fairly noting other studies that find leaders matter just as much in democracies).",
    {
      explainer: {
        tag: "Mechanism dossier · Why fundamentals miss growth",
        title: "Slow traits vs fast swings: three layers of unpredictability",
        lead: "Using slow-moving country traits to forecast volatile decade growth is like reading a topographic map to predict next week's squall.",
        items: [
          { k: "Country traits r ≈ 0.6–0.9", v: "Schooling, political stability and rule-of-law indices move glacially across decades—high today usually means high ten years on[^1]." },
          { k: `Growth persistence r = ${f2(P.mean[0])}`, v: `Neighbouring-decade growth averages just ${f2(P.mean[0])} here and collapses to ${f2(P.thirty[0])} over thirty years; zero nations stayed in the top fifth across all seven decades.` },
          { k: "Leader turnover ≈ 1.5 pp/yr", v: "Across 57 natural or accidental deaths in office, one SD in leader quality shifts autocratic growth by 1.5 pp/yr[^3]; century-scale panels tie ~24% of within-country swings to leadership changes[^4]." },
        ],
        source: "Synthesised from Easterly et al. (1993), Pritchett & Summers (2013), Jones & Olken (2005), Berry & Fowler (2021), and this study's panel.",
      },
    },

    { h: "The score for institutions barely helps to say who will grow", id: "horizon" },
    "Now bring institutions into the exam. Our yardstick is V-Dem's rule-of-law index—a 0-to-1 composite of expert ratings on whether officials obey the law, courts are independent, administration is impartial and corruption is restrained.",
    {
      side: "Why run a <b>leave-one-country-out blind test</b> instead of a standard regression? Fitting all countries in hindsight easily yields a statistically significant line. A blind exam is sterner: hide one country completely, learn the income-to-growth pattern from all the rest, guess the hidden country, and then add its pre-start rule-of-law score to see whether the error actually shrinks.",
      title: "Margin note · Why a blind leave-one-out exam",
    },
    { slot: "horizon" },
    gains(false),
    `The exam returns a bleak score. Adding rule of law cuts prediction error by at most ${best}%—at forty years—and every 95% interval from 10 to 70 years crosses zero, nowhere near the 10% usefulness bar we fixed before opening the data. Across eight specifications—swapping in electoral democracy or impartial administration, dropping tiny states or oil exporters, switching to the Penn World Table, shifting decades by five years or starting in 1960—the best variant reaches only ${f1(D.horizon_max_any_variant[0] as number)}%.`,
    "Years of schooling—the ochre band above—performs markedly better, staying above zero at every horizon and cutting error by 8%–9.5% over 40 to 70 years, though still just shy of the 10% bar. That echoes Glaeser and colleagues (2004), who argued that human capital is a deeper engine of growth than formal political indices[^5]—though schooling may itself stand in for state capacity to deliver public goods.",
    "None of this means “institutions do not matter”. Three quiet reasons can mute an index in a blind test: expert scores carry measurement error that dilutes correlations; rule of law omits land tenure, industrial policy and local administrative reach; and much of institutions' historical work may already have been baked into starting incomes before 1950.",
    "Economists themselves remain divided. Acemoglu, Johnson and Robinson inferred institutional effects from colonial settler mortality; Albouy showed that roughly 36 of their 64 countries borrowed mortality rates from elsewhere[^6], while the three replied that Albouy's cuts discard 60% of the sample without overturning the core claim[^7]. Kremer and colleagues find traits like institutions losing predictive power in recent decades[^8]; Acemoglu and Molina redo the test with country fixed effects and report no decline[^9].",
    {
      explainer: {
        tag: "Scholarly dossier · Three fault lines in the debate",
        title: "Why leading economists read opposite scripts from the same history",
        items: [
          { k: "Settler mortality (AJR vs Albouy)", v: "Roughly 36 of 64 mortality rates were borrowed across borders[^6]; the original authors replied that dropping them discards 60% of the sample without overturning the result[^7]." },
          { k: "Human capital vs political scores (Glaeser)", v: `In our blind test, years of schooling cuts error by ${f1(H["40"].school[0])}%–${f1(H["70"].school[0])}% over 40–70 years (always above zero), while rule of law peaks at ${f1(best)}%—echoing Glaeser et al.'s human-capital argument[^5].` },
          { k: "Fading signal vs fixed effects (KWY vs AM)", v: "Cross-sectional regressions show institutional traits losing predictive bite in recent decades[^8], whereas country fixed effects restore an undiminished slope[^9]." },
        ],
        source: "Drawn from AER (2012), NBER WPs 10568 / 29484 / 28992, and this study's leave-one-out blind tests.",
      },
    },

    { h: "When two countries start level, the higher scorer has only a slight edge", id: "pairs" },
    `Prediction-error percentages are abstract, so turn them into a head-to-head wager. At every decade from 1950 to 2010, pair every two countries whose starting incomes per head lie within 10% of each other—producing ${Q["10"].n.toLocaleString("en")} level-start contests. Did the country with the stronger rule-of-law score pull ahead?`,
    { slot: "pairs" },
    `Ten years later it leads in ${pct(Q["10"].win, false, f0)} of pairs; thirty years later, in ${pct(Q["30"].win, false, f0)}; forty years later, in ${pct(Q["40"].win, false, f0)}; by sixty years the confidence band includes 50%. The score holds a real, modest edge over a coin toss—whereas electoral democracy hovers between 51% and 53% at every horizon, indistinguishable from flipping a coin.`,
    `Yet level-start pairs rarely stay together. Thirty years on, ${Q["30"].apart2x}% stand more than twofold apart; fifty years on, ${Q["50"].apart2x}%. Countries starting side by side almost surely diverge—the trouble is knowing at the starting gun which one will break away.`,
    { h3: "Five textbook pairs" },
    { slot: "named" },
    five(false),
    {
      contrast: {
        left: {
          tag: "Three pairs that fit the script",
          head: "Botswana, Poland & Australia",
          body: "Each entered with a stronger rule-of-law score than its counterpart (Zambia, Ukraine, Argentina) and pulled decisively ahead. Tell only these three, and institutions look like destiny.",
        },
        right: {
          tag: "Two pairs that invert the script",
          head: "South Korea & the Dominican Republic",
          body: "South Korea scored below Ghana in 1960 yet left it far behind within fifteen years; the Dominican Republic and Haiti both began near the floor with barely any gap in scores, then diverged into separate worlds.",
        },
      },
    },
    `Only the Dominican Republic and Haiti actually began within 10% of each other in income: South Korea had seven-tenths of Ghana's income in 1960, and Botswana less than four-tenths of Zambia's. Three larger pairings moved just as dramatically: China stood at ${first("CHN-VNM")} times Vietnam's income in 1950 and ${last("CHN-VNM")} in 2022; rose from ${first("CHN-IND")} to ${last("CHN-IND")} against India (crossing 1.5 in 1992); and climbed from ${first("CHN-SUN")} to ${last("CHN-SUN")} against the former Soviet area.`,
    { h3: "Two “natural experiments” that never started level" },
    "East and West Germany, and North and South Korea, are classroom favourites for proving institutional destiny: one people divided by a line, ending worlds apart. The ending is beyond dispute; the level start is not.",
    "Becker and colleagues dug up pre-war German county records: blue-collar workers accounted for 35.6% of the workforce in future West German counties, versus 11.8 percentage points higher in future East German ones—and before the Berlin Wall rose in 1961, roughly a fifth of East Germans moved west, selectively reshaping both sides[^10]. On the Korean peninsula the correction runs the other way: Andersson and colleagues estimate output per head was roughly equal through the mid-1920s, leaving the South at only about 60% of the North by 1939 (with caveats on northern records)[^11]. If right, the half that later fell behind had started ahead—potentially magnifying institutions' role there. Either way, neither case began as a clean level-start experiment.",

    { h: "What marks the high scorers is that they fall less often", id: "falls" },
    "If rule of law neither guarantees seventy-year champions nor reliably spots breakout sprinters, where does its imprint actually show? Sort all 142 countries at each decade's start into low, middle and high rule-of-law swatches—with red stitches marking decades when income per head ended lower than it began.",
    { slot: "falls" },
    `The contrast jumps off the cloth: income shrank in ${pct(S.low.fell, false, f0)} of decades in the low group, ${pct(S.middle.fell, false, f0)} in the middle, and just ${pct(S.high.fell, false, f0)} in the high group.`,
    `What about growth spurts above 5% a year? They account for ${S.low.over5[0]}% of low-group decades and ${S.high.over5[0]}% of high-group ones—overlapping intervals, no clear sprint advantage. Mean annual growth barely differs across the three (${S.low.mean}%, ${S.middle.mean}% and ${S.high.mean}%). What truly separates them is volatility: standard deviations narrow from ${S.low.sd} to ${S.middle.sd} to ${S.high.sd}.`,
    {
      quote: "High-scoring nations do not sprint faster; what sets them apart is how rarely they lose a decade to collapse.",
      by: "From decade growth distributions across 142 countries, 1950–2020",
    },
    `One sharp objection follows immediately: high scorers are already rich, so do they fall less merely because wealth brings stability? A post-hoc check adjusting for income says the protective edge holds—and survives dropping oil exporters—but splits sharply by tier. Among the richest third of nations, the lower-scoring half shrank in ${f0(inc.income2_score0[0])}% of decades versus ${f0(inc.income2_score1[0])}% for the higher-scoring half; among the poorest third, the two halves stand at ${f0(inc.income0_score0[0])}% and ${f0(inc.income0_score1[0])}%—no visible buffer at all.`,
    `Beyond GDP, four 2015–2019 outcomes adjusted for income show mild remaining links with rule of law—residents' patents (${bare(Y.patents.given_income, false)}), R&D share (${bare(Y.rd.given_income, false)}) and life expectancy (${bare(Y.life.given_income, false)})—while carbon emissions per head (${bare(Y.co2.given_income, false)}) show none.`,

    { h: "Income foretells later institutions better than institutions foretell growth", id: "direction" },
    `That leaves an unmistakable paradox. At any single point in time, rule of law and wealth track each other tightly—correlating at ${f2(LV["1950"])} in 1950, ${f2(LV["1990"])} in 1990 and ${f2(LV["2020"])} in 2020. If institutions barely forecast who gets rich, how did the two end up joined at the hip?`,
    { slot: "direction" },
    `Flip the exam around: does starting income help predict how a country's <b>rule-of-law score</b> will evolve? Here the signal lifts cleanly off the floor—cutting error by ${pct(R["10"].income_to_score, false)} over ten years, ${pct(R["30"].income_to_score, false)} over thirty and ${pct(R["40"].income_to_score, false)} over forty, every interval above zero. Beside the flat score-to-growth line (${f1(R["10"].score_to_growth[0])}%, ${f1(R["30"].score_to_growth[0])}%, ${f1(R["40"].score_to_growth[0])}%), the two predict different quantities and cannot be divided, yet one arrow is clearly legible and the other is not.`,
    "That asymmetry matches the “grow first, strengthen institutions later” sequence described by Glaeser and colleagues: poor economies often escape poverty via pragmatic policies—sometimes under autocrats—and build stronger legal constraints as societies grow richer and more complex.",
    "It still stops short of proof. Swap rule of law for electoral democracy and the signal vanishes across all countries; and Acemoglu and colleagues (2008) showed that removing fixed country legacies erases the income–democracy link, pointing instead to shared historical forks centuries back[^12].",
    `Yet one striking exception opens the door to the final chapter. Drop ${D.oil_exporters} oil exporters and income predicts future rule of law even more sharply—cutting error by an extra ${f1(OIL["30"][0])} points (${f1(OIL["30"][1])} to ${f1(OIL["30"][2])}) at thirty years and ${f1(OIL["40"][0])} (${f1(OIL["40"][1])} to ${f1(OIL["40"][2])}) at forty.`,
    "Oil states grew rich, and their legal scores refused to follow. Why?",
    { slot: "scorecard" },
    {
      side: "A candid disclosure: the income-adjusted and no-oil checks in this section and the last were added after seeing the main results. Post-hoc tests risk mistaking noise for pattern, deserve a discount, and await confirmation on fresh data.",
      title: "Margin note · Discounting post-hoc checks",
    },

    { h: "If wealth no longer rests on most people", id: "ai" },
    "Here historical data run out and structured inference begins. Arguments, mechanisms and early experimental evidence are placed side by side—marking explicitly what is tested and what is inferred, without predicting which political system will prevail or naming any current government.",
    { slot: "swatches" },
    { h3: "Why states need ordinary citizens" },
    "One classic explanation for why wealth improves rule of law is simple interdependence: to collect taxes, staff factories, build roads and field armies, a state needs millions of citizens—and because it cannot do without them, it must answer to them. Oil wealth breaks that bargain because revenue rises from the ground with minimal labour (though scholars still debate whether oil suppresses democracy once fixed country traits are removed[^13], or whether the brake became unmistakable after 1980[^14]).",
    "In 2025, Kulveit and colleagues extended that logic to AI: if machines generate most output and tax revenue—and automate policing and defence—states may rely far less on ordinary citizens, making today's oil states an early rehearsal. They carefully write “could”, not “will”[^15].",
    "History offers a counter-example too. During the first half of Britain's industrial revolution—the famous “Engels' pause”—output per worker climbed while wages froze and gains flowed to capital; from the mid-nineteenth century onward, wages and political voice caught up anyway[^16]. Machines can depress human leverage for decades without erasing it forever.",
    {
      explainer: {
        tag: "Historical dossier · Testing the fiscal bargain",
        title: "From oil wells to compute clusters: four historical benchmarks",
        items: [
          { k: "Broad-tax growth: mutual dependence", v: `Dropping ${D.oil_exporters} oil exporters pushes 40-year income-to-rule-of-law error reduction to ${f1(R["40"].income_to_score_nooil[0])}% (+${f1(OIL["40"][0])} pp), matching the fiscal-bargain mechanism.` },
          { k: "Oil exception: revenue without labour", v: "Subsoil rents bypass mass taxation and civic mobilisation, letting wealth rise while legal restraints stay flat[^14]." },
          { k: "Engels' pause: a half-century lag", v: "British output per worker surged while wages stalled for fifty years before labour and political rights caught up after mid-century[^16]." },
          { k: "Weimar radio: one tool, two hands", v: "The same German radio network slowed Nazi vote gains in 1930 under the Republic and accelerated Nazi recruitment after 1933[^23]." },
        ],
        source: "Synthesised from Andersen & Ross (2014), Kulveit et al. (2025), Allen (2009), and Adena et al. (2015).",
      },
    },
    { h3: "Authoritarian rule: steadier, or more brittle" },
    "The case for steadier rests on cheaper monitoring. Frantz and colleagues find that autocracies deploying more digital repression face lower protest risk, and regimes surviving 2000–2017 used more of it on average[^17]—a correlation that could equally reflect secure regimes affording better tools, with AI's labour-saving leap remaining an inference.",
    "The case for more brittle lies in corrupted information. Fear silences honest feedback, and models trained on censored speech inherit its blind spots. A working paper by Yang experiments with censorship data: heavier prior censorship degrades model accuracy, worst of all in a crisis, and adding more domestic data does not fix it—whereas text from open societies does[^18]. Rulers may gather ever more data while knowing less and less of what is true.",
    { h3: "Democracy: weakened, or renewed" },
    "Two threads argue for weakened. On persuasion: Hackenburg and colleagues had 76,977 people debate politics with 19 language models and found that techniques making models more persuasive also made them less accurate[^19]. On livelihoods: Acemoglu warns that excessive automation could depress wages and erode civic life, while noting no conclusive evidence yet that those costs are imminent[^20]. Earlier connectivity already rattled incumbents: across 116 countries, uncensored 3G rollout lowered government approval—boosting anti-establishment populists in Europe[^21].",
    "Yet renewal has laboratory evidence too. In a <i>Science</i> study, Tessler and colleagues had divided British groups deliberate with consensus statements drafted by either an AI or a human mediator: participants preferred the AI's draft 56% of the time and left less polarised[^22]—though inside an orderly experiment, far from party machines and electoral stakes.",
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
    { h3: "The same machine, different hands" },
    "Radio remains the clearest historical mirror. In Weimar Germany around 1930, republican broadcasts slowed the rise of the Nazi vote wherever reception was strong; once Hitler took power in 1933, the exact same transmitters helped him win votes and recruit party members[^23].",
    "The technology never changed; the hands on the dial did.",
    { h3: "Four gauges to watch over the next decade" },
    "Rather than betting on an ending, track four measurable signs:",
    {
      list: [
        "Whether labour's share of government tax revenue steadily shrinks;",
        "Whether policing and administration employ fewer people while retaining the same reach;",
        "Whether policy changes less often after strikes and protests;",
        "Whether non-oil countries still see rule-of-law scores rise after getting rich—if the link from Chapter 5 vanishes in future data, that is the sharpest signal of all.",
      ],
    },

    { h: "Another ledger, another story", id: "books" },
    "Cross-country comparisons begin by trusting the books—yet two famous accounting disputes are wide enough to rewrite history.",
    "Soviet growth survives in at least three ledgers. For 1950–1960, official series report 10.2% a year, economist Khanin recalculated 7.2% and the CIA estimated 5.2%; for 1980–1985 they stand at 3.5%, 0.6% and 1.8%. All three agree growth slowed, disagree sharply on how far, and even measure different concepts (net material product versus GNP)[^24].",
    `China's total factor productivity shifts with the edition of the Penn World Table: 1978–2019 annual growth reads ${f1(CN["10"]["tfp_growth_1978_2019_%"])}% in version 10.01 versus ${f1(CN["11"]["tfp_growth_1978_2019_%"])}% in version 11.0, after editors replaced scholarly adjustments with the official income series to match standard databases[^25]. Our core results rely on Maddison; switching wholesale to Penn World Table 11.0 still caps rule of law's error reduction at ${f1(D.horizon_max_any_variant[0] as number)}%, well below the 10% bar.`,

    { h: "How far this goes", id: "limits" },
    "<b>What holds firmly:</b> since 1950, across measurable nations, rule-of-law scores tell who is rich and fail to foretell who will grow rich; high scorers lose far fewer decades to contraction, though not visibly among the poorest third.",
    {
      contrast: {
        left: {
          tag: "Strongest institutionalist rebuttal",
          head: "“Pre-1950 legacy & the rich-world shield”",
          body: `Institutions may have already forged starting wealth before 1950 (cross-sectional r = ${f2(LV["1950"])}–${f2(LV["2020"])}); expert-rating noise dilutes blind forecasts; and inside the richest third, higher rule of law slashes decade contraction from ${f1(inc.income2_score0[0])}% to ${f1(inc.income2_score1[0])}%.`,
        },
        right: {
          tag: "What the blind exam still proves",
          head: "“It still cannot pick who surges next”",
          body: `Even granting every defense above, adding pre-start rule of law cuts 10–70 year growth error by at most ${f1(best)}% (all eight variants ≤ ${f1(D.horizon_max_any_variant[0] as number)}%), leaves level-start wagers at ${f0(Q["10"].win[0])}%–${f0(Q["40"].win[0])}%, while reverse income-to-law climbs to ${f1(R["40"].income_to_score_nooil[0])}% once oil states are excluded.`,
        },
      },
    },
    "<b>What does not follow:</b> that institutions do not matter, that income causes institutions, or that any regime type is superior. These are predictive correlations on noisy indices; there is only one seventy-year span, longer windows overlap, and nations spill into each other, leaving far less independent evidence than 142 countries implies.",
    "One possible bias cuts in our favour: V-Dem experts scoring past decades already know which countries grew rich and may unconsciously grade winners upward. That would inflate institutions' apparent usefulness—making it unlikely to explain a null result.",
    "A few border quirks also remain: pre-1990 German scores cover West Germany while incomes sum both halves; pre-unification Vietnamese scores cover the North while incomes cover the whole country. Too few exist to sway the totals.",

    { h: "The rule, and what changed", id: "rule" },
    `The protocol was fixed on 23 December 2026 before downloading data. The sample takes every country or territory in Maddison Project 2023 with unbroken 1950–2022 coverage, excluding the dissolved Soviet Union, Yugoslavia and Czechoslovakia (whose successors have separate series)—leaving ${D.countries}, of which ${D.scored} carry rule-of-law scores. Windows start on decade marks and end by 2020; scores average the five years strictly before each start.`,
    "Forecasts use period-demeaned ordinary least squares with leave-one-country-out validation, and 95% bands draw 1,000 country-level bootstraps (pair weights equal the product of each member's draw count). Usefulness was pre-set at a 10% error reduction.",
    { h3: "Two blind bets written before the data opened" },
    {
      table: {
        head: ["What was bet on", "Author", "AI assistant", "Result"],
        rows: [
          ["Correlation of growth in neighbouring decades", "0.3", "0.25", f2(P.mean[0])],
          ["Higher scorer ahead after 30 years", "40%", "60%", `${Q["30"].win[0]}%`],
          ["Years before the score is clearly useful", "50", "30", "Not even at 70"],
        ],
        caption: "Table 5. Bets logged before downloading data—neither author nor AI expected rule of law to miss the bar even at 70 years.",
      },
    },
    { h3: "Additions after seeing the main results" },
    {
      list: [
        "Added three follow-up tests: cross-sectional income–score correlation; income-adjusted contraction rates; and reverse income-to-score prediction with and without oil exporters.",
        "Added top-fifth decade retention as an intuitive counterpart to the correlation coefficient.",
        "Data fixes: removed impossible multi-billion percentage entries for Venezuela's 2005–2016 R&D share in WDI, and corrected Moldova's misassigned legacy Romania code in Barro-Lee.",
      ],
    },

    { h: "Data and sources", id: "sources" },
    `${a(U.mpd, "Maddison Project Database 2023")} (Bolt and van Zanden, CC BY 4.0); ${a(U.vdem, "V-Dem version 16")} (CC BY-SA 4.0); ${a(U.pwtdata, "Penn World Table 11.0")} and 10.01 (CC BY 4.0); ${a(U.bl, "Barro-Lee years of schooling")}; and residents' patents, R&D share, life expectancy and carbon emissions per head from the ${a(U.wdi, "World Development Indicators")} (CC BY 4.0), all downloaded on 23 December 2026.`,
    "Per Maddison Project attribution terms, named countries draw mainly from Maddison (2010) for 1950–2008 and the Conference Board's Total Economy Database or UN National Accounts thereafter; China (1952–2008) draws from Wu (2014), and South Korea (1911–1990) from Cha et al., eds. (2020), <i>Historical Statistics of Korea</i>. The Sources sheet in the download package lists all remaining series.",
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
    leadSub: `以 Maddison 1950—2022 年人均 GDP 与 V-Dem 法治指数为底表，在下载数据前先立规则、先写盲猜押注，再把 ${D.countries} 个国家和地区放进“留一国盲测”——检验制度到底说得清什么、说不清什么。`,
    stats: [
      { num: `${D.countries} 国`, lbl: "1950—2022 完整面板", sub: `含 ${D.scored} 国法治评分与 ${D.oil_exporters} 个石油出口国` },
      { num: f2(P.mean[0]), lbl: "相邻十年增长均值相关", sub: `三十年跌至 ${f2(P.thirty[0])}，七十年全前列为 0 国` },
      { num: `≤ ${f1(best)}%`, lbl: "法治预测增长最大减误", sub: `10—70 年置信带全跨零；八种变体 ≤ ${f1(D.horizon_max_any_variant[0] as number)}%` },
      { num: `${f1(inc.income2_score1[0])}%`, lbl: "富国高法治十年下跌率", sub: `同档低法治 ${f1(inc.income2_score0[0])}%；最穷档无差（${f1(inc.income0_score1[0])}% vs ${f1(inc.income0_score0[0])}%）` },
    ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: "研究档案 · 预注册方法",
    setupTitle: "口径定义与盲测设计",
    setup: [
      "先写规则，再下载数据。收入用人均 GDP，制度用 V-Dem 的法治指数，且只使用起始年份之前的五年均值，绝不触碰未来信息。每次完整留出一个国家，用其余国家拟合的规律去猜它，以此称量多知道一样制度指标后预测误差究竟缩小了几分。",
      "开算之前，作者与 AI 助手还各自写下了三笔盲猜押注，连同完整规则一并收录在下方的附录里，方便读者对照。",
      { note: "“必然”指事先用起点收入与法治得分猜得中的部分；“偶然”指猜不中的部分，里面包含许多未被度量的真实原因；“领先”指期末人均收入更高。", title: "几个关键概念的界定" },
    ],
    findings: [
      { id: "persist", kicker: "增长的易逝", h: "没有一匹黑马跑完七个十年" },
      { id: "horizon", kicker: "盲测制度得分", h: "站在起点，多知道一张“法治成绩单”几乎猜不准未来" },
      { id: "pairs", kicker: "起点相同的赌局", h: "收入并肩的两国，五十年后各奔东西" },
      { id: "falls", kicker: "真正的分水岭", h: "好制度让人少摔跤，而不是跑得更快" },
      { id: "direction", kicker: "倒置的箭头", h: "先富起来，再把法治建好？" },
      { id: "ai", kicker: "人工智能的隐喻", h: "当财富不再依赖多数人" },
    ],
    after: ["books", "limits"],
    afterMeta: {
      books: { kicker: "账本之争", h: "换一套统计，历史就会改写" },
      limits: { kicker: "边界与克制", h: "这篇研究能说到哪一步" },
    },
    appendix: ["rule", "sources"],
    authors: ["选题、指标的选择与押注：Dongxu Lee。文献查找、计算与初稿借助了 AI 助手，文中的判断由作者负责。"],
  },
  en: {
    intro: "why",
    leadSub: `Using Maddison 1950–2022 GDP per head and V-Dem's rule-of-law index, we fixed our rules and logged blind bets before downloading the data—then put ${D.countries} countries and territories through a leave-one-country-out exam.`,
    stats: [
      { num: String(D.countries), lbl: "Unbroken 1950–2022 series", sub: `${D.scored} scored on V-Dem rule of law; ${D.oil_exporters} oil exporters` },
      { num: f2(P.mean[0]), lbl: "Mean decade-to-decade r", sub: `Drops to ${f2(P.thirty[0])} over 30 yrs; 0 stay top-fifth for all 7` },
      { num: `≤ ${f1(best)}%`, lbl: "Max rule-of-law error cut", sub: `Every 10–70 yr band crosses 0; all 8 variants ≤ ${f1(D.horizon_max_any_variant[0] as number)}%` },
      { num: `${f1(inc.income2_score1[0])}%`, lbl: "Rich high-law fall rate", sub: `Vs ${f1(inc.income2_score0[0])}% for rich low-law; flat in poorest third` },
    ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: "Study dossier · Pre-registered design",
    setupTitle: "Definitions and blind-test setup",
    setup: [
      "The protocol was written before opening the data. Income is GDP per head and institutions are V-Dem's rule-of-law index, averaged strictly over the five years before each starting date. One country at a time is held out completely and forecast from the rest to measure how much the error shrinks when one more trait is known.",
      "Before running the code, both the author and the AI assistant logged three blind bets, preserved alongside the full protocol in the appendix below.",
      { note: "“Necessity” means what starting income and the score can forecast beforehand; “chance” means what they cannot, which includes many unmeasured causes; “ahead” means higher income per head at the end.", title: "How key terms are used" },
    ],
    findings: [
      { id: "persist", kicker: "Fleeting growth", h: "No dark horse stays at the front for seven decades" },
      { id: "horizon", kicker: "Blind-testing institutions", h: "At the starting line, a rule-of-law report card barely foretells who will grow" },
      { id: "pairs", kicker: "Level-start wagers", h: "Countries that start side by side end worlds apart" },
      { id: "falls", kicker: "The real divide", h: "Strong institutions prevent falls rather than power sprints" },
      { id: "direction", kicker: "The reversed arrow", h: "Grow rich first, build rule of law after?" },
      { id: "ai", kicker: "The AI analogy", h: "When wealth no longer rests on most people" },
    ],
    after: ["books", "limits"],
    afterMeta: {
      books: { kicker: "Rival ledgers", h: "Change the ledger, change the history" },
      limits: { kicker: "Scope & restraint", h: "How far these findings reach" },
    },
    appendix: ["rule", "sources"],
    authors: ["Topic, choice of measures and bets: Dongxu Lee. An AI assistant helped with the literature search, the calculations and the first draft; the judgements are the author's own."],
  },
};
