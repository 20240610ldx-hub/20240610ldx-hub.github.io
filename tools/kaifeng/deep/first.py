"""The dig's first moment as the page itself draws it: .astro/deep/first.png, which pack.py turns into first.avif.
    python tools/kaifeng/deep/first.py [http://127.0.0.1:4321]     (with the site running)"""
import base64, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4321"
out = Path(__file__).resolve().parents[3] / ".astro/deep/first.png"
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--ignore-gpu-blocklist"])
    g = b.new_page(viewport={"width": 1600, "height": 900})
    g.goto(base + "/research/kaifeng/", wait_until="load")
    g.wait_for_function("document.querySelector('[data-dig]').dig.P.light[0]?.sharp >= 1600", timeout=20000)
    url = g.evaluate("(() => { const r = document.querySelector('[data-dig]'); r.dig.finish(); return r.querySelector('canvas').toDataURL('image/png'); })()")
    out.write_bytes(base64.b64decode(url.split(",")[1]))
    b.close()
print(out, out.stat().st_size)
