"""One place, six times: the ground at the front edge of the picture, drawn for each city in turn.

    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I tools/kaifeng/deep/scene.py song

The camera never moves. It is level and shifted, so the cut face at y = 0 has no perspective in it:
one metre is the same length anywhere on that face, sideways or down. Written to .astro/deep:
<era>.npy (light, linear), <era>-key.npy (height + 20, a number per object, kind of surface).
Env: SIZE (width, 3200), SPP (160), KEY=1 for the key alone.
"""
import bpy, sys, os, math, time
import numpy as np
from math import sin, cos, pi, tau, radians
from pathlib import Path
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kit
from kit import MAT, Net, srgb, Build

OUT = Path(__file__).resolve().parents[3] / ".astro/deep"
OUT.mkdir(parents=True, exist_ok=True)
ERA = sys.argv[1] if len(sys.argv) > 1 else "song"
SIZE = int(os.getenv("SIZE", 3200))
SPP = int(os.getenv("SPP", 160))
t0 = time.time()

# the frame, shared with src/scripts/kaifeng/deep.ts: 100 m by 50 m on the cut face
WIDE, TALL, FAR, EYE, HORIZON = 100.0, 50.0, 95.0, 24.5, 0.22
AVE = 7.0  # the avenue's middle

# ground level (m below today's), and what stands there
LEVEL = {"liang": -13.0, "tang": -11.0, "song": -8.0, "jin": -6.2, "ming": -4.3, "qing": -0.6}
E = {
    "liang": dict(sun=(-58, 22, 4.4, "#ffe0b4"), sky=("#adc2d8", 0.95), season="gold"),
    "tang": dict(sun=(-52, 33, 4.6, "#ffeccb"), sky=("#a8c4e6", 0.8), season="leaf"),
    "song": dict(sun=(-50, 38, 5.4, "#fff0d2"), sky=("#9fc0ea", 0.85), season="leaf"),
    "jin": dict(sun=(-66, 24, 5.6, "#ffd19a"), sky=("#b4c4dc", 0.95), season="gold"),
    "ming": dict(sun=(-50, 40, 4.4, "#fff0d6"), sky=("#a6bfdf", 0.85), season="leaf"),
    "qing": dict(sun=(42, 30, 4.9, "#ffe6bd"), sky=("#a7c2e4", 0.8), season="leaf"),
}[ERA]
Z0 = LEVEL[ERA]
rng = np.random.default_rng({"liang": 3, "tang": 7, "song": 11, "jin": 11, "ming": 23, "qing": 31}[ERA])

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = "CYCLES"
P = bpy.context.preferences.addons["cycles"].preferences
P.compute_device_type = "OPTIX"
P.get_devices()
for d in P.devices:
    d.use = d.type == "OPTIX"
C = S.cycles
C.device = "GPU"
C.samples = SPP
C.use_adaptive_sampling = True
C.adaptive_threshold = 0.012
C.use_denoising = True
C.denoiser = "OPENIMAGEDENOISE"
C.denoising_use_gpu = True
C.max_bounces, C.diffuse_bounces, C.glossy_bounces, C.transmission_bounces, C.transparent_max_bounces = 6, 3, 2, 3, 6
C.sample_clamp_indirect = 4
S.render.film_transparent = True
S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = SIZE, SIZE // 2, 100
S.view_settings.view_transform = "Raw"

kit.materials()
cam = bpy.data.objects.new("Eye", bpy.data.cameras.new("Eye"))
S.collection.objects.link(cam)
S.camera = cam
cam.data.sensor_width = 36
cam.data.lens = 36 * FAR / WIDE
cam.data.clip_end = 9000
cam.location = (0, -FAR, EYE)
cam.rotation_euler = (pi / 2, 0, 0)
cam.data.shift_y = -(0.5 - HORIZON) * TALL / WIDE

az, el, power, tint = E["sun"]
sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
S.collection.objects.link(sun)
sun.data.energy, sun.data.color, sun.data.angle = power, srgb(tint), radians(0.9)
a, e = radians(az), radians(el)
sun.rotation_euler = Vector((-sin(a) * cos(e), cos(a) * cos(e), -sin(e))).to_track_quat("-Z", "Y").to_euler()
W = S.world = bpy.data.worlds.new("Sky")
W.use_nodes = True
bg = W.node_tree.nodes["Background"]
bg.inputs[0].default_value = (*srgb(E["sky"][0]), 1)
bg.inputs[1].default_value = E["sky"][1]


# ---------------------------------------------------------------- putting things down
def put(mesh, x, y, z=0.0, yaw=0.0, k=1.0, name=None):
    o = bpy.data.objects.new(name or f"{mesh.name}.{len(bpy.data.objects)}", mesh)
    o.location, o.rotation_euler = (x, y, Z0 + z), (0, 0, yaw)
    o.scale = (k, k, k) if np.isscalar(k) else k
    S.collection.objects.link(o)
    return o


