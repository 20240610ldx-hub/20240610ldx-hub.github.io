"""What the path-traced sets share: the renderer, a physical sky and sun, procedural materials with wear and dust, the
forms of industry, vehicles, people, plants and rocks, volumes of vapour and dust, and the camera that records each
keyframe with its depth. Metres, Z up. Everything is generated here: no scanned assets, no photographs."""
import bpy, bmesh, json, math, sys, time
import numpy as np
from math import cos, pi, radians, sin, sqrt, tau
from pathlib import Path
from mathutils import Matrix, Vector, noise as mnoise

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "kaifeng/deep"))
from kit import Build, Net, srgb  # noqa: E402

RNG = np.random.default_rng(1231)
S = None


# ------------------------------------------------------------------ renderer
def setup(res, samples):
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = bpy.context.scene
    S.render.engine = "CYCLES"
    P = bpy.context.preferences.addons["cycles"].preferences
    P.compute_device_type = "OPTIX"; P.get_devices()
    for d in P.devices:
        d.use = d.type == "OPTIX"
    C = S.cycles
    C.device, C.samples, C.use_adaptive_sampling, C.adaptive_threshold = "GPU", samples, True, 0.015
    C.use_denoising, C.denoiser = True, "OPENIMAGEDENOISE"
    C.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    C.denoising_prefilter = "ACCURATE"
    C.max_bounces, C.diffuse_bounces, C.glossy_bounces, C.transmission_bounces, C.transparent_max_bounces = 8, 4, 4, 8, 32
    C.volume_bounces = 2
    C.volume_biased = True
    C.sample_clamp_indirect = 6.0
    C.caustics_reflective = False; C.caustics_refractive = False
    C.volume_step_rate = 1.0
    C.volume_max_steps = 192
    S.render.resolution_x, S.render.resolution_y = res
    S.render.resolution_percentage = 100
    S.render.use_persistent_data = True
    S.render.image_settings.file_format = "PNG"
    S.render.image_settings.color_mode = "RGB"
    S.view_settings.view_transform = "AgX"
    S.view_settings.look = "AgX - Medium High Contrast"
    return S


def put(me, name="o", at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), mark=0.0):
    o = bpy.data.objects.new(name, me)
    o.location, o.rotation_euler, o.scale = at, rot, scale
    o.color = (mark, 0, 0, 1)
    S.collection.objects.link(o)
    return o


def bevel(o, width=0.04, seg=2, angle=40):
    m = o.modifiers.new("bevel", "BEVEL")
    m.width, m.segments, m.limit_method, m.angle_limit = width, seg, "ANGLE", radians(angle)
    m.harden_normals = False
    return o


def smooth_all(me):
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    return me


# ------------------------------------------------------------------ materials
def _bump(m, h, dist, strength=1.0, normal=None):
    return m.bump(h, dist, strength, normal)


def pbr(name, base, rough=0.5, metal=0.0, spec=0.5, coat=0.0, bev=0.0):
    m = Net(name)
    extra = {"Metallic": metal}
    if coat:
        extra["Coat Weight"] = coat; extra["Coat Roughness"] = 0.06
    nrm = None
    if bev:
        b = m.n("Bevel", samples=4); b.inputs["Radius"].default_value = bev; nrm = b.outputs[0]
    m.done(base, rough, nrm, spec, **extra)
    return m.m


def painted(name, color, rough=0.52, wear=0.6, grime=0.55, dusting=0.3, dust="#a1907a", scale=1.0, bev=0.006, metal=0.0):
    """paint on steel: chipped to primer and bare metal along the arrises, dirt in the corners and running down,
    dust on what faces up, the faint peel of a sprayed coat"""
    m = Net(name)
    geo = m.n("NewGeometry")
    pos, nrm = geo.outputs["Position"], geo.outputs["Normal"]
    big, mid, fine = m.noise(0.9 * scale, pos, 6, 0.65), m.noise(7.0 * scale, pos, 7, 0.7), m.noise(45.0 * scale, pos, 5, 0.7)
    base = srgb(color) if isinstance(color, str) else color
    c = m.mix(m.span(big, 0.36, 0.66), tuple(x * 1.1 for x in base), tuple(x * 0.82 for x in base))
    c = m.mix(m.span(mid, 0.55, 0.72, 0.0, 0.4), c, tuple(x * 0.62 for x in base))
    run = m.noise(1.0, m.n("VectorMath", {0: pos, 1: (14.0 * scale, 14.0 * scale, 0.9 * scale)}, operation="MULTIPLY").outputs[0], 6, 0.7)
    wall_ = m.span(m.math("ABSOLUTE", m.xyz(nrm)[2]), 0.3, 0.7, 1.0, 0.0)
    c = m.mix(m.math("MULTIPLY", m.span(run, 0.54, 0.72, 0.0, 0.55 * grime), wall_), c, srgb("#3a2e22"))
    ao = m.n("AmbientOcclusion", {"Distance": 0.12}, samples=6).outputs["AO"]
    c = m.mix(m.span(ao, 0.35, 0.95, grime, 0.0), c, srgb("#2b2219"))
    b = m.n("Bevel", samples=6); b.inputs["Radius"].default_value = bev * 2.2
    turn = m.n("VectorMath", {0: b.outputs[0], 1: nrm}, operation="DOT_PRODUCT").outputs["Value"]
    edge = m.span(turn, 0.8, 0.99, 1.0, 0.0)
    spots = m.n("TexVoronoi", {"Vector": pos, "Scale": 23.0 * scale})
    loose = m.math("MULTIPLY", m.span(spots.outputs["Distance"], 0.07, 0.11, 1.0, 0.0), m.span(big, 0.56, 0.66, 0.0, 1.0))
    chip = m.math("MAXIMUM", m.math("MULTIPLY", edge, m.span(mid, 0.42, 0.6, 0.0, 1.0)), loose)
    chip = m.math("MULTIPLY", chip, wear)
    c = m.mix(m.span(chip, 0.15, 0.4), c, srgb("#6d3f2c"))
    bare = m.span(chip, 0.45, 0.75)
    c = m.mix(bare, c, srgb("#8d8a86"))
    nz = m.xyz(nrm)[2]
    dusty = m.math("MULTIPLY", m.math("MULTIPLY", m.span(nz, 0.55, 0.95), m.span(mid, 0.35, 0.65, 0.4, 1.0)), dusting)
    c = m.mix(dusty, c, srgb(dust))
    r = m.math("ADD", m.span(mid, 0.3, 0.7, rough - 0.1, rough + 0.12), m.math("MULTIPLY", dusty, 0.3))
    r = m.math("SUBTRACT", r, m.math("MULTIPLY", bare, 0.18))
    h = m.math("SUBTRACT", m.math("MULTIPLY", fine, 0.25), m.math("MULTIPLY", m.span(chip, 0.2, 0.3), 0.6))
    normal = m.bump(h, 0.0025, 0.6, b.outputs[0])
    return m.done(c, r, normal, 0.42, **{"Metallic": m.math("MAXIMUM", metal, m.math("MULTIPLY", bare, 0.9))})


