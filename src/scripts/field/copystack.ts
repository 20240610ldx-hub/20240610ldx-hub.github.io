/**
 * The stack of tellings on the sources page (components/field/CopyStack.astro): the reader picks which
 * particulars the first telling had, then peels the sheets off, newest first. A sheet comes off as a
 * roll of paper: it is cut into strips hinged one on the next, each turned a little further, and the
 * whole is drawn away to the side. Under the last sheet there is no original.
 */
const STRIPS = 14;
const MS = 860;
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const list = (s: string | undefined) => (s ?? "").split(" ").map(Number);

/** how dark the face and the back of the paper are at an angle from the desk */
const shade = (a: number) => (0.34 * (1 - Math.cos(Math.min(a, Math.PI / 2)))).toFixed(3);
const under = (a: number) => (0.04 + 0.24 * (1 - Math.abs(Math.cos(a)))).toFixed(3);

/** lift a sheet off the stack; `reveal` runs when the next one has come into view, and it resolves when this one is gone */
function peel(sheet: HTMLElement, reveal: () => void): Promise<void> {
  const page = sheet.querySelector<HTMLElement>(".page")!;
  const w = sheet.offsetWidth, h = sheet.offsetHeight, s = h / STRIPS;
  const paper = [...sheet.classList].filter((c) => c !== "sheet");
  const roll = document.createElement("div");
  roll.className = "curl";
  roll.setAttribute("aria-hidden", "true");
  roll.style.cssText = sheet.style.cssText;
  roll.classList.add(...paper);
  const strips: { el: HTMLElement; front: HTMLElement; back: HTMLElement }[] = [];
  let parent: HTMLElement = roll;
  for (let i = 0; i < STRIPS; i++) {
    const el = document.createElement("div");
    el.className = "strip";
    el.style.height = `${s + 0.7}px`;
    el.style.top = i ? `${s}px` : "0";
    const face = document.createElement("div");
    face.className = "face";
    face.classList.add(...paper);
    face.style.backgroundPosition = `0 ${-i * s}px`;
    const copy = page.cloneNode(true) as HTMLElement;
    copy.style.cssText = `top:${-i * s}px;width:${w}px;height:${h}px`;
    const front = document.createElement("i");
    face.append(copy, front);
    const behind = document.createElement("div");
    behind.className = "back";
    // plain paper: print showing through it would cost a long pause the first time a sheet is lifted
    const back = document.createElement("i");
    behind.append(back);
    el.append(face, behind);
    parent.append(el);
    parent = el;
    strips.push({ el, front, back });
  }
  sheet.parentElement!.append(roll);
  sheet.style.visibility = "hidden";
  const base = "translate3d(var(--x), var(--y), calc(var(--z) + 2px)) rotate(var(--r))";
  return new Promise((done) => {
    let start = 0, shown = false;
    const frame = (now: number) => {
      start ||= now;
      const p = Math.min(1, (now - start) / MS);
      const turn = 13.5 * smooth(p / 0.78);
      const lift = smooth((p - 0.34) / 0.66);
      // the shade runs on from strip to strip, each from the angle at its top to the angle at its foot
      strips.forEach(({ el, front, back }, i) => {
        const at = (k: number) => (turn * k * Math.PI) / 180;
        el.style.transform = `rotateX(${turn}deg)`;
        front.style.setProperty("--a", shade(at(i)));
        front.style.setProperty("--b", shade(at(i + 1)));
        // the back is turned over, so its own top is the strip's foot
        back.style.setProperty("--a", under(at(i + 1)));
        back.style.setProperty("--b", under(at(i)));
      });
      roll.style.transform = `${base} translate3d(${lift * w * 0.55}px, ${-lift * h * 0.48}px, ${lift * 120}px) rotate(${lift * 15}deg)`;
      roll.style.opacity = String(1 - smooth((p - 0.7) / 0.3));
      if (!shown && p > 0.42) {
        shown = true;
        reveal();
      }
      if (p < 1) requestAnimationFrame(frame);
      else {
        roll.remove();
        done();
      }
    };
    requestAnimationFrame(frame);
  });
}

