"""Two pieces of ground for the report, dug open and lifted out: .astro/deep/platform.png and gate.png.

    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I tools/kaifeng/deep/plates.py platform gate

platform  Jinglong Gate (evidence J1-J3): one T-shaped base. Its south end lies on the older city wall,
          its north end lies under the wall of the Jin palace enclosure.
gate      Shuntian Gate (G1-G2): one Later Zhou passage; on its footings three Song passages; over them
          more than 5 m of road earth, taken away on the left and left standing on the right.
What lies on what is from the records. Lengths, heights and colours are not: the page says so.
"""
import bpy, sys, os
import numpy as np
from math import sin, cos, pi, radians
from pathlib import Path
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kit
from kit import srgb, Net, Build

OUT = Path(__file__).resolve().parents[3] / ".astro/deep"
SPP, SIZE = int(os.getenv("SPP", 160)), int(os.getenv("SIZE", 1912))
G = np.random.default_rng(642).normal(size=(3, 24, 24, 24)).astype("f")


def vnoise(p, k, c):
    """smooth noise at p (…, 3), `k` metres to a cell"""
    q = p / k
    i = np.floor(q).astype(int)
    f = q - i
    f = f * f * (3 - 2 * f)
    out = 0
    for a in (0, 1):
        for b in (0, 1):
            for d in (0, 1):
                w = (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if d else 1 - f[..., 2])
                out = out + w * G[c][(i[..., 0] + a) % 24, (i[..., 1] + b) % 24, (i[..., 2] + d) % 24]
    return out


def worn(P, amp):
    """the same point always moves the same way, so faces that share an edge keep it"""
    d = np.stack([0.6 * vnoise(P + 7 * c, 1.7, c) + 0.3 * vnoise(P + 3 * c, 0.5, c) + 0.14 * vnoise(P, 0.17, c) for c in range(3)], -1)
    return P + d * amp


def slab(b, x, y, z, mat, amp=0.14, step=0.16, batter=0.0, skip="", top=None):
    """a lump of earth: x, y, z each (from, to). `skip`: sides that meet another lump. `top(x, y)`: added height"""
    (x0, x1), (y0, y1), (z0, z1) = x, y, z
    n = lambda a, c: np.linspace(a, c, max(2, int(abs(c - a) / step) + 1))
    lean = lambda Z: batter * (Z - z0)
    faces = {"s": (n(x0, x1), n(z0, z1), 0), "n": (n(x1, x0), n(z0, z1), 1), "w": (n(y1, y0), n(z0, z1), 2), "e": (n(y0, y1), n(z0, z1), 3)}

    def pinch(X, Y, Z):
        l = lean(Z)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        X = np.where(X < cx, X + l * ("w" not in skip), X - l * ("e" not in skip))
        Y = np.where(Y < cy, Y + l * ("s" not in skip), Y - l * ("n" not in skip))
        if top is not None:
            Z = Z + top(X, Y) * np.clip((Z - z0) / (z1 - z0), 0, 1) ** 6
        return np.stack([X, Y, Z], -1)

    for k, (u, v, side) in faces.items():
        if k in skip:
            continue
        U, V = np.meshgrid(u, v)
        P = pinch(U, np.full_like(U, y0 if side == 0 else y1), V) if side < 2 else pinch(np.full_like(U, x0 if side == 2 else x1), U, V)
        b.grid(worn(P, amp), mat)
    X, Y = np.meshgrid(n(x0, x1), n(y0, y1))
    b.grid(worn(pinch(X, Y, np.full_like(X, z1)), amp), mat)