def lettering(text, at, size, mat, face="-y", up=False, name="text"):
    """letters laid on a surface that looks -y or +x; `up`: reading from the foot upwards"""
    cu = bpy.data.curves.new(name, "FONT")
    cu.body, cu.size, cu.align_x, cu.align_y, cu.extrude = text, size, "CENTER", "CENTER", 0.0006
    o = bpy.data.objects.new(name, cu)
    o.location = at
    o.rotation_euler = (radians(90), radians(-90) if up else 0.0, radians(90) if face == "+x" else 0.0)
    cu.materials.append(mat)
    S.collection.objects.link(o)
    return o


def emissive(name, color, strength):
    m = Net(name)
    m.done((0.02, 0.02, 0.02), 0.5, None, 0.2)
    m.bsdf.inputs["Emission Color"].default_value = (*color, 1)
    m.bsdf.inputs["Emission Strength"].default_value = strength
    return m.m


def weathered(name, color, rough=0.45, metal=0.0, dust="#b59a78", dusting=0.75, grime=0.45, scale=1.0, bev=0.02, rust=0.0, spec=0.45, streak=0.35, coat=0.0):
    """painted or bare surface that has stood outside: uneven sheen, dust lying on what faces up and at the foot of
    walls, dirt in corners, streaks running down, edges rounded in the light"""
    m = Net(name)
    geo = m.n("NewGeometry")
    pos, nrm_o = geo.outputs["Position"], geo.outputs["Normal"]
    px, py, pz = m.xyz(pos)
    big = m.noise(0.11 * scale, pos, 6, 0.62)
    mid = m.noise(0.9 * scale, pos, 7, 0.68)
    fine = m.noise(9.0 * scale, pos, 5, 0.7)
    base = srgb(color) if isinstance(color, str) else color
    c = m.mix(m.span(big, 0.35, 0.68, 0.0, 1.0), tuple(x * 1.08 for x in base), tuple(x * 0.86 for x in base))
    c = m.mix(m.span(mid, 0.52, 0.72, 0.0, 0.35), c, tuple(x * 0.62 for x in base))
    if streak:
        v = m.n("VectorMath", {0: pos, 1: (2.2, 2.2, 0.09)}, operation="MULTIPLY").outputs[0]
        st = m.noise(1.0, v, 5, 0.65)
        vertical = m.span(m.math("ABSOLUTE", m.xyz(nrm_o)[2]), 0.2, 0.55, 1.0, 0.0)
        c = m.mix(m.math("MULTIPLY", m.span(st, 0.5, 0.72, 0.0, streak), vertical), c, tuple(x * 0.45 for x in base))
    ao = m.n("AmbientOcclusion", {"Distance": 0.9}, samples=6).outputs["AO"]
    c = m.mix(m.span(ao, 0.25, 0.9, grime, 0.0), c, srgb("#3f342a"))
    if rust:
        rs = m.noise(2.6 * scale, pos, 9, 0.75, 0.4)
        c = m.mix(m.span(rs, 0.62, 0.68, 0.0, rust), c, srgb("#6b3a1c"))
    nz = m.xyz(nrm_o)[2]
    on_top = m.math("MULTIPLY", m.span(nz, 0.55, 0.92, 0.0, 1.0), m.span(m.math("ADD", mid, m.math("MULTIPLY", big, 0.6)), 0.55, 1.05, 0.25, 1.0))
    foot = m.math("MULTIPLY", m.span(pz, 0.05, 1.6, 1.0, 0.0), m.span(m.math("ADD", big, fine), 0.7, 1.2, 0.0, 1.0))
    dusty = m.math("MULTIPLY", m.math("MAXIMUM", on_top, foot), dusting)
    c = m.mix(dusty, c, srgb(dust))
    r = m.math("ADD", m.span(mid, 0.3, 0.7, rough - 0.12, rough + 0.14), m.math("MULTIPLY", dusty, 0.35))
    b = m.n("Bevel", samples=4); b.inputs["Radius"].default_value = bev
    h = m.math("ADD", m.math("MULTIPLY", fine, 0.35), m.math("MULTIPLY", mid, 0.65))
    normal = m.bump(h, 0.012 / scale, 0.35, b.outputs[0])
    extra = {"Metallic": m.math("MULTIPLY", metal, m.math("SUBTRACT", 1.0, dusty))}
    if coat:
        extra["Coat Weight"] = m.math("MULTIPLY", coat, m.math("SUBTRACT", 1.0, dusty)); extra["Coat Roughness"] = 0.08
    return m.done(c, r, normal, spec, **extra)


