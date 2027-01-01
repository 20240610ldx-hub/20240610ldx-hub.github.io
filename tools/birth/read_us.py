"""US: NCHS natality public-use file -> a cube of counts (fixed-width positions from the user guide).

The zips use Deflate64, so this needs zipfile-deflate64:
uv run --no-project --python 3.13 --with zipfile-deflate64 python -I -X utf8 tools/birth/read_us.py <NatYYYYus.zip> <out.csv.gz>
"""
import collections
import csv
import gzip
import sys

import zipfile_deflate64 as zipfile

PAY = {"1": "medicaid", "2": "private", "3": "self", "9": "unknown"}
ATTEND = {"1": "md", "2": "do", "3": "cnm", "4": "midwife", "5": "other", "9": "unknown"}
PLACE = {"1": "hospital", "2": "birth_centre", "3": "home_planned", "4": "home_unplanned", "5": "home_unknown",
         "6": "clinic", "7": "other", "9": "unknown"}
FIELDS = ["dow", "hour", "place", "attend", "pay", "induced", "augmented", "cesarean", "trial", "prior_cs",
          "cephalic", "single", "weeks", "first", "age", "nicu", "apgar_low", "epidural", "births"]


def record(line: bytes) -> tuple:
    g = lambda a, b=None: line[a - 1:(b or a)].decode("latin-1")
    hh = g(19, 20)
    weeks = g(499, 500)
    w = int(weeks) if weeks.strip() and weeks != "99" else 0
    weeks = "" if not w else ("lt34" if w < 34 else "34-36" if w < 37 else str(min(w, 42)))
    age = g(75, 76)
    age = "" if not age.strip() else ("lt20" if int(age) < 20 else "20s" if int(age) < 30 else "30-34" if int(age) < 35 else "35+")
    lbo = g(179)
    apgar = g(444, 445)
    return (
        int(g(23)),
        int(hh) if hh.isdigit() and int(hh) < 24 else -1,
        PLACE.get(g(32), "unknown"),
        ATTEND.get(g(433), "unknown"),
        PAY.get(g(435), "other"),
        g(383), g(384),
        {"1": "N", "2": "Y"}.get(g(408), "U"),
        g(403), g(331),
        "Y" if g(401) == "1" else "N" if g(401) in "23" else "U",
        "Y" if g(454) == "1" else "N",
        weeks,
        "Y" if lbo == "1" else "U" if lbo == "9" else "N",
        age,
        g(519),
        "U" if apgar == "99" or not apgar.strip() else "Y" if int(apgar) < 7 else "N",
        g(388),
    )


def quarter(line: bytes):
    """(way of birth, quarter hour 0..95) for the minute-level clock, or None."""
    t = line[18:22]
    if not t.isdigit() or int(t[:2]) > 23 or int(t[2:]) > 59:
        return None
    place, cs, induced, trial = line[31:32], line[407:408], line[382:383], line[402:403]
    if place == b"1":
        if cs == b"1":
            way = "induced_vaginal" if induced == b"Y" else "spontaneous_vaginal"
        elif cs == b"2":
            way = "cesarean_after_trial" if trial == b"Y" else "cesarean_no_trial"
        else:
            return None
    elif place in (b"2", b"3") and cs == b"1" and induced == b"N":
        way = "natural"
    else:
        return None
    return way, int(t[:2]) * 4 + int(t[2:]) // 15


def main(src: str, out: str):
    cube = collections.Counter()
    fine = collections.Counter()
    with zipfile.ZipFile(src) as z:
        with z.open(z.infolist()[0]) as f:
            tail = b""
            total = 0
            while True:
                block = f.read(1 << 16)  # ZipExtFile.read() is quadratic in the request size
                if not block:
                    break
                lines = (tail + block).split(b"\n")
                tail = lines.pop()
                for line in lines:
                    cube[record(line)] += 1
                    q = quarter(line)
                    if q:
                        fine[q] += 1
                total += len(lines)
                print(f"\r{total:,}", end="", file=sys.stderr, flush=True)
            if tail.strip():
                cube[record(tail)] += 1
                total += 1
    with gzip.open(out, "wt", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(FIELDS)
        for key, n in sorted(cube.items()):
            w.writerow([*key, n])
    with gzip.open(out.replace(".csv.gz", ".quarters.csv.gz"), "wt", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["way", "quarter", "births"])
        w.writerows([*k, n] for k, n in sorted(fine.items()))
    print(f"\nrecords {total:,}  cells {len(cube):,} -> {out}")


if __name__ == "__main__":
    main(*sys.argv[1:3])
