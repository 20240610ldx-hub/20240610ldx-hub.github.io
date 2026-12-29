/**
 * The population study's explore page (views/PeopleExplore.astro): three levels and a year.
 *
 *   question  →  a field of cells, one per city or per group of county units
 *   cell      →  its county units, each a cell; the scale changes, a dot now being fewer people
 *   unit      →  a page to read, with the units before and after it (reader.ts)
 *
 * The address says where you are (#q1, #q1-shenyang, #q1-shenyang-210102, #unit-210102), and the
 * browser's back button goes up a level. Layouts are worked out in a worker and kept; pointing at
 * a question or a cell already asks for the layout behind it.
 */
import type { Series, Unit } from "../../data/explore/people";
import { rgb } from "../gl";
import { arrow } from "../../lib/icons";
import { Field, type Counts } from "./field";
import { initGeoMap, type GeoController } from "./geo";
import { initCompareStudio, type CompareController } from "./compare";
import { MorphBridge, type DotCloud } from "./morph";
import { readUnit, type Book } from "./reader";
import { solve, type Req, type Solved, type Tag } from "./solve";
import { strip } from "./strip";

interface Question {
  id: string;
  no: number;
  label: string;
  series: Series;
  year: number;
  cities?: boolean;
  groups: { id: string; label: string; units: number[] }[];
}
/** what the field shows: a question's groups, or one group's units */
interface Scene {
  key: string;
  cells: { name: string; units: number[]; v: number }[];
  /** people per dot */
  per: number;
  series: Series;
}

/** people per dot: the smallest round number that keeps the field's density */
const ROUND = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 4000, 5000];
const SIZES = [24, 20, 16, 14, 12];

