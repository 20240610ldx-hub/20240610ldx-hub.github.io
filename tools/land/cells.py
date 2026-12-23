"""Turns the painted sheets of the home page's landscape into flat blocks, half a cell each.

python tools/land/cells.py   → src/assets/land/sheets.png, src/data/land-sheets.json

A point of the picture is one half cell: 0 nothing, 1 the dark of the sheet, 2 its light, 3 and 4 the
same two where the paint was busy enough to carry a sign. There are no tones in between.
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
#        file     rows  part of it (left, top, right, bottom)  turned  light from  signs in the dark, in the light
SHEETS = {
    "cliff": ("cliff", 95, (0, 0, 1, 1), False, 0.62, (0.40, 0.60), 0.70),
    "hill": ("hill", 70, (0, 0, 1, 1), False, 0.62, (0.38, 0.60), 0.80),
    "bough": ("tree", 40, (0, 0, 1, 0.42), False, 0.60, (0.30, 0.58), 0.74),
    "spit": ("spit", 15, (0, 0, 1, 1), False, 0.52, (0.34, 0.50), 0.72),
    "bank": ("spit", 27, (0, 0, 1, 1), True, 0.56, (0.36, 0.54), 0.74),
}
# the same five for a narrow screen, where there is room for fewer cells
NARROW = {"cliff": 58, "hill": 46, "bough": 25, "spit": 9, "bank": 15}
SHEETS |= {f"{n}-s": (SHEETS[n][0], rows, *SHEETS[n][2:]) for n, rows in NARROW.items()}


def smooth(m):
    """a point goes with the majority of its neighbours, so that no single ones are left"""
    p = np.pad(m.astype(int), 1, mode="edge")
    n = sum(p[1 + dy : p.shape[0] - 1 + dy, 1 + dx : p.shape[1] - 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1))
    return n >= 5


def crumbs(m, least=7):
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


parts, at, y = [], {}, 0
for name, (file, rows, box, turned, light, busy, bright) in SHEETS.items():
    im = Image.open(ROOT / f"tools/land/sheets/{file}.webp").convert("RGBA")
    im = im.crop([round(b * d) for b, d in zip(box, (im.width, im.height) * 2)])
    if turned:
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    h, w = rows * 2, round(im.width / im.height * rows) * 2
    a = np.asarray(im, np.float32) / 255
    fit = lambda c: np.asarray(Image.fromarray(c).resize((w, h), Image.Resampling.BOX))
    cover = fit(a[..., 3])
    tone = np.where(cover > 0.01, fit(a[..., 0] * a[..., 3]) / np.maximum(cover, 0.01), 0)
    there, lit = crumbs(cover > 0.5), smooth(tone > light)
    out = np.where(there, np.where(lit, 2, 1), 0).astype(np.uint8)
    # signs, a whole cell at a time
    cell = tone.reshape(rows, 2, w // 2, 2).mean(axis=(1, 3))
    even = lambda v: (out.reshape(rows, 2, w // 2, 2) == v).all(axis=(1, 3))
    for v, on in ((1, (cell > busy[0]) & (cell < busy[1])), (2, cell > bright)):
        m = np.repeat(np.repeat(even(v) & on, 2, 0), 2, 1)
        out[m] = v + 2
    parts.append(out)
    at[name] = [y, w, h]
    y += h

sheet = np.zeros((y, max(p.shape[1] for p in parts)), np.uint8)
for p, (top, w, h) in zip(parts, at.values()):
    sheet[top : top + h, :w] = p * 60
out = ROOT / "src/assets/land/sheets.png"
out.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray(sheet).save(out, optimize=True)
(ROOT / "src/data/land-sheets.json").write_text(json.dumps(at) + "\n", encoding="utf-8")
print(out.stat().st_size, "bytes", at)
