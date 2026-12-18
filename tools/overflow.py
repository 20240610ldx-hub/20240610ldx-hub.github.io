"""Find horizontal overflow in built pages across widths (serves dist/ via request interception).
Usage: python -I tools/overflow.py styleguide/ styleguide/fonts/ ...   (no leading slash)"""
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))  # -I drops the script dir
from shot import ORIGIN, serve  # noqa: E402

WIDTHS = [360, 390, 600, 768, 800, 900, 1024, 1180, 1280, 1440, 1920]
JS = r"""
() => {
  const vw = document.documentElement.clientWidth;
  const bad = [];
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width && (r.right > vw + 0.5 || r.left < -0.5)) {
      // report only the outermost offenders
      if (!bad.some(b => b.el.contains(el))) bad.push({ el, d: `${el.tagName.toLowerCase()}.${[...el.classList].join('.')} right=${Math.round(r.right)} vw=${vw}` });
    }
  }
  return { sw: document.documentElement.scrollWidth, vw, bad: bad.slice(0, 6).map(b => b.d) };
}
"""

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    for path in sys.argv[1:]:
        for w in WIDTHS:
            pg = b.new_page(viewport={"width": w, "height": 800})
            pg.route(f"{ORIGIN}/**", serve)
            pg.goto(f"{ORIGIN}/{path.lstrip('/')}", wait_until="networkidle")
            pg.evaluate("document.fonts.ready")
            r = pg.evaluate(JS)
            flag = "OVERFLOW" if r["sw"] > r["vw"] else "ok"
            print(f"/{path:<20} {w:>5}px {flag:8} {'; '.join(r['bad']) if r['bad'] else ''}")
            pg.close()
    b.close()
