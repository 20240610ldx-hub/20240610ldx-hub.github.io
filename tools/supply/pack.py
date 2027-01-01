"""Packs the baked terrain for the page: for each region one greyscale AVIF of three planes stacked (sun, sky,
height), and the numbers that place it in the world.

    python -I -X utf8 tools/supply/pack.py <dem-dir>

Planes are stored as grey images so that no chroma subsampling mixes them. Height is a signed square root with a
gap around sea level, so that lossy coding cannot carry a shore across it:
    v = 128 ± (12 + sqrt(|h| / 6000) * 115)
Sun is divided by its value on flat ground (so 1 = flat), then stored as sqrt(x / 3); sky as x / 1.2.
"""
import io
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parents[2] / "public/supply"
OUT.mkdir(parents=True, exist_ok=True)
FLAT_SUN = np.sin(np.radians(22)) / 0.6  # flat ground under the baking sun
# layer: (large width, small width, AVIF quality, smoothing of the sea floor as a share of the width)
SIZES = {"port": (2048, 1024, 55, 0), "coast": (768, 512, 56, 1 / 300), "west": (1200, 768, 54, 1 / 160),
         "strait": (1280, 768, 52, 1 / 160), "arabia": (1440, 768, 56, 1 / 200)}  # three planes fit in 4096 rows


def encode_height(h):
    s = np.where(h > 0, 1.0, -1.0)
    v = 128 + s * (12 + np.sqrt(np.minimum(np.abs(h), 6000) / 6000) * 115)
    return np.clip(np.round(v), 0, 255).astype(np.uint8)


def coast(name, width, height):
    """Signed distance to the coast in texture pixels (positive inland), taken from the finest heights: the mask is
    rounded off there and the distance then averaged down, so the shore stays smooth however near the camera comes."""
    z = np.load(SRC / f"{name}-clean.npy")
    scale = width / z.shape[1]
    land = nd.gaussian_filter((z > 0).astype(np.float32), max(1.0, 0.7 / scale)) > 0.5
    d = np.where(land, nd.distance_transform_edt(land) - 0.5, 0.5 - nd.distance_transform_edt(~land)) * scale
    d = np.clip(d, -4, 4).astype(np.float32)
    return np.asarray(Image.fromarray(d, "F").resize((width, height), Image.BOX))


def encode(h, d):
    """the height plane: heights away from the coast, and within 1.6 pixels of it the distance to it"""
    v = encode_height(np.where(d > 0, np.maximum(h, 0.5), np.minimum(h, -1.0))).astype(np.float32)
    return np.clip(np.round(np.where(np.abs(d) < 1.6, 128 + d * 8.5, v)), 0, 255).astype(np.uint8)


meta = {}
for name, (lg, sm, quality, smooth) in SIZES.items():
    h = np.load(SRC / f"{name}-bake.npy")
    sun = np.load(SRC / f"{name}-sun.npy") / FLAT_SUN
    sky = np.load(SRC / f"{name}-sky.npy")
    ext = json.loads((SRC / f"{name}.json").read_text(encoding="utf-8"))
    meta[name] = {k: ext[k] for k in ("w", "s", "e", "n")}
    for width, tail in ((lg, ""), (sm, "-sm")):
        height = round(width * h.shape[0] / h.shape[1])

        def fit(a):
            return np.asarray(Image.fromarray(a.astype(np.float32), "F").resize((width, height), Image.LANCZOS))

        height_m = fit(h)
        # the sea floor under the public tiles comes at about 2 km: smooth it, among water cells only, so no
        # blocks show and no land height runs into the sea
        if smooth:
            water = (height_m < 0).astype(np.float32)
            sigma = width * smooth
            depth = nd.gaussian_filter(np.where(water > 0, height_m, 0), sigma) / np.maximum(nd.gaussian_filter(water, sigma), 1e-6)
            height_m = np.where(water > 0, np.minimum(depth, -1.0), height_m)
        planes = [
            np.round(np.sqrt(np.clip(fit(sun) / 3, 0, 1)) * 255).astype(np.uint8),
            np.round(np.clip(fit(sky) / 1.2, 0, 1) * 255).astype(np.uint8),
            encode(height_m, coast(name, width, height)),
        ]
        im = Image.fromarray(np.vstack(planes), "L")
        b = io.BytesIO()
        im.save(b, "avif", quality=quality, speed=4)
        (OUT / f"{name}{tail}.avif").write_bytes(b.getvalue())
        print(f"{name}{tail}", im.size, len(b.getvalue()) // 1024, "KB", flush=True)
        meta[name]["sm" if tail else "lg"] = [width, height]
        meta[name]["kb" if not tail else "kbSm"] = len(b.getvalue()) // 1024
(Path(__file__).resolve().parents[2] / "src/data/forms/supply-terrain.json").write_text(json.dumps(meta), encoding="utf-8")
