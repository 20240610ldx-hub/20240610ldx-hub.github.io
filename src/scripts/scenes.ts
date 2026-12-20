/**
 * Stippled isometric scenes for the particle field (scripts/dust.ts): one per finding, each a small
 * picture of what the finding says rather than a copy of its chart, after the reference's finding
 * illustrations (people on coin stacks, a town, a park, all in dots).
 *
 * A scene is drawn in plan units (x, y on the ground, z up) and projected isometrically; dust.ts
 * fits the result into the finding's box. Density comes from the particle budget: a scene is drawn
 * at a trial spacing, counted, and drawn again at the spacing that fills the budget, so a phone and
 * a wide screen get the same picture at different grain.
 *
 * Where a scene carries numbers, they are the study's: halo strength follows measured cooling,
 * empty desks the projected fall, marker positions the four versions of the 2030 figure.
 */

export type Dot = { x: number; y: number; r: number; a: number; c: number };
/** a label set as real text beside the picture, after the reference's ("AI opened doors 76%"):
 *  at a point in scene units, anchored by its left, middle or right, in a study tone or plain */
export type Label = { x: number; y: number; zh: string; en: string; tone?: "olive" | "sky" | "fig" | "clay" | "kraft" | "heather"; align: "left" | "center" | "right" };
/** palette indices for the scene's inks (dust.ts reads them from CSS, so they follow the theme) */
export type Inks = { ink: number; soft: number; olive: number; sky: number; fig: number; clay: number; kraft: number; heather: number };
type V3 = [number, number, number];

/** small seeded generator (mulberry32), so a page draws the same scene every visit */
export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COS = Math.cos(Math.PI / 6);
const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

class Pen {
  dots: Dot[] = [];
  labels: Label[] = [];
  constructor(
    readonly sp: number,
    readonly rand: () => number,
    readonly k: Inks,
  ) {}

  /** plan (x, y) at height z, on screen */
  at(x: number, y: number, z = 0): [number, number] {
    return [(x - y) * COS, (x + y) * 0.5 - z];
  }
  put(x: number, y: number, z: number, r: number, a: number, c: number) {
    if (a < 0.03) return;
    const [X, Y] = this.at(x, y, z);
    this.dots.push({ x: X, y: Y, r, a, c });
  }
  putScreen(X: number, Y: number, r: number, a: number, c: number) {
    if (a >= 0.03) this.dots.push({ x: X, y: Y, r, a, c });
  }

  /** stipple a plan rectangle on plane z, at f times the spacing; keep(x, y) gives the chance a
   *  dot stays (and dims it a little where low) */
  field(x0: number, y0: number, w: number, d: number, z: number, f: number, r: number, a: number, c: number, keep?: (x: number, y: number) => number) {
    const s = this.sp * f;
    let row = 0;
    for (let y = y0 + s / 2; y < y0 + d; y += s * 0.87, row++) {
      for (let x = x0 + s / 2 + (row % 2) * s * 0.5; x < x0 + w; x += s) {
        const px = x + (this.rand() - 0.5) * s * 0.18;
        const py = y + (this.rand() - 0.5) * s * 0.18;
        const q = keep ? keep(px, py) : 1;
        if (q <= 0 || this.rand() > q) continue;
        this.put(px, py, z, r, a * (0.6 + 0.4 * Math.min(1, q)), c);
      }
    }
  }

  /** a dotted line between two points in space */
  line(p: V3, q: V3, f: number, r: number, a: number, c: number) {
    const [X1, Y1] = this.at(...p);
    const [X2, Y2] = this.at(...q);
    const m = Math.max(1, Math.round(Math.hypot(X2 - X1, Y2 - Y1) / (this.sp * f)));
    for (let i = 0; i <= m; i++) {
      const t = i / m;
      this.put(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, r, a, c);
    }
  }

