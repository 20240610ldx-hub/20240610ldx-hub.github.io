/**
 * The character machine: a picture, or a few words, set in characters. Everything happens in the
 * page; a picture opened here is never sent anywhere.
 */
import { chooser, crisp, measure } from "./glyphs";

type Ink = "paper" | "night" | "colour";
const FILL = 1 / 0.6; // the typeface's own width: six tenths of its size

export function initMachine(root: HTMLElement, family: string) {
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector(s) as T;
  const $$ = <T extends HTMLElement = HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));
  const canvas = $<HTMLCanvasElement>("[data-out]"), g = canvas.getContext("2d")!;
  const zh = document.documentElement.lang.startsWith("zh");
  const sans = getComputedStyle(root).fontFamily;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const wide = $<HTMLInputElement>("[data-cols]"), sharp = $<HTMLInputElement>("[data-contrast]");
  const words = $<HTMLInputElement>("[data-words]"), file = $<HTMLInputElement>("[data-file]"), say = $("[data-say]"), size = $("[data-size]");
  let ink: Ink = "colour", way: "shape" | "tone" = "shape", src: CanvasImageSource | null = null, sw = 1, sh = 1;
  let pick = chooser(measure(family, 600, 2, FILL)), text: string[] = [], name = "characters";

  // ---------------------------------------------------------------- picture → characters
  const small = document.createElement("canvas"), sg = small.getContext("2d", { willReadFrequently: true })!;
  const full = document.createElement("canvas"), fg = full.getContext("2d")!;
  let grid = { cols: 0, rows: 0, cw: 0, ch: 0 };
  const set = () => {
    if (!src) return;
    const cols = Number(wide.value), most = 1.25; // nothing taller than this, to its width
    const rows = Math.max(4, Math.round((cols * Math.min(most, sh / sw)) / 2)), K = 2;
    [small.width, small.height] = [cols * 2 * K, rows * 3 * K];
    sg.imageSmoothingQuality = "high";
    // cover: what does not fit is left out evenly on both sides
    const cut = Math.min(sh, sw * most);
    sg.fillStyle = "#fff";
    sg.fillRect(0, 0, small.width, small.height);
    sg.drawImage(src, 0, (sh - cut) / 2, sw, cut, 0, 0, small.width, small.height);
    const d = sg.getImageData(0, 0, small.width, small.height).data, n = small.width * small.height;
    const L = new Float32Array(n);
    for (let i = 0; i < n; i++) L[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
    // the darkest and lightest hundredths become nothing and everything
    const order = Float32Array.from(L).sort(), lo = order[Math.floor(n * 0.015)], hi = order[Math.floor(n * 0.985)], span = Math.max(0.12, hi - lo), k = Number(sharp.value);
    for (let i = 0; i < n; i++) {
      const x = Math.max(0, Math.min(1, (L[i] - lo) / span));
      const y = Math.max(0, Math.min(1, (x - 0.5) * k + 0.5));
      L[i] = ink === "paper" ? 1 - y : y;
    }
    const dpr = Math.min(3, devicePixelRatio || 1), W = Math.round(canvas.parentElement!.clientWidth * dpr);
    const cw = W / cols, ch = cw * 2;
    grid = { cols, rows, cw, ch };
    [full.width, full.height] = [W, Math.round(ch * rows)];
    if (ink !== "paper") {
      fg.fillStyle = "#161614";
      fg.fillRect(0, 0, full.width, full.height);
    }
    fg.font = `600 ${cw * FILL}px ${family}`;
    fg.textAlign = "center";
    const v = new Float32Array(6), base = cw * FILL * 0.36;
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
        const s = way === "shape" ? pick.shape(crisp(v)) : pick.tone(v);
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
    size.textContent = zh ? `${cols} 列 × ${rows} 行` : `${cols} columns × ${rows} rows`;
    root.dataset.ink = ink;
  };

  // ---------------------------------------------------------------- characters → page
  let raf = 0;
  const show = (fresh: boolean) => {
    cancelAnimationFrame(raf);
    [canvas.width, canvas.height] = [full.width, full.height];
    if (!fresh || still.matches) return void g.drawImage(full, 0, 0);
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
      else g.drawImage(full, 0, 0);
    };
    raf = requestAnimationFrame(step);
  };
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
  $("[data-png]").addEventListener("click", () => {
    const c = document.createElement("canvas"), k = c.getContext("2d")!;
    [c.width, c.height] = [full.width, full.height];
    k.fillStyle = ink === "paper" ? "#faf9f5" : "#161614";
    k.fillRect(0, 0, c.width, c.height);
    k.drawImage(full, 0, 0);
    c.toBlob((b) => b && save(b, "png"));
  });

  let lastW = 0;
  new ResizeObserver(() => {
    const w = canvas.parentElement!.clientWidth;
    if (w !== lastW && src) again();
    lastW = w;
  }).observe(canvas.parentElement!);
  // nothing is worked out until the machine is about to be seen
  new IntersectionObserver(
    ([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      document.fonts.load(`600 20px ${family}`).finally(() => {
        pick = chooser(measure(family, 600, 2, FILL));
        const first = samples[0];
        press(first);
        load(first.dataset.sample!, first.dataset.name ?? "characters");
      });
    },
    { rootMargin: "300px" },
  ).observe(root);
}
