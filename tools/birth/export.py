"""Pack the results for the page (src/data/studies/birth-hours-data.json) and write the download files
(public/data/research/birth-hours/*.csv). Everything comes from the cubes and metrics.py's output.

python -I -X utf8 tools/birth/export.py <work_dir> <jp_dir> <all.json>
"""
import collections
import csv
import datetime as dt
import gzip
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import luck as L  # noqa: E402
import metrics as M  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public" / "data" / "research" / "birth-hours"
DATA = ROOT / "src" / "data" / "studies" / "birth-hours-data.json"
LATEST = {"jp": 2024, "us": 2023, "br": 2023, "mx": 2023}
MIN = M.MIN_CELL
# 令和5(2023)年医療施設(静態・動態)調査 概況 上巻 表14 (p.17): deliveries, caesareans and epidurals in the
# September of each survey year, general hospitals and general clinics; epidurals counted from 2020
JP_YEARS = {
    2014: {"hospital": {"births": 46451, "cs": 11543, "epidural": None}, "clinic": {"births": 38765, "cs": 5254, "epidural": None}},
    2017: {"hospital": {"births": 41778, "cs": 10761, "epidural": None}, "clinic": {"births": 35175, "cs": 4926, "epidural": None}},
    2020: {"hospital": {"births": 38086, "cs": 10417, "epidural": 3578}, "clinic": {"births": 31847, "cs": 4671, "epidural": 2430}},
    2023: {"hospital": {"births": 32691, "cs": 9523, "epidural": 4306}, "clinic": {"births": 26335, "cs": 4028, "epidural": 3834}},
}
JP_SURVEY = JP_YEARS[2023]


def caesareans_by_cell(work: Path):
    """Births and caesareans in each of the 168 cells, for the groups that record the way of birth."""
    out = {k: np.zeros((2, 7, 24)) for k in ("us.hospital", "br.public", "br.forprofit", "mx.ssa", "mx.private")}

    def add(name, day, hour, cs, n):
        if hour >= 0 and cs is not None:
            out[name][0, day, hour] += n
            out[name][1, day, hour] += n if cs else 0

    for r in M.read(work / "us-2023.csv.gz"):
        if r["place"] == "hospital":
            add("us.hospital", M.monday_first(int(r["dow"])), int(r["hour"]), {"Y": 1, "N": 0}.get(r["cesarean"]), int(r["births"]))
    for r in M.read(work / "br-cube-2023.csv.gz"):
        if r["sector"] in ("public", "forprofit"):
            add(f"br.{r['sector']}", M.monday_first(int(r["dow"])), int(r["hour"]), {"C": 1, "V": 0}.get(r["parto"]), int(r["births"]))
    for r in M.read(work / "mx-cube-2023.csv.gz"):
        if r["sector"] in ("ssa", "private"):
            add(f"mx.{r['sector']}", M.monday_first(int(r["dow"])), int(r["hour"]), {"C": 1, "V": 0}.get(r["parto"]), int(r["births"]))
    return out


def christmas(daily: dict):
    """Births round Christmas 2023 against the usual for the same weekday, and how many of the missing
    turn up in the days before and after. The usual is taken from three different stretches of autumn."""
    first = dt.date(2023, 1, 1)
    holidays = {"br": {dt.date(2023, 9, 7), dt.date(2023, 10, 12), dt.date(2023, 11, 2), dt.date(2023, 11, 15)},
                "mx": {dt.date(2023, 9, 16), dt.date(2023, 11, 2), dt.date(2023, 11, 20), dt.date(2023, 12, 12)}}
    bases = {"oct-nov": (dt.date(2023, 10, 2), dt.date(2023, 12, 10)), "nov": (dt.date(2023, 11, 6), dt.date(2023, 12, 10)),
             "sep-dec": (dt.date(2023, 9, 4), dt.date(2023, 12, 17))}
    parts = {"before": (18, 22), "holiday": (23, 25), "after": (26, 28)}
    out = {}
    for key, name in (("br.public", "br:2023:public"), ("br.forprofit", "br:2023:forprofit"), ("mx.ssa", "mx:2023:ssa"),
                      ("mx.private", "mx:2023:private")):
        series = {first + dt.timedelta(i): n for i, n in enumerate(daily[name])}
        skip = holidays[key[:2]]
        entry = {"alt": {}, "usual": {}, "days": [series[dt.date(2023, 12, i)] for i in range(11, 32)]}
        for label, (a, b) in bases.items():
            by = collections.defaultdict(list)
            d = a
            while d <= b:
                if d not in skip:
                    by[d.weekday()].append(series[d])
                d += dt.timedelta(1)
            usual = {w: float(np.mean(v)) for w, v in by.items()}
            totals = {p: round(sum(series[dt.date(2023, 12, i)] - usual[dt.date(2023, 12, i).weekday()] for i in range(x, y + 1)))
                      for p, (x, y) in parts.items()}
            moved = (max(0, totals["before"]) + max(0, totals["after"])) / max(1, -totals["holiday"])
            entry["alt"][label] = {**totals, "moved": round(moved, 4)}
            entry["usual"][label] = [round(usual[w], 1) for w in range(7)]
        out[key] = entry
    return out


