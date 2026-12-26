"""relief.py name css_width scale west east south north [lens] [dark]: the ground round Shigu from straight above, in kilometres
from the town, coloured the Swiss way: height and light together, low ground pale and far off, light from the upper left.
With `lens` the river's one-kilometre turn, close to, cut out as a circle; draw.py lays it on the map."""

import json
import sys
import time

import numpy as np
from land import WORK, Dem, G, hx, light, mix, noise, ramp, save, shadow, streaks
from scipy import ndimage as ndi

t0 = time.time()
TAG = sys.argv[1]
CSS, K, W0, E1, S0, N1 = map(float, sys.argv[2:8])
DARK = "dark" in sys.argv
LENS = "lens" in sys.argv
D = Dem(box=(-46000, -48000, 50000, 60000))
SS = 1 if LENS else 2
W = int(CSS * K) * SS
ds = (E1 - W0) * 1000 / W
H = int((N1 - S0) * 1000 / ds / SS) * SS
km = 1000 / ds
e, n = np.meshgrid(W0 * 1000 + ds * (np.arange(W) + 0.5), N1 * 1000 - ds * (np.arange(H) + 0.5))
z = D.at(e, n)
wat = D.at(e, n, "w")
cell = (ds, ds)
s_ = lambda m: m / ds
st, slope = streaks(z, cell, 3, 16 if not LENS else 40, 0.7 if not LENS else 4)
st = G(st, 0.6)
st /= st.std()
fine = z + (st * (4.5 if not LENS else 1.6) + noise(z.shape, max(s_(26), 0.6), 8) * (3 if not LENS else 1.2)) * np.clip(
    slope * 2 - 0.12, 0, 1.1
)
sun = lambda az, al: np.array(
    [
        -np.cos(np.radians(az)) * np.cos(np.radians(al)),
        np.sin(np.radians(az)) * np.cos(np.radians(al)),
        np.sin(np.radians(al)),
    ]
)  # array axes run south and east


def lit_(a, up):
    return 0.74 * light(a, cell, up, sun(-48, 38)) + 0.26 * light(a, cell, up, sun(-85, 45))


big, mid = G(z, s_(520 if not LENS else 160)), G(z, s_(130 if not LENS else 45))
Lb, Lm, Lf = lit_(big, 3.2 if not LENS else 2.4), lit_(mid, 1.9), lit_(fine, 1.15)
a = np.radians(-48)
q = 2
sh = shadow(mid[::q, ::q], (ds * q, ds * q), 1.0, (-np.cos(a), np.sin(a)), 0.62, 5200 if not LENS else 900)
sh = ndi.zoom(G(sh, 2), q, order=1)[:H, :W]
ao = np.clip((z - G(z, s_(420 if not LENS else 130))) / (120 if not LENS else 40), -1, 1)
el = np.clip((z - 1800) / (2500 if not LENS else 700), 0, 1)
lum = 0.36 * Lb + 0.34 * Lm + 0.30 * Lf
lum = np.clip((lum - 0.06) / 0.92, 0, 1) * (1 - (0.34 if not LENS else 0.22) * sh) + 0.13 * ao
lum = np.clip(0.60 + (lum - 0.62) * (0.86 + 0.75 * el), 0, 1)
LIT = [(0, "#c3c8b4"), (0.16, "#c9c7aa"), (0.36, "#d6cba9"), (0.6, "#e7dcc1"), (0.8, "#f4eee2"), (1, "#fdfbf7")]
DIM = [(0, "#7d8b80"), (0.25, "#6b7a76"), (0.55, "#66707f"), (0.85, "#7a8199"), (1, "#8d93ab")]
v = noise(z.shape, s_(300), 5) * 0.02 + noise(z.shape, s_(1200), 6) * 0.03
col = mix(ramp(np.clip(el + v, 0, 1), DIM), ramp(np.clip(el + v, 0, 1), LIT), np.clip(lum, 0, 1) ** 1.02)
wood = (
    np.clip(1 - np.abs(z - 2750) / 650, 0, 1)
    * np.clip(slope * 3 - 0.3, 0, 1)
    * np.clip(0.7 + noise(z.shape, s_(420), 21) * 0.6, 0, 1)
)
col *= 1 - wood[..., None] * 0.42 * (1 - np.array([0.80, 0.88, 0.74]))
snow = np.clip((z - 4500) / 350 + noise(z.shape, s_(90), 14) * 0.22 - slope * 0.30, 0, 1)
col = mix(
    col,
    mix(np.broadcast_to(hx("#8f9bbd"), col.shape), np.broadcast_to(hx("#fffefb"), col.shape), lum**0.8),
    snow * 0.85,
)
if LENS:  # fields by the river: strips a shade apart
    flat = np.clip(1 - slope * 10, 0, 1) * np.clip(1 - (z - 1817) / 120, 0, 1)
    f1, f2 = noise(z.shape, (s_(16), s_(60)), 41), noise(z.shape, (s_(55), s_(15)), 42)
    col = col * (1 + (0.030 * np.sign(f1) + 0.024 * np.sign(f2))[..., None] * flat[..., None])
