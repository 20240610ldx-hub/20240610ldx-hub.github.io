/**
 * The spinach study's chain: ten accounts of one story, each set down as a sheet. A sheet states
 * the claim as that source makes it, in this study's own words and always in the same order, so
 * that any two can be laid over each other. "|" parts a line where one source changed a word of
 * another; which words are old and which are new on a sheet is worked out from that (`trace`), and
 * a word is copied as many times as it is generations old. The only verbatim words are
 * in HEDGES.
 */
import type { Lang } from "../../i18n/ui";
import type { L } from "../research";

/** the lines of a sheet, in order; the last is its footnote */
export const SLOTS = ["fame", "origin", "slip", "size", "found", "more", "note"] as const;
export type Slot = (typeof SLOTS)[number];

/** what ties a sheet to one before it */
export type Tie =
  /** the same author, five years on */
  | "same"
  /** it names the one it follows */
  | "cites"
  /** the wording follows; no source is given */
  | "none"
  /** only an excerpt could be read, and it gives none */
  | "unseen";
/** how far this study could read it */
export type Grade = "full" | "part" | "told";

export interface Sheet {
  year: number;
  who: L;
  where: L;
  tie: Tie;
  grade: Grade;
  say: Record<Slot, L>;
}

const T = (zh: string, en: string): L => ({ zh, en });
const none = T("", "");
const FAME = T("菠菜补铁的名声，", "Spinach is famed for its iron.");

