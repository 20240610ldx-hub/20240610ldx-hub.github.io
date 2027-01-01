/**
 * The figures of the examinations study (components/keju/*.astro). Each chart is drawn at the width its box really
 * has, so that labels keep their size on a phone; colours come from the page's custom properties through CSS.
 */
const NS = "http://www.w3.org/2000/svg";
type Attrs = Record<string, string | number>;
const el = (tag: string, a: Attrs = {}, parent?: Element, text?: string) => {
  const e = document.createElementNS(NS, tag);
  for (const k in a) e.setAttribute(k, String(a[k]));
  if (text !== undefined) e.textContent = text;
  parent?.appendChild(e);
  return e;
};
const $ = <T extends Element = HTMLElement>(root: Element, s: string) => root.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(root: Element, s: string) => Array.from(root.querySelectorAll<T>(s));
const data = <T>(root: Element) => JSON.parse($(root, "script[data-json]").textContent!) as T;
const zhOf = (root: HTMLElement) => (root.dataset.lang ?? document.documentElement.lang).startsWith("zh");
const lin = (a: number, b: number, c: number, d: number) => (v: number) => c + ((v - a) / (b - a)) * (d - c);
const fmt = (n: number) => n.toLocaleString("en-US");

/** draw into a box at its own width, and again whenever that changes */
function chart(box: HTMLElement, render: (svg: SVGSVGElement, w: number, h: number) => void) {
  const h = Number(box.dataset.h) || 240;
  box.style.minHeight = `${h}px`;
  let w = 0;
  const draw = () => {
    const now = Math.round(box.clientWidth);
    if (now < 80) return;
    w = now;
    const svg = el("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h }) as SVGSVGElement;
    render(svg, w, h);
    box.replaceChildren(svg);
  };
  new ResizeObserver(() => Math.round(box.clientWidth) !== w && draw()).observe(box);
  draw();
  return draw;
}
function yGrid(svg: SVGSVGElement, ticks: number[], y: (v: number) => number, x0: number, x1: number, label: (v: number) => string) {
  for (const t of ticks) {
    el("path", { class: "grid", d: `M${x0} ${y(t)}H${x1}` }, svg);
    el("text", { x: x0 - 6, y: y(t) + 4, "text-anchor": "end" }, svg, label(t));
  }
}
const path = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

// ───────── 1 the guess ─────────
function guess(root: HTMLElement) {
  const input = $<HTMLInputElement>(root, "[data-in]"), out = $(root, "[data-out]"), box = $(root, "[data-result]");
  const real = Number(root.dataset.real), dots = $$(root, ".hundred i"), say = $(root, "[data-say]");
  const show = () => (out.textContent = `${input.value}%`);
  input.addEventListener("input", show);
  show();
  $(root, "[data-go]").addEventListener("click", () => {
    const g = Number(input.value), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.dataset.shown = "";
    dots.forEach((d, i) => {
      const put = () => {
        d.className = i < Math.round(real) ? "h" : "";
        if (i === Math.max(0, g - 1)) d.classList.add("mark");
      };
      still ? put() : setTimeout(put, i * 9);
    });
    say.textContent = say.dataset.tpl!.replace("{g}", String(g)).replace("{r}", String(real));
  });
}

// ───────── 2 the switches ─────────
function lab(root: HTMLElement) {
  const d = data<{ years: number[]; n: number[]; share: number[][]; pooled: number[] }>(root);
  const big = $(root, "[data-big]"), rule = $(root, "[data-rule]"), dots = $$(root, ".hundred i"), zh = document.documentElement.lang.startsWith("zh");
  const gens = $$<HTMLInputElement>(root, 'input[type="radio"]'), bits = $$<HTMLInputElement>(root, "input[data-bit]");
  let combo = 1;
  const read = () => (Number(gens.find((g) => g.checked)?.value ?? 1) | bits.filter((b) => b.checked).reduce((s, b) => s + Number(b.dataset.bit), 0));
  const words = () => {
    const parts = [combo & 1 ? (zh ? "父、祖、曾祖" : "father, grandfather and great-grandfather") : zh ? "父亲" : "father"];
    const extra = [[2, zh ? "功名" : "degrees"], [4, zh ? "生员" : "licentiates"], [8, zh ? "荣衔散官" : "titles"], [16, zh ? "兄弟" : "brothers"]].filter(([b]) => combo & (b as number)).map(([, w]) => w as string);
    return zh ? `看${parts[0]}的官职${extra.length ? `，再算上${extra.join("、")}` : ""}` : `Posts of ${parts[0]}${extra.length ? `, plus ${extra.join(", ")}` : ""}`;
  };
  const draw = chart($(root, "[data-chart]"), (svg, w, h) => {
    const x = lin(1430, 1610, 40, w - 10), y = lin(0, 100, h - 24, 12);
    yGrid(svg, [0, 25, 50, 75, 100], y, 40, w - 10, (v) => `${v}%`);
    for (const yr of [1450, 1500, 1550, 1600]) el("text", { x: x(yr), y: h - 6, "text-anchor": "middle" }, svg, String(yr));
    el("path", { class: "ln dash", d: path(d.years.map((yr, i) => [x(yr), y(d.share[i][1])])), style: "stroke:var(--ink-3);opacity:.55" }, svg);
    el("path", { class: "ln", d: path(d.years.map((yr, i) => [x(yr), y(d.share[i][combo])])), style: "stroke:var(--han)" }, svg);
    d.years.forEach((yr, i) => {
      const dot = el("circle", { cx: x(yr), cy: y(d.share[i][combo]), r: 3.4, style: "fill:var(--han)" }, svg);
      el("title", {}, dot, zh ? `${yr} 年，${d.n[i]} 人：${d.share[i][combo]}%` : `${yr}, ${d.n[i]} graduates: ${d.share[i][combo]}%`);
    });
  });
  const update = () => {
    combo = read();
    const v = d.pooled[combo];
    big.textContent = `${v}%`;
    rule.textContent = words();
    dots.forEach((e, i) => (e.className = i < Math.round(v) ? "h" : ""));
    draw();
    root.dataset.combo = String(combo);
    window.dispatchEvent(new CustomEvent("kj-combo", { detail: { combo, words: words() } }));
  };
  [...gens, ...bits].forEach((i) => i.addEventListener("change", update));
  update();
}

// ───────── 3 draw a graduate ─────────
interface Person {
  y: number;
  name: string;
  rank: string | null;
  age: number | null;
  county: string;
  prov: string;
  hh: string;
  kin: Record<"F" | "FF" | "FFF", [string | null, string[], string[]][]>;
  bro: [number, number];
  mask: number;
}
function draw(root: HTMLElement) {
  const zh = zhOf(root);
  let combo = 1, rule = "";
  let people: Promise<Person[]> | null = null, last: Person | null = null;
  const load = () => (people ??= fetch(root.dataset.src!).then((r) => r.json()));
  const card = $(root, "[data-card]"), tally = $(root, "[data-tally]");
  const rnd = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  const clean = (s: string) => s.replace(/科舉: |學校: |\(籠統\)/g, "");
  const tag = (t: string, text: string, cls = "") => {
    const e = document.createElement(t);
    if (cls) e.className = cls;
    e.textContent = text;
    return e;
  };
  const show = (p: Person) => {
    last = p;
    // 32 rules in one number: past bit 31 the bit operators would fail, so divide
    const humble = Math.floor(p.mask / 2 ** combo) % 2 === 1;
    const dl = document.createElement("dl");
    for (const [g, label] of [["FFF", zh ? "曾祖" : "Great-grandfather"], ["FF", zh ? "祖" : "Grandfather"], ["F", zh ? "父" : "Father"]] as const) {
      const k = p.kin[g]?.[0];
      dl.append(tag("dt", label));
      if (!k) dl.append(tag("dd", zh ? "未记" : "not recorded"));
      else {
        const what = [...k[1], ...k[2].map(clean)];
        dl.append(tag("dd", `${k[0] ?? ""}${what.length ? `：${what.join("、")}` : zh ? "（无官职功名记载）" : " (no post or degree)"}`));
      }
    }
    dl.append(tag("dt", zh ? "兄弟" : "Brothers"), tag("dd", zh ? `${p.bro[0]} 人，其中 ${p.bro[1]} 人有官职或功名` : `${p.bro[0]}, of whom ${p.bro[1]} held a post or degree`));
    card.replaceChildren(
      tag("p", p.name, "who"),
      tag("p", [zh ? `${p.y} 年` : String(p.y), `${p.prov}${p.county}`, p.rank ?? "", p.age ? (zh ? `${p.age} 岁` : `aged ${p.age}`) : "", p.hh === "未詳" ? "" : p.hh].filter(Boolean).join(" · "), "meta"),
      dl,
      tag("span", `${humble ? (zh ? "按当前定义：寒门" : "Under this rule: newcomer") : zh ? "按当前定义：有身份" : "Under this rule: credentialed"}`, `verdict ${humble ? "c-han" : "c-zhu"}`),
      tag("p", rule, "meta"),
    );
  };
  const many = async () => {
    const all = await load();
    const picks = Array.from({ length: 30 }, () => rnd(all));
    const humble = picks.filter((p) => Math.floor(p.mask / 2 ** combo) % 2 === 1).length;
    const row = document.createElement("div");
    row.className = "tl";
    picks.sort((a, b) => (Math.floor(b.mask / 2 ** combo) % 2) - (Math.floor(a.mask / 2 ** combo) % 2)).forEach((p) => row.append(tag("i", "", Math.floor(p.mask / 2 ** combo) % 2 ? "h" : "")));
    tally.replaceChildren(row, tag("p", zh ? `这 30 人里寒门 ${humble} 人（${Math.round((100 * humble) / 30)}%）。再抽一次，数会不一样。` : `${humble} newcomers among these 30 (${Math.round((100 * humble) / 30)}%). Draw again and the number moves.`, "kf-note"));
  };
  const waiting = () => !last && card.replaceChildren(tag("p", zh ? "正在取名单…" : "Fetching the roster…", "kf-note"));
  const one = async () => {
    waiting();
    show(rnd(await load()));
  };
  $(root, "[data-one]").addEventListener("click", one);
  $(root, "[data-many]").addEventListener("click", many);
  window.addEventListener("kj-combo", ((e: CustomEvent) => {
    combo = e.detail.combo;
    rule = e.detail.words;
    tally.replaceChildren();
    if (last) show(last);
  }) as EventListener);
  new IntersectionObserver((es, o) => es.some((e) => e.isIntersecting) && (o.disconnect(), void one()), { rootMargin: "600px" }).observe(root);
}

// ───────── 5 the trend ─────────
function trend(root: HTMLElement) {
  const { rows } = data<{ rows: { year: number; n: number; humble: number; stock: number; model: number }[] }>(root);
  const zh = document.documentElement.lang.startsWith("zh");
  const x = (w: number) => lin(1430, 1610, 40, w - 10);
  chart($(root, "[data-chart]"), (svg, w, h) => {
    const X = x(w), y = lin(35, 85, h - 24, 12);
    yGrid(svg, [40, 50, 60, 70, 80], y, 40, w - 10, (v) => `${v}%`);
    el("path", { class: "ln dash", d: path(rows.map((r) => [X(r.year), y(r.model)])), style: "stroke:var(--ink-3)" }, svg);
    el("path", { class: "ln", d: path(rows.map((r) => [X(r.year), y(r.humble)])), style: "stroke:var(--han);opacity:.5" }, svg);
    for (const r of rows) {
      const c = el("circle", { cx: X(r.year), cy: y(r.humble), r: 2 + Math.sqrt(r.n) / 8, style: "fill:var(--han)" }, svg);
      el("title", {}, c, zh ? `${r.year} 年，${r.n} 人：${r.humble}%（推算 ${r.model}%）` : `${r.year}, ${r.n} graduates: ${r.humble}% (model ${r.model}%)`);
    }
  });
  chart($(root, "[data-chart2]"), (svg, w, h) => {
    const X = x(w), max = Math.max(...rows.map((r) => r.stock)), y = lin(0, max * 1.1, h - 18, 20);
    yGrid(svg, [0, 5000, 10000], y, 40, w - 10, (v) => (v ? (zh ? `${v / 10000}万` : `${v / 1000}k`) : "0"));
    for (const r of rows) el("rect", { x: X(r.year) - 2, y: y(r.stock), width: 4, height: y(0) - y(r.stock), style: "fill:var(--ink-3);opacity:.6" }, svg);
    for (const yr of [1450, 1500, 1550, 1600]) el("text", { x: X(yr), y: h - 3, "text-anchor": "middle" }, svg, String(yr));
    el("text", { x: 44, y: 11 }, svg, zh ? "前九十年进士累计（人）" : "Graduates of the previous ninety years");
  });
}

// ───────── 6 the levers ─────────
function levers(root: HTMLElement) {
  const zh = zhOf(root);
  const f = $<HTMLInputElement>(root, "input[data-f]"), r = $<HTMLInputElement>(root, "input[data-r]"), g = $<HTMLInputElement>(root, "input[data-g]");
  const logv = (t: number, a: number, b: number) => a * Math.pow(b / a, t / 1000);
  const pos = (v: number, a: number, b: number) => Math.round((1000 * Math.log(v / a)) / Math.log(b / a));
  const F_ = [0.001, 0.6] as const, R_ = [1, 300] as const, G_ = [0.0001, 0.6] as const;
  const pct = (v: number) => (v >= 0.1 ? `${Math.round(v * 100)}%` : v >= 0.01 ? `${(v * 100).toFixed(1)}%` : `${(v * 100).toFixed(v >= 0.001 ? 2 : 3)}%`);
  const share = (F: number, R: number) => (1 - F) / (1 - F + R * F);
  let F = 0.01, R = 75, G = 0.0001;
  /** a child cannot pass with more than certainty */
  const maxR = () => (G > F ? (1 - F) / (G - F) : Infinity);
  const redraw = chart($(root, "[data-chart]"), (svg, w, h) => {
    const X = (v: number) => lin(Math.log10(F_[0]), Math.log10(F_[1]), 40, w - 10)(Math.log10(v)), y = lin(0, 100, h - 24, 10);
    yGrid(svg, [0, 50, 100], y, 40, w - 10, (v) => `${v}%`);
    for (const t of [0.001, 0.01, 0.1, 0.5]) el("text", { x: X(t), y: h - 6, "text-anchor": "middle" }, svg, pct(t));
    const Rc = Math.min(R, maxR());
    const pts: [number, number][] = [];
    for (let i = 0; i <= 80; i++) {
      const v = F_[0] * Math.pow(F_[1] / F_[0], i / 80);
      pts.push([X(v), y(100 * share(v, Rc))]);
    }
    el("path", { class: "ln", d: path(pts), style: "stroke:var(--han)" }, svg);
    el("path", { class: "grid dash", d: `M${X(F)} ${y(0)}V${y(100 * share(F, Rc))}` }, svg);
    el("circle", { cx: X(F), cy: y(100 * share(F, Rc)), r: 6, style: "fill:var(--han);stroke:var(--ground);stroke-width:2" }, svg);
  });
  const update = () => {
    F = logv(+f.value, ...F_);
    R = logv(+r.value, ...R_);
    G = logv(+g.value, ...G_);
    const Rc = Math.max(1, Math.min(R, maxR()));
    const p0 = Math.min(1, G / (1 - F + Rc * F)), p1 = Math.min(1, Rc * p0);
    $(root, "[data-f-out]").textContent = pct(F);
    $(root, "[data-r-out]").textContent = zh ? `${R < 10 ? R.toFixed(1) : Math.round(R)} 倍` : `${R < 10 ? R.toFixed(1) : Math.round(R)}×`;
    $(root, "[data-g-out]").textContent = pct(G);
    $(root, "[data-share]").textContent = `${(100 * share(F, Rc)).toFixed(0)}%`;
    $(root, "[data-p0]").textContent = pct(p0);
    $(root, "[data-p1]").textContent = pct(p1);
    $(root, "[data-cap]").textContent = R > Rc + 0.05 ? (zh ? `门这么宽，有功名人家的孩子最多是别人家的 ${Rc.toFixed(1)} 倍。` : `With a gate this wide, the ratio can be at most ${Rc.toFixed(1)}×.`) : "";
    redraw();
  };
  const set = (F0: number, R0: number, G0: number) => {
    f.value = String(pos(F0, ...F_));
    r.value = String(pos(Math.max(1, R0), ...R_));
    g.value = String(pos(G0, ...G_));
    update();
  };
  [f, r, g].forEach((i) => i.addEventListener("input", update));
  const presets = $$<HTMLButtonElement>(root, "[data-preset]");
  presets.forEach((b) =>
    b.addEventListener("click", () => {
      presets.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      set(+b.dataset.f!, +b.dataset.r!, +b.dataset.g!);
    }),
  );
  [f, r, g].forEach((i) => i.addEventListener("input", () => presets.forEach((o) => o.removeAttribute("aria-pressed"))));
  set(0.01, 75, 0.0001);
  presets[0]?.setAttribute("aria-pressed", "true");
}

// ───────── 7 where they came from ─────────
function shares(root: HTMLElement) {
  const d = data<{ rows: { year: number; n: number; s: number; n_: number; c: number }[]; popS: number; events: [number, string][] }>(root);
  const zh = zhOf(root);
  chart($(root, "[data-chart]"), (svg, w, h) => {
    const narrow = w < 560;
    const x = lin(1366, 1648, 36, w - 6), y = lin(0, 100, h - 22, narrow ? 72 : 58);
    yGrid(svg, [0, 25, 50, 75, 100], y, 36, w - 6, (v) => `${v}%`);
    for (const yr of narrow ? [1400, 1500, 1600] : [1400, 1450, 1500, 1550, 1600]) el("text", { x: x(yr), y: h - 4, "text-anchor": "middle" }, svg, String(yr));
    const bw = Math.max(1.4, (x(1372) - x(1369)) * 0.8);
    for (const r of d.rows) {
      const g = el("g", {}, svg);
      let base = 0;
      for (const [v, col] of [[r.s, "var(--zhu)"], [r.n_, "var(--han)"], [r.c, "var(--lamp)"]] as const) {
        el("rect", { x: x(r.year) - bw / 2, y: y(base + v), width: bw, height: Math.max(0, y(base) - y(base + v)), style: `fill:${col}` }, g);
        base += v;
      }
      el("title", {}, g, zh ? `${r.year} 年，${r.n} 人：南 ${r.s}%，北 ${r.n_}%，中 ${r.c}%` : `${r.year}, ${r.n} graduates: south ${r.s}%, north ${r.n_}%, centre ${r.c}%`);
    }
    el("path", { class: "ln dash", d: `M36 ${y(d.popS)}H${w - 6}`, style: "stroke:var(--ink)" }, svg);
    // the rules, named above the bars on as many lines as the width needs
    let row = 0, edge = -1e9;
    for (const [yr, name] of d.events) {
      const px = x(yr), width = name.length * (zh ? 12 : 6.2) + 8;
      row = px < edge ? (row + 1) % (narrow ? 4 : 3) : 0;
      const ty = 12 + row * 15;
      edge = Math.max(edge, px + width);
      el("path", { class: "axis", d: `M${px} ${ty + 4}V${y(0)}`, style: "stroke:var(--ink);opacity:.55;stroke-dasharray:2 3" }, svg);
      el("text", { x: Math.min(px - 2, w - width), y: ty, class: "strong", style: "font-size:11.5px" }, svg, name);
    }
  });
}

// ───────── 8 the chief examiner ─────────
/** Acklam's inverse of the normal distribution */
function probit(p: number) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const q = Math.min(Math.max(p, 1e-9), 1 - 1e-9);
  if (q < 0.02425 || q > 0.97575) {
    const s = Math.sqrt(-2 * Math.log(q < 0.5 ? q : 1 - q));
    const v = (((((c[0] * s + c[1]) * s + c[2]) * s + c[3]) * s + c[4]) * s + c[5]) / ((((d[0] * s + d[1]) * s + d[2]) * s + d[3]) * s + 1);
    return q < 0.5 ? v : -v;
  }
  const s = q - 0.5, t = s * s;
  return ((((((a[0] * t + a[1]) * t + a[2]) * t + a[3]) * t + a[4]) * t + a[5]) * s) / (((((b[0] * t + b[1]) * t + b[2]) * t + b[3]) * t + b[4]) * t + 1);
}
function examiner(root: HTMLElement) {
  const d = data<{ pop: { s: number; n: number; c: number }; free: [number, number, number] }>(root);
  const zh = zhOf(root);
  const S = $<HTMLInputElement>(root, "[data-s]"), C = $<HTMLInputElement>(root, "[data-c]");
  const total = d.pop.s + d.pop.n + d.pop.c, share = { s: d.pop.s / total, n: d.pop.n / total, c: d.pop.c / total };
  const TAKE = 300, SIT = 3000, SD = 10, NORTH = 60;
  const z = (places: number, pool: number) => probit(1 - Math.min(0.999, places / pool));
  const free = { s: (d.free[0] / 100) * TAKE, n: (d.free[1] / 100) * TAKE, c: (d.free[2] / 100) * TAKE };
  const bar = NORTH + SD * z(free.n, SIT * share.n);
  const mean = { s: bar - SD * z(free.s, SIT * share.s), n: NORTH, c: bar - SD * z(free.c, SIT * share.c) };
  const cells = (row: string) => $$(root, `[data-row="${row}"] td`);
  const put = (row: string, v: string[]) => cells(row).forEach((td, i) => (td.textContent = v[i]));
  const update = () => {
    let s = +S.value, c = +C.value;
    if (s + c > TAKE) c = TAKE - s;
    const n = TAKE - s - c;
    $(root, "[data-s-out]").textContent = String(s);
    $(root, "[data-c-out]").textContent = String(c);
    const merged = c === 0;
    const per = (places: number, pop: number) => (places / (pop / 1e6)).toFixed(1);
    put("places", [String(s), String(n), merged ? (zh ? "并入南" : "with south") : String(c)]);
    put("per", [per(s, merged ? d.pop.s + d.pop.c : d.pop.s), per(n, d.pop.n), merged ? "—" : per(c, d.pop.c)]);
    const southShare = merged ? share.s + share.c : share.s, southMean = merged ? (mean.s * share.s + mean.c * share.c) / southShare : mean.s;
    const cutS = southMean + SD * z(s, SIT * southShare), cutN = mean.n + SD * z(Math.max(0.5, n), SIT * share.n), cutC = mean.c + SD * z(Math.max(0.5, c), SIT * share.c);
    put("line", [cutS.toFixed(1), n ? cutN.toFixed(1) : "—", merged ? "—" : cutC.toFixed(1)]);
    const moved = Math.round(free.s + (merged ? free.c : 0) - s), gap = cutS - cutN;
    $(root, "[data-say]").textContent = zh
      ? `${moved > 2 ? `和不分卷相比，约 ${moved} 名南方考生让位给别处。` : moved < -2 ? `南方比不分卷时还多 ${-moved} 名。` : `这和不分卷时差不多：南方拿走三百个名额里的 ${s} 个。`}${Math.abs(gap) < 0.5 ? "南北录取线几乎一样。" : `南方的录取线比北方${gap > 0 ? "高" : "低"} ${Math.abs(gap).toFixed(1)} 分。`}`
      : `${moved > 2 ? `About ${moved} southerners give way compared with no rolls. ` : moved < -2 ? `The south gets ${-moved} more than without rolls. ` : `Much as without rolls: the south takes ${s} of the three hundred places. `}${Math.abs(gap) < 0.5 ? "South and north share a pass mark." : `The southern pass mark is ${Math.abs(gap).toFixed(1)} points ${gap > 0 ? "above" : "below"} the northern.`}`;
  };
  const presets = $$<HTMLButtonElement>(root, "[data-preset]");
  const byKey: Record<string, [number, number]> = { free: [Math.round(free.s), Math.round(free.c)], "64": [180, 0], "5535": [165, 30], pop: [Math.round(share.s * TAKE), Math.round(share.c * TAKE)] };
  const set = (k: string) => {
    [S.value, C.value] = byKey[k].map(String) as [string, string];
    presets.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.preset === k)));
    update();
  };
  presets.forEach((b) => b.addEventListener("click", () => set(b.dataset.preset!)));
  [S, C].forEach((i) => i.addEventListener("input", () => (presets.forEach((b) => b.removeAttribute("aria-pressed")), update())));
  set("free");
}

