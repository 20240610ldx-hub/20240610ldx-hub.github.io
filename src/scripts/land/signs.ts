/**
 * The two things the landscape on the home page is made of: signs, one to a cell, and flat points,
 * sixteen to a cell. A sign is either a dot in one of five sizes or a character of the site's own mono
 * face; both are drawn once at the exact size of a cell, so that none is ever scaled.
 */
const DOTS = [0, 0.075, 0.13, 0.2, 0.28, 0.36];
const CHARS = ".,:;'\"^~-_=+*<>/\\|()[]{}#%&!voxVAn";
export const COLS = 16;
export const ROWS = Math.ceil((DOTS.length + CHARS.length) / COLS);
/** a character's number in the atlas; the dots are 1 … 5, nothing is 0 */
export const at = (c: string) => DOTS.length + CHARS.indexOf(c);
/** the character a number stands for; a dot is written as the dot nearest to it in size */
export const signOf = (n: number) => (n < DOTS.length ? " ..:oo"[n] : CHARS[n - DOTS.length]);

export function atlas(q: number, family: string, weight: number): HTMLCanvasElement {
  const c = document.createElement("canvas"), x = c.getContext("2d")!;
  [c.width, c.height] = [q * COLS, q * ROWS];
  x.font = `${weight} ${q * 1.3}px ${family}`;
  [x.textAlign, x.textBaseline, x.fillStyle] = ["center", "alphabetic", "#fff"];
  const spot = (n: number) => [((n % COLS) + 0.5) * q, (Math.floor(n / COLS) + 0.5) * q] as const;
  DOTS.forEach((r, n) => {
    if (!r) return;
    x.beginPath();
    x.arc(...spot(n), r * q, 0, 7);
    x.fill();
  });
  for (const ch of CHARS) {
    const n = at(ch), [u, v] = spot(n), m = x.measureText(ch);
    // the ink of every sign sits in the middle of its square, but for those that belong to a line
    const mid = /[.,_]/.test(ch) ? q * 0.36 : /['^]/.test(ch) ? -q * 0.36 + m.actualBoundingBoxAscent : (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    x.save();
    x.beginPath();
    x.rect(u - q / 2, v - q / 2, q, q);
    x.clip();
    x.fillText(ch, u, v + mid);
    x.restore();
  }
  return c;
}