  /** a flat face o + s·u + t·v (s, t in 0..1), stippled */
  face(o: V3, u: V3, v: V3, f: number, r: number, a: number, c: number, keep?: (s: number, t: number) => boolean) {
    const [Ux, Uy] = this.at(u[0], u[1], u[2]);
    const [Vx, Vy] = this.at(v[0], v[1], v[2]);
    const nu = Math.max(1, Math.round(Math.hypot(Ux, Uy) / (this.sp * f)));
    const nv = Math.max(1, Math.round(Math.hypot(Vx, Vy) / (this.sp * f)));
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const s = (i + 0.5 + (j % 2) * 0.5 + (this.rand() - 0.5) * 0.16) / nu;
        const t = (j + 0.5 + (this.rand() - 0.5) * 0.16) / nv;
        if (s > 1) continue;
        if (keep && !keep(s, t)) continue;
        this.put(o[0] + u[0] * s + v[0] * t, o[1] + u[1] * s + v[1] * t, o[2] + u[2] * s + v[2] * t, r, a, c);
      }
    }
  }

  /** a soft ground disc, thinning toward its rim */
  ground(cx: number, cy: number, rx: number, ry: number, c = this.k.soft, a = 0.4) {
    const s = this.sp * 2.6;
    let row = 0;
    for (let y = cy - ry; y <= cy + ry; y += s * 0.87, row++) {
      for (let x = cx - rx + (row % 2) * s * 0.5; x <= cx + rx; x += s) {
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        if (d < 1) this.put(x, y, 0, 0.75, a * Math.pow(1 - d * d, 0.8), c);
      }
    }
  }

  /** a solid: three faces shaded by density (top light, front mid, side lightest), dotted edges */
  box(x0: number, y0: number, w: number, d: number, h: number, c: number, edge = this.k.ink, z0 = 0) {
    const z = z0 + h;
    this.face([x0, y0, z], [w, 0, 0], [0, d, 0], 1.15, 0.85, 0.45, c);
    this.face([x0, y0 + d, z0], [w, 0, 0], [0, 0, h], 1.0, 0.85, 0.7, c);
    this.face([x0 + w, y0, z0], [0, d, 0], [0, 0, h], 1.55, 0.85, 0.5, c);
    const e = (p: V3, q: V3) => this.line(p, q, 0.7, 0.75, 0.75, edge);
    e([x0, y0, z], [x0 + w, y0, z]);
    e([x0 + w, y0, z], [x0 + w, y0 + d, z]);
    e([x0 + w, y0 + d, z], [x0, y0 + d, z]);
    e([x0, y0 + d, z], [x0, y0, z]);
    e([x0, y0 + d, z0], [x0, y0 + d, z]);
    e([x0 + w, y0 + d, z0], [x0 + w, y0 + d, z]);
    e([x0 + w, y0, z0], [x0 + w, y0, z]);
  }

  /** a pitched roof along x over a box's top, ridge rh higher */
  roof(x0: number, y0: number, w: number, d: number, z: number, rh: number, c: number) {
    this.face([x0, y0 + d, z], [w, 0, 0], [0, -d / 2, rh], 0.95, 0.9, 0.8, c);
    // the gable end facing the viewer, a triangle
    this.face([x0 + w, y0, z], [0, d, 0], [0, -d / 2, rh], 1.25, 0.85, 0.6, c, (s, t) => t <= s && t <= 1 - s + 0.02);
    this.line([x0, y0 + d / 2, z + rh], [x0 + w, y0 + d / 2, z + rh], 0.6, 0.8, 0.85, c);
  }

  /** crop rows across a plot, one dotted line every gap (scene units: as many rows at any grain) */
  rows(x0: number, y0: number, w: number, d: number, c: number, gap = 0.055, a = 0.9) {
    const g = gap;
    for (let y = y0 + g / 2; y < y0 + d; y += g) this.line([x0, y, 0], [x0 + w, y, 0], 0.8, 0.9, a, c);
  }

  /** a plot's outline, dotted */
  outline(x0: number, y0: number, w: number, d: number, c: number, a = 0.6) {
    const e = (p: V3, q: V3) => this.line(p, q, 0.9, 0.75, a, c);
    e([x0, y0, 0], [x0 + w, y0, 0]);
    e([x0 + w, y0, 0], [x0 + w, y0 + d, 0]);
    e([x0 + w, y0 + d, 0], [x0, y0 + d, 0]);
    e([x0, y0 + d, 0], [x0, y0, 0]);
  }

  /** a tree: a dotted trunk and a round crown, denser toward its shaded lower right */
  tree(x: number, y: number, h: number, R: number, c = this.k.olive) {
    this.line([x, y, 0], [x, y, h * 0.5], 0.55, 0.75, 0.7, this.k.soft);
    const [cx, cy] = this.at(x, y, h * 0.5 + R * 0.8);
    const s = this.sp * 0.62;
    for (let Y = cy - R; Y <= cy + R; Y += s) {
      for (let X = cx - R; X <= cx + R; X += s) {
        const px = X + (this.rand() - 0.5) * s * 0.2, py = Y + (this.rand() - 0.5) * s * 0.2;
        const d = Math.hypot(px - cx, py - cy) / R;
        if (d > 1) continue;
        // lit from the upper left: lighter there, full toward the lower right
        const shade = 0.5 + 0.5 * Math.min(1, Math.max(0, ((px - cx) + (py - cy)) / (2 * R) + 0.5));
        this.putScreen(px, py, 0.9, 0.95 * shade, c);
      }
    }
  }

  /** a poly tunnel greenhouse: arched ribs along x and a ridge */
  greenhouse(x0: number, y0: number, w: number, d: number) {
    const ribs = Math.max(3, Math.round(w / 0.045));
    const R = d / 2;
    for (let i = 0; i <= ribs; i++) {
      const x = x0 + (w * i) / ribs;
      const m = Math.max(6, Math.round((Math.PI * R) / (this.sp * 0.75)));
      for (let j = 0; j <= m; j++) {
        const th = (Math.PI * j) / m;
        this.put(x, y0 + R + R * Math.cos(th), R * 0.9 * Math.sin(th), 0.8, 0.7, this.k.soft);
      }
    }
    this.line([x0, y0 + R, R * 0.9], [x0 + w, y0 + R, R * 0.9], 0.6, 0.8, 0.75, this.k.heather);
  }

  /** a pond: a filled ellipse of water dots */
  pond(cx: number, cy: number, rx: number, ry: number) {
    this.field(cx - rx, cy - ry, rx * 2, ry * 2, 0, 0.85, 0.9, 0.85, this.k.sky, (x, y) => (Math.hypot((x - cx) / rx, (y - cy) / ry) <= 1 ? 1 : 0));
  }

  /** cooler air round a plot: dotted rings like contour lines out to `reach`, more of them and
   *  darker the stronger the cooling (`strength`, 0..1) */
  halo(x0: number, y0: number, w: number, d: number, reach: number, strength: number) {
    const rings = Math.max(1, Math.round(1 + 3 * strength));
    for (let j = 1; j <= rings; j++) {
      const r = (reach * j) / rings;
      const a = (0.35 + 0.55 * strength) * (1 - (0.75 * (j - 1)) / rings);
      // a rounded rectangle offset r from the plot: four sides and four quarter arcs
      const pts: [number, number][] = [];
      const arc = (cx: number, cy: number, a0: number) => {
        for (let q = 0; q <= 6; q++) {
          const th = a0 + (q / 6) * (Math.PI / 2);
          pts.push([cx + Math.cos(th) * r, cy + Math.sin(th) * r]);
        }
      };
      arc(x0 + w, y0 + d, 0);
      arc(x0, y0 + d, Math.PI / 2);
      arc(x0, y0, Math.PI);
      arc(x0 + w, y0, Math.PI * 1.5);
      pts.push(pts[0]);
      this.path(pts, this.k.sky, a, 1.05);
    }
  }

  /** heat rising off a surface: wavering dotted columns, fading upward */
  shimmer(x0: number, y0: number, w: number, d: number, H: number, c = this.k.clay, cols = 7) {
    for (let i = 0; i < cols; i++) {
      // spread evenly across the surface (golden-ratio steps), not at random
      const x = x0 + w * (0.1 + 0.8 * ((i + 0.5) / cols)), y = y0 + d * (0.1 + 0.8 * ((i * 0.618 + 0.3) % 1));
      const ph = i * 1.7;
      const top = H * (0.65 + 0.35 * (((i * 0.382) + 0.5) % 1));
      for (let z = 0.02; z < top; z += this.sp * 0.8) {
        const sway = Math.sin(z * 22 + ph) * 0.018;
        this.put(x + sway, y - sway, z, 0.85, 0.85 * (1 - z / top), c);
      }
    }
  }

  /** a person at plan (x, y), `size` wide at the shoulders: head, neck, sloped shoulders, arms
   *  apart from the body, two legs (in a stride for some), feet; seated, the legs are hidden. Lit
   *  from the left: lighter there. Drawn in screen space, upright whatever the projection. */
  person(x: number, y: number, size: number, c: number, a = 0.9, z = 0, seated = false) {
    const [fx, fy] = this.at(x, y, z);
    const h = size * 3.1; // standing height
    const s = Math.min(this.sp * 0.42, h * 0.045);
    const stride = !seated && this.rand() < 0.4 ? (this.rand() < 0.5 ? -1 : 1) : 0;
    const top = seated ? fy - h * 0.62 : fy - h;
    const headC = c === this.k.soft ? this.k.soft : this.k.ink;
    // the figure as a set of shapes in figure units (u across, v down from the crown, 0..1 = h)
    const inside = (u: number, v: number): number => {
      // head
      if (Math.hypot(u, v - 0.075) < 0.072) return 2;
      // neck
      if (v > 0.14 && v < 0.175 && Math.abs(u) < 0.03) return 2;
      // torso: shoulders round off, narrowing to the hips
      if (v >= 0.17 && v <= 0.52) {
        const half = 0.125 - 0.04 * ((v - 0.17) / 0.35);
        const shoulder = v < 0.21 ? Math.sqrt(Math.max(0, 1 - ((0.21 - v) / 0.045) ** 2)) : 1;
        if (Math.abs(u) <= half * (0.75 + 0.25 * shoulder)) return 1;
      }
      // arms, hanging a little apart
      if (v >= 0.19 && v <= 0.5) {
        const ax = 0.15 + 0.02 * ((v - 0.19) / 0.31);
        if (Math.abs(Math.abs(u) - ax) < 0.028) return 1;
      }
      if (seated) return 0;
      // legs: apart at the feet, one forward in a stride
      if (v > 0.52 && v <= 0.985) {
        const t = (v - 0.52) / 0.465;
        for (const side of [-1, 1]) {
          const lean = stride * side * 0.07 * t;
          const cx = side * (0.045 + 0.015 * t) + lean;
          if (Math.abs(u - cx) < 0.04 - 0.008 * t) return 2;
        }
      }
      // feet
      if (v > 0.965 && v <= 1) {
        for (const side of [-1, 1]) {
          const cx = side * 0.06 + stride * side * 0.07 + 0.02;
          if (Math.abs(u - cx) < 0.05) return 2;
        }
      }
      return 0;
    };
    const H = seated ? h * 0.62 : h;
    for (let Y = top + s / 2; Y < top + H; Y += s * 0.87) {
      const row = Math.round((Y - top) / (s * 0.87));
      for (let X = fx - h * 0.25 + (row % 2) * s * 0.5; X < fx + h * 0.25; X += s) {
        const px = X + (this.rand() - 0.5) * s * 0.15, py = Y + (this.rand() - 0.5) * s * 0.15;
        const part = inside((px - fx) / h, (py - top) / h);
        if (!part) continue;
        const lit = 0.72 + 0.28 * clamp((px - fx) / (h * 0.15) * 0.5 + 0.5);
        this.putScreen(px, py, 0.8, a * lit, part === 2 ? headC : c);
      }
    }
  }

  /** a text label at plan (x, y, z) */
  label(x: number, y: number, z: number, zh: string, en: string, tone: Label["tone"], align: Label["align"] = "center") {
    const [X, Y] = this.at(x, y, z);
    this.labels.push({ x: X, y: Y, zh, en, tone, align });
  }

  /** a dotted path through plan points */
  path(pts: [number, number][], c: number, a = 0.7, f = 1.1) {
    for (let i = 1; i < pts.length; i++) this.line([pts[i - 1][0], pts[i - 1][1], 0], [pts[i][0], pts[i][1], 0], f, 0.8, a, c);
  }
}

