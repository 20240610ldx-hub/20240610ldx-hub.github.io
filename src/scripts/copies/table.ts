/** The light table (components/copies/LightTable.astro): two sheets from the same copier as the
 *  opening, the lower in blue, the upper in red; choose them, or drag the upper one aside. */
import { compare } from "../../data/forms/copies";
import { rgb } from "../gl";
import { H, Press, W } from "./press";

export function initTable(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>("[data-bed]");
  const text = root.querySelector<HTMLElement>("[data-compare]");
  const slide = root.querySelector<HTMLInputElement>("[data-shift]");
  if (!canvas || !text || !slide) return;
  const lang = root.dataset.lang === "en" ? "en" : "zh";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pickOf = (c: string) => Number(root.querySelector<HTMLInputElement>(`.${c}:checked`)?.value ?? 0);
  let a = pickOf("ra"), b = pickOf("rb");

  const tell = () => {
    text.replaceChildren(
      ...compare(a, b, lang).filter((d) => d.words.length).map((d) => {
        const p = document.createElement("p");
        for (const w of d.words) {
          const s = document.createElement("span");
          s.className = w.at;
          s.textContent = lang === "zh" ? w.t : w.t.trim();
          p.append(s, lang === "zh" ? "" : " ");
        }
        return p;
      }),
    );
  };

  let press: Press | null = null;
  const off = { x: 0, y: 0 };
  /** a sheet newly put down slides in from the side */
  let from = { x: 0, y: 0 }, t0 = 0, raf = 0, box = { w: 0, h: 0, sheet: 0 };
  const kick = () => void (raf ||= requestAnimationFrame(frame));
  const size = () => {
    if (!press) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const sheet = Math.min(w * 0.88, (h * 0.915 * W) / H);
    box = { w, h, sheet };
    press.size(w, h, Math.min(devicePixelRatio || 1, 2), sheet);
    kick();
  };
  const frame = (now: number) => {
    raf = 0;
    if (!press || !box.w) return;
    const k = still || !t0 ? 1 : Math.min(1, (now - t0) / 620), e = 1 - (1 - k) ** 3;
    const v = (n: string) => rgb(getComputedStyle(root).getPropertyValue(n));
    const x = off.x + from.x * (1 - e), y = off.y + from.y * (1 - e);
    press.begin();
    const at = { x: box.w / 2, y: box.h / 2, w: box.sheet };
    press.put({ g: a, straight: true, ...at, paper: v("--c-sheet"), ink: v("--c-first"), over: b, ink2: v("--c-last"), off: [x, y], shadow: 0.3 });
    // the film's own edge, once it no longer lies square on the sheet below
    if (k < 1) kick();
    else t0 = 0;
  };
  const start = async () => {
    try {
      press = new Press(canvas, lang);
    } catch {
      return;
    }
    const probe = root.querySelector("[data-fallback]")!;
    await press.ready(getComputedStyle(probe).fontFamily);
    size();
    root.dataset.ready = "";
    new ResizeObserver(size).observe(canvas);
    new MutationObserver(kick).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  };
  // the copier warms up when the table comes near
  new IntersectionObserver(
    (es, io) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      void start();
    },
    { rootMargin: "700px 0px" },
  ).observe(root);

  root.querySelectorAll<HTMLInputElement>(".ra, .rb").forEach((r) =>
    r.addEventListener("change", () => {
      const upper = r.classList.contains("rb");
      [a, b] = [pickOf("ra"), pickOf("rb")];
      off.x = off.y = 0;
      slide.value = "0";
      from = upper ? { x: 0.5, y: -0.05 } : { x: 0, y: 0 };
      t0 = performance.now();
      tell();
      kick();
    }),
  );
  slide.addEventListener("input", () => {
    off.x = (Number(slide.value) / 100) * 0.5;
    off.y = 0;
    kick();
  });
  let hold: { x: number; y: number } | null = null;
  canvas.addEventListener("pointerdown", (e) => {
    hold = { x: e.clientX / box.sheet - off.x, y: e.clientY / ((box.sheet * H) / W) - off.y };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!hold) return;
    off.x = Math.max(-0.9, Math.min(0.9, e.clientX / box.sheet - hold.x));
    off.y = Math.max(-0.9, Math.min(0.9, e.clientY / ((box.sheet * H) / W) - hold.y));
    slide.value = String(Math.round((off.x / 0.5) * 100));
    kick();
  });
  const drop = () => {
    if (!hold) return;
    hold = null;
    // near enough square, it settles
    if (Math.hypot(off.x, off.y) < 0.022) {
      from = { ...off };
      off.x = off.y = 0;
      slide.value = "0";
      t0 = performance.now();
      kick();
    }
  };
  for (const e of ["pointerup", "pointercancel"] as const) canvas.addEventListener(e, drop);
}
