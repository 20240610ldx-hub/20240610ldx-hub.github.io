"""caves.py name css_width scale left right up base top [dark]: the hillside west of Shigu cut open, seen from the north bank looking a
little west of south (east to the left; left and right in kilometres from the river). There is no foreshortening here at all:
everything, near or far, stands at its true height, drawn `up` times. The caves are set on the cut slope by their heights."""

import json
import sys
import time

import numpy as np
from land import (
    WORK,
    Dem,
    G,
    hx,
    light,
    mix,
    noise,
    pick,
    project,
    ramp,
    save,
    shadow,
    streaks,
)
from scipy import ndimage as ndi

t0 = time.time()
from pebble import Canvas

TAG = sys.argv[1]
CSS, K, X0, X1, UP, BASE, TOP = map(float, sys.argv[2:9])
DARK = "dark" in sys.argv
D = Dem(box=(-30000, -36000, 34000, 30000))
SS = 2
W = int(CSS * K)
S = W * SS
ds = (X1 - X0) * 1000 / S
x = X0 * 1000 + ds * (np.arange(S) + 0.5)
J = lambda k: np.array(json.load(open(f"{WORK}/../lines/{k}.json", encoding="utf-8"))["points"])[:, :2]
TH = np.radians(14)
ax = np.array([-np.cos(TH), np.sin(TH)])
fw = np.array([-np.sin(TH), -np.cos(TH)])
P0 = np.array([100.0, 2400.0]) + fw * 200  # the one bearing from which the divide is seen past the nearer hills
# the near edge: down the middle of the river as far as Shigu, then straight up the hillside to the west
B = J("jinsha_below_shigu")[:260] - P0
bx, bd = B @ ax, B @ fw
SH = -150.0
bins = np.arange(-6900, SH + 100, 100.0)
south = np.array([bd[np.abs(bx - b) < 120].max() if (np.abs(bx - b) < 120).any() else np.nan for b in bins])
ok = ~np.isnan(south)  # where the river doubles back, its southern bank
edge = np.where(x < SH, np.interp(x, bins[ok], south[ok]), 0)
edge = G(edge, 150 / ds)
water = (x < SH) & (x > bins[ok][0])
dd = 12.0
d = np.arange(0, 21000, dd)
dn = edge + d[:, None]
E, N = P0[0] + x * ax[0] + dn * fw[0], P0[1] + x * ax[1] + dn * fw[1]
z = D.at(E, N)
wat = D.at(E, N, "w")
cell = (dd, ds)
hill = x > 0
g0 = np.where(water, 1817.0, np.maximum(G(z[0], 25 / ds), 1817))
g0 = G(g0, 14 / ds)
near = np.clip(d / 260, 0, 1)[:, None]
z = np.maximum(g0 + (z - g0) * near**0.8, 1815)
st, slope = streaks(z, cell, 3, 22, 0.9)
n3, n4 = noise(z.shape, (60 / dd, 60 / ds), 31), noise(z.shape, (24 / dd, 24 / ds), 32)
zf = z + (st * 3.4 + n3 * 3 + n4 * 2) * np.clip(slope * 2.2 - 0.12, 0, 1.15)
big, mid = G(z, (330 / dd, 330 / ds)), G(z, (75 / dd, 75 / ds))
sun = np.array([-0.44, -0.68, 0.59])
sun /= np.linalg.norm(sun)
ha = np.hypot(*sun[:2])
Lb, Lm, Lf = light(big, cell, 3.0, sun), light(mid, cell, 2.2, sun), light(zf, cell, 1.4, sun)
q = 3
sh = ndi.zoom(G(shadow(mid[::q, ::q], (dd * q, ds * q), 1.0, sun[:2] / ha, 0.52, 6000), 2), q, order=1)
sh = np.pad(sh, [(0, max(0, z.shape[0] - sh.shape[0])), (0, max(0, z.shape[1] - sh.shape[1]))], mode="edge")[
    : z.shape[0], : z.shape[1]
]
ao = np.clip((z - G(z, (200 / dd, 200 / ds))) / 65, -1, 1)
lum = 0.34 * Lb + 0.34 * Lm + 0.32 * Lf
lum = np.clip((lum + 0.05) / 0.97, 0, 1) * (1 - 0.42 * sh) + 0.14 * ao
el = np.clip((z - 1817) / 1700, 0, 1)
lum = np.clip(0.5 + (lum - 0.5) * (0.85 + 0.4 * el) * 1.42, 0, 1)
wood = (
    np.clip(1 - np.abs(z - 2750) / 750, 0, 1)
    * np.clip(slope * 4 - 0.3, 0, 1)
    * np.clip(0.75 + noise(z.shape, (240 / dd, 240 / ds), 21) * 0.6, 0, 1)
)
leaf = noise(z.shape, (0.8, 1.2), 11)
lum += leaf * 0.05 * wood
LIT = [(0, "#bdbda6"), (0.3, "#c3bb9b"), (0.55, "#d1c3a1"), (0.8, "#e2d6bb"), (1, "#f3ecde")]
DIM = [(0, "#55645d"), (0.35, "#4a5a5d"), (0.7, "#525c72"), (1, "#666c88")]
v = noise(z.shape, (120 / dd, 120 / ds), 5) * 0.04 + noise(z.shape, (380 / dd, 380 / ds), 6) * 0.05
lit, dim = ramp(el + v, LIT), ramp(el + v, DIM)
green = np.array([0.78, 0.86, 0.72])
lit = lit * (1 - wood[..., None] * 0.6 * (1 - green))
dim = dim * (1 - wood[..., None] * 0.7 * (1 - green))
col = mix(dim, lit, np.clip(lum, 0, 1) ** 1.05)
wet = np.clip((G(np.clip(wat * 1.7 - 0.4, 0, 1), (20 / dd, 20 / ds)) - 0.4) * 6, 0, 1) * (z < 1850)
wet = np.maximum(wet, water[None] * (d < 130)[:, None] * (z < 1822))
jade = hx("#5f938b")
col = mix(col, np.broadcast_to(jade, col.shape), wet)
paper = hx("#14161b") if DARK else hx("#ebe7e1")
air = hx("#2a303e") if DARK else hx("#dcdde0")
if DARK:
    col = np.clip(col * 0.70, 0, 1) ** 1.18 * np.array([0.93, 1.0, 1.10])
