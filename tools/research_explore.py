"""
Data for the research explore and download pages (views/ExploreView.astro, DownloadView.astro).

Reads the two studies' own result tables and writes
  src/data/explore/upa.json, src/data/explore/liaoning.json   numbers the explore pages draw
  public/data/research/<slug>/*.csv, *.json                     the files the download pages offer

What goes out, and what does not:
  - UPA: only aggregates of the analysed sample (counts, model coefficients, distributions by type,
    climate group and city size). No patch, no POI, no coordinate and no city name: the POI data
    are licensed for internal use only, and city-level rows stay unnamed (a dot per city).
  - Liaoning: county and city projections (the author's own model output). School-age numbers
    from the V5 three-scenario stage of 2026-11-06; total population from the three-scenario
    tables of 2026-11-03 (county totals of 2026-10-02, regrouped by scenario, not refitted).
    Nothing at township level (the township boundaries may not be redistributed) and nothing
    from the final version's grids.

Run from the repository root:  python tools/research_explore.py
"""
from __future__ import annotations

import csv
import json
import math
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
UPA_SRC = Path(r"X:\Cooling services of urban and peri-urban agriculture\outputs")
LN_SRC = Path(r"E:\辽宁省县级人口预测与迁移分析（2026—2030）\研究_V5_综合版_20261105\02_三情景\01_表格")
LN_TOTAL = Path(r"E:\辽宁省县级人口预测与迁移分析（2026—2030）\研究输出_三情景预测表与方法说明_20261103")

TYPES = ["PICK", "LEIS", "EDU", "HORT", "LIVE", "PROD", "ALLOT", "AQUA"]
CLIMS = ["B", "Cfa", "Cw", "Dwa", "Dwb/c"]
TIERS = {"超大城市": "super", "特大城市": "mega", "Ⅰ型大城市": "large1", "Ⅱ型大城市": "large2", "中等城市": "medium"}


def r(x: float, d: int = 3) -> float | None:
    return None if x is None or (isinstance(x, float) and math.isnan(x)) else round(float(x), d)


def write_csv(path: Path, header: list[str], rows: list[list]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)


