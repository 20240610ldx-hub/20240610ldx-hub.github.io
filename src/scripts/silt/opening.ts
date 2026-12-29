/** Moves the eye along the row with the page. One number, how far the page has been scrolled (in screens), says where
 *  the eye is, how far the silt has come down, what year the hills are at and what weather it is. */
import { View, clamp, mixed, smooth, type Eye, type Glass } from "./view";

interface Data { years: [number, number, number][]; then: number[]; now: number[]; flood: number[][]; at: { pair: number[]; row: number; pitch: number; flood: number[]; hand: number[] }; card: number }

export async function initSilt(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(q: string) => root.querySelector<T>(q)!;
  const all = <T extends HTMLElement = HTMLElement>(q: string) => [...root.querySelectorAll<T>(q)];
  const stage = $("[data-stage]"), canvas = $<HTMLCanvasElement>("canvas"), still = matchMedia("(prefers-reduced-motion: reduce)");
  let made: View | null = null;
  try {
    made = await View.make(canvas);
  } catch (e) {
    console.warn(e);
  }
  if (!made) {
    root.removeAttribute("data-live");
    all("[data-still]").forEach((s) => s.prepend(Object.assign(new Image(), { loading: "lazy", alt: "", src: `/silt/still-${s.dataset.still}.avif`, className: "alone" })));
    return;
  }
  const V = made, zh = root.dataset.lang === "zh", D: Data = JSON.parse($("[data-silt-json]").textContent!), A = D.at;
  const says = all("[data-say]"), K = Object.fromEntries(says.map((s, i) => [s.dataset.pose!, i])) as Record<string, number>;
  const starts = all(".step").map((s) => Number(s.style.getPropertyValue("--at")));
  const st = (k: string) => starts[K[k]];
  const tags = all("[data-tag]").map((el) => ({ el, x: Number(el.dataset.x), kind: el.dataset.tag!, i: Number(el.dataset.i ?? 0), big: el.querySelector<HTMLElement>("b") }));
  const tip = $("[data-tip]"), tipB = tip.querySelector("b")!, tipS = tip.querySelector("small")!;
  const picks = all<HTMLInputElement>("[data-pick]"), stir = $<HTMLButtonElement>("[data-stir]"), told = $("[data-told]"), outs = all<HTMLOutputElement>("[data-out]");
  const mm = (v: number) => (v < 99.5 ? v.toFixed(1) : v.toFixed(0)), unit = zh ? "毫米" : "mm";
  const row = D.years.map(([, h, kg], i) => [A.row + i * A.pitch, h / 1000, 1, kg] as Glass);
  const last = A.row + (D.years.length - 1) * A.pitch;

  let W = 1, H = 1, want = 0, now = -1, pose = -1, seen = false, raf = 0, before = 0, sharp = 1, slow = 0, dirty = true;
  /** the hand: which two years, how much silt is showing, and how far it has settled since it was stirred */
  let pair = picks.map((p) => Number(p.value)), shown = pair.map((y) => find(y)[1]), clock = 1;
  function find(y: number) {
    return D.years.find((r) => r[0] === y)!;
  }
  let eyes: Record<string, Eye> = {}, foot = 0.86;

  function measure() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    const wide = W >= 900;
    const below = (...k: string[]) => Math.max(...k.map((n) => says[K[n]].offsetTop + says[K[n]].offsetHeight));
    // a metre of glass stands between the words and the foot of the stage
    foot = wide ? 0.845 : 0.85;
    const line = foot * H, fit = (top: number, most: number) => clamp((line - top) / 1.1, 150, most * H);
    const sp = fit(wide ? 0.2 * H : below("glass", "settle") + 12, 0.6), sw = fit(below("old", "nineties", "green") + (wide ? 6 : 10), 0.54);
    const sf = fit(wide ? 0.2 * H : below("storm") + 12, 0.6), sh = fit(wide ? 0.2 * H : below("hand") + 12, 0.6);
    const eye = (x: number, ax: number, s: number, ln = line, tilt = 0.045): Eye => ({ x: x - ((ax - 0.5) * W) / s, y: (ln - H / 2) / s, s, tilt });
    const sn = Math.min(3.3 * H, W * (wide ? 0.86 / 0.6 : 0.97 / 0.72)), ax = wide ? 0.74 : 0.5;
    eyes = {
      mud: { x: A.pair[1], y: 0.52, s: Math.max(W, H) * 15, tilt: 0.02 },
      glass: eye((A.pair[0] + A.pair[1]) / 2, ax, sp),
      near: eye((A.pair[0] + A.pair[1]) / 2 + (wide ? -0.045 : 0.012), wide ? 0.52 : 0.5, sn, wide ? H - Math.max(0.36 * H, says[K.near].offsetHeight + 60 + 0.06 * sn) : H - says[K.near].offsetHeight - 40 - 0.06 * sn, 0.012),
      first: eye(A.row, wide ? 0.42 : 0.4, sw),
      last: eye(last, wide ? 0.8 : 0.72, sw),
      storm: eye((A.flood[0] + A.flood[1]) / 2, ax, sf),
      hand: eye((A.hand[0] + A.hand[1]) / 2, ax, sh),
    };
    size();
    wake();
  }
  /** between two places the zoom is even and the path straight to the eye */
  function go(a: Eye, b: Eye, t: number): Eye {
    const s = Math.exp(mixed(Math.log(a.s), Math.log(b.s), t)), k = Math.abs(Math.log(a.s / b.s)) < 0.02 ? t : (1 / s - 1 / a.s) / (1 / b.s - 1 / a.s);
    return { x: mixed(a.x, b.x, k), y: mixed(a.y, b.y, k), s, tilt: mixed(a.tilt, b.tilt, t) };
  }

  function plan(y: number) {
    const g = st("glass"), se = st("settle"), n = st("near"), o = st("old"), sto = st("storm"), h = st("hand");
    const out = smooth(0.12, g + 0.1, y), close = smooth(n - 0.15, n + 0.45, y), away = smooth(o - 0.12, o + 0.42, y);
    const walk = clamp((y - o - 0.36) / (sto - 0.05 - o - 0.36)), over = smooth(sto - 0.05, sto + 0.5, y), end = smooth(h - 0.12, h + 0.45, y);
    // slower at both ends of the walk
    const w = walk < 0.06 ? (walk * walk) / 0.12 : walk > 0.94 ? 1 - ((1 - walk) * (1 - walk)) / 0.12 : walk;
    const stride = go(eyes.first, eyes.last, clamp((w - 0.03) / 0.94 + 0.0));
    let e = go(eyes.mud, eyes.glass, out);
    if (close > 0) e = go(eyes.glass, eyes.near, close);
    if (away > 0) e = go(eyes.near, walk > 0 ? stride : eyes.first, away);
    if (over > 0) e = go(eyes.last, eyes.storm, over);
    if (end > 0) e = go(eyes.storm, eyes.hand, end);
    // the year under the middle of the page while walking
    const yr = 1956 + (e.x + (0.12 * W) / e.s - A.row) / A.pitch;
    return {
      e, out, close, away, over, end, yr,
      settled: clamp((y - se - 0.02) / 0.95),
      cards: clamp((y - n - 0.3) / 0.5),
      terraces: smooth(1960, 2006, yr), plants: smooth(1984, 2024, yr) ** 1.25,
      storm: smooth(sto + 0.02, sto + 0.42, y) * (1 - smooth(h - 0.2, h + 0.3, y)),
      along: clamp((e.x + 0.6) / (A.hand[1] + 1.0)),
    };
  }
  type Plan = ReturnType<typeof plan>;

  function take(i: number) {
    if (i === pose) return;
    pose = i;
    root.dataset.view = says[i].dataset.pose;
    says.forEach((s, j) => s.toggleAttribute("data-on", j === i));
  }
  const put = (el: HTMLElement, x: number, y: number) => (el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);

  function show(y: number) {
    const q = plan(y);
    V.eye = q.e;
    V.now = { terraces: q.terraces, plants: q.plants, storm: q.storm };
    V.along = q.along;
    const T = q.settled, S = still.matches ? (T > 0 ? 1 : 0) : T;
    V.glasses = [
      [A.pair[0], D.then[1] / 1000, S, D.then[0]], [A.pair[1], D.now[1] / 1000, S, D.now[0]],
      ...row,
      ...D.flood.map(([kg, h], i) => [A.flood[i], h / 1000, 1, kg] as Glass),
      ...pair.map((yy, i) => [A.hand[i], shown[i] / 1000, clock, find(yy)[2]] as Glass),
    ];
    const n = [D.then[1], D.now[1]].map((h) => Math.round(h / D.card));
    const vis = smooth(0.35, 0.6, q.close) * (1 - smooth(0.2, 0.5, q.away));
    V.piles = n.map((k, i) => [A.pair[i] - 0.1245, Math.round(k * clamp(q.cards * 1.02)), vis]);
    const i = y >= st("hand") - 0.02 ? K.hand : y >= st("storm") + 0.06 ? K.storm : y >= st("near") + 0.02 ? (q.away > 0.35 ? (q.yr < 1978.5 ? K.old : q.yr < 1999.5 ? K.nineties : K.green) : K.near) : y >= st("settle") + 0.02 ? K.settle : q.out > 0.62 ? K.glass : K.mud;
    take(i);
    root.toggleAttribute("data-go", q.out > 0.14 && q.out <= 0.62);
    root.toggleAttribute("data-dim", V.night > 0 || q.storm > 0.45);
    label(q);
    return q;
  }
  /** what is cut into the stone under each glass */
  function label(q: Plan) {
    const s = q.e.s, base = V.at(0, 0).y + 0.062 * s + (W >= 900 ? 9 : 6), row0 = s < H, rise = clamp(1 - Math.pow(1 - q.settled, 1.5));
    for (const t of tags) {
      const p = V.at(t.x, 0), on = p.x > -90 && p.x < W + 90 && s < Math.min(H * 1.2, eyes.near.s * 0.72) && (t.kind !== "year" || row0) ;
      t.el.toggleAttribute("data-on", on && (t.kind !== "pair" || q.out > 0.9));
      if (on) put(t.el, p.x, base);
      if (t.kind === "pair" && t.big) {
        const v = [D.then[1], D.now[1]][t.i], u = q.settled >= 1 ? v : v * smooth(0, 0.97, q.settled) * (rise > 0 ? 1 : 0), txt = q.settled > 0.01 ? `${mm(u)} ${unit}` : "";
        if (t.big.textContent !== txt) t.big.textContent = txt;
      }
      if (t.kind === "hand" && t.big) {
        const txt = `${mm(shown[t.i])} ${unit}`;
        if (t.big.textContent !== txt) t.big.textContent = txt;
      }
    }
    // near to, the figure stands beside the silt itself
    for (const [i, el] of nears.entries()) {
      const p = V.at(A.pair[i] + 0.066, [D.then[1], D.now[1]][i] / 1000);
      el.style.opacity = String(smooth(0.7, 1, q.close) * (1 - smooth(0, 0.2, q.away)));
      put(el, p.x, p.y);
    }
  }
  const nears = all("[data-near]");

  // ---- frames
  const frame = (t: number) => {
    raf = 0;
    if (!seen || document.hidden) return void (before = 0);
    const dt = before ? Math.min(60, t - before) : 16, calm = still.matches;
    before = t;
    now = calm || now < 0 ? want : Math.abs(want - now) < 0.0005 ? want : now + (want - now) * (1 - Math.exp(-dt / 95));
    if (clock < 1) clock = calm ? 1 : Math.min(1, clock + dt / 6500);
    pair.forEach((y, i) => {
      const to = find(y)[1];
      shown[i] = calm || Math.abs(to - shown[i]) < 0.04 ? to : shown[i] + (to - shown[i]) * (1 - Math.exp(-dt / 160));
    });
    if (!calm) {
      V.time += dt / 1000;
      const v = (dt / 1000) * (46 / V.eye.s);
      V.flow[0] += v;
      V.flow[1] += v * 0.34;
    }
    show(now);
    V.render();
    dirty = false;
    slow = dt > 24 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 16 && sharp > 0.5) (sharp *= 0.8), (slow = 0), size();
    if (!calm || now !== want) raf = requestAnimationFrame(frame);
    else before = 0;
  };
  const wake = () => {
    if (!raf && seen) raf = requestAnimationFrame(frame);
  };
  const size = () => {
    V.size(W, H, Math.min(W < 768 ? 2 : 1.75, devicePixelRatio || 1) * sharp);
    dirty = true;
  };
  const paint = () => {
    V.night = document.documentElement.dataset.mode === "dark" ? 1 : 0;
    dirty = true;
    wake();
  };
  const read = () => {
    const r = root.getBoundingClientRect();
    want = Math.max(0, -(r.top - 60) / innerHeight);
    document.documentElement.toggleAttribute("data-past-opening", r.bottom < 80);
    wake();
  };

  // ---- the hand
  const tell = () => {
    const [a, b] = pair.map(find), hi = Math.max(a[1], b[1]), lo = Math.min(a[1], b[1]), k = hi / lo;
    told.textContent = pair[0] === pair[1] ? (zh ? "两只筒里是同一年的水。" : "Both hold the water of the same year.") : k < 1.05 ? (zh ? "两年差不多一样浑。" : "The two years were about equally muddy.") : zh ? `${a[1] > b[1] ? pair[0] : pair[1]} 年的沙是另一年的 ${k.toFixed(1)} 倍。` : `${a[1] > b[1] ? pair[0] : pair[1]} left ${k.toFixed(1)} times as much as the other.`;
    outs.forEach((o, i) => (o.textContent = zh ? `${pair[i]} 年` : String(pair[i])));
    tags.filter((t) => t.kind === "hand").forEach((t) => (t.el.querySelector("small")!.textContent = zh ? `${pair[t.i]} 年` : String(pair[t.i])));
    picks.forEach((p, i) => p.setAttribute("aria-valuetext", `${pair[i]}, ${mm(find(pair[i])[1])} ${unit}`));
  };
  picks.forEach((p, i) => p.addEventListener("input", () => ((pair[i] = Number(p.value)), tell(), wake())));
  stir.addEventListener("click", () => ((clock = 0), wake()));
  // any year in the row says what it holds
  stage.addEventListener("pointermove", (e) => {
    const r = stage.getBoundingClientRect(), x = V.eye.x + (e.clientX - r.left - W / 2) / V.eye.s, i = Math.round((x - A.row) / A.pitch);
    const on = V.eye.s < H && i >= 0 && i < row.length && Math.abs(x - row[i][0]) < A.pitch / 2 && e.clientY - r.top > H * 0.3;
    tip.toggleAttribute("data-on", on);
    if (!on) return;
    const [y, h] = D.years[i], p = V.at(row[i][0], 0);
    tipB.textContent = `${mm(h)} ${unit}`;
    tipS.textContent = zh ? `${y} 年` : String(y);
    put(tip, p.x, p.y + 0.062 * V.eye.s + (W >= 900 ? 9 : 6));
  });
  stage.addEventListener("pointerleave", () => tip.removeAttribute("data-on"));

  let due = 0, moved = 0;
  V.quiet = async () => {
    do await new Promise((r) => setTimeout(r, 180));
    while (performance.now() - moved < 420);
  };
  addEventListener("scroll", () => ((moved = performance.now()), tip.removeAttribute("data-on"), (due ||= requestAnimationFrame(() => ((due = 0), read())))), { passive: true });
  new IntersectionObserver(([e]) => ((seen = e.isIntersecting), wake())).observe(stage);
  document.addEventListener("visibilitychange", wake);
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  canvas.addEventListener("webglcontextlost", () => root.removeAttribute("data-drawn"));

  root.setAttribute("data-live", "");
  V.onload = () => ((dirty = true), wake());
  paint();
  measure();
  new ResizeObserver(measure).observe(stage);
  document.fonts?.ready.then(measure);
  tell();
  read();
  now = want;
  show(now);
  V.render();
  // the water needs no pictures; the hills must be there before the eye draws back
  root.setAttribute("data-drawn", "");
  const ready = () => root.setAttribute("data-full", "");
  V.load(ready).catch((e) => (console.warn(e), ready()));
  // for the pictures and timings taken of this page
  (root as HTMLElement & { silt?: unknown }).silt = {
    V,
    finish: () => ((now = want), show(now), V.render()),
    time: () => {
      const gl = canvas.getContext("webgl2")!, px = new Uint8Array(4), a = performance.now();
      for (let i = 0; i < 20; i++) V.render(), gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return (performance.now() - a) / 20;
    },
  };
}
