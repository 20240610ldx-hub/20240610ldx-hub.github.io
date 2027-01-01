/** The scroll of the water study's opening. The page's scroll is a place on a line of beats; each beat is a stretch of
 *  one set's camera move. Where one set gives way to another, both are drawn and one is changed into the other. */
import { Renderer, type Look, type World } from "./engine";
import { boardTexture, dieTexture } from "./textures";
import { initial, type Scene, type State } from "./world/kit";
import { gate, wires, chip } from "./world/micro";
import { silicon } from "./world/act1";
import { room, yard, meter, onsite, grid, dry, dam } from "./world/campus";
import { earth, twins, duel, year } from "./world/act3";
import type { V3 } from "./geo";

const SCENES: Record<string, Scene> = { gate, wires, chip, silicon, room, yard, meter, onsite, grid, dry, dam, earth, twins, duel };
interface Beat { scene: string; p: [number, number]; run: number; still: number; scale: number }
interface Label { mark: string; text: string; from: number; to: number }

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const grade = (a: Look, b: Look, t: number): Look => ({ ...(t < 0.5 ? a : b), exposure: lerp(a.exposure, b.exposure, t), sat: lerp(a.sat, b.sat, t), contrast: lerp(a.contrast, b.contrast, t), vignette: lerp(a.vignette, b.vignette, t), lift: lerp3(a.lift, b.lift, t), gain: lerp3(a.gain, b.gain, t) });
/** a tenth of a screen's run-in and run-out to each side of a change of set */
const HALF = 0.34;

