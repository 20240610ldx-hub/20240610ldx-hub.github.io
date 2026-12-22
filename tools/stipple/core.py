"""One grain for everything: a small vector-to-stipple renderer for the population study's scenes.

A scene is a list of flat shapes and lines, drawn back to front. Every mark on the page is the
same round dot; tone comes only from how far apart the dots sit:
  - outlines: dots every GAP px along the line;
  - faces: blue noise at a spacing chosen per face (roofs open, windows tight, doors tight);
  - ground: a very open blue noise that thins out to nothing.
Nothing is clipped geometrically. Lines and faces are sampled whole, then the dots that fall under
a later (nearer) shape are dropped, so a rule that passes behind a figure keeps its rhythm.

Units are CSS pixels of the picture at its full size; `k` is how large it will be shown
(1 = full size), so the phone edition is the same drawing with proportionally wider spacing.
"""
from __future__ import annotations

import functools
import json
import math
import re
from pathlib import Path

import numpy as np
import shapely
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parents[2]

# colour slots; the page maps them to theme colours (src/scripts/grains.ts)
INK, SOFT, HAZE, CLAY, OLIVE, SKY, FIG, KRAFT = range(8)
PREVIEW = {
    INK: (72, 71, 68), SOFT: (128, 126, 120), HAZE: (176, 174, 166), CLAY: (201, 96, 66),
    OLIVE: (98, 128, 66), SKY: (74, 124, 178), FIG: (170, 76, 120), KRAFT: (178, 132, 76),
}

GAP = 2.35       # along an outline
R = 0.93         # dot radius
TILE = 40.0      # the blue-noise tile's side, in units of its own mean spacing


@functools.lru_cache(maxsize=1)
def blue_tile():
    """A toroidal blue-noise point set, ordered so that every prefix is itself blue noise."""
    rng = np.random.default_rng(3)
    n = int(TILE * TILE / 0.78)
    p = rng.random((n, 2)) * TILE
    # a few rounds of relaxation on the torus even out the spacing without making a lattice
    for _ in range(26):
        t = cKDTree(p, boxsize=TILE)
        d, i = t.query(p, 7)
        v = p[:, None, :] - p[i[:, 1:]]
        v -= TILE * np.round(v / TILE)
        w = np.clip(1.06 - d[:, 1:], 0, None)[..., None] / np.maximum(d[:, 1:, None], 1e-6)
        p = (p + 0.42 * (v * w).sum(1)) % TILE
    # farthest-point order
    d = np.full(n, 1e9)
    order = np.empty(n, int)
    j = 0
    for m in range(n):
        order[m] = j
        v = p - p[j]
        v -= TILE * np.round(v / TILE)
        d = np.minimum(d, (v * v).sum(1))
        d[j] = -1
        j = int(np.argmax(d))
    return p[order]


def blue(bounds, spacing, seed=0):
    """Blue-noise points over a box at the given mean spacing, with each point's rank in 0..1."""
    x0, y0, x1, y1 = bounds
    t = blue_tile()
    side = TILE * spacing * 0.93
    rng = np.random.default_rng(seed)
    ox, oy = rng.random(2) * side
    ii = range(math.floor((x0 - ox) / side), math.floor((x1 - ox) / side) + 1)
    jj = range(math.floor((y0 - oy) / side), math.floor((y1 - oy) / side) + 1)
    rank = np.arange(len(t)) / len(t)
    out, rk = [], []
    for i in ii:
        for j in jj:
            q = t * (side / TILE) + (ox + i * side, oy + j * side)
            m = (q[:, 0] >= x0) & (q[:, 0] <= x1) & (q[:, 1] >= y0) & (q[:, 1] <= y1)
            out.append(q[m])
            rk.append(rank[m])
    return (np.concatenate(out), np.concatenate(rk)) if out else (np.zeros((0, 2)), np.zeros(0))


def smooth(pts, closed=False, n=14):
    """Catmull-Rom through the points."""
    p = np.asarray(pts, float)
    m = len(p)
    out = []
    for i in range(m if closed else m - 1):
        a, b, c, d = (p[(i - 1) % m], p[i], p[(i + 1) % m], p[(i + 2) % m]) if closed else (p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, m - 1)])
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t**2 + (3 * b - a - 3 * c + d) * t**3))
    if not closed:
        out.append(p[-1])
    return np.array(out)


