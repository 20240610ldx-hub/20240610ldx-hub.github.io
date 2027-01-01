"""The rest of the neighbourhood, so the city is not one block repeated: a park, a sports ground, a
shopping street, a market, courtyard flats, a library, a church, a picture house and an elevated line.
They are scenery: nothing in them carries data."""
import numpy as np
from math import cos, sin, pi, tau
from dio import Mesh
from school import (FH, BASE, STREET, SEAM, LOT_W, TILE_W, TILE_D, wall, pane, car, tree, shrub, fence, lamp_post)

CARS = ["car-red", "car-blue", "car-white", "car-dark", "car-green"]


def base(rng, surface="walk", parked=2):
    """Streets, pavement, kerbs, lamps and parked cars shared by every block. Returns the lot's inner box."""
    m, glass, lamps = Mesh(), Mesh(), []
    x0, x1, y0, y1 = -TILE_W / 2, TILE_W / 2, -TILE_D / 2, TILE_D / 2
    cx1, ly0, z, e = x0 + LOT_W, y0 + STREET, 0.16, SEAM
    m.quad((x0 - e, y0 - e, 0), (x1 + e, y0 - e, 0), (x1 + e, ly0, 0), (x0 - e, ly0, 0), "asphalt")
    m.quad((cx1, ly0, 0), (x1 + e, ly0, 0), (x1 + e, y1 + e, 0), (cx1, y1 + e, 0), "asphalt")
    for i in range(10):
        a = x0 + 2.0 + i * 5.0
        m.quad((a, y0 + 2.9, 0.012), (a + 2.4, y0 + 2.9, 0.012), (a + 2.4, y0 + 3.06, 0.012), (a, y0 + 3.06, 0.012), "paint")
    for i in range(8):
        a = ly0 + 1.5 + i * 5.0
        m.quad((cx1 + 2.92, a, 0.012), (cx1 + 3.08, a, 0.012), (cx1 + 3.08, a + 2.4, 0.012), (cx1 + 2.92, a + 2.4, 0.012), "paint")
    m.box(x0 - e, ly0, 0, cx1, y1 + e, z, surface, skip=("bottom",))
    m.box(x0, ly0 - 0.18, 0, cx1 + 0.18, ly0, z + 0.02, "curb", skip=("bottom",))
    m.box(cx1, ly0, 0, cx1 + 0.18, y1, z + 0.02, "curb", skip=("bottom",))
    for a, b in ((x0 + 4.0, ly0 + 0.5), (x0 + 24.0, ly0 + 0.5), (cx1 - 0.6, y1 - 7.0)):
        lamps.append(lamp_post(m, a, b, z))
    cols = list(CARS)
    rng.shuffle(cols)
    for k in range(parked):
        car(m, x0 + 7 + k * 17 + rng.uniform(-3, 3), y0 + (4.6 if k % 2 == 0 else 1.4), 0, True, cols[k])
    if rng.random() < 0.8:
        car(m, cx1 + 1.4, rng.uniform(-6, 9), 0, False, cols[3])
    return m, glass, lamps, (x0 + 0.8, ly0 + 1.4, cx1 - 1.4, y1 - 0.6, z)


