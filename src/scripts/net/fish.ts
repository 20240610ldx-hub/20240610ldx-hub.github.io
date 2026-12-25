/**
 * Five fish of the Yangtze, drawn in code after the manner of the old fish albums: a true outline, a
 * line that thickens and thins with the brush, and one or two thin washes over pale paper. They are
 * the five whose weight grew most in the sampling data.
 *
 * Every fish faces left, upstream. Lengths are in thousandths of the whole fish: the snout is at
 * x = 0, the tail's tips near x = 1000, and y runs down from the middle line. What comes out is a list
 * of filled paths, so that the scene (canvas) and the figures (SVG) draw the very same fish.
 */
export type P = [number, number];
export type Tint = "paper" | "wash" | "back" | "blush" | "fin" | "mark" | "ink" | "iris" | "white";
export interface Shape {
  d: string;
  c: Tint;
  a: number;
}
export type Kind = "bian" | "lian" | "fang" | "yong" | "gui";
export interface Fish {
  id: Kind;
  zh: string;
  en: string;
  latin: string;
  tints: Record<Tint, string>;
  shapes: Shape[];
}

// ---------------------------------------------------------------- the hand
export const seeded = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const f = (n: number) => String(Math.round(n * 10) / 10);
const at = (p: P) => `${f(p[0])} ${f(p[1])}`;
/** points along a smooth curve through `p` */
export function through(p: P[], n = 10): P[] {
  const out: P[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], d = p[i + 2] ?? c;
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const wa = 0.5 * (-t + 2 * t2 - t3), wb = 0.5 * (2 - 5 * t2 + 3 * t3), wc = 0.5 * (t + 4 * t2 - 3 * t3), wd = 0.5 * (t3 - t2);
      out.push([a[0] * wa + b[0] * wb + c[0] * wc + d[0] * wd, a[1] * wa + b[1] * wb + c[1] * wc + d[1] * wd]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}
export const area = (p: P[]) => `M${p.map(at).join("L")}Z`;
/** a value along a curve given by points with rising x */
const along = (p: P[]) => {
  const c = through(p, 16);
  return (x: number) => {
    let i = 1;
    while (i < c.length - 1 && c[i][0] < x) i++;
    const [a, b] = [c[i - 1], c[i]];
    const t = b[0] === a[0] ? 0 : Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
    return a[1] + (b[1] - a[1]) * t;
  };
};
export const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** one loaded stroke: it lands, presses and lifts, and is never quite even */
export function brush(p: P[], w: number, r: () => number, { land = 0.12, lift = 0.3, low = 0.12, n = 10 } = {}): string {
  const c = through(p, n), L: P[] = [], R: P[] = [];
  const k1 = r() * 6, k2 = r() * 6;
  for (let i = 0; i < c.length; i++) {
    const t = i / (c.length - 1), a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const press = Math.min(1, low + (1 - low) * (t / land) ** 0.7) * Math.min(1, low + (1 - low) * ((1 - t) / lift) ** 0.8);
    const h = (w / 2) * press * (1 + 0.3 * Math.sin(t * 7 + k1) + 0.16 * Math.sin(t * 19 + k2) + 0.1 * (r() - 0.5));
    const nx = (-(b[1] - a[1]) / len) * h, ny = ((b[0] - a[0]) / len) * h;
    L.push([c[i][0] + nx, c[i][1] + ny]);
    R.push([c[i][0] - nx, c[i][1] - ny]);
  }
  return area([...L, ...R.reverse()]);
}
/** a short mark, thick in the middle: a scale's edge, a fleck */
export const nick = (a: P, m: P, b: P, w: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  const q: P = [m[0] + (dy / l) * w, m[1] - (dx / l) * w];
  return `M${at(a)}Q${at(m)} ${at(b)}Q${at(q)} ${at(a)}Z`;
};
export const blot = (x: number, y: number, rx: number, ry: number, r: () => number, turn = 0, n = 9) => {
  const p: P[] = Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, k = 0.72 + r() * 0.5, c = Math.cos(t) * rx * k, s = Math.sin(t) * ry * k;
    return [x + c * Math.cos(turn) - s * Math.sin(turn), y + c * Math.sin(turn) + s * Math.cos(turn)] as P;
  });
  return area(through([...p, p[0], p[1]], 5).slice(0, n * 5));
};
export const disc = (x: number, y: number, r: number, q = r) => `M${f(x - r)} ${f(y)}A${f(r)} ${f(q)} 0 1 0 ${f(x + r)} ${f(y)}A${f(r)} ${f(q)} 0 1 0 ${f(x - r)} ${f(y)}Z`;

