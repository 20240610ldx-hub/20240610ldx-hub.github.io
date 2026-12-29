"""basins.py name css_width scale west east south north [dark]: which sea the rain on this ground runs to today.

The ground from above Shigu to the head of the Red River, seen from straight above, in kilometres from the town; each
of today's river systems in its own colour, the streams gathered from flow.py (BEND_WORK/../basins/flow.npz) and never
drawn by hand. Which system an outlet on the edge of the data belongs to is set below, by where it leaves."""
import json, sys, time
import cv2
import numpy as np
from land import ROOT, WORK, G, hx, light, mix, noise, save, shadow
from scipy import ndimage as ndi

t0 = time.time()
TAG = sys.argv[1]
CSS, K, W0, E1, S0, N1 = map(float, sys.argv[2:8])
DARK = "dark" in sys.argv
WIDE = CSS > 500
F = np.load(WORK + "/../basins/flow.npz")
acc, out, down = F["acc"], F["out"], F["down"]
x0, y1, c = float(F["x0"]), float(F["y1"]), float(F["c"])
h, w = acc.shape
km2 = acc * c * c


def system(i):
    """an outlet on the edge of the data: 1 Yangtze, 2 Mekong, 3 Red River, 0 Salween"""
    r, k = divmod(int(i), w)
    e, n = x0 + (k + .5) * c, y1 - (r + .5) * c
    if e > 100: return 1 if n > -170 else 3
    if e < -95: return 0
    if n < -205: return 0 if e < -45 else 2 if e < 45 else 3
    return 1 if e > -50 else 2


u, inv = np.unique(out, return_inverse=True)
own = np.array([system(i) for i in u], "u1")[inv].reshape(h, w)
# the two trunks come in from beyond the data: carry their size down from where they enter
down_ = down.ravel()
big = km2.copy()


def enters(i, more):
    while i >= 0:
        big.ravel()[i] += more
        i = down_[i]


def nearest(e, n, m=14):
    """the strongest stream within m cells of a place"""
    r, k = int((y1 - n) / c), int((e - x0) / c)
    s = acc[max(0, r - m) : r + m + 1, max(0, k - m) : k + m + 1]
    q = np.unravel_index(s.argmax(), s.shape)
    return (max(0, r - m) + q[0]) * w + max(0, k - m) + q[1]


river = json.load(open(ROOT + "/src/data/forms/bend-scene.json", encoding="utf8"))["lines"]["river"]
enters(nearest(*river[0][:2]), 2.2e5)
# the Mekong: the lowest ground beside the western and northern edges that runs to its outlet
mk = out == out.ravel()[nearest(-25.0, -205.5)]
mk[16:, 16:] = False
enters(int(np.where(mk, F["z"], 9e9).argmin()), 9e4)

# ───── the ground
SS = 2
W = int(CSS * K) * SS
ds = (E1 - W0) / W  # km a pixel
H = int((N1 - S0) / ds / SS) * SS
e, n = np.meshgrid(W0 + ds * (np.arange(W) + .5), N1 - ds * (np.arange(H) + .5))
rc = [(y1 - n) / c - .5, (e - x0) / c - .5]
import rasterio
with rasterio.open(WORK + "/dem_utm47_30m.tif") as d:
    a = d.read(1); f = 4; zz = a[:h * f, :w * f].reshape(h, f, w, f).mean((1, 3)).astype("f4")
with rasterio.open(WORK + "/wbm_utm47_30m.tif") as d:
    b = (d.read(1) > 0); wat = b[:h * f, :w * f].reshape(h, f, w, f).mean((1, 3)).astype("f4")
