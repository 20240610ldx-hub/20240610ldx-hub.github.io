"""Two boats alone, seen from the eye of scene.py, for the page to sail: .astro/deep/boat-0.png, boat-1.png
(18 m by 9 m on the face at 64 px a metre, waterline 7.4 m from the top)."""
import bpy, sys
import numpy as np
from math import pi, radians, sin, cos
from pathlib import Path
from mathutils import Vector
sys.path.insert(0, str(Path(__file__).resolve().parent))
import kit
from kit import srgb
OUT = Path(__file__).resolve().parents[3] / ".astro/deep"
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = "CYCLES"
P = bpy.context.preferences.addons["cycles"].preferences
P.compute_device_type = "OPTIX"; P.get_devices()
for d in P.devices: d.use = d.type == "OPTIX"
S.cycles.device, S.cycles.samples, S.cycles.use_denoising = "GPU", 160, True
S.render.film_transparent = True
kit.materials()
cam = bpy.data.objects.new("Eye", bpy.data.cameras.new("Eye")); S.collection.objects.link(cam); S.camera = cam
cam.data.sensor_width = 36; cam.data.lens = 36 * 95 / 18
sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN")); S.collection.objects.link(sun)
sun.data.energy, sun.data.color = 5.0, srgb("#fff0d6")
a, e = radians(-50), radians(38)
sun.rotation_euler = Vector((-sin(a) * cos(e), cos(a) * cos(e), -sin(e))).to_track_quat("-Z", "Y").to_euler()
w = S.world = bpy.data.worlds.new("Sky"); w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (*srgb("#a4bfe0"), 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.85
S.render.resolution_x, S.render.resolution_y = 1152, 576
S.view_settings.view_transform = "Standard"
folk = [kit.person(i, hat=1) for i in range(3)]
for i, (y, L, mast, cargo) in enumerate(((19.0, 17, False, False), (23.4, 15, False, True))):
    hull = bpy.data.objects.new("Boat", kit.boat(L, 3.3, not cargo, mast, cargo)); hull.location = (0, y, 0); hull.rotation_euler = (0, 0, pi / 2)
    S.collection.objects.link(hull)
    crew = []
    for k, (dx, dy) in enumerate(((L * 0.36, 0.2), (L * 0.30, -0.5), (-L * 0.38, 0.1))[: 2 + i % 2]):
        o = bpy.data.objects.new(f"Crew{k}", folk[k]); o.location = (dx, y + dy, 0.75); o.rotation_euler = (0, 0, k * 2.0); S.collection.objects.link(o); crew.append(o)
    # the water hides what is under it
    m = kit.Net("Under"); h = m.n("Holdout"); m.put(h, m.t.nodes["Material Output"].inputs[0])
    b = kit.Build(); b.grid(np.array([[[-40, 0, 0.0], [40, 0, 0.0]], [[-40, 60, 0.0], [40, 60, 0.0]]], float), m.m)
    sea = bpy.data.objects.new("Sea", b.mesh("Sea")); S.collection.objects.link(sea)
    drop = 24.5 + 10.3  # the eye above the water, for a canal midway down
    cam.location, cam.rotation_euler = (0, -95, drop), (pi / 2, 0, 0)
    # the frame on the face: 18 m wide, 9 m high, the boat's waterline 7.4 m from its top
    line = drop * 95 / (95 + y)  # metres below the horizon
    cam.data.shift_y = -(line - 7.4 + 4.5) / 18
    S.render.filepath = str(OUT / f"boat-{i}.png")
    bpy.ops.render.render(write_still=True)
    for o in [hull, sea, *crew]: bpy.data.objects.remove(o)
