"""Write src/data/studies/thinning-money-data.json: every number the study's pages and CSV files use.

usage: python -I tools/thin/build.py <data_dir> <cache_dir> <work_dir> <out.json>
  data_dir   the downloads named in debt.py
  cache_dir  what cache.py wrote
  work_dir   debt.json (from debt.py) and yuan.json (from yuan.py)

Two kinds of number are in here and they are kept apart. Those under "sources" keys were typed in by hand from a
named page or table; each carries its `src`. Everything else is computed below from the downloaded files.
"""
import json
import statistics as st
import sys
from datetime import date
from pathlib import Path

import openpyxl

# run with python -I, which leaves the script's folder off the path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from chang import CAP, FINANCE, GOLD, NOTES, SHANGHAI  # noqa: E402

data, cache, work, out = (Path(a) for a in sys.argv[1:5])
J = json.loads((cache / "jst.json").read_text())
P = {(r["iso"], r["year"]): r for r in J}
debt = json.loads((work / "debt.json").read_text(encoding="utf-8"))
yuan = json.loads((work / "yuan.json").read_text())


def imf(name, key):
    return json.loads((data / name).read_text(encoding="utf-8"))["values"][key]


def r1(x, n=1):
    return None if x is None else round(x, n)


# ── Rome: silver in the denarius, per cent. y = middle of the span measured ────────────────────────
# study: BP = Butcher & Ponting drilled cores (ICP-AES); C = Cope, gravimetric; G = Guey, wet chemistry;
# GP = Gitler & Ponting; W = Walker, XRF on the surface. BP, C, G, GP and W are all read from Langmuir (2018),
# Tables 1-5; the two late points from Haklai-Rotenberg (2011) pp. 8 and 18.
ROMAN = [
    (-10, "BP", 98.6, 10, "奥古斯都", "Augustus"), (25, "BP", 98.8, 18, "提比略", "Tiberius"),
    (39, "BP", 98.8, 2, "卡利古拉", "Caligula"), (48, "BP", 99.0, 6, "克劳狄", "Claudius"),
    (59, "BP", 97.6, 7, "尼禄改制前", "Nero, before the reform"), (66, "BP", 82.2, 31, "尼禄改制后", "Nero, after the reform"),
    (69, "BP", 87.1, 3, "奥托", "Otho"), (72, "C", 94.9, 2, "70—74 年", "70–74"), (77, "C", 86.1, 2, "75—78 年", "75–78"),
    (107, "C", 90.8, 1, "103—111 年", "103–111"), (115, "C", 81.4, 3, "112—117 年", "112–117"),
    (135, "C", 88.4, 3, "132—138 年", "132–138"), (146, "C", 78.8, 3, "141—151 年", "141–151"),
    (161, "C", 68.4, 1, "161 年", "161"), (178, "G", 75.8, 10, "176—179 年", "176–179"), (184, "G", 73.8, 2, "183—184 年", "183–184"),
    (188, "G", 73.7, 4, "187—189 年", "187–189"), (192, "G", 66.0, 8, "192 年", "192"), (193, "G", 72.0, 6, "193 年", "193"),
    (195, "G", 50.7, 9, "194—196 年", "194–196"), (197, "G", 46.9, 13, "196—198 年", "196–198"),
    (196, "GP", 49.0, 32, "193—198 年", "193–198"), (202, "G", 47.0, 12, "200—205 年", "200–205"),
    (204, "GP", 44.9, 35, "198—211 年", "198–211"), (211, "G", 46.7, 6, "208—213 年", "208–213"),
    (214, "GP", 46.2, 1, "211—217 年", "211–217"), (236, "C", 22.8, 1, "235—236 年", "235–236"),
    (266, "H", 2.5, None, "伽利埃努斯末年", "late in Gallienus' reign"), (275, "H", 4.8, None, "奥勒良改革后", "after Aurelian's reform"),
]
# The same spans measured on the surface (Walker, XRF) and in the metal (drilled or dissolved)
SURFACE = [
    dict(y=-10, zh="奥古斯都", en="Augustus", surface=97.8, core=98.6, n_s=25, n_c=10, core_study="BP"),
    dict(y=66, zh="尼禄改制后", en="Nero, after the reform", surface=93.5, core=82.2, n_s=24, n_c=31, core_study="BP"),
    dict(y=196, zh="塞维鲁初年", en="Severus, 193–198", surface=66.1, core=49.0, n_s=136, n_c=32, core_study="GP"),
    dict(y=236, zh="235—236 年", en="235–236", surface=49.5, core=22.8, n_s=30, n_c=1, core_study="C"),
]
# Wheat in Roman Egypt, drachmas per artaba: Harper (2016), text and footnote 25
WHEAT = [
    dict(a=30, b=165, mean=8.1, lo=5, hi=12, n=None),
    dict(a=166, b=249, mean=17.2, lo=12, hi=24, n=None),
    dict(a=250, b=274, mean=16.6, lo=12, hi=24, n=13),
    dict(a=275, b=290, mean=240, lo=None, hi=None, n=1, doubtful=True),
]
# every price plotted in Harper (2016), Figure 2 (p. 816), read from the vector marks of the journal PDF:
# (year AD, drachmas an artaba). They give back the three period means and counts above (10, 10 and 13).
WHEAT_POINTS = [(44.9, 6.8), (46, 8.73), (46.4, 6), (78.5, 10.72), (100, 5), (115, 7), (124, 9), (127.9, 12), (138.4, 5.6), (159.9, 10),
                (187.4, 12), (187.4, 18), (187.4, 20), (191.9, 18.7), (216, 16.4), (216.4, 16), (216.4, 20), (217.5, 14.6), (234, 12), (248.9, 24),
                (250, 20), (251, 20), (251.9, 24), (253, 16), (254, 12), (254.9, 16), (257, 12), (257.5, 16), (259, 16), (260, 12), (260, 16),
                (263, 12), (269.9, 24)]

