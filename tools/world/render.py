"""Renders the school-closures table as separate tiles from one orthographic view, so the page can lay
them out as a city and light any share of each building's windows.

    uv run --offline --no-project --python 3.13 --with "bpy>=5,<5.3" python -I -X utf8 tools/world/render.py <work folder> [--quick]

Per tile: dark (windows unlit), lit (every window lit, with its spill) and mask (R = window rank, G = window).
Neighbouring blocks stand around each tile for their shadows and light but are not seen by the camera."""
import bpy, json, sys, time
import numpy as np
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dio, mats, school, blocks  # noqa: E402

args = sys.argv[1:]
OUT = Path(args[0]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
QUICK = "--quick" in args
ONLY = [a for a in args[1:] if not a.startswith("--")]
W, D = school.TILE_W, school.TILE_D
BOX = ((-W / 2, -D / 2, 0.0), (W / 2, D / 2, 24.0))
PPM, HERO_PPM = 8.0, 26.0
t0 = time.time()


def stratify(mesh, rng):
    """Ranks of the windows the camera sees run evenly from 0 to 1, so a share s lights exactly s of them."""
    d = np.array(dio.basis()[2])
    seen = []
    for i, f in enumerate(mesh.f):
        p = [np.array(mesh.v[k]) for k in f[:3]]
        if np.dot(np.cross(p[1] - p[0], p[2] - p[0]), d) < 0:
            seen.append(i)
    for rank, k in enumerate(rng.permutation(len(seen))):
        mesh.attr[seen[k]] = (rank + 0.5) / len(seen)


def build(kind, seed, camera=True, at=(0.0, 0.0)):
    """One tile: a school block of a given type, or a block of houses."""
    rng = np.random.default_rng(seed)
    ox, oy = at
    objs, lamps = [], []

    def put(mesh, x, y):
        o = mesh.object(f"o{len(bpy.data.objects)}", M)
        o.location = (x, y, 0)
        o.visible_camera = camera
        objs.append(o)

    if kind.startswith("s"):
        t = school.TYPES[int(kind[1:])]
        ground, l2 = school.lot_block(t, rng, int(kind[1:]))
        shell, glass, l1 = school.school(t, rng)
        stratify(glass, rng)
        sx, sy = ox - school.STREET / 2, oy - 1.0
        put(ground, ox, oy)
        put(shell, sx, sy)
        put(glass, sx, sy)
        lamps = [(p[0] + sx, p[1] + sy, p[2]) for p in l1] + [(p[0] + ox, p[1] + oy, p[2]) for p in l2]
    else:
        ground, glass, l2 = school.open_block(rng, int(kind[1:])) if kind.startswith("h") else blocks.BLOCKS[kind](rng)
        stratify(glass, rng)
        put(ground, ox, oy)
        put(glass, ox, oy)
        lamps = [(p[0] + ox, p[1] + oy, p[2]) for p in l2]
    return objs, lamps


def windows(objs, material):
    for o in objs:
        for slot in o.material_slots:
            if slot.material and slot.material.name.startswith("glass"):
                slot.material = M[material]


def shot(name, ppm, centre_objs, around, kind_seed):
    S = bpy.context.scene
    size, origin = dio.ortho(BOX[0], BOX[1], ppm)
    for layer in ("dark", "lit", "mask"):
        saved = []
        if layer == "mask":
            for o in bpy.context.scene.collection.objects:
                if o.type != "MESH":
                    continue
                for slot in o.material_slots:
                    saved.append((slot, slot.material))
                    glazed = slot.material.name.startswith("glass")
                    slot.material = M["mask-window" if glazed else "mask-solid"]
            S.view_settings.view_transform = "Raw"
            S.view_settings.look = "None"
            S.view_settings.exposure = 0
            S.cycles.samples, S.cycles.use_denoising, S.cycles.use_adaptive_sampling = 24, False, False
        else:
            # around: the neighbours keep a few windows on in both lightings
            windows(centre_objs, "glass-lit" if layer == "lit" else "glass")
            S.view_settings.view_transform = "AgX"
            S.view_settings.look = "AgX - Medium High Contrast"
            S.view_settings.exposure = 0.1
            S.cycles.samples, S.cycles.use_denoising, S.cycles.use_adaptive_sampling = (48 if QUICK else 220), True, True
        S.render.filepath = str(OUT / f"{name}-{layer}.png")
        bpy.ops.render.render(write_still=True)
        for slot, mat in saved:
            slot.material = mat
    print(name, size, origin, f"{time.time() - t0:.0f}s", flush=True)
    return size, origin


bpy.ops.wm.read_factory_settings(use_empty=True)
M = mats.library()
dio.cycles(220)
sky = dio.Sky()
sky.set("#45598f", "#eb9c78", 0.78, "#ff9a58", 3.1, 15, 52)

meta = dict(tile=[W, D], az=28, el=34, ppm=PPM, heroPpm=HERO_PPM, tiles={})
kinds = [f"s{i}" for i in range(6)] + [f"h{i}" for i in range(4)] + list(blocks.BLOCKS)
for n, kind in enumerate(kinds):
    if ONLY and kind not in ONLY:
        continue
    for o in [o for o in bpy.context.scene.collection.objects if o.type == "MESH" or o.name.startswith("lamp")]:
        bpy.data.objects.remove(o, do_unlink=True)
    centre, lamps = build(kind, 100 + n)
    around = []
    for i, (dx, dy) in enumerate(((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, 1), (-1, 1), (1, -1))):
        # the line runs on through the neighbours either side, so its shadows and lamps match
        objs, more = build("r0" if kind == "r0" and dy == 0 else f"h{(n + i) % 4}", 300 + i, camera=False, at=(dx * W, dy * D))
        around += objs
        lamps += more
    for o in bpy.context.scene.collection.objects:
        if o.type == "MESH":
            for slot in o.material_slots:
                if slot.material and slot.material.name == "bulb":
                    slot.material = M["bulb-on"]
    for p in lamps:
        dio.point_light(p, "#ffbe76", 230, 0.3)
    size, origin = shot(kind, PPM, centre, around, n)
    meta["tiles"][kind] = dict(size=size, origin=origin)
    if kind == "s0":
        size, origin = shot("hero", HERO_PPM, centre, around, n)
        meta["hero"] = dict(size=size, origin=origin)
(OUT / "meta.json").write_text(json.dumps(meta))
print("done", f"{time.time() - t0:.0f}s")
