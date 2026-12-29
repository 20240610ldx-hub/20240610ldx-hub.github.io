"""The relief's first moment as the page draws it, by day and by night: public/bend/first-day.avif, first-night.avif.
    python tools/bend/still.py [http://127.0.0.1:4321]     (with the site running)
The block stands in the middle of a 1.28:1 frame as high as the stage; Relief.astro puts it where the drawing will be."""
import base64, io, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4321"
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--ignore-gpu-blocklist"])
    for name, mode in (("day", ""), ("night", "dark")):
        g = b.new_page(viewport={"width": 1920, "height": 1060})
        g.add_init_script(f"localStorage.setItem('mode', '{mode}')")
        g.goto(base + "/research/first-bend/", wait_until="load")
        g.wait_for_function("document.querySelector('[data-relief]').relief.R.main?.w > 500", timeout=30000)
        url = g.evaluate("""(async () => { const r = document.querySelector('[data-relief]'), { R, finish } = r.relief; await finish(); R.look = { ...R.look, ox: 0 }; R.render(); return r.querySelector('canvas').toDataURL('image/png'); })()""")
        im = Image.open(io.BytesIO(base64.b64decode(url.split(",")[1]))).convert("RGB")
        w = im.height * 1.28
        out = Path("public/bend") / f"first-{name}.avif"
        im.crop((round((im.width - w) / 2), 0, round((im.width + w) / 2), im.height)).resize((1280, 1000), Image.LANCZOS).save(out, "AVIF", quality=46, speed=2)
        print(out, im.size, out.stat().st_size)
    b.close()
