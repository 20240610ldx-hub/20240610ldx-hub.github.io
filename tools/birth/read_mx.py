"""Mexico: SINAC birth certificates of one year (DGIS open data) as cubes of counts.

python -I -X utf8 tools/birth/read_mx.py <sinac_YYYY.zip> <work_dir> <year>
  writes mx-cube-<year>.csv.gz, mx-dates-<year>.csv.gz, mx-fac-<year>.csv.gz
Facilities are numbered; CLUES codes are not written out.
"""
import collections
import csv
import datetime as dt
import gzip
import io
import sys
import zipfile
from pathlib import Path

SECTOR = {"01": "ssa", "13": "ssa", "03": "imss", "04": "issste", "02": "public_other", "05": "public_other",
          "06": "public_other", "07": "public_other", "08": "public_other", "09": "private",
          "10": "outside", "11": "outside", "12": "outside"}


def weeks_group(w: str) -> str:
    if not w.isdigit() or not 19 < int(w) < 46:
        return ""
    w = int(w)
    return "lt34" if w < 34 else "34-36" if w < 37 else str(min(w, 42))


def main(src: str, work: str, year: str):
    work = Path(work)
    cube, dates, fac, fine = (collections.Counter() for _ in range(4))
    ids: dict[str, int] = {}
    total = bad = 0
    with zipfile.ZipFile(src) as z:
        name = next(n for n in z.namelist() if n.lower().endswith(".csv"))
        rows = csv.reader(io.TextIOWrapper(z.open(name), encoding="utf-8", errors="replace", newline=""))
        head = next(rows)
        ix = {k: i for i, k in enumerate(head)}
        for row in rows:
            g = lambda k: row[ix[k]].strip()
            total += 1
            date, time = g("FECHANACIMIENTO"), g("HORANACIMIENTO")
            try:
                day = dt.datetime.strptime(date, "%d/%m/%Y").date()
            except ValueError:
                bad += 1
                continue
            hour = int(time[:2]) if len(time) == 5 and time[:2].isdigit() and int(time[:2]) < 24 else -1
            sec = SECTOR.get(g("LUGARNACIMIENTO"), "unknown")
            res = g("RESOLUCIONEMBARAZO")
            parto = "C" if res == "3" else "V" if res in ("1", "2") else "U"
            ces = {"1": "planned", "2": "urgent"}.get(g("TIPOCESAREA"), "unknown") if parto == "C" else ""
            if hour >= 0 and parto != "U" and int(time[3:]) < 60:
                way = sec + "_" + (parto if parto == "V" else "C" + (ces or ""))
                fine[(way, hour * 4 + int(time[3:]) // 15)] += 1
            first = g("HIJOSNACIDOSVIVOS") == "1" and g("HIJOSNACIDOSMUERTOS") in ("0", "")
            weeks = weeks_group(g("EDADGESTACIONAL"))
            single = g("PRODUCTOEMBARAZO") == "1"
            attend = {"1": "doctor", "2": "nurse", "3": "authorised", "4": "midwife"}.get(g("PERSONALATENDIO"), "other")
            cube[(sec, day.isoweekday() % 7 + 1, hour, parto, ces, attend, "Y" if single else "N", weeks,
                  "Y" if first else "N")] += 1
            dates[(day.isoformat(), sec, parto)] += 1
            if sec not in ("outside", "unknown"):
                key = ids.setdefault(g("CLUES") or "?", len(ids) + 1)
                fac[(key, sec, day.isoweekday() % 7 + 1, hour, parto, ces)] += 1

    def write(name, head, counter):
        with gzip.open(work / name, "wt", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow([*head, "births"])
            w.writerows([*k, n] for k, n in sorted(counter.items()))

    write(f"mx-cube-{year}.csv.gz", ["sector", "dow", "hour", "parto", "ces", "attend", "single", "weeks", "first"], cube)
    write(f"mx-dates-{year}.csv.gz", ["date", "sector", "parto"], dates)
    write(f"mx-fac-{year}.csv.gz", ["fac", "sector", "dow", "hour", "parto", "ces"], fac)
    write(f"mx-quarters-{year}.csv.gz", ["way", "quarter"], fine)
    print(f"{year}: records {total:,}, bad date {bad}, facilities {len(ids):,}")


if __name__ == "__main__":
    main(*sys.argv[1:4])
