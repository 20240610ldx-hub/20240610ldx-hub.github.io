/**
 * The figures of the hour-of-birth study as pure functions: data and a width in, SVG markup out. The page is built
 * with them (components/birth/Figure.astro) and the browser redraws with the same ones (scripts/birth/figures.ts),
 * so a figure reads the same with or without scripts. Colours come from the page's custom properties.
 */
export type Lang = "zh" | "en";
export const WIDE = 956;
export const TALL = 358;

export const STEPS = [-0.8, -0.5, -0.25, -0.1, 0.1, 0.25, 0.5, 0.8];
/** observed ÷ expected → one of nine steps: 0 far fewer, 4 about the same, 8 far more */
export const step = (ratio: number) => {
  const x = Math.log2(Math.max(ratio, 1e-9));
  let i = 0;
  while (i < STEPS.length && x > STEPS[i]) i++;
  return i;
};

export const DAYS = { zh: ["周一", "周二", "周三", "周四", "周五", "周六", "周日"], en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] };
const SHORT = { zh: ["一", "二", "三", "四", "五", "六", "日"], en: ["M", "T", "W", "T", "F", "S", "S"] };
export const hourName = (h: number, lang: Lang) => (lang === "zh" ? `${h} 时` : `${String(h).padStart(2, "0")}:00`);
export const pct = (x: number, d = 0) => `${(x * 100).toFixed(d)}%`;
export const fmt = (n: number, lang: Lang) => Math.round(n).toLocaleString(lang === "zh" ? "zh-CN" : "en-US");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const n1 = (x: number) => Math.round(x * 10) / 10;
type Anchor = "start" | "middle" | "end";
const tx = (x: number, y: number, s: string, cls = "", a: Anchor = "start", extra = "") => `<text x="${n1(x)}" y="${n1(y)}" class="${cls}" text-anchor="${a}" ${extra}>${esc(s)}</text>`;
const rc = (x: number, y: number, w: number, h: number, cls: string, extra = "") => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(Math.max(0, w))}" height="${n1(Math.max(0, h))}" class="${cls}" ${extra}/>`;
const ln = (x1: number, y1: number, x2: number, y2: number, cls: string) => `<path d="M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}" class="${cls}"/>`;
const svg = (W: number, H: number, body: string, label: string, extra = "") => `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" ${extra}>${body}</svg>`;
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
export const unit = (a: number[]) => {
  const t = sum(a) || 1;
  return a.map((x) => x / t);
};
export const tvd = (p: number[], q: number[]) => {
  const a = unit(p), b = unit(q);
  return 0.5 * a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0);
};
export const fold = (week: number[]) => Array.from({ length: 24 }, (_, h) => sum(Array.from({ length: 7 }, (_, d) => week[d * 24 + h])));
export const weekendRatio = (week: number[]) => {
  const day = (d: number) => sum(week.slice(d * 24, d * 24 + 24));
  return (day(5) + day(6)) / 2 / (sum([0, 1, 2, 3, 4].map(day)) / 5);
};

/** many cells of one size as one path to a colour: a page of them stays light */
function cellSet() {
  const by = new Map<string, string>();
  return {
    add(cls: string, x: number, y: number, w: number, h: number) {
      by.set(cls, (by.get(cls) ?? "") + `M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}z`);
    },
    draw: () => [...by].map(([cls, d]) => `<path class="${cls}" d="${d}"/>`).join(""),
  };
}
/** an unseen sheet over a grid, from which the pointer's cell is worked out */
const sheet = (x: number, y: number, cols: number, rows: number, cw: number, ch: number, data: string) => rc(x, y, cols * cw, rows * ch, "sheet", `data-cols="${cols}" data-rows="${rows}" ${data}`);
/** a week as a 24 × 7 field of cells */
function weekGrid(x0: number, y0: number, cw: number, ch: number, ratio: (i: number) => number, data = "") {
  const set = cellSet();
  for (let d = 0; d < 7; d++)
    for (let h = 0; h < 24; h++) set.add(`s s${step(ratio(d * 24 + h))}`, x0 + h * cw, y0 + d * ch, cw - 1.2, ch - 1.2);
  return set.draw() + (data ? sheet(x0, y0, 24, 7, cw, ch, data) : "");
}

// ───────────────────────────────────────────── 1 · draw the curve you expect
export interface GuessData { natural: number[]; actual: number[] }
export interface GuessState { guess: number[]; shown: boolean }
export const GUESS_MAX = 0.1;
export function guessSVG(d: GuessData, st: GuessState, W: number, lang: Lang) {
  const wide = W > 600, zh = lang === "zh", H = wide ? 350 : 324, L = 38, R = 6, T = wide ? 42 : 56, B = 30, pw = W - L - R, ph = H - T - B, bw = pw / 24;
  const y = (v: number) => T + ph - (Math.min(v, GUESS_MAX) / GUESS_MAX) * ph;
  let out = "";
  if (st.shown) {
    // what each mark is
    const keys: [string, string][] = [["over", zh ? "实际：多于自然钟点" : "Fact: more than nature"], ["under", zh ? "实际：少于自然钟点" : "Fact: fewer"], ["natline", zh ? "自然钟点" : "Nature’s hours"], ["guessline", zh ? "你画的" : "Yours"]];
    keys.forEach(([cls, name], i) => {
      const x = wide ? L + [0, 170, 340, 450][i] : L + (i % 2) * 176, yy = wide ? 14 : 14 + Math.floor(i / 2) * 17;
      out += cls.endsWith("line") ? ln(x, yy - 4, x + 18, yy - 4, cls) : rc(x + 3, yy - 10, 12, 11, cls);
      out += tx(x + 24, yy, name, "small");
    });
  }
  for (const v of [0, 0.025, 0.05, 0.075, 0.1]) out += ln(L, y(v), W - R, y(v), v ? "grid" : "axis") + tx(L - 6, y(v) + 4, `${v * 100}%`, "small", "end");
  out += ln(L, y(1 / 24), W - R, y(1 / 24), "even") + tx(W - R, y(1 / 24) - 5, zh ? "完全均匀 4.2%" : "perfectly even 4.2%", "small on", "end");
  for (let h = 0; h < 24; h++) {
    const x = L + h * bw;
    if (st.shown) {
      out += rc(x + 1.5, y(d.actual[h]), bw - 3, T + ph - y(d.actual[h]), d.actual[h] >= d.natural[h] ? "over" : "under");
    } else {
      out += rc(x + 1.5, y(st.guess[h]), bw - 3, T + ph - y(st.guess[h]), "mine");
      out += rc(x + 1.5, y(st.guess[h]) - 2, bw - 3, 4, "knob");
    }
    if (h % (W > 600 ? 3 : 6) === 0) out += tx(x + bw / 2, H - 10, zh ? `${h} 时` : `${h}h`, "small", "middle");
  }
  if (st.shown) {
    const path = (v: number[], cls: string) => `<path class="${cls}" d="${v.map((s, h) => `${h ? "L" : "M"}${n1(L + h * bw)} ${n1(y(s))}h${n1(bw)}`).join("")}"/>`;
    out += path(d.natural, "natline") + path(st.guess, "guessline");
  }
  out += rc(L, T, pw, ph, "hit", `data-l="${L}" data-t="${T}" data-w="${pw}" data-h="${ph}"`);
  return svg(W, H, out, zh ? "一天 24 个钟点的出生占比：读者画的曲线，以及日本 2024 年的实际分布和自然钟点" : "Share of births by hour: the reader’s curve, Japan’s actual 2024 distribution and nature’s hours");
}

