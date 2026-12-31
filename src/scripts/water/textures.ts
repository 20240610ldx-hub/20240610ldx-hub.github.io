/** Pictures painted on the spot (nothing is downloaded): a circuit board with its traces, pads and printed marks,
    and a processor's floorplan. Each comes as pixels whose alpha carries a second quantity. */
import { rng } from "./geo";

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: true })!] as const;
}
function join(color: CanvasRenderingContext2D, extra: CanvasRenderingContext2D, w: number, h: number) {
  const a = color.getImageData(0, 0, w, h), b = extra.getImageData(0, 0, w, h);
  for (let i = 3; i < a.data.length; i += 4) a.data[i] = b.data[i - 3];
  return a;
}

/** rgb: the board's colour; a: how metallic (bare copper and gold). 40 cm to a side. */
export function boardTexture(size = 2048): ImageData {
  const [, g] = canvas(size, size), [, m] = canvas(size, size);
  const R = rng(42), k = size / 2048;
  g.fillStyle = "#0e271d";
  g.fillRect(0, 0, size, size);
  m.fillStyle = "#000";
  m.fillRect(0, 0, size, size);
  // copper pours under the mask
  for (let i = 0; i < 90; i++) {
    g.fillStyle = R() < 0.5 ? "#123223" : "#0b2118";
    const x = R() * size, y = R() * size;
    g.fillRect(x, y, (60 + R() * 260) * k, (40 + R() * 220) * k);
  }
  // buses of traces with their forty-five degree turns
  g.lineCap = "round";
  g.lineJoin = "round";
  for (let i = 0; i < 260; i++) {
    let x = R() * size, y = R() * size;
    const n = 1 + Math.floor(R() * (R() < 0.3 ? 14 : 5));
    const gap = (7 + R() * 6) * k;
    const pts: [number, number][] = [[x, y]];
    let dir = Math.floor(R() * 4) * 2;
    for (let s = 0; s < 2 + Math.floor(R() * 3); s++) {
      const len = (60 + R() * 280) * k;
      const a = (dir * Math.PI) / 4;
      x += Math.cos(a) * len;
      y += Math.sin(a) * len;
      pts.push([x, y]);
      dir = (dir + (R() < 0.5 ? 1 : 7)) % 8;
    }
    g.strokeStyle = R() < 0.85 ? "#1b4630" : "#24583b";
    g.lineWidth = (2.6 + R() * 2) * k;
    for (let j = 0; j < n; j++) {
      g.beginPath();
      pts.forEach(([px, py], q) => (q ? g.lineTo(px + j * gap * 0.7, py + j * gap * 0.7) : g.moveTo(px + j * gap * 0.7, py + j * gap * 0.7)));
      g.stroke();
    }
    // a via where the bus dives under
    for (const [px, py] of [pts[0], pts[pts.length - 1]])
      for (let j = 0; j < n; j++) via(px + j * gap * 0.7, py + j * gap * 0.7, 5 * k);
  }
  function via(x: number, y: number, r: number) {
    for (const [c, col, mcol] of [[r, "#8a7438", "#ddd"], [r * 0.45, "#08130d", "#000"]] as const) {
      g.fillStyle = col;
      g.beginPath();
      g.arc(x, y, c, 0, 7);
      g.fill();
      m.fillStyle = mcol;
      m.beginPath();
      m.arc(x, y, c, 0, 7);
      m.fill();
    }
  }
  function pad(x: number, y: number, w: number, h: number) {
    g.fillStyle = "#c7a455";
    g.fillRect(x, y, w, h);
    m.fillStyle = "#fff";
    m.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 2600; i++) via(R() * size, R() * size, (2.5 + R() * 2.5) * k);
  // footprints: rows of pads, an outline and a name printed beside it
  const names = ["U", "C", "R", "L", "Q", "D", "J", "FB", "TP", "Y"];
  g.textBaseline = "middle";
  for (let i = 0; i < 520; i++) {
    const x = R() * size, y = R() * size, big = R() < 0.08;
    const w = (big ? 90 + R() * 90 : 14 + R() * 34) * k, h = (big ? 70 + R() * 90 : 10 + R() * 18) * k;
    g.strokeStyle = "rgba(214,224,214,0.55)";
    g.lineWidth = 1.6 * k;
    g.strokeRect(x - 5 * k, y - 5 * k, w + 10 * k, h + 10 * k);
    if (big) {
      for (let p = 4 * k; p < w - 4 * k; p += 9 * k) {
        pad(x + p, y - 1 * k, 4.5 * k, 9 * k);
        pad(x + p, y + h - 8 * k, 4.5 * k, 9 * k);
      }
      g.beginPath();
      g.arc(x + 8 * k, y + h - 16 * k, 4 * k, 0, 7);
      g.stroke();
    } else {
      pad(x, y, w * 0.28, h);
      pad(x + w * 0.72, y, w * 0.28, h);
    }
    if (R() < 0.7) {
      g.fillStyle = "rgba(220,228,220,0.62)";
      g.font = `${Math.round((11 + R() * 5) * k)}px ui-monospace, Consolas, monospace`;
      g.fillText(names[Math.floor(R() * names.length)] + Math.floor(R() * 900 + 1), x, y - 15 * k);
    }
  }
  // fiducials and a few larger labels
  for (const [x, y] of [[70, 70], [1980, 70], [70, 1980], [1980, 1980]]) {
    g.fillStyle = "#07140e";
    g.beginPath();
    g.arc(x * k, y * k, 26 * k, 0, 7);
    g.fill();
    via(x * k, y * k, 11 * k);
  }
  g.fillStyle = "rgba(230,236,230,0.8)";
  g.font = `600 ${Math.round(30 * k)}px ui-monospace, Consolas, monospace`;
  ["ACCEL TRAY  8x", "12V BUS", "GND", "COOLANT IN →", "← COOLANT OUT", "REV C"].forEach((t, i) => g.fillText(t, (140 + ((i * 611) % 1500)) * k, (200 + ((i * 433) % 1600)) * k));
  return join(g, m, size, size);
}

