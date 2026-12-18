"""Slice a tall full-page screenshot into viewable segments: python -I tools/slice.py <img> <outdir> [seg_h=1800] [width=900]"""
import sys
from pathlib import Path
from PIL import Image
src, out = Path(sys.argv[1]), Path(sys.argv[2])
seg = int(sys.argv[3]) if len(sys.argv) > 3 else 1800
width = int(sys.argv[4]) if len(sys.argv) > 4 else 900
out.mkdir(parents=True, exist_ok=True)
im = Image.open(src).convert("RGB")
for i, y in enumerate(range(0, im.height, seg)):
    part = im.crop((0, y, im.width, min(y + seg, im.height)))
    s = width / part.width
    part.resize((width, int(part.height * s)), Image.LANCZOS).save(out / f"{src.stem}-{i:02d}.jpg", quality=80)
    print(out / f"{src.stem}-{i:02d}.jpg")
