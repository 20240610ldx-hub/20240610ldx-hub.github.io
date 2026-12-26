"""strata.py name css_width scale px_per_million_years [dark]: a bank of old beds, the older the deeper and strictly to scale, and in it
one seam for each date a paper gives. A seam ends sharply where the paper sets a limit and crumbles away where it does not.
The beds are drawn; they are no section measured at Jianchuan."""

import json
import sys
import time

import numpy as np
from land import ROOT, G, hx, mix, save
from pebble import Canvas

t0 = time.time()
TAG = sys.argv[1]
CSS, K, M = map(float, sys.argv[2:5])
DARK = "dark" in sys.argv
WIDE = CSS > 500
TOPY = 26.0
OLD = 41.5
W, H = int(CSS * K), int((TOPY + OLD * M) * K)
x, y = (np.arange(W) + 0.5) / K, (np.arange(H) + 0.5) / K
X, Y = np.meshgrid(x, y)
rg = np.random.default_rng(12)
u = K / 2
nr = lambda s_, k: (lambda q: q / q.std())(G(np.random.default_rng(k).standard_normal((H, W)).astype("f4"), s_))
S = lambda q: tuple(np.array(q) * u) if np.ndim(q) else q * u
fine, grit, mid_, broad = nr(S(0.7), 1), nr(S(1.6), 2), nr(S((5, 9)), 3), nr(S((26, 60)), 4)
wav = nr(S((30, 120)), 5) * 1.0 + nr(S((8, 34)), 6) * 0.35
# epochs (boundaries of the International Chronostratigraphic Chart), and how each is bedded: thickness of beds, share that is hard, grain
EP = [
    (0, 2.58, "gravel", "#b3a78f"),
    (2.58, 5.33, "silt", "#c9bc9c"),
    (5.33, 23.04, "sand", "#c2b192"),
    (23.04, 33.9, "mud", "#a79c8e"),
    (33.9, OLD, "cross", "#b79c80"),
]
relief = np.zeros((H, W), "f4")
base = np.zeros((H, W, 3), "f4")
yw = Y + wav
hard_all = np.zeros((H, W), "f4")
tint = np.zeros((H, W), "f4")
patch = np.clip(0.45 + 0.5 * nr(S((16, 70)), 8), 0, 1)
for a, b, kind, tone in EP:
    ya, yb = TOPY + a * M, TOPY + b * M
    m = (yw >= ya) & (yw < yb if b < OLD else True) if a else (yw < yb)
    th = dict(gravel=(9, 16), silt=(3, 7), sand=(7, 26), mud=(3, 10), cross=(20, 46))[kind]
    cuts = [ya if a else 0]
    while cuts[-1] < yb + 40:
        cuts.append(cuts[-1] + rg.uniform(*th))
    cuts = np.array(cuts)
    k = np.clip(np.searchsorted(cuts, yw) - 1, 0, len(cuts) - 2)
    lo, hi = cuts[k], cuts[k + 1]
    f = (yw - lo) / (hi - lo)
    hard = rg.random(len(cuts))
    hard = (
        np.where(np.arange(len(cuts)) % 2, 0.55 + 0.45 * hard, 0.35 * hard)
        if kind in ("sand", "mud", "silt")
        else 0.55 + 0.3 * hard
    )
    hd = hard[k]
    shade = rg.normal(0, 1, len(cuts))[k]
    lam = np.sin((yw + mid_ * 0.5 + shade * 3) * 2 * np.pi / dict(gravel=5, silt=2.6, sand=4.1, mud=2.3, cross=5)[kind])
    if kind in ("sand", "cross"):  # current bedding: the old water ran down these slopes
        run = np.where(k % 3 == 1, -1, 1)
        fore = np.sin(
            2
            * np.pi
            * (X * run + (np.clip(f, 0, 1) ** 1.7) * (34 if kind == "cross" else 20) + shade * 9 + mid_ * 0.8)
            / (8.5 if kind == "cross" else 6.5)
        )
        lam = np.where((hi - lo) > 13, fore * (0.35 + 0.65 * np.sin(np.pi * np.clip(f, 0, 1))), lam)
    round_ = np.sin(np.pi * np.clip(f, 0, 1)) ** 0.35
    r_ = hd * (1.5 + 0.7 * np.clip(broad, -1.4, 1.4)) * round_
    tn = lam * patch * dict(gravel=0, silt=0.030, sand=0.034, mud=0.030, cross=0.046)[kind]
    c = hx(tone) * (1 + 0.030 * shade[..., None] + 0.09 * (hd - 0.5)[..., None])
    tint[m] = tn[m]
    relief[m] = r_[m]
    base[m] = c[m]
    hard_all[m] = hd[m]
