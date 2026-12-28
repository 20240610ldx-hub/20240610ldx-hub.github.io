"""The imagined city on a square-hole coin. Offline Cycles, Blender 5.
Run film-geometry.mjs first. Numbered arguments render selected 60 Hz frames.
All geometry in miniature units: the layout here is NOT a historical map.
"""
import bpy, math, os, sys, json, runpy
from pathlib import Path
from math import sin, cos, tau, pi, atan2
from mathutils import Vector, Euler
import numpy as np

root = Path(__file__).resolve().parents[2]
size = int(os.getenv('SIZE', '1920'))
D = root / '.astro/kaifeng/film'
out = D.parent / f'iris-{size}'
out.mkdir(exist_ok=True)
assert bpy.app.background
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.refresh_devices()
if any(x.type=='OPTIX' for x in prefs.devices):
    prefs.compute_device_type='OPTIX'
    for x in prefs.devices: x.use=x.type=='OPTIX'
    scene.cycles.device='GPU'
    scene.cycles.denoiser='OPTIX'
scene.cycles.samples=int(os.getenv('SAMPLES','12'))
scene.cycles.use_denoising=True
scene.cycles.use_adaptive_sampling=False
scene.cycles.use_animated_seed=False
scene.cycles.max_bounces=3
scene.cycles.diffuse_bounces=1
scene.cycles.glossy_bounces=2
scene.render.use_persistent_data=True
scene.render.resolution_x=size
scene.render.resolution_y=size*9//16
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.compression=8
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
world=scene.world=bpy.data.worlds.new('Cold reflected light')
world.use_nodes=True
world.node_tree.nodes.get('Background').inputs[0].default_value=(.12,.23,.26,1)
world.node_tree.nodes.get('Background').inputs[1].default_value=.31
rng=np.random.default_rng(39)

def obj(data,name):
    o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);return o

def softbox(name,pos,target,color,power,w,h):
    lamp=obj(bpy.data.lights.new(name,'AREA'),name);lamp.location=pos
    lamp.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    lamp.data.shape='RECTANGLE';lamp.data.size=w;lamp.data.size_y=h
    lamp.data.color=color;lamp.data.energy=power
    return lamp

key=softbox('Late sun',(-125,-27,85),(0,0,0),(1,.71,.39),390000,65,24)
softbox('Sky',(73,98,79),(0,0,0),(.54,.88,1),295000,92,42)
softbox('Thin rim',(-53,123,26),(0,0,0),(1,.60,.24),280000,71,8)
softbox('Bounce',(15,-105,115),(0,0,0),(1,.87,.71),85000,85,90)
under=softbox('From beneath',(0,0,-25),(0,0,0),(1,.62,.31),36000,35,35)

def cast(name,color,metal,rough,texture=False):
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    nodes=mat.node_tree.nodes;link=mat.node_tree.links.new
    bs=nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1)
    bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
    tc=nodes.new('ShaderNodeTexCoord')
    def noise(scale):
        n=nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=5
        link(tc.outputs['Object' if not texture else 'Generated'],n.inputs[0]);return n.outputs['Fac']
    if texture:
        pat=nodes.new('ShaderNodeTexImage');pat.image=bpy.data.images.load(str(root/'public/kaifeng/oxide.webp'))
        mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.65
        link(pat.outputs[0],mix.inputs[1]);link(noise(52),mix.inputs[2]);link(mix.outputs[0],bs.inputs[0])
        pbr=nodes.new('ShaderNodeTexImage');pbr.image=bpy.data.images.load(str(root/'public/kaifeng/oxide-surface.webp'));pbr.image.colorspace_settings.name='Non-Color'
        sep=nodes.new('ShaderNodeSeparateColor');link(pbr.outputs[0],sep.inputs[0]);link(sep.outputs[1],bs.inputs['Roughness']);link(sep.outputs[2],bs.inputs['Metallic'])
        bumps=[(sep.outputs[0],.009),(noise(405),.0023)]
    else:
        n=noise(2.4);mix=nodes.new('ShaderNodeMixRGB');mix.inputs[1].default_value=(*(np.array(color)*.48),1);mix.inputs[2].default_value=(*(np.array(color)*1.35),1)
        link(n,mix.inputs[0]);link(mix.outputs[0],bs.inputs[0]);bumps=[(n,.056)]
    prev=None
    for source,dist in bumps:
        b=nodes.new('ShaderNodeBump');b.inputs['Distance'].default_value=dist;b.inputs['Strength'].default_value=.56
        link(source,b.inputs['Height'])
        if prev:link(prev,b.inputs['Normal'])
        prev=b.outputs[0]
    link(prev,bs.inputs['Normal']);return mat

