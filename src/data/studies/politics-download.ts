/** The export-control study's download page: files written by tools/ledger/export.mjs. */
import type { DownloadInfo } from "../downloads";

const base = "/data/research/us-china-export-controls";

export const politicsDownload: DownloadInfo = {
  intro: [
    {
      zh: "这里是纸带上的 57 份文件：每份的编号、公布日、生效日、管制内容、今天的状态和原文地址，另有两边相隔的天数和每份文件经过的各个阶段。",
      en: "These are the 57 documents on the strip: number, date announced, date in force, what is controlled, where it stands today and the address of the text, with the days between the two sides and the stages each document has been through.",
    },
    {
      zh: "标题和一句话说明是作者对原文的概括，不是官方译文或官方摘要。全部文件在 2026 年 12 月 22 日读过。",
      en: "Titles and one-sentence descriptions are the author's summaries, not official translations or abstracts. All documents were read on 22 December 2026.",
    },
  ],
  files: [
    {
      path: `${base}/measures.csv`,
      title: { zh: "文件登记表", en: "The records" },
      format: "CSV",
      about: { zh: "每份文件一行，按公布日排列。中英文字段并列。", en: "One row per document, by date of announcement, with Chinese and English fields side by side." },
      fields: [
        ["id", { zh: "本研究给的编号，美国以 us- 开头，中国以 cn- 开头", en: "This study's identifier: us- for American documents, cn- for Chinese" }],
        ["number_zh / number_en", { zh: "文件自己的编号", en: "The document's own number" }],
        ["issued_by_or_citation", { zh: "美国：《联邦公报》卷页；中国：发布部门", en: "United States: Federal Register citation; China: issuing ministries" }],
        ["announced", { zh: "公布日。美国取公开备查日，中国取网页发布日", en: "Date announced: public inspection (US) or publication online (China)" }],
        ["in_force", { zh: "文件写明的生效日；征求意见稿为空", en: "The date the document sets for taking effect; empty for proposals" }],
        ["notice_days", { zh: "公布到生效的天数", en: "Days from announcement to force" }],
        ["title_* / what_*", { zh: "作者拟的标题和一句话说明", en: "The author's title and one-sentence description" }],
        ["state", { zh: "今天的状态：force 生效中，part 部分暂停，paused 暂停，due 待生效，draft 征求意见，adopted 已定稿，replaced 已被取代，withdrawn 已撤销", en: "Status today: force, part (suspended in part), paused (suspended), due (not yet in force), draft (proposed), adopted, replaced, withdrawn" }],
        ["state_date", { zh: "这一状态开始的日子；暂停的，是写明的终止日", en: "The day the status began or, for a suspension, the last day set for it" }],
        ["suspended_from / suspended_until", { zh: "暂停的起止日", en: "First and last day of the suspension" }],
        ["days_applied", { zh: "到 2026 年 12 月 22 日实际有效的天数；部分暂停和部分实施的按其余部分或已实施的部分计", en: "Days actually in force up to 22 December 2026; where only part was suspended or applied, the part that applied is counted" }],
        ["materials", { zh: "纸带上的物项：ga 镓，gr 石墨，re 稀土，ch 芯片，eq 芯片设备，uav 无人机", en: "Items followed on the strip: ga gallium, gr graphite, re rare earths, ch chips, eq chip tools, uav drones" }],
        ["changes", { zh: "它修订、暂停、延长或撤销的其他文件", en: "Other documents it revises, suspends, extends or withdraws" }],
        ["names_other_side", { zh: "是否写出对方国名（美国看标题和摘要，中国看标题和正文）", en: "Whether it names the other country (US: title and summary; China: title and text)" }],
        ["says_it_responds", { zh: "文件是否说自己在回应对方的措施；全部为 0", en: "Whether the document says it answers a measure of the other side; 0 throughout" }],
        ["days_since_other_side", { zh: "距对方上一份文件的天数", en: "Days since the other side's last document" }],
        ["url / read", { zh: "原文地址和阅读日期", en: "Address of the text, and the day it was read" }],
      ],
    },
    {
      path: `${base}/intervals.csv`,
      title: { zh: "两边相隔的天数", en: "Intervals between the sides" },
      format: "CSV",
      about: { zh: "按公布日排列，每次从一边换到另一边记一行，共 26 行。", en: "One row for each time the side changes in order of announcement, 26 in all." },
      fields: [
        ["from / from_side / from_date", { zh: "前一份文件、哪一边、公布日", en: "The earlier document, its side and date" }],
        ["to / to_side / to_date", { zh: "后一份文件、哪一边、公布日", en: "The later document, its side and date" }],
        ["days", { zh: "相隔天数", en: "Days between them" }],
      ],
    },
    {
      path: `${base}/spans.csv`,
      title: { zh: "各个阶段", en: "Stages" },
      format: "CSV",
      about: { zh: "每份文件经过的阶段和起止日，可以用来重画第一张图。", en: "The stages each document has been through, with their dates; enough to redraw the second figure." },
      fields: [
        ["id / side", { zh: "文件编号和哪一边", en: "The document and its side" }],
        ["span", { zh: "wait 等待生效，draft 征求意见，force 有效，pause 暂停", en: "wait (before its date), draft (out for comment), force (in force), pause (suspended)" }],
        ["from / to", { zh: "起止日；到 2026 年 12 月 22 日为止", en: "First and last day, up to 22 December 2026" }],
      ],
    },
    {
      path: `${base}/ledger.json`,
      title: { zh: "全部数据", en: "Everything" },
      format: "JSON",
      about: { zh: "同样的内容放在一个文件里，另含状态和物项的定义，以及把一边日期整体错开后重算的间隔。", en: "The same content in one file, with the definitions of statuses and items and the intervals worked out again after shifting one side's dates." },
    },
  ],
  steps: [
    { zh: "要引用某一项管制，先从 url 打开原文，再看 state 和 state_date。", en: "To cite a control, open the text at url first, then look at state and state_date." },
    { zh: "只看已生效的，筛 state = force；要包括部分暂停的，再加 part。", en: "For documents in force, filter state = force; add part to include the one suspended in part." },
    { zh: "days_since_other_side 按全部文件算。只看一种物项时，要在筛选以后重新计算。", en: "days_since_other_side is worked out over all documents. After filtering by item, work it out again." },
    { zh: "文件是 UTF-8 编码。用 Excel 打开中文出现乱码时，从“数据”里导入并选 UTF-8。", en: "Files are UTF-8. If Excel garbles the Chinese, import the file from the Data tab and choose UTF-8." },
  ],
  left: [
    { zh: "点名企业的清单及其增删，例如实体清单、出口管制管控名单、不可靠实体清单。", en: "Lists of named companies and changes to them, such as the Entity List and China's export-control and unreliable-entity lists." },
    { zh: "关税、投资审查、制裁、进口限制，以及只针对第三国的措施。", en: "Tariffs, investment screening, sanctions, import restrictions, and measures aimed only at third countries." },
    { zh: "只为落实多边机制决定的规则、军品和枪支、易制毒化学品、一般贸易的配额与许可证。", en: "Rules that only carry out decisions of multilateral regimes, arms and firearms, drug precursors, and the ordinary quotas and licences of trade." },
    { zh: "发言人的表态、新闻稿和联合声明。它们不是法规文件。", en: "Spokespersons' statements, press releases and joint statements, which are not legal instruments." },
  ],
  version: { zh: "2026 年 12 月 22 日版", en: "Version of 22 December 2026" },
  bibtex: `@misc{lee2026twolists,
  author = {Lee, Dongxu},
  title  = {Two lists: US and Chinese export controls, document by document},
  year   = {2026},
  month  = dec,
  url    = {https://20240610ldx-hub.github.io/en/research/us-china-export-controls/download}
}`,
};
