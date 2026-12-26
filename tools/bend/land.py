"""Terrain drawn as landscape: a piece of ground seen level from the side, cut open along its near edge.
The projection is parallel: across the page as measured, up the page the height times `up`, plus a little for distance,
so that heights on the cut face stay true to scale. Swiss colouring: elevation and light decide the colour together."""
import os
import numpy as np, rasterio
from scipy import ndimage as ndi
WORK = os.environ['BEND_WORK']          # the study's terrain: DEM and water in UTM 47N, and its measured lines
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
O = np.array([595366.7, 2972630.5])          # Shigu
G = ndi.gaussian_filter
hx = lambda s: np.array([int(s[i:i+2], 16) for i in (1, 3, 5)])/255.
class Dem:
    def __init__(s, path=WORK+'/dem_utm47_30m.tif', wat=WORK+'/wbm_utm47_30m.tif', box=(-22000, -62000, 34000, 40000)):
        with rasterio.open(path) as d:
            t = d.transform; c0, c1 = int((O[0]+box[0]-t.c)/30), int((O[0]+box[2]-t.c)/30); r0, r1 = int((t.f-O[1]-box[3])/30), int((t.f-O[1]-box[1])/30); w = rasterio.windows.Window(c0, r0, c1-c0, r1-r0)
            s.z = d.read(1, window=w).astype('f4'); s.e0 = t.c+c0*30+15-O[0]; s.n0 = t.f-r0*30-15-O[1]
        with rasterio.open(wat) as d: s.w = (d.read(1, window=w) > 0).astype('f4')
        s.pre = ndi.spline_filter(s.z, 3, output='f4')
    def at(s, e, n, what='z'):
        rc = [(s.n0-np.asarray(n, 'f8'))/30, (np.asarray(e, 'f8')-s.e0)/30]
        return ndi.map_coordinates(s.pre, rc, order=3, prefilter=False, mode='nearest') if what == 'z' else ndi.map_coordinates(s.w, rc, order=1, mode='nearest')
def noise(shape, sig, seed):
    r = np.random.default_rng(seed).standard_normal(shape).astype('f4'); r = G(r, sig, mode='wrap'); return r/r.std()
def streaks(z, cell, seed, length=26, sig=.6):
    """grain drawn out down the slope (line integral convolution): the ribs and gullies of a hillside"""
    g0, g1 = np.gradient(G(z, 1.6), *cell); m = np.hypot(g0, g1)+1e-6; v0, v1 = g0/m, g1/m; n = noise(z.shape, sig, seed); tot = n.copy(); R, C = np.meshgrid(np.arange(z.shape[0]), np.arange(z.shape[1]), indexing='ij')
    for sgn in (1, -1):
        r, c = R.astype('f4'), C.astype('f4')
        for k in range(length):
            a = ndi.map_coordinates(v0, [r, c], order=1, mode='nearest'); b = ndi.map_coordinates(v1, [r, c], order=1, mode='nearest'); r = r+sgn*a; c = c+sgn*b
            tot += ndi.map_coordinates(n, [r, c], order=1, mode='nearest')
    return tot/tot.std(), m
def light(z, cell, up, sun):
    """0..1 on slopes facing the sun (a unit vector along the array axes and up)"""
    g0, g1 = np.gradient(z, *cell); n = np.stack([-g0*up, -g1*up, np.ones_like(z)]); n /= np.sqrt((n**2).sum(0)); return (n*np.asarray(sun, 'f4')[:, None, None]).sum(0)
def shadow(z, cell, up, az, tan, reach):
    """how deep each point lies in cast shadow; az = direction towards the sun along the array axes"""
    st = min(cell)*1.5; best = np.full(z.shape, -1e9, 'f4'); R, C = np.meshgrid(np.arange(z.shape[0], dtype='f4'), np.arange(z.shape[1], dtype='f4'), indexing='ij'); d = st
    while d < reach:
        q = ndi.map_coordinates(z, [R+az[0]*d/cell[0], C+az[1]*d/cell[1]], order=1, mode='nearest'); np.maximum(best, q-d*tan/up, out=best); d *= 1.09; d += st*.5
    return np.clip((best-z)/60, 0, 1)
def ramp(v, stops):
    x = [a for a, _ in stops]; c = np.array([hx(b) for _, b in stops]); return np.stack([np.interp(v, x, c[:, k]) for k in range(3)], -1)
def project(y, H):
    """y[d, s]: page height of each ground point, near to far. For every page pixel, the index of the first ground met (nan = sky)."""
    M = np.maximum.accumulate(y, 0); D, S = y.shape; out = np.full((H, S), np.nan, 'f4'); rows = np.arange(H, dtype='f4')+.5
    for s in range(S):
        m = M[:, s]; k = np.searchsorted(m, rows); ok = k < D; kk = k[ok]; lo = np.maximum(kk-1, 0); a, b = m[lo], m[kk]; f = np.where(b > a, (rows[ok]-a)/np.maximum(b-a, 1e-6), 1); out[ok, s] = np.where(kk > 0, lo+f, 0)
    return out                                # row 0 is the lowest
def pick(a, D, S=None):
    """values of a[d, s] at the fractional distance found for each pixel"""
    H, W = D.shape; c = np.broadcast_to(np.arange(W, dtype='f4'), (H, W)); d = np.nan_to_num(D)
    if a.ndim == 3: return np.stack([ndi.map_coordinates(a[..., k], [d, c], order=1, mode='nearest') for k in range(a.shape[2])], -1)
    return ndi.map_coordinates(a, [d, c], order=1, mode='nearest')
mix = lambda a, b, t: a+(b-a)*np.asarray(t)[..., None]
def save(path, rgb, a, size=None, q=88):
    from PIL import Image
    im = Image.fromarray((np.clip(np.concatenate([rgb, a[..., None]], -1), 0, 1)*255+.5).astype('u1'), 'RGBA')
    if size: im = im.resize(size, Image.LANCZOS)
    im.save(path, quality=q, method=6) if path.endswith('webp') else im.save(path); return im
