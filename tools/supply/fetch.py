"""Fetches the study's public data (see rule.md) into a directory outside the repository.

    python -I -X utf8 tools/supply/fetch.py <raw-dir> [step ...]

Steps: chokepoints portlist ports countries comtrade fill suppliers nickel rest prices. Without a step, all of them.
Every file is written once; a finished file is skipped, so the script can be run again after a break.
"""
import calendar
import gzip
import json
import sys
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

PW = "https://services9.arcgis.com/weJ1QsnbMYJlCHdG/arcgis/rest/services"
CT = "https://comtradeapi.un.org/public/v1/preview/C/M/HS"
UA = {"User-Agent": "research-fetch/1.0", "Accept-Encoding": "gzip"}

# ports on the Gulf side of the strait and the outlets that avoid it (rule.md, "数据")
PORT_ISO = ["SAU", "ARE", "QAT", "KWT", "IRQ", "IRN", "BHR", "OMN"]
EXTRA_PORTS = ["Aqaba", "Ceyhan", "Baniyas"]

# reporters with April-July 2026 monthly data that are large buyers (rule.md, amendment 1)
REPORTERS = {97: "EUR", 699: "IND", 392: "JPN", 842: "USA", 76: "BRA", 360: "IDN", 792: "TUR", 818: "EGY",
             36: "AUS", 458: "MYS", 608: "PHL", 826: "GBR", 124: "CAN", 152: "CHL", 484: "MEX", 554: "NZL"}
CODES = ["270900", "2710", "271111", "271112", "271113", "310210", "281410", "250300", "280429",
         "280700", "760110", "760120", "290511", "290531", "390110", "390120", "310530", "310540"]
# Saudi Arabia, UAE, Qatar, Kuwait, Iraq, Iran, Bahrain; Oman is outside the strait
GULF = [682, 784, 634, 414, 368, 364, 48]
KEEP = ("reporterCode", "period", "cmdCode", "partnerCode", "netWgt", "isNetWgtEstimated", "qty", "qtyUnitCode", "primaryValue")


SUPPLIERS = [0, 842, 643, 124, 36, 579, 12, 566, 24, 76, 328, 398, 434, 484, 862, 818, 458, 360, 156, 699, 410, 392, 702,
             512, 780, 604, 508, 504, 276, 528, 56, 724, 795, 860, 31, 97, 152, 710, 608, 616, 826, 704, 170, 32, 682, 784,
             634, 414, 368, 364, 48]
GROUPS = [[97, 699, 392, 842], [76, 360, 792, 818], [36, 458, 608, 826], [124, 152, 484, 554]]


def quota_wait(e):
    """the public API's call quota: wait as long as it says, then carry on"""
    wait = int(e.headers.get("Retry-After") or 900) + 15
    print(f"  quota used up; waiting {wait // 60} min", flush=True)
    time.sleep(wait)


def get(url, tries=6, form=None):
    body = urllib.parse.urlencode(form).encode() if form else None
    i = -1
    while True:
        i += 1
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=body, headers=UA), timeout=180) as r:
                raw = r.read()
                if r.headers.get("Content-Encoding") == "gzip":
                    raw = gzip.decompress(raw)
                return raw
        except urllib.error.HTTPError as e:
            if e.code == 403 and "quota" in str(e.reason).lower():
                quota_wait(e)
                i -= 1
                continue
            if e.code == 429:
                # the short-term rate limit: wait as told, or longer each time, and keep trying
                time.sleep(int(e.headers.get("Retry-After") or 0) or min(90, 15 * (i + 1)))
                if i < 40:
                    continue
            if e.code not in (500, 502, 503, 504) or i >= tries - 1:
                raise
            time.sleep(10 * (i + 1))
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if i >= tries - 1:
                raise
            time.sleep(10 * (i + 1))


def arcgis(service, params, page):
    """All rows of an ArcGIS query, page by page."""
    rows, offset = [], 0
    while True:
        q = dict(params, f="json", resultOffset=offset, resultRecordCount=page, returnGeometry="false")
        d = json.loads(get(f"{PW}/{service}/FeatureServer/0/query", form=q))  # POST: long port lists overflow a URL
        if "error" in d:
            raise RuntimeError(d["error"])
        got = [f["attributes"] for f in d.get("features", [])]
        rows += got
        print(f"  {service} {len(rows)}", flush=True)
        if len(got) < page and not d.get("exceededTransferLimit"):
            return rows
        offset += len(got)
        if not got:
            return rows


def save(path, data):
    tmp = path.with_suffix(path.suffix + ".part")
    tmp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    tmp.replace(path)


