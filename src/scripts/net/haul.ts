/**
 * Hauling one net (components/net/Haul.astro). A patch of river with six floats on its rope, a year to
 * a float. The net under the float that is chosen comes up into the air with what 100 m² of it held,
 * and its line is written into the log. Everything shown is the published median of a year and a reach.
 */
import { YEARS, sizeOf, type Net, type Reach } from "../../data/forms/net";
import { frayed, lay, line, patch, rand, strands, type P } from "../../components/net/twine";
import { byAndBy, picture } from "./album";
import { BOX, KINDS } from "./fish";
import { floatX } from "./float";
import { floatAt, sinkerAt } from "./tackle";

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const out = (t: number) => 1 - (1 - t) ** 3;
const FILL: Record<Net, string> = { 540: "--n-540", 375: "--n-375", 400: "--n-400" };

export function initHaul(root: HTMLElement) {
  const rig = root.querySelector<HTMLElement>("[data-rig]")!, canvas = rig.querySelector("canvas")!, c = canvas.getContext("2d")!;
  const years = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-year]")), reaches = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-reach]"));
  const said = root.querySelector<HTMLElement>("[data-said]")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let W = 0, H = 0, dpr = 1, level = 0, top = 0, wide = 0, high = 0;
  let reach: Reach = "middle", up = -1, was: { reach: Reach; i: number } | null = null, t0 = 0;
  let water: HTMLCanvasElement, colour: Record<string, string> = {};

  const small = (w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) => {
    const e = document.createElement("canvas");
    e.width = w;
    e.height = h;
    paint(e.getContext("2d")!);
    return e;
  };
  const floats = [3, 4, 5, 6].map((s) => small(128, 64, (g) => (g.scale(0.5, 0.5), floatAt(g, 256, 128, s))));
  const sinkers = [9, 10, 11].map((s) => small(128, 64, (g) => (g.scale(0.5, 0.5), sinkerAt(g, 256, 128, s))));

  /** a net and its catch, once drawn, kept */
  interface Hung {
    w: number;
    twine: Path2D;
    head: Path2D;
    foot: Path2D;
    fish: { x: number; y: number; len: number; kind: number; tilt: number; k: number }[];
    ends: P[];
    low: P[];
  }
  const kept = new Map<string, Hung>();
  function hung(q: Reach, i: number): Hung {
    const key = `${q}${i}`, had = kept.get(key);
    if (had) return had;
    const y = YEARS[q][i], w = (wide * y.net) / 540, seed = i * 7 + (q === "lower" ? 90 : 3), r = rand(seed), p = patch(0, 0, w, high, high / 11, seed);
    const n = Math.round(y.fish * 10), at: P[] = [], len = sizeOf(y) * high * 0.054;
    const px = Math.min(0.32, (len * 0.52) / w), py = Math.min(0.24, (len * 0.25) / high);
    while (at.length < n) {
      let best: P = [0, 0], d = -1;
      for (let t = 0; t < 26; t++) {
        const s: P = [r(), r()], m = Math.min(9, ...at.map((a) => Math.hypot(a[0] - s[0], (a[1] - s[1]) * 1.5)));
        if (m > d) [best, d] = [s, m];
      }
      at.push(best);
    }
    const h: Hung = {
      w,
      twine: new Path2D(p.twine),
      head: new Path2D(p.head),
      foot: new Path2D(p.foot),
      ends: p.floats,
      low: p.sinkers,
      fish: at.map(([u, v], k) => ({ x: (px + u * (1 - 2 * px)) * w, y: (py + 0.03 + v * (0.94 - 2 * py)) * high, len, kind: Math.floor(r() * 5), tilt: (r() - 0.5) * 0.5, k: r() * 6 })),
    };
    kept.set(key, h);
    return h;
  }

  /** the river as a painted patch: flat bands, both ends and every edge left ragged by the brush */
  function paintWater() {
    const h = H - level + 3;
    water = small(Math.max(1, Math.round(W * dpr)), Math.max(1, Math.round(h * dpr)), (g) => {
      g.scale(dpr, dpr);
      const r = rand(77), bands = ["--w2", "--w3", "--w4"], at = [6, 0.3 * h, 0.66 * h];
      bands.forEach((b, n) => {
        g.fillStyle = colour[b];
        // each band is a few dozen passes of a flat brush, and no two begin or end at one place
        for (let y = at[n]; y < (at[n + 1] ?? h - 5); y += 3.4) {
          const deep = (y - at[0]) / h, a = 4 + 9 * r() + 11 * r() * r() + deep * deep * 30, b = 4 + 9 * r() + 11 * r() * r() + deep * deep * 30, t = 4.6 + r() * 1.6;
          g.beginPath();
          g.moveTo(a, y + t * 0.3);
          g.quadraticCurveTo(a + 7, y - 0.4, a + 24, y);
          g.lineTo(W - b - 30, y);
          g.quadraticCurveTo(W - b - 4, y + 0.4, W - b, y + t * (0.4 + r() * 0.3));
          g.quadraticCurveTo(W - b - 12, y + t, W - b - 34, y + t);
          g.lineTo(a + 20, y + t);
          g.quadraticCurveTo(a + 5, y + t, a, y + t * 0.3);
          g.fill();
        }
        if (n === 2)
          for (let i = 0; i < W / 34; i++) {
            const l = 50 + r() * W * 0.24, x = 40 + r() * (W - l - 80);
            g.fillRect(x, h - 6 + r() * 3.4, l, 1.4 + r() * 1.6);
          }
        for (let i = 0; i < 26 && n; i++) {
          const l = 40 + r() * W * 0.2, y = at[n] - 9 * r() * r() - 1;
          g.fillRect(20 + r() * (W - l - 40), y, l, 1 + r() * 1.6);
        }
      });
      g.strokeStyle = colour["--w1"];
      g.globalAlpha = 0.5;
      for (let i = 0; i < W / 26; i++) {
        const x = 24 + r() * (W - 90), y = 20 + r() * (h - 34), l = 12 + r() * 40;
        g.lineWidth = 0.8 + r();
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + l / 2, y - 3 + r() * 6, x + l, y);
        g.stroke();
      }
    });
  }
  const ripple = (x: number, sec: number) => level + 2.2 * Math.sin(x * 0.021 + sec * 0.9) + 1.2 * Math.sin(x * 0.053 - sec * 1.2);

  function net(q: Reach, i: number, y: number, swing: number, sec: number) {
    const h = hung(q, i), col = colour[FILL[YEARS[q][i].net]], x = (W - h.w) / 2;
    c.save();
    c.translate(W / 2, y);
    c.rotate(swing);
    c.translate(-W / 2, 0);
    // two hauling lines, from out of sight
    const line2 = c.createLinearGradient(0, -y, 0, -y + top);
    line2.addColorStop(0, `${col}00`);
    line2.addColorStop(0.75, col);
    c.strokeStyle = line2;
    c.lineWidth = 2;
    for (const u of [0.04, 0.96]) {
      c.beginPath();
      c.moveTo(x + h.w * u, 2);
      c.lineTo(W / 2 + (u - 0.5) * h.w * 0.72, -y - 60);
      c.stroke();
    }
    c.translate(x, 0);
    c.strokeStyle = col;
    c.lineWidth = 1.05;
    c.stroke(h.twine);
    for (const f of h.fish) {
      const pic = picture(KINDS[f.kind].id, PIC), z = f.len / 1000, kick = Math.sin(sec * 17 + f.k * 5) * 0.16 * Math.exp(-sec * 1.1);
      c.save();
      c.translate(f.x, f.y);
      c.rotate(f.tilt + kick);
      c.drawImage(pic, (BOX[0] - 430) * z, BOX[1] * z, BOX[2] * z, BOX[3] * z);
      c.restore();
    }
    c.globalAlpha = 0.5;
    c.stroke(h.twine);
    c.globalAlpha = 1;
    c.lineWidth = 3;
    c.stroke(h.head);
    c.lineWidth = 2.4;
    c.stroke(h.foot);
    const s = clamp(high / 300, 0.55, 1);
    h.ends.forEach(([a, b], k) => c.drawImage(floats[k % 4], a - 22 * s, b - 11 * s, 44 * s, 22 * s));
    h.low.forEach(([a, b], k) => c.drawImage(sinkers[k % 3], a - 15 * s, b - 6 * s, 30 * s, 15 * s));
    c.restore();
  }
  const PIC = innerWidth < 600 ? 256 : 384;
  let ready = 0;

  function draw(ms: number) {
    const sec = ms / 1000, at = still.matches ? 9 : (ms - t0) / 1000;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.imageSmoothingQuality = "high";
    c.clearRect(0, 0, W, H);
    if (ready === KINDS.length) {
      const gone = level + 26, sink = clamp(at / 0.75);
      if (was && sink < 1) net(was.reach, was.i, top + (gone - top) * sink * sink, 0, 9);
      if (up >= 0) {
        const t = clamp((at - (was ? 0.55 : 0.1)) / 1.5);
        if (t > 0) net(reach, up, gone + (top - gone) * out(t), still.matches ? 0 : 0.028 * Math.sin(at * 2.1) * Math.exp(-at * 0.55) + 0.004 * Math.sin(sec * 0.7), Math.max(0, at - 0.8));
        // water running off it
        if (!still.matches && at > 0.9 && at < 3.6) {
          const w = hung(reach, up).w, r = rand(up * 13 + 5), foot = gone + (top - gone) * out(t) + high;
          c.fillStyle = colour["--w3"];
          for (let k = 0; k < 34; k++) {
            const x = (W - w) / 2 + r() * w, s0 = 0.9 + r() * 1.9, d = at - s0, y = foot + 260 * d * d;
            if (d > 0 && y < level) c.fillRect(x, y, 1.6, 5 + d * 12);
          }
        }
      }
    }
    // the river lies over whatever is still under it
    c.save();
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) c.lineTo(x, ripple(x, sec));
    c.lineTo(W, H);
    c.clip();
    c.globalAlpha = 0.93;
    c.drawImage(water, 0, level - 8, W, H - level + 3);
    c.restore();
    c.strokeStyle = colour["--waterline"];
    c.lineWidth = 1.6;
    c.beginPath();
    for (let x = 12; x <= W - 12; x += 8) x === 12 ? c.moveTo(x, ripple(x, sec)) : c.lineTo(x, ripple(x, sec));
    c.stroke();
    // the rope of six floats, cut where the net was changed
    const ys = YEARS[reach], X = (i: number) => floatX(i) * W, Y = (x: number) => ripple(x, sec) - 1;
    ys.forEach((y, i) => {
      const col = colour[FILL[y.net]], next = ys[i + 1]?.net === y.net, prev = ys[i - 1]?.net === y.net, x = X(i), pts: P[] = [];
      c.strokeStyle = col;
      c.lineWidth = 3;
      c.lineCap = "round";
      if (next) {
        for (let k = 0; k <= 8; k++) {
          const u = x + ((X(i + 1) - x) * k) / 8;
          pts.push([u, Y(u) + 3 * Math.sin((k / 8) * Math.PI)]);
        }
        c.stroke(new Path2D(line(pts)));
        c.strokeStyle = colour["--ground"];
        c.lineWidth = 0.8;
        c.stroke(new Path2D(strands(pts, 2.6)));
      }
      for (const [is, way] of [[next, 1], [prev, -1]] as const)
        if (!is && (way > 0 ? i < ys.length - 1 : i > 0)) {
          const s = W < 500 ? 27 : 41, u = x + way * s, f = frayed([u, Y(u)], way, i + 40, 0.9);
          c.strokeStyle = col;
          c.lineWidth = 3;
          c.stroke(new Path2D(line(lay([[x, Y(x)], [u, Y(u)], ...f.cord], i + 3, 0.4))));
          c.lineWidth = 1.1;
          c.stroke(new Path2D(f.ends));
        }
    });
    ys.forEach((_, i) => {
      const x = X(i), lift = i === up ? 5 : 0, s = W < 500 ? 0.62 : 1;
      c.save();
      c.translate(x, Y(x) - lift);
      c.rotate(0.06 * Math.sin(sec * 1.1 + i * 2));
      c.drawImage(floats[i % 4], -32 * s, -15 * s, 64 * s, 32 * s);
      c.restore();
    });
  }

  let raf = 0, seen = false;
  const frame = (ms: number) => {
    raf = 0;
    if (!seen || document.hidden) return;
    draw(ms);
    raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (!W) return;
    if (still.matches) return draw(9000);
    if (!raf && seen) raf = requestAnimationFrame(frame);
  };
  function measure() {
    const r = rig.getBoundingClientRect();
    if (!r.width) return;
    W = r.width;
    H = r.height;
    dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    level = H * 0.79;
    top = W < 500 ? 26 : 40;
    high = level - top - (W < 500 ? 34 : 46);
    wide = Math.min(W * 0.92, high * 1.72);
    kept.clear();
    paintWater();
  }
  function paint() {
    const cs = getComputedStyle(root);
    colour = Object.fromEntries(["--ground", "--w1", "--w2", "--w3", "--w4", "--waterline", ...Object.values(FILL)].map((k) => [k, cs.getPropertyValue(k).trim()]));
    if (W) paintWater();
  }

  function show() {
    reaches.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.reach === reach)));
    years.forEach((b, i) => b.setAttribute("aria-pressed", String(i === up)));
    root.querySelectorAll<HTMLElement>("[data-log]").forEach((e) => (e.hidden = e.dataset.log !== reach));
    root.querySelectorAll<HTMLElement>("[data-row]").forEach((e) => {
      const on = e.dataset.row === `${reach}-${up}`;
      e.toggleAttribute("data-now", on);
      if (on) e.setAttribute("data-in", "");
    });
    root.querySelectorAll<HTMLElement>("[data-tell]").forEach((e) => (e.hidden = e.dataset.tell !== `${reach}-${up}`));
  }
  function haul(i: number, to: Reach = reach) {
    if (i === up && to === reach) return;
    was = up >= 0 ? { reach, i: up } : null;
    reach = to;
    up = i;
    t0 = performance.now();
    show();
    said.textContent = root.querySelector(`[data-tell="${reach}-${up}"]`)?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    wake();
  }
  years.forEach((b, i) => b.addEventListener("click", () => haul(i)));
  reaches.forEach((b) => b.addEventListener("click", () => haul(Math.max(0, up), b.dataset.reach as Reach)));

  root.setAttribute("data-live", "");
  paint();
  measure();
  show();
  let begun = false;
  new IntersectionObserver(
    ([e]) => {
      seen = e.isIntersecting;
      if (seen && !begun) {
        begun = true;
        byAndBy(
          KINDS.map((k) => () => {
            picture(k.id, PIC);
            if (++ready === KINDS.length) haul(0);
          }),
        );
      }
      if (seen) wake();
    },
    { rootMargin: "80px" },
  ).observe(rig);
  new ResizeObserver(() => {
    measure();
    wake();
  }).observe(rig);
  document.addEventListener("visibilitychange", wake);
  new MutationObserver(() => {
    paint();
    wake();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
}
