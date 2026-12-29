"""The loess hills behind the cylinders: imagined ground, cut by running water.

    python -I tools/silt/land.py <work folder>

A tilted, bumpy plateau is worn down by the stream-power law on a coarse grid, refined, and worn again, so the
gullies branch the way real ones do. Then what is particular to loess: below a sharp shoulder the gullies have
steep walls. The same ground is written three ways: bare; terraced, with dams across the gullies; and the numbers
that say where and in what order terraces, dams and plants came (land.npz). Metres; x to the right, y away.
"""
import sys, time
from pathlib import Path
import cv2, numpy as np
from scipy import sparse
from scipy.ndimage import distance_transform_edt, label
from scipy.sparse.linalg import splu

OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(1919)
X0, X1, Y0, Y1 = -4400.0, 4400.0, 900.0, 7300.0
t0 = time.time()


def noise(shape, cell, seed, octaves=4, rough=0.5):
    r, out, amp = np.random.default_rng(seed), np.zeros(shape, "f"), 1.0
    for _ in range(octaves):
        n = (int(shape[0] / cell) + 3, int(shape[1] / cell) + 3)
        g = cv2.resize(r.normal(0, 1, n).astype("f"), None, fx=cell, fy=cell, interpolation=cv2.INTER_CUBIC)
        a, b = r.integers(0, max(1, int(cell)), 2)
        out += amp * g[a:a + shape[0], b:b + shape[1]]
        amp *= rough; cell = max(1.0, cell / 2)
    return out


N8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def fill(h, eps=0.02):
    """no hollows: every cell gets a way down to the river's edge (priority flood)"""
    import heapq
    H, W = h.shape
    z = h.ravel().tolist(); done = bytearray(H * W)
    heap = [(z[j], j) for j in range(W)]
    for _, j in heap: done[j] = 1
    heapq.heapify(heap)
    pop, push = heapq.heappop, heapq.heappush
    while heap:
        v, k = pop(heap)
        i, j = divmod(k, W)
        for a, b in N8:
            u, w = i + a, j + b
            if 0 <= u < H and 0 <= w < W:
                q = u * W + w
                if not done[q]:
                    done[q] = 1
                    if z[q] < v + eps: z[q] = v + eps
                    push(heap, (z[q], q))
    return np.array(z, "f").reshape(H, W)


def receivers(h, dx):
    """each cell's steepest way down; the river's edge (row 0) and pits keep to themselves"""
    H, W = h.shape
    p = np.pad(h, 1, constant_values=1e9)
    best, rec, dist = np.zeros((H, W), "f"), np.arange(H * W).reshape(H, W), np.full((H, W), dx, "f")
    idx = np.arange(H * W).reshape(H, W)
    for a, b in N8:
        d = dx * (1.41421 if a and b else 1.0)
        s = (h - p[1 + a:1 + a + H, 1 + b:1 + b + W]) / d
        m = s > best
        best[m], rec[m], dist[m] = s[m], (idx + a * W + b)[m], d
    rec[0] = idx[0]
    return rec.ravel(), dist.ravel(), best


def drain(h, dx):
    rec, dist, slope = receivers(h, dx)
    n = rec.size
    order = np.argsort(h.ravel(), kind="stable")  # low to high: a receiver always comes first
    pos = np.empty(n, int); pos[order] = np.arange(n)
    go = rec != np.arange(n)
    return rec, dist, slope, order, pos, go


def area(d, n, dx, rain=None):
    rec, _, _, order, pos, go = d
    i = np.flatnonzero(go)
    M = sparse.csc_matrix((np.r_[np.ones(n), -np.ones(len(i))], (np.r_[np.arange(n), pos[rec[i]]], np.r_[np.arange(n), pos[i]])), (n, n))
    b = np.full(n, dx * dx) if rain is None else rain.ravel()[order] * dx * dx
    a = splu(M, permc_spec="NATURAL", diag_pivot_thresh=0).solve(b)
    out = np.empty(n); out[order] = a
    return out


