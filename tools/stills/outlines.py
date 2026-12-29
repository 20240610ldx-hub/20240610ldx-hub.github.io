"""What two studies show while their land is on its way (components/Waiting.astro): the same land in outline, seen from
where the opening begins, so that the scene comes up behind its own drawing.

    python tools/stills/outlines.py        writes src/data/forms/outlines.json

hills  lines of one distance from the eye over public/terrain/land.gz, each drawn only where nearer ground leaves it bare
city   the taller of the buildings in public/heat/town.gz, as boxes, in rows from the farthest to the nearest

Drawn 900 high with x counted from the middle of the picture, since the cameras keep their height of view and not
their width. The cameras are those of src/scripts/{journey,heat}.ts at the title.
"""
import gzip
import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
H = 900


def eye(e, a, fov, oy):
    e, a = np.array(e, float), np.array(a, float)
    f = (a - e) / np.linalg.norm(a - e)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r)
    u, t = np.cross(r, f), 1 / np.tan(fov / 2)

    def see(p):
        d = np.asarray(p, float) - e
        w = d @ f
        return np.stack([(d @ r) * t / w * H / 2, H / 2 - ((d @ u) * t / w + oy) * H / 2, w], -1)
    return see, e, f, r


def path(q):
    q = np.round(q).astype(int)
    s = f"M{q[0][0]} {q[0][1]}"
    d = np.diff(q, axis=0)
    return s + "l" + " ".join(f"{x} {y}" for x, y in d if x or y).replace(" -", "-")


def hills(e, a, fov, oy, wide, count, step):
    m = json.loads((ROOT / "src/data/terrain.json").read_text())
    gw, gh = m["w"], m["h"]
    raw = np.frombuffer(gzip.decompress((ROOT / "public/terrain/land.gz").read_bytes()), np.uint8).astype(np.int64)
    n = gw * gh
    z = raw[:n] | raw[n:] << 8
    z = np.cumsum(np.cumsum(((z >> 1) ^ -(z & 1)).reshape(gh, gw), 1), 0) / 8191 * (m["zmax"] - m["zmin"]) + m["zmin"]

    def tall(x, y):
        i, j = np.clip(x / m["sx"] * (gw - 1), 0, gw - 1.001), np.clip(y / m["sy"] * (gh - 1), 0, gh - 1.001)
        i0, j0 = i.astype(int), j.astype(int)
        fx, fy = i - i0, j - j0
        return (z[j0, i0] * (1 - fx) + z[j0, i0 + 1] * fx) * (1 - fy) + (z[j0 + 1, i0] * (1 - fx) + z[j0 + 1, i0 + 1] * fx) * fy

    see, e, f, r = eye(e, a, fov, oy)
    f2 = np.array([f[0], 0, f[2]]) / np.hypot(f[0], f[2])
    xs = np.arange(-wide, wide + 1, step, dtype=float)
    top = np.full(xs.size, 1e9)
    out = []
    for d in np.geomspace(1.7, 12.5, count):
        side = xs * d * np.tan(fov / 2) / (H / 2)
        p = e + f2 * d + side[:, None] * r
        p[:, 1] = tall(p[:, 0], p[:, 2])
        off = (p[:, 0] < 0) | (p[:, 0] > m["sx"]) | (p[:, 2] < 0) | (p[:, 2] > m["sy"])
        q = see(p)
        bare = (q[:, 1] < top - 1.5) & ~off & (q[:, 1] < H + 40)
        top = np.where(off, top, np.minimum(top, q[:, 1]))
        run, parts = [], []
        for k in range(xs.size + 1):
            if k < xs.size and bare[k]:
                run.append((q[k, 0], q[k, 1]))
            else:
                if len(run) > 3:
                    parts.append(path(np.array(run)))
                run = []
        if parts:
            out.append("".join(parts))
    return out


def city(e, a, fov, oy, wide, most, rows):
    m = json.loads((ROOT / "src/data/heat.json").read_text())["town"]
    b = np.frombuffer(gzip.decompress((ROOT / "public/heat/town.gz").read_bytes()), "<i2").reshape(-1, 7) / np.array(m, float)
    b = b[(b[:, 6] == 0)]
    see, *_ = eye(e, a, fov, oy)
    got = []
    for x, z, hw, hd, h, ang, _ in b:
        c, s = np.cos(ang), np.sin(ang)
        foot = np.array([[x + u * hw * c - v * hd * s, 0, z + u * hw * s + v * hd * c] for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        lo, hi = see(foot), see(foot + [0, h, 0])
        if lo[:, 2].min() < 0.3 or abs(lo[:, 0].mean()) > wide or lo[:, 1].min() > H + 30:
            continue
        near = int(np.argmin(lo[:, 2]))
        a1, a2 = (near + 1) % 4, (near + 3) % 4
        if lo[a1, 0] > lo[a2, 0]:
            a1, a2 = a2, a1
        far = (near + 2) % 4
        got.append(((lo[near, 1] - hi[near, 1]) * (lo[a2, 0] - lo[a1, 0]) ** 0.5, lo[:, 2].mean(),
                    path([lo[a1, :2], hi[a1, :2], hi[far, :2], hi[a2, :2], lo[a2, :2], lo[near, :2], lo[a1, :2]]) + "z"
                    + path([hi[a1, :2], hi[near, :2], hi[a2, :2]]) + path([hi[near, :2], lo[near, :2]])))
    got = sorted(sorted(got, reverse=True)[:most], key=lambda g: -g[1])
    size = -(-len(got) // rows)
    return [[g[2] for g in got[i:i + size]] for i in range(0, len(got), size)]


E1, A1 = [11.6, 1.5, 9.4], [6.2, 0.95, 3.0]
E2, A2 = [5.9, 1.95, 10.6], [9.2, 0.15, 5.2]
BACK = [a + (e - a) * 1.45 for e, a in zip(E2, A2)]            # phones stand further off
out = {
    "hills": {"wide": hills(E1, A1, 0.62, -0.04, 1150, 38, 12), "tall": hills(E1, A1, 0.86, -0.34, 230, 28, 8)},
    "city": {"wide": city(E2, A2, 0.6, -0.03, 1150, 230, 14), "tall": city(BACK, A2, 0.8, -0.36, 260, 110, 11)},
}
# the city's rows are one path each: a box hides what is behind it by being filled
f = ROOT / "src/data/forms/outlines.json"
f.write_text(json.dumps(out, separators=(",", ":")) + "\n")
for k, v in out.items():
    for w, x in v.items():
        s = json.dumps(x)
        print(k, w, len(x), "rows", len(s) // 1024, "kB,", len(gzip.compress(s.encode())) // 1024, "kB gzipped")
