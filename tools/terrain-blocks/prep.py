"""The textures the Blender scripts read, made first with the system Python (bpy's own has no Pillow).

    python -I -X utf8 tools/terrain-blocks/prep.py
"""
import json
import math
from pathlib import Path

from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / ".astro/geo"
OUT.mkdir(parents=True, exist_ok=True)
D = json.loads((ROOT / "src/data/forms/bend-scene.json").read_text(encoding="utf8"))
M = D["meta"]["main"]
cell = M["cell"]
E0, E1, N0, N1 = -21.0, 30.0, -27.0, 36.0  # the same square as bend.py

land = Image.open(ROOT / "public/bend/main-land.webp").convert("RGBA")
lw, lh = land.size
box = (
    int((E0 * 1000 - M["nw"][0]) / (cell * M["w"]) * lw), int((M["nw"][1] - N1 * 1000) / (cell * M["h"]) * lh),
    math.ceil((E1 * 1000 - M["nw"][0]) / (cell * M["w"]) * lw), math.ceil((M["nw"][1] - N0 * 1000) / (cell * M["h"]) * lh),
)
tex = land.crop(box)
alpha = np.asarray(tex)[..., 3].astype("f") / 255
rgb = np.asarray(tex.convert("RGB")).astype("f")
wet = np.clip((1 - alpha) * 2.2, 0, 1)[..., None]  # the alpha marks water
rgb = rgb * (1 - wet) + np.array([74, 140, 134], "f") * wet
Image.fromarray(rgb.clip(0, 255).astype("u1")).resize((tex.width * 2, tex.height * 2), Image.LANCZOS).save(OUT / "bend-land.png")
print("bend-land", tex.width * 2, tex.height * 2)

# the study's own render of trench T1, for the face of the second block
Image.open(ROOT / "public/kaifeng/deep/wall.avif").convert("RGB").save(OUT / "wall.png")
print("wall")

# the cut sides of the first block: thick beds of different rocks folded together, each with the pattern a
# geological drawing gives it. 128 units along by 8 up; an illustration, not a survey.
from PIL import ImageDraw

PPU, PPV, W_, H_ = 24, 36, 3072, 288
LOW, HIGH = -2.0, 11.0  # the beds are drawn flat over this range of depth, then bent
FH = int((HIGH - LOW) * PPV)
r = np.random.default_rng(1933)


def sheet():
    im = Image.new("L", (W_, FH), 128)  # 128 leaves the bed's colour as it is
    return im, ImageDraw.Draw(im)


def dots(n, radius, tones):
    im, d = sheet()
    for x, y, s, k in zip(r.uniform(0, W_, n), r.uniform(0, FH, n), r.uniform(*radius, n), r.integers(0, len(tones), n)):
        d.ellipse((x - s * PPU, y - s * PPV, x + s * PPU, y + s * PPV), fill=tones[k])
    return im


def blocks():  # limestone: courses broken by joints
    im, d = sheet()
    y = 0.0
    while y < FH:
        h = r.uniform(0.24, 0.42) * PPV
        d.line((0, y, W_, y), fill=80, width=2)
        x = r.uniform(0, 30)
        while x < W_:
            d.line((x, y, x + r.uniform(-3, 3), y + h), fill=86, width=2)
            x += r.uniform(0.5, 1.4) * PPU
        y += h
    return im


def laminae():  # mudstone
    im, d = sheet()
    y = 0.0
    while y < FH:
        x = 0.0
        while x < W_:
            w = r.uniform(1.0, 6.0) * PPU
            d.line((x, y, x + w, y + r.uniform(-1, 1)), fill=int(r.integers(92, 108)), width=1)
            x += w + r.uniform(0.1, 1.2) * PPU
        y += r.uniform(0.09, 0.16) * PPV
    return im


def cleavage():  # slate
    im, d = sheet()
    for x, y in zip(r.uniform(0, W_, 11000), r.uniform(0, FH, 11000)):
        n = r.uniform(0.2, 0.6) * PPV
        d.line((x, y, x + n * 0.45, y - n), fill=int(r.choice([84, 176])), width=1)
    return im


def pebbles():  # conglomerate
    im, d = sheet()
    for x, y, s in zip(r.uniform(0, W_, 9000), r.uniform(0, FH, 9000), r.uniform(0.05, 0.17, 9000)):
        d.ellipse((x - s * 1.5 * PPU, y - s * PPV, x + s * 1.5 * PPU, y + s * PPV), fill=int(r.integers(112, 182)), outline=68)
    return im


def smooth(n, step, seed, amp):
    g = np.random.default_rng(seed).normal(size=int(n / step) + 3)
    return amp * np.interp(np.arange(n), np.arange(len(g)) * step, g)


def noise(sh, sw, seed):
    g = np.random.default_rng(seed).normal(size=(H_ // sh + 2, W_ // sw + 2)).astype("f")
    return np.asarray(Image.fromarray(g, "F").resize((W_ + 2 * sw, H_ + 2 * sh), Image.BICUBIC))[:H_, :W_]


kinds = [((164, 156, 141), blocks()), ((184, 144, 96), dots(30000, (0.022, 0.055), (78, 98, 176))), ((136, 88, 68), laminae()),
         ((86, 85, 87), cleavage()), ((148, 122, 98), pebbles()), ((196, 180, 150), dots(6000, (0.022, 0.04), (96, 156)))]
U, V = np.meshgrid((np.arange(W_) + 0.5) / PPU, 8 - (np.arange(H_) + 0.5) / PPV)
fold = 0.95 * np.sin(U / 6.5 + 0.7) + 0.4 * np.sin(U / 2.7 + 2.1) + smooth(W_, 60, 5, 0.06)[None, :]
D = V - fold  # a bed keeps the same value of this wherever it goes, and its pattern bends with it
row = np.clip(((HIGH - D) * PPV).astype(int), 0, FH - 1)
X = np.broadcast_to(np.arange(W_), (H_, W_))
col = np.zeros((H_, W_, 3), "f")
edge, last, k = LOW, -1, 0
while edge < HIGH:
    thick = r.uniform(0.6, 1.5)
    pick = int(r.integers(len(kinds)))
    pick = (pick + 1) % len(kinds) if pick == last else pick
    lower = edge + smooth(W_, 14, 100 + k, 0.045)[None, :]
    upper = edge + thick + smooth(W_, 14, 101 + k, 0.045)[None, :]
    rgb, pattern = kinds[pick]
    ink = np.asarray(pattern, "f")[row, X] / 128 * (1 + smooth(W_, 90, 300 + k, 0.07)[None, :])
    col = np.where(((D >= lower) & (D < upper))[..., None], np.array(rgb, "f") * ink[..., None], col)
    col *= np.where((D >= lower - 0.02) & (D < lower + 0.045), 0.52, 1.0)[..., None]  # the parting under each bed
    edge, last, k = edge + thick, pick, k + 1
col *= (1 + 0.085 * noise(2, 2, 11) + 0.06 * noise(16, 24, 12))[..., None]
col *= (0.5 + 0.56 * np.clip(V / 2.6, 0, 1))[..., None]
Image.fromarray(np.clip(col, 0, 255).astype("u1")).save(OUT / "rock.png")
print("rock")