def chokepoints(out):
    f = out / "chokepoints.json"
    if f.exists():
        return
    fields = "date,portid,n_total,n_tanker,n_container,n_dry_bulk,n_general_cargo,n_roro,capacity,capacity_tanker,capacity_dry_bulk,capacity_container"
    save(f, arcgis("Daily_Chokepoints_Data", {"where": "year>=2019", "outFields": fields, "orderByFields": "ObjectId"}, 10000))


def portlist(out):
    f = out / "portlist.json"
    if f.exists():
        return
    names = ",".join(f"'{n}'" for n in EXTRA_PORTS)
    where = f"ISO3 IN ({','.join(repr(i) for i in PORT_ISO)}) OR portname IN ({names}) OR (ISO3='TUR' AND lat<38 AND lon>33) OR ISO3='SYR'"
    save(f, arcgis("PortWatch_ports_database", {"where": where, "outFields": "portid,portname,ISO3,lat,lon,vessel_count_total"}, 1000))


def ports(out):
    """Monthly sums by port from the daily data (paging the daily rows times out on the server)."""
    f = out / "ports.json"
    if f.exists():
        return
    portlist(out)
    ids = [p["portid"] for p in json.loads((out / "portlist.json").read_text(encoding="utf-8"))]
    cols = ["portcalls", "portcalls_tanker", "portcalls_dry_bulk", "export", "export_tanker", "export_dry_bulk", "export_container",
            "import", "import_tanker", "import_dry_bulk"]
    stats = json.dumps([{"statisticType": "sum", "onStatisticField": c, "outStatisticFieldName": "s_" + c} for c in cols])
    inside = ",".join(repr(i) for i in ids)
    rows = []
    for y in (2024, 2025, 2026):
        for m in range(1, 13):
            last = calendar.monthrange(y, m)[1]
            got = arcgis("Daily_Ports_Data", {"where": f"date BETWEEN DATE '{y}-{m:02d}-01' AND DATE '{y}-{m:02d}-{last}' AND portid IN ({inside})",
                                              "groupByFieldsForStatistics": "portid", "outStatistics": stats}, 1000)
            rows += [{"portid": x["portid"], "date": f"{y}-{m:02d}", **{c: x["s_" + c] for c in cols}} for x in got]
    save(f, rows)


def countries(out):
    f = out / "countries.json"
    if f.exists():
        return
    cols = ["export_tanker", "export_dry_bulk", "export_container", "export", "import_tanker", "import_dry_bulk", "import"]
    stats = json.dumps([{"statisticType": "sum", "onStatisticField": c, "outStatisticFieldName": "s_" + c} for c in cols])
    rows = []
    for y in (2024, 2025, 2026):
        for m in range(1, 13):
            # one month at a time through the indexed date field; grouping over year/month times out
            last = calendar.monthrange(y, m)[1]
            got = arcgis("Daily_Ports_Data", {"where": f"date BETWEEN DATE '{y}-{m:02d}-01' AND DATE '{y}-{m:02d}-{last}'",
                                              "groupByFieldsForStatistics": "ISO3", "outStatistics": stats}, 1000)
            rows += [dict(x, year=y, month=m) for x in got]
    save(f, rows)


_pace, _last = threading.Lock(), [0.0]


def pace(gap=2.5):
    """The public API answers slowly (8-30 s) and limits the rate: starts are spaced, a few run at once."""
    with _pace:
        wait = _last[0] + gap - time.time()
        if wait > 0:
            time.sleep(wait)
        _last[0] = time.time()


def pull_all(jobs, workers=3):
    with ThreadPoolExecutor(workers) as pool:
        for result in [pool.submit(pull, *j) for j in jobs]:
            result.result()


def ask(reporters, period, codes, flow="M", partners=None):
    """One Comtrade preview query. The preview stops at 500 rows: a query that reaches it is split, first by code."""
    q = dict(reporterCode=",".join(map(str, reporters)), period=period, cmdCode=",".join(codes), flowCode=flow,
             partner2Code=0, customsCode="C00", motCode=0)
    if partners is not None:
        q["partnerCode"] = ",".join(map(str, partners))
    pace()
    r = json.loads(get(f"{CT}?{urllib.parse.urlencode(q)}"))
    if r.get("error"):
        raise RuntimeError(f"{reporters} {period}: {r['error']}")
    got = r.get("data", [])
    if len(got) >= 500:
        if len(codes) > 1:
            half = len(codes) // 2
            return ask(reporters, period, codes[:half], flow, partners) + ask(reporters, period, codes[half:], flow, partners)
        if len(reporters) > 1:
            half = len(reporters) // 2
            return ask(reporters[:half], period, codes, flow, partners) + ask(reporters[half:], period, codes, flow, partners)
        raise RuntimeError(f"{reporters} {period} {codes}: cannot split below the preview cap")
    return [{k: x.get(k) for k in KEEP} for x in got]


