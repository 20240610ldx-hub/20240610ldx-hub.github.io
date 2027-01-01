"""Two columns of silt at Tongguan: 1958 alone, and the years counted back from 2025, one layer each.

    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I -X utf8 tools/terrain-blocks/river.py [--quick]

A layer is as thick as that year's load and as dark as its water was muddy (kg a cubic metre). The data
column is rendered by itself, so the page can uncover it year by year with the plain outline of a
cylinder; its top face is rendered alone too, to be laid wherever the stack ends (the eye is
orthographic, so it only has to slide up).
"""
import json
import math
import sys
from pathlib import Path

import numpy as np


sys.path.insert(0, str(Path(__file__).resolve().parent))
import common as C  # noqa: E402
from mathutils import Vector  # noqa: E402  (only there once bpy is loaded)

QUICK = "--quick" in sys.argv
ROOT = Path(__file__).resolve().parents[2]
years = json.loads((ROOT / "src/data/studies/yellow-river-silt-data.json").read_text(encoding="utf8"))["years"]
by = {r[0]: r for r in years}
SLAB = by[1958]
back = sorted(years, key=lambda r: -r[0])
total, need = 0.0, 0
for k, r in enumerate(back, 1):
    total += r[2]
    if total >= SLAB[2]:
        need = k
        break
SHOW = need + 6  # the column goes on past the answer, so that a guess may overshoot
K, R = 0.42, 3.1  # units a hundred million tonnes; the columns' radius
N = 120
out = C.out_dir()
S = C.reset(24 if QUICK else 128, (900, 1200))


def shade(kg):
    """the colour of a year's silt: pale when the water was clear, brown when it was thick"""
    stops = [(0, "#e3d3ac"), (8, "#d8bf88"), (20, "#c29a62"), (35, "#a47545"), (60, "#7e5332")]
    for (a, c), (b, d) in zip(stops, stops[1:]):
        if kg <= b:
            t = max(0.0, (kg - a) / (b - a))
            return np.array(C.lin(c)) * (1 - t) + np.array(C.lin(d)) * t
    return np.array(C.lin(stops[-1][1]))


def silt(nt, o):
    """settled mud: matt, grainy, faintly laid in uneven sheets, pitted and streaked where it was cut"""
    b = C.principled(nt, o, 0.98, 0.02)
    col = C.node(nt, "ShaderNodeAttribute", attribute_name="col").outputs["Color"]
    geo = C.node(nt, "ShaderNodeNewGeometry")
    grain = C.node(nt, "ShaderNodeTexNoise", {"Scale": 11.0, "Detail": 12.0, "Roughness": 0.82})
    mass = C.node(nt, "ShaderNodeTexNoise", {"Scale": 1.1, "Detail": 7.0, "Roughness": 0.68})
    squash = C.node(nt, "ShaderNodeMapping", {"Vector": geo.outputs["Position"], "Scale": (0.35, 0.35, 3.4)})
    sheets = C.node(nt, "ShaderNodeTexNoise", {"Vector": squash.outputs[0], "Scale": 1.0, "Detail": 6.0, "Roughness": 0.74, "Distortion": 0.7})
    mixed = C.math_(nt, "ADD", C.math_(nt, "MULTIPLY", grain.outputs["Fac"], 0.5), C.math_(nt, "ADD", C.math_(nt, "MULTIPLY", mass.outputs["Fac"], 0.42), C.math_(nt, "MULTIPLY", sheets.outputs["Fac"], 0.08)))
    tone = C.node(nt, "ShaderNodeMapRange", {"Value": mixed, "From Min": 0.4, "From Max": 0.6, "To Min": 0.66, "To Max": 1.26})
    pit = C.node(nt, "ShaderNodeTexVoronoi", {"Vector": geo.outputs["Position"], "Scale": 5.5})
    hole = C.node(nt, "ShaderNodeMapRange", {"Value": pit.outputs["Distance"], "From Min": 0.05, "From Max": 0.2, "To Min": 0.45, "To Max": 1.0})
    k = C.math_(nt, "MULTIPLY", tone.outputs[0], hole.outputs[0])
    mul = C.node(nt, "ShaderNodeVectorMath", {0: col, 1: C.node(nt, "ShaderNodeCombineXYZ", {0: k, 1: k, 2: k}).outputs[0]}, operation="MULTIPLY")
    nt.links.new(mul.outputs[0], b.inputs["Base Color"])
    rough = C.math_(nt, "ADD", C.math_(nt, "MULTIPLY", mixed, 1.0), C.math_(nt, "MULTIPLY", pit.outputs["Distance"], 0.45))
    bump = C.node(nt, "ShaderNodeBump", {"Strength": 0.85, "Distance": 0.085, "Height": rough})
    nt.links.new(bump.outputs[0], b.inputs["Normal"])


mud = C.material("silt", silt)


