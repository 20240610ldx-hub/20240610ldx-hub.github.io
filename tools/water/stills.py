"""Stills of the opening, taken from the built site (astro build first): the first picture, and one per real-time set
for readers without WebGL. They go to public/water/. The path-traced sets get theirs from film/pack.py.

    python -I tools/water/stills.py [set ...]
"""
import io, mimetypes, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DIST, OUT = ROOT / "dist", ROOT / "public/water"
ORIGIN = "http://site.test"
PLATES = {"room", "yard", "meter", "onsite", "grid", "dry", "dam"}
HIDE = "[data-water] .says,[data-water] .labels,[data-water] .ladder,[data-waiting],astro-dev-toolbar{display:none!important}"


def serve(route):
    path = route.request.url[len(ORIGIN):].split("?")[0].split("#")[0]
    f = DIST / path.lstrip("/")
    if f.is_dir():
        f = f / "index.html"
    if not f.exists():
        return route.fulfill(status=404, body="not found")
    route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": mimetypes.guess_type(f.name)[0] or "application/octet-stream"})


def shoot(el, name, quality=52, size=None):
    im = Image.open(io.BytesIO(el.screenshot(type="png"))).convert("RGB")
    if size:
        im = im.resize(size, Image.LANCZOS)
    im.save(OUT / f"{name}.avif", quality=quality)
    print(name, im.size, (OUT / f"{name}.avif").stat().st_size // 1024, "KB")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    want = set(sys.argv[1:])
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--ignore-gpu-blocklist"])
        for vw, vh, sizes in ((1280, 780, "wide"), (420, 800, "tall")):
            pg = b.new_page(viewport={"width": vw, "height": vh}, device_scale_factor=2 if sizes == "tall" else 1, reduced_motion="reduce")
            pg.route(f"{ORIGIN}/**", serve)
            pg.goto(ORIGIN + "/research/ai-water-energy/", wait_until="networkidle")
            pg.wait_for_selector("[data-water][data-full]", timeout=90000)
            pg.add_style_tag(content=HIDE)
            beats = pg.evaluate("JSON.parse(document.querySelector('[data-water-json]').textContent).beats")
            start, at, done = 0.0, [], set()
            for bt in beats:
                at.append((bt["scene"], start + bt["run"] * 0.5))
                start += bt["run"]
            box = pg.query_selector("[data-water] [data-stage]")
            for i, (scene, y) in enumerate(at):
                if scene in done or (want and scene not in want) or (i and scene in PLATES):
                    continue
                if sizes == "tall" and i:
                    break
                done.add(scene)
                pg.evaluate("y => { const r = document.querySelector('[data-water]'); const h = r.querySelector('[data-stage]').clientHeight; scrollTo(0, r.getBoundingClientRect().top + scrollY - 60 + y * h); }", y)
                pg.wait_for_timeout(1800)
                if i == 0:
                    shoot(box, "first" if sizes == "wide" else "first-tall", 50, (1280, 720) if sizes == "wide" else (630, 1110))
                if sizes == "wide":
                    shoot(box, f"still-{scene}", 48, (960, 540))
            pg.close()
        b.close()


if __name__ == "__main__":
    main()
