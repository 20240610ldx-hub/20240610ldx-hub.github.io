/**
 * Research studies, laid out after the reference's study microsite ("Your thoughts on AI"):
 * a pinned study bar, a typed carousel of key sentences, a counted intro over a dot field,
 * four numbered findings (each with a stacked deck of source excerpts and a figure), and a closing.
 *
 * Every number here comes from the study's final report; the deck quotes are excerpts from it
 * (or from the literature it cites), with their section. Type-level results are provisional.
 */
import type { Lang } from "../i18n/ui";
import { newStudies } from "./studies/city-measures";
import { WATER_SLUG, waterStudy } from "./studies/water-account";
import { smallholder } from "./studies/smallholder";
import { governance } from "./studies/governance";
import { dorm } from "./studies/dorm";
import { sources } from "./studies/sources";
import { technology } from "./studies/technology";
import { politics } from "./studies/politics";
import { institutions } from "./studies/institutions";
import { solarTerms } from "./studies/solar-terms";
import { yangtzeBan } from "./studies/yangtze-ban";
import { firstBend } from "./studies/first-bend";
import { kaifeng } from "./studies/kaifeng";
import { yellowRiverSilt } from "./studies/yellow-river-silt";
import { grainMovesNorth } from "./studies/grain-moves-north";
import { switchboard } from "./studies/switchboard-operators";
import { examinationMobility } from "./studies/examination-mobility";
import { sovietCollapse } from "./studies/soviet-collapse";
import { birthHours } from "./studies/birth-hours";
import { thinningMoney } from "./studies/thinning-money";
import { lostWorks } from "./studies/lost-works";
import { supplyChain } from "./studies/supply-chain";

export type L = Record<Lang, string>;

export interface Evidence {
  quote: L;
  /** where the excerpt comes from: report section or a cited paper */
  source: L;
}

export interface Finding {
  id: string;
  title: L;
  /** source excerpts, shown as a stacked deck */
  deck: Evidence[];
  body: L[];
  /** figure under public/figures/research/<slug>/<name>-<lang>.png; a study without data may
   *  have none, and then the finding is told by its scene alone */
  figure?: { name: string; w: number; h: number; alt: L };
  /** the particle scene drawn for this finding on the overview (scripts/scenes.ts) */
  scene?: string;
  /** the section of the study's analysis that tells this finding in full (its anchor) */
  more?: string;
  /** the view of the study's explore page that holds this finding's data (its hash) */
  explore?: string;
}

/** illustration accents (tokens.css), plus kraft and a deep heather for the dot fields */
export type Tone = "clay" | "olive" | "sky" | "fig" | "kraft" | "heather" | "gray";

export interface DotGroup {
  /** the cluster's name, shown first under it */
  code: L | string;
  /** optional second line */
  label?: L;
  n: number;
  /** the cluster's colour; it carries meaning, explained by the labels or the field's key */
  tone: Tone;
}

/** The research fields, after the reference's research teams: the home lists them all, with a
 *  count, before any study has been written for most of them. */
export type FieldId = "urban" | "geography" | "population" | "rural" | "politics" | "governance" | "sources" | "technology" | "development";
export interface ResearchField {
  id: FieldId;
  branch: "natural" | "social";
  name: L;
  desc: L;
}
export const FIELDS: ResearchField[] = [
  {
    id: "urban",
    branch: "natural",
    name: { zh: "城市与气候", en: "Cities and climate" },
    desc: { zh: "城市的热、节气的早晚、江里的鱼：用观测数据看环境变了多少。", en: "A city's heat, the timing of the seasons, the fish in a river: how far the environment has moved, read from observations." },
  },
  {
    id: "geography",
    branch: "natural",
    name: { zh: "地理与山川", en: "Geography" },
    desc: { zh: "江为什么拐弯，城为什么埋在地下？从山口到探沟，沿着地形和地层找答案。", en: "Why does a river turn? How does a city get buried? Read the evidence from mountain passes to excavation trenches." },
  },
  {
    id: "population",
    branch: "social",
    name: { zh: "人口与社会", en: "Population and society" },
    desc: { zh: "从普查与户籍推算人口的去向，也坐下来听人说自己的日子。", en: "Projects where people go from censuses and registers, and sits down to hear them describe their days." },
  },
  {
    id: "rural",
    branch: "social",
    name: { zh: "农业与乡村", en: "Farming and rural life" },
    desc: { zh: "小农户、土地与数字技术：自上而下的变化到了村里，人们怎样回应。", en: "Smallholders, land and digital tools: how people in the countryside answer change that comes from above." },
  },
  {
    id: "politics",
    branch: "social",
    name: { zh: "国际政治", en: "International politics" },
    desc: { zh: "大国关系与地缘热点的持续观察，每条判断都标明出处与日期。", en: "A running watch on great-power relations and flashpoints, every judgment dated and sourced." },
  },
  {
    id: "governance",
    branch: "social",
    name: { zh: "地方治理", en: "Local governance" },
    desc: { zh: "从一座城市、一份履历和一摞文件里，看地方治理实际怎样运作。", en: "How local government actually works, read from one city, one career and its paperwork." },
  },
  {
    id: "sources",
    branch: "social",
    name: { zh: "信息与溯源", en: "Information and sources" },
    desc: { zh: "开源情报的方法：一条消息从哪里来，经过了谁，路上被改了什么。", en: "Open-source intelligence methods: where a claim came from, who passed it on, and what changed on the way." },
  },
  {
    id: "technology",
    branch: "natural",
    name: { zh: "技术与社会", en: "Technology and society" },
    desc: { zh: "新技术的前景与社会代价，分清已经证实的和只是被期待的。", en: "The prospects and social costs of new technology, separating what has been shown from what is hoped." },
  },
  {
    id: "development",
    branch: "social",
    name: { zh: "制度与发展", en: "Institutions and development" },
    desc: { zh: "把许多国家放在一起比：富裕从哪里来，制度起多大作用，又有多少说不准。", en: "Sets many countries side by side: where wealth comes from, how much institutions do, and how much cannot be told." },
  },
];

/** what each field page says beside the list of fields: the question it asks and how it works */
export const FIELD_NOTES: Record<FieldId, { question: L; approach: L }> = {
  urban: {
    question: { zh: "身边的环境变了多少？哪些变化量得准，哪些还说不准？", en: "How far has the environment around us changed, and which of those changes can be measured with confidence?" },
    approach: { zh: "卫星地表温度、气象站逐日气温与渔获调查；先查清数据是怎么量出来的，再把结论连同它的区间或口径一起给出。", en: "Satellite surface temperature, daily station records and catch surveys; how each was measured is checked first, and every result comes with its interval or its basis." },
  },
  geography: {
    question: { zh: "眼前的山川与城池是怎样变成今天这样的？哪些有证据，哪些还是猜想？", en: "How did this ground come to look as it does, and which parts of the story have evidence behind them?" },
    approach: { zh: "把历来的说法与地形数据、考古记录逐一对照。量一处山口，读一段城墙，都要先弄清尺子的起点。", en: "We check competing accounts against terrain data and excavation records. For a mountain pass or a buried wall, the first question is where the measurement begins." },
  },
  population: {
    question: { zh: "人口往哪里去？学校、医院与岗位要跟着怎样变？", en: "Where are people going, and how must schools, hospitals and jobs follow?" },
    approach: { zh: "普查与户籍数据、队列推算与迁移情景；规则先写下，改动留痕，区间与点值一起发布。", en: "Censuses and registers, cohort projection and migration scenarios; rules written down first, every change logged, ranges published with the point values." },
  },
  rural: {
    question: { zh: "数字技术到了村里，小农户接不接、接到什么程度，又靠什么才接得住？", en: "When digital tools reach the village, do smallholders take them up, how far, and what makes them stick?" },
    approach: { zh: "从文献梳理起步，落到黑土地保护的具体情境里，看小农户的接受与响应，再辨识哪些措施真正有效。", en: "Starting from the literature, then into the concrete setting of black-soil conservation: how smallholders accept and respond, and which measures actually work." },
  },
  politics: {
    question: { zh: "大国之间这一周发生了什么？哪些只是表态，哪些已经落地？", en: "What happened between the great powers this week, and what is talk and what has taken effect?" },
    approach: { zh: "只用可核对的公开来源，逐条标明出处与日期，把已生效的措施与征求意见、表态分开。", en: "Only checkable public sources, each item dated and sourced, with measures in force kept apart from consultations and statements." },
  },
  governance: {
    question: { zh: "地方治理靠什么运转？制度怎样在一座城、一个县里落地，又怎样被改变？", en: "What makes local government run, and how do institutions take hold in a city or a county, and how do they change there?" },
    approach: { zh: "从官员履历、城市建设与公开文件出发，在个案里看制度怎样运行，再放回近现代的长时段里。", en: "Starting from officials' careers, city building and public documents, finding how institutions work in single cases, then setting them in the longer modern history." },
  },
  sources: {
    question: { zh: "一条消息从哪里来？经过了谁，路上被改了什么？", en: "Where did a claim come from, who passed it on, and what changed on the way?" },
    approach: { zh: "来源分级、传播链回溯与版本比对：把一条结论拆回它的每一个出处。", en: "Grading sources, tracing the chain of reposts and comparing versions: taking a conclusion back to every one of its sources." },
  },
  technology: {
    question: { zh: "一项新技术离真正用上还有多远？代价又由谁承担？", en: "How far is a new technology from real use, and who bears its costs?" },
    approach: { zh: "把实验室结果、工程指标与产业数据放在一起对照，分清已经证实的和只是被期待的。", en: "Setting laboratory results, engineering figures and industry data side by side, to separate what is shown from what is hoped." },
  },
  development: {
    question: { zh: "一个国家以后的路，有多少能提前看出来？", en: "How much of a country's road can be told in advance?" },
    approach: { zh: "先写规则和押注，再下载数据；留出一个国家，用其余的去猜它，猜不中的部分照实写出来。", en: "The rule and the bets are written before the data are downloaded; each country is held out and guessed from the rest, and what cannot be guessed is reported as such." },
  },
};
export const fieldPath = (id: FieldId) => `/research/field/${id}`;

export interface Study {
  slug: string;
  field: "natural" | "social";
  /** the research field it is listed under on the home */
  topic: FieldId;
  /** when it was published (YYYY-MM-DD) */
  date: string;
  /** the particle scene that stands for it in lists, on a tile of this tone */
  cover: { scene: string; tone: "peach" | "cactus" | "heather" | "gray" };
  coverLabel?: L;
  title: L;
  /** one line under the title in lists */
  dek: L;
  period: L;
  /** the typed carousel at the top: key sentences and where they come from */
  hero: { text: L; from: L }[];
  /** "In <when>, this study measured <count> <what>. Here is what they said." */
  intro: { before: L; count: string; after: L; tail: L };
  /** unit after each cluster's count in Chinese, e.g. 座 or 个 */
  dots: { caption: L; unit: string; groups: DotGroup[]; key?: { tone: Tone; label: L }[] };
  findings: Finding[];
  /** how the study was done, step by step, with the report's own figures */
  method: { lead: L; steps: MethodStep[] };
  /** what a reader must not over-read */
  caveat: L;
  /** the line over the overview's three ways into the data, after the reference's "N people made
   *  their full interviews available to explore and analyze" */
  avail: { line: L };
  closing: { statement: L; links: { label: L; href: string }[] };
  /** the pages it has, when not all four: a study without a dataset has no explore or download */
  pages?: StudyPage[];
  /** the crowd under the data line: children (the default for social studies) or townsfolk */
  crowd?: "kids" | "folk";
}

