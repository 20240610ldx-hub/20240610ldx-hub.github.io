"""The five pictures of the Liaoning population study, one per finding."""
from __future__ import annotations

import math

import numpy as np
import shapely
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union

from core import CLAY, FIG, GAP, HAZE, INK, KRAFT, OLIVE, SKY, SOFT, Scene, sheet, smooth

A = lambda i: sheet("adults")[i]
K = lambda i: sheet("kids")[i]
STATURE = [50, 75, 88, 96, 104, 110, 117, 123, 129, 134, 140, 146, 152, 158, 163, 167, 169]


def leaf(sc, x, y, ang, L, c, squash=1.0, cover=False, a=0.95):
    """One leaf: a pointed oval of a few dots along a short stalk."""
    t = np.linspace(0, 2 * math.pi, 14, endpoint=False)
    u = np.cos(t) * L
    v = np.sin(t) * L * 0.46 * (1 - 0.35 * np.cos(t))
    ca, sa = math.cos(ang), math.sin(ang)
    pts = np.stack([x + u * ca - v * sa, y + (u * sa + v * ca) * squash], 1)
    sc.area(Polygon(pts), c, 2.4, c, gap=2.2, a=a, fa=a, cover=cover, pad=0.9 if cover else None)


def fewer_people(sc: Scene):
    """Finding 01. A tree outside a block of flats, a leaf for every ten thousand people:
    62 come out on it in five years and 228 fall."""
    rng = np.random.default_rng(5)
    gx, gy = 322, 566
    P = 0.42
    sc.haze(gx - 6, gy + 4, 322, 128, spacing=8.2)
    # the tree
    trunk = [(gx - 34, gy + 4), (gx - 17, gy - 34), (gx - 15, gy - 96), (gx - 26, gy - 158), (gx - 74, gy - 214), (gx - 62, gy - 224), (gx - 12, gy - 184),
             (gx - 6, gy - 262), (gx + 6, gy - 262), (gx + 10, gy - 176), (gx + 60, gy - 236), (gx + 72, gy - 226), (gx + 26, gy - 146), (gx + 17, gy - 90), (gx + 19, gy - 34), (gx + 38, gy + 6), (gx + 12, gy - 2), (gx - 8, gy + 3)]
    sh = shapely.affinity.scale(Point(gx - 118, gy - 4).buffer(1, 32), 172, 34)
    sc.shadow(sh, 4.4, 0.5)
    # crown: lobes on a wide dome
    lob = [(-150, -262, 62), (-108, -330, 72), (-40, -378, 78), (44, -384, 74), (114, -338, 72), (158, -268, 60), (104, -232, 52), (30, -262, 78), (-52, -262, 74), (-112, -222, 46), (0, -320, 96), (164, -314, 34), (-160, -312, 30)]
    crown = unary_union([Point(gx + x, gy + y).buffer(r, 24) for x, y, r in lob])
    clumps = [(-126, -300, 58), (-60, -350, 62), (30, -372, 64), (106, -326, 60), (142, -262, 48), (60, -290, 60), (-30, -280, 60), (-104, -240, 44)]

    def tone(px, py):
        t = np.full(len(px), 0.52)
        x, y = px - gx, py - gy
        t -= 0.10 * x / 200 - 0.18 * (y + 300) / 110
        for cx, cy, r in clumps:
            d = np.hypot(x - cx, y - cy) / r
            lit = ((x - cx) * 0.5 - (y - cy) * 0.86) / r
            t = np.where(d < 1, t * (1 - 0.0) - 0.26 * np.clip(lit, 0, 1) + 0.30 * np.clip(-lit, 0, 1) * d, t)
        return t

    sc.area(crown, None, 2.9, INK, fa=0.7, tone=lambda x, y: tone(x, y) * 0.86, pad=1.0)
    sc.area(Polygon(smooth(trunk, True, 5)).buffer(0), INK, 2.6, INK, a=0.9, fa=0.85, tone=lambda px, py: 0.92 - 0.6 * np.clip((px - gx + 16) / 34, 0, 1), pad=1.6)
    # some of the crown comes forward over the boughs
    front = unary_union([Point(gx + x, gy + y).buffer(r, 24) for x, y, r in [(-92, -246, 40), (-30, -258, 44), (40, -262, 42), (98, -250, 42)]])
    sc.area(front, None, 2.9, INK, fa=0.7, tone=lambda px, py: 0.46 + 0.2 * (py - gy + 250) / 40, pad=0.8)
    # 62 new leaves, spread evenly over the crown
    inner = unary_union([crown, front]).buffer(-9)
    cand = []
    x0, y0, x1, y1 = inner.bounds
    while len(cand) < 62:
        best, bd = None, -1
        for _ in range(26):
            p = np.array([rng.uniform(x0, x1), rng.uniform(y0, y1)])
            if not inner.contains(Point(p)):
                continue
            d = min([np.hypot(*(p - q)) for q in cand], default=1e9)
            if d > bd:
                best, bd = p, d
        if best is not None:
            cand.append(best)
    for x, y in cand:
        leaf(sc, x, y, rng.uniform(-1.2, -0.2), 5.6, OLIVE, cover=True)
    # people, back to front, and 228 fallen leaves among them
    bodies = []
    n_air, n_heap = 20, 46
    ground = []
    heap = (gx - 196, gy + 62)

    def free(x, y, boxes):
        return all(not (b[0] < x < b[2] and b[1] < y < b[3]) for b in boxes)

    placed = [(A(33), gx + 176, gy + 6, False), (A(25), gx - 218, gy - 14, False), (A(24), gx - 122, gy + 66, True), (A(16), gx + 74, gy + 86, True)]
    boxes = []
    for f, x, y, m in placed:
        s = 166 * P / f["body"] / f["h"]
        w = f["w"] * s / 2 + 5
        boxes.append((x - w, y - f["h"] * s, x + w, y + 3))
    boxes.append((gx - 30, gy - 200, gx + 34, gy + 8))
    while len(ground) < 228 - n_air - n_heap:
        best, bd = None, -1
        for _ in range(7):
            t = rng.uniform(0, 2 * math.pi)
            r = rng.beta(1.25, 1.35)
            x, y = gx - 26 + math.cos(t) * r * 258, gy + 22 + math.sin(t) * r * 88
            if not free(x, y, boxes):
                continue
            d = min([math.hypot(x - q[0], 1.7 * (y - q[1])) for q in ground], default=1e9)
            if d > bd:
                best, bd = (x, y), d
        if best:
            ground.append(best)
    heaped = []
    while len(heaped) < n_heap:
        u, v = rng.normal(0, 1), abs(rng.normal(0, 1))
        x, y = heap[0] + u * 21, heap[1] + 6 - v * 8.5 * math.exp(-(u / 1.5) ** 2)
        if all(math.hypot(x - q[0], 1.4 * (y - q[1])) > 6.2 for q in heaped) or rng.random() < 0.004:
            heaped.append((x, y))
    ground = [(x, y) for x, y in ground]
    marks = [("leaf", x, y) for x, y in ground + heaped] + [("who", *q) for q in placed]
    marks.sort(key=lambda m: m[2] if m[0] == "leaf" else m[3])
    for m in marks:
        if m[0] == "leaf":
            leaf(sc, m[1], m[2], rng.uniform(0, math.pi), 5.6, CLAY, squash=0.62)
        else:
            _, f, x, y, mir = m
            sc.person(f, x, y, 166 if f["i"] != 33 else 150, P, mirror=mir)
    # on their way down: strewn, none in a row with another, none across the trunk
    air = []
    while len(air) < n_air:
        best, bd = None, -1
        for _ in range(40):
            x, y = gx + rng.uniform(-226, 206), gy - rng.uniform(26, 206)
            if abs(x - gx) < 30 or crown.contains(Point(x, y)) or not free(x, y, boxes) or (x < gx - 160 and y < gy - 84):
                continue
            d = min([math.hypot(x - q[0], y - q[1]) for q in air], default=1e9)
            if d > bd:
                best, bd = (x, y), d
        air.append(best)
    for x, y in air:
        x, y = x + rng.uniform(-9, 9), y + rng.uniform(-9, 9)
        leaf(sc, x, y, rng.uniform(-1.2, 1.2), 5.6, CLAY)
    sc.label(gx + 214, gy - 430, "五年出生 62 万", "Born in five years\n620,000", "olive", "middle")
    sc.label(gx - 222, gy - 118, "五年死亡\n228 万", "Died in five years\n2.28 million", "clay", "middle")
    sc.box = (14, 96, 612, 706)
    sc.label(gx, gy + 126, "一片叶子代表一万人", "Each leaf is ten thousand people", None, "middle")