/** r: which block (turns its colour), g: metal, b: fine structure, a: how hot it runs when working */
export function dieTexture(size = 1024): ImageData {
  const [, g] = canvas(size, size), [, a] = canvas(size, size);
  const R = rng(5), k = size / 1024;
  const block = (x: number, y: number, w: number, h: number, seed: number, metal: number, fine: number, heat: number) => {
    g.fillStyle = `rgb(${seed},${metal},${fine})`;
    g.fillRect(x * k, y * k, w * k, h * k);
    a.fillStyle = `rgb(${heat},${heat},${heat})`;
    a.fillRect(x * k, y * k, w * k, h * k);
  };
  block(0, 0, 1024, 1024, 20, 40, 60, 30);
  // the pads round the edge
  for (let i = 0; i < 64; i++) {
    for (const [x, y] of [[8 + i * 16, 6], [8 + i * 16, 1006], [6, 8 + i * 16], [1006, 8 + i * 16]]) block(x, y, 10, 10, 200, 255, 220, 40);
  }
  // the memory interfaces left and right
  for (const x of [34, 918])
    for (let j = 0; j < 12; j++) block(x, 46 + j * 79, 72, 70, 90 + (j % 3) * 20, 180, 90 + Math.floor(R() * 80), 80);
  // two rows of four clusters, each of cores with their own little caches
  for (const top of [46, 562])
    for (let c = 0; c < 4; c++) {
      const x0 = 128 + c * 193;
      block(x0, top, 182, 414, 140 + c * 12, 120, 40, 60);
      for (let r = 0; r < 6; r++)
        for (let s = 0; s < 2; s++) {
          const x = x0 + 8 + s * 87, y = top + 8 + r * 67, hot = 150 + Math.floor(R() * 105);
          block(x, y, 80, 60, 40 + Math.floor(R() * 200), 200, 70, hot);
          for (let t = 0; t < 10; t++) block(x + 4, y + 4 + t * 5.4, 46, 3, 60 + Math.floor(R() * 160), 230, 150 + Math.floor(R() * 105), hot);
          block(x + 54, y + 4, 22, 52, 220, 160, 200, Math.floor(hot * 0.6));
          for (let t = 0; t < 8; t++) block(x + 56 + (t % 4) * 5, y + 8 + Math.floor(t / 4) * 24, 3, 20, 120, 255, 240, Math.floor(hot * 0.6));
        }
    }
  // the shared cache through the middle
  block(128, 472, 768, 80, 70, 150, 80, 70);
  for (let i = 0; i < 48; i++) block(134 + i * 15.8, 478, 12, 68, 100 + (i % 5) * 22, 210, 120 + Math.floor(R() * 110), 90);
  return join(g, a, size, size);
}
