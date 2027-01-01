"""Trench T1 as a specimen: the study's own section render on the face of a block of ground.

    python -I -X utf8 tools/terrain-blocks/prep.py
    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I -X utf8 tools/terrain-blocks/kaifeng.py [--quick]

As on the study's page: what the excavators measured (the wall, and the first Song deposits met on either
side) is one part, everything filled in by hand is another, so the page can keep the second pale. The data
picture carries the depth below the ground, in metres, for the reader to dig down to.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common as C  # noqa: E402

import bpy  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "kaifeng/deep"))
import kit  # noqa: E402  (the study's own people, grass and trees)

QUICK = "--quick" in sys.argv
W, DEPTH, BACK = 46.0, 15.0, 17.0  # metres: across, down, and how far the block goes back
out = C.out_dir()
C.AZ, C.EL = 17.0, 24.0
BACK = 12.0
S = C.reset(24 if QUICK else 128, (1600, 1000))
image = bpy.data.images.load(str(out / "wall.png"))


def section(strength):
    def build(nt, o):
        t = C.node(nt, "ShaderNodeTexImage", image=image, interpolation="Cubic", extension="EXTEND")
        e = C.node(nt, "ShaderNodeEmission", {0: t.outputs["Color"], 1: strength})
        nt.links.new(e.outputs[0], o.inputs[0])

    return C.material(f"section-{strength}", build)


def half(d):
    """half the wall's width at a depth: 34.2 m at the foot, 4 m at the top (components/dig/Wall.astro)"""
    return 17.1 - 15.1 * min(1.0, max(0.0, (11 - d) / 8.7)) ** 0.82


def recorded(x, d):  # x from the west end, d below the ground
    if 2.2 <= d <= 11.05 and abs(x - 23) <= half(d):
        return True
    if 8.0 <= d <= 9.0 and x <= 23 - half(d):
        return True
    return 10.98 <= d <= 11.95 and x >= 23


nx, nz = 369, 121
xs, ds = np.linspace(0, W, nx), np.linspace(0, DEPTH, nz)
verts = [(x - W / 2, 0.0, -d) for d in ds for x in xs]
uv = [(x / W, 1 - d / DEPTH) for d in ds for x in xs]
value = [d * 16 for d in ds for x in xs]
kept, drawn = [], []
for j in range(nz - 1):
    for i in range(nx - 1):
        a = j * nx + i
        (kept if recorded((xs[i] + xs[i + 1]) / 2, (ds[j] + ds[j + 1]) / 2) else drawn).append((a, a + 1, a + nx + 1, a + nx))


def part_of(faces, name, part, mat):
    ids = sorted({v for f in faces for v in f})
    at = {v: k for k, v in enumerate(ids)}
    C.mesh(name, [verts[v] for v in ids], [[at[v] for v in f] for f in faces], mat, uv=[uv[v] for v in ids], g=[value[v] for v in ids], part=part)


front = section(1.0)
part_of(kept, "Recorded", 2, front)
part_of(drawn, "Drawn", 1, front)
# the east side: the same kind of layers, taken from inside the city, in shade
ny = 33
ys = np.linspace(0, BACK, ny)
side = [(W / 2, y, -d) for d in ds for y in ys]
C.mesh("Side", side, [(j * ny + i, j * ny + i + 1, (j + 1) * ny + i + 1, (j + 1) * ny + i) for j in range(nz - 1) for i in range(ny - 1)], section(0.56),
       uv=[(0.8 + 0.19 * y / BACK, 1 - d / DEPTH) for d in ds for y in ys], g=[d * 16 for d in ds for y in ys], part=1)


