"""Can a family or a clinic choose the day? Japan 2014-2024, as set down in rule.md (item 5) before computing:
the six-day labels, the school-year cutoff between 1 and 2 April, and 29 February.

python -I -X utf8 tools/birth/luck.py <jp_dir>   prints the results; export.py puts them on the page
"""
import collections
import csv
import datetime as dt
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kyureki  # noqa: E402

YEARS = range(2014, 2025)
MEDICAL, NATURAL = ("hospital", "clinic"), ("birth_centre", "home")
WINDOWS = {"day": range(8, 18), "night": range(0, 6), "all": range(-1, 24), "h0": range(0, 1)}
RNG = np.random.default_rng(20270101)


def load(jp_dir: Path):
    """(facility set, window) -> {date: births}; and the national holidays."""
    births = collections.defaultdict(collections.Counter)
    sets = {"medical": MEDICAL, "natural": NATURAL, "hospital": ("hospital",), "clinic": ("clinic",)}
    with open(jp_dir / "jp-hours.csv", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            place, hour, n = r["place"], int(r["hour"]), int(r["births"])
            date = dt.date(int(r["year"]), int(r["month"]), int(r["day"]))
            for name, places in sets.items():
                if place in places:
                    for window, hours in WINDOWS.items():
                        if hour in hours:
                            births[name, window][date] += n
    with open(jp_dir / "syukujitsu.csv", encoding="cp932") as f:
        holidays = {dt.datetime.strptime(a, "%Y/%m/%d").date() for a, _ in list(csv.reader(f))[1:]}
    return births, holidays


def year_end(d: dt.date) -> bool:
    return (d.month, d.day) >= (12, 29) or (d.month, d.day) <= (1, 3)


def by_cutoff(d: dt.date) -> bool:
    return (3, 26) <= (d.month, d.day) <= (4, 8)


def nearby(series, day: dt.date, banned) -> float | None:
    """Mean of the same weekday in the four weeks either side, banned days left out."""
    got = [series.get(e, 0) for e in (day + dt.timedelta(7 * k) for k in range(-4, 5) if k)
           if e.year in YEARS and not banned(e)]
    return float(np.mean(got)) if len(got) >= 3 else None


def ratio_with_interval(pairs):
    """Sum of births over sum of expected, and a bootstrap interval over days."""
    a = np.array(pairs, float)
    idx = RNG.integers(0, len(a), (2000, len(a)))
    boot = a[idx, 0].sum(1) / a[idx, 1].sum(1)
    return float(a[:, 0].sum() / a[:, 1].sum()), [float(x) for x in np.percentile(boot, [2.5, 97.5])], boot


def six_days(births, holidays):
    cal = kyureki.calendar(YEARS[0], YEARS[-1])

    def banned(d):
        return d in holidays or year_end(d) or by_cutoff(d) or (d.month, d.day) == (2, 29)

    days = [d for d in cal if not banned(d)]
    out = {}
    for name, window in (("medical", "day"), ("medical", "night"), ("medical", "all"), ("natural", "all")):
        series = births[name, window]
        pairs = [[] for _ in range(6)]
        for d in days:
            usual = nearby(series, d, banned)
            if usual:
                m, day, _ = cal[d]
                pairs[kyureki.rokuyo(m, day)].append((series.get(d, 0), usual))
        got = [ratio_with_interval(p) for p in pairs]
        diff = got[0][2] - got[5][2]  # 大安 minus 仏滅
        out[f"{name}.{window}"] = {
            "ratio": [round(g[0], 6) for g in got], "ci": [[round(x, 6) for x in g[1]] for g in got],
            "days": [len(p) for p in pairs], "births": [int(sum(a for a, _ in p)) for p in pairs],
            "diff": round(got[0][0] - got[5][0], 6), "diffCi": [round(float(x), 6) for x in np.percentile(diff, [2.5, 97.5])],
        }
    return out


def cutoff(births, holidays):
    """The week up to 1 April and the week from 2 April against the same weekdays of 5-25 March and 9-28 April."""
    def reference(d, months=(3, 4)):
        return [e for e in (dt.date(d.year, 3, 5) + dt.timedelta(i) for i in range(55))
                if not by_cutoff(e) and e <= dt.date(d.year, 4, 28) and e.month in months and e.weekday() == d.weekday() and e not in holidays]

    def missing_per_year(series, months):
        """births short of the usual in the week up to 1 April, a year, with the usual taken from one side only"""
        short = 0.0
        for year in YEARS:
            for i in range(7):
                d = dt.date(year, 3, 26) + dt.timedelta(i)
                short += series.get(d, 0) - np.mean([series.get(e, 0) for e in reference(d, months)])
        return round(float(short) / len(YEARS), 1)

    out, profile = {}, {}
    for name in ("medical", "natural", "hospital", "clinic"):
        for window in ("day", "night", "all", "h0"):
            series = births[name, window]
            got = collections.defaultdict(list)  # (month, day) -> (births, usual) per year
            for year in YEARS:
                for i in range(-7, 21):  # 25 March .. 21 April
                    d = dt.date(year, 4, 1) + dt.timedelta(i)
                    got[d.month, d.day].append((series.get(d, 0), float(np.mean([series.get(e, 0) for e in reference(d)]))))
            before = [p for k, v in got.items() if (3, 26) <= k <= (4, 1) for p in v]
            after = [p for k, v in got.items() if (4, 2) <= k <= (4, 8) for p in v]
            ratio = lambda v: round(sum(a for a, _ in v) / sum(b for _, b in v), 6) if sum(b for _, b in v) else None
            out[f"{name}.{window}"] = {
                "apr1": ratio(got[4, 1]), "apr2": ratio(got[4, 2]), "before": ratio(before), "after": ratio(after),
                "missingPerYear": round(sum(a - b for a, b in before) / len(YEARS), 1),
                "extraPerYear": round(sum(a - b for a, b in after) / len(YEARS), 1),
                "apr1Births": int(sum(a for a, _ in got[4, 1])), "apr2Births": int(sum(a for a, _ in got[4, 2])),
                "missingMarchOnly": missing_per_year(series, (3,)), "missingAprilOnly": missing_per_year(series, (4,)),
                "apr2Above": int(sum(a > b for a, b in got[4, 2])), "apr1Below": int(sum(a < b for a, b in got[4, 1])),
            }
            if window in ("day", "all", "night"):
                profile[f"{name}.{window}"] = [[f"{k[0]}-{k[1]}", ratio(v), int(sum(a for a, _ in v))] for k, v in sorted(got.items())]
    # every year on its own, for the scatter of single days
    years = {}
    for year in YEARS:
        row = {}
        for d in (dt.date(year, 4, 1), dt.date(year, 4, 2)):
            series = births["medical", "day"]
            ref = [series.get(e, 0) for e in reference(d)]
            row[f"{d.month}-{d.day}"] = [series.get(d, 0), round(float(np.mean(ref)), 1), d.weekday()]
        years[year] = row
    return out, profile, years


def leap_day(births, holidays):
    def banned(d):
        return d in holidays or year_end(d) or by_cutoff(d) or (d.month, d.day) == (2, 29)

    out = {}
    for name, window in (("medical", "day"), ("medical", "night"), ("medical", "all"), ("natural", "all")):
        series = births[name, window]
        pairs = [(y, series.get(dt.date(y, 2, 29), 0), nearby(series, dt.date(y, 2, 29), banned)) for y in (2016, 2020, 2024)]
        out[f"{name}.{window}"] = {"years": [[y, int(a), round(b, 1)] for y, a, b in pairs],
                                   "ratio": round(sum(a for _, a, _ in pairs) / sum(b for _, _, b in pairs), 6)}
    return out


def moon(births, holidays):
    """The six labels hang on the old calendar, so could it be the Moon? Daytime births round the full and the new moon,
    and how often each label falls near the full moon. Checked after seeing the results (rule.md, item 6)."""
    cal = kyureki.calendar(YEARS[0], YEARS[-1])

    def banned(d):
        return d in holidays or year_end(d) or by_cutoff(d) or (d.month, d.day) == (2, 29)

    series = births["medical", "day"]
    pairs, near_full = collections.defaultdict(list), collections.defaultdict(list)
    for d, (m, day, _) in cal.items():
        usual = None if banned(d) else nearby(series, d, banned)
        if not usual:
            continue
        near_full[kyureki.rokuyo(m, day)].append(13 <= day <= 17)
        phase = "full" if 13 <= day <= 17 else "new" if day <= 3 or day >= 28 else None
        if phase:
            pairs[phase].append((series.get(d, 0), usual))
    out = {k: {"ratio": round(sum(a for a, _ in v) / sum(b for _, b in v), 6), "days": len(v),
               "births": int(sum(a for a, _ in v))} for k, v in sorted(pairs.items())}
    out["nearFullShare"] = [round(float(np.mean(near_full[k])), 4) for k in range(6)]
    return out


def firsts(births, holidays):
    """Is 1 April alone? The first day of every month from February, by day, against its own weeks (rule.md, item 6)."""
    def banned(d):
        return d in holidays or year_end(d) or by_cutoff(d) or (d.month, d.day) == (2, 29)

    series = births["medical", "day"]
    out = []
    for month in range(2, 13):
        days = [d for d in (dt.date(y, month, 1) for y in YEARS) if d not in holidays]
        a = sum(series.get(d, 0) for d in days)
        out.append([month, round(a / sum(nearby(series, d, banned) for d in days), 6), int(a)])
    return out


def compute(jp_dir: Path) -> dict:
    births, holidays = load(jp_dir)
    main, profile, years = cutoff(births, holidays)
    return {"sixDays": six_days(births, holidays), "cutoff": main, "cutoffProfile": profile, "cutoffYears": years,
            "leapDay": leap_day(births, holidays), "moon": moon(births, holidays), "firsts": firsts(births, holidays)}


if __name__ == "__main__":
    r = compute(Path(sys.argv[1]))
    for key, v in r["sixDays"].items():
        print("six days", key, " ".join(f"{n} {x:.4f}" for n, x in zip(kyureki.NAMES, v["ratio"])),
              "| taian-butsumetsu", v["diff"], v["diffCi"], "| days", v["days"])
    for key, v in r["cutoff"].items():
        print("cutoff", key, json.dumps(v))
    for key, v in r["leapDay"].items():
        print("leap", key, json.dumps(v))
