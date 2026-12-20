/**
 * The research-field icons. The reference plays each team icon from a sprite sheet (a CSS mask
 * of 18 × 17 frames, stepped about every 42 ms while the card is hovered); here the frames are
 * drawn live instead: each icon is its line drawing (data/field-glyphs.ts) laid out as dots,
 * which flow into the field's second drawing and back, at the same 24 frames a second.
 * At rest, and with reduced motion, it shows the first drawing, still.
 */
import { GLYPHS } from "../data/field-glyphs";
import type { FieldId } from "../data/research";

const NS = "http://www.w3.org/2000/svg";
const N = 160;
const FPS = 24;
// one loop in frames: hold a, a → b, hold b, b → a
const HOLD_A = 4, MOVE = 14, HOLD_B = 10;
const LOOP = HOLD_A + MOVE + HOLD_B + MOVE;

type Pt = [number, number];
const cache = new Map<string, Pt[]>();

/** n points spread along the drawing's strokes, in stroke order */
function sample(inner: string, n: number): Pt[] {
  const hit = cache.get(inner);
  if (hit) return hit;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 32 32");
  svg.setAttribute("width", "32");
  svg.setAttribute("height", "32");
  svg.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden";
  svg.innerHTML = inner;
  document.body.append(svg);
  const els = Array.from(svg.querySelectorAll<SVGGeometryElement>("path,circle,rect,ellipse,line"));
  const lens = els.map((e) => e.getTotalLength());
  const total = lens.reduce((s, l) => s + l, 0) || 1;
  const pts: Pt[] = [];
  els.forEach((e, i) => {
    const k = Math.max(2, Math.round((n * lens[i]) / total));
    for (let j = 0; j < k; j++) {
      const p = e.getPointAtLength((lens[i] * (j + 0.5)) / k);
      pts.push([p.x, p.y]);
    }
  });
  svg.remove();
  // exactly n, picked evenly, so a and b pair dot for dot
  const out = Array.from({ length: n }, (_, i) => pts[Math.min(pts.length - 1, Math.floor((i * pts.length) / n))]);
  cache.set(inner, out);
  return out;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** how far towards b a dot is at frame f (dots start in a staggered wave along the stroke) */
function mix(f: number, i: number): number {
  const lag = (i / N) * 0.35;
  const along = (x: number) => Math.min(1, Math.max(0, (x - lag) / (1 - 0.35)));
  if (f < HOLD_A) return 0;
  if (f < HOLD_A + MOVE) return ease(along((f - HOLD_A + 1) / MOVE));
  if (f < HOLD_A + MOVE + HOLD_B) return 1;
  return 1 - ease(along((f - HOLD_A - MOVE - HOLD_B + 1) / MOVE));
}

export function initFieldIcons() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (const el of document.querySelectorAll<HTMLElement>("[data-fi]:not([data-fi-ready])")) {
    const id = el.dataset.fi as FieldId;
    const g = GLYPHS[id];
    if (!g) continue;
    const a = sample(g.a, N);
    const b = sample(g.b, N);
    const size = el.getBoundingClientRect().width || 40;
    const dpr = Math.min(3, devicePixelRatio || 1);
    const cv = document.createElement("canvas");
    cv.width = Math.round(size * dpr);
    cv.height = Math.round(size * dpr);
    cv.setAttribute("aria-hidden", "true");
    el.append(cv);
    el.dataset.fiReady = "";
    const ctx = cv.getContext("2d")!;
    const k = size / 32;
    const r = 0.95 * (size / 40);

    const draw = (f: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = getComputedStyle(el).color;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const m = mix(f, i);
        // a little sway while a dot is between drawings
        const s = Math.sin(m * Math.PI) * 0.6;
        const x = (a[i][0] + (b[i][0] - a[i][0]) * m + Math.sin(i * 1.7) * s) * k;
        const y = (a[i][1] + (b[i][1] - a[i][1]) * m + Math.cos(i * 2.3) * s) * k;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
    };
    let frame = 0;
    let hovered = false;
    let timer = 0;
    let last = 0;
    const step = (now: number) => {
      if (now - last >= 1000 / FPS) {
        last = now;
        frame = (frame + 1) % LOOP;
        draw(frame);
        // after the pointer leaves, the loop runs on to its rest frame, then stops
        if (!hovered && frame === 0) {
          timer = 0;
          return;
        }
      }
      timer = requestAnimationFrame(step);
    };
    const host = el.closest<HTMLElement>("[data-fi-host]") ?? el;
    const start = () => {
      hovered = true;
      if (reduce || timer) return;
      last = performance.now();
      timer = requestAnimationFrame(step);
    };
    const stop = () => {
      hovered = false;
      // still holding the first drawing: stop right here
      if (timer && frame < HOLD_A) {
        cancelAnimationFrame(timer);
        timer = 0;
        frame = 0;
        draw(0);
      }
    };
    host.addEventListener("pointerenter", start);
    host.addEventListener("pointerleave", stop);
    host.addEventListener("focusin", start);
    host.addEventListener("focusout", stop);
    draw(0);
    new MutationObserver(() => draw(frame)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  }
}
