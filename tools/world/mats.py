"""Procedural surfaces of the school table. Brick and paving read the metre UV layer "m"; windows also
read the colour attribute "rank", which orders them for lighting a share of a building."""
import bpy
from dio import Net, srgb


def _uv(s):
    n = s.n("UVMap")
    n.uv_map = "m"
    return n.outputs[0]


def _grey(s, v):
    return s.n("CombineXYZ", {0: v, 1: v, 2: v}).outputs[0]


def brick(name, a, b, mortar):
    s = Net(name)
    uv = _uv(s)
    t = s.n("TexBrick", {"Vector": uv, "Color1": srgb(a), "Color2": srgb(b), "Mortar": srgb(mortar),
                         "Scale": 1.0, "Mortar Size": 0.014, "Mortar Smooth": 0.2, "Bias": -0.1,
                         "Brick Width": 0.42, "Row Height": 0.15})
    # weathering: broad blotches, rising damp at the foot and faint streaks running down
    blot = s.span(s.noise(0.22, detail=8, rough=0.72), 0.32, 0.72, 0.72, 1.18)
    z = s.xyz(s.world())[2]
    damp = s.span(z, 0.2, 3.0, 0.68, 1.0)
    streak = s.span(s.noise(1.0, s.stretch(s.world(), (2.2, 2.2, 0.12)), detail=4), 0.45, 0.75, 1.06, 0.82)
    k = s.math("MULTIPLY", s.math("MULTIPLY", blot, damp), streak)
    c = s.mix(1.0, t.outputs["Color"], _grey(s, k), "MULTIPLY")
    h = s.math("SUBTRACT", 1.0, t.outputs["Fac"])
    return s.done(c, 0.85, s.bump(h, 0.03, 0.9), 0.25)


def flat(name, colour, rough=0.8, spec=0.3, noise=0.0, scale=1.5, **more):
    s = Net(name)
    c = srgb(colour)
    if noise:
        k = s.span(s.noise(scale, detail=9, rough=0.68), 0.28, 0.72, 1 - noise, 1 + noise)
        c = s.mix(1.0, c, _grey(s, k), "MULTIPLY")
    return s.done(c, rough, None, spec, **more)


def stone(name, colour):
    s = Net(name)
    blot = s.span(s.noise(0.9, detail=9, rough=0.72), 0.3, 0.72, 0.78, 1.08)
    fine = s.noise(14.0, detail=4)
    damp = s.span(s.xyz(s.world())[2], 0.0, 2.0, 0.75, 1.0)
    c = s.mix(1.0, srgb(colour), _grey(s, s.math("MULTIPLY", blot, damp)), "MULTIPLY")
    return s.done(c, 0.74, s.bump(fine, 0.012, 0.6), 0.3)


def paving(name, a, joint, w, h, speck=0.18):
    s = Net(name)
    t = s.n("TexBrick", {"Vector": _uv(s), "Color1": srgb(a), "Color2": srgb(a), "Mortar": srgb(joint),
                         "Scale": 1.0, "Mortar Size": 0.018, "Mortar Smooth": 0.4, "Brick Width": w, "Row Height": h})
    k = s.span(s.noise(0.45, detail=9, rough=0.7), 0.3, 0.72, 1 - speck, 1 + speck)
    c = s.mix(1.0, t.outputs["Color"], _grey(s, k), "MULTIPLY")
    return s.done(c, 0.9, s.bump(s.noise(9.0), 0.01, 0.4), 0.2)


def lawn(name):
    s = Net(name)
    big = s.noise(0.09, detail=7, rough=0.66)
    fine = s.noise(2.6, detail=8, rough=0.75)
    mixv = s.math("ADD", s.math("MULTIPLY", big, 0.6), s.math("MULTIPLY", fine, 0.4))
    c = s.ramp(mixv, [(0.36, srgb("#3f5427")), (0.5, srgb("#5f7a33")), (0.6, srgb("#76893e")), (0.7, srgb("#938a55"))])
    return s.done(c, 0.95, s.bump(s.noise(11.0, detail=3), 0.06, 0.8), 0.1)


def asphalt(name):
    s = Net(name)
    grain = s.span(s.noise(16.0, detail=3), 0.35, 0.65, 0.8, 1.25)
    patch = s.span(s.noise(0.14, detail=6), 0.4, 0.62, 0.82, 1.12)
    c = s.mix(1.0, srgb("#44464b"), _grey(s, s.math("MULTIPLY", grain, patch)), "MULTIPLY")
    wet = s.span(s.noise(0.2, detail=5), 0.45, 0.62, 0.88, 0.45)
    return s.done(c, wet, s.bump(s.noise(20.0), 0.006, 0.5), 0.45)