bronze=cast('Corrosion',(.3,.23,.12),.72,.43,True)
alloy=cast('Exposed casting',(.58,.307,.097),.83,.32)
patina=cast('Malachite',(.037,.226,.184),.49,.48)
slate=cast('Dull verdigris',(.047,.111,.103),.66,.43)
stone=cast('Oxidised wall',(.35,.218,.13),.55,.67)
bright=cast('Burnished edge',(.94,.54,.155),.87,.265)
runpy.run_path(str(Path(__file__).with_name('blender_assets.py')))['cash']()
coin=bpy.data.objects['Coin'];coin.scale=(100,100,100)
coin.data.materials.append(bronze);coin.data.materials.append(alloy)
for f in coin.data.polygons:
    if f.index//192 in (1,2,12,14,15,25):f.material_index=1
sub=coin.modifiers.new('Lost wax','SUBSURF');sub.levels=1;sub.render_levels=1
# Cast mouldings pick up the thin rim light as the camera crosses their tangent.
for r,w,z in [(86.7,.25,5.0),(85.3,.14,4.75),(89.85,.15,8.21),(96,.19,8.18)]:
    bpy.ops.mesh.primitive_torus_add(major_radius=r,minor_radius=w,major_segments=500,minor_segments=8,location=(0,0,z))
    bpy.context.object.data.materials.append(bright)

assets={}
def mesh(name):
    if name not in assets:assets[name]=np.fromfile(D/(name+'.bin'),dtype='f').reshape(-1,10)
    return assets[name]

materials=[alloy,patina,slate,stone,bright]
batches={}
def place(kind,x,y,w,h,d,angle=0,z=4.33,accent=1,start=None):
    if start is None:
        # A wave turns counterclockwise around the square. A second wave lifts the roofs.
        turn=(atan2(y,x)+pi*.95)%tau/tau
        start=int((turn*145-69+(math.hypot(x,y)-35)*.57+rng.uniform(-9,9))/4)*4
    batches.setdefault((start,z),[]).append((kind,x,y,w,h,d,angle,accent))

def room(x,y,w,d,h,a=0,elite=False):
    place('hall2' if elite else 'house2',x,y,w,h,d,a,accent=int(rng.choice([0,1,2,2,2])))

