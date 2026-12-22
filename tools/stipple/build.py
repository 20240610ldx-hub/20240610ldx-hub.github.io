"""Draw the scenes and write them for the page.

    python tools/stipple/build.py              all scenes -> public/scenes/*.bin + src/data/scenes.json
    python tools/stipple/build.py --preview    PNG previews instead (into .scratch/, gitignored)
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from core import ROOT, Scene, pack, preview  # noqa: E402
import liaoning  # noqa: E402

# the picture is drawn once for wide screens and once, more openly dotted, for phones
EDITIONS = {"lg": 1.0, "sm": 0.6}
names = [a for a in sys.argv[1:] if not a.startswith("--")] or list(liaoning.SCENES)

if "--preview" in sys.argv:
    out = ROOT / ".scratch" / "scenes"
    out.mkdir(parents=True, exist_ok=True)
    for n in names:
        for ed, k in EDITIONS.items():
            sc = Scene(n, k=k)
            liaoning.SCENES[n](sc)
            print(n, ed, preview(sc, out / f"{n}-{ed}.png", 2.0), "dots")
    sys.exit()

bins, meta_path = ROOT / "public" / "scenes", ROOT / "src" / "data" / "scenes.json"
bins.mkdir(parents=True, exist_ok=True)
meta = json.loads(meta_path.read_text(encoding="utf8")) if meta_path.exists() else {}
for n in names:
    for ed, k in EDITIONS.items():
        sc = Scene(n, k=k)
        liaoning.SCENES[n](sc)
        raw, count = pack(sc)
        (bins / f"{n}-{ed}.bin").write_bytes(raw)
        meta.setdefault(n, {})[ed] = count
        print(n, ed, count, "dots", len(raw) // 1024, "KB")
    meta[n]["box"] = [round(v, 1) for v in sc.box]
    meta[n]["labels"] = [{**l, "x": round(l["x"], 1), "y": round(l["y"], 1)} for l in sc.labels]
meta_path.write_text(json.dumps(meta, ensure_ascii=False, indent=1) + "\n", encoding="utf8", newline="\n")