// ---------------------------------------------------------------- a fin: a web and its rays
interface Fin {
  base: P[];
  edge: P[];
  rays: number;
  /** how far a ray bows backwards */
  bow?: number;
  /** hard rays at the front: their number and width */
  spines?: number;
  hard?: number;
  ink?: number;
  /** how deep the web is cut between two rays */
  nick?: number;
  a?: number;
  w?: number;
  /** a tail: its rays curve outwards, up above the middle line and down below it */
  sweep?: number;
}
export function fin(o: Fin, r: () => number, out: Shape[]) {
  const B = through(o.base, 14), E = through(o.edge, 14);
  const on = (c: P[], t: number) => {
    const i = Math.min(c.length - 2, Math.floor(t * (c.length - 1)));
    return mix(c[i], c[i + 1], t * (c.length - 1) - i);
  };
  const n = o.rays, tips: P[] = [], feet: P[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    feet.push(on(B, t));
    tips.push(on(E, Math.min(1, Math.max(0, t + (i && i < n ? (r() - 0.5) * 0.25 / n : 0)))));
  }
  const bend = (i: number) => (o.bow ?? 0) + (o.sweep ?? 0) * (1 - (2 * i) / n);
  const mid = (i: number): P => {
    const a = feet[i], b = tips[i], k = bend(i);
    return [a[0] + (b[0] - a[0]) * 0.5 - (b[1] - a[1]) * k, a[1] + (b[1] - a[1]) * 0.5 + (b[0] - a[0]) * k];
  };
  const side = (i: number) => through([feet[i], mid(i), tips[i]], 6).slice(1, -1);
  const web: P[] = [];
  tips.forEach((t, i) => {
    web.push(t);
    if (i < n) web.push(mix(mix(t, tips[i + 1], 0.5), mix(feet[i], feet[i + 1], 0.5), o.nick ?? 0.045));
  });
  const shape = area([...B, ...side(n), ...web.reverse(), ...side(0).reverse()]);
  out.push({ d: shape, c: "paper", a: 0.78 }, { d: shape, c: "fin", a: o.a ?? 0.5 });
  let soft = "", hard = "";
  for (let i = 0; i <= n; i++) {
    const a = feet[i], b = tips[i], dx = b[0] - a[0], dy = b[1] - a[1];
    const m = mid(i);
    if (i < (o.spines ?? 0)) {
      hard += brush([a, m, b], o.hard ?? 9, r, { land: 0.02, lift: 0.9, n: 6 });
      continue;
    }
    const w = (o.w ?? 3.6) * (i === 0 ? 1.7 : 1);
    if (Math.hypot(dx, dy) > 70 && i % 2 && i < n) {
      // a soft ray parts in two near its end
      const k = mix(m, b, 0.35), g = mix(b, tips[i + 1], 0.42);
      soft += brush([a, m, b], w, r, { land: 0.05, lift: 0.5, n: 6 }) + brush([k, mix(k, g, 0.55), g], w * 0.62, r, { land: 0.1, lift: 0.5, n: 4 });
    } else soft += brush([a, m, b], w, r, { land: 0.05, lift: 0.5, n: 6 });
  }
  out.push({ d: soft, c: "ink", a: o.ink ?? 0.62 });
  if (hard) out.push({ d: hard, c: "ink", a: 0.92 });
}

