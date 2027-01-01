/** The reader's hand on the figures of the hour-of-birth report: each redraws itself with the same functions the page
 *  was built with (scripts/birth/draw.ts), from the data it carries. */
import * as P from "./draw";

type Lang = P.Lang;
type El = HTMLElement;
const $ = <T extends Element = El>(root: Element, q: string) => root.querySelector<T>(q)!;
const all = <T extends Element = El>(root: Element, q: string) => [...root.querySelectorAll<T>(q)];
const press = (buttons: El[], on: El, attr = "aria-pressed") => buttons.forEach((b) => b.setAttribute(attr, String(b === on)));
const pc = (x: number, d = 0) => `${(x * 100).toFixed(d)}%`;
/** only the chart on show is redrawn: the two widths are separate drawings, and the hidden one would cost as much
 *  again. Crossing the breakpoint redraws from the latest state. */
const wideQuery = matchMedia("(min-width: 960px)");
const latest = new Map<Element, (w: number) => string>();
const show = (scope: Element, draw: (w: number) => string) => {
  $(scope, wideQuery.matches ? ".wide" : ".tall").innerHTML = draw(wideQuery.matches ? P.WIDE : P.TALL);
};
wideQuery.addEventListener("change", () => latest.forEach((draw, scope) => show(scope, draw)));
const byWidth = (fig: El, draw: (w: number) => string, scope: Element = fig) => {
  latest.set(scope, draw);
  show(scope, draw);
};

function tooltip(fig: El, find: (target: Element, e: PointerEvent) => string | null) {
  const tip = $(fig, "[data-tip]");
  const hide = () => {
    if (!tip.hidden) tip.hidden = true;
  };
  fig.addEventListener("pointermove", (e) => {
    const text = find(e.target as Element, e);
    if (!text) return hide();
    tip.hidden = false;
    tip.textContent = text;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.transform = `translate(${Math.max(8, Math.min(e.clientX + 14, innerWidth - w - 8))}px, ${e.clientY - h - 14 < 8 ? e.clientY + 18 : e.clientY - h - 14}px)`;
  });
  fig.addEventListener("pointerleave", hide);
  addEventListener("scroll", hide, { passive: true });
}

/** the cell of an unseen sheet under the pointer (draw.ts `sheet`) */
function cellUnder(e: PointerEvent, el: Element) {
  if (!el.classList.contains("sheet")) return null;
  const r = el.getBoundingClientRect(), cols = Number(el.getAttribute("data-cols")), rows = Number(el.getAttribute("data-rows"));
  const col = Math.min(cols - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * cols)));
  const row = Math.min(rows - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * rows)));
  return { col, row, el };
}

const weekdayDays = (year: number) => {
  const n = [0, 0, 0, 0, 0, 0, 0];
  for (let t = Date.UTC(year, 0, 1); new Date(t).getUTCFullYear() === year; t += 864e5) n[(new Date(t).getUTCDay() + 6) % 7]++;
  return n;
};

type Init = (fig: El, data: any, lang: Lang) => void; // eslint-disable-line @typescript-eslint/no-explicit-any

