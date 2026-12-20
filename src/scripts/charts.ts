/**
 * The analysis figures' behaviour (components/AnChart.astro): the measure switch, a tooltip for
 * any mark that carries data-tip (pointer or keyboard focus), and on line charts a crosshair that
 * reads every line's value for the year under the pointer.
 */
export function initCharts() {
  const tip = document.createElement("div");
  tip.className = "chart-tip";
  tip.setAttribute("role", "status");
  tip.hidden = true;
  document.body.append(tip);
  const show = (el: HTMLElement) => {
    tip.textContent = el.dataset.tip ?? "";
    tip.hidden = false;
    const r = el.getBoundingClientRect();
    const w = tip.offsetWidth;
    const x = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2));
    const y = r.top - tip.offsetHeight - 10;
    tip.style.left = `${x}px`;
    tip.style.top = `${y < 8 ? r.bottom + 10 : y}px`;
  };
  const hide = () => (tip.hidden = true);

  document.querySelectorAll<HTMLElement>("[data-chart]").forEach((fig) => {
    fig.querySelectorAll<HTMLButtonElement>("[data-series]").forEach((b, _, all) =>
      b.addEventListener("click", () => {
        fig.dataset.s = b.dataset.series;
        all.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      }),
    );
    fig.querySelectorAll<HTMLElement>("[data-tip]").forEach((el) => {
      el.addEventListener("pointerenter", () => show(el));
      el.addEventListener("pointerleave", hide);
      el.addEventListener("focus", () => show(el));
      el.addEventListener("blur", hide);
    });
    fig.querySelectorAll<HTMLElement>(".lplot").forEach((plot) => {
      const box = plot.querySelector<HTMLElement>(".lbox")!;
      const cross = plot.querySelector<HTMLElement>(".cross")!;
      const out = plot.querySelector<HTMLElement>(".readout")!;
      const years = JSON.parse(plot.dataset.years ?? "[]") as number[];
      const lines = JSON.parse(plot.dataset.lines ?? "[]") as { label: string; v: (number | null)[] }[];
      const nf = new Intl.NumberFormat(document.documentElement.lang.startsWith("zh") ? "zh-CN" : "en-US");
      box.addEventListener("pointermove", (e) => {
        const r = box.getBoundingClientRect();
        const k = Math.round(((e.clientX - r.left) / r.width) * (years.length - 1));
        if (k < 0 || k >= years.length) return;
        const x = (k / (years.length - 1)) * 100;
        cross.hidden = out.hidden = false;
        cross.style.left = `${x}%`;
        const rows = lines.filter((l) => l.v[k] != null).map((l) => `<span>${l.label}</span><b>${nf.format(l.v[k]!)}</b>`);
        out.innerHTML = `<strong>${years[k]}</strong><span class="ro">${rows.join("")}</span>`;
        out.style.left = x > 60 ? "auto" : `calc(${x}% + 12px)`;
        out.style.right = x > 60 ? `calc(${100 - x}% + 12px)` : "auto";
      });
      box.addEventListener("pointerleave", () => (cross.hidden = out.hidden = true));
    });
  });
  addEventListener("scroll", hide, { passive: true });
}
