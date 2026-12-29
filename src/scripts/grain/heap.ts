/**
 * The grain on the pole. One kernel is 10,000 tonnes; every kernel has a place of its own that it keeps for good, so the
 * heaps can be run forwards and back. Lengths are degrees of latitude: x along the pole, y up, z towards the reader.
 */
export interface Province { zh: string; en: string; lat: number; was: number | null; with: string | null; north: boolean; n: number[]; mix: number[]; e80: number; e25: number }
export interface Data { years: [number, number]; p: Province[]; balance: number[]; people: Record<string, number> }

/** room one kernel takes up in the heap, and the hollow of the split bamboo: half its width, its depth */
export const ROOM = 0.00095, WIDE = 1.5, DEEP = 0.82;
const FULL = (4 / 3) * WIDE * DEEP;
export const X0 = 16.2, STEP = 0.05, NX = 664;
export const SIZE = 6; // floats to a kernel: x, y, z, seed, kind, how deep it lies (−1: it is still coming down)
const FALL = 0.95, LATE = 0.4; // seconds from above to the heap; the share of it by which some set out after the others
const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

/** the level reached by an area of grain in the hollow, and the half width of its surface; roots looked up, not worked out */
const N = 2048, ROOT = Float32Array.from({ length: N + 2 }, (_, i) => Math.cbrt(i / N));
const root = (v: number) => {
  const f = v * N, i = f | 0;
  return ROOT[i] + (ROOT[i + 1] - ROOT[i]) * (f - i);
};
const level = (a: number) => {
  if (a > FULL) return (a - FULL) / ((4 / 3) * WIDE);
  const r = root(a / FULL);
  return DEEP * (r * r - 1);
};
const half = (a: number) => (a >= FULL ? WIDE : WIDE * root(a / FULL));

/** share of a round heap south of x (−1…1), turned round: the x with that share south of it */
const spot = (() => {
  const n = 1024, t = new Float32Array(n + 1), F = (x: number) => ((x - (2 * x ** 3) / 3 + x ** 5 / 5) * 15) / 16 + 0.5;
  for (let i = 0, x = -1; i <= n; i++) {
    while (x < 1 && F(x) < i / n) x += 0.0005;
    t[i] = Math.min(x, 1);
  }
  return (v: number) => { const f = clamp(v) * n, i = Math.min(Math.floor(f), n - 1); return t[i] + (t[i + 1] - t[i]) * (f - i); };
})();

interface Pile { p: Province; i: number; most: number; xi: Float32Array; u: Float32Array; s: Float32Array; r: Float32Array }

export class Heap {
  piles: Pile[];
  /** area of grain in each cross-section, and how high its middle stands */
  area = new Float32Array(NX);
  top = new Float32Array(NX);
  /** in each cross-section, how far up a kernel must lie to be seen */
  private seen = new Float32Array(NX);
  /** the kernels at rest come first, `rest` of them; then those in the air */
  out: Float32Array;
  count = 0;
  rest = 0;
  /** how many of each heap were laid at rest, and how many had arrived on their way to another heap */
  private down: number[];
  private come = 0;
  /** kernels in each heap now, and the middle of each heap */
  n: number[];
  at: number[];
  mean = 32.7;
  sum = 1;
  /** the stretch of the pole that is in the picture: heaps that lie outside it are weighed but not laid out */
  from = 0;
  to = 99;
  /** about how far above the heaps a kernel starts to fall */
  drop = 15;
  /** provinces lifted off by hand: 1 on, 0 off */
  on: number[];
  private want: number[];
  private past: { t: number; n: number[] }[] = [];
  private roads: Record<string, { from: Int16Array; to: Int16Array; give: number[]; take: number[] }> = {};
  private wide: number[];

  data: Data;