// ---------------------------------------------------------------- a body
export interface Body {
  top: P[];
  bot: P[];
  /** where the head ends and where the tail begins */
  gill: number;
  sl: number;
}
/** how far the flank runs on into the tail */
const ROOT = 21;
export const frame = (b: Body) => {
  const T = along(b.top), B = along(b.bot);
  /** a place on the flank: x, and across from the back (-1) to the belly (1) */
  const on = (x: number, v: number): P => {
    const over = Math.max(0, x - b.sl) / ROOT, half = ((B(x) - T(x)) / 2) * Math.sqrt(Math.max(0, 1 - over * over));
    return [x, (T(x) + B(x)) / 2 + half * v];
  };
  /** a strip of the flank between two lines across */
  const strip = (x0: number, x1: number, v0: (x: number) => number, v1: (x: number) => number, n = 40): P[] => {
    const a: P[] = [], c: P[] = [];
    const xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((Math.min(x1, b.sl) - x0) * i) / n);
    if (x1 > b.sl) for (let i = 1; i <= 8; i++) xs.push(b.sl + (x1 - b.sl) * Math.sin((i / 8) * Math.PI * 0.5));
    for (const x of xs) {
      a.push(on(x, v0(x)));
      c.push(on(x, v1(x)));
    }
    return [...a, ...c.reverse()];
  };
  return { T, B, on, strip };
};
/** the whole flank, rounded off where the tail grows out of it */
export const hull = (fr: ReturnType<typeof frame>, b: Body) => {
  const end: P[] = [];
  for (let i = 0; i <= 8; i++) end.push(fr.on(b.sl + ROOT * Math.sin((i / 8) * Math.PI * 0.5), -1));
  for (let i = 8; i >= 0; i--) end.push(fr.on(b.sl + ROOT * Math.sin((i / 8) * Math.PI * 0.5), 1));
  return area([...through(b.top, 12), ...end, ...through(b.bot, 12).reverse()]);
};
/** the uneven lower edge of a wash */
const shore = (base: number, r: () => number, k = 0.07) => {
  const a = r() * 6, b = r() * 6;
  return (x: number) => base + k * Math.sin(x / 61 + a) + k * 0.6 * Math.sin(x / 23 + b);
};
/** a wash laid from the back down with a dryish brush: its edge breaks into streaks along the body */
export function wash(fr: ReturnType<typeof frame>, x0: number, x1: number, v: number, r: () => number, k = 0.045, n = 90) {
  const edge = shore(v, r, k);
  let d = area(fr.strip(x0, x1, () => -1, edge));
  for (let i = 0; i < n; i++) {
    const x = x0 + 10 + r() * (x1 - x0 - 60), l = 26 + r() * 90, u = edge(x) + (r() - 0.32) * 0.2;
    if (x + l > x1) continue;
    const a = fr.on(x, u), b = fr.on(x + l, u + (r() - 0.5) * 0.03);
    d += nick(b, mix(a, b, 0.5), a, 3 + r() * 6);
  }
  return d;
}
/** rows of scales from the gill to the tail, each a crescent open towards the head */
function scales(b: Body, fr: ReturnType<typeof frame>, r: () => number, o: { step: number; rows: number; w: number; from?: number; to?: number; skip?: number }) {
  let d = "";
  for (let j = 0; j <= o.rows; j++) {
    const v = (o.from ?? -0.9) + (((o.to ?? 0.84) - (o.from ?? -0.9)) * j) / o.rows;
    const dv = ((o.to ?? 0.84) - (o.from ?? -0.9)) / o.rows;
    for (let x = b.gill + 16 + (j % 2 ? o.step / 2 : 0); x < b.sl - 14; x += o.step) {
      if (r() < (o.skip ?? 0.05)) continue;
      const half = (fr.B(x) - fr.T(x)) / 2, tall = dv * half * 1.06;
      if (tall < 4) continue;
      const [cx, cy] = fr.on(x, v), j1 = (r() - 0.5) * 2.4;
      if (cy - tall * 0.55 < fr.T(cx) + 4 || cy + tall * 0.55 > fr.B(cx) - 4) continue;
      d += nick([cx, cy - tall * 0.52 + j1], [cx + o.step * 0.78, cy + j1], [cx, cy + tall * 0.52 + j1], o.w * (0.7 + r() * 0.7));
    }
  }
  return d;
}
/** very small scales: rows of flecks */
function flecks(b: Body, fr: ReturnType<typeof frame>, r: () => number, o: { step: number; rows: number; w: number; from?: number; to?: number; skip?: number }) {
  let d = "";
  for (let j = 0; j <= o.rows; j++) {
    const v = (o.from ?? -0.86) + (((o.to ?? 0.7) - (o.from ?? -0.86)) * j) / o.rows;
    for (let x = b.gill + 12 + (j % 2 ? o.step / 2 : 0); x < b.sl - 8; x += o.step) {
      if (r() < (o.skip ?? 0.25)) continue;
      const [cx, cy] = fr.on(x + (r() - 0.5) * 4, v);
      d += nick([cx, cy - 4.6], [cx + 4.6, cy], [cx, cy + 4.6], o.w);
    }
  }
  return d;
}
export const lateral = (b: Body, fr: ReturnType<typeof frame>, v: (t: number) => number, r: () => number, step = 15, w = 3.2) => {
  let d = "";
  for (let x = b.gill + 6; x < b.sl + 4; x += step) {
    const t = (x - b.gill) / (b.sl - b.gill), p = fr.on(x, v(t)), q = fr.on(x + step * 0.62, v(t + (step * 0.62) / (b.sl - b.gill)));
    d += nick(p, mix(p, q, 0.5), q, w * (0.8 + r() * 0.5));
  }
  return d;
};
export function eye(x: number, y: number, r: number, out: Shape[], g: () => number) {
  out.push(
    { d: disc(x, y, r * 1.13, r * 1.08), c: "ink", a: 0.86 },
    { d: disc(x, y, r), c: "iris", a: 1 },
    { d: disc(x + r * 0.05, y, r * 0.62, r * 0.6), c: "ink", a: 1 },
    { d: brush([[x - r * 1.45, y + r * 0.7], [x - r * 0.2, y + r * 1.5], [x + r * 1.3, y + r * 0.8]], r * 0.2, g, { n: 6 }), c: "ink", a: 0.4 },
  );
}

type Draw = (r: () => number) => { tints: Fish["tints"]; shapes: Shape[] };
const INK = "#23231c";

