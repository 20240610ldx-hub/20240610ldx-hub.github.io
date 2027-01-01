"""Computes everything the study states, from the files fetch.py wrote (see rule.md).

    python -I -X utf8 tools/supply/analyse.py <raw-dir>

Writes src/data/studies/supply-chain-data.json (what the pages read) and the CSV downloads in
public/data/supply-chain/. Every number on the pages comes from these two.
"""
import csv
import json
import math
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
RAW = Path(sys.argv[1])
OUT_JSON = ROOT / "src/data/studies/supply-chain-data.json"
OUT_CSV = ROOT / "public/data/research/supply-chain"

REPORTERS = {97: "EUR", 699: "IND", 392: "JPN", 842: "USA", 76: "BRA", 360: "IDN", 792: "TUR", 818: "EGY",
             36: "AUS", 458: "MYS", 608: "PHL", 826: "GBR", 124: "CAN", 152: "CHL", 484: "MEX", 554: "NZL"}
GULF = [682, 784, 634, 414, 368, 364, 48]
COMMODITIES = {
    "crude": ["270900"], "products": ["2710"], "lng": ["271111"], "lpg": ["271112", "271113"], "urea": ["310210"],
    "ammonia": ["281410"], "sulphur": ["250300"], "raregas": ["280429"], "acid": ["280700"],
    "aluminium": ["760110", "760120"], "methanol": ["290511"], "glycol": ["290531"], "polyethylene": ["390110", "390120"],
    "phosphates": ["310530", "310540"],
}
BY_PRODUCT = {"sulphur", "raregas"}
MAIN_PRODUCT = {"crude", "products", "lng", "urea", "ammonia", "aluminium", "methanol", "glycol", "polyethylene", "phosphates"}
MIN_KG, MIN_USD = 1e7, 1e6


def span(year, a, b):
    return [f"{year}{m:02d}" for m in range(a, b + 1)]


def load(folder):
    rows = []
    for f in sorted((RAW / folder).glob("*.json")):
        rows += json.loads(f.read_text(encoding="utf-8"))
    return rows


def kg(x):
    """net weight, or the quantity where the quantity is in kilograms"""
    return x.get("netWgt") or (x.get("qty") if x.get("qtyUnitCode") == 8 else 0) or 0.0


class Trade:
    """Weight and value by reporter, month, code and partner; which reporter-months were reported at all; and
    which world totals carry no weight even after adding up every partner (those cells are left out)."""

    def __init__(self, rows, fill=()):
        self.w = defaultdict(float)
        self.v = defaultdict(float)
        self.seen = set()
        self.no_weight = set()
        self.filled = 0
        self.estimated = 0
        for x in rows:
            r, p, c, q = int(x["reporterCode"]), str(x["period"]), x["cmdCode"], int(x["partnerCode"])
            self.seen.add((r, p))
            if x.get("isNetWgtEstimated"):
                self.estimated += 1
            self.w[r, p, c, q] += kg(x)
            self.v[r, p, c, q] += x.get("primaryValue") or 0.0
        parts = defaultdict(lambda: [0.0, 0.0, 0.0])  # weight, value with weight, value
        for x in fill:
            r, p, c, q = int(x["reporterCode"]), str(x["period"]), x["cmdCode"], int(x["partnerCode"])
            if q == 0:
                continue
            a = parts[r, p, c]
            w, v = kg(x), x.get("primaryValue") or 0.0
            a[0] += w
            a[1] += v if w else 0.0
            a[2] += v
        for key, total in list(self.v.items()):
            r, p, c, q = key
            if q != 0 or total <= 0 or self.w[key] > 0 or c == "280429":
                continue
            a = parts.get((r, p, c))
            # added up when the partners with a weight cover 85% of the value or more (rule.md, amendment 6)
            if a and a[2] > 0 and a[1] >= 0.85 * a[2]:
                self.w[key] = a[0] * (total / a[1] if a[1] else 1.0)
                self.filled += 1
            else:
                self.no_weight.add((r, p, c))

    def has(self, r, months):
        return all((r, p) in self.seen for p in months)

    def usable(self, r, months, codes):
        return not any((r, p, c) in self.no_weight for p in months for c in codes)

    def total(self, r, months, codes, partners, value=False):
        src = self.v if value else self.w
        return sum(src.get((r, p, c, q), 0.0) for p in months for c in codes for q in partners)