const guess: Init = (fig, data, lang) => {
  const zh = lang === "zh", d: P.GuessData = data.d, arts = $(fig, ".art"), say = $(fig, "[data-say]"), reveal = $(fig, "[data-reveal]"), again = $(fig, "[data-again]");
  const st: P.GuessState = { guess: Array(24).fill(1 / 24), shown: false };
  let sel = 9, last: number | null = null, touched = false;
  const paint = () => byWidth(fig, (w) => P.guessSVG(d, st, w, lang));
  const setAt = (h: number, v: number) => {
    st.guess[h] = Math.max(0, Math.min(P.GUESS_MAX, v));
    touched = true;
  };
  const point = (e: PointerEvent) => {
    const art = arts.querySelector<SVGRectElement>(innerWidth >= 960 ? ".wide .hit" : ".tall .hit") ?? arts.querySelector<SVGRectElement>(".hit")!;
    const r = art.getBoundingClientRect();
    const h = Math.max(0, Math.min(23, Math.floor(((e.clientX - r.left) / r.width) * 24)));
    const v = ((r.bottom - e.clientY) / r.height) * P.GUESS_MAX;
    if (last !== null && last !== h) {
      const from = st.guess[last], n = Math.abs(h - last);
      for (let i = 1; i <= n; i++) setAt(last + Math.sign(h - last) * i, from + ((v - from) * i) / n);
    } else setAt(h, v);
    last = h;
    sel = h;
    paint();
  };
  arts.tabIndex = 0;
  arts.style.touchAction = "none";
  arts.addEventListener("pointerdown", (e) => {
    if (st.shown || !(e.target as Element).classList.contains("hit")) return;
    arts.setPointerCapture(e.pointerId);
    last = null;
    point(e);
  });
  arts.addEventListener("pointermove", (e) => arts.hasPointerCapture(e.pointerId) && point(e));
  arts.addEventListener("keydown", (e) => {
    if (st.shown || !/^Arrow/.test(e.key)) return;
    e.preventDefault();
    if (e.key === "ArrowLeft") sel = (sel + 23) % 24;
    if (e.key === "ArrowRight") sel = (sel + 1) % 24;
    if (e.key === "ArrowUp") setAt(sel, st.guess[sel] + 0.0025);
    if (e.key === "ArrowDown") setAt(sel, st.guess[sel] - 0.0025);
    say.textContent = zh ? `${sel} 时：${pc(st.guess[sel], 1)}` : `${sel}:00: ${pc(st.guess[sel], 1)}`;
    paint();
  });
  const top = (v: number[]) => v.indexOf(Math.max(...v));
  reveal.addEventListener("click", () => {
    st.shown = true;
    arts.style.touchAction = "";
    paint();
    reveal.hidden = true;
    again.hidden = false;
    const total = st.guess.reduce((a, b) => a + b, 0), off = P.tvd(st.guess, d.actual), flat = P.tvd(d.natural, d.actual);
    say.textContent = !touched
      ? zh ? `你留着一条平线。实际最高的是 ${top(d.actual)} 时，占 ${pc(Math.max(...d.actual), 1)}，是均匀分布的 ${(Math.max(...d.actual) * 24).toFixed(1)} 倍。` : `You left it flat. In fact the peak is ${top(d.actual)}:00 with ${pc(Math.max(...d.actual), 1)}, ${(Math.max(...d.actual) * 24).toFixed(1)} times an even share.`
      : zh
        ? `你画的曲线要挪 ${pc(off)} 的出生才能和实际对上；直接拿虚线（自然钟点）当答案，要挪 ${pc(flat)}。你画的最高点在 ${top(st.guess)} 时，实际在 ${top(d.actual)} 时。${Math.abs(total - 1) > 0.05 ? `你画的合计是 ${pc(total)}，比较时已按比例缩放。` : ""}`
        : `To turn your curve into the real one, ${pc(off)} of births would have to move; nature’s dashed line would need ${pc(flat)}. Your peak is at ${top(st.guess)}:00; the real one is at ${top(d.actual)}:00.${Math.abs(total - 1) > 0.05 ? ` Your curve adds to ${pc(total)}; it was rescaled for the comparison.` : ""}`;
  });
  again.addEventListener("click", () => {
    st.shown = false;
    st.guess = Array(24).fill(1 / 24);
    touched = false;
    arts.style.touchAction = "none";
    again.hidden = true;
    reveal.hidden = false;
    say.textContent = zh ? "重画一条。" : "Draw another.";
    paint();
  });
};

const weeks: Init = (fig, data, lang) => {
  const panels: P.Panel[] = data.d;
  tooltip(fig, (el, e) => {
    const c = cellUnder(e, el);
    if (!c) return null;
    const x = panels[Number(el.getAttribute("data-p"))], k = c.row * 24 + c.col, d = c.row, h = c.col, r = x.week[k] / x.natural[k];
    return lang === "zh"
      ? `${x.title}\n${P.DAYS.zh[d]} ${h} 时：占一周 ${(x.week[k] / 1000).toFixed(2)}%\n自然钟点 ${(x.natural[k] / 1000).toFixed(2)}%，是它的 ${r.toFixed(2)} 倍`
      : `${x.title}\n${P.DAYS.en[d]} ${h}:00: ${(x.week[k] / 1000).toFixed(2)}% of the week\nnature ${(x.natural[k] / 1000).toFixed(2)}%, so ${r.toFixed(2)}×`;
  });
};

