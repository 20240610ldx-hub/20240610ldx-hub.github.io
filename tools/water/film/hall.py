"""The machine hall and the yard outside it: the closed loop that goes round inside, and the meters and cooling tower that
say what is consumed. It depicts no real building. Shots "room" (indoors) and "yard" (outdoors).

    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I -X utf8 tools/water/film/hall.py room --test
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from math import cos, pi, radians, sin, sqrt, tau
import bpy
from mathutils import Vector
import lib
import forms as F
import land
from lib import *
from shoot import run

ROW_Y = np.arange(3.0, 33.0, 0.62)
YARD = 70.0


def perforated(name="mesh-door", color=(0.06, 0.063, 0.07), pitch=0.019, hole=0.84):
    """a steel mesh with hexagonal holes"""
    m = Net(name)
    px, py, pz = m.xyz(m.world())
    u = m.math("MULTIPLY", py, 1.0 / pitch)
    v = m.math("MULTIPLY", pz, 1.0 / (pitch * 0.866))
    row = m.math("FLOOR", v)
    u = m.math("ADD", u, m.math("MULTIPLY", m.math("MODULO", row, 2.0), 0.5))
    fu = m.math("SUBTRACT", m.math("FRACT", u), 0.5)
    fv = m.math("MULTIPLY", m.math("SUBTRACT", m.math("FRACT", v), 0.5), 0.866)
    d = m.math("SQRT", m.math("ADD", m.math("MULTIPLY", fu, fu), m.math("MULTIPLY", fv, fv)))
    a = m.math("GREATER_THAN", d, hole * 0.5)
    return m.done(color, 0.42, None, 0.4, **{"Alpha": a, "Metallic": 0.6})


def floor_tiles(name="raised-floor", color="#b9bcbe"):
    m = Net(name)
    pos = m.world()
    px, py, pz = m.xyz(pos)
    seam = m.math("MAXIMUM", m.span(m.math("PINGPONG", px, 0.3), 0.002, 0.006, 1.0, 0.0), m.span(m.math("PINGPONG", py, 0.3), 0.002, 0.006, 1.0, 0.0))
    tile = m.n("TexWhiteNoise", {"Vector": m.n("CombineXYZ", {0: m.math("FLOOR", m.math("DIVIDE", px, 0.6)), 1: m.math("FLOOR", m.math("DIVIDE", py, 0.6)), 2: 0}).outputs[0]}).outputs["Value"]
    big, fine = m.noise(0.7, pos, 6, 0.65), m.noise(60.0, pos, 3, 0.7)
    base = srgb(color)
    c = m.mix(tile, tuple(x * 0.93 for x in base), tuple(x * 1.04 for x in base))
    c = m.mix(m.span(big, 0.45, 0.7, 0.0, 0.35), c, tuple(x * 0.7 for x in base))
    c = m.mix(seam, c, (0.03, 0.03, 0.032))
    r = m.math("ADD", m.span(big, 0.35, 0.65, 0.09, 0.22), m.math("MULTIPLY", tile, 0.06))
    h = m.math("SUBTRACT", m.math("MULTIPLY", fine, 0.25), seam)
    return m.done(c, r, m.bump(h, 0.0015, 0.8), 0.5)


def thin_glass(name="pane-thin"):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    out = t.nodes.new("ShaderNodeOutputMaterial")
    mix = t.nodes.new("ShaderNodeMixShader")
    tr = t.nodes.new("ShaderNodeBsdfTransparent")
    gl = t.nodes.new("ShaderNodeBsdfGlossy")
    gl.inputs["Roughness"].default_value = 0.03
    fr = t.nodes.new("ShaderNodeFresnel")
    fr.inputs["IOR"].default_value = 1.45
    tr.inputs["Color"].default_value = (0.93, 0.97, 0.96, 1)
    mul = t.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 0.3
    t.links.new(fr.outputs[0], mul.inputs[0])
    t.links.new(mul.outputs[0], mix.inputs[0])
    t.links.new(tr.outputs[0], mix.inputs[1])
    t.links.new(gl.outputs[0], mix.inputs[2])
    t.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def checker_plate():
    """the skid's steel deck: raised bars laid crosswise, worn bright on top"""
    m = Net("checker-plate")
    px, py, pz = m.xyz(m.world())
    u, v = m.math("MULTIPLY", px, 22.0), m.math("MULTIPLY", py, 22.0)
    par = m.math("FLOORED_MODULO", m.math("ADD", m.math("FLOOR", u), m.math("FLOOR", v)), 2.0)
    fu = m.math("ABSOLUTE", m.math("SUBTRACT", m.math("FRACT", u), 0.5))
    fv = m.math("ABSOLUTE", m.math("SUBTRACT", m.math("FRACT", v), 0.5))
    a = m.math("MAXIMUM", m.math("MULTIPLY", fu, 1.15), m.math("MULTIPLY", fv, 3.8))
    b_ = m.math("MAXIMUM", m.math("MULTIPLY", fv, 1.15), m.math("MULTIPLY", fu, 3.8))
    d = m.math("ADD", a, m.math("MULTIPLY", par, m.math("SUBTRACT", b_, a)))
    bar = m.span(d, 0.38, 0.52, 1.0, 0.0)
    wear = m.noise(1.3, m.world(), 6, 0.68)
    c = m.mix(m.span(wear, 0.4, 0.66), (0.085, 0.09, 0.095), (0.2, 0.205, 0.21))
    c = m.mix(m.math("MULTIPLY", bar, 0.45), c, (0.36, 0.37, 0.38))
    return m.done(c, m.math("SUBTRACT", 0.46, m.math("MULTIPLY", bar, 0.2)), m.bump(bar, 0.004, 1.0), 0.4, **{"Metallic": 0.9})


def hall_materials():
    M = F.M
    M.update(
        rack=pbr("rack-steel", (0.045, 0.048, 0.054), 0.28, metal=0.7, bev=0.004),
        rack_side=pbr("rack-side", (0.075, 0.08, 0.088), 0.24, metal=0.75, bev=0.004),
        face=pbr("server-face", (0.19, 0.2, 0.215), 0.3, metal=0.9, bev=0.002),
        face2=pbr("server-face-2", (0.55, 0.56, 0.58), 0.26, metal=0.95, bev=0.002),
        handle=pbr("handle", (0.78, 0.79, 0.8), 0.2, metal=1.0),
        copper=pbr("copper", (0.95, 0.56, 0.38), 0.25, metal=1.0),
        pcb=pbr("pcb", srgb("#14402c"), 0.35, coat=0.4),
        chip=pbr("chip", (0.015, 0.016, 0.018), 0.3, metal=0.3),
        acoustic=weathered("acoustic", "#8b9399", rough=0.6, dusting=0.0, grime=0.5, streak=0.25),
        clad=weathered("cladding", "#c6c9cb", rough=0.3, metal=0.9, dusting=0.0, grime=0.45, streak=0.2),
        band=pbr("band", (0.08, 0.085, 0.09), 0.4, metal=0.8),
        exit=emissive("exit-sign", (0.1, 0.9, 0.3), 5.0),
        endcap=pbr("end-cap", (0.11, 0.115, 0.125), 0.33, metal=0.65, bev=0.006),
        door_end=perforated("mesh-end", (0.09, 0.095, 0.105), 0.022, 0.86),
        hdpe=weathered("hdpe", "#d8d9cf", rough=0.42, dusting=0.35, grime=0.5, streak=0.3, scale=1.4, bev=0.03),
        frame=painted("steel-frame", "#6d7175", rough=0.5, wear=0.7, grime=0.55, dusting=0.4),
        warn=pbr("warn-yellow", srgb("#e8b21a"), 0.45),
        vent=pbr("vent", (0.003, 0.003, 0.003), 0.8),
        door=perforated(),
        pipe_cold=painted("pipe-cold", "#2f618c", rough=0.46, wear=0.7, grime=0.45, dusting=0.2),
        pipe_hot=painted("pipe-hot", "#9a3a2c", rough=0.46, wear=0.7, grime=0.45, dusting=0.2),
        label=pbr("label-white", (0.78, 0.79, 0.76), 0.5),
        checker=checker_plate(),
        hose=pbr("hose", (0.012, 0.012, 0.014), 0.42),
        tray=pbr("tray-yellow", srgb("#e3b016"), 0.4, coat=0.2),
        busway=pbr("busway", (0.045, 0.046, 0.05), 0.35, metal=0.7),
        floor=floor_tiles(),
        grate=floor_tiles("grate-tiles", "#8d9194"),
        hole=pbr("floor-hole", (0.006, 0.006, 0.007), 0.6),
        panel=weathered("wall-panel", "#d9dbdc", rough=0.45, dusting=0.0, grime=0.25, streak=0.0),
        deck=pbr("roof-deck", (0.05, 0.052, 0.056), 0.55, metal=0.4),
        steel=pbr("steel", (0.42, 0.43, 0.44), 0.3, metal=1.0),
        pump=painted("pump-blue", "#2b4d6e", rough=0.44, wear=0.85, grime=0.6, dusting=0.35),
        wheel=painted("wheel-red", "#93281b", rough=0.42, wear=0.9, grime=0.4, dusting=0.2),
        y_green=painted("main-green", "#56694c", rough=0.52, wear=0.8, grime=0.65, dusting=0.55),
        y_blue=painted("main-blue", "#3d627f", rough=0.5, wear=0.8, grime=0.65, dusting=0.55),
        y_red=painted("main-red", "#8c4031", rough=0.5, wear=0.8, grime=0.65, dusting=0.55),
        y_dark=painted("main-dark", "#3a3b3c", rough=0.5, wear=0.8, grime=0.5, dusting=0.55),
        dial=pbr("dial", (0.82, 0.82, 0.8), 0.25),
        ink=pbr("ink", (0.008, 0.008, 0.008), 0.6),
        needle=pbr("needle", srgb("#c22a18"), 0.35),
        extinguisher=pbr("extinguisher", srgb("#b8231b"), 0.28, coat=0.6),
        glass_thin=thin_glass(),
        strip=emissive("strip", (1.0, 0.96, 0.9), 14.0),
        aisle_strip=emissive("aisle-strip", (0.9, 0.95, 1.0), 6.0),
        floor_line=emissive("floor-line", (0.12, 0.45, 1.0), 9.0),
        lcd=emissive("lcd", (0.35, 0.95, 0.75), 1.6),
        led_g=emissive("led-green", (0.1, 1.0, 0.35), 14.0),
        led_b=emissive("led-blue", (0.15, 0.45, 1.0), 18.0),
        led_a=emissive("led-amber", (1.0, 0.55, 0.08), 12.0),
    )