/** points along a quadratic curve in plan */
function curve(p: [number, number], ctrl: [number, number], q: [number, number], m = 24): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= m; i++) {
    const t = i / m;
    out.push([(1 - t) ** 2 * p[0] + 2 * (1 - t) * t * ctrl[0] + t * t * q[0], (1 - t) ** 2 * p[1] + 2 * (1 - t) * t * ctrl[1] + t * t * q[1]]);
  }
  return out;
}

/** a few low houses: built-up land, where people feel the heat */
function houses(p: Pen, spots: [number, number][], scale = 1) {
  for (const [x, y] of spots) {
    const w = 0.1 * scale * (0.8 + 0.4 * p.rand()), d = 0.1 * scale * (0.8 + 0.4 * p.rand());
    p.box(x, y, w, d, 0.07 * scale + 0.12 * scale * p.rand(), p.k.soft);
  }
}

// ----------------------------------------------------------------------------- the cooling study

/** Finding 01. Farmland (back) pools a wide, dense reach of cooler air; each kind of urban farm
 *  (front) a thinner one. Strength follows the measured median built-up cooling: farmland 2.60 K;
 *  pick-your-own 1.78, teaching 1.84, leisure 2.12, horticulture 1.62, livestock 2.10, other
 *  production 2.06 K (final report, §3.2). */
