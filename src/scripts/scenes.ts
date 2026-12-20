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

import { adults, covers, kids, stipple, type Kid } from "./figures";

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
  /** while set, dots are background (ground, haze): they may bleed past the box the scene is fitted to */
  bg = false;
  /** the extent of everything but the background, on screen */
  core = [Infinity, Infinity, -Infinity, -Infinity];
  private grow(X: number, Y: number) {
    if (this.bg) return;
    const c = this.core;
    if (X < c[0]) c[0] = X;
    if (Y < c[1]) c[1] = Y;
    if (X > c[2]) c[2] = X;
    if (Y > c[3]) c[3] = Y;
  }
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
    this.grow(X, Y);
  }
  putScreen(X: number, Y: number, r: number, a: number, c: number) {
    if (a < 0.03) return;
    this.dots.push({ x: X, y: Y, r, a, c });
    this.grow(X, Y);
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
    this.bg = true;
    const s = this.sp * 2.6;
    let row = 0;
    for (let y = cy - ry; y <= cy + ry; y += s * 0.87, row++) {
      for (let x = cx - rx + (row % 2) * s * 0.5; x <= cx + rx; x += s) {
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        if (d < 1) this.put(x, y, 0, 0.75, a * Math.pow(1 - d * d, 0.8), c);
      }
    }
    this.bg = false;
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

  /** A person from the silhouette sheets (scripts/figures.ts) with feet at plan (x, y, z), after
   *  the reference's people: a dense stipple, a hairline of paper round the figure where it stands
   *  in front of something, and a faint shadow laid back to the left. `perCm` is the scene's
   *  scale (units per cm); `cm` draws the person at that height instead of their own; `top` keeps
   *  only the upper share (someone seated behind a desk). Draw back to front. */
  who(x: number, y: number, z: number, k: Kid, perCm: number, c: number, a = 0.85, o: { mirror?: boolean; top?: number; shadow?: number; dense?: number; cm?: number } = {}) {
    const [fx, fy] = this.at(x, y, z);
    const tall = (o.cm ? o.cm / k.body : k.cm) * perCm;
    const gap = this.sp * 0.4;
    const hit = covers(k, tall, o.mirror, o.top, gap * 0.9);
    const [bx0, by0, bx1, by1] = hit.box;
    this.dots = this.dots.filter((d) => {
      const px = d.x - fx, py = d.y - fy;
      return px < bx0 || px > bx1 || py < by0 || py > by1 || !hit.at(px, py);
    });
    const st = stipple(k, tall, this.rand, { gap, fill: o.dense ?? 1.15, mirror: o.mirror, top: o.top, shadow: o.shadow ?? 0.55 });
    for (const [px, py] of st.edge) this.putScreen(fx + px, fy + py, 0.85, a, c);
    for (const [px, py] of st.fill) this.putScreen(fx + px, fy + py, 0.8, a * 0.86, c);
    this.bg = true;
    for (const [px, py, t] of st.shadow) if (this.rand() < 0.7) this.putScreen(fx + px, fy + py, 0.75, 0.34 * (1 - 0.6 * t), this.k.soft);
    this.bg = false;
  }

  /** remove what lies inside a polygon of plan points: a nearer surface hides what is behind it */
  clear(pts: V3[]) {
    const P = pts.map((q) => this.at(q[0], q[1], q[2]));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [X, Y] of P) [x0, y0, x1, y1] = [Math.min(x0, X), Math.min(y0, Y), Math.max(x1, X), Math.max(y1, Y)];
    const inside = (X: number, Y: number) => {
      let n = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [xi, yi] = P[i], [xj, yj] = P[j];
        if (yi > Y !== yj > Y && X < ((xj - xi) * (Y - yi)) / (yj - yi) + xi) n = !n;
      }
      return n;
    };
    this.dots = this.dots.filter((d) => d.x < x0 || d.x > x1 || d.y < y0 || d.y > y1 || !inside(d.x, d.y));
  }

  /** a dotted outline through plan points, closed */
  loop(pts: V3[], c: number, a = 0.8, f = 0.45) {
    for (let i = 0; i < pts.length; i++) this.line(pts[i], pts[(i + 1) % pts.length], f, 0.7, a, c);
  }

  /** a face stippled with density running from `lo` at its v = 0 edge to `hi` at v = 1 */
  shade(o: V3, u: V3, v: V3, f: number, a: number, c: number, lo: number, hi: number, keep?: (s: number, t: number) => boolean) {
    this.face(o, u, v, f, 0.8, a, c, (s, t) => (!keep || keep(s, t)) && this.rand() < lo + (hi - lo) * t);
  }

  /** a framed window on a wall facing +y (at plan y) or +x (at plan x): clear glass with a pale
   *  tint, a dotted frame and a mullion */
  window(o: V3, along: "x" | "y", w: number, h: number) {
    const k = this.k;
    const u: V3 = along === "x" ? [w, 0, 0] : [0, w, 0];
    const q = (s: number, t: number): V3 => [o[0] + u[0] * s, o[1] + u[1] * s, o[2] + h * t];
    this.clear([q(0, 0), q(1, 0), q(1, 1), q(0, 1)]);
    this.face(o, u, [0, 0, h], 0.85, 0.75, 0.55, k.sky, (s, t) => this.rand() < 0.18 + 0.3 * Math.max(0, s - t));
    this.loop([q(0, 0), q(1, 0), q(1, 1), q(0, 1)], k.ink, 0.72, 0.42);
    this.line(q(0.5, 0), q(0.5, 1), 0.5, 0.65, 0.6, k.ink);
    this.line(q(0, 0.55), q(1, 0.55), 0.5, 0.65, 0.5, k.ink);
  }

  /** A building after the reference's street: shaded walls (darker low down and on the side),
   *  crisp dotted edges, framed windows on every floor, and on the ground floor an open shop door
   *  with the light of its inside showing, under a striped awning. Its front faces the street
   *  (+y). Roofs: a pitched roof with its gable to the street and a chimney, or flat with a
   *  parapet. Draw back to front: it hides whatever stands behind it. */
  house(x0: number, y0: number, w: number, d: number, floors: number, o: { roof?: "gable" | "flat"; chimney?: boolean; awning?: number; door?: number; floor?: number; rh?: number; tone?: number } = {}) {
    const k = this.k;
    const fh = o.floor ?? 0.2;
    const h = fh * floors;
    const y1 = y0 + d, x1 = x0 + w;
    const rh = o.roof === "gable" ? (o.rh ?? w * 0.42) : 0;
    const ov = 0.018;
    // its outline on screen hides what is behind
    if (rh > 0) this.clear([[x0, y1, 0], [x1, y1, 0], [x1, y0, 0], [x1 + ov, y0 - ov, h], [x0 + w / 2, y0 - ov, h + rh], [x0 + w / 2, y1 + ov, h + rh], [x0 - ov, y1 + ov, h]]);
    else this.clear([[x0, y1, 0], [x1, y1, 0], [x1, y0, 0], [x1, y0, h], [x0, y0, h], [x0, y1, h]]);
    // walls: the side darker, the front light, both darker near the ground
    this.shade([x1, y0, 0], [0, d, 0], [0, 0, h], 0.7, 0.75, k.soft, 0.5, 0.26);
    this.shade([x0, y1, 0], [w, 0, 0], [0, 0, h], 0.72, 0.7, k.soft, 0.2, 0.06);
    const e = (p: V3, q: V3, a = 0.78) => this.line(p, q, 0.42, 0.7, a, k.ink);
    e([x0, y1, 0], [x0, y1, h]);
    e([x1, y1, 0], [x1, y1, h]);
    e([x1, y0, 0], [x1, y0, h], 0.6);
    e([x0, y1, 0], [x1, y1, 0], 0.5);
    e([x1, y1, 0], [x1, y0, 0], 0.45);
    // floors: a faint band between them
    for (let f = 1; f < floors; f++) {
      this.line([x0, y1, f * fh], [x1, y1, f * fh], 0.6, 0.65, 0.4, k.ink);
      this.line([x1, y1, f * fh], [x1, y0, f * fh], 0.6, 0.65, 0.35, k.ink);
    }
    // windows: upper floors in a row, the side wall with one or two
    const cols = Math.max(1, Math.round(w / 0.11));
    const ww = (w / cols) * 0.56;
    for (let f = 1; f < floors; f++) {
      for (let c = 0; c < cols; c++) this.window([x0 + (w / cols) * (c + 0.22), y1, f * fh + fh * 0.28], "x", ww, fh * 0.5);
      for (let c = 0; c < Math.max(1, Math.round(d / 0.16)); c++) this.window([x1, y0 + 0.05 + c * 0.15, f * fh + fh * 0.28], "y", 0.07, fh * 0.5);
    }
    // the ground floor: an open door with the inside lit, a shop window beside it
    const dw = Math.min(0.1, w * 0.3), dh = fh * 0.78, dx = x0 + w * 0.16;
    const g = (s: number, t: number): V3 => [dx + dw * s, y1, dh * t];
    this.clear([g(0, 0), g(1, 0), g(1, 1), g(0, 1)]);
    this.face([dx, y1, 0], [dw, 0, 0], [0, 0, dh], 0.55, 0.85, 0.95, o.door ?? k.soft, () => this.rand() < 0.8);
    this.loop([g(0, 0), g(1, 0), g(1, 1), g(0, 1)], k.ink, 0.8, 0.4);
    // the door leaf, swung out toward the street: pale, outlined, hiding the wall behind it
    const leaf: V3[] = [[dx + dw, y1, 0], [dx + dw, y1 + dw * 0.75, 0], [dx + dw, y1 + dw * 0.75, dh], [dx + dw, y1, dh]];
    this.clear(leaf);
    this.face([dx + dw, y1, 0], [0, dw * 0.75, 0], [0, 0, dh], 0.9, 0.75, 0.35, k.soft, () => this.rand() < 0.25);
    this.loop(leaf, k.ink, 0.72, 0.42);
    if (w > 0.24) this.window([dx + dw + w * 0.12, y1, fh * 0.25], "x", Math.min(0.14, w - (dx - x0) - dw - w * 0.2), fh * 0.5);
    // a striped awning over the ground floor
    if (o.awning !== undefined) {
      const az = fh * 0.86, out = 0.075, drop = 0.045, n = Math.max(5, Math.round(w / 0.028));
      const A: V3[] = [[x0 + 0.01, y1, az], [x1 - 0.01, y1, az], [x1 - 0.01, y1 + out, az - drop], [x0 + 0.01, y1 + out, az - drop]];
      this.clear([A[0], A[1], A[2], [x1 - 0.01, y1 + out, az - drop - 0.025], [x0 + 0.01, y1 + out, az - drop - 0.025], A[3]]);
      for (let i = 0; i < n; i += 2) {
        const sx = x0 + 0.01 + ((w - 0.02) * i) / n, sw = (w - 0.02) / n;
        this.face([sx, y1, az], [sw, 0, 0], [0, out, -drop], 0.5, 0.85, 0.9, o.awning, () => this.rand() < 0.85);
        this.face([sx, y1 + out, az - drop], [sw, 0, 0], [0, 0, -0.025], 0.5, 0.85, 0.9, o.awning, () => this.rand() < 0.85);
      }
      this.loop(A, k.ink, 0.6, 0.45);
      this.line([x0 + 0.01, y1 + out, az - drop - 0.025], [x1 - 0.01, y1 + out, az - drop - 0.025], 0.45, 0.7, 0.6, k.ink);
    }
    if (o.roof === "gable") {
      // the slope toward the viewer's right, tiled in rows, then the gable end over the street
      const S: V3[] = [[x1 + ov, y1 + ov, h], [x1 + ov, y0 - ov, h], [x0 + w / 2, y0 - ov, h + rh], [x0 + w / 2, y1 + ov, h + rh]];
      this.clear(S);
      this.face(S[0], [0, -(d + 2 * ov), 0], [-(w / 2 + ov), 0, rh], 0.62, 0.8, 0.8, o.tone ?? k.soft, (s2, t) => this.rand() < 0.32 + 0.3 * (1 - t));
      for (let t = 0.2; t < 1; t += 0.2) this.line([x1 + ov - (w / 2 + ov) * t, y1 + ov, h + rh * t], [x1 + ov - (w / 2 + ov) * t, y0 - ov, h + rh * t], 0.5, 0.65, 0.45, k.ink);
      const G: V3[] = [[x0 - ov, y1 + ov, h], [x1 + ov, y1 + ov, h], [x0 + w / 2, y1 + ov, h + rh]];
      this.clear(G);
      this.face([x0, y1 + ov, h], [w, 0, 0], [-w / 2, 0, rh], 0.75, 0.75, 0.7, k.soft, (s2, t) => t <= s2 * 2 && t <= (1 - s2) * 2 && this.rand() < 0.22);
      this.loop(G, k.ink, 0.8, 0.42);
      this.line(S[1], S[2], 0.42, 0.7, 0.75, k.ink);
      this.line(S[2], S[3], 0.42, 0.7, 0.8, k.ink);
      this.line(S[0], S[1], 0.42, 0.7, 0.7, k.ink);
      if (o.chimney) {
        const cx = x0 + w * 0.7, cy = y0 + d * 0.25, cz = h + rh * (1 - (cx - (x0 + w / 2)) / (w / 2 + ov)) - 0.01;
        const cw = 0.045, ch = rh * 0.75;
        this.clear([[cx, cy + cw, cz], [cx + cw, cy + cw, cz], [cx + cw, cy, cz], [cx + cw, cy, cz + ch], [cx, cy, cz + ch], [cx, cy + cw, cz + ch]]);
        this.box(cx, cy, cw, cw, ch, k.soft, k.ink, cz);
      }
    } else {
      // flat: a light top and a parapet line
      this.face([x0, y0, h], [w, 0, 0], [0, d, 0], 0.95, 0.75, o.tone ? 0.8 : 0.35, o.tone ?? k.soft, () => this.rand() < (o.tone ? 0.5 : 0.22));
      this.loop([[x0, y0, h], [x1, y0, h], [x1, y1, h], [x0, y1, h]], k.ink, 0.75, 0.42);
      this.line([x0, y1, h - 0.02], [x1, y1, h - 0.02], 0.55, 0.65, 0.45, k.ink);
    }
  }

  /** a street tree: a dotted trunk and a round crown of dense stipple, hiding what is behind it */
  streetTree(x: number, y: number, h: number, R: number) {
    const [cx, cy] = this.at(x, y, h);
    this.dots = this.dots.filter((d) => Math.hypot(d.x - cx, d.y - cy) > R * 1.08);
    this.line([x, y, 0], [x, y, h - R * 0.6], 0.4, 0.75, 0.8, this.k.ink);
    const s = this.sp * 0.5;
    for (let Y = cy - R; Y <= cy + R; Y += s * 0.87) {
      for (let X = cx - R; X <= cx + R; X += s) {
        const px = X + (this.rand() - 0.5) * s * 0.6, py = Y + (this.rand() - 0.5) * s * 0.6;
        const dd = Math.hypot(px - cx, py - cy) / R;
        // a lumpy crown, darker toward the lower right
        const edge = 1 - 0.12 * Math.sin(Math.atan2(py - cy, px - cx) * 5 + x * 9);
        if (dd > edge) continue;
        const lit = 0.25 + 0.6 * Math.min(1, Math.max(0, ((px - cx) + (py - cy)) / (2 * R) + 0.5));
        if (this.rand() < lit) this.putScreen(px, py, 0.85, 0.8, this.k.soft);
      }
    }
  }

  /** a text label at plan (x, y, z) */
  label(x: number, y: number, z: number, zh: string, en: string, tone: Label["tone"], align: Label["align"] = "center") {
    const [X, Y] = this.at(x, y, z);
    this.labels.push({ x: X, y: Y, zh, en, tone, align });
    this.grow(X, Y);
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

/** a few low houses: built-up land, where people feel the heat. Cottages from the house kit,
 *  drawn back to front so each one's outline hides the one behind it; roofs alternate kraft and
 *  clay, every third with a chimney, the odd one two storeys. */
function houses(p: Pen, spots: [number, number][], scale = 1) {
  const k = p.k;
  const order = spots.map((s, i) => [s[0], s[1], i] as [number, number, number]).sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  for (const [x, y, i] of order) {
    const w = 0.15 * scale * (0.9 + 0.25 * p.rand()), d = 0.13 * scale * (0.9 + 0.25 * p.rand());
    const two = i % 4 === 3;
    p.house(x, y, w, d, two ? 2 : 1, { roof: "gable", tone: i % 2 ? k.clay : k.kraft, chimney: i % 3 === 0, floor: 0.1 * scale, rh: w * 0.5, door: i % 2 ? k.kraft : k.soft });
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
  houses(p, [[-1.2, 0.0], [-1.2, 0.25], [-1.2, 0.5], [-0.62, 0.62], [1.2, -0.9], [1.2, -0.45], [1.15, 0.3], [0.2, 0.75]]);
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
  houses(p, [[-0.2, -0.98], [0.08, -0.98], [0.36, -0.98], [-1.05, 0.12], [-1.05, 0.37], [-1.05, 0.62], [0.95, -0.3], [-0.1, 0.8]]);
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
 *  more. A street of houses under a heat shimmer, taller and hotter toward the middle, its people
 *  out in the heat (fanning themselves, under umbrellas, an old man with his stick, a pram). The
 *  farm sits at the street's far end, its cool reaching only the first house; its new place, a
 *  dotted plot across from the hottest blocks, would reach the whole middle of the street. */
function upaPeople(p: Pen) {
  const k = p.k;
  const S = 0.00082;
  p.ground(-0.2, 0.0, 1.6, 1.15);
  // the farm today, at the street's far end: crop rows, a greenhouse, the people who work it
  const FX = -1.72, FY = -0.62;
  p.rows(FX, FY, 0.5, 0.42, k.olive, 0.05);
  p.greenhouse(FX + 0.06, FY - 0.02, 0.22, 0.15);
  p.halo(FX, FY, 0.5, 0.42, 0.2, 0.5);
  p.who(FX + 0.34, FY + 0.24, 0, adults()[7], S, k.olive, 0.9, { shadow: 0.3 });
  p.who(FX + 0.2, FY + 0.33, 0, adults()[38], S, k.olive, 0.9, { mirror: true, shadow: 0.3 });
  // the street's buildings, back to front; inside, the first is cool (sky), the rest warm
  const Y0 = -0.6, D = 0.34;
  const row: [number, number, number, "gable" | "flat", boolean, number | undefined, number][] = [
    [-1.1, 0.34, 1, "gable", true, undefined, k.sky],
    [-0.72, 0.36, 1, "gable", false, k.sky, k.kraft],
    [-0.32, 0.38, 2, "flat", false, k.clay, k.kraft],
    [0.1, 0.42, 3, "flat", false, undefined, k.clay],
    [0.56, 0.36, 2, "gable", false, k.olive, k.clay],
    [0.96, 0.32, 1, "gable", true, undefined, k.kraft],
  ];
  for (const [x, w, fl, roof, chim, awn, door] of row) p.house(x, Y0, w, D, fl, { roof, chimney: chim, awning: awn, door });
  p.shimmer(-0.3, Y0, 0.9, D, 0.95, k.clay, 9);
  // the road: kerbs and a dashed middle line
  p.line([-1.25, -0.12, 0], [1.35, -0.12, 0], 0.7, 0.7, 0.55, k.soft);
  p.line([-1.25, 0.2, 0], [1.35, 0.2, 0], 0.7, 0.7, 0.55, k.soft);
  for (let x = -1.2; x < 1.3; x += 0.15) p.line([x, 0.04, 0], [x + 0.07, 0.04, 0], 0.55, 0.7, 0.5, k.soft);
  // the farm's new place, across from the hottest blocks: a dotted plot, its reach drawn strong
  p.outline(-0.25, 0.36, 0.5, 0.34, k.clay, 0.75);
  p.halo(-0.25, 0.36, 0.5, 0.34, 0.32, 0.85);
  // people out in the heat, on the pavement and at the doors, back to front
  const folk: [number, number, number, boolean][] = [
    [-1.0, -0.19, 9, false], [-0.58, -0.17, 6, true], [-0.23, -0.2, 12, false], [0.03, -0.16, 2, true], [0.2, -0.21, 0, false],
    [0.64, -0.18, 1, true], [1.05, -0.17, 13, false], [-0.8, 0.1, 25, false], [-0.38, 0.12, 36, true], [0.36, 0.11, 28, false], [0.86, 0.1, 22, true],
  ];
  folk.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  folk.forEach(([x, y, i, m], n) => p.who(x, y, 0, adults()[i], S, n % 5 === 2 ? k.clay : k.ink, 0.85, { mirror: m, shadow: 0.35 }));
  // trees along the near kerb
  for (const x of [-1.0, 0.62, 1.22]) p.streetTree(x, 0.3, 0.32, 0.085);
  p.label(-1.47, -0.62, 0.36, "眼下：1.63% 的居民受益", "Now: 1.63% of residents cooled", "olive");
  p.label(0.36, 0.72, 0, "挪到热点旁：降温 ×1.41", "Beside the hot spots: ×1.41", "clay", "left");
}

// --------------------------------------------------------------------------- the population study

/** Finding 01. The province's people, 2025 to 2030: its fourteen cities as two rows of
 *  buildings along two streets, one building a city, a floor for about every two million
 *  residents (Shenyang five, Benxi one), in order of how they fare: Dalian, the one that grows,
 *  first; Benxi, which loses most, last. Doors and roofs carry the change: olive where the city
 *  grows, kraft where it loses under 5%, clay where it loses more. In the streets, the people who
 *  are there: mostly older, a pram and a child on a hip for the births. Baseline, three-scenario
 *  tables of 2026-11-03. */
const CITIES: [string, string, number, number][] = [
  ["大连", "Dalian", 7.58, 0.95], ["沈阳", "Shenyang", 9.25, -0.44], ["盘锦", "Panjin", 1.37, -2.53], ["营口", "Yingkou", 2.22, -5.85],
  ["锦州", "Jinzhou", 2.57, -6.12], ["鞍山", "Anshan", 3.16, -6.13], ["朝阳", "Chaoyang", 2.73, -6.13], ["葫芦岛", "Huludao", 2.29, -6.67],
  ["丹东", "Dandong", 2.04, -7.83], ["辽阳", "Liaoyang", 1.49, -8.57], ["阜新", "Fuxin", 1.52, -8.59], ["抚顺", "Fushun", 1.69, -8.6],
  ["铁岭", "Tieling", 2.19, -9.16], ["本溪", "Benxi", 1.21, -10.44],
];
function lnTowns(p: Pen) {
  const k = p.k;
  const S = 0.00078;
  p.ground(0, -0.25, 1.75, 1.2);
  const W = 0.3, G = 0.035, D = 0.28;
  const rowY = [-1.14, -0.08];
  const people: [number, number, number, boolean][] = [];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 7; c++) {
      const [zh, en, pop, ch] = CITIES[r * 7 + c];
      const x = -1.2 + c * (W + G), y = rowY[r];
      const floors = Math.max(1, Math.min(5, 1 + Math.round((pop - 1.2) / 2)));
      const tone = ch > 0 ? k.olive : ch > -5 ? k.kraft : k.clay;
      p.house(x, y, W, D, floors, { roof: floors > 2 ? "flat" : "gable", door: tone, tone: floors > 2 ? undefined : tone, chimney: floors <= 2 && c % 3 === 1, floor: 0.16 });
      if (r * 7 + c === 0) p.label(x + W / 2, y, floors * 0.16 + 0.12, `${zh} +0.9%`, `${en} +0.9%`, "olive");
      if (r * 7 + c === 13) p.label(x + W / 2, y, floors * 0.16 + 0.34, `${zh} −10.4%`, `${en} −10.4%`, "clay");
    }
    // the street in front of the row: a kerb and the people on it
    const sy = rowY[r] + D;
    p.line([-1.25, sy + 0.34, 0], [1.25, sy + 0.34, 0], 0.7, 0.7, 0.5, k.soft);
    const folk = r === 0 ? [[2, false], [23, true], [25, false], [33, false], [9, true], [19, false]] : [[35, false], [29, true], [3, false], [16, true], [2, true], [36, false], [22, false]];
    folk.forEach(([i, m], n) => people.push([-1.12 + n * (2.3 / folk.length) + (r ? 0.05 : 0), sy + 0.1 + (n % 2) * 0.09, i as number, m as boolean]));
    // draw this street's people before the next row, back to front
    people.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
    for (const [px, py, i, m] of people) p.who(px, py, 0, adults()[i], S, k.ink, 0.84, { mirror: m, shadow: 0.35 });
    people.length = 0;
  }
  p.label(0.2, 0.85, 0, "全省 4131 万 → 3962 万（−4.1%）", "Province 41.3M → 39.6M (−4.1%)");
}

/** Finding 02. A classroom of nine desks; by 2030 three of them, a third, stand empty (the
 *  province's primary-age population falls 34.8%). Seen close: the teacher at the board, the
 *  pupils at their desks turned toward her, the empty desks with their chairs pushed in. */
function lnClassroom(p: Pen) {
  const k = p.k;
  const S = 0.0017; // scene units per cm, a little generous so the children read
  // floor and the two back walls
  p.bg = true;
  p.field(-0.6, -0.56, 1.34, 1.12, 0, 1.7, 0.8, 0.3, k.soft);
  p.bg = false;
  p.face([-0.6, -0.56, 0], [0, 1.12, 0], [0, 0, 0.42], 1.9, 0.8, 0.26, k.soft);
  p.face([-0.6, -0.56, 0], [1.34, 0, 0], [0, 0, 0.42], 1.9, 0.8, 0.26, k.soft);
  // the blackboard on the left wall, two windows on the back wall, light falling in
  p.face([-0.6, -0.36, 0.14], [0, 0.72, 0], [0, 0, 0.2], 0.7, 0.85, 0.72, k.ink);
  for (let i = 0; i < 2; i++) {
    const x = -0.3 + i * 0.46;
    const e = (a: V3, b: V3) => p.line(a, b, 0.5, 0.8, 0.85, k.sky);
    e([x, -0.56, 0.14], [x + 0.3, -0.56, 0.14]);
    e([x + 0.3, -0.56, 0.14], [x + 0.3, -0.56, 0.38]);
    e([x + 0.3, -0.56, 0.38], [x, -0.56, 0.38]);
    e([x, -0.56, 0.38], [x, -0.56, 0.14]);
    e([x + 0.15, -0.56, 0.14], [x + 0.15, -0.56, 0.38]);
    p.face([x, -0.56, 0.14], [0.3, 0, 0], [0, 0, 0.24], 1.5, 0.75, 0.3, k.sky);
  }
  p.label(-0.6, -0.56, 0.52, "2025 → 2030：−34.8%", "2025 → 2030: −34.8%", "clay");
  // the teacher by the board, facing the room
  p.who(-0.44, 0.1, 0, adults()[34], S * 1.15, k.ink, 0.82, { shadow: 0.4 });
  // 3 rows of 3 desks; the three empty ones toward the back and the side
  const empty = new Set([2, 5, 6]);
  const pupils = [1, 4, 2, 0, 21, 20, 3, 22, 5];
  const cm = [129, 140, 134, 129, 146, 140, 152, 152, 129];
  let n = 0;
  // back to front (plan x + y rising toward the viewer), so nearer things hide farther ones
  const seats = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) seats.push({ r, c, x: -0.2 + r * 0.29, y: -0.4 + c * 0.31 });
  seats.sort((a, b) => a.x + a.y - (b.x + b.y));
  for (const { r, c, x, y } of seats) {
    const i = r * 3 + c;
    p.box(x, y, 0.13, 0.23, 0.085, k.soft, k.soft);
    if (empty.has(i)) {
      // the chair pushed in under the desk
      p.box(x + 0.1, y + 0.07, 0.07, 0.09, 0.05, k.soft, k.soft);
      continue;
    }
    p.box(x + 0.19, y + 0.07, 0.07, 0.09, 0.05, k.soft, k.soft);
    const kid = kids()[pupils[i]];
    // sat on the chair: the hips at the seat, the legs hidden; drawn larger than life so the
    // children, not the furniture, carry the picture
    const P = S * 1.35;
    const tall = (cm[i] / kid.body) * P;
    const c0 = n === 2 ? k.clay : n === 4 ? k.sky : k.ink;
    n++;
    p.who(x + 0.23, y + 0.12, 0.05 - tall * kid.body * 0.48, kid, P, c0, c0 === k.ink ? 0.8 : 0.92, { mirror: true, top: 1 - kid.body * 0.48, shadow: 0, cm: cm[i] });
  }
}

