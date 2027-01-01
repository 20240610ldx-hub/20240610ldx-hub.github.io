/**
 * The monthly series the timing figure and the report share: what Gulf producers' ports loaded (IMF PortWatch,
 * inside and outside the strait, not Oman) beside what the sample's customs records show arriving, each as a share
 * of its own 2025 monthly mean.
 */
import D from "./supply-chain-data.json";

/** the goods the figure offers, and the kind of ship that carries each */
export const KINDS = { all: "export", crude: "export_tanker", lng: "export_tanker", methanol: "export_tanker", urea: "export_dry_bulk", sulphur: "export_dry_bulk", aluminium: "export_dry_bulk" } as const;
export type Kind = keyof typeof KINDS;

const M = D.ports.monthly as Record<string, Record<string, number>>;
const A = D.arrivals as { months: string[]; byCommodity: Record<string, { all: number[]; gulf: number[] }> };
/** loadings start three months before the arrivals, so that arrivals can be set against earlier loadings */
export const BEFORE = 3;
export const LOAD_MONTHS = Object.keys(M).filter((m) => m >= "2024-10" && m <= "2026-11").sort();
export const ARRIVAL_MONTHS = A.months.map((m) => `${m.slice(0, 4)}-${m.slice(4)}`);
// rare gases are kept by value and sulphuric acid has no Gulf supplier: both are left out of the total
const ALL = Object.keys(A.byCommodity).filter((k) => k !== "raregas" && k !== "acid");

const mean = (x: number[]) => x.reduce((s, v) => s + v, 0) / x.length;
const index = (v: number[], base: number[]) => v.map((x) => x / mean(base));

export function loadings(kind: Kind) {
  const col = KINDS[kind];
  const v = LOAD_MONTHS.map((m) => (M[m][`in.${col}`] ?? 0) + (M[m][`out.${col}`] ?? 0));
  return index(v, v.slice(BEFORE, BEFORE + 12));
}

export function arrivals(kind: Kind, from: "gulf" | "all" = "gulf") {
  const keys = kind === "all" ? ALL : [kind];
  const v = A.months.map((_, i) => keys.reduce((s, k) => s + A.byCommodity[k][from][i], 0));
  return index(v, v.slice(0, 12));
}

/** how well arrivals match loadings `lag` months before: correlation over all months, and the mean gap since March 2026 */
export function fit(load: number[], arr: number[], lag: number) {
  const x = arr.map((_, i) => load[i + BEFORE - lag]), mx = mean(x), my = mean(arr);
  const cov = x.reduce((s, v, i) => s + (v - mx) * (arr[i] - my), 0);
  const r = cov / Math.sqrt(x.reduce((s, v) => s + (v - mx) ** 2, 0) * arr.reduce((s, v) => s + (v - my) ** 2, 0));
  const war = ARRIVAL_MONTHS.indexOf("2026-03");
  return { r, gap: mean(arr.slice(war).map((v, i) => Math.abs(v - x[war + i]))) };
}