# ── Wang Mang's coins, Han shu 24B: weight in zhu (24 zhu = 1 liang), face value in cash ──────────
WANGMANG = [
    dict(zh="小钱直一", en="small coin, 1", zhu=1, face=1, kind="qian"),
    dict(zh="幺钱一十", en="10", zhu=3, face=10, kind="qian"), dict(zh="幼钱二十", en="20", zhu=5, face=20, kind="qian"),
    dict(zh="中钱三十", en="30", zhu=7, face=30, kind="qian"), dict(zh="壮钱四十", en="40", zhu=9, face=40, kind="qian"),
    dict(zh="大钱五十", en="big coin, 50", zhu=12, face=50, kind="qian"),
] + [dict(zh=f"{z}一百" if k == 0 else z, en=f"spade, {100 * (k + 1)}", zhu=15 + k, face=100 * (k + 1), kind="bu")
     for k, z in enumerate(["小布", "幺布", "幼布", "厚布", "差布", "中布", "壮布", "弟布", "次布", "大布"])]

# ── Song huizi, Song shi 181 (in ten thousands of strings, 万贯) ─────────────────────────────────
HUIZI = [
    dict(y=1168, v=1000, kind="quota", q="界以一千万贯为额"),
    dict(y=1195, v=3000, kind="quota", q="诏会子界以三千万为额"),
    dict(y=1209, v=11560, kind="out", q="十一界……尚有一千三百六十万余贯，十二界、十三界……尚有一万二百余万贯"),
    dict(y=1232, v=22900, kind="out", q="两界会子已及二亿二千九百余万"),
]
HUIZI_VALUE = [
    dict(y=1209, pct=50, q="以旧会之二，易新会之一"),
    dict(y=1268, pct=33.4, q="十八界每道作二百五十七文足（原为七百七十文）"),
]

# ── Yuan: official and private price of silver in zhongtong notes, guan per liang (Guan, Palma & Wu Table 2)
YUAN_SILVER = [
    (1260, 2, None), (1267, None, 1.5), (1273, 1.95, None), (1282, 2, 6.32), (1287, 10, None),
    (1306, None, 20), (1309, 25, 52.7), (1346, None, 27),
]
# Revenue, spending and new notes, thousand ding (their Table 3)
YUAN_BUDGET = [dict(y=1292, rev=2979, exp=3638, issue=2500), dict(y=1308, rev=4000, exp=13400, issue=5000),
               dict(y=1311, rev=4000, exp=18000, issue=10900)]

