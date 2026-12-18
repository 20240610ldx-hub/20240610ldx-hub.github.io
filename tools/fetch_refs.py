"""Download reference illustrations found by capture.py (local study only, gitignored)
and build contact sheets so a human/agent can curate style references.

Usage: python -I tools/fetch_refs.py <research_dir>
Writes <research_dir>/assets/ref/<page>/<id>.jpg, index.json and contact-<page>.jpg
"""
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw

root = Path(sys.argv[1])
ref = root / "assets" / "ref"
ref.mkdir(parents=True, exist_ok=True)
index, seen = [], set()

for data_file in sorted((root / "data").glob("*.json")):
    page = data_file.stem
    for img in json.loads(data_file.read_text(encoding="utf-8"))["imgs"]:
        src = img["src"]
        m = re.search(r"assets\.claude\.com/([0-9a-f]{40})\.(jpg|png|webp)", src) or re.search(r"/([0-9a-f]{40})-\d+x\d+\.(jpg|png|svg)", src)
        if not m or m.group(1) in seen or img["w"] < 150:
            continue
        seen.add(m.group(1))
        url = re.sub(r"\?.*$", "", src) + "?w=1080&q=85&fm=jpg&fit=max" if "assets.claude.com" in src else src
        out = ref / page / f"{m.group(1)[:12]}.jpg"
        out.parent.mkdir(exist_ok=True)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (personal design study)"})
            raw = urllib.request.urlopen(req, timeout=30).read()
            im = Image.open(io.BytesIO(raw)).convert("RGB")
            im.save(out, quality=88)
        except Exception as e:  # noqa: BLE001
            print("[skip]", page, url[:90], e)
            continue
        index.append({"page": page, "file": str(out.relative_to(root)).replace("\\", "/"), "alt": img["alt"], "size": im.size, "url": url})
        print("[ok]", out.name, im.size, img["alt"][:70])

(ref / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1), encoding="utf-8")

# contact sheets, one per page, 4 columns, numbered for curation
for page in sorted({i["page"] for i in index}):
    items = [i for i in index if i["page"] == page]
    cols, cell = 4, 300
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * (cell + 24)), "#faf9f5")
    d = ImageDraw.Draw(sheet)
    for n, it in enumerate(items):
        im = Image.open(root / it["file"])
        im.thumbnail((cell - 12, cell - 12))
        x, y = (n % cols) * cell, (n // cols) * (cell + 24)
        sheet.paste(im, (x + 6, y + 6))
        d.text((x + 8, y + cell), f"{n:02d} {Path(it['file']).stem}", fill="#141413")
    sheet.save(ref / f"contact-{page}.jpg", quality=80)
    print("[sheet]", page, len(items))
