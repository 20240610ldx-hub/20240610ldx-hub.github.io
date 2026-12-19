"""Print every published article to PDF: public/pdf/<lang>/<slug>.pdf.

    python -I tools/pdf.py          (from the repo root)

Builds the site, prints each article page with the print stylesheet in ArticleView.astro
(A4, tinted title band, two columns), adds a running footer (title · page), then builds again
so the "Read the PDF" button appears on pages whose PDF now exists.
"""
import html
import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from shot import DIST, ORIGIN, serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "pdf"
FOOT = """<div style="width:100%;margin:0 16mm;display:flex;justify-content:space-between;
font:7pt 'Segoe UI','Helvetica Neue',Arial,'Microsoft YaHei','PingFang SC',sans-serif;color:#73726c">
<span>{title}</span><span class="pageNumber"></span></div>"""


def build():
    npm = shutil.which("npm") or "npm"
    subprocess.run([npm, "run", "build"], cwd=ROOT, check=True, stdout=subprocess.DEVNULL)


def articles():
    for lang, base in (("zh", DIST / "writing"), ("en", DIST / "en" / "writing")):
        for d in sorted(p for p in base.iterdir() if (p / "index.html").exists()):
            yield lang, d.name, "/" + d.relative_to(DIST).as_posix() + "/"


def main():
    build()
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge")
        pg = b.new_page(color_scheme="light")
        pg.route(f"{ORIGIN}/**", serve)
        for lang, slug, path in articles():
            pg.goto(ORIGIN + path, wait_until="networkidle")
            pg.evaluate("document.fonts.ready")
            pg.emulate_media(media="print")
            title = pg.evaluate("document.querySelector('.ph-title')?.textContent ?? document.title")
            out = OUT / lang / f"{slug}.pdf"
            out.parent.mkdir(parents=True, exist_ok=True)
            pg.pdf(path=str(out), print_background=True, prefer_css_page_size=True,
                   display_header_footer=True, header_template="<span></span>",
                   footer_template=FOOT.format(title=html.escape(title)))
            pg.emulate_media(media="screen")
            print(f"pdf {lang}/{slug}  {out.stat().st_size // 1024} KB")
        b.close()
    build()


if __name__ == "__main__":
    main()
