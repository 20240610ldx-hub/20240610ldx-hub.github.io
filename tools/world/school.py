"""Brick city schools after the manner of Chicago's early twentieth century ones (types, not portraits
of particular buildings), and the block each stands on."""
import numpy as np
from math import cos, sin, pi, tau
from dio import Mesh

FH, BASE = 3.5, 1.2  # storey height, stone base
LOT_W, LOT_D = 44.0, 36.0  # pavement to pavement
STREET = 6.0  # carriageway along the front and along the east side
TILE_W, TILE_D = LOT_W + STREET, LOT_D + STREET
SEAM = 0.35

TYPES = [
    dict(W=30, D=14, F=3, nx=9, chimney=True, brick="brick-a", head="pediment", trim="frame-dark"),
    dict(W=26, D=15, F=4, nx=7, chimney=False, brick="brick-b", head="tower", trim="frame-green"),
    dict(W=34, D=13, F=3, nx=11, chimney=True, brick="brick-c", head="step", trim="frame-dark"),
    dict(W=24, D=14, F=3, nx=7, chimney=True, brick="brick-d", head="gable", trim="frame-dark"),
    dict(W=32, D=16, F=2, nx=9, chimney=False, brick="brick-b", head="pediment", trim="frame-green"),
    dict(W=28, D=13, F=4, nx=9, chimney=True, brick="brick-a", head="step", trim="frame-dark"),
]


def pane(glass, pts, ww, wh, rank):
    glass.face(pts, "glass", attr=rank, uvm=[(0, 0), (ww, 0), (ww, wh), (0, wh)])


def wall(m, glass, origin, right, length, floors, bays, skip, mat, trim, rng):
    """One face: brick around the openings, reveals, stone sill and lintel, glazing set back."""
    o = np.array(origin, float)
    r = np.array(right, float)
    up = np.array((0, 0, 1.0))
    n = np.cross(r, up)  # outwards
    P = lambda u, z, d=0.0: tuple(o + r * u + up * z - n * d)
    bw = length / bays
    ww, wh = min(1.8, bw * 0.6), 2.2
    us = [0.0]
    for b in range(bays):
        c = bw * (b + 0.5)
        us += [c - ww / 2, c + ww / 2]
    us.append(length)
    zs = [0.0]
    for k in range(floors):
        zs += [BASE + FH * k + 0.8, BASE + FH * k + 0.8 + wh]
    top = BASE + FH * floors + 0.35
    zs.append(top)
    cuts = sorted(set(zs + [BASE]))
    for i in range(len(us) - 1):
        for j in range(len(cuts) - 1):
            z0, z1 = cuts[j], cuts[j + 1]
            inz = any(zs[2 * k + 1] <= z0 < zs[2 * k + 2] for k in range(floors))
            if i % 2 == 1 and inz and i // 2 not in skip:
                continue
            u0, u1 = us[i], us[i + 1]
            face = "stone-base" if z1 <= BASE + 0.01 else mat
            m.quad(P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1), face, uvm=[(u0, z0), (u1, z0), (u1, z1), (u0, z1)])
    # a stone water table where the base ends
    m.quad(P(0, BASE - 0.1, -0.1), P(length, BASE - 0.1, -0.1), P(length, BASE + 0.14, -0.1), P(0, BASE + 0.14, -0.1), "stone")
    m.quad(P(0, BASE + 0.14, -0.1), P(length, BASE + 0.14, -0.1), P(length, BASE + 0.14, 0), P(0, BASE + 0.14, 0), "stone")
    for b in range(bays):
        if b in skip:
            continue
        u0, u1 = us[2 * b + 1], us[2 * b + 2]
        for k in range(floors):
            z0, z1 = zs[2 * k + 1], zs[2 * k + 2]
            d = 0.32
            m.quad(P(u0, z0), P(u0, z1), P(u0, z1, d), P(u0, z0, d), "reveal")
            m.quad(P(u1, z1), P(u1, z0), P(u1, z0, d), P(u1, z1, d), "reveal")
            m.quad(P(u0, z1), P(u1, z1), P(u1, z1, d), P(u0, z1, d), "reveal")
            m.quad(P(u1, z0), P(u0, z0), P(u0, z0, d), P(u1, z0, d), "reveal")
            for za, zb, out, extra in ((z0 - 0.17, z0, 0.16, 0.14), (z1, z1 + 0.3, 0.07, 0.18)):
                a0, a1 = u0 - extra, u1 + extra
                m.quad(P(a0, za, -out), P(a1, za, -out), P(a1, zb, -out), P(a0, zb, -out), "stone")
                m.quad(P(a0, zb, -out), P(a1, zb, -out), P(a1, zb), P(a0, zb), "stone")
                m.quad(P(a0, za), P(a1, za), P(a1, za, -out), P(a0, za, -out), "stone")
                m.quad(P(a0, za), P(a0, za, -out), P(a0, zb, -out), P(a0, zb), "stone")
                m.quad(P(a1, za, -out), P(a1, za), P(a1, zb), P(a1, zb, -out), "stone")
            if k == floors - 1:  # keystone over the top row
                um = (u0 + u1) / 2
                m.quad(P(um - 0.14, z1, -0.13), P(um + 0.14, z1, -0.13), P(um + 0.2, z1 + 0.42, -0.13), P(um - 0.2, z1 + 0.42, -0.13), "stone")
            rank = float(rng.random())
            pane(glass, [P(u0, z0, d), P(u1, z0, d), P(u1, z1, d), P(u0, z1, d)], u1 - u0, z1 - z0, rank)
            um = (u0 + u1) / 2
            bars = [((u0, z0), (u0 + 0.09, z1)), ((u1 - 0.09, z0), (u1, z1)), ((um - 0.04, z0), (um + 0.04, z1)),
                    ((u0, z0), (u1, z0 + 0.1)), ((u0, z1 - 0.1), (u1, z1)), ((u0, z0 + wh * 0.64), (u1, z0 + wh * 0.64 + 0.09)),
                    ((u0, z0 + wh * 0.32), (u1, z0 + wh * 0.32 + 0.05))]
            for (a0, a1), (b0, b1) in bars:
                m.quad(P(a0, a1, d - 0.04), P(b0, a1, d - 0.04), P(b0, b1, d - 0.04), P(a0, b1, d - 0.04), trim)


