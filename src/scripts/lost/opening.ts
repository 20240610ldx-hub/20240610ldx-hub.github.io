/**
 * The opening: a tag on one roll; the whole Han library; two counts that bring the rolls down slip by slip;
 * the almanacs' empty shelves; what came back out of the ground; and the same wall filled with web pages.
 */
import { clamp01, cssVar, runOpening, type Stage } from "../opening";
import type { V3 } from "../gl";
import { CH, CW, layout, type Layout } from "./layout";
import { Scene, type Atlas, type Look } from "./scene";

interface Data {
  /** title, category, status, held in 656, note, division */
  rows: [string, string, string, number, string, number][];
  atlas: Atlas;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const span = (at: number, a: number, b: number) => clamp01((at - a) / (b - a));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** when each part of the story happens, in places of the scroll */
const T1: [number, number] = [2.12, 2.9], T2: [number, number] = [3.08, 3.44], RISE: [number, number] = [5.18, 5.85], WEB: [number, number] = [6.0, 6.36], DEAD: [number, number] = [6.3, 6.7], SPLIT: [number, number] = [7.05, 7.55];

interface Rect {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}
/** an eye on a rectangle of the wall, far enough for it to fill a region of the screen (x0, x1, y0, y1 in -1..1) */
function frame(r: Rect, yaw: number, pitch: number, aspect: number, region: number[], fov = 0.62): Look {
  const [x0, x1, y0, y1] = region, t = Math.tan(fov / 2);
  const d = Math.max((r.y1 - r.y0) / (t * (y1 - y0)), (r.x1 - r.x0) / (t * aspect * (x1 - x0)));
  const at: V3 = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, 0.2];
  const eye: V3 = [at[0] + Math.sin(yaw) * Math.cos(pitch) * d, at[1] + Math.sin(pitch) * d, at[2] + Math.cos(yaw) * Math.cos(pitch) * d];
  return { eye, at, fov, ox: (x0 + x1) / 2, oy: (y0 + y1) / 2 };
}

function shots(L: Layout, rows: Data["rows"], aspect: number, centred: boolean): [number, Look][] {
  const wide = !L.tall && aspect > 1.05;
  const bay = (l: number): Rect => {
    const b = L.bays.find((q) => q.lue === l)!;
    return { x0: b.x, x1: b.x + b.cols * CW, y0: b.y - b.rows * CH, y1: b.y + 0.9 };
  };
  const join = (...rs: Rect[]): Rect => ({ x0: Math.min(...rs.map((r) => r.x0)), x1: Math.max(...rs.map((r) => r.x1)), y0: Math.min(...rs.map((r) => r.y0)), y1: Math.max(...rs.map((r) => r.y1)) });
  const all: Rect = { x0: L.minX, x1: L.maxX, y0: L.minY - 0.5, y1: L.maxY + 0.8 };
  const near = (i: number, w: number, h: number): Rect => ({ x0: L.xy[i * 2] - 0.55, x1: L.xy[i * 2] - 0.55 + w, y0: L.xy[i * 2 + 1] + 0.75 - h, y1: L.xy[i * 2 + 1] + 0.75 });
  const sun = Math.max(0, rows.findIndex((r) => r[0] === "齐孙子"));
  // the words take the left of a wide screen and the top of a tall one
  const side = centred ? [-0.93, 0.93, -0.8, 0.74] : wide ? [-0.14, 0.95, -0.72, 0.7] : [-0.95, 0.95, -0.8, 0.04];
  const close = centred ? [-0.72, 0.72, -0.72, 0.72] : wide ? [0.02, 0.92, -0.62, 0.62] : [-0.9, 0.9, -0.76, -0.02];
  return [
    [0, frame(near(0, wide ? 3.4 : 3, 2.6), wide ? -0.5 : -0.3, -0.02, aspect, close, 0.55)],
    [0.7, frame(bay(0), wide ? -0.22 : -0.12, 0.02, aspect, side)],
    [1.55, frame(all, 0, 0, aspect, side, 0.55)],
    [2.85, frame(all, wide ? 0.06 : 0, -0.02, aspect, side, 0.55)],
    [3.6, frame(join(bay(0), bay(1)), wide ? 0.14 : 0, 0.04, aspect, side, 0.55)],
    [4.5, frame(wide ? join(bay(3), bay(4), bay(5)) : join(bay(4), bay(5)), wide ? -0.14 : -0.08, 0.05, aspect, side, 0.58)],
    [5.55, frame(near(sun, wide ? 6.4 : 5, wide ? 5.2 : 5), wide ? 0.2 : 0.14, 0.12, aspect, close, 0.55)],
    // close enough to read the pages going dark, then back for both libraries side by side
    [6.6, frame(centred ? all : join(bay(0), bay(1)), wide ? 0.08 : 0, 0.02, aspect, side, 0.55)],
    [7.7, frame({ ...all, y0: L.floor + 0.8 }, wide ? -0.08 : 0, 0.13, aspect, side, 0.55)],
  ];
}