def concrete_panel(name="concrete", color="#b7ab98", joints=9.0, dust="#b39672"):
    """tilt-up wall panels: a joint every few metres, pour marks, staining, a dusty foot"""
    m = Net(name)
    geo = m.n("NewGeometry")
    pos, nrm = geo.outputs["Position"], geo.outputs["Normal"]
    px, py, pz = m.xyz(pos)
    ny = m.math("ABSOLUTE", m.xyz(nrm)[1])
    along = m.math("ADD", m.math("MULTIPLY", px, ny), m.math("MULTIPLY", py, m.math("SUBTRACT", 1.0, ny)))
    big, mid, fine = m.noise(0.07, pos, 6, 0.6), m.noise(0.6, pos, 8, 0.7), m.noise(14.0, pos, 4, 0.65)
    base = srgb(color)
    panel = m.n("TexWhiteNoise", {"Vector": m.n("CombineXYZ", {0: m.math("FLOOR", m.math("DIVIDE", along, joints)), 1: m.math("FLOOR", m.math("DIVIDE", px, 37.0)), 2: 0}).outputs[0]}).outputs["Value"]
    c = m.mix(m.span(panel, 0.0, 1.0, 0.0, 1.0), tuple(x * 1.07 for x in base), tuple(x * 0.9 for x in base))
    c = m.mix(m.span(big, 0.38, 0.66, 0.0, 0.55), c, tuple(x * 0.78 for x in base))
    pits = m.n("TexVoronoi", {"Vector": pos, "Scale": 26.0})
    c = m.mix(m.span(pits.outputs["Distance"], 0.03, 0.07, 0.5, 0.0), c, tuple(x * 0.55 for x in base))
    v = m.n("VectorMath", {0: pos, 1: (1.6, 1.6, 0.07)}, operation="MULTIPLY").outputs[0]
    st = m.noise(1.0, v, 6, 0.68)
    c = m.mix(m.span(st, 0.5, 0.74, 0.0, 0.5), c, tuple(x * 0.55 for x in base))
    f = m.math("PINGPONG", along, joints / 2)
    joint = m.span(f, 0.015, 0.05, 1.0, 0.0)
    c = m.mix(joint, c, srgb("#4a4238"))
    foot = m.math("MULTIPLY", m.span(pz, 0.1, 2.4, 1.0, 0.0), m.span(mid, 0.35, 0.65, 0.3, 1.0))
    c = m.mix(foot, c, srgb(dust))
    h = m.math("ADD", m.math("MULTIPLY", mid, 0.5), m.math("SUBTRACT", m.math("MULTIPLY", fine, 0.2), m.math("MULTIPLY", joint, 1.4)))
    b = m.n("Bevel", samples=4); b.inputs["Radius"].default_value = 0.035
    return m.done(c, m.span(mid, 0.3, 0.7, 0.7, 0.92), m.bump(h, 0.03, 0.55, b.outputs[0]), 0.28)


def sand(name="sand", a="#c49b6e", b_="#a97c52", c_="#d3b189", ripple=1.0):
    m = Net(name)
    geo = m.n("NewGeometry")
    pos = geo.outputs["Position"]
    huge, big, mid, grain = m.noise(0.0026, pos, 7, 0.6), m.noise(0.05, pos, 8, 0.68), m.noise(0.6, pos, 6, 0.7), m.noise(22.0, pos, 3, 0.7)
    c = m.ramp(m.math("ADD", m.math("MULTIPLY", big, 0.55), m.math("MULTIPLY", huge, 0.55)), [(0.40, srgb(b_)), (0.53, srgb(a)), (0.68, srgb(c_))])
    c = m.mix(m.span(mid, 0.55, 0.7, 0.0, 0.4), c, srgb("#8d6a48"))
    pebbles = m.n("TexVoronoi", {"Vector": pos, "Scale": 5.5})
    pm = m.math("MULTIPLY", m.span(pebbles.outputs["Distance"], 0.14, 0.2, 1.0, 0.0), m.span(big, 0.52, 0.6, 0.0, 1.0))
    c = m.mix(pm, c, srgb("#6e5a46"))
    wv = m.n("TexWave", {"Vector": pos, "Scale": 1.1, "Distortion": 5.5, "Detail": 2.0, "Detail Scale": 1.4}, wave_type="BANDS")
    h = m.math("ADD", m.math("MULTIPLY", wv.outputs["Fac"], 0.6 * ripple), m.math("ADD", m.math("MULTIPLY", grain, 0.25), m.math("MULTIPLY", pm, 0.9)))
    h = m.math("ADD", h, m.math("MULTIPLY", mid, 0.5))
    return m.done(c, m.span(grain, 0.3, 0.7, 0.82, 0.98), m.bump(h, 0.05, 0.6), 0.22)


