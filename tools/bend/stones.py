"""stones.py name width height lo hi seed scale [dark]: a hundred pebbles laid out on the page, limestone to the left.
The first `lo` from the left are limestone, those up to `hi` are only outlined, the rest are other rock."""

import sys

import numpy as np
from land import save
from pebble import Canvas

TAG, W, H, LO, HI, SEED, K = sys.argv[1], *map(int, sys.argv[2:8])
DARK = "dark" in sys.argv
rg = np.random.default_rng(SEED)
SS = 3
Z = K * SS
N = 100
PAD = 10
# size: many middling, a few large; packed loosely and left as they fall
r = np.exp(rg.normal(0, 0.25, N))
el = rg.uniform(0.70, 0.97, N)
th = rg.uniform(0, np.pi, N)
r *= np.sqrt(0.735 * W * H / np.sum(np.pi * r * r * el))
r = np.clip(r, 0, H * 0.20)
ny = max(3, round(np.sqrt(N * H / W) * 1.02))
nx = N / ny
p = np.array(
    [
        [
            (i // ny + 0.5 + rg.uniform(-0.3, 0.3) + 0.25 * ((i % ny) % 2)) * W / np.ceil(nx),
            (i % ny + 0.5 + rg.uniform(-0.25, 0.25)) * H / ny,
        ]
        for i in range(N)
    ]
)


def reach(i, a):
    c, s = np.cos(a - th[i]), np.sin(a - th[i])
    return r[i] * el[i] / np.sqrt((el[i] * c) ** 2 + s**2)  # half-width of the pebble in a direction


for it in range(1400):
    dx = p[None, :, 0] - p[:, None, 0]
    dy = p[None, :, 1] - p[:, None, 1]
    ds = np.hypot(dx, dy) + 1e-6
    a = np.arctan2(dy, dx)
    I = np.arange(N)[:, None]
    need = reach(I, a) + reach(np.arange(N)[None], a + np.pi) + 1.6
    ov = np.maximum(need - ds, 0)
    np.fill_diagonal(ov, 0)
    p[:, 0] -= (ov * dx / ds).sum(1) * 0.30
    p[:, 1] -= (ov * dy / ds).sum(1) * 0.30
    p += rg.normal(0, 0.25 * max(0, 1 - it / 500), p.shape)
    th += rg.normal(0, 0.03 * max(0, 1 - it / 500), N)
    for k, L in ((0, W), (1, H)):
        m = np.array([reach(i, 0 if k == 0 else np.pi / 2) for i in range(N)])
        p[:, k] = np.clip(p[:, k], m, L - m)
o = np.argsort(p[:, 0])
kind = np.empty(N, int)
kind[o[:LO]] = 0
kind[o[LO:HI]] = 1
kind[o[HI:]] = 2
CW, CH = (W + 2 * PAD) * Z, (H + 2 * PAD) * Z
cv = Canvas(CH, CW, Z, DARK)
for i in range(N):
    cv.pebble(*(p[i] + PAD) * Z, r[i], el[i], th[i], kind[i], rg)
save(f"{TAG}.png", *cv.done(), ((W + 2 * PAD) * K, (H + 2 * PAD) * K))
print(
    TAG,
    [(kind == k).sum() for k in range(3)],
    "edges",
    [round(float((p[o[k - 1], 0] + p[o[min(k, 99)], 0]) / 2)) for k in (LO, HI)],
)
