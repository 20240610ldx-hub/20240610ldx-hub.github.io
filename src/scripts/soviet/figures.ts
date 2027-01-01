/**
 * What the reader works in the Soviet study's report (components/soviet/*.astro). Each figure carries data-su-fig and is
 * set going on its own; without this script the drawings stand as they are and the answers are in the open.
 */
import { scale, path, f1, range } from "../../lib/soviet-plot";

const $ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => root.querySelector<T>(sel)!;
const $$ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => Array.from(root.querySelectorAll<T>(sel));
const data = <T>(root: ParentNode) => JSON.parse($(root, "script[data-json]").textContent || "{}") as T;
const press = (set: HTMLElement[], on: HTMLElement) => set.forEach((b) => b.setAttribute("aria-pressed", String(b === on)));
const reveal = (root: ParentNode) => $$(root, "[data-hide]").forEach((e) => e.setAttribute("data-show", ""));
const zhOf = (root: HTMLElement) => root.dataset.lang === "zh";
/* ───────── 1. draw the line, then see it ───────── */
function guess(fig: HTMLElement) {
  const box = $(fig, ".guess");
  const [y0, y1] = JSON.parse(box.dataset.years!) as number[];
  // [year, ratio] pairs: the series has no war years, so a year is not an index
  const truth = new Map(JSON.parse(box.dataset.values!) as [number, number][]);
  const zh = zhOf(fig);
  const at = (yr: number) => truth.get(yr)!;
  const mine = new Map<number, number>();
  const show = $<HTMLButtonElement>(box, "[data-show-truth]"), say = $(box, "[data-say]");
  const svgs = $$<SVGSVGElement>(box, "svg.plot");
  const opening = say.textContent;

  const redraw = () => {
    const years = range(y0, y1);
    // between the years the reader touched, straight lines
    const touched = [...mine.keys()].sort((a, b) => a - b);
    const values = years.map((yr) => {
      if (!touched.length || yr > touched[touched.length - 1]) return yr === y0 ? at(y0) : null;
      if (mine.has(yr)) return mine.get(yr)!;
      const b = touched.find((t) => t > yr)!, a = [...touched].reverse().find((t) => t < yr);
      const [ya, va] = a === undefined ? [y0, at(y0)] : [a, mine.get(a)!];
      return va + ((mine.get(b)! - va) * (yr - ya)) / (b - ya);
    });
    for (const svg of svgs) {
      const [l, r, t, b] = JSON.parse(svg.dataset.box!) as number[];
      $<SVGPathElement>(svg, "[data-mine]").setAttribute("d", path(years, values, scale(y0, y1, l, r), scale(0, 100, b, t)));
    }
    const far = touched.length ? touched[touched.length - 1] : y0;
    show.disabled = far < 1975;
    if (!box.hasAttribute("data-shown"))
      say.textContent = !touched.length ? opening : far < 1975 ? (zh ? `画到 ${far} 年了，至少画过 1975 年。` : `You are at ${far}; draw at least past 1975.`) : zh ? "可以看实测了，也可以继续画到 1991 年。" : "You can see the figures now, or go on to 1991.";
  };

  for (const svg of svgs) {
    const pad = $<SVGRectElement>(svg, "[data-pad]");
    let drawing = false, last: [number, number] | null = null;
    const put = (e: PointerEvent) => {
      const [l, r, t, b, w] = JSON.parse(svg.dataset.box!) as number[];
      const rect = svg.getBoundingClientRect(), k = w / rect.width;
      const px = (e.clientX - rect.left) * k, py = (e.clientY - rect.top) * k;
      const yr = Math.round(scale(l, r, y0, y1)(Math.max(l, Math.min(r, px))));
      const v = Math.max(0, Math.min(100, scale(b, t, 0, 100)(py)));
      if (yr <= y0) return;
      // fill the years skipped by a quick stroke
      if (last && Math.abs(yr - last[0]) > 1) for (const m of range(Math.min(yr, last[0]) + 1, Math.max(yr, last[0]) - 1)) mine.set(m, last[1] + ((v - last[1]) * (m - last[0])) / (yr - last[0]));
      mine.set(yr, v);
      last = [yr, v];
      redraw();
    };
    pad.addEventListener("pointerdown", (e) => {
      drawing = true;
      last = null;
      pad.setPointerCapture(e.pointerId);
      put(e);
    });
    pad.addEventListener("pointermove", (e) => drawing && put(e));
    for (const ev of ["pointerup", "pointercancel"] as const) pad.addEventListener(ev, () => (drawing = false));
  }

  const kb = $<HTMLInputElement>(box, "[data-kb]"), kbOut = $(box, "[data-kb-out]");
  kb.addEventListener("input", () => {
    kbOut.textContent = `${kb.value}%`;
    mine.clear();
    mine.set(1975, Number(kb.value));
    redraw();
  });
  show.addEventListener("click", () => {
    box.setAttribute("data-shown", "");
    reveal(box);
    const g = mine.get(1975) ?? [...mine.entries()].sort((a, b) => Math.abs(a[0] - 1975) - Math.abs(b[0] - 1975))[0]?.[1];
    const real = at(1975), d = g === undefined ? 0 : g - real;
    say.textContent =
      g === undefined ? "" : zh
        ? `你画的 1975 年是 ${g.toFixed(0)}%，实测 ${real}%，${Math.abs(d) < 3 ? "几乎正中。" : d > 0 ? `高估了 ${d.toFixed(0)} 个百分点。` : `低估了 ${(-d).toFixed(0)} 个百分点。`}比值从 1975 年起再没有回到过这个高度。`
        : `You drew ${g.toFixed(0)}% for 1975 and the figure is ${real}%: ${Math.abs(d) < 3 ? "almost exactly right." : d > 0 ? `${d.toFixed(0)} points too high.` : `${(-d).toFixed(0)} points too low.`} The ratio never got back to that height.`;
  });
  $(box, "[data-again]").addEventListener("click", () => {
    mine.clear();
    box.removeAttribute("data-shown");
    $$(box, "[data-hide]").forEach((e) => e.removeAttribute("data-show"));
    kb.value = "50";
    kbOut.textContent = "50%";
    redraw();
  });
  redraw();
}