// ───────── 11 intake ─────────
function intake(root: HTMLElement) {
  const d = data<{ intake: [number, number][]; ger: [number, number][] }>(root);
  const zh = zhOf(root);
  const line = (box: HTMLElement, rows: [number, number][], max: number, ticks: number[], label: (v: number) => string, colour: string) =>
    chart(box, (svg, w, h) => {
      const x = lin(1978, 2024, 48, w - 44), y = lin(0, max, h - 22, 10);
      yGrid(svg, ticks, y, 48, w - 10, label);
      for (const yr of [1980, 1990, 2000, 2010, 2020]) el("text", { x: x(yr), y: h - 4, "text-anchor": "middle" }, svg, String(yr));
      el("path", { class: "ln", d: path(rows.map(([a, b]) => [x(a), y(b)])), style: `stroke:${colour}` }, svg);
      for (const [a, b] of rows) el("title", {}, el("circle", { cx: x(a), cy: y(b), r: 2.6, style: `fill:${colour}` }, svg), `${a}: ${label(b)}`);
      const [a, b] = rows[rows.length - 1];
      el("text", { x: x(a) + 4, y: y(b) + 4, class: "strong" }, svg, label(b));
    });
  line($(root, "[data-chart]"), d.intake, 1200, [0, 400, 800, 1200], (v) => (!v ? "0" : zh ? `${Math.round(v)}万` : `${(v / 100).toFixed(1)}m`), "var(--han)");
  line($(root, "[data-chart2]"), d.ger, 70, [0, 20, 40, 60], (v) => `${v}%`, "var(--zhu)");
}