def many(f, n, **k):
    return [f(i, **k) for i in range(n)]


pick = lambda s: s[rng.integers(len(s))]
leafkind = E["season"]
trees = [kit.tree(5 + i, h=8.0 + i * 0.9, spread=3.4 + 0.3 * i, kind=leafkind if i % 2 or leafkind == "leaf" else "leaf", leaves=17000) for i in range(5)] + [kit.tree(25 + i, h=13.0 + i * 2, spread=5.6, kind=leafkind, leaves=30000, size=0.2, trunk=0.5) for i in range(2)]
willows = [kit.tree(40 + i, h=8.0 + i * 0.7, spread=3.6, kind="willow", leaves=17000, size=0.19, droop=1.15) for i in range(3)]
cypresses = [kit.cypress(60 + i, 8 + i * 1.3) for i in range(3)]
grass = [kit.tuft(80 + i, 60, 0.42) for i in range(4)]
reeds = [kit.tuft(90 + i, 90, 1.25) for i in range(3)]
crop = [kit.tuft(100 + i, 80, 0.95, "crop") for i in range(3)]
folk = [kit.person(i, hat=i % 3, load=[None, None, "pole", None, "umbrella", "pack", None][i % 7]) for i in range(16)]
oxcart, horse, camel, ox = kit.beast("ox", True), kit.beast("horse"), kit.beast("camel"), kit.beast("ox")
wellm = kit.well()

CANAL = None if ERA == "qing" else (9.0, 28.0)
WATER = Z0 - 2.3
GATE_Y = 300.0


def bank(x):
    """how far the canal's middle wanders from a straight line"""
    return 1.4 * np.sin(x * 0.045 + 0.6) + 0.7 * np.sin(x * 0.13)


def noise2(x, y, s, seed=0):
    r = np.random.default_rng(900 + seed)
    out = np.zeros(np.broadcast(x, y).shape)
    for i in range(7):
        a, p, q = r.uniform(0, tau), r.uniform(0, tau), r.uniform(0.6, 1.7) / s
        out += np.sin((x * cos(a) + y * sin(a)) * tau * q + p)
    return out / 7


def ground():
    front = np.concatenate([np.arange(0, 60, 0.2), np.geomspace(60, 7000, 240)])
    wide = lambda y: 62 + y * 0.62
    u = np.linspace(-1, 1, 760)
    X = u[None] * wide(front)[:, None]
    Y = np.broadcast_to(front[:, None], X.shape).copy()
    H = 0.10 * noise2(X, Y, 9, 1) + 0.05 * noise2(X, Y, 2.3, 2) + 0.018 * rng.normal(0, 1, X.shape) * (Y < 60)
    green = np.clip(0.5 + 0.9 * noise2(X, Y, 16, 3), 0, 1)
    road = np.abs(X - AVE)
    on = np.clip((9.5 - road) / 1.5, 0, 1)
    H = H * (1 - on) + on * (0.12 * (1 - (road / 9) ** 2))
    for c in (-4.6, -3.2, -0.7, 0.7, 3.3, 4.7):  # wheel marks down the avenue
        d = np.abs(X - AVE - c - 0.16 * np.sin(Y * 0.11 + c) - 0.06 * np.sin(Y * 0.7 + c * 3))
        H -= on * 0.07 * np.exp(-((d / 0.13) ** 2)) * (Y < 60)
    green *= 1 - on
    if CANAL:
        y0, y1 = CANAL[0] + bank(X), CANAL[1] + bank(X * 0.8 + 9)
        inside = np.minimum(Y - y0, y1 - Y)
        cutb = np.clip(inside / 2.6 + 0.35, 0, 1)
        H = np.where(inside > -1, H * (1 - cutb) - 3.6 * cutb ** 0.8, H)
        green = np.where((inside > -2.2) & (inside < 1.0), 1.0, green)
    b = Build()
    m = kit.earth("Ground", *{"liang": ("#a5814f", "#c4a472", "#7b5c37"), "tang": ("#ab8a5b", "#cdb286", "#7f6340"), "song": ("#b0946a", "#d0ba92", "#8a6f4c"), "jin": ("#a98757", "#cbab76", "#7e6039"), "ming": ("#a89069", "#cbb78f", "#80694a"), "qing": ("#b39058", "#d2b480", "#8c6c3f")}[ERA], green={"liang": 1.0, "tang": 0.9, "song": 0.55, "jin": 0.8, "ming": 0.65, "qing": 0.95}[ERA])
    b.grid(np.stack([X, Y, Z0 + H], -1), m)
    me = b.mesh("Ground", ())
    at = me.attributes.new("green", "FLOAT", "POINT")
    at.data.foreach_set("value", green.astype("f").ravel())
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    o = bpy.data.objects.new("Ground", me)
    S.collection.objects.link(o)
    o["kind"] = 0.0
    if CANAL:
        w = Build()
        w.grid(np.array([[[-420, 5, WATER], [420, 5, WATER]], [[-420, 34, WATER], [420, 34, WATER]]], float), kit.water("Canal", "#33443a", "#6f6f4c", 0.05, 0.012))
        o = bpy.data.objects.new("Water", w.mesh("Water"))
        o.pass_index = 1
        S.collection.objects.link(o)