function initStack(root: HTMLElement) {
  const zh = root.dataset.lang === "zh";
  const $ = <T extends Element = HTMLElement>(q: string) => root.querySelector<T>(q)!;
  const $$ = <T extends Element = HTMLElement>(q: string) => [...root.querySelectorAll<T>(q)];
  const told = JSON.parse($("[data-told]").textContent!) as { years: number[]; captions: string[]; end: string };
  const sheets = $$("[data-sheet]");
  const chips = $$<HTMLButtonElement>("button[data-chip]");
  const lost = $$("li[data-lost]");
  const peelBtn = $<HTMLButtonElement>("[data-peel]"), runBtn = $<HTMLButtonElement>("[data-run]"), resetBtn = $<HTMLButtonElement>("[data-reset]");
  const year = $("[data-year]"), count = $("[data-count]"), caption = $("[data-caption]"), verdict = $("[data-verdict]"), stack = $("[data-stack]");
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** the sheet now on top; -1 once all are off */
  let top = sheets.length - 1;
  let busy = false, running = false, graded = false;

  const show = () => {
    year.textContent = top >= 0 ? String(told.years[top]) : "?";
    count.textContent = top >= 0 ? count.dataset.of!.replace("{n}", String(top + 1)) : count.dataset.none!;
    caption.textContent = top >= 0 ? told.captions[top] : told.end;
    sheets.forEach((s, g) => s.setAttribute("aria-hidden", String(g !== top)));
    const touched = top < sheets.length - 1;
    for (const c of chips) {
      c.disabled = touched;
      c.toggleAttribute("data-absent", touched && top >= 0 && !list(c.dataset.on).includes(top));
    }
    for (const li of lost) if (list(li.dataset.lost).includes(top)) li.hidden = false;
    root.toggleAttribute("data-bare", top < 0);
    peelBtn.textContent = top === 0 ? peelBtn.dataset.last! : peelBtn.dataset.first!;
    peelBtn.hidden = top < 0;
    runBtn.hidden = top <= 0;
    resetBtn.hidden = !touched;
  };

  /** at the first telling, the reader's picks against what it holds */
  const grade = () => {
    graded = true;
    let picked = 0, late = 0, missed = 0;
    for (const c of chips) {
      const on = list(c.dataset.on);
      const first = on.includes(0), mine = c.getAttribute("aria-pressed") === "true";
      const when = told.years[on[0]];
      const note = c.querySelector<HTMLElement>("[data-mark]")!;
      c.dataset.mark = first ? (mine ? "right" : "missed") : mine ? "wrong" : "later";
      note.textContent = first ? (zh ? "最早就有" : "there from the start") : zh ? `${when} 年才有` : `first in ${when}`;
      if (mine) picked++;
      if (mine && !first) late++;
      if (!mine && first) missed++;
    }
    const head = !picked
      ? zh ? "这次你没有选。" : "You picked nothing this time."
      : late
        ? zh ? `你选的 ${picked} 项里，有 ${late} 项是后来才添的。` : `Of the ${picked} you picked, ${late} ${late === 1 ? "was" : "were"} added later.`
        : missed
          ? zh ? "你选的都在最早那一份里，不过还漏了几样。" : "All you picked were there, though you missed some."
          : zh ? "全对。" : "All correct.";
    const tail = zh ? "反过来，最早那一份里的“很可能”和替他追查的人，今天的讲法里没有了。" : "And the first telling had things today's has lost, among them the doubt in “may well” and the man who traced it.";
    verdict.textContent = `${head}${zh ? "" : " "}${tail}`;
    verdict.hidden = false;
    root.dataset.graded = "";
    if (innerWidth < 1024) verdict.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" });
  };

  const step = async () => {
    if (busy || top < 0) return;
    busy = true;
    const sheet = sheets[top];
    const focus = document.activeElement;
    const next = () => {
      top--;
      show();
    };
    if (!still()) {
      if (sheet.querySelector(".new")) {
        sheet.classList.add("flash");
        await wait(running ? 280 : 460);
      }
      await peel(sheet, next);
    } else {
      sheet.style.visibility = "hidden";
      next();
    }
    if (top === 0 && !graded) grade();
    // a button that has just gone hands its focus on
    if ((focus === peelBtn && peelBtn.hidden) || (focus === runBtn && runBtn.hidden)) (peelBtn.hidden ? resetBtn : peelBtn).focus({ preventScroll: true });
    busy = false;
  };

  /** one column: bring the desk into view before the sheets start to move */
  const face = () => {
    const r = stack.getBoundingClientRect();
    if (innerWidth < 1024 && (r.top < 60 || r.bottom > innerHeight - 60)) $(".year").scrollIntoView({ block: "start", behavior: still() ? "auto" : "smooth" });
  };

  // the sheet itself can be tapped
  stack.addEventListener("click", () => {
    running = false;
    void step();
  });
  for (const c of chips) c.addEventListener("click", () => c.setAttribute("aria-pressed", String(c.getAttribute("aria-pressed") !== "true")));
  peelBtn.addEventListener("click", () => {
    running = false;
    face();
    void step();
  });
  runBtn.addEventListener("click", async () => {
    if (running) {
      running = false;
      return;
    }
    running = true;
    runBtn.textContent = runBtn.dataset.stop!;
    face();
    while (running && top > 0) {
      await step();
      if (running && top > 0) await wait(still() ? 900 : 180);
    }
    running = false;
    runBtn.textContent = runBtn.dataset.go!;
  });
  resetBtn.addEventListener("click", async () => {
    // a sheet on its way off lands first
    running = false;
    while (busy) await wait(60);
    top = sheets.length - 1;
    graded = false;
    delete root.dataset.graded;
    for (const s of sheets) {
      s.style.visibility = "";
      s.classList.remove("flash");
    }
    for (const c of chips) {
      c.setAttribute("aria-pressed", "false");
      delete c.dataset.mark;
      c.querySelector<HTMLElement>("[data-mark]")!.textContent = "";
    }
    for (const li of lost) li.hidden = true;
    verdict.hidden = true;
    show();
    face();
  });

  root.dataset.ready = "";
  for (const el of $$("[data-ctl]")) el.hidden = false;
  const ask = $("[data-ask]");
  ask.textContent = ask.dataset.ready!;
  show();
}

for (const root of document.querySelectorAll<HTMLElement>("[data-copies]")) initStack(root);
