"""Packs the rendered keyframes for the browser. Per keyframe: the picture and its depth as AVIF. Per set: one JSON with
the cameras, where the vapour and dust stand, and the lines the browser draws itself.

    python -I -X utf8 tools/water/film/pack.py [campus canyon hall]
"""
import json
import sys
from pathlib import Path

import numpy as np
from numpy.lib.stride_tricks import sliding_window_view
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
SRC, OUT = ROOT / ".astro/water/plates", ROOT / "public/water/plates"
SETS = {"campus": ["meter", "onsite", "dry", "grid"], "canyon": ["dam"], "hall": ["room", "yard"]}


def depth_picture(disp, near):
    """disparity with the nearest thing at 1, the nearest surface within a pixel winning so that an edge stays with its
    owner, square-rooted so that far things keep their steps, in eight bits"""
    d = np.clip(disp * near, 0, 1)
    d = sliding_window_view(np.pad(d, 1, mode="edge"), (3, 3)).max((-2, -1))
    return Image.fromarray(np.rint(np.sqrt(d) * 255).astype("u1"), "L")


def pack(tag, i, key, quality):
    Image.open(SRC / f"{tag}-{i}.png").convert("RGB").save(OUT / f"{tag}-{i}.avif", quality=quality, speed=3)
    z = np.load(SRC / f"{tag}-{i}-d.npz")
    depth_picture(z["disp"], key["near"]).save(OUT / f"{tag}-{i}-z.avif", quality=85, speed=3)
    mark = z["mark"]
    if (mark > 8).any():
        Image.fromarray(mark, "L").save(OUT / f"{tag}-{i}-m.avif", quality=80, speed=3)
        key["mask"] = 1
    key.pop("grid", None)


def main(name):
    OUT.mkdir(parents=True, exist_ok=True)
    for shot in SETS[name]:
        for old in OUT.glob(f"{shot}*-[0-9]*"):
            old.unlink()
    doc = {"shots": {}}
    total = 0
    for shot in SETS[name]:
        for tag in (shot, shot + "-tall"):
            f = SRC / f"{tag}.json"
            if not f.exists():
                print("missing", tag)
                continue
            j = json.loads(f.read_text(encoding="utf8"))
            for k in ("emitters", "lines", "sun", "marks"):
                if k in j:
                    doc[k] = j[k]
            for i, key in enumerate(j["keys"]):
                pack(tag, i, key, 47)
            if tag == shot:
                # the small picture shown until the frames arrive, and where there is no WebGL
                mid = SRC / f"{tag}-{min(range(len(j['keys'])), key=lambda k: abs(j['keys'][k]['p'] - 0.5))}.png"
                Image.open(mid).convert("RGB").resize((960, 540), Image.LANCZOS).save(OUT.parent / f"still-{shot}.avif", quality=50, speed=3)
            doc["shots"][tag] = {"w": j["w"], "h": j["h"], "overscan": j["overscan"], "keys": j["keys"], "path": j["path"]}
            size = sum(p.stat().st_size for p in OUT.glob(f"{tag}-[0-9]*"))
            total += size
            print(tag, len(j["keys"]), "frames", size // 1024, "KB")
    (OUT / f"{name}.json").write_text(json.dumps(doc, separators=(",", ":")), encoding="utf8", newline="\n")
    print("total", total // 1024, "KB; json", (OUT / f"{name}.json").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    for n in sys.argv[1:] or list(SETS):
        main(n)
