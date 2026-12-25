/**
 * Section bar (SectionBar.astro): names the section under the bar as you scroll, marks it in
 * the side contents too, and opens / closes the full list (the panel grows from 0 to its
 * height in 0.5 s, cubic-bezier(0.4, 0, 0.2, 1), as on the reference). With data-autohide it
 * stays tucked under the header on wide screens until the side contents has scrolled off.
 */
export function initSectionBar() {
  const bar = document.querySelector<HTMLElement>("[data-secbar]");
  if (!bar) return;
  const toggle = bar.querySelector<HTMLButtonElement>("[data-sb-toggle]")!;
  const list = bar.querySelector<HTMLElement>("#secbar-list")!;
  const num = bar.querySelector<HTMLElement>("[data-sb-n]")!;
  const title = bar.querySelector<HTMLElement>("[data-sb-t]")!;
  const links = [...bar.querySelectorAll<HTMLAnchorElement>("[data-sb-link]")];
  const ids = links.map((a) => decodeURIComponent(a.hash.slice(1)));
  const targets = ids.map((id) => document.getElementById(id));
  const toc = [...document.querySelectorAll<HTMLAnchorElement>(".toc a")];

  const sideToc = document.querySelector<HTMLElement>(".report-toc .toc");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let isOpen = false;
  let anim: Animation | null = null;

  const setOpen = (open: boolean) => {
    if (open === isOpen) return;
    isOpen = open;
    toggle.setAttribute("aria-expanded", String(open));
    anim?.cancel();
    if (open) list.hidden = false;
    if (still.matches) {
      list.hidden = !open;
      return;
    }
    const h = `${list.scrollHeight}px`;
    anim = list.animate({ height: open ? ["0px", h] : [h, "0px"] }, { duration: 500, easing: "cubic-bezier(0.4, 0, 0.2, 1)" });
    anim.onfinish = () => {
      anim = null;
      if (!isOpen) list.hidden = true;
    };
  };
  toggle.addEventListener("click", () => setOpen(!isOpen));
  for (const a of links) a.addEventListener("click", () => setOpen(false));
  document.addEventListener("click", (e) => {
    if (isOpen && !bar.contains(e.target as Node)) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen) {
      setOpen(false);
      toggle.focus();
    }
  });

  let current = -1;
  const show = (i: number) => {
    current = i;
    const [n, t] = links[i].querySelectorAll("span");
    num.textContent = n.textContent;
    title.textContent = t.textContent;
    links.forEach((a, k) => a.setAttribute("aria-current", String(k === i)));
    for (const a of toc) a.setAttribute("aria-current", String(decodeURIComponent(a.hash.slice(1)) === ids[i]));
  };

  // the current section is the last one whose heading has reached the spot where a jump would put it
  let raf = 0;
  const spy = () => {
    raf = 0;
    if (bar.hasAttribute("data-autohide")) {
      // a hidden side contents (narrow screens) has no box: then the bar simply stays
      const r = sideToc?.getBoundingClientRect();
      const shown = !r || r.height === 0 || r.bottom < 0;
      bar.toggleAttribute("data-shown", shown);
      if (!shown) setOpen(false);
    }
    // the line a jump lands on, not the bar's own box: while the bar slides in that box is still moving
    const line = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 8;
    let i = 0;
    targets.forEach((t, k) => {
      if (t && t.getBoundingClientRect().top <= line) i = k;
    });
    if (i !== current) show(i);
  };
  const queue = () => {
    if (!raf) raf = requestAnimationFrame(spy);
  };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  spy();
}