/** Finding 03. The children who will be at school in 2030 are already born: thirteen of them, one
 *  for each birth year from 2012 to 2024, queue to the school gate, each as tall as a child of
 *  that age in 2025. The oldest is going in; the youngest are still carried or led by the hand. */
function lnCohorts(p: Pen) {
  const k = p.k;
  const S = 0.0021;
  p.ground(0.1, 0.0, 1.2, 1.25);
  // the school: a long block, its front with rows of windows and the door facing the queue
  const X0 = -0.2, Y0 = -1.3, W = 1.05, D = 0.42, H = 0.46;
  p.house(X0, Y0, W, D, 2, { roof: "flat", floor: H / 2, door: k.olive });
  const door: [number, number] = [X0 + W * 0.16 + 0.05, Y0 + D + 0.06];
  p.line([X0 - 0.12, Y0 + D + 0.1, 0], [X0 - 0.12, Y0 + D + 0.1, 0.8], 0.45, 0.75, 0.85, k.ink);
  p.face([X0 - 0.12, Y0 + D + 0.1, 0.66], [0.17, 0, 0], [0, 0, 0.12], 0.5, 0.85, 0.92, k.clay);
  p.label(X0 + W * 0.7, Y0, H + 0.2, "三种情景相差不到 2%", "Scenarios differ by under 2%", "clay");
  // the path to the door, from the front of the picture
  const lane = curve([-0.15, 1.05], [-0.45, 0.1], door, 12);
  p.path(curve([-0.12, 1.25], [-0.45, 0.1], door, 44), k.soft, 0.5, 1.0);
  p.label(0.2, 1.2, 0.0, "2012—2024 年出生", "Born 2012–2024", undefined, "left");
  // thirteen birth years: 2012 (13 in 2025) at the gate, 2024 (1) at the end, carried
  const who: [Kid, number][] = [
    [kids()[32], 158], [kids()[21], 152], [kids()[20], 146], [kids()[0], 140], [kids()[5], 134], [kids()[31], 129], [kids()[24], 123],
    [kids()[33], 117], [kids()[30], 110], [kids()[19], 104], [kids()[6], 96], [kids()[7], 0], [adults()[3], 0],
  ];
  // back to front: the gate end is farthest from the viewer
  for (let n = 0; n < 13; n++) {
    const [x, y] = lane[12 - n];
    const [f, cm] = who[n];
    p.who(x, y, 0, f, S, n === 0 ? k.clay : k.ink, n === 0 ? 0.92 : 0.82, cm ? { cm } : {});
  }
}

