"""Every number of the study 寒门出贵子吗 (examination-mobility) that comes from the China Biographical
Database, recounted from the SQLite release named below.

Usage: python -I tools/keju/build.py <cbdb.sqlite3>

Writes src/data/studies/examination-mobility-data.json and the files under
public/data/research/examination-mobility/. Standard library only.

CBDB's data licensing terms of 20 August 2026 keep CC BY-NC-SA 4.0 for what had been published by the
standalone release of 2 June 2026. Every row read here is therefore limited to those entered before that
date (c_created_date < 2026-06-02), whichever release is on disk; rows without a date are the database's
oldest and are kept. Persons are further limited to the standalone release's volume (c_personid <= 693473,
the cut the SQLite project's latest.json records for its trimmed build of 649,533 persons).
"""
import collections
import csv
import json
import math
import random
import re
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/data/research/examination-mobility"
DATA = ROOT / "src/data/studies/examination-mobility-data.json"

# ───────── what counts as a credential ─────────
# Honorary ranks and titles that record no post held: village elders' caps, contributor's honours and the like.
HONOR = re.compile(r"^(壽官|義官|賜冠帶|冠帶|義民|鄉飲|鄉賢|鄉大賓|鄉耆|耆|省祭官|省察官|儒官|孝子|入名宦祠|名宦鄉賢|恩榮官|郡賓|晉帶|納粟|.*鄉飲賔|吏員|司吏|承差|知印|戶部書算|禮生)")
# Prestige titles (散官, 勳) are often conferred on a father because of a son's rank.
PRESTIGE = re.compile(r"(大夫|太夫|郎$|散官$|資治尹|贊治尹|資治少尹|正治卿|正治上卿|柱國|將軍$|校尉$)")
REAL_POSTS_ENDING_IN_LANG = ("侍郎", "郎中", "員外郎", "給事中", "中郎")
ROSTER = re.compile(r"登科錄|序齒錄|同年總錄")
# Clerks and subofficials. They are counted with the honorary titles above, but Ho Ping-ti (Ladder, pp. 40-41) puts them
# in the official class, so the count by Ho's boundary needs them told apart.
SUBOFFICIAL = re.compile(r"^(吏員|司吏|承差|知印|戶部書算|省祭官|省察官)")


def office_class(o):
    if o in ("郎中", "員外郎", "侍郎", "左侍郎", "右侍郎", "部右侍郎"):
        return "office"
    if (o.startswith("冠帶") and o != "冠帶官") or HONOR.match(o):
        return "honor"
    if PRESTIGE.search(o) and not o.endswith(REAL_POSTS_ENDING_IN_LANG):
        return "honor"
    return "office"


def degree_class(name):
    """office, deg (進士 舉人 貢 監), sheng (生員 and the like) or None"""
    if not name or "武舉" in name:
        return None
    if any(x in name for x in ("進士", "鄉貢舉人", "貢士", "孝廉", "貢生", "監生", "太學")):
        return "deg"
    if any(x in name for x in ("生員", "庠生", "廩生", "增廣", "附學", "附生", "府學生", "童")):
        return "sheng"
    return None


