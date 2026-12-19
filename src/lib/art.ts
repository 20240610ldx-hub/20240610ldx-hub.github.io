/**
 * Seeded covers for the gridded-geometry family.
 * One motif per stage of the intelligence cycle; the slug seeds the variation,
 * so a work always gets the same picture and no two works get quite the same one.
 *
 *   collect  small signals converging on a store        sage field   (side / top / ring)
 *   verify   a claim misregistered against its source   oat field    (squares / circle on square / circles)
 *   judge    two halves weighed across a gap            fig field    (balanced / one outweighs)
 *   present  a lens, a second lens, a few stars         slate field
 */
import type { L, Stage } from "../data/works";

export type Shape =
  | { kind: "circle"; cx: number; cy: number; r: number; fill: string }
  | { kind: "rect"; x: number; y: number; w: number; h: number; fill: string; rotate?: number }
  | { kind: "half"; cx: number; cy: number; r: number; fill: string; side: "left" | "right" };

export type Ratio = "1/1" | "4/3" | "3/2" | "16/9" | "2/1";

export const ART = {
  red: "#e8604c",
  yellow: "#f2c14e",
  blue: "#2f6fd1",
  green: "#3f9e5a",
  clay: "#d97757",
  sky: "#6a9bcc",
  cactus: "#bcd1ca",
  oat: "#e3dacc",
  ivory: "#faf9f5",
  sage: "#7f9a6e",
  fig: "#c46686",
  slate: "#30302e",
} as const;

export const W = 1000;
export const heightFor = (ratio: Ratio) => {
  const [rw, rh] = ratio.split("/").map(Number);
  return Math.round((W * rh) / rw);
};

/** Small, fast, well-distributed PRNG (mulberry32) seeded from a string hash. */
export function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Frame = { W: number; H: number; S: number; cx: number; cy: number; variant?: number };
type Rand = { n: (a: number, b: number) => number; pick: <T>(xs: readonly T[]) => T; sign: () => 1 | -1 };