# joints down through the hard beds, rain streaks
jx = np.sort(rg.uniform(0, CSS, 34 if WIDE else 13))
jw = np.interp(Y[:, 0], np.arange(0, y[-1] + 60, 30), rg.normal(0, 1, len(np.arange(0, y[-1] + 60, 30)))) * 2.2
for q in jx:
    a0, a1 = sorted(rg.uniform(0, y[-1], 2))
    d_ = np.abs(X - q - jw[:, None] - mid_ * 0.5)
    relief -= 0.8 * np.exp(-((d_ / 0.6) ** 2)) * np.clip(patch * 1.6, 0, 1) * ((Y > a0) & (Y < a1)) * (hard_all > 0.5)
relief += grit * 0.05 + mid_ * 0.11 + nr(S((4, 7)), 9) * 0.12
rs = G(relief, 0.8 * u)
gy, gx = np.gradient(rs)
under = np.zeros((H, W), "f4")
for k in range(1, int(5 * K) + 1, max(1, int(K / 2))):
    under = np.maximum(under, np.roll(rs, k, 0) - rs - k / K * 0.42)  # the shade under a ledge
lum = (
    0.62
    + np.clip((-gx * 0.42 - gy * 0.55) * K * 0.42, -0.20, 0.16)
    - 0.16 * np.clip(under, 0, 1.2)
    + tint
    + 0.030 * fine
    + 0.026 * grit
    + 0.034 * broad
    + 0.022 * nr(S((60, 160)), 10)
    + 0.014 * nr(S((70, 1.6)), 7)
    - 0.12 * np.clip(grit - 1.9, 0, 1)
)
# Only two hard edges make a closed interval. A single bound trails off into grains;
# the length of the fade is a drawing convention in pixels, NOT a second age.
SEAMS = json.load(open(ROOT + "/src/data/forms/bend.json", encoding="utf-8"))["dates"]
Z_ = nr(S(0.8), 21) + 0.45 * nr(S(2.2), 22)
rank = np.argsort(np.argsort(Z_.ravel())).reshape(Z_.shape) / Z_.size  # an even 0..1, grain by grain
seam = np.zeros((H, W), "f4")
wob = nr(S((3, 22)), 24) * 0.35


def tongues(y0, y1, reach, step):  # the ends of a bed: long thin tongues reaching into its neighbours
    ks = [y0 - 4]
    while ks[-1] < y1 + step * 2:
        ks.append(ks[-1] + rg.uniform(0.45, 1.7) * step)
    v = np.where(np.arange(len(ks)) % 2, rg.uniform(0.35, 1, len(ks)), rg.uniform(0, 0.25, len(ks)))
    return np.interp(Y + wob, ks, v) ** 1.5 * reach


for q in SEAMS:
    x0, x1 = (174, 442) if WIDE else (54, 136)
    if q["key"] == "zhang22":
        x1 = 303 if WIDE else 94
    if q["key"] in ("start", "end"):
        x0 = 305 if WIDE else 96
    old, young = q["old"], q["young"]
    fade = 62 if WIDE else 50
    ya = TOPY + young * M if young is not None else TOPY + old * M - fade
    yb = TOPY + old * M if old is not None else ya + fade
    thick = yb - ya
    st_ = np.clip(thick / 7, 2.6, 7)
    rc = min(54, 12 + thick * 0.5) * (1 if WIDE else 0.42)
    rc = min(rc, (x1 - x0) * 0.31)
    l_, r_ = x0 + rc - tongues(ya, yb, rc, st_), x1 - rc + tongues(ya, yb, rc, st_)
    ends = np.clip((np.minimum(X - l_, r_ - X)) * K * 0.7 + 0.5, 0, 1)
    top = np.clip((Y + wob - ya) / (fade if young is None else 0.4), 0, 1)
    bottom = np.clip((yb - Y - wob) / (fade if old is None else 0.4), 0, 1)
    c = (top * bottom) ** 1.25
    full = c * ends
    seam = np.maximum(seam, np.where(full > 0.985, 1, np.clip((full - rank) * 5 + 0.5, 0, 1) * (full > 0.015)))
