"""The cloth's stills (public/stills/cloth-*.webp), taken from the loom itself on a running site: for
the home page, and for the study's page where there is no script or no WebGL.

  python tools/cloth/stills.py http://127.0.0.1:4330      needs Edge, Playwright, Pillow"""
import io, sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parents[2] / "public" / "stills"
base = sys.argv[1]
LIMIT = 150 * 1024
BARE = """[...document.querySelectorAll('body *')].forEach(e=>{ if(!e.contains(document.querySelector('[data-stage] canvas'))&&!e.closest('canvas')) e.style.visibility='hidden'; e.style.background='transparent' });
document.documentElement.style.background=document.body.style.background='transparent'"""
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--ignore-gpu-blocklist", "--use-angle=d3d11"])
    for w, h, ss, tail in ((1440, 900, 1.5, ""), (390, 844, 3, "-sm")):
        for mode in ("day", "night"):
            pg = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=ss, reduced_motion="reduce").new_page()
            pg.goto(f"{base}/research/necessity-and-chance/", wait_until="domcontentloaded")
            pg.wait_for_timeout(1500)
            if mode == "night":
                pg.evaluate("document.documentElement.dataset.mode='dark'")
            pg.evaluate("scrollTo({top:document.querySelector('[data-stage]').getBoundingClientRect().top+scrollY-60,behavior:'instant'})")
            pg.wait_for_timeout(500)
            r = pg.evaluate("(()=>{const c=document.querySelector('[data-cloth]').getBoundingClientRect(),s=getComputedStyle(document.querySelector('[data-stage]'));return [c.left,c.top,c.width,72*parseFloat(s.getPropertyValue('--row'))]})()")
            pg.evaluate(BARE)
            pg.wait_for_timeout(200)
            im = Image.open(io.BytesIO(pg.screenshot(omit_background=True, clip={"x": r[0] - 4, "y": r[1] - 14, "width": r[2] + 8, "height": r[3] + 60})))
            q = 82
            while True:
                f = io.BytesIO()
                im.save(f, "WEBP", quality=q, method=6)
                if f.tell() <= LIMIT or q < 40:
                    break
                q -= 6
            (OUT / f"cloth-{mode}{tail}.webp").write_bytes(f.getvalue())
            print(f"cloth-{mode}{tail}", im.size, f"q{q}", f.tell() // 1024, "KB")
    b.close()
