"""Republican China, 1937-1949, typed from Chang Kia-ngau, The Inflationary Spiral (1958), and checked
against itself. Read from photographs of the pages: Table 26 (p. 84), Table A-2 (p. 371), Table A-4 (p. 373), Table B-1 (p. 374),
Table B-3 (p. 376), and the text on pp. 82-85.

usage: python -I tools/thin/chang.py     (prints the checks; build.py imports the figures)
"""

# Table B-1, millions of fabi yuan: year, spending, money revenue, printed deficit, land tax in kind (valued)
FINANCE = [
    (1937, 1992, 1393, 560, None), (1938, 2215, 723, 1492, None), (1939, 2797, 740, 2057, None),
    (1940, 5288, 1325, 3963, None), (1941, 10003, 1310, 8693, None), (1942, 24511, 5630, 18881, 2896),
    (1943, 58816, 20403, 38413, 16885), (1944, 171689, 38503, 133186, 50107), (1945, 2348085, 1241389, 1106698, 158498),
    (1946, 7574790, 2876988, 4697802, 362735), (1947, 43393895, 14064383, 29329512, 1156246),
    (1948, 655471087, 220905475, 434565612, 3281380),  # January to June
]
# Table B-3, currency in circulation at the end of the year (1948: end of June), millions of fabi yuan
NOTES = {1937: 1640, 1938: 2310, 1939: 4290, 1940: 7870, 1941: 15100, 1942: 34400, 1943: 75400, 1944: 189500,
         1945: 1031900, 1946: 3726100, 1947: 33188500, 1948: 196520300}
# Table A-4, Shanghai wholesale prices, January-June 1937 = 100; from August 1948 in gold yuan
# (3,000,000 old yuan = 1), which is why the figures drop
SHANGHAI = [
    ("1948-01", 14074200.0), ("1948-02", 20155200.0), ("1948-03", 32576900.0), ("1948-04", 37764200.0),
    ("1948-05", 54281300.0), ("1948-06", 197690000.0), ("1948-07", 287700000.0), ("1948-08", 186.3),
    ("1948-09", 197.0), ("1948-10", 220.4), ("1948-11", 2543.1), ("1948-12", 3583.7), ("1949-01", 12876.2),
    ("1949-02", 89788.0), ("1949-03", 405320.0), ("1949-04", 20957009.0),
]
# Table 26: date, gold yuan notes outstanding (millions), official and market yuan per US dollar,
# and the wholesale index with August 1948 = 100 as printed
GOLD = [
    ("1948-08-31", 296.8, 4, 4, 100), ("1948-11-30", 3204.3, 28, 42, 1365), ("1949-02-28", 59663.5, 2660, 2980, 48195),
    ("1949-04-25", 2037105.7, 205000, 813880, 112490), ("1949-07-31", 125124637.2, None, None, None),
]
CAP = 2000  # millions of gold yuan, the limit set on 19 August 1948
# Table A-2, yearly price index of Free China, January-June 1937 = 100
FREE_CHINA = {1938: 131, 1939: 220, 1940: 513, 1941: 1296, 1942: 3900, 1943: 12541, 1944: 43197, 1945: 163160}


def checks():
    ix = dict(SHANGHAI)
    out = []
    for y, spend, rev, deficit, _ in FINANCE:
        gap = spend - rev - deficit
        if abs(gap) > 2:
            out.append(f"B-1 {y}: spending - revenue = {spend - rev}, printed deficit {deficit}")
    for a, b, said in (("1948-12", "1949-01", 3.6), ("1949-01", "1949-02", 7.0), ("1949-02", "1949-03", 4.5)):
        r = ix[b] / ix[a]
        out.append(f"A-4 {b} / {a} = {r:.2f}; p. 85 says {said}: {'agrees' if abs(r - said) < 0.06 else 'DIFFERS'}")
    for date, _, _, _, printed in GOLD[1:4]:
        month = "1949-04" if date.startswith("1949-04") else date[:7]
        again = ix[month] / ix["1948-08"] * 100
        out.append(f"Table 26 {date}: printed {printed}, from A-4 {again:,.0f}, ratio {again / printed:.3g}")
    return out


if __name__ == "__main__":
    print("\n".join(checks()))
    ix = dict(SHANGHAI)
    rows = {r[0]: r for r in FINANCE}
    print(f"1945: Free China prices x{FREE_CHINA[1945] / 100:,.0f}, year-end notes x{NOTES[1945] / NOTES[1937]:,.0f}")
    print("year  revenue/spending  (with grain)  new notes/(revenue+grain)")
    for y in range(1938, 1949):
        _, spend, rev, _, grain = rows[y]
        new = NOTES[y] - NOTES[y - 1]
        print(f"{y}  {rev / spend:6.0%}  {(rev + (grain or 0)) / spend:6.0%}  {new / (rev + (grain or 0)):8.0%}")
    print(f"notes x{NOTES[1948] / NOTES[1937]:,.0f}, Shanghai prices x{ix['1948-06'] / 100:,.0f}, "
          f"ratio {ix['1948-06'] / 100 / (NOTES[1948] / NOTES[1937]):.1f}")
    for date, n, off, mkt, _ in GOLD:
        month = date[:7]
        print(date, f"notes x{n / GOLD[0][1]:,.0f} (cap x{n / CAP:,.1f})", "market x%s" % (f"{mkt / 4:,.0f}" if mkt else "-"),
              "prices x%s" % (f"{ix[month] / ix['1948-08']:,.0f}" if month in ix else "-"))