/** 鳊: a long lozenge, small head, a blade of an anal fin nearly to the tail */
const bian: Draw = (r) => {
  const b: Body = { gill: 168, sl: 818, top: [[0, 2], [11, -15], [42, -32], [94, -60], [170, -106], [270, -150], [370, -174], [425, -178], [500, -166], [600, -126], [700, -78], [770, -50], [818, -46]], bot: [[2, 14], [42, 40], [100, 74], [180, 114], [280, 148], [380, 164], [470, 160], [520, 148], [600, 116], [700, 72], [770, 50], [818, 46]] };
  const fr = frame(b), out: Shape[] = [];
  fin({ base: [[812, -44], [820, 0], [812, 44]], edge: [[985, -172], [916, -62], [882, 4], [922, 76], [1000, 190]], rays: 19, sweep: -0.045, a: 0.42, nick: 0.02, w: 3.4 }, r, out);
  fin({ base: [[424, -174], [466, -170], [506, -160]], edge: [[452, -316], [492, -252], [536, -196]], rays: 8, bow: -0.05, spines: 1, hard: 11, a: 0.42 }, r, out);
  fin({ base: [[505, 150], [620, 106], [752, 54]], edge: [[528, 226], [640, 150], [766, 84]], rays: 27, bow: 0.08, a: 0.42, w: 3 }, r, out);
  fin({ base: [[344, 158], [388, 163]], edge: [[438, 232], [418, 182]], rays: 5, bow: 0.05, a: 0.4, w: 3 }, r, out);
  const body = hull(fr, b);
  out.push({ d: body, c: "paper", a: 1 });
  out.push({ d: wash(fr, 3, 839, -0.16, r), c: "wash", a: 0.5 }, { d: wash(fr, 3, 839, -0.55, r), c: "back", a: 0.42 }, { d: area(fr.strip(150, 800, shore(0.7, r, 0.04), () => 1)), c: "white", a: 0.6 });
  out.push({ d: scales(b, fr, r, { step: 17.5, rows: 9, w: 3.6, to: -0.08 }), c: "ink", a: 0.44 }, { d: scales(b, fr, r, { step: 17.5, rows: 9, w: 2.6, from: 0.02, skip: 0.16 }), c: "ink", a: 0.26 });
  out.push({ d: lateral(b, fr, (t) => 0.1 + 0.16 * Math.sin(Math.PI * Math.min(1, t * 1.05)), r), c: "ink", a: 0.66 });
  // the sharp keel, from the breast to the vent
  out.push({ d: brush([[196, 116], [290, 146], [390, 160], [500, 150]], 5, r, { lift: 0.2 }), c: "ink", a: 0.35 });
  out.push({ d: area(through([[120, -62], [168, -58], [186, 6], [168, 74], [130, 82], [104, 40], [112, -10]], 6)), c: "blush", a: 0.34 });
  out.push({ d: brush([[126, -76], [168, -52], [186, 4], [174, 62], [140, 92]], 6, r) + brush([[112, -44], [134, -8], [126, 34], [96, 58]], 4, r), c: "ink", a: 0.84 });
  out.push({ d: brush([[0, 12], [18, 17], [36, 27]], 6, r, { land: 0.05 }) + brush([[24, -8], [30, -4]], 5, r), c: "ink", a: 0.9 });
  eye(74, -10, 17, out, r);
  fin({ base: [[186, 62], [196, 92]], edge: [[322, 92], [312, 124], [236, 138]], rays: 8, bow: -0.06, a: 0.3, w: 2.8, ink: 0.55 }, r, out);
  contour(b, r, out, 7.4);
  return { tints: { paper: "#f1ecda", wash: "#a9b3a0", back: "#5f6f66", blush: "#d9b98a", fin: "#b9bba6", mark: "#5f6f66", ink: INK, iris: "#e9d79a", white: "#fffdf2" }, shapes: out };
};

