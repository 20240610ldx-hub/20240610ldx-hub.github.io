/**
 * The landscape taken apart: every layer of it on a sheet of its own, slid out to the right one behind
 * another. At rest the sheets lie exactly on top of each other and are the picture itself, so nothing
 * is swapped when it opens. One of them still moves, because the river, the boat and the ox do.
 */
import { PART } from "./shanhai.js";

const P = PART as Record<string, number>;
type Sheet = { zh: [string, string]; en: [string, string]; parts?: number[]; sky?: boolean; season?: boolean; only?: string };
export const SHEETS: Sheet[] = [
  { zh: ["天色", "太阳、月亮、星和霞光，按武汉此刻的天算出来。换时辰，先换的是这一层。"], en: ["Sky", "Sun, moon, stars and glow, worked out for Wuhan at this hour. Change the hour and this sheet changes first."], sky: true, only: "sky" },
  { zh: ["云和题字", "横笔排成云，不勾边。题字和印压住右上角。"], en: ["Cloud, title", "Clouds of level strokes, with no outline; the title and the seal hold the upper right corner."], parts: [P.cloud, P.title, P.seal] },
  { zh: ["远山", "三重山，墨是主峰的 26%、43%、56%，字也跟着一重比一重多。"], en: ["Far hills", "Three ranges in 26, 43 and 56 per cent of the main peak's ink, with more characters in each."], parts: [P.far3, P.far2, P.far1] },
  { zh: ["近山", "左亮右暗。没有轮廓线，山形是疏密堆出来的。"], en: ["Near hills", "Light on the left, dark on the right. No outline: the shape is where the characters thicken."], parts: [P.middle, P.left, P.right] },
  { zh: ["两岸", "草、滩、石头、田和两间村舍。中间空出来的那一条，就是河。"], en: ["Banks", "Grass, flats, stones, fields and two houses. The strip left empty between them is the river."], parts: [P.shore, P.flood, P.field, P.ground, P.stone, P.path, P.house] },
  { zh: ["河上", "水纹、船和牛。只有这一层在动，每秒重画十次。"], en: ["On the river", "Ripples, the boat and the ox. The only sheet that moves, drawn again ten times a second."], parts: [P.water], only: "water+life" },
  { zh: ["当季", "春花、夏荷、秋叶、冬雪。一季只添一种颜色。"], en: ["Season", "Blossom, lotus, red leaves, snow. Each season adds one colour."], season: true, only: "season" },
  { zh: ["近岸", "从 + 到 #，再到整格的黑，压在最前面。"], en: ["Near bank", "From + to # to solid black, in front of everything."], parts: [P.dark, P.black] },
];