class Scene:
    def __init__(self, name, w=620, h=700, k=1.0):
        self.name, self.w, self.h, self.k = name, w, h, k
        self.items = []   # back to front: dict(dots, cover)
        self.labels = []
        self.seed = 11
        self.box = (0, 0, w, h)   # what must fit in the space the page sets aside
        self.vig = 0              # fade the left and right edges over this many px

    # ---------- marks ----------
    def _next(self):
        self.seed += 1
        return self.seed

    def _px(self, v):
        """a spacing given in shown pixels, in drawing units"""
        return v / self.k

    def line(self, pts, c=INK, gap=GAP, a=1.0, fade=None, dash=None, r=R):
        """Evenly dotted line. fade=(in, out): shares of the length over which it comes and goes."""
        p = np.asarray(pts, float)
        seg = np.hypot(*np.diff(p, axis=0).T)
        s = np.concatenate([[0], np.cumsum(seg)])
        L = s[-1]
        if L < 0.5:
            return
        g = self._px(gap)
        m = max(1, round(L / g))
        t = np.linspace(0, L, m + 1)
        if dash:
            on, off = dash
            t = t[(t % (on + off)) < on]
        xy = np.stack([np.interp(t, s, p[:, 0]), np.interp(t, s, p[:, 1])], 1)
        al = np.full(len(xy), a)
        if fade:
            u = t / L
            if fade[0]:
                al *= np.clip(u / fade[0], 0, 1)
            if fade[1]:
                al *= np.clip((1 - u) / fade[1], 0, 1)
        self.items.append(dict(xy=xy, c=np.full(len(xy), c), a=al, r=np.full(len(xy), r), cover=None))

    def shape(self, pts, edge=INK, fill=None, fc=None, gap=GAP, a=1.0, fa=0.9, cover=True, tone=None, closed=True, pad=None):
        """A closed face. edge: outline colour or None. fill: spacing in shown px or None.
        tone(x, y) -> 0..1 thins the fill. cover: hides what lies behind it."""
        poly = Polygon(pts)
        if not poly.is_valid:
            poly = poly.buffer(0)
        self.area(poly, edge, fill, fc, gap, a, fa, cover, tone, pad)

    def area(self, poly, edge=INK, fill=None, fc=None, gap=GAP, a=1.0, fa=0.9, cover=True, tone=None, pad=None):
        if poly.is_empty:
            return
        xy, col, al = [], [], []
        parts = list(poly.geoms) if hasattr(poly, "geoms") else [poly]
        ring_pts = np.zeros((0, 2))
        if edge is not None:
            for q in parts:
                for ring in [q.exterior, *q.interiors]:
                    L = ring.length
                    m = max(3, round(L / self._px(gap)))
                    ring_pts = np.concatenate([ring_pts, shapely.get_coordinates(shapely.line_interpolate_point(ring, np.arange(m) * L / m))])
            xy.append(ring_pts)
            col.append(np.full(len(ring_pts), edge))
            al.append(np.full(len(ring_pts), a))
        if fill:
            s = self._px(fill)
            p, rk = blue(poly.bounds, s, self._next())
            m = shapely.contains_xy(poly, p[:, 0], p[:, 1])
            p, rk = p[m], rk[m]
            if tone is not None and len(p):
                p = p[rk < np.clip(tone(p[:, 0], p[:, 1]), 0, 1)]
            if len(p):
                if len(ring_pts):
                    d = cKDTree(ring_pts).query(p)[0]
                else:
                    d = np.full(len(p), 1e9)
                p = p[d > max(self._px(GAP) * 0.95, s * 0.52)]
            fcol = fc if fc is not None else (edge if edge is not None else SOFT)
            xy.append(p)
            col.append(np.full(len(p), fcol))
            al.append(np.full(len(p), fa))
        if not xy:
            xy, col, al = [np.zeros((0, 2))], [np.zeros(0, int)], [np.zeros(0)]
        n = sum(map(len, xy))
        cv = None
        if cover:
            cv = poly.buffer(self._px(1.5 if pad is None else pad), quad_segs=3) if edge is not None or pad is not None else poly.buffer(self._px(0.6), quad_segs=2)
        self.items.append(dict(xy=np.concatenate(xy), c=np.concatenate(col), a=np.concatenate(al), r=np.full(n, R), cover=cv))

    def haze(self, cx, cy, rx, ry, spacing=8.6, a=0.62, c=HAZE, power=1.0, wob=0.16, hole=None):
        """The ground: open blue noise in a soft round patch that thins out to nothing."""
        p, rk = blue((cx - rx * 1.2, cy - ry * 1.2, cx + rx * 1.2, cy + ry * 1.2), self._px(spacing), self._next())
        u, v = (p[:, 0] - cx) / rx, (p[:, 1] - cy) / ry
        th = np.arctan2(v, u)
        d = np.hypot(u, v) / (1 + wob * np.sin(2 * th + 0.7) * 0.6 + wob * np.sin(3 * th + 2.1) * 0.5)
        keep = d < 1
        if hole is not None:
            keep &= ~shapely.contains_xy(hole, p[:, 0], p[:, 1])
        p, d = p[keep], d[keep]
        al = a * np.clip((1 - d) * 2.1, 0, 1) ** power
        self.items.append(dict(xy=p, c=np.full(len(p), c), a=al, r=np.full(len(p), R * 0.92), cover=None))

    def shadow(self, poly, spacing=4.3, a=0.62, c=SOFT, fade=None):
        """A cast shadow: an open, edgeless patch on the ground."""
        p, _ = blue(poly.bounds, self._px(spacing), self._next())
        p = p[shapely.contains_xy(poly, p[:, 0], p[:, 1])]
        if not len(p):
            return
        d = shapely.distance(poly.boundary, shapely.points(p))
        al = a * np.clip(0.35 + d / max(1e-6, np.percentile(d, 85)) * 0.75, 0, 1)
        if fade is not None:
            al = al * fade(p[:, 0], p[:, 1])
        self.items.append(dict(xy=p, c=np.full(len(p), c), a=al, r=np.full(len(p), R * 0.95), cover=None))

    def label(self, x, y, zh, en, c=None, align="middle", big=False, short=None):
        self.labels.append(dict(x=x, y=y, zh=zh, en=en, tone=c, align=align, big=big, short=short))

    # ---------- people ----------
    def person(self, fig, x, y, cm, scale, mirror=False, c=INK, fc=None, a=0.95, top=None, fill=3.5, shade=True, tint=None, turn=0.0):
        """A figure from the silhouette sheets, feet at (x, y). scale: drawing units per cm.
        top: show only this share of the figure from the head down (someone behind a desk)."""
        s = cm * scale / fig["h"] / fig["body"]
        polys = []
        for L in fig["loops"]:
            q = L * s
            if mirror:
                q = q * (-1, 1)
            polys.append(Polygon(np.stack([x + q[:, 0], y - q[:, 1]], 1)).buffer(0))
        outer = polys[0]
        holes = [p for p in polys[1:] if outer.contains(p.representative_point())]
        extra = [p for p in polys[1:] if not outer.contains(p.representative_point())]
        # pinholes between limbs only read as noise at this size
        body = outer.difference(unary_union([h for h in holes if h.area > (cm * scale) ** 2 * 0.004])) if holes else outer
        body = unary_union([body, *[e for e in extra if e.area > (cm * scale) ** 2 * 0.006]])
        body = body.simplify(0.35 / self.k).buffer(0.55 / self.k, join_style=1).buffer(-0.55 / self.k, join_style=1)
        H = cm * scale
        if top is not None:
            x0, y0, x1, y1 = body.bounds
            body = body.intersection(shapely.box(x0 - 9, y0 - 9, x1 + 9, y0 + (y1 - y0) * top))
        if shade and top is None:
            sh = shapely.affinity.affine_transform(outer, [1, 0.0, 0, 0.0, 0, 0]) if False else self._cast(outer, x, y)
            self.shadow(sh, 3.9, 0.55)
        # the side away from the light carries a little more dust
        x0, y0, x1, y1 = body.bounds
        mid = (x0 + x1) / 2
        hw = max(1.0, (x1 - x0) / 2)
        self.area(body, c, fill, fc if fc is not None else c, a=a, fa=a * 0.92, tone=lambda px, py: 0.86 - 0.3 * (px - mid) / hw)
        if tint:
            pass
        return body

    def _cast(self, poly, x, y, len_=0.62, dx=-0.86, dy=-0.17):
        """The outline laid back along the ground, away from a low sun at the right."""
        c = shapely.get_coordinates(poly)
        h = y - c[:, 1]
        q = np.stack([c[:, 0] + dx * h * len_ + (c[:, 0] - x) * 0.05, y + dy * h * len_ + (c[:, 0] - x) * 0.02], 1)
        p = Polygon(q)
        return p.buffer(1.2 / self.k) if p.is_valid else p.buffer(0).buffer(1.2 / self.k)

    # ---------- plants ----------
    def tree(self, x, y, h, w=None, c=INK, fc=None, seed=0, shadow=True, trunk=0.36, dens=2.75, lean=0.0, a=0.86):
        """A round broadleaf: a flared dotted trunk under a lobed crown, darker low on the left."""
        rng = np.random.default_rng(100 + seed)
        w = w or h * 0.62
        th = h * trunk
        tw = h * 0.05
        if shadow:
            e = shapely.affinity.scale(Point(x - w * 0.75, y - h * 0.045).buffer(1), w * 0.72, h * 0.085)
            self.shadow(e, 4.2, 0.6)
        top = y - th * 1.06
        lx = x + lean * h
        trunk_poly = [(x - tw * 1.35, y), (x - tw * 0.8, y - th * 0.35), (lx - tw * 0.7, top), (lx - tw * 1.7, top - h * 0.06), (lx + tw * 1.7, top - h * 0.06), (lx + tw * 0.7, top), (x + tw * 0.8, y - th * 0.35), (x + tw * 1.35, y)]
        self.area(Polygon(smooth(trunk_poly, False, 6)).buffer(0), None, 2.35, c, fa=a)
        cy = y - th - (h - th) / 2
        ry, rx = (h - th) / 2, w / 2
        lobes = [shapely.affinity.scale(Point(lx, cy).buffer(1), rx * 0.74, ry * 0.8)]
        n = 7
        for i in range(n):
            t = 2 * math.pi * (i + rng.uniform(-0.2, 0.2)) / n
            lobes.append(Point(lx + math.cos(t) * rx * 0.6, cy + math.sin(t) * ry * 0.58).buffer(min(rx, ry) * rng.uniform(0.36, 0.5)))
        crown = unary_union(lobes)
        cut = [(rng.uniform(-0.5, 0.5) * rx + lx, rng.uniform(-0.5, 0.45) * ry + cy, rng.uniform(0.3, 0.5) * min(rx, ry)) for _ in range(5)]

        def tone(px, py):
            u, v = (px - lx) / rx, (py - cy) / ry
            t = 0.60 - 0.30 * u + 0.26 * v
            # inner masses: each clump of leaves is lit on its upper right
            for qx, qy, qr in cut:
                d = np.hypot(px - qx, py - qy) / qr
                t = t + np.where(d < 1, -0.16 * (1 - d) + 0.2 * np.where((px - qx) - (py - qy) < -qr * 0.5, d, 0), 0)
            return t

        self.area(crown, None, dens, fc if fc is not None else c, fa=a, tone=tone, pad=1.2)
        return crown

    def poplar(self, x, y, h, c=INK, a=0.8, seed=0):
        """The slim windbreak tree of the northeastern plain."""
        w = h * 0.2
        self.area(Polygon([(x - 1.3, y), (x - 1.1, y - h * 0.2), (x + 1.1, y - h * 0.2), (x + 1.3, y)]), None, 2.2, c, fa=a)
        pts = [(0, -1.0), (0.55, -0.74), (0.95, -0.46), (0.86, -0.22), (0.3, -0.1), (-0.3, -0.1), (-0.86, -0.22), (-0.95, -0.46), (-0.55, -0.74)]
        crown = Polygon(smooth([(x + u * w / 2, y + v * h) for u, v in pts], True, 6))
        self.area(crown, None, 2.7, c, fa=a, tone=lambda px, py: 0.62 - 0.55 * (px - x) / w, pad=1.0)

    # ---------- out ----------
    def dots(self):
        """All visible dots, nearest shape last: (x, y, colour, alpha, radius)."""
        out = []
        covers = []
        for it in reversed(self.items):
            p = it["xy"]
            if len(p):
                keep = np.ones(len(p), bool)
                if covers:
                    pts = shapely.points(p)
                    tree = shapely.STRtree(covers)
                    q = tree.query(pts, predicate="within")
                    keep[np.unique(q[0])] = False
                keep &= it["a"] > 0.04
                m = np.stack([p[:, 0], p[:, 1], it["c"].astype(float), it["a"], it["r"]], 1)[keep]
                out.append(m)
            if it["cover"] is not None:
                cv = it["cover"]
                covers.extend(cv.geoms if hasattr(cv, "geoms") else [cv])
        d = np.concatenate(out[::-1]) if out else np.zeros((0, 5))
        # dots of different shapes that all but coincide read as a blot: keep one
        t = cKDTree(d[:, :2])
        pairs = t.query_pairs(self._px(1.45), output_type="ndarray")
        drop = np.zeros(len(d), bool)
        for i, j in pairs:
            if not drop[i] and not drop[j]:
                drop[i if d[i, 3] < d[j, 3] else j] = True
        d = d[~drop]
        if self.vig:
            x0, _, x1, _ = self.box
            d[:, 3] *= np.clip((d[:, 0] - x0 + 6) / self.vig, 0, 1) * np.clip((x1 + 6 - d[:, 0]) / self.vig, 0, 1)
            d = d[d[:, 3] > 0.04]
        return d


