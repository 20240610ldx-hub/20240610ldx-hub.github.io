"""Read the yearly paper-money issues out of Guan, Palma & Wu's appendix table A1.

usage: python -I tools/thin/yuan.py <EDP-2207.pdf> <out.json>
The paper is not in this repository. The series is the authors' estimate of all notes issued, in thousands of
ding of zhongtong notes, 1260-1355.
"""
import json
import re
import sys

import fitz  # PyMuPDF

pdf, out = sys.argv[1], sys.argv[2]
doc = fitz.open(pdf)
rows = {}
for i in range(68, 75):
    lines = {}
    for w in doc[i].get_text("words"):
        lines.setdefault(round(w[1] / 4), []).append((w[0], w[4]))
    for k in sorted(lines):
        row = sorted(lines[k])
        if row and re.match(r"1[23]\d\d$", row[0][1]) and 1260 <= int(row[0][1]) <= 1355 and len(row) >= 5:
            total = row[-1][1].replace(",", "")
            if total.isdigit():
                rows[int(row[0][1])] = int(total)
assert sorted(rows) == list(range(1260, 1356)), "a year is missing"
json.dump(rows, open(out, "w"))
print(len(rows), "years")
