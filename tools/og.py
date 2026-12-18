"""Render share cards: OG=1 npm run build, then screenshot every dist/og/<key>/ into public/og/<key>.jpg.

Usage (from the repo root): python -I tools/og.py
Afterwards run a normal `npm run build`, which skips the /og/ template pages.
"""
import os
import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from shot import DIST, ORIGIN, serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "og"


def main():
    env = {**os.environ, "OG": "1"}
    npm = shutil.which("npm") or "npm"
    subprocess.run([npm, "run", "build"], cwd=ROOT, env=env, check=True, stdout=subprocess.DEVNULL)
    keys = sorted(p.name for p in (DIST / "og").iterdir() if p.is_dir())
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge")
        pg = b.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1, color_scheme="light")
        pg.route(f"{ORIGIN}/**", serve)
        for key in keys:
            pg.goto(f"{ORIGIN}/og/{key}/", wait_until="networkidle")
            pg.evaluate("document.fonts.ready")
            pg.wait_for_timeout(300)
            pg.screenshot(path=str(OUT / f"{key}.jpg"), type="jpeg", quality=86)
            print("og", key)
        b.close()
    shutil.rmtree(DIST / "og", ignore_errors=True)


if __name__ == "__main__":
    main()
