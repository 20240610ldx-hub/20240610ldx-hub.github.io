"""The still pictures, and the first ones by day and night: the renderer's own frames without words, saved as AVIF. Needs the dev
server on port 4331 and Playwright with Edge. python tools/grain/stills.py public/grain [first]"""
import sys, io, pathlib, base64
from PIL import Image
from playwright.sync_api import sync_playwright
out = pathlib.Path(sys.argv[1]); out.mkdir(exist_ok=True, parents=True)
JS = """async ([pose, f, secs, w, h, dpr]) => { const g = document.querySelector('[data-grain]').grain, s = document.getElementById('grain-' + pose), r = document.querySelector('[data-grain]').getBoundingClientRect().top + scrollY - 60;
  scrollTo({ top: r + (Number(s.style.getPropertyValue('--at')) + f * Number(s.style.getPropertyValue('--span'))) * innerHeight, behavior: 'instant' }); await new Promise(k => setTimeout(k, 150)); g.finish(secs);
  const V = g.V; V.size(V.W, V.H, dpr); V.signs = []; V.render(); return V.canvas.toDataURL('image/png') }"""
# the first picture: the bare pole before any grain has come, seen from where the reader will see it, but taking in more
FIRST = """async ([w, h, dpr, eye, wide, night]) => { const g = document.querySelector('[data-grain]').grain, V = g.V; document.documentElement.dataset.mode = night ? 'dark' : 'light'; await new Promise(k => setTimeout(k, 200));
  g.heap.from = 0; g.heap.to = 99; g.heap.on.fill(0); g.heap.set(1949, 0, 1e6, true); g.heap.on.fill(0); V.signs = []; V.lines.length = 0; V.pad = 40.6; V.foot = [40.6, 0]; V.tilt = 0; V.time = 0; V.hour = .03; V.wide = wide; V.eye = eye; V.size(w, h, dpr); V.fresh(); V.render(); return V.canvas.toDataURL('image/png') }"""
def first(b, name, view, w, h, dpr, eye, wide, q, width):
    c = b.new_context(viewport={"width": view[0], "height": view[1]}); pg = c.new_page(); pg.goto("http://127.0.0.1:4331/research/grain-moves-north/", wait_until="load"); pg.wait_for_selector("[data-grain][data-lettered]"); pg.wait_for_timeout(300)
    for night in (False, True):
        im = Image.open(io.BytesIO(base64.b64decode(pg.evaluate(FIRST, [w, h, dpr, eye, wide, night]).split(",")[1]))).convert("RGB")
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS); f = out / f"{name}{'-night' if night else ''}.avif"; im.save(f, quality=q, speed=3); print(f.name, im.size, f.stat().st_size)
    c.close()
def shot(b, w, h, dpr, jobs, mobile=False):
    c = b.new_context(viewport={"width": w, "height": h + 60}, device_scale_factor=dpr); pg = c.new_page(); pg.goto("http://127.0.0.1:4331/research/grain-moves-north/", wait_until="load"); pg.wait_for_selector("[data-grain][data-lettered]"); pg.wait_for_timeout(300)
    for name, pose, f, secs, q, width in jobs:
        im = Image.open(io.BytesIO(base64.b64decode(pg.evaluate(JS, [pose, f, secs, w, h, dpr]).split(",")[1]))).convert("RGB")
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS); im.save(out / f"{name}.avif", quality=q, speed=4); print(name, im.size, (out / f"{name}.avif").stat().st_size)
    c.close()
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True, args=["--use-angle=d3d11", "--ignore-gpu-blocklist", "--force_high_performance_gpu"])
    if "first" not in sys.argv: shot(b, 1440, 810, 1.5, [("still-rain", "rain", .5, 8, 50, 1600), ("still-south", "south", .7, 8, 50, 1600), ("still-north", "north", .74, 8, 50, 1600), ("still-now", "now", .95, 8, 50, 1600), ("still-deal", "deal", .5, 3.4, 50, 1600)])
    # 45.6 degrees by 27, from as far away as a window 19.4 degrees high is seen; for the phone 34 by 73.9, its foot 8.6 below the pole
    first(b, "first", (1520, 960), 1520, 900, 1.6, {"x": 32.6, "y": 19.4 * .115, "w": 19.4 * 45.6 / 27, "pitch": .26, "yaw": 0}, 27 / 19.4, 34, 1520)
    first(b, "first-phone", (390, 844), 390, 848, 2, {"x": 32.8, "y": 73.9 / 2 - 8.6, "w": 34, "pitch": .26, "yaw": 0}, 1, 42, 640)
    b.close()
