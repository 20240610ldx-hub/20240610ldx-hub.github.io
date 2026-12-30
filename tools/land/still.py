"""Two stills of the landscape's first moment: one stands behind the statement where the landscape cannot
run (no script, no WebGL 2), the other is the picture on the home page's share card (tools/og.py).

npm run build && python tools/land/still.py   → public/land/still.webp, public/land/card.webp
"""
import sys
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
# days from 立春: the middle of spring, or of what is named (summer 137, autumn 228, winter 319)
SEASON = int(sys.argv[1]) if sys.argv[1:] else 46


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
        # a warm day of the year that is not kept: the same picture whenever this is run
        page.evaluate("(n) => { const i = document.querySelector('[data-year] input'); i.value = n; i.dispatchEvent(new Event('input')) }", SEASON)
        page.add_style_tag(content="header, [data-pin] > :not(canvas), .steps, [data-year] { visibility: hidden !important }")
        page.wait_for_timeout(1200)
        out = ROOT / f"public/land/{name}.webp"
        # printed in few inks as it is, 64 of them are enough, and a third of the weight
        Image.open(BytesIO(page.screenshot())).convert("RGB").quantize(64, dither=Image.Dither.NONE).convert("RGB").save(out, lossless=True, quality=100, method=6)
        print(out.name, out.stat().st_size // 1024, "KB")
