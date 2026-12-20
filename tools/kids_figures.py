"""Cut the people's silhouettes (children, then adults) out of generated sheets and write them as outlines.

Each sheet is a 5 x 4 grid of solid black figures on white (made with codex image generation,
E:/sitegen/p-kids-*.txt). Every connected blot is put in the cell its centre falls in, so a ball,
a kite or a skipping rope stays with its child. Each cell's ink is smoothed a little, traced
(outer edges and holes), simplified, and written to src/data/kids.ts as compact strings: the
particle scenes (scripts/figures.ts) stipple them, a dense row of dots on the outline and a
sparser fill inside, after the reference's crowd.

Coordinates are in sheet pixels, x from the figure's left, y up from its feet, so heights keep the
children's relative ages (both sheets are drawn at one scale).

    python tools/kids_figures.py      (reads E:/sitegen/out/kids-*.png and adults-*.png)
"""

import sys
from pathlib import Path

import cv2
import numpy as np
from scipy import ndimage

COLS, ROWS = 5, 4
ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_"  # 64 symbols

# what each child is doing, row by row (study, life or play), and whether they walk; the third
# cell of the first sheet's second row is a mother with her child, kept for the family scenes
TAGS = [
    # (what, pose, age, body): age in years (0 for the adult), body the share of the figure's
    # height that is the child standing (less where a hand, a kite or a balloon reaches above the
    # head; more than 1 where the child stoops or sits)
    # sheet a
    ("study", "walk", 9, 1), ("study", "", 8, 1), ("study", "", 10, 0.85), ("study", "walk", 12, 1), ("study", "", 10, 1),
    ("life", "walk", 8, 1), ("life", "", 3, 1), ("life", "adult", 0, 1), ("play", "", 9, 0.8), ("play", "", 10, 1),
    ("play", "", 13, 1.05), ("play", "", 6, 0.71), ("play", "", 9, 0.95), ("play", "", 10, 0.87), ("play", "run", 10, 1),
    ("play", "", 10, 1), ("life", "walk", 14, 1), ("life", "", 15, 1), ("play", "run", 8, 1), ("life", "", 5, 0.91),
    # sheet b
    ("study", "walk", 11, 1), ("study", "walk", 12, 1), ("study", "", 15, 1), ("study", "", 6, 1), ("play", "walk", 7, 0.8),
    ("play", "", 10, 1), ("play", "", 9, 0.92), ("life", "walk", 15, 1), ("life", "", 2, 1), ("life", "", 7, 1),
    ("play", "walk", 5, 0.73), ("play", "walk", 8, 0.81), ("study", "walk", 13, 1), ("play", "run", 7, 1), ("play", "", 15, 1),
    ("play", "walk", 7, 1), ("play", "", 11, 1), ("play", "", 7, 0.84), ("life", "pair", 8, 1), ("life", "sit", 9, 1.8),
]

ADULT_TAGS = [
    # sheet a (ages: 30 a young adult, 45 middle-aged, 70 an older person)
    ("life", "walk", 30, 1), ("life", "walk", 30, 1), ("life", "walk", 70, 1.03), ("life", "walk", 30, 1), ("life", "walk", 35, 1),
    ("work", "walk", 35, 1), ("heat", "walk", 30, 1), ("farm", "walk", 45, 1), ("farm", "walk", 50, 0.97), ("life", "walk", 70, 1.03),
    ("work", "stand", 30, 1), ("life", "sit", 40, 1.45), ("heat", "walk", 30, 0.78), ("life", "pair", 30, 1), ("farm", "walk", 40, 1),
    ("life", "run", 30, 1), ("life", "pair", 65, 1), ("work", "walk", 35, 1), ("farm", "stoop", 45, 1.12), ("life", "stand", 60, 1),
    # sheet b
    ("school", "pair", 35, 1), ("life", "walk", 40, 1), ("life", "walk", 55, 1), ("life", "pair", 70, 1), ("work", "stand", 50, 1.03),
    ("life", "walk", 30, 1), ("life", "walk", 22, 1), ("farm", "walk", 45, 1.12), ("life", "stand", 35, 1), ("life", "stand", 65, 1.12),
    ("life", "stand", 40, 1), ("farm", "walk", 45, 1), ("life", "ride", 45, 1), ("life", "sit", 70, 1.35), ("school", "stand", 35, 1),
    ("life", "pair", 40, 1), ("life", "stand", 50, 0.98), ("life", "stand", 40, 0.88), ("farm", "crouch", 50, 1.6), ("life", "walk", 25, 1),
]