# ── Ming notes, Ming shi 81. pct = what one string of notes bought, as a share of its face, on the yardstick named
MING = [
    dict(y=1375, pct=100, by="face", q="每钞一贯，准钱千文，银一两"),
    dict(y=1393, pct=16, by="copper", q="有以钱百六十文折钞一贯者"),
    dict(y=1426, pct=5, by="rice", q="至宣德初，米一石用钞五十贯（洪武十八年二贯五百文准米一石）"),
    dict(y=1475, pct=0.1, by="copper", q="是时钞一贯不能直钱一文", upper=True),
    dict(y=1525, pct=0.3, by="silver", q="令宣课分司收税，钞一贯折银三厘"),
]

# ── Gold yuan per US dollar: telegrams printed in Foreign Relations of the United States ─────────
JYQ = [
    dict(d="1948-08-19", v=4, doc="1949v09/d684", how="official"),
    dict(d="1948-09-20", v=4.4, doc="1949v09/d684", how="market", about=True),
    dict(d="1948-10-15", v=20, doc="1949v09/d684", how="market", about=True),
    dict(d="1948-11-11", v=20, doc="1948v08/d368", how="official"),
    dict(d="1948-12-31", v=130, doc="1948v08/d382", how="market", over=True),
    dict(d="1949-01-28", v=320, doc="1949v09/d688", how="market"),
    dict(d="1949-02-01", v=700, doc="1949v09/d688", how="market"),
    dict(d="1949-02-24", v=2740, doc="1949v09/d695", how="market"),
    dict(d="1949-02-25", v=2870, doc="1949v09/d695", how="market"),
    dict(d="1949-02-26", v=2730, doc="1949v09/d695", how="market"),
    dict(d="1949-03-09", v=6000, doc="1949v09/d697", how="market"),
    dict(d="1949-03-10", v=6100, doc="1949v09/d697", how="market"),
    dict(d="1949-03-26", v=13500, doc="1949v09/d702", how="market"),
]

# ── computed: JST money and prices by calendar decade ─────────────────────────────────────────────
decades = []
for c in sorted({r["iso"] for r in J}):
    for d0 in range(1870, 2020, 10):
        a, b = P.get((c, d0)), P.get((c, min(d0 + 10, 2020)))
        if not a or not b or not a["money"] or not b["money"] or not a["cpi"] or not b["cpi"]:
            continue
        n = b["year"] - a["year"]
        m = (b["money"] / a["money"]) ** (1 / n) - 1
        pi = (b["cpi"] / a["cpi"]) ** (1 / n) - 1
        decades.append([c, d0, r1(m * 100), r1(pi * 100)])


def corr_slope(pts):
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    mx, my = st.mean(xs), st.mean(ys)
    sxy = sum((x - mx) * (y - my) for x, y in pts)
    sx, sy = sum((x - mx) ** 2 for x in xs), sum((y - my) ** 2 for y in ys)
    return round(sxy / (sx * sy) ** 0.5, 2), round(sxy / sx, 2)


fit = {}
for key, lo, hi in [("low", -100, 7), ("high", 10, 100), ("all", -100, 100)]:
    pts = [(m, p) for _, _, m, p in decades if lo <= m < hi]
    r, slope = corr_slope(pts)
    fit[key] = dict(n=len(pts), r=r, slope=slope)
buckets = []
for lo, hi in [(-100, 3), (3, 6), (6, 9), (9, 15), (15, 1e9)]:
    v = sorted(p for _, _, m, p in decades if lo <= m < hi)
    q = st.quantiles(v, n=4)
    buckets.append(dict(lo=lo, hi=hi if hi < 1e9 else None, n=len(v), median=r1(st.median(v)), q1=r1(q[0]), q3=r1(q[2])))

# ── computed: real short-term interest rate by era ───────────────────────────────────────────────
ERAS = [(1870, 1913), (1919, 1939), (1945, 1980), (1981, 2007), (2008, 2020)]
real = []
for a, b in ERAS:
    v = []
    for r in J:
        p = P.get((r["iso"], r["year"] - 1))
        if not (a <= r["year"] <= b) or not p or not r["cpi"] or not p["cpi"] or r["stir"] is None:
            continue
        pi = r["cpi"] / p["cpi"] - 1
        if pi > 0.5:  # years of near-hyperinflation would swamp a median of rates
            continue
        v.append((1 + r["stir"] / 100) / (1 + pi) - 1)
    real.append(dict(a=a, b=b, n=len(v), median=r1(st.median(v) * 100, 2), negative=r1(100 * sum(x < 0 for x in v) / len(v), 0)))