/** 鲢: silver, blunt, the mouth turned up and the eye set low */
const lian: Draw = (r) => {
  const b: Body = { gill: 214, sl: 828, top: [[0, 0], [16, -22], [54, -46], [120, -78], [200, -102], [300, -121], [400, -128], [500, -118], [620, -88], [740, -54], [796, -43], [828, -44]], bot: [[2, 16], [24, 46], [84, 82], [180, 110], [290, 127], [400, 128], [500, 114], [600, 86], [700, 58], [780, 43], [828, 44]] };
  const fr = frame(b), out: Shape[] = [];
  fin({ base: [[822, -42], [830, 0], [822, 42]], edge: [[992, -164], [922, -56], [890, 2], [924, 60], [996, 172]], rays: 19, sweep: -0.045, a: 0.36, nick: 0.02, w: 3.2 }, r, out);
  fin({ base: [[432, -124], [470, -120], [508, -114]], edge: [[466, -232], [502, -180], [546, -146]], rays: 9, bow: -0.06, a: 0.36 }, r, out);
  fin({ base: [[574, 94], [636, 74], [700, 56]], edge: [[606, 172], [650, 116], [722, 84]], rays: 14, bow: 0.07, a: 0.36, w: 3 }, r, out);
  fin({ base: [[380, 126], [420, 125]], edge: [[476, 192], [456, 142]], rays: 5, bow: 0.05, a: 0.34, w: 3 }, r, out);
  out.push({ d: hull(fr, b), c: "paper", a: 1 });
  out.push({ d: wash(fr, 3, 849, -0.5, r), c: "wash", a: 0.52 }, { d: wash(fr, 3, 849, -0.78, r, 0.035), c: "back", a: 0.46 }, { d: area(fr.strip(220, 810, shore(0.1, r), shore(0.8, r))), c: "white", a: 0.7 });
  out.push({ d: flecks(b, fr, r, { step: 13, rows: 22, w: 2.1 }), c: "ink", a: 0.34 });
  out.push({ d: lateral(b, fr, (t) => 0.02 + 0.36 * Math.sin(Math.PI * Math.min(1, t * 1.08) ** 0.8), r, 13, 3), c: "ink", a: 0.6 });
  // the keel runs the whole belly, from the throat to the vent
  out.push({ d: brush([[132, 92], [260, 118], [400, 122], [560, 96]], 7, r, { lift: 0.1 }), c: "ink", a: 0.42 });
  out.push({ d: area(through([[150, -84], [206, -60], [228, 14], [204, 84], [146, 88], [118, 36], [124, -30]], 6)), c: "wash", a: 0.3 });
  out.push({ d: brush([[166, -88], [214, -52], [232, 18], [206, 82], [150, 98]], 6.4, r) + brush([[128, -62], [158, -20], [152, 40], [112, 74]], 4.2, r) + brush([[60, 46], [92, 58], [126, 48]], 3, r) + brush([[172, -30], [190, 14], [184, 48]], 2.6, r), c: "ink", a: 0.82 });
  // the mouth climbs steeply: the lower jaw closes it from below
  out.push({ d: brush([[-2, 0], [18, 14], [38, 34]], 7.5, r, { land: 0.05 }) + brush([[30, -20], [38, -14]], 5, r), c: "ink", a: 0.92 });
  eye(80, 24, 12.5, out, r);
  fin({ base: [[222, 66], [234, 98]], edge: [[388, 112], [368, 142], [276, 148]], rays: 9, bow: -0.05, a: 0.28, w: 2.8, ink: 0.52 }, r, out);
  contour(b, r, out, 7.2);
  return { tints: { paper: "#f4f1e3", wash: "#b4bdb4", back: "#697872", blush: "#d6c39c", fin: "#c3c7b9", mark: "#697872", ink: INK, iris: "#eee3b6", white: "#fffef7" }, shapes: out };
};

/** 三角鲂: a dark lozenge with a hump, and one tall stiff spine at its highest point */
const fang: Draw = (r) => {
  const b: Body = { gill: 176, sl: 812, top: [[0, 5], [12, -11], [44, -27], [94, -52], [150, -100], [232, -164], [330, -206], [392, -216], [470, -200], [580, -146], [690, -90], [764, -62], [812, -60]], bot: [[2, 18], [46, 48], [116, 86], [210, 130], [320, 164], [420, 174], [500, 162], [600, 124], [700, 84], [764, 62], [812, 60]] };
  const fr = frame(b), out: Shape[] = [];
  fin({ base: [[804, -58], [814, 0], [804, 58]], edge: [[972, -184], [900, -62], [866, 4], [906, 76], [984, 198]], rays: 19, sweep: -0.045, a: 0.7, nick: 0.02, w: 3.8 }, r, out);
  fin({ base: [[392, -212], [440, -206], [486, -194]], edge: [[446, -404], [494, -304], [544, -222]], rays: 8, bow: -0.06, spines: 1, hard: 15, a: 0.7 }, r, out);
  fin({ base: [[512, 158], [626, 112], [742, 68]], edge: [[538, 246], [648, 164], [758, 100]], rays: 26, bow: 0.08, a: 0.7, w: 3.2 }, r, out);
  fin({ base: [[356, 168], [402, 173]], edge: [[456, 246], [434, 192]], rays: 5, bow: 0.05, a: 0.66, w: 3 }, r, out);
  out.push({ d: hull(fr, b), c: "paper", a: 1 });
  out.push({ d: wash(fr, 3, 833, 0.42, r), c: "wash", a: 0.62 }, { d: wash(fr, 3, 833, -0.2, r), c: "back", a: 0.48 }, { d: wash(fr, 3, 833, -0.66, r), c: "mark", a: 0.42 });
  // dark at the middle of each scale: the flank reads as long stripes
  let bars = "";
  for (let j = 0; j < 13; j++) {
    const v = -0.82 + j * 0.115;
    for (let x = 206 + (j % 2) * 9; x < 792; x += 18.5) {
      const p = fr.on(x, v), q = fr.on(x + 10, v);
      if (p[1] < fr.T(x) + 10 || p[1] > fr.B(x) - 10) continue;
      bars += nick(p, mix(p, q, 0.5), q, 5.4 * (0.6 + r() * 0.7));
    }
  }
  out.push({ d: bars, c: "ink", a: 0.4 });
  out.push({ d: scales(b, fr, r, { step: 18.5, rows: 11, w: 4, to: 0.12 }), c: "ink", a: 0.5 }, { d: scales(b, fr, r, { step: 18.5, rows: 7, w: 3, from: 0.22, skip: 0.12 }), c: "ink", a: 0.34 });
  out.push({ d: lateral(b, fr, (t) => 0.1 + 0.12 * Math.sin(Math.PI * Math.min(1, t)), r, 15, 3.6), c: "white", a: 0.8 });
  out.push({ d: area(through([[120, -58], [170, -58], [194, 10], [176, 84], [132, 92], [108, 44], [112, -8]], 6)), c: "back", a: 0.4 });
  out.push({ d: brush([[128, -80], [174, -54], [196, 8], [182, 72], [146, 106]], 6.8, r) + brush([[112, -42], [138, -4], [130, 42], [98, 68]], 4.6, r), c: "ink", a: 0.88 });
  out.push({ d: brush([[0, 14], [18, 18], [38, 30]], 7, r, { land: 0.05 }) + brush([[24, -4], [31, 0]], 5, r), c: "ink", a: 0.92 });
  eye(76, -4, 17.5, out, r);
  fin({ base: [[190, 68], [202, 102]], edge: [[330, 104], [320, 138], [244, 154]], rays: 8, bow: -0.06, a: 0.6, w: 3, ink: 0.62 }, r, out);
  contour(b, r, out, 8.6);
  return { tints: { paper: "#dfdac5", wash: "#8c958c", back: "#4c5a59", blush: "#b79a72", fin: "#5e6a66", mark: "#2f3b3e", ink: "#191b18", iris: "#d9c486", white: "#ece6cf" }, shapes: out };
};

