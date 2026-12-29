/** Who sits where on the switchboard of the opening (scripts/switchboard, components/switchboard): one jack, one lamp and one blank
 *  name slip to a person. All counts are read from the study's checked data. Lengths are millimetres. */
import D from "../studies/switchboard-operators-data.json";

export const PX = 12.7, PY = 21, GAP = 16;
const O = D.board.by_outcome;
/** the four panels after the change, in the order of the table */
export const PANELS = (["retained", "transferred", "resigned", "laid_off"] as const).map((id) => ({ id, ...O[id] }));
export const TOTAL = D.board.total;
/** columns of each panel: on a wide screen side by side, on a phone one above another */
export const WIDE = { rows: 11, cols: [24, 12, 3, 11] };
export const TALL = { cols: 28 };
/** opal, amber, amber with a bar */
export type Kind = 0 | 1 | 2;

/** the same shuffle every time */
function shuffled(n: number, seed: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  let s = seed;
  for (let i = n - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
/** where people sat after the change: panel by panel, regulars first */
export const AFTER = PANELS.flatMap((p, k) => [...Array<Kind>(p.regular).fill(0), ...Array<Kind>(p.temporary).fill(1), ...Array<Kind>(p.occasional).fill(2)].map((kind) => ({ panel: k, kind })));
/** before it they sat mixed together; order is the order in which the lamps come on as the calls are put through */
const mix = shuffled(TOTAL, 714), kinds: Kind[] = [...Array<Kind>(D.board.regular).fill(0), ...Array<Kind>(D.board.temporary).fill(1), ...Array<Kind>(D.board.occasional).fill(2)];
export const BEFORE = Array.from({ length: TOTAL }, () => 0 as Kind);
mix.forEach((seat, i) => (BEFORE[seat] = kinds[i]));
/** one lamp to a thousand operators: the order in which they come on, and go out */
export const ORDER = shuffled(TOTAL, 1970);

const S = D.series.operators as [number, number, string, string, string][];
const at = (y: number, seg: string) => S.find((r) => r[0] === y && r[2] === seg)![1];
/** what the dial can ask for: a digit is a decade. `seg` is the count it comes from (see the report); two counts never share a line */
export const YEARS = [
  { digit: 1, year: 1910, n: at(1910, "A"), by: "census" },
  { digit: 2, year: 1920, n: at(1920, "A"), by: "census" },
  { digit: 3, year: 1930, n: at(1930, "A"), by: "census" },
  { digit: 4, year: 1940, n: at(1940, "A"), by: "census" },
  { digit: 5, year: 1950, n: at(1950, "A"), by: "census" },
  { digit: 6, year: 1960, n: at(1960, "B"), by: "census" },
  { digit: 7, year: 1970, n: at(1970, "B"), by: "census" },
  { digit: 8, year: 1983, n: at(1983, "C"), by: "household" },
  { digit: 9, year: 1990, n: at(1990, "check"), by: "census" },
  { digit: 0, year: 2025, n: at(2025, "D"), by: "employer" },
] as const;
export const INCUMBENTS = D.incumbents["26+"], COHORT = D.cohorts["16-18"];
