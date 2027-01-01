/** What the lost-works download page offers (data/downloads.ts). The files are written by tools/lost/build.py. */
import type { DownloadInfo } from "../downloads";

const base = "/data/research/lost-works";

export const lostWorksDownload: DownloadInfo = {
  intro: [
    {
      zh: "研究用到的派生数据都在这里：《汉志》逐条编码、《隋志》分类重数、中世纪抄本的复算与检验、历代藏书量、网页与数据衰减、无声电影分制片厂的存佚，以及出土简帛与书目的比对。",
      en: "Everything derived for the study: the Han list coded title by title, the Sui bibliography recounted by class, the recomputation and tests on medieval manuscripts, court library holdings, the decay of web pages and research data, silent films by studio, and the excavated texts set against the book list.",
    },
    {
      zh: "《汉志》《隋志》原文为公有领域文献，转录来自维基文库（CC BY-SA 4.0）。抄本派生表来自 Kestemont 团队公开数据，沿用 CC BY-SA 4.0。其余数字摘自注明的论文与报告。脚本在网站仓库 tools/lost/。",
      en: "The two bibliographies are public-domain texts transcribed by Wikisource (CC BY-SA 4.0). The manuscript tables derive from the Kestemont team’s public data and keep CC BY-SA 4.0. Other figures are taken from the papers and reports named. The scripts are in the site repository under tools/lost/.",
    },
  ],
  files: [
    {
      path: `${base}/hanshu_bibliography_coded.csv`,
      title: { zh: "《汉志》逐条编码", en: "The Han bibliography, coded" },
      format: "CSV",
      about: { zh: "629 条，每条一部书。", en: "629 rows, one per title." },
      fields: [
        ["division, category, title, count, unit", { zh: "略、类、书名、篇卷数和单位（按简体）", en: "Division, class, title, number of chapters or scrolls and unit (simplified characters)" }],
        ["status", { zh: "E 传世，P 部分传世，Q 有同名书但存疑，X 出土重见，L 佚", en: "E transmitted, P partly, Q a book of that name but disputed, X recovered by excavation, L lost" }],
        ["held_in_656, book_of_sui", { zh: "656 年是否仍有著录；《隋志》中的对应书名", en: "Whether still recorded in 656; the matching entry in the Sui bibliography" }],
        ["note", { zh: "编码理由；直接按佚处理的留空", en: "Reason for the code; empty where a title is simply counted as lost" }],
      ],
    },
    {
      path: `${base}/gu_shi_tables_against_this_coding.csv`,
      title: { zh: "与顾实“见存”表对照", en: "Against Gu Shi’s tables of surviving books" },
      format: "CSV",
      about: { zh: "顾实两张表列出的书，和本研究记传世、部分传世的书，逐条并列。", en: "Every title in Gu Shi’s two tables or counted here as surviving, side by side." },
      fields: [
        ["category, title", { zh: "类、书名（按简体）", en: "Class and title (simplified characters)" }],
        ["gu_shi_table", { zh: "classics：六艺今古文表；genuine、forged、doubtful：百家表的真、伪、疑栏；空白：两表未列", en: "classics: his table of the six arts; genuine, forged, doubtful: the columns of his table of the other schools; empty: in neither" }],
        ["this_study_status", { zh: "E、P、Q、X、L，含义同逐条编码表", en: "E, P, Q, X or L, as in the coded bibliography" }],
      ],
    },
    {
      path: `${base}/book_of_sui_by_category.csv`,
      title: { zh: "《隋志》分类重数", en: "The Sui bibliography by class" },
      format: "CSV",
      about: { zh: "各类现存条数、注中所记亡书数，和史官自报的两个总数。", en: "Books held and lost titles named in the notes, per class, beside the compilers’ own two totals." },
      fields: [["entries_held, lost_titles_named, stated_held, stated_including_lost", { zh: "本研究数出的现存条数、亡书名数；《隋志》自报现存部数、连亡书部数（只报现存数的类最后一栏空）", en: "Counted here: entries held and lost titles named; the treatise’s totals held and including lost (the last column is empty where it gives only the number held)" }]],
    },
    {
      path: `${base}/kestemont_recomputed.csv`,
      title: { zh: "中世纪抄本复算", en: "Medieval manuscripts, recomputed" },
      format: "CSV",
      about: { zh: "六种传统和合计：观测值、估计值、95% 区间、iChao1、均分情景和论文原值。", en: "Six traditions and the union: observed counts, estimates with 95% intervals, iChao1, the equal-shares scenario and the paper’s figures." },
      fields: [["works_survival, documents_survival, works_survival_if_even", { zh: "作品与抄本的存世率；假设抄本均分时的作品存世率", en: "Survival of works and of manuscripts; survival of works had copies been shared equally" }]],
    },
    { path: `${base}/subsample_test.csv`, title: { zh: "子抽样检验", en: "Subsampling test" }, format: "CSV", about: { zh: "抽取 10%—100% 抄本时的观测作品数与 Chao1 估计（300 次平均及 10/90 分位）。", en: "Works seen and Chao1 when 10% to 100% of manuscripts are drawn (mean of 300 runs, 10th and 90th percentiles)." } },
    { path: `${base}/sensitivity_work_boundaries.csv`, title: { zh: "“一部作品”界线的敏感性", en: "Where one work ends" }, format: "CSV", about: { zh: "把十分之一孤本并入别的作品，或把十分之一多抄本作品拆开后的存世率。", en: "Survival of works after merging a tenth of single-copy works, or splitting a tenth of multi-copy ones." } },
    { path: `${base}/half_lives.csv`, title: { zh: "丢掉一半要多少年", en: "Years to lose half" }, format: "CSV", about: { zh: "由各节比例按均匀丢失换算，只比量级。", en: "Converted from each section’s shares assuming even loss; orders of magnitude only." } },
    { path: `${base}/court_library_holdings.csv`, title: { zh: "历代国家藏书量", en: "Court library holdings" }, format: "CSV", about: { zh: "《隋志》序与牛弘表所记卷数和灾变；《七略》与 431 年两个数据《古今书最》。", en: "Scroll counts and disasters from the Sui preface and Niu Hong’s memorial; the Seven Summaries and 431 figures from an older table of court catalogues." } },
    { path: `${base}/silent_features_by_studio.csv`, title: { zh: "无声长片，按片厂", en: "Silent features by studio" }, format: "CSV", about: { zh: "Pierce (2013) 表 1 转录，并算存世率。", en: "Table 1 of Pierce (2013), transcribed, with survival shares." } },
    { path: `${base}/web_pages_pew.csv`, title: { zh: "网页失效比例", en: "Web pages no longer accessible" }, format: "CSV", about: { zh: "Pew (2024) 图 1 的逐年数值。", en: "Yearly values read from Pew’s first chart (2024)." } },
    { path: `${base}/research_data_by_age.csv`, title: { zh: "动植物形态测量论文的数据，按论文年龄", en: "Research data by article age" }, format: "CSV", about: { zh: "Vines (2014) 表 1 中得到明确回复的部分。", en: "The informative replies in Table 1 of Vines (2014)." } },
    { path: `${base}/tomb_texts_against_the_catalogue.csv`, title: { zh: "出土文本与《汉志》", en: "Excavated texts and the Han list" }, format: "CSV", about: { zh: "银雀山一号墓、马王堆三号墓 39 种文本，能否在《汉志》找到及理由。", en: "39 texts from Yinqueshan Tomb 1 and Mawangdui Tomb 3: whether the Han list has them, and why." } },
  ],
  steps: [
    { zh: "《汉志》的状态是研究者判断。改动任何一条后，重新计算比例即可。", en: "The statuses are the researcher’s judgements. Change any line and recount." },
    { zh: "历代藏书量出自不同机构、不同口径，只能比量级。", en: "Library counts come from different institutions on different bases; compare orders of magnitude only." },
    { zh: "引用论文数字时请引原论文。", en: "Cite the original papers for their figures." },
  ],
  left: [
    { zh: "原始的维基文库文本、Kestemont 团队的电子表格、论文与报告 PDF。脚本会从原处下载。", en: "The Wikisource texts, the Kestemont spreadsheets and the papers: the scripts fetch them from their sources." },
    { zh: "Vines (2014) 的逐篇数据（脚本从 Zenodo 下载）和国会图书馆无声电影数据库（拒绝自动访问，未取得）。", en: "The paper-by-paper file of Vines (2014), which the scripts fetch from Zenodo, and the Library of Congress silent-film database, which refuses automated access and was not obtained." },
  ],
  version: { zh: "第 1 版 · 2027 年 1 月 1 日", en: "Version 1 · 1 January 2027" },
  bibtex: `@misc{lee2027lostworks,
  author = {Lee, Dongxu},
  title  = {How much is lost: a two-thousand-year-old book list, medieval manuscripts and dead links},
  year   = {2027},
  note   = {Version 1. Sources read by 1 January 2027},
  url    = {https://20240610ldx-hub.github.io/en/research/lost-works/download}
}`,
};
