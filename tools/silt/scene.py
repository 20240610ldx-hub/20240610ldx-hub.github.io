"""The hills behind the cylinders, seen from a height across the river, in three states.

    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I tools/silt/scene.py <work folder> bare|built|green

bare: ploughed and grazed slopes. built: the same with terraces and dams across the gullies. green: the same with
grass, orchards and planted trees. The eye never moves, so one can turn into another place by place: the key
(<state>-key.npy: order in which fields and dams came, order in which plants came, distance) says when.
The ground is imagined (land.py); it stands for the change, not for any one valley. Env: SIZE (width), SPP, KEY=1.
ABOVE="name:x,y,length,way[,water];..." takes strips of the same ground from straight above instead (figures.py):
the middle of the strip, its length in metres, x or y for the way it runs, and a level for a sheet of water.
"""
import bpy, os, sys, time
import numpy as np
from math import pi, radians, tau
from pathlib import Path
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "kaifeng/deep"))
import kit
from kit import MAT, Build, Net, srgb

OUT, STATE = Path(sys.argv[1]), sys.argv[2]
SIZE, SPP = int(os.getenv("SIZE", 3072)), int(os.getenv("SPP", 160))
t0 = time.time()
rng = np.random.default_rng(1956)
HALF, ASPECT, EYE, HORIZON = 0.62, 2.4, 172.0, 0.385  # half the width seen at a distance of 1; width/height; metres; share of the height

D = np.load(OUT / "land.npz")
X0, X1, Y0, Y1, dx = D["frame"]
G = {k: D[k].astype("f") for k in ("bare", "built", "ter", "riser", "gully", "dam", "patch", "o1", "o2", "o3", "steep", "wet")}


def take(a, x, y, how="line"):
    """the grid read at any place: nearest, linear, or (for heights) cubic"""
    h, w = a.shape
    u, v = np.clip((x - X0) / dx, 0, w - 1.001), np.clip((y - Y0) / dx, 0, h - 1.001)
    if how == "near":
        return a[np.rint(v).astype(int), np.rint(u).astype(int)]
    i, j = np.floor(v).astype(int), np.floor(u).astype(int); s, r = (u - j).astype("f"), (v - i).astype("f")
    if how == "line":
        return (a[i, j] * (1 - s) + a[i, j + 1] * s) * (1 - r) + (a[i + 1, j] * (1 - s) + a[i + 1, j + 1] * s) * r
    k = lambda q: (0.5 * (-q + 2 * q ** 2 - q ** 3), 0.5 * (2 - 5 * q ** 2 + 3 * q ** 3), 0.5 * (q + 4 * q ** 2 - 3 * q ** 3), 0.5 * (q ** 3 - q ** 2))
    A, B = k(r), k(s)
    return sum(A[m] * B[n] * a[np.clip(i + m - 1, 0, h - 1), np.clip(j + n - 1, 0, w - 1)] for m in range(4) for n in range(4))


def fbm(x, y, s, seed, octaves=4, rough=0.55):
    """smooth noise at any place, the same in every state"""
    r = np.random.default_rng(seed); out, amp = np.zeros(x.shape, "f"), 1.0
    for _ in range(octaves):
        g = r.normal(0, 1, (257, 257)).astype("f"); g[-1], g[:, -1] = g[0], g[:, 0]
        u, v = np.mod(x / s, 256).astype("f"), np.mod(y / s, 256).astype("f")
        i, j = np.floor(v).astype(int), np.floor(u).astype(int); a, b = u - j, v - i
        a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
        i1, j1 = i + 1, j + 1
        out += amp * ((g[i, j] * (1 - a) + g[i, j1] * a) * (1 - b) + (g[i1, j] * (1 - a) + g[i1, j1] * a) * b)
        amp *= rough; s /= 2.03
    return out


