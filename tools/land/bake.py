"""The sentences the landscape on the home page speaks with.

npm run build && python tools/land/bake.py          after any change to a text it quotes
  → public/land/{zh,en}.json   for every place, a dozen sentences and the page each stands on

They are read from the built pages in a browser, so a sentence is only taken when a visitor can see it
there; tools/land/check.mjs then holds every build to that.
"""
import json, re
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
# pages whose sentences were picked by hand, because one taken at random would mislead or say nothing
chosen = json.loads((ROOT / "tools/land/chosen.json").read_text("utf8"))
places = json.loads((ROOT / "src/data/land-places.json").read_text("utf8"))

READ = """() => [...document.querySelectorAll('main p')]
  .filter((p) => p.checkVisibility({ visibilityProperty: true }) && !p.closest('[aria-hidden=true], figure, nav, button, svg') && !p.querySelector('math, svg, button, sup'))
  .map((p) => p.innerText.replace(/\\s+/g, ' ').trim())
  .filter((s) => /[。！？.!?][”’）)」]*$/.test(s))"""


MANY = 16
# long enough to say something, short enough to read in passing; nothing that needs the sentence before it
SIZE = {"zh": (14, 46), "en": (40, 135)}
LEAN = {"zh": r"^(这|那|它|他|她|此|其|但|而|所以|因此|于是|不过|也|还|再|第[一二三四]，|另)|[（(]见|共同的词|余弦|本研究|本文|本页|Dongxu|附录|网址|页面读于|下载页|许可|AI 辅助|Panyin|磐隐|客户|图 ?\d|表 ?\d", "en": r"^(This|That|These|Those|It|He|She|They|But|And|So|Yet|Also|Here|Then|His|Her|Their|Its|Both|The other|Shared words|Nearest neighbours)\b|please cite|cite the|This study|this page|Dongxu|appendix|licence|were read on|data files|AI tools|Panyin|client|Figure|Table"}


def sentences(text: str, lang: str):
    parts = re.findall(r"[^。！？]+[。！？]+[”’）」]*", text) if lang == "zh" else re.split(r"(?<=[a-z0-9)”][.!?])\s+(?=[A-Z“])", text)
    lo, hi = SIZE[lang]
    return [p.strip() for p in parts if lo <= len(p.strip()) <= hi and not re.search(LEAN[lang], p.strip()) and p.count("“") == p.count("”") and p.count("（") == p.count("）")]


def serve(route):
    path = route.request.url.removeprefix("http://land.test").split("?")[0]
    f = ROOT / "dist" / path.strip("/")
    f = f / "index.html" if f.is_dir() else f
    route.fulfill(path=str(f)) if f.is_file() else route.fulfill(status=404, body="")


with sync_playwright() as p:
    ctx = p.chromium.launch(channel="msedge").new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    ctx.route("**/*", serve)
    page = ctx.new_page()
    for lang in ("zh", "en"):
        out = []
        for place in places:
            got = []
            for n, path in enumerate(place["pages"]):
                page.goto(f"http://land.test{'/en' if lang == 'en' else ''}{path}")
                page.wait_for_timeout(200)
                all_ = list(dict.fromkeys(s for para in page.evaluate(READ) for s in sentences(para, lang)))
                if path in chosen:
                    said = [s for s in chosen[path][lang] if s in page.evaluate("document.querySelector('main').textContent.replace(/\\s+/g, ' ')")]
                    if len(said) < len(chosen[path][lang]):
                        raise SystemExit(f"not on {path}: {set(chosen[path][lang]) - set(said)}")
                    got += [[n, s] for s in said]
                    continue
                share = MANY // len(place["pages"])
                # from the whole length of the page, not only its beginning
                got += [[n, all_[round(i * (len(all_) - 1) / max(1, share - 1))]] for i in range(share)] if len(all_) > share else [[n, s] for s in all_]
            out.append(got)
            print(lang, place["id"], len(got))
        (ROOT / f"public/land/{lang}.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")) + "\n", "utf8", newline="\n")
