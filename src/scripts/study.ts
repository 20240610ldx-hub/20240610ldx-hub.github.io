/**
 * Research study pages (views/StudyView.astro), after the reference's study microsite:
 *   - the hero types each key sentence in, holds it, then moves on (pause, ‹ n / N ›);
 *   - each finding's source deck shuffles its cards (‹ • • • ›);
 *   - the study bar marks the section on screen;
 *   - dot fields and findings fade in once, as they enter;
 *   - a particle field (scripts/field.ts) carries the hero's wall into the dot field and on into
 *     each finding's figure; while it runs, it decides when figures show.
 * Reduced motion: sentences appear whole, nothing advances on its own, nothing slides, no dust.
 */

import { initField, paintStill } from "./field";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const CJK = /[\u3000-\u9fff\uff00-\uffef]/;

/** A sentence set for typing: its characters, each hidden until typed, and the wait after each. */
interface Typed {
  chars: HTMLElement[];
  waits: number[];
}

/**
 * Set a sentence for typing, as the reference's hero does: every character its own span, hidden
 * (opacity, so the lines never reflow) until it is typed. Latin words are kept whole in inline
 * blocks so a line never breaks inside one; Chinese keeps the browser's own line breaking (and its
 * rules for punctuation) by staying inline. The wait after each character is set here too: about
 * 45 ms a Latin letter and 75 ms a Chinese character, with a little jitter, a beat longer at a
 * word's end, and a pause after a comma or a full stop, as a hand would type it.
 */
function typeset(el: HTMLElement, rand: () => number): Typed {
  const text = el.dataset.text ?? (el.textContent ?? "").replace(/\s+/g, " ").trim();
  el.dataset.text = text;
  // screen readers get the sentence whole; the per-character spans are for the eye only
  const said = document.createElement("span");
  said.className = "visually-hidden";
  said.textContent = text;
  const shown = document.createElement("span");
  shown.setAttribute("aria-hidden", "true");
  el.replaceChildren(said, shown);
  const zh = CJK.test(text);
  const chars: HTMLElement[] = [];
  const waits: number[] = [];
  const glyph = (parent: HTMLElement, ch: string) => {
    const c = document.createElement("span");
    c.className = "c";
    c.textContent = ch;
    parent.appendChild(c);
    chars.push(c);
    const base = zh ? 55 + rand() * 40 : 28 + rand() * 34;
    waits.push(base + (/[,;:，；：、]/.test(ch) ? 150 : /[.!?。！？…]/.test(ch) ? 260 : 0));
  };
  if (zh) {
    for (const ch of Array.from(text)) {
      if (ch === " ") shown.append(" ");
      else glyph(shown, ch);
    }
  } else {
    text.split(" ").forEach((w, k) => {
      if (k > 0) {
        shown.append(" ");
        waits[waits.length - 1] += 22; // the gap between words
      }
      const word = document.createElement("span");
      word.className = "w";
      shown.appendChild(word);
      for (const ch of Array.from(w)) glyph(word, ch);
    });
  }
  chars[chars.length - 1]?.classList.add("last");
  return { chars, waits };
}

/** a small seeded random, so a sentence types with the same rhythm every time */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/**
 * The hero carousel, after the reference's: each sentence types in, its source fades in under it,
 * it holds, fades out, and the next one types in. A fuse round the pause button burns down over
 * the whole turn, so the reader can see that it will move on and when; pausing stops the fuse, the
 * turn and the arrow's bob, and the button shows play. ‹ and › finish the sentence on screen at
 * once and go on, the carousel still turning. It waits while it is off screen, while keyboard focus
 * is inside it, while the tab is hidden, and while the opening's wall is out (scripts/field.ts).
 */
