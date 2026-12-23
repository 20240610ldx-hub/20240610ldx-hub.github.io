/**
 * How a cell finds its character, shown on a very small picture: a moon going over a ridge, once as
 * it is, once by brightness alone and once by shape. The cell under the pointer is taken apart
 * below: its six tones, and the characters whose own ink comes closest.
 */
import { apart, chooser, crisp, measure } from "./glyphs";

const COLS = 24, ROWS = 8;

export function initLesson(root: HTMLElement, family: string) {
  const panels = Array.from(root.querySelectorAll<HTMLCanvasElement>("canvas[data-panel]"));
  const out = root.querySelector<HTMLElement>("[data-cell]")!;
  const zh = root.lang.startsWith("zh") || document.documentElement.lang.startsWith("zh");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let shapes = measure(family, 500, 2, 1.66), pick = chooser(shapes);
  let at: [number, number] = [10, 5], held = false, t = 17, w = 0, cw = 0, dpr = 1;

  // ---- the picture, in cells: x to the right, y down (a cell is twice as high as it is wide); a line drawing
  const moon = () => {
    const a = (t / 40) % 1;
    return [-3 + a * (COLS + 6), 2.6 + Math.pow((a - 0.5) * 2, 2) * 1.5] as const;
  };
  const ridge = (x: number) => 7.6 - 4.6 * Math.exp(-(((x - 7) / 3.6) ** 2)) - 3 * Math.exp(-(((x - 16.6) / 3) ** 2)) + 0.12 * Math.sin(x * 1.3);
  const light = (x: number, y: number) => {
    const [mx, my] = moon(), r = ridge(x), run = (ridge(x + 0.1) - r) * 20;
    if ((Math.abs(y - r) * 2) / Math.hypot(1, run) < 0.17) return 1;
    if (y > r) return 0;
    return Math.abs(Math.hypot(x - mx, (y - my) * 2) - 3) < 0.17 ? 1 : 0;
  };
  const cell = (c: number, r: number) => {
    const v = new Float32Array(6), n = 5;
    for (let i = 0; i < 6; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) v[i] += light(c + ((i % 2) + (j + 0.5) / n) / 2, r + ((i >> 1) + (k + 0.5) / n) / 3) / (n * n);
    for (let i = 0; i < 6; i++) v[i] = Math.min(1, v[i] * 1.5);
    return v;
  };

  const look = getComputedStyle(root);
  const draw = () => {
    if (!w) return;
    const ink = look.getPropertyValue("--fg-1").trim() || "#141413", mark = "#d97757", ch = cw * 2;
    panels.forEach((canvas) => {
      const g = canvas.getContext("2d")!, kind = canvas.dataset.panel;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, ch * ROWS);
      g.fillStyle = g.strokeStyle = ink;
      if (kind === "picture") {
        const [mx, my] = moon();
        g.lineWidth = 0.34 * cw;
        g.beginPath();
        g.arc(mx * cw, my * ch, 3 * cw, 0, Math.PI * 2);
        g.stroke();
        // the hill hides what is behind it
        g.beginPath();
        for (let x = -1; x <= COLS + 1; x += 0.1) g.lineTo(x * cw, ridge(x) * ch);
        g.lineTo((COLS + 1) * cw, (ROWS + 1) * ch);
        g.lineTo(-cw, (ROWS + 1) * ch);
        g.globalCompositeOperation = "destination-out";
        g.fill();
        g.globalCompositeOperation = "source-over";
        g.stroke();
      }
      g.globalAlpha = 0.13;
      g.lineWidth = 1;
      g.beginPath();
      for (let c = 1; c < COLS; c++) {
        g.moveTo(Math.round(c * cw) + 0.5, 0);
        g.lineTo(Math.round(c * cw) + 0.5, ch * ROWS);
      }
      for (let r = 1; r < ROWS; r++) {
        g.moveTo(0, Math.round(r * ch) + 0.5);
        g.lineTo(w, Math.round(r * ch) + 0.5);
      }
      g.stroke();
      if (kind !== "picture") {
        g.font = `500 ${cw * 1.66}px ${family}`;
        g.textAlign = "center";
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
          const v = cell(c, r), mean = v.reduce((a, b) => a + b) / 6;
          const s = kind === "tone" ? pick.tone(v) : pick.shape(crisp(v));
          g.globalAlpha = 0.42 + 0.58 * Math.min(1, mean * 3);
          g.fillText(s, (c + 0.5) * cw, (r + 0.5) * ch + cw * 1.66 * 0.36);
        }
      }
      g.globalAlpha = 1;
      g.strokeStyle = mark;
      g.lineWidth = 2;
      g.strokeRect(at[0] * cw, at[1] * ch, cw, ch);
    });
    read();
  };

  // ---- the chosen cell, taken apart
  const six = (v: ArrayLike<number>) => `<span class="six" aria-hidden="true">${Array.from(v, (x) => `<i style="--v:${x.toFixed(2)}"></i>`).join("")}</span>`;
  const safe = (c: string) => (c === " " ? (zh ? "空" : "blank") : c.replace(/&/g, "&amp;").replace(/</g, "&lt;"));
  let last = "";
  const read = () => {
    const v = crisp(cell(...at)), flat = Math.max(...v) - Math.min(...v) < 0.3;
    const near = shapes.map((s) => ({ s, e: Math.sqrt(apart(s.v, v)) })).sort((a, b) => a.e - b.e).slice(0, 4);
    const chosen = pick.shape(v);
    const html = `<div class="own"><p>${zh ? "这一格的六处明暗" : "The six tones of this cell"}</p>${six(v)}</div><ol role="list">${(flat ? [{ s: shapes.find((s) => s.c === chosen) ?? { c: chosen, v }, e: 0 }] : near)
      .map(({ s, e }, i) => `<li class="${i ? "" : "won"}"><b>${safe(s.c)}</b>${six(s.v)}<small>${flat ? (zh ? "六处差不多，按深浅取" : "even, so chosen by tone") : `${zh ? "相差" : "apart"} ${e.toFixed(2)}`}</small></li>`)
      .join("")}</ol>`;
    if (html !== last) out.innerHTML = last = html;
  };

  const fit = () => {
    const box = panels[0].parentElement!.clientWidth;
    if (!box) return;
    dpr = Math.min(3, devicePixelRatio || 1);
    cw = Math.floor((box / COLS) * dpr) / dpr;
    w = cw * COLS;
    panels.forEach((c) => {
      [c.width, c.height] = [Math.round(w * dpr), Math.round(cw * 2 * ROWS * dpr)];
      c.style.width = `${w}px`;
      c.style.height = `${cw * 2 * ROWS}px`;
    });
    draw();
  };
  panels.forEach((c) => {
    c.addEventListener("pointermove", (e) => {
      const b = c.getBoundingClientRect();
      at = [Math.max(0, Math.min(COLS - 1, Math.floor((e.clientX - b.left) / cw))), Math.max(0, Math.min(ROWS - 1, Math.floor((e.clientY - b.top) / cw / 2)))];
      held = true;
      draw();
    });
    c.addEventListener("pointerleave", () => (held = false));
  });
  let was = 0, raf = 0, shown = false, moved = -1e9, turnNo = 0;
  const tick = (now: number) => {
    raf = shown && !still.matches ? requestAnimationFrame(tick) : 0;
    if (now - was < 60) return;
    if (!held) {
      t += Math.min(0.1, (now - was) / 1000);
      // with nobody pointing, the mark goes from one well-matched edge to another
      if (now - moved > 2600) {
        moved = now;
        const edges: { c: [number, number]; e: number }[] = [];
        for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
          const v = crisp(cell(c, r));
          if (Math.max(...v) - Math.min(...v) > 0.5) edges.push({ c: [c, r], e: Math.min(...shapes.map((s) => apart(s.v, v))) });
        }
        const best = edges.filter((x) => Math.abs(x.c[0] - at[0]) > 2).sort((a, b) => a.e - b.e);
        if (best.length) at = best[turnNo++ % Math.min(3, best.length)].c;
      }
      draw();
    }
    was = now;
  };
  new IntersectionObserver(([e]) => {
    shown = e.isIntersecting;
    if (shown && !raf) raf = requestAnimationFrame(tick);
  }).observe(root);
  new ResizeObserver(fit).observe(panels[0].parentElement!);
  new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  document.fonts.load(`500 20px ${family}`).finally(() => {
    shapes = measure(family, 500, 2, 1.66);
    pick = chooser(shapes);
    fit();
  });
}
