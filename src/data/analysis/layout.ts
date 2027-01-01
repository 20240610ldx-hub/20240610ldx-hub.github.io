/**
 * How each analysis is laid out after the reference's analysis page: the opening section becomes
 * the intro, with "several patterns stood out" under it and the contents beside it; a short "how we
 * set up this study"; the results as numbered findings, each headed by a full sentence and a
 * drawing (a stippled scene, or one of the cooling study's models); what follows from them; authors; and the method, equations and derivations in
 * the appendix. The text itself stays in upa.ts and liaoning.ts, by section id.
 */
import type { Lang } from "../../i18n/ui";
import type { Block } from "./types";
import { sourcesLayout } from "./sources";
import { TECH_LAYOUT } from "./technology-layout";
import { politicsLayout } from "./politics";
import { institutionsLayout } from "./institutions";
import { solarTermsLayout } from "./solar-terms";
import { yangtzeBanLayout } from "./yangtze-ban";
import { firstBendLayout } from "./first-bend";
import { kaifengLayout } from "./kaifeng";
import { yellowRiverSiltLayout } from "./yellow-river-silt";
import { grainMovesNorthLayout } from "./grain-moves-north";
import { switchboardLayout } from "./switchboard-operators";
import { examinationMobilityLayout } from "./examination-mobility";
import { sovietCollapseLayout } from "./soviet-collapse";
import { birthLayout } from "./birth-hours";
import { thinningMoneyLayout } from "./thinning-money";
import { lostWorksLayout } from "./lost-works";
import { supplyChainLayout } from "./supply-chain";

export interface AnalysisLayout {
  /** the section that opens the page */
  intro: string;
  /** optional secondary standfirst line under the serif dek (magazine feature cadence) */
  leadSub?: string;
  /** optional monograph topline ledger under the lead (use selectively, not on every study) */
  stats?: { num: string; lbl: string; sub: string }[];
  /** optional summary bullets ("Several patterns stood out:"); omit or leave empty for pure narrative features */
  patterns: string[];
  /** where the methodological setup lives: "front" (legacy default) or "back" (magazine narrative first, dossier at end) */
  setupPlacement?: "front" | "back";
  /** optional bespoke title & kicker for the setup / methodology dossier */
  setupTitle?: string;
  setupKicker?: string;
  setup: Block[];
  findings: { id: string; h: string; kicker?: string; scene?: string }[];
  /** unnumbered sections after the findings */
  after: string[];
  /** optional custom heading/kicker overrides for `after` sections */
  afterMeta?: Record<string, { kicker?: string; h?: string }>;
  /** the method, in order, lettered A, B, … */
  appendix: string[];
  authors: Block[];
}

