/**
 * Feature carousel (FeatureCarousel.astro): one slide at a time, changed only by the reader —
 * the arrow buttons, or ← / → while focus is inside the band. Hidden slides are inert so Tab
 * never lands in a slide you can't see; the polite live region reads out "02 / 06".
 * The pager may be shared (FeatureCarousel) or repeated in every slide (InsetCarousel): every
 * count is kept in step, and focus on a slide's own arrow follows to the same arrow on the next.
 */
export function initCarousels() {
  for (const root of document.querySelectorAll<HTMLElement>("[data-carousel]")) {
    const slides = [...root.querySelectorAll<HTMLElement>(".slide")];
    const curs = [...root.querySelectorAll<HTMLElement>("[data-cur]")];
    if (slides.length < 2 || !curs.length) continue;
    let i = 0;
    const go = (next: number) => {
      // read focus first: making the old slide inert drops it to <body>
      const active = document.activeElement;
      const was = slides[i];
      i = (next + slides.length) % slides.length;
      const now = slides[i];
      if (was === now) return;
      delete was.dataset.active;
      was.inert = true;
      now.dataset.active = "";
      now.inert = false;
      for (const c of curs) c.textContent = String(i + 1).padStart(2, "0");
      // keep keyboard focus inside the band when it was on the slide that just left
      if (active && was.contains(active)) {
        const same = active.matches("[data-prev]") ? "[data-prev]" : active.matches("[data-next]") ? "[data-next]" : "h2 a";
        now.querySelector<HTMLElement>(same)?.focus({ preventScroll: true });
      }
    };
    for (const b of root.querySelectorAll("[data-prev]")) b.addEventListener("click", () => go(i - 1));
    for (const b of root.querySelectorAll("[data-next]")) b.addEventListener("click", () => go(i + 1));
    root.addEventListener("keydown", (e) => {
      if ((e.target as Element).closest("input, textarea, [role=listbox]")) return;
      if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === "ArrowRight") go(i + 1);
    });
  }
}
