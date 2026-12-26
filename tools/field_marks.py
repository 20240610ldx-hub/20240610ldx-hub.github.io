"""Render the nine ink studies with Python, Pillow and SciPy."""

from itertools import pairwise
from math import atan2, cos, pi, sin, tau
from pathlib import Path

from PIL import Image, ImageDraw
from scipy.optimize import linear_sum_assignment

OUT = Path("src/assets/field-marks")
SIZE, SCALE = 80, 8
COLS, ROWS = 18, 17


def dot(x, y, r, length=None, angle=0):
    return x, y, r, length or r, angle


def ring(n, radius, r, phase=0, x=0, y=0, aspect=1):
    return [
        dot(x + radius * cos(a), y + radius * sin(a) * aspect, r)
        for a in (phase + tau * i / n for i in range(n))
    ]


def urban(t):
    # Skyline, sun, rolling heat fronts, then a cooling spiral.
    city = [
        dot(8 * i, 15 - j * 5.7, 3.27 - 0.16 * j, 3.85, 0.08 * i)
        for i, n in enumerate([3, 5, 6, 4, 3], -2)
        for j in range(n)
    ]
    city.append(dot(13, -13, 5))
    sun = ring(10, 8, 3.4, -t)
    sun += [
        dot(16 * cos(a), 16 * sin(a), 1.85, 4.8, a - pi / 2) for a in (i * tau / 12 + t for i in range(12))
    ]
    waves = [
        dot(
            x * 5.7,
            y * 11 + 3.6 * sin(x * 0.86 - 4 * t + y),
            2.55,
            3.9,
            pi / 2 + 0.5 * cos(x * 0.86 - 4 * t + y),
        )
        for y in (-1, 0, 1)
        for x in range(-3, 4)
    ]
    spiral = [
        dot((4 + i * 0.7) * cos(a), (4 + i * 0.7) * sin(a), 2 + i * 0.04, 3.8, a)
        for i in range(22)
        for a in [i * 0.47 + t]
    ]
    return city, sun, waves + [dot(0, 0, 1.95)], spiral


def population(t):
    # Neighbourhoods scatter, gather into two centres, and meet in a circle.
    groups = [
        dot(14 * cos(a) + 4 * cos(b), 14 * sin(a) + 4 * sin(b), 3.76)
        for a in (i * tau / 6 + t for i in range(6))
        for b in (a, a + tau / 3, a - tau / 3)
    ]
    pairs = [dot(10 * s, 0, 4.1) for s in (-1, 1)]
    for s in (-1, 1):
        pairs += ring(8, 8, 2.8, s * t, 10 * s, aspect=1.76)
    ranks = [
        dot((i - (n - 1) / 2) * 6.6, (j - 2) * 8, 3.05)
        for j, n in enumerate((1, 3, 4, 5, 5))
        for i in range(n)
    ]
    return groups, ranks, pairs, ring(12, 17, 3.8, t) + ring(6, 7, 2.9, -t)


def rural(t):
    # The same twelve brush strokes open from an ear into a rosette.
    wheat = [dot(-0.26 * y - 2, y, 1.67, 5.1, 0.26) for y in (15, 7, -1, -9)]
    for i in range(7):
        s, y = (-1) ** i, 11 - 4 * i
        wheat.append(
            dot(
                -0.26 * y - 2 + s * (7 - i * 0.45),
                y - 4,
                2.82 - i * 0.1,
                8 - i * 0.55,
                s * (0.94 - 0.065 * i) + 0.09 * sin(3 * t + i),
            )
        )
    wheat.append(dot(4, -16, 2, 5.5, 0.41))
    fan = [dot(12 * sin(a), 16 - 26 * cos(a), 1.8, 9, a) for a in ((i - 3) * 0.4 for i in range(7))]
    fan += [dot(0, i * 4, 2, 4) for i in range(5)]
    bloom = [dot(12 * cos(a), 12 * sin(a), 2.35, 8, a - 1.2) for a in (i * pi / 6 + t for i in range(12))]
    furrows = [
        dot(i * 9 + 3 * j, j * 13, 2.4, 7.1, -0.35 + 0.45 * sin(3 * t + i))
        for i in (-1.5, -0.5, 0.5, 1.5)
        for j in (-1, 0, 1)
    ]
    return wheat, fan, bloom, furrows


