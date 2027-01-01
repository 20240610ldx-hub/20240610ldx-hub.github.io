"""Shared parts for the City Measures dioramas: faces grouped by material, the small forms built from
them (boxes, cylinders, leaf crowns) and an orthographic camera whose pixel scale is exact, so that
tiles rendered one by one can be laid side by side on the page. Metres, Z up; fronts face -Y."""
import bpy, sys
import numpy as np
from math import pi, radians, sin, cos, tau
from pathlib import Path
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "kaifeng/deep"))
from kit import Net, srgb  # noqa: E402

AZ, EL = radians(28), radians(34)  # the one view every tile is seen from


class Mesh:
    def __init__(s):
        s.v, s.f, s.mat, s.m, s.attr = [], [], [], [], []

    def face(s, pts, mat, attr=None, uvm=None):
        base = len(s.v)
        s.v.extend([tuple(map(float, p)) for p in pts])
        s.f.append(list(range(base, base + len(pts))))
        s.mat.append(mat)
        if uvm is None:
            p = np.array(pts, float)
            n = np.zeros(3)
            for i in range(len(p)):
                n += np.cross(p[i], p[(i + 1) % len(p)])
            n /= np.linalg.norm(n) or 1
            u = np.cross((0, 0, 1), n) if abs(n[2]) < 0.9 else np.array((1.0, 0, 0))
            u /= np.linalg.norm(u) or 1
            w = np.cross(n, u)
            uvm = [(float(np.dot(q, u)), float(np.dot(q, w))) for q in p]
        s.m.append(uvm)
        s.attr.append(attr)

    def quad(s, a, b, c, d, mat, **kw):
        s.face([a, b, c, d], mat, **kw)

    def box(s, x0, y0, z0, x1, y1, z1, mat, skip=()):
        sides = {
            "front": [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)],
            "back": [(x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1)],
            "left": [(x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1)],
            "right": [(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)],
            "top": [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)],
            "bottom": [(x0, y1, z0), (x1, y1, z0), (x1, y0, z0), (x0, y0, z0)],
        }
        for k, q in sides.items():
            if k not in skip:
                s.face(q, mat)

    def cyl(s, c, r, h, mat, seg=10, axis="z", top=None):
        """A prism about an axis, from c along it for h."""
        ax = {"x": (1, 0, 0), "y": (0, 1, 0), "z": (0, 0, 1)}[axis]
        a = {"x": (0, 1, 0), "y": (1, 0, 0), "z": (1, 0, 0)}[axis]
        ax, a = np.array(ax, float), np.array(a, float)
        b = np.cross(ax, a)
        c = np.array(c, float)
        r1 = r if top is None else top
        lo = [c + r * (a * cos(tau * i / seg) + b * sin(tau * i / seg)) for i in range(seg)]
        hi = [c + ax * h + r1 * (a * cos(tau * i / seg) + b * sin(tau * i / seg)) for i in range(seg)]
        for i in range(seg):
            j = (i + 1) % seg
            s.face([lo[i], lo[j], hi[j], hi[i]], mat)
        s.face(hi, mat)
        s.face(lo[::-1], mat)

    def crown(s, c, radii, n, size, mats, rng):
        """A crown of loose leaves: cheap to path-trace and reads as foliage, not as a green ball."""
        c = np.array(c, float)
        for _ in range(n):
            while True:
                p = rng.uniform(-1, 1, 3)
                if np.dot(p, p) <= 1:
                    break
            p = c + p * radii
            u = rng.normal(size=3)
            u /= np.linalg.norm(u)
            v = np.cross(u, rng.normal(size=3))
            v /= np.linalg.norm(v) or 1
            k = size * rng.uniform(0.6, 1.25)
            s.face([p - u * k, p - v * k * 0.55, p + u * k, p + v * k * 0.55], mats[int(rng.integers(len(mats)))])

    def object(s, name, mats):
        names = sorted(set(s.mat))
        me = bpy.data.meshes.new(name)
        me.from_pydata(s.v, [], s.f)
        for n in names:
            me.materials.append(mats[n])
        for p, m in zip(me.polygons, s.mat):
            p.material_index = names.index(m)
        lay = me.uv_layers.new(name="m")
        for p, uv in zip(me.polygons, s.m):
            for li, c in zip(p.loop_indices, uv):
                lay.data[li].uv = c
        if any(a is not None for a in s.attr):
            col = me.color_attributes.new(name="rank", type="FLOAT_COLOR", domain="CORNER")
            for p, a in zip(me.polygons, s.attr):
                for li in p.loop_indices:
                    col.data[li].color = (a or 0.0, 1.0, 0.0, 1.0)
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def cycles(samples):
    S = bpy.context.scene
    S.render.engine = "CYCLES"
    P = bpy.context.preferences.addons["cycles"].preferences
    P.compute_device_type = "OPTIX"
    P.get_devices()
    for d in P.devices:
        d.use = d.type == "OPTIX"
    C = S.cycles
    C.device, C.samples, C.use_adaptive_sampling, C.adaptive_threshold = "GPU", samples, True, 0.01
    C.max_bounces, C.diffuse_bounces, C.glossy_bounces = 6, 3, 3
    C.use_denoising, C.denoiser = True, "OPENIMAGEDENOISE"
    S.render.film_transparent = True
    S.render.image_settings.file_format = "PNG"
    S.render.image_settings.color_mode = "RGBA"


