"""The rendered figures as AVIFs with their transparency: python tools/grain/cut.py <dir of PNGs>"""
import pathlib, sys
from PIL import Image
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parents[2] / "public/grain"
total = 0


def save(im, name, width, q=54):
    global total
    # the faint dark that spreads to the edges of the sheet goes; the shadows stay
    im.putalpha(im.getchannel("A").point(lambda a: max(0, round((a - 20) * 255 / 235))))
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS); f = out / f"fig-{name}.avif"
    im.save(f, quality=q, speed=3); total += f.stat().st_size; print(name, im.size, f.stat().st_size)


for n in ("head-1980", "head-2025", "crop-a", "crop-b"): save(Image.open(src / f"{n}.png").convert("RGBA"), n, 1680)
save(Image.open(src / "flow.png").convert("RGBA"), "flow", 1600, 50); save(Image.open(src / "cane.png").convert("RGBA"), "cane", 1680)
# one picture for each province's row, cut to its length: kernels are laid 0.213 apart, three abreast, in a sheet 6.1 wide
p = Image.open(src / "push.png").convert("RGBA"); k = p.width / 6.1; h = p.height / 11
for r, n in enumerate((82, 37, 32, 29, 20, 18, 14, 14, 14, 14, 15)):
    w = min(p.width, round((.10 + .213 * -(-n // 3) + .07) * k)); save(p.crop((0, round(r * h), w, round((r + 1) * h))), f"push-{r}", round(w * .62))
print("together", total)