// ───────── 13 next generation ─────────
function next(root: HTMLElement) {
  const d = data<{ ger: [number, number][]; gap: number }>(root);
  const zh = zhOf(root);
  const R = $<HTMLInputElement>(root, "[data-r]"), mates = $$<HTMLInputElement>(root, 'input[type="radio"]');
  let r = 4, indep = false;
  const series = (k: number) =>
    d.ger.map(([year, g]) => {
      const F = indep ? 1 - (1 - g / 100) ** 2 : g / 100;
      return [year + d.gap, (100 * (1 - F)) / (1 - F + k * F)] as [number, number];
    });
  const redraw = chart($(root, "[data-chart]"), (svg, w, h) => {
    const x = lin(2022, 2051, 40, w - 44), y = lin(0, 100, h - 22, 12);
    yGrid(svg, [0, 25, 50, 75, 100], y, 40, w - 10, (v) => `${v}%`);
    for (const yr of [2025, 2030, 2035, 2040, 2045, 2050]) if (w > 420 || yr % 10 === 5) el("text", { x: x(yr), y: h - 4, "text-anchor": "middle" }, svg, String(yr));
    const flat = series(1), mine = series(r);
    el("path", { class: "ln dash", d: path(flat.map(([a, b]) => [x(a), y(b)])), style: "stroke:var(--ink-3)" }, svg);
    el("path", { class: "ln", d: path(mine.map(([a, b]) => [x(a), y(b)])), style: "stroke:var(--han)" }, svg);
    for (const [a, b] of mine) el("title", {}, el("circle", { cx: x(a), cy: y(b), r: 2.8, style: "fill:var(--han)" }, svg), `${a}: ${b.toFixed(0)}%`);
    const last = mine[mine.length - 1];
    el("text", { x: x(last[0]) + 6, y: y(last[1]) + 4, class: "strong" }, svg, `${last[1].toFixed(0)}%`);
  });
  const update = () => {
    r = +R.value / 10;
    indep = mates.find((m) => m.checked)?.value === "indep";
    $(root, "[data-r-out]").textContent = zh ? `${r.toFixed(1)} 倍` : `${r.toFixed(1)}×`;
    redraw();
    const s = series(r), at = (y: number) => s.find(([a]) => a === y)?.[1] ?? s[s.length - 1][1];
    $(root, "[data-say]").textContent = zh
      ? `按这个设定，2025 年入学者中第一代约 ${at(2025).toFixed(0)}%，2045 年约 ${at(2045).toFixed(0)}%。机会没有变，变的是有多少父母上过大学。`
      : `On these settings, about ${at(2025).toFixed(0)}% of 2025 entrants are first-generation and about ${at(2045).toFixed(0)}% in 2045. Chances are unchanged; what changed is how many parents studied.`;
  };
  R.addEventListener("input", update);
  mates.forEach((m) => m.addEventListener("change", update));
  update();
}

