/** What the examination study's download page offers (data/downloads.ts). The files are written by
 *  tools/keju/build.py from the CBDB release named there; they are counts and a small sample of historical
 *  persons, shared under CBDB's CC BY-NC-SA 4.0. */
import type { DownloadInfo } from "../downloads";
import D from "./examination-mobility-data.json";

const base = "/data/research/examination-mobility";
export const examinationMobilityDownload: DownloadInfo = {
  intro: [
    {
      zh: `这里是研究自己数出来的几张表：各科进士按 32 种定义算的寒门比例、按南北中卷的分布、清代各省份额、洪武二十六年分区人口，以及一份 ${D.sampleN} 名进士的抽样。`,
      en: `The tables this study counted itself: the share of newcomers per examination under 32 definitions, the split between the southern, northern and central rolls, the Qing provinces’ shares, the population of 1393 by roll, and a sample of ${D.sampleN} graduates.`,
    },
    {
      zh: `进士与亲属数据来自中国历代人物传记资料库（CBDB）版本 ${D.release}，只取 2026 年 6 月 2 日单机版发布之前录入、且在单机版数据量以内的记录；这部分按 CC BY-NC-SA 4.0 授权，这里的表沿用同一授权。人口来自《明史》地理志。`,
      en: `Graduate and kin data come from the China Biographical Database (CBDB), release ${D.release}, limited to records entered before the standalone release of 2 June 2026 and within its volume. Those are licensed CC BY-NC-SA 4.0, and these tables are shared under the same licence. Population is from the History of the Ming.`,
    },
  ],
  files: [
    {
      path: `${base}/humble_share_by_exam.csv`,
      title: { zh: "各科寒门比例，32 种定义", en: "Share of newcomers by examination, 32 definitions" },
      format: "CSV",
      about: { zh: `${D.allRosters} 场考试，每场 32 行。`, en: `${D.allRosters} examinations, 32 rows each.` },
      fields: [
        ["year, roster, jinshi", { zh: "年份、名录、该录中的进士数", en: "Year, roster and the graduates it records" }],
        ["definition", { zh: "father_only 只看父亲；three_generations 父祖曾祖；另加 degrees 功名、shengyuan 生员、honours 荣衔、brothers 兄弟", en: "father_only or three_generations; plus degrees, shengyuan, honours and brothers" }],
        ["share_without_credential_pct", { zh: "按该定义无身份者的百分比", en: "Per cent with no credential under that rule" }],
      ],
    },
    {
      path: `${base}/family_stock_model.csv`,
      title: { zh: "寒门比例与官宦存量", en: "Newcomers and the stock of official families" },
      format: "CSV",
      about: { zh: "1430—1610 年各科，连同按进士存量推算的数。", en: "Examinations of 1430–1610 with the figure implied by the stock of graduates." },
      fields: [
        ["humble_pct", { zh: "三代无官者百分比", en: "Per cent with no office in three generations" }],
        ["jinshi_of_previous_90_years", { zh: "前九十年资料库收录的进士人数", en: "Graduates in the database over the previous ninety years" }],
        ["model_pct", { zh: "一参数模型的推算值", en: "Figure from the one-parameter model" }],
      ],
    },
    {
      path: `${base}/ming_rolls_by_exam.csv`,
      title: { zh: "南北中卷分布", en: "Southern, northern and central rolls" },
      format: "CSV",
      about: { zh: "明代进士不少于 40 人的年份。", en: "Ming years with at least 40 graduates." },
      fields: [
        ["placed", { zh: "能确定归卷的人数", en: "Graduates whose roll could be fixed" }],
        ["south_pct, north_pct, central_pct", { zh: "占能归卷者的百分比", en: "Per cent of those placed" }],
      ],
    },
    {
      path: `${base}/qing_provinces.csv`,
      title: { zh: "清代各省进士份额", en: "Qing graduates by province" },
      format: "CSV",
      about: { zh: "五个时期各省所占百分比；第一段在分省取中以前。", en: "Each province’s per cent in five periods; the first is before the provincial quotas." },
      fields: [["province, 1646-1711_pct …", { zh: "省名与各时期百分比；八旗单列", en: "Province and per cent per period; the Banners are listed separately" }]],
    },
    {
      path: `${base}/population_1393.csv`,
      title: { zh: "洪武二十六年分区人口", en: "Population of 1393 by roll" },
      format: "CSV",
      about: { zh: "各府、布政司口数和所属卷。", en: "Mouths by prefecture or province, with its roll." },
      fields: [["roll, area, mouths", { zh: "s 南卷，n 北卷，c 中卷", en: "s south, n north, c central" }]],
    },
    {
      path: `${base}/sample.json`,
      title: { zh: "抽样进士", en: "A sample of graduates" },
      format: "JSON",
      about: { zh: `${D.sampleN} 名 1430—1610 年的进士及其父、祖、曾祖的官职和功名。`, en: `${D.sampleN} graduates of 1430–1610 with the posts and degrees of three generations.` },
      fields: [
        ["y, name, rank, age", { zh: "年份、姓名、名次、年龄", en: "Year, name, rank and age" }],
        ["kin, bro", { zh: "三代的官职功名；兄弟人数和其中有身份的人数", en: "Posts and degrees of three generations; brothers and how many had any" }],
        ["mask", { zh: "按位记录在哪些定义下算寒门", en: "Bit mask of the definitions under which the person counts as a newcomer" }],
      ],
    },
  ],
  steps: [
    {
      zh: "humble_share_by_exam.csv 里早于 1430 年的几榜几乎不记祖上官职，不要拿来比趋势。",
      en: "Rosters before 1430 in humble_share_by_exam.csv record almost no posts; do not use them for trends.",
    },
    {
      zh: "寒门比例混着名额、官宦存量和相对机会三个量，单看它说明不了公平与否。",
      en: "The share of newcomers mixes places, the stock of official families and relative chance; it says little about fairness by itself.",
    },
    {
      zh: "复算请用 tools/keju/build.py 和同一版本的 CBDB。引用时请一并注明 CBDB 的版本。",
      en: "To recount, run tools/keju/build.py on the same CBDB release, and name the release when citing.",
    },
  ],
  left: [
    { zh: "CBDB 数据库本身。请从它的官方发布处下载。", en: "The CBDB database itself; get it from its official releases." },
    { zh: "高考与高校招生数。请直接引国家统计局年鉴。", en: "Gaokao and enrolment figures; cite the statistical yearbook." },
    { zh: "《无声的革命》与潘光旦、费孝通文章里的表。请引原书原文。", en: "The tables of A Silent Revolution and of Pan and Fei’s article; cite the originals." },
  ],
  licence: {
    text: {
      zh: "进士名录的计数、抽样和由它算出的表来自 CBDB，按知识共享署名—非商业性使用—相同方式共享 4.0 国际许可（CC BY-NC-SA 4.0）发布：可以复制、改编、再发布，但须注明 CBDB 及版本，不得用于商业目的，改编后的数据沿用同一许可。分区人口表抄自《明史》，原文属公有领域。",
      en: "The counts, the sample and the tables worked from the graduate rosters come from CBDB and are released under Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0): copy, adapt and republish them with credit to CBDB and the release, not for commercial use, and under the same licence. The population table is transcribed from the History of the Ming, which is in the public domain.",
    },
    label: { zh: "许可全文（CC BY-NC-SA 4.0）", en: "Read the licence (CC BY-NC-SA 4.0)" },
    href: { zh: "https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans", en: "https://creativecommons.org/licenses/by-nc-sa/4.0/" },
  },
  version: { zh: "第 1 版 · 2026 年 12 月 31 日", en: "Version 1 · 31 December 2026" },
  bibtex: `@misc{lee2026examinations,
  author = {Lee, Dongxu},
  title  = {Who gets through: a ledger of mobility from the imperial examinations to the gaokao},
  year   = {2026},
  note   = {Version 1. Counts from CBDB ${D.release}},
  url    = {https://20240610ldx-hub.github.io/en/research/examination-mobility/download}
}`,
};
