"""The pictures the page loads (public/switchboard), from the renders in the work folder.
    python -X utf8 -I tools/switchboard/pack.py <work folder>
cell-<top|side|sun|own|near>-<256|512>.avif: six places side by side under one light each. top, side and sun keep
light / 4 to the power 1/2.2; own light / 2 and near light / 0.5 to the power 1/3, since they are mostly faint.
wood.avif, braid.avif: the tiles from cloth.py."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
SRC = Path(sys.argv[1]); OUT = Path(__file__).resolve().parents[2] / "public/switchboard"; OUT.mkdir(parents=True, exist_ok=True)
N, PX = 6, 512


def save(im, name, q, sub="4:4:4"):
    im.save(OUT / name, "AVIF", quality=q, speed=3, subsampling=sub); print(name, im.size, round((OUT / name).stat().st_size / 1024, 1), "KB")


D = np.load(SRC / "cell-512.npz")
yy = (np.arange(D["top"].shape[0]) + 0.5) / D["top"].shape[0]
for k, q in (("top", 54), ("side", 52), ("sun", 50), ("own", 56), ("near", 50)):
    a = np.maximum(D[k].astype("f"), 0); cells = np.stack(np.split(a, N, 1))
    # the bare rubber at the sides of a place is made the same in all six, so any two can stand together
    x = np.abs((np.arange(PX) + 0.5) / PX - 0.5); w = np.clip((x - 0.42) / 0.07, 0, 1); w = (w * w * (3 - 2 * w))[None, None, :, None]
    if k in ("top", "side", "sun"):
        edge = cells.mean(0); edge = (edge + edge[:, ::-1]) / 2; cells = cells * (1 - w) + edge * w
    a = np.concatenate(list(cells), 1)
    v = np.clip(a / 4, 0, 1) ** (1 / 2.2) if k in ("top", "side", "sun") else np.clip(a / (2 if k == "own" else 0.5), 0, 1) ** (1 / 3)
    im = Image.fromarray((v * 255 + 0.5).astype("uint8"))
    save(im, f"cell-{k}-512.avif", q, "4:2:0"); save(im.resize((N * 256, round(256 * 21 / 12.7)), Image.LANCZOS), f"cell-{k}-256.avif", q, "4:2:0")
save(Image.open(SRC / "wood.png"), "wood.avif", 50, "4:2:0")
b = Image.open(SRC / "braid.png").resize((512, 512), Image.LANCZOS); save(b, "braid.avif", 50)
