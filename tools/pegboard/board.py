"""The pegboard as an object: a walnut back, brass pins and slot walls, a funnel, and four glass marbles.

    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I -X utf8 tools/pegboard/board.py [--quick]
    python -I -X utf8 tools/pegboard/pack.py

Seen straight on, so that one unit of the layout (src/data/forms/pegboard-layout.json, one slot wide) is the
same number of pixels everywhere and the page can set its balls exactly on the render.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "terrain-blocks"))
import common as C  # noqa: E402

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

QUICK = "--quick" in sys.argv
ROOT = Path(__file__).resolve().parents[2]
L = json.loads((ROOT / "src/data/forms/pegboard-layout.json").read_text(encoding="utf8"))
W, H, M = L["w"], L["h"], L["margin"]
OUT = ROOT / ".astro/geo"
OUT.mkdir(parents=True, exist_ok=True)


def at(u, v, depth=0.0):
    """layout units (right, down) to the scene; depth is towards the eye"""
    return (u - W / 2, -depth, H / 2 - v)


def front_camera(S, scale, resolution):
    cam = bpy.data.objects.new("Eye", bpy.data.cameras.new("Eye"))
    S.collection.objects.link(cam)
    S.camera = cam
    cam.data.type, cam.data.ortho_scale = "ORTHO", scale
    cam.location, cam.rotation_euler = (0, -40, 0), (math.pi / 2, 0, 0)
    S.render.resolution_x, S.render.resolution_y = resolution


def metal(name, colour, rough):
    def build(nt, out):
        b = C.principled(nt, out, rough, 0.5)
        b.inputs["Metallic"].default_value = 1.0
        brushed = C.node(nt, "ShaderNodeTexNoise", {"Scale": 14.0, "Detail": 6.0})
        tone = C.node(nt, "ShaderNodeMapRange", {"Value": brushed.outputs["Fac"], "From Min": 0.35, "From Max": 0.65, "To Min": 0.82, "To Max": 1.18})
        k = C.node(nt, "ShaderNodeCombineXYZ", {0: tone.outputs[0], 1: tone.outputs[0], 2: tone.outputs[0]})
        mul = C.node(nt, "ShaderNodeVectorMath", {0: tuple(C.lin(colour)), 1: k.outputs[0]}, operation="MULTIPLY")
        nt.links.new(mul.outputs[0], b.inputs["Base Color"])

    return C.material(name, build)


def walnut(name, dark, pale, along=(1.0, 14.0)):
    """figured wood: long wavy grain, darker pores, a satin finish"""

    def build(nt, out):
        b = C.principled(nt, out, 0.46, 0.28)
        geo = C.node(nt, "ShaderNodeNewGeometry")
        wave = C.node(nt, "ShaderNodeTexNoise", {"Vector": C.node(nt, "ShaderNodeMapping", {"Vector": geo.outputs["Position"], "Scale": (0.09, 1.0, 0.5)}).outputs[0], "Scale": 1.0, "Detail": 3.0})
        bent = C.node(nt, "ShaderNodeVectorMath", {0: geo.outputs["Position"], 1: C.node(nt, "ShaderNodeCombineXYZ", {2: C.math_(nt, "MULTIPLY", wave.outputs["Fac"], 2.6)}).outputs[0]}, operation="ADD")
        grain = C.node(nt, "ShaderNodeTexNoise", {"Vector": C.node(nt, "ShaderNodeMapping", {"Vector": bent.outputs[0], "Scale": (along[0] * 0.08, 1.0, along[1] * 0.22)}).outputs[0], "Scale": 1.0, "Detail": 8.0, "Roughness": 0.62})
        ramp = C.node(nt, "ShaderNodeValToRGB", {"Fac": grain.outputs["Fac"]})
        els = ramp.color_ramp.elements
        els[0].position, els[0].color = 0.38, (*C.lin(dark), 1)
        els[1].position, els[1].color = 0.64, (*C.lin(pale), 1)
        pore = C.node(nt, "ShaderNodeTexNoise", {"Vector": C.node(nt, "ShaderNodeMapping", {"Vector": bent.outputs[0], "Scale": (2.5, 1.0, 22.0)}).outputs[0], "Scale": 1.0, "Detail": 2.0})
        dot = C.node(nt, "ShaderNodeMapRange", {"Value": pore.outputs["Fac"], "From Min": 0.6, "From Max": 0.7, "To Min": 1.0, "To Max": 0.6})
        mul = C.node(nt, "ShaderNodeVectorMath", {0: ramp.outputs["Color"], 1: C.node(nt, "ShaderNodeCombineXYZ", {0: dot.outputs[0], 1: dot.outputs[0], 2: dot.outputs[0]}).outputs[0]}, operation="MULTIPLY")
        nt.links.new(mul.outputs[0], b.inputs["Base Color"])
        bump = C.node(nt, "ShaderNodeBump", {"Strength": 0.25, "Distance": 0.04, "Height": grain.outputs["Fac"]})
        nt.links.new(bump.outputs[0], b.inputs["Normal"])

    return C.material(name, build)


def add(name, verts, faces, mat, smooth=False):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    me.update()
    if smooth:
        me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def bar(name, u0, v0, u1, v1, width, depth, mat, bevel=0.03):
    """a straight strip from one layout point to another, standing out from the board"""
    a, b = Vector(at(u0, v0)), Vector(at(u1, v1))
    d = (b - a).normalized()
    side = Vector((-d.z, 0, d.x)) * width / 2
    front = Vector((0, -depth, 0))
    vs = [a + side, a - side, b - side, b + side]
    vs += [v + front for v in vs]
    faces = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    ob = add(name, vs, faces, mat)
    m = ob.modifiers.new("bevel", "BEVEL")
    m.width, m.segments = bevel, 3
    return ob


def pin_mesh(mat, radius=0.105, length=0.34, n=20):
    """a brass pin: a short shank and a domed head, standing out towards the eye"""
    profile = [(radius * 0.62, 0.0), (radius * 0.62, length - radius), (radius * 0.9, length - radius * 0.9), (radius, length - radius * 0.45), (radius * 0.86, length - radius * 0.12), (radius * 0.52, length + radius * 0.1), (0.0, length + radius * 0.18)]
    verts = [(r * math.cos(t), -y, r * math.sin(t)) for r, y in profile for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    faces = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(profile) - 1) for i in range(n)]
    me = bpy.data.meshes.new("pin")
    me.from_pydata(verts, [], faces)
    me.update()
    me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    me.materials.append(mat)
    return me


def board():
    S = C.reset(32 if QUICK else 160, (1600, 1200))
    S.render.film_transparent = False
    brass, copper = metal("brass", "#e2bc6a", 0.2), metal("copper", "#dc7245", 0.28)
    back, frame = walnut("back", "#140d09", "#3c2819"), walnut("frame", "#2a190e", "#6a4527", (1.0, 20.0))
    add("back", [at(0, 0), at(W, 0), at(W, H), at(0, H)], [(0, 3, 2, 1)], back)
    # the frame round the board
    for name, u0, v0, u1, v1, width in (("top", 0, 0.16, W, 0.16, 0.34), ("bottom", 0, H - 0.17, W, H - 0.17, 0.36), ("left", 0.16, 0, 0.16, H, 0.34), ("right", W - 0.16, 0, W - 0.16, H, 0.34)):
        bar(name, u0, v0, u1, v1, width, 0.62, frame, 0.07)
    # pins: odd rows sit between the even ones
    mesh = pin_mesh(brass)
    for i in range(L["rows"]):
        v = L["row0"] + i * L["dy"]
        us = [M + j for j in range(1, 16)] if i % 2 else [M + j + 0.5 for j in range(16)]
        for j, u in enumerate(us):
            ob = bpy.data.objects.new(f"pin {i} {j}", mesh)
            ob.location = at(u, v)
            S.collection.objects.link(ob)
    # the funnel the balls drop from
    mid = W / 2
    bar("funnel l", mid - 3.6, 0.36, mid - 0.52, L["mouth"], 0.13, 0.42, brass)
    bar("funnel r", mid + 3.6, 0.36, mid + 0.52, L["mouth"], 0.13, 0.42, brass)
    # the sixteen slots; the wall at nought is copper and stands taller
    for j in range(17):
        u = M + j
        zero = j == 7
        bar(f"wall {j}", u, L["wall"] - (0.42 if zero else 0), u, L["floor"], 0.075 if zero else 0.05, 0.42, copper if zero else brass, 0.015)
    bar("floor", M - 0.05, L["floor"] + 0.07, W - M + 0.05, L["floor"] + 0.07, 0.15, 0.52, brass, 0.04)
    C.lights(S, 3.4)
    sun = S.collection.objects["Sun"]
    sun.data.angle = math.radians(6)
    sun.rotation_euler = Vector((0.46, 0.66, -0.6)).to_track_quat("-Z", "Y").to_euler()
    lamp = bpy.data.objects.new("window", bpy.data.lights.new("window", "AREA"))
    S.collection.objects.link(lamp)
    lamp.data.energy, lamp.data.size, lamp.data.color = 520, 7.0, C.lin("#fff2d6")
    lamp.location = (-7.0, -7.5, 6.0)
    lamp.rotation_euler = Vector((7.0, 7.5, -6.0)).to_track_quat("-Z", "Y").to_euler()
    front_camera(S, W, (1600, 1200))
    C.render(S, OUT / "board.png")


def marbles():
    for k, colour in enumerate(("#d9683c", "#d8c08c", "#4fb0cf", "#fff1d0")):
        S = C.reset(48 if QUICK else 256, (192, 192))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1.0)
        ball = bpy.context.object
        bpy.ops.object.shade_smooth()

        def glass(nt, out, colour=colour, k=k):
            b = C.principled(nt, out, 0.08, 0.6)
            b.inputs["Base Color"].default_value = (*C.lin(colour), 1)
            b.inputs["Coat Weight"].default_value = 1.0
            b.inputs["Coat Roughness"].default_value = 0.03
            b.inputs["Emission Color"].default_value = (*C.lin(colour), 1)
            b.inputs["Emission Strength"].default_value = 0.16 if k == 3 else 0.06

        ball.data.materials.append(C.material(f"marble {k}", glass))
        C.lights(S, 3.6)
        sun = S.collection.objects["Sun"]
        sun.data.angle = math.radians(12)
        sun.rotation_euler = Vector((0.46, 0.66, -0.6)).to_track_quat("-Z", "Y").to_euler()
        # a soft window for the marble to catch
        lamp = bpy.data.objects.new("window", bpy.data.lights.new("window", "AREA"))
        S.collection.objects.link(lamp)
        lamp.data.energy, lamp.data.size = 60, 2.6
        lamp.location = (-2.6, -3.0, 2.8)
        lamp.rotation_euler = Vector((2.6, 3.0, -2.8)).to_track_quat("-Z", "Y").to_euler()
        front_camera(S, 3.2, (192, 192))
        C.render(S, OUT / f"marble-{k}.png")


board()
marbles()
print("pegboard rendered")
