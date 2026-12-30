/**
 * How much ink each character puts where: every one drawn once in the real font and measured in the
 * six parts of its cell, two across and three down. Shared by the character screen (screen.ts), the
 * character machine and the page that explains them (views/AsciiView.astro).
 */

/** for a cell of one even tone: the old ramp, which has no direction of its own */
export const RAMP = " .:-=+*#%@";
/** for a cell with an edge in it: signs, and those letters that are mostly strokes and corners */
export const SHAPES = " .,:;'`\"^~-_=+*<>/\\|()[]{}lcvxoszjtfrLJTYVXAHNMWZ7#%&@$";

export interface Shape {
  c: string;
  /** the six parts, left to right and top to bottom, 0..1 */
  v: Float32Array;
}
/** `ratio`: the cell's height to its width; `fill`: type size to the cell's width */
export function measure(family: string, weight: number, ratio: number, fill: number, chars = SHAPES): Shape[] {
  const safeChars = chars.length ? chars : " ";
  const M = 24, H = Math.round(M * ratio), probe = document.createElement("canvas");
  [probe.width, probe.height] = [M, H];
  const p = probe.getContext("2d", { willReadFrequently: true })!, px = fill * M;
  p.fillStyle = "#fff";
  const shapes = [...new Set([" ", ...safeChars])].map((c) => {
    p.clearRect(0, 0, M, H);
    p.font = `${weight} ${px}px ${family}`;
    p.fillText(c, (M - p.measureText(c).width) / 2, H * 0.5 + px * 0.36);
    const d = p.getImageData(0, 0, M, H).data, v = new Float32Array(6), k = (M / 2) * (H / 3);
    for (let y = 0; y < H; y++) for (let x = 0; x < M; x++) v[Math.min(2, Math.floor((y * 3) / H)) * 2 + (x * 2 >= M ? 1 : 0)] += d[(y * M + x) * 4 + 3] / 255 / k;
    return { c, v };
  });
  // the fullest character of all counts as full
  const top = new Float32Array(6).map((_, i) => Math.max(...shapes.map((s) => s.v[i]), 1e-3));
  shapes.forEach((s) => s.v.forEach((x, i) => (s.v[i] = x / top[i])));
  return shapes;
}
export const apart = (a: ArrayLike<number>, b: ArrayLike<number>, stop = Infinity) => {
  let e = 0;
  for (let i = 0; i < 6 && e < stop; i++) e += (a[i] - b[i]) ** 2;
  return e;
};
const LEVELS = 6;
/** chooses a character for six tones; an even cell goes by the ramp, any other by its shape */
export function chooser(shapes: Shape[], ramp = RAMP, flatSpan = 1.5) {
  const safeRamp = ramp.length ? ramp : " ";
  const known = new Map<number, string>(), q = new Float32Array(6);
  const tone = (v: ArrayLike<number>) => {
    let m = 0;
    for (let i = 0; i < 6; i++) m += v[i] / 6;
    return safeRamp[Math.round(Math.max(0, Math.min(1, m)) * (safeRamp.length - 1))];
  };
  const shape = (v: ArrayLike<number>) => {
    let key = 0, p = 1, lo = 1, hi = 0;
    for (let i = 0; i < 6; i++) {
      const n = Math.max(0, Math.min(LEVELS - 1, Math.round(v[i] * (LEVELS - 1))));
      key += n * p;
      p *= LEVELS;
      q[i] = n / (LEVELS - 1);
      lo = Math.min(lo, q[i]);
      hi = Math.max(hi, q[i]);
    }
    let c = known.get(key);
    if (c) return c;
    if (hi - lo < flatSpan / (LEVELS - 1)) c = tone(q);
    else {
      let best = Infinity;
      for (const s of shapes) {
        const e = apart(s.v, q, best);
        if (e < best) [best, c] = [e, s.c];
      }
      if (!c) c = tone(q);
    }
    known.set(key, c!);
    return c!;
  };
  return { tone, shape };
}
/** the cell's own contrast raised, so that an edge falls on one side of a part or the other */
export function crisp(v: Float32Array, by = 1.6) {
  let m = 0;
  for (let i = 0; i < 6; i++) m = Math.max(m, v[i]);
  if (m > 0) for (let i = 0; i < 6; i++) v[i] = Math.pow(v[i] / m, by) * m;
  return v;
}