// ───────── 14 a family ─────────
function walk(root: HTMLElement) {
  const zh = zhOf(root);
  const line = $(root, "[data-line]"), say = $(root, "[data-say]"), odds = $(root, "[data-odds]");
  let p0 = 0, p1 = 0, state = true, gen = 0, lost = 0;
  const pct = (v: number) => (v >= 0.1 ? `${Math.round(v * 100)}%` : `${(v * 100).toFixed(1)}%`);
  const add = (on: boolean) => {
    const li = document.createElement("li");
    li.className = on ? "on" : "off";
    li.append(document.createElement("i"), Object.assign(document.createElement("span"), { textContent: gen === 0 ? (zh ? "起点" : "start") : zh ? `第 ${gen} 代` : `gen ${gen}` }));
    line.append(li);
    if (line.children.length > 16) line.firstElementChild!.remove();
  };
  const restart = (on: boolean) => {
    state = on;
    gen = 0;
    lost = 0;
    line.replaceChildren();
    add(on);
    say.textContent = on ? (zh ? "这个家庭这一代有功名。" : "This family holds the credential now.") : zh ? "这个家庭现在没有功名。" : "This family has no credential yet.";
  };
  const step = () => {
    const was = state;
    state = Math.random() < (state ? p1 : p0);
    gen++;
    if (was && !state && !lost) lost = gen;
    add(state);
    const msg = zh
      ? state
        ? was
          ? "功名保住了。"
          : "这一代考上了，从寒门上了榜。"
        : was
          ? "这一代没考上，家里从此不再算有功名。"
          : "仍是寒门。"
      : state
        ? was
          ? "Kept."
          : "Passed: a newcomer on the list."
        : was
          ? "Missed: the family drops out."
          : "Still outside.";
    say.textContent = (zh ? `第 ${gen} 代：` : `Generation ${gen}: `) + msg;
  };
  let counts: number[] | null = null;
  const redraw = chart($(root, "[data-chart]"), (svg, w, h) => {
    if (!counts) {
      el("text", { x: w / 2, y: h / 2, "text-anchor": "middle" }, svg, zh ? "按上面的按钮，看一千个家庭各能连续保住几代" : "Press the button to see how long a thousand families keep it");
      return;
    }
    const max = Math.max(...counts), band = (w - 44) / counts.length, y = lin(0, max, h - 26, 18);
    counts.forEach((c, k) => {
      el("rect", { x: 40 + k * band + band * 0.1, y: y(c), width: Math.max(1, band * 0.8), height: Math.max(0, y(0) - y(c)), style: "fill:var(--zhu)" }, svg);
      el("text", { x: 40 + k * band + band / 2, y: y(c) - 4, "text-anchor": "middle" }, svg, String(c));
      el("text", { x: 40 + k * band + band / 2, y: h - 10, "text-anchor": "middle" }, svg, k === 8 ? "8+" : String(k));
    });
    el("text", { x: 0, y: h - 10 }, svg, zh ? "代数" : "gens");
  });
  const thousand = () => {
    const c = Array.from({ length: 9 }, () => 0);
    for (let i = 0; i < 1000; i++) {
      let k = 0;
      while (k < 8 && Math.random() < p1) k++;
      c[k]++;
    }
    counts = c;
    redraw();
    const still3 = c.slice(3).reduce((a, b) => a + b, 0) / 10;
    say.textContent = zh ? `一千个有功名的家庭里，连续三代以后仍保住功名的只有 ${still3.toFixed(1)}%。` : `Of a thousand credentialed families, ${still3.toFixed(1)}% still held it after three generations in a row.`;
  };
  const presets = $$<HTMLButtonElement>(root, "[data-preset]");
  const choose = (b: HTMLButtonElement) => {
    presets.forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
    const F = +b.dataset.f!, R = +b.dataset.r!;
    p0 = F / (1 + F * (R - 1));
    p1 = Math.min(0.999, R * p0);
    odds.textContent = zh ? `这样设定下：有功名人家的孩子考中 ${pct(p1)}，没有功名人家的孩子考中 ${pct(p0)}。` : `Here a child of a credentialed family passes with probability ${pct(p1)}, a child of one without ${pct(p0)}.`;
    counts = null;
    redraw();
    restart(true);
  };
  presets.forEach((b) => b.addEventListener("click", () => choose(b)));
  $(root, "[data-step]").addEventListener("click", step);
  $$(root, "[data-new]").forEach((b) => b.addEventListener("click", () => restart((b as HTMLElement).dataset.new === "1")));
  $(root, "[data-thousand]").addEventListener("click", thousand);
  choose(presets[0]);
}

