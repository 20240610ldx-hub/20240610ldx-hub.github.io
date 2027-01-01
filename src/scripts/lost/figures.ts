/** The report's games (components/lost/Play.astro). Nothing runs until its figure is on the page. */
import { axes, path, svg, sx, sy, type Frame } from "./chart";

const $ = <T extends Element = HTMLElement>(r: ParentNode, q: string) => r.querySelector<T>(q)!;
const $$ = <T extends Element = HTMLElement>(r: ParentNode, q: string) => [...r.querySelectorAll<T>(q)];
const json = <T,>(r: Element) => JSON.parse($(r, 'script[type="application/json"]').textContent!) as T;
const zh = () => document.documentElement.lang.startsWith("zh");
const t = (a: string, b: string) => (zh() ? a : b);
const num = (x: number) => Math.round(x).toLocaleString("en-US");

function guess(root: HTMLElement) {
  const inputs = $$<HTMLInputElement>(root, "input[data-g]"), verdict = $(root, "[data-verdict]"), again = $(root, "[data-again]"), go = $<HTMLButtonElement>(root, "[data-reveal]");
  const show = (i: HTMLInputElement) => (i.closest("label")!.querySelector("output")!.textContent = `${i.value}%`);
  inputs.forEach((i) => i.addEventListener("input", () => show(i)));
  go.addEventListener("click", () => {
    root.setAttribute("data-shown", "");
    let off = 0, over = 0;
    for (const i of inputs) {
      const d = Number(i.value) - Number(i.dataset.real);
      off += Math.abs(d);
      over += d;
      i.closest("label")!.querySelector("output")!.textContent = `${Math.round(Number(i.dataset.real))}%`;
      i.disabled = true;
    }
    off = Math.round(off / inputs.length);
    verdict.textContent = t(`红线是实际比例。你平均差了 ${off} 个百分点，整体${over > 0 ? "高估" : "低估"}。六类里最高的是六艺（20%），最低的术数不到 1%。`, `The red marks are the actual shares. You were off by ${off} points on average, ${over > 0 ? "high" : "low"} overall. The highest of the six is the classics (20%); calendars and divination are under 1%.`);
    again.hidden = false;
    go.disabled = true;
  });
  again.addEventListener("click", () => {
    root.removeAttribute("data-shown");
    inputs.forEach((i) => ((i.disabled = false), show(i)));
    verdict.textContent = "";
    again.hidden = true;
    go.disabled = false;
  });
}

const chao = (counts: Map<number, number>) => {
  let S = 0, n = 0, f1 = 0, f2 = 0;
  for (const k of counts.values()) {
    S++;
    n += k;
    if (k === 1) f1++;
    else if (k === 2) f2++;
  }
  const f0 = n ? ((n - 1) / n) * (f2 ? (f1 * f1) / (2 * f2) : (f1 * (f1 - 1)) / 2) : 0;
  return { S, n, f1, f2, est: S + f0 };
};