# ---------- the silhouette sheets ----------
_AL = {ch: i for i, ch in enumerate("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_")}


@functools.lru_cache(maxsize=2)
def sheet(name):
    """data/adults.ts or data/kids.ts as a list of figures with their outline loops."""
    src = (ROOT / "src" / "data" / f"{name}.ts").read_text(encoding="utf8")
    figs = []
    for m in re.finditer(r'\{ w: ([\d.]+), h: ([\d.]+), ax: ([\d.]+), kind: "([^"]*)", pose: "([^"]*)", age: (\d+), body: ([\d.]+), loops: "([^"]+)"', src):
        w, h, ax, kind, pose, age, body, loops = m.groups()
        ls = []
        for s in loops.split(" "):
            a = np.array([_AL[ch] for ch in s]).reshape(-1, 4)
            ls.append(np.stack([a[:, 0] * 64 + a[:, 1] - float(ax), a[:, 2] * 64 + a[:, 3]], 1).astype(float))
        ls.sort(key=lambda l: -abs(Polygon(l).area) if len(l) > 2 else 0)
        figs.append(dict(i=len(figs), w=float(w), h=float(h), kind=kind, pose=pose, age=int(age), body=float(body), loops=[l for l in ls if len(l) > 2]))
    return figs


# ---------- files ----------
def pack(sc: Scene):
    """Six bytes a dot: x, y as sixteenths of a drawing unit over a 64-unit margin (uint16, little
    endian), colour slot, alpha. The dots are shuffled so a renderer may show any share of them."""
    d = sc.dots()
    d = d[np.random.default_rng(1).permutation(len(d))]
    b = np.zeros(len(d), dtype=[("x", "<u2"), ("y", "<u2"), ("c", "u1"), ("a", "u1")])
    b["x"] = np.clip((d[:, 0] + 64) * 16, 0, 65535).round()
    b["y"] = np.clip((d[:, 1] + 64) * 16, 0, 65535).round()
    b["c"] = d[:, 2]
    b["a"] = np.clip(d[:, 3] * 255, 0, 255).round()
    return b.tobytes(), len(d)