hz = 1 - np.exp(-((np.maximum(d - 1500, 0) / 7000) ** 1.2))
hz = np.clip(hz[:, None] + 0.10 * np.clip(1 - (z - 1817) / 300, 0, 1) * np.clip(d[:, None] / 2500, 0, 1), 0, 0.95)
col = mix(col, air + (paper - air) * np.clip(d / 15000, 0, 1)[:, None, None], hz)
px = 1 / ds
py = px * UP
H = int((TOP - BASE) * py / SS) * SS
Q = project((z - BASE) * py, H)
rgb = pick(col, Q)
a = (~np.isnan(Q)).astype("f4") * np.clip((d[-1] - np.nan_to_num(Q) * dd) / 6000, 0, 1)
gy = (g0 - BASE) * py
rows = np.arange(H)[:, None] + 0.5
cut = rows < gy[None]
u = K / 2
dep = (gy[None] - rows) / SS / K
nr = lambda s_, sd: (lambda q_: q_ / q_.std())(G(np.random.default_rng(sd).standard_normal((H, S)).astype("f4"), s_))
fine, grit, cloud = nr(0.7 * u, 4), nr((1.5 * u, 1.7 * u), 8), nr(60 * u, 10)
soil = np.exp(-dep / 7)
deep = 1 - np.exp(-dep / 90)
# limestone: beds a little tilted, cracked across, and standing out or worn back one from the next
xx = np.arange(S)[None] / SS / K
yy = rows / SS / K
warp = nr((40 * u, 90 * u), 12) * 3.4 + nr((9 * u, 22 * u), 13) * 0.8
bed = yy + xx * 0.10 + warp
cuts = np.cumsum(np.random.default_rng(5).choice([5.5, 8, 11, 17, 24], 200, p=[0.2, 0.25, 0.25, 0.2, 0.1])) - 60
kb = np.clip(np.searchsorted(cuts, bed), 1, 199)
lo, up_ = cuts[kb - 1], cuts[kb]
hard = np.random.default_rng(7).random(200)[kb]
joint = np.random.default_rng(6).random((200, 80))
pitch = 34 + 60 * hard
xj = (xx + kb * 17.3 + warp * 0.8) / pitch
kj = np.floor(xj).astype(int)
crack = np.minimum(np.abs(xj - kj - 0.12 - 0.7 * joint[kb, kj % 80]) * pitch, 9)
rock = (
    0.055 * (hard - 0.5) * 2
    - 0.15 * np.exp(-((np.minimum(bed - lo, up_ - bed) / 0.7) ** 2)) * (0.35 + 0.75 * hard)
    - 0.10 * np.exp(-((crack / 0.5) ** 2)) * (hard > 0.45)
    + 0.05 * np.exp(-(((up_ - bed) / 2.2) ** 2))
)
body = np.clip((dep - 5) / 12, 0, 1)
tone = (
    0.52
    + 0.16 * deep
    + 0.042 * fine
    + 0.030 * grit * (1 + 2 * soil)
    + 0.02 * cloud
    - 0.24 * np.exp(-dep / 2)
    - 0.10 * soil
    + rock * body * (1 - 0.35 * deep)
)
FACE = (
    [(0, "#3a3129"), (0.35, "#867a66"), (0.6, "#beb09a"), (0.8, "#d8cebd"), (1, "#ebe4d8")]
    if not DARK
    else [(0, "#0f0d0b"), (0.35, "#35322d"), (0.6, "#4c483f"), (0.8, "#5a554b"), (1, "#6e6759")]
)
face = ramp(np.clip(tone, 0, 1), FACE)
lev = (1817 - BASE) * py
fade = np.clip(rows / lev, 0, 1) ** 1.2
rgb = np.where(cut[..., None], face, rgb)
a = np.where(cut, fade * (1 - 0.10 * deep), a)
sl = np.sqrt(1 + np.gradient(gy) ** 2)
line = np.clip(1.15 * u * SS / 2 + 0.6 - np.abs(rows - gy[None]) / sl, 0, 1) * 0.85
wl = water[None]
rgb = mix(
    rgb,
    np.where(wl[..., None], hx("#2f7f78") if not DARK else hx("#6fc0b4"), hx("#2b2620") if not DARK else hx("#cfc6b6")),
    line,
)
a = np.maximum(a, line * 0.85)
side = np.clip(np.minimum(np.arange(S), S - 1 - np.arange(S)) / ((44 if CSS > 500 else 20) * K * SS), 0, 1)
a = a * (side**2 * (3 - 2 * side))[None]
top = np.clip((H - rows[:, 0]) / (34 * K * SS), 0, 1)
a = a * (top**2 * (3 - 2 * top))[:, None]
# the caves: a dark way in from the slope, river pebbles on its floor; drawn many times their size
big_ = 1 if CSS > 500 else 0.54
LC, HC = 58 * big_, 19 * big_