const paradox: Init = (fig, data, lang) => {
  const zh = lang === "zh", pts: P.Point[] = data.d, say = $(fig, "[data-say]"), inst = $<HTMLLabelElement>(fig, "[data-inst]"), box = $<HTMLInputElement>(inst, "input");
  const st = { inst: false, open: false }, buttons = all(fig, "[data-guess]");
  const paint = () => byWidth(fig, (w) => P.paradoxSVG(pts, st, w, lang));
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      press(buttons, b);
      st.open = true;
      inst.hidden = false;
      const right = b.dataset.guess === "none";
      say.textContent = zh
        ? `${right ? "猜对了一半。" : ""}四个国家之间看不出“越多越挪”：剖宫产最少的日本挪得最多，最多的巴西排第二。再加上各国内部的机构看看。`
        : `${right ? "Half right. " : ""}Across the four countries more caesareans do not go with more movement: Japan operates least and moves most, Brazil operates most and comes second. Now add the institutions inside each country.`;
      paint();
    }),
  );
  box.addEventListener("change", () => {
    st.inst = box.checked;
    if (st.inst)
      say.textContent = zh
        ? "国内的机构多半向右上走：日本医院比诊所、巴西营利比公立、墨西哥私立比卫生部医院，剖宫产多，挪得也多。可是这条线不能跨国用。"
        : "Inside a country the line mostly rises: Japan’s hospitals above its clinics, Brazil’s for-profit above public, Mexico’s private above ministry hospitals. The line does not carry across borders.";
    paint();
  });
};

const rulers: Init = (fig, data, lang) => {
  const zh = lang === "zh", M: { key: string; name: string; desc: string; unit: string; v: (number | null)[] }[] = data.d;
  const chips = all<HTMLButtonElement>(fig, "[data-ruler]"), rows = all(fig, ".bars li"), say = $(fig, "[data-say]"), desc = $(fig, "[data-desc]");
  const ids = ["jp", "us", "br", "mx"];
  const show = (i: number) => {
    const m = M[i], have = m.v.map((v, k) => [k, v] as const).filter((x) => x[1] !== null) as [number, number][];
    const max = Math.max(...have.map((x) => x[1])), order = [...have].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    rows.forEach((row) => {
      const k = ids.indexOf(row.dataset.c!), v = m.v[k], at = order.indexOf(k);
      row.style.setProperty("--r", String(at < 0 ? order.length : at));
      row.style.setProperty("--w", v === null ? "0" : (v / max).toFixed(4));
      $(row, "b").textContent = v === null ? (zh ? "无日期" : "no dates") : m.unit === "h" ? `${v.toFixed(2)}${zh ? " 小时" : " h"}` : pc(v, 1);
    });
    desc.textContent = m.desc;
  };
  all(fig, "[data-guess]").forEach((b) =>
    b.addEventListener("click", () => {
      press(all(fig, "[data-guess]"), b);
      chips.forEach((c) => (c.disabled = false));
      say.textContent = (b.dataset.guess === "yes" ? (zh ? "猜对了。" : "Right. ") : zh ? "这次没有。" : "Not this time. ") + data.summary;
    }),
  );
  chips.forEach((c) =>
    c.addEventListener("click", () => {
      press(chips, c, "aria-checked");
      show(Number(c.dataset.ruler));
    }),
  );
};

const bound: Init = (fig, data, lang) => {
  const zh = lang === "zh", d: P.BoundData = data.d, cs = $<HTMLInputElement>(fig, "[data-cs]"), vg = $<HTMLInputElement>(fig, "[data-vg]"), say = $(fig, "[data-say]");
  const seg = all(fig, "[data-g]");
  let g = "all";
  const paint = () => {
    const st = { g, cs: Number(cs.value), vaginal: Number(vg.value) };
    byWidth(fig, (w) => P.boundSVG(d, st, w, lang));
    $(fig, "[data-cs-out]").textContent = pc(st.cs);
    $(fig, "[data-vg-out]").textContent = pc(st.vaginal, 1);
    const group = d.groups[g], model = P.boundRatio(group.cs, d.natural, st.cs, st.vaginal);
    // the share of vaginal births that must also be moved, with every caesarean already on a weekday
    let lo = 0, hi = 1;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (P.boundRatio(group.cs, d.natural, 1, mid) > group.observed) lo = mid;
      else hi = mid;
    }
    const need = pc(lo);
    say.textContent =
      model > group.observed + 0.005
        ? zh ? `模型周末比 ${pc(model)}，实际 ${pc(group.observed)}，还差一截。剖宫产全排在工作日时，还要约 ${need} 的阴道分娩也排进工作日才对得上。` : `The model gives ${pc(model)}; the actual figure is ${pc(group.observed)}. Even with every caesarean on a weekday, about ${need} of vaginal births would have to be scheduled there too.`
        : zh ? `模型周末比 ${pc(model)}，和实际 ${pc(group.observed)} 对上了。要做到这一步，光靠剖宫产不够。` : `The model gives ${pc(model)}, matching the actual ${pc(group.observed)}. Caesareans alone cannot get there.`;
  };
  seg.forEach((b) =>
    b.addEventListener("click", () => {
      press(seg, b);
      g = b.dataset.g!;
      paint();
    }),
  );
  cs.addEventListener("input", paint);
  vg.addEventListener("input", paint);
};

