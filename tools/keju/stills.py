"""The still pictures of the examinations study's opening, drawn by the scene itself: the first picture that stands
while the scene is on its way, and one picture per line for readers without motion or WebGL.

Run after `npm run build`:  python -I tools/keju/stills.py
Writes public/keju/*.avif, one set for the light theme (dusk) and one for the dark (night).
"""
import io
import mimetypes
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / "dist"
OUT = ROOT / "public/keju"
ORIGIN = "http://site.test"
LINES = [0.9, 1.9, 2.9, 3.9, 4.9, 5.95, 6.95]
HIDE = ".site-header,.studybar{display:none!important}.words,.under,.hud,.tag,.waiting,.first{visibility:hidden!important}.stage::before{display:none!important}"


def serve(route):
    path = route.request.url[len(ORIGIN):].split("?")[0].split("#")[0]
    f = DIST / path.lstrip("/")
    if f.is_dir():
        f = f / "index.html"
    if not f.exists():
        return route.fulfill(status=404, body="not found")
    route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": mimetypes.guess_type(f.name)[0] or "application/octet-stream"})


def save(png, name, quality):
    im = Image.open(io.BytesIO(png)).convert("RGB")
    OUT.mkdir(parents=True, exist_ok=True)
    im.save(OUT / name, "AVIF", quality=quality, speed=3)
    print(name, im.size, (OUT / name).stat().st_size)


def main():
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        for theme in ("light", "dark"):
            tail = "-night" if theme == "dark" else ""
            for kind, (w, h, dpr) in {"wide": (1440, 900, 1), "tall": (390, 760, 1.5), "line": (960, 640, 1)}.items():
                pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=dpr)
                pg.route(f"{ORIGIN}/**", serve)
                pg.add_init_script(f"try {{ localStorage.setItem('mode', '{theme}') }} catch (e) {{}}")
                pg.on("console", lambda m: m.type == "error" and print("console:", m.text))
                pg.goto(f"{ORIGIN}/research/examination-mobility/?still=1", wait_until="load")
                pg.wait_for_function("() => typeof window.__keju === 'function'", timeout=60000)
                pg.add_style_tag(content=HIDE)
                if theme == "light" and kind == "wide":
                    print(pg.evaluate("""() => { const g = document.createElement('canvas').getContext('webgl2'); const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown' }"""))
                canvas = pg.locator("[data-opening=keju] canvas")

                def shot(s, centred="false"):
                    pg.evaluate(f"window.__keju({s}, {centred})")
                    pg.wait_for_timeout(250)
                    return canvas.screenshot(type="png")

                if kind == "wide":
                    save(shot(0), f"first{tail}.avif", 58)
                elif kind == "tall":
                    save(shot(0), f"first-tall{tail}.avif", 55)
                else:
                    for i, s in enumerate(LINES, 1):
                        save(shot(s, "true"), f"still-{i}{tail}.avif", 55)
                pg.close()
        b.close()


if __name__ == "__main__":
    main()
