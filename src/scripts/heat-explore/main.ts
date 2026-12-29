/**
 * The cooling study's explore page (views/HeatExplore.astro): which question, group, part and block
 * is being looked at, the same in the address, the panel, the names on the field, the reading and
 * the plates under it. The field itself is field.ts, the places in it layout.ts.
 */
import { CLIMS, ESTIMATES, SORTS, TYPES, model, type Group, type Reading } from "../../data/explore/heat";
import { WARM, heatColor, signed } from "../../lib/heat-scale";
import type { Lang } from "../../i18n/ui";
import { rgb } from "../gl";
import { Field, type Pad } from "./field";
import { N } from "./glsl";
import { field as fieldOf, plan as planOf, type Layout, type Room } from "./layout";

interface State {
  plan: boolean;
  q: number;
  g: Group | null;
  p: Group | null;
  b: number | null;
}
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const ICON = (d: string) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const SPRING = "linear(0, 0.055, 0.182, 0.337, 0.491, 0.63, 0.745, 0.837, 0.904, 0.953, 0.984, 1.004, 1.015, 1.019, 1.02, 1.018, 1.015, 1.012, 1.009, 1.007, 1.004, 1.003, 1.002, 1.001, 1)";
const BACK = ICON("M13 8H3M7 4 3 8l4 4"), CLOSE = ICON("m4.5 4.5 7 7m0-7-7 7"), PREV = ICON("M10 3.5 5.5 8l4.5 4.5"), NEXT = ICON("M6 3.5 10.5 8 6 12.5");

