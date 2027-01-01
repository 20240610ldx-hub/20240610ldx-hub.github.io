"""The First Bend as a specimen: the study's own 120 m grid and ground colours, cut from the earth.

    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I -X utf8 tools/terrain-blocks/bend.py [--quick]

The data picture carries, for every pixel of ground, the level at which the lake behind a dam at the head
of Tiger Leaping Gorge would reach it (lake.gz), so the page can raise the water itself.
"""
import gzip
import json
import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common as C  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
QUICK = "--quick" in sys.argv
EXAG = 2.6  # heights drawn taller than they are, and said so on the page
UNIT = 1000.0  # one Blender unit is a kilometre
D = json.loads((ROOT / "src/data/forms/bend-scene.json").read_text(encoding="utf8"))


def grid(name):
    m = D["meta"][name]
    n = m["w"] * m["h"]
    q = np.frombuffer(gzip.decompress((ROOT / f"public/bend/{name}.gz").read_bytes()), "u1").astype("i8")
    v = q[:n] | (q[n : 2 * n] << 8)
    d = ((v >> 1) ^ -(v & 1)).reshape(m["h"], m["w"])
    return ((np.cumsum(np.cumsum(d, 1), 0) & 65535) * m["step"] + m["base"]).astype("f"), m


H, M = grid("main")
L, ML = grid("lake")