def ring(at, r, z, seed, rough=0.017):
    """the outline of one level: a circle worn unevenly, with a few broad bulges and fine nicks"""
    g = np.random.default_rng(seed)
    a = np.linspace(0, 2 * math.pi, N, endpoint=False)
    wob = 1 + rough * np.convolve(g.normal(size=N + 4), np.ones(5) / 5, "valid") * 2.2
    for _ in range(3):
        wob += rough * 0.7 * math.sqrt(2) * np.sin(a * g.integers(2, 6) + g.uniform(0, 6.3))
    return [(at.x + r * w * math.cos(t), at.y + r * w * math.sin(t), z) for t, w in zip(a, wob)]


def band(name, at, z0, z1, colour, part, seed, k=0):
    """one year: a dark parting where it begins, then its own silt in two or three uneven sheets"""
    g = np.random.default_rng(seed + 900)
    seam = min(0.06, (z1 - z0) * 0.32)
    cuts = [z0, z0 + seam * 0.55, z0 + seam]
    cuts += list(np.linspace(z0 + seam, z1, max(2, int((z1 - z0) / 0.34) + 2))[1:])
    verts, cols, up_ = [], [], []
    for j, z in enumerate(cuts):
        m = 0.55 if j < 2 else 1.0 + float(g.uniform(-0.09, 0.08))
        inset = 0.988 if j == 1 else 1.0
        verts += ring(at, R * inset, z, seed * 7 + j, 0.0065)
        cols += [colour * m] * N
        up_ += [255 * (z - z0) / (z1 - z0)] * N
    faces = [(q * N + i, q * N + (i + 1) % N, (q + 1) * N + (i + 1) % N, (q + 1) * N + i) for q in range(len(cuts) - 1) for i in range(N)]
    C.mesh(name, verts, faces, mud, colours=np.array(cols), g=[k] * len(verts), b=up_, part=part, smooth=False)


def disc(name, at, r, z, colour, part, mat=None):
    """the top: flat, its grain left to the material"""
    verts = [(at.x, at.y, z)] + ring(at, r, z, 8, 0.0065 if mat is None else 0.0)
    C.mesh(name, verts, [(0, 1 + i, 1 + (i + 1) % N) for i in range(N)], mat or mud, colours=np.array([colour] * len(verts)), part=part)


right, up, _ = C.axes()
slab_at, stack_at = right * -4.6, right * 4.6
slab_h = SLAB[2] * K
band("1958", slab_at, 0.0, slab_h, shade(SLAB[3]), 1, 11)
disc("1958 top", slab_at, R, slab_h, shade(SLAB[3]) * 1.12, 1)
z, layers = 0.0, []
for k, r in enumerate(back[:SHOW], 1):
    z1 = z + r[2] * K
    band(f"year {r[0]}", stack_at, z, z1, shade(r[3]), 2, 100 + k, k)
    layers.append({"year": r[0], "load": r[2], "kg": r[3], "z0": round(z, 3), "z1": round(z1, 3)})
    z = z1


def stand(nt, o):
    C.principled(nt, o, 0.9, 0.08).inputs["Base Color"].default_value = (*C.lin("#34322e"), 1)


wood = C.material("stand", stand)
for k, at in enumerate((slab_at, stack_at)):
    verts = ring(at, R + 0.55, -0.55, 1) + ring(at, R + 0.55, 0.0, 1)
    C.mesh(f"stand {k}", verts, [(i, (i + 1) % N, N + (i + 1) % N, N + i) for i in range(N)], wood, part=1)
    disc(f"stand top {k}", at, R + 0.55, -0.001, np.zeros(3), 1, wood)

C.lights(S, 4.0)
tall = max(z, slab_h)
pts = [at + right * s * (R + 0.6) + Vector((0, 0, h)) for at in (slab_at, stack_at) for s in (-1, 1) for h in (-0.55, tall + 1.2)]
pts += [at + Vector((0, -(R + 0.6), -0.55)) for at in (slab_at, stack_at)]
project, ppu = C.eye(S, pts, pad=0.03)
solid = [o for o in S.collection.objects if o.type == "MESH"]
growing = [o for o in solid if o.name.startswith("year ")]


def only(shown, path):
    for o in solid:
        o.hide_render = o not in shown
    C.render(S, out / path)


only([o for o in solid if o not in growing], "river.png")
only(growing, "river-col.png")
# the top face of the growing column, alone, at the height of the stand
disc("cap", stack_at, R, 0.0, np.array(C.lin("#e0cd9f")), 4)
solid.append(S.collection.objects["cap"])
only([S.collection.objects["cap"]], "river-cap.png")

geo = {
    "need": need,
    "slab": {"year": 1958, "load": SLAB[2], "top": project(slab_at + Vector((0, 0, slab_h)))},
    "stack": {"base": project(stack_at), "per": round(project(stack_at)[1] - project(stack_at + Vector((0, 0, 1)))[1], 4), "x": project(stack_at)[0], "rx": round(R * ppu, 2), "ry": round(R * ppu * math.sin(math.radians(C.EL)), 2)},
    "layers": layers,
    "k": K,
}
(out / "river.json").write_text(json.dumps(geo), encoding="utf8")
print("river need", need, "years; total", round(sum(r[2] for r in back[:need]), 2), "vs 1958", SLAB[2], "| shown", SHOW, "height", round(z, 2))
