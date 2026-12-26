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
  /** a figure: an interactive card (charts.ts), a drawing made for the page (components/study/), or a
      report original kept as an image */
  | { fig: string; kind: "chart" | "method" | "plate"; title: string; note: string; alt: string; zhOnly?: boolean }
  /** a pull quote from the sources */
  | { quote: string; by: string }
  /** a small table: header cells, rows, a caption */
  | { table: TableSpec }
  /** a list */
  | { list: string[]; ordered?: boolean }
  /** a boxed note: a caveat the reader should not miss */
  | { note: string; title?: string }
  /** an editorial marginalia / side-note explaining a concept, legal distinction, or method inline */
  | { side: string; title: string }
  /** a bare-ivory two-column contrast card for sharp comparisons */
  | {
      contrast: {
        left: { tag: string; head: string; body: string };
        right: { tag: string; head: string; body: string };
      };
    }
  /** a print-journal explainer / dossier box: concept breakdown, mechanism card, or field calculation */
  | {
      explainer: {
        tag: string;
        title: string;
        lead?: string;
        items?: { k: string; v: string }[];
        body?: string;
        source?: string;
      };
    }
  /** the place of a figure the page draws itself, between two paragraphs (StudyReport's slots) */
  | { slot: string };

export interface TableSpec {
  head: string[];
  rows: string[][];
  caption: string;
  /** right-aligned columns */
  num?: number[];
  /** columns drawn in the cell on a scale from lo to hi: an estimate with its interval, or a bar;
      `hot: "pos"` where a positive value is the hotter one */
  viz?: Record<number, { k: "est" | "bar"; lo: number; hi: number; hot?: "pos" }>;
  /** rows shown before the rest folds */
  fold?: number;
  /** the last row is the total and stays at the foot */
  total?: boolean;
  /** on a phone each row becomes a labelled block */
  stack?: boolean;
}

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
