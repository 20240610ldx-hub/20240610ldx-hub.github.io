"""Turn the count cubes into the study's numbers, exactly as tools/birth/rule.md defines them.

python -I -X utf8 tools/birth/metrics.py <work_dir> <jp_dir> <out.json>
Weekdays are indexed Monday = 0 … Sunday = 6 in everything written out.
"""
import collections
import csv
import datetime as dt
import glob
import gzip
import json
import math
import re
import sys
from pathlib import Path

import numpy as np

RNG = np.random.default_rng(20261231)
CELLS = 7 * 24
MIN_CELL = 10  # cells with fewer births are never published


def read(path):
    with gzip.open(path, "rt", encoding="utf-8") as f:
        yield from csv.DictReader(f)


def weekday_days(year: int) -> np.ndarray:
    n = np.zeros(7)
    d = dt.date(year, 1, 1)
    while d.year == year:
        n[d.weekday()] += 1
        d += dt.timedelta(1)
    return n


def monday_first(sunday_first: int) -> int:
    """NCHS and our readers count Sunday = 1 … Saturday = 7."""
    return (sunday_first - 2) % 7


class Clock:
    """Births on a 7 × 24 grid; hour < 0 (not stated) is counted apart."""

    def __init__(self):
        self.c = np.zeros((7, 24))
        self.unknown = 0

    def add(self, day: int, hour: int, n: int):
        if hour < 0:
            self.unknown += n
        else:
            self.c[day, hour] += n

    @property
    def n(self) -> int:
        return int(self.c.sum())

    def __iadd__(self, other):
        self.c += other.c
        self.unknown += other.unknown
        return self

    def shares(self, days: np.ndarray) -> np.ndarray:
        per_day = self.c / days[:, None]
        return per_day / per_day.sum()


def natural_from(clock: Clock, days: np.ndarray):
    """The 24-hour curve spread evenly over the week, unless the group's own week is uneven."""
    daily = clock.c.sum(axis=1) / days
    weekend = daily[5:].mean() / daily[:5].mean()
    hourly = clock.c.sum(axis=0) / clock.n
    if abs(weekend - 1) > 0.05:
        return clock.shares(days), float(weekend), "measured week"
    return np.tile(hourly / 7, (7, 1)), float(weekend), "hours spread evenly over the week"


def noise_floor(q: np.ndarray, days: np.ndarray, n: int, draws: int = 400) -> float:
    """97.5th percentile of the distance a sample of n births from the natural clock shows by chance."""
    raw = (q * days[:, None]).ravel()
    raw /= raw.sum()
    sample = RNG.multinomial(n, raw, size=draws).reshape(draws, 7, 24) / days[None, :, None]
    sample /= sample.sum(axis=(1, 2), keepdims=True)
    return float(np.quantile(0.5 * np.abs(sample - q[None]).sum(axis=(1, 2)), 0.975))


def schedule_share(p: np.ndarray, q: np.ndarray):
    """p ≈ (1 − s)·q + s·(uniform on weekdays between two hours); the window and s by least squares."""
    best = None
    for start in range(6, 11):
        for end in range(14, 21):
            u = np.zeros((7, 24))
            u[:5, start:end] = 1 / (5 * (end - start))
            d = u - q
            s = float(np.clip(((p - q) * d).sum() / (d * d).sum(), 0, 1))
            r = float(((p - q - s * d) ** 2).sum())
            if best is None or r < best[0]:
                best = (r, s, start, end)
    r, s, start, end = best
    base = float(((p - q) ** 2).sum())
    return {"s": round(s, 6), "start": start, "end": end, "explained": round(1 - r / base, 3) if base > 0 else 0.0}


def measure(clock: Clock, q: np.ndarray, days: np.ndarray) -> dict:
    p = clock.shares(days)
    daily = clock.c.sum(axis=1) / days
    out = {
        "n": clock.n,
        "unknownHour": clock.unknown,
        "tv": round(float(0.5 * np.abs(p - q).sum()), 6),
        "noise": round(noise_floor(q, days, clock.n), 4),
        "weekend": round(float(daily[5:].mean() / daily[:5].mean()), 6),
        "work": round(float(p[:5, 8:18].sum()), 6),
        "night": round(float(p[:, [0, 1, 2, 3, 4, 5]].sum()), 6),
        "schedule": schedule_share(p, q),
        "hours": [round(float(x), 5) for x in p.sum(axis=0)],
        "days": [round(float(x), 5) for x in p.sum(axis=1)],
    }
    if clock.c.min() >= MIN_CELL:
        out["week"] = [round(float(x), 6) for x in p.ravel()]
    return out


