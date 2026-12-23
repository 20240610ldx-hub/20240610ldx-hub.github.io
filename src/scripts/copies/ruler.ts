/** The ten-times ruler (components/copies/TenRuler.astro): slide it, or set it on a figure, and it
 *  says what lies at its other end. */
export function initRuler(root: HTMLElement) {
  const film = root.querySelector<HTMLElement>("[data-film]");
  const slide = root.querySelector<HTMLInputElement>("[data-slide]");
  const read = root.querySelector<HTMLElement>("[data-read]");
  const plot = film?.parentElement;
  if (!film || !slide || !read || !plot) return;
  const zh = root.dataset.lang === "zh";
  const dots = Array.from(root.querySelectorAll<HTMLButtonElement>("button[data-v]")).map((el) => ({ el, v: Number(el.dataset.v), n: el.dataset.n ?? "" }));
  const num = (v: number) => (v >= 100 ? v.toFixed(0) : Number(v.toPrecision(3)).toString());
  /** the figure closest to a place on the scale, by proportion */
  const near = (v: number, not?: HTMLElement) =>
    dots.filter((d) => d.el !== not).reduce((a, b) => (Math.abs(Math.log(b.v / v)) < Math.abs(Math.log(a.v / v)) ? b : a));

  const set = (lg: number, on?: (typeof dots)[number]) => {
    lg = Math.max(0, Math.min(2, lg));
    film.style.left = `${((lg / 3) * 100).toFixed(3)}%`;
    slide.value = String(Math.round(lg * 1000));
    const left = 10 ** lg;
    const from = on ?? (Math.abs(Math.log(near(left).v / left)) < 0.012 ? near(left) : undefined);
    const v = from?.v ?? left, to = near(v * 10, from?.el);
    const k = to.v / v, exact = k.toFixed(1);
    for (const d of dots) d.el.toggleAttribute("data-hit", d === from || (d === to && Math.abs(k / 10 - 1) < 0.03));
    read.textContent = zh
      ? `左端：${from ? `${from.n} ${num(v)}` : num(v)}。右端：${num(v * 10)}。离得最近的是${to.n} ${num(to.v)}，为 ${exact} 倍。`
      : `Left end: ${from ? `${from.n}, ${num(v)}` : num(v)}. Right end: ${num(v * 10)}. Nearest figure: ${to.n}, ${num(to.v)}, a factor of ${exact}.`;
  };
  for (const d of dots) d.el.addEventListener("click", () => set(Math.log10(d.v), d));
  slide.addEventListener("input", () => set(Number(slide.value) / 1000));
  // by hand; let go close to a figure, it settles on it
  let grab = NaN;
  const lgAt = (e: PointerEvent) => ((e.clientX - plot.getBoundingClientRect().left) / plot.clientWidth) * 3;
  film.addEventListener("pointerdown", (e) => {
    grab = lgAt(e) - Number(slide.value) / 1000;
    film.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  film.addEventListener("pointermove", (e) => {
    if (!Number.isNaN(grab)) set(lgAt(e) - grab);
  });
  const drop = () => {
    if (Number.isNaN(grab)) return;
    grab = NaN;
    const lg = Number(slide.value) / 1000, d = near(10 ** lg);
    if (Math.abs(Math.log10(d.v) - lg) < 0.022 && d.v <= 100) set(Math.log10(d.v), d);
  };
  film.addEventListener("pointerup", drop);
  film.addEventListener("pointercancel", drop);
  const start = dots.find((d) => d.v === 32.7);
  if (start) set(Math.log10(start.v), start);
}