paper = hx("#14161b") if DARK else hx("#ebe7e1")
hz = np.clip(1 - (z - 1780) / 900, 0, 1) ** 1.3 * (0.40 if not LENS else 0.30)
col = mix(col, np.broadcast_to(hx("#dfe2dc"), col.shape), hz)
# the river: its water cells, never narrower than a line that reads from far off
J = lambda k: np.array(json.load(open(f"{WORK}/../lines/{k}.json", encoding="utf-8"))["points"])[:, :2]
from scipy.spatial import cKDTree


def dense(p, step):
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    k = np.arange(0, t[-1], step)
    t, i = np.unique(t, return_index=True)
    return np.c_[np.interp(k, t, p[i, 0]), np.interp(k, t, p[i, 1])]


R = np.r_[J("jinsha_above_shigu"), J("jinsha_below_shigu")]
R = dense(R, 20)
R = np.c_[G(R[:, 0], 14 if not LENS else 5), G(R[:, 1], 14 if not LENS else 5)]
dist = cKDTree(R).query(np.c_[e.ravel(), n.ravel()], distance_upper_bound=2500, workers=2)[0].reshape(z.shape)
dist = np.minimum(dist, 2500)
near = G(wat.astype("f4"), s_(24 if not LENS else 34))
blob, k = ndi.label(near > 0.5)
area = ndi.sum_labels(np.ones_like(near), blob, np.arange(k + 1)) * (ds / 1000) ** 2
keep = area > (0.35 if not LENS else 0.05)
keep[0] = False
solid = (
    ndi.binary_fill_holes(keep[blob]) if not LENS else ndi.binary_fill_holes(G(keep[blob].astype("f4"), s_(75)) > 0.40)
)
lakes = np.clip((G(solid.astype("f4"), s_(20 if not LENS else 28)) - 0.5) * (4 if not LENS else 9) + 0.5, 0, 1)
riv = dist < 700
half = (1.75 * K * SS * ds) if not LENS else 0
band = np.clip((half - dist) / ds + 0.5, 0, 1)
wet = np.maximum(lakes, band)
bank = np.clip(1 - G(wet, 1.6 * K * SS / 2), 0, 1)
edge = np.clip(G(wet, 2.2 * K * SS / 2) - wet, 0, 1)
col = col * (1 - edge[..., None] * 0.45)
deep = np.clip(ndi.distance_transform_edt(wet > 0.5) * ds / (130 if LENS else 240), 0, 1)
jade = mix(
    np.broadcast_to(hx("#7fb5ab"), col.shape),
    np.broadcast_to(hx("#3f8d85"), col.shape),
    np.where(riv, 0.35 + 0.65 * deep, 0.0 + 0.35 * deep),
)
col = mix(col, jade, wet * np.where(riv, 1, 0.8))
if DARK:
    g = col.mean(-1, keepdims=True)
    col = np.clip((g + (col - g) * 0.92) * 0.70, 0, 1) ** 1.22 * np.array([0.93, 1.0, 1.12])
    col = mix(col, np.broadcast_to(hx("#5faea3"), col.shape), wet * 0.75)
y, x = np.mgrid[0:H, 0:W] + 0.5
if LENS:
    r = np.hypot(x - W / 2, y - H / 2)
    a = np.clip((W / 2 - r) / SS + 0.5, 0, 1)
    col = col * (1 - 0.16 * np.clip((r / (W / 2) - 0.86) / 0.14, 0, 1) ** 2)[..., None]
else:
    rim = np.minimum(np.minimum(x, W - x), np.minimum(y, H - y)) / (K * SS)
    a = np.clip((rim + noise(z.shape, 26 * K, 9) * 7 - 6) / (64 if CSS > 500 else 30), 0, 1)
    a = a * a * (3 - 2 * a)
im = save(f"{TAG}.png", col, a, (W // SS, H // SS))
X = lambda q: round((q / 1000 - W0) / (E1 - W0) * CSS, 1)
Y = lambda q: round((N1 - q / 1000) / (E1 - W0) * CSS, 1)
P = R[(R[:, 0] > W0 * 1000) & (R[:, 0] < E1 * 1000) & (R[:, 1] > S0 * 1000) & (R[:, 1] < N1 * 1000)]
json.dump(dict(w=CSS, h=round(H / SS / K, 1), km=round(CSS / (E1 - W0), 3), x0=W0, y0=N1), open(f"{TAG}.json", "w"))
print(TAG, im.size, "z", z.min(), z.max(), round(time.time() - t0, 1))
