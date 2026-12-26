"""Packs the ground, the lake and the lines of the First Bend for the opening scene.

    python -I tools/bend/pack.py <first-bend data folder> <out folder>

Heights are kept to 2 m and coded as the other landscape's are (each as its step from left + up - corner,
zigzag, low bytes first, then high), so scripts/bend/ground.ts reads both blocks the same way.
"""
import gzip, json, sys
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
sys.path.insert(0, str(Path(__file__).parent))
from grids import unpack as read

SRC, OUT = Path(sys.argv[1]), Path(sys.argv[2])
unpack = lambda kind, name: read(SRC, kind, name)
rd = lambda p: json.loads((SRC / p).read_text(encoding="utf8"))

def pack(a, name, step=2.0, base=1000.0):
    v = np.rint((a - base) / step).astype("i8"); p = np.pad(v, ((1, 0), (1, 0)))
    d = p[1:, 1:] - p[1:, :-1] - p[:-1, 1:] + p[:-1, :-1]
    z = np.where(d >= 0, 2 * d, -2 * d - 1).ravel(); assert z.max() < 65536
    raw = np.concatenate([z & 255, z >> 8]).astype("u1").tobytes()
    (OUT / name).write_bytes(gzip.compress(raw, 9, mtime=0)); print(name, a.shape, (OUT / name).stat().st_size // 1024, "KB")
    return {"w": a.shape[1], "h": a.shape[0], "step": step, "base": base}

meta = {}
z, m = unpack("grid", "main_120"); meta["main"] = pack(z, "main.gz") | {"cell": 120, "nw": m["local_nw_corner_m"]}
s, m = unpack("grid", "south_480"); meta["south"] = pack(s, "south.gz", 4.0) | {"cell": 480, "nw": m["local_nw_corner_m"]}
# where the lake would stand: spread over the shore by a cell, for the shader finds the shore itself
l, m = unpack("flood", "level_main_120")
l = nd.minimum_filter(l, 3); l = np.where(l > 2990, 2990, np.maximum(l, 1790))
meta["lake"] = pack(l[::2, ::2], "lake.gz", 10.0) | {"cell": 240, "nw": m.get("local_nw_corner_m", meta["main"]["nw"])}

km = lambda pts, k=1: [[round(p[0] / 1000, 2), round(p[1] / 1000, 2), round(p[2])] for p in pts[::k]]
box = (-24.2, -50.0, 40.0, 61.0)
inside = lambda p, b=box: b[0] <= p[0] <= b[2] and b[1] <= p[1] <= b[3]
up, dn, vl = rd("lines/jinsha_above_shigu.json"), rd("lines/jinsha_below_shigu.json"), rd("lines/wide_valley.json")
river = km(up["points"]) + km(dn["points"], 2)
big = (-55.8, -202, 80.8, 64.8)
route = lambda f, k=2: km(rd(f"routes/{f}.json")["drawn"][-1 if f == "kong_2012" else 0]["points"], k)
lines = {
    "river": [p for p in river if inside(p, big)],
    "valley": km(vl["points"]), "sill": vl["sill_point"],
    "kong": route("kong_2012", 3),
    "clark": sum([km(d["points"], 3) for d in rd("routes/clark_2004.json")["drawn"]], []),
}
wall = rd("flood/levels.json")["wall"]; o = rd("lines/wide_valley.json")["origin_utm"]
lines["wall"] = [[round((x - o[0]) / 1000, 3), round((y - o[1]) / 1000, 3), round(h)] for x, y, h in wall["ground"]]
cells = [r.split(",") for r in Path(sys.argv[3]).read_text(encoding="utf-8-sig").split()][1:] if len(sys.argv) > 3 else []
meta["lakes"] = [[int(c[0]), float(c[1]), float(c[2])] for c in cells]
Path("src/data/forms/bend-scene.json").write_text(json.dumps({"meta": meta, "lines": lines}, separators=(",", ":")), encoding="utf8")
print("lines", Path("src/data/forms/bend-scene.json").stat().st_size // 1024, "KB", {k: len(v) for k, v in lines.items() if isinstance(v, list)}, len(rd("routes/clark_2004.json")["drawn"]))
