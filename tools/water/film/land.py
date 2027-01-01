"""Desert ground: ranges cut by running water, a basin floor with washes and graded soil, and a sky with high cloud."""
import bpy
import numpy as np
from math import radians
from lib import *

OFF = [(-1, -1, 1.414), (-1, 0, 1.0), (-1, 1, 1.414), (0, -1, 1.0), (0, 1, 1.0), (1, -1, 1.414), (1, 0, 1.0), (1, 1, 1.414)]


def erode(H, dx, uplift, iters=28, K=0.11, m=0.42, talus=0.85):
    """stream power: every cell drains to its steepest neighbour, and cuts down in proportion to what drains through it"""
    ny, nx = H.shape
    n = H.size
    jj, ii = np.indices(H.shape)
    own = jj * nx + ii
    for _ in range(iters):
        H = H + uplift
        pad = np.pad(H, 1, mode="edge")
        best, rec, dist = np.zeros_like(H), own.copy(), np.full(H.shape, dx)
        for dj, di, d in OFF:
            s = (H - pad[1 + dj:1 + dj + ny, 1 + di:1 + di + nx]) / (d * dx)
            better = s > best
            best = np.where(better, s, best)
            rec = np.where(better, (jj + dj) * nx + (ii + di), rec)
            dist = np.where(better, d * dx, dist)
        order = np.argsort(H.ravel(), kind="stable")[::-1].tolist()
        R = rec.ravel().tolist()
        A = [dx * dx] * n
        for i in order:
            r = R[i]
            if r != i:
                A[r] += A[i]
        C = (K * np.asarray(A) ** m / dist.ravel()).tolist()
        Z = H.ravel().tolist()
        for i in reversed(order):
            r = R[i]
            if r != i:
                c = C[i]
                Z[i] = (Z[i] + c * Z[r]) / (1 + c)
        H = np.asarray(Z).reshape(ny, nx)
        for _ in range(3):
            move = np.zeros_like(H)
            for dj, di, d in OFF:
                diff = H - np.roll(H, (-dj, -di), (0, 1))
                ex = np.maximum(diff - talus * d * dx, 0) * 0.07
                ex[0, :] = ex[-1, :] = 0
                ex[:, 0] = ex[:, -1] = 0
                move -= ex
                move += np.roll(ex, (dj, di), (0, 1))
            H = H + move
    return H, np.asarray(A).reshape(ny, nx)


def upsample(a, f=2):
    ny, nx = a.shape
    x = np.linspace(0, nx - 1, (nx - 1) * f + 1)
    y = np.linspace(0, ny - 1, (ny - 1) * f + 1)
    rows = np.array([np.interp(x, np.arange(nx), r) for r in a])
    return np.array([np.interp(y, np.arange(ny), c) for c in rows.T]).T


def mountain_mat(name="range", rock_a="#6f5343", rock_b="#8a6a52", dark="#4a3a33", talus="#a9865f"):
    m = Net(name)
    geo = m.n("NewGeometry")
    pos, nrm = geo.outputs["Position"], geo.outputs["Normal"]
    px, py, pz = m.xyz(pos)
    big, mid, fine = m.noise(0.0032, pos, 8, 0.66), m.noise(0.028, pos, 9, 0.72), m.noise(0.22, pos, 8, 0.7)
    warp = m.math("ADD", pz, m.math("ADD", m.math("MULTIPLY", big, 160.0), m.math("MULTIPLY", px, 0.04)))
    band = m.n("TexWhiteNoise", {"W": m.math("FLOOR", m.math("MULTIPLY", warp, 0.034))}, noise_dimensions="1D").outputs["Value"]
    c = m.ramp(band, [(0.0, srgb(dark)), (0.4, srgb(rock_a)), (1.0, srgb(rock_b))])
    c = m.mix(m.span(mid, 0.42, 0.62, 0.0, 0.75), c, srgb(dark))
    c = m.mix(m.span(big, 0.5, 0.66, 0.0, 0.5), c, srgb("#8d6249"))
    nz = m.xyz(nrm)[2]
    gentle = m.span(m.math("ADD", nz, m.math("MULTIPLY", m.math("SUBTRACT", mid, 0.5), 0.5)), 0.74, 0.9, 0.0, 1.0)
    c = m.mix(gentle, c, srgb(talus))
    low = m.span(pz, 20.0, 150.0, 1.0, 0.0)
    c = m.mix(m.math("MULTIPLY", low, 0.8), c, srgb("#b08e66"))
    bush = m.n("TexVoronoi", {"Vector": pos, "Scale": 0.16})
    dots = m.math("MULTIPLY", m.span(bush.outputs["Distance"], 0.18, 0.3, 1.0, 0.0), m.math("MULTIPLY", gentle, m.span(mid, 0.42, 0.56, 0.0, 1.0)))
    c = m.mix(m.math("MULTIPLY", dots, 0.75), c, srgb("#4a4a30"))
    h = m.math("ADD", m.math("MULTIPLY", mid, 1.0), m.math("MULTIPLY", fine, 0.3))
    return m.done(c, 0.95, m.bump(h, 9.0, 0.85), 0.12)