def windows(trade):
    """(name, current months by reporter, base months by reporter)"""
    fixed = {
        "apr-jul": (span(2026, 4, 7), span(2025, 4, 7)),
        "mar-jul": (span(2026, 3, 7), span(2025, 3, 7)),
        "placebo": (span(2025, 4, 7), span(2024, 4, 7)),
    }
    out = {k: {r: v for r in REPORTERS if trade.has(r, v[0]) and trade.has(r, v[1])} for k, v in fixed.items()}
    latest = {}
    for r in REPORTERS:
        m = 3
        while m < 11 and (r, f"2026{m + 1:02d}") in trade.seen:
            m += 1
        cur, base = span(2026, 4, m), span(2025, 4, m)
        if m >= 4 and trade.has(r, cur) and trade.has(r, base):
            latest[r] = (cur, base)
    out["apr-last"] = latest
    return out


def cell(trade, r, c, months, value_based=False):
    cur, base = months
    codes = COMMODITIES[c]
    q = lambda m, partners, value=value_based: trade.total(r, m, codes, partners, value)
    w0, w1 = q(base, [0]), q(cur, [0])
    g0, g1 = q(base, GULF), q(cur, GULF)
    v0, v1 = q(base, [0], True), q(cur, [0], True)
    kg0, kg1 = q(base, [0], False), q(cur, [0], False)
    d = {"r": REPORTERS[r], "c": c, "w0": w0, "w1": w1, "g0": g0, "g1": g1, "v0": v0, "v1": v1}
    d["share"] = g0 / w0 if w0 else None
    d["short"] = 1 - w1 / w0 if w0 else None
    lost = g0 - g1
    d["repl"] = ((w1 - g1) - (w0 - g0)) / lost if w0 and d["share"] >= 0.0001 and lost > 0 else None
    d["price"] = (v1 / kg1) / (v0 / kg0) - 1 if kg0 and kg1 and v0 and v1 else None
    return d


def included(d, share_min, value_based=False):
    if d["share"] is None or d["share"] < share_min:
        return False
    if d["c"] == "raregas" or value_based:
        return d["v0"] >= MIN_USD
    return d["w0"] >= MIN_KG


def table(trade, w, share_min=0.10, value_based=False):
    cells = []
    for r, months in w.items():
        for c in COMMODITIES:
            if not (value_based or c == "raregas") and not (trade.usable(r, months[0], COMMODITIES[c]) and trade.usable(r, months[1], COMMODITIES[c])):
                continue
            d = cell(trade, r, c, months, value_based or c == "raregas")
            if included(d, share_min, value_based):
                cells.append(d)
    return cells


def adj_r2(y, groups):
    levels = sorted(set(groups))
    X = np.array([[1.0 if g == lv else 0.0 for lv in levels] for g in groups])
    beta = np.linalg.lstsq(X, y, rcond=None)[0]
    res = y - X @ beta
    n, k = len(y), len(levels)
    tss = ((y - y.mean()) ** 2).sum()
    if n <= k or tss == 0:
        return float("nan")
    return float(1 - (res @ res / (n - k)) / (tss / (n - 1)))


def ranks(a):
    order = np.argsort(a, kind="mergesort")
    r = np.empty(len(a))
    i = 0
    while i < len(a):
        j = i
        while j + 1 < len(a) and a[order[j + 1]] == a[order[i]]:
            j += 1
        r[order[i:j + 1]] = (i + j) / 2 + 1
        i = j + 1
    return r


def spearman(a, b):
    if len(a) < 4:
        return None
    return float(np.corrcoef(ranks(np.array(a)), ranks(np.array(b)))[0, 1])


def by_commodity(cells):
    out = {}
    for c in COMMODITIES:
        g = [d for d in cells if d["c"] == c]
        if not g:
            continue
        s = {k: sum(d[k] for d in g) for k in ("w0", "w1", "g0", "g1", "v0", "v1")}
        lost = s["g0"] - s["g1"]
        s.update(n=len(g), share=s["g0"] / s["w0"], short=1 - s["w1"] / s["w0"],
                 repl=((s["w1"] - s["g1"]) - (s["w0"] - s["g0"])) / lost if lost > 0 else None,
                 reporters=[d["r"] for d in g])
        out[c] = s
    return out


