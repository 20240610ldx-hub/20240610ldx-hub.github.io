/**
 * One county unit, or one city, as a page to read (level three of the explore page), after the
 * reference's reading view of a single interview: a way back, the name, the list of its sections
 * kept beside the text with a mark at the one on screen, the sections numbered, the one that
 * answers the question you came from in a tinted band, and the units before and after it.
 *
 * Each section says one thing and draws it in the form that fits it: children as columns of dots,
 * the change as a bridge, the scenarios on a ruler, two paths on one index, the residents since the
 * census of 2010, and the unit's place among all hundred. Everything comes from the page's own
 * numbers; sentences only read them out.
 */
import type { Series, Total, Unit } from "../../data/explore/people";
import { arrow } from "../../lib/icons";

export interface Book {
  lang: "zh" | "en";
  years: number[];
  province: Record<"primary" | "junior", Unit["primary"]> & { total: Total };
  cities: Unit[];
  counties: Unit[];
}
export interface Way {
  /** where the reader came from */
  from: string;
  at: string;
  prev: string;
  next: string;
  close: () => void;
}

const W = 640;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
/** people per dot in the columns: the first round number that keeps a column under twenty rows */
const ROUND = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];

export function readUnit(root: HTMLElement, B: Book, key: string, lit: string, way: Way) {
  const zh = B.lang === "zh";
  const i = Number(key.slice(1)), county = key[0] === "c";
  const u = (county ? B.counties : B.cities)[i];
  const nf = (x: number) => Math.round(x).toLocaleString(zh ? "zh-CN" : "en-US");
  const sg = (x: number, d = 1) => {
    const t = Math.abs(x).toFixed(d);
    return `${Number(t) === 0 ? "" : x > 0 ? "+" : "−"}${t}`;
  };
  const ch = (s: { y2025: number; base: number[] }) => (s.base[4] / s.y2025 - 1) * 100;
  const text = (x: number, y: number, t: string, cls = "", anchor = "middle") => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" class="${cls}">${esc(t)}</text>`;
  const line = (x1: number, y1: number, x2: number, y2: number, cls: string) => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="${cls}"/>`;
  const svg = (h: number, alt: string, body: string) => `<svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(alt)}">${body}</svg>`;
  const p = u.primary, j = u.junior, t = u.total, name = u.name;
  const P = [p.y2025, ...p.base], J = [j.y2025, ...j.base];

  // ---- the children, a column of dots for each year
  const across = 13, pitch = 6.1;
  const per = ROUND.find((r) => Math.max(...P) / r / across <= 20) ?? 5000;
  const columns = () => {
    const most = Math.ceil(P[0] / per), rows = Math.ceil(Math.max(...P) / per / across), h = rows * pitch, colW = W / 6;
    const dots = (a: number, b: number, x0: number) => {
      let d = "";
      for (let k = a; k < b; k++) d += `M${(x0 + (k % across) * pitch).toFixed(1)} ${(h + 22 - (Math.floor(k / across) + 0.5) * pitch).toFixed(1)}h0`;
      return d;
    };
    const body = P.map((v, k) => {
      const x0 = k * colW + (colW - across * pitch) / 2 + pitch / 2, n = Math.round(v / per);
      const mid = k * colW + colW / 2;
      const top = h + 22 - Math.ceil(Math.max(n, k ? most : n) / across) * pitch - 8;
      return `<g class="col" style="--k:${k}"><path class="stay" d="${dots(0, n, x0)}"/><path class="gone" d="${k ? dots(n, most, x0) : ""}"/>${text(mid, h + 40, String(B.years[k]), "ax")}${text(mid, h + 58, nf(v), "num")}${text(mid, top, k ? `${sg((v / P[0] - 1) * 100)}%` : "", "pc")}</g>`;
    });
    return svg(h + 66, zh ? `${name} 2025 到 2030 年每年的小学适龄人口：${P.map(nf).join("、")}` : `Primary-age population of ${name}, 2025 to 2030: ${P.map(nf).join(", ")}`, body.join(""));
  };

  // ---- the change as a bridge: 2025, cohort replacement, migration, 2030
  const bridge = () => {
    const h = 214, top = 28, base = 160;
    const c = (p.decomp[0] / 100) * P[0], m = P[5] - P[0] - c, mid = P[0] + c;
    const hi = Math.max(P[0], mid, P[5]), y = (v: number) => base - (v / hi) * (base - top);
    const bw = 92, xs = [16, 188, 360, 532];
    // a bar is rows of dots between its two heights, at least one row, all on one grid from the base
    const bar = (x: number, a: number, b: number, cls: string) => {
      const y0 = Math.min(y(a), y(b)), y1 = Math.max(y(a), y(b));
      const r0 = Math.round((base - y1) / pitch);
      let r1 = Math.round((base - y0) / pitch), d = "";
      if (r1 <= r0) r1 = r0 + 1;
      for (let r = r0; r < r1; r++) for (let k = 0; k < 15; k++) d += `M${(x + 3.3 + k * pitch).toFixed(1)} ${(base - (r + 0.5) * pitch).toFixed(1)}h0`;
      return `<rect x="${x}" width="${bw}" y="${y0.toFixed(1)}" height="${(y1 - y0).toFixed(1)}" class="${cls}"/><path class="fillup" d="${d}"/>`;
    };
    const cap = (x: number, v: number, s: string, cls = "num") => text(x + bw / 2, y(v) - 8, s, cls);
    const names = zh ? ["2025 年", "队列更替", "净迁移", "2030 年"] : ["2025", "Cohorts", "Net migration", "2030"];
    return svg(
      h,
      zh ? `从 2025 年的 ${nf(P[0])} 人，经队列更替 ${sg(p.decomp[0])} 个百分点、净迁移 ${sg(p.decomp[1])} 个百分点，到 2030 年的 ${nf(P[5])} 人` : `From ${nf(P[0])} in 2025, by cohort replacement (${sg(p.decomp[0])} points) and net migration (${sg(p.decomp[1])} points), to ${nf(P[5])} in 2030`,
      line(0, base, W, base, "rule") +
        bar(xs[0], 0, P[0], "sum") +
        cap(xs[0], P[0], nf(P[0])) +
        line(xs[0] + bw, y(P[0]), xs[1] + bw, y(P[0]), "hop") +
        bar(xs[1], P[0], mid, c < 0 ? "fall" : "rise") +
        cap(xs[1], Math.max(P[0], mid), `${sg(p.decomp[0])}`) +
        line(xs[1] + bw, y(mid), xs[2] + bw, y(mid), "hop") +
        bar(xs[2], mid, P[5], m < 0 ? "fall" : "rise") +
        cap(xs[2], Math.max(mid, P[5]), `${sg(p.decomp[1])}`) +
        line(xs[2] + bw, y(P[5]), xs[3] + bw, y(P[5]), "hop") +
        bar(xs[3], 0, P[5], "sum") +
        cap(xs[3], P[5], nf(P[5])) +
        names.map((n, k) => text(xs[k] + bw / 2, base + 20, n, "ax")).join("") +
        text(xs[1] + bw / 2, base + 37, zh ? "百分点" : "points", "fine") +
        text(xs[2] + bw / 2, base + 37, zh ? "百分点" : "points", "fine"),
    );
  };

  // ---- 2030 under the scenarios, on a ruler
  const ruler = () => {
    const marks: [number, string, string][] = [
      [p.low, zh ? "低" : "Low", "lo"],
      [p.base[4], zh ? "基准" : "Baseline", "on"],
      [p.high, zh ? "高" : "High", "hi"],
      [p.zero, zh ? "零迁移" : "No migration", "zero"],
    ];
    const lo = Math.min(p.p10, ...marks.map((m) => m[0])), hi = Math.max(p.p90, ...marks.map((m) => m[0])), pad = (hi - lo) * 0.09 || 1;
    const x = (v: number) => 30 + ((v - lo + pad) / (hi - lo + pad * 2)) * (W - 60);
    const y = 92;
    // the names stand over the ruler, each on the first row where it clears its neighbours
    const rows: number[] = [];
    const tags = [...marks].sort((a, b) => a[0] - b[0]).map(([v, n, cls]) => {
      const w = Math.max(n.length * (zh ? 14 : 7.4), nf(v).length * 7.6) + 14;
      let r = 0;
      while (rows[r] != null && x(v) - w / 2 < rows[r]) r++;
      rows[r] = x(v) + w / 2;
      const top = y - 26 - r * 34;
      return { v, n, cls, top };
    });
    const up = Math.max(0, ...tags.map((g) => 40 - g.top));
    const h = y + up + 48;
    const body =
      `<rect x="${x(p.p10).toFixed(1)}" width="${(x(p.p90) - x(p.p10)).toFixed(1)}" y="${y - 7}" height="14" rx="7" class="band"/>` +
      line(20, y, W - 20, y, "rule") +
      tags.map((g) => line(x(g.v), g.top + 5, x(g.v), y - 5, "drop") + text(x(g.v), g.top - 15, g.n, `ax ${g.cls}`) + text(x(g.v), g.top, nf(g.v), "num")).join("") +
      tags.map((g) => (g.cls === "zero" ? `<rect x="${(x(g.v) - 4.5).toFixed(1)}" y="${y - 4.5}" width="9" height="9" transform="rotate(45 ${x(g.v).toFixed(1)} ${y})" class="hollow"/>` : `<circle cx="${x(g.v).toFixed(1)}" cy="${y}" r="${g.cls === "on" ? 6 : 4}" class="${g.cls === "on" ? "hue" : "ink"}"/>`)).join("") +
      text(x(p.p10), y + 26, `P10 ${nf(p.p10)}`, "fine", x(p.p10) < 90 ? "start" : "middle") +
      text(x(p.p90), y + 26, `P90 ${nf(p.p90)}`, "fine", x(p.p90) > W - 90 ? "end" : "middle");
    return svg(h, zh ? `2030 年小学适龄人口：低 ${nf(p.low)}，基准 ${nf(p.base[4])}，高 ${nf(p.high)}，零迁移 ${nf(p.zero)}，P10 至 P90 为 ${nf(p.p10)} 至 ${nf(p.p90)}` : `Primary-age population in 2030: low ${nf(p.low)}, baseline ${nf(p.base[4])}, high ${nf(p.high)}, no migration ${nf(p.zero)}; P10 to P90 ${nf(p.p10)} to ${nf(p.p90)}`, `<g transform="translate(0 ${up})">${body}</g>`);
  };

  // ---- lower secondary against primary, 2025 = 100
  const index = () => {
    const pj = J.map((v) => (v / J[0]) * 100), pp = P.map((v) => (v / P[0]) * 100);
    const prov = [B.province.junior.y2025, ...B.province.junior.base].map((v, _, a) => (v / a[0]) * 100);
    const all = [...pj, ...pp, ...prov], lo = Math.floor(Math.min(...all) / 10) * 10, hi = Math.ceil(Math.max(...all) / 10) * 10;
    const h = 236, x = (k: number) => 40 + (k / 5) * (W - 180), y = (v: number) => 200 - ((v - lo) / (hi - lo)) * 180;
    const path = (v: number[], cls: string) => `<polyline points="${v.map((n, k) => `${x(k).toFixed(1)},${y(n).toFixed(1)}`).join(" ")}" class="${cls}"/>`;
    // the names at the ends, kept apart
    const ends = [
      { v: pj[5], t: zh ? "初中适龄" : "Lower secondary", c: "hue" },
      { v: pp[5], t: zh ? "小学适龄" : "Primary age", c: "ink" },
      { v: prov[5], t: zh ? "全省初中适龄" : "Province, lower sec.", c: "soft" },
    ].sort((a, b) => b.v - a.v).map((e) => ({ ...e, y: y(e.v) }));
    for (let k = 1; k < ends.length; k++) ends[k].y = Math.max(ends[k].y, ends[k - 1].y + 17);
    const over = ends[2].y - 212;
    if (over > 0) for (let k = 2, lim = 212; k >= 0; k--, lim -= 17) ends[k].y = Math.min(ends[k].y, lim);
    const step = hi - lo > 60 ? 20 : 10;
    const grid = Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, k) => lo + k * step).map((v) => line(40, y(v), W - 140, y(v), v === 100 ? "rule" : "grid") + text(32, y(v) + 4, String(v), "fine", "end")).join("");
    return svg(
      h,
      zh ? `以 2025 年为 100：${name}初中适龄人口 2030 年为 ${pj[5].toFixed(0)}，小学适龄为 ${pp[5].toFixed(0)}，全省初中适龄为 ${prov[5].toFixed(0)}` : `With 2025 at 100: lower-secondary age in ${name} stands at ${pj[5].toFixed(0)} in 2030, primary age at ${pp[5].toFixed(0)}, the province's lower-secondary age at ${prov[5].toFixed(0)}`,
      grid + path(prov, "ln soft") + path(pp, "ln ink") + path(pj, "ln hue") +
        pj.map((v, k) => `<circle cx="${x(k).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3.5" class="hue"/>`).join("") +
        B.years.map((v, k) => text(x(k), h - 8, String(v), "ax")).join("") +
        ends.map((e) => text(x(5) + 12, e.y + 4, `${e.t} ${e.v.toFixed(0)}`, `end ${e.c}`, "start")).join(""),
    );
  };

  // ---- residents: two censuses, 2025, and on to 2030
  const residents = () => {
    const pts: [number, number][] = [[2010, t.y2010], [2020, t.y2020], [2025, t.y2025], ...t.base.map((v, k) => [2026 + k, v] as [number, number])];
    const vs = [...pts.map((q) => q[1]), t.p10, t.p90], lo0 = Math.min(...vs), hi0 = Math.max(...vs), pad = Math.max((hi0 - lo0) * 0.18, hi0 * 0.01);
    const lo = lo0 - pad, hi = hi0 + pad, h = 236;
    const x = (yr: number) => 58 + ((yr - 2010) / 20) * (W - 150), y = (v: number) => 196 - ((v - lo) / (hi - lo)) * 172;
    const pl = (a: [number, number][], cls: string) => `<polyline points="${a.map(([c, v]) => `${x(c).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}" class="${cls}"/>`;
    const big = (v: number) => (zh ? `${(v / 1e4).toFixed(1)} 万` : v >= 1e6 ? `${(v / 1e6).toFixed(2)}m` : `${(v / 1e3).toFixed(0)}k`);
    const named = [pts[0], pts[1], pts[2], pts[7]];
    return svg(
      h,
      zh ? `${name}常住人口：2010 年 ${nf(t.y2010)}，2020 年 ${nf(t.y2020)}，2025 年 ${nf(t.y2025)}，2030 年基准 ${nf(t.base[4])}` : `Residents of ${name}: ${nf(t.y2010)} in 2010, ${nf(t.y2020)} in 2020, ${nf(t.y2025)} in 2025, ${nf(t.base[4])} in 2030 (baseline)`,
      `<path d="M${x(2025)} ${y(t.y2025).toFixed(1)}L${x(2030)} ${y(t.p90).toFixed(1)}L${x(2030)} ${y(t.p10).toFixed(1)}Z" class="fan"/>` +
        line(x(2025), 14, x(2025), 200, "grid") +
        text(x(2025) + 6, 22, zh ? "推算 →" : "Projected →", "fine", "start") +
        pl(pts.slice(0, 3), "ln ink") + pl(pts.slice(2), "ln hue") +
        pts.slice(0, 2).map(([c, v]) => `<circle cx="${x(c)}" cy="${y(v).toFixed(1)}" r="5" class="ink"/>`).join("") +
        pts.slice(2).map(([c, v]) => `<circle cx="${x(c).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3" class="hue"/>`).join("") +
        named.map(([c, v], k) => {
          const before = named[k - 1]?.[1] ?? named[k + 1][1], above = v >= before;
          return text(x(c), y(v) + (above ? -12 : 22), big(v), "num", c === 2030 ? "start" : "middle");
        }).join("") +
        named.map(([c]) => text(x(c), h - 8, String(c), "ax")).join("") +
        text(x(2030) + 8, y(t.p90) + 4, "P90", "fine", "start") + text(x(2030) + 8, y(t.p10) + 6, "P10", "fine", "start"),
    );
  };

  // ---- its place among all hundred
  const ranked = (county ? B.counties : B.cities).map((x, k) => [k, ch(x.primary)] as const).sort((a, b) => a[1] - b[1]);
  const place = ranked.findIndex((r) => r[0] === i) + 1;
  const swarm = () => {
    const vs = B.counties.map((x) => ch(x.primary)), lo = -55, hi = -10, x = (v: number) => 24 + ((v - lo) / (hi - lo)) * (W - 48);
    const r = 5.2, mid = 78, done: [number, number][] = [];
    const seat = vs.map((v, k) => [k, v] as const).sort((a, b) => a[1] - b[1]).map(([k, v]) => {
      const cx = x(v);
      let cy = mid;
      for (let s = 0; s < 60; s++) {
        cy = mid + (s % 2 ? 1 : -1) * Math.ceil(s / 2) * 2.2;
        if (done.every(([a, b]) => Math.hypot(a - cx, b - cy) >= r * 2 + 0.6)) break;
      }
      done.push([cx, cy]);
      return { k, cx, cy };
    });
    const mine = (k: number) => (county ? k === i : B.counties[k].city === i);
    const kin = (k: number) => county && B.counties[k].city === u.city;
    const me = seat.find((q) => county && q.k === i);
    const cx = me ? me.cx : x(ch(p));
    return svg(
      156,
      zh ? `100 个县级单元按 2025—2030 年小学适龄人口变化排开，${name}为 ${sg(ch(p))}%` : `All 100 county units by change in primary-age population, 2025–2030; ${name} is at ${sg(ch(p))}%`,
      [-50, -40, -30, -20, -10].map((v) => line(x(v), 24, x(v), 132, "grid") + text(x(v), 150, `−${-v}%`, "fine")).join("") +
        seat.map((q) => `<circle cx="${q.cx.toFixed(1)}" cy="${q.cy.toFixed(1)}" r="${r}" class="${mine(q.k) ? "hue" : kin(q.k) ? "kin" : "rest"}"><title>${esc(B.counties[q.k].name)} ${sg(vs[q.k])}%</title></circle>`).join("") +
        (county ? "" : line(cx, 24, cx, 132, "here")) +
        text(Math.min(W - 60, Math.max(60, cx)), 14, `${name} ${sg(ch(p))}%`, "num hue"),
    );
  };

  // ---------------------------------------------------------------- the words
  const cityName = county ? B.cities[u.city!].name : "";
  const fell = P[5] < P[0];
  const peak = J.indexOf(Math.max(...J));
  const S: { id: string; h: string; tag: string; p: string; fig: string; note: string }[] = zh
    ? [
        { id: "primary", h: "小学适龄人口，一年一年看", tag: "基准情景", p: `从 2025 年的 ${nf(P[0])} 人到 2030 年的 ${nf(P[5])} 人，${fell ? "少" : "多"} ${nf(Math.abs(P[5] - P[0]))} 人，变化 ${sg(ch(p))}%。`, fig: columns(), note: `1 点 = ${per} 人。淡点是比 2025 年少掉的。` },
        { id: "source", h: "这个变化从哪里来", tag: "队列更替与净迁移", p: `假如没有迁移，只算一批批孩子进出这个年龄段，变化是 ${sg(p.decomp[0])}%；净迁移再${p.decomp[1] < 0 ? "压低" : "抬高"} ${Math.abs(p.decomp[1]).toFixed(1)} 个百分点。`, fig: bridge(), note: "以 2025 年人数为 100%。四舍五入后，两项之和与总变化可能差 0.1。" },
        { id: "range", h: "换一种假设，2030 年是多少", tag: "情景与区间", p: `低、基准、高三种迁移情景分别是 ${nf(p.low)}、${nf(p.base[4])}、${nf(p.high)} 人；蒙特卡洛模拟的 P10—P90 区间是 ${nf(p.p10)}—${nf(p.p90)} 人。`, fig: ruler(), note: "菱形是零迁移对照：只让队列更替，不让人搬家。区间不可跨县相加。" },
        { id: "junior", h: "初中适龄人口", tag: "以 2025 年为 100", p: `从 ${nf(J[0])} 人到 ${nf(J[5])} 人，变化 ${sg(ch(j))}%。${peak > 0 ? `这几年里最多的是 ${B.years[peak]} 年，${nf(J[peak])} 人。` : "2025 年就是这几年里最多的一年。"}`, fig: index(), note: "三条线都以各自 2025 年的人数为 100。" },
        { id: "residents", h: "常住人口，2010—2030 年", tag: "两次普查，再往后推", p: `2010 年普查 ${nf(t.y2010)} 人，2020 年普查 ${nf(t.y2020)} 人；2025 年 ${nf(t.y2025)} 人，到 2030 年基准情景为 ${nf(t.base[4])} 人，比 2025 年 ${sg(ch(t))}%。`, fig: residents(), note: `扇形是 2030 年的 P10—P90。${u.grade === "D" ? "D 级单元里有行政区划调过边界的，两次普查的数未必是同一块地方。" : ""}` },
        { id: "place", h: county ? "放在 100 个县级单元里看" : "放在 14 座城市里看", tag: "小学适龄人口变化", p: county ? `从降得最深的排起，${name}在 100 个县级单元里是第 ${place}。` : `从降得最深的排起，${name}在 14 座城市里是第 ${place}。`, fig: swarm(), note: county ? `每个圆是一个县级单元，深色的同属${cityName}。` : `每个圆是一个县级单元，有颜色的属于${name}；竖线是全市。` },
        { id: "how", h: "怎么读这些数", tag: county ? `证据 ${u.grade} 级` : "由县加总", p: county ? (u.grade === "C" ? "证据等级 C：有 2024 年校准点支撑、没有边界或口径风险的模型估计。全省有 75 个单元是这一级。" : "证据等级 D：受边界调整、快速扩张、沈抚口径或较大校准偏差影响的模型估计。全省有 25 个单元是这一级，用的时候要更宽地看它的区间。") : "全市的数是所辖县级单元相加得来的；区间不能相加，全市的 P10—P90 是单独模拟的。", fig: "", note: "数字是模型推算（规则估计），不是官方统计；学龄人口是常住适龄儿童，不是在校生数。" },
      ]
    : [
        { id: "primary", h: "Primary-age children, year by year", tag: "Baseline", p: `From ${nf(P[0])} in 2025 to ${nf(P[5])} in 2030: ${nf(Math.abs(P[5] - P[0]))} ${fell ? "fewer" : "more"}, a change of ${sg(ch(p))}%.`, fig: columns(), note: `1 dot = ${per} children. Faint dots are the ones gone since 2025.` },
        { id: "source", h: "Where the change comes from", tag: "Cohorts and migration", p: `With no migration at all, only children growing into and out of the age band, the change would be ${sg(p.decomp[0])}%. Net migration ${p.decomp[1] < 0 ? "takes away another" : "adds back"} ${Math.abs(p.decomp[1]).toFixed(1)} points.`, fig: bridge(), note: "2025 is 100%. After rounding, the two parts and the total may differ by 0.1." },
        { id: "range", h: "2030 under other assumptions", tag: "Scenarios and range", p: `The low, baseline and high migration scenarios give ${nf(p.low)}, ${nf(p.base[4])} and ${nf(p.high)}; the Monte Carlo P10–P90 range is ${nf(p.p10)}–${nf(p.p90)}.`, fig: ruler(), note: "The diamond is the zero-migration reference: cohorts age, nobody moves. Ranges cannot be summed across counties." },
        { id: "junior", h: "Lower-secondary-age children", tag: "2025 = 100", p: `From ${nf(J[0])} to ${nf(J[5])}, a change of ${sg(ch(j))}%. ${peak > 0 ? `The highest of these years is ${B.years[peak]}, with ${nf(J[peak])}.` : "2025 is already the highest of these years."}`, fig: index(), note: "Each line takes its own 2025 number as 100." },
        { id: "residents", h: "Residents, 2010–2030", tag: "Two censuses, then projected", p: `${nf(t.y2010)} in the 2010 census and ${nf(t.y2020)} in the 2020 census; ${nf(t.y2025)} in 2025 and ${nf(t.base[4])} in 2030 under the baseline, ${sg(ch(t))}% against 2025.`, fig: residents(), note: `The fan is P10–P90 in 2030.${u.grade === "D" ? " Some grade D units had their boundaries redrawn, so the two censuses may not cover the same ground." : ""}` },
        { id: "place", h: county ? "Among the 100 county units" : "Among the 14 cities", tag: "Change in primary age", p: county ? `Counting from the deepest fall, ${name} is number ${place} of 100.` : `Counting from the deepest fall, ${name} is number ${place} of 14.`, fig: swarm(), note: county ? `Each circle is a county unit; the dark ones also belong to ${cityName}.` : `Each circle is a county unit; the coloured ones belong to ${name}, and the line is the city as a whole.` },
        { id: "how", h: "How to read these numbers", tag: county ? `Evidence grade ${u.grade}` : "Summed from counties", p: county ? (u.grade === "C" ? "Grade C: a model estimate backed by a 2024 calibration point, with no boundary or definitional risk. 75 units have this grade." : "Grade D: a model estimate affected by boundary transfer, rapid expansion, the Shenfu definition or a large calibration deviation. 25 units have this grade; read their ranges generously.") : "City figures are the sum of their county units. Ranges cannot be summed: the city's P10–P90 is simulated on its own.", fig: "", note: "These are model projections (rule-based estimates), not official statistics; school-age means resident children of that age, not enrolment." },
      ];

  const sub = county ? (zh ? `${cityName} · 证据 ${u.grade} 级` : `${cityName} · code ${u.id} · evidence grade ${u.grade}`) : zh ? `${B.counties.filter((c) => c.city === i).length} 个县级单元` : `${B.counties.filter((c) => c.city === i).length} county units`;
  root.innerHTML = `
    <button type="button" class="rback" data-back>${arrow({ dir: "left" })}${zh ? "回到" : "Back to"} ${esc(way.from)}</button>
    <header class="rh"><h1>${esc(name)}</h1><p>${esc(sub)}</p></header>
    <div class="rb2">
      <nav class="rt" aria-label="${zh ? "这一页的内容" : "On this page"}"><ol role="list">${S.map((s, k) => `<li><a href="#r-${s.id}" data-to="${s.id}"><i>${k + 1}</i>${esc(s.h)}</a></li>`).join("")}</ol></nav>
      <div class="rs">${S.map((s, k) => `<section id="r-${s.id}" class="${s.id === lit ? "lit" : ""}" data-sec="${s.id}"><p class="rn"><i>${k + 1}</i><span>${esc(s.tag)}</span></p><h2>${esc(s.h)}</h2><p class="rp">${esc(s.p)}</p>${s.fig ? `<figure>${s.fig}</figure>` : ""}<p class="rx">${esc(s.note)}</p></section>`).join("")}</div>
    </div>
    <nav class="rf" aria-label="${zh ? "前后单元" : "Units before and after"}"><a href="${way.prev}">${arrow({ dir: "left" })}${zh ? "上一个" : "Previous"}</a><span>${way.at}</span><a href="${way.next}">${zh ? "下一个" : "Next"}${arrow()}</a><button type="button" data-top>${zh ? "回到顶部" : "Back to top"}</button></nav>`;

  root.querySelector("[data-back]")!.addEventListener("click", way.close);
  root.querySelector("[data-top]")!.addEventListener("click", () => scrollTo({ top: root.getBoundingClientRect().top + scrollY - 60 }));
  const links = Array.from(root.querySelectorAll<HTMLAnchorElement>("[data-to]"));
  links.forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      root.querySelector(`#r-${a.dataset.to}`)!.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }),
  );
  const mark = (id: string) => links.forEach((a) => a.toggleAttribute("aria-current", a.dataset.to === id));
  const seen = new IntersectionObserver(
    (es) => {
      for (const e of es) {
        if (e.isIntersecting) (e.target as HTMLElement).classList.add("in");
      }
      const secs = Array.from(root.querySelectorAll<HTMLElement>("[data-sec]"));
      const top = secs.filter((s) => s.getBoundingClientRect().top < innerHeight * 0.45).pop() ?? secs[0];
      if (top) mark(top.dataset.sec!);
    },
    { rootMargin: "0px 0px -20% 0px", threshold: [0, 0.35, 0.7, 1] },
  );
  root.querySelectorAll("[data-sec]").forEach((s) => seen.observe(s));
  mark(S[0].id);
}
export type { Series };