function draw(root: HTMLElement) {
  const D = json<{ sets: Record<string, number[]>; rows: [string, string, number, number][] }>(root);
  const plot = $(root, "[data-plot]"), net = $(root, "[data-net]"), last = $(root, "[data-last]");
  const stat = (k: string) => $(root, `[data-s="${k}"]`);
  let key = "german", pool: number[] = [], at = 0, counts = new Map<number, number>(), trace: [number, number, number][] = [];
  const full = () => (key === "union" ? Object.values(D.sets).flat() : D.sets[key]);
  const reset = () => {
    const c = full();
    pool = c.flatMap((k, i) => Array<number>(k).fill(i));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    at = 0;
    counts = new Map();
    trace = [[0, 0, 0]];
    last.textContent = "";
    paint();
  };
  const paint = () => {
    const s = chao(counts), row = D.rows.find((r) => r[0] === key)!;
    stat("n").textContent = num(s.n);
    stat("of").textContent = `/ ${num(pool.length)}`;
    stat("S").textContent = num(s.S);
    stat("f1").textContent = num(s.f1);
    stat("f2").textContent = num(s.f2);
    stat("est").textContent = s.n > 1 ? num(s.est) : "—";
    const w = Math.max(320, plot.clientWidth), h = w < 560 ? 230 : 260;
    const top = Math.ceil((row[3] * 1.35) / 50) * 50;
    const f: Frame = { w, h, l: 44, r: 24, t: 12, b: 26, x: [0, pool.length], y: [0, top] };
    const xs = [0, Math.round(pool.length / 2), pool.length].map((v) => [v, num(v)] as [number, string]);
    const ys = [0, top / 2, top].map((v) => [v, num(v)] as [number, string]);
    const cap = (v: number) => Math.min(v, top);
    plot.innerHTML = svg(f, "", t("估计值随抽样变化", "The estimate as manuscripts are drawn"), `${axes(f, xs, ys)}<path class="grid-l" style="stroke:var(--keep);stroke-dasharray:2 5" d="M${f.l} ${sy(f, row[3])}H${f.w - f.r}"/><text class="dim" x="${f.w - f.r}" y="${sy(f, row[3]) - 6}" text-anchor="end">${t("全部抄本的估计", "estimate from all")} ${num(row[3])}</text><path class="ln k2 dash" d="${path(f, trace.map(([n, seen]) => [n, seen]))}"/><path class="ln k1" d="${path(f, trace.slice(Math.min(8, trace.length - 1)).map(([n, , est]) => [n, cap(est)]))}"/>`);
    // one square to a work, in the order first met
    net.innerHTML = [...counts.values()].map((k) => `<i class="k${Math.min(k, 3)}"></i>`).join("");
  };
  const take = (n: number) => {
    const end = Math.min(pool.length, at + n);
    let fresh = 0;
    while (at < end) {
      const w = pool[at++], k = counts.get(w) ?? 0;
      if (!k) fresh++;
      counts.set(w, k + 1);
      if (at % Math.max(1, Math.floor(pool.length / 160)) === 0 || at === end) {
        const s = chao(counts);
        trace.push([s.n, s.S, s.est]);
      }
    }
    last.textContent = n === 1 && counts.size ? (fresh ? t("这一件是一部还没见过的作品。", "That manuscript holds a work not seen before.") : t("这一件是一部见过的作品。", "That manuscript holds a work already seen.")) : at === pool.length ? t("现存抄本抽完了。估计值就停在这里，仍然只是下限。", "All surviving manuscripts drawn. The estimate stops here, still only a lower bound.") : "";
    paint();
  };
  // a first handful is already in the net, so that the figure shows what it does before it is touched
  const start = () => (reset(), take(60), (last.textContent = ""));
  $$<HTMLButtonElement>(root, "[data-set]").forEach((b) =>
    b.addEventListener("click", () => {
      key = b.dataset.set!;
      $$(root, "[data-set]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      start();
    }),
  );
  $$<HTMLButtonElement>(root, "[data-take]").forEach((b) => b.addEventListener("click", () => take(b.dataset.take === "all" ? pool.length : Number(b.dataset.take))));
  $(root, "[data-reset]").addEventListener("click", reset);
  new ResizeObserver(() => paint()).observe(plot);
  start();
}

function tombs(root: HTMLElement) {
  const { n } = json<{ n: number }>(root), total = $(root, "[data-total]"), maybe = $<HTMLInputElement>(root, "[data-maybe]"), bar = $$(root, "[data-whole] i");
  const items = $$(root, ".items li");
  const paint = () => {
    const picks = items.map((li) => li.querySelector('button[aria-pressed="true"]')!.getAttribute("data-v"));
    const found = picks.length, m = picks.filter((v) => v === "yes" || (maybe.checked && v === "maybe")).length;
    const N = Math.round(((n + 1) * (found + 1)) / (m + 1) - 1);
    total.textContent = t(`约 ${num(N)} 种`, `about ${num(N)}`);
    [n - m, m, found - m, Math.max(0, N - n - found + m)].forEach((v, i) => (bar[i].style.flexGrow = String(v)));
  };
  root.addEventListener("click", (e) => {
    const b = (e.target as Element).closest("button[data-v]");
    if (!b) return;
    b.parentElement!.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    paint();
  });
  maybe.addEventListener("change", paint);
  paint();
}

function even(root: HTMLElement) {
  const D = json<{ works: number; docs: number; p: number; est: number }>(root);
  const slider = $<HTMLInputElement>(root, "[data-skew]"), surv = $(root, "[data-surv]"), range = $(root, "[data-range]"), bars = $(root, "[data-bars]");
  const shares = (s: number) => {
    const w = Array.from({ length: D.works }, (_, i) => (i + 1) ** -s), sum = w.reduce((a, b) => a + b, 0);
    return w.map((v) => (v / sum) * D.docs);
  };
  const alive = (k: number) => 1 - (1 - D.p) ** k;
  const paint = () => {
    const k = shares(Number(slider.value) / 100);
    surv.textContent = `${((k.reduce((a, v) => a + alive(v), 0) / D.works) * 100).toFixed(0)}%`;
    range.textContent = `${num(k[0])} / ${k[k.length - 1] < 10 ? k[k.length - 1].toFixed(1) : num(k[k.length - 1])}`;
    if (bars.childElementCount !== D.works) bars.innerHTML = "<i></i>".repeat(D.works);
    [...bars.children].forEach((el, i) => (el as HTMLElement).style.setProperty("--a", alive(k[i]).toFixed(3)));
  };
  slider.addEventListener("input", paint);
  $(root, "[data-actual]").addEventListener("click", () => {
    let lo = 0, hi = 2.2;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2, k = shares(mid);
      if (k.reduce((a, v) => a + alive(v), 0) / D.works > D.est) lo = mid;
      else hi = mid;
    }
    slider.value = String(Math.round(lo * 100));
    paint();
  });
  paint();
}