const round = (s: Shape): Shape => {
  const o: Record<string, unknown> = { ...s };
  for (const k of Object.keys(o)) if (typeof o[k] === "number") o[k] = Math.round((o[k] as number) * 10) / 10;
  return o as Shape;
};
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Each motif has a few structural variants; the seed picks one, then jitters it. */
const motifs: Record<Stage, { field: string; label: L; draw: (f: Frame, r: Rand) => Shape[] }> = {
  collect: {
    field: ART.sage,
    label: { zh: "几个网格小圆汇向一个网格块", en: "Small gridded circles converging on a gridded block" },
    draw: ({ W, H, S, cx, cy, variant: v }, r) => {
      const variant = v ?? Math.floor(r.n(0, 3));
      const s = S * r.n(0.36, 0.44);
      const signal = () => r.pick([ART.red, ART.yellow, ART.yellow, ART.oat]);
      const n = 5 + Math.floor(r.n(0, 4));
      if (variant === 2) {
        // A ring of signals closing in on a round store
        const R = s * 0.55;
        const shapes: Shape[] = [{ kind: "circle", cx, cy, r: R, fill: r.pick([ART.blue, ART.clay]) }];
        const turn = r.n(0, Math.PI * 2);
        for (let i = 0; i < n; i++) {
          const a = turn + (i / n) * Math.PI * 2;
          const rad = S * r.n(0.035, 0.065);
          const d = R + S * r.n(0.04, 0.2);
          shapes.push({
            kind: "circle",
            cx: clamp(cx + Math.cos(a) * d, rad + S * 0.04, W - rad - S * 0.04),
            cy: clamp(cy + Math.sin(a) * d, rad + S * 0.04, H - rad - S * 0.04),
            r: rad,
            fill: signal(),
          });
        }
        return shapes;
      }
      // Signals drifting in from one side (0) or down from the top (1)
      const vertical = variant === 1 && H >= W * 0.7;
      const tx = vertical ? cx - s / 2 + S * r.n(-0.08, 0.08) : cx + S * r.n(0, 0.1) + (W - S) * 0.12;
      const ty = vertical ? H - s - S * r.n(0.08, 0.12) : clamp(cy - s / 2 + S * r.n(-0.06, 0.06), S * 0.06, H - s - S * 0.06);
      const shapes: Shape[] = [{ kind: "rect", x: tx, y: ty, w: s, h: s, fill: r.pick([ART.blue, ART.blue, ART.green]), rotate: r.n(-6, 6) }];
      const from = vertical ? S * 0.08 : Math.max(W * 0.08, cx - S * 0.62 - (W - S) * 0.3);
      const to = vertical ? ty + s * 0.2 : tx + s * 0.2;
      const across = vertical ? tx + s / 2 : ty + s / 2;
      const lim = vertical ? W : H;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const rad = S * r.n(0.035, 0.075);
        const along = from + t * (to - from);
        const off = clamp(across + (r.n(0, 1) - 0.5) * S * 0.78 * (1 - 0.75 * t), rad + S * 0.05, lim - rad - S * 0.05);
        shapes.push({ kind: "circle", cx: vertical ? off : along, cy: vertical ? along : off, r: rad, fill: signal() });
      }
      return shapes;
    },
  },
  verify: {
    field: ART.oat,
    label: { zh: "两个错位叠放的网格形，角上一个小圆", en: "Two misregistered gridded shapes with a small circle at the edge" },
    draw: ({ S, cx, cy, variant: v }, r) => {
      const variant = v ?? Math.floor(r.n(0, 3));
      const s = S * r.n(0.4, 0.48);
      const dx = S * r.n(0.07, 0.12) * r.sign();
      const dy = S * r.n(0.05, 0.1);
      const bx = cx - s / 2 - dx / 2;
      const by = cy - s / 2 - dy / 2;
      const source = r.pick([ART.blue, ART.green]);
      const claim = r.pick([ART.red, ART.clay]);
      const dot = { kind: "circle" as const, r: S * r.n(0.055, 0.075), fill: ART.yellow };
      if (variant === 1) {
        // A round claim laid over a square source
        return [
          { kind: "rect", x: bx, y: by, w: s, h: s, fill: source, rotate: r.n(-4, 4) },
          { kind: "circle", cx: bx + dx + s / 2, cy: by + dy + s / 2, r: s * 0.5, fill: claim },
          { ...dot, cx: bx + dx + s / 2 + s * 0.36, cy: by + dy + s / 2 - s * 0.36 },
        ];
      }
      if (variant === 2) {
        // Two circles a hair out of register
        return [
          { kind: "circle", cx: bx + s / 2, cy: by + s / 2, r: s * 0.5, fill: source },
          { kind: "circle", cx: bx + dx + s / 2, cy: by + dy + s / 2, r: s * 0.5, fill: claim },
          { ...dot, cx: cx + dx * 0.2, cy: by + dy - S * 0.02 },
        ];
      }
      return [
        { kind: "rect", x: bx, y: by, w: s, h: s, fill: source, rotate: r.n(-3, 3) },
        { kind: "rect", x: bx + dx, y: by + dy, w: s, h: s, fill: claim, rotate: r.sign() * r.n(4, 10) },
        { ...dot, cx: dx > 0 ? bx + dx + s : bx + dx, cy: by + dy },
      ];
    },
  },
  judge: {
    field: ART.fig,
    label: { zh: "两个半圆隔着缝隙相对，上方一个小圆", en: "Two half circles facing each other across a gap, a small circle above" },
    draw: ({ S, cx, cy, variant: v }, r) => {
      const R = S * r.n(0.26, 0.31);
      // Variant 1: one half outweighs the other, and the decision leans toward it.
      const unequal = (v ?? Math.floor(r.n(0, 2))) === 1;
      const tilt = unequal ? r.n(0.68, 0.82) : 1;
      const heavy = r.sign();
      const [RL, RR] = heavy < 0 ? [R, R * tilt] : [R * tilt, R];
      const g = S * r.n(0.04, 0.09);
      const y = cy + S * r.n(0.04, 0.08);
      const [a, b] = r.pick([
        [ART.green, ART.sky],
        [ART.blue, ART.yellow],
        [ART.green, ART.blue],
        [ART.sky, ART.oat],
      ] as const);
      const lean = tilt < 1 ? heavy * S * r.n(0.08, 0.14) : r.n(-1, 1) * g * 1.5;
      return [
        { kind: "half", cx: cx - g / 2, cy: y, r: RL, fill: a, side: "left" },
        { kind: "half", cx: cx + g / 2, cy: y, r: RR, fill: b, side: "right" },
        { kind: "circle", cx: cx + lean, cy: y - R - S * r.n(0.09, 0.12), r: S * r.n(0.05, 0.065), fill: tilt < 1 ? ART.ivory : ART.yellow },
      ];
    },
  },
  present: {
    field: ART.slate,
    label: { zh: "深色底上两个相叠的网格圆与几颗小圆点", en: "Two overlapping gridded circles and a few small dots on a dark field" },
    draw: ({ W, H, S, cx, cy }, r) => {
      const R1 = S * r.n(0.24, 0.31);
      const x1 = cx - S * r.n(0.06, 0.12) * r.sign();
      const y1 = cy + S * r.n(-0.04, 0.04);
      const R2 = R1 * r.n(0.55, 0.8);
      const dir = r.n(-0.6, 0.6) + (x1 < cx ? 0 : Math.PI);
      const reach = R1 * r.n(0.75, 0.95);
      const [c1, c2] = r.pick([
        [ART.clay, ART.sky],
        [ART.sky, ART.yellow],
        [ART.clay, ART.cactus],
      ] as const);
      const shapes: Shape[] = [
        { kind: "circle", cx: x1, cy: y1, r: R1, fill: c1 },
        { kind: "circle", cx: x1 + Math.cos(dir) * reach, cy: y1 + Math.sin(dir) * reach, r: R2, fill: c2 },
      ];
      const stars = 3 + Math.floor(r.n(0, 3));
      for (let i = 0, tries = 0; i < stars && tries < 60; tries++) {
        const rad = S * r.n(0.014, 0.028);
        const x = r.n(W * 0.08, W * 0.92);
        const y = r.n(H * 0.08, H * 0.92);
        const clear = shapes.every((s) => s.kind !== "circle" || Math.hypot(s.cx - x, s.cy - y) > s.r + rad + S * 0.04);
        if (!clear) continue;
        shapes.push({ kind: "circle", cx: x, cy: y, r: rad, fill: r.pick([ART.cactus, ART.oat, ART.yellow]) });
        i++;
      }
      return shapes;
    },
  },
};