def median(a):
    a = sorted(x for x in a if x is not None)
    return float(np.median(a)) if a else None


def percentile(a, p):
    return float(np.percentile(a, p)) if a else None


def verdicts(cells, placebo, pctl=95, concentration=None):
    """H2-H6 of rule.md on one table (H1 is read from the ports)."""
    cut = percentile([d["short"] for d in placebo], pctl)
    if len(cells) < 4 or cut is None:
        return {"cells": len(cells), "cut": cut}
    big = [d for d in cells if d["short"] is not None and d["short"] > cut]
    y = np.array([d["short"] for d in cells])
    r2c, r2r = adj_r2(y, [d["c"] for d in cells]), adj_r2(y, [d["r"] for d in cells])
    com = by_commodity(cells)
    rho = spearman([v["share"] for v in com.values()], [v["short"] for v in com.values()])
    byp = median([d["repl"] for d in cells if d["c"] in BY_PRODUCT])
    mainp = median([d["repl"] for d in cells if d["c"] in MAIN_PRODUCT])
    prices = [d["price"] for d in big if d["price"] is not None]
    out = {
        "cut": cut, "cells": len(cells), "big": len(big),
        "h2": {"commodity": r2c, "reporter": r2r, "holds": bool(r2c > r2r)},
        "h3": {"byproduct": byp, "main": mainp, "holds": None if byp is None or mainp is None else bool(byp < mainp)},
        "h4": {"jumped": sum(p > 0.2 for p in prices), "flat": sum(abs(p) <= 0.1 for p in prices), "n": len(prices),
               "holds": bool(prices) and any(abs(p) <= 0.1 for p in prices) and any(p > 0.2 for p in prices)},
        "h5": {"rho": rho, "n": len(com), "holds": None if rho is None else bool(rho < 0.6)},
    }
    if concentration is not None:
        pairs = [concentration[d["r"], d["c"]] for d in cells
                 if (d["r"], d["c"]) in concentration and d["repl"] is not None and d["repl"] >= 0.25]
        up = sum(b > a for a, b in pairs)
        out["h6"] = {"up": up, "n": len(pairs), "holds": bool(pairs) and up > len(pairs) / 2}
    return out


def suppliers(trade_s, w):
    """By reporter and commodity: kg from each named partner, base and current window, plus the rest of the world."""
    flows, hhi = {}, {}
    for r, (cur, base) in w.items():
        for c, codes in COMMODITIES.items():
            partners = sorted({q for (rr, _, cc, q) in trade_s.w if rr == r and cc in codes and q != 0})
            sides = []
            for months in (base, cur):
                val = c == "raregas"
                world = trade_s.total(r, months, codes, [0], val)
                got = {q: trade_s.total(r, months, codes, [q], val) for q in partners}
                got = {q: x for q, x in got.items() if x > 0}
                rest = max(0.0, world - sum(got.values()))
                sides.append((world, got, rest))
            if not sides[0][0] or not sides[1][0]:
                continue
            flows[REPORTERS[r], c] = sides
            hhi[REPORTERS[r], c] = tuple(sum((x / world) ** 2 for x in got.values()) for world, got, _ in sides)
    return flows, hhi


# ---------------------------------------------------------------- PortWatch
INSIDE_OUTLETS = {"SAU", "ARE", "QAT", "KWT", "IRQ", "IRN", "BHR"}


def side(p):
    """which side of the strait a port of a Gulf producer is on (rule.md: the bypass outlets)"""
    name, iso, lon, lat = p["portname"], p["ISO3"], p["lon"], p["lat"]
    if iso == "OMN":
        return "oman"
    if iso in ("SYR", "JOR"):
        return "other"
    if iso == "TUR":
        # Botas is the Ceyhan terminal (Iraqi and Azeri crude)
        return "out" if name in ("Botas", "Ceyhan") else "other"
    if iso == "SAU" and lon < 45:
        return "out"
    if iso == "ARE" and lon > 56.3:
        return "out"
    if iso == "IRN" and (lon > 57 or lat > 36):
        return "out" if lon > 57 and lat < 30 else "other"
    if iso in INSIDE_OUTLETS:
        return "in"
    return "other"


