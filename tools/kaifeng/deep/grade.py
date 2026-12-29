"""Air, light and paper for the six pictures: linear light in, 8-bit PNG out (.astro/deep/<era>.png with alpha).
    python -I tools/kaifeng/deep/grade.py song tang ...
Distance comes from the key (each pixel's height, and the ray through it), so haze is laid in here and
can be changed without rendering again."""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image

OUT = Path(__file__).resolve().parents[3] / ".astro/deep"
LEVEL = {"liang": -13.0, "tang": -11.0, "song": -8.0, "jin": -6.2, "ming": -4.3, "qing": -0.6}
WIDE, TALL, FAR, EYE, HORIZON = 100.0, 50.0, 95.0, 24.5, 0.22
# haze: colour near the horizon (display values), distance at which it takes 63%, exposure, warmth
AIR = {
    "liang": ((0.92, 0.87, 0.78), 430, 1.04, (1.02, 1.0, 0.96)),
    "tang": ((0.86, 0.89, 0.90), 900, 1.0, (1.02, 1.0, 0.97)),
    "song": ((0.84, 0.90, 0.95), 1150, 1.0, (1.01, 1.0, 0.985)),
    "jin": ((0.94, 0.86, 0.74), 780, 1.05, (1.03, 1.0, 0.95)),
    "ming": ((0.83, 0.88, 0.92), 950, 1.0, (1.0, 1.0, 0.99)),
    "qing": ((0.92, 0.89, 0.82), 800, 1.0, (1.03, 1.0, 0.95)),
}


def film(x):
    """a soft shoulder that keeps colour (after Hable), white at about 5"""
    f = lambda v: (v * (0.22 * v + 0.03) + 0.002) / (v * (0.22 * v + 0.3) + 0.06) - 0.0333
    return np.clip(f(np.maximum(x, 0) * 1.9) / f(np.float32(9.0)), 0, 1)


def read(p):
    return np.load(p).astype("f")


def grade(era, w=None):
    a, key = read(OUT / f"{era}.npy"), read(OUT / f"{era}-key.npy")
    h, W = a.shape[:2]
    # nothing below the front edge: there the picture shows the cut face instead (cut.py)
    face = EYE - ((np.arange(h)[:, None] + 0.5) / h - HORIZON) * TALL
    edge = LEVEL[era] + 0.02
    al = a[..., 3:] * np.clip((face - edge) / (TALL / h) + 0.5, 0, 1)[..., None]
    c = a[..., :3] / np.maximum(a[..., 3:], 1e-4)
    far_c, reach, ex, tint = AIR[era]
    down = (np.arange(h)[:, None] + 0.5) / h * TALL - HORIZON * TALL  # metres below the horizon on the cut face
    z = key[..., 0] - 20
    drop = EYE - z
    t = np.where(np.abs(down) > 0.02, drop / np.where(np.abs(down) > 0.02, down, 1), 60)  # distance in units of FAR
    t = np.where((t > 0.9) & (t < 80), t, 80)
    t = np.where(key[..., 3] > 0.5, t, 80)
    t = np.minimum(t, cv2.GaussianBlur(t.astype("f"), (0, 0), 1.2) + 0.3)
    dist = (t - 1) * FAR
    air = 1 - np.exp(-np.power(np.maximum(dist - 25, 0) / reach, 0.92))
    x = film(c * ex * np.array(tint, "f"))
    x = np.power(x, 1 / 2.2)
    g = x.mean(-1, keepdims=True)
    x = np.clip(g + (x - g) * 1.13, 0, 1)
    x = x + 0.10 * (x - 0.5) * (1 - np.abs(2 * x - 1))
    x = x * (1 - air[..., None]) + np.array(far_c, "f") * air[..., None]
    im = np.dstack([np.clip(x, 0, 1), al])
    return (im * 255 + 0.5).astype(np.uint8), key


if __name__ == "__main__":
    for era in sys.argv[1:]:
        im, _ = grade(era)
        Image.fromarray(im).save(OUT / f"{era}.png")
        far_c = AIR[era][0]
        h = im.shape[0]
        sky = np.linspace(0, 1, h)[:, None, None]
        top = np.array(far_c) * 0.72 + np.array([0.42, 0.6, 0.82]) * 0.28
        bg = np.where(sky < HORIZON, top + (np.array(far_c) - top) * (sky / HORIZON), np.array([0.55, 0.42, 0.28]))
        al = im[..., 3:] / 255
        Image.fromarray(((im[..., :3] / 255 * al + bg * (1 - al)) * 255).astype(np.uint8)).save(OUT / f"{era}-proof.jpg", quality=90)
        print(era, im.shape)
