/** The chart of places (components/cloth/Ranks.astro): the thread under the pointer, or the ones chosen. */
import { DECADES, nameOf, ranks } from "../../data/forms/cloth";
import type { Lang } from "../../i18n/ui";

const PALETTE = ["--ink", "--madder-3", "--indigo-3", "--weld-2", "--madder-2", "--indigo-2"];

export function initRanks(root: HTMLElement) {
  const lang = root.dataset.lang as Lang, zh = lang === "zh";
  const svg = root.querySelector<SVGSVGElement>("[data-chart-svg]")!;
  const hot = root.querySelector<SVGPathElement>("[data-hot]")!;
  const pickedGroup = root.querySelector<SVGGElement>("[data-picked]")!;
  const line = root.querySelector<HTMLOutputElement>("[data-line]")!;
  const picker = root.querySelector<HTMLElement>("[data-thread]")!;
  const paths = Array.from(svg.querySelectorAll<SVGPathElement>("[data-k]"));
  const R = Array.from({ length: DECADES }, (_, d) => ranks(d));
  root.dataset.live = "";

  let chosen: number[] = [];
  let hovered = -1;

  const formatOne = (k: number) => `${nameOf(k, lang)}${zh ? "：" : ": "}${R.map((r) => r[k]).join(zh ? "、" : ", ")}`;

  const renderPicked = () => {
    const NS = "http://www.w3.org/2000/svg";
    const nodes: SVGElement[] = [];
    chosen.forEach((k, idx) => {
      const src = paths[k];
      if (!src) return;
      const col = `var(${PALETTE[idx % PALETTE.length]})`;
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", src.getAttribute("d")!);
      p.style.setProperty("--c", col);
      nodes.push(p);

      // End marker dot at the 2010s terminal point
      const endPt = src.getPointAtLength(src.getTotalLength());
      const dot = document.createElementNS(NS, "circle");
      dot.setAttribute("cx", endPt.x.toFixed(1));
      dot.setAttribute("cy", endPt.y.toFixed(1));
      dot.setAttribute("r", "4.2");
      dot.style.setProperty("--c", col);
      nodes.push(dot);
    });
    pickedGroup.replaceChildren(...nodes);
  };

  const renderOutput = () => {
    if (hovered >= 0) {
      hot.setAttribute("d", paths[hovered].getAttribute("d")!);
      line.textContent = formatOne(hovered);
      return;
    }
    hot.setAttribute("d", "");
    if (!chosen.length) {
      line.textContent = "";
    } else if (chosen.length === 1) {
      line.textContent = formatOne(chosen[0]);
    } else {
      line.textContent = chosen.map(formatOne).join(zh ? "　｜　" : "  |  ");
    }
  };

  picker.addEventListener("picker-change", (e) => {
    chosen = (e as CustomEvent<{ selected: number[] }>).detail.selected;
    renderPicked();
    renderOutput();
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
    if (best !== hovered) {
      hovered = best;
      renderOutput();
    }
  });
  svg.addEventListener("pointerleave", () => {
    if (hovered !== -1) {
      hovered = -1;
      renderOutput();
    }
  });
}
