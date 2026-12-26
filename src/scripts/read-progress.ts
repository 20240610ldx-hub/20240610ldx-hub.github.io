/**
 * Sitewide reading progress bar (SiteHeader.astro + StudyBar.astro) and unified editorial entrance
 * choreography for EVERY study report following a front-end opening component (Opening.astro,
 * Strip, Loom+Draw, Shipan Board, Net River+Haul, First Bend Relief, etc.).
 *
 * - On pages with a scroll-driven opening ([data-opening] + #report), progress begins cleanly at 0
 *   once the reader enters #report, and reaches 1 at the bottom of <main> (excluding the footer).
 * - On all other article/study pages, progress tracks the full <main> scroll span 0 -> 1.
 */
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function initReadProgress() {
  const bars = Array.from(document.querySelectorAll<HTMLElement>("[data-read-progress]"));
  const opening = document.querySelector<HTMLElement>("[data-opening]");
  const report = document.querySelector<HTMLElement>(".study-report");
  const main = document.getElementById("main");

  // 1. Unified editorial entrance for ANY StudyReport preceded by a front-end opening component
  const prev = report?.previousElementSibling ?? null;
  const hasLeadStage = !!report && (!!opening || (!!prev && !prev.matches("[data-studybar]")));

  if (hasLeadStage && report) {
    report.setAttribute("data-after-stage", "");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isFocus = () => document.documentElement.hasAttribute("data-focus");
    const enter = () => report.setAttribute("data-entered", "");
    const alreadyInView = () => report.getBoundingClientRect().top <= innerHeight * 0.92;

    if (still || isFocus() || location.hash === "#report" || alreadyInView()) {
      enter();
    } else {
      report.setAttribute("data-reveal-ready", "");
      const io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            enter();
            io.disconnect();
          }
        },
        { threshold: 0.01, rootMargin: "0px 0px -6% 0px" },
      );
      io.observe(report);
      // Safety net: reveal immediately on programmatic scroll, focus toggle, or anchor jump
      const checkEnter = () => {
        if (report.getBoundingClientRect().top <= innerHeight * 0.95 || isFocus()) {
          enter();
          io.disconnect();
          removeEventListener("scroll", checkEnter);
        }
      };
      addEventListener("scroll", checkEnter, { passive: true });
      addEventListener("hashchange", enter);
    }
  }

  if (!bars.length || !main) return;

  // 2. Sitewide 2px black reading progress bar
  let raf = 0;
  const update = () => {
    raf = 0;
    const focus = document.documentElement.hasAttribute("data-focus");
    const startEl = !focus && opening && report ? report : null;
    const start = startEl ? startEl.getBoundingClientRect().top + scrollY - Math.min(innerHeight * 0.25, 160) : 0;
    const mainBottom = main.getBoundingClientRect().bottom + scrollY;
    const end = Math.max(start + 1, mainBottom - innerHeight);
    const p = clamp01((scrollY - start) / (end - start));
    const active = p > 0.002;
    for (const bar of bars) {
      bar.style.transform = `scaleX(${p.toFixed(4)})`;
      bar.toggleAttribute("data-active", active);
    }
  };
  const queue = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue, { passive: true });
  new MutationObserver(queue).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-focus", "data-mode"],
  });
  update();
}