/** a figure from the study's own report, shown full width in the methods section */
export interface MethodFigure {
  /** public/figures/research/<slug>/m-<name>-<lang>.webp */
  name: string;
  /** pixel size per language (the English export differs slightly) */
  size: Record<Lang, [number, number]>;
  /** only a Chinese version exists; the English page shows it and says so */
  zhOnly?: boolean;
  alt: L;
  caption: L;
}

export interface MethodStep {
  title: L;
  body: L[];
  figures?: MethodFigure[];
}

const same = (w: number, h: number): Record<Lang, [number, number]> => ({ zh: [w, h], en: [w, h] });

const upaMethod: Study["method"] = {
  lead: {
    zh: "数据从哪里来，一块“城郊农业”怎样界定，降温怎样量，比较怎样做，结果又怎样检验。图都按研究报告重画，指到哪里，读到哪里的数。",
    en: "Where the data came from, how a patch of urban agriculture is defined, how cooling is measured, how the comparisons are made and how the results were checked. The figures are redrawn from the report; point at a mark to read its value.",
  },
  steps: [
    {
      title: { zh: "数据与样本", en: "Data and sample" },
      body: [
        {
          zh: "研究覆盖 103 座地级及以上城市。城郊农业的位置来自一份高德地图兴趣点（POI）快照（2024 年 11—12 月），原始记录 16.6 万条；剔除坐标无效、重复以及按名称明显不是农业用地的条目（市场、餐饮、公司之类）后，留下约 11 万个点。",
          en: "The study covers 103 Chinese cities at prefecture level or above. The locations of urban agriculture come from a snapshot of Amap points of interest (POIs) taken in November–December 2024: 166,000 raw records. After dropping invalid coordinates, duplicates and entries whose names show they are not farmland (markets, restaurants, companies), about 110,000 points remain.",
        },
        {
          zh: "地表温度取自 Landsat 8/9 卫星 2023—2025 年三个夏天（6—8 月）的晴空观测，逐像元取中位数，网格 30 米。要留意，它是卫星上午过境时测得的地面温度，不是气象站报的气温。",
          en: "Surface temperature comes from clear-sky Landsat 8 and 9 observations over three summers (June–August, 2023–2025), taking each pixel's median on a 30 m grid. It is the temperature of the ground when the satellite passes in the morning, not the air temperature a weather station reports.",
        },
        {
          zh: "城市的范围按全球城市边界（GUB 2018）划定：城市核心区之外，再加一圈宽为核心区面积平方根（至多 20 公里）的城郊环带。土地覆盖、水体、温室、人口和气候分区各取公开数据集，全部对齐到各城自己的 30 米网格上。",
          en: "Each city's extent follows the Global Urban Boundaries (GUB 2018): the urban core plus a peri-urban ring as wide as the square root of the core's area, up to 20 km. Land cover, water, greenhouses, population and climate zones come from public datasets, all aligned to each city's own 30 m grid.",
        },
      ],
      figures: [
        {
          name: "workflow",
          size: same(2000, 1297),
          alt: {
            zh: "技术路线图，四列：数据（高德 POI、Landsat 地表温度、土地覆盖与边界、人口与气候）；UPA 类型与斑块（类型规则、斑块生长、样本）；缓冲环与降温指标；分析（RQ1 类型与气候、RQ2 空间布局、RQ3 热暴露与公平性、布设情景与稳健性）。",
            en: "Workflow diagram in four columns: data (Amap POIs, Landsat surface temperature, land cover and boundaries, population and climate); UPA types and patches (typing rules, patch growth, sample); buffer rings and cooling metrics; analysis (RQ1 type by climate, RQ2 layout, RQ3 heat exposure and equity, siting scenarios and robustness).",
          },
          caption: {
            zh: "技术路线：数据 → 类型划分与斑块生长 → 缓冲环与降温指标 → 三个研究问题与稳健性检验。",
            en: "Workflow: data → typology and patch growth → buffer rings and cooling metrics → the three research questions and robustness checks.",
          },
        },
      ],
    },
    {
      title: { zh: "从一个点到一块地", en: "From a point to a patch" },
      body: [
        {
          zh: "POI 只是地图上的一个点，降温却要按面积算。先按名称关键词把每个点分进八种类型：采摘园、休闲农庄、科教基地、设施园艺与苗圃、畜禽养殖、其他生产基地、市民农园和水产养殖。再以点为种子，在周围的农田、林草地和温室上“长”出一块斑块：半径不超过 250 米，与相邻的点就近分界，不足 1 公顷（约一个热红外像元）的不计。",
          en: "A POI is a single point on a map, but cooling has to be measured over an area. Each point is first sorted into one of eight types by keywords in its name: pick-your-own orchards, leisure farms, teaching and demonstration farms, horticulture and nurseries, livestock farms, other production bases, allotments and aquaculture. Then, with the point as a seed, a patch is grown over the surrounding cropland, trees, grass and greenhouses: at most 250 m in radius, split from neighbouring points by whichever is nearer, and dropped if under 1 ha, about one native thermal pixel.",
        },
        {
          zh: "对照组用同一套办法生成：在同一城市、同一分区、周边建成程度相近的地方随机撒下种子，在普通农田上长出“参照农田”；水产养殖则与 50 公顷以下的小水体相比。如此比较的，便是背景相近的两块地，一块做成城郊农业，一块留作普通农田，对周边有何不同。",
          en: "The comparison group is built the same way. Seeds are scattered at random in the same city, the same zone and similarly built-up surroundings, and grown over plain cropland into reference farmland patches; aquaculture is compared with small water bodies under 50 ha. What is compared, then, is two pieces of land in similar settings, one turned into urban agriculture, the other left as ordinary farmland.",
        },
        {
          zh: "分类规则在 450 个分层抽样的点上核对过，总体一致率 86%（κ = 0.84）。不过这些标签由 AI 预填、再经人工核对，并非独立的盲标，所以分类型的结果仍属暂定；“其他生产基地”没有达到预设的精度标准，只描述，不解读。",
          en: "The typing rules were checked on a stratified sample of 450 points, with 86% overall agreement (κ = 0.84). Those labels were pre-filled by an AI assistant and then checked by hand rather than blind-coded independently, so results by type remain provisional; ‘other production bases’ missed the preset accuracy bar and is described but not interpreted.",
        },
      ],
    },
    {
      title: { zh: "降温怎样量", en: "Measuring cooling" },
      body: [
        {
          zh: "围绕每块斑块画 30 米宽的同心环，一直画到 900 米；每个像元只归属离它最近的那块斑块，免得重复计算。主要看环里的建成区像元，因为那是人住的地方。",
          en: "Around each patch, concentric rings 30 m wide are drawn out to 900 m, and every pixel belongs only to the patch nearest it, so nothing is counted twice. The main reading is taken over built-up pixels in those rings, because that is where people live.",
        },
        {
          zh: "主指标是降温强度（LCI）：0—480 米这 16 个环里建成区的平均地表温度，减去斑块自身的温度。它不必拟合曲线，每块斑块都算得出。另用分段回归找出温度不再上升的拐点，得到降温距离、降温面积和受益人口；卫星热红外的实际分辨率约 100 米，这几项距离类指标只作上限报告。",
          en: "The main measure is cooling intensity (LCI): the mean surface temperature of built-up pixels in the 16 rings from 0 to 480 m, minus the patch's own temperature. It needs no curve fitting and exists for every patch. A segmented regression also finds where temperature stops rising, which gives the cooling distance, area and population reached; since Landsat's thermal band really resolves about 100 m, these distance measures are reported as upper bounds.",
        },
        {
          zh: "Landsat 的地表温度产品，在缺少发射率数据的地方有位置固定的空洞。空洞本身及其外侧 100 米（一个原生热红外像元）都不参与分析，剖面遇到它即截断。",
          en: "Landsat's surface-temperature product has fixed holes wherever emissivity data are missing. The holes and a 100 m strip around them, one native thermal pixel, are left out, and a profile stops where it meets one.",
        },
      ],
      figures: [
        {
          name: "ring",
          size: { zh: [1895, 976], en: [1899, 971] },
          alt: {
            zh: "两联图。a：一块斑块周围的 30 米同心环，颜色由近到远渐浅，相邻斑块灰色。b：各环建成区平均地表温度随距离上升，分段拟合在约 195 米处转平，标出降温距离 CD、降温强度 LCI = 2.1 K、拐点强度 LCI_tp = 2.6 K 与降温面积。",
            en: "Two panels. a: 30 m rings around one patch, shading lighter with distance, neighbouring patches in grey. b: mean built-up surface temperature by ring rising with distance; the segmented fit levels off near 195 m, marking cooling distance CD, cooling intensity LCI = 2.1 K, turning-point intensity LCI_tp = 2.6 K and cooling area.",
          },
          caption: {
            zh: "示例：一块 5 公顷的采摘园。a 30 米同心环，每个像元只归属最近的斑块；b 各环建成区的平均地表温度、分段拟合、降温距离与降温强度。数值仅为单个斑块的示例。",
            en: "Example: a 5 ha pick-your-own orchard. a, 30 m rings, each pixel assigned to its nearest patch; b, mean built-up surface temperature by ring, the segmented fit, cooling distance and cooling intensity. The numbers describe this one patch only.",
          },
        },
        {
          name: "absolute",
          size: { zh: [1527, 1287], en: [1525, 1316] },
          alt: {
            zh: "热图：各类型（行）在五个气候组（列）中对建成区的平均降温强度，0—480 米。陆地型 UPA 多在 1.1 到 2.4 K，普通农田 2.0 到 2.9 K；水产养殖 3.9 到 5.3 K，小水体 4.7 到 6.0 K。",
            en: "Heat map: mean built-up cooling intensity, 0–480 m, by type (rows) and climate group (columns). Land-based types mostly 1.1–2.4 K, ordinary farmland 2.0–2.9 K; aquaculture 3.9–5.3 K, small water bodies 4.7–6.0 K.",
          },
          caption: {
            zh: "各类型对建成区的绝对降温（K）。城郊农业确实在为周边降温，只是多数不及普通农田。",
            en: "Absolute cooling of built-up surroundings (K). Urban agriculture does cool its surroundings, but mostly less than ordinary farmland.",
          },
        },
      ],
    },
    {
      title: { zh: "比较怎样做", en: "Making the comparisons" },
      body: [
        {
          zh: "每种类型都在城市内部与参照农田比：斑块层面的线性模型，控制斑块面积、周边 990 米窗口内的建成区比例、高程与所在分区，加城市固定效应，标准误按城市聚类。模型分别在全部城市和每个气候组内估计，另用混合模型，允许效应随城市变化，看它在城市之间相差多少。",
          en: "Each type is compared with reference farmland within the same city: a patch-level linear model that controls for patch area, the built-up share of the surrounding 990 m window, elevation and zone, with city fixed effects and standard errors clustered by city. It is estimated for all cities together and for each climate group, and a mixed model with city-varying effects shows how much the gap differs between cities.",
        },
        {
          zh: "布局的作用分两步看。先把降温强度对标准化后的布局变量做回归，如斑块的植被、周边建成区比例、到城市核心的距离；再训练随机森林，并按“整城留出”的五折交叉验证检验它对没见过的城市能预测几分（留城 R² = 0.24），用 SHAP 值看各变量的贡献。",
          en: "Layout is examined in two steps. First, cooling intensity is regressed on standardised layout variables such as patch greenness, the built-up share around it and its distance to the urban core. Then a random forest is trained and tested on whole cities held out in five folds, to see how much it can predict about cities it has never seen (held-out R² = 0.24), with SHAP values showing what each variable contributes.",
        },
      ],
      figures: [
        {
          name: "contrast",
          size: { zh: [2000, 1151], en: [2000, 1075] },
          alt: {
            zh: "三联系数图，八种类型各一行。a 全部地表的降温强度差、b 建成区的降温强度差：合并估计（黑色菱形）全在零的左侧，水产养殖最接近零。c 斑块自身温度差：多数在零的右侧。彩点为五个气候组的估计及 95% 置信区间。",
            en: "Three coefficient panels, one row per type. a, difference in cooling intensity over all land; b, over built-up land: the pooled estimates (black diamonds) all sit left of zero, aquaculture closest to it. c, difference in patch temperature: mostly right of zero. Coloured dots are the five climate groups with 95% confidence intervals.",
          },
          caption: {
            zh: "各类型与普通农田（水产养殖与小水体）之差：a 全部地表的降温强度，b 建成区的降温强度，c 斑块自身温度。菱形为 103 城合并估计，彩点为各气候组，横线为 95% 置信区间。",
            en: "Each type minus ordinary farmland (aquaculture minus small water bodies): a, cooling intensity over all land; b, over built-up land; c, patch temperature. Diamonds, all 103 cities; coloured dots, climate groups; bars, 95% confidence intervals.",
          },
        },
        {
          name: "layout",
          size: { zh: [2000, 1182], en: [2000, 1120] },
          alt: {
            zh: "两联图。a：布局变量每变化一个标准差对建成区降温强度的效应，斑块 NDVI 最大（约 +0.8 K），990 米窗口内建成区比例其次（约 +0.5 K），到城市核心区的距离为负。b：随机森林各变量的平均 |SHAP|，NDVI、建成区比例和到核心区距离居前。",
            en: "Two panels. a: effect on built-up cooling intensity per standard deviation of each layout variable; patch NDVI largest (about +0.8 K), built-up share within 990 m next (about +0.5 K), distance to the urban core negative. b: mean |SHAP| in the random forest, led by NDVI, built-up share and distance to the core.",
          },
          caption: {
            zh: "a 布局变量每变化一个标准差，对建成区降温强度的效应；b 随机森林中各变量的平均 |SHAP|。植被更好、紧邻建成区的斑块降温更强。",
            en: "a, effect on built-up cooling intensity per standard deviation of each layout variable; b, mean |SHAP| in the random forest. Greener patches next to built-up land cool more.",
          },
        },
      ],
    },
    {
      title: { zh: "对谁有用", en: "Who benefits" },
      body: [
        {
          zh: "这一步以城市为单位。把人口（GHS-POP 2025）分配到 30 米的建成区像元上，每个像元的“热超额”是它的地表温度高出本市普通农田中位温度的部分。然后算两种反事实：一是去掉城郊农业的降温，二是把城郊农业统统换成普通农田，看人口加权的热超额，以及它的基尼系数、泰尔指数和对 65 岁以上人口比重的集中指数如何变化。",
          en: "Here the unit is the city. Population (GHS-POP 2025) is spread over built-up 30 m pixels, and each pixel's heat excess is how far its surface temperature sits above the city's median farmland temperature. Two counterfactuals follow: remove the cooling urban agriculture provides, or turn all of it into plain farmland, and see how population-weighted heat excess changes, along with its Gini and Theil indices and its concentration on places with more residents aged 65 and over.",
        },
        {
          zh: "选址情景把每块陆地型斑块按原面积挪到新位置，降温曲线不变，只改位置：“热点绿化”放在未建成、植被稀疏的地块上；“农田转化”放在农田上，同时扣去被占农田原有的降温。斑块按降温能力由大到小，逐块放到能为最多热暴露人口降温的地方。",
          en: "The siting scenarios move each land-based patch, at its original size, to a new site with the same cooling curve, so only location changes. ‘Hot-spot greening’ places it on unbuilt, sparsely vegetated land; ‘farmland conversion’ places it on cropland and takes away the cooling that cropland used to give. Patches are placed one by one, strongest coolers first, wherever they cool the most heat-exposed people.",
        },
      ],
      figures: [
        {
          name: "exposure",
          size: { zh: [2000, 1649], en: [2000, 1640] },
          alt: {
            zh: "四联图，每点一座城市。a 被城郊农业降温至少 0.1 K 的建成区人口比例，各气候组中位数约 1% 到 1.7%。b 去掉城郊农业降温后，人口加权热超额上升约 0.01 到 0.025 K；换成普通农田则几乎不变。c 热超额基尼系数的变化在千分之几以内。d 各类型提供的降温量，休闲农庄和采摘园最多。",
            en: "Four panels, one dot per city. a, share of built-up residents cooled by at least 0.1 K, climate-group medians about 1% to 1.7%. b, removing urban agriculture's cooling raises population-weighted heat excess by about 0.01–0.025 K; swapping it for farmland barely changes it. c, change in the Gini coefficient of heat excess, within a few thousandths. d, cooling supplied by type, led by leisure farms and pick-your-own orchards.",
          },
          caption: {
            zh: "a 受益居民的比例；b 两种反事实下人口加权热超额的变化；c 热超额不平等程度的变化；d 各类型提供的降温量（百万人·K）。",
            en: "a, share of residents who benefit; b, change in population-weighted heat excess under the two counterfactuals; c, change in the inequality of heat excess; d, cooling supplied by each type (million person-K).",
          },
        },
        {
          name: "siting",
          size: { zh: [2000, 952], en: [2000, 945] },
          alt: {
            zh: "两联图。c 各气候组人口加权热超额的变化（对称对数轴）：热点绿化的城市中位数多在零以下，农田转化多在零以上。d 各城降温至少 0.1 K 的人口比例：情景基线 4.1%，热点绿化 4.6%，农田转化 6.8%（中位数）；三者都按各类型的期望曲线推算，与按斑块各自曲线算出的 1.63% 口径不同。",
            en: "Two panels. c, change in population-weighted heat excess by climate group (symmetric log axis): hot-spot greening medians mostly below zero, farmland conversion mostly above. d, share of residents cooled by at least 0.1 K per city: 4.1% in the scenarios' baseline, 4.6% under hot-spot greening, 6.8% under farmland conversion (medians); all three use each type's expected curve and do not compare with the 1.63% computed from every patch's own.",
          },
          caption: {
            zh: "选址情景（原图的地图两联未收录）：c 各气候组热超额的变化；d 各城受益人口比例。",
            en: "Siting scenarios (the original's two map panels are left out): c, change in heat excess by climate group; d, share of residents cooled in each city.",
          },
        },
      ],
    },
    {
      title: { zh: "结果怎样检验", en: "Checking the results" },
      body: [
        {
          zh: "结论要经得起换个算法。敏感性分析换过对照（全部植被代替农田）、水体的定义、温度空洞的处理、城市边界（GUB 2025）、气候分组的口径，以及降温距离的估计方法和拟合范围。",
          en: "A conclusion has to survive being computed another way. The sensitivity analyses swap the reference (all vegetation instead of farmland), the definition of water, the handling of temperature holes, the city boundary (GUB 2025), the climate grouping, and the method and range used to estimate cooling distance.",
        },
        {
          zh: "干旱区与超大城市分别只有 9 座和 7 座。城市这样少，常规的聚类标准误便不可靠，所以这类分组比较同时报告聚类稳健、随机化推断和野聚类自助法三种结果，三者一致才算稳健。",
          en: "There are only 9 arid cities and 7 megacities. With so few, ordinary clustered standard errors cannot be trusted, so these group comparisons report three kinds of inference side by side: cluster-robust, randomisation and wild cluster bootstrap. Only results on which all three agree count as robust.",
        },
        {
          zh: "所有随机步骤都固定种子 42，同样的输入必须得出逐字节相同的输出；每个结果至少独立算两遍，两遍不一致就算第三遍，取相符的一次。",
          en: "Every random step uses seed 42, so the same inputs must give byte-identical outputs; every result was computed at least twice, and where two runs disagreed a third decided.",
        },
      ],
      figures: [
        {
          name: "groups",
          size: { zh: [2000, 2329], en: [2000, 2205] },
          alt: {
            zh: "分组检验的多联图。上两排：干旱区、超大城市、超大加特大城市与其余城市相比的交互项，分建成区降温强度和斑块温度两组，每项并列三种推断的置信区间和 p 值，多数区间跨过零。下排：各气候组普通农田与城郊农业的城市中位降温强度，以及二者之差。",
            en: "Group tests, several panels. Top two rows: interaction terms for arid cities, megacities, and megacities plus very large cities against the rest, for built-up cooling intensity and for patch temperature, each with confidence intervals and p-values from three kinds of inference; most intervals cross zero. Bottom row: city-median cooling intensity of farmland and urban agriculture by climate group, and their difference.",
          },
          caption: {
            zh: "分组检验：干旱区、超大城市与其余城市之差，三种推断并列；下排为各气候组的绝对降温及其差值。",
            en: "Group tests: arid cities and megacities against the rest, with three kinds of inference side by side; bottom row, absolute cooling by climate group and the gap.",
          },
        },
      ],
    },
  ],
};