/** one history of a small library: books with copies in halls, a century a step */
function history(o: { c: number; l: number; f: number; h: number; r: number }, rand: () => number) {
  const N = 200;
  let books = Array.from({ length: N }, () => Array.from({ length: o.c }, () => Math.floor(rand() * o.h)));
  const curve = [1];
  for (let year = 100; year <= 1000; year += 100) {
    const burn = o.f && year % o.f === 0 ? Math.floor(rand() * o.h) : -1;
    books = books.map((copies) => {
      let left = copies.filter((hall) => rand() > o.l / 100 && hall !== burn);
      if (left.length && rand() < o.r / 100) left = left.concat(Array.from({ length: Math.max(0, o.c - left.length) }, () => Math.floor(rand() * o.h)));
      return left;
    });
    curve.push(books.filter((b) => b.length).length / N);
  }
  return { curve, books };
}
const seeded = (seed: number) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

function copies(root: HTMLElement) {
  const knobs = $$<HTMLInputElement>(root, "[data-k]"), plot = $(root, "[data-plot]"), res = $(root, "[data-res]"), net = $(root, "[data-net]");
  let seed = 5;
  const paint = () => {
    const o = Object.fromEntries(knobs.map((k) => [k.dataset.k, Number(k.value)])) as { c: number; l: number; f: number; h: number; r: number };
    knobs.forEach((k) => ($(root, `[data-o="${k.dataset.k}"]`).textContent = k.dataset.k === "l" || k.dataset.k === "r" ? `${k.value}%` : k.dataset.k === "f" && k.value === "0" ? t("无", "none") : k.value));
    const rand = seeded(seed), runs = Array.from({ length: 40 }, () => history(o, rand));
    const mean = runs[0].curve.map((_, i) => runs.reduce((a, r) => a + r.curve[i], 0) / runs.length);
    res.textContent = `${Math.round(mean[10] * 100)}%`;
    const w = Math.max(320, plot.clientWidth);
    const f: Frame = { w, h: 220, l: 44, r: 26, t: 10, b: 26, x: [0, 1000], y: [0, 1] };
    const thin = runs.slice(0, 12).map((r) => `<path class="ln k2" style="opacity:.28;stroke-width:1" d="${path(f, r.curve.map((v, i) => [i * 100, v]))}"/>`).join("");
    plot.innerHTML = svg(f, "", t("一千年间还有多少书", "Books remaining over a thousand years"), `${axes(f, [[0, "0"], [500, "500"], [1000, t("1000 年", "1,000 yr")]], [[0, "0"], [0.5, "50%"], [1, "100%"]])}${thin}<path class="ln k1" d="${path(f, mean.map((v, i) => [i * 100, v]))}"/>`);
    net.innerHTML = runs[0].books.map((b) => `<i class="${b.length ? "k3" : "off"}"></i>`).join("");
  };
  knobs.forEach((k) => k.addEventListener("input", paint));
  $(root, "[data-run]").addEventListener("click", () => ((seed += 1), paint()));
  new ResizeObserver(paint).observe(plot);
  paint();
}

const PLACES = [
  ["紫禁城", "Forbidden City", 0], ["圆明园", "Summer Palace", 0], ["沈阳", "Shenyang", 1], ["承德", "Chengde", 2], ["镇江", "Zhenjiang", 3], ["扬州", "Yangzhou", 3], ["杭州", "Hangzhou", 3],
] as const;
const REGIONS = [["京师", "capital", 0.18], ["关外", "Manchuria", 0.1], ["塞外", "frontier", 0.08], ["江南", "south", 0.22]] as const;

