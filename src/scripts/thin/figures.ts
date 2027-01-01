/**
 * The figures of the report the reader can work (components/thin/Figure.astro). Each reads the JSON beside it and
 * redraws its own box; nothing runs unless it is touched.
 */
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lg = Math.log10;
const pct = (v: number) => `${v.toFixed(2)}%`;
const path = (pts: number[][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join("");
const scale = (a: number, b: number) => (v: number) => ((v - a) / (b - a)) * 100;
const $ = <T extends Element = HTMLElement>(r: Element, q: string) => r.querySelector<T>(q)!;
const all = <T extends Element = HTMLElement>(r: Element, q: string) => [...r.querySelectorAll<T>(q)];
const json = <T>(r: Element): T => JSON.parse($(r, "[data-json]").textContent!) as T;
const press = (buttons: Element[], on: Element) => buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === on)));

/* ───── guess the fineness ───── */
function guess(r: Element) {
  const { marks, roman } = json<{ marks: number[]; roman: [number, number][] }>(r);
  const X = scale(-20, 290), Y = (v: number) => 100 - v;
  const plot = $(r, "[data-plot]"), line = $<SVGPathElement>(r, "[data-mine]"), told = $(r, "[data-told]"), zh = document.documentElement.lang.startsWith("zh");
  const handles = all<HTMLButtonElement>(r, "[data-handle]");
  const vals = marks.map(() => 98);
  const pts = [...roman].sort((a, b) => a[0] - b[0]);
  const at = (y: number) => {
    let i = 0;
    while (i < pts.length - 1 && pts[i + 1][0] <= y) i++;
    const [a, va] = pts[i], [b, vb] = pts[i + 1] ?? pts[i];
    return y <= a || b === a ? va : va + ((vb - va) * (y - a)) / (b - a);
  };
  const draw = () => {
    line.setAttribute("d", path(marks.map((m, i) => [X(m), Y(vals[i])])));
    handles.forEach((h, i) => {
      h.style.top = `${Y(vals[i])}%`;
      h.setAttribute("aria-valuenow", String(Math.round(vals[i])));
      h.setAttribute("aria-valuetext", `${Math.round(vals[i])}%`);
      h.dataset.v = `${Math.round(vals[i])}%`;
    });
  };
  const set = (i: number, v: number) => ((vals[i] = clamp(v, 0, 100)), draw());
  handles.forEach((h, i) => {
    h.addEventListener("keydown", (e) => {
      const step = e.key === "ArrowUp" ? 2 : e.key === "ArrowDown" ? -2 : e.key === "PageUp" ? 10 : e.key === "PageDown" ? -10 : 0;
      if (step) (e.preventDefault(), set(i, vals[i] + step));
    });
    h.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      h.setPointerCapture(e.pointerId);
      h.focus();
      const move = (m: PointerEvent) => {
        const box = plot.getBoundingClientRect();
        set(i, 100 - ((m.clientY - box.top) / box.height) * 100);
      };
      h.addEventListener("pointermove", move);
      h.addEventListener("pointerup", () => h.removeEventListener("pointermove", move), { once: true });
    });
  });
  $<HTMLButtonElement>(r, "[data-show]").addEventListener("click", () => {
    r.setAttribute("data-shown", "");
    const off = marks.map((m, i) => vals[i] - at(m));
    const mean = off.reduce((s, v) => s + Math.abs(v), 0) / off.length;
    const k = off.reduce((best, v, i) => (Math.abs(v) > Math.abs(off[best]) ? i : best), 0);
    const year = marks[k] === 1 ? (zh ? "公元 1 年" : "AD 1") : zh ? `公元 ${marks[k]} 年` : `AD ${marks[k]}`;
    told.textContent = zh
      ? `你的平均偏差是 ${mean.toFixed(0)} 个百分点。差得最远的是${year}：你画 ${vals[k].toFixed(0)}%，实测约 ${at(marks[k]).toFixed(0)}%。`
      : `You were off by ${mean.toFixed(0)} points on average. Furthest at ${year}: you drew ${vals[k].toFixed(0)}%, the measured figure is about ${at(marks[k]).toFixed(0)}%.`;
  });
  draw();
}

