"""The things that fill a desert campus, each built once and placed many times: towers, coolers, transformers, pylons,
tanks, generators, vehicles, people, plants and rocks."""
import bmesh
import bpy
import numpy as np
from math import cos, pi, radians, sin, sqrt, tau
from mathutils import Matrix, Vector, noise as mnoise
from lib import *

M = {}


def fabric(name, color, rough=0.85, fold=1.0):
    m = Net(name)
    co = m.obj()
    wr = m.noise(10.0, m.n("VectorMath", {0: co, 1: (1.0, 1.0, 2.6)}, operation="MULTIPLY").outputs[0], 5, 0.6, 1.6)
    fine = m.noise(120.0, co, 2, 0.6)
    base = srgb(color)
    c = m.mix(m.span(wr, 0.38, 0.66), tuple(x * 0.78 for x in base), tuple(min(1, x * 1.12) for x in base))
    h = m.math("ADD", m.math("MULTIPLY", wr, fold), m.math("MULTIPLY", fine, 0.06))
    return m.done(c, rough, m.bump(h, 0.035, 0.85), 0.22)


def chainlink():
    m = Net("chain-link")
    px, py, pz = m.xyz(m.world())
    u = m.math("ADD", px, py)
    a = m.math("PINGPONG", m.math("ADD", u, pz), 0.05)
    b = m.math("PINGPONG", m.math("SUBTRACT", u, pz), 0.05)
    line = m.math("MAXIMUM", m.span(a, 0.0, 0.007, 1.0, 0.0), m.span(b, 0.0, 0.007, 1.0, 0.0))
    return m.done((0.33, 0.33, 0.32), 0.42, None, 0.4, **{"Alpha": line, "Metallic": 1.0})


def cactus():
    m = Net("cactus")
    pos = m.world()
    n = m.noise(3.0, pos, 6, 0.7)
    c = m.mix(m.span(n, 0.4, 0.62), srgb("#54603a"), srgb("#7b8056"))
    c = m.mix(m.span(m.noise(26.0, pos, 2, 0.6), 0.58, 0.66, 0.0, 0.6), c, srgb("#c9b98a"))
    ao = m.n("AmbientOcclusion", {"Distance": 0.12}, samples=6).outputs["AO"]
    c = m.mix(m.span(ao, 0.45, 0.95, 0.7, 0.0), c, srgb("#23261a"))
    c = m.mix(m.span(m.noise(0.9, pos, 4, 0.7), 0.5, 0.68, 0.0, 0.55), c, srgb("#8d7a55"))
    return m.done(c, 0.68, m.bump(n, 0.03, 0.8), 0.25)


def scaled_louvre():
    """louvres of a wet tower: crusted with white scale where the water splashes, dark and damp elsewhere"""
    m = Net("louvre-scaled")
    pos = m.n("NewGeometry").outputs["Position"]
    px, py, pz = m.xyz(pos)
    big, mid = m.noise(0.35, pos, 6, 0.65), m.noise(2.2, pos, 7, 0.7)
    c = m.mix(m.span(big, 0.4, 0.62), srgb("#7f786d"), srgb("#656056"))
    crust = m.math("MULTIPLY", m.span(m.math("ADD", big, m.math("MULTIPLY", mid, 0.45)), 0.74, 0.86), m.span(pz, 1.0, 4.4, 1.0, 0.2))
    c = m.mix(m.math("MULTIPLY", crust, 0.75), c, srgb("#cfc9ba"))
    c = m.mix(m.span(pz, 0.9, 1.7, 0.75, 0.0), c, srgb("#3f3c31"))
    r = m.math("ADD", 0.34, m.math("MULTIPLY", crust, 0.45))
    b = m.n("Bevel", samples=4); b.inputs["Radius"].default_value = 0.02
    return m.done(c, r, m.bump(mid, 0.012, 0.6, b.outputs[0]), 0.45, **{"Metallic": 0.2})


def materials():
    M.update(
        wall=concrete_panel("wall", "#c2b59f", joints=7.6),
        wall2=concrete_panel("wall-dark", "#918574", joints=7.6, dust="#a98b68"),
        plinth=weathered("plinth", "#746a5e", rough=0.85, dusting=0.9),
        roof=weathered("roof", "#d2cdc0", rough=0.62, dusting=0.42, grime=0.55, streak=0.0, scale=0.45),
        coping=weathered("coping", "#9a978f", rough=0.32, metal=0.85, dusting=0.45),
        galv=weathered("galv", "#a7acad", rough=0.34, metal=0.9, dusting=0.28, grime=0.35),
        white=weathered("white", "#e0dcd2", rough=0.38, dusting=0.42),
        tank=weathered("tank", "#e7e2d4", rough=0.32, dusting=0.42, streak=0.6, scale=0.45),
        dark=weathered("dark", "#36383b", rough=0.45, metal=0.35, dusting=0.45),
        louvre=weathered("louvre", "#8b857a", rough=0.48, metal=0.35, dusting=0.5),
        fill=pbr("fill", (0.012, 0.012, 0.012), 0.9),
        blue=weathered("pipe-blue", "#426a88", rough=0.36, dusting=0.45, coat=0.25, streak=0.6, grime=0.6, rust=0.18),
        green=weathered("pipe-green", "#61765a", rough=0.4, dusting=0.45, coat=0.15, streak=0.6, grime=0.6, rust=0.22),
        flange=weathered("flange", "#4a4540", rough=0.5, metal=0.5, dusting=0.4, rust=0.75),
        stack=weathered("stack", "#d6d1c4", rough=0.55, dusting=0.45, streak=0.8, grime=0.7),
        silver=weathered("pipe-silver", "#bbbdbc", rough=0.26, metal=0.9, dusting=0.34),
        red=weathered("red", "#9d3626", rough=0.4, dusting=0.45),
        yellow=weathered("yellow", "#cf9a20", rough=0.4, dusting=0.4),
        porcelain=pbr("porcelain", srgb("#5b2c1c"), 0.12, coat=0.6),
        alum=pbr("aluminium", (0.66, 0.66, 0.64), 0.3, metal=1.0),
        rubber=pbr("rubber", (0.011, 0.01, 0.009), 0.85),
        pad=concrete_panel("pad", "#ab9e89", joints=5.0),
        asphalt=asphalt(),
        line=weathered("line-white", "#ddd8c6", rough=0.7, dusting=0.6),
        yline=weathered("line-yellow", "#cf9b2b", rough=0.7, dusting=0.55),
        gravel=gravel("gravel", "#91877a"),
        sand=sand(),
        glass=glass_dark(),
        chain=chainlink(),
        creosote=leaf("creosote", "#37422a", "#666c3c"),
        brittle=leaf("brittlebush", "#737c5b", "#aeae87"),
        paloverde=leaf("paloverde", "#5b6a30", "#949b4a"),
        drygrass=leaf("dry-grass", "#a08a5a", "#cbb47c"),
        bark=pbr("bark", srgb("#5c5036"), 0.85),
        greenbark=pbr("green-bark", srgb("#6f7642"), 0.7),
        cactus=cactus(),
        boulder=rock("boulder", "#9f7c59", "#bb9671", "#755a44", strata=0.9),
        mountain=rock("mountain", "#8c6b55", "#ab8968", "#6b5043", strata=0.028),
        paint_white=pbr("car-white", (0.78, 0.77, 0.74), 0.28, coat=0.8),
        paint_silver=pbr("car-silver", (0.46, 0.47, 0.48), 0.3, metal=0.85, coat=0.8),
        paint_blue=pbr("car-blue", srgb("#1f3a5c"), 0.3, coat=0.9),
        paint_red=pbr("car-red", srgb("#8a2318"), 0.3, coat=0.9),
        paint_black=pbr("car-black", (0.018, 0.018, 0.02), 0.25, coat=0.9),
        lamp=pbr("lamp", (0.85, 0.82, 0.72), 0.15),
        louvre_wet=scaled_louvre(),
        wood=weathered("wood", "#94744e", rough=0.85, dusting=0.45),
        vest_orange=fabric("vest-orange", "#e2641a", 0.7, 0.7),
        vest_yellow=fabric("vest-yellow", "#cbd22c", 0.7, 0.7),
        denim=fabric("denim", "#2f3d55"),
        cloth=fabric("cloth", "#57534b"),
        leather=pbr("leather", srgb("#4a3120"), 0.55, bev=0.006),
        tablet=pbr("tablet", (0.02, 0.022, 0.025), 0.25, coat=0.5, bev=0.004),
        screen=emissive("tablet-screen", (0.45, 0.75, 1.0), 1.4),
        stripe=pbr("stripe", (0.75, 0.76, 0.74), 0.22, metal=0.6),
        glove=pbr("glove", srgb("#8b7a55"), 0.9),
        skin=pbr("skin", srgb("#97664a"), 0.55),
        hair=pbr("hair", srgb("#1d1712"), 0.6),
        helmet=pbr("helmet", (0.82, 0.8, 0.74), 0.3, coat=0.5),
    )
    return M


