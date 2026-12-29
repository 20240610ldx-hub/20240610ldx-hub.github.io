/** The report's figures: fetch the silt when one is near, read out a year, and run the river of silt through its decades. */
import { mid, river, TALL, WIDE, type Flow } from "./river";

const smooth = (t: number) => t * t * (3 - 2 * t);

function fill(figs: HTMLElement[]) {
  const put = (el: HTMLElement) => el.querySelectorAll("image[data-href]").forEach((i) => (i.setAttribute("href", (i as SVGElement).dataset.href!), i.removeAttribute("data-href")));
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (put(e.target as HTMLElement), io.unobserve(e.target))), { rootMargin: "1400px 0px" });
  figs.forEach((q) => io.observe(q));
}

function years(svg: SVGSVGElement) {
  const said = svg.parentElement!.querySelector<HTMLElement>("[data-told]")!, lens = svg.querySelector<SVGRectElement>("[data-lens]")!;
  const list = JSON.parse(document.querySelector("[data-silt-years]")!.textContent!) as [string, number, number][];
  const x0 = Number(svg.dataset.x0), pitch = Number(svg.dataset.pitch), w = Number(svg.dataset.w), base = Number(svg.dataset.base), s = Number(svg.dataset.s), q = Number(svg.dataset.q);
  let last = -1;
  const at = (e: PointerEvent) => {
    const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(69, Math.floor((((e.clientX - r.left) / r.width) * w - x0) / pitch)));
    if (i === last) return;
    last = i;
    const [text, mm, water] = list[i];
    said.textContent = text;
    for (const [k, v] of [["x", x0 + i * pitch - 1], ["y", base - mm * s - 1], ["height", mm * s + water * q + 11]] as const) lens.setAttribute(k, v.toFixed(1));
  };
  svg.addEventListener("pointermove", at);
  svg.addEventListener("pointerdown", at);
}

function ledger(root: HTMLElement) {
  const zh = root.dataset.lang === "zh", flows = JSON.parse(root.dataset.flows!) as Flow[], calm = matchMedia("(prefers-reduced-motion: reduce)");
  const svgs = [...root.querySelectorAll<SVGSVGElement>("svg[data-shape]")].map((svg) => ({
    svg,
    shape: svg.dataset.shape === "wide" ? WIDE : TALL,
    path: svg.querySelector<SVGPathElement>("[data-river]")!,
    mud: svg.querySelector<SVGPatternElement>("[data-mud]")!,
    outs: [...svg.querySelectorAll<SVGGElement>("[data-out]")],
    nums: [...svg.querySelectorAll<SVGElement>("[data-n]")],
    nm: svg.querySelector<SVGElement>("[data-nm]")!,
  }));
  const buttons = [...root.querySelectorAll<HTMLButtonElement>("[data-when]")];
  const say = (x: number) => (zh ? x.toFixed(2) : Math.round(x * 100).toLocaleString("en-US"));
  let now = flows[flows.length - 1], from = now, to = flows.length - 1, t0 = 0, raf = 0, seen = false, tour = 0, run = 0, before = 0;
  const draw = () => {
    for (const s of svgs) {
      if (!s.svg.clientWidth) continue;
      s.path.setAttribute("d", river(now, s.shape));
      s.outs.forEach((g, i) => g.setAttribute("transform", s.shape.wide ? `translate(${mid(now, s.shape, i).toFixed(1)} 0)` : `translate(0 ${mid(now, s.shape, i).toFixed(1)})`));
      s.nums.forEach((el) => (el.textContent = say(Math.abs(now[Number(el.dataset.n)]))));
      s.nm.textContent = zh ? (now[5] >= 0 ? "淤下" : "冲出") : now[5] >= 0 ? "laid down" : "scoured";
    }
  };
  const frame = (t: number) => {
    raf = 0;
    if (!seen || document.hidden) return void (before = 0);
    if (before) run += Math.min(50, t - before) * 0.022;
    before = t;
    if (t0) {
      const k = Math.min(1, (t - t0) / 720), e = smooth(k);
      now = from.map((v, i) => v + (flows[to][i] - v) * e) as Flow;
      if (k === 1) (now = flows[to]), (t0 = 0);
      draw();
    }
    for (const s of svgs) if (s.svg.clientWidth) s.mud.setAttribute("patternTransform", `${s.shape.wide ? "" : "rotate(90) "}translate(${(run % 1024).toFixed(2)} 0)`);
    if (!calm.matches || t0) raf = requestAnimationFrame(frame);
  };
  const wake = () => (raf ||= requestAnimationFrame(frame));
  const go = (i: number) => {
    buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    from = now;
    to = i;
    if (calm.matches) return (now = flows[i]), draw();
    t0 = performance.now();
    wake();
  };
  const halt = () => (clearTimeout(tour), (tour = -1));
  buttons.forEach((b, i) => b.addEventListener("click", () => (halt(), go(i))));
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (!seen) return;
    before = 0;
    wake();
  }).observe(root);
  // the first time it is properly in view the decades run by once, from the first to the last
  if (!calm.matches) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (tour) return;
      let i = 0;
      const next = () => {
        go(i++);
        tour = i < flows.length ? window.setTimeout(next, i === 1 ? 1300 : 1150) : -1;
      };
      next();
    }, { threshold: 0.7 });
    io.observe(root);
  }
}

export function initFigures(report: HTMLElement) {
  fill([...report.querySelectorAll<HTMLElement>("[data-silt-fig]")]);
  report.querySelectorAll<SVGSVGElement>("[data-years]").forEach(years);
  report.querySelectorAll<HTMLElement>("[data-ledger]").forEach(ledger);
}
