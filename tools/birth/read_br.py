"""Brazil: SINASC live births of one year, joined to each facility's legal nature (CNES), as cubes of counts.

uv run --no-project --python 3.12 --with pyreaddbc==2.0.4 python -I -X utf8 tools/birth/read_br.py <br_dir> <work_dir> <year>
  <br_dir>   DNBR<year>.dbc and cnes/ST<UF><yy>12.dbc
  writes     br-cube-<year>.csv.gz, br-dates-<year>.csv.gz, br-fac-<year>.csv.gz
Facilities are numbered; neither names nor CNES codes are written out.
"""
import collections
import csv
import datetime as dt
import glob
import gzip
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import dbf  # noqa: E402


def sector(nat_jur: str) -> str:
    """Owner of a facility from its legal-nature code (IBGE/Concla table)."""
    if not nat_jur:
        return "unknown"
    if nat_jur[0] == "1" or nat_jur in ("2011", "2038"):  # public bodies, state-owned companies
        return "public"
    if nat_jur[0] == "2":  # companies, including cooperatives
        return "forprofit"
    if nat_jur[0] == "3":  # foundations, associations, religious bodies
        return "nonprofit"
    return "other"


def facilities(br: Path, work: Path, year: int) -> dict[str, str]:
    out = {}
    for p in sorted(glob.glob(str(br / "cnes" / f"ST??{year % 100:02d}12.dbc"))):
        d = dbf.expand(p, str(work / ("cnes-" + os.path.basename(p)[:-4] + ".dbf")))
        for cnes, nat in dbf.records(d, ["CNES", "NAT_JUR"]):
            out[cnes] = sector(nat)
    if len(out) < 100000:
        raise SystemExit(f"only {len(out)} facilities read; are the CNES files complete?")
    return out


def weeks_group(w: str) -> str:
    if not w.isdigit() or not 19 < int(w) < 46:
        return ""
    w = int(w)
    return "lt34" if w < 34 else "34-36" if w < 37 else str(min(w, 42))


def main(br: str, work: str, year: str):
    br, work, year = Path(br), Path(work), int(year)
    owner = facilities(br, work, year)
    path = dbf.expand(str(br / f"DNBR{year}.dbc"), str(work / f"DNBR{year}.dbf"))
    cube, dates, fac, fine = (collections.Counter() for _ in range(4))
    ids: dict[str, int] = {}
    total = bad_date = missing_cnes = 0
    names = ["CODESTAB", "LOCNASC", "DTNASC", "HORANASC", "PARTO", "STTRABPART", "STCESPARTO", "TPROBSON",
             "GRAVIDEZ", "TPAPRESENT", "PARIDADE", "SEMAGESTAC", "TPNASCASSI", "CODMUNNASC", "APGAR5", "IDADEMAE"]
    for cnes, loc, date, time, parto, induced, before, robson, grav, pres, para, weeks, att, mun, apgar, age in dbf.records(path, names):
        total += 1
        try:
            day = dt.date(int(date[4:]), int(date[2:4]), int(date[:2]))
        except (ValueError, IndexError):
            bad_date += 1
            continue
        hour = int(time[:2]) if len(time) == 4 and time.isdigit() and int(time[:2]) < 24 else -1
        inside = loc in ("1", "2")
        if inside:
            sec = owner.get(cnes, "unknown")
            missing_cnes += cnes not in owner
        else:
            sec = "outside"
        parto = {"1": "V", "2": "C"}.get(parto, "U")
        if hour >= 0 and parto != "U" and int(time[2:]) < 60:
            way = (sec if inside else "outside") + "_" + parto
            fine[(way, hour * 4 + int(time[2:]) // 15)] += 1
        robson = str(int(robson)) if robson.isdigit() else ""
        low = "first" if robson in ("1", "2") else "again" if robson in ("3", "4") else ""
        cube[(sec, loc or "9", day.isoweekday() % 7 + 1, hour, parto, induced or "9", before or "9", robson,
              "Y" if grav == "1" else "N", "Y" if pres == "1" else "N", para or "9", weeks_group(weeks), att or "9")] += 1
        dates[(day.isoformat(), sec, parto, low)] += 1
        if inside:
            key = ids.setdefault(cnes, len(ids) + 1)
            fac[(key, sec, mun[:2], day.isoweekday() % 7 + 1, hour, parto, low)] += 1

    def write(name, head, counter):
        with gzip.open(work / name, "wt", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow([*head, "births"])
            w.writerows([*k, n] for k, n in sorted(counter.items()))

    write(f"br-cube-{year}.csv.gz", ["sector", "loc", "dow", "hour", "parto", "induced", "before_labor", "robson",
                                     "single", "cephalic", "parity", "weeks", "attend"], cube)
    write(f"br-dates-{year}.csv.gz", ["date", "sector", "parto", "low"], dates)
    write(f"br-fac-{year}.csv.gz", ["fac", "sector", "uf", "dow", "hour", "parto", "low"], fac)
    write(f"br-quarters-{year}.csv.gz", ["way", "quarter"], fine)
    inside_n = sum(n for k, n in cube.items() if k[0] != "outside")
    print(f"{year}: records {total:,}, bad date {bad_date}, in facilities {inside_n:,}, "
          f"facility not in CNES {missing_cnes:,}, facilities {len(ids):,}")


if __name__ == "__main__":
    main(*sys.argv[1:4])