def pull(folder, name, reporters, period, chunks, flow="M", partners=None):
    f = folder / f"{name}-{period}.json"
    if f.exists():
        return
    rows = []
    for codes in chunks:
        rows += ask(reporters, period, codes, flow, partners)
    save(f, rows)
    print(f"  {folder.name} {f.stem}: {len(rows)}", flush=True)


def months(year, first=1, last=12):
    return [f"{year}{m:02d}" for m in range(first, last + 1)]


# April-July of 2026, 2025 and 2024 first (the windows of rule.md), and March for the sensitivity window
MAIN = months(2026, 4, 7) + months(2025, 4, 7) + months(2024, 4, 7) + ["202603", "202503"]
# the other months, for the monthly series and the April-to-latest window
REST = months(2026, 1, 2) + months(2026, 8, 10) + months(2025, 8, 10) + months(2025, 1, 2) + months(2025, 11, 12)


def imports(out, periods):
    """Imports from the world and from each Gulf state (and Oman): what the gaps are computed from."""
    d = out / "comtrade"
    d.mkdir(exist_ok=True)
    pull_all([(d, f"g{i}", group, period, [CODES], "M", [0, 512] + GULF) for period in periods for i, group in enumerate(GROUPS)])


def comtrade(out):
    imports(out, MAIN)


def rest(out):
    imports(out, REST)


def suppliers(out):
    """Imports by named supplier in the two April-July windows, for the figure of who stepped in."""
    d = out / "suppliers"
    d.mkdir(exist_ok=True)
    chunks = [CODES[:9], CODES[9:]]
    pull_all([(d, f"g{i}", group, period, chunks, "M", SUPPLIERS) for period in months(2026, 4, 7) + months(2025, 4, 7) for i, group in enumerate(GROUPS)])


def nickel(out):
    """Indonesia's exports of nickel intermediates, downstream of its sulphur."""
    d = out / "nickel"
    d.mkdir(exist_ok=True)
    pull_all([(d, "IDN", [360], period, [["750110", "750120", "750300", "282540"]], "X", [0]) for period in months(2024, 1) + months(2025) + months(2026, 1, 11)])


def kg(x):
    """net weight, or the quantity where the quantity is in kilograms"""
    return x.get("netWgt") or (x.get("qty") if x.get("qtyUnitCode") == 8 else 0) or 0


def fill(out):
    """Where a reporter's world total carries no weight (Comtrade leaves it blank when parts are mixed), take every
    partner, so that analyse.py can add the total up. One query per reporter and month, the April-July months first."""
    d = out / "fill"
    d.mkdir(exist_ok=True)
    need = {}
    for f in sorted((out / "comtrade").glob("*.json")):
        for x in json.loads(f.read_text(encoding="utf-8")):
            if x["partnerCode"] == 0 and not kg(x) and x["cmdCode"] != "280429":
                need.setdefault((x["period"], x["reporterCode"]), set()).add(x["cmdCode"])
    print(f"  to fill: {len(need)} reporter-months", flush=True)
    order = sorted(need, key=lambda k: (k[0] not in MAIN, k))
    pull_all([(d, REPORTERS[r], [r], period, [sorted(need[period, r])]) for period, r in order], workers=3)


def prices(out):
    """World Bank monthly commodity prices (the Pink Sheet), for context only."""
    f = out / "pinksheet.xlsx"
    if f.exists():
        return
    page = get("https://www.worldbank.org/en/research/commodity-markets").decode("utf-8", "replace")
    import re
    m = re.search(r'https://thedocs\.worldbank\.org/[^"\']*CMO-Historical-Data-Monthly\.xlsx', page)
    if not m:
        raise RuntimeError("Pink Sheet link not found")
    f.write_bytes(get(m.group(0)))
    print("  pinksheet", f.stat().st_size, m.group(0), flush=True)


STEPS = {"chokepoints": chokepoints, "portlist": portlist, "ports": ports, "countries": countries, "comtrade": comtrade,
         "suppliers": suppliers, "nickel": nickel, "fill": fill, "rest": rest, "prices": prices}

if __name__ == "__main__":
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[2:] or list(STEPS):
        print(f"[{name}]", flush=True)
        STEPS[name](out)
    print("done", flush=True)