function upaFarmland(p: Pen) {
  const k = p.k;
  p.ground(0, -0.1, 1.45, 1.2);
  const S = (lci: number) => lci / 2.6;
  // farmland
  p.rows(-1.2, -1.0, 0.85, 0.72, k.olive);
  p.halo(-1.2, -1.0, 0.85, 0.72, 0.3, 0.95);
  // the six kinds, two columns of three, far enough apart that their rings never meet
  const plots: { x: number; y: number; lci: number; draw: (x: number, y: number) => void }[] = [
    { x: 0.05, y: -0.95, lci: 1.78, draw: (x, y) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) p.tree(x + 0.06 + i * 0.1, y + 0.07 + j * 0.12, 0.12, 0.035); } },
    { x: 0.62, y: -0.95, lci: 1.84, draw: (x, y) => { p.rows(x, y + 0.12, 0.26, 0.12, k.olive); p.box(x + 0.03, y + 0.01, 0.12, 0.09, 0.08, k.soft); p.line([x + 0.2, y + 0.04, 0], [x + 0.2, y + 0.04, 0.2], 0.5, 0.7, 0.8, k.ink); p.line([x + 0.2, y + 0.04, 0.2], [x + 0.27, y + 0.04, 0.17], 0.4, 0.9, 0.9, k.clay); } },
    { x: 0.05, y: -0.38, lci: 2.12, draw: (x, y) => { p.pond(x + 0.18, y + 0.15, 0.08, 0.06); p.tree(x + 0.05, y + 0.06, 0.13, 0.04); p.tree(x + 0.27, y + 0.22, 0.12, 0.035); } },
    { x: 0.62, y: -0.38, lci: 1.62, draw: (x, y) => { p.greenhouse(x, y + 0.02, 0.28, 0.1); p.greenhouse(x, y + 0.14, 0.28, 0.1); } },
    { x: 0.05, y: 0.19, lci: 2.1, draw: (x, y) => { p.box(x + 0.04, y + 0.06, 0.18, 0.12, 0.07, k.soft); p.roof(x + 0.04, y + 0.06, 0.18, 0.12, 0.07, 0.06, k.kraft); } },
    { x: 0.62, y: 0.19, lci: 2.06, draw: (x, y) => p.rows(x, y, 0.28, 0.25, k.kraft) },
  ];
  for (const q of plots) {
    p.outline(q.x, q.y, 0.3, 0.27, k.soft, 0.45);
    q.draw(q.x, q.y);
    p.halo(q.x, q.y, 0.3, 0.27, 0.22 * S(q.lci) ** 2, 0.95 * S(q.lci) ** 2.2);
  }
  houses(p, [[-1.1, 0.1], [-0.85, 0.3], [-1.1, 0.5], [-0.6, 0.55], [1.2, -0.9], [1.2, -0.45], [1.15, 0.3], [0.2, 0.75]]);
  p.label(-1.55, -1.35, 0, "普通农田 · 2.60 K", "Ordinary farmland · 2.60 K", "olive");
  p.label(1.02, 0.74, 0, "六类城郊农业 · 1.62—2.12 K", "Six kinds of urban farm · 1.62–2.12 K", undefined);
}

/** Finding 02. A patch can be warm itself and still cool its street, or cool and barely help:
 *  a greenhouse patch shimmering with heat, a grove with water pooled cool, both with thin reaches
 *  of cooler air into the houses round them. */
