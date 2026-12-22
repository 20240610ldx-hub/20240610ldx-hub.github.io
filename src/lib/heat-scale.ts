/**
 * The urban-agriculture study's one colour scale: degrees against farmland, from cool water through
 * field green and warm stone to brick. The opening's tiles (scripts/heat.glsl.ts) and the report's
 * plates (components/heat/) all use it, so a colour means the same temperature everywhere.
 */
const STOPS: [number, [number, number, number]][] = [
  [-5, [41, 92, 115]],
  [-2.2, [107, 160, 163]],
  [0, [191, 212, 181]],
  [1.9, [242, 227, 189]],
  [3.9, [240, 179, 120]],
  [5.7, [217, 107, 71]],
  [8, [153, 43, 33]],
];
export function heatColor(k: number): string {
  let i = 0;
  while (i < STOPS.length - 2 && k > STOPS[i + 1][0]) i++;
  const [a, p] = STOPS[i], [b, q] = STOPS[i + 1];
  const t = Math.max(0, Math.min(1, (k - a) / (b - a)));
  return `rgb(${p.map((v, j) => Math.round(v + (q[j] - v) * t)).join(" ")})`;
}
export const HEAT_STOPS = STOPS.map(([k]) => ({ k, c: heatColor(k) }));
/** a number with a real minus sign */
export const signed = (v: number, d = 2) => `${v < 0 ? "−" : v > 0 ? "+" : ""}${Math.abs(v).toFixed(d)}`;

/** degrees on this scale to a kelvin of difference against the reference, wherever a difference is coloured: the ends of the scale are then at −1.8 K and +1.1 K */
export const WARM = 4.4;
