/**
 * The lens beside the landscape: the few cells under the ring drawn large, as the characters they are,
 * with what they belong to and the throw that put this one there. It goes where it is pointed; left
 * alone, it goes round the picture by itself.
 */
import { PART } from "./shanhai.js";
import { FACE, KIND, LIVE, REFLECTION, type Said } from "./words";

const P = PART as Record<string, number>, CELL = [5, 6];
/** where it goes by itself: points on the picture, or the two things that move */
const ROUND: (readonly [number, number] | "boat" | "ox")[] = [[706, 512], [588, 474], [640, 800], "boat", [742, 1066], [438, 86], [116, 716], "ox", [452, 470], [300, 446]];
const STAY = 6200, GO = 1500;

export function initGlass(root: HTMLElement, art: any, canvas: HTMLCanvasElement, still: MediaQueryList) {
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector(s) as unknown as T;
  const zh = document.documentElement.lang.startsWith("zh"), L = zh ? 0 : 1;
  const box = $("[data-glass]"), lens = $<HTMLCanvasElement>("[data-lens]"), g = lens.getContext("2d")!, ring = $("[data-ring]"), hang = $("[data-hang]");
  const rays = $<SVGSVGElement>("[data-rays]"), [a, b] = Array.from(rays.querySelectorAll("line"));
  const kind = $("[data-kind]"), why = $("[data-why]"), odds = $("[data-odds]"), told = $("[data-told]"), sign = $("[data-sign]");
  const at = { x: 706, y: 512 }, to = { x: 706, y: 512 }, from = { x: 706, y: 512 };
  let D = 0, dpr = 1, zoom = 5, raf = 0, shown = false, off = false, was = 0, drawn = 0, held = 0, step = 0, since = 0, k = 1;

  // ---------------------------------------------------------------- where things are on the page
  let O = { x: 0, y: 0 }, C = { x: 0, y: 0 }, wide = false;
  const fit = () => {
    const h = hang.getBoundingClientRect(), c = canvas.getBoundingClientRect(), l = lens.getBoundingClientRect();
    if (!c.width || !l.width) return;
    k = c.width / art.W;
    O = { x: c.left - h.left, y: c.top - h.top };
    C = { x: l.left - h.left + l.width / 2, y: l.top - h.top + l.height / 2 };
    wide = l.left > c.right;
    dpr = Math.min(3, devicePixelRatio || 1);
    D = l.width;
    // some thirteen cells across, whatever the lens's size
    zoom = D / 66;
    const px = Math.round(D * dpr);
    if (lens.width !== px) lens.width = lens.height = px;
    rays.setAttribute("viewBox", `0 0 ${h.width} ${h.height}`);
    ring.style.width = ring.style.height = `${(D / zoom) * k}px`;
    drawn = 0;
    place();
  };
  const place = () => {
    const r = (D / zoom / 2) * k, x = O.x + at.x * k, y = O.y + at.y * k, R = D / 2;
    ring.style.translate = `${at.x * k - r}px ${at.y * k - r}px`;
    if (!wide) return;
    const dx = C.x - x, dy = C.y - y, d = Math.hypot(dx, dy), t = Math.atan2(dy, dx), o = Math.acos(Math.max(-1, Math.min(1, (r - R) / d)));
    [a, b].forEach((l, i) => {
      const u = t + (i ? -o : o), p = [x + r * Math.cos(u), y + r * Math.sin(u), C.x + R * Math.cos(u), C.y + R * Math.sin(u)];
      ["x1", "y1", "x2", "y2"].forEach((n, j) => l.setAttribute(n, p[j].toFixed(1)));
    });
  };

  // ---------------------------------------------------------------- what is under it
  let last = "", lastKind: Said | null = null;
  const read = () => {
    const s = art.probe(at.x, at.y), c = s.cell, hill = s.kind === P.left || s.kind === P.right;
    let said: Said = s.live ? LIVE[s.live] : c.reflected && s.char ? REFLECTION : KIND[s.kind];
    if (!s.live && hill) {
      const f = FACE.find(([to]) => c.shade <= to)![1], n = KIND[s.kind].name;
      said = { name: [`${n[0]}，${f.name[0]}`, `${n[1]}, ${f.name[1]}`], why: f.why };
    }
    if (said.name[L] !== lastKind?.name[L]) {
      kind.textContent = said.name[L];
      why.textContent = said.why[L];
      lastKind = said;
    }
    // things drawn on purpose are not thrown for
    const thrown = !s.live && c.part !== P.sky && c.part === s.kind;
    const id = `${s.col},${s.row},${s.live ?? ""}`;
    if (id === last) return;
    last = id;
    const ch = s.live ? "" : s.char;
    sign.textContent = ch === "█" ? "■" : ch === "▪" ? "▪" : ch;
    sign.toggleAttribute("data-none", !ch);
    odds.toggleAttribute("data-none", !thrown);
    if (thrown) {
      const chance = Math.round(c.chance * 100), roll = Math.min(99, Math.floor(c.roll * 100)), hit = c.roll < c.chance;
      odds.style.setProperty("--chance", String(c.chance));
      odds.style.setProperty("--roll", String(c.roll));
      const act = c.part === P.black ? (zh ? "涂满" : "filled in") : zh ? "落字" : "set";
      told.textContent = zh
        ? `这一格${act}的机会是 ${chance}%，掷出 ${roll}，${hit ? act : "空着"}。`
        : `Chance of being ${act}: ${chance}%. Thrown: ${roll}. ${hit ? (c.part === P.black ? "Filled in." : "Set.") : "Left blank."}`;
    } else
      told.textContent = s.live
        ? ""
        : c.part === P.sky && s.kind === P.sky
          ? zh ? "天上不掷骰子。" : "Nothing is thrown for here."
          : zh ? "这个字是照着形状放的，不靠掷骰子。" : "This one was placed, not thrown for.";
  };

  const draw = () => {
    const px = lens.width, z = zoom * dpr;
    art.look(g, at.x, at.y, z, px, px);
    // the cells, and the one in the middle
    const [w, h] = CELL, t = art.tones(), x0 = at.x - px / 2 / z, y0 = at.y - px / 2 / z, x1 = at.x + px / 2 / z, y1 = at.y + px / 2 / z;
    g.lineWidth = 1 / z;
    g.strokeStyle = `rgb(${t.ink.join(" ")} / .13)`;
    g.beginPath();
    for (let x = Math.ceil(x0 / w) * w; x < x1; x += w) g.moveTo(x, y0), g.lineTo(x, y1);
    for (let y = Math.ceil(y0 / h) * h; y < y1; y += h) g.moveTo(x0, y), g.lineTo(x1, y);
    g.stroke();
    g.strokeStyle = t.night ? "#f0a07e" : "#c6613f";
    g.lineWidth = 2 / zoom;
    g.strokeRect(Math.floor(at.x / w) * w, Math.floor(at.y / h) * h, w, h);
  };

  // ---------------------------------------------------------------- going about
  const target = (i: number) => {
    const t = ROUND[i % ROUND.length];
    if (typeof t !== "string") return { x: t[0], y: t[1] };
    const p = art.places();
    return t === "boat" ? { x: p.boat.x - 6, y: p.boat.y + 22 } : { x: p.ox.x * p.unitX, y: p.ox.y + 16 };
  };
  const ease = (p: number) => p * p * (3 - 2 * p);
  const tick = (now: number) => {
    raf = shown && !off ? requestAnimationFrame(tick) : 0;
    const dt = Math.min(0.05, (now - was) / 1000);
    was = now;
    if (!D) return;
    if (!still.matches && now > held) {
      if (!since || now - since > STAY) {
        if (since || held) step++;
        since = now;
        Object.assign(from, at);
      }
      const p = Math.min(1, (now - since) / GO), t = target(step), e = ease(p);
      to.x = from.x + (t.x - from.x) * e;
      to.y = from.y + (t.y - from.y) * e;
      Object.assign(at, to);
    } else {
      const f = still.matches ? 1 : 1 - Math.exp(-dt * 16);
      at.x += (to.x - at.x) * f;
      at.y += (to.y - at.y) * f;
    }
    const moving = Math.hypot(at.x - px, at.y - py) > 0.02;
    if (moving) place();
    // what moves in the picture moves ten times a second; so does the lens when it is still
    if (moving || now - drawn > 100) {
      draw();
      read();
      drawn = now;
      [px, py] = [at.x, at.y];
    }
  };
  let px = -1, py = -1;
  const go = () => {
    if (!raf && shown && !off) {
      was = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  const aim = (x: number, y: number, rest = 5000) => {
    to.x = Math.max(2, Math.min(art.W - 2, x));
    to.y = Math.max(2, Math.min(art.H - 2, y));
    held = performance.now() + rest;
    since = 0;
    go();
  };
  const spot = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    aim(((e.clientX - r.left) / r.width) * art.W, ((e.clientY - r.top) / r.height) * art.H);
  };
  canvas.addEventListener("pointermove", spot);
  canvas.addEventListener("pointerdown", spot);
  ring.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[(e as KeyboardEvent).key];
    if (!d) return;
    e.preventDefault();
    const n = (e as KeyboardEvent).shiftKey ? 8 : 1;
    aim((Math.floor(to.x / CELL[0]) + 0.5 + d[0] * n) * CELL[0], (Math.floor(to.y / CELL[1]) + 0.5 + d[1] * n) * CELL[1], 20000);
  });
  new ResizeObserver(fit).observe(hang);
  new ResizeObserver(fit).observe(lens);
  new IntersectionObserver(([e]) => {
    shown = e.isIntersecting;
    go();
  }).observe(box);
  fit();
  return {
    fit,
    cell: () => ({
      col: Math.max(0, Math.min(art.cols - 1, Math.floor(at.x / CELL[0]))),
      row: Math.max(0, Math.min(art.rows - 1, Math.floor(at.y / CELL[1]))),
    }),
    /** the picture has been taken apart, or put together again */
    rest(on: boolean) {
      off = on;
      if (!on) fit();
      go();
    },
  };
}
