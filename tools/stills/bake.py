"""The stills of the two drawn landscapes (public/stills, shown by components/home/), taken from the studies' own
WebGL openings, so the page shows them without running them.

  python tools/stills/bake.py [name ...]      needs Edge or Chrome, Playwright, Pillow, numpy

The heat field is drawn twice, on black and on white paper, and what differs between the two is how
much paper shows through: the sky comes out transparent, and one file sits on any ground. The ink
landscape is paper all over (its cover would weigh more than the picture), so it is drawn on the
page's own paper. The roads are kept apart, as a mask the page can colour and let grow.
Each file is kept under LIMIT by stepping its quality down."""
import base64, io, mimetypes, subprocess, sys
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / "public" / "stills"
JS = ROOT / ".scratch" / "studio.js"
HEAT = [dict(ink="#4a4843", sky="#1f5fae", leaf="#3f7a34", straw="#b98a2e"), dict(ink="#d8d4c7", sky="#8cc0f0", leaf="#a6cf86", straw="#e0bb6a")]
LAND = [dict(ink="#55534e", sky="#3a74b8", clay="#c8522f"), dict(ink="#bdb9ac", sky="#7fb1e2", clay="#e58a66")]
# the third step of the study's opening (data/forms/heat.ts): the orchard beside the hot blocks
CITY = dict(eye=[4.95, 1.6, 8.0], at=[7.6, 0.28, 5.7], farms=1, swap=1, stand=1)
GORGE = dict(eye=[8.6, 3.1, 9.0], at=[5.3, 0.35, 4.9])

SHOTS = {}
for night, mode in enumerate(["day", "night"]):
    # the town keeps a little of its day at night, or nothing of it could be read
    for scan, what, dark in ((0, "town", 0.62), (1, "heat", 1)):
        SHOTS[f"{what}-{mode}"] = ("heat", dict(w=1280, h=640, ss=1.25, shift=[0.04, -0.07], fov=0.60), {**CITY, "scan": scan}, night * dark)
        SHOTS[f"{what}-{mode}-sm"] = ("heat", dict(w=360, h=380, ss=2.4, shift=[0.02, -0.02], fov=0.74), {**CITY, "scan": scan}, night * dark)
    SHOTS[f"gorge-{mode}"] = ("land", dict(w=960, h=640, ss=1.5, shift=[0.04, 0.02], fov=0.68), GORGE, night)
LIMIT = 118 * 1024
# the paper under the ink: the page's by day and by night
PAPER = {"gorge-day": "#faf9f5", "gorge-night": "#21201e"}


def serve(r):
    p = r.request.url.split("still.test", 1)[1].split("?")[0]
    if p == "/":
        return r.fulfill(status=200, body="<!doctype html><body></body>", headers={"content-type": "text/html"})
    f = ROOT / "public" / p.lstrip("/")
    r.fulfill(status=200, body=f.read_bytes(), headers={"content-type": mimetypes.guess_type(f.name)[0] or "application/octet-stream"})


def main():
    want = sys.argv[1:] or list(SHOTS)
    subprocess.run(["node", str(HERE / "bundle.mjs"), str(JS)], check=True, cwd=ROOT)
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge", args=["--use-angle=d3d11"])
        pg = b.new_page(viewport={"width": 1600, "height": 1000})
        pg.on("pageerror", lambda e: print("error", e))
        pg.route("http://still.test/**", serve)
        pg.goto("http://still.test/")
        pg.add_script_tag(path=str(JS))

        def take(kind, o, view, night, paper, places=()):
            tones = {**(HEAT if kind == "heat" else LAND)[night > 0], "paper": paper}
            r = pg.evaluate("([f,o,v,a]) => window[f](o,v,a)", [kind, {**o, "tones": tones, "night": night}, view, list(places)])
            return np.asarray(Image.open(io.BytesIO(base64.b64decode(r["png"].split(",")[1]))).convert("RGB"), np.float32) / 255, r["at"]

        def cut(kind, o, view, night):
            """the picture without its paper: colour and cover"""
            k, _ = take(kind, o, view, night, "#000000")
            w, _ = take(kind, o, view, night, "#ffffff")
            a = np.clip(1 - (w - k).mean(2), 0, 1)
            return np.where(a[..., None] > 0.004, k / np.maximum(a, 0.004)[..., None], 0).clip(0, 1), a

        for name in want:
            kind, o, view, night = SHOTS[name]
            if name in PAPER:
                c, a = take(kind, o, view, night, PAPER[name])[0], None
            else:
                c, a = cut(kind, o, view, night)
            out = OUT / f"{name}.webp"
            im = Image.fromarray(((c if a is None else np.dstack([c, a])) * 255).round().astype(np.uint8))
            for q in range(84, 20, -4):
                im.save(out, quality=q, alpha_quality=80, method=6)
                if out.stat().st_size < LIMIT:
                    break
            print(name, im.size, f"quality {q}, {out.stat().st_size / 1024:.0f} KB")
            if name.startswith("gorge") and not night:
                # what the roads add, as cover: how far each point has gone from the ink to the clay
                bare, _ = take(kind, o, view, 0, "#faf9f5")
                road, at = take(kind, o, {**view, "roads": 1}, 0, "#faf9f5", [[0.243, 0.40, 0]])
                clay = np.array([0xC8, 0x52, 0x2F], np.float32) / 255
                d = ((road - bare) * (clay - bare)).sum(2) / np.maximum(((clay - bare) ** 2).sum(2), 1e-4)
                m = np.where(np.abs(road - bare).max(2) > 0.012, d, 0).clip(0, 1)
                rgba = np.dstack([np.zeros((*m.shape, 3)), m])
                Image.fromarray((rgba * 255).round().astype(np.uint8), "RGBA").save(OUT / "roads.webp", quality=60, alpha_quality=88, method=6)
                print("roads", f"{(OUT / 'roads.webp').stat().st_size / 1024:.0f} KB", "county seat at", at[0]["x"] / o["w"], at[0]["y"] / o["h"])
        b.close()


main()