# ---------------------------------------------------------------- setting up
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = "CYCLES"
P = bpy.context.preferences.addons["cycles"].preferences
P.compute_device_type = "OPTIX"; P.get_devices()
for d in P.devices: d.use = d.type == "OPTIX"
C = S.cycles
C.device, C.samples, C.use_adaptive_sampling, C.adaptive_threshold = "GPU", SPP, True, 0.012
C.use_denoising, C.denoiser, C.denoising_use_gpu = True, "OPENIMAGEDENOISE", True
C.max_bounces, C.diffuse_bounces, C.glossy_bounces, C.transmission_bounces, C.transparent_max_bounces = 5, 3, 2, 3, 4
C.sample_clamp_indirect = 4
S.render.film_transparent = True
S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = SIZE, round(SIZE / ASPECT), 100
S.view_settings.view_transform = "Raw"
kit.materials()
cam = bpy.data.objects.new("Eye", bpy.data.cameras.new("Eye")); S.collection.objects.link(cam); S.camera = cam
cam.data.sensor_width, cam.data.lens, cam.data.clip_end = 36, 36 / (2 * HALF), 20000
cam.location, cam.rotation_euler = (0, 0, EYE), (pi / 2, 0, 0)
cam.data.shift_y = -(0.5 - HORIZON) / ASPECT
sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN")); S.collection.objects.link(sun)
sun.data.energy, sun.data.color, sun.data.angle = 5.8, srgb("#ffe9c4"), radians(0.8)
sun.rotation_euler = Vector((0.86, 0.10, -0.50)).to_track_quat("-Z", "Y").to_euler()
W = S.world = bpy.data.worlds.new("Sky"); W.use_nodes = True
bg = W.node_tree.nodes["Background"]; bg.inputs[0].default_value, bg.inputs[1].default_value = (*srgb("#9fc0ea"), 1), 0.85

# ---------------------------------------------------------------- the ground, finer the nearer
rows, cols = (1500, 2000) if SIZE > 1600 else (900, 1200)
yy = np.geomspace(Y0, Y1 - 10, rows)[:, None]; uu = np.linspace(-0.655, 0.655, cols)[None]
X = np.clip(uu * yy, X0 + 5, X1 - 5).astype("f"); Y = np.broadcast_to(yy, X.shape).astype("f")
g = {k: take(v, X, Y, "cube" if k in ("bare", "built") else "near" if k in ("patch", "dam", "o1", "o2") else "line") for k, v in G.items()}
H = g["bare" if STATE == "bare" else "built"].copy()
rib = fbm(X * 1.0, Y * 0.5, 7.0, 3, 4, 0.6)
near = np.clip((3600 - Y) / 2400, 0, 1)
H += near * (0.9 * rib * np.clip(g["gully"] + g["steep"], 0, 1) + 0.12 * fbm(X, Y, 5.0, 4, 3)) * (g["dam"] < 1)
bank = np.clip((Y - Y0) / 60, 0, 1); H = H * bank + (1 - bank) * 0.6 * bank

rgb = lambda s: np.array(srgb(s), "f")
n1, n2, n3 = fbm(X, Y, 160, 11, 5), fbm(X, Y, 26, 12, 5, 0.6), fbm(X, Y, 6.5, 13, 3, 0.6)
pid = np.clip(g["patch"], 0, 2600).astype(int)
pr = np.random.default_rng(77); a1, a2, a3 = pr.random(2601).astype("f")[pid], pr.random(2601).astype("f")[pid], pr.random(2601).astype("f")[pid]
mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]
loess = mix(mix(np.broadcast_to(rgb("#bd9a66"), (*X.shape, 3)), rgb("#d8bc8c"), 0.5 + 0.30 * n1 + 0.22 * n2), rgb("#a07c50"), 0.18 + 0.25 * n3 - 0.15 * n1)
loess = loess * (0.84 + 0.30 * a1 * (1 - g["gully"]) + 0.10 * g["gully"])[..., None]
cut = mix(np.broadcast_to(rgb("#c49e69"), loess.shape), rgb("#dfc596"), 0.5 + 0.5 * rib)
cut = mix(cut, rgb("#8f6d45"), 0.35 * np.clip(-rib, 0, 1.6))
base = mix(loess, cut, np.clip(g["gully"] * 1.1, 0, 1))
field = (1 - np.clip(g["gully"] * 2, 0, 1)) * np.clip(H / 8, 0, 1)
furrow = 0.5 + 0.5 * np.sin((X * np.cos(a2 * 3) + Y * np.sin(a2 * 3)) * tau / 7.5)
base *= (1 - 0.17 * furrow * np.clip((2300 - Y) / 900, 0, 1) * field * (a3 < 0.7))[..., None]
thin = mix(np.broadcast_to(rgb("#9c9350"), base.shape), rgb("#b9a860"), 0.5 + 0.5 * n2)
col = base.copy()
if STATE == "bare":
    col = mix(col, thin, field * (a2 < 0.13) * np.clip(0.55 + 0.35 * n3, 0, 1) * 0.75)
    col = mix(col, rgb("#8d8348"), np.clip(g["wet"] - 0.55, 0, 1) * np.clip(0.4 + 0.6 * n2, 0, 1) * 0.6)
