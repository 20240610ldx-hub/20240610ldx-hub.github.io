"""Pictures for the home page (src/components/home/) taken from the studies' own openings: the scene as the page draws it,
at one of its poses, without the words.

    python tools/stills/openings.py http://localhost:4321 grain silt switchboard

Each entry: the study, the pose and how far into it, and its pictures (name, width, height, pixel ratio, quality). Day and night both.
Needs Edge and Playwright. Written to public/stills/<name>-<day|night>.avif.
"""
import io
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parents[2] / "public" / "stills"
SHOTS = {
    "grain": ("grain-moves-north", "hand", 0.6, [("grain", 1400, 760, 1.3, 58), ("grain-sm", 390, 680, 2, 55)]),
    "silt": ("yellow-river-silt", "near", 0.6, [("silt", 1200, 700, 1.25, 58)]),
    "switchboard": ("switchboard-operators", "dial", 0.7, [("switchboard", 1100, 760, 1.2, 58)]),
}
BARE = "body *{visibility:hidden!important}canvas{visibility:visible!important}astro-dev-toolbar{display:none!important}"

# the grain study letters its headings on the wall itself: only the marks on the pole are to be left
MUTE = "const f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){if(/^(\\d+°|南|北|S|N|South|North|S\\.|N\\.)$/.test(t))f.call(this,t,...a)}"

base, *names = sys.argv[1:]
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--ignore-gpu-blocklist"])
    for name in names:
        slug, pose, f, shots = SHOTS[name]
        for out, w, h, dpr, q in shots:
            for mode in ("day", "night"):
                c = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=dpr)
                g = c.new_page()
                if name == "grain":
                    g.add_init_script(MUTE)
                if mode == "night":
                    g.add_init_script("localStorage.setItem('mode','dark')")
                g.goto(f"{base}/research/{slug}/")
                g.wait_for_timeout(4000)
                at = g.evaluate(
                    "([k,f])=>{const n=document.querySelector(`[data-pose=\"${k}\"]`).dataset.say,s=[...document.querySelectorAll('.step')].map(e=>e.getBoundingClientRect().top+scrollY),e=document.querySelector('#report').getBoundingClientRect().top+scrollY-innerHeight*1.4,i=+n;return s[i]+((s[i+1]??e)-s[i])*f}",
                    [pose, f],
                )
                g.add_style_tag(content=BARE)
                y = 0
                while y < at:  # by steps, as a reader would, for what is let go on the way
                    y = min(at, y + h / 6)
                    g.evaluate("y=>scrollTo({top:y,behavior:'instant'})", y)
                    g.wait_for_timeout(50)
                g.wait_for_timeout(5000)
                box = g.evaluate("(()=>{const r=document.querySelector('[data-stage] canvas').getBoundingClientRect(),t=Math.max(0,r.top,document.querySelector('[data-studybar]')?.getBoundingClientRect().bottom??0);return {x:0,y:t,width:innerWidth,height:Math.min(innerHeight,r.bottom)-t}})()")
                m = Image.open(io.BytesIO(g.screenshot(clip=box))).convert("RGB")
                m.save(OUT / f"{out}-{mode}.avif", quality=q, speed=2)
                print(out, mode, m.size, (OUT / f"{out}-{mode}.avif").stat().st_size // 1024, "kB")
                c.close()
    b.close()
