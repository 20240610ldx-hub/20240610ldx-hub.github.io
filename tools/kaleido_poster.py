"""Render the kaleidoscope's still frame (what reduced motion shows) as its poster.

Usage: python -I tools/kaleido_poster.py   (after `npm run build`)
Writes public/fx/kaleido/poster.webp; rebuild afterwards so dist/ carries it.
"""
import io
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parent))
from shot import ORIGIN, serve  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "public" / "fx" / "kaleido" / "poster.webp"

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    pg = b.new_page(viewport={"width": 1440, "height": 900}, device_scale_factor=1.5, reduced_motion="reduce")
    pg.route(f"{ORIGIN}/**", serve)
    pg.goto(ORIGIN + "/", wait_until="networkidle")
    pg.wait_for_selector(".kaleido.is-live")
    pg.add_style_tag(content=".kaleido .content,.kaleido .pause{visibility:hidden}.kaleido canvas{transition:none}")
    pg.wait_for_timeout(300)
    png = pg.locator(".kaleido").screenshot(type="png")
    b.close()

im = Image.open(io.BytesIO(png)).convert("RGB")
im.thumbnail((1600, 1600))
im.save(OUT, "WEBP", quality=72, method=6)
print(OUT, im.size, OUT.stat().st_size)
