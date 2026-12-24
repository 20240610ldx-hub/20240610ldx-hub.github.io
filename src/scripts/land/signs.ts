/**
 * The two things the landscape on the home page is made of: signs, one to a cell, and flat blocks,
 * four to a cell. A sign is either a dot in one of five sizes or a crisp character of the site's
 * mono face (JetBrains Mono 600), rendered at 2× supersampling with clean cell margins and gentle
 * alpha-contrast sharpening so every #, %, =, ~, V, A, &, *, o, +, /, \ stays airy and unclipped.
 */
const DOTS = [0, 0.08, 0.135, 0.205, 0.285, 0.365];
const CHARS = ".,:;'\"^~-_=+*<>/\\|()[]{}#%voxVA&O0n";
export const COLS = 16;
export const ROWS = Math.ceil((DOTS.length + CHARS.length) / COLS);
/** a character's number in the atlas; the dots are 1 … 5, nothing is 0 */
export const at = (c: string) => DOTS.length + CHARS.indexOf(c);

export function atlas(q: number, family: string, weight: number): HTMLCanvasElement {
  // Supersample 2× when cell size is small (e.g. 1× DPR desktop) so strokes stay crisp
  const ss = q <= 14 ? 2 : 1;
  const sq = q * ss;
  const hi = document.createElement("canvas"), hx = hi.getContext("2d", { willReadFrequently: true })!;
  [hi.width, hi.height] = [sq * COLS, sq * ROWS];
  hx.fillStyle = "#fff";
  const spot = (n: number) => [((n % COLS) + 0.5) * sq, (Math.floor(n / COLS) + 0.5) * sq] as const;

  DOTS.forEach((r, n) => {
    if (!r) return;
    hx.beginPath();
    hx.arc(...spot(n), r * sq, 0, 7);
    hx.fill();
  });

  hx.font = `${weight} ${sq * 1.16}px ${family}`;
  [hx.textAlign, hx.textBaseline] = ["center", "alphabetic"];
  for (const ch of CHARS) {
    const n = at(ch), [u, v] = spot(n), m = hx.measureText(ch);
    const mid = /[.,_]/.test(ch)
      ? sq * 0.35
      : /['"^]/.test(ch)
        ? -sq * 0.30 + m.actualBoundingBoxAscent
        : (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    hx.save();
    hx.beginPath();
    hx.rect((n % COLS) * sq, Math.floor(n / COLS) * sq, sq, sq);
    hx.clip();
    hx.fillText(ch, u, v + mid);
    hx.restore();
  }

  const out = document.createElement("canvas"), ox = out.getContext("2d", { willReadFrequently: true })!;
  [out.width, out.height] = [q * COLS, q * ROWS];
  ox.imageSmoothingEnabled = true;
  ox.imageSmoothingQuality = "high";
  ox.drawImage(hi, 0, 0, out.width, out.height);

  // Gentle contrast curve on glyph alpha: crisp edges without bloating or clipping fine shapes like ~
  const img = ox.getImageData(0, 0, out.width, out.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255;
    const t = Math.max(0, Math.min(1, (a - 0.22) / 0.46));
    const v = Math.round(t * t * (3 - 2 * t) * 255);
    d[i] = d[i + 1] = d[i + 2] = d[i + 3] = v;
  }
  ox.putImageData(img, 0, 0);
  return out;
}
