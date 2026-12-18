/**
 * Sticky header behaviour, modelled on anthropic.com:
 *   1. the header adopts the theme (ivory / slate) of the block passing beneath it;
 *   2. it slides away while you read downward and returns as soon as you scroll up.
 */

export type Theme = "ivory" | "slate";

/** A themed block in viewport coordinates (px from the top of the viewport). */
export interface Band {
  theme: Theme;
  top: number;
  bottom: number;
}

/**
 * Decide which theme the header should wear right now.
 *
 * @param bands         every `main [data-theme]` block, in document order (nested ones included)
 * @param headerHeight  current header height in px (64 / 72 / 84 depending on breakpoint)
 * @param current       the theme the header is wearing now
 * @returns             the theme to wear
 *
 * TODO(owner): implement the switching rule. Questions that change how it feels:
 *   - Which line decides? The header's bottom edge (switches the moment a dark block
 *     touches it), its vertical middle (switches when half covered), or the top edge?
 *   - Nested bands: a small slate card inside an ivory section shouldn't flip the
 *     whole header — prefer the band that covers the full header width? the innermost?
 *   - Flicker: when a boundary sits right on the decision line, add a few px of
 *     hysteresis (keep `current` unless the other theme clearly wins)?
 * Until implemented the header simply keeps its initial theme.
 */
export function resolveHeaderTheme(bands: Band[], headerHeight: number, current: Theme): Theme {
  return current;
}

export function initHeader(): void {
  const header = document.querySelector<HTMLElement>("[data-site-header]");
  if (!header) return;

  let lastY = window.scrollY;
  let queued = false;

  const update = () => {
    queued = false;
    const bands: Band[] = [...document.querySelectorAll<HTMLElement>("main [data-theme]")].map((el) => {
      const r = el.getBoundingClientRect();
      return { theme: el.dataset.theme as Theme, top: r.top, bottom: r.bottom };
    });
    const h = header.offsetHeight;
    const current = (header.dataset.theme as Theme) || "ivory";
    const next = resolveHeaderTheme(bands, h, current);
    if (next !== current) header.dataset.theme = next;

    // Hide while reading downward; reveal on any deliberate upward scroll.
    const y = window.scrollY;
    const menuOpen = document.querySelector("#site-menu:popover-open");
    if (y > lastY && y > h * 3 && !menuOpen && !header.contains(document.activeElement)) {
      header.dataset.hidden = "";
    } else if (y < lastY - 4 || y < h) {
      delete header.dataset.hidden;
    }
    lastY = y;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  // Keyboard users tabbing into a hidden header get it back immediately.
  header.addEventListener("focusin", () => delete header.dataset.hidden);
  update();
}
