/**
 * What each study's download page offers (views/DownloadView.astro): the files, written by
 * tools/research_explore.py into public/data/research/<slug>/, what every field means, what is
 * left out and why, and how to cite it.
 */
import type { L } from "./research";
import { featureDownloads } from "./studies/city-measures";
import { waterDownload } from "./studies/water-account-download";
import { TECH_DOWNLOAD } from "./studies/technology-download";
import { politicsDownload } from "./studies/politics-download";
import { institutionsDownload } from "./studies/institutions-download";
import { SOLAR_TERMS_DOWNLOAD } from "./studies/solar-terms-download";
import { yangtzeBanDownload } from "./studies/yangtze-ban-download";
import { firstBendDownload } from "./studies/first-bend-download";
import { kaifengDownload } from "./studies/kaifeng-download";
import { yellowRiverSiltDownload } from "./studies/yellow-river-silt-download";
import { grainMovesNorthDownload } from "./studies/grain-moves-north-download";
import { switchboardDownload } from "./studies/switchboard-operators-download";
import { examinationMobilityDownload } from "./studies/examination-mobility-download";
import { sovietCollapseDownload } from "./studies/soviet-collapse-download";
import { birthHoursDownload } from "./studies/birth-hours-download";
import { thinningMoneyDownload } from "./studies/thinning-money-download";
import { lostWorksDownload } from "./studies/lost-works-download";
import { supplyDownload } from "./studies/supply-chain-download";

export interface DataFile {
  /** under public/ */
  path: string;
  title: L;
  format: "CSV" | "JSON";
  about: L;
  fields?: [string, L][];
  /** shown as histograms, these being the names of the groups */
  hist?: Record<string, L>;
}
export interface DownloadInfo {
  intro: L[];
  files: DataFile[];
  steps: L[];
  left: L[];
  version: L;
  bibtex: string;
  /** a licence other than the page's usual CC BY 4.0, where the source data require one */
  licence?: { text: L; label: L; href: L };
}

const upaBase = "/data/research/urban-agriculture-cooling";
const lnBase = "/data/research/liaoning-school-age";

