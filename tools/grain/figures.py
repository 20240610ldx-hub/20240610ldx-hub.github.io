"""The report's figures in real grain: kernels dropped, or laid in rows, on a sheet in the sun, seen from straight above.
Cycles, transparent film and a shadow catcher, so that they lie on the page itself in light and in dark.

  uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I -X utf8 tools/grain/figures.py <out dir> [name …]

Counts come from src/data/studies/grain-moves-north-data.json and the published tables; tools/grain/cut.py makes the AVIFs."""
import csv, json, math, pathlib, sys
import bpy, numpy as np
from mathutils import Matrix, Vector

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True)
ONLY = sys.argv[2:]
D = json.loads((ROOT / "src/data/studies/grain-moves-north-data.json").read_text("utf8"))
F = json.loads((ROOT / "src/data/forms/grain.json").read_text("utf8"))
rng = np.random.default_rng(1949)
KIND = ["rice", "wheat", "maize", "bean"]
SIZE = {"rice": (.104, .036, .031), "wheat": (.076, .041, .037), "maize": (.066, .056, .031), "bean": (.046, .043, .041)}
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def fresh(w, h, px):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "OPTIX"; p.get_devices()
    for d in p.devices: d.use = d.type == "OPTIX"
    s.cycles.device = "GPU"; s.cycles.samples = 96; s.cycles.use_denoising = True
    s.render.film_transparent = True; s.render.resolution_x = px; s.render.resolution_y = round(px * h / w)
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"; s.render.image_settings.color_depth = "16"
    s.view_settings.view_transform = "Standard"; s.view_settings.exposure = -.12
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = max(w, h); o = bpy.data.objects.new("c", c); o.location = (0, 0, 9); s.collection.objects.link(o); s.camera = o
    l = bpy.data.lights.new("sun", "SUN"); l.energy = 3.3; l.angle = math.radians(3.4); l.color = (1, .925, .80)
    o = bpy.data.objects.new("sun", l); o.rotation_euler = Vector((-.56, .52, .64)).to_track_quat("Z", "Y").to_euler(); s.collection.objects.link(o)
    w_ = bpy.data.worlds.new("w"); s.world = w_; w_.use_nodes = True; w_.node_tree.nodes["Background"].inputs[0].default_value = (.80, .88, 1, 1); w_.node_tree.nodes["Background"].inputs[1].default_value = .82
    bpy.ops.mesh.primitive_plane_add(size=max(w, h) * 3); g = bpy.context.object; g.is_shadow_catcher = True
    return s, g


