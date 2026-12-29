"""One operator's place on the switchboard: a brass jack, a lamp and a blank name slip on a bar of hard rubber.

    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I -X utf8 tools/switchboard/cell.py <work folder>

Six places side by side, seen straight on, each PX by PY millimetres: three with an opal lamp cap, one amber, one amber
with a bar across it, one left blank. Rendered once for each light on its own, so the page can mix them:
top (the lamps of the room, above and in front), side (sky through a window on the left), sun (from the upper left),
own (its own lamp), near (red: the lamp of the place on its left, green: right, blue: above).
Env: RES (pixels to a place), SPP."""
import bpy, os, sys, time
import numpy as np
from math import cos, pi, radians, sin, tau
from pathlib import Path
from mathutils import Vector
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "kaifeng/deep"))
from kit import Build, Net, srgb

OUT = Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
RES, SPP = int(os.getenv("RES", 512)), int(os.getenv("SPP", 200))
PX, PY, KINDS = 12.7, 21.0, ("opal", "opal", "opal", "amber", "barred", "blank")
JACK, LAMP, SLIP = 5.05, -2.95, -8.5  # heights of the three parts above the middle of the place
t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.engine = "CYCLES"
P = bpy.context.preferences.addons["cycles"].preferences; P.compute_device_type = "OPTIX"; P.get_devices()
for d in P.devices: d.use = d.type == "OPTIX"
C = S.cycles; C.device, C.samples, C.use_denoising, C.denoiser = "GPU", SPP, True, "OPENIMAGEDENOISE"
C.max_bounces, C.diffuse_bounces, C.glossy_bounces = 6, 4, 4
S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = RES * len(KINDS), round(RES * PY / PX), 100
S.view_settings.view_transform = "Raw"


def put(me, name="o", at=(0, 0, 0)):
    o = bpy.data.objects.new(name, me); o.location = at; S.collection.objects.link(o); return o


def lathe(name, prof, mat, n=96):
    """a profile of (radius, height) turned about the z axis"""
    a = np.linspace(0, tau, n + 1); p = np.array(prof, float)
    V = np.stack([p[:, 0][:, None] * np.cos(a), p[:, 0][:, None] * np.sin(a), np.broadcast_to(p[:, 1][:, None], (len(p), n + 1))], -1)
    b = Build(); b.grid(V, mat, flip=False); me = b.mesh(name, ()); me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool)); return me


# ---------------------------------------------------------------- materials
def rubber():
    """hard rubber: black, going brown where the light has been at it, polished by sleeves, dusty in the corners"""
    s = Net("Rubber"); w = s.world()
    big, mid, fine = s.noise(0.05, w, 4, 0.6), s.noise(0.45, w, 7, 0.65), s.noise(5.0, w, 5, 0.7)
    hair = s.noise(1.6, s.stretch(w, (0.12, 2.6, 1)), 5, 0.75); hair2 = s.noise(2.2, s.stretch(w, (2.2, 0.16, 1)), 4, 0.75)
    c = s.ramp(s.math("ADD", s.math("MULTIPLY", big, 0.5), s.math("MULTIPLY", mid, 0.5)), [(0.35, (0.010, 0.0088, 0.008)), (0.55, (0.014, 0.0118, 0.0100)), (0.72, (0.021, 0.0165, 0.0130))])
    dust = s.span(fine, 0.66, 0.80, 0, 0.22)
    c = s.mix(dust, c, (0.11, 0.095, 0.075))
    c = s.mix(s.span(hair, 0.66, 0.74, 0, 0.35), c, (0.07, 0.06, 0.05))
    r = s.math("ADD", s.span(mid, 0.3, 0.7, 0.27, 0.34), s.span(fine, 0.55, 0.8, 0, 0.10))
    h = s.math("ADD", s.math("MULTIPLY", mid, 0.35), s.math("ADD", s.math("MULTIPLY", hair, 0.35), s.math("MULTIPLY", hair2, 0.3)))
    return s.done(c, r, s.bump(h, 0.022, 0.45), 0.42)


