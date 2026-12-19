/**
 * Text vectors for "related" links: TF-IDF over terms, cosine similarity.
 *
 * Terms: Chinese runs become character bigrams (no segmenter needed, and bigrams catch most
 * two-character words); Latin runs become lower-cased words. Function characters and English
 * stop words are dropped so the vectors weigh what a piece is about, not how it is phrased.
 * Runs at build time only; nothing here ships to the browser.
 */

const ZH_STOP = new Set(
  "的了是在和与也就都而及或一这那我你他她它们之其为以于对把被让给从到不没很更最所能会要可将并且但如果因些什么怎样如何时已经自还只个上下中里来去说做得着过吗呢吧啊么每多少".split(""),
);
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
      for (let i = 0; i + 1 < run.length; i++) {
        const bi = run.slice(i, i + 2);
        if (!ZH_STOP.has(bi[0]) && !ZH_STOP.has(bi[1])) out.push(bi);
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
