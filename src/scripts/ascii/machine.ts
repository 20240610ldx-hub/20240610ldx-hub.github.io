/**
 * The character machine: a picture, or a few words, set in characters. Everything happens in the
 * page; a picture opened here is never sent anywhere. The picture keeps its own proportions and is made
 * as large as its place and the window allow. It can be cut open, and then shows from left to right the
 * five states it goes through; and a glass over it shows the picture underneath.
 */
import { chooser, crisp, measure, RAMP, SHAPES } from "./glyphs";

export type Ink = "paper" | "night" | "colour";
const FILL = 1 / 0.6; // the typeface's own width: six tenths of its size

export interface EngineParams {
  ramp: string;
  shapes: string;
  crispBy: number;
  flatSpan: number;
  clipLo: number;
  clipHi: number;
  noClip: boolean;
  fill: number;
}
export const DEFAULT_ENGINE: EngineParams = {
  ramp: RAMP,
  shapes: SHAPES,
  crispBy: 1.6,
  flatSpan: 1.5,
  clipLo: 0.015,
  clipHi: 0.985,
  noClip: false,
  fill: FILL,
};
export interface MachineHandle {
  getPicture: () => { src: CanvasImageSource | null; sw: number; sh: number; name: string; ink: Ink };
  onPicture: (fn: () => void) => void;
  applyEngine: (params: Partial<EngineParams> | null) => void;
}

