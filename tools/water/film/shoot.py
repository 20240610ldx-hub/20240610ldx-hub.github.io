"""Renders the shots of a set: each keyframe as a picture and as disparity plus a mark, with the camera that saw it.

Keyframes go where they are needed. Between any two, the view from half way along is traced, and if too much of it is
seen by neither, another keyframe is put there. The browser flies the authored path and moves the frames to suit.

    <set>.py SHOTS [--test] [--plan] [--res 1600x900] [--spp 128] [--kf 0,2] [--tall] [--suffix x] [--resume]
"""
import argparse
import math
import time
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import lib
from lib import Camera, catmull, put_json, render_color

OUT = Path(__file__).resolve().parents[3] / ".astro/water/plates"
FAR = 9000.0


def lens_tan(lens, over, res, tall):
    """half the width and height of the view at unit distance"""
    w, h = res
    if tall:
        ty = 18 * over / lens
        return ty * w / h, ty
    tx = 18 * over / lens
    return tx, tx * h / w


class Sight:
    """how much of a view is seen by the keyframes on either side of it. One tree of the solid things: what is too slight to
    hide anything (pebbles, shrubs, people) and what the browser draws itself (vapour, wires, lattice) are left out"""

    SLIGHT = {"pebble", "tuft", "brittle", "creosote", "person", "bush", "saguaro", "paloverde"}

    def __init__(self, res, over, tall, tree=None, grid=(56, 32)):
        self.res, self.over, self.tall = res, over, tall
        self.grid = (grid[1], grid[0]) if tall else grid
        self.tree = tree or self.solid()

    @classmethod
    def solid(cls):
        bpy.context.view_layer.update()
        dg = bpy.context.evaluated_depsgraph_get()
        V, F, n, cache = [], [], 0, {}
        for o in lib.S.collection.all_objects:
            name = o.name.split(".")[0]
            if o.type != "MESH" or o.get("volume") or not o.visible_camera or name in cls.SLIGHT or (name == "rock" and max(o.scale) < 2.5):
                continue
            key = o.name if o.modifiers else o.data.name
            if key not in cache:
                me = o.evaluated_get(dg).to_mesh() if o.modifiers else o.data
                me.calc_loop_triangles()
                co = np.empty(len(me.vertices) * 3, "f"); me.vertices.foreach_get("co", co)
                tri = np.empty(len(me.loop_triangles) * 3, "i"); me.loop_triangles.foreach_get("vertices", tri)
                cache[key] = (co.reshape(-1, 3), tri.reshape(-1, 3))
            co, tri = cache[key]
            M = np.array(o.matrix_world, "f")
            V.append(co @ M[:3, :3].T + M[:3, 3]); F.append(tri + n); n += len(co)
        F = np.vstack(F)
        print(f"coverage tree: {len(F) / 1e6:.2f} M triangles", flush=True)
        return BVHTree.FromPolygons(np.vstack(V).tolist(), F.tolist(), all_triangles=True)

    def cast(self, o, d, far=FAR):
        return self.tree.ray_cast(o, d, far)[0]

    def view(self, key):
        pos, tgt, lens = key
        f = (Vector(tgt) - Vector(pos)).normalized()
        r = f.cross(Vector((0, 0, 1))).normalized()
        tx, ty = lens_tan(lens, self.over, self.res, self.tall)
        return Vector(pos), r, r.cross(f), f, tx, ty

    def sees(self, v, P):
        pos, r, u, f, tx, ty = v
        d = P - pos
        z = d.dot(f)
        if z <= 0.3 or abs(d.dot(r)) > z * tx or abs(d.dot(u)) > z * ty:
            return False
        L = d.length
        hit = self.cast(pos, d / L, L + 1)
        return hit is None or (hit - pos).length >= L - (0.015 * L + 0.1)

    def holes(self, a, b, mid):
        """the share of the middle view that neither end can see"""
        va, vb = self.view(a), self.view(b)
        pos, r, u, f, tx, ty = self.view(mid)
        tx, ty = tx / self.over, ty / self.over  # what the reader is shown
        gx, gy = self.grid
        lost = 0
        for j in range(gy):
            ny = 1 - 2 * (j + 0.5) / gy
            for i in range(gx):
                nx = 2 * (i + 0.5) / gx - 1
                P = self.cast(pos, (f + r * nx * tx + u * ny * ty).normalized())
                if P is not None and not self.sees(va, P) and not self.sees(vb, P):
                    lost += 1
        return lost / (gx * gy)