def at(m):  # where the slope passes that height, with the most rock above for a roof
    i = np.nonzero(hill[1:] & (g0[1:] >= m) & (g0[:-1] < m))[0] + 1
    run, lip_ = int(LC * 1.05 * SS * K), int(HC * 0.9 * SS * K)
    i = i[i + run < S - 6 * SS * K]
    return float(x[max(i, key=lambda q_: min(g0[q_ + lip_ : q_ + run].min(), m + HC * 1.5 * SS * K / py) - q_ * 1e-3)])


cv = Canvas(H, S, SS * K, DARK)
rg = np.random.default_rng(4)
CAVES = (2285, 2905, 3320)
xp = xx[0] * 1.0
yp = (H - rows[:, 0]) / SS / K
for k, m in enumerate(CAVES):
    cx, cy = (at(m) - x[0]) * px / SS / K, (TOP - m) * py / SS / K
    w = np.clip((xp - cx) / LC, -1, 2)
    roof = (
        HC
        * np.sqrt(np.clip(1 - np.clip(w, 0, 1) ** 2.2, 0, 1))
        * (1 + 0.05 * np.interp(xp, np.linspace(cx, cx + LC, 7), rg.normal(0, 1, 7)))
        + 0.6
    )
    fl = 1.4 * np.interp(xp, np.linspace(cx, cx + LC, 7), rg.normal(0, 0.5, 7)) - 3.2 * np.clip(w, 0, 1) ** 2
    hY = cy - yp[:, None]
    ins = (
        np.clip((hY - fl) * SS * K / 2 + 0.5, 0, 1)
        * np.clip((roof - hY) * SS * K / 2 + 0.5, 0, 1)
        * np.clip((xp - cx + 3) * SS * K / 3, 0, 1)
        * np.clip((cx + LC - xp) * SS * K / 2, 0, 1)
        * (rows < gy[None] + 0.8 * SS * K)
    )
    wall = mix(
        np.broadcast_to(hx("#5d5145") if not DARK else hx("#2a2520"), (H, S, 3)),
        np.broadcast_to(hx("#1c1917") if not DARK else hx("#060505"), (H, S, 3)),
        np.broadcast_to(np.clip(w * 1.7, 0, 1), (H, S)),
    )
    wall = wall * (1 + 0.10 * fine[..., None] * 0.5 + 0.35 * np.exp(-np.clip(hY - fl, 0, None) / 2.5)[..., None])
    rgb = mix(rgb, wall, ins)
    a = np.maximum(a, ins * cut)
    lip = np.clip(1 - np.abs(roof - hY) * 0.9, 0, 1) * (w > 0.02) * (w < 1) * cut
    rgb = mix(rgb, np.broadcast_to(hx("#e9dfcf") if not DARK else hx("#8f8674"), rgb.shape), lip * 0.35)
    sx = cx + 5 * big_
    for i in range(6):
        r_ = rg.uniform(2.7, 4.6) * big_
        sx += r_
        cv.pebble(
            sx * SS * K,
            (cy - np.interp(sx, xp, fl) - r_ * 0.62) * SS * K,
            r_,
            rg.uniform(0.68, 0.85),
            rg.uniform(-0.3, 0.3),
            0 if i % 3 else 2,
            rg,
        )
        sx += r_ * 0.92
prgb, pa = cv.done()
prgb, pa = prgb[::-1], pa[::-1]
rgb = mix(rgb, prgb, pa)
a = np.maximum(a, pa * (a > 0.3))
im = save(f"{TAG}.png", rgb[::-1], a[::-1], (W, H // SS))
X = lambda q: round((q - x[0]) * px / SS / K, 1)
Y = lambda m: round((TOP - m) * py / SS / K, 1)
sill = (np.array([3718.0, -9846.0]) - P0) @ ax
json.dump(
    dict(
        w=CSS,
        h=round(H / SS / K, 1),
        px=round(px * 1000 / SS / K, 3),
        py=round(py / SS / K, 5),
        river=Y(1817),
        shigu=X((-P0) @ ax),
        sill=[X(sill), Y(2398)],
        caves=[[m, X(at(m)), Y(m)] for m in CAVES],
        cave=[LC, HC],
        slope=[
            [X(q), round((H - float(np.interp(q, x, gy))) / SS / K, 1)] for q in np.linspace(0, X1 * 1000 - 200, 40)
        ],
    ),
    open(f"{TAG}.json", "w"),
)
print(TAG, im.size, round(time.time() - t0, 1), open(f"{TAG}.json").read())
