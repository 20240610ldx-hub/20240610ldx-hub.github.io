/** Any piece of the landscape as characters in one ink: what the magnifying glass shows, and what flies off when one goes through it. */
import { chooser, crisp, measure } from "../ascii/glyphs";
import { signOf } from "./signs";
import type { Stage } from "./stage";

export interface Glyph {
  /** "█" fills its cell; `cut` is a sign taken out of it again */
  c: string;
  cut?: string;
  a: number;
}
const L = (c: ArrayLike<number>, i: number) => 0.3 * c[i] + 0.59 * c[i + 1] + 0.11 * c[i + 2];

export function reader(family: string) {
  const pick = chooser(measure(family, 600, 1, 1.3)), v = new Float32Array(6);
  return (s: ReturnType<Stage["sheet"]>, x: number, y: number): Glyph | null => {
    if (x < 0 || y < 0 || x >= s.C || y >= s.R) return null;
    const col = s.colours(x, y), paper = L(col, 0), ink = L(col, 9 * 3), span = ink - paper || 1, dark = (n: number) => (n === 255 ? 0 : Math.max(0, Math.min(1, (L(col, n * 3) - paper) / span)));
    v.fill(0);
    let mean = 0;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const d = dark(s.blocks[(y * 4 + j) * s.X + x * 4 + i]), k = i >> 1;
      mean += d / 16;
      // four rows of points shared out among three rows of parts
      if (j < 2) v[k] += d * (j ? 0.17 : 0.33);
      if (j > 0 && j < 3) v[2 + k] += d * 0.25;
      if (j > 1) v[4 + k] += d * (j > 2 ? 0.33 : 0.17);
    }
    const m = (y * s.C + x) * 2, sign = s.marks[m] ? signOf(s.marks[m]) : "", tone = s.marks[m] ? dark(s.marks[m + 1] & 127) : 0;
    if (mean > 0.72) return { c: "█", a: mean > 0.84 ? 1 : 0.84, cut: sign && tone < 0.7 ? sign : undefined };
    if (sign.trim()) return { c: sign, a: Math.max(0.35, tone) };
    if (mean < 0.04) return null;
    for (let i = 0; i < 6; i++) v[i] = Math.min(1, v[i] * 1.2);
    const c = pick.shape(crisp(v));
    return c === " " ? null : { c, a: 0.5 + 0.5 * Math.min(1, mean * 1.6) };
  };
}
