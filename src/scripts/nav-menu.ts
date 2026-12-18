/**
 * Header dropdowns (NavMenu.astro). One open at a time.
 *   - click toggles; with a mouse, hovering opens (a beat late, so passing over doesn't) and
 *     leaving closes after a grace period, so the pointer can travel to the panel;
 *   - keyboard: ArrowDown / Enter / Space open and focus the first item, arrows move, Home/End
 *     jump, Escape closes and returns focus, tabbing away closes;
 *   - a click anywhere else closes.
 */
export function initNavMenus(root: ParentNode = document) {
  const menus = [...root.querySelectorAll<HTMLElement>("[data-dd]")];
  if (!menus.length) return;
  const hoverable = matchMedia("(hover: hover) and (pointer: fine)");
  let openMenu: HTMLElement | null = null;

  const parts = (dd: HTMLElement) => ({
    trigger: dd.querySelector<HTMLButtonElement>(".trigger")!,
    items: [...dd.querySelectorAll<HTMLAnchorElement>(".item")],
  });
  const open = (dd: HTMLElement) => {
    if (openMenu && openMenu !== dd) close(openMenu);
    dd.dataset.open = "";
    parts(dd).trigger.setAttribute("aria-expanded", "true");
    openMenu = dd;
  };
  const close = (dd: HTMLElement, focusTrigger = false) => {
    delete dd.dataset.open;
    const { trigger } = parts(dd);
    trigger.setAttribute("aria-expanded", "false");
    if (focusTrigger) trigger.focus();
    if (openMenu === dd) openMenu = null;
  };

  for (const dd of menus) {
    const { trigger, items } = parts(dd);
    let timer = 0;
    let byHover = false; // opened by hovering: the click that usually follows should not close it
    const later = (fn: () => void, ms: number) => {
      clearTimeout(timer);
      timer = window.setTimeout(fn, ms);
    };

    trigger.addEventListener("click", () => {
      clearTimeout(timer);
      if (dd.dataset.open === undefined) open(dd);
      else if (byHover) byHover = false;
      else close(dd);
    });
    dd.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || !hoverable.matches) return;
      later(() => {
        if (dd.dataset.open === undefined) byHover = true;
        open(dd);
      }, openMenu ? 0 : 90);
    });
    dd.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse" || !hoverable.matches) return;
      later(() => {
        byHover = false;
        close(dd);
      }, 220);
    });

    trigger.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || ((e.key === "Enter" || e.key === " ") && dd.dataset.open === undefined)) {
        e.preventDefault();
        open(dd);
        items[0]?.focus();
      } else if (e.key === "Escape") close(dd);
    });
    dd.querySelector(".pop")!.addEventListener("keydown", (ev) => {
      const e = ev as KeyboardEvent;
      const i = items.indexOf(document.activeElement as HTMLAnchorElement);
      const go = (n: number) => {
        e.preventDefault();
        items[(n + items.length) % items.length]?.focus();
      };
      if (e.key === "ArrowDown") go(i + 1);
      else if (e.key === "ArrowUp") go(i - 1);
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(items.length - 1);
      else if (e.key === "Escape") {
        e.preventDefault();
        close(dd, true);
      }
    });
    dd.addEventListener("focusout", (e) => {
      if (!dd.contains(e.relatedTarget as Node | null)) close(dd);
    });
  }

  document.addEventListener("pointerdown", (e) => {
    if (openMenu && !openMenu.contains(e.target as Node)) close(openMenu);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && openMenu) close(openMenu, openMenu.contains(document.activeElement));
  });
}
