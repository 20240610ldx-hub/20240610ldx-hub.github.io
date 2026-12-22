/**
 * Stippled scenes in the theme's inks (scripts/scenes.ts): beside each finding's heading on the
 * analysis page, after the reference's (people on coin stacks, drawn in dots beside "01 Globally,
 * the top ask…"), and as a study's cover in lists. Each box is painted when it comes near the
 * screen, and again whenever its size changes — a gallery view that was hidden, a resized window —
 * or the theme does. Safe to call more than once: a box is only ever taken up once.
 *
 * With `data-assemble` a scene comes together as its heading scrolls up the window and loosens
 * again on the way back: every dot has its own way in and its own moment, and the whole follows
 * the scroll a little late (18% of the way per frame, as the reference's do).
 */
import { scene, type Inks } from "./scenes";

const INKS: Inks = { ink: 0, soft: 1, olive: 2, sky: 3, fig: 4, clay: 5, kraft: 6, heather: 7 };
const taken = new WeakSet<Element>();
let count = 0;

interface Drawing {
  w: number;
  h: number;
  dpr: number;
  pal: string[];
  /** x, y, radius, and colour × 32 + alpha step */
  at: Float32Array;
  /** where a dot comes from, relative, and when it starts */
  way: Float32Array;
}
const drawings = new WeakMap<HTMLElement, Drawing>();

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
  // beside a heading a scene stands alone on the page: more grain, and darker
  const alone = el.dataset.assemble !== undefined, per = alone ? 17 : 26;
  const n = Math.round(Math.min(alone ? 5200 : 3200, (w * h) / per));
  const { dots } = scene(el.dataset.art!, n, INKS, Number(el.dataset.seed ?? 17));
  // past the cap the grain gets coarser, so the dots grow with it (1 up to the cap)
  const grow = Math.sqrt((w * h) / per / n);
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
  const at = new Float32Array(dots.length * 4), way = new Float32Array(dots.length * 3);
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  dots.forEach((d, i) => {
    const x = ox + d.x * kk, y = oy + d.y * kk;
    at.set([x, y, d.r * 0.82 * grow, d.c * 32 + Math.round(Math.max(0, Math.min(1, d.a)) ** (alone ? 0.62 : 1) * 31)], i * 4);
    const turn = rand() * 6.283, far = 26 + 74 * rand();
    way.set([Math.cos(turn) * far + w * 0.06, Math.sin(turn) * far * 0.7 + 22, 0.5 * (0.65 * (x / w) + 0.35 * rand())], i * 3);
  });
  drawings.set(el, { w, h, dpr, pal, at, way });
  draw(el, el.dataset.assemble === undefined ? 1 : stage(el));
  el.dataset.painted = "";
}

/** how far along a scene is by where its middle stands in the window: 0 near the foot, 1 at two fifths */
export const stage = (el: HTMLElement) => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return 1;
  const r = el.getBoundingClientRect();
  return Math.min(1, Math.max(0, (innerHeight * 0.96 - (r.top + r.height / 2)) / (innerHeight * 0.56)));
};

function draw(el: HTMLElement, p: number) {
  const D = drawings.get(el), g = el.querySelector("canvas")?.getContext("2d");
  if (!D || !g) return;
  const { w, h, dpr, pal, at, way } = D;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const buckets = new Map<number, Path2D>();
  for (let i = 0; i < at.length / 4; i++) {
    let x = at[i * 4], y = at[i * 4 + 1], key = at[i * 4 + 3];
    const rr = at[i * 4 + 2];
    if (p < 1) {
      const t = Math.min(1, Math.max(0, (p - way[i * 3 + 2]) / 0.5)), e = 1 - (1 - t) ** 3;
      if (e <= 0) continue;
      x += way[i * 3] * (1 - e);
      y += way[i * 3 + 1] * (1 - e);
      const step = key % 32;
      key = key - step + Math.round(step * Math.min(1, e * 1.3));
    }
    let q = buckets.get(key);
    if (!q) buckets.set(key, (q = new Path2D()));
    q.moveTo(x + rr, y);
    q.arc(x, y, rr, 0, Math.PI * 2);
  }
  for (const [key, p] of buckets) {
    g.globalAlpha = (key % 32) / 31;
    g.fillStyle = pal[Math.floor(key / 32)] ?? pal[0];
    g.fill(p);
  }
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
  // the ones that come together with the scroll
  const live = els.filter((el) => el.dataset.assemble !== undefined);
  if (live.length && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const now = new Map<HTMLElement, number>();
    let raf = 0;
    const frame = () => {
      raf = 0;
      let busy = false;
      for (const el of live) {
        if (!drawings.has(el)) continue;
        const goal = stage(el), was = now.get(el) ?? goal;
        if (now.has(el) && Math.abs(goal - was) < 0.002) continue;
        const p = Math.abs(goal - was) < 0.004 ? goal : was + (goal - was) * 0.18;
        now.set(el, p);
        const r = el.getBoundingClientRect();
        if (r.bottom > -60 && r.top < innerHeight + 60) draw(el, p);
        if (p !== goal) busy = true;
      }
      if (busy) raf = requestAnimationFrame(frame);
    };
    addEventListener("scroll", () => void (raf ||= requestAnimationFrame(frame)), { passive: true });
  }
  new MutationObserver(() => near.forEach((el) => update(el, true))).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
}
