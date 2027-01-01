"""Debt-reduction episodes and where each fall came from, by the rules in RULES.md.

usage: python -I tools/thin/debt.py <data_dir> <cache_dir> <out.json>
  data_dir   the downloads: fpp_*.json, weo_*.json (IMF DataMapper API), boe_millennium.xlsx, JSTdatasetR6.xlsx
  cache_dir  jst.json and boe.json made by cache.py
"""
import json
import sys
from pathlib import Path

data, cache, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])


def imf(name, key):
    return json.loads((data / name).read_text(encoding="utf-8"))["values"][key]


FPP = {v: imf(f"fpp_{v}.json", v) for v in ("d", "pb", "ie", "rgc")}
WEO_PI = imf("weo_PCPIPCH.json", "PCPIPCH")
JST = json.loads((cache / "jst.json").read_text())
BOE = {int(k): v for k, v in json.loads((cache / "boe.json").read_text()).items()}
UK_EARLY = json.loads((cache / "uk_early.json").read_text())
ISO = sorted({r["iso"] for r in JST})
NAME = {r["iso"]: r["country"] for r in JST}
J = {(r["iso"], r["year"]): r for r in JST}


def series(c, v):
    return {int(y): x for y, x in FPP[v].get(c, {}).items() if x is not None}


def inputs(c, cpi_only=False):
    """year -> dict(d, ie, pb, y, pi), each a share (not percent)"""
    d, ie, pb, rgc = (series(c, v) for v in ("d", "ie", "pb", "rgc"))
    rows = {}
    for t in range(1816, 2025):
        y = rgc.get(t)
        y = None if y is None else y / 100
        pi = None
        a, b = J.get((c, t)), J.get((c, t - 1))
        if y is None:  # amendment 2: the IMF series has gaps
            if c == "GBR" and BOE.get(t) and BOE.get(t - 1):
                y = BOE[t]["rgdp"] / BOE[t - 1]["rgdp"] - 1
            elif a and b and a["rgdpbarro"] and b["rgdpbarro"] and a["pop"] and b["pop"]:
                y = a["rgdpbarro"] * a["pop"] / (b["rgdpbarro"] * b["pop"]) - 1
        if cpi_only:
            if a and b and a["cpi"] and b["cpi"]:
                pi = a["cpi"] / b["cpi"] - 1
        elif y is not None and a and b and a["gdp"] and b["gdp"]:
            pi = (a["gdp"] / b["gdp"]) / (1 + y) - 1
        if c == "GBR" and 1830 <= t <= 1870 and y is not None:
            a, b = BOE.get(t), BOE.get(t - 1)
            if cpi_only:
                pi = a["cpi"] / b["cpi"] - 1
            else:
                pi = (a["ngdp2"] / b["ngdp2"]) / (1 + y) - 1
        if t >= 2021:
            x = WEO_PI.get(c, {}).get(str(t))
            pi = None if x is None else x / 100
        row = dict(d=d.get(t), ie=ie.get(t), pb=pb.get(t), y=y, pi=pi)
        for k in ("d", "ie", "pb"):
            if row[k] is not None:
                row[k] /= 100
        rows[t] = row
    if c == "GBR":  # amendment in RULES.md: one source for 1816-1829
        for t in range(1816, 1830):
            e, b0, b1 = UK_EARLY[str(t)], BOE[t - 1], BOE[t]
            y = b1["rgdp"] / b0["rgdp"] - 1
            pi = (b1["cpi"] / b0["cpi"] - 1) if cpi_only else (b1["ngdp2"] / b0["ngdp2"]) / (1 + y) - 1
            rows[t] = dict(d=e["debt"], ie=e["interest"], pb=e["primary"], y=y, pi=pi)
    return rows


def episodes(rows, fall=0.30, share=0.25, tolerance=0.10):
    """peak -> lowest point before the ratio climbs more than `tolerance` above the running minimum"""
    ys = [t for t in sorted(rows) if rows[t]["d"] is not None]
    found, i = [], 0
    while i < len(ys) - 1:
        peak = ys[i]
        low = peak
        j = i + 1
        while j < len(ys) and ys[j] == ys[j - 1] + 1:
            t = ys[j]
            if rows[t]["d"] < rows[low]["d"]:
                low = t
            elif rows[t]["d"] > rows[low]["d"] + tolerance:
                break
            j += 1
        if low != peak:
            # the true peak is the highest year between the start and the low
            peak = max((t for t in ys[i:] if t <= low), key=lambda t: rows[t]["d"])
            drop = rows[peak]["d"] - rows[low]["d"]
            if drop >= fall and drop >= share * rows[peak]["d"]:
                found.append((peak, low))
            i = ys.index(low)
            if i == len(ys) - 1:
                break
        i += 1
    return found


def decompose(rows, a, b):
    parts = dict(interest=0.0, growth=0.0, inflation=0.0, primary=0.0)
    missing = []
    for t in range(a + 1, b + 1):
        r, p = rows.get(t), rows.get(t - 1)
        need = [k for k in ("ie", "pb", "y", "pi") if not r or r[k] is None]
        if need or p is None or p["d"] is None:
            missing.append(t)
            continue
        y, pi, prev = r["y"], r["pi"], p["d"]
        parts["interest"] += r["ie"]
        parts["growth"] -= prev * y / ((1 + y) * (1 + pi))
        parts["inflation"] -= prev * pi / (1 + pi)
        parts["primary"] -= r["pb"]
    if missing:
        return None, missing
    total = rows[b]["d"] - rows[a]["d"]
    parts["other"] = total - sum(parts.values())
    return parts, []


