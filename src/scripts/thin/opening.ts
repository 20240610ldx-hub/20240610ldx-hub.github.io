/**
 * Moves the table of the opening with the page. One number, how far the page has been scrolled (in screens), says which
 * coin is in hand, how far the sweep has crossed it, where the eye is and what is written over the picture.
 */
import { View, type CoinState, type Frame, type Look, type Shape } from "./view";
import { rgb } from "../gl";

interface Data {
  coins: Record<string, Shape>;
  silver: Record<string, number>;
  cash: [number, string][];
}
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const unit = (v: [number, number, number]): [number, number, number] => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const ORDER = ["augustus", "marcus", "severus", "aurelian"];
const PATH = "/thinning-money/";

/** what the eye must take in: a centre, the half-width and half-height to fit, and its tilt */
interface Pose {
  x: number;
  y: number;
  hw: number;
  hh: number;
  pitch: number;
  /** where the centre falls, in halves of the screen */
  ox: number;
  oy: number;
}

export async function initThin(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(q: string) => root.querySelector<T>(q)!;
  const all = <T extends HTMLElement = HTMLElement>(q: string) => [...root.querySelectorAll<T>(q)];
  const stage = $("[data-stage]"), canvas = $<HTMLCanvasElement>("canvas");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let view: View | null = null;
  try {
    view = View.make(canvas);
  } catch (e) {
    console.warn(e);
  }
  const flat = () => {
    root.removeAttribute("data-live");
    all("[data-still]").forEach((s) => s.prepend(Object.assign(new Image(), { loading: "lazy", alt: "", src: `${PATH}still-${s.dataset.still}.avif`, className: "alone" })));
  };
  if (!view) return flat();
  const V = view;
  const D: Data = JSON.parse($("[data-thin-json]").textContent!);
  const says = all("[data-say]");
  const steps = all(".step").map((s) => ({ at: Number(s.style.getPropertyValue("--at")), run: Number(s.style.getPropertyValue("--span")) }));
  const K = Object.fromEntries(says.map((s, i) => [s.dataset.pose!, i])) as Record<string, number>;
  const tags = all("[data-tag]"), price = $<SVGSVGElement>("[data-price]"), ledger = $("[data-ledger]"), roads = $("[data-roads]");
  const cashNow = $("[data-cash-now]"), cashYear = $("[data-cash-year]"), cashTag = $("[data-cash]");
  const drawn = all<HTMLElement>("[data-draw]") as unknown as SVGPathElement[];
  const lengths = drawn.map((p) => p.getTotalLength());
  drawn.forEach((p, i) => (p.style.strokeDasharray = `${lengths[i]} ${lengths[i]}`));

  let W = 1, H = 1, shown = -1, want = 0, raf = 0, last = 0, seen = true, look: Look, ready = false, paper = false;
  const wide = () => W >= 900;

  function colours() {
    const css = getComputedStyle(root), dark = document.documentElement.dataset.mode === "dark";
    look = { table: rgb(css.getPropertyValue("--tm-table")), lamp: rgb(css.getPropertyValue("--tm-lamp")), dark: dark ? 1 : 0 };
  }

  function size() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    V.size(W, H, W * H * dpr * dpr > 4.2e6 ? Math.sqrt(4.2e6 / (W * H)) : dpr);
  }

  /* ───── the eye ───── */
  function poses(): Record<string, Pose> {
    const w = wide();
    // on a wide screen the words keep the left two fifths; on a narrow one, the lower part
    const ox = w ? 0.42 : 0, oy = w ? 0 : 0.36;
    const one = { x: 0, y: 0, hw: w ? 2.45 : 1.45, hh: w ? 1.7 : 2.6, ox, oy };
    return {
      title: { ...one, pitch: 0.55, hh: w ? 1.55 : 2.5 },
      coin: { ...one, pitch: 0.66, hh: w ? 1.75 : 2.6 },
      cut: { ...one, pitch: 0.2 },
      one: { ...one, pitch: 0.3 },
      row: { x: 0, y: 0, hw: w ? 4.9 : 2.6, hh: w ? 3.1 : 5.3, pitch: 0.16, ox: 0, oy: w ? 0.2 : 0.52 },
      note: { x: w ? 0.2 : -0.1, y: 0, hw: w ? 4.3 : 2.5, hh: w ? 1.95 : 3.6, pitch: w ? 0.36 : 0.22, ox: w ? 0.36 : 0, oy: w ? 0 : 0.3 },
      cash: { x: w ? 0.2 : -0.1, y: 0, hw: w ? 4.0 : 2.45, hh: w ? 1.85 : 3.6, pitch: w ? 0.24 : 0.16, ox: w ? 0.36 : 0, oy: w ? 0 : 0.3 },
      table: { x: 0, y: 0, hw: 4, hh: 2.6, pitch: 0.2, ox: 0, oy: 0 },
    };
  }
  function eyeAt(y: number): Frame["eye"] {
    const P = poses(), s = (k: string) => steps[K[k]].at;
    const track: [number, Pose][] = [
      [0, P.title],
      [s("coin") + 0.1, P.title],
      [s("coin") + 0.7, P.coin],
      [s("cut") + 0.35, P.cut],
      [s("marcus") + 0.45, P.one],
      [s("price") - 0.05, P.one],
      [s("price") + 0.55, P.row],
      [s("note") - 0.05, P.row],
      [s("note") + 0.6, P.note],
      [s("cash") + 0.2, P.cash],
      [s("ledger") - 0.05, P.cash],
      [s("ledger") + 0.55, P.table],
    ];
    let i = 0;
    while (i < track.length - 1 && y >= track[i + 1][0]) i++;
    const [a, A] = track[i], [b, B] = track[i + 1] ?? track[i];
    const t = b > a ? smooth(a, b, y) : 0;
    const p: Pose = { x: mix(A.x, B.x, t), y: mix(A.y, B.y, t), hw: mix(A.hw, B.hw, t), hh: mix(A.hh, B.hh, t), pitch: mix(A.pitch, B.pitch, t), ox: mix(A.ox, B.ox, t), oy: mix(A.oy, B.oy, t) };
    const half = Math.tan(0.3), aspect = W / H;
    // the content sits off centre, so it has less of the screen to fit in
    const dist = Math.max(p.hh / half / (1 - Math.abs(p.oy) * 0.55), p.hw / (half * aspect) / (1 - Math.abs(p.ox) * 0.5) * (1 - Math.abs(p.ox) * 0.3));
    return { x: p.x, y: p.y, dist, pitch: p.pitch, ox: p.ox, oy: p.oy };
  }

  /* ───── the things on the table ───── */
  const p = (y: number, k: string) => clamp((y - steps[K[k]].at) / steps[K[k]].run);

  function coins(y: number): CoinState[] {
    const w = wide();
    const slides = ["marcus", "severus", "aurelian"].map((k) => smooth(0.02, 0.5, p(y, k)));
    const row = smooth(0.02, 0.45, p(y, "price")), away = smooth(0, 0.42, p(y, "note"));
    const places = w ? [[-3.55, 0.85], [-1.2, 0.85], [1.2, 0.85], [3.55, 0.85]] : [[-1.12, 1.6], [1.12, 1.6], [-1.12, -1.05], [1.12, -1.05]];
    return ORDER.map((key, i) => {
      const enter = i === 0 ? 1 : slides[i - 1], leave = i === 3 ? 0 : slides[i];
      let x = (1 - enter) * 6.4 - leave * 6.4, yy = 0, scale = 1;
      let turn = x * 0.08;
      let reveal = i === 0 ? smooth(0.1, 0.75, p(y, "cut")) : 1;
      if (i === 2) reveal = 1 - 0.5 * smooth(0.4, 0.82, p(y, "severus"));
      if (row > 0) {
        const [tx, ty] = places[i], from = i === 3 ? 0 : -6.4;
        x = mix(i === 3 ? x : from, tx, row);
        yy = ty * row;
        scale = mix(1, w ? 0.92 : 0.86, row);
        turn = (1 - row) * -0.4;
        reveal = mix(i === 3 ? reveal : 1, 0.5, smooth(0.35, 0.8, p(y, "price")));
      }
      yy += away * 7.5;
      const visible = row > 0 ? away < 0.98 : enter > 0.001 && leave < 0.999;
      return { key, x, y: yy, z: Math.sin(Math.PI * enter) * 0.25 * (1 - row) + Math.sin(Math.PI * leave) * 0.2 * (1 - row), turn, tip: 0, scale, reveal, silver: D.silver[key] / 100, shown: visible };
    });
  }

  const COUNTS = [[0, 1000], [0.14, 1000], [0.3, 160], [0.44, 160], [0.56, 50], [0.7, 50], [0.86, 0.6], [1, 0.6]];
  function cashLeft(t: number) {
    let i = 0;
    while (i < COUNTS.length - 2 && t > COUNTS[i + 1][0]) i++;
    const [a, A] = COUNTS[i], [b, B] = COUNTS[i + 1];
    return Math.exp(mix(Math.log(A), Math.log(B), smooth(a, b, t)));
  }

  function compose(y: number, time: number): Frame {
    const eye = eyeAt(y);
    const sway = y < steps[K.cut].at && !calm.matches ? Math.sin(time * 0.0005) * 0.3 * (1 - smooth(steps[K.coin].at, steps[K.cut].at, y)) : 0;
    const sun = unit([-0.52 + sway, 0.56, 0.62]);
    const noteIn = smooth(0.05, 0.55, p(y, "note")), gone = smooth(0, 0.45, p(y, "ledger"));
    const note = noteIn > 0 && gone < 0.999 ? { x: mix(-1.25, -7, gone) + (1 - noteIn) * -0.8, y: (1 - noteIn) * 1.2, z: (1 - noteIn) * 2.6, turn: mix(-0.6, -0.035, noteIn), alpha: smooth(0, 0.5, noteIn) * (1 - gone) } : null;
    const pour = smooth(0.4, 0.85, p(y, "note"));
    const cash = pour > 0 && gone < 0.999 ? { x: 0.12 + gone * 6, y: 1.5 + (1 - pour) * 0.8, left: cashLeft(p(y, "cash")), alpha: pour * (1 - gone) } : null;
    const lamp: [number, number] = [eye.x - 1 + sway, eye.y + 0.9];
    return { eye, lamp, sun, coins: coins(y), note, cash, };
  }

  /* ───── the words and what is drawn over the table ───── */
  function hang(el: HTMLElement, at: { x: number; y: number } | null, o: number) {
    el.style.opacity = o > 0.01 && at ? o.toFixed(3) : "0";
    if (at && o > 0.01) {
      const half = el.offsetWidth / 2;
      el.style.transform = `translate(${clamp(at.x, half + 6, W - half - 6).toFixed(1)}px, ${at.y.toFixed(1)}px)`;
    }
  }
  function overlay(y: number, f: Frame) {
    let i = 0;
    while (i < steps.length - 1 && y >= steps[i + 1].at) i++;
    says.forEach((s, k) => s.toggleAttribute("data-on", k === i));
    const row = smooth(0.3, 0.6, p(y, "price")), leaving = smooth(0, 0.2, p(y, "note"));
    tags.forEach((el) => {
      const n = Number(el.dataset.tag), c = f.coins[n];
      const alone = i >= K.cut && i < K.price && Math.abs(c.x) < 0.5 && c.shown;
      const o = y >= steps[K.price].at ? row * (1 - leaving) : alone ? (n === 0 ? smooth(0.55, 0.8, p(y, "cut")) : 1 - clamp(Math.abs(c.x) * 2)) : 0;
      el.toggleAttribute("data-row", y >= steps[K.price].at);
      hang(el, V.screen(c.x, c.y - (V_R[n] * c.scale + 0.08), 0), o);
    });
    // the price of wheat, drawn after the coins are in line
    const po = smooth(0.25, 0.45, p(y, "price")) * (1 - leaving);
    (price as unknown as HTMLElement).style.opacity = po.toFixed(3);
    // the thousand cash
    const co = f.cash ? f.cash.alpha : 0;
    cashTag.style.opacity = co.toFixed(3);
    if (f.cash) {
      const left = f.cash.left, stage_ = left > 420 ? 0 : left > 100 ? 1 : left > 6 ? 2 : 3;
      cashNow.textContent = D.cash[stage_][1];
      cashYear.textContent = String(D.cash[stage_][0]);
      hang(cashTag, V.screen(f.cash.x + 0.924, f.cash.y + 0.07, 0), co);
    }
    const lo = smooth(0.15, 0.5, p(y, "ledger")) * (1 - smooth(0.0, 0.3, p(y, "roads")));
    ledger.style.opacity = lo.toFixed(3);
    ledger.style.visibility = lo < 0.01 ? "hidden" : "visible";
    ledger.style.setProperty("--rise", `${((1 - smooth(0.1, 0.55, p(y, "ledger"))) * 40).toFixed(1)}px`);
    const draw = [smooth(0.25, 0.75, p(y, "price")), smooth(0.3, 0.62, p(y, "ledger")), smooth(0.6, 0.98, p(y, "ledger")), smooth(0.05, 0.7, p(y, "twice"))];
    drawn.forEach((el, k) => (el.style.strokeDashoffset = String(lengths[k] * (1 - (calm.matches ? Math.round(draw[k]) : draw[k])))));
    ledger.toggleAttribute("data-second", p(y, "twice") > 0.05);
    price.toggleAttribute("data-est", draw[0] > 0.97);
    const ro = smooth(0.15, 0.5, p(y, "roads"));
    roads.style.opacity = ro.toFixed(3);
    roads.style.visibility = ro < 0.01 ? "hidden" : "visible";
    root.toggleAttribute("data-begun", y > 0.15);
  }
  const V_R = ORDER.map((k) => D.coins[k].mm / 20.5);

  function frame(t: number) {
    raf = 0;
    if (!ready || !seen) return;
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0.016;
    last = t;
    if (shown < 0 || calm.matches || Math.abs(want - shown) > 2.5) shown = want;
    else shown += (want - shown) * (1 - Math.exp(-dt / 0.16));
    if (Math.abs(want - shown) < 0.0015) shown = want;
    const f = compose(shown, t);
    V.draw(f, look);
    overlay(shown, f);
    root.setAttribute("data-drawn", "");
    const idle = shown < steps[K.cut].at && !calm.matches && !document.hidden;
    if (shown !== want || idle) wake();
    else last = 0;
  }
  const wake = () => (raf ||= requestAnimationFrame(frame));
  function scrolled() {
    want = clamp(-root.getBoundingClientRect().top / Math.max(1, stage.clientHeight), 0, steps[steps.length - 1].at + steps[steps.length - 1].run);
    // the note is the largest file and is needed only screens later: fetch it once the reader is on the way
    if (ready && !paper && want >= steps[K.cut].at) {
      paper = true;
      V.paper(`${PATH}note.avif`).catch((e) => console.warn(e));
    }
    wake();
  }

  colours();
  size();
  try {
    await V.coin("augustus", D.coins.augustus, `${PATH}augustus.webp`);
  } catch (e) {
    console.warn(e);
    return flat();
  }
  ready = true;
  scrolled();
  // the other coins follow; each draws itself in when it comes, and so does the note
  V.onload = () => (scrolled(), wake());
  for (const k of ORDER.slice(1)) V.coin(k, D.coins[k], `${PATH}${k}.webp`).catch((e) => console.warn(e));

  addEventListener("scroll", scrolled, { passive: true });
  let timer = 0;
  addEventListener("resize", () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => (size(), scrolled()), 100);
  });
  new IntersectionObserver(([e]) => ((seen = e.isIntersecting), seen && wake())).observe(root);
  document.addEventListener("visibilitychange", () => !document.hidden && wake());
  new MutationObserver(() => (colours(), wake())).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  canvas.addEventListener("webglcontextlost", (e) => (e.preventDefault(), (ready = false), flat()));
}
