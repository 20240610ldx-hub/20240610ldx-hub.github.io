"""Materials for the figures of the report (public/silt): strips of the hills seen from above, and settled silt cut
through.
    python -X utf8 -I tools/silt/figures.py <work folder>
strip-<plants|terraces|both|dams|pool>.avif: from scene.py with ABOVE set (see figures.sh).
bed.avif: silt laid down in still water, fine beds one on another; flow.avif: a muddy river from above. Both repeat."""
import sys
from pathlib import Path
import cv2, numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, str(Path(__file__).parent))
import grade as G

SRC = Path(sys.argv[1]); OUT = Path(__file__).resolve().parents[2] / "public/silt"
rng = np.random.default_rng(1977)


def save(a, name, q):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype("uint8")).filter(ImageFilter.UnsharpMask(0.8, 40, 2))
    im.save(OUT / name, "AVIF", quality=q, speed=2, subsampling="4:2:0"); print(name, im.size, round((OUT / name).stat().st_size / 1024, 1), "KB")


def round_noise(h, w, sy, sx, seed):
    """smooth noise that joins up with itself sideways and down"""
    n = np.random.default_rng(seed).normal(0, 1, (h, w)).astype("f")
    f = np.fft.rfft2(n); ky, kx = np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None]
    q = np.fft.irfft2(f * np.exp(-2 * np.pi ** 2 * ((ky * sy) ** 2 + (kx * sx) ** 2)), (h, w))
    return (q / q.std()).astype("f")


for p in sorted(SRC.glob("strip-*.npy")):
    a = np.load(p).astype("f"); c = G.film(a[..., :3] * np.array([1.02, 1.0, 0.97], "f")) ** (1 / 2.2)
    g = c.mean(-1, keepdims=True); c = np.clip(g + (c - g) * 1.12, 0, 1); c = np.clip(c * 1.06 + 0.02, 0, 1)
    if c.shape[1] > 1600: c = cv2.resize(c, (1520, 128), interpolation=cv2.INTER_AREA)
    save(c, p.stem + ".avif", 46)

h, w = 512, 1024
y = np.arange(h)[:, None] + 9 * round_noise(h, w, 40, 120, 1) + 3.0 * round_noise(h, w, 12, 40, 2)
# beds of loess mud: thick, soft-edged, differing in tone; within each the grain thins out upwards
edges, t = [], 0.0
while t < h: edges.append(t); t += float(np.clip(rng.lognormal(3.3, 0.45), 14, 90))
edges = np.array(edges + [h]); k = np.clip(np.searchsorted(edges, np.mod(y, h), "right") - 1, 0, len(edges) - 2)
u = (np.mod(y, h) - edges[k]) / (edges[k + 1] - edges[k]); tone = np.clip(rng.normal(0, 1, len(edges)), -1.4, 1.4)[k]
beds = cv2.GaussianBlur((0.16 * tone - 0.16 * (u - 0.5)).astype("f"), (0, 0), 2.2, borderType=cv2.BORDER_REFLECT)
pale, dark = np.array([0.845, 0.672, 0.440], "f"), np.array([0.640, 0.452, 0.258], "f")
m = 0.52 + beds + 0.075 * round_noise(h, w, 9, 22, 5) + 0.065 * round_noise(h, w, 3.0, 5, 8) + 0.085 * round_noise(h, w, 1.1, 1.3, 3) + 0.11 * round_noise(h, w, 0.55, 0.55, 4)
c = dark + (pale - dark) * np.clip(m, -0.1, 1.15)[..., None]
grit = round_noise(h, w, 0.9, 1.0, 7); c += (0.13 * np.clip(grit - 2.0, 0, 1.2) - 0.16 * np.clip(-grit - 1.9, 0, 1.2))[..., None]
save(c, "bed.avif", 42)

# a muddy river from above: the water folds as it goes, drawn out along its course
h, w = 160, 1024
yy, xx = np.mgrid[0:h, 0:w].astype("f")
fold = lambda sy, sx, seed, k: k * round_noise(h, w, sy, sx, seed)
def pick(a, y, x): return cv2.remap(np.pad(a, 96, "wrap").astype("f"), (np.mod(x, w) + 96).astype("f"), (np.mod(y, h) + 96).astype("f"), cv2.INTER_CUBIC)
y1, x1 = yy + fold(14, 46, 11, 9), xx + fold(14, 46, 12, 26)
q = pick(round_noise(h, w, 7, 26, 13), y1, x1); y2, x2 = y1 + 7 * q, x1 + 16 * pick(round_noise(h, w, 9, 30, 14), y1, x1)
m = 0.5 + 0.17 * pick(round_noise(h, w, 5, 20, 15), y2, x2) + 0.10 * pick(round_noise(h, w, 2.0, 9, 16), y2, x2) + 0.05 * pick(round_noise(h, w, 0.9, 3, 17), y2, x2)
pale, dark = np.array([0.850, 0.690, 0.450], "f"), np.array([0.650, 0.462, 0.258], "f")
c = dark + (pale - dark) * np.clip(m, 0, 1.1)[..., None]
glint = np.clip(pick(round_noise(h, w, 0.8, 5, 18), y2, x2) - 2.0, 0, 1); c += 0.10 * glint[..., None]
save(c, "flow.avif", 50)
