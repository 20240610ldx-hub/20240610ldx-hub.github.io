"""The stone the cylinders stand on: a row of dressed blocks, seen from the front and a little above, that repeats
every 2.4 m (the joints fall on the seam). Light from the left, as on the hills.
    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I tools/silt/ledge.py <work folder>
Written to ledge.npy: the top face fills the upper TOP of the picture's height, the front face the rest."""
import bpy, sys
import numpy as np
from math import cos, pi, radians, sin
from pathlib import Path
from mathutils import Vector
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "kaifeng/deep"))
import kit
from kit import Build, Net, srgb

OUT = Path(sys.argv[1]); WIDE, DEEP, HIGH, PITCH = 2.4, 0.46, 0.34, radians(15)
TOPV = DEEP * sin(PITCH); FRONTV = HIGH * cos(PITCH); TALLV = TOPV + FRONTV
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.engine = "CYCLES"
P = bpy.context.preferences.addons["cycles"].preferences; P.compute_device_type = "OPTIX"; P.get_devices()
for d in P.devices: d.use = d.type == "OPTIX"
C = S.cycles; C.device, C.samples, C.use_denoising, C.denoiser = "GPU", 256, True, "OPENIMAGEDENOISE"
S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = 3072, round(3072 * TALLV / WIDE), 100
S.view_settings.view_transform = "Raw"
rng = np.random.default_rng(1919)


def stone(name, a, b, dark, seed):
    s = Net(name)
    v = s.n("VectorMath", {0: s.world(), 1: (seed * 7.3, seed * 3.1, seed * 5.7)}, operation="ADD").outputs[0]
    big, mid, fine = s.noise(2.2, v, 5, 0.6), s.noise(17, v, 9, 0.7), s.noise(120, v, 6, 0.7)
    bed = s.noise(5, s.stretch(v, (0.6, 1, 9)), 6, 0.65)
    c = s.ramp(s.math("ADD", s.math("MULTIPLY", big, 0.4), s.math("ADD", s.math("MULTIPLY", mid, 0.35), s.math("MULTIPLY", bed, 0.25))), [(0.36, srgb(dark)), (0.48, srgb(a)), (0.62, srgb(b))])
    c = s.mix(s.span(fine, 0.60, 0.72, 0, 0.45), c, srgb("#6d6353"))
    c = s.mix(s.span(fine, 0.40, 0.30, 0, 0.35), c, srgb("#efe6d2"))
    lich = s.math("MULTIPLY", s.span(s.noise(6, v, 8, 0.75), 0.60, 0.68), 0.6)
    c = s.mix(lich, c, srgb("#a7a07c"))
    h = s.math("ADD", s.math("MULTIPLY", mid, 0.7), s.math("ADD", s.math("MULTIPLY", fine, 0.22), s.math("MULTIPLY", bed, 0.4)))
    return s.done(c, 0.86, s.bump(h, 0.012, 0.7), 0.25)


cuts = [0, 0.82, 1.52, 2.4]
for rep in (-1, 0, 1):
    for i, (a, b) in enumerate(zip(cuts, cuts[1:])):
        x0, x1 = a - WIDE / 2 + rep * WIDE + 0.0009, b - WIDE / 2 + rep * WIDE - 0.0009
        r = np.random.default_rng(40 + i)
        n = 150; u = np.linspace(0, 1, n); q = 0.011  # rounded, slightly chipped arris
        prof = [(DEEP, 0)] + [(t, 0) for t in np.linspace(DEEP * 0.98, q, 26)] + [(q - q * sin(t), -q + q * cos(t)) for t in np.linspace(0.2, pi / 2, 8)] + [(0, -t) for t in np.linspace(q * 1.2, HIGH, 40)]
        V = np.zeros((len(prof), n, 3))
        chip = np.convolve(r.normal(0, 1, n + 20), np.ones(7) / 7, "same")[10:-10]; chip = np.clip(chip - 0.45, 0, 1) * 0.0
        for j, (y, z) in enumerate(prof):
            V[j, :, 0] = x0 + (x1 - x0) * u; V[j, :, 1] = y; V[j, :, 2] = z
            near = np.exp(-((y ** 2 + z ** 2) / 0.022 ** 2)); V[j, :, 1] += chip * near; V[j, :, 2] -= chip * near * 0.8
            e = np.minimum(u, 1 - u) * (x1 - x0); fall = np.clip(1 - e / 0.006, 0, 1) ** 2 * 0.0032
            V[j, :, 2] -= fall * (z > -q); V[j, :, 1] += fall * (z <= -q * 0.5)
        m = stone(f"Stone{i}", ("#cdb890", "#c2ab82", "#d6c198")[i], ("#ebdcb8", "#e2d1aa", "#f0e2c0")[i], ("#9c8559", "#927a50", "#a58d60")[i], i + 1) if rep == -1 else bpy.data.materials[f"Stone{i}"]
        bl = Build(); bl.grid(V, m, flip=True); me = bl.mesh("Block", ()); me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool))
        o = bpy.data.objects.new("Block", me); S.collection.objects.link(o)
bl = Build(); m = Net("Joint"); bl.grid(np.array([[[-4, 0.03, -0.012], [4, 0.03, -0.012]], [[-4, 0.6, -0.012], [4, 0.6, -0.012]]], float), m.done(srgb("#a8946c"), 1.0))
S.collection.objects.link(bpy.data.objects.new("Back", bl.mesh("Back")))
bl = Build(); bl.grid(np.array([[[-4, 0.02, -0.6], [4, 0.02, -0.6]], [[-4, 0.02, -0.01], [4, 0.02, -0.01]]], float), m.m); S.collection.objects.link(bpy.data.objects.new("Back2", bl.mesh("Back2")))
cam = bpy.data.objects.new("Eye", bpy.data.cameras.new("Eye")); S.collection.objects.link(cam); S.camera = cam
cam.data.type, cam.data.ortho_scale = "ORTHO", WIDE
mid = (TOPV - FRONTV) / 2  # height of the picture's middle above the arris, across the line of sight
fwd = Vector((0, cos(PITCH), -sin(PITCH))); upv = Vector((0, sin(PITCH), cos(PITCH)))
cam.location = upv * mid - fwd * 6; cam.rotation_euler = fwd.to_track_quat("-Z", "Y").to_euler()
sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", "SUN")); S.collection.objects.link(sun)
sun.data.energy, sun.data.color, sun.data.angle = 5.4, srgb("#ffeccb"), radians(0.8)
sun.rotation_euler = Vector((0.60, 0.40, -0.80)).to_track_quat("-Z", "Y").to_euler()
W = S.world = bpy.data.worlds.new("Sky"); W.use_nodes = True; bg = W.node_tree.nodes["Background"]; bg.inputs[0].default_value, bg.inputs[1].default_value = (*srgb("#b4cbe6"), 1), 0.75
s = S.render.image_settings; s.file_format, s.color_mode, s.color_depth = "OPEN_EXR", "RGB", "16"
S.render.filepath = str(OUT / "ledge.exr"); bpy.ops.render.render(write_still=True)
im = bpy.data.images.load(str(OUT / "ledge.exr")); im.colorspace_settings.name = "Non-Color"
px = np.empty(im.size[0] * im.size[1] * 4, "f"); im.pixels.foreach_get(px)
np.save(OUT / "ledge.npy", px.reshape(im.size[1], im.size[0], 4)[::-1, :, :3].astype("f2"))
print("ledge", im.size[:], "top share", round(TOPV / TALLV, 4), "tall/wide", round(TALLV / WIDE, 5))
