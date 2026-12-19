"""Full-resolution screenshots of the built site without running a server:
Playwright intercepts http://site.test/* and answers from dist/.

Usage: python -I tools/shot.py <path> <out.jpg> [width=1440] [--fold] [--dark]
  e.g. python -I tools/shot.py /styleguide/ .scratch/sg-d.jpg 1440
"""
import mimetypes
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

DIST = Path(__file__).resolve().parent.parent / "dist"
ORIGIN = "http://site.test"


def serve(route):
    path = route.request.url[len(ORIGIN):].split("?")[0].split("#")[0]
    f = DIST / path.lstrip("/")
    if f.is_dir():
        f = f / "index.html"
    if not f.exists():
        return route.fulfill(status=404, body="not found")
    ctype = mimetypes.guess_type(f.name)[0] or "application/octet-stream"
    route.fulfill(status=200, body=f.read_bytes(), headers={"content-type": ctype})


def main():
    # Pass "styleguide/" without a leading slash: Git Bash rewrites "/x" into a Windows path.
    path, out = "/" + sys.argv[1].lstrip("/"), sys.argv[2]
    width = int(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3].isdigit() else 1440
    fold = "--fold" in sys.argv
    scheme = "dark" if "--dark" in sys.argv else "light"
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge")
        # Reduced motion: screenshots show the settled page, not an entrance mid-flight.
        pg = b.new_page(viewport={"width": width, "height": 900}, device_scale_factor=1, color_scheme=scheme, reduced_motion="reduce")
        pg.route(f"{ORIGIN}/**", serve)
        if scheme == "dark":
            # The site ignores the system scheme; dark is the reader's choice, kept in localStorage.
            pg.add_init_script("try { localStorage.setItem('mode', 'dark') } catch (e) {}")
        pg.goto(ORIGIN + path, wait_until="networkidle")
        pg.evaluate("document.fonts.ready")
        if not fold:
            # Walk the page once so lazy images load, then return to the top.
            pg.evaluate("""async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); }""")
            pg.wait_for_load_state("networkidle")
        pg.wait_for_timeout(600)
        pg.screenshot(path=out, full_page=not fold, type="jpeg", quality=82)
        fams = pg.evaluate("[...new Set([...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family))]")
        print("loaded:", fams, "| height:", pg.evaluate("document.documentElement.scrollHeight"))
        b.close()


if __name__ == "__main__":
    main()
