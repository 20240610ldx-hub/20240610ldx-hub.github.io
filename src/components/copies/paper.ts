/** Edges for the report's paper: cut with scissors, and toner that has been copied n times. */
export const seeded = (s: number) => () => {
  s = (s * 16807) % 2147483647;
  return (s - 1) / 2147483646;
};
/** a strip cut by hand: a polygon a little off the straight on every side */
export function cutEdge(seed: number, bite = 3): string {
  const r = seeded(seed * 911 + 7);
  for (let i = 0; i < 4; i++) r();
  const top: string[] = [], foot: string[] = [];
  for (let i = 0; i <= 5; i++) {
    top.push(`${i * 20}% ${(r() * bite).toFixed(1)}px`);
    foot.unshift(`${i * 20}% calc(100% - ${(r() * bite).toFixed(1)}px)`);
  }
  return `polygon(${[...top, ...foot].join(",")})`;
}
/** a bar of toner from x0 to x1 (0..100 wide, 0..20 high) that has been copied `age` times: the
 *  edge gets rougher and, after a few, it breaks up */
export function tonerBar(seed: number, age: number): string {
  const r = seeded(seed * 613 + 29);
  for (let i = 0; i < 6; i++) r();
  const rough = 0.5 + age * 0.62, n = 22;
  const y = (base: number, s: number) => (base + s * r() * rough).toFixed(2);
  let d = `M0 ${y(4, 1)}`;
  for (let i = 1; i <= n; i++) d += `L${((i * 100) / n).toFixed(1)} ${y(4, 1)}`;
  for (let i = n; i >= 0; i--) d += `L${((i * 100) / n).toFixed(1)} ${y(16, -1)}`;
  d += "Z";
  // where the drum was starved: small holes, cut out of the bar (evenodd)
  for (let k = 0; k < age * 1.6; k++) {
    const x = 4 + r() * 90, h = 5.5 + r() * 7, w = 1 + r() * (1.2 + age * 0.42), t = 0.8 + r() * 1.6;
    d += `M${x.toFixed(1)} ${h.toFixed(1)}l${w.toFixed(1)} ${(-t).toFixed(1)}l${(w * 0.8).toFixed(1)} ${t.toFixed(1)}l${(-w * 0.9).toFixed(1)} ${t.toFixed(1)}Z`;
  }
  return d;
}
