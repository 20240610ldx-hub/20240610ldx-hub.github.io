"""Build a new opening from aperture.py, the weave rushes and the original street.
Pass the weave frames directory as the first argument. With extra frame numbers
this writes only a preview sheet. The original flight stays available unaltered.
"""
import json, sys, os, subprocess
from pathlib import Path
import av, imageio_ffmpeg, cv2 as cv, numpy as np
from PIL import Image
sys.path.insert(0, str(Path(__file__).resolve().parent))
from encode_film import grade, root, ease
from weather import air

city=Path(sys.argv[1]) if len(sys.argv)>1 else Path('.')
w=int(os.environ.get('SIZE',1920));h=w*9//16
cache=root/'.astro/kaifeng';iris=cache/f'iris-{w}'
public=root/'public/kaifeng'
offset=224
portal=264
seam=392

def weathered_frames():
    # Prefer lossless street masters; a clean checkout can also use flight.mp4.
    street=Path(os.environ.get('STREET_RUSHES',str(cache/'film')))
    for i in range(portal-offset,seam):yield air(field(i),i)
    with av.open(str(public/'flight.mp4')) as old:
        s=old.streams.video[0];old.seek(int(seam/(60*s.time_base)),stream=s)
        for f in old.decode(video=0):
            i=round(f.pts*f.time_base*60)
            if i<seam:continue
            src=street/f'colour-{i:04}.png'
            img=cv.imread(str(src)) if src.is_file() else f.to_ndarray(format='bgr24')
            yield air(img,i)
