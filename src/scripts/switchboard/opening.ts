/** Moves the switchboard with the page. How far the page has been scrolled, in screens, says where the eye is, what time
 *  it is and whose lamps are lit. Two things are done by hand: putting in a cord, and dialling. */
import type { V3 } from "../gl";
import { FOOT } from "./phone";
import { reach } from "./cords";
import { View, clamp, mixed, smooth, type Eye, type Light } from "./view";

interface Data { after: [number, number][]; before: number[]; order: number[]; panels: number[]; years: { d: number; y: number; n: number; t: string; by: string }[] }
const FIRST = 1.0472, STEP = 0.46542, STOP = -0.42;
const whole = (k: number) => FIRST + k * STEP - STOP - 0.24;
const lerp3 = (a: V3, b: V3, t: number): V3 => [mixed(a[0], b[0], t), mixed(a[1], b[1], t), mixed(a[2], b[2], t)];
const ease = (t: number) => t * t * (3 - 2 * t);

const ROOM: Light = { top: [0.74, 0.60, 0.42], side: [0.06, 0.07, 0.09], sun: [0, 0, 0], pane: [-420, 60, 8], tree: 0, wall: [0.44, 0.47, 0.38], exposure: 1.15, lamps: 1.75 };
const DARK: Light = { top: [0.02, 0.017, 0.014], side: [0.075, 0.095, 0.14], sun: [0, 0, 0], pane: [-420, 60, 8], tree: 0, wall: [0.44, 0.47, 0.40], exposure: 1.15, lamps: 1.75 };
const MORNING: Light = { top: [0.1, 0.09, 0.075], side: [0.58, 0.66, 0.76], sun: [3.1, 2.62, 1.88], pane: [150, 170, 6], tree: 0.8, wall: [0.55, 0.57, 0.48], exposure: 1.0, lamps: 1.9 };
const EVENING: Light = { top: [0.05, 0.045, 0.04], side: [0.3, 0.33, 0.42], sun: [2.9, 1.5, 0.64], pane: [420, 60, 9], tree: 0.8, wall: [0.55, 0.55, 0.46], exposure: 1.05, lamps: 1.7 };
const blend = (a: Light, b: Light, t: number): Light => ({ top: lerp3(a.top, b.top, t), side: lerp3(a.side, b.side, t), sun: lerp3(a.sun, b.sun, t), pane: lerp3(a.pane, b.pane, t), tree: mixed(a.tree, b.tree, t), wall: lerp3(a.wall, b.wall, t), exposure: mixed(a.exposure, b.exposure, t), lamps: mixed(a.lamps, b.lamps, t) });