function lookAt(list: [number, Look][], at: number): Look {
  let k = 0;
  while (k < list.length - 1 && at > list[k + 1][0]) k++;
  const [a, A] = list[k], [b, B] = list[Math.min(k + 1, list.length - 1)];
  // hold near each shot, travel between them
  const t = b > a ? smooth(span(at, a + (b - a) * 0.12, b - (b - a) * 0.08)) : 0;
  return { eye: mix3(A.eye, B.eye, t), at: mix3(A.at, B.at, t), fov: mix(A.fov, B.fov, t), ox: mix(A.ox, B.ox, t), oy: mix(A.oy, B.oy, t) };
}

export async function initLost(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>("canvas"), section = root.querySelector<HTMLElement>(".opening");
  if (!canvas || !section) return;
  const D: Data = JSON.parse(root.querySelector("[data-lost-json]")!.textContent!);
  const rows = D.rows, N = rows.length, zh = section.dataset.lang === "zh";
  const fates = new Uint8Array(N), dug = new Uint8Array(N), dead = new Uint8Array(N), seeds = new Float32Array(N);
  rows.forEach((r, i) => {
    const now = r[2] === "E" || r[2] === "P";
    // 0 still read, 2 listed in 656 and lost since, 1 lost before that; a book of the name only is counted as lost
    fates[i] = now ? 0 : r[3] ? 2 : 1;
    dug[i] = r[2] === "X" ? 1 : 0;
    seeds[i] = Math.abs((Math.sin((i + 1) * 91.7) * 4375.85) % 1);
  });
  // thirty-eight pages in a hundred, picked by a shuffle with a fixed seed
  let r = 9;
  const rand = () => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 4294967296);
  const order = [...rows.keys()];
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.slice(0, Math.round(N * 0.38)).forEach((i) => (dead[i] = 1));

  let scene: Scene | null = null, shown: Layout | null = null;
  let S: Stage | null = null;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const year = root.querySelector<HTMLElement>("[data-year]")!, count = root.querySelector<HTMLElement>("[data-count]")!, unit = root.querySelector<HTMLElement>("[data-unit]")!, meter = root.querySelector<HTMLElement>("[data-meter]")!;
  const card = root.querySelector<HTMLElement>("[data-card]")!;
  // a label hangs over a named title, or over a bay ("@0")
  const names = [...root.querySelectorAll<HTMLElement>("[data-name]")].map((el) => {
    const name = el.dataset.name!;
    return { el, i: rows.findIndex((r) => r[0] === name), bay: name.startsWith("@") ? Number(name.slice(1)) : -1, from: Number(el.dataset.from), to: Number(el.dataset.to) };
  });
  let L: Layout, list: [number, Look][] = [], was = -1, pick = -1, last = 0;

  const lay = ({ vw, vh, fine }: Stage) => {
    if (vw < 200 || vh < 300) return;
    const tall = vw / vh < 0.9;
    if (tall !== L?.tall || !L) L = layout(rows.map((r) => r[5]), tall);
    list = shots(L, rows, vw / vh, root.hasAttribute("data-centre"));
    if (!scene) return;
    if (shown !== L) scene.lay((shown = L));
    // never more than some three million pixels to shade
    scene.size(vw, vh, Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(3.2e6 / (vw * vh))) * fine);
  };
  const colour = () => scene?.colour((n) => cssVar(root, n), document.documentElement.dataset.mode === "dark");

  const alive = (t1: number, t2: number, rise: number) => {
    let n = 0;
    for (let i = 0; i < N; i++) {
      const wave = fates[i] === 2 ? t2 : fates[i] === 1 ? t1 : 0;
      const x = (L.xy[i * 2] - L.minX) / (L.maxX - L.minX);
      let g = clamp01((wave - (0.55 * x + 0.2 * seeds[i] + 0.03)) / 0.16);
      if (dug[i]) g *= 1 - clamp01((rise - 0.35 * seeds[i]) / 0.55);
      if (g < 0.5) n++;
    }
    return n;
  };
  const say = (at: number, t1: number, t2: number, rise: number, web: number, dd: number) => {
    let y: string, n: string, u: string;
    if (web > 0.5) {
      y = zh ? "2013 年的网页" : "Web pages of 2013";
      n = `${Math.round(38 * dd)}%`;
      u = zh ? "十年后打不开" : "gone ten years later";
    } else {
      y = t2 > 0 ? (zh ? "今天清点" : "Counted today") : t1 > 0 ? (zh ? "656 年清点" : "Counted in 656") : zh ? "公元前 26 年起编目" : "Catalogued from 26 BC";
      n = String(alive(t1, t2, rise));
      u = rise > 0.5 ? (zh ? "部（含出土重见）" : "titles, with those dug up") : zh ? "部还在" : "titles remain";
    }
    // written only when it changes: the stage redraws on every frame of the scroll
    if (year.textContent !== y) year.textContent = y;
    if (count.textContent !== n) count.textContent = n;
    if (unit.textContent !== u) unit.textContent = u;
    const o = (span(at, 1.12, 1.45) * (1 - span(at, 7.2, 7.5))).toFixed(3);
    if (meter.style.opacity !== o) meter.style.opacity = o;
  };

  let warm = false;
  const draw = (at: number) => {
    // until the scene has come, the lines scroll over the first picture
    if (!L || !scene) return false;
    if (!warm) (warm = true), scene.warmUp({ ...lookAt(list, 0), t1: 0, t2: 0, rise: 0, web: 0, dead: 0, split: 0, pick: -1 });
    const t1 = span(at, ...T1), t2 = span(at, ...T2), rise = span(at, ...RISE), web = span(at, ...WEB), dd = span(at, ...DEAD), split = span(at, ...SPLIT);
    scene.draw({ ...lookAt(list, still ? 0 : at), t1, t2, rise, web, dead: dd, split, pick });
    say(at, t1, t2, rise, web, dd);
    for (const q of names) {
      const o = still ? 0 : span(at, q.from, q.from + 0.15) * (1 - span(at, q.to - 0.15, q.to));
      const b = q.bay >= 0 ? L.bays.find((z) => z.lue === q.bay)! : null;
      const p = o > 0.01 ? scene.project(b ? [b.x + (b.cols * CW) / 2, b.y + 1.7, 0.55] : [L.xy[q.i * 2], L.xy[q.i * 2 + 1] + 0.42, 0.42]) : null;
      q.el.style.opacity = p ? o.toFixed(3) : "0";
      if (p) q.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    }
    if (at !== was) hide();
    was = at;
    last = at;
    return true;
  };

  const hide = () => {
    if (pick < 0 && card.hidden) return;
    pick = -1;
    card.hidden = true;
  };
  const STATUS = zh
    ? { E: "传世", P: "部分传世", Q: "有同名书，真伪存疑", X: "靠出土重见", L: "佚" }
    : { E: "Transmitted", P: "Partly transmitted", Q: "A book of the name, disputed", X: "Recovered by excavation", L: "Lost" };
  const point = (e: PointerEvent) => {
    if (!L || !scene || last > WEB[0]) return hide();
    const b = canvas.getBoundingClientRect(), i = scene.pick(e.clientX - b.left, e.clientY - b.top);
    if (i < 0) return hide();
    if (i !== pick) {
      pick = i;
      const [title, cat, status, held, note] = rows[i];
      card.querySelector("[data-t]")!.textContent = zh ? `《${title}》` : title;
      card.querySelector("[data-s]")!.textContent = `${cat} · ${STATUS[status as keyof typeof STATUS]}${status === "L" && held ? (zh ? "（隋时尚有著录）" : " (still listed in 656)") : ""}`;
      card.querySelector("[data-n]")!.textContent = note;
      card.hidden = false;
      S?.kick();
    }
    const x = Math.min(e.clientX - b.left + 14, b.width - card.offsetWidth - 8), y = Math.min(e.clientY - b.top + 14, b.height - card.offsetHeight - 8);
    card.style.transform = `translate(${x}px, ${y}px)`;
  };
  canvas.addEventListener("pointermove", point);
  canvas.addEventListener("pointerdown", point);
  canvas.addEventListener("pointerleave", () => {
    hide();
    S?.kick();
  });

  const start = () => {
    if (S) return;
    removeEventListener("scroll", early);
    S = runOpening(section, {
      lens: [1.05, 1.05, 1.5, 1.15, 1.2, 1.35, 1.6, 1.0],
      lag: 0.2,
      size: (s) => (lay(s), colour()),
      recolour: colour,
      draw: (at) => {
        if (draw(at) && !root.hasAttribute("data-drawn")) root.setAttribute("data-drawn", "");
        return false;
      },
    });
  };
  // a reader who scrolls before the scene has come gets the lines at once; otherwise it begins when the scene does
  const early = () => {
    if (scrollY > 40) start();
  };
  addEventListener("scroll", early, { passive: true });
  try {
    const [image] = await Promise.all([fetch("/lost/tags.avif").then((r) => r.blob()).then(createImageBitmap), Scene.warm(canvas)]);
    scene = new Scene(canvas, D.atlas, image, fates, dug, dead, rows.map((r) => r[5]));
  } catch (e) {
    console.warn(e);
    removeEventListener("scroll", early);
    root.removeAttribute("data-live");
    section.dataset.flat = "";
    return;
  }
  const running = S as Stage | null;
  if (!running) return start();
  lay(running);
  colour();
  running.kick();
}