def politics(t):
    # Latitudes separate into hemispheres, orbital paths, then a compass.
    globe = []
    for j, n in enumerate((3, 6, 9, 10, 9, 6, 3), -3):
        for i in range(n):
            x, y = (i - (n - 1) / 2) * 4.05, j * 5.45
            globe.append(dot(0.91 * x - 0.415 * y, 0.415 * x + 0.91 * y, 1.77, 2.34, 0.43))
    halves = [
        dot(s * (5 + 14 * cos(a)), 17 * sin(a), 2.05)
        for s in (-1, 1)
        for a in ((i - 7) * pi / 14 for i in range(15))
    ]
    halves += [dot(s * 5, (i - 3.5) * 4, 1.7) for s in (-1, 1) for i in range(8)]
    orbit = ring(23, 18, 1.92, t) + ring(23, 19, 1.55, -t, aspect=0.36)
    compass = ring(22, 18, 1.6, -t)
    compass += [
        dot(r * cos(a), r * sin(a), 2.6 - 0.1 * r, 2.5, a - pi / 2)
        for a in (i * pi / 2 + t for i in range(4))
        for r in range(3, 15, 2)
    ]
    return globe, halves, orbit, compass


def governance(t):
    # Pediment and columns unfold into wards, branches and a civic square.
    hall = [dot(i * 4.2, -17 + abs(i) * 2.3, 3, 4.1, -1.06 if i > 0 else 1.06) for i in range(-4, 5)]
    hall += [dot(i * 4.1, 16, 2.7, 4, pi / 2) for i in range(-4, 5)]
    hall += [dot(i * 9.4, j * 6 + 3, 3.15, 4.25) for i in (-1.5, -0.5, 0.5, 1.5) for j in (-1, 0, 1)]
    wards = [
        dot(i * 7.7, j * 6.8, 2.7 + 0.7 * cos(i + j + 4 * t))
        for i in range(-2, 3)
        for j in (-2.5, -1.5, -0.5, 0.5, 1.5, 2.5)
    ]
    branches = [
        dot(s * (1 + j * 3.5), i * 13 - j * 1.5, 2, 3.35, s * 0.95)
        for s in (-1, 1)
        for i in (-1, 0, 1)
        for j in range(5)
    ]
    square = [
        dot(17 * cos(a) / max(abs(cos(a)), abs(sin(a))), 17 * sin(a) / max(abs(cos(a)), abs(sin(a))), 2.85)
        for a in (i * pi / 12 + t for i in range(24))
    ]
    return hall, wards, branches, square + ring(6, 6, 3, -t)


def sources(t):
    # A chain opens into a lens, a fingerprint and a single trail.
    chain = []
    for s in (-1, 1):
        for i in range(14):
            a = i * tau / 14
            u, v = 7 * s + 12.5 * cos(a), 7.8 * sin(a)
            chain.append(dot(0.707 * (u + v), 0.707 * (v - u), 2.54 + 1.3 * ((1 + cos(a - s * t)) / 2) ** 5))
    lens = ring(18, 13.5, 2.85, t, -4, -4) + ring(5, 3.5, 2.1, -t, -4, -4)
    lens += [dot(i, i, 3) for i in range(7, 20, 3)]
    print_mark = [
        dot(r * cos(a), r * sin(a), 1.65, 3.7, a)
        for r, n in ((6, 5), (12, 9), (18, 14))
        for a in (i * 5.35 / (n - 1) + t for i in range(n))
    ]
    trail = [
        dot(16 * sin(a), 17 * cos(a) * sin(a), 1.8 + 1.5 * ((1 + cos(a - t)) / 2) ** 4)
        for a in (i * tau / 28 for i in range(28))
    ]
    return chain, lens, print_mark, trail