// ───────────────────────────────────────────── 2 · eight weeks side by side
export interface Panel { title: string; note: string; week: number[]; natural: number[] }
export function weeksSVG(panels: Panel[], W: number, lang: Lang) {
  const cols = W > 600 ? 2 : 1, gap = 36, pw = (W - (cols - 1) * gap) / cols, left = 22, cw = (pw - left) / 24, ch = cols > 1 ? 13.5 : 11.5;
  const ph = 26 + 7 * ch + 30, H = Math.ceil(panels.length / cols) * ph;
  let out = "";
  panels.forEach((p, k) => {
    const x = (k % cols) * (pw + gap), y = Math.floor(k / cols) * ph;
    out += tx(x, y + 15, p.title, "b") + tx(x + pw, y + 15, p.note, "small", "end");
    SHORT[lang].forEach((s, d) => (out += tx(x + left - 6, y + 26 + d * ch + ch - 3.5, s, d > 4 ? "tiny red" : "tiny", "end")));
    out += weekGrid(x + left, y + 26, cw, ch, (i) => p.week[i] / p.natural[i], `data-p="${k}"`);
    for (const h of [0, 9, 13, 18, 23]) out += tx(x + left + (h + 0.5) * cw, y + 26 + 7 * ch + 12, String(h), "tiny", "middle");
  });
  return svg(W, H, out, lang === "zh" ? "八张一周 168 格图：每格是该钟点的出生数除以自然钟点，红色偏多，蓝色偏少" : "Eight 168-cell weeks: births in each hour against nature’s, red for more, blue for fewer");
}

// ───────────────────────────────────────────── 3 · caesareans against the share moved
export interface Point { c: string; name: string; cs: number; tv: number; ci?: number[]; country?: boolean }
export function paradoxSVG(points: Point[], st: { inst: boolean; open: boolean }, W: number, lang: Lang) {
  const zh = lang === "zh", H = W > 600 ? 440 : 360, L = 40, R = 14, T = 18, B = 40, pw = W - L - R, ph = H - T - B;
  const x = (v: number) => L + v * pw, y = (v: number) => T + ph - (v / 0.35) * ph;
  let out = "";
  for (const v of [0, 0.1, 0.2, 0.3]) out += ln(L, y(v), W - R, y(v), v ? "grid" : "axis") + tx(L - 6, y(v) + 4, pct(v), "small", "end");
  for (const v of [0, 0.25, 0.5, 0.75, 1]) out += tx(x(v), H - 22, pct(v), "small", v === 0 ? "start" : v === 1 ? "end" : "middle");
  out += tx(W - R, H - 5, zh ? "剖宫产占全部出生 →" : "Caesarean share of births →", "small", "end") + tx(L - 34, 10, zh ? "↑ 换了钟点的出生" : "↑ Share of births moved", "small");
  if (!st.open) return svg(W, H, out + tx(L + pw / 2, T + ph / 2, "?", "huge", "middle"), zh ? "先猜，再看点落在哪里" : "Guess first, then see where the points fall");
  if (st.inst) {
    for (const c of ["jp", "us", "br", "mx"]) {
      const mine = points.filter((p) => p.c === c && !p.country).sort((a, b) => a.cs - b.cs);
      if (mine.length > 1) out += `<path class="join c-${c}" d="${mine.map((p, i) => `${i ? "L" : "M"}${n1(x(p.cs))} ${n1(y(p.tv))}`).join("")}"/>`;
      for (const p of mine) out += `<circle class="dot small-dot c-${c}" cx="${n1(x(p.cs))}" cy="${n1(y(p.tv))}" r="5"><title>${esc(p.name)} · ${pct(p.cs)} · ${pct(p.tv, 1)}</title></circle>`;
    }
    if (W > 600) {
      const tag = (k: string, dx: number, dy: number, a: Anchor = "start") => {
        const p = points.find((q) => !q.country && q.name === k);
        if (p) out += tx(x(p.cs) + dx, y(p.tv) + dy, p.name, "small on", a);
      };
      tag(zh ? "日本·诊所" : "Japan · clinics", -8, 4, "end");
      tag(zh ? "日本·医院" : "Japan · hospitals", -8, -6, "end");
      tag(zh ? "巴西·公立" : "Brazil · public", -8, -8, "end");
      tag(zh ? "巴西·营利" : "Brazil · for-profit", 8, -6);
      tag(zh ? "墨西哥·卫生部" : "Mexico · health ministry", 2, 22);
      tag(zh ? "墨西哥·私立" : "Mexico · private", 10, 14);
      tag(zh ? "墨西哥·公务员保险" : "Mexico · civil servants", -8, -6, "end");
    }
  }
  for (const p of points.filter((q) => q.country)) {
    if (p.ci) out += ln(x(p.cs), y(p.ci[0]), x(p.cs), y(p.ci[1]), `whisker c-${p.c}`);
    out += `<circle class="dot c-${p.c}" cx="${n1(x(p.cs))}" cy="${n1(y(p.tv))}" r="${st.inst ? 9 : 11}"><title>${esc(p.name)} · ${pct(p.cs)} · ${pct(p.tv, 1)}</title></circle>`;
    const up = p.c === "jp" || p.c === "br" ? -18 : 28, label = `${p.name} ${pct(p.tv)}`;
    // with the institution dots drawn, the space under the US dot is taken: label it on the left
    out += p.c === "us" && st.inst ? tx(x(p.cs) - 15, y(p.tv) + 4, label, "b on", "end") : tx(x(p.cs), y(p.tv) + up, label, "b on", "middle");
  }
  return svg(W, H, out, zh ? "剖宫产占比与换了钟点的出生比例：四个国家，以及国内各类机构" : "Caesarean share against the share of births moved: four countries and their institutions");
}