class View:
    """A gentle bird's-eye view: x runs across and slightly up, y runs away from the reader."""

    def __init__(self, ox, oy, ex=(0.955, -0.225), ey=(-0.44, -0.47), s=1.0):
        self.o, self.ex, self.ey, self.s = np.array([ox, oy], float), np.array(ex), np.array(ey), s

    def __call__(self, x, y, z=0.0):
        p = self.o + (self.ex * x + self.ey * y) * self.s
        return (p[0], p[1] - z * self.s)

    def quad(self, *pts):
        return [self(*p) for p in pts]


def block(sc, v, x, y, z, w, d, h, top=4.6, front=5.2, side=3.7, c=INK, fc=None, a=0.85, fa=0.62):
    """A box: top open, front lit, side in shade. x..x+w across, y..y+d away, z..z+h up."""
    fc = c if fc is None else fc
    e, n = v.ex[0] > 0, None
    side_x = x if v.ey[0] < 0 else x + w
    sc.shape(v.quad((side_x, y, z), (side_x, y + d, z), (side_x, y + d, z + h), (side_x, y, z + h)), c, side, fc, a=a, fa=fa)
    sc.shape(v.quad((x, y, z + h), (x + w, y, z + h), (x + w, y + d, z + h), (x, y + d, z + h)), c, top, fc, a=a, fa=fa)
    sc.shape(v.quad((x, y, z), (x + w, y, z), (x + w, y, z + h), (x, y, z + h)), c, front, fc, a=a, fa=fa)


