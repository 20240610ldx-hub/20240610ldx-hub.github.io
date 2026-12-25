"""The cloth of the "necessity and chance" study (components/cloth): one warp thread to a country or
territory, one row of weft to a year. Reads the study's panel (private/studies/institutions/data) and
writes src/data/forms/cloth.json: yearly income per head, packed; the third each country's
rule-of-law score fell in at the start of each decade (the thirds only: scores are experts'
estimates, so no country is ranked by them here); and every pair the study compares over thirty years.

Run: python -I tools/cloth/make.py PANEL.csv OUT.json COUNTRIES.csv"""
import base64, csv, json, math, struct, sys
from collections import defaultdict

panel, out, table = sys.argv[1:4]
GONE = ("SUN", "YUG", "CSK")
# threads that are not dealt out in the guessing game (components/cloth/Draw.astro)
HELD = ("CHN", "HKG", "TWN")
NAMES = """AFG 阿富汗|Afghanistan
AGO 安哥拉|Angola
ALB 阿尔巴尼亚|Albania
ARG 阿根廷|Argentina
AUS 澳大利亚|Australia
AUT 奥地利|Austria
BDI 布隆迪|Burundi
BEL 比利时|Belgium
BEN 贝宁|Benin
BFA 布基纳法索|Burkina Faso
BGD 孟加拉国|Bangladesh
BGR 保加利亚|Bulgaria
BHR 巴林|Bahrain
BOL 玻利维亚|Bolivia
BRA 巴西|Brazil
BRB 巴巴多斯|Barbados
BWA 博茨瓦纳|Botswana
CAF 中非共和国|Central African Republic
CAN 加拿大|Canada
CHE 瑞士|Switzerland
CHL 智利|Chile
CHN 中国|China
CIV 科特迪瓦|Côte d’Ivoire
CMR 喀麦隆|Cameroon
COD 刚果（金）|DR Congo
COG 刚果（布）|Congo
COL 哥伦比亚|Colombia
COM 科摩罗|Comoros
CPV 佛得角|Cabo Verde
CRI 哥斯达黎加|Costa Rica
CUB 古巴|Cuba
CYP 塞浦路斯|Cyprus
DEU 德国|Germany
DJI 吉布提|Djibouti
DMA 多米尼克|Dominica
DNK 丹麦|Denmark
DOM 多米尼加|Dominican Republic
DZA 阿尔及利亚|Algeria
ECU 厄瓜多尔|Ecuador
EGY 埃及|Egypt
ESP 西班牙|Spain
ETH 埃塞俄比亚|Ethiopia
FIN 芬兰|Finland
FRA 法国|France
GAB 加蓬|Gabon
GBR 英国|United Kingdom
GHA 加纳|Ghana
GIN 几内亚|Guinea
GMB 冈比亚|Gambia
GNB 几内亚比绍|Guinea-Bissau
GNQ 赤道几内亚|Equatorial Guinea
GRC 希腊|Greece
GTM 危地马拉|Guatemala
HKG 中国香港|Hong Kong, China
HND 洪都拉斯|Honduras
HTI 海地|Haiti
HUN 匈牙利|Hungary
IDN 印度尼西亚|Indonesia
IND 印度|India
IRL 爱尔兰|Ireland
IRN 伊朗|Iran
IRQ 伊拉克|Iraq
ISL 冰岛|Iceland
ISR 以色列|Israel
ITA 意大利|Italy
JAM 牙买加|Jamaica
JOR 约旦|Jordan
JPN 日本|Japan
KEN 肯尼亚|Kenya
KHM 柬埔寨|Cambodia
KOR 韩国|South Korea
KWT 科威特|Kuwait
LAO 老挝|Laos
LBN 黎巴嫩|Lebanon
LBR 利比里亚|Liberia
LBY 利比亚|Libya
LCA 圣卢西亚|Saint Lucia
LKA 斯里兰卡|Sri Lanka
LSO 莱索托|Lesotho
LUX 卢森堡|Luxembourg
MAR 摩洛哥|Morocco
MDG 马达加斯加|Madagascar
MEX 墨西哥|Mexico
MLI 马里|Mali
MLT 马耳他|Malta
MMR 缅甸|Myanmar
MNG 蒙古|Mongolia
MOZ 莫桑比克|Mozambique
MRT 毛里塔尼亚|Mauritania
MUS 毛里求斯|Mauritius
MWI 马拉维|Malawi
MYS 马来西亚|Malaysia
NAM 纳米比亚|Namibia
NER 尼日尔|Niger
NGA 尼日利亚|Nigeria
NIC 尼加拉瓜|Nicaragua
NLD 荷兰|Netherlands
NOR 挪威|Norway
NPL 尼泊尔|Nepal
NZL 新西兰|New Zealand
OMN 阿曼|Oman
PAK 巴基斯坦|Pakistan
PAN 巴拿马|Panama
PER 秘鲁|Peru
PHL 菲律宾|Philippines
POL 波兰|Poland
PRI 波多黎各|Puerto Rico
PRT 葡萄牙|Portugal
PRY 巴拉圭|Paraguay
PSE 巴勒斯坦|Palestine
QAT 卡塔尔|Qatar
ROU 罗马尼亚|Romania
RUS 俄罗斯|Russia
RWA 卢旺达|Rwanda
SAU 沙特阿拉伯|Saudi Arabia
SDN 苏丹（含南苏丹）|Sudan (with South Sudan)
SEN 塞内加尔|Senegal
SGP 新加坡|Singapore
SLE 塞拉利昂|Sierra Leone
SLV 萨尔瓦多|El Salvador
STP 圣多美和普林西比|São Tomé and Príncipe
SWE 瑞典|Sweden
SWZ 斯威士兰|Eswatini
SYC 塞舌尔|Seychelles
SYR 叙利亚|Syria
TCD 乍得|Chad
TGO 多哥|Togo
THA 泰国|Thailand
TTO 特立尼达和多巴哥|Trinidad and Tobago
TUN 突尼斯|Tunisia
TUR 土耳其|Türkiye
TWN 中国台湾|Taiwan, China
TZA 坦桑尼亚|Tanzania
UGA 乌干达|Uganda
URY 乌拉圭|Uruguay
USA 美国|United States
VEN 委内瑞拉|Venezuela
VNM 越南|Vietnam
YEM 也门|Yemen
ZAF 南非|South Africa
ZMB 赞比亚|Zambia
ZWE 津巴布韦|Zimbabwe"""
name = {l[:3]: l[4:].split("|") for l in NAMES.splitlines()}

