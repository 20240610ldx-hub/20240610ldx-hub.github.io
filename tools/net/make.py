"""The numbers behind the "one net" study's scene and figures (src/data/forms/net.json) and
the list of sources for its report (net-sources.json), from the
study's public tables. Run from the repository root:  python tools/net/make.py"""
import csv, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / "public" / "data" / "research" / "yangtze-ban"
rows = lambda f: list(csv.DictReader(open(SRC / f, encoding="utf-8")))
num = lambda x: float(x)

catch = rows("catch_by_year.csv")
get = lambda reach, year, m: next(r for r in catch if r["reach"] == reach and r["year"] == str(year) and r["measure"] == m)
years = {}
for reach in ("all", "middle", "lower"):
    years[reach] = []
    for y in range(2018, 2024):
        g, n = get(reach, y, "biomass_g_per_10m2"), get(reach, y, "fish_per_10m2")
        nets = {a: int(g[f"samples_net_{a}m2"]) for a in (540, 375, 400)}
        years[reach].append({"y": y, "g": num(g["median"]), "lo": num(g["lo95"]), "hi": num(g["hi95"]), "fish": num(n["median"]), "n": int(g["samples"]), "net": max(nets, key=nets.get), "of": max(nets.values())})

ba = rows("before_after.csv")
def ratio(measure, start):
    r = next(r for r in ba if r["measure"] == measure and r["comparison"].startswith(start))
    return {"v": num(r["ratio"]), "lo": num(r["lo95"]), "hi": num(r["hi95"]), **({"a": num(r["before"]), "b": num(r["after"])} if r["before"] else {})}
out = {
    "years": years,
    "weight": ratio("total biomass", "all samples: 2018"),
    "count": ratio("total abundance", "all samples: 2018"),
    "middle540": ratio("total biomass", "middle reach, 540"),
    "lower375": ratio("total biomass", "lower reach, 375"),
    "both400": ratio("total biomass", "both reaches, 400"),
}
# the bulletin's five years by stretch of water: kilograms an hour from 1,000 m² of monitoring net
water = {}
for r in rows("unit_biomass_by_water.csv"):
    if r["kind"] != "tributary" and int(r["year"]) > 2020:
        water.setdefault((r["water_zh"], r["water_en"], r["kind"]), []).append((int(r["year"]), num(r["kg_per_1000m2_net_hour"]), r["read_from"] == "text"))
out["waters"] = [{"zh": z, "en": e, "lake": k == "lake", "kg": [v for _, v, _ in sorted(w)], "printed": [p for _, _, p in sorted(w)]} for (z, e, k), w in water.items()]
out["fry"] = [{"y": int(r["year"]), "n": num(r["hundred_million"]), "eggs": r["counted_as"] != "fry", "printed": r["read_from"] == "text"} for r in rows("carp_fry_jianli.csv")]
animals = rows("porpoise_sturgeon.csv")
out["porpoise"] = [{"y": int(r["year"]), "n": int(r["number"]), **({"lo": int(r["lo95"]), "hi": int(r["hi95"])} if r["lo95"] else {})} for r in animals if r["where"] == "whole range"]
out["sturgeon"] = [{"y": [int(y) for y in r["year"].split("-")], "n": int(r["number"])} for r in animals if r["animal"] == "Chinese sturgeon"]
out["fishers"] = [{"age": r["age_at_start"], "n": int(r["people"]), "work": num(r["employed_throughout_2021_2025_pct"]), "poor": num(r["income_below_local_rural_level_in_3plus_of_5_years_pct"])} for r in rows("fishers_by_age.csv")]
(ROOT / "src" / "data" / "forms" / "net.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8", newline="\n")
(ROOT / "src" / "data" / "forms" / "net-sources.json").write_text(json.dumps(rows("sources.csv"), ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
w, c = out["weight"], out["count"]
print("per 100 m2: fish", round(c["a"] * 10, 1), round(c["b"] * 10, 1), "| grams", round(w["a"] * 10), round(w["b"] * 10), "| length x", round(w["v"] ** (1 / 3), 3))
for r in ("middle", "lower"):
    print(r, [(x["y"], x["net"], x["g"], round(x["fish"] * 10), round(x["g"] / x["fish"])) for x in years[r]])
