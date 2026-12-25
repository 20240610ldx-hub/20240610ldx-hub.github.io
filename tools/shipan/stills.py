"""The stills of the board (public/stills/shipan-*.webp), taken from the drawing itself in the built site:
for the study's page where there is no script or no WebGL.

  python tools/shipan/stills.py dist      needs Edge, Playwright, Pillow"""
import functools, http.server, io, sys, threading
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parents[2] / "public" / "stills"
LIMIT = 120 * 1024


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=sys.argv[1]))
threading.Thread(target=srv.serve_forever, daemon=True).start()
# the board alone on a clear ground, filling the stage
BARE = """for (const e of document.querySelectorAll('body *')) { if (!e.contains(document.querySelector('[data-shipan] canvas'))) e.style.visibility = 'hidden'; e.style.background = 'transparent' }
document.querySelector('[data-shipan] canvas').style.visibility = 'visible';
document.documentElement.style.background = document.body.style.background = 'transparent';
Object.assign(document.querySelector('[data-frame=all]').style, { left: '4%', right: '4%', top: '4%', bottom: '7%' });
dispatchEvent(new Event('resize'))"""
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--ignore-gpu-blocklist", "--use-angle=d3d11"])
    for w, h, scale, tail in ((1200, 900, 1.2, ""), (390, 720, 2, "-sm")):
        for mode in ("day", "night"):
            g = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=scale, reduced_motion="reduce").new_page()
            g.goto(f"http://127.0.0.1:{srv.server_port}/research/solar-terms/", wait_until="load")
            if mode == "night":
                g.evaluate("document.documentElement.dataset.mode = 'dark'")
            g.wait_for_timeout(400)
            # the stage at the top of the window, whole
            g.evaluate("scrollTo({ top: document.querySelector('[data-shipan]').getBoundingClientRect().top + scrollY - 60, behavior: 'instant' })")
            g.wait_for_timeout(300)
            g.evaluate(BARE)
            # the frame has moved, so the board has to be fitted again
            g.evaluate("(() => { const b = document.querySelector('[data-shipan]').board; b.take(1, true); b.take(0, true); b.finish() })()")
            g.wait_for_timeout(500)
            im = Image.open(io.BytesIO(g.screenshot(omit_background=True, clip={"x": 0, "y": 60, "width": w, "height": h - 60})))
            im = im.crop(im.getchannel("A").point(lambda v: 255 * (v > 1)).getbbox())
            # the shadow runs out softly before the picture's edge, wherever the window cut it
            soft = round(26 * scale)
            across = Image.new("L", im.size)
            across.putdata([min(255, 255 * min(x, im.width - 1 - x) // soft, 255 * min(y, im.height - 1 - y) // soft) for y in range(im.height) for x in range(im.width)])
            im.putalpha(ImageChops.multiply(im.getchannel("A"), across))
            for q in range(84, 40, -6):
                f = io.BytesIO()
                im.save(f, "WEBP", quality=q, method=6)
                if f.tell() <= LIMIT:
                    break
            (OUT / f"shipan-{mode}{tail}.webp").write_bytes(f.getvalue())
            print(f"shipan-{mode}{tail}", im.size, f"q{q}", f.tell() // 1024, "KB")
    b.close()
