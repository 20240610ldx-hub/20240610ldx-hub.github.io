"""braid.py name css_width css_height scale [dark]: ninety years of answers as a river that parts into five strands, seen from above.
The years run with the water (across a wide page, down a phone); every work is a stone in the strand it speaks for: whole if it was
read in full, half if in part, an outline if only an abstract or a quotation was seen."""

import json
import sys
import time

import numpy as np
from land import ROOT, G, hx, mix, ramp, save
from pebble import Canvas
from scipy.spatial import cKDTree

t0 = time.time()
TAG = sys.argv[1]
CW, CH, K = map(float, sys.argv[2:5])
DARK = "dark" in sys.argv
WIDE = CW > 500
W, H = int(CW * K), int(CH * K)
u = K / 2
rg = np.random.default_rng(31)
X, Y = np.meshgrid((np.arange(W) + 0.5) / K, (np.arange(H) + 0.5) / K)
nr = lambda s_, k: (lambda q: q / q.std())(
    G(np.random.default_rng(k).standard_normal((H, W)).astype("f4"), tuple(np.array(s_) * u) if np.ndim(s_) else s_ * u)
)
A, B = (X, Y) if WIDE else (Y, X)  # along the river, across it
WORKS = json.load(open(ROOT + "/src/data/forms/bend.json", encoding="utf-8"))["works"]
ORDER = ["none", "unsaid", "south", "mekong", "red"]
LEN, ACROSS = (CW, CH) if WIDE else (CH, CW)
# a strand leaves the river about when its answer first appears. Wide: years, height on the page; tall: rows (a work to each), place across
if WIDE:
    X0, YR = 104, (CW - 104 - 70) / 93
    at = lambda i, yr: X0 + (yr - 1933) * YR
    F = CH / 470
    WAY = dict(
        red=[
            (1920, 262),
            (1927, 262),
            (1933, 290),
            (1942, 338),
            (1958, 376),
            (1980, 404),
            (2004, 392),
            (2014, 404),
            (2030, 410),
        ],
        mekong=[
            (1920, 262),
            (1927, 262),
            (1933, 262),
            (1946, 272),
            (1966, 304),
            (1986, 318),
            (2006, 306),
            (2024, 326),
            (2030, 328),
        ],
        south=[(1927, 262), (1934, 258), (1945, 226), (1959, 214), (1980, 232), (2000, 222), (2016, 238), (2030, 236)],
        none=[
            (1920, 262),
            (1928, 258),
            (1938, 214),
            (1950, 150),
            (1960, 112),
            (1974, 88),
            (1990, 80),
            (2006, 66),
            (2018, 62),
            (2030, 52),
        ],
        unsaid=[(1993, 78), (2001, 92), (2009, 132), (2016, 148), (2030, 150)],
    )
    WAY = {k: [(at(0, y_), v * F) for y_, v in q] for k, q in WAY.items()}
else:
    ROW = (CH - 88 - 60) / 23
    at = lambda i, yr: 88 + i * ROW
    WAY = dict(
        red=[(-4, 190), (-2, 192), (0, 232), (2, 272), (6, 292), (12, 288), (27, 294)],
        mekong=[(-4, 190), (-2, 190), (0, 205), (4, 226), (10, 224), (16, 232), (27, 227)],
        south=[(-2.4, 190), (-1, 186), (3, 160), (8, 164), (16, 158), (27, 164)],
        none=[(-4, 190), (-2, 184), (0, 146), (2, 84), (4, 48), (8, 34), (16, 30), (27, 33)],
        unsaid=[(8.6, 36), (10.4, 50), (12.6, 88), (15, 98), (27, 97)],
    )
    WAY = {k: [(at(r_, 0), v) for r_, v in q] for k, q in WAY.items()}
from scipy.interpolate import PchipInterpolator

wander = lambda k, n, sc, amp: (lambda q: q / q.std() * amp)(
    G(np.random.default_rng(k).standard_normal(n + 800), sc)[400 : 400 + n]
)
z_ = 1 if WIDE else 0.72
P, R_, KIND = [], [], []
centre = {}
for j, k in enumerate(ORDER):
    pa_, pc = np.array(WAY[k]).T
    s = np.arange(pa_[0], min(pa_[-1], LEN + 12), 2.0)
    n = len(s)
    free = np.clip((s - s[0]) / 70, 0, 1)
    c = PchipInterpolator(pa_, pc)(s)
    c = G(c, 9) + (wander(40 + j, n, 22, 5.2) + wander(60 + j, n, 8, 1.3)) * z_ * free * (1 if WIDE else 0.62)
    w = (3.9 * (1 + 0.26 * np.clip(wander(80 + j, n, 11, 1), -1.7, 1.9))) * z_
    w = w * np.where(np.isin(k, ["south", "unsaid"]), 0.55 + 0.45 * free, 1) + (
        np.clip((at(1.5, 1941) - s) / 90, 0, 1) * 2.2 * z_ if k in ("red", "mekong", "none") else 0
    )
    centre[k] = (s, c)
    P.append(np.c_[s, c])
    R_.append(w)
    KIND.append(np.full(n, j * 2))
    a0 = s[0] + 60 * z_
    while a0 < s[-1] - 70 * z_:  # arms that leave the strand and come back round a bar
        ln = rg.uniform(46, 120) * z_
        t = np.clip((s - a0) / ln, 0, 1)
        m = (s >= a0) & (s <= a0 + ln)
        amp = rg.choice([-1, 1]) * rg.uniform(8, 15) * z_ * min(1, ln / 70 / z_)
        sk = rg.uniform(0.8, 1.3)
        P.append(
            np.c_[s, c + amp * np.sin(np.pi * t**sk) ** 1.6 + wander(int(a0 * 7) + j, n, 5, 0.7) * np.sin(np.pi * t)][m]
        )
        R_.append((w * rg.uniform(0.38, 0.66))[m] * (0.75 + 0.25 * np.sin(np.pi * t[m])))
        KIND.append(np.full(m.sum(), j * 2 + 1))
        a0 += ln * rg.uniform(0.7, 1.9) + rg.uniform(4, 40) * z_


