/**
 * How each analysis is laid out after the reference's analysis page: the opening section becomes
 * the intro, with "several patterns stood out" under it and the contents beside it; a short "how we
 * set up this study"; the results as numbered findings, each headed by a full sentence and a
 * stippled scene; what follows from them; authors; and the method, equations and derivations in
 * the appendix. The text itself stays in upa.ts and liaoning.ts, by section id.
 */
import type { Lang } from "../../i18n/ui";
import type { Block } from "./types";

export interface AnalysisLayout {
  /** the section that opens the page */
  intro: string;
  /** "Several patterns stood out:", one line each, a bold lead first */
  patterns: string[];
  setup: Block[];
  findings: { id: string; h: string; scene?: string }[];
  /** unnumbered sections after the findings */
  after: string[];
  /** the method, in order, lettered A, B, … */
  appendix: string[];
  authors: Block[];
}

const UPA: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    patterns: [
      "<b>不如农田。</b>六种陆地型 UPA 让周边建成区降下的温度，都比同城、同背景的普通农田少 0.13—0.69 K。",
      "<b>气候与布局。</b>同一类型放进不同气候，与农田的差距最多相差四倍；植被、与建成区的邻接比类型本身更能解释降温。",
      "<b>受益有限。</b>按现在的规模和位置，只有 1.63% 的城市居民因它降温 0.1 K 以上；把新增的斑块放到热点旁，降温可到原来的 1.41 倍。",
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
      { id: "rq2", h: "同一类型放进不同的气候，与农田的差距可以相差四倍；布局比类型更要紧。", scene: "upa-climate" },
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
    patterns: [
      "<b>Less than farmland.</b> Every one of the six land-based types cools nearby built-up land by 0.13–0.69 K less than ordinary farmland in the same city and setting.",
      "<b>Climate and layout.</b> The same type's gap to farmland can differ fourfold between climates; vegetation and adjacency to built-up land explain more of the cooling than type does.",
      "<b>Few gain.</b> At its current size and location it cools only 1.63% of city residents by 0.1 K or more; new patches placed beside hot spots would cool 1.41 times as much.",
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
      { id: "rq2", h: "Put the same type in a different climate and its gap to farmland can change fourfold; layout matters more than type.", scene: "upa-climate" },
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
    patterns: [
      "<b>少三分之一。</b>到 2030 年，全省小学适龄人口从 184.0 万降到约 120.0 万，减少 34.8%；100 个县级单元无一例外。",
      "<b>已经出生。</b>2030 年要上小学的孩子，2024 年底以前都已出生；迁移情景只能把全省的数移动约一个百分点。",
      "<b>迁移改分布。</b>迁移改不了总量，只改得了孩子在哪里上学：初中适龄人口约在 2026 年见顶后回落，只有沈阳、大连的郊区和少数城区还在增长。",
      "<b>四版一个数。</b>同一个 2030 年的数，前后改了四版，每一版改在哪里都写得出来。",
    ],
    setup: [
      "每个县级单元最多只有三个人口基准：2010 年普查、2020 年普查和 2024 年的抽样估计。所以模型选的是能被这三个点撑住的：以 2020 年普查的单岁年龄结构为起点，按队列逐年推进，县级总量受全省控制。",
      "出生、死亡都有官方年度数据可依，真正不确定的是迁移。情景因此只放在迁移上：低、基准、高三档取 2020 年后完整年度观测的最小、均值与最大，另设零迁移对照和模拟的 P10—P90 区间。",
      "乡镇只有 0—14 岁的总数，用动态份额往下分，必须连同证据等级一起看。数据审计、模型、两处修正与检验都写在附录里。",
      { note: "2026—2030 年的县、乡镇数值都是规则估计，不是官方统计；学龄人口是常住的适龄儿童，不是在校学生数。", title: "所有推算值的身份" },
    ],
    findings: [
      { id: "results", h: "到 2030 年，辽宁小学适龄的孩子将比 2025 年少三分之一以上，一百个县级单元无一例外。", scene: "ln-classroom" },
      { id: "scenarios", h: "2030 年要上小学的孩子都已出生；迁移改不了总量，只改得了他们在哪里上学。", scene: "ln-cohorts" },
      { id: "townships", h: "到了乡镇，只知道 0—14 岁的总数：分下去的区间很宽，必须连同证据等级使用。", scene: "ln-migration" },
      { id: "versions", h: "同一个 2030 年的数前后改了四版，每一版都改在看得见的地方。", scene: "ln-versions" },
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
    patterns: [
      "<b>A third fewer.</b> By 2030 the province's primary-age population falls from 1.84 million to about 1.20 million, down 34.8%, and not one of the 100 county units escapes.",
      "<b>Already born.</b> Every child starting primary school by 2030 was born before the end of 2024; migration scenarios move the provincial figure by only about one point.",
      "<b>Migration moves children.</b> It cannot change how many there are, only where they go to school: the lower-secondary age group peaks around 2026 and then falls, still growing only in the suburbs of Shenyang and Dalian and a few urban districts.",
      "<b>One number, four versions.</b> The 2030 figure went through four versions, and each change can be pointed to.",
    ],
    setup: [
      "Each county unit has at most three population benchmarks: the 2010 census, the 2020 census and a 2024 sample estimate. So the model is one those three points can carry: single years of age from the 2020 census, moved forward cohort by cohort, with county totals held to the province's.",
      "Births and deaths follow official annual data; what is uncertain is migration. The scenarios therefore vary only migration: low, baseline and high take the minimum, mean and maximum of the complete annual observations since 2020, alongside a zero-migration reference and simulated P10–P90 ranges.",
      "Townships have only totals for ages 0–14, split down by dynamic shares, and must be read with their evidence grades. The data audit, the model, two corrections and the validation are in the appendix.",
      { note: "All 2026–2030 county and township values are rule-based estimates, not official statistics; school-age means resident children of that age, not enrolment.", title: "What every projected value is" },
    ],
    findings: [
      { id: "results", h: "By 2030 Liaoning will have a third fewer children of primary-school age than in 2025, and not one of its hundred county units escapes.", scene: "ln-classroom" },
      { id: "scenarios", h: "The children who will start school by 2030 are already born; migration cannot change how many there are, only where they go to school.", scene: "ln-cohorts" },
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

export const LAYOUTS: Record<string, Record<Lang, AnalysisLayout>> = {
  "urban-agriculture-cooling": UPA,
  "liaoning-school-age": LN,
};