dune = 21.0
kk = np.floor((Y + wob) / dune)
ff = (Y + wob) / dune - kk
cross_ = (
    np.sin(2 * np.pi * (X * np.where(kk % 2, 1, -1) + (ff**1.6) * 30 + kk * 7 + mid_) / 6.4) * np.sin(np.pi * ff) ** 0.6
)
setl = np.exp(-((np.minimum(ff, 1 - ff) * dune / 0.8) ** 2))
rust = hx("#b4755b") * (
    1
    + 0.045 * mid_[..., None] * 0.6
    + 0.05 * (cross_ * patch)[..., None]
    - 0.13 * setl[..., None]
    + 0.030 * grit[..., None]
)
col = base * (1 + 0.02 * grit[..., None])
col = mix(col, rust, seam)
sm = G(seam, 0.8 * u)
gs = np.gradient(sm)
lum = np.where(seam > 0.5, 0.625 + (lum - 0.62) * 0.8, lum) + np.clip(
    (-gs[1] * 0.42 - gs[0] * 0.62) * K * 0.40, -0.13, 0.09
)
out = np.clip(col * (0.30 + 1.12 * lum[..., None]), 0, 1)
out = out * (1 + (1 - lum[..., None]) * np.array([-0.02, 0, 0.05]))
# river gravel in the topmost beds
cv = Canvas(H, W, K, DARK)
for i in range(520 if WIDE else 190):
    r_ = np.exp(rg.normal(0.75, 0.38))
    px_, py_ = rg.uniform(4, CSS - 4), TOPY + 3 + rg.uniform(0, 1) ** 0.8 * (2.58 * M - 7)
    if r_ < 5.5 and seam[min(H - 1, int(py_ * K)), min(W - 1, int(px_ * K))] < 0.3:
        cv.pebble(px_ * K, py_ * K, r_, rg.uniform(0.6, 0.85), rg.normal(0, 0.3), 2 if rg.random() < 0.72 else 0, rg)
g_, ga = cv.done()
out = mix(out, g_, ga * (1 - seam) * 0.92)
if DARK:
    g = out.mean(-1, keepdims=True)
    out = np.clip(
        np.where(seam[..., None] > 0.5, out * 0.86 * np.array([1.06, 0.95, 0.90]), (g + (out - g) * 0.9) * 0.50), 0, 1
    )
else:
    out = mix(out, np.broadcast_to(hx("#efe8dc"), out.shape), 0.20 * (1 - seam))
# turf along the top, and the page showing through at the ends and below
sod = TOPY - 3 + np.interp(x, np.linspace(0, CSS, 40), rg.normal(0, 1.3, 40))
gd = Y - sod
blade = np.interp(x, np.arange(0, CSS, 0.9), rg.gamma(2.2, 0.75, len(np.arange(0, CSS, 0.9))))
a = np.clip((gd + blade) * K, 0, 1)
gc = hx("#7f8a62") if not DARK else hx("#4c5540")
t = np.clip(1 - gd / 3.4, 0, 1)
out = mix(out, gc * (1 + 0.10 * fine[..., None]), t * (gd < 5))
out = out * (1 - 0.35 * np.exp(-np.clip(gd - 3, 0, None) / 2.2) * (gd > 3))[..., None]
side = np.clip(np.minimum(X, CSS - X) / (40 if WIDE else 12) + 0.10 * mid_, 0, 1)
a = a * side**2 * (3 - 2 * side)
foot = np.clip((y[-1] - Y) / (3.0 * M) + 0.10 * mid_, 0, 1)
a = a * foot**2 * (3 - 2 * foot)
im = save(f"{TAG}.png", out, a)
json.dump(dict(w=CSS, h=round(H / K, 1), top=TOPY, my=M), open(f"{TAG}.json", "w"))
print(TAG, im.size, round(time.time() - t0, 1))
