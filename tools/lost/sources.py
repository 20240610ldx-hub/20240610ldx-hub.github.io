"""Fetch the study's sources into a directory outside the repository and record what was fetched.

Usage: python -I tools/lost/sources.py <new-or-existing-dir>

Downloaded files are data only: nothing in them is executed. The directory must not be inside the repository.
The Library of Congress silent-film database refuses automated requests and is not fetched.
"""
import hashlib
import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
KF = "https://raw.githubusercontent.com/mikekestemont/forgotten-books/main/datasets/master/"


def wiki(title):
    q = urllib.parse.urlencode({"action": "query", "prop": "revisions", "rvprop": "content|ids|timestamp", "rvslots": "main", "format": "json", "formatversion": "2", "titles": title})
    return "https://zh.wikisource.org/w/api.php?" + q


FILES = {
    **{f"kestemont/{n}.xlsx": KF + f"{n}.xlsx" for n in ("dutch", "english", "french", "german", "icelandic", "irish", "anglo-norman")},
    "wikisource/hanshu030.json": wiki("漢書 (維基文庫點校本)/卷030"),
    **{f"wikisource/suishu{n}.json": wiki(f"隋書 (維基文庫點校本)/卷{n}") for n in (32, 33, 34, 35, 49)},
    # Vines et al. (2014), one row per paper (CC0). The Zenodo copy of Dryad doi:10.5061/dryad.q3g37, same checksums.
    "vines/CurrentBiologyData.txt": "https://zenodo.org/records/4961254/files/CurrentBiologyData.txt?download=1",
    "vines/Vines_et_al_R_code.R": "https://zenodo.org/records/4961254/files/Vines_et_al%20R%20code.R?download=1",
}


def main():
    out = Path(sys.argv[1]).resolve()
    if out == REPO or REPO in out.parents:
        sys.exit("choose a directory outside the repository")
    log = {}
    for name, url in FILES.items():
        f = out / name
        f.parent.mkdir(parents=True, exist_ok=True)
        if not f.exists():
            req = urllib.request.Request(url, headers={"User-Agent": "research-client"})
            f.write_bytes(urllib.request.urlopen(req, timeout=90).read())
        log[name] = {"url": url, "bytes": f.stat().st_size, "sha256": hashlib.sha256(f.read_bytes()).hexdigest()}
        if name.startswith("wikisource/"):
            page = json.loads(f.read_text(encoding="utf-8"))["query"]["pages"][0]["revisions"][0]
            log[name]["revision"] = page["revid"]
        print(name, log[name]["bytes"])
    (out / "fetched.json").write_text(json.dumps(log, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
