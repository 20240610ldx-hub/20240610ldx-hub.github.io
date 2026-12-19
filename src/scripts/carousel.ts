/**
 * Feature carousel (FeatureCarousel.astro): one slide at a time, changed only by the reader —
 * the arrow buttons, or ← / → while focus is inside the band. Hidden slides are inert so Tab
 * never lands in a slide you can't see; the polite live region reads out "02 / 06".
 */
export function initCarousels() {
  for (const root of document.querySelectorAll<HTMLElement>("[data-carousel]")) {
    const slides = [...root.querySelectorAll<HTMLElement>(".slide")];
    const cur = root.querySelector<HTMLElement>("[data-cur]");
    if (slides.length < 2 || !cur) continue;
    let i = 0;
    const go = (next: number) => {
      const was = slides[i];
      i = (next + slides.length) % slides.length;
      const now = slides[i];
      if (was === now) return;
      delete was.dataset.active;
      was.inert = true;
      now.dataset.active = "";
      now.inert = false;
      cur.textContent = String(i + 1).padStart(2, "0");
      // keep keyboard focus inside the band when it was on the slide that just left
      if (was.contains(document.activeElement)) now.querySelector<HTMLElement>("h2 a")?.focus({ preventScroll: true });
    };
    root.querySelector("[data-prev]")?.addEventListener("click", () => go(i - 1));
    root.querySelector("[data-next]")?.addEventListener("click", () => go(i + 1));
    root.addEventListener("keydown", (e) => {
      if ((e.target as Element).closest("input, textarea, [role=listbox]")) return;
      if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === "ArrowRight") go(i + 1);
    });
  }
}
