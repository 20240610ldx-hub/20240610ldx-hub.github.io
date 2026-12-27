"""Render an illustrative block of trench T1 looking south. Run from repo root.
Meng Fanren, Palace Museum Journal (2008), pp.348–350: dimensions and soils.
Neither the contacts nor the surface are a survey. The two depth marks are
separate observations, placed by the web layer, never joined across the wall.
Requires numpy, scipy and Pillow. No external imagery or fonts.
"""
from pathlib import Path
import math
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates

OUT = Path('public/kaifeng')
OUT.mkdir(exist_ok=True, parents=True)
R = random.Random(1642)
rng = np.random.default_rng(1642)
S = 56  # pixels/metre; the cut runs from (2,9) to (48,22) on a 54 by 24 sheet
W, H = 46*S, 13*S
Y, X = np.mgrid[:H,:W].astype('f') / S

def noise(sx, sy):
    z = rng.standard_normal((int(13/sy)+5, int(46/sx)+5), dtype='f')
    return map_coordinates(z, [Y/sy+1, X/sx+1], order=3)

def blend(a, b, m):
    return a + (np.asarray(b, dtype='f') - a) * np.asarray(m, dtype='f')[...,None]

def rgb(a):
    return Image.fromarray(np.clip(a,0,255).astype('uint8'))

# Thin seams of clay, broken lenses of silt, and the much more even tamped lifts.
rough, medium, grit = noise(.47,.25), noise(.12,.09), noise(.026,.024)
fine = rng.standard_normal(Y.shape,dtype='f')
d = Y + .10*noise(2.6,1.8)+.033*rough+.012*medium+.005*grit
slip = d + .33*np.sin(X*.26+Y*.2) + .16*np.sin(d*1.4+X*.64)
soil = np.zeros((H,W,3),dtype='f')
# Painterly variations only. No numbered layers or inferred cross-wall boundaries.
for side, edge, cols in [
    (X<22,[0,.55,1.12,1.48,2.35,3.12,4.78,5.8,6.45,7.35,9.6,10.94,12.4],
     ['66513a','988264','b6a17d','ceb588','b09878','ceae7c','c49c72','a58665','ae7250','d1ae73','ae8e6c','856247','ab8459']),
    (X>=22,[0,.5,1.36,2.05,2.78,3.7,4.51,5.38,6.72,7.51,8.3,9.4,10.66],
     ['67523c','a4875d','ccb089','ddc293','c5a77f','b49972','a98c67','9b7c5d','ae8d65','b09b76','88715b','856347','ae8759'])]:
    for i,(h,col) in enumerate(zip(edge,cols)):
        seam = slip-h+.13*math.sin(i*7)*np.sin(.45*X+i)
        m = side & ((seam>0) | (i==0))
        soil[m] = list(bytes.fromhex(col))
        if i: soil -= (side*np.exp(-abs(seam)/.055)*31)[...,None]
soil += (noise(4,.05)*4 + noise(.8,.028)*4+noise(1.8,.62)*7)[...,None]
# A surviving trapezoid, 4 m at crown, 34.2 m at base, 8.7 m high. Its vertical
# placement and asymmetry are schematic. Three construction units, not dynasties.
u = X + rough*.045 + .025*medium + .008*grit
base = 12.25
h = base - Y + .035*noise(1.7,.7) + .012*medium
roof = np.minimum(np.minimum((u-5.9)*8.7/16.2,(40.1-u)*8.7/14),8.7)
wall = (h>=0)&(h<=roof)
# The last repair is only a low toe, surviving just over two metres.
outer = (u > 33.9 + .38*h) & (h < 2.2 + .06*rough)
added = u > 25.1 + .21*h - .026*h**2
mud = blend([161,96,61],[154,132,105],added)
mud = blend(mud,[193,142,78],outer)
lifts = Y*10 + .17*noise(1.6,1.4)+.062*medium+.034*grit
seam = np.minimum(lifts%1,1-lifts%1)
mud += (noise(2,.09)*8 - np.clip(1-seam*5,0,1)*(16+added*10) + (lifts%1-.5)*14 + noise(.9,.37)*5)[...,None]
shade = np.exp(-abs(roof-h)/.15)*27 + np.exp(-abs(h)/.12)*15
soil = blend(soil,mud,wall) - (shade*(roof>-.02)*(h>=-.25))[...,None]
soil += (fine*9+grit*8+medium*5+rough*4+noise(.04,.018)*6+noise(.45,1.9)*2)[...,None]
soil *= (1-.18*Y/13-.25*np.exp(-Y/.32)+.045*np.cos(X*.14))[...,None]
front = rgb(soil)
pen = ImageDraw.Draw(front,'RGBA')
# Fragments and vertical drying cracks; subdued so they cannot be read as finds.
for _ in range(10000):
    x,y = R.randrange(W),R.randrange(H)
    a=R.expovariate(1.1)+.45
    if not wall[y,x] and y>H*.45: a*=1.65
    c=R.choice([(64,33,18,105),(248,225,184,105),(76,51,33,120),(240,174,107,96)])
    pen.polygon([(x-a,y),(x+.45*a,y-a*.5),(x+a,y+.25*a),(x,y+a*.55)],fill=c)
for _ in range(180):
    x,y=R.uniform(0,W),R.uniform(0,H); pts=[(x,y)]
    for j in range(R.randint(4,21)):
        x+=R.uniform(-3,3); y+=R.uniform(1,6); pts.append((x,y))
    pen.line(pts,fill=(56,28,16,R.randrange(22,58)),width=1)
