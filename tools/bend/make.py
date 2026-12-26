"""The numbers the First Bend figures are drawn from (src/data/forms/bend.json) and the list of sources
for its report (bend-sources.json), from the study's public tables. Run from the repository root:

    python tools/bend/make.py [drawing.json]

drawing.json holds the valley floor a little way past the lake, from the study's own terrain scripts; without
it the stretch already in bend.json is kept. The landscapes are drawn by draw.py, which reads bend.json."""

import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC, OUT = ROOT / "public" / "data" / "research" / "first-bend", ROOT / "src" / "data" / "forms"
rows = lambda f: list(csv.DictReader(open(SRC / f, encoding="utf-8-sig")))
write = lambda f, o: (OUT / f).write_text(
    json.dumps(o, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n"
)
old = json.loads((OUT / "bend.json").read_text(encoding="utf-8")) if (OUT / "bend.json").exists() else {}

SHORT_EN = {
    "Ding Wenjiang (V. K. Ting)": "Ding",
    "Li Chunyu (C. Y. Lee)": "Li Chunyu",
    "G. B. Barbour": "Barbour",
    "P. Misch": "Misch",
    "Li Chengsan": "Li Chengsan",
    "Yuan Fuli": "Yuan Fuli",
    "Ren Mei’e and four others": "Ren et al.",
    "Shen Yuchang and Yang Yichou": "Shen & Yang",
    "Xu Zhonglu and Li Xingjian": "Xu & Li",
    "He Haosheng et al.": "He et al.",
}
M = {r["what_en"]: r for r in rows("measurements.csv")}


def measured(name):
    r = M[name]
    return {
        "v": float(r["value"]),
        **({"lo": float(r["low"]), "hi": float(r["high"])} if r["low"] and r["high"] else {}),
    }


def widths(name):
    return [{"h": h, **measured(f"{name}, width {h} m above the floor")} for h in (50, 100, 200)]


out = {
    "river": measured("River at Shigu, elevation")["v"],
    "sill": measured("The sill, elevation")["v"],
    "rise": measured("The sill above the river at Shigu"),
    "floor": [[float(r["km"]), float(r["elevation_m"])] for r in rows("profiles.csv") if r["line_en"] == "Wide valley"],
    "widths": {
        "wide": widths("Wide valley, 5 km each side of the sill"),
        "river": widths("River valley, last 60 km above Shigu"),
    },
    # per cent limestone among the pebbles. Longying: He Haosheng et al., 1989. The Jinsha's own gravel: beds
    # near Shigu, Shen and Yang, 1963, p. 95; terrace gravels, He Haosheng et al., 1989
    "limestone": [
        {"at": "longying", "year": 1989, "lo": 93, "hi": 93},
        {"at": "jinsha", "year": 1963, "lo": 10, "hi": 15},
        {"at": "jinsha", "year": 1989, "lo": 30, "hi": 47},
    ],
}
# where each work sends the old river, in five strands. "The Yangbi valley" is as far as Misch goes, and it leads to more than one river;
# "not the Red River" (Zhang Z., 2021) and "not settled" (Li, 2024) name no other place
STRAND = {
    "Mekong": "mekong",
    "possibly the Mekong": "mekong",
    "Red River": "red",
    "Yangbi valley": "south",
    "undecided": "south",
    "south through Jianchuan": "south",
    "no southward river": "none",
    "not stated": "unsaid",
    "not settled": "unsaid",
    "not the Red River": "unsaid",
}
SHORT = lambda a: (
    "、".join(n[0] for n in a.split("、")) if a.count("、") == 1 else a.split("、")[0] + ("等" if "、" in a else "")
)
papers = rows("sources.csv")
out["works"] = [
    {
        "year": int(r["year"]),
        "zh": SHORT(r["authors_zh"]),
        "en": SHORT_EN.get(r["authors_en"], r["authors_en"]),
        "read": r["read"],
        "to": STRAND[r["old_river_went_to"]],
    }
    for r in papers
]


# Only quantitative limits stated by the authors themselves. A missing bound is not an age.
# The 2021 paper gives separate limits for the beginning and end, not a closed interval.
def date(key, author, year, bounds, first=0):
    (row,) = (p for p in papers if int(p["year"]) == year and p["authors_en"].split()[0] == author)
    numbers = list(map(float, re.findall(r"[0-9]+(?:[.][0-9]+)?", row["when_en"])))
    old, young = {
        "between": (numbers[0], numbers[-1]),
        "before": (None, numbers[first]),
        "after": (numbers[first], None),
    }[bounds]
    return dict(key=key, author=author, year=year, old=old, young=young)


out["dates"] = [
    date("kong", "Kong", 2012, "between"),
    date("zhao", "Zhao", 2026, "between"),
    date("mcphillips", "McPhillips", 2016, "before"),
    date("zhang22", "Zhang", 2022, "between"),
    date("end", "Zheng", 2021, "after", first=1),
    date("start", "Zheng", 2021, "after"),
    date("zhang23", "Zhang", 2023, "before"),
]
if len(sys.argv) > 1:
    s = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))["skyline"]
    # the floor carried straight on past the lake, to the edge of the drawing
    out["beyond"] = [[k, m] for k, m in zip(s["km"], s["floor"]) if k > 45.6][::3]
elif "beyond" in old:
    out["beyond"] = old["beyond"]
write("bend.json", out)
write("bend-sources.json", papers)
print("floor", len(out["floor"]), "| widths", {n: [w["v"] for w in q] for n, q in out["widths"].items()})
