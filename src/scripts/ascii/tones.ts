/** What the page round the landscape takes from it: the glow at the horizon goes on past the picture's edges. The same curve as in scenery() (shanhai.js). */
export interface Tones {
  paper: number[];
  ink: number[];
  night: boolean;
  low: number;
  glow?: number[];
}
export const rgb = (c: number[]) => `rgb(${c.join(" ")})`;
export const glowOf = (t: Tones) =>
  t.low && t.glow
    ? `linear-gradient(180deg, ${Array.from({ length: 25 }, (_, k) => {
        const u = k / 24, a = 0.62 * t.low * Math.exp(-(((u - 0.6) / 0.23) ** 2)) * Math.min(1, u / 0.12, (1 - u) / 0.1);
        return `rgb(${t.glow!.join(" ")} / ${a.toFixed(4)}) ${(((120 + u * 440) / 1212) * 100).toFixed(2)}%`;
      }).join(", ")})`
    : "none";
/** left for the page by whoever leads to it, so that its first paint is already the right paper */
export const PAPER = "ascii-paper";
