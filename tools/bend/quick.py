"""A small copy of the First Bend's block, so that a slow line has something true to look at while the full one comes.

    python -X utf8 tools/bend/quick.py

From public/bend/main.gz and the four pictures of the ground (pack.py, pictures.py): `first.gz` and first-*.avif at a
third of the size. Writes the grid of `first` into bend-scene.json.
"""
import gzip, json
from pathlib import Path
import numpy as np
from PIL import Image

OUT, SCENE = Path("public/bend"), Path("src/data/forms/bend-scene.json")
D = json.loads(SCENE.read_text(encoding="utf8"))
M = D["meta"]["main"]
size = {}


def heights():
    q = np.frombuffer(gzip.decompress((OUT / "main.gz").read_bytes()), "u1").astype("i8")
    n = M["w"] * M["h"]
    z = q[:n] | (q[n:] << 8)
    d = np.where(z & 1, -(z >> 1) - 1, z >> 1).reshape(M["h"], M["w"])
    return (d.cumsum(1).cumsum(0) & 65535) * M["step"] + M["base"]


def pack(a, name, step, base=1000.0):
    v = np.rint((a - base) / step).astype("i8")
    p = np.pad(v, ((1, 0), (1, 0)))
    d = p[1:, 1:] - p[1:, :-1] - p[:-1, 1:] + p[:-1, :-1]
    z = np.where(d >= 0, 2 * d, -2 * d - 1).ravel()
    (OUT / name).write_bytes(gzip.compress(np.concatenate([z & 255, z >> 8]).astype("u1").tobytes(), 9, mtime=0))
    size[name] = (OUT / name).stat().st_size


K = 3
h, w = M["h"], M["w"]
W, H = -(-w // K), -(-h // K)
z = np.pad(heights(), ((0, H * K - h), (0, W * K - w)), "edge")
pack(z.reshape(H, K, W, K).mean((1, 3)), "first.gz", 5.0)
D["meta"]["first"] = {"w": W, "h": H, "step": 5.0, "base": 1000.0, "cell": M["cell"] * K, "nw": M["nw"]}
SCENE.write_text(json.dumps(D, separators=(",", ":")), encoding="utf8")

for k in ("land", "sun", "sky", "back"):
    im = Image.open(OUT / f"main-{k}.webp")
    im = im if k == "land" else im.convert("L")
    # the small grid is a cell or two wider than the full one: give its pictures the same margin
    f = im.width / w
    big = Image.fromarray(np.pad(np.asarray(im), ((0, round(H * K * f) - im.height), (0, round(W * K * f) - im.width)) + (((0, 0),) if k == "land" else ()), "edge"))
    big.resize((W * 2, H * 2) if k in ("land", "sun") else (W, H), Image.LANCZOS).save(OUT / f"first-{k}.avif", "AVIF", quality=50, speed=2)
    size[k] = (OUT / f"first-{k}.avif").stat().st_size
print({k: round(v / 1024, 1) for k, v in size.items()}, round(sum(size.values()) / 1024), "kB")