def clear(x, y, r, taken):
    for a, b, q in taken:
        if (x - a) ** 2 + (y - b) ** 2 < (r + q) ** 2:
            return False
    return True


def seen(x, y, pad=8):
    return abs(x) < (y + FAR) * WIDE / FAR / 2 + pad


def growth():
    """grass along the edges, reeds on the banks"""
    n = {"liang": 5200, "tang": 3600, "song": 1700, "jin": 3200, "ming": 2300, "qing": 4600}[ERA]
    for _ in range(n):
        x, y = rng.uniform(-62, 62), rng.uniform(0.15, 8.5) if rng.random() < 0.6 else rng.uniform(28, 48)
        if abs(x - AVE) < 9.6 or noise2(np.array(x), np.array(y), 16, 3) < -0.12:
            continue
        put(pick(grass), x, y, -0.03, rng.uniform(0, tau), rng.uniform(0.5, 1.25))
    if CANAL:
        for _ in range({"liang": 1500, "tang": 700, "song": 130, "jin": 480, "ming": 420}[ERA]):
            x = rng.uniform(-75, 75)
            if abs(x - AVE) < 9:
                continue
            side = rng.random() < 0.5
            y = (CANAL[0] + bank(x) + rng.uniform(-0.4, 1.5)) if side else (CANAL[1] + bank(x * 0.8 + 9) - rng.uniform(-0.4, 1.5))
            put(pick(reeds), x, y, -rng.uniform(0.7, 2.0), rng.uniform(0, tau), rng.uniform(0.6, 1.1))


def plant(spots, kinds, lo=0.75, hi=1.2):
    for x, y in spots:
        k = rng.uniform(lo, hi)
        put(pick(kinds), x, y, -0.05, rng.uniform(0, tau), (k, k, k * rng.uniform(0.9, 1.12)))


def compound(x, y, w, d, halls, sides, walls, gate, shade=0.8, yaw=0.0):
    """a walled yard: the main hall at the back, wings, a front row, a tree or two"""
    c, s = cos(yaw), sin(yaw)
    at = lambda a, b: (x + a * c - b * s, y + a * s + b * c)
    j = lambda v: rng.uniform(-v, v)
    p = at(j(0.4), d / 2 - 4.6)
    put(pick(halls), *p, 0, yaw + j(0.02), rng.uniform(0.92, 1.06))
    if rng.random() < 0.85:
        p = at(-w / 2 + 3.6, -0.4 + j(0.6)); put(pick(sides), *p, 0, yaw + pi / 2 + j(0.03), rng.uniform(0.82, 0.95))
    if rng.random() < 0.85:
        p = at(w / 2 - 3.6, -0.4 + j(0.6)); put(pick(sides), *p, 0, yaw - pi / 2 + j(0.03), rng.uniform(0.82, 0.95))
    if rng.random() < 0.62:
        p = at(j(1.0), -d / 2 + 3.0); put(pick(gate), *p, 0, yaw + j(0.02), rng.uniform(0.78, 0.9))
    for a, b, q, L in ((0, d / 2, 0, w), (-w / 2, 0, pi / 2, d), (w / 2, 0, pi / 2, d), (-w / 3.1, -d / 2, 0, w * 0.36), (w / 3.1, -d / 2, 0, w * 0.36)):
        p = at(a, b); o = put(walls, *p, 0, yaw + q); o.scale = (L / 10, 1, 1)
    for _ in range(rng.poisson(shade)):
        p = at(j(w * 0.28), j(d * 0.25)); plant([p], trees, 0.55, 0.95)


def city(kit_, start, stop, density=1.0, pitch=(26, 25), out=1.0):
    """yards on a loose grid behind the canal; the avenue and a few cross streets are left open"""
    halls, sides, walls, gate = kit_
    y, row = start, 0
    while y < stop:
        step = pitch[1] * (1 + 0.0009 * y)
        half = (y + FAR) * WIDE / FAR / 2 + 30
        for sgn in (-1, 1):
            x = AVE + sgn * (27 + pitch[0] / 2)
            while abs(x) < min(half, 1100):
                if rng.random() < density:
                    compound(x + rng.uniform(-1.5, 1.5), y + rng.uniform(-1.5, 1.5), pitch[0] - 4.5, step - 5, halls, sides, walls, gate, 0.8 if y < 500 else 0.35, rng.normal(0, 0.012))
                elif rng.random() < 0.6:
                    plant([(x + rng.uniform(-8, 8), y + rng.uniform(-8, 8)) for _ in range(3)], trees, 0.7, 1.15)
                x += sgn * pitch[0] * rng.uniform(0.96, 1.1)
        row += 1
        y += step + (9 if row % 4 == 0 else 0)


