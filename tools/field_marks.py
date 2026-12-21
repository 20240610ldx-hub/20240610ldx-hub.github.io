"""Render the research marks. Run with Python and Pillow from the repo root."""
from math import cos, sin, pi, tau
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path("public/fx/fields")
SIZE = 96
SCALE = 8


def seed(x, y, r, h=None, angle=0):
    """A brush dab, in a 48-unit square centred at the origin."""
    a, b = cos(angle), sin(angle)
    points = []
    for i in range(32):
        t = tau*i/32
        u, v = r*cos(t), (h or r)*sin(t)
        points.append(((24+x+a*u-b*v)*SCALE, (24+y+b*u+a*v)*SCALE))
    pen.polygon(points, fill=255)


def urban(t):
    # A heat wave travels across the skyline.
    for i, count in enumerate([3, 5, 6, 4, 3]):
        wave = sin(t-1.2*i)
        for j in range(count):
            x = (i-2)*8 + j*.42*sin(t+j*.75-i)
            y = 15-j*(5.7+.58*wave)
            seed(x, y, 3.1-.16*j, 3.9+.35*wave, .19*sin(t-i+j))
    seed(13+1.3*sin(t), -14-1.6*sin(t), 4.65+.4*sin(t))


def population(t):
    # Six small groups contract and exchange places around a common centre.
    for i in range(6):
        a = i*tau/6 + t/3
        spread = sin(2*t+i*pi)
        for j in range(3):
            b = a+j*tau/3+.7*sin(t)
            d = 14+1.8*spread
            seed(d*cos(a)+4*cos(b), d*sin(a)+4*sin(b), 3.9+.5*spread)
    seed(0, 0, 4+sin(2*t))


def rural(t):
    # Each grain follows the bending stalk with a slight delay.
    def stem(y):
        return -.25*y + .006*y*y - 3 + (18-y)*.11*sin(t+y*.04)
    for y in (15, 7, -1, -9):
        seed(stem(y), y, 1.45, 5, .25-.012*y)
    for i in range(6):
        side = (-1)**i
        y = 11-i*4.5
        wind = sin(t+.55*i)
        seed(stem(y)+side*(7-.35*i), y-4, 2.65-.14*i, 8.6-.63*i,
             side*(.95-.06*i)+.21*wind)
    seed(stem(-15), -15, 2.2, 6.6, .45+.22*sin(t))


def politics(t):
    # Only the visible hemisphere of the tilted globe carries ink.
    for i, n in enumerate([6, 12, 16, 18, 16, 12, 6]):
        lat = (i-3)*.428
        for j in range(n):
            lon = tau*j/n+t
            x, y, z = cos(lat)*sin(lon), sin(lat), cos(lat)*cos(lon)
            if z > -.14:
                seed(18*(.91*x-.415*y), 18*(.415*x+.91*y),
                     1.52+1.05*z, 2.36, .43)


def governance(t):
    # A ripple passes along the colonnade under a fixed pediment.
    for i in range(-4, 5):
        seed(i*4.2, -17+abs(i)*2.3, 4.25, 2.75, .51*(1 if i>0 else -1))
        seed(i*4.1, 16, 4, 2.7)
    for i in range(4):
        for j in range(3):
            wave = sin(2*t-i*1.4-j*.52)
            seed((i-1.5)*9.4, -3+j*6+.8*wave, 2.9+.86*wave, 4.25, .13*wave)


def sources(t):
    # A heavy bead traces each of two links in opposite directions.
    for side in (-1, 1):
        for i in range(14):
            a = i*tau/14
            u, v = 7*side+12.5*cos(a), 7.8*sin(a)
            seed(.707*(u+v), .707*(v-u), 2.27+1.6*((1+cos(a-side*t))/2)**5)


def technology(t):
    # Project the twelve edges of a turning lattice, sharing corner points.
    a = pi/5+t/4
    for x in range(-2, 3):
        for y in range(-2, 3):
            for z in range(-2, 3):
                if (abs(x)==2)+(abs(y)==2)+(abs(z)==2) < 2:
                    continue
                u, v = x*cos(a)+z*sin(a), z*cos(a)-x*sin(a)
                seed(6.1*u, 6.1*(.91*y+.415*v), 1.82+.27*(.91*v-.415*y))


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for draw in (urban, population, rural, politics, governance, sources, technology):
        sheet = Image.new("RGBA", (12*SIZE, 8*SIZE))
        for i in range(96):
            mask = Image.new("L", (48*SCALE, 48*SCALE))
            pen = ImageDraw.Draw(mask)
            draw(tau*i/96)
            tile = Image.new("RGBA", (SIZE, SIZE))
            tile.putalpha(mask.resize(tile.size, Image.Resampling.LANCZOS).point(lambda x: round(x/17)*17))
            sheet.paste(tile, (i%12*SIZE, i//12*SIZE))
        sheet.save(OUT / (draw.__name__ + ".webp"), lossless=True)