# ── computed: Britain, new money as a share of public revenue (Bank of England, sheet A1) ────────
wb = openpyxl.load_workbook(data / "boe_millennium.xlsx", read_only=True, data_only=True)
boe = {r[0]: r for r in wb["A1. Headline series"].iter_rows(values_only=True) if r and isinstance(r[0], int)}
seign = []
for y in range(1901, 2017):
    a, b = boe.get(y - 1), boe.get(y)
    if a and b and a[63] is not None and b[63] is not None and b[68]:
        seign.append([y, r1((b[63] - a[63]) / b[68] * 100)])

# ── Britain's public debt, per cent of GDP: the Bank of England to 1829, the IMF's series from 1830 ──────
boe_j = {int(k): v for k, v in json.loads((cache / "boe.json").read_text()).items()}
fpp_uk = imf("fpp_d.json", "d")["GBR"]
uk_debt = [[y, r1(boe_j[y]["debt_pct"])] for y in range(1700, 1830) if y in boe_j and "debt_pct" in boe_j[y]]
uk_debt += [[y, r1(fpp_uk[str(y)])] for y in range(1830, 2025)]

# ── one yardstick across cases: what one unit of money still buys, against its start (1 = as at the start) ──
def years_between(a, b):
    return (date.fromisoformat(b) - date.fromisoformat(a)).days / 365.25


def cpi_path(iso, start, years):
    base = P[(iso, start)]["cpi"]
    return [[y - start, round(base / P[(iso, y)]["cpi"], 4)] for y in years]


power = dict(
    # wheat in Egypt: the middle year of each of Harper's periods; after 274 his "about tenfold" (170 drachmas)
    rome=[[0, 1], [109, round(8.1 / 17.2, 4)], [164, round(8.1 / 16.6, 4)], [184, round(8.1 / 170, 4)]],
    # silver: market price of a liang in Zhongtong notes, against the official 2 guan of 1260
    yuan=[[0, 1]] + [[y - 1260, round(2 / v, 4)] for y, _, v in YUAN_SILVER if v],
    # the Ming note against its face (copper, rice or silver as the source gives it)
    ming=[[m["y"] - 1375, m["pct"] / 100] for m in MING],
    jyq=[[round(years_between("1948-08-19", q["d"]), 3), round(4 / q["v"], 6)] for q in JYQ],
    gbr1821=[[y - 1821, round(boe_j[1821]["cpi"] / boe_j[y]["cpi"], 4)] for y in (1821, 1830, 1840, 1850, 1860, 1870, 1880, 1890, 1900, 1913)],
    gbr1946=cpi_path("GBR", 1946, (1946, 1950, 1955, 1960, 1965, 1970, 1975, 1980, 1985, 1990)),
    usa1946=cpi_path("USA", 1946, (1946, 1950, 1955, 1960, 1965, 1970, 1975, 1980, 1985, 1990)),
)

# ── new money against public revenue: Yuan gross note issues, Britain's change in the monetary base ──
new_money = dict(yuan=[[b["y"], int(100 * b["issue"] / b["rev"] + 0.5)] for b in YUAN_BUDGET],
                 britain=dict(median=r1(st.median(v for _, v in seign)), top=sorted(seign, key=lambda r: -r[1])[:6]))

# ── computed: today, from the IMF's October 2026 forecasts ──────────────────────────────────────
weo_d = imf("weo_GGXWDG_NGDP.json", "GGXWDG_NGDP")
weo_y = imf("weo_NGDP_RPCH.json", "NGDP_RPCH")
weo_pi = imf("weo_PCPIPCH.json", "PCPIPCH")
pb_ = imf("fm_GGXONLB_G01_GDP_PT.json", "GGXONLB_G01_GDP_PT")
ob_ = imf("fm_GGXCNL_G01_GDP_PT.json", "GGXCNL_G01_GDP_PT")
today = []
for c, zh, en in [("USA", "美国", "United States"), ("CHN", "中国", "China"), ("JPN", "日本", "Japan"), ("GBR", "英国", "United Kingdom"),
                  ("FRA", "法国", "France"), ("ITA", "意大利", "Italy"), ("DEU", "德国", "Germany"), ("IND", "印度", "India"), ("BRA", "巴西", "Brazil")]:
    d0 = weo_d[c]["2025"]
    pb, ob = pb_[c]["2026"], ob_[c]["2026"]
    interest = pb - ob
    g = (1 + weo_y[c]["2026"] / 100) * (1 + weo_pi[c]["2026"] / 100) - 1
    rate = interest * (1 + g) / d0
    pi = weo_pi[c]["2026"] / 100
    today.append(dict(iso=c, zh=zh, en=en, d=r1(d0), pb=r1(pb), interest=r1(interest), r=r1(rate * 100, 2), g=r1(g * 100, 2),
                      pi=r1(pi * 100), real=r1(((1 + rate) / (1 + pi) - 1) * 100),
                      stable=r1(d0 * (rate - g) / (1 + g)), path={y: r1(weo_d[c][str(y)]) for y in range(2019, 2032) if str(y) in weo_d[c]}))

