/**
 * The three accounts of the 2015 speech, drawn inside the analysis's own table (a table cell holds
 * HTML, components/AnBlocks.astro): one small square for every 100,000 yuan, at one scale through
 * all three rows. The words in the cells stay the published ones. Styles: views/JourneyView.astro.
 */
type Part = { n: number; tone?: "clay" | "sky" | "ghost"; label?: string };
const S = 5, GAP = 1.4, P = S + GAP;

/** n squares in rows of `cols`, filled from the top left; parts follow one another */
function block(parts: Part[], cols: number, cap: string) {
  const total = parts.reduce((a, p) => a + p.n, 0), rows = Math.ceil(total / cols);
  let at = 0, d = "";
  for (const p of parts) {
    let left = p.n, runs = "";
    while (left > 0) {
      const x = at % cols, k = Math.min(cols - x, left);
      runs += `M${(x * P).toFixed(1)} ${(Math.floor(at / cols) * P + S / 2).toFixed(1)}h${(k * P - GAP).toFixed(1)}`;
      at += k;
      left -= k;
    }
    d += `<path class="lg-${p.tone ?? "ink"}" d="${runs}"/>`;
  }
  const w = (Math.min(cols, total) * P - GAP).toFixed(1), h = (rows * P - GAP).toFixed(1);
  return `<span class="lg-b"><svg viewBox="0 0 ${w} ${h}" style="--w:${w}px" aria-hidden="true" stroke-width="${S}" stroke-dasharray="${S} ${GAP}">${d}</svg><small>${cap}</small></span>`;
}
/** people as small rings, one for each */
function rings(n: number, cols: number, cap: string) {
  let d = "";
  for (let i = 0; i < n; i++) d += `M${(i % cols) * 6.4 + 0.5} ${Math.floor(i / cols) * 6.4 + 2.5}a2 2 0 1 0 4 0a2 2 0 1 0 -4 0`;
  const w = cols * 6.4 - 1, h = Math.ceil(n / cols) * 6.4 - 1;
  return `<span class="lg-b"><svg viewBox="0 0 ${w} ${h}" style="--w:${w}px" aria-hidden="true"><path class="lg-ring" d="${d.replace(/(\d\.\d)\d+/g, "$1")}"/></svg><small>${cap}</small></span>`;
}
const wrap = (text: string, ...b: string[]) => `<span class="lg-t">${text}</span><span class="lg">${b.join("")}</span>`;

/** the amounts column, row by row, given the published words */
export const LEDGER = {
  zh: (t: string[]) => [
    wrap(t[0], block([{ n: 12, tone: "clay" }, { n: 18 }], 15, "橙红为送出的")),
    wrap(t[1], block([{ n: 298 }], 20, "拨款"), block([{ n: 293 }], 20, "中标"), block([{ n: 293 }, { n: 507, tone: "clay" }], 20, "结算，橙红为超出中标价的")),
    wrap(t[2], rings(216, 27, "216 人"), block([{ n: 65, tone: "clay" }], 20, "一年")),
  ],
  en: (t: string[]) => [
    wrap(t[0], block([{ n: 12, tone: "clay" }, { n: 18 }], 15, "clay: handed out")),
    wrap(t[1], block([{ n: 298 }], 20, "funded"), block([{ n: 293 }], 20, "contracted"), block([{ n: 293 }, { n: 507, tone: "clay" }], 20, "final cost; clay: above the contract")),
    wrap(t[2], rings(216, 27, "216 people"), block([{ n: 65, tone: "clay" }], 20, "in one year")),
  ],
};
