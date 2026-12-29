"""Two tiles worked out in numbers rather than rendered: mahogany, and the braid of a switchboard cord.
    python -I tools/switchboard/cloth.py <work folder>
wood.png: 240 by 120 mm of polished mahogany, repeating both ways, grain along x (colour; dark pores in it).
braid.png: one turn of the cord by the same length. red, green: slope; blue: how far down between the threads;
alpha: 1 where the thread on top is one of the coloured ones, .55 elsewhere (a clear pixel would lose its colour)."""
import sys
import numpy as np
from pathlib import Path
from PIL import Image
OUT = Path(sys.argv[1]); rng = np.random.default_rng(534)


def soft(h, w, sx, sy, seed):
    """noise that repeats: white noise through a filter sx wide and sy high, in pixels"""
    r = np.random.default_rng(seed); f = np.fft.rfft2(r.normal(0, 1, (h, w)))
    ky, kx = np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None]
    a = np.fft.irfft2(f * np.exp(-2 * (np.pi ** 2) * ((kx * sx) ** 2 + (ky * sy) ** 2)), (h, w)); return (a - a.mean()) / a.std()


def wood(w=1536, h=768):
    y, x = np.mgrid[0:h, 0:w].astype("f")
    warp = soft(h, w, 260, 60, 1) * 26 + soft(h, w, 90, 22, 2) * 5
    # cut on the quarter: bands that run with the grain, and a ripple across it that catches the light in patches
    band = np.sin((y + warp) / h * 2 * np.pi * 7) * 0.5 + np.sin((y + warp * 1.3) / h * 2 * np.pi * 17 + 1.3) * 0.3 + soft(h, w, 240, 3.0, 3) * 0.35
    ripple = np.sin((x + soft(h, w, 50, 80, 4) * 30) / w * 2 * np.pi * 15) * np.clip(0.4 + 0.6 * soft(h, w, 120, 60, 5), 0, 1.4)
    fine = soft(h, w, 60, 0.8, 6); fleck = soft(h, w, 9, 0.9, 7)
    pore = np.clip((soft(h, w, 15, 0.62, 8) - 1.55) / 0.8, 0, 1) + 0.7 * np.clip((soft(h, w, 26, 0.8, 9) - 1.7) / 0.7, 0, 1)
    t = np.clip(0.5 + 0.17 * band + 0.10 * ripple + 0.085 * fine + 0.05 * fleck, 0, 1)[..., None]
    a, b, c = (np.array([int(q[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2 for q in ("#3a170b", "#7c3a1c", "#b2683a"))
    col = np.where(t < 0.5, a + (b - a) * t * 2, b + (c - b) * (t * 2 - 1)); col *= (1 - 0.72 * np.clip(pore, 0, 1))[..., None]
    return Image.fromarray((np.clip(col, 0, 1) ** (1 / 2.2) * 255 + 0.5).astype("uint8"))


def braid(n=768, carriers=8):
    """`carriers` threads run each way round the cord, over two and under two"""
    v, u = (np.mgrid[0:n, 0:n].astype("f") + 0.5) / n
    best = np.full((n, n), -9.0, "f"); who = np.zeros((n, n), "f"); along = np.zeros((n, n), "f"); across = np.zeros((n, n), "f")
    for way, sgn in ((0, 1), (1, -1)):
        p = (u * carriers + sgn * v * carriers); i = np.floor(p); f = p - i - 0.5        # across a thread, -.5..+.5
        q = (u * carriers - sgn * v * carriers)                                          # along it, in threads of the other set
        lift = np.cos((q + i - (1 if way == 0 else 3)) * np.pi / 2)                       # over two, under two
        lift = np.tanh(lift * 1.6) * 0.40
        z = lift + np.sqrt(np.clip(1 - (f / 0.60) ** 2, 0, 1)) * 0.62
        on = z > best; best = np.where(on, z, best); who = np.where(on, (i % carriers) + carriers * way, who); along = np.where(on, q, along); across = np.where(on, f, across)
    # each thread is two strands of cotton twisted together, with loose fibres
    twist = np.cos((along * 3.0 + across * 2.2) * 2 * np.pi) * 0.055 + np.cos((along * 11 + across * 9) * 2 * np.pi) * 0.02
    h = best + twist + soft(n, n, 1.6, 1.6, 21) * 0.018 + soft(n, n, 0.7, 5, 22) * 0.008
    s = lambda a, ax: (np.roll(a, -1, ax) - np.roll(a, 1, ax)) * n / 2
    k = 1 / (carriers * 3.0); gx, gy = s(h, 1) * k * 0.22, s(h, 0) * k * 0.22
    low = np.clip((h - np.percentile(h, 1)) / (np.percentile(h, 99) - np.percentile(h, 1)), 0, 1)
    rgb = np.dstack([np.clip(0.5 + 0.5 * np.tanh(gx), 0, 1), np.clip(0.5 + 0.5 * np.tanh(gy), 0, 1), low])
    return Image.fromarray((rgb * 255 + 0.5).astype("uint8")), Image.fromarray(((who / 15) * 255 + 0.5).astype("uint8"))


a, b = braid(); ids = np.rint(np.asarray(b) / 17); mark = np.isin(ids, (2, 3, 10, 11))
wood().save(OUT / "wood.png"); a = a.convert("RGBA"); a.putalpha(Image.fromarray((140 + mark * 115).astype("uint8"))); a.save(OUT / "braid.png")