# ---------------------------------------------------------------------------------------- readers

def japan(jp_dir: Path):
    clocks, dates = collections.defaultdict(Clock), collections.Counter()
    for r in csv.DictReader(open(jp_dir / "jp-hours.csv", encoding="utf-8")):
        y, m, d, h, n = (int(r[k]) for k in ("year", "month", "day", "hour", "births"))
        date = dt.date(y, m, d)
        clocks[(y, r["place"])].add(date.weekday(), h, n)
        dates[(y, r["place"], date.isoformat())] += n
    return clocks, dates


def us_groups(r):
    """The groups one cell of the US cube belongs to."""
    hosp = r["place"] == "hospital"
    attend = {"md": "doctor", "do": "doctor", "cnm": "cnm", "midwife": "midwife"}.get(r["attend"])
    yield ("all",)
    if r["place"] in ("hospital", "birth_centre", "home_planned"):
        yield ("place", r["place"])
    if hosp and r["pay"] in ("medicaid", "private", "self"):
        yield ("pay", r["pay"])
    if hosp and attend:
        yield ("attend", attend)
    if not hosp:
        return
    if r["cesarean"] == "N":
        yield ("mode", "induced_vaginal" if r["induced"] == "Y" else "spontaneous_vaginal")
    elif r["cesarean"] == "Y":
        yield ("mode", "cesarean_after_trial" if r["trial"] == "Y" else "cesarean_no_trial")
    term = r["weeks"] not in ("", "lt34", "34-36")
    if term and r["single"] == "Y" and r["cephalic"] == "Y" and r["pay"] in ("medicaid", "private", "self"):
        if r["first"] == "Y":
            yield ("pay_first", r["pay"])
        elif r["first"] == "N" and r["prior_cs"] == "N":
            yield ("pay_again", r["pay"])


def us(work: Path, year: int):
    clocks, natural = collections.defaultdict(Clock), Clock()
    weeks = collections.defaultdict(collections.Counter)
    rates = collections.defaultdict(collections.Counter)
    for r in read(work / f"us-{year}.csv.gz"):
        day, hour, n = monday_first(int(r["dow"])), int(r["hour"]), int(r["births"])
        if r["place"] in ("birth_centre", "home_planned") and r["cesarean"] == "N" and r["induced"] == "N":
            natural.add(day, hour, n)
        for g in us_groups(r):
            clocks[g].add(day, hour, n)
            weeks[g][r["weeks"]] += n
            for k, v in (("cesarean", r["cesarean"]), ("induced", r["induced"]), ("epidural", r["epidural"])):
                rates[g][(k, v)] += n
    return clocks, natural, weeks, rates


def br_groups(r):
    yield ("all",)
    if r["sector"] not in ("public", "nonprofit", "forprofit"):
        return
    s = r["sector"]
    yield ("sector", s)
    if r["parto"] in ("V", "C"):
        yield ("sector_mode", s, r["parto"])
    if r["robson"] in ("1", "2"):
        yield ("sector_first", s)
    elif r["robson"] in ("3", "4"):
        yield ("sector_again", s)


def br(work: Path, year: int):
    clocks, natural = collections.defaultdict(Clock), Clock()
    weeks = collections.defaultdict(collections.Counter)
    rates = collections.defaultdict(collections.Counter)
    for r in read(work / f"br-cube-{year}.csv.gz"):
        day, hour, n = monday_first(int(r["dow"])), int(r["hour"]), int(r["births"])
        if r["loc"] in ("3", "4", "5") and r["parto"] == "V":
            natural.add(day, hour, n)
        for g in br_groups(r):
            clocks[g].add(day, hour, n)
            weeks[g][r["weeks"]] += n
            rates[g][("cesarean", {"C": "Y", "V": "N"}.get(r["parto"], "U"))] += n
            rates[g][("induced", {"1": "Y", "2": "N"}.get(r["induced"], "U"))] += n
    return clocks, natural, weeks, rates


def mx_groups(r):
    yield ("all",)
    s = r["sector"]
    if s in ("outside", "unknown"):
        return
    yield ("sector", s)
    if r["parto"] in ("V", "C"):
        yield ("sector_mode", s, r["parto"])
    if r["parto"] == "C" and r["ces"] in ("planned", "urgent"):
        yield ("ces", r["ces"])
        yield ("sector_ces", s, r["ces"])
    if r["first"] == "Y" and r["single"] == "Y" and r["weeks"] not in ("", "lt34", "34-36"):
        yield ("sector_first", s)