class Sky:
    """A two-colour sky and one sun, set again for each lighting of the same scene."""

    def __init__(s):
        w = bpy.data.worlds.new("sky")
        bpy.context.scene.world = w
        w.use_nodes = True
        t = w.node_tree
        s.bg = t.nodes["Background"]
        co = t.nodes.new("ShaderNodeTexCoord")
        sep = t.nodes.new("ShaderNodeSeparateXYZ")
        t.links.new(co.outputs["Generated"], sep.inputs[0])
        s.ramp = t.nodes.new("ShaderNodeValToRGB")
        e = s.ramp.color_ramp.elements
        e[0].position, e[1].position = 0.0, 0.55
        t.links.new(sep.outputs["Z"], s.ramp.inputs[0])
        t.links.new(s.ramp.outputs[0], s.bg.inputs["Color"])
        d = bpy.data.lights.new("sun", "SUN")
        s.sun = bpy.data.objects.new("sun", d)
        bpy.context.scene.collection.objects.link(s.sun)

    def set(s, top, horizon, strength, sun_col, sun_power, elevation, azimuth, angle=2.0):
        e = s.ramp.color_ramp.elements
        e[0].color, e[1].color = (*srgb(horizon), 1), (*srgb(top), 1)
        s.bg.inputs["Strength"].default_value = strength
        d = s.sun.data
        d.color, d.energy, d.angle = srgb(sun_col), sun_power, radians(angle)
        el, a = radians(elevation), radians(azimuth)  # azimuth measured from -Y towards -X
        v = Vector((-sin(a) * cos(el), -cos(a) * cos(el), sin(el)))
        s.sun.rotation_euler = v.to_track_quat("Z", "Y").to_euler()


def basis(az=AZ, el=EL):
    r = Vector((cos(az), sin(az), 0))
    d = Vector((-sin(az) * cos(el), cos(az) * cos(el), -sin(el)))
    return r, r.cross(d), d


def project(p, az=AZ, el=EL):
    r, u, d = basis(az, el)
    return float(r.dot(Vector(p))), float(u.dot(Vector(p))), float(d.dot(Vector(p)))


def ortho(lo, hi, ppm, az=AZ, el=EL, shift=0.0):
    """A camera that frames the box lo..hi at exactly ppm pixels a metre. Returns (size, origin pixel)."""
    r, u, d = basis(az, el)
    corners = [project((x, y, z), az, el) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
    sx = [c[0] for c in corners]
    sy = [c[1] for c in corners]
    W, H = int(np.ceil((max(sx) - min(sx)) * ppm)), int(np.ceil((max(sy) - min(sy)) * ppm))
    cx, cy = (max(sx) + min(sx)) / 2, (max(sy) + min(sy)) / 2
    cam = bpy.data.cameras.new("cam")
    cam.type = "ORTHO"
    cam.ortho_scale = max(W, H) / ppm
    o = bpy.data.objects.new("cam", cam)
    bpy.context.scene.collection.objects.link(o)
    o.location = r * cx + u * cy - d * 400
    o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    S = bpy.context.scene
    S.camera = o
    S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = W, H, 100
    return (W, H), (W / 2 - cx * ppm, H / 2 + cy * ppm)


def point_light(pos, colour, power, radius=0.25):
    d = bpy.data.lights.new("lamp", "POINT")
    d.color, d.energy, d.shadow_soft_size = srgb(colour), power, radius
    o = bpy.data.objects.new("lamp", d)
    o.location = pos
    bpy.context.scene.collection.objects.link(o)
    return o
