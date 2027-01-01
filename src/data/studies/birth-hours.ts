/**
 * The "hour of birth" study: 8.35 million births in Japan, the United States, Brazil and Mexico laid out
 * by weekday and hour and compared with the hours nature would give them. Numbers are read from
 * studies/birth-hours-data.json, which tools/birth/export.py writes from the registries' own files; the
 * rule was written (tools/birth/rule.md) before any microdata were downloaded.
 */
import type { DotGroup, Study, Tone } from "../research";
import { CS, D, NAME, pct } from "../forms/birth-hours";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });
const { jp, us, br, mx } = D.countries;
const births = jp.n + us.n + br.n + mx.n;
const tenThousand = (n: number) => Math.round(n / 1e4);
const moved = (x: number) => Math.round(x * 100);
const B = D.bounds;

export const birthHours: Study = {
  slug: "birth-hours",
  field: "social",
  topic: "development",
  date: "2027-01-01",
  cover: { scene: "gv-rules", tone: "peach" },
  coverLabel: {
    zh: "一只空摇篮上方排着七个圆：五个实心，最后两个只剩白圈。",
    en: "Seven discs in a row above an empty cradle: five solid, the last two only white rings.",
  },
  pages: ["overview", "download"],
  crowd: "folk",
  title: {
    zh: "出生的钟点：同一套接生技术，排出了不同的一周",
    en: "The hour of birth: the same tools, a different week",
  },
  dek: {
    zh: `引产和剖宫产在哪里都是同一套东西。把日本、美国、巴西、墨西哥的 835 万次出生按星期和钟点排开，剖宫产最少的日本，离“自然的一周”最远。`,
    en: `Induction and caesarean section are the same tools everywhere. Lay 8.35 million births in Japan, the United States, Brazil and Mexico out by weekday and hour, and Japan, which operates least, sits furthest from nature’s week.`,
  },
  period: { zh: "2014—2024 年", en: "2014–2024" },
  hero: [
    {
      text: { zh: `${NAME.jp.zh}至少有 ${moved(jp.tv)}% 的出生要换一个钟点，一周才和自然的一周一样。`, en: `In ${NAME.jp.en}, at least ${moved(jp.tv)}% of births would have to change hour for its week to match nature’s.` },
      from: { zh: "发现 02 · 四国", en: "Finding 02 · Four countries" },
    },
    {
      text: { zh: `日本的剖宫产约占 ${pct(CS.jp)}，四国里最少，一周却挪得最多。`, en: `Japan’s caesarean share is about ${pct(CS.jp)}, the lowest of the four, and its week moves the most.` },
      from: { zh: "发现 02 · 四国", en: "Finding 02 · Four countries" },
    },
    {
      text: { zh: "即使日本的剖宫产全排在工作日，周末也不该这么空。", en: "Even if every caesarean in Japan fell on a weekday, its weekends would not be this empty." },
      from: { zh: "发现 03 · 日本", en: "Finding 03 · Japan" },
    },
    {
      text: {
        zh: `美国的引产率九年里从 ${pct(D.usTrend[0].induced)} 升到 ${pct(D.usTrend.at(-1)!.induced)}，引产孩子的钟点反而更接近自然。`,
        en: `US induction rose from ${pct(D.usTrend[0].induced)} to ${pct(D.usTrend.at(-1)!.induced)} in nine years, and induced births moved closer to nature’s hours.`,
      },
      from: { zh: "发现 07 · 规则", en: "Finding 07 · Rules" },
    },
    {
      text: { zh: "墨西哥私立医院的计划剖宫产，早上 7 点就开台。", en: "In Mexico’s private hospitals the planned caesareans begin at seven in the morning." },
      from: { zh: "发现 05 · 排班", en: "Finding 05 · Schedules" },
    },
  ],
  intro: {
    before: { zh: "这项研究把", en: "This study laid out" },
    count: births.toLocaleString("en-US"),
    after: { zh: "次出生按星期几和钟点排开，和“自然钟点”一格一格地比。", en: "births by weekday and hour and compared them, cell by cell, with nature’s hours." },
    tail: { zh: "下面是比出来的结果。", en: "Here is what the comparison gave." },
  },
  dots: {
    caption: { zh: "每个点约 1 万次出生，按国家归堆。", en: "Each dot is about 10,000 births, grouped by country." },
    unit: "万",
    key: [
      { tone: "clay", label: { zh: "日本，2024 年", en: "Japan, 2024" } },
      { tone: "sky", label: { zh: "美国、巴西、墨西哥，2023 年", en: "United States, Brazil and Mexico, 2023" } },
    ],
    groups: [
      C("日本", "Japan", tenThousand(jp.n), "clay"),
      C("美国", "United States", tenThousand(us.n), "sky"),
      C("巴西", "Brazil", tenThousand(br.n), "sky"),
      C("墨西哥", "Mexico", tenThousand(mx.n), "sky"),
    ],
  },
  findings: [
    {
      id: "nature",
      more: "nature",
      title: { zh: "没有人排班的时候，七天几乎一样", en: "When nobody schedules, the seven days are nearly alike" },
      deck: [],
      body: [
        {
          zh: `助产所、计划在家和医疗机构以外的出生，周末和工作日几乎一样多；一天之内夜里高、下午低。这就是本研究用来比较的“自然钟点”。`,
          en: `Births in birth centres, planned home births and births outside health facilities are almost as frequent on weekends as on weekdays; within a day there are more at night and fewer in the afternoon. That is the yardstick this study calls nature’s hours.`,
        },
      ],
    },
    {
      id: "four",
      more: "four",
      title: { zh: "剖宫产最少的日本，一周挪得最多", en: "Japan operates least and moves its week the most" },
      deck: [],
      body: [
        {
          zh: `要把实际的一周变回自然的一周，日本至少得挪动 ${moved(jp.tv)}% 的出生，巴西 ${moved(br.tv)}%，墨西哥 ${moved(mx.tv)}%，美国 ${moved(us.tv)}%。剖宫产占比依次是约 ${pct(CS.jp)}、${pct(CS.br)}、${pct(CS.mx)}、${pct(CS.us)}。`,
          en: `To turn the actual week back into nature’s, Japan would have to move at least ${moved(jp.tv)}% of births, Brazil ${moved(br.tv)}%, Mexico ${moved(mx.tv)}% and the United States ${moved(us.tv)}%. Their caesarean shares are about ${pct(CS.jp)}, ${pct(CS.br)}, ${pct(CS.mx)} and ${pct(CS.us)}.`,
        },
      ],
    },
    {
      id: "bound",
      more: "japan",
      title: { zh: "光靠剖宫产，解释不了日本的周末", en: "Caesareans alone cannot explain Japan’s weekends" },
      deck: [],
      body: [
        {
          zh: `假设日本的剖宫产全部排在工作日，周末的日均出生最低也有工作日的 ${pct(B.all.bound)}。实际只有 ${pct(B.all.observed)}。一部分阴道分娩的时间也被安排过，这是推论。`,
          en: `Even if every Japanese caesarean fell on a weekday, a weekend day would still see at least ${pct(B.all.bound)} as many births as a weekday. The actual figure is ${pct(B.all.observed)}. Some vaginal births must be timed too; that is an inference.`,
        },
      ],
    },
    {
      id: "within",
      more: "inside",
      title: { zh: "同一国里，医院类型的差别多半不如国别大", en: "Inside a country, type of hospital mostly matters less than the country" },
      deck: [],
      body: [
        {
          zh: "事先押的是反过来。按原话（含助产所、自宅）它在日、美、墨成立；按后来收紧、只比医院类分组的版本，多半不成立。按支付方分，美国医疗补助与私人保险的钟几乎一样；只有墨西哥几个系统之间的差别超过了国与国之间。",
          en: "The bet had been the other way round. As first written, counting birth centres and homes, it holds in Japan, the US and Mexico; in the stricter, hospital-only version adopted later it mostly fails. By payer, US Medicaid and private insurance keep almost the same week; only Mexico’s health systems differ by more than the countries do.",
        },
      ],
    },
    {
      id: "rules",
      more: "rules",
      title: { zh: "规则变了以后，钟点有动，但不一定朝一个方向", en: "After the rules changed the week moved, not always the same way" },
      deck: [],
      body: [
        {
          zh: "美国引产增加以后，引产的孩子反而分散到了更多钟点；巴西限制 39 周以前的按需剖宫产以后，营利医院的一周只挪回一点；这些序列没有对照组。",
          en: "As induction grew in the United States, induced births spread over more hours; after Brazil limited caesareans on request before 39 weeks, the week in for-profit hospitals moved back only a little; these series have no control group.",
        },
      ],
    },
  ],
  method: {
    lead: {
      zh: "规则在下载任何微观数据之前写好，之后每次改动都记在同一个文件里。",
      en: "The rule was written before any microdata were downloaded, and every later change is logged in the same file.",
    },
    steps: [
      {
        title: { zh: "一周 168 格", en: "168 cells" },
        body: [
          {
            zh: "每个国家、每类机构的出生按星期几和小时数进 168 个格子，再按那一年每个星期几有几天校正。",
            en: "Each country’s and each institution’s births are counted into the 168 weekday-hour cells and corrected for how many of each weekday the year had.",
          },
        ],
      },
      {
        title: { zh: "自然钟点", en: "Nature’s hours" },
        body: [
          {
            zh: "取同一国、同一年干预最少的出生的 24 小时曲线，平均铺到七天。",
            en: "The 24-hour curve of the least medicalised births of the same country and year, spread evenly over the seven days.",
          },
        ],
      },
      {
        title: { zh: "挪动比例", en: "The share moved" },
        body: [
          {
            zh: "两个分布对应格子之差的绝对值加总再除以二：至少要把这么大比例的出生换个格子，两张钟才一样。",
            en: "Half the sum of the absolute differences between the two distributions: at least this share of births must change cell for the two weeks to match.",
          },
        ],
      },
    ],
  },
  avail: { line: { zh: "每一类机构的 168 格计数、逐日出生数和汇总指标可以下载", en: "The 168-cell counts for every group, the daily births and the summary measures can be downloaded" } },
  caveat: {
    zh: "钟点记录的是孩子什么时候生下来，本身不说哪种安排更好；凡涉及母婴结局的话都是别人研究里的相关或因果结论，照原样标明。四个国家的登记口径不同：日本的人口动态统计没有分娩方式，剖宫产比例取自 2023 年 9 月的医疗机构调查；美国公开文件只有月份和星期几；“自然钟点”取自人数很少、也经过自我选择的一群出生。",
    en: "The hour records when a child was born; on its own it does not say which arrangement is better, and anything said about outcomes comes from other studies, marked as correlation or causal as their authors had it. The four registries differ: Japan’s vital statistics do not record the way of birth, so its caesarean share comes from a survey of medical institutions in September 2023; the US public file gives only month and weekday; and nature’s hours rest on a small and self-selected group of births.",
  },
  closing: {
    statement: {
      zh: "问一项技术带来了什么，先看它被排进了谁的一周。",
      en: "To ask what a technology has done, look first at whose week it was fitted into.",
    },
    links: [],
  },
};
