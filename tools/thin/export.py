"""Write the download page's CSV files from src/data/studies/thinning-money-data.json.

usage: python -I tools/thin/export.py
"""
import csv
import json
from pathlib import Path

root = Path(__file__).resolve().parents[2]
D = json.loads((root / "src/data/studies/thinning-money-data.json").read_text(encoding="utf-8"))
out = root / "public/data/research/thinning-money"
out.mkdir(parents=True, exist_ok=True)


def write(name, header, rows):
    with open(out / name, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)
    print(name, len(rows))


write("debt_episodes.csv",
      ["iso", "country", "start", "end", "debt_start", "debt_end", "interest", "growth", "inflation", "primary", "other", "lead", "lead_net", "lead_rg", "lead_balance"],
      [[e["iso"], e["en"], e["start"], e["end"], e["d0"], e["d1"], *[e.get("parts", {}).get(k, "") for k in ("interest", "growth", "inflation", "primary", "other")],
        e.get("lead", ""), e.get("lead_net", ""), e.get("lead_rg", ""), e.get("lead_balance", "")] for e in D["episodes"]])
write("money_inflation_decades.csv", ["iso", "decade_start", "money_growth_pct", "inflation_pct"], D["decades"])

STUDY = {"BP": ("Butcher & Ponting, drilled cores", "Langmuir 2018, Table 1"), "C": ("Cope, gravimetric", "Langmuir 2018, Table 2"),
         "G": ("Guey, wet chemistry", "Langmuir 2018, Table 3"), "GP": ("Gitler & Ponting", "Langmuir 2018, Table 4"),
         "H": ("metal analyses cited by Haklai-Rotenberg", "Haklai-Rotenberg 2011, pp. 8 and 18")}
write("roman_silver.csv", ["year_mid", "period", "silver_pct", "coins", "study", "source"],
      [[r["y"], r["en"], r["ag"], r["n"] if r["n"] is not None else "", *STUDY[r["study"]]] for r in D["roman"]])
write("wheat_egypt.csv", ["from", "to", "mean_drachmas", "low", "high", "n", "note"],
      [[w["a"], w["b"], w["mean"], w["lo"] if w["lo"] is not None else "", w["hi"] if w["hi"] is not None else "", w["n"] if w["n"] is not None else "",
        "one papyrus, crop uncertain (Harper n. 25); excluded from his averages" if w.get("doubtful") else "Harper 2016"] for w in D["wheat"]])
write("today_2026.csv", ["iso", "country", "debt_2025_pct", "primary_2026_pct", "net_interest_2026_pct", "net_interest_rate_pct", "growth_nominal_pct", "inflation_pct", "real_net_rate_pct", "stabilising_pct"],
      [[t["iso"], t["en"], t["d"], t["pb"], t["interest"], t["r"], t["g"], t["pi"], t["real"], t["stable"]] for t in D["today"]])
write("gold_yuan_rates.csv", ["date", "per_usd", "market", "about_or_over", "frus_document"],
      [[q["d"], q["v"], q["how"], "over" if q.get("over") else "about" if q.get("about") else "", q["doc"]] for q in D["jyq"]])
write("wheat_egypt_points.csv", ["year_ad", "drachmas_per_artaba", "source"], [[y, v, "Harper 2016, Figure 2 (read from the plot)"] for y, v in D["wheat_points"]])
write("china_1948_49.csv", ["date", "shanghai_wholesale_index", "base", "source"],
      [[d, v, "Jan-Jun 1937 = 100, old yuan" if d <= "1948-07" else "Jan-Jun 1937 = 100, gold yuan", "Chang 1958, Table A-4"] for d, v in D["gold"]["shanghai"]])
write("china_gold_yuan_notes.csv", ["date", "notes_million_gold_yuan", "official_per_usd", "market_per_usd", "source"],
      [[r["d"], r["notes"], r["official"] or "", r["market"] or "", "Chang 1958, Table 26"] for r in D["gold"]["rows"]])
write("china_finance_1937_48.csv", ["year", "spending_million_fabi", "money_revenue", "deficit_as_printed", "land_tax_in_kind_value", "notes_outstanding_year_end", "source"],
      [[r["y"], r["spend"], r["rev"], r["deficit"], r["grain"] or "", r["notes"], "Chang 1958, Tables B-1 and B-3 (1948: January to June)"] for r in D["finance"]])
write("britain_debt.csv", ["year", "debt_pct_gdp", "source"],
      [[y, v, "Bank of England" if y < 1830 else "IMF"] for y, v in D["uk_debt"]])