def gravel(name="gravel", color="#8d8375"):
    m = Net(name)
    pos = m.n("NewGeometry").outputs["Position"]
    v = m.n("TexVoronoi", {"Vector": pos, "Scale": 14.0})
    rand = m.n("SeparateColor", {0: v.outputs["Color"]}).outputs[0]
    base = srgb(color)
    c = m.mix(rand, tuple(x * 0.62 for x in base), tuple(min(1, x * 1.45) for x in base))
    c = m.mix(m.span(m.noise(0.08, pos, 6, 0.6), 0.4, 0.66, 0.0, 0.7), c, srgb("#a58a68"))
    h = m.math("SUBTRACT", 1.0, m.span(v.outputs["Distance"], 0.0, 0.7, 0.0, 1.0))
    return m.done(c, 0.92, m.bump(h, 0.045, 0.8), 0.2)


def asphalt(name="asphalt"):
    m = Net(name)
    pos = m.n("NewGeometry").outputs["Position"]
    big, mid, fine = m.noise(0.05, pos, 6, 0.62), m.noise(0.7, pos, 7, 0.7), m.noise(38.0, pos, 2, 0.6)
    c = m.mix(m.span(big, 0.38, 0.64), srgb("#3a3836"), srgb("#57524c"))
    c = m.mix(m.span(fine, 0.55, 0.68, 0.0, 0.6), c, srgb("#8d857a"))
    crack = m.n("TexVoronoi", {"Vector": m.n("VectorMath", {0: pos, 1: (1.0, 1.0, 0.0)}, operation="MULTIPLY").outputs[0], "Scale": 0.22, "Randomness": 1.0}, feature="DISTANCE_TO_EDGE")
    cr = m.math("MULTIPLY", m.span(crack.outputs["Distance"], 0.003, 0.012, 1.0, 0.0), m.span(mid, 0.45, 0.6, 0.0, 1.0))
    c = m.mix(cr, c, srgb("#1d1b19"))
    c = m.mix(m.span(mid, 0.55, 0.72, 0.0, 0.45), c, srgb("#a08a6e"))  # sand blown across it
    h = m.math("SUBTRACT", m.math("MULTIPLY", fine, 0.4), m.math("MULTIPLY", cr, 1.0))
    return m.done(c, m.span(mid, 0.3, 0.7, 0.72, 0.9), m.bump(h, 0.012, 0.6), 0.3)


def rock(name="rock", a="#8d6f52", b_="#b08a62", c_="#6d5340", strata=0.22):
    m = Net(name)
    geo = m.n("NewGeometry")
    pos, nrm = geo.outputs["Position"], geo.outputs["Normal"]
    px, py, pz = m.xyz(pos)
    big, mid, fine = m.noise(0.008, pos, 9, 0.66), m.noise(0.12, pos, 9, 0.72), m.noise(1.4, pos, 8, 0.7)
    warp = m.math("ADD", pz, m.math("MULTIPLY", big, 30.0))
    band = m.n("TexWhiteNoise", {"W": m.math("FLOOR", m.math("MULTIPLY", warp, strata))}, noise_dimensions="1D").outputs["Value"]
    c = m.ramp(band, [(0.0, srgb(c_)), (0.45, srgb(a)), (1.0, srgb(b_))])
    c = m.mix(m.span(mid, 0.42, 0.66, 0.0, 0.6), c, srgb(c_))
    flat = m.span(m.xyz(nrm)[2], 0.72, 0.92, 0.0, 1.0)
    c = m.mix(m.math("MULTIPLY", flat, m.span(fine, 0.4, 0.6, 0.4, 1.0)), c, srgb("#b89a74"))
    ao = m.n("AmbientOcclusion", {"Distance": 12.0}, samples=4).outputs["AO"]
    c = m.mix(m.span(ao, 0.2, 0.85, 0.55, 0.0), c, srgb("#3a2b21"))
    h = m.math("ADD", mid, m.math("MULTIPLY", fine, 0.35))
    return m.done(c, 0.93, m.bump(h, 1.6, 0.75), 0.18)


def glass_dark(name="pane", tint="#1b252e", rough=0.04):
    m = Net(name)
    pos = m.n("NewGeometry").outputs["Position"]
    d = m.noise(0.7, pos, 5, 0.6)
    c = m.mix(m.span(d, 0.45, 0.7, 0.0, 0.3), srgb(tint), srgb("#7a6a55"))
    return m.done(c, m.span(d, 0.45, 0.7, rough, 0.35), None, 1.0, **{"Metallic": 0.55, "IOR": 1.5})