const modes: Init = (fig, data, lang) => {
  const tabs = all(fig, "[data-tab]"), T: { key: string; natural: number[]; clocks: P.Clock[] }[] = data.d;
  tabs.forEach((b) =>
    b.addEventListener("click", () => {
      press(tabs, b, "aria-selected");
      all(fig, "[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== b.dataset.tab));
      const panel = $(fig, `[data-panel="${b.dataset.tab}"]`), t = T.find((x) => x.key === b.dataset.tab)!;
      if (!panel.querySelector("svg")) byWidth(fig, (w) => P.modesSVG(t.clocks, t.natural, w, lang), panel);
    }),
  );
};

const groups: Init = (fig, data, lang) => {
  const lanes: P.Lane[] = data.d, say = $(fig, "[data-say]"), box = $<HTMLInputElement>(fig, "[data-low]"), buttons = all(fig, "[data-guess]");
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      press(buttons, b);
      say.textContent = (b.dataset.guess === "between" ? (lang === "zh" ? "猜对了。" : "Right. ") : lang === "zh" ? "多数国家不是这样。" : "Not in most countries. ") + data.reveal;
    }),
  );
  box.addEventListener("change", () => byWidth(fig, (w) => P.groupsSVG(lanes, box.checked, w, lang)));
};

const facilities: Init = (fig, data, lang) => {
  const zh = lang === "zh", d: Record<string, P.Fac> = data.d, art = $(fig, ".art"), say = $(fig, "[data-say]");
  let c = "br", on = -1;
  const paint = () => {
    art.classList.toggle("mx", c === "mx");
    byWidth(fig, (w) => P.facilitiesSVG(d[c], on, w, lang));
  };
  const seg = all(fig, "[data-c]");
  seg.forEach((b) =>
    b.addEventListener("click", () => {
      press(seg, b);
      c = b.dataset.c!;
      on = -1;
      all(fig, "[data-keys]").forEach((k) => (k.hidden = k.dataset.keys !== c));
      all(fig, "[data-s]").forEach((k) => k.setAttribute("aria-pressed", "false"));
      say.textContent = zh ? `秩相关 ρ = ${d[c].rho.toFixed(2)}。` : `Rank correlation ρ = ${d[c].rho.toFixed(2)}.`;
      paint();
    }),
  );
  all(fig, "[data-s]").forEach((b) =>
    b.addEventListener("click", () => {
      const s = Number(b.dataset.s);
      on = on === s ? -1 : s;
      all(b.parentElement!, "[data-s]").forEach((k) => k.setAttribute("aria-pressed", String(Number(k.dataset.s) === on)));
      paint();
    }),
  );
  paint();
  tooltip(fig, (el) => {
    const i = el.getAttribute("data-i");
    if (i === null) return null;
    const r = d[c].rows[Number(i)], [s, n, cs, work, wk] = [r[0], r[1] * 100, r[2] / 1000, r[3] / 1000, r[4] / 1000];
    return zh
      ? `${d[c].names[s]} · 一年约 ${n.toLocaleString("zh-CN")} 次出生\n剖宫产 ${pc(cs)}\n工作日 8—18 时 ${pc(work)}，周末比 ${pc(wk)}`
      : `${d[c].names[s]} · about ${n.toLocaleString("en-US")} births a year\ncaesareans ${pc(cs)}\nweekdays 8–18: ${pc(work)}; weekend ${pc(wk)} of a weekday`;
  });
};

const shifts: Init = (fig, data, lang) => {
  const zh = lang === "zh", S: P.Series[] = data.d, keys = all(fig, "[data-k]"), say = $(fig, "[data-say]");
  const on = keys.map((b) => b.getAttribute("aria-pressed") === "true");
  const marks = () => {
    const m = new Set<number>();
    if (on[0] || on[1]) [7, 14, 20].forEach((h) => m.add(h));
    if (on[3]) [13, 19].forEach((h) => m.add(h));
    if (on[2] || on[4] || on[5]) m.add(7);
    return [...m];
  };
  const paint = () => byWidth(fig, (w) => P.shiftsSVG(S, on, w, lang, marks()));
  keys.forEach((b) =>
    b.addEventListener("click", () => {
      const k = Number(b.dataset.k);
      on[k] = !on[k];
      b.setAttribute("aria-pressed", String(on[k]));
      paint();
    }),
  );
  const art = $(fig, ".art");
  art.addEventListener("pointermove", (e) => {
    const hit = (e.target as Element).closest("svg")?.querySelector<SVGRectElement>(".hit");
    if (!hit) return;
    const r = hit.getBoundingClientRect(), i = Math.floor(((e.clientX - r.left) / r.width) * 96);
    if (i < 0 || i > 95) return;
    const cursor = hit.parentElement!.querySelector(".cursor")!, x = Number(hit.getAttribute("x")) + ((i + 0.5) / 96) * Number(hit.getAttribute("width"));
    cursor.setAttribute("d", `M${x.toFixed(1)} ${hit.getAttribute("y")}v${hit.getAttribute("height")}`);
    const time = `${String(Math.floor(i / 4)).padStart(2, "0")}:${String((i % 4) * 15).padStart(2, "0")}`;
    const vals = S.map((s, k) => (on[k] ? `${s.name.replace(zh ? "对照：" : "For comparison: ", "")} ${(s.q[i] * 96).toFixed(2)}×` : "")).filter(Boolean);
    say.textContent = `${time} · ${vals.join(zh ? "；" : "; ")}`;
  });
};

