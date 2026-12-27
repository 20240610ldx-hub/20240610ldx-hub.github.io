"""Offline opening. Run film-geometry.mjs first, then bpy 5.2 (background only).
Frames stay outside public until graded and encoded by encode_film.py.
"""
from pathlib import Path
import json, math, sys, time, os
import numpy as np
import bpy
from mathutils import Vector
from math import sin,cos,pi

D=Path(__file__).resolve().parents[2]/'.astro/kaifeng/film'
assert bpy.app.background
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
settings=bpy.context.preferences.addons['cycles'].preferences
settings.refresh_devices()
if any(x.type=='OPTIX' for x in settings.devices):
    settings.compute_device_type='OPTIX'
    for x in settings.devices:x.use=x.type=='OPTIX'
    scene.cycles.device='GPU'
scene.cycles.samples=int(os.environ.get('SAMPLES',9))
scene.cycles.use_denoising=True
scene.cycles.denoiser='OPTIX' if scene.cycles.device=='GPU' else 'OPENIMAGEDENOISE'
scene.cycles.max_bounces=2
scene.cycles.diffuse_bounces=1
scene.cycles.glossy_bounces=1
scene.cycles.use_adaptive_sampling=False
scene.cycles.use_animated_seed=False
scene.render.use_persistent_data=True
scene.render.film_transparent=True
scene.render.resolution_x=int(os.environ.get('SIZE',1920))
scene.render.resolution_y=scene.render.resolution_x*9//16
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.compression=10
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=.32
rng=np.random.default_rng(985)
world=scene.world=bpy.data.worlds.new('Hemispheric daylight')
world.use_nodes=True
bg=world.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.53,.726,1,1)
bg.inputs[1].default_value=.59

def ins(kind,name):
    o=bpy.data.objects.new(name,kind);scene.collection.objects.link(o);return o
sun=ins(bpy.data.lights.new('Sun','SUN'),'Sun');sun.data.angle=.093
camera=scene.camera=ins(bpy.data.cameras.new('Aerial'),'Aerial')
camera.data.clip_end=14500
camera.data.clip_start=.14
camera.data.lens=33.12
camera.data.sensor_fit='HORIZONTAL'

