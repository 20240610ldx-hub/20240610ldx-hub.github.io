/**
 * 墨点聚散成印 — a field of ink dots drifting on rice paper gathers, turns cinnabar and sets into a
 * seal (the site's DL mark), holds, then bursts back into scattered ink. The pointer parts the dots
 * like a breath across water.
 */
import { loop, still } from "./gl";

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  r: number;
  ph: number;
}

const CYCLE = { scatter: 3.2, gather: 2.4, hold: 3.0, burst: 1.2 };
const PERIOD = CYCLE.scatter + CYCLE.gather + CYCLE.hold + CYCLE.burst;

function sealPoints(size: number, step: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  const pad = size * 0.06, b = size * 0.085;
  g.fillRect(pad, pad, size - 2 * pad, b);
  g.fillRect(pad, size - pad - b, size - 2 * pad, b);
  g.fillRect(pad, pad, b, size - 2 * pad);
  g.fillRect(size - pad - b, pad, b, size - 2 * pad);
  g.font = `700 ${size * 0.5}px "Hanken Grotesk", "Helvetica Neue", Arial, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("DL", size / 2, size * 0.53);
  const data = g.getImageData(0, 0, size, size).data;
  const pts: [number, number][] = [];
  for (let y = 0; y < size; y += step)
    for (let x = 0; x < size; x += step) if (data[(y * size + x) * 4 + 3] > 128) pts.push([x / size - 0.5, y / size - 0.5]);
  return pts;
}

export function mount(canvas: HTMLCanvasElement, host: HTMLElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const pts = sealPoints(220, 3);
  const ps: P[] = pts.map(([tx, ty]) => ({ x: Math.random(), y: Math.random(), vx: 0, vy: 0, tx, ty, r: 0.7 + Math.random() * 1.5, ph: Math.random() * 6.28 }));
  const pointer = { x: -1e4, y: -1e4 };
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
  });
  canvas.addEventListener("pointerleave", () => ((pointer.x = -1e4), (pointer.y = -1e4)));
  let clock = 0;

  const frame = (dt: number) => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    const W = Math.round(cw * dpr), H = Math.round(ch * dpr);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const S = Math.min(cw, ch) * 0.42; // seal size, css px
    const cx = cw / 2, cy = ch * 0.4;
    const t = clock % PERIOD;
    const phase = t < CYCLE.scatter ? "scatter" : t < CYCLE.scatter + CYCLE.gather ? "gather" : t < PERIOD - CYCLE.burst ? "hold" : "burst";
    const gatherT = phase === "gather" ? (t - CYCLE.scatter) / CYCLE.gather : phase === "hold" ? 1 : 0;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#f3eee2";
    ctx.fillRect(0, 0, cw, ch);
    let red = 0;
    for (const p of ps) {
      let x = p.x * cw, y = p.y * ch;
      if (phase === "scatter" || phase === "burst") {
        // drift on a slow swirling field
        const fx = Math.sin(p.y * 6 + clock * 0.3 + p.ph) * 14, fy = Math.cos(p.x * 6 - clock * 0.25 + p.ph) * 14;
        p.vx += (fx - p.vx) * Math.min(1, dt * 1.5);
        p.vy += (fy - p.vy) * Math.min(1, dt * 1.5);
        if (phase === "burst" && t - (PERIOD - CYCLE.burst) < dt * 1.5) {
          const ang = Math.atan2(y - cy, x - cx) + (Math.random() - 0.5);
          const sp = 260 + Math.random() * 420;
          p.vx += Math.cos(ang) * sp;
          p.vy += Math.sin(ang) * sp;
        }
        p.vx *= Math.exp(-dt * (phase === "burst" ? 1.2 : 0.4));
        p.vy *= Math.exp(-dt * (phase === "burst" ? 1.2 : 0.4));
      } else {
        // spring to the seal, firmer as the gather goes on
        const k = 6 + 40 * gatherT;
        const tx = cx + p.tx * S, ty = cy + p.ty * S;
        p.vx += ((tx - x) * k - p.vx * (2 + 8 * gatherT)) * dt;
        p.vy += ((ty - y) * k - p.vy * (2 + 8 * gatherT)) * dt;
      }
      // the pointer parts the dots
      const dx = x - pointer.x, dy = y - pointer.y, d2 = dx * dx + dy * dy;
      if (d2 < 9000) {
        const f = (1 - d2 / 9000) * 900 * dt;
        const d = Math.sqrt(d2) || 1;
        p.vx += (dx / d) * f * 60;
        p.vy += (dy / d) * f * 60;
      }
      x += p.vx * dt;
      y += p.vy * dt;
      if (phase === "scatter") {
        x = (x + cw) % cw;
        y = (y + ch) % ch;
      }
      p.x = x / cw;
      p.y = y / ch;
      red = Math.min(1, gatherT * 1.4 - 0.2);
    }
    const ink = [20, 20, 19], cin = [200, 69, 45];
    const col = ink.map((c, i) => Math.round(c + (cin[i] - c) * Math.max(0, red)));
    ctx.fillStyle = `rgb(${col.join(",")})`;
    for (const p of ps) {
      ctx.beginPath();
      ctx.arc(p.x * cw, p.y * ch, p.r * (1 + 0.35 * gatherT), 0, Math.PI * 2);
      ctx.fill();
    }
  };
  if (still()) {
    // the seal, set
    const cw = canvas.clientWidth, ch = canvas.clientHeight, S = Math.min(cw, ch) * 0.42;
    for (const p of ps) {
      p.x = (cw / 2 + p.tx * S) / cw;
      p.y = (ch * 0.4 + p.ty * S) / ch;
    }
    clock = CYCLE.scatter + CYCLE.gather + 1;
    return frame(0);
  }
  loop(host, (t, dt) => {
    clock += dt;
    frame(dt);
  });
}
