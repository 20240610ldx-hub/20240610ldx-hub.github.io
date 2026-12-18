"""Measure specific components at 1440px: python -I tools/measure.py <url> <css-selector> [...]
Prints box metrics + key computed styles for the first 3 matches of each selector."""
import json
import sys

from playwright.sync_api import sync_playwright

JS = r"""
(sels) => sels.map(sel => ({ sel, items: [...document.querySelectorAll(sel)].slice(0, 3).map(el => {
  const s = getComputedStyle(el), r = el.getBoundingClientRect();
  const pick = ['display','fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','textTransform','color','backgroundColor','borderRadius','borderTop','borderBottom','border','padding','gap','gridTemplateColumns','maxWidth','aspectRatio','transition','boxShadow','opacity'];
  const o = { text: (el.innerText||'').trim().replace(/\s+/g,' ').slice(0,50), x: Math.round(r.left), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) };
  for (const p of pick) { const v = s[p]; if (v && v !== 'none' && v !== 'normal' && v !== '0px' && v !== 'rgba(0, 0, 0, 0)' && v !== 'all 0s ease 0s') o[p] = v.length > 90 ? v.slice(0, 90) : v; }
  o.fontFamily = (o.fontFamily||'').split(',')[0];
  return o;
}) }))
"""

url, sels = sys.argv[1], sys.argv[2:]
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    pg = b.new_page(viewport={"width": 1440, "height": 900})
    pg.goto(url, wait_until="networkidle", timeout=60000)
    pg.wait_for_timeout(1500)
    for blk in pg.evaluate(JS, sels):
        print("##", blk["sel"])
        for it in blk["items"]:
            print("  ", json.dumps(it, ensure_ascii=True))
    b.close()
