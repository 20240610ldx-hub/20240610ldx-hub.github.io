/**
 * The cooling study's models beside its findings (views/AnalysisView.astro): each is put up as its
 * heading rises in the window and taken down again on the way back, a little late, as the stippled
 * scenes of the other studies are (scripts/art.ts). The bench and the models are fetched when the
 * first heading comes near. Without WebGL2 a box shows a still of the same model instead.
 */
import { stage } from "../art";
import type { Id } from "./models";

export function initHeatModels() {
  const boxes = Array.from(document.querySelectorAll<HTMLElement>("[data-model]"));
  if (!boxes.length) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  /** pixels drawn to one of the page's while a model moves: fewer on a machine that cannot keep up */
  let coarse = 1.5, last = 0, late = 0;
  let bench: import("./bench").Bench | null | undefined, asked = false, raf = 0;
  const near = new Set<HTMLElement>(), now = new Map<HTMLElement, number>(), drawn = new Map<HTMLElement, string>();

  const picture = () => {
    for (const el of boxes) {
      const t = el.querySelector("noscript");
      if (t) t.outerHTML = t.textContent ?? "";
    }
  };
  const paint = (el: HTMLElement, p: number, moving: boolean) => {
    const cv = el.querySelector("canvas") as HTMLCanvasElement, w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
    if (!bench || w < 10 || h < 10) return true;
    const night = document.documentElement.dataset.mode === "dark" ? 1 : 0, key = [p.toFixed(4), w, h, dpr, night].join();
    if (drawn.get(el) === key) return true;
    bench.night = night;
    const pad = getComputedStyle(cv).getPropertyValue("--clear").trim().split(/\s+/).map(parseFloat) as [number, number, number, number];
    // drawn at twice the page's pixels, so that on a plain screen the picture is drawn in from that; a little coarser on the move
    const done = bench.draw(el.dataset.model as Id, p, w, h, moving ? coarse : 2, pad);
    if (done && !moving) drawn.set(el, key);
    const W = Math.round(w * dpr), H = Math.round(h * dpr), g = cv.getContext("2d")!;
    if (cv.width !== W || cv.height !== H) [cv.width, cv.height] = [W, H];
    g.imageSmoothingQuality = "high";
    g.clearRect(0, 0, W, H);
    g.drawImage(bench.canvas, 0, 0, W, H);
    el.dataset.painted = "";
    return done && !moving;
  };
  const frame = (t: number) => {
    raf = 0;
    let busy = false;
    late = last && t - last > 21 && t - last < 200 ? late + 1 : Math.max(0, late - 0.5);
    if (late > 8) [coarse, late] = [1, 0];
    last = t;
    for (const el of near) {
      const goal = stage(el), was = now.get(el) ?? goal;
      const p = Math.abs(goal - was) < 0.003 ? goal : was + (goal - was) * 0.18;
      now.set(el, p);
      // it comes to rest one frame after it has arrived, and is then drawn in full
      if (!paint(el, p, p !== was)) busy = true;
    }
    if (busy) kick();
    else last = 0;
  };
  const kick = () => {
    if (bench) raf ||= requestAnimationFrame(frame);
    else if (!asked && near.size) void fetch_();
  };
  const fetch_ = async () => {
    asked = true;
    try {
      bench = (await import("./bench")).Bench.make();
    } catch (e) {
      console.error(e);
      bench = null;
    }
    if (!bench) return picture();
    // a lost context leaves the last picture standing; the next scroll sets up another
    bench.canvas.addEventListener("webglcontextlost", () => {
      bench = undefined;
      asked = false;
      drawn.clear();
    });
    kick();
  };
  boxes.forEach((el) => {
    new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return void near.delete(el);
        near.add(el);
        kick();
      },
      { rootMargin: "240px 0px" },
    ).observe(el);
    new ResizeObserver(kick).observe(el);
  });
  if (!still.matches) addEventListener("scroll", kick, { passive: true });
  new MutationObserver(kick).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
}