/* ───────── 2. ratio scale or even scale ───────── */
function switcher(fig: HTMLElement) {
  const tabs = $$(fig, "button[data-view]");
  for (const b of tabs)
    b.addEventListener("click", () => {
      press(tabs, b);
      $$(fig, "[data-pane]").forEach((p) => (p.hidden = p.dataset.pane !== b.dataset.view));
    });
}

/* ───────── 3. change the production function ───────── */
function elasticity(fig: HTMLElement) {
  const d = data<{ gy: number[]; gk: number[]; ces: number[] }>(fig);
  const zh = zhOf(fig);
  // the wide drawing and the narrow one are both kept up to date; the style sheet shows one of them
  const svgs = $$<SVGSVGElement>(fig, "svg.plot");
  const modes = $$(fig, "button[data-mode]"), slider = $<HTMLInputElement>(fig, "[data-alpha]"), out = $(fig, "[data-alpha-out]");
  let mode = "cd";
  const draw = () => {
    const a = Number(slider.value);
    const tfp = mode === "ces" ? d.ces : d.gy.map((g, i) => g - a * d.gk[i]);
    out.textContent = a.toFixed(2);
    $(fig, "[data-alpha-box]").toggleAttribute("data-off", mode === "ces");
    slider.disabled = mode === "ces";
    for (const svg of svgs) {
      const [lo, hi, r0, r1] = JSON.parse(svg.dataset.scale!) as number[];
      const y = scale(lo, hi, r0, r1);
      tfp.forEach((v, i) => {
        const bar = $<SVGRectElement>(svg, `[data-tfp="${i}"]`), t = $<SVGTextElement>(svg, `[data-tfp-v="${i}"]`);
        bar.setAttribute("y", f1(Math.min(y(v), y(0))));
        bar.setAttribute("height", f1(Math.abs(y(v) - y(0))));
        t.setAttribute("y", f1(v >= 0 ? y(v) - 6 : y(v) + 15));
        t.textContent = `${v > 0 ? "+" : ""}${v.toFixed(1)}`;
      });
    }
    const last = tfp[3], fell = tfp[0] - last;
    $(fig, "[data-say]").textContent =
      mode === "ces"
        ? zh ? "弹性 0.37：四个时期 TFP 都在 1.1% 上下，几乎没有下降。增速下滑的账，记在“资本越多、每多一单位越不顶用”上。" : "At 0.37, TFP stays near 1.1% in all four periods. The slowdown is then charged to capital that yields less the more of it there is."
        : zh
          ? `α = ${a.toFixed(2)}：TFP 从 1950 年代的 ${tfp[0].toFixed(1)}% 降到 1980 年代的 ${last.toFixed(1)}%，降了 ${fell.toFixed(1)} 个点${last < 0 ? "，读作“生产率在倒退”" : ""}。`
          : `With α = ${a.toFixed(2)}, TFP goes from ${tfp[0].toFixed(1)}% in the 1950s to ${last.toFixed(1)}% in the 1980s, down ${fell.toFixed(1)} points${last < 0 ? ", which reads as productivity going backwards" : ""}.`;
  };
  for (const b of modes)
    b.addEventListener("click", () => {
      mode = b.dataset.mode!;
      press(modes, b);
      draw();
    });
  slider.addEventListener("input", draw);
  draw();
}

