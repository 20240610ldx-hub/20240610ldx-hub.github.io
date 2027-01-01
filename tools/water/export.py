"""Writes the water study's download files from its data file, recomputing the scenario tables.

    python -I tools/water/export.py
"""
import csv, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = json.loads((ROOT / "src/data/studies/water-account-data.json").read_text(encoding="utf-8"))
OUT = ROOT / "public/data/research/ai-water-energy"
OUT.mkdir(parents=True, exist_ok=True)


def year(pue, wue, grid, it_mw=1, hours=8760):
    """one year's water in thousand cubic metres: (on site, at generation)"""
    kwh = it_mw * 1000 * hours
    return kwh * wue / 1e6, kwh * pue * grid / 1e6


def main():
    (OUT / "water-figures.json").write_text(json.dumps(DATA, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")

    with (OUT / "water-regions.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["region", "name_zh", "name_en", "none_L_per_kWh", "shared_L_per_kWh", "all_L_per_kWh", "hydro_share_pct"])
        for r in DATA["grid"]["regions"]:
            w.writerow([r["id"], r.get("zh", "全美国"), r.get("en", "United States"), r["none"], r["split"], r["all"], r["hydroShare"]])

    d = DATA["duel"]
    with (OUT / "water-halls.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["power_factor_L_per_kWh", "case", "A_site_thousand_m3", "A_power_thousand_m3", "A_total_thousand_m3", "B_site_thousand_m3", "B_power_thousand_m3", "B_total_thousand_m3", "A_minus_B_m3"])
        cases = [(0.78, "gas margin"), (1.12, "US, none charged"), (2.18, "US, shared"), (4.52, "US data centres"), (5.15, "US, all charged"), (0.81, "West, none"), (9.28, "West, all charged")]
        for g, name in cases:
            a, b = year(d["a"]["pue"], d["a"]["wue"], g), year(d["b"]["pue"], d["b"]["wue"], g)
            row = [g, name] + [round(x, 3) for x in (a[0], a[1], sum(a), b[0], b[1], sum(b))] + [round((sum(a) - sum(b)) * 1000, 1)]
            w.writerow(row)

    src = (ROOT / "src/data/analysis/water-account.ts").read_text(encoding="utf-8")
    block = src[src.index("export const SOURCES"):src.index("/** numbers the citations")]
    rows = re.findall(r'^\s+(\w+): \{ name: "((?:[^"\\]|\\.)*)", url: "([^"]+)"', block, re.M)
    with (OUT / "water-sources.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["key", "source", "url"])
        w.writerows(rows)
    print("regions", len(DATA["grid"]["regions"]), "sources", len(rows))


if __name__ == "__main__":
    main()
