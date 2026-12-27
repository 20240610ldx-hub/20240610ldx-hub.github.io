"""Playwright playback and seek smoke test. Run after encode_film.py and build.
The output reports browser measurements, never inferred from the MP4 header.
"""
from pathlib import Path
import sys
import json
import av
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import shot
shot.ORIGIN='https://site.test'
from shot import ORIGIN, DIST, serve

out=DIST.parent/'.astro'/'kaifeng'
path=DIST/'kaifeng'/'flight.mp4'
with av.open(str(path)) as movie:
    stream=movie.streams.video[0]
    assert stream.average_rate==60 and stream.frames==811
    assert len(movie.streams.audio)==0
    assert stream.width==1920 and stream.height==1080
    print('H.264',stream.width,stream.height,stream.average_rate,stream.frames,path.stat().st_size,flush=True)
    pts=[f.pts for f in movie.decode(video=0)]
    assert len(pts)==len(set(pts))==811 and len({b-a for a,b in zip(pts,pts[1:])})==1

with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    page=browser.new_page(viewport=dict(width=1440,height=900))
    def local(route):
        if route.request.url.endswith('/flight.mp4'):
            return route.fulfill(status=200,body=path.read_bytes(),content_type='video/mp4')
        serve(route)
    page.route(ORIGIN+'/**',local)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto(ORIGIN+'/research/kaifeng/')
    page.wait_for_function("document.querySelector('[data-flight]').readyState>=2")
    page.wait_for_selector('[data-film]')
    page.locator('.transport .play').click()
    page.wait_for_function("document.querySelector('[data-flight]').currentTime>1.1")
    page.locator('.transport .play').click()
    snap=page.locator('[data-flight]').evaluate('v=>v.currentTime');page.wait_for_timeout(240)
    assert abs(page.locator('[data-flight]').evaluate('v=>v.currentTime')-snap)<.04
    page.locator('.transport .play').click()
    page.wait_for_function("document.querySelector('[data-flight]').currentTime>1.5")
    stats=page.locator('[data-flight]').evaluate('''async v=>{
      const start=v.getVideoPlaybackQuality(),t=performance.now(),media=v.currentTime;
      await new Promise(resolve=>v.addEventListener('ended',resolve,{once:true}));
      const end=v.getVideoPlaybackQuality(),seconds=(performance.now()-t)/1000;
      return {seconds,media:v.currentTime-media,decoded:end.totalVideoFrames-start.totalVideoFrames,dropped:end.droppedVideoFrames-start.droppedVideoFrames};
    }''')
    print('Autoplay',stats,flush=True)
    assert stats['decoded']>0
    page.wait_for_selector('[data-kf][data-three-active][data-view="4"]')
    page.wait_for_selector('[data-label="rafters"][data-on]')
    page.locator('.transport .play').evaluate('b=>{if(b.closest("[data-playing]")) b.click()}')
    for y in [4600,1560,3310,0]:
        page.evaluate('(y)=>scrollTo({top:y,behavior:"instant"})',y)
        page.wait_for_timeout(1600)
        print('Seek',y,page.evaluate('''()=>{const root=document.querySelector('[data-kf]');return [root.dataset.view,root.hasAttribute('data-film'),root.querySelector('[data-scrub]').dataset.frame,root.querySelector('video').currentTime]}'''),flush=True)
        assert page.locator('[data-kf][data-film]').count()==1
    assert not errors,errors
    page.evaluate('scrollTo({top:6720,behavior:"instant"})');page.wait_for_timeout(2000)
    page.wait_for_selector('[data-turn][data-three-active]')
    page.mouse.move(1010,524);page.mouse.down()
    delta=page.evaluate('''async()=>{
      const c=document.querySelector('[data-world]');const times=[];
      for(let i=0;i<105;i++){
        await new Promise(r=>requestAnimationFrame(r));
        c.dispatchEvent(new PointerEvent('pointermove',{clientX:1010+160*Math.sin(i*.04),clientY:524,pointerId:1,pointerType:'mouse',isPrimary:true}));
        if(i>10)times.push(performance.now());
      }
      return (times.length-1)*1000/(times.at(-1)-times[0]);
    }''')
    page.mouse.up();print('Orbit requestAnimationFrame rate',round(delta,1),flush=True)
    assert page.eval_on_selector('[data-three-close]',"c=>c.getContext('webgl2').getError()") == 0
    browser.close()