def rammed(name, dark, mid, pale, line, per=8.0, wear=0.5):
    """pounded earth in even courses, a hollow line between them"""
    s = Net(name)
    p = s.xyz(s.world())
    warp = s.math("MULTIPLY", s.noise(0.35, detail=4), 0.22)
    lev = s.math("MULTIPLY", s.math("ADD", p[2], warp), per)
    band = s.math("PINGPONG", lev, 0.5)
    each = s.n("TexWhiteNoise", {"W": s.math("FLOOR", s.math("ADD", lev, 0.5))}, noise_dimensions="1D").outputs[0]
    grain = s.noise(6, detail=10, rough=0.76)
    c = s.ramp(s.math("ADD", s.math("MULTIPLY", grain, 0.72), s.math("MULTIPLY", s.noise(0.4, detail=5), 0.3)), [(0.36, srgb(dark)), (0.52, srgb(mid)), (0.7, srgb(pale))])
    c = s.mix(0.8, c, s.ramp(each, [(0, (0.84, 0.83, 0.82)), (1, (1.14, 1.13, 1.1))]), "MULTIPLY")
    side = s.span(s.math("ABSOLUTE", s.xyz(s.n("NewGeometry").outputs["Normal"])[2]), 0.45, 0.8, 1.0, 0.0)
    c = s.mix(s.math("MULTIPLY", s.span(band, 0.0, 0.14, 0.62, 0.0), side), c, srgb(line))
    c = s.mix(s.math("MULTIPLY", s.span(s.noise(0.9, detail=8, rough=0.7), 0.54, 0.7), wear), c, srgb("#6f6248"))
    return s.done(c, 0.97, s.bump(s.math("ADD", grain, s.math("MULTIPLY", s.math("MULTIPLY", band, side), 1.2)), 0.05, 0.9), 0.08)