def enc(v: int) -> str:
    v = max(0, min(4095, int(round(v))))
    return ALPHABET[v >> 6] + ALPHABET[v & 63]


def cut(path: str):
    g = cv2.imread(path, cv2.IMREAD_GRAYSCALE)
    H, W = g.shape
    ink = g < 140
    lab, n = ndimage.label(ink, structure=np.ones((3, 3)))
    cells: dict[tuple[int, int], np.ndarray] = {}
    for i, sl in enumerate(ndimage.find_objects(lab), start=1):
        part = lab[sl] == i
        if part.sum() < 25:
            continue
        cy = (sl[0].start + sl[0].stop) / 2
        cx = (sl[1].start + sl[1].stop) / 2
        key = (int(cy / (H / ROWS)), int(cx / (W / COLS)))
        m = cells.setdefault(key, np.zeros_like(ink))
        m[sl] |= part
    out = []
    for r in range(ROWS):
        for c in range(COLS):
            m = cells.get((r, c))
            if m is None:
                raise SystemExit(f"{path}: no figure in cell {r},{c}")
            ys, xs = np.nonzero(m)
            y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
            pad = 4
            crop = np.zeros((y1 - y0 + 2 * pad, x1 - x0 + 2 * pad), np.uint8)
            crop[pad:-pad, pad:-pad] = m[y0:y1, x0:x1].astype(np.uint8) * 255
            # smooth the generator's edge a little, then trace edges and holes
            soft = cv2.GaussianBlur(crop, (0, 0), 1.2)
            _, bw = cv2.threshold(soft, 127, 255, cv2.THRESH_BINARY)
            contours, _ = cv2.findContours(bw, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
            h = y1 - y0
            loops = []
            for ct in contours:
                if abs(cv2.contourArea(ct)) < 6:
                    continue
                ap = cv2.approxPolyDP(ct, 0.7, True).reshape(-1, 2)
                if len(ap) < 3:
                    continue
                # x from the figure's left, y up from its feet
                loops.append("".join(enc(x - pad) + enc(h - (y - pad)) for x, y in ap))
            # stance: the middle of the lowest tenth of the ink
            low = m[y1 - max(2, h // 10) : y1, x0:x1]
            fx = float(np.nonzero(low)[1].mean())
            out.append({"w": int(x1 - x0), "h": int(h), "ax": round(fx, 1), "loops": loops})
    return out


def write(name: str, const: str, figs: list, tags: list, kinds: str) -> None:
    if len(figs) != len(tags):
        raise SystemExit(f"{len(figs)} figures, {len(tags)} tags")
    lines = [
        "// Generated by tools/kids_figures.py from two silhouette sheets; do not edit by hand.",
        "// Each figure: width and height in sheet pixels, where its feet stand (from its left), what",
        "// the person is doing, their age, the share of the height that is the person standing, and",
        "// the outline loops (edges and holes), four symbols a point: x, then y up from the feet, two",
        "// base-64 symbols each.",
        "import type { FigureCode } from \"../scripts/figures\";",
        f"export const {const}: FigureCode[] = [",
    ]
    for f, (kind, pose, age, body) in zip(figs, tags):
        lines.append(f'  {{ w: {f["w"]}, h: {f["h"]}, ax: {f["ax"]}, kind: "{kind}", pose: "{pose}", age: {age}, body: {body}, loops: "{" ".join(f["loops"])}" }},')
    lines.append("];")
    dest = Path(__file__).resolve().parent.parent / "src" / "data" / f"{name}.ts"
    dest.write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")
    hs = [f["h"] for f in figs]
    print(f"{len(figs)} figures, heights {min(hs)}..{max(hs)}, {dest.stat().st_size} bytes -> {dest}")


def main():
    out = "E:/sitegen/out"
    write("kids", "KIDS", cut(f"{out}/kids-a.png") + cut(f"{out}/kids-b.png"), TAGS, "")
    write("adults", "ADULTS", cut(f"{out}/adults-a.png") + cut(f"{out}/adults-b.png"), ADULT_TAGS, "")


if __name__ == "__main__":
    main()
