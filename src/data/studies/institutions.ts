/**
 * The "necessity and chance" study: how much of a country's later growth could have been told in
 * advance from its income and a score for its institutions, 142 countries and territories,
 * 1950–2020. The numbers are read from institutions-data.json, written by the study's own scripts,
 * so the text cannot drift from the results. The rule was fixed before any data were downloaded;
 * whatever was added after seeing the main result is called so in the text.
 */
import type { DotGroup, Study, Tone } from "../research";
import D from "./institutions-data.json";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });
const F = D.fell_decades as Record<string, number>;
const threeUp = Object.entries(F).reduce((s, [k, n]) => (Number(k) >= 3 ? s + n : s), 0);
const best = Math.max(...Object.values(D.horizon).map((h) => h.score[0]));
const { low, high } = D.spread;
/** a country's place among all in the decade beginning in `y` */
const place = (c: "JPN" | "IRL", y: number) => D.decades[c].rank[(y - 1950) / 10];
const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;

export const institutions: Study = {
  slug: "necessity-and-chance",
  field: "social",
  topic: "development",
  date: "2026-12-23",
  cover: { scene: "gv-rules", tone: "heather" },
  pages: ["overview", "download"],
  crowd: "folk",
  title: {
    zh: "国家兴衰里的必然与偶然：制度说得清谁富，说不清谁会变富",
    en: "Necessity and chance in the fortunes of nations: institutions tell who is rich, not who will grow",
  },
  dek: {
    zh: `${D.countries} 个国家和地区，1950 年到 2020 年。法治得分高的地方大多富裕，可是单凭得分，几乎不能提前说出谁会增长得快，看 70 年也不行。得分高的地方更明显的特点，是跌得少。`,
    en: `${D.countries} countries and territories, 1950 to 2020. Places with a high score for the rule of law are mostly rich, yet the score says almost nothing in advance about who will grow fast, even seventy years ahead. What marks the high scorers more clearly is that they fall less often.`,
  },
  period: { zh: "1950—2020 年", en: "1950–2020" },
  hero: [
    {
      text: { zh: `一个十年里增长最快的五分之一，到下个十年，平均只有四成还在前列。`, en: `Of the fastest-growing fifth in one decade, four in ten on average are still there in the next.` },
      from: { zh: "发现 01 · 延续", en: "Finding 01 · Persistence" },
    },
    {
      text: { zh: `多知道一个法治得分，预测增长的误差最多少 ${best}%。`, en: `Knowing the rule-of-law score as well cuts the error in predicting growth by ${best}% at most.` },
      from: { zh: "发现 02 · 预测", en: "Finding 02 · Prediction" },
    },
    {
      text: { zh: `起点相近的两国，30 年后得分高的一方领先的占 ${D.pairs["30"].win[0]}%。抛硬币是 50%。`, en: `When two countries start level, the higher scorer is ahead thirty years later ${D.pairs["30"].win[0]}% of the time. A coin gives 50%.` },
      from: { zh: "发现 03 · 配对", en: "Finding 03 · Pairs" },
    },
    {
      text: { zh: `十年下来反而变穷的情形，低分组占 ${low.fell[0]}%，高分组占 ${high.fell[0]}%。`, en: `Decades that end poorer than they began: ${low.fell[0]}% among low scorers, ${high.fell[0]}% among high ones.` },
      from: { zh: "发现 04 · 下跌", en: "Finding 04 · Falls" },
    },
    {
      text: { zh: "如果财富不再靠多数人，富了以后制度变好的那条联系，还在不在？", en: "If wealth no longer rests on most people, does the link from riches to better institutions still hold?" },
      from: { zh: "发现 06 · AI", en: "Finding 06 · AI" },
    },
  ],
  intro: {
    before: { zh: "这项研究看了", en: "This study followed" },
    count: String(D.countries),
    after: { zh: "个国家和地区七个十年的增长，问其中有多少事先说得出来。", en: "countries and territories through seven decades of growth, and asked how much of it could have been told in advance." },
    tail: { zh: "下面是算出来的结果。", en: "Here is what the numbers gave." },
  },
  dots: {
    caption: {
      zh: "每个点是一个国家或地区，按七个十年里人均收入下降过几个十年归堆。",
      en: "Each dot is a country or territory, grouped by how many of its seven decades ended with lower income per head.",
    },
    unit: "个",
    key: [
      { tone: "olive", label: { zh: "没有哪个十年下降", en: "No decade of falling income" } },
      { tone: "clay", label: { zh: "下降过，颜色越深次数越多", en: "One or more, the deeper the more" } },
    ],
    groups: [
      C("没有下降过", "Never", F["0"], "olive"),
      C("一个十年", "One decade", F["1"], "gray"),
      C("两个十年", "Two decades", F["2"], "kraft"),
      C("三个或更多", "Three or more", threeUp, "clay"),
    ],
  },
  findings: [
    {
      id: "persistence",
      more: "persist",
      title: { zh: "这十年快，下个十年未必快", en: "A fast decade is a poor promise of the next" },
      deck: [],
      body: [
        {
          zh: `一国相邻两个十年的增长率，相关平均只有 ${D.persistence.mean[0]}。增长最快的五分之一里，平均四成留到下一个十年，全凭运气也会有两成。七个十年都留在前列的，一个也没有。`,
          en: `Growth in one decade and the next correlate at only ${D.persistence.mean[0]} on average. Four in ten of the fastest fifth stay there for another decade, where luck alone would keep two in ten. Not one country stayed there through all seven.`,
        },
        {
          zh: `日本在 1960 年代增长排第 ${place("JPN", 1960)}，2000 年代排第 ${place("JPN", 2000)}；爱尔兰在 1990 年代排第 ${place("IRL", 1990)}，2000 年代排第 ${place("IRL", 2000)}。`,
          en: `Japan ranked ${nth(place("JPN", 1960))} in the 1960s and ${nth(place("JPN", 2000))} in the 2000s. Ireland ranked ${nth(place("IRL", 1990))} in the 1990s and ${nth(place("IRL", 2000))} in the 2000s.`,
        },
      ],
    },
    {
      id: "prediction",
      more: "horizon",
      title: { zh: "知道制度得分，几乎猜不准谁会增长", en: "The score for institutions barely helps to say who will grow" },
      deck: [],
      body: [
        {
          zh: `只用起点收入去猜一个国家以后的增长，再加上法治得分，误差在 10 年上少 ${D.horizon["10"].score[0]}%，30 年上少 ${D.horizon["30"].score[0]}%，70 年上少 ${D.horizon["70"].score[0]}%，都分不清是不是零。换成受教育年限，分别少 ${D.horizon["10"].school[0].toFixed(1)}%、${D.horizon["30"].school[0]}% 和 ${D.horizon["70"].school[0]}%。`,
          en: `Start by guessing a country's later growth from its income alone. Adding the rule-of-law score cuts the error by ${D.horizon["10"].score[0]}% over ten years, ${D.horizon["30"].score[0]}% over thirty and ${D.horizon["70"].score[0]}% over seventy, none of them distinguishable from zero. Adding years of schooling instead cuts it by ${D.horizon["10"].school[0].toFixed(1)}%, ${D.horizon["30"].school[0]}% and ${D.horizon["70"].school[0]}%.`,
        },
        {
          zh: `事先定下的门槛是 10%。换指标、换样本、换数据库，八种算法里制度得分最多做到 ${D.horizon_max_any_variant[0]}%，没有一种过线。`,
          en: `The bar set beforehand was 10%. Across eight versions, with other scores, samples and data, the most any score managed was ${D.horizon_max_any_variant[0]}%.`,
        },
      ],
    },
    {
      id: "pairs",
      more: "pairs",
      title: { zh: "起点相近的两国，得分高的一方只略占上风", en: "When two countries start level, the higher scorer has only a slight edge" },
      deck: [],
      body: [
        {
          zh: `把起点收入相差 10% 以内的国家两两配对，10 年后得分高的一方领先的占 ${D.pairs["10"].win[0]}%，30 年后 ${D.pairs["30"].win[0]}%，70 年后 ${D.pairs["70"].win[0]}%。同时，差距拉得很开：50 年后，一半以上的配对相差一倍还多。`,
          en: `Pair up every two countries whose incomes started within 10% of each other. The higher scorer is ahead in ${D.pairs["10"].win[0]}% of pairs after ten years, ${D.pairs["30"].win[0]}% after thirty and ${D.pairs["70"].win[0]}% after seventy. The gaps themselves grow wide: after fifty years more than half the pairs are over twofold apart.`,
        },
        {
          zh: "开算以前，作者押 40%，AI 助手押 60%。算出来在两人中间。",
          en: "Before the calculation the author bet on 40% and the AI assistant on 60%. The answer fell between the two.",
        },
      ],
    },
    {
      id: "falls",
      more: "falls",
      title: { zh: "得分高的国家，更明显的特点是跌得少", en: "What marks the high scorers is that they fall less often" },
      deck: [],
      body: [
        {
          zh: `人均收入十年下来反而下降的，低分组占 ${low.fell[0]}%，中间组占 ${D.spread.middle.fell[0]}%，高分组占 ${high.fell[0]}%。年均增长超过 5% 的十年，两头是 ${low.over5[0]}% 和 ${high.over5[0]}%，范围有重叠。`,
          en: `Decades that ended with lower income per head make up ${low.fell[0]}% for the low-scoring third, ${D.spread.middle.fell[0]}% for the middle and ${high.fell[0]}% for the high. Decades of growth above 5% a year make up ${low.over5[0]}% and ${high.over5[0]}% at the two ends, with ranges that overlap.`,
        },
        {
          zh: "把收入的影响扣掉以后，这个差别仍在；但在最穷的三分之一国家里，看不出来。",
          en: "The difference remains once income is allowed for, but among the poorest third it cannot be seen.",
        },
      ],
    },
    {
      id: "direction",
      more: "direction",
      title: { zh: "收入能预告以后的制度，制度难预告以后的增长", en: "Income foretells later institutions better than institutions foretell growth" },
      deck: [],
      body: [
        {
          zh: `反过来问：知道一国的收入，能不能猜准它的法治得分以后怎样变？30 年上误差少 ${D.reverse["30"].income_to_score[0]}%，这一次分得清不是零。不算石油出口国，关系更强。`,
          en: `Ask it the other way: does a country's income help to say how its rule-of-law score will change? Over thirty years it cuts the error by ${D.reverse["30"].income_to_score[0]}%, and this time the figure is clear of zero. Without the oil exporters the link is stronger.`,
        },
        {
          zh: "这是看过主结果以后加的检验，换成选举民主指数就看不到。它与“先富起来，制度再跟上”的次序相合，还不能当作证明。",
          en: "This test was added after the main result was known, and with an electoral-democracy score it shows nothing. It fits the order “riches first, institutions after” without proving it.",
        },
      ],
    },
    {
      id: "ai",
      more: "ai",
      title: { zh: "如果 AI 让财富不再靠多数人，这条联系可能会变", en: "If AI makes wealth without most people, that link may change" },
      deck: [],
      body: [
        {
          zh: "这一节是推断，没有数据能验证。过去国家变富，要靠很多人做工、缴税、当兵、办事，回应他们的要求也就有了理由。AI 若替下其中一大部分，威权和民主两种制度都可能剧变，而且各有两个方向。",
          en: "This part is inference, and no data can test it yet. Countries used to grow rich through the work, taxes, soldiering and paperwork of a great many people, which gave them a reason to answer to those people. If AI takes over much of that, both authoritarian and democratic systems could change sharply, and each in two directions.",
        },
        {
          zh: "威权制度可能更稳，因为看管不再需要那么多人；也可能更脆，因为人们不敢说真话，机器学到的也不是真话。民主制度可能被更会说服、却更不准确的 AI 削弱，也可能借它找到原来谈不拢的共识。",
          en: "Authoritarian rule may grow steadier, since watching people takes fewer people; or more brittle, since those afraid to speak the truth leave none for the machine to learn. Democracy may be weakened by AI that persuades better and informs worse, or use it to find agreement where talks had stalled.",
        },
      ],
    },
  ],
  method: {
    lead: {
      zh: "规则在下载数据之前写定，两边的押注也在那之前写下；后来加的检验，文中都注明是后加的。",
      en: "The rule and both bets were written down before the data were downloaded. Tests added later are marked as such.",
    },
    steps: [
      {
        title: { zh: "什么算必然，什么算偶然", en: "What counts as necessity, and as chance" },
        body: [
          {
            zh: "站在某一年，用收入和制度得分事先猜得中的部分算必然，剩下的算偶然。剩下的里面还有许多没有量到的原因，所以它只是偶然的上限。",
            en: "Stand in a given year. What income and the score can tell in advance counts as necessity, and the rest as chance. That rest also holds many causes nobody measured, so it is an upper limit on chance.",
          },
        ],
      },
      {
        title: { zh: "数据", en: "Data" },
        body: [
          {
            zh: `收入用 Maddison Project 2023 的人均 GDP，取 1950 年到 2022 年逐年齐全的 ${D.countries} 个国家和地区；制度用 V-Dem 第 16 版的法治指数，取起始年之前五年的平均。`,
            en: `Income is GDP per head from the Maddison Project 2023, for the ${D.countries} countries and territories with every year from 1950 to 2022. Institutions are the rule-of-law index of V-Dem version 16, averaged over the five years before each starting year.`,
          },
        ],
      },
      {
        title: { zh: "怎样检验", en: "How it was tested" },
        body: [
          {
            zh: "每次留出一个国家，用其余国家算出规律，再去猜留出的这一个。范围由按国家重抽样 1000 次得到。",
            en: "One country at a time is held out, the pattern is worked out from the others, and the one held out is then predicted. Ranges come from resampling the countries 1,000 times.",
          },
        ],
      },
    ],
  },
  avail: { line: { zh: "八种算法的结果表可以下载", en: "The result tables for all eight versions can be downloaded" } },
  caveat: {
    zh: "制度得分由专家打出，有误差，也只量了制度的一面；误差会把关系冲淡，所以“看不出”不等于“没有作用”。文中的关系都是相关，不能读成因果。早年的收入多为后人估计。本文不比较各种体制的优劣，也不评论任何现任政府。",
    en: "The score is given by experts, carries error and covers one side of institutions. Error weakens any relation, so “cannot be seen” does not mean “has no effect”. The relations here are correlations and should not be read as causes. Income in the early years is mostly estimated after the fact. Nothing here ranks political systems or comments on any present government.",
  },
  closing: {
    statement: {
      zh: "一个国家现在富不富，过去能说明很多；它以后会不会更富，过去说得很少。",
      en: "The past says a good deal about how rich a country is, and little about how fast it will grow.",
    },
    links: [],
  },
};
