"""The picture the page opens on: the opening's own first frame, taken from its canvas for the light and dark themes,
wide and tall. Writes public/supply/first[-tall][-night].avif from the built site (dist/), without a server.

    npm run build && python -I -X utf8 tools/supply/stills.py
"""
import io
import mimetypes
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / "dist"
OUT = ROOT / "public/supply"
ORIGIN = "http://site.test"
# name, viewport, device scale, output width, quality
SHOTS = [("first", (1440, 900), 1, 1440, 58), ("first-tall", (390, 844), 2, 780, 52)]


def serve(route):
    rel = route.request.url[len(ORIGIN):].split("?")[0].split("#")[0]
    f = DIST / rel.lstrip("/")
    if f.is_dir():
        f = f / "index.html"
    if not f.exists():
        return route.fulfill(status=404, body="not found")
    ctype = mimetypes.guess_type(f.name)[0] or "application/octet-stream"
    if f.suffix == ".avif":
        ctype = "image/avif"
    if f.suffix == ".js":
        ctype = "text/javascript"
    route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": ctype})


with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--ignore-gpu-blocklist", "--use-angle=d3d11"])
    for mode, tail in (("light", ""), ("dark", "-night")):
        for name, (w, h), scale, width, quality in SHOTS:
            ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=scale, reduced_motion="reduce",
                                has_touch=w < 700, is_mobile=w < 700)
            pg = ctx.new_page()
            pg.add_init_script(f"try {{ localStorage.setItem('mode', '{mode}') }} catch (e) {{}}")
            pg.route(f"{ORIGIN}/**", serve)
            pg.goto(ORIGIN + "/research/supply-chain/", wait_until="load")
            pg.wait_for_selector("[data-opening=supply][data-ready]", timeout=60000)
            pg.wait_for_load_state("networkidle")
            pg.wait_for_timeout(2500)
            # only the picture: the words and everything laid over it are hidden
            # inline !important: the reduced-motion rules that show every line are themselves !important
            pg.evaluate("document.querySelectorAll('.site-header, .studybar, [data-opening=supply] :is(.words, .words *, .under, .sc-read, .sc-strip, .note, .places, .bars, .waiting)')"
                        ".forEach(e => e.style.setProperty('visibility', 'hidden', 'important'))")
            pg.add_style_tag(content="[data-opening=supply] .stage::before { display: none !important }")
            pg.wait_for_timeout(500)
            png = pg.locator("[data-opening=supply] canvas[data-relief]").screenshot(type="png")
            im = Image.open(io.BytesIO(png)).convert("RGB")
            if im.width != width:
                im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
            buf = io.BytesIO()
            im.save(buf, "avif", quality=quality, speed=4)
            (OUT / f"{name}{tail}.avif").write_bytes(buf.getvalue())
            print(f"{name}{tail}", im.size, len(buf.getvalue()) // 1024, "KB", flush=True)
            ctx.close()
    b.close()