/* ───────── 4. the planner ───────── */
function planner(fig: HTMLElement) {
  const d = data<{ rho: number; c6: number; tfp: number; k0: number; share50: number; gk: number[]; gy: number[]; years: number[]; ky1985: number; names: string[] }>(fig);
  const zh = zhOf(fig);
  const inputs = $$<HTMLInputElement>(fig, "input[data-gk]");
  const sigmaBtns = $$(fig, "button[data-sigma]");
  let sigma = "ces";
  const ces = (k: number) => (d.c6 * k ** d.rho + 1 - d.c6) ** (1 / d.rho);
  const cd = (k: number) => k ** d.share50;
  const run = (gk: number[], f: (k: number) => number) => {
    let k = d.k0, y = 1, t = 0;
    const pts: [number, number][] = [[0, 1]];
    gk.forEach((g, i) => {
      for (let s = 0; s < d.years[i]; s++) {
        const k1 = k * Math.exp(g);
        y *= (f(k1) / f(k)) * Math.exp(d.tfp);
        k = k1;
        pts.push([++t, y]);
      }
    });
    return { y, k: k / d.k0, pts };
  };
  // the capital-output ratio in units of years of output, anchored so that the actual path under the estimated
  // function reaches 4.9 in 1985, the figure Easterly and Fischer give
  const actual = run(d.gk, ces);
  const k85 = (() => {
    let k = 1, y = 1, t = 0, kk = d.k0;
    for (let i = 0; i < d.gk.length; i++)
      for (let s = 0; s < d.years[i] && t < 35; s++, t++) {
        const k1 = kk * Math.exp(d.gk[i]);
        y *= (ces(k1) / ces(kk)) * Math.exp(d.tfp);
        k *= Math.exp(d.gk[i]);
        kk = k1;
      }
    return { k, y };
  })();
  const ky0 = d.ky1985 / (k85.k / k85.y);
  // labour force growth and depreciation; with these the actual path runs from about 20% of output invested in the
  // 1950s to about 32% in 1987, as in Figure 5 of Easterly and Fischer
  const LABOUR = 0.013, DEPR = 0.01;
  const shares = (res: { y: number; k: number }, lastG: number) => {
    const ky = ky0 * (res.k / res.y);
    return { ky, inv: ky * (lastG + LABOUR + DEPR) };
  };
  const base = { ...shares(actual, d.gk[d.gk.length - 1]), y: actual.y };

  const svg = $<SVGSVGElement>(fig, "[data-chart-y]");
  const draw = () => {
    const gk = inputs.map((i) => Number(i.value) / 100);
    inputs.forEach((i, k) => ($(fig, `[data-gk-out="${k}"]`).textContent = `${Number(i.value).toFixed(1)}%`));
    const f = sigma === "ces" ? ces : cd;
    const res = run(gk, f), was = run(d.gk, f);
    const s = shares(res, gk[gk.length - 1]);
    const cons = res.y * Math.max(0, 1 - s.inv);
    $(fig, "[data-y]").textContent = (res.y * 100).toFixed(0);
    $(fig, "[data-ky]").textContent = s.ky.toFixed(1);
    $(fig, "[data-inv]").textContent = s.inv > 0.99 ? (zh ? "超过全部产出" : "more than all of it") : `${(s.inv * 100).toFixed(0)}%`;
    // consumption per worker against what was left in 1950
    const inv0 = ky0 * (d.gk[0] + LABOUR + DEPR);
    $(fig, "[data-c]").textContent = ((cons / (1 - inv0)) * 100).toFixed(0);
    const W = 420, H = 210, x = scale(0, 37, 36, W - 10), top = Math.max(res.pts[res.pts.length - 1][1], was.pts[was.pts.length - 1][1], 2);
    const y = scale(0, top * 1.08, H - 22, 8);
    const line = (pts: [number, number][]) => pts.map(([a, b], i) => `${i ? "L" : "M"}${x(a).toFixed(1)} ${y(b).toFixed(1)}`).join("");
    const ticks = [1, 2, 3, 4, 5, 6].filter((v) => v <= top * 1.08);
    svg.innerHTML =
      ticks.map((v) => `<path class="grid" d="M36 ${f1(y(v))}H${W - 10}"/><text class="dim" x="30" y="${f1(y(v) + 4)}" text-anchor="end">${v * 100}</text>`).join("") +
      [0, 10, 20, 30].map((v) => `<text class="dim" x="${f1(x(v))}" y="${H - 6}" text-anchor="middle">${1950 + v}</text>`).join("") +
      `<path class="line thin gray dash" d="${line(was.pts)}"/><path class="line red" d="${line(res.pts)}"/>`;
    const extraY = (res.y / was.y - 1) * 100, extraK = (res.k / was.k - 1) * 100;
    $(fig, "[data-say]").textContent = Math.abs(extraK) < 2
      ? zh ? `照实际走：1987 年劳均产出是 1950 年的 ${(base.y).toFixed(1)} 倍，资本产出比升到 ${base.ky.toFixed(1)}。改一改滑块试试。` : `The actual path: output per worker in 1987 is ${base.y.toFixed(1)} times that of 1950, with a capital–output ratio of ${base.ky.toFixed(1)}. Move a slider.`
      : zh
        ? `你的资本存量比实际${extraK > 0 ? "多" : "少"} ${Math.abs(extraK).toFixed(0)}%，产出只${extraY > 0 ? "多" : "少"} ${Math.abs(extraY).toFixed(0)}%，投资要占产出的 ${(s.inv * 100).toFixed(0)}%。${sigma === "ces" && extraK > 20 && extraY < extraK / 4 ? "这就是递减回报。" : ""}`
        : `Your capital stock is ${Math.abs(extraK).toFixed(0)}% ${extraK > 0 ? "larger" : "smaller"} than the actual one, output only ${Math.abs(extraY).toFixed(0)}% ${extraY > 0 ? "higher" : "lower"}, and investment takes ${(s.inv * 100).toFixed(0)}% of output. ${sigma === "ces" && extraK > 20 && extraY < extraK / 4 ? "That is diminishing returns." : ""}`;
  };
  inputs.forEach((i) => i.addEventListener("input", draw));
  for (const b of $$(fig, "button[data-preset]"))
    b.addEventListener("click", () => {
      inputs.forEach((i, k) => (i.value = b.dataset.preset === "actual" ? (d.gk[k] * 100).toFixed(1) : b.dataset.preset === "rush" ? "9" : "3"));
      draw();
    });
  for (const b of sigmaBtns)
    b.addEventListener("click", () => {
      sigma = b.dataset.sigma!;
      press(sigmaBtns, b);
      draw();
    });
  draw();
}