const UPA: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    stats: [
      { num: "4.46 万块", lbl: "103 城城郊农业斑块", sub: "对照 5.29 万块普通农田，覆盖 2023—2025 三个夏天" },
      { num: "−0.37 K", lbl: "陆地型均弱于农田", sub: "六类合并不及农田（分类型 −0.13 至 −0.69 K）" },
      { num: "1.63%", lbl: "降温 ≥ 0.1 K 居民占比", sub: "中位数城市全城仅降 19 mK，热暴露基尼系数略升" },
      { num: "1.41×", lbl: "挪近热点的人·K 增益", sub: "热点绿化搬迁斑块增效 41%；占农田转化反降至 0.74×" },
    ],
    patterns: [
      "<b>不如农田。</b>六种陆地型 UPA 对周边建成区的降温强度，都比同城、同背景的普通农田弱 0.13—0.69 K。",
      "<b>气候与布局。</b>六种陆地型合起来看，与农田的差距随气候可差四倍；植被和是否紧邻建成区，比类型本身更能解释降温。",
      "<b>受益有限。</b>按现在的规模和位置，只有 1.63% 的城市居民因它降温 0.1 K 以上；把斑块挪到热点旁，挪动的那些降温可到原来的 1.41 倍。",
      "<b>站得住。</b>换对照、换水面定义、换城市边界、逐类剔除特殊城市，方向都不变。",
    ],
    setup: [
      "研究从 103 座地级及以上城市的高德地图兴趣点出发：按名称把约 11 万个点分进八种城郊农业，再以点为种子，在农田、林草和温室上长出斑块。最后进入分析的有 44,612 块 UPA 斑块，以及在同一城市、同一分区、相近建成程度下随机长出的 52,891 块参照农田。",
      "降温用 Landsat 2023—2025 年三个夏天的地表温度来量：围绕每块斑块画 30 米宽的环，取 0—480 米内建成区的平均温度减去斑块自身的温度，称为降温强度（LCI）。",
      "比较都在城市内部做（城市固定效应），并控制周边的建成程度；标准误按城市聚类。公式、推导和稳健性检验都在附录里。",
      { note: "类型由名称关键词划分，只做过样本内、AI 辅助的核验（一致率 86%，κ = 0.84），精度未经独立验证；落到单一类型上的结论都是暂定的。", title: "先说一个前提" },
    ],
    findings: [
      { id: "rq1", h: "每一种陆地型城郊农业，对周边的降温都不如普通农田；斑块自己凉，不等于能让周边凉。", scene: "upa-farmland" },
      { id: "rq2", h: "换一个气候，城郊农业与农田的差距可以相差四倍；布局比类型更要紧。", scene: "upa-climate" },
      { id: "rq3", h: "在眼下的规模和位置上，它只为 1.63% 的城市居民降温 0.1 K 以上；挪到热点旁，才多一些。", scene: "upa-people" },
      { id: "robust", h: "换对照、换定义、换样本，结论的方向都不变。", scene: "upa-patch" },
    ],
    after: ["planning", "limits"],
    appendix: ["data", "measure", "compare", "groups", "appendix"],
    authors: [
      "研究设计、数据处理、建模与写作：Dongxu Lee。",
      "分类规则的核验样本由 AI 预填标签、再经人工逐条核对。所有数字都由程序直接从结果表读取，每个结果至少独立计算两次并逐城比对。",
      "感谢 Landsat、ESA WorldCover、GSW、Dynamic World 与 GHS-POP 等公开数据的维护者。兴趣点数据来自商业平台，仅限内部使用，不随本文发布。",
    ],
  },
  en: {
    intro: "why",
    stats: [
      { num: "44,612", lbl: "UPA patches · 103 cities", sub: "Matched against 52,891 farmland patches, 2023–2025" },
      { num: "−0.37 K", lbl: "Pooled gap to farmland", sub: "All 6 land-based types trail by 0.13–0.69 K" },
      { num: "1.63%", lbl: "Residents cooled ≥ 0.1 K", sub: "Citywide median moves just 19 mK; heat Gini edges higher" },
      { num: "1.41×", lbl: "Person-K gain near heat", sub: "Hot-spot greening +41% moved; farmland swap drops to 0.74×" },
    ],
    patterns: [
      "<b>Less than farmland.</b> For every one of the six land-based types, the cooling intensity over nearby built-up land is 0.13–0.69 K lower than for ordinary farmland in the same city and setting.",
      "<b>Climate and layout.</b> With the six land-based types pooled, the gap to farmland can differ fourfold between climates; vegetation and adjacency to built-up land explain more of the cooling than type does.",
      "<b>Few gain.</b> At its current size and location it cools only 1.63% of city residents by 0.1 K or more; patches moved beside hot spots would cool 1.41 times as much.",
      "<b>It holds.</b> The direction survives a different reference, different water definitions, a different urban boundary and dropping unusual cities.",
    ],
    setup: [
      "The study starts from Amap points of interest in 103 Chinese cities at prefecture level or above. About 110,000 points are sorted by name into eight types of urban agriculture, and each grows a patch over the cropland, trees, grass and greenhouses around it. The analysis keeps 44,612 UPA patches and 52,891 reference farmland patches grown from random seeds in the same city, zone and degree of built-up surroundings.",
      "Cooling is measured from Landsat surface temperature over three summers, 2023–2025: around each patch, rings 30 m wide are drawn, and the mean temperature of built-up pixels from 0 to 480 m minus the patch's own is its cooling intensity (LCI).",
      "Every comparison is made within a city (city fixed effects), controlling for how built-up the surroundings are, with standard errors clustered by city. The equations, derivations and robustness checks are in the appendix.",
      { note: "Types come from keyword rules on names, checked only in-sample with AI-assisted labels (86% agreement, κ = 0.84); their accuracy is not independently validated, so anything said of a single type is provisional.", title: "One condition first" },
    ],
    findings: [
      { id: "rq1", h: "Every land-based type of urban agriculture cools its surroundings less than ordinary farmland, and a cool patch is not the same as a cooling one.", scene: "upa-farmland" },
      { id: "rq2", h: "In a different climate, the gap between urban agriculture and farmland can change fourfold; layout matters more than type.", scene: "upa-climate" },
      { id: "rq3", h: "At its current size and location it cools only 1.63% of city residents by 0.1 K or more; moved beside the hot spots, it would do more.", scene: "upa-people" },
      { id: "robust", h: "Change the reference, the definitions or the sample, and the direction holds.", scene: "upa-patch" },
    ],
    after: ["planning", "limits"],
    appendix: ["data", "measure", "compare", "groups", "appendix"],
    authors: [
      "Study design, data processing, modelling and writing: Dongxu Lee.",
      "The labels for the typing check were pre-filled by an AI assistant and then checked by hand, one by one. Every number is read by the program straight from the result tables, and every result was computed at least twice independently and compared city by city.",
      "Thanks to the maintainers of Landsat, ESA WorldCover, GSW, Dynamic World and GHS-POP. The point-of-interest data come from a commercial platform for internal use only and are not released with this analysis.",
    ],
  },
};