else:
    edge = g["riser"] * g["ter"]
    col = mix(col, thin, field * g["ter"] * (a2 < 0.42) * np.clip(0.75 + 0.3 * n3, 0, 1) * (1 - edge) * 0.8)
    col = mix(col, rgb("#e2cb9c"), field * g["ter"] * (a2 >= 0.42) * (a2 <= 0.86) * (1 - edge) * 0.45)
    col = mix(col, rgb("#c9b26a"), field * g["ter"] * (a2 > 0.86) * (1 - edge) * 0.75)
    col = mix(col, rgb("#92724a"), edge * 0.72)
    col = mix(col, mix(np.broadcast_to(rgb("#8f8a48"), col.shape), rgb("#7a7c3c"), 0.5 + 0.6 * n2), (g["dam"] == 1) * 0.85)
    col = mix(col, rgb("#cba673"), (g["dam"] == 2) * 0.8)
if STATE == "green":
    grass = mix(mix(np.broadcast_to(rgb("#7d8149"), col.shape), rgb("#a39c5e"), 0.45 + 0.30 * n1 + 0.30 * n2), rgb("#5b6637"), 0.30 + 0.38 * n3 - 0.2 * n1)
    grass = mix(grass, rgb("#51612f"), np.clip(g["wet"] - 0.30, 0, 1) * 1.3)
    cover = np.clip(1.10 - 0.62 * g["steep"] - 0.30 * np.clip(g["gully"] - 0.3, 0, 1) * np.clip(0.7 + 0.8 * n2, 0, 1.6), 0.12, 1)
    crop = np.where((a2 < 0.34)[..., None], rgb("#5f733f"), np.where((a2 < 0.58)[..., None], rgb("#8d9150"), np.where((a2 < 0.72)[..., None], rgb("#c4b05c"), np.where((a2 < 0.80)[..., None], rgb("#b28d57"), rgb("#737d45")))))
    crop = crop * (0.88 + 0.16 * n3 + 0.10 * furrow * np.clip((2300 - Y) / 900, 0, 1))[..., None]
    col = mix(col, grass, cover)
    col = mix(col, crop, field * g["ter"] * (1 - edge) * 0.92)
    col = mix(col, mix(np.broadcast_to(rgb("#667a3c"), col.shape), rgb("#969c58"), 0.5 + 0.5 * n2), (g["dam"] == 1) * 0.9)
    far = np.clip((Y - 3900) / 500, 0, 1)
    col = mix(col, rgb("#4a572f"), far * np.clip(n3 + 0.25, 0, 1) * (0.35 + 0.65 * (a3 < 0.30)) * (1 - 0.6 * g["ter"]))
col = mix(col, rgb("#b89a68"), 1 - np.clip((Y - Y0) / 26, 0, 1))  # the river's margin