/* ───────── 5. the nail works ───────── */
function nails(fig: HTMLElement) {
  const zh = zhOf(fig);
  // three sizes: kg a nail, price a nail, nails wanted a shift
  const kinds = [
    { kg: 0.002, price: 0.015, want: 150000, len: 22, w: 3 },
    { kg: 0.01, price: 0.08, want: 50000, len: 46, w: 6 },
    { kg: 0.05, price: 0.5, want: 4000, len: 96, w: 11 },
  ];
  const STEEL = 1000;
  // what the manager chooses under each measure (kg of steel to each size)
  const choose: Record<string, number[]> = {
    tons: [0, 0, STEEL], count: [STEEL, 0, 0], value: [0, 0, STEEL], sales: [300, 500, 200],
  };
  // weight favours the heaviest nail, and so does this price list, which pays most per kilogram for it (10 against 7.5
  // and 8 roubles)
  const made = (m: string) => choose[m].map((kg, i) => Math.round(kg / kinds[i].kg));
  const text: Record<string, [string, string]> = {
    tons: ["按吨：钢都打成大钉，报表漂亮，小钉一根没有。", "By weight: all the steel goes into big nails. The report looks fine; there are no small ones."],
    count: ["按件数：全打最小的，五十万根，中号大号全缺。", "By number: half a million of the smallest, none of the other sizes."],
    value: ["按产值：计划价目表里大钉每公斤最贵，厂长就只做大钉。价格一错，指标跟着错。", "By value: the price list pays most per kilogram for the big nail, so that is all he makes. A wrong price makes a wrong target."],
    sales: ["按卖出多少：买家不要的卖不掉，厂长只好照需求分钢。", "By sales: what nobody wants does not sell, so the steel follows the orders."],
  };
  const unit: Record<string, (c: number[]) => string> = {
    tons: (c) => `${((c[0] * kinds[0].kg + c[1] * kinds[1].kg + c[2] * kinds[2].kg) / 1000).toFixed(1)} ${zh ? "吨" : "t"}`,
    count: (c) => `${(c[0] + c[1] + c[2]).toLocaleString(zh ? "zh-CN" : "en-US")} ${zh ? "根" : ""}`,
    value: (c) => `${Math.round(c.reduce((s, n, i) => s + n * kinds[i].price, 0)).toLocaleString()} ${zh ? "卢布" : "roubles"}`,
    sales: (c) => `${Math.round(100 * c.reduce((s, n, i) => s + Math.min(n, kinds[i].want) * kinds[i].price, 0) / kinds.reduce((s, k) => s + k.want * k.price, 0))}%`,
  };
  const svg = $<SVGSVGElement>(fig, "[data-yard]");
  const btns = $$(fig, "button[data-metric]");
  const draw = (m: string) => {
    const counts = made(m);
    const met = counts.reduce((s, n, i) => s + Math.min(n, kinds[i].want) / kinds[i].want, 0) / 3;
    $(fig, "[data-rep]").textContent = unit[m](counts);
    $(fig, "[data-cnt]").textContent = (counts[0] + counts[1] + counts[2]).toLocaleString(zh ? "zh-CN" : "en-US");
    $(fig, "[data-met]").textContent = `${Math.round(met * 100)}%`;
    $(fig, "[data-say]").textContent = text[m][zh ? 0 : 1];
    // nails in three bays, one drawn for about so many
    const per = [5000, 1600, 500];
    let out = `<path d="M0 232H640" stroke="var(--su-ink)" stroke-width="2"/>`;
    const names = zh ? ["小钉", "中钉", "大钉"] : ["Small", "Medium", "Large"];
    counts.forEach((n, i) => {
      const x0 = 20 + i * 210, k = kinds[i];
      const icons = Math.min(n ? Math.max(1, Math.round(n / per[i])) : 0, [98, 32, 8][i]);
      const cols = i === 0 ? 14 : i === 1 ? 8 : 4, dx = i === 0 ? 13 : i === 1 ? 23 : 44, dy = i === 0 ? 27 : i === 1 ? 54 : 104;
      for (let j = 0; j < icons; j++) {
        const cx = x0 + (j % cols) * dx, cy = 226 - Math.floor(j / cols) * dy - k.len;
        out += `<path d="M${cx - k.w} ${cy}H${cx + k.w}L${cx + k.w / 2.4} ${cy + k.w * 0.9}L${cx + 0.6} ${cy + k.len}L${cx - 0.6} ${cy + k.len}L${cx - k.w / 2.4} ${cy + k.w * 0.9}Z" fill="${m === "sales" ? "var(--su-steel)" : "var(--su-red)"}"/>`;
      }
      out += `<text x="${x0}" y="252">${names[i]} · ${n ? `${n.toLocaleString(zh ? "zh-CN" : "en-US")}` : zh ? "没有" : "none"}</text>`;
    });
    svg.innerHTML = out;
  };
  for (const b of btns)
    b.addEventListener("click", () => {
      press(btns, b);
      draw(b.dataset.metric!);
    });
  draw("tons");
}