def server_rack(seed):
    """0.6 wide (y), 1.15 deep (x, front at 0 facing -x), 2.3 tall"""
    M = F.M
    rng = np.random.default_rng(seed)
    b = Build()
    D, W, H = 1.15, 0.6, 2.3
    for x in (0.02, D - 0.02):
        for y in (-W / 2 + 0.02, W / 2 - 0.02):
            b.box((x - 0.02, y - 0.02, 0.0), (x + 0.02, y + 0.02, H), M["rack"])
    b.box((0, -W / 2, 0), (D, W / 2, 0.09), M["rack"])
    b.box((0, -W / 2, H - 0.07), (D, W / 2, H), M["rack"])
    for s in (-1, 1):
        b.box((0.04, s * W / 2 - 0.006, 0.09), (D - 0.04, s * W / 2 + 0.006, H - 0.07), M["rack_side"])
    b.box((D - 0.03, -W / 2 + 0.04, 0.09), (D - 0.02, W / 2 - 0.04, H - 0.07), M["rack"])
    # the stack of trays
    z = 0.12
    while z < H - 0.2:
        kind = rng.choice(["1u", "1u", "gpu", "gpu", "sw", "blank"], p=[0.22, 0.2, 0.3, 0.14, 0.08, 0.06])
        h = {"1u": 0.0445, "gpu": 0.089, "sw": 0.0445, "blank": 0.0445}[kind]
        if z + h > H - 0.1:
            break
        face = M["face2" if kind == "sw" else "face"]
        b.box((0.055, -0.272, z + 0.002), (0.09, 0.272, z + h - 0.002), face)
        if kind == "gpu":
            for k in range(9):
                y = -0.2 + k * 0.047
                b.box((0.053, y, z + 0.016), (0.056, y + 0.033, z + h - 0.016), M["vent"])
            for s in (-1, 1):
                b.box((0.03, s * 0.255 - 0.006, z + 0.01), (0.056, s * 0.255 + 0.006, z + h - 0.01), M["handle"])
            b.box((0.04, 0.21, z + 0.03), (0.056, 0.232, z + h - 0.03), M["copper"])
        elif kind == "1u":
            for k in range(14):
                y = -0.23 + k * 0.026
                b.box((0.053, y, z + 0.008), (0.056, y + 0.018, z + h - 0.008), M["vent"])
            for s in (-1, 1):
                b.box((0.036, s * 0.258 - 0.004, z + 0.008), (0.056, s * 0.258 + 0.004, z + h - 0.008), M["handle"])
        elif kind == "sw":
            for k in range(22):
                y = -0.24 + k * 0.02
                b.box((0.052, y, z + 0.01), (0.056, y + 0.015, z + 0.022), M["vent"])
                if rng.random() < 0.55:
                    b.box((0.05, y + 0.004, z + 0.028), (0.054, y + 0.009, z + 0.033), M["led_g"])
        if kind != "blank":
            for k in range(rng.integers(1, 4)):
                col = M[["led_g", "led_g", "led_b", "led_a"][rng.integers(4)]]
                y = 0.19 - k * 0.012
                b.box((0.05, y, z + h - 0.014), (0.054, y + 0.006, z + h - 0.009), col)
        z += h + 0.004
    # at the back: the two manifolds and the hoses into each tray
    for y, mat in ((-0.2, M["pipe_cold"]), (0.2, M["pipe_hot"])):
        F.rod(b, (D - 0.09, y, 0.14), (D - 0.09, y, H - 0.04), 0.028, mat, 10)
        for z in np.arange(0.3, H - 0.3, 0.19):
            F.path(b, [(D - 0.09, y, z), (D - 0.2, y * 0.8, z - 0.02), (D - 0.3, y * 0.6, z - 0.02)], 0.01, M["hose"], 6)
        F.path(b, [(D - 0.09, y, H - 0.04), (D - 0.09, y, H + 0.1), (D - 0.2, y * 0.8, H + 0.22)], 0.022, M["hose"], 8)
    return b.mesh("rack%d" % seed, ())


def rack_door(open_=False):
    M = F.M
    b = Build()
    W, H = 0.6, 2.3
    b.add([(0, -W / 2 + 0.035, 0.11), (0, W / 2 - 0.035, 0.11), (0, W / 2 - 0.035, H - 0.09), (0, -W / 2 + 0.035, H - 0.09)], [[0, 1, 2, 3]], M["door"])
    for y in (-W / 2 + 0.02, W / 2 - 0.02):
        b.box((-0.012, y - 0.018, 0.08), (0.008, y + 0.018, H - 0.06), M["rack"])
    for z in (0.095, H - 0.075):
        b.box((-0.012, -W / 2 + 0.02, z - 0.018), (0.008, W / 2 - 0.02, z + 0.018), M["rack"])
    b.box((-0.03, W / 2 - 0.075, 1.05), (-0.012, W / 2 - 0.045, 1.3), M["handle"])
    return b.mesh("door", ())


def rows(rng):
    M = F.M
    racks = [server_rack(i) for i in range(1, 9)]
    door = rack_door()
    # front faces of four rows: the two that make the cold aisle, and one more behind each hot aisle
    for x, turn, doors in ((0.95, 0.0, True), (-0.95, pi, True), (4.5, pi, False), (-4.5, 0.0, False)):
        for j, y in enumerate(ROW_Y):
            me = racks[rng.integers(len(racks))]
            if turn == 0.0:
                put(me, "rack", (x, y, 0), (0, 0, 0))
            else:
                put(me, "rack", (x, y, 0), (0, 0, pi))
            if doors and not (x > 0 and j == 14) and not (x < 0 and j in (31,)):
                put(door, "door", (x, y, 0), (0, 0, turn))


def drawn_tray(b, y):
    """one server drawer pulled out on its rails: the board, four cold plates, their blue and red lines"""
    M = F.M
    z = 1.22
    for s_ in (-1, 1):
        b.box((0.42, y + s_ * 0.262 - 0.008, z - 0.012), (1.6, y + s_ * 0.262 + 0.008, z + 0.012), M["steel"])
    b.box((0.36, y - 0.25, z - 0.02), (0.98, y + 0.25, z), M["face2"])
    b.box((0.38, y - 0.235, z), (0.96, y + 0.235, z + 0.008), M["pcb"])
    b.box((0.345, y - 0.255, z - 0.03), (0.365, y + 0.255, z + 0.075), M["face"])
    for s_ in (-1, 1):
        b.box((0.32, y + s_ * 0.19 - 0.008, z - 0.005), (0.345, y + s_ * 0.19 + 0.008, z + 0.055), M["handle"])
    for ix, x in enumerate((0.47, 0.72)):
        for iy, yy in enumerate((y - 0.13, y + 0.05)):
            b.box((x, yy, z + 0.008), (x + 0.16, yy + 0.085, z + 0.018), M["chip"])
            b.box((x + 0.008, yy + 0.006, z + 0.018), (x + 0.152, yy + 0.079, z + 0.04), M["copper"])
            for k in range(9):
                b.box((x + 0.016 + k * 0.015, yy + 0.012, z + 0.04), (x + 0.023 + k * 0.015, yy + 0.073, z + 0.047), M["copper"])
            for dy, mat in ((0.022, M["pipe_cold"]), (0.063, M["pipe_hot"])):
                F.path(b, [(x + 0.15, yy + dy, z + 0.045), (x + 0.19, yy + dy, z + 0.075), (x + 0.22, yy + dy, z + 0.075), (0.97, yy + dy * 0.7 + 0.02, z + 0.05)], 0.0055, mat, 6)
    for k in range(40):
        x, yy = 0.39 + (k * 37 % 53) / 100.0, y - 0.22 + (k * 61 % 43) / 100.0
        b.box((x, yy, z + 0.008), (x + 0.012, yy + 0.008, z + 0.015), M["chip"])


