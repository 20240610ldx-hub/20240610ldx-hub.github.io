// Each sheet from tools/field_marks.py has 18 columns and 17 rows.
// The first second of still frames gives the sheet time to load on intent.
const COLS = 18, ROWS = 17;
const FPS = 24;
const FRAME_MS = 1000 / FPS;

export function initFieldIcons() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  for (const mark of document.querySelectorAll<HTMLElement>("[data-fi]")) {
    const host = mark.closest<HTMLElement>("[data-fi-host]");
    if (!host) continue;
    let frame = 0;
    let timer = 0;
    let pending = 0;
    const sheet = new Image();
    sheet.crossOrigin = "anonymous"; // Match the CSS mask request.
    let ready = false;
    let entered = 0;
    let inside = false;
    let focused = false;

    const paint = () => {
      const x = (frame % COLS) / (COLS - 1);
      const y = Math.floor(frame / COLS) / (ROWS - 1);
      mark.style.maskPosition = `${100 * x}% ${100 * y}%`;
    };
    const update = () => {
      window.clearTimeout(pending);
      cancelAnimationFrame(timer);
      const forward = inside || focused;
      if (reduce.matches || (!forward && frame <= FPS)) {
        entered = 0;
        frame = 0;
        paint();
        return;
      }
      const now = performance.now();
      if (!ready) {
        // A passing pointer should not download a whole carousel of animations.
        entered = now;
        if (!sheet.src) pending = window.setTimeout(() => { sheet.src = mark.dataset.fi!; }, 160);
        return;
      }
      // Count download time toward the hold, but never skip the opening gesture.
      const start = forward && entered ? Math.max(entered, now - 1000) : now;
      entered = 0;
      const initial = frame;
      const tick = (now: number) => {
        const steps = Math.floor(Math.max(0, now - start) / FRAME_MS);
        const rewind = initial - steps;
        const next = forward ? (initial + steps) % (COLS * ROWS) : rewind > FPS ? rewind : 0;
        if (frame !== next) {
          frame = next;
          paint();
        }
        if (forward || frame) timer = requestAnimationFrame(tick);
      };
      tick(start);
    };
    sheet.onload = () => {
      mark.style.maskImage = `url("${sheet.src}")`;
      mark.style.maskSize = `${COLS * 100}% ${ROWS * 100}%`;
      ready = true;
      update();
    };
    sheet.onerror = () => sheet.removeAttribute("src");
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