const LN: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    stats: [
      { num: "−169 万", lbl: "五年常住人口减少", sub: "4,131 万 → 3,962 万（−4.1%），97% 为自然减少" },
      { num: "−34.8%", lbl: "小学适龄儿童降幅", sub: "184.0 万 → 120.0 万，每 3 张课桌空出 1 张" },
      { num: "100 / 100", lbl: "全部下降的县级单元", sub: "小学适龄三情景无一例外；中位数 −38.6%" },
      { num: "2026 见顶", lbl: "初中适龄先升后降", sub: "先冲至 105.5 万，2030 年回落至 92.0 万" },
    ],
    patterns: [
      "<b>少三分之一。</b>到 2030 年，全省小学适龄人口从 184.0 万降到约 120.0 万，减少 34.8%；100 个县级单元无一例外。",
      "<b>已经出生。</b>2030 年要上小学的孩子，2024 年底以前都已出生；迁移情景只能把全省的数移动约一个百分点。",
      "<b>迁移改分布。</b>迁移几乎改不了总量，主要改变孩子在哪里上学：初中适龄人口约在 2026 年见顶后回落，只有沈阳、大连的郊区和少数城区还在增长。",
      "<b>人在变少，孩子少得更快。</b>全省常住人口 2025—2030 年少 4.1%，主要是出生少于死亡；14 个地级市里只有大连增长，本溪降 10.4%。",
      "<b>四版一个数。</b>同一个 2030 年的数，前后有过四版，每次改在哪里都有记录。",
    ],
    setup: [
      "这项研究按先后两版递进完成：先在 2026 年 10 月初做完 100 个县级单元、14 个地级市与全省的常住总人口预测，再把这套逐人闭合的县级总量当作硬约束，推进单岁年龄、学龄人口与乡镇分拆，最后在 11 月整理为统一的三情景版本。",
      "每个县级单元最多只有三个人口基准：2010 年普查、2020 年普查和 2024 年的抽样估计。所以模型选的是能被这三个点撑住的：以 2020 年普查的单岁年龄结构为起点，按队列逐年推进，县级总量受全省控制。",
      "出生、死亡都有官方年度数据可依，真正不确定的是迁移。情景因此只放在迁移上：低、基准、高三档取 2020 年后完整年度观测的最小、均值与最大，另设零迁移对照和模拟的 P10—P90 区间。",
      "乡镇只有 0—14 岁的总数，用动态份额往下分，必须连同证据等级一起看。数据审计、两期增速对比、模型、两处修正与检验都写在附录里。",
      { note: "2026—2030 年的县、乡镇数值都是规则估计，不是官方统计；学龄人口是常住的适龄儿童，不是在校学生数。", title: "所有推算值的身份" },
    ],
    findings: [
      { id: "residents", h: "总人口预测（先行版本）：到 2030 年，辽宁常住人口少约 169 万，九成七以上来自出生少于死亡；14 个地级市里只有大连在增长。", scene: "ln-towns" },
      { id: "results", h: "到 2030 年，辽宁小学适龄的孩子将比 2025 年少三分之一以上，一百个县级单元无一例外。", scene: "ln-classroom" },
      { id: "scenarios", h: "2030 年要上小学的孩子都已出生；迁移几乎改不了总量，主要改变他们在哪里上学。", scene: "ln-cohorts" },
      { id: "townships", h: "到了乡镇，只知道 0—14 岁的总数：分下去的区间很宽，必须连同证据等级使用。", scene: "ln-migration" },
      { id: "versions", h: "同一个 2030 年的数前后有过四版，每一处改动都看得见。", scene: "ln-versions" },
    ],
    after: ["planning", "limits"],
    appendix: ["data", "county", "single-year", "validation", "appendix"],
    authors: [
      "研究设计、数据整理、建模与写作：Dongxu Lee。",
      "每个数字都能追到可复现数据包里的表与行；数字溯源核验表随数据包一起保存。",
      "感谢国家统计局与辽宁省统计局公开的普查与年度数据，以及 WorldPop 等公开数据的维护者。乡镇边界来自第三方，许可不允许再分发，所以这里没有乡镇地图。",
    ],
  },
  en: {
    intro: "why",
    stats: [
      { num: "−1.69 m", lbl: "Fewer residents by 2030", sub: "41.31 m → 39.62 m (−4.1%), 97% natural decline" },
      { num: "−34.8%", lbl: "Primary-age drop (6–11)", sub: "1.84 m → 1.20 m; roughly 1 in 3 desks empties" },
      { num: "100 / 100", lbl: "Every county unit falls", sub: "No exception across scenarios; median −38.6%" },
      { num: "2026 peak", lbl: "Lower secondary (12–14)", sub: "Rises to 1.055 m, then falls to 0.920 m by 2030" },
    ],
    patterns: [
      "<b>A third fewer.</b> By 2030 the province's primary-age population falls from 1.84 million to about 1.20 million, down 34.8%, and not one of the 100 county units escapes.",
      "<b>Already born.</b> Every child starting primary school by 2030 was born before the end of 2024; migration scenarios move the provincial figure by only about one point.",
      "<b>Migration moves children.</b> It barely changes how many there are; it mostly changes where they go to school: the lower-secondary age group peaks around 2026 and then falls, still growing only in the suburbs of Shenyang and Dalian and a few urban districts.",
      "<b>Fewer people, far fewer children.</b> The resident population falls 4.1% from 2025 to 2030, mostly as births fall short of deaths; of the 14 cities only Dalian grows, while Benxi falls 10.4%.",
      "<b>One number, four versions.</b> The 2030 figure went through four versions, and each change is on record.",
    ],
    setup: [
      "This research was completed in two sequential versions: first a county-to-province total resident population projection in early October 2026, then single-year age, school-age and township disaggregations held strictly closed person by person to those county totals, consolidated into unified three-scenario tables in November.",
      "Each county unit has at most three population benchmarks: the 2010 census, the 2020 census and a 2024 sample estimate. So the model is one those three points can carry: single years of age from the 2020 census, moved forward cohort by cohort, with county totals held to the province's.",
      "Births and deaths follow official annual data; what is uncertain is migration. The scenarios therefore vary only migration: low, baseline and high take the minimum, mean and maximum of the complete annual observations since 2020, alongside a zero-migration reference and simulated P10–P90 ranges.",
      "Townships have only totals for ages 0–14, split down by dynamic shares, and must be read with their evidence grades. The data audit, inter-period growth comparison, model, two corrections and validation are in the appendix.",
      { note: "All 2026–2030 county and township values are rule-based estimates, not official statistics; school-age means resident children of that age, not enrolment.", title: "What every projected value is" },
    ],
    findings: [
      { id: "residents", h: "Total population (first-stage version): by 2030 Liaoning has about 1.69 million fewer residents, more than 97% of them from births falling short of deaths; of its 14 cities only Dalian grows.", scene: "ln-towns" },
      { id: "results", h: "By 2030 Liaoning will have a third fewer children of primary-school age than in 2025, and not one of its hundred county units escapes.", scene: "ln-classroom" },
      { id: "scenarios", h: "The children who will start school by 2030 are already born; migration barely changes how many there are; it mostly changes where they go to school.", scene: "ln-cohorts" },
      { id: "townships", h: "Below the county, only the 0–14 total is known: the split carries wide ranges and must be read with its evidence grade.", scene: "ln-migration" },
      { id: "versions", h: "The same 2030 number went through four versions, and every change was made where it can be seen.", scene: "ln-versions" },
    ],
    after: ["planning", "limits"],
    appendix: ["data", "county", "single-year", "validation", "appendix"],
    authors: [
      "Study design, data preparation, modelling and writing: Dongxu Lee.",
      "Every number can be followed to a table and row in the reproducible data package, which keeps a table tracing each one to its source.",
      "Thanks to the National Bureau of Statistics and the Liaoning Provincial Bureau of Statistics for the census and annual data, and to the maintainers of WorldPop. The township boundaries come from a third party whose licence forbids redistribution, so there is no township map here.",
    ],
  },
};