/* ───── tell two coins apart ───── */
function weigh(r: Element) {
  const zh = document.documentElement.lang.startsWith("zh");
  const RHO = (f: number) => 1 / (f / 10.49 + (1 - f) / 8.96);
  const told = $(r, "[data-told]");
  let coins: { f: number; m: number; vol: number }[] = [], used = new Set<string>(), cut = false;
  const noise = (s: number) => (Math.random() + Math.random() + Math.random() - 1.5) * s;
  const reset = () => {
    const high = Math.random() < 0.5 ? 0 : 1;
    const vol = 3.2 / RHO(0.8);
    coins = [0, 1].map((i) => {
      const f = i === high ? 0.8 : 0.5, v = vol * (1 + noise(0.11)); // hand-struck blanks differ in size
      return { f, vol: v, m: RHO(f) * v };
    });
    used = new Set();
    cut = false;
    all(r, "[data-log]").forEach((u) => (u.textContent = ""));
    all<HTMLButtonElement>(r, "[data-tool]").forEach((b) => (b.disabled = false));
    all<HTMLButtonElement>(r, "[data-pick]").forEach((b) => (b.disabled = false));
    all(r, "[data-box]").forEach((b) => b.removeAttribute("data-cut"));
    told.textContent = zh ? "先试几种办法，再下判断。剪开能知道答案，但钱就毁了。" : "Try some tests, then judge. Cutting tells you for sure and destroys the coin.";
  };
  const say = (i: number, text: string) => {
    const li = document.createElement("li");
    li.textContent = text;
    $(r, `[data-log="${"AB"[i]}"]`).append(li);
  };
  const tools: Record<string, (i: number) => string> = {
    look: () => (zh ? "看：银白色，和另一枚一样" : "Look: silvery, like the other"),
    stone: (i) => {
      const seen = Math.round(93 + noise(4) + coins[i].f * 2);
      return zh ? `试金石：表层约 ${seen}% 银` : `Touchstone: surface about ${seen}% silver`;
    },
    scale: (i) => (zh ? `天平：${coins[i].m.toFixed(2)} 克` : `Balance: ${coins[i].m.toFixed(2)} g`),
    water: (i) => {
      const d = coins[i].m / (coins[i].vol * (1 + noise(0.02)));
      return zh ? `密度：${d.toFixed(2)} 克/立方厘米` : `Density: ${d.toFixed(2)} g/cm³`;
    },
    cut: (i) => {
      $(r, `[data-box="${"AB"[i]}"]`).setAttribute("data-cut", coins[i].f > 0.6 ? "rich" : "poor");
      return zh ? `剪开：里面含银 ${coins[i].f * 100}%` : `Cut: ${coins[i].f * 100}% silver inside`;
    },
  };
  const WHY: Record<string, [string, string]> = {
    look: ["看不出来：两枚表面都被处理过。", "Looking tells nothing: both surfaces were treated."],
    stone: ["试金石量的是表层，表层富银，两枚读数几乎一样。", "A touchstone reads the surface, which is rich in silver on both."],
    scale: ["重量有用但不可靠：手工打制的钱大小本来就不一。", "Weight helps but cannot settle it: hand-struck blanks differ anyway."],
    water: ["排水量出密度，是不毁钱最可靠的办法：八成银约 10.14，五成约 9.67。", "Density is the best test that spares the coin: about 10.14 for 80% silver, 9.67 for 50%."],
    cut: ["剪开最确定，代价是钱毁了。", "Cutting is certain, and the coin is gone."],
  };
  all<HTMLButtonElement>(r, "[data-tool]").forEach((b) =>
    b.addEventListener("click", () => {
      const k = b.dataset.tool!;
      used.add(k);
      b.disabled = true;
      cut ||= k === "cut";
      [0, 1].forEach((i) => say(i, tools[k](i)));
      told.textContent = WHY[k][zh ? 0 : 1];
    }),
  );
  all<HTMLButtonElement>(r, "[data-pick]").forEach((b) =>
    b.addEventListener("click", () => {
      const i = b.dataset.pick === "A" ? 0 : 1, right = coins[i].f > 0.6;
      const how = cut ? (zh ? "（你把钱剪开了）" : " (you cut the coins)") : used.size === 0 ? (zh ? "（一项都没测，是猜的）" : " (a pure guess, untested)") : "";
      told.textContent = (right ? (zh ? "判对了" : "Right") : zh ? "判错了" : "Wrong") + how + (zh ? `：钱 ${"AB"[coins[0].f > 0.6 ? 0 : 1]} 含银八成。` : `: coin ${"AB"[coins[0].f > 0.6 ? 0 : 1]} is 80% silver.`);
      all<HTMLButtonElement>(r, "[data-pick]").forEach((x) => (x.disabled = true));
    }),
  );
  $(r, "[data-again]").addEventListener("click", reset);
  reset();
}