/* ───────── 6. the ratchet ───────── */
function ratchet(fig: HTMLElement) {
  const zh = zhOf(fig);
  const CAP = 130, KEEP = 0.8, ROUNDS = 6;
  const input = $<HTMLInputElement>(fig, "[data-output]"), out = $(fig, "[data-out]"), submit = $<HTMLButtonElement>(fig, "[data-submit]");
  let year = 1, target = 100, bonus = 0;
  let log: { t: number; o: number }[] = [];
  const pay = (o: number, t: number) => (o >= t ? 20 + Math.round(o - t) : 0);
  const svg = $<SVGSVGElement>(fig, "[data-chart-r]");
  const chart = () => {
    const x = scale(0, ROUNDS, 34, 416), y = scale(80, 150, 196, 10);
    let out = [100, 110, 120, 130].map((v) => `<path class="grid" d="M34 ${f1(y(v))}H416"/><text class="dim" x="28" y="${f1(y(v) + 4)}" text-anchor="end">${v}</text>`).join("");
    out += `<path class="grid" d="M34 ${f1(y(CAP))}H416" stroke-dasharray="4 4"/><text class="dim" x="416" y="${f1(y(CAP) - 5)}" text-anchor="end">${zh ? "产能上限 130" : "capacity 130"}</text>`;
    log.forEach((r, i) => {
      const cx = x(i + 0.5);
      out += `<rect x="${f1(cx - 18)}" width="36" y="${f1(y(r.o))}" height="${f1(y(80) - y(r.o))}" fill="${r.o >= r.t ? "var(--su-steel)" : "var(--su-red)"}"/>`;
      out += `<path d="M${f1(cx - 24)} ${f1(y(r.t))}h48" stroke="var(--su-ink)" stroke-width="3"/>`;
      out += `<text class="dim" x="${f1(cx)}" y="212" text-anchor="middle">${zh ? `第 ${i + 1} 年` : `Y${i + 1}`}</text>`;
    });
    out += `<text class="dim" x="36" y="24">${zh ? "柱：你报的产量；横线：当年指标" : "Bar: your report; line: that year’s target"}</text>`;
    svg.innerHTML = out;
  };
  const show = () => {
    const o = Number(input.value);
    out.textContent = String(o);
    $(fig, "[data-year-label]").textContent = year > ROUNDS ? (zh ? "任期结束" : "Term over") : zh ? `第 ${year} 年` : `Year ${year}`;
    $(fig, "[data-target]").textContent = String(Math.round(target));
    const next = target + KEEP * Math.max(0, o - target);
    $(fig, "[data-preview]").textContent = year > ROUNDS ? "" : zh ? `今年奖金 ${pay(o, target)}；明年指标 ${Math.round(next)}${next > CAP ? "（超过产能！）" : ""}` : `Bonus this year ${pay(o, target)}; next year’s target ${Math.round(next)}${next > CAP ? " (beyond capacity!)" : ""}`;
    $(fig, "[data-bonus]").textContent = String(bonus);
    $(fig, "[data-hidden-cap]").textContent = String(log.reduce((s, r) => s + (CAP - r.o), 0));
    submit.disabled = year > ROUNDS;
    input.disabled = year > ROUNDS;
  };
  input.addEventListener("input", show);
  submit.addEventListener("click", () => {
    const o = Number(input.value);
    log.push({ t: target, o });
    bonus += pay(o, target);
    target += KEEP * Math.max(0, o - target);
    year++;
    show();
    chart();
    const say = $(fig, "[data-say]");
    if (year > ROUNDS) {
      const hidden = log.reduce((s, r) => s + (CAP - r.o), 0), missed = log.filter((r) => r.o < r.t).length;
      say.textContent = zh
        ? `任期合计奖金 ${bonus}，${missed ? `有 ${missed} 年没完成指标` : "年年完成指标"}，藏起来的产能累计 ${hidden}。${missed ? "超得太狠，后面的指标就压过了产能。" : hidden > 90 ? "稳拿奖金的办法，是让上级一直不知道你能做多少。" : "再试一次：少超一点，看奖金有没有变少。"}`
        : `Bonuses of ${bonus} over the term, ${missed ? `${missed} ${missed === 1 ? "year" : "years"} short of target` : "the target met every year"}, ${hidden} units of capacity never shown. ${missed ? "Overshoot too hard and later targets run past what the works can make." : hidden > 90 ? "The sure way to the bonus is never to let the ministry learn what you can do." : "Try again with smaller overshoots and see whether the bonus suffers."}`;
    } else say.textContent = o < target ? (zh ? "没完成指标，今年没奖金，但指标不会涨。" : "Missed: no bonus, but the target stays.") : zh ? `超额完成。棘轮咔哒一声：指标升到 ${Math.round(target)}。` : `Over target. The ratchet clicks: the target is now ${Math.round(target)}.`;
  });
  $(fig, "[data-reset]").addEventListener("click", () => {
    year = 1;
    target = 100;
    bonus = 0;
    log = [];
    input.value = "112";
    $(fig, "[data-say]").textContent = zh ? "这次试着每年只超一点点。" : "This time overshoot by only a little.";
    show();
    chart();
  });
  show();
  chart();
}

