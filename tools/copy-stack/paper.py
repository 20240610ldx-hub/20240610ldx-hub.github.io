"""The grain of the sheets on the sources page: a tile that wraps on all four sides, fine noise with
a few paper fibres, multiplied over each sheet's colour in CSS.

Run:  python -I tools/copy-stack/paper.py
Writes public/field/sources/grain.avif.
"""
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[2] / "public/field/sources/grain.avif"
N = 512


def tile(noise, sigma):
    """blur that wraps round the edges"""
    f = np.fft.fftfreq(N)
    gauss = np.exp(-2 * (np.pi * sigma) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2))
    out = np.fft.ifft2(np.fft.fft2(noise) * gauss).real
    return out / out.std()


def main():
    rng = np.random.default_rng(1972)
    random.seed(1972)
    # pulp: clumps of a few pixels over a fine tooth
    grain = tile(rng.standard_normal((N, N)), 0.6) * 3.2 + tile(rng.standard_normal((N, N)), 4.0) * 2.4
    # fibres, drawn on a 3x3 field so that those crossing an edge come back on the other side
    field = Image.new("L", (N * 3, N * 3), 128)
    draw = ImageDraw.Draw(field)
    for _ in range(900):
        x, y = random.uniform(0, N), random.uniform(0, N)
        a = random.uniform(0, 6.283)
        length, shade = random.uniform(3, 14), random.choice((100, 112, 146))
        pts = [(x, y)]
        for _ in range(3):
            a += random.uniform(-0.6, 0.6)
            x, y = x + np.cos(a) * length / 3, y + np.sin(a) * length / 3
            pts.append((x, y))
        for dx in (0, N, N * 2):
            for dy in (0, N, N * 2):
                draw.line([(px + dx, py + dy) for px, py in pts], fill=shade, width=1)
    fibres = np.asarray(field.filter(ImageFilter.GaussianBlur(0.4)).crop((N, N, N * 2, N * 2)), dtype=float) - 128
    img = np.clip(242 + grain + fibres * 0.55, 0, 255).astype(np.uint8)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(img, "L").convert("RGB").save(OUT, "AVIF", quality=55, speed=3)
    print(OUT.name, OUT.stat().st_size, int(img.mean()), int(img.std()))


if __name__ == "__main__":
    main()
