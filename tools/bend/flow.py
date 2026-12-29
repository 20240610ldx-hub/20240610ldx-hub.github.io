"""Where the rain goes today: the ground from above Shigu to the head of the Red River, every 120 m cell sent downhill.

    BEND_WORK=… python -X utf8 tools/bend/flow.py <out.npz>

Priority flood (Barnes et al. 2014) on the lowest 30 m height in each cell, seeded along the whole edge of the data, so
every hollow fills to its lowest lip and spills there. Keeps each cell's outlet on the edge and the area above it."""
import heapq, sys, time
import numpy as np, rasterio
from land import WORK, O

t0 = time.time()
F = 4
with rasterio.open(WORK + "/dem_utm47_30m.tif") as d:
    t = d.transform; a = d.read(1)
h, w = a.shape[0] // F, a.shape[1] // F
z = a[:h * F, :w * F].reshape(h, F, w, F).min((1, 3)).astype("f4")
Z = z.ravel().tolist(); N = h * w
down = np.full(N, -1, "i4").tolist(); seen = bytearray(N); q = []; order = []
for i in list(range(w)) + list(range(N - w, N)) + list(range(0, N, w)) + list(range(w - 1, N, w)):
    if not seen[i]: seen[i] = 1; q.append((Z[i], 0, i))
heapq.heapify(q); k = 1
st = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
pop, push = heapq.heappop, heapq.heappush
while q:
    lev, _, i = pop(q); order.append(i); r, c = divmod(i, w)
    for dr, dc in st:
        y, x = r + dr, c + dc
        if 0 <= y < h and 0 <= x < w:
            j = y * w + x
            if not seen[j]:
                seen[j] = 1; down[j] = i; k += 1
                push(q, (Z[j] if Z[j] > lev else lev, k, j))
down = np.array(down, "i4"); order = np.array(order, "i4")
acc = np.ones(N, "i4").tolist(); D = down.tolist()
for i in order[::-1].tolist():
    if D[i] >= 0: acc[D[i]] += acc[i]
out = np.arange(N, dtype="i4").tolist()
for i in order.tolist():
    if D[i] >= 0: out[i] = out[D[i]]
acc = np.array(acc, "i4").reshape(h, w); out = np.array(out, "i4").reshape(h, w)
x0, y1 = (t.c - O[0]) / 1000, (t.f - O[1]) / 1000; c = F * .03
np.savez_compressed(sys.argv[1], z=z, acc=acc, out=out, down=down.reshape(h, w), x0=x0, y1=y1, c=c)
u, n = np.unique(out, return_counts=True); s = np.argsort(-n)[:30]
print(h, w, "west", round(x0, 1), "north", round(y1, 1), "east", round(x0 + w * c, 1), "south", round(y1 - h * c, 1), round(time.time() - t0, 1), "s")
for i in s: r, cc = divmod(int(u[i]), w); print(f"outlet e {x0 + (cc + .5) * c:7.1f} n {y1 - (r + .5) * c:7.1f} z {z[r, cc]:6.0f}  {n[i] * c * c:8.0f} km2")