  constructor(data: Data) {
    this.data = data;
    let s = 20251;
    const rnd = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x6d2b79f5) >>> 0) / 4294967296;
    this.piles = data.p.map((p, i) => {
      const most = Math.max(...p.n, p.e80, p.e25) + 2, f = () => new Float32Array(most), q = { p, i, most, xi: f(), u: f(), s: f(), r: f() };
      for (let k = 0; k < most; k++) {
        // a round heap, thick in the middle, nothing at its foot; no two kernels on the same spot
        q.xi[k] = clamp(spot(((k + 1) * 0.8191725 + i * 0.137) % 1) + (rnd() - 0.5) * 0.075, -1, 1);
        q.u[k] = ((k + 1) * 0.6710436 + i * 0.311) % 1;
        q.s[k] = clamp((((k + 1) * 0.5497005 + i * 0.717) % 1) * 2 - 1 + (rnd() - 0.5) * 0.09, -1, 1);
        q.r[k] = rnd();
      }
      return q;
    });
    const k = data.p.length;
    this.n = Array(k).fill(0);
    this.want = Array(k).fill(0);
    this.down = Array(k).fill(0);
    this.at = data.p.map((p) => p.lat);
    this.wide = Array(k).fill(1);
    this.on = Array(k).fill(1);
    this.out = new Float32Array(SIZE * 60000);
    for (const [key, y] of [["e80", 1980], ["e25", 2025]] as const) this.roads[key] = this.plan(key, y - data.years[0]);
  }
  /** who would have to give to whom if everybody had the same: the shortest way, heap by heap from the south */
  private plan(key: "e80" | "e25", y: number) {
    const P = this.data.p, give = P.map((p) => Math.max(0, p.n[y] - p[key])), take = P.map((p) => Math.max(0, p[key] - p.n[y]));
    const a = give.slice(), b = take.slice(), pairs: [number, number, number][] = [];
    let i = 0, j = 0;
    while (i < P.length && j < P.length) {
      const m = Math.min(a[i], b[j]);
      if (m > 0) pairs.push([i, j, m]), (a[i] -= m), (b[j] -= m);
      if (a[i] <= 0) i++;
      else if (b[j] <= 0) j++;
    }
    const total = pairs.reduce((s, q) => s + q[2], 0), from = new Int16Array(total), to = new Int16Array(total);
    let c = 0;
    for (const [f, t, m] of pairs) for (let k = 0; k < m; k++) (from[c] = f), (to[c++] = t);
    for (let k = total - 1; k > 0; k--) {
      const r = Math.floor(((Math.sin(k * 12.9898) * 43758.5453) % 1 + 1) % 1 * (k + 1));
      [from[k], from[r]] = [from[r], from[k]];
      [to[k], to[r]] = [to[r], to[k]];
    }
    return { from, to, give, take };
  }
  moved(key: "e80" | "e25") {
    return this.roads[key].from.length;
  }
  /** output in a year that may lie between two */
  private yearly(p: Province, y: number, last: number) {
    const i = Math.min(Math.floor(y), last), f = y - i;
    return f < 1e-4 || i >= last ? p.n[i] : p.n[i] * (1 - f) + p.n[i + 1] * f;
  }
  /** where the grain of a year balances with some of the heaps lifted off, from the figures themselves */
  balance(year: number, on = this.on) {
    const y = year - this.data.years[0], last = this.data.years[1] - this.data.years[0];
    let m = 0, w = 0;
    this.data.p.forEach((p, i) => {
      const n = this.yearly(p, y, last) * on[i];
      m += n * this.place(p, y);
      w += n;
    });
    return m / w;
  }
  /** the heap of two provinces still counted as one stands between their capitals */
  private place(p: Province, y: number) {
    if (p.was === null) return p.lat;
    const q = this.data.p.find((o) => o.en === p.with)!, i = clamp(Math.floor(y), 0, q.n.length - 1);
    return q.n[i] > 0 ? p.lat : p.was;
  }

  /**
   * Set the heaps for a year. `share` 0…1: how far the grain has been dealt out equally per head (1980 or 2025 only).
   * `now` in seconds drives what is in the air. Not `whole`: the heaps stay as they were laid last, and only what is in
   * the air goes on; a heap grows slowly enough to be laid in every other picture. Returns whether anything is still moving.
   */
  set(year: number, share: number, now: number, calm = false, whole = true) {
    const D = this.data, y = year - D.years[0], last = D.years[1] - D.years[0], K = this.piles.length;
    const key = year < 2000 ? "e80" : "e25", road = share > 0 ? this.roads[key] : null;
    for (let i = 0; i < K; i++) {
      let n = this.yearly(D.p[i], y, last) * this.on[i];
      if (road) n += road.take[i] * clamp((share - 0.3) / 0.7) - road.give[i] * clamp(share / 0.7);
      this.want[i] = n;
    }
    // what has come or gone in the last moments is still on its way
    const past = this.past;
    if (calm || road) past.length = 0;
    past.push({ t: now, n: this.want.slice() });
    while (past.length > 2 && past[1].t < now - FALL) past.shift();
    const old = past[0], still = past.every((q) => q.n.every((v, i) => Math.abs(v - this.want[i]) < 0.5));

    if (whole) this.heapUp(y, last, old.n, road && share > 0.3 ? Math.ceil(((share - 0.3) / 0.7) * road.from.length) : 0);
    this.fly(y, last, now, road ? share : 0, road, old, past);
    return !still || (!!road && share < 1);
  }
  private heapUp(y: number, last: number, old: number[], come: number) {
    const D = this.data, K = this.piles.length;
    let m = 0, w = 0;
    this.area.fill(0);
    for (let i = 0; i < K; i++) {
      // the heap grows as its kernels land
      const n = Math.min(this.want[i], old[i]);
      this.n[i] = n;
      this.at[i] = this.place(D.p[i], y);
      const r = (this.wide[i] = 1.45 * Math.cbrt(Math.max(n, 40) / 3000)), c = this.at[i], a = Math.max(0, Math.ceil((c - r - X0) / STEP)), b = Math.min(NX - 1, Math.floor((c + r - X0) / STEP)), h = ((n * ROOM) / r) * (15 / 16);
      for (let k = a; k <= b; k++) {
        const q = (X0 + k * STEP - c) / r, v = 1 - q * q;
        this.area[k] += h * v * v;
      }
      m += n * c;
      w += n;
    }
    this.mean = m / Math.max(w, 1);
    this.sum = w;
    // sand finds its own slope
    for (let pass = 0; pass < 2; pass++) for (let k = 1; k < NX - 1; k++) this.area[k] = this.area[k] * 0.5 + (this.area[k - 1] + this.area[k + 1]) * 0.25;
    for (let k = 0; k < NX; k++) {
      const a = this.area[k];
      this.top[k] = a > 0.002 ? level(a) : -DEEP;
      this.seen[k] = a > 0.002 ? 1 - (0.46 * half(a) + 0.03) / a : 0;
    }
    this.come = come;
    this.lay(y, last, old);
  }
  private areaAt(x: number) {
    const f = clamp((x - X0) / STEP, 0, NX - 1.001), k = Math.floor(f);
    return this.area[k] + (this.area[k + 1] - this.area[k]) * (f - k);
  }
  topAt(x: number) {
    return level(Math.max(this.areaAt(x), 1e-5));
  }
  private kinds(p: Province, i0: number) {
    const a = p.mix[i0 * 3] / 100, b = a + p.mix[i0 * 3 + 1] / 100, d = b + p.mix[i0 * 3 + 2] / 100;
    return (v: number) => (v < a ? 0 : v < b ? 1 : v < d ? 2 : 3);
  }
  private lay(y: number, last: number, old: number[]) {
    const o = this.out, cap = o.length / SIZE - 8;
    let c = 0;
    const i0 = Math.min(Math.floor(y + 0.5), last);
    for (const q of this.piles) {
      const { p, i, xi, u, s, r } = q, w = this.wide[i], X = this.at[i], landed = (this.down[i] = Math.max(0, Math.min(q.most, Math.round(Math.min(old[i], this.want[i])))));
      if (X + w < this.from || X - w > this.to) continue;
      const kind = this.kinds(p, i0);
      for (let k = 0; k < landed; k++) {
        const x = X + xi[k] * w;
        if (u[k] < this.seen[((x - X0) / STEP + 0.5) | 0]) continue;
        const A = this.areaAt(x), v = A * u[k], h = half(v), under = (A - v) / (0.46 * h + 0.03);
        if (under > 1) continue;
        if (c >= cap) break;
        const l = level(v), z = s[k] * h, f = A > FULL && v > FULL ? l * (1 - s[k] * s[k]) : l;
        const e = c++ * SIZE;
        o[e] = x; o[e + 1] = f; o[e + 2] = z; o[e + 3] = r[k]; o[e + 4] = kind(r[k]); o[e + 5] = under;
      }
    }
    this.rest = c;
  }
  private fly(y: number, last: number, now: number, share: number, road: Heap["roads"][string] | null, old: { t: number; n: number[] }, past: { t: number; n: number[] }[]) {
    const o = this.out, cap = o.length / SIZE - 8, i0 = Math.min(Math.floor(y + 0.5), last);
    let c = this.rest, air = 0;
    for (let i = 0; i < this.piles.length; i++) air += Math.abs(this.want[i] - old.n[i]);
    const thin = Math.max(1, air / 9000);
    for (const q of this.piles) {
      const { p, i, xi, s, r } = q, w = this.wide[i], X = this.at[i], here = this.want[i], kind = this.kinds(p, i0);
      if (X + w < this.from || X - w > this.to) continue;
      // coming down; one that has landed waits there until the heap is laid again
      if (this.down[i] < here - 0.5 && !road)
        for (let k = this.down[i]; k < Math.min(q.most, Math.round(here)); k++) {
          if (thin > 1 && (k * 0.61803) % 1 > 1 / thin) continue;
          if (c >= cap) break;
          let j = past.length - 1;
          while (j > 0 && past[j - 1].n[i] > k) j--;
          const g = clamp(((now - past[j].t) / FALL - LATE * ((k * 0.7548777) % 1)) / (1 - LATE)), x = X + xi[k] * w * (0.5 + 0.5 * g), H = this.drop * (0.8 + 0.4 * ((k * 0.5698403) % 1)) * (1 - g * g);
          if (g <= 0) continue;
          const A = this.areaAt(x), t = A > FULL ? level(A) * (1 - s[k] * s[k]) : level(Math.max(A, 1e-4));
          const e = c++ * SIZE;
          o[e] = x; o[e + 1] = t + H; o[e + 2] = s[k] * half(Math.max(A, 0.05)) * (0.4 + 0.6 * g); o[e + 3] = r[k] + H * 0.7; o[e + 4] = kind(r[k]); o[e + 5] = -1;
        }
    }
    // on its way from one heap to another
    if (road && share < 1) {
      const T = road.from.length, a = this.come, b = Math.min(T, Math.floor((share / 0.7) * T));
      for (let k = a; k < b && c < cap; k++) {
        const g = clamp((share - (k / T) * 0.7) / 0.3), h1 = (k * 0.7548777) % 1, h2 = (k * 0.5698403) % 1;
        const f = road.from[k], t = road.to[k], x0 = this.at[f] + (h1 - 0.5) * this.wide[f], x1 = this.at[t] + (h2 - 0.5) * this.wide[t], far = Math.abs(x1 - x0);
        const y0 = this.topAt(x0), y1 = this.topAt(x1), x = x0 + (x1 - x0) * g, e = c++ * SIZE, m = this.data.p[f].mix, a0 = m[i0 * 3] / 100, b0 = a0 + m[i0 * 3 + 1] / 100, d0 = b0 + m[i0 * 3 + 2] / 100;
        o[e] = x; o[e + 1] = y0 + (y1 - y0) * g + 4 * g * (1 - g) * (0.7 + far * 0.17) * (0.72 + 0.5 * h2); o[e + 2] = (h2 - 0.5) * 1.6; o[e + 3] = h1 + g * 5; o[e + 4] = h1 < a0 ? 0 : h1 < b0 ? 1 : h1 < d0 ? 2 : 3; o[e + 5] = 0;
      }
    }
    this.count = c;
  }
}
