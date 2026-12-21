// Each sheet from tools/field_marks.py has 18 columns and 17 rows.
// The first frame doubles as the no-script and reduced-motion mark.
const COLS = 18, ROWS = 17;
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
      cancelAnimationFrame(timer);
      if (reduce.matches) {
        frame = 0;
        paint();
        return;
      }
      const forward = inside || focused;
      if (!forward && !frame) return;
      const start = performance.now();
      const initial = frame;
      const tick = (now: number) => {
        const steps = Math.floor(Math.max(0, now - start) / FRAME_MS) + 1;
        const next = forward ? (initial + steps) % (COLS * ROWS) : Math.max(0, initial - steps);
        if (frame !== next) {
          frame = next;
          paint();
        }
        if (forward || frame) timer = requestAnimationFrame(tick);
      };
      tick(start);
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