fpp = {v: imf(f"fpp_{v}.json", v) for v in ("d", "pb", "ie", "rgc")}
recent = []
for c, zh, en in [("USA", "美国", "United States"), ("GBR", "英国", "United Kingdom"), ("JPN", "日本", "Japan"), ("FRA", "法国", "France"),
                  ("ITA", "意大利", "Italy"), ("DEU", "德国", "Germany"), ("IND", "印度", "India"), ("BRA", "巴西", "Brazil"), ("CHN", "中国", "China")]:
    d = {int(k): v / 100 for k, v in fpp["d"][c].items() if v is not None}
    parts = dict(interest=0.0, growth=0.0, inflation=0.0, primary=0.0)
    for t in range(2021, 2025):
        y, ie, pb, pi = (fpp["rgc"][c][str(t)] / 100, fpp["ie"][c][str(t)] / 100, fpp["pb"][c][str(t)] / 100, weo_pi[c][str(t)] / 100)
        p = d[t - 1]
        parts["interest"] += ie
        parts["growth"] -= p * y / ((1 + y) * (1 + pi))
        parts["inflation"] -= p * pi / (1 + pi)
        parts["primary"] -= pb
    parts["other"] = d[2024] - d[2020] - sum(parts.values())
    recent.append(dict(iso=c, zh=zh, en=en, d0=r1(d[2020] * 100), d1=r1(d[2024] * 100), parts={k: r1(v * 100) for k, v in parts.items()}))

# ── the debt episodes, with the netted view (interest less inflation) added ───────────────────────
NAMES = dict(AUS=("澳大利亚", "Australia"), BEL=("比利时", "Belgium"), CAN=("加拿大", "Canada"), CHE=("瑞士", "Switzerland"),
             DEU=("德国", "Germany"), DNK=("丹麦", "Denmark"), ESP=("西班牙", "Spain"), FIN=("芬兰", "Finland"), FRA=("法国", "France"),
             GBR=("英国", "Britain"), IRL=("爱尔兰", "Ireland"), ITA=("意大利", "Italy"), JPN=("日本", "Japan"), NLD=("荷兰", "Netherlands"),
             NOR=("挪威", "Norway"), PRT=("葡萄牙", "Portugal"), SWE=("瑞典", "Sweden"), USA=("美国", "United States"))


def era(start):
    return "gold" if start < 1919 else "wars" if start < 1940 else "repression" if start < 1980 else "market"


def net_lead(p):
    """the leading route when interest and inflation are counted together, as the real cost of the debt"""
    net = dict(real=p["interest"] + p["inflation"], growth=p["growth"], primary=p["primary"], other=p["other"])
    return min((k for k in net if net[k] < 0), key=net.get)


def rg_lead(p):
    """as economists usually write it: interest against nominal growth (r − g), then the primary balance"""
    net = dict(rg=p["interest"] + p["growth"] + p["inflation"], primary=p["primary"], other=p["other"])
    return min((k for k in net if net[k] < 0), key=net.get)


def balance_lead(p):
    """the sceptic's way: the primary surplus pays the interest first, and only what is left counts"""
    net = dict(budget=p["interest"] + p["primary"], growth=p["growth"], inflation=p["inflation"], other=p["other"])
    return min((k for k in net if net[k] < 0), key=net.get)


episodes = []
for e in debt["episodes"]:
    zh, en = NAMES[e["iso"]]
    item = dict(iso=e["iso"], zh=zh, en=en, start=e["start"], end=e["end"], d0=e["d0"], d1=e["d1"], era=era(e["start"]))
    if "parts" in e:
        p = e["parts"]
        item["parts"] = p
        item["lead"] = e["lead"]
        item["lead_net"] = net_lead(p)
        item["lead_rg"] = rg_lead(p)
        item["lead_balance"] = balance_lead(p)
    episodes.append(item)
