/**
 * The home page's landscape and the page around it: scrolling walks into the valley and lets the day
 * go by, the pointer leans the view, and resting on a place clears a space in the signs for one
 * sentence of the work that place stands for, which leads back to where it is written.
 * Nine small things are hidden in it; the page counts those a visitor has come upon.
 */
import { linkTo, type Words } from "../../lib/land";
import { stage, type Hit, type Place, type Stage } from "./stage";

interface Info {
  id: string;
  /** the pieces the place stands for, and the page of each it quotes */
  titles: string[];
  pages: string[];
}
interface Text {
  places: Info[];
  windows: { from: string; text: string; href: string }[];
  cited: { text: string; href: string }[];
  eggs: Record<string, string>;
  found: string;
  back: string;
  hear: string;
  shelf: string;
  interview: string;
}
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** which hidden thing a place gives away when it is clicked */
const EGG: Partial<Record<Place, string>> = { crane: "crane", viaduct: "train", train: "train", cat: "cat", boat: "boat", water: "lantern", tree: "leaves", kite: "kite", disc: "light", window: "window" };
const KEY = "land-found";

export async function initLand(root: HTMLElement) {
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector(s) as T;
  const html = document.documentElement, text: Text = JSON.parse($("[data-text]").textContent!);
  const canvas = $<HTMLCanvasElement>("canvas"), pin = $("[data-pin]"), words_ = $("[data-words]"), note = $<HTMLAnchorElement>("[data-note]"), tally = $("[data-tally]"), pause = $<HTMLButtonElement>("[data-pause]");
  const cue = root.querySelector<HTMLElement>("[data-cue]");
  const hourBtns = [...root.querySelectorAll<HTMLButtonElement>("[data-hour]")];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let st: Stage;
  try {
    st = await stage(canvas, root.dataset.sheets!, getComputedStyle(canvas).fontFamily);
  } catch {
    root.classList.remove("is-arming");
    root.dataset.failed = "";
    return;
  }
  const s = st.state;
  root.classList.remove("is-arming");
  root.dataset.live = "";
  st.fit();
  if (still) s.born = 1;

  // ---- walking in: four unhurried plateaus (dawn → day → dusk → night) with wide, readable wave transitions
  const dark = () => html.dataset.mode === "dark";
  const PLATEAU = [0.0, 0.35, 0.65, 0.95] as const;
  let bias = 0, biasTo = 0, far = 0, walk = 0, theme = "", activeHour = -1;
  const walked = () => {
    const b = root.getBoundingClientRect();
    return clamp(-b.top / Math.max(1, b.height - innerHeight));
  };
  /** piecewise dwell-and-sweep curve: wide transition bands (~96svh each) so the Bayer wave unfolds clearly */
  const baseHourAt = (p: number) =>
    dark()
      ? 3 - smooth(0.16, 0.68, p)
      : smooth(0.1, 0.3, p) + smooth(0.4, 0.6, p) + smooth(0.7, 0.9, p);
  /** the hours go round: after night comes dusk again, and then day */
  const hourAt = (p: number) => {
    const h = (((baseHourAt(p) + bias) % 6) + 6) % 6;
    return h > 3 ? 6 - h : h;
  };
  const jumpHour = (target: number) => {
    hush();
    const travel = root.offsetHeight - innerHeight;
    if (!still && !dark() && travel > 40) {
      biasTo = 0;
      const top = root.getBoundingClientRect().top + scrollY + PLATEAU[target] * travel;
      window.scrollTo({ top: Math.max(0, Math.round(top)), behavior: "smooth" });
    } else {
      const base = baseHourAt(far);
      biasTo = target - base;
    }
    cue?.setAttribute("data-gone", "");
    wake();
  };
  hourBtns.forEach((btn) => btn.addEventListener("click", () => jumpHour(Number(btn.dataset.hour))));
  const settle = (dt: number) => {
    const to = still ? 0 : walked(), k = 1 - Math.exp(-dt * 3.4);
    far += (to - far) * (dt > 0.5 ? 1 : k);
    bias += (biasTo - bias) * (1 - Math.exp(-dt * 1.5));
    s.hour = hourAt(far);
    s.dolly = smooth(0, 1, far);
    walk = 0.5 * clamp((innerWidth / innerHeight) / 1.6, 0.22, 1) * smooth(0.06, 1, far); // towards the lit windows
    const gone = smooth(0.03, 0.16, far);
    words_.style.opacity = String(1 - gone);
    words_.style.translate = `0 ${(-smooth(0.01, 0.22, far) * 14).toFixed(2)}vh`;
    words_.style.visibility = gone > 0.99 ? "hidden" : "";
    s.quietFade = 1 - gone;
    const b = canvas.getBoundingClientRect(), t = words_.firstElementChild?.getBoundingClientRect();
    s.quiet = t && s.quietFade > 0.01 ? [t.left - b.left - 16, t.top - b.top - 16, t.right - b.left + 8, t.bottom - b.top + 12] : [0, 0, 0, 0];
    if (cue) cue.toggleAttribute("data-gone", far > 0.018 || Math.abs(biasTo) > 0.05);
    const shownHour = Math.round(s.hour);
    if (shownHour !== activeHour) {
      activeHour = shownHour;
      hourBtns.forEach((btn, i) => btn.setAttribute("aria-pressed", String(i === shownHour)));
    }
    const now = st.night() ? "slate" : "ivory";
    if (now !== theme) {
      root.dataset.theme = theme = now;
      dispatchEvent(new Event("scroll")); // the header looks again at what it lies on
    }
    html.toggleAttribute("data-over-land", root.getBoundingClientRect().bottom > 84);
  };

  // ---- leaning
  const aim = [0, 0];
  if (matchMedia("(hover: hover)").matches && !still)
    addEventListener("pointermove", (e) => ([aim[0], aim[1]] = [(e.clientX / innerWidth - 0.5) * 0.052, -(e.clientY / innerHeight - 0.5) * 0.028]), { passive: true });

  // ---- one sentence at a time
  let words: Words | undefined, asked: Promise<void> | undefined, showing = "", typing = 0, clearTo = 0, on = { x: 0, y: 0 };
  const turn: Record<string, number> = {};
  const ask = () => (asked ??= fetch(root.dataset.words!).then((r) => r.json()).then((w) => void (words = w)));
  const write = (kicker: string, line: string, href: string, x: number, y: number, at: Hit, back = text.back) => {
    clearTimeout(typing);
    const says = note.querySelector<HTMLElement>("[data-says]")!;
    note.querySelector("[data-from]")!.textContent = kicker;
    note.querySelector("[data-back]")!.textContent = back;
    note.href = href;
    note.hidden = false;
    says.textContent = line;
    // set its size by the whole line, then let it be written
    const w = note.offsetWidth, h = note.offsetHeight, box = pin.getBoundingClientRect(), head = 96;
    // above what is pointed at where there is room, else below it
    const [top, foot] = [at.top ?? y, at.foot ?? y], over = top - h - 44 > head ? top - h / 2 - 44 : foot + h / 2 + 52;
    on = { x: clamp(x, w / 2 + 28, box.width - w / 2 - 28), y: clamp(over, h / 2 + head, box.height - h / 2 - 56) };
    // never over the page's own words: under them instead
    const [l, t, r, b] = s.quiet;
    if (r > l && on.x - w / 2 < r && on.x + w / 2 > l && on.y - h / 2 < b && on.y + h / 2 > t) on.y = Math.min(b + h / 2 + 18, box.height - h / 2 - 56);
    note.style.left = `${on.x}px`;
    note.style.top = `${on.y}px`;
    s.focus = [on.x, on.y, w / 2 + 30, h / 2 + 24];
    clearTo = 1;
    note.dataset.on = "";
    if (still) return;
    says.innerHTML = "";
    const chars = [...line], seen = document.createElement("span"), rest = document.createElement("span");
    rest.className = "rest";
    says.append(seen, rest);
    const step = Math.max(1, Math.round(chars.length / 34));
    let i = 0;
    const next = () => {
      i = Math.min(chars.length, i + step);
      seen.textContent = chars.slice(0, i).join("");
      rest.textContent = chars.slice(i).join("");
      if (i < chars.length) typing = window.setTimeout(next, 22);
    };
    next();
  };
  const hush = () => {
    showing = "";
    clearTo = 0;
    delete note.dataset.on;
    clearTimeout(typing);
  };
  const speak = async (what: Hit, x: number, y: number) => {
    const key = `${what.place}${what.n ?? ""}`;
    if (key === showing) return;
    showing = key;
    if (what.place === "window") {
      const v = text.windows[what.n!];
      return write(`${v.from} · ${text.interview}`, v.text, v.href, x, y, what, text.hear);
    }
    const i = text.places.findIndex((p) => p.id === ({ train: "viaduct" } as Record<string, string>)[what.place] || p.id === what.place);
    if (i < 0) return hush();
    await ask();
    if (showing !== key || !words) return;
    const list = words[i], n = (turn[key] = ((turn[key] ?? Math.floor(Math.random() * list.length)) + 1) % list.length), [page, line] = list[n];
    write(text.places[i].titles[page], line, linkTo(text.places[i].pages[page], line), x, y, what);
  };

  // ---- the hidden things
  const found = new Set<string>();
  try {
    (JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]).forEach((e) => e in text.eggs && found.add(e));
  } catch {
    /* a private window keeps nothing */
  }
  let said = 0;
  const count = () => (tally.textContent = text.found.replace("{n}", String(found.size)).replace("{all}", String(Object.keys(text.eggs).length)));
  const discover = (egg: string) => {
    const first = !found.has(egg);
    found.add(egg);
    try {
      localStorage.setItem(KEY, JSON.stringify([...found]));
    } catch {
      /* it only means counting afresh next time */
    }
    tally.textContent = text.eggs[egg];
    tally.toggleAttribute("data-new", first);
    clearTimeout(said);
    said = window.setTimeout(count, 5200);
  };
  count();
  const act = (what: Hit, x: number, y: number) => {
    if (what.place === "crane") s.fled = 1;
    if ((what.place === "viaduct" || what.place === "train") && s.train < 0) s.train = 0;
    if (what.place === "cat") s.catUp = 1;
    if (what.place === "water") st.float(x, y);
    if (what.place === "tree") st.shake(still ? 0 : 228);
    if (what.place === "disc") biasTo += 1;
    if (what.place === "window") s.lit.has(what.n!) ? s.lit.delete(what.n!) : s.lit.add(what.n!);
    if (what.place === "boat") {
      const c = text.cited[Math.floor(Math.random() * text.cited.length)];
      showing = "boat";
      write(text.eggs.boat, c.text, c.href, x, y, what, text.shelf);
    }
    const egg = EGG[what.place];
    if (egg) discover(egg);
    wake();
  };

  let rest = 0;
  const local = (e: PointerEvent | MouseEvent) => {
    const b = canvas.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top] as const;
  };
  const LIVE = new Set<Place>(["crane", "train", "cat", "tree", "kite", "disc", "window", "boat", "water", "viaduct"]);
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const [x, y] = local(e), hit = st.find(x, y), key = `${hit.place}${hit.n ?? ""}`;
    canvas.style.cursor = LIVE.has(hit.place) ? "pointer" : "";
    if (key === showing) return clearTimeout(rest);
    clearTimeout(rest);
    rest = window.setTimeout(() => (["water", "disc", "crane", "cat", "kite"].includes(hit.place) ? hush() : void speak(hit, x, y)), showing ? 380 : 260);
    wake();
  });
  canvas.addEventListener("pointerleave", (e) => {
    clearTimeout(rest);
    if (e.relatedTarget !== note) rest = window.setTimeout(hush, 200);
  });
  note.addEventListener("pointerenter", () => clearTimeout(rest));
  /** the places that bring up a sentence when they are clicked */
  const speaks = (p: Place) => p === "window" || p === "boat" || p === "train" || text.places.some((q) => q.id === p);
  canvas.addEventListener("click", (e) => {
    const [x, y] = local(e), hit = st.find(x, y);
    clearTimeout(rest);
    act(hit, x, y);
    if (hit.place !== "boat" && (e as PointerEvent).pointerType === "touch") ["water", "disc", "crane", "cat", "kite"].includes(hit.place) ? hush() : void speak(hit, x, y);
    // a click where nothing speaks puts the sentence away
    if (!speaks(hit.place) && "on" in note.dataset) {
      hush();
      wake();
    }
  });
  // so does Esc, and a press anywhere off the sentence and off the picture
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !("on" in note.dataset)) return;
    clearTimeout(rest);
    hush();
    wake();
  });
  addEventListener("pointerdown", (e) => {
    if (!("on" in note.dataset)) return;
    const t = e.target as Node;
    if (t === canvas || note.contains(t)) return;
    clearTimeout(rest);
    hush();
    wake();
  });

  // ---- the clock
  const winter = [11, 0, 1].includes(new Date().getMonth());
  let frame = 0, then = 0, shown = true, held = still, next = 9;
  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(0.1, (now - then) / 1000);
    // half the screen's rate is plenty for signs
    if (dt < 0.024 && !still) return void (frame = requestAnimationFrame(tick));
    then = now;
    settle(dt);
    const run = held ? 0 : dt;
    s.born = Math.min(1, s.born + dt * 0.62);
    s.pan[0] += (aim[0] + walk - s.pan[0]) * (1 - Math.exp(-dt * 3.2));
    s.pan[1] += (aim[1] - s.pan[1]) * (1 - Math.exp(-dt * 3.2));
    s.clear += (clearTo - s.clear) * (1 - Math.exp(-dt * 9));
    if (s.train >= 0) {
      s.train += run * 0.085;
      if (Math.random() < run * 5) st.puff();
      if (s.train > 1) s.train = -1;
    } else if (!held && s.time > next) {
      s.train = 0;
      next = s.time + 34;
    }
    if (!held && Math.random() < run * 0.22) st.shake(1);
    s.snow += ((winter ? smooth(2.4, 3, s.hour) : 0) - s.snow) * (1 - Math.exp(-dt * 0.8));
    st.draw(run);
    if (shown && (!held || Math.abs(far - (still ? 0 : walked())) > 1e-4 || s.born < 1 || Math.abs(s.clear - clearTo) > 0.004 || Math.abs(bias - biasTo) > 0.004)) frame = requestAnimationFrame(tick);
  };
  function wake() {
    if (frame || !shown) return;
    then = performance.now() - 30;
    frame = requestAnimationFrame(tick);
  }
  const hold = (v: boolean) => {
    held = v;
    pause.setAttribute("aria-pressed", String(v));
    const name = v ? pause.dataset.play! : pause.dataset.hold!;
    pause.setAttribute("aria-label", name);
    pause.dataset.tooltip = name;
    wake();
  };
  pause.addEventListener("click", () => hold(!held));
  addEventListener("scroll", () => {
    if (far > 0.02 || walked() > 0.02) showing && hush();
    wake();
  }, { passive: true });
  new ResizeObserver(() => {
    if (st.fit()) {
      hush();
      wake();
    }
  }).observe(canvas);
  new IntersectionObserver(([e]) => {
    shown = e.isIntersecting;
    wake();
  }).observe(root);
  new MutationObserver(wake).observe(html, { attributes: true, attributeFilter: ["data-mode"] });
  far = still ? 0 : walked();
  settle(1);
  if (still) hold(true);
  wake();
}
