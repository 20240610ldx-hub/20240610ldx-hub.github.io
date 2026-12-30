/**
 * The magnifying glass that lies by the stones. Picked up, it shows the landscape under it as the
 * characters it could be set in, in one ink; and over the river it shows some words that are nowhere to be seen
 * without it, which are the way into the character landscape (views/AsciiView.astro).
 */
import { reader } from "./cells";
import type { Stage } from "./stage";

const ZOOM = 2.4;
const css = (c: ArrayLike<number>, i: number, a = 1) => `rgb(${[0, 1, 2].map((k) => Math.round(c[i * 3 + k] * 255)).join(" ")} / ${a})`;

export function loupe(pin: HTMLElement, st: Stage, family: string, sans: string, say: { name: string[]; go: string }, enter: (at: [number, number], r: number) => void, down: () => void) {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d")!, read = reader(family);
  canvas.className = "loupe";
  canvas.hidden = true;
  canvas.setAttribute("role", "button");
  canvas.setAttribute("aria-label", say.go);
  pin.append(canvas);
  let held = false, touch = false, near = false, D = 0, dpr = 1;
  const at = { x: 0, y: 0 }, to = { x: 0, y: 0 };
  /** room round the glass for its handle */
  const PAD = () => D * 0.42;

  const size = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    D = Math.max(168, Math.min(250, Math.min(innerWidth * 0.5, innerHeight * 0.32)));
    const w = D + PAD();
    [canvas.width, canvas.height] = [Math.round(w * dpr), Math.round(w * dpr)];
    canvas.style.width = canvas.style.height = `${w}px`;
  };
  const place = () => (canvas.style.transform = `translate(${(at.x - D / 2).toFixed(1)}px, ${(at.y - D / 2).toFixed(1)}px)`);

  const draw = () => {
    const s = st.sheet(), q = s.cell, r = D / 2, cx = Math.floor(at.x / q), cy = Math.floor(at.y / q), here = s.colours(Math.max(0, Math.min(s.C - 1, cx)), Math.max(0, Math.min(s.R - 1, cy)));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    // the handle and the rim, in the steps the picture itself is drawn in
    const p = Math.max(2, q / 4) * 2, ink = css(here, 9), light = css(here, 10);
    const step = (test: (x: number, y: number) => boolean) => {
      for (let y = 0; y < D + PAD(); y += p) for (let x = 0; x < D + PAD(); x += p) if (test(x + p / 2 - r, y + p / 2 - r)) g.fillRect(x, y, p + 0.4, p + 0.4);
    };
    const along = (x: number, y: number) => (x + y) / Math.SQRT2, off = (x: number, y: number) => Math.abs(x - y) / Math.SQRT2;
    g.fillStyle = light;
    step((x, y) => along(x, y) > r - 4 && along(x, y) < r + PAD() * 1.06 && off(x, y) < p * 2.6);
    g.fillStyle = ink;
    step((x, y) => along(x, y) > r - 4 && along(x, y) < r + PAD() * 1.02 && off(x, y) < p * 1.7);
    g.save();
    g.beginPath();
    g.arc(r, r, r - p, 0, 7);
    g.fillStyle = css(here, 0);
    g.fill();
    g.clip();
    // the cells round the middle, enlarged about it
    const k = q * ZOOM, n = Math.ceil(r / k) + 1;
    g.font = `600 ${k * 1.3}px ${family}`;
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    const [hx, hy] = st.hidden(), box = [hx - 4.2 * q, hy - 2 * q, hx + 4.2 * q, hy + 2.6 * q];
    const X = (x: number) => r + (x - at.x) * ZOOM, Y = (y: number) => r + (y - at.y) * ZOOM;
    for (let y = cy - n; y <= cy + n; y++)
      for (let x = cx - n; x <= cx + n; x++) {
        const mx = (x + 0.5) * q, my = (y + 0.5) * q;
        if (mx > box[0] && mx < box[2] && my > box[1] && my < box[3]) continue;
        const c = read(s, x, y);
        if (!c) continue;
        const own = s.colours(x, y), u = X(x * q), v = Y(y * q);
        g.fillStyle = css(own, 9, c.a);
        if (c.c === "█") {
          g.fillRect(u, v, k + 0.5, k + 0.5);
          if (!c.cut) continue;
          g.fillStyle = css(own, 0);
          g.fillText(c.cut, u + k / 2, v + k * 0.97);
        } else g.fillText(c.c, u + k / 2, v + k * 0.97);
      }
    // the words on the water
    const w = X(hx), z = Y(hy);
    if (Math.hypot(w - r, z - r) < r * 2) {
      g.fillStyle = css(here, 12);
      const big = say.name.length > 1 ? k * 1.12 : k * 1.72, lines = say.name;
      g.font = `700 ${big}px ${sans}`;
      lines.forEach((l, i) => g.fillText(l, w, z + big * (0.32 + (i - (lines.length - 1) / 2) * 1.08)));
      g.fillStyle = css(here, 9);
      g.font = `600 ${Math.max(13, k * 0.56)}px ${sans}`;
      g.fillText(say.go, w, z + big * (0.32 + (lines.length - 1) * 0.54) + k * 1.05);
    }
    g.restore();
    g.fillStyle = light;
    step((x, y) => Math.abs(Math.hypot(x, y) - r + p * 1.5) < p * 1.45);
    g.fillStyle = ink;
    step((x, y) => Math.abs(Math.hypot(x, y) - r + p * 1.4) < p * 0.95);
    near = Math.hypot(at.x - hx, at.y - hy) < 6 * q;
    canvas.toggleAttribute("data-near", near);
  };

  /** follows at once under a mouse, and glides when it moves by itself */
  let drift = 0;
  const tick = (dt: number) => {
    if (!held) return;
    const f = 1 - Math.exp(-dt * (drift ? 3.2 : 26));
    at.x += (to.x - at.x) * f;
    at.y += (to.y - at.y) * f;
    if (drift && Math.hypot(to.x - at.x, to.y - at.y) < 2) drift = 0;
    place();
    draw();
  };
  const move = (x: number, y: number) => {
    drift = 0;
    [to.x, to.y] = [x, y];
  };
  const put = () => {
    if (!held) return;
    held = near = false;
    canvas.hidden = true;
    st.state.taken = false;
    delete pin.dataset.held;
    down();
  };
  let grip: [number, number] | null = null, slid = 0;
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    const b = pin.getBoundingClientRect();
    grip = [to.x - (e.clientX - b.left), to.y - (e.clientY - b.top)];
    slid = 0;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!grip) return;
    const b = pin.getBoundingClientRect(), x = e.clientX - b.left + grip[0], y = e.clientY - b.top + grip[1];
    slid += Math.hypot(x - to.x, y - to.y);
    move(Math.max(0, Math.min(b.width, x)), Math.max(0, Math.min(b.height, y)));
  });
  canvas.addEventListener("pointerup", () => {
    grip = null;
    if (slid < 8 && near) enter([at.x, at.y], D / 2);
  });
  addEventListener("resize", () => held && size());
  return {
    get held() {
      return held;
    },
    get near() {
      return near;
    },
    get at(): [number, number] {
      return [at.x, at.y];
    },
    get r() {
      return D / 2;
    },
    /** in the hand, at a point of the picture; a finger has to move it by itself, so it stays where it is put, and goes to the water of its own accord */
    take(x: number, y: number, finger: boolean) {
      size();
      [held, touch] = [true, finger];
      [at.x, at.y] = [to.x, to.y] = [x, y];
      canvas.hidden = false;
      canvas.toggleAttribute("data-finger", finger);
      st.state.taken = true;
      pin.dataset.held = "";
      if (finger) {
        const [hx, hy] = st.hidden();
        [to.x, to.y] = [hx, hy - 4];
        drift = 1;
      }
      place();
      draw();
    },
    read,
    put,
    move: (x: number, y: number) => !touch && move(x, y),
    tick,
  };
}