sens = {}
for k, v in debt["sensitivity"].items():
    done = [e for e in v if "parts" in e]
    lead = {}
    for e in done:
        lead[e["lead"]] = lead.get(e["lead"], 0) + 1
    sens[k] = dict(n=len(v), done=len(done), lead=lead)
by_era = {}
for e in episodes:
    if "parts" not in e:
        continue
    t = by_era.setdefault(e["era"], dict(n=0, lead={}, lead_net={}, lead_rg={}, lead_balance={}, real=[], primary=[]))
    t["n"] += 1
    t["lead"][e["lead"]] = t["lead"].get(e["lead"], 0) + 1
    t["lead_net"][e["lead_net"]] = t["lead_net"].get(e["lead_net"], 0) + 1
    for k in ("lead_rg", "lead_balance"):
        t[k][e[k]] = t[k].get(e[k], 0) + 1
    years = e["end"] - e["start"]
    t["real"].append((e["parts"]["interest"] + e["parts"]["inflation"]) / years)
    t["primary"].append(-e["parts"]["primary"] / years)
for t in by_era.values():
    t["real"] = r1(st.median(t["real"]), 2)
    t["primary"] = r1(st.median(t["primary"]), 2)
# the same falls under every change of rule, with the leading route under each way of counting; a row carries its
# own figures where they differ from the main ones, so that the open panel shows what the rule in force gives
main_parts = {(e["iso"], e["start"], e["end"]): e.get("parts") for e in debt["episodes"]}
variants = {}
for key, res in [("main", debt["episodes"]), *debt["sensitivity"].items()]:
    tal, rows = {}, []
    for e in res:
        sep = e.get("lead") if "parts" in e else None
        net = net_lead(e["parts"]) if "parts" in e else None
        k3 = (e["iso"], e["start"], e["end"])
        own = [e["d0"], e["d1"], e.get("parts")] if k3 not in main_parts or main_parts[k3] != e.get("parts") else None
        rows.append([e["iso"], e["start"], e["end"], sep, net, rg_lead(e["parts"]) if sep else None, balance_lead(e["parts"]) if sep else None, own])
        if sep:
            t = tal.setdefault(era(e["start"]), dict(sep={}, net={}))
            t["sep"][sep] = t["sep"].get(sep, 0) + 1
            t["net"][net] = t["net"].get(net, 0) + 1
    variants[key] = dict(tally=tal, list=rows)
named = [dict(iso=e["iso"], start=e["start"], end=e["end"], d0=e["d0"], d1=e["d1"], parts=e["parts"]) for e in debt["named"] if e["parts"]]
uk = {f"{a}": debt["paths"][k] for k, a in (("GBR-1946", 1946),)}

result = dict(
    accessed="2026-12-31",
    roman=[dict(y=y, study=s, ag=a, n=n, zh=z, en=e) for y, s, a, n, z, e in ROMAN], surface=SURFACE, wheat=WHEAT,
    wheat_points=WHEAT_POINTS,
    gold=dict(cap=CAP, shanghai=SHANGHAI, rows=[dict(d=d, notes=n, official=o, market=m, printed=p) for d, n, o, m, p in GOLD]),
    finance=[dict(y=y, spend=s, rev=r, deficit=df, grain=g, notes=NOTES[y]) for y, s, r, df, g in FINANCE],
    wangmang=WANGMANG, huizi=HUIZI, huizi_value=HUIZI_VALUE,
    yuan_issue=[[int(y), v] for y, v in sorted(yuan.items(), key=lambda kv: int(kv[0]))], yuan_silver=YUAN_SILVER, yuan_budget=YUAN_BUDGET,
    ming=MING, jyq=JYQ,
    decades=decades, decade_fit=fit, buckets=buckets, real_rates=real, seign=seign,
    today=today, recent=recent, us_check=debt["us_check"],
    uk_debt=uk_debt, variants=variants, power=power, new_money=new_money, episodes=episodes, by_era=by_era, sensitivity=sens, named=named, uk_path=uk["1946"],
)
out.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("episodes", len(episodes), "decades", len(decades), "seign", len(seign), "bytes", out.stat().st_size)
print("fit", fit, "\nreal", real, "\nby_era", by_era)
print("max seign", max(seign, key=lambda r: r[1]), [r for r in seign if r[0] in (1917, 1918, 1941, 2009)])
