/**
 * Scroll-linked "grow" for a full-bleed block that rests inside the page container:
 * --grow runs 0 → 1 (eased) while the block's top rises to the top edge, where it sits under the
 * sticky header. It starts from just past mid-viewport, or from where the block rests at the top
 * of the page if that is higher, so on load the block lines up with the text column above it. Fully grown, the block takes the dark theme, which
 * the header picks up (scripts/header-theme.ts) as it would from any full-bleed band.
 */
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function trackGrow(el: HTMLElement) {
  let queued = false;
  const update = () => {
    queued = false;
    const top = el.getBoundingClientRect().top;
    const start = Math.max(1, Math.min(innerHeight * 0.55, top + scrollY - 1));
    const t = clamp01((start - top) / start);
    const g = t * t * (3 - 2 * t);
    el.style.setProperty("--grow", g.toFixed(4));
    if (g > 0.98) el.dataset.theme = "slate";
    else delete el.dataset.theme;
  };
  const queue = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(update);
    }
  };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  update();
}
