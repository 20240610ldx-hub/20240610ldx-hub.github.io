"""One river pebble at a time, lit from the upper left, on a canvas `Z` pixels to the page pixel. The kinds are those of the report's
figures: 0 limestone, 2 any other rock, 1 an outline only, 3 half a pebble and half an outline."""

import numpy as np
from land import G, hx, mix, noise

LIME = ["#dcd3bf", "#d3c9b4", "#e3dbca", "#d9ceb6", "#dfd7c6"], ["#cfc6b1", "#c7bda6", "#d6cdba", "#ccc1a8", "#d2cab8"]
OTHER = (
    ["#7f828c", "#6d717a", "#7b827b", "#867a70", "#8d8b87", "#686c71", "#827f8a", "#93877a"],
    ["#666a76", "#5c606b", "#636a65", "#6f665f", "#71716f", "#585c63", "#6a6772", "#787068"],
)
SUN = np.array([-0.52, -0.55, 0.65])
SUN /= np.linalg.norm(SUN)


class Canvas:
    def __init__(s, CH, CW, Z, dark, veil=0.75):  # veil: how far an outline hides what it lies on
        s.Z, s.dark, s.size, s.veil = Z, dark, (CH, CW), veil
        s.rgb = np.zeros((CH, CW, 3))
        s.al = np.zeros((CH, CW))
        s.con = np.zeros((CH, CW))
        s.tex = [noise((512, 512), q, 70 + k) for k, q in enumerate((1.0, 3.2, 9, 26))]

    def pebble(s, x0, y0, r, el, th, kind, rg):
        """centre in canvas pixels; half-length r in page pixels, el how round, th which way it lies"""
        Z, (CH, CW) = s.Z, s.size
        R = r * 1.12 * Z
        a0, a1, b0, b1 = int(max(y0 - R, 0)), int(min(y0 + R + 1, CH)), int(max(x0 - R, 0)), int(min(x0 + R + 1, CW))
        yy, xx = np.mgrid[a0:a1, b0:b1] + 0.5
        u, v = (xx - x0) / Z, (yy - y0) / Z
        c, s_ = np.cos(th), np.sin(th)
        U, V_ = (u * c + v * s_) / r, (-u * s_ + v * c) / (r * el)
        w = slice(a0, a1), slice(b0, b1)
        rgb, al, con = s.rgb[w], s.al[w], s.con[w]
        ang = np.arctan2(V_, U)
        ph = rg.uniform(0, 6.28, 4)
        wob = 1 + 0.035 * np.cos(2 * ang + ph[0]) + 0.026 * np.cos(3 * ang + ph[1]) + 0.014 * np.cos(5 * ang + ph[2])
        q = rg.uniform(2.05, 2.7)
        rho = (np.abs(U) ** q + np.abs(V_) ** q) ** (1 / q) / wob
        cov = np.clip((1 - rho) * r * Z * el + 0.5, 0, 1)
        lw = 0.62 * Z
        ring = np.clip(lw / 2 - np.abs((1 - rho) * r * Z * np.sqrt(el) - lw) + 0.5, 0, 1)
        ink = hx("#5a5b63") if not s.dark else hx("#a5a49f")
        pap = hx("#f1ede6") if not s.dark else hx("#1d2027")
        A = np.maximum(ring, cov * s.veil)
        drawn = mix(np.broadcast_to(pap, (*rho.shape, 3)), np.broadcast_to(ink, (*rho.shape, 3)), ring)
        if kind == 1:
            rgb[:] = mix(rgb, drawn, np.clip(A * 1.4, 0, 1))
            al[:] = np.maximum(al, A)
            return
        j0, j1 = rg.integers(0, 512 - 1, 2)
        T = [t[(np.arange(a0, a1) + j0)[:, None] % 512, (np.arange(b0, b1) + j1)[None] % 512] for t in s.tex]
        h = (
            np.sqrt(np.clip(1 - np.clip(rho, 0, 1) ** 2.3, 0, 1)) * r * Z * 0.62
            + (T[1] * 0.13 + T[2] * 0.55 + T[3] * 1.7) * Z / 6 * np.clip(1 - rho, 0, 0.4) / 0.4
        )
        gy, gx = np.gradient(h)
        nz = 1 / np.sqrt(1 + gx**2 + gy**2)
        L = np.clip((-gx * SUN[0] - gy * SUN[1] + SUN[2]) * nz, 0, 1)
        rim = np.clip((1 - rho) / 0.30, 0, 1)
        lime = kind != 2
        b = hx(rg.choice((LIME if lime else OTHER)[s.dark]))
        lum = (0.50 + 0.62 * L) * (0.78 + 0.22 * rim)
        lum += T[0] * (0.020 if lime else 0.034) + T[1] * 0.020 + T[2] * 0.022
        col = b * lum[..., None]
        col = col * (1 + (1 - lum[..., None]) * np.array([-0.05, -0.01, 0.09]))
        col += (np.clip(L - 0.86, 0, 1) * 2.0)[..., None] * np.array([0.10, 0.10, 0.09])
        if rg.random() < (0.42 if lime else 0.30):  # a vein
            a_ = rg.uniform(0, np.pi)
            w_ = np.abs(u * np.cos(a_) + v * np.sin(a_) - rg.uniform(-0.35, 0.35) * r + T[2] * 0.55 + T[3] * 0.9)
            vein = np.clip(0.42 - w_, 0, 0.42) / 0.42 * 0.55 * cov
            col = mix(col, np.clip(b * 1.22 + 0.06, 0, 1) * np.clip(lum * 1.05, 0, 1.1)[..., None], vein)
        if kind == 3:
            half = np.clip(u * Z + 0.5, 0, 1)
            col = mix(np.clip(col, 0, 1), drawn, half * np.clip(np.maximum(ring, cov) * 1.4, 0, 1))
            con[:] = np.maximum(con, cov * (1 - half))
            rgb[:] = mix(rgb, col, np.clip(cov * 3, 0, 1))
            al[:] = np.maximum(al, np.maximum(cov * (1 - half), A * half))
            return
        rgb[:] = mix(rgb, np.clip(col, 0, 1), np.where(al > 0.5, cov, np.clip(cov * 3, 0, 1)))
        al[:] = np.maximum(al, cov)
        con[:] = np.maximum(con, cov)

    def done(s):
        """the pebbles and their shadows: colour, opacity"""
        Z = s.Z
        off = int(1.7 * Z)
        s1 = G(np.roll(s.con, (off, int(off * 0.95)), (0, 1)), 1.7 * Z)
        s2 = G(s.con, 0.9 * Z)
        sh = np.clip(s1 * 0.46 + s2 * 0.30, 0, 0.7) * (0.9 if s.dark else 0.72)
        shc = hx("#2c2a35") if not s.dark else hx("#050609")
        A = s.al + (1 - s.al) * sh
        return (s.rgb * s.al[..., None] + shc * ((1 - s.al) * sh)[..., None]) / np.maximum(A, 1e-6)[..., None], A
