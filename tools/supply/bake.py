"""Ray-traces the light on the terrain of the opening (Blender's bpy module, Cycles on the GPU).

    uv run --no-project --python 3.13 --with "bpy>=5,<5.3" python -I -X utf8 tools/supply/bake.py <dem-dir> <name> <exag> [samples]

Reads <dem-dir>/<name>-bake.npy (metres at the texture's resolution, from pack.py prep) and <name>.json.
Writes <name>-sun.npy and <name>-sky.npy: linear light from straight above, on the ground with the sea flat.
Colour is not baked: the page's shader tints the light by height, so day and night share one texture.
"""
import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np

SRC, NAME, EXAG = Path(sys.argv[1]), sys.argv[2], float(sys.argv[3])
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 48
ALBEDO = 0.6
SUN_AZ, SUN_ALT = 262.0, 22.0  # a low afternoon sun from the west

h = np.load(SRC / f"{NAME}-bake.npy").astype(np.float64)
ext = json.loads((SRC / f"{NAME}.json").read_text(encoding="utf-8"))
ny, nx = h.shape
lat = math.radians((ext["s"] + ext["n"]) / 2)
ground = (ext["e"] - ext["w"]) * 111320 * math.cos(lat)  # metres across
px = ground / nx
unit = 10.0 / ground  # the map is 10 units wide
pad = np.pad(np.maximum(h, 0), 1, mode="edge")

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

ys, xs = np.mgrid[0:ny + 2, 0:nx + 2].astype(np.float64)
co = np.empty(((ny + 2) * (nx + 2), 3), np.float32)
co[:, 0] = ((xs - 0.5 - nx / 2) * px * unit).ravel()
co[:, 1] = ((ny / 2 - (ys - 0.5)) * px * unit).ravel()
co[:, 2] = (pad * EXAG * unit).ravel()
idx = np.arange((ny + 2) * (nx + 2)).reshape(ny + 2, nx + 2)
quads = np.stack([idx[:-1, :-1], idx[1:, :-1], idx[1:, 1:], idx[:-1, 1:]], -1).reshape(-1, 4)

mesh = bpy.data.meshes.new("land")
mesh.vertices.add(len(co))
mesh.vertices.foreach_set("co", co.ravel())
mesh.loops.add(quads.size)
mesh.loops.foreach_set("vertex_index", quads.ravel().astype(np.int32))
mesh.polygons.add(len(quads))
mesh.polygons.foreach_set("loop_start", np.arange(0, quads.size, 4, dtype=np.int32))
mesh.polygons.foreach_set("use_smooth", np.ones(len(quads), bool))
mesh.update()
mesh.validate()
obj = bpy.data.objects.new("land", mesh)
scene.collection.objects.link(obj)

mat = bpy.data.materials.new("chalk")
mat.use_nodes = True
nt = mat.node_tree
nt.nodes.clear()
out = nt.nodes.new("ShaderNodeOutputMaterial")
diff = nt.nodes.new("ShaderNodeBsdfDiffuse")
diff.inputs["Color"].default_value = (ALBEDO, ALBEDO, ALBEDO, 1)
nt.links.new(diff.outputs["BSDF"], out.inputs["Surface"])
mesh.materials.append(mat)

cam = bpy.data.cameras.new("top")
cam.type = "ORTHO"
cam.ortho_scale = max(nx, ny) * px * unit
camo = bpy.data.objects.new("top", cam)
camo.location = (0, 0, 50)
scene.collection.objects.link(camo)
scene.camera = camo

sun = bpy.data.lights.new("sun", "SUN")
sun.angle = math.radians(1.2)
suno = bpy.data.objects.new("sun", sun)
az, alt = math.radians(SUN_AZ), math.radians(SUN_ALT)
# the lamp points down its -Z: rotate so that it looks from (az, alt) toward the ground
suno.rotation_euler = (math.pi / 2 - alt, 0, -az + math.pi)
scene.collection.objects.link(suno)

world = bpy.data.worlds.new("sky")
world.use_nodes = True
scene.world = world
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (1, 1, 1, 1)

scene.render.engine = "CYCLES"
prefs = bpy.context.preferences.addons["cycles"].preferences
prefs.compute_device_type = "OPTIX"
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type == "OPTIX"
scene.cycles.device = "GPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_adaptive_sampling = False
scene.cycles.max_bounces = 3
scene.cycles.diffuse_bounces = 2
scene.cycles.use_denoising = True
scene.cycles.denoiser = "OPENIMAGEDENOISE"
scene.cycles.filter_width = 1.2
scene.render.resolution_x, scene.render.resolution_y = nx, ny
scene.render.resolution_percentage = 100
scene.render.film_transparent = False
scene.view_settings.view_transform = "Raw"
scene.render.image_settings.file_format = "OPEN_EXR"
scene.render.image_settings.color_depth = "32"
scene.render.image_settings.color_mode = "RGB"


def render(name, sun_energy, sky):
    sun.energy = sun_energy
    bg.inputs["Strength"].default_value = sky
    scene.render.filepath = str(SRC / f"{NAME}-{name}.exr")
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(scene.render.filepath)
    buf = np.empty(nx * ny * 4, np.float32)
    im.pixels.foreach_get(buf)
    a = buf.reshape(ny, nx, 4)[::-1, :, 0] / ALBEDO
    bpy.data.images.remove(im)
    np.save(SRC / f"{NAME}-{name}.npy", a.astype(np.float32))
    print(name, a.shape, "p2 %.3f p50 %.3f p98 %.3f" % tuple(np.percentile(a, [2, 50, 98])), flush=True)


# albedo/pi x energy x cos = cos when energy = pi / albedo
render("sun", math.pi / ALBEDO, 0.0)
render("sky", 0.0, 1.0)