/** Finding 04. Migration moves children between schools without changing how many there are:
 *  families with their bags on the roads from three county towns (clay roofs) to the city's
 *  school (olive roof), a child or two with each. */
function lnMigration(p: Pen) {
  const k = p.k;
  const S = 0.0016;
  p.ground(0, 0, 1.35, 1.2);
  // the city school, large, at the back
  const cx = -0.55, cy = -0.8;
  p.house(cx, cy, 0.7, 0.42, 2, { roof: "gable", tone: k.olive, door: k.olive, floor: 0.18, rh: 0.16 });
  p.label(cx + 0.35, cy, 0.62, "城区学校", "City-district school", "olive");
  // three county schools, small, toward the front
  const county: [number, number][] = [[0.75, -0.35], [0.85, 0.45], [-0.05, 0.75]];
  for (const [x, y] of county) p.house(x, y, 0.26, 0.2, 1, { roof: "gable", tone: k.clay, door: k.clay, floor: 0.15 });
  p.label(1.12, 0.66, 0.05, "县里的学校", "County schools", "clay", "left");
  // the families on the roads
  const groups: Kid[][] = [
    [adults()[39], kids()[21]],
    [adults()[20], adults()[22]],
    [adults()[3], kids()[0], kids()[20]],
  ];
  county.forEach(([x, y], i) => {
    const way = curve([x - 0.02, y + 0.06], [(x + cx) / 2 + 0.25, (y + cy) / 2 + 0.3], [cx + 0.52, cy + 0.5], 24);
    p.path(way, k.soft, 0.5, 1.15);
    const g = groups[i];
    // back to front along the road (toward the city is away from the viewer)
    g.map((f, j) => ({ f, t: 0.42 + j * 0.12 }))
      .reverse()
      .forEach(({ f, t }, j) => {
        const q = Math.round((1 - t) * 24);
        const [px, py] = way[q];
        const [qx, qy] = way[Math.min(24, q + 1)];
        // facing the way they go, toward the city
        const left = p.at(qx, qy)[0] < p.at(px, py)[0];
        p.who(px, py, 0, f, S, (i + j) % 3 === 1 ? k.sky : k.ink, 0.84, { mirror: left });
      });
  });
}