# ---------------------------------------------------------------- UPA
def upa() -> None:
    nat = UPA_SRC / "national"
    p = pd.read_csv(nat / "patch_metrics_all.csv", encoding="utf-8-sig", low_memory=False)
    p = p[p["in_analysis"] == True].copy()  # noqa: E712  the analysed sample: 44,612 UPA patches
    p["tier"] = p["size_class"].map(TIERS)
    upa_p = p[p["upa_type"].isin(TYPES)]
    ref = p[p["upa_type"] == "REF_CROP"]
    assert len(upa_p) == 44612, len(upa_p)

    fe = pd.read_csv(nat / "contrast_fe.csv", encoding="utf-8-sig")
    fe = fe[(fe["scope"] == "Pooled") & (fe["subset"].isna()) & (fe["model"] == "A_context")]
    ci = pd.read_csv(nat / "climate_interaction.csv", encoding="utf-8-sig")
    cte = pd.read_csv(nat / "city_type_effects.csv", encoding="utf-8-sig")
    sizes = pd.read_csv(UPA_SRC / "city_size_class_104.csv", encoding="utf-8-sig")
    tier_of = {row.city: TIERS.get(row.class_zh) for row in sizes.itertuples()}

    # built-up cooling intensity, K: a histogram on fixed bins for every type and the reference;
    # the end bins also hold what lies beyond them
    edges = [round(-1 + 0.25 * k, 2) for k in range(29)]  # -1 to +6 K: where the intensities lie

    def hist(s: pd.Series) -> list[int]:
        s = s.dropna().clip(-0.999, 5.999)
        b = pd.cut(s, edges, include_lowest=True).value_counts(sort=False)
        return [int(x) for x in b.values]

    def coef(t: str, metric: str) -> list[float] | None:
        refn = "REF_WATER" if t == "AQUA" else "REF_CROP"
        row = fe[(fe["ref"] == refn) & (fe["upa_type"] == t) & (fe["metric"] == metric)]
        if row.empty:
            return None
        x = row.iloc[0]
        return [r(x.coef), r(x.ci_lo), r(x.ci_hi), int(x.n_upa), int(x.n_cities)]

    types = {}
    cells = {}
    for t in TYPES:
        q = upa_p[upa_p["upa_type"] == t]
        refn = "REF_WATER" if t == "AQUA" else "REF_CROP"
        crow = ci[(ci["ref"] == refn) & (ci["upa_type"] == t) & (ci["metric"] == "built_lci_500")]
        by_clim_coef = json.loads(crow.iloc[0]["coefs"]) if not crow.empty else {}
        cities = cte[(cte["ref"] == refn) & (cte["upa_type"] == t) & (cte["metric"] == "built_lci_500")]
        lo = int((cities["ci_hi"] < 0).sum())
        hi = int((cities["ci_lo"] > 0).sum())
        types[t] = {
            "n": int(len(q)),
            "cities": int(q["city"].nunique()),
            "built": coef(t, "built_lci_500"),
            "all": coef(t, "all_lci_500"),
            "lci": r(q["built_lci_500"].median(), 3),
            "hist": hist(q["built_lci_500"]),
            "byClim": {c: int((q["clim"] == c).sum()) for c in CLIMS},
            "byTier": {v: int((q["tier"] == v).sum()) for v in TIERS.values()},
            "verdict": [lo, int(len(cities)) - lo - hi, hi],
        }
        for c in CLIMS:
            qc = q[q["clim"] == c]
            cc = cities[cities["clim"] == c]
            cells[f"{t}|{c}"] = {
                "n": int(len(qc)),
                "cities": int(qc["city"].nunique()),
                "coef": r(by_clim_coef.get(c)) if c in by_clim_coef else None,
                "lci": r(qc["built_lci_500"].median(), 3) if len(qc) else None,
                # one dot per city, unnamed: its own coefficient against farmland, CI and patches
                "dots": sorted(
                    [[r(x.coef), r(x.ci_lo), r(x.ci_hi), int(x.n_upa), tier_of.get(x.city)] for x in cc.itertuples()],
                    key=lambda d: d[0],
                ),
            }
    clims = {c: {"n": int((upa_p["clim"] == c).sum()), "cities": int(upa_p[upa_p["clim"] == c]["city"].nunique())} for c in CLIMS}
    tiers = {v: {"n": int((upa_p["tier"] == v).sum()), "cities": int(upa_p[upa_p["tier"] == v]["city"].nunique())} for v in TIERS.values()}
    out = {
        "total": int(len(upa_p)),
        "cities": int(upa_p["city"].nunique()),
        "ref": {"n": int(len(ref)), "lci": r(ref["built_lci_500"].median(), 3), "hist": hist(ref["built_lci_500"])},
        "edges": edges,
        "types": types,
        "cells": cells,
        "clims": clims,
        "tiers": tiers,
    }
    dst = ROOT / "src/data/explore/upa.json"
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    pub = ROOT / "public/data/research/urban-agriculture-cooling"
    write_csv(
        pub / "upa_type_results.csv",
        ["upa_type", "patches_analysed", "cities", "reference", "built_dlci_K", "built_ci_lo", "built_ci_hi", "built_n", "all_dlci_K", "all_ci_lo", "all_ci_hi", "all_n", "median_built_lci_K", "cities_less_than_reference", "cities_no_clear_difference", "cities_more_than_reference"],
        [[t, v["n"], v["cities"], "REF_WATER" if t == "AQUA" else "REF_CROP", *(v["built"] or [None] * 5)[:4], *(v["all"] or [None] * 5)[:4], v["lci"], *v["verdict"]] for t, v in types.items()],
    )
    write_csv(
        pub / "upa_type_climate_results.csv",
        ["upa_type", "climate_group", "patches_analysed", "cities", "built_dlci_K", "median_built_lci_K"],
        [[*k.split("|"), v["n"], v["cities"], v["coef"], v["lci"]] for k, v in cells.items()],
    )
    write_csv(
        pub / "upa_lci_distribution.csv",
        # the end bins are open: hist() puts what lies beyond them there
        ["group", f"(-inf,{edges[1]})", *[f"[{edges[i]},{edges[i + 1]})" for i in range(1, len(edges) - 2)], f"[{edges[-2]},inf)"],
        [["REF_CROP", *out["ref"]["hist"]], *[[t, *v["hist"]] for t, v in types.items()]],
    )
    write_csv(
        pub / "upa_groups.csv",
        ["dimension", "group", "patches_analysed", "cities"],
        [["climate", c, v["n"], v["cities"]] for c, v in clims.items()] + [["city_size", k, v["n"], v["cities"]] for k, v in tiers.items()],
    )
    (pub / "upa_results.json").write_text(
        json.dumps({k: out[k] for k in ("total", "cities", "types", "clims", "tiers")} | {"cells": {k: {kk: vv for kk, vv in v.items() if kk != "dots"} for k, v in cells.items()}}, ensure_ascii=False, indent=1),
        encoding="utf-8",
    )
    print("upa:", len(upa_p), "patches,", out["cities"], "cities")