def technology(t):
    cube, grid, atom = [], [], []
    a = pi / 5 + t
    for x in range(-2, 3):
        for y in range(-2, 3):
            for z in range(-2, 3):
                if (abs(x) == 2) + (abs(y) == 2) + (abs(z) == 2) < 2:
                    continue
                u, v = x * cos(a) + z * sin(a), z * cos(a) - x * sin(a)
                cube.append(dot(6.1 * u, 6.1 * (0.91 * y + 0.415 * v), 2.02 + 0.23 * (0.91 * v - 0.415 * y)))
    for i in range(44):
        a = i * tau / 22
        s = (-1) ** (i // 22)

        atom.append(dot(14 * cos(a) + s * 5 * sin(a), s * 14 * cos(a) - 5 * sin(a), 1.89))
    grid = [
        dot(x * 5.7, y * 5.6 + 1.6 * sin(x + 4 * t), 1.95)
        for x in range(-3, 4)
        for y in range(-3, 4)
        if 0 < abs(x) + abs(y) < 6
    ]
    helix = [
        dot(s * 15 * cos(i * 0.32 + t), (i - 10.5) * 1.7, 1.85 + s * 0.69 * sin(i * 0.32 + t))
        for s in (-1, 1)
        for i in range(22)
    ]
    return cube, helix, atom, grid


def development(t):
    # A plain weave; two threads that part; fortunes up and down; a die.
    weave = [
        dot(x * 6.5 - 16.25, y * 6.5 - 16.25, 1.75, 4.1, pi / 2 * ((x + y) % 2) + 0.05 * sin(5 * t + x + y))
        for x in range(6)
        for y in range(6)
    ]
    fork = [dot(0.5 * sin(i + 4 * t), 18 - i * 1.95, 1.9, 2.5) for i in range(10)]
    for s in (-1, 1):
        for i in range(13):
            u = i / 12
            fork.append(dot(s * 16 * u**1.5, -1.5 - 16.5 * u**0.8, 2.1, 2.5, -s * 0.6 * u))
    bars = [
        dot(6 * i - 15, 17 - j * 3.75, 1.8, 2.35)
        for i, n in enumerate((3, 6, 4, 8, 5, 10))
        for j in range(n)
    ]
    bars = [dot(x, y + 1.1 * sin(x + 5 * t), r, h, a) for x, y, r, h, a in bars]
    die = []
    for i in range(28):
        a = i * tau / 28 + t
        k = 1 / (abs(cos(a)) ** 5 + abs(sin(a)) ** 5) ** 0.2
        die.append(dot(16.5 * k * cos(a), 16.5 * k * sin(a), 1.95))
    die += [dot(x, y, 3.1) for x, y in ((-7, -7), (7, 7), (-7, 7), (7, -7))] + ring(4, 1.2, 2.5, t)
    return weave, fork, bars, die


def along(points, n, r, length, shift=0.0):
    # n strokes laid end to end on a broken line, each pointing the way it runs.
    legs = [((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5 for (x0, y0), (x1, y1) in pairwise(points)]
    out = []
    for i in range(n):
        d = (i + 0.5 + shift) % n / n * sum(legs)
        for ((x0, y0), (x1, y1)), leg in zip(pairwise(points), legs):
            if d <= leg:
                u = d / leg
                out.append(dot(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, r, length, atan2(x0 - x1, y1 - y0)))
                break
            d -= leg
    return out


def geography(t):
    # Two peaks with the slopes hatched; a river that turns back; contours; a compass.
    peaks = along([(-20, 15), (-7, -15), (0.5, 0.5), (7.5, -8), (20, 15)], 22, 1.75, 3)
    for x, y, down in ((-6, -8, 5), (-3.2, -1.6, 4), (8.4, -1.4, 4), (11.4, 4.4, 2), (-12, 3, 2), (1.5, 6.5, 2)):
        peaks += [dot(x + 0.9 * i, y + 4.9 * i, 1.25, 1.9, -0.3) for i in range(down)][: down - (down > 3)]
    bend = []
    for w, n in ((-5.4, 13), (0, 13), (5.4, 11)):
        path = [(-19 + w * 0.2, -11 - w), (-9 + w * 0.45, -3 - w), (-1 + w * 0.1, 13.5 - w * 1.15), (4 - w * 0.5, 13 - w * 1.2), (9 - w * 0.8, 0), (17 - w * 0.6, -14 - w * 0.5)]
        bend += along(path, n, 1.7, 2.75, 1.2 * sin(2 * t))
    contours = []
    for k, n in ((1.0, 21), (0.62, 12), (0.27, 5)):
        for i in range(n):
            a = tau * i / n + 0.8 * t
            q = 18.2 * k * (1 + 0.13 * sin(2 * a + 1) + 0.07 * sin(3 * a))
            contours.append(dot(q * cos(a) - 2 * (1 - k), 0.86 * q * sin(a) + 3 * (1 - k), 1.6, 2.35, a))
    rose = ring(17, 18, 1.35, t * 0.6)
    for i in range(4):
        a = i * pi / 2 + 0.35 * sin(3 * t)
        long = 13 if i % 2 == 0 else 9
        rose += [dot(d * sin(a), -d * cos(a), 2.9 * (1 - d / (long + 3)) + 0.55, 2.2, a) for d in [3 + (long - 3) * j / 4 for j in range(5)]]
    n = min(len(peaks), len(bend), len(contours), len(rose))
    return tuple(p[:n] for p in (peaks, bend, contours, rose))


def match(a, b):
    # Minimise travel so neighbouring dabs stay together when a shape opens.
    assert len(a) == len(b)
    indices = linear_sum_assignment([[(x - u) ** 2 + (y - v) ** 2 for u, v, *_ in b] for x, y, *_ in a])[1]
    # Ellipses have half-turn symmetry. Pick the short turn once per transition.
    return [(j, pi * round((p[4] - b[j][4]) / pi)) for p, j in zip(a, indices)]


def bridge(kind, n):
    # Give every stroke a place at the narrowest point of the transition.
    # Symmetric arcs keep the counters open even when the ink gathers.
    if kind == "pearl":
        return ring(n, 1.8, 3.6)
    if kind == "iris":
        return ring(n, 8, 2.7)
    if kind == "eye":
        return ring(n, 17, 2.25, aspect=0.32)
    if kind == "meridian":
        return ring(n, 5, 2.15, aspect=3.4)
    if kind == "orbit":
        return ring(n // 2, 17, 1.45) + ring(n - n // 2, 8, 1.75)
    if kind == "twins":
        return ring(n // 2, 3, 2.7, x=-9) + ring(n - n // 2, 3, 2.7, x=9)
    path = []
    for i in range(n):
        u = 2 * i / (n - 1) - 1
        if kind == "stem":
            path.append(dot(1.8 * sin(pi * u), 17 * u, 1.55, 4.5, -0.22 * cos(pi * u)))
        elif kind == "arch":
            path.append(dot(18 * u, 12 * abs(u) - 6, 2.65))
        elif kind == "wave":
            path.append(dot(18 * u, 4 * sin(pi * u), 2.15))
        elif kind == "thread":
            path.append(dot(14 * u, -14 * u, 1.7, 3.8, pi / 4))
        elif kind == "rungs":
            path.append(dot(14 * u, (-1) ** i * 5, 1.85))
    return path


def render(draw, bridges, centers, span):
    poses = draw(0)
    # The initial hold is part of the loop, including on reverse playback.
    # A little follow-through between transitions, with no drift at the loop seam.
    overshoot = draw(0.11)
    keys = [(0, poses[0])]
    for i, (kind, center) in enumerate(zip(bridges, centers)):
        keys.extend(
            [
                (center - span, poses[i]),
                (center, bridge(kind, len(poses[i]))),
                (center + span, overshoot[i + 1] if i < 3 else poses[0]),
            ]
        )
        if i < 3:
            keys.append((center + span + 10, poses[i + 1]))
    keys.append((COLS * ROWS, poses[0]))
    sheet = Image.new("RGBA", (COLS * SIZE, ROWS * SIZE))
    for (start, src), (end, dst) in pairwise(keys):
        links = match(src, dst)
        for frame in range(start, end):
            f = (frame - start) / (end - start)
            mix = f * f * (3 - 2 * f)
            mask = Image.new("L", (48 * SCALE, 48 * SCALE))
            pen = ImageDraw.Draw(mask)
            for dab, (j, turn) in zip(src, links):
                target = dst[j]
                x, y, r, h, _ = [a + (b - a) * mix for a, b in zip(dab, target)]
                angle = dab[4] + (target[4] + turn - dab[4]) * mix
                a, b = cos(angle), sin(angle)
                points = []
                for i in range(24):
                    u, v = 1.08 * r * cos(tau * i / 24), 1.06 * h * sin(tau * i / 24)
                    points.append(((24 + x + a * u - b * v) * SCALE, (24 + y + b * u + a * v) * SCALE))
                pen.polygon(points, fill=255)
            tile = Image.new("RGBA", (SIZE, SIZE))
            tile.putalpha(
                mask.resize(tile.size, Image.Resampling.LANCZOS).point(lambda x: round(x / 17) * 17)
            )
            sheet.paste(tile, (frame % COLS * SIZE, frame // COLS * SIZE))
            if frame == 0:
                tile.save(OUT / (draw.__name__ + "-still.webp"), lossless=True)
    sheet.save(OUT / (draw.__name__ + ".webp"), lossless=True, method=6)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    render(urban, ("arch", "eye", "wave", "iris"), (46, 121, 199, 275), 21)
    render(population, ("pearl", "twins", "iris", "pearl"), (43, 112, 201, 267), 19)
    render(rural, ("stem", "stem", "iris", "stem"), (47, 130, 197, 279), 23)
    render(politics, ("meridian", "eye", "orbit", "meridian"), (48, 119, 202, 274), 23)
    render(governance, ("arch", "rungs", "arch", "eye"), (44, 126, 196, 277), 19)
    render(sources, ("thread", "iris", "twins", "thread"), (45, 118, 205, 269), 21)
    render(development, ("thread", "stem", "iris", "rungs"), (46, 122, 201, 272), 22)
    render(geography, ("wave", "wave", "iris", "arch"), (45, 123, 200, 273), 22)
    render(technology, ("rungs", "meridian", "orbit", "rungs"), (49, 124, 199, 275), 24)