/* ───────── 7. the bailout ───────── */
function bailout(fig: HTMLElement) {
  const zh = zhOf(fig);
  const cases = zh
    ? [["第一轮：远东一家机床厂。已投 90，还需 10 才能投产。", ["投产后能收回 30", "停掉：90 全部报废", "1,200 名工人"]],
       ["第二轮：一家化肥厂。已投 70，追加 25。", ["投产后能收回 40", "停掉：还要付遣散费", "厂长是州委常委的熟人"]],
       ["第三轮：一座水电站扩建。预算超支一倍。", ["完工后能收回预算的一半", "停掉：上游移民已迁走", "部里签过责任书"]],
       ["第四轮：一家制鞋厂，鞋子卖不出去。", ["拨款可保住 800 个岗位", "停掉：仓库里的鞋也要处理", "明年还会来要钱"]],
       ["第五轮：两家钢厂同时来要钱。", ["两家都说是对方抢了原料", "停一家，另一家也难独撑", "都在产能最大的工业区"]],
       ["第六轮：年底，十一家厂的申请摆在桌上。", ["它们都见过你前面怎么决定", "财政部说钱只够一半", "人民代表大会下个月开会"]]]
    : [["Round 1: a machine-tool works in the Far East. 90 spent, 10 more to open.", ["Will earn back 30", "Close it and the 90 is lost", "1,200 workers"]],
       ["Round 2: a fertiliser works. 70 spent, 25 more.", ["Will earn back 40", "Closing means redundancy pay", "The director knows someone in the regional committee"]],
       ["Round 3: a hydro-electric extension, over budget by half again.", ["Will earn back half the budget", "The villages upstream have already moved", "The ministry signed for it"]],
       ["Round 4: a shoe factory whose shoes do not sell.", ["A grant keeps 800 jobs", "Closing leaves a warehouse of shoes", "It will be back next year"]],
       ["Round 5: two steelworks ask at once.", ["Each says the other took its ore", "Close one and the other can hardly stand", "Both in the biggest industrial region"]],
       ["Round 6: year’s end, eleven applications on the desk.", ["All have watched what you did before", "The finance ministry can cover half", "The congress meets next month"]]];
  const save = $<HTMLButtonElement>(fig, "[data-save]"), shut = $<HTMLButtonElement>(fig, "[data-shut]");
  let round = 0, spent = 0, lost = 0, bold = 4, saved = 0;
  const plants = $<SVGSVGElement>(fig, "[data-plants]");
  const draw = () => {
    plants.innerHTML = Array.from({ length: 40 }, (_, i) => {
      const x = 8 + (i % 10) * 39, y = 14 + Math.floor(i / 10) * 44, on = i < bold;
      return `<g transform="translate(${x} ${y})"><path d="M0 30V12l9 6v-6l9 6v-6l9 6V30Z" fill="${on ? "var(--su-red)" : "var(--su-gray)"}"/><rect x="24" y="0" width="5" height="18" fill="${on ? "var(--su-red)" : "var(--su-gray)"}"/></g>`;
    }).join("");
    $(fig, "[data-spent]").textContent = String(Math.round(spent));
    $(fig, "[data-lost]").textContent = String(Math.round(lost));
    const done = round >= cases.length;
    $(fig, "[data-case]").textContent = done ? (zh ? "年终结算" : "Year-end reckoning") : (cases[round][0] as string);
    const tally = zh
      ? [`六轮里拨款 ${saved} 次，叫停 ${cases.length - saved} 次`, `敢冒险的厂：开头 4 家，现在 ${bold} 家`, `花掉的钱和停工的代价，看两个累计数字`]
      : [`Paid ${saved} times and closed ${cases.length - saved} times in six rounds`, `Plants gambling: 4 at the start, ${bold} now`, "The two totals show the money spent and the cost of closures"];
    $(fig, "[data-facts]").innerHTML = (done ? tally : (cases[round][1] as string[])).map((t) => `<li>${t}</li>`).join("");
    save.disabled = shut.disabled = done;
  };
  const act = (pay: boolean) => {
    const n = 1 + Math.floor(bold / 6);
    if (pay) {
      spent += 12 * n;
      bold = Math.min(40, bold + 4 + saved);
      saved++;
    } else {
      lost += 10 * n + 4;
      bold = Math.max(2, bold - 4);
    }
    round++;
    draw();
    const say = $(fig, "[data-say]");
    if (round < cases.length) say.textContent = pay ? (zh ? "保住了。下一轮，敢冒险的厂又多了几家。" : "Saved. Next round a few more plants are gambling.") : zh ? "停了。代价很痛，但其他厂收敛了一点。" : "Closed. It hurts, and the others take note.";
    else
      say.textContent = saved >= 5
        ? zh ? `你几乎每次都救了：花掉 ${Math.round(spent)}，敢冒险的厂有 ${bold} 家。单看每一次，拨款都更划算；合在一起，预算约束就软了。` : `You nearly always paid: ${Math.round(spent)} spent and ${bold} plants gambling. Each decision was sensible; together they softened the budget.`
        : saved <= 1
          ? zh ? `你几乎都停了：代价 ${Math.round(lost)}，但敢冒险的厂只剩 ${bold} 家。问题是，在现实里，停工的代价由部长担着，保厂的收益立刻可见。` : `You nearly always closed: a cost of ${Math.round(lost)}, but only ${bold} plants gambling. The trouble is that in life the minister carries the cost of closing, and the benefit of saving shows at once.`
          : zh ? `有救有停：花 ${Math.round(spent)}，停工代价 ${Math.round(lost)}，敢冒险的厂 ${bold} 家。承诺“不救”要可信，靠的是决定权分开，而不是某一次的决心。` : `Some paid, some closed: ${Math.round(spent)} spent, ${Math.round(lost)} lost, ${bold} plants gambling. A threat not to pay is believed when the power to decide is divided, not when one minister is resolute.`;
  };
  save.addEventListener("click", () => act(true));
  shut.addEventListener("click", () => act(false));
  $(fig, "[data-reset]").addEventListener("click", () => {
    round = spent = lost = saved = 0;
    bold = 4;
    draw();
    $(fig, "[data-say]").textContent = zh ? "换一种策略试试。" : "Try another policy.";
  });
  draw();
}