const fit: Init = (fig, data, lang) => {
  const zh = lang === "zh", T: P.Target[] = data.d, target = $<HTMLSelectElement>(fig, "[data-target]"), s = $<HTMLInputElement>(fig, "[data-s]");
  const from = $<HTMLSelectElement>(fig, "[data-from]"), to = $<HTMLSelectElement>(fig, "[data-to]");
  const night = (w: number[]) => P.unit(w).reduce((a, v, i) => a + (i % 24 >= 22 || i % 24 < 6 ? v : 0), 0);
  const paint = () => {
    const t = T[Number(target.value)], plan = { s: Number(s.value), from: Number(from.value), to: Number(to.value) };
    byWidth(fig, (w) => P.fitSVG(t, plan, w, lang));
    const week = P.planWeek(t.natural, plan), fewer = 1 - night(week) / night(t.natural);
    $(fig, "[data-s-out]").textContent = pc(plan.s);
    $(fig, "[data-night]").textContent = fewer >= 0 ? (zh ? `少 ${pc(fewer)}` : `${pc(fewer)} fewer`) : zh ? `多 ${pc(-fewer)}` : `${pc(-fewer)} more`;
    $(fig, "[data-weekend]").textContent = `${pc(P.weekendRatio(week))}${zh ? `（实际 ${pc(P.weekendRatio(t.week))}）` : ` (real ${pc(P.weekendRatio(t.week))})`}`;
    $(fig, "[data-gap]").textContent = pc(P.tvd(week, t.week), 1);
  };
  for (const el of [target, s, from, to]) el.addEventListener(el === s ? "input" : "change", paint);
  $(fig, "[data-best]").addEventListener("click", () => {
    const t = T[Number(target.value)];
    s.value = String(t.s);
    from.value = String(t.from);
    to.value = String(t.to);
    paint();
    const best = P.planWeek(t.natural, { s: t.s, from: t.from, to: t.to });
    $(fig, "[data-gap]").textContent = `${pc(P.tvd(best, t.week), 1)} · R² ${t.r2.toFixed(2)}`;
  });
  paint();
};

const holidays: Init = (fig, data, lang) => {
  const zh = lang === "zh", Y: (P.Year & { gap: number })[] = data.d, buttons = all(fig, "[data-y]"), say = $(fig, "[data-say]");
  let y = 0;
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      press(buttons, b);
      y = Number(b.dataset.y);
      byWidth(fig, (w) => P.holidaysSVG(Y[y], w, lang));
      say.textContent = zh ? `节日平均少 ${pc(-Y[y].gap)}。指到一天读数。` : `Holidays run ${pc(-Y[y].gap)} short. Point at a day to read it.`;
    }),
  );
  tooltip(fig, (el, e) => {
    const c = cellUnder(e, el);
    if (!c) return null;
    const s = Y[y], first = Number(el.getAttribute("data-first")), wide = el.getAttribute("data-wide") === "1";
    const i = (wide ? c.col * 7 + c.row : c.row * 7 + c.col) - first;
    if (i < 0 || i >= s.days.length) return null;
    const date = P.dayDate(s.year, i), name = s.holidays[date], mean = s.days.reduce((a, b) => a + b, 0) / s.days.length;
    const day = P.DAYS[lang][(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7];
    return `${date} ${day}${name ? ` · ${name}` : ""}\n${s.days[i].toLocaleString("en-US")} ${zh ? "次出生，日均" : "births; daily mean"} ${Math.round(mean).toLocaleString("en-US")}`;
  });
};

