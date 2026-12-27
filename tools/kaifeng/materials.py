"""Generate ceramic glaze, illustrative cobalt brushwork and bronze corrosion.
These are material studies, not facsimiles of excavated finds. No inscriptions.
Each UV island occupies its own square texture. No source images.
"""
from pathlib import Path
import math, random
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.spatial import Voronoi

out=Path('public/kaifeng')
rng=np.random.default_rng(888);r=random.Random(888)
w=1024
y,x=np.mgrid[:w,:w].astype('f')/w
def field(n):
    return map_coordinates(rng.normal(size=(n+4,n+4)).astype('f'),[1+y*n,1+x*n],order=3)
def tint(stone,col,s):
    return stone+(np.asarray(col)-stone)*np.clip(s,0.,1.)[...,None]
def image(v): return Image.fromarray(v.clip(0,255).astype(np.uint8))
# Cobalt on a pale ground. Each tapered mark varies in pressure and opacity.
brush=Image.new('L',(w,w)); pen=ImageDraw.Draw(brush)
def stroke(a,b,c,width,ink=200,start=0.,end=0.):
    for i in range(181):
        t=i/180;px,py=[(1-t)**2*A+2*t*(1-t)*B+t*t*C for A,B,C in zip(a,b,c)]
        l=(max(0,math.sin(math.pi*t))**.82+start*(1-t)+end*t)*width*(.94+.06*math.sin(35*t))
        pen.ellipse((px-l,py-l,px+l,py+l),int(ink))
# An arcing stem, a blossom with an open centre, and two sprays of leaves.
stroke((117,827),(304,628),(345,435),4,220,1.1,.45)
stroke((334,505),(365,406),(547,327),5,234,.8,.22)
stroke((316,564),(486,411),(743,553),3,225,.7,.5)
stroke((252,680),(449,544),(569,652),4,199,.8,.25)
for px,py,ang,scale in [(344,514,-1.7,1),(388,506,.06,.94),(453,485,-.56,.69),(540,493,-.67,.9),(563,494,.77,.87),(475,485,1.9,.61),(292,619,.13,.64),(421,619,.87,.8),(469,615,-.36,.69),(246,697,-2.05,.8),(642,509,.55,.69),(668,516,-.34,.51)]:
    a,b=math.cos(ang)*scale,math.sin(ang)*scale
    def leaf(u,v):return px+u*a-v*b,py+v*a+u*b
    stroke(leaf(0,0),leaf(90,-11),leaf(156,51),18*scale,r.randint(155,211))
    stroke(leaf(0,0),leaf(68,-30),leaf(156,51),3*scale,218,.45)
    stroke(leaf(3,2),leaf(86,-8),leaf(129,24),2.5,94)
    stroke(leaf(2,3),leaf(94,59),leaf(138,47),8*scale,147)
for i in range(8):
    angle=i*math.pi/4
    def petal(u,v):return 535+u*math.cos(angle)-v*math.sin(angle),318+v*math.cos(angle)+u*math.sin(angle)
    stroke(petal(31,0),petal(98,-55),petal(114,0),10,208)
    stroke(petal(31,0),petal(98,55),petal(114,0),7,164)
    stroke(petal(27,0),petal(81,15),petal(103,0),12,124)
    stroke(petal(12,0),petal(32,-7),petal(63,0),3,217)
    pen.ellipse((*petal(12,0),*petal(12,0)),255)
for j in range(18):
    a=r.random()*math.tau;px=535+26*math.cos(a);py=318+26*math.sin(a);pen.ellipse((px-4,py-4,px+4,py+4),200)
for h,k in [(740,8),(774,3),(785,2)]:stroke((150,h+130),(540,h-129),(880,h-43),k,225,1,1)
# Fine crackle is warped so the polygon network never appears as a neat grid.
crazing=Image.new('L',(w,w));ink=ImageDraw.Draw(crazing)
vor=Voronoi(rng.random((290,2))*w*1.22-w*.11)
for pair in vor.ridge_vertices:
    if -1 in pair:continue
    pts=[tuple(vor.vertices[i]) for i in pair];ink.line(pts,r.randint(20,95),1)
coords=[y*w+1.6*field(48)+.77*field(182),x*w+1.6*field(43)+.8*field(161)]
crack=map_coordinates(np.array(crazing,dtype='f'),coords,order=1)
mark=map_coordinates(np.array(brush.filter(ImageFilter.GaussianBlur(1.4)),dtype='f'),coords,order=1)/220
pale=np.array([186,199,184])+field(8)[...,None]*3
colour=tint(pale,[17,61,94],mark*(.86+.08*field(32)+.06*field(126))+gaussian_filter(mark,10)*.36)
colour-=crack[...,None];colour+=(3*field(80)+2*field(350))[...,None]
image(colour).save(out/'glaze.webp',quality=91,method=6)
# Ochre copper alloy, azurite and malachite accretion, scattered pits, rubbed edges.
coarse=.53*field(5)+.4*field(13)+.2*field(36)+.17*field(74)
chips=field(256)*.25+field(550)*.23+rng.standard_normal(x.shape)*.16
radius=np.hypot(x-.5,y-.5)
edge=np.maximum(abs(x-.5),abs(y-.5))
rub=np.clip(1-np.minimum(abs(radius-.408),abs(edge-.102))*62,0,1)
alloy=tint(np.array([83,60,36]),[165,130,78],.4-.52*coarse+.9*chips)
alloy=tint(alloy,[27,55,46],.4+coarse+chips*.45)
alloy=tint(alloy,[66,132,110],(coarse+.44*chips-.34)*2)
alloy=tint(alloy,[129,178,138],(coarse+chips*.78-.75)*2)
alloy=tint(alloy,[211,167,95],rub*(.93+chips*.55))
alloy+=(chips*21+field(300)*6)[...,None]
for _ in range(220):
    x0,y0=r.randrange(10,w-10),r.randrange(10,w-10);size=r.randrange(1,7)
    block=alloy[y0-size:y0+size,x0-size:x0+size];block[:size]*=.7;block[size:]*=1.2
image(alloy).save(out/'oxide.webp',quality=91,method=6)
