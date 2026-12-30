"""Works out the still part of the landscape in characters once, and keeps it.

python tools/ascii/bake.py
  → src/assets/ascii/shanhai.gz     every character of it, where it stands and how dark it is; which cells are water
  → src/assets/ascii/shanhai.webp   the same as a picture, ink on nothing: what is there before the script is, and without it

Run it again after changing anything in decide() or buildTerrain() of src/scripts/ascii/shanhai.js.
"""
import base64, gzip, io
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGE = """<!doctype html><style>@font-face{font-family:JBM;src:url(/f.woff2);font-weight:100 800}</style><canvas width=960 height=1212></canvas>
<script type=module>
import { shanhai } from "/shanhai.js";
await document.fonts.load('500 8px JBM');
const art = shanhai(document.querySelector("canvas"), { family: "JBM, monospace", scene: () => ({ phase: "day", elevation: 50, day: .4, night: 0, moon: .5 }) });
await art.ready;
const c = document.createElement("canvas"), g = c.getContext("2d");
[c.width, c.height] = [960, 1212];
art.some(g, 1, { sky: false, season: false });
const bytes = art.baked();
let text = "";
for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
window.done = { png: c.toDataURL("image/png"), bytes: btoa(text), n: art.strokes().n };
</script>"""
FILES = {"/": (PAGE.encode(), "text/html"), "/shanhai.js": (ROOT / "src/scripts/ascii/shanhai.js", "text/javascript"), "/f.woff2": (ROOT / "node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2", "font/woff2")}

def serve(route):
    hit = FILES.get(route.request.url.removeprefix("http://bake.test"))
    if not hit:
        return route.fulfill(status=404, body="")
    body, kind = hit
    route.fulfill(body=body if isinstance(body, bytes) else body.read_bytes(), content_type=kind)

with sync_playwright() as p:
    page = p.chromium.launch(channel="msedge").new_page()
    page.on("pageerror", lambda e: print("error:", e))
    page.route("**/*", serve)
    page.goto("http://bake.test/")
    page.wait_for_function("window.done", timeout=120000)
    out = page.evaluate("window.done")
OUT = ROOT / "src/assets/ascii"
art = Image.open(io.BytesIO(base64.b64decode(out["png"].split(",")[1])))
art.save(OUT / "shanhai.webp", quality=60, alpha_quality=70, method=6)
packed = gzip.compress(base64.b64decode(out["bytes"]), 9, mtime=0)
(OUT / "shanhai.gz").write_bytes(packed)
print(out["n"], "characters,", len(packed) // 1024, "KB; the picture", (OUT / "shanhai.webp").stat().st_size // 1024, "KB")
