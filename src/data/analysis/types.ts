/**
 * A study's analysis page, after the reference's "Analysis" (a long report under its study: a
 * title, a dek, a byline, a contents list kept beside the text, numbered sections, figures with
 * numbered captions, pull quotes, footnotes and an appendix).
 *
 * Text is HTML (<b>, <i>, <sup>, <a>) with TeX in $…$ (inline) or $$…$$ (display); the view sets
 * the TeX as MathML at build time (temml), so equations need no script and no web font.
 */
export type Block =
  /** a paragraph */
  | string
  /** a section: h2 with an anchor for the contents list; `n` is its big gray number */
  | { h: string; id: string; n?: string }
  /** a sub-heading */
  | { h3: string }
  /** a display equation, numbered */
  | { eq: string; n?: string }
  /** a derivation, folded: the summary line, then steps (each HTML, may hold $$…$$) */
  | { derive: string; steps: string[] }
  /** a figure from the study's own: a finding chart (PNG, with a dark twin) or a report original */
  | { fig: string; kind: "chart" | "method"; title: string; note: string; alt: string; zhOnly?: boolean }
  /** a pull quote from the sources */
  | { quote: string; by: string }
  /** a small table: header cells, rows, a caption */
  | { table: { head: string[]; rows: string[][]; caption: string; num?: number[] } }
  /** a list */
  | { list: string[]; ordered?: boolean }
  /** a boxed note: a caveat the reader should not miss */
  | { note: string; title?: string };

export interface Analysis {
  title: string;
  dek: string;
  /** the date line, e.g. "2026 年 12 月" */
  date: string;
  /** read time, minutes */
  minutes: number;
  blocks: Block[];
  /** footnotes, referred to in the text as <sup data-fn="n"></sup> */
  notes: string[];
}