/** Finding 05. One number, four versions: four drafts fanned on a desk, oldest at the back, each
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

// ----------------------------------------------------------------------------- shared props

/** a triangle in space, stippled at a density (0..1) */
function tri(p: Pen, A: V3, B: V3, C: V3, c: number, dens: number, a = 0.8) {
  const u: V3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  const v: V3 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
  p.face(A, u, v, 0.8, 0.8, a, c, (s, t) => s + t <= 1 && p.rand() < dens);
}

/** a mountain range: a ridge of peaks running along x at plan y = cy, its slopes falling d toward
 *  the viewer to the ground. Slopes facing right are lit (sparse), those facing left in shade
 *  (dense); gullies run down them, the stipple thins toward the foot, and the whole hides what
 *  is behind it. peaks: [x, height], left to right. */
function range(p: Pen, x0: number, x1: number, cy: number, d: number, peaks: [number, number][], c = p.k.soft) {
  const R: [number, number][] = [[x0, 0], ...peaks, [x1, 0]];
  p.clear([...R.map(([x, h]) => [x, cy, h] as V3), [x1, cy + d, 0], [x0, cy + d, 0]]);
  for (let i = 1; i < R.length; i++) {
    const [xa, ha] = R[i - 1], [xb, hb] = R[i];
    const lit = hb < ha;
    const [Xa, Ya] = p.at(xa, cy, ha), [Xb, Yb] = p.at(xb, cy, hb);
    const ns = Math.max(2, Math.round(Math.hypot(Xb - Xa, Yb - Ya) / (p.sp * 0.75)));
    for (let a = 0; a < ns; a++) {
      const s = (a + p.rand()) / ns;
      const x = xa + (xb - xa) * s, h = ha + (hb - ha) * s;
      const fall = Math.hypot(d * COS, d * 0.5 + h);
      const nt = Math.max(2, Math.round(fall / (p.sp * 0.75)));
      const gully = 0.55 + 0.45 * Math.sin(x * 38 + Math.sin(x * 11) * 2);
      for (let b = 0; b < nt; b++) {
        const t = (b + p.rand()) / nt;
        const q = (lit ? 0.22 : 0.62) * gully * (1 - 0.75 * t);
        if (p.rand() < q) p.put(x, cy + d * t, h * (1 - t), 0.8, 0.85, c);
      }
    }
  }
  for (let i = 1; i < R.length - 1; i++) p.line([R[i - 1][0], cy, R[i - 1][1]], [R[i][0], cy, R[i][1]], 0.5, 0.75, 0.75, p.k.ink);
  p.line([R[R.length - 2][0], cy, R[R.length - 2][1]], [x1, cy, 0], 0.5, 0.75, 0.75, p.k.ink);
}

