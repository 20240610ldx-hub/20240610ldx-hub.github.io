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
import os
shot.ORIGIN=os.getenv('KAIFENG_PREVIEW','https://site.test')
from shot import ORIGIN, DIST
sys.path.insert(0,str(Path(__file__).resolve().parent))
from media_check import serve_media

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
    for width,height,lang,model in [(1440,900,'',False),(375,812,'en/',False),(768,1024,'',False),(320,568,'en/',False),(1440,900,'',True),(390,844,'en/',True)]:
        page=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce')
        errors=[];media=[];assets=[]
        page.on('request',lambda req:assets.append(req.url.split('/')[-1]) if req.url.endswith(('excavation.glb','carving.webp')) else None)
        page.on('request',lambda req:media.append(req.url) if '.mp4' in req.url else None)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else None)
        if 'KAIFENG_PREVIEW' not in os.environ:page.route(ORIGIN+'/**',serve_media)
        page.goto(ORIGIN+'/'+lang+'research/kaifeng/'+('?model' if model else ''))
        page.wait_for_selector('[data-kf][data-ready]')
        page.evaluate('document.fonts.ready')
        assert page.locator('[data-kf] [data-index]').count()==14
        snapshots=[]
        for index in [*range(13),11,8,7,6,5,0]:
            page.locator(f'[data-kf] [data-index="{index}"]').click()
            page.wait_for_selector(f'[data-kf][data-view="{index}"]'+('[data-three-active]' if index>=4 else ':not([data-three-active])'))
            if index==0 and not snapshots:assert not media
            if index==5 and len(snapshots)==5:
                assert not assets,assets
            if not model and index in [1,2,3]:
                page.wait_for_function("i=>{const f=Number(document.querySelector('[data-scrub]').dataset.frame),v=document.querySelector('[data-flight]');return Number.isFinite(f)?Math.abs(f-i)<=1:(!v.seeking&&Math.abs(v.currentTime*60-i)<1)}",arg={1:637,2:747,3:847}[index],timeout=20000)
            if not model and index==1:
                assert page.evaluate("()=>{const c=document.querySelector('[data-scrub]'),v=document.querySelector('[data-flight]');return c.dataset.frame!==undefined?c.width===1920&&c.height===1080:v.videoWidth===1920&&v.videoHeight===1080}")
            if not model and index==0 and snapshots:
                page.wait_for_function("document.querySelector('[data-scrub]').dataset.frame==='0'")
            page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            state=page.evaluate('''()=>{
              const root=document.querySelector('[data-kf]');
              const c=[...root.querySelectorAll('.model canvas,video')].filter(c=>getComputedStyle(c).visibility==='visible'&&getComputedStyle(c).opacity==='1');
              const labels=[...root.querySelectorAll('[data-label][data-on]')];
              const t=root.querySelector('.voice[data-current]').getBoundingClientRect();
              const fits=labels.every(el=>{const b=el.getBoundingClientRect();return b.left>=-1&&b.right<=innerWidth+1&&b.top>=60&&b.bottom<=innerHeight+1});
              return [c.length,c[0]?.matches('[data-world],[data-three-close]')?c[0].getContext('webgl2').getError():0,root.hasAttribute('data-turn'),fits,document.documentElement.scrollWidth<=innerWidth,t.bottom<root.querySelector('.transport').getBoundingClientRect().top];
            }''')
            assert state==[1,0,index>=4,True,True,True],(width,index,state)
            image=Image.open(BytesIO(page.screenshot())).convert('RGB')
            if index>=4:
                expected=[['rafters','gates'],['ways'],['road'],['span'],['height','carved'],['length'],['base','wall'],['coin','sherd'],['east','west','in','out']][index-4]
                actual=page.locator('[data-kf] [data-label][data-on]').evaluate_all('els=>els.map(el=>el.dataset.label)')
                assert actual==expected,(width,index,actual)
            if index and len(snapshots)>=13:
                diff=ImageChops.difference(image,snapshots[index])
                if diff.getbbox():
                    diff.save(out/f'delta-{width}-{index}.png')
                    snapshots[index].save(out/f'first-{width}-{index}.png')
                    image.save(out/f'back-{width}-{index}.png')
                assert diff.getbbox() is None,(width,index,'return changed',diff.getbbox())
            snapshots.append(image)
        # The survey is reversible, even after visiting a different site.
        def chapter(i):
            page.locator(f'[data-kf] [data-index="{i}"]').click()
            page.wait_for_selector(f'[data-kf][data-view="{i}"]')
        chapter(4)
        page.locator('[data-current] [data-lock]').click()
        for i in range(4,13):
            chapter(i)
            page.wait_for_selector('[data-current] .record:visible')
            assert page.locator('[data-current] [data-lock]').get_attribute('aria-pressed')=='true'
            assert page.locator('[data-proof]').get_attribute('d'),i
            assert page.locator('[data-current] .record b').inner_text()==['G1','G1','G2','M · 370','Z4 · Z5','T1L','T1B · T1T · T1H','T1M','T1E · T1W'][i-4]
        chapter(13)
        page.wait_for_selector('[data-woven] [data-thread="2"]')
        assert page.locator('[data-kf] [aria-current="step"]').count()==1
        for k in range(6):
            page.locator(f'[data-thread="{k}"]').click()
            link=page.locator('[data-finding]:visible a')
            assert page.locator('[data-thread][aria-pressed="true"]').get_attribute('data-thread')==str(k)
            assert link.get_attribute('href')==['#daliang','#kf-sections','#gates','#kf-platform','#kf-bridge','#kf-floods'][k]
            assert page.locator(link.get_attribute('href')).count()==1
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.keyboard.press('ArrowDown')
        assert page.locator('[data-thread="0"]').get_attribute('aria-pressed')=='true'
        chapter(12)
        page.wait_for_selector('[data-current] .record:visible')
        page.keyboard.press('Escape')
        assert not page.locator('[data-kf][data-locked]').count()
        page.wait_for_selector('[data-label="east"][data-on]')
        assert sorted(assets)==['carving.webp','excavation.glb'],assets
        if model:assert not media,media
        else:assert media and len(set(media))==1,media
        assert not errors,errors
        col,row=(448,280) if width>900 else (260,446)
        sheet=Image.new('RGB',(col*3,row*5),'#343632')
        for i,im in enumerate(snapshots[:13]):
            im.thumbnail((col-1,row-1));sheet.paste(im,((i%3)*col,(i//3)*row))
        sheet.save(out/f'views-{width}-{model}.jpg',quality=91)
        print('OK',width,'model' if model else 'film','all views and reverse traversal',flush=True)
        page.close()
    browser.close()