export const SHEETS: Sheet[] = [
  {
    year: 1972,
    who: T("本德", "Arnold Bender"),
    where: T("伦敦，就职演讲", "inaugural lecture, London"),
    tie: "none",
    grade: "told",
    say: {
      fame: FAME,
      origin: T("始于|1870 年|E. von Wolff |的分析；", "It began in |1870 |with |E. von Wolff."),
      slip: T("很可能是|小数点|点错了一位，", "A decimal point |may well have |slipped,"),
      size: T("铁|多算了|十倍。", "making the iron |ten times too high."),
      found: T("1937 年|Schupan 教授|用显色法|重测|才发现。", "In 1937 |Prof. Schupan |measured it again |with a colour test."),
      more: none,
      note: T("注：|追查者 den Hartog 教授；|Wolff 1870；|von Noorden、Salomon 1920；|Schupan 1937。", "Note: |traced by Prof. den Hartog; |Wolff 1870; |von Noorden, Salomon 1920; |Schupan 1937."),
    },
  },
  {
    year: 1977,
    who: T("本德", "Arnold Bender"),
    where: T("《旁观者》周刊，读者来信", "a letter to The Spectator"),
    tie: "same",
    grade: "full",
    say: {
      fame: FAME,
      origin: T("始于|1870 年|E. von Wolff |的分析；", "It began in |1870 |with |E. von Wolff."),
      slip: T("似乎是|小数点|点错了一位，", "A decimal point |seems to have |slipped,"),
      size: T("铁|多算了|十倍。", "making the iron |ten times too high."),
      found: T("1937 年|Schupan 教授|重测|才发现。", "In 1937 |Prof. Schupan |measured it again."),
      more: none,
      note: T("注：|Wolff 1870；|von Noorden、Salomon 1920；|Schupan 1937。", "Note: |Wolff 1870; |von Noorden, Salomon 1920; |Schupan 1937."),
    },
  },
  {
    year: 1981,
    who: T("哈姆林", "Terence Hamblin"),
    where: T("《英国医学杂志》", "British Medical Journal"),
    tie: "none",
    grade: "part",
    say: {
      fame: FAME,
      origin: T("始于|1890 年代|的发现；", "It began in |the 1890s."),
      slip: T("已经查明，|小数点|点错了一位，", "A decimal point |had |slipped,"),
      size: T("铁|多算了|十倍。", "making the iron |ten times too high."),
      found: T("1930 年代|德国化学家|重测|才发现。", "In the 1930s |German chemists |measured it again."),
      more: T("大力水手|让美国人|多吃了|三分之一。", "Popeye |made America eat |a third more."),
      note: none,
    },
  },
  {
    year: 1989,
    who: T("斯克拉巴内克与麦考密克", "Skrabanek & McCormick"),
    where: T("《医学中的愚行与谬误》", "Follies and Fallacies in Medicine"),
    tie: "cites",
    grade: "full",
    say: {
      fame: FAME,
      origin: T("始于|1930 年代|最初的研究者；", "It began in |the 1930s |with |the first investigators."),
      slip: T("是他们把|小数点|点错了一位，", "A decimal point |slipped |in their hands,"),
      size: T("铁|多算了|十倍。", "making the iron |ten times too high."),
      found: T("是哈姆林|追查|出来的。", "Hamblin |tracked it down."),
      more: T("大力水手|的神话由此而来。", "Popeye |and his myth came of it."),
      note: T("注：|Hamblin 1981。", "Note: |Hamblin 1981."),
    },
  },
  {
    year: 1995,
    who: T("拉松", "K. Sune Larsson"),
    where: T("《内科学杂志》", "Journal of Internal Medicine"),
    tie: "cites",
    grade: "told",
    say: {
      fame: FAME,
      origin: T("始于|1930 年代|的一篇原始文献；", "It began in |the 1930s |in |an original paper."),
      slip: T("原因是|小数点|点错了一位，", "A decimal point |slipped |in it,"),
      size: T("铁|多算了|十倍。", "making the iron |ten times too high."),
      found: none,
      more: none,
      note: T("注：|Hamblin 1981。", "Note: |Hamblin 1981."),
    },
  },
  {
    year: 2006,
    who: T("BBC 网站 h2g2", "BBC h2g2"),
    where: T("《菠菜的真相》", "“Spinach – The Truth”"),
    tie: "none",
    grade: "told",
    say: {
      fame: FAME,
      origin: T("始于|1870 年|E. von Wolf |的数字；", "It began in |1870 |with |E. von Wolf."),
      slip: T("一查才知，|小数点|点错了一位，", "A decimal point |slipped, |a recheck showed,"),
      size: T("铁|多算了|十倍。", "making the iron |ten times too high."),
      found: T("1930 年代|有人|重查|才发现。", "In the 1930s |someone |rechecked it."),
      more: T("大力水手|让美国人|多吃了|三分之一。", "Popeye |made America eat |a third more."),
      note: none,
    },
  },
  {
    year: 2012,
    who: T("阿贝斯曼", "Samuel Arbesman"),
    where: T("《事实的半衰期》", "The Half-Life of Facts"),
    tie: "unseen",
    grade: "part",
    say: {
      fame: FAME,
      origin: T("始于|1870 年|Erich von Wolf |的分析；", "It began in |1870 |with |Erich von Wolf."),
      slip: T("他从笔记本誊数据，|小数点|点错了一位，", "A decimal point |slipped |as he copied from his notebook,"),
      size: T("3.5 毫克|成了|35 毫克。", "and |3.5 mg |became |35 mg."),
      found: T("1937 年|有人|重算|才发现。", "In 1937 |someone |rechecked it."),
      more: T("大力水手|让美国人|多吃了|三分之一。", "Popeye |made America eat |a third more."),
      note: none,
    },
  },
  {
    year: 2013,
    who: T("《青年参考》", "Qingnian Cankao, Beijing"),
    where: T("《大力水手与菠菜的美丽误会》", "a newspaper page on Popeye"),
    tie: "cites",
    grade: "full",
    say: {
      fame: FAME,
      origin: T("始于|1870 年|埃里希·冯·沃尔夫|的研究；", "It began in |1870 |with |Erich von Wolf."),
      slip: T("他往笔记上誊数据，|小数点|点错了一位，", "A decimal point |slipped |as he copied into his notes,"),
      size: T("3.5 毫克|成了|35 毫克，|提高 9 倍。", "and |3.5 mg |became |35 mg, |nine times more."),
      found: T("1937 年|有人|复核|才发现。", "In 1937 |someone |rechecked it."),
      more: T("大力水手|让美国人|多吃了|三分之一。", "Popeye |made America eat |a third more."),
      note: T("注：|英国《每日邮报》；|贝斯曼《真理的衰变》。", "Note: |the Daily Mail; |Arbesman’s book."),
    },
  },
  {
    year: 2023,
    who: T("“把科学带回家”", "Science Home, on ITHome"),
    where: T("公众号文章，多家网站转载", "an article reposted by many sites"),
    tie: "none",
    grade: "full",
    say: {
      fame: FAME,
      origin: T("始于|1870 年|沃尔夫|的论文；", "It began in |1870 |with |a chemist named Wolf."),
      slip: T("他记笔记时，|小数点|点错了一位，", "A decimal point |slipped |as he took notes,"),
      size: T("3.5 毫克|成了|35 毫克，|多了十倍。", "and |3.5 mg |became |35 mg, |ten times more."),
      found: T("1937 年|有人|重查|才发现。", "In 1937 |someone |rechecked it."),
      more: T("大力水手|让菠菜|多卖了|三分之一。", "Popeye |sold |a third more."),
      note: T("注：|《菠菜富含铁的神话是如何成为都市学术传说的》，|《英国医学杂志》1981。", "Note: |“How the Myth that Spinach is Rich in Iron Became an Urban Academic Legend”, |BMJ 1981."),
    },
  },
  {
    year: 2026,
    who: T("潼南网", "Tongnan news site"),
    where: T("“微科普”栏目", "a science column"),
    tie: "none",
    grade: "full",
    say: {
      fame: FAME,
      origin: T("始于|1870 年|沃尔夫|的测定；", "It began in |1870 |with |a chemist named Wolf."),
      slip: T("他一时手滑，|小数点|点错了一位，", "A decimal point |slipped |from his hand,"),
      size: T("3.5 毫克|成了|35 毫克，|放大十倍。", "and |3.5 mg |became |35 mg, |a tenfold error."),
      found: T("1937 年|科研人员|复算|才发现。", "In 1937 |researchers |rechecked it."),
      more: T("大力水手|让菠菜|多卖了|三分之一。", "Popeye |sold |a third more."),
      note: none,
    },
  },
];

