/** Districts use instanced solids. Neither the colour nor depth pass samples
 * an image of the city. The horizon is a sky shader over real distant roofs. */
import { attributes, program, type V3 } from '../gl';
import { district, mesh, moving, shapes } from './dongjing';

import {daylight,atmosphere,agxCode} from './daylight';
import {createPlain} from './plain';
import { floodplain,floodVertex,floodFragment,groundMotion,grain,weather } from './alluvium';

const {max,abs}=Math;
const vertex=`#version 300 es
precision highp float;
${groundMotion}
in vec3 pos,normal,colour,centre,size,tint,params;
in float material;
uniform mat4 view,sun;
uniform float clock,extent,epoch;
out vec3 world,N,ink,uv,shadowCoord;
flat out int surface;
flat out float seed;
void main(){
  float c=cos(params.x),s=sin(params.x);
  mat3 rot=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  seed=params.z;
  int m=int(material+.5);
  surface=m==4?int(params.y+.5)+10:m;
  vec3 p=pos;
  vec3 anchor=centre;
  float a=clock*5.6+seed*32.;
  if(abs(params.y)==1. && centre.y>.099) {
    anchor.z=mod(centre.z+clock*params.y*(.82+.32*seed),154.)-49.;
    if(p.y<.15)p.z+=.115*sin(a)*sign(p.x);
    anchor.y+=.022*sin(2.*a);
  }
  if(m==9){
    anchor.x=mod(centre.x+clock*5.4+210.,420.)-210.;
    anchor.z+=sin(clock*.32)*4.;
    p.y+=abs(p.x)*.39*sin(clock*3.5+seed*6.)*(.5+.5*cos(clock));
  }
  if(m==0 && centre.y<.099 && abs(params.y)==1.){
    anchor=centre;
    anchor.x=mod(centre.x+clock*params.y*1.57+170.,340.)-170.;
    anchor.y+=.028*sin(2.*clock+seed*5.);
    if(abs(anchor.x)<5.)anchor.y-=1.2*(1.-smoothstep(3.,5.,abs(anchor.x)));
  }
  world=rot*(p*size);
  N=rot*(normal/size);
  if(m==3)N=rot*normalize(vec3(p.x,(p.y-.64)*1.5,p.z)+.12*normal);
  if(params.y>=20.)settle(world,N,centre,size,params.y,seed);
  if(epoch<1.&&params.y==30.){
    float front=abs(centre.x+380.+centre.z*.49);
    float loss=smoothstep(.09,.39,epoch-.00036*front-.08*seed);
    float rebuilt=smoothstep(.53,.89,epoch-.105*seed);
    float phase=loss*(1.-rebuilt);
    world.x+=world.y*.34*phase;
    world.y*=1.-.94*phase;
    world.y-=phase*.61;
  }
  // City blocks share a wavefront. Keep the plain and river visible before
  // the first roads appear; the delay is not an archaeological chronology.
  float phase=.04+.25*clamp(length((centre.xz-vec2(-140.,-940.))/vec2(1620.,1320.)),0.,1.)+.055*seed;
  float built=smoothstep(phase,phase+.17,epoch);
  if(m!=3&&m!=9&&surface!=15){
    world.y=world.y*built-(1.-built)*4.;
    anchor.y*=built;
  }
  world+=anchor;
  if(abs(params.y)==1. && m!=9 && centre.y>.099){
    world.y+=silt(world.xz)-3.*smoothstep(.02,.14,tide)*(1.-smoothstep(.85,.98,tide));
  }
  ink=colour;
  if(m==1||m==3||m==4||m==9||(m==8&&colour.r>.9))ink*=tint;
  uv=p;
  shadowCoord=(sun*vec4(world,1.)).xyz*.5+.5;
  gl_Position=view*vec4(world,1.);
}`;
const fragment=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 world,N,ink,uv,shadowCoord;
flat in int surface;
flat in float seed;
uniform sampler2DShadow depth;
uniform float extent,night,tide,reveal,wide,epoch;
uniform vec3 eye;
out vec4 pixel;
${grain}
${weather}
${daylight}
${agxCode}
float seam(float u,float width){float e=fwidth(u);return (1.-smoothstep(width,width+max(.001,e),abs(fract(u+.5)-.5)))*(1.-smoothstep(.23,.54,e));}
void main(){
  float radius=max(abs(world.x)/16.,abs(world.z)/9.5);
  if(radius>extent)discard;
  float alpha=smoothstep(.05,.44,reveal)*(1.-smoothstep(.44,.99,radius/extent));
  if(world.z>10.)alpha*=smoothstep(.70,.91,reveal);
  if(alpha<.001)discard;
  vec3 n=normalize(N);if(dot(n,eye)<0.)n=-n;
  vec3 c=ink;
  vec2 p=world.xz;
  float footprint=length(fwidth(world));
  if(surface==1){
    float x=abs(n.x)>abs(n.z)?p.y:p.x;
    c*=1.+.15*seam(5.15*x,.045)-.17*seam(6.*world.y,.06);
    c=mix(c,vec3(.54,.285,.16),smoothstep(.82,.98,seed)*.16);
    c=mix(c,vec3(.30,.40,.42),smoothstep(.03,.21,seed)*.07);
    float cavity=seam(5.15*x,.112);
    float moss=mix(noise(p*.45+seed)*noise(p*2.3),.25,smoothstep(.1,.8,footprint));
    vec3 bitangent=abs(n.x)>abs(n.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);
    float detail=1.-smoothstep(.04,.18,fwidth(x));
    n=normalize(n+bitangent*detail*(.28*sin(32.36*x)+.062*(noise(p*13.)-.5)));
    c*=1.-.19*cavity;
    float glint=pow(max(0.,dot(n,normalize(eye+vec3(-.58,.92,.51)))),18.);
    c=c*(.81+.30*seed+.12*moss)+glint*vec3(.14,.165,.185);
    c*=1.-.095*seam(x*.88,.015);
  }else if(surface==2||surface==5){
    float t=abs(n.x)>abs(n.z)?uv.z:uv.x;
    float rail=seam(t*22.,.052);
    float bay=seam(t*5.,.052);
    float window=step(.17,uv.y)*step(uv.y,.6);
    c=mix(c,mix(vec3(.24,.205,.17),vec3(.61,.43,.27),max(bay,rail*.62)),window);
    float tile=sin(t*42.+seed*8.)*.5*(1.-smoothstep(.02,.08,fwidth(t)))+.5;
    c*=.68+.31*seed+.12*mix(noise(vec2(t*85.,world.y)),.5,smoothstep(.01,.05,fwidth(t)))+.06*tile;
    c+=vec3(.035,.028,.018)*tile;
    c*=.62+.38*smoothstep(.0,.17,.66-uv.y);
    c+=vec3(.035,.022,.014)*seam(t*18.,.03);
  }else if(surface==3){
    float leaves=mix(noise(world.xz*3.3+world.y*1.5),.5,smoothstep(.08,.39,footprint));
    float lace=mix(noise(world.xz*8.3+world.y*9.7),.5,smoothstep(.03,.18,footprint));
    float edge=abs(dot(normalize(N),eye));
    c*=.94+.06*edge;
    c*=.66+.46*smoothstep(.25,.93,uv.y)+.24*leaves;
    c=mix(c,vec3(.63,.448,.20),evening(tide)*.65);
    n=normalize(n+(leaves-.5)*vec3(.63,.8,.4));
    c*=.74+.38*lace+.21*leaves;
    c+=vec3(.10,.077,.002)*smoothstep(.7,.99,uv.y)*leaves;
  }else if(surface==12){
    float ripple=mix(noise(p*vec2(.45,3.2)),.5,smoothstep(.12,1.05,footprint));
    c=mix(vec3(.20,.38,.40),vec3(.49,.65,.62),.34+.20*ripple+.22*noise(p*.094));
    c+=vec3(.12,.14,.13)*smoothstep(.88,.99,ripple);
    c*=.87+.13*smoothstep(0.,4.,min(abs(p.y-47.),abs(p.y-70.)));
  }else if(surface==14){
    vec2 earth=vec2(abs(n.x)>abs(n.z)?p.y:p.x,world.y);
    float strata=world.y+.052*noise(earth*.45)+.014*noise(earth*5.);
    c*=.86+.17*noise(earth*.63)+.13*noise(earth*vec2(.76,6.))-.08*seam(strata*4.,.03);
    c*=.78+.22*smoothstep(.0,1.2,world.y);
  }else if(surface==15){
    float f=seed>.5?p.x:p.y;
    float ridge=.52+.14*sin(f*.63+seed*4.)+.08*cos(f*.17-seed*3.);
    c*=.96+.06*noise(p*.17)-.045*seam(f*1.32+ridge,.1);
    c=mix(c,vec3(.53,.59,.21),.34);
    c=mix(c,vec3(.78,.68,.28),smoothstep(.58,.88,noise(p*.031+seed))*.14);
    c+=vec3(.035,.026,.01)*noise(p*.74);
  }else if(surface==11||surface==13){
    float stone=mix(noise(p*4.6),.5,smoothstep(.12,.42,footprint));
    c*=.85+.14*noise(p*.31)+.12*stone;
    c*=.975+.08*noise(p*vec2(.52,.094));
    if(surface==13)c*=1.-.07*seam(.5*p.x+noise(p*.061)*.24,.045);
  }
  vec3 q=shadowCoord; q.z-=.00060;
  float sunlight=1.;
  if(all(greaterThan(q,vec3(.002)))&&all(lessThan(q,vec3(.998)))){
    float ts=1.55/float(textureSize(depth,0).x);
    float theta=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))*6.283185;
    float pen=0.;
    for(int i=0;i<8;i++){
      float r=sqrt((float(i)+.5)/8.)*ts;
      float a=float(i)*2.399963+theta;
      pen+=texture(depth,q+vec3(cos(a)*r,sin(a)*r,0.));
    }
    pen*=.125;
    sunlight=mix(1.,pen,smoothstep(.0,.12,.5-max(abs(q.x-.5),abs(q.y-.5))));
  }
  float season=epoch<1.?epoch:tide;
  float sStorm=cloud(season);
  float sDusk=evening(season);
  vec3 sun=normalize(vec3(-.58+1.58*sDusk,.90-.68*sDusk,.51));
  float direct=max(0.,dot(n,sun));
  vec3 fill=mix(vec3(.48,.43,.39),vec3(.66,.72,.79),.6+.4*n.y);
  // Warm ground-bounce fill under roof eaves
  fill+=vec3(.12,.09,.055)*max(0.,-n.y)*(1.-.55*sStorm);
  fill=mix(fill,vec3(.30,.36,.44),sStorm*.55);
  float materialSun=sunlight;
  vec3 sunCol=mix(mix(vec3(.68,.60,.48),vec3(.36,.44,.56),sStorm*.65),vec3(1.18,.72,.38),sDusk*.88);
  vec3 light=sunCol*direct*materialSun;
  vec3 lit=c*(fill+light)*(.72+.28*materialSun);
  if(surface==1||surface==12||surface==14){
    float rough=surface==12?.22:surface==1?.46:.84;
    float gloss=specularBRDF(n,eye,sun,rough);
    lit+=gloss*materialSun*mix(vec3(1.,.94,.84),vec3(1.35,.86,.48),sDusk);
  }
  if(surface==3)lit+=vec3(.106,.132,.027)*max(0.,dot(-n,sun))*materialSun;
  // Warm amber lantern / window glow in the dark storm & golden dusk
  float lantern=max(sStorm,sDusk)*smoothstep(.05,.35,epoch);
  if(lantern>.02&&(surface==2||surface==5)){
    float win=step(.18,uv.y)*step(uv.y,.52)*step(.32,fract(abs(n.x>n.z?uv.z:uv.x)*3.5));
    float flick=.82+.18*sin(seed*43.1+season*18.);
    lit+=vec3(.92,.48,.16)*win*lantern*flick*.65*step(.52,seed);
  }
  if(surface!=12&&surface!=15&&surface!=11&&surface!=13)lit*=mix(.82,1.,smoothstep(0.,1.7,world.y));
  lit*=.91+.14*noise(p*.037);
  lit=mix(vec3(dot(lit,vec3(.24,.67,.09))),lit,1.06);
  lit=mix(lit,sunlightPatch(lit,p,season),.56+.44*wide);
  lit=airlightWeather(lit,world,wide,season)+vec3(.012,.012,.010);
  lit=grade(lit,season);
  lit=agxFromSrgb(lit,1.16);
  lit*=mix(vec3(1.),vec3(.79,.815,.86),night);
  pixel=vec4(lit*alpha,alpha);
}`;
const sky=`#version 300 es
precision highp float;
out vec4 pixel;
uniform float horizon,night,tide,reveal;
uniform vec2 viewport;
${grain}
${weather}
${daylight}
${agxCode}
${atmosphere}
void main(){
  vec2 st=gl_FragCoord.xy/viewport;
  float h=clamp((st.y-1.+horizon)/max(.1,horizon),0.,1.);
  vec3 c=heavens(st,horizon,tide);
  float alpha=smoothstep(.47,.98,reveal);

  c=grade(c,tide)+vec3(.14,.077,.019)*evening(tide)*exp(-3.*h);
  pixel=vec4(c*mix(vec3(1.),vec3(.79,.815,.86),night)*alpha,alpha);
}`;

export function createWards(gl:WebGL2RenderingContext){
  const binding=['pos','normal','colour','material','centre','size','tint','params'];
  const day=program(gl,vertex,fragment,binding),shadow=program(gl,vertex,`#version 300 es
  precision highp float;
  in vec3 world;uniform float extent;
  void main(){if(max(abs(world.x)/16.,abs(world.z)/9.5)>extent)discard;}`,binding);
  const air=program(gl,`#version 300 es
  void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,.99999,1.);}`,sky);
  const water=program(gl,floodVertex,floodFragment,['point']);
  const floodVAO=gl.createVertexArray();gl.bindVertexArray(floodVAO);
  const {points,indices}=floodplain();
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW);
  attributes(gl,water,[['point',2]]);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  const plain=createPlain(gl);
  let tide=0,reveal=1,wide=0,skyline=0,epoch=0;
  const lots=district();
  const buffers=shapes.flatMap(shape=>[0,1,2].map(level=>{
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const vertices=mesh(shape,level,true);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    attributes(gl,day,[['pos',3],['normal',3],['colour',3],['material',1]]);
    const instances=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,instances);
    attributes(gl,day,[['centre',3],['size',3],['tint',3],['params',3]],1);
    return {vao,instances,shape,vertices:vertices.length/10,active:moving(shape),count:0,data:new Float32Array(12*128)};
  }));
  gl.bindVertexArray(null);
  const slot=lots.map(l=>3*shapes.indexOf(l.shape));
  // Reject entire districts before projecting individual roofs. Long walls
  // and moving geometry are not bounded by a single cell.
  const groups=new Map<number,{x:number;z:number;radius:number;lots:number[]}>();
  lots.forEach((l,i)=>{
    const u=Math.floor(l.x/112),v=Math.floor(l.z/112);
    const key=moving(l.shape)||l.radius>88?Infinity:u*2048+v;
    if(!groups.has(key))groups.set(key,{x:(u+.5)*112,z:(v+.5)*112,radius:key===Infinity?Infinity:0,lots:[]});
    const g=groups.get(key)!;g.lots.push(i);
    g.radius=max(g.radius,l.radius+Math.hypot(l.x-g.x,l.z-g.z,l.y));
  });
  function prepare(view:Float32Array,span:number,width:number,extent:number,phase:number,visible:number,scale:number,age:number){
    epoch=age;
    wide=scale;
    tide=phase;reveal=visible;
    for(const b of buffers)b.count=0;
    const sx=Math.hypot(view[0],view[4],view[8]),sy=Math.hypot(view[1],view[5],view[9]);
    const reach=Math.hypot(view[3],view[7],view[11]);
    for(const cell of groups.values()){
      const {x,z,radius}=cell;
      const w=x*view[3]+z*view[11]+view[15];
      if(abs(x*view[0]+z*view[8]+view[12])>w+radius*(sx+reach)||
        abs(x*view[1]+z*view[9]+view[13])>w+radius*(sy+reach)||
        abs(x)>extent*16+radius||abs(z)>extent*9.5+radius)continue;
      for(const i of cell.lots){
      const lot=lots[i],{x,y,z,radius,shape}=lot;
      const role=lot.data[10];
      if((role===20&&tide>.78)||(role===21&&tide<.675)||(role===22&&tide<.59)||(role===23&&(tide<.01||tide>.86)))continue;
      const w=x*view[3]+y*view[7]+z*view[11]+view[15];
      const u=x*view[0]+y*view[4]+z*view[8]+view[12],v=x*view[1]+y*view[5]+z*view[9]+view[13];
      const across=radius*width/span/max(.025,w);
      if(!buffers[slot[i]].active){
        if(w+radius*reach<.02||abs(u)>w+radius*(sx+reach)||abs(v)>w+radius*(sy+reach))continue;
        if(abs(x)>extent*16+radius||abs(z)>extent*9.5+radius)continue;
        if(across<.48 || (role===0&&shape==='block'&&across<1.08))continue;
      }
      // Radius in CSS pixels, not world distance. Reserve the timber and
      // canopy clusters for objects whose details can actually resolve.
      if(across<1.55 && shape==='tree')continue;
      if(epoch<.03&&shape!=='tree'&&shape!=='field')continue;
      const level=across>114?2:across>(shape==='tree'?21:31)?1:0;
      const b=buffers[slot[i]+level];
      if(b.count*12===b.data.length){
        const next=new Float32Array(2*b.data.length);next.set(b.data);b.data=next;
      }
      b.data.set(lot.data,b.count++*12);
      }
    }
    for(const b of buffers){
      if(!b.count)continue;
      gl.bindBuffer(gl.ARRAY_BUFFER,b.instances);gl.bufferData(gl.ARRAY_BUFFER,b.data,gl.DYNAMIC_DRAW,0,b.count*12);
    }
  }
  function draw(view:Float32Array,sun:Float32Array,eye:V3,extent:number,night:boolean,time:number,pass:'shadow'|'city'|'life'){
    if(pass==='city')plain(view,sun,epoch<1?epoch:tide,night,wide,extent,reveal,skyline,epoch);
    const p=pass==='shadow'?shadow:day;
    gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.view,false,view);gl.uniform1f(p.u.extent,extent);
    gl.uniform1f(p.u.epoch,epoch);gl.uniform1f(p.u.clock,time);gl.uniform1f(p.u.tide,tide);
    if(pass!=='shadow'){
      gl.uniformMatrix4fv(p.u.sun,false,sun);gl.uniform3fv(p.u.eye,eye);gl.uniform1i(p.u.depth,2);
      gl.uniform1f(p.u.night,night?1:0);gl.uniform1f(p.u.reveal,reveal);gl.uniform1f(p.u.wide,wide);
    }
    for(const b of buffers){
      if(!b.count||b.active!==(pass==='life'))continue;
      if(pass==='shadow'&&b.vertices<60&&b.count>350)continue;
      gl.bindVertexArray(b.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,b.vertices,b.count);
    }
    if(pass==='city'&&tide>0&&reveal>.92){
      gl.useProgram(water.p);gl.bindVertexArray(floodVAO);
      gl.uniform1f(water.u.tide,tide);gl.uniform1f(water.u.night,night?1:0);
      gl.uniformMatrix4fv(water.u.view,false,view);gl.uniformMatrix4fv(water.u.sun,false,sun);gl.uniform1i(water.u.depth,2);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    }
    gl.bindVertexArray(null);
  }
  function skyDome(horizon:number,night:boolean){
    skyline=horizon;
    gl.useProgram(air.p);gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
    gl.uniform1f(air.u.tide,epoch<1?epoch:tide);gl.uniform1f(air.u.reveal,reveal);
    gl.uniform1f(air.u.horizon,horizon);gl.uniform1f(air.u.night,night?1:0);
    gl.uniform2f(air.u.viewport,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
  }
  return {prepare,draw,skyDome};
}