# Each court has its own hall, long galleries and void, bordered by smaller wards.
for side in range(4):
    a=side*pi/2;c,s=cos(a),sin(a)
    def pt(x,y):return c*x-s*y,s*x+c*y
    for x in [-29,-15,15,29]:
        room(*pt(x,-35),11,6,5,a,True)
        room(*pt(x,-45),10,4,3.6,a)
        for d in (-5.2,5.2):room(*pt(x+d,-40),6.2,3,3.2,a+pi/2)
    for x in (-20,20):
        for dx in [-10,-3,4,11]:
            for y in [-51,-57,-63]:
                room(*pt(x+dx,y+rng.uniform(-.52,.52)),rng.uniform(5,6.7),rng.uniform(3,5),rng.uniform(2.2,3.9),a)
    for x in [-32,-24,-16,-8,8,16,24,32]:
        room(*pt(x,-70+rng.uniform(-1,1)),7,4,4,a)
    for x in [-6,6]: place('block0',*pt(x,-61),.29,.59,30,a,accent=4,start=-12)
    for x in [-22,22]:
        place('block0',*pt(x,-29.8),32,2.8,1.72,a,accent=3,start=side*17-44)
        for i in range(22):place('block0',*pt(x-15.5+i*1.47,-29.8),.92,.84,1.65,a,z=7,accent=0,start=side*17-37)
    for k in range(0,9):
        x=39+k*4.6
        for y in np.arange(-x+3,x-2,5.4):
            # Keep the corners open for pagodas, and the cardinal axes for processions.
            if y>0 or math.hypot(x,y)>82 or (x<53 and abs(y)>32) or rng.random()<.16:continue
            for u,v in ((x,y),(y,-x)):
                if min(abs(u),abs(v))<35 and (max(abs(u),abs(v))<48 or min(abs(u),abs(v))<32):continue
                room(*pt(u,v),rng.uniform(3.4,4.6),3.3,rng.uniform(1.9,3.1),a+(pi/2 if k%3 else 0))
    # The deep joints of each tier remain dark even when seen against the sun.
    px,py=pt(42,-42)
    for j in range(7 if side%2 else 5):
        w=11-j*.87
        place('block0',px,py,w*.60,2.55,w*.60,a,z=4.45+j*2.36,accent=0,start=side*34+j*3-58-(48 if side==2 else 0))
        place('roof2',px,py,w,2.1,w,a,z=6.3+j*2.36,accent=1,start=side*34+j*3-55-(48 if side==2 else 0))
    place('cone2',px,py,1.26,4.6,1.26,z=7.42+(6 if side%2 else 4)*2.36,accent=4,start=side*34-35-(48 if side==2 else 0))
    for k in range(3):
        for sideway in [-1,1]:
            for q in range(5):
                u=sideway*(10+q*5.05+rng.uniform(-.34,.34));v=-74-k*3.74
                if math.hypot(u,v)<84 and rng.random()>.15:
                    room(*pt(u,v),rng.uniform(3.4,4.8),rng.uniform(2,3.2),rng.uniform(1.9,3.7),a)
    # A complete miniature gate and three relief gates around the square.
    if side==0:place('gate',*pt(0,-37),.56,.75,.56,a,z=6.38,start=-40)
    else:room(*pt(0,-34),13,9,9,a,True)
    room(*pt(0,-58),15,10,10,a,True)
    for sideway in [-1,1]:
        for h in range(6):
            u=sideway*(10+h*4.85);v=-25.7
            if abs(u)>24:
                room(*pt(u,v),4,2.42,2.44,a)
        for h in range(6):
            u=sideway*(6.8+rng.uniform(-.3,.4));v=-65-h*3.33
            place('cone2',*pt(u,v),1.8,3.1,1.8,a,accent=2)
    for j in range(16):
        place('block0',*pt(0,-68.4-j),10,.46,.86,a,accent=3,start=side*18-37)
    for y in [-14,0,14]:room(*pt(-41,y),11,7,6,a+pi/2,True)

# A broken granulated bead rim, not numerals or an invented inscription.
for i in range(192):
    a=tau*i/192;r=92.7
    place('block0',r*cos(a),r*sin(a),2.45 if i%8==0 else 1.13,.35,.34,a,z=8.12,accent=4,start=-64)

# Broken concentric runs of metal islands become lanes, then the highest roofs.
for j in range(101):
    a=tau*(j+.13)/101
    if abs(sin(2*a))<.155:continue
    x,y=80*cos(a),80*sin(a)
    if min(abs(x),abs(y))<34 or max(abs(x),abs(y))<61:continue
    room(x,y,4.5,3.2,3.8,a+pi/2)
for side in range(4):
    a=side*pi/2
    for k in range(20):
        for sign in (-1,1):
            x=sign*(8+k*1.76);y=-67
            place('block0',x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),1.5,.48,.45,a,accent=4,start=-72)
# Tiny verdigris granules around a receding tide line. No change of random seed
# between exposures, and no geometric interference with the central window.
for j in range(1000):
    a=rng.uniform(0,tau);r=rng.normal(84,1.1);w=rng.uniform(.04,.37)
    place('cone2',r*cos(a),r*sin(a),w,w*1.68,w,a,accent=int(rng.choice([1,2,4])),z=4.63,start=-55)

if os.environ.get('PLACEMENTS'):
    # Publish transforms, not an export of the repeated meshes.
    kinds=['house2','hall2','roof2','block0','cone2','gate']
    packed=[]
    for (start,z),group in batches.items():
        for kind,x,y,w,h,d,a,color in group:
            if start==-55:continue  # subpixel grit is shaded, not instanced
            packed.append([kinds.index(kind),round(x*100),round(-y*100),round(z*100),
                           round(w*100),round(h*100),round(d*100),round(a*1000),color,start])
    path=root/'public/kaifeng/casting.bin'
    path.write_bytes(np.asarray(packed,dtype='<i2').tobytes())
    print(path,len(packed))
    sys.exit(0)