def layers(name, stops, thin=5.0, grey=0.0):
    """earth laid down in thin sheets; `stops`: (height, colour) from below, for its general run"""
    s = Net(name)
    p = s.xyz(s.world())
    z = s.math("ADD", p[2], s.math("MULTIPLY", s.math("SUBTRACT", s.noise(0.16, detail=5), 0.5), 0.8))
    lo, hi = stops[0][0], stops[-1][0]
    base = s.ramp(s.span(z, lo, hi), [((h - lo) / (hi - lo), srgb(c)) for h, c in stops])
    sheet = s.noise(1.0, s.stretch(s.world(), (0.22, 0.22, thin)), 8, 0.72)
    grain = s.noise(5, detail=9, rough=0.75)
    c = s.mix(0.9, base, s.ramp(sheet, [(0.32, (0.52, 0.5, 0.48)), (0.48, (0.95, 0.94, 0.92)), (0.66, (1.36, 1.32, 1.24))]), "MULTIPLY")
    c = s.mix(0.6, c, s.ramp(grain, [(0.35, (0.72, 0.7, 0.68)), (0.65, (1.18, 1.16, 1.12))]), "MULTIPLY")
    return s.done(c, 0.97, s.bump(s.math("ADD", s.math("MULTIPLY", sheet, 0.8), s.math("MULTIPLY", grain, 0.5)), 0.05, 0.9), 0.08)


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = bpy.context.scene
    S.render.engine = "CYCLES"
    P = bpy.context.preferences.addons["cycles"].preferences
    P.compute_device_type = "OPTIX"
    P.get_devices()
    for d in P.devices:
        d.use = d.type == "OPTIX"
    S.cycles.device, S.cycles.samples, S.cycles.use_denoising, S.cycles.max_bounces = "GPU", SPP, True, 5
    S.render.film_transparent = True
    S.view_settings.view_transform = "Standard"
    kit.MAT.clear()
    kit.materials()
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    S.collection.objects.link(sun)
    sun.data.energy, sun.data.color, sun.data.angle = 5.4, srgb("#fff0d6"), radians(1.2)
    a, e = radians(-58), radians(40)
    sun.rotation_euler = Vector((-sin(a) * cos(e), cos(a) * cos(e), -sin(e))).to_track_quat("-Z", "Y").to_euler()
    w = S.world = bpy.data.worlds.new("Sky")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (*srgb("#b6c8e0"), 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.9
    return S


def link(b, name, smooth=()):
    o = bpy.data.objects.new(name, b.mesh(name, smooth))
    bpy.context.scene.collection.objects.link(o)
    return o


def put(mesh, x, y, z, yaw=0.0, k=1.0):
    o = bpy.data.objects.new(mesh.name, mesh)
    o.location, o.rotation_euler, o.scale = (x, y, z), (0, 0, yaw), (k, k, k)
    bpy.context.scene.collection.objects.link(o)


def shoot(S, name, at, wide, high, yaw, down, marks):
    """a level-headed view from `down` degrees above; prints where each mark lands, in % of the picture"""
    cam = bpy.data.objects.new("Eye", bpy.data.cameras.new("Eye"))
    S.collection.objects.link(cam)
    S.camera = cam
    yw, dn, R = radians(yaw), radians(down), 170.0
    cam.data.lens, cam.data.sensor_width, cam.data.clip_end = 36 * R / wide, 36, 900
    d = Vector((sin(yw) * cos(dn), -cos(yw) * cos(dn), sin(dn)))
    cam.location = Vector(at) + d * R
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    S.render.resolution_x, S.render.resolution_y = SIZE, round(SIZE * high / wide)
    bpy.context.view_layer.update()
    from bpy_extras.object_utils import world_to_camera_view as see
    for k, p in marks.items():
        q = see(S, cam, Vector(p))
        print("MARK", name, k, round(q.x * 100, 1), round(100 - q.y * 100, 1))
    S.render.filepath = str(OUT / f"{name}.png")
    bpy.ops.render.render(write_still=True)


def platform():
    S = setup()
    ground = layers("Field", [(-3.6, "#6f5236"), (-2.6, "#a8845a"), (-1.6, "#c5a274"), (-0.9, "#7d6144"), (0.1, "#b8966a")], 4.0)
    old = rammed("Old wall", "#6d4f30", "#96713f", "#b8935c", "#4b341e")
    song = rammed("Platform", "#a08c68", "#c8b78f", "#e4d7b5", "#77654a", 7.0, 0.25)
    jin = rammed("Jin wall", "#694a3a", "#8f6750", "#b58d72", "#46302a", 8.0, 0.4)
    b = Build()
    slab(b, (-23, 23), (-13, 19), (-3.4, 0), ground, 0.10, 0.2, top=lambda X, Y: 0.12 * np.sin(X * 0.5) * np.cos(Y * 0.4))
    # the older wall, worn to a low bank; the platform's stem comes over it from the north
    slab(b, (-21.5, 21.5), (-9.4, -2.6), (-0.3, 3.2), old, 0.30, 0.14, 0.16, top=lambda X, Y: 0.35 * np.sin(X * 0.31 + 1) + 0.2 * np.sin(X * 0.9))
    slab(b, (-5.2, 5.2), (-7.4, 4.2), (-0.2, 5.0), song, 0.13, 0.14, 0.03, "n")
    slab(b, (-14.5, 14.5), (4.2, 15.5), (-0.2, 5.0), song, 0.13, 0.14, 0.03)
    # two rows of stone bases, where its pillars stood
    r = np.random.default_rng(5)
    for x in np.arange(-3.4, 3.5, 3.4):
        for y in (-5.6, -2.2, 1.2):
            b.box((x - 0.42, y - 0.42, 5.0), (x + 0.42, y + 0.42, 5.16 + r.uniform(0, 0.05)), "ashlar", 0.03, r.normal(0, 0.05))
    slab(b, (-21.5, 21.5), (9.6, 14.0), (-0.3, 8.6), jin, 0.26, 0.14, 0.05, top=lambda X, Y: 0.45 * np.sin(X * 0.27 + 2) + 0.2 * np.sin(X * 0.8))
    link(b, "Platform")
    shoot(S, "platform", (0.4, 2.6, 0.9), 57, 36.5, 27, 32, {"north": (3.0, 9.55, 5.1), "base": (-12.2, 6.8, 5.0), "south": (0.6, -7.45, 3.5), "old": (14, -9.0, 1.6), "jin": (-15, 9.4, 6.6)})


def gate():
    S = setup()
    ground = layers("Field", [(-4.4, "#6f5236"), (-3.6, "#a8845a"), (-2.9, "#c5a274"), (-2.2, "#8a6c4b"), (-1.7, "#b8966a")], 4.0)
    zhou = rammed("Later Zhou", "#5b4634", "#7d6249", "#9c8061", "#3a2b1e", 8.0, 0.3)
    song = rammed("Song gate", "#a08a63", "#c6b288", "#e2d3ab", "#75614a", 7.0, 0.25)
    road = layers("Road earth", [(-0.2, "#7d6247"), (0.9, "#a98a64"), (1.8, "#6f563f"), (2.7, "#b2946d"), (3.7, "#7c6148"), (4.6, "#b99a72"), (5.6, "#967757")], 11.0)
    b = Build()
    slab(b, (-26, 26), (-12, 13), (-4.6, -1.9), ground, 0.10, 0.2)
    # Later Zhou: two footings and one way between; they reach further out than what was built on them
    for x0, x1 in ((-22.5, -2.6), (2.6, 22.5)):
        slab(b, (x0, x1), (-8.8, 9.8), (-2.2, 0), zhou, 0.16, 0.15, 0.04)
    slab(b, (-2.8, 2.8), (-9.4, 9.8), (-2.2, -1.55), road, 0.05, 0.15, 0, "ew", top=lambda X, Y: -0.10 * np.exp(-(((np.abs(X) - 0.8) / 0.16) ** 2)))
    slab(b, (-2.8, 2.8), (-6.1, 9.8), (-1.7, -0.06), road, 0.05, 0.15, 0, "ew")  # the old way, filled before the new gate went up
    # Northern Song: four piers and three ways
    ways, half = (-8.6, 0.0, 8.6), 2.5
    ends = [-20.5, *[v for w in ways for v in (w - half, w + half)], 20.5]
    r = np.random.default_rng(9)
    for i in range(4):
        h = [3.4, 2.7, 3.2, 3.6][i]
        slab(b, (ends[2 * i], ends[2 * i + 1]), (-5.4, 6.8), (-0.1, h), song, 0.18, 0.14, 0.03, top=lambda X, Y: 0.3 * np.sin(X * 0.5 + Y * 0.3))
    for w in ways:
        slab(b, (w - half - 0.1, w + half + 0.1), (-6.4, 7.4), (-0.1, 0.16), road, 0.04, 0.15, 0, "ew", top=lambda X, Y, w=w: -0.12 * np.exp(-(((np.abs(X - w) - 0.8) / 0.16) ** 2)))
        for s in (-1, 1):  # stone sills along the passage walls, sockets for the timbers
            for y in np.arange(-4.9, 6.2, 1.12):
                b.box((w + s * (half - 0.22) - 0.3, y, 0.1), (w + s * (half - 0.22) + 0.3, y + 1.06, 0.42 + r.uniform(0, 0.03)), "ashlar", 0.02)
    # the road that people went on using, still standing over the eastern half
    slab(b, (4.4, 22.6), (-6.6, 8.2), (0.0, 5.6), road, 0.13, 0.12, 0.05, top=lambda X, Y: -0.16 * np.exp(-(((np.abs(Y - 0.6) - 0.75) / 0.18) ** 2)) - 0.13 * np.exp(-(((np.abs(Y - 3.9) - 0.75) / 0.18) ** 2)))
    link(b, "Gate")
    put(kit.beast("ox", True), 12.5, 0.6, 5.62, pi / 2)
    for i, (x, y, a) in enumerate(((9.2, -2.6, 1.2), (10.1, -2.9, 1.7), (17.5, 3.6, -1.4), (18.6, -1.2, 1.5), (7.4, 5.6, 0.4))):
        put(kit.person(i, hat=i % 3, load=[None, "pole", None, None, "umbrella"][i]), x, y, 5.6, a)
    shoot(S, "gate", (0, 0.4, 0.3), 59.5, 34, -24, 30, {"road": (4.45, -5.6, 3.0), "top": (14.5, -6.4, 5.6), "song": (-8.6, -5.5, 0.6), "song2": (-14, -5.4, 2.4), "zhou": (0, -8.9, -1.4), "zhou2": (-12, -8.85, -1.0)})


for w in sys.argv[1:] or ["platform", "gate"]:
    {"platform": platform, "gate": gate}[w]()