def baked(me, width=0.05, seg=2, angle=40):
    """apply a bevel into the mesh so that every copy shares it"""
    o = bpy.data.objects.new("t", me)
    bpy.context.scene.collection.objects.link(o)
    bevel(o, width, seg, angle)
    dg = bpy.context.evaluated_depsgraph_get()
    new = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    bpy.data.objects.remove(o)
    return new


def lathe(b, at, prof, mat, k=24):
    a = np.linspace(0, tau, k + 1)
    p = np.asarray(prof, float)
    V = np.stack([at[0] + p[:, 0][:, None] * np.cos(a), at[1] + p[:, 0][:, None] * np.sin(a), at[2] + np.broadcast_to(p[:, 1][:, None], (len(p), k + 1))], -1)
    b.grid(V, mat, flip=False)


def rod(b, p, q, r, mat, k=5):
    b.tube(p, q, r, r, mat, k)


def path(b, pts, r, mat, k=8, bend=None, weld=False):
    """a pipe or cable through these points: corners bent on a long radius, the whole swept as one skin"""
    pts = [np.asarray(p, float) for p in pts]
    pts = [pts[0]] + [q for p, q in zip(pts, pts[1:]) if np.linalg.norm(q - p) > 1e-4]
    if len(pts) < 2:
        return
    R = bend or r * 2.4
    out = [pts[0]]
    beads = []
    for a, c, d in zip(pts, pts[1:], pts[2:]):
        u, v = a - c, d - c
        lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        u, v = u / lu, v / lv
        ang = float(np.arccos(np.clip(np.dot(u, v), -1, 1)))
        if ang > pi - 0.2 or ang < 0.05:
            out.append(c)
            continue
        t = min(R / np.tan(ang / 2), lu * 0.45, lv * 0.45)
        p0, p2 = c + u * t, c + v * t
        beads += [(p0, u), (p2, v)]
        out += [(1 - q) ** 2 * p0 + 2 * (1 - q) * q * c + q ** 2 * p2 for q in np.linspace(0, 1, 9)]
    out.append(pts[-1])
    P = np.array(out)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12
    a = np.cross(T[0], [0, 0, 1] if abs(T[0][2]) < 0.9 else [1, 0, 0])
    ang = np.linspace(0, tau, max(k, 5) + 1)
    rings = []
    for p, t in zip(P, T):
        a = a - t * np.dot(a, t)
        a /= np.linalg.norm(a) + 1e-12
        c = np.cross(t, a)
        rings.append(p + r * (np.cos(ang)[:, None] * a + np.sin(ang)[:, None] * c))
    b.grid(np.array(rings), mat)
    if weld:
        for c_, d_ in beads:
            b.tube(tuple(c_ - d_ * r * 0.13), tuple(c_ + d_ * r * 0.13), r * 1.06, r * 1.06, mat, max(k, 8))
    n = len(ang) - 1
    for ring, p, flip in ((rings[0], P[0], True), (rings[-1], P[-1], False)):
        tri = np.array([[i, (i + 1) % n, n] for i in range(n)])
        b.add(np.vstack([ring[:n], p]), tri[:, ::-1] if flip else tri, mat)


def sheds(b, at, h, r, mat, n=9, k=12):
    """a porcelain insulator: a core with skirts"""
    prof = [(r * 0.45, 0)]
    for i in range(n):
        z = h * (i + 0.15) / n
        prof += [(r * 0.45, z), (r, z + h / n * 0.22), (r * 0.62, z + h / n * 0.46)]
    prof += [(r * 0.45, h), (0.001, h)]
    lathe(b, at, prof, mat, k)


def rail(b, pts, mat, h=1.1, every=1.8, r=0.025):
    for p, q in zip(pts, pts[1:]):
        p, q = np.asarray(p, float), np.asarray(q, float)
        n = max(1, int(np.linalg.norm(q - p) / every))
        for i in range(n + 1):
            s = p + (q - p) * i / n
            rod(b, s, s + [0, 0, h], r, mat, 4)
        for z in (h, h * 0.55):
            rod(b, p + [0, 0, z], q + [0, 0, z], r, mat, 4)


def ladder(b, at, h, face, mat):
    x, y, z = at
    dx, dy = (0.25, 0) if face == "y" else (0, 0.25)
    for s in (-1, 1):
        rod(b, (x + s * dx, y + s * dy, z), (x + s * dx, y + s * dy, z + h), 0.03, mat, 4)
    for i in range(int(h / 0.3)):
        rod(b, (x - dx, y - dy, z + 0.3 * i + 0.2), (x + dx, y + dy, z + 0.3 * i + 0.2), 0.015, mat, 4)