const upa: Study = {
  slug: "urban-agriculture-cooling",
  field: "natural",
  topic: "urban",
  date: "2026-12-19",
  cover: { scene: "upa-farmland", tone: "cactus" },
  title: { zh: "城郊农业的降温服务", en: "The cooling services of urban agriculture" },
  dek: {
    zh: "103 座中国城市、44,612 块农业斑块、三个夏天的卫星地表温度：城郊农业能为城市降多少温，又为谁降温。",
    en: "103 Chinese cities, 44,612 farm patches and three summers of satellite surface temperature: how much urban agriculture cools a city, and for whom.",
  },
  period: { zh: "2026 年", en: "2026" },
  hero: [
    {
      text: { zh: "每一种陆地型城郊农业，对周边的降温都不如普通农田。", en: "Every land-based type of urban agriculture cooled its surroundings less than ordinary farmland did." },
      from: { zh: "发现 01 · 103 座城市", en: "Finding 01 · 103 cities" },
    },
    {
      text: { zh: "斑块自己凉不凉，和它能不能让周边凉下来，是两回事。", en: "Whether a patch is cool itself and whether it cools its neighbours are two different questions." },
      from: { zh: "发现 02 · 斑块温度", en: "Finding 02 · Patch temperature" },
    },
    {
      text: { zh: "换一个气候，城郊农业与农田的差距可以相差四倍。", en: "In a different climate, the gap between urban agriculture and farmland can change fourfold." },
      from: { zh: "发现 03 · 五个气候组", en: "Finding 03 · Five climate groups" },
    },
    {
      text: { zh: "在眼下的规模和位置上，它只为 1.63% 的城市居民降温 0.1 K 以上。", en: "At its current size and location, it cools only 1.63% of city residents by 0.1 K or more." },
      from: { zh: "发现 04 · 热暴露", en: "Finding 04 · Heat exposure" },
    },
    {
      text: { zh: "把农田改成农园，城市反而更热了。", en: "Turn farmland into urban agriculture, and the city gets warmer, not cooler." },
      from: { zh: "发现 04 · 选址情景", en: "Finding 04 · Siting scenarios" },
    },
  ],
  intro: {
    before: { zh: "2023—2025 年的三个夏天里，这项研究在 103 座中国城市测量了", en: "Across three summers, 2023 to 2025, this study measured" },
    count: "44,612",
    after: { zh: "块城郊农业的地表温度与降温范围。", en: "patches of urban and peri-urban agriculture in 103 Chinese cities." },
    tail: { zh: "下面是它们告诉我们的。", en: "Here is what they showed." },
  },
  dots: {
    caption: {
      zh: "每个点是一座城市，按柯本气候组归堆。城郊农业与农田之间的差距，随气候而变。",
      en: "Each dot is a city, grouped by Köppen climate. The gap between urban agriculture and farmland varies with climate.",
    },
    unit: "座",
    groups: [
      { code: "Cfa", label: { zh: "湿润亚热带", en: "Humid subtropical" }, n: 38, tone: "olive" },
      { code: "Cw", label: { zh: "冬干温和", en: "Dry-winter temperate" }, n: 25, tone: "sky" },
      { code: "Dwa", label: { zh: "冬干炎夏", en: "Dry-winter, hot summer" }, n: 24, tone: "clay" },
      { code: "B", label: { zh: "干旱半干旱", en: "Arid and semi-arid" }, n: 9, tone: "kraft" },
      { code: "Dwb/c", label: { zh: "冬干凉夏", en: "Dry-winter, cool summer" }, n: 6, tone: "heather" },
      { code: "Am", label: { zh: "热带季风", en: "Tropical monsoon" }, n: 1, tone: "fig" },
    ],
  },
  findings: [
    {
      id: "weaker-than-farmland",
      more: "rq1",
      scene: "upa-farmland",
      title: {
        zh: "每一种陆地型城郊农业，对周边的降温都弱于普通农田",
        en: "Every land-based type of urban agriculture cooled its surroundings less than ordinary farmland",
      },
      deck: [
        {
          quote: { zh: "相对普通农田，每一种陆地型 UPA 对周边的降温都更弱。", en: "Relative to ordinary farmland, every land-based type of UPA cooled its surroundings less." },
          source: { zh: "核心报告 · 3.2 节", en: "Final report · §3.2" },
        },
        {
          quote: { zh: "按位置把毗邻农田一并计入，可能高估 UPA 经营主体本身的降温贡献。", en: "Counting the farmland next door by location may overstate how much the UPA operation itself cools." },
          source: { zh: "核心报告 · 结论 1", en: "Final report · Conclusion 1" },
        },
        {
          quote: { zh: "全球约 60% 的农田相对于相邻的自然生态系统使地表增暖。", en: "About 60% of the world's cropland warms the surface relative to the natural ecosystems next to it." },
          source: { zh: "Chen et al., 2024 · 转引自 1.2 节", en: "Chen et al., 2024 · cited in §1.2" },
        },
      ],
      body: [
        {
          zh: "研究把城郊农业按经营方式分成八类：采摘园、休闲农庄、科教基地、设施园艺与苗圃、畜禽养殖、其他生产基地、市民农园和水产养殖。每一块斑块都拿来和同一座城市、同一背景下的普通农田相比，看它对四周 480 米地表的降温强度差多少。",
          en: "The study sorted urban agriculture into eight types by how it is run: pick-your-own orchards, leisure farms, teaching and demonstration farms, horticulture and nurseries, livestock farms, other production bases, allotments and aquaculture. Each patch was compared with ordinary farmland in the same city and setting, by its cooling intensity over the ground within 480 metres.",
        },
        {
          zh: "结果没有一类胜出。六种主要陆地型的降温都比农田弱 0.42 到 0.69 K，科教基地与设施园艺差得最多，休闲农庄与畜禽养殖差得最少；加上市民农园，七个差值的置信区间全都不含零。水产养殖与小水体相比，则看不出差别。",
          en: "No type came out ahead. The six main land-based types cooled 0.42 to 0.69 K less than farmland, with teaching farms and horticulture furthest behind and leisure farms and livestock farms closest; with allotments added, none of the seven confidence intervals includes zero. Aquaculture was indistinguishable from small water bodies.",
        },
        {
          zh: "城郊农业仍有降温作用；只是拿它去替代农田，降温会减少。对规划而言，该比的是它在城市边缘所替代的那块地，跟建成区比意义不大。",
          en: "Urban agriculture still cools. But put it in place of farmland, and there is less cooling. For planning, the comparison that matters is with the land it replaces at the city's edge.",
        },
      ],
      figure: {
        name: "contrast",
        w: 1120,
        h: 800,
        alt: {
          zh: "点与误差线图：八类城郊农业相对参照的全地表降温差值（K）。科教基地与设施园艺约为 −0.69，采摘园 −0.56，其他生产基地 −0.49，休闲农庄与畜禽养殖约 −0.43，市民农园 −0.42，误差线都在零以下；水产养殖相对小水体为 −0.11，误差线跨过零。",
          en: "Dot and error-bar chart of the all-surface cooling difference (K) of eight types against their reference. Teaching farms and horticulture are about −0.69, pick-your-own −0.56, other production −0.49, leisure and livestock about −0.43, allotments −0.42, all with error bars below zero; aquaculture against small water bodies is −0.11, with an error bar crossing zero.",
        },
      },
    },
    {
      id: "patch-vs-surroundings",
      more: "rq1",
      scene: "upa-patch",
      title: {
        zh: "斑块自己凉不凉，和它让周边凉不凉，是两回事",
        en: "Whether a patch is cool and whether it cools its neighbours are different things",
      },
      deck: [
        {
          quote: { zh: "斑块自身温度与周边降温是两个不同的维度。", en: "A patch's own temperature and the cooling around it are two different dimensions." },
          source: { zh: "核心报告 · 结论 2", en: "Final report · Conclusion 2" },
        },
        {
          quote: { zh: "PICK、EDU、HORT 和 LIVE 的斑块比农田更热，LEIS 的斑块更凉；地表组成只能解释一部分差异。", en: "Pick-your-own, teaching, horticulture and livestock patches were warmer than farmland and leisure-farm patches cooler; surface composition explains only part of the difference." },
          source: { zh: "核心报告 · 结论 2", en: "Final report · Conclusion 2" },
        },
        {
          quote: { zh: "与降尺度到 10 m 的 LST 相比，30 m LST 会高估降温距离、降温面积和降温效率，小公园被高估得最明显。", en: "Compared with LST downscaled to 10 m, 30 m LST overestimates cooling distance, area and efficiency, most of all for small parks." },
          source: { zh: "Yang et al., 2025 · 转引自 1.1 节", en: "Yang et al., 2025 · cited in §1.1" },
        },
      ],
      body: [
        {
          zh: "降温有两种量法。一种看斑块本身：它的地表比旁边的农田凉还是热。另一种看周边：四周的地表比它热多少，差得越多，降温强度越大。直觉上两者该一致，数据却不这么说。",
          en: "Cooling can be measured two ways. One looks at the patch itself: is its surface cooler or warmer than farmland nearby? The other looks around it: how much hotter is the ground next to it than the patch? The wider that gap, the stronger its cooling intensity. Intuition says the two should agree. The data says otherwise.",
        },
        {
          zh: "采摘园、科教基地、设施园艺和畜禽养殖的斑块，本身比农田热 0.25 到 0.51 K；休闲农庄的斑块反而凉 0.43 K。可休闲农庄对周边的降温照样不如农田。把植被、乔木、温室和水体的比例都放进模型，差距缩小了，但没有消失。",
          en: "Pick-your-own, teaching, horticulture and livestock patches ran 0.25 to 0.51 K warmer than farmland, while leisure-farm patches ran 0.43 K cooler. Yet leisure farms still cooled their surroundings less than farmland. Adding vegetation, tree, greenhouse and water cover to the model narrowed the gaps without closing them.",
        },
        {
          zh: "从绝对量看，普通农田的降温强度（周边建成区比它热多少）中位数是 2.60 K，各类城郊农业在 1.62 到 2.12 K 之间。用 30 米分辨率的卫星测降温距离，本身会偏高，所以这里报告的距离只能当上界。",
          en: "In absolute terms, the median cooling intensity of ordinary farmland, that is, how much hotter the built-up land around it is, was 2.60 K, against 1.62 to 2.12 K for the types of urban agriculture. Measuring cooling distance from 30-metre satellite pixels tends to run high, so the distances reported here are upper bounds.",
        },
      ],
      figure: {
        name: "patch",
        w: 1120,
        h: 800,
        alt: {
          zh: "散点图：横轴为斑块自身温度差（K），纵轴为周边降温差（K），每点一类城郊农业。休闲农庄在左上方（斑块更凉，但周边降温仍弱于农田），科教基地与设施园艺在右下方（斑块更热，周边降温最弱）。",
          en: "Scatter plot: patch temperature difference (K) on the x-axis, surrounding-cooling difference (K) on the y-axis, one dot per type. Leisure farms sit upper left (cooler patch, but still weaker cooling than farmland); teaching farms and horticulture sit lower right (warmer patch, weakest cooling).",
        },
      },
    },
    {
      id: "climate-and-layout",
      more: "rq2",
      scene: "upa-climate",
      title: {
        zh: "差距随气候而变，布局比类型更要紧",
        en: "The gap shifts with climate, and layout matters more than type",
      },
      deck: [
        {
          quote: { zh: "UPA 与农田的差距随气候而变，在 Cw 最小，在 Cfa 和 Dwa 较大。", en: "The gap between UPA and farmland varies with climate: smallest in Cw, larger in Cfa and Dwa." },
          source: { zh: "核心报告 · 结论 3", en: "Final report · Conclusion 3" },
        },
        {
          quote: { zh: "斑块的植被状况和与建成区的邻接程度是影响建成区降温的最主要布局因素；控制布局之后，类型本身的贡献很小。", en: "A patch's vegetation and how closely it adjoins built-up land are the main layout factors; once layout is controlled, type itself contributes little." },
          source: { zh: "核心报告 · 结论 4", en: "Final report · Conclusion 4" },
        },
        {
          quote: { zh: "灌溉使中国白天 LST 平均降低约 1 K，在干旱区的生长季降低超过 6 K，在湿润区则几乎没有影响。", en: "Irrigation lowers daytime LST in China by about 1 K on average, by more than 6 K in the growing season in arid regions, and hardly at all in humid ones." },
          source: { zh: "Yang et al., 2020 · 转引自 1.2 节", en: "Yang et al., 2020 · cited in §1.2" },
        },
      ],
      body: [
        {
          zh: "把六种陆地型合起来看，城郊农业与农田之间的差距，在冬干温和的 Cw 气候区最小，只有 0.10 K，置信区间跨过了零；在湿润亚热带的 Cfa 与冬干炎夏的 Dwa，都扩大到 0.43 K。换一个气候，差距能差出四倍。",
          en: "Pooling the six land-based types, the gap between urban agriculture and farmland was smallest in the dry-winter temperate Cw zone, just 0.10 K with a confidence interval spanning zero, and widened to 0.43 K in both the humid subtropical Cfa and the hot-summer Dwa zones. In another climate, the gap can be four times larger.",
        },
        {
          zh: "再往下问：是什么让一块斑块降温更多？答案主要不在类型，而在布局。斑块的植被越茂盛、与建成区挨得越近、面积越大、水面越多，降温越强；温室越多、形状越破碎、离城市核心越远，降温越弱。控制了这些布局因素，各类型之间的差别就很小了。",
          en: "The next question is what makes one patch cool more than another. The answer lies mostly in layout, not type. Greener, larger patches with more water, set closer to built-up land, cooled more; more greenhouse cover, more ragged shapes and greater distance from the city core cooled less. Once layout is controlled, the differences between types are small.",
        },
        {
          zh: "干旱区与冬干凉夏区只有 9 座和 6 座城市，区间很宽，这里不下定论。",
          en: "The arid and cool-summer groups contain only 9 and 6 cities, and their intervals are wide; no conclusion is drawn for them.",
        },
      ],
      figure: {
        name: "climate",
        w: 1120,
        h: 800,
        alt: {
          zh: "点与误差线图：五个柯本气候组中，城郊农业相对农田的建成区降温差值（K）。Cw 为 −0.10，误差线跨过零；Cfa 与 Dwa 均为 −0.43；B 为 −0.57、Dwb/c 为 −0.37，误差线很宽。",
          en: "Dot and error-bar chart: the built-up cooling difference (K) of urban agriculture against farmland in five Köppen groups. Cw is −0.10 with an error bar crossing zero; Cfa and Dwa are both −0.43; B is −0.57 and Dwb/c −0.37, with wide error bars.",
        },
      },
    },
    {
      id: "who-gets-cooled",
      more: "rq3",
      scene: "upa-people",
      title: {
        zh: "眼下它只为极少数人降温；挪到热点旁的能多降四成，拿农田来换却适得其反",
        en: "Today it cools very few people; patches moved to hot spots cool 40% more, but trading farmland for it backfires",
      },
      deck: [
        {
          quote: { zh: "在目前的规模和位置下，UPA 只为 1.63% 的城市居民（城市中位数）带来 ≥ 0.1 K 的降温，并略微扩大了热超额的不均。", en: "At its current size and location, UPA brings 0.1 K or more of cooling to only 1.63% of city residents (city median), and slightly widens inequality in excess heat." },
          source: { zh: "核心报告 · 结论 5", en: "Final report · Conclusion 5" },
        },
        {
          quote: { zh: "热点绿化可使被迁移斑块的降温量提高到 1.41 倍，但可行用地有限；以农田换 UPA 则适得其反。", en: "Siting patches next to hot spots raises the cooling of the moved patches 1.41-fold, but feasible land is limited; replacing farmland with UPA backfires." },
          source: { zh: "核心报告 · 结论 5", en: "Final report · Conclusion 5" },
        },
        {
          quote: { zh: "多城市分析显示，低收入社区承受的城市热暴露不成比例地更高。", en: "Multi-city analyses show that low-income neighbourhoods bear a disproportionate share of urban heat." },
          source: { zh: "Chakraborty et al., 2019 · 转引自 1.2 节", en: "Chakraborty et al., 2019 · cited in §1.2" },
        },
      ],
      body: [
        {
          zh: "降温落在谁身上，是另一个问题。在中位数城市里，城郊农业只让 1.63% 的居民凉下来 0.1 K 以上。去掉它的降温，人口加权的地表温度只升高 0.019 K；而因为受益的人太少，热超额的不均反倒被它略微拉大了。",
          en: "Who the cooling reaches is a separate question. In the median city, urban agriculture cooled only 1.63% of residents by 0.1 K or more. Removing its cooling raises population-weighted surface temperature by just 0.019 K, and because so few people benefit, it slightly widens the unevenness of excess heat.",
        },
        {
          zh: "研究于是做了两个情景。其一，把斑块挪到最热的建成区旁边：可行的新址只够 45% 的斑块，被挪动的斑块降温量是原来的 1.41 倍，更多人受益，不均也缩小了。其二，把城市边缘的农田改成城郊农业：新址上的降温看似多了，可农田原有的降温一并丢了，中位数城市反而变热。",
          en: "So the study ran two scenarios. In one, patches move next to the hottest built-up land: feasible new sites exist for only 45% of them, the moved patches deliver 1.41 times their observed cooling, more people benefit and the unevenness narrows. In the other, farmland at the city's edge is converted to urban agriculture: the new sites seem to cool more, but the farmland's own cooling is lost, and the median city ends up warmer.",
        },
        {
          zh: "结论因此很朴素：城郊农业适合作为城市边缘蓝绿基础设施的补充，按类型与气候分别布局，而不是拿来替代农田。",
          en: "The conclusion is plain: urban agriculture works as a complement to the blue-green infrastructure at a city's edge, laid out by type and climate, not as a replacement for farmland.",
        },
      ],
      figure: {
        name: "siting",
        w: 1120,
        h: 800,
        alt: {
          zh: "条形图：各情景下降温量（人·K）与观测值之比。观测为 1.00；热点绿化中被迁移的斑块为 1.41，全部城郊农业为 1.26；农田转化中被迁移的斑块为 3.31，但扣除失去的农田降温后净值为 0.74，低于观测。",
          en: "Bar chart: cooling (person-K) in each scenario as a ratio of the observed amount. Observed is 1.00; under hot-spot siting the moved patches reach 1.41 and all patches 1.26; under farmland conversion the moved patches reach 3.31, but net of the farmland cooling lost the ratio is 0.74, below observed.",
        },
      },
    },
  ],
  method: upaMethod,
  avail: {
    line: {
      zh: "44,612 块斑块的汇总结果，都可以按类型和气候逐一查看、下载和复核。",
      en: "The results for all 44,612 patches are here to explore by type and climate, to download and to check.",
    },
  },
  caveat: {
    zh: "类型的判定规则只做过样本内、AI 辅助的核验，尚未经过独立盲标；凡按类型给出的结论，都是暂定的。地表温度不等于气温，这里说的都是地表降温。",
    en: "The type rules have only been checked in-sample with AI-assisted labels, not by independent blind annotation, so every type-level result is provisional. Surface temperature is not air temperature; all cooling here is surface cooling.",
  },
  closing: {
    statement: {
      zh: "103 座城市、八类农业、两种情景：城郊农业能补充城市边缘的降温，替代不了农田。",
      en: "103 cities, eight kinds of farm, two scenarios: urban agriculture can add to the cooling at a city's edge, but it cannot replace farmland.",
    },
    links: [],
  },
};