// ───────── who could sit ─────────
function who(root: HTMLElement) {
  const zh = zhOf(root);
  const items = $$(root, "li"), score = $(root.closest("figure")!, "[data-score]");
  let done = 0, right = 0;
  for (const li of items) {
    const buttons = $$<HTMLButtonElement>(li, "button");
    buttons.forEach((b) =>
      b.addEventListener("click", () => {
        if (li.dataset.done) return;
        li.dataset.done = "1";
        const ok = b.dataset.a === li.dataset.ok;
        done++;
        right += ok ? 1 : 0;
        b.setAttribute("aria-pressed", "true");
        buttons.forEach((o) => (o.disabled = true));
        $(li, "[data-mark]").textContent = ok ? (zh ? "判对了。" : "Right.") : li.dataset.ok === "1" ? (zh ? "其实能考。" : "In fact he could.") : zh ? "其实不能。" : "In fact not.";
        $(li, ".why").hidden = false;
        score.textContent = zh ? `答了 ${done} 题，对 ${right} 题。` : `${right} right of ${done} answered.`;
      }),
    );
  }
}

const KINDS: Record<string, (root: HTMLElement) => void> = { guess, who, lab, draw, trend, levers, shares, examiner, intake, next, walk };

export function initFigures(report: Element) {
  // draw listens for the switches, so it is set up before them
  const boxes = Array.from(report.querySelectorAll<HTMLElement>("[data-kj]")).sort((a) => (a.dataset.kj === "draw" ? -1 : 0));
  for (const b of boxes) KINDS[b.dataset.kj!]?.(b);
}
