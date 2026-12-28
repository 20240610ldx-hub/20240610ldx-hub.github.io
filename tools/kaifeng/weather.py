"""Art-directed weather for the two illustrative flood pulses, before encoding.
The scene already has animated Cycles sun and skylight. These passes add the
moving penumbra, shafts, rain curtain and back-scattering between eye and land.
No surveyed weather, no footage or still backgrounds.
"""
import cv2 as cv
import numpy as np

rng=np.random.default_rng(4410)
noise=np.zeros((768,1536),np.float32)
for n,a in [(6,.52),(13,.29),(26,.18),(60,.1),(146,.045),(390,.023)]:
    noise+=a*cv.resize(rng.standard_normal((n,2*n),dtype='f'),(1536,768),interpolation=cv.INTER_CUBIC)

x,y=np.meshgrid(np.linspace(0,1,640,dtype='f'),np.linspace(0,1,360,dtype='f'))

# Advect each plane of drops at a different speed. An independently generated
# random rain mask for each frame would look like shimmering video noise.
showers=[]
for count,length,speed in [(11500,8,12),(6200,15,22),(1650,27,34)]:
    drops=np.zeros((1080,1920),'f')
    drops[rng.integers(0,1080,count),rng.integers(0,1920,count)]=rng.uniform(.23,1,count)
    kernel=np.zeros((length+2,length+2),'uint8');cv.line(kernel,(length//2+3,0),(length//2-2,length),255,1,cv.LINE_AA)
    showers.append((cv.GaussianBlur(cv.filter2D(drops,-1,kernel.astype('f')/255),(3,3),.73),speed))

def smooth(a,b,t):
    p=np.clip((t-a)/(b-a),0.,1.);return p*p*(3-2*p)

def cloud(u,v):
    # OpenCV needs a matched pair of CV_32FC1 maps, even when one axis
    # was promoted to float64 by scalar interpolation of the weather keys.
    return cv.remap(noise,np.asarray(u,dtype='f'),np.asarray(v,dtype='f'),
                    cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT_101)

def air(img,n):
    if n<40 or n>=704:return img
    dawn=smooth(40,97,n)*(1-smooth(110,171,n))
    squall=smooth(298,391,n)*(1-smooth(444,537,n))
    wet=dawn*.73+squall
    amber=smooth(121,178,n)*(1-smooth(190,268,n))+smooth(448,522,n)*(1-smooth(550,670,n))
    wind=smooth(45,181,n)+smooth(300,542,n)
    horizon=float(np.interp(n,[40,132,263,330,390,450,536,650,704],[.315,.28,.26,.265,.32,.32,.24,.24,.20]))
    distance=horizon-y
    vapor=cloud(442*x+310+n*.89,780*y+160-28*wind)
    roof=smooth(-.027,.046,distance+vapor*.052)
    front=cloud(x*723+102+n*1.1,540*y+136+wind*41)
    edge=smooth(-.18,.73,front+.36-x*.31+wet*.42)
    # A broad cool shadow travels over the fields independent of the rain.
    shadow=cloud(x*832+220+1.74*n,864*y+106-180*wind)
    overcast=wet*(.125+.15*smooth(-.51,.5,shadow))
    rays=cloud(717*(x+.39*y)+n*.93,y*88+175)
    streaks=smooth(-.16,.87,rays+.14)*smooth(.87,.05,y)
    shafts=amber*(.24+.76*streaks)*smooth(-.14,.17,y)
    gain=(1-overcast-.34*wet*roof*(.63+.37*edge)+.085*shafts)
    mult=np.empty((360,640,3),'f');light=np.empty_like(mult)
    mist=wet*(.1+.9*edge)*np.exp(-((distance+.065)/.28)**2)
    for c in range(3):
        mult[:,:,c]=gain*(1+wet*[.16,.028,-.14][c]+amber*[-.13,.01,.037][c])
        light[:,:,c]=mist*[54,44,29][c]+wet*roof*front*[28,25,21][c]+shafts*[6,17,28][c]
    # Fine rain is near the viewer at street height, distant curtains at altitude.
    rain=smooth(350,401,n)*(1-smooth(451,502,n))
    if rain:
        fall=np.zeros((1080,1920),'f')
        for (layer,speed),strength in zip(showers,(14,23,22)):
            fall+=np.roll(layer,(n*speed,-round(n*speed*.279)),(0,1))*strength
        curtain=cv.resize(.37+edge*.63,(1920,1080))*rain*fall
    out=np.empty_like(img)
    for c in range(3):
        v=img[:,:,c]*cv.resize(mult[:,:,c],(1920,1080))+cv.resize(light[:,:,c],(1920,1080))
        if rain:v+=curtain
        if not (v.min()>-100 and v.max()<600):raise ValueError(f'Bad light pass at frame {n}')
        out[:,:,c]=np.clip(v,0,255)
    return out