def shops(models, y0, y1, gap=0.4, setback=11.5, chance=1.0):
    for sgn in (-1, 1):
        y = y0
        while y < y1:
            m = pick(models)
            L = m.dimensions_x
            y += L / 2
            if rng.random() < chance:
                put(m.mesh, AVE + sgn * (setback + m.depth / 2 + rng.uniform(-0.3, 0.3)), y, 0, -sgn * pi / 2 + rng.normal(0, 0.012), 1.0)
            y += L / 2 + gap + rng.exponential(0.5)


class Shop:
    def __init__(s, mesh, L, D):
        s.mesh, s.dimensions_x, s.depth = mesh, L + 1.2, D


def waterside(models, y, x0=-78, x1=78, gap=1.0, chance=0.9):
    """a row that faces us across the canal"""
    x = x0
    while x < x1:
        m = pick(models); L = m.dimensions_x
        x += L / 2
        if abs(x - AVE) > 11 + L / 2 and rng.random() < chance:
            put(m.mesh, x, y + m.depth / 2 + float(bank(np.array(x * 0.8 + 9))) + rng.uniform(-0.2, 0.7), 0, rng.normal(0, 0.012))
        x += L / 2 + gap + rng.exponential(1.0)


def crowd(n, x0, x1, y0, y1, avoid=()):
    for _ in range(n):
        x, y = rng.uniform(x0, x1), rng.uniform(y0, y1)
        put(pick(folk), x, y, 0.03, rng.uniform(0, tau) if rng.random() < 0.5 else pick([0, pi]) + rng.normal(0, 0.3), rng.uniform(0.94, 1.05))
        if rng.random() < 0.3:
            put(pick(folk), x + rng.uniform(0.5, 0.9), y + rng.uniform(-0.3, 0.3), 0.03, rng.uniform(0, tau))