def pane(sc, v, x, y, z, w, h, c=INK, fill=2.6, edge=False, fa=0.75, axis="x"):
    """A window or door on a front wall (axis x) or a side wall (axis y)."""
    q = v.quad((x, y, z), (x + w, y, z), (x + w, y, z + h), (x, y, z + h)) if axis == "x" else v.quad((x, y, z), (x, y + w, z), (x, y + w, z + h), (x, y, z + h))
    sc.shape(q, c if edge else None, fill, c, fa=fa, pad=0.4)


def pupil(sc, x, y, h, girl=0, hand=False, c=INK, lean=0.0):
    """A seated child from behind, as the class is seen from the back of the room: a head of
    hair (tight dots) over rounded shoulders (open ones). (x, y): the middle of the seat."""
    w = h * 0.345
    sh = y - h * 0.62
    hx = x + lean
    if hand:
        sc.area(LineString([(x + w * 0.72, sh + h * 0.09), (x + w * 0.98, sh - h * 0.2), (x + w * 0.9, sh - h * 0.5)]).buffer(h * 0.055), c, 3.4, c, fa=0.85)
    body = [(x - w * 0.62, y), (x - w * 0.9, sh + h * 0.2), (x - w * 0.74, sh + h * 0.04), (x - w * 0.24, sh - h * 0.03), (x + w * 0.24, sh - h * 0.03), (x + w * 0.74, sh + h * 0.04), (x + w * 0.9, sh + h * 0.2), (x + w * 0.62, y)]
    sc.area(Polygon(smooth(body, True, 6)).buffer(0), c, 3.9, c, fa=0.8, tone=lambda px, py: 0.78 - 0.36 * (px - x) / w)
    r = h * 0.185
    sc.area(shapely.affinity.scale(Point(hx, sh - r * 1.02).buffer(1, 20), r, r * 1.14), c, 2.7, c, fa=0.92, tone=lambda px, py: 0.95 - 0.35 * (px - hx) / r)
    if girl == 1:
        sc.area(Polygon(smooth([(hx - 3, sh - r * 1.1), (hx + 3, sh - r * 1.1), (hx + 5, sh + h * 0.12), (hx, sh + h * 0.22), (hx - 5, sh + h * 0.12)], True, 5)), c, 2.5, c, fa=0.95)
    if girl == 2:
        for m in (-1, 1):
            sc.area(shapely.affinity.scale(Point(hx + m * r * 1.18, sh - r * 0.5).buffer(1, 10), r * 0.34, r * 0.72), c, 2.5, c, fa=0.95)


