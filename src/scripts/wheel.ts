/**
 * The places panel on the home page as a wheel picker: three sections side by side on top
 * (the one in the middle is open, its neighbours peek out and can be clicked), and under them a
 * wheel whose middle row is the chosen piece, the rows above and below turning away, smaller and
 * fainter. Click, drag, scroll or use the arrow keys to turn either; a click on a row beside the
 * middle brings it to the middle, and a click on the middle row or Enter opens it.
 *
 * Without JavaScript the panel stays the plain list of links it is rendered as.
 */
interface Group {
  name: string;
  items: { title: string; href: string }[];
}

/** row height, degrees per row and the wheel's radius, as in the prototype */
const H = 44, STEP = 20, R = 126;

export function initWheel(root: HTMLElement) {
  const groups: Group[] = JSON.parse(root.querySelector("[data-wheel-data]")!.textContent!);
  if (!groups.length) return;
  const count = root.dataset.count ?? "{name} {n} / {all}";
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const id = root.id || "wheel";

  root.querySelector("[data-wheel-flat]")?.remove();
  const tabs = el("div", "tabs");
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", root.dataset.tabs ?? "");
  const wheel = el("div", "wh");
  wheel.setAttribute("role", "listbox");
  wheel.tabIndex = 0;
  wheel.id = `${id}-list`;
  const band = el("div", "band");
  band.setAttribute("aria-hidden", "true");
  const status = el("p", "count");
  status.setAttribute("aria-live", "polite");
  status.setAttribute("aria-atomic", "true");
  root.append(tabs, wheel, status);
  root.classList.add("is-wheel");

  let cur = 0, raf = 0;
  // each section starts near the middle of its list, so rows show above the chosen one too
  const sel = groups.map((g) => Math.floor((g.items.length - 1) / 2)), rel: number[] = [];
  let rows: HTMLElement[] = [], pos = sel[0];
  const list = () => groups[cur].items;
  const clamp = (v: number) => Math.max(0, Math.min(list().length - 1, v));

  const buttons = groups.map((g, i) => {
    const b = el("button", "tab");
    b.type = "button";
    b.id = `${id}-tab-${i}`;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-controls", wheel.id);
    b.textContent = g.name;
    b.addEventListener("click", () => i !== cur && turn(i));
    tabs.append(b);
    return b;
  });

  function draw() {
    rows.forEach((e, i) => {
      const d = i - pos, a = d * STEP, r = (a * Math.PI) / 180;
      if (Math.abs(a) > 82) {
        e.style.visibility = "hidden";
        return;
      }
      e.style.visibility = "visible";
      e.style.transform = `translateY(${(R * Math.sin(r)).toFixed(1)}px) translateZ(${(R * 1.6 * (Math.cos(r) - 1)).toFixed(1)}px) rotateX(${(-a).toFixed(1)}deg)`;
      e.style.opacity = Math.max(0.06, 1 - Math.abs(d) * 0.27).toFixed(2);
    });
  }
  function say(text?: string) {
    status.textContent = text ?? count.replace("{name}", groups[cur].name).replace("{n}", String(sel[cur] + 1)).replace("{all}", String(list().length));
  }
  function mark() {
    rows.forEach((e, i) => e.setAttribute("aria-selected", i === sel[cur] ? "true" : "false"));
    wheel.setAttribute("aria-activedescendant", `${id}-o-${cur}-${sel[cur]}`);
    say();
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }
  function tick() {
    const d = sel[cur] - pos;
    if (Math.abs(d) < 0.004) {
      pos = sel[cur];
      raf = 0;
      draw();
      return;
    }
    pos += d * 0.2;
    draw();
    raf = requestAnimationFrame(tick);
  }
  function go(i: number) {
    sel[cur] = clamp(i);
    mark();
    if (calm.matches) {
      stop();
      pos = sel[cur];
      draw();
      return;
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function fill() {
    stop();
    wheel.replaceChildren(band);
    wheel.setAttribute("aria-labelledby", buttons[cur].id);
    rows = list().map((item, i) => {
      const e = el("div", "o");
      e.id = `${id}-o-${cur}-${i}`;
      e.setAttribute("role", "option");
      e.dataset.i = String(i);
      const t = el("span", "t");
      t.textContent = item.title;
      e.append(t);
      wheel.append(e);
      return e;
    });
    pos = sel[cur];
    mark();
    draw();
  }
  function place() {
    const n = groups.length;
    buttons.forEach((b, i) => {
      // -1, 0 or 1: left of the middle, the middle, right of it (the three join end to end)
      const r = ((i - cur + n + 1) % n) - 1;
      const jump = calm.matches || Math.abs(r - (rel[i] ?? r)) === 2;
      if (jump) b.style.transition = "none";
      b.style.transform = `translateX(calc(${r} * var(--gap-tab))) scale(${r ? 0.84 : 1})`;
      if (jump) {
        void b.offsetWidth;
        b.style.transition = "";
      }
      rel[i] = r;
      b.setAttribute("aria-selected", r === 0 ? "true" : "false");
      b.tabIndex = r === 0 ? 0 : -1;
    });
  }
  function turn(k: number) {
    cur = (k + groups.length) % groups.length;
    place();
    fill();
  }
  function open() {
    const item = list()[sel[cur]];
    if (item) location.href = item.href;
  }
  const side = (key: string) => (key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0);

  /* ---------- the sections on top ---------- */
  tabs.addEventListener("keydown", (e) => {
    const k = side(e.key);
    if (!k) return;
    e.preventDefault();
    turn(cur + k);
    buttons[cur].focus();
  });
  let lock = 0;
  tabs.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, now = Date.now();
      if (Math.abs(d) < 8 || now - lock < 380) return;
      lock = now;
      turn(cur + (d > 0 ? 1 : -1));
    },
    { passive: false },
  );
  let tx: number | null = null;
  tabs.addEventListener("pointerdown", (e) => (tx = e.clientX));
  tabs.addEventListener("pointerup", (e) => {
    if (tx === null) return;
    const d = e.clientX - tx;
    tx = null;
    if (Math.abs(d) > 30) turn(cur + (d < 0 ? 1 : -1));
  });

  /* ---------- the wheel ---------- */
  wheel.addEventListener("keydown", (e) => {
    const k = ({ ArrowDown: 1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (k) {
      e.preventDefault();
      go(sel[cur] + k);
    } else if (e.key === "Home") {
      e.preventDefault();
      go(0);
    } else if (e.key === "End") {
      e.preventDefault();
      go(list().length - 1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      open();
    } else if (side(e.key)) {
      e.preventDefault();
      turn(cur + side(e.key));
    }
  });
  let acc = 0;
  wheel.addEventListener(
    "wheel",
    (e) => {
      // turning the wheel never scrolls the page
      e.preventDefault();
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      if (acc * d < 0) acc = 0;
      acc += d;
      if (Math.abs(acc) >= 40) {
        go(sel[cur] + (acc > 0 ? 1 : -1));
        acc = 0;
      }
    },
    { passive: false },
  );
  let drag: { y: number; p: number; hit?: number; moved: boolean } | null = null;
  wheel.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    stop();
    const row = (e.target as HTMLElement).closest<HTMLElement>(".o");
    drag = { y: e.clientY, p: pos, hit: row ? Number(row.dataset.i) : undefined, moved: false };
    wheel.setPointerCapture(e.pointerId);
  });
  wheel.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dy = e.clientY - drag.y;
    if (Math.abs(dy) > 5) drag.moved = true;
    if (!drag.moved) return;
    const v = drag.p - dy / H, c = clamp(v);
    pos = c + (v - c) * 0.3;
    draw();
  });
  const end = (e: PointerEvent) => {
    if (!drag) return;
    const a = drag;
    drag = null;
    if (a.moved) go(Math.round(pos));
    else if (e.type === "pointerup" && a.hit !== undefined) {
      if (a.hit === sel[cur]) {
        go(a.hit);
        open();
      } else go(a.hit);
    } else go(sel[cur]);
  };
  wheel.addEventListener("pointerup", end);
  wheel.addEventListener("pointercancel", end);

  /* ---------- Esc closes the panel: focus leaves it, so it fades out ---------- */
  root.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    (document.activeElement as HTMLElement | null)?.blur();
  });

  calm.addEventListener("change", () => {
    stop();
    pos = sel[cur];
    place();
    draw();
  });

  place();
  fill();
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string) {
  const e = document.createElement(tag);
  e.className = cls;
  return e;
}
