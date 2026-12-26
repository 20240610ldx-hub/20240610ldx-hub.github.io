/**
 * Text vectors for "related" links: TF-IDF over terms, cosine similarity.
 *
 * Terms: Chinese runs are segmented into words via Intl.Segmenter("zh-CN") so shared terms
 * shown in the sidebar are genuine Chinese words rather than cross-boundary bigram fragments;
 * Latin runs become lower-cased words. Stop words and numeral-classifiers are dropped so the
 * vectors weigh what a piece is about, not how it is phrased.
 * Runs at build time only; nothing here ships to the browser.
 */

const ZH_STOP_CHAR = new Set(
  "的了是在和与也就都而及或一这那我你他她它们之其为以于对把被让给从到不没很更最所能会要可将并且但如果因些什么怎样如何时已经自还只个上下中里来去说做得着过吗呢吧啊么每多少".split(""),
);
const ZH_WORD_STOP = new Set(
  `我们 你们 他们 它们 自己 可以 可能 应该 必须 需要 因为 所以 如果 但是 或者 不过 虽然 还是 已经 没有 不是 什么 怎么 怎样 如何
  这个 那个 这些 那些 这里 那里 时候 其实 然后 因此 于是 这样 那样 只有 只是 甚至 而且 并且 同时 比如 譬如 就是 正是 也是 都是
  还有 也有 都有 不会 不能 不要 不得 不用 不许 不少 很多 许多 非常 十分 究竟 当然 原来 后来 最后 以前 以后 之前 之后
  上面 下面 里面 外面 旁边 中间 其中 之间 之一 一直 一样 今日 今天 昨天 明天 如今 现在 目前 有人 人们 大家 别人 地方 事情 东西
  问题 方法 办法 结果 开始 出现 发现 看到 知道 觉得 认为 以为 希望 喜欢 愿意 准备 决定 继续 成为 变成 提供 使用 进行 通过
  根据 按照 关于 对于 作为 由于 为了 除了 包括 以及 而是 却是 倒是 也没有 几乎 另开 无人`
    .split(/\s+/)
    .filter(Boolean),
);
const ZH_NUM_CLASSIFIER =
  /^[一二三四五六七八九十百千万亿两几每各该某本此这那哪]+[个条张件篇项次份回页行段列层步种档类处句字年天日月时分秒人名家校省市县村]*$/;
const ZH_SEG = new Intl.Segmenter("zh-CN", { granularity: "word" });

const EN_STOP = new Set(
  `a an the and or but if then than so of to in on at by for with from into onto over under about as is are was were be been being
  it its this that these those there here which who whom whose what when where why how not no nor do does did done have has had
  i me my we our you your he him his she her they them their one ones also just only very more most much many some any each every
  can could would should will may might must shall all both either neither own same other such up out off again once too s t`
    .split(/\s+/)
    .filter(Boolean),
);

export type Vec = Map<string, number>;

/** Terms of a text, with repeats (term frequency is counted by the caller). */
export function terms(text: string): string[] {
  const out: string[] = [];
  const clean = text.replace(/`[^`]*`|\]\([^)]*\)|[#>*_~|[\]()]/g, " ");
  for (const run of clean.match(/[\u4e00-\u9fff]+|[A-Za-z][A-Za-z0-9+.-]*/g) ?? []) {
    if (/[\u4e00-\u9fff]/.test(run)) {
      for (const { segment: w, isWordLike } of ZH_SEG.segment(run)) {
        if (!isWordLike || w.length < 2) continue;
        if (ZH_WORD_STOP.has(w) || ZH_NUM_CLASSIFIER.test(w)) continue;
        if ([...w].every((c) => ZH_STOP_CHAR.has(c))) continue;
        if (ZH_STOP_CHAR.has(w[0]) && w.length === 2) continue;
        if (ZH_STOP_CHAR.has(w[w.length - 1]) && w.length === 2) continue;
        out.push(w);
      }
    } else {
      const w = run.toLowerCase().replace(/[.-]+$/, "");
      if (w.length < 2 || EN_STOP.has(w)) continue;
      // light stemming: plural s only ("skills" ~ "skill"), never "ss" ("process")
      out.push(w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w);
    }
  }
  return out;
}

/** One unit-length TF-IDF vector per document, in input order. */
export function tfidf(docs: string[]): Vec[] {
  const counts = docs.map((d) => {
    const m = new Map<string, number>();
    for (const t of terms(d)) m.set(t, (m.get(t) ?? 0) + 1);
    return m;
  });
  const df = new Map<string, number>();
  for (const m of counts) for (const t of m.keys()) df.set(t, (df.get(t) ?? 0) + 1);
  const N = docs.length;
  return counts.map((m) => {
    const v: Vec = new Map();
    let norm = 0;
    for (const [t, c] of m) {
      const w = (1 + Math.log(c)) * (Math.log((N + 1) / (df.get(t)! + 1)) + 1);
      v.set(t, w);
      norm += w * w;
    }
    norm = Math.sqrt(norm) || 1;
    for (const [t, w] of v) v.set(t, w / norm);
    return v;
  });
}

export function cosine(a: Vec, b: Vec): number {
  const [small, big] = a.size < b.size ? [a, b] : [b, a];
  let s = 0;
  for (const [t, w] of small) s += w * (big.get(t) ?? 0);
  return s;
}

/** The terms that contribute most to the similarity of two vectors. */
export function sharedTerms(a: Vec, b: Vec, n = 3): string[] {
  const both: [string, number][] = [];
  for (const [t, w] of a) if (b.has(t)) both.push([t, w * b.get(t)!]);
  return both
    .sort((x, y) => y[1] - x[1])
    .slice(0, n)
    .map(([t]) => t);
}

export interface Neighbour {
  index: number;
  sim: number;
}

/** For each document, its k most similar others (similarity above a floor), best first. */
export function neighbours(vecs: Vec[], k = 4, floor = 0.02): Neighbour[][] {
  return vecs.map((v, i) =>
    vecs
      .map((w, j) => ({ index: j, sim: i === j ? -1 : cosine(v, w) }))
      .filter((n) => n.sim > floor)
      .sort((x, y) => y.sim - x.sim)
      .slice(0, k),
  );
}