def arch(m, glass, cx, y, z0, w, h, depth, rng, seg=14):
    """A round-headed stone doorway: double doors under a lit fanlight."""
    r = w / 2
    spring = z0 + h - r
    half = [(cx + r * cos(pi * i / seg), spring + r * sin(pi * i / seg)) for i in range(seg + 1)]
    fan = [(x, y + depth, z) for x, z in half]
    glass.face(fan, "glass", attr=float(rng.random()), uvm=[(x - cx + r, z - spring + 1.0) for x, z in half])
    for i in range(1, 6):
        a = pi * i / 6
        m.quad((cx, y + depth - 0.04, spring), (cx + 0.04, y + depth - 0.04, spring),
               (cx + r * cos(a) + 0.03, y + depth - 0.04, spring + r * sin(a)), (cx + r * cos(a) - 0.03, y + depth - 0.04, spring + r * sin(a)), "frame-dark")
    m.quad((cx - r, y + depth, z0), (cx + r, y + depth, z0), (cx + r, y + depth, spring), (cx - r, y + depth, spring), "door")
    m.box(cx - 0.05, y + depth - 0.06, z0, cx + 0.05, y + depth - 0.01, spring, "iron", skip=("back", "bottom"))
    m.box(cx - r, y + depth - 0.08, spring - 0.1, cx + r, y + depth - 0.01, spring + 0.08, "stone", skip=("back",))
    edge = [(cx - r, z0)] + half[::-1] + [(cx + r, z0)]
    for a, b in zip(edge, edge[1:]):
        m.quad((a[0], y, a[1]), (b[0], y, b[1]), (b[0], y + depth, b[1]), (a[0], y + depth, a[1]), "stone")
    ro = r + 0.6
    outer = [(cx + ro * cos(pi * i / seg), spring + ro * sin(pi * i / seg)) for i in range(seg + 1)]
    for i in range(seg):
        out = 0.14 if i % 2 else 0.09
        q = [(outer[i][0], y - out, outer[i][1]), (outer[i + 1][0], y - out, outer[i + 1][1]),
             (half[i + 1][0], y - out, half[i + 1][1]), (half[i][0], y - out, half[i][1])]
        m.face(q, "stone")
        m.quad((outer[i][0], y, outer[i][1]), (outer[i + 1][0], y, outer[i + 1][1]), q[1], q[0], "stone")
    for s in (-1, 1):
        m.box(cx + s * r - (0.55 if s < 0 else 0), y - 0.14, z0, cx + s * r + (0.55 if s > 0 else 0), y, spring, "stone", skip=("back", "bottom"))


def lamp_post(m, x, y, z):
    m.cyl((x, y, z), 0.09, 3.6, "iron", 8, top=0.06)
    m.cyl((x, y, z + 3.6), 0.3, 0.12, "iron", 10)
    m.cyl((x, y, z + 3.72), 0.2, 0.34, "bulb", 10, top=0.14)
    m.cyl((x, y, z + 4.06), 0.24, 0.14, "iron", 10, top=0.04)
    return (x, y, z + 3.9)


