// Stream-power erosion with slope creep, for bake.py: node erode.mjs in.f64 mask.u8 out.f64 w h k creep steps
import { readFileSync, writeFileSync } from "node:fs";
const [, , inp, msk, out, ws, hs, ks, cs, ss] = process.argv;
const w = +ws, h = +hs, k = +ks, creep = +cs, steps = +ss, n = w * h;
const buf = readFileSync(inp);
let z = new Float64Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const base = readFileSync(msk);
const D = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]].map(([a, b]) => [a * w + b, a && b ? Math.SQRT2 : 1]);
const rec = new Int32Array(n), dist = new Float64Array(n), area = new Float64Array(n), order = new Uint32Array(n), keys = new Float64Array(n);
for (let s = 0; s < steps; s++) {
  for (let p = 0; p < n; p++) (rec[p] = p), (dist[p] = 1), (area[p] = 1), (order[p] = p);
  for (let i = 1; i < h - 1; i++)
    for (let j = 1; j < w - 1; j++) {
      const p = i * w + j;
      let best = 0;
      for (const [o, L] of D) {
        const sl = (z[p] - z[p + o]) / L;
        if (sl > best) (best = sl), (rec[p] = p + o), (dist[p] = L);
      }
    }
  // by height: keys with the index beside them sort far faster than a comparator
  for (let p = 0; p < n; p++) keys[p] = Math.round((z[p] + 10) * 4096) * 2097152 + p;
  keys.sort();
  for (let t = 0; t < n; t++) order[t] = keys[t] % 2097152;
  for (let t = n - 1; t >= 0; t--) if (rec[order[t]] !== order[t]) area[rec[order[t]]] += area[order[t]];
  for (let t = 0; t < n; t++) {
    const p = order[t], r = rec[p];
    if (r !== p && !base[p]) {
      const f = (k * Math.sqrt(area[p])) / dist[p];
      z[p] = (z[p] + f * z[r]) / (1 + f);
    }
  }
  const q = z.slice();
  for (let i = 1; i < h - 1; i++)
    for (let j = 1; j < w - 1; j++) {
      const p = i * w + j;
      z[p] = q[p] + creep * (q[p - w] + q[p + w] + q[p - 1] + q[p + 1] - 4 * q[p]);
    }
}
writeFileSync(out, Buffer.from(z.buffer));
