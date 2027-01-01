"""The pictures that stand in before the opening is drawn, and in its place where it cannot be drawn.

usage: npm run build && python -I tools/thin/stills.py && npm run build
Photographs the opening of the built page (no server: requests are answered from dist/) and writes
public/thinning-money/first{,-tall}{,-night}.avif and still-<pose>.avif.
"""
import io
import mimetypes
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DIST, OUT = ROOT / "dist", ROOT / "public" / "thinning-money"
ORIGIN = "http://site.test"
HIDE = "[data-thin] .says, [data-thin] .waiting { display: none !important }"
BARE = HIDE + "[data-thin] .over { display: none !important }"
# pose, how far through it, how much of the left side to cut away (it holds the words on the page)
STILLS = [("cut", 0.97, 0.36), ("severus", 0.97, 0.36), ("price", 0.98, 0.0), ("note", 0.97, 0.36),
          ("cash", 0.5, 0.36), ("ledger", 0.98, 0.36), ("twice", 0.98, 0.36)]


def serve(route):
    path = route.request.url[len(ORIGIN):].split("?")[0].split("#")[0]
    f = DIST / path.lstrip("/")
    if f.is_dir():
        f = f / "index.html"
    if not f.exists():
        return route.fulfill(status=404, body="not found")
    route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": mimetypes.guess_type(f.name)[0] or "application/octet-stream"})


def open_page(browser, width, height, dark):
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce", device_scale_factor=1 if width > 700 else 2)
    page.route(f"{ORIGIN}/**", serve)
    if dark:
        page.add_init_script("try { localStorage.setItem('mode', 'dark') } catch (e) {}")
    page.goto(ORIGIN + "/research/thinning-money/", wait_until="networkidle")
    page.wait_for_selector("[data-thin][data-drawn]", timeout=30000)
    page.wait_for_timeout(2000)
    return page


def go(page, pose, frac):
    page.evaluate("""([pose, frac]) => { const r = document.querySelector('[data-thin]'), s = r.querySelector('[data-stage]');
      const i = [...r.querySelectorAll('[data-say]')].findIndex((e) => e.dataset.pose === pose), st = r.querySelectorAll('.step')[i];
      const at = +st.style.getPropertyValue('--at') + frac * +st.style.getPropertyValue('--span');
      scrollTo(0, r.getBoundingClientRect().top + scrollY + at * s.clientHeight); }""", [pose, frac])
    page.wait_for_timeout(900)


def shot(page):
    return Image.open(io.BytesIO(page.locator("[data-thin] [data-stage]").screenshot(type="png"))).convert("RGB")


def save(im, name, quality):
    im.save(OUT / f"{name}.avif", "AVIF", quality=quality, speed=3)
    print(name, im.size, (OUT / f"{name}.avif").stat().st_size)


with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--ignore-gpu-blocklist"])
    for dark in (False, True):
        night = "-night" if dark else ""
        for name, width, height in (("first", 1440, 900), ("first-tall", 390, 844)):
            page = open_page(browser, width, height, dark)
            page.add_style_tag(content=BARE)
            go(page, "title", 0)
            save(shot(page), name + night, 46)
            page.close()
    page = open_page(browser, 1440, 900, False)
    page.add_style_tag(content=HIDE)
    for pose, frac, cut in STILLS:
        go(page, pose, frac)
        im = shot(page)
        im = im.crop((int(im.width * cut), 0, im.width, im.height))
        save(im.resize((int(im.width * 0.82), int(im.height * 0.82)), Image.LANCZOS), f"still-{pose}", 50)
    browser.close()
