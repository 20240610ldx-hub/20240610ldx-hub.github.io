"""Photograph the opening's own scene for the first picture and for readers without motion.

Usage: npm run build, then python -I tools/lost/stills.py (writes public/lost/*.avif), then build again.
The built site is served from dist/ by request interception; no server is started.
"""
import io
import mimetypes
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[2]
DIST = REPO / "dist"
OUT = REPO / "public/lost"
LENS = [1.05, 1.05, 1.5, 1.15, 1.2, 1.35, 1.6, 1.0]  # as in scripts/lost/opening.ts
HIDE = ".stage::before{background:none!important}.stage{opacity:1!important;transform:none!important}body *{visibility:hidden!important}[data-lost] canvas{visibility:visible!important}"
# stills stand alone, with their line under them: the scene frames them in the middle
CENTRE = "new MutationObserver((_, o) => { const el = document.querySelector('[data-lost]'); if (el) el.setAttribute('data-centre', ''), o.disconnect(); }).observe(document, { childList: true, subtree: true });"
SHOTS = {"first": 0, "still-1": 1.6, "still-2": 2.97, "still-3": 3.9, "still-4": 4.7, "still-6": 6.72, "still-7": 7.75}


def serve(route):
    p = route.request.url.split("site.test", 1)[1].split("?")[0].split("#")[0]
    f = DIST / p.lstrip("/")
    f = f / "index.html" if f.is_dir() else f
    if not f.is_file():
        return route.fulfill(status=404, body="")
    route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": mimetypes.guess_type(f.name)[0] or "application/octet-stream"})


def screens(at):
    start = 0.55
    for k, l in enumerate(LENS):
        if at < k + 1:
            return 0 if at == 0 else start + (at - k) * l
        start += l
    return start


def shoot(browser, name, at, size, night, out):
    page = browser.new_page(viewport={"width": size[0], "height": size[1]}, device_scale_factor=1)
    page.route("http://site.test/**", serve)
    if name.startswith("still"):
        page.add_init_script(CENTRE)
    if night:
        page.add_init_script("localStorage.setItem('mode','dark')")
    page.goto("http://site.test/research/lost-works/#top", wait_until="networkidle")
    page.wait_for_selector("[data-lost][data-drawn]")
    page.add_style_tag(content=HIDE)
    page.evaluate(
        """(s) => { const sec = document.querySelector('.lost-opening .opening'), stage = sec.querySelector('[data-stage]');
                    dispatchEvent(new KeyboardEvent('keydown'));
                    scrollTo({ top: scrollY + sec.getBoundingClientRect().top + s * Math.min(stage.clientHeight, innerHeight), behavior: 'instant' }); }""",
        screens(at),
    )
    page.wait_for_timeout(1500)
    img = Image.open(io.BytesIO(page.locator("[data-lost] canvas").screenshot())).convert("RGB")
    img.save(out, quality=52, speed=3)
    print(name, out.name, img.size, out.stat().st_size)
    page.close()


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        for night in (False, True):
            suffix = "-night" if night else ""
            shoot(b, "first", 0, (1600, 1000), night, OUT / f"first{suffix}.avif")
            shoot(b, "first tall", 0, (640, 1180), night, OUT / f"first-tall{suffix}.avif")
            for name, at in SHOTS.items():
                if name != "first":
                    shoot(b, name, at, (1200, 750), night, OUT / f"{name}{suffix}.avif")
        b.close()


if __name__ == "__main__":
    main()
