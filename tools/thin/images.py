"""Cut the coins out of the museum photographs and size the note for the page.

usage: python -I tools/thin/images.py <download_dir> <public_dir> [preview_dir]
  download_dir  the originals: m<objectID>-0.jpg from the Metropolitan Museum's open-access collection
                (public domain, CC0) and the Ming note photograph from Wikimedia Commons (public domain)
  public_dir    public/thinning-money
  preview_dir   optional: writes each photograph with its outline drawn on it, for checking

The coins lie on grained paper with a soft shadow and two are nearly the paper's colour, which defeats
automatic masking. Their outlines are traced by hand (outlines.json) and then pulled to the nearest sharp
edge, at most a few pixels away. Each coin is cropped to a square on its centre.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

src, out = Path(sys.argv[1]), Path(sys.argv[2])
preview = Path(sys.argv[3]) if len(sys.argv) > 3 else None
out.mkdir(parents=True, exist_ok=True)
OUTLINES = json.loads((Path(__file__).with_name("outlines.json")).read_text(encoding="utf-8"))
NOTE = "洪武年間大明通行寶鈔壹貫_Zhuokarts_05.jpg"  # a one-string note; Commons, public domain
N = 720  # points round each outline


def resample(pts, n):
    closed = np.vstack([pts, pts[:1]])
    seg = np.hypot(*np.diff(closed, axis=0).T)
    at = np.concatenate([[0], np.cumsum(seg)])
    s = np.linspace(0, at[-1], n, endpoint=False)
    return np.stack([np.interp(s, at, closed[:, i]) for i in range(2)], 1)


def circular(v, half, f):
    ext = np.concatenate([v[-half:], v, v[:half]])
    return np.array([f(ext[i:i + 2 * half + 1], axis=0) for i in range(len(v))])


def snap(lab, pts, reach=5.0):
    """move each point along its normal to the strongest edge within `reach` pixels, preferring to stay"""
    soft = cv2.GaussianBlur(lab, (0, 0), 1.1)
    gx = [cv2.Scharr(soft[..., c], cv2.CV_32F, 1, 0) * k for c, k in ((0, 1.0), (1, 2.0), (2, 2.0))]
    gy = [cv2.Scharr(soft[..., c], cv2.CV_32F, 0, 1) * k for c, k in ((0, 1.0), (1, 2.0), (2, 2.0))]
    tan = np.roll(pts, -3, 0) - np.roll(pts, 3, 0)
    tan /= np.linalg.norm(tan, axis=1, keepdims=True)
    nor = np.stack([tan[:, 1], -tan[:, 0]], 1)
    off = np.arange(-reach, reach + 0.01, 0.5)
    xs = (pts[:, None, 0] + nor[:, None, 0] * off[None, :]).astype(np.float32)
    ys = (pts[:, None, 1] + nor[:, None, 1] * off[None, :]).astype(np.float32)
    strength = 0
    for a, b in zip(gx, gy):
        da = cv2.remap(a, xs, ys, cv2.INTER_LINEAR) * nor[:, None, 0].astype(np.float32)
        db = cv2.remap(b, xs, ys, cv2.INTER_LINEAR) * nor[:, None, 1].astype(np.float32)
        strength = strength + np.abs(da + db)
    strength = strength * np.exp(-((off / (0.75 * reach)) ** 2))[None, :]
    move = off[np.argmax(strength, axis=1)]
    move = circular(circular(move, 6, np.median), 4, np.mean)
    return pts + nor * move[:, None]


# the Met's own measurements of the four coins (collection records 08.170.89, .332, .334, .375)
MET = {
    "augustus": dict(id=248037, acc="08.170.89", mm=20.5, thick=1.9, g=3.8, date="29–27 BC"),
    "marcus": dict(id=248048, acc="08.170.332", mm=18.6, thick=2.1, g=3.29, date="176–177"),
    "severus": dict(id=248049, acc="08.170.334", mm=18.8, thick=2.0, g=3.2, date="202–210"),
    "aurelian": dict(id=248055, acc="08.170.375", mm=20.3, thick=2.5, g=4.1, date="270–275"),
}
shape = {}
for name, o in OUTLINES.items():
    if name == "note":
        continue
    bgr = cv2.imdecode(np.fromfile(str(src / o["file"]), np.uint8), cv2.IMREAD_COLOR)
    h, w = bgr.shape[:2]
    scale = 1100 / max(h, w)
    small = cv2.resize(bgr, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(small, cv2.COLOR_BGR2LAB).astype(np.float32)
    traced = np.array(o["pts"], float)
    traced = (traced - [50, 30]) / o["k"] + [o["x0"], o["y0"]]
    pts = resample(traced, N)
    pts = circular(pts, 3, np.mean)
    pts = snap(lab, pts)
    pts = circular(pts, 2, np.mean)

    big = np.zeros((small.shape[0] * 4, small.shape[1] * 4), np.uint8)
    cv2.fillPoly(big, [np.round(pts * 4).astype(np.int32)], 255, cv2.LINE_AA)
    big = cv2.erode(big, np.ones((5, 5), np.uint8))
    alpha = cv2.resize(big, (small.shape[1], small.shape[0]), interpolation=cv2.INTER_AREA)
    (cx, cy), r = cv2.minEnclosingCircle(np.round(pts * 4).astype(np.int32))
    cx, cy, r = cx / 4, cy / 4, int(r / 4 + 5)
    rgba = np.dstack([cv2.cvtColor(small, cv2.COLOR_BGR2RGB), alpha])
    canvas = np.zeros((2 * r, 2 * r, 4), np.uint8)
    x0, y0 = int(round(cx)) - r, int(round(cy)) - r
    sx0, sy0 = max(0, x0), max(0, y0)
    sx1, sy1 = min(small.shape[1], x0 + 2 * r), min(small.shape[0], y0 + 2 * r)
    canvas[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = rgba[sy0:sy1, sx0:sx1]
    canvas[canvas[..., 3] == 0] = 0
    # the outline in the texture's own square, 0..1, for the page's three-dimensional coin
    edge = resample(pts, 160)
    shape[name] = dict(pts=[[round(float((px - x0) / (2 * r)), 4), round(float((py - y0) / (2 * r)), 4)] for px, py in edge], **MET[name])
    im = Image.fromarray(canvas, "RGBA")
    size = min(720, im.width)
    im = im.resize((size, size), Image.LANCZOS)
    im.save(out / f"{name}.webp", "WEBP", quality=80, alpha_quality=90, method=6)
    im.resize((300, 300), Image.LANCZOS).save(out / f"{name}-s.webp", "WEBP", quality=78, alpha_quality=88, method=6)
    print(name, size, (out / f"{name}.webp").stat().st_size, (out / f"{name}-s.webp").stat().st_size)
    if preview:
        ov = small.copy()
        cv2.polylines(ov, [np.round(pts).astype(np.int32)], True, (0, 0, 255), 1, cv2.LINE_AA)
        cv2.imencode(".png", ov[max(0, int(cy) - r):int(cy) + r, max(0, int(cx) - r):int(cx) + r])[1].tofile(str(preview / f"ov_{name}.png"))

(Path(__file__).resolve().parents[2] / "src" / "data" / "forms" / "thinning-money-coins.json").write_text(json.dumps(shape, separators=(",", ":")), encoding="utf-8")

# the note lies on a black ground: keep what is lighter than it, filled, so that the ragged edge of the paper stays
raw = cv2.imdecode(np.fromfile(str(src / NOTE), np.uint8), cv2.IMREAD_COLOR)
light = (cv2.cvtColor(raw, cv2.COLOR_BGR2GRAY) > 34).astype(np.uint8)
light = cv2.morphologyEx(light, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
n, comp, stats, _ = cv2.connectedComponentsWithStats(light)
paper = (comp == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
cnts, _ = cv2.findContours(paper, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
paper = np.zeros_like(paper)
cv2.drawContours(paper, cnts, -1, 255, -1)
paper = cv2.erode(paper, np.ones((9, 9), np.uint8))
x, y, w, h = cv2.boundingRect(paper)
# lifted a little, evenly, so that the print reads on screen; the colour is left as it is
rgb = np.clip((cv2.cvtColor(raw, cv2.COLOR_BGR2RGB).astype(np.float32) - 8) * 1.22 + 10, 0, 255).astype(np.uint8)
note = Image.fromarray(np.dstack([rgb, paper])[y:y + h, x:x + w], "RGBA")
note = note.resize((int(note.width * 900 / note.height), 900), Image.LANCZOS)
note.save(out / "note.avif", "AVIF", quality=52, speed=4)
print("note", note.size, (out / "note.avif").stat().st_size)