def plan(keys, shot, sight):
    """the places of the keyframes: start with a few, then halve whichever gap loses the most until none loses too much"""
    n0, most, worst = shot.get("n", 5), shot.get("most", 24), shot.get("holes", 0.012)
    at = lambda p: catmull(keys, p)
    ps = [i / (n0 - 1) for i in range(n0)]
    seen = {}
    while True:
        for a, b in zip(ps, ps[1:]):
            if (a, b) not in seen:
                seen[(a, b)] = sight.holes(at(a), at(b), at((a + b) / 2))
        gaps = [seen[(a, b)] for a, b in zip(ps, ps[1:])]
        i = int(np.argmax(gaps))
        if gaps[i] <= worst or len(ps) >= most:
            break
        ps.insert(i + 1, (ps[i] + ps[i + 1]) / 2)
    return [(p, *at(p)) for p in ps], gaps


def clearance(keys, sight, steps=120):
    """how near the camera comes to anything solid along its path, and where: a flight through a wall gives it away"""
    dirs = [Vector((x, y, z)).normalized() for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) if x or y or z]
    best = (1e9, 0.0)
    for k in range(steps + 1):
        pos = Vector(catmull(keys, k / steps)[0])
        for d in dirs:
            hit = sight.cast(pos, d, 60.0)
            if hit is not None and (hit - pos).length < best[0]:
                best = ((hit - pos).length, k / steps)
    return best


def pack_data(exr, out_npz):
    """the float render kept as numbers: pack.py cuts the browser's mesh from them. Returns the nearest distance seen"""
    img = bpy.data.images.load(str(exr))
    w, h = img.size
    a = np.empty(w * h * 4, "f")
    img.pixels.foreach_get(a)
    bpy.data.images.remove(img)
    Path(exr).unlink()
    a = a.reshape(h, w, 4)[::-1]  # top row first, as the browser reads pictures
    disp = np.clip(a[..., 0], 0, 1) * (1 / 0.5 - 1 / FAR) + 1 / FAR
    disp[a[..., 0] <= 0] = 0.0  # the sky: nothing there
    np.savez_compressed(out_npz, disp=disp.astype("f"), mark=(np.clip(a[..., 1], 0, 1) * 255 + 0.5).astype("u1"))
    return float(1.0 / np.percentile(disp, 99.99)) * 0.96


