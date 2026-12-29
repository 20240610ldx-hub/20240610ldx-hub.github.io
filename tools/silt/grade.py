"""Air and film for the hills (scene.py): linear light in, display values out. Distance comes from the key.
    python -I tools/silt/grade.py <work folder> state ..."""
import sys
from pathlib import Path
import cv2, numpy as np

HAZE, REACH = np.array([0.90, 0.905, 0.885], "f"), 9000.0


def film(x):
    f = lambda v: (v * (0.22 * v + 0.03) + 0.002) / (v * (0.22 * v + 0.3) + 0.06) - 0.0333
    return np.clip(f(np.maximum(x, 0) * 1.9) / f(np.float32(9.0)), 0, 1)


def grade(out, state):
    a, k = np.load(out / f"{state}.npy").astype("f"), np.load(out / f"{state}-key.npy").astype("f")
    c = film(a[..., :3] / np.maximum(a[..., 3:], 1e-4) * np.array([1.02, 1.0, 0.97], "f")) ** (1 / 2.2)
    g = c.mean(-1, keepdims=True); c = np.clip(g + (c - g) * 1.14, 0, 1); c += 0.10 * (c - 0.5) * (1 - np.abs(2 * c - 1))
    far = np.where(k[..., 3] > 0.5, k[..., 2], 9000); far = cv2.GaussianBlur(far.astype("f"), (0, 0), 1.0)
    air = 0.86 * (1 - np.exp(-np.maximum(far - 1300, 0) / REACH * 1.9)) + 0.05
    c = c * (1 - air[..., None]) + HAZE * air[..., None]
    return np.clip(c, 0, 1), a[..., 3], k


if __name__ == "__main__":
    out = Path(sys.argv[1])
    for s in sys.argv[2:]:
        c, al, _ = grade(out, s)
        h = c.shape[0]; y = np.linspace(0, 1, h)[:, None, None]
        sky = np.array([0.60, 0.76, 0.90]) + (HAZE - np.array([0.60, 0.76, 0.90])) * np.clip(y / 0.36, 0, 1) ** 1.4
        im = c * al[..., None] + sky * (1 - al[..., None])
        cv2.imwrite(str(out / f"{s}-proof.jpg"), (np.clip(im, 0, 1)[..., ::-1] * 255).astype("uint8"), [1, 92]); print(s, im.shape)