def ports():
    plist = json.loads((RAW / "portlist.json").read_text(encoding="utf-8"))
    meta = {p["portid"]: p for p in plist}
    rows = json.loads((RAW / "ports.json").read_text(encoding="utf-8"))
    monthly = defaultdict(lambda: defaultdict(float))
    by_port = defaultdict(lambda: defaultdict(float))
    for x in rows:
        p = meta.get(x["portid"])
        if not p:
            continue
        m = x["date"][:7]
        k = side(p)
        for col in ("export", "export_tanker", "export_dry_bulk", "export_container"):
            monthly[m][k, col] += x.get(col) or 0
        if "2025-04" <= m <= "2025-07" or "2026-04" <= m <= "2026-07":
            y = "base" if m < "2026" else "cur"
            for col in ("export", "export_tanker", "export_dry_bulk"):
                by_port[x["portid"]][y, col] += x.get(col) or 0
    return meta, monthly, by_port


OUTLETS = {"yanbu": ["port570", "port1408"], "fujairah": ["port362"], "ceyhan": ["Botas"]}


def outlet_series(meta):
    """Monthly tonnes loaded at the three outlets that avoid the strait (for the ships drawn there)."""
    rows = json.loads((RAW / "ports.json").read_text(encoding="utf-8"))
    ids = {k: {i for i, p in meta.items() if i in v or p["portname"] in v} for k, v in OUTLETS.items()}
    g = {k: defaultdict(float) for k in OUTLETS}
    for x in rows:
        for k, s in ids.items():
            if x["portid"] in s:
                g[k][x["date"][:7]] += x.get("export") or 0
    months = sorted({m for v in g.values() for m in v})
    return {"months": months, **{k: [g[k].get(m, 0) for m in months] for k in OUTLETS}}


def h1(monthly):
    def four(y, k, col):
        return sum(monthly[f"{y}-{m:02d}"].get((k, col), 0) for m in range(4, 8))
    out = {}
    for col in ("export", "export_tanker", "export_dry_bulk", "export_container"):
        lost = four(2025, "in", col) - four(2026, "in", col)
        # Omani ports are counted with the outlets: the generous reading of how much got out another way
        gained = sum(four(2026, k, col) - four(2025, k, col) for k in ("out", "oman"))
        out[col] = {"in0": four(2025, "in", col), "in1": four(2026, "in", col),
                    "out0": four(2025, "out", col) + four(2025, "oman", col), "out1": four(2026, "out", col) + four(2026, "oman", col),
                    "back": gained / lost if lost > 0 else None}
    out["holds"] = bool(out["export"]["back"] is not None and out["export"]["back"] < 0.5)
    return out


# ---------------------------------------------------------------- chokepoints
def chokepoint_series():
    rows = json.loads((RAW / "chokepoints.json").read_text(encoding="utf-8"))
    daily = sorted((x for x in rows if x["portid"] == "chokepoint6" and x["date"] >= "2024-01-01"), key=lambda x: x["date"])
    monthly = defaultdict(lambda: defaultdict(list))
    for x in rows:
        monthly[x["portid"]][x["date"][:7]].append(x["n_total"])
    names = {"chokepoint1": "suez", "chokepoint4": "bab", "chokepoint5": "malacca", "chokepoint6": "hormuz",
             "chokepoint7": "cape", "chokepoint3": "bosporus"}
    return {
        "start": daily[0]["date"], "end": daily[-1]["date"],
        "total": [x["n_total"] for x in daily], "tanker": [x["n_tanker"] for x in daily],
        "dry": [x["n_dry_bulk"] for x in daily], "container": [x["n_container"] for x in daily],
        "other": [x["n_general_cargo"] + x["n_roro"] for x in daily],
        "monthly": {names[k]: {m: round(sum(v) / len(v), 2) for m, v in sorted(monthly[k].items()) if m >= "2019-01"}
                    for k in names},
    }