# A ploughed strip above the section, six metres wide in oblique projection.
top = rgb(np.array([170,141,93])+(noise(.4,.9)*6+noise(.065,.21)*9+noise(1.5,2)*6+grit*9+fine*8)[...,None])
pen = ImageDraw.Draw(top,'RGBA')
for i in range(110000):
    x,y=R.randrange(W),R.randrange(H)
    if abs(x-W*(.56+.022*math.sin(y/H*5)))<S*(1.1+.23*math.sin(y*.02)): continue
    grove = math.cos(.008*x+.003*y)+math.sin(y*.046+x*.007)
    if grove < -.9 and R.random()<.87: continue
    c=R.choice([(91,94,46,150),(106,105,52,172),(188,171,83,180),(222,189,109,132),(79,77,42,135)])
    pen.line((x,y,x+R.uniform(-7,4),y-R.uniform(3,16)),fill=c,width=R.randint(1,4))
side = rgb(soil[:,:336]*.62)
canvas=Image.new('RGBA',(54*S,24*S)); shadow=Image.new('L',canvas.size)
def points(pts): return [(round(x*S),round(y*S)) for x,y in pts]
ImageDraw.Draw(shadow).polygon(points([(1.9,22.1),(48.4,22.22),(52.8,20.1),(6.2,19.7)]),110)
canvas.paste((45,28,15,255),(0,0,*canvas.size),shadow.filter(ImageFilter.GaussianBlur(.56*S)))
canvas.paste(front,(2*S,9*S))
def face(im, corners, coeff):
    layer=im.transform(canvas.size,Image.Transform.AFFINE,coeff,Image.Resampling.BILINEAR)
    mask=Image.new('L',canvas.size);ImageDraw.Draw(mask).polygon(points(corners),255)
    canvas.paste(layer,(0,0),mask)
# Top projects right 3.6m and upward 2.2m; front stays undistorted.
face(top,[(2,9),(5.6,6.8),(51.6,6.8),(48,9)],(1,3.6/2.2,-(2+9*3.6/2.2)*S,0,12.97/2.2,-6.8*12.97/2.2*S))
face(side,[(48,9),(51.6,6.8),(51.6,19.8),(48,22)],(5.95/3.6,0,-48*5.95/3.6*S,2.2/3.6,1,-(9+48*2.2/3.6)*S))
pen=ImageDraw.Draw(canvas)
def line(pts,color,w): pen.line(points(pts),color,width=w,joint='curve')
def oval(x,y,rx,ry,c):pen.ellipse(points([(x-rx,y-ry),(x+rx,y+ry)]),fill=c)
# Small wind-bent trees. Branches and clustered leaf sprays are original artwork.
def tree(x,y,h):
    oval(x+.3,y,.30*h,.034*h,'#6e6541'); tip=x+R.uniform(-.08,.08)*h
    line([(x,y),(x-.05,y-.25*h),(tip,y-.68*h)],'#51412b',round(.024*h*S))
    for j in range(35):
        v=R.uniform(.42,.97); u=R.uniform(-.31,.31)*(1-abs(v-.68)*2.45)
        ax,ay=tip+u*h,y-h*v
        line([(x,y-h*v*.61),(ax-u*.36*h,ay+.13*h),(ax,ay)],'#5e4e36',max(1,int(h*.009*S)))
        for _ in range(56):
            a=R.random()*math.tau; r=R.random()**.52*.084*h; sx,sy=r*math.cos(a),r*math.sin(a)
            f=R.uniform(-.22,.22)+.5-u*.75-sy/h*3-.06*(j%3)
            c=tuple(int(b+d*f) for b,d in zip((51,60,41),(105,102,44)))
            oval(ax+sx,ay+sy,h*R.uniform(.009,.025),h*R.uniform(.006,.02),c)
for t in [(8,7.15,3.4),(9,7.3,4.7),(10.5,7.38,2.9),(39,7.25,3.9),(41,7.38,5.6),(43.2,7.52,3.15),(45,8.0,2.15)]:tree(*t)
for i in range(8600):
    x=R.uniform(2,47.93);y=R.uniform(8.8,9.03);a=R.uniform(.03,.24)
    if 26<x<29: continue
    line([(x,y),(x+R.uniform(-.12,.08),y-a)],R.choice(['#9e954c','#ae9043','#545531','#766f37','#685b36','#c3ae64']),R.randint(1,2))
# A ranging pole, rope, stakes and a surveyor (illustrative scale, not a find).
for x in (14,19,24,29,34):
    line([(x,8.55),(x+.47,8.57)],'#635233',3); line([(x,8.55),(x,7.84)],'#6e4325',5)
    if x<34: line([(x,7.94),(x+2.5,8.08),(x+5,7.94)],'#f4d8a0',2)
for i in range(12):line([(25.8,8.4-i*.2),(25.8,8.2-i*.2)],['#f3e6c3','#9d3420'][i%2],5)
x,y=26.4,8.4
oval(x+.24,y,.50,.055,'#69563d'); line([(x-.14,y),(x-.04,y-.78),(x+.17,y)],'#283233',8)
pen.polygon(points([(x-.14,y-1.41),(x+.15,y-1.44),(x+.21,y-.75),(x-.19,y-.73)]),'#bc4822')
line([(x-.10,y-1.33),(x-.38,y-1.06),(x-.58,y-1.21)],'#aa4125',7);oval(x,y-1.56,.115,.15,'#73442d');oval(x,y-1.71,.17,.09,'#ece3bc');oval(x-.04,y-1.68,.235,.032,'#fff3ce')
for name,image in [('trench',canvas),('section',front)]:
    image.save(OUT/(name+'.webp'),quality=88,method=6)
    image.resize((image.width//2,image.height//2),Image.Resampling.LANCZOS).save(OUT/(name+'-sm.webp'),quality=84,method=6)
