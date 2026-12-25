/**
 * Deterministic hand-drawn architectural pen helpers for the Staying In plates.
 * Keeps every build byte-identical while giving ink rules and hatches organic print delicacy.
 */
export type P = [number, number];

export const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
export const n1 = (v: number) => {
  const s = (Math.round(v * 10) / 10).toString();
  return s === "-0" ? "0" : s;
};

/** Hand-drawn ink line with subtle organic micro-tremor (never sterile laser-straight). */
export function pen(x0: number, y0: number, x1: number, y1: number, rnd: () => number, amp = 0.65, seg = 36): string {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const steps = Math.max(1, Math.round(len / seg));
  const nx = -dy / len;
  const ny = dx / len;
  let d = `M${n1(x0)} ${n1(y0)}`;
  let px = x0;
  let py = y0;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const end = i === steps;
    const off = end ? 0 : (rnd() - 0.5) * amp;
    const x = x0 + dx * t + nx * off;
    const y = y0 + dy * t + ny * off;
    const ctrl = (rnd() - 0.5) * amp * 1.4;
    const cx = (px + x) / 2 + nx * ctrl;
    const cy = (py + y) / 2 + ny * ctrl;
    d += `Q${n1(cx)} ${n1(cy)} ${n1(x)} ${n1(y)}`;
    px = x;
    py = y;
  }
  return d;
}

/** Fine diagonal architectural hatch strokes clipped to a rectangle. */
export function hatchRect(x: number, y: number, w: number, h: number, step: number, rnd: () => number, tilt = 1): string {
  let d = "";
  for (let s = -h; s < w + h; s += step) {
    const x1 = x + Math.max(0, s);
    const y1 = y + Math.max(0, -s);
    const x2 = x + Math.min(w, s + h);
    const y2 = y + Math.min(h, w - s);
    if (x2 <= x1 || y2 <= y1) continue;
    const a: P = tilt > 0 ? [x1, y1] : [x + w - (x1 - x), y1];
    const b: P = tilt > 0 ? [x2, y2] : [x + w - (x2 - x), y2];
    const j = (rnd() - 0.5) * 0.45;
    d += `M${n1(a[0] + j)} ${n1(a[1])}L${n1(b[0] - j)} ${n1(b[1])}`;
  }
  return d;
}

/** Smooth horizontal S-curve ribbon between two vertical stations (for alluvial strands). */
export function strandPath(x0: number, y0: number, x1: number, y1: number, tension = 0.48): string {
  const dx = (x1 - x0) * tension;
  return `M${n1(x0)} ${n1(y0)}C${n1(x0 + dx)} ${n1(y0)} ${n1(x1 - dx)} ${n1(y1)} ${n1(x1)} ${n1(y1)}`;
}