/** water along a curve in plan, hw wide each side */
function band(p: Pen, pts: [number, number][], hw: number, c = p.k.sky, a = 0.8) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) [x0, y0, x1, y1] = [Math.min(x0, x - hw), Math.min(y0, y - hw), Math.max(x1, x + hw), Math.max(y1, y + hw)];
  const near = (x: number, y: number) => {
    let best = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    }
    return best;
  };
  p.field(x0, y0, x1 - x0, y1 - y0, 0, 1.05, 0.85, a, c, (x, y) => {
    const d = near(x, y) / hw;
    return d < 1 ? 0.55 + 0.45 * (1 - d) : 0;
  });
}

/** a dotted circle in the x–z plane (a wheel seen side on) or flat (plane "xy") */
function ring(p: Pen, cx: number, cy: number, cz: number, r: number, plane: "xz" | "xy", c: number, a = 0.85, fill = false) {
  const m = Math.max(10, Math.round((2 * Math.PI * r) / (p.sp * 0.5)));
  for (let i = 0; i < m; i++) {
    const t = (i / m) * Math.PI * 2;
    if (plane === "xz") p.put(cx + r * Math.cos(t), cy, cz + r * Math.sin(t), 0.8, a, c);
    else p.put(cx + r * Math.cos(t), cy + r * Math.sin(t), cz, 0.8, a, c);
  }
  if (fill) for (let q = 0; q < m * 1.5; q++) {
    const t = p.rand() * Math.PI * 2, rr = r * Math.sqrt(p.rand()) * 0.8;
    if (plane === "xz") p.put(cx + rr * Math.cos(t), cy, cz + rr * Math.sin(t), 0.75, a * 0.8, c);
  }
}

/** clear what lies behind a box's silhouette */
function hide(p: Pen, x0: number, y0: number, w: number, d: number, h: number, z0 = 0) {
  const x1 = x0 + w, y1 = y0 + d, z1 = z0 + h;
  p.clear([[x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z1]]);
}

/** a tractor heading along +x: body, cab, big rear wheels, small front ones */
function tractor(p: Pen, x: number, y: number, tone = p.k.clay) {
  const k = p.k;
  hide(p, x + 0.08, y, 0.17, 0.11, 0.13);
  hide(p, x, y + 0.01, 0.09, 0.09, 0.17);
  p.box(x + 0.08, y, 0.17, 0.11, 0.09, tone, k.ink, 0.04);
  p.box(x, y + 0.01, 0.09, 0.09, 0.11, k.soft, k.ink, 0.06);
  ring(p, x + 0.03, y + 0.12, 0.06, 0.06, "xz", k.ink, 0.9, true);
  ring(p, x + 0.21, y + 0.12, 0.035, 0.035, "xz", k.ink, 0.9, true);
}

/** a crop-spraying drone at height z, its four rotors, and spray falling to the crop */
function drone(p: Pen, x: number, y: number, z: number) {
  const k = p.k;
  for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    p.line([x, y, z], [x + dx * 0.07, y + dy * 0.07, z], 0.4, 0.8, 0.9, k.ink);
    ring(p, x + dx * 0.07, y + dy * 0.07, z + 0.01, 0.035, "xy", k.ink, 0.7);
  }
  p.box(x - 0.025, y - 0.025, 0.05, 0.05, 0.03, k.soft, k.ink, z - 0.02);
  for (let i = 0; i < 9; i++) {
    const sx = x + (p.rand() - 0.5) * 0.14, sy = y + (p.rand() - 0.5) * 0.14;
    for (let zz = z - 0.04; zz > 0.03; zz -= p.sp * 1.2) p.put(sx + (z - zz) * 0.08, sy, zz, 0.7, 0.55 * (zz / z) + 0.15, k.sky);
  }
}

/** a post with a small solar panel and a sensor box: field monitoring */
function sensor(p: Pen, x: number, y: number) {
  const k = p.k;
  p.line([x, y, 0], [x, y, 0.22], 0.4, 0.75, 0.85, k.ink);
  p.face([x - 0.04, y, 0.22], [0.08, 0, 0], [0, -0.04, 0.04], 0.5, 0.8, 0.9, k.sky);
  p.box(x - 0.012, y - 0.012, 0.024, 0.024, 0.03, k.soft, k.ink, 0.12);
}

/** a signboard on two posts, its face toward +y */
function board(p: Pen, x: number, y: number, w: number, h: number, z0: number, c: number) {
  const k = p.k;
  p.clear([[x, y, 0], [x + w, y, 0], [x + w, y, z0 + h], [x, y, z0 + h]]);
  p.line([x + 0.02, y, 0], [x + 0.02, y, z0], 0.4, 0.75, 0.85, k.ink);
  p.line([x + w - 0.02, y, 0], [x + w - 0.02, y, z0], 0.4, 0.75, 0.85, k.ink);
  p.face([x, y, z0], [w, 0, 0], [0, 0, h], 0.6, 0.8, 0.85, c, () => p.rand() < 0.7);
  p.loop([[x, y, z0], [x + w, y, z0], [x + w, y, z0 + h], [x, y, z0 + h]], k.ink, 0.8, 0.45);
}

/** a tower crane: a lattice mast, a jib along x, a counter-jib, a hook on its cable */
function crane(p: Pen, x: number, y: number, h: number, jib: number, c = p.k.clay) {
  const k = p.k;
  const m = 0.025;
  for (const [dx, dy] of [[0, 0], [m, 0], [0, m], [m, m]]) p.line([x + dx, y + dy, 0], [x + dx, y + dy, h], 0.45, 0.75, 0.85, c);
  for (let z = 0.06; z < h; z += 0.06) p.line([x, y + m, z], [x + m, y + m, z + 0.05], 0.6, 0.7, 0.6, c);
  p.line([x - jib * 0.3, y, h], [x + jib, y, h], 0.4, 0.8, 0.9, c);
  p.line([x - jib * 0.3, y, h + 0.012], [x + jib, y, h + 0.012], 0.6, 0.7, 0.6, c);
  p.line([x, y, h + 0.12], [x + jib * 0.9, y, h], 0.6, 0.7, 0.6, c);
  p.line([x, y, h + 0.12], [x - jib * 0.3, y, h], 0.6, 0.7, 0.6, c);
  p.box(x - jib * 0.3, y - 0.02, 0.06, 0.04, 0.04, k.soft, k.ink, h - 0.04);
  const hx = x + jib * 0.62;
  p.line([hx, y, h], [hx, y, h * 0.42], 0.5, 0.7, 0.7, k.ink);
  p.box(hx - 0.03, y - 0.03, 0.06, 0.06, 0.035, k.kraft, k.ink, h * 0.42 - 0.04);
}

/** a building going up: floor slabs and columns, no walls yet */
function frame(p: Pen, x0: number, y0: number, w: number, d: number, floors: number, fh: number) {
  const k = p.k;
  for (let f = 0; f <= floors; f++) p.loop([[x0, y0, f * fh], [x0 + w, y0, f * fh], [x0 + w, y0 + d, f * fh], [x0, y0 + d, f * fh]], k.ink, 0.7, 0.45);
  for (const [cx, cy] of [[x0, y0 + d], [x0 + w, y0 + d], [x0 + w, y0], [x0 + w / 2, y0 + d]]) p.line([cx, cy, 0], [cx, cy, floors * fh], 0.45, 0.75, 0.75, k.ink);
}

/** smoke from a chimney top, puffs drifting up and to the left */
function smoke(p: Pen, x: number, y: number, z: number) {
  for (let i = 0; i < 5; i++) {
    const r = 0.03 + i * 0.012;
    const cx = x - i * 0.035, cz = z + 0.05 + i * 0.07;
    for (let q = 0; q < 26 + i * 6; q++) {
      const t = p.rand() * Math.PI * 2, rr = r * Math.sqrt(p.rand());
      p.put(cx + rr * Math.cos(t), y, cz + rr * Math.sin(t), 0.75, 0.5 - i * 0.07, p.k.soft);
    }
  }
}

/** a street lamp, lit */
function lamp(p: Pen, x: number, y: number, h = 0.3) {
  const k = p.k;
  p.line([x, y, 0], [x, y, h], 0.4, 0.75, 0.85, k.ink);
  p.line([x, y, h], [x + 0.05, y, h], 0.4, 0.75, 0.85, k.ink);
  for (let q = 0; q < 40; q++) {
    const t = p.rand() * Math.PI * 2, rr = 0.03 * Math.sqrt(p.rand());
    p.put(x + 0.05 + rr * Math.cos(t), y, h - 0.02 + rr * Math.sin(t), 0.8, 0.9, k.kraft);
  }
}

/** a flag on a pole at the given corner */
function flag(p: Pen, x: number, y: number, h: number, c: number) {
  p.line([x, y, 0], [x, y, h], 0.45, 0.75, 0.85, p.k.ink);
  p.face([x, y, h - 0.1], [0.13, 0, 0], [0, 0, 0.09], 0.5, 0.85, 0.92, c);
}

// ----------------------------------------------------------------------------- the smallholder study

/** Finding 01. The supply side: a black-soil field run by machines and data, a drone spraying, a
 *  driverless tractor, sensors on posts and arcs of data to a control house; at the field's edge,
 *  small, the farmers whose field it is, watching. */