def leaf(name, a="#4d5a32", b_="#77794a"):
    m = Net(name)
    r = m.rand()
    c = m.ramp(r, [(0.0, srgb(a)), (1.0, srgb(b_))])
    n = m.noise(8.0, m.world(), 4, 0.7)
    c = m.mix(m.span(n, 0.4, 0.65, 0.0, 0.5), c, tuple(x * 0.6 for x in srgb(a)))
    m.done(c, 0.72, None, 0.25)
    m.bsdf.inputs["Subsurface Weight"].default_value = 0.0
    return m.m


# ------------------------------------------------------------------ world, sun
def sky(elevation, azimuth, strength=0.07, aerosol=2.2, air=1.0, ozone=1.2, sun_energy=4.0, sun_color=(1.0, 0.86, 0.66), sun_angle=0.6):
    """the physical sky and a sun lamp agreeing with it. azimuth: degrees clockwise from +Y (north)"""
    W = S.world = bpy.data.worlds.new("sky")
    W.use_nodes = True
    t = W.node_tree
    bg = t.nodes["Background"]
    sk = t.nodes.new("ShaderNodeTexSky")
    sk.sky_type = "MULTIPLE_SCATTERING"
    sk.sun_disc = False
    sk.sun_elevation, sk.sun_rotation = radians(elevation), radians(azimuth)
    sk.air_density, sk.aerosol_density, sk.ozone_density = air, aerosol, ozone
    sk.altitude = 400
    t.links.new(sk.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = strength
    l = bpy.data.lights.new("sun", "SUN")
    l.energy, l.color, l.angle = sun_energy, sun_color, radians(sun_angle)
    o = bpy.data.objects.new("sun", l)
    a, e = radians(azimuth), radians(elevation)
    d = Vector((sin(a) * cos(e), cos(a) * cos(e), sin(e)))
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    S.collection.objects.link(o)
    return d


def box_volume(lo, hi, mat, name="vol"):
    b = Build()
    b.box((-0.5, -0.5, -0.5), (0.5, 0.5, 0.5), mat)
    me = b.mesh(name, ())
    o = put(me, name, at=tuple((l + h) / 2 for l, h in zip(lo, hi)), scale=tuple(h - l for l, h in zip(lo, hi)))
    o["volume"] = 1
    return o


def _vol(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = t.nodes.new("ShaderNodeOutputMaterial")
    v = t.nodes.new("ShaderNodeVolumePrincipled")
    t.links.new(v.outputs[0], out.inputs["Volume"])
    return m, t, v


class Nodes:
    """a little shorthand for volume node trees"""

    def __init__(self, t):
        self.t = t

    def math(self, op, a, b=0.0):
        n = self.t.nodes.new("ShaderNodeMath"); n.operation = op
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                self.t.links.new(v, n.inputs[i])
        return n.outputs[0]

    def span(self, v, a, b, c=0.0, d=1.0):
        n = self.t.nodes.new("ShaderNodeMapRange"); n.clamp = True
        if isinstance(v, (int, float)):
            n.inputs[0].default_value = v
        else:
            self.t.links.new(v, n.inputs[0])
        for i, x in zip((1, 2, 3, 4), (a, b, c, d)):
            n.inputs[i].default_value = x
        return n.outputs[0]

    def noise(self, vec, scale, detail=6, rough=0.65, dist=0.0):
        n = self.t.nodes.new("ShaderNodeTexNoise")
        self.t.links.new(vec, n.inputs["Vector"])
        n.inputs["Scale"].default_value, n.inputs["Detail"].default_value, n.inputs["Roughness"].default_value, n.inputs["Distortion"].default_value = scale, detail, rough, dist
        return n.outputs[0]

    def pos(self):
        return self.t.nodes.new("ShaderNodeNewGeometry").outputs["Position"]

    def obj(self):
        return self.t.nodes.new("ShaderNodeTexCoord").outputs["Object"]

    def xyz(self, v):
        n = self.t.nodes.new("ShaderNodeSeparateXYZ"); self.t.links.new(v, n.inputs[0]); return n.outputs

    def vec(self, x, y, z):
        n = self.t.nodes.new("ShaderNodeCombineXYZ")
        for i, v in enumerate((x, y, z)):
            if isinstance(v, (int, float)):
                n.inputs[i].default_value = v
            else:
                self.t.links.new(v, n.inputs[i])
        return n.outputs[0]


def haze(lo, hi, density, color=(0.86, 0.72, 0.55), anis=0.45):
    """an even, thin dust in the air, so that far things pale into the sky"""
    m, t, v = _vol("haze")
    v.inputs["Color"].default_value = (*color, 1)
    v.inputs["Density"].default_value = density
    v.inputs["Anisotropy"].default_value = anis
    return box_volume(lo, hi, m, "haze")


def dust_wall(x0, x1, y, depth, height, density=0.012, color=(0.66, 0.46, 0.29), seed=3, lean=0.35):
    """a haboob: a rolling wall of dust, its crest heaped in billows that catch the sun, its foot dark"""
    m, t, v = _vol("haboob%d" % seed)
    v.inputs["Anisotropy"].default_value = 0.35
    N = Nodes(t)
    P = N.pos()
    px, py, pz = N.xyz(P)

    def nz3(a, b, c, detail, rough, dist=0.0):
        return N.noise(N.vec(N.math("MULTIPLY", px, 1.0 / a), N.math("MULTIPLY", py, 1.0 / b), N.math("MULTIPLY", pz, 1.0 / c)), 1.0, detail, rough, dist)

    big, mid, fine = nz3(330, 330, 240, 4, 0.55, 0.5), nz3(115, 115, 92, 3, 0.6, 0.4), nz3(42, 42, 36, 4, 0.66)
    lumps = N.math("ADD", N.math("MULTIPLY", N.math("SUBTRACT", big, 0.5), 1.5), N.math("ADD", N.math("MULTIPLY", N.math("SUBTRACT", mid, 0.5), 1.05), N.math("MULTIPLY", N.math("SUBTRACT", fine, 0.5), 0.4)))
    crest = N.math("ADD", height * 0.66, N.math("MULTIPLY", lumps, height))
    under = N.span(N.math("SUBTRACT", crest, pz), -8.0, 26.0, 0.0, 1.0)
    front = N.math("ADD", y, N.math("MULTIPLY", lumps, depth * 0.85))
    front = N.math("ADD", front, N.math("MULTIPLY", pz, -lean))
    face = N.span(N.math("SUBTRACT", py, front), -8.0, 34.0, 0.0, 1.0)
    body = N.math("MULTIPLY", under, face)
    tex = N.span(N.math("ADD", mid, N.math("MULTIPLY", N.math("SUBTRACT", fine, 0.5), 0.8)), 0.36, 0.64, 0.3, 1.45)
    ends = N.math("MULTIPLY", N.span(px, x0, x0 + 500, 0.0, 1.0), N.span(px, x1 - 500, x1, 1.0, 0.0))
    d = N.math("MULTIPLY", N.math("MULTIPLY", body, tex), ends)
    t.links.new(N.math("MULTIPLY", d, density), v.inputs["Density"])
    mix = t.nodes.new("ShaderNodeMix"); mix.data_type = "RGBA"
    t.links.new(N.span(pz, height * 0.05, height * 0.95, 0.0, 1.0), mix.inputs[0])
    mix.inputs[6].default_value = (color[0] * 0.62, color[1] * 0.56, color[2] * 0.52, 1)
    mix.inputs[7].default_value = (min(1, color[0] * 1.38), min(1, color[1] * 1.44), min(1, color[2] * 1.5), 1)
    t.links.new(mix.outputs[2], v.inputs["Color"])
    return box_volume((x0, y - depth * 1.2, -5), (x1, y + depth * 2.2, height * 1.9), m, "haboob%d" % seed)


def dust_devil(at, r0, r1, height, density=0.2, color=(0.72, 0.55, 0.37), seed=1):
    m, t, v = _vol("devil%d" % seed)
    v.inputs["Color"].default_value = (*color, 1)
    N = Nodes(t)
    O = N.obj()
    x, y, z = N.xyz(O)  # -0.5..0.5 in the box
    h = N.math("ADD", z, 0.5)
    size = (r1 * 2.6)
    wx, wy = N.math("MULTIPLY", x, size), N.math("MULTIPLY", y, size)
    sway = N.math("MULTIPLY", N.math("SINE", N.math("MULTIPLY", h, 5.0 + seed)), r0 * 1.2)
    dx = N.math("SUBTRACT", wx, sway)
    dist = N.math("SQRT", N.math("ADD", N.math("MULTIPLY", dx, dx), N.math("MULTIPLY", wy, wy)))
    rad = N.math("ADD", r0, N.math("MULTIPLY", h, r1 - r0))
    ring = N.span(N.math("ABSOLUTE", N.math("SUBTRACT", N.math("DIVIDE", dist, rad), 0.7)), 0.15, 0.55, 1.0, 0.0)
    ang = N.math("ARCTAN2", wy, dx)
    swirl = N.noise(N.vec(N.math("ADD", N.math("MULTIPLY", ang, 1.3), N.math("MULTIPLY", h, 16.0)), N.math("MULTIPLY", h, 9.0), N.math("MULTIPLY", dist, 0.2)), 1.3, 5, 0.7)
    d = N.math("MULTIPLY", N.math("MULTIPLY", ring, N.span(swirl, 0.42, 0.68)), N.span(h, 0.55, 1.0, 1.0, 0.0))
    t.links.new(N.math("MULTIPLY", d, density), v.inputs["Density"])
    return box_volume((at[0] - size / 2, at[1] - size / 2, at[2]), (at[0] + size / 2, at[1] + size / 2, at[2] + height), m, "devil%d" % seed)


def plume(at, height, r0, spread, wind, density, seed, color=(0.95, 0.95, 0.95), scale=0.2):
    """water vapour rising from a mouth, leaning with the wind, broken into billows"""
    wx, wy = wind
    size = r0 + spread * height + max(abs(wx), abs(wy)) * height
    m, t, v = _vol("plume%d" % seed)
    v.inputs["Color"].default_value = (*color, 1)
    v.inputs["Anisotropy"].default_value = 0.55
    N = Nodes(t)
    O = N.obj()
    x, y, z = N.xyz(O)
    h = N.math("ADD", z, 0.5)
    zw = N.math("MULTIPLY", h, height)
    xw, yw = N.math("MULTIPLY", x, size * 2), N.math("MULTIPLY", y, size * 2)
    lean = N.math("POWER", h, 1.6)
    wob = N.noise(N.vec(N.math("ADD", xw, seed * 7.3), yw, N.math("MULTIPLY", zw, 0.8)), scale * 0.7, 6, 0.66)
    wob = N.math("MULTIPLY", N.math("SUBTRACT", wob, 0.5), r0 * 1.3)
    wob2 = N.math("MULTIPLY", wob, N.math("ADD", 0.4, N.math("MULTIPLY", h, 1.6)))
    dx = N.math("ADD", N.math("SUBTRACT", xw, N.math("MULTIPLY", lean, wx * height)), wob2)
    dy = N.math("ADD", N.math("SUBTRACT", yw, N.math("MULTIPLY", lean, wy * height)), N.math("MULTIPLY", wob2, 0.8))
    dist = N.math("SQRT", N.math("ADD", N.math("MULTIPLY", dx, dx), N.math("MULTIPLY", dy, dy)))
    rad = N.math("ADD", r0, N.math("MULTIPLY", zw, spread))
    core = N.span(N.math("DIVIDE", dist, rad), 0.6, 1.15, 1.0, 0.0)
    puff = N.noise(N.vec(N.math("ADD", xw, seed * 3.1), yw, zw), scale, 7, 0.68, 0.4)
    billow = N.span(N.math("ADD", puff, N.math("MULTIPLY", h, -0.06)), 0.44, 0.56)
    fade = N.math("MULTIPLY", N.span(h, 0.12, 1.0, 1.0, 0.0), N.span(h, 0.0, 0.03))
    d = N.math("MULTIPLY", N.math("MULTIPLY", core, billow), fade)
    t.links.new(N.math("MULTIPLY", d, density), v.inputs["Density"])
    return box_volume((at[0] - size, at[1] - size, at[2]), (at[0] + size, at[1] + size, at[2] + height), m, "plume%d" % seed)


# ------------------------------------------------------------------ geometry
def vnoise(x, y, seed=0):
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    xf, yf = x - xi, y - yi

    def h(i, j):
        n = (i * 374761393 + j * 668265263 + seed * 1442695041) & 0xFFFFFFFF
        n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
        return (n ^ (n >> 16)).astype(np.float64) / 0xFFFFFFFF

    u, v = xf * xf * (3 - 2 * xf), yf * yf * (3 - 2 * yf)
    a, b, c, d = h(xi, yi), h(xi + 1, yi), h(xi, yi + 1), h(xi + 1, yi + 1)
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v


def fbm(x, y, octs=5, seed=0, gain=0.5):
    s, a, f, n = 0.0, 1.0, 1.0, 0.0
    for k in range(octs):
        s = s + a * vnoise(np.asarray(x) * f, np.asarray(y) * f, seed + k * 17); n += a; a *= gain; f *= 2.03
    return s / n


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def heightfield(name, xs, ys, zf, mat, smooth=True):
    X, Y = np.meshgrid(xs, ys)
    Z = zf(X, Y)
    P = np.stack([X, Y, Z], -1)
    b = Build(); b.grid(P, mat, flip=False)
    me = b.mesh(name, ())
    if smooth:
        smooth_all(me)
    return me, Z


def tube_path(b, pts, r, mat, k=10, caps=True):
    for p, q in zip(pts, pts[1:]):
        b.tube(p, q, r, r, mat, k)


def cyl(b, at, r, h, mat, k=24, r2=None):
    b.tube(at, (at[0], at[1], at[2] + h), r, r if r2 is None else r2, mat, k)


def lathe_mesh(name, prof, mat, n=64, smooth=True):
    a = np.linspace(0, tau, n + 1)
    p = np.array(prof, float)
    V = np.stack([p[:, 0][:, None] * np.cos(a), p[:, 0][:, None] * np.sin(a), np.broadcast_to(p[:, 1][:, None], (len(p), n + 1))], -1)
    b = Build(); b.grid(V, mat, flip=False)
    me = b.mesh(name, ())
    if smooth:
        smooth_all(me)
    return me


def mesh_from(name, build, smooth_mats=()):
    me = build.mesh(name, ())
    if smooth_mats:
        names = [m for m in build.names]
        idx = np.empty(len(me.polygons), "i")
        me.polygons.foreach_get("material_index", idx)
        sm = np.isin(idx, [names.index(m) for m in smooth_mats if m in names])
        me.polygons.foreach_set("use_smooth", sm)
    return me


# ------------------------------------------------------------------ camera and records
def catmull(keys, p):
    """keys: [(p, pos, target, lens)]"""
    ps = [k[0] for k in keys]
    i = max(0, min(len(keys) - 2, int(np.searchsorted(ps, p, "right")) - 1))
    k0, k1, k2, k3 = keys[max(0, i - 1)], keys[i], keys[i + 1], keys[min(len(keys) - 1, i + 2)]
    t = 0.0 if k2[0] == k1[0] else min(1, max(0, (p - k1[0]) / (k2[0] - k1[0])))

    def cr(a, b, c, d):
        t2, t3 = t * t, t * t * t
        return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)

    pos = tuple(cr(k0[1][j], k1[1][j], k2[1][j], k3[1][j]) for j in range(3))
    tgt = tuple(cr(k0[2][j], k1[2][j], k2[2][j], k3[2][j]) for j in range(3))
    lens = cr(k0[3], k1[3], k2[3], k3[3])
    return pos, tgt, lens


class Camera:
    def __init__(self, aspect_w, aspect_h, overscan=1.1, clip=14000):
        cam = bpy.data.cameras.new("Eye")
        self.o = bpy.data.objects.new("Eye", cam)
        S.collection.objects.link(self.o)
        S.camera = self.o
        cam.sensor_width = 36
        cam.sensor_fit = "HORIZONTAL"
        cam.clip_start, cam.clip_end = 0.5, clip
        self.overscan = overscan

    def aim(self, pos, tgt, lens):
        self.o.location = pos
        self.o.rotation_euler = (Vector(tgt) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
        self.o.data.lens = lens / self.overscan

    def record(self):
        """the pose the browser needs, in its own Y-up coordinates: (x, z, -y)"""
        bpy.context.view_layer.update()
        M = self.o.matrix_world
        conv = lambda v: [round(v.x, 4), round(v.z, 4), round(-v.y, 4)]
        R, U, F = M.col[0].xyz.normalized(), M.col[1].xyz.normalized(), (-M.col[2].xyz).normalized()
        cam = self.o.data
        W, H = S.render.resolution_x, S.render.resolution_y
        if cam.sensor_fit == "VERTICAL":
            ty = (cam.sensor_height / 2) / cam.lens
            tx = ty * W / H
        else:
            tx = (cam.sensor_width / 2) / cam.lens
            ty = tx * H / W
        return {"pos": conv(M.translation), "r": conv(R), "u": conv(U), "f": conv(F), "tx": round(tx, 6), "ty": round(ty, 6)}


def render_color(path):
    S.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


class data_mode:
    """every surface painted with its disparity (red) and mark (green): one sample, no filter, no volumes. Entering and
    leaving costs a rebuild of the scene, so all the data renders of a run are made inside one of these"""

    def __init__(self, near, far, res):
        self.near, self.far, self.res = near, far, res

    def __enter__(self):
        near, far = self.near, self.far
        m = self.m = bpy.data.materials.new("data"); m.use_nodes = True
        t = m.node_tree; t.nodes.clear()
        out = t.nodes.new("ShaderNodeOutputMaterial")
        em = t.nodes.new("ShaderNodeEmission")
        cd = t.nodes.new("ShaderNodeCameraData")

        def math(op, a, b=0.0):
            n = t.nodes.new("ShaderNodeMath"); n.operation = op
            for i, v in enumerate((a, b)):
                if isinstance(v, (int, float)):
                    n.inputs[i].default_value = v
                else:
                    t.links.new(v, n.inputs[i])
            return n.outputs[0]

        z = cd.outputs["View Z Depth"]
        disp = math("DIVIDE", math("SUBTRACT", math("DIVIDE", 1.0, z), 1.0 / far), 1.0 / near - 1.0 / far)
        disp.node.use_clamp = True
        oi = t.nodes.new("ShaderNodeObjectInfo")
        sp = t.nodes.new("ShaderNodeSeparateColor"); t.links.new(oi.outputs["Color"], sp.inputs[0])
        cb = t.nodes.new("ShaderNodeCombineColor")
        t.links.new(disp, cb.inputs[0]); t.links.new(sp.outputs[0], cb.inputs[1])
        cb.inputs[2].default_value = 0
        t.links.new(cb.outputs[0], em.inputs[0]); t.links.new(em.outputs[0], out.inputs[0])
        self.hidden = [o for o in S.collection.all_objects if o.get("volume") or o.type == "LIGHT"]
        for o in self.hidden:
            o.hide_render = True
        bpy.context.view_layer.material_override = m
        self.keep = (S.world, S.view_settings.view_transform, S.view_settings.look, S.cycles.use_denoising, S.cycles.samples, S.cycles.use_adaptive_sampling,
                     S.render.filter_size, S.render.resolution_x, S.render.resolution_y, S.view_settings.exposure, S.render.image_settings.file_format, S.render.image_settings.color_depth)
        black = self.black = bpy.data.worlds.new("none"); black.use_nodes = True
        black.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
        S.world = black
        S.view_settings.view_transform, S.view_settings.look, S.view_settings.exposure = "Raw", "None", 0.0
        S.cycles.use_denoising, S.cycles.samples, S.cycles.use_adaptive_sampling = False, 1, False
        S.render.filter_size = 0.01
        S.render.resolution_x, S.render.resolution_y = self.res
        S.render.image_settings.file_format = "OPEN_EXR"
        S.render.image_settings.color_depth = "32"
        return self

    def render(self, path):
        S.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)

    def __exit__(self, *exc):
        bpy.context.view_layer.material_override = None
        (S.world, S.view_settings.view_transform, S.view_settings.look, S.cycles.use_denoising, S.cycles.samples, S.cycles.use_adaptive_sampling,
         S.render.filter_size, S.render.resolution_x, S.render.resolution_y, S.view_settings.exposure, S.render.image_settings.file_format, S.render.image_settings.color_depth) = self.keep
        for o in self.hidden:
            o.hide_render = False
        bpy.data.materials.remove(self.m)
        bpy.data.worlds.remove(self.black)


def put_json(path, obj):
    Path(path).write_text(json.dumps(obj, separators=(",", ":")), encoding="utf8", newline="\n")