/** a word on a sheet, and the first sheet of the unbroken run that has it there */
export interface Word {
  t: string;
  born: number;
}
const bare = (t: string) => t.trim().replace(/[，。；：,.;:]+$/u, "");
/** every sheet's words with their ages: what stands from the sheet before keeps its age */
export function trace(lang: Lang): Record<Slot, Word[]>[] {
  const out: Record<Slot, Word[]>[] = [];
  SHEETS.forEach((s, g) => {
    const row = {} as Record<Slot, Word[]>;
    for (const slot of SLOTS) {
      const now = s.say[slot][lang] ? s.say[slot][lang].split("|") : [];
      const was = g ? out[g - 1][slot] : [];
      // the longest run of words both have, in order
      const n = was.length, m = now.length;
      const len = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
      for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) len[i][j] = bare(was[i].t) === bare(now[j]) ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
      const words = now.map((t) => ({ t, born: g }));
      for (let i = 0, j = 0; i < n && j < m; )
        if (bare(was[i].t) === bare(now[j])) words[j++].born = was[i++].born;
        else if (len[i + 1][j] >= len[i][j + 1]) i++;
        else j++;
      row[slot] = words;
    }
    out.push(row);
  });
  return out;
}
/** what two sheets do not share, line by line: words only on the first, words only on the second */
export function compare(a: number, b: number, lang: Lang): { slot: Slot; words: { t: string; at: "both" | "a" | "b" }[] }[] {
  return SLOTS.map((slot) => {
    const [p, q] = [a, b].map((g) => (SHEETS[g].say[slot][lang] ? SHEETS[g].say[slot][lang].split("|") : []));
    const n = p.length, m = q.length;
    const len = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) len[i][j] = bare(p[i]) === bare(q[j]) ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
    const words: { t: string; at: "both" | "a" | "b" }[] = [];
    let i = 0, j = 0;
    while (i < n || j < m)
      if (i < n && j < m && bare(p[i]) === bare(q[j])) (words.push({ t: q[j], at: "both" }), i++, j++);
      else if (j >= m || (i < n && len[i + 1][j] >= len[i][j + 1])) words.push({ t: p[i++], at: "a" });
      else words.push({ t: q[j++], at: "b" });
    return { slot, words };
  });
}

