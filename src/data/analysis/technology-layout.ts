/** How the "promised years" report is laid out (analysis/layout.ts): the points at its head, how the
 *  study was done, and the order of the sections in technology.ts. */
import type { Lang } from "../../i18n/ui";
import type { AnalysisLayout } from "./layout";
import { ABSENT, N } from "../forms/board";

export const TECH_LAYOUT: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    stats: [
      { num: `${N.all} 项`, lbl: "2004—2026 公开承诺", sub: `跨越 ${N.makers} 个机构与四大技术` },
      { num: `${N.pct}%`, lbl: "到期项按时兑现率", sub: `${N.due} 项已到期，仅 ${N.kept} 项按时` },
      { num: `${ABSENT} 项`, lbl: "至今仍未到来", sub: `未到 ${N.missed} 项，撤回改期 ${N.given} 项` },
      { num: `0 / ${N.vfar.due}`, lbl: "七年以上远期按时数", sub: `隔 7 年以上的 ${N.vfar.due} 项无一兑现` },
    ],
    patterns: [
      `<b>按时的是少数。</b>到期的 ${N.due} 项里，按时 ${N.kept} 项，占 ${N.pct}%；晚到 ${N.late} 项；${ABSENT} 项到今天没有来。`,
      `<b>晚多少，相差很大。</b>晚到的晚 1 到 ${N.lateMax} 年，中位数 ${N.lateMid} 年；还没到的已经过了 1 到 ${N.missMax} 年，中位数 ${N.missMid} 年。`,
      `<b>说得越远，越不准。</b>两年以内的 ${N.near.due} 项里 ${N.near.kept} 项按时；三年以上的 ${N.far.due} 项里只有 ${N.far.kept} 项。`,
      "<b>改了日期，不等于近了。</b>ITER 十七年里说过五个年份，每次都还差九年或十年。",
    ],
    setup: [
      "先写规则，再收集。说话的必须是要去做这件事的一方，说出了年份，做到没有外人看得出来，原文或可靠的报道打开读过，才收进来。“五年之内”从说话那天算起；说一段时间的，取最晚的一年。规则全文在附录里。",
      `判定日是 2026 年 12 月 22 日。年份还没有过完的 ${N.open} 项记作未到期，不算失败。`,
      {
        note: "“按时”是在说好的年份之内做到；“晚到”是后来做到了；“到期未到”是年份已过还没有做到；“撤回或改期”是承诺人取消了，或者没到期就换了年份。这些词只说结果，不猜原因，也不评断谁是否诚实。",
        title: "几个词的意思",
      },
    ],
    findings: [
      { id: "kept", h: "年份到了，七项里有一项按时。" },
      { id: "slip", h: "晚到的晚一到十年；没到的，已经等了一到十年。" },
      { id: "lead", h: "说两年以内的事，还有几分准；再远，就几乎都不准。" },
      { id: "moves", h: "日期一改再改，距离不一定变短。" },
      { id: "words", h: "有几项到了，却不完全是当初说的那个。" },
    ],
    after: ["costs", "use", "limits"],
    appendix: ["rule", "numbers", "sources"],
    authors: ["研究设计与写作：Dongxu Lee。承诺的检索、录入与核对借助了 AI 助手，每一项都附有承诺与结局的链接，可以逐条复查。"],
  },
  en: {
    intro: "why",
    stats: [
      { num: `${N.all}`, lbl: "Public promises", sub: `Across ${N.makers} parties & 4 technologies` },
      { num: `${N.pct}%`, lbl: "Met on time", sub: `Only ${N.kept} of ${N.due} due promises kept` },
      { num: `${ABSENT}`, lbl: "Still not here", sub: `${N.missed} overdue and ${N.given} withdrawn` },
      { num: `0 of ${N.vfar.due}`, lbl: "Kept at 7+ years out", sub: `None made 7+ years ahead held on time` },
    ],
    patterns: [
      `<b>Few came on time.</b> Of the ${N.due} that have run their course, ${N.kept} did, or ${N.pct}%; ${N.late} came late, and ${ABSENT} are not here today.`,
      `<b>Delays vary widely.</b> The late ones took 1 to ${N.lateMax} years more, with a median of ${N.lateMid}. Those still awaited are 1 to ${N.missMax} years past their date, with a median of ${N.missMid}.`,
      `<b>The further off, the less it holds.</b> Within two years, ${N.near.kept} of ${N.near.due} came on time; at three years or more, ${N.far.kept} of ${N.far.due}.`,
      "<b>A new date is not a nearer one.</b> ITER has named five years in seventeen, and each was nine or ten years off.",
    ],
    setup: [
      "The rule came first and the collecting second. A promise is in if the speaker is the party that would have to do it, if it names a year, if an outsider can tell whether it was done, and if the original or a reputable report was opened and read. “Within five years” is counted from the day it was said; of a span of years, the last is taken. The full rule is in the appendix.",
      `Everything was judged on 22 December 2026. The ${N.open} promises whose year is not yet over are marked as not yet due and are not counted as failed.`,
      {
        note: "“On time” means done within the year named; “late”, done afterwards; “overdue”, past its year and not done; “withdrawn”, cancelled by its maker or given another year before the first was up. The words state results only. They imply nothing about reasons, or about anyone’s good faith.",
        title: "What the words mean",
      },
    ],
    findings: [
      { id: "kept", h: "When the year came, one promise in seven had been met." },
      { id: "slip", h: "The late ones took one to ten years more; the absent are already one to ten years past." },
      { id: "lead", h: "A date within two years is worth something; one further off seldom holds." },
      { id: "moves", h: "The date moves on, and the distance may stay the same." },
      { id: "words", h: "Some arrived, though not quite as the thing first promised." },
    ],
    after: ["costs", "use", "limits"],
    appendix: ["rule", "numbers", "sources"],
    authors: ["Study design and writing: Dongxu Lee. An AI assistant helped to search for, enter and check the promises; every row links to the promise and to its outcome, so that each can be checked."],
  },
};