# ───────── the database ─────────
def load(path):
    db = sqlite3.connect(f"file:{Path(path).as_posix()}?mode=ro", uri=True)
    q = lambda s: db.execute(s).fetchall()
    # only what was in the database before the standalone release (see the module's note)
    old = lambda t: f"(substr(ifnull({t}.c_created_date, ''), 1, 10) < '{STANDALONE}')"
    D = {}
    D["kincode"] = dict(q("select c_kincode, c_kinrel from KINSHIP_CODES"))
    D["title"] = dict(q("select c_textid, c_title_chn from TEXT_CODES"))
    D["person"] = {r[0]: r[1:] for r in q(f"select c_personid, c_name_chn, c_dy, c_household_status_code, c_index_addr_id from BIOG_MAIN b where {old('b')} and b.c_personid <= {STANDALONE_MAX_ID}")}
    D["kin"] = collections.defaultdict(list)
    for p, k, c, s in q(f"select c_personid, c_kin_id, c_kin_code, c_source from KIN_DATA k where {old('k')}"):
        D["kin"][p].append((k, D["kincode"].get(c, ""), s))
    D["entry"] = collections.defaultdict(list)
    for p, c, rank, year, age, src in q(f"select c_personid, c_entry_code, c_exam_rank, c_year, c_age, c_source from ENTRY_DATA e where {old('e')}"):
        D["entry"][p].append((c, rank, year, age, src))
    names = dict(q("select c_entry_code, c_entry_desc_chn from ENTRY_CODES"))
    D["entryname"] = names
    D["office"] = collections.defaultdict(list)
    for p, o, src in q(f"select p.c_personid, o.c_office_chn, p.c_source from POSTED_TO_OFFICE_DATA p join OFFICE_CODES o using(c_office_id) where {old('p')}"):
        D["office"][p].append((o, src))
    D["hh"] = dict(q("select c_household_status_code, c_household_status_desc_chn from HOUSEHOLD_STATUS_CODES"))
    D["addr"] = dict(q("select c_addr_id, c_name_chn from ADDR_CODES"))
    D["belongs"] = collections.defaultdict(list)
    for a, b, fy, ly in q("select c_addr_id, c_belongs_to, c_firstyear, c_lastyear from ADDR_BELONGS_DATA"):
        D["belongs"][a].append((b, fy, ly))
    return D


def chain(D, a, year, depth=0):
    """the places above an address, as they stood in a given year"""
    out = [D["addr"].get(a, "?")]
    cand = [x for x in D["belongs"].get(a, []) if (x[1] or -9999) <= year <= (x[2] or 9999)] or D["belongs"].get(a, [])
    if cand and depth < 7:
        out += chain(D, cand[0][0], year, depth + 1)
    return out


JINSHI = 36
STANDALONE = "2026-06-02"
STANDALONE_MAX_ID = 693473
GENS = ("F", "FF", "FFF")


def family(D, p, src):
    """what each generation and the brothers held, as the roster itself records it"""
    out = {}
    for k, r, s in D["kin"].get(p, []):
        if s != src:
            continue
        g = "B" if r in ("B+", "B-") else r if r in GENS else None
        if not g:
            continue
        rec = out.setdefault(g, {"cats": set(), "people": []})
        posts = [o for o, osrc in D["office"].get(k, []) if osrc == src]
        degs = [D["entryname"].get(e[0]) for e in D["entry"].get(k, []) if e[4] == src]
        for o in posts:
            rec["cats"].add(office_class(o))
        for d in degs:
            c = degree_class(d)
            if c:
                rec["cats"].add(c)
        rec["people"].append({"name": D["person"].get(k, (None,))[0], "posts": posts, "degrees": [d for d in degs if d]})
    return out


def humble(f, combo):
    """combo bits: 1 three generations (else the father only), 2 degrees, 4 shengyuan, 8 honorary titles, 16 brothers"""
    gens = list(GENS) if combo & 1 else ["F"]
    if combo & 16:
        gens.append("B")
    count = {"office"} | ({"deg"} if combo & 2 else set()) | ({"sheng"} if combo & 4 else set()) | ({"honor"} if combo & 8 else set())
    return not any(f.get(g, {}).get("cats", set()) & count for g in gens)


def official_by_ho(f):
    """Ho's official class over three generations: officials, subofficials, jinshi, juren, gongsheng and jiansheng;
    shengyuan and honorary titles leave a family a commoner one"""
    return any(f.get(g, {}).get("cats", set()) & {"office", "deg"}
               or any(SUBOFFICIAL.match(o) for q in f.get(g, {}).get("people", []) for o in q["posts"]) for g in GENS)


BASE = 1  # three generations, posts only
COMBOS = range(32)

COMPOUND = ("歐陽 司馬 上官 皇甫 諸葛 公孫 令狐 夏侯 端木 司徒 獨孤 長孫 宇文 尉遲 東方 西門 南宮 鍾離 軒轅 鮮于 左丘 赫連 呼延 申屠 慕容 司空 太史").split()


def surname(n):
    return n[:2] if n[:2] in COMPOUND else n[:1]


def pct(a, b, nd=1):
    return round(100 * a / b, nd) if b else None


