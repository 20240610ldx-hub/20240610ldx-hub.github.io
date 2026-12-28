/** A real square bore in a cast coin. Only the transforms are exported from
 * Blender. The meshes on the coin are the same meshes as in the city below. */
import {attributes,camera,program,sunView,unit,cross,type V3} from '../gl';
import type {createLens} from './lens';
import {mesh} from './dongjing';
import {Part,type Model} from './maquette';

const layout=['pos','normal','colour','material','base','size','params'];
const vertex=`#version 300 es
precision highp float;
in vec3 pos,normal,colour,base,size,params;
in float material;
uniform mat4 view,light;
uniform float frame;
out vec3 world,N,q;
flat out int kind;
void main(){
  float c=cos(params.x),s=sin(params.x);
  mat3 rot=mat3(c,0.,-s,0.,1.,0.,s,0.,c);
  float lift=smoothstep(params.z,params.z+31.,frame);
  world=rot*(size*pos);
  world.y=(world.y+base.y-4.16)*lift+4.16;
  world.xz+=base.xz;
  N=normalize(rot*(normal/size));
  kind=params.y<0.?-1:int(material==1.||material==4.?params.y:0.);
  q=(light*vec4(world,1.)).xyz*.5+.5;
  gl_Position=view*vec4(world,1.);
}`;
const finish=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 world,N,q;
flat in int kind;
uniform sampler2D oxide;
uniform sampler2DShadow depth;
uniform vec3 eye,sun;
uniform float frame;
out vec4 pixel;

const float PI=3.14159265;

// Interleaved Gradient Noise avoids blocky per-voxel hash jitter in PCF shadows.
float ign(vec2 p){
  return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715))));
}

// Smooth analytical studio environment (warm key softbox, cool zenith fill,
// dark teal floor, golden rim strip) so bronze reads like Cycles IBL without noise.
vec3 studioEnv(vec3 r,float rough){
  float sharpness=mix(26.,2.2,rough*rough);
  vec3 base=mix(vec3(.028,.048,.046),vec3(.085,.135,.142),smoothstep(-.35,.55,r.y));
  // Soft zenith sky dome fill
  base+=vec3(.18,.28,.31)*pow(max(r.y,0.),mix(2.6,1.1,rough));
  // Warm overhead key softbox
  vec3 keyDir=normalize(vec3(-.38,.58,-.72));
  base+=vec3(1.55,1.22,.82)*pow(max(dot(r,keyDir),0.),sharpness)*.88;
  // Secondary cool specular fill card
  vec3 fillDir=normalize(vec3(.74,.44,-.50));
  base+=vec3(.58,.78,.86)*pow(max(dot(r,fillDir),0.),sharpness*.72)*.55;
  // Low golden rim strip that catches the coin bevel
  vec3 rimDir=normalize(vec3(.18,.24,.95));
  base+=vec3(1.15,.78,.36)*pow(max(dot(r,rimDir),0.),sharpness*.65)*.46;
  return base;
}

float distributionGGX(float nh,float rough){
  float a=rough*rough;
  float a2=a*a;
  float d=nh*nh*(a2-1.)+1.;
  return a2/max(PI*d*d,1e-4);
}
float geometrySchlick(float nv,float rough){
  float r=rough+1.;
  float k=(r*r)/8.;
  return nv/max(nv*(1.-k)+k,1e-4);
}
vec3 fresnelRough(float cosTheta,vec3 F0,float rough){
  return F0+(max(vec3(1.-rough),F0)-F0)*pow(clamp(1.-cosTheta,0.,1.),5.);
}
vec3 aces(vec3 x){
  return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.);
}