export async function initHeatExplore(root: HTMLElement) {
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const stage = $("[data-stage]"), canvas = $<HTMLCanvasElement>("[data-canvas]"), tags = $("[data-tags]"), tip = $("[data-tip]");
  const panel = $("[data-panel]"), qs = $("[data-qs]"), inside = $("[data-inside]"), key = $("[data-key]"), read = $("[data-read]"), live = $("[data-live]"), ways = $("[data-ways]"), knob = $("[data-knob]"), glow = $("[data-glow]"), float = $("[data-float]");
  const lang = (document.documentElement.lang.startsWith("zh") ? "zh" : "en") as Lang, zh = lang === "zh";
  const m = model(lang), nf = (x: number) => x.toLocaleString(zh ? "zh-CN" : "en-US");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  /** from where something was to where it now is, on the page's one spring */
  const move = (e: Element | null | undefined, frames: Keyframe[], duration = 460, delay = 0) => {
    if (!e || still.matches) return;
    try {
      e.animate(frames, { duration, delay, easing: SPRING, fill: "backwards" });
    } catch {
      e.animate(frames, { duration, delay, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)", fill: "backwards" });
    }
  };
  /** a plate or a knob that slides to what is chosen; the first time it is simply there */
  const slide = (g: HTMLElement, to: HTMLElement | null, across = false) => {
    if (!to || !to.offsetWidth) return void (g.style.opacity = "0");
    const fresh = g.style.opacity !== "1";
    if (fresh) g.style.transition = "none";
    g.style.translate = across ? `${to.offsetLeft}px 0` : `0 ${to.offsetTop}px`;
    if (across) g.style.width = `${to.offsetWidth}px`;
    else g.style.height = `${to.offsetHeight}px`;
    if (fresh) void g.offsetWidth;
    g.style.transition = "";
    g.style.opacity = "1";
  };

  let F: Field | null = null;
  const colours = () => {
    const s = getComputedStyle(root), c = (n: string) => rgb(s.getPropertyValue(n));
    return { paper: c("--bg-1"), ink: c("--fg-1"), night: document.documentElement.dataset.mode === "dark" };
  };
  let look = colours();
  try {
    F = await Field.make(canvas, () => look);
  } catch (e) {
    console.error(e);
  }
  if (!F) return void delete root.dataset.live;
  const field = F;
  root.dataset.live = "";
  read.hidden = false;

  const S: State = { plan: false, q: 0, g: null, p: null, b: null };
  let L: Layout, narrow = innerWidth < 900, hoverG = -1, hoverP = -1, hoverB = -1;

  // ---------------------------------------------------------------- the address
  const hash = () => (S.plan ? "#plan" : `#${m.questions[S.q].id}${S.g ? `-${S.g.id}` : ""}${S.p ? `-${S.p.id}` : ""}${S.b != null && S.p ? `.${S.p.blocks.indexOf(S.b) + 1}` : ""}`);
  const fromHash = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    Object.assign(S, { plan: h === "plan", q: 0, g: null, p: null, b: null });
    const [path, nth] = h.split(".");
    m.questions.forEach((q, i) => {
      if (path === q.id) S.q = i;
      for (const g of q.groups) {
        if (path === `${q.id}-${g.id}`) [S.q, S.g] = [i, g];
        for (const p of g.children) if (path === `${q.id}-${g.id}-${p.id}`) [S.q, S.g, S.p] = [i, g, p];
      }
    });
    if (nth && S.p) S.b = S.p.blocks[Number(nth) - 1] ?? null;
  };
  /** go somewhere; a step from block to block replaces the address, everything else can be gone back from */
  const go = (to: Partial<State>, replace = false) => {
    Object.assign(S, to);
    hoverG = hoverP = hoverB = -1;
    history[replace ? "replaceState" : "pushState"](null, "", hash());
    show();
  };
  const up = () => {
    if (S.b != null) go({ b: null });
    else if (S.p) go({ p: null });
    else if (S.g) go({ g: null });
    else if (S.plan) go({ plan: false });
  };

  // ---------------------------------------------------------------- the field
  let W = 0, H = 0;
  /** what of the stage the panel, the names and the scale need for themselves */
  const pad = (): Pad => {
    if (narrow) return S.plan ? [40, 14, 44, 14] : [26, 16, 12 + low(), 16];
    const p = panel.getBoundingClientRect(), margin = p.left - stage.getBoundingClientRect().left, left = margin + p.width;
    return S.plan ? [66, margin, 56, left + (W < 1200 ? 84 : 150)] : [30, Math.max(28, margin * 0.7), 54 + low(), left + 40];
  };
  /** how tall the names under the towns are */
  const low = () => Math.max(...(S.g?.children.length ? S.g.children : m.questions[S.q].groups).map((g) => tagSize(g)[1]));
  const tagOf = (cls: string, text: string, small?: string) => {
    const t = el(/^(under|bed)/.test(cls) ? "button" : "div", `tg ${cls}`);
    if (t instanceof HTMLButtonElement) t.type = "button";
    if (text) t.append(el("b", "", text));
    if (small) t.append(el("small", "", small));
    return t;
  };
  const sizes = new Map<string, [number, number]>();
  const tagSize = (g: Group): [number, number] => {
    const k = `${g.short}|${g.tag}|${narrow}`;
    if (!sizes.has(k)) {
      const t = tagOf("under", g.short, g.tag);
      tags.append(t);
      sizes.set(k, [t.offsetWidth + 10, t.offsetHeight + 6]);
      t.remove();
    }
    return sizes.get(k)!;
  };
  let shown: { e: HTMLElement; id: string; at: [number, number, number]; cls: string }[] = [];
  let pin: HTMLElement | null = null, tagTimer = 0, layoutKey = "";
  const hovers = (e: HTMLElement, on: () => void) => {
    const off = () => {
      hoverG = hoverP = hoverB = -1;
      tone();
    };
    const over = () => {
      on();
      tone();
    };
    e.addEventListener("pointerenter", (v) => v.pointerType !== "touch" && over());
    e.addEventListener("pointerleave", off);
    e.addEventListener("focus", () => e.matches(":focus-visible") && over());
    e.addEventListener("blur", off);
  };
  /** the names of this layout, in place of the last one's */
  const names = () => {
    const old = shown, jump = still.matches, q = m.questions[S.q], open = S.g;
    old.forEach(({ e }) => {
      e.classList.remove("in");
      e.inert = true;
      window.setTimeout(() => e.remove(), jump ? 0 : 200);
    });
    shown = L.spots.map((s) => {
      const e = tagOf(s.cls + (s.text === "" ? " none" : ""), s.text ?? "", s.small);
      if (s.cls.startsWith("under")) {
        if (!open) {
          const k = q.groups.findIndex((g) => g.id === s.id);
          e.addEventListener("click", () => go({ g: q.groups[k], p: null, b: null }));
          hovers(e, () => (hoverG = k));
        } else if (s.id !== open.id) {
          const k = open.children.findIndex((p) => `${open.id}-${p.id}` === s.id);
          e.addEventListener("click", () => go({ p: S.p === open.children[k] && S.b == null ? null : open.children[k], b: null }));
          hovers(e, () => (hoverP = k));
        }
      } else if (s.cls.startsWith("bed")) {
        const t = TYPES.findIndex((x) => s.id.startsWith(`${x.id}-`)), c = CLIMS.findIndex((x) => s.id === `${TYPES[t].id}-${x.id}`);
        const g = m.questions[0].groups[t], p = g.children.find((x) => x.at === c);
        e.setAttribute("aria-label", `${TYPES[t].name[lang]}, ${CLIMS[c].name[lang]}: ${s.text ? `${s.text} K` : (p?.tag ?? "")}`);
        if (p) e.addEventListener("click", () => go({ plan: false, q: 0, g, p, b: null }));
        hovers(e, () => ([hoverG, hoverP] = [t, c]));
      }
      tags.append(e);
      return { e, id: s.id, at: s.at, cls: s.cls };
    });
    window.clearTimeout(tagTimer);
    tagTimer = window.setTimeout(() => shown.forEach(({ e }) => e.classList.add("in")), jump || !old.length ? 0 : 420);
  };
  /** puts every name where its place is on the screen now */
  const place = () => {
    const put = (e: HTMLElement, x: number, y: number, ax: string, ay: string) => (e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${ax}, ${ay})`);
    if (S.plan) {
      const a = field.project([0, 0, 0]), b = field.project([1, 0, 1]);
      if (a && b) {
        const u = Math.abs(b.x - a.x);
        const set = (n: string, v: number) => tags.style.setProperty(n, `${v.toFixed(1)}px`);
        set("--bed-w", u * (narrow ? 6 : 8));
        set("--bed-h", u * (narrow ? 9 : 7));
        set("--col-w", u * (narrow ? 7 : 8.8));
        set("--bed-f", Math.max(11, Math.min(17, u * 1.25)));
      }
    }
    for (const { e, at, cls } of shown) {
      const s = field.project(at);
      if (!s) continue;
      if (cls.startsWith("under")) put(e, s.x, s.y, "-50%", "0px");
      else if (cls === "col") put(e, s.x, s.y - 8, "-50%", "-100%");
      else if (cls === "lane") put(e, s.x, s.y - 3, "0px", "-100%");
      else if (cls === "rowname") put(e, s.x - 12, s.y, "-100%", "-50%");
      else put(e, s.x, s.y, "0px", "0px");
    }
    if (pin && S.b != null) {
      const s = field.head(S.b, true);
      if (s) put(pin, s.x, s.y - 10, "-50%", "-100%");
    }
  };
  /** what is in view stays clear, the rest steps back */
  const tone = (jump = still.matches) => {
    const q = m.questions[S.q], g = S.g ? q.groups.indexOf(S.g) : -1, p = S.g && S.p ? S.g.children.indexOf(S.p) : -1;
    const clear = (b: number) => {
      if (S.plan) return hoverG < 0 || (L.group[b] === hoverG && L.part[b] === hoverP);
      if (!S.g) return hoverG < 0 || L.group[b] === hoverG;
      if (L.group[b] !== g) return false;
      if (hoverP >= 0) return L.part[b] === hoverP;
      return p < 0 || L.part[b] === p;
    };
    const far = new Uint8Array(N * N);
    if (!S.plan && (S.g || hoverG >= 0)) {
      far.fill(1);
      const R = 3;
      const light = (i: number, j: number) => {
        for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= R * R + 1) far[(j + y) * N + i + x] = 0;
      };
      ESTIMATES.forEach((_, b) => clear(b) && light(L.cell[b * 2], L.cell[b * 2 + 1]));
      if (S.g ? p < 0 || !S.p!.blocks.length : q.groups[hoverG].empty) L.empty.forEach(([i, j]) => light(i, j));
    }
    const mark = hoverB >= 0 ? hoverB : (S.b ?? -1);
    field.tone((b) => (!clear(b) ? 1 : S.b != null && b !== S.b && b !== hoverB ? 0.5 : 0), (b) => !S.plan && !!S.g && L.group[b] === g && (p < 0 || L.part[b] === p), mark, (c) => far[c] === 1, jump);
    shown.forEach(({ e, id, cls }) => {
      if (!cls.startsWith("under")) return;
      let quiet = false;
      if (!S.g) quiet = hoverG >= 0 && q.groups[hoverG].id !== id;
      else {
        const k = hoverP >= 0 ? hoverP : p;
        quiet = k >= 0 && `${S.g.id}-${S.g.children[k].id}` !== id;
      }
      e.classList.toggle("quiet", quiet);
      // with one part in view the others' names would only be in the way
      e.classList.toggle("away", quiet && !!S.p);
    });
    reading();
    kick();
  };

  const arrange = (jump: boolean) => {
    const P = pad(), tight = !narrow && W < 1200;
    root.toggleAttribute("data-tight", tight);
    const room: Room = { w: W - P[1] - P[3], h: H - P[0] - P[2] + low(), tag: tagSize };
    L = S.plan
      ? planOf(narrow, { types: TYPES.map((t) => (tight ? (t.short ?? t.name) : t.name)[lang]), tight, clims: CLIMS.map((c) => c.name[lang]), codes: CLIMS.map((c) => c.code), pooled: m.plan.pooled }, (v) => (v == null ? "" : signed(v)))
      : fieldOf(m.questions[S.q], room, S.g, S.p, S.b);
    // names stay while only the camera moves
    const k = [S.plan, S.q, S.g?.id, W, H].join();
    if (k !== layoutKey) names();
    else shown.forEach((x, i) => (x.at = L.spots[i].at));
    layoutKey = k;
    field.arrange(L, P, jump);
    flying = !jump;
    pin?.remove();
    pin = null;
    if (S.b != null) {
      pin = tagOf("pin in", "", `${signed(ESTIMATES[S.b].d)} K`);
      tags.append(pin);
    }
  };

  // ---------------------------------------------------------------- the panel
  /** a group's own difference as a small block: standing and warm, or sunk and cool, as on the field */
  const diff = (g: Group) => (/\sK$/.test(g.tag) ? Number(g.tag.slice(0, -2).replace("\u2212", "-")) : NaN);
  const cube = (g: Group) => {
    const s = el("span", "cube"), d = diff(g);
    if (Number.isNaN(d)) return s;
    const c = heatColor(-d * WARM), sunk = d > 0;
    s.innerHTML = sunk
      ? `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 4.5 15 8.5 8 12.5 1 8.5z" fill="${c}"/><path d="M8 4.5 15 8.5 8 9.6 1 8.5z" fill="#141413" opacity=".34"/></svg>`
      : `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 1.5 14 5 8 8.5 2 5z" fill="${c}"/><path d="M2 5 8 8.5V15L2 11.5z" fill="${c}"/><path d="M2 5 8 8.5V15L2 11.5z" fill="#141413" opacity=".3"/><path d="M14 5 8 8.5V15l6-3.5z" fill="${c}"/><path d="M14 5 8 8.5V15l6-3.5z" fill="#141413" opacity=".12"/></svg>`;
    return s;
  };
  /** what the panel showed last: nothing opened, or a group's list */
  let within = false;
  const inner = () => {
    const q = m.questions[S.q], keep = (document.activeElement as HTMLElement | null)?.dataset.k;
    const open = !!S.g && !S.plan, how = first || narrow || open === within ? "" : open ? "in" : "out";
    // where the words and the rows are now, before anything is replaced
    const spot = (e: Element) => e.getBoundingClientRect(), asking = () => qs.querySelector<HTMLElement>(`[data-q="${q.id}"]`)!;
    const words = (e: Element | null) => Array.from(e?.querySelectorAll<HTMLElement>(".qn, .qt") ?? []);
    const from = how === "in" ? words(asking()).map(spot) : how === "out" ? words(inside.querySelector(".asked")).map(spot) : [];
    const were = new Map(Array.from(inside.querySelectorAll<HTMLElement>("li button")).map((b) => [b.dataset.k!, spot(b).top]));
    const plateWas = inside.querySelector<HTMLElement>(".glow");
    const plateAt = plateWas && plateWas.style.opacity === "1" ? spot(plateWas) : null;
    if (how && !still.matches) {
      // the level that is left goes off to one side while the other comes in
      const ghost = el("div", "ghost"), base = spot(panel);
      for (const e of how === "in" ? [qs, key] : [inside]) {
        const c = e.cloneNode(true) as HTMLElement, r = spot(e);
        for (const a of ["data-qs", "data-key", "data-inside"]) c.removeAttribute(a);
        c.style.cssText = `position:absolute;margin:0;left:${r.left - base.left}px;top:${r.top - base.top}px;width:${r.width}px`;
        ghost.append(c);
      }
      ghost.inert = true;
      ghost.setAttribute("aria-hidden", "true");
      words(ghost.querySelector(how === "in" ? "[aria-current]" : ".asked")).forEach((e) => (e.style.visibility = "hidden"));
      panel.append(ghost);
      ghost.animate([{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: `${how === "in" ? -14 : 14}px 0` }], { duration: 190, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" }).finished.then(() => ghost.remove());
    }
    within = open;
    const fly = (to: Element | null) =>
      words(to).forEach((e, i) => {
        const f = from[i], t = spot(e);
        if (!f || !t.width) return;
        e.style.transformOrigin = "0 0";
        move(e, [{ transform: `translate(${f.left - t.left}px, ${f.top - t.top}px) scale(${f.height / t.height})` }, { transform: "none" }], 560);
      });
    qs.hidden = key.hidden = open;
    inside.hidden = !open;
    for (const a of qs.querySelectorAll<HTMLElement>("[data-q]")) {
      if (!S.plan && a.dataset.q === q.id) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    }
    if (!open) {
      // on a phone the questions are one row that scrolls: the current one is always in it
      const row = qs.querySelector<HTMLElement>("ol")!, on = row.querySelector<HTMLElement>("[aria-current]");
      if (narrow && on) row.scrollTo({ left: row.scrollLeft + on.getBoundingClientRect().left - row.getBoundingClientRect().left - 60, behavior: first || still.matches ? "auto" : "smooth" });
      slide(glow, narrow ? null : (on?.closest("li") ?? null));
      if (how) {
        fly(asking());
        Array.from(row.children).filter((x) => x !== on?.closest("li")).forEach((x, i) => move(x, [{ opacity: 0, translate: "-14px 0" }, { opacity: 1, translate: "0 0" }], 460, 70 + i * 26));
        move(key, [{ opacity: 0, translate: "0 10px" }, { opacity: 1, translate: "0 0" }], 520, 160);
      }
      return inside.replaceChildren();
    }
    const back = el("button", "back");
    back.type = "button";
    back.dataset.k = "back";
    back.innerHTML = `${BACK}<span>${S.b != null ? S.p!.label : S.p ? S.g!.label : narrow ? q.ask : zh ? "全部问题" : "All questions"}</span>`;
    back.addEventListener("click", up);
    const asked = el("p", "asked");
    asked.append(el("span", "qn", String(S.q + 1)), el("span", "qt", q.ask));
    const row = (g: Group, k: string, on: boolean, act: () => void, hover: () => void) => {
      const li = el("li"), b = el("button");
      b.type = "button";
      b.dataset.k = k;
      b.setAttribute("aria-pressed", String(on));
      if (!narrow) b.append(cube(g));
      b.append(el("span", "", g.label), el("span", "pc", g.share));
      const x = el("span", "x");
      if (on) x.innerHTML = CLOSE;
      if (on || !narrow) b.append(x);
      b.addEventListener("click", act);
      hovers(b, hover);
      li.append(b);
      return li;
    };
    const list = el("ul"), parts = el("ul");
    for (const u of [list, parts]) u.setAttribute("role", "list");
    S.g!.children.forEach((p, i) => parts.append(row(p, `p-${p.id}`, p === S.p, () => go({ p: p === S.p ? null : p, b: null }), () => (hoverP = i))));
    q.groups.forEach((g) => {
      const li = row(g, `g-${g.id}`, g === S.g, () => go({ g: g === S.g ? null : g, p: null, b: null }), () => {});
      if (g === S.g && !narrow && S.g.children.length) li.append(parts);
      list.append(li);
    });
    const box = el("div", "list"), plate = el("i", "glow");
    plate.setAttribute("aria-hidden", "true");
    box.append(plate, list);
    // a list without differences of its own has no column for them
    parts.classList.toggle("plain", S.g!.children.every((p) => Number.isNaN(diff(p))));
    list.classList.toggle("plain", q.groups.every((g) => Number.isNaN(diff(g))));
    const out: HTMLElement[] = narrow ? [back, list] : [back, asked, box];
    if (narrow && S.g!.children.length) out.push(parts);
    if (S.p?.blocks.length) {
      const all = S.p.blocks, i = S.b == null ? -1 : all.indexOf(S.b), step = el("div", "step");
      const btn = (d: number, icon: string, name: string) => {
        const b = el("button");
        b.type = "button";
        b.dataset.k = `step${d}`;
        b.innerHTML = icon;
        b.setAttribute("aria-label", name);
        b.addEventListener("click", () => walk(d));
        return b;
      };
      step.append(btn(-1, PREV, zh ? "上一块" : "Previous block"), el("span", "", i < 0 ? (zh ? `${all.length} 个方块` : `${all.length} block${all.length === 1 ? "" : "s"}`) : `${i + 1} / ${all.length}`), btn(1, NEXT, zh ? "下一块" : "Next block"));
      if (narrow) out.push(step);
      else {
        const line = el("div", "line");
        line.append(back, step);
        out[0] = line;
      }
    }
    inside.replaceChildren(...out);
    if (!narrow) {
      // the plate and the rows go from where they were; rows that were not there come in after them
      const chosen = inside.querySelector<HTMLElement>(`[data-k="${S.p ? `p-${S.p.id}` : `g-${S.g!.id}`}"]`)!;
      const top = (e: HTMLElement) => spot(e).top - spot(box).top;
      plate.style.cssText = `opacity:1;translate:0 ${top(chosen)}px;height:${chosen.offsetHeight}px;transition:none`;
      if (plateAt && !how) move(plate, [{ translate: `0 ${plateAt.top - spot(box).top}px`, height: `${plateAt.height}px` }, { translate: `0 ${top(chosen)}px`, height: `${chosen.offsetHeight}px` }], 440);
      if (!first) {
        let late = 0;
        for (const b of inside.querySelectorAll<HTMLElement>("li button")) {
          const was = were.get(b.dataset.k!), now = spot(b).top;
          if (was == null || how) move(b, [{ opacity: 0, translate: how ? "18px 0" : "0 -6px" }, { opacity: 1, translate: "0 0" }], how ? 520 : 380, (how ? 130 : 60) + late++ * (how ? 20 : 16));
          else if (Math.abs(was - now) > 0.5) move(b, [{ translate: `0 ${was - now}px` }, { translate: "0 0" }], 440);
        }
      }
      if (how) {
        fly(asked);
        move(plate, [{ opacity: 0 }, { opacity: 1 }], 380, 180);
        move(back, [{ opacity: 0, translate: "12px 0" }, { opacity: 1, translate: "0 0" }], 520, 160);
      }
    }
    if (keep) (inside.querySelector<HTMLElement>(`[data-k="${keep}"]`) ?? back).focus({ preventScroll: true });
    if (narrow)
      for (const u of [list, parts]) {
        const on = u.querySelector<HTMLElement>('[aria-pressed="true"]');
        if (on) u.scrollLeft = on.offsetLeft - 60;
      }
  };
  const walk = (d: number) => {
    if (!S.p?.blocks.length) return;
    const all = S.p.blocks, i = S.b == null ? (d > 0 ? 0 : all.length - 1) : (all.indexOf(S.b) + d + all.length) % all.length;
    go({ b: all[i] }, S.b != null);
  };

  // ---------------------------------------------------------------- the reading
  const whole = (): Reading => ({
    title: S.plan ? m.plan.title : m.questions[S.q].ask,
    meta: "",
    big: String(ESTIMATES.length),
    bigNote: zh ? "个估计：一座城市、一类农园，各一个方块。" : "estimates, a block for each city and kind of farm.",
    facts: S.plan ? [] : m.sample,
    verdict: [0, 1, 2].map((k) => m.questions[3].groups[k].n) as [number, number, number],
  });
  const colour = [heatColor(4.4), "var(--line)", heatColor(-2.6)];
  const card = (r: Reading) => {
    const box = el("div", "r"), a = el("div"), t = el("p", "t", r.title), side = el("div", "side");
    if (r.meta) t.append(el("small", "", r.meta));
    a.append(t, el("p", "b", r.big), el("p", "n", r.bigNote));
    if (r.flag) a.append(el("p", "flag", r.flag));
    const mid = el("div"), dl = el("dl");
    for (const f of r.facts) {
      const d = el("div"), dd = el("dd", "", f.v);
      if (f.note) dd.append(el("small", "", f.note));
      d.append(el("dt", "", f.k), dd);
      dl.append(d);
    }
    if (r.facts.length) mid.append(dl);
    else mid.append(el("p", "n", narrow ? m.plan.note : m.plan.noteBelow));
    if (r.est) {
      const [d, lo, hi] = r.est, wide = lo < -1.05 || hi > 0.45, [x0, x1] = wide ? [-5.2, 4.4] : [-1.05, 0.45];
      const X = (k: number) => `${(((k - x0) / (x1 - x0)) * 100).toFixed(1)}%`, s = el("div", "est");
      s.setAttribute("aria-hidden", "true");
      s.innerHTML = `<i class="ax"></i><i class="z" style="left:${X(0)}"></i><i class="ci" style="left:${X(lo)};width:${(((hi - lo) / (x1 - x0)) * 100).toFixed(1)}%"></i><i class="pt" style="left:${X(d)};--c:${heatColor(-d * WARM)}"></i>${(wide ? [-4, -2, 0, 2, 4] : [-1, -0.5, 0]).map((k) => `<span style="left:${X(k)}">${k === 0 ? "0 K" : signed(k, wide ? 0 : 1)}</span>`).join("")}`;
      side.append(s);
    }
    if (r.verdict) {
      const v = el("div"), w = zh ? ["更弱", "看不出差别", "更强"] : ["weaker", "no clear difference", "stronger"];
      v.innerHTML = `<span class="vb" aria-hidden="true">${r.verdict.map((n, i) => (n ? `<i style="flex-grow:${n};background:${colour[i]}"></i>` : "")).join("")}</span><span class="vw">${r.verdict.map((n, i) => `<span><b>${n}</b> ${w[i]}</span>`).join("")}</span>`;
      side.append(v);
    }
    box.append(a, mid, side);
    if (!side.childElementCount) {
      side.remove();
      box.classList.add("two");
    }
    return box;
  };
  const current = (): Reading => {
    const q = m.questions[S.q];
    if (S.plan) return hoverG >= 0 ? (m.questions[0].groups[hoverG].children.find((c) => c.at === hoverP)?.read ?? whole()) : whole();
    if (!S.g) return hoverG >= 0 ? q.groups[hoverG].read : whole();
    if (hoverP >= 0) return S.g.children[hoverP].read;
    if (S.b != null) return m.block(S.b, S.p!);
    return (S.p ?? S.g).read;
  };
  let lastRead = "";
  const reading = () => {
    const r = current(), k = JSON.stringify(r);
    if (k === lastRead) return;
    const again = lastRead !== "" && !still.matches;
    lastRead = k;
    read.replaceChildren(card(r));
    if (again) for (const e of read.querySelectorAll(".b, .n, dl, .side")) e.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
  };

  // ---------------------------------------------------------------- the plates
  const sets = Array.from(root.querySelectorAll<HTMLElement>("[data-set]"));
  const plates = () => {
    const q = S.plan ? m.questions[0] : m.questions[S.q];
    sets.forEach((s) => (s.hidden = s.dataset.set !== q.id));
    for (const p of root.querySelectorAll<HTMLElement>(`[data-set="${q.id}"] [data-plate]`)) {
      p.hidden = !!S.g && !S.plan && p.dataset.plate !== `${q.id}-${S.g.id}`;
      const on = !S.plan && !!S.p && !p.hidden;
      p.toggleAttribute("data-on", on);
      p.toggleAttribute("data-shut", !S.g || S.plan);
      for (const li of p.querySelectorAll<HTMLElement>("[data-part]")) li.toggleAttribute("data-on", on && li.dataset.part === `${q.id}-${S.g!.id}-${S.p!.id}`);
    }
    const g = S.plan ? null : (S.p ?? S.g), blocks = g ? g.blocks.length : ESTIMATES.length;
    const what = g ? `${nf(g.n)} ${q.unit}` : m.patches(m.total);
    $("[data-float-text]").textContent = zh ? `${nf(blocks)} 个估计，${what}` : `${nf(blocks)} estimate${blocks === 1 ? "" : "s"}, ${what}`;
  };

  // ---------------------------------------------------------------- all of it
  let first = true;
  function show(jump = still.matches) {
    for (const b of ways.querySelectorAll<HTMLElement>("[data-way]")) b.setAttribute("aria-pressed", String((b.dataset.way === "plan") === S.plan));
    slide(knob, ways.querySelector<HTMLElement>('[aria-pressed="true"]'), true);
    tip.hidden = true;
    inner();
    root.toggleAttribute("data-plan", S.plan);
    if (!measure()) arrange(jump || first);
    tone(jump || first);
    plates();
    if (!first) {
      const r = current();
      live.textContent = `${r.title}${zh ? "：" : ": "}${r.big} ${r.bigNote}`;
    }
    first = false;
  }

  // ---------------------------------------------------------------- the clock: it runs while something moves
  const full = Math.min(2, devicePixelRatio || 1);
  let raf = 0, last = 0, seen = true, slow = 0, count = 0, cap = full, now = 0, flying = false;
  const sharp = (d: number) => d !== now && field.size(W, H, (now = d));
  const tick = (t: number) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
    // a machine that cannot keep up gets fewer pixels while things fly, not fewer frames
    if (last && flying) {
      slow += t - last > 19 ? 1 : 0;
      if (++count === 10) {
        if (slow > 5 && cap > 1) cap = Math.max(1, cap - 0.5);
        slow = count = 0;
      }
    }
    last = t;
    if (flying) sharp(cap);
    let more = field.frame(dt);
    if (!more && now !== full) {
      // and all of them again when they have come to rest
      sharp(full);
      more = field.frame(0);
    }
    place();
    if (more) kick();
    else {
      last = 0;
      flying = false;
    }
  };
  function kick() {
    if (!raf && seen && !document.hidden) raf = requestAnimationFrame(tick);
  }
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    last = 0;
    kick();
  }).observe(stage);
  document.addEventListener("visibilitychange", () => {
    last = 0;
    kick();
  });
  /** the stage's size; a new one lays everything out again, at once */
  function measure() {
    const n = innerWidth < 900, r = canvas.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
    if (!w || !h || (w === W && h === H && n === narrow)) return false;
    const same = w === W && n === narrow;
    [W, H, narrow] = [w, h, n];
    now = 0;
    sharp(full);
    arrange(!same || still.matches);
    return true;
  }
  let rt = 0;
  new ResizeObserver(() => {
    window.clearTimeout(rt);
    rt = window.setTimeout(() => {
      const n = narrow;
      if (!measure()) return;
      if (n !== narrow) show(true);
      else tone();
    }, 80);
  }).observe(stage);
  new MutationObserver(() => {
    look = colours();
    field.wake();
    kick();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  canvas.addEventListener("webglcontextlost", () => {
    delete root.dataset.live;
    read.hidden = true;
    for (const x of root.querySelectorAll<HTMLElement>("[data-set], [data-plate]")) x.hidden = false;
  });

  // ---------------------------------------------------------------- hands
  const under = (e: MouseEvent, slack = 0) => {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    return { b: field.hit(x, y, slack), x, y };
  };
  /** a block in three words: its estimate, and what the place it stands in does not already say */
  const words = (b: number, known: string[]) => {
    const e = ESTIMATES[b], rest = [known.includes("type") ? "" : TYPES[e.type].name[lang], known.includes("clim") ? "" : CLIMS[e.clim].name[lang], m.patches(e.n)];
    return `<b>${signed(e.d)} K</b>${rest.filter(Boolean).join("<br>")}`;
  };
  const known = () => (S.plan ? ["type", "clim"] : S.p ? [SORTS[S.q].by, SORTS[S.q].then] : [SORTS[S.q].by]);
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const { b, x, y } = under(e, 12);
    const g = b < 0 ? -1 : L.group[b], p = b < 0 ? -1 : L.part[b], mine = !!S.g && !S.plan && g === m.questions[S.q].groups.indexOf(S.g);
    const was = [hoverG, hoverP, hoverB].join();
    if (S.plan) [hoverG, hoverP, hoverB] = [g, p, b];
    else if (!S.g) [hoverG, hoverP, hoverB] = [g, -1, b];
    else [hoverG, hoverP, hoverB] = [-1, mine && !S.p ? p : -1, mine ? b : -1];
    canvas.style.cursor = b >= 0 ? "pointer" : "";
    const say = b >= 0 && (!S.g || S.plan || mine) && b !== S.b;
    tip.hidden = !say;
    if (say) {
      tip.innerHTML = words(b, known());
      const w = tip.offsetWidth, h = tip.offsetHeight, s = field.head(b, true);
      const tx = Math.max(8, Math.min(W - w - 8, (s?.x ?? x) - w / 2)), ty = (s?.y ?? y) - h - 12;
      tip.style.transform = `translate(${tx.toFixed(0)}px, ${(ty < 4 ? y + 20 : ty).toFixed(0)}px)`;
    }
    if (was !== [hoverG, hoverP, hoverB].join()) tone();
  });
  canvas.addEventListener("pointerleave", () => {
    hoverG = hoverP = hoverB = -1;
    tip.hidden = true;
    tone();
  });
  canvas.addEventListener("click", (e) => {
    const { b } = under(e, narrow ? 22 : 12);
    if (b < 0) return !S.plan && S.g ? up() : undefined;
    if (S.plan) {
      const g = m.questions[0].groups[ESTIMATES[b].type];
      return go({ plan: false, q: 0, g, p: g.children.find((c) => c.at === ESTIMATES[b].clim) ?? null, b: null });
    }
    const g = m.questions[S.q].groups[L.group[b]];
    if (g !== S.g) return go({ g, p: null, b: null });
    go({ p: g.children[L.part[b]], b: b === S.b ? null : b });
  });
  qs.addEventListener("click", (e) => {
    const a = (e.target as Element).closest<HTMLElement>("[data-q]");
    if (!a) return;
    e.preventDefault();
    go({ plan: false, q: SORTS.findIndex((x) => x.id === a.dataset.q), g: null, p: null, b: null });
  });
  ways.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("[data-way]");
    if (b) go({ plan: b.dataset.way === "plan", g: null, p: null, b: null });
  });
  root.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (S.g || S.plan)) up();
    else if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && S.p && !e.altKey && !e.metaKey && !e.ctrlKey && stage.contains(e.target as Node)) {
      e.preventDefault();
      walk(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  addEventListener("popstate", () => {
    fromHash();
    show();
  });

  // the drawings under the field are of the same blocks: point at a column to read it, press to go to it
  for (const d of root.querySelectorAll<HTMLElement>("[data-blocks]")) {
    const blocks = d.dataset.blocks ? d.dataset.blocks.split(",").map(Number) : [];
    if (!blocks.length) continue;
    const slots = Number(d.style.getPropertyValue("--slots")), probe = el("div", "probe");
    const which = (e: MouseEvent) => {
      const r = d.getBoundingClientRect(), i = Math.floor(((e.clientX - r.left) / r.width) * slots);
      return i < blocks.length ? i : -1;
    };
    probe.hidden = true;
    d.append(probe);
    d.addEventListener("pointermove", (e) => {
      const i = which(e);
      probe.hidden = i < 0;
      if (i < 0) return;
      probe.innerHTML = `<span>${words(blocks[i], [SORTS[S.q].by, SORTS[S.q].then])}</span>`;
      const r = d.getBoundingClientRect(), x = r.left + ((i + 0.5) / slots) * r.width, w = (probe.firstElementChild as HTMLElement).offsetWidth / 2 + 8;
      probe.style.left = `${((i + 0.5) / slots) * 100}%`;
      probe.style.setProperty("--dx", `${Math.max(0, w - x) - Math.max(0, x + w - document.documentElement.clientWidth)}px`);
    });
    d.addEventListener("pointerleave", () => (probe.hidden = true));
    d.addEventListener("click", (e) => {
      const i = which(e), part = d.closest<HTMLElement>("[data-part]")?.dataset.part;
      if (i < 0 || !part) return;
      history.pushState(null, "", `#${part}.${i + 1}`);
      fromHash();
      show();
      stage.scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" });
    });
  }

  // from a plate up to its group on the field
  for (const a of root.querySelectorAll<HTMLElement>("[data-open]"))
    a.addEventListener("click", () => {
      history.pushState(null, "", `#${a.dataset.open}`);
      fromHash();
      show();
      stage.scrollIntoView({ block: narrow ? "start" : "center", behavior: still.matches ? "auto" : "smooth" });
    });

  // how many estimates and patches the plates below are about, while they are still below the screen
  float.hidden = false;
  const down = $("[data-plates]");
  let due = 0;
  const pill = () => {
    due = 0;
    const on = read.getBoundingClientRect().bottom < innerHeight - 66 && down.getBoundingClientRect().top > innerHeight * 0.42;
    float.classList.toggle("on", on);
    float.tabIndex = on ? 0 : -1;
  };
  const soon = () => void (due ||= requestAnimationFrame(pill));
  addEventListener("scroll", soon, { passive: true });
  addEventListener("resize", soon);
  soon();
  // the letters' own widths, once they are here
  document.fonts?.ready.then(() => slide(knob, ways.querySelector<HTMLElement>('[aria-pressed="true"]'), true));

  fromHash();
  show(true);
  requestAnimationFrame(() => requestAnimationFrame(() => (root.dataset.ready = "")));
}
