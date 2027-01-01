"""Elevation and sea floor for the opening, from the public Terrain Tiles on AWS Open Data
(Tilezen/Mapzen "terrarium" PNGs: SRTM, ETOPO1 and others; credited on the page).

    python -I -X utf8 tools/supply/dem.py <out-dir>

Writes <out-dir>/<name>.npy (metres, Web Mercator rows from the north) and <name>.json with the extent.
Nothing drawn from these carries a border: they are heights of the ground and the sea floor only.
"""
import io
import json
import math
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
# name: (zoom, west, south, east, north)
AREAS = {
    "strait": (10, 53.6, 23.6, 59.2, 28.4),
    "arabia": (7, 24.0, 6.0, 68.0, 42.0),
    "port": (13, 49.95, 26.55, 50.35, 26.83),
    "coast": (10, 49.0, 25.6, 51.4, 27.8),
    "west": (9, 47.0, 23.6, 54.3, 30.6),
}


def xy(lon, lat, z):
    n = 2 ** z
    x = (lon + 180) / 360 * n
    y = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n
    return x, y


def tile(z, x, y, cache):
    f = cache / f"{z}-{x}-{y}.png"
    if not f.exists():
        for i in range(5):
            try:
                with urllib.request.urlopen(urllib.request.Request(URL.format(z=z, x=x, y=y), headers={"User-Agent": "research-fetch/1.0"}), timeout=90) as r:
                    data = r.read()
                break
            except Exception:
                if i == 4:
                    raise
                time.sleep(3 * (i + 1))
        f.write_bytes(data)
    a = np.asarray(Image.open(io.BytesIO(f.read_bytes())).convert("RGB"), dtype=np.float32)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def main():
    out = Path(sys.argv[1])
    only = sys.argv[2:]
    cache = out / "tiles"
    cache.mkdir(parents=True, exist_ok=True)
    for name, (z, w, s, e, n) in AREAS.items():
        if only and name not in only:
            continue
        x0, y0 = xy(w, n, z)
        x1, y1 = xy(e, s, z)
        xs, ys = range(int(x0), int(x1) + 1), range(int(y0), int(y1) + 1)
        with ThreadPoolExecutor(8) as pool:
            got = {(x, y): pool.submit(tile, z, x, y, cache) for x in xs for y in ys}
        mosaic = np.zeros((len(ys) * 256, len(xs) * 256), np.float32)
        for (x, y), job in got.items():
            mosaic[(y - ys[0]) * 256:(y - ys[0] + 1) * 256, (x - xs[0]) * 256:(x - xs[0] + 1) * 256] = job.result()
        # cut to the box asked for
        px0, py0 = int(round((x0 - xs[0]) * 256)), int(round((y0 - ys[0]) * 256))
        px1, py1 = int(round((x1 - xs[0]) * 256)), int(round((y1 - ys[0]) * 256))
        a = mosaic[py0:py1, px0:px1]
        np.save(out / f"{name}.npy", a)
        (out / f"{name}.json").write_text(json.dumps({"z": z, "w": w, "s": s, "e": e, "n": n, "width": a.shape[1], "height": a.shape[0]}), encoding="utf-8")
        print(name, a.shape, len(got), "tiles", float(a.min()), float(a.max()), flush=True)


if __name__ == "__main__":
    main()
