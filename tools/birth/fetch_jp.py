"""Japan: every birth by place x month x day x hour, from e-Stat's table 出生7 (statDispId 0003411915).

The public table viewer answers the same request the browser sends; no account or key is used.

python -I -X utf8 tools/birth/fetch_jp.py <out_dir>
  -> <out_dir>/jp-hours.csv  (year, place, month, day, hour, births; hour -1 = not stated)
"""
import base64
import csv
import gzip
import http.cookiejar
import json
import sys
import time
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

SID = "0003411915"
BASE = "https://www.e-stat.go.jp/dbview"
PLACES = {"000000": "all", "001100": "hospital", "001200": "clinic", "001400": "birth_centre", "002100": "home", "002200": "other"}
YEARS = range(2014, 2025)
UA = "Mozilla/5.0 (research script)"


class Table(HTMLParser):
    """Rows of the viewer's result table: the row headers' item codes and the cells' text."""

    def __init__(self):
        super().__init__()
        self.cols, self.rows, self.cell, self.head, self.row = [], [], None, None, None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = (a.get("class") or "").split()
        if tag == "tr":
            self.row = {"heads": [], "values": []}
        elif tag == "th" and "js-dbview-cols" in cls:
            self.cols.append(a["data-unique"])
        elif tag == "th" and "js-dbview-rows" in cls:
            self.head = [a["data-unique"].split("@")[0], ""]
        elif tag == "td" and "stat-dbview-value" in cls:
            self.cell = ""

    def handle_data(self, data):
        if self.cell is not None:
            self.cell += data
        elif self.head is not None:
            self.head[1] += data

    def handle_endtag(self, tag):
        if tag == "th" and self.head is not None:
            self.row["heads"].append((self.head[0], self.head[1].strip()))
            self.head = None
        elif tag == "td" and self.cell is not None:
            self.row["values"].append(self.cell.strip())
            self.cell = None
        elif tag == "tr" and self.row and self.row["values"]:
            self.rows.append(self.row)
            self.row = None


def pack(value):
    raw = json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return base64.b64encode(gzip.compress(raw)).decode("ascii")


def main(out_dir: str):
    jar = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))

    def call(url, data):
        req = urllib.request.Request(url, data=data, headers={"User-Agent": UA, "X-Requested-With": "XMLHttpRequest",
                                                              "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8"})
        for attempt in range(5):
            try:
                with opener.open(req, timeout=120) as r:
                    return r.read().decode("utf-8")
            except OSError:
                if attempt == 4:
                    raise
                time.sleep(5 * (attempt + 1))

    with opener.open(urllib.request.Request(f"{BASE}?sid={SID}", headers={"User-Agent": UA}), timeout=120) as r:
        r.read()
    model = json.loads(call(f"{BASE}/api_get_model?sid={SID}", b""))
    scalar = ["annotationFlg", "rowNoDataDispFlg", "colNoDataDispFlg", "commaType", "replaceSpChars", "graphAxis",
              "graphBasis", "graphSort", "graphTitle", "graphType", "movementId", "leftMoveFlg", "rightMoveFlg",
              "underMoveFlg", "upMoveFlg"]

    def request(place, year):
        parts = {"rows": [], "cols": [], "tops": [], "apiTops": []}
        for m in model["matters"].values():
            head = {k: m[k] for k in ("matterId", "tableName", "dispTableName", "positionNum")}
            item = lambda q: {"name": q["name"], "code": q["code"], "unit": q.get("unitName"), "explanation": q.get("explanation")}
            chosen = [item(q) for q in m["listData"].values()]
            if m["position"] in ("row", "col"):
                parts[m["position"] + "s"].append({**head, "listData": chosen, "allSelected": 1})
            else:
                values = list(m["listData"].values())
                if m["matterName"] == "出生の場所":
                    values = [q for q in values if q["code"] == place]
                elif m["matterName"].startswith("時間軸"):
                    values = [q for q in values if q["code"] == f"{year}000000"]
                picked = {"name": values[0]["name"], "code": values[0]["code"], "explanation": values[0].get("explanation")}
                parts["apiTops"].append({**head, "listData": chosen, "allSelected": 1})
                parts["tops"].append({**head, "listData": [picked], "allSelected": 1})
        form = {k: model[k] for k in scalar}
        form |= {"inputNumberOfRows": 1000, "inputNumberOfCols": 100, "mode": "table", "layoutName": ""}
        form |= {k: pack(v) for k, v in parts.items()}
        return urllib.parse.urlencode(form).encode("ascii")

    rows_out = []
    for year in YEARS:
        for code, place in PLACES.items():
            answer = json.loads(call(f"{BASE}/api_get_result?sid={SID}", request(code, year)))
            if answer.get("error"):
                raise SystemExit(f"{year} {place}: {answer.get('message')}")
            t = Table()
            t.feed(answer["table"])
            hours = {}
            for i, name in enumerate(t.cols):
                hours[i] = name
            seen = 0
            for r in t.rows:
                (_, day), (_, month) = r["heads"][0], r["heads"][1]  # the table's rows are 日 then 月
                if month == "総数" or day == "総数":
                    continue
                m, d = int(month.rstrip("月")), int(day.rstrip("日"))
                values = [0 if v in ("-", "") else int(v.replace(",", "")) for v in r["values"]]
                total, by_hour = values[0], values[1:]
                assert len(by_hour) == 24, (year, place, len(values))
                if total == 0:
                    continue
                seen += total
                for h, n in enumerate(by_hour):
                    if n:
                        rows_out.append((year, place, m, d, h, n))
                if total - sum(by_hour):
                    rows_out.append((year, place, m, d, -1, total - sum(by_hour)))
            print(year, place, len(t.rows), seen, flush=True)
            time.sleep(0.5)

    out = Path(out_dir) / "jp-hours.csv"
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["year", "place", "month", "day", "hour", "births"])
        w.writerows(rows_out)
    print("rows", len(rows_out), "->", out)


if __name__ == "__main__":
    main(sys.argv[1])