def brass(name, bright, worn, dull, rough):
    s = Net(name); o = s.obj(); w = s.world()
    f, g = s.noise(0.9, w, 8, 0.7), s.noise(5.5, w, 6, 0.72)
    turn = s.n("TexNoise", {"Scale": 1.0, "Detail": 3}); x, y, z = s.xyz(o)
    rad = s.math("SQRT", s.math("ADD", s.math("MULTIPLY", x, x), s.math("MULTIPLY", y, y)))
    s.put(s.n("CombineXYZ", {0: s.math("MULTIPLY", rad, 16.0), 1: s.math("MULTIPLY", z, 16.0)}).outputs[0], turn.inputs["Vector"])
    ao = s.n("AmbientOcclusion", {"Distance": 1.3}, samples=8).outputs["AO"]
    grime = s.math("MULTIPLY", s.span(ao, 0.35, 0.85, 1.0, 0.0), 0.75)
    c = s.ramp(s.math("ADD", s.math("MULTIPLY", f, 0.6), s.math("MULTIPLY", g, 0.4)), [(0.36, srgb(dull)), (0.52, srgb(bright)), (0.7, srgb(worn))])
    c = s.mix(grime, c, srgb("#2e2010"))
    r = s.math("ADD", s.span(g, 0.35, 0.7, rough, rough + 0.22), s.math("MULTIPLY", grime, 0.3))
    h = s.math("ADD", s.math("MULTIPLY", turn.outputs[0], 0.6), s.math("MULTIPLY", g, 0.4))
    return s.done(c, r, s.bump(h, 0.02, 0.5), 0.5, Metallic=s.math("SUBTRACT", 1.0, s.math("MULTIPLY", grime, 0.6)))


def cap(name, light, dark, glow, bar=False):
    """the glass over a lamp; `glow` is only seen when the lamp is on"""
    s = Net(name); x, y, z = s.xyz(s.obj()); w = s.world()
    r = s.math("SQRT", s.math("ADD", s.math("MULTIPLY", x, x), s.math("MULTIPLY", y, y)))
    f = s.noise(0.7, w, 5, 0.6)
    c = s.mix(s.span(f, 0.35, 0.7), srgb(light), srgb(dark))
    c = s.mix(s.span(r, 2.3, 3.2, 0, 0.45), c, tuple(q * 0.45 for q in srgb(dark)))
    line = s.span(s.math("ABSOLUTE", y), 0.42, 0.50, 1.0, 0.0) if bar else 0.0
    if bar: c = s.mix(line, c, (0.012, 0.010, 0.009))
    # the filament is a little above the middle and off to one side
    dx, dy = s.math("SUBTRACT", x, 0.25), s.math("SUBTRACT", y, 0.35)
    q = s.math("SQRT", s.math("ADD", s.math("MULTIPLY", dx, dx), s.math("MULTIPLY", s.math("MULTIPLY", dy, dy), 1.5)))
    e = s.math("ADD", s.span(q, 0.0, 3.4, 0.95, 0.34), s.math("MULTIPLY", s.span(q, 0.0, 1.5, 1.0, 0.0), 0.75))
    if bar: e = s.math("MULTIPLY", e, s.math("SUBTRACT", 1.0, s.math("MULTIPLY", line, 0.93)))
    m = s.done(c, 0.16, s.bump(f, 0.03, 0.4), 0.5, **{"Subsurface Weight": 0.35, "Subsurface Radius": (1.4, 1.0, 0.7), "Subsurface Scale": 1.0, "Coat Weight": 0.6, "Coat Roughness": 0.05})
    s.put(srgb(glow), s.bsdf.inputs["Emission Color"]); s.put(s.math("MULTIPLY", e, s.n("ObjectInfo").outputs["Alpha"]), s.bsdf.inputs["Emission Strength"])
    return m


def paper():
    s = Net("Paper"); w = s.world()
    f, g = s.noise(0.35, w, 6, 0.65), s.noise(3.2, w, 7, 0.75)
    c = s.ramp(s.math("ADD", s.math("MULTIPLY", f, 0.6), s.math("MULTIPLY", g, 0.4)), [(0.34, srgb("#a98f62")), (0.5, srgb("#dccba2")), (0.66, srgb("#efe4c6"))])
    return s.done(c, 0.55, s.bump(g, 0.015, 0.5), 0.35, **{"Coat Weight": 0.55, "Coat Roughness": 0.12})