def material(name,scale,amplitude,roughness=.78):
    m=bpy.data.materials.new(name);m.use_nodes=True
    nodes=m.node_tree.nodes;link=m.node_tree.links.new
    bs=nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=roughness
    att=nodes.new('ShaderNodeAttribute');att.attribute_name='pigment'
    coord=nodes.new('ShaderNodeTexCoord');noise=nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=5
    link(coord.outputs['Object'],noise.inputs[0])
    mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.59
    link(att.outputs['Color'],mix.inputs[1]);link(noise.outputs['Fac'],mix.inputs[2]);link(mix.outputs[0],bs.inputs['Base Color'])
    bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.52;bump.inputs['Distance'].default_value=amplitude
    link(noise.outputs['Fac'],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
    # A soft broken cloud shadow, shared in world space by the entire plain.
    clouds=nodes.new('ShaderNodeTexNoise');clouds.inputs['Scale'].default_value=.00235;clouds.inputs['Detail'].default_value=3
    link(coord.outputs['Object'],clouds.inputs[0]);shadow=nodes.new('ShaderNodeValToRGB');curve=shadow.color_ramp
    curve.elements[0].position=.35;curve.elements[0].color=(.31,.41,.54,1)
    curve.elements[1].position=.62;curve.elements[1].color=(1.24,1.21,1.13,1)
    link(clouds.outputs['Fac'],shadow.inputs[0]);light=nodes.new('ShaderNodeMixRGB');light.blend_type='MULTIPLY';light.inputs[0].default_value=.89
    link(mix.outputs[0],light.inputs[1]);link(shadow.outputs[0],light.inputs[2]);link(light.outputs[0],bs.inputs[0])
    if name=='Foliage':
        bs.inputs['Roughness'].default_value=.91
        bs.inputs['Specular IOR Level'].default_value=.20
        link(att.outputs['Color'],bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value=.165
    return m
clay=material('Lime, timber, tile',3.7,.037)
leaf=material('Foliage',2.5,.31,.85)
water=material('Turbid water',1.25,.27,.245)
ground=material('Fields',.096,1.25)

def geo(name,p,faces,col,mat):
    p=np.ascontiguousarray(p,dtype='f');f=np.ascontiguousarray(faces,dtype='i');n=len(p)
    me=bpy.data.meshes.new(name);me.vertices.add(n);me.loops.add(f.size);me.polygons.add(len(f))
    me.vertices.foreach_set('co',p.ravel());me.loops.foreach_set('vertex_index',f.ravel());me.polygons.foreach_set('loop_start',np.arange(0,f.size,f.shape[1],dtype='i'));me.update()
    att=me.color_attributes.new(name='pigment',type='FLOAT_COLOR',domain='POINT')
    rgba=np.ones((n,4),'f');rgba[:,:3]=np.power(np.clip(col,.005,1),2.2)
    att.data.foreach_set('color',rgba.ravel());me.materials.append(mat)
    return ins(me,name)

def triangles(name,p,col,mat=clay):
    points=p.reshape(-1,3)[:,[0,2,1]].copy();points[:,1]*=-1
    return geo(name,points,np.arange(len(points),dtype='i').reshape(-1,3),col.reshape(-1,3),mat)

def read(name):return np.fromfile(D/(name+'.bin'),dtype='f').reshape(-1,10)
# At the scale of the gate, tile is satin, end grain absorbs light, and
# brick joints both cast shallow shadows and interrupt the reflections.
def masonry():
    m=material('Lime joints',15,.009,.87)
    nodes=m.node_tree.nodes;link=m.node_tree.links.new
    bs=nodes.get('Principled BSDF');coord=nodes.new('ShaderNodeTexCoord')
    rot=nodes.new('ShaderNodeVectorRotate');rot.rotation_type='X_AXIS'
    rot.inputs['Angle'].default_value=-pi/2;link(coord.outputs['Object'],rot.inputs['Vector'])
    block=nodes.new('ShaderNodeTexBrick');link(rot.outputs[0],block.inputs['Vector'])
    for k,v in [('Scale',1.0),('Brick Width',.58),('Row Height',.24),('Mortar Size',.012),('Mortar Smooth',.014)]:block.inputs[k].default_value=v
    block.inputs['Color1'].default_value=(.66,.599,.569,1)
    block.inputs['Color2'].default_value=(1.12,1.09,1.01,1)
    block.inputs['Mortar'].default_value=(.22,.194,.184,1)
    tint=nodes.new('ShaderNodeMixRGB');tint.blend_type='MULTIPLY';tint.inputs[0].default_value=.89
    link(bs.inputs[0].links[0].from_socket,tint.inputs[1]);link(block.outputs[0],tint.inputs[2]);link(tint.outputs[0],bs.inputs[0])
    seams=nodes.new('ShaderNodeBump');seams.invert=True;seams.inputs['Distance'].default_value=.019
    link(bs.inputs['Normal'].links[0].from_socket,seams.inputs['Normal']);link(block.outputs['Fac'],seams.inputs['Height']);link(seams.outputs[0],bs.inputs['Normal'])
    return m

def directional_grain(name,stretch,rough):
    m=material(name,1,.012,rough);nodes=m.node_tree.nodes
    mapping=nodes.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY';mapping.inputs[1].default_value=stretch
    noise=next(n for n in nodes if n.type=='TEX_NOISE')
    m.node_tree.links.new(noise.inputs[0].links[0].from_socket,mapping.inputs[0]);m.node_tree.links.new(mapping.outputs[0],noise.inputs[0])
    return m

wood=directional_grain('Cinnabar and open grain',(2.8,13,41),.61)
tile=directional_grain('Fired tiles',(24,6.2,11),.385)
wall=directional_grain('Compaction courses',(1.9,3.4,11),.94)
brick=masonry()
gate=read('gate');tower=triangles('Shuntian',gate[:,:3],gate[:,6:9]);ids=np.zeros(len(gate)//3,dtype='i')
for kind,mat in [(1,wall),(2,tile),(3,brick),(10,wood)]:
    tower.data.materials.append(mat);ids[gate[::3,9]==kind]=len(tower.data.materials)-1
tower.data.polygons.foreach_set('material_index',ids);del gate
lots=json.loads((D/'lots.json').read_text());batches={}
for shape,*lot in lots:
    x,y,z,w,h,d,r,g,b,a,role,seed=lot
    nearby=abs(x)<115 and -80<z<199
    if shape=='tree':
        if z>175 and abs(x)<120:continue
        level=2 if nearby else (1 if abs(x)<460 and -300<z<900 else 0)
    else: level=2 if nearby else (1 if shape=='hall' or abs(x)<400 and -460<z<299 else 0)
    if shape=='block' and role==1 and z>0:continue
    if shape=='field':continue
    if shape=='house' and role==0 and abs(x)<55 and z>173:continue
    if shape=='block' and role in [22,23]:continue
    if shape=='block' and role==3 and z==166:lot[6:9]=[.73,.571,.373]
    if shape in ['person','ox']:
        lot[2]-=49
        if -9<lot[2]<9: continue
    if shape=='bird':continue
    if shape=='block' and role==3 and z==166:continue
    kind='trees' if shape=='tree' else 'water' if role==2 else 'street' if role==20 else 'new' if role==21 else 'quay' if role==30 else 'crowd' if shape in ['person','ox'] else 'static'
    if shape=='boat' and role!=0:kind='boats'
    batches.setdefault((kind,shape,level),[]).append(lot)
actors=[]
for (kind,shape,level),records in batches.items():
    a=np.asarray(records,dtype='f');src=read(shape+str(level));mat=src[:,9]
    p=src[None,:,:3]*a[:,None,3:6];angle=a[:,9:10];x=p[:,:,0].copy();z=p[:,:,2].copy()
    p[:,:,0]=x*np.cos(angle)+z*np.sin(angle);p[:,:,2]=z*np.cos(angle)-x*np.sin(angle)
    col=np.broadcast_to(src[:,6:9],p.shape).copy();mask=np.isin(mat,[1,3,4,8]);col[:,mask]*=a[:,None,6:9]
    if kind=='trees':
        if level==2:p[:,mat==3,0:3]*=np.array([.83,.89,.83])
        col[:,mat==3]*=np.array([.83,1.03,.71]);col*=rng.uniform(.87,1.16,(len(a),1,1))
    if kind=='water':col[:]=[.29,.535,.49]
    if shape=='house' or shape=='hall':col[:,mat==1]*=np.array([.82,.91,1.02])
    if shape=='field':col*=np.array([1.,1.03,.80])
    if kind in ['quay','street','new']:
        # Four separately timed neighbourhoods. Old eaves tip before the new frame rises.
        for k in range(4):
            ids=np.where(((a[:,11]*4).astype(int)==k))[0]
            if not len(ids):continue
            v=p[ids];base=a[ids,None,:3];obj=triangles(kind,v+base,col[ids]);obj.shape_key_add(name='Standing');key=obj.shape_key_add(name='Weathering')
            v[:,:,0]+=.51*v[:,:,1];v[:,:,1]=.25*v[:,:,1]-.16*v[:,:,0]-.65
            altered=(v+base).reshape(-1,3)[:,[0,2,1]].copy();altered[:,1]*=-1
            key.data.foreach_set('co',altered.astype('f').ravel());actors.append((obj,kind,k,key))
    else:
        ob=triangles(kind,p+a[:,None,:3],col,leaf if kind=='trees' else water if kind=='water' else clay)
        if kind=='crowd':actors.append((ob,kind,0,None))
        if kind=='boats':
            ob.shape_key_add(name='Moored');row=ob.shape_key_add(name='Under way')
            q=p+a[:,None,:3];q[:,:,0]+=a[:,None,10]*12
            q=q.reshape(-1,3)[:,[0,2,1]].copy();q[:,1]*=-1;row.data.foreach_set('co',q.astype('f').ravel())
            actors.append((ob,kind,0,row))
    del col,p,src

# River ribbons and a fan of silt before the west road.
def grid(name,x,z,h,c,mat):
    x,z,h=np.broadcast_arrays(x,z,h);i=np.arange(x.size,dtype='i').reshape(x.shape)[:-1,:-1].ravel();n=x.shape[1]
    return geo(name,np.stack((x,-z,h),axis=-1).reshape(-1,3),np.stack((i,i+n,i+n+1,i+1),axis=1),c,mat)
river=np.array(json.loads((D/'river.json').read_text()));cx,z,w=river.T
u=np.linspace(-1,1,11)[None,:]
x=cx[:,None]+u*w[:,None]
channel=grid('Bian',x,z[:,None],.19,[.255,.444,.409],water)
channel.shape_key_add(name='Banks');key=channel.shape_key_add(name='Spate')
X=x+u*np.clip((z[:,None]+330)/670,0,1)*106
key.data.foreach_set('co',np.stack(np.broadcast_arrays(X,-z[:,None],.24+np.maximum(0,z[:,None])*.00046),axis=-1).astype('f').ravel())
# Near trees and rooflines are surrounded by a second tier of fine sprays.
for j in range(2):
    count=67
    trees=np.array([l[1:] for l in lots if l[0]=='tree' and abs(l[1])<160 and -50<l[3]<172],dtype='f')[j::2]
    a=np.repeat(trees,count,axis=0);theta=rng.random(len(a))*2*pi;radius=rng.uniform(.13,.42,len(a))
    center=a[:,:3].copy();center[:,0]+=radius*a[:,3]*np.cos(theta);center[:,2]+=radius*a[:,5]*np.sin(theta);center[:,1]+=a[:,4]*rng.uniform(.49,.91,len(a))
    src=read('tree0');v=(src[None,:,:3]-[0,.69,0])*a[:,None,3:6]*rng.uniform(.11,.29,(len(a),1,1))
    shade=rng.uniform(.59,1.34,(len(a),1,1))
    sprays=triangles('Leaf sprays',center[:,None,:]+v,np.broadcast_to(a[:,None,6:9]*shade*[.85,1.07,.68],v.shape),leaf)
    normals=v.reshape(-1,3)[:,[0,2,1]].copy();normals[:,1]*=-1;normals/=np.maximum(.0001,np.linalg.norm(normals,axis=1)[:,None]);sprays.data.normals_split_custom_set_from_vertices(-normals)
    # Small, obliquely lit, individually oriented sprays soften canopy outlines.
    if j<2:
        idx=np.where((np.abs(center[:,0])<101)&(center[:,2]>-24)&(center[:,2]<182))[0]
        ids=np.repeat(idx,20);size=a[ids,4:5];n=len(ids)
        c=center[ids]+rng.normal(0,.055,(n,3))*size
        e=rng.normal(0,.018,(n,3))*size;f=rng.normal(0,.019,(n,3))*size
        v=np.stack([c-e,c+e,c+f],axis=1)
        color=a[ids,None,6:9]*rng.uniform(.66,1.44,(n,1,1))*[.98,1.22,.83]
        # Sway separate groups of outermost leaves while trunks remain fixed.
        canopy=triangles('Crowns',v,np.broadcast_to(color,v.shape),leaf)
        actors.append((canopy,'wind',j,None))
# Swept agricultural strips, coloured and curved per parcel.
x,z=np.meshgrid(np.arange(-4700,4701,14.),np.arange(-5650,3400,14.));h=-.17+0*x
out=np.clip(np.maximum.reduce([np.abs(x)-1150,z-254,-z-2050])/340,0,1)
# Flatten the floodplain to the surveyed model datum under water and the road.
terrain=2.8*np.sin(.012*x+.003*z)+2.9*np.sin(.016*z)-3.1
river_centre=np.interp(z,river[:,1],river[:,0])
margin=np.minimum(np.abs(x-river_centre)-173,np.abs(x)-54)
h+=np.minimum(0.,out*terrain)*np.clip(margin/260,0,1)
base=grid('Plain',x,z,h,[.59,.47,.321],ground)
nodes=ground.node_tree.nodes;link=ground.node_tree.links.new
tex=nodes.new('ShaderNodeTexCoord');mapping=nodes.new('ShaderNodeVectorMath');mapping.operation='MULTIPLY';mapping.inputs[1].default_value=(.023,.013,.004);link(tex.outputs['Object'],mapping.inputs[0]);vor=nodes.new('ShaderNodeTexVoronoi');vor.inputs['Scale'].default_value=1;vor.inputs['Randomness'].default_value=.47
warp=nodes.new('ShaderNodeTexNoise');warp.inputs['Scale'].default_value=.0031;warp.inputs['Detail'].default_value=4;link(tex.outputs['Object'],warp.inputs[0]);shift=nodes.new('ShaderNodeVectorMath');shift.operation='SCALE';shift.inputs['Scale'].default_value=2.55;link(warp.outputs['Color'],shift.inputs[0]);add=nodes.new('ShaderNodeVectorMath');add.operation='ADD';link(shift.outputs[0],add.inputs[0]);link(mapping.outputs[0],add.inputs[1]);link(add.outputs[0],vor.inputs[0])
sep=nodes.new('ShaderNodeSeparateXYZ');link(vor.outputs['Color'],sep.inputs[0]);ramp=nodes.new('ShaderNodeValToRGB');rc=ramp.color_ramp;rc.elements[0].color=(.042,.104,.029,1);rc.elements[1].color=(.57,.379,.097,1);rc.elements.new(.5).color=(.213,.259,.056,1);link(sep.outputs[0],ramp.inputs[0]);
mask=nodes.new('ShaderNodeAttribute');mask.attribute_name='inside';attr=base.data.attributes.new(name='inside',type='FLOAT',domain='POINT');attr.data.foreach_set('value',np.clip((np.maximum.reduce([abs(x)-1090,z-4,-z-1920])+3)/18,0,1).astype('f').ravel());mix=nodes.new('ShaderNodeMixRGB');mix.inputs[1].default_value=(.35,.256,.151,1);link(mask.outputs['Fac'],mix.inputs[0]);link(ramp.outputs[0],mix.inputs[2]);link(mix.outputs[0],nodes.get('Mix (Legacy)').inputs[1] if nodes.get('Mix (Legacy)') else next(t for t in nodes if t.type=='MIX_RGB' and t!=mix).inputs[1])
# Tilth and stands of cereal growing under the camera at the western approach.
rows=245000;px=rng.uniform(-210,210,rows);pz=rng.uniform(79,324,rows)
keep=(np.abs(px)>7)&(((px+77)/48)**2+((pz-119)/34)**2>1.1)&((px<29)|(px>98)|(pz>150))
px=px[keep];pz=pz[keep];n=len(px);stem=np.stack((px,px*0-.17,pz),axis=1)
sprig=np.stack([stem-[.087,0,.03],stem+[.107,.0,.04],stem+np.stack([px*0+.15,rng.uniform(.24,.56,n),pz*0+.08],axis=1)],1)
crop=.5+.5*np.sin(px*.085+np.floor(pz/36.)*4.)
col=np.array([.44,.50,.19])+crop[:,None]*[.37,.15,.1];triangles('Cereals',sprig,np.broadcast_to(col[:,None,:],sprig.shape),leaf)
# Wheel ruts are sunk in a crown of compacted gravel. Leave the bridge clear.
rx,rz=np.meshgrid(np.linspace(-4.94,4.94,126),np.linspace(76,840,1140))
rut=np.exp(-((abs(rx+.09*np.sin(rz*.37))-1.26)/.074)**2)
ry=.092+.066*(1-(rx/5)**2)-.049*rut+.007*rng.normal(size=rx.shape)
rc=np.array([.775,.64,.457])-.14*rut.reshape(-1,1)-.082*np.abs(rx.reshape(-1,1)/5)**3+rng.uniform(-.045,.045,(rx.size,1))
curve=np.clip((rz-192)/260,0,1)
rx=rx*(1.+curve*.2)+curve*22*np.sin(.015*rz)
grid('Ruts',rx,rz,ry,rc,clay)
# Low levees, dry footpaths and trees give the road continuity out of frame.
for side in [-1,1]:
    i=np.linspace(210,766,350);offset=np.clip((i-192)/260,0,1)*22*np.sin(i*.015)
    bank=offset+side*(8+np.sin(i*.12)*1.1)
    grid('Verge',bank[:,None]+np.array([-1.,-.35,.28,.96]),i[:,None],np.array([-.16,.33,.36,-.14]),[.44,.437,.216],clay)
# Swept shadows and individual ridge tiles at the leading edge of the barbican.
for sign in (-1,1):
    for base,depth,width,rise in [(4.31+.73*6.72,3.24,6.24,1.81),(4.31+.42*6.72,3.25,6.42,1.21)]:
        u,v=np.meshgrid(np.linspace(-1,1,420),np.linspace(0,.93,16));lip=.611*(u**4)*(1-v)
        y=base+rise*(.66*v+.34*v*v)+lip+.056*(.5+.5*np.cos(68*pi*u))
        grid('Tile runs',u*width*(1-.45*v),45+sign*depth*(1-v),y,[.222,.264,.278],clay)
xx,zz=np.meshgrid(np.linspace(-201,201,220),np.linspace(65,216,131));bed=.52+.22*np.sin(.45*xx+.27*zz+np.cos(zz*.51))+.17*np.sin(zz+.22*xx)+rng.normal(0,.063,xx.shape);bed*=np.clip((zz-71)/12,0,1);bed*=np.clip((abs(xx)-2)/6,.43,1)
silt_colour=np.array([.625,.49,.348])+np.clip(bed.reshape(-1,1)-.55,-.34,.38)*[.35,.32,.27]
silt=grid('Silt',xx,zz,bed,silt_colour,clay)
wave=grid('Surge',xx,zz,.17*np.sin(.57*xx+.21*zz)+.12*np.cos(zz*1.8+.41*xx)+rng.normal(0,.075,xx.shape),[.56,.421,.265],water)
# Racked timber and roof fragments remain on the shoals as the water falls.
stranded=[]
for j in range(4):
    piece=read('block0')[:,:3]
    pos=rng.uniform([-47,.28,80],[47,.60,158],(19,1,3))
    pts=piece[None,:,:]*rng.uniform([.095,.09,.44],[.38,.27,3.4],(19,1,3));pts[:,:,0]+=pts[:,:,2]*rng.uniform(-.9,.9,(19,1))
    stranded.append(triangles('Driftwood',pts+pos,np.broadcast_to([.32,.205,.13],pts.shape)))
# Small bird groups follow two staggered trajectories above the gardens.
flock=[]
for j in range(2):
    count=7+j*3;g=read('bird0')
    p=g[None,:,:3]*rng.uniform(.47,.84,(count,1,1))
    p+=np.stack([np.arange(count)*2.4,rng.uniform(-1,1,count),np.abs(np.arange(count)-4)*1.72],1)[:,None,:]
    birds=triangles('Swifts',p,np.broadcast_to([.155,.129,.112],p.shape))
    birds.shape_key_add(name='Glide');wing=birds.shape_key_add(name='Wing')
    p[:,:,1]-=np.abs(g[:,0])*.43
    dest=p.reshape(-1,3)[:,[0,2,1]].copy();dest[:,1]*=-1;wing.data.foreach_set('co',dest.astype('f').ravel())
    flock.append((birds,wing))
# Broken banks along both sides of the approach and groups of roadside grasses.
for sign in (-1,1):
    count=10400
    z=rng.uniform(79,204,count);x=sign*(5.35+np.abs(rng.normal(0,.93,count))+.29*np.sin(z*.41))
    feet=np.stack((x,0*z-.14,z),axis=1);shade=rng.uniform(.6,1.14,(count,1,1))*[.514,.488,.19]
    plants=np.stack((feet-[.10,0,0],feet+[.05,.025,.039],feet+np.stack((x*0+.098,rng.uniform(.23,.59,count),z*0+.13),1)),1)
    triangles('Sedges',plants,np.broadcast_to(shade,plants.shape),leaf)
# Overlapping clusters on the six gate pines. Use random state separate from
# settlement generation so the same branches survive reverse travel.
pine_rng=np.random.default_rng(351)
for sign in [-1,1]:
    for x,z,h in [(13.8,6,4.8),(11.4,7.4,3.35),(14.7,-6.8,4.2)]:
        count=2400
        theta=pine_rng.random(count)*math.tau
        r=pine_rng.uniform(.07,.43,count)*h
        center=np.stack((x*sign+r*np.cos(theta),h+.29-r*.19+.22*np.sin(6*theta)+pine_rng.normal(0,.18,count),z*sign+r*np.sin(theta)),axis=1)
        e=pine_rng.normal(0,.079,(count,3));f=pine_rng.normal(0,.115,(count,3))
        color=pine_rng.uniform(.44,1.44,(count,1,1))*[.345,.423,.128]
        v=np.stack((center-e,center+e,center+f),1)
        triangles('Pine needles',v,np.broadcast_to(color,v.shape),leaf)
# Shot distance in miniature units. The first movement is a slow bank, the
# second sinks to the street, the third clears the projecting gate roof.
# frame, span, yaw, pitch, target xyz, vertical shift, storm, sunset
poses=np.array([[0,3260,-19,14,0,0,-450,.56,0,0],[38,2450,-15,13,-137,0,-181,.55,.84,0],[70,1310,-9,11,-147,0,-35,.55,.24,.75],[105,435,-7,10,-39,1,48,.53,0,.09],[130,156,-12,12,-5,2,91,.57,.07,0],[156,92,-8,13,-3,2,107,.59,.84,.05],[181,66,12,9,-6,3,110,.57,.93,.27],[210,62,28,15,-6,1,106,.62,.12,.91],[237,67,15,13,-4,2,93,.6,0,.43],[260,73,0,14,0,2,71,.59,0,0],[285,59,0,19,0,5,30,.53,0,0],[310,40,0,9,0,6,0,.52,0,0],[324,39,0,8,0,6.4,0,.513,0,0]],float)

def ease(a,b,t):
    x=max(0,min(1,(t-a)/(b-a)));return x*x*(3-2*x)

def pose(t):
    times=poses[:,0];i=min(len(times)-2,max(0,np.searchsorted(times,t)-1));j=i+1
    a,b=max(0,i-1),min(j+1,len(times)-1);step=times[j]-times[i];k=(t-times[i])/step
    q=poses.copy();q[:,1]=np.log(q[:,1]);u=(q[j]-q[a])*step/(times[j]-times[a]);v=(q[b]-q[i])*step/(times[b]-times[i]);value=(1-k*k*(3-2*k))*q[i]+k*k*(3-2*k)*q[j]+k*(1-k)*((1-k)*u-k*v);value[1]=math.exp(value[1]);return value

# Keys are authored in 24ths of a second. Evaluate the spline, moving
# geometry, light and shape keys independently for every 60 Hz exposure.
frames=[int(i) for i in sys.argv[1:]] if len(sys.argv)>1 else range(int(os.environ.get("FIRST",0)),int(os.environ.get("END",811)))
for number in frames:
    frame=number*24/60
    dest=D/f'plate-{number:04}.png'
    if len(sys.argv)==1 and dest.exists() and os.getenv('RESUME'):continue
    t0=time.time();_,span,yaw,pitch,cx,cy,cz,focus,storm,evening=pose(frame)
    storm=max(0,storm);evening=max(0,evening)
    y=math.radians(yaw);p=math.radians(pitch);dir=Vector((sin(y)*cos(p),-cos(y)*cos(p),sin(p)))
    camera.location=Vector((cx,-cz,cy))+dir*span*.92;camera.rotation_euler=(-dir).to_track_quat('-Z','Y').to_euler()
    camera.data.shift_y=(focus-.5)*9/16
    sun.rotation_euler=Vector((.75-1.6*evening,.5,-.95+.62*evening)).to_track_quat('-Z','Y').to_euler();sun.data.energy=3.9-3.55*storm+1.24*evening;sun.data.color=(1,.911-.24*evening,.762-.34*evening)
    bg.inputs[1].default_value=.61+.21*storm-.27*evening
    bg.inputs[0].default_value=(.61+evening*.22,.78,1.-evening*.29,1)
    key.value=ease(5,35,frame)*(1-ease(45,86,frame))
    for ob,kind,k,sk in actors:
        if kind=='wind':ob.location.x=ease(165,188,frame)*.13*sin(frame*.133+k)
        if kind=='boats':
            sk.value=ease(170,324,frame);ob.location.z=.032*sin(frame*.17)
        if kind=='quay':sk.value=ease(11+k*4,39+k*3,frame)*(1-ease(51+k*3,85+k*2,frame))
        if kind=='street':
            sk.value=ease(139+k*4,168+k*3,frame);ob.location.z=-4*ease(167,197,frame)
        if kind=='new':
            sk.value=1-ease(210+3*k,236+3*k,frame);ob.location.z=-3+3.15*ease(209+3*k,232+3*k,frame)
        if kind=='crowd':
            ob.location.z=-3*ease(124,139,frame)*(1-ease(237,253,frame));ob.location.y=-.17*(frame-256)
    silt.location.z=-1.3+1.34*ease(155,188,frame)-1.35*ease(224,251,frame)
    wave.location.z=-1+4.6*ease(135,168,frame)-4.6*ease(177,207,frame);wave.location.x=(frame-171)*.71
    for k,ob in enumerate(stranded):
        ob.location.z=-3+3.05*ease(147+k,171+k,frame)-3*ease(220+k,237+k,frame)+max(0,wave.location.z-.52)
        ob.location.x=(frame-170)*.24
    for j,(flier,wing) in enumerate(flock):
        flier.location=(.86*(frame-129)-36-26*j,-115+28*j,19.5+2.4*j+.74*sin(frame*.05));wing.value=.5+.47*cos(frame*.69+j)
    scene.render.filepath=str(D/f'current-{number}.png');bpy.ops.render.render(write_still=True)
    (D/f'current-{number}.png').replace(dest)
    print('Rendered',frame,round(time.time()-t0,2),flush=True)