def overhead(b, rng):
    M = F.M
    y0, y1 = 1.0, 35.5
    for s in (-1, 1):
        for x, mat, z in ((s * 1.35, M["pipe_cold"], 3.06), (s * 1.78, M["pipe_hot"], 3.06)):
            F.path(b, [(x, y0, z), (x, y1, z)], 0.085, mat, 16)
            for y in np.arange(y0 + 0.5, y1, 3.1):
                b.tube((x, y, z), (x, y + 0.09, z), 0.115, 0.115, M["steel"], 16)
                F.rod(b, (x, y + 1.2, z + 0.08), (x, y + 1.2, 4.9), 0.012, M["steel"], 6)
                b.box((x - 0.12, y + 1.16, z - 0.115), (x + 0.12, y + 1.24, z - 0.085), M["steel"])
        for y in ROW_Y:
            for x, mat, dy in ((s * 1.35, M["pipe_cold"], -0.12), (s * 1.78, M["pipe_hot"], 0.12)):
                F.path(b, [(x, y + dy, 2.98), (x, y + dy, 2.82), (s * 1.95, y + dy * 1.6, 2.55), (s * 2.0, y + dy * 1.6, 2.32)], 0.021, M["hose"], 8)
                b.tube((x, y + dy, 2.995), (x, y + dy, 2.93), 0.035, 0.035, M["steel"], 10)
                b.tube((x, y + dy, 2.91), (x, y + dy, 2.86), 0.028, 0.028, mat, 10)
        # fibre trays and busway
        x = s * 1.15
        b.box((x - 0.2, y0, 2.58), (x + 0.2, y1, 2.6), M["tray"])
        for e in (-0.2, 0.19):
            b.box((x + e, y0, 2.6), (x + e + 0.012, y1, 2.68), M["tray"])
        for k in range(7):
            yy = np.linspace(y0, y1, 90)
            xx = x - 0.14 + k * 0.046 + 0.012 * np.sin(yy * 2.3 + k)
            F.path(b, [(float(a), float(c), 2.615 + 0.004 * k % 0.02) for a, c in zip(xx, yy)][::3], 0.008, M["hose" if k % 3 else "pipe_cold"], 5)
        b.box((s * 2.35 - 0.09, y0, 3.42), (s * 2.35 + 0.09, y1, 3.56), M["busway"])
        for y in ROW_Y[::3]:
            b.box((s * 2.35 - 0.11, y - 0.14, 3.3), (s * 2.35 + 0.11, y + 0.14, 3.44), M["handle"])
            F.path(b, [(s * 2.35, y, 3.3), (s * 2.1, y, 2.7), (s * 2.0, y, 2.32)], 0.016, M["hose"], 6)
    for x in (-0.9, 0.9):
        for y in np.arange(2.8, 32.0, 2.48):
            b.box((x - 0.022, y + 0.05, 2.292), (x + 0.022, y + 1.98, 2.32), M["aisle_strip"])
        b.box((x - 0.006, 2.7, 0.012), (x + 0.006, 32.8, 0.024), M["floor_line"])
    # the glazed roof of the cold aisle and its doors at the far end
    panes = Build()  # apart, so that the depth pass can leave them out and what flows above stays in sight
    for y in np.arange(3.0 - 0.31, 33.0, 1.24):
        panes.add([(-0.95, y + 0.02, 2.34), (0.95, y + 0.02, 2.34), (0.95, y + 1.22, 2.34), (-0.95, y + 1.22, 2.34)], [[0, 1, 2, 3]], M["glass_thin"])
        b.box((-0.97, y, 2.32), (0.97, y + 0.03, 2.37), M["rack"])
    for x in (-0.95, 0.95):
        b.box((x - 0.025, 33.0, 0), (x + 0.025, 33.06, 2.36), M["rack"])
    b.box((-0.97, 33.0, 2.3), (0.97, 33.06, 2.38), M["rack"])
    # roof structure, strip lights, ducts
    for y in np.arange(0.0, 41.0, 4.0):
        F.lattice_beam(b, (-9.0, y, 4.95), (9.0, y, 4.95), 0.42, M["busway"], 0.9, 0.018)
    for x in (-7.2, -2.6, 2.6, 7.2):
        b.box((x - 0.05, -0.5, 5.2), (x + 0.05, 40, 5.3), M["deck"])
    for x in (0.0, -2.75, 2.75):
        for y in np.arange(2.0, 37.0, 3.0):
            b.box((x - 0.09, y, 4.5), (x + 0.09, y + 2.2, 4.56), M["rack"])
            b.box((x - 0.06, y + 0.04, 4.49), (x + 0.06, y + 2.16, 4.505), M["strip"])
            for yy in (y + 0.2, y + 2.0):
                F.rod(b, (x, yy, 4.56), (x, yy, 5.2), 0.006, M["steel"], 4)
    put(panes.mesh("panes", ()), "panes")["volume"] = 1
    F.path(b, [(-5.2, -0.5, 4.3), (-5.2, 36, 4.3)], 0.36, M["face2"], 20)
    F.path(b, [(5.2, -0.5, 4.3), (5.2, 36, 4.3)], 0.36, M["face2"], 20)


def shell(b):
    M = F.M
    X, Y0, Y1, H = 8.6, -3.0, 41.0, 5.6
    b.box((-X, Y0, -0.3), (X, Y1, 0.0), M["floor"])
    for y in np.arange(3.0 - 0.31, 33.0, 0.6):
        for x in (-0.6, 0.0):
            b.box((x + 0.02, y + 0.02, 0.0005), (x + 0.58, y + 0.58, 0.004), M["grate"])
            for i in range(9):
                for j in range(9):
                    b.box((x + 0.07 + i * 0.056, y + 0.07 + j * 0.056, 0.004), (x + 0.095 + i * 0.056, y + 0.095 + j * 0.056, 0.0045), M["hole"])
    b.box((-X - 0.3, Y0, 0), (-X, Y1, H), M["panel"])
    b.box((X, Y0, 0), (X + 0.3, Y1, H), M["panel"])
    b.box((-X, Y1, 0), (X, Y1 + 0.3, H), M["panel"])
    b.box((-X, Y0 - 0.3, 0), (X, Y0, H), M["panel"])
    b.box((-X, Y0, H), (X, Y1, H + 0.3), M["deck"])
    for x in (-X + 0.01, X - 0.02):
        for y in np.arange(Y0 + 2, Y1, 2.4):
            b.box((x, y, 0.05), (x + 0.012, y + 0.02, H - 0.1), M["rack_side"])
    for x in (-X + 0.14, X - 0.14):
        for y in (6.0, 24.0):
            F.lathe(b, (x, y, 0.35), [(0.001, 0), (0.1, 0.02), (0.1, 0.52), (0.04, 0.58), (0.03, 0.64), (0.001, 0.65)], M["extinguisher"], 16)
    for y in (12.0, 30.0):
        b.box((X - 0.05, y, 0), (X, y + 1.1, 2.2), M["face2"])
        b.box((X - 0.07, y + 0.2, 1.35), (X - 0.045, y + 0.9, 1.95), M["glass_thin"])
        b.box((X - 0.09, y + 0.92, 1.0), (X - 0.05, y + 0.98, 1.06), M["handle"])


def flange(b, at, axis, r, mat, bolts=8, thick=0.035):
    a = np.array(at, float)
    d = np.zeros(3); d[axis] = 1
    b.tube(tuple(a - d * thick / 2), tuple(a + d * thick / 2), r, r, mat, 24)
    other = [i for i in range(3) if i != axis]
    for k in range(bolts):
        t = tau * k / bolts
        p = a.copy(); p[other[0]] += cos(t) * r * 0.8; p[other[1]] += sin(t) * r * 0.8
        b.tube(tuple(p - d * thick), tuple(p + d * thick), r * 0.09, r * 0.09, F.M["steel"], 8)


def handwheel(b, at, r, mat):
    x, y, z = at
    for k in range(28):
        a0, a1 = tau * k / 28, tau * (k + 1) / 28
        b.tube((x + cos(a0) * r, y + sin(a0) * r, z), (x + cos(a1) * r, y + sin(a1) * r, z), r * 0.09, r * 0.09, mat, 8)
    for k in range(3):
        a = tau * k / 3 + 0.4
        F.rod(b, (x, y, z), (x + cos(a) * r, y + sin(a) * r, z), r * 0.06, mat, 6)
    b.ball((x, y, z), (r * 0.16, r * 0.16, r * 0.12), mat, 10)


def gate_valve(b, at, axis, r, mat):
    """a gate valve in a level pipe running along x (axis 0) or y"""
    M = F.M
    x, y, z = at
    d = np.zeros(3); d[axis] = 1
    p = np.array(at, float)
    b.ball(tuple(p), (r * (1.55 if axis == 0 else 1.28), r * (1.55 if axis == 1 else 1.28), r * 1.36), mat, 24)
    for s_ in (-1, 1):
        flange(b, tuple(p + d * s_ * r * 1.62), axis, r * 1.5, M["flange"], 10, 0.05)
    b.tube((x, y, z + r), (x, y, z + r * 2.25), r * 0.78, r * 0.72, mat, 24)
    flange(b, (x, y, z + r * 2.3), 2, r, M["flange"], 8, 0.045)
    for s_ in (-1, 1):
        q = [x, y, z + r * 2.3]; q[1 - axis] += s_ * r * 0.55
        b.tube(tuple(q), (q[0], q[1], z + r * 3.9), r * 0.1, r * 0.1, mat, 10)
    b.box((x - r * 0.68, y - r * 0.68, z + r * 3.82), (x + r * 0.68, y + r * 0.68, z + r * 4.02), mat)
    b.tube((x, y, z + r * 2.3), (x, y, z + r * 4.7), r * 0.14, r * 0.14, M["steel"], 10)
    handwheel(b, (x, y, z + r * 4.5), r * 1.75, M["wheel"])


def pump(b, at, axis_y=True):
    """a horizontal centrifugal pump with its finned motor"""
    M = F.M
    x, y, z = at
    b.box((x - 0.35, y - 0.75, z), (x + 0.35, y + 0.75, z + 0.08), M["face2"])
    c = z + 0.42
    b.tube((x, y - 0.62, c), (x, y - 0.02, c), 0.22, 0.22, M["pump"], 24)
    for k in range(20):
        t = tau * k / 20
        b.box((x + cos(t) * 0.215 - 0.008, y - 0.6, c + sin(t) * 0.215 - 0.008), (x + cos(t) * 0.215 + 0.008, y - 0.04, c + sin(t) * 0.215 + 0.008), M["pump"])
    b.tube((x, y - 0.72, c), (x, y - 0.62, c), 0.17, 0.17, M["face"], 24)
    b.tube((x, y - 0.02, c), (x, y + 0.14, c), 0.07, 0.07, M["steel"], 16)
    b.tube((x, y + 0.14, c), (x, y + 0.42, c), 0.3, 0.3, M["pump"], 28)
    flange(b, (x, y + 0.5, c), 1, 0.16, M["pump"])
    b.tube((x, y + 0.28, c + 0.26), (x, y + 0.28, c + 0.56), 0.11, 0.11, M["pump"], 18)
    flange(b, (x, y + 0.28, c + 0.57), 2, 0.17, M["pump"])
    b.box((x - 0.14, y - 0.4, c + 0.2), (x + 0.14, y - 0.2, c + 0.32), M["face2"])


