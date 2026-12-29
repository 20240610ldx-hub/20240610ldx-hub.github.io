/** Draws the boards of the report (data/forms/switchboard-figures.ts). One renderer does them all and hands each its picture;
 *  when a board first comes into view its lamps come on, and after that nothing runs. */
import type { V3 } from "../gl";
import { CALL, FIGURES, type FigureId, type Form } from "../../data/forms/switchboard-figures";
import { PX, PY } from "../../data/forms/switchboard-size";
import { Mesh, type Plan } from "./build";
import { COLOURS, reach } from "./cords";
import { View, clamp, smooth, type Cord, type Light } from "./view";

const DAY: Light = { top: [0.36, 0.33, 0.27], side: [0.36, 0.4, 0.45], sun: [1.15, 0.96, 0.68], pane: [0, 0, 9], tree: 0.9, wall: [0, 0, 0], exposure: 1.1, lamps: 1.55 };
const NIGHT: Light = { ...DAY, sun: [0, 0, 0], top: [0.2, 0.17, 0.125], side: [0.1, 0.12, 0.15], exposure: 1.1, lamps: 1.5 };
const LENS = 0.2;

function planOf(f: Form): Plan {
  const m = new Mesh();
  for (const [x0, y0, x1, y1] of f.boxes) {
    // the shade: the box itself, and a soft band round it, a little below and to the right
    const s = 7, at = (a: number, b: number) => [[a - s, -1], [a, 0], [b, 0], [b + s, 1]], U = at(x0 + 1.5, x1 + 0.5), V = at(y0 - 2, y1 - 3), base = m.v.length / 10;
    for (const [y, v] of V) for (const [x, u] of U) m.put([x, y, -7], [0, 0, 1], u, v, 6, 1);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const k = base + j * 4 + i; m.i.push(k, k + 1, k + 5, k, k + 5, k + 4); }
  }
  const strips = f.woods.filter((w) => Math.min(w[2] - w[0], w[3] - w[1]) > 0.1);
  for (const [x0, y0, x1, y1, up] of strips) m.block([x0, y0, -6], [x1, y1, up ? 6.5 : 6], Math.min(1.6, (x1 - x0) / 3, (y1 - y0) / 3), 0, up);
  for (const [x0, y0, x1, y1] of f.cloths) m.quad([x0, y0, -1], [x1, y0, -1], [x1, y1, -1], [x0, y1, -1], [0, 0, 1], (p) => [p[0], p[1]], 7);
  for (const [x, y] of f.pins) m.ring([x, y, 1.6], [0, 0, 1], [[2.5, 0], [2.5, 0.9], [2.1, 1.7], [1.2, 2.3], [0, 2.5]], 1, 20);
  const key = (x: number, y: number) => `${Math.round(x * 10)},${Math.round(y * 10)}`, where = new Map(f.cells.map((c, i) => [key(c.x, c.y), i]));
  const near = (x: number, y: number) => { const i = where.get(key(x, y)); return i === undefined || f.cells[i].k === 5 ? -1 : i; };
  return {
    seats: f.cells.map((c, i) => ({ x: c.x, y: c.y, n: c.k === 5 ? -1 : i, left: near(c.x - PX, c.y), right: near(c.x + PX, c.y), above: near(c.x, c.y + PY) })),
    calls: [], panels: [], field: [0, 0, f.w, f.h], shelf: 0, holes: [], dial: { c: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] }, box: [0, 0, f.w, f.h], cover: [-10, -10, f.w + 20, f.h + 20], mesh: m,
  };
}
/** a cord laid along a course, as smooth as the points allow and never past them */
function strand({ pts, c, r }: Form["strands"][number]): Cord[] {
  const z = 1.2 + r, slope = (i: number) => {
    const a = pts[i - 1], b = pts[i], d = pts[i + 1];
    if (!a || !d) { const [p, q] = a ? [a, b] : [b, d]; return (q[1] - p[1]) / (q[0] - p[0]); }
    const m = (b[1] - a[1]) / (b[0] - a[0]), n = (d[1] - b[1]) / (d[0] - b[0]);
    return m * n <= 0 ? 0 : (2 * m * n) / (m + n);
  };
  let from = 0;
  return pts.slice(1).map((q, i) => {
    const p = pts[i], dx = (q[0] - p[0]) / 3, len = Math.hypot(q[0] - p[0], q[1] - p[1]) * (2.9 / r), raw: Cord["raw"] = [[p[0], p[1], z], [p[0] + dx, p[1] + dx * slope(i), z], [q[0] - dx, q[1] - dx * slope(i + 1), z], [q[0], q[1], z], len, from];
    from += len / 18.2;
    const [colour, mark, shell] = COLOURS[c], O: V3 = [0, 0, 0];
    return { seat: O, end: O, dir: O, slack: 0, pull: O, colour, mark, shell, r, bare: true, raw };
  });
}

