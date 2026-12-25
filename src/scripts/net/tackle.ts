/** What holds a net up and down: floats cut from soft wood, and sinkers of fired clay with a groove
 *  round the middle for the cord. Drawn by hand on a small sheet; the scene sets them on the ropes. */
const hand = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const lump = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, r: () => number, square: number) => {
  const p = new Path2D(), n = 26;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2, k = 1 / (Math.abs(Math.cos(t)) ** square + Math.abs(Math.sin(t)) ** square) ** (1 / square), j = i === n ? 1 : 0.97 + r() * 0.06;
    const q = [x + Math.cos(t) * rx * k * j, y + Math.sin(t) * ry * k * j] as const;
    i ? p.lineTo(...q) : p.moveTo(...q);
  }
  p.closePath();
  return p;
};
export function floatAt(c: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const r = hand(seed * 977), rx = w * (0.32 + r() * 0.08), ry = h * (0.2 + r() * 0.05), x = w / 2, y = h * 0.44;
  const p = lump(c, x, y, rx, ry, r, 3.4);
  c.fillStyle = "#c9a066";
  c.fill(p);
  c.save();
  c.clip(p);
  c.fillStyle = "#a87b45";
  c.fillRect(0, y + ry * 0.28, w, ry);
  c.strokeStyle = "#7d5a30";
  c.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const v = y - ry + ry * 2 * r();
    c.globalAlpha = 0.6;
    c.beginPath();
    c.moveTo(x - rx * r(), v);
    c.quadraticCurveTo(x, v + (r() - 0.5) * 9, x + rx * (0.3 + 0.7 * r()), v + (r() - 0.5) * 6);
    c.stroke();
  }
  c.restore();
  c.strokeStyle = "#2a2014";
  c.lineWidth = 5;
  c.stroke(p);
  // the cord that ties it on
  c.lineWidth = 6;
  for (const k of [-0.45, 0.45]) {
    c.beginPath();
    c.moveTo(x + rx * k, y - ry * 1.05);
    c.lineTo(x + rx * (k + 0.05), y + ry * 1.12);
    c.stroke();
  }
}
export function sinkerAt(c: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  const r = hand(seed * 611), rx = w * (0.2 + r() * 0.05), ry = h * (0.25 + r() * 0.05), x = w / 2, y = h * 0.5;
  const p = lump(c, x, y, rx, ry, r, 2.3);
  c.fillStyle = "#b5633f";
  c.fill(p);
  c.save();
  c.clip(p);
  c.fillStyle = "#8d4429";
  c.fillRect(0, y + ry * 0.25, w, ry);
  c.fillStyle = "#e0a37d";
  for (let i = 0; i < 7; i++) c.fillRect(x - rx + r() * rx * 1.6, y - ry + r() * ry, 3 + r() * 7, 2);
  c.strokeStyle = "#5e2a17";
  c.lineWidth = 9;
  c.beginPath();
  c.moveTo(x - 2, y - ry * 1.1);
  c.quadraticCurveTo(x + 9, y, x - 1, y + ry * 1.1);
  c.stroke();
  c.restore();
  c.strokeStyle = "#2a1810";
  c.lineWidth = 5;
  c.stroke(p);
}
/** a bamboo pole, its joints, and the sheen down one side */
export function poleAt(c: CanvasRenderingContext2D, w: number, h: number) {
  const r = hand(4241);
  c.fillStyle = "#a89058";
  c.fillRect(w * 0.14, 0, w * 0.72, h);
  c.fillStyle = "#d3c088";
  c.fillRect(w * 0.24, 0, w * 0.2, h);
  c.fillStyle = "#6f5b33";
  c.fillRect(w * 0.64, 0, w * 0.22, h);
  c.fillStyle = "#2a2212";
  c.fillRect(w * 0.1, 0, w * 0.08, h);
  c.fillRect(w * 0.84, 0, w * 0.08, h);
  for (let y = 40; y < h; y += 88 + r() * 34) {
    c.fillStyle = "#d9c892";
    c.fillRect(w * 0.08, y - 5, w * 0.84, 5);
    c.fillStyle = "#2a2212";
    c.fillRect(w * 0.04, y, w * 0.92, 5);
  }
}
