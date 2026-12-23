/** The page of pictures in characters (views/AsciiView.astro): the landscape and its hours, then the two workings below it. */
import river from "../../assets/ascii/river.json";
import { shanhai } from "./shanhai.js";
import { FIXED, HOURS, SEASONS, skyAt, type Hour, type Season, type Sky } from "./sky";
import { initLesson } from "./lesson";
import { initMachine } from "./machine";

const rgb = (c: number[]) => `rgb(${c.join(" ")})`;

export function initAscii(root: HTMLElement) {
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector(s) as T;
  const zh = document.documentElement.lang.startsWith("zh");
  const family = getComputedStyle($("[data-face]")).fontFamily;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const band = $("[data-scroll]"), canvas = $<HTMLCanvasElement>("[data-art]");
  const asked: { hour?: Hour; season?: Season } = {};
  const sky = (): Sky => ({ ...skyAt(Date.now()), ...(asked.hour && FIXED[asked.hour]), ...(asked.season && { season: asked.season, strength: 1 }) });
  const art = shanhai(canvas, { family, base: $<HTMLImageElement>("[data-base]"), river, scene: sky });

  // ---- the page round the picture takes its colours, and says what hour it shows
  const NAME = zh
    ? { dawn: "清晨", day: "白天", dusk: "傍晚", night: "夜里", spring: "春", summer: "夏", autumn: "秋", winter: "冬" }
    : { dawn: "early morning", day: "daytime", dusk: "evening", night: "night", spring: "spring", summer: "summer", autumn: "autumn", winter: "winter" };
  const hours = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-hour]")), seasons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-season]"));
  const here = $("[data-here]"), hold = $("[data-hold]");
  const dress = () => {
    const t = art.tones(), s = sky();
    band.style.setProperty("--paper", rgb(t.paper));
    band.style.setProperty("--ink", rgb(t.ink));
    // the glow at the horizon goes on past the picture's edges: the same curve as in composeBackdrop()
    const glow = t.low
      ? `linear-gradient(180deg, ${Array.from({ length: 25 }, (_, k) => {
          const u = k / 24, a = 0.62 * t.low * Math.exp(-(((u - 0.6) / 0.23) ** 2)) * Math.min(1, u / 0.12, (1 - u) / 0.1);
          return `rgb(${t.glow.join(" ")} / ${a.toFixed(4)}) ${(((120 + u * 440) / 1212) * 100).toFixed(2)}%`;
        }).join(", ")})`
      : "none";
    const past = $("[data-glow]");
    if (glow !== "none") past.style.backgroundImage = glow;
    past.style.opacity = glow === "none" ? "0" : "1";
    band.dataset.theme = t.night ? "slate" : "ivory";
    dispatchEvent(new Event("scroll")); // the header looks again at what it lies on
    hours.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hour === s.phase)));
    seasons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.season === s.season)));
    const own = !asked.hour && !asked.season;
    here.setAttribute("aria-pressed", String(own));
    const up = Math.round(Math.abs(s.elevation));
    $("[data-now]").textContent = own
      ? zh
        ? `武汉现在是${NAME[s.season]}，${NAME[s.phase]}，太阳在地平线${s.elevation < 0 ? "下" : "上"} ${up} 度。`
        : `In Wuhan it is ${NAME[s.season]}, ${NAME[s.phase]}; the sun is ${up}° ${s.elevation < 0 ? "below" : "above"} the horizon.`
      : zh
        ? `${NAME[s.season]}，${NAME[s.phase]}。`
        : `${NAME[s.season][0].toUpperCase()}${NAME[s.season].slice(1)}, ${NAME[s.phase]}.`;
  };
  const turn = () => {
    art.turn(!still.matches);
    dress();
  };
  hours.forEach((b) =>
    b.addEventListener("click", () => {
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
    return [((e.clientX - r.left) / r.width) * canvas.width, ((e.clientY - r.top) / r.height) * canvas.height] as const;
  };
  canvas.addEventListener("click", (e) => {
    if (art.lantern(...spot(e)) && held) {
      held = false;
      run();
    }
  });
  canvas.addEventListener("pointermove", (e) => band.toggleAttribute("data-over", art.water(...spot(e))));
  art.ready.then(() => {
    dress();
    root.dataset.ready = "";
    new IntersectionObserver(([e]) => {
      shown = e.isIntersecting;
      run();
    }).observe(canvas);
  });

  initLesson($("[data-lesson]").closest<HTMLElement>("[data-lesson]")!, family);
  initMachine($("[data-machine]"), family);
}
