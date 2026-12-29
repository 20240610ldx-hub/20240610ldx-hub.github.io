/** Moves the dig with the page. One number, taken from the scroll, says how deep we are; the picture, the staff
 *  and the words all read it, so they cannot fall out of step. */
import { Picture, clamp, mixed, smooth, storming } from "./picture";

interface Part { from: number; to: number; open: number; t: string }
interface Core { crop: [number, number] | null; song: number | null; parts: Part[]; under: string; never: string }
/** metres of the face in each piece of cores.avif, and how many pieces lie side by side */
const PIECE = 4.8, PIECES = 8, DEEP = 14.5;

export async function initDig(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(q: string) => root.querySelector<T>(q);
  const all = (q: string) => [...root.querySelectorAll<HTMLElement>(q)];
  const stage = $("[data-stage]"), canvas = $<HTMLCanvasElement>("canvas");
  if (!stage || !canvas) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let made: Picture | null = null;
  try {
    made = await Picture.make(canvas);
  } catch (e) {
    console.warn(e);
  }
  if (!made) {
    // the texts stand one under another, each with its city's picture
    root.removeAttribute("data-live");
    all("[data-era]").forEach((s) => {
      const im = Object.assign(new Image(), { loading: "lazy", alt: "", className: "alone" });
      im.src = `/kaifeng/deep/${s.dataset.era}-1600.avif`;
      s.prepend(im);
    });
    return;
  }
  const P = made, zh = root.dataset.lang === "zh";
  const steps = all(".step"), poses = steps.map((s) => s.dataset.pose!), says = all("[data-say]");
  const starts = steps.map((s) => Number(s.style.getPropertyValue("--at")));
  const cores: Core[] = JSON.parse($("[data-cores-json]")!.textContent!);
  const coreEls = all("[data-core]"), soils = coreEls.map((c) => c.querySelector<HTMLElement>("[data-soil]")!), founds = coreEls.map((c) => c.querySelector<HTMLElement>("[data-found]")!);
  const depth = $("[data-depth]")!, levels = all("[data-lev]"), line = $<HTMLButtonElement>("[data-string]")!, lineAt = $("[data-at]")!, why = $("[data-why]")!;
  const whys = JSON.parse(why.dataset.whys ?? "[]") as string[];

  let W = 1, H = 1, want = 0, now = -1, pose = -1, seen = false, raf = 0, last = 0, sharp = 1, slow = 0, dirty = true;
  /** the hand: how deep the string hangs, and whether the Song remains are lined up */
  let string = 8, level = 0, levelWant = 0;
  let lay = { m: 30, w: 120, gap: 20, x: 40, y: 300 };

  /** how deep the page's scroll has brought us: 0 to 5 through the cities, then the earth coming back */
  function told(y: number) {
    const city = poses.indexOf("ming"), stack = poses.indexOf("stack"), apart = poses.indexOf("apart");
    const HOLD = 0.27, mid = (k: number) => (k === 0 ? 0.12 : starts[city + k - 1] + 0.42);
    let at = 0;
    for (let k = 1; k <= 5; k++) {
      const a = mid(k - 1) + HOLD, b = mid(k) - HOLD;
      if (y >= a) at = k - 1 + clamp((y - a) / (b - a));
    }
    const back = clamp((y - starts[stack] - 0.02) / 1.25), over = clamp((y - starts[apart]) / 1.45);
    let flood = 0;
    if (back > 0) {
      at = 5 * (1 - back);
      const leg = Math.min(4, Math.floor(at));
      flood = leg === 4 || leg === 0 ? 1 : 0;
    }
    return { at, back, flood, over, y };
  }

  function take(i: number) {
    if (i === pose) return;
    pose = i;
    root.dataset.view = poses[i];
    says.forEach((s, j) => s.toggleAttribute("data-on", j === i));
  }

  /** How far down the page may go: to the last city whose picture is here. When more of them come the page runs down
      through them to where the reader is, instead of springing there; until then it says that it is waiting. */
  let cap = 0, earth = false;
  const show = (y: number) => {
    const t = told(y);
    const busy = !P.ready ? "" : t.over > 0.3 ? (earth ? "" : zh ? "土柱还在路上|70" : "The cores are on their way|70") : t.at > cap + 0.06 && cap >= P.reach ? (zh ? "下面几层还在路上|150" : "The layers below are on their way|150") : "";
    if (busy !== (root.getAttribute("data-busy") ?? "")) busy ? root.setAttribute("data-busy", busy) : root.removeAttribute("data-busy");
    t.at = Math.min(t.at, cap);
    P.state = { at: t.at, flood: t.flood, dust: t.back > 0 ? 0.45 : 1, paper: smooth(0.04, 0.5, t.over) };
    // the words change over when the ground is half way between two cities
    const city = poses.indexOf("ming"), stack = poses.indexOf("stack"), apart = poses.indexOf("apart");
    take(y >= starts[poses.length - 1] - 0.1 ? poses.length - 1 : t.over > 0.12 ? apart : t.back > 0.03 ? stack : t.at < 0.5 ? 0 : city - 1 + Math.min(5, Math.round(t.at)));
    root.toggleAttribute("data-dim", t.over < 0.2 && (P.night > 0 || storming(t.at % 1, t.flood) > 0.3));
    root.toggleAttribute("data-page", t.over > 0);
    pieces(t.over);
    return t;
  };

  // ---- the pieces: cut from the drawn face where they stand, then set side by side
  function measureCores() {
    const wide = W >= 768, side = parseFloat(getComputedStyle(root).getPropertyValue("--edge")) || (wide ? 48 : 16);
    const n = cores.length, room = W - side * 2 - (wide ? 74 : 0);
    const words = Math.max(...says.slice(-2).map((s) => s.offsetTop + s.offsetHeight)), foot = wide ? 74 : 64;
    const top = words + (wide ? 74 : 40);
    const m = (H - top - foot) / DEEP, pitch = room / n, w = Math.min(pitch - (wide ? 20 : 7), PIECE * m);
    lay = { m, w, gap: pitch - w, x: side, y: top };
    root.style.setProperty("--m", `${P.m}px`);
    root.style.setProperty("--zero", `${P.zero}px`);
    cores.forEach((c, i) => {
      const el = coreEls[i], piece = cores.slice(0, i).filter((q) => q.crop).length, wm = w / m;
      el.style.setProperty("--w", `${w}px`);
      el.style.setProperty("--h", `${DEEP * m}px`);
      soils[i].querySelectorAll<HTMLElement>(".part").forEach((p, j) => {
        const { from, to } = c.parts[j];
        p.style.top = `${from * m}px`;
        p.style.height = `${(to - from) * m}px`;
        p.style.backgroundSize = `${PIECE * PIECES * m}px ${15 * m}px`;
        p.style.backgroundPosition = `${-(piece * PIECE + (PIECE - wm) / 2) * m}px ${-from * m}px`;
      });
    });
    line.style.setProperty("--s0", `${side - 6}px`);
    line.style.setProperty("--s1", `${wide ? side + 60 : side - 6}px`);
  }
  function pieces(over: number) {
    if (over <= 0) return;
    const go = smooth(0.24, 0.94, over), songs = cores.map((c) => c.song).filter((s): s is number => s !== null), deepest = Math.max(...songs);
    root.style.setProperty("--loose", String(smooth(0.5, 0.9, over)));
    root.style.setProperty("--named", String(smooth(0.82, 1, over)));
    cores.forEach((c, i) => {
      const mid = c.crop ? (c.crop[0] + c.crop[1]) / 2 : 50 + i;
      const x0 = (mid - P.left) * P.m, x1 = lay.x + (lay.w + lay.gap) * i + lay.w / 2;
      // the pieces leave one after another, outer ones first
      const g = smooth(0, 1, clamp(go * 1.3 - 0.3 * (1 - Math.abs(i - 4) / 4)));
      const m = Math.exp(mixed(Math.log(P.m), Math.log(lay.m), g)), k = m / lay.m;
      const lift = c.song !== null ? (8 - c.song) * lay.m * level : 0;
      const x = mixed(x0, x1, g) - (lay.w / 2) * k, y = mixed(P.zero, lay.y + lift, g);
      coreEls[i].style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${k.toFixed(4)})`;
      coreEls[i].style.opacity = c.song === null && level > 0 ? String(1 - 0.72 * level) : c.crop || g > 0.5 ? "1" : "0";
    });
    hang();
  }
  /** what each place holds at the depth of the string */
  function hang() {
    line.style.top = `${(lay.y + string * lay.m).toFixed(1)}px`;
    const own = level < 0.5;
    lineAt.textContent = own ? `${string.toFixed(1)} ${zh ? "米" : "m"}` : zh ? "宋代" : "Song";
    line.setAttribute("aria-valuenow", string.toFixed(1));
    cores.forEach((c, i) => {
      const d = own ? string : c.song;
      const hit = d === null ? undefined : c.parts.find((p) => d >= p.from - 0.051 && d <= p.to + 0.001);
      const text = !own ? (c.song === null ? "" : `${zh ? (c.song === 8 ? "约 8 米" : c.song === 11 ? "近 11 米" : `${c.song} 米`) : c.song === 8 ? "about 8 m" : c.song === 11 ? "nearly 11 m" : `${c.song} m`}`) : hit ? hit.t : c.never || (zh ? "没有记录" : "No record");
      if (founds[i].textContent !== text) founds[i].textContent = text;
      founds[i].classList.toggle("no", own && !hit);
    });
  }

  // ---- frames
  const frame = (t: number) => {
    raf = 0;
    if (!seen || document.hidden) return void (last = 0);
    const dt = last ? Math.min(60, t - last) : 16;
    last = t;
    const from = now;
    now = still.matches || now < 0 ? want : Math.abs(want - now) < 0.0006 ? want : now + (want - now) * (1 - Math.exp(-dt / 85));
    if (level !== levelWant) (level = still.matches ? levelWant : Math.abs(levelWant - level) < 0.004 ? levelWant : level + (levelWant - level) * (1 - Math.exp(-dt / 170))), (dirty = true);
    if (cap < P.reach) (cap = still.matches ? P.reach : Math.min(P.reach, cap + dt / 380)), (dirty = true);
    const moved = now !== from || dirty, q = moved ? show(now) : told(now);
    if (q.over < 0.5 || moved) {
      P.time += still.matches ? 0 : dt / 1000;
      if (q.over < 0.55) P.render();
    }
    if (moved) {
      root.style.setProperty("--now", (-P.front).toFixed(3));
      const d = (-P.front).toFixed(1);
      if (depth.dataset.d !== d) (depth.dataset.d = d), (depth.textContent = zh ? `${d} 米` : `${d} m`);
      levels.forEach((l) => l.toggleAttribute("data-shown", Number(l.dataset.lev) >= -P.front - 0.15));
    }
    dirty = false;
    // a machine that cannot keep up gets fewer pixels, not fewer frames
    slow = dt > 24 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 16 && sharp > 0.5) (sharp *= 0.8), (slow = 0), size();
    if (!still.matches && (q.over < 0.55 || now !== want || level !== levelWant)) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const wake = () => {
    if (!raf && seen) raf = requestAnimationFrame(frame);
  };
  const size = () => {
    P.size(W, H, Math.min(W < 768 ? 2 : 1.75, devicePixelRatio || 1) * sharp);
    dirty = true;
  };
  const measure = () => {
    W = stage.clientWidth;
    H = stage.clientHeight;
    size();
    measureCores();
    wake();
  };
  const paint = () => {
    P.colours(getComputedStyle(stage).getPropertyValue("--ground"), document.documentElement.dataset.mode === "dark");
    dirty = true;
    wake();
  };
  const read = () => {
    want = Math.max(0, -(root.getBoundingClientRect().top - 60) / innerHeight);
    document.documentElement.toggleAttribute("data-past-opening", root.getBoundingClientRect().bottom < 80);
    wake();
  };

  // ---- the reader's hand on the string
  const pull = (y: number) => {
    if (levelWant) set(0);
    string = clamp(Math.round(((y - stage.getBoundingClientRect().top - lay.y) / lay.m) * 10) / 10, 0, DEEP);
    dirty = true;
    wake();
  };
  let held = false;
  line.addEventListener("pointerdown", (e) => ((held = true), line.setPointerCapture(e.pointerId), pull(e.clientY)));
  line.addEventListener("pointermove", (e) => held && pull(e.clientY));
  for (const k of ["pointerup", "pointercancel"]) line.addEventListener(k, () => (held = false));
  // or it comes to where the columns are touched
  stage.addEventListener("click", (e) => {
    const y = e.clientY - stage.getBoundingClientRect().top - lay.y;
    if (y >= 0 && y <= DEEP * lay.m && told(now).over > 0.9 && !(e.target as Element).closest("button, a")) pull(e.clientY);
  });
  line.addEventListener("keydown", (e) => {
    const by = { ArrowDown: 0.1, ArrowUp: -0.1, PageDown: 1, PageUp: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    if (levelWant) set(0);
    string = clamp(Math.round((string + by) * 10) / 10, 0, DEEP);
    dirty = true;
    wake();
  });
  const zeros = all("[data-zero]");
  function set(i: number) {
    levelWant = i;
    if (i) string = 8;
    zeros.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    if (whys[i]) why.textContent = whys[i];
    dirty = true;
    wake();
  }
  zeros.forEach((b, i) => b.addEventListener("click", () => set(i)));

  let due = 0;
  addEventListener("scroll", () => (due ||= requestAnimationFrame(() => ((due = 0), read()))), { passive: true });
  new IntersectionObserver(([e]) => ((seen = e.isIntersecting), wake())).observe(stage);
  document.addEventListener("visibilitychange", wake);
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode"] });
  canvas.addEventListener("webglcontextlost", () => root.removeAttribute("data-drawn"));

  root.setAttribute("data-live", "");
  if (still.matches) P.live = 0;
  P.onload = () => {
    if (P.ready) root.setAttribute("data-drawn", "");
    dirty = true;
    wake();
  };
  paint();
  measure();
  new ResizeObserver(measure).observe(stage);
  read();
  now = want;
  show(now);
  // the six cities are here: the pieces of earth may come (KaifengView.astro)
  const next = () => {
    root.setAttribute("data-told", "");
    dispatchEvent(new Event("dig:told"));
    const im = new Image();
    im.src = "/kaifeng/deep/cores.avif";
    im.decode().catch(() => {}).then(() => ((earth = dirty = true), wake()));
  };
  P.load(next).catch((e) => {
    console.warn(e);
    if (!P.ready) root.setAttribute("data-lost", "");
    next();
  });
  // for the pictures and timings taken of this page
  (root as HTMLElement & { dig?: unknown }).dig = {
    P,
    finish: () => ((now = want), (level = levelWant), (dirty = true), show(now), P.render(), root.style.setProperty("--now", (-P.front).toFixed(3))),
    time: () => {
      const gl = canvas.getContext("webgl2")!, px = new Uint8Array(4), a = performance.now();
      for (let i = 0; i < 20; i++) P.render(), gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return (performance.now() - a) / 20;
    },
  };
}
