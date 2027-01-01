"""A dam across a sandstone canyon, the reservoir drawn down below its old waterline: the picture for the question of whose
evaporation it is. It depicts no real dam. Writes the same files as campus.py; the lake carries a mark, so that the browser
can rule it into cells.

    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I -X utf8 tools/water/film/canyon.py dam --test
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

LEVEL, CREST, RIM = 96.0, 108.0, 128.0
RIVER = [(0, -2600), (30, -1300), (-10, -500), (0, -60), (0, 60), (25, 320), (-80, 690), (40, 1080), (-30, 1560), (60, 2300), (20, 3600)]
ARMS = [[(-30, 430), (-260, 520), (-470, 760), (-760, 850)], [(30, 800), (300, 880), (520, 1180), (640, 1520)], [(-40, 1250), (-360, 1420), (-520, 1900)], [(20, 250), (230, 330), (380, 260), (520, 340)]]


def seg_dist(X, Y, a, b):
    ax, ay = a
    bx, by = b
    dx, dy = bx - ax, by - ay
    t = np.clip(((X - ax) * dx + (Y - ay) * dy) / (dx * dx + dy * dy), 0, 1)
    return np.hypot(X - ax - t * dx, Y - ay - t * dy)


def half_width(Y):
    return np.interp(Y, [-2600, -500, -60, 80, 420, 700, 1100, 1700, 3600], [90, 80, 72, 78, 190, 330, 300, 240, 180])


def open_u(X, Y):
    """how far out of the water courses a point is, in half-widths: 1 about where the walls stand"""
    wx = X + (fbm(X / 210, Y / 210, 5, 5) - 0.5) * 110 + (fbm(X / 48, Y / 48, 4, 6) - 0.5) * 30
    wy = Y + (fbm(X / 210 + 3.1, Y / 210, 5, 7) - 0.5) * 110 + (fbm(X / 48 + 1.7, Y / 48, 4, 8) - 0.5) * 30
    best = np.full(X.shape, 1e9)
    for a, b in zip(RIVER, RIVER[1:]):
        best = np.minimum(best, seg_dist(wx, wy, a, b) / half_width(wy))
    for arm in ARMS:
        for k, (a, b) in enumerate(zip(arm, arm[1:])):
            best = np.minimum(best, seg_dist(wx, wy, a, b) / (110 - k * 24))
    # near the dam the walls stand straight, so that it has something to lean on
    near = np.exp(-(Y / 90.0) ** 2)
    straight = np.abs(X) / (half_width(Y) * 0.9)
    return best * (1 - near) + np.minimum(best, straight) * near


def terrace(s, n, soft):
    t = s * n
    return (np.floor(t) + smoothstep(0.5 - soft, 0.5 + soft, t - np.floor(t))) / n


def height(X, Y):
    X, Y = np.asarray(X, float), np.asarray(Y, float)
    u = open_u(X, Y)
    s = smoothstep(0.82, 1.62, u + (fbm(X / 27, Y / 27, 4, 9) - 0.5) * 0.12)
    s = 0.35 * s + 0.65 * terrace(s, 5, 0.22)
    floor = -6 + 5 * smoothstep(0.3, 0.85, u) + (fbm(X / 30, Y / 30, 4, 11) - 0.5) * 3
    top = RIM + (fbm(X / 420, Y / 420, 5, 12) - 0.45) * 62 + (fbm(X / 60, Y / 60, 4, 13) - 0.5) * 9
    top = top + smoothstep(0.6, 0.72, fbm(X / 38, Y / 38, 4, 17)) * (4 + 5 * fbm(X / 11, Y / 11, 3, 18))
    top = top + terrace(fbm(X / 46, Y / 46, 4, 19), 9, 0.07) * 13 + (fbm(X / 5.5, Y / 5.5, 3, 21) - 0.5) * 1.1
    # buttes left standing on the rim
    b = smoothstep(0.6, 0.66, fbm(X / 260, Y / 260, 4, 14)) * smoothstep(1.9, 2.6, u)
    top = top + b * (44 + 20 * fbm(X / 90, Y / 90, 4, 15))
    z = floor + (top - floor) * s
    slide = np.clip((u - 0.66) / 0.42, 0, 1) ** 1.5 * (14 + 14 * fbm(X / 37, Y / 37, 4, 20))
    z = np.maximum(z, floor + slide * smoothstep(20.0, 110.0, -Y))
    gully = np.abs(fbm(X / 34, Y / 34, 4, 16) - 0.5)
    z = z - (1 - smoothstep(0.0, 0.07, gully)) * 7 * np.clip(4 * s * (1 - s), 0, 1)
    return z + smoothstep(3000, 5200, np.hypot(X, Y - 600)) * 30


def canyon_mat():
    """banded sandstone: darker varnish down the faces, scree on the gentle parts, and above the lake the pale ring the
    water left when it stood higher"""
    m = Net("canyon")
    geo = m.n("NewGeometry")
    pos, nrm = geo.outputs["Position"], geo.outputs["Normal"]
    px, py, pz = m.xyz(pos)
    big, mid, fine = m.noise(0.0085, pos, 8, 0.64), m.noise(0.075, pos, 9, 0.72), m.noise(0.9, pos, 8, 0.7)
    warp = m.math("ADD", pz, m.math("ADD", m.math("MULTIPLY", big, 16.0), m.math("MULTIPLY", mid, 2.5)))
    band = m.n("TexWhiteNoise", {"W": m.math("FLOOR", m.math("MULTIPLY", warp, 0.19))}, noise_dimensions="1D").outputs["Value"]
    thin = m.n("TexWhiteNoise", {"W": m.math("FLOOR", m.math("MULTIPLY", warp, 0.85))}, noise_dimensions="1D").outputs["Value"]
    c = m.ramp(band, [(0.0, srgb("#8a5339")), (0.4, srgb("#a46343")), (0.72, srgb("#b47854")), (1.0, srgb("#c29370"))])
    c = m.mix(m.span(thin, 0.0, 1.0, 0.0, 0.3), c, srgb("#8a5038"))
    mottle = m.noise(0.21, pos, 9, 0.75, 1.1)
    c = m.mix(m.span(mottle, 0.46, 0.62, 0.0, 0.55), c, srgb("#c39d7e"))
    c = m.mix(m.span(mottle, 0.3, 0.45, 0.45, 0.0), c, srgb("#6f4030"))
    nz = m.xyz(nrm)[2]
    steep = m.span(nz, 0.25, 0.6, 1.0, 0.0)
    v = m.n("VectorMath", {0: pos, 1: (1.0, 1.0, 0.05)}, operation="MULTIPLY").outputs[0]
    streak = m.noise(0.14, v, 7, 0.68)
    c = m.mix(m.math("MULTIPLY", m.span(streak, 0.48, 0.66, 0.0, 0.8), steep), c, srgb("#4a2c24"))
    jv = m.n("VectorMath", {0: m.n("VectorMath", {0: pos, 1: (1.0, 1.0, 0.16)}, operation="MULTIPLY").outputs[0], 1: m.n("CombineXYZ", {0: m.math("MULTIPLY", big, 9.0), 1: m.math("MULTIPLY", mid, 3.0), 2: 0}).outputs[0]}, operation="ADD").outputs[0]
    cells = m.n("TexVoronoi", {"Vector": jv, "Scale": 0.13}, feature="DISTANCE_TO_EDGE")
    joint = m.math("MULTIPLY", m.span(cells.outputs["Distance"], 0.006, 0.035, 1.0, 0.0), steep)
    c = m.mix(m.math("MULTIPLY", joint, 0.26), c, srgb("#4a2c22"))
    blocks = m.n("TexVoronoi", {"Vector": jv, "Scale": 0.42})
    flat = m.span(m.math("ADD", nz, m.math("MULTIPLY", m.math("SUBTRACT", mid, 0.5), 0.5)), 0.7, 0.9, 0.0, 1.0)
    soil = m.mix(m.span(mid, 0.4, 0.62), srgb("#b98a62"), srgb("#9d7554"))
    soil = m.mix(m.span(big, 0.45, 0.58), soil, srgb("#c9a079"))
    soil = m.mix(m.span(m.noise(0.03, pos, 9, 0.75, 1.4), 0.5, 0.6), soil, srgb("#7d5a42"))
    soil = m.mix(m.span(m.noise(0.016, pos, 8, 0.7, 0.8), 0.56, 0.62, 0.0, 0.8), soil, srgb("#d9c3a0"))
    crack = m.n("TexVoronoi", {"Vector": m.n("VectorMath", {0: pos, 1: m.n("CombineXYZ", {0: m.math("MULTIPLY", mid, 5.0), 1: m.math("MULTIPLY", big, 7.0), 2: 0}).outputs[0]}, operation="ADD").outputs[0], "Scale": 0.16}, feature="DISTANCE_TO_EDGE")
    soil = m.mix(m.math("MULTIPLY", m.span(crack.outputs["Distance"], 0.004, 0.018, 0.42, 0.0), m.span(m.noise(0.045, pos, 5, 0.6), 0.5, 0.62)), soil, srgb("#7a533c"))
    c = m.mix(flat, c, soil)
    bush = m.n("TexVoronoi", {"Vector": pos, "Scale": 0.23})
    dots = m.math("MULTIPLY", m.span(bush.outputs["Distance"], 0.16, 0.3, 1.0, 0.0), m.math("MULTIPLY", flat, m.span(fine, 0.42, 0.56, 0.0, 1.0)))
    dots = m.math("MULTIPLY", dots, m.span(pz, LEVEL + 16, LEVEL + 22, 0.0, 1.0))
    c = m.mix(m.math("MULTIPLY", dots, 0.8), c, srgb("#54542f"))
    # the ring
    upstream = m.span(py, 6.0, 14.0, 0.0, 1.0)
    edge = m.math("ADD", pz, m.math("MULTIPLY", m.math("SUBTRACT", mid, 0.5), 1.4))
    ring = m.math("MULTIPLY", m.span(edge, LEVEL + 11.2, LEVEL + 11.8, 1.0, 0.0), upstream)
    pale = m.mix(m.span(thin, 0.2, 0.9), srgb("#d6c8ae"), srgb("#b7a283"))
    pale = m.mix(m.span(m.noise(0.11, m.n("VectorMath", {0: pos, 1: (1.0, 1.0, 0.12)}, operation="MULTIPLY").outputs[0], 7, 0.7), 0.5, 0.66, 0.0, 0.75), pale, srgb("#8f745a"))
    pale = m.mix(m.span(m.math("PINGPONG", pz, 1.3), 0.0, 0.16, 0.45, 0.0), pale, srgb("#9b8566"))
    pale = m.mix(m.span(edge, LEVEL, LEVEL + 3.0, 0.7, 0.0), pale, srgb("#8d7a62"))
    c = m.mix(ring, c, pale)
    ao = m.n("AmbientOcclusion", {"Distance": 9.0}, samples=4).outputs["AO"]
    c = m.mix(m.span(ao, 0.2, 0.85, 0.45, 0.0), c, srgb("#3a2019"))
    h = m.math("ADD", m.math("MULTIPLY", mid, 1.0), m.math("ADD", m.math("MULTIPLY", fine, 0.3), m.math("MULTIPLY", thin, 0.22)))
    h = m.math("ADD", h, m.math("MULTIPLY", m.math("SUBTRACT", m.math("MULTIPLY", blocks.outputs["Distance"], 0.55), joint), steep))
    h = m.math("SUBTRACT", h, m.math("MULTIPLY", m.math("MULTIPLY", m.span(crack.outputs["Distance"], 0.005, 0.04, 1.0, 0.0), flat), 0.16))
    return m.done(c, 0.9, m.bump(h, 1.5, 0.85), 0.18)


def water_mat(name, deep, shallow, rough=0.035, wave=0.05, foam=0.0):
    m = Net(name)
    pos = m.n("NewGeometry").outputs["Position"]
    att = m.n("Attribute"); att.attribute_name = "shore"
    s = m.xyz(att.outputs["Color"])[0]
    c = m.mix(s, srgb(deep), srgb(shallow))
    v = m.n("VectorMath", {0: pos, 1: (1.0, 0.55, 1.0)}, operation="MULTIPLY").outputs[0]
    h = m.math("ADD", m.noise(0.22, v, 5, 0.62, 0.4), m.math("MULTIPLY", m.noise(0.9, v, 4, 0.6), 0.35))
    gust = m.span(m.noise(0.006, pos, 6, 0.6, 1.2), 0.42, 0.6, 0.25, 1.0)
    h = m.math("MULTIPLY", h, gust)
    if foam:
        px, py, pz = m.xyz(pos)
        f = m.math("MULTIPLY", m.span(m.noise(0.14, pos, 9, 0.72, 1.0), 0.48, 0.62, 0.0, 1.0), m.span(py, -260.0, -30.0, 0.0, foam))
        c = m.mix(f, c, (0.72, 0.76, 0.74))
    r = m.math("ADD", rough, m.math("MULTIPLY", gust, 0.02))
    return m.done(c, r, m.bump(h, wave * 6, 1.0), 0.5, **{"IOR": 1.33})


def water(name, xs, ys, z, hfn, mat, mark, keep):
    X, Y = np.meshgrid(xs, ys)
    T = hfn(X, Y)
    ny, nx = X.shape
    idx = np.arange(ny * nx).reshape(ny, nx)
    wet = T < z + 9.0
    q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    cell = (wet[:-1, :-1] | wet[:-1, 1:] | wet[1:, 1:] | wet[1:, :-1]) & keep(X[:-1, :-1], Y[:-1, :-1])
    q = q[cell.ravel()]
    used, inv = np.unique(q, return_inverse=True)
    V = np.stack([X.ravel()[used], Y.ravel()[used], np.full(len(used), z)], 1)
    b = Build()
    b.add(V, inv.reshape(-1, 4), mat)
    me = b.mesh(name, ())
    shore = np.exp(-np.clip(z - T.ravel()[used], 0, None) / 7.0)
    rgba = np.zeros((len(used), 4), "f"); rgba[:, 0] = shore; rgba[:, 3] = 1
    att = me.color_attributes.new("shore", "FLOAT_COLOR", "POINT")
    att.data.foreach_set("color", rgba.ravel())
    return put(me, name, mark=mark)


def arch(b, z0, z1, half, sag, thick_top, thick_base, mat, n=64, m=24, road=None):
    """a thin arch dam: bowed upstream, thickening towards its foot"""
    R = (half * half + sag * sag) / (2 * sag)
    a0 = np.arcsin(half / R)
    A = np.linspace(-a0, a0, n)
    Z = np.linspace(z0, z1, m)
    t = (Z - z0) / (z1 - z0)
    thick = thick_base + (thick_top - thick_base) * t ** 0.7
    bulge = 9.0 * np.sin(np.pi * np.clip(t * 0.85, 0, 1))
    up = R + 0 * t
    down = R - thick - bulge
    def pt(a, r, z):
        return np.stack([r * np.sin(a), r * np.cos(a) - (R - sag), z], -1)
    AA, ZZ = np.meshgrid(A, Z)
    b.grid(pt(AA, down[:, None], ZZ), mat)
    b.grid(pt(AA, up[:, None], ZZ), mat, flip=True)
    top = np.stack([pt(A, np.full_like(A, down[-1]), np.full_like(A, z1)), pt(A, np.full_like(A, up[-1]), np.full_like(A, z1))])
    b.grid(top, mat)
    return R, a0, lambda a, r, z: pt(np.asarray(a), np.asarray(r), np.asarray(z)), down, up


ARC_R = (100.0 ** 2 + 34.0 ** 2) / (2 * 34.0)
ARC_C = -(ARC_R - 34.0)


def down_r(z):
    """the radius of the downstream face at height z (as arch() draws it)"""
    t = np.clip((np.asarray(z, float) + 8.0) / (CREST + 8.0), 0, 1)
    return ARC_R - (38.0 + (11.0 - 38.0) * t ** 0.7) - 9.0 * np.sin(pi * np.clip(t * 0.85, 0, 1))


def dam_concrete():
    """mass concrete placed in lifts: contraction joints, a line at every pour, chalky leaks and dark runs below the gates"""
    m = Net("dam-face")
    geo = m.n("NewGeometry")
    pos = geo.outputs["Position"]
    px, py, pz = m.xyz(pos)
    arc = m.math("MULTIPLY", m.math("ARCTAN2", px, m.math("SUBTRACT", py, ARC_C)), ARC_R)
    joint = m.span(m.math("PINGPONG", arc, 7.0), 0.06, 0.2, 1.0, 0.0)
    lift = m.span(m.math("PINGPONG", pz, 1.5), 0.02, 0.1, 1.0, 0.0)
    block = m.n("TexWhiteNoise", {"Vector": m.n("CombineXYZ", {0: m.math("FLOOR", m.math("DIVIDE", arc, 14.0)), 1: m.math("FLOOR", m.math("DIVIDE", pz, 3.0)), 2: 0}).outputs[0]}).outputs["Value"]
    big, mid, fine = m.noise(0.022, pos, 7, 0.62), m.noise(0.16, pos, 8, 0.7), m.noise(2.4, pos, 6, 0.7)
    c = m.mix(m.span(block, 0.0, 1.0), srgb("#c3b49b"), srgb("#a8997f"))
    c = m.mix(m.span(big, 0.4, 0.66, 0.0, 0.65), c, srgb("#8f7f69"))
    run = m.n("VectorMath", {0: m.n("CombineXYZ", {0: arc, 1: pz, 2: 0}).outputs[0], 1: (0.55, 0.018, 1.0)}, operation="MULTIPLY").outputs[0]
    dark = m.noise(1.0, run, 8, 0.72)
    chalk = m.noise(1.0, m.n("VectorMath", {0: run, 1: (1.7, 1.3, 1.0)}, operation="MULTIPLY").outputs[0], 7, 0.7)
    c = m.mix(m.span(dark, 0.5, 0.68, 0.0, 0.75), c, srgb("#5a4d40"))
    c = m.mix(m.math("MULTIPLY", m.span(chalk, 0.6, 0.72, 0.0, 0.85), m.span(mid, 0.4, 0.6)), c, srgb("#e3dbc8"))
    c = m.mix(m.math("MULTIPLY", joint, 0.75), c, srgb("#4d4236"))
    c = m.mix(m.math("MULTIPLY", lift, 0.4), c, srgb("#6b5c4a"))
    wet = m.span(m.math("ADD", pz, m.math("MULTIPLY", mid, 14.0)), 6.0, 24.0, 1.0, 0.0)
    c = m.mix(wet, c, srgb("#3d3a2c"))
    h = m.math("SUBTRACT", m.math("ADD", m.math("MULTIPLY", fine, 0.25), m.math("MULTIPLY", mid, 0.4)), m.math("ADD", joint, m.math("MULTIPLY", lift, 0.5)))
    b = m.n("Bevel", samples=4); b.inputs["Radius"].default_value = 0.08
    return m.done(c, m.math("SUBTRACT", 0.86, m.math("MULTIPLY", wet, 0.45)), m.bump(h, 0.12, 0.7, b.outputs[0]), 0.3)


def white_water():
    m = Net("white-water")
    pos = m.n("NewGeometry").outputs["Position"]
    v = m.n("VectorMath", {0: pos, 1: (0.9, 0.9, 0.055)}, operation="MULTIPLY").outputs[0]
    streak = m.noise(1.0, v, 9, 0.72)
    lump = m.noise(0.5, pos, 8, 0.7)
    a = m.span(m.math("ADD", m.math("MULTIPLY", streak, 0.75), m.math("MULTIPLY", lump, 0.35)), 0.47, 0.64, 0.0, 1.0)
    c = m.mix(m.span(lump, 0.35, 0.7), (0.62, 0.7, 0.72), (0.93, 0.95, 0.95))
    return m.done(c, 0.55, m.bump(lump, 0.35, 1.0), 0.4, **{"Alpha": a, "Subsurface Weight": 0.0})


def spillway(b, gates, mat):
    """two of the four bays letting water go: a sheet that clings to the face and is thrown clear at the foot"""
    feet = []
    top = CREST - 11.0
    for k in (1, 2):
        a0_, a1_ = gates[k] + 0.012, gates[k + 1] - 0.012
        A = np.linspace(a0_, a1_, 22)
        Z = np.linspace(top, 0.3, 64)
        fall = (top - Z) / (top - 0.3)
        r = down_r(Z) - 0.7 - 13.0 * fall ** 4
        AA, RR = np.meshgrid(A, r)
        ZZ = np.repeat(Z[:, None], len(A), 1)
        RR = RR + (fbm(AA * 90, ZZ / 4.0, 4, 31 + k) - 0.5) * 1.6 * (0.3 + fall[:, None])
        P = np.stack([RR * np.sin(AA), RR * np.cos(AA) + ARC_C, ZZ], -1)
        b.grid(P, mat)
        am, rm = (a0_ + a1_) / 2, r[-1]
        for off in (-0.02, 0.0, 0.02):
            feet.append((float(rm * sin(am + off)), float(rm * cos(am + off) + ARC_C), 1.0))
    return feet


def dam(meshes, rng, over, tips):
    """returns where the spray rises"""
    M = F.M
    b = Build()
    concrete = dam_concrete()
    R, a0, pt, down, up = arch(b, -8.0, CREST, 100.0, 34.0, 11.0, 38.0, concrete)
    rin, rout = down[-1] - 0.8, up[-1] + 0.8
    A = np.linspace(-a0, a0, 90)
    # thrust blocks where the arch meets the walls
    for s_ in (-1, 1):
        b.box((s_ * 112 - 17, -30, -8), (s_ * 112 + 17, 6, CREST + 0.9), concrete, taper=1.5)
        b.box((s_ * 112 - 17.5, -30.5, CREST + 0.9), (s_ * 112 + 17.5, 6.5, CREST + 2.0), M["coping"])
    # crest road, parapets and their posts
    deck = np.stack([np.stack([pt(a, rin, CREST + 0.9) for a in A]), np.stack([pt(a, rout, CREST + 0.9) for a in A])])
    b.grid(deck, M["asphalt"])
    for r in (rin, rout):
        F.path(b, [tuple(pt(a, r, CREST + 1.4)) for a in A[::2]], 0.45, M["white"], 6)
        F.path(b, [tuple(pt(a, r, CREST + 0.3)) for a in A[::2]], 0.7, concrete, 6)
    for i, a in enumerate(A[3::7]):
        put(meshes["pole"], "pole", tuple(pt(a, rin + 1.2, CREST + 0.9)), (0, 0, -a - pi / 2), (0.7, 0.7, 0.7))
    for a in A[6::9]:
        x, y, z = pt(a, (rin + rout) / 2 + rng.uniform(-2, 2), CREST + 1.0)
        put(meshes["cars"][rng.integers(len(meshes["cars"]))], "car", (x, y, z), (0, 0, -a))
    for a in rng.uniform(-a0 * 0.8, a0 * 0.8, 16):
        put(meshes["people"][rng.integers(len(meshes["people"]))], "person", tuple(pt(a, rout - 1.6, CREST + 0.95)), (0, 0, rng.uniform(0, tau)))
    # buttress ribs and the spillway: four gates and the white water they let by
    for a in np.linspace(-a0 * 0.92, -a0 * 0.34, 5):
        for k in range(10):
            z0 = CREST - 18 - k * 9.6
            i = max(0, int((z0 + 8) / (CREST + 8) * 23))
            x, y, _ = pt(a, down[i] - 1.0, z0)
            b.box((x - 1.3, y - 1.6, z0 - 9.8), (x + 1.3, y + 1.6, z0), concrete, yaw=-a)
        x, y, _ = pt(a, rin - 1.0, CREST)
        b.box((x - 1.6, y - 2.4, CREST - 14), (x + 1.6, y + 2.4, CREST + 4), concrete, yaw=-a)
        b.box((x - 1.9, y - 2.8, CREST + 4), (x + 1.9, y + 2.8, CREST + 7.5), M["wall2"], yaw=-a)
    gates = np.linspace(-a0 * 0.92, -a0 * 0.34, 5)
    for a, c in zip(gates, gates[1:]):
        am = (a + c) / 2
        x, y, _ = pt(am, rin + 0.8, CREST)
        w = R * (c - a) / 2 - 2.0
        b.box((x - w, y - 0.5, CREST - 11), (x + w, y + 0.3, CREST - 1), M["red"], yaw=-am)
    # intake towers standing in the lake, each with its bridge (the bridge steel is drawn by the browser)
    for a in (a0 * 0.42, a0 * 0.66):
        x, y, _ = pt(a, rout + 26, 0)
        F.lathe(b, (x, y, 40), [(7.5, 0), (7.0, 70), (8.2, 71), (8.2, 76), (7.0, 77), (7.0, 80), (0.01, 83)], concrete, 48)
        F.lathe(b, (x, y, LEVEL), [(7.32, -1.0), (7.2, 11.0)], M["c_pale"], 48)
        for zz in (LEVEL + 3, 104.0, 108.6, 117.2):
            F.lathe(b, (x, y, zz), [(7.0, -0.5), (7.9, -0.2), (7.9, 0.2), (7.0, 0.3)], concrete, 48)
        for zz in (100.0, 106.0):
            for j in range(16):
                t = tau * (j + 0.5) / 16
                b.box((x + 7.05 * cos(t) - 0.35, y + 7.05 * sin(t) - 0.35, zz), (x + 7.05 * cos(t) + 0.35, y + 7.05 * sin(t) + 0.35, zz + 1.6), M["glass"])
        a_ = np.linspace(0, tau, 33)
        F.rail(b, [(x + 8.0 * cos(t), y + 8.0 * sin(t), 117.4) for t in a_], M["galv"], 1.3, 3.0, 0.09)
        for j in range(10):
            t = tau * j / 10
            b.box((x + 6.9 * cos(t) - 0.6, y + 6.9 * sin(t) - 0.6, 111), (x + 6.9 * cos(t) + 0.6, y + 6.9 * sin(t) + 0.6, 115), M["glass"])
        x1, y1, _ = pt(a, rout, 0)
        over.steel(lambda cb: F.lattice_beam(cb, (x1, y1, CREST), (x, y - 6.5, CREST + 1), 3.2, M["galv"], 3.0, 0.16), 0.0)
        F.path(b, [(x1, y1, CREST + 1.8), (x, y - 6.5, CREST + 2.8)], 0.5, M["asphalt"], 4)
    feet = spillway(b, gates, white_water())
    put(b.mesh("dam", ()), "dam")

    # the powerhouse at the foot, its transformers and the lines that climb out of the canyon
    b = Build()
    wall = concrete_panel("powerhouse", "#bdb09a", joints=6.0)
    y0 = -62.0
    b.box((-46, y0 - 22, 0), (46, y0, 2.6), M["pad"])
    b.box((-46, y0, -4), (46, 6, 2.2), M["pad"])
    b.box((-44, y0 - 20, 2.6), (44, y0 - 2, 17), wall)
    b.box((-44.6, y0 - 20.6, 17), (44.6, y0 - 1.4, 18.4), M["coping"])
    for x in np.arange(-41, 40, 6.4):
        b.box((x, y0 - 20.3, 4.0), (x + 3.4, y0 - 20.0, 14.5), M["glass"])
        b.box((x - 0.8, y0 - 20.9, 2.6), (x, y0 - 20.0, 17), wall)
        put(meshes["rtu"], "rtu", (x + 2, y0 - 10, 18.4), (0, 0, 0), (0.7, 0.7, 0.7))
    for x in (-32, -16, 0, 16, 32):
        put(meshes["xfmr"], "xfmr", (x, y0 + 4.5, 2.6), (0, 0, 0), (0.75, 0.75, 0.75))
        F.lathe(b, (x, y0 - 24, -3), [(4.4, 0), (4.4, 6.2), (0.01, 6.4)], wall, 20)
    for y in (y0 - 1.0, y0 - 23.5):
        F.rail(b, [(-45, y, 2.6), (45, y, 2.6)], M["yellow"], 1.2, 3.0, 0.08)
    for x, yy in ((-20, -150), (24, -240)):
        for s in (-1, 1):
            px_, py_ = s * 122.0, yy
            z = float(height(px_, py_))
            turn = over.tower((px_, py_, z), pi / 2 * 0.2 * s, 0.8)
            for k in (0, 2, 4):
                over.span((x + s * (6 + k), y0 + 4.5, 7.5), turn(tips[k]), 3.0, 0.11, 20)
    put(b.mesh("powerhouse", ()), "powerhouse")

    # roads along both rims down to the crest, a visitor centre, lamps
    b = Build()
    for s in (-1, 1):
        pts = [(s * 97, 0), (s * 138, -16), (s * 190, -10), (s * 260, -46), (s * 390, -70), (s * 700, -140), (s * 1400, -180)]
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            n = int(np.hypot(bx - ax, by - ay) / 4) + 2
            for t0, t1 in zip(np.linspace(0, 1, n)[:-1], np.linspace(0, 1, n)[1:]):
                p0 = np.array([ax + (bx - ax) * t0, ay + (by - ay) * t0])
                p1 = np.array([ax + (bx - ax) * t1, ay + (by - ay) * t1])
                d = (p1 - p0) / np.linalg.norm(p1 - p0); nrm = np.array([-d[1], d[0]]) * 5.0
                z0_ = max(CREST + 0.9, float(height(*p0)) + 0.5) if abs(p0[0]) > 100 else CREST + 0.9
                z1_ = max(CREST + 0.9, float(height(*p1)) + 0.5) if abs(p1[0]) > 100 else CREST + 0.9
                b.add([[*(p0 - nrm), z0_], [*(p0 + nrm), z0_], [*(p1 + nrm), z1_], [*(p1 - nrm), z1_]], [[0, 1, 2, 3]], M["asphalt"])
                b.add([[*(p0 - nrm), z0_ - 6], [*(p0 - nrm), z0_], [*(p1 - nrm), z1_], [*(p1 - nrm), z1_ - 6]], [[0, 1, 2, 3]], M["pad"])
    for x, y in ((150, -52), (168, -44)):
        z = max(CREST + 0.9, float(height(x, y)))
        b.box((x - 8, y - 5, z - 6), (x + 8, y + 5, z + 5), M["wall"])
        b.box((x - 8.6, y - 5.6, z + 5), (x + 8.6, y + 5.6, z + 5.8), M["coping"])
        for k in np.arange(-6.5, 6, 2.6):
            b.box((x + k, y - 5.2, z + 1), (x + k + 1.8, y - 5.0, z + 3.8), M["glass"])
    lot = float(np.median(height(*np.meshgrid(np.linspace(150, 215, 12), np.linspace(-100, -64, 8))))) + 0.6
    b.box((150, -100, lot - 14), (216, -64, lot), M["pad"])
    b.box((152, -98, lot), (214, -66, lot + 0.12), M["asphalt"])
    for k in range(17):
        b.box((154 + k * 3.6, -98, lot + 0.12), (154.15 + k * 3.6, -90, lot + 0.14), M["line"])
        if rng.random() < 0.75:
            put(meshes["cars"][rng.integers(len(meshes["cars"]))], "car", (155.8 + k * 3.6, -94 + rng.uniform(-0.5, 0.5), lot + 0.12), (0, 0, pi / 2))
    # the drive from the lot to the rim road
    drive = [(184.0, -64.0, lot + 0.1), (190.0, -40.0, max(CREST + 0.9, float(height(190, -40))) + 0.3), (190.0, -12.0, max(CREST + 0.9, float(height(190, -10))) + 0.5)]
    for (ax, ay, az), (cx, cy, cz) in zip(drive, drive[1:]):
        b.add([[ax - 4, ay, az], [ax + 4, ay, az], [cx + 4, cy, cz], [cx - 4, cy, cz]], [[0, 1, 2, 3]], M["asphalt"])
        for side in (-4, 4):
            b.add([[ax + side, ay, az - 8], [ax + side, ay, az], [cx + side, cy, cz], [cx + side, cy, cz - 8]], [[0, 1, 2, 3]], M["pad"])
    F.rail(b, [(150, -100, lot), (150, -64, lot), (160, -58, lot)], M["galv"], 1.2, 2.5, 0.07)
    for _ in range(26):
        x, y = rng.uniform(151, 212), rng.uniform(-86, -65)
        put(meshes["people"][rng.integers(len(meshes["people"]))], "person", (x, y, lot + 0.12), (0, 0, rng.uniform(0, tau)))
    for x in (156, 184, 212):
        put(meshes["pole"], "pole", (x, -66, lot), (0, 0, -pi / 2))
    put(b.mesh("rim", ()), "rim")
    return feet


def build():
    M = F.materials()
    M["conductor"] = pbr("conductor", (0.2, 0.2, 0.2), 0.42, metal=1.0)
    M["line"] = weathered("line-white", "#d8d2c0", rough=0.7, dusting=0.5)
    M["c_pale"] = weathered("pale-ring", "#d2c4a8", rough=0.85, dusting=0.3, streak=0.7)
    rng = np.random.default_rng(1936)
    meshes = dict(
        pole=F.light_pole(), xfmr=F.transformer(), rtu=F.roof_unit(),
        cars=[F.car("paint_white"), F.car("paint_silver", "sedan"), F.car("paint_blue"), F.car("paint_red", "sedan")],
        people=[F.person("vest_orange", 0.0), F.person("vest_yellow", 1.0), F.person("vest_orange", -0.8), F.person("vest_yellow", 0.0, 0.85)],
        creosote=[F.creosote(i) for i in range(1, 5)], brittle=[F.brittlebush(i) for i in range(1, 4)], tuft=[F.grass_tuft(i) for i in range(1, 4)],
        boulder=[F.boulder(i) for i in range(1, 8)],
    )
    meshes["pylon"], tips, segs = F.pylon()
    over = F.Overhead(meshes["pylon"], segs, M["conductor"])

    mat = canyon_mat()
    def axis(lo, a, b_, hi, fine, coarse, outer=30.0):
        return np.unique(np.concatenate([np.arange(lo, a - 400, outer), np.arange(a - 400, a, coarse), np.arange(a, b_, fine), np.arange(b_, b_ + 600, coarse), np.arange(b_ + 600, hi + outer, outer)]))
    xs = axis(-4200, -420, 420, 4200, 1.7, 5.0)
    xs = np.unique(np.concatenate([xs[(xs < -190) | (xs > 190)], np.arange(-190, 190.1, 0.75)]))
    ys = axis(-2800, -420, 720, 4800, 1.5, 5.0)
    X, Y = np.meshgrid(xs, ys)
    Z = height(X, Y)
    gy_, gx_ = np.gradient(Z, ys, xs)
    g = np.hypot(gx_, gy_)
    steep = smoothstep(0.75, 2.4, g) * (1 - np.exp(-((np.hypot(X, Y) / 130.0) ** 4)))
    # which way each face looks, smoothed, so that the rock's grain runs along the face and not down the picture
    ax_, ay_ = np.abs(gx_), np.abs(gy_)
    for _ in range(24):
        ax_[1:-1, 1:-1] = (ax_[:-2, 1:-1] + ax_[2:, 1:-1] + ax_[1:-1, :-2] + ax_[1:-1, 2:] + ax_[1:-1, 1:-1]) / 5
        ay_[1:-1, 1:-1] = (ay_[:-2, 1:-1] + ay_[2:, 1:-1] + ay_[1:-1, :-2] + ay_[1:-1, 2:] + ay_[1:-1, 1:-1]) / 5
    ew = ax_ / (ax_ + ay_ + 1e-6)

    def face(a, b, seed):
        return ew * (fbm(Y / a, Z / b, 4, seed) - 0.5) + (1 - ew) * (fbm(X / a, Z / b, 4, seed + 7) - 0.5)

    warp = 2.2 * fbm(X / 90, Y / 90, 3, 53)
    push = steep * (face(15.0, 19.0, 51) * 9.0 + face(5.0, 6.5, 61) * 3.2 + face(2.2, 2.6, 71) * 0.9
                    + (vnoise(Z / 3.6 + warp, np.full(X.shape, 0.5), 54) - 0.5) * 3.2 + (vnoise(Z / 11.0 + warp, np.full(X.shape, 0.5), 55) - 0.5) * 3.6)
    Xd, Yd = X - gx_ / (g + 1e-6) * push, Y - gy_ / (g + 1e-6) * push
    bb = Build(); bb.grid(np.stack([Xd, Yd, Z], -1), mat)
    me = bb.mesh("canyon", ())
    smooth_all(me)
    me.set_sharp_from_angle(angle=radians(48))
    put(me, "canyon")

    lake = water_mat("lake", "#0f3a44", "#3f8a80")
    river = water_mat("river", "#123b38", "#4d8a78", 0.06, 0.09, 1.0)
    water("lake", np.arange(-1500, 1500, 3.0), np.arange(-8, 3600, 3.0), LEVEL, height, lake, 1.0,
          lambda x, y: np.where(np.abs(x) < 104, np.hypot(x, y - ARC_C) > ARC_R - 4.0, y > 4.0))
    water("river", np.arange(-400, 400, 3.0), np.arange(-2600, 12, 3.0), 0.4, height, river, 0.0,
          lambda x, y: (y < -100) | np.where(np.abs(x) < 104, np.hypot(x, y - ARC_C) < down_r(0.4) + 3.0, y < -40))
    feet = dam(meshes, rng, over, tips)
    over.done()

    def draw(n, cx, cy, rx, ry, lo=LEVEL + 14):
        x, y = rng.uniform(cx - rx, cx + rx, n), rng.uniform(cy - ry, cy + ry, n)
        z = height(x, y)
        flat = (np.abs(height(x + 2, y) - z) < 1.4) & (np.abs(height(x, y + 2) - z) < 1.4)
        keep = flat & (z > lo) & ~((np.abs(x) < 120) & (y > -70) & (y < 30))
        return np.stack([x[keep], y[keep], z[keep]], 1)

    F.scatter(meshes["creosote"], draw(9000, 0, 100, 700, 700), lambda r: r.uniform(1.0, 2.0), rng, 0.05, "creosote")
    F.scatter(meshes["brittle"], draw(6000, 0, 60, 520, 500), lambda r: r.uniform(0.8, 1.8), rng, 0.06, "brittle")
    F.scatter(meshes["tuft"], draw(9000, 100, -60, 320, 300), lambda r: r.uniform(1.0, 2.4), rng, 0.05, "tuft")
    F.scatter(meshes["boulder"], draw(7000, 0, 150, 700, 750, LEVEL + 3), lambda r: min(7.0, 0.5 / r.random() ** 0.65), rng, 0.35, "rock", 0.3)
    F.scatter(meshes["boulder"], draw(5000, 0, -350, 200, 320, 0.0), lambda r: min(4.0, 0.45 / r.random() ** 0.6), rng, 0.35, "rock", 0.3)

    def brink(n, lo=LEVEL + 20):
        """the broken edge of the rim, where the walls begin"""
        x, y = rng.uniform(-650, 650, n), rng.uniform(-420, 900, n)
        u = open_u(x, y)
        keep = (u > 1.35) & (u < 2.1) & ~((np.abs(x) < 130) & (y > -80) & (y < 30))
        x, y = x[keep], y[keep]
        z = height(x, y)
        keep = (z > lo) & (np.abs(height(x + 2, y) - z) < 1.6) & (np.abs(height(x, y + 2) - z) < 1.6)
        return np.stack([x[keep], y[keep], z[keep]], 1)

    F.scatter(meshes["boulder"], brink(9000), lambda r: min(9.0, 0.7 / r.random() ** 0.62), rng, 0.25, "rock", 0.35)

    def slide(n):
        x, y = rng.uniform(-150, 150, n), -rng.uniform(40, 1500, n) * rng.uniform(0.3, 1.0, n)
        u = open_u(x, y)
        keep = (u > 0.68) & (u < 1.12) & (y < -40)
        x, y = x[keep], y[keep]
        return np.stack([x, y, height(x, y)], 1)

    F.scatter(meshes["boulder"], slide(9000), lambda r: min(5.5, 0.55 / r.random() ** 0.6), rng, 0.4, "rock", 0.25)

    def near_rim(n, cx, cy, rx, ry):
        x, y = cx + rng.normal(0, rx, n), cy + rng.normal(0, ry, n)
        z = height(x, y)
        keep = (z > LEVEL + 14) & (np.abs(height(x + 2, y) - z) < 1.6) & (np.abs(height(x, y + 2) - z) < 1.6)
        keep &= ~((x > 146) & (x < 220) & (y > -104) & (y < -60)) & ~((np.abs(x) < 122) & (y > -40) & (y < 12))
        return np.stack([x[keep], y[keep], z[keep]], 1)

    for cx, cy, rx, ry in ((165, -130, 50, 55), (175, 10, 45, 50)):
        F.scatter(meshes["brittle"], near_rim(900, cx, cy, rx, ry), lambda r: r.uniform(0.6, 1.5), rng, 0.08, "brittle")
        F.scatter(meshes["creosote"], near_rim(500, cx, cy, rx, ry), lambda r: r.uniform(0.7, 1.5), rng, 0.06, "creosote")
        F.scatter(meshes["tuft"], near_rim(2400, cx, cy, rx, ry), lambda r: r.uniform(0.8, 2.0), rng, 0.05, "tuft")
        F.scatter(meshes["boulder"], near_rim(1400, cx, cy, rx, ry), lambda r: min(2.6, 0.16 / r.random() ** 0.66), rng, 0.4, "rock", 0.3)

    land.ranges([
        (-2600, 5200, 1400, 520, 20, 330), (1800, 6100, 1700, 640, -14, 390), (4200, 3600, 1100, 500, -62, 260),
        (-4600, 2600, 1100, 560, 58, 300), (300, 7800, 2400, 800, 4, 520),
    ], x=(-7000, 7000), y=(3300, 9000), dx=22.0, seed=23, mat=land.mountain_mat("far", "#8a5540", "#a5714f", "#5a3a30", "#b98d66"))

    sky(27.0, 207, strength=0.09, aerosol=1.9, air=1.0, ozone=2.0, sun_energy=5.4, sun_color=(1.0, 0.8, 0.57), sun_angle=0.55)
    land.clouds(0.95, seed=11.3, lit=(2.4, 1.95, 1.7))
    haze((-6000, -3000, -10), (6000, 10000, 700), 0.00007, (0.9, 0.79, 0.66), 0.6)
    sun = [sin(radians(207)) * cos(radians(27)), sin(radians(27)), -cos(radians(207)) * cos(radians(27))]
    spray = [[round(x, 2), z, round(-y, 2), 1.0] for x, y, z in feet]
    # where the lake evaporates, in the browser's axes: open water above the dam, in random order
    r = np.random.default_rng(5)
    x, y = r.uniform(-340, 340, 6000), r.uniform(20, 1100, 6000) ** 1.0
    wet = height(x, y) < LEVEL - 6
    lake = [[round(float(a), 1), LEVEL, round(float(-b), 1)] for a, b in zip(x[wet][:360], y[wet][:360])]
    xs = -np.linspace(30, 420, 800)
    zs = height(xs, np.full(xs.shape, 270.0))
    i = int(np.argmax(zs > LEVEL + 5.0))
    marks = {"dam": [0, CREST + 2, -26], "gates": [-59, CREST - 6, -6], "lake": [-30, LEVEL, -330], "power": [0, 18, 72], "ring": [round(float(xs[i]), 1), round(float(zs[i]), 1), -270]}
    return {"sun": sun, "lines": over.data(), "marks": marks, "emitters": {"steam": [], "stack": [], "devil": [], "spray": spray, "lake": lake}}


SHOTS = {
    "dam": dict(pan=6, exposure=0.25, near=10, far=9000, n=6, most=22, holes=0.012, keys=[
        (0.0, (34, -430, 50), (-6, -20, 66), 36.0),
        (0.2, (28, -340, 70), (-8, -10, 72), 33.0),
        (0.4, (52, -305, 190), (-18, 70, 72), 31.0),
        (0.6, (74, -268, 315), (-28, 190, 60), 31.0),
        (0.8, (66, -288, 440), (-24, 300, 48), 31.5),
        (1.0, (56, -345, 565), (-20, 360, 40), 32.0),
    ]),
}

if __name__ == "__main__":
    run(sys.argv[1:], build, SHOTS, "canyon")