def readings():
    """Quarterly ratios to the same quarter of 2025: PortWatch's AIS counts against EIA's oil flows."""
    eia = json.loads((Path(__file__).parent / "eia.json").read_text(encoding="utf-8"))
    rows = json.loads((RAW / "chokepoints.json").read_text(encoding="utf-8"))
    pw_id = {"hormuz": "chokepoint6", "bab": "chokepoint4", "suez_sumed": "chokepoint1", "malacca": "chokepoint5", "cape": "chokepoint7"}
    def quarter(x):
        y, m = x["date"][:4], int(x["date"][5:7])
        return f"{(m - 1) // 3 + 1}Q{y[2:]}"
    pw = {}
    for k, pid in pw_id.items():
        g = defaultdict(list)
        for x in rows:
            if x["portid"] == pid and x["date"] >= "2025-04-01":
                g[quarter(x)].append((x["n_total"], x["n_tanker"], x["capacity_tanker"]))
        pw[k] = {q: [float(np.mean([v[i] for v in g[q]])) for i in range(3)] for q in eia["quarters"]}
    eia["portwatch"] = pw
    return eia


def prices():
    """World Bank monthly prices, 2024 on: context beside the study's own unit values."""
    import openpyxl
    wb = openpyxl.load_workbook(RAW / "pinksheet.xlsx", read_only=True, data_only=True)
    rows = list(wb["Monthly Prices"].iter_rows(values_only=True))
    head = next(i for i, r in enumerate(rows) if r and any(isinstance(c, str) and c.startswith("Crude oil, average") for c in r))
    names = [str(c).strip() if c else "" for c in rows[head]]
    want = {"dubai": "Crude oil, Dubai", "lng_japan": "Liquefied natural gas, Japan", "gas_europe": "Natural gas, Europe",
            "urea": "Urea", "dap": "DAP", "aluminium": "Aluminum", "nickel": "Nickel", "copper": "Copper"}
    cols = {k: next((i for i, n in enumerate(names) if n.lower().startswith(v.lower())), None) for k, v in want.items()}
    out = {"months": [], **{k: [] for k in want}}
    for r in rows[head + 2:]:
        m = str(r[0] or "")
        if len(m) == 7 and m[4] == "M" and m[:4] >= "2024":
            out["months"].append(f"{m[:4]}-{m[5:]}")
            for k, i in cols.items():
                v = r[i] if i is not None else None
                out[k].append(float(v) if isinstance(v, (int, float)) else None)
    return out


def nickel():
    """Indonesia's monthly exports of nickel intermediates and nickel products (tonnes)."""
    rows = load("nickel")
    g = defaultdict(float)
    for x in rows:
        g[x["cmdCode"], str(x["period"])] += kg(x) / 1000
    months = sorted({p for _, p in g})
    return {"months": months, **{c: [g.get((c, p), 0) for p in months] for c in ("750110", "750120", "750300", "282540")}}


def arrivals(trade):
    """Monthly imports by the sample, January 2025 to August 2026, for the figure that sets arrivals beside loadings.
    A reporter enters a commodity only if it filed every month with weights (the Philippines lacks October 2025)."""
    months = span(2025, 1, 12) + span(2026, 1, 8)
    out = {}
    for c, codes in COMMODITIES.items():
        value = c == "raregas"
        ok = [r for r in REPORTERS if trade.has(r, months) and (value or trade.usable(r, months, codes))]
        out[c] = {"reporters": [REPORTERS[r] for r in ok],
                  "all": [sum(trade.total(r, [m], codes, [0], value) for r in ok) for m in months],
                  "gulf": [sum(trade.total(r, [m], codes, GULF, value) for r in ok) for m in months]}
    return {"months": months, "byCommodity": out}


def frozen_weight(trade, months, d):
    """Share of a cell's import value in code series whose monthly unit value does not move at all over both windows:
    there the net weight was worked out from the value, so its "shortfall by weight" is really one by value."""
    r = next(k for k, v in REPORTERS.items() if v == d["r"])
    total = flat = 0.0
    for code in COMMODITIES[d["c"]]:
        v = [(trade.v.get((r, p, code, 0), 0.0), trade.w.get((r, p, code, 0), 0.0)) for p in months[r][0] + months[r][1]]
        value = sum(a for a, _ in v)
        total += value
        units = [a / b for a, b in v if a and b]
        if len(units) >= 4 and (max(units) - min(units)) / max(units) < 0.002:
            flat += value
    return flat / total if total else 0.0


