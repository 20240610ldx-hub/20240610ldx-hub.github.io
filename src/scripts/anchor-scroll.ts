/**
 * Same-page anchor links glide to their target instead of jumping, as on the reference
 * site: a quick start that settles slowly, cubic-bezier(0.4, 0, 0, 1), about half a
 * millisecond per pixel, never longer than 1.2 s. The landing spot honours scroll-padding-top
 * on <html> and scroll-margin-top on the target, so a heading stops exactly where a plain
 * jump would put it. A wheel, touch or key press hands control straight back to the reader.
 */
const P1 = [0.4, 0] as const;
const P2 = [0, 1] as const;
const MS_PER_PX = 0.5;
const MIN_MS = 300;
const MAX_MS = 1200;

const coord = (u: number, a: number, b: number) => 3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u * u * b + u ** 3;

/** y on the curve at progress x (0..1); x(u) is monotonic, so bisection is enough. */
function ease(x: number) {
  let lo = 0;
  let hi = 1;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2;
    if (coord(mid, P1[0], P2[0]) < x) lo = mid;
    else hi = mid;
  }
  return coord((lo + hi) / 2, P1[1], P2[1]);
}

function landing(el: Element) {
  const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const y = el.getBoundingClientRect().top + scrollY - pad - margin;
  const max = document.documentElement.scrollHeight - innerHeight;
  return Math.max(0, Math.min(Math.round(y), max));
}

let stop: (() => void) | null = null;

function glide(to: number, done: () => void) {
  stop?.();
  const from = scrollY;
  const dist = to - from;
  if (Math.abs(dist) < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    scrollTo(0, to);
    done();
    return;
  }
  const dur = Math.min(MAX_MS, Math.max(MIN_MS, Math.abs(dist) * MS_PER_PX));
  let start = 0;
  let raf = 0;
  const cancel = () => stop?.();
  const events = ["wheel", "touchstart", "keydown", "mousedown"] as const;
  stop = () => {
    cancelAnimationFrame(raf);
    for (const ev of events) removeEventListener(ev, cancel);
    stop = null;
  };
  for (const ev of events) addEventListener(ev, cancel, { passive: true });
  const step = (now: number) => {
    if (!start) start = now;
    const t = Math.min(1, (now - start) / dur);
    scrollTo(0, from + dist * ease(t));
    if (t < 1) raf = requestAnimationFrame(step);
    else {
      stop?.();
      done();
    }
  };
  raf = requestAnimationFrame(step);
}

export function initAnchorScroll() {
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest?.<HTMLAnchorElement>("a[href^='#']");
    if (!a || a.target || a.hasAttribute("download")) return;
    const id = decodeURIComponent(a.hash.slice(1));
    const el = id ? document.getElementById(id) : null;
    if (!el) return;
    e.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, "", a.hash);
    glide(landing(el), () => {
      // move focus with the eye, so Tab continues from the section just reached
      if (!el.matches("a[href], button, input, select, textarea, [tabindex]")) el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
    });
  });
}
