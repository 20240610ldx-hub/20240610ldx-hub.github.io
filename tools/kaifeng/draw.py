"""Original cutaways for the Kaifeng report. Run from the repo root with Python, Pillow and numpy.

No site photographs or traced figures. J gives the order of contact at the two ends
of the platform, not a surveyed cross-section. M (p. 370) gives the dimensions of
one arch in early trial work; only the clear span and opening height are scaled here.
All courses, stone sizes, broken edges, colour and perspective are illustrative.
"""
from pathlib import Path
from math import cos, sin, pi
from random import Random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path('public/figures/research/kaifeng')
OUT.mkdir(parents=True, exist_ok=True)
S = 3
rng = Random(1642)
noise = np.random.default_rng(1841)
u = rng.uniform


def start(w, h):
    global picture, pen
    picture = Image.new('RGBA', (w*S, h*S))
    pen = ImageDraw.Draw(picture)


def wash(name):
    # Multi-scale variation on the materials only. Transparent margins take the page colour.
    w,h = picture.size
    values = np.array(picture)
    tone = noise.normal(0, 8, (h,w)).astype('float32')
    for spacing, sigma in ((3,6), (13,7), (48,5), (120,5)):
        z = noise.normal(0, sigma, (h//spacing,w//spacing)).astype('float32')
        tone += np.asarray(Image.fromarray(z).resize((w,h), Image.Resampling.BICUBIC))
    values[:,:,:3] = np.clip(values[:,:,:3]+tone[:,:,None], 0,255)
    im = Image.fromarray(values).resize((w*2//S,h*2//S),Image.Resampling.LANCZOS)
    im.save(OUT/f'{name}.webp',quality=91,method=6)


def colour(c, gain=0):
    return tuple(max(0,min(255,round(t+gain))) for t in c)


def coords(points):
    return [(round(x*S),round(y*S)) for x,y in points]


def line(points,c,width=.5):
    pen.line(coords(points),fill=c,width=max(1,round(S*width)),joint='curve')


def poly(points,c,edge=None):
    pen.polygon(coords(points),fill=c)
    if edge: line([*points,points[0]],edge)


def shadow(points,blur=8,alpha=74):
    matte = Image.new('L',picture.size)
    ImageDraw.Draw(matte).polygon(coords(points),fill=alpha)
    stain = Image.new('RGBA',picture.size,(63,43,28))
    stain.putalpha(matte.filter(ImageFilter.GaussianBlur(blur*S)))
    picture.alpha_composite(stain)


def interpolate(a,b,t):
    return tuple(x+(y-x)*t for x,y in zip(a,b))


def point(q,s,t):
    return interpolate(interpolate(q[0],q[1],s),interpolate(q[3],q[2],s),t)


def face(q,c,rows,cols=0):
    # q is ordered top left, top right, bottom right, bottom left.
    poly(q,colour(c,-30))
    for i in range(rows):
        left=0
        n = cols or 1
        while left < .999:
            right = min(1,left+(u(.75,1.28) if left>0 or not i%2 else u(.25,.75))/n) if cols else 1
            if 1-right<.3/n: right=1
            l,r = left+.006/n,right-.006/n
            tint = colour(c,u(-14,15) if cols else u(-5,6))
            p=lambda s,t:point(q,l+s*(r-l),(i+t)/rows)
            corners = [p(.025,.01),p(.98,.02),p(1,.08),p(1,.91),p(.97,.98),p(.015,.98),p(0,.92),p(0,.09)]
            poly(corners if cols else [p(0,0),p(1,0),p(1,1),p(0,1)],tint)
            line([p(0,.09),p(.28,.05),p(.93,.07)],colour(tint,28 if cols else 9),.55)
            line([p(0,.98),p(.55,.96),p(1,1)],colour(tint,-35 if cols else -32),.58)
            if cols:line([p(.01,.1),p(.01,.9)],colour(tint,17))
            for _ in range(8 if cols else 90):
                s,t=u(.02,.90),u(.04,.95)
                line([p(s,t),p(s+u(.01,.09)*(1 if cols else .20),t+u(-.11,.07))],colour(tint,u(-44,32)),u(.1,.8))
            left=right


def block(x0,x1,y0,y1,z0,z1,c,rows,brick=False):
    # Axonometric section: south and east faces visible. Chipped strata at the ends.
    p=lambda x,y,z:(414+x+y*.62,303+x*.235-y*.52-z)
    corners=lambda z:[p(x0,y0,z),p(x1,y0,z),p(x1,y1,z),p(x0,y1,z)]
    a,b=corners(z1),corners(z0)
    face([a[0],a[1],b[1],b[0]],c,rows,round((x1-x0)/19) if brick else 0)
    face([a[1],a[2],b[2],b[1]],colour(c,-35),rows,round((y1-y0)/20) if brick else 0)
    poly(a,colour(c,33))
    for _ in range(int((x1-x0)*(y1-y0)*.07)):
        x,y=u(x0+2,x1-3),u(y0+2,y1-2)
        tone=colour(c,u(-17,64))
        line([p(x,y,z1),p(x+u(.2,3),y+u(-1,1),z1)],tone,u(.3,1.35))
    for _ in range(int((x1-x0)*(y1-y0)/600)):
        x,y=u(x0+5,x1-7),u(y0+6,y1-8)
        line([p(x,y,z1),p(x+3,y+2,z1),p(x+2,y+4,z1),p(x+6,y+6,z1)],colour(c,5),.45)
    line(a+[a[0]],colour(c,60),.85)
    # Fine vertical scars at the cut plane, not individual deposits.
    for _ in range(round((x1-x0)*.2)):
        x,z=u(x0,x1-3),u(z0,z1)
        line([p(x,y0,z),p(x+u(-1,2),y0,max(z0,z-u(.9,8)))],colour(c,-24))


def platform():
    start(840,490)
    p=lambda x,y,z:(414+x+y*.62,303+x*.235-y*.52-z)
    outline=[(-252,-166),(220,-163),(270,-99),(223,14),(249,141),(146,178),(-240,172),(-270,40)]
    for dx,dy,r,a in [(20,2,14,44),(4,2,4,74)]:
        shadow([(x+dx,y+dy) for x,y in [p(i,j,-23) for i,j in outline]],r,a)
    # Low, irregular footing: keep it deliberately distinct from the three features.
    ground=[]
    for a,b in zip(outline,outline[1:]+outline[:1]):
        for t in range(16):
            x,y=interpolate(a,b,t/16)
            ground.append((x+u(-4,4),y+u(-6,6)))
    for z in range(-22,1):
        poly([p(x,y,z) for x,y in ground],colour((132,114,89),u(-8,6)) if z else (205,184,150))
    for _ in range(5400):
        x,y=u(-230,224),u(-159,158)
        line([p(x,y,0),p(x+u(0,4),y+u(-1,1),0)],colour((198,175,139),u(-48,37)),u(.4,1.8))
    for _ in range(520):
        x,y=rng.choice(ground);x+=u(-20,20);y+=u(-8,9)
        line([p(x,y,-24),p(x+u(.2,4),y,-24)],colour((176,147,109),u(-48,40)),u(.3,1.6))
    # Expose a length of old wall at the near end, then the base of the platform across it.
    shadow([p(x,y,0) for x,y in [(-250,-135),(257,-134),(255,-42),(-250,-38)]],5)
    block(-162,164,38,141,0,65,(151,134,110),14)
    block(-58,58,-51,40,0,65,(151,134,110),13)
    block(-246,219,-145,-51,0,60,(176,124,80),21)
    block(-230,194,-141,-58,60,65,(182,131,83),2)
    # The back of the T rests on uncoloured matrix, not another continuation of the old wall.
    shadow([p(x,y,65) for x,y in [(-63,-130),(79,-131),(92,-62),(-54,-62)]],4,94)
    block(-164,166,34,142,65,114,(205,156,103),15)
    # Local brick facing only; show the earthen core at the cut.
    for x1,x2 in [(-161,-62),(62,165)]:
        block(x1,x2,30,34,65,86,(143,137,121),4,True)
    block(-61,61,-121,35,65,114,(205,156,103),15)
    block(-60,61,-125,-121,65,86,(143,137,121),4,True)
    block(61,65,-121,34,65,86,(143,137,121),4,True)
    shadow([p(x,y,114) for x,y in [(-164,65),(182,60),(185,127),(-164,128)]],4,112)
    block(-176,177,69,120,114,164,(155,102,72),15)
    block(-163,169,73,117,164,174,(158,104,72),3)
    block(-150,-60,75,115,174,180,(168,113,78),2)
    block(42,160,77,114,174,178,(164,109,73),2)
    # Edge breaks and short hatching across the cut ends of the rammed earth.
    for x,y0,y1,z0,z1,tint in [(219,-145,-51,0,60,(136,88,53)),(177,69,120,114,164,(111,67,49))]:
        for _ in range(185):
            y,z=u(y0,y1),u(z0,z1)
            line([p(x,y,z),p(x,min(y+3,y1),min(z+u(2,8),z1))],colour(tint,u(-37,28)),.58)
    # Local spalling and thin horizontal laminations on the exposed wall faces.
    # Their irregular ends stop short of the two contacts and leave the T legible.
    for xl,xr,y,bottom,top,c in [(-246,219,-145,0,60,(174,120,78)),(-176,177,69,114,164,(150,93,61))]:
        for i in range(78):
            x,z=u(xl,xr-19),u(bottom+1,top-2)
            pts=[]
            for j in range(15):
                if x>xr:break
                pts.append(p(x,y,z))
                z+=u(-.23,.23);x+=u(1,5)
            line(pts,colour(c,u(-28,27)),.58)
        for i in range(16):
            x=u(xl+6,xr-12)
            z=u(top-14,top)
            crack=[]
            for j in range(rng.randrange(4,14)):
                z-=u(1,4);x+=u(-2,2)
                crack.append(p(x,y,z))
                if rng.random()<.23:line([p(x,y,z),p(x+u(1,5),y,z-3)],colour(c,-29),.55)
            line(crack,colour(c,-40),.68)
        for i in range(32):
            x=u(xl+2,xr-6);z=u(bottom,top-8)
            poly([p(x,y,z),p(x+u(1,5),y,z+u(2,4)),p(x+u(4,7),y,z+u(-2,2))],colour(c,u(-33,36)))
    # Slightly eroded surfaces. Displace only this model; the measured opening in
    # the bridge plate must retain its exact vector silhouette.
    w,h=picture.size
    yy,xx=np.indices((h,w))
    for field in [xx,yy]:
        for size,sigma in [(3,.9),(13,1.4),(41,1.65),(115,2.8)]:
            drift=Image.fromarray(noise.normal(0,sigma,(h//size,w//size)).astype('float32'))
            field+=np.asarray(drift.resize((w,h),Image.Resampling.BICUBIC)).round().astype(int)
    picture.paste(Image.fromarray(np.asarray(picture)[yy.clip(0,h-1),xx.clip(0,w-1)]))
    wash('jinglong')


def bridge():
    # Trial dimensions in metres: clear width 5.8; rise 3.7 above 2.88 exposed pier.
    # Elliptical arch and receding slice are illustration, not a measured curvature or length.
    start(660,430)
    cx,base,k=281,366,45
    spring = base-2.88*k
    def arc(radius,t,d=0):
        return (cx+(2.9*k+radius)*cos(t)+d,spring-(3.7*k+radius)*sin(t)-d*.31)
    def ring(radius,d=0):return [arc(radius,i*pi/96,d) for i in range(97)]
    for x,w in [(36,115),(411,118)]:
        shadow([(x,base),(x+w+32,base+8),(x+w+94,base-17),(x+67,base-24)],8,105)
    face([(36,26),(529,26),(529,spring),(36,spring)],(163,151,132),39,26)
    face([(529,26),(599,4.3),(599,base-21.7),(529,base)],(102,96,84),29,3)
    for i in range(3):
        for j in range(64):
            a,b=i*15+.4,(i+1)*15-.35
            t0,t1=(j+.04)*pi/64,(j+.96)*pi/64
            q=[arc(a,t0),arc(a,t1),arc(b,t1),arc(b,t0)]
            poly(q,colour((139,127,110),u(-18,19)),(95,83,70))
            line(q[:2],(197,184,165),.6)
    for x1,x2 in [(36,cx-2.9*k),(cx+2.9*k,529)]:
        face([(x1,spring),(x2,spring),(x2,base),(x1,base)],(153,146,127),9,3)
    # Clip the receding soffit to the front opening, not to the arch behind it.
    mask=Image.new('L',picture.size)
    ImageDraw.Draw(mask).polygon(coords([*ring(0),(cx-2.9*k,base),(cx+2.9*k,base)]),fill=255)
    interior=Image.new('RGBA',picture.size)
    d=ImageDraw.Draw(interior)
    for i in range(9):
        z=i*16
        d.polygon(coords([(cx-2.9*k,spring+z),(cx-2.9*k+70,spring-22+z),(cx-2.9*k+70,spring-6+z),(cx-2.9*k,spring+16+z)]),fill=colour((101,94,82),u(-9,9)))
    for i in range(5):
        for j in range(23,64):
            a,b=i*14,(i+1)*14
            t0,t1=j*pi/64,(j+1)*pi/64
            q=[arc(0,t0,a),arc(0,t1,a),arc(0,t1,b),arc(0,t0,b)]
            d.polygon(coords(q),fill=colour((97,87,76),u(-7,7)-i*7),outline=(51,45,40))
    picture.paste(interior,mask=mask)
    poly([(528,19),(599,0),(599,6),(528,28)],(108,101,88))
    for i in range(13):
        x=36+i*493/13
        poly([(x,19),(x+37.5,19),(x+107.5,0),(x+70,0)],colour((192,187,169),u(-8,8)),(114,105,90))
        poly([(x,19),(x+37.5,19),(x+37.5,27),(x,27)],colour((125,122,111),u(-10,10)))
    # Rough section at either edge where the cut stops.
    for _ in range(530):
        x=rng.choice([u(32,43),u(523,533)]);y=u(57,360)
        line([(x,y),(x+u(-3,2),y+u(-4,2))],colour((132,113,86),u(-28,32)),u(.4,1.2))
    wash('zhou')


def carving(relief_only=False):
    """A free drawing from W's description (one horn, cloven feet, cranes, clouds).
    Not a facsimile, tracing, or proposal for the missing part of the carving.
    """
    from io import BytesIO
    import cairosvg
    global picture
    start(700,430)
    # Sixteen carved courses (B); the lower rough-work joints are only suggested.
    face([(19,16),(681,16),(681,256),(19,256)],(147,143,126),16,5)
    face([(19,256),(681,256),(681,402),(19,402)],(131,126,108),6,6)
    for _ in range(8500):
        x,y=u(20,677),u(257,398)
        line([(x,y),(x+u(-3,2),y+u(.3,3.5))],colour((134,127,114),u(-57,53)),u(.3,1.3))
    # A shallow stone relief. Derive light from the normal, then add the joints back.
    drawing = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 430" width="2100" height="1290">
      <defs>
        <path id="cloud" fill="none" stroke="white" stroke-width="4" d="M0 22 C20 22 26 15 35 15 C47 15 51 25 42 25 C30 25 34 4 51 4 C66 4 65 19 58 17 C50 16 63 7 74 12 C95 23 105 8 124 11 M8 31 C32 32 32 26 44 30 C59 36 70 20 82 21 L109 21"/>
        <g id="crane" fill="white">
          <path d="M0 10 Q33 12 39 6 Q43 2 47 8 Q50 14 71 15 L89 17 L72 20 Q52 19 46 13 Q43 9 38 10 L4 13Z"/>
          <path d="M68 18 Q44 0 35 -32 Q45 -24 53 -18 L45 -29 L62 -16 L56 -28 L80 -6 Q87 1 92 17 Q100 26 133 13 L115 22 L142 15 L123 24 L146 23 L124 29 L137 34 Q105 38 85 25 L67 24 Z"/>
          <path d="M85 19 L151 8 M85 22 L152 12" stroke="white" stroke-width="2"/>
        </g>
      </defs>
      <g fill="white">
        <use href="#cloud" x="38" y="32"/><use href="#cloud" transform="translate(162 36) scale(.65)"/>
        <use href="#cloud" x="487" y="31"/><use href="#cloud" x="526" y="198"/>
        <use href="#cloud" x="54" y="179"/><use href="#cloud" x="290" y="206"/>
        <use href="#cloud" transform="translate(558 85) scale(.75)"/>
        <use href="#crane" transform="translate(43 113) scale(.96) rotate(-7)"/>
        <use href="#crane" transform="translate(492 146) scale(1.12) rotate(3)"/>
        <path d="M287 131 C324 132 316 80 295 80 L269 89 L254 81 L259 68 L281 63 L298 51 L318 53 L353 23 L332 57 L349 50 L339 66 C366 89 350 117 383 120 C411 124 446 95 456 139 C458 152 447 163 443 165 L476 181 L507 187 L513 198 L500 198 L458 189 L414 169 L393 174 L360 168 Q324 184 309 163 L269 169 L222 157 L211 163 L202 153 L217 144 L263 151Z"/>
        <path d="M312 149 L263 119 L214 129 L201 126 L202 137 L259 135 L294 165Z M408 147 L406 177 L438 207 L474 217 L480 226 L462 225 L422 216 L382 166Z"/>
        <path d="M444 131 C475 131 472 73 536 83 C515 86 516 99 501 100 C520 101 526 96 548 97 C516 113 489 97 469 137 C458 149 456 143 444 131Z"/>
        <path d="M331 60 Q386 47 397 83 L364 73 L402 97 L361 87 L383 107 L349 100Z"/>
        <g fill="none" stroke="#333" stroke-width="3">
          <path d="M299 66 L307 63 L312 66 M263 75 L282 73 M320 84 C343 113 298 140 334 158 M421 135 Q394 135 410 158 M349 133 Q372 146 393 135 M357 155 L382 156 M325 61 L336 52"/>
        </g>
      </g></svg>'''.replace('href=', 'xlink:href=').replace('<svg ', '<svg xmlns:xlink="http://www.w3.org/1999/xlink" ')
    imprint = Image.open(BytesIO(cairosvg.svg2png(bytestring=drawing.encode()))).convert('L')
    # Use the same drawing as a displacement field on the sixteen courses.
    imprint.crop((57,48,2043,768)).filter(ImageFilter.GaussianBlur(3)).resize(
        (992,360),Image.Resampling.LANCZOS).save('public/kaifeng/carving.webp',quality=93,method=6)
    if relief_only:return
    relief = np.asarray(imprint.filter(ImageFilter.GaussianBlur(4)), dtype='float32')
    dy,dx=np.gradient(relief)
    tones=np.array(picture)
    tones[:,:,:3]=np.clip(tones[:,:,:3]+(relief*.12+dx*2.3+dy*3.1)[:,:,None],0,255)
    picture=Image.fromarray(tones)
    wash('bank')


if __name__ == '__main__':
    platform()
    bridge()
    carving()
