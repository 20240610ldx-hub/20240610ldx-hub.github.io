/**
 * Ten catalogue cards on a desk (views/DeskView.astro). Every line of the opening has one layout
 * of the desk; scrolling carries each card from one to the next as a hand would: the top one
 * first, lifted, turned a little on the way and set down slowly. A red pencil goes with them. It
 * underlines what is read, draws the three circles and the empty place, and writes the last card.
 * Plain elements and transforms; the light comes from the upper left, so every shadow is worked
 * out from the angle a card lies at.
 */
import { CARDS, LINES } from "../data/forms/desk";
import { clamp01, runOpening, type Stage } from "./opening";

/** a card's own size, before it is scaled */
const CW = 510, CH = 312;
interface Place {
  x: number;
  y: number;
  /** turned, in degrees; scaled; how far out of the light (0..1) */
  r: number;
  s: number;
  dim: number;
  z: number;
}
type XY = [number, number];
/** a stretch of the scroll in which the pencil writes, and where its point is then */
interface Stroke {
  a: number;
  b: number;
  at(p: number): XY;
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);
/** picked up quickly, put down slowly */
const ease = (t: number) => 1 - (1 - smooth(t)) ** 1.7;
/** a fixed wobble for each card, so that nothing lies perfectly straight */
const wob = (i: number, k: number) => Math.sin(i * 12.9898 + k * 78.233) * 0.5 + Math.sin(i * 4.1 + k * 3.7) * 0.5;
const RAD = Math.PI / 180;
/** a point on a card, given from its upper left corner, on the desk */
const onCard = (p: Place, lx: number, ly: number): XY => {
  const u = (lx - CW / 2) * p.s, v = (ly - CH / 2) * p.s, c = Math.cos(p.r * RAD), s = Math.sin(p.r * RAD);
  return [p.x + u * c - v * s, p.y + u * s + v * c];
};
/** a shadow is painted afresh each time it changes, so it changes in steps too small to see */
const coarse = (v: number) => (Math.round(v * 25) / 25).toString();
/** the light, as a card turned by r degrees sees it */
const light = (el: HTMLElement | SVGElement, r: number) => {
  const c = Math.cos(-r * RAD), s = Math.sin(-r * RAD);
  el.style.setProperty("--sx", coarse(0.45 * c - s));
  el.style.setProperty("--sy", coarse(0.45 * s + c));
};
const pathOf = (p: XY[]) => p.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

