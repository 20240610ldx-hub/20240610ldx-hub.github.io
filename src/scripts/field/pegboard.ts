/**
 * The pegboard of the development page. The board is a render (tools/pegboard); the balls are sprites of
 * its marbles, set on it in the board's own units (data/forms/pegboard-layout.json). A ball hops from pin
 * to pin and comes to rest in the slot of its real growth: the path is chosen to arrive there, the
 * bounces only tell the story. Resting balls stay on one canvas, balls in the air on another above it.
 */
import L from "../../data/forms/pegboard-layout.json";

interface Data {
  countries: [string, string, string][];
  balls: [number, number, number, number][];
}
type Ball = Data["balls"][number];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const COLS = 16, MARK = 3;
/** as in the study’s own guessing game (tools/cloth/make.py), these are not dealt out one by one */
const HELD = new Set(["CHN", "HKG", "TWN"]);
const PIN = 0.105, BIG = 0.25;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const slotOf = (g: number) => clamp(Math.floor(g) + 7, 0, COLS - 1);
const centre = (slot: number) => L.margin + slot + 0.5;

const host = document.querySelector<HTMLElement>("[data-pegboard]");
if (host) start(host);

function start(root: HTMLElement) {
  const zh = root.dataset.lang === "zh";
  const data = JSON.parse(root.querySelector("[data-balls]")!.textContent!) as Data;
  const plot = root.querySelector<HTMLElement>("[data-plot]")!;
  const [rest, air] = [...plot.querySelectorAll("canvas")];
  const rg = rest.getContext("2d")!, g = air.getContext("2d")!;
  const slots = [...root.querySelectorAll<HTMLButtonElement>("[data-slot]")];
  const clue = root.querySelector<HTMLElement>("[data-clue]")!;
  const reveal = root.querySelector<HTMLElement>("[data-reveal]")!;
  const scoreLine = root.querySelector<HTMLElement>("[data-score]")!;
  const drawButton = root.querySelector<HTMLButtonElement>("[data-draw]")!;
  const pick = root.querySelector<HTMLElement>("[data-pick]")!;
  const range = root.querySelector<HTMLInputElement>("[data-range]")!;
  const picked = root.querySelector<HTMLOutputElement>("[data-picked]")!;
  /** a minus sign, not a hyphen */
  const signed = (v: number | string) => String(v).replace("-", "−");
  const bin = (i: number) => (i === 0 ? (zh ? "低于 −6%" : "below −6%") : i === 15 ? (zh ? "8% 以上" : "8% or more") : zh ? `${signed(i - 7)} 到 ${signed(i - 6)}%` : `${signed(i - 7)} to ${signed(i - 6)}%`);
  range.addEventListener("input", () => {
    picked.textContent = bin(Number(range.value));
    mark("guess", Number(range.value));
  });
  /** light a slot on the board, or put its light out */
  const mark = (kind: "guess" | "hit", slot: number | null) => {
    const el = plot.querySelector<HTMLElement>(`[data-col="${kind}"]`)!;
    el.hidden = slot === null;
    if (slot !== null) el.style.left = `${((L.margin + slot) / L.w) * 100}%`;
  };
  /** may the reader still choose a slot for the ball in the funnel? */
  const open = (yes: boolean) => plot.toggleAttribute("data-guess", yes);
  const pours = [...root.querySelectorAll<HTMLButtonElement>("[data-pour]")];
  const piles = [...root.querySelectorAll<HTMLElement>("[data-pile]")];
  const marbles = new Image();
  marbles.src = "/field/development/marbles.avif";

  interface Fly {
    x: number[]; // board units
    y: number[];
    t0: number;
    dur: number;
    c: number; // marble
    r: number; // radius in board units
    slot: number;
    done?: () => void;
  }
  let unit = 0, dpr = 1, small = 0.1;
  let flying: Fly[] = [];
  let resting: number[][] = Array.from({ length: COLS }, () => []);
  let placed: { x: number; y: number; r: number; c: number }[] = [];
  let current: Ball | null = null;
  let chosen: number | null = null;
  let tries = 0, hits = 0, near = 0, raf = 0;
  /** one picture of each marble, with its shadow, at the sizes in use */
  const stamps = new Map<string, HTMLCanvasElement>();
  const stamp = (c: number, r: number) => {
    const px = Math.max(2, r * unit * dpr), key = `${c} ${px.toFixed(1)}`;
    let s = stamps.get(key);
    if (s) return s;
    s = document.createElement("canvas");
    const side = Math.ceil(px * 4);
    s.width = s.height = side;
    const x = s.getContext("2d")!;
    const shade = x.createRadialGradient(side / 2 + px * 0.42, side / 2 + px * 0.55, px * 0.2, side / 2 + px * 0.42, side / 2 + px * 0.55, px * 1.35);
    shade.addColorStop(0, "rgba(0,0,0,.62)");
    shade.addColorStop(0.65, "rgba(0,0,0,.4)");
    shade.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = shade;
    x.fillRect(0, 0, side, side);
    // in the strip each marble is 192 px square with a radius of 60
    const w = (px * 192) / 60;
    x.drawImage(marbles, c * 192, 0, 192, 192, side / 2 - w / 2, side / 2 - w / 2, w, w);
    stamps.set(key, s);
    return s;
  };
  const put = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, c: number) => {
    const s = stamp(c, r);
    ctx.drawImage(s, x * unit * dpr - s.width / 2, y * unit * dpr - s.height / 2);
  };

  // ---------------------------------------------------------------- the piles at the foot
  /** where the n-th ball of a slot lies */
  const seat = (slot: number, n: number, r: number) => {
    const across = Math.max(1, Math.floor(0.92 / (r * 2))), row = Math.floor(n / across);
    const x = centre(slot) + ((n % across) - (across - 1) / 2) * r * 2 + (row % 2 && across > 1 ? r * 0.16 : -r * 0.16 * (across > 1 ? 1 : 0));
    return [x, L.floor - r - row * r * 2 * 0.87] as const;
  };
  /** the radius at which the tallest slot of a set still fits under the pins */
  const fit = (counts: number[]) => {
    const room = L.floor - L.wall + 0.15, most = Math.max(...counts, 1);
    for (let r = 0.14; r > 0.05; r -= 0.002) {
      const across = Math.max(1, Math.floor(0.92 / (r * 2)));
      if (Math.ceil(most / across) * r * 2 * 0.87 <= room) return r;
    }
    return 0.05;
  };
  const repaint = () => {
    rg.clearRect(0, 0, rest.width, rest.height);
    for (const b of placed) put(rg, b.x, b.y, b.r, b.c);
  };
  const settle = (x: number, y: number, r: number, c: number) => {
    placed.push({ x, y, r, c });
    put(rg, x, y, r, c);
  };
  const size = () => {
    const w = plot.clientWidth;
    unit = w / L.w;
    dpr = Math.min(devicePixelRatio || 1, 2);
    for (const c of [rest, air]) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(((w * L.h) / L.w) * dpr);
    }
    stamps.clear();
    repaint();
    ask();
  };

  // ---------------------------------------------------------------- flight
  /** where a ball is along its way: across evenly, down like something falling, with a hop off each pin */
  const where = (f: Fly, k: number): [number, number] => {
    const p = k * (f.x.length - 1), i = Math.min(f.x.length - 2, Math.floor(p)), u = p - i;
    const hop = i > 0 && i < f.x.length - 2 ? Math.sin(Math.PI * u) * (f.r === BIG ? 0.3 : 0.17) : 0;
    return [f.x[i] + (f.x[i + 1] - f.x[i]) * u, f.y[i] + (f.y[i + 1] - f.y[i]) * u * u - hop];
  };
  const frame = (now: number) => {
    raf = 0;
    const landed: Fly[] = [], up: Fly[] = [];
    for (const f of flying) (now - f.t0 >= f.dur ? landed : up).push(f);
    flying = up;
    for (const f of landed) {
      if (f.c === MARK) settle(f.x[f.x.length - 1], f.y[f.y.length - 1], f.r, f.c);
      else {
        const [x, y] = seat(f.slot, resting[f.slot].length, f.r);
        resting[f.slot].push(f.c);
        settle(x, y, f.r, f.c);
      }
    }
    g.clearRect(0, 0, air.width, air.height);
    for (const f of flying) {
      if (now < f.t0) continue;
      const [x, y] = where(f, (now - f.t0) / f.dur);
      put(g, x, y, f.r, f.c);
    }
    for (const f of landed) f.done?.();
    if (flying.length) ask();
  };
  function ask() {
    raf ||= requestAnimationFrame(frame);
  }
  /** from the funnel, off one pin in every row, to the slot asked for */
  const path = (slot: number, r: number, endX: number, endY: number) => {
    const x = [L.w / 2 + (Math.random() - 0.5) * 0.3], y = [L.mouth - 0.5];
    let at = L.w / 2;
    const to = centre(slot);
    for (let i = 0; i < L.rows; i++) {
      const left = L.rows - i, need = to - at;
      // half a slot left or right keeps the ball on the pins; a hard bounce where the slot is far off
      let s = Math.random() < 0.5 + clamp((need / left) * 1.4, -0.5, 0.5) ? 0.5 : -0.5;
      if (Math.abs(need) > (left - 1) * 0.5) s = Math.sign(need || 1) * (Math.abs(need) > left * 0.5 ? 1.5 : 0.5);
      at = clamp(at + s, L.margin + 0.5, L.w - L.margin - 0.5);
      x.push(at);
      y.push(L.row0 + i * L.dy - PIN - r);
    }
    x.push(endX);
    y.push(endY);
    return { x, y };
  };
  const clear = () => {
    flying = [];
    resting = Array.from({ length: COLS }, () => []);
    placed = [];
    repaint();
    g.clearRect(0, 0, air.width, air.height);
    mark("guess", null);
    mark("hit", null);
    open(false);
    slots.forEach((b) => {
      b.removeAttribute("data-hit");
      b.setAttribute("aria-pressed", "false");
    });
  };
  const name = (b: Ball) => data.countries[b[0]][zh ? 1 : 2];
  const third = (q: number) => (zh ? ["低的三分之一", "中间的三分之一", "高的三分之一"][q] : ["the lowest third", "the middle third", "the highest third"][q]);

  // ---------------------------------------------------------------- guessing one ball
  drawButton.addEventListener("click", () => {
    clear();
    const dealt = data.balls.filter((b) => !HELD.has(data.countries[b[0]][0]));
    current = dealt[Math.floor(Math.random() * dealt.length)];
    chosen = null;
    reveal.hidden = true;
    pick.hidden = false;
    clue.textContent = zh
      ? `抽到一颗：某个国家或地区在 ${current[1]} 年代开始时，法治得分排在${third(current[3])}。它这十年年均增长多少？先猜一格。`
      : `A ball: a country or territory whose rule-of-law score at the start of the ${current[1]}s was in ${third(current[3])}. How fast did it grow? Guess the slot.`;
    drawButton.textContent = zh ? "换一颗" : "Another ball";
    // the ball waits in the funnel, its colour not yet given away
    put(rg, L.w / 2, L.mouth - 0.5, BIG, MARK);
    placed = [{ x: L.w / 2, y: L.mouth - 0.5, r: BIG, c: MARK }];
    open(true);
    // in one column, bring the button, the clue, the board and the slider onto one screen
    const last = getComputedStyle(pick).display === "none" ? plot.parentElement! : pick;
    if (matchMedia("(max-width: 1023px)").matches && last.getBoundingClientRect().bottom > innerHeight) drawButton.parentElement!.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  });
  const guess = (i: number) => {
    if (!current || chosen !== null) return;
    chosen = i;
    pick.hidden = true;
    open(false);
    mark("guess", i);
    const b = current, slot = slotOf(b[2]);
    slots[i].setAttribute("aria-pressed", "true");
    const land = () => {
      tries++;
      const miss = Math.abs(slot - i);
      if (miss === 0) hits++;
      if (miss <= 1) near++;
      slots[slot].setAttribute("data-hit", "");
      mark("hit", slot);
      reveal.hidden = false;
      const growth = `${b[2] > 0 ? "+" : ""}${signed(b[2].toFixed(1))}%`;
      // each phrase stays on one line
      const phrases = zh
        ? [`${name(b)}，${b[1]} 年代：`, `年均 ${growth}。`, miss === 0 ? "猜中了。" : `差了 ${miss} 格。`]
        : [`${name(b)}, ${b[1]}s:`, `${growth} a year.`, miss === 0 ? "Spot on." : `Off by ${miss} slot${miss > 1 ? "s" : ""}.`];
      reveal.replaceChildren(...phrases.flatMap((text, n) => {
        const span = Object.assign(document.createElement("span"), { textContent: text });
        return n && !zh ? [" ", span] : [span];
      }));
      scoreLine.textContent = zh ? `猜了 ${tries} 次，猜中 ${hits} 次，差一格以内 ${near} 次` : `${tries} ${tries === 1 ? "try" : "tries"}, ${hits} exact, ${near} within one slot`;
      current = null;
    };
    placed = [];
    repaint();
    const x = centre(slot), y = L.floor - BIG;
    if (still) {
      settle(x, y, BIG, MARK);
      land();
      return;
    }
    flying.push({ ...path(slot, BIG, x, y), t0: performance.now(), dur: 2600, c: MARK, r: BIG, slot, done: land });
    ask();
  };
  slots.forEach((button, i) => button.addEventListener("click", () => guess(i)));
  root.querySelector("[data-drop]")!.addEventListener("click", () => {
    const box = plot.getBoundingClientRect();
    if (box.top < 0 || box.bottom > innerHeight) plot.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    guess(Number(range.value));
  });
  // the slots on the board itself can be tapped too
  /** the slot under the pointer, if it is over one */
  const under = (e: MouseEvent) => {
    const box = plot.getBoundingClientRect();
    const u = (e.clientX - box.left) / unit, v = (e.clientY - box.top) / unit;
    return v > L.wall - 0.6 && u >= L.margin && u < L.margin + COLS ? Math.floor(u - L.margin) : null;
  };
  plot.addEventListener("click", (e) => {
    const slot = under(e);
    if (slot !== null) guess(slot);
  });
  plot.addEventListener("pointermove", (e) => {
    if (current && chosen === null && e.pointerType === "mouse") mark("guess", under(e));
  });
  plot.addEventListener("pointerleave", () => {
    if (current && chosen === null) mark("guess", null);
  });

  // ---------------------------------------------------------------- pouring whole piles
  const show = (q: number) => {
    piles[q].setAttribute("data-shown", "");
    if (piles.every((p) => p.hasAttribute("data-shown"))) root.querySelector(".piles")!.setAttribute("data-told", "");
  };
  const pour = (which: number[]) => {
    clear();
    current = null;
    pick.hidden = true;
    reveal.hidden = true;
    clue.textContent = zh ? "球正在落下。想再猜一颗，点“抽一颗球”。" : "The balls are falling. To guess another, draw a ball.";
    const set = data.balls.filter((b) => which.includes(b[3]));
    const counts = Array.from({ length: COLS }, () => 0);
    for (const b of set) counts[slotOf(b[2])]++;
    small = fit(counts);
    pours.forEach((p) => p.setAttribute("aria-pressed", String(p.dataset.pour === (which.length === 1 ? String(which[0]) : "all"))));
    // a shuffled stream, so that every slot grows at its own pace
    const order = [...set].sort(() => Math.random() - 0.5);
    const done = () => {
      which.forEach(show);
      clue.textContent = zh ? "落定了。三档并排的分布在下面。" : "All down. The three piles are compared below.";
    };
    if (still) {
      for (const b of order) {
        const slot = slotOf(b[2]), [x, y] = seat(slot, resting[slot].length, small);
        resting[slot].push(b[3]);
        settle(x, y, small, b[3]);
      }
      done();
      return;
    }
    const span = which.length > 1 ? 4800 : 2800, t0 = performance.now();
    order.forEach((b, n) => {
      const slot = slotOf(b[2]), last = n === order.length - 1;
      const way = path(slot, small, centre(slot), L.floor - small - 1.2);
      flying.push({ ...way, t0: t0 + (n / order.length) * span, dur: last ? 1450 : 1050 + Math.random() * 350, c: b[3], r: small, slot, done: last ? done : undefined });
    });
    ask();
    const box = plot.getBoundingClientRect();
    if (box.top < 0 || box.bottom > innerHeight) plot.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  pours.forEach((p) => p.addEventListener("click", () => pour(p.dataset.pour === "all" ? [0, 1, 2] : [Number(p.dataset.pour)])));

  marbles
    .decode()
    .then(() => {
      root.querySelectorAll<HTMLElement>("[data-ctl]").forEach((c) => (c.hidden = false));
      clue.textContent = clue.dataset.ready!;
      plot.setAttribute("data-live", "");
      root.querySelector(".piles")!.setAttribute("data-ready", "");
      size();
      let timer = 0;
      addEventListener("resize", () => {
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          if (Math.abs(plot.clientWidth / L.w - unit) > 0.01) size();
        }, 120);
      });
    })
    .catch((err) => console.error(err));
}