def mx(work: Path, year: int):
    clocks, natural = collections.defaultdict(Clock), Clock()
    weeks = collections.defaultdict(collections.Counter)
    rates = collections.defaultdict(collections.Counter)
    for r in read(work / f"mx-cube-{year}.csv.gz"):
        day, hour, n = monday_first(int(r["dow"])), int(r["hour"]), int(r["births"])
        if r["sector"] == "outside" and r["parto"] == "V":
            natural.add(day, hour, n)
        for g in mx_groups(r):
            clocks[g].add(day, hour, n)
            weeks[g][r["weeks"]] += n
            rates[g][("cesarean", {"C": "Y", "V": "N"}.get(r["parto"], "U"))] += n
    return clocks, natural, weeks, rates


# --------------------------------------------------------------------------------- holidays

def japan_holidays(path: Path, year: int):
    out = {}
    for line in path.read_text(encoding="cp932").splitlines()[1:]:
        date, name = line.split(",")[:2]
        d = dt.datetime.strptime(date, "%Y/%m/%d").date()
        if d.year == year:
            out[d] = name
    custom = [(1, 2), (1, 3), (8, 13), (8, 14), (8, 15), (12, 29), (12, 30), (12, 31)]
    return out, {dt.date(year, m, d) for m, d in custom}


def easter(y: int) -> dt.date:
    a, b, c = y % 19, y // 100, y % 100
    d, e = divmod(b, 4)
    g = (8 * b + 13) // 25
    h = (19 * a + b - d - g + 15) % 30
    i, k = divmod(c, 4)
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 19 * l) // 433
    n = (h + l - 7 * m + 90) // 25
    return dt.date(y, n, (h + l - 7 * m + 33 * n + 19) % 32)


def br_holidays(y: int):
    official = {(1, 1): "元旦", (4, 21): "Tiradentes", (5, 1): "劳动节", (9, 7): "独立日", (10, 12): "圣母节",
                (11, 2): "亡灵节", (11, 15): "共和国日", (12, 25): "圣诞节"}
    out = {dt.date(y, m, d): v for (m, d), v in official.items()}
    out[easter(y) - dt.timedelta(2)] = "耶稣受难日"
    custom = {easter(y) - dt.timedelta(48), easter(y) - dt.timedelta(47), easter(y) + dt.timedelta(60),
              dt.date(y, 12, 24), dt.date(y, 12, 31)}
    return out, custom


def mx_holidays(y: int):
    def nth_monday(month, n):
        first = dt.date(y, month, 1)
        return first + dt.timedelta((0 - first.weekday()) % 7 + 7 * (n - 1))

    out = {dt.date(y, 1, 1): "元旦", nth_monday(2, 1): "宪法日", nth_monday(3, 3): "华雷斯诞辰", dt.date(y, 5, 1): "劳动节",
           dt.date(y, 9, 16): "独立日", nth_monday(11, 3): "革命日", dt.date(y, 12, 25): "圣诞节"}
    custom = {easter(y) - dt.timedelta(3), easter(y) - dt.timedelta(2), dt.date(y, 11, 2), dt.date(y, 12, 12),
              dt.date(y, 12, 24), dt.date(y, 12, 31)}
    return out, custom


def holiday_gap(series: dict, official: dict, custom: set):
    """series: date → births. Each day against the same weekday in the four weeks either side."""
    special = set(official) | custom

    def gap(day):
        near = [series[day + dt.timedelta(7 * k)] for k in range(-4, 5)
                if k and (day + dt.timedelta(7 * k)) in series and (day + dt.timedelta(7 * k)) not in special]
        if len(near) < 3 or day not in series:
            return None
        return series[day], float(np.mean(near))

    def pooled(days):
        got = [g for g in (gap(d) for d in sorted(days)) if g]
        if not got:
            return None
        return round(sum(a for a, _ in got) / sum(b for _, b in got) - 1, 6)

    each = []
    for d in sorted(official):
        g = gap(d)
        if g:
            each.append({"date": d.isoformat(), "name": official[d], "births": int(g[0]), "usual": round(g[1], 1),
                         "gap": round(g[0] / g[1] - 1, 6)})
    return {"official": pooled(official), "officialWeekdays": pooled([d for d in official if d.weekday() < 5]),
            "custom": pooled(custom), "each": each}


# ------------------------------------------------------------- components, facilities, robustness

