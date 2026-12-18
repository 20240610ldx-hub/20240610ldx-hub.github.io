/**
 * 星图 — a circular star chart as a stone rubbing: circles, an off-centre ecliptic, 28 mansion
 * spokes, invented asterisms reserved in pale paper against rubbing ink. The chart is painted (a
 * generated image); the code turns it about the pole, slowly on its own, further with scroll, and
 * by hand with inertia. A dark veil at the centre keeps the title legible.
 */
import { loop, scrollProgress, still } from "./gl";

const SRC = "/fx/lab/stars.webp";
// the disc inside the 1024² image
const CX = 505.5, CY = 511.5, R = 498;

export async function mount(canvas: HTMLCanvasElement, host: HTMLElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const img = new Image();
  img.decoding = "async";
  img.src = SRC;
  await img.decode();

  let spin = 0, vel = 0, grab: number | null = null, clock = 0;
  const angleOf = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
  };
  canvas.addEventListener("pointerdown", (e) => {
    grab = angleOf(e);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (grab === null) return;
    const a = angleOf(e);
    let d = a - grab;
    d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
    spin += d;
    vel = d * 60;
    grab = a;
  });
  canvas.addEventListener("pointerup", () => (grab = null));

  const draw = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = Math.round(canvas.clientWidth * dpr), H = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const sp = scrollProgress(host);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#0b0b0c";
    ctx.fillRect(0, 0, W, H);
    const D = Math.max(Math.min(W, H) * 1.12, H * 0.8) * (1 + sp * 0.12);
    const k = D / (2 * R);
    ctx.imageSmoothingQuality = "high";
    ctx.translate(W / 2, H / 2);
    ctx.rotate(spin + clock * 0.012 + sp * 0.9);
    ctx.scale(k, k);
    // only the disc: the image's square corners are a different black
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, R + 3, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(img, -CX, -CY);
    ctx.restore();
    // the veil behind the title
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const v = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.min(W, H) * 0.42);
    v.addColorStop(0, "rgba(11,11,12,0.62)");
    v.addColorStop(0.6, "rgba(11,11,12,0.38)");
    v.addColorStop(1, "rgba(11,11,12,0)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  };
  if (still()) return draw();
  loop(host, (t, dt) => {
    clock += dt;
    if (grab === null) {
      spin += vel * dt;
      vel *= Math.exp(-2 * dt);
    }
    draw();
  });
}