def median(v):
    v = sorted(v)
    return v[len(v) // 2] if v else None


# ───────── the Ming examinations ─────────
def rosters(D):
    byr = collections.defaultdict(set)
    for p, es in D["entry"].items():
        for c, rank, year, age, src in es:
            if c == JINSHI and D["title"].get(src) and ROSTER.search(D["title"][src]) and D["person"].get(p, (None, None))[1] == 19:
                byr[src].add(p)
    out = []
    for src, people in byr.items():
        if len(people) < 50:
            continue
        year = collections.Counter(y for p in people for c, r, y, a, s in D["entry"][p] if s == src and c == JINSHI).most_common(1)[0][0]
        out.append((year, src, sorted(people)))
    return sorted(out)


def ming_first(D):
    """every Ming jinshi in the database with the year of the degree"""
    first = {}
    for p, es in D["entry"].items():
        ys = [y for c, r, y, a, s in es if c == JINSHI and 1368 <= (y or 0) <= 1644]
        if ys and D["person"].get(p, (None, None))[1] == 19:
            first[p] = min(ys)
    return first


# the provinces on each of the three rolls, after 明史 卷70
MING_ROLL = {"京師": "n", "北直隸": "n", "山東": "n", "山西": "n", "河南": "n", "陝西": "n", "陜西": "n", "遼東": "n", "大寧": "n", "大同": "n",
             "南京": "s", "浙江": "s", "江西": "s", "福建": "s", "湖廣": "s", "廣東": "s", "四川": "c", "廣西": "c", "雲南": "c", "貴州": "c"}
CENTRAL_IN_NANZHILI = ("鳳陽府", "廬州府", "滁州", "徐州", "和州")
NORTH_GUARDS = "涿鹿 永平 山海 大同 薊州 真定 興州 撫寧 燕山 永清 彭城 天津 潼關 保定 錦衣 太醫院 金吾 武驤 武功 府軍前 旗手 騰驤 羽林 昌平 甘州 太原 朔州".split()
SOUTH_GUARDS = ("蘇州衛", "鎮海衛", "太倉", "揚州", "南京", "杭州")


def roll_of(D, a, year):
    names = chain(D, a, year)
    if any(c in names for c in CENTRAL_IN_NANZHILI):
        return "c"
    for n in names:
        m = re.match(r"(.+?)(行?都指揮使司|布政司|布政使司|都衛)$", n)
        if m and m.group(1).rstrip("行") in MING_ROLL:
            return MING_ROLL[m.group(1).rstrip("行")]
    if "中都留守司" in names:
        return "s"
    if "京師" in names:
        return "n"
    if "南京" in names or "應天府" in names or "諸南京留守軍衛、所、監、院" in names:
        return "s"
    if any(x in names[0] for x in SOUTH_GUARDS):
        return "s"
    if any(x in names[0] for x in NORTH_GUARDS) or "諸北京留守軍衛、千戶所、院" in names or "親軍指揮使司" in names:
        return "n"
    return "c" if names[0] == "成都都衛" else None


def regions(D, first):
    reg = {p: roll_of(D, D["person"][p][3], y) if D["person"][p][3] else None for p, y in first.items()}
    # where a chain stops short of a province, its prefecture's usual roll
    pref = collections.defaultdict(collections.Counter)
    for p, y in first.items():
        if reg[p]:
            for n in chain(D, D["person"][p][3], y)[:3]:
                if n.endswith("府"):
                    pref[n][reg[p]] += 1
    for p, y in first.items():
        if reg[p] is None and D["person"][p][3]:
            for n in chain(D, D["person"][p][3], y):
                if n in pref:
                    reg[p] = pref[n].most_common(1)[0][0]
                    break
    years = collections.defaultdict(collections.Counter)
    for p, y in first.items():
        years[y][reg[p]] += 1
    rows = []
    for y in sorted(years):
        c = years[y]
        known = c["s"] + c["n"] + c["c"]
        if sum(c.values()) < 40:
            continue
        rows.append({"year": y, "n": sum(c.values()), "known": known, "s": pct(c["s"], known), "n_": pct(c["n"], known), "c": pct(c["c"], known)})
    return rows


# 洪武二十六年 mouths by province (明史 卷40—46), summed onto the three rolls. 南直隸 is split by prefecture.
POP1393 = {
    "s": {"應天": 1193620, "淮安": 632541, "揚州": 736165, "蘇州": 2355030, "松江": 1219937, "常州": 775513, "鎮江": 522383, "安慶": 422804, "太平": 259937,
          "池州": 198574, "寧國": 532259, "徽州": 592364, "廣德": 247979, "浙江": 10487567, "江西": 8982482, "湖廣": 4702660, "福建": 3916806, "廣東": 3007932},
    "n": {"北平": 1926595, "山東": 5255876, "山西": 4072127, "河南": 1912542, "陝西": 2316569},
    "c": {"鳳陽": 427303, "廬州": 367200, "徐州": 180821, "滁州": 24797, "和州": 66711, "四川": 1466778, "廣西": 1482671, "雲南": 259270},
}


def qing(D):
    first = {}
    for p, es in D["entry"].items():
        ys = [y for c, r, y, a, s in es if c == JINSHI and 1645 <= (y or 0) <= 1905]
        if ys and D["person"].get(p, (None, None))[1] == 20:
            first[p] = min(ys)
    prov = {}
    for p, y in first.items():
        ch = chain(D, D["person"][p][3], y)
        v = None
        if "清朝" in ch:
            i = ch.index("清朝")
            v = ch[i - 1] if i > 0 else None
        if v and not (v.endswith("省") or v == "八旗"):
            v = None
        prov[p] = v.rstrip("省") if v else None
    periods = [(1646, 1711), (1712, 1760), (1761, 1820), (1821, 1874), (1875, 1904)]  # the provinces get quotas in 1712
    counts = []
    for a, b in periods:
        c = collections.Counter(prov[p] for p, y in first.items() if a <= y <= b and prov[p])
        counts.append(c)
    names = [n for n, _ in sum(counts, collections.Counter()).most_common() if n]
    rows = [{"name": n, "shares": [pct(c[n], sum(c.values())) for c in counts]} for n in names if sum(c[n] for c in counts) >= 50]
    rows.sort(key=lambda r: -r["shares"][0])
    return {"periods": periods, "totals": [sum(c.values()) for c in counts], "provinces": rows,
            "n": len(first), "unplaced": sum(v is None for v in prov.values())}


def song(D):
    out = {}
    for src, year in ((2506, 1148), (9426, 1256)):
        js = [p for p, es in D["entry"].items() if any(c == JINSHI and s == src for c, r, y, a, s in es)]
        has3 = off3 = 0
        for p in js:
            anc = [(r, k) for k, r, s in D["kin"].get(p, []) if r in GENS]
            has3 += any(r == "FFF" for r, k in anc)
            off3 += any(D["office"].get(k) for r, k in anc)
        out[str(year)] = {"n": len(js), "recorded_fff": has3, "no_office": len(js) - off3, "share": pct(len(js) - off3, len(js))}
    return out


# ───────── what a sceptic would ask ─────────
def breakdowns(D, exams_raw, first):
    """by household and by roll; how the rosters' habits of recording change; how much of all graduates they cover"""
    ex = [(y, s, ps) for y, s, ps in exams_raw if 1430 <= y <= 1610]
    hh, roll = collections.defaultdict(lambda: [0, 0]), collections.defaultdict(lambda: [0, 0])
    spans = [(1430, 1466), (1469, 1517), (1521, 1583), (1586, 1610)]
    rec = [collections.Counter() for _ in spans]
    for year, src, ps in ex:
        r_ = rec[next(i for i, (a, b) in enumerate(spans) if a <= year <= b)]
        for p in ps:
            f = family(D, p, src)
            h = humble(f, BASE)
            for key, table in ((D["hh"].get(D["person"][p][2]) or "未詳", hh),):
                table[key][0] += 1
                table[key][1] += h
            a = D["person"][p][3]
            where = roll_of(D, a, first[p]) if a and p in first else None
            if where:
                for k in (where, where + ("-early" if year < 1500 else "-late")):
                    roll[k][0] += 1
                    roll[k][1] += h
            r_["n"] += 1
            for g in GENS:
                for person in f.get(g, {}).get("people", []):
                    r_["anc"] += 1
                    r_["honor"] += any(office_class(o) == "honor" for o in person["posts"])
                    r_["sheng"] += any(degree_class(d) == "sheng" for d in person["degrees"])
            for person in f.get("B", {}).get("people", []):
                r_["bro"] += 1
                r_["bro_any"] += bool(person["posts"] or person["degrees"])
    covered = {p for y, s, ps in ex for p in ps if p in first}
    everyone = {p for p, y in first.items() if 1430 <= y <= 1610}

    def mix(ids):
        c = collections.Counter()
        for p in ids:
            a = D["person"][p][3]
            where = roll_of(D, a, first[p]) if a else None
            if where:
                c[where] += 1
        n = sum(c.values())
        return {k: pct(c[k], n) for k in ("s", "n", "c")}

    per_exam = collections.Counter(first.values())
    qing_first = {}
    for p, es in D["entry"].items():
        ys = [y for c, r, y, a, s in es if c == JINSHI and 1645 <= (y or 0) <= 1905]
        if ys and D["person"].get(p, (None, None))[1] == 20:
            qing_first[p] = min(ys)
    per_exam.update(collections.Counter(qing_first.values()))
    means = []
    for a, b in ((1371, 1449), (1450, 1643), (1646, 1799), (1800, 1904)):
        v = [n for y, n in per_exam.items() if a <= y <= b and n >= 40]
        means.append({"from": a, "to": b, "exams": len(v), "mean": round(sum(v) / len(v)), "min": min(v), "max": max(v)})

    # one family followed through the database: 孫燧 of Yuyao, jinshi of 1493
    root = 67889
    desc = []
    for k, r, s in D["kin"].get(root, []):
        if r.startswith("S") or r.startswith("G+"):
            ys = sorted({y for c, rank, y, a, src in D["entry"].get(k, []) if c == JINSHI and y})
            if ys:
                gen = {"S": 1, "SS": 2, "SSS": 3}.get(r.rstrip("1"), None) or int(r.split("+")[1])
                desc.append({"name": D["person"][k][0], "year": ys[0], "gen": gen})
    return {
        "household": sorted(([k, n, pct(h, n)] for k, (n, h) in hh.items() if n >= 100), key=lambda x: -x[1]),
        "rollHumble": {k: [n, pct(h, n)] for k, (n, h) in roll.items()},
        "recording": [{"from": a, "to": b, "jinshi": c["n"], "honor": pct(c["honor"], c["anc"]), "sheng": pct(c["sheng"], c["anc"]),
                       "brothers": round(c["bro"] / c["n"], 1), "brothersWith": pct(c["bro_any"], c["bro"])} for (a, b), c in zip(spans, rec)],
        "coverage": {"all": len(everyone), "covered": len(covered & everyone), "share": pct(len(covered & everyone), len(everyone)),
                     "in": mix(covered & everyone), "out": mix(everyone - covered)},
        "perExam": means,
        "sun": sorted(desc, key=lambda d: d["year"]),
    }


def build(path):
    D = load(path)
    exams_raw = rosters(D)
    first = ming_first(D)
    exams, people = [], []
    pooled, pooled_n, by_ho = collections.Counter(), 0, 0
    ages, jia = collections.defaultdict(list), collections.defaultdict(collections.Counter)
    hh = collections.Counter()
    for year, src, ps in exams_raw:
        fam = {p: family(D, p, src) for p in ps}
        n = len(ps)
        count = {c: sum(humble(fam[p], c) for p in ps) for c in COMBOS}
        exams.append({"year": year, "title": D["title"][src], "n": n,
                      "hasF": pct(sum("F" in fam[p] for p in ps), n, 0), "hasFFF": pct(sum("FFF" in fam[p] for p in ps), n, 0),
                      "share": [pct(count[c], n) for c in COMBOS]})
        if 1430 <= year <= 1610:
            pooled.update(count)
            pooled_n += n
            by_ho += sum(official_by_ho(fam[p]) for p in ps)
            for p in ps:
                g = "humble" if humble(fam[p], BASE) else "office"
                hh[D["hh"].get(D["person"][p][2]) or "未詳"] += 1
                for c, rank, y, a, s in D["entry"][p]:
                    if c == JINSHI and s == src:
                        if a and 15 < a < 80:
                            ages[g].append(a)
                        m = re.match(r"第([一二三])甲", rank or "")
                        if m:
                            jia[g][" 一二三".index(m.group(1))] += 1
        for p in ps:
            people.append((year, src, p, fam[p]))

    # the stock of families: every jinshi of the three generations before
    by_year = collections.Counter(first.values())
    stock = []
    for e in exams:
        if not 1430 <= e["year"] <= 1610:
            continue
        s90 = sum(v for y, v in by_year.items() if e["year"] - 90 <= y < e["year"])
        h = e["share"][BASE] / 100
        stock.append({"year": e["year"], "n": e["n"], "humble": e["share"][BASE], "stock": s90, "odds": (1 - h) / h})
    k = math.exp(sum(math.log(r["odds"] / r["stock"]) for r in stock) / len(stock))
    for r in stock:
        r.pop("odds")
        r["model"] = round(100 / (1 + k * r["stock"]), 1)
    rmse = math.sqrt(sum((r["humble"] - r["model"]) ** 2 for r in stock) / len(stock))
    # what the fall itself asks for: the factor by which the odds of an official family among jinshi rose
    early = [r for r in stock if r["year"] <= 1466]
    late = [r for r in stock if 1520 <= r["year"] <= 1583]
    wavg = lambda rs, key: sum(r[key] * r["n"] for r in rs) / sum(r["n"] for r in rs)
    he, hl = wavg(early, "humble") / 100, wavg(late, "humble") / 100
    drop = {"early": round(100 * he, 1), "late": round(100 * hl, 1), "factor": round(((1 - hl) / hl) / ((1 - he) / he), 2),
            "stock": round(wavg(late, "stock") / wavg(early, "stock"), 2)}

    # the same surname in the same county within ninety years, against chance
    prov = {}
    for p, y in first.items():
        ch = chain(D, D["person"][p][3], y)
        prov[p] = next((n for i, n in enumerate(ch[:-1]) if ch[i + 1] == "明朝"), None)
    county = collections.defaultdict(list)
    names_in = collections.defaultdict(collections.Counter)
    for p, y in first.items():
        a, name = D["person"][p][3], D["person"][p][0]
        if a and name:
            county[a].append((y, surname(name), p))
            names_in[prov[p]][surname(name)] += 1
    lin = collections.defaultdict(lambda: [0, 0, 0.0])
    for year, src, p, f in people:
        if not 1430 <= year <= 1610 or p not in first or not prov.get(p) or not D["person"][p][3]:
            continue
        s = surname(D["person"][p][0])
        prior = [x for x in county[D["person"][p][3]] if year - 90 <= x[0] < year and x[2] != p]
        total = sum(names_in[prov[p]].values())
        share = (names_in[prov[p]][s] - 1) / max(1, total - 1)
        obs = any(x[1] == s for x in prior)
        exp = 1 - (1 - share) ** len(prior)
        for g in ("humble" if humble(f, BASE) else "office", "all"):
            r = lin[g]
            r[0] += 1
            r[1] += obs
            r[2] += exp
    lineage = {g: {"n": n, "observed": pct(o, n), "chance": pct(e, n)} for g, (n, o, e) in lin.items()}

    # a few hundred jinshi to draw by hand
    rng = random.Random(1430)
    sample = []
    by_exam = collections.defaultdict(list)
    for year, src, p, f in people:
        if 1430 <= year <= 1610 and "F" in f and "FFF" in f:
            if not any(ch in str(x) for x in [D["person"][p][0], *[k["name"] for g in f.values() for k in g["people"]]] for ch in "?？□�"):
                by_exam[year].append((src, p, f))
    for year in sorted(by_exam):
        for src, p, f in rng.sample(by_exam[year], min(8, len(by_exam[year]))):
            name, dy, hhc, addr = D["person"][p]
            ch = chain(D, addr, year) if addr else []
            entry = next((e for e in D["entry"][p] if e[0] == JINSHI and e[4] == src), None)
            top = next((n for i, n in enumerate(ch[:-1]) if ch[i + 1] == "明朝"), "")
            row = {"y": year, "name": name, "rank": entry[1] if entry else None, "age": entry[3] if entry and entry[3] else None,
                   "county": ch[0] if ch else "", "prov": top, "hh": D["hh"].get(hhc) or "",
                   "kin": {g: [[x["name"], x["posts"][:3], x["degrees"][:2]] for x in f.get(g, {}).get("people", [])][:1] for g in GENS},
                   "bro": [len(f.get("B", {}).get("people", [])), sum(bool(x["posts"] or x["degrees"]) for x in f.get("B", {}).get("people", []))],
                   "mask": sum(1 << c for c in COMBOS if humble(f, c))}
            sample.append(row)

    more = breakdowns(D, exams_raw, first)

    out = {
        "release": Path(path).name,
        "enteredBefore": STANDALONE,
        "releaseDate": re.search(r"\d{8}", Path(path).name).group(0),
        "rosters": sum(1430 <= e["year"] <= 1610 for e in exams),
        "jinshi": pooled_n,
        "allRosters": len(exams),
        "allJinshi": sum(e["n"] for e in exams),
        "exams": exams,
        "pooled": [pct(pooled[c], pooled_n) for c in COMBOS],
        "ho": pct(pooled_n - by_ho, pooled_n),
        "stock": {"k": k, "rmse": round(rmse, 1), "rows": stock, "drop": drop},
        "lineage": lineage,
        "age": {g: {"n": len(v), "median": median(v), "mean": round(sum(v) / len(v), 1)} for g, v in ages.items()},
        "jia": {g: {str(i): pct(c[i], sum(c.values())) for i in (1, 2, 3)} for g, c in jia.items()},
        "households": hh.most_common(8),
        "regions": regions(D, first),
        "mingAll": len(first),
        "pop1393": {g: sum(v.values()) for g, v in POP1393.items()},
        "qing": qing(D),
        "song": song(D),
        "sampleN": len(sample),
        **more,
    }
    DATA.parent.mkdir(parents=True, exist_ok=True)
    DATA.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "sample.json").write_text(json.dumps(sample, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

    def table(name, head, rows):
        with open(OUT / name, "w", encoding="utf-8-sig", newline="") as f:
            w = csv.writer(f, lineterminator="\n")
            w.writerow(head)
            w.writerows(rows)

    def label(c):
        return "_".join(["three_generations" if c & 1 else "father_only"] + [s for b, s in ((2, "degrees"), (4, "shengyuan"), (8, "honours"), (16, "brothers")) if c & b])

    table("humble_share_by_exam.csv", ["year", "roster", "jinshi", "definition", "share_without_credential_pct"],
          [[e["year"], e["title"], e["n"], label(c), e["share"][c]] for e in exams for c in COMBOS])
    table("family_stock_model.csv", ["year", "jinshi", "humble_pct", "jinshi_of_previous_90_years", "model_pct"],
          [[r["year"], r["n"], r["humble"], r["stock"], r["model"]] for r in stock])
    table("ming_rolls_by_exam.csv", ["year", "jinshi", "placed", "south_pct", "north_pct", "central_pct"],
          [[r["year"], r["n"], r["known"], r["s"], r["n_"], r["c"]] for r in out["regions"]])
    q = out["qing"]
    table("qing_provinces.csv", ["province", *[f"{a}-{b}_pct" for a, b in q["periods"]]], [[r["name"], *r["shares"]] for r in q["provinces"]])
    table("population_1393.csv", ["roll", "area", "mouths"], [[g, a, v] for g, rows in POP1393.items() for a, v in rows.items()])
    print("exams", len(exams), "jinshi 1430-1610", pooled_n, "sample", len(sample), "k", k, "rmse", rmse)
    print("pooled base", out["pooled"][BASE], "lineage", lineage, "pop", out["pop1393"])


if __name__ == "__main__":
    build(sys.argv[1])
