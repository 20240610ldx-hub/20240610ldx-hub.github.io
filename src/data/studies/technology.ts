/**
 * The "promised years" study: public promises that a new technology would arrive by a named year,
 * each set against what had happened by 22 December 2026. The records, their sources and the rule
 * they were chosen by are in forms/promises.json and on the study's download page. A promise is
 * judged only on whether it was met, never on why, nor on whether its maker believed it.
 */
import type { DotGroup, Study, Tone } from "../research";
import { ABSENT, N, TECHS, tally, DUE, type Tech } from "../forms/board";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });
const groups = (["M", "F", "D", "B"] as Tech[]).flatMap((t) => {
  const n = tally(DUE.filter((p) => p.t === t)), name = TECHS[t].name;
  return [
    C(`${name.zh} · 做到`, `${name.en} · done`, n.kept + n.late, "olive"),
    C(`${name.zh} · 没有来`, `${name.en} · not here`, n.missed + n.given, "clay"),
  ];
});

export const technology: Study = {
  slug: "promised-years",
  field: "natural",
  topic: "technology",
  date: "2026-12-22",
  cover: { scene: "gv-rules", tone: "cactus" },
  pages: ["overview", "download"],
  title: { zh: "说好的那一年：新技术的到来日期会推迟多少", en: "The year they named: how far the arrival of new technology slips" },
  dek: {
    zh: `重返月球、核聚变、无人车、固态电池车：${N.all} 项写明年份的公开承诺，到今天 ${N.due} 项有了结局，按时的 ${N.kept} 项，晚到的 ${N.late} 项，${ABSENT} 项没有来。`,
    en: `The Moon, fusion, driverless cars, solid-state batteries: of ${N.all} public promises that named a year, ${N.due} have run their course. ${N.kept} came on time, ${N.late} came late and ${ABSENT} are not here.`,
  },
  period: { zh: "2004—2026 年", en: "2004–2026" },
  hero: [
    {
      text: { zh: `${N.y2020.due} 项承诺落在 2020 年，这一年过完，一项也没有做到。`, en: `Eight promises fell due in 2020, and the year ended with none of them met.` },
      from: { zh: "发现 01 · 按时", en: "Finding 01 · On time" },
    },
    {
      text: { zh: "ITER 的日期说了五次，每次都还差九年或十年。", en: "ITER has named five dates, each of them nine or ten years off." },
      from: { zh: "发现 04 · 改期", en: "Finding 04 · Re-dating" },
    },
    {
      text: { zh: `说三年以后的事，${N.far.due} 项里只有 ${N.far.kept} 项按时。`, en: `Of ${N.far.due} promises for three or more years ahead, ${N.far.kept} came on time.` },
      from: { zh: "发现 03 · 远近", en: "Finding 03 · Distance" },
    },
  ],
  intro: {
    before: { zh: "这项研究收集了", en: "This study gathered" },
    count: String(N.all),
    after: { zh: "项写明年份的公开承诺，一项一项去看那一年过完时发生了什么。", en: "public promises that named a year, and looked up what had happened when each year was over." },
    tail: { zh: "下面是查到的结果。", en: "Here is what turned up." },
  },
  dots: {
    caption: { zh: "每个点是一项已有结局的承诺，按技术归堆；颜色表示做到了没有。", en: "Each dot is one promise with a result, grouped by technology; colour shows whether it was met." },
    unit: "项",
    key: [
      { tone: "olive", label: { zh: "做到了，按时或晚到", en: "Done, on time or late" } },
      { tone: "clay", label: { zh: "没有来", en: "Not here" } },
    ],
    groups,
  },
  findings: [
    {
      id: "on-time",
      more: "kept",
      title: { zh: "年份到了，七项里有一项按时", en: "When the year came, one promise in seven had been met" },
      deck: [],
      body: [
        {
          zh: `到期的 ${N.due} 项里，按时 ${N.kept} 项，晚到 ${N.late} 项，${N.missed} 项年份已过还没有做到，${N.given} 项撤回或改期。`,
          en: `Of the ${N.due} that have run their course, ${N.kept} came on time and ${N.late} late; ${N.missed} are past their year and not done, and ${N.given} were withdrawn or re-dated.`,
        },
      ],
    },
    {
      id: "how-late",
      more: "slip",
      title: { zh: `晚到的晚一到十年，没到的已经等了一到十年`, en: "The late ones took one to ten years more; the absent are already one to ten years past" },
      deck: [],
      body: [
        {
          zh: `晚到的中位数是 ${N.lateMid} 年，到期未到的已等的中位数是 ${N.missMid} 年，后一个数还会变大。`,
          en: `The median delay is ${N.lateMid} years for those that came, and ${N.missMid} years so far for those still awaited, a figure that will grow.`,
        },
      ],
    },
    {
      id: "near-and-far",
      more: "lead",
      title: { zh: "说两年以内的事还有几分准，再远就几乎都不准", en: "A date within two years is worth something; a date further off seldom holds" },
      deck: [],
      body: [
        {
          zh: `两年以内的 ${N.near.due} 项里 ${N.near.kept} 项按时，三年以后的 ${N.far.due} 项里 ${N.far.kept} 项。`,
          en: `Within two years, ${N.near.kept} of ${N.near.due} came on time; at three years or more, ${N.far.kept} of ${N.far.due}.`,
        },
      ],
    },
    {
      id: "same-distance",
      more: "moves",
      title: { zh: "日期一改再改，距离不一定变短", en: "The date moves on, and the distance may stay the same" },
      deck: [],
      body: [
        {
          zh: "ITER 从 2007 年到 2024 年说过五个年份，每次都还差九年或十年。NASA 的登月日期也改过六次，距离却从十六年缩到了两年。",
          en: "Between 2007 and 2024 ITER named five years, each nine or ten years off. NASA has changed its landing date six times too, but the distance has shrunk from sixteen years to two.",
        },
      ],
    },
  ],
  method: {
    lead: {
      zh: "先写规则，再收集；每一项都亲自打开原文或可靠的报道读过，记下谁、哪天、说的是哪一年。",
      en: "The rule was written first. Every record was then read in the original or a reputable report, and set down with who said it, when, and for which year.",
    },
    steps: [],
  },
  caveat: {
    zh: `承诺是找来的，不是抽样抽来的，而且只看了四种说了十年以上还在路上的技术，所以这里的比例只说明这 ${N.due} 项，不能当作新技术准时的概率。文中的“晚”“没有来”只说结果，不猜原因，也不评断谁是否诚实。`,
    en: `The promises were searched for, not sampled, and come from four technologies that have been awaited for more than ten years. The shares describe these ${N.due} promises and are not the odds that a new technology will be on time. “Late” and “not here” state results only; nothing is implied about anyone’s reasons or good faith.`,
  },
  avail: { line: { zh: `${N.all} 项承诺的全表可以下载`, en: `The full table of ${N.all} promises can be downloaded` } },
  closing: {
    statement: { zh: "听到一个年份，先问它离今天有几年，再问上一次说的是哪一年。", en: "When a year is named, ask how far off it is, and which year was named last time." },
    links: [],
  },
};
