"""The marks on the board of the solar terms study (components/shipan): for the eleven stations
together, for each of them and for Wuhan, the day the daily mean crosses 0, 5 and 22 °C and the first
night at or below 2 °C, in 1951-1980 and 1996-2025. Reads the study's public tables,
writes src/data/forms/shipan.json for the drawing and shipan-figures.json for the figures of the report.
The gap between Wuhan's station and the ERA5 reanalysis is not in a public table: it is read from the
study's own file (yearly_diff_wuhan.txt) when that is given, and kept as it is otherwise.

Run from the root of the site: python -I tools/shipan/make.py [yearly_diff_wuhan.txt]"""
import csv, json, re, sys
from pathlib import Path

root = Path(__file__).resolve().parents[2]
TESTS = {"日均温升过 0℃": "thaw", "日均温升过 5℃": "five", "日均温升过 22℃": "warm", "日均温降过 22℃": "cool", "秋天第一次日最低 ≤2℃": "frost"}
WORD = {"对得上": 1, "差一点": 2, "对不上": 3, "说不准": 0}
rows = list(csv.DictReader(open(root / "public/data/research/solar-terms/names.csv", encoding="utf-8-sig")))
# the term each mark is judged against
OF = {"thaw": "立春", "five": "惊蛰", "warm": "立夏", "cool": "立秋", "frost": "霜降"}
md = lambda s: [int(v) for v in s.split("-")]
out, order = {}, []
for r in rows:
    k = TESTS.get(r["test_zh"])
    if not k or r["term_zh"] != OF[k]:
        continue
    if r["place"] not in out:
        order.append(r["place"])
        out[r["place"]] = {"zh": r["place_zh"], "en": r["place"], "marks": {}}
    two = []
    for p in ("1951_1980", "1996_2025"):
        d = r[f"date_{p}"]
        two.append([md(d), *([md(r[f"lo_{p}"]), md(r[f"hi_{p}"])] if r[f"lo_{p}"] else [])] if d else None)
    out[r["place"]]["marks"][k] = {"at": two, "word": [WORD.get(r[f"result_{p}_zh"]) for p in ("1951_1980", "1996_2025")]}
table = lambda name: list(csv.DictReader(open(root / f"public/data/research/solar-terms/{name}.csv", encoding="utf-8-sig")))
data = [out[p] for p in order]
assert len(data) == 13 and all(len(d["marks"]) == 5 for d in data), (len(data), [len(d["marks"]) for d in data])
# which of the thirty years of each period have a first frost on record
frost = table("first_frost")
for d in data[1:]:
    d["years"] = ["".join("1" if r[d["en"]] else "0" for r in frost if a <= int(r["year"]) <= a + 29) for a in (1951, 1996)]
# how many days sooner (-) or later (+) the temperature of each term arrives, with its interval; from 冬至 round
terms = [r for r in table("terms") if r["place"] == "Eleven stations"]
terms = terms[-1:] + terms[:-1]
assert [t["term_zh"] for t in terms][:4] == ["冬至", "小寒", "大寒", "立春"] and len(terms) == 24
shifts = [[round(float(t[k]), 1) for k in ("shift_days", "shift_lo", "shift_hi")] if t["shift_days"] else None for t in terms]
write = lambda name, v: (root / f"src/data/forms/{name}.json").write_text(json.dumps(v, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
write("shipan", {"places": data, "shifts": shifts})

# ---- for the figures: the twelve names, first frost year by year at three stations, and Wuhan's move
STANDARD = {"立夏": "GB/T 42074-2022"}
NAMES = "立春 雨水 惊蛰 立夏 小暑 大暑 立秋 处暑 霜降 立冬 小寒 大寒".split()
names = []
for n in NAMES:
    (r,) = [r for r in rows if r["place"] == "Eleven stations" and r["term_zh"] == n and r["standard"] == STANDARD.get(n, "name or old text")]
    two = []
    for p in ("1951_1980", "1996_2025"):
        d = r[f"date_{p}"]
        two.append({"at": int(d[5:]) if d.startswith("rank") else md(d), "word": WORD[r[f"result_{p}_zh"]]})
    names.append({"term": n, "test": [r["test_zh"], r["test"]], "two": two})
years = {p: [md(r[p]) if r[p] else None for r in frost] for p in ("Jiexiu", "Zhengzhou", "Wuhan")}
old = root / "src/data/forms/shipan-figures.json"
if len(sys.argv) > 1:
    move = [[int(y), float(v)] for y, v in re.findall(r"(\d{4}):(-?[\d.]+)", open(sys.argv[1], encoding="utf-8").read()) if 2003 <= int(y) <= 2024]
else:
    move = json.loads(old.read_text(encoding="utf-8"))["move"]
assert len(move) == 22
write("shipan-figures", {"names": names, "from": int(frost[0]["year"]), "frost": years, "move": move})
late = [n["two"][1]["word"] for n in names]
print(len(data), "places; late results: holds", late.count(1), "close", late.count(2), "off", late.count(3), "undecided", late.count(0))