def kernel(kind, cuts=5):
    """the same shapes as scripts/grain/glsl.ts, finer"""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=cuts, radius=1); o = bpy.context.object; m = o.data
    q = np.empty(len(m.vertices) * 3, "f"); m.vertices.foreach_get("co", q); q = q.reshape(-1, 3); p = q.copy(); x, y, z = q.T
    if kind == "rice":
        p[:, 1:] *= (1 - .34 * np.abs(x) ** 3)[:, None]; a = np.arctan2(z, y); p[:, 1:] *= (1 + .035 * np.cos(a * 6))[:, None]
        rib = np.abs((a * 6 / 6.2832) % 1 - .5) * 2; c = np.outer(np.ones(len(x)), (.70, .47, .165)); c *= (.76 + .34 * smooth(0, .5, rib))[:, None]
        t = smooth(.80, 1, np.abs(x))[:, None]; c = c * (1 - .6 * t) + np.array((.36, .20, .06)) * .6 * t
    elif kind == "wheat":
        p[:, 1:] *= (1 - .16 * x * x)[:, None]; crease = np.exp(-y * y * 30) * np.maximum(z, 0); p[:, 2] -= .36 * crease
        c = np.outer(np.ones(len(x)), (.53, .275, .10)); c *= (1 - .62 * np.exp(-y * y * 60) * (z > 0))[:, None]; t = smooth(.72, .98, x)[:, None]; c = c * (1 - .5 * t) + np.array((.72, .52, .30)) * .5 * t
    elif kind == "maize":
        p[:, 1] *= .80 + .24 * x; p[:, 0] = np.sign(x) * np.abs(x) ** .80; p[:, 2] *= 1 - .34 * smooth(.2, 1, x) * (1 - np.abs(y))
        c = np.outer(np.ones(len(x)), (.86, .47, .045)); t = smooth(-.30, -1, x)[:, None]; c = c * (1 - .6 * t) + np.array((.84, .64, .30)) * .6 * t; t = smooth(.7, 1, x)[:, None]; c = c * (1 - .45 * t) + np.array((.93, .62, .17)) * .45 * t
    else:
        c = np.outer(np.ones(len(x)), (.30, .10, .05))
    p *= np.array(SIZE[kind]) * 1.13
    m.vertices.foreach_set("co", p.astype("f").ravel()); m.update()
    col = m.color_attributes.new("c", "FLOAT_COLOR", "POINT"); col.data.foreach_set("color", np.c_[c, np.ones(len(c))].astype("f").ravel())
    m.polygons.foreach_set("use_smooth", [True] * len(m.polygons))
    t = bpy.data.materials.new(kind); t.use_nodes = True; N, L = t.node_tree.nodes, t.node_tree.links; b = N["Principled BSDF"]
    a = N.new("ShaderNodeVertexColor"); a.layer_name = "c"; i = N.new("ShaderNodeObjectInfo"); h = N.new("ShaderNodeHueSaturation"); r = N.new("ShaderNodeMapRange"); r.inputs[3].default_value = .62; r.inputs[4].default_value = 1.24
    L.new(i.outputs["Random"], r.inputs[0]); L.new(r.outputs[0], h.inputs["Value"]); L.new(a.outputs[0], h.inputs["Color"]); hu = N.new("ShaderNodeMath"); hu.operation = "FRACT"; mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = 7.31; L.new(i.outputs["Random"], mu.inputs[0]); L.new(mu.outputs[0], hu.inputs[0]); hr = N.new("ShaderNodeMapRange"); hr.inputs[3].default_value = .482; hr.inputs[4].default_value = .512; L.new(hu.outputs[0], hr.inputs[0]); L.new(hr.outputs[0], h.inputs["Hue"]); L.new(h.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = {"rice": .62, "wheat": .46, "maize": .40, "bean": .40}[kind]
    b.inputs["Subsurface Weight"].default_value = .12 if kind != "bean" else 0; b.inputs["Subsurface Radius"].default_value = (.03, .015, .006)
    n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 60; u = N.new("ShaderNodeBump"); u.inputs["Strength"].default_value = .10; u.inputs["Distance"].default_value = .01
    k = N.new("ShaderNodeTexCoord"); L.new(k.outputs["Object"], n.inputs["Vector"]); L.new(n.outputs[0], u.inputs["Height"]); L.new(u.outputs[0], b.inputs["Normal"])
    m.materials.append(t); bpy.data.objects.remove(o); return m


def put(mesh, at, turn):
    o = bpy.data.objects.new("k", mesh); o.location = at; o.rotation_euler = turn; o.scale = rng.normal(1, (.055, .075, .07)).clip(.84, 1.17); bpy.context.scene.collection.objects.link(o); return o


BIG = 12  # the solver is unsteady with things this small, so they fall twelve times larger


def drop(piles, ground):
    """piles: (x, y, [kinds], reach); let them fall in layers and settle; every kernel must stay within reach of its heap"""
    M = {k: kernel(k, 2) for k in KIND}; fine = {k: kernel(k) for k in KIND}; s = bpy.context.scene; obs = []
    for m in M.values(): m.transform(Matrix.Scale(BIG, 4))
    for h, (x, y, kinds, reach) in enumerate(piles):
        # places in a column, a kernel's length apart
        r0 = reach * .42; cell = [(a * .21, b * .21) for a in range(-9, 10) for b in range(-9, 10) if math.hypot(a, b) * .21 <= max(r0, .11)]
        for i, k in enumerate(kinds):
            a, b = cell[i % len(cell)]; t = .7 * (i // len(cell)); a, b = a * math.cos(t) - b * math.sin(t), a * math.sin(t) + b * math.cos(t)
            o = put(M[k], ((x + a + rng.normal(0, .012)) * BIG, (y + b + rng.normal(0, .012)) * BIG, (.09 + .15 * (i // len(cell))) * BIG), rng.uniform(0, 6.28, 3)); o["k"] = k; o["h"] = h; obs.append(o)
    bpy.ops.rigidbody.world_add(); s.rigidbody_world.substeps_per_frame = 10; s.rigidbody_world.solver_iterations = 20; s.rigidbody_world.point_cache.frame_end = 170
    s.gravity = (0, 0, -70)
    bpy.ops.object.select_all(action="DESELECT")
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.rigidbody.objects_add(type="ACTIVE")
    for o in obs:
        b = o.rigid_body; b.collision_shape = "CONVEX_HULL"; b.friction = .9; b.restitution = 0; b.linear_damping = .86; b.angular_damping = .92; b.use_margin = True; b.collision_margin = .01; b.mass = 1
    ground.scale = (BIG,) * 3
    bpy.ops.object.select_all(action="DESELECT"); ground.select_set(True); bpy.context.view_layer.objects.active = ground; bpy.ops.rigidbody.object_add(type="PASSIVE"); ground.rigid_body.friction = 1; ground.rigid_body.collision_shape = "BOX"
    for f in range(1, 161): s.frame_set(f)
    # coarse kernels fell; fine ones take their places
    rest = [(o["k"], o["h"], o.matrix_world.copy()) for o in obs]
    for o in obs: bpy.data.objects.remove(o)
    bpy.ops.rigidbody.world_remove(); ground.scale = (1, 1, 1); far = [0] * len(piles)
    for k, h, m in rest:
        l, q, z = m.decompose(); l /= BIG; far[h] = max(far[h], math.hypot(l.x - piles[h][0], l.y - piles[h][1])); put(fine[k], (0, 0, 0), (0, 0, 0)).matrix_world = Matrix.LocRotScale(l, q, z)
    print("kernels", [len(p[2]) for p in piles], "farthest", [round(v, 2) for v in far], flush=True)
    assert all(v < 1.02 for v in far), "a kernel rolled out of the picture"


def lay(items):
    """items: (x, y, kind, angle): each lies flat where it is put"""
    M = {k: kernel(k) for k in KIND}
    for x, y, k, a in items: put(M[k], (x, y, SIZE[k][2] * 1.1), (rng.normal(0, .22), rng.normal(0, .05), a))


def done(s, name):
    s.render.filepath = str(OUT / f"{name}.png"); bpy.ops.render.render(write_still=True); print("wrote", name, flush=True)


want = lambda n: not ONLY or n in ONLY
mixed = lambda n, m: [KIND[i] for i, share in enumerate([*m, 100 - sum(m)]) for _ in range(round(n * share / 100))][:n]


def of(en, y):
    i = y - F["years"][0]; p = next(p for p in F["p"] if p["en"] == en); return p["mix"][i * 3:i * 3 + 3]


def nation(y):
    i = y - F["years"][0]; t = sum(p["n"][i] for p in F["p"]); return [sum(p["n"][i] * p["mix"][i * 3 + k] for p in F["p"]) / t for k in range(3)]


# one kernel for every 10 kg of the year's harvest to each person
HEAD = {1980: [("Heilongjiang", 456), (None, 326), ("Zhejiang", 375), ("Guangdong", 346)], 2025: [("Heilongjiang", 2733), (None, 510), ("Zhejiang", 99), ("Guangdong", 103)]}
for y, row in HEAD.items():
    if not want(f"head-{y}"): continue
    s, g = fresh(8.4, 2.1, 2000)
    piles = []
    for i, (p, kg) in enumerate(row):
        n = round(kg / 10); k = mixed(n, of(p, y) if p else nation(y)); k += ["rice"] * (n - len(k)); rng.shuffle(k); piles.append((-3.15 + 2.1 * i, 0, k, .30 + .0030 * n))
    drop(piles, g); done(s, f"head-{y}")

# one kernel for a million tonnes, at the latitude where the crop balances (28 to 40, 0.7 of a unit to the degree)
for tag, i, ys in (("a", 0, (1979, 1980, 1981)), ("b", 2, (2023, 2024, 2025))):
    if not want(f"crop-{tag}"): continue
    T = [r for r in csv.DictReader(open(ROOT / "public/data/research/grain-moves-north/province_output.csv", encoding="utf-8-sig")) if int(r["year"]) in ys]
    mt = {k: sum(float(r[f"{k}_10kt"] or 0) for r in T) / 300 for k in ("rice", "wheat", "maize")}; print(tag, mt)
    s, g = fresh(8.4, 2.1, 2000)
    drop([((D["crops"]["corn" if k == "maize" else k][i] - 34) * .7, 0, [k] * round(n), .30 + .0030 * n) for k, n in mt.items()], g); done(s, f"crop-{tag}")

# one kernel for a hundredth of a degree, three abreast
if want("push"):
    B = D["push"]["by"]; big = ["Heilongjiang", "Guangdong", "Jilin", "InnerMongolia", "Xinjiang", "Guangxi", "Zhejiang", "Sichuan", "Fujian", "Hunan"]
    rows = [(k, round(B[k] * 100)) for k in big]; rows.append(("rest", round(D["push"]["total"] * 100) - sum(n for _, n in rows)))
    print(rows); H = .46; s, g = fresh(6.1, H * len(rows), 1900); items = []
    for r, (k, n) in enumerate(rows):
        north = k in ("Heilongjiang", "Jilin", "InnerMongolia", "Xinjiang")
        for i in range(n):
            x = -3.05 + .13 + (i // 3) * .213 + rng.normal(0, .006); y = H * len(rows) / 2 - H * (r + .5) + (1 - i % 3) * .108 + rng.normal(0, .005)
            items.append((x, y, "maize" if north else "rice" if k != "rest" else ("wheat"), rng.normal(0, .15) + (math.pi if rng.uniform() < .5 else 0)))
    lay(items); done(s, "push")

# one kernel for 200,000 tonnes, a column a year, out of the south above the line, into it below
if want("flow"):
    T = D["transfer"]; ys = sorted(T); UP, DOWN = 23, 35; dy = .098; w = .2335 * len(ys); h = dy * (UP + DOWN + 3.0)
    s, g = fresh(w, h, 2000); items = []; zero = h / 2 - dy * (UP + 1)
    for c, y in enumerate(ys):
        v = T[y][0]; n = max(1, round(abs(v) / 20))
        for i in range(n): items.append((-w / 2 + .2335 * (c + .5) + rng.normal(0, .004), zero + (1 if v > 0 else -1) * dy * (i + 1.0), "rice" if v > 0 else "maize" if i % 2 else "wheat", rng.normal(0, .06) + (math.pi if rng.uniform() < .5 else 0)))
    print("flow", w, h, zero); lay(items); done(s, "flow")

# three lengths of cane, 2.2 units to the degree
if want("cane"):
    P = [p[0] for p in D["decomp"]["cap"]["parts"]]; k = 2.2; w, h = 7.0, .9; s, g = fresh(w, h, 2000); x = -sum(P) * k / 2
    for j, d in enumerate(P):
        l = d * k - .05; n, m = 260, 40; xs = np.linspace(0, l, n); nodes = [q for q in np.arange(.42 + .1 * j, l - .1, .92)]
        r = .150 + .010 * np.sin(xs * 1.3 + j) + sum(.014 * np.exp(-((xs - q - .012) / .016) ** 2) + .011 * np.exp(-((xs - q + .022) / .02) ** 2) - .008 * np.exp(-((xs - q) / .006) ** 2) for q in nodes)
        a = np.linspace(0, 2 * np.pi, m, endpoint=False); v = np.stack([np.repeat(xs, m), np.outer(r, np.cos(a)).ravel(), np.outer(r, np.sin(a)).ravel()], 1)
        f = [(i * m + q, i * m + (q + 1) % m, (i + 1) * m + (q + 1) % m, (i + 1) * m + q) for i in range(n - 1) for q in range(m)]
        me = bpy.data.meshes.new("cane"); me.from_pydata(v.tolist(), [], f + [tuple(range(m)), tuple(range((n - 1) * m, n * m))[::-1]]); me.polygons.foreach_set("use_smooth", [True] * len(f) + [False, False]); o = bpy.data.objects.new("cane", me); o.location = (x + .025, 0, .165); s.collection.objects.link(o)
        c = np.outer(np.ones(n), (.52, .345, .10)); dark = np.exp(-min([(np.abs(xs - q) / .012) for q in nodes], key=lambda z: 0) ** 2) if nodes else 0
        for q in nodes:
            c *= (1 - .55 * np.exp(-((xs - q) / .010) ** 2))[:, None]; t = (.55 * smooth(-.16, -.02, xs - q) * (xs < q))[:, None]; c = c * (1 - t) + np.array((.62, .55, .38)) * t
        ca = me.color_attributes.new("c", "FLOAT_COLOR", "POINT"); ca.data.foreach_set("color", np.c_[np.repeat(c, m, 0), np.ones(n * m)].astype("f").ravel())
        t = bpy.data.materials.new("cane"); t.use_nodes = True; N, L = t.node_tree.nodes, t.node_tree.links; b = N["Principled BSDF"]; vc = N.new("ShaderNodeVertexColor"); vc.layer_name = "c"
        tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.2, 34, 34); no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 1.6; mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7; mr.inputs[3].default_value = .74; mr.inputs[4].default_value = 1.16; hs = N.new("ShaderNodeHueSaturation")
        L.new(tc.outputs["Object"], mp.inputs[0]); L.new(mp.outputs[0], no.inputs["Vector"]); L.new(no.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], hs.inputs["Value"]); L.new(vc.outputs[0], hs.inputs["Color"]); L.new(hs.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .27; b.inputs["Coat Weight"].default_value = .25
        me.materials.append(t); x += d * k
    done(s, "cane")
