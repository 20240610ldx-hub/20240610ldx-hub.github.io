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
void main(){
  vec3 v=normalize(eye-world),n=normalize(N);
  if(dot(n,v)<0.)n=-n;
  vec2 uv=world.xz*.00435+.5;
  vec3 pigment=texture(oxide,uv).rgb;
  float pits=texture(oxide,world.xz*.018).g;
  vec3 gold=vec3(.63,.39,.17);
  vec3 c=kind==1?vec3(.12,.415,.385):kind==2?vec3(.075,.24,.225):kind==3?vec3(.48,.29,.15):kind==4?vec3(.98,.75,.26):gold;
  float rough=.32;
  if(kind<0){
    float radius=length(world.xz);
    float lip=smoothstep(86.8,89.,radius)+1.-smoothstep(25.,28.,max(abs(world.x),abs(world.z)));
    float ring=1.-smoothstep(.12,.48+fwidth(radius),abs(radius-86.4));
    float edge=max(abs(world.x),abs(world.z));
    float chased=1.-smoothstep(.04,.17+fwidth(radius),abs(radius-94.));
    float burnish=smoothstep(.1,.67,pigment.r-pigment.b+.14);
    c=mix(pow(pigment,vec3(1.45))*.74,vec3(.64,.39,.16)*(.54+.73*pits),clamp(.76*lip+ring+chased,0.,1.));
    c*=mix(.34,1.,smoothstep(-4.,7.,world.y));
    c*=.65+.35*smoothstep(0.,2.,min(abs(radius-87.),abs(edge-26.6)));
    float roll=sin(3.14159*clamp((radius-88.)/11.,0.,1.)-1.57);
    n=normalize(n+vec3(normalize(world.xz).x,0.,normalize(world.xz).y)*(.28*roll*step(88.,radius)+.13*chased));
    rough=.51-.20*lip-.095*burnish;
    vec3 a=cross(dFdy(world),n),b=cross(n,dFdx(world));
    float grain=pigment.g+.23*pits;
    n=normalize(n-.079*(a*dFdx(grain)+b*dFdy(grain))/max(.0004,abs(dot(a,dFdx(world)))));
  }else c*=.84+.32*pits;
  vec3 at=q-vec3(0,0,.0013);
  float shade=texture(depth,at)*.52;
  for(int i=0;i<4;i++){
    vec2 delta=vec2(cos(float(i)*1.57),sin(float(i)*1.57))*.0012;
    shade+=.12*texture(depth,at+vec3(delta,0.));
  }
  vec3 h=normalize(sun+v);
  float d=clamp(dot(n,sun),0.,1.);
  vec3 r=reflect(-v,n);
  float fres=pow(1.-clamp(dot(n,v),0.,1.),3.);
  float key=pow(max(0.,dot(n,h)),6./(rough*rough));
  float glint=pow(max(0.,dot(r,normalize(vec3(.32,.52,-.86)))),12.);
  vec3 sky=vec3(.52,.74,.78)*(.17+.33*max(n.y,0.));
  vec3 lit=c*(sky+vec3(1.18,.95,.68)*d*(.21+.86*shade));
  lit+=vec3(1.,.74,.45)*shade*key*.69+vec3(.66,.82,.89)*glint*.62;
  // Broad reflected key on the far rim and a narrow strip along the bevel.
  vec3 strip=normalize(vec3(-.38,.51,-.83));
  float spec=pow(max(0.,dot(r,strip)),10./rough);
  lit+=vec3(1.,.82,.6)*shade*(spec*.68+.52*pow(max(0.,dot(r,normalize(vec3(.75,.39,-.55)))),43.));
  lit+=(c+.27)*fres*.15+vec3(.12,.055,.012)*smoothstep(130.,213.,frame)*float(kind<0);
  lit*=mix(.7,1.,smoothstep(-5.,7.,world.y));
  lit=pow(lit,vec3(1.04));
  pixel=vec4(lit/(1.+.2*max(lit-.72,vec3(0.))),1.);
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
  vec3 sky=vec3(.045,.069,.068)+vec3(.12,.14,.122)*exp(-5.*dot(uv-.58,uv-.58));
  vec2 g=uv*vec2(61.,35.)+frame*vec2(.006,-.003);
  float particle=fract(sin(dot(floor(g),vec2(3.123,17.726)))*3453.1);
  sky+=vec3(.55,.39,.17)*smoothstep(.918,1.,particle)*(1.-smoothstep(.0,.091,length(fract(g)-.5)));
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
  const dim=innerWidth<760?768:1024;
  const depth=gl.createTexture(),fb=gl.createFramebuffer(),oxide=gl.createTexture();
  gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,oxide);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data.img);gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,depth);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,dim,dim);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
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