def ground(nt, o):
    """today's surface: trodden earth, a road, thin grass"""
    b = C.principled(nt, o, 0.95, 0.05)
    geo = C.node(nt, "ShaderNodeNewGeometry")
    sep = C.node(nt, "ShaderNodeSeparateXYZ", {0: geo.outputs["Position"]})
    soil = C.node(nt, "ShaderNodeTexNoise", {"Scale": 0.55, "Detail": 9.0, "Roughness": 0.72})
    ramp = C.node(nt, "ShaderNodeValToRGB", {"Fac": soil.outputs["Fac"]})
    els = ramp.color_ramp.elements
    els[0].position, els[0].color = 0.36, (*C.lin("#7b6247"), 1)
    els[1].position, els[1].color = 0.66, (*C.lin("#b89a70"), 1)
    grass = C.node(nt, "ShaderNodeTexNoise", {"Scale": 0.23, "Detail": 6.0})
    patch = C.node(nt, "ShaderNodeMapRange", {"Value": grass.outputs["Fac"], "From Min": 0.52, "From Max": 0.6})
    green = C.node(nt, "ShaderNodeMix", {"Factor": patch.outputs[0], "A": ramp.outputs["Color"], "B": (*C.lin("#6c7a45"), 1)}, data_type="RGBA")
    y = C.math_(nt, "ADD", sep.outputs["Y"], C.math_(nt, "MULTIPLY", sep.outputs["X"], -0.08))
    way = C.node(nt, "ShaderNodeMapRange", {"Value": C.math_(nt, "ABSOLUTE", C.math_(nt, "SUBTRACT", y, 9.0)), "From Min": 2.0, "From Max": 1.6})
    road = C.node(nt, "ShaderNodeMix", {"Factor": way.outputs[0], "A": green.outputs["Result"], "B": (*C.lin("#8d8677"), 1)}, data_type="RGBA")
    nt.links.new(road.outputs["Result"], b.inputs["Base Color"])
    bump = C.node(nt, "ShaderNodeBump", {"Strength": 0.5, "Distance": 0.25, "Height": soil.outputs["Fac"]})
    nt.links.new(bump.outputs[0], b.inputs["Normal"])


gx, gy = 185, 69
top = [(x, y, 0.0) for y in np.linspace(0, BACK, gy) for x in np.linspace(-W / 2, W / 2, gx)]
C.mesh("Ground", top, [(j * gx + i, j * gx + i + 1, (j + 1) * gx + i + 1, (j + 1) * gx + i) for j in range(gy - 1) for i in range(gx - 1)], C.material("ground", ground), part=3)


kit.materials()
rng = np.random.default_rng(12)


def stand(me, x, y, scale=1.0, turn=0.0):
    ob = bpy.data.objects.new(me.name, me)
    ob.location, ob.rotation_euler, ob.scale, ob["part"] = (x, y, 0.0), (0, 0, turn), (scale,) * 3, 3
    S.collection.objects.link(ob)
    return ob


for k, (x, y, hat, load) in enumerate(((-15.5, 4.2, 1, "pole"), (-13.6, 5.4, 0, None), (5.5, 9.6, 2, "umbrella"), (13.8, 3.4, 1, "pack"), (16.4, 10.2, 0, None))):
    stand(kit.person(40 + k, hat, load), x, y, 1.12, float(rng.uniform(0, 6.3)))
tufts = [kit.tuft(s, 90, 0.42) for s in range(5)]
for _ in range(900):
    x, y = float(rng.uniform(-22.6, 22.6)), float(rng.uniform(0.25, BACK - 0.25))
    if abs(y - 0.08 * x - 9.0) < 2.3 or (rng.random() < 0.55 and math.sin(x * 0.31) * math.sin(y * 0.55) < 0.2):
        continue
    stand(tufts[int(rng.integers(5))], x, y, float(rng.uniform(0.6, 1.25)), float(rng.uniform(0, 6.3)))
for seed, x, y, h in ((7, 20.2, 10.4, 6.4), (19, -19.0, 10.8, 5.2)):
    stand(kit.tree(seed, h=h, spread=h * 0.34, leaves=5200, size=0.2, trunk=0.22), x, y)
for k in range(5):  # a staff with metre bands, for the scale
    b = kit.Build()
    b.tube((0, 0, k * 0.6), (0, 0, k * 0.6 + 0.6), 0.09, 0.09, C.material(f"staff {k}", lambda nt, o, k=k: setattr(C.principled(nt, o, 0.7, 0.2).inputs["Base Color"], "default_value", (*C.lin("#b5432f" if k % 2 == 0 else "#efe9da"), 1))), 10)
    stand(b.mesh(f"Staff {k}"), -20.9, 2.0)

C.lights(S, 3.8)
corners = [(x, y, z) for x in (-W / 2, W / 2) for y in (0, BACK) for z in (0, -DEPTH)] + [(-20.9, 2.0, 3.0), (20.2, 10.4, 6.6), (-19.0, 10.8, 5.4)]
project, ppu = C.eye(S, corners, pad=0.03)
C.render(S, out / "kaifeng.png")
geo = {
    "face": {"west0": project((-W / 2, 0, 0)), "west15": project((-W / 2, 0, -DEPTH)), "east0": project((W / 2, 0, 0)), "east15": project((W / 2, 0, -DEPTH))},
}
(out / "kaifeng.json").write_text(json.dumps(geo), encoding="utf8")
C.data_pass(S, out / "kaifeng-data.png")
print("kaifeng", len(kept), "recorded faces of", len(kept) + len(drawn))