export const DOWNLOADS: Record<string, DownloadInfo> = {
  ...featureDownloads,
  "ai-water-energy": waterDownload,
  "promised-years": TECH_DOWNLOAD,
  "urban-agriculture-cooling": {
    intro: [
      {
        zh: "这里是研究的汇总结果：八种城郊农业在 103 座城市里与对照相比的降温差值、按气候组的拆分、降温强度的分布，以及样本按气候和城市规模的构成。每个数都可以回到分析页里对应的表和图。",
        en: "These are the study's aggregated results: how the eight types of urban agriculture cool against their references across 103 cities, the same split by climate group, the distribution of cooling intensity, and how the sample divides by climate and city size. Every number can be traced to a table or figure on the analysis page.",
      },
      {
        zh: "单块斑块的数据不在这里。斑块由高德地图兴趣点生长而来，那份兴趣点数据按许可只能内部使用；所以这里没有斑块、点位或坐标，城市也不具名。",
        en: "Patch-level data are not here. The patches are grown from Amap points of interest, which are licensed for internal use only; so there are no patches, points or coordinates here, and no city is named.",
      },
    ],
    files: [
      {
        path: `${upaBase}/valladolid.csv`,
        title: {zh:'西班牙十个测点',en:'Ten sites in Valladolid'}, format:'CSV',
        about: {zh:'国际对读补表。Tomatis 等（2024），表 5、6，CC BY 4.0。摘录两季和全期气温、相对公园的温差，并统一站名。与原研究分开使用。',en:'Companion data, not pooled with the original study. Selected summer and full-period readings and park offsets from Tomatis et al. (2024), Tables 5–6, CC BY 4.0. Site names harmonised.'},
        fields: [['published_difference_from_park_C',{zh:'全期相对公园的温差，摄氏度。',en:'Published full-period offset from the park, °C.'}],['summer_2022_C, summer_2023_C',{zh:'两年夏季平均气温，摄氏度。',en:'Summer mean air temperatures, °C.'}]],
      },
      {
        path: `${upaBase}/upa_type_results.csv`,
        title: { zh: "类型结果", en: "Results by type" },
        format: "CSV",
        about: { zh: "每种类型一行：样本量、与对照的降温差值及 95% 区间，逐城判断的计数。", en: "One row per type: sample size, cooling against the reference with its 95% interval, and the city-by-city verdicts." },
        fields: [
          ["upa_type", { zh: "类型代码：PICK 采摘园、LEIS 休闲农庄、EDU 科教基地、HORT 设施园艺与苗圃、LIVE 畜禽养殖、PROD 其他生产基地、ALLOT 市民农园、AQUA 水产养殖", en: "Type code: PICK pick-your-own, LEIS leisure farms, EDU teaching farms, HORT horticulture and nurseries, LIVE livestock, PROD other production, ALLOT allotments, AQUA aquaculture" }],
          ["patches_analysed, cities", { zh: "进入分析的斑块数与城市数", en: "Patches and cities in the analysis" }],
          ["reference", { zh: "对照：REF_CROP 普通农田；AQUA 对照 REF_WATER 小水体（< 50 公顷）", en: "Reference: REF_CROP ordinary farmland; for AQUA, REF_WATER small water bodies (< 50 ha)" }],
          ["built_dlci_K, built_ci_lo, built_ci_hi, built_n", { zh: "建成区降温强度（0—480 米）与对照之差（K）：城市固定效应模型 A 的系数、95% 区间与模型样本量", en: "Built-up cooling intensity (0–480 m) minus the reference's (K): the coefficient of city fixed-effects model A, its 95% interval and the model's sample size" }],
          ["all_dlci_K, all_ci_lo, all_ci_hi, all_n", { zh: "同上，按全部地表计", en: "The same over all surfaces" }],
          ["median_built_lci_K", { zh: "本类型斑块建成区降温强度的中位数（K）", en: "Median built-up cooling intensity of this type's patches (K)" }],
          ["cities_less_than_reference …", { zh: "逐城估计中，区间在 0 以下、跨过 0、在 0 以上的城市数", en: "Cities whose own estimate lies below zero, spans zero, or lies above zero" }],
        ],
      },
      {
        path: `${upaBase}/upa_type_climate_results.csv`,
        title: { zh: "类型 × 气候组", en: "Type by climate group" },
        format: "CSV",
        about: { zh: "八种类型在五个气候组中的样本量与建成区降温差值。", en: "Sample size and built-up cooling difference for each type in each of five climate groups." },
        fields: [
          ["climate_group", { zh: "柯本气候组：B 干旱半干旱、Cfa 湿润亚热带、Cw 冬干温和、Dwa 冬干炎夏、Dwb/c 冬干凉夏", en: "Köppen group: B arid and semi-arid, Cfa humid subtropical, Cw dry-winter temperate, Dwa dry winter with hot summer, Dwb/c dry winter with cool summer" }],
          ["built_dlci_K", { zh: "交互模型中该组的系数（K）；空值表示样本不足", en: "That group's coefficient in the interaction model (K); blank where too few" }],
        ],
      },
      {
        path: `${upaBase}/upa_lci_distribution.csv`,
        title: { zh: "降温强度分布", en: "Cooling intensity distribution" },
        format: "CSV",
        about: { zh: "每种类型与普通农田的建成区降温强度直方图，从 −1 K 到 6 K，0.25 K 一档；头尾两档开口，超出范围的都归在里面。", en: "Histograms of built-up cooling intensity for each type and for farmland, from −1 to 6 K in 0.25 K bins; the first and last bins are open and hold everything beyond." },
        fields: [
          ["group", { zh: "REF_CROP 普通农田，其余为类型代码", en: "REF_CROP is ordinary farmland; the rest are type codes" }],
          ["[a,b)", { zh: "降温强度落在这一档的斑块数；一行之和等于类型结果里的 built_n", en: "Patches whose cooling intensity falls in the bin; a row adds up to built_n in the results by type" }],
          ["(-inf,-0.75), [5.75,inf)", { zh: "头尾两档：低于 −0.75 K 与 5.75 K 以上的全部斑块", en: "The end bins: every patch below −0.75 K, and every patch at 5.75 K or more" }],
        ],
        hist: {
          REF_CROP: { zh: "普通农田", en: "Farmland" },
          PICK: { zh: "采摘园", en: "Pick-your-own" },
          LEIS: { zh: "休闲农庄", en: "Leisure" },
          EDU: { zh: "科教基地", en: "Teaching" },
          HORT: { zh: "园艺苗圃", en: "Horticulture" },
          LIVE: { zh: "畜禽养殖", en: "Livestock" },
          PROD: { zh: "其他生产基地", en: "Other prod." },
          ALLOT: { zh: "市民农园", en: "Allotments" },
          AQUA: { zh: "水产养殖", en: "Aquaculture" },
        },
      },
      {
        path: `${upaBase}/upa_groups.csv`,
        title: { zh: "样本构成", en: "Sample composition" },
        format: "CSV",
        about: { zh: "分析样本按气候组和城市规模的斑块数与城市数。", en: "Patches and cities in the sample by climate group and by city size." },
        fields: [
          ["dimension", { zh: "climate 按柯本气候组，city_size 按城市规模", en: "climate, by Köppen group; city_size, by size of city" }],
          ["group", { zh: "气候组代码同上；规模：super 超大、mega 特大、large1 Ⅰ 型大、large2 Ⅱ 型大、medium 中等城市", en: "Climate codes as above; sizes: super megacities, mega super-large, large1 and large2 large cities of type I and II, medium medium-sized" }],
          ["patches_analysed, cities", { zh: "这一组的斑块数与城市数；热带季风只有一座城市，不单列，所以五个气候组相加少 283 块、1 城", en: "Patches and cities in the group; the one tropical-monsoon city has no row of its own, so the five climates add up to 283 patches and one city fewer than the sample" }],
        ],
      },
      {
        path: `${upaBase}/upa_results.json`,
        title: { zh: "全部汇总（JSON）", en: "All aggregates (JSON)" },
        format: "JSON",
        about: { zh: "以上各表合在一个 JSON 里，不必再拼表。", en: "All of the above in one JSON file, so nothing needs to be joined." },
        fields: [
          ["types", { zh: "每种类型：n 斑块、cities 城市；built 与 all 依次为差值、区间下限、上限、模型斑块数、城市数；lci 中位数；hist 直方图；byClim、byTier 斑块数；verdict 更弱、看不出差别、更强的城市数", en: "Each type: n patches, cities; built and all give the difference, the interval's ends, the model's patches and its cities; lci the median; hist the histogram; byClim and byTier patches; verdict the cities weaker, unclear and stronger" }],
          ["clims, tiers", { zh: "样本构成，按气候组与城市规模", en: "The sample by climate group and by city size" }],
          ["cells", { zh: "类型 × 气候组，键如 PICK|Cfa；coef 为差值，null 表示样本不足", en: "Type by climate, keyed like PICK|Cfa; coef is the difference, null where there are too few" }],
        ],
      },
    ],
    steps: [
      { zh: "先读类型结果：负值表示降温弱于对照。区间跨过 0 的，不要当作有差别。", en: "Start with the results by type: a negative value means it cools less than its reference. Where the interval spans zero, do not read a difference." },
      { zh: "“其他生产基地”（PROD）没有达到分类精度标准，只能描述，不宜解读。", en: "Other production (PROD) missed the typing accuracy bar: describe it, do not interpret it." },
      { zh: "距离类指标（降温距离、面积）受热红外约 100 米的实际分辨率所限，只作上限，这里没有收录。", en: "Distance measures (cooling distance and area) are bounded by the thermal band's real resolution of about 100 m and are upper bounds; they are not included here." },
    ],
    left: [
      { zh: "斑块、兴趣点名称与坐标：兴趣点数据只许内部使用。", en: "Patches, point names and coordinates: the point data are for internal use only." },
      { zh: "城市名称与逐城结果表：逐城估计只以不具名的形式出现在探索页。", en: "City names and city-level tables: city estimates appear only unnamed, on the explore page." },
      { zh: "全国与分省地图、选址情景的地图面板：地图须用标准底图并经审核。", en: "National and provincial maps and the siting map panels: maps need a standard base map and review." },
    ],
    version: { zh: "第 1 版 · 2026 年 12 月 · 结果对应终版研究报告", en: "Version 1 · December 2026 · matches the final study report" },
    bibtex: `@misc{lee2026upa,
  author = {Lee, Dongxu},
  title  = {How much does urban agriculture cool a city, and for whom: aggregated results},
  year   = {2026},
  note   = {Version 1. Aggregates over 44,612 patches in 103 Chinese cities},
  url    = {https://20240610ldx-hub.github.io/en/research/urban-agriculture-cooling/download}
}`,
  },
  "liaoning-school-age": {
    intro: [
      {
        zh: "这里是全省 100 个县级单元、14 个地级市和全省的学龄人口推算：小学（6—11 岁）与初中（12—14 岁），2026—2030 年逐年，低、基准、高三个情景，零迁移对照，以及 P10—P90 区间；另附 2025—2030 年变化在队列更替与净迁移之间的分解。",
        en: "These are the school-age projections for all 100 county units, the 14 cities and the province: primary (6–11) and lower secondary (12–14), each year from 2026 to 2030, under low, baseline and high scenarios, with a zero-migration reference and the P10–P90 range; plus the 2025–2030 change split between cohort replacement and net migration.",
      },
      {
        zh: "这些都是模型推算（规则估计），不是官方统计；学龄人口指常住的适龄儿童，不是在校学生数。",
        en: "All of it is model projection (rule-based estimates), not official statistics; school-age means resident children of school age, not enrolment.",
      },
      {
        zh: "常住人口的推算另成两份：县、市、省三级的年末常住人口，和全省逐年的出生、死亡与迁移账（三情景预测表，2026-11-03；县级总量未重新拟合）。",
        en: "The resident population projections come in two more files: year-end resident population at county, city and province level, and the province's yearly account of births, deaths and migration (three-scenario tables of 2026-11-03; county totals not refitted).",
      },
    ],
    files: [
      {
        path: `${lnBase}/liaoning_school_age_2026_2030.csv`,
        title: { zh: "学龄人口推算", en: "School-age projections" },
        format: "CSV",
        about: { zh: "县、市、省三级，每级每学段每年一行。", en: "County, city and province; one row per unit, stage and year." },
        fields: [
          ["level, code, name, city", { zh: "层级（county / city / province）、县级单元代码（行政区划代码）、名称、所属地市", en: "Level (county / city / province), county unit code (administrative code), name, city" }],
          ["stage, year", { zh: "学段（primary 小学 6—11 岁；junior 初中 12—14 岁）与年份", en: "Stage (primary 6–11; junior 12–14) and year" }],
          ["calibrated_2025", { zh: "2025 年校准状态（人）：推算的起点", en: "Calibrated 2025 state (persons): where the projection starts" }],
          ["low, baseline, high", { zh: "三个情景的推算值（人）：净迁移取 2020 年后完整年度观测的最小、均值、最大", en: "The three scenarios (persons): net migration at the minimum, mean and maximum of the complete annual observations since 2020" }],
          ["zero_migration", { zh: "零迁移对照（人）", en: "Zero-migration reference (persons)" }],
          ["p10, p50, p90", { zh: "模拟分布的分位数（人）；不可跨县相加", en: "Quantiles of the simulated distribution (persons); cannot be summed across counties" }],
          ["baseline_change_vs_2025_pct", { zh: "基准情景较 2025 年的变化率（%）", en: "Baseline change against 2025 (%)" }],
          ["evidence_grade", { zh: "证据等级：C 有 2024 年校准点支持、无边界与口径风险（75 个单元）；D 受边界调整、快速扩张、沈抚口径或较大校准偏差影响（25 个单元）", en: "Evidence grade: C, supported by a 2024 calibration point with no boundary or definitional risk (75 units); D, affected by boundary transfer, rapid expansion, the Shenfu definitional issue or a large calibration deviation (25 units)" }],
        ],
      },
      {
        path: `${lnBase}/liaoning_change_decomposition.csv`,
        title: { zh: "变化分解", en: "Change decomposition" },
        format: "CSV",
        about: { zh: "2025—2030 年总变化拆为队列更替与死亡、净迁移两部分，三个情景。", en: "The 2025–2030 change split into cohort replacement with mortality and net migration, for each scenario." },
        fields: [
          ["total_change, cohort_and_mortality, net_migration", { zh: "总变化及其两部分（人）", en: "Total change and its two parts (persons)" }],
          ["change_pct, cohort_pts, migration_pts", { zh: "总变化率（%）与两部分的贡献（百分点）", en: "Change (%) and the two parts' contributions (percentage points)" }],
        ],
      },
      {
        path: `${lnBase}/liaoning_total_population_2026_2030.csv`,
        title: { zh: "常住人口推算", en: "Resident population projections" },
        format: "CSV",
        about: { zh: "全省、14 个地级市和 100 个县级单元的年末常住人口：2010、2020 年普查，2025 年校准路径，2026—2030 年基准情景逐年，2030 年低、高情景与 P10—P90。", en: "Year-end resident population for the province, 14 cities and 100 county units: the 2010 and 2020 censuses, the calibrated 2025 path, the baseline for each year 2026–2030, and the 2030 low and high scenarios with P10–P90." },
        fields: [
          ["level, code, name, city", { zh: "层级（province / city / county）、县级单元代码、名称、所属地市", en: "Level (province / city / county), county unit code, name, city" }],
          ["census_2010, census_2020", { zh: "第六、七次人口普查常住人口（人），按 100 个稳定单元重组", en: "Resident population at the 2010 and 2020 censuses (persons), regrouped into the 100 stable units" }],
          ["calibrated_2025", { zh: "2025 年校准路径（人）：全省合计校准到官方的 4,131.0 万人", en: "Calibrated 2025 path (persons): the province total calibrated to the official 41.31 million" }],
          ["baseline_2026 … baseline_2030", { zh: "基准情景逐年年末常住人口（人）", en: "Baseline year-end resident population, each year (persons)" }],
          ["low_2030, high_2030, p10_2030, p90_2030", { zh: "2030 年低、高情景与模拟分布的 P10、P90（人）", en: "2030 low and high scenarios, and the P10 and P90 of the simulated distribution (persons)" }],
          ["baseline_change_vs_2025_pct", { zh: "基准情景 2025→2030 年变化率（%）", en: "Baseline change, 2025→2030 (%)" }],
        ],
      },
      {
        path: `${lnBase}/liaoning_population_accounts.csv`,
        title: { zh: "全省人口要素账", en: "Provincial population accounts" },
        format: "CSV",
        about: { zh: "2021—2030 年逐年的出生、死亡、自然增长、净迁移与年末人口（万人），三个情景各一套；2021—2025 年为官方宏观约束。", en: "Births, deaths, natural change, net migration and year-end population (10,000s) for each year 2021–2030, one set per scenario; 2021–2025 are the official totals the model is held to." },
        fields: [
          ["scenario, year, status", { zh: "情景（low / baseline / high）、年份、数据状态（official 官方 / projection 推算）", en: "Scenario (low / baseline / high), year, status (official / projection)" }],
          ["births_10k, deaths_10k, natural_change_10k", { zh: "出生、死亡与自然增长（万人）", en: "Births, deaths and natural change (10,000 persons)" }],
          ["net_migration_10k, population_end_10k", { zh: "净迁移（万人/年；2021 年不可算）与年末常住人口（万人）", en: "Net migration (10,000 a year; not computable for 2021) and year-end population (10,000)" }],
        ],
      },
      {
        path: `${lnBase}/liaoning_school_age.json`,
        title: { zh: "全部推算（JSON）", en: "All projections (JSON)" },
        format: "JSON",
        about: { zh: "探索页用的同一份数据：每个县与市的学龄与常住人口，逐年基准值、情景、区间与分解，以及全省要素账。", en: "The data the explore page draws: each county and city's school-age and resident population, with yearly baselines, scenarios, ranges and decomposition, and the provincial accounts." },
        fields: [
          ["province, cities, counties", { zh: "三个层级，各含 primary 小学、junior 初中、total 常住人口；counties 另有 code 代码、city 所属地市、grade 证据等级", en: "The three levels, each with primary, junior (lower secondary) and total (residents); counties also carry their code, city and evidence grade" }],
          ["y2025, base, low, high, zero", { zh: "2025 年校准值；base 为 2026—2030 年基准情景逐年；low、high、zero 为 2030 年低、高情景与零迁移对照", en: "The calibrated 2025 value; base, the baseline for each year 2026–2030; low, high and zero, the 2030 scenarios and the zero-migration reference" }],
          ["p10, p90, change, decomp", { zh: "2030 年模拟分布的分位数；2025→2030 年变化率（%）；队列更替与净迁移的贡献（百分点）", en: "Quantiles of the simulated 2030 distribution; the change 2025→2030 (%); what cohort replacement and net migration contribute (points)" }],
          ["accounts", { zh: "全省要素账，三个情景各 10 年；单位为万人", en: "The provincial accounts, ten years for each scenario; in units of 10,000" }],
        ],
      },
    ],
    steps: [
      { zh: "看县级数时同时看情景区间和 P10—P90；县级迁移量无法直接观测，是推算出来的。", en: "Read a county's number with its scenario range and P10–P90; county migration cannot be observed directly and is estimated." },
      { zh: "分位数（P10、P50、P90）不可跨县相加；地市与全省的分位数是在地区层面直接算的。", en: "Quantiles (P10, P50, P90) cannot be summed across counties; city and province quantiles are computed at their own level." },
      { zh: "情景不是概率区间：它们回答的是“迁移若像过去最弱、平均、最强的一年”。", en: "Scenarios are not probability intervals: they answer “if migration were like the weakest, average or strongest year so far”." },
    ],
    left: [
      { zh: "乡镇结果：乡镇边界来自第三方，许可不允许再分发。", en: "Township results: the township boundaries come from a third party whose licence forbids redistribution." },
      { zh: "100 米网格与分位数栅格、65 岁以上占比：只见于终版，数据还在核对，这里不用。", en: "The 100 m grid, the quantile rasters and the 65+ share: these exist only in the final version, whose data are still being checked." },
    ],
    version: { zh: "第 2 版 · 2026 年 12 月 · 学龄人口：三情景阶段成果（2026-11-06）；常住人口：三情景预测表（2026-11-03）", en: "Version 2 · December 2026 · school age: three-scenario stage results (2026-11-06); resident population: three-scenario tables (2026-11-03)" },
    bibtex: `@misc{lee2026liaoning,
  author = {Lee, Dongxu},
  title  = {Resident and school-age population projections for Liaoning's county units, 2026--2030},
  year   = {2026},
  note   = {Version 2. Three scenarios; resident population, primary and lower secondary},
  url    = {https://20240610ldx-hub.github.io/en/research/liaoning-school-age/download}
}`,
  },
  "us-china-export-controls": politicsDownload,
  "necessity-and-chance": institutionsDownload,
  "solar-terms": SOLAR_TERMS_DOWNLOAD,
  "yangtze-ban": yangtzeBanDownload,
  "first-bend": firstBendDownload,
  kaifeng: kaifengDownload,
  "yellow-river-silt": yellowRiverSiltDownload,
  "grain-moves-north": grainMovesNorthDownload,
  "switchboard-operators": switchboardDownload,
  "examination-mobility": examinationMobilityDownload,
  "soviet-collapse": sovietCollapseDownload,
  "birth-hours": birthHoursDownload,
  "thinning-money": thinningMoneyDownload,
  "lost-works": lostWorksDownload,
  "supply-chain": supplyDownload,
};