z = ndi.map_coordinates(zz, rc, order=3, mode="nearest").astype("f4")
m = ds * 1000
cel = (m, m)
sun = lambda az, al: np.array([-np.cos(np.radians(az)) * np.cos(np.radians(al)), np.sin(np.radians(az)) * np.cos(np.radians(al)), np.sin(np.radians(al))])
lit = lambda q, up: .72 * light(q, cel, up, sun(-48, 40)) + .28 * light(q, cel, up, sun(-88, 46))
s_ = lambda q: q / m
Lb, Lm, Lf = lit(G(z, s_(1500)), 4.2), lit(G(z, s_(420)), 2.6), lit(z, 1.5)
q = 2; A = np.radians(-48)
sh = shadow(G(z, s_(300))[::q, ::q], (m * q, m * q), 1.0, (-np.cos(A), np.sin(A)), .42, 9000)
sh = ndi.zoom(G(sh, 1.6), q, order=1)[:H, :W]
ao = np.clip((z - G(z, s_(1100))) / 330, -1, 1)
lum = np.clip((.32 * Lb + .36 * Lm + .32 * Lf - .10) / .88, 0, 1) * (1 - .26 * sh) + .13 * ao
lum = np.clip(.60 + (lum - .62) * 1.12, 0, 1)
hi = np.clip((z - 1500) / 2900, 0, 1)
#        shade      light      heights
INK = {1: ("#4d7a73", "#b5cfbf", "#f1f5ec"), 2: ("#8f7350", "#e8d2a6", "#fbf4e3"), 3: ("#93594b", "#e3ac96", "#fae7dc"), 0: ("#7f7f80", "#d3cfc7", "#f4f1ea")}
STREAM = {1: "#0f5f5a", 2: "#8a5512", 3: "#8f2c1b", 0: "#77736d"}
sm = [G((own == k).astype("f4"), 1.0) for k in range(4)]
share = np.stack([ndi.map_coordinates(s, rc, order=1, mode="nearest") for s in sm]); share /= share.sum(0)
col = 0
for k in range(4):
    a_, b_, t_ = (np.broadcast_to(hx(v), z.shape + (3,)) for v in INK[k])
    col = col + mix(mix(a_, b_, np.clip(lum * 1.25, 0, 1)), t_, hi ** 1.5 * .62 * np.clip(lum * 1.4 - .3, 0, 1)) * share[k][..., None]
col = col * (1 + (noise(z.shape, 1.1 * SS, 8) * .012 + noise(z.shape, s_(2600), 5) * .018)[..., None])
snow = np.clip((z - 4450) / 380 - .1, 0, 1)
col = mix(col, mix(np.broadcast_to(hx("#98a3c0"), col.shape), np.broadcast_to(hx("#fffefb"), col.shape), lum ** .8), snow * .9)
# the parting of the waters: a pale thread along the watershed, dark at its foot
top = np.sort(share, 0)[-1]
ridge = np.clip((.80 - top) / .28, 0, 1)
soft = G(ridge, 1.7 * K * SS / 2)
col = col * (1 - .34 * np.clip(soft * 1.5 - ridge, 0, 1))[..., None]
col = mix(col, np.broadcast_to(hx("#fffdf5"), col.shape), ridge)

# ───── the water
px = lambda e_, n_: ((e_ - W0) / ds, (N1 - n_) / ds)
lakes = np.clip((ndi.map_coordinates(G(wat, .7), rc, order=1, mode="nearest") - .45) * 5, 0, 1)
blob, k = ndi.label(lakes > .5); size = ndi.sum_labels(np.ones_like(lakes), blob, np.arange(k + 1)) * ds * ds
# a lake, not a flooded gorge: somewhere it is wider than a river
broad = ndi.maximum(ndi.distance_transform_edt(lakes > .5) * ds, blob, np.arange(k + 1))
trunk = ndi.maximum(ndi.map_coordinates(big.astype("f4"), rc, order=0, mode="nearest"), blob, np.arange(k + 1))
ok = (size > 2.2) & (broad > .42) & (trunk < 5e4); ok[0] = False
lakes *= ok[blob]
least = 26. if WIDE else 60.
ch = km2 > least
done = np.zeros(h * w, bool)
src = np.flatnonzero(ch.ravel()); src = src[np.argsort(-big.ravel()[src])]
# heads: channel cells that no channel cell runs into
fed = np.zeros(h * w, bool); dn = down_[src]; fed[dn[dn >= 0]] = True
heads = [i for i in src if not fed[i]]
lines = []
for i in heads:
    p = []
    while i >= 0 and not done[i]: p.append(i); done[i] = True; i = down_[i]
    if i >= 0: p.append(i)
    if len(p) > 8: lines.append(np.array(p))