// ───────────────────────────────────────────── 5 · what caesareans alone could do
export interface BoundData { natural: number; groups: Record<string, { cs: number; observed: number }> }
export interface BoundState { g: string; cs: number; vaginal: number }
/** the weekend-to-weekday ratio if a share `x` of caesareans and `y` of vaginal births fall on weekdays by design */
export function boundRatio(cs: number, w: number, x: number, y: number) {
  const a = (1 - cs) / (5 + 2 * w);
  const weekday = a * (1 - y) + ((1 - cs) * y + cs * x) / 5;
  const weekend = a * (1 - y) * w + (cs * (1 - x)) / 2;
  return weekend / weekday;
}
export function boundSVG(d: BoundData, st: BoundState, W: number, lang: Lang) {
  const zh = lang === "zh", H = W > 600 ? 300 : 270, L = 40, R = 8, T = 24, B = 28, pw = W - L - R, ph = H - T - B, bw = pw / 7;
  const g = d.groups[st.g], model = boundRatio(g.cs, d.natural, st.cs, st.vaginal);
  const y = (v: number) => T + ph - (v / 1.15) * ph;
  let out = "";
  for (const v of [0, 0.25, 0.5, 0.75, 1]) out += ln(L, y(v), W - R, y(v), v ? "grid" : "axis") + tx(L - 6, y(v) + 4, pct(v), "small", "end");
  DAYS[lang].forEach((name, i) => {
    const v = i < 5 ? 1 : model, x = L + i * bw;
    out += rc(x + bw * 0.18, y(v), bw * 0.64, y(0) - y(v), i < 5 ? "plain" : "model");
    out += tx(x + bw / 2, H - 9, name, "small", "middle");
    if (i > 4) out += tx(x + bw / 2, y(v) - 7, pct(model), "b on", "middle");
  });
  out += ln(L + 5 * bw, y(g.observed), W - R, y(g.observed), "seen") + tx(L + 5 * bw - 6, y(g.observed) + 4, `${zh ? "实际" : "actual"} ${pct(g.observed)}`, "key on", "end");
  return svg(W, H, out, zh ? `模型里的周末日均出生是工作日的 ${pct(model)}，实际是 ${pct(g.observed)}` : `In the model a weekend day sees ${pct(model)} of a weekday’s births; in fact ${pct(g.observed)}`);
}

// ───────────────────────────────────────────── 6 · round clocks by way of birth
export interface Clock { title: string; hours: number[]; note: string }
export function modesSVG(clocks: Clock[], natural: number[], W: number, lang: Lang) {
  const zh = lang === "zh", cols = W > 600 ? Math.min(4, clocks.length) : 2, pw = W / cols, ph = W > 600 ? 292 : 244;
  const H = Math.ceil(clocks.length / cols) * ph, MAX = 3.6;
  let out = "";
  clocks.forEach((c, k) => {
    const cx = (k % cols) * pw + pw / 2, top = Math.floor(k / cols) * ph, R = Math.min(pw / 2 - 20, (ph - 78) / 2), cy = top + 58 + R;
    const at = (h: number, v: number): [number, number] => {
      const a = (h / 24) * 2 * Math.PI - Math.PI / 2, r = (Math.min(v * 24, MAX) / MAX) * R;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    };
    out += tx(cx, top + 16, c.title, "b", "middle") + tx(cx, top + 33, c.note, "small", "middle");
    for (const m of [1, 2, 3]) out += `<circle class="ring" cx="${n1(cx)}" cy="${n1(cy)}" r="${n1((m / MAX) * R)}"/>`;
    const shape = (v: number[], cls: string) => `<path class="${cls}" d="${v.map((s, h) => {
      const [a, b] = at(h + 0.5, s);
      return `${h ? "L" : "M"}${n1(a)} ${n1(b)}`;
    }).join("")}Z"/>`;
    out += shape(c.hours, "rose") + shape(natural, "natline");
    for (const h of [0, 6, 12, 18]) {
      const a = (h / 24) * 2 * Math.PI - Math.PI / 2;
      out += tx(cx + (R + 11) * Math.cos(a), cy + (R + 11) * Math.sin(a) + 4, String(h), "tiny", "middle");
    }
  });
  return svg(W, H, out, zh ? "按分娩方式画的 24 小时钟面，虚线圈是自然钟点" : "24-hour clock faces by way of birth; the dashed outline is nature’s hours");
}

// ───────────────────────────────────────────── 7 · institutions inside each country
export interface Lane { c: string; name: string; total: number; rows: { name: string; all: number; low?: number }[] }
export function groupsSVG(lanes: Lane[], low: boolean, W: number, lang: Lang) {
  const zh = lang === "zh", narrow = W < 600, L = narrow ? 138 : 210, R = 52, pw = W - L - R, rh = 24, head = 30;
  const H = 26 + sum(lanes.map((l) => head + l.rows.length * rh + 10));
  const x = (v: number) => L + (v / 0.34) * pw;
  let out = "", y = 22;
  for (const v of [0, 0.1, 0.2, 0.3]) out += ln(x(v), 20, x(v), H - 4, v ? "grid" : "axis") + tx(x(v), 12, pct(v), "small", "middle");
  for (const l of lanes) {
    out += tx(0, y + 18, l.name, "b") + tx(L - 10, y + 18, `${zh ? "全国" : "all"} ${pct(l.total)}`, "small", "end");
    out += ln(x(l.total), y + 6, x(l.total), y + head + l.rows.length * rh, `total c-${l.c}`);
    l.rows.forEach((r, i) => {
      const yy = y + head + i * rh + 6, v = low && r.low !== undefined ? r.low : r.all, dim = low && r.low === undefined;
      out += tx(L - 10, yy + 4, r.name, dim ? "small faint" : "small", "end") + ln(L, yy, W - R, yy, "lane");
      if (low && r.low !== undefined) out += `<circle class="ghost c-${l.c}" cx="${n1(x(r.all))}" cy="${n1(yy)}" r="5"/>` + ln(x(r.all), yy, x(r.low), yy, `trail c-${l.c}`);
      out += `<circle class="dot c-${l.c}${dim ? " faint" : ""}" cx="${n1(x(v))}" cy="${n1(yy)}" r="6"/>` + tx(W - R + 8, yy + 4, dim ? (zh ? "无数据" : "no data") : pct(v, 1), dim ? "small faint" : "small");
    });
    y += head + l.rows.length * rh + 10;
  }
  return svg(W, H, out, zh ? "各国内部各类机构换了钟点的出生比例" : "Share of births moved, by type of institution inside each country");
}

// ───────────────────────────────────────────── 8 · every facility a point
export interface Fac { order: string[]; names: string[]; rows: number[][]; rho: number }
export function facilitiesSVG(d: Fac, on: number, W: number, lang: Lang) {
  const zh = lang === "zh", H = W > 600 ? 470 : 380, L = 40, R = 10, T = 22, B = 40, pw = W - L - R, ph = H - T - B;
  const x = (v: number) => L + v * pw, y = (v: number) => T + ph - ((Math.max(0.2, Math.min(0.8, v)) - 0.2) / 0.6) * ph;
  let out = "";
  for (const v of [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]) out += ln(L, y(v), W - R, y(v), v > 0.2 ? "grid" : "axis") + tx(L - 6, y(v) + 4, pct(v), "small", "end");
  for (const v of [0, 0.25, 0.5, 0.75, 1]) out += tx(x(v), H - 22, pct(v), "small", v === 0 ? "start" : v === 1 ? "end" : "middle");
  out += ln(L, y(0.2976), W - R, y(0.2976), "even") + tx(W - R, y(0.2976) + 14, zh ? "完全均匀时是 29.8%" : "29.8% if perfectly even", "small on", "end");
  d.rows.forEach((r, i) => {
    const [s, n, cs, work] = [r[0], r[1] * 100, r[2] / 1000, r[3] / 1000], lit = on < 0 || on === s;
    out += `<circle class="fac f${s}${lit ? "" : " off"}" cx="${n1(x(cs))}" cy="${n1(y(work))}" r="${n1(Math.max(2, Math.min(6.5, Math.sqrt(n) / (W > 600 ? 17 : 24))))}" data-i="${i}"/>`;
  });
  out += tx(W - R, H - 5, zh ? "这家机构的剖宫产占比 →" : "Caesarean share at the facility →", "small", "end") + tx(L - 34, 11, zh ? "↑ 工作日 8—18 时出生的占比" : "↑ Share born weekdays, 8 to 18", "small");
  return svg(W, H, out, zh ? "每个点是一家机构：横轴剖宫产占比，纵轴工作时段出生占比" : "One point per facility: caesarean share against the share born in weekday daytime");
}