function shSupply(p: Pen) {
  const k = p.k;
  const S = 0.0016;
  p.ground(-0.2, -0.2, 1.4, 1.35);
  const F = { x: -1.05, y: -1.05, w: 1.45, d: 1.45 };
  // black soil: a sparse dark stipple, furrows, and young maize in tufts on the near half
  p.field(F.x, F.y, F.w, F.d, 0, 2.4, 0.75, 0.3, k.ink);
  for (let y = F.y + 0.035; y < F.y + F.d; y += 0.07) {
    p.line([F.x, y, 0], [F.x + F.w, y, 0], 0.9, 0.75, 0.42, k.ink);
    if (y > F.y + F.d * 0.45) for (let x = F.x + 0.03; x < F.x + F.w; x += 0.055) {
      p.line([x, y, 0], [x - 0.012, y, 0.045], 0.45, 0.8, 0.95, k.olive);
      p.line([x, y, 0], [x + 0.012, y, 0.04], 0.45, 0.8, 0.95, k.olive);
    }
  }
  p.outline(F.x, F.y, F.w, F.d, k.soft, 0.7);
  // the control house beyond the field, with its mast; sensors on posts; arcs of data to the mast
  p.house(0.62, -1.0, 0.3, 0.26, 1, { roof: "flat", floor: 0.15, door: k.sky });
  const mast: V3 = [0.84, -0.9, 0.55];
  p.line([0.84, -0.9, 0.15], mast, 0.4, 0.75, 0.85, k.ink);
  const arc = (a: V3, b: V3, lift: number) => {
    const m = 20;
    for (let i = 0; i < m; i += 1) {
      const P = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + lift * 4 * t * (1 - t)];
      p.line(P(i / m), P((i + 0.55) / m), 0.6, 0.75, 0.75, k.sky);
    }
  };
  const sensors: [number, number][] = [[-0.92, -0.92], [0.25, -0.95], [-0.95, 0.25], [0.28, 0.1]];
  for (const [x, y] of sensors) {
    sensor(p, x, y);
    arc([x, y, 0.24], mast, 0.3);
  }
  // the machines: a driverless tractor drawing a seeder along the rows, a drone spraying
  p.box(-0.6, -0.27, 0.09, 0.18, 0.05, k.soft, k.ink);
  p.line([-0.51, -0.18, 0.03], [-0.4, -0.18, 0.03], 0.5, 0.8, 0.85, k.ink);
  tractor(p, -0.4, -0.26);
  drone(p, -0.25, -0.78, 0.8);
  drone(p, 0.05, 0.05, 0.62);
  arc([-0.25, -0.78, 0.82], mast, 0.15);
  // the farmers at the edge of their own field, looking on
  const folk: [number, number, number, boolean][] = [[-0.75, 0.62, 19, false], [-0.48, 0.66, 30, true], [-0.18, 0.6, 7, true]];
  for (const [x, y, i, m] of folk) p.who(x, y, 0, adults()[i], S, k.ink, 0.88, { mirror: m });
  p.label(0.78, -1.0, 0.72, "智能农机 · 传感器 · 数据流", "Smart machines · sensors · data", "sky");
  p.label(-0.1, 0.72, 0.0, "小农户在地头", "The smallholders, at the edge", undefined, "left");
}

/** Finding 02. Digital literacy divides: a village under its mobile mast, the young at its foot on
 *  their phones (olive), the old on the bench across the lane, the signal passing over them. */
function shLiteracy(p: Pen) {
  const k = p.k;
  const S = 0.002;
  p.ground(0, 0, 1.35, 1.2);
  // a village square: houses along the back and down the right, the mast at the back left
  const back: [number, number, number][] = [[-0.85, -1.0, 0], [-0.42, -1.0, 1], [0.01, -1.0, 2], [0.44, -1.0, 3]];
  for (const [x, y, i] of back) p.house(x, y, 0.36, 0.3, i === 1 ? 2 : 1, { roof: "gable", tone: i % 2 ? k.clay : k.kraft, chimney: i % 2 === 0, floor: 0.17, door: i % 2 ? k.kraft : k.soft });
  const side: [number, number, number][] = [[0.95, -0.55, 4], [0.95, -0.12, 5]];
  for (const [x, y, i] of side) p.house(x, y, 0.34, 0.3, 1, { roof: "gable", tone: i % 2 ? k.clay : k.kraft, floor: 0.17, door: k.kraft });
  const mx = -1.15, my = -0.55, mh = 1.05;
  for (const [dx, dy] of [[-0.05, -0.05], [0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]]) p.line([mx + dx, my + dy, 0], [mx + dx * 0.2, my + dy * 0.2, mh], 0.4, 0.75, 0.85, k.ink);
  for (let z = 0.1; z < mh; z += 0.1) {
    const q = 0.05 * (1 - (z / mh) * 0.8);
    p.line([mx - q, my + q, z], [mx + q, my + q, z + 0.08], 0.6, 0.7, 0.55, k.ink);
  }
  // the signal: arcs spreading from the top of the mast over the square
  for (let r = 1; r <= 4; r++) {
    const R = 0.16 * r, m = 22;
    for (let i = 0; i <= m; i++) {
      const t = -1.2 + (1.7 * i) / m;
      p.put(mx + R * Math.cos(t) * 1.1, my + R * Math.sin(t) * 0.25 + R * 0.6, mh - 0.04 - R * 0.15 + R * 0.35 * Math.sin(t + 0.6), 0.85, 0.85 - r * 0.13, k.sky);
    }
  }
  // the young near the mast, on their phones (olive); the old across the square on a bench and stools
  const young: [number, number, number, boolean][] = [[-0.85, 0.0, 1, false], [-0.6, -0.12, 28, false], [-0.42, 0.12, 26, true], [-0.72, 0.28, 31, false]];
  young.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  for (const [x, y, i, m] of young) p.who(x, y, 0, adults()[i], S, k.olive, 0.9, { mirror: m });
  p.who(-0.5, 0.36, 0, kids()[22], S, k.olive, 0.9, { cm: 128 });
  const old: [number, number, number, boolean][] = [[0.25, 0.3, 33, true], [0.55, 0.22, 2, true], [0.72, 0.45, 9, true], [0.38, 0.6, 11, true], [0.05, 0.62, 23, false]];
  old.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  for (const [x, y, i, m] of old) p.who(x, y, 0, adults()[i], S, k.ink, 0.82, { mirror: m });
  p.label(-0.7, 0.1, 0.82, "数字素养高：先接住红利", "Higher literacy: the gains arrive first", "olive");
  p.label(0.45, 0.45, 0.78, "数字素养低：红利绕过去", "Lower literacy: the gains pass by", undefined);
}

/** Finding 03. Not only money: a demonstration field of no-till maize under last year's straw, a
 *  tractor with a no-till seeder, a sign, and neighbours gathered at the edge round a trainer. */
function shAdoption(p: Pen) {
  const k = p.k;
  const S = 0.0014;
  p.ground(0, 0, 1.45, 1.25);
  const F = { x: -1.1, y: -1.0, w: 1.6, d: 1.05 };
  p.field(F.x, F.y, F.w, F.d, 0, 1.9, 0.75, 0.35, k.ink);
  // straw mulch: short slanted strokes between the rows
  for (let i = 0; i < 520; i++) {
    const x = F.x + p.rand() * F.w, y = F.y + p.rand() * F.d;
    const a = p.rand() * Math.PI;
    p.line([x, y, 0.004], [x + Math.cos(a) * 0.035, y + Math.sin(a) * 0.035, 0.004], 0.55, 0.75, 0.85, k.kraft);
  }
  for (let y = F.y + 0.05; y < F.y + F.d; y += 0.1) for (let x = F.x + 0.04; x < F.x + F.w * 0.62; x += 0.05) p.line([x, y, 0], [x, y, 0.04], 0.5, 0.8, 0.9, k.olive);
  p.outline(F.x, F.y, F.w, F.d, k.soft, 0.7);
  tractor(p, 0.05, -0.62, k.olive);
  p.box(-0.12, -0.66, 0.12, 0.2, 0.05, k.soft, k.ink);
  board(p, 0.25, 0.08, 0.34, 0.16, 0.12, k.kraft);
  // the neighbours at the edge, a trainer pointing at the field; one farmer crouched in the rows
  p.who(-0.5, -0.3, 0, adults()[38], S, k.ink, 0.84, { mirror: false });
  const folk: [number, number, number, boolean][] = [[-0.85, 0.3, 13, false], [-0.55, 0.38, 30, false], [-0.3, 0.3, 36, false], [-0.12, 0.46, 19, false], [0.12, 0.34, 34, true], [0.75, 0.45, 14, true]];
  folk.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  for (const [x, y, i, m] of folk) p.who(x, y, 0, adults()[i], S, i === 34 ? k.olive : k.ink, 0.86, { mirror: m });
  p.label(0.64, 0.08, 0.2, "示范田 · 秸秆覆盖免耕", "Demonstration field · no-till under straw", "kraft", "left");
  p.label(-0.5, 0.42, 0.68, "邻居、示范与培训", "Neighbours, demonstration, training", "olive");
}

