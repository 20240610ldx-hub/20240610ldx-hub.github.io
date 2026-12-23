/**
 * The export-control study: the documents by which the United States and China have controlled exports
 * to each other or to everyone since 7 October 2022, entered one by one on a ledger strip
 * (views/LedgerView.astro). The records are in politics-measures.ts, the report in
 * data/analysis/politics.ts, the files in public/data/research/us-china-export-controls/.
 */
import type { DotGroup, Study, Tone } from "../research";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });

export const politics: Study = {
  slug: "us-china-export-controls",
  field: "social",
  topic: "politics",
  date: "2026-12-22",
  cover: { scene: "gv-rules", tone: "gray" },
  pages: ["overview", "download"],
  title: { zh: "两份清单：中美出口管制，逐份登记", en: "Two lists: US and Chinese export controls, document by document" },
  dek: {
    zh: "从 2022 年 10 月 7 日起，两国政府公布了哪些出口管制？哪些已经生效，哪些还只是拟议，哪些停了下来？这里只用两国政府自己发布的文件，57 份，逐份读过原文。",
    en: "Since 7 October 2022, which export controls have the two governments announced, which took effect, which are still proposals and which are on hold? Told only from their own documents: 57 of them, each read in the original.",
  },
  period: { zh: "2022 年 10 月 — 2026 年 12 月", en: "October 2022 – December 2026" },
  hero: [
    {
      text: { zh: "57 份文件，今天有效的是 34 份。", en: "Of 57 documents, 34 are in force today." },
      from: { zh: "发现 01 · 状态", en: "Finding 01 · Status" },
    },
    {
      text: { zh: "四份公告在生效前一天暂停，从未生效。", en: "Four announcements were suspended the day before they were due and never took effect." },
      from: { zh: "发现 02 · 暂停", en: "Finding 02 · Suspension" },
    },
    {
      text: { zh: "没有一份文件说自己在回应对方。", en: "No document says it answers the other side." },
      from: { zh: "发现 05 · 间隔", en: "Finding 05 · Intervals" },
    },
  ],
  intro: {
    before: { zh: "这项研究逐份登记了两国政府公布的", en: "This study entered" },
    count: "57",
    after: { zh: "份出口管制文件，把已生效的、拟议的和暂停的分开。", en: "export-control documents of the two governments one by one, keeping those in force apart from proposals and suspensions." },
    tail: { zh: "下面是它们说明的。", en: "Here is what they show." },
  },
  dots: {
    caption: { zh: "每个点是一份文件，按今天的状态归堆。", en: "Each dot is one document, grouped by where it stands today." },
    unit: "份",
    groups: [
      C("生效中", "In force", 34, "olive"),
      C("暂停或部分暂停", "Suspended, in full or part", 8, "clay"),
      C("待生效", "Not yet in force", 2, "sky"),
      C("征求意见", "Proposed", 3, "heather"),
      C("已被取代、定稿或撤销", "Replaced, adopted or withdrawn", 10, "gray"),
    ],
  },
  findings: [
    {
      id: "in-force",
      more: "status",
      title: { zh: "57 份文件，今天有效的是 34 份", en: "Of 57 documents, 34 are in force today" },
      deck: [],
      body: [
        {
          zh: "美国 18 份，中国 16 份。另有 7 份暂停、1 份部分暂停、2 份还没到生效日、3 份停在征求意见，其余 10 份已被取代、定稿或撤销。",
          en: "Eighteen are American and sixteen Chinese. Seven more are suspended, one is suspended in part, two are not yet in force and three are still proposals; the other ten have been replaced, adopted or withdrawn.",
        },
      ],
    },
    {
      id: "paused",
      more: "pause",
      title: { zh: "2025 年秋天的两组管制先后暂停，现在写明到同一天", en: "Two sets of controls from autumn 2025 were suspended in turn, now to the same day" },
      deck: [],
      body: [
        {
          zh: "美国的关联公司规则和中国 2025 年 10 月 9 日的六份公告都已暂停，写明的终止日都是 2027 年 1 月 10 日。",
          en: "The American affiliates rule and the six Chinese announcements of 9 October 2025 are all suspended, with the same last day: 10 January 2027.",
        },
      ],
    },
    {
      id: "items",
      more: "items",
      title: { zh: "两份清单管的多半不是同一批东西", en: "The two lists mostly control different things" },
      deck: [],
      body: [
        {
          zh: "芯片和芯片设备只在美国一侧，镓和稀土只在中国一侧；石墨、无人机和钨两边都有。",
          en: "Chips and chip tools are only on the American side, gallium and rare earths only on the Chinese; graphite, drones and tungsten are on both.",
        },
      ],
    },
    {
      id: "notice",
      more: "notice",
      title: { zh: "从公布到生效，两边留的时间不一样", en: "The two sides leave different amounts of time between announcement and force" },
      deck: [],
      body: [
        {
          zh: "美国多数规则在公布后 6 天之内生效；中国的公告要么当天生效，要么留大约一个月。",
          en: "Most American rules took effect within six days; Chinese announcements either applied at once or gave about a month.",
        },
      ],
    },
    {
      id: "intervals",
      more: "intervals",
      title: { zh: "两边的日期隔得近，但没有一份文件说自己在回应对方", en: "The dates sit close together, but no document says it answers the other side" },
      deck: [],
      body: [
        {
          zh: "按公布日排列，从一边换到另一边有 26 次，相隔的中位数是 14 天。这只是日期，不是因果。",
          en: "In order of announcement the side changes 26 times, with a median interval of 14 days. That is a matter of dates, not of cause.",
        },
      ],
    },
  ],
  method: {
    lead: {
      zh: "收录规则在查找之前写定，57 份文件逐份打开原文，记下公布日、生效日、管制内容和今天的状态。",
      en: "The rule for inclusion was written before the search; all 57 documents were opened and read for their dates, what they control and where they stand today.",
    },
    steps: [],
  },
  caveat: {
    zh: "这里只统计两国主管部门正式发布、按物项或用途设定的出口管制文件，不含点名企业的清单、关税和对第三国的措施。状态截至 2026 年 12 月 22 日。间隔天数只描述日期，不说明因果。本页不是法律意见；引用请以两国政府发布的原文为准。",
    en: "Only formally published export controls set by item or use are counted; lists of named companies, tariffs and measures on third countries are not. Status is as of 22 December 2026. Intervals describe dates, not causes. This page is not legal advice; to quote, use the documents the two governments published.",
  },
  avail: { line: { zh: "57 份文件的全部字段都可以下载。", en: "Every field of the 57 records can be downloaded." } },
  closing: {
    statement: { zh: "公布、生效和还在有效，是三件要分开记的事。", en: "Announced, in force, and still in force are three things to be written down separately." },
    links: [{ label: { zh: "下载数据", en: "Download the data" }, href: "/research/us-china-export-controls/download" }],
  },
};