/** 鳙: a third of it is head; dusky, clouded with black, the pectoral fin very long */
const yong: Draw = (r) => {
  const b: Body = { gill: 292, sl: 830, top: [[0, -14], [17, -38], [52, -64], [110, -94], [200, -116], [300, -129], [400, -131], [500, -118], [620, -88], [740, -55], [798, -44], [830, -45]], bot: [[-6, 8], [22, 54], [88, 98], [180, 124], [290, 134], [400, 128], [500, 110], [600, 84], [700, 58], [780, 44], [830, 45]] };
  const fr = frame(b), out: Shape[] = [];
  fin({ base: [[824, -43], [832, 0], [824, 43]], edge: [[986, -150], [922, -54], [892, 2], [926, 58], [992, 160]], rays: 19, sweep: -0.045, a: 0.62, nick: 0.02, w: 3.6 }, r, out);
  fin({ base: [[458, -124], [494, -119], [530, -111]], edge: [[492, -226], [526, -178], [568, -142]], rays: 9, bow: -0.06, a: 0.62 }, r, out);
  fin({ base: [[580, 90], [636, 72], [694, 58]], edge: [[612, 166], [652, 114], [716, 86]], rays: 13, bow: 0.07, a: 0.5, w: 3 }, r, out);
  fin({ base: [[398, 126], [440, 122]], edge: [[498, 194], [478, 140]], rays: 5, bow: 0.05, a: 0.5, w: 3 }, r, out);
  out.push({ d: hull(fr, b), c: "paper", a: 1 });
  out.push({ d: wash(fr, 3, 851, 0.2, r, 0.084), c: "wash", a: 0.6 }, { d: wash(fr, 3, 851, -0.36, r, 0.07), c: "back", a: 0.46 });
  let clouds = "";
  for (let i = 0; i < 46; i++) {
    const x = 300 + r() * 500, v = -0.92 + r() * r() * 1.55, p = fr.on(x, v), k = (fr.B(x) - fr.T(x)) / 260;
    if (p[1] < fr.T(x) + 10) p[1] = fr.T(x) + 12;
    clouds += blot(p[0], p[1], 7 + r() * 18, (6 + r() * 13) * k, r, -0.5 + r());
  }
  for (let i = 0; i < 9; i++) clouds += blot(110 + r() * 160, -86 + r() * 62, 7 + r() * 13, 4 + r() * 7, r);
  for (let i = 0; i < 60; i++) {
    const p = fr.on(300 + r() * 500, -0.8 + r() * 1.3);
    clouds += blot(p[0], p[1], 2 + r() * 5, 2 + r() * 4, r);
  }
  out.push({ d: clouds, c: "mark", a: 0.46 });
  out.push({ d: flecks(b, fr, r, { step: 13, rows: 22, w: 2.2 }), c: "ink", a: 0.36 });
  out.push({ d: lateral(b, fr, (t) => -0.02 + 0.32 * Math.sin(Math.PI * Math.min(1, t * 1.05) ** 0.85), r, 13, 3), c: "ink", a: 0.6 });
  out.push({ d: brush([[420, 122], [500, 106], [578, 88]], 6, r, { lift: 0.1 }), c: "ink", a: 0.42 });
  // the great gill cover, in plates
  out.push({ d: area(through([[196, -92], [270, -70], [304, 10], [282, 92], [206, 112], [162, 60], [170, -20]], 6)), c: "blush", a: 0.3 });
  out.push({
    d: brush([[210, -104], [282, -70], [312, 10], [288, 92], [214, 122]], 7.4, r) + brush([[168, -78], [206, -20], [200, 54], [150, 96]], 5, r) + brush([[208, -14], [254, -26], [296, -16]], 3.4, r) + brush([[204, 40], [250, 50], [292, 44]], 3.4, r) + brush([[70, 56], [112, 72], [158, 58]], 3.4, r) + brush([[218, -70], [246, -44], [262, -30]], 2.6, r),
    c: "ink",
    a: 0.84,
  });
  out.push({ d: brush([[-8, -2], [22, 14], [58, 40]], 9.5, r, { land: 0.05 }) + brush([[36, -28], [45, -21]], 5.5, r), c: "ink", a: 0.94 });
  eye(112, 34, 12.5, out, r);
  fin({ base: [[296, 66], [310, 104]], edge: [[530, 122], [508, 156], [372, 172]], rays: 11, bow: -0.05, a: 0.56, w: 3, ink: 0.6 }, r, out);
  contour(b, r, out, 8.2);
  return { tints: { paper: "#ece1c2", wash: "#a39a76", back: "#5d5a43", blush: "#c9a86f", fin: "#7a7458", mark: "#2e2d22", ink: "#1d1c16", iris: "#e3c878", white: "#fbf4dc" }, shapes: out };
};