export function initDesk(root: HTMLElement) {
  const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-card]"));
  const heads = Array.from(root.querySelectorAll<HTMLElement>("[data-pile]"));
  const venn = root.querySelector<SVGSVGElement>("[data-venn]");
  const names = Array.from(root.querySelectorAll<HTMLElement>("[data-ask]"));
  const gap = root.querySelector<SVGGElement>("[data-gap]");
  const blank = root.querySelector<HTMLElement>("[data-blank]");
  const pencil = root.querySelector<SVGSVGElement>("[data-pencil]");
  const rod = root.querySelector<HTMLElement>("[data-rod]");
  if (!venn || !gap || !blank || !pencil || !rod) return;
  const washes = Array.from(venn.querySelectorAll<SVGPathElement>(".wash"));
  const rings = Array.from(venn.querySelectorAll<SVGPathElement>(".ring"));
  const gapFill = venn.querySelector<SVGPathElement>(".gapfill");
  const piles = [0, 1, 2, 3].map((g) => CARDS.map((c, i) => (c.pile === g ? i : -1)).filter((i) => i >= 0));

  let states: Place[][] = [], late: number[][] = [], wide = true, strokes: Stroke[] = [];
  let A = { x: 0, y: 0, w: 1, h: 1 }, C: XY = [0, 0], R = 1;
  let rest = { x: 0, y: 0, r: 0 }, long = 340, dashes: SVGPathElement[] = [];

  /** where the lines of an inline element run on its card, as written */
  const linesOn = (card: HTMLElement, el: Element | null) => {
    if (!el) return [];
    const was = card.style.transform;
    card.style.transform = "none";
    const o = card.getBoundingClientRect(), out = Array.from(el.getClientRects()).map((r) => ({ x: r.left - o.left, y: r.bottom - o.top, w: r.width }));
    card.style.transform = was;
    return out.filter((r) => r.w > 1);
  };
  const along = (ls: { x: number; y: number; w: number }[], p: number, up = 0): XY => {
    let d = p * ls.reduce((n, l) => n + l.w, 0);
    for (const l of ls) {
      if (d <= l.w) return [l.x + d, l.y - up];
      d -= l.w;
    }
    const e = ls[ls.length - 1];
    return [e.x + e.w, e.y - up];
  };

  const layout = ({ vw, vh }: Stage) => {
    wide = vw / vh > 1.05;
    A = wide ? { x: vw * 0.395, y: 96, w: vw * 0.58, h: vh - 96 - 74 } : { x: 10, y: vh * 0.375, w: vw - 20, h: vh * 0.625 - 62 };
    const at = (fx: number, fy: number) => ({ x: A.x + A.w * fx, y: A.y + A.h * fy });
    const cx = A.x + A.w / 2, cy = A.y + A.h / 2;
    // 0: a loose pile, just off the rod
    const p0 = cards.map((_, i): Place => ({ x: cx + wob(i, 1) * A.w * 0.13, y: cy + wob(i, 2) * A.h * 0.1, r: wob(i, 3) * 13 - 3, s: wide ? 0.72 : 0.5, dim: 0, z: i }));
    // 1: spread out, by year
    const order = CARDS.map((_, i) => i).sort((a, b) => CARDS[a].year - CARDS[b].year || a - b);
    const cols = 3, rows = 4, s1 = Math.min((A.w * 0.985) / (cols * (CW + 21)), A.h / (rows * (CH + 19)));
    const p1 = cards.map((_, i): Place => {
      const k = order.indexOf(i), row = Math.floor(k / cols), n = row === 3 ? 1 : cols;
      return { x: cx + ((k % cols) - (n - 1) / 2) * (CW + 21) * s1, y: A.y + (A.h * (row + 0.5)) / rows, r: wob(i, 4) * 2.6, s: s1, dim: 0, z: k };
    });
    // 2: four piles, fanned so that every heading shows; two by two on a phone
    const pc = wide ? 4 : 2, s2 = wide ? (A.w * 0.97) / (4 * (CW + 24)) : (A.w * 0.94) / (2 * (CW + 24));
    const p2: Place[] = [];
    piles.forEach((g, q) => {
      const col = q % pc, row = Math.floor(q / pc), x = A.x + (A.w * (col + 0.5)) / pc;
      const top = wide ? A.y + A.h * 0.29 : A.y + 26 + row * (A.h / 2), step = CH * s2 * (wide ? 0.6 : 0.36);
      g.forEach((i, n) => (p2[i] = { x: x + wob(i, 5) * 5, y: top + CH * s2 * 0.5 + n * step, r: wob(i, 6) * 2.4, s: s2, dim: 0, z: n }));
    });
    // 3 to 6: one pile at a time, close enough to read; the others wait in a heap at the edge
    const near = piles.map((g) =>
      cards.map((_, i): Place => {
        const n = g.indexOf(i);
        if (n < 0)
          return wide
            ? { x: A.x + A.w - 18 + wob(i, 7) * 14, y: A.y + A.h * 0.145 + wob(i, 10) * 14, r: 84 + wob(i, 8) * 15, s: 0.4, dim: 1, z: i }
            : { x: A.x + A.w * 0.5 + wob(i, 7) * 60, y: A.y + A.h + 150, r: wob(i, 8) * 12, s: 0.3, dim: 1, z: i };
        const three = [[0.32, 0.235, -1.8], [0.64, 0.515, 1.4], [0.3, 0.795, -1]], two = [[0.36, 0.31, -1.6], [0.57, 0.705, 1.7]];
        const [fx, fy, r] = (g.length === 3 ? three : two)[n];
        const s = g.length === 3 ? Math.min((A.w * 0.56) / CW, (A.h * 0.345) / CH) : Math.min((A.w * 0.66) / CW, (A.h * 0.42) / CH);
        const m = Math.min((A.w * 0.9) / CW, (A.h * 0.36) / CH);
        return wide ? { ...at(fx, fy), r, s, dim: 0, z: 20 + n } : { ...at(0.5 + (n % 2 ? 0.035 : -0.035), g.length === 3 ? 0.2 + n * 0.29 : 0.27 + n * 0.4), r, s: m, dim: 0, z: 20 + n };
      }),
    );
    // 7: three circles, and each card where its answers put it
    C = [cx, A.y + A.h * (wide ? 0.5 : 0.47)];
    R = Math.min(A.w * (wide ? 0.30 : 0.31), A.h * (wide ? 0.315 : 0.31));
    const spots: Record<string, XY[]> = {
      "100": [[-1.10, -0.74], [-1.20, -0.36], [-0.70, -1.08]],
      "010": [[1.08, -0.60]],
      "001": [[0, 1.16]],
      "110": [[0, -0.82]],
      "101": [[-0.72, 0.09], [-0.56, 0.45]],
      "011": [[0.72, 0.09], [0.56, 0.45]],
    };
    const used: Record<string, number> = {};
    const sv = (R * (wide ? 0.45 : 0.5)) / CW;
    const p7 = CARDS.map((c, i): Place => {
      const key = c.asks.map(Number).join(""), n = (used[key] = (used[key] ?? -1) + 1);
      const [u, v] = spots[key][n];
      return { x: C[0] + u * R, y: C[1] + v * R, r: wob(i, 9) * 4, s: sv, dim: 0, z: 10 + i };
    });
    const p8 = p7.map((p) => ({ ...p, dim: 0.45 }));
    states = [p0, p1, p2, ...near, p7, p8, p8];
    // the card on top leaves first; a card that stays has no turn
    late = states.map((a, i) => {
      const b = states[i + 1] ?? a, out: number[] = a.map(() => 0);
      a.map((_, k) => k).filter((k) => Math.hypot(a[k].x - b[k].x, a[k].y - b[k].y) > 2).sort((p, q) => a[q].z - a[p].z).forEach((k, n) => (out[k] = n * 0.022));
      return out;
    });

    // ---- the three circles, drawn by hand: a little out of round, and closed past their start
    venn.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
    const mid: XY[] = [[-0.54, -0.42], [0.54, -0.42], [0, 0.52]];
    const round = (i: number, j: number) =>
      Array.from({ length: 121 }, (_, k): XY => {
        const q = k / 120, a = -2.35 + i * 0.5 + j * 0.3 + q * Math.PI * 2 * (j ? 0.93 : 1.045);
        const r = R * (1 + 0.007 * Math.sin(2 * a + i * 2 + j) + 0.005 * Math.sin(3 * a + i + j * 3) + (j ? 0.004 : 0.016 * (q - 0.5)));
        return [C[0] + mid[i][0] * R + Math.cos(a) * r, C[1] + mid[i][1] * R + Math.sin(a) * r];
      });
    const loops = [0, 1, 2].map((i) => round(i, 0));
    washes.forEach((c, i) => c.setAttribute("d", pathOf(loops[i])));
    rings.forEach((c, k) => {
      const i = k >> 1;
      c.setAttribute("d", pathOf(k % 2 ? round(i, 1) : loops[i]));
      c.setAttribute("pathLength", "1");
    });
    const put = (el: HTMLElement, x: number, y: number) => (el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
    const w = names.map((n) => n.offsetWidth), top = C[1] - 1.43 * R - 30;
    put(names[0], Math.min(C[0] - 0.54 * R - w[0] / 2, C[0] - 9 - w[0]), top);
    put(names[1], Math.max(C[0] + 0.54 * R - w[1] / 2, C[0] + 9), top);
    if (wide) put(names[2], C[0] + 0.98 * R, C[1] + 0.92 * R);
    else put(names[2], C[0] - w[2] / 2, C[1] + 1.55 * R);

    // ---- the empty place, in dashes
    const gw = CW * sv * 1.04, gh = CH * sv * 1.06, gx = C[0] - gw / 2, gy = C[1] - 0.13 * R - gh / 2;
    const edge = (p: number): XY => {
      let d = p * 2 * (gw + gh);
      if (d < gw) return [gx + d, gy + 0.6 * Math.sin(d / 9)];
      if ((d -= gw) < gh) return [gx + gw + 0.6 * Math.sin(d / 7), gy + d];
      if ((d -= gh) < gw) return [gx + gw - d, gy + gh + 0.7 * Math.sin(d / 8)];
      return [gx, gy + gh - (d - gw)];
    };
    const n = 2 * Math.round((gw + gh) / 13);
    gap.replaceChildren();
    dashes = Array.from({ length: n }, (_, k) => {
      const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
      el.setAttribute("d", pathOf([edge(k / n), edge((k + 0.28) / n), edge((k + 0.56) / n)]));
      return gap.appendChild(el);
    });
    gapFill?.setAttribute("d", `M${gx} ${gy}h${gw}v${gh}h${-gw}Z`);

    // ---- when the pencil writes
    long = wide ? Math.min(330, A.w * 0.37) : 190;
    pencil.style.width = `${long}px`;
    rest = wide ? { ...at(0.65, 0.975), r: -5 } : { ...at(0.56, 1.0), r: -4 };
    strokes = [];
    cards.forEach((el, k) => {
      const q = CARDS[k].pile, ls = linesOn(el, el.querySelector(".says em")), a = markAt(k);
      if (ls.length) strokes.push({ a, b: a + 0.11, at: (p) => onCard(states[3 + q][k], ...along(ls, p)) });
    });
    loops.forEach((l, i) => strokes.push({ a: ringAt(i), b: ringAt(i) + 0.17, at: (p) => l[Math.round(easeInOut(p) * 120)] }));
    strokes.push({ a: 7.14, b: 7.4, at: edge });
    const last = blankAt(1);
    blank.querySelectorAll(".qs li span").forEach((el, k) => {
      const ls = linesOn(blank, el);
      if (ls.length) strokes.push({ a: 8.42 + (0.34 * k) / 3.5, b: 8.42 + (0.34 * (k + 1)) / 3.5, at: (p) => onCard(last, ...along(ls, p, 9 + 5 * Math.sin(p * 95))) });
    });
    strokes.sort((a, b) => a.a - b.a);
  };
  const easeInOut = (t: number) => smooth(clamp01(t));
  /** the hand underlines a line once its card lies still, one card after another */
  const markAt = (k: number) => 2.52 + CARDS[k].pile + piles[CARDS[k].pile].indexOf(k) * 0.13;
  const ringAt = (i: number) => 6.12 + i * 0.2;
  /** the last card comes from the reader's side of the desk */
  const blankAt = (t: number): Place => {
    const s = wide ? Math.min(0.9, (A.w * 0.54) / CW) : (A.w * 0.92) / CW;
    return { x: lerp(C[0] + A.w * 0.1, C[0], t), y: lerp(A.y + A.h + 74 + CH, C[1] - 0.06 * R, t), r: lerp(16, -1.2, t), s: lerp(s * 1.12, s, t), dim: 0, z: 300 };
  };

  const show = (el: Element & ElementCSSInlineStyle, o: number) => {
    el.style.opacity = o.toFixed(3);
    el.style.visibility = o < 0.01 ? "hidden" : "visible";
  };
  /** the pencil: writing, lifted from one stroke to the next, or laid down out of the way */
  const drawPencil = (at: number) => {
    let x = rest.x, y = rest.y, r = rest.r, up = 0, sx = 1;
    const hold = 47;
    const k = strokes.findIndex((s) => at < s.b);
    const next = strokes[k < 0 ? strokes.length : k], prev = strokes[(k < 0 ? strokes.length : k) - 1];
    const go = (from: XY, to: XY, t: number, a0: number, a1: number) => {
      const q = smooth(t);
      up = Math.sin(Math.PI * t);
      x = lerp(from[0], to[0], q);
      y = lerp(from[1], to[1], q) - up * 16;
      r = lerp(a0, a1, q);
      sx = lerp(a0 === hold ? 0.86 : 1, a1 === hold ? 0.86 : 1, q);
    };
    const lie: XY = [rest.x, rest.y], T = 0.12;
    if (next && at >= next.a) {
      [x, y] = next.at((at - next.a) / (next.b - next.a));
      r = hold;
      sx = 0.86;
    } else if (prev && next && next.a - prev.b < 0.2) go(prev.at(1), next.at(0), (at - prev.b) / (next.a - prev.b), hold, hold);
    else if (prev && at < prev.b + T) go(prev.at(1), lie, (at - prev.b) / T, hold, rest.r);
    else if (next && at > next.a - T) go(lie, next.at(0), 1 - (next.a - at) / T, rest.r, hold);
    pencil.style.transform = `translate(${x.toFixed(1)}px, ${(y - (long * 13) / 420).toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${sx.toFixed(3)}, 1)`;
    const c = Math.cos(-r * RAD), s = Math.sin(-r * RAD), h = 5 + 12 * up;
    pencil.style.setProperty("--px", `${(h * (0.45 * c - s)).toFixed(1)}px`);
    pencil.style.setProperty("--py", `${(h * (0.45 * s + c)).toFixed(1)}px`);
    pencil.style.setProperty("--pb", `${(3 + 7 * up).toFixed(1)}px`);
  };

  const draw = (at: number) => {
    const i = Math.min(states.length - 2, Math.floor(at)), f = at - i;
    const now: Place[] = [];
    cards.forEach((el, k) => {
      const a = states[i][k], b = states[i + 1][k];
      const p = clamp01((f - late[i][k]) / 0.36), t = ease(p), far = Math.hypot(a.x - b.x, a.y - b.y);
      const lift = Math.sin(Math.PI * p ** 0.85) * Math.min(1, far / 160);
      // it swings a little out of the straight line, and leans the way it goes
      const side = lift * Math.min(26, far * 0.05) * (k % 2 ? 1 : -1), dx = (b.x - a.x) / (far || 1), dy = (b.y - a.y) / (far || 1);
      const q: Place = {
        x: lerp(a.x, b.x, t) - dy * side,
        y: lerp(a.y, b.y, t) + dx * side - lift * 14,
        r: lerp(a.r, b.r, t) + lift * (dx * 4 + wob(k, 11) * 3),
        s: lerp(a.s, b.s, t) * (1 + lift * 0.06),
        dim: lerp(a.dim, b.dim, t),
        z: Math.round(p > 0.02 && p < 0.98 ? 100 * lift + b.z : p < 0.5 ? a.z : b.z),
      };
      now.push(q);
      el.style.transform = `translate(${(q.x - CW / 2).toFixed(1)}px, ${(q.y - CH / 2).toFixed(1)}px) rotate(${q.r.toFixed(2)}deg) scale(${q.s.toFixed(4)})`;
      el.style.zIndex = String(q.z);
      light(el, q.r);
      el.style.setProperty("--lift", coarse(lift));
      el.style.setProperty("--dim", q.dim.toFixed(3));
      // too small to read, a card shows whose it is instead
      el.style.setProperty("--mini", clamp01(((wide ? 0.33 : 0.37) - q.s) / 0.04).toFixed(3));
      el.style.setProperty("--mark-on", clamp01((at - markAt(k)) / 0.11).toFixed(3));
    });
    // a pile's tab stands behind its first card and goes where that goes
    heads.forEach((el, q) => {
      const p = now[piles[q][0]], own = 2 + q, [x, y] = onCard(p, 16, 9);
      const all = clamp01((at - 1.5) / 0.12) * (1 - clamp01((at - 2) / 0.1)), one = clamp01((at - own - (q ? 0.36 : 0)) / 0.12) * (1 - clamp01((at - own - 1) / 0.08));
      show(el, Math.max(all, one));
      el.style.zIndex = String(p.z);
      el.style.transform = `translate(${x.toFixed(1)}px, ${(y - el.offsetHeight).toFixed(1)}px) rotate(${p.r.toFixed(2)}deg)`;
    });
    // the rod is drawn out as the reading begins
    const out = ease(clamp01(at / 0.7));
    show(rod, 1 - clamp01((at - 0.6) / 0.1));
    rod.style.transform = `translate(${(A.x + A.w * (wide ? 0.09 : -0.08) + out * A.w * 1.1).toFixed(1)}px, ${(A.y + A.h * (wide ? 0.86 : 0.8) - out * A.w * 0.27).toFixed(1)}px) rotate(-13.8deg) scale(${wide ? 1 : 0.62})`;

    const fade = 1 - 0.5 * clamp01((at - 8.1) / 0.3);
    show(venn, clamp01((at - 6.08) / 0.04) * fade);
    washes.forEach((c, k) => (c.style.opacity = easeInOut((at - ringAt(k) - 0.1) / 0.16).toFixed(3)));
    rings.forEach((c, k) => {
      const v = (at - ringAt(k >> 1)) / 0.17;
      c.style.strokeDashoffset = String(1 - easeInOut(k % 2 ? (v - 0.25) / 0.75 : v));
      c.style.visibility = v > 0 ? "visible" : "hidden";
    });
    names.forEach((el, k) => show(el, clamp01((at - ringAt(k) - 0.13) / 0.08) * fade));
    const g = clamp01((at - 7.14) / 0.26), gone = 1 - clamp01((at - 8.42) / 0.1);
    dashes.forEach((el, k) => (el.style.opacity = g * dashes.length > k + 0.3 ? String(gone) : "0"));
    if (gapFill) gapFill.style.opacity = (clamp01((at - 7.36) / 0.1) * gone).toFixed(3);

    const p = clamp01((at - 8.04) / 0.36), b = blankAt(ease(p));
    show(blank, clamp01((at - 8.04) / 0.03));
    blank.style.transform = `translate(${(b.x - CW / 2).toFixed(1)}px, ${(b.y - CH / 2).toFixed(1)}px) rotate(${b.r.toFixed(2)}deg) scale(${b.s.toFixed(4)})`;
    light(blank, b.r);
    blank.style.setProperty("--lift", (1 - ease(p)).toFixed(3));
    blank.style.setProperty("--write", clamp01((at - 8.42) / 0.34).toFixed(3));
    drawPencil(at);
  };
  root.dataset.ready = "";
  runOpening(root, { lens: LINES.map((l) => l.len), size: layout, draw });
}
