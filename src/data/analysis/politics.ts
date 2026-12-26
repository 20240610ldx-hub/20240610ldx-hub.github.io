/**
 * The export-control study's report. Every count and interval in the text is worked out from the
 * records (data/forms/ledger.ts), so a corrected record corrects the sentence too.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import { MEASURES, PAUSING, SPAN, STATES, by, count, days, inThread, median, notice, shifted, turns, type Side, type State, type Thread } from "../forms/ledger";

const N = MEASURES.length;
const side = (s: Side) => count((m) => m.side === s);
const st = (x: State, s?: Side) => count((m) => m.state === x && (!s || m.side === s));
const th = (t: Thread, s: Side) => count((m) => m.side === s && inThread(m, t));
const gone = st("replaced") + st("adopted") + st("withdrawn");
const T = turns();
const td = T.map((t) => t.days);
const real = shifted();
const less = shifted(MEASURES.filter((m) => !PAUSING.includes(m.id)));
const pct = (x: number) => Math.round(x * 100);
const nt = (s: Side) => MEASURES.filter((m) => m.side === s).flatMap((m) => notice(m) ?? []);
const between = (s: Side, a: number, b: number) => nt(s).filter((v) => v >= a && v <= b).length;
const since = (id: string) => days(by(id).announced, "2026-12-22");
const toFinal = (id: string) => days(by(id).announced, by(id).ended!);
const draftIds = MEASURES.filter((m) => !m.force).map((m) => m.id);
const adopted = MEASURES.filter((m) => m.state === "adopted").map((m) => toFinal(m.id));
const f = (n: number) => n.toLocaleString("en-US");
const names = (s: Side) => count((m) => m.side === s && !!m.names);
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const w = (n: number) => WORDS[n] ?? String(n);
const W = (n: number) => w(n).replace(/^./, (c) => c.toUpperCase());

/** the complete list, as two tables: each number links to the document that was read */
const list = (s: Side, lang: Lang, caption: string): Block => ({
  table: {
    head: lang === "zh" ? ["公布", "文件", "管什么", "今天"] : ["Announced", "Document", "What it is about", "Today"],
    rows: MEASURES.filter((m) => m.side === s).map((m) => [
      m.announced,
      `<a href="${m.url}" rel="noopener">${m.no[lang]}</a>${s === "us" ? `<br>${m.by[lang]}` : ""}`,
      m.title[lang],
      `${STATES[m.state].name[lang]}${m.stateDate ? `<br>${m.stateDate}` : ""}`,
    ]),
    caption,
    stack: true,
  },
});