def gauge(b, at, r=0.085, turn=0.4):
    """a round dial facing -y, with its ticks and needle"""
    M = F.M
    x, y, z = at
    b.tube((x, y + 0.04, z), (x, y - 0.012, z), r * 1.12, r * 1.12, M["steel"], 28)
    b.tube((x, y - 0.012, z), (x, y - 0.016, z), r, r, M["dial"], 28)
    for k in range(21):
        a = radians(225 - k * 13.5)
        r0 = r * (0.7 if k % 5 == 0 else 0.8)
        for t in np.linspace(r0, r * 0.9, 3):
            b.box((x + cos(a) * t - r * 0.012, y - 0.0185, z + sin(a) * t - r * 0.012), (x + cos(a) * t + r * 0.012, y - 0.016, z + sin(a) * t + r * 0.012), M["ink"])
    a = radians(225 - turn * 270)
    for t in np.linspace(-r * 0.15, r * 0.72, 26):
        w = r * 0.035 * (1 - max(0, t) / r)
        b.box((x + cos(a) * t - w, y - 0.0215, z + sin(a) * t - w), (x + cos(a) * t + w, y - 0.019, z + sin(a) * t + w), M["needle"])
    b.tube((x, y - 0.016, z), (x, y - 0.026, z), r * 0.09, r * 0.09, M["steel"], 14)


def exchanger_unit(b):
    """the coolant distribution unit at the end of the aisle: pumps, a plate exchanger, pipes, valves and gauges"""
    M = F.M
    cy = 37.4
    b.box((-2.4, cy - 1.2, 0.0), (2.4, cy + 1.4, 0.12), M["checker"])
    for x in np.linspace(-2.3, 2.3, 9):
        for y in (cy - 1.12, cy + 1.32):
            b.tube((x, y, 0.12), (x, y, 0.148), 0.026, 0.026, M["steel"], 6)
            b.tube((x, y, 0.148), (x, y, 0.175), 0.012, 0.012, M["steel"], 8)
    for k, x in enumerate(np.arange(-2.4, 2.39, 0.12)):
        b.box((x, cy - 1.215, 0.0), (x + 0.12, cy - 1.2, 0.121), M["warn" if k % 2 else "rack"])
    for y0_, x_ in ((cy + 0.35, -2.0), (cy + 0.55, -1.7), (cy + 0.3, 1.7)):
        F.path(b, [(x_ - 0.9 if x_ < 0 else x_ + 0.6, y0_ + 0.3, 1.0), (x_ - 0.6 if x_ < 0 else x_ + 0.4, y0_ + 0.2, 0.15), (x_, y0_, 0.14), (x_, cy - 0.45, 0.14), (x_, cy - 0.45, 0.4)], 0.017, M["hose"], 8)
    # the plate exchanger: a pack of plates clamped between two thick ends
    for k in range(46):
        x = -0.62 + k * 0.024
        b.box((x, cy - 0.3, 0.45), (x + 0.012, cy + 0.3, 1.75), M["steel"])
        b.box((x + 0.012, cy - 0.29, 0.46), (x + 0.02, cy + 0.29, 1.74), M["hole"])
    for x in (-0.72, 0.5):
        b.box((x, cy - 0.36, 0.32), (x + 0.1, cy + 0.36, 1.88), M["pump"])
        for y in (cy - 0.33, cy + 0.33):
            for z in (0.42, 1.1, 1.78):
                b.tube((x - 0.06, y, z), (x + 0.16, y, z), 0.022, 0.022, M["steel"], 8)
    for y in (cy - 0.33, cy + 0.33):
        for z in (0.42, 1.78):
            F.rod(b, (-0.68, y, z), (0.56, y, z), 0.012, M["steel"], 6)
    # pipes to and from it: warm from the aisle down into the plates, cooled water back up. The two on a side rise apart
    ports = []
    for x, z, mat, turn, out in ((-0.67, 1.55, "hot", 0.62, 0.42), (-0.67, 0.65, "cold", 0.35, 0.82), (0.55, 1.55, "hot", 0.5, 0.42), (0.55, 0.65, "cold", 0.3, 0.82)):
        s_ = -1 if x < 0 else 1
        vx, y, col = x + s_ * out, cy - 0.12, M["pipe_" + mat]
        far = s_ * (1.35 if mat == "cold" else 1.78)
        top = 3.06 if mat == "cold" else 3.34
        F.path(b, [(x, y, z), (vx, y, z), (vx, y, top), (far, y, top), (far, y, 3.06), (far, 35.5, 3.06)], 0.085, col, 24, weld=True)
        F.path(b, [(vx, y, 2.96), (vx, y, top), (vx + (far - vx) * 0.92, y, top)], 0.118, M["clad"], 28)
        for zz in np.arange(3.0, top - 0.1, 0.17):
            b.tube((vx, y, zz), (vx, y, zz + 0.012), 0.1215, 0.1215, M["clad"], 28)
        flange(b, (x + s_ * 0.12, y, z), 0, 0.14, M["face2"])
        flange(b, (vx, y, 2.4), 2, 0.13, M["face2"])
        b.tube((vx, y, 2.5), (vx, y, 2.92), 0.0875, 0.0875, M["label"], 32)
        lettering("TCS SUPPLY" if mat == "cold" else "TCS RETURN", (vx, y - 0.0905, 2.66), 0.047, M["ink"], up=True)
        tail, tip = (2.83, 2.9) if mat == "cold" else (2.9, 2.83)
        b.add([(vx - 0.026, y - 0.0896, tail), (vx + 0.026, y - 0.0896, tail), (vx, y - 0.0896, tip)], [[0, 1, 2]], M["ink"])
        gauge(b, (vx, y - 0.13, z + 0.3), 0.085, turn)
        wheel_at = (vx, cy - 0.33, 2.08 if mat == "hot" else 1.82)
        b.tube((vx, y, wheel_at[2]), wheel_at, 0.02, 0.02, M["steel"], 8)
        for k in range(24):
            a0, a1 = tau * k / 24, tau * (k + 1) / 24
            b.tube((wheel_at[0] + cos(a0) * 0.12, wheel_at[1], wheel_at[2] + sin(a0) * 0.12), (wheel_at[0] + cos(a1) * 0.12, wheel_at[1], wheel_at[2] + sin(a1) * 0.12), 0.013, 0.013, M["wheel"], 8)
        for k in range(3):
            a = tau * k / 3
            F.rod(b, wheel_at, (wheel_at[0] + cos(a) * 0.12, wheel_at[1], wheel_at[2] + sin(a) * 0.12), 0.008, M["wheel"], 6)
        ports.append((vx, y))
    b.box((0.6, cy - 0.15, 1.3), (0.606, cy + 0.15, 1.56), M["steel"])
    lettering("HX-01", (0.6075, cy, 1.475), 0.075, M["ink"], face="+x")
    lettering("PN16  DN150", (0.6075, cy, 1.37), 0.036, M["ink"], face="+x")
    pump(b, (-1.85, cy - 0.1, 0.12))
    pump(b, (1.85, cy - 0.1, 0.12))
    # each pump's outlet joins the riser on its own side
    for x, (vx, y), z, mat in ((-1.85, ports[0], 1.42, "pipe_hot"), (1.85, ports[3], 1.3, "pipe_cold")):
        F.path(b, [(x, cy + 0.18, 1.12), (x, cy + 0.18, z), (vx, cy + 0.18, z), (vx, y, z)], 0.07, M[mat], 24, weld=True)
        flange(b, (x, cy + 0.18, z - 0.14), 2, 0.12, M["face2"])
    # expansion tank and control cabinet
    F.lathe(b, (2.9, cy + 0.6, 0.0), [(0.001, 0.35), (0.3, 0.45), (0.34, 0.6), (0.34, 1.6), (0.3, 1.75), (0.001, 1.85)], M["wheel"], 28)
    for a in (0.4, 2.5, 4.6):
        F.rod(b, (2.9 + 0.22 * cos(a), cy + 0.6 + 0.22 * sin(a), 0.0), (2.9 + 0.22 * cos(a), cy + 0.6 + 0.22 * sin(a), 0.5), 0.02, M["steel"], 6)
    b.box((-3.6, cy + 0.1, 0.0), (-2.7, cy + 0.9, 2.0), M["face2"])
    b.box((-3.45, cy + 0.08, 1.35), (-2.95, cy + 0.1, 1.68), M["lcd"])
    for k in range(5):
        b.box((-3.45 + k * 0.12, cy + 0.07, 1.14), (-3.39 + k * 0.12, cy + 0.1, 1.2), M[["led_g", "led_g", "led_a", "led_g", "led_b"][k]])


