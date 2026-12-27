"""Produce material maps from the project's own materials.py and trench.py studies.
Run from the repository root with numpy, scipy and Pillow. RGB packs height,
roughness and metalness. These are invented surfaces, not measured artefacts.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, map_coordinates

out=Path(__file__).resolve().parents[2]/'public'/'kaifeng'
rng=np.random.default_rng(540)

def save(name,h,r,m):
    data=np.stack(np.broadcast_arrays(h,r,m),axis=-1)
    Image.fromarray(np.uint8(np.clip(data*255,0,255))).save(out/(name+'-surface.webp'),quality=93,method=6)

for key in ('oxide','glaze','section'):
    im=Image.open(out/(key+'.webp')).convert('RGB')
    im.thumbnail((1856,900))
    a=np.asarray(im,dtype='f')/255
    y,x=np.mgrid[:a.shape[0],:a.shape[1]]
    v=a.mean(axis=2)
    grain=blur(rng.standard_normal(v.shape),.9)
    if key=='oxide':
        red,green,blue=a.transpose(2,0,1)
        patina=blur(np.clip(.5+4.8*(green-red),0,1),1.2)
        corrosion=.42*patina+.22*blur(patina,5)+.34*grain
        save(key,.21+corrosion+.62*(v-blur(v,8)),.37+.48*patina+.11*grain,.87-.79*patina)
    elif key=='glaze':
        crack=np.clip((blur(v,2)-v)*3.4,0,1)
        save(key,.54-.47*crack+.042*grain+.04*blur(grain,6),.18+.31*crack+.023*grain,0)
    else:
        save(key,.5+1.35*(v-blur(v,9))+.23*grain,.89+.12*grain,0)

# Continuous microrelief for sun-baked earth, with inclusions and broken seams.
y,x=np.mgrid[:768,:768]/768

def field(nx,ny):
    return map_coordinates(rng.normal(size=(ny,nx)),[y*ny,x*nx],mode='grid-wrap',order=3)

silt=field(13,14)*.066+field(48,42)*.045+field(90,174)*.05+field(387,358)*.058
pebbles=np.clip((field(71,63)-1.63)*.32,0,.26)
save('soil',.49+silt+pebbles,.93-pebbles*.32,0)
wood=field(4,5)*.018+field(13,16)*.004
fibre=np.sin((y+wood)*np.pi*92)+.52*field(7,112)+.44*field(58,481)
save('wood',.51+.19*fibre,.54+.056*fibre,0)
# Offset masonry, coarse aggregate, variable seams, softened chipped edges.
u=x*6+np.floor(y*12)*.5+.012*field(38,65)
v=y*12+.019*field(74,39)
joint=np.clip(np.minimum(np.abs(u-np.round(u))*2,np.abs(v-np.round(v)))*13,0,1)
save('brick',.26+.34*joint+silt*.67,.93-.13*joint,0)
