/** The chart of places (components/cloth/Ranks.astro): the thread under the pointer, or the one chosen. */
import { DECADES, nameOf, ranks } from "../../data/forms/cloth";
import type { Lang } from "../../i18n/ui";

export function initRanks(root: HTMLElement) {
  const lang = root.dataset.lang as Lang, zh = lang === "zh";
  const svg = root.querySelector("svg")!, hot = root.querySelector<SVGPathElement>("[data-hot]")!, line = root.querySelector<HTMLOutputElement>("[data-line]")!;
  const list = root.querySelector<HTMLSelectElement>("[data-thread]")!;
  const paths = Array.from(root.querySelectorAll<SVGPathElement>("[data-k]"));
  const R = Array.from({ length: DECADES }, (_, d) => ranks(d));
  root.dataset.live = "";
  let chosen = -1, shown = -1;
  const show = (k: number) => {
    if (k === shown) return;
    shown = k;
    hot.setAttribute("d", k < 0 ? "" : paths[k].getAttribute("d")!);
    line.textContent = k < 0 ? "" : `${nameOf(k, lang)}${zh ? "：" : ": "}${R.map((r) => r[k]).join(zh ? "、" : ", ")}`;
  };
  list.addEventListener("change", () => {
    chosen = list.value === "" ? -1 : Number(list.value);
    show(chosen);
  });
  // where the curves run, sampled once: a pointer asks for the nearest at its place across
  let runs: { x: number; ys: number[] }[] = [];
  const sample = () => {
    const n = 61, box = paths[0].getBBox();
    runs = Array.from({ length: n }, (_, i) => ({ x: box.x + (box.width * i) / (n - 1), ys: [] }));
    for (const p of paths) {
      const len = p.getTotalLength();
      let at = 0, q = p.getPointAtLength(0);
      for (const r of runs) {
        while (q.x < r.x - 0.5 && at < len) q = p.getPointAtLength((at += 5));
        r.ys.push(q.y);
      }
    }
  };
  svg.addEventListener("pointermove", (e) => {
    if (!runs.length) sample();
    const m = svg.getScreenCTM();
    if (!m) return;
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const r = runs.reduce((a, b) => (Math.abs(b.x - at.x) < Math.abs(a.x - at.x) ? b : a));
    let best = -1, far = 9;
    r.ys.forEach((y, k) => {
      const d = Math.abs(y - at.y);
      if (d < far) [best, far] = [k, d];
    });
    show(best < 0 ? chosen : best);
  });
  svg.addEventListener("pointerleave", () => show(chosen));
}