// ───────────────────────────────────────────── 9 · the quarter hours of a day
export interface Series { name: string; q: number[]; ref?: boolean }
export function shiftsSVG(series: Series[], on: boolean[], W: number, lang: Lang, marks: number[]) {
  const zh = lang === "zh", H = W > 600 ? 400 : 320, L = 34, R = 8, T = W > 600 ? 24 : 36, B = 30, pw = W - L - R, ph = H - T - B;
  const x = (i: number) => L + (i / 96) * pw, y = (v: number) => T + ph - (Math.min(v, 5) / 5) * ph;
  let out = "";
  for (const v of [0, 1, 2, 3, 4, 5]) out += ln(L, y(v), W - R, y(v), v === 1 ? "even" : v ? "grid" : "axis") + tx(L - 6, y(v) + 4, `${v}×`, "small", "end");
  // under the line at the quiet early hours, where every curve runs well below it
  out += tx(L + 4, y(1) + 13, zh ? "均匀分布" : "even", "small on");
  for (let h = 0; h <= 24; h += W > 600 ? 2 : 4) out += tx(x(h * 4), H - 10, `${h}`, "small", "middle");
  let before = -99, raised = false;
  for (const m of [...marks].sort((a, b) => a - b)) {
    const px = x(m * 4);
    raised = px - before < 34 && !raised;
    before = px;
    out += ln(px, raised ? T - 13 : T, px, T + ph, "mark") + tx(px, T - (raised ? 18 : 5), `${m}:00`, "key", "middle");
  }
  series.forEach((s, k) => {
    if (!on[k]) return;
    out += `<path class="trace t${k}${s.ref ? " ref" : ""}" d="${s.q.map((v, i) => `${i ? "L" : "M"}${n1(x(i + 0.5))} ${n1(y(v * 96))}`).join("")}"/>`;
  });
  out += rc(L, T, pw, ph, "hit", `data-l="${L}" data-w="${pw}"`) + `<path class="cursor" d="M-10 0V0"/>`;
  return svg(W, H, out, zh ? "一天 96 个一刻钟里出生的分布，以均匀分布为 1 倍" : "Births in each of the 96 quarter hours of a day, with an even spread as 1");
}

// ───────────────────────────────────────────── 10 · set the schedule yourself
export interface Target { name: string; week: number[]; natural: number[]; s: number; from: number; to: number; r2: number }
export interface Plan { s: number; from: number; to: number }
export function planWeek(natural: number[], p: Plan) {
  const nat = unit(natural);
  return nat.map((v, i) => {
    const d = Math.floor(i / 24), h = i % 24, on = d < 5 && h >= p.from && h < p.to;
    return (1 - p.s) * v + (on ? p.s / (5 * (p.to - p.from)) : 0);
  });
}
export function fitSVG(t: Target, p: Plan, W: number, lang: Lang) {
  const zh = lang === "zh", two = W > 600, pw = two ? (W - 40) / 2 : W, ph = two ? 260 : 210, H = two ? ph : ph * 2 + 10, MAX = 3.2;
  const act = unit(t.week), model = planWeek(t.natural, p), nat = unit(t.natural);
  let out = "";
  [[0, 5, zh ? "工作日平均" : "Average weekday"], [5, 7, zh ? "周末平均" : "Average weekend day"]].forEach(([a, b, title], k) => {
    const x0 = two ? k * (pw + 40) : 0, y0 = two ? 0 : k * (ph + 10), L = x0 + 30, T = y0 + 26, w = pw - 38, h = ph - 52;
    const hours = (v: number[]) => Array.from({ length: 24 }, (_, hh) => {
      let s = 0;
      for (let d = a as number; d < (b as number); d++) s += v[d * 24 + hh];
      return (s / ((b as number) - (a as number))) * 168;
    });
    const y = (v: number) => T + h - (Math.min(v, MAX) / MAX) * h, bw = w / 24;
    out += tx(x0, y0 + 14, title as string, "b");
    for (const v of [0, 1, 2, 3]) out += ln(L, y(v), L + w, y(v), v === 1 ? "even" : v ? "grid" : "axis") + tx(L - 5, y(v) + 4, `${v}×`, "tiny", "end");
    hours(model).forEach((v, hh) => (out += rc(L + hh * bw + 1, y(v), bw - 2, y(0) - y(v), "model")));
    const line = (v: number[], cls: string) => `<path class="${cls}" d="${v.map((s, hh) => `${hh ? "L" : "M"}${n1(L + hh * bw)} ${n1(y(s))}h${n1(bw)}`).join("")}"/>`;
    out += line(hours(nat), "natline") + line(hours(act), "seenline");
    for (let hh = 0; hh <= 24; hh += 6) out += tx(L + hh * bw, T + h + 15, String(hh), "tiny", "middle");
  });
  return svg(W, H, out, zh ? "你排出的工作日和周末钟点分布，与实际和自然钟点对照" : "Your weekday and weekend curves against the actual and nature’s");
}

