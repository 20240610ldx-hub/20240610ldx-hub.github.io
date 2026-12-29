/** Moves the relief block with the page: the poses, the names on the land, the rising water, the reader's hand. */
import { FULL, RIVER, Relief, SILL, clamp, ease, lakeAt, lookOf, mixed, smooth, yearsOf, type Look } from "./relief";

type Move = { key: string; t: number; wait: number; dur: number; step: (k: number) => void; ease: (t: number) => number };
/** closer looks for the last pose */
const NEAR: Record<string, Partial<Look>> = {
  bend: { e: 1, n: 5, z: 1900, az: 6, pitch: 30, dist: 10.4, cw: -12, ce: 16, cs: -11, cn: 20 },
  sill: { e: 3, n: -10, z: 2300, az: 20, pitch: 24, dist: 9.6, cw: -9, ce: 12.5, cs: -25, cn: 6 },
  gorge: { e: 17, n: 38, z: 2700, az: 42, pitch: 20, dist: 12.4, ox: 0.34, cw: 4, ce: 31, cs: 22, cn: 57 },
};

export async function initRelief(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(q: string) => root.querySelector<T>(q);
  const all = (q: string) => [...root.querySelectorAll<HTMLElement>(q)];
  const stage = $("[data-stage]"), canvas = $<HTMLCanvasElement>("canvas");
  if (!stage || !canvas) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let pic: Relief | null = null;
  try {
    pic = await Relief.make(canvas);
  } catch (e) {
    console.warn(e);
  }
  if (!pic) {
    // no WebGL: the picture and the text, as without script
    root.removeAttribute("data-live");
    const n = root.querySelector("noscript");
    if (n) n.outerHTML = n.textContent ?? "";
    return;
  }
  const R = pic, zh = root.dataset.lang === "zh";
  const steps = all(".step"), says = all("[data-say]"), poses = steps.map((s) => s.dataset.pose!);
  const tags = all("[data-tag]").map((el) => {
    const d = el.dataset, to = d.to?.split(" ").map(Number);
    const up = Number(el.style.getPropertyValue("--up").slice(0, -2)) * (el.classList.contains("dn") ? -1 : 1) || 0;
    return { el, e: Number(d.e), n: Number(d.n), z: d.z ? Number(d.z) : 0, to, on: d.in!.split(" "), up, dam: Number(d.dam ?? 0), off: el.classList.contains("side-l") ? -36 : el.classList.contains("side-r") ? 36 : 0 };
  });
  const gauge = $("[data-gauge]")!, out = { level: $("[data-level]")!, area: $("[data-area]")!, years: $("[data-years]")! };
  const slide = $<HTMLInputElement>("[data-water]")!, told = $("[data-out]")!;

  let pose = 0, wide = true, W = 1, H = 1, sharp = 1, slow = 0, seen = false, raf = 0, last = 0, settled = true;
  let want = 0, turn = 0, tip = 0, near = "hand";
  let moves: Move[] = [];
  const play = (key: string, wait: number, dur: number, step: (k: number) => void, e = ease) => {
    moves = moves.filter((m) => m.key !== key);
    if (still.matches) return step(1);
    moves.push({ key, t: 0, wait, dur, step, ease: e });
  };
  const goal = () => {
    const l = lookOf(poses[pose], wide);
    // the tall frames are set for a phone; a wider page can come closer, a narrower one stands back
    if (!wide) l.dist *= clamp((0.5 * H) / W, 0.79, 1.12);
    if (poses[pose] === "hand") {
      l.wall = Number(slide.value) > RIVER ? 1 : 0;
      if (near !== "hand") Object.assign(l, NEAR[near], wide ? {} : { dist: NEAR[near].dist! * 1.62 * clamp((0.5 * H) / W, 0.79, 1.12), ox: 0.04, oy: 0.18 });
      l.az += turn;
      // seen from its long side the block needs more room
      if (near === "hand") l.dist *= 1 + 0.24 * Math.sin((l.az * Math.PI) / 180) ** 2;
      l.pitch = clamp(l.pitch + tip, 12, 70);
    }
    // Leave the text column clear on tall desktop windows, including split screens.
    if (wide) {
      l.dist *= Math.max(1, (1.76 * H) / W);
      if (W < 1200) l.ox += 0.035;
    }
    return l;
  };
  /** the ground is laid out first, and only then drawn on */
  const LATE: (keyof Look)[] = ["ren", "kong", "clark", "post", "drill", "asks"];
  function travel(dur: number) {
    const from = { ...R.look }, to = goal();
    const round = ((((to.az - from.az) % 360) + 540) % 360) - 180, far = Math.abs(Math.log(to.dist / from.dist));
    const long = dur * (1 + 0.35 * clamp(Math.abs(round) / 120) + 0.25 * clamp(far));
    settled = false;
    play("view", 0, long, (k) => {
      for (const q in to) {
        const w = q as keyof Look;
        if (LATE.includes(w) || w === "az" || w === "dist") continue;
        // the cut runs out over the south only once the eye has drawn back, and comes in again before it returns
        R.look[w] = mixed(from[w], to[w], w !== "south" ? k : to.south > from.south ? smooth(0.42, 1, k) : smooth(0, 0.55, k));
      }
      R.look.az = from.az + round * k;
      // going round or far, the eye draws back a little on the way
      R.look.dist = Math.exp(mixed(Math.log(from.dist), Math.log(to.dist), k) + Math.sin(Math.PI * k) * 0.1 * clamp(Math.abs(round) / 90));
      settled = k > 0.92;
    });
    for (const w of LATE) {
      const a = R.look[w], b = to[w];
      if (a === b) {
        // A fast scroll may leave a previous pose's line waiting to start.
        moves = moves.filter((m) => m.key !== w);
        continue;
      }
      if (b > a) play(w, long * 0.72, 1900, (k) => (R.look[w] = mixed(a, b, k)), (t) => t * (2 - t));
      else play(w, 0, 320, (k) => (R.look[w] = mixed(a, b, k)));
    }
  }
  /** what the picture still lacks for this pose, for the mark that says so (components/Waiting.astro) */
  let fine = false;
  function late() {
    const zh = root.dataset.lang === "zh", south = !R.south && lookOf(poses[Math.max(0, pose)], wide).south;
    const say = !root.hasAttribute("data-drawn") ? "" : south ? (zh ? "南边的地形还在路上|440" : "The south is on its way|440") : fine ? "" : zh ? "更细的地形还在路上|1060" : "Finer ground is on its way|1060";
    if (say) root.setAttribute("data-busy", say);
    else root.removeAttribute("data-busy");
  }
  function take(i: number) {
    if (i === pose) return;
    pose = i;
    root.dataset.view = poses[i];
    steps.forEach((s, j) => s.toggleAttribute("data-on", j === i));
    says.forEach((s, j) => s.toggleAttribute("data-on", j === i));
    if (poses[i] !== "hand") (turn = 0), (tip = 0), look("hand", false), dry();
    // the southern country is on its way by the time it is asked for
    if (i >= poses.indexOf("field")) R.far().then(() => (late(), wake()));
    late();
    travel(1700);
    wake();
  }

  // ---- the water: the page's own scrolling raises it, then the reader's hand
  const water = steps[poses.indexOf("water")];
  function level() {
    if (poses[pose] === "hand") return Number(slide.value);
    if (poses[pose] !== "water") return 0;
    const r = water.getBoundingClientRect(), p = clamp((innerHeight * 0.45 - r.top) / (r.height - innerHeight * 0.5));
    return still.matches ? SILL + 10 : mixed(RIVER - 17, SILL + 22, smooth(0.06, 0.86, p) * 0.5 + clamp((p - 0.06) / 0.8) * 0.5);
  }
  const n0 = (x: number) => Math.round(x).toLocaleString(zh ? "zh-CN" : "en", { useGrouping: !zh || x >= 1e4 });
  function flood(dt: number) {
    want = level();
    if (poses[pose] === "hand") {
      const dam = want > RIVER;
      R.look.wall = still.matches ? Number(dam) : clamp(R.look.wall + (dam ? dt : -dt) / 400);
    }
    const now = R.level || RIVER - 17, to = Math.min(want || RIVER - 17, SILL);
    const next = still.matches ? to : now + (to - now) * (1 - Math.exp(-dt / (want ? 260 : 170)));
    R.level = Math.abs(next - to) < 0.3 ? to : next;
    const top = Math.min(R.level, SILL), wet = R.look.wall > 0.5 && R.level > RIVER;
    // over the sill it runs away south; the lake rises no more
    const run = R.level >= SILL ? 1 : 0;
    R.spill = still.matches ? run : clamp(R.spill + (run ? dt / 2600 : -dt / 500));
    root.toggleAttribute("data-flood", wet && want > 0);
    const lake = lakeAt(Math.min(top, FULL)), y = yearsOf(lake.volume);
    out.level.textContent = n0(Math.max(RIVER, top));
    out.area.textContent = n0(lake.area < 100 ? lake.area : Math.round(lake.area / 10) * 10);
    out.years.textContent = y.toFixed(1);
    gauge.toggleAttribute("data-min", R.level > 1960);
    return R.level !== to || (R.spill > 0 && R.spill < 1);
  }

  // ---- the names: white where they stand over the land, ink where they stand over the paper
  const ruler = $("[data-ruler]")!, rule = ruler.querySelector("b")!;
  function measureOff() {
    const c = R.look, far = c.south > 0.5, km = far ? 50 : c.ce - c.cw > 15 ? 10 : 2, north = Math.cos((c.az * Math.PI) / 180) > 0;
    const [w, e, s, n] = far ? R.edge : [c.cw, c.ce, c.cs, c.cn], a = R.screen(R.foot(north ? w : e, north ? s : n)), b = R.screen(R.foot(north ? w + km : e - km, north ? s : n));
    const on = settled && !!a && !!b && c.flat < 0.5;
    if (on) {
      ruler.style.transform = `translate(${a.x.toFixed(1)}px, ${(a.y + 9).toFixed(1)}px) rotate(${Math.atan2(b.y - a.y, b.x - a.x).toFixed(4)}rad)`;
      ruler.style.width = `${Math.hypot(b.x - a.x, b.y - a.y).toFixed(1)}px`;
      rule.textContent = zh ? `${km} 公里` : `${km} km`;
    }
    ruler.toggleAttribute("data-show", on);
  }
  function name() {
    const id = poses[pose], show = settled;
    measureOff();
    for (const t of tags) {
      let on = show && t.on.includes(id) && !(W < 768 && t.el.hasAttribute("data-roomy")) && !(id === "hand" && (t.dam === 1 ? R.look.wall < 0.5 : t.dam === -1 && R.look.wall >= 0.5));
      if (on) {
        const dry = R.ground(t.e, t.n), ground = R.look.wall > 0.5 && R.drowned(t.e, t.n) ? Math.max(dry, Math.min(R.level, SILL)) : dry, p = R.put(t.e, t.n, t.z || ground + 10), s = R.screen(p), c = R.look;
        const inside = c.south > 0.5 || (t.e >= c.cw - 0.01 && t.e <= c.ce + 0.01 && t.n >= c.cs - 0.01 && t.n <= c.cn + 0.01);
        on = !!s && inside && s.x > 8 && s.x < W - 8 && s.y > 8 && s.y < H - 8;
        if (on && !t.el.classList.contains("tick") && t.z === 0) on = !R.hidden([p[0], p[1] + 0.012, p[2]]);
        if (s) {
          t.el.toggleAttribute("data-land", R.over(s.x + t.off, s.y - t.up));
          t.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`;
          if (t.to) {
            const q = R.screen(R.put(t.to[0], t.to[1], R.ground(t.to[0], t.to[1]) + 10));
            if (q) {
              let a = (Math.atan2(q.y - s.y, q.x - s.x) * 180) / Math.PI;
              if (Math.abs(a) > 90) a -= 180 * Math.sign(a);
              t.el.style.setProperty("--turn", `${a.toFixed(1)}deg`);
              t.el.style.transform = `translate(${((s.x + q.x) / 2).toFixed(1)}px, ${((s.y + q.y) / 2).toFixed(1)}px)`;
            }
          }
        }
      }
      t.el.toggleAttribute("data-show", on);
    }
  }

  // ---- frames
  let odd = 0, named = "";
  const frame = (now: number) => {
    raf = 0;
    if (!seen || document.hidden) return void (last = 0);
    const dt = last ? Math.min(60, now - last) : 16;
    last = now;
    R.time += dt / 1000;
    for (const m of [...moves]) {
      m.t += dt;
      const k = clamp((m.t - m.wait) / m.dur);
      if (m.t >= m.wait) m.step(k >= 1 ? 1 : m.ease(k));
      if (k >= 1) moves = moves.filter((q) => q !== m);
    }
    const rising = flood(dt), busy = moves.length > 0 || rising;
    ring();
    // at rest only the water glints, at half the rate
    if (still.matches || busy || odd++ % 2 === 0) R.render();
    // the names only move when the land does: they are found by sending rays across it
    const now9 = [R.look.az, R.look.pitch, R.look.dist, R.look.e, R.look.n, R.look.south, R.look.wall, R.level, W, H, pose, settled, R.main?.w].join();
    if (now9 !== named) (named = now9), name();
    slow = dt > 27 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 14 && sharp > 0.5) {
      sharp *= 0.78;
      slow = 0;
      size();
    }
    if (!still.matches) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const wake = () => {
    if (!raf && seen) raf = requestAnimationFrame(frame);
  };
  const size = () => R.size(W, H, Math.max(0.75, Math.min(W < 768 ? 2 : 1.5, devicePixelRatio || 1) * sharp));
  const measure = () => {
    const r = stage.getBoundingClientRect();
    W = r.width;
    H = r.height;
    wide = matchMedia("(min-width: 1024px)").matches;
    size();
    moves = moves.filter((m) => m.key !== "view");
    const late = Object.fromEntries(LATE.map((k) => [k, R.look[k]]));
    R.look = { ...goal(), ...late } as Look;
    settled = true;
  };
  const paint = () => R.recolour(getComputedStyle(stage).getPropertyValue("--ground"), document.documentElement.dataset.mode === "dark");

  // ---- the reader's hand
  let held: { x: number; y: number; a: number; b: number; far: boolean } | null = null;
  canvas.addEventListener("pointerdown", (e) => {
    if (poses[pose] !== "hand") return;
    held = { x: e.clientX, y: e.clientY, a: turn, b: tip, far: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!held) return;
    held.far ||= Math.hypot(e.clientX - held.x, e.clientY - held.y) > 6;
    if (!held.far) return;
    turn = held.a - ((e.clientX - held.x) / W) * 200;
    if (e.pointerType === "mouse") tip = clamp(held.b + ((e.clientY - held.y) / H) * 60, -20, 36);
    const l = goal(), from = R.look;
    play("view", 0, 1, () => { from.az = l.az; from.pitch = l.pitch; from.dist = l.dist; settled = true; });
    wake();
  });
  canvas.addEventListener("pointercancel", () => (held = null));
  canvas.addEventListener("pointerup", (e) => {
    // a touch that did not drag lets a drop fall
    if (held && !held.far) {
      const r = canvas.getBoundingClientRect(), p = R.under(e.clientX - r.left, e.clientY - r.top);
      if (p) rain(p[0], p[1]);
    }
    held = null;
  });

  // ---- one drop of water, and where today's ground sends it
  const drip = $("[data-drip]")!, fate = $("[data-fate]")!, drops = all("[data-drop]"), FATE = JSON.parse(fate.dataset.fates!) as Record<string, string>;
  let far = 0;
  function dry() {
    R.drop = 0;
    drip.toggleAttribute("data-show", false);
    drops.forEach((b) => b.setAttribute("aria-pressed", "false"));
    fate.textContent = FATE.none;
  }
  function rain(e: number, n: number, from?: HTMLElement) {
    if (!R.main) return;
    // the drop falls on the land as it is, with no dam in the way
    if (Number(slide.value) > RIVER) (slide.value = slide.min), slide.dispatchEvent(new Event("input"));
    const way = R.let(e, n);
    if (!way) return;
    drops.forEach((b) => b.setAttribute("aria-pressed", String(b === from)));
    far = way.long;
    fate.textContent = "";
    play("drop", 0, clamp(700 + far * 46, 900, 4200), (k) => {
      R.drop = Math.max(0.0001, k);
      if (k === 1) fate.textContent = FATE[way.end].replace("{km}", far < 10 ? far.toFixed(1) : String(Math.round(far)));
    }, (t) => t);
    wake();
  }
  /** the drop itself rides at the head of its line */
  function ring() {
    const F = R.fell, on = R.drop > 0 && F.length > 1 && poses[pose] === "hand";
    drip.toggleAttribute("data-show", on);
    if (!on) return;
    const i = Math.min(F.length - 1, Math.round(R.drop * (F.length - 1))), s = R.screen(R.put(F[i][0], F[i][1], R.ground(F[i][0], F[i][1]) + 16));
    if (s) drip.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`;
  }
  drops.forEach((b) => b.addEventListener("click", () => rain(Number(b.dataset.e), Number(b.dataset.n), b)));
  const looks = all("[data-look]");
  function look(k: string, go = true) {
    near = k;
    looks.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.look === k)));
    if (go) (turn = 0), (tip = 0), travel(1300), wake();
  }
  looks.forEach((b) => b.addEventListener("click", () => look(b.dataset.look!)));
  slide.addEventListener("input", () => {
    const v = Number(slide.value);
    told.textContent = v <= RIVER ? (zh ? "不堵江" : "River running free") : v >= SILL ? (zh ? "2398 米，往南翻出" : "2,398 m, over the sill") : zh ? `${v} 米` : `${v.toLocaleString("en")} m`;
    wake();
  });

  // ---- the page
  const read = () => {
    const mark = innerHeight * 0.6;
    let i = 0;
    steps.forEach((s, j) => {
      if (s.getBoundingClientRect().top <= mark) i = j;
    });
    take(i);
    if (poses[pose] === "water") wake();
    document.documentElement.toggleAttribute("data-past-opening", root.getBoundingClientRect().bottom < 80);
  };
  let due = 0;
  addEventListener("scroll", () => (due ||= requestAnimationFrame(() => ((due = 0), read()))), { passive: true });
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    wake();
  }).observe(stage);
  document.addEventListener("visibilitychange", wake);
  new MutationObserver(() => (paint(), wake())).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });

  // the texts that step back do so at once, not in a fade, when the page is first taken over
  root.setAttribute("data-cold", "");
  root.setAttribute("data-live", "");
  setTimeout(() => root.removeAttribute("data-cold"), 120);
  root.dataset.view = poses[0];
  steps[0]?.toggleAttribute("data-on", true);
  says[0]?.toggleAttribute("data-on", true);
  paint();
  measure();
  new ResizeObserver(() => (measure(), wake())).observe(stage);
  read();
  R.load(innerWidth < 768 ? 2 : 1, () => {
    // the ground comes twice: roughly at first, then with every ridge
    fine = root.hasAttribute("data-drawn");
    if (!fine && pose) {
      // a reader who has already gone on: the block sets out from where its picture stands
      const to = pose;
      pose = 0;
      Object.assign(R.look, goal());
      pose = to;
      travel(1700);
    }
    root.setAttribute("data-drawn", "");
    late();
    wake();
  }).catch((e) => ((fine = true), late(), root.setAttribute("data-lost", ""), console.warn(e)));
  canvas.addEventListener("webglcontextlost", () => root.removeAttribute("data-drawn"));
  // for the pictures taken of this page: every move at its end
  (root as HTMLElement & { relief?: unknown }).relief = {
    R,
    finish: async () => {
      if (R.look.south || lookOf(poses[pose], wide).south) await R.far();
      for (let i = 0; i < 3; i++) for (const m of [...moves]) m.step(1), (moves = moves.filter((q) => q !== m));
      for (let i = 0; i < 90; i++) flood(50);
      settled = true;
      R.render();
      name();
    },
    time: () => {
      const gl = canvas.getContext("webgl2")!, px = new Uint8Array(4), a = performance.now();
      for (let i = 0; i < 20; i++) R.render(), gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return (performance.now() - a) / 20;
    },
  };
}
