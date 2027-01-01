/** Small helpers for the supply study's figures, used both at build time and in the page. */

export const linear = (d0: number, d1: number, r0: number, r1: number) => (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0);

export const path = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

export const area = (top: [number, number][], base: number) => `${path(top)}L${top[top.length - 1][0].toFixed(1)} ${base.toFixed(1)}L${top[0][0].toFixed(1)} ${base.toFixed(1)}Z`;

/** between two lines */
export const band = (top: [number, number][], bottom: [number, number][]) => `${path(top)}L${[...bottom].reverse().map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;

export const ticks = (lo: number, hi: number, step: number) => {
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return out;
};

export const pct = (x: number, signed = false) => {
  const v = Math.round(x * 100);
  return `${signed && v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}%`;
};

/** tonnes, from kilograms, in the units of the language */
export const tonnes = (kg: number, zh: boolean) => {
  const t = kg / 1000;
  if (zh) return t >= 1e8 ? `${(t / 1e8).toFixed(1)} 亿吨` : t >= 1e4 ? `${(t / 1e4).toFixed(t >= 1e6 ? 0 : 1)} 万吨` : `${Math.round(t)} 吨`;
  return t >= 1e6 ? `${(t / 1e6).toFixed(t >= 1e7 ? 0 : 1)} Mt` : t >= 1000 ? `${(t / 1000).toFixed(t >= 1e5 ? 0 : 1)} kt` : `${Math.round(t)} t`;
};

export const dollars = (v: number, zh: boolean) =>
  zh ? (v >= 1e8 ? `${(v / 1e8).toFixed(1)} 亿美元` : `${(v / 1e4).toFixed(0)} 万美元`) : v >= 1e9 ? `$${(v / 1e9).toFixed(1)}bn` : `$${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}m`;