RUB, BRS, INN = rubber(), brass("Brass", "#c99a4e", "#f0cf8d", "#8b6530", 0.20), brass("Bore", "#a87b3c", "#dcb670", "#5f431d", 0.34)
NIC = brass("Nickel", "#b7b0a1", "#cfc8b8", "#9b9486", 0.24)
CAPS = {"opal": cap("Opal", "#f3eee0", "#ddd3bd", "#ffd9a0"), "amber": cap("Amber", "#b4581a", "#8a3b0e", "#ff9a38"), "barred": cap("Barred", "#b4581a", "#8a3b0e", "#ff9a38", True)}
PAP = paper(); DARK = Net("Dark").done((0.004, 0.0035, 0.003), 0.9)

# ---------------------------------------------------------------- the parts
q = lambda r0, z0, r, a, b, n=8: [(r0 + r * cos(t), z0 + r * sin(t)) for t in np.linspace(a, b, n)]
JACKM = lathe("Jack", [(4.02, -0.3), (4.02, 0.25)] + q(3.74, 0.25, 0.28, 0, pi / 2) + [(3.58, 0.5)] + [(3.52, 0.66)] + q(3.24, 1.04, 0.34, 0, pi) + [(2.88, 0.7), (2.86, -1.2)], BRS)
BORE = lathe("Bore", [(2.86, -1.2), (2.85, -3.0), (2.70, -3.2), (2.68, -9), (2.2, -9.2), (2.15, -15), (0, -15)], INN)
RIM = lathe("Rim", [(3.54, -0.3), (3.54, 0.28)] + q(3.36, 0.28, 0.18, 0, pi / 2) + [(3.14, 0.46), (3.06, 0.30), (3.06, -0.6)], NIC)
dome = [(3.05 * sin(t), 0.12 + 1.10 * cos(t)) for t in np.linspace(pi / 2, 0, 22)]
CAPM = {k: lathe("Cap" + k, [(3.05, -0.6)] + dome, m) for k, m in CAPS.items()}


def bar_mesh():
    """a row of the board: one bar of rubber the width of the picture and more, its long edges rounded, holes through it"""
    n = len(KINDS); w = (n + 6) * PX; e = 0.5
    prof = [(-PY / 2 + 0.10, -3)] + [(-PY / 2 + 0.10 + e - e * cos(t), -e + e * sin(t)) for t in np.linspace(0, pi / 2, 7)]
    prof += [(y, 0.0) for y in np.linspace(-PY / 2 + 0.9, PY / 2 - 0.9, 30)] + [(PY / 2 - 0.10 - e + e * sin(t), -e + e * cos(t)) for t in np.linspace(0, pi / 2, 7)] + [(PY / 2 - 0.10, -3)]
    xs = np.array([-w / 2, w / 2]); V = np.array([[(x, y, z) for x in xs] for y, z in prof])
    b = Build(); b.grid(V, RUB, flip=True); return b.mesh("Bar", ())


def slip():
    b = Build(); w, h = 4.35, 0.92; b.grid(np.array([[[-w, -h, 0.12], [w, -h, 0.12]], [[-w, h, 0.12], [w, h, 0.12]]], float), PAP); return b.mesh("Slip", ())


def frame():
    """the thin metal holder round a name slip"""
    b = Build(); W, H, t = 4.72, 1.28, 0.36
    ring = lambda a, z: np.array([(-W + a, -H + a, z), (W - a, -H + a, z), (W - a, H - a, z), (-W + a, H - a, z), (-W + a, -H + a, z)], float)
    b.grid(np.stack([ring(0, -0.2), ring(0, 0.22), ring(0.10, 0.34), ring(t - 0.08, 0.34), ring(t, 0.22), ring(t, 0.05)]), NIC, flip=False); return b.mesh("Holder", ())


