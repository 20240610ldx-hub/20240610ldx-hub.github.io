"""The layout article's grid figure: this site's home page with its column grid drawn over it,
at 1440 px (12 columns) and 390 px (4 columns), framed like the other article figures.

    npm run build && python -I tools/gridshot.py

Screenshots are taken from dist/ (no server), with the grid read from the page's own CSS
variables, then composed with the ivory-figures helper into
public/figures/learning-layout-from-anthropic/grid-<lang>.png.
"""
from __future__ import annotations

import sys
from pathlib import Path

import matplotlib.image as mpimg
from matplotlib.patches import Rectangle

sys.path.insert(0, str(Path(__file__).resolve().parent))
from figures import W, ip, save  # noqa: E402
from shot import ORIGIN, serve  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
TMP = ROOT / ".scratch" / "gridshot"

# Draw the columns the page itself declares: --grid-columns, --grid-margin, --grid-gutter, --grid-max.
OVERLAY = """() => {
  const css = getComputedStyle(document.documentElement);
  const n = parseInt(css.getPropertyValue('--grid-columns'));
  const m = parseFloat(css.getPropertyValue('--grid-margin'));
  const g = parseFloat(css.getPropertyValue('--grid-gutter'));
  const max = parseFloat(css.getPropertyValue('--grid-max'));
  const vw = document.documentElement.clientWidth;
  const inner = Math.min(vw, max) - 2 * m;
  const left = (vw - Math.min(vw, max)) / 2 + m;
  const col = (inner - (n - 1) * g) / n;
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:99999';
  for (let i = 0; i < n; i++) {
    const c = document.createElement('div');
    c.style.cssText = `position:absolute;top:0;bottom:0;left:${left + i * (col + g)}px;width:${col}px;` +
      'background:rgba(217,119,87,.13);box-shadow:inset 1px 0 rgba(217,119,87,.55),inset -1px 0 rgba(217,119,87,.55)';
    box.appendChild(c);
  }
  document.body.appendChild(box);
  return {n, m, g, col: Math.round(col * 10) / 10};
}"""


def capture(lang):
    TMP.mkdir(parents=True, exist_ok=True)
    path = "/" if lang == "zh" else "/en/"
    info = {}
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge")
        for name, (w, h) in {"desk": (1440, 900), "phone": (390, 844)}.items():
            pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=2, reduced_motion="reduce")
            pg.route(f"{ORIGIN}/**", serve)
            pg.goto(ORIGIN + path, wait_until="networkidle")
            pg.evaluate("document.fonts.ready")
            pg.wait_for_timeout(500)
            info[name] = pg.evaluate(OVERLAY)
            pg.screenshot(path=str(TMP / f"{name}-{lang}.png"))
            pg.close()
        b.close()
    return info


def compose(lang, info):
    zh = lang == "zh"
    ip.use("index", lang=lang)
    f = ip.FAM["index"]
    fig, _ = ip.figure("同一套网格，两种宽度" if zh else "One grid, two widths", size=(W, 4.9),
                       margins={"left": 0.3, "right": 0.3, "bottom": 0.62, "top": 0.25})
    fig.axes[0].remove()
    # Place both screenshots at the same height inside the panel.
    h = 3.0
    dw, pw, gap = h * 1440 / 900, h * 390 / 844, 0.42
    x0 = (W - (dw + gap + pw)) / 2
    y0 = 0.9
    H = 4.9
    for (name, w), x in zip((("desk", dw), ("phone", pw)), (x0, x0 + dw + gap)):
        ax = fig.add_axes([x / W, y0 / H, w / W, h / H])
        ax.imshow(mpimg.imread(TMP / f"{name}-{lang}.png"))
        ax.set_axis_off()
        ax.add_patch(Rectangle((0, 0), 1, 1, transform=ax.transAxes,
                                       fill=False, ec=ip.N["slate-250"], lw=0.8, clip_on=False))
        i = info[name]
        width = 1440 if name == "desk" else 390
        sep = " · " if name == "desk" else "\n"
        label = (f"{width} px · {i['n']} 列{sep}页边 {i['m']:g} · 栏距 {i['g']:g}" if zh
                 else f"{width} px · {i['n']} columns{sep}margin {i['m']:g} · gutter {i['g']:g}")
        fig.text((x + w / 2) / W, (y0 - 0.2) / H, label, ha="center", va="top", fontsize=9.5, color=f["muted"], linespacing=1.5)
    save(fig, "learning-layout-from-anthropic", "grid", lang)


if __name__ == "__main__":
    for lang in sys.argv[1:] or ["zh", "en"]:
        compose(lang, capture(lang))
