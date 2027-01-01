"""A data-centre campus in the Sonoran desert, late afternoon, a dust storm coming in: the picture for the meter, the
water evaporated on site, the dry-cooled halls and the wires leading to the power station. It depicts no real site.

    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I -X utf8 tools/water/film/campus.py meter,onsite --test
    ...                                                                                                   campus.py all

Writes .astro/water/plates/<shot>-<i>.png, <shot>-<i>-d.png (disparity, mark) and <shot>.json (cameras).
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from math import cos, pi, radians, sin, sqrt, tau
import lib
import forms as F
import land
from lib import *
from shoot import run

ROOT = Path(__file__).resolve().parents[3]

HALLS = [(0.0, 8.0), (0.0, 80.0), (0.0, 152.0), (0.0, 224.0), (0.0, 296.0)]
HL, HW, HH = 176.0, 44.0, 13.0
SITE = (-196.0, -122.0, 214.0, 340.0)
PLANT = (-760.0, 1350.0)
LINE = [(-150.0, -76.0), (-262.0, -40.0), (-330.0, 150.0), (-398.0, 400.0), (-488.0, 660.0), (-590.0, 930.0), (-690.0, 1180.0)]


def hall(b, cx, cy, i):
    M = F.M
    x0, x1, y0, y1 = cx - HL / 2, cx + HL / 2, cy - HW / 2, cy + HW / 2
    wall = M["wall"]
    b.box((x0, y0, 0), (x1, y1, HH), wall)
    b.box((x0 - 0.18, y0 - 0.18, 0), (x1 + 0.18, y1 + 0.18, 0.9), M["plinth"])
    for x in np.arange(x0, x1 + 0.1, 8.8):
        b.box((x - 0.28, y0 - 0.26, 0.9), (x + 0.28, y0, HH + 0.1), wall)
        b.box((x - 0.28, y1, 0.9), (x + 0.28, y1 + 0.26, HH + 0.1), wall)
    for y in np.arange(y0, y1 + 0.1, 8.8):
        b.box((x0 - 0.26, y - 0.28, 0.9), (x0, y + 0.28, HH + 0.1), wall)
        b.box((x1, y - 0.28, 0.9), (x1 + 0.26, y + 0.28, HH + 0.1), wall)
    for z in (HH - 2.6,):
        b.box((x0 - 0.07, y0 - 0.07, z), (x1 + 0.07, y1 + 0.07, z + 0.35), M["wall2"])
    for a, c in (((x0 - 0.3, y0 - 0.3), (x1 + 0.3, y0 + 0.15)), ((x0 - 0.3, y1 - 0.15), (x1 + 0.3, y1 + 0.3)), ((x0 - 0.3, y0 + 0.15), (x0 + 0.15, y1 - 0.15)), ((x1 - 0.15, y0 + 0.15), (x1 + 0.3, y1 - 0.15))):
        b.box((a[0], a[1], HH), (c[0], c[1], HH + 1.05), wall)
        b.box((a[0] - 0.06, a[1] - 0.06, HH + 1.05), (c[0] + 0.06, c[1] + 0.06, HH + 1.17), M["coping"])
    b.box((x0 + 0.15, y0 + 0.15, HH), (x1 - 0.15, y1 - 0.15, HH + 0.12), M["roof"])
    # intake louvres along the south face, bay by bay
    for k, x in enumerate(np.arange(x0 + 0.7, x1 - 8.0, 8.8)):
        if k in (3, 14):
            b.box((x + 1.4, y0 - 0.1, 0.9), (x + 6.0, y0 + 0.02, 5.6), M["louvre"])
            for j in range(16):
                b.box((x + 1.45, y0 - 0.14, 1.0 + j * 0.29), (x + 5.95, y0 - 0.1, 1.06 + j * 0.29), M["galv"])
            b.box((x + 1.0, y0 - 1.6, 5.9), (x + 6.4, y0 - 0.26, 6.1), M["galv"])
            continue
        b.box((x + 0.55, y0 - 0.06, 1.8), (x + 7.0, y0 + 0.02, 6.9), M["fill"])
        for j in range(17):
            z = 1.82 + j * 0.3
            b.add([(x + 0.55, y0 - 0.24, z), (x + 7.0, y0 - 0.24, z), (x + 7.0, y0 - 0.05, z + 0.2), (x + 0.55, y0 - 0.05, z + 0.2)], [[0, 1, 2, 3]], M["louvre"])
        for e in (x + 0.5, x + 7.0):
            b.box((e, y0 - 0.28, 1.7), (e + 0.08, y0, 7.05), M["galv"])
        b.box((x + 0.45, y0 - 0.3, 6.95), (x + 7.1, y0, 7.1), M["galv"])
    for x in np.arange(x0 + 4.4, x1, 26.4):
        F.rod(b, (x, y0 - 0.36, 0.3), (x, y0 - 0.36, HH + 0.2), 0.09, M["galv"], 8)
        b.box((x - 0.35, y0 - 0.5, HH + 0.2), (x + 0.35, y0 - 0.2, HH + 0.75), M["galv"])
    # doors at the ends
    for x, s in ((x0 - 0.3, -1), (x1 + 0.3, 1)):
        for y in (cy - 9, cy + 9):
            b.box((x - 0.05, y - 2.4, 0.0), (x + 0.05, y + 2.4, 5.0), M["dark"])
            b.box((x + s * 0.0, y - 2.8, 5.2), (x + s * 1.5, y + 2.8, 5.4), M["galv"])
            for e in (y - 2.6, y + 2.4):
                b.box((x, e, 0.0), (x + s * 0.5, e + 0.2, 1.0), M["yellow"])
        b.box((x - 0.04, cy + 17, 0.9), (x + 0.04, cy + 18.2, 3.2), M["blue"])
    # entrance block with glass on the west end of the first hall
    if i == 0:
        b.box((x0 - 17, y0 + 4, 0), (x0 - 0.3, y1 - 8, 8.2), M["wall2"])
        b.box((x0 - 17.3, y0 + 3.7, 8.2), (x0 - 0.3, y1 - 7.7, 9.0), M["coping"])
        for x in np.arange(x0 - 16.2, x0 - 1.5, 1.55):
            b.box((x, y0 + 3.9, 0.9), (x + 1.42, y0 + 4.0, 7.4), M["glass"])
            b.box((x + 1.42, y0 + 3.86, 0.9), (x + 1.55, y0 + 3.96, 7.4), M["coping"])
        b.box((x0 - 17.2, y0 + 3.6, 3.9), (x0 - 0.3, y0 + 4.0, 4.25), M["coping"])


def roof_kit(i, cx, cy, rng, meshes):
    M = F.M
    dc, rtu = meshes["dry"], meshes["rtu"]
    x0, y0 = cx - HL / 2, cy - HW / 2
    z = HH + 0.12
    b = Build()
    if i == 0:
        for x in np.arange(x0 + 12, x0 + HL - 8, 15.5):
            put(rtu, "rtu", (x, cy - 7 + rng.uniform(-1, 1), z), (0, 0, 0))
            put(rtu, "rtu", (x + 5, cy + 9 + rng.uniform(-1, 1), z), (0, 0, pi))
        for y in (cy + 0.5, cy + 2.0):
            F.path(b, [(x0 + 4, y, z + 0.6), (x0 + HL - 4, y, z + 0.6)], 0.34, M["silver"], 10)
            for x in np.arange(x0 + 6, x0 + HL - 4, 6.0):
                b.box((x - 0.1, y - 0.45, z), (x + 0.1, y + 0.45, z + 0.3), M["dark"])
    else:
        for row, y in enumerate((cy - 13.0, cy - 4.5, cy + 4.5, cy + 13.0)):
            for x in np.arange(x0 + 10, x0 + HL - 10, 12.6):
                put(dc, "dry", (x, y, z + 0.55), (0, 0, 0))
                for dx in (-4.6, 4.6):
                    b.box((x + dx - 0.15, y - 1.2, z), (x + dx + 0.15, y + 1.2, z + 0.55), M["dark"])
            F.path(b, [(x0 + 5, y + 2.05, z + 0.75), (x0 + HL - 5, y + 2.05, z + 0.75)], 0.19, M["blue"], 8)
            F.path(b, [(x0 + 5, y - 2.05, z + 0.75), (x0 + HL - 5, y - 2.05, z + 0.75)], 0.19, M["red"], 8)
        for x in (x0 + 4.2, x0 + 5.6):
            F.path(b, [(x, cy - 15, z + 1.15), (x, cy + 15, z + 1.15), (x, cy + HW / 2 + 0.55, z + 1.15), (x, cy + HW / 2 + 0.55, 1.0)], 0.42, M["silver"], 12)
    F.rail(b, [(x0 + 0.6, y0 + 0.6, z), (x0 + HL - 0.6, y0 + 0.6, z)], M["yellow"], 1.1, 3.5, 0.03)
    F.ladder(b, (x0 + HL - 6, y0 - 0.4, 0), HH + 2.2, "y", M["galv"])
    for x in rng.uniform(x0 + 6, x0 + HL - 6, 26):
        y = cy + rng.uniform(-18, 18)
        b.box((x, y, z), (x + rng.uniform(0.3, 1.1), y + rng.uniform(0.3, 1.1), z + rng.uniform(0.25, 0.8)), M["galv"])
    put(b.mesh("roof-kit%d" % i, ()), "roofkit")


def cooling_yard(meshes, b):
    M = F.M
    cells = []
    for y in (-66.0, -42.0):
        for k in range(12):
            x = 22.0 + k * 10.4
            put(meshes["tower"], "tower", (x, y, 0))
            cells.append((x, y, 7.9))
        yh = y - 6.6 if y < -50 else y + 6.6
        F.path(b, [(14, yh, 2.0), (142, yh, 2.0)], 0.62, M["green"], 16)
        F.path(b, [(14, yh - 1.5 if y < -50 else yh + 1.5, 1.1), (142, yh - 1.5 if y < -50 else yh + 1.5, 1.1)], 0.5, M["blue"], 16)
        low = yh - 1.5 if y < -50 else yh + 1.5
        for x in np.arange(17.0, 142.0, 6.2):
            for yy, z, r in ((yh, 2.0, 0.62), (low, 1.1, 0.5)):
                b.tube((x, yy, z), (x + 0.16, yy, z), r + 0.11, r + 0.11, M["flange"], 18)
                for k in range(12):
                    t = tau * k / 12
                    b.ball((x + 0.08, yy + (r + 0.06) * cos(t), z + (r + 0.06) * sin(t)), (0.13, 0.035, 0.035), M["flange"], 6)
                b.box((x + 2.6, yy - r * 0.8, 0), (x + 3.2, yy + r * 0.8, z - r * 0.8), M["pad"])
        for x in np.arange(31.0, 140.0, 24.8):
            for yy, z, r in ((yh, 2.0, 0.62), (low, 1.1, 0.5)):
                b.tube((x, yy, z), (x + 1.05, yy, z), r + 0.012, r + 0.012, M["white"], 24)
                b.tube((x + 1.25, yy, z), (x + 1.45, yy, z), r + 0.014, r + 0.014, M["yellow"], 24)
        for k in range(12):
            x = 22.0 + k * 10.4
            F.path(b, [(x - 1.4, yh, 2.0), (x - 1.4, yh + (2.1 if y < -50 else -2.1), 2.0)], 0.3, M["green"], 10)
            b.tube((x - 1.4, yh, 2.62), (x - 1.4, yh, 3.05), 0.07, 0.07, M["dark"], 8)
            b.ball((x - 1.4, yh, 3.1), (0.34, 0.34, 0.06), M["red"], 10)
            b.box((x + 1.6, yh - 0.35, 0), (x + 2.2, yh + 0.35, 1.6), M["pad"])
    # pump house and the pipes that go to the halls
    b.box((146, -66, 0), (164, -42, 6.2), M["wall2"])
    b.box((145.6, -66.4, 6.2), (164.4, -41.6, 6.7), M["coping"])
    for k in range(5):
        y = -62 + k * 4.2
        b.tube((143.0, y, 0.95), (145.6, y, 0.95), 0.55, 0.55, M["blue"], 14)
        b.box((142.2, y - 0.6, 0), (143.4, y + 0.6, 0.5), M["pad"])
    for x, mat in ((148.0, "green"), (150.2, "blue")):
        F.path(b, [(x, -42, 3.0), (x, -24, 3.0), (x, -24, 5.4), (x, -14.5, 5.4), (88.6, -14.5, 5.4)], 0.55, M[mat], 14)
    for x in np.arange(90, 152, 7.5):
        b.box((x, -15.4, 0), (x + 0.3, -13.6, 4.6), M["galv"])
    return cells


def substation(meshes, b, rng):
    M = F.M
    b.box((-178, -110, 0), (-64, -40, 0.12), M["gravel"])
    for k in range(4):
        x = -166 + k * 24
        put(meshes["xfmr"], "xfmr", (x, -56, 0.1))
        if k < 3:
            b.box((x + 11.7, -61, 0), (x + 12.3, -51, 6.2), M["pad"])
        for i in range(3):
            put(meshes["post"], "post", (x - 2 + i * 2, -68, 0.1))
            F.rod(b, (x - 2 + i * 2, -68, 4.3), (x - 1.6 + i * 1.6, -56.45, 6.2), 0.05, M["alum"])
        put(meshes["breaker"], "breaker", (x, -78, 0.1))
    for y, z in ((-68, 4.35), (-86, 4.35)):
        for i in range(3):
            F.rod(b, (-174, y + i * 0.0, z + i * 0.02), (-78, y, z + i * 0.02), 0.07, M["alum"], 8)
    for x in np.arange(-172, -76, 9.5):
        put(meshes["post"], "post", (x, -86, 0.1))
    for k in range(9):
        x = -172 + k * 11.0
        put(meshes["breaker"], "breaker", (x, -46, 0.1), (0, 0, 0), (0.8, 0.8, 0.8))
        for i in (-1.3, 1.3):
            put(meshes["post"], "post", (x + i, -98, 0.1))
    for y in (-46.0, -98.0):
        for dz in (0.0, 0.06, 0.12):
            F.rod(b, (-175, y + dz * 12, 4.35 + dz), (-74, y + dz * 12, 4.35 + dz), 0.07, M["alum"], 8)
    for y in (-92.0, -104.0):
        for x in (-172.0, -141.0, -110.0, -79.0):
            F.lattice_beam(b, (x, y, 0), (x, y, 15.0), 1.1, M["galv"], 1.5, 0.06)
        F.lattice_beam(b, (-172, y, 14.6), (-79, y, 14.6), 0.9, M["galv"], 1.4, 0.05)
        for x in np.arange(-166, -80, 7.5):
            for k in range(8):
                F.lathe(b, (x, y, 13.9 - 0.17 * k), [(0.04, 0), (0.15, 0.04), (0.04, 0.09)], M["porcelain"], 8)
    for x in np.arange(-166, -80, 7.5):
        F.wires(b, (x, -92, 12.6), (x, -104, 12.6), 0.5, 0.035, M["alum"], 10)
        F.wires(b, (x, -92, 12.6), (x, -78, 4.6), 0.7, 0.035, M["alum"], 12)
    b.box((-72, -100, 0), (-66, -88, 3.6), M["wall"])
    b.box((-72.3, -100.3, 3.6), (-65.7, -87.7, 3.9), M["coping"])
    F.fence_run(b, (-182, -114), (-60, -114))
    F.fence_run(b, (-182, -114), (-182, -36))
    F.fence_run(b, (-182, -36), (-60, -36))
    F.fence_run(b, (-60, -114), (-60, -36))


def plant_rows(meshes, b, rng):
    """what stands between the halls: switch rooms, small transformers, cable bridges, containers"""
    M = F.M
    for i, (cx, cy) in enumerate(HALLS[:4]):
        y = cy + HW / 2 + 14.0
        for k, x in enumerate(np.arange(cx - HL / 2 + 14, cx + HL / 2 - 10, 21.0)):
            b.box((x, y - 3.2, 0.5), (x + 11.5, y + 1.0, 4.1), M["white"])
            b.box((x - 0.2, y - 3.4, 4.1), (x + 11.7, y + 1.2, 4.3), M["coping"])
            for j in range(4):
                b.box((x + 0.6 + j * 2.8, y - 3.27, 0.6), (x + 1.8 + j * 2.8, y - 3.2, 3.1), M["wall2"])
            for j in range(2):
                put(meshes["rtu"], "rtu", (x + 3 + j * 5, y - 1.1, 4.3), (0, 0, 0), (0.6, 0.6, 0.6))
            put(meshes["xfmr"], "xfmr", (x + 15.6, y - 0.6, 0.05), (0, 0, 0), (0.55, 0.55, 0.6))
        F.lattice_beam(b, (cx - HL / 2 + 10, y + 5.4, 5.6), (cx + HL / 2 - 10, y + 5.4, 5.6), 1.2, M["galv"], 2.2, 0.05)
        for x in np.arange(cx - HL / 2 + 10, cx + HL / 2 - 9, 13.0):
            F.rod(b, (x, y + 5.4, 0), (x, y + 5.4, 5.0), 0.12, M["galv"], 6)
    colors = ("c_blue", "c_red", "c_green", "c_tan", "c_white", "wall2")
    for x0, y0, n, yaw in ((206.0, 150.0, 14, 0.0), (206.0, 40.0, 8, 0.0), (-170.0, 4.0, 10, pi / 2), (-170.0, 90.0, 6, pi / 2)):
        for k in range(n):
            x, y = x0 - (k % 2) * 3.4 * 0, y0 + k * 3.4
            h = 2.7 if rng.random() < 0.7 else 5.4
            mat = M[colors[rng.integers(len(colors))]]
            b.box((x - 6.1, y - 1.25, 0.05), (x + 6.1, y + 1.25, min(h, 2.7)), mat, yaw=yaw * 0)
            if h > 2.7:
                b.box((x - 6.1, y - 1.25, 2.72), (x + 6.1, y + 1.25, 5.4), M[colors[rng.integers(len(colors))]])


def yards(meshes, b, rng):
    M = F.M
    for k in range(14):
        y = -4 + k * 17.0
        put(meshes["gen"], "gen", (-110.0, y, 0), (0, 0, 0))
    b.box((-122, -14, 0), (-98, 232, 0.08), M["gravel"])
    for y in (258.0, 286.0):
        put(meshes["tank"], "tank", (-112, y, 0))
    for k, x in enumerate((122.0, 150.0, 178.0)):
        put(meshes["tank"], "tank", (x, 122.0 + (k % 2) * 4, 0))
    F.path(b, [(122, 119, 0.8), (178, 119, 0.8)], 0.45, M["blue"], 12)
    for x in (122, 150, 178):
        F.path(b, [(x, 119, 0.8), (x, 121, 0.8)], 0.45, M["blue"], 12)
    # fence round the whole site
    x0, y0, x1, y1 = SITE
    for p, q in (((x0, y0), (-52, y0)), ((-32, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
        F.fence_run(b, p, q)
    b.box((-58, y0 - 3, 0), (-53, y0 + 4, 3.4), M["wall"])
    b.box((-58.4, y0 - 3.4, 3.4), (-52.6, y0 + 4.4, 3.7), M["coping"])
    F.rod(b, (-52, y0, 1.1), (-42, y0, 1.1), 0.08, M["red"], 8)


def track(b):
    M = F.M
    for (ax, ay), (bx, by) in zip(LINE, LINE[1:]):
        for t in np.linspace(0, 1, 40):
            x, y = ax + (bx - ax) * t - 33, ay + (by - ay) * t + 6
            if y > -20:
                b.box((x - 4.5, y - 6, 0), (x + 4.5, y + 6, float(height(x, y)) + 0.12), M["pad"], yaw=-np.arctan2(bx - ax, by - ay))


def roads(b):
    M = F.M
    def road(x0, y0, x1, y1, z=0.06):
        b.box((x0, y0, 0), (x1, y1, z), M["asphalt"])
    road(-900, -146, 1400, -132)
    road(-48, -132, -36, 344)
    road(-36, -30, 214, -18.5, 0.07)
    road(-96, -24, -48, -14, 0.065)
    for y in (44, 116, 188, 260):
        road(-36, y - 6, 96, y + 6, 0.07)
    for x in np.arange(-900, 1400, 9.0):
        b.box((x, -139.15, 0.06), (x + 4.5, -138.85, 0.075), M["yline"])
    for y in (-145.6, -132.6):
        b.box((-900, y, 0.06), (1400, y + 0.18, 0.074), M["line"])
    for y in np.arange(-126, 340, 7.0):
        b.box((-42.1, y, 0.06), (-41.9, y + 3.5, 0.075), M["line"])
    # parking by the entrance block
    b.box((-106, -30, 0), (-52, -14, 0.075), M["asphalt"])
    for x in np.arange(-105, -52, 3.0):
        b.box((x, -29.5, 0.075), (x + 0.12, -24.0, 0.085), M["line"])


def furniture(meshes, rng):
    for x in np.arange(-170, 210, 34.0):
        put(meshes["pole"], "pole", (x, -127, 0), (0, 0, -pi / 2))
    for y in np.arange(-100, 330, 34.0):
        put(meshes["pole"], "pole", (-51, y, 0), (0, 0, 0))
    cars = meshes["cars"]
    for x in np.arange(-103.5, -54, 3.0):
        if rng.random() < 0.7:
            put(cars[rng.integers(len(cars))], "car", (x + rng.uniform(-0.2, 0.2), -26.4 + rng.uniform(-0.4, 0.4), 0), (0, 0, pi / 2 + rng.normal(0, 0.03)))
    for x, y, yaw in ((-150, -141.5, 0), (40, -136, pi), (230, -141.5, 0), (-42.5, 30, pi / 2), (-39.5, 170, -pi / 2), (60, -24, pi), (-120, -100, 0.4), (176, -50, pi / 2)):
        put(cars[rng.integers(len(cars))], "car", (x, y, 0), (0, 0, yaw))
    for x, y in [(-92, -8), (-92, 30), (-92, 64), (-92, 101), (-92, 137), (-92, 172), (-92, 209), (96, -20), (101, 44), (93, 116), (99, 188), (-30, 40), (40, 44), (-58, 112), (30, 116), (-20, 188), (140, -20), (188, 40), (172, 100), (130, 164), (-168, -40), (-120, -34), (16, -74), (120, -78), (176, -92), (100, -96), (-60, -96)]:
        put(meshes["clutter"][rng.integers(len(meshes["clutter"]))], "clutter", (x + rng.uniform(-3, 3), y + rng.uniform(-3, 3), 0.05), (0, 0, rng.uniform(0, tau)))
    put(meshes["truck"][0], "truck", (-20, -141.5, 0), (0, 0, 0))
    put(meshes["truck"][1], "truck", (120, -24.0, 0), (0, 0, pi))
    put(meshes["truck"][0], "truck", (-42.5, 252, 0), (0, 0, -pi / 2))
    people = meshes["people"]
    spots = [(-150, -46), (-148.4, -46.8), (-112, -73), (-96, -97), (-94.6, -96), (20, -33), (21.4, -34.4), (64, -76), (92, -33.5), (-50.4, -117), (-52.4, -119), (-60, -16.8), (-70, -18), (140, -30), (168, -54), (44, -16), (-100, 30), (-99, 31.6), (30, -23)]
    for x, y in spots:
        put(people[rng.integers(len(people))], "person", (x, y, 0.06), (0, 0, rng.uniform(0, tau)))
    for x, y in ((-60, 2), (-30, 12), (70, -17), (150, -20)):
        put(people[rng.integers(len(people))], "person", (x, y, HH + 0.13 if y > 0 and abs(x) < 80 else 0.06), (0, 0, rng.uniform(0, tau)))


LINE2 = [(-436.0, -250.0), (-452.0, -20.0), (-494.0, 200.0), (-556.0, 420.0), (-634.0, 668.0), (-722.0, 930.0), (-804.0, 1178.0)]


def power_line(over, tips, line=None, drop=True):
    pts = [np.array([x, y, 0.0]) for x, y in (line or LINE)]
    hung = []
    for i, p in enumerate(pts):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
        yaw = np.arctan2(d[1], d[0]) - pi / 2
        p[2] = max(float(height(p[0], p[1])), 0.0)
        turn = over.tower(tuple(p), yaw)
        hung.append([np.array(turn(v)) for v in tips])
    for h0, h1 in zip(hung, hung[1:]):
        for k, (a, c) in enumerate(zip(h0, h1)):
            over.span(a, c, 4.0 if k < 6 else 2.6, 0.055 if k < 6 else 0.035)
    # down to the gantries of the substation
    for k, x in enumerate(np.arange(-166, -126, 7.5) if drop else []):
        over.span(hung[0][k], (x, -92.0, 14.4), 1.2, 0.045, 14)


def plant(b, meshes):
    M = F.M
    px, py = PLANT
    mouths = []
    for dx, dy, H in ((-150, 90, 140.0), (20, 190, 140.0), (-290, 210, 128.0)):
        prof = []
        for z in np.linspace(9, H, 34):
            prof.append((sqrt(30.0 ** 2 * (1 + ((z - H * 0.74) / 60.0) ** 2)), z))
        prof += [(prof[-1][0] - 0.9, H), (prof[-1][0] - 1.6, H - 5)]
        put(lathe_mesh("hyper", prof, M["hyper"], 96), "hyper", (px + dx, py + dy, 0))
        r = prof[0][0]
        for k in range(36):
            a0, a1 = tau * k / 36, tau * (k + 0.5) / 36
            b.tube((px + dx + (r + 2) * cos(a0), py + dy + (r + 2) * sin(a0), 0), (px + dx + r * cos(a1), py + dy + r * sin(a1), 9.2), 0.55, 0.55, M["pad"], 6)
            a2 = tau * (k + 1) / 36
            b.tube((px + dx + (r + 2) * cos(a2), py + dy + (r + 2) * sin(a2), 0), (px + dx + r * cos(a1), py + dy + r * sin(a1), 9.2), 0.55, 0.55, M["pad"], 6)
        mouths.append((px + dx, py + dy, H))
    b.box((px - 20, py - 60, 0), (px + 130, py - 8, 34), M["wall"])
    b.box((px - 21, py - 61, 34), (px + 131, py - 7, 36), M["coping"])
    for x in np.arange(px - 16, px + 128, 9.0):
        b.box((x, py - 60.5, 4), (x + 3.2, py - 60, 26), M["glass"])
    b.box((px + 40, py - 4, 0), (px + 100, py + 44, 62), M["louvre"])
    for z in np.arange(8, 62, 9.0):
        b.box((px + 39.5, py - 4.5, z), (px + 100.5, py + 44.5, z + 0.6), M["dark"])
    for i, (r, z0, z1) in enumerate([(5.2, 0, 90), (5.0, 90, 104), (4.9, 104, 118), (4.8, 118, 132), (4.7, 132, 146)]):
        b.tube((px + 150, py + 10, z0), (px + 150, py + 10, z1), r, r - 0.2, M["red"] if i in (1, 3) else M["white"], 24)
    for dx in (-60, -36, -12):
        put(meshes["tank"], "tank", (px + dx, py - 105, 0), (0, 0, 0), (1.4, 1.4, 1.2))
    for k in range(5):
        put(meshes["xfmr"], "xfmr", (px + 4 + k * 18, py - 78, 0))
    for x in (px - 10, px + 30, px + 70):
        F.lattice_beam(b, (x, py - 100, 0), (x, py - 100, 24), 1.6, M["galv"], 2.4, 0.1)
    F.lattice_beam(b, (px - 10, py - 100, 23), (px + 70, py - 100, 23), 1.4, M["galv"], 2.4, 0.09)
    return mouths


WASHES = [
    ([(-900, -360), (-560, -272), (-380, -238), (-210, -262), (-30, -214), (210, -250), (520, -228), (900, -262)], 13.0),
    ([(-1700, 1900), (-1050, 980), (-760, 420), (-566, 90), (-600, -270), (-690, -700)], 17.0),
    ([(980, 1900), (560, 960), (430, 440), (520, 40), (820, -360)], 12.0),
]
KNOB = (-281.0, -224.0)


def wash_dist(X, Y):
    """distance to the nearest wash, in widths of that wash"""
    wx = X + (fbm(X / 55, Y / 55, 4, 33) - 0.5) * 34
    wy = Y + (fbm(X / 55 + 4.1, Y / 55, 4, 34) - 0.5) * 34
    best = np.full(X.shape, 1e9)
    for pts, w in WASHES:
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            dx, dy = bx - ax, by - ay
            t = np.clip(((wx - ax) * dx + (wy - ay) * dy) / (dx * dx + dy * dy), 0, 1)
            best = np.minimum(best, np.hypot(wx - ax - t * dx, wy - ay - t * dy) / w)
    return best


def site_dist(X, Y, pad=14):
    x0, y0, x1, y1 = SITE
    dx = np.maximum(np.maximum(x0 - pad - X, X - x1 - pad), 0)
    dy = np.maximum(np.maximum(y0 - pad - 14 - Y, Y - y1 - pad), 0)
    return np.hypot(dx, dy)


def height(X, Y):
    X, Y = np.asarray(X, float), np.asarray(Y, float)
    px, py = PLANT
    d = site_dist(X, Y)
    dp = np.hypot(np.maximum(np.abs(X - px) - 260, 0), np.maximum(np.abs(Y - py - 20) - 220, 0))
    road = smoothstep(2, 22, np.abs(Y + 139) - 6)
    free = smoothstep(0, 90, d) * smoothstep(0, 90, dp)
    z = (fbm(X / 190, Y / 190, 5, 3) - 0.5) * 9 + (fbm(X / 34, Y / 34, 4, 9) - 0.5) * 1.7 + (fbm(X / 7, Y / 7, 3, 11) - 0.5) * 0.35
    z = z * free * road
    wd = wash_dist(X, Y)
    z = z - 1.9 * (1 - smoothstep(0.55, 1.25, wd)) * free * road
    knob = np.exp(-(((X - KNOB[0]) / 33) ** 4 + ((Y - KNOB[1]) / 46) ** 4))
    z = z + knob * road * (27 + 26 * fbm(X / 21, Y / 21, 5, 61, 0.55))
    return z - 0.02 + smoothstep(2200, 4200, np.hypot(X, Y)) * 6


def ground_mask(X, Y):
    wd = wash_dist(X, Y)
    wash = 1 - smoothstep(0.7, 1.35, wd)
    d = site_dist(X, Y, 6)
    graded = (1 - smoothstep(14, 46, d + (fbm(X / 23, Y / 23, 4, 71) - 0.5) * 30)) * (1 - wash)
    for cx, cy, rx, ry in ((-330, -60, 46, 30), (300, 210, 80, 60), (PLANT[0], PLANT[1], 300, 250)):
        graded = np.maximum(graded, 1 - smoothstep(0.7, 1.2, np.hypot((X - cx) / rx, (Y - cy) / ry) + (fbm(X / 30, Y / 30, 4, 72) - 0.5) * 0.7))
    pave = smoothstep(0.52, 0.66, fbm(X / 140, Y / 140, 5, 81)) * (1 - wash) * (1 - graded)
    for (ax, ay), (bx, by) in zip(LINE, LINE[1:]):
        dx, dy = bx - ax, by - ay
        t = np.clip(((X - ax + 33) * dx + (Y - ay - 6) * dy) / (dx * dx + dy * dy), 0, 1)
        graded = np.maximum(graded, 1 - smoothstep(2.6, 5.0, np.hypot(X - ax + 33 - t * dx, Y - ay - 6 - t * dy)))
    return wash, graded, pave


def terrain():
    def axis(lo, a, b_, hi, fine, mid, coarse):
        return np.unique(np.concatenate([np.arange(lo, a, coarse), np.arange(a, b_, fine), np.arange(b_, b_ + 900, mid), np.arange(b_ + 900, hi + coarse, coarse)]))
    xs = axis(-4400, -520, 520, 4400, 1.5, 6.5, 24.0)
    ys = axis(-1500, -460, 440, 3400, 1.5, 6.5, 24.0)
    land.floor(xs, ys, height, ground_mask, land.floor_mat())
    land.ranges([
        (1350, 3150, 850, 380, -28, 340), (-700, 5700, 1900, 820, 8, 780), (3900, 4700, 1500, 700, -48, 640),
        (-3300, 3100, 1100, 520, 38, 420), (1500, 7600, 2100, 950, -6, 900), (-4800, 6400, 1700, 900, 24, 760),
        (6200, 2700, 900, 500, -70, 380),
    ], dx=20.0)
    land.ranges([(3300, 500, 1300, 430, 78, 360), (3900, 1900, 800, 420, 60, 300)], x=(1900, 5600), y=(-1500, 3100), dx=18.0, seed=9)


def desert(meshes, rng):
    x0, y0, x1, y1 = SITE
    px, py = PLANT

    def clear(x, y):
        inside = (x > x0 - 9) & (x < x1 + 9) & (y > y0 - 9) & (y < y1 + 9)
        road = (y > -150) & (y < -128)
        works = (np.abs(x - px) < 250) & (np.abs(y - py - 20) < 210)
        return ~(inside | road | works)

    def seat(x, y, bare=0.95):
        keep = clear(x, y) & (wash_dist(x, y) > bare)
        x, y = x[keep], y[keep]
        return np.stack([x, y, height(x, y)], 1)

    def draw(n, cx, cy, rx, ry, bias=1.0, bare=0.95):
        u, v = rng.uniform(-1, 1, n), rng.uniform(-1, 1, n)
        return seat(cx + np.sign(u) * np.abs(u) ** bias * rx, cy + np.sign(v) * np.abs(v) ** bias * ry, bare)

    def banks(n, reach=2.6):
        out_x, out_y = [], []
        for pts, w in WASHES:
            p = np.array(pts, float)
            L = np.hypot(*np.diff(p, axis=0).T)
            t = rng.uniform(0, L.sum(), n)
            seg = np.searchsorted(np.cumsum(L), t)
            f = (t - np.concatenate([[0], np.cumsum(L)])[seg]) / L[seg]
            q = p[seg] + (p[seg + 1] - p[seg]) * f[:, None]
            off = rng.choice([-1, 1], n) * w * rng.uniform(0.9, reach, n)
            d = p[seg + 1] - p[seg]
            d /= np.linalg.norm(d, axis=1)[:, None]
            out_x.append(q[:, 0] - d[:, 1] * off); out_y.append(q[:, 1] + d[:, 0] * off)
        return seat(np.concatenate(out_x), np.concatenate(out_y), 0.85)

    F.scatter(meshes["paloverde"], banks(330, 2.2), lambda r: r.uniform(0.8, 1.55), rng, 0.05, "paloverde", 0.05)
    F.scatter(meshes["creosote"], banks(2400, 3.4), lambda r: r.uniform(0.8, 1.7), rng, 0.06, "creosote")
    F.scatter(meshes["brittle"], banks(1500, 2.6), lambda r: r.uniform(0.8, 1.6), rng, 0.06, "brittle")
    F.scatter(meshes["creosote"], draw(3000, -80, -60, 520, 460, 1.25), lambda r: r.uniform(0.6, 1.3), rng, 0.05, "creosote")
    F.scatter(meshes["creosote"], draw(4200, -100, 320, 1500, 1200), lambda r: r.uniform(0.9, 1.8), rng, 0.05, "creosote")
    F.scatter(meshes["brittle"], draw(3200, -80, -80, 480, 380, 1.4), lambda r: r.uniform(0.6, 1.35), rng, 0.06, "brittle")
    F.scatter(meshes["tuft"], draw(9000, -90, -190, 340, 200, 1.5), lambda r: r.uniform(0.5, 1.4), rng, 0.05, "tuft")
    F.scatter(meshes["saguaro"], draw(260, -120, 60, 900, 800), lambda r: r.uniform(0.75, 1.2), rng, 0.02, "saguaro", 0.1)
    F.scatter(meshes["paloverde"], draw(220, -120, 40, 760, 640), lambda r: r.uniform(0.7, 1.2), rng, 0.04, "paloverde", 0.05)
    F.scatter(meshes["boulder"], draw(5200, -100, -120, 420, 300, 1.4), lambda r: min(2.0, 0.07 / r.random() ** 0.72), rng, 0.3, "rock", 0.25)
    F.scatter(meshes["boulder"], draw(1600, 0, 300, 2200, 1800), lambda r: min(5.0, 0.35 / r.random() ** 0.7), rng, 0.2, "rock", 0.3)
    F.scatter(meshes["pebble"], draw(26000, -170, -215, 190, 110, 1.3, 0.3), lambda r: r.uniform(0.03, 0.16), rng, 0.5, "pebble", 0.2)
    # the knob: a heap of weathered granite with saguaros standing in it
    F.scatter(meshes["boulder"], draw(900, KNOB[0], KNOB[1], 36, 50, 1.0), lambda r: min(5.5, 0.6 / r.random() ** 0.62), rng, 0.35, "rock", 0.3)
    F.scatter(meshes["saguaro"], draw(16, KNOB[0], KNOB[1], 26, 38), lambda r: r.uniform(0.7, 1.15), rng, 0.03, "saguaro", 0.1)
    F.scatter(meshes["brittle"], draw(420, KNOB[0], KNOB[1], 36, 50), lambda r: r.uniform(0.7, 1.4), rng, 0.1, "brittle")


def construction(meshes, b, rng, over):
    """the next hall going up: steel frame, a few wall panels, a tower crane, plant and stockpiles"""
    M = F.M
    x0, y0, x1, y1 = 112.0, 186.0, 200.0, 318.0
    b.box((x0 - 6, y0 - 6, 0), (x1 + 8, y1 + 8, 0.05), M["gravel"])
    xs, ys = np.arange(x0, x1 + 1, 11.0), np.arange(y0, y1 + 1, 11.0)
    for i, x in enumerate(xs):
        for j, y in enumerate(ys):
            if j <= 8 or i <= 3:
                b.box((x - 0.18, y - 0.18, 0), (x + 0.18, y + 0.18, 13.6), M["red"])
                b.box((x - 0.6, y - 0.6, 0), (x + 0.6, y + 0.6, 0.35), M["pad"])
    for j, y in enumerate(ys[:9]):
        for x, xx in zip(xs, xs[1:]):
            b.box((x, y - 0.12, 13.1), (xx, y + 0.12, 13.6), M["red"])
            if j < 5:
                F.lattice_beam(b, (x, y + 5.5, 13.3), (xx, y + 5.5, 13.3), 0.5, M["red"], 1.4, 0.03)
    for x in xs:
        for y, yy in zip(ys[:8], ys[1:9]):
            b.box((x - 0.12, y, 13.1), (x + 0.12, yy, 13.6), M["red"])
    for k in range(5):
        x = x0 + k * 11.0
        b.box((x + 0.2, y0 - 0.35, 0), (x + 10.8, y0 - 0.1, 13.9), M["wall"])
    for y in np.arange(y0 + 6, y1 - 20, 4.6):
        b.box((x1 + 3.0, y, 0.05), (x1 + 6.4, y + 3.6, 0.25 + rng.uniform(0.2, 1.4)), M["dark" if rng.random() < 0.5 else "galv"])
    for cx, cy, r in ((214.0, 196.0, 7.5), (222.0, 214.0, 5.5), (210.0, 232.0, 4.0)):
        F.lathe(b, (cx, cy, 0), [(r, 0), (r * 0.6, r * 0.32), (r * 0.15, r * 0.6), (0.001, r * 0.62)], M["sand"], 24)
    # tower crane: its lattice is left to the browser, which keeps it crisp against the sky
    cx, cy, H = 106.0, 236.0, 66.0
    b.box((cx - 2.6, cy - 2.6, 0), (cx + 2.6, cy + 2.6, 0.8), M["pad"])
    d = np.array([0.93, -0.37, 0.0])
    top = np.array([cx, cy, H])
    hook = top + d * 34 + [0, 0, 1.0]
    load = hook + [0, 0, -46]

    def crane(cb):
        F.lattice_beam(cb, (cx, cy, 0.8), (cx, cy, H), 1.9, M["yellow"], 2.2, 0.09)
        F.lattice_beam(cb, top + [0, 0, 1.6], top + d * 56 + [0, 0, 1.6], 1.2, M["yellow"], 1.8, 0.07)
        F.lattice_beam(cb, top + [0, 0, 1.6], top - d * 17 + [0, 0, 1.6], 1.4, M["yellow"], 1.8, 0.08)
        F.lattice_beam(cb, top, top + [0, 0, 9.0], 0.9, M["yellow"], 1.5, 0.06)
        for tip in (top + d * 38 + [0, 0, 2.2], top + d * 20 + [0, 0, 2.2], top - d * 15 + [0, 0, 2.2]):
            F.rod(cb, top + [0, 0, 9.0], tip, 0.05, M["dark"])
        for off in (-0.5, 0.5):
            F.rod(cb, hook + [off, 0, 0], hook + [off, 0, -38], 0.025, M["dark"], 3)
        for off in (-4.5, 4.5):
            F.rod(cb, hook + [0, 0, -38], load + [off, 0, 2.8], 0.03, M["dark"], 3)

    over.steel(crane, 2.0)
    b.box((cx - 1.3, cy - 1.3, H), (cx + 1.3, cy + 1.3, H + 1.0), M["yellow"])
    b.box((cx - 1.0, cy - 2.6, H - 1.6), (cx + 1.2, cy - 1.3, H + 0.4), M["glass"])
    for k in range(4):
        q = top - d * (15.5 - k * 1.2) + [0, 0, -0.4]
        b.box(tuple(q - [0.5, 0.9, 0.9]), tuple(q + [0.5, 0.9, 0.9]), M["pad"])
    b.box(tuple(load - [5.2, 0.18, 2.8]), tuple(load + [5.2, 0.18, 2.8]), M["wall"])
    # two excavators
    for ex, ey, yaw in ((150.0, 326.0, 0.5), (219.0, 262.0, -2.2)):
        c, sn = cos(yaw), sin(yaw)
        W = lambda u, v, z: np.array([ex + u * c - v * sn, ey + u * sn + v * c, z])
        for side in (-1.3, 1.3):
            b.tube(W(-2.4, side, 0.55), W(2.4, side, 0.55), 0.55, 0.55, M["rubber"], 10)
        b.box((ex - 1.6, ey - 1.4, 1.0), (ex + 1.6, ey + 1.4, 1.5), M["dark"], yaw=yaw)
        b.box((ex - 1.9, ey - 1.5, 1.5), (ex + 1.5, ey + 1.5, 2.6), M["yellow"], yaw=yaw)
        q = W(-0.2, 0.8, 2.6)
        b.box(tuple(q - [0.8, 0.6, 0]), tuple(q + [0.8, 0.6, 1.5]), M["glass"], yaw=yaw)
        a0, a1, a2 = W(1.4, -0.4, 2.3), W(4.6, -0.4, 5.6), W(7.4, -0.4, 1.9)
        b.tube(a0, a1, 0.34, 0.26, M["yellow"], 8)
        b.tube(a1, a2, 0.24, 0.18, M["yellow"], 8)
        b.box(tuple(a2 - [0.7, 0.7, 1.3]), tuple(a2 + [0.7, 0.7, 0.1]), M["dark"], yaw=yaw)
    for x, y, yaw in ((128, 176, 0.0), (196, 334, pi / 2), (204, 285, -pi / 2)):
        put(meshes["truck"][1], "truck", (x, y, 0), (0, 0, yaw))
    people = meshes["people"]
    for x, y, z in [(118, 184, 0.05), (121, 190, 0.05), (133.2, 186, 13.6), (155, 197, 13.6), (168, 208, 13.6), (204, 240, 0.05), (108, 230, 0.8), (140, 322, 0.05)]:
        put(people[rng.integers(len(people))], "person", (x, y, z), (0, 0, rng.uniform(0, tau)))


def paving(b):
    """gravel between the halls, a concrete apron round each, walkway strips on the roofs"""
    M = F.M
    b.box((-106, -18, 0), (100, 332, 0.035), M["gravel"])
    for cx, cy in HALLS:
        x0, x1, y0, y1 = cx - HL / 2, cx + HL / 2, cy - HW / 2, cy + HW / 2
        b.box((x0 - 6, y0 - 7, 0), (x1 + 6, y1 + 7, 0.05), M["pad"])
        for x in np.arange(x0 + 8, x1 - 4, 37.0):
            b.box((x, y0 + 1.2, HH + 0.12), (x + 1.2, y1 - 1.2, HH + 0.14), M["walk"])
        b.box((x0 + 1.5, y0 + 1.4, HH + 0.12), (x1 - 1.5, y0 + 2.6, HH + 0.141), M["walk"])


def wet_concrete():
    """the apron under the cooling towers: drift and leaks leave it dark, with standing water in the hollows"""
    m = Net("wet-apron")
    pos = m.n("NewGeometry").outputs["Position"]
    big, mid, fine = m.noise(0.085, pos, 6, 0.6, 0.8), m.noise(0.8, pos, 7, 0.68), m.noise(12.0, pos, 4, 0.6)
    damp = m.span(m.math("ADD", big, m.math("MULTIPLY", mid, 0.22)), 0.57, 0.67, 0.0, 1.0)
    pool = m.span(m.math("ADD", big, m.math("MULTIPLY", mid, 0.16)), 0.685, 0.7, 0.0, 1.0)
    px, py, pz = m.xyz(pos)
    joint = m.math("MAXIMUM", m.span(m.math("PINGPONG", px, 2.25), 0.008, 0.022, 1.0, 0.0), m.span(m.math("PINGPONG", py, 2.25), 0.008, 0.022, 1.0, 0.0))
    stain = m.span(m.noise(0.55, pos, 6, 0.6, 1.6), 0.62, 0.7, 0.0, 1.0)
    c = m.mix(m.span(mid, 0.35, 0.65), srgb("#a39780"), srgb("#8b8070"))
    c = m.mix(damp, c, srgb("#4f473b"))
    c = m.mix(m.math("MULTIPLY", pool, 0.7), c, srgb("#2a2620"))
    scale_ = m.math("MULTIPLY", m.math("SUBTRACT", damp, pool, clamp=True), m.span(fine, 0.58, 0.72, 0.0, 0.28))
    c = m.mix(scale_, c, srgb("#c9c2af"))
    c = m.mix(m.math("MULTIPLY", stain, 0.55), c, srgb("#33291f"))
    c = m.mix(m.math("MULTIPLY", joint, 0.7), c, srgb("#2e2a24"))
    rough = m.math("MULTIPLY", m.math("SUBTRACT", 0.82, m.math("MULTIPLY", damp, 0.45)), m.math("SUBTRACT", 1.0, m.math("MULTIPLY", pool, 0.97)))
    h = m.math("MULTIPLY", m.math("SUBTRACT", fine, m.math("MULTIPLY", joint, 2.0)), m.math("SUBTRACT", 1.0, pool))
    return m.done(c, rough, m.bump(h, 0.008, 0.7), 0.5)


def tower_apron(meshes, b, rng):
    M = F.M
    b.box((6, -84, 0), (178, -28, 0.09), M["wet"])
    for x in np.arange(8, 178, 2.0):
        b.box((x, -84.6, 0), (x + 1.8, -84, 0.16), M["yline"] if int(x / 2) % 2 else M["dark"])
    for x in (30.0, 92.0, 150.0):
        for k in range(3):
            b.tube((x + k * 1.6, -77, 0.09), (x + k * 1.6, -77, 1.15), 0.16, 0.16, M["red"], 10)
            b.ball((x + k * 1.6, -77, 1.3), (0.34, 0.34, 0.07), M["yellow"], 10)
        b.box((x - 0.8, -77.8, 0.09), (x + 4.0, -76.2, 0.24), M["pad"])
    for x, y, yaw in ((20, -94, pi), (118, -90, 0.2)):
        put(meshes["cars"][0 if x < 80 else 3], "car", (x, y, 0.06), (0, 0, yaw))
    people = meshes["people"]
    for x, y in ((57, -76.4), (58.3, -77.2), (66, -78), (86.5, -76.6), (112, -73), (135, -54), (135.9, -55.2), (78, -54)):
        put(people[rng.integers(len(people))], "person", (x, y, 0.09), (0, 0, rng.uniform(0, tau)))
    for k in range(5):
        x = 152 + k * 2.7
        b.tube((x, -76, 0.09), (x, -76, 2.3), 0.95, 0.95, M["white"], 18)
        b.ball((x, -76, 2.3), (0.95, 0.95, 0.3), M["white"], 14)
    b.box((150.2, -78, 0.09), (164.5, -74, 0.3), M["pad"])
    # what stands about in front of the towers: barriers, stacked pipe, a tanker, spoil and stones
    for k in range(14):
        x = 30 + k * 4.3
        b.box((x, -88.3, 0.05), (x + 3.4, -87.7, 0.95), M["pad"], taper=0.14)
    for row, n in ((0.34, 6), (0.93, 5), (1.52, 4)):
        for k in range(n):
            y = -100 + k * 0.62 + (6 - n) * 0.31
            b.tube((70, y, row), (82, y, row), 0.3, 0.3, M["blue" if row > 1.4 else "silver"], 14)
    for x in (71.5, 80.0):
        b.box((x, -100.6, 0), (x + 0.5, -96.2, 0.12), M["dark"])
    put(meshes["truck"][0], "truck", (96, -96.5, 0), (0, 0, pi + 0.06))
    for x, y, r in ((60, -99, 3.2), (66.5, -103, 2.3), (40, -101, 2.6)):
        F.lathe(b, (x, y, 0), [(r, 0), (r * 0.62, r * 0.3), (r * 0.18, r * 0.55), (0.001, r * 0.58)], M["sand"], 20)
    for _ in range(12):
        x, y = rng.uniform(34, 110), rng.uniform(-106, -90)
        put(meshes["clutter"][rng.integers(len(meshes["clutter"]))], "clutter", (x, y, 0.02), (0, 0, rng.uniform(0, tau)))
    stones = np.stack([rng.uniform(20, 130, 2600), rng.uniform(-126, -89, 2600), np.zeros(2600)], 1)
    F.scatter(meshes["pebble"], stones, lambda r: r.uniform(0.03, 0.13), rng, 0.5, "pebble", 0.2)
    F.scatter(meshes["tuft"], stones[::9] + [0.7, -0.4, 0], lambda r: r.uniform(0.4, 1.0), rng, 0.08, "tuft")


def lineside(meshes, rng):
    """what a walker under the wires would see near the camera: more stones, grass and shrubs"""
    def draw(n, cx, cy, rx, ry):
        x, y = cx + rng.normal(0, rx, n), cy + rng.normal(0, ry, n)
        keep = ((x < SITE[0] - 12) | (y < SITE[1] - 30)) & (np.abs(y + 139) > 10) & (wash_dist(x, y) > 0.6)
        x, y = x[keep], y[keep]
        return np.stack([x, y, height(x, y)], 1)

    F.scatter(meshes["tuft"], draw(2600, -312, -52, 30, 62), lambda r: r.uniform(0.6, 1.7), rng, 0.08, "tuft")
    F.scatter(meshes["brittle"], draw(420, -318, -30, 40, 80), lambda r: r.uniform(0.5, 1.2), rng, 0.08, "brittle")
    F.scatter(meshes["creosote"], draw(260, -340, 50, 50, 120), lambda r: r.uniform(0.7, 1.4), rng, 0.08, "creosote")
    F.scatter(meshes["boulder"], draw(1100, -310, -74, 26, 44), lambda r: min(1.3, 0.09 / r.random() ** 0.7), rng, 0.35, "rock", 0.25)
    F.scatter(meshes["pebble"], draw(9000, -300, -90, 16, 24), lambda r: r.uniform(0.03, 0.17), rng, 0.5, "pebble", 0.2)


def tower_concrete():
    """a hyperbolic tower: pale concrete, the rings of its climbing formwork, dark runs from the lip, damp at the foot"""
    m = Net("tower-concrete")
    pos = m.n("NewGeometry").outputs["Position"]
    px, py, pz = m.xyz(pos)
    big, mid = m.noise(0.018, pos, 7, 0.62), m.noise(0.12, pos, 8, 0.7)
    run = m.n("VectorMath", {0: pos, 1: (0.16, 0.16, 0.006)}, operation="MULTIPLY").outputs[0]
    streak = m.noise(1.0, run, 8, 0.72)
    ring = m.span(m.math("PINGPONG", pz, 3.0), 0.0, 0.3, 1.0, 0.0)
    c = m.mix(m.span(big, 0.38, 0.66), srgb("#cbc3b4"), srgb("#a39b8d"))
    high = m.span(pz, 80.0, 138.0, 0.3, 1.0)
    c = m.mix(m.math("MULTIPLY", m.span(streak, 0.48, 0.66), high), c, srgb("#5f584e"))
    c = m.mix(m.math("MULTIPLY", ring, 0.3), c, srgb("#8d867a"))
    damp = m.span(m.math("ADD", pz, m.math("MULTIPLY", mid, 14.0)), 16.0, 36.0, 1.0, 0.0)
    c = m.mix(damp, c, srgb("#6b655a"))
    return m.done(c, 0.86, m.bump(m.math("SUBTRACT", mid, ring), 0.4, 0.6), 0.25)


def build():
    M = F.materials()
    M["walk"] = weathered("walk", "#6f6c64", rough=0.8, dusting=0.5)
    for k, hexa in (("c_blue", "#4d5c69"), ("c_red", "#77503f"), ("c_green", "#5a6354"), ("c_tan", "#9c8a66"), ("c_white", "#c3bdae")):
        M[k] = weathered(k, hexa, rough=0.5, metal=0.25, dusting=0.6, streak=0.55)
    M["wet"] = wet_concrete()
    M["hyper"] = tower_concrete()
    M["conductor"] = pbr("conductor", (0.2, 0.2, 0.2), 0.42, metal=1.0)
    rng = np.random.default_rng(704)
    meshes = dict(
        dry=F.dry_cooler(), rtu=F.roof_unit(), tower=F.tower_cell(), xfmr=F.transformer(), breaker=F.breaker(), post=F.post_insulator(),
        tank=F.tank(10.0, 14.0), gen=F.genset(), pole=F.light_pole(),
        cars=[F.car("paint_white"), F.car("paint_silver", "sedan"), F.car("paint_white", "sedan"), F.car("paint_blue"), F.car("paint_red", "sedan"), F.car("paint_black")],
        truck=[F.truck("paint_blue", "white"), F.truck("paint_red", "silver")],
        clutter=[F.clutter(i) for i in range(6)],
        people=[F.person("vest_orange", 0.0), F.person("vest_yellow", 1.0), F.person("vest_orange", -0.8, 0.0), F.person("vest_yellow", 0.0, 0.85), F.person("vest_orange", 0.35), F.person("vest_yellow", -0.45), F.person("vest_orange", 0.0, hold=True)],
        creosote=[F.creosote(i) for i in range(1, 6)], brittle=[F.brittlebush(i) for i in range(1, 4)], tuft=[F.grass_tuft(i) for i in range(1, 4)],
        saguaro=[F.saguaro(i) for i in range(2, 7)], paloverde=[F.paloverde(i) for i in range(1, 4)],
        boulder=[F.boulder(i) for i in range(1, 8)], pebble=[F.boulder(i, 1) for i in range(11, 17)],
    )
    meshes["pylon"], tips, meshes["segs"] = F.pylon()
    b = Build()
    for i, (cx, cy) in enumerate(HALLS):
        hb = Build()
        hall(hb, cx, cy, i)
        put(baked(hb.mesh("hall%d" % i, ()), 0.05, 1), "hall")
        roof_kit(i, cx, cy, rng, meshes)
    paving(b)
    over = F.Overhead(meshes["pylon"], meshes["segs"], M["conductor"])
    construction(meshes, b, rng, over)
    cells = cooling_yard(meshes, b)
    tower_apron(meshes, b, rng)
    substation(meshes, b, rng)
    yards(meshes, b, rng)
    plant_rows(meshes, b, rng)
    roads(b)
    furniture(meshes, rng)
    power_line(over, tips)
    power_line(over, tips, LINE2, False)
    over.done()
    mouths = plant(b, meshes)
    works = b.mesh("works", ())
    smooth_all(works)
    works.set_sharp_from_angle(angle=radians(38))
    put(works, "works")
    terrain()
    desert(meshes, rng)
    lineside(meshes, rng)

    # ---- air and light
    sky(11.0, 298, strength=0.09, aerosol=2.4, air=1.0, ozone=2.0, sun_energy=5.6, sun_color=(1.0, 0.76, 0.5), sun_angle=0.55)
    land.clouds(1.0, seed=2.7, lit=(2.6, 2.0, 1.65))
    haze((-6500, -2600, -8), (6500, 10500, 700), 0.000065, (0.93, 0.80, 0.63), 0.6)
    dust_wall(-4600, 1500, 2550, 300, 470, density=0.019, color=(0.62, 0.42, 0.26), seed=3)
    steam = [[x, z - 0.6, -y, 1.0] for i, (x, y, z) in enumerate(cells) if (i * 5) % 12 < 8]
    stacks = [[x, z - 5.0, -y, 1.0] for x, y, z in mouths]
    devils = [[330, 0, -560, 1.0], [-540, 0, -300, 0.7]]
    lines = over.data()
    sun = [sin(radians(298)) * cos(radians(11)), sin(radians(11)), -cos(radians(298)) * cos(radians(11))]
    return {"emitters": {"steam": steam, "stack": stacks, "devil": devils}, "lines": lines, "sun": sun}


def baked(me, width, seg):
    return F.baked(me, width, seg, 35)


SHOTS = {
    # the whole yard from the south-west: substation, halls, towers steaming, the storm behind
    "meter": dict(pan=7, n=3, exposure=0.2, near=20, far=9000, keys=[
        (0.0, (-292, -300, 74), (-48, 22, 16), 33.0),
        (0.5, (-270, -283, 66), (-42, 28, 15), 34.0),
        (1.0, (-246, -264, 58), (-36, 34, 14), 35.0),
    ]),
    # down among the cooling towers, ending a few storeys up in front of them
    "onsite": dict(pan=7, n=4, exposure=(0.2, 0.6), near=10, far=9000, keys=[
        (0.0, (20, -196, 46), (86, -44, 14), 36.0),
        (0.33, (34, -158, 30), (86, -48, 14), 34.0),
        (0.66, (44, -116, 13), (86, -55, 11), 29.0),
        (1.0, (44, -82, 2.8), (92, -63, 9), 22.0),
    ]),
    # roofs with dry coolers
    "dry": dict(pan=6, n=3, exposure=0.2, near=25, far=9000, keys=[
        (0.0, (-178, -52, 66), (0, 150, 12), 36.0),
        (0.5, (-160, -32, 58), (6, 158, 12), 37.0),
        (1.0, (-142, -12, 50), (12, 166, 12), 38.0),
    ]),
    # along the wires to the power station
    "grid": dict(pan=6, n=4, exposure=0.05, near=15, far=9000, keys=[
        (0.0, (-298, -106, 8), (-322, 130, 40), 24.0),
        (0.2, (-322, -62, 16), (-366, 230, 42), 27.0),
        (0.4, (-344, -4, 30), (-430, 400, 46), 31.0),
        (0.6, (-372, 74, 46), (-520, 700, 52), 37.0),
        (0.8, (-408, 176, 62), (-632, 1050, 66), 46.0),
        (1.0, (-456, 300, 74), (-762, 1430, 84), 56.0),
    ]),
}

if __name__ == "__main__":
    run(sys.argv[1:], build, SHOTS, "campus")