/** How many structural variants each motif has. */
export const VARIANTS: Record<Stage, number> = { collect: 3, verify: 3, judge: 2, present: 1 };

/**
 * @param variant pin the structural variant (e.g. by position within a stage, so siblings never match);
 *                omitted, the seed picks one.
 */
export function artFor(stage: Stage, seed: string, ratio: Ratio = "1/1", variant?: number) {
  const H = heightFor(ratio);
  const v = variant === undefined ? undefined : variant % VARIANTS[stage];
  const frame: Frame = { W, H, S: Math.min(W, H), cx: W / 2, cy: H / 2, variant: v };
  const next = rng(`${stage}:${seed}`);
  const rand: Rand = {
    n: (a, b) => a + next() * (b - a),
    pick: (xs) => xs[Math.floor(next() * xs.length)],
    sign: () => (next() < 0.5 ? -1 : 1),
  };
  const m = motifs[stage];
  return { field: m.field, label: m.label, ratio, shapes: m.draw(frame, rand).map(round) };
}

/** SVG path data for one shape (shared by GridArt and the flat thumbnails). */
export function shapePath(s: Shape) {
  if (s.kind === "circle") return `M${s.cx - s.r},${s.cy}a${s.r},${s.r} 0 1,0 ${s.r * 2},0a${s.r},${s.r} 0 1,0 ${-s.r * 2},0Z`;
  if (s.kind === "half") {
    const sweep = s.side === "left" ? 0 : 1;
    return `M${s.cx},${s.cy - s.r}A${s.r},${s.r} 0 0,${sweep} ${s.cx},${s.cy + s.r}Z`;
  }
  return `M${s.x},${s.y}h${s.w}v${s.h}h${-s.w}Z`;
}

/** A flat rendering of grid art (field, shapes, a coarse grid; no grain), for thumbnails. */
export function gridSvg(art: { field: string; shapes: Shape[] }, ratio: Ratio = "1/1") {
  const H = heightFor(ratio);
  const shapes = art.shapes
    .map((s) => {
      const t = s.kind === "rect" && s.rotate ? ` transform="rotate(${s.rotate} ${s.x + s.w / 2} ${s.y + s.h / 2})"` : "";
      return `<path d="${shapePath(s)}" fill="${s.fill}"${t} style="mix-blend-mode:multiply"/>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${art.field}"/><g style="isolation:isolate">${shapes}</g></svg>`;
}
