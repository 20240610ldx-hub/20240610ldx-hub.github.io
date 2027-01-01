/**
 * The water study's forms, all made here: boxes with chamfered edges, cylinders, turned profiles, tubes along a line,
 * ground from a height function. Y is up, units are whatever the set says (centimetres for the chip, metres outside).
 * A vertex is position, normal, colour (linear), material and one spare number (how far along a pipe, how hot).
 */
export type V3 = [number, number, number];
export const STRIDE = 11;

/** materials the shader knows */
export const M = { matte: 0, metal: 1, glass: 2, water: 3, glow: 4, ground: 5, die: 6, board: 7, concrete: 8, window: 9, paint: 10, sand: 11, snow: 12, foliage: 13, copper: 14, asphalt: 15, rock: 16, field: 17, gold: 18, plastic: 19, earth: 20, air: 21 } as const;

export const hex = (h: string): V3 => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return c.map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)) as V3;
};
export const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const crossv = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** value noise on the plane, 0..1 */
export function noise(x: number, y: number, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const h = (i: number, j: number) => {
    let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 1442695041)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
}
export function fbm(x: number, y: number, oct = 5, seed = 0) {
  let s = 0, a = 1, f = 1, n = 0;
  for (let k = 0; k < oct; k++) {
    s += a * noise(x * f, y * f, seed + k * 17);
    n += a;
    a *= 0.5;
    f *= 2.03;
  }
  return s / n;
}
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export class Geo {
  v: number[] = [];
  ix: number[] = [];
  n = 0;

  vert(p: V3, n: V3, c: V3, m: number, e = 0) {
    this.v.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], m, e);
    return this.n++;
  }
  tri(a: number, b: number, c: number) {
    this.ix.push(a, b, c);
  }
  quad(a: number, b: number, c: number, d: number) {
    this.ix.push(a, b, c, a, c, d);
  }
  /** a flat four-cornered face, corners counter-clockwise seen from outside */
  face(p: [V3, V3, V3, V3], c: V3, m: number, e = 0) {
    const n = norm(crossv(sub(p[1], p[0]), sub(p[2], p[0])));
    this.quad(this.vert(p[0], n, c, m, e), this.vert(p[1], n, c, m, e), this.vert(p[2], n, c, m, e), this.vert(p[3], n, c, m, e));
  }

  /** a box centred on `at`; `r` chamfers its twelve edges so they catch the light */
  box(at: V3, size: V3, col: V3, mat: number = M.matte, r = 0, e = 0) {
    const [hx, hy, hz] = [size[0] / 2, size[1] / 2, size[2] / 2];
    r = Math.min(r, hx * 0.49, hy * 0.49, hz * 0.49);
    const P = (x: number, y: number, z: number): V3 => [at[0] + x, at[1] + y, at[2] + z];
    const h = [hx, hy, hz];
    // six faces, inset by the chamfer
    const axes: [number, number, number][] = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
    for (const [a, b, c] of axes)
      for (const s of [1, -1]) {
        const corner = (i: number, j: number): V3 => {
          const q: V3 = [0, 0, 0];
          q[a] = s * h[a];
          q[b] = i * (h[b] - r);
          q[c] = j * (h[c] - r);
          return P(q[0], q[1], q[2]);
        };
        const n: V3 = [0, 0, 0];
        n[a] = s;
        const quad = s > 0 ? [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)] : [corner(-1, -1), corner(-1, 1), corner(1, 1), corner(1, -1)];
        this.quad(this.vert(quad[0], n, col, mat, e), this.vert(quad[1], n, col, mat, e), this.vert(quad[2], n, col, mat, e), this.vert(quad[3], n, col, mat, e));
      }
    if (r <= 0) return this;
    // twelve chamfers, normals blended from face to face
    for (const [a, b, c] of axes)
      for (const sa of [1, -1])
        for (const sb of [1, -1]) {
          // the edge runs along c
          const at_ = (k: number, onA: boolean): V3 => {
            const q: V3 = [0, 0, 0];
            q[a] = sa * (onA ? h[a] : h[a] - r);
            q[b] = sb * (onA ? h[b] - r : h[b]);
            q[c] = k * (h[c] - r);
            return P(q[0], q[1], q[2]);
          };
          const na: V3 = [0, 0, 0], nb: V3 = [0, 0, 0];
          na[a] = sa;
          nb[b] = sb;
          const v0 = this.vert(at_(-1, true), na, col, mat, e), v1 = this.vert(at_(1, true), na, col, mat, e);
          const v2 = this.vert(at_(1, false), nb, col, mat, e), v3 = this.vert(at_(-1, false), nb, col, mat, e);
          if (sa * sb > 0) this.quad(v0, v3, v2, v1);
          else this.quad(v0, v1, v2, v3);
        }
    // eight corners
    for (const sx of [1, -1])
      for (const sy of [1, -1])
        for (const sz of [1, -1]) {
          const a = this.vert(P(sx * hx, sy * (hy - r), sz * (hz - r)), [sx, 0, 0], col, mat, e);
          const b = this.vert(P(sx * (hx - r), sy * hy, sz * (hz - r)), [0, sy, 0], col, mat, e);
          const c = this.vert(P(sx * (hx - r), sy * (hy - r), sz * hz), [0, 0, sz], col, mat, e);
          if (sx * sy * sz > 0) this.tri(a, b, c);
          else this.tri(a, c, b);
        }
    return this;
  }

  /** a cylinder or cone from a to b */
  cyl(a: V3, b: V3, r0: number, r1: number, seg: number, col: V3, mat: number = M.matte, cap = true, e = 0) {
    const d = norm(sub(b, a));
    const u = norm(crossv(Math.abs(d[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0], d));
    const w = crossv(d, u);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1;
    const slope = (r0 - r1) / len;
    const ring = (at: V3, r: number, k: number) => {
      const t = (k / seg) * Math.PI * 2;
      const dir: V3 = [u[0] * Math.cos(t) + w[0] * Math.sin(t), u[1] * Math.cos(t) + w[1] * Math.sin(t), u[2] * Math.cos(t) + w[2] * Math.sin(t)];
      return { p: add(at, scale(dir, r)), n: norm(add(dir, scale(d, slope))), dir };
    };
    const base = this.n;
    for (let k = 0; k <= seg; k++) {
      const p = ring(a, r0, k), q = ring(b, r1, k);
      this.vert(p.p, p.n, col, mat, e);
      this.vert(q.p, q.n, col, mat, e + len);
    }
    for (let k = 0; k < seg; k++) {
      const i = base + k * 2;
      this.quad(i, i + 2, i + 3, i + 1);
    }
    if (cap) {
      for (const [at, r, s] of [[a, r0, -1], [b, r1, 1]] as [V3, number, number][]) {
        if (r <= 0) continue;
        const n = scale(d, s);
        const c = this.vert(at, n, col, mat, e);
        const first = this.n;
        for (let k = 0; k <= seg; k++) this.vert(ring(at, r, k).p, n, col, mat, e);
        for (let k = 0; k < seg; k++) s > 0 ? this.tri(c, first + k, first + k + 1) : this.tri(c, first + k + 1, first + k);
      }
    }
    return this;
  }

  /** a profile of [radius, height] turned about the vertical axis through `at` */
  lathe(at: V3, prof: [number, number][], seg: number, col: V3 | ((h: number) => V3), mat: number = M.matte, flip = false) {
    const base = this.n;
    const rows = prof.length;
    const color = typeof col === "function" ? col : () => col;
    for (let i = 0; i < rows; i++) {
      const prev = prof[Math.max(0, i - 1)], next = prof[Math.min(rows - 1, i + 1)];
      let tr = next[0] - prev[0], ty = next[1] - prev[1];
      const l = Math.hypot(tr, ty) || 1;
      tr /= l;
      ty /= l;
      for (let k = 0; k <= seg; k++) {
        const t = (k / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
        const f = flip ? -1 : 1;
        this.vert([at[0] + c * prof[i][0], at[1] + prof[i][1], at[2] + s * prof[i][0]], [f * c * ty, -f * tr, f * s * ty], color(prof[i][1]), mat, prof[i][1]);
      }
    }
    for (let i = 0; i < rows - 1; i++)
      for (let k = 0; k < seg; k++) {
        const a = base + i * (seg + 1) + k, b = a + 1, c = a + seg + 2, d = a + seg + 1;
        flip ? this.quad(a, b, c, d) : this.quad(a, d, c, b);
      }
    return this;
  }

  /** a tube along a line of points */
  tube(pts: V3[], r: number, seg: number, col: V3, mat: number = M.matte, caps = true) {
    let along = 0;
    const base = this.n;
    let up: V3 = [0, 1, 0];
    for (let i = 0; i < pts.length; i++) {
      const d = norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]));
      if (Math.abs(d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) > 0.95) up = [1, 0, 0];
      const u = norm(crossv(up, d)), w = crossv(d, u);
      up = w;
      if (i) along += Math.hypot(...sub(pts[i], pts[i - 1]));
      for (let k = 0; k <= seg; k++) {
        const t = (k / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
        const n: V3 = [u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s];
        this.vert(add(pts[i], scale(n, r)), n, col, mat, along);
      }
    }
    for (let i = 0; i < pts.length - 1; i++)
      for (let k = 0; k < seg; k++) {
        const a = base + i * (seg + 1) + k, b = a + 1, c = a + seg + 2, d = a + seg + 1;
        this.quad(a, b, c, d);
      }
    if (caps)
      for (const [i, s] of [[0, -1], [pts.length - 1, 1]] as [number, number][]) {
        const d = norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]));
        const n = scale(d, s);
        const c = this.vert(pts[i], n, col, mat, i ? along : 0);
        const first = base + i * (seg + 1);
        for (let k = 0; k < seg; k++) {
          const p = first + k;
          const a = this.vert([this.v[p * STRIDE], this.v[p * STRIDE + 1], this.v[p * STRIDE + 2]], n, col, mat);
          const q = first + k + 1;
          const b = this.vert([this.v[q * STRIDE], this.v[q * STRIDE + 1], this.v[q * STRIDE + 2]], n, col, mat);
          s > 0 ? this.tri(c, a, b) : this.tri(c, b, a);
        }
      }
    return this;
  }

  ball(at: V3, r: V3 | number, seg: number, rings: number, col: V3, mat: number = M.matte) {
    const rr: V3 = typeof r === "number" ? [r, r, r] : r;
    const base = this.n;
    for (let i = 0; i <= rings; i++) {
      const p = (i / rings) * Math.PI, y = Math.cos(p), q = Math.sin(p);
      for (let k = 0; k <= seg; k++) {
        const t = (k / seg) * Math.PI * 2;
        const n: V3 = [q * Math.cos(t), y, q * Math.sin(t)];
        this.vert([at[0] + n[0] * rr[0], at[1] + n[1] * rr[1], at[2] + n[2] * rr[2]], norm([n[0] / rr[0], n[1] / rr[1], n[2] / rr[2]]), col, mat);
      }
    }
    for (let i = 0; i < rings; i++)
      for (let k = 0; k < seg; k++) {
        const a = base + i * (seg + 1) + k;
        this.quad(a, a + 1, a + seg + 2, a + seg + 1);
      }
    return this;
  }

  /** ground: heights and colours from functions; normals from the heights */
  ground(x0: number, x1: number, z0: number, z1: number, nx: number, nz: number, h: (x: number, z: number) => number, col: (x: number, y: number, z: number, ny: number) => V3, mat: number = M.ground) {
    const base = this.n;
    const dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = x0 + i * dx, z = z0 + j * dz, y = h(x, z);
        const n = norm([h(x - dx * 0.5, z) - h(x + dx * 0.5, z), dx, h(x, z - dz * 0.5) - h(x, z + dz * 0.5)]);
        this.vert([x, y, z], n, col(x, y, z, n[1]), mat);
      }
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const a = base + j * (nx + 1) + i;
        this.quad(a, a + nx + 1, a + nx + 2, a + 1);
      }
    return this;
  }

  /** a surface through rows of points; normals from the neighbours */
  surface(rows: V3[][], col: V3 | ((p: V3) => V3), mat: number = M.matte, flip = false) {
    const base = this.n, h = rows.length, w = rows[0].length;
    const color = typeof col === "function" ? col : () => col;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const du = sub(rows[j][Math.min(w - 1, i + 1)], rows[j][Math.max(0, i - 1)]);
        const dv = sub(rows[Math.min(h - 1, j + 1)][i], rows[Math.max(0, j - 1)][i]);
        let n = norm(crossv(dv, du));
        if (flip) n = scale(n, -1);
        this.vert(rows[j][i], n, color(rows[j][i]), mat);
      }
    for (let j = 0; j < h - 1; j++)
      for (let i = 0; i < w - 1; i++) {
        const a = base + j * w + i;
        flip ? this.quad(a, a + 1, a + w + 1, a + w) : this.quad(a, a + w, a + w + 1, a + 1);
      }
    return this;
  }

  /** an upright prism over a polygon in x,z (counter-clockwise seen from above) */
  prism(poly: [number, number][], y0: number, y1: number, col: V3, mat: number = M.matte) {
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
      this.face([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], col, mat);
    }
    const c = poly.map(([x, z]) => this.vert([x, y1, z], [0, 1, 0], col, mat));
    for (let i = 1; i < poly.length - 1; i++) this.tri(c[0], c[i + 1], c[i]);
    return this;
  }

  /** another form, moved (and turned about y, scaled) into this one */
  add(o: Geo, at: V3 = [0, 0, 0], yaw = 0, k: number | V3 = 1) {
    const s: V3 = typeof k === "number" ? [k, k, k] : k;
    const c = Math.cos(yaw), sn = Math.sin(yaw), base = this.n;
    for (let i = 0; i < o.n; i++) {
      const q = i * STRIDE, v = o.v;
      const px = v[q] * s[0], py = v[q + 1] * s[1], pz = v[q + 2] * s[2];
      const n = norm([v[q + 3] / s[0], v[q + 4] / s[1], v[q + 5] / s[2]]);
      this.v.push(at[0] + px * c + pz * sn, at[1] + py, at[2] - px * sn + pz * c, n[0] * c + n[2] * sn, n[1], -n[0] * sn + n[2] * c, v[q + 6], v[q + 7], v[q + 8], v[q + 9], v[q + 10]);
    }
    for (const i of o.ix) this.ix.push(base + i);
    this.n += o.n;
    return this;
  }
}

/** one instance: a 3x4 matrix by rows, a tint and four numbers (glow, heat, phase, spare) */
export const INST = 19;
export function place(at: V3, yaw = 0, k: number | V3 = 1, tint: V3 = [1, 1, 1], par: [number, number, number, number] = [0, 0, 0, 0]): number[] {
  const s: V3 = typeof k === "number" ? [k, k, k] : k;
  const c = Math.cos(yaw), sn = Math.sin(yaw);
  return [c * s[0], 0, sn * s[2], at[0], 0, s[1], 0, at[1], -sn * s[0], 0, c * s[2], at[2], tint[0], tint[1], tint[2], ...par];
}
