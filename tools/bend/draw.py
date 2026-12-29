"""Draws the First Bend report's landscapes and pebbles, by day and by night, for a wide page and for a phone:
public/figures/first-bend/*.avif, and where things stand on them (src/data/forms/bend-land.json).

    python tools/bend/draw.py <folder for the large pictures, empty the first time> [names to draw again]

Needs numpy, scipy, rasterio, Pillow and the study's terrain in BEND_WORK (see land.py).
The work directory contains the DEM, water mask and lines.npz. Alongside it, lines/ holds the
jinsha_{above,below}_shigu.json centrelines. After running make.py, allow about ten minutes for
a full render. For a partial render, keep that run's large pictures and placements in the same
folder, e.g. draw.py <folder> dates dates-sm. lens recomposites both maps."""

import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

from PIL import Image
from turn import bearings

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
TMP = sys.argv[1]
OUT = ROOT + "/public/figures/first-bend"
os.makedirs(OUT, exist_ok=True)
# the sections nearest the medians: place, floor, and the direction across the page (private/studies/first-bend/scripts/20_nearest.py)
SILL, RIVER = ["3415", "-10462", "2382.5"], ["-2718", "15480", "1826"]
AS, AR = "(.9675,-.253)", "(.7558,.6548)"
JOBS = {
    "long": ["profile.py", "956", "4.6", "-45.4", "15", "4", "2"],
    "long-sm": ["profile.py", "326", "3.9", "-17.5", "15", "4", "3"],
    "sill": ["valley.py", "956", "2", "2.5", "2.5", "2", *SILL, "560", AS, "0"],
    "sill-sm": ["valley.py", "326", "3", "4", "3", "1.5", *SILL, "330", AS, "0"],
    "river": ["valley.py", "956", "2", "2.5", "2.5", "2", *RIVER, "560", AR, "440"],
    "river-sm": ["valley.py", "326", "3", "4", "3", "1.5", *RIVER, "330", AR, "440"],
    # a hundred pebbles: the low figure and the high one, as in bend.json
    **{
        f"stones-{i + 1}{s}": ["stones.py", w, h, str(q["lo"]), str(q["hi"]), seed, k]
        for i, (q, seed) in enumerate(
            zip(json.load(open(ROOT + "/src/data/forms/bend.json", encoding="utf-8"))["limestone"], "358")
        )
        for s, w, h, k in (("", "760", "112", "2"), ("-sm", "306", "176", "3"))
    },
    "answers": ["braid.py", "956", "470", "2"],
    "answers-sm": ["braid.py", "326", "800", "3"],
    "turn": ["relief.py", "956", "2", "-28", "40", "-19", "34"],
    "turn-sm": ["relief.py", "326", "3", "-17", "21", "-14", "33"],
    "lens": ["relief.py", "260", "3", "-1.75", "2.05", "-1.75", "2.05", "lens"],
    "dates": ["strata.py", "956", "2", "14.5"],
    "dates-sm": ["strata.py", "326", "3", "15.5"],
    # flow.py first: it works out where each cell drains (BEND_WORK/../basins/flow.npz)
    "basins": ["basins.py", "620", "2", "-84", "88", "-203", "64"],
    "basins-sm": ["basins.py", "326", "3", "-78", "86", "-203", "60"],
    "caves": ["caves.py", "956", "2", "-9.4", "8.2", "3.8", "1610", "3850"],
    "caves-sm": ["caves.py", "326", "3", "-7.9", "8.2", "6.2", "1580", "3850"],
}
# where the lens lies on the map, and how large: centre and radius in page pixels; the phone's map is let down below its edge to hold it
LENS = {"turn": (170, 596, 130, 0), "turn-sm": (98, 414, 88, 100)}
ONLY = sys.argv[2:]  # names to draw again, the rest left as they are
if unknown := set(ONLY) - JOBS.keys():
    raise SystemExit(f"Unknown drawing names: {sorted(unknown)}")


def run(a):
    (name, (script, *args)), mode = a
    r = subprocess.run(
        [sys.executable, f"{HERE}/{script}", f"{name}-{mode}", *args, *(["dark"] if mode == "night" else [])],
        cwd=TMP,
        capture_output=True,
        text=True,
    )
    if r.returncode:
        raise SystemExit(f"{name} {mode}: {r.stderr[-800:]}")
    if name in LENS or name == "lens":
        print(name, mode, flush=True)
        return
    write(Image.open(f"{TMP}/{name}-{mode}.png"), name, mode, script)


def write(im, name, mode, script):
    im.save(f"{OUT}/{name}-{mode}.avif", quality=54 if script == "stones.py" else 50, speed=2)
    print(name, mode, flush=True)


with ThreadPoolExecutor(3) as ex:
    list(ex.map(run, [(j, m) for m in ("day", "night") for j in JOBS.items() if not ONLY or j[0] in ONLY]))
for name, (x, y, r, more) in LENS.items():
    for mode in ("day", "night") if not ONLY or name in ONLY or "lens" in ONLY else ():
        m = Image.open(f"{TMP}/{name}-{mode}.png")
        k = m.width / float(JOBS[name][1])
        c = Image.new("RGBA", (m.width, m.height + int(more * k)))
        c.paste(m, (0, 0))
        l = Image.open(f"{TMP}/lens-{mode}.png").resize((int(2 * r * k),) * 2, Image.LANCZOS)
        c.alpha_composite(l, (int((x - r) * k), int((y - r) * k)))
        write(c, name, mode, "relief.py")
g = lambda n: json.load(open(f"{TMP}/{n}-day.json"))
land = {"long": {}, "sill": {}, "river": {}}
for k, s in (("wide", ""), ("tall", "-sm")):
    d = g("long" + s)
    land["long"][k] = {x: d[x] for x in ("w", "h", "river", "sill", "m", "km")} | {
        "floor": [q for q in d["floor"] if q[1] < d["w"] - 1]
    }
    for v in ("sill", "river"):
        d = g(v + s)
        land[v][k] = {x: d[x] for x in ("w", "h", "floor", "px", "py")} | {
            "line": [q for q in d["line"] if abs(q[0]) * d["px"] < d["w"] / 2]
        }
for v in ("answers", "turn", "dates", "caves", "basins"):
    land[v] = {k: g(v + s) for k, s in (("wide", ""), ("tall", "-sm"))}
for k, n in (("wide", "turn"), ("tall", "turn-sm")):
    x, y, r, more = LENS[n]
    land["turn"][k] |= {"lens": [x, y, r], "h": land["turn"][k]["h"] + more}
land["angle"] = bearings(os.path.join(os.environ["BEND_WORK"], "..", "lines"))
json.dump(land, open(ROOT + "/src/data/forms/bend-land.json", "w", newline="\n"), separators=(",", ":"))
