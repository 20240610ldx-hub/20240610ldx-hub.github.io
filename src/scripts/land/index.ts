/**
 * The home page's landscape and the page around it: scrolling walks into the valley and lets the day
 * go by, the pointer leans the view, and resting on a place clears a space in the signs for one
 * sentence of the work that place stands for, which leads back to where it is written.
 * It is the season there that it is in Wuhan, and on six days of the year something is kept; the rest of the year can
 * be had by moving along it (year.ts, festival.ts). The hours spread from the sun, the seasons come with the wind.
 * Eleven small things are hidden in it; the page counts those a visitor has come upon. One is a magnifying
 * glass, and through it goes the way to the character landscape (loupe.ts, enter.ts); another is that what is
 * typed on the keyboard comes down into the picture.
 */
import { linkTo, type Words } from "../../lib/land";
import { stage, type Hit, type Place, type Stage } from "./stage";
import { loupe } from "./loupe";
import { known } from "./strokes";
import { HOUR, yearOf, type Feast } from "./year";
import type { Sky } from "./weather";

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
  /** what is said of the seasons and of the days that are kept, each a name and a line */
  year: { seasons: [string, string][]; feasts: Record<Feast, [string, string]>; skies: Partial<Record<Sky, string>>; now: string };
  /** the way into the character landscape */
  type: { href: string; name: string[]; go: string; tap: string; seek: string; drag: string };
}
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** which hidden thing a place gives away when it is clicked */
const EGG: Partial<Record<Place, string>> = { crane: "crane", viaduct: "train", train: "train", cat: "cat", boat: "boat", water: "lantern", tree: "leaves", kite: "kite", disc: "light", window: "window", glass: "glass" };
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
    // the still goes up behind the header as well
    const over = () => html.toggleAttribute("data-over-land", root.getBoundingClientRect().bottom > 84);
    addEventListener("scroll", over, { passive: true });
    return over();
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

  // ---- the magnifying glass, and the way through it
  const mono = getComputedStyle(canvas).fontFamily, glass = loupe(pin, st, mono, getComputedStyle(root).fontFamily, { name: text.type.name, go: matchMedia("(hover: hover)").matches ? text.type.go : text.type.tap }, (at, r) => void through(at, r), () => (count(), wake()));
  let going = false;
  const through = async (at: [number, number], r: number, zoom = 2.4) => {
    if (going) return;
    going = true;
    hush();
    if (still) return void (location.href = text.type.href);
    try {
      const m = await import("./enter");
      const b = canvas.getBoundingClientRect(), eye: [number, number] = [at[0] + b.left, at[1] + b.top];
      await m.ready(mono);
      const gone = m.enter(st, mono, glass.read, eye, r, zoom, text.type.href);
      glass.put();
      await gone;
    } catch {
      location.href = text.type.href;
    }
    going = false;
  };
  const warm = () => void (still || import("./enter").then((m) => m.ready(mono)).catch(() => {}));
  const pickUp = (x: number, y: number, finger: boolean) => {
    glass.take(x, y, finger);
    wake();
    discover("glass");
    clearTimeout(said);
    tally.textContent = finger ? text.type.drag : text.type.seek;
    warm();
    if (!document.querySelector(`link[href="${text.type.href}"][rel=prefetch]`)) document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href: text.type.href }));
  };

  // ---- typing: a line of it comes down letter by letter, where it is typed
  let column = 0, line = 0, typedAt = 0, last5 = "";
  addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement;
    if (e.key === "Escape" && glass.held) return glass.put();
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || !shown || held || t.closest?.("input, textarea, select, [contenteditable], [role=listbox], dialog")) return;
    if (e.key === " " || !known(e.key)) return;
    const now = performance.now();
    if (now - typedAt > 1600 || line > 26) [column, line] = [st.column(), 0];
    typedAt = now;
    st.type(e.key, column + line++);
    if (line === 1) discover("keys");
    last5 = (last5 + e.key.toLowerCase()).slice(-10);
    if (last5.endsWith("asc") || last5.endsWith("zish")) warm();
    if (last5.endsWith("ascii") || last5 === "zishanshui") {
      const [x, y] = st.hidden();
      setTimeout(() => void through([x, y], 8, 1), 900);
    }
    wake();
  });

  // ---- the year: a line one can move along. A season is brought by the wind; a day that is kept brings its hour with it
  const strip = $("[data-year]"), slide = strip.querySelector("input")!, year = yearOf(Date.now()), quarter = (u: number) => Math.min(3, Math.floor(u * 4));
  s.season = s.next = quarter(year.at);
  /** a feast that has been asked for and waits until its season and its hour are there */
  let feast: Feast | "" = "", waits: Feast | "" = "", since = 0;
  const told = new Set<string>();
  let toldAt = -9999;
  const tell = (words: string, long = 5200) => {
    toldAt = performance.now();
    clearTimeout(said);
    tally.textContent = words;
    said = window.setTimeout(count, long);
  };
  const saying = (u: number, name: Feast | "") => (name ? text.year.feasts[name] : text.year.seasons[quarter(u)]).join(text.year.seasons[0][1].match(/[a-z]/) ? ". " : "，");
  const shown_ = (u: number, name: Feast | "") => {
    strip.style.setProperty("--at", String(u));
    slide.value = String(Math.round(u * 364));
    slide.setAttribute("aria-valuetext", name ? text.year.feasts[name][0] : text.year.seasons[quarter(u)][0]);
    strip.querySelectorAll<HTMLElement>("[data-season]").forEach((e, i) => e.toggleAttribute("data-on", i === quarter(u)));
    strip.querySelectorAll<HTMLElement>("[data-feast]").forEach((e) => e.toggleAttribute("data-on", e.dataset.feast === name));
  };
  let turnTo = s.season;
  const go = (u: number, name: Feast | "", quiet = false) => {
    const q = quarter(u), was = turnTo;
    shown_(u, name);
    hush();
    cue?.setAttribute("data-gone", "");
    if (q !== was) [turnTo, s.wind] = [q, q > was ? 1 : -1];
    if (name !== feast) {
      // a day brings its hour, and takes it away again
      biasTo = name ? HOUR[name] - baseHourAt(far) : feast && Math.abs(biasTo - (HOUR[feast] - baseHourAt(far))) < 0.3 ? 0 : biasTo;
      [feast, waits, since] = [name, name, 0];
    }
    if (!quiet || name) tell(saying(u, name), name ? 7000 : 5200);
    wake();
  };
  /** what is asked for comes when there is room for it: one wind after the other, and a feast when it is dark enough for it */
  const keep = (dt: number) => {
    if (still) [s.season, s.next, s.gale] = [turnTo, turnTo, 0];
    else if (!s.gale && s.next === s.season && turnTo !== s.season) s.next = turnTo;
    since += dt;
    // a word when the weather turns, if nothing else is being said, and once for each
    const sky = st.weather.now;
    if (sky.kind !== "fair" && sky.much > 0.35 && !told.has(sky.kind) && performance.now() - toldAt > 5600 && !glass.held) {
      told.add(sky.kind);
      tell(text.year.skies[sky.kind]!, 4200);
    }
    const other = s.feast && s.feast !== feast;
    s.fete = clamp(s.fete + (other || !s.feast ? -dt * 1.4 : dt * 0.7));
    if (other && s.fete <= 0) [s.feast, s.age] = ["", 0];
    if (waits && !s.feast && !s.gale && turnTo === s.season && since > 0.5 && (still || Math.abs(s.hour - HOUR[waits]) < 0.3)) {
      [s.feast, s.age] = [waits, still ? 9 : 0];
      s.word = waits === "newyear" ? String(year.feasts.find((f) => f.name === "newyear")!.year) : "福";
      if (still) s.fete = 1;
      waits = "";
    }
    if (s.feast === "lantern" && !other && Math.random() < dt * 0.9) st.drift();
  };
  const NEAR = 0.013, stops = [...[0.125, 0.375, 0.625, 0.875].map((at) => ({ at, name: "" as Feast | "" })), ...year.feasts].sort((a, b) => a.at - b.at);
  for (const f of year.feasts) {
    const dot = document.createElement("i");
    dot.dataset.feast = f.name;
    dot.style.setProperty("--of", String(f.at));
    dot.title = text.year.feasts[f.name][0];
    strip.append(dot);
  }
  strip.style.setProperty("--now", String(year.at));
  strip.dataset.ready = "";
  shown_(year.at, "");
  slide.addEventListener("input", () => {
    const u = Number(slide.value) / 364, near = [...year.feasts, { at: year.at, name: "" as const }].filter((f) => Math.abs(f.at - u) < NEAR).sort((a, b) => Math.abs(a.at - u) - Math.abs(b.at - u))[0];
    // it holds on to the days that are kept, and to today
    if (near) go(near.at, near.name || (year.now ?? ""));
    else go(u, "");
  });
  // a season's own name is only the season, whatever day lies under it
  slide.addEventListener("pointerdown", (e) => {
    const b = strip.getBoundingClientRect(), u = (e.clientX - b.left - 12) / (b.width - 24), q = quarter(clamp(u));
    if (e.clientY - b.top > b.height * 0.6 || Math.abs(u - (q + 0.5) / 4) * b.width > 18) return;
    e.preventDefault();
    go((q + 0.5) / 4, "");
  });
  slide.addEventListener("keydown", (e) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const u = Number(slide.value) / 364, next = d > 0 ? stops.find((p) => p.at > u + 0.004) ?? stops[0] : stops.findLast((p) => p.at < u - 0.004) ?? stops.at(-1)!;
    go(next.at, next.name);
  });
  // on the day itself it begins by itself, when the picture has been there for a moment; once to a visit
  if (year.now) {
    const day = year.now, key = `land-${day}`;
    let had = false;
    try {
      had = !!sessionStorage.getItem(key);
      sessionStorage.setItem(key, "1");
    } catch {
      /* then every time */
    }
    if (!had && !still) setTimeout(() => far < 0.05 && !feast && !glass.held && go(year.feasts.find((f) => f.name === day)!.at, day), 4600);
  }

  let rest = 0;
  const local = (e: PointerEvent | MouseEvent) => {
    const b = canvas.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top] as const;
  };
  const LIVE = new Set<Place>(["glass", "crane", "train", "cat", "tree", "kite", "disc", "window", "boat", "water", "viaduct"]);
  // the signs give way to the hand: where it is, and how fast it goes
  let handAt = 0;
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const [x, y] = local(e), dt = Math.max(0.004, (e.timeStamp - handAt) / 1000), h = s.hand;
    if (dt > 0.2 || h[0] < 0) [h[2], h[3]] = [0, 0];
    else for (const [i, v] of [(x - h[0]) / dt, (y - h[1]) / dt].entries()) h[2 + i] += (v - h[2 + i]) * 0.35;
    [h[0], h[1], handAt] = [x, y, e.timeStamp];
  }, { passive: true });
  canvas.addEventListener("pointerleave", () => (s.hand[0] = s.hand[1] = -999));
  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    if (glass.held) return glass.move(...local(e));
    const [x, y] = local(e), hit = st.find(x, y), key = `${hit.place}${hit.n ?? ""}`;
    canvas.style.cursor = LIVE.has(hit.place) ? "pointer" : "";
    if (key === showing) return clearTimeout(rest);
    clearTimeout(rest);
    rest = window.setTimeout(() => (["water", "disc", "crane", "cat", "kite", "glass"].includes(hit.place) ? hush() : void speak(hit, x, y)), showing ? 380 : 260);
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
    const [x, y] = local(e), hit = st.find(x, y), finger = (e as PointerEvent).pointerType === "touch";
    clearTimeout(rest);
    if (glass.held && glass.near && !finger) return void through(glass.at, glass.r);
    // a finger holds the glass itself; beside it, the picture was meant
    if (glass.held && finger) return glass.put();
    if (hit.place === "glass" && !glass.held) {
      hush();
      return pickUp(x, y, finger);
    }
    act(hit, x, y);
    if (hit.place !== "boat" && (e as PointerEvent).pointerType === "touch") ["water", "disc", "crane", "cat", "kite", "glass"].includes(hit.place) ? hush() : void speak(hit, x, y);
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
  let frame = 0, then = 0, shown = true, held = still, next = 9;
  let late = 0.016, drawn = 0;
  const tick = (now: number) => {
    frame = 0;
    const dt = Math.min(0.1, (now - then) / 1000);
    // sixty times a second at the most
    if (dt < 0.012 && !still) return void (frame = requestAnimationFrame(tick));
    then = now;
    // where that is too much, after two seconds, the picture is printed less finely
    late += (Math.min(0.1, dt) - late) * 0.03;
    if (++drawn === 120) late > 0.026 && st.coarsen();
    settle(dt);
    const run = held ? 0 : dt;
    s.born = Math.min(1, s.born + dt * 0.62);
    s.pan[0] += (aim[0] + walk - s.pan[0]) * (1 - Math.exp(-dt * 3.2));
    s.pan[1] += (aim[1] - s.pan[1]) * (1 - Math.exp(-dt * 3.2));
    for (const i of [2, 3]) s.hand[i] *= Math.exp(-dt * 5);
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
    keep(dt);
    st.draw(run);
    glass.tick(dt);
    if (shown && (!held || glass.held || Math.abs(far - (still ? 0 : walked())) > 1e-4 || s.born < 1 || Math.abs(s.clear - clearTo) > 0.004 || Math.abs(bias - biasTo) > 0.004 || s.gale > 0 || s.season !== s.next || (waits && !still))) frame = requestAnimationFrame(tick);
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
    // walking on, one puts it down
    if (glass.held && root.getBoundingClientRect().bottom < innerHeight * 0.6) glass.put();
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