export async function initPeople() {
  const root = document.querySelector<HTMLElement>("[data-people]");
  const json = document.getElementById("people-data");
  if (!root || !json) return void root?.removeAttribute("data-live");
  const M = JSON.parse(json.textContent!) as Book & { questions: Question[]; note: string };
  const zh = M.lang === "zh";
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const $$ = <T extends HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));
  const nf = (x: number) => Math.round(x).toLocaleString(zh ? "zh-CN" : "en-US");
  const signed = (x: number, d: number) => {
    const t = Math.abs(x).toFixed(d);
    return `${Number(t) === 0 ? "" : x > 0 ? "+" : "−"}${t}%`;
  };
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag: string, cls = "", text = "") => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };

  const map = $("[data-map]"), labels = $("[data-labels]"), inside = $("[data-inside]"), here = $("[data-here]"), lead = $("[data-lead]");
  const qlist = $("[data-qlist]"), reading = $("[data-reading]"), qbs = $$<HTMLButtonElement>("[data-q]");
  const range = $<HTMLInputElement>("[data-year]"), ticks = $$("[data-tick]"), play = $<HTMLButtonElement>("[data-play]"), tally = $("[data-tally]"), key = $("[data-key]");
  const cards = $$("[data-cards] > li"), pile = $("[data-cards]"), find = $<HTMLInputElement>("[data-find]"), crumb = $("[data-crumb]"), crumbNo = $("[data-crumb-no]"), empty = $("[data-empty]");
  const pill = $<HTMLAnchorElement>("[data-pill]"), pillText = $("[data-pill-text]");
  const main = $("[data-main]"), read = $("[data-read]");
  const wayBtns = $$<HTMLButtonElement>("[data-way]"), panes = $$("[data-pane]"), knob = $("[data-knob]");
  root.dataset.live = "";

  const cv = $<HTMLCanvasElement>("[data-cv]");
  await Field.prepare(cv);
  const field = new Field(cv, still);
  // ---------------------------------------------------------------- small motions
  // the reference's spring (20 rad/s, damping .78), as an easing the browser can run
  const SPRING = "linear(0, 0.055, 0.182, 0.337, 0.491, 0.63, 0.745, 0.837, 0.904, 0.953, 0.984, 1.004, 1.015, 1.019, 1.02, 1.018, 1.015, 1.012, 1.009, 1.007, 1.004, 1.003, 1.002, 1.001, 1)";
  const move = (e: Element, frames: Keyframe[], duration: number, delay = 0) => {
    if (still) return null;
    try {
      return e.animate(frames, { duration, delay, easing: SPRING, fill: "backwards" });
    } catch {
      return e.animate(frames, { duration, delay, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)", fill: "backwards" });
    }
  };
  /** the tint behind the chosen row: one plate that slides from row to row */
  const glow = (g: HTMLElement, row: HTMLElement | null) => {
    if (!row) return void g.style.setProperty("opacity", "0");
    const fresh = g.style.opacity !== "1";
    if (fresh) g.style.transition = "none";
    g.style.translate = `0 ${row.offsetTop}px`;
    g.style.height = `${row.offsetHeight}px`;
    if (fresh) void g.offsetWidth;
    g.style.transition = "";
    g.style.opacity = "1";
  };
  const people: Record<Series, string> = zh ? { total: "名常住人口", primary: "名小学适龄儿童", junior: "名初中适龄儿童" } : { total: "residents", primary: "primary-age children", junior: "lower-secondary-age children" };
  const short: Record<Series, string> = zh ? { total: "常住人口", primary: "小学适龄", junior: "初中适龄" } : { total: "Residents", primary: "Primary age", junior: "Lower secondary age" };

  // ---------------------------------------------------------------- where we are
  let q = M.questions[0];
  let open = -1; // the group opened
  let pick = -1; // the unit chosen in it
  let year = q.year;
  let hot = -1;
  let W = 0, H = 0;
  let scene: Scene;
  const at = (u: Unit, s: Series, y: number) => (y <= 2025 ? u[s].y2025 : u[s].base[y - 2026]);
  const total = (units: number[], s: Series, y: number) => units.reduce((a, i) => a + at(M.counties[i], s, y), 0);
  const every = M.counties.map((_, i) => i);
  const digits = (s: Series) => (s === "total" ? 1 : 0);

  const sceneOf = (qq: Question, g: number): Scene => {
    const group = qq.groups[g];
    const cells = group ? group.units.map((i) => ({ name: M.counties[i].name, units: [i] })) : qq.groups.map((x) => ({ name: x.label, units: x.units }));
    const all = total(group?.units ?? every, qq.series, 2025);
    const target = (W * H) / (W < 480 ? 9.4 : 10.6);
    return {
      key: `${qq.series}:${group ? `${qq.cities ? "city" : qq.id}:${group.id}` : qq.cities ? "city" : qq.id}`,
      cells: cells.map((c) => ({ ...c, v: total(c.units, qq.series, 2025) })),
      per: ROUND.find((r) => all / r <= target) ?? ROUND[ROUND.length - 1],
      series: qq.series,
    };
  };
  const countsOf = (S: Scene, y: number): Counts => {
    const a = new Float32Array(104), b = new Float32Array(104);
    for (const c of S.cells)
      for (const i of c.units) {
        a[i] = at(M.counties[i], S.series, y) / S.per;
        b[i] = M.counties[i][S.series].y2025 / S.per;
      }
    return { lead: a, base: b };
  };

  // ---------------------------------------------------------------- layouts, worked out off the page
  const kept = new Map<string, Promise<Solved>>();
  let worker: Worker | null = null;
  const waiting = new Map<number, (s: Solved) => void>();
  let ticket = 0;
  try {
    worker = new Worker(new URL("./solve.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ id: number; out: Solved }>) => {
      waiting.get(e.data.id)?.(e.data.out);
      waiting.delete(e.data.id);
    };
    worker.onerror = () => {
      worker = null;
      waiting.forEach((go, id) => go(solve(asked.get(id)!)));
      waiting.clear();
    };
  } catch {
    worker = null;
  }
  const asked = new Map<number, Req>();
  const ask = (req: Req) =>
    new Promise<Solved>((go) => {
      if (!worker) return go(solve(req));
      asked.set(++ticket, req);
      const id = ticket;
      waiting.set(id, (s) => {
        asked.delete(id);
        go(s);
      });
      worker.postMessage({ id, req });
    });

  // a label's blocks, measured as the page sets them
  const ruler = el("div", "labels ruler");
  map.append(ruler);
  const sized = new Map<string, Tag[]>();
  const tagsFor = (names: string[], wide: string) => {
    const fresh = names.filter((n) => !sized.has(n + wide));
    const rows = fresh.map((n) =>
      SIZES.map((s) => {
        const b = el("span", "lb");
        b.style.setProperty("--lb", `${s}px`);
        b.append(el("span", "nm", n), el("span", "pc", wide));
        ruler.append(b);
        return b;
      }),
    );
    rows.forEach((bs, i) => {
      sized.set(
        fresh[i] + wide,
        bs.map((b) => {
          const [a, p] = [b.children[0] as HTMLElement, b.children[1] as HTMLElement];
          return { w: a.offsetWidth, h: a.offsetHeight, w2: p.offsetWidth, h2: p.offsetHeight };
        }),
      );
    });
    ruler.replaceChildren();
    return names.map((n) => sized.get(n + wide)!);
  };
  const seedOf = (s: string) => Array.from(s).reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 11);
  const layout = (S: Scene): Promise<Solved> => {
    const k = `${S.key}@${W}x${H}`;
    let p = kept.get(k);
    if (!p) {
      const wide = S.series === "total" ? "−00.0% ›" : "−00% ›";
      const tags = tagsFor(S.cells.map((c) => c.name), wide);
      const most = (i: number) => Math.ceil(Math.max(M.counties[i][S.series].y2025, ...M.counties[i][S.series].base) / S.per);
      p = ask({
        w: W,
        h: H,
        seed: seedOf(S.key),
        // a small share does not get the largest type, however roomy its cell
        cells: S.cells.map((c, i) => ({ v: c.v, parts: c.units.map((u) => [u, most(u)] as [number, number]), tags: tags[i] })),
      });
      kept.set(k, p);
    }
    return p;
  };
  const warm = (qq: Question, g: number) => {
    if (W) void layout(sceneOf(qq, g));
  };

  // ---------------------------------------------------------------- the field and its labels
  let turn = 0;
  let from: { x: number; y: number } | undefined;
  /** show the scene we are in; `how`: fly to it, or just be there */
  const show = async (how: "fly" | "jump") => {
    const S = sceneOf(q, open), mine = ++turn;
    labels.classList.add("away");
    const L = await layout(S);
    if (mine !== turn) return;
    scene = S;
    hot = -1;
    tell();
    const c = countsOf(S, year);
    const flown = how === "fly" && !still;
    if (flown) {
      field.fly(L, from);
      field.counts(c, true);
    } else {
      field.place(L);
      field.settle(c);
    }
    from = undefined;
    field.mark(-1, held());
    // the old names fade first, the new ones come when most dots have landed
    window.clearTimeout(back);
    const swap = () => {
      if (mine !== turn) return;
      setLabels(L);
      back = window.setTimeout(() => labels.classList.remove("away"), flown ? 640 : 0);
    };
    if (flown) back = window.setTimeout(swap, 180);
    else swap();
  };
  let back = 0;
  const held = () => (open >= 0 && pick >= 0 ? q.groups[open].units.indexOf(pick) : -1);

  const figure = (c: Scene["cells"][number]) => {
    const s = scene.series;
    if (year > 2025) return signed((total(c.units, s, year) / c.v - 1) * 100, digits(s));
    const p = (c.v / scene.cells.reduce((a, x) => a + x.v, 0)) * 100;
    return p >= 1 ? `${Math.round(p)}%` : "<1%";
  };
  const setLabels = (L: Solved) => {
    labels.replaceChildren(
      ...scene.cells.map((c, i) => {
        const p = L.places[i], b = el("button", "lb") as HTMLButtonElement;
        b.type = "button";
        b.style.setProperty("--lb", `${SIZES[p.tag < 0 ? 3 : p.tag]}px`);
        b.style.left = `${p.x}px`;
        b.style.top = `${p.y}px`;
        if (p.tag < 0) b.classList.add("tiny");
        b.append(el("span", "nm", c.name), el("span", "pc"));
        b.addEventListener("click", () => choose(i));
        b.addEventListener("pointerenter", () => over(i));
        b.addEventListener("pointerleave", () => over(-1));
        b.addEventListener("focus", () => over(i));
        b.addEventListener("blur", () => over(-1));
        return b;
      }),
    );
    // a hidden name shown on hover must not stick out of the map
    for (const b of Array.from(labels.children) as HTMLElement[]) {
      const half = b.offsetWidth / 2;
      b.style.left = `${Math.min(W - half, Math.max(half, parseFloat(b.style.left)))}px`;
    }
    setFigures();
  };
  const setFigures = () => {
    if (!scene || labels.childElementCount !== scene.cells.length) return;
    const h = held();
    Array.from(labels.children).forEach((b, i) => {
      const c = scene.cells[i], t = figure(c);
      const pc = b.children[1] as HTMLElement;
      pc.textContent = open < 0 ? `${t} ›` : i === h ? `${t} ×` : t;
      b.classList.toggle("held", i === h);
      b.setAttribute("aria-label", `${c.name}${zh ? "，" : ", "}${year > 2025 ? (zh ? `${year} 年比 2025 年 ${t}` : `${t} by ${year}, against 2025`) : zh ? `占 ${t}` : `${t} of the total`}`);
      if (open >= 0) b.setAttribute("aria-pressed", String(i === h));
    });
  };
  const over = (i: number) => {
    if (i === hot || !scene) return;
    hot = i;
    field.mark(i, held());
    root.classList.toggle("lit", i >= 0 || held() >= 0);
    Array.from(labels.children).forEach((b, k) => b.classList.toggle("hot", k === i));
    Array.from(inside.querySelectorAll("li")).forEach((b, k) => b.classList.toggle("hot", k === i));
    if (i >= 0 && open < 0) warm(q, i);
    window.clearTimeout(pause);
    // a pass over the field does not set the figures running
    pause = window.setTimeout(tell, i < 0 ? 160 : 60);
  };
  let pause = 0;
  const cellAt = (e: PointerEvent | MouseEvent) => {
    const L = field.L;
    if (!L) return -1;
    const r = map.getBoundingClientRect();
    const a = Math.round((e.clientX - r.left) / L.g), b = Math.round((e.clientY - r.top) / L.g);
    return a < 0 || b < 0 || a >= L.gw || b >= L.gh ? -1 : L.hit[b * L.gw + a];
  };
  map.addEventListener("pointermove", (e) => {
    if ((e.target as Element).closest(".lb") || e.pointerType === "touch") return;
    const i = cellAt(e);
    map.style.cursor = i >= 0 ? "pointer" : "";
    over(i);
  });
  map.addEventListener("pointerleave", () => over(-1));
  map.addEventListener("click", (e) => {
    if ((e.target as Element).closest(".lb")) return;
    const i = cellAt(e);
    if (i >= 0) choose(i);
  });

  // ---------------------------------------------------------------- moving about
  const address = () => `#${q.id}${open >= 0 ? `-${q.groups[open].id}` : ""}${open >= 0 && pick >= 0 ? `-${M.counties[pick].id}` : ""}`;
  const note = (push: boolean) => {
    if (location.hash !== address()) history[push ? "pushState" : "replaceState"](null, "", address());
  };
  const choose = (i: number) => {
    if (open < 0) {
      const p = field.L?.places[i];
      from = p && { x: p.x, y: p.y };
      open = i;
      pick = -1;
      note(true);
      void show("fly");
      return sync("in");
    } else {
      const u = q.groups[open].units[i];
      pick = pick === u ? -1 : u;
      note(false);
      field.mark(hot, held());
      setFigures();
    }
    sync();
  };
  const ask4 = (qq: Question) => {
    if (qq === q && open < 0) return;
    q = qq;
    open = pick = -1;
    setYear(q.year, false);
    note(true);
    void show("fly");
    sync();
  };
  const up = () => {
    if (open < 0) return;
    open = pick = -1;
    note(true);
    void show("fly");
    sync("out");
    qbs.find((b) => b.dataset.q === q.id)?.focus({ preventScroll: true });
  };
  qbs.forEach((b) => {
    const qq = M.questions.find((x) => x.id === b.dataset.q)!;
    b.addEventListener("click", () => ask4(qq));
    b.addEventListener("pointerenter", () => warm(qq, -1));
    b.addEventListener("focus", () => warm(qq, -1));
  });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    if (!read.hidden) close();
    else if (open >= 0 && document.activeElement !== find) {
      if (pick >= 0) choose(q.groups[open].units.indexOf(pick));
      else up();
    }
  });

  // ---------------------------------------------------------------- the year
  let timer = 0;
  const setYear = (y: number, run = true) => {
    year = y;
    range.value = String(y);
    range.style.setProperty("--at", String((y - 2025) / 5));
    ticks.forEach((t) => t.classList.toggle("on", Number(t.dataset.tick) === y));
    if (run && scene) {
      field.counts(countsOf(scene, y));
      setFigures();
      sync("year");
    }
  };
  const stop = () => {
    window.clearInterval(timer);
    timer = 0;
    play.classList.remove("on");
  };
  play.addEventListener("click", () => {
    if (timer) return stop();
    if (year === 2030) setYear(2025);
    play.classList.add("on");
    const go = () => {
      if (year >= 2030) return stop();
      setYear(year + 1);
      if (year >= 2030) stop();
    };
    window.setTimeout(() => timer && go(), 350);
    timer = window.setInterval(go, 1500);
  });
  range.addEventListener("input", () => {
    stop();
    setYear(Number(range.value));
  });

  // ---------------------------------------------------------------- the words round the field
  const units = (n: number) => (zh ? `${n} 个县级单元` : `${n} county unit${n === 1 ? "" : "s"}`);
  let order: string[] = [];
  /** `how`: a level went in or out, or only the year or the choice changed */
  const sync = (how: "in" | "out" | "same" | "year" = "same") => {
    const g = open >= 0 ? q.groups[open] : null, s = q.series;
    const who = pick >= 0 ? [pick] : g?.units ?? every;
    const a = total(who, s, 2025), b = total(who, s, year);
    tally.textContent = zh
      ? `${year} 年 ${nf(b)} 名${year > 2025 ? `，比 2025 年${b < a ? "少" : "多"} ${nf(Math.abs(b - a))} 名（${signed((b / a - 1) * 100, 1)}）` : ""}`
      : `${year}: ${nf(b)}${year > 2025 ? `, ${nf(Math.abs(b - a))} ${b < a ? "fewer" : "more"} than in 2025 (${signed((b / a - 1) * 100, 1)})` : ""}`;
    const per = nf(sceneOf(q, open).per);
    key.textContent = zh
      ? `1 点 = ${per} ${people[s]}。${year > 2025 ? "淡点是比 2025 年少掉的，百分数是变化。" : "百分数是占比。"}`
      : `1 dot = ${per} ${people[s]}. ${year > 2025 ? "Faint dots are gone since 2025; percentages are changes." : "Percentages are shares."}`;
    if (how !== "year") {
      qbs.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.q === q.id)));
      level(g, how);
    }
    if (g) panel(g, how === "in");
    if (!g) glow($("[data-glow]"), qbs.find((x) => x.dataset.q === q.id)!);
    tell();
    pileUp();
  };

  /**
   * Going in, the chosen question leaves the list for the head of the page and the list makes room
   * for the units; going back, it returns to its row. The two rows of words are one thing moving.
   */
  const level = (g: Question["groups"][number] | null, how: string) => {
    const row = qbs.find((x) => x.dataset.q === q.id)!;
    const spot = (e: Element) => e.getBoundingClientRect();
    const words = (e: Element) => Array.from(e.querySelectorAll<HTMLElement>(".qn, .qt"));
    const before = how === "in" ? words(row).map(spot) : how === "out" ? words(here).map(spot) : [];
    const leaving = how === "in" ? qlist : how === "out" ? inside : null;
    if (leaving && !still && !leaving.hidden) {
      const ghost = leaving.cloneNode(true) as HTMLElement;
      ghost.removeAttribute("data-inside");
      ghost.removeAttribute("data-qlist");
      ghost.setAttribute("aria-hidden", "true");
      ghost.inert = true;
      ghost.classList.add("going");
      const top = leaving.querySelector("ul")?.scrollTop ?? 0;
      leaving.after(ghost);
      const list = ghost.querySelector("ul");
      if (list) list.scrollTop = top;
      if (how === "in") ghost.querySelector('[aria-pressed="true"]')?.setAttribute("style", "visibility:hidden");
      ghost.animate([{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: `${how === "in" ? -14 : 14}px 0` }], { duration: 190, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" }).finished.then(() => ghost.remove());
    }
    qlist.hidden = !!g;
    inside.hidden = !g;
    lead.classList.toggle("visually-hidden", !!g);
    here.hidden = !g;
    if (g) {
      const bk = el("button", "back") as HTMLButtonElement;
      bk.type = "button";
      bk.setAttribute("aria-label", zh ? `回到全部问题；现在的问题是：${q.label}` : `Back to all questions; this one is: ${q.label}`);
      const back = el("span", "ar");
      back.innerHTML = arrow({ dir: "left" });
      bk.append(back);
      if (q.no) bk.append(el("span", "qn", String(q.no)));
      bk.append(el("span", "qt", q.label));
      bk.addEventListener("click", up);
      here.replaceChildren(bk);
    }
    if (how === "in") {
      move(here.querySelector(".ar")!, [{ opacity: 0, translate: "12px 0" }, { opacity: 1, translate: "0 0" }], 520, 160);
    } else if (how === "out") {
      move(lead, [{ opacity: 0, translate: "0 8px" }, { opacity: 1, translate: "0 0" }], 520, 90);
      qbs.filter((x) => x !== row).forEach((x, i) => move(x, [{ opacity: 0, translate: "-14px 0" }, { opacity: 1, translate: "0 0" }], 460, 70 + i * 26));
    }
    // the question's number and words, from where they were to where they are now
    words(how === "in" ? here : row).forEach((e, i) => {
      const f = before[i], t = spot(e);
      if (!f || !t.width) return;
      e.style.transformOrigin = "0 0";
      move(e, [{ transform: `translate(${f.left - t.left}px, ${f.top - t.top}px) scale(${f.height / t.height})` }, { transform: "none" }], 560);
    });
  };

  /** the opened group: its units, each with a dot as large as its share */
  const panel = (g: Question["groups"][number], arriving: boolean) => {
    const s = q.series, all = total(g.units, s, 2025), id = `${q.id}:${g.id}:${s}`;
    const most = Math.max(...g.units.map((u) => M.counties[u][s].y2025));
    if (inside.dataset.of !== id) {
      const head = el("div", "ih");
      head.append(el("p", "it", g.label), el("p", "is", `${units(g.units.length)} · ${zh ? "占全省 " : ""}${((all / total(every, s, 2025)) * 100).toFixed(1)}%${zh ? "" : " of the province"}`));
      const ul = el("ul"), plate = el("i", "glow");
      ul.setAttribute("role", "list");
      plate.setAttribute("aria-hidden", "true");
      ul.append(
        ...g.units.map((u, i) => {
          const c = M.counties[u], li = el("li"), b = el("button", "row") as HTMLButtonElement, d = el("span", "ud");
          b.type = "button";
          d.style.setProperty("--d", `${(4 + 14 * Math.sqrt(c[s].y2025 / most)).toFixed(1)}px`);
          b.append(d, el("span", "un", c.name));
          if (!q.cities) b.append(el("span", "uc", M.cities[c.city!].name));
          b.append(el("span", "up"));
          b.addEventListener("click", () => choose(i));
          b.addEventListener("pointerenter", () => over(i));
          b.addEventListener("pointerleave", () => over(-1));
          b.addEventListener("focus", () => over(i));
          b.addEventListener("blur", () => over(-1));
          li.append(b);
          return li;
        }),
      );
      const box = el("div", "scroll");
      box.append(plate, ul);
      inside.replaceChildren(head, box);
      inside.dataset.of = id;
      // the edges fade only where there is more to see
      const edge = () => {
        box.classList.toggle("up", box.scrollTop > 4);
        box.classList.toggle("down", box.scrollTop + box.clientHeight < box.scrollHeight - 4);
      };
      box.addEventListener("scroll", edge, { passive: true });
      edge();
    }
    const rows = Array.from(inside.querySelectorAll<HTMLElement>("li .row"));
    rows.forEach((b, i) => {
      const u = g.units[i], c = M.counties[u], v = c[s].y2025;
      b.setAttribute("aria-pressed", String(u === pick));
      b.querySelector(".up")!.textContent = year > 2025 ? signed((at(c, s, year) / v - 1) * 100, digits(s)) : v / all >= 0.01 ? `${Math.round((v / all) * 100)}%` : "<1%";
    });
    if (arriving) {
      move(inside.querySelector(".ih")!, [{ opacity: 0, translate: "0 10px" }, { opacity: 1, translate: "0 0" }], 520, 110);
      rows.slice(0, 16).forEach((b, i) => move(b, [{ opacity: 0, translate: "18px 0" }, { opacity: 1, translate: "0 0" }], 520, 150 + i * 22));
    }
    const k = g.units.indexOf(pick), chosen = rows[k] ?? null;
    glow(inside.querySelector<HTMLElement>(".glow")!, chosen);
    // a unit chosen on the field comes into view in the list
    const box = inside.querySelector<HTMLElement>(".scroll")!;
    if (chosen && (chosen.offsetTop < box.scrollTop || chosen.offsetTop + chosen.offsetHeight > box.scrollTop + box.clientHeight))
      box.scrollTo({ top: chosen.offsetTop - box.clientHeight / 2, behavior: still ? "auto" : "smooth" });
  };

  // ---------------------------------------------------------------- the reading at the foot of the column
  const rName = el("p", "on"), rBig = el("p", "ob"), rLine = el("p", "od"), rGo = el("a", "go") as HTMLAnchorElement;
  const rStrip = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  rStrip.setAttribute("viewBox", "0 0 200 14");
  rStrip.setAttribute("class", "strip");
  rStrip.setAttribute("aria-hidden", "true");
  reading.append(rName, rBig, rStrip, rLine, rGo);
  let told = "", run = 0, was: [number, number] = [0, 0];
  /** what the pointer is on, else what is chosen, else the whole: its numbers, 2025 to 2030 */
  const tell = () => {
    const s = q.series, g = open >= 0 ? q.groups[open] : null;
    const cell = hot >= 0 && scene ? scene.cells[hot] : undefined;
    const us = cell?.units ?? (pick >= 0 ? [pick] : g?.units ?? every);
    const name = cell?.name ?? (pick >= 0 ? M.counties[pick].name : g?.label ?? (zh ? "全省" : "The whole province"));
    const city = q.cities && open >= 0 && !cell && pick < 0 ? M.cities[open] : null;
    const unit = us.length === 1 ? M.counties[us[0]] : city;
    const id = `${s}:${us.join()}`;
    rGo.textContent = !unit ? "" : zh ? `读${unit.name}` : `Read ${unit.name}`;
    if (unit) rGo.insertAdjacentHTML("beforeend", arrow());
    if (unit) rGo.href = `#unit-${unit.id}`;
    // the link keeps its room, so the column never changes height
    rGo.classList.toggle("none", !unit || (hot >= 0 && us[0] !== pick));
    if (id === told) return;
    told = id;
    const to: [number, number] = [total(us, s, 2025), total(us, s, 2030)], from2 = was;
    if (rName.textContent !== name) {
      rName.textContent = name;
      rName.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: still ? 0 : 220 });
    }
    const paint = (a: number, b: number) => {
      const ch = (b / a - 1) * 100;
      rBig.textContent = signed(ch, 1);
      rStrip.innerHTML = strip(ch);
      rLine.textContent = `${short[s]} ${nf(a)} → ${nf(b)}${zh ? "（2025→2030）" : " (2025→2030)"}`;
    };
    cancelAnimationFrame(run);
    if (still || !from2[0]) paint(...to);
    else {
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - t0) / 420), e = 1 - (1 - t) ** 4;
        // sizes run on a ratio, so a city and a county both arrive smoothly
        was = [from2[0] * (to[0] / from2[0]) ** e, from2[1] * (to[1] / from2[1]) ** e];
        paint(...was);
        if (t < 1) run = requestAnimationFrame(tick);
        else paint(...(was = to));
      };
      run = requestAnimationFrame(tick);
    }
    was = to;
  };

  // ---------------------------------------------------------------- the cards
  const byKey = new Map(cards.map((c) => [c.dataset.u!, c]));
  const unitOf = (k: string) => (k[0] === "t" ? M.cities : M.counties)[Number(k.slice(1))];
  let filled: Series | "" = "", dealt = "";
  const pileUp = () => {
    const s = q.series, g = open >= 0 ? q.groups[open] : null, term = find.value.trim().toLowerCase();
    if (filled !== s) {
      filled = s;
      for (const [k, li] of byKey) {
        const u = unitOf(k)[s], ch = (u.base[4] / u.y2025 - 1) * 100;
        li.querySelector("[data-big]")!.textContent = signed(ch, 1);
        li.querySelector("[data-bn]")!.textContent = `${nf(u.y2025)} → ${nf(u.base[4])}`;
        li.querySelector("[data-strip]")!.innerHTML = strip(ch);
      }
    }
    // cities in the order of their size; county units by what the question asks about
    const measure = (i: number) => (q.id === "q3" ? M.counties[i].primary.decomp[1] : q.cities ? -M.counties[i][s].y2025 : M.counties[i][s].base[4] / M.counties[i][s].y2025);
    const sort = (us: number[]) => [...us].sort((x, y) => (x === pick ? -1 : y === pick ? 1 : measure(x) - measure(y))).map((i) => `c${i}`);
    if (term) order = [...byKey].filter(([, li]) => li.dataset.search!.includes(term)).map(([k]) => k);
    else if (g) order = sort(g.units);
    else if (q.cities) order = M.cities.map((_, i) => i).sort((x, y) => M.cities[y][s].y2025 - M.cities[x][s].y2025).map((i) => `t${i}`);
    else order = sort(every);
    const want = new Set(order);
    for (const [k, li] of byKey) {
      li.hidden = !want.has(k);
      li.classList.toggle("held", k === `c${pick}`);
    }
    let prev: Element | null = null;
    for (const k of order) {
      const li = byKey.get(k)!;
      if (prev ? prev.nextElementSibling !== li : pile.firstElementChild !== li) prev ? prev.after(li) : pile.prepend(li);
      prev = li;
    }
    empty.hidden = order.length > 0;
    // a new set of cards comes in one after another
    const now = order.join();
    if (dealt && dealt !== now) order.slice(0, 12).forEach((k, i) => move(byKey.get(k)!, [{ opacity: 0, translate: "0 10px" }, { opacity: 1, translate: "0 0" }], 420, i * 20));
    dealt = now;
    const n = order.length;
    crumbNo.textContent = String(q.no || "");
    crumbNo.hidden = !!term || !q.no;
    crumb.textContent = term ? (zh ? `“${find.value.trim()}”：${units(n)}` : `“${find.value.trim()}”: ${units(n)}`) : `${g?.label ?? q.label} · ${!g && q.cities ? (zh ? `${n} 座城市` : `${n} cities`) : units(n)}`.replace("？ ·", "？").replace("? ·", "?");
    const said = pick >= 0 ? (zh ? `${M.counties[pick].name}和同组的 ${n - 1} 个单元` : `${M.counties[pick].name} and ${n - 1} more in its group`) : g ? (zh ? `${g.label}${q.cities ? "有 " : "："}${units(n)}` : `${units(n)}: ${g.label}`) : q.cities ? (zh ? `${n} 座城市都在下面` : `All ${n} cities are below`) : zh ? `${units(n)}都在下面` : `All ${units(n)} are below`;
    if (pillText.textContent !== said) {
      pillText.textContent = said;
      if (pill.classList.contains("on")) pillText.animate([{ opacity: 0 }, { opacity: 1 }], { duration: still ? 0 : 260 });
    }
  };
  find.addEventListener("input", pileUp);
  $$<HTMLButtonElement>("[data-as]").forEach((b, _, all) =>
    b.addEventListener("click", () => {
      all.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      pile.dataset.as = b.dataset.as;
    }),
  );
  // The pill floats at the foot of the window once the years are clear of it, and is gone when the
  // cards it points to have come up.
  const years = $("[data-years]"), bar = document.getElementById("cards")!;
  let due = 0;
  const float = () => {
    due = 0;
    const on = !main.hidden && !panes[0].hidden && years.getBoundingClientRect().bottom < innerHeight - 66 && bar.getBoundingClientRect().top > innerHeight * 0.42;
    pill.classList.toggle("on", on);
    pill.tabIndex = on ? 0 : -1;
  };
  const floatSoon = () => void (due ||= requestAnimationFrame(float));
  addEventListener("scroll", floatSoon, { passive: true });
  addEventListener("resize", floatSoon);
  pill.addEventListener("click", (e) => {
    e.preventDefault();
    bar.scrollIntoView({ behavior: still ? "auto" : "smooth" });
  });

  // ---------------------------------------------------------------- reading one unit
  let scrolled = 0;
  const flip = (go: () => void) => {
    // the browser's own cross-fade where it has one
    const d = document as Document & { startViewTransition?: (f: () => void) => { finished: Promise<void> } };
    if (d.startViewTransition && !still) d.startViewTransition(go);
    else go();
  };
  const readKey = (k: string) => {
    const seq = order.includes(k) ? order : k[0] === "t" ? M.cities.map((_, i) => `t${i}`) : every.map((i) => `c${i}`);
    const i = seq.indexOf(k), n = seq.length;
    const lit = { q0: "residents", q1: "primary", q2: "place", q3: "source", q4: "junior" }[q.id]!;
    const first = read.hidden;
    if (first) scrolled = scrollY;
    flip(() => {
      readUnit(read, M, k, lit, {
        from: open >= 0 ? q.groups[open].label : q.label,
        at: `${i + 1} / ${n}`,
        prev: `#unit-${unitOf(seq[(i + n - 1) % n]).id}`,
        next: `#unit-${unitOf(seq[(i + 1) % n]).id}`,
        close,
      });
      main.hidden = true;
      read.hidden = false;
      scrollTo({ top: Math.max(0, root.getBoundingClientRect().top + scrollY - 60), behavior: "instant" });
      read.focus({ preventScroll: true });
    });
  };
  const leave = () => {
    if (read.hidden) return;
    flip(() => {
      read.hidden = true;
      main.hidden = false;
      resize();
      scrollTo({ top: scrolled, behavior: "instant" });
    });
  };
  const close = () => {
    history.pushState(null, "", address());
    leave();
  };

  // ---------------------------------------------------------------- the address
  /** go where the address says; true if the field has to change */
  const follow = (): boolean => {
    const h = decodeURIComponent(location.hash.slice(1));
    const u = h.match(/^unit-(.+)$/)?.[1];
    if (u) {
      const c = M.counties.findIndex((x) => x.id === u), t = M.cities.findIndex((x) => x.id === u);
      if (c >= 0 || t >= 0) readKey(c >= 0 ? `c${c}` : `t${t}`);
      return false;
    }
    leave();
    const qq = M.questions.find((x) => h === x.id || h.startsWith(`${x.id}-`));
    if (!qq) return false;
    const rest = h.slice(qq.id.length + 1);
    const g = [...qq.groups].sort((a, b) => b.id.length - a.id.length).find((x) => rest === x.id || rest.startsWith(`${x.id}-`));
    const o = g ? qq.groups.indexOf(g) : -1;
    const p = g ? M.counties.findIndex((x) => x.id === rest.slice(g.id.length + 1)) : -1;
    if (qq === q && o === open && p === pick) return false;
    if (qq !== q) setYear(qq.year, false);
    q = qq;
    open = o;
    pick = p;
    return true;
  };
  addEventListener("popstate", () => {
    const wasOpen = open >= 0;
    if (follow()) {
      void show("fly");
      sync(open >= 0 === wasOpen ? "same" : wasOpen ? "out" : "in");
    }
    floatSoon();
  });

  // ---------------------------------------------------------------- the other views (Geography & Compare), sizes, colours
  let activeWay = "map";
  let geoCtrl: GeoController | null = null;
  let cmpCtrl: CompareController | null = null;
  const morph = new MorphBridge();
  const openUnitFromView = (k: string) => {
    const u = unitOf(k);
    history.pushState(null, "", `#unit-${u.id}`);
    readKey(k);
  };
  const ensureGeo = () => {
    if (!geoCtrl) {
      geoCtrl = initGeoMap($("[data-pane='geo']"), M, { onSelectUnit: openUnitFromView });
    }
    return geoCtrl;
  };
  const ensureCompare = () => {
    if (!cmpCtrl) {
      cmpCtrl = initCompareStudio($("[data-pane='compare']"), M, { onSelectUnit: openUnitFromView });
    }
    return cmpCtrl;
  };
  const snapshotOf = (way: string): DotCloud => {
    if (way === "map") return field.snapshotViewportDots();
    if (way === "geo") return ensureGeo().snapshotViewportDots();
    return ensureCompare().snapshotViewportDots();
  };
  const revealView = (way: string, animateChrome: boolean) => {
    if (way === "map") {
      field.setHidden(false);
      labels.classList.remove("away");
    } else if (way === "geo") {
      ensureGeo().revealCanvas(animateChrome);
    } else {
      ensureCompare().revealCanvas(animateChrome);
    }
  };
  const setLeadForWay = (way: string) => {
    const mapText = lead.dataset.leadMap ?? lead.textContent ?? "";
    const next = way === "geo" ? lead.dataset.leadGeo : way === "compare" ? lead.dataset.leadCompare : mapText;
    if (next && lead.textContent !== next) {
      lead.textContent = next;
      move(lead, [{ opacity: 0.25, translate: "0 4px" }, { opacity: 1, translate: "0 0" }], 340);
    }
    if (way !== "map") {
      here.hidden = true;
      lead.hidden = false;
    } else if (open >= 0) {
      here.hidden = false;
      lead.hidden = true;
    }
  };
  const switchWay = (way: string, animate = true) => {
    if (way === activeWay && !panes.find((p) => p.dataset.pane === way)?.hidden) return;
    const prevWay = activeWay;
    const fromDots = animate && !still ? snapshotOf(prevWay) : null;
    morph.cancel();

    activeWay = way;
    wayBtns.forEach((x) => x.setAttribute("aria-selected", String(x.dataset.way === way)));
    panes.forEach((p) => (p.hidden = p.dataset.pane !== way));
    slide();
    setLeadForWay(way);

    // Prepare destination layout synchronously so we can snapshot exact target viewport dot positions
    if (way === "map") {
      resize();
      if (fromDots?.x.length) {
        field.setHidden(true);
        labels.classList.add("away");
      }
    } else if (way === "geo") {
      ensureGeo().prepareForMorph();
    } else if (way === "compare") {
      ensureCompare().prepareForMorph();
    }

    if (fromDots?.x.length) {
      requestAnimationFrame(() => {
        if (activeWay !== way) return;
        const toDots = snapshotOf(way);
        const isSplit = prevWay === "compare" || way === "compare";
        const flew = morph.fly(fromDots, toDots, {
          split: isSplit,
          duration: 1050,
          onReveal: () => {
            if (activeWay === way) revealView(way, true);
          },
          onDone: () => {
            if (activeWay === way) revealView(way, false);
          },
        });
        if (!flew) revealView(way, true);
      });
    } else {
      revealView(way, false);
    }
    floatSoon();
  };
  wayBtns.forEach((b) => b.addEventListener("click", () => switchWay(b.dataset.way!, true)));
  /** the switch's dark plate slides under the chosen word */
  const slide = () => {
    const b = wayBtns.find((x) => x.getAttribute("aria-selected") === "true")!;
    knob.style.width = `${b.offsetWidth}px`;
    knob.style.translate = `${b.offsetLeft}px 0`;
  };
  const colours = () => {
    const cs = getComputedStyle(root);
    const c = (n: string) => rgb(cs.getPropertyValue(n));
    field.colours(c("--dot-ink"), c("--dot-hue"), c("--dot-new"), Number(cs.getPropertyValue("--dot-ghost")) || 0.2);
    geoCtrl?.refreshTheme();
    cmpCtrl?.refreshTheme();
  };
  const resize = () => {
    slide();
    if (activeWay === "geo") {
      geoCtrl?.resize();
      return;
    }
    if (activeWay === "compare") {
      cmpCtrl?.resize();
      return;
    }
    const r = map.getBoundingClientRect();
    const w = Math.round(r.width), h = Math.round(r.height);
    if (w < 40 || (w === W && h === H)) return;
    W = w;
    H = h;
    kept.clear();
    field.size(W, H);
    void show("jump").then(() => {
      root.dataset.ready = "";
      floatSoon();
      // have the neighbours ready once the page is quiet
      const idle = (window as Window & { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 400));
      idle(() => M.questions.forEach((x) => warm(x, -1)));
    });
    sync();
  };
  let rt = 0;
  new ResizeObserver(() => {
    window.clearTimeout(rt);
    rt = window.setTimeout(resize, 120);
  }).observe(root);
  new MutationObserver(colours).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });

  // without the script #unit-… is the card; with it, the page made for it, so the browser must not jump
  for (const c of cards) c.removeAttribute("id");
  colours();
  setYear(q.year, false);
  const initHash = decodeURIComponent(location.hash.slice(1));
  follow();
  const start = () => {
    resize();
    sync();
    if (initHash === "geo") switchWay("geo", false);
    else if (initHash === "compare") switchWay("compare", false);
  };
  // the labels are measured in the page's own fonts
  if (document.fonts?.status === "loaded") start();
  else void document.fonts.ready.then(start);
}