function upaPatch(p: Pen) {
  const k = p.k;
  p.ground(0, 0, 1.25, 1.1);
  // warm patch
  p.outline(-0.85, -0.55, 0.6, 0.5, k.soft, 0.5);
  p.greenhouse(-0.85, -0.52, 0.58, 0.14);
  p.greenhouse(-0.85, -0.33, 0.58, 0.14);
  p.shimmer(-0.85, -0.55, 0.6, 0.5, 0.42, k.clay, 9);
  p.halo(-0.85, -0.55, 0.6, 0.5, 0.26, 0.55);
  // cool patch
  p.outline(0.25, 0.0, 0.6, 0.5, k.soft, 0.5);
  p.pond(0.52, 0.27, 0.15, 0.11);
  for (const [x, y] of [[0.32, 0.08], [0.45, 0.06], [0.75, 0.1], [0.32, 0.4], [0.78, 0.43]] as [number, number][]) p.tree(x, y, 0.15, 0.045);
  p.field(0.25, 0.0, 0.6, 0.5, 0.05, 1.3, 0.8, 0.55, k.sky);
  p.halo(0.25, 0.0, 0.6, 0.5, 0.26, 0.55);
  houses(p, [[-0.15, -0.95], [0.1, -0.8], [0.35, -0.65], [-1.0, 0.25], [-0.75, 0.4], [-0.5, 0.55], [0.95, -0.3], [-0.1, 0.8]]);
  p.label(-0.55, -0.3, 0.62, "设施园艺：斑块比农田热 0.46 K", "Horticulture: patch 0.46 K warmer", "clay");
  p.label(0.95, 0.6, 0, "休闲农庄：斑块比农田凉 0.43 K", "Leisure farms: patch 0.43 K cooler", "sky");
}

/** Finding 03. The same pair, farmland and an urban farm, in three climates. The gap between their
 *  reaches is small in the dry-winter Cw zone and wide in humid Cfa and hot-summer Dwa (pooled
 *  gaps 0.10, 0.43, 0.43 K; farmland medians 2.16, 2.70, 2.63 K). Each ground takes the climate's
 *  colour, and its sky a sign of the weather: a dry cloud, rain, a summer sun. */
function upaClimate(p: Pen) {
  const k = p.k;
  // a triangle on screen: Cfa at the back, Cw front left, Dwa front right
  const tiles: { x: number; y: number; c: number; crop: number; gap: number; sky: "cloud" | "rain" | "sun" }[] = [
    { x: -0.18, y: 1.08, c: k.sky, crop: 2.16, gap: 0.1, sky: "cloud" },
    { x: -0.6, y: -0.6, c: k.olive, crop: 2.7, gap: 0.43, sky: "rain" },
    { x: 1.08, y: -0.18, c: k.clay, crop: 2.63, gap: 0.43, sky: "sun" },
  ];
  const names: Record<string, [string, string, Label["tone"]]> = {
    cloud: ["Cw · 差 0.10 K", "Cw · gap 0.10 K", "sky"],
    rain: ["Cfa · 差 0.43 K", "Cfa · gap 0.43 K", "olive"],
    sun: ["Dwa · 差 0.43 K", "Dwa · gap 0.43 K", "clay"],
  };
  for (const t of tiles) {
    const { x, y } = t;
    const [lz, le, lt] = names[t.sky];
    p.label(x + 0.62, y + 0.62, 0, lz, le, lt);
    p.ground(x, y, 0.55, 0.55, t.c, 0.45);
    // farmland behind, urban farm in front
    p.rows(x - 0.42, y - 0.4, 0.34, 0.32, k.olive);
    p.halo(x - 0.42, y - 0.4, 0.34, 0.32, 0.22 * (t.crop / 2.7), 0.95 * (t.crop / 2.7) ** 2);
    const upa = t.crop - t.gap;
    p.outline(x + 0.06, y + 0.06, 0.32, 0.3, k.soft, 0.5);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) p.tree(x + 0.14 + i * 0.15, y + 0.13 + j * 0.15, 0.12, 0.036);
    p.halo(x + 0.06, y + 0.06, 0.32, 0.3, 0.22 * (upa / 2.7), 0.95 * (upa / 2.7) ** 3.2);
    // the weather, high over the tile's middle
    const [cx, cy] = p.at(x - 0.1, y - 0.1, 0.62);
    const s = p.sp * 0.8;
    const disc = (ox: number, oy: number, R: number, c: number, a: number) => {
      for (let Y = oy - R; Y <= oy + R; Y += s)
        for (let X = ox - R; X <= ox + R; X += s) {
          const px = X + (p.rand() - 0.5) * s * 0.6, py = Y + (p.rand() - 0.5) * s * 0.6;
          if (Math.hypot(px - ox, py - oy) < R) p.putScreen(px, py, 0.85, a, c);
        }
    };
    if (t.sky === "sun") {
      disc(cx, cy, 0.11, k.clay, 0.85);
      for (let r = 0; r < 10; r++) {
        const th = (r / 10) * Math.PI * 2;
        for (let d = 0.16; d < 0.25; d += s) p.putScreen(cx + Math.cos(th) * d, cy + Math.sin(th) * d, 0.8, 0.7, k.clay);
      }
    } else {
      // a cloud: three soft lobes on a flat base
      disc(cx - 0.1, cy, 0.075, k.soft, 0.42);
      disc(cx + 0.01, cy - 0.04, 0.1, k.soft, 0.42);
      disc(cx + 0.12, cy + 0.01, 0.07, k.soft, 0.42);
      if (t.sky === "rain")
        for (let r = 0; r < 9; r++) {
          const ox = cx - 0.15 + r * 0.04 + (p.rand() - 0.5) * 0.02, oy = cy + 0.1 + p.rand() * 0.05;
          for (let d = 0; d < 0.13; d += s * 1.4) p.putScreen(ox - d * 0.3, oy + d, 0.8, 0.75 * (1 - d / 0.16), k.sky);
        }
    }
  }
}

