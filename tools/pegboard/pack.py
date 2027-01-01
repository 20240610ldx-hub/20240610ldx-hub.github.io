"""The pegboard's renders packed for the page: the board, and the four marbles side by side.

    python -I -X utf8 tools/pegboard/pack.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / ".astro/geo"
OUT = ROOT / "public/field/development"
OUT.mkdir(parents=True, exist_ok=True)

Image.open(SRC / "board.png").convert("RGB").save(OUT / "board.avif", quality=52, speed=3)
strip = Image.new("RGBA", (192 * 4, 192))
for k in range(4):
    strip.paste(Image.open(SRC / f"marble-{k}.png").convert("RGBA"), (192 * k, 0))
strip.save(OUT / "marbles.avif", quality=72, speed=3)
for f in sorted(OUT.iterdir()):
    print(f"{f.name:14} {f.stat().st_size / 1024:6.1f} KB")
