"""Support range requests in the in-memory Playwright distribution check."""
from shot import DIST,serve
import re

def serve_media(route):
    name=route.request.url.split('/')[-1]
    if name not in ('aperture.mp4','aperture-preview.mp4'):
        return serve(route)
    path=DIST/'kaifeng'/name
    size=path.stat().st_size
    request=route.request.headers.get('range','')
    match=re.fullmatch(r'bytes=(\d+)-(\d*)',request)
    if not match:
        return route.fulfill(path=str(path),content_type='video/mp4')
    start=int(match[1]);end=min(size-1,int(match[2] or start+1024*1024-1))
    with path.open('rb') as f:
        f.seek(start);data=f.read(end-start+1)
    route.fulfill(status=206,headers={'Accept-Ranges':'bytes','Content-Range':f'bytes {start}-{end}/{size}'},content_type='video/mp4',body=data)
