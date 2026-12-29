/**
 * The "where the operators went" study: what became of telephone operators when dialling replaced
 * them, told three ways: the people at one board, the young women who came after, and the job as a
 * whole. The counts come from switchboard-operators-data.json, which the study's own script writes
 * from the transcribed tables after checking that every total adds up. The rule was written before
 * the files were downloaded; what had been seen by then is listed in it.
 */
import type { DotGroup, Study, Tone } from "../research";
import D from "./switchboard-operators-data.json";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });
const B = D.board, O = B.by_outcome;
const others = B.temporary + B.occasional;
const rest = (k: keyof typeof O) => O[k].temporary + O[k].occasional;
const I = D.incumbents;
const minus = (x: number) => Math.abs(x).toFixed(1);
const wan = (n: number) => (n / 1e4).toFixed(1);

export const switchboard: Study = {
  slug: "switchboard-operators",
  field: "natural",
  topic: "technology",
  date: "2026-12-29",
  cover: { scene: "gv-rules", tone: "gray" },
  pages: ["overview", "download"],
  crowd: "folk",
  title: {
    zh: "接线员去了哪里：一份工作消失的时候，谁在名单上",
    en: "Where the operators went: when a job disappears, who is on the list",
  },
  dek: {
    zh: `1930 年，美国一座城市在午夜改用拨号电话，册上有 ${B.total} 名接线员。${B.regular} 名正式工里裁了 ${O.laid_off.regular} 人，${others} 名临时和替班的里裁了 ${rest("laid_off")} 人。这项研究分三路去查接线员的去向：当时在岗的人，后来的年轻人，和这份工作本身。`,
    en: `In 1930 an American city went over to dial telephones at midnight, with ${B.total} operators on the books. Of ${B.regular} regulars, ${O.laid_off.regular} were laid off; of ${others} temporary and occasional ones, ${rest("laid_off")}. This study follows the operators three ways: the people at the board, the young women who came after them, and the job itself.`,
  },
  period: { zh: "1900—2026 年", en: "1900–2026" },
  hero: [
    {
      text: { zh: `${B.regular} 名正式接线员，裁了 ${O.laid_off.regular} 人。${others} 名临时和替班的，裁了 ${rest("laid_off")} 人。`, en: `Of ${B.regular} regular operators, ${O.laid_off.regular} were laid off. Of ${others} temporary and occasional ones, ${rest("laid_off")}.` },
      from: { zh: "发现 01 · 名单", en: "Finding 01 · The list" },
    },
    {
      text: { zh: `改自动十年以后，26 岁以上的接线员里，每 100 人比别处多出大约 ${Math.round(I["26+"].not_working.pp)} 人不再工作。`, en: `Ten years after the change, about ${Math.round(I["26+"].not_working.pp)} more in every hundred operators aged 26 and over were no longer working than in cities without it.` },
      from: { zh: "发现 02 · 十年后", en: "Finding 02 · Ten years on" },
    },
    {
      text: { zh: "接线员的岗位少了一大半，同龄姑娘里有工作的比例没有变。", en: "Most operators’ jobs went, and the share of young women with work did not change." },
      from: { zh: "发现 03 · 后来的人", en: "Finding 03 · Those who came after" },
    },
    {
      text: { zh: `贝尔系统装上第一处自动局，是 1919 年。查到的普查里，接线员最多的是 ${D.peak.year} 年。`, en: `The Bell System opened its first dial office in 1919. Of the censuses we found, the one with the most operators is that of ${D.peak.year}.` },
      from: { zh: "发现 04 · 职业", en: "Finding 04 · The occupation" },
    },
    {
      text: { zh: "今天的数据说得出哪些岗位在少，还说不出那些人十年后在哪里。", en: "Today’s data can say which jobs are shrinking. They cannot yet say where those people will be in ten years." },
      from: { zh: "发现 06 · 今天", en: "Finding 06 · Today" },
    },
  ],
  intro: {
    before: { zh: "1930 年 7 月 14 日午夜，一座城市的", en: "At midnight on 14 July 1930, one city’s" },
    count: String(B.total),
    after: { zh: "名接线员迎来了拨号电话。联邦政府的调查员记下了每个人的去向。", en: "telephone operators met the dial. A federal investigator recorded what became of each of them." },
    tail: { zh: "下面从这张名单说起。", en: "The story starts from that list." },
  },
  dots: {
    caption: { zh: `每个点是一个人：割接前册上的 ${B.total} 名接线员，按去向归堆。`, en: `Each dot is one person: the ${B.total} operators on the books just before the change, grouped by what became of them.` },
    unit: "人",
    key: [
      { tone: "olive", label: { zh: "留在原处", en: "Kept" } },
      { tone: "sky", label: { zh: "调到别处，几乎都在外地", en: "Transferred, nearly all to other towns" } },
      { tone: "gray", label: { zh: "自己辞职", en: "Resigned" } },
      { tone: "clay", label: { zh: "被裁", en: "Laid off" } },
    ],
    groups: [
      C("正式 · 留下", "Regular · kept", O.retained.regular, "olive"),
      C("正式 · 调走", "Regular · transferred", O.transferred.regular, "sky"),
      C("正式 · 辞职", "Regular · resigned", O.resigned.regular, "gray"),
      C("正式 · 被裁", "Regular · laid off", O.laid_off.regular, "clay"),
      C("临时 · 留下", "Temporary · kept", rest("retained"), "olive"),
      C("临时 · 调走", "Temporary · transferred", rest("transferred"), "sky"),
      C("临时 · 辞职", "Temporary · resigned", rest("resigned"), "gray"),
      C("临时 · 被裁", "Temporary · laid off", rest("laid_off"), "clay"),
    ],
  },
  findings: [
    {
      id: "the-list",
      more: "list",
      title: { zh: "裁员几乎全落在临时工身上", en: "Nearly all the layoffs fell on temporary staff" },
      deck: [],
      body: [
        {
          zh: `割接前两年九个月，公司就不再招正式工，走一个补一个临时工。到了那天，正式工裁 ${B.share_laid_off.regular}%，临时和替班的裁 ${B.share_laid_off.others}%。一年后找到 78 名被裁的人，说清失业时间的 77 人里，43 人至少有三个月没有活干。`,
          en: `Two years and nine months ahead, the company stopped hiring regulars and filled each gap with a temporary. On the day, ${B.share_laid_off.regular}% of regulars were laid off and ${B.share_laid_off.others}% of the rest. Of the 78 laid-off women found a year later, 77 gave an account of lost time, and 43 of those had been without work for three months or more.`,
        },
        {
          zh: "1966 年，劳工部的一份报告说：某地 312 名正式接线员，只有 4 人被裁。两个数都对。同一张表上另外 112 个被裁的人，报告没有提。",
          en: "In 1966 a Labor Department report told of a community where, of 312 regular operators, only 4 had to be laid off. Both numbers are right. The other 112 people laid off in the same table are not mentioned.",
        },
      ],
    },
    {
      id: "ten-years",
      more: "decade",
      title: { zh: "在岗的人十年后更少留在这一行，年长的更多不再工作", en: "Ten years on, fewer were still operators, and more of the older ones were not working" },
      deck: [],
      body: [
        {
          zh: `两位经济学家把 1920、1930 年的女接线员接到十年后的普查。城市改了自动，仍做接线员的比例低 ${minus(I.all.still_operator.pp)} 个百分点，也就是少了约三分之一；不再工作的高 ${minus(I.all.not_working.pp)} 个百分点。26 岁以上的，两个数是 ${minus(I["26+"].still_operator.pp)} 和 ${minus(I["26+"].not_working.pp)}。`,
          en: `Two economists linked women who were operators in 1920 and 1930 to the census ten years later. Where the city had gone to dial, the share still operating was ${minus(I.all.still_operator.pp)} points lower, a fall of about a third, and the share not working ${minus(I.all.not_working.pp)} points higher. For those aged 26 and over the figures are ${minus(I["26+"].still_operator.pp)} and ${minus(I["26+"].not_working.pp)}.`,
        },
      ],
    },
    {
      id: "after-them",
      more: "cohort",
      title: { zh: "后来的年轻女性换了门进来，就业没有减少", en: "The young women who came after went in by other doors, and as many had work" },
      deck: [],
      body: [
        {
          zh: "改自动以后，十六到二十五岁的姑娘做接线员的少了一半到八成，有工作的比例却看不出变化。她们更多去做打字员和秘书，也更多去了餐馆。",
          en: "After the change the number of women aged 16 to 25 working as operators fell by half to four fifths, yet the share with a job shows no change. More became typists and secretaries, and more went to work in restaurants.",
        },
      ],
    },
    {
      id: "long-goodbye",
      more: "occupation",
      title: { zh: "自动化五十年，接线员才到最多；再过五十年，几乎没有了", en: "Fifty years into automation operators were at their peak; fifty years later they were all but gone" },
      deck: [],
      body: [
        {
          zh: `接线员从 1920 年的 19 万人增加到 1970 年的 42 万人，那时贝尔的电话已经几乎全是拨号。交换台搬进了医院、旅馆和公司。此后一路减少，2025 年剩 ${wan(D.peak.y2025)} 万人，不到最多时的十分之一。`,
          en: `Operators went from 190,000 in 1920 to 421,000 in 1970, by which time almost every Bell telephone had a dial. The boards had moved into hospitals, hotels and offices. The numbers have fallen ever since, to about 38,000 in 2025, less than a tenth of the peak.`,
        },
      ],
    },
    {
      id: "three-others",
      more: "others",
      title: { zh: "打字员、柜员、排字工，各有各的走法", en: "Typists, tellers and typesetters each went their own way" },
      deck: [],
      body: [
        {
          zh: `接住了年轻人的打字员，后来自己也走到了头：1999 年到 2025 年少了 ${Math.abs(D.changes_within_segment["typists D 1999-2025"])}%。取款机铺开时柜员确实没有减少，可是 2012 年到 2025 年又少了 ${Math.abs(D.changes_within_segment["tellers D 2012-2025"])}%。`,
          en: `Typing, which had taken in many of the young, came to its own end: down ${Math.abs(D.changes_within_segment["typists D 1999-2025"])}% between 1999 and 2025. Bank tellers did hold their numbers while cash machines spread, and then fell ${Math.abs(D.changes_within_segment["tellers D 2012-2025"])}% between 2012 and 2025.`,
        },
      ],
    },
    {
      id: "today",
      more: "today",
      title: { zh: "拿来想 AI，能比的是减人的办法，不能比的是结局", en: "For AI, the way jobs are cut compares; the ending does not" },
      deck: [],
      body: [
        {
          zh: "美国的工资单数据里，AI 接触多的职业，22—25 岁的人在减少，主要是因为少招。这与当年相像，作者说明这只是描述。另一项研究认为主要原因是远程办公，丹麦的研究在用了 AI 的单位里看不到差别。",
          en: "In American payroll data, workers aged 22 to 25 are declining in the jobs most exposed to AI, mainly because fewer are hired. That resembles the earlier story, and its authors call it a description only. Another study puts it down mostly to working from home, and one in Denmark finds no difference at workplaces that took up AI.",
        },
        {
          zh: "不同的地方更多：接线员丢掉的是一整项任务，由一家公司提前几年排好日程，一城一城地改。今天的 AI 同时碰到许多职业里的一部分任务，没有这样一张日程表。",
          en: "The differences are larger. Operators lost one whole task, on a timetable one company drew up years ahead, city by city. AI today touches some of the tasks in many jobs at once, and nobody has drawn up a timetable.",
        },
      ],
    },
  ],
  method: {
    lead: {
      zh: "三种“影响”分开查，各用各的材料。规则在下载文件之前写好，当时已经看到过哪些数，也写在规则里。",
      en: "The three kinds of effect are looked up separately, each from its own material. The rule was written before the files were downloaded, and it lists the figures already seen by then.",
    },
    steps: [
      {
        title: { zh: "三本账", en: "Three ledgers" },
        body: [
          {
            zh: "在岗者只用追踪到个人的材料：割接名册和连接两次普查的研究。后来者只用按城市和年份比较的研究。整个职业用普查和劳工统计的人数。人数不能用来推断某个人的去向。",
            en: "For the people at the board, only material that follows individuals: a payroll list, and a study linking one census to the next. For those who came after, only comparisons across cities and years. For the occupation, census and labour statistics. A headcount is never used to say where a person went.",
          },
        ],
      },
      {
        title: { zh: "分段，不硬接", en: "Segments, not a splice" },
        body: [
          {
            zh: "职业分类改过多次。每一段只用一个来源、一套分类，段与段之间留断口，增减的百分比只在同一段里算。",
            en: "Job classifications changed many times. Each stretch of years uses one source and one classification, with a gap left between stretches, and percentage changes are worked out only within a stretch.",
          },
        ],
      },
      {
        title: { zh: "核对", en: "Checks" },
        body: [
          {
            zh: "去向表的每一行每一列都加到总数。加不到的写出差额，不分摊。扫描件上的数看过原页，再由机器识别对一遍。",
            en: "Every row and column of the tables of destinations is added up to its total. Where one falls short, the gap is printed and not shared out. Figures from scans were read off the page and then checked by machine.",
          },
        ],
      },
    ],
  },
  avail: { line: { zh: "名单、人数和出处的表可以下载", en: "The list, the counts and their sources can be downloaded" } },
  caveat: {
    zh: `那张名单只是一座城市，割接又赶上大萧条，被裁后的难处有一部分来自萧条。十年后的结果来自 10 万人以下的城市，量的是职业收入得分，不是每个人实际挣多少。这些是已经发生的事，不能拿来预测 AI。文中用到 Anthropic 的数据，它是 AI 公司；协助这项研究的 AI 助手也是它的产品。`,
    en: `The list is one city’s, and the change there coincided with the Depression, which accounts for part of the hardship that followed. The ten-year results come from cities of up to 100,000 people and measure the usual pay of an occupation, not what each woman earned. All this has already happened and cannot be used to forecast AI. Some figures come from Anthropic, an AI company; the AI assistant that helped with this study is also its product.`,
  },
  closing: {
    statement: {
      zh: "问一份工作消失以后人去了哪里，先要问名单上写了谁。",
      en: "Before asking where people went when a job disappeared, ask whose names were on the list.",
    },
    links: [],
  },
};