# ---------------------------------------------------------------- the six cities
ground()
growth()
H = kit.house
if ERA == "liang":
    # pounded earth, thatch, a hall on stepped banks; much open land
    T = [H(3, 3.0, 5.2, 2.5, 2.7, thatch=True, wall="mud", frame="wood", fill="dark", base=0.25, plinth="rammed") for _ in range(3)] + [H(5, 2.8, 5.6, 2.6, 2.9, thatch=True, wall="mud", frame="wood", fill="dark", base=0.3, plinth="rammed")]
    G = [H(5, 3.3, 7, 3.2, 2.7, "hip", "tile-old", base=0.9, plinth="rammed", wall="mud"), H(3, 3.3, 6.4, 3.0, 2.4, "gable", "tile-old", base=0.7, plinth="rammed", wall="mud")]
    walls = kit.wall_run(10, 2.0, 0.7, "mud", "thatch")
    waterside([Shop(m, 9, 5.2) for m in T], 31, gap=4.5, chance=0.62)
    city((T + G[1:], T, walls, T), 52, 285, 0.62, (30, 30))
    city((G + T, T, walls, T), 330, 1200, 0.5, (34, 34))
    put(kit.city_wall(1500, 10.5, 0.42, 9.0), AVE, GATE_Y).pass_index = 0
    put(kit.gatehouse(1, 10.5, 5.0, "rammed", "tile-old", storeys=1, wide=22), AVE, GATE_Y)
    put(kit.terrace(3, 84, 56, 5.0, 4.8), AVE - 6, 470)
    put(kit.terrace(2, 52, 36, 4.6, 4.2), -150, 520); put(kit.terrace(2, 60, 40, 4.6, 4.4), 190, 560)
    plant([(x, y) for x, y in zip(rng.uniform(-60, 60, 22), rng.uniform(30, 44, 22)) if abs(x - AVE) > 14], trees, 0.7, 1.05)
    plant([(s * rng.uniform(12, 60) + AVE, rng.uniform(2.5, 7)) for s in (-1, 1) for _ in range(3)], trees, 0.75, 1.05)
    for _ in range(3400):
        x, y = rng.uniform(-56, -14), rng.uniform(0.4, 7.4)
        if (x // 0.55) % 5:
            put(pick(crop), round(x / 0.55) * 0.55, y, -0.02, rng.uniform(0, tau), rng.uniform(0.7, 1.1))
    crowd(12, AVE - 8, AVE + 8, 1, 8); crowd(26, AVE - 8, AVE + 8, 31, 130); crowd(7, -50, 50, 29, 33)
    put(oxcart, AVE - 2.4, 4.2, 0.05, pi + 0.1); put(horse, AVE + 3.5, 38, 0.05, 0.1); put(ox, 26, 4.5, 0, 1.9); put(ox, 30, 6, 0, 1.2)
    put(kit.boat(10, 2.1, False), -21, 13.6, 0, pi / 2 + 0.05).location.z = WATER; put(kit.boat(12, 2.4, True), 37, 13.8, 0, pi / 2 - 0.05).location.z = WATER
    put(kit.flat_bridge(19, 7.0, 0.35, "wood"), AVE, 18.5)
    for i in range(7):
        put(kit.heap(i), rng.uniform(16, 58), rng.uniform(31, 40), 0, 0, rng.uniform(0.7, 1.2))
elif ERA == "tang":
    halls = [H(5, 3.4, 7.4, 3.3, 2.5, "hip-gable", "tile", base=0.7), H(3, 3.4, 6.6, 3.1, 2.3, "gable", "tile", base=0.5), H(5, 3.2, 7, 3.2, 2.4, "gable", "tile-old", base=0.6)]
    sides = [H(3, 3.0, 5.0, 2.7, 1.9, "gable", "tile-old", base=0.3, wall="mud"), H(3, 3.0, 5.0, 2.7, 2.2, thatch=True, wall="mud", frame="wood", base=0.25)]
    walls = kit.wall_run(10, 2.6, 0.7, "mud", "tile-old")
    ward = kit.wall_run(10, 3.4, 1.1, "rammed", "tile")
    # the avenue runs between ward walls, planted with trees; no shop opens on it
    for sgn in (-1, 1):
        for y in np.arange(38, 285, 10.0):
            if int(y - 38) % 90 < 80:
                put(ward, AVE + sgn * 15.5, y, 0, pi / 2)
        plant([(AVE + sgn * 12.2, y) for y in np.arange(36, 285, 9.0)], trees, 0.6, 0.85)
    for x in np.arange(-80, 81, 10.0):
        if abs(x - AVE) > 14:
            put(ward, x, 34 + float(bank(np.array(x * 0.8 + 9))) * 0.6)
    city((halls, sides, walls, sides), 49, 285, 0.86, (28, 27))
    city((halls, sides, walls, sides), 330, 1700, 0.62, (31, 31))
    put(kit.city_wall(1500, 11, 0.32, 9.0), AVE, GATE_Y); put(kit.gatehouse(1, 11, 5.0, "rammed", "tile", storeys=1, wide=26), AVE, GATE_Y)
    put(kit.pagoda(44, 6.4, 7, "plaster", "tile"), -96, 330); put(kit.tower(5, 3.6, 10, (4, 3.4), 3.2), 96, 210)
    plant([(x, 31.2 + float(bank(np.array(x * 0.8 + 9)))) for x in np.arange(-70, 70, 9.5) if abs(x - AVE) > 12], willows, 0.75, 1.05)
    plant([(-47, 4.5), (-31, 6.5), (34, 5.2), (49, 6.6)], willows + trees, 0.75, 1.0)
    crowd(18, -48, 48, 1, 7.5); crowd(70, AVE - 8, AVE + 8, 0.5, 240)
    for i in range(4):
        put(camel, AVE + 3.1, 33 + i * 4.4, 0.05, 0.03 * i)
    put(horse, AVE - 3, 5, 0.05, pi); put(oxcart, AVE - 3.4, 47, 0.05, pi); put(oxcart, -22, 3.6, 0, pi / 2 + 0.1)
    for x, y, L, c, m in ((-38, 13.8, 17, True, True), (31, 13.8, 16, True, True), (51, 14.0, 14, False, False)):
        put(kit.boat(L, 3.2, c, m, not c), x, y, 0, pi / 2 + rng.normal(0, 0.05)).location.z = WATER
    put(kit.flat_bridge(19, 8.0, 0.45, "wood"), AVE, 18.5)
elif ERA in ("song", "jin"):
    song = ERA == "song"
    t1, t2 = ("tile", "tile-dark") if song else ("tile-old", "tile")
    shop = [Shop(H(3, 3.2, 7, 3.3, 2.3, "gable", t1, open_=True, wall="mud"), 9.6, 7), Shop(H(4, 3.0, 7.4, 3.2, 2.4, "gable", t2, "wood", open_=True), 12, 7.4), Shop(H(3, 3.4, 7.6, 3.4, 2.4, "hip-gable", t1, open_=True), 10.2, 7.6), Shop(kit.tower(3, 3.4, 8, (3.4, 2.9), 2.5, t2, open_=True), 10.2, 8), Shop(H(2, 3.2, 6.6, 3.0, 2.0, "gable", t1, "wood", "mud", open_=True), 6.4, 6.6)]
    halls = [H(5, 3.3, 7.4, 3.3, 2.5, "hip-gable", t1, base=0.6), H(3, 3.3, 6.6, 3.1, 2.3, "gable", t2), H(5, 3.1, 7, 3.2, 2.4, "gable", t1), kit.tower(3, 3.4, 8, (3.3, 2.9), 2.5, t1)]
    sides = [H(3, 3.0, 5.0, 2.7, 1.9, "gable", t1, base=0.3, wall="mud"), H(3, 2.8, 5.0, 2.7, 1.9, "gable", t2, "wood", base=0.3)]
    walls = kit.wall_run(10, 2.3, 0.5, "plaster" if song else "mud", t1)
    big = Shop(kit.tower(5, 3.7, 11, (4.0, 3.6), 3.4, t2, open_=True), 18.5, 11)
    shops(shop, 34, 285, chance=1.0 if song else 0.82)
    waterside(shop + [big], 31.5, gap=0.5, chance=0.97 if song else 0.74)
    if song:
        o = put(big.mesh, AVE - 27, 42.5, 0, 0)
    city((halls, sides, walls, sides), 58, 285, 0.98 if song else 0.78, (23, 23))
    city((halls, sides, walls, sides), 330, 2400, 0.9 if song else 0.68, (26, 26))
    if song:
        put(kit.city_wall(2200, 11.5, 0.26, 9.0, "rammed"), AVE, GATE_Y); put(kit.gatehouse(3, 11.5, 5.0, "brick", "tile-dark", storeys=2, wide=38), AVE, GATE_Y)
        palace = "tile-dark"
    else:
        put(kit.city_wall(2200, 13, 0.24, 10.0, "rammed", True), AVE, GATE_Y); put(kit.gatehouse(3, 13, 5.0, "rammed", "glaze-green", storeys=2, wide=38), AVE, GATE_Y)
        palace = "glaze-gold"
    for y, n, k in ((420, 7, 1.7), (510, 9, 2.0), (620, 7, 1.7)):
        put(H(n, 3.8, 11, 5.0, 4.6, "hip", palace, base=2.4), AVE, y, 0, 0, k)
        for sg in (-1, 1):
            put(H(7, 3.4, 7, 3.6, 2.6, "gable", palace, base=0.8), AVE + sg * 62, y, 0, sg * pi / 2, 1.3)
    put(kit.pagoda(56, 8.0, 13, "ashlar", "glaze-green" if song else "tile-old"), 150, 390); put(kit.pagoda(42, 6.6, 9, "brick", "tile-old"), -190, 460)
    plant([(x, 30.6 + float(bank(np.array(x * 0.8 + 9)))) for x in np.arange(-70, 70, 8.0) if abs(x - AVE) > 12 and rng.random() < (0.75 if song else 0.55)], willows if song else willows + trees, 0.7, 1.0)
    plant([(-49, 4.2), (-36, 6.6), (41, 5.6), (55, 4.0)], willows + trees, 0.75, 1.0)
    stalls = [kit.stall(i) for i in range(6)]
    for x in np.arange(-44, 48, 5.2):
        if abs(x - AVE) > 11 and rng.random() < (0.66 if song else 0.3):
            put(pick(stalls), x + rng.uniform(-1, 1), rng.uniform(2.6, 5.4), 0, rng.uniform(-0.3, 0.3) + (pi if rng.random() < 0.5 else 0))
    for y in np.arange(36, 200, 6.5):
        for sg in (-1, 1):
            if rng.random() < (0.6 if song else 0.28):
                put(pick(stalls), AVE + sg * rng.uniform(7.6, 9.2), y, 0.02, sg * pi / 2)
    fl = kit.flag(7)
    for y in np.arange(36, 160, 11):
        for sg in (-1, 1):
            put(fl, AVE + sg * 11.2, y + rng.uniform(-3, 3), 0, rng.uniform(0, tau))
    k = 1.0 if song else 0.45
    crowd(int(74 * k), -48, 52, 0.7, 7.6); crowd(int(250 * k), AVE - 8.5, AVE + 8.5, 0.6, 260); crowd(int(60 * k), -60, 60, 29.5, 31.5); crowd(int(26 * k), AVE - 3.8, AVE + 3.8, 9, 28)
    put(oxcart, AVE - 2.6, 5.0, 0.1, pi); put(oxcart, AVE + 3.2, 40, 0.1, 0); put(oxcart, AVE - 3.0, 66, 0.1, pi); put(horse, AVE + 2.6, 8, 0.12, 0); put(camel, AVE + 4.4, 52, 0.1, 0); put(camel, AVE + 4.2, 57, 0.1, 0.05); put(ox, -29, 6, 0, 1.0)
    fleet = ((-55, 13.4, 18, True, True), (-35, 13.4, 16, True, False), (-15, 13.4, 17, True, True), (25, 13.4, 15, True, False), (43, 13.4, 18, True, True))
    for i, (x, y, L, c, m) in enumerate(fleet):
        if song or i % 2:
            put(kit.boat(L, 3.5, c, m, not c), x, y + float(bank(np.array(float(x)))), 0, pi / 2 + rng.normal(0, 0.05)).location.z = WATER
    put(kit.flat_bridge(19, 11.0, 0.55, "ashlar"), AVE, 18.5)
    put(wellm, -24.5, 5.6)
elif ERA == "ming":
    halls = [H(5, 3.3, 7.4, 3.4, 2.5, "hip-gable", "tile-dark", base=0.7, wall="brick"), H(3, 3.4, 6.8, 3.2, 2.4, "flush", "tile", wall="brick"), H(5, 3.1, 7, 3.2, 2.4, "flush", "tile-dark", wall="brick")]
    sides = [H(3, 3.0, 5.0, 2.8, 2.0, "flush", "tile", base=0.3, wall="brick"), H(3, 2.9, 5.0, 2.7, 1.9, "flush", "tile-old", "wood", "brick", base=0.3)]
    walls = kit.wall_run(10, 2.6, 0.5, "brick", "tile")
    shop = [Shop(H(3, 3.2, 7, 3.3, 2.3, "flush", "tile", open_=True, wall="brick"), 9.6, 7), Shop(H(4, 3.0, 7.4, 3.2, 2.4, "flush", "tile-dark", "wood", open_=True, wall="brick"), 12, 7.4), Shop(kit.tower(3, 3.4, 8, (3.4, 2.9), 2.5, "tile", open_=True), 10.2, 8)]
    shops(shop, 34, 285, chance=0.92); waterside(shop[:2] + [Shop(h, 11, 7) for h in halls[1:]], 31.5, gap=1.2, chance=0.88)
    city((halls, sides, walls, sides), 58, 285, 0.92, (25, 26)); city((halls, sides, walls, sides), 330, 1500, 0.72, (28, 29))
    put(kit.city_wall(1700, 12.5, 0.13, 10.0, "brick", True, 0.05), AVE, GATE_Y); put(kit.gatehouse(1, 12.5, 5.4, "brick", "tile-dark", arch=True, storeys=2, wide=32), AVE, GATE_Y)
    for sg in (-1, 1):
        put(kit.tower(3, 3.6, 9, (3.6, 3.2), 3.0, "tile-dark"), AVE + sg * 170, GATE_Y, 12.5)
    put(kit.tower(5, 4.6, 14, (6, 5), 5.0, "tile-dark"), AVE, 180, 0, 0, 1.15)
    put(kit.pagoda(56, 8.0, 13, "brick", "tile-old"), 150, 380)
    plant([(x, 30.6 + float(bank(np.array(x * 0.8 + 9)))) for x in np.arange(-70, 70, 9) if abs(x - AVE) > 12 and rng.random() < 0.62], willows + trees, 0.7, 1.0)
    plant([(-50, 4.6), (-38, 6.4), (-21, 5.2), (37, 5.8), (52, 4.4)], trees + willows, 0.75, 1.05)
    stalls = [kit.stall(i) for i in range(5)]
    for x in np.arange(-44, 48, 7.0):
        if abs(x - AVE) > 11 and rng.random() < 0.4:
            put(pick(stalls), x, rng.uniform(2.6, 5.4), 0, rng.uniform(-0.3, 0.3))
    crowd(38, -48, 52, 0.7, 7.6); crowd(130, AVE - 8.5, AVE + 8.5, 0.6, 250); crowd(30, -60, 60, 29.5, 31.5); crowd(10, AVE - 3, AVE + 3, 10, 27)
    put(oxcart, AVE - 2.6, 4.6, 0.1, pi); put(horse, AVE + 3, 37, 0.1, 0); put(oxcart, AVE + 3, 60, 0.1, 0)
    for x, y, L, c, m in ((-44, 13.8, 16, True, True), (33, 13.8, 17, True, False), (53, 14.0, 13, False, False)):
        put(kit.boat(L, 3.2, c, m, not c), x, y, 0, pi / 2 + rng.normal(0, 0.05)).location.z = WATER
    put(kit.arch_bridge(5.8, 11.0, 24, 2.6), AVE, 18.5)
    put(wellm, 27, 5.0)
else:
    halls = [H(5, 3.3, 7, 3.3, 2.3, "flush", "tile", base=0.5, wall="brick"), H(3, 3.4, 6.6, 3.2, 2.2, "flush", "tile-old", wall="brick"), H(3, 3.2, 6, 3.0, 2.1, "flush", "tile", "wood", "brick")]
    sides = [H(3, 2.9, 4.8, 2.7, 1.8, "flush", "tile", base=0.3, wall="brick"), H(3, 2.8, 4.8, 2.6, 1.8, "flush", "tile-old", "wood", "mud", base=0.25)]
    walls = kit.wall_run(10, 2.3, 0.45, "mud", "tile-old")
    shop = [Shop(H(3, 3.2, 6.6, 3.2, 2.2, "flush", "tile", "wood", open_=True, wall="brick"), 9.6, 6.6), Shop(H(4, 3.0, 7, 3.1, 2.2, "flush", "tile-old", open_=True, wall="brick"), 12, 7)]
    # the canal has gone; yards and kitchen gardens stand where it ran
    for x in (-52, -27, 40, 63):
        compound(x, 27 + rng.uniform(-1, 2), 21, 20, halls, sides, walls, sides, 1.2)
    shops(shop, 16, 285, chance=0.8)
    city((halls, sides, walls, sides), 50, 285, 0.82, (26, 26)); city((halls, sides, walls, sides), 330, 1300, 0.6, (30, 31))
    put(kit.city_wall(1700, 10.5, 0.13, 10.0, "brick", True, 0.05), AVE, GATE_Y); put(kit.gatehouse(1, 10.5, 5.4, "brick", "tile", arch=True, storeys=1, wide=32), AVE, GATE_Y)
    put(kit.tower(5, 4.6, 14, (6, 5), 5.0, "tile"), AVE, 180, 0, 0, 1.1); put(kit.pagoda(54, 8.0, 13, "brick", "tile-old"), 150, 380)
    rows = [kit.tuft(120 + i, 60, 0.36, "leaf") for i in range(3)]
    for gx, gy, gw, gd in ((-31, 7, 26, 8), (33, 7.2, 24, 8)):
        for x in np.arange(gx - gw / 2, gx + gw / 2, 0.8):
            for y in np.arange(gy - gd / 2, gy + gd / 2, 0.42):
                if rng.random() < 0.9:
                    put(pick(rows if int(x / 6) % 2 else crop), x, y + rng.uniform(-0.1, 0.1), -0.03, rng.uniform(0, tau), rng.uniform(0.55, 0.95))
    plant([(-50, 4), (-13.5, 5), (18.5, 3.6), (52, 5), (-15, 15), (24, 16), (-39, 14), (52, 15)], trees + willows, 0.75, 1.1)
    crowd(20, -46, 50, 0.8, 9); crowd(76, AVE - 8, AVE + 8, 0.6, 240)
    put(oxcart, AVE - 2.8, 6, 0.1, pi); put(horse, AVE + 2.8, 14, 0.1, 0); put(oxcart, AVE + 3, 46, 0.1, 0); put(ox, 22, 9, 0, 1.4); put(wellm, -16.8, 9)
    for i in range(6):
        put(kit.heap(i), rng.uniform(40, 58), rng.uniform(12, 16), 0, 0, rng.uniform(0.7, 1.15))
# cypresses by the gate and through the far city
plant([(AVE + s * (24 + 7 * i), GATE_Y - 14 + rng.uniform(-2, 2)) for s in (-1, 1) for i in range(5)], cypresses, 0.9, 1.3)
plant([(x, y) for x, y in zip(rng.uniform(-700, 700, 500), rng.uniform(320, 1500, 500)) if seen(x, y)], trees + cypresses, 0.8, 1.4)
print("laid out", len(bpy.data.objects), round(time.time() - t0, 1), flush=True)


# ---------------------------------------------------------------- two exposures
def save(name, spp):
    s = S.render.image_settings
    s.file_format, s.color_mode, s.color_depth, s.exr_codec = "OPEN_EXR", "RGBA", "16", "ZIP"
    S.render.filepath = str(OUT / name)
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(str(OUT / name), check_existing=False)
    im.colorspace_settings.name = "Non-Color"
    px = np.empty(im.size[0] * im.size[1] * 4, "f")
    im.pixels.foreach_get(px)
    np.save(OUT / name.replace(".exr", ".npy"), px.reshape(im.size[1], im.size[0], 4)[::-1].astype("f2"))
    bpy.data.images.remove(im)
    (OUT / name).unlink()
    print(name, round(time.time() - t0, 1), flush=True)


if not os.getenv("KEY"):
    save(f"{ERA}.exr", SPP)
m = Net("Key")
z = m.math("ADD", m.xyz(m.world())[2], 20.0)
info = m.n("ObjectInfo")
kind = info.outputs["Object Index"]
em = m.n("Emission", {"Color": m.n("CombineColor", {0: z, 1: info.outputs["Random"], 2: kind}).outputs[0], "Strength": 1.0})
m.put(em, m.t.nodes["Material Output"].inputs[0])
bpy.context.view_layer.material_override = m.m
C.use_denoising, C.use_adaptive_sampling, C.samples = False, False, 1
C.pixel_filter_type, C.filter_width = "BOX", 0.01
C.sample_clamp_direct = C.sample_clamp_indirect = 0
S.world.node_tree.nodes["Background"].inputs[1].default_value = 0
sun.hide_render = True
save(f"{ERA}-key.exr", 1)