/* ───── wheat against the silver ───── */
function price(r: Element) {
  const b = $<HTMLButtonElement>(r, "[data-law]");
  b.addEventListener("click", () => {
    const on = !r.hasAttribute("data-shown");
    r.toggleAttribute("data-shown", on);
    b.setAttribute("aria-pressed", String(on));
  });
}

/* ───── Yuan: read a year ───── */
function yuan(r: Element) {
  const { issue, silver } = json<{ issue: [number, number][]; silver: [number, number | null, number | null][] }>(r);
  const zh = document.documentElement.lang.startsWith("zh"), told = $(r, "[data-told]");
  const X = scale(1259.5, 1355.5), cursors = all(r, "[data-cursor]"), bars = all(r, ".bar");
  const show = (year: number) => {
    const y = Math.round(clamp(year, 1260, 1355)), v = issue.find((q) => q[0] === y)![1];
    const s = silver.find((q) => q[0] === y);
    const era = y <= 1275 ? (zh ? "银本位" : "silver standard") : y <= 1309 ? (zh ? "名义银本位" : "nominal silver") : zh ? "纯纸币" : "fiat";
    const n = zh ? `${(v / 10).toLocaleString("zh-CN", { maximumFractionDigits: 1 })} 万锭` : `${(v * 1000).toLocaleString("en-US")} ding`;
    const price = s && s[2] !== null ? (zh ? `；民间一两银合 ${s[2]} 贯` : `; a liang of silver ${s[2]} strings on the market`) : "";
    told.textContent = zh ? `${y} 年（${era}）发钞 ${n}${price}。` : `${y} (${era}): ${n} issued${price}.`;
    cursors.forEach((c) => (c.style.left = pct(X(y))));
    bars.forEach((b) => b.toggleAttribute("data-on", Number(b.dataset.y) === y));
  };
  all(r, "[data-hover]").forEach((p) => {
    const move = (e: PointerEvent) => {
      const box = p.getBoundingClientRect();
      show(1259.5 + ((e.clientX - box.left) / box.width) * 96);
    };
    p.addEventListener("pointermove", move);
    p.addEventListener("pointerdown", move);
  });
}

/* ───── gold yuan: scrub the date ───── */
function jyq(r: Element) {
  const Q = json<{ d: string; v: number; how: string; over?: boolean; about?: boolean }[]>(r);
  const zh = document.documentElement.lang.startsWith("zh");
  const range = $<HTMLInputElement>(r, "[data-range]"), pts = all(r, ".pt[data-i]"), cursor = $(r, "[data-cursor]");
  const show = () => {
    const i = Number(range.value), q = Q[i];
    const [y, m, d] = q.d.split("-").map(Number);
    $(r, "[data-date]").textContent = zh ? `${y} 年 ${m} 月 ${d} 日` : q.d;
    const lead = q.over ? (zh ? "超过 " : "over ") : q.about ? (zh ? "约 " : "about ") : "";
    $(r, "[data-rate]").textContent = lead + q.v.toLocaleString("en-US");
    const w = 400 / q.v;
    $(r, "[data-worth]").textContent = w >= 10 ? w.toFixed(0) : w >= 1 ? w.toFixed(1) : w >= 0.1 ? w.toFixed(2) : w.toFixed(3);
    cursor.style.left = pts[i].style.left;
    pts.forEach((p, k) => p.toggleAttribute("data-on", k === i));
    range.setAttribute("aria-valuetext", `${q.d} · ${q.v}`);
  };
  range.addEventListener("input", show);
  show();
}

/* ───── two debts ───── */
function twodebts(r: Element) {
  const b = $<HTMLButtonElement>(r, "[data-net]");
  b.addEventListener("click", () => {
    const on = !r.hasAttribute("data-shown");
    r.toggleAttribute("data-shown", on);
    b.setAttribute("aria-pressed", String(on));
  });
}

