/**
 * The scroll of an opening (components/Opening.astro), shared by the studies that open on a stage
 * of their own: the page's scroll becomes a place on it, the place shows one line of text at a
 * time, and the three controls play it, skip it or leave it to the reader. What happens on the
 * stage is the caller's: `draw(at)` gets the place, 0 at the title and k + 0..1 during line k.
 */
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

export interface Stage {
  root: HTMLElement;
  stage: HTMLElement;
  vw: number;
  vh: number;
  still: boolean;
  /** share of the full resolution to draw at: 1, or less while a slow machine is moving */
  fine: number;
  /** the machine has been found slow: nothing should go on moving by itself */
  slow: boolean;
  /** ask for a frame; return true from draw() to go on by itself */
  kick(): void;
}
export interface StageOptions {
  /** screens of scroll each line takes */
  lens: number[];
  /** seconds in which the stage catches up with the scroll */
  lag?: number;
  /** Optional chapter controls: title, then one per line. */
  chapters?: HTMLElement[];
  size?(s: Stage): void;
  recolour?(): void;
  draw(at: number, s: Stage, dt: number): boolean | void;
}

export function runOpening(root: HTMLElement, o: StageOptions): Stage | null {
  const stage = root.querySelector<HTMLElement>("[data-stage]");
  const title = root.querySelector<HTMLElement>("[data-title]");
  if (!stage || !title) return null;
  const lines = Array.from(root.querySelectorAll<HTMLElement>("[data-step]"));
  const ticks = Array.from(root.querySelectorAll<HTMLElement>("[data-tick]"));
  const play = root.querySelector<HTMLButtonElement>("[data-play]");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) root.dataset.flat = "";
  const starts: number[] = [];
  let total = 0.55;
  for (const l of o.lens) {
    starts.push(total);
    total += l;
  }
  root.style.setProperty("--screens", String(total + 0.85));

  let raf = 0, last = 0, shown = -1;
  const S: Stage = { root, stage, vw: 0, vh: 0, still, fine: 1, slow: false, kick: () => void (raf ||= requestAnimationFrame(frame)) };
  const size = () => {
    S.vw = stage.clientWidth;
    S.vh = Math.min(stage.clientHeight, innerHeight);
    o.size?.(S);
  };
  const place = () => {
    const y = -root.getBoundingClientRect().top / Math.max(1, S.vh);
    for (let k = 0; k < starts.length; k++) {
      const a = starts[k], b = starts[k + 1] ?? total;
      if (y < a) return k;
      if (y < b) return k + clamp01((y - a) / (b - a));
    }
    return starts.length;
  };
  // where frames come late while things move, they are drawn smaller, and once more in full at rest
  const SHARES = [1, 0.75, 0.55, 0.42];
  let share = 0, late = 0, soon = 0, rest = 0;
  const grade = (fine: number) => {
    if (fine === S.fine) return;
    S.fine = fine;
    o.size?.(S);
  };
  const pace = (gap: number) => {
    if (gap > 400) return;
    late = gap > 30 ? late + 1 : Math.max(0, late - 1);
    soon = gap < 14 ? soon + 1 : 0;
    if (late > 5 && share < SHARES.length - 1) share++;
    else if (soon > 150 && share > 0) share--;
    else return void grade(SHARES[share]);
    late = soon = 0;
    S.slow = share > 0;
    grade(SHARES[share]);
  };
  const settle = () => {
    grade(1);
    o.draw(shown, S, 0);
  };
  const frame = (now: number) => {
    raf = 0;
    if (document.hidden) return;
    clearTimeout(rest);
    if (last) pace(now - last);
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
    last = now;
    const want = still ? 0 : place();
    if (shown < 0 || Math.abs(want - shown) > 2) shown = want;
    else shown += (want - shown) * (1 - Math.exp(-dt / (o.lag ?? 0.16)));
    if (Math.abs(want - shown) < 0.0006) shown = want;
    const at = shown;
    if (o.chapters) {
      // A chapter can be paused at any fraction. Keep one caption legible even between stops.
      const index = Math.min(lines.length, Math.floor(at + .78));
      const enter = index === 0 ? 1 : clamp01((at - index + .78) / .13);
      const exit = index === lines.length ? 0 : clamp01((at - index - .11) / .11);
      const copy = [title,...lines];
      o.chapters.forEach((button,i) => {
        const active = i === index;
        if (active !== button.hasAttribute('aria-current')) {
          if (active) button.setAttribute('aria-current','step');
          else button.removeAttribute('aria-current');
        }
        copy[i].style.visibility = active ? '' : 'hidden';
        copy[i].style.opacity = active ? String(.68 + .32*(enter-exit)) : '0';
        copy[i].style.translate = active ? `0 ${7*(1-enter-exit)}px` : '';
      });
    } else {
      title.style.opacity = String(1 - clamp01(at / 0.1));
      title.style.visibility = at > 0.12 ? "hidden" : "";
      lines.forEach((el, k) => {
        const d = at - k;
        const v = clamp01((d - 0.16) / 0.14) * (k === lines.length - 1 ? 1 : 1 - clamp01((d - 0.94) / 0.06));
        el.style.opacity = v.toFixed(3);
        el.style.visibility = v < 0.01 ? "hidden" : "";
        el.style.translate = `0 ${((1 - clamp01((d - 0.16) / 0.22)) * 14).toFixed(1)}px`;
      });
      ticks.forEach((t, k) => t.style.setProperty("--p", clamp01(at - k).toFixed(3)));
    }
    root.toggleAttribute("data-begun", at > 0.1);
    const bottom = root.getBoundingClientRect().bottom;
    const exit = still ? 0 : clamp01((S.vh * 1.28 - bottom) / Math.max(1, S.vh * 0.68));
    root.style.setProperty("--exit", exit.toFixed(3));
    document.documentElement.toggleAttribute("data-past-opening", bottom < 50);
    if (o.draw(at, S, dt) || shown !== want) S.kick();
    else {
      last = 0;
      if (S.fine < 1) rest = window.setTimeout(settle, 160);
    }
  };

  // it plays itself immediately on arrival (when entered at the top), until the reader takes over
  let auto = 0;
  let userStopped = false;
  const playLabel = play?.querySelector<HTMLElement>("[data-play-label]");
  const setPlayUI = (on: boolean) => {
    play?.setAttribute("aria-pressed", String(on));
    if (playLabel && play) {
      playLabel.textContent = on ? (play.dataset.labelPause ?? playLabel.textContent) : (play.dataset.labelPlay ?? playLabel.textContent);
    }
  };
  const stop = (byUser = false) => {
    if (byUser) userStopped = true;
    if (!auto) return;
    cancelAnimationFrame(auto);
    auto = 0;
    setPlayUI(false);
  };
  const run = () => {
    if (still || document.documentElement.hasAttribute("data-focus")) return;
    let t = performance.now(), y = scrollY;
    setPlayUI(true);
    const go = (now: number) => {
      if (document.hidden || document.documentElement.hasAttribute("data-focus")) return stop();
      // if the reader dragged the scrollbar or jumped via an anchor, yield immediately
      if (Math.abs(scrollY - y) > 48) return stop(true);
      const bottom = root.getBoundingClientRect().bottom;
      // gently glide through the exit transition right into the start of the report, then hand off
      if (bottom <= Math.min(S.vh * 0.18, 120)) return stop();
      y += (Math.min(100, now - t) / 1000) * S.vh * 0.24;
      scrollTo({ top: y, behavior: "instant" });
      t = now;
      auto = requestAnimationFrame(go);
    };
    auto = requestAnimationFrame(go);
  };
  o.chapters?.forEach((button,i) => button.addEventListener('click', () => {
    stop(true);
    const at = i === 0 ? 0 : starts[i - 1] + o.lens[i - 1] * .74;
    scrollTo({ top: scrollY + root.getBoundingClientRect().top + at * S.vh, behavior: 'instant' });
    S.kick();
  }));
  play?.addEventListener("click", () => (auto ? stop(true) : run()));
  root.querySelector('a[href="#report"]')?.addEventListener("click", () => stop(true));
  for (const e of ["wheel", "touchstart", "keydown"] as const) {
    addEventListener(e, (ev) => !(ev.target as Element | null)?.closest?.("[data-play]") && stop(true), { passive: true });
  }
  // Auto-play on entry if arriving cleanly at the top without a hash target or reduced motion
  const tryAutoStart = () => {
    if (userStopped || auto || still || document.hidden || location.hash || scrollY > 40 || document.documentElement.hasAttribute("data-focus")) return;
    run();
  };
  if (!still && !location.hash && scrollY <= 40 && !document.documentElement.hasAttribute("data-focus")) {
    window.setTimeout(tryAutoStart, 450);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else if (!userStopped && scrollY <= 40) window.setTimeout(tryAutoStart, 350);
  });

  size();
  addEventListener("scroll", S.kick, { passive: true });
  let timer = 0;
  addEventListener("resize", () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      size();
      S.kick();
    }, 80);
  });
  document.addEventListener("visibilitychange", S.kick);
  new MutationObserver(() => {
    o.recolour?.();
    S.kick();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-mode", "data-focus"] });
  S.kick();
  return S;
}

export { clamp01 };
/** a colour written in the page's CSS, as the custom property gives it */
export const cssVar = (el: Element, name: string) => getComputedStyle(el).getPropertyValue(name).trim();
/** hang a label (a stem and its tag) at a point on screen */
export function hang(el: HTMLElement, s: { x: number; y: number } | null, o: number, vw: number) {
  const vis = !!s && o > 0.01 && s.x > 0 && s.x < vw;
  el.style.visibility = vis ? "visible" : "hidden";
  if (!s || !vis) return;
  el.style.opacity = o.toFixed(3);
  el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`;
  // the tag hangs right of its stem, and slides back where the screen ends
  const tag = el.lastElementChild as HTMLElement;
  tag.style.translate = `${Math.min(-8, vw - 12 - s.x - tag.offsetWidth).toFixed(1)}px 0`;
}