def run(argv, build, SHOTS, name):
    ap = argparse.ArgumentParser()
    ap.add_argument("shots")
    ap.add_argument("--test", action="store_true")
    ap.add_argument("--plan", action="store_true", help="only say where the keyframes would go")
    ap.add_argument("--res")
    ap.add_argument("--spp", type=int)
    ap.add_argument("--kf")
    ap.add_argument("--at", type=float, help="render only the view at this place on the path, to check the browser's against")
    ap.add_argument("--tall", action="store_true")
    ap.add_argument("--suffix", default="")
    ap.add_argument("--resume", action="store_true")
    a = ap.parse_args(argv)
    res = tuple(int(x) for x in a.res.split("x")) if a.res else ((720, 1280) if a.tall else (1600, 900))
    spp = a.spp or 144
    if a.test:
        res, spp = (res[0] * 3 // 5, res[1] * 3 // 5), a.spp or 48
    names = list(SHOTS) if a.shots == "all" else a.shots.split(",")
    OUT.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    lib.setup(res, spp)
    meta = build() or {}
    print(f"built {name} in {time.time() - t0:.1f}s", flush=True)
    cam = Camera(*res)
    if a.tall:
        cam.o.data.sensor_fit = "VERTICAL"
        cam.o.data.sensor_height = 36

    todo, tree = [], None
    for shot in names:
        d = SHOTS[shot]
        keys = d["keys"]
        if a.tall:
            keys = d.get("tall") or [(p, pos, tgt, lens * 0.8) for p, pos, tgt, lens in keys]
        elif d.get("pan"):  # on wide screens the words stand to the left: turn so that the subject sits right of them
            c, sn = math.cos(math.radians(d["pan"])), math.sin(math.radians(d["pan"]))
            keys = [(p, pos, (pos[0] + c * (t[0] - pos[0]) - sn * (t[1] - pos[1]), pos[1] + sn * (t[0] - pos[0]) + c * (t[1] - pos[1]), t[2]), lens) for p, pos, t, lens in keys]
        tag = shot + ("-tall" if a.tall else "") + a.suffix
        path = []
        for p, pos, tgt, lens in keys:
            tx, ty = lens_tan(lens, 1.0, res, a.tall)
            path.append({"p": p, "at": [pos[0], pos[2], -pos[1]], "to": [tgt[0], tgt[2], -tgt[1]], "tx": round(tx, 6), "ty": round(ty, 6)})
        if a.at is not None:
            cam.aim(*catmull(keys, a.at))
            e = d.get("exposure", 0.0)
            lib.S.view_settings.exposure = e[0] + (e[1] - e[0]) * a.at if isinstance(e, tuple) else e
            render_color(OUT / f"{tag}-at.png")
            continue
        t = time.time()
        tree = tree or Sight.solid()
        sight = Sight(res, cam.overscan, a.tall, tree)
        near_, at_ = clearance(keys, sight)
        frames, gaps = plan(keys, d, sight)
        print(f"{tag}: {len(frames)} keyframes, worst gap loses {100 * max(gaps):.1f}%, mean {100 * float(np.mean(gaps)):.1f}%, nearest {near_:.2f} m at p={at_:.2f} ({time.time() - t:.0f}s)", flush=True)
        todo.append((tag, d, frames, path))
    if a.plan or a.at is not None:
        return

    plans, done = [], []
    for tag, d, frames, path in todo:
        idx = [int(x) for x in a.kf.split(",")] if a.kf else ([0] if a.test else range(len(frames)))
        records = []
        for i, (p, pos, tgt, lens) in enumerate(frames):
            if i not in idx:
                continue
            cam.aim(pos, tgt, lens)
            rec = cam.record()
            rec.update(p=round(p, 5), far=FAR)
            records.append(rec)
            png = OUT / f"{tag}-{i}.png"
            if not (a.resume and png.exists()):
                t = time.time()
                e = d.get("exposure", 0.0)
                lib.S.view_settings.exposure = e[0] + (e[1] - e[0]) * p if isinstance(e, tuple) else e
                render_color(png)
                print(f"{tag}-{i}: colour {time.time() - t:.1f}s", flush=True)
            plans.append((tag, i, (pos, tgt, lens), rec))
        done.append((tag, records, len(frames), path))
    with lib.data_mode(0.5, FAR, (res[0] // 2, res[1] // 2)) as data:
        for tag, i, pose, rec in plans:
            npz, exr = OUT / f"{tag}-{i}-d.npz", OUT / f"{tag}-{i}-d.exr"
            if not (a.resume and npz.exists()):
                cam.aim(*pose)
                data.render(exr)
                rec["near"] = round(pack_data(exr, npz), 3)
            else:
                rec["near"] = round(float(1.0 / np.percentile(np.load(npz)["disp"], 99.99)) * 0.96, 3)
            print(f"{tag}-{i}: depth, near {rec['near']}", flush=True)
    for tag, records, n, path in done:
        if len(records) == n:
            put_json(OUT / f"{tag}.json", {"w": res[0], "h": res[1], "overscan": cam.overscan, "keys": records, "path": path, **meta})
