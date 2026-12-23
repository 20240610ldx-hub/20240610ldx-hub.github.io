/**
 * The export-control strip, brought to life: the date under the bar follows the scroll like a dater,
 * slips are laid down and stamped as they come into view, and choosing a material goes to the head of
 * its own strip. The strip is complete without any of this.
 */
const still = matchMedia("(prefers-reduced-motion: reduce)");

export function initStrip(root: HTMLElement) {
  const bar = root.querySelector<HTMLElement>("[data-bar]")!;
  const now = root.querySelector<HTMLElement>("[data-now]")!;
  const days = Array.from(root.querySelectorAll<HTMLElement>("[data-day]")).map((el) => ({ el, date: el.dataset.day!, g: Number(el.style.getPropertyValue("--g")), tick: el.querySelector<HTMLElement>(".tick")!, slips: el.querySelector<HTMLElement>(".slips")! }));
  const tabs = Array.from(root.querySelectorAll<HTMLInputElement>('input[name="item"]'));
  const zh = root.dataset.lang === "zh";
  const idle = now.textContent!;
  const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const line = () => bar.getBoundingClientRect().bottom + 40;

  /** where a date's row starts: at its ruler, or at its slip where the ruler comes after it (phones) */
  const topOf = (d: (typeof days)[number]) => Math.min(d.tick.getBoundingClientRect().top, d.slips.offsetParent ? d.slips.getBoundingClientRect().top + 22 : Infinity);
  /** the day that stands just under the bar */
  const dayAt = (y: number) => {
    if (y < topOf(days[0])) return null;
    let lo = 0;
    for (let hi = days.length - 1; lo < hi; ) {
      const mid = (lo + hi + 1) >> 1;
      if (topOf(days[mid]) <= y) lo = mid;
      else hi = mid - 1;
    }
    const d = days[lo];
    const tick = d.tick.getBoundingClientRect();
    // on a phone the days pass on the ruler under the slip; beside it, over the whole of the row
    const from = Math.max(tick.top, topOf(d));
    const to = tick.top > topOf(d) + 30 || lo === days.length - 1 ? tick.bottom : topOf(days[lo + 1]);
    const n = Math.max(0, Math.min(d.g, Math.floor((d.g * (y - from)) / Math.max(1, to - from))));
    return new Date(Date.parse(d.date) + n * 86_400_000);
  };
  let due = 0;
  const read = () => {
    due = 0;
    const box = root.getBoundingClientRect();
    document.documentElement.toggleAttribute("data-past-opening", box.bottom < 80);
    if (box.bottom < 0) return;
    const at = dayAt(line());
    now.toggleAttribute("data-live", !!at);
    const text = at ? (zh ? at.toISOString().slice(0, 10) : fmt.format(at)) : idle;
    if (now.textContent !== text) now.textContent = text;
  };
  const ask = () => (due ||= requestAnimationFrame(read));
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask, { passive: true });
  read();

  const inStrip = () => bar.getBoundingClientRect().top <= parseFloat(getComputedStyle(bar).top) + 1;
  let was = tabs.find((t) => t.checked)!;
  const pick = (tab: HTMLInputElement, place: () => void) => {
    const set = () => {
      tab.checked = true;
      place();
      read();
    };
    was = tab;
    const doc = document as Document & { startViewTransition?: (f: () => void) => unknown };
    if (doc.startViewTransition && !still.matches) doc.startViewTransition(set);
    else set();
  };
  tabs.forEach((t) =>
    t.addEventListener("change", () => {
      const here = inStrip();
      // the browser has already switched: go back for the picture before, then switch inside the transition
      const next = t;
      was.checked = true;
      pick(next, () => {
        if (!here) return;
        const head = root.querySelector<HTMLElement>(".head")!;
        scrollTo({ top: head.getBoundingClientRect().bottom + scrollY - parseFloat(getComputedStyle(bar).top) + 1, behavior: "instant" });
      });
      const row = t.closest<HTMLElement>(".tabs");
      const lab = t.closest<HTMLElement>("label");
      if (row && lab) row.scrollTo({ left: lab.offsetLeft - (row.clientWidth - lab.offsetWidth) / 2, behavior: still.matches ? "instant" : "smooth" });
    }),
  );
  /** a link to a slip, from another slip or from a figure: if the chosen material hides it, show the whole strip first */
  document.addEventListener("click", (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#d-"]');
    const slip = a && document.getElementById(a.hash.slice(1));
    if (!slip) return;
    if (!slip.offsetParent) {
      e.preventDefault();
      pick(tabs[0], () => slip.scrollIntoView({ block: "center" }));
    }
    slip.classList.remove("called");
    requestAnimationFrame(() => slip.classList.add("called"));
  });
  // a link may name a material: …#item=ga
  const want = /^#item=(\w+)$/.exec(location.hash)?.[1];
  const tab = want && tabs.find((t) => t.value === want);
  if (tab) {
    tab.checked = true;
    was = tab;
    bar.scrollIntoView();
  }

  /* laid down, then stamped */
  if (still.matches || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        if (!e.isIntersecting && e.boundingClientRect.top > 0) continue;
        (e.target as HTMLElement).removeAttribute("data-wait");
        io.unobserve(e.target);
      }
    },
    { rootMargin: "0px 0px -12% 0px" },
  );
  root.querySelectorAll<HTMLElement>("[data-slip]").forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.dataset.wait = "";
    io.observe(el);
  });
}