const SH: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    leadSub: "田野调查动身之前的一张书桌：十篇 2018—2025 年核心文献，四篇农户实证与六篇战略研判并排对照，把空缺摆在明处。",
    stats: [
      { num: "109 万 km²", lbl: "东北黑土总面积", sub: "典型黑土耕地 2.78 亿亩，商品粮调出占全国约 1/3" },
      { num: "98% / 70%", lbl: "大国小农底盘", sub: "第三次农普：小农户占主体超 98%、经营约 70% 耕地" },
      { num: "10 篇", lbl: "书桌核心文献", sub: "2018—2025 年核心期刊：4 篇农户实证 + 6 篇研判" },
      { num: "0 / 10", lbl: "三问全答“是”", sub: "数智赋能 × 黑土情境 × 小农响应交汇处仍为空格" },
    ],
    patterns: [],
    setupKicker: "书桌与卡片",
    setupTitle: "动身去田野之前，先摊开十篇文献",
    setup: [
      "这一阶段的工作是文献梳理与研究设计：围绕“技术怎样到村、小农户的数字素养、黑土地保护采纳、什么措施管用”四道题，选取十篇 2018—2025 年代表性研究逐篇阅读。",
      "每篇卡片分别记下研究对象、证据类型与核心结论，将使用农户调查数据的实证与战略论述、区域评估分开摆放——两类并排，三处缺口与本研究的问题由此浮现。",
      { note: "本研究尚处于设计阶段：下面每一条发现都是文献的，不是本研究的实证结论。", title: "研究所处的阶段" },
    ],
    findings: [
      { id: "supply", kicker: "供给一侧", h: "数智赋能的研究，多半站在技术供给一侧", scene: "sh-supply" },
      { id: "literacy", kicker: "数字素养", h: "数字素养在小农户之间分化，红利分得并不均匀", scene: "sh-literacy" },
      { id: "adoption", kicker: "黑土采纳", h: "要不要采用保护性耕作，不只是一本经济账", scene: "sh-adoption" },
      { id: "measures", kicker: "组合拳", h: "管用的赋能是一套组合拳；哪一拳真起作用，还没人比过", scene: "sh-measures" },
    ],
    after: ["counter", "gaps", "significance", "limits"],
    afterMeta: {
      counter: { kicker: "反方发问", h: "反方发问：土地托管与合作社，能不能绕开小农户？" },
      gaps: { kicker: "三处空白", h: "三处空白，和我们要补的那一块" },
      significance: { kicker: "理论与田头", h: "为什么值得补这一块" },
      limits: { kicker: "研究边界", h: "哪些话不能说过头" },
    },
    appendix: ["reading"],
    authors: [
      "研究设计、文献梳理与写作：Dongxu Lee。",
      "各篇文献的概括出自作者阅读；引用请以原文为准。",
    ],
  },
  en: {
    intro: "why",
    leadSub: "One reading desk before fieldwork begins: ten core papers from 2018–2025, pairing four household surveys beside six strategy and regional assessments to locate the blank slot.",
    stats: [
      { num: "1.09 m km²", lbl: "Northeast black soil", sub: "18.53 m ha typical farmland; ~1/3 of national grain outflow" },
      { num: "98% / 70%", lbl: "Smallholder base", sub: "3rd Agricultural Census: >98% of farms, ~70% of cropland" },
      { num: "10", lbl: "Core reading desk", sub: "2018–2025 peer-reviewed: 4 household surveys + 6 studies" },
      { num: "0 / 10", lbl: "Yes to all three", sub: "Digital tools × black soil × smallholder response stays blank" },
    ],
    patterns: [],
    setupKicker: "The reading desk",
    setupTitle: "Ten papers laid out before fieldwork",
    setup: [
      "At this stage the work is a structured literature audit and research design around four questions—how tools reach the village, smallholder digital literacy, black-soil conservation adoption, and which measures work—reading ten representative studies from 2018–2025 one by one.",
      "Each card logs subject, evidence type, and main finding, keeping survey-based empirical work apart from strategy essays and regional assessments; laid side by side, they reveal the three gaps and this study’s design.",
      { note: "This study is at its design stage: every finding below is the literature's, not an empirical result of this study.", title: "Where the study stands" },
    ],
    findings: [
      { id: "supply", kicker: "Supply side", h: "Most research on digital empowerment stands on the supply side", scene: "sh-supply" },
      { id: "literacy", kicker: "Digital literacy", h: "Digital literacy divides smallholders, and the gains are shared unevenly", scene: "sh-literacy" },
      { id: "adoption", kicker: "Black-soil adoption", h: "Taking up conservation tillage is not only a matter of money", scene: "sh-adoption" },
      { id: "measures", kicker: "Policy mix", h: "Empowerment that works is a combination of measures, and no one has yet compared which of them count", scene: "sh-measures" },
    ],
    after: ["counter", "gaps", "significance", "limits"],
    afterMeta: {
      counter: { kicker: "Counter-argument", h: "The counter-argument: can land trusteeship bypass smallholders?" },
      gaps: { kicker: "Three gaps", h: "Three gaps—and the slot this study plans to fill" },
      significance: { kicker: "Why it matters", h: "Why filling that slot matters" },
      limits: { kicker: "Boundaries", h: "What must not be over-read" },
    },
    appendix: ["reading"],
    authors: [
      "Study design, literature review and writing: Dongxu Lee.",
      "The summaries of each paper are the author's reading; cite the originals.",
    ],
  },
};