def wear(h, dx, steps, dt, K, m=0.45, D=0.02, up=0.0):
    H, W = h.shape
    n = h.size
    for step in range(steps):
        if step % (6 if dx > 20 else 12) == 0:
            h = fill(h)
        d = drain(h, dx)
        A = area(d, n, dx)
        rec, dist, _, order, pos, go = d
        c = np.where(go, K * dt * A ** m / dist, 0)
        i = np.flatnonzero(go)
        M = sparse.csc_matrix((np.r_[1 + c[order], -c[i]], (np.r_[np.arange(n), pos[i]], np.r_[np.arange(n), pos[rec[i]]])), (n, n))
        up_ = np.repeat(up * dt * (0.52 + 1.05 * np.linspace(0, 1, H)[:, None]), W, 1); up_[0] = 0
        x = splu(M, permc_spec="NATURAL", diag_pivot_thresh=0).solve((h + up_).ravel()[order])
        g = np.empty(n); g[order] = x
        h = g.reshape(H, W).astype("f")
        q = np.pad(h, 1, mode="edge")
        lap = (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:] - 4 * h)
        row0 = h[0].copy(); h = h + np.float32(min(0.24, D * dt / dx ** 2)) * lap; h[0] = row0
    return h


def at(dx):
    return int(round((Y1 - Y0) / dx)) + 1, int(round((X1 - X0) / dx)) + 1


# ---- the plateau, and forty thousand years of rain
dx = 32.0
H, W = at(dx)
y = np.linspace(Y0, Y1, H)[:, None]
h = 60 + 0.030 * (y - Y0) + 12 * noise((H, W), 26, 5, 4, 0.55) + 2.2 * noise((H, W), 4, 6, 2)
h = np.maximum(h, 4).astype("f"); h[0] = 0
for dx, steps, dt, K, D in ((32.0, 84, 2200, 7.4e-5, 0.030), (16.0, 26, 800, 7.4e-5, 0.024), (8.0, 12, 300, 7.4e-5, 0.020)):
    H, W = at(dx)
    if h.shape != (H, W):
        h = cv2.resize(h, (W, H), interpolation=cv2.INTER_CUBIC) + 0.5 * noise((H, W), 8, 50 + int(dx), 3).astype("f") * (np.arange(H)[:, None] > 0)
        h[0] = 0
    h = wear(h, dx, steps, dt, K, D=D, up=1.25e-3)
    print(dx, h.shape, "relief", round(float(h.min())), round(float(h.max())), f"{time.time() - t0:.0f}s", flush=True)

# ---- loess: a smooth slope above the shoulder, a steep-walled gully below it
dx = 4.0
H, W = at(dx)
h = cv2.resize(h, (W, H), interpolation=cv2.INTER_CUBIC)
h = cv2.GaussianBlur(h, (0, 0), 2.2) + 0.35 * noise((H, W), 24, 71, 4, 0.55).astype("f")
h[0] = 0
h = fill(h, 0.005)
d = drain(h, dx)
A = area(d, h.size, dx).reshape(H, W)
rec = d[0]
deep = 36 * np.clip((np.log10(np.maximum(A, 1)) - 3.75) / 2.3, 0, 1) ** 0.75
deep *= np.clip(h / 40, 0, 1)
bed = np.where(deep > 0.5, h - deep, 1e6).astype("f")
# the river has undercut its bank: a bluff, breached where a gully comes down to the water
yy = np.arange(H)[:, None] * dx
h = h + (24 * np.clip(yy / 60, 0, 1) ** 0.6 * np.clip(1.15 - yy / 2600, 0.12, 1) * np.clip(0.8 + 0.5 * noise((H, W), 60, 74, 2), 0.25, 1.25)).astype("f"); h[0] = 0
wall = bed.copy()
tan = np.float32(1.25) * (1 + 0.22 * np.clip(noise((H, W), 14, 72, 3), -1.6, 1.6)).astype("f")
for _ in range(26):
    q = np.pad(wall, 1, constant_values=1e6)
    for a, b in N8:
        s = dx * (1.41421 if a and b else 1.0)
        wall = np.minimum(wall, q[1 + a:1 + a + H, 1 + b:1 + b + W] + tan * s)