// tone by what migration does to the city's primary-age population, 2025–2030 (table D):
// olive adds children; kraft takes away under 3 points; clay takes away 3 points or more
const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });

const lnMethod: Study["method"] = {
  lead: {
    zh: "用了哪些数据，模型怎样搭，情景怎样定，结果又经过哪些检验。图都按研究报告重画，指到哪里，读到哪里的数。",
    en: "The data, how the model is built, how the scenarios were set and how the results were checked. The figures are redrawn from the report; point at a mark to read its value.",
  },
  steps: [
    {
      title: { zh: "数据与单元", en: "Data and units" },
      body: [
        {
          zh: "起点是第六、七次人口普查的县级分年龄、分性别人口，以及《辽宁省人口普查年鉴—2020》的全省单岁年龄表。县级水平用 2024 年各县区常住人口的抽样测算校准，全省总量受 2021—2025 年统计公报的年末人口、出生和死亡约束。教育统计里的在校生人数不参与任何校准，只留作独立对照。",
          en: "The starting point is county population by age and sex from the 2010 and 2020 censuses, and the provincial single-year age table in the Liaoning 2020 census yearbook. County levels are calibrated to the 2024 sample estimates of resident population, and provincial totals are held to the year-end population, births and deaths in the 2021–2025 statistical bulletins. School enrolment figures play no part in any calibration; they are kept back as an independent check.",
        },
        {
          zh: "为使两次普查可比，县级单元按代码映射为 100 个稳定单元，如辽中县对应辽中区、东陵区对应浑南区。每个数都标明数据状态，分五档：官方直接观测、官方抽样测算、官方宏观约束、规则估计、不可识别；2026 年以后的数全属规则估计。",
          en: "To compare the two censuses, county units are mapped by code onto 100 stable units: Liaozhong County to Liaozhong District, Dongling District to Hunnan District, and so on. Every number carries one of five data states: official observation, official sample estimate, official macro constraint, rule-based estimate, or not identifiable. Everything after 2025 is a rule-based estimate.",
        },
      ],
    },
    {
      title: { zh: "模型怎样搭", en: "Building the model" },
      body: [
        {
          zh: "模型分三层：上层给总量，下层分年龄，层与层严格闭合。第一层推县级总人口：用 2010→2020 年各县五岁组的队列变动比往前推（Hamilton–Perry 法），再以 2024 年测算做经验贝叶斯收缩校准。第二层是全省的人口平衡式：今年年末人口 = 去年年末人口 + 出生 − 死亡 + 净迁移。",
          en: "The model has three layers: the upper ones set totals, the lower one splits them by age, and the layers close exactly on each other. The first projects each county's total population forward with cohort change ratios by five-year age group from 2010 to 2020 (the Hamilton–Perry method), calibrated to the 2024 estimates by empirical Bayes shrinkage. The second is the provincial balancing equation: this year-end's population equals last year-end's, plus births, minus deaths, plus net migration.",
        },
        {
          zh: "第三层是单岁的队列要素模型：每过一年，每一岁的人长大一岁，按生命表扣去死亡，再按迁移的年龄形状（Rogers–Castro 模型）加减迁移，最后用牛顿迭代使各县总量恰好等于第一层给出的数。小学（6—11 岁）、初中（12—14 岁）由单岁结果直接加总，地市与全省都是县级之和。",
          en: "The third is a single-year cohort-component model. Each year everyone grows a year older, deaths come off by life table, migration is added or removed by an age schedule (the Rogers–Castro model), and a Newton iteration makes each county's total match the first layer exactly. Primary (6–11) and lower-secondary (12–14) numbers are summed straight from single years, and cities and the province are sums of counties.",
        },
      ],
    },
    {
      title: { zh: "情景怎样定", en: "Setting the scenarios" },
      body: [
        {
          zh: "三个情景只在迁移上分开，因为 2030 年以前要上学的孩子都已出生，生育和死亡的情景几乎影响不到学龄人口。全省年净迁移用人口平衡式从公报反推：2022—2025 年依次为 −11.5、+8.6、−4.9、+4.5 万人，其中 2023、2025 两年与公报直接公布的数字完全一致。",
          en: "The scenarios differ only in migration, because every child of school age before 2030 is already born and the fertility and mortality scenarios barely touch them. Provincial net migration is back-calculated from the bulletins with the balancing equation: −115,000, +86,000, −49,000 and +45,000 for 2022 to 2025. For 2023 and 2025 these match the figures the bulletins publish exactly.",
        },
        {
          zh: "低、基准、高情景分别取这四年的最小值、均值和最大值。规则事先定好，任何人都能拿公报复算；这一区间也大致相当于近四年年际波动的正负一个标准差，并非凭空设定。另设两条对照线：“2025 年不变”只用来衡量变化之大，不是预测；“零迁移”把净迁移设为零，它与各情景之差，便是迁移的贡献。",
          en: "The low, baseline and high scenarios take the minimum, mean and maximum of those four years. The rule was fixed in advance and anyone can recompute it from the bulletins; the range also comes close to one standard deviation either side of recent year-to-year swings, so it is not arbitrary. Two further lines serve as yardsticks: ‘2025 held constant’ only measures how large the change is and is not a forecast; ‘zero migration’ sets net migration to nil, so its gap to each scenario is migration's contribution.",
        },
        {
          zh: "不确定性另用 2,000 次蒙特卡洛估计：净迁移按三角分布抽样，生育、死亡、迁移年龄峰、偏离延续权重等 11 个参数一并抽取，得出 P10—P90 区间。情景是“如果……那么……”的条件假设，不是概率区间；分位数也不能跨县相加。",
          en: "Uncertainty comes from 2,000 Monte Carlo runs: net migration drawn from a triangular distribution, together with 11 parameters including fertility, mortality, the migration age peak and how long county deviations persist, giving P10–P90 bands. The scenarios are conditional ‘if–then’ assumptions, not probability intervals, and quantiles cannot be added across counties.",
        },
      ],
      figures: [
        {
          name: "cities",
          size: same(2000, 2125),
          zhOnly: true,
          alt: {
            zh: "14 幅小图，每市一幅：小学适龄人口 2020—2030 年路径。2025 年以后三个情景几乎重合、一路下行，降幅从沈阳的 29% 到铁岭的 41%；绿色菱形为在校生，与 2020—2024 年的校准路径相近。",
            en: "Fourteen small panels, one per city: primary-age population, 2020–2030. After 2025 the three scenarios nearly coincide and fall steadily, by 29% in Shenyang to 41% in Tieling; green diamonds, school enrolment, sit close to the 2020–2024 calibrated path.",
          },
          caption: {
            zh: "14 个地级市的小学适龄人口：灰线为 2020 年普查与 2021—2025 年校准路径，彩线为三个情景，阴影为 P10—P90 与 P5—P95，绿色菱形为在校生（未参与校准）。",
            en: "Primary-age population in the 14 cities: grey, the 2020 census and the 2021–2025 calibrated path; coloured lines, the three scenarios; shading, P10–P90 and P5–P95; green diamonds, school enrolment, which took no part in calibration. Labels in Chinese.",
          },
        },
      ],
    },
    {
      title: { zh: "修正与检验", en: "Corrections and checks" },
      body: [
        {
          zh: "定稿之前，先把上一次交付的流水线逐格重跑：57,000 个单元格，差异为零。随后做了两处修正。其一，县际年龄偏离原本加总不为零，会在全省凭空多出约 1.1 万名儿童；中心化以后，它只在县与县之间搬人。其二，原来把五岁组平滑拆成单岁，抹掉了出生年份的真实起伏（2020 年全省 5 岁 27.6 万人、6 岁 38.6 万人），现改用迭代比例拟合，校正到官方的全省单岁年龄。两处修正都以 2022—2025 年公报的年龄构成回测把关，误差由 0.372 降到 0.194 个百分点。",
          en: "The final version first reran the previous delivery's pipeline cell by cell: 57,000 cells, zero differences. Two corrections followed. First, the county age deviations did not sum to zero, which conjured about 11,000 extra children across the province; centred, they only move people between counties. Second, five-year age groups had been split smoothly into single years, erasing the real swings between birth years (in 2020 the province had 276,000 five-year-olds but 386,000 six-year-olds); iterative proportional fitting now corrects them to the official provincial single-year ages. Both corrections were gated by backtesting against the age structure in the 2022–2025 bulletins, cutting the error from 0.372 to 0.194 percentage points.",
        },
        {
          zh: "独立对照：2021—2025 年，全省小学在校生与模型 6—11 岁人口之比在 0.988 到 1.015 之间；14 个市 2021→2024 年在校生的变化率与模型的相关系数，小学 0.970，初中 0.981。总量模型的县级区间做过留一回测，名义 80%、90%、95% 的区间，实际覆盖率为 81%、91%、93%。",
          en: "Independent checks: from 2021 to 2025, provincial primary enrolment divided by the model's 6–11 population stays between 0.988 and 1.015; across the 14 cities, the change in enrolment from 2021 to 2024 correlates with the model's at 0.970 for primary and 0.981 for lower secondary. The total-population model's county intervals were backtested leaving one group out: nominal 80%, 90% and 95% intervals covered 81%, 91% and 93%.",
        },
        {
          zh: "与几套公开预测（Chen 2020、Zhang 2023、WorldPop）相比，本研究的全省总量和小学适龄人口都偏低，与在校生数据也更吻合。但须说句公道话：这份优势有相当一部分来自更新的信息——本研究用上了 2020 年普查和 2021—2025 年的出生数据，外部预测多以 2010 年普查为基期。",
          en: "Against published projections (Chen 2020, Zhang 2023, WorldPop), this study puts both the provincial total and the primary-age population lower, and tracks enrolment more closely. In fairness, much of that edge comes from newer information: this study uses the 2020 census and 2021–2025 births, while the outside projections mostly start from the 2010 census.",
        },
      ],
      figures: [
        {
          name: "enrolment",
          size: same(1482, 814),
          zhOnly: true,
          alt: {
            zh: "两幅散点图，每点一个地级市：横轴为 2021→2024 年在校生变化，纵轴为模型对应年龄人口变化。本研究的点贴着对角线（小学 r = 0.97，初中 r = 0.98）；Zhang 2023 与 WorldPop 的点较散（r 在 0.33 到 0.71 之间）。",
            en: "Two scatter plots, one dot per city: x, change in enrolment 2021→2024; y, the model's change for the matching ages. This study's dots hug the diagonal (primary r = 0.97, lower secondary r = 0.98); Zhang 2023 and WorldPop scatter more (r from 0.33 to 0.71).",
          },
          caption: {
            zh: "14 个市在校生的变化（横轴）与各模型对应年龄人口的变化（纵轴）：a 小学，b 初中。",
            en: "Change in enrolment in the 14 cities (x) against each model's change for the matching ages (y): a, primary; b, lower secondary. Labels in Chinese.",
          },
        },
        {
          name: "external",
          size: same(2000, 888),
          zhOnly: true,
          alt: {
            zh: "三联折线图，2020—2030 年：a 全省常住人口，b 小学适龄人口，c 初中适龄人口。本研究（蓝线及低—高情景带）在总量和小学上低于 Chen 2020 与 Zhang 2023，并与在校生（×）贴合；规划目标以星号标出。",
            en: "Three line panels, 2020–2030: a, provincial resident population; b, primary-age population; c, lower-secondary. This study (blue line with low–high band) sits below Chen 2020 and Zhang 2023 for the total and for primary ages, and close to enrolment (×); the planning target is marked with a star.",
          },
          caption: {
            zh: "与外部预测对照：a 全省常住人口，b 小学适龄，c 初中适龄。规划目标是目标，不是预测。",
            en: "Against outside projections: a, provincial population; b, primary ages; c, lower-secondary ages. The planning target is a goal, not a forecast. Labels in Chinese.",
          },
        },
      ],
    },
  ],
};

