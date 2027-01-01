"""Packs the rendered tiles for the page: dark atlas (with alpha), glow atlas (lit minus dark), window-rank
mask (lossless), the close-up set, a poster, and the schematic layout of the schools.

    python -I -X utf8 tools/world/pack.py <render folder>

The mask keeps one value per window pane: 0 elsewhere, 1 + rank*254 inside, so the page lights a
share s of the panes by comparing rank < s."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SRC = Path(sys.argv[1]).resolve()
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "closures"
OUT.mkdir(parents=True, exist_ok=True)
KINDS = [f"s{i}" for i in range(6)] + [f"h{i}" for i in range(4)] + ["p0", "f0", "c0", "c1", "a0", "l0", "l1", "l2", "r0"]
COLS, PAD = 5, 8  # empty border round each atlas cell, so mipmaps do not bleed


def rgba(name):
    return np.asarray(Image.open(SRC / f"{name}.png").convert("RGBA"), dtype=np.float32)


def ranks(mask):
    """One rank per connected pane: median of R/G where the pane covers more than half a pixel."""
    g, r = mask[..., 1], mask[..., 0]
    on = g > 127
    h, w = on.shape
    out = np.zeros((h, w), np.uint8)
    seen = np.zeros((h, w), bool)
    value = np.where(on, r / np.maximum(g, 1), 0)
    for y0, x0 in zip(*np.nonzero(on)):
        if seen[y0, x0]:
            continue
        stack, pix = [(y0, x0)], []
        seen[y0, x0] = True
        while stack:
            y, x = stack.pop()
            pix.append((y, x))
            for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= ny < h and 0 <= nx < w and on[ny, nx] and not seen[ny, nx]:
                    seen[ny, nx] = True
                    stack.append((ny, nx))
        ys, xs = zip(*pix)
        v = int(round(1 + float(np.median(value[ys, xs])) * 254))
        out[ys, xs] = v
    return out


def layers(name):
    dark, lit = rgba(f"{name}-dark"), rgba(f"{name}-lit")
    glow = np.clip(lit[..., :3] - dark[..., :3], 0, 255) * (dark[..., 3:] / 255)
    return dark.astype(np.uint8), glow.astype(np.uint8), ranks(rgba(f"{name}-mask"))


def save(img, path, **kw):
    img.save(OUT / path, **kw)
    print(path, (OUT / path).stat().st_size // 1024, "KB")


meta = json.loads((SRC / "meta.json").read_text())
tw, th = meta["tiles"]["s0"]["size"]
cw, ch = tw + 2 * PAD, th + 2 * PAD
rows = (len(KINDS) + COLS - 1) // COLS
dark = np.zeros((ch * rows, cw * COLS, 4), np.uint8)
glow = np.zeros((ch * rows, cw * COLS, 3), np.uint8)
mask = np.zeros((ch * rows, cw * COLS), np.uint8)
for i, k in enumerate(KINDS):
    d, g, m = layers(k)
    y, x = (i // COLS) * ch + PAD, (i % COLS) * cw + PAD
    dark[y:y + th, x:x + tw], glow[y:y + th, x:x + tw], mask[y:y + th, x:x + tw] = d, g, m
save(Image.fromarray(dark, "RGBA"), "tiles.avif", quality=56, speed=3)
save(Image.fromarray(glow, "RGB"), "tiles-glow.avif", quality=52, speed=3)
save(Image.fromarray(mask, "L"), "tiles-mask.webp", lossless=True, method=6)

d, g, m = layers("hero")
save(Image.fromarray(d, "RGBA"), "hero.avif", quality=54, speed=3)
save(Image.fromarray(g, "RGB"), "hero-glow.avif", quality=52, speed=3)
save(Image.fromarray(m, "L"), "hero-mask.webp", lossless=True, method=6)
# the first frame: the close-up with 48 panes in 100 lit (Altgeld, 2012-13)
on = (m > 0) & (((m.astype(np.float32) - 1) / 254) < 0.48)
poster = d.astype(np.float32)
poster[..., :3] += g * np.where(on, 1.0, np.where(m > 0, 0.0, 0.48))[..., None]
poster = Image.fromarray(np.clip(poster, 0, 255).astype(np.uint8), "RGBA")
save(poster, "poster.avif", quality=50, speed=3)
save(poster.resize((poster.width // 2, poster.height // 2), Image.LANCZOS), "poster-small.avif", quality=52, speed=3)

# Schematic layout (not geography): each closed school beside the school it was sent to.
data = json.loads((ROOT / "public/data/research/shrinking-cities/enrolment.json").read_text(encoding="utf-8"))
schools = data["chicago"]["schools"]
closed = {s["name"] for s in schools}
parent = {}


def find(a):
    parent.setdefault(a, a)
    while parent[a] != a:
        parent[a] = parent[parent[a]]
        a = parent[a]
    return a


for s in schools:
    for t in s["to"]:
        parent[find(s["name"])] = find("r:" + t["name"])
groups = {}
for s in schools:
    groups.setdefault(find(s["name"]), []).append(s["name"])
    for t in s["to"]:
        g_ = groups.setdefault(find("r:" + t["name"]), [])
        if "r:" + t["name"] not in g_:
            g_.append("r:" + t["name"])
order = sorted(groups.values(), key=lambda g_: (0 if "Altgeld" in g_ else 1, -len(g_), g_[0]))

NI, NJ, MARGIN, RAIL = 14, 13, 7, 5  # the grid the schools sit in; the row the elevated line runs along
E = np.array((353.18, 105.01))
N = np.array((157.74, -165.89))
centre = E * (NI - 1) / 2 + N * (NJ - 1) / 2
free = {(i, j) for i in range(NI) for j in range(NJ) if (i * 3 + j * 5) % 7 not in (0, 4) and j != RAIL}
dist = lambda c: np.hypot(*((E * c[0] + N * c[1] - centre) * (1.0, 1.35)))
# Round the first school, so the opening's first shots show more than one kind of neighbour.
hi, hj = min(free, key=lambda c: (dist(c), c))
fixed = {(hi, hj + 1): "p0", (hi - 1, hj): "l2", (hi - 1, hj + 1): "l1", (hi + 1, hj + 1): "l0", (hi - 2, hj): "c1", (hi + 2, hj + 1): "a0"}
free -= set(fixed)
place = {}
for members in order:
    cells = []
    start = min(free, key=lambda c: (dist(c), c))
    frontier = [start]
    while members and len(cells) < len(members):
        if not frontier:
            frontier = [min(free, key=lambda c: (min(abs(c[0] - a[0]) + abs(c[1] - a[1]) for a in cells), dist(c), c))]
        c = frontier.pop(0)
        if c not in free:
            continue
        free.discard(c)
        cells.append(c)
        i, j = c
        frontier += sorted([n for n in ((i + 1, j), (i, j - 1), (i - 1, j), (i, j + 1)) if n in free], key=dist)
    for name, cell in zip(members, cells):
        place[name] = cell
# Land use round the schools. Scenery only: it says nothing about the real neighbourhoods.
rng = np.random.default_rng(1909)
taken = set(place.values())
spare = [(i, j) for j in range(-MARGIN, NJ + MARGIN) for i in range(-MARGIN, NI + MARGIN) if (i, j) not in taken]
plan = {c: "r0" for c in spare if c[1] == RAIL}
plan.update(fixed)
for c in spare:
    if c[1] == RAIL - 1 and rng.random() < 0.78:
        plan[c] = "c0" if rng.random() < 0.82 else "c1"
left = [c for c in spare if c not in plan]
rng.shuffle(left)
open_ = set(left)


def cluster(kind, size):
    for start in left:
        if start in open_:
            cells = [start]
            open_.discard(start)
            for c in cells:
                for n in ((c[0] + 1, c[1]), (c[0], c[1] + 1), (c[0] - 1, c[1])):
                    if n in open_ and len(cells) < size:
                        open_.discard(n)
                        cells.append(n)
            for c in cells:
                plan[c] = kind
            return


total = len(left)
for kind, share, size in (("p0", 0.085, 3), ("f0", 0.035, 1), ("l1", 0.028, 1), ("l0", 0.014, 1), ("l2", 0.016, 1), ("c1", 0.012, 1), ("c0", 0.05, 2), ("a0", 0.17, 2)):
    for _ in range(max(1, round(total * share / size))):
        cluster(kind, size)
for c in open_:
    plan[c] = f"h{int(rng.integers(4))}"
meta.update(margin=MARGIN, plan={f"{i},{j}": k for (i, j), k in plan.items()}, kinds=KINDS, cols=COLS, pad=PAD, atlas=[cw * COLS, ch * rows], grid=[NI, NJ], E=E.tolist(), N=N.tolist(),
            closed={k: v for k, v in place.items() if not k.startswith("r:")},
            receiving={k[2:]: v for k, v in place.items() if k.startswith("r:")})
(OUT / "meta.json").write_text(json.dumps(meta, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
print("layout", len(meta["closed"]), "closed", len(meta["receiving"]), "receiving")
