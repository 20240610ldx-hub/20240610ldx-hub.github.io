/** What the two halves of the English report share: the data and the small formatters. */
import D from "../studies/lost-works-data.json";

export { D };
export const tag = (k: "rec" | "est" | "sce" | "jud") => `<span class="lw-k lw-${k}">${{ rec: "Record", est: "Estimate", sce: "Scenario", jud: "Judgement" }[k]}</span>`;
export const H = D.han, T = H.total, R = H.rates;
export const K = Object.fromEntries(D.kestemont.map((r) => [r.key, r])) as Record<string, (typeof D.kestemont)[number]>;
export const pct = (x: number, d = 0) => `${(x * 100).toFixed(d)}%`;
export const n = (x: number) => x.toLocaleString("en-US");
export const by = H.by;