def window(name, lit):
    """Unlit: deep glass that takes the sky. Lit: a room behind, with blinds and a few heads."""
    s = Net(name)
    rank = s.xyz(s.n("Attribute", attribute_name="rank").outputs["Color"])[0]
    uv = _uv(s)
    u, v = s.xyz(uv)[0], s.xyz(uv)[1]
    hv = s.span(v, 0.0, 2.15)
    frac = lambda k: s.math("FRACT", s.math("MULTIPLY", rank, k))
    blind = s.math("GREATER_THAN", hv, s.math("SUBTRACT", 1.02, s.math("MULTIPLY", frac(13.7), 0.62)))
    slats = s.math("GREATER_THAN", s.math("FRACT", s.math("MULTIPLY", v, 8.0)), 0.3)
    shade = s.math("MULTIPLY", blind, slats)
    if not lit:
        base = s.mix(shade, srgb("#0c121d"), srgb("#2c2d2c"))
        return s.done(base, 0.06, None, 0.8)
    warm = s.mix(s.span(frac(7.3), 0.4, 0.6), srgb("#ffa445"), srgb("#ffd9a0"))
    room = s.ramp(hv, [(0.0, (0.16, 0.16, 0.16)), (0.42, (0.5, 0.5, 0.5)), (0.8, (1.25, 1.25, 1.25)), (1.0, (0.8, 0.8, 0.8))])
    c = s.mix(1.0, warm, room, "MULTIPLY")
    heads = s.noise(3.2, s.n("CombineXYZ", {0: u, 1: s.math("MULTIPLY", v, 0.8), 2: s.math("MULTIPLY", rank, 41.0)}).outputs[0], detail=1)
    person = s.math("MULTIPLY", s.math("GREATER_THAN", heads, 0.57), s.math("LESS_THAN", hv, 0.42))
    c = s.mix(person, c, srgb("#4a2a14"))
    c = s.mix(shade, c, s.mix(0.62, c, (0.04, 0.02, 0.01)))
    power = s.span(frac(3.1), 0.0, 1.0, 2.8, 4.8)
    s.put(srgb("#141b27"), s.bsdf.inputs["Base Color"])
    s.put(0.1, s.bsdf.inputs["Roughness"])
    s.put(c, s.bsdf.inputs["Emission Color"])
    s.put(power, s.bsdf.inputs["Emission Strength"])
    return s.m