function pavilion(root: HTMLElement) {
  const box = $(root, "[data-places]"), left = $(root, "[data-left]"), hist = $(root, "[data-hist]"), story = $(root, "[data-story]"), run = $<HTMLButtonElement>(root, "[data-run]");
  let sets = [0, 0, 0, 0, 0, 0, 0], seed = 11;
  const paint = () => {
    const used = sets.reduce((a, b) => a + b, 0);
    box.innerHTML = PLACES.map(([a, b, r], i) => `<button type="button" data-p="${i}" aria-label="${t(a, b)}: ${sets[i]}"><b>${t(a, b)}</b><span>${t(REGIONS[r][0], REGIONS[r][1])}</span><em>${"<i></i>".repeat(sets[i])}</em></button>`).join("");
    left.textContent = used < 7 ? t(`还有 ${7 - used} 部没放`, `${7 - used} sets still to place`) : "";
    run.disabled = used === 0;
  };
  /** fifty years at a time: war by region, then each hall's own fire */
  const once = (rand: () => number, log?: string[]) => {
    const alive = sets.slice();
    for (let y = 50; y <= 250; y += 50) {
      REGIONS.forEach(([a, b, p], r) => {
        if (rand() >= p) return;
        PLACES.forEach(([x, z, reg], i) => {
          if (reg === r && rand() < 0.7 && alive[i]) log?.push(t(`第 ${y} 年，${a}兵祸，${x}的 ${alive[i]} 部毁`, `Year ${y}: war in the ${b}; ${alive[i]} set(s) at ${z} lost`)), (alive[i] = 0);
        });
      });
      PLACES.forEach(([x, z], i) => {
        if (rand() < 0.06 && alive[i]) log?.push(t(`第 ${y} 年，${x}失火，${alive[i]} 部毁`, `Year ${y}: fire at ${z}; ${alive[i]} set(s) lost`)), (alive[i] = 0);
      });
    }
    return alive.reduce((a, b) => a + b, 0);
  };
  box.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-p]");
    if (!b) return;
    const i = Number(b.dataset.p), used = sets.reduce((a, c) => a + c, 0);
    if (used < 7) sets[i]++;
    else if (sets[i]) sets[i] = 0;
    paint();
    $<HTMLElement>(box, `[data-p="${i}"]`).focus();
  });
  const PRESETS: Record<string, number[]> = { history: [1, 1, 1, 1, 1, 1, 1], one: [7, 0, 0, 0, 0, 0, 0], south: [0, 0, 0, 0, 3, 2, 2], clear: [0, 0, 0, 0, 0, 0, 0] };
  $$<HTMLElement>(root, "[data-preset]").forEach((b) => b.addEventListener("click", () => ((sets = PRESETS[b.dataset.preset!].slice()), paint())));
  run.addEventListener("click", () => {
    const rand = seeded((seed += 17)), tally = Array(8).fill(0) as number[];
    let sum = 0;
    for (let i = 0; i < 4000; i++) {
      const k = once(rand);
      tally[k]++;
      sum += k;
    }
    const log: string[] = [], end = once(rand, log);
    $(root, "[data-any]").textContent = `${Math.round((1 - tally[0] / 4000) * 100)}%`;
    $(root, "[data-mean]").textContent = (sum / 4000).toFixed(1);
    const top = Math.max(...tally);
    hist.innerHTML = tally.map((v, k) => `<div><i style="height:${Math.round((v / top) * 80)}px"></i><span>${k}${t("\u2009部", "")}</span></div>`).join("");
    story.innerHTML = `<li><b>${t("其中一次：", "One run:")}</b></li>${log.map((s) => `<li>${s}</li>`).join("")}<li>${t(`250 年后还剩 ${end} 部。`, `After 250 years ${end} set(s) remain.`)}</li>`;
  });
  paint();
}