/* ───── the forty-three falls ───── */
// a fall’s own start, end and split under a changed rule, where they differ from the written one
type Own = [number, number, Record<string, number> | null] | null;
interface Ep { k: string; iso: string; n: string; a: number; b: number; d0: number; d1: number; p: Record<string, number> | null }
function episodes(r: Element) {
  const D = json<{ variants: Record<string, { list: [string, number, number, string | null, string | null, string | null, string | null, Own][] }>; episodes: Ep[]; zh: boolean; routes: Record<string, string>; short: Record<string, string> }>(r);
  const zh = D.zh, grid = $(r, "[data-grid]"), detail = $(r, "[data-detail]");
  const state = { count: "sep", fall: "main", price: "main", tol: "main", fiscal: "main" };
  const eras: [string, string, (y: number) => boolean][] = [
    ["gold", zh ? "1816—1918 年开始" : "Begun 1816–1918", (y) => y < 1919],
    ["wars", zh ? "两次大战之间" : "Between the wars", (y) => y >= 1919 && y < 1940],
    ["rep", zh ? "1940—1979 年开始" : "Begun 1940–79", (y) => y >= 1940 && y < 1980],
    ["mkt", zh ? "1980 年以后开始" : "Since 1980", (y) => y >= 1980],
  ];
  let open = "";
  // where each way of counting keeps the leading route in a row, and which terms it sets side by side
  const COUNTS = {
    sep: { at: 3, parts: ["interest", "growth", "inflation", "primary", "other"] },
    net: { at: 4, parts: ["real", "growth", "primary", "other"] },
    rg: { at: 5, parts: ["rg", "primary", "other"] },
    bal: { at: 6, parts: ["budget", "growth", "inflation", "other"] },
  } as const;
  const NET: Record<string, string[]> = { real: ["interest", "inflation"], rg: ["interest", "growth", "inflation"], budget: ["interest", "primary"] };
  const variant = () => [state.fall, state.price, state.tol, state.fiscal].find((v) => v !== "main") ?? "main";
  const names = new Map(D.episodes.map((e) => [e.iso, e.n]));
  const draw = () => {
    const list = D.variants[variant()].list;
    grid.textContent = "";
    // the legend keeps only the routes this way of counting can name
    const named: readonly string[] = COUNTS[state.count as keyof typeof COUNTS].parts;
    all(r, "[data-leg]").forEach((el) => (el.hidden = !named.includes(el.dataset.leg!)));
    for (const [, label, test] of eras) {
      const rows = list.filter((e) => test(e[1]));
      const row = document.createElement("div");
      row.className = "era-row";
      const h = document.createElement("p");
      const tally: Record<string, number> = {};
      const at = COUNTS[state.count as keyof typeof COUNTS].at;
      rows.forEach((e) => {
        const k = e[at] as string | null;
        if (k) tally[k] = (tally[k] ?? 0) + 1;
      });
      h.innerHTML = `<b></b><span></span>`;
      h.querySelector("b")!.textContent = label;
      h.querySelector("span")!.textContent = Object.entries(tally).sort((x, y) => y[1] - x[1]).map(([k, n]) => `${D.routes[k]} ${n}`).join(zh ? " · " : ", ");
      const tiles = document.createElement("div");
      tiles.className = "tiles";
      for (const e of rows) {
        const key = `${e[0]}-${e[1]}-${e[2]}`, lead = e[at] as string | null;
        const b = document.createElement("button");
        b.type = "button";
        b.className = `tile ${lead ?? "none"}`;
        b.dataset.k = key;
        const name = names.get(e[0]) ?? e[0];
        b.innerHTML = `<span></span><small></small>`;
        b.querySelector("span")!.textContent = D.short[e[0]] ?? name;
        b.querySelector("small")!.textContent = `${e[1]}–${e[2]}`;
        b.setAttribute("aria-label", `${name} ${e[1]}–${e[2]}${lead ? `，${D.routes[lead]}` : zh ? "，无法拆账" : ", not split"}`);
        b.setAttribute("aria-pressed", String(open === key));
        b.addEventListener("click", () => ((open = open === key ? "" : key), draw()));
        tiles.append(b);
      }
      row.append(h, tiles);
      grid.append(row);
    }
    const [iso, a, b] = open.split("-");
    const ep = open ? D.episodes.find((e) => e.iso === iso && e.a === Number(a) && e.b === Number(b)) : null;
    const vr = open ? list.find((e) => `${e[0]}-${e[1]}-${e[2]}` === open) : null;
    detail.textContent = "";
    if (!open || !vr) {
      const p = document.createElement("p");
      p.textContent = zh ? "点一个方块看这一段的拆分。" : "Open a square to see its split.";
      detail.append(p);
      return;
    }
    const own = vr[7];
    const split = own ? own[2] : ep?.p;
    const d0 = own ? own[0] : ep?.d0, d1 = own ? own[1] : ep?.d1;
    const title = document.createElement("p");
    title.className = "dt";
    title.textContent = `${names.get(iso) ?? iso} ${a}–${b}${d0 !== undefined ? `${zh ? "：" : ": "}${d0.toFixed(0)}% → ${d1!.toFixed(0)}%` : ""}`;
    detail.append(title);
    if (!split) {
      const p = document.createElement("p");
      p.textContent = zh ? "有几年缺利息、财政余额、增长或价格数据，没有拆账。" : "Some years lack interest, balance, growth or price data, so it is not split.";
      detail.append(p);
      return;
    }
    const parts: readonly string[] = COUNTS[state.count as keyof typeof COUNTS].parts;
    const val = (k: string) => (NET[k] ? NET[k].reduce((s, q) => s + split[q], 0) : split[k]);
    const max = Math.max(...parts.map((k) => Math.abs(val(k))), 1);
    for (const k of parts) {
      const v = val(k), row = document.createElement("div");
      row.className = "wf-row";
      row.innerHTML = `<span></span><div class="wf-track"><i class="fill"></i><b></b></div>`;
      // a primary balance that pushed the ratio up was a deficit
      row.querySelector("span")!.textContent = k === "primary" && v > 0 ? (zh ? "基本赤字" : "Deficit") : D.routes[k];
      const i = row.querySelector("i")!, t = row.querySelector("b")!;
      i.className = `fill ${k}`;
      const w = (Math.abs(v) / max) * 32;
      i.setAttribute("style", v < 0 ? `right:50%;width:${w}%` : `left:50%;width:${w}%`);
      t.setAttribute("style", v < 0 ? `right:${50 + w}%` : `left:${50 + w}%`);
      t.textContent = `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(0)}`;
      detail.append(row);
    }
  };
  all(r, ".seg").forEach((seg) =>
    all(seg, "button").forEach((b) =>
      b.addEventListener("click", () => {
        const key = (seg as HTMLElement).dataset.key as keyof typeof state;
        state[key] = (b as HTMLElement).dataset.v!;
        press(all(seg, "button"), b);
        // one rule is changed at a time: the other switches go back to the written one
        if (key !== "count" && state[key] !== "main")
          all(r, ".seg").forEach((o) => {
            const k = (o as HTMLElement).dataset.key as keyof typeof state;
            if (k !== key && k !== "count") {
              state[k] = "main";
              press(all(o, "button"), o.querySelector('[data-v="main"]')!);
            }
          });
        draw();
      }),
    ),
  );
  draw();
}