def per100k(week) -> list[int]:
    """A week as parts per 100,000, with the rounding error carried so that the total stays exact."""
    a = np.asarray(week, dtype=float)
    a = a / a.sum() * 100000
    edge = np.rint(np.concatenate([[0], np.cumsum(a)])).astype(int)
    return np.diff(edge).tolist()


def write_csv(name: str, head: list[str], rows):
    OUT.mkdir(parents=True, exist_ok=True)
    with open(OUT / name, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f, lineterminator="\r\n")
        w.writerow(head)
        w.writerows(rows)


def clocks_by_year(work: Path, jp_dir: Path):
    jp, _ = M.japan(jp_dir)
    for (y, place), c in sorted(jp.items()):
        yield "jp", y, "all" if place == "all" else f"place:{place}", c
    for country, reader, pattern in (("us", M.us, "us-????.csv.gz"), ("br", M.br, "br-cube-*.csv.gz"), ("mx", M.mx, "mx-cube-*.csv.gz")):
        years = sorted(int(p.name.replace(".csv.gz", "")[-4:]) for p in work.glob(pattern))
        for y in years:
            clocks = reader(work, y)[0]
            for g, c in sorted(clocks.items()):
                if c.n >= 1000:
                    yield country, y, M.key(g), c


def quarter_table(path: Path) -> dict[str, np.ndarray]:
    out = collections.defaultdict(lambda: np.zeros(96))
    with gzip.open(path, "rt", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            out[r["way"]][int(r["quarter"])] += int(r["births"])
    return out


def main(work: str, jp_dir: str, results: str):
    work, jp_dir = Path(work), Path(jp_dir)
    d = json.loads(Path(results).read_text(encoding="utf-8"))
    G, N = d["groups"], d["natural"]

    # ---------------------------------------------------------------- download files
    week_rows, summary_rows = [], []
    for country, year, group, c in clocks_by_year(work, jp_dir):
        name = f"{country}:{year}:{group}" if not (country == "jp" and group == "all") else f"jp:{year}:all"
        g = G.get(name)
        if c.c.min() >= MIN:
            week_rows += [[country, year, group, day + 1, hour, int(c.c[day, hour])] for day in range(7) for hour in range(24)]
        if g:
            r = d["rates"].get(name, {})
            ci = g.get("ci", ["", ""])
            summary_rows.append([country, year, group, g["n"], "" if 0 < g["unknownHour"] < MIN else g["unknownHour"], g["tv"], ci[0], ci[1], g["noise"], g["weekend"],
                                 g["work"], g["night"], g["schedule"]["s"], g["schedule"]["start"], g["schedule"]["end"],
                                 g["schedule"]["explained"], r.get("cesarean") or "", r.get("induced") or "", r.get("epidural") or ""])
    write_csv("week-clocks.csv", ["country", "year", "group", "weekday", "hour", "births"], week_rows)
    write_csv("summary.csv", ["country", "year", "group", "births_with_hour", "births_hour_unknown", "shifted_share",
                              "shifted_low95", "shifted_high95", "chance_floor", "weekend_to_weekday", "weekday_8_18_share",
                              "night_0_6_share", "scheduled_share", "window_start", "window_end", "schedule_r2",
                              "cesarean_share", "induced_share", "epidural_share"], summary_rows)

    write_csv("gestational-weeks.csv", ["country", "year", "group", "weeks", "share", "births_with_weeks"],
              [[*name.split(":", 2), w, share, v["n"]] for name, v in sorted(d["weeks"].items()) for w, share in v.items()
               if w != "n" and v["n"] >= 1000
               # a group with any cell of 1 to 9 births is left out whole: one blank cell could be worked back from the rest
               and all(x == 0 or round(x * v["n"]) >= MIN for k, x in v.items() if k != "n")])

    holiday_rows = []
    for name, v in sorted(d["holidays"].items()):
        if v:
            country, year, group = name.split(":", 2)
            holiday_rows += [[country, year, group, e["date"], e["name"], e["births"], e["usual"], e["gap"]] for e in v["each"]
                             if e["births"] >= MIN and e["usual"] >= MIN]
    write_csv("holidays.csv", ["country", "year", "group", "date", "holiday", "births", "same_weekday_mean", "difference"], holiday_rows)

    daily_rows = []
    for name, series in sorted(d["daily"].items()):
        country, year, group = name.split(":", 2)
        first = dt.date(int(year), 1, 1)
        daily_rows += [[country, group, (first + dt.timedelta(i)).isoformat(), n] for i, n in enumerate(series) if n >= MIN]
    write_csv("daily.csv", ["country", "group", "date", "births"], daily_rows)

    quarters = {"us": quarter_table(work / "us-2023.quarters.csv.gz"), "br": quarter_table(work / "br-quarters-2023.csv.gz"),
                "mx": quarter_table(work / "mx-quarters-2023.csv.gz")}
    write_csv("quarter-hours.csv", ["country", "way", "from", "births"],
              [[c, way, f"{i // 4:02d}:{i % 4 * 15:02d}", int(v) if v >= MIN else ""]
               for c, table in quarters.items() for way, series in sorted(table.items()) if series.sum() >= 5000
               for i, v in enumerate(series)])

    fac_rows = []
    for country, f in d["facilities"].items():
        fac_rows += [[country, f["order"][s], n, cs, w, we] for s, n, cs, w, we in f["rows"]]
    write_csv("facilities.csv", ["country", "owner", "births_rounded", "cesarean_share", "weekday_8_18_share",
                                 "weekend_to_weekday"], fac_rows)

    cells = caesareans_by_cell(work)
    write_csv("caesarean-by-hour.csv", ["group", "weekday", "hour", "births", "caesareans"],
              [[g, day + 1, hour, int(a[0, day, hour]), int(a[1, day, hour])] for g, a in cells.items() for day in range(7)
               for hour in range(24) if a[0, day, hour] >= MIN])
    xmas = christmas(d["daily"])
    write_csv("christmas.csv", ["group", "baseline", "before_18_22", "holiday_23_25", "after_26_28", "made_up_share"],
              [[g, label, v["before"], v["holiday"], v["after"], v["moved"]] for g, e in xmas.items() for label, v in e["alt"].items()])

    rulers = d["robust"]
    write_csv("rulers.csv", ["measure", "jp", "us", "br", "mx"],
              [[k, *[v.get(c, "") for c in ("jp", "us", "br", "mx")]] for k, v in rulers.items()])

    # ---------------------------------------------------------------- the page's data
    def week(name):
        return per100k(G[name]["week"])

    def hours(name):
        return G[name]["hours"]

    def facts(name):
        g = G[name]
        out = {k: g[k] for k in ("n", "tv", "weekend", "work", "night", "noise")}
        out |= {"s": g["schedule"]["s"], "from": g["schedule"]["start"], "to": g["schedule"]["end"], "r2": g["schedule"]["explained"]}
        if "ci" in g:
            out["ci"] = g["ci"]
        r = d["rates"].get(name)
        if r:
            out |= {k: r[k] for k in ("cesarean", "induced", "epidural") if r.get(k) is not None}
        return out

    natural = {c: per100k(N[f"{c}:{y}"]["week"]) for c, y in LATEST.items()}
    pooled = per100k(np.mean([np.array(N[f"{c}:{y}"]["week"]) for c, y in LATEST.items()], axis=0))
    survey = JP_SURVEY
    jp_cs = sum(v["cs"] for v in survey.values()) / sum(v["births"] for v in survey.values())

    def bound(cs, nat_weekend):
        a = (1 - cs) / (5 + 2 * nat_weekend)
        return round(a * nat_weekend / (a + cs / 5), 6)

    # the natural week's weekend ratio from a single year rests on a few thousand births: pool all eleven years
    jp_clocks = M.japan(jp_dir)[0]
    pooled_days, pooled_births = np.zeros(7), np.zeros(7)
    for year in range(2014, 2025):
        pooled_days += M.weekday_days(year)
        for place in ("birth_centre", "home"):
            pooled_births += jp_clocks[(year, place)].c.sum(axis=1)
    daily_mean = pooled_births / pooled_days
    jp_nat_weekend = round(float(daily_mean[5:].mean() / daily_mean[:5].mean()), 6)
    bounds = {"natural": {"weekend": jp_nat_weekend, "births": int(pooled_births.sum())}}
    for label, group, c in (("all", "jp:2023:all", jp_cs),
                            ("hospital", "jp:2023:place:hospital", survey["hospital"]["cs"] / survey["hospital"]["births"]),
                            ("clinic", "jp:2023:place:clinic", survey["clinic"]["cs"] / survey["clinic"]["births"])):
        bounds[label] = {"cs": round(c, 6), "bound": bound(c, jp_nat_weekend), "even": bound(c, 1), "observed": G[group]["weekend"]}

    selected = {
        "jp.all": "jp:2024:all", "jp.hospital": "jp:2024:place:hospital", "jp.clinic": "jp:2024:place:clinic",
        "us.all": "us:2023:all", "br.all": "br:2023:all", "br.public": "br:2023:sector:public",
        "br.forprofit": "br:2023:sector:forprofit", "br.nonprofit": "br:2023:sector:nonprofit",
        "mx.all": "mx:2023:all", "mx.ssa": "mx:2023:sector:ssa", "mx.imss": "mx:2023:sector:imss",
        "mx.private": "mx:2023:sector:private", "mx.ssa.planned": "mx:2023:sector_ces:ssa:planned",
    }
    groups_latest = []
    for name, g in G.items():
        country, year, rest = name.split(":", 2)
        if int(year) != LATEST[country] or rest == "all":
            continue
        groups_latest.append({"c": country, "k": rest, **facts(name)})

    modes = {k: {"hours": hours(v), **facts(v)} for k, v in {
        "us.spontaneous": "us:2023:mode:spontaneous_vaginal", "us.induced": "us:2023:mode:induced_vaginal",
        "us.trial": "us:2023:mode:cesarean_after_trial", "us.scheduled": "us:2023:mode:cesarean_no_trial",
        "br.public.V": "br:2023:sector_mode:public:V", "br.public.C": "br:2023:sector_mode:public:C",
        "br.forprofit.V": "br:2023:sector_mode:forprofit:V", "br.forprofit.C": "br:2023:sector_mode:forprofit:C",
        "mx.vaginal": "mx:2023:sector_mode:ssa:V", "mx.ssa.planned": "mx:2023:sector_ces:ssa:planned",
        "mx.private.planned": "mx:2023:sector_ces:private:planned", "mx.urgent": "mx:2023:ces:urgent",
    }.items()}

    def shares96(table, way):
        v = table[way]
        return [round(float(x), 5) for x in v / v.sum()], int(v.sum())

    shifts = {}
    for label, (c, way) in {"mx.ssa": ("mx", "ssa_Cplanned"), "mx.imss": ("mx", "imss_Cplanned"),
                            "mx.private": ("mx", "private_Cplanned"), "br.public": ("br", "public_C"),
                            "br.forprofit": ("br", "forprofit_C"), "us.scheduled": ("us", "cesarean_no_trial"),
                            "mx.ssa.vaginal": ("mx", "ssa_V"), "br.public.vaginal": ("br", "public_V")}.items():
        q, n = shares96(quarters[c], way)
        shifts[label] = {"q": q, "n": n}

    jp_trend = {p: [[y, G[f"jp:{y}:place:{p}"]["tv"], G[f"jp:{y}:place:{p}"]["weekend"], G[f"jp:{y}:place:{p}"]["work"],
                     G[f"jp:{y}:place:{p}"]["n"]] for y in range(2014, 2025)] for p in ("hospital", "clinic")}
    jp_trend["all"] = [[y, G[f"jp:{y}:all"]["tv"], G[f"jp:{y}:all"]["weekend"], G[f"jp:{y}:all"]["work"], G[f"jp:{y}:all"]["n"]]
                       for y in range(2014, 2025)]

    years = [2014, 2016, 2018, 2020, 2023]

    def gest(name):
        return d["weeks"][name]

    us_trend = [{"y": y, **facts(f"us:{y}:all"), "weeks": gest(f"us:{y}:all"),
                 "inducedVaginal": {k: G[f"us:{y}:mode:induced_vaginal"][k] for k in ("tv", "weekend")},
                 "inducedHours": hours(f"us:{y}:mode:induced_vaginal")} for y in years]
    br_years = sorted(int(k.split(":")[1]) for k in G if k.startswith("br:") and k.endswith(":sector:public"))
    br_trend = {s: [{"y": y, **facts(f"br:{y}:sector:{s}"), "weeks": gest(f"br:{y}:sector:{s}")} for y in br_years]
                for s in ("public", "nonprofit", "forprofit")}

    components = {k: v for k, v in d["components"].items()}

    holidays = {k: d["holidays"][k] for k in ("jp:2024:all", "jp:2024:hospital", "jp:2024:clinic", "br:2023:all",
                                              "br:2023:public", "br:2023:forprofit", "mx:2023:all", "mx:2023:ssa",
                                              "mx:2023:private")}
    daily = {k: d["daily"][k] for k in ("jp:2024:hospital", "jp:2024:clinic", "br:2023:public", "br:2023:forprofit",
                                        "mx:2023:ssa", "mx:2023:private")}
    weeks_now = {k: gest(v) for k, v in {"us.all": "us:2023:all", "br.public": "br:2023:sector:public",
                                         "br.forprofit": "br:2023:sector:forprofit", "mx.ssa": "mx:2023:sector:ssa",
                                         "mx.imss": "mx:2023:sector:imss", "mx.private": "mx:2023:sector:private"}.items()}
    natural_facts = {c: {"n": N[f"{c}:{y}"]["n"], "weekend": N[f"{c}:{y}"]["weekend"], "hours": N[f"{c}:{y}"]["hours"],
                         "years": N[f"{c}:{y}"]["years"]} for c, y in LATEST.items()}

    # Japan by survey year: how low caesareans alone could take the weekend, and what was seen
    years_out = []
    for y, v in JP_YEARS.items():
        for place in ("all", "hospital", "clinic"):
            got = [v["hospital"], v["clinic"]] if place == "all" else [v[place]]
            n, cs = sum(g["births"] for g in got), sum(g["cs"] for g in got)
            ep = None if got[0]["epidural"] is None else sum(g["epidural"] for g in got)
            observed = G[f"jp:{y}:all" if place == "all" else f"jp:{y}:place:{place}"]["weekend"]
            years_out.append({"y": y, "place": place, "births": n, "cs": round(cs / n, 6), "epidural": None if ep is None else round(ep / n, 6),
                              "bound": bound(cs / n, jp_nat_weekend), "boundEven": bound(cs / n, 1), "observed": observed})
    write_csv("japan-survey.csv", ["year", "facility", "september_deliveries", "cesarean_share", "epidural_share", "weekend_floor_from_cesareans",
                                   "weekend_floor_even_nature", "weekend_observed_whole_year"],
              [[r["y"], r["place"], r["births"], r["cs"], r["epidural"] if r["epidural"] is not None else "", r["bound"], r["boundEven"],
                r["observed"]] for r in years_out])
    # the share of all births in weekday office hours, 9 to 17: a plain count, as the study of England gives it
    office = {}
    for country, year, group, clock in clocks_by_year(work, jp_dir):
        if group == "all" and year == LATEST[country]:
            office[country] = round(float(clock.c[:5, 9:17].sum() / clock.c.sum()), 6)

    # can the day itself be chosen: Japan's six-day labels, the school-year cutoff and 29 February (luck.py)
    chosen = L.compute(Path(jp_dir))
    rows = []
    for key, v in chosen["sixDays"].items():
        facility, hours = key.split(".")
        rows += [["six-day label", facility, hours, name, v["births"][i], v["ratio"][i], *v["ci"][i]] for i, name in enumerate(L.kyureki.NAMES)]
    for key, v in chosen["cutoffProfile"].items():
        facility, hours = key.split(".")
        rows += [["school-year cutoff", facility, hours, day, n, ratio, "", ""] for day, ratio, n in v]
    for key, v in chosen["leapDay"].items():
        facility, hours = key.split(".")
        rows += [["29 February", facility, hours, str(year), n, round(n / usual, 6), "", ""] for year, n, usual in v["years"]]
    rows += [["moon phase", "medical", "day", k, chosen["moon"][k]["births"], chosen["moon"][k]["ratio"], "", ""] for k in ("full", "new")]
    rows += [["first of the month", "medical", "day", f"{m}-1", n, ratio, "", ""] for m, ratio, n in chosen["firsts"]]
    write_csv("japan-chosen-days.csv", ["test", "facility", "hours", "item", "births", "ratio_to_usual", "low95", "high95"],
              [r for r in rows if r[4] >= MIN])

    # by attendant with the way of birth held fixed: vaginal births only, midwives against doctors
    held = collections.defaultdict(M.Clock)
    for r in M.read(work / "us-2023.csv.gz"):
        who = {"md": "doctor", "do": "doctor", "cnm": "cnm"}.get(r["attend"])
        if who and r["place"] == "hospital" and r["cesarean"] == "N":
            held[who].add(M.monday_first(int(r["dow"])), int(r["hour"]), int(r["births"]))
    q = np.array(natural["us"], float).reshape(7, 24)
    attend_vaginal = {k: round(float(0.5 * np.abs(c.shares(M.weekday_days(2023)) - q / q.sum()).sum()), 6) for k, c in held.items()}

    page = {
        "latest": LATEST,
        "attendVaginal": attend_vaginal,
        # the years in which Japan's natural group was too uneven across the week to be spread flat (rule.md)
        "jpNatMeasured": [y for y in range(2014, 2025) if N[f"jp:{y}"]["how"] == "measured week"],
        "countries": {c: {**facts(f"{c}:{y}:all"), "week": week(f"{c}:{y}:all"), "natural": natural[c],
                          "nat": natural_facts[c],
                          "holiday": (d["holidays"].get(f"{c}:{y}:all") or {}).get("official")} for c, y in LATEST.items()},
        "pooledNatural": pooled,
        "weeks": {k: {"week": week(v), **facts(v)} for k, v in selected.items()},
        "groups": groups_latest,
        "jpTrend": jp_trend,
        "jpSurvey": survey,
        "bounds": bounds,
        "jpYears": years_out,
        "office": office,
        "brFirst": {s: [[y, round(d["weeks"][f"br:{y}:sector_first:{s}"].get("37", 0) + d["weeks"][f"br:{y}:sector_first:{s}"].get("38", 0), 6),
                         d["weeks"][f"br:{y}:sector_first:{s}"]["n"]] for y in br_years if f"br:{y}:sector_first:{s}" in d["weeks"]]
                    for s in ("public", "nonprofit", "forprofit")},
        "csCells": {g: {"n": [int(x) for x in a[0].ravel()], "cs": [int(x) for x in a[1].ravel()]} for g, a in cells.items()},
        "christmas": xmas,
        "chosen": chosen,
        "modes": modes,
        "shifts": shifts,
        "usTrend": us_trend,
        "brTrend": br_trend,
        "rulers": rulers,
        "components": components,
        "facilities": d["facilities"],
        "holidays": holidays,
        "daily": daily,
        "gest": weeks_now,
    }
    DATA.write_text(json.dumps(page, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("page data", DATA.stat().st_size, "bytes")
    for p in sorted(OUT.glob("*.csv")):
        print(f"{p.name:24s} {p.stat().st_size:>9,}")


if __name__ == "__main__":
    main(*sys.argv[1:4])