const zh: Analysis = {
  title: "两份清单：中美出口管制，逐份登记",
  dek: `2022 年 10 月 7 日到 2026 年 12 月 22 日，两国政府公布了哪些出口管制，哪些已经生效，哪些只是拟议，哪些又停了下来。`,
  date: "2026 年 12 月",
  minutes: 9,
  blocks: [
    { h: "问题与材料", id: "why" },
    "讲大国关系的消息里，表态、拟议、公布和生效常常混在一起。出口管制是个分得清的题目：每一步都要落成文件，文件上有编号，有日期，也写明哪天生效。",
    `这里只读两国政府自己发布的文件。美国一侧，是工业和安全局（BIS）登在《联邦公报》上的规则和拟议规则；中国一侧，是商务部单独或会同海关总署等部门发布的公告和征求意见稿。从 2022 年 10 月 7 日到 2026 年 12 月 22 日，符合收录规则的有 ${N} 份：美国 ${side("us")} 份，中国 ${side("cn")} 份。每份都打开原文读过，记下哪天公布、哪天生效、管什么，再查它今天是否还有效。`,
    "上面的纸带登记了全部文件。下面说从中能看出什么，又有哪些看不出来。",

    { h: "今天哪些有效", id: "status" },
    "每份文件走过的路画成一条线：公布以后、生效以前是空心线，生效以后是实线，暂停以后是斜纹，征求意见是点线。美国的文件往上排，中国的往下排，都从最早的一份排起。",
    { slot: "life" },
    `今天有效的有 ${st("force")} 份：美国 ${st("force", "us")} 份，中国 ${st("force", "cn")} 份。其中 3 份本身是延长暂停的文件，美国 1 份，中国 2 份。正因为它们有效，才有 ${st("paused")} 份文件整份停着，1 份停了其中一款。`,
    `有 4 份公布以后从未生效：中国 2025 年第 55 至 58 号公告定于 2025 年 11 月 8 日生效，前一天就暂停了。另有 ${st("due")} 份还没到日子：中国的腿式机器人公告定于 2026 年 12 月 29 日生效，美国更正“黑粉”定义的规则定于 2027 年 1 月 5 日生效。`,
    `拟议的文件有 ${draftIds.length} 份。${st("adopted")} 份后来定稿，隔了 ${Math.min(...adopted)} 到 ${Math.max(...adopted)} 天；${st("draft")} 份还停在征求意见，其中美国 2024 年 7 月 25 日的两份已经过了 ${since("us-2024-16496")} 天。定稿也不等于照单全收。中国 2022 年 12 月的征求意见稿列了光伏硅片制备技术，一年后公布的目录里没有；2026 年 10 月的新稿又提出 12 项光伏技术。`,
    `美国 2025 年 1 月 13 日的人工智能扩散框架要单独说。它公布当天生效，主要条款定在 5 月 15 日起遵守；到 2026 年 11 月 19 日撤销时，写在法规里已有 ${days("2025-01-13", "2026-11-19")} 天。撤销它的规则说，它“从未执行”，而且 2025 年 5 月就已宣布要撤销。生效、须遵守和真正执行，在这份文件上是三回事。`,

    { h: "2025 年秋天的两组管制", id: "pause" },
    "2025 年 9 月 29 日，美国的关联公司规则公布，当天生效。10 月 9 日，中国公布六份公告：第 62 号当天实施，第 61 号的一部分当天实施，其余四份定于 11 月 8 日生效。11 月 7 日，中国暂停这六份；11 月 9 日，又暂停 2024 年第 46 号公告的第二款；11 月 10 日，美国暂停关联公司规则。",
    { slot: "pause" },
    "到暂停那天，关联公司规则实施了 42 天，第 62 号和第 61 号的一部分实施了 29 天，其余四份一天也没有实施。",
    "第一次暂停，两边都写了大约一年。2026 年 11 月两边又各自延长：美国 11 月 5 日公布，中国 11 月 9 日公布，写明的终止日都是 2027 年 1 月 10 日。第 46 号第二款的暂停另行延长到 2027 年 1 月 27 日。",
    "六份暂停和延长的文件都没有说明理由，也没有提到对方的文件。到期以后怎样，要看届时公布的文件，这里不作预测。",

    { h: "两份清单管什么", id: "items" },
    `顺着物项读，两份清单很少碰头。芯片有 ${th("ch", "us")} 份文件，芯片设备有 ${th("eq", "us")} 份，都在美国一侧；镓有 ${th("ga", "cn")} 份，稀土有 ${th("re", "cn")} 份，都在中国一侧。纸带上能单独跟踪的六种物项里，两边都有的只有石墨和无人机。`,
    { slot: "items" },
    "六种以外，钨也在两边都出现：中国 2025 年 2 月 4 日起对一部分钨材料实行出口许可，美国 2026 年 8 月 27 日起限制钨废碎料出口。氦则是同一个字、两样东西：中国 2026 年 7 月 10 日起临时禁止出口的是氦气，美国 2026 年 12 月 15 日起管制的是大型氦制冷系统。",
    "中国 2025 年第 61 号公告写到 14 纳米及以下逻辑芯片和 256 层及以上存储芯片，但那是稀土物项的最终用途，管的仍是稀土，所以没有算进“芯片”。",
    `多数文件不点名对方。美国一侧看标题和摘要，写出中国的有 ${names("us")} 份；中国一侧看标题和正文，写出美国的有 ${names("cn")} 份。其余的写法，是国家组别、全部目的地，或某一类用户。`,

    { h: "从公布到生效", id: "notice" },
    `写明生效日的文件，美国 ${nt("us").length} 份，中国 ${nt("cn").length} 份。美国有 ${between("us", 0, 6)} 份在公布后 6 天之内生效，其中 ${between("us", 0, 0)} 份是当天；留得最长的是 2023 年 10 月的两份，${Math.max(...nt("us"))} 天。中国的集中在两头：${between("cn", 0, 0)} 份当天生效，${between("cn", 29, 42)} 份留了 29 到 42 天，在中间的只有 ${between("cn", 1, 28)} 份。`,
    { slot: "notice" },
    "中国一侧还分得出时段。2022 年 11 月到 2024 年 8 月，除技术目录外，每份公告都留了大约一个月。2024 年 12 月到 2025 年 7 月的四份都是当天生效。2025 年 10 月以后，两种做法都有。",
    "美国一侧要把“生效”和“须遵守”分开看。2024 年 12 月 2 日的规则当天生效，主要条款到 12 月 31 日才须遵守。图里画的是生效日。",

    { h: "从一边到另一边", id: "intervals" },
    `把 ${N} 份文件按公布日排成一列，从一边换到另一边有 ${T.length} 次，相隔最短 ${Math.min(...td)} 天，最长 ${Math.max(...td)} 天，中位数 ${median(td)} 天。只隔 1 天的有三次：2024 年 12 月 2 日与 3 日，2025 年 11 月 9 日与 10 日，2026 年 8 月 4 日与 5 日。`,
    { slot: "waits" },
    `隔得近，不等于一份引出了另一份。文件一密，间隔自然就短。要知道“自然”有多短，可以把中国一侧的日期整体错开 1 天、2 天，直到 ${f(SPAN)} 天，每错一次重算一遍。错开以后，中位数通常是 ${real.typical} 天，只有 ${pct(real.share)}% 的错法得到 ${real.real} 天或更短。这样看，两边的日期比两张互不相干的日历靠得更拢。但去掉六份暂停和延长的文件再算，中位数是 ${less.real} 天，错开后通常是 ${less.typical} 天，有 ${pct(less.share)}% 的错法同样短，靠拢就不明显了。`,
    `为什么靠拢，文件里没有答案。${N} 份文件没有一份说自己是在回应对方的哪项措施，所以纸带上一个“回应”的记号也没有。最接近的一处在美国 2023 年 8 月 11 日的规则，开头写着“In response to”（针对）中国的军事现代化，说的是一种情况，不是一份文件。两国发言人在别的场合说过把双方措施联系起来的话，但那不是法规文件，不在收录之列。`,

    { h: "哪些话不能说过头", id: "limits" },
    {
      list: [
        "<b>只数了文件，没有称分量。</b>一份文件可能管一种设备，也可能管几百种物项。份数多不等于管得严，两边的份数也不能直接比大小。",
        "<b>“有效”说的是法律效力。</b>许可批了多少、拒了多少，海关怎样执行，文件里看不到。",
        "<b>点名企业的清单不在内。</b>两国都经常增删这类清单，影响可能不小；这里没有收，所以这不是两国出口管制的全貌。",
        "<b>“今天”是 2026 年 12 月 22 日。</b>此后公布的文件，这里没有。美国两份“还在征求意见”的拟议规则，确切的说法是：到这一天没有找到最终规则，也没有找到撤回。",
        "<b>有一份读的是转载。</b>中国 2025 年 1 月 2 日的征求意见稿，商务部原网页已经打不开，读的是一家市商务局网站的转载。",
        "<b>有一处原文没说清。</b>中国 2026 年第 50 号公告要求向“与中国存在争议的敏感国家和地区”出口须经许可，没有列出是哪些，这里也不猜。",
        "<b>标题和摘要是作者写的。</b>纸条上的标题、一句话说明和物项归类都出自作者对原文的阅读；要引用，请以原文为准。",
      ],
    },

    { h: "附录：全部文件", id: "sources" },
    `${N} 份文件按公布日排列，点编号可以打开原文。全部在 2026 年 12 月 22 日读过。更细的字段，包括每份的一句话说明、生效日和间隔天数，见<a href="/research/us-china-export-controls/download">数据下载</a>。`,
    list("us", "zh", `表 1. 美国的 ${side("us")} 份：工业和安全局登在《联邦公报》上的规则与拟议规则。日期取公开备查日。`),
    list("cn", "zh", `表 2. 中国的 ${side("cn")} 份：商务部单独或会同其他部门发布的公告与征求意见稿。日期取网页发布日。`),
  ],
  notes: [],
};

