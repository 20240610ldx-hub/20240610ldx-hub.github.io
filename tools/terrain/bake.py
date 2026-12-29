"""Bake the river landscape behind the local-governance study.

One piece of imagined ground, about the shape of the middle Yangtze and no real place: gorges in
the west, a plain in the east with a city on it, and a river that ties the two together. It is not
a map; nothing on it is to scale.

How it is made to look drawn and still sit in one light:
  - eroded twice, coarse then fine (stream power plus slope creep, erode.mjs), so the big ridges
    are worn and the gullies on them are sharp;
  - lit by a whole sky and a soft low sun, after Kennelly & Stewart's sky models for terrain and
    cities, with Brown's texture shading to bring out the drainage;
  - inked: strokes run down the fall of the slope (line integral convolution), the way hachures
    and the "hemp-fibre" strokes of ink landscapes do, and the feet of the hills fade to paper;
  - the city's own contact shadows are baked into the ground it stands on.

    python tools/terrain/bake.py [--preview]
Writes public/terrain/* and src/data/terrain.json.
"""
import gzip
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.interpolate import splev, splprep

ROOT = Path(__file__).resolve().parents[2]
W, H = 768, 384             # grid cells of the first pass, west to east by north to south
SX, SY = 24.0, 12.0         # the same ground in world units
rng = np.random.default_rng(12)


