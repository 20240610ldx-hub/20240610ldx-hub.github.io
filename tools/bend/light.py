"""Bakes the light on the First Bend's mountains (needs a graphics card, Edge and Playwright).

    python tools/bend/light.py <first-bend data folder> <work folder> main|south [samples]

The rays are traced by trace.html: a soft afternoon sun in the west-south-west, to the left of a reader
who looks north, the sky, and one bounce between slopes. The ground is lit as the relief painters
model it: the great forms and the detail are smoothed apart and laid back together, about 4 to 6.
"""
import functools, http.server, json, sys, threading
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from playwright.sync_api import sync_playwright

SRC, WORK, WHICH = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
N = int(sys.argv[4]) if len(sys.argv) > 4 else 160
UP = 1.8
WORK.mkdir(parents=True, exist_ok=True)
if WHICH == "main":
    import rasterio
    z = rasterio.open(SRC / "grid/main_30m_untouched.tif").read(1).astype("f4"); cell, out = 30.0, 2
else:
    sys.path.insert(0, str(Path(__file__).parent)); from grids import unpack
    z = unpack(SRC, "grid", "south_240")[0].astype("f4"); cell, out = 240.0, 1
g = lambda m: nd.gaussian_filter(z, m / cell)
b = .40 * z + .32 * g(max(110, cell * .6)) + .28 * g(max(420, cell * 1.6))
folder = WORK / f"trace-{WHICH}"; folder.mkdir(exist_ok=True)
(z * UP).astype("<f4").tofile(folder / "z.f32"); (b * UP * 1.12).astype("<f4").tofile(folder / "b.f32")
(folder / "index.html").write_text((Path(__file__).parent / "trace.html").read_text(encoding="utf8"), encoding="utf8")
def way(az, alt):
    a, h = np.radians(az), np.radians(alt); return [float(np.sin(a) * np.cos(h)), float(np.cos(a) * np.cos(h)), float(np.sin(h))]
got = {}
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_POST(self):
        got["px"] = self.rfile.read(int(self.headers["Content-Length"])); self.send_response(204); self.end_headers()
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=str(folder))); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    br = p.chromium.launch(channel="msedge", args=["--ignore-gpu-blocklist", "--use-angle=d3d11"]); pg = br.new_page(); pg.on("pageerror", lambda e: print("ERR", e))
    pg.goto(f"http://127.0.0.1:{srv.server_port}/")
    print(pg.evaluate("a=>load(...a)", [z.shape[1], z.shape[0], cell, out, float(z.max() * UP + 10), way(247, 33), way(318, 48)]), flush=True)
    ms = 0
    for s in range(0, N, 8): ms += pg.evaluate("a=>run(...a)", [s, 8])
    n = pg.evaluate("take()"); W, H = pg.evaluate("[W,H]"); br.close()
px = np.frombuffer(got["px"], "<f4").reshape(H, W, 4); print(f"{N} rays a cell, {ms/1000:.1f} s")
np.save(WORK / f"light-{WHICH}.npy", (px[..., :3] / px[..., 3:]).astype("f4"))
print([round(float(np.percentile(px[..., k] / px[..., 3], q)), 3) for k in range(3) for q in (2, 50, 98)])
