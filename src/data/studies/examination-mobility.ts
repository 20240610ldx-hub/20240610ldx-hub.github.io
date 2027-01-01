/**
 * The "寒门出贵子吗" study (examination-mobility): who passed, from the Ming examination rosters to the gaokao.
 * Counts come from examination-mobility-data.json (tools/keju/build.py); published figures are cited in the report.
 */
import type { DotGroup, Study, Tone } from "../research";
import D from "./examination-mobility-data.json";

const P = D.pooled, S = D.stock.drop;
const r = (x: number) => Math.round(x);
const n0 = (x: number) => x.toLocaleString("en-US");
const humble = Math.round((D.jinshi * P[1]) / 100), office = D.jinshi - humble;
const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });

export const examinationMobility: Study = {
  slug: "examination-mobility",
  field: "social",
  topic: "population",
  date: "2026-12-31",
  cover: { scene: "gv-rules", tone: "gray" },
  coverLabel: {
    zh: "一支大毛笔从左下伸进画面，笔尖引出一道朱红的阶梯线，爬过蓝色色块，停在一个小方框上。",
    en: "A large writing brush reaches in from the lower left; from its tip a cinnabar line climbs like a stair across a blue field to a small square.",
  },
  pages: ["overview", "download"],
  title: {
    zh: "寒门出贵子吗：从科举到高考的流动账",
    en: "Who gets through: a ledger of mobility from the imperial examinations to the gaokao",
  },
  dek: {
    zh: `明代进士里，祖上三代没做过官的约占 ${r(P[1])}%；换一种定义可以是 ${r(P[0])}%，也可以是 ${r(P[31])}%。这个比例后来降过，可单凭它说不出考试是不是变得不公平。`,
    en: `About ${r(P[1])} in a hundred Ming graduates had no office in three generations; other rules make it ${r(P[0])} or ${r(P[31])}. The share later fell, but that alone does not show the examinations had grown less fair.`,
  },
  period: { zh: "1148—2026 年", en: "1148–2026" },
  hero: [
    {
      text: { zh: `${n0(D.jinshi)} 名明代进士，三代无官的占 ${r(P[1])}%。把功名、荣衔和兄弟也算上，只剩 ${r(P[31])}%。`, en: `Of ${n0(D.jinshi)} Ming graduates, ${r(P[1])}% had no office in three generations. Count degrees, titles and brothers and ${r(P[31])}% remain.` },
      from: { zh: "发现 01 · 定义", en: "Finding 01 · Definitions" },
    },
    {
      text: { zh: `寒门比例从 ${S.early}% 降到 ${S.late}%。官宦人家的份额只要多出四成多，不需要任何舞弊就能降这么多。`, en: `The share of newcomers fell from ${S.early}% to ${S.late}%. A rise of four in ten in the share of official families would do that with no unfairness at all.` },
      from: { zh: "发现 03 · 算术", en: "Finding 03 · Arithmetic" },
    },
    {
      text: { zh: "1451 年取消分区名额，北方进士立刻从四分之一掉到不足两成。三年后恢复，又回来了。", en: "Drop the regional quotas in 1451 and the northern share fell from a quarter to under a fifth; restore them three years later and it came back." },
      from: { zh: "发现 04 · 地域", en: "Finding 04 · Regions" },
    },
    {
      text: { zh: "高等教育毛入学率过了六成。差距移到了学校层级和考场之前。", en: "The gross enrolment ratio of higher education has passed sixty per cent. The gap moved to the tier of university and to before the hall." },
      from: { zh: "发现 05 · 今天", en: "Finding 05 · Today" },
    },
    {
      text: { zh: "二十年后名校里的“第一代大学生”多半会变少，即使机会并没有变得更不公平。", en: "In twenty years there will likely be fewer first-generation students at top universities, even if chances grow no less fair." },
      from: { zh: "发现 06 · 下一代", en: "Finding 06 · Next generation" },
    },
  ],
  intro: {
    before: { zh: "1430 到 1610 年的登科录记下了", en: "Examination rosters of 1430–1610 record the ancestry of" },
    count: n0(D.jinshi),
    after: { zh: "名进士祖上三代的官职。", en: "graduates over three generations." },
    tail: { zh: "下面从这本账说起。", en: "The story starts from that ledger." },
  },
  dots: {
    caption: { zh: `每个点约代表 40 名进士，按祖上三代有无官职分成两堆。`, en: `Each dot stands for about forty graduates, split by whether any of three generations held office.` },
    unit: "人",
    groups: [C("三代无官", "No office in three generations", humble, "sky"), C("三代有官", "Office in three generations", office, "clay")],
  },
  findings: [
    {
      id: "define",
      more: "define",
      title: { zh: "寒门占几成，先看怎么算", en: "The share of newcomers depends on the rule" },
      deck: [],
      body: [{ zh: `只看父亲是 ${r(P[0])}%，看三代官职是 ${r(P[1])}%，加上功名、荣衔和兄弟是 ${r(P[31])}%。`, en: `By the father alone ${r(P[0])}%; by three generations of posts ${r(P[1])}%; with degrees, titles and brothers ${r(P[31])}%.` }],
    },
    {
      id: "hidden",
      more: "hidden",
      title: { zh: "看不见的那一半", en: "The half we cannot see" },
      deck: [],
      body: [{ zh: `三代无官的进士里，有同县同姓前辈进士的占 ${D.lineage.humble.observed}%，高于偶然的 ${D.lineage.humble.chance}%。`, en: `${D.lineage.humble.observed}% of untitled graduates had a county namesake before them, against ${D.lineage.humble.chance}% by chance.` }],
    },
    {
      id: "arithmetic",
      more: "arithmetic",
      title: { zh: "比例下降不等于不公平", en: "A falling share is not unfairness" },
      deck: [],
      body: [{ zh: "寒门比例是名额、官宦人家存量和相对机会三个量混在一起的结果。", en: "The share of newcomers mixes three things: places, the stock of official families and relative chance." }],
    },
    {
      id: "rolls",
      more: "rolls",
      title: { zh: "名额按地方分", en: "Places by region" },
      deck: [],
      body: [{ zh: "南北中卷和分省取中让边远地区上了榜，也让一部分高分考生落榜。", en: "Regional rolls and provincial quotas put frontier provinces on the list and failed some stronger papers." }],
    },
    {
      id: "today",
      more: "today",
      title: { zh: "门开大了，差距换了地方", en: "The gate widened; the gap moved" },
      deck: [],
      body: [{ zh: "按《无声的革命》的数字，1995—1999 年北大单位负责人子女和农民子女的入学机会相差几十倍。", en: "By the figures of A Silent Revolution, the chances of the children of heads of organisations and of farmers entering Peking University differed tens of times in 1995–1999." }],
    },
    {
      id: "next",
      more: "next",
      title: { zh: "下一代", en: "The next generation" },
      deck: [],
      body: [{ zh: "父母学历普及以后，“第一代大学生”的比例会机械地下降。", en: "Once parents commonly hold degrees, the share of first-generation students falls by arithmetic." }],
    },
  ],
  method: {
    lead: {
      zh: "进士的祖上三代从登科录来，定义分开关逐一计算，趋势和名额用两个简单模型来读。",
      en: "Three generations from the rosters, every definition counted separately, and two simple models to read the trend and the quotas.",
    },
    steps: [
      {
        title: { zh: "数", en: "Count" },
        body: [{ zh: "同一份录里记的父、祖、曾祖、兄弟，才算数；32 种定义组合全部算好。", en: "Only kin recorded by the same roster count; all 32 combinations of definitions are computed." }],
      },
      {
        title: { zh: "比", en: "Compare" },
        body: [{ zh: "跨时段只比 1430 年以后的榜；更早的榜几乎不记祖上官职。", en: "Trends use rosters from 1430; earlier ones record almost no posts." }],
      },
      {
        title: { zh: "分清", en: "Separate" },
        body: [{ zh: "记录、估算、情景和作者判断分开标注。", en: "Records, estimates, scenarios and judgements are marked apart." }],
      },
    ],
  },
  avail: { line: { zh: "计数、名额、分区和抽样表都可以下载", en: "The counts, quotas, regions and the sample can be downloaded" } },
  caveat: {
    zh: "进士名单只记考中的人，看不见落榜者和进不了考场的人。登科录的记录详略前后不一；明代官宦人家占户数的比例没有记录，相对机会只能给量级。古今“寒门”的定义不同，不能直接比大小。",
    en: "A list of graduates records only those who passed, not those who failed or never reached the hall. Rosters differ in how much they record, and the share of official households is unknown, so relative chances are orders of magnitude. “Poor family” means different things then and now.",
  },
  closing: {
    statement: { zh: "读榜上的寒门，先看门外有多少人家不用从头开始，再看两类孩子的机会差多少。", en: "To read the share of newcomers on a list, look first at how many families outside it need not start from nothing, and then at how far apart two children’s chances are." },
    links: [],
  },
};
