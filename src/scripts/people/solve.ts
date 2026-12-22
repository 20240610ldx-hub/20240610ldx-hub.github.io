/**
 * Where every dot of the population study's explore map goes (scripts/people/field.ts draws them).
 *
 * A request is a box, and for each cell its size, the tags its label could wear (largest first)
 * and its parts: the county units inside it and how many dots each has. The answer is one place per
 * dot. It is made in five steps, all our own; the look they aim at was read off the reference's
 * explore page (curved cells with rounded corners, dots shaded like a cushion, labels sitting in
 * holes in the dots):
 *
 *   1. a power diagram, fitted until each cell has its share of the box, in slowly bent
 *      coordinates, so the borders curve;
 *   2. each point's distance to its cell's edge, corners rounded by a smooth minimum, and the
 *      largest tag that fits placed where it sits deepest;
 *   3. a light from the upper left on that distance taken as a height: the shade is the density;
 *   4. the dots thrown by error diffusion (so each cell gets exactly its number), then pushed
 *      apart until their spacing follows the shade and the outermost line up along the edge;
 *   5. each cell's dots shared out to its counties in one piece each, and every county's dots put
 *      in an order that halves its patch again and again. Two layouts' orders match piece by piece,
 *      so a county's dots can fly from one to the other without crossing, and an order read by
 *      bit reversal thins a county evenly.
 *
 * Runs in a worker (solve.worker.ts), or here if there is none.
 */

/** a label at one size: the name's block and the share's under it, CSS px */
export interface Tag {
  w: number;
  h: number;
  w2: number;
  h2: number;
}
export interface CellReq {
  v: number;
  /** [county index, dots] */
  parts: [number, number][];
  tags: Tag[];
}
export interface Req {
  w: number;
  h: number;
  seed: number;
  cells: CellReq[];
}
export interface Place {
  /** the label's centre, or the deepest point when no tag fits */
  x: number;
  y: number;
  /** which of the tags fits; -1 for none */
  tag: number;
  /** how deep that point is */
  r: number;
}
export interface Solved {
  w: number;
  h: number;
  n: number;
  x: Float32Array;
  y: Float32Array;
  cell: Uint8Array;
  part: Uint8Array;
  /** the dot's turn when its county is counted out: 0 stays longest */
  rank: Float32Array;
  /** per county index: its first dot and one past its last */
  span: Int32Array;
  places: Place[];
  /** which cell a point of the box is in, on a grid of `g` px; -1 between cells */
  hit: Int8Array;
  gw: number;
  gh: number;
  g: number;
}

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** squarified treemap: where the cells' sites start */
function squarify(values: number[], r: Rect): Rect[] {
  const out: Rect[] = new Array(values.length);
  const idx = values.map((v, i) => [v, i] as [number, number]).sort((a, b) => b[0] - a[0]);
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const scale = (r.w * r.h) / total;
  let rest = { ...r };
  for (let i = 0; i < idx.length; ) {
    const short = Math.min(rest.w, rest.h);
    let row: [number, number][] = [];
    let best = Infinity;
    let j = i;
    for (; j < idx.length; j++) {
      const cand = [...row, idx[j]];
      const s = cand.reduce((a, b) => a + b[0] * scale, 0);
      const mx = cand[0][0] * scale;
      const mn = idx[j][0] * scale;
      const worst = Math.max((short * short * mx) / (s * s), (s * s) / (short * short * mn));
      if (worst > best) break;
      best = worst;
      row = cand;
    }
    const thick = row.reduce((a, b) => a + b[0] * scale, 0) / short;
    let off = 0;
    const wide = rest.w >= rest.h;
    for (const [v, k] of row) {
      const len = (v * scale) / thick;
      out[k] = wide ? { x: rest.x, y: rest.y + off, w: thick, h: len } : { x: rest.x + off, y: rest.y, w: len, h: thick };
      off += len;
    }
    rest = wide ? { x: rest.x + thick, y: rest.y, w: rest.w - thick, h: rest.h } : { x: rest.x, y: rest.y + thick, w: rest.w, h: rest.h - thick };
    i = j;
  }
  return out;
}

