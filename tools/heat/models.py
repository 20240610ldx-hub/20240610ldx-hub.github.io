"""The stills of the four models beside the cooling study's findings (public/heat/models), for a reader
without WebGL2 or without script. They are taken from the built page, so they are the same models.

    npm run build && python tools/heat/models.py [dist folder]     needs Edge or Chrome, Playwright, Pillow
"""
import base64
import io
import mimetypes
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DIST = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "dist"
OUT = ROOT / "public" / "heat" / "models"
AT = "http://still.test"


def serve(r):
    f = DIST / r.request.url[len(AT):].split("?")[0].lstrip("/")
    f = f / "index.html" if f.is_dir() else f
    if not f.exists():
        return r.fulfill(status=404, body="")
    r.fulfill(status=200, body=f.read_bytes(), headers={"content-type": mimetypes.guess_type(f.name)[0] or "application/octet-stream"})


OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--use-angle=d3d11"])
    for mode in ("day", "night"):
        pg = b.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=2, reduced_motion="reduce").new_page()
        pg.on("pageerror", lambda e: print("error", e))
        pg.add_init_script("try { localStorage.setItem('mode', '%s') } catch {}" % ("dark" if mode == "night" else "light"))
        pg.route(AT + "/**", serve)
        pg.goto(AT + "/research/urban-agriculture-cooling/analysis/", wait_until="load")
        for box in pg.locator("[data-model]").all():
            box.scroll_into_view_if_needed()
            pg.wait_for_function("e => 'painted' in e.dataset", arg=box.element_handle())
            pg.wait_for_timeout(900)
            data = box.locator("canvas").evaluate("c => c.toDataURL('image/png')")
            im = Image.open(io.BytesIO(base64.b64decode(data.split(",", 1)[1])))
            f = OUT / f"{box.get_attribute('data-model')}-{mode}.webp"
            im.save(f, "WEBP", quality=72, alpha_quality=100, method=6)
            print(f.name, im.size, f.stat().st_size // 1024, "KB")
    b.close()