/* ───── money and prices ───── */
function scatter(r: Element) {
  const { pts, zh } = json<{ pts: [string, number, number, number][]; zh: boolean }>(r);
  const X = scale(-5, 45), Y = (v: number) => 100 - ((v + 10) / 60) * 100;
  const dots = all(r, ".cloud .pt"), fit = $<SVGPathElement>(r, "[data-fit]"), told = $(r, "[data-told]"), plot = $(r, ".plot");
  const bands: Record<string, (m: number) => boolean> = { all: (m) => m < 100, low: (m) => m < 7, high: (m) => m >= 10 && m < 100 };
  const names: Record<string, [string, string]> = { AUS: ["澳大利亚", "Australia"], BEL: ["比利时", "Belgium"], CAN: ["加拿大", "Canada"], CHE: ["瑞士", "Switzerland"], DEU: ["德国", "Germany"], DNK: ["丹麦", "Denmark"], ESP: ["西班牙", "Spain"], FIN: ["芬兰", "Finland"], FRA: ["法国", "France"], GBR: ["英国", "Britain"], IRL: ["爱尔兰", "Ireland"], ITA: ["意大利", "Italy"], JPN: ["日本", "Japan"], NLD: ["荷兰", "Netherlands"], NOR: ["挪威", "Norway"], PRT: ["葡萄牙", "Portugal"], SWE: ["瑞典", "Sweden"], USA: ["美国", "United States"] };
  const set = (band: string) => {
    const use = pts.filter((p) => bands[band](p[2]));
    pts.forEach((p, i) => dots[i].toggleAttribute("data-off", !bands[band](p[2])));
    const n = use.length, mx = use.reduce((s, p) => s + p[2], 0) / n, my = use.reduce((s, p) => s + p[3], 0) / n;
    const sxy = use.reduce((s, p) => s + (p[2] - mx) * (p[3] - my), 0), sxx = use.reduce((s, p) => s + (p[2] - mx) ** 2, 0), syy = use.reduce((s, p) => s + (p[3] - my) ** 2, 0);
    const k = sxy / sxx, c = my - k * mx;
    const lo = Math.max(-5, Math.min(...use.map((p) => p[2]))), hi = Math.min(45, Math.max(...use.map((p) => p[2])));
    fit.setAttribute("d", path([[X(lo), Y(c + k * lo)], [X(hi), Y(c + k * hi)]]));
    told.textContent = zh ? `${n} 个十年：斜率 ${k.toFixed(2)}，相关系数 ${(sxy / Math.sqrt(sxx * syy)).toFixed(2)}。虚线是“货币增多少、物价涨多少”。` : `${n} decades: slope ${k.toFixed(2)}, correlation ${(sxy / Math.sqrt(sxx * syy)).toFixed(2)}. The dashed line is one for one.`;
  };
  all(r, ".seg button").forEach((b) => b.addEventListener("click", () => (press(all(r, ".seg button"), b), set((b as HTMLElement).dataset.v!))));
  plot.addEventListener("pointermove", (e) => {
    const box = plot.getBoundingClientRect(), x = ((e as PointerEvent).clientX - box.left) / box.width * 100, y = ((e as PointerEvent).clientY - box.top) / box.height * 100;
    let best = -1, d = 12;
    dots.forEach((el, i) => {
      if (el.hasAttribute("data-off")) return;
      const dx = (parseFloat(el.style.left) - x) * (box.width / 100), dy = (parseFloat(el.style.top) - y) * (box.height / 100);
      const q = Math.hypot(dx, dy);
      if (q < d) (d = q), (best = i);
    });
    dots.forEach((el, i) => el.toggleAttribute("data-on", i === best));
    if (best >= 0) {
      const [iso, y0, m, pi] = pts[best];
      told.textContent = zh ? `${names[iso][0]} ${y0}—${Math.min(y0 + 10, 2020)}：货币每年 ${m}%，物价每年 ${pi}%。` : `${names[iso][1]} ${y0}–${Math.min(y0 + 10, 2020)}: money ${m}% a year, prices ${pi}% a year.`;
    }
  });
  set("all");
}

