/**
 * The one move each study's plate makes (components/home/), once, as it comes into view: the scan
 * crosses the town, the roads run out from the county seat, the cards go to their piles, the leaves
 * come down. Without motion, or without this script, every plate already shows its last state. The
 * scan's line stays in the reader's hand afterwards.
 */
import { SLOTS, sceneDots, type SceneDots } from "../../scripts/grains";

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** `wait` now and `go` once a good part of `el` is on screen; what is on screen already just stands */
function once(el: HTMLElement, wait: () => void, go: () => void) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || el.getBoundingClientRect().top < innerHeight * 0.7) return;
  wait();
  const io = new IntersectionObserver(
    (es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      io.disconnect();
      go();
    },
    { rootMargin: "0px 0px -30% 0px" },
  );
  io.observe(el);
}

function scan(el: HTMLElement) {
  const line = el.querySelector<HTMLInputElement>("input")!;
  const rest = Number(line.value) / 100;
  let raf = 0;
  const put = (p: number) => el.style.setProperty("--p", p.toFixed(4));
  line.addEventListener("input", () => {
    cancelAnimationFrame(raf);
    put(Number(line.value) / 100);
  });
  once(
    el,
    () => put(-0.1),
    () => {
      const t0 = performance.now();
      const step = (now: number) => {
        const t = clamp01((now - t0) / 2400);
        put(-0.1 + (rest + 0.1) * (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2));
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    },
  );
}

/** a stippled scene: its dots as the study's own files have them, painted on a plain canvas */
function tree(el: HTMLElement) {
  const cv = el.querySelector("canvas")!;
  const [x0, y0, x1, y1] = el.dataset.box!.split(",").map(Number);
  const PAD = 6;
  let dots: SceneDots | null = null;
  /** 1 when every leaf lies where it fell */
  let at = 1;
  const paint = () => {
    const w = el.clientWidth, h = el.clientHeight, g = cv.getContext("2d");
    if (!dots || !w || !h || !g) return;
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (cv.width !== W || cv.height !== H) [cv.width, cv.height] = [W, H];
    const k = Math.min((w - PAD * 2) / (x1 - x0), (h - PAD * 2) / (y1 - y0));
    const ox = (w - (x1 - x0) * k) / 2 - x0 * k, oy = h - PAD - y1 * k;
    // the dot's size on the study's page (scripts/field.ts)
    const r = 0.95 * Math.min(1.25, Math.max(0.72, k / (w < 460 ? 0.6 : 1)));
    const cs = getComputedStyle(el), ink = SLOTS.map((s) => cs.getPropertyValue(s).trim());
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    // dots of one colour and strength go down together
    const lots = new Map<number, Path2D>();
    for (let i = 0; i < dots.n; i++) {
      let x = dots.x[i], y = dots.y[i];
      if (at < 1 && dots.c[i] === 3) {
        // neighbours belong to one leaf and come down as one, swaying
        const q = ((Math.floor(x / 15) * 73 + Math.floor(y / 15) * 151) * 0.61803) % 1;
        const u = 1 - clamp01(at * 1.7 - q * 0.7);
        if (u >= 1) continue;
        y -= u * u * Math.min(260, y - 170);
        x += Math.sin(u * 7 + q * 6) * 16 * u;
      }
      const key = dots.c[i] * 16 + (dots.a[i] >> 4);
      let p = lots.get(key);
      if (!p) lots.set(key, (p = new Path2D()));
      const X = ox + x * k, Y = oy + y * k;
      p.moveTo(X + r, Y);
      p.arc(X, Y, r, 0, Math.PI * 2);
    }
    for (const [key, p] of lots) {
      g.globalAlpha = ((key % 16) + 0.5) / 16;
      g.fillStyle = ink[key >> 4];
      g.fill(p);
    }
  };
  // the dots are fetched when the plate is near
  const near = new IntersectionObserver(
    (es) => {
      if (!es.some((e) => e.isIntersecting)) return;
      near.disconnect();
      sceneDots(el.dataset.tree!, el.clientWidth < 460 ? "sm" : "lg").then(
        (d) => {
          dots = d;
          paint();
        },
        () => {}, // the labels and the text stand without the picture
      );
    },
    { rootMargin: "500px 0px" },
  );
  near.observe(el);
  once(
    el,
    () => (at = 0),
    () => {
      let t0 = 0;
      const step = (now: number) => {
        if (dots) {
          t0 ||= now;
          at = clamp01((now - t0) / 2400);
          paint();
        }
        if (at < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
  );
  new ResizeObserver(paint).observe(el);
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
}

const taken = new WeakSet<Element>();
export function initPlates() {
  for (const el of document.querySelectorAll<HTMLElement>("[data-plate]")) {
    if (taken.has(el)) continue;
    taken.add(el);
    if (el.dataset.plate === "scan") scan(el);
    else if (el.dataset.plate === "tree") tree(el);
    else once(el, () => (el.dataset.wait = ""), () => delete el.dataset.wait);
  }
}
