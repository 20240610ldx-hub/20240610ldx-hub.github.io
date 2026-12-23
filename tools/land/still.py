"""The still that stands behind the statement where the landscape cannot run (no script, no WebGL 2).

npm run build && python tools/land/still.py   → public/land/still.webp
"""
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]


def serve(route):
    path = route.request.url.removeprefix("http://land.test").split("?")[0]
    f = ROOT / "dist" / path.strip("/")
    f = f / "index.html" if f.is_dir() else f
    route.fulfill(path=str(f)) if f.is_file() else route.fulfill(status=404, body="")


with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--ignore-gpu-blocklist", "--use-angle=d3d11"])
    page = b.new_context(viewport={"width": 1800, "height": 1100}, reduced_motion="reduce").new_page()
    page.route("**/*", serve)
    page.goto("http://land.test/")
    page.wait_for_selector("[data-land][data-live]")
    page.add_style_tag(content="header, [data-pin] > :not(canvas), .tear { visibility: hidden !important }")
    page.wait_for_timeout(1500)
    out = ROOT / "public/land/still.webp"
    Image.open(BytesIO(page.screenshot())).convert("RGB").save(out, quality=68, method=6)
    print(out.stat().st_size // 1024, "KB")