gully = np.clip((h - wall) / 8, 0, 1)
bare = np.minimum(h, wall)
rill = noise((H, W), 9, 73, 4, 0.62).astype("f")
bare += 0.9 * rill * gully - 0.25 * np.abs(rill) * (1 - gully)
bare = cv2.GaussianBlur(bare, (0, 0), 0.6); bare[0] = 0
print("gullies", f"{(gully > 0.2).mean():.2f}", f"{time.time() - t0:.0f}s", flush=True)

# ---- terraces: level steps on the slopes above the shoulder, field by field
gy, gx = np.gradient(cv2.GaussianBlur(bare, (0, 0), 3), dx)
slope = np.hypot(gx, gy)
sites = np.c_[rng.uniform(0, H, 2600), rng.uniform(0, W, 2600)]
seed = np.ones((H, W), bool); ids = np.zeros((H, W), int)
si = sites.astype(int); seed[si[:, 0], si[:, 1]] = False; ids[si[:, 0], si[:, 1]] = np.arange(1, 2601)
wob = [np.clip(np.arange(n).reshape(s) + 9 * noise((H, W), 22, 80 + k, 3), 0, n - 1).astype(int) for k, (n, s) in enumerate(((H, (-1, 1)), (W, (1, -1))))]
near = distance_transform_edt(seed, return_distances=False, return_indices=True)
patch = ids[near[0], near[1]][wob[0], wob[1]]
fit = np.clip((slope - 0.05) / 0.05, 0, 1) * np.clip((0.62 - slope) / 0.12, 0, 1) * (1 - np.clip(gully * 2.2, 0, 1)) * (bare > 12)
share = np.bincount(patch.ravel(), fit.ravel(), 2601) / np.maximum(1, np.bincount(patch.ravel(), minlength=2601))
keep = (share > 0.28) & (rng.random(2601) < 0.90)
ter = keep[patch] * np.clip(fit * 1.5, 0, 1)
ter = cv2.GaussianBlur(ter.astype("f"), (0, 0), 0.8)
STEP = 7.4
s = cv2.GaussianBlur(bare, (0, 0), 4.0)
k = s / STEP; f = k - np.floor(k)
flat = (np.floor(k) + np.clip((f - 0.74) / 0.26, 0, 1)) * STEP
riser = ((f > 0.72) * ter).astype("f")
order1 = rng.random(2601)[patch]  # when each field was cut

