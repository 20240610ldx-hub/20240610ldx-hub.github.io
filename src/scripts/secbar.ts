/**
 * Section bar (SectionBar.astro): names the section under the bar as you scroll, marks it in
 * the side contents too, and opens / closes the full list.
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

  const setOpen = (open: boolean) => {
    toggle.setAttribute("aria-expanded", String(open));
    list.hidden = !open;
  };
  toggle.addEventListener("click", () => setOpen(list.hidden));
  for (const a of links) a.addEventListener("click", () => setOpen(false));
  document.addEventListener("click", (e) => {
    if (!list.hidden && !bar.contains(e.target as Node)) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !list.hidden) {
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

  // the current section is the last one whose heading has passed just under the bar
  let raf = 0;
  const spy = () => {
    raf = 0;
    const line = bar.getBoundingClientRect().bottom + 32;
    let i = 0;
    targets.forEach((t, k) => {
      if (t && t.getBoundingClientRect().top <= line) i = k;
    });
    if (i !== current) show(i);
  };
  addEventListener(
    "scroll",
    () => {
      if (!raf) raf = requestAnimationFrame(spy);
    },
    { passive: true },
  );
  spy();
}