void main(){
  vec3 v=normalize(eye-world),n=normalize(N);
  if(dot(n,v)<0.)n=-n;
  vec2 uv=world.xz*.00435+.5;
  vec3 pigmentLin=pow(texture(oxide,uv).rgb,vec3(2.2));
  float pits=texture(oxide,world.xz*.014).g;
  vec3 bronzeSrgb=vec3(.76,.53,.27);
  vec3 bronzeLin=pow(bronzeSrgb,vec3(2.2));

  vec3 albedo;
  float rough=.42;
  float metallic=.0;

  if(kind<0){
    float radius=length(world.xz);
    float edge=max(abs(world.x),abs(world.z));
    float lip=smoothstep(86.8,89.,radius)+1.-smoothstep(25.,28.,edge);
    float ring=1.-smoothstep(.12,.52+fwidth(radius),abs(radius-86.4));
    float chased=1.-smoothstep(.04,.20+fwidth(radius),abs(radius-94.));
    vec3 oxSample=texture(oxide,uv).rgb;
    float burnish=smoothstep(.08,.62,oxSample.r-oxSample.b+.14);
    float rimMask=clamp(.78*lip+ring+chased,0.,1.);
    vec3 patina=pigmentLin*vec3(.72,.92,.88);
    vec3 goldMetal=bronzeLin*(.72+.44*pits);
    albedo=mix(patina,goldMetal,rimMask);
    // Subtle cavity darkening near inner square hole and outer rim step
    albedo*=mix(.36,1.,smoothstep(-4.,7.,world.y));
    albedo*=.66+.34*smoothstep(0.,2.2,min(abs(radius-87.),abs(edge-26.6)));
    // Physically grounded metallic / roughness split between bare bronze and verdigris
    metallic=clamp(mix(.14,.88,rimMask)+.18*burnish*(1.-rimMask),0.,1.);
    rough=clamp(mix(.62,.26,rimMask)-.10*burnish+.08*(1.-pits),.22,.72);
    // Smooth mipmapped central-difference relief (eliminates dFdx/dFdy pixel shimmer)
    float e=.0022;
    float hL=texture(oxide,uv-vec2(e,0.)).g;
    float hR=texture(oxide,uv+vec2(e,0.)).g;
    float hD=texture(oxide,uv-vec2(0.,e)).g;
    float hU=texture(oxide,uv+vec2(0.,e)).g;
    vec3 bump=vec3((hL-hR)*1.35,0.,(hD-hU)*1.35);
    float roll=sin(PI*clamp((radius-88.)/11.,0.,1.)-PI*.5);
    vec2 rDir=radius>.01?world.xz/radius:vec2(1.,0.);
    n=normalize(n+vec3(rDir.x,0.,rDir.y)*(.28*roll*step(88.,radius)+.12*chased)+bump);
  }else if(kind==1){
    albedo=pow(vec3(.13,.43,.40),vec3(2.2))*(.86+.26*pits);
    metallic=.08;rough=.30;
  }else if(kind==2){
    albedo=pow(vec3(.09,.28,.25),vec3(2.2))*(.86+.26*pits);
    metallic=.06;rough=.36;
  }else if(kind==3){
    albedo=pow(vec3(.48,.30,.16),vec3(2.2))*(.86+.26*pits);
    metallic=.0;rough=.58;
  }else if(kind==4){
    albedo=pow(vec3(.93,.70,.29),vec3(2.2))*(.88+.24*pits);
    metallic=.82;rough=.26;
  }else{
    albedo=bronzeLin*(.82+.30*pits);
    metallic=.84;rough=.30;
  }

  // 9-tap Vogel-disk PCF shadow with smooth screen-space rotation
  float nl=max(dot(n,sun),0.);
  float nv=max(dot(n,v),.001);
  float bias=.00055+.0014*(1.-nl);
  vec3 at=q-vec3(0.,0.,bias);
  float texel=1.6/float(textureSize(depth,0).x);
  float phi=ign(gl_FragCoord.xy)*6.283185;
  float shade=0.;
  for(int i=0;i<9;i++){
    float r=sqrt((float(i)+.5)/9.)*texel;
    float a=float(i)*2.399963+phi;
    shade+=texture(depth,at+vec3(cos(a)*r,sin(a)*r,0.));
  }
  shade/=9.;

  // Cook-Torrance GGX direct lighting
  vec3 h=normalize(sun+v);
  float nh=max(dot(n,h),0.);
  float hv=max(dot(h,v),0.);
  vec3 F0=mix(vec3(.04),albedo,metallic);
  vec3 F=fresnelRough(hv,F0,rough);
  float D=distributionGGX(nh,rough);
  float G=geometrySchlick(nl,rough)*geometrySchlick(nv,rough);
  vec3 specDirect=(D*G*F)/max(4.*nl*nv,1e-4);
  vec3 kD=(vec3(1.)-F)*(1.-metallic);
  vec3 keyColor=vec3(2.35,1.88,1.28);
  vec3 direct=(kD*albedo/PI+specDirect)*keyColor*nl*(.10+.90*shade);

  // Subtle cool fill light from opposite sky quadrant
  vec3 fillDir=normalize(vec3(.65,.48,.58));
  float nFill=max(dot(n,fillDir),0.);
  vec3 fill=(kD*albedo/PI)*vec3(.24,.34,.38)*nFill;

  // Analytical studio IBL reflection
  vec3 r=reflect(-v,n);
  vec3 Fenv=fresnelRough(nv,F0,rough);
  vec3 envSpec=studioEnv(r,rough)*Fenv*(1.-rough*.35);
  vec3 envDiff=(vec3(1.)-Fenv)*(1.-metallic)*albedo*mix(vec3(.06,.09,.09),vec3(.19,.24,.26),.5+.5*n.y);

  // Warm bounce inside the bore as the camera dives through
  vec3 boreBounce=vec3(.09,.042,.012)*smoothstep(130.,213.,frame)*float(kind<0)*(1.-smoothstep(-4.,6.,world.y));
  vec3 lit=(direct+fill+envSpec+envDiff+boreBounce)*mix(.72,1.,smoothstep(-5.,7.,world.y));

  // ACES Filmic tone mapping + gamma encode
  vec3 mapped=pow(aces(lit*1.12),vec3(1./2.2));
  pixel=vec4(mapped,1.);
}`;
const empty=`#version 300 es
precision highp float;
in vec2 uv;
uniform vec3 eye,up,right,dir;
uniform vec2 aim,ratio;
uniform float frame;
out vec4 pixel;
void main(){
  vec2 st=(uv-aim)*ratio;
  vec3 ray=-dir+right*st.x+up*st.y;
  vec3 p=eye-ray*(eye.y/ray.y);
  // The plane lies INSIDE the solid metal. Rays through the opening
  // keep the actual WebGL landscape rendered by the previous pass.
  if(max(abs(p.x),abs(p.z))<22.&&ray.y<0.){
    discard;
  }
  float d=length((uv-vec2(.58,.46))*vec2(1.,1.18));
  vec3 sky=mix(vec3(.085,.122,.118),vec3(.032,.048,.049),smoothstep(0.,.78,d));
  // Soft warm atmospheric glow behind the coin silhouette
  sky+=vec3(.10,.085,.058)*exp(-4.2*dot(uv-vec2(.62,.36),uv-vec2(.62,.36)));
  // Smooth out-of-focus studio dust bokeh (low frequency, no jagged sparkles)
  float t=frame*.0012;
  vec2 g1=uv*vec2(14.,8.5)+vec2(t*1.1,-t*.55);
  vec2 c1=floor(g1);
  vec2 f1=fract(g1)-.5;
  float h1=fract(sin(dot(c1,vec2(12.9898,78.233)))*43758.5453);
  vec2 off1=vec2(fract(h1*17.1)-.5,fract(h1*31.7)-.5)*.45;
  float b1=smoothstep(.26,.02,length(f1-off1))*smoothstep(.84,.98,h1);
  vec2 g2=uv*vec2(26.,15.)+vec2(-t*.7,-t*.9);
  vec2 c2=floor(g2);
  vec2 f2=fract(g2)-.5;
  float h2=fract(sin(dot(c2,vec2(41.231,19.873)))*29384.21);
  vec2 off2=vec2(fract(h2*23.3)-.5,fract(h2*11.9)-.5)*.45;
  float b2=smoothstep(.20,.02,length(f2-off2))*smoothstep(.90,.99,h2);
  sky+=vec3(.48,.43,.32)*(b1*.24+b2*.16);
  pixel=vec4(sky,1.);
}`;
const keys=[
  [0,320,-31,35,5,8,.685,.48],[69,192,-11,24,25,10,.545,.49],
  [117,102,7,19,36,10,.49,.53],[168,113,17,40,19,6,.49,.615],
  [222,91,7,75,1,1,.5,.51],[259,57,0,88,0,0,.5,.5],[302,8,0,89.98,0,0,.5,.5],
];
function pose(t:number){
  const j=keys.findIndex(k=>k[0]>t),i=j-1,a=keys[Math.max(0,i-1)],b=keys[Math.min(j+1,keys.length-1)];
  const l=keys[i],r=keys[j],dt=r[0]-l[0],f=(t-l[0])/dt;
  return l.map((x,k)=>{
    const u=dt*(r[k]-a[k])/(r[0]-a[0]),v=dt*(b[k]-l[k])/(b[0]-l[0]);
    return x+(r[k]-x)*f*f*(3-2*f)+f*(1-f)*((1-f)*u-f*v);
  });
}
export async function castingData(){
  const img=new Image();img.src='/kaifeng/bronze.webp';
  const [buf]=await Promise.all([fetch('/kaifeng/casting.bin').then(r=>{if(!r.ok)throw Error('Missing casting');return r.arrayBuffer();}),img.decode()]);
  return {records:new Int16Array(buf),img};
}
export function mint(gl:WebGL2RenderingContext,models:Model[],data:Awaited<ReturnType<typeof castingData>>,lensPass:ReturnType<typeof createLens>){
  const metal=program(gl,vertex,finish,layout);
  const sunPass=program(gl,vertex,`#version 300 es\nprecision highp float;void main(){}`,layout);
  const air=program(gl,`#version 300 es\nout vec2 uv;void main(){uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(uv*2.-1.,0.,1.);}`,empty);
  const lists:number[][]=Array.from({length:6},()=>[]);
  for(let i=0;i<data.records.length;i+=10){
    const [k,x,z,y,w,h,d,angle,id,start]=data.records.subarray(i,i+10);
    lists[k].push(x/100,y/100,z/100,w/100,h/100,d/100,angle/1000,id,start);
  }
  const batches:{vao:WebGLVertexArrayObject;n:number;instances:number}[]=[];
  function add(v:Float32Array,instances:number[]){
    const vao=gl.createVertexArray()!;gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
    attributes(gl,metal,[['pos',3],['normal',3],['colour',3],['material',1]]);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(instances),gl.STATIC_DRAW);
    attributes(gl,metal,[['base',3],['size',3],['params',3]],1);
    batches.push({vao,n:v.length/10,instances:instances.length/9});
  }
  add(models[Part.Coin].vertices,[0,0,0,100,100,100,0,-1,-60]);
  (['house','hall','roof','block','cone'] as const).forEach((name,i)=>add(mesh(name,i===2?2:1),lists[i]));
  for(const id of [Part.Tower,Part.Roof,Part.Balcony,Part.Piers,Part.Doors])add(models[id].vertices,lists[5]);
  gl.bindVertexArray(null);
  const dim=innerWidth<760?1024:2048;
  const depth=gl.createTexture(),fb=gl.createFramebuffer(),oxide=gl.createTexture();
  const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  const maxAniso=aniso?Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1;
  gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,oxide);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data.img);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  if(aniso&&maxAniso>1)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,maxAniso);
  gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,depth);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,dim,dim);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  function paint(){for(const b of batches){gl.bindVertexArray(b.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,b.n,b.instances);}}
  return (frame:number)=>{
    const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,aspect=W/H;
    const t=Math.min(293,frame+24*Math.max(0,(frame-125)/139)**2);
    const [,span,az,el,z,y,fx,fy]=pose(t);
    const a=az*Math.PI/180,p=Math.min(89.98,el)*Math.PI/180;
    const dir:V3=[Math.sin(a)*Math.cos(p),Math.sin(p),Math.cos(a)*Math.cos(p)];
    const target:V3=[0,y,z],eye=dir.map((d,i)=>d*span/.6+target[i]) as V3;
    const right=unit(cross([0,1,0],dir)),up=cross(dir,right);
    const k=Math.max(0,1-frame/122)**2;
    const x=aspect<1.2?.5:fx,yScreen=aspect<1.2?fy+.105*k:fy;
    const lens=.6*(1+Math.max(0,aspect/1.85-1)*k-(aspect<1.2?.32*k:0));
    const m=camera(eye,target,2*Math.atan(lens*.5/aspect),aspect,2*x-1,1-2*yScreen,1,980);
    const sun=unit([-1,.72,.24-frame*.003]),light=sunView(sun,[-102,-10,-102],[102,34,102]);
    gl.enable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,dim,dim);
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(sunPass.p);
    gl.uniformMatrix4fv(sunPass.u.view,false,light);gl.uniform1f(sunPass.u.frame,t);paint();
    lensPass.capture(W,H);
    gl.viewport(0,0,W,H);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.useProgram(air.p);
    gl.uniform3fv(air.u.eye,eye);gl.uniform3fv(air.u.dir,dir);gl.uniform3fv(air.u.right,right);gl.uniform3fv(air.u.up,up);
    gl.uniform2f(air.u.aim,x,1-yScreen);gl.uniform2f(air.u.ratio,lens,lens/aspect);gl.uniform1f(air.u.frame,frame);
    gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
    gl.useProgram(metal.p);gl.uniformMatrix4fv(metal.u.view,false,m);gl.uniformMatrix4fv(metal.u.light,false,light);
    gl.uniform3fv(metal.u.eye,eye);gl.uniform3fv(metal.u.sun,sun);gl.uniform1f(metal.u.frame,t);
    gl.uniform1i(metal.u.depth,8);gl.uniform1i(metal.u.oxide,7);paint();gl.bindVertexArray(null);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    lensPass.resolve(.86,null,span/.6);
    gl.disable(gl.BLEND);
  };
}
