/**
 * Sticky header behaviour, modelled on anthropic.com:
 *   1. the header adopts the theme (ivory / slate) of the block passing beneath it;
 *   2. it stays put — the reference never hides its header (measured 2026-12-19);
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

  let queued = false;

  // The folding letters need their natural widths to animate to and from.
  const measure = () =>
    header.querySelectorAll<HTMLElement>(".wordmark .fold").forEach((el) => {
      const track = el.querySelector<HTMLElement>(".fold-track");
      const w = track ? track.getBoundingClientRect().width : el.scrollWidth;
      if (w > 0) el.style.setProperty("--w", `${Math.ceil(w * 100) / 100}px`);
    });
  measure();
  // fonts.ready can settle before the wordmark's web font arrives; re-measure whenever a font
  // finishes loading (the fallback is ~2px narrower) and after resizes.
  document.fonts?.ready.then(measure);
  document.fonts?.addEventListener("loadingdone", measure);
  const wmEl = header.querySelector<HTMLElement>(".wordmark");
  if (wmEl && typeof ResizeObserver !== "undefined") new ResizeObserver(() => measure()).observe(wmEl);
  let resizeQueued = false;
  window.addEventListener("resize", () => {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(() => {
      resizeQueued = false;
      measure();
    });
  });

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

    const sticky = !header.classList.contains("unpinned") || document.documentElement.hasAttribute("data-focus");
    const wasCollapsed = header.hasAttribute("data-collapsed");
    const shouldCollapse = sticky && (wasCollapsed ? window.scrollY > 16 : window.scrollY > 44);
    if (shouldCollapse !== wasCollapsed) {
      if (shouldCollapse) header.dataset.collapsed = "";
      else delete header.dataset.collapsed;
    }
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
  update();
}