/** Finding 04. Where it sits, few people feel it; moved beside the hottest blocks it cools many
 *  more. A dense town under a heat shimmer, its people in the streets; a farm's old place out on
 *  the edge, dotted; its new place against the town, its cool reaching the houses. */
function upaPeople(p: Pen) {
  const k = p.k;
  p.ground(-0.1, 0, 1.15, 1.0);
  // the town: three by three blocks, taller toward the middle
  const B = 0.24, ST = 0.1, X0 = -0.5, Y0 = -0.5;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const x = X0 + i * (B + ST), y = Y0 + j * (B + ST);
      const mid = i === 1 && j === 1 ? 1 : i === 1 || j === 1 ? 0.6 : 0.3;
      p.box(x, y, B, B, 0.1 + 0.28 * mid, k.soft);
    }
  }
  p.shimmer(X0, Y0, 3 * B + 2 * ST, 3 * B + 2 * ST, 0.8, k.clay, 9);
  // people in the two streets each way, evenly spaced
  const tones = [k.ink, k.ink, k.fig, k.sky, k.ink, k.clay];
  let n = 0;
  for (let s = 0; s < 2; s++) {
    const street = X0 + B + ST / 2 + s * (B + ST);
    for (let t = 0; t < 5; t++) {
      const along = Y0 + 0.08 + t * 0.21 + s * 0.05;
      p.person(street, along, 0.022, tones[n++ % tones.length], 0.9);
      p.person(along + 0.03, street, 0.022, tones[n++ % tones.length], 0.9);
    }
  }
  // the farm's old place, out on the edge, a dotted outline with one faint ring
  p.outline(-1.25, 0.45, 0.34, 0.3, k.soft, 0.55);
  p.halo(-1.25, 0.45, 0.34, 0.3, 0.1, 0.2);
  // its new place, against the town, its cool reaching the houses
  p.rows(0.62, -0.5, 0.34, 0.3, k.olive);
  p.halo(0.62, -0.5, 0.34, 0.3, 0.24, 0.85);
  const way = curve([-0.95, 0.42], [-0.45, 0.95], [0.72, -0.12]);
  p.path(way, k.clay, 0.7, 1.15);
  p.label(-0.5, -0.5, 0.72, "眼下：1.63% 的居民受益", "Now: 1.63% of residents cooled", undefined);
  p.label(1.08, 0.3, 0, "挪到热点旁：降温 ×1.41", "Beside the hot spots: ×1.41", "clay");
}

// --------------------------------------------------------------------------- the population study

/** Finding 01. A classroom of thirty desks; by 2030 a third of them stand empty (the province's
 *  primary-age population falls 34.8%). */
function lnClassroom(p: Pen) {
  const k = p.k;
  // floor and the two back walls
  p.field(-1.05, -0.85, 2.1, 1.7, 0, 1.8, 0.8, 0.32, k.soft);
  p.face([-1.05, -0.85, 0], [0, 1.7, 0], [0, 0, 0.62], 2.3, 0.8, 0.22, k.soft);
  p.face([-1.05, -0.85, 0], [2.1, 0, 0], [0, 0, 0.62], 2.3, 0.8, 0.22, k.soft);
  // blackboard on the left wall, windows on the right
  p.face([-1.05, -0.45, 0.2], [0, 0.9, 0], [0, 0, 0.28], 0.8, 0.85, 0.6, k.ink);
  for (let i = 0; i < 3; i++) {
    const x = -0.55 + i * 0.5;
    const e = (a: V3, b: V3) => p.line(a, b, 0.6, 0.8, 0.8, k.sky);
    e([x, -0.85, 0.2], [x + 0.3, -0.85, 0.2]);
    e([x + 0.3, -0.85, 0.2], [x + 0.3, -0.85, 0.5]);
    e([x + 0.3, -0.85, 0.5], [x, -0.85, 0.5]);
    e([x, -0.85, 0.5], [x, -0.85, 0.2]);
  }
  p.label(-1.05, -0.85, 0.78, "2025 → 2030：−34.8%", "2025 → 2030: −34.8%", "clay");
  // 5 rows of 6 desks; ten empty, more of them toward the back
  const empty = new Set<number>();
  const order = Array.from({ length: 30 }, (_, i) => i).sort((a, b) => (Math.floor(a / 6) - Math.floor(b / 6)) * 0.35 + (p.rand() - 0.5));
  for (const i of order.slice(0, 10)) empty.add(i);
  const tones = [k.ink, k.ink, k.soft, k.olive, k.sky, k.fig, k.clay, k.kraft];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 6; c++) {
      const i = r * 6 + c;
      const x = -0.7 + r * 0.34, y = -0.62 + c * 0.25;
      p.box(x, y, 0.13, 0.17, 0.09, k.soft, k.soft);
      if (!empty.has(i)) p.person(x + 0.2, y + 0.08, 0.06, tones[Math.floor(p.rand() * tones.length)], 0.9, 0.04, true);
    }
  }
}

/** Finding 02. The children who will be at school in 2030 are already born: a line of them on the
 *  way to the school door, oldest nearest. Three lanes, the low, baseline and high scenarios,
 *  run so close they all arrive at the same door (they differ by under 2%). */
