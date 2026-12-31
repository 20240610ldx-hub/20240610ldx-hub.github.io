/** The page of pictures in characters (views/AsciiView.astro): the landscape and its hours, then the two workings below it. */
import drawn from "../../assets/ascii/shanhai.gz?url";
import { inflate } from "../gl";
import { shanhai, unpack } from "./shanhai.js";
import { initGlass } from "./glass";
import { initLeaves } from "./leaves";
import { initMade } from "./made";
import { initSixteen } from "./sixteen";
import { FIXED, HOURS, SEASONS, formatClock, skyAt, skyAtWuhanMinutes, solarTermAt, wuhanMinutesNow, type Hour, type Season, type Sky } from "./sky";
import { glowOf, rgb } from "./tones";
import { initLesson } from "./lesson";
import { initMachine } from "./machine";
import { initBench, type BenchHandle } from "./bench";
import type { HunkId } from "./bench-files";
import { initAlsoDorm } from "./also-dorm";

export async function initAscii(root: HTMLElement) {
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector(s) as T;
  const zh = document.documentElement.lang.startsWith("zh");
  const family = getComputedStyle($("[data-face]")).fontFamily;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const band = $("[data-scroll]"), canvas = $<HTMLCanvasElement>("[data-art]");
  const asked: { hour?: Hour; season?: Season; minutes?: number } = {};
  const sky = (): Sky =>
    asked.minutes !== undefined
      ? skyAtWuhanMinutes(asked.minutes, asked.season)
      : { ...skyAt(Date.now()), ...(asked.hour && FIXED[asked.hour]), ...(asked.season && { season: asked.season, strength: 1 }) };
  initLesson($("[data-lesson]"), family);
  const machine = initMachine($("[data-machine]"), family);
  let bench: BenchHandle | null = null;
  // the strokes are kept in a small file; without it they are worked out here, which takes some seconds
  const strokes = await inflate(drawn).then(unpack).catch(() => null);
  /** as many pixels to a unit of the picture as the screen shows */
  const fine = () => Math.max(0.5, Math.min(2, ((canvas.clientWidth || 960) / 960) * Math.min(2.5, devicePixelRatio || 1)));
  const art = shanhai(canvas, { family, strokes, scene: sky, size: fine() });

  // ---- the page round the picture takes its colours, and says what hour it shows
  const NAME = zh
    ? { dawn: "清晨", day: "白天", dusk: "傍晚", night: "夜里", spring: "春", summer: "夏", autumn: "秋", winter: "冬" }
    : { dawn: "early morning", day: "daytime", dusk: "evening", night: "night", spring: "spring", summer: "summer", autumn: "autumn", winter: "winter" };
  const hours = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-hour]")), seasons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-season]"));
  const here = $("[data-here]"), hold = $("[data-hold]");
  const daySlider = root.querySelector<HTMLInputElement>("[data-day-slider]");
  const dayClock = root.querySelector<HTMLElement>("[data-day-clock]");
  const HOUR_MINUTES: Record<Hour, number> = { dawn: 375, day: 780, dusk: 1065, night: 1350 };
  const dress = () => {
    const t = art.tones(), s = sky();
    band.style.setProperty("--paper", rgb(t.paper));
    band.style.setProperty("--ink", rgb(t.ink));
    const glow = glowOf(t);
    const past = $("[data-glow]");
    if (glow !== "none") past.style.backgroundImage = glow;
    past.style.opacity = glow === "none" ? "0" : "1";
    band.dataset.theme = t.night ? "slate" : "ivory";
    dispatchEvent(new Event("scroll")); // the header looks again at what it lies on
    hours.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hour === s.phase)));
    seasons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.season === s.season)));
    const own = !asked.hour && !asked.season && asked.minutes === undefined;
    here.setAttribute("aria-pressed", String(own));
    const mins = asked.minutes !== undefined ? asked.minutes : asked.hour ? HOUR_MINUTES[asked.hour] : wuhanMinutesNow();
    if (daySlider && document.activeElement !== daySlider) daySlider.value = String(mins);
    if (dayClock) dayClock.textContent = formatClock(mins);
    const term = solarTermAt(Date.now());
    const up = Math.round(Math.abs(s.elevation));
    $("[data-now]").textContent = own
      ? zh
        ? `武汉此刻 · ${term.zh}${term.pentadZh} · ${formatClock(mins)}，${NAME[s.phase]}，太阳在地平线${s.elevation < 0 ? "下" : "上"} ${up} 度。`
        : `Wuhan now · ${term.en} (${term.pentadEn}) · ${formatClock(mins)}, ${NAME[s.phase]}; sun ${up}° ${s.elevation < 0 ? "below" : "above"} the horizon.`
      : asked.minutes !== undefined
        ? zh
          ? `${NAME[s.season]} · ${formatClock(asked.minutes)}（${NAME[s.phase]}），太阳在地平线${s.elevation < 0 ? "下" : "上"} ${up} 度。`
          : `${NAME[s.season][0].toUpperCase()}${NAME[s.season].slice(1)} · ${formatClock(asked.minutes)} (${NAME[s.phase]}), sun ${up}° ${s.elevation < 0 ? "below" : "above"} the horizon.`
        : zh
          ? `${NAME[s.season]}，${NAME[s.phase]}。`
          : `${NAME[s.season][0].toUpperCase()}${NAME[s.season].slice(1)}, ${NAME[s.phase]}.`;
    bench?.syncSky(t.night, s);
  };
  const turn = (fade = !still.matches) => {
    art.turn(fade);
    dress();
    leaves?.repaint();
    made?.repaint();
  };
  daySlider?.addEventListener("input", () => {
    asked.minutes = Number(daySlider.value);
    delete asked.hour;
    turn(false);
  });
  hours.forEach((b) =>
    b.addEventListener("click", () => {
      delete asked.minutes;
      asked.hour = b.dataset.hour as Hour;
      turn();
    }),
  );
  seasons.forEach((b) =>
    b.addEventListener("click", () => {
      asked.season = b.dataset.season as Season;
      turn();
    }),
  );
  here.addEventListener("click", () => {
    delete asked.hour;
    delete asked.season;
    delete asked.minutes;
    turn();
  });
  void HOURS;
  void SEASONS;

  // ---- it moves while it is on screen, unless told not to
  let held = still.matches, shown = false;
  const run = () => {
    art.run(shown && !held && !document.hidden);
    hold.setAttribute("aria-pressed", String(held));
    hold.textContent = held ? (zh ? "继续" : "Play") : zh ? "暂停" : "Pause";
  };
  hold.addEventListener("click", () => {
    held = !held;
    run();
  });
  still.addEventListener("change", () => {
    held = still.matches;
    run();
  });
  document.addEventListener("visibilitychange", run);
  const spot = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * art.W, ((e.clientY - r.top) / r.height) * art.H] as const;
  };
  canvas.addEventListener("click", (e) => {
    if (art.lantern(...spot(e)) && held) {
      held = false;
      run();
    }
  });
  canvas.addEventListener("pointermove", (e) => band.toggleAttribute("data-over", art.water(...spot(e))));
  let leaves: ReturnType<typeof initLeaves> | null = null, made: ReturnType<typeof initMade> | null = null, resized = 0;
  await art.ready;
  dress();
  root.dataset.ready = "";
  const glass = initGlass(root, art, canvas, still);
  root.querySelector<HTMLButtonElement>("[data-glass-code]")?.addEventListener("click", () => {
    const { col, row } = glass.cell();
    bench?.inspectCell(col, row);
  });
  leaves = initLeaves(root, art, canvas, still, (open) => glass.rest(open));
  made = initMade($("[data-made]"), art, still, family);
  initSixteen($("[data-made]"), art, (season, hour) => {
    delete asked.minutes;
    [asked.season, asked.hour] = [season, hour];
    leaves!.close();
    turn();
    scrollTo({ top: 0, behavior: still.matches ? "auto" : "smooth" });
  });
  const benchEl = root.querySelector<HTMLElement>("[data-bench]");
  if (benchEl) {
    bench = initBench(benchEl, {
      family,
      mainArt: art,
      machine,
      isNight: () => art.tones().night,
      getSky: sky,
      onSyncScroll: () => {
        leaves?.repaint();
        made?.repaint();
      },
    });
    root.querySelectorAll<HTMLButtonElement>("[data-jump-hunk]").forEach((b) =>
      b.addEventListener("click", () => bench?.focusHunk(b.dataset.jumpHunk as HunkId)),
    );
  }
  const alsoEl = root.querySelector<HTMLElement>("[data-also-dorm]");
  if (alsoEl) initAlsoDorm(alsoEl, family);
  new ResizeObserver(() => {
    clearTimeout(resized);
    resized = window.setTimeout(() => art.fit(fine()), 160);
  }).observe(canvas);
  new IntersectionObserver(([e]) => {
    shown = e.isIntersecting;
    run();
  }).observe(canvas);
}
