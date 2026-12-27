"""A buried arch and a ranging pole. Editorial print, not a reconstruction.
Run after trench.py from the repository root. Requires Pillow, numpy and scipy.
"""
import math
import random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import map_coordinates, gaussian_filter

r = random.Random(350)
rng = np.random.default_rng(350)
w, h = 1536, 1024
ink, paper, red, clay = '#211e1a', '#f5efdc', '#b6482b', '#d6aa62'
base = Image.new('RGB', (w,h), red)
d = ImageDraw.Draw(base)
# Torn bands, taken from the warp of the illustrated trench.
soil = Image.open('public/kaifeng/section.webp').convert('L').resize((w,h))
s = gaussian_filter(np.asarray(soil, dtype='f'), (1,5))
for j, color in enumerate([ink, clay, red, ink, red, ink, clay, ink]):
    v = 75 + j * 118
    ridge = [(x,v+43*math.sin(x/317+j*.78)+20*math.cos(x/180)+1.3*(s[v,x]-115)) for x in range(w)]
    d.polygon(ridge+[(w,h),(0,h)], color)
    for _ in range(86):
        x = r.randrange(w); y = ridge[x][1]+r.gauss(0,24)
        d.polygon([(x,y),(x+r.randrange(10,200),y+r.randrange(-18,12)),(x-r.randrange(5,60),y+r.randrange(1,10))], r.choice([ink,color]))
# The staggered courses and broad, off-register ink silhouette carry the arch.
x0,y0 = 690,1016
def arc(a,b,rx,ry):
    return [(x0+rx*math.cos(t),y0-ry*math.sin(t)) for t in np.linspace(a,b,75)]
d.polygon(arc(0,math.pi,1030,744),ink)
for j in range(3):
    n=16+j*3
    for i in range(n):
        a,b=(i+j*.36)*math.pi/n,(i+1+j*.36)*math.pi/n
        u,v=554+j*148,491+j*82
        d.polygon(arc(a+.004,b-.01,u,v)+arc(b-.012,a+.006,u+136,v+70), r.choice([clay,red,red,red]) if j else paper)
        for _ in range(10):
            t=r.uniform(a,b); q=r.random(); x=x0+(u+136*q)*math.cos(t); y=y0-(v+70*q)*math.sin(t)
            d.polygon([(x,y),(x+math.cos(t)*r.randrange(10,68),y-math.sin(t)*r.randrange(4,48)),(x-4,y-3)],ink)
d.polygon(arc(0,math.pi,524,462),ink)
for _ in range(45):
    x=r.randint(172,1000); y=r.randint(841,1023)
    d.polygon([(x,y),(x+r.randint(34,260),y+r.randint(-12,4)),(x-21,y+6)],r.choice([clay,red]))
# Tall staff cuts through the image. Unequal dry strokes along one edge.
for j in range(11):
    x=1190-j*7; y=j*105-52
    d.polygon([(x-12,y),(x+88,y-3),(x+82,y+110),(x-19,y+109)],ink)
    d.polygon([(x,y),(x+68,y-2),(x+61,y+105),(x-7,y+109)],paper if j%2==0 else red)
    for i in range(4):
        d.line((x-3,y+20*i+12,x+(29 if i==2 else 13),y+20*i+11),ink,5)
# Simulate a ragged paper edge at two spatial scales.
y,x=np.mgrid[:h,:w].astype('f')
def warping():
    return sum(gaussian_filter(rng.standard_normal((h,w),dtype='f'),k)*gain for k,gain in [(1,3),(6,39),(26,290)])
coords=(y+warping(),x+warping())
art=np.stack([map_coordinates(c,coords,order=1,mode='nearest') for c in np.asarray(base).transpose(2,0,1)],axis=-1)
Image.fromarray(art).save(Path('src/assets/collage/study-kaifeng.jpg'), quality=92, optimize=True)
