/** How the "promised years" report is laid out (analysis/layout.ts): bespoke narrative cadence
 *  leading directly from the split-flap arrivals board into five chapters, followed by costs,
 *  practical questions, limits, definitions, and the three appendices. */
import type { Lang } from "../../i18n/ui";
import type { AnalysisLayout } from "./layout";
import { ABSENT, DUE, N, slip } from "../forms/board";

const doneAt = (target: number) => {
  let s = 1;
  for (let t = 0; t <= target; t++) {
    const risk = DUE.filter((p) => p.st === "given" || slip(p) >= t).length;
    const came = DUE.filter((p) => (p.st === "kept" || p.st === "late") && slip(p) === t).length;
    if (risk > 0) s *= 1 - came / risk;
  }
  return Math.round((1 - s) * 100);
};
const DONE5 = doneAt(5);

export const TECH_LAYOUT: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    leadSub: `跨越 ${N.makers} 个机构、四大硬科技赛道与二十二年公开记录，一张写满截止日期的科技时刻表。`,
    stats: [
      { num: `${N.pct}%`, lbl: "到期承诺按时率", sub: `${N.due} 项到期中仅 ${N.kept} 项按时，${ABSENT} 项未到` },
      { num: `${N.y2020.kept} / ${N.y2020.due}`, lbl: "2020 年按时兑现", sub: "当年无一兑现，六年后仅 2 项补齐" },
      { num: `${N.vfar.kept} / ${N.vfar.due}`, lbl: "提前 7+ 年按时数", sub: `2 年内 ${N.near.kept}/${N.near.due}，跨过 3 年断崖跌落` },
      { num: `${DONE5}%`, lbl: "逾期五年累计兑现", sub: "Kaplan–Meier 估计；过三四年补齐极少" },
    ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: "判定口径",
    setupTitle: "按时、晚到与撤回怎么划界",
    setup: [
      `先写规则，再翻旧闻。说话的必须是要去做这件事的一方，明确说出年份，且外人能看清做到没有，才收进这张表。判定日为 2026 年 12 月 22 日，年份尚未走完的 ${N.open} 项记作未到期，不算失败。`,
      {
        note: "“按时”是在说好的年份之内做到；“晚到”是后来做到了；“到期未到”是年份已过还没有做到；“撤回或改期”是承诺人取消了，或者没到期就换了年份。这些词只记录结果，不猜测原因，也不评断谁是否诚实。",
        title: "四个结局的含义",
      },
    ],
    findings: [
      { id: "kept", kicker: "到站率", h: "年份到了，七项里只有一项按时" },
      { id: "slip", kicker: "晚点分布", h: "晚到的晚一到十年；没到的还在等" },
      { id: "lead", kicker: "远近之别", h: "说两年以内的事还有几分准，再远几乎都不准" },
      { id: "moves", kicker: "距离缩没缩", h: "日期一改再改，距离不一定在变短" },
      { id: "words", kicker: "缩水的词义", h: "有几项到了，却不完全是当初说的那个" },
    ],
    after: ["costs", "use", "limits"],
    afterMeta: {
      costs: { kicker: "谁来买单", h: "推迟的账单落在谁身上" },
      use: { kicker: "听见年份之后", h: "下次再听见一个年份，先问四句" },
      limits: { kicker: "样本边界", h: "这份样本能说到哪一步" },
    },
    appendix: ["rule", "numbers", "sources"],
    authors: ["研究设计与写作：Dongxu Lee。承诺的检索、录入与核对借助了 AI 助手，每一项都附有承诺与结局的链接，可以逐条复查。"],
  },
  en: {
    intro: "why",
    leadSub: `Twenty-two years, ${N.makers} speakers, and four flagship technologies tracked from their first public deadline to the day the calendar ran out.`,
    stats: [
      { num: `${N.pct}%`, lbl: "Met on time", sub: `${N.kept} of ${N.due} due arrived; ${ABSENT} still absent` },
      { num: `${N.y2020.kept} / ${N.y2020.due}`, lbl: "2020 deadlines met", sub: "Zero by end of 2020; only 2 arrived since" },
      { num: `${N.vfar.kept} / ${N.vfar.due}`, lbl: "7+ yr lead on time", sub: `vs. ${N.near.kept}/${N.near.due} within 2 yrs` },
      { num: `${DONE5}%`, lbl: "Done within +5 yrs", sub: "Kaplan–Meier estimate; rare after yr 4" },
    ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: "Definitions",
    setupTitle: "How each outcome is judged",
    setup: [
      `The rule was written before the archive was opened: only direct makers naming an explicit, publicly verifiable year enter the board. Everything is judged on 22 December 2026; the ${N.open} promises whose deadline has not yet passed are marked pending, not failed.`,
      {
        note: "“On time” means met within the named year; “late”, met afterwards; “overdue”, past its year and still undone; “withdrawn”, cancelled or re-dated before its deadline passed. The labels record outcomes only—never motives or good faith.",
        title: "What the four labels mean",
      },
    ],
    findings: [
      { id: "kept", kicker: "Arrival rate", h: "When the year came, one promise in seven had been met" },
      { id: "slip", kicker: "How late", h: "The late ones took one to ten years; the rest are still waiting" },
      { id: "lead", kicker: "Horizon", h: "A date within two years holds some weight; further out, almost none" },
      { id: "moves", kicker: "Moving targets", h: "The date keeps moving—does the distance shrink?" },
      { id: "words", kicker: "Shrinking words", h: "Some arrived—just not quite as first described" },
    ],
    after: ["costs", "use", "limits"],
    afterMeta: {
      costs: { kicker: "Who pays", h: "Who picks up the bill for delay" },
      use: { kicker: "A quick filter", h: "Four questions to ask the next time a year is named" },
      limits: { kicker: "Sample limits", h: "Where the sample stops" },
    },
    appendix: ["rule", "numbers", "sources"],
    authors: ["Study design and writing: Dongxu Lee. An AI assistant helped to search for, enter and check the promises; every row links to the promise and to its outcome, so that each can be checked."],
  },
};