never = 1.0
o1 = np.where(g["dam"] > 0, 0.02 + 0.45 * g["o2"], 0.12 + 0.86 * g["o1"])
b = Build(); b.grid(np.stack([X, Y, H], -1), "Ground" if False else 0 or kit.earth("x", "#ffffff", "#ffffff", "#ffffff"), flip=False)
me = b.mesh("Ground", ())
for name, v in (("o1", o1), ("o3", g["o3"])):
    me.attributes.new(name, "FLOAT", "POINT").data.foreach_set("value", v.astype("f").ravel())
me.attributes.new("tint", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.dstack([np.clip(col, 0, 1), np.ones(X.shape)]).astype("f").ravel())
me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
s = Net("Loess")
tint = s.n("Attribute", attribute_name="tint").outputs["Color"]
f = s.noise(0.45, detail=8, rough=0.7); f2 = s.noise(0.09, detail=6, rough=0.65)
c = s.mix(0.8, tint, s.ramp(s.math("ADD", s.math("MULTIPLY", f, 0.6), s.math("MULTIPLY", f2, 0.4)), [(0.34, (0.76, 0.74, 0.71)), (0.5, (1, 1, 1)), (0.66, (1.18, 1.17, 1.15))]), "MULTIPLY")
me.materials.clear(); me.materials.append(s.done(c, 0.96, s.bump(f, 1.1 if STATE != "green" else 1.6, 0.8), 0.08))
ground = bpy.data.objects.new("Ground", me); S.collection.objects.link(ground)

# the river: thick with silt, streaked along its course, low bars of sand
w = Build(); xs = np.linspace(-900, 900, 160); ys = np.linspace(230, 925, 90)
w.grid(np.stack(np.broadcast_arrays(xs[None], ys[:, None], np.float64(0.35)), -1), kit.earth("y", "#ffffff", "#ffffff", "#ffffff"))
wm = w.mesh("River")
s = Net("River")
st = s.noise(0.02, s.stretch(s.world(), (0.35, 2.4, 1)), 7, 0.62, 0.6); st2 = s.noise(0.12, s.stretch(s.world(), (0.3, 1.8, 1)), 6, 0.6)
c = s.ramp(s.math("ADD", s.math("MULTIPLY", st, 0.65), s.math("MULTIPLY", st2, 0.35)), [(0.36, srgb("#9a7341")), (0.5, srgb("#b48c55")), (0.64, srgb("#cda871"))])
wm.materials.clear(); wm.materials.append(s.done(c, 0.34, s.bump(st2, 0.5, 0.35), 0.35))
o = bpy.data.objects.new("River", wm); S.collection.objects.link(o)
print("ground", len(me.vertices), f"{time.time() - t0:.0f}s", flush=True)


# ---------------------------------------------------------------- trees
def scatter(name, kinds, pts, size, order):
    """`kinds` set out at `pts`, each turned at random; the order of planting goes with them for the key"""
    coll = bpy.data.collections.new(name)
    for i, m in enumerate(kinds):
        q = bpy.data.objects.new(f"{name}{i}", m); coll.objects.link(q)
    m = bpy.data.meshes.new(name); m.vertices.add(len(pts)); m.vertices.foreach_set("co", pts.astype("f").ravel())
    for k, v in (("size", size), ("o3", order)): m.attributes.new(k, "FLOAT", "POINT").data.foreach_set("value", v.astype("f"))
    ob = bpy.data.objects.new(name, m); S.collection.objects.link(ob)
    t = bpy.data.node_groups.new(name, "GeometryNodeTree")
    t.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry"); t.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    N = t.nodes.new; L = t.links.new
    gi, go = N("NodeGroupInput"), N("NodeGroupOutput"); ci = N("GeometryNodeCollectionInfo"); ci.inputs["Collection"].default_value = coll; ci.inputs["Separate Children"].default_value = True; ci.inputs["Reset Children"].default_value = True
    io = N("GeometryNodeInstanceOnPoints"); io.inputs["Pick Instance"].default_value = True
    rv = N("FunctionNodeRandomValue"); rv.data_type = "FLOAT_VECTOR"; rv.inputs[0].default_value = (-0.05, -0.05, 0); rv.inputs[1].default_value = (0.05, 0.05, tau)
    at = N("GeometryNodeInputNamedAttribute"); at.data_type = "FLOAT"; at.inputs["Name"].default_value = "size"
    L(gi.outputs[0], io.inputs["Points"]); L(ci.outputs[0], io.inputs["Instance"]); L(rv.outputs[0], io.inputs["Rotation"]); L(at.outputs[0], io.inputs["Scale"]); L(io.outputs[0], go.inputs[0])
    ob.modifiers.new("Set out", "NODES").node_group = t
    return ob