def ranges(peaks, x=(-8500, 8500), y=(1900, 9800), dx=17.0, seed=5, mat=None):
    """peaks: (x, y, half-length, half-width, angle in degrees, height)"""
    xs, ys = np.arange(x[0], x[1] + dx, dx), np.arange(y[0], y[1] + dx, dx)
    X, Y = np.meshgrid(xs, ys)
    wx = X + (fbm(X / 900, Y / 900, 5, seed) - 0.5) * 900
    wy = Y + (fbm(X / 900 + 7.7, Y / 900, 5, seed + 1) - 0.5) * 900
    env = np.zeros_like(X)
    for cx, cy, L, W, ang, h in peaks:
        a = radians(ang)
        u = (wx - cx) * np.cos(a) + (wy - cy) * np.sin(a)
        v = -(wx - cx) * np.sin(a) + (wy - cy) * np.cos(a)
        env = np.maximum(env, h * np.exp(-((u / L) ** 4) - (v / W) ** 2))
    ridge = 1 - np.abs(2 * fbm(X / 620, Y / 620, 6, seed + 2, 0.55) - 1)
    lumps = fbm(X / 1300, Y / 1300, 4, seed + 3)
    H = env * (0.3 + 0.72 * ridge ** 1.6) * (0.55 + 0.9 * lumps) + (fbm(X / 150, Y / 150, 4, seed + 4) - 0.5) * 18 * np.clip(env / 120, 0, 1)
    H = np.maximum(H, 0)
    H, A = erode(H, dx, env * 0.006)
    Z = upsample(H)
    Xf, Yf = np.meshgrid(np.linspace(xs[0], xs[-1], Z.shape[1]), np.linspace(ys[0], ys[-1], Z.shape[0]))
    k = np.clip(Z / 90, 0, 1)
    Z = Z + ((fbm(Xf / 46, Yf / 46, 4, seed + 7) - 0.5) * 13 + (1 - np.abs(2 * fbm(Xf / 120, Yf / 120, 4, seed + 8) - 1)) ** 2 * 16 - 8) * k
    fan = np.clip((Yf - y[0]) / 900, 0, 1) * np.clip((Xf - x[0]) / 700, 0, 1) * np.clip((x[1] - Xf) / 700, 0, 1)
    # where no mountain stands the sheet dips under the basin floor, so that the two never fight for the same place
    Z = Z * fan - 12 + 12 * smoothstep(1.0, 22.0, Z * fan)
    b = Build()
    b.grid(np.stack([Xf, Yf, Z], -1), mat or mountain_mat(), flip=False)
    me = b.mesh("ranges", ())
    put(me, "ranges")
    return me


def floor_mat(name="desert-floor", a="#bb925f", b_="#9c764f", c_="#c9a87c", wash="#b0946d", graded="#b7a284", pavement="#6f5844"):
    """the basin floor. mask (vertex colour): r washes, g graded soil, b desert pavement"""
    m = Net(name)
    pos = m.n("NewGeometry").outputs["Position"]
    att = m.n("Attribute"); att.attribute_name = "mask"
    mr, mg, mb = m.xyz(att.outputs["Color"])
    huge, big, mid, grain = m.noise(0.0031, pos, 7, 0.62), m.noise(0.045, pos, 8, 0.7), m.noise(0.52, pos, 7, 0.72), m.noise(18.0, pos, 3, 0.7)
    c = m.ramp(m.math("ADD", m.math("MULTIPLY", big, 0.5), m.math("MULTIPLY", huge, 0.55)), [(0.42, srgb(b_)), (0.54, srgb(a)), (0.68, srgb(c_))])
    pv = m.math("MULTIPLY", mb, m.span(mid, 0.3, 0.62, 0.4, 1.0))
    c = m.mix(pv, c, srgb(pavement))
    c = m.mix(m.span(mid, 0.56, 0.7, 0.0, 0.45), c, srgb("#7e6046"))
    stones = m.n("TexVoronoi", {"Vector": pos, "Scale": 2.6})
    sm = m.math("MULTIPLY", m.span(stones.outputs["Distance"], 0.16, 0.24, 1.0, 0.0), m.math("ADD", pv, m.span(big, 0.52, 0.62, 0.0, 0.6)))
    c = m.mix(sm, c, srgb("#564535"))
    ripple = m.n("TexWave", {"Vector": pos, "Scale": 0.55, "Distortion": 9.0, "Detail": 3.0, "Detail Scale": 1.2}, wave_type="BANDS")
    silt = m.span(m.noise(0.09, pos, 8, 0.72, 1.4), 0.42, 0.62, 0.0, 1.0)
    cob = m.n("TexVoronoi", {"Vector": pos, "Scale": 1.7, "Randomness": 1.0})
    cm = m.math("MULTIPLY", m.span(cob.outputs["Distance"], 0.2, 0.34, 1.0, 0.0), m.span(mid, 0.44, 0.6, 0.0, 1.0))
    bed = m.mix(silt, srgb(wash), srgb("#93785a"))
    bed = m.mix(m.math("MULTIPLY", cm, 0.85), bed, srgb("#6a5b4a"))
    bed = m.mix(m.span(ripple.outputs["Fac"], 0.55, 0.9, 0.0, 0.18), bed, srgb("#c2aa85"))
    c = m.mix(mr, c, bed)
    g = m.math("MULTIPLY", mg, m.span(mid, 0.25, 0.6, 0.7, 1.0))
    c = m.mix(g, c, m.mix(m.span(big, 0.4, 0.62), srgb(graded), srgb("#a08a6c")))
    scuff = m.noise(0.13, pos, 8, 0.74, 2.2)
    c = m.mix(m.math("MULTIPLY", g, m.span(scuff, 0.54, 0.66, 0.0, 0.55)), c, srgb("#8a7459"))
    grit = m.n("TexVoronoi", {"Vector": pos, "Scale": 4.5})
    c = m.mix(m.math("MULTIPLY", g, m.span(grit.outputs["Distance"], 0.1, 0.16, 0.6, 0.0)), c, srgb("#6f604e"))
    h = m.math("ADD", m.math("MULTIPLY", mid, 0.55), m.math("ADD", m.math("MULTIPLY", grain, 0.12), m.math("ADD", m.math("MULTIPLY", sm, 0.6), m.math("MULTIPLY", m.math("MULTIPLY", ripple.outputs["Fac"], mr), 0.1))))
    return m.done(c, m.span(grain, 0.3, 0.7, 0.85, 0.99), m.bump(h, 0.14, 0.7), 0.16)