const rules: Init = (fig, data, lang) => {
  const R = data.d;
  let c: "us" | "br" = "us", m = 0;
  const paint = () => {
    const x = R[c], k = x.metrics[m];
    byWidth(fig, (w) => P.rulesSVG(x.years, k.lines, x.events, w, lang, k.range));
  };
  const seg = all(fig, "[data-c]");
  seg.forEach((b) =>
    b.addEventListener("click", () => {
      press(seg, b);
      c = b.dataset.c as "us" | "br";
      m = 0;
      all(fig, "[data-metrics]").forEach((g) => {
        g.hidden = g.dataset.metrics !== c;
        all(g, "[data-m]").forEach((q, i) => q.setAttribute("aria-pressed", String(i === 0)));
      });
      paint();
    }),
  );
  all(fig, "[data-m]").forEach((b) =>
    b.addEventListener("click", () => {
      press(all(b.parentElement!, "[data-m]"), b);
      m = Number(b.dataset.m);
      paint();
    }),
  );
};

const switches: Init = (fig, data, lang) => {
  const zh = lang === "zh", C: { key: string; natural: number[]; parts: { counts: number[] }[] }[] = data.d;
  const YEAR: Record<string, number> = { jp: 2024, us: 2023, br: 2023, mx: 2023 };
  const say = $(fig, "[data-say]"), seg = all(fig, "[data-c]");
  let c = 0;
  const paint = () => {
    const x = C[c], boxes = all<HTMLInputElement>($(fig, `[data-parts="${c}"]`), "input");
    const total = x.parts.reduce((a, p) => a + p.counts.reduce((s, v) => s + v, 0), 0);
    const counts = x.natural.map((_, i) => x.parts.reduce((a, p, k) => a + (boxes[k].checked ? p.counts[i] : 0), 0));
    const kept = counts.reduce((a, b) => a + b, 0), days = weekdayDays(YEAR[x.key]);
    const week = counts.map((v, i) => v / days[Math.floor(i / 24)]);
    byWidth(fig, (w) => P.switchesSVG(kept ? week : x.natural, x.natural, w, lang));
    say.textContent = !kept
      ? zh ? "全拿掉了。" : "Nothing is left."
      : zh ? `剩下 ${kept.toLocaleString("zh-CN")} 次出生（占 ${pc(kept / total)}）。换了钟点的比例是 ${pc(P.tvd(week, x.natural), 1)}。` : `${kept.toLocaleString("en-US")} births remain (${pc(kept / total)}). The share moved is ${pc(P.tvd(week, x.natural), 1)}.`;
  };
  seg.forEach((b) =>
    b.addEventListener("click", () => {
      press(seg, b);
      c = Number(b.dataset.c);
      all(fig, "[data-parts]").forEach((g) => (g.hidden = g.dataset.parts !== String(c)));
      paint();
    }),
  );
  all(fig, "input[data-k]").forEach((i) => i.addEventListener("change", paint));
  paint();
};

const sampler: Init = (fig, data, lang) => {
  const zh = lang === "zh", C: { week: number[]; natural: number[]; tv: number; weekend: number }[] = data.d, say = $(fig, "[data-say]"), seg = all(fig, "[data-c]");
  let c = 0, counts = Array(168).fill(0), n = 0, history: { n: number; tv: number }[] = [], cum: number[] = [];
  const reset = () => {
    counts = Array(168).fill(0);
    n = 0;
    history = [];
    let a = 0;
    cum = C[c].week.map((v) => (a += v));
  };
  const paint = () => {
    byWidth(fig, (w) => P.samplerSVG(counts, C[c].natural, history, C[c].tv, w, lang));
    say.textContent = !n
      ? zh ? "还没有抽。" : "Nothing drawn yet."
      : zh
        ? `已抽 ${n.toLocaleString("zh-CN")} 个。换了钟点：估计 ${pc(P.tvd(counts, C[c].natural))}（全部出生 ${pc(C[c].tv)}）。周末日均是工作日的：估计 ${pc(P.weekendRatio(counts))}（全部 ${pc(C[c].weekend)}）。`
        : `${n.toLocaleString("en-US")} drawn. Share moved: ${pc(P.tvd(counts, C[c].natural))} estimated against ${pc(C[c].tv)} for all births. Weekend against weekday: ${pc(P.weekendRatio(counts))} against ${pc(C[c].weekend)}.`;
  };
  const draw = (k: number) => {
    const top = cum[cum.length - 1];
    for (let i = 0; i < k; i++) {
      const r = Math.random() * top;
      let lo = 0, hi = 167;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cum[mid] > r) hi = mid;
        else lo = mid + 1;
      }
      counts[lo]++;
      n++;
      // a point for the curve at eight steps to a tenfold
      if (n >= 10 && Math.floor(Math.log10(n) * 8) !== Math.floor(Math.log10(n - 1) * 8)) history.push({ n, tv: P.tvd(counts, C[c].natural) });
    }
    if (history.at(-1)?.n !== n && n >= 10) history.push({ n, tv: P.tvd(counts, C[c].natural) });
    paint();
  };
  seg.forEach((b) =>
    b.addEventListener("click", () => {
      press(seg, b);
      c = Number(b.dataset.c);
      reset();
      paint();
    }),
  );
  all(fig, "[data-draw]").forEach((b) => b.addEventListener("click", () => draw(Number(b.dataset.draw))));
  $(fig, "[data-reset]").addEventListener("click", () => {
    reset();
    paint();
  });
  reset();
};