def components(work: Path, jp_dir: Path):
    """Disjoint parts of each country's latest year, as 168 counts, for the counterfactual switches."""
    out = {}

    def add(name, day, hour, n):
        if hour >= 0:
            out.setdefault(name, np.zeros((7, 24)))[day, hour] += n

    for r in read(work / "us-2023.csv.gz"):
        if r["place"] != "hospital" or r["cesarean"] not in ("Y", "N"):
            part = "other"  # outside hospital, or way of birth not stated
        elif r["cesarean"] == "N":
            part = "induced" if r["induced"] == "Y" else "spontaneous"
        else:
            part = "cs_trial" if r["trial"] == "Y" else "cs_scheduled"
        add(f"us:{part}", monday_first(int(r["dow"])), int(r["hour"]), int(r["births"]))
    for r in read(work / "br-cube-2023.csv.gz"):
        inside = r["sector"] in ("public", "nonprofit", "forprofit")
        part = f"{r['sector']}_{r['parto']}" if inside and r["parto"] in ("V", "C") else "other"
        add(f"br:{part}", monday_first(int(r["dow"])), int(r["hour"]), int(r["births"]))
    for r in read(work / "mx-cube-2023.csv.gz"):
        if r["sector"] in ("outside", "unknown") or r["parto"] not in ("V", "C"):
            part = "other"
        elif r["parto"] == "V":
            part = "vaginal"
        else:
            part = {"planned": "cs_planned", "urgent": "cs_urgent"}.get(r["ces"], "cs_unknown")
        add(f"mx:{part}", monday_first(int(r["dow"])), int(r["hour"]), int(r["births"]))
    for r in csv.DictReader(open(jp_dir / "jp-hours.csv", encoding="utf-8")):
        if r["year"] == "2024" and r["place"] != "all":
            part = r["place"] if r["place"] in ("hospital", "clinic") else "other"
            add(f"jp:{part}", dt.date(2024, int(r["month"]), int(r["day"])).weekday(), int(r["hour"]), int(r["births"]))
    return {k: [int(x) for x in v.ravel()] for k, v in sorted(out.items())}


def facilities(work: Path, country: str, year: int, order: list[str], least: int = 500):
    tally = {}
    for r in read(work / f"{country}-fac-{year}.csv.gz"):
        f = tally.setdefault(r["fac"], {"sector": r["sector"], "n": 0, "cs": 0, "mode": 0, "clock": Clock(),
                                        "first": 0, "first_cs": 0})
        n = int(r["births"])
        f["n"] += n
        if r["parto"] in ("V", "C"):
            f["mode"] += n
            f["cs"] += n if r["parto"] == "C" else 0
            if r.get("low") == "first":
                f["first"] += n
                f["first_cs"] += n if r["parto"] == "C" else 0
        f["clock"].add(monday_first(int(r["dow"])), int(r["hour"]), n)
    days = weekday_days(year)
    rows = []
    for f in tally.values():
        if f["n"] < least or f["sector"] not in order or not f["mode"] or not f["clock"].n:
            continue
        p = f["clock"].shares(days)
        daily = f["clock"].c.sum(axis=1) / days
        rows.append([order.index(f["sector"]), int(round(f["n"], -2)), round(f["cs"] / f["mode"], 3),
                     round(float(p[:5, 8:18].sum()), 3), round(float(daily[5:].mean() / daily[:5].mean()), 3)])
    rows.sort()

    def ranks(x):
        order_ = np.argsort(x, kind="stable")
        r = np.empty(len(x))
        r[order_] = np.arange(len(x))
        for v in np.unique(x):
            r[x == v] = r[x == v].mean()
        return r

    def spearman(a, b):
        return round(float(np.corrcoef(ranks(a), ranks(b))[0, 1]), 4) if len(a) > 2 else None

    a = np.array(rows)
    summary = {"all": {"facilities": len(rows), "rho": spearman(a[:, 2], a[:, 3]),
                       "births": int(a[:, 1].sum()), "bornShare": round(float(a[:, 1].sum() / sum(f["n"] for f in tally.values())), 3)}}
    for i, name in enumerate(order):
        m = a[a[:, 0] == i]
        if len(m):
            summary[name] = {"facilities": len(m), "rho": spearman(m[:, 2], m[:, 3]),
                             "work": [round(float(q), 3) for q in np.quantile(m[:, 3], [0.1, 0.5, 0.9])],
                             "cs": [round(float(q), 3) for q in np.quantile(m[:, 2], [0.1, 0.5, 0.9])]}
    return {"order": order, "least": least, "rows": rows, "summary": summary}


