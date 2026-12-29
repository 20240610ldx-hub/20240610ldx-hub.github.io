"""Bake the city's edge behind the urban-agriculture study's opening (scripts/heatfield.ts).

An imagined city, 6 km by 3.8, with its fields round it: no real place, and none of its numbers are
measurements. Three things come out of one plan of it:
  land.avif   the ground drawn from above: parcels with their crop rows, lanes, roads, a river
  cells.gz    the same ground as 30 m cells: surface temperature against farmland, what each cell
              is, and which farm it belongs to
  town.gz     the buildings (and the farms' greenhouses) that stand on it
  shade.avif  the shade they lay round their feet

    python tools/heat/bake.py [--preview]
"""
import gzip
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[2]
SX, SZ, CELL = 16.0, 10.0, 0.08                  # world units; one cell is 30 m
NX, NZ = 200, 125
PX = 160                                         # drawn pixels per unit
C = np.array([9.5, 4.5])                         # the middle of the city
rng = np.random.default_rng(21)

# the eleven farms: place, reach, kind; and the five that find a hotter place, with where
FARMS = [
    ((7.15, 6.25), 0.36, "PICK", (9.05, 4.95)),
    ((8.85, 7.66), 0.29, "LEIS", None),
    ((10.80, 6.90), 0.27, "EDU", (10.35, 5.25)),
    ((12.35, 5.88), 0.29, "HORT", None),
    ((13.08, 4.30), 0.28, "LIVE", (10.75, 4.05)),
    ((6.68, 4.75), 0.31, "PROD", None),
    ((6.55, 2.70), 0.27, "PICK", (8.75, 3.85)),
    ((8.55, 1.48), 0.27, "LEIS", None),
    ((10.98, 2.10), 0.27, "PROD", None),
    ((12.50, 2.72), 0.26, "PICK", (9.75, 3.45)),
    ((7.45, 7.12), 0.25, "HORT", None),
]


def smooth(seed, s, shape=(NZ, NX)):
    g = nd.gaussian_filter(np.random.default_rng(seed).standard_normal(shape), s, mode="wrap")
    return g / g.std()


def river(x):
    return 9.15 - 0.030 * np.maximum(x - 2.0, 0.0) ** 1.35 * np.sin(x * 0.42 + 0.5)


def urban(x, z):
    """how built-up a place is, 0..1: fuller along the roads out, ragged at the edge"""
    dx, dz = x - C[0], (z - C[1]) * 1.12
    d, a = np.hypot(dx, dz), np.arctan2(dz, dx)
    edge = 2.95 + 0.42 * np.cos(3 * a + 0.6) + 0.24 * np.cos(7 * a - 1.1) + 0.14 * np.cos(11 * a + 2.0)
    return np.clip((edge - d) / 1.5, 0, 1)


def blob(p, r, seed):
    q = np.random.default_rng(seed)
    a = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    w = 1 + sum(q.uniform(-1, 1) * 0.26 / n * np.cos(n * a + q.uniform(0, 6.28)) for n in range(2, 5))
    return np.stack([p[0] + r * 1.12 * w * np.cos(a), p[1] + r * 0.92 * w * np.sin(a)], 1)


# ---------------------------------------------------------------- the land, drawn
S = 2                                            # drawn at twice the size, then reduced
W, H = int(SX * PX * S), int(SZ * PX * S)
im = Image.new("RGB", (W, H), "#e7e6d6")
dr = ImageDraw.Draw(im)
P = lambda pts: [(float(x) * PX * S, float(z) * PX * S) for x, z in pts]

FIELD = ["#dfe3c4", "#d3dcb6", "#e8e2c2", "#c8d5ad", "#ece7cf", "#d9dfbb", "#e2d9b2", "#bccd9f", "#dde4cb"]


def parcels(poly, ang, depth=0):
    """a rectangle (centre, half sizes) cut into strips, as fields are inherited"""
    (cx, cz), (a, b) = poly
    if a * 2 < 0.42 + 0.5 * rng.random() and b * 2 < 0.20 + 0.20 * rng.random():
        field(cx, cz, a, b, ang)
        return
    c, s = np.cos(ang), np.sin(ang)
    k = rng.uniform(0.36, 0.64)
    if a > b * 1.7 or (a > b and rng.random() < 0.55):
        for o, h in ((-a + a * k, a * k), (a * k, a * (1 - k))):
            parcels(((cx + o * c, cz + o * s), (h, b)), ang, depth + 1)
    else:
        for o, h in ((-b + b * k, b * k), (b * k, b * (1 - k))):
            parcels(((cx - o * s, cz + o * c), (a, h)), ang, depth + 1)