function lnCohorts(p: Pen) {
  const k = p.k;
  p.ground(0, 0, 1.35, 1.2);
  // the school
  p.box(0.45, -0.9, 0.6, 0.42, 0.32, k.soft);
  p.roof(0.45, -0.9, 0.6, 0.42, 0.32, 0.14, k.clay);
  p.line([1.0, -0.4, 0], [1.0, -0.4, 0.62], 0.5, 0.7, 0.8, k.ink);
  p.face([1.0, -0.4, 0.5], [0, -0.14, 0], [0, 0, 0.1], 0.5, 0.85, 0.9, k.olive);
  // three lanes to the door
  const door: [number, number] = [0.6, -0.42];
  [-0.05, 0, 0.05].forEach((off, i) => p.path(curve([-1.15 + off, 0.95 - off], [-0.3 + off * 4, 0.55], door, 30), i === 1 ? k.ink : k.soft, i === 1 ? 0.6 : 0.4, 1.3));
  p.label(-1.2, 0.95, 0.28, "2012—2024 年出生", "Born 2012–2024", undefined, "center");
  p.label(0.75, -0.7, 0.85, "三种情景相差不到 2%", "Scenarios differ by under 2%", "clay");
  // thirteen birth years, 2012 to 2024: oldest at the door, youngest at the far end
  const lane = curve([-1.15, 0.95], [-0.3, 0.55], door, 12);
  for (let n = 0; n < 13; n++) {
    const [x, y] = lane[12 - Math.min(12, n)];
    const age = 1 - n / 13;
    p.person(x + 0.02, y + 0.02, 0.035 + 0.035 * age, [k.ink, k.olive, k.sky, k.fig, k.clay][n % 5], 0.9);
  }
}

/** Finding 03. Migration moves children between schools without changing how many there are:
 *  three city schools gaining (olive roofs), six county schools losing (clay roofs), children on
 *  the roads between. */
function lnMigration(p: Pen) {
  const k = p.k;
  p.ground(0, 0, 1.4, 1.3);
  const city: [number, number][] = [[-0.6, -0.75], [0.25, -0.85], [-0.95, 0.0]];
  const county: [number, number][] = [[0.75, -0.2], [1.0, 0.45], [0.35, 0.55], [-0.2, 0.95], [-0.75, 0.75], [0.55, 1.05]];
  for (const [x, y] of city) {
    p.box(x, y, 0.36, 0.28, 0.22, k.soft);
    p.roof(x, y, 0.36, 0.28, 0.22, 0.1, k.olive);
  }
  for (const [x, y] of county) {
    p.box(x, y, 0.2, 0.16, 0.12, k.soft);
    p.roof(x, y, 0.2, 0.16, 0.12, 0.06, k.clay);
  }
  p.label(0.43, -0.71, 0.5, "城区学校", "City-district schools", "olive");
  p.label(1.25, 0.62, 0.05, "县里的学校", "County schools", "clay", "left");
  // roads from each county school to the nearest city school, with children on them
  county.forEach(([x, y], i) => {
    const [tx, ty] = city.reduce((b, c) => (Math.hypot(c[0] - x, c[1] - y) < Math.hypot(b[0] - x, b[1] - y) ? c : b));
    const way = curve([x + 0.1, y + 0.08], [(x + tx) / 2 + 0.15, (y + ty) / 2 + 0.15], [tx + 0.18, ty + 0.3], 18);
    p.path(way, k.soft, 0.5, 1.2);
    for (const t of [0.3, 0.55, 0.8]) {
      const [px, py] = way[Math.round(t * 18)];
      p.person(px, py, 0.028, [k.ink, k.sky, k.fig][(i + Math.round(t * 10)) % 3], 0.9);
    }
  });
}

/** Finding 04. One number, four versions: four drafts fanned on a desk, oldest at the back, each
 *  with lines of text and one figure picked out. Where the mark sits along its line is the 2030
 *  baseline primary-age count of that draft, 1,299,240 → 1,240,745 → 1,192,879 → 1,200,197, the
 *  last in clay; a ring on it marks 1,247,971, the final model with the even split put back.
 *  A pencil lies across the top sheet. */