def circular_emd(q: np.ndarray, p: np.ndarray) -> float:
    """Least mean number of hours each birth must be carried, round the week's circle, to turn q into p."""
    d = np.cumsum(p - q)
    return float(np.abs(d - np.median(d)).sum())


def bootstrap(clock: Clock, natural: Clock, days: np.ndarray, draws: int = 2000):
    """95 % interval of the distance, resampling both the group and the natural births; bias taken out."""
    def shares(c):
        p = c / days[None, :, None]
        return p / p.sum(axis=(1, 2), keepdims=True)

    def resample(c):
        flat = c.ravel()
        return RNG.multinomial(int(flat.sum()), flat / flat.sum(), size=draws).reshape(draws, 7, 24).astype(float)

    nat = natural.c.sum(axis=0)
    g = shares(resample(clock.c))
    hours = resample(natural.c).sum(axis=1)
    q = np.repeat((hours / hours.sum(axis=1, keepdims=True) / 7)[:, None, :], 7, axis=1)
    reps = 0.5 * np.abs(g - q).sum(axis=(1, 2))
    point_q = np.tile(nat / nat.sum() / 7, (7, 1))
    point = 0.5 * np.abs(clock.shares(days) - point_q).sum()
    bias = reps.mean() - point
    return [round(float(np.quantile(reps, k) - bias), 6) for k in (0.025, 0.975)]


def robustness(result: dict):
    """The four countries' latest year, ranked by other rulers and other measures."""
    latest = {"jp": 2024, "us": 2023, "br": 2023, "mx": 2023}
    groups = {c: result["groups"][f"{c}:{y}:all"] for c, y in latest.items()}
    naturals = {c: np.array(result["natural"][f"{c}:{y}"]["week"]) for c, y in latest.items()}
    common = np.mean(list(naturals.values()), axis=0)
    rulers = {"own": None, "pooled": common, "us": naturals["us"], "flat": np.full(CELLS, 1 / CELLS)}
    out = {}
    for name, q in rulers.items():
        out[f"tv_{name}"] = {c: round(float(0.5 * np.abs(np.array(g["week"]) - (naturals[c] if q is None else q)).sum()), 6)
                             for c, g in groups.items()}
    out["weekend_gap"] = {c: round(1 - g["weekend"], 6) for c, g in groups.items()}
    for label, a, b in (("work_8_18", 8, 18), ("work_9_17", 9, 17), ("work_7_19", 7, 19)):
        flat = 5 * (b - a) / CELLS
        out[label] = {c: round(float(np.array(g["week"]).reshape(7, 24)[:5, a:b].sum()) - flat, 6) for c, g in groups.items()}
    # added after the main results were seen (rule.md): how far births would have to move, not how many
    out["emd_hours"] = {c: round(circular_emd(naturals[c], np.array(g["week"])), 3) for c, g in groups.items()}
    for c, y in latest.items():
        h = result["holidays"].get(f"{c}:{y}:all")
        if h:
            out.setdefault("holiday_gap", {})[c] = round(-h["official"], 6)
    return out


# ------------------------------------------------------------------------------------- main

def key(g) -> str:
    return ":".join(g)


def round_weeks(c: collections.Counter) -> dict:
    total = sum(v for k, v in c.items() if k)
    return {k: round(v / total, 6) for k, v in sorted(c.items()) if k} | {"n": total}


def rate(counter, name) -> float | None:
    y, n = counter.get((name, "Y"), 0), counter.get((name, "N"), 0)
    return round(y / (y + n), 6) if y + n else None