# ------------------------------------------------------------------ cooling
def fan_rotor(b, at, r, mat, blades=7, tilt=0.14):
    x, y, z = at
    lathe(b, at, [(0.001, -0.12), (r * 0.16, -0.1), (r * 0.16, 0.08), (0.001, 0.16)], mat, 10)
    for i in range(blades):
        a = tau * i / blades
        ca, sa = cos(a), sin(a)
        v = []
        for u, w, dz in ((0.14, -0.05, -tilt * r * 0.3), (0.95, -0.14, -tilt * r * 0.3), (0.95, 0.14, tilt * r * 0.3), (0.14, 0.07, tilt * r * 0.2)):
            v.append((x + r * (u * ca - w * sa), y + r * (u * sa + w * ca), z + dz))
        b.add(v, [[0, 1, 2, 3]], mat)


def tower_cell():
    """one cell of a wet cooling tower, 9 m square: basin, louvred walls, deck, the fan stack"""
    b = Build()
    h = 4.6
    b.box((-4.6, -4.6, 0), (4.6, 4.6, 1.0), M["pad"])
    b.box((-3.9, -3.9, 1.0), (3.9, 3.9, h), M["fill"])
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.box((sx * 4.25 - 0.16, sy * 4.25 - 0.16, 1.0), (sx * 4.25 + 0.16, sy * 4.25 + 0.16, h + 0.35), M["galv"])
    for side in range(4):
        c, s = cos(side * pi / 2), sin(side * pi / 2)
        rot = lambda u, v, z: (u * c - v * s, u * s + v * c, z)
        for i in range(12):
            z = 1.25 + i * 0.27
            v = [rot(-4.1, -4.34, z), rot(4.1, -4.34, z), rot(4.1, -4.02, z + 0.22), rot(-4.1, -4.02, z + 0.22)]
            b.add(v, [[0, 1, 2, 3]], M["louvre_wet"])
        for u in (-1.37, 1.37):
            rod(b, rot(u, -4.36, 1.0), rot(u, -4.36, h), 0.06, M["galv"])
    b.box((-4.5, -4.5, h), (4.5, 4.5, h + 0.35), M["galv"])
    z = h + 0.35
    lathe(b, (0, 0, z), [(3.55, 0), (3.34, 0.25), (3.22, 1.1), (3.3, 2.05), (3.44, 2.2), (3.3, 2.24), (3.12, 2.05), (3.06, 0.3)], M["stack"], 40)
    lathe(b, (0, 0, z), [(0.001, 0.22), (3.06, 0.22)], M["fill"], 40)
    for zz, rr in ((0.02, 3.55), (1.08, 3.23), (2.18, 3.44)):
        lathe(b, (0, 0, z + zz), [(rr - 0.02, -0.05), (rr + 0.07, -0.02), (rr + 0.07, 0.02), (rr - 0.02, 0.05)], M["stack"], 40)
    for k in range(14):
        t = tau * (k + 0.3) / 14
        ct, st = cos(t), sin(t)
        for (r0, z0), (r1, z1) in zip(((3.55, 0.0), (3.34, 0.25), (3.22, 1.1), (3.3, 2.05)), ((3.34, 0.25), (3.22, 1.1), (3.3, 2.05), (3.44, 2.2))):
            rod(b, (ct * r0, st * r0, z + z0), (ct * r1, st * r1, z + z1), 0.035, M["stack"], 4)
    fan_rotor(b, (0, 0, z + 1.5), 3.0, M["alum"], 8)
    rod(b, (-3.1, 0, z + 1.95), (3.1, 0, z + 1.95), 0.05, M["galv"])
    rod(b, (0, -3.1, z + 1.95), (0, 3.1, z + 1.95), 0.05, M["galv"])
    rail(b, [(-4.4, -4.4, z), (4.4, -4.4, z), (4.4, 4.4, z), (-4.4, 4.4, z), (-4.4, -4.4, z)], M["yellow"])
    b.box((2.6, -4.2, z), (4.0, -3.2, z + 0.8), M["dark"])
    ladder(b, (4.75, -2.0, 0), h + 1.4, "x", M["galv"])
    return baked(b.mesh("tower-cell", (M["white"],)), 0.04, 1)


def dry_cooler():
    """a V-coil dry cooler, 11 m long, six fans on its back"""
    b = Build()
    L, W = 11.0, 2.4
    for x in np.linspace(-L / 2 + 0.2, L / 2 - 0.2, 5):
        for y in (-W / 2 + 0.1, W / 2 - 0.1):
            b.box((x - 0.07, y - 0.07, 0), (x + 0.07, y + 0.07, 0.9), M["galv"])
    b.box((-L / 2, -W / 2, 0.82), (L / 2, W / 2, 0.95), M["galv"])
    for s in (-1, 1):
        v = [(-L / 2 + 0.1, s * 0.25, 1.0), (L / 2 - 0.1, s * 0.25, 1.0), (L / 2 - 0.1, s * 1.12, 2.12), (-L / 2 + 0.1, s * 1.12, 2.12)]
        b.add(v, [[0, 1, 2, 3]], M["dark"])
        for i in range(56):
            x = -L / 2 + 0.2 + i * (L - 0.4) / 55
            rod(b, (x, s * 0.27, 1.01), (x, s * 1.14, 2.13), 0.012, M["louvre"], 3)
    for x in (-L / 2, L / 2):
        b.add([(x, -0.25, 0.95), (x, 0.25, 0.95), (x, 1.18, 2.15), (x, -1.18, 2.15)], [[0, 1, 2, 3]], M["white"])
    b.box((-L / 2, -1.2, 2.12), (L / 2, 1.2, 2.28), M["white"])
    for i in range(6):
        x = -L / 2 + 0.92 + i * 1.83
        lathe(b, (x, 0, 2.28), [(0.86, 0), (0.8, 0.42), (0.86, 0.46), (0.76, 0.46), (0.76, 0.02)], M["white"], 24)
        lathe(b, (x, 0, 2.28), [(0.001, 0.03), (0.76, 0.03)], M["fill"], 24)
        fan_rotor(b, (x, 0, 2.52), 0.74, M["dark"], 7, 0.2)
        for r in (0.3, 0.55, 0.76):
            a = np.linspace(0, tau, 25)
            path(b, [(x + r * cos(t), r * sin(t), 2.76) for t in a[::2]], 0.012, M["galv"], 3)
    return baked(b.mesh("dry-cooler", ()), 0.02, 1)


def roof_unit():
    b = Build()
    b.box((-2.4, -1.3, 0.25), (2.4, 1.3, 2.0), M["white"])
    b.box((-2.5, -1.4, 0), (2.5, 1.4, 0.25), M["dark"])
    for i in range(9):
        z = 0.5 + i * 0.14
        b.box((-2.2, -1.36, z), (-0.2, -1.3, z + 0.06), M["louvre"])
    for x in (0.6, 1.75):
        lathe(b, (x, 0, 2.0), [(0.52, 0), (0.5, 0.2), (0.44, 0.2), (0.44, 0.02)], M["galv"], 20)
        lathe(b, (x, 0, 2.0), [(0.001, 0.02), (0.44, 0.02)], M["fill"], 20)
    return baked(b.mesh("roof-unit", ()), 0.05, 2)


