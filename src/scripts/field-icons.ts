// Each sheet from tools/field_marks.py has 12 columns and 8 rows.
// The first frame doubles as the no-script and reduced-motion mark.
const COLS = 12, ROWS = 8;
const FRAME_MS = 1000 / 24;

export function initFieldIcons() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  for (const mark of document.querySelectorAll<HTMLElement>("[data-fi]")) {
    const host = mark.closest<HTMLElement>("[data-fi-host]");
    if (!host) continue;
    let frame = 0;
    let timer = 0;
    let inside = false;
    let focused = false;

    const paint = () => {
      const x = (frame % COLS) / (COLS - 1);
      const y = Math.floor(frame / COLS) / (ROWS - 1);
      mark.style.maskPosition = `${100 * x}% ${100 * y}%`;
    };
    const update = () => {
      clearInterval(timer);
      if (reduce.matches) {
        frame = 0;
        paint();
        return;
      }
      const forward = inside || focused;
      if (!forward && !frame) return;
      timer = window.setInterval(() => {
        frame = forward ? (frame + 1) % (COLS * ROWS) : frame - 1;
        paint();
        if (!forward && !frame) clearInterval(timer);
      }, FRAME_MS);
    };
    host.addEventListener("pointerenter", (event) => {
      inside = event.pointerType !== "touch";
      update();
    });
    host.addEventListener("pointerleave", () => {
      inside = false;
      update();
    });
    host.addEventListener("focusin", () => {
      focused = host.matches(":focus-visible");
      update();
    });
    host.addEventListener("focusout", () => {
      focused = false;
      update();
    });
    reduce.addEventListener("change", update);
  }
}