function initHero(root: HTMLElement) {
  const slides = Array.from(root.querySelectorAll<HTMLElement>("[data-slide]"));
  const count = root.querySelector<HTMLElement>("[data-count]");
  const ctl = root.querySelector<HTMLElement>(".hero-ctl");
  const pause = root.querySelector<HTMLButtonElement>("[data-pause]");
  const fuse = root.querySelector<SVGCircleElement>("[data-fuse]");
  if (slides.length === 0) return;
  const HOLD = 6800; // after the source has come in
  const OUT = 450; // the fade before the next sentence
  let i = 0;
  let paused = reduced();
  let held = false; // keyboard focus is inside the carousel
  let seen = true; // the hero is on screen
  let typing = 0;
  let typed: Typed = { chars: [], waits: [] };
  let typedTo = 0;
  let turn = 1; // the whole turn's length, ms
  let clock = 0; // how far into it, counted only while the carousel runs
  let raf = 0;
  let last = 0;
  const live = root.querySelector<HTMLElement>("[data-says]");
  // announce slides only when they move at the reader's hand, never while turning on their own
  const setLive = () => live?.setAttribute("aria-live", paused ? "polite" : "off");
  root.dataset.typed = "";

  const finish = () => {
    window.clearTimeout(typing);
    typed.chars.forEach((c) => c.classList.add("on"));
    typedTo = typed.chars.length;
    slides[i].classList.add("done");
  };
  const type = () => {
    const c = typed.chars[typedTo];
    if (!c) return finish();
    c.classList.add("on");
    typing = window.setTimeout(type, typed.waits[typedTo++]);
  };
  const setFuse = () => fuse?.style.setProperty("stroke-dashoffset", String(-Math.min(clock / turn, 1)));

  /** the first sentence has been on the page since it was painted: typed again two seconds later it would only vanish */
  let read = performance.now() > 1400;
  const show = (n: number) => {
    window.clearTimeout(typing);
    slides[i].hidden = true;
    slides[i].classList.remove("done", "out");
    i = (n + slides.length) % slides.length;
    const slide = slides[i];
    slide.hidden = false;
    if (count) {
      count.textContent = `${i + 1} / ${slides.length}`;
      if (!reduced()) count.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease-out" });
    }
    typed = typeset(slide.querySelector<HTMLElement>("[data-say]")!, seeded(7 + i * 131));
    typedTo = 0;
    turn = typed.waits.reduce((a, b) => a + b, 0) + HOLD + OUT;
    clock = 0;
    setFuse();
    // the particle field sets its wall round the sentence on show
    root.dispatchEvent(new Event("slide"));
    if (reduced() || root.dataset.zoom !== undefined || read) finish();
    else type();
    read = false;
    run();
  };

  const running = () => !paused && seen && !document.hidden;
  const tick = (now: number) => {
    raf = 0;
    if (!running()) return;
    // a frame's time counts unless focus holds it or the wall is out
    if (last && !held && root.dataset.zoom === undefined) clock += Math.min(now - last, 100);
    last = now;
    setFuse();
    if (clock >= turn - OUT) slides[i].classList.add("out");
    if (clock >= turn) show(i + 1);
    else raf = requestAnimationFrame(tick);
  };
  const run = () => {
    if (raf || !running()) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  };

  root.querySelector("[data-prev]")?.addEventListener("click", () => {
    finish();
    show(i - 1);
  });
  root.querySelector("[data-next]")?.addEventListener("click", () => {
    finish();
    show(i + 1);
  });
  root.addEventListener("focusin", () => (held = true));
  root.addEventListener("focusout", (e) => {
    if (!root.contains(e.relatedTarget as Node | null)) held = false;
  });
  const setPaused = (p: boolean) => {
    paused = p;
    ctl?.classList.toggle("stopped", p);
    pause?.setAttribute("aria-pressed", String(p));
    pause?.setAttribute("aria-label", pause.dataset[p ? "labelPlay" : "labelPause"] ?? "");
    setLive();
    // stopped mid-fade: bring the sentence back, and let it fade again when started
    if (p && slides[i].classList.contains("out")) {
      slides[i].classList.remove("out");
      clock = Math.min(clock, turn - OUT - 1);
      setFuse();
    }
    run();
  };
  pause?.addEventListener("click", () => setPaused(!paused));
  // the wall coming out finishes the sentence, so the hero's tile in it is whole
  new MutationObserver(() => {
    if (root.dataset.zoom !== undefined && typedTo < typed.chars.length) finish();
  }).observe(root, { attributes: true, attributeFilter: ["data-zoom"] });
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    run();
  }).observe(root);
  document.addEventListener("visibilitychange", run);
  slides.forEach((s, n) => (s.hidden = n !== 0));
  setPaused(paused);
  show(0);
}

function initDeck(deck: HTMLElement) {
  const cards = Array.from(deck.querySelectorAll<HTMLElement>("[data-card]"));
  const dots = Array.from(deck.querySelectorAll<HTMLElement>("[data-dot]"));
  let i = 0;
  const go = (n: number) => {
    i = (n + cards.length) % cards.length;
    cards.forEach((c, k) => {
      const p = (k - i + cards.length) % cards.length;
      c.style.setProperty("--p", String(p));
      c.toggleAttribute("inert", p !== 0);
      c.setAttribute("aria-hidden", String(p !== 0));
    });
    dots.forEach((d, k) => d.setAttribute("aria-current", String(k === i)));
  };
  deck.querySelector("[data-prev]")?.addEventListener("click", () => go(i - 1));
  deck.querySelector("[data-next]")?.addEventListener("click", () => go(i + 1));
  dots.forEach((d, k) => d.addEventListener("click", () => go(k)));
  go(0);
}

function initBar(bar: HTMLElement) {
  const links = Array.from(bar.querySelectorAll<HTMLAnchorElement>("a[data-to]"));
  const targets = links.map((a) => document.getElementById(a.dataset.to!)).filter(Boolean) as HTMLElement[];
  const mark = () => {
    const line = innerHeight * 0.35;
    let current = targets[0]?.id;
    for (const t of targets) if (t.getBoundingClientRect().top <= line) current = t.id;
    // "location": an empty aria-current counts as false
    links.forEach((a) => (a.dataset.to === current ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
  };
  addEventListener("scroll", mark, { passive: true });
  mark();
}

function initReveal(dust: boolean) {
  // with the dust running, finding figures appear when their dots arrive, not on entry
  const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]")).filter(
    (e) => !(dust && e.matches(".find .fig")),
  );
  if (reduced()) {
    els.forEach((e) => e.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: "0px 0px -15% 0px" },
  );
  els.forEach((e) => io.observe(e));
}

export function initStudy() {
  document.querySelectorAll<HTMLElement>("[data-hero]").forEach(initHero);
  document.querySelectorAll<HTMLElement>("[data-deck]").forEach(initDeck);
  document.querySelectorAll<HTMLElement>("[data-studybar]").forEach(initBar);
  const study = document.querySelector<HTMLElement>(".study");
  const flying = study ? initField(study) : false;
  if (study && flying) study.dataset.flying = "";
  else if (study) {
    study.removeAttribute("data-dust");
    paintStill(study);
  }
  initReveal(flying);
}