# ------------------------------------------------------------------ power
def transformer():
    b = Build()
    b.box((-3.8, -2.6, 0), (3.8, 2.6, 0.35), M["pad"])
    b.box((-2.6, -1.3, 0.35), (2.6, 1.3, 3.5), M["galv"])
    b.box((-2.75, -1.42, 3.5), (2.75, 1.42, 3.66), M["galv"])
    for s in (-1, 1):
        for i in range(15):
            x = -2.2 + i * 0.31
            b.box((x, s * 1.55 - 0.42, 0.9), (x + 0.07, s * 1.55 + 0.42, 3.1), M["galv"])
        for z in (1.0, 3.0):
            rod(b, (-2.3, s * 1.45, z), (2.3, s * 1.45, z), 0.09, M["galv"])
    for i in range(3):
        x = -1.6 + i * 1.6
        sheds(b, (x, -0.45, 3.66), 2.1, 0.27, M["porcelain"], 11)
        rod(b, (x, -0.45, 5.76), (x, -0.45, 6.15), 0.05, M["alum"])
        sheds(b, (x, 0.75, 3.66), 0.85, 0.17, M["porcelain"], 5)
    for x in (-1.8, 1.8):
        rod(b, (x, 1.1, 3.5), (x, 1.1, 4.6), 0.07, M["galv"])
    b.tube((-2.2, 1.1, 4.85), (2.2, 1.1, 4.85), 0.48, 0.48, M["galv"], 20)
    b.box((2.6, -0.8, 0.6), (3.2, 0.8, 2.2), M["white"])
    return baked(b.mesh("transformer", (M["porcelain"],)), 0.04, 2)


def breaker():
    b = Build()
    for x in (-1.6, 0, 1.6):
        b.box((x - 0.4, -0.4, 0), (x + 0.4, 0.4, 0.25), M["pad"])
        for s in (-1, 1):
            rod(b, (x + s * 0.25, 0, 0.25), (x + s * 0.25, 0, 2.3), 0.07, M["galv"])
        b.box((x - 0.4, -0.3, 2.3), (x + 0.4, 0.3, 2.5), M["galv"])
        sheds(b, (x, 0, 2.5), 1.5, 0.2, M["porcelain"], 9)
        b.tube((x - 0.45, 0, 4.15), (x + 0.45, 0, 4.15), 0.17, 0.17, M["alum"], 12)
    return b.mesh("breaker", (M["porcelain"], M["alum"]))


def post_insulator():
    b = Build()
    rod(b, (0, 0, 0), (0, 0, 2.8), 0.09, M["galv"], 8)
    sheds(b, (0, 0, 2.8), 1.4, 0.16, M["porcelain"], 9)
    return b.mesh("post", (M["porcelain"],))


def lattice_beam(b, p, q, w, mat, step=2.0, r=0.05):
    """a square truss between two points"""
    p, q = np.asarray(p, float), np.asarray(q, float)
    d = q - p; L = np.linalg.norm(d); d /= L
    a = np.cross(d, [0, 0, 1] if abs(d[2]) < 0.9 else [1, 0, 0]); a /= np.linalg.norm(a); c = np.cross(d, a)
    off = [a * w / 2 + c * w / 2, -a * w / 2 + c * w / 2, -a * w / 2 - c * w / 2, a * w / 2 - c * w / 2]
    for o in off:
        rod(b, p + o, q + o, r, mat, 4)
    n = max(2, int(L / step))
    for i in range(n):
        s0, s1 = p + d * L * i / n, p + d * L * (i + 1) / n
        for k in range(4):
            o0, o1 = off[k], off[(k + 1) % 4]
            a0, a1 = (o0, o1) if i % 2 == 0 else (o1, o0)
            rod(b, s0 + a0, s1 + a1, r * 0.6, mat, 3)
            rod(b, s0 + o0, s0 + o1, r * 0.6, mat, 3)


def pylon():
    """a transmission tower, arms along x, the line running along y. returns mesh and the points wires hang from"""
    b = Build()
    segs = []

    def rod(b_, p, q, r, mat, k=5):
        b_.tube(p, q, r, r, mat, k)
        segs.append((tuple(float(v) for v in p), tuple(float(v) for v in q), r, 0.0))

    half = lambda z: 4.8 - 3.6 * min(z, 30.0) / 30.0
    levels = [0, 7.5, 14, 19.5, 24, 27.5, 30, 33.5, 37, 40.5, 44]
    for z0, z1 in zip(levels, levels[1:]):
        h0, h1 = half(z0), half(z1)
        c0 = [(-h0, -h0, z0), (h0, -h0, z0), (h0, h0, z0), (-h0, h0, z0)]
        c1 = [(-h1, -h1, z1), (h1, -h1, z1), (h1, h1, z1), (-h1, h1, z1)]
        for k in range(4):
            rod(b, c0[k], c1[k], 0.11 if z0 < 30 else 0.08, M["galv"], 4)
            rod(b, c0[k], c1[(k + 1) % 4], 0.045, M["galv"], 3)
            rod(b, c0[(k + 1) % 4], c1[k], 0.045, M["galv"], 3)
            rod(b, c1[k], c1[(k + 1) % 4], 0.045, M["galv"], 3)
    tips = []
    for z, L in ((31.0, 9.5), (36.5, 8.5), (42.0, 7.5)):
        for s in (-1, 1):
            h = half(z)
            tip = (s * L, 0, z)
            for y in (-h, h):
                rod(b, (s * h, y, z), tip, 0.07, M["galv"], 4)
                rod(b, (s * h, y, z + 2.0), tip, 0.05, M["galv"], 3)
            rod(b, (s * h, -h, z), (s * h, h, z), 0.05, M["galv"], 3)
            for i in (0.33, 0.66):
                rod(b, (s * (h + (L - h) * i), -h * (1 - i), z), (s * (h + (L - h) * i), h * (1 - i), z), 0.03, M["galv"], 3)
            for k in range(14):
                lathe(b, (s * L, 0, z - 0.2 * k - 0.25), [(0.05, 0), (0.17, 0.05), (0.05, 0.1)], M["porcelain"], 8)
            segs.append(((s * L, 0.0, z - 3.05), (s * L, 0.0, float(z)), 0.13, 1.0))
            tips.append((s * L, 0, z - 3.05))
    for k in range(4):
        h = half(44)
        rod(b, [(-h, -h, 44), (h, -h, 44), (h, h, 44), (-h, h, 44)][k], (0, 0, 48), 0.06, M["galv"], 3)
    tips.append((0, 0, 48))
    for sx in (-4.8, 4.8):
        for sy in (-4.8, 4.8):
            b.box((sx - 0.5, sy - 0.5, -0.6), (sx + 0.5, sy + 0.5, 0.4), M["pad"])
    return b.mesh("pylon", ()), tips, segs


