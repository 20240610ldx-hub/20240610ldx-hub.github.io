"""Rebuild the three independent study surfaces with Blender 5.

Run from repo root with Blender --background --factory-startup --python-exit-code 1
--python tools/kaifeng/blender_assets.py, or run with the official bpy wheel.
The editable .blend stays in the local build cache. GLB contains UVs + meshes.
Decorative chips, corrosion and the two specimen shapes are illustrative.
"""
import json
import math
import random
from pathlib import Path
import bpy

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public' / 'kaifeng' / 'assets'
CACHE = ROOT / '.astro' / 'kaifeng'
TAU = math.tau
sin, cos = math.sin, math.cos


def build(name, verts, faces, uv, smooth=True):
    # Browser y is vertical. Blender's glTF exporter converts Z up to Y up.
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x, -z, y) for x, y, z in verts], [], faces)
    assert not mesh.validate(), name
    mesh.update()
    layer = mesh.uv_layers.new(name='Surface')
    for loop in mesh.loops:
        u, v = uv[loop.vertex_index]
        layer.data[loop.index].uv = (u, 1-v)
    for face in mesh.polygons:
        face.use_smooth = smooth
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def cash():
    # Closed annulus with a square bore. Negative radii are square half-widths.
    section = [(-.21,-.071),(-.21,.066),(-.218,.078),(-.23,.081),(-.251,.078),
               (-.263,.067),(-.268,.051),(-.285,.047),(.50,.046),(.82,.045),
               (.864,.047),(.878,.051),(.886,.074),(.898,.081),(.965,.082),
               (.984,.076),(.998,.059),(1,.034),(.998,-.053),(.984,-.076),
               (.955,-.081),(.90,-.081),(.882,-.066),(.866,-.049),(-.27,-.049),
               (-.254,-.077),(-.221,-.078)]
    verts, faces, uv = [], [], []
    n = 192
    for k, (r, y) in enumerate(section):
        for i in range(n):
            theta = i*TAU/n
            a, b = cos(theta), sin(theta)
            radius = -r/max(abs(a), abs(b)) if r<0 else r
            wear = .002*cos(7*theta)+.003*sin(13*theta)+.0012*cos(44*theta)
            if radius>.94:
                radius += wear - .017*math.exp(-((theta-2.58)/.033)**2)
            x,z = a*radius,b*radius
            verts.append((x, y+.0022*sin(7*x+4*z)+.0015*cos(theta*16), z))
            uv.append((.5+x*.435,.5+z*.435))
            j = (i+1)%n
            p,q = k*n, ((k+1)%len(section))*n
            faces.append((p+i,p+j,q+j,q+i))
    build('Coin',verts,faces,uv)


def porcelain():
    # A double curved fragment, small chips on four fracture edges. Keep the
    # exposed ceramic body separate from the specular cobalt-painted faces.
    verts,uv,faces,rim = [],[],[],[]
    nx,nz = 70,54
    rng = random.Random(76)
    chips = [rng.uniform(-.023,.023) for _ in range(nx+1)]
    def idx(i,j,side):
        return (side*(nz+1)+j)*(nx+1)+i
    for side in [0,1]:
        for j in range(nz+1):
            v=j/nz
            for i in range(nx+1):
                u=i/nx
                x=(u-.5)*(1.53-.83*v)+.11*v+.14*sin(4*v)
                x+=(.022*cos(47*v)+.015*sin(98*v))*abs(u*2-1)**5
                z=(v-.5)*1.58+.126*sin(5*u+.31)+(.034*sin(32*u)+chips[i])*abs(v*2-1)**6
                y=.33*x*x+.29*z*z-side*(.094+.009*sin(4*z))
                verts.append((x,y,z))
                uv.append((.5+.53*x,.5+.51*z))
                if i<nx and j<nz:
                    a=idx(i,j,side)
                    face=(a,a+nx+1,a+nx+2,a+1)
                    faces.append(face if not side else face[::-1])
    edge=[idx(i,0,0) for i in range(nx)]+[idx(nx,j,0) for j in range(nz)]+[idx(i,nz,0) for i in range(nx,0,-1)]+[idx(0,j,0) for j in range(nz,0,-1)]
    length=len(edge)
    sideverts=[]
    for k,src in enumerate(edge):
        x,y,z=verts[src]
        sideverts.extend([(x,y,z),(x+rng.uniform(-.012,.012),y-.033,z+rng.uniform(-.012,.012)),verts[src+(nx+1)*(nz+1)]])
        a,b=3*k,3*((k+1)%length)
        for d in [0,1]:
            rim.append((a+d,b+d,b+d+1,a+d+1))
    build('Glaze',verts,faces,uv)
    build('Fracture',sideverts,rim,[(i//3/length,(i%3)/2) for i in range(len(sideverts))],False)


def section():
    # Only T1 uses metres. Relief goes into the cut face, never into survey x/y.
    verts,faces,uv=[],[],[]
    nx,ny=276,78
    rng=random.Random(1642)
    for j in range(ny+1):
        v=j/ny
        for i in range(nx+1):
            u=i/nx
            x,d=46*u,13*v
            h=12.25-d
            edge=min(8.7,(x-5.9)*8.7/16.2,(40.1-x)*8.7/14)-h
            z=.032*sin(x*2.7+sin(d*1.4))+.018*cos(d*9.4+x*.82)+rng.uniform(-.015,.015)
            if h>0:
                z-=.072*math.exp(-abs(edge)*7)
            z*=min(1,i,nx-i,j,ny-j)
            verts.append((x-23,-d,4+z))
            uv.append((u,v))
            a=j*(nx+1)+i
            if i<nx and j<ny:
                faces.append((a,a+nx+1,a+nx+2,a+1))
    build('Section',verts,faces,uv)


def main():
    if not bpy.app.background:
        raise RuntimeError('Use background Blender, leaving the open document untouched')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    OUT.mkdir(parents=True,exist_ok=True)
    CACHE.mkdir(parents=True,exist_ok=True)
    cash()
    porcelain()
    section()
    bpy.ops.wm.save_as_mainfile(filepath=str(CACHE/'study.blend'))
    name='excavation.glb'
    result=bpy.ops.export_scene.gltf(filepath=str(OUT/name), export_format='GLB', export_materials='NONE',export_yup=True,export_texcoords=True,export_normals=True)
    assert 'FINISHED' in result
    (OUT/'manifest.json').write_text(json.dumps({'asset':name,'version':2},indent=2)+'\n',encoding='utf8')


if __name__=='__main__':
    main()