def floor(xs, ys, height, mask, mat):
    """a heightfield with the mask painted on its points"""
    X, Y = np.meshgrid(xs, ys)
    Z = height(X, Y)
    b = Build()
    b.grid(np.stack([X, Y, Z], -1), mat, flip=False)
    me = b.mesh("floor", ())
    smooth_all(me)
    rgba = np.ones(X.shape + (4,), "f")
    r, g, bl = mask(X, Y)
    rgba[..., 0], rgba[..., 1], rgba[..., 2] = r, g, bl
    att = me.color_attributes.new("mask", "FLOAT_COLOR", "POINT")
    att.data.foreach_set("color", rgba.ravel())
    put(me, "floor")
    return me


def clouds(amount=1.0, stretch=(0.55, 2.3), seed=0.0, lit=(2.3, 1.75, 1.45)):
    """high streaked cloud laid over the sky the world already has"""
    t = bpy.context.scene.world.node_tree
    bg = t.nodes["Background"]
    sky_out = bg.inputs[0].links[0].from_socket

    def node(kind, **kw):
        n = t.nodes.new(kind)
        for k, v in kw.items():
            setattr(n, k, v)
        return n

    def math(op, a, b=0.0):
        n = node("ShaderNodeMath", operation=op)
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                t.links.new(v, n.inputs[i])
        return n.outputs[0]

    def span(v, a, b, c=0.0, d=1.0):
        n = node("ShaderNodeMapRange", clamp=True)
        t.links.new(v, n.inputs[0])
        for i, x in zip((1, 2, 3, 4), (a, b, c, d)):
            n.inputs[i].default_value = x
        return n.outputs[0]

    co = node("ShaderNodeTexCoord").outputs["Generated"]
    sep = node("ShaderNodeSeparateXYZ"); t.links.new(co, sep.inputs[0])
    x, y, z = sep.outputs
    den = math("ADD", math("MAXIMUM", z, 0.0), 0.09)
    u, v = math("DIVIDE", x, den), math("DIVIDE", y, den)
    vec = node("ShaderNodeCombineXYZ")
    t.links.new(math("ADD", math("MULTIPLY", u, stretch[0]), seed), vec.inputs[0])
    t.links.new(math("MULTIPLY", v, stretch[1]), vec.inputs[1])
    mask = None
    for scale, lo, hi, dist in ((0.55, 0.45, 0.72, 1.3), (1.9, 0.47, 0.76, 0.6)):
        n = node("ShaderNodeTexNoise")
        t.links.new(vec.outputs[0], n.inputs["Vector"])
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value, n.inputs["Roughness"].default_value, n.inputs["Distortion"].default_value = scale, 9, 0.68, dist
        s = span(n.outputs[0], lo, hi)
        mask = s if mask is None else math("MULTIPLY", mask, math("ADD", 0.35, s))
    mask = math("MULTIPLY", math("MULTIPLY", mask, span(z, 0.015, 0.16)), amount)
    mul = node("ShaderNodeVectorMath", operation="MULTIPLY")
    t.links.new(sky_out, mul.inputs[0]); mul.inputs[1].default_value = lit
    mix = node("ShaderNodeMix", data_type="RGBA")
    t.links.new(mask, mix.inputs[0]); t.links.new(sky_out, mix.inputs[6]); t.links.new(mul.outputs[0], mix.inputs[7])
    t.links.new(mix.outputs[2], bg.inputs[0])