def catch(fn):
    """run a builder, remembering every rod it lays, so that the browser can draw them itself"""
    global rod
    segs, keep = [], rod

    def log(b, p, q, r, mat, k=5):
        keep(b, p, q, r, mat, k)
        segs.append((tuple(float(v) for v in p), tuple(float(v) for v in q), r))

    rod = log
    try:
        fn()
    finally:
        rod = keep
    return segs


class Overhead:
    """pylons, conductors and other thin steel: hidden from the camera here (they still cast shadows) and listed for the
    browser, which draws them as lines that never break up. tint: 0 steel, 1 porcelain, 2 yellow paint"""

    def __init__(self, mesh, segs, mat):
        self.mesh, self.segs, self.mat = mesh, segs, mat
        self.wires, self.live = Build(), []

    def tower(self, at, yaw, scale=1.0):
        o = put(self.mesh, "pylon", at, (0, 0, yaw), (scale,) * 3)
        o.visible_camera = False
        c, s = cos(yaw), sin(yaw)
        turn = lambda v: (at[0] + scale * (c * v[0] - s * v[1]), at[1] + scale * (s * v[0] + c * v[1]), at[2] + scale * v[2])
        self.live += [(turn(a), turn(b), r * scale, t) for a, b, r, t in self.segs]
        return turn

    def span(self, a, c, sag, r, n=26):
        a, c = np.asarray(a, float), np.asarray(c, float)
        wires(self.wires, a, c, sag, r, self.mat, n)
        pts = [a + (c - a) * t + np.array([0, 0, -4 * sag * t * (1 - t)]) for t in np.linspace(0, 1, 17)]
        self.live += [(tuple(p), tuple(q), r, 0.0) for p, q in zip(pts, pts[1:])]

    def steel(self, fn, tint):
        """whatever fn lays into its own mesh, drawn by the browser"""
        b = Build()
        self.live += [(p, q, r, tint) for p, q, r in catch(lambda: fn(b))]
        put(b.mesh("steel", ()), "steel").visible_camera = False

    def done(self):
        put(self.wires.mesh("conductors", ()), "conductors").visible_camera = False

    def data(self):
        """in the browser's coordinates: (x, z, -y) twice, radius, tint"""
        return [v for a, c, r, t in self.live for v in (round(float(a[0]), 2), round(float(a[2]), 2), round(float(-a[1]), 2), round(float(c[0]), 2), round(float(c[2]), 2), round(float(-c[1]), 2), round(float(r), 3), t)]


def wires(b, a, c, sag, r, mat, n=28):
    a, c = np.asarray(a, float), np.asarray(c, float)
    pts = [a + (c - a) * t + np.array([0, 0, -4 * sag * t * (1 - t)]) for t in np.linspace(0, 1, n)]
    for p, q in zip(pts, pts[1:]):
        b.tube(p, q, r, r, mat, 4)


# ------------------------------------------------------------------ tanks, generators, furniture
def tank(r=10.0, h=13.0):
    b = Build()
    lathe(b, (0, 0, 0), [(r + 0.5, 0), (r + 0.5, 0.3), (r, 0.3), (r, h)], M["tank"], 72)
    lathe(b, (0, 0, h), [(r + 0.14, -0.1), (r + 0.14, 0.12), (r * 0.99, 0.14), (r * 0.7, 0.85), (r * 0.35, 1.3), (0.001, 1.45)], M["tank"], 72)
    for z in np.linspace(h / 4, h * 3 / 4, 3):
        lathe(b, (0, 0, z), [(r, -0.08), (r + 0.09, 0), (r, 0.08)], M["tank"], 72)
    a = np.linspace(0, tau, 61)
    rail(b, [(r * cos(t), r * sin(t), h + 0.1) for t in a], M["galv"], 1.1, 9, 0.03)
    for i in range(int(h / 0.22)):
        t = -pi / 2 + i * 0.022
        p = ((r + 0.05) * cos(t), (r + 0.05) * sin(t), 0.4 + i * 0.22)
        q = ((r + 1.0) * cos(t), (r + 1.0) * sin(t), 0.4 + i * 0.22)
        rod(b, p, q, 0.04, M["galv"], 4)
    lathe(b, (0, 0, h + 1.45), [(0.5, 0), (0.5, 0.7), (0.001, 0.9)], M["galv"], 16)
    return b.mesh("tank", (M["tank"],))


def genset():
    b = Build()
    b.box((-6.6, -1.9, 0), (6.6, 1.9, 0.35), M["pad"])
    b.box((-5.6, -1.4, 0.35), (5.6, 1.4, 1.25), M["dark"])
    b.box((-5.9, -1.5, 1.25), (5.9, 1.5, 4.5), M["white"])
    for x in np.arange(-5.6, 5.7, 0.62):
        for s in (-1.54, 1.5):
            b.box((x, s, 1.35), (x + 0.07, s + 0.04, 4.4), M["white"])
    for x in (-3.8, 0.4, 3.0):
        b.box((x, -1.56, 1.4), (x + 1.5, -1.5, 3.9), M["louvre"])
        rod(b, (x + 1.32, -1.6, 2.4), (x + 1.32, -1.6, 2.9), 0.03, M["dark"])
    for i in range(14):
        z = 1.5 + i * 0.2
        b.box((5.9, -1.3, z), (5.98, 1.3, z + 0.08), M["louvre"])
    b.tube((-3.2, 0, 5.0), (1.0, 0, 5.0), 0.55, 0.55, M["dark"], 16)
    lathe(b, (-4.0, 0, 4.5), [(0.26, 0), (0.26, 2.2), (0.34, 2.22), (0.34, 2.45), (0.24, 2.46)], M["dark"], 14)
    rod(b, (-4.0, 0, 5.0), (-3.2, 0, 5.0), 0.24, M["dark"], 12)
    rail(b, [(-5.9, -1.5, 4.5), (5.9, -1.5, 4.5)], M["yellow"], 0.9, 2.0, 0.02)
    return baked(b.mesh("genset", ()), 0.04, 2)


def light_pole():
    b = Build()
    b.tube((0, 0, 0), (0, 0, 9), 0.12, 0.07, M["galv"], 8)
    rod(b, (0, 0, 8.85), (1.3, 0, 9.05), 0.05, M["galv"])
    b.box((1.1, -0.18, 8.92), (1.75, 0.18, 9.1), M["dark"])
    b.box((1.15, -0.14, 8.9), (1.7, 0.14, 8.93), M["lamp"])
    return b.mesh("light-pole", ())