# Haze and very sparse, defocussed particles outside the coin. Keep the
# black level high enough for the oxidised rim to read against the field.
u,v=np.meshgrid(np.linspace(0,1,w//3,dtype='f'),np.linspace(0,1,h//3,dtype='f'))
particles=np.random.default_rng(14).random((562,5))

def space(f):
    t=f/264
    glow=np.exp(-4.8*((u-.55)**2+(v-.22)**2))
    shaft=np.exp(-25*(u+v*.38-.55+t*.12)**2)
    air=(np.array([15.,16.,11.],'f')+glow[:,:,None]*[31,32,22]+shaft[:,:,None]*[6,11,15])
    canvas=cv.resize(air.astype('f'),(w,h),interpolation=cv.INTER_LINEAR)
    grain=np.zeros((h//2,w//2),'uint8')
    for x,y,r,s,a in particles:
        k=1+t*t*(1.3+r*2)
        x=.54+(x-.54)*k-t*.12*s;y=.55+(y-.55)*k-t*.07*a
        if not 0<x<1 or not 0<y<1:continue
        cv.circle(grain,(int(x*w*.5),int(y*h*.5)),int(.7+r**8*w/570),int((28+160*a)*(1-.72*r)), -1,cv.LINE_AA)
    dust=cv.resize(cv.GaussianBlur(grain,(5,5),.97),(w,h))
    return canvas+dust[:,:,None]*np.array([.38,.79,1.],'f')

from functools import lru_cache

@lru_cache(maxsize=2)
def field(i):
    return grade(i,folder=city,prefix='weave')
def plate(f):
    if f>=portal:return field(f-offset)
    path=iris/f'{f:04}.png'
    rgba=cv.imread(str(path),cv.IMREAD_UNCHANGED);assert rgba.shape==(h,w,4)
    # Leave dark air to the left of the casting during the title. The height
    # and width shrink together, including the projected aperture below.
    hold=1-ease(18,92,f)
    shrink=1-.135*hold
    drift=np.array([.096*w,.052*h])*hold
    if hold:
        rgba=cv.warpAffine(rgba,np.array([[shrink,0,drift[0]],[0,shrink,drift[1]]]),(w,h))
    alpha=rgba[:,:,3:4].astype('f')/255
    # Only light that passed through the actual bore sees the next shot.
    corners=np.array(json.loads(path.with_suffix('.json').read_text()))*[w,h]*shrink+drift
    matte=cv.fillConvexPoly(np.zeros((h,w),'uint8'),np.int32(corners),255)
    bg=space(f) if f<212 else np.zeros((h,w,3),'f')
    k=ease(94,264,f);radius=.295+.705*k
    # Start moving through the floodplain before the coin has cleared the
    # lens. Match both position AND velocity at frame 264, never hold a still.
    city_time=max(0,f-184)**2/160
    k=int(city_time);frac=city_time-k
    plain=cv.addWeighted(field(k),1-frac,field(k+1),frac,0)
    center=corners.mean(axis=0);scale=radius*w/plain.shape[1]
    settle=1-ease(210,263,f)
    tx=(center[0]-w*radius*.5)*settle;ty=(center[1]-h*radius*.48)*settle
    view=cv.warpAffine(plain,np.array([[scale,0,tx],[0,scale,ty]]),(w,h),borderMode=cv.BORDER_REPLICATE)
    # Focus pulls past the relief. Early in the shot the opening is only a glint.
    lock=ease(124,227,f)
    if lock<1:
        blur=cv.resize(cv.resize(view,(w//21,h//21),interpolation=cv.INTER_AREA),(w,h),interpolation=cv.INTER_CUBIC)
        view=cv.addWeighted(view,lock,blur,1-lock,0)
    bg[matte>0]=view[matte>0]*(.4+.6*lock)+np.array([30,62,99])*(1-lock)
    art=rgba[:,:,:3].astype('f')
    img=bg+(art-bg)*alpha
    # Slight halation from the bright edges of the bronze, not a screen fade.
    halo=cv.resize(cv.GaussianBlur(cv.resize(np.maximum(img-161,0),(w//4,h//4)),(19,19),4),(w,h))
    img+=halo*(.29*(1-ease(184,250,f)))
    return np.uint8(np.clip(img,0,255))

GOP=12

def encode():
    # A single native HD stream, including phones. Closed 200 ms groups
    # support backward seeking without a separate proxy stream.
    args=['-loglevel','error','-y','-f','rawvideo','-pixel_format','bgr24','-s','1920x1080','-r','60','-i','-',
          '-an','-c:v','libx264','-threads','12','-preset','slow','-g',str(GOP),'-sc_threshold','0','-bf','0',
          '-crf','27','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709',
          '-color_trc','bt709','-vf','scale=1920:1080:out_color_matrix=bt709',
          '-movflags','+faststart',str(cache/'aperture.mp4')]
    encoder=subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(),*args],stdin=subprocess.PIPE)
    try:
        from itertools import chain
        for img in chain((plate(i) for i in range(portal)),weathered_frames()):
            assert img.shape==(1080,1920,3)
            encoder.stdin.write(img.tobytes())
    finally:
        encoder.stdin.close()
        assert encoder.wait()==0

def validate(dest):
    with av.open(str(dest)) as data:
        s=data.streams.video[0]
        packets=[[p.pos,p.size,int(p.is_keyframe),round(p.pts*s.time_base*60)] for p in data.demux(s) if p.size]
        # Verify the mapping between file offsets and presentation timestamps.
        assert all(p[0]+p[1]==q[0] for p,q in zip(packets,packets[1:]))
        for i in range(0,len(packets),GOP):
            group=packets[i:i+GOP]
            assert group[0][2] and sorted(p[3] for p in group)==list(range(i,i+len(group)))
        assert (s.width,s.height)==(1920,1080)
        assert len(packets)==offset+811 and s.average_rate==60 and not data.streams.audio
        dest.with_suffix('.json').write_text(json.dumps(dict(width=s.width,height=s.height,description=list(s.codec_context.extradata),packets=packets),separators=(',',':')),encoding='utf8')
    with av.open(str(dest)) as data:
        last=None;deltas=[];images=[]
        for n,frame in enumerate(data.decode(video=0)):
            assert frame.pts*frame.time_base*60==n
            img=frame.reformat(width=400,height=225,format='rgb24').to_ndarray()
            if last is not None:deltas.append(cv.absdiff(img,last).mean())
            if n in (0,66,118,160,188,215,241,263,264,324,410,480,582,614,652,700,754,836,912,997,offset+810):images.append(img)
            last=img
        print('Frames',n+1,'seams',deltas[portal-3:portal+2],deltas[offset+seam-3:offset+seam+2],'maximum',max(deltas),np.argmax(deltas)+1,'bytes',dest.stat().st_size)
        assert n+1==offset+811
        Image.fromarray(np.vstack([np.hstack(images[i:i+3]) for i in range(0,len(images),3)])).save(cache/(dest.stem+'-sequence.jpg'),quality=94)

def publish():
    master=cache/'aperture.mp4'
    validate(master)
    with av.open(str(master)) as film:
        next(film.decode(video=0)).to_image().save(cache/'aperture.webp',quality=85)
    Image.open(public/'oxide.webp').convert('RGB').resize((768,768),Image.Resampling.LANCZOS).save(public/'bronze.webp',quality=78)
    for ext in ('json','mp4','webp'):
        src=master.with_suffix('.'+ext)
        src.replace(public/src.name)

if __name__=='__main__':
    if len(sys.argv)>2:
        imgs=[cv.resize(plate(int(n)),(560,315),interpolation=cv.INTER_AREA) for n in sys.argv[2:]]
        if len(imgs)%2:imgs.append(imgs[-1])
        cv.imwrite(str(iris/'grade.jpg'),np.vstack([np.hstack(imgs[i:i+2]) for i in range(0,len(imgs),2)]))
    else:
        assert w==1920
        encode()
        publish()