/** Finding 04. A combination of measures: the village service station with its screen and
 *  awning, a class under the tree, a van of parcels, a cyclist bringing the post, and the
 *  question no one has yet answered: which of these works. */
function shMeasures(p: Pen) {
  const k = p.k;
  const S = 0.0015;
  p.ground(0, 0, 1.4, 1.2);
  // the station and its neighbours along the road
  p.house(-0.95, -0.95, 0.5, 0.32, 2, { roof: "flat", floor: 0.17, awning: k.olive, door: k.olive });
  p.house(-0.35, -0.95, 0.36, 0.3, 1, { roof: "gable", tone: k.kraft, chimney: true, floor: 0.17 });
  p.house(0.12, -0.95, 0.36, 0.3, 1, { roof: "gable", tone: k.clay, floor: 0.17, door: k.kraft });
  p.house(0.6, -0.95, 0.42, 0.3, 2, { roof: "flat", floor: 0.17, awning: k.sky, door: k.sky });
  // the road in front, and a class under the big tree beside it
  p.path([[-1.3, -0.4], [1.3, -0.4]], k.soft, 0.55);
  p.path([[-1.3, -0.15], [1.3, -0.15]], k.soft, 0.55);
  p.streetTree(-0.55, 0.35, 0.5, 0.17);
  board(p, -1.0, 0.18, 0.28, 0.17, 0.05, k.soft);
  p.who(-0.82, 0.38, 0, adults()[34], S, k.olive, 0.88, { mirror: false });
  const seated: [number, number][] = [[-0.45, 0.55], [-0.2, 0.5], [-0.3, 0.72], [-0.02, 0.66], [0.1, 0.5]];
  for (const [x, y] of seated) p.who(x, y, 0, adults()[11], S, k.ink, 0.82, { mirror: true });
  // on the road: parcels and the post
  p.who(0.55, -0.27, 0, adults()[10], S, k.ink, 0.84, { mirror: true });
  p.who(1.0, -0.25, 0, adults()[32], S, k.ink, 0.84, { mirror: true });
  p.who(0.3, -0.25, 0, adults()[27], S, k.ink, 0.84, { mirror: false });
  p.label(-0.7, -0.95, 0.62, "技术 · 培训 · 组织 · 政策", "Technology · training · organisation · policy", "kraft");
  p.label(0.45, 0.9, 0.0, "哪一项真起作用？", "Which of them works?", "clay");
}

// ----------------------------------------------------------------------------- the governance study

/** Finding 01. A century in one street: at the back a late-Qing ironworks with its stacks
 *  smoking; in the middle a village school of the 1930s, a teacher and her pupils; at the front a
 *  metro entrance under new towers and a crane. A dotted road joins them, oldest to newest. */
function gvEras(p: Pen) {
  const k = p.k;
  const S = 0.0013;
  p.ground(0, 0.1, 1.7, 1.0);
  // the road that joins the three, oldest at the back left, newest at the front right
  p.path([[-1.6, 0.42], [1.6, 0.42]], k.soft, 0.6);
  p.path([[-1.6, 0.72], [1.6, 0.72]], k.soft, 0.6);
  for (const [x, y] of [[-1.15, 0.57], [0.0, 0.57], [1.1, 0.57]] as [number, number][]) ring(p, x, y, 0.002, 0.035, "xy", k.ink, 0.8);
  // 1890s: the ironworks, its stacks behind the shed, smoking
  for (const x of [-1.45, -1.3, -1.15]) {
    p.box(x, -0.5, 0.05, 0.05, 0.6, k.kraft);
    smoke(p, x + 0.025, -0.48, 0.6);
  }
  p.box(-1.55, -0.38, 0.66, 0.32, 0.2, k.soft);
  p.roof(-1.55, -0.38, 0.66, 0.32, 0.2, 0.09, k.soft);
  p.who(-1.05, 0.15, 0, adults()[8], S, k.ink, 0.84, { mirror: false });
  p.label(-1.25, -0.5, 1.05, "1890 年代 · 督抚办厂", "1890s · a governor's ironworks", "kraft");
  // 1930s: the village school, the teacher and her pupils at its door
  p.house(-0.25, -0.3, 0.44, 0.28, 1, { roof: "gable", tone: k.kraft, floor: 0.17, door: k.kraft });
  flag(p, 0.26, 0.02, 0.42, k.clay);
  p.who(-0.18, 0.12, 0, adults()[34], S, k.ink, 0.86, { mirror: false });
  const pupils: [number, number, number][] = [[0.0, 0.16, 1], [0.14, 0.1, 2], [0.08, 0.3, 20], [0.26, 0.24, 3]];
  for (const [x, y, i] of pupils) p.who(x, y, 0, kids()[i], S, k.ink, 0.84, { mirror: true });
  p.label(-0.15, -0.3, 0.52, "1930 年代 · 乡村建设", "1930s · rural reconstruction", "olive");
  // 2010s: towers, a crane over them, the metro entrance and people coming up from it
  crane(p, 1.55, -0.75, 1.15, 0.42);
  p.house(0.7, -0.5, 0.34, 0.3, 5, { roof: "flat", floor: 0.15, door: k.sky });
  p.house(1.12, -0.42, 0.3, 0.3, 4, { roof: "flat", floor: 0.15 });
  p.box(0.82, 0.04, 0.3, 0.16, 0.08, k.sky);
  p.face([0.8, 0.02, 0.08], [0.34, 0, 0], [0, 0.2, 0.04], 0.5, 0.8, 0.8, k.ink, () => p.rand() < 0.45);
  const riders: [number, number, number, boolean][] = [[0.75, 0.5, 1, true], [1.05, 0.6, 5, true], [1.32, 0.5, 39, false], [0.5, 0.62, 26, false]];
  riders.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  for (const [x, y, i, m] of riders) p.who(x, y, 0, adults()[i], S, k.ink, 0.86, { mirror: m });
  p.label(1.05, -0.55, 1.28, "2010 年代 · 城市大建设", "2010s · building the city", "sky");
}

/** Finding 02. Wuhan: the river across the picture, the metro running under it (dashed, below
 *  the water), cranes and buildings going up on the far bank; on the near bank, the Saturday
 *  meeting: a long table, the departments round it. */
function gvCity(p: Pen) {
  const k = p.k;
  const S = 0.0012;
  p.ground(0, 0, 1.55, 1.3);
  const river = curve([-1.6, -0.25], [0.0, -0.05], [1.6, -0.35], 24);
  band(p, river, 0.2, k.sky, 0.55);
  // a bridge upstream: a deck on piers from bank to bank
  p.line([-0.95, 0.25, 0.12], [-0.95, -0.72, 0.12], 0.4, 0.8, 0.9, k.ink);
  p.line([-0.83, 0.25, 0.12], [-0.83, -0.72, 0.12], 0.4, 0.8, 0.9, k.ink);
  p.face([-0.95, -0.72, 0.12], [0.12, 0, 0], [0, 0.97, 0], 0.7, 0.8, 0.7, k.soft, () => p.rand() < 0.5);
  for (let y = -0.6; y < 0.2; y += 0.16) p.line([-0.89, y, 0], [-0.89, y, 0.12], 0.4, 0.8, 0.8, k.ink);
  // the tunnel under the river: a dashed line below the water, portals on both banks
  for (let t = 0; t < 1; t += 0.07) p.line([0.1, -0.75 + t * 1.15, -0.05], [0.1, -0.75 + (t + 0.04) * 1.15, -0.05], 0.4, 0.85, 0.95, k.ink);
  p.box(0.02, -0.82, 0.16, 0.1, 0.07, k.sky);
  p.box(0.06, 0.4, 0.16, 0.1, 0.07, k.sky);
  // the far bank: sites behind hoardings, frames going up, cranes over them
  p.outline(-1.25, -1.25, 0.5, 0.45, k.clay, 0.75);
  frame(p, -1.15, -1.15, 0.26, 0.24, 5, 0.13);
  p.outline(-0.55, -1.3, 0.45, 0.4, k.clay, 0.75);
  frame(p, -0.45, -1.2, 0.24, 0.22, 3, 0.13);
  p.house(0.4, -1.25, 0.3, 0.28, 6, { roof: "flat", floor: 0.13 });
  p.house(0.82, -1.1, 0.28, 0.26, 4, { roof: "flat", floor: 0.13, door: k.sky });
  crane(p, -0.95, -0.85, 1.1, 0.55);
  crane(p, -0.25, -0.88, 0.85, 0.45);
  crane(p, 1.25, -0.7, 0.95, 0.4);
  // the near bank: the Saturday meeting
  p.box(-0.55, 0.42, 0.62, 0.18, 0.08, k.kraft);
  const round: [number, number, number, boolean][] = [
    [-0.5, 0.33, 5, false], [-0.25, 0.32, 30, false], [0.0, 0.33, 24, true],
    [-0.78, 0.56, 34, false], [-0.45, 0.72, 17, true], [-0.15, 0.74, 21, true], [0.15, 0.66, 28, true],
  ];
  round.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  for (const [x, y, i, m] of round) p.who(x, y, 0, adults()[i], S, i === 34 ? k.clay : k.ink, 0.86, { mirror: m });
  p.label(-0.8, -1.3, 1.18, "2011 · 约 5,000 个工地", "2011 · about 5,000 sites", "clay");
  p.label(0.6, 0.1, -0.1, "2012 · 第一条过江地铁", "2012 · the first metro under the Yangtze", "sky", "left");
  p.label(-0.25, 0.85, 0.0, "每周六 · 协调会", "Every Saturday · the meeting", undefined);
}

