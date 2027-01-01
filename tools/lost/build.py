"""Compute everything the study prints and write the page's data and the download tables.

Usage: python -I tools/lost/build.py <directory filled by sources.py>
Outputs: src/data/studies/lost-works-data.json and public/data/research/lost-works/*.csv
"""
import collections
import csv
import json
import math
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import openpyxl
from opencc import OpenCC

import facts
import hanzhi
import suizhi
import unseen

REPO = HERE.parents[1]
OUT_JSON = REPO / "src/data/studies/lost-works-data.json"
OUT_CSV = REPO / "public/data/research/lost-works"
T2S = OpenCC("t2s")
LANGS = [("french", "法语", "French"), ("german", "德语", "German"), ("dutch", "荷兰语", "Dutch"), ("english", "英语", "English"), ("icelandic", "冰岛语", "Icelandic"), ("irish", "爱尔兰语", "Irish")]
PAPER = {"dutch": (0.492, 0.075), "english": (0.386, 0.049), "french": (0.535, 0.054), "german": (0.790, 0.145), "icelandic": (0.773, 0.169), "irish": (0.810, 0.192), "union": (0.683, 0.090)}


def r3(x):
    return round(x, 4)


def simp(s):
    return T2S.convert(s).replace("幺", "么")


def write_csv(name, head, rows):
    with open(OUT_CSV / name, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(head)
        w.writerows(rows)


def assemblage(raw, name):
    ws = openpyxl.load_workbook(raw / f"kestemont/{name}.xlsx", read_only=True).worksheets[0]
    rows = [r for r in list(ws.iter_rows(values_only=True))[1:] if r and r[0]]
    return sorted(collections.Counter(str(r[0]).strip() for r in rows).values(), reverse=True)


def kestemont(raw):
    sets = {n: assemblage(raw, n) for n, _, _ in LANGS}
    sets["union"] = sorted((c for n, _, _ in LANGS for c in sets[n]), reverse=True)
    out, table = [], []
    for key, zh, en in LANGS + [("union", "六种合计", "All six")]:
        c = sets[key]
        s, n, f1, f2, _, _ = unseen.stats(c)
        est = unseen.chao1(c)
        m = unseen.min_sample(c)
        works_ci, docs_ci = unseen.bootstrap(c)
        was_docs = n + m
        p = n / was_docs
        k = was_docs / est
        even = 1 - (1 - p) ** k
        row = {"key": key, "zh": zh, "en": en, "S": s, "n": n, "f1": f1, "f2": f2, "estWorks": round(est), "estDocs": round(was_docs),
               "works": r3(s / est), "worksCI": [r3(v) for v in works_ci], "docs": r3(n / was_docs), "docsCI": [r3(v) for v in docs_ci],
               "ichao": r3(s / unseen.ichao1(c)), "even": r3(even), "perWork": round(k, 1), "paper": PAPER[key]}
        assert abs(row["works"] - PAPER[key][0]) < 0.002 and abs(row["docs"] - PAPER[key][1]) < 0.002, (key, row)
        out.append(row)
        table.append([en, s, n, f1, f2, row["estWorks"], row["works"], *row["worksCI"], row["estDocs"], row["docs"], *row["docsCI"], row["ichao"], row["even"], *PAPER[key]])
    write_csv("kestemont_recomputed.csv", ["tradition", "works_surviving", "documents_surviving", "singletons_f1", "doubletons_f2", "works_estimated", "works_survival", "works_lo95", "works_hi95",
                                          "documents_estimated", "documents_survival", "documents_lo95", "documents_hi95", "works_survival_ichao1", "works_survival_if_even", "paper_works_survival", "paper_documents_survival"], table)
    shares = [i / 10 for i in range(1, 11)]
    curves = {k: [{q: r3(v) if isinstance(v, float) else v for q, v in unseen.subsample(sets[k], sh).items()} for sh in shares] for k in ("french", "german", "irish", "union")}
    write_csv("subsample_test.csv", ["tradition", "share_of_documents", "documents_drawn", "mean_works_seen", "mean_chao1", "p10_chao1", "p90_chao1"],
              [[k, q["share"], q["n"], q["seen"], q["est"], q["lo"], q["hi"]] for k, v in curves.items() for q in v])
    abundance = {k: sets[k] for k, _, _ in LANGS}
    return out, curves, abundance, sensitivity(sets)


def sensitivity(sets):
    """What if the works were told apart wrongly? Merge a tenth of the single-copy works into other works,
    or split a tenth of the many-copy works in two; 200 random trials each."""
    import random

    rng, out = random.Random(3), []
    for key in [k for k, _, _ in LANGS] + ["union"]:
        c = sets[key]
        base = len(c) / unseen.chao1(c)

        def merged():
            x = list(c)
            for _ in range(round(0.1 * x.count(1))):
                i = rng.choice([j for j, v in enumerate(x) if v == 1])
                x.pop(i)
                x[rng.randrange(len(x))] += 1
            return x

        def split():
            x = list(c)
            many = [j for j, v in enumerate(x) if v > 1]
            for i in rng.sample(many, round(0.1 * len(many))):
                a = rng.randrange(1, x[i])
                x.append(x[i] - a)
                x[i] = a
            return x

        row = {"key": key, "base": r3(base)}
        for name, make in (("merged", merged), ("split", split)):
            vals = sorted(len(x) / unseen.chao1(x) for x in (make() for _ in range(200)))
            row[name] = r3(vals[100])
        out.append(row)
    write_csv("sensitivity_work_boundaries.csv", ["tradition", "works_survival", "if_a_tenth_of_single_copy_works_merged", "if_a_tenth_of_multi_copy_works_split"], [[r["key"], r["base"], r["merged"], r["split"]] for r in out])
    return out


def abroad(raw):
    """English records in the Kestemont table whose manuscript is now held outside Britain."""
    ws = openpyxl.load_workbook(raw / "kestemont/english.xlsx", read_only=True).worksheets[0]
    held = collections.Counter(r[2] for r in list(ws.iter_rows(values_only=True))[1:] if r and r[0])
    missing = [x for x in facts.ENGLISH_ABROAD if x not in held]
    if missing:
        raise SystemExit(f"English repositories not in the table: {missing}")
    return {"records": sum(held.values()), "abroad": sum(held[x] for x in facts.ENGLISH_ABROAD)}


def han(raw):
    rows, stated, rev = hanzhi.rows(raw)
    lue_order = ["六藝略", "諸子略", "詩賦略", "兵書略", "術數略", "方技略"]
    out = []
    for r in rows:
        title = r["title"]
        if r["lei"] == "易" and title.endswith("氏") and len(title) == 2:
            title = "易傳" + title
        if title.startswith("章句施"):
            title = "章句（施、孟、梁丘氏）"
        # a title that is one bare word takes its class's name with it
        title = {("尚書", "經"): "尚書經", ("尚書", "傳"): "尚書傳", ("禮", "經"): "禮經", ("禮", "記"): "禮記", ("春秋", "經"): "春秋經", ("孝經", "說"): "弟子職說"}.get((r["lei"], title), title)
        out.append([lue_order.index(r["lue"]), simp(r["lei"]), simp(title), r["n"], simp(r["unit"]), r["status"],
                    1 if r["status"] in "EP" or r["sui"].startswith("见存") else 0, r["note"], r["sui"]])
    write_csv("hanshu_bibliography_coded.csv", ["division", "category", "title", "count", "unit", "status", "held_in_656", "note", "book_of_sui"],
              [[simp(lue_order[x[0]]), *x[1:]] for x in out])
    by = []
    for i, name in enumerate(lue_order):
        xs = [x for x in out if x[0] == i]
        by.append({"zh": simp(name), "en": ["Classics", "Masters", "Poetry", "Military", "Calendars & divination", "Medicine & immortality"][i], "n": len(xs),
                   "held656": sum(x[6] for x in xs), "now": sum(x[5] in "EP" for x in xs), "dug": sum(x[5] == "X" for x in xs), "disputed": sum(x[5] == "Q" for x in xs)})
    total = {k: sum(b[k] for b in by) for k in ("n", "held656", "now", "dug", "disputed")}
    # two intervals: the catalogue (c. 6 BC) to the Sui–Tang one (656), and 656 to today
    t1, t2 = 656 + 6, 2026 - 656
    s1, s2 = total["held656"] / total["n"], total["now"] / total["held656"]
    rates = {"t1": t1, "t2": t2, "s1": r3(s1), "s2": r3(s2), "per_century1": r3(1 - s1 ** (100 / t1)), "per_century2": r3(1 - s2 ** (100 / t2))}
    # sensitivity: count every title of the same name in the Sui catalogue, however doubtful, as held
    sui_names = [m.group(1) for e in suizhi.entries(raw)[0] if (m := re.search(r"《([^》]*)》", e["text"]))]
    doubtful = [r for r in rows if not (r["status"] in "EP" or r["sui"].startswith("见存")) and len(r["title"]) > 1
                and any(x.startswith(r["title"]) and len(x) - len(r["title"]) <= 2 for x in sui_names)]
    lenient = total["held656"] + len(doubtful)
    rates["per_century1_lenient"] = r3(1 - (lenient / total["n"]) ** (100 / t1))
    rates["per_century2_lenient"] = r3(1 - (total["now"] / lenient) ** (100 / t2))
    rates["lenient_extra"] = len(doubtful)
    # how far the chapters added up title by title agree with the text's own class totals
    summed, own = collections.Counter(), collections.Counter()
    for r in rows:
        summed[(r["lue"], r["lei"])] += r["n"]
    for lue, lei, schools, chapters in stated:
        if not (lei == "小學" and schools == 103):
            own[(lue, lei)] += chapters
    check = {"classes": len(own), "within5": sum(abs(summed[k] - v) <= 5 for k, v in own.items())}
    return {"rows": out, "by": by, "total": total, "rates": rates, "revision": rev, "check": check}


def gushi(rows):
    """Set Gu Shi's own tables of surviving books against this study's codes, title by title."""
    find = collections.defaultdict(list)
    for r in rows:
        find[(r[1], r[2])].append(r)
    column = {}
    for name, keys in facts.GUSHI.items():
        for k in keys:
            if len(find.get(k, [])) != 1 or k in column:
                raise SystemExit(f"Gu Shi table: {k} does not name exactly one new row")
            column[k] = name
    his = {k for k, c in column.items() if c in ("classics", "genuine")}
    mine = {k for k, v in find.items() if any(r[5] in "EP" for r in v)}
    write_csv("gu_shi_tables_against_this_coding.csv", ["category", "title", "gu_shi_table", "this_study_status"],
              [[r[1], r[2], column.get((r[1], r[2]), ""), r[5]] for r in rows if (r[1], r[2]) in column or (r[1], r[2]) in mine])
    return {"his": len(his), "mine": len(mine), "both": len(his & mine), "hisOnly": len(his - mine), "mineOnly": len(mine - his),
            "forged": len(facts.GUSHI["forged"]), "doubtful": len(facts.GUSHI["doubtful"]), "share": r3(len(his) / len(rows))}


def sui(raw):
    rows, revs = suizhi.entries(raw)
    cats = suizhi.categories(rows)
    for c in cats:
        c["zh"] = simp(c.pop("sec")).replace("暦", "历").replace("从横", "纵横")
    write_csv("book_of_sui_by_category.csv", ["division", "category", "entries_held", "lost_titles_named", "stated_held", "stated_including_lost"],
              [[c["part"], c["zh"], c["held"], c["lost"], *(c["stated"] or [c["held_only"] or "", ""])] for c in cats])
    stated = [(c["zh"], c["held"] + c["lost"] - c["stated"][1]) for c in cats if c["stated"]]
    check = {"cats": len(stated), "within5": sum(abs(d) <= 5 for _, d in stated), "worst": sorted(stated, key=lambda x: -abs(x[1]))[:3], "grand": list(suizhi.GRAND)}
    return {"cats": cats, "entries": len(rows), "lost": sum(len(r["lost"]) for r in rows), "revisions": revs, "check": check}


def vines(raw):
    # the yearly counts must be what the per-paper file gives, following the authors' own filters
    text = (raw / "vines/CurrentBiologyData.txt").read_text(encoding="utf-8").replace("\r", "\n")
    years = collections.defaultdict(lambda: [0, 0, 0])
    for p in csv.DictReader(text.split("\n"), delimiter="\t"):
        if not any(int(p[k] or 0) for k in ("no_emails_worked", "no_response", "response_no_help")):
            t = years[int(p["year"])]
            for i, k in enumerate(("data_lost", "cant_share", "data_received")):
                t[i] += int(p[k] or 0)
    if [(y, *years[y]) for y in sorted(years)] != facts.VINES:
        raise SystemExit("Vines: the per-paper file and the yearly counts disagree")
    data = [(2013 - y, lost, kept + got) for y, lost, kept, got in facts.VINES]
    b0 = b1 = 0.0
    for _ in range(50):
        g0 = g1 = h00 = h01 = h11 = 0.0
        for age, lost, extant in data:
            n = lost + extant
            p = 1 / (1 + math.exp(-(b0 + b1 * age)))
            g0 += extant - n * p
            g1 += (extant - n * p) * age
            w = n * p * (1 - p)
            h00 += w
            h01 += w * age
            h11 += w * age * age
        det = h00 * h11 - h01 * h01
        b0, b1 = b0 + (h11 * g0 - h01 * g1) / det, b1 + (h00 * g1 - h01 * g0) / det
    se = math.sqrt(h00 / det)
    fit = {"b0": r3(b0), "b1": r3(b1), "or": r3(math.exp(b1)), "lo": r3(math.exp(b1 - 1.96 * se)), "hi": r3(math.exp(b1 + 1.96 * se)),
           "half": round(b0 / -b1, 1), "n": sum(l + e for _, l, e in data), "rows": [[a, l, e] for a, l, e in data]}
    write_csv("research_data_by_age.csv", ["article_year", "age_years", "data_lost", "data_extant_not_shared", "data_received"],
              [[y, 2013 - y, l, k, g] for y, l, k, g in facts.VINES])
    return fit


def web():
    pts = [(2023.79 - (y + 0.5), 1 - gone / 100) for y, gone in facts.PEW]
    pts = [(a, s) for a, s in pts if a > 0]
    # least squares on the survival share, for a constant hazard and for a Weibull one
    def sse(tau, k):
        return sum((math.exp(-((a / tau) ** k)) - s) ** 2 for a, s in pts)

    exp = min(((sse(t / 10, 1), t / 10) for t in range(20, 800)))
    wei = min(((sse(t / 2, k / 100), t / 2, k / 100) for t in range(10, 2000) for k in range(10, 140)))
    write_csv("web_pages_pew.csv", ["snapshot_year", "approx_age_years", "percent_inaccessible_october_2023"], [[y, round(2023.79 - (y + 0.5), 2), g] for y, g in facts.PEW])
    return {"pew": facts.PEW, "exp": {"tau": exp[1], "sse": r3(exp[0])}, "weibull": {"tau": wei[1], "k": wei[2], "sse": r3(wei[0])}, "other": facts.PEW_OTHER,
            "languages": [[zh, en, n, got, r3(got / n)] for zh, en, n, got in facts.ALKWAI]}


def films():
    studios = [{"name": n, "own": a, "other": b, "lost": c, "share": r3((a + b) / (a + b + c))} for n, a, b, c in facts.FILMS_STUDIOS]
    write_csv("silent_features_by_studio.csv", ["studio_or_owner", "survives_copy_from_studio", "survives_copy_from_elsewhere", "lost", "survival_share"],
              [[s["name"], s["own"], s["other"], s["lost"], s["share"]] for s in studios])
    return {"total": facts.FILMS_TOTAL, "forms": facts.FILMS_FORMS, "foreignOnly": facts.FILMS_FOREIGN_ONLY, "studios": studios,
            "own": sum(a for _, a, _, _ in facts.FILMS_STUDIOS), "other": sum(b for _, _, b, _ in facts.FILMS_STUDIOS)}


def tombs(catalogue_n):
    items = [{"tomb": t, "zh": zh, "en": en, "m": m, "why": why, "whyEn": why_en} for t, zh, en, m, why, why_en in facts.TOMBS]
    found = len(items)
    strict = sum(i["m"] == "yes" for i in items)
    lenient = sum(i["m"] != "no" for i in items)
    chapman = lambda m: round((catalogue_n + 1) * (found + 1) / (m + 1) - 1)
    write_csv("tomb_texts_against_the_catalogue.csv", ["tomb", "text", "listed_in_book_of_han", "why"],
              [["Yinqueshan M1" if i["tomb"] == "y" else "Mawangdui M3", i["zh"], i["m"], i["why"]] for i in items])
    return {"items": items, "catalogue": catalogue_n, "found": found, "strict": strict, "lenient": lenient, "nStrict": chapman(strict), "nLenient": chapman(lenient)}


def holdings():
    write_csv("court_library_holdings.csv", ["year", "scrolls", "kind", "what"], [[y, v if v else "", k, zh] for y, v, k, zh, _ in facts.HOLDINGS])
    return [[y, v, k, zh, en] for y, v, k, zh, en in facts.HOLDINGS]


def halves(k, h, s_rows, w, v):
    """Every material turned into years to lose half, supposing an even rate over the period: an order of magnitude only."""
    half = lambda share, years: round(years * math.log(2) / -math.log(share))
    union = next(r for r in k if r["key"] == "union")
    bie = next(c for c in s_rows["cats"] if c["zh"] == "别集")
    full = sum(f == "kept" for *_, f, _, _ in facts.SIKU) + 0.5 * sum(f == "part" for *_, f, _, _ in facts.SIKU)
    wei = w["weibull"]
    rows = [
        ["web", "网页（皮尤逐年样本，外推）", "Web pages (Pew, extrapolated)", round(w["exp"]["tau"] * math.log(2)), round(wei["tau"] * math.log(2) ** (1 / wei["k"])), "web"],
        ["data", "形态测量论文的原始数据", "Raw data, morphometric papers", round(v["half"]), None, "web"],
        ["film", "美国无声长片（约 90 年）", "US silent features (about 90 years)", half(1 - 7608 / 10919, 90), None, "web"],
        ["yongle", "《永乐大典》册（1567 年至今）", "Yongle encyclopedia volumes (since 1567)", half(facts.YONGLE["now"] / facts.YONGLE["volumes"], 2026 - 1567), None, "old"],
        ["bie", "个人文集（梁至唐初）", "Individual collections (Liang to early Tang)", half(bie["stated"][0] / bie["stated"][1], 130), None, "old"],
        ["docs", "中世纪叙事抄本（约 600 年）", "Medieval narrative manuscripts (about 600 years)", half(union["docs"], 600), None, "old"],
        ["han1", "《汉志》书目（公元前 6 年至 656 年）", "Han titles, to 656", half(h["rates"]["s1"], h["rates"]["t1"]), None, "old"],
        ["siku", "《四库》抄本（1787 年至今）", "Four Treasuries sets (since 1787)", half(full / 7, 2026 - 1787), None, "old"],
        ["works", "中世纪叙事作品（约 600 年）", "Medieval narrative works (about 600 years)", half(union["works"], 600), None, "old"],
        ["han2", "《汉志》书目（656 年至今）", "Han titles, 656 to today", half(h["rates"]["s2"], h["rates"]["t2"]), None, "old"],
    ]
    write_csv("half_lives.csv", ["material", "years_to_lose_half", "upper_if_given"], [[r[2], r[3], r[4] or ""] for r in rows])
    return rows


def replaced(raw, h, s_rows):
    """Han titles on divination and medicine that have a namesake among the Sui books of the same arts."""
    fields = {"天文", "暦數", "五行", "醫方"}
    names = [m.group(1) for e in suizhi.entries(raw)[0] if e["sec"] in fields and (m := re.search(r"《([^》]*)》", e["text"]))]
    han_titles = [r for r in hanzhi.rows(raw)[0] if r["lue"] in ("術數略", "方技略")]
    matched = [r["title"] for r in han_titles if len(r["title"]) > 1 and any(x.startswith(r["title"]) and len(x) - len(r["title"]) <= 2 for x in names)]
    stated = sum(c["stated"][0] if c["stated"] else 0 for c in s_rows["cats"] if c["zh"] in ("天文", "历数", "五行", "医方"))
    return {"han": len(han_titles), "matched": len(matched), "which": matched, "stated": stated or 97 + 100 + 272 + 256}


def small_world(copies, loss=0.35, fire=200, halls=4, recopy=0.0, runs=200):
    """The page's small world (scripts/lost/figures.ts, `history`): share of 200 books left after a thousand years."""
    import random

    rng, left_total = random.Random(5), 0
    for _ in range(runs):
        books = [[rng.randrange(halls) for _ in range(copies)] for _ in range(200)]
        for year in range(100, 1001, 100):
            burnt = rng.randrange(halls) if year % fire == 0 else -1
            after = []
            for held in books:
                kept = [h for h in held if rng.random() > loss and h != burnt]
                if kept and rng.random() < recopy:
                    kept += [rng.randrange(halls) for _ in range(max(0, copies - len(kept)))]
                after.append(kept)
            books = after
        left_total += sum(bool(b) for b in books) / 200
    return r3(left_total / runs)


def main():
    raw = Path(sys.argv[1]).resolve()
    OUT_CSV.mkdir(parents=True, exist_ok=True)
    rows, curves, abundance, sens = kestemont(raw)
    h = han(raw)
    s_rows, web_fit, vine = sui(raw), web(), vines(raw)
    s_rows["fields"] = replaced(raw, h, s_rows)
    sim = {"none": small_world(6), "some": small_world(6, recopy=0.3), "most": small_world(6, recopy=0.8), "many": small_world(30)}
    data = {"sim": sim, "gushi": gushi(h["rows"]), "english": abroad(raw), "kestemont": rows, "sensitivity": sens, "subsample": curves, "abundance": abundance, "han": h, "sui": s_rows, "vines": vine, "web": web_fit, "films": films(), "halves": halves(rows, h, s_rows, web_fit, vine),
            "tombs": tombs(h["total"]["n"]), "holdings": holdings(), "siku": [dict(zip(("zh", "en", "at", "atEn", "fate", "note", "noteEn"), s)) for s in facts.SIKU], "yongle": facts.YONGLE}
    OUT_JSON.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(json.dumps({k: data[k] for k in ("kestemont",)}, ensure_ascii=False)[:600])
    print(h["total"], h["rates"], data["sui"]["entries"], data["sui"]["lost"], {k: data["vines"][k] for k in ("or", "lo", "hi", "half", "n")}, data["web"]["exp"], data["web"]["weibull"], data["tombs"]["nStrict"], data["tombs"]["nLenient"], data["tombs"]["strict"], data["tombs"]["lenient"], data["tombs"]["found"])
    print([(r["key"], r["works"], r["even"], r["perWork"]) for r in data["kestemont"]])
    print(OUT_JSON.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