# the square the specimen is cut as: east and north of the origin at Shigu, km
E0, E1, N0, N1 = -21.0, 30.0, -27.0, 36.0
cell = M["cell"]
i0, i1 = int((E0 * 1000 - M["nw"][0]) // cell), int((E1 * 1000 - M["nw"][0]) // cell) + 1
j0, j1 = int((M["nw"][1] - N1 * 1000) // cell), int((M["nw"][1] - N0 * 1000) // cell) + 1
h = H[j0:j1, i0:i1]
ny, nx = h.shape
e = (M["nw"][0] + (np.arange(i0, i1) + 0.5) * cell) / 1000
n = (M["nw"][1] - (np.arange(j0, j1) + 0.5) * cell) / 1000
E, N = np.meshgrid(e, n)
FLOOR = 700.0  # the cut goes down to here, metres
z_of = lambda metres: (metres - FLOOR) / UNIT * EXAG
Z = z_of(h)

# the level at which the lake would reach each point; 9999 where it never would
li = np.clip(((E * 1000 - ML["nw"][0]) // ML["cell"]).astype(int), 0, ML["w"] - 1)
lj = np.clip(((ML["nw"][1] - N * 1000) // ML["cell"]).astype(int), 0, ML["h"] - 1)
wet_at = L[lj, li]
level_code = np.where(wet_at >= 2990, 255, np.clip((wet_at - 1800) / 5, 0, 254))
height_code = np.clip((h - 1500) / 6, 0, 255)

S = C.reset(24 if QUICK else 128, (1600, 1000))
verts = np.stack([E, N, Z], -1).reshape(-1, 3)
faces = []
for j in range(ny - 1):
    for i in range(nx - 1):
        a = j * nx + i
        faces.append((a, a + nx, a + nx + 1, a + 1))
# the ground's colour, from the study's land cover (made by prep.py), laid by each point's own east and north
tex_path = C.out_dir() / "bend-land.png"
uv = np.stack([(E - E0) / (E1 - E0), (N - N0) / (N1 - N0)], -1).reshape(-1, 2)


def ground(nt, out):
    bsdf = C.principled(nt, out, 0.92, 0.08)
    img = nt.nodes.new("ShaderNodeTexImage")
    img.image = __import__("bpy").data.images.load(str(tex_path))
    img.interpolation, img.extension = "Cubic", "EXTEND"
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Position"], sep.inputs[0])
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 2.6, 8
    fine = nt.nodes.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value, fine.inputs["Detail"].default_value = 11, 6
    hue = nt.nodes.new("ShaderNodeMix")
    hue.data_type, hue.blend_type = "RGBA", "MULTIPLY"
    ramp = nt.nodes.new("ShaderNodeMapRange")
    ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value = 0.35, 0.65
    ramp.inputs["To Min"].default_value, ramp.inputs["To Max"].default_value = 0.72, 1.3
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Value"])
    nt.links.new(img.outputs["Color"], hue.inputs["A"])
    combine = nt.nodes.new("ShaderNodeCombineColor")
    for k in range(3):
        nt.links.new(ramp.outputs[0], combine.inputs[k])
    nt.links.new(combine.outputs[0], hue.inputs["B"])
    hue.inputs["Factor"].default_value = 0.6
    nt.links.new(hue.outputs["Result"], bsdf.inputs["Base Color"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.55, 0.35
    mix = nt.nodes.new("ShaderNodeMath")
    mix.operation = "ADD"
    nt.links.new(noise.outputs["Fac"], mix.inputs[0])
    nt.links.new(fine.outputs["Fac"], mix.inputs[1])
    nt.links.new(mix.outputs[0], bump.inputs["Height"])
    nt.links.new(bump.outputs[0], bsdf.inputs["Normal"])


C.mesh("Ground", verts, faces, C.material("ground", ground), uv=uv, smooth=True, g=level_code.ravel(), b=height_code.ravel(), part=2)


def rock_face(nt, out):
    """the beds made by prep.py, with soil along the top; lit a little from within, as the sides face away from the sun"""
    bsdf = C.principled(nt, out, 0.96, 0.04)
    img = C.node(nt, "ShaderNodeTexImage", image=__import__("bpy").data.images.load(str(C.out_dir() / "rock.png")), interpolation="Cubic", extension="REPEAT")
    depth = C.node(nt, "ShaderNodeAttribute", attribute_name="depth").outputs["Fac"]
    soil = C.node(nt, "ShaderNodeMapRange", {"Value": depth, "From Min": 0.34, "From Max": 0.16})
    mixed = C.node(nt, "ShaderNodeMix", {"Factor": soil.outputs[0], "A": img.outputs["Color"], "B": (*C.lin("#4a3c2c"), 1)}, data_type="RGBA")
    grit = C.node(nt, "ShaderNodeTexNoise", {"Scale": 3.0, "Detail": 10.0, "Roughness": 0.75})
    nt.links.new(mixed.outputs["Result"], bsdf.inputs["Base Color"])
    nt.links.new(mixed.outputs["Result"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.22
    bump = C.node(nt, "ShaderNodeBump", {"Strength": 0.8, "Distance": 0.4, "Height": grit.outputs["Fac"]})
    nt.links.new(bump.outputs[0], bsdf.inputs["Normal"])


rock = C.material("rock", rock_face)
# the four sides, hung from the ground's own edge
edges = {
    "south": [(ny - 1) * nx + i for i in range(nx)],
    "east": [j * nx + nx - 1 for j in range(ny - 1, -1, -1)],
    "north": list(range(nx - 1, -1, -1)),
    "west": [j * nx for j in range(ny)],
}
for (name, ids), start in zip(edges.items(), (0.0, 60.0, 14.0, 70.0)):
    top = verts[ids]
    vv = np.concatenate([top, top * [1, 1, 0]])
    k = len(ids)
    along = start + np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(top[:, :2], axis=0), axis=1))])
    uv_ = np.stack([np.concatenate([along, along]) / 128.0, vv[:, 2] / 8.0], -1)
    C.mesh(f"Side {name}", vv, [(i + k, i + 1 + k, i + 1, i) for i in range(k - 1)], rock, uv=uv_, g=np.full(2 * k, 255.0), part=1,
           extra={"depth": np.concatenate([np.zeros(k), top[:, 2]])})

C.lights(S, 4.6)
floor = np.array([(x, y, 0.0) for x in (e[0], e[-1]) for y in (n[0], n[-1])])
project, ppu = C.eye(S, list(verts[::5]) + list(floor), pad=0.02)
out = C.out_dir()
C.render(S, out / "bend.png")


def at(east, north):
    i = int(np.clip((east * 1000 - M["nw"][0]) // cell, 0, M["w"] - 1))
    j = int(np.clip((M["nw"][1] - north * 1000) // cell, 0, M["h"] - 1))
    return float(H[j, i])


def place(east, north, lift=0.0):
    return project((east, north, z_of(at(east, north)) + lift))


lines = D["lines"]
inside = lambda p: E0 + 0.3 < p[0] < E1 - 0.3 and N0 + 0.3 < p[1] < N1 - 0.3
river = lines["river"]
shigu = min(range(len(river)), key=lambda i: math.hypot(river[i][0], river[i][1]))
dam = next((p for p in river[shigu:] if p[2] <= 1796), None)
valley = [p for p in lines["valley"] if E0 < p[0] < E1 and N0 < p[1] < N1]
sill = lines["valley"][lines["sill"]]
geo = {
    "river": [place(p[0], p[1]) for p in river[::2] if inside(p)],
    "valley": [place(p[0], p[1]) for p in valley],
    "sill": valley.index(sill),
    "shigu": place(0, 0),
    "dam": place(dam[0], dam[1]) if dam and inside(dam) else None,
}
print("dam point", dam)
(out / "bend.json").write_text(json.dumps(geo), encoding="utf8")
C.data_pass(S, out / "bend-data.png")
print("bend", nx, ny, "cells; sill", sill)
