/** Twine for the report's figures: hand-laid lines, knots, cut ends and patches of net, as SVG paths. */
export const rand = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export type P = [number, number];
const f = (n: number) => n.toFixed(1);
export const line = (p: P[]) => p.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join("");

/** points along a run of straight pieces, a little off true as a cord lies */
export function lay(p: P[], seed: number, off = 0.9, step = 7): P[] {
  const r = rand(seed), out: P[] = [p[0]];
  let a = 0;
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1], [x1, y1] = p[i], d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(d / step));
    for (let k = 1; k <= n; k++) {
      a = a * 0.6 + (r() - 0.5) * off * 1.6;
      const t = k / n, z = k === n ? 0 : a;
      out.push([x0 + (x1 - x0) * t - ((y1 - y0) / d) * z, y0 + (y1 - y0) * t + ((x1 - x0) / d) * z]);
    }
  }
  return out;
}
/** the short strokes across a cord that show how its strands turn */
export function strands(p: P[], w: number, gap = 4.6): string {
  let s = "", rest = gap / 2;
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1], [x1, y1] = p[i], d = Math.hypot(x1 - x0, y1 - y0) || 1, tx = (x1 - x0) / d, ty = (y1 - y0) / d;
    let at = rest;
    for (; at < d; at += gap) {
      const x = x0 + tx * at, y = y0 + ty * at;
      s += `M${f(x - tx * w * 0.6 - ty * w * 0.42)} ${f(y - ty * w * 0.6 + tx * w * 0.42)}L${f(x + tx * w * 0.6 + ty * w * 0.42)} ${f(y + ty * w * 0.6 - tx * w * 0.42)}`;
    }
    rest = at - d;
  }
  return s;
}
/** a cut end: the cord hangs a little way and its strands come apart. `way` 1 to the right, -1 to the left */
export function frayed([x, y]: P, way: 1 | -1, seed: number, size = 1): { cord: P[]; ends: string } {
  const r = rand(seed), at = (dx: number, dy: number): P => [x + way * dx * size, y + dy * size];
  const cord = [at(0, 0), at(5, 1.6), at(9.5, 5), at(12.4, 9.6)];
  let ends = "";
  for (const [dx, dy] of [[-1.6, 9], [1.4, 10], [5, 7.4]]) {
    const a = cord[3], b = at(12.4 + dx + r(), 9.6 + dy + r() * 2), c = at(12.4 + dx * 0.2, 9.6 + dy * 0.6);
    ends += `M${f(a[0])} ${f(a[1])}Q${f(c[0])} ${f(c[1])} ${f(b[0])} ${f(b[1])}`;
  }
  return { cord, ends };
}
/** a lump that is not quite round: floats, knots */
export function lump(x: number, y: number, rx: number, ry: number, seed: number, rough = 0.12): string {
  const r = rand(seed), n = 11, p: P[] = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, k = 1 + (r() - 0.5) * 2 * rough;
    return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
  });
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s = mid(p[n - 1], p[0]);
  return `M${f(s[0])} ${f(s[1])}${p.map((q, i) => { const m = mid(q, p[(i + 1) % n]); return `Q${f(q[0])} ${f(q[1])} ${f(m[0])} ${f(m[1])}`; }).join("")}Z`;
}
/** a hung piece of net: its twine, and the sagging head and foot ropes */
export function patch(x: number, y: number, w: number, h: number, mesh: number, seed: number) {
  const r = rand(seed), cols = Math.max(2, Math.round(w / mesh)), rows = Math.max(2, Math.round(h / mesh)), sag = 2.2;
  const at: P[][] = Array.from({ length: rows + 2 }, (_, k) =>
    Array.from({ length: cols * 2 + 1 }, (_, i): P => {
      const u = i / (cols * 2), v = k / (rows + 1), edge = k === 0 || k === rows + 1, side = i === 0 || i === cols * 2;
      return [x + u * w + (side ? 0 : (r() - 0.5) * mesh * 0.24), y + v * h + sag * Math.abs(Math.sin(u * Math.PI * 2)) * (1 - v * 0.4) + (edge ? 0 : (r() - 0.5) * mesh * 0.26)];
    }),
  );
  let twine = "";
  for (let k = 0; k <= rows; k++)
    for (let i = k % 2; i <= cols * 2; i += 2) for (const d of [-1, 1]) if (at[k + 1][i + d]) twine += line([at[k][i], at[k + 1][i + d]]);
  return { twine, head: line(at[0]), foot: line(at[rows + 1]), floats: [0, 0.5, 1].map((u): P => [x + u * w, y]), sinkers: [0.04, 0.35, 0.66, 0.97].map((u): P => [x + u * w, y + h + 1]) };
}