export function initLeaves(root: HTMLElement, art: any, canvas: HTMLCanvasElement, still: MediaQueryList, turned: (open: boolean) => void) {
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector(s) as unknown as T;
  const zh = document.documentElement.lang.startsWith("zh");
  const hang = $("[data-hang]"), stack = $("[data-leaves]"), figure = canvas.parentElement!, press = $<HTMLButtonElement>("[data-apart]"), note = $("[data-leafnote]");
  let sheets: { el: HTMLElement; g: CanvasRenderingContext2D; s: Sheet }[] = [], open = false, busy = 0, timer = 0, k = 1, lean = 0, leanTo = 0, raf = 0, picked = -1;
  const wants = (s: Sheet) => (p: number) => !!s.parts?.includes(p);

  const make = () => {
    if (sheets.length) return;
    const list = art.strokes();
    sheets = SHEETS.map((s, i) => {
      const el = document.createElement("div"), card = document.createElement("div"), c = document.createElement("canvas"), t = document.createElement("p"), [name] = zh ? s.zh : s.en;
      el.className = "leaf";
      el.style.setProperty("--i", String(i));
      card.className = "leaf-card";
      let n = 0;
      if (s.parts) for (let i = 0; i < list.n; i++) if (!(list.part[i] & 128) && s.parts.includes(list.part[i])) n++;
      t.innerHTML = `${name}${n && !s.only ? `<small>${n.toLocaleString("en")}${zh ? " 字" : ""}</small>` : ""}`;
      card.append(c, t);
      el.append(card);
      stack.append(el);
      return { el, g: c.getContext("2d")!, s };
    });
  };
  const paint = (all: boolean) =>
    sheets.forEach(({ g, s }) => {
      if (!all && !s.only) return;
      const c = g.canvas, w = Math.round(art.W * k), h = Math.round(art.H * k);
      if (c.width !== w || c.height !== h) [c.width, c.height] = [w, h];
      art.some(g, k, { want: wants(s), sky: !!s.sky, season: !!s.season });
      s.only?.split("+").forEach((o) => art.alone(g, k, o));
    });

  // ---------------------------------------------------------------- how far they slide
  const arrange = () => {
    const h = hang.getBoundingClientRect(), f = figure.getBoundingClientRect(), side = getComputedStyle(hang), wideEnough = f.width < h.width * 0.75;
    const room = wideEnough ? h.right - parseFloat(side.paddingRight) - f.left : f.width - 28;
    const turn = 56, size = wideEnough ? 0.79 : 0.76, own = f.width * size * Math.cos((turn * Math.PI) / 180), n = SHEETS.length - 1;
    const gap = (room - own * 0.94) / n / Math.sin((turn * Math.PI) / 180) / size;
    stack.style.setProperty("--gap", `${gap}px`);
    stack.style.setProperty("--turn", `${turn}deg`);
    stack.style.setProperty("--size", String(size));
    stack.style.setProperty("--over", `${wideEnough ? (room - f.width) / 2 : 0}px`);
    stack.style.setProperty("--half", String(n / 2));
  };
  const pick = (i: number) => {
    if (i === picked) return;
    picked = i;
    stack.toggleAttribute("data-picked", i >= 0);
    sheets.forEach(({ el }, j) => el.toggleAttribute("data-on", i === j));
    const s = SHEETS[i];
    note.innerHTML = s ? `<b>${(zh ? s.zh : s.en)[0]}</b>${(zh ? s.zh : s.en)[1]}` : zh ? `<b>八层</b>指着哪一层，就抽出哪一层。` : `<b>Eight sheets</b>Point at one to draw it out.`;
  };
  // what can be seen of a sheet is the strip from its own left edge to the next one's
  const under = (x: number) => {
    let i = 0;
    sheets.forEach(({ el }, j) => el.getBoundingClientRect().left <= x && (i = j));
    return i;
  };
  // left alone, they are gone through one after another
  let turnPage = 0;
  const leafThrough = (i = 0) => {
    clearTimeout(turnPage);
    if (still.matches) return;
    turnPage = window.setTimeout(() => {
      if (!open) return;
      pick(i % (SHEETS.length + 1) === SHEETS.length ? -1 : i % (SHEETS.length + 1));
      leafThrough(i + 1);
    }, i ? 3400 : 1900);
  };
  const sway = () => {
    lean += (leanTo - lean) * 0.12;
    stack.style.setProperty("--lean", `${lean.toFixed(2)}deg`);
    raf = open && Math.abs(leanTo - lean) > 0.02 ? requestAnimationFrame(sway) : 0;
  };
  const setHover = (on: boolean) => stack.toggleAttribute("data-hover", on);
  const move = (e: PointerEvent) => {
    if (!open || busy) return;
    const h = stack.getBoundingClientRect();
    clearTimeout(turnPage);
    setHover(true);
    pick(under(e.clientX));
    if (!still.matches) {
      leanTo = ((e.clientX - h.left) / Math.max(1, h.width) - 0.5) * -5;
      if (!raf) raf = requestAnimationFrame(sway);
    }
  };
  stack.addEventListener("pointermove", move);
  stack.addEventListener("pointerdown", move);
  stack.addEventListener("pointerleave", () => {
    setHover(false);
    pick(-1);
    if (open) leafThrough(1);
  });

  const set = (to: boolean) => {
    if (to === open) return;
    open = to;
    press.setAttribute("aria-pressed", String(open));
    press.textContent = open ? (zh ? "合上" : "Close") : zh ? "拆开" : "Take apart";
    clearTimeout(busy);
    clearInterval(timer);
    turned(open);
    if (open) {
      make();
      k = canvas.width / art.W;
      paint(true);
      arrange();
      picked = -2;
      pick(-1);
      root.dataset.apart = "ready";
      void stack.offsetWidth;
      root.dataset.apart = "open";
      timer = window.setInterval(() => !document.hidden && paint(false), 100);
      busy = window.setTimeout(() => (busy = 0), still.matches ? 0 : 1300);
      leafThrough();
      const r = figure.getBoundingClientRect();
      if (r.top > innerHeight * 0.5) figure.scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" });
    } else {
      root.dataset.apart = "ready";
      clearTimeout(turnPage);
      setHover(false);
      leanTo = 0;
      stack.style.setProperty("--lean", "0deg");
      pick(-1);
      busy = window.setTimeout(() => {
        busy = 0;
        delete root.dataset.apart;
      }, still.matches ? 0 : 1150);
    }
  };
  press.addEventListener("click", () => set(!open));
  addEventListener("keydown", (e) => e.key === "Escape" && set(false));
  new ResizeObserver(() => open && (arrange(), (k = canvas.width / art.W), paint(true))).observe(hang);
  return { repaint: () => open && paint(true), close: () => set(false) };
}
