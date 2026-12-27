"""Render transparent gate first paints using the same shader and meshes as the live opener.
Usage: python -I tools/kaifeng/poster.py <port of the local Astro dev preview>
"""
import base64
from io import BytesIO
from pathlib import Path
import sys
from PIL import Image
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(channel='msedge')
    page=browser.new_page(viewport={'width':1400,'height':850})
    page.goto(f'http://127.0.0.1:{int(sys.argv[1])}/research/kaifeng/')
    data=page.evaluate('''async () => {
      const {createScene}=await import('/src/scripts/kaifeng/renderer.ts');
      const canvas=document.createElement('canvas'),img=new Image();
      img.src='/kaifeng/section-sm.webp'; await img.decode();
      const scene=createScene(canvas,img);
      scene.resize(1440,1080,1);
      scene.draw({yaw:0,pitch:15,span:36,target:[0,5,0],x:.5,y:.5,
        lift:0,roads:0,dig:0,highlight:0,turn:0,field:0,lens:0,city:0,tide:0,epoch:0},false);
      return canvas.toDataURL('image/png').split(',')[1];
    }''')
    image=Image.open(BytesIO(base64.b64decode(data)))
    assert image.getbbox() is not None
    image.save(Path('public/kaifeng/gate.webp'),quality=86,method=6)
    browser.close()