const GV: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    leadSub: "武汉城建九年与巴东治县五年，55 件逐条核验的公开记录，放回晚清以来一百三十年的地方治理脉络里看。",
    stats: [
      { num: "55 件", lbl: "分级核验公开档案", sub: "武汉 20 件 + 巴东及公益 35 件，C 级零采用" },
      { num: "5,000 个", lbl: "武汉高峰在建工地", sub: "2015 年轨交近 126 km，城建投资约 1,770 亿" },
      { num: "0.34%", lbl: "巴东摘帽贫困率", sub: "2014 年初 39.09%，2020 年两任接力摘帽" },
      { num: "540 名", lbl: "白血病公益救助患儿", sub: "两药入国家医保目录；公开年报亦约束本人" },
    ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: "档案与尺度",
    setupTitle: "两份时间线与三条核查底线",
    setup: [
      "材料来自两份为人物纪录视频写的事实底稿：阮成发（武汉，2008—2016 年）与陈行甲（巴东，2011—2016 年，及此后的公益）。两份时间线共 55 件事，逐条核对到出处，并按出处分级。",
      "两个个案放回晚清以来地方治理的三次转折里看，对照学界关于压力型体制、运动型治理、晋升锦标赛与项目制的研究。问题始终是同一组：主官的力量从哪里来，代价由谁承担，人走以后留下了什么。",
      { note: "B 级事实出自本人讲述，文中一律标明；只见于自媒体的说法不用；涉及在世官员的未经证实的说法不写。", title: "关于出处" },
    ],
    findings: [
      { id: "history", kicker: "百年三折", h: "从晚清督抚到今天的县委书记，地方的现代化常常从一个人开始", scene: "gv-eras" },
      { id: "city", kicker: "武汉九年", h: "一把手能让五千个工地同时开工，靠的是越过部门的亲自协调", scene: "gv-city" },
      { id: "county", kicker: "巴东五年", h: "一位县委书记能把一个县扫干净，却保证不了下一任也这样", scene: "gv-county" },
      { id: "after", kicker: "人走以后", h: "人走以后还在起作用的，是写进规则里的东西", scene: "gv-rules" },
    ],
    after: ["outlook", "limits"],
    afterMeta: {
      outlook: { kicker: "机制与走向", h: "激励收紧之后，普通官员如何把事做成" },
      limits: { kicker: "个案边界", h: "两个个案能说到哪一步" },
    },
    appendix: ["sources", "appendix"],
    authors: [
      "研究设计、事实核查与写作：Dongxu Lee。",
      "两份人物档案的核查记录随档案保存；文中每一条事实都能追到其中的出处。",
    ],
  },
  en: {
    intro: "why",
    leadSub: "Nine years of building in Wuhan, five years of reform in Badong, and 55 source-graded events read inside more than a century of Chinese local government.",
    stats: [
      { num: "55", lbl: "Source-graded events", sub: "20 Wuhan + 35 Badong/charity; zero grade-C used" },
      { num: "5,000", lbl: "Peak Wuhan work sites", sub: "126 km metro by 2015; ~177B yuan plan" },
      { num: "0.34%", lbl: "Badong 2020 poverty", sub: "Down from 39.09% (2014) via multi-year relay" },
      { num: "540", lbl: "Children aided", sub: "2 drugs added to national list; audited pay rules" },
    ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: "Dossiers & grading",
    setupTitle: "Two timelines and three guardrails",
    setup: [
      "The material comes from two fact files written for documentary films: Ruan Chengfa (Wuhan, 2008–2016) and Chen Xingjia (Badong, 2011–2016, and his charity work since). Their timelines hold 55 events, each checked to a source and graded.",
      "The cases are set in three turns of local government since the late Qing and compared with research on the pressure-driven system, campaign-style governance, the promotion tournament and project-based governance. The questions stay the same: where a leader's power comes from, who bears its costs, and what remains when they leave.",
      { note: "Grade-B facts come from the person's own account and are always marked; claims found only on self-media are not used; nothing unproven about a living official is written.", title: "On sources" },
    ],
    findings: [
      { id: "history", kicker: "Three turns", h: "From late-Qing governors to today's county secretaries, local modernisation has often begun with one person", scene: "gv-eras" },
      { id: "city", kicker: "Wuhan, 2008–2016", h: "A city's top leader could open five thousand building sites at once by coordinating across departments himself", scene: "gv-city" },
      { id: "county", kicker: "Badong, 2011–2016", h: "A county secretary could clean up a county, but could not promise the next one would", scene: "gv-county" },
      { id: "after", kicker: "After they leave", h: "What still works after a person leaves is what was written into rules", scene: "gv-rules" },
    ],
    after: ["outlook", "limits"],
    afterMeta: {
      outlook: { kicker: "Mechanisms & outlook", h: "Mechanisms and where things stand" },
      limits: { kicker: "Case limits", h: "What two cases cannot prove" },
    },
    appendix: ["sources", "appendix"],
    authors: [
      "Study design, fact-checking and writing: Dongxu Lee.",
      "The record of checks is kept with the two dossiers; every fact here can be traced to a source in them.",
    ],
  },
};