BAR, SL, FR = bar_mesh(), slip(), frame()
def holes(row_y):
    """dark wells under the jacks and lamps, so nothing of the bar shows through them"""
    b = Build()
    return b


lamps = {}
rng = np.random.default_rng(714)
n = len(KINDS)
for r in (-2, -1, 0, 1, 2):
    y0 = r * PY; put(BAR, "Bar", (0, y0, 0))
    for i in range(-3, n + 3):
        x0 = (i - (n - 1) / 2) * PX; k = KINDS[i] if 0 <= i < n and r == 0 else ("opal", "opal", "amber")[(i * 7 + r * 5) % 3]
        if k == "blank": continue
        a = rng.uniform(0, tau)
        put(JACKM, "Jack", (x0, y0 + JACK, 0)).rotation_euler.z = a; put(BORE, "Bore", (x0, y0 + JACK, 0)).rotation_euler.z = a + 1
        put(RIM, "Rim", (x0, y0 + LAMP, 0)); o = put(CAPM[k], "Cap", (x0, y0 + LAMP, 0)); o.color = (1, 1, 1, 0); lamps[i, r] = o
        put(SL, "Slip", (x0, y0 + SLIP, 0)); put(FR, "Holder", (x0, y0 + SLIP, 0))
# holes are cut by a shader trick: rubber lets the ray through where a jack or a lamp sits
m = Net.__new__(Net); m.m, m.t, m.bsdf = RUB, RUB.node_tree, RUB.node_tree.nodes["Principled BSDF"]
px, py, _ = m.xyz(m.n("NewGeometry").outputs["Position"])
fx = m.math("SUBTRACT", m.math("PINGPONG", m.math("ADD", px, 0.0 if n % 2 == 0 else PX / 2), PX / 2), 0.0)  # distance to the nearest edge between places, 0..PX/2
dx = m.math("SUBTRACT", PX / 2, fx)
wy = m.math("SUBTRACT", m.math("FLOORED_MODULO", m.math("ADD", py, PY / 2), PY), PY / 2)
gone = 0.0
for cy, rr in ((JACK, 3.6), (LAMP, 3.3)):
    d = m.math("SUBTRACT", wy, cy); dist = m.math("SQRT", m.math("ADD", m.math("MULTIPLY", dx, dx), m.math("MULTIPLY", d, d)))
    gone = m.math("MAXIMUM", gone, m.math("LESS_THAN", dist, rr))
bx0 = (KINDS.index("blank") - (n - 1) / 2) * PX
blank = m.math("MULTIPLY", m.math("LESS_THAN", m.math("ABSOLUTE", m.math("SUBTRACT", px, bx0)), PX / 2), m.math("LESS_THAN", m.math("ABSOLUTE", py), PY / 2))
gone = m.math("MULTIPLY", gone, m.math("SUBTRACT", 1.0, blank))
m.put(m.math("SUBTRACT", 1.0, gone), m.bsdf.inputs["Alpha"])
b = Build(); b.grid(np.array([[[-200, -200, -3.2], [200, -200, -3.2]], [[-200, 200, -3.2], [200, 200, -3.2]]], float), DARK); put(b.mesh("Back", ()))

# ---------------------------------------------------------------- the lights
cam = bpy.data.objects.new("Eye", bpy.data.cameras.new("Eye")); S.collection.objects.link(cam); S.camera = cam
cam.data.type, cam.data.ortho_scale, cam.location = "ORTHO", PX * n, (0, 0, 200)


def area(name, d, dist, w, h, power):
    v = Vector(d).normalized(); l = bpy.data.lights.new(name, "AREA"); l.shape, l.size, l.size_y, l.energy = "RECTANGLE", w, h, power
    o = bpy.data.objects.new(name, l); o.location = v * dist; o.rotation_euler = (-v).to_track_quat("-Z", "Y").to_euler(); S.collection.objects.link(o); return o