const liaoning: Study = {
  slug: "liaoning-school-age",
  field: "social",
  topic: "population",
  date: "2026-12-19",
  cover: { scene: "ln-classroom", tone: "peach" },
  title: { zh: "辽宁的人口与学龄人口，2026—2030", en: "Liaoning's population and its school-age children, 2026–2030" },
  dek: {
    zh: "100 个县级单元、14 个地级市、三套迁移情景、2,000 次蒙特卡洛：辽宁会少多少人、少多少孩子，迁移又能改变多少。",
    en: "100 county units, 14 cities, three migration scenarios, 2,000 Monte Carlo runs: how many fewer people and children Liaoning will have, and how much migration can change it.",
  },
  period: { zh: "2026 年", en: "2026" },
  hero: [
    {
      text: { zh: "五年里，辽宁预计出生约 62 万人，死亡约 228 万人。", en: "Over five years, Liaoning will see about 620,000 births and 2.28 million deaths." },
      from: { zh: "发现 01 · 常住人口", en: "Finding 01 · Residents" },
    },
    {
      text: { zh: "14 个地级市里，到 2030 年只有大连的人口还在增长。", en: "Of its 14 cities, only Dalian is still growing by 2030." },
      from: { zh: "发现 01 · 14 个地级市", en: "Finding 01 · 14 cities" },
    },
    {
      text: { zh: "到 2030 年，辽宁的小学适龄人口将比 2025 年少三分之一。", en: "By 2030, Liaoning will have a third fewer children of primary-school age than in 2025." },
      from: { zh: "发现 02 · 全省", en: "Finding 02 · The province" },
    },
    {
      text: { zh: "一百个县级单元，没有一个躲得开这轮下降。", en: "Of a hundred county units, not one escapes the decline." },
      from: { zh: "发现 02 · 100 个县级单元", en: "Finding 02 · 100 county units" },
    },
    {
      text: { zh: "2030 年要上小学的孩子，2024 年底以前都已出生。", en: "Every child starting primary school by 2030 was born before the end of 2024." },
      from: { zh: "发现 03 · 出生队列", en: "Finding 03 · Birth cohorts" },
    },
    {
      text: { zh: "迁移几乎改不了总量，主要改变孩子在哪里上学。", en: "Migration barely changes how many children there are; it mostly changes where they go to school." },
      from: { zh: "发现 04 · 迁移", en: "Finding 04 · Migration" },
    },
    {
      text: { zh: "同一个 2030 年的数，前后有过四版。", en: "The same number for 2030 went through four versions." },
      from: { zh: "发现 05 · 版本", en: "Finding 05 · Versions" },
    },
  ],
  intro: {
    before: { zh: "这项研究把辽宁省", en: "This study carried the resident and school-age population of" },
    count: "100",
    after: { zh: "个县级单元的常住人口和学龄人口，从 2020 年普查一路推到 2030 年。", en: "county units in Liaoning forward from the 2020 census to 2030." },
    tail: { zh: "下面是推算告诉我们的。", en: "Here is what the projections showed." },
  },
  dots: {
    caption: {
      zh: "每个点是一个县级单元，按所属的 14 个地级市归堆；颜色表示到 2030 年迁移对该市小学适龄人口的作用。",
      en: "Each dot is a county-level unit, grouped by its 14 prefecture-level cities. Colour shows what migration does to each city's primary-age population by 2030.",
    },
    unit: "个",
    key: [
      { tone: "olive", label: { zh: "迁移使孩子增加", en: "Migration adds children" } },
      { tone: "kraft", label: { zh: "迁移使孩子减少，不足 3 个百分点", en: "Migration removes under 3 points" } },
      { tone: "clay", label: { zh: "迁移使孩子减少 3 个百分点以上", en: "Migration removes 3 points or more" } },
    ],
    groups: [
      C("沈阳", "Shenyang", 13, "olive"), C("大连", "Dalian", 10, "olive"), C("鞍山", "Anshan", 7, "kraft"), C("抚顺", "Fushun", 7, "kraft"),
      C("本溪", "Benxi", 6, "clay"), C("丹东", "Dandong", 6, "clay"), C("锦州", "Jinzhou", 7, "kraft"), C("营口", "Yingkou", 6, "kraft"),
      C("阜新", "Fuxin", 7, "clay"), C("辽阳", "Liaoyang", 7, "clay"), C("盘锦", "Panjin", 4, "olive"), C("铁岭", "Tieling", 7, "clay"),
      C("朝阳", "Chaoyang", 7, "kraft"), C("葫芦岛", "Huludao", 6, "clay"),
    ],
  },
  findings: [
    {
      id: "fewer-people",
      more: "residents",
      scene: "ln-people",
      title: { zh: "到 2030 年，辽宁少约 170 万人；14 个市里只有大连在增长", en: "By 2030 Liaoning has about 1.7 million fewer people; of 14 cities only Dalian grows" },
      deck: [
        {
          quote: { zh: "生育维持 2025 年水平、死亡率温和改善、省级净迁移取 2022—2025 年四年均值，县级延续 2020—2024 年相对偏离的 75%。作为规划首选参考值。", en: "Fertility held at its 2025 level, mortality improving gently, provincial net migration at the 2022–2025 four-year mean, and each county keeping 75% of its 2020–2024 relative deviation. The first reference for planning." },
          source: { zh: "三情景预测表 · 基准情景定位", en: "Three-scenario tables · The baseline" },
        },
        {
          quote: { zh: "2026—2030 年数值为规则估计（情景预测），不是官方统计；2025 年为模型隐含的校准路径（全省合计校准到官方 4131.0 万人）。", en: "2026–2030 values are rule-based estimates (scenario projections), not official statistics; 2025 is the model's calibrated path, the province total held to the official 41.31 million." },
          source: { zh: "三情景预测表 · 重要提示", en: "Three-scenario tables · Note" },
        },
        {
          quote: { zh: "县级净迁移、县级直接迁出、县级城镇化路径、县级就业参数：现有资料不足以识别，本表不输出。", en: "County net migration, direct out-migration, urbanisation paths and employment parameters cannot be identified from the data available, and are not given." },
          source: { zh: "三情景预测表 · 不可识别项", en: "Three-scenario tables · What cannot be identified" },
        },
      ],
      body: [
        {
          zh: "2025 年末，辽宁常住人口为 4,131 万。按基准情景，到 2030 年末将降至约 3,962 万，五年减少 169 万（−4.1%）；哪怕放在最乐观的高迁移情景下也要降 2.7%，低情景则降 5.7%。",
          en: "At the end of 2025 Liaoning had 41.31 million residents. In the baseline that becomes about 39.62 million by 2030, 1.69 million fewer (−4.1%); even the high-migration scenario falls 2.7%, and the low scenario 5.7%.",
        },
        {
          zh: "人们提起东北人口减少，常先想到“年轻人都外流了”。可把三本账摊开会发现，五年间全省出生约 62 万人、死亡约 228 万人，自然减少 165 万，而基准情景净迁移合计仅 −4 万——少掉的人里九成七以上是出生补不上死亡，外流只占很小一部分。",
          en: "People often assume out-migration drives the drop. Lay out the accounts, though, and five-year births (~620,000) fall far short of deaths (~2.28 million), a natural decrease of 1.65 million against just −41,000 net migration—over 97% of the decline is natural change.",
        },
        {
          zh: "落到 14 座地级市，只有大连仍在增长（+0.9%），沈阳基本稳住（−0.4%），盘锦降 2.5%，其余 11 市降幅在 5.8% 到 10.4% 之间，本溪最深；100 个县级单元里只有 15 个增长，清一色是市辖区，其中 10 个在沈阳和大连。",
          en: "Across the 14 cities only Dalian grows (+0.9%), Shenyang holds roughly level (−0.4%) and Panjin falls 2.5%; the other 11 fall 5.8% to 10.4%, Benxi deepest. Only 15 of the 100 county units grow—every one a city district, 10 of them in Shenyang or Dalian.",
        },
      ],
      figure: {
        name: "total",
        w: 1120,
        h: 800,
        alt: {
          zh: "点图：14 个地级市 2025—2030 年常住人口变化，圆点为基准情景，灰条为低—高情景。大连 +0.9%、沈阳 −0.4%、盘锦 −2.5%，其余 11 市在 −5.9% 到 −10.4% 之间，本溪最低；全省 −4.1%。",
          en: "Dot chart of the 14 cities' change in resident population, 2025–2030: dots for the baseline, grey bars for the low-to-high range. Dalian +0.9%, Shenyang −0.4%, Panjin −2.5%, the other 11 between −5.9% and −10.4%, Benxi lowest; the province −4.1%.",
        },
      },
    },
    {
      id: "a-third-fewer",
      more: "results",
      scene: "ln-classroom",
      title: { zh: "到 2030 年，小学适龄人口将少掉三分之一", en: "By 2030, a third fewer children of primary-school age" },
      deck: [
        {
          quote: { zh: "以 2010—2020 年两次普查的队列变动为趋势基础，以 2021—2025 年省级公报为总量约束，以 2024 年县区抽样测算校准县级水平。", en: "The trend comes from cohort change between the 2010 and 2020 censuses, the totals are held to the 2021–2025 provincial bulletins, and county levels are calibrated to the 2024 county sample estimates." },
          source: { zh: "情景定义 · 设计原则", en: "Scenario definitions · Design" },
        },
        {
          quote: { zh: "2026—2030 年全部为规则估计；2021—2025 年县级值为模型校准路径；不是官方统计，不是在校学生数。", en: "All 2026–2030 values are rule-based estimates; county values for 2021–2025 are a calibrated model path; they are not official statistics and not school enrolment." },
          source: { zh: "三情景阶段成果 · 数据状态", en: "Scenario results · Data status" },
        },
        {
          quote: { zh: "人口省际净流入 8.6 万人，扭转了自 2012 年以来连续 11 年人口省际净流出的局面。", en: "Net inter-provincial inflow of 86,000 people, reversing eleven straight years of net outflow since 2012." },
          source: { zh: "辽宁省 2023 年统计公报 · 转引自表 A2", en: "Liaoning 2023 statistical bulletin · cited in table A2" },
        },
      ],
      body: [
        {
          zh: "2025 年，辽宁有 184 万名 6—11 岁常住儿童；按基准情景，到 2030 年将减至约 120 万，少了 34.8%——折合到一间 30 人的小学教室，五年间将有约 10 张课桌空出来。初中适龄人口则会在 2026 年短暂冲至 106 万后转身回落，2030 年约为 92 万。",
          en: "In 2025 Liaoning had 1.84 million resident children aged 6–11; by 2030 the baseline falls to about 1.20 million (−34.8%)—roughly ten empty desks in every thirty-desk classroom. Lower-secondary ages (12–14) briefly peak at 1.06 million in 2026 before receding to 920,000 in 2030.",
        },
        {
          zh: "这轮下降并非局部现象。全省 100 个县级单元到 2030 年无一增长：降得最轻的沈北新区也少了 13.6%，最深的南票区几乎腰斩（−50.9%）；有 88 个县区降幅超过三成。",
          en: "This decline is province-wide. None of the 100 county units grows by 2030: even the mildest (Shenbei) falls 13.6%, the steepest (Nanpiao) halves (−50.9%), and 88 units lose more than 30%.",
        },
        {
          zh: "需要提醒的是，这里度量的是常住适龄儿童，不等同于在校学生数；2026 年以后的数字均为模型规则估计，不是官方统计。",
          en: "Note that these are resident school-age children, not school enrolment, and all figures after 2025 are rule-based projections, not official statistics.",
        },
      ],
      figure: {
        name: "path",
        w: 1120,
        h: 800,
        alt: {
          zh: "折线图：辽宁全省常住适龄人口，2020—2030 年。小学（6—11 岁）从 2020 年约 202 万降到 2025 年 184 万，预测 2030 年约 120 万；初中（12—14 岁）在 100 万上下，2026 年升到约 106 万后降到 2030 年约 92 万。预测段带有很窄的 P10—P90 区间。",
          en: "Line chart of Liaoning's resident school-age population, 2020–2030. Primary (6–11) falls from about 2.02 million in 2020 to 1.84 million in 2025 and a projected 1.20 million in 2030; lower secondary (12–14) hovers near 1 million, peaks at about 1.06 million in 2026 and falls to about 0.92 million in 2030. The projection carries a narrow P10–P90 band.",
        },
      },
    },
    {
      id: "already-born",
      more: "scenarios",
      scene: "ln-road",
      title: { zh: "各情景与基准差不到 2%：要上学的孩子，早已出生", en: "Each scenario is within 2% of the baseline: the children are already born" },
      deck: [
        {
          quote: { zh: "2026—2030 年的 6—14 岁人口在 2012—2024 年出生，2025 年已在基期人口中；……学龄段死亡率极低。", en: "Everyone aged 6 to 14 in 2026–2030 was born in 2012–2024 and is already in the 2025 base population; … mortality at school ages is very low." },
          source: { zh: "情景定义 · 为什么情景只在迁移上产生差异", en: "Scenario definitions · Why only migration differs" },
        },
        {
          quote: { zh: "以七普后可得的完整年度观测的最小值、均值、最大值作为低、基准、高。", en: "The low, baseline and high scenarios take the minimum, mean and maximum of the complete annual observations available since the 2020 census." },
          source: { zh: "情景定义 · 省级净迁移", en: "Scenario definitions · Provincial net migration" },
        },
        {
          quote: { zh: "学龄段死亡率极低，影响可忽略（<0.1%）。", en: "Mortality at school ages is very low; its effect is negligible (<0.1%)." },
          source: { zh: "情景定义 · 死亡率改善", en: "Scenario definitions · Mortality" },
        },
      ],
      body: [
        {
          zh: "三套情景只在迁移上分开：低情景取 2022 年的水平，每年净流出 11.5 万人；高情景取 2023 年的水平，每年净流入 8.6 万人；基准取 2022—2025 年的平均，每年净流出不到 1 万。也就是七普以后能拿到的完整年份里的最低值、均值和最高值。不确定性另用 2,000 次蒙特卡洛估计。",
          en: "The three scenarios differ only in migration: the low one takes 2022's net outflow of 115,000 a year, the high one 2023's net inflow of 86,000, and the baseline the 2022–2025 average, a net outflow of under 10,000 a year. In other words, the worst, average and best of the complete years observed since the census. Uncertainty comes from a further 2,000 Monte Carlo runs.",
        },
        {
          zh: "结果是：2030 年的小学适龄人口，低情景 118.0 万，高情景 121.9 万，与基准的 120.0 万相差都不到 2%；假设完全没有迁移，也有 120.1 万。原因很简单：2030 年要上学的孩子，2024 年底以前都已出生，迁移能改的只是边角。",
          en: "The result: in 2030 the primary-age population is 1.180 million under the low scenario and 1.219 million under the high one, each within 2% of the baseline's 1.200 million; with no migration at all it would be 1.201 million. The reason is simple: the children who will be at school in 2030 were all born by the end of 2024, and migration can only change the margins.",
        },
        {
          zh: "把全省 34.8% 的降幅拆开：出生队列的更替贡献了 34.7 个百分点，净迁移只有 0.06 个。14 个地级市里，队列更替都在 −31 到 −38 个百分点之间，迁移的影响最多上下 5 个百分点。",
          en: "Split the province's 34.8% fall apart and cohort turnover accounts for 34.7 points, net migration for just 0.06. Across the 14 cities, cohort turnover sits between −31 and −38 points, while migration moves things by 5 points at most either way.",
        },
      ],
      figure: {
        name: "decomp",
        w: 1120,
        h: 800,
        alt: {
          zh: "分解条形图：14 个地级市 2025—2030 年小学适龄人口变化，灰色为出生队列更替（约 −31 到 −38 个百分点），橙色或深灰为迁移（−4.6 到 +2.9 个百分点）。沈阳、盘锦、大连的迁移为正，总降幅最小（约 −29% 到 −34%）；铁岭、抚顺、本溪降得最多（约 −41%）。",
          en: "Decomposition bars for 14 cities, change in primary-age population 2025–2030: grey for cohort turnover (about −31 to −38 points), orange or dark grey for migration (−4.6 to +2.9 points). Shenyang, Panjin and Dalian gain from migration and fall least (about −29% to −34%); Tieling, Fushun and Benxi fall most (about −41%).",
        },
      },
    },
    {
      id: "where-they-go",
      more: "results",
      scene: "ln-train",
      title: { zh: "迁移改不了总量，只改得了孩子在哪里上学", en: "Migration barely changes the total; it mostly changes where children go to school" },
      deck: [
        {
          quote: { zh: "只分配省级情景差额，不构成县级迁移观测。", en: "Only the provincial scenario differences are allocated; this is not an observation of county migration." },
          source: { zh: "情景定义 · 迁移增量的县级分配", en: "Scenario definitions · County allocation" },
        },
        {
          quote: { zh: "儿童迁移约占迁移总量的 20%（0—14 岁分量），随父母迁移。", en: "Children make up about 20% of all migrants (the 0–14 component), moving with their parents." },
          source: { zh: "情景定义 · 迁移的年龄模式", en: "Scenario definitions · Age pattern of migration" },
        },
        {
          quote: { zh: "2020 年，现住辽宁、户口登记地在外省的有 2,847,308 人；户口在辽宁、现住外省的有 1,874,269 人。", en: "In 2020, 2,847,308 people lived in Liaoning with their household registration in another province; 1,874,269 registered in Liaoning lived in other provinces." },
          source: { zh: "第七次人口普查 · 转引自表 H", en: "2020 census · cited in table H" },
        },
      ],
      body: [
        {
          zh: "在全省层面，迁移几乎正负相抵；落到地方，却分出了输赢。沈阳、大连、盘锦三市因迁移多留住了 1 到 3 个百分点，其余 11 市则多流失了 0.7 到 4.6 个百分点。",
          en: "At the provincial level migration almost cancels out; locally it picks winners and losers. Shenyang, Dalian and Panjin keep 1 to 3 extra points through migration, while the other 11 cities lose a further 0.7 to 4.6 points.",
        },
        {
          zh: "再细到县级：100 个单元里有 32 个因迁移受益，大多是城区，多的能补回 10 个百分点以上；另外 68 个因迁移雪上加霜，多为外围的县与县级市。降得最轻的，都是迁移在帮忙的地方；降得最重的，是出生和迁移朝同一个方向使劲的地方。",
          en: "At the county level, 32 of the 100 units gain from migration, mostly city districts, some recovering more than 10 points; the other 68, mostly outlying counties and county-level cities, lose more through it. The mildest declines are where migration helps; the steepest are where births and migration push the same way.",
        },
        {
          zh: "要说明的是，县级的迁移量至今无法直接观测：模型只是把全省的情景差额，按 2020 年的人口结构分到各县。所以县级数字适合比较方向和相对大小，不宜当成精确的人数。",
          en: "One caveat: county migration still cannot be observed directly. The model only distributes the provincial scenario differences across counties by their 2020 population structure, so county figures are good for direction and relative size, not as exact head counts.",
        },
      ],
      figure: {
        name: "counties",
        w: 1120,
        h: 800,
        alt: {
          zh: "蜂群图：100 个县级单元 2025—2030 年小学适龄人口变化，从约 −51% 到 −14%。深灰点为迁移净流入的 32 个单元，集中在降幅较轻的一端；橙点为净流出的 68 个单元，集中在降幅较重的一端。",
          en: "Beeswarm of 100 county units, change in primary-age population 2025–2030, from about −51% to −14%. Dark grey dots, the 32 units with net migration in, sit at the milder end; orange dots, the 68 with net migration out, sit at the steeper end.",
        },
      },
    },
    {
      id: "four-versions",
      more: "versions",
      scene: "ln-abacus",
      title: { zh: "同一个 2030 年的数，前后有过四版", en: "The same number for 2030 went through four versions" },
      deck: [
        {
          quote: { zh: "最终：单岁队列 + 县际偏离中心化 + 省级单岁结构校正。", en: "Final: single-year cohorts, county deviations centred, corrected to the provincial single-year structure." },
          source: { zh: "表 G · 与既往版本对照", en: "Table G · Against earlier versions" },
        },
        {
          quote: { zh: "该问题由在校生对照发现，属事后识别，已如实说明。", en: "This problem was found by checking against school enrolment; it was identified after the fact, and is reported as such." },
          source: { zh: "表 F · 模型修正 2", en: "Table F · Model correction 2" },
        },
        {
          quote: { zh: "重跑分年龄流水线（同种子、同参数）：与已交付值最大差 0 人，差异格数 0。", en: "Rerunning the age pipeline with the same seed and parameters: largest difference from the delivered values, 0 people; cells that differ, 0." },
          source: { zh: "表 F · 复现性", en: "Table F · Reproducibility" },
        },
      ],
      body: [
        {
          zh: "第一次交付时，2030 年基准情景的小学适龄人口是 1,299,240 人。那一版把普查里五岁一组的人口平均拆到每一岁，抹平了组内的年龄起伏，也没有让各县的偏离在全省加总为零。",
          en: "The first delivery put the 2030 baseline primary-age population at 1,299,240. That version spread each five-year census age group evenly across its single years, flattening the ups and downs within the group, and did not make the county deviations sum to zero across the province.",
        },
        {
          zh: "此后一步一步改：改用单岁队列，降到 1,240,745；做县际偏离中心化，降到 1,192,879；再校正到七普的全省单岁结构，定稿为 1,200,197。若在定稿上把单岁拆分改回均匀拆分，数字会回到 1,247,971——单这一个处理，就动了近 4.8 万人，比高低两个迁移情景之间的差距还大。",
          en: "It was then corrected step by step: single-year cohorts brought it to 1,240,745; centring the county deviations to 1,192,879; correcting to the 2020 provincial single-year structure gave the final 1,200,197. Switch the final model back to an even split and the number returns to 1,247,971. That one choice moves the result by almost 48,000, more than the gap between the high and low migration scenarios.",
        },
        {
          zh: "最后那处校正，是拿教育统计里的在校生人数对照时才发现的，属于事后识别，报告里照实写明。这件事的教训是：最大的不确定，有时不在未来，而在怎么处理过去的数据。所以每一版都留着，每一处差异都写明原因。",
          en: "That last correction was found only when the model was checked against school enrolment figures; it was identified after the fact, and the report says so. The lesson: the largest uncertainty sometimes lies not in the future but in how the past is handled. So every version is kept, and every difference has its reason written down.",
        },
      ],
      figure: {
        name: "versions",
        w: 1120,
        h: 800,
        alt: {
          zh: "点图：2030 年全省小学适龄人口（基准情景）的四个版本与一个敏感性。首次交付 1,299,240；改用单岁队列 1,240,745；再做县际偏离中心化 1,192,879；定稿 1,200,197（橙色）；敏感性：定稿改回均匀拆分 1,247,971。",
          en: "Dot chart of the four versions of the 2030 primary-age population (baseline) and one sensitivity. First delivery 1,299,240; single-year cohorts 1,240,745; county deviations centred 1,192,879; final 1,200,197 (orange); sensitivity, final with an even split, 1,247,971.",
        },
      },
    },
  ],
  method: lnMethod,
  avail: {
    line: {
      zh: "全省 100 个县级单元的常住人口与学龄人口推算，都可以逐县查看、下载和复核。",
      en: "The resident and school-age projections for all 100 county units are here to explore county by county, to download and to check.",
    },
  },
  caveat: {
    zh: "2026—2030 年的数值都是模型推算（规则估计），不是官方统计；常住人口为年末常住人口，学龄人口指常住的适龄人口（小学 6—11 岁、初中 12—14 岁），不是在校学生数。情景不是概率区间，分位数不能跨县相加；县级迁移量无法直接观测。",
    en: "All 2026–2030 values are model projections (rule-based estimates), not official statistics; residents are counted at year end, and school-age means resident children of school age (6–11 for primary, 12–14 for lower secondary), not enrolment. Scenarios are not probability intervals, quantiles cannot be summed across counties, and county migration cannot be observed directly.",
  },
  closing: {
    statement: {
      zh: "孩子已经出生，下降已经写定；迁移能改的，主要是他们在哪里上学。",
      en: "The children are already born and the decline is already written; what migration changes is mostly where they go to school.",
    },
    links: [],
  },
};

