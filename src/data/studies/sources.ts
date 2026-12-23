/**
 * The spinach study: one story, a decimal point misplaced by a German chemist, followed back through
 * ten tellings to where it should begin. The chain itself is data/forms/copies.ts, the report
 * data/analysis/sources.ts. Everything said of a source is this study's own reading of it; whatever
 * was seen only as quoted by others is marked so there.
 */
import type { DotGroup, Study, Tone } from "../research";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });

export const sources: Study = {
  slug: "spinach-decimal-point",
  field: "social",
  topic: "sources",
  date: "2026-12-22",
  cover: { scene: "gv-rules", tone: "cactus" },
  pages: ["overview"],
  title: { zh: "没人找到的小数点：菠菜含铁的故事怎样抄成事实", en: "The decimal point nobody found: how a story about spinach was copied into fact" },
  dek: {
    zh: "都说有位德国化学家点错了小数点，菠菜的铁才多算了十倍。把这个故事的十种讲法一份份往回查，查到头，没有一份说得出小数点点错在哪里。",
    en: "A German chemist, the story goes, misplaced a decimal point and gave spinach ten times its iron. Ten tellings, followed back one by one, and not one can say where the point went wrong.",
  },
  period: { zh: "2026 年", en: "2026" },
  hero: [
    { text: { zh: "1972 年，它还只是“很可能”。", en: "In 1972 it was only “may well”." }, from: { zh: "发现 01 · 语气", en: "Finding 01 · Tone" } },
    { text: { zh: "九年以后，它成了“已经证明”。", en: "Nine years later it was “had shown”." }, from: { zh: "发现 01 · 语气", en: "Finding 01 · Tone" } },
    { text: { zh: "化学家的名字和笔记本，是四十年后才有的。", en: "The chemist's first name and his notebook arrived forty years on." }, from: { zh: "发现 02 · 细节", en: "Finding 02 · Detail" } },
    { text: { zh: "3.5 和 35 都有人测到过：一个是鲜菜，一个是干菜。", en: "Both 3.5 and 35 have been measured: one is fresh spinach, the other dried." }, from: { zh: "发现 03 · 数字", en: "Finding 03 · Number" } },
    { text: { zh: "来反驳它的论文，成了它的参考文献。", en: "The paper that refuted it became its reference." }, from: { zh: "发现 04 · 更正", en: "Finding 04 · Repair" } },
  ],
  intro: {
    before: { zh: "这项研究把同一个故事的", en: "This study laid" },
    count: "10",
    after: { zh: "种讲法逐份比对，再回到 1846 年以来的化验数据里找那个小数点。", en: "tellings of one story side by side, and went back to the analyses made since 1846 to look for its decimal point." },
    tail: { zh: "下面是查到的。", en: "Here is what it found." },
  },
  dots: {
    caption: { zh: "每个点是一种讲法，按本研究核对到哪一步归堆。", en: "Each dot is one telling, grouped by how far this study could check it." },
    unit: "份",
    groups: [C("读过全文", "Read in full", 5, "olive"), C("读了一部分", "Read in part", 2, "kraft"), C("只见到引述", "Seen as quoted", 3, "gray")],
  },
  findings: [
    {
      id: "doubt",
      more: "hedge",
      title: { zh: "“很可能”变成“已经证明”，只用了九年，中间没有添过一条证据", en: "Within nine years “may well” became “had shown”, and no evidence was added in between" },
      deck: [],
      body: [
        {
          zh: "营养学教授本德 1972 年说，菠菜补铁的名声很可能出自一个点错的小数点；1977 年写成似乎；1981 年，《英国医学杂志》的一篇文章写成已经证明，没有给出人名和文献。1989 年和 1995 年的两种医学出版物引用它，又把犯错的年代抄错了。",
          en: "In 1972 the nutrition professor Arnold Bender said that spinach's fame may well have grown from a misplaced decimal point. By 1977 it appeared to have done so. In 1981 an article in the British Medical Journal said it had been shown, with no name and no reference. Two medical publications of 1989 and 1995 cited that article and got the decade of the mistake wrong.",
        },
      ],
    },
    {
      id: "particulars",
      more: "detail",
      title: { zh: "丢的是来历，添的是细节：故事越讲越具体，出处越来越少", en: "Sources drop out and details come in: the story grows more precise as its origins vanish" },
      deck: [],
      body: [
        {
          zh: "第一份交代了四条来历。四十年后，来历没有了，却有了名字 Erich、一本笔记本，以及 3.5 毫克写成 35 毫克这一对数字。2013 年故事进了中文报纸；2023 年，反驳它的论文的题目被写成了它的出处；2026 年的一份没有任何出处。",
          en: "The first telling names four sources. Forty years later they are gone, and there is a first name, Erich, a notebook, and the pair 3.5 mg and 35 mg. In 2013 the story entered a Chinese newspaper; in 2023 the title of the paper refuting it was given as its source; the telling of 2026 gives none.",
        },
      ],
    },
    {
      id: "arithmetic",
      more: "number",
      title: { zh: "算术对不上：点错一位是 10 倍，那两个数差的是 7.3 倍和 16.4 倍", en: "The arithmetic does not fit: a slipped point is a factor of 10, and those two figures are out by 7.3 and 16.4" },
      deck: [],
      body: [
        {
          zh: "Wolff 1871 年的汇编里，菠菜的两行折成铁是每 100 克干菜 239 毫克和 537 毫克；邦格 1892 年测得 32.7 毫克，并指出书里的数高了 16 倍。3.5 和 35 倒都有人测到过：菠菜九成是水，去掉水，数字大约乘十。这是最省事的解释，还不是查实的来历。",
          en: "In Wolff's compilation of 1871 the two rows for spinach come to 239 and 537 mg of iron per 100 g dry. Bunge measured 32.7 mg in 1892 and said the book was sixteen times too high. But 3.5 and 35 have both been measured: spinach is nine-tenths water, and without it the number grows about tenfold. That is the simplest explanation, not a proven origin.",
        },
      ],
    },
    {
      id: "corrections",
      more: "repair",
      title: { zh: "来纠正它的人也抄错过", en: "The people who came to correct it made copying errors too" },
      deck: [],
      body: [
        {
          zh: "2010 年，有人断定小数点是 1981 年那篇文章编出来的，同年就找到了更早的说法；2019 年出版的论文又把“高了十倍”推早到 1960 年。真点错过的例子也有，一处在 1898 年的报纸，一处在 1939 年的《科学》杂志，都不是故事里说的那一个。",
          en: "In 2010 one researcher concluded that the article of 1981 had invented the decimal point; an earlier telling turned up the same year. A paper published in 2019 pushed the claim of “ten times too high” back to 1960. Real slips are on record, one in a newspaper of 1898 and one in Science in 1939, and neither is the one in the story.",
        },
      ],
    },
  ],
  method: {
    lead: { zh: "沿着引用一份份往回走，每一步都写明核对到什么程度。", en: "Back along the citations, one telling at a time, saying at each step how far it was checked." },
    steps: [
      {
        title: { zh: "逐份记录", en: "Record each telling" },
        body: [{ zh: "记下作者、年份、题目、说法、引用和变化，区分读过全文、读了一部分和只见到引述。", en: "Author, year, title, claim, citation and change, with what was read in full, read in part and only seen quoted kept apart." }],
      },
      {
        title: { zh: "统一单位", en: "One unit" },
        body: [{ zh: "把 1846 年以来的化验数据都折成每 100 克所含的铁，再看有没有哪两个数正好差十倍。", en: "Analyses since 1846 are all converted to iron per 100 g, and then checked for any two that are exactly ten times apart." }],
      },
    ],
  },
  avail: { line: { zh: "十种讲法和化验数据的出处，都在报告里逐条列出。", en: "The sources of the ten tellings and of the analyses are listed one by one in the report." } },
  caveat: {
    zh: "没有找到，不等于没有。这里能说的只是：查到的材料里，没有一份指得出小数点点错在哪一页、哪个数上。十种讲法是挑选出来的，先后不等于师承；只见到引述的来源都已注明。菠菜的铁含量随品种、土壤和水分变化，本文不提供营养建议。",
    en: "Not found is not the same as never there. All that can be said is that no source seen here points to the page, or the number, where the point was misplaced. The ten tellings are a selection, and later does not mean copied from; sources seen only as quoted are marked. Iron in spinach varies with variety, soil and water, and nothing here is dietary advice.",
  },
  closing: {
    statement: { zh: "掀开盖子，玻璃上没有原件。", en: "Lift the lid, and there is no original on the glass." },
    links: [],
  },
};