motion=[]
for (start,z),group in batches.items():
    verts=[];ids=[]
    for kind,x,y,w,h,d,a,color in group:
        src=mesh(kind);p=src[:,[0,2,1]].copy()*[w,-d,h]
        p[:,:2]=p[:,:2]@np.array([[cos(a),sin(a)],[-sin(a),cos(a)]])+[x,y]
        m=src[::3,9];idx=np.where(m==1,color,0)
        if kind=='block0':idx[:]=color
        if kind=='gate':idx=np.select([m==2,m==3,m==10,m==1],[1,3,4,3],default=0)
        verts.append(p);ids.append(idx)
    pos=np.ascontiguousarray(np.concatenate(verts),dtype='f');n=len(pos)
    me=bpy.data.meshes.new('Relief');me.vertices.add(n);me.loops.add(n);me.polygons.add(n//3)
    me.vertices.foreach_set('co',pos.ravel());me.loops.foreach_set('vertex_index',np.arange(n,dtype='i'));me.polygons.foreach_set('loop_start',np.arange(0,n,3,dtype='i'));me.update()
    for m in materials:me.materials.append(m)
    me.polygons.foreach_set('material_index',np.asarray(np.concatenate(ids),dtype='i'))
    ob=obj(me,'Borough');motion.append((ob,start,z))

cam=scene.camera=obj(bpy.data.cameras.new('Through the square'),'Through the square')
cam.data.lens=60;cam.data.sensor_fit='HORIZONTAL';cam.data.clip_end=3000
# Time, span, azimuth, elevation, aim x/y/z, frame x/y of aim.
keys=np.array([[0,277,-31,35,0,-5,8,.691,.452],
               [69,186,-11,24,0,-25,10,.545,.49],
               [117,102,7,19,0,-36,10,.49,.53],
               [168,113,17,40,0,-19,6,.49,.615],
               [222,91,7,75,0,-1,1,.50,.51],
               [259,57,0,88,0,0,0,.5,.5],
               [302,20,0,90,0,0,0,.5,.5]],float)

def pose(f):
    t=keys[:,0];i=max(0,min(len(t)-2,np.searchsorted(t,f)-1));j=i+1
    k=(f-t[i])/(t[j]-t[i]);a=max(0,i-1);b=min(len(t)-1,j+1)
    u=(keys[j]-keys[a])*(t[j]-t[i])/(t[j]-t[a]);v=(keys[b]-keys[i])*(t[j]-t[i])/(t[b]-t[i])
    if not i:u*=.2
    return keys[i]+(keys[j]-keys[i])*k*k*(3-2*k)+k*(1-k)*((1-k)*u-k*v)

def ease(a,b,v):
    t=min(1,max(0,(v-a)/(b-a)));return t*t*(3-2*t)

frames=map(int,sys.argv[1:]) if len(sys.argv)>1 else range(int(os.getenv('FIRST',0)),int(os.getenv('END',264)))
for f in frames:
    file=out/f'{f:04}.png'
    if os.getenv('RESUME') and file.exists():continue
    _,span,az,el,x,y,z,fx,fy=pose(f+24*ease(125,264,f))
    rot=Euler((math.radians(90-el),0,math.radians(az)))
    dist=span*cam.data.lens/36
    cam.rotation_euler=rot;cam.location=Vector((x,y,z))+rot.to_matrix()@Vector((0,0,dist))
    cam.data.shift_x=.5-fx;cam.data.shift_y=(fy-.5)*9/16
    cam.data.dof.use_dof=True;cam.data.dof.focus_distance=dist
    cam.data.dof.aperture_fstop=.021+.016*ease(115,210,f)
    for ob,start,base in motion:
        r=ease(start,start+31,f);ob.location.z=4.16+(base-4.16)*r;ob.scale.z=.005+.995*r
    key.location.y=-27+82*ease(0,175,f);under.data.energy=1800+35000*ease(116,239,f)
    # Project a window halfway down the bore. Its edges stay inside opaque metal;
    # the traced silhouette, not a screen-space mask, determines the aperture.
    from bpy_extras.object_utils import world_to_camera_view
    bpy.context.view_layer.update()
    corners=[world_to_camera_view(scene,cam,Vector((u,v,0))) for u,v in [(-22,22),(22,22),(22,-22),(-22,-22)]]
    file.with_suffix('.json').write_text(json.dumps([[p.x,1-p.y] for p in corners]))
    scene.render.filepath=str(out/'render.png');bpy.ops.render.render(write_still=True)
    (out/'render.png').replace(file)
    print('Exposure',f,flush=True)