# ---- dams: across the gullies that open towards us, the silt behind them level
A2 = A.copy()
cand = np.argwhere((A > 9e4) & (A < 9e5) & (gully > 0.55) & (np.arange(H)[:, None] * dx < 4200) & (np.arange(H)[:, None] * dx > 160))
rng.shuffle(cand)
up = [[] for _ in range(1)]
donors = {}
order_hi = d[3]
dams, taken = [], np.zeros((H, W), bool)
rec2 = rec.reshape(H, W)
fill = bare.copy(); dam = np.zeros((H, W), "f"); order2 = np.zeros((H, W), "f")
from collections import deque
for (i, j) in cand:
    if len(dams) >= 46: break
    if taken[max(0, i - 40):i + 40, max(0, j - 40):j + 40].any(): continue
    crest = bare[i, j] + rng.uniform(11, 19)
    # everything upstream of the dam and below its crest, reached without leaving the gully
    todo, seen = deque([(i, j)]), {(i, j)}
    while todo and len(seen) < 9000:
        a, b = todo.popleft()
        for p, q in N8:
            u, v = a + p, b + q
            if 0 < u < H - 1 and 0 < v < W - 1 and (u, v) not in seen and bare[u, v] < crest and (rec2[u, v] == a * W + b or (gully[u, v] > 0.1 and bare[u, v] >= bare[i, j] - 0.5 and (u - i) * (u - i) + (v - j) * (v - j) > 4)):
                seen.add((u, v)); todo.append((u, v))
    if not 60 < len(seen) < 8000: continue
    s_ = np.array(list(seen))
    fill[s_[:, 0], s_[:, 1]] = np.maximum(fill[s_[:, 0], s_[:, 1]], crest - 1.2)
    dam[s_[:, 0], s_[:, 1]] = 1
    order2[s_[:, 0], s_[:, 1]] = 0.15 + 0.7 * rng.random()
    taken[i, j] = True; dams.append((i, j, crest))
    # the wall itself: a bank across the gully, just below the pond
    a, b = divmod(int(rec2[i, j]), W); v = np.array([a - i, b - j], float); v /= np.hypot(*v) + 1e-9
    ii, jj = np.mgrid[max(0, i - 30):min(H, i + 31), max(0, j - 30):min(W, j + 31)]
    along, across = (ii - i) * v[0] + (jj - j) * v[1], np.abs((ii - i) * v[1] - (jj - j) * v[0])
    body = crest + 0.6 - np.maximum(0, np.abs(along - 1.5) - 1.2) * dx * 0.62
    on = (body > fill[ii, jj]) & (across < 26) & (bare[ii, jj] < crest + 0.5)
    fill[ii, jj] = np.where(on, body, fill[ii, jj]); dam[ii, jj] = np.where(on, 2, dam[ii, jj])
    order2[ii, jj] = np.where(on, order2[i, j], order2[ii, jj])
built = np.where(dam > 0, fill, bare * (1 - ter) + flat * ter)
print("terraced", f"{(ter > 0.5).mean():.2f}", "dams", len(dams), f"{time.time() - t0:.0f}s", flush=True)

# ---- plants: gully floors and shaded slopes first, bare walls last
wet = np.clip((np.log10(np.maximum(cv2.GaussianBlur(A.astype("f"), (0, 0), 3), 1)) - 2.6) / 2.4, 0, 1)
shade = np.clip(0.5 + 0.9 * gx / np.maximum(0.25, slope + 0.1), 0, 1)
gn = np.hypot(*np.gradient(bare, dx))
steep = np.clip((gn - 0.85) / 0.6, 0, 1)
order3 = 0.52 - 0.30 * wet - 0.10 * shade + 0.34 * steep + 0.11 * noise((H, W), 30, 90, 4, 0.6)
rank = np.interp(order3, np.quantile(order3, np.linspace(0, 1, 101)), np.linspace(0, 1, 101)).astype("f")
np.savez_compressed(OUT / "land.npz", bare=bare.astype("f4"), built=built.astype("f4"), ter=ter.astype("f4"), riser=riser, gully=gully.astype("f4"), dam=dam, patch=patch.astype("i2"), o1=order1.astype("f4"), o2=order2, o3=rank, steep=steep.astype("f4"), wet=wet.astype("f4"), frame=np.array([X0, X1, Y0, Y1, dx]))

# a look from above
def hill(z):
    a, b = np.gradient(z, dx); n = np.sqrt(1 + a * a + b * b)
    return np.clip((0.72 + 0.55 * b + 0.28 * a) / n, 0, 1.2)
im = np.vstack([np.dstack([hill(bare) * v for v in (150, 185, 215)]), np.dstack([hill(built) * v for v in (130, 190, 205)]) * (1 - 0.35 * (dam > 0)[..., None])])
cv2.imwrite(str(OUT / "land.jpg"), cv2.resize(np.clip(im, 0, 255).astype("uint8"), None, fx=0.8, fy=0.8, interpolation=cv2.INTER_AREA), [1, 88])
print("done", f"{time.time() - t0:.0f}s")