function lnVersions(p: Pen) {
  const k = p.k;
  const vals = [1.29924, 1.240745, 1.192879, 1.200197];
  const W = 0.95, D = 1.25;
  type Sheet = { o: [number, number]; u: [number, number]; v: [number, number] };
  const sheets: Sheet[] = vals.map((_, i) => {
    const th = (-0.32 + i * 0.2) + (i === 3 ? -0.05 : 0);
    const u: [number, number] = [Math.cos(th) * W, Math.sin(th) * W];
    const v: [number, number] = [-Math.sin(th) * D, Math.cos(th) * D];
    return { o: [-0.95 + i * 0.36, -0.95 + i * 0.12], u, v };
  });
  // a point in plan lies under a sheet if its sheet coordinates fall in 0..1
  const under = (q: Sheet, x: number, y: number) => {
    const dx = x - q.o[0], dy = y - q.o[1];
    const s = (dx * q.u[0] + dy * q.u[1]) / (W * W), t = (dx * q.v[0] + dy * q.v[1]) / (D * D);
    return s > -0.01 && s < 1.01 && t > -0.01 && t < 1.01;
  };
  const at = (q: Sheet, s: number, t: number): [number, number] => [q.o[0] + q.u[0] * s + q.v[0] * t, q.o[1] + q.u[1] * s + q.v[1] * t];
  const hidden = (i: number, x: number, y: number) => sheets.slice(i + 1).some((q) => under(q, x, y));
  sheets.forEach((q, i) => {
    const z = i * 0.004;
    const last = i === sheets.length - 1;
    const a = 0.45 + i * 0.15;
    const put = (s: number, t: number, r: number, al: number, c: number) => {
      const [x, y] = at(q, s, t);
      if (!hidden(i, x, y)) p.put(x, y, z, r, al, c);
    };
    // paper: a faint fill and a dotted edge
    p.face([q.o[0], q.o[1], z], [q.u[0], q.u[1], 0], [q.v[0], q.v[1], 0], 2.4, 0.75, 0.2 + 0.05 * i, k.soft, (s, t) => !hidden(i, ...at(q, s, t)));
    const edge = (s0: number, t0: number, s1: number, t1: number) => {
      const m = Math.round(Math.hypot((s1 - s0) * W, (t1 - t0) * D) / (p.sp * 0.8));
      for (let j = 0; j <= m; j++) put(s0 + ((s1 - s0) * j) / m, t0 + ((t1 - t0) * j) / m, 0.75, a, k.soft);
    };
    edge(0, 0, 1, 0); edge(1, 0, 1, 1); edge(1, 1, 0, 1); edge(0, 1, 0, 0);
    // lines of text, ragged at the right; the second carries the figure, high enough to show
    // above the next sheet
    const R = p.rand;
    for (let l = 0; l < 13; l++) {
      const t = 0.1 + l * 0.065;
      const end = l === 1 ? 0.9 : 0.55 + 0.33 * R();
      const m = Math.round(((end - 0.1) * W) / (p.sp * 0.75));
      for (let j = 0; j <= m; j++) {
        if (R() < 0.12) continue; // word gaps
        put(0.1 + ((end - 0.1) * j) / m, t, 0.7, l === 1 ? a : a * 0.7, k.soft);
      }
    }
    // the figure: a mark along the sixth line
    const s = 0.1 + 0.8 * ((vals[i] - 1.17) / (1.31 - 1.17));
    const [mx, my] = at(q, s, 0.165);
    const [cx, cy] = p.at(mx, my, z);
    const r = 0.035, g = p.sp * 0.5;
    // the marks are pins through the stack: shown even where a later sheet lies over them
    if (true)
      for (let Y = cy - r; Y <= cy + r; Y += g) for (let X = cx - r; X <= cx + r; X += g) if (Math.hypot(X - cx, Y - cy) < r) p.putScreen(X, Y, 0.9, 0.95, last ? k.clay : k.ink);
    const names = [["首次交付", "First"], ["单岁队列", "Single-year"], ["偏离中心化", "Centred"], ["定稿", "Final"]][i];
    const num = vals[i].toFixed(6).replace(".", "").replace(/^0+/, "").replace(/(\d)(?=(\d{3})+$)/g, "$1,");
    p.labels.push({ x: cx + 0.06, y: cy - 0.005, zh: `${names[0]} ${num}`, en: `${names[1]} ${num}`, tone: last ? "clay" : undefined, align: "left" });
    if (last) {
      const [rx0, ry0] = at(q, 0.1 + 0.8 * ((1.247971 - 1.17) / 0.14), 0.165);
      const [rx, ry] = p.at(rx0, ry0, z);
      for (let t = 0; t < 20; t++) p.putScreen(rx + Math.cos((t / 20) * Math.PI * 2) * r * 1.5, ry + Math.sin((t / 20) * Math.PI * 2) * r * 1.3, 0.8, 0.85, k.clay);
    }
  });
  // a pencil across the top sheet: a kraft body, a darker point
  const top = sheets[3];
  const [px0, py0] = at(top, 0.35, 0.95), [px1, py1] = at(top, 1.15, 0.55);
  for (let w = -1; w <= 1; w++) p.line([px0 + w * 0.012, py0 + w * 0.012, 0.03], [px1 + w * 0.012, py1 + w * 0.012, 0.03], 0.55, 0.85, 0.85, k.kraft);
  const tip: [number, number] = [px1 + (px1 - px0) * 0.12, py1 + (py1 - py0) * 0.12];
  p.line([px1, py1, 0.03], [tip[0], tip[1], 0.02], 0.45, 0.85, 0.9, k.ink);
}

const SCENES: Record<string, (p: Pen) => void> = {
  "upa-farmland": upaFarmland,
  "upa-patch": upaPatch,
  "upa-climate": upaClimate,
  "upa-people": upaPeople,
  "ln-classroom": lnClassroom,
  "ln-cohorts": lnCohorts,
  "ln-migration": lnMigration,
  "ln-versions": lnVersions,
};

/** Draw a scene at the grain that fills about n dots. Returns dots in scene units (dust.ts fits
 *  them to the box) and the spacing used, or none for an unknown name. */
export function scene(name: string, n: number, k: Inks, seed: number): { dots: Dot[]; sp: number; labels: Label[] } {
  const draw = SCENES[name];
  if (!draw) return { dots: [], sp: 0, labels: [] };
  let sp = 0.035;
  let dots: Dot[] = [];
  let labels: Label[] = [];
  for (let i = 0; i < 6; i++) {
    const pen = new Pen(sp, rng(seed), k);
    draw(pen);
    dots = pen.dots;
    labels = pen.labels;
    const ratio = dots.length / (n * 0.94);
    if (Math.abs(ratio - 1) < 0.05) break;
    sp *= Math.sqrt(ratio);
  }
  // too many after all: thin at random, so every element thins alike
  if (dots.length > n) {
    const r = rng(seed + 1);
    dots = dots.filter(() => r() < n / dots.length);
  }
  return { dots, sp, labels };
}