/* ───────── 8. how many grew more slowly ───────── */
function stagnation(fig: HTMLElement) {
  const zh = zhOf(fig);
  const input = $<HTMLInputElement>(fig, "[data-guess]"), out = $(fig, "[data-guess-out]"), say = $(fig, "[data-say]");
  input.addEventListener("input", () => (out.textContent = input.value));
  $(fig, "[data-reveal-btn]").addEventListener("click", () => {
    const real = Number(say.dataset.answer), n = Number(say.dataset.n), g = Number(input.value);
    say.textContent = zh
      ? `实际是 ${real} 个（占 ${Math.round((100 * real) / n)}%）。你猜 ${g}${g < real / 2 ? "，远远低估了：停滞是常态。" : g > real * 1.3 ? "，高估了。" : "，相当接近。"}`
      : `The answer is ${real} (${Math.round((100 * real) / n)}%). You said ${g}${g < real / 2 ? ": far too low, stagnation is ordinary." : g > real * 1.3 ? ": too high." : ": close."}`;
    reveal(fig);
  });
}

/* ───────── 11. the oil switch ───────── */
function oil(fig: HTMLElement) {
  const zh = zhOf(fig);
  // billions of dollars; the current account is Table 3 of the 1990 study, 1986 to 1989
  const d = data<{ years: number[]; income: number[]; current: number[] }>(fig);
  const btn = $(fig, "[data-oil]");
  const base = d.income[d.years.indexOf(1984)];
  const gain = d.years.reduce((s, y, i) => (y >= 1985 ? s + (base - d.income[i]) : s), 0);
  const total = d.current.reduce((s, v) => s + v, 0), last = d.current[d.current.length - 1];
  // 亿: a billion is ten of them
  const yi = (bn: number) => Math.round(bn * 10);
  btn.addEventListener("click", () => {
    const on = btn.getAttribute("aria-pressed") !== "true";
    btn.setAttribute("aria-pressed", String(on));
    fig.toggleAttribute("data-on", on);
    $(fig, "[data-say]").textContent = on
      ? zh
        ? `五年多出约 ${Math.round(gain) * 10} 亿美元，比 1986—89 年硬通货经常账户的合计顺差（${yi(total)} 亿）大得多；1989 年单年的逆差是 ${yi(-last)} 亿。油价不跌，危机多半会推迟，但价格、补贴和软预算照旧。`
        : `Five years would have brought in about $${Math.round(gain)}bn more, far above the $${total.toFixed(1)}bn surplus on the convertible current account summed over 1986–89; in 1989 alone it was $${(-last).toFixed(1)}bn in deficit. Without the fall the crisis would probably have come later, with prices, subsidies and soft budgets unchanged.`
      : zh
        ? `1985—1989 年的石油收入比停在 1984 年的水平少了约 ${Math.round(gain) * 10} 亿美元。`
        : `From 1985 to 1989 oil brought in about $${Math.round(gain)}bn less than it would have at the 1984 level.`;
  });
}

/* ───────── 13. order the republics ───────── */
function sortable(fig: HTMLElement) {
  const btns = $$(fig, "button[data-sort]"), box = $(fig, ".reps");
  for (const b of btns)
    b.addEventListener("click", () => {
      press(btns, b);
      const k = b.dataset.sort!;
      $$(box, ".row")
        .sort((a, z) => Number(z.dataset[k]) - Number(a.dataset[k]))
        .forEach((r) => box.append(r));
    });
}

/* ───────── 14. the court ───────── */
function court(fig: HTMLElement) {
  const zh = zhOf(fig);
  const cases = $$(fig, "[data-case]");
  const names: Record<string, string> = zh ? { true: "像是真的", half: "半真半假", open: "说不准" } : { true: "True", half: "Half true", open: "Cannot say" };
  const votes = new Map<HTMLElement, string>();
  for (const c of cases) {
    const btns = $$(c, "button[data-vote]");
    for (const b of btns)
      b.addEventListener("click", () => {
        press(btns, b);
        votes.set(c, b.dataset.vote!);
        reveal(c);
        const v = c.dataset.verdict!;
        $(c, "[data-you]").textContent = v === b.dataset.vote ? (zh ? "你和证据一致" : "You agree with the evidence") : zh ? `你投的是“${names[b.dataset.vote!]}”` : `You voted “${names[b.dataset.vote!]}”`;
        if (votes.size === cases.length) {
          const hit = [...votes].filter(([el, v]) => el.dataset.verdict === v).length;
          $(fig, "[data-score]").textContent = zh ? `五条里有 ${hit} 条你和证据判得一样。笑话抓得住现象，原因和分寸得靠数字。` : `You and the evidence agreed on ${hit} of five. A joke catches the thing; the cause and the size need figures.`;
        }
      });
  }
}