interface Board { id: FigureId; root: HTMLElement; pics: { el: HTMLElement; tall: boolean }[]; p: number; from: number; seen: boolean; near: boolean }
const RUN: Partial<Record<FigureId, number>> = { call: 6200, list: 1500, occupation: 1900, boards: 1600, cohort: 1300, decade: 1100, today: 1500, others: 1 };

export function initBoards(root: HTMLElement) {
  const figs = [...root.querySelectorAll<HTMLElement>("[data-board]")], calm = matchMedia("(prefers-reduced-motion: reduce)"), html = document.documentElement;
  if (!figs.length) return;
  const boards: Board[] = figs.map((el) => ({ id: el.dataset.board as FigureId, root: el, pics: [...el.querySelectorAll<HTMLElement>("[data-pic]")].map((p) => ({ el: p, tall: p.dataset.pic === "tall" })), p: 0, from: 0, seen: false, near: false }));
  const still = () => figs.forEach((el) => el.querySelectorAll<HTMLElement>("[data-pic]").forEach((p) => p.prepend(Object.assign(new Image(), { loading: "lazy", alt: "", src: `/switchboard/fig-${el.dataset.board}-${p.dataset.pic}.avif` }))));
  let V: View | null = null, tried = false, raf = 0;
  const plans = new Map<string, { f: Form; P: Plan; cords: Cord[] }>();
  const get = (id: FigureId, tall: boolean) => {
    const k = id + tall;
    if (!plans.has(k)) { const f = FIGURES[id](tall); plans.set(k, { f, P: planOf(f), cords: f.strands.flatMap(strand) }); }
    return plans.get(k)!;
  };
  async function start() {
    if (tried) return;
    tried = true;
    try {
      V = await View.make(document.createElement("canvas"), true);
    } catch (e) {
      console.warn(e);
    }
    if (!V) return still();
    V.widest = 62;
    V.onload = () => V!.ready && all();
    V.load(all).catch((e) => (console.warn(e), still()));
  }
  /** b.p runs from 0 to 1 as the lamps come on */
  function draw(b: Board) {
    if (!V?.ready) return;
    for (const { el, tall } of b.pics) {
      const w = el.clientWidth;
      if (!w) continue;
      const { f, P, cords } = get(b.id, tall), h = (w * f.h) / f.w, dpr = Math.min(2, devicePixelRatio || 1), c = el.querySelector("canvas")!, scale = w / f.w;
      // the window's light falls a little differently on each
      V.light = html.dataset.mode === "dark" ? NIGHT : { ...DAY, pane: [f.w * 0.62 + (b.id.length * 37) % 90, f.h * 0.75, 9] };
      V.use(P);
      V.size(w, h, dpr);
      V.focal = h / (2 * Math.tan(LENS / 2));
      V.eye = { at: [f.w / 2, f.h / 2, 0], far: V.away(scale), yaw: 0, pitch: 0, ox: 0, oy: 0 };
      f.cells.forEach((q, i) => {
        if (q.k === 5) return;
        V!.a[i] = V!.b[i] = q.k; V!.t[i] = 0;
        V!.on[i] = q.on * smooth(q.t * 0.8, q.t * 0.8 + 0.12, b.p);
        V!.peg[i] = q.peg ? smooth(q.t * 0.7 + 0.12, q.t * 0.7 + 0.28, b.p) : 0;
      });
      V.cords = cords;
      if (b.id === "call") wire(b, f, tall);
      V.render();
      const W = V.gl.canvas.width, H = V.gl.canvas.height;
      if (c.width !== W || c.height !== H) (c.width = W), (c.height = H);
      const x = c.getContext("2d")!;
      x.clearRect(0, 0, W, H);
      x.drawImage(V.gl.canvas as HTMLCanvasElement, 0, 0);
      el.toggleAttribute("data-drawn", true);
    }
  }
  /** one call: a lamp, a cord to it, the other cord to whoever is wanted */
  function wire(b: Board, f: Form, tall: boolean) {
    const cols = tall ? 9 : 16, spot = ([c, r]: number[]) => (tall ? r * cols + Math.min(cols - 2, Math.round((c * cols) / 16)) + cols : r * cols + c), from = spot(CALL.from), to = spot(CALL.to);
    const p = b.p * RUN.call!, one = clamp((p - 1500) / 1300), two = clamp((p - 3600) / 1300), lamp = one >= 1 ? 0 : p < 300 ? 0 : calm.matches ? 1 : 0.5 + 0.5 * Math.sign(Math.sin((p - 300) / 105));
    V!.on[from] = lamp;
    const end = (i: number): V3 => [f.cells[i].x, f.cells[i].y + 5.05, 39];
    V!.cords = [reach([f.cells[from].x + 34, -70, 84], end(from), one, 1), reach([f.cells[from].x + 74, -70, 84], end(to), two, 0)];
    b.root.dataset.step = p < 1500 ? "1" : p < 3600 ? "2" : "3";
  }
  const all = () => boards.forEach((b) => b.near && draw(b));
  const tick = (t: number) => {
    raf = 0;
    let more = false;
    for (const b of boards) if (b.seen && b.p < 1) {
      b.from ||= t;
      b.p = calm.matches ? 1 : clamp((t - b.from) / RUN[b.id]!);
      draw(b);
      more ||= b.p < 1;
    }
    if (more) raf = requestAnimationFrame(tick);
  };
  const go = () => (raf ||= requestAnimationFrame(tick));
  const near = new IntersectionObserver((es) => es.forEach((e) => {
    const b = boards.find((q) => q.root === e.target)!;
    if (e.isIntersecting && !b.near) (b.near = true), start(), draw(b);
  }), { rootMargin: "900px 0px" }), seen = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const b = boards.find((q) => q.pics.some((p) => p.el === e.target))!;
    if (!V?.ready) return void setTimeout(() => (seen.unobserve(e.target), seen.observe(e.target)), 300);
    b.seen = true;
    seen.unobserve(e.target);
    go();
  }), { threshold: 0.35 });
  boards.forEach((b) => (near.observe(b.root), b.pics.forEach((p) => seen.observe(p.el))));
  figs.forEach((el, i) => el.querySelector("[data-again]")?.addEventListener("click", () => ((boards[i].p = 0), (boards[i].from = 0), (boards[i].seen = true), go())));
  new MutationObserver(all).observe(html, { attributes: true, attributeFilter: ["data-mode"] });
  let wide = 0;
  new ResizeObserver(() => { if (root.clientWidth !== wide) (wide = root.clientWidth), all(); }).observe(root);
  // for the pictures taken of these boards
  (root as HTMLElement & { boards?: unknown }).boards = { finish: () => boards.forEach((b) => ((b.near = b.seen = true), start(), (b.p = 1), draw(b))), ready: () => !!V?.ready };
}