def classroom(sc: Scene):
    """Finding 02. A classroom of nine desks: three of the places are empty."""
    v = View(70, 470, ex=(0.965, 0.185), ey=(0.40, -0.40))
    W, D, H = 416, 372, 176
    sc.haze(312, 486, 322, 178, spacing=8.2, a=0.6)
    sc.shape(v.quad((0, 0, 0), (0, D, 0), (0, D, H), (0, 0, H)), None, 7.2, HAZE, fa=0.8, cover=False)
    sc.shape(v.quad((0, D, 0), (W, D, 0), (W, D, H), (0, D, H)), None, 8.4, HAZE, fa=0.7, cover=False)
    sc.line([v(0, D, 0), v(W, D, 0)], SOFT, a=0.85, fade=(0, 0.3))
    sc.line([v(0, D, H), v(W, D, H)], SOFT, a=0.85, fade=(0, 0.3))
    sc.line([v(0, 0, 0), v(0, D, 0)], SOFT, a=0.85, fade=(0.3, 0))
    sc.line([v(0, 0, H), v(0, D, H)], SOFT, a=0.85, fade=(0.3, 0))
    sc.line([v(0, D, 0), v(0, D, H)], SOFT, a=0.85)
    # the board: six chalk columns, the province's primary-age children year by year
    bx, bw, z0, z1 = 116, 268, 52, 148
    sc.shape(v.quad((bx, D, z0), (bx + bw, D, z0), (bx + bw, D, z1), (bx, D, z1)), INK, 2.9, INK, fa=0.72)
    for i, val in enumerate([184.0, 169.0, 160.3, 144.1, 129.7, 120.0]):
        x = bx + 26 + i * 38
        q = v.quad((x, D, z0 + 14), (x + 22, D, z0 + 14), (x + 22, D, z0 + 14 + val * 0.36), (x, D, z0 + 14 + val * 0.36))
        sc.shape(q, None, 5.4 if i < 5 else 2.6, INK if i < 5 else CLAY, fa=0.0 if i < 5 else 1.0, pad=0.8)
    sc.shape(v.quad((bx - 3, D - 7, z0 - 6), (bx + bw + 3, D - 7, z0 - 6), (bx + bw + 3, D - 7, z0 - 1), (bx - 3, D - 7, z0 - 1)), INK, None)
    # tall windows, and the light they throw across the floor
    for i in range(3):
        y0 = 26 + i * 116
        sc.shape(v.quad((0, y0, 46), (0, y0 + 86, 46), (0, y0 + 86, 152), (0, y0, 152)), SKY, 5.2, SKY, a=0.95, fa=0.6)
        sc.line([v(0, y0 + 43, 46), v(0, y0 + 43, 152)], SKY)
        sc.line([v(0, y0, 112), v(0, y0 + 86, 112)], SKY)
        sc.shadow(Polygon(v.quad((30, y0 - 12), (128, y0 - 40), (128, y0 + 40), (30, y0 + 68))), 5.4, 0.6, SKY)
    tx, ty = v(66, 316)
    sc.person(A(34), tx, ty, 163, 0.53)
    # three rows of three, far to near; a pupil faces the board, so the chair is on our side
    empty = {(0, 2), (1, 0), (2, 1)}
    looks = {(0, 0): (1, False, 0), (0, 1): (0, True, 1), (1, 1): (2, False, -1), (1, 2): (0, False, 1), (2, 0): (0, False, 0), (2, 2): (1, True, 0)}
    w, d, h = 88, 34, 41
    for r in range(3):
        for c in range(3):
            x, y = 66 + c * 128, 216 - r * 104
            col = CLAY if (r, c) in empty else INK
            desk(sc, v, x, y, w, d, h, col)
            cx = x + w / 2 - 19
            if (r, c) in looks:
                g, hand, ln = looks[(r, c)]
                px, py = v(cx + 19, y - 18, 22)
                pupil(sc, px, py, 76 - 3 * ((r + c) % 2), g, hand, lean=ln * 2.0)
            chair(sc, v, cx, y - 36, col, (r, c) in empty)
    sc.label(498, 142, "2025 → 2030 年\n少 34.8%", "2025 to 2030\ndown 34.8%", "clay", "middle")
    sc.box = (14, 112, 634, 640)


def desk(sc, v, x, y, w, d, h, c):
    for lx, ly in [(x + 2, y + d - 2), (x + w - 2, y + d - 2), (x + 2, y + 1), (x + w - 2, y + 1)]:
        sc.line([v(lx, ly, 0), v(lx, ly, h - 11)], c, a=0.95)
    sc.shape(v.quad((x, y, h - 13), (x + w, y, h - 13), (x + w, y, h), (x, y, h)), c, 3.9, c, a=0.95, fa=0.75)
    sc.shape(v.quad((x + w, y, h - 13), (x + w, y + d, h - 13), (x + w, y + d, h), (x + w, y, h)), c, 3.0, c, a=0.95, fa=0.75)
    sc.shape(v.quad((x, y, h), (x + w, y, h), (x + w, y + d, h), (x, y + d, h)), c, 5.4, c, a=0.95, fa=0.75)


def chair(sc, v, x, y, c, empty):
    w, d, s, b = 38, 26, 23, 52
    for lx, ly in [(x + 1, y + d), (x + w - 1, y + d), (x + 1, y), (x + w - 1, y)]:
        sc.line([v(lx, ly, 0), v(lx, ly, s)], c, a=0.95)
    if empty:
        sc.shape(v.quad((x, y, s), (x + w, y, s), (x + w, y + d, s), (x, y + d, s)), c, 3.8, c, a=0.95, fa=0.75)
    for lx in (x + 1, x + w - 1):
        sc.line([v(lx, y, s), v(lx, y, b - 14)], c, a=0.95)
    sc.shape(v.quad((x, y, b - 17), (x + w, y, b - 17), (x + w, y, b), (x, y, b)), c, 3.2, c, a=0.95, fa=0.75)