function drawweb(root: HTMLElement) {
  const D = json<{ pew: [number, number][]; wei: { tau: number; k: number } }>(root);
  const plot = $(root, "[data-plot]"), go = $<HTMLButtonElement>(root, "[data-reveal]"), verdict = $(root, "[data-verdict]");
  let ys: (number | null)[] = [1, ...Array<null>(10).fill(null)], shown = false, sel = 1, f: Frame;
  const pts = () => ys.flatMap((v, i) => (v === null ? [] : [[i, v] as [number, number]]));
  const paint = () => {
    const w = Math.max(320, plot.clientWidth);
    f = { w, h: w < 560 ? 260 : 320, l: 46, r: 16, t: 14, b: 30, x: [0, 10.5], y: [0, 1] };
    const truth = shown
      ? `<path class="ln kw" d="${path(f, Array.from({ length: 43 }, (_, i) => [i / 4, Math.exp(-(((i / 4) / D.wei.tau) ** D.wei.k))]))}"/>${D.pew.map(([y, g]) => `<circle class="dot" cx="${sx(f, 2023.79 - (y + 0.5))}" cy="${sy(f, 1 - g / 100)}" r="5" fill="var(--web)"/>`).join("")}`
      : "";
    const mine = pts();
    plot.innerHTML = svg(f, "", t("你画的网页存活曲线", "Your survival curve for web pages"), `${axes(f, [0, 2, 4, 6, 8, 10].map((v) => [v, v === 10 ? t("10 年", "10 yr") : String(v)]), [0, 0.25, 0.5, 0.75, 1].map((v) => [v, `${v * 100}%`]))}<path class="ln k1" d="${path(f, mine)}"/>${mine.map(([x, y]) => `<circle cx="${sx(f, x)}" cy="${sy(f, y)}" r="${x === sel && !shown ? 6 : 3.5}" fill="var(--keep)"/>`).join("")}${truth}`);
    plot.querySelector("svg")!.setAttribute("tabindex", "0");
    go.disabled = shown || ys.filter((v) => v !== null).length < 6;
  };
  /** every year between the last point and this one is filled in, so one stroke draws the whole line */
  let from: [number, number] | null = null;
  const set = (year: number, v: number) => {
    const a = from ?? [year, v];
    const lo = Math.min(a[0], year), hi = Math.max(a[0], year);
    for (let x = lo; x <= hi; x++) if (x > 0) ys[x] = a[0] === year ? v : a[1] + ((v - a[1]) * (x - a[0])) / (year - a[0]);
    from = [year, v];
    sel = year;
  };
  const at = (e: PointerEvent) => {
    const el = plot.querySelector("svg")!, r = el.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * f.w, py = ((e.clientY - r.top) / r.height) * f.h;
    const x = Math.round(((px - f.l) / (f.w - f.l - f.r)) * 10.5), y = 1 - (py - f.t) / (f.h - f.t - f.b);
    if (x >= 1 && x <= 10) set(x, Math.min(1, Math.max(0, y))), paint();
  };
  let down = false;
  plot.addEventListener("pointerdown", (e) => {
    if (shown) return;
    down = true;
    from = null;
    plot.setPointerCapture(e.pointerId);
    at(e);
  });
  plot.addEventListener("pointermove", (e) => down && at(e));
  plot.addEventListener("pointerup", () => (down = false));
  plot.addEventListener("keydown", (e) => {
    if (shown || !/^Arrow/.test(e.key)) return;
    e.preventDefault();
    if (e.key === "ArrowLeft") sel = Math.max(1, sel - 1);
    else if (e.key === "ArrowRight") sel = Math.min(10, sel + 1);
    else {
      const v = ys[sel] ?? ys.slice(0, sel).filter((q) => q !== null).pop() ?? 1;
      ys[sel] = Math.min(1, Math.max(0, v + (e.key === "ArrowUp" ? 0.05 : -0.05)));
    }
    paint();
    plot.querySelector("svg")!.focus();
  });
  go.addEventListener("click", () => {
    shown = true;
    const known = pts();
    const mine = (a: number) => {
      const hi = known.find(([x]) => x >= a) ?? known[known.length - 1], lo = [...known].reverse().find(([x]) => x <= a) ?? known[0];
      return hi[0] === lo[0] ? lo[1] : lo[1] + ((hi[1] - lo[1]) * (a - lo[0])) / (hi[0] - lo[0]);
    };
    const gaps = D.pew.map(([y, g]) => mine(2023.79 - (y + 0.5)) - (1 - g / 100));
    const off = Math.round((gaps.reduce((a, b) => a + Math.abs(b), 0) / gaps.length) * 100), lean = gaps.reduce((a, b) => a + b, 0);
    verdict.textContent = t(`你和实测平均差 ${off} 个百分点，${lean > 0 ? "比实际乐观" : "比实际悲观"}。2013 年的网页十年后还有 62% 打得开。`, `You were off by ${off} points on average, ${lean > 0 ? "more hopeful than the data" : "gloomier than the data"}. Ten years on, 62% of the pages of 2013 still loaded.`);
    paint();
  });
  $(root, "[data-reset]").addEventListener("click", () => {
    ys = [1, ...Array<null>(10).fill(null)];
    shown = false;
    sel = 1;
    verdict.textContent = "";
    paint();
  });
  new ResizeObserver(paint).observe(plot);
  paint();
}

const GAMES: Record<string, (root: HTMLElement) => void> = { guess, draw, tombs, even, copies, pavilion, drawweb };
export function initPlay(doc: ParentNode) {
  for (const root of doc.querySelectorAll<HTMLElement>("[data-fig]")) {
    const run = GAMES[root.dataset.fig!];
    if (run && !root.hasAttribute("data-on")) root.setAttribute("data-on", ""), run(root);
  }
}