def fence_run(b, p, q, h=2.6):
    p, q = np.array([p[0], p[1], 0.0]), np.array([q[0], q[1], 0.0])
    n = max(1, int(np.linalg.norm(q - p) / 3.0))
    d = (q - p) / n
    for i in range(n + 1):
        s = p + d * i
        rod(b, s, s + [0, 0, h], 0.04, M["galv"], 5)
        rod(b, s + [0, 0, h], s + [0, 0, h] + np.array([d[1], -d[0], 0]) / (np.linalg.norm(d) + 1e-9) * 0.3 + [0, 0, 0.3], 0.03, M["galv"], 3)
    b.add([p + [0, 0, 0.08], q + [0, 0, 0.08], q + [0, 0, h], p + [0, 0, h]], [[0, 1, 2, 3]], M["chain"])
    for z in (h + 0.1, h + 0.28):
        rod(b, p + [0, 0, z], q + [0, 0, z], 0.012, M["galv"], 3)
    rod(b, p + [0, 0, h], q + [0, 0, h], 0.03, M["galv"], 4)


def clutter(seed):
    """a pallet of kit, a cable drum or a pair of bins: the small things that give a yard its size"""
    rng = np.random.default_rng(seed)
    b = Build()
    if seed % 3 == 0:
        for k in range(rng.integers(2, 4)):
            x = k * 1.5
            b.box((x, 0, 0), (x + 1.2, 1.0, 0.15), M["dark"])
            b.box((x + 0.08, 0.08, 0.15), (x + 1.1, 0.92, 0.15 + rng.uniform(0.5, 1.3)), M["galv" if k % 2 else "wall2"])
    elif seed % 3 == 1:
        for x in (0.0, 1.9):
            for y in (-0.55, 0.55):
                b.tube((x, y - 0.07, 0.85), (x, y + 0.07, 0.85), 0.85, 0.85, M["wood"], 18)
            b.tube((x, -0.55, 0.85), (x, 0.55, 0.85), 0.5, 0.5, M["rubber"], 14)
    else:
        for x, mat in ((0.0, "blue"), (1.5, "green"), (3.0, "blue")):
            b.box((x, -0.6, 0), (x + 1.25, 0.6, 1.15), M[mat], taper=-0.08)
            b.box((x - 0.05, -0.68, 1.15), (x + 1.3, 0.68, 1.24), M["dark"])
    return baked(b.mesh("clutter%d" % seed, ()), 0.03, 1)


# ------------------------------------------------------------------ vehicles and people
def wheel(b, at, r=0.37, w=0.26):
    x, y, z = at
    n = 18
    a = np.linspace(0, tau, n + 1)
    prof = [(r * 0.62, -w / 2), (r * 0.92, -w / 2), (r, -w / 4), (r, w / 4), (r * 0.92, w / 2), (r * 0.62, w / 2)]
    V = np.array([[(x + pr * cos(t), y + pw, z + pr * sin(t)) for t in a] for pr, pw in prof])
    b.grid(V, M["rubber"])
    for s in (-1, 1):
        hub = np.array([[(x + pr * cos(t), y + s * pw, z + pr * sin(t)) for t in a] for pr, pw in ((0.001, w / 2 * 0.9), (r * 0.62, w / 2 * 0.8))])
        b.grid(hub, M["alum"], flip=s > 0)


def car(paint, kind="pickup"):
    b = Build()
    P = M[paint]
    b.box((-2.45, -0.96, 0.42), (2.45, 0.96, 1.08), P, taper=0.07)
    if kind == "pickup":
        b.box((-0.35, -0.93, 1.08), (1.35, 0.93, 1.86), M["glass"], taper=0.2)
        b.box((-0.2, -0.76, 1.82), (1.15, 0.76, 1.94), P, taper=0.05)
        for s in (-1, 1):
            b.box((-2.4, s * 0.9 - 0.05, 1.08), (-0.4, s * 0.9 + 0.05, 1.42), P)
        b.box((-2.45, -0.92, 1.08), (-2.33, 0.92, 1.42), P)
    else:
        b.box((-1.35, -0.92, 1.08), (1.15, 0.92, 1.58), M["glass"], taper=0.34)
        b.box((-0.95, -0.6, 1.55), (0.72, 0.6, 1.64), P, taper=0.05)
    for x in (-1.55, 1.6):
        for y in (-0.86, 0.86):
            wheel(b, (x, y, 0.38))
    for y in (-0.6, 0.6):
        b.box((2.4, y - 0.18, 0.72), (2.47, y + 0.18, 0.9), M["lamp"])
        b.box((-2.47, y - 0.18, 0.72), (-2.4, y + 0.18, 0.9), M["paint_red"])
    b.box((2.3, -0.8, 0.42), (2.5, 0.8, 0.62), M["dark"])
    return baked(b.mesh("car-" + paint + kind, ()), 0.11, 3, 50)


def truck(paint="paint_white", body="white"):
    b = Build()
    b.box((4.3, -1.25, 0.9), (6.9, 1.25, 3.5), M[paint], taper=0.05)
    b.box((6.86, -1.12, 2.3), (6.93, 1.12, 3.2), M["glass"])
    b.box((6.8, -1.25, 0.75), (7.1, 1.25, 1.3), M["dark"])
    for s in (-1, 1):
        b.box((5.3, s * 1.25 - 0.02, 2.3), (6.6, s * 1.25 + 0.02, 3.1), M["glass"])
        rod(b, (4.5, s * 1.0, 3.2), (4.5, s * 1.0, 4.4), 0.08, M["alum"])
    b.box((-7.4, -1.27, 1.35), (4.0, 1.27, 4.05), M[body])
    for x in np.arange(-7.2, 3.9, 0.55):
        for s in (-1.29, 1.27):
            b.box((x, s, 1.45), (x + 0.04, s + 0.02, 3.95), M[body])
    b.box((-7.4, -0.5, 0.95), (6.9, 0.5, 1.2), M["dark"])
    for x in (-6.4, -5.1, 2.9, 4.2, 6.2):
        for y in (-1.05, 1.05):
            wheel(b, (x, y, 0.55), 0.55, 0.42)
    return baked(b.mesh("truck-" + body, ()), 0.07, 2)


def capsule(p, q, r0, r1):
    """a closed, tapered limb: the hull of two balls"""
    bm = bmesh.new()
    for c, r in ((p, r0), (q, r1)):
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r, matrix=Matrix.Translation(Vector(c)))
    out = bmesh.ops.convex_hull(bm, input=list(bm.verts))
    bmesh.ops.delete(bm, geom=list(set(out.get("geom_interior", [])) | set(out.get("geom_unused", []))), context="VERTS")
    bm.verts.ensure_lookup_table(); bm.verts.index_update()
    v = [tuple(x.co) for x in bm.verts]
    f = [[x.index for x in face.verts] for face in bm.faces]
    bm.free()
    return v, f