# areas are wide, as the ceiling lamps and the window of a room are, and far enough off to light every place alike
TOP = [area("Top", (0.15, 0.80, 0.62), 1500, 900, 420, 5.2e7), area("Fill", (0.1, 0.1, 1), 2200, 2600, 1700, 1.6e7)]
SIDE = [area("Window", (-0.80, 0.26, 0.55), 1500, 700, 1050, 5.2e7), area("Bounce", (0.6, -0.2, 0.8), 2200, 2400, 1700, 0.8e7)]
for o in (TOP[1], SIDE[1]): o.visible_glossy = False  # the room behind the eye is dim; only its light counts
TOP[0].visible_glossy = SIDE[0].visible_glossy = True
bulb = bpy.data.objects.new("Bulb", bpy.data.lights.new("Bulb", "POINT")); bulb.data.shadow_soft_size, bulb.data.energy, bulb.visible_camera, bulb.visible_glossy = 2.4, 760.0, False, True; S.collection.objects.link(bulb)
sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN")); sun.data.energy, sun.data.angle = 3.4, radians(1.3); S.collection.objects.link(sun)
sun.rotation_euler = Vector((0.60, -0.50, -0.62)).to_track_quat("-Z", "Y").to_euler()
W = S.world = bpy.data.worlds.new("Room"); W.use_nodes = True; bg = W.node_tree.nodes["Background"]; bg.inputs[0].default_value = (1, 1, 1, 1)


def shoot(name, lights, world=0.0, lit=(), spp=SPP):
    for o in (*TOP, *SIDE, sun): o.hide_render = o not in lights
    bg.inputs[1].default_value = world
    one = len(lit) == 1; bulb.hide_render = not one
    if one: bulb.location = lamps[lit[0]].location + Vector((0, 0, 4.6)); bulb.data.color = srgb('#ffd9a0') if KINDS[max(0, min(n - 1, lit[0][0]))] == 'opal' or not 0 <= lit[0][0] < n else srgb('#ff9a38')
    for k, o in lamps.items(): o.color = (1, 1, 1, 1 if k in lit else 0)
    C.samples = spp
    s = S.render.image_settings; s.file_format, s.color_mode, s.color_depth = "OPEN_EXR", "RGB", "16"
    S.render.filepath = str(OUT / f"{name}.exr"); bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(str(OUT / f"{name}.exr")); im.colorspace_settings.name = "Non-Color"
    px_ = np.empty(im.size[0] * im.size[1] * 4, "f"); im.pixels.foreach_get(px_)
    a = px_.reshape(im.size[1], im.size[0], 4)[::-1, :, :3].copy(); bpy.data.images.remove(im); (OUT / f"{name}.exr").unlink()
    print(name, a.shape, "mean", a.mean((0, 1)).round(4), "max", a.max().round(2), f"{time.time() - t0:.0f}s", flush=True); return a


out = {"top": shoot("top", TOP, 0.02), "side": shoot("side", SIDE, 0.012), "sun": shoot("sun", [sun], 0.0)}
if not os.getenv("ONLY3"):
    # each lamp by itself: what it does to its own place, to the ones beside it and to the one below
    own = np.zeros_like(out["top"]); near = np.zeros_like(own); cut = lambda i: slice(i * RES, (i + 1) * RES); L = np.array([0.3, 0.55, 0.15], "f")
    for i in range(-1, n + 1):
        a = shoot(f"lamp{i}", [], 0.0, [(i, 0)], max(64, SPP // 2)) if (i, 0) in lamps else np.zeros_like(own)
        if 0 <= i < n: own[:, cut(i)] = a[:, cut(i)]
        if 0 <= i + 1 < n: near[:, cut(i + 1), 0] = a[:, cut(i + 1)] @ L
        if 0 <= i - 1 < n: near[:, cut(i - 1), 1] = a[:, cut(i - 1)] @ L
    # the lamp above falls on every place alike: taken once, set down under each
    a = shoot("above", [], 0.0, [(2, 1)], max(64, SPP // 2)) @ L
    for i in range(n): near[:, cut(i), 2] = a[:, cut(2)] if i < 5 else 0
    out |= {"own": own, "near": near}
np.savez(OUT / f"cell-{RES}.npz", **{k: v.astype("f2") for k, v in out.items()})