def without_frozen(trade, w, hhi):
    """the main measure again, with the cells resting mostly on worked-out weights taken out of both years"""
    keep = lambda t, months: [d for d in t if frozen_weight(trade, months, d) <= 0.5]
    every = table(trade, w["apr-jul"])
    cells, placebo = keep(every, w["apr-jul"]), keep(table(trade, w["placebo"]), w["placebo"])
    return {"dropped": [{"r": d["r"], "c": d["c"], "short": d["short"]} for d in every if frozen_weight(trade, w["apr-jul"], d) > 0.5],
            "placeboCells": len(placebo), **verdicts(cells, placebo, 95, hhi)}


# the goods that go by tanker or gas carrier, for setting PortWatch's tanker cargo beside customs records
BY_TANKER = ["crude", "products", "lng", "lpg", "methanol", "glycol", "ammonia"]


def calibration(trade, w):
    """How well PortWatch's estimate of tanker cargo landed follows customs records, over the importers that have both;
    and what it shows for China, Korea and Taiwan, which have no 2026 customs months (April-July windows)."""
    rows = json.loads((RAW / "countries.json").read_text(encoding="utf-8"))
    landed = defaultdict(float)
    for r in rows:
        landed[r["ISO3"], f"{r['year']}{r['month']:02d}"] += r["s_import_tanker"] or 0.0
    codes = [x for c in BY_TANKER for x in COMMODITIES[c]]
    have = []
    for r, (cur, base) in w["apr-jul"].items():
        # the EU imports among itself by sea too, so it cannot be set against extra-EU customs records
        if REPORTERS[r] == "EUR" or not trade.usable(r, base + cur, codes):
            continue
        iso = REPORTERS[r]
        have.append({"r": iso, "c0": trade.total(r, base, codes, [0]), "c1": trade.total(r, cur, codes, [0]),
                     "p0": sum(landed[iso, m] for m in base), "p1": sum(landed[iso, m] for m in cur)})
    customs = [d["c1"] / d["c0"] - 1 for d in have]
    ships = [d["p1"] / d["p0"] - 1 for d in have]
    missing = [{"r": iso, **{k: sum(landed[iso, m] for m in span(y, 4, 7)) for k, y in (("p_1", 2024), ("p0", 2025), ("p1", 2026))}}
               for iso in ("CHN", "KOR", "TWN")]
    return {"rows": sorted(have, key=lambda d: d["r"]), "missing": missing, "rho": spearman(ships, customs),
            "mae": median([abs(a - b) for a, b in zip(ships, customs)])}


def rounded(o, n=5):
    if isinstance(o, float):
        return None if math.isnan(o) else float(f"{o:.{n}g}")
    if isinstance(o, dict):
        return {k: rounded(v, n) for k, v in o.items()}
    if isinstance(o, (list, tuple)):
        return [rounded(v, n) for v in o]
    return o


