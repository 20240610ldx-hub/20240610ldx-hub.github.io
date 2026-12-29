"""Buildings, trees, people, boats and surfaces for the picture of Kaifeng (scene.py puts them out).
Everything is generated here: no scanned models, no photographs. Metres, Z up, a building's front
faces -Y. The forms are types, not reconstructions of particular buildings.
"""
import bpy, math
import numpy as np
from math import sin, cos, pi, tau

R = np.random.default_rng(1127)
MAT = {}


# ---------------------------------------------------------------- materials
class Net:
    """a little shorthand for shader nodes"""

    def __init__(s, name):
        s.m = bpy.data.materials.new(name)
        s.m.use_nodes = True
        s.t = s.m.node_tree
        s.bsdf = s.t.nodes.get("Principled BSDF")

    def n(s, kind, inp=None, **kw):
        a = s.t.nodes.new("ShaderNode" + kind)
        for k, v in kw.items():
            setattr(a, k, v)
        for k, v in (inp or {}).items():
            s.put(v, a.inputs[k])
        return a

    def put(s, v, sock):
        if isinstance(v, bpy.types.NodeSocket):
            s.t.links.new(v, sock)
        elif isinstance(v, bpy.types.Node):
            s.t.links.new(v.outputs[0], sock)
        else:
            if isinstance(v, (tuple, list)) and len(v) == 3 and sock.type == "RGBA":
                v = (*v, 1)
            sock.default_value = v

    def noise(s, scale, vec=None, detail=6, rough=0.6, dist=0.0):
        a = s.n("TexNoise", {"Scale": scale, "Detail": detail, "Roughness": rough, "Distortion": dist})
        s.put(vec if vec is not None else s.world(), a.inputs["Vector"])
        return a.outputs["Fac"] if "Fac" in a.outputs else a.outputs[0]

    def world(s):
        if not hasattr(s, "_w"):
            s._w = s.n("NewGeometry").outputs["Position"]
        return s._w

    def obj(s):
        if not hasattr(s, "_o"):
            s._o = s.n("TexCoord").outputs["Object"]
        return s._o

    def rand(s):
        if not hasattr(s, "_r"):
            s._r = s.n("ObjectInfo").outputs["Random"]
        return s._r

    def stretch(s, vec, k):
        return s.n("VectorMath", {0: vec, 1: k}, operation="MULTIPLY").outputs[0]

    def xyz(s, vec):
        return s.n("SeparateXYZ", {0: vec}).outputs

    def math(s, op, a, b=0.0, c=0.0, clamp=False):
        x = s.n("Math", operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            s.put(v, x.inputs[i])
        return x.outputs[0]

    def span(s, v, a, b, c=0.0, d=1.0):
        return s.n("MapRange", {0: v, 1: a, 2: b, 3: c, 4: d}, clamp=True).outputs[0]

    def ramp(s, v, stops):
        a = s.n("ValToRGB", {0: v})
        e = a.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for q, (p, c) in zip(e, stops):
            q.position = p
            q.color = (*c, 1)
        return a.outputs[0]

    def mix(s, f, a, b, mode="MIX"):
        x = s.n("Mix", data_type="RGBA", blend_type=mode)
        for i, v in ((0, f), (6, a), (7, b)):
            s.put(v, x.inputs[i])
        return x.outputs[2]

    def bump(s, h, dist, strength=1.0, normal=None):
        a = s.n("Bump", {"Height": h, "Distance": dist, "Strength": strength})
        if normal is not None:
            s.put(normal, a.inputs["Normal"])
        return a.outputs[0]

    def done(s, col, rough=0.9, normal=None, spec=0.3, **more):
        b = s.bsdf.inputs
        s.put(col, b["Base Color"])
        s.put(rough, b["Roughness"])
        s.put(spec, b["Specular IOR Level"])
        if normal is not None:
            s.put(normal, b["Normal"])
        for k, v in more.items():
            s.put(v, b[k])
        return s.m


def srgb(h):
    c = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x < 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def materials():
    def tile(name, dark, mid, pale, moss):
        s = Net(name)
        big = s.noise(0.35, detail=3)
        fine = s.noise(5.5, detail=8, rough=0.72)
        c = s.ramp(s.math("ADD", s.math("MULTIPLY", big, 0.45), s.math("MULTIPLY", fine, 0.55)), [(0.34, srgb(dark)), (0.5, srgb(mid)), (0.68, srgb(pale))])
        c = s.mix(0.85, c, s.ramp(s.rand(), [(0, (0.55, 0.56, 0.58)), (0.4, (0.95, 0.93, 0.9)), (0.75, (1.2, 1.1, 0.96)), (1, (1.55, 1.38, 1.16))]), "MULTIPLY")
        green = s.span(s.noise(1.1, detail=7, rough=0.7), 0.53, 0.7)
        c = s.mix(s.math("MULTIPLY", green, moss), c, srgb("#5f6640"))
        # each course of tiles casts a thin line on the one below
        row = s.n("UVMap").outputs[0]
        v = s.xyz(row)[1]
        lip = s.math("PINGPONG", s.math("MULTIPLY", v, 1.0), 0.5)
        c = s.mix(s.span(lip, 0.0, 0.13, 0.55, 0.0), c, (0.02, 0.02, 0.022))
        return s.done(c, s.span(fine, 0.3, 0.7, 0.62, 0.9), s.bump(fine, 0.02, 0.7), 0.35)

    MAT["tile"] = tile("Grey tile", "#3b3a37", "#615e57", "#8d877a", 0.5)
    MAT["tile-old"] = tile("Old grey tile", "#423a2f", "#6e6350", "#9d8e72", 0.85)
    MAT["tile-dark"] = tile("Dark tile", "#2a2b2c", "#46474a", "#6b6a68", 0.25)
    MAT["glaze-green"] = tile("Green glaze", "#17342b", "#2d6350", "#6b9a78", 0.0)
    MAT["glaze-gold"] = tile("Yellow glaze", "#7a4a12", "#b97a1f", "#dba23c", 0.0)

    s = Net("Thatch")
    v = s.stretch(s.obj(), (9, 9, 2.2))
    f = s.noise(3.0, v, 8, 0.75)
    c = s.ramp(f, [(0.3, srgb("#5a452a")), (0.52, srgb("#a08350")), (0.75, srgb("#d0b47a"))])
    c = s.mix(0.6, c, s.ramp(s.rand(), [(0, (0.6, 0.58, 0.55)), (1, (1.15, 1.08, 0.96))]), "MULTIPLY")
    MAT["thatch"] = s.done(c, 0.95, s.bump(f, 0.09, 1.0), 0.1)

    def timber(name, a, b, worn):
        s = Net(name)
        g = s.noise(4.0, s.stretch(s.obj(), (7, 7, 0.9)), 8, 0.7)
        c = s.ramp(g, [(0.3, srgb(a)), (0.7, srgb(b))])
        c = s.mix(s.math("MULTIPLY", s.span(s.noise(2.2, detail=9, rough=0.75), 0.5, 0.68), worn), c, srgb("#8a7a63"))
        c = s.mix(0.55, c, s.ramp(s.rand(), [(0, (0.62, 0.6, 0.6)), (1, (1.2, 1.18, 1.12))]), "MULTIPLY")
        return s.done(c, 0.72, s.bump(g, 0.012, 0.8), 0.3)

    MAT["red"] = timber("Red timber", "#4a1c13", "#813a27", 0.8)
    MAT["wood"] = timber("Bare timber", "#3f2d1d", "#7a5b3b", 0.45)
    MAT["dark"] = timber("Dark timber", "#1d1611", "#3a2b1f", 0.25)
    MAT["paper"] = timber("Window paper", "#8d7f63", "#b8a988", 0.1)

    def wall(name, base, stain, h=2.4):
        s = Net(name)
        z = s.xyz(s.obj())[2]
        f = s.noise(2.6, detail=9, rough=0.7)
        c = s.mix(s.span(f, 0.36, 0.68), srgb(base), tuple(x * 0.62 for x in srgb(base)))
        damp = s.math("MULTIPLY", s.span(z, 0.05, 1.5, 1.0, 0.0), s.span(s.noise(1.3, detail=6), 0.3, 0.62))
        streak = s.span(s.noise(3.0, s.stretch(s.world(), (2.6, 2.6, 0.16)), 6, 0.7), 0.52, 0.75)
        c = s.mix(damp, c, srgb(stain))
        c = s.mix(s.math("MULTIPLY", streak, 0.5), c, srgb(stain))
        c = s.mix(0.5, c, s.ramp(s.rand(), [(0, (0.7, 0.68, 0.64)), (1, (1.12, 1.1, 1.06))]), "MULTIPLY")
        return s.done(c, 0.93, s.bump(f, 0.02, 0.6), 0.15)

    MAT["plaster"] = wall("Lime plaster", "#cfc4ac", "#7b6a50")
    MAT["mud"] = wall("Mud plaster", "#a98a60", "#6b5236")

    def courses(name, row, wide, mortar, cols, joint, bump):
        s = Net(name)
        p = s.xyz(s.world())
        # the pattern runs along whichever way the wall faces
        nrm = s.xyz(s.n("NewGeometry").outputs["Normal"])
        side = s.math("GREATER_THAN", s.math("ABSOLUTE", nrm[0]), 0.6)
        u = s.n("Mix", data_type="FLOAT")
        s.put(side, u.inputs[0]); s.put(p[0], u.inputs[2]); s.put(p[1], u.inputs[3])
        vec = s.n("CombineXYZ", {0: u.outputs[0], 1: p[2]}).outputs[0]
        b = s.n("TexBrick", {"Vector": vec, "Scale": 1.0, "Brick Width": wide, "Row Height": row, "Mortar Size": mortar, "Mortar Smooth": 0.3, "Color1": srgb(cols[0]), "Color2": srgb(cols[1]), "Mortar": srgb(joint)})
        f = s.noise(1.6, detail=9, rough=0.72)
        c = s.mix(0.75, b.outputs[0], s.ramp(f, [(0.3, (0.5, 0.48, 0.46)), (0.52, (1, 1, 1)), (0.72, (1.3, 1.24, 1.12))]), "MULTIPLY")
        h = s.math("SUBTRACT", s.math("MULTIPLY", f, 0.5), b.outputs["Fac"])
        return s.done(c, 0.88, s.bump(h, bump, 0.9), 0.2)

    MAT["brick"] = courses("Grey brick", 0.11, 0.42, 0.012, ("#7f7f7a", "#64645f"), "#a59c89", 0.02)
    MAT["ashlar"] = courses("Dressed stone", 0.34, 1.05, 0.016, ("#a9a494", "#8b877a"), "#5e594e", 0.03)

    s = Net("Rammed earth")
    z = s.xyz(s.world())[2]
    warp = s.math("MULTIPLY", s.noise(0.7, detail=4), 0.16)
    band = s.math("PINGPONG", s.math("MULTIPLY", s.math("ADD", z, warp), 9.0), 0.5)
    grain = s.noise(7, detail=10, rough=0.75)
    c = s.ramp(s.math("ADD", s.math("MULTIPLY", grain, 0.7), s.math("MULTIPLY", s.noise(0.5, detail=5), 0.35)), [(0.36, srgb("#7a5c39")), (0.55, srgb("#a98655")), (0.72, srgb("#c9aa77"))])
    c = s.mix(s.span(band, 0.0, 0.12, 0.45, 0.0), c, srgb("#5d4327"))
    hole = s.span(s.noise(0.9, detail=8, rough=0.7), 0.6, 0.72)
    c = s.mix(s.math("MULTIPLY", hole, 0.45), c, srgb("#6d6a3c"))
    h = s.math("ADD", grain, s.math("MULTIPLY", band, 0.9))
    c = s.mix(0.8, c, s.ramp(s.noise(0.045, detail=6, rough=0.65), [(0.36, (0.62, 0.6, 0.55)), (0.5, (1, 1, 1)), (0.66, (1.22, 1.16, 1.04))]), "MULTIPLY")
    rain = s.span(s.noise(1.0, s.stretch(s.world(), (0.9, 0.9, 0.05)), 7, 0.72), 0.5, 0.68)
    c = s.mix(s.math("MULTIPLY", rain, 0.55), c, srgb("#6b5230"))
    MAT["rammed"] = s.done(c, 0.96, s.bump(h, 0.06, 0.9), 0.1)

    s = Net("Cloth")
    c = s.ramp(s.rand(), [(0, srgb("#e4dcc6")), (0.2, srgb("#4b5f74")), (0.36, srgb("#8d3b28")), (0.52, srgb("#6f6a55")), (0.66, srgb("#a8823f")), (0.8, srgb("#2f3b46")), (1, srgb("#c9bda2"))])
    s.n("ValToRGB")
    MAT["cloth"] = s.done(c, 0.9, None, 0.1)
    s = Net("Awning")
    c = s.ramp(s.rand(), [(0, srgb("#c9b88f")), (0.35, srgb("#55707f")), (0.6, srgb("#d8cdb2")), (0.8, srgb("#a4482c")), (1, srgb("#7f8a5c"))])
    MAT["awning"] = s.done(s.mix(s.span(s.noise(3.0, detail=5), 0.45, 0.7, 0, 0.5), c, srgb("#6f5f45")), 0.92, None, 0.1)
    s = Net("Skin"); MAT["skin"] = s.done(srgb("#b98a62"), 0.7)
    s = Net("Hide"); MAT["hide"] = s.done(s.ramp(s.rand(), [(0, srgb("#3b2a1c")), (0.6, srgb("#7a5534")), (1, srgb("#a98a60"))]), 0.85, None, 0.15)
    s = Net("Mat"); f = s.noise(7, s.obj(), 5); MAT["mat"] = s.done(s.ramp(f, [(0.3, srgb("#6b5535")), (0.7, srgb("#b69a63"))]), 0.93, s.bump(f, 0.02), 0.1)
    s = Net("Straw"); f = s.noise(12, s.obj(), 6); MAT["straw"] = s.done(s.ramp(f, [(0.3, srgb("#8f7238")), (0.7, srgb("#dcc07a"))]), 0.95, s.bump(f, 0.04), 0.1)

    def leaf(name, a, b, c3, trans=0.35):
        s = Net(name)
        tone = s.math("ADD", s.math("MULTIPLY", s.noise(0.8, detail=3), 0.55), s.math("MULTIPLY", s.rand(), 0.45))
        c = s.ramp(tone, [(0.25, srgb(a)), (0.5, srgb(b)), (0.75, srgb(c3))])
        d = s.n("BsdfDiffuse", {"Color": c}); t = s.n("BsdfTranslucent", {"Color": s.mix(0.6, c, srgb("#a7b23a"))})
        g = s.n("BsdfGlossy", {"Roughness": 0.42, "Color": (0.6, 0.62, 0.6)})
        m1 = s.n("MixShader", {0: trans, 1: d, 2: t}); m2 = s.n("MixShader", {0: 0.05, 1: m1, 2: g})
        s.put(m2, s.t.nodes["Material Output"].inputs[0])
        return s.m

    MAT["leaf"] = leaf("Elm leaves", "#2f431f", "#4f6a2c", "#7d8a3a")
    MAT["willow"] = leaf("Willow leaves", "#4a6128", "#708638", "#a0a94e", 0.45)
    MAT["pine"] = leaf("Cypress", "#1c2f20", "#2f4a2d", "#4b6338", 0.12)
    MAT["gold"] = leaf("Autumn leaves", "#6b5a24", "#a8842f", "#cfab4c", 0.4)
    MAT["grass"] = leaf("Grass", "#5b6a2c", "#8a8c42", "#bba95c", 0.4)
    MAT["crop"] = leaf("Millet", "#7c7a2e", "#b59a45", "#d9bd68", 0.4)
    s = Net("Bark"); f = s.noise(5, s.stretch(s.obj(), (4, 4, 0.8)), 8, 0.7); MAT["bark"] = s.done(s.ramp(f, [(0.3, srgb("#2f261d")), (0.7, srgb("#6d5c48"))]), 0.95, s.bump(f, 0.04), 0.1)


def water(name, deep, shallow, rough=0.06, ripple=0.012, scale=1.3):
    s = Net(name)
    f = s.math("ADD", s.noise(scale, s.stretch(s.world(), (1, 1.9, 1)), 5, 0.55), s.math("MULTIPLY", s.noise(scale * 5, s.stretch(s.world(), (1, 1.7, 1)), 3), 0.3))
    c = s.mix(s.span(s.noise(0.08, detail=4), 0.35, 0.7), srgb(deep), srgb(shallow))
    return s.done(c, rough, s.bump(f, ripple * 10, 0.35), 0.5)


def earth(name, dry, pale, damp, green=0.0, tracks=None):
    """trodden ground: dust, damp patches, thin grass, and wheel marks along `tracks` = (x, half width)"""
    s = Net(name)
    a = s.noise(0.09, detail=7, rough=0.62)
    b = s.noise(1.4, detail=9, rough=0.74)
    c = s.ramp(s.math("ADD", s.math("MULTIPLY", a, 0.55), s.math("MULTIPLY", b, 0.45)), [(0.36, srgb(damp)), (0.5, srgb(dry)), (0.64, srgb(pale))])
    att = s.n("Attribute", attribute_name="green").outputs["Fac"]
    g = s.math("MULTIPLY", s.math("MULTIPLY", s.span(s.noise(0.55, detail=9, rough=0.75), 0.42, 0.58), att), green)
    c = s.mix(g, c, s.ramp(b, [(0.35, srgb("#4c5527")), (0.65, srgb("#8d8a45"))]))
    peb = s.noise(9, detail=4, rough=0.8)
    c = s.mix(s.span(peb, 0.62, 0.74, 0, 0.35), c, srgb("#cdbd9c"))
    return s.done(c, 0.97, s.bump(s.math("ADD", b, s.math("MULTIPLY", peb, 0.25)), 0.09, 0.8), 0.1)


# ---------------------------------------------------------------- meshes
class Build:
    """quads and triangles gathered in numpy and handed over as one mesh, material by material"""

    def __init__(s):
        s.v, s.f, s.m, s.uv, s.names, s.n = [], [], [], [], [], 0

    def slot(s, mat):
        if mat not in s.names:
            s.names.append(mat)
        return s.names.index(mat)

    def add(s, v, f, mat, uv=None):
        v = np.asarray(v, float).reshape(-1, 3)
        f = np.asarray(f, int)
        if f.shape[1] == 3:
            f = np.column_stack([f, np.full(len(f), -1)])
        s.v.append(v)
        s.f.append(np.where(f < 0, -1, f + s.n))
        s.m.append(np.full(len(f), s.slot(mat)))
        s.uv.append(np.zeros((len(v), 2)) if uv is None else np.asarray(uv, float).reshape(-1, 2))
        s.n += len(v)
        return s

    def grid(s, P, mat, uv=None, flip=False):
        h, w = P.shape[:2]
        i = np.arange(h * w).reshape(h, w)
        q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
        return s.add(P.reshape(-1, 3), q[:, ::-1] if flip else q, mat, uv)

    def box(s, a, b, mat, taper=0.0, yaw=0.0):
        (x0, y0, z0), (x1, y1, z1) = a, b
        t = taper
        v = np.array([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0 + t, y0 + t, z1], [x1 - t, y0 + t, z1], [x1 - t, y1 - t, z1], [x0 + t, y1 - t, z1]])
        if yaw:
            c = v[:, :2].mean(0); d = v[:, :2] - c
            v[:, :2] = c + d @ np.array([[cos(yaw), sin(yaw)], [-sin(yaw), cos(yaw)]])
        return s.add(v, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], mat)

    def tube(s, p, q, r0, r1, mat, k=8):
        p, q = np.asarray(p, float), np.asarray(q, float)
        d = q - p; d /= np.linalg.norm(d) + 1e-9
        a = np.cross(d, [0, 0, 1] if abs(d[2]) < 0.9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(d, a)
        t = np.linspace(0, tau, k, endpoint=False)[:, None]
        ring = np.cos(t) * a + np.sin(t) * b
        v = np.vstack([p + ring * r0, q + ring * r1, q])
        i = np.arange(k); j = (i + 1) % k
        s.add(v, np.stack([i, j, j + k, i + k], 1), mat)
        return s.add(np.vstack([q + ring * r1, q]), np.stack([i, j, np.full(k, k)], 1), mat)

    def ball(s, c, r, mat, k=10):
        t, p = np.meshgrid(np.linspace(0, pi, k // 2 + 1), np.linspace(0, tau, k + 1), indexing="ij")
        P = np.stack([np.sin(t) * np.cos(p), np.sin(t) * np.sin(p), np.cos(t)], -1) * np.asarray(r) + np.asarray(c)
        return s.grid(P, mat, flip=True)

    def mesh(s, name, smooth=()):
        v = np.vstack(s.v).astype("f"); f = np.vstack(s.f); m = np.concatenate(s.m); uv = np.vstack(s.uv)
        size = np.where(f[:, 3] < 0, 3, 4)
        loops = f.ravel(); loops = loops[loops >= 0]
        me = bpy.data.meshes.new(name)
        me.vertices.add(len(v)); me.loops.add(len(loops)); me.polygons.add(len(f))
        me.vertices.foreach_set("co", v.ravel())
        me.loops.foreach_set("vertex_index", loops.astype("i"))
        me.polygons.foreach_set("loop_start", np.concatenate([[0], np.cumsum(size)[:-1]]).astype("i"))
        for n in s.names:
            me.materials.append(MAT[n] if isinstance(n, str) else n)
        me.polygons.foreach_set("material_index", m.astype("i"))
        sm = np.isin(m, [s.names.index(n) for n in smooth if n in s.names])
        me.polygons.foreach_set("use_smooth", sm)
        layer = me.uv_layers.new(name="UVMap")
        layer.data.foreach_set("uv", uv[loops].astype("f").ravel())
        me.update()
        return me


def fall(v, rise):
    """a tiled slope hangs: steep at the ridge, nearly flat at the eave; v from the ridge 0 to the eave 1"""
    return rise * (1 - v) ** 1.32


def slope(b, ridge, out, over, z, rise, mat, kind, yaw=0, row=0.3, sag=0.0, lift=0.0, gable=0.0, half=None, step=9):
    """one tiled slope. The ridge runs along x for `ridge` metres; the eave lies `out` metres in front.
    kind: "main" (hipped below `gable`) or "end" (the skirt under a gable)"""
    v = np.linspace(0, 1, step + 1)
    if kind == "main":
        wide = np.where(v > gable, ridge / 2 + (v - gable) * out * (1 if gable < 1 else 0), ridge / 2)
    else:
        v = gable + (1 - gable) * v
        wide = v * out
    n = max(24, int(wide.max() * 2 / row) * 6)
    u = np.linspace(-1, 1, n)
    x = u[None, :] * wide[:, None]
    y = -np.broadcast_to((v * out)[:, None], x.shape)
    k = x / row
    round_ = np.sqrt(np.clip(1 - ((k - np.round(k)) / 0.3) ** 2, 0, 1)) * 0.085
    zz = z + fall(v, rise)[:, None] + round_ + lift * (np.abs(x) / max(wide.max(), 1e-6)) ** 7 * v[:, None] ** 3 - sag * (1 - (x / wide.max()) ** 2)
    P = np.stack([x, y, zz], -1)
    uv = np.stack([x, np.broadcast_to((v * out * 3.1)[:, None], x.shape)], -1)
    if kind == "end":
        pass
    if yaw:
        c, s_ = cos(yaw), sin(yaw)
        P = np.stack([P[..., 0] * c - P[..., 1] * s_, P[..., 0] * s_ + P[..., 1] * c, P[..., 2]], -1)
    b.grid(P, mat, uv, flip=True)
    # the eave: a dark edge with some thickness
    e = P[-1]; low = e.copy(); low[:, 2] -= 0.16
    b.grid(np.stack([e, low]), "dark", flip=True)
    return P


def roof(b, L, D, z, rise, mat="tile", kind="gable", over=0.75, row=0.3, ornament=True, sag=0.03):
    """kinds: gable (ends overhang), flush (ends stand in the wall), hip-gable, hip"""
    out = D / 2 + over
    if kind in ("gable", "flush"):
        rl = L + (1.3 if kind == "gable" else 0.3)
        for yaw in (0, pi):
            P = slope(b, rl, out, over, z, rise, mat, "main", yaw, row, sag, 0.05, 1.01)
        top = z + rise
        ends = rl / 2
        for sx in (-1, 1):
            # verge tiles down each end
            for yaw in (-1, 1):
                v = np.linspace(0, 1, 9)
                for a, c in zip(v[:-1], v[1:]):
                    b.tube((sx * (ends - 0.06), yaw * a * out, z + fall(a, rise) + 0.09), (sx * (ends - 0.06), yaw * c * out, z + fall(c, rise) + 0.09), 0.1, 0.1, mat, 6)
        # the gable triangles
        for sx in (-1, 1):
            v = np.linspace(-1, 1, 15)
            hx = sx * (L / 2 + (0.02 if kind == "gable" else 0.0))
            y = v * D / 2
            tz = z + fall(np.abs(y) / out, rise) - 0.1
            P = np.stack([np.stack([np.full(15, hx), y, tz], -1), np.stack([np.full(15, hx), y, np.full(15, z - 0.4)], -1)])
            b.grid(P, "plaster" if kind == "gable" else "brick", flip=sx < 0)
        ridge_half = ends
    else:
        g = 0.0 if kind == "hip" else 0.46
        rl = L - D + 0.2 if kind == "hip" else L - D * 0.62
        rl = max(rl, D * 0.35)
        ext = rl / 2 + (1 - g) * out
        for yaw in (0, pi):
            slope(b, rl, out, over, z, rise, mat, "main", yaw, row, sag, 0.42, g, step=11)
        for sx in (-1, 1):
            # the skirts at the ends
            v = np.linspace(g, 1, 9)
            wide = v * out
            n = max(24, int(out * 2 / row) * 6)
            u = np.linspace(-1, 1, n)
            y = u[None, :] * wide[:, None]
            x = sx * (rl / 2 + (v - g) * out)[:, None] + 0 * y
            k = y / row
            zz = z + fall(v, rise)[:, None] + np.sqrt(np.clip(1 - ((k - np.round(k)) / 0.3) ** 2, 0, 1)) * 0.085 + 0.42 * (np.abs(y) / out) ** 7 * v[:, None] ** 3
            P = np.stack([x, y, zz], -1)
            b.grid(P, mat, np.stack([y, x * 3.1], -1), flip=sx < 0)
            e = P[-1]; low = e.copy(); low[:, 2] -= 0.16
            b.grid(np.stack([e, low]), "dark", flip=sx < 0)
            if g:
                t = np.linspace(-1, 1, 11) * g * out
                tz = z + fall(np.abs(t) / out, rise)
                hx = sx * (rl / 2 - 0.15)
                b.grid(np.stack([np.stack([0 * t + hx, t, tz], -1), np.stack([0 * t + hx, t, 0 * t + z + fall(g, rise) - 0.1], -1)]), "red", flip=sx < 0)
            for sy in (-1, 1):
                # hip ridges down to the corners
                w = np.linspace(g, 1, 8)
                pts = [(sx * (rl / 2 + (a - g) * out), sy * a * out, z + fall(a, rise) + 0.12 + 0.42 * a ** 10) for a in w]
                for p, q in zip(pts[:-1], pts[1:]):
                    b.tube(p, q, 0.15, 0.15, mat, 6)
                if g:
                    w = np.linspace(0, g, 5)
                    pts = [(sx * (rl / 2 - 0.05), sy * a * out, z + fall(a, rise) + 0.12) for a in w]
                    for p, q in zip(pts[:-1], pts[1:]):
                        b.tube(p, q, 0.14, 0.14, mat, 6)
        ridge_half = rl / 2
        top = z + rise
    # the main ridge, a course of tiles with an upturned end
    b.box((-ridge_half, -0.14, top - 0.06), (ridge_half, 0.14, top + 0.34), mat)
    if ornament:
        for sx in (-1, 1):
            b.box((sx * ridge_half - 0.2, -0.13, top + 0.1), (sx * ridge_half + 0.2, 0.13, top + 0.82), mat, 0.07)
            b.box((sx * (ridge_half + 0.18) - 0.12, -0.09, top + 0.62), (sx * (ridge_half + 0.18) + 0.12, 0.09, top + 1.02), mat, 0.05)
    return top


def bays(b, L, D, z0, h, n, frame="red", fill="paper", wall="plaster", front=True, open_=False, sill=0.75):
    """posts, a beam, lattice windows or an open shopfront on the front; plain walls on the other sides"""
    x = np.linspace(-L / 2, L / 2, n + 1)
    y = -D / 2
    b.box((-L / 2, D / 2 - 0.3, z0), (L / 2, D / 2, z0 + h), wall)
    for sx in (-1, 1):
        a = sx * L / 2
        b.box((min(a, a - sx * 0.3), -D / 2 + 0.1, z0), (max(a, a - sx * 0.3), D / 2, z0 + h), wall)
    for p in x:
        b.tube((p, y, z0), (p, y, z0 + h), 0.15, 0.14, frame, 8)
        b.tube((p, D / 2 + 0.02, z0), (p, D / 2 + 0.02, z0 + h), 0.13, 0.13, frame, 6)
    b.box((-L / 2 - 0.2, y - 0.14, z0 + h - 0.42), (L / 2 + 0.2, y + 0.14, z0 + h - 0.05), frame)
    b.box((-L / 2 - 0.2, D / 2 - 0.1, z0 + h - 0.36), (L / 2 + 0.2, D / 2 + 0.14, z0 + h - 0.05), frame)
    if not front:
        b.box((-L / 2, y + 0.02, z0), (L / 2, y + 0.26, z0 + h), wall)
        return
    for i, (p, q) in enumerate(zip(x[:-1], x[1:])):
        w = q - p
        mid = i == n // 2
        if open_:
            b.box((p + 0.15, y + 1.6, z0), (q - 0.15, y + 1.7, z0 + h - 0.4), "dark")
            if i % 2 == 0:
                b.box((p + 0.3, y - 0.05, z0), (q - 0.3, y + 0.55, z0 + 0.95), "wood")
            continue
        b.box((p + 0.14, y + 0.08, z0), (q - 0.14, y + 0.16, z0 + h - 0.4), "dark" if mid else fill)
        if not mid:
            b.box((p + 0.14, y - 0.02, z0), (q - 0.14, y + 0.12, z0 + sill), wall)
        k = 6
        for j in range(1, k):
            t = p + 0.14 + (w - 0.28) * j / k
            b.box((t - 0.025, y + 0.02, z0 + (0.1 if mid else sill)), (t + 0.025, y + 0.09, z0 + h - 0.42), frame)
        for t in (sill, sill + (h - 0.42 - sill) * 0.45, h - 0.75):
            b.box((p + 0.14, y + 0.01, z0 + t - 0.04), (q - 0.14, y + 0.1, z0 + t + 0.04), frame)


def house(n=3, bay=3.2, D=6.0, h=3.2, rise=2.3, kind="gable", tile="tile", frame="red", wall="plaster", fill="paper", base=0.45, open_=False, thatch=False, plinth="ashlar", row=0.3):
    b = Build()
    L = n * bay
    b.box((-L / 2 - 0.7, -D / 2 - 0.9, -1.5), (L / 2 + 0.7, D / 2 + 0.6, base), plinth)
    b.box((-1.1, -D / 2 - 1.5, -1.5), (1.1, -D / 2 - 0.8, base * 0.5), plinth)
    bays(b, L, D, base, h, n, frame, fill, wall, True, open_)
    if thatch:
        out = D / 2 + 0.8
        for yaw in (0, pi):
            v = np.linspace(0, 1, 12); u = np.linspace(-1, 1, 40)
            x = u[None] * (L / 2 + 0.7) * np.ones((12, 1)); y = -np.broadcast_to((v * out)[:, None], x.shape)
            z = base + h + rise * (1 - v[:, None]) ** 1.08 + 0.32 + R.normal(0, 0.035, x.shape) - 0.1 * u[None] ** 6
            P = np.stack([x * cos(yaw) - y * sin(yaw), x * sin(yaw) + y * cos(yaw), z], -1)
            b.grid(P, "thatch", flip=True)
            e = P[-1]; low = e.copy(); low[:, 2] -= 0.34
            b.grid(np.stack([e, low]), "thatch", flip=True)
        for sx in (-1, 1):
            t = np.linspace(-1, 1, 13); y = t * out; z = base + h + rise * (1 - np.abs(t)) ** 1.08 + 0.3
            b.grid(np.stack([np.stack([0 * t + sx * (L / 2 + 0.69), y, z], -1), np.stack([0 * t + sx * (L / 2 + 0.69), y, z - 0.36], -1)]), "thatch", flip=sx < 0)
            y = t * D / 2; z = base + h + rise * (1 - np.abs(y) / out) ** 1.08
            b.grid(np.stack([np.stack([0 * t + sx * (L / 2 - 0.02), y, z], -1), np.stack([0 * t + sx * (L / 2 - 0.02), y, 0 * z + base + h - 0.2], -1)]), wall, flip=sx < 0)
        b.tube((-L / 2 - 0.6, 0, base + h + rise + 0.32), (L / 2 + 0.6, 0, base + h + rise + 0.32), 0.24, 0.24, "thatch", 8)
    else:
        roof(b, L, D, base + h, rise, tile, kind, row=row)
    return b.mesh("House", ("thatch",))


def tower(n=3, bay=3.4, D=8.0, h=(3.4, 3.0), rise=2.6, tile="tile", frame="red", base=0.5, kind="hip-gable", balcony=True, open_=False, plinth="ashlar"):
    """two storeys, a skirt roof between them"""
    b = Build(); L = n * bay
    b.box((-L / 2 - 0.9, -D / 2 - 1.1, -1.5), (L / 2 + 0.9, D / 2 + 0.8, base), plinth)
    bays(b, L, D, base, h[0], n, frame, open_=open_)
    z = base + h[0]
    for yaw, w, d in ((0, L, D), (pi, L, D)):
        v = np.linspace(0, 1, 6); wide = w / 2 + v * 1.5; u = np.linspace(-1, 1, int(w / 0.3) * 6)
        x = u[None] * wide[:, None]; y = -(d / 2 + v * 1.5)[:, None] + 0 * x; k = x / 0.3
        zz = z + 0.75 * (1 - v[:, None]) ** 1.2 + np.sqrt(np.clip(1 - ((k - np.round(k)) / 0.3) ** 2, 0, 1)) * 0.08 + 0.25 * np.abs(u[None]) ** 9 * v[:, None] ** 3
        P = np.stack([x * cos(yaw) - y * sin(yaw), x * sin(yaw) + y * cos(yaw), zz], -1)
        b.grid(P, tile, np.stack([x, y * 3.1], -1), flip=True); e = P[-1]; low = e.copy(); low[:, 2] -= 0.15; b.grid(np.stack([e, low]), "dark", flip=True)
    for sx in (-1, 1):
        v = np.linspace(0, 1, 6); wide = D / 2 + v * 1.5; u = np.linspace(-1, 1, int(D / 0.3) * 6)
        y = u[None] * wide[:, None]; x = sx * (L / 2 + v * 1.5)[:, None] + 0 * y; k = y / 0.3
        zz = z + 0.75 * (1 - v[:, None]) ** 1.2 + np.sqrt(np.clip(1 - ((k - np.round(k)) / 0.3) ** 2, 0, 1)) * 0.08 + 0.25 * np.abs(u[None]) ** 9 * v[:, None] ** 3
        P = np.stack([x, y, zz], -1); b.grid(P, tile, np.stack([y, x * 3.1], -1), flip=sx < 0); e = P[-1]; low = e.copy(); low[:, 2] -= 0.15; b.grid(np.stack([e, low]), "dark", flip=sx < 0)
    z += 0.7
    if balcony:
        b.box((-L / 2 - 0.55, -D / 2 - 0.55, z - 0.05), (L / 2 + 0.55, D / 2 + 0.55, z + 0.1), frame)
        for y in (-D / 2 - 0.5, D / 2 + 0.5):
            b.box((-L / 2 - 0.5, y - 0.04, z + 0.95), (L / 2 + 0.5, y + 0.04, z + 1.05), frame)
            for x in np.linspace(-L / 2 - 0.5, L / 2 + 0.5, n * 4 + 1):
                b.box((x - 0.04, y - 0.04, z), (x + 0.04, y + 0.04, z + 1.0), frame)
    Lu, Du = L - 0.6, D - 0.8
    bays(b, Lu, Du, z, h[1], n, frame)
    roof(b, Lu, Du, z + h[1], rise, tile, kind, over=1.1)
    return b.mesh("Tower")


def wall_run(L, h=2.4, t=0.55, body="mud", cap="tile"):
    b = Build()
    b.box((-L / 2, -t / 2, -1.2), (L / 2, t / 2, h), body, 0.03)
    n = int(L / 0.3) * 6; x = np.linspace(-L / 2, L / 2, n)
    for s_ in (-1, 1):
        v = np.array([0, 0.5, 1.0])[:, None]; k = x[None] / 0.3
        P = np.stack([x[None] + 0 * v, s_ * v * (t / 2 + 0.28) + 0 * x[None], h + 0.34 * (1 - v) + np.sqrt(np.clip(1 - ((k - np.round(k)) / 0.3) ** 2, 0, 1)) * 0.07], -1)
        b.grid(P, cap, np.stack([x[None] + 0 * v, v * 1.5 + 0 * x[None]], -1), flip=s_ < 0)
    b.box((-L / 2, -0.1, h + 0.3), (L / 2, 0.1, h + 0.5), cap)
    return b.mesh("Wall")


def city_wall(L, h, batter=0.24, top=8.0, body="rammed", crenel=False, wobble=0.25, gap=None):
    """a wall along x, its foot at z=0; `gap` = (x0, x1) left open for a gate"""
    b = Build()
    spans = [(-L / 2, L / 2)] if gap is None else [(-L / 2, gap[0]), (gap[1], L / 2)]
    for a, c in spans:
        n = max(4, int((c - a) / 1.2)); x = np.linspace(a, c, n)
        for s_ in (-1, 1):
            v = np.linspace(-0.15, 1, 14)[:, None]
            y = s_ * (top / 2 + (1 - v) * h * batter) + 0 * x[None]
            y = y + s_ * wobble * np.sin(x[None] * 0.31 + v * 2) * np.sin(x[None] * 0.083 + 1) * 0.6
            P = np.stack([x[None] + 0 * v, y, v * h + 0 * x[None]], -1)
            b.grid(P, body, flip=s_ > 0)
        t = np.linspace(-1, 1, 7)[:, None]
        b.grid(np.stack([x[None] + 0 * t, t * top / 2 + 0 * x[None], h + 0.05 * np.sin(x[None] * 0.7 + t * 3)], -1), "rammed" if body == "rammed" else "brick")
        for e in (a, c):
            v = np.linspace(-0.15, 1, 14); w = top / 2 + (1 - v) * h * batter
            b.grid(np.stack([np.stack([0 * v + e, -w, v * h], -1), np.stack([0 * v + e, w, v * h], -1)], 1), body, flip=e == a)
        for q in np.arange(a + 34, c - 20, 68.0):
            q0 = q + (0 if gap else 0)
            b.box((q0 - 7 - h * batter, -top / 2 - 8 - h * batter * 2, -1), (q0 + 7 + h * batter, 0, h + 0.02), body, h * batter)
            if crenel:
                for w in np.arange(q0 - 6.6, q0 + 6, 2.0):
                    b.box((w, -top / 2 - 8 - h * batter + 0.1, h - 0.1), (w + 1.35, -top / 2 - 7.5 - h * batter, h + 1.5), body)
        if crenel:
            for q in np.arange(a + 0.7, c - 0.5, 2.0):
                b.box((q, -top / 2 - 0.05, h - 0.1), (q + 1.35, -top / 2 + 0.4, h + 1.55), body)
            b.box((a, -top / 2 - 0.05, h - 0.1), (c, -top / 2 + 0.4, h + 0.75), body)
            b.box((a, top / 2 - 0.35, h - 0.1), (c, top / 2, h + 0.7), body)
    return b.mesh("City wall")


def gatehouse(ways=1, h=9.0, way=4.6, body="rammed", tile="tile", frame="red", arch=False, storeys=2, wide=30.0):
    """a gate: a block with its passages, a timber hall on top"""
    b = Build(); D = 16.0
    pitch = way + 3.4
    x0 = -(ways - 1) / 2 * pitch
    edges = [-wide / 2]
    for i in range(ways):
        edges += [x0 + i * pitch - way / 2, x0 + i * pitch + way / 2]
    edges += [wide / 2]
    hw = 6.0
    for a, c in zip(edges[::2], edges[1::2]):
        l, r = (0.9 if a == edges[0] else 0), (0.9 if c == edges[-1] else 0)
        v = np.array([[a - l, -D / 2 - 0.9, -1], [c + r, -D / 2 - 0.9, -1], [c + r, D / 2 + 0.9, -1], [a - l, D / 2 + 0.9, -1], [a, -D / 2, h], [c, -D / 2, h], [c, D / 2, h], [a, D / 2, h]])
        b.add(v, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], body)
    for i in range(ways):
        a, c = x0 + (i * pitch) - way / 2, x0 + i * pitch + way / 2
        b.box((a, -D / 2, hw), (c, D / 2, h), body)
        b.box((a, 1.5, -0.2), (c, 1.8, hw), "dark")
        if arch:
            t = np.linspace(0, pi, 15)
            for u, w in zip(t[:-1], t[1:]):
                m = (a + c) / 2; r = way / 2
                p = np.array([[m + r * cos(u), -D / 2 - 0.02, hw - r + r * sin(u)], [m + r * cos(w), -D / 2 - 0.02, hw - r + r * sin(w)], [m + r * cos(w), -D / 2 - 0.02, hw], [m + r * cos(u), -D / 2 - 0.02, hw]])
                b.add(p, [[0, 1, 2, 3]], body)
        else:
            b.box((a, -D / 2 - 0.1, hw - 0.5), (c, -D / 2 + 0.6, hw), frame)
            for y in np.linspace(-D / 2 + 0.3, 1.2, 6):
                b.box((a, y - 0.18, 0), (a + 0.35, y + 0.18, hw), frame); b.box((c - 0.35, y - 0.18, 0), (c, y + 0.18, hw), frame)
    n = 7 if wide > 26 else 5; L = wide * 0.78; Dt = 9.5
    b.box((-L / 2 - 1.6, -Dt / 2 - 1.6, h), (L / 2 + 1.6, Dt / 2 + 1.6, h + 0.35), "wood")
    z = h + 0.35
    for y in (-Dt / 2 - 1.5,):
        b.box((-L / 2 - 1.5, y - 0.05, z + 0.95), (L / 2 + 1.5, y + 0.05, z + 1.05), frame)
        for x in np.linspace(-L / 2 - 1.5, L / 2 + 1.5, n * 4 + 1):
            b.box((x - 0.05, y - 0.05, z), (x + 0.05, y + 0.05, z + 1.05), frame)
    bays(b, L, Dt, z, 3.6, n, frame)
    if storeys == 2:
        z2 = z + 3.6
        for yaw in (0, pi):
            v = np.linspace(0, 1, 6); wd = L / 2 + v * 2.0; u = np.linspace(-1, 1, int(L / 0.36) * 6)
            x = u[None] * wd[:, None]; y = -(Dt / 2 + v * 2.0)[:, None] + 0 * x; k = x / 0.36
            zz = z2 + 1.0 * (1 - v[:, None]) ** 1.2 + np.sqrt(np.clip(1 - ((k - np.round(k)) / 0.3) ** 2, 0, 1)) * 0.09 + 0.45 * np.abs(u[None]) ** 11 * v[:, None] ** 3
            P = np.stack([x * cos(yaw) - y * sin(yaw), x * sin(yaw) + y * cos(yaw), zz], -1)
            b.grid(P, tile, np.stack([x, y * 3.1], -1), flip=True); e = P[-1]; low = e.copy(); low[:, 2] -= 0.18; b.grid(np.stack([e, low]), "dark", flip=True)
        for sx in (-1, 1):
            v = np.linspace(0, 1, 6); wd = Dt / 2 + v * 2.0; u = np.linspace(-1, 1, int(Dt / 0.36) * 6)
            y = u[None] * wd[:, None]; x = sx * (L / 2 + v * 2.0)[:, None] + 0 * y
            zz = z2 + 1.0 * (1 - v[:, None]) ** 1.2 + 0.45 * np.abs(u[None]) ** 11 * v[:, None] ** 3
            b.grid(np.stack([x, y, zz], -1), tile, np.stack([y, x * 3.1], -1), flip=sx < 0)
        z = z2 + 0.9
        b.box((-L / 2 - 0.6, -Dt / 2 - 0.6, z), (L / 2 + 0.6, Dt / 2 + 0.6, z + 0.15), frame)
        bays(b, L - 1.2, Dt - 1.0, z + 0.15, 3.0, n, frame)
        roof(b, L - 1.2, Dt - 1.0, z + 3.15, 4.0, tile, "hip-gable", over=1.9, row=0.36)
    else:
        roof(b, L, Dt, z + 3.6, 4.0, tile, "hip-gable", over=1.8, row=0.36)
    return b.mesh("Gate")


def pagoda(h=46.0, r=7.0, floors=11, body="ashlar", tile="tile-old"):
    b = Build(); k = 8; z = 0.0
    a = np.arange(k + 1) * tau / k + tau / 16
    for i in range(floors):
        fh = h / floors * (1.18 - 0.36 * i / floors); q = r * (1 - 0.5 * (i / floors) ** 1.15)
        ring = lambda rr, zz: np.stack([rr * np.cos(a), rr * np.sin(a), 0 * a + zz], -1)
        b.grid(np.stack([ring(q, z), ring(q * 0.985, z + fh * 0.72)]), body)
        b.grid(np.stack([ring(q * 0.985, z + fh * 0.72), ring(q * 1.22, z + fh * 0.78), ring(q * 1.24, z + fh * 0.82), ring(q * 0.97, z + fh)]), tile)
        for j in range(k):
            m = (a[j] + a[j + 1]) / 2; c = np.array([cos(m), sin(m)]) * q * cos(tau / 16) * 1.004; t = np.array([-sin(m), cos(m)])
            for w0, w1, zz0, zz1 in ((-0.55, 0.55, 0.12, 0.55),):
                p = [np.array([*(c + t * w0), z + fh * zz0]), np.array([*(c + t * w1), z + fh * zz0]), np.array([*(c + t * w1), z + fh * zz1]), np.array([*(c + t * w0), z + fh * zz1])]
                if j % 2 == i % 2:
                    b.add(p, [[0, 1, 2, 3]], "dark")
        z += fh
    b.tube((0, 0, z), (0, 0, z + 1.2), r * 0.42, 0.9, tile, 8)
    b.tube((0, 0, z + 1.2), (0, 0, z + 5.2), 0.5, 0.08, "dark", 8)
    return b.mesh("Pagoda")


def terrace(tiers=3, w=70.0, d=46.0, step=5.0, rise=4.6, tile="tile-old"):
    """a hall on stepped banks of pounded earth, the grand form of the Warring States"""
    b = Build(); z = 0
    for i in range(tiers):
        W, D = w - i * step * 3.4, d - i * step * 2.3
        b.box((-W / 2, -D / 2, z - 1), (W / 2, D / 2, z + rise), "rammed", 0.7)
        n = int(W // 5.5)
        for x in np.linspace(-W / 2 + 3, W / 2 - 3, n):
            b.tube((x, -D / 2 - 0.2, z), (x, -D / 2 - 0.2, z + 3.4), 0.2, 0.18, "red", 6)
        P = np.stack([np.stack([np.array([-W / 2 - 0.6, W / 2 + 0.6]), np.full(2, -D / 2 + 1.0), np.full(2, z + 4.7)], -1), np.stack([np.array([-W / 2 - 0.6, W / 2 + 0.6]), np.full(2, -D / 2 - 2.1), np.full(2, z + 3.4)], -1)])
        b.grid(P, tile, flip=True)
        b.box((-3.4, -D / 2 - 5, z - 1), (3.4, -D / 2 + 0.4, z + rise * 0.5), "ashlar"); b.box((-3.4, -D / 2 - 2.6, z - 1), (3.4, -D / 2 + 0.4, z + rise), "ashlar")
        z += rise
    L, D = w - tiers * step * 3.4, d - tiers * step * 2.3
    bays(b, L, D, z, 5.0, 7, "red", "paper", "plaster"); roof(b, L, D, z + 5.0, 5.2, tile, "hip", over=2.0, row=0.42)
    return b.mesh("Terrace")


# ---------------------------------------------------------------- living things
def tree(seed, h=9.0, spread=3.6, kind="leaf", leaves=15000, size=0.17, droop=0.0, trunk=0.34):
    r = np.random.default_rng(seed); b = Build(); tips = []

    def limb(p, d, length, rad, depth):
        n = 4
        for i in range(n):
            d = d + r.normal(0, 0.13, 3) + np.array([0, 0, 0.05 if depth < 3 else -droop * 0.3]); d /= np.linalg.norm(d)
            q = p + d * length / n; r1 = rad * (1 - 0.32 * (i + 1) / n)
            b.tube(p, q, rad * (1 - 0.32 * i / n), r1, "bark", 7 if depth < 2 else 5)
            p = q
            if depth >= 2:
                tips.append((p, depth))
            if depth < 4 and i >= 1:
                side = r.normal(0, 1, 3); side -= d * side.dot(d); side /= np.linalg.norm(side)
                limb(p, d * 0.6 + side * r.uniform(0.55, 0.95) + np.array([0, 0, 0.12]), length * r.uniform(0.55, 0.72), r1 * 0.6, depth + 1)
        if depth < 4:
            limb(p, d + r.normal(0, 0.25, 3), length * 0.66, rad * 0.62, depth + 1)

    limb(np.array([0, 0, -0.4]), np.array([r.normal(0, 0.05), r.normal(0, 0.05), 1.0]), h * 0.42, trunk, 0)
    T = np.array([t[0] for t in tips]); T = T[T[:, 2] > h * 0.26]
    c = T.mean(0); e = np.maximum(np.abs(T - c).max(0), 1e-3)
    s_ = np.array([spread, spread, h * 0.36]) / e
    s_ = np.clip(s_, 0.8, 1.25)
    k = r.integers(0, len(T), leaves)
    P = T[k] + r.normal(0, 1, (leaves, 3)) * np.array([0.52, 0.52, 0.42]) * (h / 9)
    if droop:
        P[:, 2] -= np.abs(r.exponential(droop, leaves))
        P[:, 2] = np.maximum(P[:, 2], 0.7)
    nrm = r.normal(0, 1, (leaves, 3)); nrm[:, 2] = np.abs(nrm[:, 2]) + 0.5; nrm /= np.linalg.norm(nrm, axis=1)[:, None]
    a = np.cross(nrm, r.normal(0, 1, (leaves, 3))); a /= np.linalg.norm(a, axis=1)[:, None]
    if droop:
        a = np.array([0, 0, 1.0]) + r.normal(0, 0.22, (leaves, 3)); a /= np.linalg.norm(a, axis=1)[:, None]
    g = np.cross(nrm, a); g /= np.linalg.norm(g, axis=1)[:, None] + 1e-9
    z = size * r.uniform(0.6, 1.35, (leaves, 1)); wide = 0.55 if not droop else 0.22; tall = 1.0 if not droop else 1.9
    V = np.stack([P - a * z * tall, P + g * z * wide, P + a * z * tall, P - g * z * wide], 1).reshape(-1, 3)
    i = np.arange(leaves)[:, None] * 4
    b.add(V, i + np.array([0, 1, 2, 3]), {"leaf": "leaf", "willow": "willow", "gold": "gold", "pine": "pine"}[kind])
    return b.mesh("Tree", ("bark",))


def cypress(seed, h=9.0, leaves=11000):
    r = np.random.default_rng(seed); b = Build()
    b.tube((0, 0, -0.4), (0, 0, h * 0.95), 0.26, 0.04, "bark", 7)
    t = r.beta(1.3, 1.7, leaves); a = r.uniform(0, tau, leaves); q = 1.5 * h / 9 * np.sin(np.clip(t * 1.02, 0, 1) ** 0.62 * pi) ** 0.8 * (0.62 + 0.38 * np.sqrt(r.random(leaves))) * (1 + 0.16 * np.sin(a * 3 + t * 19))
    P = np.stack([q * np.cos(a), q * np.sin(a), h * (0.13 + 0.87 * t)], -1)
    u = np.stack([np.cos(a) * 0.45, np.sin(a) * 0.45, 0 * a + 1], -1) + r.normal(0, 0.25, (leaves, 3)); u /= np.linalg.norm(u, axis=1)[:, None]
    g = np.cross(u, r.normal(0, 1, (leaves, 3))); g /= np.linalg.norm(g, axis=1)[:, None]; z = r.uniform(0.12, 0.26, (leaves, 1))
    V = np.stack([P - u * z, P + g * z * 0.35, P + u * z, P - g * z * 0.35], 1).reshape(-1, 3)
    b.add(V, np.arange(leaves)[:, None] * 4 + np.array([0, 1, 2, 3]), "pine")
    return b.mesh("Cypress", ("bark",))


def tuft(seed, n=70, h=0.5, mat="grass"):
    r = np.random.default_rng(seed); p = r.normal(0, 0.22, (n, 2)); a = r.uniform(0, tau, n); k = r.uniform(0.4, 1.1, n) * h
    w = 0.028; c, s_ = np.cos(a), np.sin(a)
    V = np.stack([np.stack([p[:, 0] - s_ * w, p[:, 1] + c * w, 0 * a - 0.05], -1), np.stack([p[:, 0] + s_ * w, p[:, 1] - c * w, 0 * a - 0.05], -1), np.stack([p[:, 0] + c * k * 0.45, p[:, 1] + s_ * k * 0.45, k], -1)], 1).reshape(-1, 3)
    b = Build(); b.add(V, np.arange(n)[:, None] * 3 + np.array([0, 1, 2]), mat)
    return b.mesh("Tuft")


def person(seed, hat=0, load=None):
    r = np.random.default_rng(seed); b = Build(); h = r.uniform(0.94, 1.06); w = r.uniform(0.9, 1.1)
    # a long gown, narrow at the belt, over the feet
    prof = [(0.0, 0.25), (0.1, 0.255), (0.5, 0.215), (0.92, 0.17), (1.0, 0.165), (1.25, 0.2), (1.38, 0.19), (1.44, 0.09), (1.5, 0.06)]
    t = np.linspace(0, tau, 13)
    lean = r.uniform(0.0, 0.06)
    P = np.array([[[q * w * np.cos(a) * 1.1, q * w * np.sin(a) * 0.8 - lean * z, z * h] for a in t] for z, q in prof])
    b.grid(P, "cloth", flip=True)
    b.ball((0, -lean * 1.6, 1.6 * h), (0.1, 0.11, 0.125), "skin", 10)
    for sx in (-1, 1):
        sw = r.uniform(-0.25, 0.32)
        b.tube((sx * 0.19 * w, 0, 1.36 * h), (sx * 0.27 * w, -sw * 0.5, 1.08 * h), 0.075, 0.09, "cloth", 7)
        b.tube((sx * 0.27 * w, -sw * 0.5, 1.08 * h), (sx * 0.23 * w, -sw - 0.08, 0.88 * h), 0.09, 0.12, "cloth", 7)
        b.tube((sx * 0.09, -sx * 0.13, 0.14), (sx * 0.09, -sx * 0.13 - 0.05, -0.02), 0.06, 0.07, "dark", 6)
    top = 1.68 * h
    if hat == 1:
        b.tube((0, 0, top - 0.02), (0, 0, top + 0.17), 0.31, 0.02, "straw", 12)
    elif hat == 2:
        b.box((-0.1, -0.09, top - 0.02), (0.1, 0.1, top + 0.13), "dark"); b.box((-0.34, -0.015, top + 0.0), (0.34, 0.015, top + 0.035), "dark")
    else:
        b.ball((0, 0.03, top - 0.03), (0.09, 0.09, 0.09), "dark", 8)
    if load == "pole":
        b.tube((0, -0.85, 1.46 * h), (0, 0.85, 1.46 * h), 0.022, 0.022, "wood", 5)
        for y in (-0.8, 0.8):
            b.tube((0, y, 0.38), (0, y, 0.72), 0.2, 0.26, "mat", 9); b.tube((0, y, 0.72), (0, y, 1.45 * h), 0.006, 0.006, "dark", 3)
            b.ball((0, y, 0.72), (0.23, 0.23, 0.13), "straw" if seed % 2 else "leaf", 8)
    elif load == "umbrella":
        b.tube((0.24, -0.1, 0.9), (0.24, -0.1, 2.15), 0.015, 0.015, "wood", 5); b.tube((0.24, -0.1, 1.98), (0.24, -0.1, 2.22), 0.72, 0.03, "awning", 14)
    elif load == "pack":
        b.ball((0, 0.24, 1.12), (0.19, 0.16, 0.26), "mat", 8)
    return b.mesh("Person", ("cloth", "skin", "straw"))


def beast(kind="ox", pull=False):
    b = Build(); m = "hide"
    if kind == "ox":
        b.ball((0, 0.1, 1.05), (0.36, 0.95, 0.42), m, 14); b.ball((0, -0.62, 1.2), (0.3, 0.42, 0.4), m, 12); b.ball((0, -1.2, 1.12), (0.16, 0.34, 0.18), m, 10)
        for s_ in (-1, 1):
            b.tube((s_ * 0.12, -1.02, 1.28), (s_ * 0.36, -1.05, 1.5), 0.045, 0.012, "paper", 6)
            for y in (-0.55, 0.72):
                b.tube((s_ * 0.2, y, 0.9), (s_ * 0.19, y + 0.05, 0.0), 0.12, 0.06, m, 7)
    elif kind == "horse":
        b.ball((0, 0.1, 1.2), (0.29, 0.85, 0.34), m, 14); b.tube((0, -0.6, 1.3), (0, -1.12, 1.85), 0.24, 0.13, m, 9); b.ball((0, -1.32, 1.78), (0.11, 0.32, 0.13), m, 9); b.tube((0, 0.88, 1.3), (0, 1.15, 0.7), 0.06, 0.09, "dark", 6)
        for s_ in (-1, 1):
            for y in (-0.55, 0.7):
                b.tube((s_ * 0.17, y, 1.05), (s_ * 0.16, y + 0.04 * s_, 0.0), 0.1, 0.045, m, 7)
    else:
        b.ball((0, 0.1, 1.55), (0.36, 0.95, 0.42), m, 14)
        for y in (-0.25, 0.5):
            b.ball((0, y, 1.98), (0.2, 0.26, 0.34), m, 10)
        b.tube((0, -0.75, 1.5), (0, -1.15, 1.35), 0.19, 0.15, m, 8); b.tube((0, -1.15, 1.35), (0, -1.35, 2.05), 0.15, 0.1, m, 8); b.ball((0, -1.55, 2.08), (0.1, 0.27, 0.12), m, 9)
        for s_ in (-1, 1):
            b.ball((s_ * 0.45, 0.12, 1.45), (0.24, 0.42, 0.34), "mat", 8)
            for y in (-0.6, 0.75):
                b.tube((s_ * 0.2, y, 1.3), (s_ * 0.19, y, 0.0), 0.11, 0.06, m, 7)
    if pull:
        for s_ in (-1, 1):
            b.tube((s_ * 0.55, -1.0, 1.05), (s_ * 0.6, 3.1, 0.95), 0.045, 0.045, "wood", 6)
            t = np.linspace(0, tau, 21)
            for q, w in zip(t[:-1], t[1:]):
                b.tube((s_ * 0.86, 2.5 + 0.82 * cos(q), 0.82 + 0.82 * sin(q)), (s_ * 0.86, 2.5 + 0.82 * cos(w), 0.82 + 0.82 * sin(w)), 0.06, 0.06, "dark", 5)
            for q in np.linspace(0, tau, 11)[:-1]:
                b.tube((s_ * 0.86, 2.5, 0.82), (s_ * 0.86, 2.5 + 0.8 * cos(q), 0.82 + 0.8 * sin(q)), 0.03, 0.025, "wood", 4)
        b.box((-0.72, 1.3, 0.98), (0.72, 3.7, 1.1), "wood")
        t = np.linspace(0, pi, 12); y = np.array([1.45, 3.6])
        b.grid(np.stack([np.stack([0.72 * np.cos(t), 0 * t + q, 1.35 + 0.95 * np.sin(t)], -1) for q in y]), "mat")
        for s_ in (-1, 1):
            b.box((s_ * 0.7 - 0.03, 1.45, 1.05), (s_ * 0.7 + 0.03, 3.6, 1.4), "mat")
    return b.mesh("Beast", ("hide", "mat"))


def boat(L=15.0, W=3.0, cabin=True, mast=False, cargo=False):
    b = Build(); t = np.linspace(-1, 1, 23); a = np.linspace(-1, 1, 11)
    wide = W / 2 * np.clip(1 - np.abs(t) ** 3.2, 0.0, 1) ** 0.6 + 0.42; keel = -0.55 + 0.75 * np.abs(t) ** 3; rim = 0.72 + 0.85 * np.abs(t) ** 2.6
    P = np.stack([np.stack([a * w, 0 * a + q * L / 2, k + (r_ - k) * np.abs(a) ** 2.4], -1) for q, w, k, r_ in zip(t, wide, keel, rim)])
    b.grid(P, "wood", flip=True); b.grid(P * [0.94, 0.99, 1] + [0, 0, 0.04], "wood")
    b.grid(np.stack([np.stack([a * w * 0.93, 0 * a + q * L / 2, 0 * a + 0.38 + 0.8 * abs(q) ** 2.6], -1) for q, w in zip(t, wide)]), "wood")
    for s_ in (-1, 1):
        for i in range(len(t) - 1):
            b.tube((s_ * wide[i], t[i] * L / 2, rim[i]), (s_ * wide[i + 1], t[i + 1] * L / 2, rim[i + 1]), 0.07, 0.07, "dark", 5)
    if cabin:
        u = np.linspace(0, pi, 15); y = np.linspace(-L * 0.17, L * 0.27, 13)
        b.grid(np.stack([np.stack([W * 0.47 * np.cos(u), 0 * u + q, 0.75 + (1.62 + 0.05 * (i % 2)) * np.sin(u) ** 0.8], -1) for i, q in enumerate(y)]), "mat")
        b.box((-W * 0.38, -L * 0.165, 0.5), (W * 0.38, -L * 0.15, 1.9), "dark")
    if cargo:
        r = np.random.default_rng(int(L * 10))
        for _ in range(26):
            b.ball((r.uniform(-W * 0.3, W * 0.3), r.uniform(-L * 0.3, L * 0.3), r.uniform(0.6, 1.15)), (0.42, 0.55, 0.26), "mat", 8)
    if mast:
        b.tube((0, -L * 0.1, 0.4), (0, -L * 0.1, L * 0.72), 0.13, 0.06, "wood", 7)
        for s_ in (-1, 1):
            b.tube((0, -L * 0.1, L * 0.7), (s_ * W * 0.4, L * 0.32, 0.9), 0.012, 0.012, "dark", 3)
        b.tube((0, -L * 0.1, L * 0.7), (0, -L * 0.47, 1.5), 0.012, 0.012, "dark", 3)
    b.tube((W * 0.3, L * 0.42, 1.3), (W * 0.9, L * 0.66, -0.4), 0.05, 0.09, "wood", 5)
    return b.mesh("Boat", ("mat",))


def stall(seed):
    r = np.random.default_rng(seed); b = Build(); w, d, h = r.uniform(2.2, 3.4), 2.0, 2.3
    for x in (-w / 2, w / 2):
        for y in (-d / 2, d / 2):
            b.tube((x, y, -0.2), (x, y, h + (0.25 if y > 0 else 0)), 0.045, 0.04, "wood", 5)
    u = np.linspace(-0.62, 0.62, 9) * w; v = np.linspace(-0.68, 0.68, 7) * d
    P = np.array([[[x, y, h + 0.13 + 0.18 * (y / d) - 0.1 * np.cos(x / w * pi) + r.normal(0, 0.015)] for x in u] for y in v])
    b.grid(P, "awning"); b.grid(P - [0, 0, 0.02], "awning", flip=True)
    b.box((-w / 2, -d / 2 + 0.1, 0.0), (w / 2, d / 2 - 0.5, 0.78), "wood", 0.02)
    for _ in range(9):
        b.ball((r.uniform(-w * 0.42, w * 0.42), r.uniform(-0.8, 0.3), 0.85), (0.2, 0.2, 0.13), ["mat", "straw", "awning", "leaf"][r.integers(4)], 8)
    return b.mesh("Stall", ("awning",))


def flag(h=6.0):
    b = Build(); b.tube((0, 0, -0.3), (0, 0, h), 0.05, 0.03, "wood", 5)
    v = np.linspace(0, 1, 9); P = np.stack([np.stack([x + 0.0 * v, 0.1 * np.sin(v * 5 + x * 3), h - 0.2 - v * 2.4], -1) for x in (0.05, 0.4, 0.8)])
    b.grid(P, "awning"); b.grid(P + [0, 0.004, 0], "awning", flip=True)
    return b.mesh("Flag", ("awning",))


def heap(seed, mat="straw", r0=1.2, h=1.5):
    r = np.random.default_rng(seed); t = np.linspace(0, tau, 25); v = np.linspace(0, 1, 9)
    P = np.array([[[r0 * (1 - q**1.7) ** 0.5 * cos(a) * (1 + 0.07 * sin(3 * a + seed)), r0 * (1 - q**1.7) ** 0.5 * sin(a), h * q - 0.05] for a in t] for q in v])
    b = Build(); b.grid(P + r.normal(0, 0.03, P.shape) * [1, 1, 0.5], mat, flip=True)
    return b.mesh("Heap", (mat,))


def well():
    b = Build(); t = np.linspace(0, tau, 17)
    for r0, r1, z0, z1 in ((0.85, 0.82, -0.3, 0.62), (0.6, 0.6, 0.62, -0.3)):
        b.grid(np.stack([np.stack([r0 * np.cos(t), r0 * np.sin(t), 0 * t + z0], -1), np.stack([r1 * np.cos(t), r1 * np.sin(t), 0 * t + z1], -1)]), "ashlar", flip=r0 < 0.7)
    b.grid(np.stack([np.stack([0.82 * np.cos(t), 0.82 * np.sin(t), 0 * t + 0.62], -1), np.stack([0.6 * np.cos(t), 0.6 * np.sin(t), 0 * t + 0.62], -1)]), "ashlar")
    for x in (-0.95, 0.95):
        b.tube((x, 0, -0.2), (x, 0, 2.0), 0.07, 0.06, "wood", 6)
    b.tube((-1.1, 0, 1.75), (1.1, 0, 1.75), 0.09, 0.09, "wood", 7)
    return b.mesh("Well")


def flat_bridge(span=17.0, wide=9.0, rise=0.5, deck="ashlar", piers=True):
    """a low stone bridge on posts, railed, as the Song account describes the one on the avenue"""
    b = Build(); y = np.linspace(-span / 2 - 3, span / 2 + 3, 25); z = rise * np.clip(1 - (y / (span / 2 + 3)) ** 2, 0, 1)
    for x0, x1 in ((-wide / 2, wide / 2),):
        b.grid(np.stack([np.stack([0 * y + x0, y, z + 0.25], -1), np.stack([0 * y + x1, y, z + 0.25], -1)], 1), deck, flip=True)
    for s_ in (-1, 1):
        x = s_ * wide / 2
        b.grid(np.stack([np.stack([0 * y + x, y, z + 0.25], -1), np.stack([0 * y + x, y, z - 0.55], -1)], 1), deck, flip=s_ < 0)
        for i in range(len(y) - 1):
            b.tube((x, y[i], z[i] + 1.15), (x, y[i + 1], z[i + 1] + 1.15), 0.08, 0.08, deck, 6)
            b.box((x - 0.06, y[i], z[i] + 0.35), (x + 0.06, y[i + 1], z[i] + 0.95), deck)
            if i % 2 == 0:
                b.box((x - 0.13, y[i] - 0.13, z[i] + 0.1), (x + 0.13, y[i] + 0.13, z[i] + 1.45), deck)
    if piers:
        for q in np.linspace(-span / 2 + 2.5, span / 2 - 2.5, 4):
            for x in np.linspace(-wide / 2 + 0.6, wide / 2 - 0.6, 5):
                b.box((x - 0.24, q - 0.24, -4.5), (x + 0.24, q + 0.24, 0.0), deck)
            b.box((-wide / 2, q - 0.3, -0.75), (wide / 2, q + 0.3, -0.3), deck)
    return b.mesh("Bridge")


def arch_bridge(span=5.8, wide=9.0, length=20.0, rise=2.6):
    """a single brick arch carrying a paved deck"""
    b = Build(); y = np.linspace(-length / 2, length / 2, 41); top = rise * np.cos(y / length * pi) ** 1.4 * 0.62 + 0.25
    b.grid(np.stack([np.stack([0 * y - wide / 2, y, top], -1), np.stack([0 * y + wide / 2, y, top], -1)], 1), "ashlar", flip=True)
    r_ = span / 2; low = np.where(np.abs(y) < r_, np.sqrt(np.clip(r_**2 - y**2, 0, None)) - 2.1, -4.5)
    for s_ in (-1, 1):
        x = s_ * wide / 2
        b.grid(np.stack([np.stack([0 * y + x, y, top], -1), np.stack([0 * y + x, y, np.minimum(low, top - 0.3)], -1)], 1), "brick", flip=s_ < 0)
        for i in range(len(y) - 1):
            b.box((x - 0.12, y[i], top[i] + 0.05), (x + 0.12, y[i + 1], top[i] + 0.78), "ashlar")
            if i % 4 == 0:
                b.box((x - 0.17, y[i] - 0.17, top[i]), (x + 0.17, y[i] + 0.17, top[i] + 1.2), "ashlar")
    a = np.linspace(0, pi, 19)
    b.grid(np.stack([np.stack([0 * a - wide / 2, r_ * np.cos(a), r_ * np.sin(a) - 2.1], -1), np.stack([0 * a + wide / 2, r_ * np.cos(a), r_ * np.sin(a) - 2.1], -1)], 1), "brick")
    return b.mesh("Arch bridge")