export const STUDIES: Study[] = [upa, liaoning, smallholder, governance, dorm, sources, technology, politics, institutions, solarTerms, yangtzeBan, firstBend, kaifeng, yellowRiverSilt, grainMovesNorth, switchboard, examinationMobility, sovietCollapse, birthHours, thinningMoney, lostWorks, supplyChain, ...newStudies.map((s) => (s.slug === WATER_SLUG ? waterStudy : s))];

export const studyPath = (slug: string) => `/research/${slug}`;
export const methodSrc = (s: Study, f: MethodFigure, lang: Lang) =>
  `/figures/research/${s.slug}/m-${f.name}-${f.zhOnly ? "zh" : lang}.webp`;
/** a finding's figure; `dark` is its twin for the dark theme (grays turned over, colours kept) */
export const figureSrc = (s: Study, name: string, lang: Lang, dark = false) =>
  `/figures/research/${s.slug}/${name}-${lang}${dark ? "-dark" : ""}.png`;

/** a study's four pages, as the reference's study bar names them */
export type StudyPage = "overview" | "analysis" | "explore" | "download";
export const STUDY_PAGES: { page: StudyPage; icon: "home" | "book" | "compass" | "download"; label: L }[] = [
  { page: "overview", icon: "home", label: { zh: "概览", en: "Overview" } },
  { page: "analysis", icon: "book", label: { zh: "分析", en: "Analysis" } },
  { page: "explore", icon: "compass", label: { zh: "探索", en: "Explore" } },
  { page: "download", icon: "download", label: { zh: "下载", en: "Download" } },
];
/** whether a study has a page */
export const hasPage = (s: Study, page: StudyPage) => !s.pages || s.pages.includes(page);
/** a study page's path, before localizing */
export const studyPagePath = (slug: string, page: StudyPage) => (page === "overview" ? `/research/${slug}` : `/research/${slug}/${page}`);