def mask(name, window):
    """Coverage (G) and rank times coverage (R) of the windows; everything else black."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.remove(t.nodes["Principled BSDF"])
    em = t.nodes.new("ShaderNodeEmission")
    if window:
        a = t.nodes.new("ShaderNodeAttribute")
        a.attribute_name = "rank"
        t.links.new(a.outputs["Color"], em.inputs["Color"])
    else:
        em.inputs["Color"].default_value = (0, 0, 0, 1)
    t.links.new(em.outputs[0], t.nodes["Material Output"].inputs["Surface"])
    return m


def library():
    M = {
        "brick-a": brick("brick-a", "#8a3a29", "#a0503a", "#b3a08c"),
        "brick-b": brick("brick-b", "#6c382b", "#84473a", "#9e8d80"),
        "brick-c": brick("brick-c", "#a47a55", "#bd946a", "#d2c2a6"),
        "brick-d": brick("brick-d", "#93422c", "#a85a3a", "#bfa990"),
        "stone": stone("stone", "#d8ccb3"),
        "stone-base": stone("stone-base", "#a89e8d"),
        "reveal": flat("reveal", "#54281e", 0.85),
        "frame": flat("frame", "#ece5d4", 0.45),
        "frame-green": flat("frame-green", "#24433a", 0.45),
        "frame-dark": flat("frame-dark", "#34302c", 0.45),
        "roof": paving("roof", "#5a5854", "#3a3936", 2.4, 1.2, 0.26),
        "tar": flat("tar", "#2b2b2c", 0.7, noise=0.2, scale=1.1),
        "metal": flat("metal", "#8d9498", 0.38, 0.5, noise=0.12, Metallic=0.9),
        "iron": flat("iron", "#232425", 0.45, 0.5, Metallic=0.6),
        "door": flat("door", "#3b2115", 0.35, 0.5, noise=0.3, scale=3),
        "lawn": lawn("lawn"),
        "asphalt": asphalt("asphalt"),
        "walk": paving("walk", "#aaa59a", "#77736b", 1.5, 1.5),
        "curb": stone("curb", "#c3bdb0"),
        "paint": flat("paint", "#d9d3bf", 0.7, noise=0.18, scale=3),
        "court": flat("court", "#8c4f3d", 0.85, noise=0.14, scale=0.4),
        "bark": flat("bark", "#4a3a2c", 0.9, noise=0.3, scale=6),
        "leaf-a": flat("leaf-a", "#5f7f2c", 0.6),
        "leaf-b": flat("leaf-b", "#46682a", 0.6),
        "leaf-c": flat("leaf-c", "#87a043", 0.6),
        "blossom": flat("blossom", "#efd3d3", 0.6),
        "blossom-b": flat("blossom-b", "#f6ece2", 0.6),
        "car-red": flat("car-red", "#8e2420", 0.22, 0.6, Metallic=0.35),
        "car-blue": flat("car-blue", "#24466b", 0.22, 0.6, Metallic=0.35),
        "car-white": flat("car-white", "#d9d6cd", 0.25, 0.6, Metallic=0.2),
        "car-dark": flat("car-dark", "#202226", 0.22, 0.6, Metallic=0.4),
        "car-green": flat("car-green", "#44604f", 0.25, 0.6, Metallic=0.3),
        "car-glass": flat("car-glass", "#10161e", 0.05, 0.9),
        "tyre": flat("tyre", "#131313", 0.8),
        "flag-red": flat("flag-red", "#a3262b", 0.7),
        "flag-white": flat("flag-white", "#e8e4da", 0.7),
        "flag-blue": flat("flag-blue", "#243a6b", 0.7),
        "siding-a": paving("siding-a", "#b8b0a0", "#8a8478", 6.0, 0.18, 0.1),
        "siding-b": paving("siding-b", "#7f8f98", "#5d6a72", 6.0, 0.18, 0.1),
        "siding-c": paving("siding-c", "#c8b189", "#998563", 6.0, 0.18, 0.1),
        "shingle-a": paving("shingle-a", "#4a4341", "#2f2a29", 0.6, 0.3, 0.3),
        "shingle-b": paving("shingle-b", "#6b4a3c", "#46302a", 0.6, 0.3, 0.3),
        "pane": flat("pane", "#1a2130", 0.08, 0.8),
        "water": flat("water", "#1d3a4a", 0.04, 0.9),
        "slate": paving("slate", "#3c4652", "#262d36", 0.5, 0.28, 0.25),
        "roof-green": paving("roof-green", "#4f7a6a", "#35574c", 0.8, 6.0, 0.22),
        "limestone": stone("limestone", "#cfc3a6"),
        "turf": lawn("turf"),
        "sand": flat("sand", "#c8ac78", 0.95, noise=0.2, scale=4),
        "awning-red": flat("awning-red", "#a23a2c", 0.75),
        "awning-green": flat("awning-green", "#2f6a50", 0.75),
        "awning-blue": flat("awning-blue", "#2d5785", 0.75),
        "awning-cream": flat("awning-cream", "#e3d3b0", 0.75),
        "sign": flat("sign", "#f3dfb4", 0.5, **{"Emission Color": srgb("#ffd089"), "Emission Strength": 2.2}),
        "sign-board": flat("sign-board", "#efe3c6", 0.6, **{"Emission Color": srgb("#ffe0a8"), "Emission Strength": 1.6}),
        "rail-steel": flat("rail-steel", "#36474a", 0.5, 0.5, noise=0.22, Metallic=0.75),
        "train": flat("train", "#9aa3a8", 0.3, 0.6, noise=0.08, Metallic=0.85),
        "train-window": flat("train-window", "#ffe0ac", 0.2, **{"Emission Color": srgb("#ffd59a"), "Emission Strength": 3.0}),
        "bulb": flat("bulb", "#2a2620", 0.3),
        "bulb-on": flat("bulb-on", "#ffe1a8", 0.3, **{"Emission Color": srgb("#ffca7a"), "Emission Strength": 9.0}),
    }
    M["glass"] = window("glass", False)
    M["glass-lit"] = window("glass-lit", True)
    M["mask-window"] = mask("mask-window", True)
    M["mask-solid"] = mask("mask-solid", False)
    return M
