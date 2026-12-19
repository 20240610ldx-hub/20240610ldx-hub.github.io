/**
 * Light / dark. The site opens light; the header button writes html[data-mode="dark"] and
 * remembers it (an inline script in Base.astro applies it before first paint).
 *
 * The switch is a View Transition: the old page holds still while the new one opens as a
 * circle from the button, its edge blurred at first and sharpening as it grows. Transitions
 * on individual elements are paused for that moment so the new snapshot is already settled.
 */
const KEY = "mode";

export function initMode() {
  const root = document.documentElement;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

  const sync = () => {
    const dark = root.dataset.mode === "dark";
    for (const b of document.querySelectorAll<HTMLElement>("[data-mode-toggle]")) {
      const label = (dark ? b.dataset.toLight : b.dataset.toDark) ?? "";
      b.setAttribute("aria-label", label);
      b.dataset.tooltip = label;
    }
    meta?.setAttribute("content", dark ? "#21201e" : "#faf9f5");
  };

  const apply = (dark: boolean) => {
    if (dark) root.dataset.mode = "dark";
    else delete root.dataset.mode;
    try {
      localStorage.setItem(KEY, dark ? "dark" : "light");
    } catch {
      /* private mode: the choice lasts for this page only */
    }
    sync();
  };

  document.addEventListener("click", (e) => {
    const btn = (e.target as Element | null)?.closest<HTMLElement>("[data-mode-toggle]");
    if (!btn) return;
    const next = root.dataset.mode !== "dark";
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || typeof document.startViewTransition !== "function") {
      apply(next);
      return;
    }
    const r = btn.getBoundingClientRect();
    root.style.setProperty("--mode-origin", `${r.left + r.width / 2}px ${r.top + r.height / 2}px`);
    root.dataset.modeSwitch = "";
    const done = () => {
      delete root.dataset.modeSwitch;
      root.style.removeProperty("--mode-origin");
    };
    try {
      document.startViewTransition(() => apply(next)).finished.finally(done);
    } catch {
      done();
      apply(next);
    }
  });

  sync();
}