export async function initWater(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(q: string) => root.querySelector<T>(q)!;
  const all = <T extends Element = HTMLElement>(q: string) => [...root.querySelectorAll<T>(q)];
  const zh = root.dataset.lang === "zh";
  const stage = $("[data-stage]"), canvas = $<HTMLCanvasElement>("canvas"), box = $("[data-labels]"), marker = $("[data-marker]"), fetching = $("[data-fetch]");
  const data: { beats: Beat[]; labels: Record<string, Label[]> } = JSON.parse($("[data-water-json]").textContent!);
  const beats = data.beats, says = all("[data-say]");
  const starts: number[] = [];
  beats.reduce((at, b) => (starts.push(at), at + b.run), 0);
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const state: State = initial();

  const fail = () => {
    root.removeAttribute("data-live");
    for (const s of all("[data-still]")) if (!s.querySelector("img.alone")) s.prepend(Object.assign(new Image(), { loading: "lazy", alt: "", src: `/water/still-${s.dataset.still}.avif`, className: "alone" }));
  };
  let R: Renderer;
  try {
    R = await Renderer.make(canvas, () => ({ board: boardTexture(), die: dieTexture() }));
  } catch (e) {
    console.warn(e);
    return fail();
  }

  const worlds: Record<string, World> = {};
  const world = (id: string) => (worlds[SCENES[id].world] ??= SCENES[id].build(R));

  // ------------------------------------------------ the names pinned to the scene
  const labelEls = new Map<string, HTMLElement[]>();
  const labelsFor = (id: string) => {
    let els = labelEls.get(id);
    if (!els) {
      els = (data.labels[id] ?? []).map((l) => {
        const el = document.createElement("div");
        el.className = "lb";
        el.innerHTML = "<i></i><span></span>";
        el.querySelector("span")!.textContent = l.text;
        box.append(el);
        return el;
      });
      labelEls.set(id, els);
    }
    return els;
  };
  function pin(id: string | null, p: number, card: DOMRect | null) {
    for (const [k, els] of labelEls) if (k !== id) els.forEach((e) => e.removeAttribute("data-on"));
    if (!id) return;
    const w = world(id), els = labelsFor(id), list = data.labels[id] ?? [];
    const W = stage.clientWidth, H = stage.clientHeight, placed: [number, number][] = [];
    list.forEach((l, i) => {
      const el = els[i], at = w.marks[l.mark];
      let on = !!at && p >= l.from && p <= l.to;
      let xy: [number, number] | null = null;
      if (on && w.globe) {
        const eye = SCENES[id].cam(p, W / H, state, 0).eye;
        const d = at[0] * eye[0] + at[1] * eye[1] + at[2] * eye[2];
        on = d / (Math.hypot(...at) * Math.hypot(...eye)) > 0.42;
      }
      if (on) {
        xy = R.project(0, at);
        on = !!xy && xy[0] > 0.02 && xy[0] < 0.97 && xy[1] > 0.08 && xy[1] < 0.95;
      }
      if (on && xy) {
        const x = xy[0] * W, y = xy[1] * H;
        if (card && x > card.left - 8 && x < card.right + 8 && y > card.top - 8 && y < card.bottom + 8) on = false;
        if (placed.some(([px, py]) => Math.abs(px - x) < 92 && Math.abs(py - y) < 30)) on = false;
        if (on) {
          placed.push([x, y]);
          el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
          el.classList.toggle("flip", x > W - 190);
          if (id === "duel" && (l.mark === "a" || l.mark === "b")) {
            const k = l.mark === "a" ? 0 : 1;
            const [s, g] = year(state.pue[k], state.site[k], state.grid);
            el.querySelector("span")!.textContent = `${l.text} · ${(s + g).toFixed(1)} ${zh ? "千 m³" : "k m³"}`;
          }
        }
      }
      el.toggleAttribute("data-on", on);
    });
  }

  // ------------------------------------------------ drawing
  let W = 0, H = 0, scale = 1, raf = 0, seen = true, last = 0, slow = 0, quick = 0, shownBeat = -1;
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const most = 2.4e6; // pixels, at most: enough for a sharp picture, few enough to move
    const k = Math.min(dpr, Math.sqrt(most / Math.max(1, w * h))) * scale;
    const nw = Math.max(2, Math.round(w * k)), nh = Math.max(2, Math.round(h * k));
    if (nw !== W || nh !== H) R.resize((W = nw), (H = nh));
  };
  const night = () => document.documentElement.dataset.mode === "dark";
  function draw(slot: 0 | 1, id: string, p: number, t: number) {
    const sc = SCENES[id], w = world(id);
    state.night = night();
    const L = sc.look(state.night);
    const cam = sc.cam(p, W / H, state, t);
    sc.tick?.(R, w, p, t, state);
    R.render(slot, w, L, cam, t);
    return L;
  }
  const where = () => {
    const vh = Math.max(1, stage.clientHeight);
    return clamp((60 - root.getBoundingClientRect().top) / vh, 0, starts[starts.length - 1] + beats[beats.length - 1].run);
  };

  function frame(now: number) {
    raf = 0;
    if (R.lost) return fail();
    const reduced = still.matches;
    const t = reduced ? 3.2 : now / 1000;
    // where frames come late, draw smaller; where there is room, draw sharper again
    if (!reduced && last) {
      const gap = now - last;
      if (gap < 500) {
        slow = gap > 34 ? slow + 1 : Math.max(0, slow - 1);
        quick = gap < 19 ? quick + 1 : 0;
        if (slow > 8 && scale > 0.5) (scale = Math.max(0.5, scale * 0.82)), (slow = 0), (W = 0);
        else if (quick > 180 && scale < 1) (scale = Math.min(1, scale * 1.15)), (quick = 0), (W = 0);
      }
    }
    last = now;
    size();
    const y = where();
    let i = 0;
    while (i < beats.length - 1 && y >= starts[i + 1]) i++;
    const b = beats[i];
    const u = clamp((y - starts[i]) / b.run);
    let p = reduced ? b.still : lerp(b.p[0], b.p[1], u);

    // is a change of set under way?
    let from = -1, m = 0;
    if (!reduced) {
      const nx = beats[i + 1], pv = beats[i - 1];
      if (nx && nx.scene !== b.scene && SCENES[b.scene].wipe && y > starts[i + 1] - HALF) (from = i), (m = (y - (starts[i + 1] - HALF)) / (2 * HALF));
      else if (pv && pv.scene !== b.scene && SCENES[pv.scene].wipe && y < starts[i] + HALF) (from = i - 1), (m = 0.5 + (y - starts[i]) / (2 * HALF));
    }
    if (from >= 0) {
      const A = beats[from], B = beats[from + 1], sa = SCENES[A.scene];
      const La = draw(0, A.scene, A.p[1], t), Lb = draw(1, B.scene, B.p[0], t);
      const f = sa.focus;
      let at: [number, number] = [0.6, 0.5];
      if (f) {
        const slot = f.of === "to" ? 1 : 0;
        const pos = world(f.of === "to" ? B.scene : A.scene).marks[f.mark];
        const xy = pos ? R.project(slot, pos) : null;
        if (xy) at = [clamp(xy[0], 0.05, 0.95), clamp(1 - xy[1], 0.05, 0.95)];
      }
      R.present({ mix: clamp(m, 0.001, 0.999), wipe: sa.wipe, at: [at[0], at[1], 0, 0], edge: sa.edge ?? [1.4, 0.8, 0.3] }, grade(La, Lb, m), t);
    } else {
      const L = draw(0, b.scene, p, t);
      R.present({ mix: 0, wipe: 0, at: [0.5, 0.5, 0, 0], edge: [0, 0, 0] }, L, t);
    }
    if (!root.hasAttribute("data-full")) root.setAttribute("data-full", "");
    // a path-traced set whose pictures are still on their way says so
    const plate = world(b.scene).plate;
    fetching.toggleAttribute("data-on", !!plate && !plate.ready);

    // the words, the names, the ladder
    if (i !== shownBeat) {
      shownBeat = i;
      // frames of the path-traced sets just ahead are fetched before they are wanted: a few of each, enough to start on
      for (let k = i + 1; k < Math.min(beats.length, i + 3); k++) if (SCENES[beats[k].scene].world.startsWith("plate:")) world(beats[k].scene).plate!.want(0, 40 - (k - i) * 10, k === i + 1 ? 2 : 1);
      says.forEach((s, k) => s.toggleAttribute("data-on", k === i));
    }
    const card = says[i].querySelector(".card")?.getBoundingClientRect() ?? null;
    const box0 = stage.getBoundingClientRect();
    const rel = card ? new DOMRect(card.left - box0.left, card.top - box0.top, card.width, card.height) : null;
    pin(from >= 0 || i === 0 ? null : b.scene, p, rel);
    const nxt = beats[Math.min(beats.length - 1, i + 1)];
    const lg = lerp(Math.log10(b.scale), Math.log10(nxt.scale), clamp((u - 0.7) / 0.3));
    marker.style.setProperty("--m", String(clamp((lg + 8) / 15.2)));
    // one loop only: a kick during this frame has already asked for the next
    if (!raf && seen && !document.hidden && !reduced) raf = requestAnimationFrame(frame);
  }
  const kick = () => {
    if (!raf && seen) raf = requestAnimationFrame(frame);
  };

  // ------------------------------------------------ what the reader works
  const out = (k: string, v: string) => all(`[data-out="${k}"]`).forEach((e) => (e.textContent = v));
  const load = $<HTMLInputElement>("[data-load]");
  load?.addEventListener("input", () => {
    state.load = load.valueAsNumber;
    out("load", `${Math.round(state.load * 100)}%`);
    kick();
  });
  const rules = all<HTMLButtonElement>("[data-rule]");
  const RULE = [
    { v: "5.15", s: zh ? "湖面记给发电：100%" : "Charged to power: 100%" },
    { v: "2.18", s: zh ? "湖面记给发电：23%" : "Charged to power: 23%" },
    { v: "1.12", s: zh ? "湖面记给发电：0%" : "Charged to power: 0%" },
  ];
  rules.forEach((btn) =>
    btn.addEventListener("click", () => {
      state.rule = Number(btn.dataset.rule) as 0 | 1 | 2;
      rules.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      out("ruleValue", RULE[state.rule].v);
      out("ruleShare", RULE[state.rule].s);
      window.dispatchEvent(new CustomEvent("water:rule", { detail: state.rule }));
      kick();
    }),
  );
  const console_ = $<HTMLFormElement>("[data-console]");
  const verdict = $("[data-verdict]");
  function reckon() {
    if (!console_) return;
    const val = (n: string) => (console_.elements.namedItem(n) as HTMLInputElement).valueAsNumber;
    state.grid = val("grid");
    state.pue = [val("pueA"), val("pueB")];
    state.site = [val("siteA"), val("siteB")];
    out("gridW", state.grid.toFixed(2));
    const totals = [0, 1].map((k) => {
      const [s, g] = year(state.pue[k], state.site[k], state.grid);
      return s + g;
    });
    (["A", "B"] as const).forEach((k, j) => {
      out(`pue${k}`, state.pue[j].toFixed(2));
      out(`site${k}`, state.site[j].toFixed(2));
      out(`total${k}`, totals[j].toFixed(1));
    });
    const d = totals[0] - totals[1];
    const cross = state.pue[0] === state.pue[1] ? null : (state.site[1] - state.site[0]) / (state.pue[0] - state.pue[1]);
    const line = cross !== null && cross >= 0 ? (zh ? `发电端每度 ${cross.toFixed(2)} 升时两边打平。` : `They tie when the power costs ${cross.toFixed(2)} L per kWh.`) : "";
    const who = Math.abs(d) < 0.05 ? (zh ? "两边几乎打平。" : "All but level.") : zh ? `${d < 0 ? "甲" : "乙"}一年少耗 ${Math.abs(d * 1000).toLocaleString("en-US", { maximumFractionDigits: 0 })} 立方米水。` : `${d < 0 ? "A" : "B"} saves ${Math.abs(d * 1000).toLocaleString("en-US", { maximumFractionDigits: 0 })} m³ a year.`;
    if (verdict) verdict.textContent = `${who} ${line}`;
    window.dispatchEvent(new CustomEvent("water:duel", { detail: { grid: state.grid, pue: state.pue, site: state.site } }));
    kick();
  }
  console_?.addEventListener("input", reckon);
  all<HTMLButtonElement>("[data-preset]").forEach((btn) =>
    btn.addEventListener("click", () => {
      (console_.elements.namedItem("grid") as HTMLInputElement).value = btn.dataset.preset!;
      reckon();
    }),
  );
  all<HTMLButtonElement>("[data-tick]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const v = Math.log10(Number(btn.dataset.tick));
      let best = 1;
      beats.forEach((b, k) => k && Math.abs(Math.log10(b.scale) - v) < Math.abs(Math.log10(beats[best].scale) - v) && (best = k));
      const top = root.getBoundingClientRect().top + scrollY - 60 + (starts[best] + beats[best].run * 0.45) * stage.clientHeight;
      scrollTo({ top, behavior: still.matches ? "auto" : "smooth" });
    }),
  );

  // ------------------------------------------------ when to draw
  addEventListener("scroll", kick, { passive: true });
  addEventListener("water:kick", kick);
  addEventListener("resize", () => ((W = 0), kick()), { passive: true });
  document.addEventListener("visibilitychange", () => !document.hidden && kick());
  new MutationObserver(kick).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode", "data-focus"] });
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) kick();
  }).observe(root);
  still.addEventListener("change", kick);
  reckon();
  kick();

  // the sets still to come are built while the reader reads, one at a time
  const later = [...new Set(beats.map((b) => b.scene))].slice(1);
  const idle = (f: () => void) => ("requestIdleCallback" in window ? (window as Window).requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 200));
  const next = () => {
    const id = later.shift();
    if (!id || R.lost) return;
    world(id);
    idle(next);
  };
  setTimeout(() => idle(next), 600);
}
