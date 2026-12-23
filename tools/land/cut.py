"""Cuts the painted sheets of the home page's landscape out of their magenta ground.

python tools/land/cut.py <folder with L-cliff.png, L-tree.png, L-hill.png, L-spit.png>
  → tools/land/sheets/{cliff,tree,hill,spit}.webp, which cells.py turns into flat blocks
    grey: how light the paint is; clear outside the sheet
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
HEIGHT = {"cliff": 1200, "tree": 960, "hill": 760, "spit": 560}
# how much ground to add below, and how fast its left edge goes on moving out (and moved before)
MORE = {"tree": (0.42, 1.1, 1.1), "hill": (0.35, -1.2, -1.2)}
for name, h in HEIGHT.items():
    im = Image.open(Path(sys.argv[1]) / f"L-{name}.png").convert("RGB")
    a = np.asarray(im).astype(float) / 255
    # magenta: red and blue high, green low; paint is grey, so its three are alike
    key = np.clip((np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) * 2.4 - 0.12, 0, 1)
    alpha = 1 - key
    # paint has no colour of its own: its green is free of the ground's spill
    grey = np.clip(a[..., 1] / np.maximum(alpha, 0.35), 0, 1)
    if name == "cliff":  # its upper pine would stand in the statement
        alpha[300:492, 236:] = np.where(np.arange(alpha.shape[1])[236:] > 236, 0, alpha[300:492, 236:])
    ys, xs = np.where(alpha > 0.5)
    box = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    # under the clear part keep the nearest paint, so no dark or pink line shows at the edge
    solid = Image.fromarray((np.where(alpha > 0.9, grey, 0) * 255).astype("uint8"))
    cover = Image.fromarray(((alpha > 0.9) * 255).astype("uint8"))
    for r in (2, 5, 12, 40):
        n, d = np.asarray(solid.filter(ImageFilter.BoxBlur(r))).astype(float), np.asarray(cover.filter(ImageFilter.BoxBlur(r))).astype(float)
        have = np.asarray(cover) > 0
        fill = np.where(have, np.asarray(solid), np.where(d > 0, n / np.maximum(d, 1) * 255, 0)).clip(0, 255)
        solid, cover = Image.fromarray(fill.astype("uint8")), Image.fromarray(((have | (d > 0)) * 255).astype("uint8"))
    out = Image.merge("RGBA", (solid, solid, solid, Image.fromarray((alpha * 255).astype("uint8")))).crop(box)
    if name in MORE:  # the ground goes on below the picture's edge, widening as it did
        a_, grow, lean = np.asarray(out), int(out.height * MORE[name][0]), MORE[name][1]
        y = np.arange(grow)
        rows = a_[np.clip(out.height - 2 - (y * 0.7).astype(int), 0, None)]
        x = np.arange(out.width)[None] + (y[:, None] * (lean + 0.7 * MORE[name][2])).astype(int)
        x = np.where(x >= out.width, 2 * out.width - 2 - x, x).clip(0, out.width - 1)
        out = Image.fromarray(np.concatenate([a_, np.take_along_axis(rows, x[..., None].repeat(4, 2), 1)], 0))
        h = round(h * (1 + MORE[name][0]))
    out = out.resize((round(out.width * h / out.height), h), Image.LANCZOS)
    if name == "cliff":  # and the rock above it would peep in at the screen's edge
        a_ = np.array(out)
        a_[:396, 150:, 3] = 0
        out = Image.fromarray(a_)
    p = ROOT / f"tools/land/sheets/{name}.webp"
    out.save(p, quality=70, alpha_quality=70, method=6, exact=True)
    print(name, "cut to", box, "of", im.size, "→", out.size, p.stat().st_size // 1024, "KB")
