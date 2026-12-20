/**
 * Stippled scenes in the theme's inks (scripts/scenes.ts): beside each finding's heading on the
 * analysis page, after the reference's (people on coin stacks, drawn in dots beside "01 Globally,
 * the top ask…"), and as a study's cover in lists. Each box is painted when it comes near the
 * screen, and again whenever its size changes — a gallery view that was hidden, a resized window —
 * or the theme does. Safe to call more than once: a box is only ever taken up once.
 */
import { scene, type Inks } from "./scenes";

const INKS: Inks = { ink: 0, soft: 1, olive: 2, sky: 3, fig: 4, clay: 5, kraft: 6, heather: 7 };
const taken = new WeakSet<Element>();
let count = 0;

function paint(el: HTMLElement, w: number, h: number) {
  let cv = el.querySelector("canvas");
  if (!cv) {
    cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    el.append(cv);
  }
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(w * dpr);
  cv.height = Math.round(h * dpr);
  const g = cv.getContext("2d");
  if (!g) return;
  const cs = getComputedStyle(el);
  const v = (n: string, f: string) => cs.getPropertyValue(n).trim() || f;
  const pal = [v("--fg-1", "#141413"), v("--fg-3", "#87867f"), v("--olive", "#788c5d"), v("--sky", "#6a9bcc"), v("--fig", "#c46686"), v("--clay", "#d97757"), v("--t-kraft", "#c99a6b"), v("--t-heather", "#8f8db5")];
  const n = Math.round(Math.min(3200, (w * h) / 26));
  const { dots } = scene(el.dataset.art!, n, INKS, Number(el.dataset.seed ?? 17));
  // past the cap the grain gets coarser, so the dots grow with it (1 up to the cap)
  const grow = Math.sqrt((w * h) / 26 / n);
  if (dots.length === 0) return;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const d of dots) {
    x0 = Math.min(x0, d.x);
    x1 = Math.max(x1, d.x);
    y0 = Math.min(y0, d.y);
    y1 = Math.max(y1, d.y);
  }
  const pad = 8;
  const kk = Math.min((w - pad * 2) / (x1 - x0), (h - pad * 2) / (y1 - y0));
  const ox = (w - (x1 - x0) * kk) / 2 - x0 * kk;
  const oy = (h - (y1 - y0) * kk) / 2 - y0 * kk;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const buckets = new Map<number, Path2D>();
  for (const d of dots) {
    const key = d.c * 32 + Math.round(Math.max(0, Math.min(1, d.a)) * 31);
    let p = buckets.get(key);
    if (!p) buckets.set(key, (p = new Path2D()));
    const x = ox + d.x * kk, y = oy + d.y * kk, rr = d.r * 0.82 * grow;
    p.moveTo(x + rr, y);
    p.arc(x, y, rr, 0, Math.PI * 2);
  }
  for (const [key, p] of buckets) {
    g.globalAlpha = (key % 32) / 31;
    g.fillStyle = pal[Math.floor(key / 32)] ?? pal[0];
    g.fill(p);
  }
  el.dataset.painted = "";
}

export function initArt() {
  const els = Array.from(document.querySelectorAll<HTMLElement>("[data-art]")).filter((el) => !taken.has(el));
  if (els.length === 0) return;
  for (const el of els) {
    taken.add(el);
    // boxes without their own seed get one by order, as before
    if (el.dataset.seed === undefined) el.dataset.seed = String(17 + count);
    count++;
  }
  const near = new Set<HTMLElement>();
  const drawn = new WeakMap<HTMLElement, string>();
  const update = (el: HTMLElement, force = false) => {
    if (!near.has(el)) return;
    const r = el.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    const size = `${Math.round(r.width)}×${Math.round(r.height)}`;
    if (!force && drawn.get(el) === size) return;
    drawn.set(el, size);
    paint(el, r.width, r.height);
  };
  const io = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        near.add(e.target as HTMLElement);
        update(e.target as HTMLElement);
      }
    },
    { rootMargin: "300px 0px" },
  );
  let t = 0;
  const ro = new ResizeObserver((es) => {
    window.clearTimeout(t);
    const changed = es.map((e) => e.target as HTMLElement);
    t = window.setTimeout(() => changed.forEach((el) => update(el)), 120);
  });
  for (const el of els) {
    io.observe(el);
    ro.observe(el);
  }
  new MutationObserver(() => near.forEach((el) => update(el, true))).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
}
