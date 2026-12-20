/**
 * Research study pages (views/StudyView.astro), after the reference's study microsite:
 *   - the hero types each key sentence in, holds it, then moves on (pause, ‹ n / N ›);
 *   - each finding's source deck shuffles its cards (‹ • • • ›);
 *   - the study bar marks the section on screen;
 *   - dot fields and findings fade in once, as they enter;
 *   - a particle field (scripts/dust.ts) carries the hero's wall into the dot field and on into
 *     each finding's figure; while it runs, it decides when figures show.
 * Reduced motion: sentences appear whole, nothing advances on its own, nothing slides, no dust.
 */

import { initDust } from "./dust";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Split a sentence into one span per character (CJK) or per word (Latin), so it can be typed in. */
function typeset(el: HTMLElement): HTMLElement[] {
  const text = el.dataset.text ?? (el.textContent ?? "").replace(/\s+/g, " ").trim();
  el.dataset.text = text;
  // screen readers get the sentence whole; the per-character spans are for the eye only
  const said = document.createElement("span");
  said.className = "visually-hidden";
  said.textContent = text;
  const shown = document.createElement("span");
  shown.setAttribute("aria-hidden", "true");
  el.replaceChildren(said, shown);
  const parts = /[\u3000-\u9fff\uff00-\uffef]/.test(text) ? Array.from(text) : text.split(/(\s+)/);
  return parts.map((p) => {
    const s = document.createElement("span");
    s.textContent = p;
    shown.appendChild(s);
    return s;
  });
}

function initHero(root: HTMLElement) {
  const slides = Array.from(root.querySelectorAll<HTMLElement>("[data-slide]"));
  const count = root.querySelector<HTMLElement>("[data-count]");
  const pause = root.querySelector<HTMLButtonElement>("[data-pause]");
  if (slides.length === 0) return;
  let i = 0;
  let paused = reduced();
  let held = false; // keyboard focus is inside the carousel: it waits
  let timer = 0;
  let typing = 0;
  const live = root.querySelector<HTMLElement>("[data-says]");
  // announce slides only when they move at the reader's hand, never while turning on their own
  const setLive = () => live?.setAttribute("aria-live", paused ? "polite" : "off");

  const show = (n: number) => {
    window.clearTimeout(timer);
    window.clearInterval(typing);
    slides[i].hidden = true;
    i = (n + slides.length) % slides.length;
    const slide = slides[i];
    slide.hidden = false;
    if (count) count.textContent = `${i + 1} / ${slides.length}`;
    // the particle field sets its wall round the sentence on show
    root.dispatchEvent(new Event("slide"));
    const say = slide.querySelector<HTMLElement>("[data-say]")!;
    const bits = typeset(say);
    if (reduced()) {
      bits.forEach((b) => b.classList.add("on"));
      schedule();
      return;
    }
    let k = 0;
    // ~28 ms a character: a 30-character sentence types in under a second
    typing = window.setInterval(() => {
      bits[k++]?.classList.add("on");
      if (k >= bits.length) {
        window.clearInterval(typing);
        schedule();
      }
    }, bits.length > 40 ? 22 : 34);
  };
  const schedule = () => {
    window.clearTimeout(timer);
    // while the opening's wall is out (scripts/dust.ts), the sentence holds its place in it
    if (!paused && !held) timer = window.setTimeout(() => (root.dataset.zoom !== undefined ? schedule() : show(i + 1)), 4200);
  };
  // pressing ‹ or › takes over from the timer, as the pause button does
  const take = (n: number) => {
    if (!paused) pause?.click();
    show(n);
  };

  root.querySelector("[data-prev]")?.addEventListener("click", () => take(i - 1));
  root.querySelector("[data-next]")?.addEventListener("click", () => take(i + 1));
  root.addEventListener("focusin", () => {
    held = true;
    window.clearTimeout(timer);
  });
  root.addEventListener("focusout", (e) => {
    if (root.contains(e.relatedTarget as Node | null)) return;
    held = false;
    schedule();
  });
  pause?.addEventListener("click", () => {
    paused = !paused;
    pause.setAttribute("aria-pressed", String(paused));
    pause.setAttribute("aria-label", pause.dataset[paused ? "labelPlay" : "labelPause"] ?? "");
    setLive();
    if (paused) window.clearTimeout(timer);
    else schedule();
  });
  pause?.setAttribute("aria-pressed", String(paused));
  setLive();
  // stop advancing while the hero is off screen
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) window.clearTimeout(timer);
    else schedule();
  }).observe(root);
  slides.forEach((s, n) => (s.hidden = n !== 0));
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
  initReveal(study ? initDust(study) : false);
}