inc, rule = defaultdict(dict), defaultdict(dict)
for r in csv.DictReader(open(panel, encoding="utf-8")):
    y, i = int(r["year"]), r["iso"]
    if r["gdppc"] and float(r["gdppc"]) > 0:
        inc[i][y] = float(r["gdppc"])
    if r["rule"]:
        rule[i][y] = float(r["rule"])
Y0, Y1 = 1950, 2022
C = [i for i in inc if i not in GONE and all(y in inc[i] for y in range(Y0, Y1 + 1))]
assert sorted(C) == sorted(name), set(C) ^ set(name)
C.sort(key=lambda i: inc[i][Y0])  # the thread's own place: poorest in 1950 first
at = {i: k for k, i in enumerate(C)}
T = range(1950, 2020, 10)

BASE, STEP = 5.0, 9000
q = lambda v: round((math.log(v) - BASE) * STEP)
cells = [q(inc[i][y]) for i in C for y in range(Y0, Y1 + 1)]
assert 0 <= min(cells) and max(cells) < 65536
pack = lambda f, xs: base64.b64encode(struct.pack(f"<{len(xs)}{f}", *xs)).decode()


def score(i, t):
    v = [rule[i][y] for y in range(t - 5, t) if y in rule[i]]
    return sum(v) / len(v) if len(v) >= 3 else None


grow = lambda i, a, b: 100 * (math.log(inc[i][b]) - math.log(inc[i][a])) / (b - a)
# the thirds, as analyse.py cuts them
third = [[3] * len(C) for _ in T]
for d, t in enumerate(T):
    have = sorted((score(i, t), i) for i in sorted(C) if score(i, t) is not None)
    for k, (_, i) in enumerate(have):
        third[d][at[i]] = min(2, 3 * k // len(have))

# every pair within 10 % at the start, the higher scorer first: start decade, higher, lower
pairs, won, held = [], 0, 0
for d, t in enumerate(range(1950, 2000, 10)):
    for a in range(len(C)):
        for b in range(a + 1, len(C)):
            i, j = C[a], C[b]
            s, u = score(i, t), score(j, t)
            if s is None or u is None or s == u or abs(math.log(inc[i][t] / inc[j][t])) > math.log(1.1) + 1e-12:
                continue
            hi, lo = (a, b) if s > u else (b, a)
            if i in HELD or j in HELD:
                held += 1
                continue
            pairs += [d, hi, lo]
            won += inc[C[hi]][t + 30] > inc[C[lo]][t + 30]
n = len(pairs) // 3
print("threads", len(C), "pairs dealt", n, "held back", held, "higher scorer ahead %.1f%%" % (100 * won / n))
fell = [[sum(1 for a, i in enumerate(C) if third[d][a] == k and grow(i, t, t + 10) < 0) for k in range(3)] for d, t in enumerate(T)]
size = [[third[d].count(k) for k in range(3)] for d in range(7)]
print("fell", [sum(f[k] for f in fell) for k in range(3)], "of", [sum(s[k] for s in size) for k in range(3)])

json.dump(
    {
        "from": Y0,
        "to": Y1,
        "base": BASE,
        "step": STEP,
        "iso": C,
        "zh": [name[i][0] for i in C],
        "en": [name[i][1] for i in C],
        "income": pack("H", cells),
        "third": ["".join(map(str, x)) for x in third],
        "fell": fell,
        "size": size,
        "pairs": pack("B", pairs),
        "ahead": round(100 * won / n),
    },
    open(out, "w", encoding="utf-8"),
    ensure_ascii=False,
    separators=(",", ":"),
)
rank = {t: {i: k + 1 for k, i in enumerate(sorted(C, key=lambda i: -grow(i, t, t + 10)))} for t in T}
with open(table, "w", encoding="utf-8", newline="") as f:
    w = csv.writer(f, lineterminator="\n")
    w.writerow(["iso", "name_zh", "name_en"] + [f"growth_{t}s" for t in T] + [f"rank_{t}s" for t in T] + ["decades_fell"])
    for i in sorted(C):
        g = [grow(i, t, t + 10) for t in T]
        w.writerow([i, *name[i]] + ["%.2f" % x for x in g] + [rank[t][i] for t in T] + [sum(x < 0 for x in g)])
