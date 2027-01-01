"""Packs the rendered keyframes for the browser. Per keyframe: the picture as AVIF, the mesh the browser moves it on
(two grids of disparities in 4095 steps, second differences, zigzagged, gzipped) and a map of the pixels at silhouettes. Per set: one JSON with the cameras, where the vapour
and dust stand, and the lines the browser draws itself.

    python -I -X utf8 tools/water/film/pack.py [campus canyon hall]
"""
import gzip
import json
import sys
from pathlib import Path

import numpy as np
from numpy.lib.stride_tricks import sliding_window_view
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
SRC, OUT = ROOT / ".astro/water/plates", ROOT / "public/water/plates"
SETS = {"campus": ["meter", "onsite", "dry", "grid"], "canyon": ["dam"], "hall": ["room", "yard"]}
GRID = {"wide": (320, 180), "tall": (180, 320)}
STEPS = 4095  # steps of disparity between nothing and the nearest thing


def mesh(disp, near, gx, gy):
    """The grid the browser stands up, and which pixels belong behind.

    Each corner has a disparity (in units of the nearest thing); a corner beside a silhouette has two, the near surface's
    and the background's. A cell with two at all four corners is drawn twice, and the map says which of its pixels go on
    the far sheet (255; 128 for the first ring outside the edge, whose colour is mixed with what stands in front)."""
    h, w = disp.shape
    own = disp * near
    x = np.clip(np.rint(np.arange(gx + 1) * w / gx - 0.5), 0, w - 1).astype(int)
    y = np.clip(np.rint(np.arange(gy + 1) * h / gy - 0.5), 0, h - 1).astype(int)
    at = np.ix_(y, x)
    r = int(np.ceil(w / gx))

    def most(a, k):
        best = np.pad(a, k, mode="edge")
        for axis in (0, 1):
            best = sliding_window_view(best, 2 * k + 1, axis=axis).max(-1)
        return best

    def box(a, k):
        c = np.pad(a, ((k + 1, k), (k + 1, k))).cumsum(0).cumsum(1)
        n = 2 * k + 1
        return c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n]

    # where a surface ends: a step between neighbouring pixels far larger than the steps on either side of it
    edge = np.zeros((h, w), bool)
    for axis in (0, 1):
        o, e = np.moveaxis(own, axis, 1), np.moveaxis(edge, axis, 1)
        d = np.abs(np.diff(o, axis=1))
        side = np.pad(d, ((0, 0), (1, 1)), mode="edge")
        jump = (d > 0.002 + 0.03 * np.maximum(o[:, 1:], o[:, :-1])) & (d > 2.5 * np.minimum(side[:, :-2], side[:, 2:]) + 0.001)
        e[:, :-1] |= jump
        e[:, 1:] |= jump

    fx, fy = (np.arange(w) + 0.5) * gx / w, (np.arange(h) + 0.5) * gy / h
    ix, iy = np.minimum(fx.astype(int), gx - 1), np.minimum(fy.astype(int), gy - 1)
    tx, ty = fx - ix, (fy - iy)[:, None]

    def across(g):
        return (g[np.ix_(iy, ix)] * (1 - tx) + g[np.ix_(iy, ix + 1)] * tx) * (1 - ty) + (g[np.ix_(iy + 1, ix)] * (1 - tx) + g[np.ix_(iy + 1, ix + 1)] * tx) * ty

    exact = own[at]
    beside = most(edge, r)[at]
    hi, lo = most(own, r)[at], -most(-own, r)[at]
    front = np.where(beside, hi, exact)
    behind = most(edge, r) & (own < (across(front) + across(np.where(beside, lo, exact))) / 2)
    count = box(behind.astype("d"), 2 * r + 1)[at]
    total = box(np.where(behind, own, 0.0), 2 * r + 1)[at]
    back = np.where(beside, np.minimum(np.where(count > 0.5, total / np.maximum(count, 1), lo), front), exact)

    def quantise(a):
        q = np.clip(np.rint(a * STEPS), 0, STEPS).astype(np.int64)
        q[a > 0] = np.maximum(q[a > 0], 1)
        return q

    def encode(a):
        # on a flat surface disparity runs evenly across and down the picture, so second differences are nearly all zero
        d = np.diff(np.diff(a, axis=1, prepend=0), axis=0, prepend=0)
        return np.where(d >= 0, 2 * d, -2 * d - 1).astype("<u2").tobytes()

    q = quantise(front)
    qb = np.minimum(quantise(back), q)
    two = (q - qb) > 0.125 + 0.04 * q  # the browser makes the same test (in its units, sixteen times these)
    cells = two[:-1, :-1] & two[:-1, 1:] & two[1:, :-1] & two[1:, 1:]
    hidden = cells[np.ix_(iy, ix)] & (own * STEPS < (across(q) + across(qb)) / 2)
    ring = hidden & (most(own, 1) * 0.93 - 0.003 > own)
    data = encode(q) + encode(q - qb)
    return data, np.where(ring, 128, np.where(hidden, 255, 0)).astype("u1")


def pack(tag, i, key, quality):
    Image.open(SRC / f"{tag}-{i}.png").convert("RGB").save(OUT / f"{tag}-{i}.avif", quality=quality, speed=3)
    z = np.load(SRC / f"{tag}-{i}-d.npz")
    gx, gy = GRID["tall" if "-tall" in tag else "wide"]
    data, marks = mesh(z["disp"], key["near"], gx, gy)
    (OUT / f"{tag}-{i}.bin").write_bytes(gzip.compress(data, 9, mtime=0))
    Image.fromarray(marks, "L").save(OUT / f"{tag}-{i}-h.png", optimize=True)
    mark = z["mark"]
    if (mark > 8).any():
        Image.fromarray(mark, "L").save(OUT / f"{tag}-{i}-m.avif", quality=80, speed=3)
        key["mask"] = 1
    key["grid"] = [gx, gy]


def main(name):
    OUT.mkdir(parents=True, exist_ok=True)
    for shot in SETS[name]:
        for old in OUT.glob(f"{shot}*-[0-9]*"):
            old.unlink()
    doc = {"shots": {}}
    total = 0
    for shot in SETS[name]:
        for tag in (shot, shot + "-tall"):
            f = SRC / f"{tag}.json"
            if not f.exists():
                print("missing", tag)
                continue
            j = json.loads(f.read_text(encoding="utf8"))
            for k in ("emitters", "lines", "sun", "marks"):
                if k in j:
                    doc[k] = j[k]
            for i, key in enumerate(j["keys"]):
                pack(tag, i, key, 47)
            if tag == shot:
                # the small picture shown until the frames arrive, and where there is no WebGL
                mid = SRC / f"{tag}-{min(range(len(j['keys'])), key=lambda k: abs(j['keys'][k]['p'] - 0.5))}.png"
                Image.open(mid).convert("RGB").resize((960, 540), Image.LANCZOS).save(OUT.parent / f"still-{shot}.avif", quality=50, speed=3)
            doc["shots"][tag] = {"w": j["w"], "h": j["h"], "overscan": j["overscan"], "keys": j["keys"], "path": j["path"]}
            size = sum(p.stat().st_size for p in OUT.glob(f"{tag}-[0-9]*"))
            total += size
            print(tag, len(j["keys"]), "frames", size // 1024, "KB")
    (OUT / f"{name}.json").write_text(json.dumps(doc, separators=(",", ":")), encoding="utf8", newline="\n")
    print("total", total // 1024, "KB; json", (OUT / f"{name}.json").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    for n in sys.argv[1:] or list(SETS):
        main(n)
