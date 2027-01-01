"""The renders, packed for the page: each block cut to its own frame, the picture as AVIF, the numbers as
lossless WebP at half size, and every point the page must label moved into the cut frame.

    python -I -X utf8 tools/terrain-blocks/pack.py
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / ".astro/geo"
OUT = ROOT / "public/field/geography"
OUT.mkdir(parents=True, exist_ok=True)
PAD = 6


def move(o, dx, dy, k):
    """every [x, y] pair found in a structure, carried into the cut and scaled picture"""
    if isinstance(o, list) and len(o) == 2 and all(isinstance(v, (int, float)) for v in o):
        return [round((o[0] - dx) * k, 1), round((o[1] - dy) * k, 1)]
    if isinstance(o, list):
        return [move(v, dx, dy, k) for v in o]
    if isinstance(o, dict):
        return {key: move(v, dx, dy, k) for key, v in o.items()}
    return o


GEO = {}


def pack(name, width, extra=(), quality=58, data=True):
    pics = [Image.open(SRC / f"{n}.png").convert("RGBA") for n in [name] + [f"{name}-{e}" for e in extra]]
    boxes = [p.getchannel("A").point(lambda a: 255 if a > 4 else 0).getbbox() for p in pics]
    full = pics[0].size
    box = (max(0, min(b[0] for b in boxes) - PAD), max(0, min(b[1] for b in boxes) - PAD), min(full[0], max(b[2] for b in boxes) + PAD), min(full[1], max(b[3] for b in boxes) + PAD))
    w, h = box[2] - box[0], box[3] - box[1]
    k = min(1.0, width / w)
    size = (round(w * k / 2) * 2, round(h * k / 2) * 2)  # even, so that the numbers at half size line up
    for n, p in zip([name] + [f"{name}-{e}" for e in extra], pics):
        p.crop(box).resize(size, Image.LANCZOS).save(OUT / f"{n}.avif", quality=quality, speed=3)
    if data:
        twin = Image.open(SRC / f"{name}-data.png").convert("RGB").crop(box).resize((size[0] // 2, size[1] // 2), Image.NEAREST)
        a = np.asarray(twin).copy()
        a[..., 1][a[..., 0] == 0] = 0
        a[..., 2][a[..., 0] == 0] = 0
        Image.fromarray(a).save(OUT / f"{name}-data.webp", lossless=True, quality=100, method=6)
    geo = json.loads((SRC / f"{name}.json").read_text(encoding="utf8"))
    sx = size[0] / w
    for key in ("river", "valley", "shigu", "dam", "face"):
        if geo.get(key) is not None:
            geo[key] = move(geo[key], box[0], box[1], sx)
    if "slab" in geo:
        s = geo["stack"]
        geo["slab"]["top"] = move(geo["slab"]["top"], box[0], box[1], sx)
        geo["stack"] = {"base": move(s["base"], box[0], box[1], sx), **{key: round(s[key] * sx, 4) for key in ("per", "rx", "ry")}}
    geo["size"] = list(size)
    GEO[name] = geo
    for f in sorted(OUT.glob(f"{name}*")):
        print(f"  {f.name:24} {f.stat().st_size / 1024:6.0f} KB")
    print(name, "frame", (w, h), "->", size)


pack("bend", 1280)
pack("kaifeng", 1280)
pack("river", 560, ("col", "cap"), data=False)
(ROOT / "src/data/forms/geography.json").write_text(json.dumps(GEO, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