def back_wall(b, rng):
    M = F.M
    Y = 40.98
    b.box((-8.6, Y - 0.03, 0), (8.6, Y, 5.6), M["acoustic"])
    for x in np.arange(-8.4, 8.5, 1.2):
        b.box((x - 0.035, Y - 0.1, 0), (x + 0.035, Y - 0.03, 5.6), M["band"])
    for z in (0.12, 2.45, 4.35):
        b.box((-8.6, Y - 0.12, z), (8.6, Y - 0.03, z + 0.07), M["band"])
    for z, n in ((3.05, 9), (3.55, 6)):
        b.box((-8.5, Y - 0.42, z), (8.5, Y - 0.12, z + 0.015), M["steel"])
        for y in (Y - 0.42, Y - 0.135):
            b.box((-8.5, y, z), (8.5, y + 0.015, z + 0.09), M["steel"])
        for k in range(n):
            xs_ = np.linspace(-8.4, 8.4, 60)
            F.path(b, [(float(x), Y - 0.39 + k * 0.028 + 0.008 * float(np.sin(x * 2.1 + k)), z + 0.035) for x in xs_], 0.012, M["hose" if k % 4 else "tray"], 5)
    for z, r in ((4.0, 0.14), (4.62, 0.2), (0.45, 0.09)):
        F.path(b, [(-8.5, Y - 0.5, z), (8.5, Y - 0.5, z)], r, M["clad"], 20)
        for x in np.arange(-8.2, 8.4, 0.9):
            b.tube((x, Y - 0.5, z), (x + 0.04, Y - 0.5, z), r + 0.008, r + 0.008, M["band"], 20)
    # switch cabinets with their lamps and labels
    for x0 in (-7.6, -6.6, -5.6, 4.9, 5.9):
        b.box((x0, Y - 0.55, 0.12), (x0 + 0.92, Y - 0.1, 2.25), M["face2"])
        b.box((x0 + 0.06, Y - 0.57, 0.2), (x0 + 0.86, Y - 0.55, 2.16), M["panel"])
        b.box((x0 + 0.7, Y - 0.6, 1.05), (x0 + 0.76, Y - 0.57, 1.25), M["rack"])
        b.box((x0 + 0.2, Y - 0.585, 1.72), (x0 + 0.66, Y - 0.57, 1.98), M["lcd" if int(x0 * 10) % 3 == 0 else "band"])
        for k in range(4):
            b.box((x0 + 0.18 + k * 0.14, Y - 0.585, 1.56), (x0 + 0.24 + k * 0.14, Y - 0.57, 1.62), M[["led_g", "led_g", "led_a", "led_b"][(k + int(abs(x0))) % 4]])
        b.box((x0 + 0.14, Y - 0.575, 0.55), (x0 + 0.74, Y - 0.57, 0.74), M["warn"])
    # a double door with its windows and the sign over it
    for x0 in (2.45, 3.45):
        b.box((x0, Y - 0.12, 0), (x0 + 0.96, Y - 0.05, 2.3), M["face2"])
        b.box((x0 + 0.22, Y - 0.135, 1.35), (x0 + 0.74, Y - 0.12, 1.95), M["band"])
        b.box((x0 + 0.1, Y - 0.17, 1.02), (x0 + 0.86, Y - 0.12, 1.07), M["handle"])
    b.box((3.0, Y - 0.14, 2.55), (3.9, Y - 0.1, 2.86), M["exit"])
    # floor: a painted safety line round the unit, a drain channel
    cy = 37.4
    for a_, c_ in (((-2.95, cy - 1.75), (2.95, cy - 1.67)), ((-2.95, cy + 1.95), (2.95, cy + 2.03)), ((-2.95, cy - 1.67), (-2.87, cy + 1.95)), ((2.87, cy - 1.67), (2.95, cy + 1.95))):
        b.box((a_[0], a_[1], 0.0), (c_[0], c_[1], 0.006), M["warn"])
    for x in np.arange(-2.4, 2.4, 0.09):
        b.box((x, cy - 1.45, 0.0), (x + 0.045, cy - 1.3, 0.01), M["band"])
    # clad risers from the unit up to the ceiling
    for x in (-1.22, 1.1):
        F.path(b, [(x, 37.28, 3.06), (x, 37.28, 5.5)], 0.13, M["clad"], 24)
        for z in np.arange(3.3, 5.4, 0.55):
            b.tube((x, 37.28, z), (x, 37.28, z + 0.04), 0.137, 0.137, M["band"], 24)


def row_ends(b):
    """the end of each row, seen from the door: its name, a status screen, a stop button, cabling behind a mesh"""
    M = F.M
    y = 2.66
    for x0, x1, tag in ((-2.1, -0.95, "A07"), (0.95, 2.1, "B07"), (-4.5, -3.35, "C07"), (3.35, 4.5, "D07")):
        cx = (x0 + x1) / 2
        b.box((x0, y, 0.0), (x1, y + 0.04, 2.34), M["endcap"])
        for (ax, az), (bx, bz) in (((x0, 0.0), (x0 + 0.05, 2.34)), ((x1 - 0.05, 0.0), (x1, 2.34)), ((x0, 2.28), (x1, 2.34)), ((x0, 0.0), (x1, 0.12))):
            b.box((ax, y - 0.016, az), (bx, y, bz), M["band"])
        b.box((x0 + 0.13, y - 0.006, 0.26), (x1 - 0.13, y, 1.28), M["hole"])
        for k in range(15):
            xx = x0 + 0.19 + k * (x1 - x0 - 0.38) / 14
            F.path(b, [(xx, y - 0.009, 0.27), (xx + 0.025 * sin(k * 1.7), y - 0.012, 0.72), (xx - 0.018 * cos(k), y - 0.009, 1.27)], 0.0065, M[("hose", "hose", "pipe_cold", "tray")[k % 4]], 5)
        b.add([(x0 + 0.13, y - 0.024, 0.26), (x1 - 0.13, y - 0.024, 0.26), (x1 - 0.13, y - 0.024, 1.28), (x0 + 0.13, y - 0.024, 1.28)], [[0, 1, 2, 3]], M["door_end"])
        for (ax, az), (bx, bz) in (((x0 + 0.11, 0.24), (x1 - 0.11, 0.27)), ((x0 + 0.11, 1.27), (x1 - 0.11, 1.3)), ((x0 + 0.11, 0.24), (x0 + 0.14, 1.3)), ((x1 - 0.14, 0.24), (x1 - 0.11, 1.3))):
            b.box((ax, y - 0.032, az), (bx, y - 0.02, bz), M["handle"])
        b.box((cx - 0.25, y - 0.012, 1.86), (cx + 0.25, y, 2.13), M["label"])
        lettering(tag, (cx, y - 0.0135, 1.995), 0.17, M["ink"])
        b.box((cx - 0.22, y - 0.028, 1.44), (cx + 0.14, y, 1.74), M["rack"])
        b.box((cx - 0.2, y - 0.03, 1.46), (cx + 0.12, y - 0.028, 1.72), M["lcd"])
        for j, line in enumerate(("24.6 °C", "ΔT 11.2 K", "FLOW OK")):
            lettering(line, (cx - 0.04, y - 0.0315, 1.675 - j * 0.075), 0.045, M["ink"])
        b.tube((x1 - 0.17, y, 1.52), (x1 - 0.17, y - 0.022, 1.52), 0.055, 0.055, M["warn"], 24)
        b.tube((x1 - 0.17, y - 0.022, 1.52), (x1 - 0.17, y - 0.05, 1.52), 0.028, 0.034, M["wheel"], 24)
        for j, col in enumerate(("led_g", "led_g", "led_a", "led_b")):
            b.box((cx - 0.17 + j * 0.07, y - 0.022, 1.39), (cx - 0.14 + j * 0.07, y - 0.012, 1.41), M[col])
        for k, xx in enumerate(np.arange(x0, x1 - 0.01, (x1 - x0) / 10)):
            b.box((xx, y - 0.16, 0.002), (xx + (x1 - x0) / 10, y - 0.04, 0.006), M["warn" if k % 2 else "band"])


def ibc(b, x, y):
    """a thousand litres of treatment chemical in its cage"""
    M = F.M
    b.box((x - 0.6, y - 0.5, 0.0), (x + 0.6, y + 0.5, 0.14), M["wood"])
    b.box((x - 0.55, y - 0.45, 0.16), (x + 0.55, y + 0.45, 1.1), M["hdpe"], taper=0.015)
    for zz in (0.17, 0.48, 0.8, 1.13):
        corners = [(x - 0.58, y - 0.48), (x + 0.58, y - 0.48), (x + 0.58, y + 0.48), (x - 0.58, y + 0.48), (x - 0.58, y - 0.48)]
        for (ax, ay), (bx, by) in zip(corners, corners[1:]):
            F.rod(b, (ax, ay, zz), (bx, by, zz), 0.012, M["galv"], 6)
    for u in np.linspace(-0.58, 0.58, 7):
        for v in (-0.48, 0.48):
            F.rod(b, (x + u, y + v, 0.14), (x + u, y + v, 1.13), 0.009, M["galv"], 5)
    for v in np.linspace(-0.48, 0.48, 6)[1:-1]:
        for u in (-0.58, 0.58):
            F.rod(b, (x + u, y + v, 0.14), (x + u, y + v, 1.13), 0.009, M["galv"], 5)
    b.tube((x, y, 1.09), (x, y, 1.19), 0.09, 0.09, M["dark"], 16)
    b.box((x - 0.15, y - 0.497, 0.52), (x + 0.15, y - 0.49, 0.78), M["label"])
    b.add([(x - 0.07, y - 0.4985, 0.65), (x, y - 0.4985, 0.58), (x + 0.07, y - 0.4985, 0.65), (x, y - 0.4985, 0.72)], [[0, 1, 2, 3]], M["warn"])


def dosing(b, x, y):
    """the dosing skid that treats the circulating water"""
    M = F.M
    b.box((x - 0.8, y - 0.5, 0.0), (x + 0.8, y + 0.5, 0.1), M["saddle"])
    for dx in (-0.45, 0.05):
        F.lathe(b, (x + dx, y + 0.1, 0.1), [(0.001, 0), (0.22, 0.02), (0.22, 0.78), (0.12, 0.86), (0.06, 0.92), (0.001, 0.93)], M["hdpe"], 24)
        F.path(b, [(x + dx, y + 0.1, 1.03), (x + dx, y - 0.24, 1.03), (x + 0.5, y - 0.24, 1.03), (x + 0.5, y - 0.24, 0.72)], 0.018, M["galv"], 8)
    b.box((x + 0.36, y - 0.32, 0.1), (x + 0.68, y + 0.12, 0.72), M["white"])
    for k, col in enumerate(("led_g", "led_a")):
        b.box((x + 0.42 + k * 0.08, y - 0.325, 0.6), (x + 0.46 + k * 0.08, y - 0.32, 0.63), M[col])
    F.path(b, [(x + 0.5, y + 0.12, 0.4), (x + 0.5, y + 0.4, 0.4), (x - 1.5, y + 0.4, 0.4), (x - 1.5, y + 0.4, 0.05)], 0.018, M["y_dark"], 8)