export function initSwitchboard(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(q: string) => root.querySelector<T>(q)!;
  const all = <T extends HTMLElement = HTMLElement>(q: string) => [...root.querySelectorAll<T>(q)];
  const html = document.documentElement, stage = $("[data-stage]"), canvas = $<HTMLCanvasElement>("canvas"), still = matchMedia("(prefers-reduced-motion: reduce)");
  let made: View | null = null;
  try {
    made = View.make(canvas);
  } catch (e) {
    console.warn(e);
  }
  if (!made) {
    root.removeAttribute("data-live");
    html.removeAttribute("data-wait");
    all("[data-say]").forEach((s) => s.prepend(Object.assign(new Image(), { loading: "lazy", alt: "", src: `/switchboard/still-${s.dataset.pose}.avif`, className: "alone" })));
    return;
  }
  const V = made, zh = root.dataset.lang === "zh", D: Data = JSON.parse($("[data-sb-json]").textContent!), N = D.after.length;
  const says = all("[data-say]"), K = Object.fromEntries(says.map((s, i) => [s.dataset.pose!, i])) as Record<string, number>;
  const starts = all(".step").map((s) => Number(s.style.getPropertyValue("--at"))), st = (k: string) => starts[K[k]];
  const rails = all("[data-rail]"), holes = $("[data-holes]"), hole = all<HTMLButtonElement>("[data-hole]");
  const connect = $<HTMLButtonElement>("[data-connect]"), told = $("[data-told]"), regulars = $<HTMLButtonElement>("[data-regulars]"), retold = $("[data-retold]"), bodyL = says[K.list].querySelector<HTMLElement>("[data-body]")!, titleL = says[K.list].querySelector("h2")!, title0 = titleL.innerHTML;
  const yearB = $("[data-year]"), yearN = $("[data-count]"), yearBy = $("[data-by]");

  // pictures: three white caps that differ a little, amber, amber with a bar, nothing
  const cap = (kind: number, i: number) => (kind ? 2 + kind : (i * 7) % 3);
  const before = D.before.map(cap), after = D.after.map(([, k], i) => cap(k, i)), white = D.after.map((_, i) => (i * 7) % 3);
  const stays = D.after.map(([p]) => (p < 2 ? 1 : 0)), regular = D.after.map(([, k]) => k === 0), sacked = D.after.map(([p]) => p === 3), rank = new Array<number>(N);
  D.order.forEach((seat, i) => (rank[seat] = i));
  let when: number[] = []; // when midnight reaches each seat, 0..1

  let W = 1, H = 1, want = 0, now = -1, pose = -1, seen = false, raf = 0, last = 0, sharp = 1, slow = 0, tall = false, was: boolean | null = null, jump = true;
  let eyes: Record<string, Eye> = {}, only = 0, onlyTo = 0, night = 0;
  /** cords: which hole each stands in, what it goes to, how far in it is */
  type Line = { hole: number; to: V3 | null; p: number; goal: number; next: number; call: number; busy?: boolean };
  let lines: Line[] = [];
  let answered = 0;
  /** the dial */
  let year = 0, auto = -1, turn = 0, spin: { k: number; up: boolean; hold: boolean } | null = null, stopAt = -1, lit = D.years[0].n;

  function lay() {
    V.lay(tall, D.panels);
    const P = V.P, [x0, y0, x1, y1] = P.field;
    when = D.after.map(() => 0);
    P.seats.forEach((s) => s.n >= 0 && (when[s.n] = tall ? (y1 - s.y) / (y1 - y0) : (s.x - x0) / (x1 - x0)));
    lines = P.holes.map((_, i) => ({ hole: i, to: null, p: 0, goal: 0, next: 1.5 + ((i * 37) % 19) * 0.7, call: -1 }));
    // the three calls are answered with the nearest cords in front
    P.calls.forEach((c, k) => {
      const near = lines.filter((l) => l.call < 0).sort((a, b) => Math.abs(P.holes[a.hole][0] - c.x) - Math.abs(P.holes[b.hole][0] - c.x) + (P.holes[b.hole][1] - P.holes[a.hole][1]) * 0.2)[0];
      near.call = k;
      near.to = [c.x, c.y + 5.05, 39];
      if (k < answered) near.goal = near.p = 1;
    });
    // some are at work already when the reader comes in: which cord, to which place of the first panel
    const row = P.holes.length / 2;
    for (const [h, col, line] of tall ? [[row + 1, 6, -2], [6, 17, -3]] : [[4, 7, 6], [row + 4, 10, 3], [6, 4, 4], [row + 7, 12, 8]]) {
      const l = lines[h], w = tall ? 28 : 24, rows = Math.ceil(D.panels[0] / w), s = P.seats[(line < 0 ? rows + line : line) * w + col];
      if (l.call < 0) (l.to = [s.x, s.y + 5.05, 39]), (l.goal = l.p = 1), (l.busy = true), (l.next = 9 + h * 0.4);
    }
  }

  function measure() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    tall = W < 760;
    if (tall !== was) (was = tall), lay();
    const P = V.P, [bx0, , bx1, by1] = P.box, [fx0, fy0, fx1] = P.field, foot = (k: string) => says[K[k]].offsetTop + says[K[k]].offsetHeight;
    // the words over the list come in two lengths
    const few = !retold.hidden, tell2 = (f: boolean) => ((retold.hidden = !f), (bodyL.hidden = f), foot("list")), under = Math.max(tell2(!few), tell2(few));
    /** the cabinet from its cornice to the front of its shelf, below the words */
    const stand = (words: number, share: number, low: number, pitch: number): Eye => {
      const high = by1 - low, s = Math.min(((tall ? W * 1.0 : W * share)) / (tall ? fx1 - fx0 + 12 : bx1 - bx0 + 20), (H - words) / high), far = View.away(s, H), mid = low + (H - Math.max(words, H - s * high)) / s / 2;
      return { at: [0, mid, 0], far, yaw: 0, pitch, ox: 0, oy: -Math.max(words, H - s * high) / H };
    };
    const low = P.shelf - (tall ? 6 : 58), sc = tall ? W / 118 : clamp((W * 0.6) / 208, 2.6, 5.6), c0 = P.calls[0], edge = W * 0.43;
    eyes = {
      call: tall
        ? { at: [P.calls[1].x, c0.y - 4, 0], far: View.away(sc, H), yaw: 0.24, pitch: 0.17, ox: 0, oy: 0.42 }
        : { at: [bx0, P.shelf + 0.33 * (H / sc), 0], far: View.away(sc, H), yaw: 0.16, pitch: 0.11, ox: (edge / W) * 2 - 1, oy: 0 },
      all: stand(foot("all") + 34, 0.86, low, 0.08),
      list: stand(under + 28, 0.86, low, 0.05),
      dial: stand(H * 0.05, 0.6, P.shelf - 120, 0.06),
    };
    if (tall) {
      // the whole board small above, the telephone in front of its shelf
      const top = foot("dial") + 24, end = H * 0.715, high = by1 - (P.shelf - 30), s = Math.min((W * 0.94) / (bx1 - bx0), (end - top) / high);
      eyes.dial = { at: [0, by1 - high / 2, 0], far: View.away(s, H), yaw: 0, pitch: 0.05, ox: 0, oy: 1 - (2 * (top + (s * high) / 2)) / H };
    } else eyes.dial = { ...eyes.dial, ox: 0.31, oy: 0.0, at: [0, -8, 0], yaw: -0.1 };
    V.size(W, H, Math.min(W < 768 ? 2 : 1.75, devicePixelRatio || 1) * sharp);
    if (tall) {
      // the plugs in front stand clear of the title, however many lines it takes
      V.eye = eyes.call;
      V.aim();
      const foot0 = V.at([P.calls[1].x + 40, P.shelf, 122]), lamp = V.at([P.calls[1].x, c0.y, 0]);
      if (foot0 && lamp) eyes.call.oy += (2 * clamp(foot0.y - (says[K.call].offsetTop - 6), -90, lamp.y - 74)) / H;
    }
    jump = true;
    wake();
  }
  const go = (a: Eye, b: Eye, t: number): Eye => {
    const far = Math.exp(mixed(Math.log(a.far), Math.log(b.far), t)), k = Math.abs(Math.log(a.far / b.far)) < 0.02 ? t : (far - a.far) / (b.far - a.far);
    return { at: lerp3(a.at, b.at, k), far, yaw: mixed(a.yaw, b.yaw, t), pitch: mixed(a.pitch, b.pitch, t), ox: mixed(a.ox, b.ox, k), oy: mixed(a.oy, b.oy, k) };
  };

  const plug = (l: Line) => {
    const [x, z] = V.P.holes[l.hole];
    return reach([x, V.P.shelf, z], l.to, l.p, l.hole % 3, still.matches ? 0 : Math.sin(V.time * 0.7 + l.hole) * 1.2);
  };

  const tell = (i: number) => {
    const y = D.years[i];
    yearB.textContent = zh ? `${y.y} 年` : String(y.y);
    yearN.textContent = y.t;
    yearBy.textContent = y.by;
    hole.forEach((h, k) => h.setAttribute("aria-current", String(k === i)));
  };
  function dialTo(k: number) {
    if (spin?.k === k) return;
    if (still.matches) return void ((year = k), (lit = D.years[k].n), tell(k), wake());
    spin = { k, up: true, hold: false };
    wake();
  }
  function wheel(dt: number) {
    if (!spin) return;
    const top = whole(spin.k);
    if (spin.hold) return;
    if (spin.up) {
      turn += (dt / 1000) * 9 * (0.35 + 0.65 * Math.sin(Math.PI * clamp(turn / top, 0.08, 0.92)));
      if (turn >= top) (turn = top), (spin.up = false), reached(spin.k);
    } else {
      // a governor keeps the way back even
      turn -= (dt / 1000) * 4.3;
      if (turn <= 0) (turn = 0), (spin = null);
    }
  }
  const reached = (k: number) => ((year = k), (lit = D.years[k].n), (stopAt = k), tell(k));

  function take(i: number) {
    if (i === pose) return;
    pose = i;
    root.dataset.view = says[i].dataset.pose;
    says.forEach((s, j) => s.toggleAttribute("data-on", j === i));
    if (i !== K.list && onlyTo) count(false);
  }

  function show(y: number, dt: number) {
    const a0 = st("all"), m0 = st("midnight"), l0 = st("list"), d0 = st("dial");
    const back = smooth(a0 - 0.28, a0 + 0.42, y), mid = clamp((y - m0 - 0.05) / 1.1), over = smooth(l0 - 0.35, l0 + 0.15, y), dial = smooth(d0 - 0.12, d0 + 0.5, y);
    let e = go(eyes.call, eyes.all, back);
    if (over > 0) e = go(eyes.all, eyes.list, over);
    if (dial > 0) e = go(eyes.list, eyes.dial, dial);
    V.eye = e;

    // the light: the lamps of the room go out from midnight, then it is morning; along the years the sun goes round
    let L = ROOM;
    if (mid > 0) L = blend(ROOM, DARK, smooth(0.02, 0.34, mid));
    if (mid > 0.5) L = blend(DARK, MORNING, smooth(0.52, 1, mid));
    if (dial > 0) sunAt += ((D.years[year].y - 1910) / 115 - sunAt) * (jump ? 1 : 1 - Math.exp(-dt / 700));
    if (dial > 0) L = blend(MORNING, EVENING, dial * ease(clamp(sunAt)));
    const wall = mixed(0.17, 0.42, smooth(0.08, 0.5, mid));
    if (night) L = { ...L, top: lerp3([0, 0, 0], L.top, 0.72), side: [L.side[0] * 0.2, L.side[1] * 0.25, L.side[2] * 0.34], sun: [L.sun[0] * 0.13, L.sun[1] * 0.19, L.sun[2] * 0.36], wall: [L.wall[0] * wall, L.wall[1] * wall, L.wall[2] * wall * 1.05], exposure: L.exposure * 1.05, lamps: L.lamps * 0.92 };
    V.light = L;

    // who sits where, and whose lamp is lit
    only = jump ? onlyTo : only + (onlyTo - only) * (1 - Math.exp(-dt / 170));
    const third = dial > 0.001, k = jump ? 1 : 1 - Math.exp(-dt / 85), kd = jump ? 1 : 1 - Math.exp(-dt / 130);
    for (let i = 0; i < N; i++) {
      if (third) {
        V.a[i] = after[i]; V.b[i] = white[i];
        V.t[i] = smooth(0, 1, dial * 2.2 - when[i] * 0.9);
        const to = dial < 0.35 ? stays[i] * (1 - smooth(0, 0.3, dial)) : rank[i] < lit ? 1 : 0;
        V.on[i] += (to - V.on[i]) * kd;
      } else if (mid >= 1) {
        V.a[i] = after[i]; V.b[i] = regular[i] ? after[i] : 5; V.t[i] = regular[i] ? 0 : only;
        V.on[i] += (stays[i] * (regular[i] ? 1 : 1 - only) - V.on[i]) * k;
      } else {
        const g = when[i] * 0.30 + ((i * 73) % 97) / 97 * 0.05;
        V.a[i] = before[i]; V.b[i] = after[i];
        V.t[i] = smooth(g + 0.13, g + 0.24, mid);
        const to = mid < g + 0.06 ? 1 : mid > g + 0.36 ? stays[i] : 0;
        V.on[i] += (to - V.on[i]) * k;
      }
    }

    // whoever was laid off: a peg in the jack, driven in one after another once it is light; out again for the years
    for (let i = 0; i < N; i++) if (sacked[i]) {
      const g = 0.60 + 0.26 * (when[i] - 0.75) * 3 + ((i * 41) % 89) / 89 * 0.05;
      const to = third ? 1 - smooth(0, 0.22, dial) : smooth(g, g + 0.09, mid) * (regular[i] ? 1 : 1 - only);
      V.peg[i] = jump ? to : V.peg[i] + (to - V.peg[i]) * (1 - Math.exp(-dt / 90));
      if (V.peg[i] < 0.004) V.peg[i] = 0;
    }

    // cords
    const work = back > 0.35 && mid < 0.04, calls = V.P.calls;
    calls.forEach((_, c) => y > 0.42 + c * 0.17 && c >= answered && answer());
    for (const l of lines) {
      if (l.call >= 0) l.goal = l.call < answered && mid < 0.05 + l.call * 0.03 ? 1 : 0;
      else if (l.busy && back <= 0.35) l.goal = mid > 0.04 ? 0 : 1;
      else if (!work) l.goal = 0;
      else if (l.hole % 3 !== 1 || !tall) {
        if (V.time > l.next || jump) {
          if (l.goal) (l.goal = 0), (l.next = V.time + 1.4 + (l.hole % 5) * 0.5);
          else if (l.p < 0.01 && lines.filter((q) => q.goal && q.call < 0).length < (tall ? 3 : 10) && !lines.some((q) => q !== l && q.goal && Math.abs(V.P.holes[q.hole][0] - V.P.holes[l.hole][0]) < 26)) {
            // somebody within an arm's length
            const hx = V.P.holes[l.hole][0], near = V.P.seats.filter((s) => s.n >= 0 && Math.abs(s.x - hx) < 95), s = near[(Math.floor(V.time * 7.3) + l.hole * 53 + 11) % near.length];
            l.to = [s.x, s.y + 5.05, 39]; l.goal = 1; l.next = V.time + 7 + (l.hole % 7) * 1.7;
          } else l.next = V.time + 1 + (l.hole % 4) * 0.6;
        }
      }
      const pull = !l.goal && mid > 0.02, late = pull ? smooth(0, 1, clamp(mid * 9 - (l.hole % 20) * 0.12)) : 1;
      l.p = jump || still.matches ? l.goal : clamp(l.p + (l.goal ? 1 : -1) * (dt / (l.goal ? 900 : pull ? 420 : 760)) * late);
    }
    V.cords = lines.map(plug);
    // midnight is over: the cords just stand there
    V.pilots = calls.map((_, c) => (c < answered || mid > 0 ? 0 : still.matches ? 1 : c === answered ? 0.5 + 0.5 * Math.sign(Math.sin(V.time * 5.2)) : c === answered + 1 ? 0.5 + 0.5 * Math.sign(Math.sin(V.time * 5.2 + 2)) : 0));
    V.pilots = V.pilots.map((v, i) => (glow[i] += (v - glow[i]) * (jump ? 1 : 1 - Math.exp(-dt / 45))));

    // the telephone comes up from below
    wheel(dt);
    V.phone = null;
    if (dial > 0) {
      const size = tall ? clamp(H * 0.27, 170, 230) : clamp(H * 0.33, 200, 330), z = e.far * (1 - 92 / size * View.scale(e.far, H) * 1), at = zAt(z, tall ? 0.5 : 0.215, tall ? 0.835 : 0.72);
      const p: V3 = [at[0], at[1] - (1 - smooth(0.25, 1, dial)) * 260, at[2]];
      V.phone = { at: p, turn };
      // the receiver is off, in the reader's hand
      V.cords.push({ seat: [p[0] - 58, p[1] + FOOT + 9, p[2] + 4], end: [p[0] - 210, p[1] - 40, p[2] + 170], dir: [-0.5, 0.75, 0.45], slack: 60, pull: [-70, -95, 60], colour: [0.16, 0.085, 0.045], mark: 2, shell: [0, 0, 0], r: 3, bare: true });
    }

    const i = y >= d0 + 0.05 ? K.dial : mid > 0.62 ? K.list : y >= m0 - 0.02 ? K.midnight : back > 0.5 ? K.all : K.call;
    take(i);
    root.dataset.ink = night || (mid > 0.1 && mid < 0.74) || (tall && i === K.call) ? "light" : "dark";
    if (dial > 0.6) {
      const p = clamp((y - d0 - 0.5) / 1.35), pick = [0, 2, 4, 6, 9][Math.min(4, Math.floor(p * 5))];
      if (pick !== auto) (auto = pick), jump ? ((year = pick), (lit = D.years[pick].n), tell(pick)) : dialTo(pick);
    } else auto = -1;
    V.render();
    label(mid, dial, only);
    jump = false;
  }
  let sunAt = 0;
  const glow = [0, 0, 0];
  /** the point at depth z that falls at (u, v) of the stage, 0..1 from the top left */
  function zAt(z: number, u: number, v: number): V3 {
    V.aim();
    const e = V.eye, d = e.far - z, h = 2 * Math.tan(0.21) * d, w = (h * W) / H, x = (u - 0.5 - e.ox / 2) * w, y = (0.5 - v - e.oy / 2) * h;
    const cp = Math.cos(e.pitch), sp = Math.sin(e.pitch), cy = Math.cos(e.yaw), sy = Math.sin(e.yaw);
    const f: V3 = [-sy * cp, -sp, -cy * cp], r: V3 = [cy, 0, -sy], q: V3 = [-sp * sy, cp, -sp * cy];
    return [0, 1, 2].map((k) => V.pos[k] + f[k] * d + r[k] * x + q[k] * y) as V3;
  }
  const put = (el: HTMLElement, x: number, y: number) => (el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
  function label(mid: number, dial: number, few: number) {
    const o = smooth(0.7, 0.95, mid) * (1 - smooth(0, 0.3, dial)), P = V.P;
    rails.forEach((el, i) => {
      el.style.opacity = String(o);
      if (o <= 0) return;
      const p = P.panels[i], q = V.at([(p.x0 + p.x1) / 2, p.y1 + (tall ? 15.5 : 24), 13]), b = el.querySelector("b")!, v = b.dataset[few > 0.5 ? "r" : "n"]!;
      if (q) put(el, q.x, q.y);
      if (b.textContent !== v) b.textContent = v;
    });
    const ready = dial > 0.97;
    holes.toggleAttribute("data-on", ready);
    if (ready && V.phone) {
      const { at } = V.phone, { r, u, n } = P.dial, on = (x: number, y: number) => V.at([0, 1, 2].map((k) => at[k] + r[k] * x + u[k] * y + n[k] * 4.6) as V3)!;
      const m = on(0, 0), size = Math.abs(on(10, 0).x - m.x) / 10;
      centre = [m.x, m.y];
      hole.forEach((h, k) => {
        const a = FIRST + k * STEP, p = on(Math.cos(a) * 27.6, Math.sin(a) * 27.6), d = size * 12.4;
        h.style.width = h.style.height = `${d.toFixed(1)}px`;
        put(h, p.x - d / 2, p.y - d / 2);
      });
    }
  }
  let centre = [0, 0];

  // ---- by hand
  function answer() {
    if (answered >= V.P.calls.length) return;
    answered++;
    const left = V.P.calls.length - answered;
    told.textContent = zh ? (left ? `接通了。还有 ${left} 个在等。` : "都接通了。") : left ? `Connected. ${left} more waiting.` : "All connected.";
    if (!left) connect.hidden = true;
    wake();
  }
  connect.addEventListener("click", answer);
  // the flashing lamp, or the cord below it, will do as well
  stage.addEventListener("click", (e) => {
    if (pose !== K.call || (e.target as Element).closest("button, a") || answered >= V.P.calls.length) return;
    const r = stage.getBoundingClientRect(), l = lines.find((q) => q.call === answered)!, c = V.P.calls[answered], h = V.P.holes[l.hole];
    const near = ([[c.x, c.y, 0], [h[0], V.P.shelf + 34, h[1]]] as V3[]).some((p) => { const q = V.at(p); return q && Math.hypot(q.x - e.clientX + r.left, q.y - e.clientY + r.top) < 90; });
    if (near) answer();
  });
  stage.addEventListener("pointermove", (e) => {
    if (pose !== K.call || e.pointerType === "touch") return void (stage.style.cursor = "");
    const c = V.P.calls[Math.min(answered, V.P.calls.length - 1)], q = V.at([c.x, c.y, 0]), r = stage.getBoundingClientRect();
    stage.style.cursor = answered < V.P.calls.length && q && Math.hypot(q.x - e.clientX + r.left, q.y - e.clientY + r.top) < 90 ? "pointer" : "";
  });
  function count(few: boolean) {
    onlyTo = few ? 1 : 0;
    regulars.setAttribute("aria-pressed", String(few));
    regulars.textContent = few ? regulars.dataset.back! : regulars.dataset.off!;
    retold.hidden = !few;
    bodyL.hidden = few;
    titleL.innerHTML = few ? (zh ? "312 人里，只裁了 4 个" : "Out of 312, only 4 were laid off") : title0;
    wake();
  }
  regulars.addEventListener("click", () => count(!onlyTo));
  hole.forEach((h, k) => {
    let from = 0, base = 0, moved = 0, id = -1;
    const angle = (e: PointerEvent) => { const r = stage.getBoundingClientRect(); return Math.atan2(-(e.clientY - r.top - centre[1]), e.clientX - r.left - centre[0]); };
    h.addEventListener("pointerdown", (e) => {
      if (e.button || (spin && turn > 0.05)) return;
      id = e.pointerId; h.setPointerCapture(id); from = angle(e); base = moved = 0;
      spin = { k, up: true, hold: true }; stopAt = -1;
    });
    h.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id || !spin) return;
      let d = from - angle(e); from = angle(e);
      if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      base += d; moved += Math.abs(d); turn = clamp(base, 0, whole(k));
      if (turn >= whole(k) - 0.02 && stopAt !== k) reached(k);
      wake();
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id || !spin) return;
      id = -1;
      if (moved < 0.09) (spin = null), dialTo(k);
      else (spin.hold = false), (spin.up = false);
      wake();
    };
    h.addEventListener("pointerup", up);
    h.addEventListener("pointercancel", up);
    h.addEventListener("click", (e) => e.detail === 0 && dialTo(k)); // from the keyboard
  });

  // ---- frames
  const frame = (t: number) => {
    raf = 0;
    if (!seen || document.hidden || !V.ready) return void (last = 0);
    const dt = last ? Math.min(60, t - last) : 16, calm = still.matches;
    last = t;
    now = calm || now < 0 ? want : Math.abs(want - now) < 0.0005 ? want : now + (want - now) * (1 - Math.exp(-dt / 95));
    if (calm) jump = true;
    else V.time += dt / 1000;
    show(now, dt);
    slow = dt > 24 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 16 && sharp > 0.5) (sharp *= 0.8), (slow = 0), V.size(W, H, Math.min(W < 768 ? 2 : 1.75, devicePixelRatio || 1) * sharp);
    if (!calm || now !== want) raf = requestAnimationFrame(frame);
    else last = 0;
  };
  const wake = () => {
    if (!raf && seen) raf = requestAnimationFrame(frame);
  };
  const paint = () => ((night = html.dataset.mode === "dark" ? 1 : 0), wake());
  const read = () => {
    const r = root.getBoundingClientRect();
    want = Math.max(0, -(r.top - 60) / innerHeight);
    html.toggleAttribute("data-past-opening", r.bottom < 80);
    wake();
  };
  let due = 0;
  addEventListener("scroll", () => (due ||= requestAnimationFrame(() => ((due = 0), read()))), { passive: true });
  new IntersectionObserver(([e]) => ((seen = e.isIntersecting), wake())).observe(stage);
  document.addEventListener("visibilitychange", wake);
  new MutationObserver(paint).observe(html, { attributes: true, attributeFilter: ["data-mode"] });
  canvas.addEventListener("webglcontextlost", () => root.removeAttribute("data-drawn"));

  tell(0);
  paint();
  measure();
  new ResizeObserver(measure).observe(stage);
  document.fonts?.ready.then(measure);
  read();
  V.onload = wake;
  const ready = () => {
    now = want; jump = true;
    show(now, 16);
    root.setAttribute("data-drawn", "");
    html.removeAttribute("data-wait");
    wake();
  };
  V.load(ready).catch((e) => (console.warn(e), html.removeAttribute("data-wait")));
  // for the pictures and timings taken of this page
  (root as HTMLElement & { sb?: unknown }).sb = {
    V,
    finish: () => ((now = want), (spin = null), (turn = 0), (jump = true), show(now, 16)),
    time: () => {
      const gl = V.gl, px = new Uint8Array(4), a = performance.now();
      for (let i = 0; i < 20; i++) V.render(), gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return (performance.now() - a) / 20;
    },
  };
}
