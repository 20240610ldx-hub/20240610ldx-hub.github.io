/** Small SVG plots, drawn the same at build time and in the page. */

export interface Frame {
  w: number;
  h: number;
  l: number;
  r: number;
  t: number;
  b: number;
  x: [number, number];
  y: [number, number];
}
export const sx = (f: Frame, v: number) => f.l + ((v - f.x[0]) / (f.x[1] - f.x[0])) * (f.w - f.l - f.r);
export const sy = (f: Frame, v: number) => f.h - f.b - ((v - f.y[0]) / (f.y[1] - f.y[0])) * (f.h - f.t - f.b);
export const path = (f: Frame, pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${sx(f, x).toFixed(1)} ${sy(f, y).toFixed(1)}`).join("");

export function axes(f: Frame, xt: [number, string][], yt: [number, string][]) {
  let s = "";
  for (const [v, label] of yt) {
    const y = sy(f, v).toFixed(1);
    s += `<path class="grid-l" d="M${f.l} ${y}H${f.w - f.r}"/><text class="dim" x="${f.l - 8}" y="${y}" dy="4" text-anchor="end">${label}</text>`;
  }
  for (const [v, label] of xt) {
    const x = sx(f, v).toFixed(1);
    s += `<text class="dim" x="${x}" y="${f.h - f.b + 18}" text-anchor="middle">${label}</text>`;
  }
  return s + `<path class="axis" d="M${f.l} ${f.h - f.b}H${f.w - f.r}"/>`;
}

export const svg = (f: { w: number; h: number }, cls: string, label: string, body: string) =>
  `<svg class="${cls}" viewBox="0 0 ${f.w} ${f.h}" role="img" aria-label="${label.replace(/"/g, "&quot;")}">${body}</svg>`;
