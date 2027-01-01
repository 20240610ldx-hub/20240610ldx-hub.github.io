"""Turn the two workbooks into the small JSON files the analysis reads.

usage: python -I tools/thin/cache.py <data_dir> <cache_dir>
Writes jst.json, boe.json and uk_early.json into cache_dir, which is kept outside the repository: the
JST database is licensed CC BY-NC-SA 4.0 and the workbooks are not redistributed here.
"""
import json
import sys
from pathlib import Path

import openpyxl

data, cache = Path(sys.argv[1]), Path(sys.argv[2])
cache.mkdir(parents=True, exist_ok=True)

wb = openpyxl.load_workbook(data / "JSTdatasetR6.xlsx", read_only=True)
rows = wb["Sheet1"].iter_rows(values_only=True)
head = next(rows)
KEEP = ["year", "iso", "country", "pop", "rgdpbarro", "gdp", "cpi", "debtgdp", "revenue", "expenditure",
        "stir", "ltrate", "money", "narrowm", "xrusd", "peg", "crisisJST"]
jst = [{k: r[head.index(k)] for k in KEEP} for r in rows]
(cache / "jst.json").write_text(json.dumps(jst))

wb = openpyxl.load_workbook(data / "boe_millennium.xlsx", read_only=True, data_only=True)
# A1. Headline series: column numbers, counted from 0
COLS = {"rgdp": 1, "ngdp": 22, "ngdp2": 23, "cpi": 40, "infl": 41, "bank": 44, "gilt": 46, "consol": 47,
        "debt_pct": 73, "debt_pct2": 74, "revenue_pct": 69, "spend_pct": 67, "coin": 61, "money": 65,
        "deflator": 34}
boe = {}
for r in wb["A1. Headline series"].iter_rows(values_only=True):
    if r and isinstance(r[0], int) and 1600 <= r[0] <= 2016:
        boe[r[0]] = {k: r[c] for k, c in COLS.items() if c < len(r) and isinstance(r[c], (int, float))}
(cache / "boe.json").write_text(json.dumps(boe))

# A27: calendar year in column 43, primary surplus (£mn) in 41, interest payments (£mn) in 47
early = {}
for r in wb["A27. Central govt borrowing "].iter_rows(values_only=True):
    if len(r) > 47 and isinstance(r[43], int) and 1816 <= r[43] <= 1829:
        y, gdp = r[43], boe[r[43]]["ngdp2"]
        early[y] = dict(debt=boe[y]["debt_pct"] / 100, interest=r[47] / gdp, primary=r[41] / gdp)
(cache / "uk_early.json").write_text(json.dumps(early))
print(len(jst), "JST rows,", len(boe), "BoE years,", len(early), "early British years")
