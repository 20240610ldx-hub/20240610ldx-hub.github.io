"""The pictures the First Bend's scene is painted with, from what light.py and cover.py worked out.

    python -I tools/bend/pictures.py <work folder> <out folder>

`land` is the colour of the ground, with the water in its alpha (255 land, 128 water: never lower, since
a browser may drop the colour of what it takes to be clear); `sun` the direct light (its square root),
`sky` the open sky, `back` the light the slopes throw at one another.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, str(Path(__file__).parent))
from cover import hexa, noise, step

WORK, OUT = Path(sys.argv[1]), Path(sys.argv[2])
byte = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype("u1")
def save(im, name, **k):
    im.save(OUT / name, method=6, **k); print(name, im.size, (OUT / name).stat().st_size // 1024, "KB")

for which, cell, q in (("main", 60.0, 80), ("south", 240.0, 78)):
    d = np.load(WORK / f"cover-{which}.npz"); c, z, w = d["c"].astype("f4"), d["z"], d["water"].astype("f4"); L = np.load(WORK / f"light-{which}.npy")
    # snow on the high tops: not in the land cover, which was mapped over a whole year; laid on as in winter
    gy, gx = np.gradient(z, cell); n = noise(z.shape, cell, ((900, .6), (max(380, cell * 1.6), .5)), 3)
    snow = (step(4560, 4980, z + 110 * n - gy * 160) * step(1.75, 1.05, np.hypot(gx, gy)))[..., None]
    c += (hexa("#f3f6fa") - c) * snow
    rgba = np.dstack([byte(c ** (1 / 2.2)), byte(1 - .498 * w)])
    save(Image.fromarray(rgba, "RGBA"), f"{which}-land.webp", quality=q, alpha_quality=60, exact=True)
    save(Image.fromarray(byte(np.sqrt(L[..., 0]))), f"{which}-sun.webp", quality=q)
    im = Image.fromarray(byte(L[..., 1])); save(im.resize((im.width // 2, im.height // 2), Image.LANCZOS) if which == "main" else im, f"{which}-sky.webp", quality=74)
    im = Image.fromarray(byte(nd.gaussian_filter(L[..., 2], 1.2) * 1.6)); save(im.resize((im.width // 3, im.height // 3), Image.LANCZOS), f"{which}-back.webp", quality=70)