import { featureLayouts } from "../studies/city-measures";
import { waterAccountLayout } from "./water-account";

export const LAYOUTS: Record<string, Record<Lang, AnalysisLayout>> = {
  ...featureLayouts,
  "urban-agriculture-cooling": UPA,
  "liaoning-school-age": LN,
  "smallholder-response": SH,
  "local-governance": GV,
  "spinach-decimal-point": sourcesLayout,
  "promised-years": TECH_LAYOUT,
  "us-china-export-controls": politicsLayout,
  "necessity-and-chance": institutionsLayout,
  "solar-terms": solarTermsLayout,
  "yangtze-ban": yangtzeBanLayout,
  "first-bend": firstBendLayout,
  kaifeng: kaifengLayout,
  "yellow-river-silt": yellowRiverSiltLayout,
  "grain-moves-north": grainMovesNorthLayout,
  "switchboard-operators": switchboardLayout,
  "examination-mobility": examinationMobilityLayout,
  "soviet-collapse": sovietCollapseLayout,
  "birth-hours": birthLayout,
  "thinning-money": thinningMoneyLayout,
  // rebuilt: takes the place of the one city-measures.ts still writes for it
  "ai-water-energy": waterAccountLayout,
  "lost-works": lostWorksLayout,
  "supply-chain": supplyChainLayout,
};