/* ───────── 15. put the reforms in order ───────── */
function sequence(fig: HTMLElement) {
  const zh = zhOf(fig);
  const list = $(fig, "[data-steps]"), say = $(fig, "[data-say]");
  const order = () => $$(list, ".step").map((s) => s.dataset.k!);
  list.addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest("button");
    const li = b?.closest<HTMLElement>(".step");
    if (!b || !li) return;
    const up = b.hasAttribute("data-up");
    const other = (up ? li.previousElementSibling : li.nextElementSibling) as HTMLElement | null;
    if (!other) return;
    list.insertBefore(up ? li : other, up ? other : li);
    b.focus();
  });
  // how many pairs stand in the same order
  const agree = (mine: string[], theirs: string[]) => {
    let same = 0, all = 0;
    for (let i = 0; i < mine.length; i++)
      for (let j = i + 1; j < mine.length; j++, all++) if (theirs.indexOf(mine[i]) < theirs.indexOf(mine[j])) same++;
    return Math.round((100 * same) / all);
  };
  $(fig, "[data-compare]").addEventListener("click", () => {
    const mine = order(), cn = agree(mine, JSON.parse(say.dataset.china!)), su = agree(mine, JSON.parse(say.dataset.ussr!));
    reveal(fig);
    say.textContent = zh
      ? `你的排序和中国实际顺序有 ${cn}% 的两两先后一致，和苏联实际顺序有 ${su}% 一致。${cn > su ? "你走的更像中国的路：先在边上放开，政治放在最后。" : cn < su ? "你走的更像苏联的路：政治和企业自主先行，价格和农业靠后。" : "你两头都像一半。"}`
      : `Your order agrees with China’s on ${cn}% of pairs and with the Soviet one on ${su}%. ${cn > su ? "You are closer to China: free the margins first, politics last." : cn < su ? "You are closer to the USSR: politics and enterprise autonomy first, prices and farms late." : "You are half each."}`;
  });
}

/* ───────── 16. weigh the explanations ───────── */
function weights(fig: HTMLElement) {
  const zh = zhOf(fig);
  const sliders = $$<HTMLInputElement>(fig, "[data-weight]"), outs = $$(fig, "[data-weight-out]");
  const set = (vals: number[]) => vals.forEach((v, i) => {
    sliders[i].value = String(v);
    outs[i].textContent = String(v);
  });
  // moving one takes the difference from the others, in proportion, so that they always add up to 100
  sliders.forEach((s, k) =>
    s.addEventListener("input", () => {
      const v = Number(s.value);
      const others = sliders.map((o, i) => (i === k ? 0 : Number(outs[i].textContent)));
      const sum = others.reduce((a, b) => a + b, 0);
      const rest = 100 - v;
      const vals = others.map((o, i) => (i === k ? v : sum ? (o / sum) * rest : rest / 4));
      const rounded = vals.map((x) => Math.round(x));
      const off = 100 - rounded.reduce((a, b) => a + b, 0);
      const biggest = rounded.map((x, i) => (i === k ? -1 : x)).indexOf(Math.max(...rounded.filter((_, i) => i !== k)));
      rounded[biggest] += off;
      set(rounded);
    }),
  );
  $(fig, "[data-even]").addEventListener("click", () => set([20, 20, 20, 20, 20]));
  $(fig, "[data-compare]").addEventListener("click", () => {
    reveal(fig);
    const vals = outs.map((o) => Number(o.textContent));
    const max = Math.max(...vals), top = vals.indexOf(max);
    const name = $$(fig, ".w .nm")[top].textContent;
    const tied = vals.filter((v) => v === max).length > 1;
    $(fig, "[data-say]").textContent = tied
      ? zh ? "你没有分出高下。看看每张卡里的“解释不了”，再拨一次滑块：哪一块缺口最让你放不下？" : "You have not put one first. Read what each card fails to explain and move a slider: which gap bothers you most?"
      : zh ? `你把最多的 ${max} 分给了“${name}”。看它那张卡里的“解释不了”，这部分要靠别的解释补。` : `You gave most, ${max}, to “${name}”. Read what it fails to explain: other accounts have to fill that.`;
  });
}

/* ───────── 17. one ruler ───────── */
function ruler(fig: HTMLElement) {
  const btns = $$(fig, "button[data-pick]");
  for (const b of btns)
    b.addEventListener("click", () => {
      press(btns, b);
      $$(fig, "[data-row]").forEach((r) => r.toggleAttribute("data-on", r.dataset.row === b.dataset.pick));
    });
}

const KINDS: Record<string, (fig: HTMLElement) => void> = {
  guess, switch: switcher, elasticity, planner, nails, ratchet, bailout, stagnation, oil, sortable, court, sequence, weights, ruler,
};

export function initSovietFigures(root: ParentNode) {
  document.documentElement.setAttribute("data-su-js", "");
  const figs = $$(root, "[data-su-fig]");
  const start = (fig: HTMLElement) => {
    try {
      KINDS[fig.dataset.suFig!]?.(fig);
    } catch (e) {
      console.error(e);
    }
  };
  // set each one going as it comes near, so that nothing holds up the page at the start
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) {
      io.unobserve(e.target);
      start(e.target as HTMLElement);
    }
  }), { rootMargin: "600px 0px" });
  figs.forEach((f) => io.observe(f));
}