def house(sc, v, x, y, w, d, h, rise, door=None, wins=(), c=INK, chimney=True, roof=4.4, doorc=INK, half=True):
    """A one-storey house with its ridge along x: gable end and side, windows, a chimney."""
    ym = y + d / 2
    side = x if v.ey[0] < 0 else x + w
    if chimney:
        cx = x + w * (0.72 if side == x else 0.24)
        block(sc, v, cx, ym + 2, h + rise - 9, 11, 9, 27, 4.6, 4.2, 3.0, c)
    gable = v.quad((side, y, 0), (side, y + d, 0), (side, y + d, h), (side, ym, h + rise), (side, y, h))
    sc.shape(gable, c, 3.9, c, a=0.9, fa=0.65)
    sc.shape(v.quad((x, y, 0), (x + w, y, 0), (x + w, y, h), (x, y, h)), c, 5.6, c, a=0.9, fa=0.6)
    o = 7
    x0, x1 = x - o, x + w + o
    sl = rise / (d / 2)
    sc.shape(v.quad((x0, y - o, h - o * sl), (x1, y - o, h - o * sl), (x1, ym, h + rise), (x0, ym, h + rise)), c, roof, c, a=0.95, fa=0.7)
    for t in np.linspace(0, 1, max(3, int(w / 24)) + 1)[1:-1]:
        xx = x0 + (x1 - x0) * t
        sc.line([v(xx, y - o, h - o * sl), v(xx, ym, h + rise)], c, gap=3.6, a=0.55)
    for wx, ww, wz, wh in wins:
        pane(sc, v, x + wx, y, wz, ww, wh, c, 2.7, fa=0.75)
    if door:
        dx, dw, dh = door
        pane(sc, v, x + dx, y, 0, dw, dh, doorc, 2.6, edge=True, fa=0.9)


def already_born(sc: Scene):
    """Finding 03. The road to a school in 2030, and everyone who will be on its roll that year,
    already walking: born 2019 to 2024, drawn at the height they stand in 2025."""
    # far hills
    for pts, a in [([(18, 214), (90, 168), (168, 190), (250, 140), (338, 176), (430, 128), (520, 172), (606, 160)], 0.55), ([(6, 262), (96, 226), (196, 246), (300, 208), (404, 236), (520, 200), (616, 226)], 0.75)]:
        q = smooth(pts, False, 10)
        sc.line(q, HAZE, gap=3.4, a=a, fade=(0.16, 0.16))
    sc.haze(318, 452, 330, 226, spacing=8.4, a=0.62)
    # the road: a centre line from the reader to the gate, narrowing as it goes
    ctr = smooth([(18, 668), (150, 640), (318, 612), (452, 560), (452, 498), (330, 462), (214, 428), (222, 378), (318, 344), (408, 318)], False, 16)
    n = len(ctr)
    t = np.linspace(0, 1, n)
    wid = 46 * (1 - t) ** 1.15 + 9
    tan = np.gradient(ctr, axis=0)
    nor = np.stack([-tan[:, 1], tan[:, 0]], 1) / np.hypot(*tan.T)[:, None]
    nor[:, 1] *= 0.72
    L, Rr = ctr + nor * wid[:, None], ctr - nor * wid[:, None]
    road = Polygon(np.concatenate([L, Rr[::-1]])).buffer(0)
    # school on the rise
    v = View(382, 306, ex=(0.965, 0.10), ey=(0.42, -0.36))
    sc.tree(566, 296, 96, 74, seed=3, a=0.7)
    sc.tree(276, 254, 78, 62, seed=8, a=0.62)
    block(sc, v, 0, 0, 0, 168, 58, 74, 5.2, 5.8, 3.8)
    for r in range(2):
        for i in range(6):
            if 2 <= i <= 3 and r == 0:
                continue
            pane(sc, v, 11 + i * 26 + (3 if i > 2 else 0), 0, 14 + r * 33, 14, 18, SKY, 2.6, fa=0.85)
    block(sc, v, 64, -9, 0, 42, 40, 116, 4.6, 5.0, 3.4)
    pane(sc, v, 74, -9, 0, 22, 33, OLIVE, 2.4, edge=True, fa=0.95)
    cx, cy = v(85, -9, 92)
    sc.area(shapely.affinity.scale(Point(cx, cy).buffer(1, 20), 11, 11.5), INK, None, cover=True)
    sc.line([(cx, cy), (cx, cy - 7)], INK)
    sc.line([(cx, cy), (cx + 5, cy + 2)], INK)
    fx, fy = v(85, 12, 116)
    sc.line([(fx, fy), (fx, fy - 46)], INK)
    sc.shape([(fx + 1, fy - 46), (fx + 15, fy - 49), (fx + 29, fy - 44), (fx + 29, fy - 27), (fx + 15, fy - 31), (fx + 1, fy - 28)], CLAY, 2.5, CLAY, fa=0.95)
    # road edges and grass
    sc.area(road, None, None, pad=0.1)
    sc.line(L[: int(n * 0.985)], SOFT, a=1.0, fade=(0.10, 0.02))
    sc.line(Rr[: int(n * 0.985)], SOFT, a=1.0, fade=(0.10, 0.02))
    # poplars and trees along it, far to near
    for x, y, h in [(118, 336, 74), (90, 343, 82), (60, 352, 90)]:
        sc.poplar(x, y, h, a=0.7)
    sc.tree(548, 470, 128, 98, seed=5, a=0.8)
    sc.tree(74, 520, 150, 112, seed=12, a=0.85)
    # the children, oldest nearest the gate
    who = [(2019, K(0), 0.945, 117, False), (2020, K(24), 0.80, 110, False), (2021, K(30), 0.665, 104, True), (2022, K(6), 0.515, 96, True), (2023, K(28), 0.345, 88, False), (2024, K(7), 0.165, 75, False)]
    order = sorted(who, key=lambda q: ctr[int(q[2] * (n - 1))][1])
    for yr, f, at, cm, mir in order:
        i = int(at * (n - 1))
        x, y = ctr[i]
        y += wid[i] * 0.12
        P = 0.42 + 0.40 * (1 - at) ** 1.1
        if yr == 2024:
            P *= 0.86
        sc.person(f, x, y, 162 if yr == 2024 else cm, P, mirror=mir)
        # a kerb stone with the birth year beside each
        kx, ky = (Rr if yr in (2019, 2021, 2022) else L)[i]
        lx, ly, al = {2024: (62, 60, "start"), 2023: (24, 54, "start"), 2022: (40, -34, "start"), 2021: (34, -20, "start"), 2020: (-34, -14, "end"), 2019: (-30, -40, "end")}[yr]
        sc.label(x + lx, y + (ly if yr != 2024 else -6), f"{yr} 年生", f"born {yr}", "clay" if yr == 2024 else None, al, short=str(yr))
    sc.label(486, 116, "2030 年：6—11 岁", "In 2030: ages 6 to 11", "olive", "middle")
    sc.box = (6, 100, 616, 694)


