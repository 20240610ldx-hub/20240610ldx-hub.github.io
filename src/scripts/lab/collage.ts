/**
 * 拼贴纵深视差 — cut-paper layers stacked at different depths. Each `[data-depth]` child moves by
 * pointer tilt, scroll and a slow idle float in proportion to its depth, so the flat collage opens
 * into a shallow stage. Pure transforms, no canvas.
 */
import { loop, scrollProgress, still } from "./gl";

export function mount(_canvas: unknown, host: HTMLElement) {
  const layers = [...host.querySelectorAll<HTMLElement>("[data-depth]")].map((el, i) => ({
    el,
    d: Number(el.dataset.depth) || 0,
    ph: i * 1.7,
  }));
  if (still()) return;
  const aim = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  host.addEventListener("pointermove", (e) => {
    const r = host.getBoundingClientRect();
    aim.x = (e.clientX - r.left) / r.width - 0.5;
    aim.y = (e.clientY - r.top) / r.height - 0.5;
  });
  host.addEventListener("pointerleave", () => ((aim.x = 0), (aim.y = 0)));
  loop(host, (t, dt) => {
    const k = Math.min(1, dt * 3.5);
    cur.x += (aim.x - cur.x) * k;
    cur.y += (aim.y - cur.y) * k;
    const s = scrollProgress(host) - 0.5;
    for (const { el, d, ph } of layers) {
      // near layers (d > 0) travel against the pointer, far ones (d < 0) with it
      const x = -cur.x * d * 46 + Math.sin(t * 0.35 + ph) * 4 * Math.abs(d);
      const y = -cur.y * d * 30 - s * d * 140 + Math.cos(t * 0.3 + ph) * 3 * Math.abs(d);
      const r = cur.x * d * 1.2;
      el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${r.toFixed(3)}deg)`;
    }
  });
}