/** the lines beside the glass: one for each sheet, then two for what the ten add up to */
export const LINES: { text: L; len: number }[] = [
  {
    len: 0.95,
    text: T("1972 年，伦敦。营养学教授本德说，菠菜补铁的名声，“很可能”出自一个点错的小数点。他还说出了替他追查的人。", "London, 1972. Arnold Bender, a professor of nutrition, says the fame of spinach “may well” come from a misplaced decimal point. He names the man who traced it for him."),
  },
  {
    len: 0.8,
    text: T("五年后，他把这件事写进一封读者来信。“很可能”成了“似乎”，追查的人没有再提。", "Five years later he puts it in a letter to a weekly. “May well” is now “appears”, and the man who traced it is gone."),
  },
  {
    len: 0.95,
    text: T("1981 年，它登上《英国医学杂志》。猜测成了定论，人名全没了，年代也换了，大力水手走了进来。文末十三条文献，没有一条讲菠菜。", "In 1981 it reaches the British Medical Journal. The guess is now a finding, the names have gone, the date has moved, and Popeye has walked in. Of the thirteen references, none is about spinach."),
  },
  {
    len: 0.8,
    text: T("1989 年，一本讲医学谬误的书引了它，把纠错的年代写成了犯错的年代。", "In 1989 a book about medical fallacies cites it, and turns the decade of the correction into the decade of the mistake."),
  },
  {
    len: 0.8,
    text: T("1995 年，同样的错误又抄了一遍。那篇论文的题目，正是引用不当怎样散布假数据。", "In 1995 the same slip is copied again, in a paper on how inadequate citation spreads false data."),
  },
  {
    len: 0.75,
    text: T("2006 年，名字和年份回来了，只是 Wolff 少了一个 f。", "In 2006 the name and the date are back, but Wolff has lost an f."),
  },
  {
    len: 0.85,
    text: T("2012 年，他有了名字 Erich，有了一本笔记本，还有了一对准确的数字：3.5 和 35。", "By 2012 he has a first name, Erich, a notebook, and an exact pair of numbers: 3.5 and 35."),
  },
  {
    len: 0.75,
    text: T("2013 年，故事进了中文报纸，出处是一份英国报纸。", "In 2013 it enters a Chinese newspaper, whose source is a British one."),
  },
  {
    len: 0.85,
    text: T("2023 年，一篇网文给它配上了文献。它引的那个题目，正是反驳这个故事的论文。", "In 2023 an online article gives it a reference at last. The title it cites is that of the paper refuting the story."),
  },
  {
    len: 0.8,
    text: T("2026 年，第十份。没有“可能”，没有出处，只剩一个手滑的化学家。", "2026, the tenth copy. No “may”, no source, only a chemist whose hand slipped."),
  },
  {
    len: 0.95,
    text: T("把第一份和第十份叠起来：年份和小数点都对得上。丢掉的是“很可能”和四条来历，添上的是一对数字、大力水手和一次手滑。", "Lay the first over the tenth. The dates and the decimal point agree. What has gone is “may well” and four sources; what has come is a pair of numbers, Popeye and a slip of the hand."),
  },
  {
    len: 1.15,
    text: T("掀开盖子，玻璃上没有原件。查到的材料里，没有一份说得出，那个小数点点错在哪一页、哪个数上。", "Lift the lid, and there is no original on the glass. Nothing this study could find says on which page, or in which number, the point was ever misplaced."),
  },
];

