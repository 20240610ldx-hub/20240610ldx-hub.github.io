"""Grade the rendered frames. Encode a silent short-GOP seekable MP4.
Run with the main Python environment (OpenCV, Pillow, imageio-ffmpeg, NumPy).
Pass frame numbers for a contact sheet instead of writing the movie.
"""
from pathlib import Path
import sys, subprocess, time, os, json
import av
import cv2 as cv
import numpy as np
import imageio_ffmpeg as ff
from PIL import Image
cv.setNumThreads(2)

root=Path(__file__).resolve().parents[2]
d=root/'.astro/kaifeng/film'
out=root/'public/kaifeng'
rng=np.random.default_rng(99)
clouds=np.zeros((960,1920),np.float32)
for n,weight in [(5,.59),(11,.27),(23,.16),(45,.096),(93,.054),(189,.026),(387,.012)]:
    clouds+=weight*cv.resize(rng.standard_normal((n,n*2),dtype='f'),(1920,960),interpolation=cv.INTER_CUBIC)

def ease(a,b,t):
    f=np.clip((t-a)/(b-a),0,1);return f*f*(3-2*f)

def grade(number, *, folder=d, prefix='plate'):
    src=folder/f'{prefix}-{number:04}.png'
    if os.getenv('STREAM'):
        deadline=time.monotonic()+210
        while not src.is_file() and time.monotonic()<deadline:
            time.sleep(.25)
    if not src.is_file():raise FileNotFoundError(src)
    i=number*24/60
    rgba=cv.imread(str(src),cv.IMREAD_UNCHANGED)
    h,w=rgba.shape[:2]
    # Smooth sky and distance fields vary far more slowly than the 1080p RGB.
    sw,sh=w//3,h//3
    x,y=np.meshgrid(np.arange(sw,dtype='f')/sw,np.arange(sh,dtype='f')/sh)
    frame=rgba[:,:,:3].astype('f');alpha=rgba[:,:,3:4].astype('f')/255
    storm=np.interp(i,[0,40,72,130,164,185,210,240],[0,.87,.21,.09,1,.86,.2,0])
    gold=np.interp(i,[0,40,77,114,178,208,251,300],[0,0,.83,0,.17,.93,0,0])
    horizon=np.interp(i,[0,52,105,156,181,210,260,285,324],[.315,.28,.26,.27,.32,.24,.24,.17,.29])
    elevated=np.clip(horizon-y,0,1).astype('f');height=ease(-.05,.406,elevated)
    vapor=cv.remap(clouds,((x-.5)*184/(.122+elevated)+830+i*1.32).astype('f'),(190/(.138+elevated)+i*.74).astype('f'),cv.INTER_LINEAR,borderMode=cv.BORDER_REFLECT)
    cloud=ease(-.33,.71,vapor+.38*storm)*ease(.0,.17,elevated)
    glow=np.exp(-6*((x-.76)**2+(y-.15)**2))
    sky=np.empty((sh,sw,3),dtype=np.float32)
    for j,(a,b) in enumerate([(216,195),(236,133),(244,74)]):
        sky[:,:,j]=(a+(b-a)*height+glow*(j+1)*7)*(1-.26*storm)
        sky[:,:,j]+=cloud*(249-sky[:,:,j]-49*storm-13*vapor)
        sky[:,:,j]+=gold*[-39,-5,17][j]
    # Atmospheric light falls away gradually above the far bank. Keep contrast
    # through the middle distance. The lens is focused on the main enclosure.
    strength=(1-ease(horizon+.015,horizon+.183,y))*(1-.965*ease(265,310,i))
    strength*=1-.53*ease(112,158,i)
    strength+=.045*(1-y)
    contrast=1.064
    chroma=.12-.22*storm
    matrix=contrast*((1+chroma)*np.eye(3,dtype='f')-np.full((3,3),chroma/3,dtype='f'))
    frame=cv.transform(frame,matrix)-2.4
    factor=alpha*cv.resize(np.clip(1-strength,0,1),(w,h))[:,:,None]
    sky=cv.resize(sky,(w,h),interpolation=cv.INTER_CUBIC)
    frame=sky+(frame-sky)*factor
    near=(ease(.74,.99,y)+.4*(1-ease(.16,.49,y)))*(.60-.43*ease(55,120,i))
    blur=cv.resize(cv.resize(frame,(w//2,h//2),interpolation=cv.INTER_AREA),(w,h))
    frame+=(blur-frame)*cv.resize(near,(w,h))[:,:,None]
    frame*=cv.resize(1-.166*((x-.52)**2+(y-.45)**2),(w,h))[:,:,None]
    return np.uint8(np.clip(frame,0,255))

if __name__ != '__main__':
    pass
elif os.getenv('GRADE'):
    for i in range(int(os.environ.get('FIRST',0)),int(os.environ.get('END',811))):
        img=grade(i)
        if not cv.imwrite(str(d/f'colour-{i:04}.png'),img,[cv.IMWRITE_PNG_COMPRESSION,1]):raise IOError(i)
    print('Finished grading',i)
elif len(sys.argv)>1:
    imgs=[cv.resize(grade(int(i)),(600,338),interpolation=cv.INTER_AREA) for i in sys.argv[1:]]
    if len(imgs)%2:imgs.append(imgs[-1]);
    cv.imwrite(str(d/'proof.jpg'),np.vstack([np.hstack(imgs[j:j+2]) for j in range(0,len(imgs),2)]))
else:
    def load(i):
        if not os.getenv('PRINTS'):return grade(i)
        img=cv.imread(str(d/f'colour-{i:04}.png'))
        if img is None:raise IOError(i)
        return img
    first=load(0);h,w=first.shape[:2]
    Image.fromarray(first[:,:,::-1]).save(out/'flight.webp',quality=93,method=6)
    enc=subprocess.Popen([ff.get_ffmpeg_exe(),'-loglevel','error','-y','-f','rawvideo','-pixel_format','bgr24','-s',f'{w}x{h}','-r','60','-i','-','-an','-c:v','libx264','-preset','fast','-g','8','-bf','0','-crf','21','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-movflags','+faststart',str(d/'flight.mp4')],stdin=subprocess.PIPE)
    for i in range(811):
        img=load(i)
        enc.stdin.write(img.tobytes())
        if i in (0,90,160,250,330,408,466,530,604,690,760,810):
            cv.imwrite(str(d/f'graded-{i}.jpg'),cv.resize(img,(768,432),interpolation=cv.INTER_AREA))
    enc.stdin.close();assert enc.wait()==0
    # Closed GOPs, no B-frames. The binary is shared by the video element and
    # the optional WebCodecs scrubber. Save only offsets and the AVC descriptor.
    with av.open(str(d/'flight.mp4')) as movie:
        track=movie.streams.video[0]
        assert track.average_rate==60 and track.frames==811
        packets=[[packet.pos,packet.size,int(packet.is_keyframe)] for packet in movie.demux(track) if packet.size]
        assert len(packets)==811 and packets[0][2]
        info={'description':list(track.codec_context.extradata),'packets':packets}
        (d/'flight.json').write_text(json.dumps(info,separators=(',',':')),encoding='utf8')
    (d/'flight.mp4').replace(out/'flight.mp4')
    (d/'flight.json').replace(out/'flight.json')