wide = lambda s: np.clip(.38 * (s / 100) ** .34, .45, 3.1 if WIDE else 2.5)
paint = {k: np.zeros((H, W), "u1") for k in range(4)}
for p in lines:
    r, k = np.divmod(p, w); E_, N_ = x0 + (k + .5) * c, y1 - (r + .5) * c
    sg = min(3.2, len(p) / 6)
    e2, n2 = ndi.gaussian_filter1d(E_, sg, mode="nearest"), ndi.gaussian_filter1d(N_, sg, mode="nearest"); e2[[0, -1]], n2[[0, -1]] = E_[[0, -1]], N_[[0, -1]]
    X, Y = px(e2, n2); sz = big.ravel()[p]; sys_ = int(own.ravel()[p[0]])
    # heads run out thin
    th = wide(sz) * K * SS * np.clip(np.arange(len(p)) / 14 + .45, 0, 1)
    P = np.round(np.c_[X, Y] * 16).astype(int)
    for j in range(len(p) - 1): cv2.line(paint[sys_], tuple(int(v) for v in P[j]), tuple(int(v) for v in P[j + 1]), 255, max(1, int(round(float(th[j])))), cv2.LINE_AA, 4)
for k in range(4):
    a_ = G(paint[k].astype("f4") / 255, .5)
    halo = np.clip(G(a_, 1.6 * K * SS / 2) * 1.2, 0, 1)
    col = mix(col, np.broadcast_to(hx("#fff8e8"), col.shape), halo * .20)
    col = mix(col, np.broadcast_to(hx(STREAM[k]), col.shape), np.clip(a_ * 1.05, 0, 1) * (.92 if k else .5))
col = mix(col, np.broadcast_to(hx("#3f8d85"), col.shape), lakes)
if DARK:
    g = col.mean(-1, keepdims=True)
    col = np.clip((g + (col - g) * 1.05) * .66, 0, 1) ** 1.18 * np.array([.97, 1.0, 1.06])
    for k, v in {1: "#7fd3c6", 2: "#f0c274", 3: "#f0937a"}.items(): col = mix(col, np.broadcast_to(hx(v), col.shape), np.clip(paint[k].astype("f4") / 255, 0, 1) * .8 * (1 - lakes))
y, x = np.mgrid[0:H, 0:W] + .5
rim = np.minimum(np.minimum(x, W - x), np.minimum(y, H - y)) / (K * SS)
a = np.clip((rim + noise(z.shape, 22 * K, 9) * 5 - 4) / (40 if WIDE else 22), 0, 1)
a = a * a * (3 - 2 * a)
im = save(f"{TAG}.png", col, a, (W // SS, H // SS))
json.dump(dict(w=CSS, h=round(H / SS / K, 1), km=round(CSS / (E1 - W0), 4), x0=W0, y0=N1), open(f"{TAG}.json", "w"))
inside = (np.arange(h)[:, None] * -c + y1 > S0) & (np.arange(h)[:, None] * -c + y1 < N1) & (np.arange(w)[None] * c + x0 > W0) & (np.arange(w)[None] * c + x0 < E1)
print(TAG, im.size, {k: round(float((own[inside] == k).mean()), 3) for k in range(4)}, len(lines), "streams", round(time.time() - t0, 1), "s")
