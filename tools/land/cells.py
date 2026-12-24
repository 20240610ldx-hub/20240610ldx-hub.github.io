r"""Turns the painted sheets of the home page's landscape into dark silhouettes, razor-thin contour rims,
and coherent directional ASCII brushstroke maps calibrated directly to the reference tone curve
(option A: hillside and foliage rendered entirely in symbols).

python tools/land/cells.py   → src/assets/land/sheets.png, src/data/land-sheets.json

Each half-cell pixel in the lossless RGB sheet encodes:
  R: silhouette / base block — 0 empty, 1 dark rock body, 2 thin terrace contour rim
  G: whole-cell exact glyph index into GLYPHS in stage.ts (0 = none)
  B: whole-cell glyph ink tier — 0 none, 1 dim, 2 stroke, 3 field, 4 rim (brightest)
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SHEETS = {
    "cliff": ("cliff", 95, (0, 0, 1, 1), False),
    "hill": ("hill", 70, (0, 0, 1, 1), False),
    "bough": ("tree", 40, (0, 0, 1, 0.42), False),
    "spit": ("spit", 15, (0, 0, 1, 1), False),
    "bank": ("spit", 27, (0, 0, 1, 1), True),
}
NARROW = {"cliff": 58, "hill": 46, "bough": 25, "spit": 9, "bank": 15}
SHEETS |= {f"{n}-s": (SHEETS[n][0], rows, *SHEETS[n][2:]) for n, rows in NARROW.items()}

# Exact glyph palette (1-indexed; must match GLYPHS in src/scripts/land/stage.ts)
GLYPHS = " #=~-\"^VA&*%/\\|:;.'+n"
G_ID = {ch: i for i, ch in enumerate(GLYPHS)}


def crumbs(m, least=7):
    """Drop isolated specks smaller than `least` half-cells."""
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


def blur2d(arr, radius=1.2):
    im = Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(radius)), np.float32) / 255.0


def smooth_noise(rows, cols, seed, radius=1.8):
    rng = np.random.default_rng(seed)
    raw = rng.random((rows, cols), dtype=np.float32)
    sm = blur2d(raw, radius)
    lo, hi = float(sm.min()), float(sm.max())
    return (sm - lo) / max(1e-5, hi - lo) * 2.0 - 1.0


def structure_orientation(tone_cell):
    r"""Compute dominant brush-stroke tangent direction per cell:
    0 = horizontal (= ~), 1 = rising (/), 2 = vertical (|), 3 = falling (\).
    """
    sm = blur2d(tone_cell, 0.9)
    gy, gx = np.gradient(sm)
    jxx = blur2d(np.clip(gx * gx * 8, 0, 1), 1.8)
    jyy = blur2d(np.clip(gy * gy * 8, 0, 1), 1.8)
    jxy = blur2d(np.clip(gx * gy * 8 + 0.5, 0, 1), 1.8) - 0.5
    grad_ang = 0.5 * np.arctan2(2.0 * jxy, jxx - jyy)
    tang = -(grad_ang + np.pi / 2.0)
    tang = np.mod(tang, np.pi)
    coh = np.hypot(jxx - jyy, 2.0 * jxy) / (jxx + jyy + 1e-4)
    bin_idx = (np.floor((tang + np.pi / 8.0) / (np.pi / 4.0)).astype(np.int32)) % 4
    return bin_idx, coh


def detect_terrace_rim(there, tone):
    """Find crisp bright terrace contour lips on the hillside."""
    h, w = tone.shape
    below2 = np.vstack([tone[2:], tone[-2:]])
    below3 = np.vstack([tone[3:], tone[-3:]])
    above2 = np.vstack([tone[:2], tone[:-2]])
    there_below = np.vstack([there[1:], there[-1:]])
    drop = tone - np.minimum(below2, below3)
    cand = there & there_below & (
        ((tone > 0.74) & (drop > 0.24))
        | ((tone > 0.82) & ((tone - below2) > 0.28) & ((tone - above2) > 0.08))
    )
    cand_below = np.vstack([cand[1:], np.zeros((1, w), dtype=bool)])
    rim = cand & (~cand_below)
    sky_above = ~np.vstack([np.ones((1, w), dtype=bool), there[:-1]])
    rim &= ~sky_above
    return crumbs(rim, least=6)


def bake_sheet(kind, rows, im, turned, seed):
    if turned:
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    h, w = rows * 2, round(im.width / im.height * rows) * 2
    cols = w // 2
    a = np.asarray(im, np.float32) / 255.0
    fit = lambda c: np.asarray(Image.fromarray(c).resize((w, h), Image.Resampling.BOX))
    cover = fit(a[..., 3])
    tone = np.where(cover > 0.01, fit(a[..., 0] * a[..., 3]) / np.maximum(cover, 0.01), 0.0)
    there = crumbs(cover > 0.5)

    rim = np.zeros((h, w), dtype=bool)
    if kind == "hill":
        rim = detect_terrace_rim(there, tone)
        rim[int(h * 0.76) :, :] = False
    R = np.where(there, np.where(rim, 2, 1), 0).astype(np.uint8)

    cell_cov = there.reshape(rows, 2, cols, 2).mean(axis=(1, 3))
    cell_full = there.reshape(rows, 2, cols, 2).all(axis=(1, 3))
    cell_rim = rim.reshape(rows, 2, cols, 2).any(axis=(1, 3))
    under_rim = np.vstack([np.zeros((1, cols), dtype=bool), cell_rim[:-1]])
    cell_tone = tone.reshape(rows, 2, cols, 2).mean(axis=(1, 3))
    local_mean = blur2d(cell_tone, 2.2)
    detail = cell_tone - local_mean
    orient, coh = structure_orientation(cell_tone)

    drift_a = smooth_noise(rows, cols, seed, radius=2.1)
    drift_b = smooth_noise(rows, cols, seed + 17, radius=1.2)

    sky = cell_cov < 0.5
    near_top = np.zeros((rows, cols), dtype=bool)
    for dy in range(1, 5):
        shifted = np.vstack([np.ones((dy, cols), dtype=bool), sky[:-dy]])
        near_top |= shifted
    # Thin-twig mask for bough: keep slim branches pure dark silhouette with zero stray symbols
    thick_foliage = (
        cell_full
        & np.vstack([np.zeros((1, cols), dtype=bool), cell_full[:-1]])
        & np.vstack([cell_full[1:], np.zeros((1, cols), dtype=bool)])
    )
    under_rim2 = np.vstack([np.zeros((2, cols), dtype=bool), cell_rim[:-2]])

    G = np.zeros((rows, cols), dtype=np.uint8)
    B = np.zeros((rows, cols), dtype=np.uint8)
    ys, xs = np.mgrid[0:rows, 0:cols]
    yn = ys / max(1.0, rows - 1.0)
    xn = xs / max(1.0, cols - 1.0)

    def put(y, x, ch, tier):
        G[y, x] = G_ID[ch]
        B[y, x] = tier

    for y in range(rows):
        for x in range(cols):
            if not cell_full[y, x] or cell_rim[y, x]:
                continue
            t = float(cell_tone[y, x])
            d = float(detail[y, x])
            o = int(orient[y, x])
            c = float(coh[y, x])
            yf = float(yn[y, x])
            xf = float(xn[y, x])
            da = float(drift_a[y, x])
            db = float(drift_b[y, x])

            if kind == "bough":
                # Pine tree canopy: keep thin twigs pure dark silhouette; crisp airy A/V/&/* crowns
                if not thick_foliage[y, x] or t < 0.30:
                    continue
                tv = t + da * 0.05
                if tv > 0.64:
                    put(y, x, "&" if db > -0.10 else "*", 4)
                elif tv > 0.49:
                    put(y, x, "V" if db > -0.05 else "A", 4 if tv > 0.56 else 3)
                elif tv > 0.38:
                    put(y, x, "*" if db > 0.20 else ("A" if db > -0.35 else "V"), 3)
                elif tv > 0.31:
                    put(y, x, "^" if db > 0.0 else "~", 2)

            elif kind == "hill":
                # Calibrated 1:1 to reference Dawn & Dusk hillside luminance profile:
                # ~55% deep dark rock with crisp shadow bands under terrace rims,
                # rhythmic structured horizontal terraces, and luminous diagonal sunlit ribs.
                if (under_rim[y, x] and t < 0.50) or (under_rim2[y, x] and t < 0.38):
                    continue
                if t < 0.23:
                    continue

                # Mountain peak directly behind/above dormitory: deep velvet dark rock with very sparse / and % accents
                if yf < 0.26 and xf > 0.72:
                    if t > 0.56 and ((x * 5 + y * 11) % 7 == 0):
                        put(y, x, "%" if (x + y) % 3 == 0 else "/", 3)
                    elif t > 0.34 and ((x * 3 + y * 7) % 5 == 0):
                        put(y, x, "/" if o != 3 else "\\", 1)
                    continue

                # Natural wooded shrubs along the right flank below the dormitory roof (mixed organic foliage, no vertical striping)
                if xf > 0.86 and 0.26 <= yf < 0.45:
                    h = ((x * 37 + y * 73 + (x ^ y) * 19) & 15) / 15.0
                    tv = t + da * 0.05
                    if tv > 0.48:
                        put(y, x, "V" if h < 0.36 else ("A" if h < 0.62 else ("&" if h < 0.82 else "*")), 4 if tv > 0.58 else 3)
                    elif tv > 0.35:
                        put(y, x, "V" if h < 0.38 else ("*" if h < 0.70 else "A"), 3 if tv > 0.42 else 2)
                    elif tv > 0.27 and (x + y) % 2 == 0:
                        put(y, x, "*" if h < 0.5 else "^", 1)
                    continue

                # Bush / shrub line along the upper-left silhouette crest behind the terraces
                if near_top[y, x] and yf < 0.48 and t < 0.44:
                    if t > 0.33:
                        put(y, x, "&" if db > 0.25 else ("V" if db > -0.25 else "A"), 3)
                    elif t > 0.26:
                        put(y, x, "*" if db > 0.0 else "^", 2)
                    continue

                # Upper terraced fields (yf < 0.60) vs sweeping steep valley slope
                in_terrace = yf < 0.60 and t > 0.38 and (o == 0 or c < 0.42)
                if in_terrace:
                    tv = t + da * 0.04
                    # Top terraces immediately below the dormitory: spaced 'n' sprouts + slender = / # strips
                    if 0.20 <= yf < 0.36 and xf > 0.24:
                        if y % 2 == 1 and tv > 0.44 and tv < 0.72:
                            if x % 2 == 0:
                                put(y, x, "n", 4 if tv > 0.58 else 3)
                        elif tv > 0.68:
                            put(y, x, "#", 4)
                        elif tv > 0.52:
                            put(y, x, "=", 4 if tv > 0.60 else 3)
                        elif tv > 0.42:
                            put(y, x, "~" if db > 0.0 else "-", 2)
                    # Middle lush terrace ribbon just above the lower farmhouse: crisp VVVVVVV band
                    elif 0.40 <= yf < 0.49 and 0.14 < xf < 0.52 and t > 0.48:
                        put(y, x, "V" if db > -0.68 else "A", 4 if t > 0.58 else 3)
                    else:
                        if tv > 0.68:
                            put(y, x, "#", 4)
                        elif tv > 0.54:
                            put(y, x, "=", 4 if tv > 0.60 else 3)
                        elif tv > 0.44:
                            put(y, x, "~", 3 if tv > 0.49 else 2)
                        elif tv > 0.39 and (x % 2 == 0):
                            put(y, x, "-", 2)
                else:
                    # Steep valley slopes: quiet velvet dark rock + bright diagonal sunlit crest & rock ribs
                    eff = t + max(0.0, d) * 0.72 + da * 0.04
                    if eff > 0.53:
                        if o == 0:
                            put(y, x, "#", 4)
                        else:
                            put(y, x, "%" if db > -0.10 else "#", 4)
                    elif eff > 0.43:
                        if o == 0:
                            put(y, x, "=", 3)
                        elif o == 3 or (yf > 0.68 and o != 1):
                            put(y, x, "%" if db > 0.25 else "\\", 4 if eff > 0.48 else 3)
                        elif o == 2:
                            put(y, x, "|", 3)
                        else:
                            put(y, x, "%" if db > 0.25 else "/", 4 if eff > 0.48 else 3)
                    elif eff > 0.32:
                        if o == 0:
                            put(y, x, "~", 2)
                        elif o == 3 or (yf > 0.70 and o != 1):
                            put(y, x, "\\", 2)
                        elif o == 2:
                            put(y, x, "|", 2)
                        else:
                            put(y, x, "/", 2)
                    elif t > 0.24:
                        # Subtle engraved shadow grain (quiet dim tier for velvety depth)
                        if (x + y) % 2 == 0 or t > 0.28:
                            put(y, x, "/" if o == 1 else ("\\" if o == 3 else ":"), 1)

            elif kind == "cliff":
                # Left gorge cliff: sleek dark rock with bright sunlit ridges
                if t < 0.20:
                    continue
                eff = t + max(0.0, d) * 0.50 + da * 0.04
                if eff > 0.62:
                    put(y, x, "#" if o == 0 else ("%" if db > 0 else "#"), 4)
                elif eff > 0.44:
                    put(y, x, "=" if o == 0 else ("\\" if o != 2 else "|"), 3)
                elif eff > 0.30:
                    put(y, x, "\\" if o != 2 else "|", 2)
                elif t > 0.23 and (x + y) % 2 == 0:
                    put(y, x, ":", 1)

            elif kind == "bank":
                # Right foreground riverbank: calm horizontal strata
                if t < 0.24:
                    continue
                tv = t + da * 0.045
                if tv > 0.68:
                    put(y, x, "#", 4)
                elif tv > 0.50:
                    put(y, x, "=", 3)
                elif tv > 0.34:
                    put(y, x, "~", 2)
                elif tv > 0.27:
                    put(y, x, "-", 2)
                elif (x + y) % 2 == 0:
                    put(y, x, ":", 1)

            else:
                # Left spit under standing stones: crisp horizontal grass/earth strata
                if t < 0.23:
                    continue
                tv = t + da * 0.04
                if tv > 0.64:
                    put(y, x, "#", 4)
                elif tv > 0.46:
                    put(y, x, "=", 3)
                elif tv > 0.32:
                    put(y, x, "~", 2)
                elif tv > 0.26:
                    put(y, x, "-", 1)

    G2 = np.repeat(np.repeat(G, 2, axis=0), 2, axis=1)
    B2 = np.repeat(np.repeat(B, 2, axis=0), 2, axis=1)
    G2 = np.where(there, G2, 0).astype(np.uint8)
    B2 = np.where(there, B2, 0).astype(np.uint8)
    return np.stack([R, G2, B2], axis=-1)


parts, at, y = [], {}, 0
for idx, (name, (file, rows, box, turned)) in enumerate(SHEETS.items()):
    im = Image.open(ROOT / f"tools/land/sheets/{file}.webp").convert("RGBA")
    im = im.crop([round(b * d) for b, d in zip(box, (im.width, im.height) * 2)])
    kind = name.replace("-s", "")
    rgb = bake_sheet(kind, rows, im, turned, seed=101 + idx * 37)
    h, w, _ = rgb.shape
    parts.append(rgb)
    at[name] = [y, w, h]
    y += h

sheet = np.zeros((y, max(p.shape[1] for p in parts), 3), dtype=np.uint8)
for p, (top, w, h) in zip(parts, at.values()):
    sheet[top : top + h, :w] = p
out = ROOT / "src/assets/land/sheets.png"
out.parent.mkdir(parents=True, exist_ok=True)
Image.fromarray(sheet, mode="RGB").save(out, optimize=True)
(ROOT / "src/data/land-sheets.json").write_text(json.dumps(at) + "\n", encoding="utf-8")
print(out.stat().st_size, "bytes", at)