def rect(cx, cz, a, b, ang):
    c, s = np.cos(ang), np.sin(ang)
    return [(cx + u * a * c - v * b * s, cz + u * a * s + v * b * c) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]


fields = []


def field(cx, cz, a, b, ang):
    if not (-0.5 < cx < SX + 0.5 and -0.5 < cz < SZ + 0.5):
        return
    fields.append((cx, cz, a, b, ang))
    g = 0.010
    col = FIELD[rng.integers(len(FIELD))]
    dr.polygon(P(rect(cx, cz, a - g, b - g, ang)), fill=col)
    # crop rows along the strip
    base = np.array([int(col[i : i + 2], 16) for i in (1, 3, 5)])
    row = tuple(int(v) for v in np.clip(base * rng.uniform(0.88, 0.95), 0, 255))
    along = a >= b or rng.random() < 0.15
    n = int((b if along else a) * 2 / rng.choice([0.017, 0.021, 0.028]))
    c, s = np.cos(ang), np.sin(ang)
    for i in range(1, n):
        o = (i / n * 2 - 1)
        p, q = ((-a + 0.02, o * b), (a - 0.02, o * b)) if along else ((o * a, -b + 0.02), (o * a, b - 0.02))
        dr.line(P([(cx + p[0] * c - p[1] * s, cz + p[0] * s + p[1] * c), (cx + q[0] * c - q[1] * s, cz + q[0] * s + q[1] * c)]), fill=row, width=2)


# farmland in big tracts, each lying its own way
tracts = [(x, z) for x in np.arange(-0.5, SX + 1.6, 2.1) for z in np.arange(-0.5, SZ + 1.6, 1.9)]
for x, z in tracts:
    parcels(((x + rng.uniform(-0.2, 0.2), z + rng.uniform(-0.2, 0.2)), (1.28, 1.16)), rng.uniform(-0.55, 0.55))

