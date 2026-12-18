/**
 * Sticky header behaviour, modelled on anthropic.com:
 *   1. the header adopts the theme (ivory / slate) of the block passing beneath it;
 *   2. it slides away while you read downward and returns as soon as you scroll up;
 *   3. once the page leaves the top, the wordmark folds into the seal (SiteHeader.astro).
 */

export type Theme = "ivory" | "slate";

/** A themed block in viewport coordinates (px from the top of the viewport). */
export interface Band {
  theme: Theme;
  top: number;
  bottom: number;
  /** Spans the full header width (a section), as opposed to a card or panel inside one. */
  fullBleed: boolean;
}

/** Pages without a themed block underneath show the ivory paper. */
const PAGE_THEME: Theme = "ivory";
/** Boundaries closer than this to the decision line don't flip the header (no flicker). */
const HYSTERESIS_PX = 6;

/**
 * Decide which theme the header should wear right now.
 *
 * Rules (decided 2026-12-18):
 *   - the decision line is the header's vertical middle — it flips once half covered;
 *   - only full-bleed bands count, so a dark card inside an ivory section never flips it;
 *     among nested full-bleed bands the innermost (last in document order) wins;
 *   - hysteresis: flip only when the new theme covers the line ±6px, so a boundary
 *     resting on the line (or the page background next to it) can't make it flicker.
 *
 * @param bands         themed blocks in document order (nested ones included)
 * @param headerHeight  current header height in px (64 / 72 / 84 by breakpoint)
 * @param current       the theme the header is wearing now
 */
export function resolveHeaderTheme(bands: Band[], headerHeight: number, current: Theme): Theme {
  const sections = bands.filter((b) => b.fullBleed);
  const themeAt = (y: number): Theme => sections.filter((b) => b.top <= y && b.bottom > y).at(-1)?.theme ?? PAGE_THEME;

  const line = headerHeight / 2;
  const next = themeAt(line);
  if (next === current) return current;
  // Switch only when the new theme owns the whole band ±HYSTERESIS_PX around the line.
  return themeAt(line - HYSTERESIS_PX) === next && themeAt(line + HYSTERESIS_PX) === next ? next : current;
}

/** Themed blocks the header can sit over: everything in <main> plus the site footer. */
const BAND_SELECTOR = "main [data-theme], footer[data-theme]";

export function initHeader(): void {
  const header = document.querySelector<HTMLElement>("[data-site-header]");
  if (!header) return;

  let lastY = window.scrollY;
  let queued = false;

  // The folding letters need their natural widths to animate to and from.
  const measure = () =>
    header.querySelectorAll<HTMLElement>(".wordmark .fold").forEach((el) => {
      el.style.removeProperty("--w");
      el.style.setProperty("--w", `${el.scrollWidth}px`);
    });
  measure();
  document.fonts?.ready.then(measure);

  const update = () => {
    queued = false;
    const vw = document.documentElement.clientWidth;
    const bands: Band[] = [...document.querySelectorAll<HTMLElement>(BAND_SELECTOR)].map((el) => {
      const r = el.getBoundingClientRect();
      return { theme: el.dataset.theme as Theme, top: r.top, bottom: r.bottom, fullBleed: r.left <= 1 && r.right >= vw - 1 };
    });
    const h = header.offsetHeight;
    const current = (header.dataset.theme as Theme) || "ivory";
    const next = resolveHeaderTheme(bands, h, current);
    if (next !== current) header.dataset.theme = next;

    // Hide while reading downward; reveal on any deliberate upward scroll.
    const y = window.scrollY;
    if (y > 40) header.dataset.collapsed = "";
    else delete header.dataset.collapsed;
    const menuOpen = document.querySelector("#site-menu:popover-open");
    const dropdownOpen = header.querySelector("[data-dd][data-open]");
    if (y > lastY && y > h * 3 && !menuOpen && !dropdownOpen && !header.contains(document.activeElement)) {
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
