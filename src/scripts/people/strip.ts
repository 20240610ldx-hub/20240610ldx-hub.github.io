/**
 * A change as forty dots in two rows: the ones that stay, the ones that go (faint), and, where
 * numbers grow, the ones that join. One dot is 2.5% of the 2025 number. Each kind is one path of
 * zero-length strokes with round ends, in a 200 × 14 box with room for growth by half.
 */
export function strip(change: number): string {
  const n = 40, step = 200 / 30;
  const run = (a: number, b: number) =>
    Array.from({ length: Math.max(0, b - a) }, (_, k) => `M${((Math.floor((a + k) / 2) + 0.5) * step).toFixed(1)} ${(a + k) % 2 ? 10.5 : 3.5}h0`).join("");
  const left = Math.min(60, Math.round(n * (1 + change / 100)));
  const stay = Math.min(n, left);
  return `<path class="stay" d="${run(0, stay)}"/>${stay < n ? `<path class="gone" d="${run(stay, n)}"/>` : ""}${left > n ? `<path class="join" d="${run(n, left)}"/>` : ""}`;
}