def noise(freq, seed):
    r = np.random.default_rng(seed)
    n = int(freq * 2) + 4
    g = r.standard_normal((n // 2 + 3, n + 3))
    y, x = np.mgrid[0:H, 0:W]
    return nd.map_coordinates(g, [y / H * (n // 2) + 1, x / W * n + 1], order=3, mode="nearest")


def fbm(f, seed, octv=6, ridged=False):
    a, out, w = 1.0, 0, 0
    for o in range(octv):
        n = noise(f * 2**o, seed + o)
        out = out + a * ((1 - np.abs(n)) if ridged else n)
        w += a
        a *= 0.5
    return out / w


def refine(z, k, creep, steps, base):
    """the slow part, at the size of the arrays given"""
    h, w = z.shape
    with tempfile.TemporaryDirectory() as d:
        d = Path(d)
        (d / "z").write_bytes(z.astype("<f8").tobytes())
        (d / "m").write_bytes(base.astype("u1").tobytes())
        subprocess.run(["node", str(Path(__file__).with_name("erode.mjs")), d / "z", d / "m", d / "o", str(w), str(h), str(k), str(creep), str(steps)], check=True)
        return np.frombuffer((d / "o").read_bytes(), "<f8").reshape(h, w).copy()


CTL = np.array([(-0.06, 0.40), (0.06, 0.46), (0.13, 0.60), (0.21, 0.57), (0.27, 0.43), (0.35, 0.44), (0.42, 0.60), (0.50, 0.66), (0.58, 0.54), (0.66, 0.47), (0.74, 0.58), (0.82, 0.66), (0.90, 0.55), (1.06, 0.50)])


def fields(h, w, rx, ry):
    """what is where, on a grid of any size: position, distance from midstream, plain, half width"""
    y, x = np.mgrid[0:h, 0:w]
    u, v = x / (w - 1), y / (h - 1)
    # exact distances to the river's polyline near it, so the banks are smooth at any size
    m = np.ones((h, w))
    k = 8
    a = np.interp(np.linspace(0, len(rx) - 1, len(rx) * k), np.arange(len(rx)), rx)
    b = np.interp(np.linspace(0, len(ry) - 1, len(ry) * k), np.arange(len(ry)), ry)
    from scipy.spatial import cKDTree
    dist = cKDTree(np.stack([a * SX, b * SY], 1)).query(np.stack([u.ravel() * SX, v.ravel() * SY], 1))[0].reshape(h, w)
    plain = np.clip((u - 0.40) / 0.22, 0, 1)
    plain = plain * plain * (3 - 2 * plain)
    return u, v, dist, plain, 0.10 + 0.15 * plain


def lake(u, v):
    """the plain's lakes, as a signed distance-like field in world units, positive on the water"""
    out = np.full(u.shape, -9.0)
    for cu, cv, ru, rv, turn, seed in [(0.815, 0.345, 0.95, 0.42, 0.5, 3), (0.625, 0.80, 0.80, 0.36, -0.3, 8), (0.60, 0.255, 0.42, 0.24, 0.2, 5)]:
        x, y = (u - cu) * SX, (v - cv) * SY
        x, y = x * np.cos(turn) + y * np.sin(turn), -x * np.sin(turn) + y * np.cos(turn)
        a = np.arctan2(y / rv, x / ru)
        r = np.random.default_rng(seed)
        wob = 1 + sum(r.uniform(-1, 1) * 0.42 / n * np.cos(n * a + r.uniform(0, 6.28)) for n in range(2, 8))
        d = np.hypot(x / ru, y / rv)
        out = np.maximum(out, (wob - d) * min(ru, rv) * 0.8)
    return out


def light(z, cell):
    """how dark the ink is at each point, 0..1"""
    h, w = z.shape
    gy, gx = np.gradient(nd.gaussian_filter(z, 0.8), cell)
    nz = 1 / np.sqrt(gx**2 + gy**2 + 1)
    # horizons all round: how much sky each point sees, and whether a low sun reaches it
    n = 36
    sky, sun, sw = np.zeros_like(z), np.zeros_like(z), 0
    steps = np.unique(np.round(1.5 * 1.32 ** np.arange(17)).astype(int))
    pad = int(steps.max()) + 2
    Z = np.pad(z, pad, mode="edge")
    for i in range(n):
        az = 2 * np.pi * i / n
        dx, dy = np.cos(az), np.sin(az)
        hor = np.zeros_like(z)
        for r in steps:
            ox, oy = int(round(dx * r)), int(round(dy * r))
            L = np.hypot(ox, oy) * cell
            hor = np.maximum(hor, (Z[pad + oy : pad + oy + h, pad + ox : pad + ox + w] - z) / L)
        ang = np.arctan(hor)
        # the share of a cosine-weighted sky left open in this direction
        sky += 1 - np.sin(ang) ** 2
        # a sun as wide as a hazy sky makes it, from the north-west
        da = np.angle(np.exp(1j * (az - np.arctan2(-0.42, -0.52))))
        wt = np.exp(-((da / 0.42) ** 2))
        if wt > 0.02:
            alt = 0.62
            lit = np.clip((alt - ang) / 0.22 + 0.5, 0, 1)
            lamb = np.clip((-gx * dx - gy * dy) * nz * np.cos(alt) + nz * np.sin(alt), 0, 1)
            sun += wt * lit * lamb
            sw += wt
    sky /= n
    sun /= sw
    # texture shading: the half-derivative of the ground, ridges light and gullies dark
    P = np.pad(z, ((h // 4, h // 4), (w // 8, w // 8)), mode="reflect")
    fy, fx = np.fft.fftfreq(P.shape[0]), np.fft.rfftfreq(P.shape[1])
    f = np.hypot(fy[:, None], fx[None, :])
    T = np.fft.irfft2(np.fft.rfft2(P) * f**0.9 * np.exp(-((f / 0.28) ** 2)), P.shape)[h // 4 : h // 4 + h, w // 8 : w // 8 + w]
    T = np.tanh(T / (2.2 * T.std()))
    slope = 1 - nz
    lum = 0.60 * sun / np.sin(0.62) * 0.62 + 0.52 * np.clip((sky - 0.35) / 0.65, 0, 1) + 0.13 * T * np.clip(slope * 9, 0, 1)
    return lum, gx, gy, slope


def strokes(gx, gy, k):
    """fibres of ink down the fall of the slope: noise smeared along it, at k times the grid"""
    h, w = gx.shape
    H2, W2 = h * k, w * k
    r = np.random.default_rng(3)
    N = nd.gaussian_filter(r.standard_normal((H2, W2)).astype("f4"), 0.75)
    N /= N.std()
    y, x = np.mgrid[0:H2, 0:W2].astype("f4")
    X = nd.zoom(gx, k, order=1).astype("f4")
    Y = nd.zoom(gy, k, order=1).astype("f4")
    # the fall, smoothed a little so that strokes gather and do not scatter
    X, Y = nd.gaussian_filter(X, 2.5), nd.gaussian_filter(Y, 2.5)
    L = np.hypot(X, Y) + 1e-4
    X, Y = X / L, Y / L
    out, tot = N.copy(), 1.0
    for sgn in (1, -1):
        px, py = x.copy(), y.copy()
        for i in range(1, 15):
            c = [np.clip(py, 0, H2 - 1), np.clip(px, 0, W2 - 1)]
            px += sgn * nd.map_coordinates(X, c, order=0) * 1.6
            py += sgn * nd.map_coordinates(Y, c, order=0) * 1.6
            wt = 1 - i / 15
            out += nd.map_coordinates(N, [np.clip(py, 0, H2 - 1), np.clip(px, 0, W2 - 1)], order=0) * wt
            tot += wt
    out /= out.std()
    return np.clip(out * 0.5, -1, 1)


def city(river, dist_at, water_at):
    """streets laid along the river, blocks cut into lots, lots built on: rows of
    x, z, half width, half depth, height, angle, kind (0 building, 1 site, 2 bridge deck, 3 pylon)"""
    r = np.random.default_rng(11)
    R = np.array([(a * SX, b * SY) for a, b in river])
    T = np.gradient(R, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    pick = [i for i in range(len(R)) if 0.57 < R[i, 0] / SX < 0.88]
    arc = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(R[pick], axis=0).T))])
    anchors = [pick[int(np.argmin(abs(arc - s)))] for s in np.arange(0.5, arc[-1], 1.45)]
    # each bank's quarters turn with their own reach of the river
    quarters = [(R[i], T[i], sd) for i in anchors for sd in (1, -1)]
    qc = np.array([p + sd * 1.15 * np.array([-t[1], t[0]]) for p, t, sd in quarters])
    cores = [((0.655, 0.40), 0.75, 1.0), ((0.735, 0.485), 0.62, 0.9), ((0.70, 0.635), 0.66, 0.75), ((0.79, 0.58), 0.45, 0.5)]
    occ = np.zeros((1400, 1400), bool)
    ox, oz, cell = 11.5, 0.8, 0.0085

    def free(px, pz, a, b, ang, take):
        c, s = np.cos(ang), np.sin(ang)
        n1, n2 = max(2, int(a / cell) + 1), max(2, int(b / cell) + 1)
        g1, g2 = np.meshgrid(np.linspace(-a, a, n1 * 2), np.linspace(-b, b, n2 * 2))
        i = ((pz + g1 * s + g2 * c - oz) / cell).astype(int)
        j = ((px + g1 * c - g2 * s - ox) / cell).astype(int)
        if i.min() < 0 or j.min() < 0 or i.max() >= 1400 or j.max() >= 1400 or occ[i, j].any():
            return False
        if take:
            occ[i, j] = True
        return True

    rows = []

    def core(x, z):
        return max(k * np.exp(-(((x - a * SX) ** 2 + (z - b * SY) ** 2) / rad**2)) for (a, b), rad, k in cores)

    def reach(x, z):
        return np.exp(-((np.hypot((x - 0.70 * SX) * 0.80, z - 0.50 * SY) / 2.55) ** 2))

    # bridges first, so that nothing is built in their way
    for i in [int(np.argmin(abs(R[:, 0] / SX - a))) for a in (0.612, 0.700, 0.792)]:
        p, t = R[i], T[i]
        ang = np.arctan2(t[0], -t[1])
        free(p[0], p[1], 0.62, 0.05, ang, True)
        rows.append((p[0], p[1], 0.56, 0.016, 0.055, ang, 2))
        n = np.array([-t[1], t[0]])
        for sd in (-1, 1):
            rows.append((*(p + n * sd * 0.155), 0.012, 0.02, 0.27, ang, 3))
    BW, BD, ST = 0.36, 0.22, 0.040
    for q, (p, t, sd) in enumerate(quarters):
        n = np.array([-t[1], t[0]]) * sd
        ang = float(np.arctan2(t[1], t[0]))
        for iy in range(0, 14):
            for ix in range(-9, 10):
                bx = ix * (BW + ST) + (ix // 4) * 0.035
                by = 0.36 + BD / 2 + iy * (BD + ST) + (iy // 3) * 0.035
                cx, cz = p + t * bx + n * by
                if np.argmin(np.hypot(*(qc - (cx, cz)).T)) != q:
                    continue
                d, wet = dist_at(cx, cz), water_at(cx, cz)
                dens = reach(cx, cz)
                if d < 0.36 or wet > -0.13 or dens < 0.10 or r.random() > dens * 2.6 + 0.12:
                    continue
                if r.random() < 0.055:
                    continue                                   # a square, a park
                # the block is halved until the lots are the size of buildings
                lots, todo = [], [(-BW / 2, -BD / 2, BW / 2, BD / 2)]
                while todo:
                    a0, b0, a1, b1 = todo.pop()
                    w0, d0 = a1 - a0, b1 - b0
                    if max(w0, d0) < 0.10 + 0.07 * r.random() or (max(w0, d0) < 0.2 and r.random() < 0.25):
                        lots.append((a0, b0, a1, b1))
                    elif w0 > d0:
                        m = a0 + w0 * r.uniform(0.38, 0.62)
                        todo += [(a0, b0, m, b1), (m, b0, a1, b1)]
                    else:
                        m = b0 + d0 * r.uniform(0.38, 0.62)
                        todo += [(a0, b0, a1, m), (a0, m, a1, b1)]
                k = core(cx, cz)
                for a0, b0, a1, b1 in lots:
                    if r.random() < 0.07 + 0.25 * (1 - min(1, dens * 1.6)):
                        continue
                    gap = 0.008 + 0.006 * r.random()
                    hw, hd = (a1 - a0) / 2 - gap, (b1 - b0) / 2 - gap
                    if min(hw, hd) < 0.012:
                        continue
                    lx, ly = (a0 + a1) / 2, (b0 + b1) / 2
                    x, z = np.array([cx, cz]) + t * lx + n * ly
                    if dist_at(x, z) < 0.33 or water_at(x, z) > -0.06 or not free(x, z, hw * 0.92, hd * 0.92, ang, True):
                        continue
                    h = 0.026 + 0.05 * r.random() ** 1.5 + 0.05 * dens * r.random()
                    if r.random() < 0.09 and k < 0.75:
                        rows.append((x, z, hw, hd, 0.018 + 0.03 * r.random(), ang, 1))
                        continue
                    if r.random() < k * 0.62:
                        # a tower on its podium
                        rows.append((x, z, hw, hd, 0.035 + 0.02 * r.random(), ang, 0))
                        f = r.uniform(0.52, 0.72)
                        s2 = min(hw, hd) * f + 0.004
                        rows.append((x, z, min(hw * f, s2 * 1.5), min(hd * f, s2 * 1.5), 0.12 + 0.50 * k * r.random() ** 1.3 + 0.10 * k, ang, 0))
                    elif min(hw, hd) > 0.03 and r.random() < 0.3:
                        # slabs in a row, as housing is built
                        m = 3 if max(hw, hd) > 0.055 else 2
                        for i in range(m):
                            o = (i - (m - 1) / 2) * 2 * hw / m
                            px, pz = np.array([x, z]) + t * o
                            rows.append((px, pz, hw / m * 0.55, hd, h * 1.25 + 0.01, ang, 0))
                    else:
                        rows.append((x, z, hw, hd, h, ang, 0))
                        if h > 0.06 and r.random() < 0.5:
                            rows.append((x + t[0] * hw * 0.3, z + t[1] * hw * 0.3, hw * 0.4, hd * 0.5, h * 1.22, ang, 0))
    return rows


def main():
    tck, _ = splprep(CTL.T, s=0)
    t = np.linspace(0, 1, 1600)
    rx, ry = splev(t, tck)
    u, v, dist, plain, half = fields(H, W, rx, ry)
    # uplift: a ridged massif in the west, some far hills north of the plain
    m = fbm(2.6, 40, 6, True) * 0.9 + 0.55 * fbm(1.4, 7, 3)
    m = (m - m.min()) / (m.max() - m.min())
    peak = np.exp(-(((u - 0.20) / 0.11) ** 2 + ((v - 0.17) / 0.17) ** 2)) * 1.15 + np.exp(-(((u - 0.33) / 0.08) ** 2 + ((v - 0.12) / 0.13) ** 2)) * 0.6
    z = (0.35 + 1.5 * m**1.5 + 1.4 * peak * (0.5 + 0.6 * m)) * (1 - plain) * np.clip((dist - half * 0.8) / 0.55, 0, 1) ** 0.8
    z += plain * 0.5 * np.clip((0.26 - v) / 0.2, 0, 1) ** 1.6 * (0.35 + m)
    z += plain * 0.12 * np.clip((v - 0.86) / 0.14, 0, 1) * m
    z = z * (W / SX) * 0.92                                   # heights in cells while eroding
    base = dist < half
    z[base] = 0
    z = refine(z.astype(np.float64), 0.034, 0.11, 130, base)
    # again at twice the grain: gullies on the slopes the first pass left smooth
    z = np.maximum(nd.zoom(z, 2, order=3), 0) * 2
    h2, w2 = z.shape
    u, v, dist, plain, half = fields(h2, w2, rx, ry)
    base = dist < half
    rough = nd.zoom(fbm(22, 90, 4), 2, order=3)
    z += rough * 1.5 * np.clip(z / 14, 0, 1)
    z[base] = 0
    z = refine(z, 0.021, 0.10, 60, base)
    z = z / (w2 / SX) * 1.12
    z += 0.010 * np.clip(rough, -1, 1) * np.clip((dist - half) / 0.3, 0, 1) * (1 - plain)
    lk = lake(u, v) * (plain > 0.7)
    lk[plain <= 0.7] = -9
    wet = np.maximum(half - dist, lk)                          # positive on water, world units
    # banks: a short beach, then the slope
    z = np.where(wet > -0.10, np.minimum(z, np.maximum(0, -wet) * 0.30 + np.maximum(0, -wet - 0.05) * 3), z)
    z = nd.gaussian_filter(z, 0.6)
    z[wet > 0] = -0.003                                        # all but level with its banks, or the mesh would notch them
    cell = SX / w2

    lum, gx, gy, slope = light(z, cell)
    hills = np.clip(slope * 16, 0, 1)
    lum = np.where(z > 0.004, lum, lum.max())
    lo, hi = np.percentile(lum[z > 0.05], [1.5, 96])
    dark = np.clip((hi - lum) / (hi - lo), 0, 1)
    # the feet of the hills fade to paper, as mist leaves them in an ink landscape
    foot = np.clip(z / 0.42, 0, 1)
    dark *= 0.50 + 0.50 * foot * foot * (3 - 2 * foot)
    S = strokes(gx, gy, 2)
    D = nd.zoom(dark, 2, order=1)
    st = nd.zoom(np.clip(slope * 5.5, 0, 1), 2, order=1)
    ink = D**1.18 * (1 + 0.34 * S * st) + 0.055 * np.clip(S, 0, 1) * st
    ink = np.clip(ink * 0.92, 0, 1)

    # the city, and the shade it lays on its own ground
    def look(a):
        return lambda x, y: a[min(h2 - 1, max(0, int(round(y / SY * (h2 - 1))))), min(w2 - 1, max(0, int(round(x / SX * (w2 - 1)))))]
    river = [[round(float(a), 4), round(float(b), 4)] for a, b in zip(rx[::16], ry[::16])]
    rows = city([(a, b) for a, b in zip(rx[::4], ry[::4])], look(dist), look(lk))
    fine = 128                                                 # cells per world unit
    x0, z0, x1, z1 = 12.0, 1.5, 22.0, 10.5
    G = np.zeros((int((z1 - z0) * fine), int((x1 - x0) * fine)))
    for x, y, hw, hd, hh, ang, kind in rows:
        if kind == 2:
            continue
        R = int((hw + hd) * fine) + 3
        ci, cj = int((y - z0) * fine), int((x - x0) * fine)
        i, j = np.mgrid[ci - R : ci + R + 1, cj - R : cj + R + 1]
        ok = (i >= 0) & (j >= 0) & (i < G.shape[0]) & (j < G.shape[1])
        i, j = i[ok], j[ok]
        dx, dy = (j + 0.5) / fine + x0 - x, (i + 0.5) / fine + z0 - y
        a, b = dx * np.cos(ang) + dy * np.sin(ang), -dx * np.sin(ang) + dy * np.cos(ang)
        cov = np.clip((hw - abs(a)) * fine + 0.5, 0, 1) * np.clip((hd - abs(b)) * fine + 0.5, 0, 1)
        G[i, j] = np.maximum(G[i, j], cov * hh)
    ao = 0
    for s, k in ((1.6, 0.30), (4, 0.32), (10, 0.26), (26, 0.20)):
        ao = ao + k * np.clip(nd.gaussian_filter(G, s) / (s / fine * 1.5), 0, 1)
    ao = np.clip(ao, 0, 1)

    out = ROOT / "public" / "terrain"
    out.mkdir(parents=True, exist_ok=True)
    for f in out.iterdir():
        f.unlink()
    zmin, zmax = float(z.min()), float(z.max())
    hh = nd.gaussian_filter(z, 0.7)[::2, ::2]
    hh = np.concatenate([hh, z[-1:, ::2]], 0)[: h2 // 2]
    q = np.round((hh - zmin) / (zmax - zmin) * 8191).clip(0, 8191).astype(np.int64)   # thirteen bits
    # each height as its step from a guess (left + up - corner), the two bytes apart, gzipped
    g = np.pad(q, ((1, 0), (1, 0)))
    dlt = (g[1:, 1:] - g[1:, :-1] - g[:-1, 1:] + g[:-1, :-1]).astype(np.int64)
    dlt = (dlt + 32768) % 65536 - 32768                       # sixteen bits, wrapping round
    zz = (((dlt << 1) ^ (dlt >> 63)) & 0xFFFF).astype("<u2")
    raw = zz.ravel().view("u1").reshape(-1, 2)
    (out / "land.gz").write_bytes(gzip.compress(raw[:, 0].tobytes() + raw[:, 1].tobytes(), 9, mtime=0))
    Image.fromarray(((1 - ink) * 255).astype("uint8")).save(out / "ink.avif", quality=52, speed=4)
    # distance from the nearest bank (water above the middle grey), and the city's shade, in one sheet
    shore = np.clip(wet / 0.25 * 0.5 + 0.5, 0, 1)
    Image.fromarray((shore * 255).round().astype("uint8")).save(out / "shore.avif", quality=82, speed=4)
    Image.fromarray((ao * 255).round().astype("uint8")).save(out / "shade.avif", quality=60, speed=4)
    B = np.array(rows)
    scale = [1600, 1600, 20000, 20000, 20000, 10000, 1]
    (out / "city.gz").write_bytes(gzip.compress(np.round(np.stack([B[:, i] * scale[i] for i in range(7)], 1)).clip(-32768, 32767).astype("<i2").tobytes(), 9, mtime=0))

    # the county's roads: from the seat on the north bank to its villages, each by the way that
    # climbs least, so they share trunks and switch back up the slopes as mountain roads do
    q = 6
    zr, dd = nd.gaussian_filter(z, 2)[::q, ::q], dist[::q, ::q]
    hr, wr = zr.shape
    idx = np.arange(hr * wr).reshape(hr, wr)
    ii, jj, cc = [], [], []
    for di, dj in [(0, 1), (1, 0), (1, 1), (1, -1), (1, 2), (2, 1), (1, -2), (2, -1)]:
        a = idx[max(0, -di) : hr - di, max(0, -dj) : wr - max(0, dj)]
        b = idx[di:, max(0, dj) : wr - max(0, -dj)]
        L = np.hypot(di, dj) * cell * q
        sl = np.abs(zr.ravel()[a.ravel()] - zr.ravel()[b.ravel()]) / L
        wetr = (dd.ravel()[a.ravel()] < 0.135) | (dd.ravel()[b.ravel()] < 0.135)
        ii.append(a.ravel()); jj.append(b.ravel()); cc.append(L * (1 + (sl * 5.0) ** 2) * np.where(wetr, 14, 1))
    gr = csr_matrix((np.concatenate(cc), (np.concatenate(ii), np.concatenate(jj))), shape=(hr * wr,) * 2)
    seat = min(range(len(rx)), key=lambda k: abs(rx[k] - 0.245))
    si, sj = int((ry[seat] - 0.055) * (hr - 1)), int(rx[seat] * (wr - 1))
    far, prev = dijkstra(gr, directed=False, indices=idx[si, sj], return_predecessors=True)
    r2 = np.random.default_rng(4)
    used, roads = np.zeros(hr * wr, bool), []
    want, tries, ends = 58, 0, []
    while len(roads) < want and tries < 6000:
        tries += 1
        a, b = r2.uniform(0.05, 0.42), r2.uniform(0.10, 0.93)
        i, j = int(b * (hr - 1)), int(a * (wr - 1))
        if not 0.05 < zr[i, j] < 1.15 or dd[i, j] < 0.3 or any(np.hypot(i - m, j - n) < 7.5 for m, n in ends):
            continue
        ends.append((i, j))
        k, path = idx[i, j], []
        while k >= 0:
            path.append(int(k))
            if used[k]:
                break
            used[k] = True
            k = prev[k]
        if len(path) < 4:
            continue
        P = np.array([(k % wr, k // wr) for k in path[::-1]], float)
        P = np.stack([nd.gaussian_filter1d(P[:, c], 1.1, mode="nearest") for c in (0, 1)], 1)
        roads.append({"d": round(float(far[path[-1]]), 2), "p": [round(float(v), 4) for v in (P / (wr - 1, hr - 1)).ravel()]})
    meta = {"w": hh.shape[1], "h": hh.shape[0], "sx": SX, "sy": SY, "zmin": round(zmin, 4), "zmax": round(zmax, 4), "shade": [x0, z0, x1, z1], "city": scale, "river": river, "seat": [round(sj / (wr - 1), 4), round(si / (hr - 1), 4)], "roads": roads}
    (ROOT / "src" / "data" / "terrain.json").write_text(json.dumps(meta) + "\n", encoding="utf8", newline="\n")
    print({k: v for k, v in meta.items() if k not in ("river", "roads")}, len(roads), "roads", len(rows), "boxes", [f.name + " %dKB" % (f.stat().st_size // 1024) for f in out.iterdir()])
    if "--preview" in sys.argv:
        Image.fromarray(((1 - ink) * 255).astype("uint8")).save(ROOT / ".scratch" / "terrain-ink.png")
        Image.fromarray(((1 - ao * 0.8) * 255).astype("uint8")).save(ROOT / ".scratch" / "terrain-city.png")


main()