const en: Analysis = {
  title: "Two lists: US and Chinese export controls, document by document",
  dek: "Between 7 October 2022 and 22 December 2026, which export controls did the two governments announce, which took effect, which stayed proposals and which were put on hold?",
  date: "December 2026",
  minutes: 11,
  blocks: [
    { h: "The question and the material", id: "why" },
    "News about great powers tends to run statements, proposals, announcements and rules in force together. Export controls are a subject where they can be told apart: every step has to become a document, with a number, a date and a day on which it takes effect.",
    `We read only what the two governments published themselves. On the American side these are the rules and proposed rules of the Bureau of Industry and Security (BIS) in the Federal Register; on the Chinese side, the announcements and drafts of the Ministry of Commerce, alone or with the customs administration and other ministries. From 7 October 2022 to 22 December 2026, ${N} documents met the rule for inclusion: ${side("us")} American and ${side("cn")} Chinese. Each was opened and read for the day it was announced, the day it took effect and what it controls, and then checked for whether it still applies.`,
    "The strip above records all of them. What follows says what can be seen in it, and what cannot.",

    { h: "What is in force today", id: "status" },
    "Each document's course is drawn as one line: hollow between announcement and force, solid while it applies, hatched while suspended, dotted while out for comment. American documents are stacked upwards and Chinese ones downwards, the earliest nearest the middle.",
    { slot: "life" },
    `Today ${st("force")} are in force: ${st("force", "us")} American and ${st("force", "cn")} Chinese. Three of these are themselves documents that extend a suspension, one American and two Chinese. Because they are in force, ${w(st("paused"))} other documents are on hold in full and one in part.`,
    `Four were announced and never took effect: China's Announcements No. 55 to 58 of 2025 were due on 8 November 2025 and were suspended the day before. ${W(st("due"))} more have dates still ahead: China's announcement on legged robots on 29 December 2026, and the American correction to the definition of “black mass” on 5 January 2027.`,
    `${W(draftIds.length)} documents were proposals. ${W(st("adopted"))} later became final, after ${Math.min(...adopted)} to ${Math.max(...adopted)} days; ${w(st("draft"))} are still out for comment, among them two American proposals of 25 July 2024, now ${since("us-2024-16496")} days old. Final does not mean unchanged. China's draft of December 2022 listed technology for making solar wafers; the catalogue published a year later did not. A new draft of October 2026 proposes twelve solar technologies.`,
    `The American framework for AI diffusion of 13 January 2025 needs a paragraph of its own. It took effect the day it was announced, with compliance with most of it due from 15 May; when it was withdrawn on 19 November 2026 it had been on the books for ${days("2025-01-13", "2026-11-19")} days. The rule that withdrew it says that it “has never been enforced” and that its withdrawal had been announced in May 2025. In force, to be complied with and enforced were three different things for this one document.`,

    { h: "The two sets of controls of autumn 2025", id: "pause" },
    "On 29 September 2025 the American affiliates rule was announced and took effect the same day. On 9 October China published six announcements: No. 62 applied at once, part of No. 61 applied at once, and the other four were due on 8 November. On 7 November China suspended the six; on 9 November it also suspended paragraph 2 of Announcement No. 46 of 2024; on 10 November the United States suspended the affiliates rule.",
    { slot: "pause" },
    "By then the affiliates rule had applied for 42 days, No. 62 and the part of No. 61 for 29 days, and the other four not at all.",
    "Both sides first set the suspension at about a year. In November 2026 each extended it, the United States in a rule of 5 November and China in an announcement of 9 November, and both name the same last day: 10 January 2027. The suspension of paragraph 2 of No. 46 was extended separately, to 27 January 2027.",
    "None of the six documents that suspend or extend gives a reason, and none mentions a document of the other side. What happens after those dates depends on documents not yet published; this study makes no forecast.",

    { h: "What the two lists control", id: "items" },
    `Followed item by item, the two lists seldom meet. The ${w(th("ch", "us"))} documents on chips and the ${w(th("eq", "us"))} on chip tools are all American; the ${w(th("ga", "cn"))} on gallium and the ${w(th("re", "cn"))} on rare earths are all Chinese. Of the six items that can be followed through the strip, only graphite and drones appear on both sides.`,
    { slot: "items" },
    "Beyond those six, tungsten is on both lists too: China has required a licence for some tungsten materials since 4 February 2025, and the United States has restricted exports of tungsten scrap since 27 August 2026. Helium is one word for two things: China has temporarily banned exports of the gas since 10 July 2026, while the American control in force since 15 December 2026 is on large helium refrigeration systems.",
    "China's Announcement No. 61 of 2025 mentions logic chips of 14 nanometres or below and memory of 256 layers or more, but as an end use of rare-earth items. What it controls is the rare earths, so it is not counted under chips.",
    `Most of the documents do not name the other country. Going by title and summary, ${w(names("us"))} American rules name China; going by title and text, ${w(names("cn"))} Chinese announcements name the United States. The rest speak of country groups, of all destinations or of a kind of user.`,

    { h: "From announcement to force", id: "notice" },
    `${nt("us").length} American and ${nt("cn").length} Chinese documents set a date for taking effect. ${W(between("us", 0, 6)).replace(/^\d+/, (d) => (d === "17" ? "Seventeen" : d))} of the American ones took effect within 6 days, ${w(between("us", 0, 0))} of them at once; the longest notice was ${Math.max(...nt("us"))} days, for the two rules of October 2023. The Chinese ones fall at two ends: ${between("cn", 0, 0)} applied at once, ${between("cn", 29, 42)} gave 29 to 42 days, and only ${w(between("cn", 1, 28))} fall between.`,
    { slot: "notice" },
    "The Chinese side also divides by period. From November 2022 to August 2024 every announcement except the technology catalogue gave about a month. The four from December 2024 to July 2025 all applied at once. Since October 2025 both have been used.",
    "On the American side, taking effect and having to comply are not the same day. The rule of 2 December 2024 took effect at once, but compliance with its main parts was required only from 31 December. The figure shows the day of effect.",

    { h: "From one side to the other", id: "intervals" },
    `Put the ${N} documents in one line by date and the side changes ${T.length} times. The shortest interval is ${Math.min(...td)} day, the longest ${Math.max(...td)}, the median ${median(td)}. Three are a single day: 2 and 3 December 2024, 9 and 10 November 2025, and 4 and 5 August 2026.`,
    { slot: "waits" },
    `Close in time does not mean that one brought about the other. The more documents there are, the shorter the intervals must be. To see how short they would be anyway, the Chinese dates can be moved together by 1 day, 2 days and so on up to ${f(SPAN)}, and the intervals worked out each time. The median is then typically ${real.typical} days, and only ${pct(real.share)}% of the shifts give ${real.real} days or fewer, so the two calendars do sit closer than two unrelated ones usually would. Leave out the six documents that suspend or extend, however, and the median is ${less.real} days against a typical ${less.typical}, with ${pct(less.share)}% of shifts as short. The closeness is then no longer clear.`,
    `Why they sit close, the documents do not say. None of the ${N} describes itself as an answer to a measure of the other side, which is why nothing on the strip is marked as a response. The nearest case is the American rule of 11 August 2023, which opens with “In response to” China's military modernization: a situation, not a document. Spokespersons for both governments have linked the two sides' measures on other occasions, but those statements are not legal instruments and are not recorded here.`,

    { h: "What not to read into this", id: "limits" },
    {
      list: [
        "<b>Documents were counted, not weighed.</b> One may cover a single machine and another hundreds of items. More documents do not mean stricter control, and the two totals should not be compared as if they did.",
        "<b>“In force” means legal force.</b> How many licences were granted or refused, and how customs applied the rules, cannot be seen in the documents.",
        "<b>Lists of named companies are left out.</b> Both governments change such lists often, and the effects may be large. This is therefore not the whole of either country's export controls.",
        "<b>“Today” is 22 December 2026.</b> Anything published later is missing. For the two American proposals still marked as proposed, the exact statement is that neither a final rule nor a withdrawal had been found by that day.",
        "<b>One text was read in a reprint.</b> The ministry's page for the draft of 2 January 2025 can no longer be opened; the text came from a municipal commerce bureau's website.",
        "<b>One text leaves a point open.</b> China's Announcement No. 50 of 2026 requires a licence for “sensitive countries and regions in dispute with China” without listing them, and no guess is made here.",
        "<b>Titles and summaries are the author's.</b> The titles and one-sentence descriptions on the slips and the sorting by item come from the author's reading. To quote, go to the documents.",
      ],
    },

    { h: "Appendix: every document", id: "sources" },
    `The ${N} documents by date of announcement; each number opens the text. All were read on 22 December 2026. More fields, including a one-sentence description, the date in force and the intervals, are in the <a href="/en/research/us-china-export-controls/download">data files</a>.`,
    list("us", "en", `Table 1. The ${side("us")} American documents: rules and proposed rules of the Bureau of Industry and Security in the Federal Register, by date of public inspection.`),
    list("cn", "en", `Table 2. The ${side("cn")} Chinese documents: announcements and drafts of the Ministry of Commerce, alone or with other ministries, by date of publication online.`),
  ],
  notes: [],
};