def building(m, glass, ax, ay, bx, by, floors, mat, trim, rng):
    """A plain walled block with windows on all sides, a cornice, a parapet and a flat roof."""
    H = BASE + FH * floors + 0.35
    w, d = bx - ax, by - ay
    for origin, right, length in (((ax, ay, 0), (1, 0, 0), w), ((bx, ay, 0), (0, 1, 0), d), ((bx, by, 0), (-1, 0, 0), w), ((ax, by, 0), (0, -1, 0), d)):
        wall(m, glass, origin, right, length, floors, max(1, int(length // 3.0)), set(), mat, trim, rng)
    m.box(ax - 0.3, ay - 0.3, H - 0.2, bx + 0.3, by + 0.3, H + 0.2, "stone")
    for a, b, c, e in ((ax, ay, bx, ay + 0.3), (ax, by - 0.3, bx, by), (ax, ay + 0.3, ax + 0.3, by - 0.3), (bx - 0.3, ay + 0.3, bx, by - 0.3)):
        m.box(a, b, H + 0.2, c, e, H + 0.95, mat, skip=("bottom",))
    m.quad((ax, ay, H + 0.22), (bx, ay, H + 0.22), (bx, by, H + 0.22), (ax, by, H + 0.22), "roof")
    for _ in range(2):
        cx, cy = rng.uniform(ax + 1.6, bx - 1.6), rng.uniform(ay + 1.6, by - 1.6)
        m.box(cx - 0.8, cy - 0.6, H + 0.2, cx + 0.8, cy + 0.6, H + 0.9, "metal", skip=("bottom",))
    return H


def gable(m, ax, ay, bx, by, z, rise, roof, side, over=0.4):
    """A ridge running along y."""
    cx = (ax + bx) / 2
    for p, q in (((ax - over, z - 0.1), (cx, z + rise)), ((cx, z + rise), (bx + over, z - 0.1))):
        m.quad((p[0], ay - over, p[1]), (q[0], ay - over, q[1]), (q[0], by + over, q[1]), (p[0], by + over, p[1]), roof)
    for y in (ay, by):
        m.face([(ax, y, z), (bx, y, z), (cx, y, z + rise - 0.2)], side)


def bench(m, x, y, z):
    m.box(x, y, z + 0.42, x + 1.8, y + 0.5, z + 0.5, "bark")
    m.box(x, y + 0.45, z + 0.55, x + 1.8, y + 0.52, z + 1.0, "bark")
    for b in (x + 0.1, x + 1.62):
        m.box(b, y + 0.05, z, b + 0.08, y + 0.45, z + 0.42, "iron")


def ring(m, cx, cy, rx0, ry0, rx1, ry1, z, mat, n=32):
    for i in range(n):
        a, b = tau * i / n, tau * (i + 1) / n
        m.quad((cx + rx0 * cos(a), cy + ry0 * sin(a), z), (cx + rx1 * cos(a), cy + ry1 * sin(a), z),
               (cx + rx1 * cos(b), cy + ry1 * sin(b), z), (cx + rx0 * cos(b), cy + ry0 * sin(b), z), mat)


def disc(m, cx, cy, rx, ry, z, mat, n=28):
    m.face([(cx + rx * cos(tau * i / n), cy + ry * sin(tau * i / n), z) for i in range(n)], mat)


def park(rng):
    m, glass, lamps, (ix0, iy0, ix1, iy1, z) = base(rng)
    m.quad((ix0, iy0, z + 0.006), (ix1, iy0, z + 0.006), (ix1, iy1, z + 0.006), (ix0, iy1, z + 0.006), "lawn")
    cx, cy = (ix0 + ix1) / 2, (iy0 + iy1) / 2
    for i in range(20):  # a winding gravel path
        a, b = i / 20, (i + 1) / 20
        p = lambda t: (ix0 + (ix1 - ix0) * t, cy + 5.5 * sin(t * tau))
        (xa, ya), (xb, yb) = p(a), p(b)
        m.quad((xa, ya - 1.1, z + 0.02), (xb, yb - 1.1, z + 0.02), (xb, yb + 1.1, z + 0.02), (xa, ya + 1.1, z + 0.02), "walk")
    px, py = cx + 9.0, cy + 6.0
    disc(m, px, py, 7.2, 5.0, z + 0.03, "water")
    ring(m, px, py, 7.2, 5.0, 8.0, 5.7, z + 0.05, "curb")
    gx, gy = cx - 10.0, cy - 6.5  # bandstand
    disc(m, gx, gy, 3.4, 3.4, z + 0.45, "stone", 8)
    for i in range(8):
        a = tau * i / 8 + pi / 8
        m.cyl((gx + 3.0 * cos(a), gy + 3.0 * sin(a), z), 0.14, 3.4, "frame", 8)
    apex = (gx, gy, z + 5.4)
    for i in range(8):
        a, b = tau * i / 8 + pi / 8, tau * (i + 1) / 8 + pi / 8
        m.face([(gx + 3.7 * cos(a), gy + 3.7 * sin(a), z + 3.4), (gx + 3.7 * cos(b), gy + 3.7 * sin(b), z + 3.4), apex], "slate")
    m.cyl((gx, gy, z + 5.3), 0.08, 0.9, "iron", 6)
    lamps.append((gx, gy, z + 3.0))
    n = 0
    while n < 20:
        tx, ty = rng.uniform(ix0 + 1.5, ix1 - 1.5), rng.uniform(iy0 + 1.5, iy1 - 1.5)
        if ((tx - px) / 9.0) ** 2 + ((ty - py) / 6.6) ** 2 < 1 or (tx - gx) ** 2 + (ty - gy) ** 2 < 30 or abs(ty - (cy + 5.5 * sin((tx - ix0) / (ix1 - ix0) * tau))) < 2.6:
            continue
        tree(m, tx, ty, z, rng, size=rng.uniform(0.75, 1.15), leaves=("blossom", "blossom-b", "leaf-c") if n % 7 == 3 else ("leaf-a", "leaf-b", "leaf-c"))
        n += 1
    for k in range(5):
        bench(m, ix0 + 4 + k * 7.5, cy + 5.5 * sin((4 + k * 7.5) / (ix1 - ix0) * tau) + 1.5, z)
    for a, b in ((cx - 2, cy + 3.0), (cx + 14, cy - 4.5), (ix0 + 6, cy + 7)):
        lamps.append(lamp_post(m, a, b, z))
    return m, glass, lamps


def field(rng):
    m, glass, lamps, (ix0, iy0, ix1, iy1, z) = base(rng)
    m.quad((ix0, iy0, z + 0.006), (ix1, iy0, z + 0.006), (ix1, iy1, z + 0.006), (ix0, iy1, z + 0.006), "lawn")
    cx, cy = (ix0 + ix1) / 2, (iy0 + iy1) / 2 - 1.0
    ring(m, cx, cy, 14.5, 10.0, 19.0, 14.0, z + 0.02, "court", 48)
    for k in (15.7, 16.9, 18.0):
        ring(m, cx, cy, k, k - 4.6, k + 0.08, k - 4.52, z + 0.026, "paint", 48)
    m.quad((cx - 10, cy - 6.5, z + 0.03), (cx + 10, cy - 6.5, z + 0.03), (cx + 10, cy + 6.5, z + 0.03), (cx - 10, cy + 6.5, z + 0.03), "turf")
    for a, b, c, d in ((-10, -6.5, 10, -6.38), (-10, 6.38, 10, 6.5), (-10, -6.5, -9.88, 6.5), (9.88, -6.5, 10, 6.5), (-0.06, -6.5, 0.06, 6.5)):
        m.quad((cx + a, cy + b, z + 0.036), (cx + c, cy + b, z + 0.036), (cx + c, cy + d, z + 0.036), (cx + a, cy + d, z + 0.036), "paint")
    ring(m, cx, cy, 2.2, 2.2, 2.32, 2.32, z + 0.036, "paint")
    for s in (-1, 1):
        gx = cx + s * 10.4
        for dy in (-2.0, 2.0):
            m.cyl((gx, cy + dy, z), 0.07, 2.2, "frame", 8)
        m.box(gx - 0.06, cy - 2.0, z + 2.14, gx + 0.06, cy + 2.0, z + 2.26, "frame")
    for k in range(4):  # bleachers along the back
        m.box(cx - 11, iy1 - 4.4 + k * 0.8, z + k * 0.45, cx + 11, iy1 - 3.6 + k * 0.8, z + k * 0.45 + 0.45, "metal", skip=("bottom",))
    for fx, fy in ((ix0 + 1.0, iy0 + 1.0), (ix1 - 1.0, iy0 + 1.0), (ix0 + 1.0, iy1 - 1.0), (ix1 - 1.0, iy1 - 1.0)):
        m.cyl((fx, fy, z), 0.18, 13.0, "metal", 8, top=0.1)
        m.box(fx - 0.9, fy - 0.2, z + 13.0, fx + 0.9, fy + 0.2, z + 13.7, "iron")
        for k in (-0.55, 0.0, 0.55):
            m.box(fx + k - 0.2, fy - 0.24, z + 13.1, fx + k + 0.2, fy - 0.2, z + 13.6, "bulb")
        lamps.append((fx, fy - 0.8, z + 12.6))
    fence(m, ix0, ix1, iy0 - 0.2, z)
    for k in range(5):
        tree(m, ix0 + 2.5 + k * 9.6, iy0 + 1.0, z, rng, size=0.55)
    return m, glass, lamps


def shops(rng):
    m, glass, lamps, (ix0, iy0, ix1, iy1, z) = base(rng, parked=3)
    mats = ["brick-a", "brick-b", "brick-c", "brick-d", "siding-c", "stone-base"]
    awnings = ["awning-red", "awning-green", "awning-blue", "awning-cream"]
    x = ix0 + 0.4
    while x < ix1 - 4.5:
        w = min(float(rng.uniform(5.6, 8.6)), ix1 - 0.4 - x)
        floors = int(rng.integers(1, 3))
        mat = mats[int(rng.integers(len(mats)))]
        yf, yb = iy0 + 1.2, iy0 + 11.5
        H = 3.9 + floors * 3.1
        m.quad((x, yb, z), (x, yf, z), (x, yf, H), (x, yb, H), mat)
        m.quad((x + w, yf, z), (x + w, yb, z), (x + w, yb, H), (x + w, yf, H), mat)
        m.quad((x + w, yb, z), (x, yb, z), (x, yb, H), (x + w, yb, H), mat)
        m.quad((x, yf, 3.6), (x + w, yf, 3.6), (x + w, yf, H), (x, yf, H), mat)
        m.quad((x, yf, z), (x + w, yf, z), (x + w, yf, 0.62), (x, yf, 0.62), "stone-base")
        for a in (x, x + w * 0.62 - 0.12, x + w - 0.3):
            m.box(a, yf - 0.08, 0.6, a + 0.3, yf + 0.1, 3.6, "frame-dark")
        for a, b in ((x + 0.3, x + w * 0.62 - 0.12), (x + w * 0.62 + 0.18, x + w - 0.3)):
            pane(glass, [(a, yf + 0.06, 0.62), (b, yf + 0.06, 0.62), (b, yf + 0.06, 3.15), (a, yf + 0.06, 3.15)], b - a, 2.5, float(rng.random()))
        colour = awnings[int(rng.integers(len(awnings)))]
        n = int(w / 0.55)
        for i in range(n):
            a, b = x + 0.1 + i * (w - 0.2) / n, x + 0.1 + (i + 1) * (w - 0.2) / n
            stripe = colour if i % 2 == 0 else "awning-cream"
            m.quad((a, yf - 1.25, 2.95), (b, yf - 1.25, 2.95), (b, yf, 3.45), (a, yf, 3.45), stripe)
            m.quad((a, yf - 1.25, 2.72), (b, yf - 1.25, 2.72), (b, yf - 1.25, 2.95), (a, yf - 1.25, 2.95), stripe)
        m.box(x + 0.6, yf - 0.14, 3.55, x + w - 0.6, yf, 4.15, "frame-dark")
        for i in range(int((w - 1.8) / 0.55)):
            a = x + 1.0 + i * 0.55
            m.box(a, yf - 0.17, 3.72, a + 0.3, yf - 0.14, 3.98, "sign" if rng.random() < 0.7 else "paint", skip=("back",))
        for k in range(floors):
            zz = 4.55 + k * 3.1
            for i in range(int(w // 2.4)):
                a = x + 0.7 + i * 2.4
                pane(glass, [(a, yf - 0.02, zz), (a + 1.2, yf - 0.02, zz), (a + 1.2, yf - 0.02, zz + 1.7), (a, yf - 0.02, zz + 1.7)], 1.2, 1.7, float(rng.random()))
                m.box(a - 0.1, yf - 0.14, zz - 0.14, a + 1.3, yf - 0.02, zz, "stone", skip=("back",))
                m.box(a - 0.1, yf - 0.1, zz + 1.7, a + 1.3, yf - 0.02, zz + 1.9, "stone", skip=("back",))
                m.box(a + 0.57, yf - 0.06, zz, a + 0.63, yf - 0.03, zz + 1.7, "frame", skip=("back",))
        m.box(x - 0.05, yf - 0.22, H - 0.1, x + w + 0.05, yf + 0.3, H + 0.45, "stone")
        m.quad((x, yf, H - 0.02), (x + w, yf, H - 0.02), (x + w, yb, H - 0.02), (x, yb, H - 0.02), "tar")
        m.box(x + w * 0.3, yf + 4.0, H, x + w * 0.3 + 1.6, yf + 5.4, H + 0.8, "metal", skip=("bottom",))
        x += w + 0.12
    for k in range(6):  # the yard behind: deliveries and parking
        a = ix0 + 2 + k * 6.6
        m.quad((a, iy1 - 8.0, z + 0.014), (a + 0.12, iy1 - 8.0, z + 0.014), (a + 0.12, iy1 - 2.0, z + 0.014), (a, iy1 - 2.0, z + 0.014), "paint")
        if rng.random() < 0.6:
            car(m, a + 3.0, iy1 - 4.8, z, False, CARS[int(rng.integers(len(CARS)))])
    m.box(ix0 + 1, iy0 + 14.0, z, ix0 + 3.4, iy0 + 15.6, z + 1.3, "frame-green", skip=("bottom",))
    for k in range(4):
        tree(m, ix0 + 3 + k * 11.5, iy1 - 0.8, z, rng, size=0.6)
    lamps.append((ix0 + 12, iy0 - 0.4, 3.0))
    lamps.append((ix0 + 28, iy0 - 0.4, 3.0))
    return m, glass, lamps


def market(rng):
    m, glass, lamps, (ix0, iy0, ix1, iy1, z) = base(rng)
    ax, ay, bx, by = ix0 + 8, iy0 + 13, ix1 - 8, iy1 - 1.5
    for k in range(int((bx - ax) / 4) + 1):
        for y in (ay, by):
            m.cyl((ax + k * (bx - ax) / int((bx - ax) / 4), y, z), 0.18, 4.6, "iron", 8)
    mid = (ay + by) / 2
    for p, q in (((ay - 0.8, z + 4.5), (mid, z + 8.2)), ((mid, z + 8.2), (by + 0.8, z + 4.5))):
        m.quad((ax - 0.8, p[0], p[1]), (bx + 0.8, p[0], p[1]), (bx + 0.8, q[0], q[1]), (ax - 0.8, q[0], q[1]), "roof-green")
    for x in (ax - 0.4, bx + 0.4):
        m.face([(x, ay, z + 4.6), (x, by, z + 4.6), (x, mid, z + 7.9)], "frame-green")
    m.box(ax - 0.9, ay - 0.95, z + 4.35, bx + 0.9, ay - 0.75, z + 4.6, "frame")
    for k in range(5):
        lamps.append((ax + 2.5 + k * (bx - ax - 5) / 4, mid, z + 3.9))
    colours = ["awning-red", "awning-blue", "awning-cream", "awning-green"]
    for row, y in enumerate((iy0 + 2.6, iy0 + 7.6)):
        for k in range(8):
            x = ix0 + 2.2 + k * 4.9 + rng.uniform(-0.3, 0.3)
            if rng.random() < 0.12:
                continue
            col = colours[(k + row) % 4]
            m.box(x, y, z, x + 2.6, y + 1.3, z + 0.95, "bark", skip=("bottom",))
            for i in range(6):
                m.box(x + 0.1 + i * 0.42, y + 0.1, z + 0.95, x + 0.42 + i * 0.42, y + 0.6 + rng.uniform(0, 0.4), z + 1.15, ("flag-red", "awning-green", "sand", "car-white")[int(rng.integers(4))])
            for a, b in ((x, y), (x + 2.5, y), (x, y + 1.2), (x + 2.5, y + 1.2)):
                m.box(a, b, z, a + 0.08, b + 0.08, z + 2.4, "iron", skip=("bottom",))
            m.quad((x - 0.2, y - 0.3, z + 2.35), (x + 2.8, y - 0.3, z + 2.35), (x + 2.8, y + 0.65, z + 2.95), (x - 0.2, y + 0.65, z + 2.95), col)
            m.quad((x - 0.2, y + 0.65, z + 2.95), (x + 2.8, y + 0.65, z + 2.95), (x + 2.8, y + 1.6, z + 2.35), (x - 0.2, y + 1.6, z + 2.35), col)
            if (k + row) % 3 == 0:
                lamps.append((x + 1.3, y + 0.6, z + 2.1))
    for x in (ix0 + 2.0, ix1 - 2.0):
        for y in (iy0 + 16, iy1 - 4):
            tree(m, x, y, z, rng, size=0.8)
    return m, glass, lamps


def flats(rng):
    """A U-shaped walk-up round a planted court that opens to the street."""
    m, glass, lamps, (ix0, iy0, ix1, iy1, z) = base(rng)
    mat = ("brick-c", "brick-a", "brick-d")[int(rng.integers(3))]
    building(m, glass, ix0 + 2.5, iy0 + 3.5, ix0 + 13.5, iy1 - 2.0, 3, mat, "frame", rng)
    building(m, glass, ix1 - 13.5, iy0 + 3.5, ix1 - 2.5, iy1 - 2.0, 3, mat, "frame", rng)
    building(m, glass, ix0 + 13.5, iy1 - 12.0, ix1 - 13.5, iy1 - 2.0, 3, mat, "frame", rng)
    cx = (ix0 + ix1) / 2
    m.quad((ix0 + 14, iy0 + 2.5, z + 0.01), (ix1 - 14, iy0 + 2.5, z + 0.01), (ix1 - 14, iy1 - 13, z + 0.01), (ix0 + 14, iy1 - 13, z + 0.01), "lawn")
    m.quad((cx - 1.1, iy0 + 0.4, z + 0.02), (cx + 1.1, iy0 + 0.4, z + 0.02), (cx + 1.1, iy1 - 13, z + 0.02), (cx - 1.1, iy1 - 13, z + 0.02), "walk")
    disc(m, cx, iy0 + 11, 2.2, 2.2, z + 0.08, "water", 16)
    ring(m, cx, iy0 + 11, 2.2, 2.2, 2.6, 2.6, z + 0.3, "stone", 16)
    for sx in (-1, 1):
        for y in (iy0 + 5.5, iy0 + 15.5):
            tree(m, cx + sx * 4.6, y, z, rng, size=0.72)
        for k in range(5):
            shrub(m, cx + sx * 2.0, iy0 + 3.5 + k * 1.3, z, rng)
    lamps.append(lamp_post(m, cx - 2.0, iy0 + 3.0, z))
    lamps.append(lamp_post(m, cx + 2.0, iy0 + 3.0, z))
    return m, glass, lamps


def library(rng):
    m, glass, lamps, (ix0, iy0, ix1, iy1, z) = base(rng)
    cx = (ix0 + ix1) / 2
    ax, ay, bx, by = cx - 15, iy0 + 13, cx + 15, iy1 - 3
    H = building(m, glass, ax, ay, bx, by, 2, "limestone", "frame-dark", rng)
    top = H + 0.2
    for k in range(6):  # portico
        x = cx - 8.2 + k * 3.28
        m.cyl((x, ay - 2.6, z + 1.0), 0.5, 6.6, "stone", 14, top=0.42)
        m.box(x - 0.65, ay - 3.25, z + 7.6, x + 0.65, ay - 1.95, z + 7.95, "stone")
        m.box(x - 0.65, ay - 3.25, z + 0.7, x + 0.65, ay - 1.95, z + 1.0, "stone")
    m.box(cx - 9.4, ay - 3.4, z + 7.95, cx + 9.4, ay, z + 9.0, "stone")
    m.face([(cx - 9.6, ay - 3.45, z + 9.0), (cx + 9.6, ay - 3.45, z + 9.0), (cx, ay - 3.45, z + 11.6)], "limestone")
    for p, q in (((cx - 9.8, z + 9.0), (cx, z + 11.8)), ((cx, z + 11.8), (cx + 9.8, z + 9.0))):
        m.quad((p[0], ay - 3.6, p[1]), (q[0], ay - 3.6, q[1]), (q[0], ay, q[1]), (p[0], ay, p[1]), "roof-green")
    for k in range(5):
        m.box(cx - 10.6, ay - 6.0 + k * 0.55, z, cx + 10.6, ay - 3.2, z + 0.2 * (k + 1), "stone-base", skip=("bottom",))
    m.cyl((cx, (ay + by) / 2, top), 4.2, 1.6, "limestone", 24)
    for i in range(10):
        a, b = i / 10 * pi / 2, (i + 1) / 10 * pi / 2
        for k in range(24):
            u, v = tau * k / 24, tau * (k + 1) / 24
            p = lambda t, w: (cx + 4.2 * cos(t) * cos(w), (ay + by) / 2 + 4.2 * cos(t) * sin(w), top + 1.6 + 3.4 * sin(t))
            m.quad(p(a, u), p(a, v), p(b, v), p(b, u), "roof-green")
    m.quad((ix0, iy0, z + 0.008), (cx - 4, iy0, z + 0.008), (cx - 4, iy0 + 6, z + 0.008), (ix0, iy0 + 6, z + 0.008), "lawn")
    m.quad((cx + 4, iy0, z + 0.008), (ix1, iy0, z + 0.008), (ix1, iy0 + 6, z + 0.008), (cx + 4, iy0 + 6, z + 0.008), "lawn")
    for sx in (-1, 1):
        lamps.append(lamp_post(m, cx + sx * 11.5, ay - 4.5, z))
        tree(m, cx + sx * 18.0, iy0 + 4.0, z, rng, size=0.95)
        tree(m, cx + sx * 18.4, iy1 - 6.0, z, rng, size=1.05)
        for k in range(5):
            shrub(m, cx + sx * (5.5 + k * 1.6), iy0 + 1.2, z, rng)
    return m, glass, lamps


def church(rng):
    m, glass, lamps, (ix0, iy0, ix1, iy1, z) = base(rng)
    m.quad((ix0, iy0, z + 0.006), (ix1, iy0, z + 0.006), (ix1, iy1, z + 0.006), (ix0, iy1, z + 0.006), "lawn")
    cx = (ix0 + ix1) / 2 - 3
    ax, ay, bx, by = cx - 6, iy0 + 6, cx + 6, iy1 - 3
    m.box(ax, ay, z, bx, by, 9.0, "brick-d", skip=("bottom", "top"))
    gable(m, ax, ay, bx, by, 9.0, 6.0, "slate", "brick-d")
    for k in range(5):  # tall lancets down the side
        y = ay + 3.0 + k * (by - ay - 6) / 4
        pane(glass, [(bx + 0.02, y - 0.55, 2.0), (bx + 0.02, y + 0.55, 2.0), (bx + 0.02, y + 0.55, 6.4), (bx + 0.02, y - 0.55, 6.4)], 1.1, 4.4, float(rng.random()))
        m.face([(bx + 0.03, y - 0.55, 6.4), (bx + 0.03, y + 0.55, 6.4), (bx + 0.03, y, 7.5)], "stone")
        m.box(bx, y - 1.6, z, bx + 0.6, y - 1.1, 7.0, "stone-base", skip=("bottom",))
    pts = [(cx + 1.9 * cos(tau * i / 20), ay - 0.03, 8.2 + 1.9 * sin(tau * i / 20)) for i in range(20)]
    glass.face(pts, "glass", attr=float(rng.random()), uvm=[(p[0] - cx + 1.9, p[2] - 6.3) for p in pts])
    for i in range(8):
        a = tau * i / 8
        m.quad((cx - 0.06, ay - 0.06, 8.2), (cx + 0.06, ay - 0.06, 8.2), (cx + 1.95 * cos(a) + 0.04, ay - 0.06, 8.2 + 1.95 * sin(a)), (cx + 1.95 * cos(a) - 0.04, ay - 0.06, 8.2 + 1.95 * sin(a)), "stone")
    m.quad((cx - 1.3, ay - 0.04, z), (cx + 1.3, ay - 0.04, z), (cx + 1.3, ay - 0.04, 3.4), (cx - 1.3, ay - 0.04, 3.4), "door")
    m.face([(cx - 1.6, ay - 0.08, 3.4), (cx + 1.6, ay - 0.08, 3.4), (cx, ay - 0.08, 5.2)], "stone")
    tx0, ty0 = bx - 0.5, ay - 1.0
    m.box(tx0, ty0, z, tx0 + 5.0, ty0 + 5.0, 15.0, "brick-d", skip=("bottom",))
    m.box(tx0 - 0.2, ty0 - 0.2, 14.6, tx0 + 5.2, ty0 + 5.2, 15.2, "stone")
    for zz in (4.0, 8.0):
        pane(glass, [(tx0 + 1.9, ty0 - 0.02, zz), (tx0 + 3.1, ty0 - 0.02, zz), (tx0 + 3.1, ty0 - 0.02, zz + 2.4), (tx0 + 1.9, ty0 - 0.02, zz + 2.4)], 1.2, 2.4, float(rng.random()))
    for zz in (11.2,):
        m.cyl((tx0 + 2.5, ty0 - 0.06, zz + 0.9), 0.9, 0.05, "frame", 20, axis="y")
        m.box(tx0 + 2.46, ty0 - 0.12, zz + 0.9, tx0 + 2.54, ty0 - 0.08, zz + 1.5, "iron")
        m.box(tx0 + 2.5, ty0 - 0.12, zz + 0.86, tx0 + 3.0, ty0 - 0.08, zz + 0.94, "iron")
    apex = (tx0 + 2.5, ty0 + 2.5, 22.4)
    c = [(tx0 - 0.1, ty0 - 0.1, 15.2), (tx0 + 5.1, ty0 - 0.1, 15.2), (tx0 + 5.1, ty0 + 5.1, 15.2), (tx0 - 0.1, ty0 + 5.1, 15.2)]
    for i in range(4):
        m.face([c[i], c[(i + 1) % 4], apex], "slate")
    m.box(apex[0] - 0.07, apex[1] - 0.07, 22.3, apex[0] + 0.07, apex[1] + 0.07, 23.7, "metal")
    m.box(apex[0] - 0.45, apex[1] - 0.06, 23.0, apex[0] + 0.45, apex[1] + 0.06, 23.16, "metal")
    m.quad((cx - 1.4, iy0, z + 0.02), (cx + 1.4, iy0, z + 0.02), (cx + 1.4, ay, z + 0.02), (cx - 1.4, ay, z + 0.02), "walk")
    for tx, ty, s in ((ix0 + 4, iy0 + 5, 1.1), (ix0 + 6, iy0 + 17, 1.2), (ix0 + 3, iy1 - 5, 1.0), (ix1 - 5, iy0 + 6, 0.95), (ix1 - 4, iy0 + 19, 1.15), (ix1 - 10, iy1 - 4, 1.0), (ix0 + 11, iy1 - 3, 0.8)):
        tree(m, tx, ty, z, rng, size=s)
    fence(m, ix0, ix1, iy0 - 0.2, z, gap=1.8)
    lamps.append(lamp_post(m, cx - 2.6, iy0 + 1.6, z))
    lamps.append((cx, ay - 1.4, 3.0))
    return m, glass, lamps


def cinema(rng):
    m, glass, lamps, (ix0, iy0, ix1, iy1, z) = base(rng, parked=3)
    cx = (ix0 + ix1) / 2 - 6
    ax, ay, bx, by = cx - 11, iy0 + 4.0, cx + 11, iy1 - 2
    m.box(ax, ay, z, bx, by, 11.0, "brick-c", skip=("bottom", "top"))
    m.quad((ax, ay, 11.0), (bx, ay, 11.0), (bx, by, 11.0), (ax, by, 11.0), "tar")
    m.box(ax - 0.2, ay - 0.2, 10.6, bx + 0.2, ay + 0.4, 11.6, "stone")
    for i, (w, h) in enumerate(((12.0, 0.9), (8.0, 0.8), (4.0, 0.7))):
        m.box(cx - w / 2, ay - 0.25, 11.6 + sum((0.9, 0.8, 0.7)[:i]), cx + w / 2, ay + 0.5, 11.6 + sum((0.9, 0.8, 0.7)[:i]) + h, "stone")
    for k in range(5):
        a = ax + 2.2 + k * 4.0
        m.box(a, ay - 0.1, 5.6, a + 1.0, ay, 10.2, "frame-dark")
        pane(glass, [(a + 0.15, ay - 0.12, 5.8), (a + 0.85, ay - 0.12, 5.8), (a + 0.85, ay - 0.12, 10.0), (a + 0.15, ay - 0.12, 10.0)], 0.7, 4.2, float(rng.random()))
    mx0, mx1, my = cx - 6.0, cx + 6.0, ay - 2.6
    m.box(mx0, my, 3.7, mx1, ay, 5.0, "awning-red")
    m.box(mx0 + 0.5, my - 0.04, 3.95, mx1 - 0.5, my, 4.75, "sign-board")
    for i in range(15):
        a = mx0 + 1.0 + i * 0.68
        if i % 5 != 4:
            m.box(a, my - 0.08, 4.12, a + 0.4, my - 0.04, 4.58, "iron", skip=("back",))
    for i in range(25):
        a = mx0 + 0.15 + i * (mx1 - mx0 - 0.3) / 24
        for zz in (3.72, 4.93):
            m.cyl((a, my - 0.05, zz), 0.09, 0.09, "bulb-on", 6)
    for k in range(5):
        a = ay - 2.4 + k * 0.5
        for x in (mx0 + 0.05, mx1 - 0.05):
            m.cyl((x, a, 3.72), 0.09, 0.09, "bulb-on", 6)
    m.box(mx1 - 0.6, ay - 1.2, 5.4, mx1 + 0.1, ay - 0.2, 14.2, "awning-red")
    for i in range(12):
        m.cyl((mx1 + 0.14, ay - 0.7, 5.8 + i * 0.7), 0.16, 0.12, "bulb-on", 8, axis="x")
        m.cyl((mx1 - 0.25, ay - 1.24, 5.8 + i * 0.7), 0.13, 0.1, "bulb-on", 8, axis="y")
    for a in (cx - 8.6, cx + 6.6):
        m.box(a, ay - 0.08, z + 0.6, a + 2.0, ay - 0.02, z + 3.4, "sign-board")
        m.box(a + 0.2, ay - 0.1, z + 0.8, a + 1.8, ay - 0.08, z + 3.2, ("flag-blue", "flag-red")[int(rng.integers(2))])
    for a in (cx - 3.6, cx - 1.6, cx + 0.4, cx + 2.4):
        pane(glass, [(a, ay - 0.04, z), (a + 1.4, ay - 0.04, z), (a + 1.4, ay - 0.04, 3.1), (a, ay - 0.04, 3.1)], 1.4, 2.9, float(rng.random()))
    lamps += [(cx - 3.0, my + 0.8, 3.2), (cx + 3.0, my + 0.8, 3.2), (cx, my - 0.6, 3.4)]
    for k in range(5):
        a = bx + 2.2
        y = iy0 + 3 + k * 5.6
        m.quad((a, y, z + 0.014), (ix1 - 0.6, y, z + 0.014), (ix1 - 0.6, y + 0.12, z + 0.014), (a, y + 0.12, z + 0.014), "paint")
        if rng.random() < 0.75:
            car(m, (a + ix1) / 2, y + 2.8, z, True, CARS[int(rng.integers(len(CARS)))])
    return m, glass, lamps


def rail(rng):
    """An elevated line running the length of the block, with a train on it and lock-ups below."""
    m, glass, lamps, (ix0, iy0, ix1, iy1, z) = base(rng)
    x0, x1 = -TILE_W / 2 - SEAM, TILE_W / 2 + SEAM
    yr, H = 1.5, 6.4
    for k in range(int(TILE_W / 7.1) + 1):
        x = -TILE_W / 2 + 1.0 + k * 7.1
        for y in (yr - 2.6, yr + 2.6):
            m.box(x - 0.16, y - 0.16, 0, x + 0.16, y + 0.16, H, "rail-steel", skip=("bottom",))
            m.box(x - 0.34, y - 0.34, 0, x + 0.34, y + 0.34, 0.5, "stone-base", skip=("bottom",))
        m.box(x - 0.14, yr - 3.1, H - 0.1, x + 0.14, yr + 3.1, H + 0.25, "rail-steel")
    for y in (yr - 2.6, yr + 2.6):
        m.box(x0, y - 0.12, H + 0.1, x1, y + 0.12, H + 0.75, "rail-steel")
        for k in range(int(TILE_W / 1.4)):
            a = x0 + k * 1.4
            m.quad((a, y - 0.13, H + 0.15), (a + 0.12, y - 0.13, H + 0.15), (a + 1.4, y - 0.13, H + 0.7), (a + 1.28, y - 0.13, H + 0.7), "rail-steel")
    for k in range(int((x1 - x0) / 0.8)):
        a = x0 + k * 0.8
        m.box(a, yr - 2.9, H + 0.6, a + 0.28, yr + 2.9, H + 0.75, "bark")
    for y in (yr - 1.9, yr - 0.45, yr + 0.45, yr + 1.9):
        m.box(x0, y - 0.05, H + 0.75, x1, y + 0.05, H + 0.9, "metal")
    for c in range(3):
        a = -20.0 + c * 13.4
        m.box(a, yr - 2.45, H + 1.15, a + 12.9, yr + 0.1, H + 3.9, "train", skip=("bottom",))
        m.box(a + 0.1, yr - 2.3, H + 3.9, a + 12.8, yr - 0.05, H + 4.2, "metal")
        m.box(a, yr - 2.48, H + 1.5, a + 12.9, yr - 2.45, H + 1.85, "awning-red", skip=("back",))
        for i in range(9):
            u = a + 0.75 + i * 1.34
            m.box(u, yr - 2.49, H + 2.3, u + 0.95, yr - 2.46, H + 3.35, "train-window", skip=("back",))
        for u in (a + 1.0, a + 10.4):
            m.box(u, yr - 2.0, H + 0.9, u + 1.5, yr - 0.4, H + 1.15, "tyre")
        lamps.append((a + 6.4, yr - 3.4, H + 2.4))
    for k in range(5):
        a = ix0 + 1.5 + k * 8.2
        m.box(a, iy1 - 9.0, z, a + 6.6, iy1 - 2.0, z + 3.4, ("siding-a", "siding-b", "brick-b")[int(rng.integers(3))], skip=("bottom", "top"))
        m.quad((a, iy1 - 9.0, z + 3.4), (a + 6.6, iy1 - 9.0, z + 3.4), (a + 6.6, iy1 - 2.0, z + 3.4), (a, iy1 - 2.0, z + 3.4), "tar")
        pane(glass, [(a + 0.8, iy1 - 9.02, z + 0.3), (a + 3.4, iy1 - 9.02, z + 0.3), (a + 3.4, iy1 - 9.02, z + 2.6), (a + 0.8, iy1 - 9.02, z + 2.6)], 2.6, 2.3, float(rng.random()))
        m.quad((a + 4.2, iy1 - 9.02, z), (a + 5.6, iy1 - 9.02, z), (a + 5.6, iy1 - 9.02, z + 2.5), (a + 4.2, iy1 - 9.02, z + 2.5), "door")
    for k in range(4):
        car(m, ix0 + 4 + k * 9.5 + rng.uniform(-1, 1), iy0 + 5.0, z, False, CARS[int(rng.integers(len(CARS)))])
    for k in range(4):
        tree(m, ix0 + 4 + k * 11.0, iy1 - 0.6, z, rng, size=0.62)
    return m, glass, lamps


BLOCKS = {"p0": park, "f0": field, "c0": shops, "c1": market, "a0": flats, "l0": library, "l1": church, "l2": cinema, "r0": rail}
