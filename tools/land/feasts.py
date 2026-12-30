"""The days of the festivals the landscape on the home page keeps (src/scripts/land/year.ts).

python tools/land/feasts.py   → src/data/land-feasts.json

Browsers have a Chinese calendar of their own, but it is a day out where the moon is new close to midnight (6
February 2027). So the months are counted here: new moons after Meeus, Astronomical Algorithms, ch. 49, the sun's
longitude after ch. 25, both good to a minute or so; days begin at midnight in Beijing; the month with the winter
solstice is the eleventh, and in a year with thirteen the first month without a 中气 is a leap one.
"""
import json
from datetime import date, timedelta
from math import cos, floor, radians, sin
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
YEARS = range(2026, 2041)
BEIJING = 8 / 24
DELTA = 72 / 86400  # terrestrial less universal time, in days


def new_moon(k):
    t = k / 1236.85
    e = 1 - 0.002516 * t - 0.0000074 * t * t
    m, mm = radians(2.5534 + 29.1053567 * k), radians(201.5643 + 385.81693528 * k + 0.0107582 * t * t)
    f, o = radians(160.7108 + 390.67050284 * k - 0.0016118 * t * t), radians(124.7746 - 1.56375588 * k + 0.0020672 * t * t)
    jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * t * t
    for c, a in ((-0.4072, mm), (0.17241 * e, m), (0.01608, 2 * mm), (0.01039, 2 * f), (0.00739 * e, mm - m), (-0.00514 * e, mm + m), (0.00208 * e * e, 2 * m), (-0.00111, mm - 2 * f), (-0.00057, mm + 2 * f), (0.00056 * e, 2 * mm + m), (-0.00042, 3 * mm), (0.00042 * e, m + 2 * f), (0.00038 * e, m - 2 * f), (-0.00024 * e, 2 * mm - m), (-0.00017, o)):
        jde += c * sin(a)
    for c, a, b in ((325, 299.77, 0.107408), (165, 251.88, 0.016321), (164, 251.83, 26.651886), (126, 349.42, 36.412478), (110, 84.66, 18.206239), (62, 141.74, 53.303771), (60, 207.14, 2.453732), (56, 154.84, 7.30686), (47, 34.52, 27.261239), (42, 207.19, 0.121824), (40, 291.34, 1.844379)):
        jde += c * 1e-6 * sin(radians(a + b * k))
    return jde - DELTA


def longitude(jd):
    t = (jd + DELTA - 2451545) / 36525
    m = radians(357.52911 + 35999.05029 * t)
    o = radians(125.04 - 1934.136 * t)
    return (280.46646 + 36000.76983 * t + (1.914602 - 0.004817 * t) * sin(m) + 0.019993 * sin(2 * m) + 0.000289 * sin(3 * m) - 0.00569 - 0.00478 * sin(o)) % 360


day = lambda jd: floor(jd + 0.5 + BEIJING)  # the day in Beijing, counted from noon of the Julian day
civil = lambda n: date(2000, 1, 1) + timedelta(n - 2451545)


def solstice(year):
    lo, hi = (date(year, 12, 15) - date(2000, 1, 1)).days + 2451544.5, (date(year, 12, 28) - date(2000, 1, 1)).days + 2451544.5
    while hi - lo > 1e-6:
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if longitude(mid) < 270 else (lo, mid)
    return day(lo)


def months(year):
    """the first days of the lunar months of a year, by number; a leap month has none"""
    a, b = solstice(year - 1), solstice(year)
    k = floor((a - 2451550) / 29.530588861) - 2
    moons = [day(new_moon(k + i)) for i in range(19)]
    first = max(i for i, m in enumerate(moons) if m <= a)
    last = max(i for i, m in enumerate(moons) if m <= b)
    leap = last - first == 13
    sign = lambda n: floor(longitude(n - 0.5 - BEIJING) / 30)  # at the midnight a day begins with
    out, n = {}, 11
    for i in range(first, last):
        if leap and i > first and sign(moons[i]) == sign(moons[i + 1]):
            leap = False
            continue
        out[n] = moons[i]
        n = n % 12 + 1
    return out


table = {}
for y in YEARS:
    m = months(y)
    table[y] = {name: civil(m[a] + b - 1).isoformat() for name, a, b in (("spring", 1, 1), ("lantern", 1, 15), ("dragon", 5, 5), ("qixi", 7, 7), ("moon", 8, 15))}
(ROOT / "src/data/land-feasts.json").write_text(json.dumps(table, indent=0).replace("\n\"", "\n\"") + "\n", encoding="utf-8", newline="\n")
for y, d in table.items():
    print(y, *d.values())
