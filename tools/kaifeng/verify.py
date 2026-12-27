"""Run after npm run build with python -I tools/kaifeng/verify.py.
Checks the shipped GLB, real WebGL draws and framing. Saves comparison sheets
in the ignored build cache. Visual review is still needed for material quality.
"""
import json
import struct
import sys
from pathlib import Path
from io import BytesIO
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import shot
shot.ORIGIN='https://site.test'
from shot import ORIGIN, DIST, serve

out=DIST.parent/'.astro'/'kaifeng'
out.mkdir(exist_ok=True,parents=True)
file=DIST/'kaifeng'/'assets'/'excavation.glb'
raw=file.read_bytes()
magic,version,total,length,kind=struct.unpack_from('<4s4I',raw)
assert (magic,version,total,kind)==(b'glTF',2,len(raw),0x4e4f534a)
gltf=json.loads(raw[20:20+length])
meshes={m['name']:m for m in gltf['meshes']}
assert set(meshes)=={'Coin','Glaze','Fracture','Section'}
for name,mesh in meshes.items():
    attributes=mesh['primitives'][0]['attributes']
    assert {'NORMAL','TEXCOORD_0','POSITION'}<=attributes.keys()
    shape=gltf['accessors'][attributes['POSITION']]
    assert shape['count']>600
    if name=='Section':
        assert shape['max'][:2]==[23,0] and shape['min'][:2]==[-23,-13]

with sync_playwright() as api:
    browser=api.chromium.launch(channel='msedge')
    for width,height,lang in [(1440,900,''),(375,812,'en/'),(768,1024,''),(320,568,'en/')]:
        page=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
        page.route(ORIGIN+'/**',serve)
        page.goto(ORIGIN+'/'+lang+'research/kaifeng/')
        page.wait_for_selector('[data-kf][data-ready]')
        page.evaluate('document.fonts.ready')
        assert page.locator('[data-kf] [data-index]').count()==11
        snapshots=[]
        for index in [0,1,2,3,4,5,6,7,8,9,10,9,0]:
            page.locator(f'[data-kf] [data-index="{index}"]').click()
            page.wait_for_selector(f'[data-kf][data-view="{index}"]'+('[data-three-active]' if index>=4 else ':not([data-three-active])'))
            if index in [1,2,3]:
                page.wait_for_function("i=>{const f=document.querySelector('[data-scrub]').dataset.frame,v=document.querySelector('[data-flight]');return f===String(i)||(!v.seeking&&Math.abs(v.currentTime*60-i)<1)}",arg={1:413,2:523,3:623}[index])
            page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            state=page.evaluate('''()=>{
              const root=document.querySelector('[data-kf]');
              const c=[...root.querySelectorAll('canvas,video')].filter(c=>getComputedStyle(c).visibility==='visible'&&getComputedStyle(c).opacity==='1');
              const labels=[...root.querySelectorAll('[data-label][data-on]')];
              const t=root.querySelector('.voice[data-current]').getBoundingClientRect();
              const fits=labels.every(el=>{const b=el.getBoundingClientRect();return b.left>=-1&&b.right<=innerWidth+1&&b.top>=60&&b.bottom<=innerHeight+1});
              return [c.length,c[0]?.matches('[data-world],[data-three-close]')?c[0].getContext('webgl2').getError():0,root.hasAttribute('data-turn'),fits,document.documentElement.scrollWidth<=innerWidth,t.bottom<root.querySelector('.transport').getBoundingClientRect().top];
            }''')
            assert state==[1,0,index>=4,True,True,True],(width,index,state)
            image=Image.open(BytesIO(page.screenshot())).convert('RGB')
            if len(snapshots)==11:
                # A round trip must restore a settled specimen to the same pixels.
                assert ImageChops.difference(image,snapshots[9]).getbbox() is None,(width,'return changed')
            snapshots.append(image)
        assert page.evaluate("performance.getEntriesByType('resource').filter(e=>e.name.endsWith('excavation.glb')).length")==1
        assert not errors,errors
        col,row=(448,280) if width>900 else (260,446)
        sheet=Image.new('RGB',(col*3,row*4),'#343632')
        for i,im in enumerate(snapshots[:11]):
            im.thumbnail((col-1,row-1));sheet.paste(im,((i%3)*col,(i//3)*row))
        sheet.save(out/f'views-{width}.jpg',quality=91)
        print('OK',width,'all views and reverse traversal',flush=True)
        page.close()
    browser.close()
