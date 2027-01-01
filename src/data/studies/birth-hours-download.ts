/** What the hour-of-birth study's download page offers (data/downloads.ts). The CSV files are written by
 *  tools/birth/export.py from the four registries' own files; no record of any single birth is included. */
import type { DownloadInfo } from "../downloads";

const base = "/data/research/birth-hours";
export const birthHoursDownload: DownloadInfo = {
  intro: [
    {
      zh: "这里是研究用到的主要汇总数（日本 2014—2024 年逐日分时的计数请从 e-Stat 取）：每一组出生在一周 168 个钟点里的分布、每组的几个指标、节日和逐日的出生数、按十五分钟细分的几条曲线，以及巴西和墨西哥逐家机构的点（不含名称和代码）。",
      en: "The main aggregates the study uses (Japan’s counts by day and hour for 2014–2024 are at e-Stat): how each group of births spreads over the 168 hours of a week, the measures for each group, births on holidays and day by day, some curves cut to the quarter hour, and one unnamed point per facility for Brazil and Mexico.",
    },
    {
      zh: "原始记录来自日本 e-Stat、美国国家卫生统计中心（NCHS）、巴西 DATASUS 和墨西哥卫生部（DGIS）的公开文件，下载于 2026 年 12 月 31 日和 2027 年 1 月 1 日。少于 10 例的格子不发布。",
      en: "The source records are public files from Japan’s e-Stat, the US National Center for Health Statistics, Brazil’s DATASUS and Mexico’s health ministry, downloaded on 31 December 2026 and 1 January 2027. Cells with fewer than 10 births are not published.",
    },
  ],
  files: [
    {
      path: `${base}/week-clocks.csv`,
      title: { zh: "一周 168 格", en: "The 168 cells of a week" },
      format: "CSV",
      about: { zh: "每组出生一周里每个星期几、每个钟点各有多少。只收每格都不少于 10 例的组。", en: "Births by weekday and hour for every group whose 168 cells all hold at least 10." },
      fields: [
        ["country, year, group", { zh: "国家（jp、us、br、mx）、年份、分组（all 是全部）", en: "Country (jp, us, br, mx), year and group (all is everyone)" }],
        ["weekday, hour, births", { zh: "星期（1＝周一）、钟点（0—23）、出生数", en: "Weekday (1 = Monday), hour (0–23) and births" }],
      ],
    },
    {
      path: `${base}/summary.csv`,
      title: { zh: "每组的指标", en: "Measures for every group" },
      format: "CSV",
      about: { zh: "挪动比例、周末与工作日之比、工作时段占比、排班份额模型的参数，以及剖宫产、引产、硬膜外的占比。", en: "Share moved, weekend-to-weekday ratio, weekday daytime share, the schedule model’s parameters and the caesarean, induction and epidural shares." },
      fields: [
        ["births_hour_unknown", { zh: "出生时刻不详的例数；1—9 例时留空", en: "Births with no hour; left blank when 1 to 9" }],
        ["shifted_share, chance_floor", { zh: "挪动比例；从自然钟点随机抽同样多出生会有的 97.5% 上限", en: "Share moved, and the 97.5th percentile that chance alone would give" }],
        ["shifted_low95, shifted_high95", { zh: "自助抽样的 95% 区间（只给各国总体）", en: "Bootstrap 95% interval, whole countries only" }],
        ["scheduled_share, window_start, window_end, schedule_r2", { zh: "“其余按自然钟点、这部分排在工作日某时段”的最小二乘解和拟合优度", en: "Least-squares share scheduled into a weekday window, the window and the fit" }],
      ],
    },
    {
      path: `${base}/daily.csv`,
      title: { zh: "逐日出生数", en: "Births day by day" },
      format: "CSV",
      about: { zh: "日本（2014、2024）、巴西（2013—2023 中的各年）、墨西哥（2023）按机构类型的逐日数。", en: "Daily births by type of institution: Japan (2014, 2024), Brazil (2013–2018, 2020 and 2023) and Mexico (2023)." },
      fields: [["country, group, date, births", { zh: "国家、机构类型、日期、出生数", en: "Country, type of institution, date and births" }]],
    },
    {
      path: `${base}/holidays.csv`,
      title: { zh: "节日那一天", en: "On the holidays" },
      format: "CSV",
      about: { zh: "每个节日的出生数，和前后四周同一星期几（不含节日）的平均。", en: "Births on each holiday against the mean of the same weekday in the four weeks either side." },
      fields: [["births, same_weekday_mean, difference", { zh: "当天出生数、对照平均、相差的比例", en: "Births on the day, the comparison mean and the relative difference" }]],
    },
    {
      path: `${base}/gestational-weeks.csv`,
      title: { zh: "孕周分布", en: "Weeks of gestation" },
      format: "CSV",
      about: { zh: "美国、巴西、墨西哥各组出生的孕周构成（不足 1,000 例、或有格子少于 10 例的组不收）。日本的这张表没有孕周。", en: "Gestational age by group for the United States, Brazil and Mexico, leaving out groups under 1,000 births or with a cell under 10; Japan’s table has no weeks." },
      fields: [["weeks, share", { zh: "lt34、34-36、37—42 周和各自占比", en: "lt34, 34–36, then single weeks, and their shares" }]],
    },
    {
      path: `${base}/quarter-hours.csv`,
      title: { zh: "十五分钟一格", en: "By the quarter hour" },
      format: "CSV",
      about: { zh: "美国、巴西、墨西哥按分娩方式的一天 96 格。少于 10 例的格子空着。", en: "96 cells of a day by way of birth for the United States, Brazil and Mexico; cells under 10 are blank." },
      fields: [["country, way, from, births", { zh: "国家、分娩方式（及机构）、起始时刻、出生数", en: "Country, way of birth (and sector), start of the quarter and births" }]],
    },
    {
      path: `${base}/facilities.csv`,
      title: { zh: "逐家机构", en: "Facility by facility" },
      format: "CSV",
      about: { zh: "一年至少 500 次出生的机构，每家一行，没有名称、代码和所在地；出生数取整到百。", en: "One row per facility with at least 500 births in the year, without name, code or place; births rounded to the hundred." },
      fields: [["owner, cesarean_share, weekday_8_18_share, weekend_to_weekday", { zh: "所有制或系统、剖宫产占比、工作日 8—18 时占比、周末与工作日之比", en: "Owner or system, caesarean share, weekday 8–18 share and weekend ratio" }]],
    },
    {
      path: `${base}/caesarean-by-hour.csv`,
      title: { zh: "几点生的与怎么生的", en: "The hour and the way of birth" },
      format: "CSV",
      about: { zh: "美国医院、巴西公立与营利医院、墨西哥卫生部与私立医院，一周每个钟点的出生数和其中的剖宫产数，2023 年。", en: "Births and caesareans among them in every hour of the week in 2023: US hospitals, Brazil’s public and for-profit hospitals, Mexico’s ministry and private hospitals." },
      fields: [["group, weekday, hour, births, caesareans", { zh: "分组、星期（1＝周一）、钟点、出生数、剖宫产数", en: "Group, weekday (1 = Monday), hour, births and caesareans" }]],
    },
    {
      path: `${base}/christmas.csv`,
      title: { zh: "圣诞节前后", en: "Around Christmas" },
      format: "CSV",
      about: { zh: "2023 年 12 月 18—22、23—25、26—28 日比平时多（正）或少（负）多少例出生，“平时”分三种取法。", en: "Births above (+) or below (−) the usual on 18–22, 23–25 and 26–28 December 2023, with ‘usual’ taken three ways." },
      fields: [["group, baseline, before_18_22, holiday_23_25, after_26_28, made_up_share", { zh: "分组、对照期、三段的差额、前后两段补回的比例", en: "Group, comparison period, the three differences and the share made up before and after" }]],
    },
    {
      path: `${base}/japan-survey.csv`,
      title: { zh: "日本分年：下限与实际", en: "Japan by survey year" },
      format: "CSV",
      about: { zh: "2014、2017、2020、2023 年医疗设施调查的剖宫产与无痛分娩占比，据此算出的周末比下限，以及同年实际的周末比。", en: "Caesarean and epidural shares from the facility surveys of 2014, 2017, 2020 and 2023, the floor they imply for the weekend ratio, and the ratio observed that year." },
      fields: [
        ["year, facility, september_deliveries", { zh: "年份、机构类型（all 是医院加诊所）、当年 9 月的分娩数", en: "Year, facility type (all is hospitals plus clinics) and deliveries that September" }],
        ["cesarean_share, epidural_share", { zh: "占比；2020 年以前不统计无痛分娩", en: "Shares; epidurals are not counted before 2020" }],
        ["weekend_floor_from_cesareans, weekend_floor_even_nature", { zh: "剖宫产全排在工作日时的周末比下限：其余按自然钟点，或完全均匀", en: "Lowest weekend ratio with every caesarean on a weekday, the rest following nature or perfectly even" }],
        ["weekend_observed_whole_year", { zh: "当年全年实际的周末比", en: "Weekend ratio observed over the whole year" }],
      ],
    },
    {
      path: `${base}/japan-chosen-days.csv`,
      title: { zh: "能不能挑日子", en: "Can the day be chosen?" },
      format: "CSV",
      about: { zh: "日本 2014—2024 年：六曜各类日子、3 月 25 日至 4 月 21 日每一天、三个 2 月 29 日的出生数与平时之比。", en: "Japan, 2014–2024: births against the usual on each of the six kinds of day, on each day from 25 March to 21 April, and on three 29 Februaries." },
      fields: [
        ["test, facility, hours, item", { zh: "检验、机构（medical 是医院加诊所，natural 是助产所加自宅）、时段、哪一类日子或日期", en: "Test, facility set (medical: hospitals and clinics; natural: birth centres and home), hours, and the kind of day or date (大安 Taian, 赤口 Shakko, 先勝 Sensho, 友引 Tomobiki, 先負 Sakimake, 仏滅 Butsumetsu)" }],
        ["births, ratio_to_usual, low95, high95", { zh: "出生数、与平时之比、95% 区间（只给六曜）", en: "Births, ratio to the usual, and a 95% interval for the six-day test only" }],
      ],
    },
    {
      path: `${base}/rulers.csv`,
      title: { zh: "换一把尺子", en: "Other rulers" },
      format: "CSV",
      about: { zh: "四国在十种量法下的结果。", en: "The four countries under ten measures." },
      fields: [["measure, jp, us, br, mx", { zh: "量法与四国的数", en: "Measure and the four results" }]],
    },
  ],
  steps: [
    { zh: "比较国家或机构时，先把各格的计数按那一年每个星期几的天数折成日均，再归一化成占比。", en: "To compare groups, first divide each cell by the number of that weekday in the year, then normalise to shares." },
    { zh: "“自然钟点”不是一张单独的表：它是同国同年干预最少的出生（助产所、计划在家、医疗机构以外的阴道分娩）的 24 小时曲线，平均铺到七天。", en: "Nature’s hours are not a table of their own: take the 24-hour curve of the least medicalised births of the same country and year and spread it evenly over seven days." },
    { zh: "日本的剖宫产和硬膜外比例来自医疗设施调查（当年 9 月一个月），不在逐时计数里。", en: "Japan’s caesarean and epidural shares come from the survey of medical institutions, one September at a time, and are not in the hourly counts." },
  ],
  left: [
    { zh: "任何单个出生的记录。原始文件请从各国官方网站下载，链接在报告末尾。", en: "No record of any single birth. Download the source files from each agency; the links are at the end of the report." },
    { zh: "机构的名称、代码和所在地。", en: "Names, codes and places of facilities." },
    { zh: "别人研究里的结局数字（新生儿呼吸问题、剖宫产率等）。请引原论文。", en: "Outcome figures from other studies (newborn breathing problems, caesarean rates and so on); cite the papers themselves." },
  ],
  version: { zh: "第 1 版 · 2027 年 1 月 1 日", en: "Version 1 · 1 January 2027" },
  bibtex: `@misc{lee2027birthhours,
  author = {Lee, Dongxu},
  title  = {The hour of birth: the same tools, a different week},
  year   = {2027},
  note   = {Version 1. Registry files downloaded on 31 December 2026 and 1 January 2027},
  url    = {https://20240610ldx-hub.github.io/en/research/birth-hours/download}
}`,
};