# ---------- preview ----------
def preview(sc: Scene, path, zoom=2.0, dark=False):
    from PIL import Image, ImageDraw, ImageFont

    d = sc.dots()
    ss = 3
    z = zoom * sc.k * ss
    W, H = int(sc.w * z), int(sc.h * z)
    bg = (24, 24, 23) if dark else (250, 249, 245)
    im = Image.new("RGB", (W, H), bg)
    g = ImageDraw.Draw(im)
    for x, y, c, a, r in d:
        col = tuple(int(b + (p - b) * a) for p, b in zip(PREVIEW[int(c)], bg))
        rr = r * zoom * ss
        g.ellipse([x * z - rr, y * z - rr, x * z + rr, y * z + rr], fill=col)
    im = im.resize((W // ss, H // ss), Image.LANCZOS)
    g = ImageDraw.Draw(im)
    f = ImageFont.truetype("C:/Windows/Fonts/msyh.ttc", int(14 * zoom))
    for l in sc.labels:
        col = PREVIEW[{"clay": CLAY, "olive": OLIVE, "sky": SKY, "fig": FIG, "kraft": KRAFT, None: INK}[l["tone"]]]
        for i, t in enumerate(l["zh"].split("\n")):
            g.text((l["x"] * zoom * sc.k, (l["y"] + 19 / sc.k * i) * zoom * sc.k), t, fill=col, font=f, anchor={"middle": "mm", "start": "lm", "end": "rm"}[l["align"]])
    x0, y0, x1, y1 = [int(q * zoom * sc.k) for q in sc.box]
    im.crop((max(0, x0), max(0, y0), x1, y1)).save(path)
    return len(d)
