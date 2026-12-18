"""Capture reference pages: full-page screenshots (desktop + mobile) and a
design-data dump (type ramp, CSS custom properties, grids, radii, motion,
images) per page.

Usage: python -I tools/capture.py <out_dir> slug=url [slug=url ...]
Screens and raw JSON stay local (gitignored); only distilled notes are committed.
"""
import json
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

EXTRACT_JS = r"""
() => {
  const px = v => Math.round(parseFloat(v) * 100) / 100;
  const textEls = [...document.querySelectorAll('body *')].filter(el => {
    if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return false;
    return [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
  });
  const ramp = {};
  for (const el of textEls) {
    const s = getComputedStyle(el);
    const key = [s.fontFamily.split(',')[0].replace(/"/g,''), s.fontSize, s.fontWeight, s.lineHeight, s.letterSpacing, s.textTransform].join(' | ');
    if (!ramp[key]) ramp[key] = { count: 0, tags: new Set(), sample: el.innerText.trim().replace(/\s+/g,' ').slice(0, 70), color: s.color };
    ramp[key].count++; ramp[key].tags.add(el.tagName.toLowerCase());
  }
  const rampList = Object.entries(ramp).map(([k,v]) => ({ key: k, count: v.count, tags: [...v.tags].join(','), color: v.color, sample: v.sample }))
    .sort((a,b) => parseFloat(b.key.split(' | ')[1]) - parseFloat(a.key.split(' | ')[1]));

  const vars = {};
  const faces = [];
  for (const sheet of document.styleSheets) {
    let rules; try { rules = sheet.cssRules; } catch (e) { continue; }
    const walk = (rs) => { for (const r of rs) {
      if (r.cssRules && !r.selectorText) walk(r.cssRules);
      if (r.type === 5) faces.push({ family: r.style.getPropertyValue('font-family'), weight: r.style.getPropertyValue('font-weight'), style: r.style.getPropertyValue('font-style'), src: r.style.getPropertyValue('src').slice(0, 160) });
      if (r.selectorText && /(:root|^html|\[data-theme)/.test(r.selectorText)) {
        for (const p of r.style) if (p.startsWith('--')) vars[(r.selectorText.slice(0,60)) + ' ' + p] = r.style.getPropertyValue(p).trim();
      }
    }};
    walk(rules);
  }

  const counts = (fn) => { const m = {}; document.querySelectorAll('body *').forEach(el => { const v = fn(getComputedStyle(el), el); if (v) m[v] = (m[v]||0)+1; }); return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0, 25); };
  const radii = counts(s => s.borderRadius !== '0px' ? s.borderRadius : null);
  const transitions = counts(s => s.transitionDuration !== '0s' ? `${s.transitionProperty} ${s.transitionDuration} ${s.transitionTimingFunction}` : null);
  const shadows = counts(s => s.boxShadow !== 'none' ? s.boxShadow : null);
  const bgs = counts(s => s.backgroundColor !== 'rgba(0, 0, 0, 0)' ? s.backgroundColor : null);
  const colors = counts(s => s.color);
  const grids = counts((s, el) => s.display === 'grid' ? `${s.gridTemplateColumns} | gap ${s.columnGap}/${s.rowGap} | w ${Math.round(el.getBoundingClientRect().width)}` : null);
  const themes = [...document.querySelectorAll('[data-theme]')].map(el => ({ theme: el.getAttribute('data-theme'), tag: el.tagName.toLowerCase(), bg: getComputedStyle(el).backgroundColor, h: Math.round(el.getBoundingClientRect().height) })).slice(0, 40);

  const sections = [...document.querySelectorAll('main > *, main section, main > article > *')].slice(0, 40).map(el => {
    const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    return { tag: el.tagName.toLowerCase(), cls: (el.className && el.className.baseVal === undefined ? String(el.className) : '').slice(0, 80), y: Math.round(r.top + scrollY), h: Math.round(r.height), w: Math.round(r.width), x: Math.round(r.left), pt: s.paddingTop, pb: s.paddingBottom, pl: s.paddingLeft, mt: s.marginTop, bg: s.backgroundColor, theme: el.getAttribute('data-theme') };
  });

  const imgs = [...document.querySelectorAll('img')].map(im => {
    const r = im.getBoundingClientRect(); const p = im.parentElement; let bgEl = im, bg = 'rgba(0, 0, 0, 0)';
    for (let i = 0; i < 6 && bgEl; i++) { bg = getComputedStyle(bgEl).backgroundColor; if (bg !== 'rgba(0, 0, 0, 0)') break; bgEl = bgEl.parentElement; }
    return { src: im.currentSrc || im.src, alt: im.alt, nw: im.naturalWidth, nh: im.naturalHeight, w: Math.round(r.width), h: Math.round(r.height), fit: getComputedStyle(im).objectFit, radius: getComputedStyle(p).borderRadius, tileBg: bg };
  }).filter(i => i.w > 40);

  const body = getComputedStyle(document.body);
  const container = (() => { const m = document.querySelector('main'); if (!m) return null; const kids = [...m.querySelectorAll('*')].slice(0, 400); const ws = {}; kids.forEach(k => { const s = getComputedStyle(k); if (s.maxWidth !== 'none') ws[s.maxWidth] = (ws[s.maxWidth]||0)+1; }); return Object.entries(ws).sort((a,b)=>b[1]-a[1]).slice(0,12); })();

  return { url: location.href, title: document.title, docH: document.documentElement.scrollHeight,
    body: { font: body.fontFamily, size: body.fontSize, lh: body.lineHeight, color: body.color, bg: body.backgroundColor },
    ramp: rampList.slice(0, 60), vars, faces, radii, transitions, shadows, bgs, colors, grids, themes, sections, imgs, maxWidths: container };
}
"""


def autoscroll(page):
    h = page.evaluate("document.documentElement.scrollHeight")
    y = 0
    while y < h:
        y += 700
        page.evaluate(f"window.scrollTo(0, {y})")
        time.sleep(0.25)
        h = page.evaluate("document.documentElement.scrollHeight")
    page.evaluate("window.scrollTo(0, 0)")
    time.sleep(0.6)


def main():
    out = Path(sys.argv[1])
    (out / "screens").mkdir(parents=True, exist_ok=True)
    (out / "data").mkdir(parents=True, exist_ok=True)
    targets = [a.split("=", 1) for a in sys.argv[2:]]
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge")
        for slug, url in targets:
            for label, vp in (("d", {"width": 1440, "height": 900}), ("m", {"width": 390, "height": 844})):
                ctx = browser.new_context(viewport=vp, device_scale_factor=1, locale="en-US")
                page = ctx.new_page()
                try:
                    page.goto(url, wait_until="networkidle", timeout=60000)
                except Exception as e:  # noqa: BLE001
                    print(f"[warn] {slug}/{label}: {e}")
                autoscroll(page)
                page.screenshot(path=str(out / "screens" / f"{slug}-{label}.jpg"), full_page=True, type="jpeg", quality=72)
                if label == "d":
                    page.screenshot(path=str(out / "screens" / f"{slug}-fold.png"))
                    data = page.evaluate(EXTRACT_JS)
                    (out / "data" / f"{slug}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
                    print(f"[ok] {slug}: {data['title']} | docH {data['docH']} | imgs {len(data['imgs'])}")
                ctx.close()
        browser.close()


if __name__ == "__main__":
    main()
