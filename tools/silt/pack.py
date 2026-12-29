"""The pictures the page loads (public/silt), from the renders in the work folder.
    python -X utf8 -I tools/silt/pack.py <work folder>
hills-<bare|built|green>-<1536|3072>.avif: the hills with a sky laid in, the same sky in all three.
hills-key.avif: when fields and dams came (red), when plants came (green), how far off (blue; white is sky).
ledge-<1536|3072>.avif: the stone, repeating sideways."""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, str(Path(__file__).parent))
import grade as G

SRC = Path(sys.argv[1]); OUT = Path(__file__).resolve().parents[2] / "public/silt"; OUT.mkdir(parents=True, exist_ok=True)


def save(im, name, q, sub="4:2:0"):
    im.save(OUT / name, "AVIF", quality=q, speed=2, subsampling=sub); print(name, im.size, round((OUT / name).stat().st_size / 1024, 1), "KB")


def fbm(x, y, seed, octaves=6, rough=0.55):
    r = np.random.default_rng(seed); out, amp, tot = 0, 1.0, 0
    for _ in range(octaves):
        g = r.random((256, 256)).astype("f"); g = np.pad(g, ((0, 1), (0, 1)), "wrap")
        u, v = np.mod(x, 256), np.mod(y, 256); i, j = v.astype(int), u.astype(int); a, b = u - j, v - i
        a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
        out = out + amp * ((g[i, j] * (1 - a) + g[i, j + 1] * a) * (1 - b) + (g[i + 1, j] * (1 - a) + g[i + 1, j + 1] * a) * b)
        tot += amp; amp *= rough; x, y = x * 2.03 + 11.3, y * 2.03 + 5.7
    return out / tot


def sky(h, w):
    """a clear dry day: deep blue overhead, pale at the hills, thin cloud drawn out by the wind"""
    y, x = np.mgrid[0:h, 0:w].astype("f"); v = y / h; u = (x / w - 0.5) * 1.24
    up = np.maximum((0.385 - v) * 1.24 / 2.4, 0.004)  # slope of the line of sight
    top, low = np.array([0.43, 0.63, 0.84], "f"), np.array([0.90, 0.905, 0.87], "f")
    t = np.clip(v / 0.36, 0, 1)[..., None]
    c = top + (low - top) * t ** 1.25
    px, py = u / (up + 0.05), 1 / (up + 0.05)
    q = fbm(px * 0.42 + 3, py * 0.5, 4, 3) * 2.4
    n = fbm(px * 0.55 + q, py * 1.25 + q * 0.5, 5, 7, 0.56)
    m = np.clip((n - 0.50) / 0.22, 0, 1) ** 1.3 * np.clip((0.40 - v) / 0.16, 0, 1)
    lit = fbm(px * 0.55 + q - 0.10, py * 1.25 + q * 0.5 + 0.06, 5, 7, 0.56)
    tone = np.clip(0.93 + (n - lit) * 2.2, 0.80, 1.0)[..., None] * np.array([1.0, 0.985, 0.955], "f")
    return c * (1 - 0.80 * m[..., None]) + tone * 0.80 * m[..., None]


pics = {}
for s in ("bare", "built", "green"):
    c, al, k = G.grade(SRC, s); pics[s] = (c, al, k)
h, w = pics["bare"][0].shape[:2]
S = sky(h, w)
for s, (c, al, k) in pics.items():
    im = c * al[..., None] + S * (1 - al[..., None])
    im = Image.fromarray((np.clip(im, 0, 1) * 255 + 0.5).astype("uint8"))
    save(im.resize((1536, 640), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.8, 45, 2)), f"hills-{s}-1536.avif", 50)
    if w >= 3072: save(im.filter(ImageFilter.UnsharpMask(0.8, 30, 2)), f"hills-{s}-3072.avif", 46)
kb, kg = pics["built"][2], pics["green"][2]
land = kg[..., 3] > 0.5
river = np.where(land, kg[..., 2], 9e9) < 899
o1 = np.where((kb[..., 3] > 0.5) & ~river, kb[..., 0], 1); o3 = np.where(land & ~river, kg[..., 1], 1)
d = np.where(land, np.sqrt(np.clip((kg[..., 2] - 230) / 7100, 0, 1)) * 0.90, 1)
key = np.dstack([np.clip(o1, 0, 1), np.clip(o3, 0, 1), d]).astype("f")
key = Image.fromarray((key * 255 + 0.5).astype("uint8")).resize((1536, 640), Image.BOX)
save(key, "hills-key.avif", 62, "4:4:4")
L = G.film(np.load(SRC / "ledge.npy").astype("f")) ** (1 / 2.2)
L = np.clip(L + 0.12 * (L - 0.5) * (1 - np.abs(2 * L - 1)), 0, 1)
L = Image.fromarray((L * 255 + 0.5).astype("uint8"))
save(L, "ledge-3072.avif", 48); save(L.resize((1536, round(1536 * L.height / L.width)), Image.LANCZOS), "ledge-1536.avif", 50)
Image.open(OUT / "hills-green-1536.avif").save(SRC / "p1.png"); Image.open(OUT / "hills-bare-1536.avif").save(SRC / "p0.png")