// ───────────────────────────────────────────── 11 · a year of days
export interface Year { name: string; year: number; days: number[]; holidays: Record<string, string> }
const MONTHS = { zh: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"], en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] };
export const dayDate = (year: number, i: number) => new Date(Date.UTC(year, 0, 1 + i)).toISOString().slice(0, 10);
export function holidaysSVG(s: Year, W: number, lang: Lang) {
  const zh = lang === "zh", wide = W > 600, mean = sum(s.days) / s.days.length;
  const first = (new Date(Date.UTC(s.year, 0, 1)).getUTCDay() + 6) % 7, weeks = Math.ceil((s.days.length + first) / 7);
  const left = wide ? 24 : 30, top = 18, cw = wide ? (W - left) / weeks : (W - left - 6) / 7, ch = wide ? cw : 9.6;
  const H = wide ? top + 7 * ch + 6 : top + weeks * ch + 6;
  let out = "";
  SHORT[lang].forEach((n, d) => (out += wide ? tx(left - 6, top + d * ch + ch - 4, n, d > 4 ? "tiny red" : "tiny", "end") : tx(left + d * cw + cw / 2, 11, n, d > 4 ? "tiny red" : "tiny", "middle")));
  let month = -1, marks = "";
  const set = cellSet();
  s.days.forEach((v, i) => {
    const k = i + first, col = Math.floor(k / 7), row = k % 7, date = dayDate(s.year, i), m = Number(date.slice(5, 7)) - 1;
    const x = wide ? left + col * cw : left + row * cw, y = wide ? top + row * ch : top + col * ch;
    set.add(`s s${step(v / mean)}`, x, y, cw - 1.4, ch - 1.4);
    if (s.holidays[date]) marks += rc(x + 0.2, y + 0.2, cw - 1.8, ch - 1.8, "holiday");
    if (m !== month) {
      month = m;
      out += wide ? tx(x, 11, MONTHS[lang][m], "tiny") : tx(left - 6, y + ch, MONTHS[lang][m], "tiny", "end");
    }
  });
  const over = sheet(left, top, wide ? weeks : 7, wide ? 7 : weeks, cw, ch, `data-first="${first}" data-wide="${wide ? 1 : 0}"`);
  return svg(W, H, out + set.draw() + marks + over, zh ? `${s.name}：一年里每天的出生数，框出节日` : `${s.name}: births on every day of the year, holidays outlined`);
}

// ───────────────────────────────────────────── 12 · weeks of gestation
export interface Gest { name: string; share: number[] } // lt34, 34–36, 37 … 42
export function gestSVG(groups: Gest[], W: number, lang: Lang) {
  const zh = lang === "zh", cols = W > 600 ? 3 : 2, gap = 24, pw = (W - (cols - 1) * gap) / cols, ph = W > 600 ? 210 : 180;
  const H = Math.ceil(groups.length / cols) * ph, MAX = 0.42, names = ["<34", "34–36", "37", "38", "39", "40", "41", "42+"];
  let out = "";
  groups.forEach((g, k) => {
    const x0 = (k % cols) * (pw + gap), y0 = Math.floor(k / cols) * ph, T = y0 + 42, h = ph - 68, bw = pw / 8;
    const early = g.share[2] + g.share[3];
    out += tx(x0, y0 + 16, g.name, "b") + tx(x0, y0 + 34, zh ? `37—38 周：${pct(early)}` : `Weeks 37–38: ${pct(early)}`, "key");
    out += ln(x0, T + h, x0 + pw, T + h, "axis");
    g.share.forEach((v, i) => {
      const bh = (v / MAX) * h;
      out += rc(x0 + i * bw + 2, T + h - bh, bw - 4, bh, i === 2 || i === 3 ? "model" : "plain");
      out += tx(x0 + i * bw + bw / 2, T + h + (i === 1 && cols < 3 ? 24 : 13), names[i], "tiny", "middle");
      if (v >= 0.2) out += tx(x0 + i * bw + bw / 2, T + h - bh - 4, pct(v), "tiny on", "middle");
    });
  });
  return svg(W, H, out, zh ? "各组出生的孕周构成" : "Gestational age at birth, by group");
}

// ───────────────────────────────────────────── 13 · when the rules changed
/** one value per year of the axis; null where a year has no such measure */
export interface Trend { name: string; v: (number | null)[]; cls: string }
export function rulesSVG(years: number[], lines: Trend[], events: { at: number; name: string }[], W: number, lang: Lang, range: [number, number]) {
  const zh = lang === "zh", wide = W > 600, base = wide ? 360 : 290, L = 40, R = wide ? 150 : 16, T = 40, B = 26, pw = W - L - R, ph = base - T - B;
  const H = wide ? base : base + 6 + lines.length * 18;
  const [lo, hi] = range, x = (yr: number) => L + ((yr - years[0]) / (years[years.length - 1] - years[0])) * pw, y = (v: number) => T + ph - ((v - lo) / (hi - lo)) * ph;
  let out = "";
  for (let i = 0; i <= 4; i++) {
    const v = lo + ((hi - lo) * i) / 4;
    out += ln(L, y(v), L + pw, y(v), i ? "grid" : "axis") + tx(L - 6, y(v) + 4, pct(v), "small", "end");
  }
  // consecutive survey years sit close together on a phone: two digits there
  years.forEach((yr) => (out += tx(x(yr), base - 8, wide ? String(yr) : `’${String(yr).slice(2)}`, "small", "middle")));
  events.forEach((e, i) => (out += ln(x(e.at), T - 6, x(e.at), T + ph, "mark") + tx(x(e.at) + 4, 12 + (i % 2) * 15, e.name, "key")));
  lines.forEach((l, k) => {
    const got = l.v.flatMap((v, i) => (v === null ? [] : [{ yr: years[i], v }]));
    out += `<path class="trace ${l.cls}" d="${got.map((p, i) => `${i ? "L" : "M"}${n1(x(p.yr))} ${n1(y(p.v))}`).join("")}"/>`;
    got.forEach((p) => (out += `<circle class="dot ${l.cls}" cx="${n1(x(p.yr))}" cy="${n1(y(p.v))}" r="3.5"><title>${esc(l.name)} ${p.yr}: ${pct(p.v, 1)}</title></circle>`));
    const last = got[got.length - 1].v;
    if (wide) out += tx(L + pw + 10, y(last) + 4, `${l.name} ${pct(last)}`, `small ${l.cls}-t`);
    else out += tx(L, base + 16 + k * 18, zh ? `${l.name}：${got[0].yr} 年 ${pct(got[0].v)}，${years[years.length - 1]} 年 ${pct(last)}` : `${l.name}: ${pct(got[0].v)} in ${got[0].yr}, ${pct(last)} in ${years[years.length - 1]}`, `small ${l.cls}-t`);
  });
  return svg(W, H, out, zh ? "规则变化前后几项指标的走势" : "How the measures moved as the rules changed");
}

// ───────────────────────────────────────────── 14 · switch a kind of birth off
export function switchesSVG(week: number[], natural: number[], W: number, lang: Lang) {
  const zh = lang === "zh", left = 30, cw = (W - left) / 24, ch = W > 600 ? 26 : 17, H = 7 * ch + 22;
  const act = unit(week), nat = unit(natural);
  let out = "";
  DAYS[lang].forEach((s, d) => (out += tx(left - 6, d * ch + ch / 2 + 4, W > 600 ? s : SHORT[lang][d], d > 4 ? "tiny red" : "tiny", "end")));
  out += weekGrid(left, 0, cw, ch, (i) => act[i] / nat[i]);
  for (let h = 0; h < 24; h += 3) out += tx(left + (h + 0.5) * cw, H - 5, String(h), "tiny", "middle");
  return svg(W, H, out, zh ? "去掉所选的几类出生以后，剩下的一周" : "The week that remains once the chosen kinds of birth are taken out");
}

// ───────────────────────────────────────────── 15 · draw births one handful at a time
export function samplerSVG(counts: number[], natural: number[], history: { n: number; tv: number }[], truth: number, W: number, lang: Lang) {
  const zh = lang === "zh", two = W > 600, gw = two ? W * 0.56 : W, left = 22, cw = (gw - left) / 24, ch = two ? 24 : 15;
  const gh = 7 * ch + 22, cx = two ? gw + 46 : 30, cy = two ? 22 : gh + 34, pw = two ? W - cx - 15 : W - 45, ph = two ? gh - 50 : 150;
  const H = two ? gh + 8 : cy + ph + 30, n = sum(counts);
  const nat = unit(natural);
  let out = "";
  SHORT[lang].forEach((s, d) => (out += tx(left - 6, d * ch + ch / 2 + 4, s, d > 4 ? "tiny red" : "tiny", "end")));
  const set = cellSet();
  for (let d = 0; d < 7; d++)
    for (let h = 0; h < 24; h++) {
      const i = d * 24 + h;
      set.add(n && counts[i] ? `s s${step(counts[i] / n / nat[i])}` : "s empty", left + h * cw, d * ch, cw - 1.2, ch - 1.2);
    }
  out += set.draw();
  for (let h = 0; h < 24; h += 3) out += tx(left + (h + 0.5) * cw, gh - 5, String(h), "tiny", "middle");
  const lx = (v: number) => cx + (Math.log10(Math.max(v, 10)) - 1) / 4 * pw, y = (v: number) => cy + ph - Math.min(v, 1) * ph;
  for (const v of [0, 0.25, 0.5, 0.75, 1]) out += ln(cx, y(v), cx + pw, y(v), v ? "grid" : "axis") + tx(cx - 5, y(v) + 4, pct(v), "tiny", "end");
  for (const v of [10, 100, 1000, 10000, 100000]) out += tx(lx(v), cy + ph + 15, zh && v >= 10000 ? `${v / 10000}万` : !zh && v >= 1000 ? `${v / 1000}k` : String(v), "tiny", "middle");
  out += tx(cx, cy - 10, zh ? "算出来的“换了钟点”比例" : "Share moved, as estimated", "small");
  out += ln(cx, y(truth), cx + pw, y(truth), "seen") + tx(cx + pw, y(truth) - 5, `${zh ? "全部出生" : "all births"} ${pct(truth)}`, "key on", "end");
  if (history.length) {
    out += `<path class="trace t0" d="${history.map((p, i) => `${i ? "L" : "M"}${n1(lx(p.n))} ${n1(y(p.tv))}`).join("")}"/>`;
    const last = history[history.length - 1];
    out += `<circle class="dot c-jp" cx="${n1(lx(last.n))}" cy="${n1(y(last.tv))}" r="4.5"/>`;
  }
  return svg(W, H, out, zh ? "抽到的出生落在一周的哪些格子，以及估计值随抽样数量的变化" : "Where the sampled births fall, and how the estimate changes as more are drawn");
}

// ───────────────────────────────────────────── 16 · the days round Christmas
export interface Xmas { name: string; days: number[]; usual: Record<string, number[]>; alt: Record<string, { before: number; holiday: number; after: number; moved: number }> }
export function christmasSVG(groups: Xmas[], base: string, W: number, lang: Lang) {
  const zh = lang === "zh", cols = W > 600 ? 2 : 1, gap = 34, pw = (W - (cols - 1) * gap) / cols, ph = W > 600 ? 210 : 178;
  const H = Math.ceil(groups.length / cols) * ph + 2;
  let out = "";
  groups.forEach((g, k) => {
    const x0 = (k % cols) * (pw + gap), y0 = Math.floor(k / cols) * ph, L = x0 + 40, w = pw - 48, T = y0 + 44, h = ph - 68;
    const usual = g.usual[base], a = g.alt[base];
    const dev = g.days.map((n, i) => n - usual[(new Date(Date.UTC(2023, 11, 11 + i)).getUTCDay() + 6) % 7]);
    const top = Math.max(...dev.map(Math.abs)) * 1.08, mid = T + h / 2, y = (v: number) => mid - (v / top) * (h / 2), bw = w / g.days.length;
    out += tx(x0, y0 + 16, g.name, "b") + tx(x0, y0 + 34, zh ? `23—25 日少 ${fmt(-a.holiday, lang)} 例，前后补回 ${pct(a.moved)}` : `${fmt(-a.holiday, lang)} fewer on 23–25; ${pct(a.moved)} made up on nearby days`, "key");
    // one round tick each side, far enough from zero that the labels never touch
    const tick = [5000, 2000, 1000, 500, 200, 100, 50].find((s) => s <= top * 0.8) ?? 20;
    for (const v of [-tick, tick]) out += ln(L, y(v), L + w, y(v), "grid") + tx(L - 5, y(v) + 4, `${v > 0 ? "+" : "−"}${fmt(Math.abs(v), lang)}`, "tiny", "end");
    out += rc(L + 12 * bw, T - 4, 3 * bw, h + 8, "band");
    dev.forEach((v, i) => {
      const day = 11 + i, cls = day >= 23 && day <= 25 ? "over" : (day >= 18 && day <= 22) || (day >= 26 && day <= 28) ? "under" : "plain";
      out += rc(L + i * bw + 1, Math.min(mid, y(v)), bw - 2, Math.abs(y(v) - mid), cls, `data-k="${k}" data-d="${i}"`);
      if (day === 11 || day === 18 || day === 25 || day === 31) out += tx(L + (i + 0.5) * bw, y0 + ph - 10, zh ? `${day} 日` : String(day), "tiny", "middle");
    });
    out += ln(L, mid, L + w, mid, "axis") + tx(L - 5, mid + 4, "0", "tiny", "end");
  });
  return svg(W, H, out, zh ? "2023 年 12 月 11—31 日每天的出生数比平时多或少多少" : "Births on each day from 11 to 31 December 2023 against the usual for that weekday");
}

// ───────────────────────────────────────────── 17 · what caesareans cannot explain, by survey year
export interface GapRow { y: number; place: "hospital" | "clinic"; observed: number; bound: number; boundEven: number; epidural: number | null }
export function gapSVG(rows: GapRow[], even: boolean, W: number, lang: Lang) {
  const zh = lang === "zh", cols = W > 600 ? 2 : 1, gap = 40, pw = (W - (cols - 1) * gap) / cols, ph = W > 600 ? 300 : 250;
  const H = cols * 0 + (cols === 2 ? ph : ph * 2);
  const lo = 0.5, hi = 0.85;
  let out = "";
  (["hospital", "clinic"] as const).forEach((place, k) => {
    const x0 = cols === 2 ? k * (pw + gap) : 0, y0 = cols === 2 ? 0 : k * ph, L = x0 + 36, w = pw - 52, T = y0 + 34, h = ph - 82;
    const mine = rows.filter((r) => r.place === place).sort((a, b) => a.y - b.y);
    const x = (yr: number) => L + 14 + ((yr - 2014) / 9) * (w - 28), y = (v: number) => T + h - ((v - lo) / (hi - lo)) * h;
    const floor = (r: GapRow) => (even ? r.boundEven : r.bound);
    out += tx(x0, y0 + 16, place === "hospital" ? (zh ? "医院" : "Hospitals") : zh ? "诊所" : "Clinics", "b");
    for (const v of [0.5, 0.6, 0.7, 0.8]) out += ln(L, y(v), L + w, y(v), "grid") + tx(L - 5, y(v) + 4, pct(v), "tiny", "end");
    out += `<path class="gapfill" d="${mine.map((r, i) => `${i ? "L" : "M"}${n1(x(r.y))} ${n1(y(floor(r)))}`).join("")}${[...mine].reverse().map((r) => `L${n1(x(r.y))} ${n1(y(Math.min(floor(r), r.observed)))}`).join("")}Z"/>`;
    const line = (f: (r: GapRow) => number, cls: string) => `<path class="${cls}" d="${mine.map((r, i) => `${i ? "L" : "M"}${n1(x(r.y))} ${n1(y(f(r)))}`).join("")}"/>`;
    out += line(floor, "natline") + line((r) => r.observed, "seenline");
    for (const r of mine) {
      const d = (floor(r) - r.observed) * 100;
      out += `<circle class="dot c-jp" cx="${n1(x(r.y))}" cy="${n1(y(r.observed))}" r="4"><title>${r.y}: ${pct(r.observed, 1)}</title></circle>`;
      out += tx(x(r.y), y(Math.min(r.observed, floor(r))) + 17, d > 0.5 ? (zh ? `差 ${d.toFixed(1)} 点` : `${d.toFixed(1)} pts`) : zh ? "对得上" : "fits", d > 0.5 ? "key" : "tiny", "middle");
      out += tx(x(r.y), T + h + 16, String(r.y), "small", "middle");
      out += tx(x(r.y), T + h + 34, r.epidural === null ? "—" : pct(r.epidural, 1), "small", "middle");
    }
    out += tx(x0, T + h + 34, zh ? "无痛" : "Epid.", "tiny");
  });
  return svg(W, H, out, zh ? "日本医院和诊所的周末比：实际值与只靠剖宫产能达到的最低值，2014—2023 年" : "Japan’s weekend ratio in hospitals and clinics: actual against the lowest that caesareans alone could bring, 2014–2023");
}

// ───────────────────────────────────────────── 18 · the hour and the way of birth
export interface CsGroup { key: string; name: string; n: number[]; cs: number[] }
export const CS_STEPS = [0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85];
export const csStep = (v: number) => {
  let i = 0;
  while (i < CS_STEPS.length && v > CS_STEPS[i]) i++;
  return i;
};
export function csSVG(g: CsGroup, pick: number, W: number, lang: Lang) {
  const zh = lang === "zh", left = 30, cw = (W - left) / 24, ch = W > 600 ? 30 : 19, H = 7 * ch + 22;
  let out = "";
  DAYS[lang].forEach((s, d) => (out += tx(left - 6, d * ch + ch / 2 + 4, W > 600 ? s : SHORT[lang][d], d > 4 ? "tiny red" : "tiny", "end")));
  const set = cellSet();
  for (let i = 0; i < 168; i++) {
    const d = Math.floor(i / 24), h = i % 24, share = g.n[i] ? g.cs[i] / g.n[i] : 0;
    set.add(g.n[i] ? `q q${csStep(share)}` : "s empty", left + h * cw, d * ch, cw - 1.2, ch - 1.2);
  }
  out += set.draw();
  if (W > 600) for (let i = 0; i < 168; i++) out += tx(left + (i % 24) * cw + (cw - 1.2) / 2, Math.floor(i / 24) * ch + ch / 2 + 3, String(Math.round((100 * g.cs[i]) / (g.n[i] || 1))), csStep(g.cs[i] / (g.n[i] || 1)) > 4 ? "num inv" : "num", "middle");
  if (pick >= 0) out += rc(left + (pick % 24) * cw - 1, Math.floor(pick / 24) * ch - 1, cw + 0.8, ch + 0.8, "picked");
  for (let h = 0; h < 24; h += 3) out += tx(left + (h + 0.5) * cw, H - 5, String(h), "tiny", "middle");
  out += sheet(left, 0, 24, 7, cw, ch, "data-cs");
  return svg(W, H, out, zh ? `${g.name}：一周每个钟点出生的孩子里剖宫产的占比` : `${g.name}: the share of births by caesarean in each hour of the week`);
}
export function csSummary(g: CsGroup) {
  const take = (want: (d: number, h: number) => boolean) => {
    let n = 0, cs = 0;
    for (let i = 0; i < 168; i++) if (want(Math.floor(i / 24), i % 24)) (n += g.n[i]), (cs += g.cs[i]);
    return cs / n;
  };
  return { day: take((d, h) => d < 5 && h >= 8 && h < 18), off: take((d, h) => d >= 5 || h < 6 || h >= 22), tue: g.cs[32] / g.n[32], sun: g.cs[147] / g.n[147] };
}

// ───────────────────────────────────────────── 19 · where the missing births are missing from
export interface Land { c: string; name: string; week: number[]; natural: number[] }
/** the four blocks of a week: weekday daytime, weekday the rest, weekend daytime, weekend the rest */
export function blockRatios(week: number[], natural: number[], from: number, to: number, flat: boolean) {
  const p = unit(week), q = flat ? Array(168).fill(1 / 168) : unit(natural);
  const block = (i: number) => (i < 120 ? 0 : 2) + (i % 24 >= from && i % 24 < to ? 0 : 1);
  const a = [0, 0, 0, 0], b = [0, 0, 0, 0], short = [0, 0, 0, 0];
  for (let i = 0; i < 168; i++) {
    const k = block(i);
    a[k] += p[i];
    b[k] += q[i];
    short[k] += Math.max(0, q[i] - p[i]);
  }
  return { ratio: a.map((v, k) => v / b[k]), night: (short[1] + short[3]) / sum(short) };
}
export function blocksSVG(lands: Land[], st: { open: boolean; from: number; to: number; flat: boolean }, W: number, lang: Lang) {
  const zh = lang === "zh", cols = W > 600 ? 4 : 2, gap = W > 600 ? 26 : 18, pw = (W - (cols - 1) * gap) / cols, ph = W > 600 ? 300 : 272;
  const H = Math.ceil(lands.length / cols) * ph, MAX = 2;
  const names = zh ? ["工作日", "工作日", "周末", "周末"] : ["Wkday", "Wkday", "Wkend", "Wkend"];
  const times = zh ? ["白天", "其余", "白天", "其余"] : ["day", "rest", "day", "rest"];
  let out = "";
  lands.forEach((l, n) => {
    const x0 = (n % cols) * (pw + gap), y0 = Math.floor(n / cols) * ph, T = y0 + 40, h = ph - 110, bw = pw / 4;
    const { ratio, night } = blockRatios(l.week, l.natural, st.from, st.to, st.flat);
    const y = (v: number) => T + h - (Math.min(v, MAX) / MAX) * h;
    out += tx(x0, y0 + 16, l.name, "b");
    out += ln(x0, T + h, x0 + pw, T + h, "axis") + ln(x0, y(1), x0 + pw, y(1), "even");
    names.forEach((nm, i) => {
      const cx = x0 + (i + 0.5) * bw;
      out += tx(cx, T + h + 15, nm, "tiny", "middle") + tx(cx, T + h + 29, times[i], "tiny", "middle");
      if (!st.open) return;
      const v = ratio[i];
      out += rc(cx - bw * 0.32, y(v), bw * 0.64, T + h - y(v), v >= 1.005 ? "over" : "under");
      out += tx(cx, y(v) - 5, pct(v), "tiny on", "middle");
    });
    if (st.open) out += tx(x0, T + h + 52, zh ? `缺口的 ${pct(night)} 在白天以外` : `${pct(night)} of the shortfall`, "key") + (zh ? "" : tx(x0, T + h + 68, "is outside the day", "key"));
    else out += tx(x0 + pw / 2, T + h / 2, "?", "huge", "middle");
  });
  return svg(W, H, out, zh ? "一周分成工作日和周末的白天与其余时间，四国各块的出生是自然钟点的多少" : "Births against nature in four blocks of the week: weekday and weekend, daytime and the rest");
}

// ───────────────────────────────────────────── 20 · the six-day labels of the old Japanese calendar
export interface SixSet { ratio: number[]; ci: number[][]; days: number[]; diff: number; diffCi: number[] }
export const SIX = { order: [0, 3, 2, 4, 1, 5], zh: ["大安", "赤口", "先胜", "友引", "先负", "佛灭"], en: ["Taian", "Shakko", "Sensho", "Tomobiki", "Sakimake", "Butsumetsu"] };
export function sixSVG(d: SixSet, open: boolean, W: number, lang: Lang) {
  const zh = lang === "zh", wide = W > 600, H = wide ? 340 : 318, L = 44, R = 8, T = 26, B = wide ? 74 : 88, pw = W - L - R, ph = H - T - B, bw = pw / 6;
  // a symmetrical scale in steps of half a point that holds every interval
  const reach = Math.max(0.02, Math.ceil(Math.max(...d.ci.flat().map((v) => Math.abs(v - 1))) * 200) / 200);
  const y = (v: number) => T + ph / 2 - ((v - 1) / reach) * (ph / 2);
  let out = "";
  for (const v of [-reach, -reach / 2, 0, reach / 2, reach]) out += ln(L, y(1 + v), W - R, y(1 + v), v ? "grid" : "even") + tx(L - 6, y(1 + v) + 4, `${v > 0 ? "+" : v < 0 ? "−" : ""}${(Math.abs(v) * 100).toFixed(Number.isInteger(Math.round(reach * 10000) / 200) ? 0 : 1)}%`, "small", "end");
  out += tx(L, 14, zh ? "比同一星期几的平时" : "Against the usual for the weekday", "small");
  SIX.order.forEach((k, i) => {
    const cx = L + (i + 0.5) * bw, cls = k === 0 ? "c-jp" : k === 5 ? "c-us" : "c-no";
    out += tx(cx, H - B + (wide || i % 2 === 0 ? 20 : 34), SIX[lang][k], wide ? "b" : "small", "middle");
    if (!open) return;
    const v = d.ratio[k] - 1;
    out += ln(cx, y(d.ci[k][0]), cx, y(d.ci[k][1]), `whisker ${cls}`) + `<circle class="dot ${cls}" cx="${n1(cx)}" cy="${n1(y(d.ratio[k]))}" r="6"/>`;
    out += tx(cx, y(d.ci[k][1]) - 7, `${Math.abs(v) < 0.0005 ? "" : v > 0 ? "+" : "−"}${(Math.abs(v) * 100).toFixed(1)}%`, "small on", "middle");
  });
  if (!open) return svg(W, H, out + tx(L + pw / 2, T + ph / 2 + 16, "?", "huge", "middle"), zh ? "先猜，再看六种日子" : "Guess first, then see the six kinds of day");
  const diff = `${d.diff > 0 ? "+" : "−"}${(Math.abs(d.diff) * 100).toFixed(1)}`, ci = d.diffCi.map((v) => (v * 100).toFixed(1).replace("-", "−")).join(" … ");
  out += tx(L, H - B + 54, zh ? `大安减佛灭：${diff} 个百分点` : `Taian minus Butsumetsu: ${diff} points`, "b");
  out += tx(L, H - B + 72, zh ? `95% 区间 ${ci}` : `95% interval ${ci}`, "small");
  return svg(W, H, out, zh ? "六曜各类日子的出生比平时多或少多少" : "Births on each of the six kinds of day against the usual");
}

// ───────────────────────────────────────────── 21 · either side of the school-year line
export type Day = [string, number, number]; // "m-d", births ÷ usual, births
export function cutoffSVG(days: Day[], st: { open: boolean; guess: number }, W: number, lang: Lang) {
  const zh = lang === "zh", wide = W > 600, H = wide ? 360 : 320, L = 40, R = 8, T = 34, B = 30, pw = W - L - R, ph = H - T - B, bw = pw / days.length;
  const devs = days.map((d) => d[1] - 1);
  const lo = Math.floor(Math.min(-0.5, ...devs) * 10) / 10, hi = Math.ceil(Math.max(0.2, ...devs) * 10) / 10;
  const y = (v: number) => T + ((hi - v) / (hi - lo)) * ph;
  let out = "";
  for (let v = Math.round(lo * 10); v <= Math.round(hi * 10); v += wide ? 1 : 2) out += ln(L, y(v / 10), W - R, y(v / 10), v ? "grid" : "axis") + tx(L - 6, y(v / 10) + 4, `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v) * 10}%`, "small", "end");
  const first = days.findIndex((d) => d[0] === "4-1");
  const x = (i: number) => L + i * bw;
  // the week up to 1 April and the week from 2 April
  out += rc(x(first - 6), T, 7 * bw, ph, "band") + rc(x(first + 1), T, 7 * bw, ph, "band2");
  out += tx(x(first - 6) + 3.5 * bw, T - 6, zh ? "截止日前一周" : "Week before", "tiny", "middle") + tx(x(first + 1) + 3.5 * bw, T - 6, zh ? "后一周" : "Week after", "tiny", "middle");
  days.forEach(([md], i) => {
    const [m, d] = md.split("-").map(Number);
    if (md === "3-26" || md === "4-1" || md === "4-2" || md === "4-8" || (wide && md === "4-15") || md === "4-21")
      out += tx(x(i) + bw / 2 + (md === "4-1" ? -4 : md === "4-2" ? 4 : 0), H - 10, zh ? `${m}/${d}` : `${d} ${m === 3 ? "Mar" : "Apr"}`, "tiny", md === "4-1" || md === "4-21" ? "end" : md === "4-2" ? "start" : "middle");
  });
  out += ln(x(first + 1), T - 2, x(first + 1), T + ph, "mark");
  if (st.open) {
    days.forEach(([, r], i) => (out += rc(x(i) + 1, Math.min(y(0), y(r - 1)), bw - 2, Math.abs(y(r - 1) - y(0)), r >= 1 ? "over" : "under")));
    const one = days[first][1] - 1, two = days[first + 1][1] - 1;
    const signed = (v: number) => `${v > 0 ? "+" : "−"}${Math.round(Math.abs(v) * 100)}%`;
    out += tx(x(first) + bw / 2 - 4, y(Math.min(0, one)) + 15, signed(one), "b on", "end") + tx(x(first + 1) + bw / 2 + 4, y(Math.max(0, two)) - 6, signed(two), "b on", "start");
  } else out += tx(L + pw * 0.76, T + ph / 2 + 12, "?", "huge", "middle");
  // the reader's guess stays on the chart, named on the side where no bar reaches down to it
  out += ln(x(first) - 2, y(-st.guess), x(first + 1) + 2, y(-st.guess), "guessline") + tx(x(first + 1) + 7, y(-st.guess) + 4, zh ? `你猜 −${Math.round(st.guess * 100)}%` : `yours −${Math.round(st.guess * 100)}%`, "key on");
  return svg(W, H, out, zh ? "3 月 25 日到 4 月 21 日每天的出生比平时多或少多少，2014—2024 年合计" : "Births on each day from 25 March to 21 April against the usual, 2014–2024 together");
}