def pipe_bridge(b):
    """the services that run along the wall on a steel bridge"""
    M = F.M
    X = YARD
    for x in np.arange(X - 21.0, X + 22.0, 6.0):
        for y in (10.5, 12.3):
            b.box((x - 0.09, y - 0.09, 0.0), (x + 0.09, y + 0.09, 4.75), M["frame"])
            b.box((x - 0.22, y - 0.22, 0.0), (x + 0.22, y + 0.22, 0.14), M["saddle"])
        b.box((x - 0.07, 10.4, 4.55), (x + 0.07, 12.4, 4.73), M["frame"])
        F.rod(b, (x, 10.5, 3.7), (x, 11.4, 4.55), 0.035, M["frame"], 6)
        F.rod(b, (x, 12.3, 3.7), (x, 11.4, 4.55), 0.035, M["frame"], 6)
    for x in (X - 22.0, X + 23.0):
        pass
    for y, r, mat in ((10.75, 0.2, "clad"), (11.25, 0.14, "y_green"), (11.66, 0.11, "y_red")):
        F.path(b, [(X - 22.0, y, 4.73 + r), (X + 22.0, y, 4.73 + r), (X + 22.0, 13.6, 4.73 + r)], r, M[mat], 24, weld=True)
        for x in np.arange(X - 19.6, X + 22.0, 3.1):
            b.tube((x, y, 4.73 + r), (x + 0.07, y, 4.73 + r), r + 0.012, r + 0.012, M["band"], 24)
    b.box((X - 22.0, 11.95, 4.75), (X + 22.0, 12.3, 4.77), M["galv"])
    for yy in (11.95, 12.29):
        b.box((X - 22.0, yy, 4.77), (X + 22.0, yy + 0.012, 4.86), M["galv"])
    for k in range(6):
        xs_ = np.linspace(X - 22.0, X + 22.0, 90)
        F.path(b, [(float(x), 11.99 + k * 0.052 + 0.01 * float(np.sin(x * 1.9 + k)), 4.785 + 0.006 * (k % 2)) for x in xs_], 0.016, M["hose"], 5)


def far_campus(b, meshes, rng):
    """more halls of the same campus running off to the east and north, so that the yard is one corner of something large"""
    M = F.M
    X = YARD
    for y0, x0, x1 in ((-8.0, X + 58, X + 226), (56.0, X + 44, X + 240), (118.0, X - 40, X + 190), (180.0, X + 20, X + 260)):
        y1, H = y0 + 34.0, 11.5
        b.box((x0, y0, 0), (x1, y1, H), M["wall"])
        b.box((x0, y0, H), (x1, y1, H + 0.1), M["roof"])
        for a, c in (((x0 - 0.25, y0 - 0.25), (x1 + 0.25, y0 + 0.15)), ((x0 - 0.25, y1 - 0.15), (x1 + 0.25, y1 + 0.25)), ((x0 - 0.25, y0 + 0.15), (x0 + 0.15, y1 - 0.15)), ((x1 - 0.15, y0 + 0.15), (x1 + 0.25, y1 - 0.15))):
            b.box((a[0], a[1], H), (c[0], c[1], H + 0.9), M["wall"])
            b.box((a[0] - 0.05, a[1] - 0.05, H + 0.9), (c[0] + 0.05, c[1] + 0.05, H + 1.02), M["coping"])
        for x in np.arange(x0 + 1.5, x1 - 7.0, 8.8):
            b.box((x, y0 - 0.06, 2.0), (x + 6.4, y0 + 0.02, 7.2), M["fill"])
            for j in range(11):
                z = 2.05 + j * 0.47
                b.add([(x, y0 - 0.28, z), (x + 6.4, y0 - 0.28, z), (x + 6.4, y0 - 0.06, z + 0.3), (x, y0 - 0.06, z + 0.3)], [[0, 1, 2, 3]], M["louvre"])
            b.box((x - 0.5, y0 - 0.3, 0), (x - 0.1, y0, H), M["wall"])
        for x in np.arange(x0 + 8, x1 - 6, 13.4):
            for y in (y0 + 9, y0 + 25):
                put(meshes["dry"], "dry", (x, y, H + 0.65), (0, 0, 0))
    for x, y, i in ((X + 70, -14, 0), (X + 93, -14.4, 1), (X + 130, -13.8, 0), (X + 66, 49, 1), (X + 101, 48.6, 0), (X + 150, 111, 1)):
        put(meshes["cars"][i], "car", (x, y, 0.0), (0, 0, rng.uniform(-0.05, 0.05)))
    for x in np.arange(X + 58, X + 230, 24.0):
        put(meshes["pole"], "pole", (x, -17.0, 0), (0, 0, pi / 2))
    for x, y in ((X + 250, 20), (X + 250, 44), (X - 62, 130), (X - 62, 154)):
        put(meshes["tank"], "tank", (x, y, 0))


def people(meshes):
    put(meshes[3], "person", (-0.08, float(ROW_Y[14]) + 0.04, 0), (0, 0, 0.06))
    for x, y, yaw, i in ((-3.2, 36.85, pi / 2 + 0.2, 3), (3.35, 38.6, 3.7, 0), (-6.6, 33.0, 1.3, 1), (-7.0, 20.0, 1.0, 2)):
        put(meshes[i], "person", (x, y, 0), (0, 0, yaw))


def flowmeter(b, at, turn):
    """a flanged meter in a pipe that runs along x, its head turned to face -y with a dial and a reading"""
    M = F.M
    x, y, z = at
    for s in (-1, 1):
        flange(b, (x + s * 0.24, y, z), 0, 0.27, M["face2"], 10, 0.05)
    b.tube((x - 0.22, y, z), (x + 0.22, y, z), 0.21, 0.21, M["pump"], 32)
    b.tube((x - 0.12, y, z), (x + 0.12, y, z), 0.235, 0.235, M["pump"], 32)
    b.tube((x, y, z + 0.2), (x, y, z + 0.42), 0.055, 0.055, M["face2"], 16)
    b.tube((x, y + 0.08, z + 0.62), (x, y - 0.1, z + 0.62), 0.22, 0.22, M["face2"], 36)
    gauge(b, (x, y - 0.105, z + 0.62), 0.19, turn)
    b.box((x - 0.085, y - 0.128, z + 0.525), (x + 0.085, y - 0.12, z + 0.578), M["ink"])
    for k in range(6):
        b.box((x - 0.075 + k * 0.026, y - 0.1295, z + 0.535), (x - 0.056 + k * 0.026, y - 0.128, z + 0.568), M["needle" if k == 5 else "dial"])


def wet_slab():
    """concrete under a wet tower: dark where it drips, standing water in the hollows, joints, white scale"""
    m = Net("wet-slab")
    pos = m.n("NewGeometry").outputs["Position"]
    px, py, pz = m.xyz(pos)
    big, mid, fine = m.noise(0.12, pos, 6, 0.6, 0.8), m.noise(0.9, pos, 7, 0.68), m.noise(16.0, pos, 4, 0.6)
    damp = m.span(m.math("ADD", big, m.math("MULTIPLY", mid, 0.22)), 0.55, 0.64, 0.0, 1.0)
    pool = m.span(m.math("ADD", big, m.math("MULTIPLY", mid, 0.16)), 0.66, 0.675, 0.0, 1.0)
    joint = m.math("MAXIMUM", m.span(m.math("PINGPONG", px, 1.6), 0.006, 0.018, 1.0, 0.0), m.span(m.math("PINGPONG", py, 1.6), 0.006, 0.018, 1.0, 0.0))
    c = m.mix(m.span(mid, 0.35, 0.65), srgb("#b4aa96"), srgb("#978c79"))
    c = m.mix(m.span(fine, 0.56, 0.7, 0.0, 0.5), c, srgb("#6e6454"))
    c = m.mix(damp, c, srgb("#5a5143"))
    c = m.mix(m.math("MULTIPLY", pool, 0.7), c, srgb("#2c2721"))
    c = m.mix(m.math("MULTIPLY", joint, 0.75), c, srgb("#35302a"))
    rough = m.math("MULTIPLY", m.math("SUBTRACT", 0.85, m.math("MULTIPLY", damp, 0.45)), m.math("SUBTRACT", 1.0, m.math("MULTIPLY", pool, 0.96)))
    h = m.math("MULTIPLY", m.math("SUBTRACT", fine, m.math("MULTIPLY", joint, 2.0)), m.math("SUBTRACT", 1.0, pool))
    return m.done(c, rough, m.bump(h, 0.006, 0.8), 0.5)


def joints(b, p, q, r, every=4.2, mat=None):
    """flanged joints and concrete saddles along a straight run of pipe"""
    M = F.M
    p, q = np.array(p, float), np.array(q, float)
    L = np.linalg.norm(q - p)
    axis = int(np.argmax(np.abs(q - p)))
    for t in np.arange(every * 0.6, L - every * 0.4, every):
        at = p + (q - p) * t / L
        flange(b, tuple(at), axis, r * 1.28, mat or M["flange"], 10, 0.06)
        if axis != 2 and at[2] < 1.3:
            off = p + (q - p) * min(L, t + every * 0.42) / L
            half = np.array([r * 0.8, r * 0.8, 0.0]); half[axis] = 0.16
            b.box(tuple(off - half - [0, 0, off[2]]), tuple(off + half - [0, 0, r * 0.7]), M["saddle"])


