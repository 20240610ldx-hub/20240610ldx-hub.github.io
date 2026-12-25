/**
 * Site-wide hint bubble, replacing the browser's flat grey `title` box: a small near-black
 * capsule in mono type, 8px from the control, above it when there is room and below it
 * otherwise, kept 8px inside the window. Hover waits 450 ms (a pass-through shouldn't flash
 * it); keyboard focus shows it at once. It appears in 60 ms with a 2px rise.
 *
 * Any element with `title` or `data-tooltip` gets it; a `title` is moved to `data-tooltip` on
 * first contact, so the native box never opens. The bubble is linked with aria-describedby
 * while it shows. A `\n` in the text breaks the line.
 * `data-tooltip-side="right"` puts a longer hint, a sentence in the text face, beside a row of a
 * list instead of over its neighbours (the reference's explore page: 14/20px on near-black, 8px
 * corners, to the right of the row); where there is no room beside it, it goes above as usual.
 */
const GAP = 8;
const EDGE = 8;
const HOVER_DELAY = 450;
const FAST_DELAY = 140;

export function initTooltip() {
  const tip = document.createElement("div");
  tip.id = "site-tip";
  tip.className = "site-tip";
  tip.setAttribute("role", "tooltip");
  document.body.append(tip);

  let target: HTMLElement | null = null;
  let timer = 0;
  let prevDescribedBy: string | null = null;

  const claim = (el: Element | null) => {
    const t = el?.closest<HTMLElement>("[title], [data-tooltip]");
    if (t?.hasAttribute("title")) {
      const text = t.getAttribute("title") ?? "";
      if (text) t.dataset.tooltip = text;
      t.removeAttribute("title");
    }
    return t?.dataset.tooltip ? t : null;
  };

  const place = () => {
    if (!target) return;
    const r = target.getBoundingClientRect();
    const b = tip.getBoundingClientRect();
    if (target.dataset.tooltipSide === "right" && r.right + 14 + b.width <= innerWidth - EDGE) {
      tip.dataset.side = "right";
      tip.style.left = `${Math.round(r.right + 14)}px`;
      tip.style.top = `${Math.round(Math.max(EDGE, Math.min(r.top + (r.height - b.height) / 2, innerHeight - b.height - EDGE)))}px`;
      return;
    }
    const side = r.top >= b.height + GAP + EDGE ? "top" : "bottom";
    const top = side === "top" ? r.top - b.height - GAP : r.bottom + GAP;
    const left = Math.max(EDGE, Math.min(r.left + (r.width - b.width) / 2, innerWidth - b.width - EDGE));
    tip.dataset.side = side;
    tip.style.left = `${Math.round(left)}px`;
    tip.style.top = `${Math.round(top)}px`;
  };

  const hide = () => {
    clearTimeout(timer);
    tip.classList.remove("is-visible");
    if (target) {
      if (prevDescribedBy) target.setAttribute("aria-describedby", prevDescribedBy);
      else target.removeAttribute("aria-describedby");
    }
    target = null;
    prevDescribedBy = null;
  };

  const show = (el: HTMLElement, delay: number) => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      const text = el.dataset.tooltip;
      if (!text || !el.isConnected) return;
      hide();
      target = el;
      prevDescribedBy = el.getAttribute("aria-describedby");
      el.setAttribute("aria-describedby", prevDescribedBy ? `${prevDescribedBy} ${tip.id}` : tip.id);
      tip.textContent = text;
      tip.classList.toggle("is-long", el.dataset.tooltipSide === "right");
      tip.classList.add("is-visible");
      place();
    }, delay);
  };

  document.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "touch") {
      const el = claim(e.target as Element);
      if (el && !el.contains(e.relatedTarget as Node)) show(el, "tooltipFast" in el.dataset ? FAST_DELAY : HOVER_DELAY);
    }
  });
  document.addEventListener("pointerout", (e) => {
    const el = (e.target as Element).closest?.<HTMLElement>("[data-tooltip]");
    if (el && !el.contains(e.relatedTarget as Node)) hide();
  });
  document.addEventListener("focusin", (e) => {
    const el = claim(e.target as Element);
    // only for keyboard focus: a click that focuses a button shouldn't pop the hint
    if (el && el.matches(":focus-visible")) show(el, 0);
  });
  document.addEventListener("focusout", hide);
  // a toggle that renames itself (light ↔ dark) keeps the open bubble in step
  document.addEventListener("click", () =>
    requestAnimationFrame(() => {
      if (!target) return;
      const text = target.dataset.tooltip;
      if (!text || !target.isConnected) return hide();
      tip.textContent = text;
      place();
    }),
  );
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hide();
  });
  addEventListener("scroll", hide, { capture: true, passive: true });
  addEventListener("resize", hide);
}
