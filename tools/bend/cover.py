"""The colour of the ground on the First Bend's mountains, before any light falls on it.

    python -I tools/bend/cover.py <first-bend data folder> <land cover folder> <work folder> main|south

The land cover is ESA WorldCover 2021 v200 (10 m, CC BY 4.0): each cell takes the shares of trees, scrub,
grass, crops, bare ground, snow and houses found in it, and each of these a colour that changes with
height, as the natural-colour maps do it. Lakes and rivers come with the terrain (the Copernicus water mask).
"""
import sys
from pathlib import Path
import numpy as np, rasterio
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject, transform_bounds
from rasterio.windows import from_bounds
from scipy import ndimage as nd
sys.path.insert(0, str(Path(__file__).parent))
from grids import unpack

hexa = lambda h: (np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255) ** 2.2
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
CLASSES = {"tree": 10, "scrub": 20, "grass": 30, "crop": 40, "town": 50, "bare": 60, "snow": 70, "water": 80, "marsh": 90, "moss": 100}
# colour at 1,800 m, 2,800 m, 3,800 m and 4,800 m
INK = {
    "tree": ("#8b8f69", "#727f5e", "#566854", "#4e6052"),
    "scrub": ("#ab9c68", "#9a9563", "#8d8a62", "#8a8668"),
    "grass": ("#beae82", "#b8ab80", "#b5a37c", "#ab9f86"),
    "crop": ("#cdc497", "#c9be92", "#c0b288", "#b7a884"),
    "town": ("#c9b39c", "#c6b19c", "#c0ae9c", "#b8aca0"),
    "bare": ("#bca98a", "#b3a48c", "#aaa197", "#a8a4a2"),
    "snow": ("#f2f5f9",) * 4, "marsh": ("#9aa777",) * 4, "moss": ("#a19a78", "#a19a78", "#a0957a", "#9c968a"),
}

def noise(shape, cell, sizes, seed=7):
    r = np.random.default_rng(seed); s = np.zeros(shape, "f4")
    for m, w in sizes:
        k = max(1, int(round(m / cell / 2))); a = r.random((shape[0] // k + 3, shape[1] // k + 3)).astype("f4")
        q = nd.gaussian_filter(nd.zoom(a, k, order=1)[: shape[0], : shape[1]], k * .6); s += w * (q - q.mean()) / q.std()
    return s

def shares(folder, T, shape, codes):
    """the share of each class in every cell of the target grid"""
    h, w = shape; out = {k: np.zeros(shape, "f4") for k in codes}
    ll = transform_bounds("EPSG:32647", "EPSG:4326", T.c, T.f + T.e * h, T.c + T.a * w, T.f, densify_pts=21)
    for f in sorted(folder.glob("*_Map.tif")):
        with rasterio.open(f) as d:
            b = d.bounds; box = (max(ll[0] - .01, b.left), max(ll[1] - .01, b.bottom), min(ll[2] + .01, b.right), min(ll[3] + .01, b.top))
            if box[0] >= box[2] or box[1] >= box[3]: continue
            n = 1 if abs(T.a) < 100 else 3
            win = from_bounds(*box, d.transform); a = d.read(1, window=win, out_shape=(int(win.height) // n, int(win.width) // n), resampling=Resampling.nearest)
            t = d.window_transform(win) * rasterio.Affine.scale(win.width / a.shape[1], win.height / a.shape[0])
            for k, code in codes.items():
                q = np.zeros(shape, "f4"); reproject((a == code).astype("f4"), q, src_transform=t, src_crs=d.crs, dst_transform=T, dst_crs="EPSG:32647", resampling=Resampling.average); out[k] += q
    return out

if __name__ == "__main__":
    SRC, LAND, WORK, WHICH = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]), sys.argv[4]
    if WHICH == "main":
        d = rasterio.open(SRC / "grid/main_30m_untouched.tif"); z = d.read(1).astype("f4"); h, w = z.shape
        z = z.reshape(h // 2, 2, w // 2, 2).mean((1, 3)); cell = 60.0; T = from_origin(d.bounds.left, d.bounds.top, cell, cell)
    else:
        z, m = unpack(SRC, "grid", "south_240"); z = z.astype("f4"); cell = 240.0; T = from_origin(*m["utm_nw_corner"], cell, cell)
    s = shares(LAND, T, z.shape, CLASSES); print({k: round(float(v.mean()), 3) for k, v in s.items()})
    n = noise(z.shape, cell, ((3200, .5), (1000, .35), (max(420, 2 * cell), .3)))
    at = np.clip((z + 130 * n - 1800) / 1000, 0, 2.999); i = at.astype(int); f = (at - i)[..., None]
    c = np.zeros(z.shape + (3,), "f4"); t = np.zeros(z.shape, "f4")
    for k, inks in INK.items():
        q = np.array([hexa(x) for x in inks], "f4"); c += s[k][..., None] * (q[i] * (1 - f) + q[i + 1] * f); t += s[k]
    c = np.where(t[..., None] > .02, c / np.maximum(t, .02)[..., None], hexa("#a9a07a"))
    # the limestone shows on the steepest high ground, whatever the season left on it
    gy, gx = np.gradient(z, cell); rock = step(.85, 1.35, np.hypot(gx, gy)) * step(2900, 3900, z) * .55
    c += (hexa("#a7a09a") - c) * rock[..., None]
    c *= (1 + .045 * n)[..., None]
    W = np.zeros(z.shape, "f4")
    with rasterio.open(SRC / "work/wbm_utm47_30m.tif") as d:
        reproject((d.read(1) > 0).astype("f4"), W, src_transform=d.transform, src_crs=d.crs, dst_transform=T, dst_crs="EPSG:32647", resampling=Resampling.average)
    np.savez_compressed(WORK / f"cover-{WHICH}.npz", c=np.clip(c, 0, 1).astype("f2"), water=np.clip(np.maximum(W, 0), 0, 1).astype("f2"), z=z, forest=s["tree"].astype("f2"))
    print(WHICH, z.shape)
