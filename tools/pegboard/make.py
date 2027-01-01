"""The balls of the pegboard on the development direction's page: one country, one decade.

Each is the growth of income per head over ten years and the third its rule-of-law score fell in at the
start of the decade, computed as the study computes it (private/studies/institutions/analyse.py, main
result). As in the study's cloth, no score is published: only the third.

Run: python -I tools/pegboard/make.py PANEL.csv OUT.json
"""
import csv
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np
import pandas as pd

panel, out = sys.argv[1:3]
GONE = ("SUN", "YUG", "CSK")
P = pd.read_csv(panel, low_memory=False)
P = P[~P.iso.isin(GONE)]
Y = P.pivot(index="iso", columns="year", values="gdppc")
Y = Y[Y.loc[:, 1950:2022].gt(0).all(axis=1)]
L = np.log(Y.where(Y > 0))
C = list(Y.index)
S = P.pivot(index="iso", columns="year", values="rule").reindex(C)

balls = []  # iso, decade, annual growth %, third
for t in range(1950, 2011, 10):
    growth = ((L[t + 10] - L[t]) / 10 * 100).to_numpy()
    w = S.loc[:, t - 5 : t - 1]
    score = w.mean(axis=1).where(w.notna().sum(axis=1) >= 3).to_numpy()
    ok = np.isfinite(score * growth)
    third = np.full(len(C), -1)
    third[ok] = pd.qcut(pd.Series(score[ok]).rank(method="first"), 3, labels=False)
    balls += [(C[i], t, float(growth[i]), int(third[i])) for i in np.flatnonzero(ok)]

for q, name in enumerate(("low", "middle", "high")):
    y = np.array([b[2] for b in balls if b[3] == q])
    print(name, len(y), "fell", round(100 * (y < 0).mean(), 1), "over5", round(100 * (y > 5).mean(), 1), "mean", round(y.mean(), 2), "sd", round(y.std(), 2))

names = {r["iso"]: (r["name_zh"], r["name_en"]) for r in csv.DictReader(open(Path(__file__).resolve().parents[2] / "public/data/research/necessity-and-chance/countries.csv", encoding="utf-8-sig"))}
isos = sorted({b[0] for b in balls})
data = {
    "countries": [[i, *names[i]] for i in isos],
    "balls": [[isos.index(i), t, round(g, 2), q] for i, t, g, q in balls],
}
Path(out).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(len(balls), "balls,", len(isos), "countries,", Path(out).stat().st_size, "bytes")