def fine_(p, r):
    i = np.arange(0, len(p) - 1, 0.2)
    return np.c_[np.interp(i, np.arange(len(p)), p[:, 0]), np.interp(i, np.arange(len(p)), p[:, 1])], np.interp(
        i, np.arange(len(p)), r
    )


pts, rad, kin = [], [], []
for p, r, k in zip(P, R_, KIND):
    a_, b_ = fine_(p, r)
    pts.append(a_)
    rad.append(b_)
    kin.append(np.full(len(a_), k[0]))
pts, rad, kin = np.concatenate(pts), np.concatenate(rad), np.concatenate(kin)
warp = nr(5, 1) * 0.55 + nr(1.6, 2) * 0.22
dist = np.full((H, W), 99.0, "f4")
wet = np.zeros((H, W), "f4")
dry = np.zeros((H, W), "f4")
q = np.c_[A.ravel(), B.ravel()]
for j in range(5):
    e_ = np.full(q.shape[0], 60.0)
    for m in (kin == j * 2, kin == j * 2 + 1):
        d_, i_ = cKDTree(pts[m]).query(q, distance_upper_bound=60, workers=2)
        bad = ~np.isfinite(d_)
        i_[bad] = 0
        e_ = np.minimum(e_, np.where(bad, 60, d_ - rad[m][i_]))  # the strand, then its arms
    e_ = e_.reshape(H, W) + warp
    dist = np.minimum(dist, e_)
    c = np.clip(0.5 - e_ * K * 0.6, 0, 1)
    if ORDER[j] == "unsaid":
        b0 = WAY["unsaid"][0][0] + 14 * z_
        dry = np.maximum(dry, c * np.clip((A - b0) / 40, 0, 1))
        c = c * np.clip(1 - (A - b0) / 40 + 0.2 * nr(4, 5), 0, 1)
    if ORDER[j] == "south":
        c = c * np.clip((LEN - (26 if WIDE else 30) - A) / (46 if WIDE else 40) + 0.18 * nr(4, 5), 0, 1)
        dry = np.maximum(dry, np.clip(0.5 - e_ * K * 0.6, 0, 1) - c)
    wet = np.maximum(wet, c)
