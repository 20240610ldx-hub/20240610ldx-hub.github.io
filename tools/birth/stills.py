"""The pictures the opening falls back on where there is no WebGL: the standing week, taken from the built page's own
canvas with everything else transparent. Needs a build (dist/) and playwright + Pillow; no server is started.

python -I -X utf8 tools/birth/stills.py [dist] [out=public/birth]
"""
import io
import mimetypes
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DIST = Path(sys.argv[1] if len(sys.argv) > 1 else ROOT / "dist")
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else ROOT / "public" / "birth")
ORIGIN = "http://site.test"
LENS = [1.15, 1.35, 1.35, 1.45, 1.0]  # screens of scroll each line of the opening takes (scripts/birth/opening.ts)
AT = 1.92  # the week stood up, the walls at nine and one labelled
BARE = """
html, body, .birth-study, [data-opening="birth"], [data-opening="birth"] .stage, [data-opening="birth"] .art { background: transparent !important; }
[data-opening="birth"] .stage::before { display: none !important; }
.site-header, .studybar, [data-opening="birth"] :is(.words, .under, .controls, .meter, .readout) { visibility: hidden !important; }
"""
# (name, viewport, device scale, crop as fractions of the stage, width of the file, fade at left, top, right, bottom)
SHAPES = [("wide", (1440, 900), 1, (0.33, 0.06, 1.0, 0.94), 1100, (0.13, 0.07, 0.0, 0.11)),
          ("tall", (390, 844), 2, (0.0, 0.36, 1.0, 0.86), 720, (0.06, 0.12, 0.04, 0.09))]


def serve(route):
    f = DIST / route.request.url[len(ORIGIN):].split("?")[0].split("#")[0].lstrip("/")
    if f.is_dir():
        f = f / "index.html"
    if not f.exists():
        return route.fulfill(status=404, body="not found")
    ctype = "text/javascript" if f.suffix == ".js" else mimetypes.guess_type(f.name)[0] or "application/octet-stream"
    route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": ctype})


def feather(pic: Image.Image, left: float, top: float, right: float, bottom: float) -> Image.Image:
    """Let the sea run out softly at the edges of the picture instead of stopping on a straight line."""
    a = np.asarray(pic).astype(np.float32)

    def ramp(n, lo, hi):
        i = np.arange(n, dtype=np.float32)
        t = np.ones(n, dtype=np.float32)
        if lo:
            t *= np.clip(i / (lo * n), 0, 1)
        if hi:
            t *= np.clip((n - 1 - i) / (hi * n), 0, 1)
        return t * t * (3 - 2 * t)

    h, w = a.shape[:2]
    a[..., 3] *= ramp(w, left, right)[None, :] * ramp(h, top, bottom)[:, None]
    return Image.fromarray(a.round().astype(np.uint8), "RGBA")


def screens(at: float) -> float:
    k = min(int(at), len(LENS) - 1)
    return 0.55 + sum(LENS[:k]) + (at - k) * LENS[k]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
        for lang, mode, tail in (("zh", "light", ""), ("zh", "dark", "-night"), ("en", "light", ""), ("en", "dark", "-night")):
            for name, (w, h), dpr, crop, width, fade in SHAPES:
                ctx = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=dpr)
                ctx.add_init_script(f"try {{ localStorage.setItem('mode', '{mode}') }} catch (e) {{}}")
                pg = ctx.new_page()
                pg.route(f"{ORIGIN}/**", serve)
                pg.goto(f"{ORIGIN}/{'en/' if lang == 'en' else ''}research/birth-hours", wait_until="load")
                pg.keyboard.press("Shift")  # stops the auto-play
                pg.wait_for_selector('[data-opening="birth"][data-drawn]', state="attached")
                pg.add_style_tag(content=BARE)
                pg.evaluate(f"window.scrollTo(0, {screens(AT) * h})")
                pg.wait_for_timeout(2600)
                shot = Image.open(io.BytesIO(pg.screenshot(type="png", omit_background=True))).convert("RGBA")
                W, H = shot.size
                pic = shot.crop((round(crop[0] * W), round(crop[1] * H), round(crop[2] * W), round(crop[3] * H)))
                pic = feather(pic.resize((width, round(pic.height * width / pic.width)), Image.LANCZOS), *fade)
                buf = io.BytesIO()
                pic.save(buf, "avif", quality=46, speed=4)
                (OUT / f"still-{lang}-{name}{tail}.avif").write_bytes(buf.getvalue())
                print(f"still-{lang}-{name}{tail}.avif", pic.size, len(buf.getvalue()) // 1024, "KB")
                ctx.close()
        b.close()


if __name__ == "__main__":
    main()