def yard(meshes, rng):
    """outside: a wall of the hall, two cells of a cooling tower, the water main in and the drain out, each metered"""
    M = F.M
    X = YARD
    b = Build()
    b.box((X - 22, -18, -0.2), (X + 26, 14, 0.0), M["gravel"])
    b.box((X - 5.0, -3.6, 0.0), (X + 21.4, 13.6, 0.02), M["wet"])
    b.box((X - 12.5, -10.8, 0.0), (X + 7.5, -4.6, 0.016), M["wet"])
    for x in np.arange(X - 5.0, X + 21.4, 0.9):
        b.box((x, -4.05, 0.0), (x + 0.75, -3.75, 0.05), M["yline"])
    for x, y in [(X - 9.2, -3.9), (X - 7.0, -3.9), (X - 4.9, -10.9), (X + 8.0, -10.9), (X + 8.0, -4.4), (X - 12.9, -4.4), (X + 21.9, -3.6), (X + 21.9, 4.0)]:
        b.tube((x, y, 0), (x, y, 1.05), 0.07, 0.07, M["yellow"], 14)
        b.ball((x, y, 1.05), 0.07, M["yellow"], 10)
    b.box((X - 15.2, 12.6, 0.0), (X - 11.6, 13.6, 2.2), M["white"])
    for x in (X - 14.9, X - 13.1):
        b.box((x, 12.56, 0.15), (x + 1.55, 12.6, 2.05), M["galv"])
        b.box((x + 1.3, 12.52, 1.0), (x + 1.4, 12.56, 1.25), M["dark"])
        b.box((x + 0.3, 12.54, 1.55), (x + 1.0, 12.56, 1.85), M["yellow"])
    b.box((X - 22, 13.6, 0), (X + 26, 15.0, 9.5), M["wall"])
    b.box((X - 22.3, 13.3, 9.5), (X + 26.3, 15.3, 9.9), M["coping"])
    for x in np.arange(X - 19, X + 24, 7.6):
        b.box((x, 13.45, 0.9), (x + 4.6, 13.62, 4.6), M["fill"])
        for j in range(13):
            z = 0.95 + j * 0.28
            b.add([(x, 13.32, z), (x + 4.6, 13.32, z), (x + 4.6, 13.55, z + 0.2), (x, 13.55, z + 0.2)], [[0, 1, 2, 3]], M["louvre"])
    for cx in (X + 3.0, X + 13.4):
        put(meshes["tower"], "tower", (cx, 4.0, 0.0))
    # warm water up to the towers, cooled water back to the hall
    for cx in (X + 3.0, X + 13.4):
        F.path(b, [(cx - 3.0, 13.6, 3.4), (cx - 3.0, 9.6, 3.4), (cx - 3.0, 9.6, 6.6), (cx - 3.0, 6.6, 6.6)], 0.28, M["y_red"], 28, weld=True)
        flange(b, (cx - 3.0, 11.0, 3.4), 1, 0.4, M["flange"], 12, 0.08)
        F.path(b, [(cx + 2.4, -0.9, 0.62), (cx + 2.4, -2.4, 0.62), (cx - 6.6, -2.4, 0.62), (cx - 6.6, 13.6, 0.62)], 0.3, M["y_blue"], 28, weld=True)
        joints(b, (cx + 1.8, -2.4, 0.62), (cx - 6.0, -2.4, 0.62), 0.3, 3.4, mat=M["y_blue"])
        joints(b, (cx - 6.6, -1.6, 0.62), (cx - 6.6, 13.0, 0.62), 0.3, mat=M["y_blue"])
    b.box((X - 9.0, 0.2, 0.0), (X - 5.2, 3.0, 0.1), M["pad"])
    for k, x in enumerate((X - 8.0, X - 6.2)):
        pump(b, (x, 1.2 + k * 0.1, 0.1))
        yy = 1.2 + k * 0.1
        F.path(b, [(x, yy + 0.28, 1.08), (x, yy + 0.28, 2.2 + k * 0.45), (x, 13.6, 2.2 + k * 0.45)], 0.11, M["y_blue"], 20, weld=True)
        F.path(b, [(x, yy + 0.5, 0.52), (x, yy + 1.35, 0.52), (x, yy + 1.35, 0.0)], 0.14, M["y_dark"], 20, weld=True)
        flange(b, (x, 13.52, 2.2 + k * 0.45), 1, 0.24, M["flange"], 10, 0.08)
    for z in (5.3, 5.55, 7.9):
        F.path(b, [(X - 22, 13.5, z), (X + 26, 13.5, z)], 0.04 if z < 7 else 0.09, M["galv"], 10)
    for x in np.arange(X - 20, X + 25, 8.8):
        b.box((x, 13.4, 5.1), (x + 0.6, 13.6, 5.75), M["galv"])
        F.path(b, [(x + 0.3, 13.48, 5.1), (x + 0.3, 13.48, 0.2)], 0.028, M["galv"], 6)
    for x in (X - 11.2, X + 8.6, X + 20.4):
        F.path(b, [(x, 13.35, 9.5), (x, 13.35, 0.1)], 0.1, M["galv"], 12)
        for z in (1.2, 4.0, 7.0):
            b.box((x - 0.16, 13.3, z), (x + 0.16, 13.6, z + 0.07), M["dark"])
    for x in (X - 9.6, X + 18.6):
        b.box((x, 13.52, 2.1), (x + 0.85, 13.6, 2.95), M["yellow"])
        b.add([(x + 0.16, 13.515, 2.32), (x + 0.69, 13.515, 2.32), (x + 0.425, 13.515, 2.8)], [[0, 1, 2]], M["dark"])
    # the water main: in from the street, through its meter, to the tower basin
    y_in = -6.0
    F.path(b, [(X - 22, y_in, 0.75), (X - 1.6, y_in, 0.75), (X - 1.6, 3.0, 0.75)], 0.19, M["y_green"], 32, weld=True)
    joints(b, (X - 22, y_in, 0.75), (X - 11.0, y_in, 0.75), 0.19, 3.8, mat=M["y_green"])
    joints(b, (X - 1.6, y_in + 0.8, 0.75), (X - 1.6, 2.6, 0.75), 0.19, 2.8, mat=M["y_green"])
    for x0_ in (X - 4.4, X - 14.6):
        b.box((x0_ - 0.18, y_in - 0.2, 0.0), (x0_ + 0.18, y_in + 0.2, 0.56), M["saddle"])
    flowmeter(b, (X - 8.0, y_in, 0.75), 0.68)
    for x0 in (X - 12.4, X - 6.1):
        b.tube((x0, y_in, 0.75), (x0 + 0.42, y_in, 0.75), 0.1925, 0.1925, M["white"], 32)
        b.add([(x0 + 0.1, y_in - 0.195, 0.69), (x0 + 0.1, y_in - 0.195, 0.81), (x0 + 0.33, y_in - 0.195, 0.75)], [[0, 1, 2]], M["dark"])
    # the drain: what is let out of the basin, through its own meter, down a grating
    y_out = -9.4
    F.path(b, [(X + 6.0, -0.9, 0.55), (X + 6.0, y_out, 0.55), (X - 3.4, y_out, 0.55), (X - 3.4, y_out, 0.05)], 0.13, M["y_dark"], 24, weld=True)
    joints(b, (X + 6.0, -1.6, 0.55), (X + 6.0, y_out + 0.6, 0.55), 0.13, 3.0, mat=M["y_dark"])
    joints(b, (X - 3.0, y_out, 0.55), (X + 0.4, y_out, 0.55), 0.13, 2.4, mat=M["y_dark"])
    flowmeter(b, (X + 1.2, y_out, 0.55), 0.16)
    for x in np.arange(X - 4.2, X - 2.5, 0.12):
        b.box((x, y_out - 0.7, 0.0), (x + 0.05, y_out + 0.7, 0.03), M["dark"])
    b.box((X - 4.3, y_out - 0.8, -0.01), (X - 2.45, y_out + 0.8, 0.005), M["fill"])
    for x in (X - 18, X - 13, X - 5.4, X + 3.4):
        for y, z in ((y_in, 0.75), (y_out, 0.55)):
            if y == y_in and x > X - 4 or y == y_out and x < X - 3:
                continue
            b.box((x - 0.12, y - 0.22, 0), (x + 0.12, y + 0.22, z - 0.18), M["pad"])
    gate_valve(b, (X - 9.9, y_in, 0.75), 0, 0.19, M["y_green"])
    gate_valve(b, (X + 3.0, y_out, 0.55), 0, 0.13, M["y_dark"])
    lettering("FM-01", (X - 8.0, y_in - 0.245, 0.75), 0.07, M["label"])
    lettering("FM-02", (X + 1.2, y_out - 0.245, 0.55), 0.07, M["label"])
    # a toolbox and a coil of hose where the reading is being taken
    b.box((X - 6.35, -4.55, 0.02), (X - 5.8, -4.25, 0.28), M["wheel"])
    b.box((X - 6.3, -4.5, 0.28), (X - 5.85, -4.3, 0.31), M["rack"])
    F.rod(b, (X - 6.2, -4.4, 0.36), (X - 5.95, -4.4, 0.36), 0.016, M["steel"], 8)
    for k in range(4):
        rr = 0.42 - k * 0.012
        for j in range(32):
            t0_, t1_ = tau * j / 32, tau * (j + 1) / 32
            b.tube((X - 12.4 + rr * cos(t0_), -4.4 + rr * sin(t0_), 0.04 + k * 0.042), (X - 12.4 + rr * cos(t1_), -4.4 + rr * sin(t1_), 0.04 + k * 0.042), 0.022, 0.022, M["hose"], 8)
    # fence, lamps, people, things on the ground
    F.fence_run(b, (X - 22, -17.8), (X + 26, -17.8))
    F.fence_run(b, (X + 26, -17.8), (X + 26, 13.4))
    F.fence_run(b, (X - 22, -17.8), (X - 22, 13.4))
    for x, y, i, yaw in ((X - 4.3, -3.5, 1, -0.25), (X + 2.7, -7.9, 4, -2.28), (X + 17.6, -4.4, 2, 0.1)):
        put(meshes["people"][i], "person", (x, y, 0), (0, 0, yaw))
    n_ = 900
    edge = np.concatenate([np.stack([rng.uniform(X - 22, X + 26, n_), -17.4 + rng.normal(0, 0.25, n_), np.zeros(n_)], 1),
                           np.stack([X - 21.6 + rng.normal(0, 0.3, n_ // 2), rng.uniform(-17, 12, n_ // 2), np.zeros(n_ // 2)], 1),
                           np.stack([rng.uniform(X - 21, X - 6, n_ // 2), 12.9 + rng.normal(0, 0.2, n_ // 2), np.zeros(n_ // 2)], 1)])
    F.scatter([F.grass_tuft(i) for i in range(1, 4)], edge, lambda r: r.uniform(0.25, 0.75), rng, 0.1, "tuft")
    pipe_bridge(b)
    for x, y in ((X + 19.6, -3.0), (X + 20.95, -3.0), (X + 19.6, -4.25)):
        ibc(b, x, y)
    dosing(b, X + 20.0, 2.6)
    far_campus(b, meshes, rng)
    for x, y, i in ((X - 14, 8.0, 0), (X - 16, 2.0, 0), (X + 22.5, 7.5, 3)):
        put(meshes["clutter"][i], "clutter", (x, y, 0.0), (0, 0, rng.uniform(0, tau)))
    for x in (X - 18, X + 22):
        put(meshes["pole"], "pole", (x, -15.0, 0), (0, 0, pi / 2))
    put(F.car("paint_white"), "car", (X + 13.0, -13.6, 0.0), (0, 0, 0.14))
    put(F.car("paint_silver", "sedan"), "car", (X - 17.0, -13.0, 0.0), (0, 0, pi / 2 - 0.1))
    stones = np.stack([rng.uniform(X - 13, X + 9, 2600), rng.uniform(-14.0, -10.9, 2600), np.zeros(2600)], 1)
    F.scatter([F.boulder(i, 1) for i in range(21, 25)], stones, lambda r: r.uniform(0.012, 0.045), rng, 0.5, "pebble", 0.2)
    put(b.mesh("yard", ()), "yard")

    def height(Xa, Ya):
        d = np.maximum(np.maximum(np.abs(Xa - X - 2) - 26, np.abs(Ya + 2) - 18), 0)
        d = np.minimum(d, np.maximum(np.maximum(np.abs(Xa - X - 110) - 160, np.abs(Ya - 103) - 122), 0))
        free = smoothstep(0, 40, d)
        inside = np.maximum(np.abs(Xa) - 12, np.abs(Ya - 19) - 25)
        z = ((fbm(Xa / 160, Ya / 160, 5, 3) - 0.5) * 8 + (fbm(Xa / 30, Ya / 30, 4, 9) - 0.5) * 1.5) * free - 0.06
        return np.where(inside < 0, -1.0, z) + smoothstep(2500, 4500, np.hypot(Xa, Ya)) * 6

    def axis(lo, a, b_, hi, fine, coarse):
        return np.unique(np.concatenate([np.arange(lo, a, coarse), np.arange(a, b_, fine), np.arange(b_, hi + coarse, coarse)]))

    land.floor(axis(-3600, X - 150, X + 150, 3600, 1.4, 22.0), axis(-2600, -150, 150, 3400, 1.4, 22.0), height,
               lambda Xa, Ya: (np.zeros_like(Xa), 1 - smoothstep(10, 34, np.minimum(np.maximum(np.abs(Xa - X - 2) - 26, np.abs(Ya + 2) - 18), np.maximum(np.abs(Xa - X - 110) - 160, np.abs(Ya - 103) - 122))), smoothstep(0.52, 0.66, fbm(Xa / 90, Ya / 90, 5, 81))), land.floor_mat("yard-floor"))
    land.ranges([(1700, 3150, 900, 380, -32, 320), (-900, 5200, 1800, 760, 6, 700), (3600, 4200, 1300, 700, -46, 560), (-3200, 3000, 1100, 520, 40, 420)], dx=24.0, seed=15)
    seeds = [F.creosote(i) for i in range(1, 4)] + [F.brittlebush(i) for i in range(1, 3)]

    def draw(n):
        x, y = rng.uniform(X - 180, X + 180, n), rng.uniform(-160, 200, n)
        d = np.maximum(np.abs(x - X - 2) - 30, np.abs(y + 2) - 22)
        keep = (d > 0) & ~((np.abs(x) < 14) & (y > -10) & (y < 48)) & ~((x > X - 48) & (x < X + 268) & (y > -22) & (y < 222))
        return np.stack([x[keep], y[keep], height(x[keep], y[keep])], 1)

    F.scatter(seeds, draw(2600), lambda r: r.uniform(0.7, 1.6), rng, 0.05, "bush")
    F.scatter([F.saguaro(i) for i in range(2, 5)], draw(60), lambda r: r.uniform(0.8, 1.15), rng, 0.02, "saguaro", 0.1)
    F.scatter([F.boulder(i) for i in range(1, 5)], draw(700), lambda r: min(2.2, 0.12 / r.random() ** 0.7), rng, 0.3, "rock", 0.25)


def lights():
    for x in (-0.78, 0.78):
        for y in np.arange(2.8, 32.0, 2.48):
            l = bpy.data.lights.new("aisle", "AREA")
            l.shape, l.size, l.size_y = "RECTANGLE", 0.08, 2.0
            l.energy, l.color = 9.0, (0.93, 0.97, 1.0)
            o = bpy.data.objects.new("aisle", l)
            o.location = (x, y + 1.0, 2.27)
            o.rotation_euler = (0, radians(24 if x > 0 else -24), 0)
            bpy.context.scene.collection.objects.link(o)
    def spot(at, to, energy, color, size=0.25, angle=62, blend=0.7):
        l = bpy.data.lights.new("spot", "SPOT")
        l.energy, l.color, l.spot_size, l.spot_blend, l.shadow_soft_size = energy, color, radians(angle), blend, size
        o = bpy.data.objects.new("spot", l)
        o.location = at
        o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(o)

    spot((-3.4, 34.4, 4.4), (-0.3, 37.4, 0.9), 520, (1.0, 0.82, 0.62))
    spot((3.2, 39.8, 4.6), (0.2, 37.2, 1.0), 520, (0.5, 0.72, 1.0), 0.15, 70)
    spot((0.4, 36.0, 4.8), (0.0, 37.6, 0.6), 160, (1.0, 0.97, 0.93), 0.3, 80)
    for x in (-6.6, -4.4, 4.6):
        spot((x, 39.4, 4.6), (x + 0.2, 40.9, 1.6), 170, (0.85, 0.9, 1.0), 0.2, 85)
    for x in (0.0, -2.75, 2.75, -6.0, 6.0):
        for y in np.arange(3.0, 34.0, 6.0):
            l = bpy.data.lights.new("area", "AREA")
            l.shape, l.size, l.size_y = "RECTANGLE", 0.5, 3.6
            l.energy = 34 if abs(x) < 4 else 22
            l.color = (1.0, 0.95, 0.88)
            o = bpy.data.objects.new("area", l)
            o.location = (x, y + 0.6, 4.45)
            bpy.context.scene.collection.objects.link(o)
    l = bpy.data.lights.new("under", "AREA")
    l.shape, l.size, l.size_y, l.energy, l.color = "RECTANGLE", 4.4, 0.06, 14.0, (0.2, 0.5, 1.0)
    o = bpy.data.objects.new("under", l)
    o.location = (0.0, 36.14, 0.1)
    o.rotation_euler = (radians(70), 0, 0)
    bpy.context.scene.collection.objects.link(o)


def build():
    F.materials()
    hall_materials()
    M = F.M
    M["wet"] = wet_slab()
    M["saddle"] = weathered("saddle", "#a4987f", rough=0.88, dusting=0.45, grime=0.75, streak=0.6, scale=1.6, bev=0.018)
    M["yline"] = weathered("line-yellow", "#d2a12a", rough=0.7, dusting=0.45)
    rng = np.random.default_rng(29)
    meshes = dict(
        tower=F.tower_cell(), pole=F.light_pole(), dry=F.dry_cooler(), tank=F.tank(8.0, 10.0),
        cars=[F.car("paint_white"), F.car("paint_silver", "sedan")],
        clutter=[F.clutter(i) for i in range(6)],
        people=[F.person("vest_orange", 0.0), F.person("vest_yellow", 0.8), F.person("vest_orange", -0.7), F.person("vest_yellow", 0.0, 0.85), F.person("vest_yellow", 0.0, hold=True)],
    )
    rows(rng)
    b = Build()
    drawn_tray(b, float(ROW_Y[14]))
    shell(b)
    overhead(b, rng)
    exchanger_unit(b)
    back_wall(b, rng)
    row_ends(b)
    works = b.mesh("hall", ())
    smooth_all(works)
    works.set_sharp_from_angle(angle=radians(36))
    put(works, "hall")
    people(meshes["people"])
    lights()
    yard(meshes, rng)
    haze((34, -900, -8), (7000, 7000, 520), 0.000075, (0.92, 0.79, 0.64), 0.6)
    sky(13.0, 256, strength=0.09, aerosol=2.2, air=1.0, ozone=2.0, sun_energy=5.0, sun_color=(1.0, 0.8, 0.56), sun_angle=0.55)
    land.clouds(1.0, seed=5.1, lit=(2.5, 1.95, 1.6))
    sun = [sin(radians(256)) * cos(radians(13)), sin(radians(13)), -cos(radians(256)) * cos(radians(13))]
    steam = [[round(cx, 2), 8.0, -4.0, 1.0] for cx in (YARD + 3.0, YARD + 13.4)]
    marks = {
        "rack": [1.0, 1.4, -9.0], "loop": [1.35, 3.1, -13.0], "return": [-1.78, 3.1, -12.0], "unit": [0.0, 1.9, -37.4], "pumps": [-1.85, 0.7, -37.3],
        "intake": [YARD - 8.0, 1.55, 6.0], "drain": [YARD + 1.2, 1.4, 9.4], "plume": [YARD + 3.0, 13.0, -4.0], "towers": [YARD + 8.0, 7.0, -4.0],
    }
    return {"sun": sun, "marks": marks, "emitters": {"steam": steam, "stack": [], "devil": []}}


SHOTS = {
    # down the cold aisle to the exchanger
    "room": dict(exposure=(0.75, 0.8), near=0.6, far=9000, n=6, most=18, holes=0.045, keys=[
        (0.0, (0.02, -0.6, 1.72), (0.02, 14, 1.66), 21.0),
        (0.3, (0.0, 9.0, 1.82), (0.05, 24, 1.8), 21.0),
        (0.55, (0.0, 20.0, 2.0), (0.15, 34, 1.8), 22.0),
        (0.74, (0.0, 29.0, 2.0), (0.15, 38, 1.45), 24.0),
        (0.87, (0.25, 33.1, 1.82), (-0.1, 38, 1.3), 24.0),
        (1.0, (2.05, 34.45, 1.74), (-0.55, 37.7, 1.12), 26.0),
    ]),
    # from the meter where water comes in, back to the towers where it goes up
    "yard": dict(exposure=0.15, near=0.8, far=9000, n=4, keys=[
        (0.0, (YARD - 9.6, -9.3, 1.75), (YARD - 7.2, -5.2, 1.2), 30.0),
        (0.3, (YARD - 6.0, -13.0, 2.3), (YARD - 2.0, -6.0, 1.5), 28.0),
        (0.6, (YARD - 4.0, -19.0, 4.2), (YARD + 3.0, -4.0, 3.2), 27.0),
        (1.0, (YARD - 15.0, -33.0, 11.0), (YARD + 7.0, 2.0, 9.0), 27.0),
    ]),
}

if __name__ == "__main__":
    run(sys.argv[1:], build, SHOTS, "hall")