const christmas: Init = (fig, data, lang) => {
  const zh = lang === "zh", G: P.Xmas[] = data.d, buttons = all(fig, "[data-base]"), say = $(fig, "[data-say]");
  let base = "oct-nov";
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      press(buttons, b);
      base = b.dataset.base!;
      byWidth(fig, (w) => P.christmasSVG(G, base, w, lang));
      say.textContent = (zh ? "补回比例：" : "Made up: ") + G.map((g) => `${g.name} ${pc(g.alt[base].moved)}`).join(zh ? "，" : ", ") + (zh ? "。" : ".");
    }),
  );
  tooltip(fig, (el) => {
    const k = el.getAttribute("data-k"), i = el.getAttribute("data-d");
    if (k === null || i === null) return null;
    const g = G[Number(k)], day = 11 + Number(i), usual = g.usual[base][(new Date(Date.UTC(2023, 11, day)).getUTCDay() + 6) % 7];
    return zh
      ? `${g.name}\n12 月 ${day} 日 ${g.days[Number(i)].toLocaleString("zh-CN")} 例，平时约 ${Math.round(usual).toLocaleString("zh-CN")} 例`
      : `${g.name}\n${day} December: ${g.days[Number(i)].toLocaleString("en-US")} births, usually about ${Math.round(usual).toLocaleString("en-US")}`;
  });
};

const japangap: Init = (fig, data, lang) => {
  const buttons = all(fig, "[data-even]");
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      press(buttons, b);
      byWidth(fig, (w) => P.gapSVG(data.d, b.dataset.even === "1", w, lang));
    }),
  );
};

const cshour: Init = (fig, data, lang) => {
  const zh = lang === "zh", G: P.CsGroup[] = data.d, buttons = all(fig, "[data-g]"), say = $(fig, "[data-say]"), art = $(fig, ".art");
  let g = 0, pick = -1;
  const paint = () => byWidth(fig, (w) => P.csSVG(G[g], pick, w, lang));
  const tell = () => {
    if (pick < 0) {
      const s = P.csSummary(G[g]);
      say.textContent = zh ? `工作日 8—18 时出生的，${pc(s.day)} 是剖宫产；夜里和周末出生的，${pc(s.off)}。` : `Born weekdays 8 to 18: ${pc(s.day)} by caesarean; nights and weekends: ${pc(s.off)}.`;
      return;
    }
    const d = Math.floor(pick / 24), h = pick % 24, when = zh ? `${P.DAYS.zh[d]} ${h} 时` : `${P.DAYS.en[d]} ${h}:00`;
    const list = G.map((x) => `${x.name} ${pc(x.cs[pick] / x.n[pick])}`).join(zh ? "，" : ", ");
    say.textContent = zh ? `如果生在${when}，是剖宫产的可能：${list}。` : `Born ${when}, the chance it was a caesarean: ${list}.`;
  };
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      press(buttons, b);
      g = Number(b.dataset.g);
      paint();
      tell();
    }),
  );
  art.addEventListener("click", (e) => {
    const c = cellUnder(e as PointerEvent, e.target as Element);
    if (!c) return;
    const i = c.row * 24 + c.col;
    pick = i === pick ? -1 : i;
    paint();
    tell();
  });
};

/** buttons that hide a chart until the reader has said what they expect; returns the words to answer with */
function askFirst(fig: El, reveal: () => void, say: (choice: string) => string) {
  const buttons = all(fig, "[data-guess]"), out = $(fig, "[data-say]"), after = fig.querySelector<El>("[data-after]");
  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      press(buttons, b);
      out.textContent = say(b.dataset.guess!);
      if (after) after.hidden = false;
      reveal();
    }),
  );
}