/** 鳜: a hunter: big slanting mouth, a saw of spines, brown clouds on ochre, a round tail */
const gui: Draw = (r) => {
  const b: Body = { gill: 276, sl: 836, top: [[6, 4], [46, -30], [104, -64], [176, -112], [262, -152], [350, -168], [470, -160], [600, -124], [700, -80], [776, -56], [836, -54]], bot: [[-10, 20], [24, 54], [90, 88], [180, 116], [300, 138], [420, 142], [540, 130], [640, 100], [720, 66], [780, 54], [836, 54]] };
  const fr = frame(b), out: Shape[] = [];
  fin({ base: [[828, -52], [840, 0], [828, 52]], edge: [[944, -92], [990, -48], [1000, 2], [990, 52], [944, 98]], rays: 15, sweep: -0.03, a: 0.62, nick: 0.03, w: 3.6 }, r, out);
  fin({ base: [[590, -124], [656, -98], [722, -70]], edge: [[640, -232], [716, -226], [768, -166], [764, -112]], rays: 13, bow: -0.04, a: 0.62, nick: 0.03, w: 3.4 }, r, out);
  fin({ base: [[266, -148], [350, -163], [470, -156], [592, -122]], edge: [[284, -196], [330, -246], [392, -262], [470, -246], [548, -206], [610, -164]], rays: 11, bow: -0.02, spines: 12, hard: 9, a: 0.55, nick: 0.32 }, r, out);
  fin({ base: [[606, 108], [660, 92], [708, 68]], edge: [[640, 176], [704, 212], [756, 172], [748, 104]], rays: 11, bow: 0.05, spines: 3, hard: 9, a: 0.6, nick: 0.05 }, r, out);
  fin({ base: [[290, 132], [322, 138]], edge: [[388, 222], [368, 160]], rays: 6, bow: 0.05, spines: 1, hard: 9, a: 0.55 }, r, out);
  out.push({ d: hull(fr, b), c: "paper", a: 1 });
  out.push({ d: wash(fr, 3, 857, 0.46, r, 0.063), c: "wash", a: 0.62 }, { d: wash(fr, 3, 857, -0.42, r, 0.07), c: "back", a: 0.4 });
  // one broad band under the spines, then clouds, each with a paler rim
  const L: P[] = [], R: P[] = [];
  for (let k = 0; k <= 11; k++) {
    const v = -0.99 + k * 0.118, w = 30 - k * 0.8 + 3 * Math.sin(k * 1.7) - (k > 7 ? (k - 7) ** 2 * 1.5 : 0);
    L.push(fr.on(424 - w - r() * 5 + k * 1.6, v));
    R.push(fr.on(424 + w + r() * 5 + k * 1.6, v));
  }
  let rim = "", clouds = area([...through(L, 4), ...through(R, 4).reverse()].reverse());
  for (const [x, v, a, c] of [[330, -0.55, 30, 24], [350, 0.1, 26, 20], [520, -0.62, 34, 20], [548, 0.02, 30, 24], [610, -0.5, 30, 18], [642, 0.16, 24, 17], [702, -0.42, 26, 17], [742, 0.3, 20, 13], [792, -0.1, 22, 18], [486, 0.38, 24, 15], [306, 0.44, 20, 14], [576, 0.5, 17, 10]] as const) {
    const p = fr.on(x, v), t = r() * 0.6 - 0.3;
    rim += blot(p[0], p[1], a * 1.42, c * 1.4, r, t, 12);
    clouds += blot(p[0], p[1], a * 0.92, c * 0.92, r, t, 12) + blot(p[0] + a * (r() - 0.5) * 2.4, p[1] + c * (r() - 0.5) * 2.4, a * 0.3, c * 0.3, r);
  }
  for (let i = 0; i < 40; i++) {
    const p = fr.on(300 + r() * 520, -0.8 + r() * 1.4);
    clouds += blot(p[0], p[1], 2 + r() * 6, 2 + r() * 5, r);
  }
  out.push({ d: rim, c: "mark", a: 0.24 }, { d: clouds, c: "mark", a: 0.66 });
  out.push({ d: flecks(b, fr, r, { step: 12, rows: 24, w: 2, to: 0.8 }), c: "ink", a: 0.32 });
  out.push({ d: lateral(b, fr, (t) => -0.42 + 0.44 * t ** 0.8 + 0.06 * Math.sin(t * 6), r, 13, 3), c: "ink", a: 0.55 });
  out.push({ d: area(through([[180, -84], [250, -62], [292, 0], [262, 66], [190, 78], [158, 30], [164, -36]], 6)), c: "blush", a: 0.3 });
  // the dark stripe from the snout through the eye to the back
  out.push({ d: area(through([[8, 0], [60, -34], [120, -56], [190, -98], [252, -142], [286, -148], [230, -98], [168, -50], [96, -14], [40, 6]], 6)), c: "mark", a: 0.74 });
  out.push({
    d: brush([[196, -104], [262, -62], [300, -4], [262, 68], [196, 104]], 7, r) + brush([[168, -56], [190, 0], [176, 58], [128, 84]], 5, r) + brush([[268, -26], [306, -18]], 6, r, { lift: 0.6 }) + brush([[262, 16], [298, 18]], 5, r, { lift: 0.6 }),
    c: "ink",
    a: 0.86,
  });
  // teeth of the cheek, and the long jaw
  let teeth = "";
  for (let i = 0; i < 7; i++) teeth += nick([184 - i * 3.6, 12 + i * 9.6], [191 - i * 3.6, 15 + i * 9.6], [186 - i * 3.6, 20 + i * 9.6], 4);
  out.push({ d: teeth, c: "ink", a: 0.7 });
  out.push({ d: brush([[-6, 14], [36, 18], [86, 34], [128, 58]], 10, r, { land: 0.04, lift: 0.14 }) + brush([[82, 22], [120, 34], [136, 58]], 5, r) + brush([[44, -16], [54, -10]], 5.5, r), c: "ink", a: 0.94 });
  eye(118, -30, 19, out, r);
  fin({ base: [[292, 46], [300, 92]], edge: [[392, 30], [424, 78], [400, 128], [330, 134]], rays: 12, bow: 0, a: 0.42, w: 3.2 }, r, out);
  contour(b, r, out, 8.4);
  return { tints: { paper: "#eedfae", wash: "#c0a355", back: "#7d6a34", blush: "#c98f4c", fin: "#b0924c", mark: "#3b2c18", ink: "#1f1810", iris: "#d9a441", white: "#fff6da" }, shapes: out };
};

