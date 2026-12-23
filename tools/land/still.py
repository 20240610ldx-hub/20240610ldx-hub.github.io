"""Two stills of the landscape's first moment: one stands behind the statement where the landscape cannot
run (no script, no WebGL 2), the other is the picture on the home page's share card (tools/og.py).

npm run build && python tools/land/still.py   → public/land/still.webp, public/land/card.webp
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
    # on the card other words stand in the sky: the picture keeps clear of the place they take
    words = ".words > * { position: absolute !important; top: 60px; left: 60px; width: 560px; height: 262px; max-width: none !important }"
    for name, w, h, more in (("still", 1800, 1100, ""), ("card", 1200, 630, words)):
        page = b.new_context(viewport={"width": w, "height": h}, reduced_motion="reduce").new_page()
        page.route("**/*", serve)
        page.add_init_script(f"addEventListener('DOMContentLoaded', () => document.head.append(Object.assign(document.createElement('style'), {{ textContent: {more!r} }})))")
        page.goto("http://land.test/")
        page.wait_for_selector("[data-land][data-live]")
        page.add_style_tag(content="header, [data-pin] > :not(canvas), .steps { visibility: hidden !important }")
        page.wait_for_timeout(1200)
        out = ROOT / f"public/land/{name}.webp"
        Image.open(BytesIO(page.screenshot())).convert("RGB").save(out, lossless=True, quality=100, method=6)
        print(out.name, out.stat().st_size // 1024, "KB")