def migration(sc: Scene):
    """Finding 04. A train crosses the river from the counties to the city; the province's total
    hardly notices."""
    v = View(-20, 452, ex=(0.965, -0.17), ey=(-0.34, -0.42))
    P = 0.44
    sc.haze(150, 446, 210, 122, spacing=8.0, a=0.62)
    sc.haze(486, 398, 190, 150, spacing=8.0, a=0.62)
    # the river comes down from between the hills and widens toward us
    left = smooth([(262, 236), (250, 300), (286, 372), (262, 452), (218, 548), (196, 652)], False, 14)
    right = smooth([(292, 234), (296, 300), (352, 372), (372, 452), (398, 548), (446, 652)], False, 14)
    river = Polygon(np.concatenate([left, right[::-1]])).buffer(0)
    sc.area(river, None, 6.4, SKY, fa=0.5, cover=True, pad=0.2, tone=lambda x, y: 0.55 + 0.45 * np.clip((y - 250) / 300, 0, 1) * np.clip((660 - y) / 90, 0, 1))
    sc.line(left, SKY, a=0.9, fade=(0.2, 0.2))
    sc.line(right, SKY, a=0.9, fade=(0.2, 0.2))
    for x, y, w in [(268, 332, 26), (300, 420, 40), (262, 496, 44), (330, 520, 54), (270, 582, 50), (356, 598, 44), (300, 470, 30)]:
        sc.line(smooth([(x, y), (x + w * 0.25, y - 3), (x + w * 0.5, y), (x + w * 0.75, y + 2.5), (x + w, y)], False, 6), SKY, a=0.95, fade=(0.3, 0.3))
    # the city, far bank: towers behind, a school and a crane
    for x, y, w, d, h, sp in [(566, 210, 58, 44, 214, 5.8), (470, 176, 62, 44, 164, 6.0), (640, 150, 56, 42, 150, 5.4)]:
        block(sc, v, x, y, 0, w, d, h, 5.2, sp, 3.9, a=0.8)
        for r in range(int((h - 22) // 21)):
            for i in range(4):
                pane(sc, v, x + 7 + i * (w - 10) / 4, y, 14 + r * 21, (w - 10) / 4 - 5, 11, INK, 2.8, fa=0.62)
    for px, h in [(24, 84), (50, 96), (78, 88)]:
        sc.poplar(px, 402 - px * 0.17, h, a=0.62)
    # the viaduct and its train
    y0, z = 60, 88
    x0, x1 = 36, 660
    rib = 0
    for bx in range(int(x0), int(x1), 104):
        a, b = bx + 11, bx + 93
        arch = [v(a, y0, 0)] + [v(a + (b - a) * (0.5 - 0.5 * math.cos(t)), y0, 34 + 38 * math.sin(t)) for t in np.linspace(0, math.pi, 16)] + [v(b, y0, 0)]
        outer = Polygon(v.quad((bx, y0, 0), (bx + 104, y0, 0), (bx + 104, y0, z), (bx, y0, z)))
        # the thickness of the arch, seen through the opening
        inner = Polygon(arch)
        sc.area(outer.difference(inner.buffer(0.01)), INK, 5.0, INK, a=0.9, fa=0.6)
        shift = Polygon([(px + v.ey[0] * 26, py + v.ey[1] * 26) for px, py in arch])
        sc.area(inner.difference(shift.buffer(0)), None, 3.2, INK, fa=0.75, cover=True, pad=0.1)
    sc.shape(v.quad((x0, y0, z), (x1, y0, z), (x1, y0 + 26, z), (x0, y0 + 26, z)), INK, 5.6, INK, a=0.9, fa=0.6)
    for i, tx in enumerate([196, 306, 416]):
        car(sc, v, tx, y0 + 4, z + 3, 104, 18, 36, nose=i == 2)
    # the village, near bank: low houses, one swing with no one on it
    u = View(26, 520, ex=(0.965, -0.17), ey=(-0.34, -0.42))
    house(sc, u, 0, 0, 104, 60, 38, 26, door=(42, 18, 30), wins=((12, 20, 14, 15), (72, 20, 14, 15)), doorc=CLAY)
    swing(sc, 150, 590)
    sc.person(A(23), 70, 598, 166, P)
    # the arrivals
    sc.tree(584, 470, 104, 80, seed=21, a=0.75)
    sc.person(A(39), 452, 500, 168, P)
    sc.person(A(20), 520, 542, 166, P)
    sc.person(K(5), 424, 566, 128, P)
    sc.label(96, 226, "其余 11 市\n再少 0.7—4.6 个百分点", "The other 11 cities\nlose another 0.7–4.6 points", "clay", "middle")
    sc.label(330, 86, "沈阳、大连、盘锦\n多留 1—3 个百分点", "Shenyang, Dalian, Panjin\nkeep 1–3 points more", "olive", "middle")
    sc.label(336, 668, "全省合计只有 0.06 个百分点", "Province-wide: 0.06 points", "sky", "middle")
    sc.box = (4, 20, 616, 680)
    sc.vig = 34


def car(sc, v, x, y, z, w, d, h, nose=False):
    if nose:
        f = v.quad((x, y, z), (x + w - 4, y, z), (x + w, y, z + h * 0.32), (x + w - 22, y, z + h), (x, y, z + h))
        t = v.quad((x, y, z + h), (x + w - 22, y, z + h), (x + w - 24, y + d, z + h), (x, y + d, z + h))
    else:
        f = v.quad((x, y, z), (x + w - 5, y, z), (x + w - 5, y, z + h), (x, y, z + h))
        t = v.quad((x, y, z + h), (x + w - 5, y, z + h), (x + w - 5, y + d, z + h), (x, y + d, z + h))
    sc.shape(t, OLIVE, 4.6, OLIVE, a=1, fa=0.8)
    sc.shape(f, OLIVE, 4.8, OLIVE, a=1, fa=0.8)
    sc.line([v(x + 2, y, z + 9), v(x + w - 7, y, z + 9)], OLIVE)
    n = 4 if nose else 5
    for i in range(n):
        wx = x + 8 + i * 18
        q = v.quad((wx, y, z + 15), (wx + 13, y, z + 15), (wx + 13, y, z + 28), (wx, y, z + 28))
        sc.shape(q, OLIVE, None, pad=0.5)
        if (i * 7 + int(x)) % 3 != 0:
            cx, cy = v(wx + 6.5, y, z + 17)
            sc.area(shapely.affinity.scale(Point(cx, cy - 4.5).buffer(1, 10), 3.3, 4.2), None, 2.3, INK, fa=1, cover=False)


def swing(sc, x, y):
    for dx in (0, 58):
        sc.line([(x + dx - 9, y + 5 + dx * -0.17), (x + dx, y - 62 + dx * -0.17), (x + dx + 9, y - 3 + dx * -0.17)], CLAY)
    sc.line([(x, y - 62), (x + 58, y - 72)], CLAY)
    for a, b in [(14, 0), (34, 0)]:
        for k in (0, 11):
            sc.line([(x + a + k, y - 62 - (a + k) * 0.17), (x + a + k, y - 18 - (a + k) * 0.17)], CLAY, gap=2.7)
        sc.line([(x + a - 1, y - 18 - a * 0.17), (x + a + 12, y - 20 - a * 0.17)], CLAY, gap=2.0)


def bead(sc, x, y, w, h, c, on):
    """A suanpan bead: a flattened double cone, sharp at its waist, dark on its underside."""
    t = np.linspace(-1, 1, 11)
    up = [(x + u * w / 2, y - h / 2 * (1 - abs(u) ** 1.7)) for u in t]
    dn = [(x + u * w / 2, y + h / 2 * (1 - abs(u) ** 1.7)) for u in t[::-1]]
    sc.area(Polygon(up + dn).buffer(0), c, 2.7, c, a=1.0 if on else 0.9, fa=0.95 if on else 0.75, tone=lambda px, py: (0.62 if on else 0.36) + 0.5 * np.clip((py - y) / h, -0.3, 0.6) - 0.2 * (px - x) / w)
    sc.line([(x - w / 2 + 2, y), (x + w / 2 - 2, y)], c, gap=2.9, a=0.9)


def versions(sc: Scene):
    """Finding 05. An abacus taller than the people working it, set at the final figure."""
    v = View(62, 566, ex=(0.985, -0.115), ey=(-0.36, -0.36))
    P = 0.5
    W, H, B, D = 500, 344, 17, 24
    sc.haze(320, 586, 330, 100, spacing=8.2, a=0.62)
    sc.shadow(Polygon(v.quad((-24, 4), (W - 20, 4), (W - 90, 92), (-110, 92))), 4.3, 0.55)
    beam = 232
    digits = [1, 2, 0, 0, 1, 9, 7]
    # inside of the frame, then rods and beads, then the frame itself
    sc.shape(v.quad((0, 0, 0), (0, D, 0), (0, D, H), (0, 0, H)), INK, 3.2, INK, a=0.95, fa=0.7)
    sc.shape(v.quad((0, 0, H), (W, 0, H), (W, D, H), (0, D, H)), INK, 5.0, INK, a=0.95, fa=0.7)
    ph = (W - 2 * B) / 7
    bh, bw = 27.5, 54
    for i, dg in enumerate(digits):
        x = B + ph * (i + 0.5)
        for dx in (-1.6, 1.6):
            sc.line([v(x + dx, 0, B), v(x + dx, 0, H - B)], SOFT, a=0.9)
        five, one = dg // 5, dg % 5
        top, bot = H - B, B
        for k in range(2):  # two heaven beads: worth five when pushed down to the beam
            on = k < five
            z = beam + 14 + bh / 2 + k * bh if on else top - bh / 2 - (1 - k) * bh
            bead(sc, *v(x, 0, z), bw, bh - 2, CLAY if on else INK, on)
        for k in range(5):  # five earth beads: worth one when pushed up to it
            on = k < one
            z = beam - bh / 2 - k * bh if on else bot + bh / 2 + (4 - k) * bh
            bead(sc, *v(x, 0, z), bw, bh - 2, CLAY if on else INK, on)
    fr = Polygon(v.quad((0, 0, 0), (W, 0, 0), (W, 0, H), (0, 0, H)))
    a = Polygon(v.quad((B, 0, B), (W - B, 0, B), (W - B, 0, beam), (B, 0, beam)))
    b = Polygon(v.quad((B, 0, beam + 13), (W - B, 0, beam + 13), (W - B, 0, H - B), (B, 0, H - B)))
    sc.area(fr.difference(a).difference(b), INK, 3.9, INK, a=0.95, fa=0.75)
    # the people at it: one on a ladder at the far beads, one pushing, one checking the figure
    lx, ly = v(388, -46)
    ladder(sc, lx, ly, 196)
    sc.person(K(37), lx + 4, ly - 112, 160, P)
    x, y = v(128, -44)
    sc.person(A(34), x, y, 165, P, mirror=False)
    x, y = v(28, -84)
    sc.person(A(28), x, y, 170, P)
    x, y = v(262, -74)
    sc.person(K(22), x, y, 166, P)
    for i, dg in enumerate(digits):
        x, y = v(B + ph * (i + 0.5), 0, H + 30)
        sc.label(x - 6, y + 2, str(dg), str(dg), "clay", "middle", True)
    sc.label(312, 652, "1,299,240 → 1,240,745 → 1,192,879 → 1,200,197", "1,299,240 → 1,240,745 → 1,192,879 → 1,200,197", None, "middle")
    sc.box = (22, 104, 604, 664)


def ladder(sc, x, y, h):
    for dx in (0, 24):
        sc.line([(x + dx - 14, y - dx * 0.115), (x + dx + 10, y - h - dx * 0.115)], INK)
        sc.line([(x + dx - 11, y - dx * 0.115), (x + dx + 13, y - h - dx * 0.115)], INK)
    for t in np.linspace(0.08, 0.94, 9):
        px, py = x - 12 + 24 * t, y - h * t
        sc.line([(px, py), (px + 24, py - 2.8)], INK)


SCENES = {"ln-people": fewer_people, "ln-classroom": classroom, "ln-road": already_born, "ln-train": migration, "ln-abacus": versions}