/** the outline goes on last, in a few strokes that do not quite meet; the back is pressed harder */
export function contour(b: Body, r: () => number, out: Shape[], w: number) {
  const T = b.top, B = b.bot, m = Math.floor(T.length / 2);
  out.push({
    d:
      brush([B[0], T[0], ...T.slice(1, 5)], w * 0.74, r, { land: 0.1, lift: 0.2 }) +
      brush(T.slice(3, m + 3), w * 0.98, r, { land: 0.22, lift: 0.24 }) +
      brush(T.slice(m + 1), w * 0.7, r, { land: 0.2, lift: 0.18 }) +
      brush(B.slice(0, m + 1), w * 0.58, r, { land: 0.08, lift: 0.3 }) +
      brush(B.slice(m - 1), w * 0.5, r, { land: 0.24, lift: 0.18 }),
    c: "ink",
    a: 0.94,
  });
}

const SET: [Kind, string, string, string, Draw][] = [
  ["bian", "鳊", "White Amur bream", "Parabramis pekinensis", bian],
  ["lian", "鲢", "Silver carp", "Hypophthalmichthys molitrix", lian],
  ["fang", "三角鲂", "Black Amur bream", "Megalobrama terminalis", fang],
  ["yong", "鳙", "Bighead carp", "Hypophthalmichthys nobilis", yong],
  ["gui", "鳜", "Mandarin fish", "Siniperca chuatsi", gui],
];
export const KINDS = SET.map(([id, zh, en, latin]) => ({ id, zh, en, latin }));
export const draw = (id: Kind, seed = 7): Fish => {
  const [, zh, en, latin, d] = SET.find((s) => s[0] === id)!;
  return { id, zh, en, latin, ...d(seeded(seed + id.charCodeAt(0) * 31)) };
};
/** the drawing as SVG paths, for a figure */
export const paths = (x: Fish) => x.shapes.map((s) => `<path d="${s.d}" fill="${x.tints[s.c]}" fill-opacity="${s.a}"/>`).join("");
/** the room a fish takes in its own thousandths: left, top, width, height */
export const BOX = [-30, -420, 1050, 690] as const;