# the bed: bars built up along the strands, old channels, gravel; brush where the water has not been for a while
flow = lambda a, c_: (c_, a) if WIDE else (a, c_)
long_ = nr(flow(26, 9), 8)
small = nr(flow(9, 4), 9)
scroll = np.sin(dist * 2 * np.pi / (7.5 * z_) + long_ * 1.5) * np.exp(-np.maximum(dist, 0) / (15 * z_))
bar = np.exp(-((np.maximum(dist, 0) / (11 * z_)) ** 2))
h = (
    1.7 * np.clip(dist / 5, -0.5, 1)
    + 0.30 * scroll
    + 0.55 * long_
    + 0.34 * small
    + 0.13 * nr(3, 24)
    + 0.05 * nr(1.1, 10)
)
hs = G(h, 0.8 * u)
gy, gx = np.gradient(hs)
lum = (
    0.655
    + np.clip((-gx * 0.52 - gy * 0.52) * K * 0.42, -0.17, 0.13)
    + 0.016 * nr(0.8, 12)
    + 0.020 * nr(30, 13)
    + 0.030 * bar
)
gravel = np.clip(nr(1.2, 14) - 1.5 + bar * 0.5, 0, 1)
lum -= 0.12 * gravel
tone = ramp(
    np.clip(0.52 + 0.20 * nr((22, 40), 15) + 0.09 * nr(6, 16) + 0.22 * bar, 0, 1),
    [(0, "#c3b592"), (0.5, "#d4c6a8"), (1, "#e9dfca")],
)
brush = np.clip((dist - 9 * z_) / (12 * z_), 0, 1) * np.clip(0.35 + nr(flow(24, 13), 17) * 0.8, 0, 1)
tuft = nr(1.7, 18)
tuft = np.clip(tuft - 0.25, 0, 1.6)
gt = np.gradient(G(tuft, 0.5 * u))
tone = mix(tone, np.broadcast_to(hx("#8d966e"), tone.shape), np.clip(brush * (0.25 + tuft), 0, 1) * 0.62)
lum += brush * np.clip((-gt[1] - gt[0]) * K * 0.25, -0.12, 0.10) - brush * 0.03
damp = np.exp(-np.maximum(dist, 0) / 2.2) * (1 - wet)
col = tone * (0.30 + 1.05 * lum[..., None])
col *= 1 - 0.17 * damp[..., None] * np.array([0.9, 1, 1.05])
bed = hx("#b3a283") * (0.32 + 1.05 * lum[..., None])
col = mix(col, bed, dry * 0.80)
col *= 1 - (np.clip(dry * (1 - dry) * 4, 0, 1) * 0.20)[..., None]
depth = np.clip(-dist / 3.2, 0, 1)
rip = nr(flow(16, 0.9), 19) * 0.020 + nr(flow(5, 0.7), 20) * 0.012
water = mix(
    np.broadcast_to(hx("#8fbdb2"), col.shape), np.broadcast_to(hx("#43908a"), col.shape), 0.25 + 0.75 * depth
) * (1 + rip[..., None] * 2.2)
col = mix(col, water, wet)
col *= 1 - (np.clip(G(wet, 1.2 * u) - wet, 0, 1) * 0.30)[..., None]
if DARK:
    g = col.mean(-1, keepdims=True)
    col = np.clip(g + (col - g) * 0.9, 0, 1) ** 1.15 * 0.44
    col = mix(
        col,
        mix(np.broadcast_to(hx("#2f6d68"), col.shape), np.broadcast_to(hx("#62b0a5"), col.shape), depth * 0.7)
        * (1 + rip[..., None] * 3),
        wet,
    )
else:
    col = mix(col, np.broadcast_to(hx("#ebe7e1"), col.shape), (0.16 * (1 - wet) * (1 - 0.5 * dry)))
a = np.ones((H, W))
lat = np.minimum(B, ACROSS - B) / (30 if WIDE else 12) + 0.16 * nr(14, 21)
a *= np.clip(lat, 0, 1) ** 1.4
a *= np.clip(A / (44 if WIDE else 26) + 0.10 * nr(14, 21), 0, 1) * np.clip(
    (LEN - A) / (36 if WIDE else 34) + 0.10 * nr(14, 21), 0, 1
)
# away from the water the ground thins out into the page
a *= 0.10 + 0.90 * np.exp(-((np.maximum(dist - 15 * z_ + 4 * nr(9, 26), 0) / (20 * z_)) ** 1.5))
cv = Canvas(H, W, K, DARK, 1.0)
out = []
r0 = 9.4 if WIDE else 7.8
last = {}
for i, w in enumerate(WORKS):
    al = at(i, w["year"])
    c = float(np.interp(al, *centre[w["to"]]))
    lay = 0.0
    if WIDE and w["to"] in last and al - last[w["to"]][0] < 2.1 * r0:
        lay = -last[w["to"]][1] if last[w["to"]][1] else 1.0
    if lay and last[w["to"]][1] == 0:
        o_ = out[-1] if WORKS[i - 1]["to"] == w["to"] else next(q_ for q_ in out[::-1] if q_["to"] == w["to"])
        o_["c"] -= 6.5 if al - last[w["to"]][0] > 12 else 9.2
    c += lay * (6.5 if lay and al - last[w["to"]][0] > 12 else 9.2) if lay else 0
    last[w["to"]] = (al, lay)
    out.append(dict(i=i, to=w["to"], a=al, c=c, read=w["read"]))
for o in out:
    x_, y_ = (o["a"], o["c"]) if WIDE else (o["c"], o["a"])
    rr = r0 * rg.uniform(0.94, 1.08)
    cv.pebble(
        x_ * K, y_ * K, rr, rg.uniform(0.80, 0.93), rg.uniform(-0.5, 0.5), dict(full=0, part=3, quoted=1)[o["read"]], rg
    )
    o["x"], o["y"] = round(x_, 1), round(y_, 1)
p_, pa = cv.done()
A2 = pa + a * (1 - pa)
col = (p_ * pa[..., None] + col * (a * (1 - pa))[..., None]) / np.maximum(A2, 1e-6)[..., None]
im = save(f"{TAG}.png", col, A2)
line = lambda k: [[round(float(v), 1) for v in (q_ if WIDE else q_[::-1])] for q_ in np.c_[centre[k]][5:-5:9]]
json.dump(
    dict(
        w=CW,
        h=CH,
        stones=[[o["x"], o["y"]] for o in out],
        strands={k: line(k) for k in ORDER},
        **(dict(x0=X0, yr=round(YR, 4)) if WIDE else {}),
    ),
    open(f"{TAG}.json", "w"),
)
print(TAG, im.size, round(time.time() - t0, 1))