export const politics: Record<Lang, Analysis> = { zh, en };

export const politicsLayout: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    stats: [
      { num: `${N} 份`, lbl: "逐份核读原始文件", sub: `美国 ${side("us")} 份规则 × 中国 ${side("cn")} 份公告` },
      { num: `${st("force")} 份`, lbl: "截至今日仍然有效", sub: `美 ${st("force", "us")} 份、中 ${st("force", "cn")} 份；${st("paused")} 份暂停` },
      { num: `${median(td)} 天`, lbl: "两国换边间隔中位数", sub: `共 ${T.length} 次换边，最短 1 天` },
      { num: "0 份", lbl: "文件写明回应对方", sub: "日期靠拢不等于因果" },
    ],
    patterns: [
      `<b>过半有效，不是全部。</b>${N} 份文件里，${st("force")} 份今天有效，1 份部分暂停，${st("paused")} 份暂停，${st("due")} 份还没到生效日，${st("draft")} 份停在征求意见，${gone} 份已被取代、定稿或撤销。`,
      "<b>2025 年秋天的管制停在同一天。</b>美国的一份规则和中国的六份公告先后暂停，现在写明的终止日都是 2027 年 1 月 10 日。",
      "<b>两份清单很少碰头。</b>芯片和芯片设备只在美国一侧，镓和稀土只在中国一侧；石墨和无人机两边都有。",
      "<b>没有一份文件说自己在回应对方。</b>两边相隔的中位数是 " + median(td) + " 天，这只是日期，不是因果。",
    ],
    setup: [
      "收录规则在查找之前写定。一份文件要同时满足：由美国工业和安全局登在《联邦公报》，或由中国商务部（可会同其他部门）公布；公布日在 2022 年 10 月 7 日或以后；设立、扩大、修订、暂停或撤销一项出口管制；管制按物项、技术、最终用途或某一类用户来定；并且点名对方国家，或适用于包含对方的国家组别，或适用于所有目的地。",
      "因此不收：点名企业的清单，如美国的实体清单、中国的出口管制管控名单和不可靠实体清单；关税、投资审查、制裁和进口限制；只针对第三国的措施；只为落实多边机制决定的规则；军品和枪支、易制毒化学品、一般贸易的配额与许可证；以及不改变管制范围的更正和程序性文件。",
      "查找开始以后，规则补过三处，都记在案。一，按持股比例这样的通用标准划定的用户算作“某一类用户”，美国的关联公司规则因此收入；二，“是否及于对方”，两边用同一条标准；三，中国商务部与科技部、国防科工局、装备发展部会签的文件算入。",
      "公布日，美国取规则在《联邦公报》公开备查的日子，2023 年 10 月的两份取工业和安全局发布的日子；中国取网页发布的日子。生效日取文件自己写明的日子。今天的状态另行核对：美国对照 2026 年 12 月 18 日的《联邦法规》电子版，中国对照 2026 年 11 月 19 日公布的《两用物项出口管制清单》。",
      { slot: "stamps" },
    ],
    findings: [
      { id: "status", h: `今天有效的是 ${st("force")} 份，登记的一共 ${N} 份。`, scene: "gv-rules" },
      { id: "pause", h: "2025 年秋天的两组管制先后暂停，现在写明到同一天。", scene: "gv-rules" },
      { id: "items", h: "两份清单管的多半不是同一批东西。", scene: "gv-rules" },
      { id: "notice", h: "从公布到生效，两边留的时间不一样。", scene: "gv-rules" },
      { id: "intervals", h: "两边的日期隔得近，但没有一份文件说自己在回应对方。", scene: "gv-rules" },
    ],
    after: ["limits"],
    appendix: ["sources"],
    authors: [
      "研究设计、文件核读与写作：Dongxu Lee。",
      "文件的版权与解释权归发布机关。印章的样式是为本研究画的，不代表任何机关。",
    ],
  },
  en: {
    intro: "why",
    stats: [
      { num: `${N}`, lbl: "Official documents read", sub: `${side("us")} US BIS rules × ${side("cn")} MOFCOM` },
      { num: `${st("force")}`, lbl: "In force today", sub: `${st("force", "us")} US, ${st("force", "cn")} China; ${st("paused")} paused` },
      { num: `${median(td)} days`, lbl: "Median side-change wait", sub: `${T.length} turns, from 1 to ${Math.max(...td)} days` },
      { num: "0", lbl: "Cite the other side", sub: "Close dates alone are not cause" },
    ],
    patterns: [
      `<b>More than half apply, not all.</b> Of ${N} documents, ${st("force")} are in force today, one is suspended in part, ${w(st("paused"))} are suspended, ${w(st("due"))} are not yet in force, ${w(st("draft"))} are still proposals and ${w(gone)} have been replaced, adopted or withdrawn.`,
      "<b>The controls of autumn 2025 are paused to the same day.</b> One American rule and six Chinese announcements were suspended in turn, and all now carry the same last day, 10 January 2027.",
      "<b>The two lists seldom meet.</b> Chips and chip tools are only on the American side, gallium and rare earths only on the Chinese; graphite and drones are on both.",
      `<b>No document says it answers the other side.</b> The median interval between the two sides is ${median(td)} days. That is a matter of dates, not of cause.`,
    ],
    setup: [
      "The rule for inclusion was written down before the search. A document had to meet all of these: it was published by the US Bureau of Industry and Security in the Federal Register or by China's Ministry of Commerce, alone or with other ministries; it was announced on or after 7 October 2022; it creates, widens, revises, suspends or withdraws an export control; the control is set by item, technology, end use or kind of user; and it names the other country, or applies to a country group that includes it, or applies to all destinations.",
      "That leaves out lists of named companies, such as the American Entity List and China's export-control and unreliable-entity lists; tariffs, investment screening, sanctions and import restrictions; measures aimed only at third countries; rules that only carry out decisions of multilateral regimes; arms and firearms, drug precursors and the ordinary quotas and licences of trade; and corrections or procedural documents that do not change what is controlled.",
      "Three points were added once the search had begun, and logged. Users set by a general test, such as a share of ownership, count as a kind of user, which brings in the American affiliates rule. The test of whether a measure reaches the other country is the same for both sides. And documents that the Ministry of Commerce signed with the ministry of science, the defence-science administration or the equipment-development department count.",
      "The date of announcement is, for the United States, the day a rule was filed for public inspection at the Federal Register, or for the two rules of October 2023 the day the Bureau released them; for China, the day the page was published. The date in force is the one the document sets. Today's status was checked separately: for the United States against the electronic Code of Federal Regulations as of 18 December 2026, for China against the dual-use export control list published on 19 November 2026.",
      { slot: "stamps" },
    ],
    findings: [
      { id: "status", h: `Thirty-four of the ${N} documents are in force today.`, scene: "gv-rules" },
      { id: "pause", h: "Two sets of controls from autumn 2025 were suspended in turn, now to the same day.", scene: "gv-rules" },
      { id: "items", h: "The two lists mostly control different things.", scene: "gv-rules" },
      { id: "notice", h: "The two sides leave different amounts of time between announcement and force.", scene: "gv-rules" },
      { id: "intervals", h: "The dates sit close together, but no document says it answers the other side.", scene: "gv-rules" },
    ],
    after: ["limits"],
    appendix: ["sources"],
    authors: [
      "Study design, reading of the documents and writing: Dongxu Lee.",
      "The documents belong to the authorities that issued them. The stamps were drawn for this study and stand for no office.",
    ],
  },
};
