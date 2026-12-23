"""Draws the still part of the landscape in characters once, and keeps it.

python tools/ascii/bake.py
  → src/assets/ascii/shanhai.webp   the ink of the mountains, banks and title, on nothing
  → src/assets/ascii/river.json     which cells are water, as bits

Run it again after changing anything in buildTerrain() of src/scripts/ascii/shanhai.js.
"""
import base64, io, json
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
const { terrain, riverCells, cols, rows } = art.baked();
const bits = new Uint8Array(Math.ceil(riverCells.length / 8));
riverCells.forEach((v, i) => (bits[i >> 3] |= v << (i & 7)));
window.done = { png: terrain.toDataURL("image/png"), cols, rows, bits: btoa(String.fromCharCode(...bits)) };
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
art = Image.open(io.BytesIO(base64.b64decode(out.pop("png").split(",")[1])))
(ROOT / "src/assets/ascii").mkdir(exist_ok=True)
art.save(ROOT / "src/assets/ascii/shanhai.webp", quality=82, alpha_quality=90, method=6)
(ROOT / "src/assets/ascii/river.json").write_text(json.dumps(out), "utf8", newline="\n")
print(art.size, (ROOT / "src/assets/ascii/shanhai.webp").stat().st_size // 1024, "KB")