def spots(n, y0, y1):
    y = np.sqrt(rng.uniform(y0 ** 2, y1 ** 2, n)); return (rng.uniform(-0.64, 0.64, n) * y).astype("f"), y.astype("f")


def look(k, x, y, how="near"):
    return take(G[k], x[None], y[None], how)[0]


base_h = "bare" if STATE == "bare" else "built"
elm = [kit.tree(5 + i, h=6.4 + i * 0.6, spread=2.7 + 0.2 * i, leaves=1500, size=0.42, trunk=0.22) for i in range(6)]
poplar = [kit.tree(30 + i, h=10.5 + i, spread=2.1, leaves=1600, size=0.42, trunk=0.22) for i in range(3)]
bush = [kit.tree(50 + i, h=2.6, spread=1.7, leaves=500, size=0.36, trunk=0.08) for i in range(4)]
fruit = [kit.tree(70 + i, h=3.4, spread=1.7, leaves=600, size=0.36, trunk=0.12) for i in range(3)]
total = 0
if STATE == "green":
    x, y = spots(1_500_000, 905, 4300)
    p = np.clip(look("patch", x, y), 0, 2600).astype(int); q1, q2, q3 = (np.random.default_rng(78).random((3, 2601)).astype("f"))[:, p]
    gu, we, te, st_, da = (look(k, x, y, "line" if k != "dam" else "near") for k in ("gully", "wet", "ter", "steep", "dam"))
    clump = fbm(x[None], y[None], 70, 21, 4)[0]
    r = rng.random(len(x)); z = look(base_h, x, y, "line")
    ok = (da < 1) & (z > 5)
    woods = ok & (te < 0.3) & (r < np.where(q3 < 0.34, 0.16, 0.012) * np.clip(0.9 + 0.7 * clump, 0, 2) * (1 - 0.75 * st_))
    valley = ok & (we > 0.42) & (r > 0.5) & (r < 0.5 + 0.13 * np.clip(0.8 + clump, 0, 2))
    shrub = ok & (te < 0.4) & (r > 0.8) & (r < 0.8 + 0.10 * np.clip(0.7 + clump, 0, 2)) & (st_ < 0.8)
    lines = ok & (te > 0.6) & (look("riser", x, y) > 0.6) & (r < 0.028)
    orchard = ok & (te > 0.7) & (q2 < 0.22) & (r < 0.10)
    for name, kinds, on, lo, hi in (("Woods", elm, woods, 0.7, 1.25), ("Valley", elm + poplar, valley, 0.7, 1.2), ("Shrub", bush, shrub, 0.7, 1.5), ("Lines", elm[:3] + poplar[:1], lines, 0.6, 1.0), ("Orchard", fruit, orchard, 0.8, 1.15)):
        i = np.flatnonzero(on); total += len(i)
        scatter(name, kinds, np.c_[x[i], y[i], z[i] - 0.25], rng.uniform(lo, hi, len(i)), take(G["o3"], x[i][None], y[i][None])[0])
else:
    x, y = spots(60_000, 905, 4300)
    we, te = look("wet", x, y, "line"), look("ter", x, y, "line")
    clump = fbm(x[None], y[None], 90, 22, 3)[0]; r = rng.random(len(x)); z = look(base_h, x, y, "line")
    on = (z > 5) & (r < 0.012 + 0.10 * (we > 0.5) * (clump > 0.5)) & (look("dam", x, y) < 1)
    i = np.flatnonzero(on); total = len(i)
    scatter("Few", elm + poplar, np.c_[x[i], y[i], z[i] - 0.25], rng.uniform(0.6, 1.0, len(i)), np.full(len(i), 0.5))