def leading(parts):
    down = {k: v for k, v in parts.items() if k != "interest" and v < 0}
    return min(down, key=down.get) if down else None


def jst_balance(c, rows):
    """A check added after the results (RULES.md): up to 2020, where JST ends, the primary balance from its central-government
    accounts. Britain keeps the IMF series: JST's post-war British accounts cannot be squared with the debt."""
    if c == "GBR":
        return rows
    for t, row in rows.items():
        r = J.get((c, t))
        if row["ie"] is not None and r and r["revenue"] and r["expenditure"] and r["gdp"]:
            row["pb"] = (r["revenue"] - r["expenditure"]) / r["gdp"] + row["ie"]
    return rows


def run(fall=0.30, share=0.25, tolerance=0.10, cpi_only=False, jst=False):
    res = []
    for c in ISO:
        rows = inputs(c, cpi_only)
        if jst:
            jst_balance(c, rows)
        for a, b in episodes(rows, fall, share, tolerance):
            parts, missing = decompose(rows, a, b)
            e = dict(iso=c, country=NAME[c], start=a, end=b, d0=round(rows[a]["d"] * 100, 1), d1=round(rows[b]["d"] * 100, 1))
            if parts:
                e["parts"] = {k: round(v * 100, 1) for k, v in parts.items()}
                e["lead"] = leading(parts)
                e["mostly_other"] = -parts["other"] > 0.5 * (rows[a]["d"] - rows[b]["d"])
            else:
                e["missing"] = missing[:5] + (["..."] if len(missing) > 5 else [])
                e["missing_n"] = len(missing)
            res.append(e)
    return sorted(res, key=lambda e: (e["start"], e["iso"]))


main = run()
sens = {
    "fall20": run(fall=0.20),
    "fall50": run(fall=0.50),
    "cpi": run(cpi_only=True),
    "tol05": run(tolerance=0.05),
    "tol20": run(tolerance=0.20),
    "jst": run(jst=True),
}
# the United States, 1947-59: what is left unexplained each year with either primary balance
US_YEARS = range(1947, 1960)
us_check = dict(a=US_YEARS[0], b=US_YEARS[-1])
for name, rows in (("imf", inputs("USA")), ("jst", jst_balance("USA", inputs("USA")))):
    us_check[name] = [round(decompose(rows, t - 1, t)[0]["other"] * 100, 1) for t in US_YEARS]
    us_check[name + "_surplus_years"] = sum(rows[t]["pb"] > 0 for t in US_YEARS)
# yearly paths for the episodes, for the page's charts
paths = {}
for e in main:
    rows = inputs(e["iso"])
    seq, acc = [], dict(interest=0.0, growth=0.0, inflation=0.0, primary=0.0, other=0.0)
    d_prev = rows[e["start"]]["d"]
    seq.append([e["start"], round(d_prev * 100, 1), 0, 0, 0, 0, 0])
    if "parts" in e:
        for t in range(e["start"] + 1, e["end"] + 1):
            p, _ = decompose(rows, t - 1, t)
            for k in acc:
                acc[k] += p[k]
            seq.append([t, round(rows[t]["d"] * 100, 1)] + [round(acc[k] * 100, 1) for k in ("interest", "growth", "inflation", "primary", "other")])
    paths[f"{e['iso']}-{e['start']}"] = seq
# named stretches: chosen by the author for the story, not produced by the rule
named = []
for c, a, b in [("GBR", 1821, 1913), ("GBR", 1946, 1990), ("USA", 1946, 1974), ("JPN", 1946, 1961)]:
    rows = inputs(c)
    parts, missing = decompose(rows, a, b)
    named.append(dict(iso=c, start=a, end=b, d0=round(rows[a]["d"] * 100, 1), d1=round(rows[b]["d"] * 100, 1),
                      parts={k: round(v * 100, 1) for k, v in parts.items()} if parts else None, missing=missing))
for e in named:
    print("named", e["iso"], e["start"], e["end"], e["d0"], e["d1"], e["parts"] or e["missing"][:5])
out.write_text(json.dumps(dict(episodes=main, sensitivity=sens, paths=paths, named=named, us_check=us_check), ensure_ascii=False))
done = [e for e in main if "parts" in e]
print(f"{len(main)} episodes, {len(done)} decomposed")
for e in main:
    if "parts" in e:
        p = e["parts"]
        print(f"{e['iso']} {e['start']}-{e['end']} {e['d0']:>6}->{e['d1']:<6} int {p['interest']:>7} gr {p['growth']:>7} inf {p['inflation']:>7} pb {p['primary']:>7} oth {p['other']:>7}  {e['lead']}{' *' if e['mostly_other'] else ''}")
    else:
        print(f"{e['iso']} {e['start']}-{e['end']} {e['d0']:>6}->{e['d1']:<6} missing {e['missing_n']} e.g. {e['missing'][:3]}")
for k, v in sens.items():
    d = [e for e in v if "parts" in e]
    lead = {}
    for e in d:
        lead[e["lead"]] = lead.get(e["lead"], 0) + 1
    print("sens", k, len(v), len(d), lead)
lead = {}
for e in done:
    lead[e["lead"]] = lead.get(e["lead"], 0) + 1
print("main lead", lead)
