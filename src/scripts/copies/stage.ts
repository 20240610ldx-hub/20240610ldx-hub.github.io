/**
 * The spinach study's opening (views/CopiesView.astro): a pile of copies on the glass. The scroll
 * runs the lamp across the sheet on top, and behind it stands the next copy; what that copy wrote
 * anew is then gone over with a highlighter. Two lines from the end the first copy is laid over
 * the last, and at the end the pile is lifted off a glass with nothing on it.
 */
import { LINES, SHEETS } from "../../data/forms/copies";
import { rgb } from "../gl";
import { clamp01, cssVar, runOpening, type Stage } from "../opening";
import { H, Press, W, wob } from "./press";

const smooth = (t: number) => t * t * (3 - 2 * t);
const NS = "http://www.w3.org/2000/svg";

export async function initStage(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>("canvas");
  const glass = root.querySelector<SVGSVGElement>("[data-glass]");
  const tabs = Array.from(root.querySelectorAll<HTMLElement>("[data-tab]"));
  if (!canvas || !glass) return;
  let press: Press;
  try {
    await Press.warm(canvas);
    press = new Press(canvas, root.dataset.lang === "en" ? "en" : "zh");
  } catch {
    root.dataset.flat = "";
    return;
  }
  const inks = () => {
    const v = (n: string) => rgb(cssVar(root, n));
    return { paper: v("--sheet"), ink: v("--toner"), pen: v("--pen"), first: v("--first"), last: v("--last") };
  };
  let c = inks();
  /** where the pile lies: its middle, and a sheet's width */
  const at = { x: 0, y: 0, w: 0, h: 0 };
  let fresh = false;

  const lay = ({ vw, vh, fine }: Stage) => {
    if (vw < 200 || vh < 300) return; // out of the page, in reading mode
    const head = parseFloat(cssVar(document.documentElement, "--header-h")) || 72;
    const wide = vw >= 768 && vw / vh > 1.05;
    if (wide) {
      at.h = Math.min(vh - head - 104, vw * 0.4 * (H / W));
      at.x = vw * 0.69;
      at.y = head + 20 + at.h / 2;
    } else {
      const top = Math.min(vw >= 768 ? 330 : 352, vh * 0.42);
      at.h = Math.min(vh - top - 74, vw * 0.8 * (H / W));
      at.x = vw / 2 - 10;
      at.y = top + at.h / 2;
    }
    at.w = (at.h * W) / H;
    press.size(vw, vh, Math.min(devicePixelRatio || 1, 1.75) * fine, at.w * (fine < 1 ? 1 / fine : 1));
    fresh = true;
    // the glass: a scale along two edges, in centimetres of the sheet that lies there, and the corner it is laid to
    const cm = at.w / 21, x0 = at.x - at.w / 2, y0 = at.y - at.h / 2;
    glass.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
    let d = "";
    for (let i = 0; i <= 21; i++) d += `M${(x0 + i * cm).toFixed(1)} ${(y0 - 5).toFixed(1)}v${i % 5 ? -4 : -9}`;
    for (let i = 0; i <= 29; i++) d += `M${(x0 - 5).toFixed(1)} ${(y0 + i * cm).toFixed(1)}h${i % 5 ? -4 : -9}`;
    glass.querySelector("[data-scale]")!.setAttribute("d", d);
    const r = glass.querySelector("[data-plate]")!;
    for (const [k, v] of [["x", x0], ["y", y0], ["width", at.w], ["height", at.h]] as const) r.setAttribute(k, v.toFixed(1));
    glass.querySelector("[data-corner]")!.setAttribute("d", `M${x0 + 9} ${y0 + 9}h${cm * 1.5}l${-cm * 1.5} ${cm * 1.5}z`);
    const put = glass.querySelector<SVGGElement>("[data-words]")!;
    put.setAttribute("transform", `translate(${(x0 + at.w / 2).toFixed(1)} ${(y0 + at.h / 2).toFixed(1)})`);
    const dust = glass.querySelector("[data-dust]")!;
    dust.replaceChildren(
      ...Array.from({ length: 34 }, (_, i) => {
        const e = document.createElementNS(NS, "circle");
        e.setAttribute("cx", (x0 + (wob(i, 1) * 0.5 + 0.5) * at.w).toFixed(1));
        e.setAttribute("cy", (y0 + (wob(i, 2) * 0.5 + 0.5) * at.h).toFixed(1));
        e.setAttribute("r", (0.5 + Math.max(0, wob(i, 3)) * 1.1).toFixed(2));
        return e;
      }),
    );
    tabs.forEach((t, i) => {
      t.style.left = `${(at.x + at.w / 2 - 3).toFixed(1)}px`;
      t.style.top = `${(y0 + 22 + (i * (at.h - 44)) / tabs.length).toFixed(1)}px`;
      t.style.height = `${((at.h - 44) / tabs.length - 5).toFixed(1)}px`;
    });
  };

  const N = SHEETS.length;
  const rest = (i: number) => ({ x: at.x + wob(i + 1, 1) * at.w * 0.011, y: at.y + wob(i + 1, 2) * at.w * 0.01, turn: wob(i + 1, 3) * 0.017 });
  let was = -1, night = "";
  const draw = (pos: number, s: Stage) => {
    if (root.getBoundingClientRect().bottom < 0) return;
    const mode = document.documentElement.dataset.mode ?? "";
    if (pos === was && !fresh && mode === night) return;
    if (mode !== night) c = inks();
    [was, night, fresh] = [pos, mode, false];
    const dim = mode === "dark" ? 0.9 : 1;
    const i = Math.min(N + 1, Math.floor(pos)), f = Math.min(1, pos - i);
    const base = { w: at.w, paper: c.paper, ink: c.ink, pen: c.pen, dim };
    press.begin();
    const off = i === N + 1 ? f : 0;
    /** at the end each sheet is taken off, the top one first */
    const gone = (j: number) => {
      const t = smooth(clamp01((off - 0.02 - (N - 1 - j) * 0.013) / 0.22));
      const p = rest(j);
      return { x: p.x + t * (s.vw - at.x + at.w * 0.75), y: p.y - t * at.h * 0.12, turn: p.turn + t * (0.24 + wob(j, 8) * 0.12), away: t >= 1 };
    };
    // the first page: the two numbers, copied by hand after hand
    if (i === 0) {
      const t = smooth(clamp01((f - 0.04) / 0.46));
      press.put({ ...base, g: "poster", ...rest(0), shadow: 0.42, marked: 1 });
      sweep(0, t);
    } else {
      const top = Math.min(i, N - 1);
      for (let j = 0; j < Math.min(top, N); j++) {
        const g = gone(j);
        if (!g.away) press.put({ ...base, g: j, x: g.x, y: g.y, turn: g.turn, shadow: j === top - 1 ? 0.4 : 0.16, marked: 1, dim: dim * (j === top - 1 ? 1 : 0.93) });
      }
      if (i < N) sweep(i, smooth(clamp01((f - 0.02) / 0.46)));
      else {
        const g = gone(N - 1);
        const t = i === N ? smooth(clamp01((f - 0.03) / 0.42)) : 1 - clamp01(off / 0.05);
        if (!g.away) press.put({ ...base, g: N - 1, x: g.x, y: g.y, turn: g.turn, shadow: 0.4, marked: 1 });
        // the first copy, on film, laid over the last
        if (t > 0) press.put({ ...base, g: N - 1, straight: true, x: g.x, y: g.y, turn: g.turn, ink: c.last, over: 0, ink2: c.first, two: clamp01(t * 3), off: [(1 - t) * -0.42, (1 - t) * 0.07], alpha: clamp01(t * 5) });
        // and the lamp goes over the bare glass
        if (off > 0.34) lamp(clamp01((off - 0.34) / 0.28), 0.9);
      }
    }
    function lamp(q: number, power: number) {
      if (q <= 0 || q >= 1) return 0;
      const x = at.x - at.w * 0.56 + at.w * 1.12 * q;
      press.shine(x, at.y, at.h * 1.02, power * Math.min(1, q * 9, (1 - q) * 9));
      return x;
    }
    function sweep(k: number, t: number) {
      const p = rest(k), x = at.x - at.w * 0.56 + at.w * 1.12 * t;
      if (t > 0) press.put({ ...base, g: k, ...p, cut: t >= 1 ? 2 : (x - p.x) / at.w + 0.5, shadow: t >= 1 ? 0.4 : 0, marked: clamp01((f - 0.5) / 0.2) });
      lamp(t, mode === "dark" ? 0.85 : 0.75);
    }
    tabs.forEach((el, j) => {
      const on = clamp01((pos - j - 0.34) / 0.14) * (1 - clamp01((off - 0.02 - (N - 1 - j) * 0.013) / 0.1));
      el.style.opacity = on.toFixed(3);
      el.style.translate = `${((1 - on) * -14).toFixed(1)}px 0`;
      el.toggleAttribute("data-on", j === Math.min(N - 1, Math.floor(pos - 0.34)) || (i === N && j === 0));
    });
    glass.style.setProperty("--bare", clamp01((off - 0.2) / 0.14).toFixed(3));
  };

  const family = getComputedStyle(root.querySelector("h1")!).fontFamily;
  void press.ready(family).then(() => {
    const S = runOpening(root, { lens: LINES.map((l) => l.len), lag: 0.14, size: lay, recolour: () => void (c = inks()), draw });
    root.dataset.ready = "";
    S?.kick();
    // the sheets still to come are copied while the reader reads the title
    let n = 0;
    const next = () => {
      if (n < N) press.get(n++);
      else if (n++ === N) press.get(0, true);
      else if (n === N + 2) press.get(N - 1, true);
      if (n < N + 2 && !S?.still) (window.requestIdleCallback ?? ((g: () => void) => setTimeout(g, 60)))(next);
    };
    next();
  });
}