/** put the k smallest of idx[lo..hi) (by key) first */
function nth(idx: Int32Array, key: Float32Array, lo: number, hi: number, k: number) {
  let a = lo, b = hi - 1;
  while (b > a) {
    const p = key[idx[(a + b) >> 1]];
    let i = a, j = b;
    while (i <= j) {
      while (key[idx[i]] < p) i++;
      while (key[idx[j]] > p) j--;
      if (i <= j) {
        const t = idx[i];
        idx[i++] = idx[j];
        idx[j--] = t;
      }
    }
    if (k <= j) b = j;
    else if (k >= i) a = i;
    else return;
  }
}

export function solve(req: Req): Solved {
  const { w, h, cells } = req;
  const N = cells.length;
  const rand = rng(req.seed);
  const root = Math.sqrt(w * h);

  // ---------------------------------------------------------------- 1. the cells
  const amp = 30 * Math.min(1, root / 700);
  const f = Math.min(1.6, 700 / root);
  const ph = Array.from({ length: 6 }, () => rand() * 6.283);
  const bx = (x: number, y: number) => x + amp * (0.55 * Math.sin(y * 0.0105 * f + ph[0]) + 0.3 * Math.sin((y * 0.022 + x * 0.006) * f + ph[1]) + 0.15 * Math.sin((x + y) * 0.019 * f + ph[2]));
  const by = (x: number, y: number) => y + amp * (0.55 * Math.sin(x * 0.0098 * f + ph[3]) + 0.3 * Math.sin((x * 0.02 - y * 0.007) * f + ph[4]) + 0.15 * Math.sin((x - y) * 0.018 * f + ph[5]));
  const total = cells.reduce((a, c) => a + c.v, 0) || 1;
  // a floor, so a sliver of a share still gets a cell that can be seen and pointed at
  const floor = Math.min(0.012, 0.5 / N);
  const raw = cells.map((c) => Math.max(c.v / total, floor));
  const rs = raw.reduce((a, b) => a + b, 0);
  const q = N > 20 ? 6 : 8;
  const cw = Math.ceil(w / q), ch = Math.ceil(h / q);
  const target = raw.map((v) => (v / rs) * cw * ch * q * q);
  const start = squarify(target, { x: 0, y: 0, w, h });
  const sx = new Float64Array(N), sy = new Float64Array(N), wt = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    const x = start[i].x + start[i].w * (0.35 + rand() * 0.3), y = start[i].y + start[i].h * (0.35 + rand() * 0.3);
    sx[i] = bx(x, y);
    sy[i] = by(x, y);
  }
  const PX = new Float64Array(cw * ch), PY = new Float64Array(cw * ch);
  for (let y = 0, k = 0; y < ch; y++)
    for (let x = 0; x < cw; x++, k++) {
      PX[k] = bx((x + 0.5) * q, (y + 0.5) * q);
      PY[k] = by((x + 0.5) * q, (y + 0.5) * q);
    }
  const area = new Float64Array(N), cx = new Float64Array(N), cy = new Float64Array(N);
  const near = (x: number, y: number) => {
    let best = 0, bv = Infinity;
    for (let i = 0; i < N; i++) {
      const dx = x - sx[i], dy = y - sy[i], v = dx * dx + dy * dy - wt[i];
      if (v < bv) {
        bv = v;
        best = i;
      }
    }
    return best;
  };
  for (let it = 0; it < 60; it++) {
    area.fill(0);
    cx.fill(0);
    cy.fill(0);
    for (let k = 0; k < PX.length; k++) {
      const i = near(PX[k], PY[k]);
      area[i] += q * q;
      cx[i] += PX[k] * q * q;
      cy[i] += PY[k] * q * q;
    }
    let big = 0;
    for (let i = 1; i < N; i++) if (area[i] - target[i] > area[big] - target[big]) big = i;
    // the sites settle first; the last rounds only trim the sizes
    const settle = it < 44 ? 1 : 0;
    let mean = 0;
    for (let i = 0; i < N; i++) {
      if (area[i] > 0) {
        sx[i] += (cx[i] / area[i] - sx[i]) * settle;
        sy[i] += (cy[i] / area[i] - sy[i]) * settle;
        wt[i] += (1.1 * (target[i] - area[i])) / Math.PI;
      } else {
        // a cell squeezed out starts again inside the one with the most to spare
        sx[i] = cx[big] / Math.max(1, area[big]) + (rand() - 0.5) * 30;
        sy[i] = cy[big] / Math.max(1, area[big]) + (rand() - 0.5) * 30;
        wt[i] = wt[big];
      }
      mean += wt[i];
    }
    for (let i = 0; i < N; i++) wt[i] -= mean / N;
  }

  // ---------------------------------------------------------------- 2. distance to the edge, and the labels
  const g = 4;
  const gw = Math.ceil(w / g) + 1, gh = Math.ceil(h / g) + 1;
  const own = new Int8Array(gw * gh);
  const S = new Float32Array(gw * gh);
  const small = root < 480;
  const gap = N > 24 ? 4.5 : small ? 4.5 : 6;
  const round = N > 24 ? 8 : small ? 9 : 14;
  const pd = new Float64Array(N);
  const real = new Float64Array(N);
  for (let y = 0, k = 0; y < gh; y++)
    for (let x = 0; x < gw; x++, k++) {
      const X = x * g, Y = y * g, ux = bx(X, Y), uy = by(X, Y);
      let i = 0;
      for (let j = 0; j < N; j++) {
        const dx = ux - sx[j], dy = uy - sy[j];
        pd[j] = dx * dx + dy * dy - wt[j];
        if (pd[j] < pd[i]) i = j;
      }
      own[k] = i;
      let sum = 0;
      const wob = 2.2 * Math.sin((X + Y) * 0.021 + ph[1]);
      for (const d of [X + gap + wob, Y + gap - wob, w - X + gap + wob, h - Y + gap - wob]) sum += Math.exp(-d / round);
      for (let j = 0; j < N; j++) {
        if (j === i) continue;
        const d = (pd[j] - pd[i]) / (2 * Math.hypot(sx[i] - sx[j], sy[i] - sy[j]) || 1);
        if (d < 120) sum += Math.exp(-d / round);
      }
      S[k] = -round * Math.log(sum) - gap;
      if (S[k] > 0) real[i] += g * g;
    }
  const at = (F: Float32Array, x: number, y: number) => {
    const u = Math.min(gw - 1.001, Math.max(0, x / g)), v = Math.min(gh - 1.001, Math.max(0, y / g));
    const a = u | 0, b = v | 0, s = u - a, t = v - b, k = b * gw + a;
    return (F[k] * (1 - s) + F[k + 1] * s) * (1 - t) + (F[k + gw] * (1 - s) + F[k + gw + 1] * s) * t;
  };
  const sdOf = (i: number, x: number, y: number) => {
    const a = Math.round(x / g), b = Math.round(y / g);
    if (a < 0 || b < 0 || a >= gw || b >= gh) return -99;
    const k = b * gw + a;
    return own[k] === i ? S[k] : -99;
  };
  const places: Place[] = cells.map(() => ({ x: 0, y: 0, tag: -1, r: -1e9 }));
  const mx = new Float64Array(N), my = new Float64Array(N);
  for (let k = 0; k < own.length; k++) {
    const p = places[own[k]];
    const X = (k % gw) * g, Y = ((k / gw) | 0) * g;
    if (S[k] > 0) {
      mx[own[k]] += X * g * g;
      my[own[k]] += Y * g * g;
    }
    if (S[k] > p.r) Object.assign(p, { r: S[k], x: X, y: Y });
  }
  // a ring of dots has to fit between the label's hole and the cell's edge
  const ring = N > 24 ? 8 : 11;
  cells.forEach((c, i) => {
    const p = places[i];
    if (!(real[i] > 0)) return;
    const gx = mx[i] / real[i], gy = my[i] / real[i];
    for (let t = 0; t < c.tags.length; t++) {
      const T = c.tags[t], H = T.h + T.h2;
      if ((T.w + 14) * (H + 10) > real[i] * 0.42) continue;
      let best = -Infinity, X = 0, Y = 0;
      for (let y = 0; y < gh; y += 2)
        for (let x = 0; x < gw; x += 2) {
          const k = y * gw + x;
          if (own[k] !== i || S[k] < H * 0.3) continue;
          const u = x * g, v = y * g;
          let m = Math.min(sdOf(i, u - T.w / 2, v - H / 2), sdOf(i, u + T.w / 2, v - H / 2));
          if (m < ring) continue;
          m = Math.min(m, sdOf(i, u - T.w / 2, v - H / 2 + T.h), sdOf(i, u + T.w / 2, v - H / 2 + T.h), sdOf(i, u - T.w2 / 2, v + H / 2), sdOf(i, u + T.w2 / 2, v + H / 2));
          if (m < ring) continue;
          const score = Math.min(m, 40) - 0.35 * Math.hypot(u - gx, v - gy);
          if (score > best) {
            best = score;
            X = u;
            Y = v;
          }
        }
      if (best > -Infinity) {
        Object.assign(p, { x: X, y: Y, tag: t });
        break;
      }
    }
  });

  // ---------------------------------------------------------------- 3. holes for the labels, and the shade
  const box = (x: number, y: number, a: number, b: number, r: number) => {
    const u = Math.abs(x) - a + r, v = Math.abs(y) - b + r;
    return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r;
  };
  const D = new Float32Array(gw * gh);
  const hgt = new Float32Array(gw * gh);
  const deep = small ? 0.75 : 1;
  for (let k = 0; k < D.length; k++) {
    const i = own[k], p = places[i];
    let d = S[k];
    if (p.tag >= 0 && d > 0) {
      const T = cells[i].tags[p.tag], H = T.h + T.h2;
      const X = (k % gw) * g - p.x, Y = ((k / gw) | 0) * g - p.y;
      const a = box(X, Y + H / 2 - T.h / 2, T.w / 2 + 8, T.h / 2 + 4, 9), b = box(X, Y - H / 2 + T.h2 / 2, T.w2 / 2 + 8, T.h2 / 2 + 4, 9);
      const m = Math.max(0, 1 - Math.abs(a - b) / 14);
      d = Math.min(d, Math.min(a, b) - m * m * 3.5);
    }
    D[k] = d;
    hgt[k] = d > 0 ? 0.5 * (1 - Math.exp(-d / (13 * deep))) + 0.5 * (1 - Math.exp(-d / (46 * deep))) : 0;
  }
  // soften the height, so the shade turns slowly
  const tmp = new Float32Array(hgt.length);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < gh; y++)
      for (let x = 0; x < gw; x++) {
        const k = y * gw + x;
        tmp[k] = (hgt[x > 0 ? k - 1 : k] + 2 * hgt[k] + hgt[x < gw - 1 ? k + 1 : k]) / 4;
      }
    for (let y = 0; y < gh; y++)
      for (let x = 0; x < gw; x++) {
        const k = y * gw + x;
        hgt[k] = (tmp[y > 0 ? k - gw : k] + 2 * tmp[k] + tmp[y < gh - 1 ? k + gw : k]) / 4;
      }
  }
  const R = tmp; // the density, relative
  for (let y = 0; y < gh; y++)
    for (let x = 0; x < gw; x++) {
      const k = y * gw + x;
      const dx = (hgt[x < gw - 1 ? k + 1 : k] - hgt[x > 0 ? k - 1 : k]) / (2 * g);
      const dy = (hgt[y < gh - 1 ? k + gw : k] - hgt[y > 0 ? k - gw : k]) / (2 * g);
      // the light comes from the upper left: a slope falling away to the lower right is in shade
      R[k] = Math.min(2.3, Math.max(0.42, 1 - (dx * 0.6 + dy * 0.8) * 34 * deep));
    }

  // ---------------------------------------------------------------- 4. the dots
  const want = cells.map((c) => c.parts.reduce((a, p) => a + p[1], 0));
  const n = want.reduce((a, b) => a + b, 0);
  const inked = real.reduce((a, b) => a + b, 0);
  const mean = Math.sqrt(inked / Math.max(1, n));
  const e = Math.max(0.8, mean * 0.46);
  const ew = Math.floor(w / e), eh = Math.floor(h / e);
  const lab = new Int8Array(ew * eh).fill(-1);
  const rho = new Float32Array(ew * eh);
  const mass = new Float64Array(N), room = new Float64Array(N);
  for (let y = 0, k = 0; y < eh; y++)
    for (let x = 0; x < ew; x++, k++) {
      const X = (x + 0.5) * e, Y = (y + 0.5) * e;
      if (at(D, X, Y) <= 0) continue;
      const i = own[Math.round(Y / g) * gw + Math.round(X / g)];
      lab[k] = i;
      rho[k] = at(R, X, Y);
      mass[i] += rho[k];
      room[i] += e * e;
    }
  const lists: number[][] = cells.map(() => []);
  const carry = new Float64Array(N);
  let cur = new Float32Array(ew + 2), nxt = new Float32Array(ew + 2);
  for (let y = 0; y < eh; y++) {
    const dir = y & 1 ? -1 : 1;
    for (let s = 0; s < ew; s++) {
      const x = dir > 0 ? s : ew - 1 - s, k = y * ew + x, i = lab[k];
      if (i < 0) continue;
      const lend = Math.max(-0.2, Math.min(0.2, carry[i]));
      carry[i] -= lend;
      const v = (rho[k] / mass[i]) * want[i] + cur[x + 1] + lend;
      const on = v >= 0.5 + (rand() - 0.5) * 0.35;
      if (on) lists[i].push((x + 0.5 + (rand() - 0.5) * 0.6) * e, (y + 0.5 + (rand() - 0.5) * 0.6) * e);
      const err = v - (on ? 1 : 0);
      const give = (xx: number, yy: number, part: number) => {
        if (xx >= 0 && xx < ew && yy < eh && lab[yy * ew + xx] === i) (yy === y ? cur : nxt)[xx + 1] += err * part;
        else carry[i] += err * part;
      };
      give(x + dir, y, 7 / 16);
      give(x - dir, y + 1, 3 / 16);
      give(x, y + 1, 5 / 16);
      give(x + dir, y + 1, 1 / 16);
    }
    const t = cur;
    cur = nxt;
    nxt = t.fill(0);
  }
  const x = new Float32Array(n), y = new Float32Array(n);
  const cell = new Uint8Array(n);
  const from = new Int32Array(N + 1);
  for (let i = 0, j = 0; i < N; i++) {
    const L = lists[i];
    from[i] = j;
    let have = L.length / 2;
    // diffusion lands within a dot or two of the number; settle the rest
    while (have > want[i]) {
      const d = Math.floor(rand() * have--) * 2;
      L[d] = L[have * 2];
      L[d + 1] = L[have * 2 + 1];
    }
    while (have < want[i]) {
      let a = places[i].x + (rand() - 0.5) * 6, b = places[i].y + (rand() - 0.5) * 6;
      for (let tries = 0; tries < 60; tries++) {
        const X = rand() * w, Y = rand() * h;
        if (at(D, X, Y) > 0 && own[Math.round(Y / g) * gw + Math.round(X / g)] === i) {
          a = X;
          b = Y;
          break;
        }
      }
      L[have * 2] = a;
      L[have * 2 + 1] = b;
      have++;
    }
    for (let k = 0; k < want[i]; k++, j++) {
      x[j] = L[k * 2];
      y[j] = L[k * 2 + 1];
      cell[j] = i;
    }
    from[i + 1] = j;
  }
  // push apart
  const pitch = Array.from({ length: N }, (_, i) => 1.06 * Math.sqrt(room[i] / Math.max(1, want[i])));
  const reach = Math.min(14, Math.max(...pitch) * 1.55);
  const bw = Math.ceil(w / reach) + 1, bh = Math.ceil(h / reach) + 1;
  const head = new Int32Array(bw * bh + 1), order = new Int32Array(n), slot = new Int32Array(n);
  const mvx = new Float32Array(n), mvy = new Float32Array(n);
  const rounds = n > 60000 ? 5 : 8;
  for (let it = 0; it < rounds; it++) {
    head.fill(0);
    for (let j = 0; j < n; j++) {
      slot[j] = Math.min(bh - 1, Math.max(0, (y[j] / reach) | 0)) * bw + Math.min(bw - 1, Math.max(0, (x[j] / reach) | 0));
      head[slot[j] + 1]++;
    }
    for (let b = 0; b < bw * bh; b++) head[b + 1] += head[b];
    const fill = head.slice();
    for (let j = 0; j < n; j++) order[fill[slot[j]]++] = j;
    for (let j = 0; j < n; j++) {
      const d0 = Math.min(reach, pitch[cell[j]] / Math.sqrt(at(R, x[j], y[j])));
      const bxx = slot[j] % bw, byy = (slot[j] / bw) | 0;
      let fx = 0, fy = 0;
      for (let v = Math.max(0, byy - 1); v <= Math.min(bh - 1, byy + 1); v++)
        for (let u = Math.max(0, bxx - 1); u <= Math.min(bw - 1, bxx + 1); u++)
          for (let s = head[v * bw + u]; s < head[v * bw + u + 1]; s++) {
            const k = order[s];
            if (k === j) continue;
            const dx = x[j] - x[k], dy = y[j] - y[k], d2 = dx * dx + dy * dy;
            if (d2 >= d0 * d0) continue;
            const d = Math.sqrt(d2) || 0.01, m = (d0 - d) / d / d0;
            fx += dx * m;
            fy += dy * m;
          }
      const len = Math.hypot(fx, fy), cap = len > 1 ? 1 / len : 1;
      mvx[j] = fx * cap * d0 * 0.42;
      mvy[j] = fy * cap * d0 * 0.42;
    }
    for (let j = 0; j < n; j++) {
      x[j] += mvx[j];
      y[j] += mvy[j];
      // hold the dots inside, and draw the outermost onto the edge
      const d = at(D, x[j], y[j]);
      const rim = pitch[cell[j]] * (it > rounds - 4 ? 0.42 : 0.1);
      if (d < rim) {
        const gx = at(D, x[j] + 1.5, y[j]) - at(D, x[j] - 1.5, y[j]), gy = at(D, x[j], y[j] + 1.5) - at(D, x[j], y[j] - 1.5);
        const l = Math.hypot(gx, gy) || 1;
        const go = Math.max(-3, Math.min(6, 0.3 - d));
        x[j] = Math.min(w - 0.5, Math.max(0.5, x[j] + (gx / l) * go));
        y[j] = Math.min(h - 0.5, Math.max(0.5, y[j] + (gy / l) * go));
      }
    }
  }

  // ---------------------------------------------------------------- 5. whose dot is whose, and in what order
  const idx = new Int32Array(n);
  for (let j = 0; j < n; j++) idx[j] = j;
  let units = 0;
  for (const c of cells) for (const p of c.parts) units = Math.max(units, p[0] + 1);
  const span = new Int32Array(units * 2);
  const halve = (lo: number, hi: number, across: boolean) => {
    if (hi - lo < 2) return;
    const mid = (lo + hi) >> 1;
    nth(idx, across ? x : y, lo, hi, mid);
    halve(lo, mid, !across);
    halve(mid, hi, !across);
  };
  const share = (parts: [number, number][], lo: number, hi: number) => {
    if (parts.length === 1) {
      span[parts[0][0] * 2] = lo;
      span[parts[0][0] * 2 + 1] = hi;
      halve(lo, hi, true);
      return;
    }
    const all = hi - lo;
    let k = 1, acc = parts[0][1];
    while (k < parts.length - 1 && Math.abs(acc + parts[k][1] - all / 2) <= Math.abs(acc - all / 2)) acc += parts[k++][1];
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let j = lo; j < hi; j++) {
      const p = idx[j];
      if (x[p] < x0) x0 = x[p];
      if (x[p] > x1) x1 = x[p];
      if (y[p] < y0) y0 = y[p];
      if (y[p] > y1) y1 = y[p];
    }
    if (acc > 0 && acc < all) nth(idx, x1 - x0 >= y1 - y0 ? x : y, lo, hi, lo + acc);
    share(parts.slice(0, k), lo, lo + acc);
    share(parts.slice(k), lo + acc, hi);
  };
  cells.forEach((c, i) => c.parts.length && share(c.parts, from[i], from[i + 1]));
  const ox = new Float32Array(n), oy = new Float32Array(n), oc = new Uint8Array(n), part = new Uint8Array(n), rank = new Float32Array(n);
  for (let j = 0; j < n; j++) {
    ox[j] = x[idx[j]];
    oy[j] = y[idx[j]];
    oc[j] = cell[idx[j]];
  }
  for (let u = 0; u < units; u++) {
    const lo = span[u * 2], k = span[u * 2 + 1] - lo;
    let bits = 0;
    while (1 << bits < k) bits++;
    for (let b = 0, turn = 0; b < 1 << bits; b++) {
      let r = 0;
      for (let s = 0; s < bits; s++) if (b & (1 << s)) r |= 1 << (bits - 1 - s);
      if (r < k) rank[lo + r] = turn++;
    }
    part.fill(u, lo, lo + k);
  }
  const hit = new Int8Array(gw * gh);
  for (let k = 0; k < hit.length; k++) hit[k] = S[k] > -1 ? own[k] : -1;
  return { w, h, n, x: ox, y: oy, cell: oc, part, rank, span, places, hit, gw, gh, g };
}

export const buffers = (s: Solved): ArrayBuffer[] => [s.x, s.y, s.cell, s.part, s.rank, s.span, s.hit].map((a) => a.buffer as ArrayBuffer);
