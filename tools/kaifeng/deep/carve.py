"""A winged sea horse over waves, among clouds: the motif named in the accounts of the bank at Zhou Bridge,
drawn afresh (no photograph was traced). A height map, 7 m by 3.3 m, to .astro/deep/carve.npy."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur

OUT = Path(__file__).resolve().parents[3] / ".astro/deep"
K = 260  # px a metre
W, H = int(7 * K), int(3.3 * K)
lift = np.zeros((H, W), "f")


def curve(pts, closed=True, n=18):
    p = np.array(pts, float)
    q = np.vstack([p[-1], p, p[0], p[1]]) if closed else np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(q) - 2):
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        a, b, c, d = q[i - 1], q[i], q[i + 1], q[i + 2]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    return np.vstack(out + ([] if closed else [p[-1:]]))


def mask(f):
    im = Image.new("L", (W, H), 0)
    f(ImageDraw.Draw(im))
    return np.asarray(im) > 0


def solid(pts, round_=0.13, high=1.0, base=0.0):
    global lift
    m = mask(lambda d: d.polygon([(x * K, (3.3 - y) * K) for x, y in curve(pts)], fill=255))
    r = np.clip(edt(m) / (round_ * K), 0, 1)
    lift = np.maximum(lift, (base + high * np.sqrt(1 - (1 - r) ** 2)) * m)


def band(pts, w0, w1, high=0.7, base=0.0, closed=False):
    """a stroke with a round back, its width running from w0 to w1"""
    global lift
    c = curve(pts, closed, 26)
    n = len(c)
    def draw(d):
        for i, (x, y) in enumerate(c):
            t = i / (n - 1)
            r = (w0 + (w1 - w0) * t) * (0.35 + 0.65 * min(1, 5 * t, 6 * (1 - t) + 0.25)) * K
            d.ellipse((x * K - r, (3.3 - y) * K - r, x * K + r, (3.3 - y) * K + r), fill=255)
    m = mask(draw)
    r = edt(m)
    lift = np.maximum(lift, (base + high * np.sqrt(np.clip(1 - (1 - np.clip(r / (max(w0, w1) * K), 0, 1)) ** 2, 0, 1))) * m)


def groove(pts, w=0.014, deep=0.3):
    global lift
    c = curve(pts, False, 26)
    m = mask(lambda d: d.line([(x * K, (3.3 - y) * K) for x, y in c], fill=255, width=max(2, int(2 * w * K))))
    lift -= deep * blur(m.astype("f"), 1.6) * (lift > 0.05)


# waves along the foot, three overlapping rows of scales with rolled crests
for row in range(3):
    y0 = 0.52 - 0.2 * row
    for x0 in np.arange(-0.4 + 0.27 * (row % 2), 7.4, 0.54):
        for q in range(3):
            r = 0.31 - q * 0.085
            t = np.linspace(0.05, np.pi - 0.05, 7)
            band([(x0 + r * np.cos(a), y0 - 0.2 + r * np.sin(a) * 0.95) for a in t], 0.026, 0.026, 0.42, 0.1 * (2 - row) * 0)
for x0, s in ((0.9, 1), (2.55, -1), (4.6, 1), (6.2, -1)):
    band([(x0 - 0.45 * s, 0.35), (x0 - 0.2 * s, 0.66), (x0 + 0.12 * s, 0.82), (x0 + 0.33 * s, 0.7), (x0 + 0.26 * s, 0.52), (x0 + 0.1 * s, 0.56)], 0.085, 0.03, 0.75)
    band([(x0 - 0.3 * s, 0.3), (x0 - 0.05 * s, 0.52), (x0 + 0.1 * s, 0.6)], 0.05, 0.02, 0.6)


def cloud(x, y, k=1.0, s=1):
    """a ruyi head with a long tail"""
    for dx, dy, r in ((-0.13, 0.0, 0.125), (0.13, 0.0, 0.125), (0.0, 0.13, 0.15)):
        t = np.linspace(-0.6, 5.0, 12)
        rr = r * (1 - 0.13 * (t - t[0]))
        band([(x + k * (dx + s * q * np.cos(a)), y + k * (dy + q * np.sin(a))) for a, q in zip(t, rr)], 0.034 * k, 0.022 * k, 0.6)
    band([(x - s * 0.2 * k, y - 0.1 * k), (x - s * 0.5 * k, y - 0.17 * k), (x - s * 0.85 * k, y - 0.06 * k), (x - s * 1.25 * k, y - 0.13 * k)], 0.045 * k, 0.012, 0.55)
    band([(x - s * 0.1 * k, y - 0.17 * k), (x - s * 0.45 * k, y - 0.3 * k), (x - s * 0.8 * k, y - 0.2 * k)], 0.035 * k, 0.01, 0.5)


for c in ((0.75, 2.75, 1.0, -1), (1.05, 1.62, 0.8, 1), (5.95, 2.85, 1.05, 1), (6.35, 1.75, 0.9, -1), (3.0, 3.02, 0.62, 1), (4.9, 1.05, 0.6, 1), (0.6, 1.0, 0.55, -1)):
    cloud(*c)

# the horse, going left. Far legs first, lower in the stone
band([(2.95, 1.62), (2.5, 1.55), (2.12, 1.72), (1.78, 1.6)], 0.115, 0.05, 0.5)
band([(4.45, 1.62), (4.85, 1.4), (5.12, 1.5), (5.45, 1.3)], 0.13, 0.05, 0.5)
# body, neck and head as one mass
solid([(2.62, 1.86), (2.75, 1.58), (3.1, 1.46), (3.6, 1.5), (4.05, 1.45), (4.45, 1.5), (4.72, 1.74), (4.7, 2.02), (4.42, 2.16), (4.0, 2.1), (3.55, 2.06), (3.2, 2.18), (3.0, 2.44), (2.86, 2.66), (2.66, 2.8), (2.44, 2.72), (2.34, 2.42), (2.42, 2.1)], 0.26, 1.0)
solid([(2.78, 2.86), (2.6, 2.92), (2.38, 2.86), (2.16, 2.7), (1.98, 2.56), (1.9, 2.42), (2.0, 2.34), (2.16, 2.38), (2.3, 2.36), (2.44, 2.4), (2.6, 2.52), (2.76, 2.66)], 0.12, 1.0, 0.12)
solid([(2.68, 2.84), (2.72, 3.02), (2.8, 3.1), (2.86, 2.96), (2.8, 2.82)], 0.05, 0.8, 0.25)
# near legs, bent at a gallop, with hooves
band([(2.95, 1.75), (2.7, 1.42), (2.28, 1.34), (2.1, 1.1), (1.86, 1.06)], 0.17, 0.055, 0.95)
band([(4.5, 1.8), (4.62, 1.42), (4.98, 1.18), (5.3, 1.16), (5.62, 0.98)], 0.22, 0.05, 0.95)
for a, b in ((1.8, 1.05), (5.68, 0.95), (1.72, 1.58), (5.5, 1.28)):
    solid([(a - 0.09, b - 0.05), (a + 0.08, b - 0.06), (a + 0.09, b + 0.06), (a - 0.05, b + 0.07)], 0.05, 0.75)
# mane, wing and tail in locks
for i in range(8):
    t = i / 7
    x0, y0 = 2.74 + 0.42 * t, 2.9 - 0.72 * t
    band([(x0, y0), (x0 + 0.2, y0 + 0.12), (x0 + 0.42, y0 + 0.02), (x0 + 0.62 - 0.1 * t, y0 + 0.13)], 0.066, 0.014, 0.75, 0.3)
for i in range(6):
    a = 0.1 + i * 0.15
    band([(3.12 + 0.05 * i, 1.98), (3.4 + 0.12 * i, 2.18 + 0.05 * i), (3.78 + 0.16 * i, 2.32 + 0.075 * i - 0.08 * a), (4.2 + 0.2 * i, 2.36 + 0.1 * i)], 0.075, 0.016, 0.62, 0.5 - 0.05 * i)
for i in range(5):
    band([(4.66, 2.0), (4.95, 2.2 - 0.05 * i), (5.25, 2.1 - 0.1 * i), (5.55 + 0.05 * (i % 2), 2.32 - 0.16 * i)], 0.085, 0.016, 0.72, 0.1)
# the cutter's lines
groove([(2.2, 2.62), (2.27, 2.68), (2.36, 2.66)], 0.014, 0.6)
groove([(1.95, 2.44), (2.06, 2.46), (2.14, 2.52)], 0.01, 0.5)
groove([(2.48, 2.5), (2.42, 2.62), (2.5, 2.74)], 0.012, 0.45)
groove([(2.62, 2.45), (2.58, 2.2), (2.72, 1.95)], 0.012, 0.35)
groove([(2.95, 2.1), (3.05, 1.85), (2.98, 1.62)], 0.013, 0.35)
groove([(4.28, 2.08), (4.18, 1.86), (4.3, 1.62)], 0.013, 0.35)
for i in range(4):
    groove([(3.35 + 0.2 * i, 1.64), (3.42 + 0.2 * i, 1.55), (3.52 + 0.2 * i, 1.58)], 0.01, 0.28)
r = np.random.default_rng(3)
wear = blur(r.normal(size=(H, W)), 14); wear /= wear.std()
lift = np.maximum(blur(lift, 1.5) * (1 - 0.1 * np.clip(wear, 0, 2)), 0)
np.save(OUT / "carve.npy", lift[::4, ::4].astype("f2"))
gy, gx = np.gradient(lift * 9)
Image.fromarray(np.clip(150 + 60 * (gx * -0.7 + gy * -0.7) * 2 + 18 * lift, 0, 255).astype(np.uint8)).save(OUT / "carve.jpg")