def person(vest, pose=0.0, arm=0.0, hold=False):
    """a worker in a hard hat and hi-vis vest: the body grown as one surface from tapered limbs, painted by where each
    face is. pose: how far into a stride; arm: the right arm raised to point"""
    parts = []
    for s in (-1, 1):
        fx = s * 0.21 * pose
        knee, foot = (fx * 0.42 + 0.03 * abs(pose), s * 0.108, 0.5), (fx, s * 0.115, 0.085)
        parts += [((0, s * 0.092, 0.92), knee, 0.086, 0.058), (knee, foot, 0.06, 0.043), (foot, (fx + 0.13, s * 0.118, 0.05), 0.052, 0.043)]
        sh = (0.0, s * 0.19, 1.405)
        up = arm if s > 0 else 0.0
        if hold:  # elbows at the sides, both hands on a tablet
            elbow, wrist, hand = (0.02, s * 0.255, 1.14), (0.24, s * 0.135, 1.14), (0.3, s * 0.115, 1.145)
        else:
            elbow = (-s * 0.08 * pose + 0.24 * up - 0.02, s * 0.255, 1.13 + 0.14 * up)
            wrist = (-s * 0.16 * pose + 0.5 * up + 0.02, s * 0.258, 0.88 + 0.46 * up)
            hand = (wrist[0] + 0.02 + 0.07 * up, wrist[1], wrist[2] - 0.09 * (1 - up))
        parts += [(sh, elbow, 0.058, 0.043), (elbow, wrist, 0.042, 0.03), (wrist, hand, 0.034, 0.018)]
    parts += [((0, -0.062, 0.945), (0, 0.062, 0.945), 0.108, 0.108), ((0, 0, 0.98), (0.012, 0, 1.19), 0.113, 0.128),
              ((0.012, 0, 1.19), (0.0, 0, 1.34), 0.128, 0.142), ((0, -0.125, 1.385), (0, 0.125, 1.385), 0.082, 0.082),
              ((0, 0, 1.44), (0.006, 0, 1.55), 0.047, 0.047), ((0.01, 0, 1.625), (0.018, 0, 1.665), 0.076, 0.086)]
    V, Fc, n = [], [], 0
    for part in parts:
        v, f = capsule(*part)
        V += v; Fc += [[i + n for i in face] for face in f]; n += len(v)
    me = bpy.data.meshes.new("body")
    me.from_pydata(V, [], Fc)
    o = bpy.data.objects.new("t", me)
    bpy.context.scene.collection.objects.link(o)
    r = o.modifiers.new("remesh", "REMESH"); r.mode, r.voxel_size = "VOXEL", 0.015
    sm = o.modifiers.new("smooth", "SMOOTH"); sm.iterations, sm.factor = 5, 0.55
    body = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    slots = [M["denim"], M["cloth"], M["skin"], M["rubber"], M[vest], M["stripe"], M["glove"], M["hair"]]
    body.materials.clear()
    for m in slots:
        body.materials.append(m)
    c = np.empty(len(body.polygons) * 3, "f")
    body.polygons.foreach_get("center", c)
    x, y, z = c.reshape(-1, 3).T
    idx = np.where(z < 0.98, 0, 1)
    torso = (z >= 0.98) & (z < 1.47) & ((x / 0.15) ** 2 + (y / 0.17) ** 2 < 1.15)
    idx[torso] = 4
    idx[torso & (((z > 1.085) & (z < 1.125)) | ((z > 1.17) & (z < 1.21)))] = 5
    idx[(z >= 1.515) & (np.abs(y) < 0.11)] = 2
    idx[(z >= 1.6) & (np.abs(y) < 0.11) & (x < 0.0)] = 7
    idx[(np.abs(y) > 0.215) & (z < 0.885) & (z > 0.7)] = 6
    idx[z < 0.14] = 3
    if hold:
        idx[(x > 0.255) & (z > 1.05) & (z < 1.23)] = 6
    body.polygons.foreach_set("material_index", idx.astype("i"))
    smooth_all(body)
    # the hard hat
    b = Build()
    lathe(b, (0.02, 0, 1.69), [(0.142, 0.0), (0.146, 0.012), (0.108, 0.02), (0.104, 0.062), (0.082, 0.1), (0.045, 0.122), (0.001, 0.128)], M["helmet"], 20)
    b.box((0.083, -0.062, 1.655), (0.1, 0.062, 1.678), M["tablet"])
    for s_ in (-1, 1):
        b.box((-0.01, s_ * 0.083 - 0.006, 1.655), (0.09, s_ * 0.083 + 0.006, 1.668), M["tablet"])
        b.box((-0.055, s_ * 0.17 - 0.028, 0.84), (0.055, s_ * 0.17 + 0.028, 0.985), M["leather"])
    if hold:
        b.box((0.305, -0.135, 1.13), (0.32, 0.135, 1.33), M["tablet"])
        b.box((0.302, -0.115, 1.148), (0.305, 0.115, 1.312), M["screen"])
    hat = b.mesh("hat", (M["helmet"],))
    ob = bpy.data.objects.new("t", body); oh = bpy.data.objects.new("t2", hat)
    for q in (ob, oh):
        bpy.context.scene.collection.objects.link(q)
    with bpy.context.temp_override(active_object=ob, selected_editable_objects=[ob, oh], selected_objects=[ob, oh], object=ob):
        bpy.ops.object.join()
    out = ob.data
    bpy.data.objects.remove(ob)
    return out


# ------------------------------------------------------------------ desert
def leaves(b, centres, size, mat, rng, flat=0.0):
    n = len(centres)
    u = rng.normal(size=(n, 3)); u[:, 2] *= 1 - flat; u /= np.linalg.norm(u, axis=1)[:, None]
    w = rng.normal(size=(n, 3)); v = np.cross(u, w); v /= np.linalg.norm(v, axis=1)[:, None] + 1e-9
    s = rng.uniform(0.6, 1.25, n)[:, None] * size
    V = np.stack([centres - u * s, centres + v * s * 0.55, centres + u * s, centres - v * s * 0.55], 1).reshape(-1, 3)
    F = np.arange(n * 4).reshape(n, 4)
    b.add(V, F, mat)


def creosote(seed):
    rng = np.random.default_rng(seed)
    b = Build()
    centres = []
    for s in range(26):
        a, lean = rng.uniform(0, tau), rng.uniform(0.12, 0.8)
        L = rng.uniform(0.9, 1.75)
        tip = np.array([cos(a) * L * lean, sin(a) * L * lean, L * sqrt(1 - lean * lean * 0.75)])
        mid = tip * 0.52 + rng.normal(0, 0.08, 3)
        b.tube((0, 0, 0), mid, 0.02, 0.012, M["bark"], 4)
        b.tube(mid, tip, 0.012, 0.004, M["bark"], 3)
        t = rng.uniform(0.15, 1.0, 90)[:, None]
        centres.append(mid + (tip - mid) * t + rng.normal(0, 0.085, (90, 3)))
    leaves(b, np.vstack(centres), 0.028, M["creosote"], rng)
    return b.mesh("creosote%d" % seed, ())