/* ───── r against g ───── */
function sim(r: Element) {
  const { today, zh } = json<{ today: { iso: string; n: string; r: number; g: number; pb: number; d: number }[]; zh: boolean }>(r);
  const inputs = Object.fromEntries(all<HTMLInputElement>(r, "[data-in]").map((i) => [i.dataset.in!, i])) as Record<"r" | "g" | "pb" | "d", HTMLInputElement>;
  const line = $<SVGPathElement>(r, "[data-line]"), flat = $<SVGPathElement>(r, "[data-flat]"), grid = $<SVGPathElement>(r, "[data-g1]"), told = $(r, "[data-told]");
  const run = () => {
    const rr = Number(inputs.r.value) / 100, g = Number(inputs.g.value) / 100, pb = Number(inputs.pb.value), d0 = Number(inputs.d.value);
    const seq = [d0];
    for (let t = 1; t <= 20; t++) seq.push(Math.max(0, (seq[t - 1] * (1 + rr)) / (1 + g) - pb));
    const top = Math.ceil(Math.max(...seq, d0 * 1.2, 40) / 50) * 50;
    const Y = (v: number) => 100 - (v / top) * 100;
    line.setAttribute("d", path(seq.map((v, t) => [t * 5, Y(v)])));
    flat.setAttribute("d", `M0 ${Y(d0)}H100`);
    grid.setAttribute("d", `M0 ${Y(top / 2)}H100M0 0H100`);
    $(r, "[data-top]").textContent = `${top}%`;
    $(r, "[data-top]").style.top = "0%";
    $(r, "[data-mid]").textContent = `${top / 2}%`;
    $(r, "[data-mid]").style.top = "50%";
    for (const [k, i] of Object.entries(inputs)) $(r, `[data-out="${k}"]`).textContent = k === "d" ? `${i.value}%` : `${Number(i.value) > 0 && k === "pb" ? "+" : ""}${Number(i.value).toFixed(1).replace("-", "−")}%`;
    const need = (d0 * (rr - g)) / (1 + g);
    const end = seq[20];
    told.textContent = zh
      ? `二十年后债务率约 ${end.toFixed(0)}%（现在 ${d0}%）。要让它原地不动，${need >= 0 ? `基本盈余至少要有 ${need.toFixed(1)}%` : `基本赤字不能超过 ${(-need).toFixed(1)}%`}。`
      : `In twenty years the ratio is about ${end.toFixed(0)}% (now ${d0}%). Holding it still needs ${need >= 0 ? `a primary surplus of at least ${need.toFixed(1)}%` : `a primary deficit of no more than ${(-need).toFixed(1)}%`}.`;
  };
  const preset = (iso: string) => {
    const c = today.find((x) => x.iso === iso)!;
    inputs.r.value = String(c.r);
    inputs.g.value = String(c.g);
    inputs.pb.value = String(c.pb);
    inputs.d.value = String(Math.round(c.d));
    run();
  };
  Object.values(inputs).forEach((i) => i.addEventListener("input", () => (all(r, "[data-preset]").forEach((b) => b.setAttribute("aria-pressed", "false")), run())));
  all(r, "[data-preset]").forEach((b) => b.addEventListener("click", () => (press(all(r, "[data-preset]"), b), preset((b as HTMLElement).dataset.preset!))));
  preset("USA");
}