export function initMachine(root: HTMLElement, family: string): MachineHandle {
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector(s) as T;
  const $$ = <T extends HTMLElement = HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));
  const canvas = $<HTMLCanvasElement>("[data-out]"), g = canvas.getContext("2d")!;
  const zh = document.documentElement.lang.startsWith("zh");
  const sans = getComputedStyle(root).fontFamily;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const wide = $<HTMLInputElement>("[data-cols]"), sharp = $<HTMLInputElement>("[data-contrast]");
  const words = $<HTMLInputElement>("[data-words]"), file = $<HTMLInputElement>("[data-file]"), say = $("[data-say]"), size = $("[data-size]");
  let ink: Ink = "colour", way: "shape" | "tone" = "shape", src: CanvasImageSource | null = null, sw = 1, sh = 1;
  let engine: EngineParams = { ...DEFAULT_ENGINE };
  let pick = chooser(measure(family, 600, 2, engine.fill, engine.shapes), engine.ramp, engine.flatSpan), text: string[] = [], name = "characters";
  const listeners = new Set<() => void>();
  const notifyPicture = () => listeners.forEach((fn) => fn());

  const plate = canvas.closest<HTMLElement>("[data-plate]")!, cutter = $<HTMLButtonElement>("[data-cut]"), names = $$("[data-stage-name]");
  /** as wide as its place, but never taller than the window has room for */
  const room = () => {
    const css = getComputedStyle(plate), most = parseFloat(css.getPropertyValue("--most")) * innerHeight, wide_ = plate.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    return Math.round(Math.min(wide_, (most * sw) / sh));
  };

  // ---------------------------------------------------------------- picture → characters
  const small = document.createElement("canvas"), sg = small.getContext("2d", { willReadFrequently: true })!;
  const full = document.createElement("canvas"), fg = full.getContext("2d")!;
  /** the states before it is characters, each a small picture: without colour, with its contrast, in sixths of a cell */
  const steps = [0, 1, 2].map(() => document.createElement("canvas"));
  let grid = { cols: 0, rows: 0, cw: 0, ch: 0 };
  const keep = (to: number, w: number, h: number, of: (i: number) => number) => {
    const c = steps[to], k = c.getContext("2d")!;
    [c.width, c.height] = [w, h];
    const im = k.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = of(i) * 255;
      im.data[i * 4 + 3] = 255;
    }
    k.putImageData(im, 0, 0);
  };
  const set = () => {
    if (!src) return;
    const cols = Number(wide.value), rows = Math.max(3, Math.round((cols * sh) / sw / 2)), K = 2;
    [small.width, small.height] = [cols * 2 * K, rows * 3 * K];
    sg.imageSmoothingQuality = "high";
    sg.fillStyle = "#fff";
    sg.fillRect(0, 0, small.width, small.height);
    sg.drawImage(src, 0, 0, sw, sh, 0, 0, small.width, small.height);
    const d = sg.getImageData(0, 0, small.width, small.height).data, n = small.width * small.height;
    const L = new Float32Array(n), sixth = new Float32Array(cols * 2 * rows * 3);
    for (let i = 0; i < n; i++) L[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
    keep(0, small.width, small.height, (i) => L[i]);
    // the darkest and lightest hundredths become nothing and everything
    const lo = engine.noClip ? 0 : (() => { const order = Float32Array.from(L).sort(); return order[Math.floor(n * Math.max(0, Math.min(0.45, engine.clipLo)))]; })();
    const hi = engine.noClip ? 1 : (() => { const order = Float32Array.from(L).sort(); return order[Math.min(n - 1, Math.floor(n * Math.max(0.55, Math.min(1, engine.clipHi))))]; })();
    const span = Math.max(0.12, hi - lo), k = Number(sharp.value);
    for (let i = 0; i < n; i++) {
      const x = Math.max(0, Math.min(1, (L[i] - lo) / span));
      const y = Math.max(0, Math.min(1, (x - 0.5) * k + 0.5));
      L[i] = ink === "paper" ? 1 - y : y;
    }
    keep(1, small.width, small.height, (i) => (ink === "paper" ? 1 - L[i] : L[i]));
    const dpr = Math.min(3, devicePixelRatio || 1), css = room(), W = Math.round(css * dpr);
    canvas.style.width = `${css}px`;
    const cw = W / cols, ch = cw * 2;
    grid = { cols, rows, cw, ch };
    [full.width, full.height] = [W, Math.round(ch * rows)];
    if (ink !== "paper") {
      fg.fillStyle = "#161614";
      fg.fillRect(0, 0, full.width, full.height);
    }
    fg.font = `600 ${cw * engine.fill}px ${family}`;
    fg.textAlign = "center";
    const v = new Float32Array(6), base = cw * engine.fill * 0.36;
    text = [];
    for (let r = 0; r < rows; r++) {
      let line = "";
      for (let c = 0; c < cols; c++) {
        v.fill(0);
        let R = 0, G = 0, B = 0;
        for (let y = 0; y < 3 * K; y++) for (let x = 0; x < 2 * K; x++) {
          const i = (r * 3 * K + y) * small.width + c * 2 * K + x;
          v[Math.floor(y / K) * 2 + Math.floor(x / K)] += L[i] / (K * K);
          if (ink === "colour") {
            R += d[i * 4];
            G += d[i * 4 + 1];
            B += d[i * 4 + 2];
          }
        }
        const mean = (v[0] + v[1] + v[2] + v[3] + v[4] + v[5]) / 6;
        for (let i = 0; i < 6; i++) sixth[(r * 3 + (i >> 1)) * cols * 2 + c * 2 + (i & 1)] = v[i];
        const s = way === "shape" ? pick.shape(crisp(v, engine.crispBy)) : pick.tone(v);
        line += s;
        if (s === " ") continue;
        if (ink === "colour") {
          // the cell's own colour, brought up to where it can be read on the dark
          const m = Math.max(R, G, B, 1), up = Math.max(0.5, Math.min(1, 0.45 + mean)) * 255 / m;
          fg.fillStyle = `rgb(${Math.round(R * up)},${Math.round(G * up)},${Math.round(B * up)})`;
        } else fg.fillStyle = ink === "paper" ? "#1f1e1b" : "#e9e6db";
        fg.globalAlpha = 0.5 + 0.5 * Math.min(1, mean * 1.5);
        fg.fillText(s, (c + 0.5) * cw, (r + 0.5) * ch + base);
      }
      text.push(line.replace(/\s+$/, ""));
    }
    fg.globalAlpha = 1;
    keep(2, cols * 2, rows * 3, (i) => (ink === "paper" ? 1 - sixth[i] : sixth[i]));
    size.textContent = zh ? `${cols} 列 × ${rows} 行` : `${cols} columns × ${rows} rows`;
    root.dataset.ink = ink;
  };

  // ---------------------------------------------------------------- characters → page
  let raf = 0;
  const show = (fresh: boolean) => {
    cancelAnimationFrame(raf);
    [canvas.width, canvas.height] = [full.width, full.height];
    busy = fresh && !still.matches && !open_;
    if (!busy) return void draw();
    // set in type a few cells at a time, more or less from the top
    const { cols, rows, cw, ch } = grid;
    const order = Array.from({ length: cols * rows }, (_, i) => [i, Math.floor(i / cols) / rows + Math.random() * 0.55] as const).sort((a, b) => a[1] - b[1]);
    const t0 = performance.now(), last = 850;
    let done = 0;
    if (ink !== "paper") {
      g.fillStyle = "#161614";
      g.fillRect(0, 0, canvas.width, canvas.height);
    }
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / last), to = Math.floor(order.length * p * p * (3 - 2 * p));
      for (; done < to; done++) {
        const [i] = order[done], x = Math.floor((i % cols) * cw), y = Math.floor(Math.floor(i / cols) * ch);
        const w = Math.floor(((i % cols) + 1) * cw) - x, h = Math.floor((Math.floor(i / cols) + 1) * ch) - y;
        if (w > 0 && h > 0) g.drawImage(full, x, y, w, h, x, y, w, h);
      }
      if (p < 1) raf = requestAnimationFrame(step);
      else {
        busy = false;
        draw();
      }
    };
    raf = requestAnimationFrame(step);
  };
  // ---------------------------------------------------------------- cut open, and looked into
  const N = 5, PAPER = () => (ink === "paper" ? "#faf9f5" : "#161614");
  let busy = false, open_ = false, at = -1, glass: [number, number] | null = null, run = 0;
  /** where the five strips end, as parts of the width: from nothing but characters to a fifth each, or more for the one pointed at */
  const ends = [0, 0, 0, 0, 1];
  const goal = () => {
    if (!open_) return [0, 0, 0, 0, 1];
    const w: number[] = Array.from({ length: N }, (_, i) => (at < 0 ? 1 : i === at ? 3.2 : 0.7)), all = w.reduce((a, b) => a + b);
    let sum = 0;
    return w.map((x) => (sum += x / all));
  };
  const state = (i: number, x0: number, x1: number) => {
    const { width: W, height: H } = canvas, from = i === 0 ? src! : steps[i - 1], fw = i === 0 ? sw : steps[i - 1].width, fh = i === 0 ? sh : steps[i - 1].height;
    g.save();
    g.beginPath();
    g.rect(x0, 0, x1 - x0, H);
    g.clip();
    g.imageSmoothingEnabled = i === 0;
    g.drawImage(from, 0, 0, fw, fh, 0, 0, W, H);
    if (i === 3) lines(x0, x1, 0.22);
    g.restore();
  };
  const lines = (x0: number, x1: number, a: number) => {
    const { cw, ch } = grid;
    g.strokeStyle = ink === "paper" ? `rgb(0 0 0 / ${a})` : `rgb(255 255 255 / ${a})`;
    g.lineWidth = 1;
    g.beginPath();
    for (let c = Math.floor(x0 / cw); c * cw <= x1; c++) g.moveTo(Math.round(c * cw) + 0.5, 0), g.lineTo(Math.round(c * cw) + 0.5, canvas.height);
    for (let y = 0; y <= canvas.height; y += ch) g.moveTo(x0, Math.round(y) + 0.5), g.lineTo(x1, Math.round(y) + 0.5);
    g.stroke();
  };
  const draw = () => {
    if (!src || busy) return;
    const { width: W, height: H } = canvas;
    g.clearRect(0, 0, W, H);
    g.drawImage(full, 0, 0);
    if (ends[3] > 0.001) {
      for (let i = 0; i < N - 1; i++) {
        const a = Math.round((i ? ends[i - 1] : 0) * W), b = Math.round(ends[i] * W);
        if (b <= a) continue;
        state(i, a, b);
        g.fillStyle = PAPER();
        g.fillRect(b - 1.5 * (devicePixelRatio || 1), 0, 3 * (devicePixelRatio || 1), H);
      }
    }
    names.forEach((n, i) => (n.style.flexGrow = String(Math.max(0.0001, ends[i] - (i ? ends[i - 1] : 0)))));
    if (glass && !open_) {
      const [x, y] = glass, r = Math.min(110 * (devicePixelRatio || 1), W * 0.2);
      g.save();
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fillStyle = PAPER();
      g.fill();
      g.clip();
      g.imageSmoothingEnabled = true;
      g.drawImage(src, 0, 0, sw, sh, 0, 0, W, H);
      lines(x - r, x + r, 0.16);
      g.restore();
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.strokeStyle = ink === "paper" ? "#1f1e1b" : "#f4f2ea";
      g.lineWidth = 1.5 * (devicePixelRatio || 1);
      g.stroke();
    }
  };
  const slide = () => {
    const to = goal();
    let off = 0;
    ends.forEach((e, i) => {
      ends[i] = still.matches ? to[i] : e + (to[i] - e) * 0.13;
      off = Math.max(off, Math.abs(to[i] - ends[i]));
    });
    if (off < 0.0008) to.forEach((t, i) => (ends[i] = t));
    draw();
    run = off < 0.0008 ? 0 : requestAnimationFrame(slide);
  };
  const settle = () => void (run ||= requestAnimationFrame(slide));
  const cut = (on: boolean) => {
    open_ = on;
    at = -1;
    cutter.setAttribute("aria-pressed", String(on));
    cutter.textContent = on ? (zh ? "合上" : "Close") : zh ? "剖开看" : "Cut it open";
    plate.toggleAttribute("data-open", on);
    settle();
  };
  cutter.addEventListener("click", () => cut(!open_));
  const over = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (open_) {
      at = Math.max(0, ends.findIndex((v) => x <= v));
      return settle();
    }
    glass = [x * canvas.width, y * canvas.height];
    settle();
  };
  canvas.addEventListener("pointermove", over);
  canvas.addEventListener("pointerdown", over);
  canvas.addEventListener("pointerleave", () => {
    [glass, at] = [null, -1];
    settle();
  });

  let queued = false;
  const again = (fresh = false) => {
    if (fresh) {
      set();
      return show(true);
    }
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      set();
      show(false);
    });
  };

  // ---------------------------------------------------------------- where pictures come from
  const samples = $$<HTMLButtonElement>("[data-sample]");
  const press = (el?: HTMLElement) => samples.forEach((s) => s.setAttribute("aria-pressed", String(s === el)));
  const load = (url: string, called: string) =>
    new Promise<void>((ok, no) => {
      const img = new Image();
      img.onload = () => {
        [src, sw, sh, name] = [img, img.naturalWidth, img.naturalHeight, called];
        notifyPicture();
        again(true);
        ok();
      };
      img.onerror = no;
      img.src = url;
    });
  samples.forEach((b) =>
    b.addEventListener("click", () => {
      press(b);
      load(b.dataset.sample!, b.dataset.name ?? "characters");
    }),
  );
  const open = async (f?: File | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return tell(zh ? "这不是图片。" : "That is not a picture.");
    const url = URL.createObjectURL(f);
    try {
      press();
      await load(url, f.name.replace(/\.\w+$/, "") || "characters");
      tell("");
    } catch {
      tell(zh ? "这张图打不开。" : "This picture would not open.");
    } finally {
      URL.revokeObjectURL(url);
    }
  };
  file.addEventListener("change", () => open(file.files?.[0]));
  root.addEventListener("dragover", (e) => {
    e.preventDefault();
    root.dataset.over = "";
  });
  root.addEventListener("dragleave", (e) => !root.contains(e.relatedTarget as Node) && delete root.dataset.over);
  root.addEventListener("drop", (e) => {
    e.preventDefault();
    delete root.dataset.over;
    open(e.dataTransfer?.files[0]);
  });
  addEventListener("paste", (e) => {
    const f = Array.from(e.clipboardData?.files ?? []).find((x) => x.type.startsWith("image/"));
    if (f && root.getBoundingClientRect().top < innerHeight && root.getBoundingClientRect().bottom > 0) open(f);
  });
  // a few words, drawn large and black, are a picture like any other
  const write = () => {
    const s = words.value.trim();
    if (!s) return;
    const c = document.createElement("canvas"), k = c.getContext("2d")!, px = 260;
    k.font = `800 ${px}px ${sans}`;
    const w = k.measureText(s).width;
    [c.width, c.height] = [Math.ceil(w + 120), Math.max(px * 1.45, Math.ceil((w + 120) * 0.2))];
    k.fillStyle = "#fff";
    k.fillRect(0, 0, c.width, c.height);
    k.fillStyle = "#000";
    k.font = `800 ${px}px ${sans}`;
    k.textBaseline = "middle";
    k.fillText(s, 60, c.height / 2 + px * 0.04);
    [src, sw, sh, name] = [c, c.width, c.height, s.slice(0, 24)];
    press();
    notifyPicture();
    again();
  };
  words.addEventListener("input", write);

  // ---------------------------------------------------------------- the settings
  const choose = (attr: string, apply: (v: string) => void) =>
    $$<HTMLButtonElement>(`[data-${attr}]`).forEach((b) =>
      b.addEventListener("click", () => {
        $$(`[data-${attr}]`).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        apply(b.getAttribute(`data-${attr}`)!);
        again();
      }),
    );
  choose("ink-as", (v) => (ink = v as Ink));
  choose("way", (v) => (way = v as typeof way));
  // what to do with it: each piece of advice can be tried where it stands
  $$<HTMLButtonElement>("[data-try]").forEach((b) =>
    b.addEventListener("click", async () => {
      const t = JSON.parse(b.dataset.try!) as { sample?: number; cols?: number; contrast?: number; way?: string; ink?: string; copy?: boolean };
      if (t.cols) wide.value = String(t.cols);
      if (t.contrast) sharp.value = String(t.contrast);
      if (t.way) $(`[data-way="${t.way}"]`).click();
      if (t.ink) $(`[data-ink-as="${t.ink}"]`).click();
      if (t.sample !== undefined) samples[t.sample].click();
      else again();
      if (t.copy) $("[data-copy]").click();
      // on a narrow screen the picture stays at the top of the window; it is only out of sight past the machine's end
      const r = canvas.getBoundingClientRect();
      if (r.bottom < 80 || r.top > innerHeight - 80) plate.scrollIntoView({ block: "start", behavior: still.matches ? "auto" : "smooth" });
    }),
  );
  [wide, sharp].forEach((i) => i.addEventListener("input", () => again()));

  // ---------------------------------------------------------------- taking it away
  let quiet = 0;
  const tell = (s: string) => {
    say.textContent = s;
    clearTimeout(quiet);
    if (s) quiet = window.setTimeout(() => (say.textContent = ""), 4000);
  };
  const save = (blob: Blob, ext: string) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${name}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $("[data-copy]").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(text.join("\n"));
      tell(zh ? "已复制。贴到等宽字体里看。" : "Copied. Paste it where the typeface is monospaced.");
    } catch {
      tell(zh ? "浏览器不让复制，可以改存文本。" : "The browser would not copy it; save it as text instead.");
    }
  });
  $("[data-txt]").addEventListener("click", () => save(new Blob([text.join("\n")], { type: "text/plain;charset=utf-8" }), "txt"));
  const SEAL_FRAME = Array.from({ length: 20 }, (_, row) => (row === 0 || row === 19 ? "1".repeat(20) : "1" + "0".repeat(18) + "1"));
  const SEAL_D = ["11111100", "11111110", "11000111", ...Array(10).fill("11000011"), "11000111", "11111110", "11111100"];
  const SEAL_L = [...Array(14).fill("11000000"), "11111111", "11111111"];
  const drawSealGrid = (k: CanvasRenderingContext2D, pat: string[], ox: number, oy: number, step: number) => {
    k.font = `700 ${Math.max(2, step * 1.9)}px ${family}`;
    pat.forEach((row, iy) =>
      [...row].forEach((bit, ix) => {
        if (bit === "1") k.fillText("#", Math.round(ox + ix * step), Math.round(oy + iy * step));
      }),
    );
  };
  $("[data-png]").addEventListener("click", () => {
    const withFolio = root.querySelector<HTMLInputElement>("[data-folio]")?.checked ?? false;
    const c = document.createElement("canvas"), k = c.getContext("2d")!;
    const plateBg = ink === "paper" ? "#faf9f5" : "#161614";
    if (!withFolio) {
      [c.width, c.height] = [full.width, full.height];
      k.fillStyle = plateBg;
      k.fillRect(0, 0, c.width, c.height);
      k.drawImage(full, 0, 0);
      c.toBlob((b) => b && save(b, "png"));
      return;
    }
    const pad = Math.round(Math.max(44, Math.min(full.width, full.height) * 0.065));
    const foot = Math.round(Math.max(72, pad * 1.45));
    c.width = full.width + pad * 2;
    c.height = full.height + pad + foot;
    k.fillStyle = ink === "paper" ? "#f4f1e6" : "#1e1f1c";
    k.fillRect(0, 0, c.width, c.height);
    k.fillStyle = plateBg;
    k.fillRect(pad, pad, full.width, full.height);
    k.drawImage(full, pad, pad);
    k.strokeStyle = ink === "paper" ? "rgb(36 37 34 / 0.16)" : "rgb(244 242 234 / 0.14)";
    k.lineWidth = Math.max(1, Math.round(pad / 44));
    k.strokeRect(pad + 0.5, pad + 0.5, full.width - 1, full.height - 1);

    const metaPx = Math.round(Math.max(12, Math.min(20, foot * 0.22)));
    const subPx = Math.round(Math.max(10, metaPx * 0.84));
    const textX = pad;
    const footMidY = pad + full.height + foot * 0.5;
    k.textAlign = "left";
    k.textBaseline = "middle";
    k.font = `500 ${metaPx}px ${family}`;
    k.fillStyle = ink === "paper" ? "rgb(36 37 34 / 0.78)" : "rgb(236 233 222 / 0.8)";
    const modeText = way === "shape" ? (zh ? "形状选字" : "by shape") : zh ? "明暗选字" : "by tone";
    k.fillText(`${name}  ·  ${grid.cols} × ${grid.rows} ${zh ? "格" : "cells"}  ·  ${modeText}`, textX, footMidY - metaPx * 0.55);
    k.font = `400 ${subPx}px ${family}`;
    k.fillStyle = ink === "paper" ? "rgb(36 37 34 / 0.5)" : "rgb(236 233 222 / 0.5)";
    k.fillText(zh ? "字山水 · 字符机排印" : "Landscape in Type · Character Machine", textX, footMidY + subPx * 0.72);

    const sealSize = Math.round(Math.max(28, Math.min(44, foot * 0.52)));
    const sealX = c.width - pad - sealSize;
    const sealY = Math.round(footMidY - sealSize / 2);
    const step = sealSize / 20;
    k.save();
    k.textAlign = "left";
    k.textBaseline = "top";
    k.fillStyle = ink === "paper" ? "#b54434" : "#cf5e4c";
    drawSealGrid(k, SEAL_FRAME, sealX, sealY, step);
    drawSealGrid(k, SEAL_D, sealX + step * 2, sealY + step * 2, step);
    drawSealGrid(k, SEAL_L, sealX + step * 11, sealY + step * 2, step);
    k.restore();

    c.toBlob((b) => b && save(b, "png"));
  });

  let lastW = 0;
  const refit = () => {
    const w = src ? room() : 0;
    if (src && Math.abs(w - lastW) > 1) again();
    lastW = w;
  };
  new ResizeObserver(refit).observe(plate);
  addEventListener("resize", refit);
  // nothing is worked out until the machine is about to be seen
  new IntersectionObserver(
    ([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      document.fonts.load(`600 20px ${family}`).finally(() => {
        pick = chooser(measure(family, 600, 2, engine.fill, engine.shapes), engine.ramp, engine.flatSpan);
        const first = samples[0];
        press(first);
        load(first.dataset.sample!, first.dataset.name ?? "characters");
      });
    },
    { rootMargin: "300px" },
  ).observe(root);

  return {
    getPicture: () => ({ src, sw, sh, name, ink }),
    onPicture: (fn: () => void) => {
      listeners.add(fn);
    },
    applyEngine: (params: Partial<EngineParams> | null) => {
      engine = params ? { ...DEFAULT_ENGINE, ...params } : { ...DEFAULT_ENGINE };
      pick = chooser(measure(family, 600, 2, engine.fill, engine.shapes), engine.ramp, engine.flatSpan);
      if (src) {
        set();
        show(false);
      }
    },
  };
}
