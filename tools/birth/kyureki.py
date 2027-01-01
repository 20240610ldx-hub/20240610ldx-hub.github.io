"""The Japanese lunisolar calendar (kyūreki) and the six-day labels (rokuyō) that hang on it.

Months begin on the day of the new moon in Japan time; the month holding the winter solstice is the eleventh;
when thirteen months lie between two of those, the first without a principal solar term is the leap month.
New moons and the Sun's longitude follow Meeus, Astronomical Algorithms, chapters 49 and 25.

python -I -X utf8 tools/birth/kyureki.py   prints the checks
"""
import datetime as dt
import math

DELTA_T = 69 / 86400  # TT - UT in days, 2014-2024
JST = 9 / 24
NAMES = ("大安", "赤口", "先勝", "友引", "先負", "仏滅")  # index = (month + day) % 6


def _new_moon(k: int) -> float:
    """Julian Ephemeris Day of new moon number k (k = 0 in January 2000)."""
    t = k / 1236.85
    jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * t * t - 0.000000150 * t**3 + 0.00000000073 * t**4
    e = 1 - 0.002516 * t - 0.0000074 * t * t
    r = math.radians
    m = r(2.5534 + 29.10535670 * k - 0.0000014 * t * t - 0.00000011 * t**3)
    mp = r(201.5643 + 385.81693528 * k + 0.0107582 * t * t + 0.00001238 * t**3 - 0.000000058 * t**4)
    f = r(160.7108 + 390.67050284 * k - 0.0016118 * t * t - 0.00000227 * t**3 + 0.000000011 * t**4)
    om = r(124.7746 - 1.56375588 * k + 0.0020672 * t * t + 0.00000215 * t**3)
    s = math.sin
    jde += (-0.40720 * s(mp) + 0.17241 * e * s(m) + 0.01608 * s(2 * mp) + 0.01039 * s(2 * f) + 0.00739 * e * s(mp - m)
            - 0.00514 * e * s(mp + m) + 0.00208 * e * e * s(2 * m) - 0.00111 * s(mp - 2 * f) - 0.00057 * s(mp + 2 * f)
            + 0.00056 * e * s(2 * mp + m) - 0.00042 * s(3 * mp) + 0.00042 * e * s(m + 2 * f) + 0.00038 * e * s(m - 2 * f)
            - 0.00024 * e * s(2 * mp - m) - 0.00017 * s(om) - 0.00007 * s(mp + 2 * m) + 0.00004 * s(2 * mp - 2 * f)
            + 0.00004 * s(3 * m) + 0.00003 * s(mp + m - 2 * f) + 0.00003 * s(2 * mp + 2 * f) - 0.00003 * s(mp + m + 2 * f)
            + 0.00003 * s(mp - m + 2 * f) - 0.00002 * s(mp - m - 2 * f) - 0.00002 * s(3 * mp + m) + 0.00002 * s(4 * mp))
    planetary = ((299.77, 0.107408, 325), (251.88, 0.016321, 165), (251.83, 26.651886, 164), (349.42, 36.412478, 126),
                 (84.66, 18.206239, 110), (141.74, 53.303771, 62), (207.14, 2.453732, 60), (154.84, 7.306860, 56),
                 (34.52, 27.261239, 47), (207.19, 0.121824, 42), (291.34, 1.844379, 40), (161.72, 24.198154, 37),
                 (239.56, 25.513099, 35), (331.55, 3.592518, 23))
    for i, (a, b, c) in enumerate(planetary):
        arg = a + b * k - (0.009173 * t * t if i == 0 else 0)
        jde += c * 1e-6 * s(r(arg))
    return jde


