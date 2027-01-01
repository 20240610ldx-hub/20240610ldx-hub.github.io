"""What the three specimens of the geography page share: one eye, one sun, one scale of light.

Each block stands on nothing, seen at the same angle and lit from the same side, so the three read as
one set. Every render is made twice: the picture, and a data picture through the same eye in which the
red channel says what part a pixel belongs to, and green and blue each hold a whole number 0..255 that
the mesh carries in its "g" and "b" attributes (worked out pixel by pixel, so it reads back exactly).
"""
import math
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector

AZ, EL = 30.0, 29.0  # degrees: the eye stands to the south-east of the front face, a little above


def lin(hexa):
    c = [int(hexa[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]


def reset(samples=96, size=(1600, 1000)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    S = bpy.context.scene
    S.render.engine = "CYCLES"
    P = bpy.context.preferences.addons["cycles"].preferences
    P.compute_device_type = "OPTIX"
    P.get_devices()
    for d in P.devices:
        d.use = d.type == "OPTIX"
    c = S.cycles
    c.device, c.samples, c.use_denoising, c.denoiser = "GPU", samples, True, "OPENIMAGEDENOISE"
    c.max_bounces = 4
    S.render.film_transparent = True
    S.render.resolution_x, S.render.resolution_y = size
    S.view_settings.view_transform = "Standard"
    S.render.image_settings.file_format = "PNG"
    S.render.image_settings.color_mode = "RGBA"
    return S


def lights(S, strength=4.2):
    sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN"))
    S.collection.objects.link(sun)
    sun.data.energy, sun.data.color, sun.data.angle = strength, lin("#ffe9c8"), math.radians(1.4)
    sun.rotation_euler = Vector((0.62, 0.34, -0.71)).to_track_quat("-Z", "Y").to_euler()  # from the upper left
    fill = bpy.data.objects.new("Fill", bpy.data.lights.new("Fill", "SUN"))
    S.collection.objects.link(fill)
    fill.data.energy, fill.data.color, fill.data.angle = 0.45, lin("#b9cdea"), math.radians(30)
    fill.rotation_euler = Vector((-0.55, 0.7, -0.46)).to_track_quat("-Z", "Y").to_euler()
    w = S.world = bpy.data.worlds.new("Sky")
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs[0].default_value = (*lin("#aab8cf"), 1)
    bg.inputs[1].default_value = 0.55


def axes():
    """right, up and back (from the scene to the eye)"""
    az, el = math.radians(AZ), math.radians(EL)
    back = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    right = Vector((math.cos(az), math.sin(az), 0))
    return right, back.cross(right), back


def eye(S, points, pad=0.04):
    """An orthographic camera that just holds `points`. Returns (project, pixels a unit)."""
    right, up, back = axes()
    W, H = S.render.resolution_x, S.render.resolution_y
    xs = [Vector(p) @ right for p in points]
    ys = [Vector(p) @ up for p in points]
    w, h = max(xs) - min(xs), max(ys) - min(ys)
    fw = max(w, h * W / H) / (1 - 2 * pad)
    fh = fw * H / W
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    cam = bpy.data.objects.new("Eye", bpy.data.cameras.new("Eye"))
    S.collection.objects.link(cam)
    S.camera = cam
    cam.data.type, cam.data.sensor_fit, cam.data.ortho_scale = "ORTHO", "HORIZONTAL" if W >= H else "VERTICAL", fw if W >= H else fh
    cam.data.clip_end = 10000
    c = right * cx + up * cy + back * 500
    cam.matrix_world = Matrix(((right.x, up.x, back.x, c.x), (right.y, up.y, back.y, c.y), (right.z, up.z, back.z, c.z), (0, 0, 0, 1)))

    def project(p):
        v = Vector(p)
        return [round(((v @ right - cx) / fw + 0.5) * W, 1), round((0.5 - (v @ up - cy) / fh) * H, 1)]

    return project, W / fw


def mesh(name, verts, faces, mat, uv=None, colours=None, smooth=False, g=None, b=None, part=1, extra=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    me.update()
    if uv is not None:
        layer = me.uv_layers.new(name="uv")
        flat = np.array([uv[i] for f in faces for i in f], "f")
        layer.data.foreach_set("uv", flat.ravel())
    if colours is not None:
        a = me.color_attributes.new("col", "FLOAT_COLOR", "POINT")
        a.data.foreach_set("color", np.c_[colours, np.ones(len(colours))].astype("f").ravel())
    for name_, given in (("g", g), ("b", b), *(extra or {}).items()):  # g, b: the numbers the data picture carries
        at = me.attributes.new(name_, "FLOAT", "POINT")
        at.data.foreach_set("value", np.zeros(len(me.vertices), "f") if given is None else np.asarray(given, "f").ravel())
    if smooth:
        me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    ob["part"] = part
    bpy.context.scene.collection.objects.link(ob)
    return ob


def material(name, build):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    build(nt, nt.nodes.new("ShaderNodeOutputMaterial"))
    return m


def principled(nt, out, rough=0.85, spec=0.15):
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Roughness"].default_value = rough
    b.inputs["Specular IOR Level"].default_value = spec
    nt.links.new(b.outputs[0], out.inputs[0])
    return b


def node(nt, kind, links=None, **props):
    """a node with its properties set and its inputs wired or given"""
    n = nt.nodes.new(kind)
    for k, v in props.items():
        setattr(n, k, v)
    for k, v in (links or {}).items():
        if isinstance(v, bpy.types.NodeSocket):
            nt.links.new(v, n.inputs[k])
        else:
            n.inputs[k].default_value = v
    return n


def math_(nt, op, a, b=None):
    return node(nt, "ShaderNodeMath", {0: a} if b is None else {0: a, 1: b}, operation=op).outputs[0]


def render(S, path):
    S.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)


def data_pass(S, path):
    """The same eye, nothing lit, nothing filtered: red = the part, green and blue = the two numbers."""
    done = set()
    for ob in [o for o in S.collection.objects if o.type == "MESH"]:
        if ob.data.name in done:  # objects may share one mesh
            continue
        done.add(ob.data.name)
        part = ob.get("part", 1)

        def build(nt, out, part=part):
            chan = []
            for name in ("g", "b"):
                v = node(nt, "ShaderNodeAttribute", attribute_name=name).outputs["Fac"]
                q = math_(nt, "MINIMUM", math_(nt, "MAXIMUM", math_(nt, "ROUND", v), 0.0), 255.0)
                chan.append(math_(nt, "DIVIDE", q, 255.0))
            col = node(nt, "ShaderNodeCombineColor", {0: part / 255, 1: chan[0], 2: chan[1]})
            e = node(nt, "ShaderNodeEmission", {0: col.outputs[0]})
            nt.links.new(e.outputs[0], out.inputs[0])

        ob.data.materials.clear()
        ob.data.materials.append(material("data-" + ob.name, build))
    c = S.cycles
    c.samples, c.use_denoising, c.filter_width, c.max_bounces = 1, False, 0.01, 0
    S.view_settings.view_transform = "Raw"
    S.render.dither_intensity = 0
    render(S, path)


def out_dir():
    p = Path(__file__).resolve().parents[2] / ".astro/geo"
    p.mkdir(parents=True, exist_ok=True)
    return p
