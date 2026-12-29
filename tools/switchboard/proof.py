"""quick look at the rendered passes, and at a mix of them: python -I proof.py <work folder> <res>"""
import sys, numpy as np
from pathlib import Path
from PIL import Image
P = Path(sys.argv[1]); D = np.load(P / f"cell-{sys.argv[2]}.npz"); D = {k: D[k].astype("f") for k in D}
film = lambda x: np.clip((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0, 1) ** (1 / 2.2)
warm, cool = np.array([1.0, 0.80, 0.56]), np.array([0.86, 0.95, 1.0])
near = D["near"] @ np.ones(3) if "near" in D else 0
rows = [D["top"] * warm * 0.9, D["side"] * cool * 1.1 + D["sun"] * np.array([1, 0.93, 0.8]) * 0.9 + D["top"] * 0.15]
if "own" in D: rows.append(D["top"] * warm * 0.55 + D["own"] * 2.2 + near[..., None] * np.array([1, 0.72, 0.42]) * 2.2)
im = np.concatenate([film(np.maximum(r, 0)) for r in rows]); Image.fromarray((im * 255).astype("uint8")).save(P / "cell-proof.png"); print(im.shape)
