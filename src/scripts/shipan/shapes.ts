/** The bodies of the board: turned and sawn wood, not quite true, with a bite or two out of the edge. */
export interface Body {
  verts: Float32Array;
  index: Uint32Array;
}
export type Nick = [number, number, number];
const AROUND = 720;

/** rings of points from the rim inwards on top, then down the side; `at` gives the outline, pulled in by `d` */
function body(at: (t: number, d: number) => [number, number], drop: number, bevel: number, nicks: Nick[]): Body {
  // [how far in from the edge, how far down]
  const rows: [number, number][] = [[0.3, 0], [0.12, 0], [0.09, 0], [0.065, 0], [0.045, 0], [0.03, 0], [0.018, 0], [bevel, 0], [bevel * 0.6, bevel * 0.1], [bevel * 0.28, bevel * 0.32], [bevel * 0.08, bevel * 0.65], [0, bevel * 1.1], [0, drop * 0.5], [0, drop * 0.8], [0, drop]];
  const n = rows.length, P = new Float32Array((n * AROUND + 1) * 3);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < AROUND; i++) {
      const t = i / AROUND, [d, down] = rows[j];
      const wob = 0.0016 * (Math.sin(t * 81.7) + Math.sin(t * 201.1 + 2)) * (1 - Math.min(1, d / 0.05));
      let [x, z] = at(t, d + wob + 0.0016), y = -down;
      for (const [nx, nz, r] of nicks) {
        const q = Math.hypot(x - nx, z - nz) / (r * 1.15);
        if (q >= 1 || y < -drop * 0.85) continue;
        const k = (1 - q * q) ** 1.4, [ix, iz] = at(t, 0.05);
        y = Math.min(y, -k * drop * 0.42);
        x += (ix - x) * k * 0.42;
        z += (iz - z) * k * 0.42;
      }
      P.set([x, y, z], (j * AROUND + i) * 3);
    }
  const mid = n * AROUND;
  P.set([0, 0, 0], mid * 3);
  const idx: number[] = [];
  for (let i = 0; i < AROUND; i++) {
    const k = (i + 1) % AROUND;
    idx.push(mid, k, i);
    for (let j = 0; j < n - 1; j++) {
      const a = j * AROUND + i, b = j * AROUND + k, c = a + AROUND, d = b + AROUND;
      idx.push(a, b, c, b, d, c);
    }
  }
  // normals from the faces round each point
  const N = new Float32Array(P.length);
  for (let f = 0; f < idx.length; f += 3) {
    const [a, b, c] = [idx[f] * 3, idx[f + 1] * 3, idx[f + 2] * 3];
    const u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0];
    for (const q of [a, b, c]) (N[q] += x), (N[q + 1] += y), (N[q + 2] += z);
  }
  const verts = new Float32Array((P.length / 3) * 6);
  for (let i = 0; i < P.length / 3; i++) {
    const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1;
    for (let c = 0; c < 3; c++) (verts[i * 6 + c] = P[i * 3 + c]), (verts[i * 6 + 3 + c] = N[i * 3 + c] / l);
  }
  return { verts, index: new Uint32Array(idx) };
}

export const round = (r: number, drop: number, nicks: Nick[] = []) => body((t, d) => [-Math.sin(t * 2 * Math.PI) * (r - d), Math.cos(t * 2 * Math.PI) * (r - d)], drop, 0.011, nicks);
export const square = (e: number, drop: number, nicks: Nick[] = []) =>
  body(
    (t, d) => {
      const s = e - d, q = Math.floor(t * 4), f = (t * 4 - q) * 2 - 1, c = 0.022;
      // along one side, its corners eased
      const over = Math.max(0, Math.abs(f) * s - (s - c)), x = Math.sign(f) * (Math.min(Math.abs(f) * s, s - c) + Math.sin(Math.min(1, over / c) * (Math.PI / 4)) * c), z = s - c + Math.cos(Math.min(1, over / c) * (Math.PI / 4)) * c;
      return q === 0 ? [-x, z] : q === 1 ? [-z, -x] : q === 2 ? [x, -z] : [z, x];
    },
    drop,
    0.013,
    nicks,
  );