def _sun_longitude(jde: float) -> float:
    t = (jde - 2451545.0) / 36525
    r = math.radians
    l0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t
    m = r(357.52911 + 35999.05029 * t - 0.0001537 * t * t)
    c = ((1.914602 - 0.004817 * t - 0.000014 * t * t) * math.sin(m) + (0.019993 - 0.000101 * t) * math.sin(2 * m)
         + 0.000289 * math.sin(3 * m))
    return (l0 + c - 0.00569 - 0.00478 * math.sin(r(125.04 - 1934.136 * t))) % 360


def _jst_date(jde: float) -> dt.date:
    # Julian day 2440587.5 is 1970-01-01 00:00 UT
    return dt.date(1970, 1, 1) + dt.timedelta(days=math.floor(jde - DELTA_T + JST - 2440587.5))


def _term_dates(first: dt.date, last: dt.date) -> list[tuple[dt.date, int]]:
    """(JST date, longitude) of every principal term (a multiple of 30 degrees) between the two dates."""
    start = 2440587.5 + (first - dt.date(1970, 1, 1)).days - 1
    end = 2440587.5 + (last - dt.date(1970, 1, 1)).days + 1
    out, x, before = [], start, int(_sun_longitude(start) // 30)
    while x < end:
        x += 1
        now = int(_sun_longitude(x) // 30)
        if now != before:
            lo, hi = x - 1, x
            for _ in range(30):
                mid = (lo + hi) / 2
                if int(_sun_longitude(mid) // 30) == before:
                    lo = mid
                else:
                    hi = mid
            out.append((_jst_date(hi), now * 30 % 360))
            before = now
    return out


def months(first_year: int, last_year: int) -> list[tuple[dt.date, int, bool]]:
    """(first day, month number, is leap) for every month covering the years asked for."""
    k0 = math.floor((first_year - 1 - 2000) * 12.3685)
    k1 = math.ceil((last_year + 2 - 2000) * 12.3685)
    starts = [_jst_date(_new_moon(k)) for k in range(k0, k1 + 1)]
    terms = _term_dates(starts[0], starts[-1])
    has_term = [any(starts[i] <= d < starts[i + 1] for d, _ in terms) for i in range(len(starts) - 1)]
    eleventh = [i for d, lon in terms if lon == 270 for i in range(len(starts) - 1) if starts[i] <= d < starts[i + 1]]
    out = []
    for a, b in zip(eleventh, eleventh[1:]):
        leap_needed = b - a == 13
        number, used = 11, False
        out.append((starts[a], 11, False))
        for i in range(a + 1, b):
            if leap_needed and not used and not has_term[i]:
                out.append((starts[i], number, True))
                used = True
                continue
            number = number % 12 + 1
            out.append((starts[i], number, False))
    return out


def calendar(first_year: int, last_year: int) -> dict[dt.date, tuple[int, int, bool]]:
    """Every date of the years asked for -> (old month, old day, leap month)."""
    table = months(first_year, last_year)
    out, i = {}, 0
    day = dt.date(first_year, 1, 1)
    while day.year <= last_year:
        while i + 1 < len(table) and table[i + 1][0] <= day:
            i += 1
        start, number, leap = table[i]
        out[day] = (number, (day - start).days + 1, leap)
        day += dt.timedelta(1)
    return out


def rokuyo(month: int, day: int) -> int:
    return (month + day) % 6


if __name__ == "__main__":
    table = months(2014, 2025)
    print("leap months:", [(s.isoformat(), n) for s, n, leap in table if leap and 2014 <= s.year <= 2025])
    print("new years:  ", [s.isoformat() for s, n, leap in table if n == 1 and not leap and 2014 <= s.year <= 2025])
    cal = calendar(2019, 2024)
    for d in (dt.date(2019, 5, 1), dt.date(2020, 1, 1), dt.date(2024, 1, 1)):
        m, day, _ = cal[d]
        print(d, f"old {m}/{day}", NAMES[rokuyo(m, day)])
    gaps = [(b[0] - a[0]).days for a, b in zip(table, table[1:])]
    print("month lengths:", sorted(set(gaps)), "months:", len(table))
