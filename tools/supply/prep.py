"""Cleans the elevation tiles for baking and packing (near the coast the public tiles leave pinholes where
radar missed the ground: tiny "water" specks inside land and tiny "land" specks at sea).

    python -I -X utf8 tools/supply/prep.py <dem-dir>

Writes <name>-bake.npy at the resolution each layer is baked and packed at.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC = Path(sys.argv[1])
# name: (width of the baked layer, speck size in source pixels)
LAYERS = {"port": (2048, 420), "coast": (1024, 40), "west": (2048, 12), "strait": (2048, 6), "arabia": (2048, 2)}


def despeck(z, size):
    land = z > 0
    lab, n = nd.label(~land)  # water specks inside land
    if n:
        small = np.concatenate([[False], np.bincount(lab.ravel())[1:] < size])
        holes = small[lab]
        z = np.where(holes, nd.grey_closing(z, size=(7, 7)).clip(0.6, None), z)
        land = z > 0
    lab, n = nd.label(land)  # land specks at sea
    if n:
        small = np.concatenate([[False], np.bincount(lab.ravel())[1:] < size // 3 + 1])
        z = np.where(small[lab], -1.5, z)
    return z


def clean_shore(z):
    """The finest tiles trace the shore as a chain of dashes a few pixels off the coast and dot the salt flats with
    false water: join the dashes to the coast, fill the small holes and round the outline off."""
    yy, xx = np.ogrid[-5:6, -5:6]
    disk = lambda r: (xx * xx + yy * yy <= r * r)[5 - r:6 + r, 5 - r:6 + r]
    land = np.pad(z > 0.5, 12, mode="edge")
    land = nd.binary_opening(nd.binary_closing(land, disk(5)), disk(2))[12:-12, 12:-12]
    lab, _ = nd.label(~land)
    holes = np.concatenate([[False], np.bincount(lab.ravel())[1:] < 6000])
    land = nd.gaussian_filter((land | holes[lab]).astype(np.float32), 2.4) > 0.5
    return np.where(land, np.maximum(nd.median_filter(z, 5), 1.0), np.minimum(nd.median_filter(z, 3), -2.0)).astype(np.float32)


for name, (width, size) in LAYERS.items():
    z = np.load(SRC / f"{name}.npy")
    z = despeck(z, size)
    if name == "port":
        z = clean_shore(z)
    np.save(SRC / f"{name}-clean.npy", z.astype(np.float32))  # the finest coast, for pack.py
    height = round(width * z.shape[0] / z.shape[1])
    b = np.array(Image.fromarray(z.astype("f4"), "F").resize((width, height), Image.BOX if width < z.shape[1] else Image.BILINEAR))
    np.save(SRC / f"{name}-bake.npy", b.astype("f4"))
    print(name, z.shape, "->", b.shape, float(b.min()), float(b.max()), flush=True)