def main():
    fill = load("fill")
    trade = Trade(load("comtrade"), fill)
    w = windows(trade)
    sup = Trade(load("suppliers"), fill)
    flows, hhi = suppliers(sup, {r: m for r, m in w["apr-jul"].items() if sup.has(r, m[0]) and sup.has(r, m[1])})

    cells = table(trade, w["apr-jul"])
    placebo = table(trade, w["placebo"])
    main_v = verdicts(cells, placebo, 95, hhi)

    variants = []
    for window in ("apr-jul", "mar-jul", "apr-last"):
        for metric in ("kg", "usd"):
            for share_min in (0.05, 0.10, 0.20):
                t = table(trade, w[window], share_min, metric == "usd")
                base = table(trade, w["placebo"], share_min, metric == "usd")
                for pctl in (90, 95, 99):
                    v = verdicts(t, base, pctl, hhi if window == "apr-jul" else None)
                    variants.append({"window": window, "metric": metric, "share": share_min, "pctl": pctl, **v})

    meta, monthly, by_port = ports()
    series = chokepoint_series()
    for d in cells:
        key = (d["r"], d["c"])
        d["hhi0"], d["hhi1"] = hhi.get(key, (None, None))

    # the sample's totals by partner: who stepped in, commodity by commodity
    stepped = {}
    for c in COMMODITIES:
        agg = [defaultdict(float), defaultdict(float)]
        world = [0.0, 0.0]
        for (r, cc), sides in flows.items():
            if cc != c:
                continue
            for i, (tot, got, rest) in enumerate(sides):
                world[i] += tot
                for q, x in got.items():
                    agg[i][q] += x
        if world[0]:
            keys = set(agg[0]) | set(agg[1])
            stepped[c] = {"world": world, "by": {str(q): [agg[0].get(q, 0), agg[1].get(q, 0)] for q in keys}}

    # who supplied each cell, in the two windows: the largest ten partners and the rest
    cell_flows = {}
    for d in cells:
        got = flows.get((d["r"], d["c"]))
        if not got:
            continue
        (_, base, rest0), (_, cur, rest1) = got
        keys = sorted(set(base) | set(cur), key=lambda q: -max(base.get(q, 0), cur.get(q, 0)))[:10]
        other0 = sum(v for q, v in base.items() if q not in keys) + rest0
        other1 = sum(v for q, v in cur.items() if q not in keys) + rest1
        cell_flows[f"{d['r']}|{d['c']}"] = [[q, base.get(q, 0), cur.get(q, 0)] for q in keys] + [[-1, other0, other1]]

    # monthly imports by the sample, total and from the Gulf, for the months every reporter in it has
    monthly_c = {}
    in_window = list(w["apr-jul"])
    months_all = sorted({p for _, p in trade.seen})
    months_all = [m for m in months_all if all((r, m) in trade.seen for r in in_window)]
    for c, codes in COMMODITIES.items():
        val = c == "raregas"
        ok = [r for r in in_window if trade.usable(r, months_all, codes) or val]
        monthly_c[c] = {"reporters": [REPORTERS[r] for r in ok],
                        "all": [sum(trade.total(r, [m], codes, [0], val) for r in ok) for m in months_all],
                        "gulf": [sum(trade.total(r, [m], codes, GULF, val) for r in ok) for m in months_all]}
    # one reporter at a time where a figure needs it
    single = {}
    for r, c in ((360, "sulphur"), (608, "urea"), (699, "urea")):
        got = sorted(p for rr, p in trade.seen if rr == r)
        single[f"{REPORTERS[r]}|{c}"] = {"months": got, "all": [trade.total(r, [m], COMMODITIES[c], [0]) for m in got],
                                          "gulf": [trade.total(r, [m], COMMODITIES[c], GULF) for m in got],
                                          "value": [trade.total(r, [m], COMMODITIES[c], [0], True) for m in got]}

    data = {
        "made": series["end"],
        "reporters": {r: [m[0][0], m[0][-1]] for r, m in ((REPORTERS[k], v) for k, v in w["apr-jul"].items())},
        "latest": {REPORTERS[r]: m[0][-1] for r, m in w["apr-last"].items()},
        "cells": cells,
        "placebo": [{"r": d["r"], "c": d["c"], "short": d["short"]} for d in placebo],
        "commodities": by_commodity(cells),
        "placeboCommodities": by_commodity(placebo),
        "verdicts": main_v,
        "variants": variants,
        "stepped": stepped,
        "cellFlows": cell_flows,
        "monthly": {"months": months_all, "byCommodity": monthly_c, "single": single},
        "arrivals": arrivals(trade),
        "calibration": calibration(trade, w),
        "frozen": without_frozen(trade, w, hhi),
        "ports": {
            "monthly": {m: {f"{k}.{col}": v for (k, col), v in d.items()} for m, d in sorted(monthly.items())},
            "by": [{"id": i, "name": meta[i]["portname"], "iso": meta[i]["ISO3"], "lon": meta[i]["lon"], "lat": meta[i]["lat"], "side": side(meta[i]),
                    **{f"{y}.{col}": v for (y, col), v in d.items()}} for i, d in by_port.items()],
        },
        "h1": h1(monthly),
        "outlets": outlet_series(meta),
        "hormuz": series,
        "readings": readings(),
        "prices": prices(),
        "nickel": nickel(),
        "quality": {"reporterMonths": len(trade.seen), "estimatedWeight": trade.estimated, "filledTotals": trade.filled, "unfilled": len(trade.no_weight)},
    }
    OUT_JSON.write_text(json.dumps(rounded(data), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    OUT_CSV.mkdir(parents=True, exist_ok=True)
    with open(OUT_CSV / "cells.csv", "w", newline="", encoding="utf-8-sig") as f:
        cols = ["r", "c", "w0", "w1", "g0", "g1", "v0", "v1", "share", "short", "repl", "price", "hhi0", "hhi1"]
        cw = csv.DictWriter(f, cols, extrasaction="ignore")
        cw.writeheader()
        cw.writerows(rounded(cells))
    with open(OUT_CSV / "hormuz-daily.csv", "w", newline="", encoding="utf-8-sig") as f:
        cw = csv.writer(f)
        cw.writerow(["date", "total", "tanker", "dry_bulk", "container", "other"])
        import datetime
        d0 = datetime.date.fromisoformat(series["start"])
        for i, t in enumerate(series["total"]):
            cw.writerow([d0 + datetime.timedelta(days=i), t, series["tanker"][i], series["dry"][i], series["container"][i], series["other"][i]])

    def table_csv(name, cols, rows):
        with open(OUT_CSV / name, "w", newline="", encoding="utf-8-sig") as f:
            cw = csv.writer(f)
            cw.writerow(cols)
            cw.writerows(rows)

    table_csv("placebo.csv", ["r", "c", "short"], [[d["r"], d["c"], rounded(d["short"])] for d in placebo])
    vcols = ["window", "metric", "share", "pctl", "cells", "cut", "big", "h2_commodity", "h2_reporter", "h2", "h3_byproduct", "h3_main", "h3",
             "h4_jumped", "h4_flat", "h4", "h5_rho", "h5", "h6_up", "h6_n", "h6"]
    def flat(v):
        g = lambda k, j: (v.get(k) or {}).get(j)
        return [v["window"], v["metric"], v["share"], v["pctl"], v.get("cells"), rounded(v.get("cut")), v.get("big"),
                rounded(g("h2", "commodity")), rounded(g("h2", "reporter")), g("h2", "holds"), rounded(g("h3", "byproduct")), rounded(g("h3", "main")), g("h3", "holds"),
                g("h4", "jumped"), g("h4", "flat"), g("h4", "holds"), rounded(g("h5", "rho")), g("h5", "holds"), g("h6", "up"), g("h6", "n"), g("h6", "holds")]
    table_csv("variants.csv", vcols, [flat(v) for v in variants])
    table_csv("suppliers.csv", ["r", "c", "partner", "base", "current"],
              [[r, c, q, rounded(b.get(q, 0)), rounded(cu.get(q, 0))] for (r, c), ((_, b, rb), (_, cu, rc)) in sorted(flows.items())
               for q in sorted(set(b) | set(cu))] )
    table_csv("ports-monthly.csv", ["month", "side", "export", "export_tanker", "export_dry_bulk", "export_container"],
              [[m, k, *[round(monthly[m].get((k, col), 0)) for col in ("export", "export_tanker", "export_dry_bulk", "export_container")]]
               for m in sorted(monthly) for k in ("in", "out", "oman")])
    table_csv("arrivals-monthly.csv", ["month", "commodity", "all", "from_gulf"],
              [[m, c, round(v["all"][i]), round(v["gulf"][i])] for c, v in data["arrivals"]["byCommodity"].items()
               for i, m in enumerate(data["arrivals"]["months"])])
    table_csv("portwatch-check.csv", ["importer", "customs_2025", "customs_2026", "portwatch_2025", "portwatch_2026"],
              [[d["r"], round(d["c0"]), round(d["c1"]), round(d["p0"]), round(d["p1"])] for d in data["calibration"]["rows"]]
              + [[d["r"], "", "", round(d["p0"]), round(d["p1"])] for d in data["calibration"]["missing"]])
    nk = data["nickel"]
    if nk["months"]:
        table_csv("indonesia-nickel.csv", ["month", "hs750110_t", "hs750120_t", "hs750300_t", "hs282540_t"],
                  [[m, *[round(nk[c][i]) for c in ("750110", "750120", "750300", "282540")]] for i, m in enumerate(nk["months"])])

    print("cells", len(cells), "placebo", len(placebo))
    print(json.dumps(rounded(main_v, 3), ensure_ascii=False, indent=1))
    print("H1", json.dumps(rounded(data["h1"], 3), ensure_ascii=False))
    for c, s in sorted(data["commodities"].items(), key=lambda kv: -kv[1]["share"]):
        print(f"{c:13s} n={s['n']:2d} share={s['share']:.2f} short={s['short']:+.2f} repl={s['repl'] if s['repl'] is None else round(s['repl'], 2)}")


if __name__ == "__main__":
    main()