/* ───── the treasurer ───── */
function game(r: Element) {
  const { zh } = json<{ zh: boolean }>(r);
  const T = (a: string, b: string) => (zh ? a : b);
  const EVENTS: [string, number][] = [
    [T("年景平常", "An ordinary year"), 0.08], [T("边境打仗了", "War on the frontier"), 0.3], [T("连年歉收，税收不上来", "Poor harvests, little tax"), 0.22], [T("年景平常", "An ordinary year"), 0.08],
    [T("大战", "A great war"), 0.6], [T("战事未停", "The war goes on"), 0.45], [T("黄河决口", "The river breaks its banks"), 0.25], [T("年景平常", "An ordinary year"), 0.08],
    [T("内乱", "Civil strife"), 0.5], [T("战后重建", "Rebuilding"), 0.3],
  ];
  let s = { p: 100, d: 1, t: 70, ag: 1, hidden: 0, round: 0, ban: 0, last: "", over: false, path: [100] as number[] };
  const out = (k: string) => $(r, `[data-s="${k}"]`);
  const line = $<SVGPathElement>(r, "[data-line]"), choices = $(r, "[data-choices]"), history = $(r, "[data-history]");
  const rate = () => 0.03 + 0.025 * Math.max(0, s.d - 1.5) + 0.0006 * Math.max(0, 70 - s.t);
  const gapNow = () => EVENTS[s.round][1] + s.d * rate();
  const draw = () => {
    out("p").textContent = s.p >= 1000 ? Math.round(s.p).toLocaleString("en-US") : s.p.toFixed(0);
    out("d").textContent = s.d.toFixed(1);
    out("t").textContent = s.t.toFixed(0);
    out("s").textContent = `${Math.round(s.ag * 100)}%`;
    ($(r, "[data-meter]") as HTMLElement).style.width = `${s.t}%`;
    const hi = Math.max(200, ...s.path);
    const Y = (v: number) => 100 - ((lg(v) - 2) / (lg(hi) - 2)) * 100;
    line.setAttribute("d", path(s.path.map((v, i) => [(i / 10) * 100, clamp(Y(v), 0, 100)])));
    const now = $<HTMLElement>(r, "[data-now]");
    now.style.left = `${(s.path.length - 1) * 10}%`;
    now.style.top = `${clamp(Y(s.path[s.path.length - 1]), 0, 100)}%`;
    $(r, "[data-hi]").textContent = Math.round(hi).toLocaleString("en-US");
    $(r, "[data-hi]").style.top = "0%";
    const done = s.over || s.round >= EVENTS.length;
    $(r, "[data-event]").textContent = done ? T("任期结束", "Your term is over") : `${T("第", "Round ")}${s.round + 1}${T(" 轮：", ": ")}${EVENTS[s.round][0]}`;
    if (done) {
      const verdict = s.p > 800 ? T("物价涨了很多倍。你走的路像元末和金圆券：连续靠印和掺，信任一丢就收不回。", "Prices multiplied. Your road looks like the late Yuan or the gold yuan: print and debase in a row, and trust does not come back.")
        : s.d > 3 ? T("物价还稳，但债务很重。像 1821 年的英国：下面要靠几十年的结余和经济增长。", "Prices held but debt is heavy, like Britain in 1821: decades of surpluses and growth ahead.")
        : s.t < 35 ? T("账面还过得去，信任很薄。下一次冲击来时，旧账可能一起爆出来。", "The books pass, but trust is thin; at the next shock the old account may come due at once.")
        : T("物价和债务都还在手里。你多半在年景好时没有乱花信任。", "Prices and debt are in hand. You probably did not spend trust carelessly in the good years.");
      $(r, "[data-need]").textContent = verdict;
      choices.textContent = "";
      return;
    }
    $(r, "[data-need]").textContent = T(`这一轮缺口相当于 ${(gapNow() * 100).toFixed(0)}% 的年收入（其中利息 ${(s.d * rate() * 100).toFixed(0)}%）。用哪种办法？`, `The gap this round is ${(gapNow() * 100).toFixed(0)}% of a year’s revenue (interest ${(s.d * rate() * 100).toFixed(0)}%). How will you fill it?`);
    const list: [string, string, boolean][] = [
      ["tax", T("加税", "Tax"), true],
      ["borrow", T("借钱", "Borrow"), s.ban === 0 && !(s.d > 3 && s.t < 45)],
      ["debase", T("掺铜", "Debase"), s.ag > 0.05],
      ["print", T("印钞", "Print"), true],
      ["repress", T("压低利率", "Hold rates down"), s.ban === 0],
      ["default", T("赖账", "Default"), s.d > 0.3],
    ];
    choices.textContent = "";
    for (const [k, label, ok] of list) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `btn pick ${k}`;
      b.textContent = label;
      b.disabled = !ok;
      b.addEventListener("click", () => play(k, label));
      choices.append(b);
    }
  };
  const play = (k: string, label: string) => {
    const gap = gapNow(), before = s.p;
    let note = "";
    if (k === "tax") {
      s.t -= 26 * gap * (s.t < 40 ? 1.6 : 1);
      if (s.t < 25) (s.d += gap / 2), (s.p *= 1 + gap / 4), (note = T("一半税收不上来，只好借和印。", "Half could not be collected; borrowed and printed instead."));
    } else if (k === "borrow") {
      s.d += gap;
      s.t -= 3;
    } else if (k === "debase") {
      s.ag = Math.max(0.03, s.ag / (1 + gap * 1.6));
      if (s.t >= 40) (s.p *= 1 + gap * 0.12), (s.hidden += gap);
      else s.p *= 1 + gap * 1.8;
      s.t -= 8 * gap + (s.ag < 0.5 ? 4 : 0);
    } else if (k === "print") {
      s.p *= 1 + gap * (s.t >= 50 ? 0.6 : s.t >= 30 ? 1.2 : 2.5);
      s.t -= 24 * gap;
    } else if (k === "repress") {
      s.d = s.d * 0.85 + gap;
      s.p *= 1.06 + gap * 0.1;
      s.t -= 6;
    } else {
      s.d *= 0.4;
      s.d += gap * 0.4;
      s.t -= 32;
      s.ban = 3;
    }
    s.ban = Math.max(0, s.ban - 1);
    if (k !== "print" && k !== "debase" && k !== "default") s.t += gap < 0.15 ? 9 : 4;
    s.t = clamp(s.t, 0, 100);
    if (s.t < 30 && s.hidden > 0) {
      s.p *= 1 + s.hidden * 3;
      s.hidden = 0;
      note = T("信任掉到 30 以下：之前掺铜攒下的账一次补涨（罗马 274 年那一类）。", "Trust under 30: the account kept from debasing comes due at once (as after 274).");
    }
    if (s.t < 15 && (k === "print" || k === "debase") && (s.last === "print" || s.last === "debase")) {
      s.p *= 8;
      s.over = true;
      note = T("人们不再愿意拿这种钱。失控了。", "No one will hold the money any longer. It has run away.");
    }
    s.last = k;
    s.path.push(s.p);
    s.round++;
    const li = document.createElement("li");
    li.textContent = `${EVENTS[s.round - 1][0]} → ${label}${T("：物价", ": prices ")}${s.p > before * 1.005 ? `+${((s.p / before - 1) * 100).toFixed(0)}%` : T("持平", "level")}${note ? `${T("。", ". ")}${note}` : ""}`;
    history.append(li);
    draw();
    (choices.querySelector("button:not([disabled])") as HTMLButtonElement | null)?.focus({ preventScroll: true });
  };
  $(r, "[data-restart]").addEventListener("click", () => {
    s = { p: 100, d: 1, t: 70, ag: 1, hidden: 0, round: 0, ban: 0, last: "", over: false, path: [100] };
    history.textContent = "";
    draw();
  });
  draw();
}

/* ───── one ruler ───── */
function power(r: Element) {
  all(r, "[data-s]").forEach((b) =>
    b.addEventListener("click", () => {
      const on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      const k = (b as HTMLElement).dataset.s!;
      all(r, `[data-line="${k}"]`).forEach((el) => el.toggleAttribute("data-off", !on));
    }),
  );
}

const WORK: Record<string, (r: Element) => void> = { guess, weigh, price, yuan, jyq, twodebts, episodes, scatter, sim, game, power };

export function initFigures(root: ParentNode) {
  root.querySelectorAll("[data-tmf]").forEach((el) => {
    const f = WORK[(el as HTMLElement).dataset.tmf!];
    if (!f) return;
    try {
      f(el);
    } catch (e) {
      console.warn(e);
    }
  });
}