# ---------------------------------------------------------------- Liaoning
def liaoning() -> None:
    b = pd.read_csv(LN_SRC / "表B_县级学龄人口三情景_2026_2030.csv", encoding="utf-8-sig")
    d = pd.read_csv(LN_SRC / "表D_2025—2030变化分解.csv", encoding="utf-8-sig")
    c = pd.read_csv(LN_SRC / "表C_地市与全省学龄人口三情景.csv", encoding="utf-8-sig")
    STAGES = {"小学（6—11岁）": "primary", "初中（12—14岁）": "junior"}
    YEARS = [2026, 2027, 2028, 2029, 2030]

    def series(rows: pd.DataFrame) -> dict:
        rows = rows.sort_values("年份")
        last = rows[rows["年份"] == 2030].iloc[0]
        y25 = int(last["2025校准状态（人）"])
        return {
            "y2025": y25,
            "base": [int(x) for x in rows["基准情景（人）"]],
            "low": int(last["低情景（人）"]),
            "high": int(last["高情景（人）"]),
            "zero": int(last["零迁移对照（人）"]),
            "p10": int(last["P10（人）"]),
            "p90": int(last["P90（人）"]),
            "change": r(last["基准较2025变化率（%）"], 2),
        }

    def decomp(level: str, name: str, stage: str) -> list[float]:
        row = d[(d["层级"] == level) & (d["地区"] == name) & (d["学段"] == stage) & (d["情景"] == "基准情景")]
        x = row.iloc[0]
        return [r(x["队列更替贡献（百分点）"], 2), r(x["净迁移贡献（百分点）"], 2)]

    counties = []
    for code, rows in b.groupby("稳定分析单元代码", sort=False):
        f = rows.iloc[0]
        name = f["2020名称"]
        e = {"code": code.replace("LN_", ""), "name": name, "city": f["所属地市"], "grade": f["证据等级"]}
        for st, key in STAGES.items():
            sr = rows[rows["学段"] == st]
            # the decomposition table names a county by its code and name together
            e[key] = series(sr) | {"decomp": decomp("县级", f"{code} {name}", st)}
        counties.append(e)
    cities = []
    for name in b["所属地市"].unique():
        e = {"name": name}
        for st, key in STAGES.items():
            e[key] = series(c[(c["地区"] == name) & (c["学段"] == st)]) | {"decomp": decomp("地级市", name, st)}
        cities.append(e)
    prov = {key: series(c[(c["地区"] == "全省") & (c["学段"] == st)]) | {"decomp": decomp("全省", "全省", st)} for st, key in STAGES.items()}
    total, accounts = liaoning_total()
    prov["total"] = total["全省"]
    for e in cities:
        e["total"] = total[e["name"]]
    for e in counties:
        e["total"] = total["LN_" + e["code"]]
    out = {"years": YEARS, "province": prov, "cities": cities, "counties": counties, "accounts": accounts}
    dst = ROOT / "src/data/explore/liaoning.json"
    # the pages show one decimal: they round from the counts, not from the files' two decimals (-5.85 is -5.852)
    fine = json.loads(json.dumps(out))
    for u in [fine["province"], *fine["cities"], *fine["counties"]]:
        for s in ("primary", "junior", "total"):
            u[s]["change"] = round((u[s]["base"][-1] / u[s]["y2025"] - 1) * 100, 4)
    dst.write_text(json.dumps(fine, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    pub = ROOT / "public/data/research/liaoning-school-age"
    head = ["level", "code", "name", "city", "stage", "year", "calibrated_2025", "low", "baseline", "high", "zero_migration", "p10", "p50", "p90", "baseline_change_vs_2025_pct", "evidence_grade"]
    rows = []
    for x in b.itertuples(index=False):
        st = STAGES.get(x[4])
        if not st:
            continue
        rows.append(["county", x[0].replace("LN_", ""), x[2], x[3], st, x[5], x[8], x[10], x[11], x[12], x[13], x[15], x[16], x[17], x[20], x[22]])
    for x in c.itertuples(index=False):
        st = STAGES.get(x[1])
        if not st:
            continue
        lvl = "province" if x[0] == "全省" else "city"
        rows.append([lvl, "", x[0], "" if lvl == "province" else x[0], st, x[2], x[5], x[7], x[8], x[9], x[10], x[12], x[13], x[14], x[16], ""])
    write_csv(pub / "liaoning_school_age_2026_2030.csv", head, rows)
    dh = ["level", "name", "stage", "scenario", "calibrated_2025", "value_2030", "total_change", "cohort_and_mortality", "net_migration", "change_pct", "cohort_pts", "migration_pts"]
    sc = {"低情景": "low", "基准情景": "baseline", "高情景": "high"}
    lv = {"县级": "county", "地级市": "city", "全省": "province"}
    drows = [[lv[x[0]], x[1].replace("LN_", ""), STAGES[x[2]], sc[x[3]], *x[4:]] for x in d.itertuples(index=False) if x[2] in STAGES and x[3] in sc]
    write_csv(pub / "liaoning_change_decomposition.csv", dh, drows)
    th = ["level", "code", "name", "city", "census_2010", "census_2020", "calibrated_2025", "baseline_2026", "baseline_2027", "baseline_2028", "baseline_2029", "baseline_2030", "low_2030", "high_2030", "p10_2030", "p90_2030", "baseline_change_vs_2025_pct"]
    trows = []
    for lvl, items in (("province", [("", "全省", "", prov["total"])]), ("city", [("", e["name"], e["name"], e["total"]) for e in cities]), ("county", [(e["code"], e["name"], e["city"], e["total"]) for e in counties])):
        for code, name, city, t in items:
            trows.append([lvl, code, name, city, t["y2010"], t["y2020"], t["y2025"], *t["base"], t["low"], t["high"], t["p10"], t["p90"], t["change"]])
    write_csv(pub / "liaoning_total_population_2026_2030.csv", th, trows)
    ah = ["scenario", "year", "births_10k", "deaths_10k", "natural_change_10k", "net_migration_10k", "population_end_10k", "status"]
    write_csv(pub / "liaoning_population_accounts.csv", ah, [[sc, a["year"], a["births"], a["deaths"], a["natural"], a["migration"], a["pop"], a["status"]] for sc, rows_ in accounts.items() for a in rows_])
    (pub / "liaoning_school_age.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("liaoning:", len(counties), "counties,", len(cities), "cities,", len(rows), "rows")


def liaoning_total() -> tuple[dict, dict]:
    """Total resident population, 2026–2030, for the province, its 14 cities and 100 county units,
    under the three scenarios, and the province's yearly accounts (births, deaths, migration).
    The age shares (0–14, 65+) in the same tables are left out: the 65+ share carries a data
    problem found later, in the final version."""
    sc = {"low": "低", "baseline": "基准", "high": "高"}
    book = {k: pd.ExcelFile(LN_TOTAL / f"辽宁县级人口预测2026-2030_{v}情景.xlsx") for k, v in sc.items()}
    years = [2026, 2027, 2028, 2029, 2030]

    def one(row, low, high) -> dict:
        col = lambda y, x=row: next(c for c in x.index if c.startswith(f"{y}年末常住人口"))
        p = lambda name: next(c for c in row.index if c.startswith(name))
        return {
            "y2010": int(row[p("2010六普常住人口")]),
            "y2020": int(row[p("2020七普常住人口")]),
            "y2025": int(row[p("2025校准路径")]),
            "base": [int(row[col(y)]) for y in years],
            "low": int(low[col(2030, low)]),
            "high": int(high[col(2030, high)]),
            "p10": int(row[p("2030 P10")]),
            "p90": int(row[p("2030 P90")]),
            "change": r(row["2025→2030累计增减率（%）"], 2),
        }

    out: dict = {}
    t1 = {k: pd.read_excel(b, "表1_县级预测（100单元）").set_index("稳定分析单元代码") for k, b in book.items()}
    for code, row in t1["baseline"].iterrows():
        out[code] = one(row, t1["low"].loc[code], t1["high"].loc[code])
    t2 = {k: pd.read_excel(b, "表2_地市与全省汇总").set_index("地区") for k, b in book.items()}
    for name, row in t2["baseline"].iterrows():
        if row["层级"] in ("地级市", "省"):
            out[name] = one(row, t2["low"].loc[name], t2["high"].loc[name])
    accounts = {}
    for k, b in book.items():
        t3 = pd.read_excel(b, "表3_全省人口要素账")
        rows = []
        for x in t3.itertuples(index=False):
            if not str(x[0]).isdigit():
                continue
            rows.append({"year": int(x[0]), "births": r(x[3], 2), "deaths": r(x[4], 2), "natural": r(x[5], 2), "migration": r(x[6], 3), "pop": r(x[8], 2), "status": "official" if int(x[0]) <= 2025 else "projection"})
        accounts[k] = rows
    return out, accounts


if __name__ == "__main__":
    upa()
    liaoning()