/** the particulars of the story, and the copies that have each (counting from 0) */
export interface Detail {
  label: L;
  on: number[];
  kind: "source" | "fact" | "colour";
}
export const DETAILS: Detail[] = [
  { kind: "source", label: T("“很可能”“似乎”", "“may well”, “appears”"), on: [0, 1] },
  { kind: "source", label: T("替他追查的人", "who traced it"), on: [0] },
  { kind: "source", label: T("1920 年的手册", "the handbook of 1920"), on: [0, 1] },
  { kind: "source", label: T("Schupan 教授", "Professor Schupan"), on: [0, 1] },
  { kind: "source", label: T("提到前面某一份", "names an earlier copy"), on: [3, 4, 7] },
  { kind: "fact", label: T("1870 年，Wolff", "1870, Wolff"), on: [0, 1, 5, 6, 7, 8, 9] },
  { kind: "fact", label: T("1937 年查出", "found in 1937"), on: [0, 1, 6, 7, 8, 9] },
  { kind: "fact", label: T("差十倍", "a factor of ten"), on: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] },
  { kind: "colour", label: T("大力水手", "Popeye"), on: [2, 3, 5, 6, 7, 8, 9] },
  { kind: "colour", label: T("多吃了三分之一", "a third more eaten"), on: [2, 5, 6, 7, 8, 9] },
  { kind: "colour", label: T("3.5 写成 35", "3.5 turned into 35"), on: [6, 7, 8, 9] },
  { kind: "colour", label: T("笔记本", "the notebook"), on: [6, 7, 8] },
];

/** how sure each telling is, in its own words, softest first; `loud` (0..1) is this study's reading */
export interface Hedge {
  year: number;
  who: L;
  words: string;
  lang: "en" | "de" | "zh";
  gloss: L;
  loud: number;
  /** only seen as quoted by someone else */
  told?: boolean;
}
export const HEDGES: Hedge[] = [
  { year: 1960, who: T("德国一则短评", "a German note"), words: "wahrscheinlich", lang: "de", gloss: T("大概是抄录时的差错", "probably an error in copying"), loud: 0, told: true },
  { year: 1972, who: T("本德", "Bender"), words: "may well have grown from", lang: "en", gloss: T("很可能出自", ""), loud: 0.08, told: true },
  { year: 1977, who: T("本德", "Bender"), words: "appears to have been based on", lang: "en", gloss: T("似乎出自", ""), loud: 0.3 },
  { year: 1981, who: T("哈姆林", "Hamblin"), words: "had shown", lang: "en", gloss: T("已经证明", ""), loud: 1 },
  { year: 1982, who: T("本德父子的教科书", "Bender & Bender"), words: "can be traced back to a mistake", lang: "en", gloss: T("可以追溯到一处错误", ""), loud: 0.9, told: true },
  { year: 1995, who: T("拉松", "Larsson"), words: "was due to", lang: "en", gloss: T("原因在于", ""), loud: 0.95, told: true },
  { year: 2013, who: T("《青年参考》", "Qingnian Cankao"), words: "点错了位置", lang: "zh", gloss: T("", "put it in the wrong place"), loud: 1 },
  { year: 2026, who: T("潼南网", "Tongnan news site"), words: "小数点手滑", lang: "zh", gloss: T("", "his hand slipped"), loud: 1 },
];

/** iron in spinach as each source has it, mg per 100 g; worked out in the report's appendix */
export interface Assay {
  who: L;
  year?: number;
  fresh?: number;
  dry?: number;
  /** the figure is this study's own conversion */
  own?: boolean;
  /** the story's pair, not a measurement */
  story?: boolean;
}
export const ASSAYS: Assay[] = [
  { who: T("扎尔米勒", "Saalmüller"), year: 1846, dry: 239 },
  { who: T("理查森", "Richardson"), year: 1848, dry: 537 },
  { who: T("布森戈", "Boussingault"), year: 1872, fresh: 4.5, dry: 39.1 },
  { who: T("邦格", "Bunge"), year: 1892, fresh: 4.36, dry: 32.7 },
  { who: T("谢尔曼", "Sherman"), year: 1907, fresh: 3.8, dry: 37 },
  { who: T("亨泽尔", "Haensel"), year: 1909, fresh: 25.4, dry: 311 },
  { who: T("美国农业部", "USDA"), year: 2026, fresh: 2.71, dry: 31.5 },
  { who: T("故事里", "In the story"), fresh: 3.5, dry: 35, story: true },
];
