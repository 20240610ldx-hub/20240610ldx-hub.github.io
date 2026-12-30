"""Turns the painted sheets of the home page's landscape into flat points, a quarter of a cell each.

python tools/land/cells.py   → src/assets/land/sheets.webp, src/data/land-sheets.json

Of every point the picture keeps three things. Red: its ink, 0 nothing, 1 … 4 from dark to light, fifty steps
apart; between two inks the points of one are strewn among the other in an even pattern. Green: which way
the brush went there, thirty steps apart: 1 like /, 2 like \\, 3 level, 4 upright, 5 no way in particular;
the signs are turned by it. Blue: how light it is there, without any strewing, 0 … 24 by tens and 10 more, with the
inks beginning at 6, 12 and 19: the signs of the land are chosen by it (src/scripts/land/strokes.ts).
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
#        file     rows  part of it (left, top, right, bottom)  turned  how light the 2nd, 3rd and 4th ink begin
SHEETS = {
    "cliff": ("cliff", 95, (0, 0, 1, 1), False, (0.27, 0.50, 0.80)),
    "hill": ("hill", 70, (0, 0, 1, 1), False, (0.27, 0.50, 0.84)),
    "bough": ("tree", 40, (0, 0, 1, 0.42), False, (0.26, 0.50, 0.80)),
    "spit": ("spit", 15, (0, 0, 1, 1), False, (0.28, 0.48, 0.78)),
    "bank": ("spit", 27, (0, 0, 1, 1), True, (0.30, 0.50, 0.80)),
}
# the same five for a narrow screen, where there is room for fewer cells
NARROW = {"cliff": 58, "hill": 46, "bough": 25, "spit": 9, "bank": 15}
SHEETS |= {f"{n}-s": (SHEETS[n][0], rows, *SHEETS[n][2:]) for n, rows in NARROW.items()}
F = 4  # points to a cell, each way (stage.ts)
EVEN = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32 - 0.5
MIX = 0.22  # how much of the scale of tones is given to mixing


def crumbs(m, least=14):
    """points that hang together with fewer than `least` others are dropped"""
    m, seen = m.copy(), np.zeros_like(m)
    for j, i in zip(*np.nonzero(m)):
        if seen[j, i]:
            continue
        heap, todo = [], [(j, i)]
        seen[j, i] = True
        while todo:
            y, x = todo.pop()
            heap.append((y, x))
            for v in range(max(0, y - 1), min(m.shape[0], y + 2)):
                for u in range(max(0, x - 1), min(m.shape[1], x + 2)):
                    if m[v, u] and not seen[v, u]:
                        seen[v, u] = True
                        todo.append((v, u))
        if len(heap) < least:
            for y, x in heap:
                m[y, x] = False
    return m


def soft(c, r):
    """a Gaussian blur of r points"""
    n = int(3 * r + 1)
    k = np.exp(-(np.arange(-n, n + 1) ** 2) / (2 * r * r))
    c = np.pad(c.astype(np.float32), n, mode="edge")
    for axis in (1, 0):
        c = np.apply_along_axis(lambda v: np.convolve(v, k / k.sum(), "valid"), axis, c)
    return c


parts, at, y = [], {}, 0
for name, (file, rows, box, turned, levels) in SHEETS.items():
    im = Image.open(ROOT / f"tools/land/sheets/{file}.webp").convert("RGBA")
    im = im.crop([round(b * d) for b, d in zip(box, (im.width, im.height) * 2)])
    if turned:
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    h, w = rows * F, round(im.width / im.height * rows) * F
    a = np.asarray(im, np.float32) / 255
    fit = lambda c: np.asarray(Image.fromarray(c).resize((w, h), Image.Resampling.BOX))
    cover = fit(a[..., 3])
    tone = np.where(cover > 0.01, fit(a[..., 0] * a[..., 3]) / np.maximum(cover, 0.01), 0)
    there = crumbs(cover > 0.5)
    # a little sharper than it was painted, so that the strokes stay strokes
    clean = np.clip(tone + 0.55 * (tone - soft(tone, 2.2)), 0, 1)
    t = clean + np.tile(EVEN, (h // 4 + 1, w // 4 + 1))[:h, :w] * MIX
    ink = np.where(there, 1 + sum((t > l).astype(np.uint8) for l in levels), 0)
    # the way of the brush: across the steepest change of tone, taken over some twelve points
    gy, gx = np.gradient(soft(tone, 0.8))
    xx, yy, xy = soft(gx * gx, 3), soft(gy * gy, 3), soft(gx * gy, 3)
    deg = np.degrees((0.5 * np.arctan2(2 * xy, xx - yy) + np.pi / 2) % np.pi)
    clear = np.sqrt((xx - yy) ** 2 + 4 * xy**2) / (xx + yy + 1e-7) >= 0.35
    way = np.select([~there, ~clear, (deg < 18) | (deg > 162), deg < 72, deg < 108], [0, 5, 3, 2, 4], 1)
    fine = np.where(there, 10 + 10 * np.round(np.interp(clean, [0, *levels, 1], [0, 6, 12, 19, 24])).astype(int), 0)
    parts.append(np.stack([ink * 50, way * 30, fine], -1).astype(np.uint8))
    at[name] = [y, w, h]
    y += h

sheet = np.zeros((y, max(p.shape[1] for p in parts), 3), np.uint8)
for p, (top, w, h) in zip(parts, at.values()):
    sheet[top : top + h, :w] = p
out = ROOT / "src/assets/land/sheets.webp"
out.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray(sheet).save(out, lossless=True, quality=100, method=6)
(ROOT / "src/data/land-sheets.json").write_text(json.dumps(at) + "\n", encoding="utf-8")
print(out.stat().st_size, "bytes", at)