def main(work: str, jp_dir: str, out: str):
    work, jp_dir = Path(work), Path(jp_dir)
    result = {"groups": {}, "natural": {}, "holidays": {}, "weeks": {}, "rates": {}, "daily": {}}
    put = result["groups"]

    jp_clocks, jp_dates = japan(jp_dir)
    years = sorted({y for y, _ in jp_clocks})
    for y in years:
        days = weekday_days(y)
        pool, used = Clock(), []
        for back in [y, y - 1, y - 2, y + 1, y + 2]:
            if (back, "birth_centre") in jp_clocks and back not in used:
                pool += jp_clocks[(back, "birth_centre")]
                pool += jp_clocks[(back, "home")]
                used.append(back)
            if pool.n >= 5000:
                break
        q, weekend, how = natural_from(pool, days)
        result["natural"][f"jp:{y}"] = {"n": pool.n, "years": sorted(used), "weekend": round(weekend, 4), "how": how,
                                       "hours": [round(float(x), 5) for x in q.sum(axis=0)],
                                       "week": [round(float(x), 6) for x in q.ravel()]}
        for place in ("all", "hospital", "clinic", "birth_centre", "home"):
            put[f"jp:{y}:place:{place}" if place != "all" else f"jp:{y}:all"] = measure(jp_clocks[(y, place)], q, days)
        put[f"jp:{y}:all"]["ci"] = bootstrap(jp_clocks[(y, "all")], pool, days)
        official, custom = japan_holidays(jp_dir / "syukujitsu.csv", y)
        for place in ("all", "hospital", "clinic"):
            series = {dt.date.fromisoformat(d): n for (yy, p, d), n in jp_dates.items() if yy == y and p == place}
            for k in (y - 1, y + 1):  # the comparison weeks of early January and late December
                series |= {dt.date.fromisoformat(d): n for (yy, p, d), n in jp_dates.items() if yy == k and p == place}
            off2, cus2 = dict(official), set(custom)
            for k in (y - 1, y + 1):
                o, c = japan_holidays(jp_dir / "syukujitsu.csv", k)
                off2 |= o
                cus2 |= c
            g = holiday_gap(series, official | {d: v for d, v in off2.items() if d.year == y}, custom)
            result["holidays"][f"jp:{y}:{place}"] = g
            if y in (2024, 2014):
                result["daily"][f"jp:{y}:{place}"] = [series.get(dt.date(y, 1, 1) + dt.timedelta(i), 0)
                                                      for i in range(int(weekday_days(y).sum()))]

    for country, reader in (("us", us), ("br", br), ("mx", mx)):
        found = sorted(int(re.search(r"(\d{4})\.csv\.gz$", p).group(1))
                       for p in glob.glob(str(work / (f"{country}-????.csv.gz" if country == "us" else f"{country}-cube-*.csv.gz"))))
        for y in found:
            clocks, natural, weeks, rates = reader(work, y)
            days = weekday_days(y)
            q, weekend, how = natural_from(natural, days)
            result["natural"][f"{country}:{y}"] = {"n": natural.n, "years": [y], "weekend": round(weekend, 4), "how": how,
                                                   "hours": [round(float(x), 5) for x in q.sum(axis=0)],
                                                   "week": [round(float(x), 6) for x in q.ravel()]}
            for g, c in sorted(clocks.items()):
                if c.n < 1000:
                    continue
                name = f"{country}:{y}:{key(g)}"
                put[name] = measure(c, q, days)
                if g == ("all",):
                    put[name]["ci"] = bootstrap(c, natural, days)
                result["weeks"][name] = round_weeks(weeks[g])
                result["rates"][name] = {k: rate(rates[g], k) for k in ("cesarean", "induced", "epidural")}

    for country, hol in (("br", br_holidays), ("mx", mx_holidays)):
        for p in sorted(glob.glob(str(work / f"{country}-dates-*.csv.gz"))):
            y = int(re.search(r"(\d{4})\.csv\.gz$", p).group(1))
            series = collections.defaultdict(collections.Counter)
            for r in read(p):
                d, n = dt.date.fromisoformat(r["date"]), int(r["births"])
                series["all"][d] += n
                if country == "br":
                    if r["sector"] in ("public", "nonprofit", "forprofit"):
                        series[r["sector"]][d] += n
                        series[f"{r['sector']}:{r['parto']}"][d] += n
                else:
                    if r["sector"] not in ("outside", "unknown"):
                        series[r["sector"]][d] += n
                        series[f"{r['sector']}:{r['parto']}"][d] += n
            official, custom = hol(y)
            for g, s in series.items():
                result["holidays"][f"{country}:{y}:{g}"] = holiday_gap(dict(s), official, custom)
                if ":" not in g:
                    result["daily"][f"{country}:{y}:{g}"] = [s.get(dt.date(y, 1, 1) + dt.timedelta(i), 0)
                                                             for i in range(int(weekday_days(y).sum()))]

    result["components"] = components(work, jp_dir)
    result["facilities"] = {"br": facilities(work, "br", 2023, ["public", "nonprofit", "forprofit"]),
                            "mx": facilities(work, "mx", 2023, ["ssa", "imss", "issste", "public_other", "private"])}
    result["robust"] = robustness(result)

    Path(out).write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(len(put), "clocks ->", out, Path(out).stat().st_size, "bytes")


if __name__ == "__main__":
    main(*sys.argv[1:4])