# the city's ground
zz, xx = np.mgrid[0 : H // 4, 0 : W // 4]
U = urban(xx / (W // 4) * SX, zz / (H // 4) * SZ)
mask = Image.fromarray((np.clip(U * 9, 0, 1) * 255).astype("uint8")).resize((W, H), Image.BICUBIC)
im.paste(Image.new("RGB", (W, H), "#efece4"), (0, 0), mask)
dr = ImageDraw.Draw(im)

# roads: a ring, six ways out, and the lanes of the country
ring = [(C[0] + 2.15 * np.cos(a), C[1] + 1.92 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 120)]
ways = []
for a in (0.25, 1.22, 2.35, 3.35, 4.25, 5.45):
    t = np.linspace(0, 9.5, 60)
    bend = np.sin(t * 0.55 + a) * 0.22 * np.clip(t / 3, 0, 1)
    ways.append([(C[0] + r * np.cos(a) - b * np.sin(a), C[1] + (r * np.sin(a) + b * np.cos(a))) for r, b in zip(t, bend)])
lanes = []
for k in range(26):
    p = np.array([rng.uniform(0, SX), rng.uniform(0, SZ)])
    d = rng.uniform(0, 6.28)
    pts = [p.copy()]
    for _ in range(14):
        d += rng.normal(0, 0.16)
        p = p + 0.24 * np.array([np.cos(d), np.sin(d)])
        pts.append(p.copy())
    lanes.append(pts)
for pts in lanes:
    dr.line(P(pts), fill="#f6f3e9", width=7, joint="curve")
for w, col in ((30, "#d5d0c2"), (24, "#fbf9f3")):
    for pts in [ring, *ways]:
        dr.line(P(pts), fill=col, width=w, joint="curve")

# the river
rx = np.linspace(-0.3, SX + 0.3, 200)
half = 0.13 + 0.03 * np.sin(rx * 0.9)
up, dn = [(x, river(x) - h) for x, h in zip(rx, half)], [(x, river(x) + h) for x, h in zip(rx, half)]
dr.polygon(P(up + dn[::-1]), fill="#bcd3dc")
for k in (0.035, 0.07):
    for side, sg in ((up, 1), (dn, -1)):
        dr.line(P([(x, z + sg * k) for x, z in side]), fill="#a9c6d2" if k < 0.05 else "#b2ccd7", width=3, joint="curve")
for side in (up, dn):
    dr.line(P(side), fill="#8fb0bd", width=4, joint="curve")

# parks and ponds
ponds = [((7.75, 5.15), 0.20, 31), ((10.95, 3.05), 0.17, 32), ((3.1, 4.2), 0.16, 33), ((14.3, 7.4), 0.18, 34), ((2.2, 6.2), 0.12, 35)]
parks = [((8.15, 5.25), 0.34, 41), ((10.75, 3.25), 0.30, 42), ((9.6, 5.95), 0.18, 43)]
for p, r, sd in parks:
    dr.polygon(P(blob(p, r, sd)), fill="#c5d6ae", outline="#a9c08f", width=3)
for p, r, sd in ponds:
    dr.polygon(P(blob(p, r, sd)), fill="#b7d0da", outline="#8fb0bd", width=4)

# the farms, each by its trade
trees, sheds = [], []                             # trees: x, z, size; sheds: x, z, half w, half d, h, angle
outline = [blob(p, r, 60 + i) for i, (p, r, _, _) in enumerate(FARMS)]
from matplotlib.path import Path as Ring  # noqa: E402

rings = [Ring(o) for o in outline]
for i, ((cx, cz), r, kind, _) in enumerate(FARMS):
    dr.polygon(P(outline[i]), fill="#cfdcae", outline="#8aa56a", width=5)
    ang = rng.uniform(-0.5, 0.5)
    c, s = np.cos(ang), np.sin(ang)
    at = lambda a, b: (cx + a * c - b * s, cz + a * s + b * c)
    if kind in ("PICK", "HORT"):
        # tunnels of film, side by side; the rest in rows of plants
        for b in np.arange(-r, r, 0.052):
            for a0 in np.arange(-r, r, 0.30):
                x, z = at(a0 + 0.14, b)
                ends = [at(a0 + 0.02, b), at(a0 + 0.26, b)]
                if all(rings[i].contains_point(e, radius=-0.03) for e in ends) and (kind == "HORT" or b < r * 0.12):
                    sheds.append((x, z, 0.125, 0.019, 0.026, ang))
                else:
                    for a in np.arange(a0 + 0.02, a0 + 0.28, 0.046):
                        q = at(a, b)
                        if rings[i].contains_point(q, radius=-0.02):
                            trees.append((*q, 0.012))
    elif kind in ("LEIS", "EDU"):
        x, z = at(r * 0.25, -r * 0.1)
        dr.polygon(P(blob((x, z), r * 0.36, 80 + i)), fill="#b7d0da", outline="#8fb0bd", width=4)
        for k in range(150):
            a, b = rng.uniform(-r, r, 2)
            q = at(a, b)
            if rings[i].contains_point(q, radius=-0.03) and np.hypot(q[0] - x, q[1] - z) > r * 0.42:
                trees.append((*q, rng.uniform(0.012, 0.021)))
        for k in range(5):
            q = at(-r * 0.55 + k * 0.075, r * 0.45 + 0.03 * (k % 2))
            if rings[i].contains_point(q, radius=-0.02):
                sheds.append((*q, 0.026, 0.017, 0.032, ang))
    elif kind == "LIVE":
        for b in np.arange(-r * 0.7, r * 0.7, 0.085):
            q = at(0, b)
            if rings[i].contains_point(q, radius=-0.1):
                sheds.append((*q, r * 0.5, 0.022, 0.034, ang))
    else:
        for b in np.arange(-r, r, 0.045):
            ends = [a for a in np.arange(-r * 1.2, r * 1.2, 0.02) if rings[i].contains_point(at(a, b), radius=-0.025)]
            if ends:
                dr.line(P([at(ends[0], b), at(ends[-1], b)]), fill="#9dba78", width=5)

# trees along the lanes, in the parks, by the river
for pts in lanes:
    for p, q in zip(pts, pts[1:]):
        for t in (0.2, 0.6):
            if rng.random() < 0.55:
                x, z = p + (q - p) * t + rng.normal(0, 0.012, 2) + np.array([-(q - p)[1], (q - p)[0]]) * 0.16
                if urban(x, z) < 0.05:
                    trees.append((x, z, rng.uniform(0.012, 0.022)))
for p, r, sd in parks:
    g = Ring(blob(p, r, sd))
    for k in range(int(r * 900)):
        q = p[0] + rng.uniform(-r, r) * 1.2, p[1] + rng.uniform(-r, r) * 1.2
        if g.contains_point(q, radius=-0.02) and not any(np.hypot(q[0] - w[0][0], q[1] - w[0][1]) < w[1] * 1.15 for w in ponds):
            trees.append((*q, rng.uniform(0.013, 0.024)))
for x in np.arange(0.4, SX - 0.4, 0.07):
    if rng.random() < 0.5:
        trees.append((x, river(x) + rng.choice([-1, 1]) * rng.uniform(0.19, 0.25), rng.uniform(0.012, 0.02)))
for k in range(90):
    x, z = rng.uniform(0.3, SX - 0.3), rng.uniform(0.3, SZ - 0.3)
    if urban(x, z) < 0.02 and abs(z - river(x)) > 0.3 and not any(g.contains_point((x, z), radius=0.1) for g in rings):
        for _ in range(rng.integers(3, 9)):
            trees.append((x + rng.normal(0, 0.05), z + rng.normal(0, 0.04), rng.uniform(0.012, 0.022)))

# ---------------------------------------------------------------- the town
occ = np.zeros((int(SZ * 125), int(SX * 125)), bool)
draw_road = Image.new("L", (occ.shape[1], occ.shape[0]))
rd = ImageDraw.Draw(draw_road)
for pts in [ring, *ways]:
    rd.line([(x * 125, z * 125) for x, z in pts], fill=255, width=12)
for p, r, sd in [*parks, *ponds]:
    rd.polygon([(x * 125, z * 125) for x, z in blob(p, r, sd)], fill=255)
for o in outline:
    rd.polygon([(x * 125, z * 125) for x, z in o], fill=255)
rd.line([(x * 125, river(x) * 125) for x in rx], fill=255, width=46)
occ |= np.asarray(draw_road) > 0


def free(x, z, a, b, ang):
    c, s = np.cos(ang), np.sin(ang)
    u, v = np.meshgrid(np.linspace(-a, a, max(3, int(a * 250))), np.linspace(-b, b, max(3, int(b * 250))))
    i, j = ((z + u * s + v * c) * 125).astype(int), ((x + u * c - v * s) * 125).astype(int)
    if i.min() < 0 or j.min() < 0 or i.max() >= occ.shape[0] or j.max() >= occ.shape[1] or occ[i, j].any():
        return False
    occ[i, j] = True
    return True


town = []
quarters = [(C + 1.35 * np.array([np.cos(a), np.sin(a)]), a * 0.35 + 0.12) for a in np.linspace(0.4, 0.4 + 2 * np.pi, 6, endpoint=False)] + [(C, 0.12)]
qc = np.array([q[0] for q in quarters])
BW, BD, ST = 0.36, 0.23, 0.045
for qi, (qp, ang) in enumerate(quarters):
    c, s = np.cos(ang), np.sin(ang)
    for ix in range(-11, 12):
        for iz in range(-14, 15):
            bx, bz = ix * (BW + ST), iz * (BD + ST)
            cx, cz = qp[0] + bx * c - bz * s, qp[1] + bx * s + bz * c
            if np.argmin(np.hypot(*(qc - (cx, cz)).T)) != qi:
                continue
            d = float(urban(cx, cz))
            if d < 0.06 or rng.random() > 0.35 + d * 2.5 or rng.random() < 0.045:
                continue
            lots, todo = [], [(-BW / 2, -BD / 2, BW / 2, BD / 2)]
            while todo:
                a0, b0, a1, b1 = todo.pop()
                w, h = a1 - a0, b1 - b0
                if max(w, h) < 0.10 + 0.08 * rng.random():
                    lots.append((a0, b0, a1, b1))
                elif w > h:
                    m = a0 + w * rng.uniform(0.38, 0.62)
                    todo += [(a0, b0, m, b1), (m, b0, a1, b1)]
                else:
                    m = b0 + h * rng.uniform(0.38, 0.62)
                    todo += [(a0, b0, a1, m), (a0, m, a1, b1)]
            core = np.exp(-(np.hypot(cx - C[0], cz - C[1]) / 1.15) ** 2) + 0.5 * np.exp(-(np.hypot(cx - 10.9, cz - 4.9) / 0.55) ** 2) + 0.4 * np.exp(-(np.hypot(cx - 8.4, cz - 3.4) / 0.5) ** 2)
            for a0, b0, a1, b1 in lots:
                if rng.random() < 0.08 + 0.3 * (1 - min(1, d * 2)):
                    continue
                hw, hd = (a1 - a0) / 2 - 0.010, (b1 - b0) / 2 - 0.010
                if min(hw, hd) < 0.012:
                    continue
                u, v = (a0 + a1) / 2, (b0 + b1) / 2
                x, z = cx + u * c - v * s, cz + u * s + v * c
                if not free(x, z, hw, hd, ang):
                    continue
                h = 0.028 + 0.05 * rng.random() ** 1.5 + 0.05 * d * rng.random()
                if rng.random() < core * 0.55:
                    town.append((x, z, hw, hd, 0.035 + 0.02 * rng.random(), ang, 0))
                    f = rng.uniform(0.52, 0.72)
                    m = min(hw, hd) * f + 0.004
                    town.append((x, z, min(hw * f, m * 1.5), min(hd * f, m * 1.5), 0.12 + 0.42 * core * rng.random() ** 1.4 + 0.05, ang, 0))
                elif min(hw, hd) > 0.03 and rng.random() < 0.35:
                    n = 3 if max(hw, hd) > 0.055 else 2
                    for i in range(n):
                        o = (i - (n - 1) / 2) * 2 * hw / n
                        town.append((x + o * c, z + o * s, hw / n * 0.55, hd, h * 1.2 + 0.01, ang, 0))
                else:
                    town.append((x, z, hw, hd, h, ang, 0))
# villages among the fields
for k in range(46):
    x, z = rng.uniform(0.6, SX - 0.6), rng.uniform(0.6, SZ - 0.6)
    if urban(x, z) > 0.0 or abs(z - river(x)) < 0.35 or np.hypot(*(C - (x, z))) < 3.4:
        continue
    ang = rng.uniform(-0.4, 0.4)
    c, s = np.cos(ang), np.sin(ang)
    for i in range(rng.integers(7, 18)):
        a, b = rng.integers(-3, 4) * 0.062 + rng.normal(0, 0.006), rng.integers(-2, 3) * 0.058
        q = x + a * c - b * s, z + a * s + b * c
        if free(*q, 0.024, 0.017, ang):
            town.append((*q, 0.018 + 0.006 * rng.random(), 0.011, 0.024, ang, 1))
town += [(*sh, 2) for sh in sheds]
B = np.array(town)

# shade at the feet of the buildings
fine = 100
G = np.zeros((int(SZ * fine), int(SX * fine)))
for x, z, hw, hd, h, ang, kind in town:
    R = int((hw + hd) * fine) + 3
    ci, cj = int(z * fine), int(x * fine)
    i, j = np.mgrid[ci - R : ci + R + 1, cj - R : cj + R + 1]
    ok = (i >= 0) & (j >= 0) & (i < G.shape[0]) & (j < G.shape[1])
    i, j = i[ok], j[ok]
    dx, dz = (j + 0.5) / fine - x, (i + 0.5) / fine - z
    a, b = dx * np.cos(ang) + dz * np.sin(ang), -dx * np.sin(ang) + dz * np.cos(ang)
    cov = np.clip((hw - abs(a)) * fine + 0.5, 0, 1) * np.clip((hd - abs(b)) * fine + 0.5, 0, 1)
    G[i, j] = np.maximum(G[i, j], cov * h)
ao = 0
for sg, k in ((1.4, 0.30), (3.5, 0.32), (8, 0.26), (20, 0.20)):
    ao = ao + k * np.clip(nd.gaussian_filter(G, sg) / (sg / fine * 1.5), 0, 1)

# ---------------------------------------------------------------- the ground's temperature, cell by cell
zc, xc = np.mgrid[0:NZ, 0:NX]
X, Z = (xc + 0.5) * CELL, (zc + 0.5) * CELL
cover = nd.zoom(np.asarray(Image.fromarray((np.clip(G / 0.02, 0, 1) * 255).astype("uint8")).resize((NX, NZ), Image.BOX)) / 255.0, 1)
tall = np.asarray(Image.fromarray(G.astype("f4")).resize((NX, NZ), Image.BOX))
u = urban(X, Z)
built = nd.gaussian_filter(cover, 1.1)
T = 0.55 * smooth(5, 1.2) + 0.35 * smooth(6, 4)                 # farmland, about its own median
hot = 2.4 + 3.6 * np.clip(built * 1.5, 0, 1) + 2.2 * nd.gaussian_filter(u, 3) ** 2 + 0.55 * smooth(7, 1.0) - 6.0 * np.clip(nd.gaussian_filter(tall, 1) - 0.12, 0, 0.12)
w = np.clip(u * 5, 0, 1)
T = T * (1 - w) + hot * w
kind = np.where(u > 0.05, 1, 0)                                  # 1: where people live
wet = abs(Z - river(X)) < 0.15
for p, r, sd in ponds:
    wet |= Ring(blob(p, r, sd)).contains_points(np.stack([X.ravel(), Z.ravel()], 1)).reshape(X.shape)
green = np.zeros_like(wet)
for p, r, sd in parks:
    green |= Ring(blob(p, r, sd)).contains_points(np.stack([X.ravel(), Z.ravel()], 1)).reshape(X.shape)
T = np.where(green, 0.8 + 0.4 * smooth(9, 1), T)
T = np.where(wet, -4.2, T)
kind = np.where(green | wet, 2, kind)
farm = np.zeros_like(kind)
for i, g in enumerate(rings):
    m = g.contains_points(np.stack([X.ravel(), Z.ravel()], 1)).reshape(X.shape)
    farm[m] = i + 1
    T = np.where(m, 0.35 + 0.35 * smooth(20 + i, 1), T)
T = nd.gaussian_filter(T, 0.75)                                  # the satellite sees no finer than 100 m
kind = np.where(farm > 0, 3, kind)

out = ROOT / "public" / "heat"
out.mkdir(parents=True, exist_ok=True)
for f in out.iterdir():
    f.unlink()
im.resize((int(SX * PX), int(SZ * PX)), Image.LANCZOS).save(out / "land.avif", quality=50, speed=4)
Image.fromarray((np.clip(ao, 0, 1) * 255).astype("uint8")).convert("L").save(out / "shade.avif", quality=60, speed=4)
planes = [((T + 8) / 20 * 255).round().clip(0, 255).astype("u1"), kind.astype("u1"), farm.astype("u1")]
(out / "cells.gz").write_bytes(gzip.compress(b"".join(p.tobytes() for p in planes), 9, mtime=0))
scale = [2000, 2000, 20000, 20000, 20000, 10000, 1]
(out / "town.gz").write_bytes(gzip.compress(np.round(B * scale).clip(-32768, 32767).astype("<i2").tobytes(), 9, mtime=0))
TR = np.array(trees)
np.round(TR * [2000, 2000, 20000]).clip(-32768, 32767).astype("<i2").tofile(out / "trees.bin")
meta = {"sx": SX, "sz": SZ, "cell": CELL, "nx": NX, "nz": NZ, "town": scale, "trees": [2000, 2000, 20000], "farms": [{"at": list(p), "r": r, "kind": k, "to": list(t) if t else None} for p, r, k, t in FARMS]}
(ROOT / "src" / "data" / "heat.json").write_text(json.dumps(meta) + "\n", encoding="utf8", newline="\n")
print(len(town), "boxes", len(trees), "trees", "T", T.min().round(1), T.max().round(1), "homes", (kind == 1).sum(), [f.name + " %dKB" % (f.stat().st_size // 1024) for f in out.iterdir()])
if "--preview" in sys.argv:
    (ROOT / ".scratch").mkdir(exist_ok=True)
    a = im.resize((1600, 1000), Image.LANCZOS)
    a = Image.composite(Image.new("RGB", a.size, "#77736a"), a, Image.fromarray((np.clip(ao, 0, 1) * 200).astype("uint8")).resize(a.size))
    a.save(ROOT / ".scratch" / "heat-land.png")
    stops = np.array([[0x2f, 0x61, 0x77], [0x6f, 0xa3, 0xa6], [0xc9, 0xd7, 0xbd], [0xf2, 0xe3, 0xbd], [0xee, 0xb2, 0x7c], [0xd9, 0x71, 0x4c], [0xa8, 0x3a, 0x2a]], float)
    t = np.clip((T + 5) / 13 * 6, 0, 5.999)
    k = t.astype(int)
    rgb = stops[k] + (stops[np.minimum(k + 1, 6)] - stops[k]) * (t - k)[..., None]
    Image.fromarray(rgb.astype("uint8")).resize((1600, 1000), Image.NEAREST).save(ROOT / ".scratch" / "heat-cells.png")
