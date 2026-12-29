"""The pictures the page loads (public/kaifeng/deep), from .astro/deep.
    python -X utf8 tools/kaifeng/deep/pack.py [era ...]
Per era: <era>-1600.avif, <era>-2560.avif (light, sky filled in) and <era>-key.avif (one grey byte a pixel:
0 sky, else 16 + 239 * sqrt((height above that era's ground + 4) / 64)). small.avif and small-key.avif hold
all six at 640 wide, so that the whole story can be told before the sharp ones arrive. cut-*.avif: the face."""
import sys, json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import grey_dilation, median_filter
sys.path.insert(0, str(Path(__file__).parent))
import grade as G

OUT = Path(__file__).resolve().parents[3] / "public/kaifeng/deep"
SRC = G.OUT
OUT.mkdir(parents=True, exist_ok=True)
ERAS = ["qing", "ming", "jin", "song", "tang", "liang"]
TOP = 0.10  # the pictures start this far down the frame
todo = sys.argv[1:] or ERAS
sizes = {}


def save(im, name, q):
    im.save(OUT / name, "AVIF", quality=q, speed=2, subsampling="4:2:0")
    sizes[name] = round((OUT / name).stat().st_size / 1024, 1)


smalls, keys = {}, {}
for era in ERAS:
    a, key = G.grade(era)
    h, w = a.shape[:2]
    y0 = int(h * TOP)
    rgb, al = a[..., :3].astype("f"), a[..., 3:].astype("f") / 255
    far = np.array(G.AIR[era][0], "f") * 255
    im = Image.fromarray((rgb * al + far * (1 - al) + 0.5).astype(np.uint8)[y0:])
    z = key[..., 0] - 20 - G.LEVEL[era]
    solid = (key[..., 3] > 0.5) & (key[..., 0] > 0.5)
    code = np.where(solid, 16 + 239 * np.sqrt(np.clip((z + 4) / 64, 0, 1)), 0)
    k = Image.fromarray(code.astype(np.uint8)[y0:])
    kh = lambda W: round(W * (h - y0) / w)
    # nearest, so that a roof's edge keeps the roof's height
    kk = k.resize((1200, kh(1200)), Image.NEAREST)
    smalls[era], keys[era] = im.resize((640, kh(640)), Image.LANCZOS), k.resize((640, kh(640)), Image.NEAREST)
    if era in todo:
        save(im.resize((1600, kh(1600)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.8, 45, 2)), f"{era}-1600.avif", 52)
        if w >= 2560:
            save(im.resize((2560, kh(2560)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.8, 40, 2)), f"{era}-2560.avif", 47)
        save(kk.convert("L"), f"{era}-key.avif", 66)
for name, src, q in (("small.avif", smalls, 45), ("small-key.avif", keys, 62)):
    t = src["qing"]
    S = Image.new(t.mode, (640, t.height * 6))
    for i, era in enumerate(ERAS):
        S.paste(src[era], (0, i * t.height))
    save(S, name, q)
c = Image.open(SRC / "cut.png").convert("RGB")
c.resize((1600, 240), Image.LANCZOS).save(OUT / "cut-1600.avif", "AVIF", quality=52, speed=2)
sizes["cut-1600.avif"] = round((OUT / "cut-1600.avif").stat().st_size / 1024, 1)
if c.width >= 4800:
    save(c.resize((4800, 720), Image.LANCZOS), "cut-4800.avif", 45)
# the eight pieces the page takes apart (data/forms/dig.ts), side by side
CROPS = [-49.4, -43.6, -13.2, 2.2, 20.8, 29.3, 37.5, 45.2]
k = c.width / 100
A = Image.new("RGB", (int(4.8 * 8 * 64), 960))
for i, x in enumerate(CROPS):
    A.paste(c.crop((int((x + 50) * k), 0, int((x + 54.8) * k), c.height)).resize((int(4.8 * 64) + 1, 960), Image.LANCZOS), (int(i * 4.8 * 64), 0))
save(A, "cores.avif", 50)
# the crossing: bridge, north bank, river east of it, at 60 px a metre (components/dig/Crossing.astro)
A = Image.new("RGB", (1608, 900))
for x, w, at in ((18.6, 9.2, 0), (28.4, 6.6, 9.2), (34.4, 11.0, 15.8)):
    A.paste(c.crop((round((x + 50) * k), 0, round((x + w + 50) * k), c.height)).resize((round(w * 60), 900), Image.LANCZOS), (round(at * 60), 0))
save(A, "crossing.avif", 50)
# what shows before anything else has come
# (first.png: the page's own drawing of its first moment, taken by first.py once the pictures above are in place)
if (SRC / "first.png").exists():
    Image.open(SRC / "first.png").convert("RGB").resize((1280, 672), Image.LANCZOS).save(OUT / "first.avif", "AVIF", quality=36, speed=2)
    sizes["first.avif"] = round((OUT / "first.avif").stat().st_size / 1024, 1)
# two boats, one above the other (boats.py)
S = Image.new("RGBA", (720, 720))
for i in (0, 1):
    S.paste(Image.open(SRC / f"boat-{i}.png").convert("RGBA").resize((720, 360), Image.LANCZOS), (0, i * 360))
S.save(OUT / "boats.webp", quality=68, method=6)
sizes["boats.webp"] = round((OUT / "boats.webp").stat().st_size / 1024, 1)
# the report's own: two dug-open models (plates.py), the outer wall (ONLY=t1 cut.py)
for name in ("platform", "gate"):
    a = Image.open(SRC / f"{name}.png").convert("RGBA")
    for w in (1912, 956):
        a.resize((w, round(a.height * w / a.width)), Image.LANCZOS).save(OUT / f"{name}-{w}.avif", "AVIF", quality=52, speed=2)
        sizes[f"{name}-{w}.avif"] = round((OUT / f"{name}-{w}.avif").stat().st_size / 1024, 1)
Image.open(SRC / "cut-t1.png").convert("RGB").resize((1840, 600), Image.LANCZOS).save(OUT / "wall.avif", "AVIF", quality=50, speed=2)
sizes["wall.avif"] = round((OUT / "wall.avif").stat().st_size / 1024, 1)
print(json.dumps(sizes, indent=0), sum(sizes.values()))