def brittlebush(seed):
    rng = np.random.default_rng(seed)
    b = Build()
    p = rng.normal(size=(1500, 3)); p[:, 2] = np.abs(p[:, 2]); p /= np.linalg.norm(p, axis=1)[:, None]
    p *= rng.uniform(0.62, 1.0, (1500, 1)) * np.array([0.62, 0.62, 0.48])
    p[:, 2] += 0.06
    leaves(b, p, 0.034, M["brittle"], rng, 0.3)
    for q in p[::90]:
        rod(b, (0, 0, 0), q * 0.9, 0.006, M["bark"], 3)
    return b.mesh("brittle%d" % seed, ())


def paloverde(seed):
    rng = np.random.default_rng(seed)
    b = Build()
    twigs = []

    def grow(p, d, L, r, depth):
        q = p + d * L
        b.tube(p, q, r, r * 0.72, M["greenbark"], 6 if r > 0.05 else 4)
        if depth == 0:
            twigs.append(q)
            return
        for _ in range(3 if depth > 1 else 4):
            nd = d + rng.normal(0, 0.62, 3); nd[2] = abs(nd[2]) * 0.7 + 0.12; nd /= np.linalg.norm(nd)
            grow(q, nd, L * rng.uniform(0.66, 0.85), r * 0.6, depth - 1)

    base = np.zeros(3)
    for _ in range(3):
        d = rng.normal(0, 0.45, 3); d[2] = 1.0; d /= np.linalg.norm(d)
        grow(base, d, rng.uniform(1.0, 1.4), 0.11, 3)
    c = np.vstack([q + rng.normal(0, 0.3, (40, 3)) for q in twigs])
    leaves(b, c, 0.042, M["paloverde"], rng, 0.4)
    return b.mesh("paloverde%d" % seed, ())


def grass_tuft(seed):
    rng = np.random.default_rng(seed)
    b = Build()
    for _ in range(70):
        a, lean, L = rng.uniform(0, tau), rng.uniform(0.1, 0.7), rng.uniform(0.2, 0.55)
        base = np.array([rng.normal(0, 0.06), rng.normal(0, 0.06), 0])
        tip = base + np.array([cos(a) * L * lean, sin(a) * L * lean, L])
        side = np.array([-sin(a), cos(a), 0]) * 0.008
        b.add([base - side, base + side, tip], [[0, 1, 2]], M["drygrass"])
    return b.mesh("tuft%d" % seed, ())


def ribbed(b, pts, radii, ribs, mat, k=72):
    pts = [np.asarray(p, float) for p in pts]
    rings = []
    prev = np.array([1.0, 0, 0])
    for i, (p, r) in enumerate(zip(pts, radii)):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
        d /= np.linalg.norm(d)
        a = prev - d * np.dot(prev, d); a /= np.linalg.norm(a); prev = a
        c = np.cross(d, a)
        t = np.linspace(0, tau, k + 1)
        rr = r * (1 + 0.1 * np.abs(np.cos(t * ribs / 2)) ** 0.6 - 0.05)
        rings.append(p + np.outer(rr * np.cos(t), a) + np.outer(rr * np.sin(t), c))
    b.grid(np.array(rings), mat, flip=False)


def saguaro(seed):
    rng = np.random.default_rng(seed)
    b = Build()
    H = rng.uniform(5.0, 9.0)

    def column(pts, r):
        pts = [np.asarray(p, float) for p in pts]
        fine, rad = [], []
        for i in range(len(pts) - 1):
            for t in np.linspace(0, 1, 6)[:-1]:
                fine.append(pts[i] + (pts[i + 1] - pts[i]) * t); rad.append(r)
        d = pts[-1] - pts[-2]; d /= np.linalg.norm(d)
        for t in (0.0, 0.5, 0.8, 0.95, 1.0):
            fine.append(pts[-1] + d * r * t); rad.append(r * sqrt(max(1e-4, 1 - t * t)))
        ribbed(b, fine, rad, 17, M["cactus"], 68)

    column([(0, 0, 0), (rng.normal(0, 0.05), 0, H * 0.5), (rng.normal(0, 0.08), rng.normal(0, 0.08), H)], 0.37)
    for k in range(rng.integers(1, 4) if seed % 5 else 0):
        a = rng.uniform(0, tau) if k == 0 else a + rng.uniform(1.6, 3.0)
        z0 = H * rng.uniform(0.38, 0.62)
        out, up = rng.uniform(0.6, 0.95), rng.uniform(1.2, H * 0.42)
        ca, sa = cos(a), sin(a)
        column([(ca * 0.25, sa * 0.25, z0), (ca * out * 0.8, sa * out * 0.8, z0 + 0.12), (ca * out * 1.06, sa * out * 1.06, z0 + 0.66), (ca * out * 1.08, sa * out * 1.08, z0 + up)], 0.26)
    me = b.mesh("saguaro%d" % seed, (M["cactus"],))
    return me


def boulder(seed, sub=3):
    """a broken rock. Large ones are cut finer and keep crisp arrises; pebbles stay faceted"""
    bm = bmesh.new()
    big = sub >= 3
    bmesh.ops.create_icosphere(bm, subdivisions=sub + 1 if big else sub, radius=1.0)
    off = Vector((seed * 3.7, seed * 1.3, seed * 9.1))
    cuts = np.random.default_rng(seed + 40).normal(size=(5, 3))
    cuts /= np.linalg.norm(cuts, axis=1)[:, None]
    for v in bm.verts:
        n = mnoise.fractal(v.co * 1.25 + off, 0.9, 2.1, 4)
        k = mnoise.noise(v.co * 0.6 + off)
        v.co *= 1 + 0.34 * n + 0.3 * k
        if big:
            # joint planes: what sticks out past them has broken away
            for c in cuts:
                d = v.co.dot(Vector(c)) - 0.82
                if d > 0:
                    v.co -= Vector(c) * d * 0.92
            v.co *= 1 + 0.07 * mnoise.fractal(v.co * 4.0 + off, 0.8, 2.0, 3)
        v.co.z *= 0.6
    me = bpy.data.meshes.new("boulder%d" % seed)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(M["boulder"])
    if big:
        smooth_all(me)
        me.set_sharp_from_angle(angle=radians(34))
    return me


def scatter(meshes, pts, scale, rng, tilt=0.0, name="s", sink=0.0):
    for i, (x, y, z) in enumerate(pts):
        me = meshes[rng.integers(len(meshes))]
        s = scale(rng) if callable(scale) else scale
        put(me, name, (x, y, z - sink * s), (rng.normal(0, tilt), rng.normal(0, tilt), rng.uniform(0, tau)), (s, s, s))
