"""Satellite colour for each layer of the opening, stitched to the same box as its terrain.

Source: Sentinel-2 cloudless 2016 by EOX (https://cloudless.eox.at), CC BY 4.0, modified Copernicus Sentinel data
2016. Only the 2016 mosaic is under that licence; later years are non-commercial. The attribution is shown on the
opening and on the download page.

Writes the stitched PNGs to <out-dir> and the page's AVIFs to public/supply/<name>-sat[-sm].avif.

usage: python -I -X utf8 imagery.py <out-dir> [names...]      (out-dir: outside the repository)
"""
import io, math, pathlib, sys, time, urllib.request
from PIL import Image

# as tools/supply/pack.py lays the layers out: west, south, east, north, tile zoom
AREAS = {  # the zoom is the lowest that still gives more pixels than pack_imagery keeps
    "port": (49.95, 26.55, 50.35, 26.83, 12),
    "coast": (49.0, 25.6, 51.4, 27.8, 10),
    "west": (47.0, 23.6, 54.3, 30.6, 8),
    "strait": (53.6, 23.6, 59.2, 28.4, 9),
    "arabia": (24.0, 6.0, 68.0, 42.0, 6),
}
SEA = (14, 40, 58)
SIZES = {"port": (1165, 640), "coast": (1024, 640), "west": (1200, 768), "strait": (1280, 768), "arabia": (1536, 896)}
SITE = pathlib.Path(__file__).resolve().parents[2] / "public/supply"
URL = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/GoogleMapsCompatible/{z}/{y}/{x}.jpg"

out = pathlib.Path(sys.argv[1]).resolve()
(out / "tiles").mkdir(parents=True, exist_ok=True)


def px(lon, lat, z):
    n = 256 * 2 ** z
    return ((lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)


def tile(z, x, y):
    f = out / "tiles" / f"{z}-{x}-{y}.jpg"
    if not f.exists():
        req = urllib.request.Request(URL.format(z=z, x=x, y=y), headers={"User-Agent": "sitegen-tiles/1.0"})
        for attempt in range(5):
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    data = r.read()
                Image.open(io.BytesIO(data)).verify()
                break
            except Exception as e:
                if attempt == 4:
                    raise
                print("retry", z, x, y, type(e).__name__, flush=True)
                time.sleep(3 * (attempt + 1))
        f.write_bytes(data)
        time.sleep(0.12)  # a free service: go gently
    im = Image.open(f)
    if im.mode == "P" or "transparency" in im.info:
        im = im.convert("RGBA")
    if im.mode == "RGBA":  # open sea with no data: fill with deep water
        base = Image.new("RGB", im.size, SEA)
        base.paste(im, mask=im.getchannel("A"))
        return base
    return im.convert("RGB")


for name in sys.argv[2:] or AREAS:
    w, s, e, n, z = AREAS[name]
    (x0, y0), (x1, y1) = px(w, n, z), px(e, s, z)
    tx0, ty0, tx1, ty1 = int(x0 // 256), int(y0 // 256), int((x1 - 1e-6) // 256), int((y1 - 1e-6) // 256)
    count = (tx1 - tx0 + 1) * (ty1 - ty0 + 1)
    print(name, "zoom", z, count, "tiles", flush=True)
    sheet = Image.new("RGB", ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256))
    for j, ty in enumerate(range(ty0, ty1 + 1)):
        for i, tx in enumerate(range(tx0, tx1 + 1)):
            sheet.paste(tile(z, tx, ty), (i * 256, j * 256))
    box = (x0 - tx0 * 256, y0 - ty0 * 256, x1 - tx0 * 256, y1 - ty0 * 256)
    size = (round(x1 - x0), round(y1 - y0))
    full = sheet.resize(size, Image.LANCZOS, box=box)
    full.save(out / f"{name}.png")
    print(name, size, flush=True)
    for width, tail in zip(SIZES[name], ("", "-sm")):
        im = full.resize((width, round(width * size[1] / size[0])), Image.LANCZOS)
        f = SITE / f"{name}-sat{tail}.avif"
        im.save(f, "avif", quality=46, speed=4)
        print(f"  {f.name} {im.size} {f.stat().st_size // 1024} KB", flush=True)