const blocks: Init = (fig, data, lang) => {
  const zh = lang === "zh", lands: P.Land[] = data.d, say = $(fig, "[data-say]");
  const st = { open: false, from: 8, to: 18, flat: false };
  const paint = () => byWidth(fig, (w) => P.blocksSVG(lands, st, w, lang));
  const shares = () => lands.map((l) => `${l.name} ${pc(P.blockRatios(l.week, l.natural, st.from, st.to, st.flat).night)}`).join(zh ? "，" : ", ");
  askFirst(
    fig,
    () => {
      st.open = true;
      paint();
    },
    (choice) => (choice === "most" ? (zh ? "猜对了。" : "Right. ") : zh ? "没有那么少。" : "Not that few. ") + data.reveal,
  );
  const hours = all(fig, "[data-hours]"), base = all(fig, "[data-flat]");
  const redraw = () => {
    paint();
    say.textContent = (zh ? "少掉的部分落在白天以外的比例：" : "Share of the shortfall outside the day: ") + shares() + (zh ? "。" : ".");
  };
  hours.forEach((b) =>
    b.addEventListener("click", () => {
      press(hours, b);
      [st.from, st.to] = b.dataset.hours!.split("-").map(Number);
      redraw();
    }),
  );
  base.forEach((b) =>
    b.addEventListener("click", () => {
      press(base, b);
      st.flat = b.dataset.flat === "1";
      redraw();
    }),
  );
};

const sixdays: Init = (fig, data, lang) => {
  const sets: Record<string, P.SixSet> = data.d, tabs = all(fig, "[data-set]");
  let set = "medical.day", open = false;
  const paint = () => byWidth(fig, (w) => P.sixSVG(sets[set], open, w, lang));
  askFirst(
    fig,
    () => {
      open = true;
      paint();
    },
    (choice) => data.answers[choice],
  );
  tabs.forEach((b) =>
    b.addEventListener("click", () => {
      press(tabs, b);
      set = b.dataset.set!;
      paint();
      $(fig, "[data-say]").textContent = data.notes[set];
    }),
  );
};

const cutoff: Init = (fig, data, lang) => {
  const zh = lang === "zh", sets: Record<string, P.Day[]> = data.d, tabs = all(fig, "[data-set]"), say = $(fig, "[data-say]");
  const slider = $<HTMLInputElement>(fig, "[data-guess-range]"), out = $(fig, "[data-guess-out]"), show = $(fig, "[data-show]");
  let set = "medical.day";
  const st = { open: false, guess: Number(slider.value) / 100 };
  const paint = () => byWidth(fig, (w) => P.cutoffSVG(sets[set], st, w, lang));
  slider.addEventListener("input", () => {
    st.guess = Number(slider.value) / 100;
    out.textContent = `−${slider.value}%`;
    paint();
  });
  show.addEventListener("click", () => {
    st.open = true;
    paint();
    show.hidden = true;
    $(fig, "[data-after]").hidden = false;
    const real = 1 - sets["medical.day"].find((d) => d[0] === "4-1")![1], off = st.guess - real;
    say.textContent =
      (Math.abs(off) <= 0.05 ? (zh ? "很接近。" : "Close. ") : off < 0 ? (zh ? "实际少得更多。" : "The real drop is larger. ") : zh ? "实际没有少那么多。" : "The real drop is smaller. ") + data.reveal;
  });
  tabs.forEach((b) =>
    b.addEventListener("click", () => {
      press(tabs, b);
      set = b.dataset.set!;
      paint();
      say.textContent = data.notes[set];
    }),
  );
};

const KINDS: Record<string, Init> = { guess, weeks, paradox, rulers, bound, modes, groups, facilities, shifts, fit, holidays, rules, switches, sampler, christmas, japangap, cshour, blocks, sixdays, cutoff };

const start = (fig: El, data: { lang: Lang }) => KINDS[fig.dataset.bf!](fig, data, data.lang);

export function initBirthFigures(root: El) {
  // figures with their numbers in a file of their own wake as the reader comes near; until then they stand as built
  const near = new IntersectionObserver(
    (seen) => {
      for (const { isIntersecting, target } of seen) {
        if (!isIntersecting) continue;
        const fig = target as El;
        near.unobserve(fig);
        fetch(fig.dataset.src!)
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
          .then((data) => start(fig, data))
          // a lost connection: try again the next time round
          .catch(() => setTimeout(() => near.observe(fig), 5000));
      }
    },
    { rootMargin: "1500px 0px" },
  );
  for (const fig of all(root, "[data-bf]")) {
    if (!KINDS[fig.dataset.bf!]) continue;
    const json = fig.querySelector("[data-json]")?.textContent;
    if (json) start(fig, JSON.parse(json));
    else if (fig.dataset.src) near.observe(fig);
  }
}