/** Finding 03. Badong: mountains behind, the gorge's river bending in front, the county town on
 *  its near bank and a new road climbing in switchbacks to villages whose doors are lit. */
function gvCounty(p: Pen) {
  const k = p.k;
  const S = 0.0011;
  p.ground(0, 0.1, 1.6, 1.3);
  // two ranges, the far one higher
  range(p, -1.7, 1.6, -1.25, 0.6, [[-1.3, 0.55], [-0.95, 0.9], [-0.6, 0.62], [-0.2, 1.15], [0.25, 0.8], [0.6, 1.0], [1.05, 0.6], [1.35, 0.7]]);
  range(p, -1.5, 1.5, -0.75, 0.5, [[-1.15, 0.35], [-0.7, 0.5], [-0.35, 0.3], [0.1, 0.45], [0.55, 0.32], [0.95, 0.5], [1.25, 0.3]], k.soft);
  // villages at the foot of the hills, doors lit, the new road winding to each
  const villages: [number, number][] = [[-1.05, -0.2], [-0.25, -0.22], [0.75, -0.2]];
  for (const [x, y] of villages) p.house(x, y, 0.17, 0.13, 1, { roof: "gable", tone: k.clay, floor: 0.09, rh: 0.07, door: k.kraft });
  p.path(curve([-0.1, 0.32], [-0.9, 0.3], [-0.97, -0.05], 16), k.kraft, 0.95, 0.6);
  p.path(curve([-0.1, 0.32], [-0.4, 0.05], [-0.17, -0.07], 10), k.kraft, 0.9, 0.8);
  p.path(curve([0.35, 0.36], [0.95, 0.3], [0.83, -0.05], 12), k.kraft, 0.9, 0.8);
  // the county town, stacked on the river's far bank
  const town: [number, number, number][] = [[-0.62, 0.05, 3], [-0.28, 0.02, 4], [0.08, 0.06, 3], [0.42, 0.1, 2]];
  for (const [x, y, f] of town) p.house(x, y, 0.28, 0.22, f, { roof: "flat", floor: 0.12, door: k.clay });
  // the gorge's river bending in front
  band(p, curve([-1.7, 1.1], [0.0, 0.5], [1.7, 0.95], 26), 0.15, k.sky, 0.6);
  // the secretary walking the road with his bag; people at the village doors
  p.who(0.62, 0.42, 0, adults()[5], S, k.clay, 0.92, { mirror: true });
  p.who(-0.85, 0.0, 0, adults()[8], S * 0.85, k.ink, 0.82, { mirror: false });
  p.who(0.95, 0.02, 0, adults()[7], S * 0.85, k.ink, 0.82, { mirror: true });
  p.label(-0.2, -1.25, 1.32, "巴东 · 国家级贫困县", "Badong · a nationally designated poor county", undefined);
  p.label(0.95, 0.05, 0.3, "322 个村通水泥路", "Concrete roads to 322 villages", "kraft", "left");
}

/** Finding 04. After he leaves: a street of institutions, a court with columns, a hospital with
 *  its cross, a school with its flag, lamps lit; the townspeople stay; at the far end of the road
 *  one man walks away with his case. */
function gvRules(p: Pen) {
  const k = p.k;
  const S = 0.0014;
  p.ground(0, 0, 1.45, 1.25);
  // the road, receding to the back right
  p.path([[-1.3, 0.05], [1.35, 0.05]], k.soft, 0.6);
  p.path([[-1.3, 0.42], [1.35, 0.42]], k.soft, 0.6);
  for (let x = -1.2; x < 1.3; x += 0.16) p.line([x, 0.235, 0], [x + 0.07, 0.235, 0], 0.6, 0.8, 0.65, k.soft);
  // the court: columns under a pediment
  const cx = -1.1, cy = -0.55, cw = 0.5, cd = 0.32, ch = 0.32;
  p.house(cx, cy, cw, cd, 2, { roof: "flat", floor: ch / 2, door: k.kraft });
  p.clear([[cx, cy + cd + 0.07, 0], [cx + cw, cy + cd + 0.07, 0], [cx + cw, cy + cd + 0.07, ch + 0.12], [cx, cy + cd + 0.07, ch]]);
  for (let i = 0; i <= 5; i++) p.line([cx + 0.03 + (i * (cw - 0.06)) / 5, cy + cd + 0.06, 0], [cx + 0.03 + (i * (cw - 0.06)) / 5, cy + cd + 0.06, ch], 0.35, 0.8, 0.85, k.ink);
  tri(p, [cx - 0.01, cy + cd + 0.07, ch], [cx + cw + 0.01, cy + cd + 0.07, ch], [cx + cw / 2, cy + cd + 0.07, ch + 0.12], k.soft, 0.4, 0.9);
  p.loop([[cx - 0.01, cy + cd + 0.07, ch], [cx + cw + 0.01, cy + cd + 0.07, ch], [cx + cw / 2, cy + cd + 0.07, ch + 0.12]], k.ink, 0.85, 0.42);
  p.label(cx + cw / 2, cy, ch + 0.32, "判决书", "Court judgments", undefined);
  // the hospital, with a cross on its front
  const hx = -0.35, hy = -0.6, hw = 0.55;
  p.house(hx, hy, hw, 0.34, 3, { roof: "flat", floor: 0.15, door: k.sky });
  p.face([hx + hw * 0.62, hy + 0.341, 0.34], [0.1, 0, 0], [0, 0, 0.032], 0.4, 0.85, 0.95, k.clay);
  p.face([hx + hw * 0.62 + 0.034, hy + 0.341, 0.305], [0.032, 0, 0], [0, 0, 0.1], 0.4, 0.85, 0.95, k.clay);
  p.label(hx + hw / 2, hy, 0.62, "医保目录", "The insurance list", "clay");
  // the school, gabled, with its flag
  p.house(0.42, -0.55, 0.42, 0.3, 2, { roof: "gable", tone: k.olive, floor: 0.15, door: k.olive });
  flag(p, 0.92, -0.25, 0.5, k.clay);
  for (const x of [-0.75, -0.05, 0.62, 1.15]) lamp(p, x, -0.06);
  // the townspeople, staying
  const folk: [number, number, number, boolean][] = [[0.05, 0.55, 20, false], [0.4, 0.62, 35, false], [0.72, 0.55, 16, false], [1.05, 0.66, 25, true], [0.55, 0.85, 3, true]];
  folk.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
  for (const [x, y, i, m] of folk) p.who(x, y, 0, adults()[i], S, k.ink, 0.84, { mirror: m });
  // and the one who leaves, far down the road
  p.who(-1.2, 0.24, 0, adults()[39], S * 0.8, k.clay, 0.9, { mirror: true });
  p.label(-1.2, 0.24, 0.34, "人走以后", "After he leaves", "clay");
}

const SCENES: Record<string, (p: Pen) => void> = {
  "upa-farmland": upaFarmland,
  "upa-patch": upaPatch,
  "upa-climate": upaClimate,
  "upa-people": upaPeople,
  "ln-towns": lnTowns,
  "ln-classroom": lnClassroom,
  "ln-cohorts": lnCohorts,
  "ln-migration": lnMigration,
  "ln-versions": lnVersions,
  "sh-supply": shSupply,
  "sh-literacy": shLiteracy,
  "sh-adoption": shAdoption,
  "sh-measures": shMeasures,
  "gv-eras": gvEras,
  "gv-city": gvCity,
  "gv-county": gvCounty,
  "gv-rules": gvRules,
};

/** Draw a scene at the grain that fills about n dots. Returns dots in scene units (dust.ts fits
 *  them to the box) and the spacing used, or none for an unknown name. */
export function scene(name: string, n: number, k: Inks, seed: number): { dots: Dot[]; sp: number; labels: Label[]; core: number[] } {
  const draw = SCENES[name];
  if (!draw) return { dots: [], sp: 0, labels: [], core: [0, 0, 1, 1] };
  let sp = 0.035;
  let dots: Dot[] = [];
  let labels: Label[] = [];
  let core = [0, 0, 1, 1];
  for (let i = 0; i < 6; i++) {
    const pen = new Pen(sp, rng(seed), k);
    draw(pen);
    dots = pen.dots;
    labels = pen.labels;
    core = pen.core;
    const ratio = dots.length / (n * 0.94);
    if (Math.abs(ratio - 1) < 0.05) break;
    sp *= Math.sqrt(ratio);
  }
  // too many after all: thin at random, so every element thins alike
  if (dots.length > n) {
    const r = rng(seed + 1);
    dots = dots.filter(() => r() < n / dots.length);
  }
  return { dots, sp, labels, core };
}
