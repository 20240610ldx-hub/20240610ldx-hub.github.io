"""stills.py <site> <out> <opening|figures>: the pictures the page falls back on, taken from its own canvases.
<site> is a running copy of the site (http://127.0.0.1:4332), <out> is public/switchboard. Needs playwright and Pillow."""
import base64, io, sys
from PIL import Image
from playwright.sync_api import sync_playwright

SITE, OUT, PART = sys.argv[1:4]
PAGE = SITE + "/research/switchboard-operators/"
SHOT = """async (y) => { const s = scrollY, t = y * innerHeight; for (let i = 1; i <= 12; i++) { scrollTo({ top: s + (t - s) * i / 12, behavior: 'instant' }); await new Promise((r) => requestAnimationFrame(r)); }
  await new Promise((r) => setTimeout(r, 2600)); const sb = document.querySelector('[data-sb]').sb, V = sb.V; V.size(V.W, V.H, devicePixelRatio); V.time = 0.1; sb.finish(); return V.gl.canvas.toDataURL('image/png'); }"""
BOARD = """([id, k]) => { const f = document.querySelector('#fig-' + id); document.querySelector('.study-report').boards.finish(); return f.querySelector(`[data-pic=${k}] canvas`).toDataURL('image/png'); }"""

def save(url, name, box=None, width=None, q=50):
    im = Image.open(io.BytesIO(base64.b64decode(url.split(",")[1])))
    W, H = im.size
    if box: im = im.crop((round(box[0] * W), round(box[1] * H), round(box[2] * W), round(box[3] * H)))
    if width: im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im = im.convert("RGBA") if im.mode == "RGBA" and im.getextrema()[3][0] < 255 else im.convert("RGB")
    b = io.BytesIO(); im.save(b, "avif", quality=q, speed=5); open(f"{OUT}/{name}.avif", "wb").write(b.getvalue()); print(name, im.size, len(b.getvalue()) // 1024, "KB", flush=True)

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--use-angle=d3d11"])
    def page(w, h, dpr, mode="light"):
        c = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=dpr); c.add_init_script(f"try {{ localStorage.setItem('mode', '{mode}') }} catch (e) {{}}")
        pg = c.new_page(); pg.goto(PAGE); pg.wait_for_selector("[data-sb][data-drawn]"); pg.wait_for_timeout(1500); return pg
    if PART == "opening":
        # what the page opens on: higher than any screen of its kind, since the opening hangs it by the board's shelf (Opening.astro)
        for mode, tail in (("light", ""), ("dark", "-night")):
            for name, w, h, dpr, width in (("first", 1440, 1152, 1, 1280), ("first-mid", 1024, 1434, 1, 900), ("first-tall", 390, 900, 2, 640)):
                pg = page(w, h + 60, dpr, mode); save(pg.evaluate(SHOT, 0), name + tail, None, width, 44); pg.close()
        pg = page(1440, 900, 1); save(pg.evaluate(SHOT, 0), "still-call", (0.36, 0, 1, 1), 1100)
        for pose, y, box in (("all", 1.75, (0, 0.13, 1, 1)), ("midnight", 2.75, (0, 0.17, 1, 1)), ("list", 3.7, (0, 0.17, 1, 1)), ("dial", 6.2, (0, 0.17, 1, 1))): save(pg.evaluate(SHOT, y), "still-" + pose, box, 1280)
    else:
        for k, pg in (("wide", page(1440, 900, 1.5)), ("tall", page(390, 844, 2))):
            pg.wait_for_function("document.querySelector('.study-report').boards"); pg.evaluate("document.querySelector('.study-report').boards.finish()"); pg.wait_for_function("document.querySelector('.study-report').boards.ready()"); pg.wait_for_timeout(1500)
            for i in ("call", "list", "decade", "cohort", "occupation", "boards", "others", "today"): save(pg.evaluate(BOARD, [i, k]), f"fig-{i}-{k}", None, None, 48)
    b.close()