def school(t, rng):
    """Returns (shell, glazing, lamp positions). The footprint is centred on the origin."""
    m, glass, lamps = Mesh(), Mesh(), []
    W, D, F, nx, mat, trim = t["W"], t["D"], t["F"], t["nx"], t["brick"], t["trim"]
    H = BASE + FH * F + 0.35
    x0, x1, y0, y1 = -W / 2, W / 2, -D / 2, D / 2
    bw = W / nx
    mid = nx // 2
    skip = {mid - 1, mid, mid + 1} if bw < 3.2 else {mid}
    wall(m, glass, (x0, y0, 0), (1, 0, 0), W, F, nx, skip, mat, trim, rng)
    ny = max(3, int(D // 3.3))
    wall(m, glass, (x1, y0, 0), (0, 1, 0), D, F, ny, set(), mat, trim, rng)
    wall(m, glass, (x1, y1, 0), (-1, 0, 0), W, F, nx, set(), mat, trim, rng)
    wall(m, glass, (x0, y1, 0), (0, -1, 0), D, F, ny, set(), mat, trim, rng)
    m.box(x0 - 0.16, y0 - 0.16, BASE + FH - 0.14, x1 + 0.16, y1 + 0.16, BASE + FH + 0.1, "stone")
    m.box(x0 - 0.2, y0 - 0.2, H - 0.42, x1 + 0.2, y1 + 0.2, H - 0.14, "stone")
    for i in range(int(W / 0.7)):  # dentils under the cornice
        x = x0 + 0.35 + i * 0.7
        m.box(x, y0 - 0.34, H - 0.14, x + 0.3, y0 - 0.1, H + 0.04, "stone", skip=("back",))
    for i in range(int(D / 0.7)):
        y = y0 + 0.35 + i * 0.7
        m.box(x1 + 0.1, y, H - 0.14, x1 + 0.34, y + 0.3, H + 0.04, "stone", skip=("left",))
    m.box(x0 - 0.5, y0 - 0.5, H + 0.04, x1 + 0.5, y1 + 0.5, H + 0.42, "stone")
    # parapet, coping and roof
    p0, p1 = H + 0.42, H + 1.45
    for a, b, c, d in ((x0, y0, x1, y0 + 0.35), (x0, y1 - 0.35, x1, y1), (x0, y0 + 0.35, x0 + 0.35, y1 - 0.35), (x1 - 0.35, y0 + 0.35, x1, y1 - 0.35)):
        m.box(a, b, p0, c, d, p1, mat, skip=("bottom", "top"))
        m.box(a - 0.12, b - 0.12, p1, c + 0.12, d + 0.12, p1 + 0.18, "stone")
    m.quad((x0, y0, p0 + 0.02), (x1, y0, p0 + 0.02), (x1, y1, p0 + 0.02), (x0, y1, p0 + 0.02), "roof")
    for i, x in enumerate(np.linspace(x0, x1, nx + 1)):  # piers breaking the parapet
        m.box(x - 0.22, y0 - 0.08, p0, x + 0.22, y0 + 0.4, p1 + 0.35, mat, skip=("bottom",))
        m.box(x - 0.3, y0 - 0.16, p1 + 0.35, x + 0.3, y0 + 0.48, p1 + 0.55, "stone")
    for k in range(3):
        cx, cy = rng.uniform(x0 + 3, x1 - 3), rng.uniform(y0 + 3.5, y1 - 2.2)
        m.box(cx - 1.2, cy - 0.8, p0, cx + 1.2, cy + 0.8, p0 + rng.uniform(0.7, 1.2), "metal", skip=("bottom",))
        m.cyl((cx - 0.4, cy, p0 + 1.2), 0.45, 0.14, "tar", 12)
    for k in range(5):
        cx, cy = rng.uniform(x0 + 1.5, x1 - 1.5), rng.uniform(y0 + 2, y1 - 1.5)
        m.cyl((cx, cy, p0), 0.16, 0.7, "metal", 8)
        m.cyl((cx, cy, p0 + 0.7), 0.3, 0.16, "metal", 8, top=0.05)
    if t["chimney"]:
        cx = x1 - 3.0
        m.box(cx - 1.0, 1.0, p0, cx + 1.0, 3.0, p0 + 4.6, mat, skip=("bottom",))
        m.box(cx - 1.18, 0.82, p0 + 4.6, cx + 1.18, 3.18, p0 + 4.95, "stone")
        for dx in (-0.45, 0.45):
            m.cyl((cx + dx, 2.0, p0 + 4.95), 0.24, 0.55, "tar", 8)
    # entrance pavilion
    pw = max(6.4, bw * (3 if bw < 3.2 else 1) + 1.0)
    proj, py = 1.0, y0 - 1.0
    top = H + (3.6 if t["head"] == "tower" else 1.9)
    for sx in (-1, 1):
        x = sx * pw / 2
        a, b = ((x, py, 0), (x, y0 + 0.4, 0)) if sx > 0 else ((x, y0 + 0.4, 0), (x, py, 0))
        m.quad(a, b, (b[0], b[1], top), (a[0], a[1], top), mat)
    door_w, door_h = 3.2, 4.4
    hz = BASE + door_h + 0.7
    l, r = -door_w / 2 - 0.55, door_w / 2 + 0.55
    m.quad((-pw / 2, py, 0), (l, py, 0), (l, py, hz), (-pw / 2, py, hz), mat)
    m.quad((r, py, 0), (pw / 2, py, 0), (pw / 2, py, hz), (r, py, hz), mat)
    m.quad((l, py, BASE + door_h + 0.1), (r, py, BASE + door_h + 0.1), (r, py, hz), (l, py, hz), mat)
    spring = BASE + door_h - door_w / 2
    for i in range(14):  # brick spandrels around the arch head
        a0, a1 = pi * i / 14, pi * (i + 1) / 14
        ro = door_w / 2 + 0.55
        p = [(ro * cos(a0), py, spring + ro * sin(a0)), (ro * cos(a1), py, spring + ro * sin(a1))]
        m.face([p[0], (p[0][0], py, hz), (p[1][0], py, hz), p[1]], mat)
    m.quad((-pw / 2, py, hz), (pw / 2, py, hz), (pw / 2, py, top), (-pw / 2, py, top), mat)
    arch(m, glass, 0, py, BASE, door_w, door_h, 0.5, rng)
    m.quad((l, py, 0), (r, py, 0), (r, py, BASE), (l, py, BASE), "stone-base")
    m.box(-pw / 2 - 0.12, py - 0.16, hz + 0.1, pw / 2 + 0.12, py, hz + 0.9, "stone", skip=("back",))
    for i in range(9):  # the incised name, as a run of dark strokes
        x = -1.9 + i * 0.46
        m.box(x, py - 0.18, hz + 0.32, x + 0.28, py - 0.16, hz + 0.68, "reveal", skip=("back",))
    for k in range(1, F):
        z0 = BASE + FH * k + 0.95
        if z0 < hz + 1.0:
            continue
        for cx in (-1.55, 0, 1.55):
            d = -0.02
            pane(glass, [(cx - 0.6, py + d, z0), (cx + 0.6, py + d, z0), (cx + 0.6, py + d, z0 + 2.1), (cx - 0.6, py + d, z0 + 2.1)], 1.2, 2.1, float(rng.random()))
            m.box(cx - 0.74, py - 0.16, z0 - 0.2, cx + 0.74, py, z0, "stone", skip=("back",))
            m.box(cx - 0.74, py - 0.1, z0 + 2.1, cx + 0.74, py, z0 + 2.4, "stone", skip=("back",))
            for bar in ((cx - 0.04, z0, cx + 0.04, z0 + 2.1), (cx - 0.6, z0 + 1.34, cx + 0.6, z0 + 1.43), (cx - 0.66, z0, cx - 0.58, z0 + 2.1), (cx + 0.58, z0, cx + 0.66, z0 + 2.1)):
                m.box(bar[0], py - 0.08, bar[1], bar[2], py - 0.04, bar[3], trim, skip=("back",))
    for sx in (-1, 1):  # stone quoins up the pavilion corners
        for i in range(int(top / 0.62)):
            z = BASE + i * 0.62
            if z + 0.4 > top:
                break
            w_ = 0.7 if i % 2 else 0.45
            x = sx * pw / 2
            m.box(min(x, x - sx * w_) - (0.05 if sx < 0 else 0), py - 0.07, z, max(x, x - sx * w_) + (0.05 if sx > 0 else 0), py, z + 0.4, "stone", skip=("back",))
    m.box(-pw / 2 - 0.3, py - 0.35, top, pw / 2 + 0.3, y0 + 0.5, top + 0.4, "stone")
    zt = top + 0.4
    if t["head"] == "pediment":
        a, b, c = (-pw / 2 - 0.3, py - 0.35, zt), (pw / 2 + 0.3, py - 0.35, zt), (0, py - 0.35, zt + 2.2)
        m.face([a, b, c], "stone")
        back = y0 + 0.5
        m.quad(b, (b[0], back, b[2]), (0, back, c[2]), c, "roof")
        m.quad((a[0], back, a[2]), a, c, (0, back, c[2]), "roof")
        m.face([(a[0], back, a[2]), (0, back, c[2]), (b[0], back, b[2])], mat)
        m.cyl((0, py - 0.4, zt + 0.75), 0.45, 0.06, "reveal", 16, axis="y")
    elif t["head"] == "gable":
        a, b, c = (-pw / 2, py, zt), (pw / 2, py, zt), (0, py, zt + 3.0)
        m.face([a, b, c], mat)
        for p, q in ((a, c), (c, b)):
            m.quad((p[0], py - 0.3, p[2] + 0.22), (q[0], py - 0.3, q[2] + 0.22), (q[0], y0 + 1.5, q[2] + 0.22), (p[0], y0 + 1.5, p[2] + 0.22), "shingle-a")
            m.quad((p[0], py - 0.3, p[2]), (q[0], py - 0.3, q[2]), (q[0], py - 0.3, q[2] + 0.22), (p[0], py - 0.3, p[2] + 0.22), "stone")
    elif t["head"] == "step":
        for i, (w_, h_) in enumerate(((pw - 1.0, 0.7), (pw - 3.0, 0.7), (1.6, 0.6))):
            z = zt + i * 0.7
            m.box(-w_ / 2, py - 0.05, z, w_ / 2, py + 0.5, z + h_, mat, skip=("bottom",))
            m.box(-w_ / 2 - 0.12, py - 0.17, z + h_ - 0.14, w_ / 2 + 0.12, py + 0.62, z + h_, "stone")
    else:  # tower: a clock over a hipped cap
        m.cyl((0, py - 0.12, top - 1.35), 0.95, 0.12, "stone", 24, axis="y")
        m.cyl((0, py - 0.16, top - 1.35), 0.78, 0.05, "frame", 24, axis="y")
        m.box(-0.04, py - 0.2, top - 1.35, 0.04, py - 0.17, top - 0.75, "iron")
        m.box(0, py - 0.2, top - 1.39, 0.45, py - 0.17, top - 1.31, "iron")
        cx, cy, hw, hd = 0, (py + y0 + 0.5) / 2, pw / 2 + 0.2, (y0 + 0.5 - py) / 2 + 0.3
        apex = (0, cy, zt + 2.6)
        c = [(-hw, cy - hd, zt), (hw, cy - hd, zt), (hw, cy + hd, zt), (-hw, cy + hd, zt)]
        for i in range(4):
            m.face([c[i], c[(i + 1) % 4], apex], "shingle-a")
        m.cyl((0, cy, zt + 2.5), 0.05, 1.4, "iron", 6)
    for k in range(5):  # steps down to the walk
        out = 0.42 * (5 - k)
        m.box(-door_w / 2 - 1.0, py - out, k * BASE / 5, door_w / 2 + 1.0, py, (k + 1) * BASE / 5, "stone-base", skip=("bottom", "back"))
    for sx in (-1, 1):
        x = sx * (door_w / 2 + 1.25)
        m.box(x - 0.25, py - 2.1, 0, x + 0.25, py, BASE + 0.05, "stone", skip=("bottom",))
        m.box(x - 0.33, py - 2.18, BASE + 0.05, x + 0.33, py - 1.6, BASE + 0.25, "stone")
        lamps.append(lamp_post(m, x, py - 1.9, BASE + 0.25))
    return m, glass, lamps


def car(m, x, y, z, along_x, colour):
    """A small saloon: body, cabin with sloped glass, four wheels."""
    def P(a, b, c):
        return (x + a, y + b, z + c) if along_x else (x - b, y + a, z + c)

    def slab(prof, half, mat):
        front = [P(a, -half, c) for a, c in prof]
        back = [P(a, half, c) for a, c in prof]
        m.face(front, mat)
        m.face(back[::-1], mat)
        for i in range(len(prof)):
            j = (i + 1) % len(prof)
            m.quad(front[j], front[i], back[i], back[j], mat)

    slab([(-2.2, 0.35), (2.2, 0.35), (2.25, 0.78), (1.9, 0.95), (0.95, 1.02), (-1.35, 1.02), (-2.2, 0.9)], 0.9, colour)
    slab([(-1.3, 1.02), (0.92, 1.02), (0.35, 1.55), (-0.85, 1.56)], 0.82, "car-glass")
    slab([(-0.9, 1.53), (0.4, 1.53), (0.28, 1.62), (-0.82, 1.63)], 0.8, colour)
    for a in (-1.45, 1.45):
        for b in (-0.92, 0.72):
            o = P(a, b, 0.36)
            m.cyl(o, 0.36, 0.2, "tyre", 12, axis="y" if along_x else "x")


def tree(m, x, y, z, rng, size=1.0, leaves=("leaf-a", "leaf-b", "leaf-c")):
    h = rng.uniform(2.0, 2.8) * size
    m.cyl((x, y, z), 0.2 * size, h, "bark", 7, top=0.13 * size)
    for k in range(3):
        a = tau * (k / 3) + rng.uniform(0, 1)
        dx, dy = cos(a) * 1.0 * size, sin(a) * 1.0 * size
        top = np.array((x + dx, y + dy, z + h + 0.9 * size))
        base = np.array((x, y, z + h - 0.2))
        side = np.array((-dy, dx, 0)) * 0.06
        m.quad(base - side, base + side, top + side * 0.4, top - side * 0.4, "bark")
        m.quad(base - (0, 0, 0.07), base + (0, 0, 0.07), top + (0, 0, 0.03), top - (0, 0, 0.03), "bark")
    r = np.array((2.3, 2.3, 1.9)) * size
    m.crown((x, y, z + h + 1.3 * size), r, int(620 * size * size), 0.34 * size, leaves, rng)


def shrub(m, x, y, z, rng, leaves=("leaf-b", "leaf-a")):
    m.crown((x, y, z + 0.45), np.array((0.7, 0.7, 0.55)), 90, 0.17, leaves, rng)


def house(m, glass, x, y, z, rng, siding, shingle):
    """A two-flat with a gable roof, the neighbour across the street."""
    w, d, h = rng.uniform(5.2, 6.4), rng.uniform(8.0, 9.4), rng.uniform(5.2, 6.0)
    m.box(x - w / 2, y - d / 2, z, x + w / 2, y + d / 2, z + h, siding, skip=("bottom", "top"))
    a, b, c = (x - w / 2 - 0.35, z + h - 0.1), (x + w / 2 + 0.35, z + h - 0.1), (x, z + h + 2.4)
    y0, y1 = y - d / 2 - 0.35, y + d / 2 + 0.35
    for p, q in ((a, c), (c, b)):
        m.quad((p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1]), shingle)
    for yy in (y - d / 2, y + d / 2):
        m.face([(x - w / 2, yy, z + h), (x + w / 2, yy, z + h), (x, yy, z + h + 2.2)], siding)
    m.box(x + w / 4, y, z + h + 0.6, x + w / 4 + 0.7, y + 0.7, z + h + 2.9, "brick-d", skip=("bottom",))
    for k in range(2):
        for sx in (-1, 1):
            cx, cz = x + sx * w * 0.23, z + 1.0 + k * 2.5
            pane(glass, [(cx - 0.55, y - d / 2 - 0.02, cz), (cx + 0.55, y - d / 2 - 0.02, cz), (cx + 0.55, y - d / 2 - 0.02, cz + 1.45), (cx - 0.55, y - d / 2 - 0.02, cz + 1.45)], 1.1, 1.45, float(rng.random()))
            m.box(cx - 0.66, y - d / 2 - 0.12, cz - 0.12, cx + 0.66, y - d / 2 - 0.02, cz, "frame", skip=("back",))
            m.box(cx - 0.03, y - d / 2 - 0.06, cz, cx + 0.03, y - d / 2 - 0.03, cz + 1.45, "frame", skip=("back",))
    for k in range(2):
        cy, cz = y - d * 0.2 + k * d * 0.4, z + 1.2 + 2.4 * (k % 2)
        pane(glass, [(x + w / 2 + 0.02, cy - 0.5, cz), (x + w / 2 + 0.02, cy + 0.5, cz), (x + w / 2 + 0.02, cy + 0.5, cz + 1.3), (x + w / 2 + 0.02, cy - 0.5, cz + 1.3)], 1.0, 1.3, float(rng.random()))


def fence(m, x0, x1, y, z, gap=0.0):
    n = int((x1 - x0) / 0.32)
    for i in range(n + 1):
        x = x0 + i * (x1 - x0) / n
        if gap and abs(x) < gap:
            continue
        m.box(x - 0.025, y - 0.025, z, x + 0.025, y + 0.025, z + 1.25, "iron", skip=("bottom",))
    for a, b in ((x0, -gap), (gap, x1)) if gap else ((x0, x1),):
        for h in (0.25, 1.05):
            m.box(a, y - 0.03, z + h, b, y + 0.03, z + h + 0.06, "iron")


def yard_court(m, bx0, bx1, by0, by1, z):
    m.quad((bx0, by0, z + 0.012), (bx1, by0, z + 0.012), (bx1, by1, z + 0.012), (bx0, by1, z + 0.012), "court")
    for a, b, c, d in ((bx0 + 0.4, by0 + 0.4, bx1 - 0.4, by0 + 0.5), (bx0 + 0.4, by1 - 0.5, bx1 - 0.4, by1 - 0.4), (bx0 + 0.4, by0 + 0.4, bx0 + 0.5, by1 - 0.4),
                       (bx1 - 0.5, by0 + 0.4, bx1 - 0.4, by1 - 0.4), ((bx0 + bx1) / 2 - 0.05, by0 + 0.4, (bx0 + bx1) / 2 + 0.05, by1 - 0.4)):
        m.quad((a, b, z + 0.016), (c, b, z + 0.016), (c, d, z + 0.016), (a, d, z + 0.016), "paint")
    for hx in (bx0 + 0.9, bx1 - 0.9):
        m.cyl((hx, (by0 + by1) / 2, z), 0.08, 3.0, "iron", 8)
        m.box(hx - 0.05, (by0 + by1) / 2 - 0.7, z + 2.7, hx + 0.05, (by0 + by1) / 2 + 0.7, z + 3.7, "frame")


def yard_play(m, bx0, bx1, by0, by1, z):
    m.quad((bx0, by0, z + 0.012), (bx1, by0, z + 0.012), (bx1, by1, z + 0.012), (bx0, by1, z + 0.012), "awning-blue")
    sx, sy = bx0 + 1.5, by0 + 1.4  # a slide
    for dx in (0, 1.2):
        for dy in (0, 1.2):
            m.box(sx + dx, sy + dy, z, sx + dx + 0.12, sy + dy + 0.12, z + 2.2, "iron", skip=("bottom",))
    m.box(sx, sy, z + 2.1, sx + 1.32, sy + 1.32, z + 2.25, "bark")
    m.quad((sx + 1.32, sy + 0.2, z + 2.2), (sx + 4.4, sy + 0.2, z + 0.3), (sx + 4.4, sy + 1.1, z + 0.3), (sx + 1.32, sy + 1.1, z + 2.2), "awning-red")
    wx = bx0 + 7.0  # swings
    for x in (wx, wx + 4.4):
        for y in (by1 - 2.6, by1 - 1.1):
            m.box(x, y, z, x + 0.12, y + 0.12, z + 2.6, "iron", skip=("bottom",))
        m.box(x, by1 - 2.6, z + 2.5, x + 0.12, by1 - 0.98, z + 2.62, "iron")
    m.box(wx, by1 - 1.85, z + 2.52, wx + 4.52, by1 - 1.73, z + 2.64, "iron")
    for x in (wx + 1.1, wx + 2.9):
        m.box(x, by1 - 2.0, z + 0.7, x + 0.6, by1 - 1.6, z + 0.82, "awning-red")
        for dx in (0.03, 0.52):
            m.box(x + dx, by1 - 1.81, z + 0.8, x + dx + 0.04, by1 - 1.77, z + 2.55, "iron")
    qx, qy = bx1 - 4.2, by0 + 1.2  # sandbox
    m.quad((qx, qy, z + 0.03), (qx + 3.2, qy, z + 0.03), (qx + 3.2, qy + 3.0, z + 0.03), (qx, qy + 3.0, z + 0.03), "sand")
    for a, b, c, d in ((qx, qy, qx + 3.2, qy + 0.18), (qx, qy + 2.82, qx + 3.2, qy + 3.0), (qx, qy, qx + 0.18, qy + 3.0), (qx + 3.02, qy, qx + 3.2, qy + 3.0)):
        m.box(a, b, z, c, d, z + 0.3, "bark", skip=("bottom",))


def yard_parking(m, bx0, bx1, by0, by1, z, rng):
    m.quad((bx0, by0, z + 0.012), (bx1, by0, z + 0.012), (bx1, by1, z + 0.012), (bx0, by1, z + 0.012), "asphalt")
    colours = ["car-red", "car-blue", "car-white", "car-dark", "car-green"]
    n, w = 5, (bx1 - bx0 - 0.6) / 5
    for k in range(n + 1):
        x = bx0 + 0.3 + k * w
        m.quad((x - 0.05, by0 + 0.8, z + 0.016), (x + 0.05, by0 + 0.8, z + 0.016), (x + 0.05, by1 - 0.8, z + 0.016), (x - 0.05, by1 - 0.8, z + 0.016), "paint")
    for k in range(n):
        if rng.random() < 0.75:
            car(m, bx0 + 0.3 + (k + 0.5) * w, (by0 + by1) / 2 + rng.uniform(-0.4, 0.4), z, False, colours[int(rng.integers(5))])


def lot_block(t, rng, variant):
    """The ground of one tile: lawn, walks, fence, trees, the street in front and to the east with cars."""
    m, lamps = Mesh(), []
    x0, x1 = -TILE_W / 2, TILE_W / 2
    y0, y1 = -TILE_D / 2, TILE_D / 2
    cx0, cx1 = x0, x0 + LOT_W  # the lot
    ly0, ly1 = y0 + STREET, y1
    lc = (cx0 + cx1) / 2  # school axis
    z = 0.16
    # carriageways, a little past the tile so neighbours leave no seam
    e = SEAM
    m.quad((x0 - e, y0 - e, 0), (x1 + e, y0 - e, 0), (x1 + e, y0 + STREET, 0), (x0 - e, y0 + STREET, 0), "asphalt")
    m.quad((cx1, y0 + STREET, 0), (x1 + e, y0 + STREET, 0), (x1 + e, y1 + e, 0), (cx1, y1 + e, 0), "asphalt")
    for i in range(10):
        a = x0 + 2.0 + i * 5.0
        m.quad((a, y0 + 2.9, 0.012), (a + 2.4, y0 + 2.9, 0.012), (a + 2.4, y0 + 3.06, 0.012), (a, y0 + 3.06, 0.012), "paint")
    for i in range(8):
        a = y0 + STREET + 1.5 + i * 5.0
        m.quad((cx1 + 2.92, a, 0.012), (cx1 + 3.08, a, 0.012), (cx1 + 3.08, a + 2.4, 0.012), (cx1 + 2.92, a + 2.4, 0.012), "paint")
    for i in range(7):  # zebra in front of the gate
        a = lc - 2.4 + i * 0.75
        m.quad((a, y0 + 0.3, 0.014), (a + 0.42, y0 + 0.3, 0.014), (a + 0.42, y0 + STREET - 0.3, 0.014), (a, y0 + STREET - 0.3, 0.014), "paint")
    # kerb and pavement
    m.box(cx0 - e, ly0, 0, cx1, ly1 + e, z, "walk", skip=("bottom",))
    for a, b, c, d in ((cx0, ly0 - 0.18, cx1 + 0.18, ly0), (cx1, ly0, cx1 + 0.18, ly1)):
        m.box(a, b, 0, c, d, z + 0.02, "curb", skip=("bottom",))
    lawn = lambda a, b, c, d: m.quad((a, b, z + 0.006), (c, b, z + 0.006), (c, d, z + 0.006), (a, d, z + 0.006), "lawn")
    ix0, ix1, iy0 = cx0 + 1.0, cx1 - 2.6, ly0 + 2.6
    lawn(ix0, iy0, lc - 2.0, ly1 - 0.6)
    lawn(lc + 2.0, iy0, ix1, ly1 - 0.6)
    lawn(lc - 2.0, 6.0, lc + 2.0, ly1 - 0.6)
    fence(m, ix0, ix1, iy0 - 0.1, z, gap=0.0) if False else None
    for a, b in ((ix0, lc - 2.1), (lc + 2.1, ix1)):
        fence(m, a, b, iy0 - 0.15, z)
    for sx in (-2.1, 2.1):
        m.box(lc + sx - 0.3, iy0 - 0.45, z, lc + sx + 0.3, iy0 + 0.15, z + 1.7, "stone", skip=("bottom",))
        m.box(lc + sx - 0.38, iy0 - 0.53, z + 1.7, lc + sx + 0.38, iy0 + 0.23, z + 1.92, "stone")
    # yard behind the school: a court with lines and a hoop
    bx0, bx1, by0, by1 = ix0 + 2.0, ix0 + 17.0, ly1 - 8.6, ly1 - 1.0
    if variant % 3 == 1:  # a playground
        yard_play(m, bx0, bx1, by0, by1, z)
    elif variant % 3 == 2:  # staff parking
        yard_parking(m, bx0, bx1, by0, by1, z, rng)
    else:
        yard_court(m, bx0, bx1, by0, by1, z)
    # flag
    fx, fy = lc - 9.5, iy0 + 2.2
    m.cyl((fx, fy, z), 0.09, 9.0, "metal", 8, top=0.04)
    for i, col in enumerate(("flag-red", "flag-white", "flag-red", "flag-white", "flag-red")):
        m.quad((fx, fy, z + 8.8 - (i + 1) * 0.24), (fx + 2.1, fy + 0.25, z + 8.62 - (i + 1) * 0.24), (fx + 2.1, fy + 0.25, z + 8.62 - i * 0.24), (fx, fy, z + 8.8 - i * 0.24), col)
    m.quad((fx, fy - 0.01, z + 8.32), (fx + 0.9, fy + 0.1, z + 8.24), (fx + 0.9, fy + 0.1, z + 8.72), (fx, fy - 0.01, z + 8.8), "flag-blue")
    # planting
    blossom = ("blossom", "blossom-b", "leaf-c")
    spots = [(ix0 + 2.4, iy0 + 2.8), (ix1 - 2.6, iy0 + 2.6), (ix0 + 2.2, 4.0), (ix1 - 2.2, 6.0), (ix1 - 3.0, ly1 - 3.2), (ix1 - 9.0, ly1 - 2.6)]
    for i, (a, b) in enumerate(spots):
        tree(m, a, b, z, rng, size=rng.uniform(0.82, 1.08), leaves=blossom if (i + variant) % 5 == 0 else ("leaf-a", "leaf-b", "leaf-c"))
    for side in (-1, 1):
        for i in range(5):
            shrub(m, lc + side * (4.6 + i * 1.7), -8.2 + rng.uniform(-0.3, 0.3), z, rng)
    for i in range(3):
        tree(m, cx0 + 6 + i * 13 + rng.uniform(-1, 1), ly0 + 1.1, z, rng, size=0.62)
    # benches and a bin
    for a in (ix0 + 6.0, ix1 - 6.5):
        m.box(a, iy0 + 0.6, z + 0.42, a + 1.8, iy0 + 1.1, z + 0.5, "bark")
        m.box(a, iy0 + 1.05, z + 0.55, a + 1.8, iy0 + 1.12, z + 1.0, "bark")
        for b in (a + 0.1, a + 1.62):
            m.box(b, iy0 + 0.65, z, b + 0.08, iy0 + 1.05, z + 0.42, "iron")
    # cars at the kerb
    colours = ["car-red", "car-blue", "car-white", "car-dark", "car-green"]
    rng.shuffle(colours)
    car(m, x0 + rng.uniform(5, 9), y0 + 4.6, 0, True, colours[0])
    car(m, lc + rng.uniform(9, 14), y0 + 1.4, 0, True, colours[1])
    car(m, cx1 + 1.4, rng.uniform(-6, 8), 0, False, colours[2])
    # street lamps
    for a, b in ((cx0 + 3.0, ly0 + 0.5), (lc + 13.0, ly0 + 0.5), (cx1 - 0.6, ly1 - 6.0)):
        lamps.append(lamp_post(m, a, b, z))
    return m, lamps


def open_block(rng, variant):
    """A tile with no school on it: houses and gardens of the neighbourhood."""
    m, glass, lamps = Mesh(), Mesh(), []
    x0, x1 = -TILE_W / 2, TILE_W / 2
    y0, y1 = -TILE_D / 2, TILE_D / 2
    cx1, ly0, z = x0 + LOT_W, y0 + STREET, 0.16
    e = SEAM
    m.quad((x0 - e, y0 - e, 0), (x1 + e, y0 - e, 0), (x1 + e, ly0, 0), (x0 - e, ly0, 0), "asphalt")
    m.quad((cx1, ly0, 0), (x1 + e, ly0, 0), (x1 + e, y1 + e, 0), (cx1, y1 + e, 0), "asphalt")
    for i in range(10):
        a = x0 + 2.0 + i * 5.0
        m.quad((a, y0 + 2.9, 0.012), (a + 2.4, y0 + 2.9, 0.012), (a + 2.4, y0 + 3.06, 0.012), (a, y0 + 3.06, 0.012), "paint")
    m.box(x0 - e, ly0, 0, cx1, y1 + e, z, "walk", skip=("bottom",))
    m.box(x0, ly0 - 0.18, 0, cx1 + 0.18, ly0, z + 0.02, "curb", skip=("bottom",))
    m.box(cx1, ly0, 0, cx1 + 0.18, y1, z + 0.02, "curb", skip=("bottom",))
    m.quad((x0 + 0.8, ly0 + 2.2, z + 0.006), (cx1 - 1.6, ly0 + 2.2, z + 0.006), (cx1 - 1.6, y1 - 0.6, z + 0.006), (x0 + 0.8, y1 - 0.6, z + 0.006), "lawn")
    sidings = ["siding-a", "siding-b", "siding-c", "brick-d", "brick-b"]
    for row, yy in enumerate((ly0 + 9.0, y1 - 8.0)):
        xx = x0 + 5.0
        while xx < cx1 - 4.0:
            if rng.random() < 0.86:
                house(m, glass, xx + rng.uniform(-0.4, 0.4), yy + rng.uniform(-0.8, 0.8), z, rng, sidings[int(rng.integers(len(sidings)))], "shingle-a" if rng.random() < 0.6 else "shingle-b")
            else:
                tree(m, xx, yy, z, rng, size=1.1)
            xx += rng.uniform(7.4, 8.6)
        for i in range(5):
            tree(m, x0 + 4 + i * 8.6 + rng.uniform(-1.5, 1.5), yy + rng.uniform(5.2, 6.6) * (1 if row == 0 else -1), z, rng, size=rng.uniform(0.6, 0.85))
    for i in range(3):
        tree(m, x0 + 7 + i * 14 + rng.uniform(-1, 1), ly0 + 1.1, z, rng, size=0.62)
    colours = ["car-red", "car-blue", "car-white", "car-dark", "car-green"]
    rng.shuffle(colours)
    car(m, x0 + rng.uniform(8, 16), y0 + 4.6, 0, True, colours[0])
    car(m, rng.uniform(8, 16), y0 + 1.4, 0, True, colours[1])
    lamps.append(lamp_post(m, x0 + 3.0, ly0 + 0.5, z))
    lamps.append(lamp_post(m, x0 + 28.0, ly0 + 0.5, z))
    return m, glass, lamps