print("trees", total, f"{time.time() - t0:.0f}s", flush=True)


def save(name, spp):
    s = S.render.image_settings
    s.file_format, s.color_mode, s.color_depth, s.exr_codec = "OPEN_EXR", "RGBA", "32" if "key" in name else "16", "ZIP"
    S.render.filepath = str(OUT / name); bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(str(OUT / name), check_existing=False); im.colorspace_settings.name = "Non-Color"
    px = np.empty(im.size[0] * im.size[1] * 4, "f"); im.pixels.foreach_get(px)
    np.save(OUT / name.replace(".exr", ".npy"), px.reshape(im.size[1], im.size[0], 4)[::-1].astype("f4" if "key" in name else "f2"))
    bpy.data.images.remove(im); (OUT / name).unlink()
    print(name, f"{time.time() - t0:.0f}s", flush=True)


if os.getenv("ABOVE"):
    cam.data.type = "ORTHO"; cam.data.shift_y = 0
    S.render.resolution_y = round(SIZE * 0.0842)
    sun.rotation_euler = Vector((0.80, -0.34, -0.50)).to_track_quat("-Z", "Y").to_euler()
    for part in os.environ["ABOVE"].split(";"):
        name, at = part.split(":"); at = at.split(","); x, y, long, way = float(at[0]), float(at[1]), float(at[2]), at[3]
        cam.data.ortho_scale = long; cam.location = (x, y, 1500); cam.rotation_euler = (0, 0, pi / 2 if way == "y" else 0)
        sheet = None
        if len(at) > 4:
            q = bpy.data.meshes.new("Sheet"); q.from_pydata([(x - 600, y - 600, float(at[4])), (x + 600, y - 600, float(at[4])), (x + 600, y + 600, float(at[4])), (x - 600, y + 600, float(at[4]))], [], [(0, 1, 2, 3)]); q.update()
            s = Net("Pool"); r1 = s.noise(0.16, s.stretch(s.world(), (0.5, 1.3, 1)), 6, 0.6); r2 = s.noise(0.008, None, 4, 0.5)
            q.materials.append(s.done(s.ramp(r2, [(0.35, srgb("#5d8788")), (0.65, srgb("#86a59a"))]), 0.12, s.bump(r1, 0.5, 0.25), 0.5))
            sheet = bpy.data.objects.new("Sheet", q); S.collection.objects.link(sheet)
        save(f"strip-{name}.exr", SPP)
        if sheet: bpy.data.objects.remove(sheet)
    sys.exit()
if not os.getenv("KEY"):
    save(f"{STATE}.exr", SPP)
# the key: every surface says when it came, and how far off it is
for mat in bpy.data.materials:
    if not mat.node_tree: continue
    m = Net.__new__(Net); m.m, m.t = mat, mat.node_tree
    out = next((q for q in m.t.nodes if q.type == "OUTPUT_MATERIAL"), None)
    if not out: continue
    pos = m.xyz(m.n("NewGeometry").outputs["Position"])
    of = lambda k: m.math("MAXIMUM", m.n("Attribute", attribute_name=k).outputs["Fac"], m.n("Attribute", attribute_name=k, attribute_type="INSTANCER").outputs["Fac"])
    m.put(m.n("Emission", {"Color": m.n("CombineColor", {0: of("o1"), 1: of("o3"), 2: pos[1]}).outputs[0], "Strength": 1.0}), out.inputs[0])
C.use_denoising, C.use_adaptive_sampling, C.samples, C.pixel_filter_type, C.filter_width = False, False, 1, "BOX", 0.01
C.sample_clamp_direct = C.sample_clamp_indirect = 0
bg.inputs[1].default_value = 0; sun.hide_render = True
save(f"{STATE}-key.exr", 1)
