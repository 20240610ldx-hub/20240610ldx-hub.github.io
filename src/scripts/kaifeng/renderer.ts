/** One depth pass in sunlight, one colour pass from the reader's point of view.
 * All labels use the same orthographic matrix as the model. */
import { attributes, cross, dot, onScreen, program, unit, type V3 } from '../gl';
import { mint, type castingData } from './mint';
import { createLens } from './lens';
import { createWards } from './wards';
import { Part, workshop } from './maquette';
import { vertex, depth, fragment } from './light';

const { PI, sin, cos, min, max }=Math;
const rad=PI/180;
export const mix=(a:number,b:number,k:number)=>a+(b-a)*k;
export const clip=(v:number)=>max(0,min(1,v));
export function smooth(a:number,b:number,p:number) {
  const t=clip((p-a)/(b-a)); return t*t*(3-2*t);
}
const origin:V3=[0,0,0], one:V3=[1,1,1];

function orthographic(dir:V3,target:V3,w:number,h:number,range:number,x=0,y=0) {
  const right=unit(cross([0,1,0],dir)), up=cross(dir,right);
  const X=2/w,Y=2/h,Z=-1/range;
  return new Float32Array([
    right[0]*X,up[0]*Y,dir[0]*Z,0,
    right[1]*X,up[1]*Y,dir[1]*Z,0,
    right[2]*X,up[2]*Y,dir[2]*Z,0,
    x-dot(right,target)*X,y-dot(up,target)*Y,-dot(dir,target)*Z,1,
  ]);
}
// Tileable Value noise. Three octaves at different frequencies for plaster, clay and bronze.
function noise() {
  const w=256, pixels=new Uint8Array(w*w*4);
  let rng=24;
  for(let c=0;c<4;c++) {
    const n=[76,256,14,32][c];
    const values=Uint8Array.from({length:n*n},()=> (rng=Math.imul(1664525,rng)+1013904223>>>0)>>>24);
    const read=(x:number,y:number)=>values[(x%n)+n*(y%n)];
    for(let j=0;j<w;j++) for(let i=0;i<w;i++) {
      const u=i*n/w,v=j*n/w,x=Math.floor(u),y=Math.floor(v),t=smooth(0,1,u-x);
      pixels[4*(j*w+i)+c]=mix(mix(read(x,y),read(x+1,y),t),mix(read(x,y+1),read(x+1,y+1),t),smooth(0,1,v-y));
    }
  }
  return pixels;
}
// High-precision RG16F noise texture: .r = float32 white noise, .g = seamless 4-octave FBM.
function createHiNoise() {
  const w=256, data=new Float32Array(w*w*2);
  let rng=918273;
  const rand=()=>((rng=Math.imul(1664525,rng)+1013904223>>>0)>>>8)/16777216;
  for(let i=0;i<w*w;i++) data[i*2]=rand();
  const octaves:[number,number][]=[[16,0.50],[32,0.26],[64,0.15],[128,0.09]];
  for(const [n,weight] of octaves){
    const vals=new Float32Array(n*n);
    for(let k=0;k<n*n;k++) vals[k]=rand();
    const read=(x:number,y:number)=>vals[(x%n)+n*(y%n)];
    for(let j=0;j<w;j++) for(let i=0;i<w;i++){
      const u=i*n/w,v=j*n/w,x=Math.floor(u),y=Math.floor(v);
      const tx=smooth(0,1,u-x),ty=smooth(0,1,v-y);
      const sample=mix(mix(read(x,y),read(x+1,y),tx),mix(read(x,y+1),read(x+1,y+1),tx),ty);
      data[(j*w+i)*2+1]+=sample*weight;
    }
  }
  return data;
}

type Piece={part:Part;offset:V3;scale:V3;angle:number;tilt:number};
export interface Shot {
  proof?:number; moving?:boolean; perspective?:number; yaw:number; pitch:number; span:number; target:V3; x:number; y:number;
  lift:number; roads:number; dig:number; highlight:number; turn:number;
  field:number; site:number; lens:number; city:number; tide:number; epoch:number;
  dynasty?:number; storm?:number; dusk?:number;
}
export function assemble(s:Shot) {
  const pieces:Piece[]=[];
  let dx=0,dy=0,k=1;
  function add(part:Part,offset=origin,scale=one,angle=0,tilt=0){
    if(k<.001)return;
    pieces.push({part,offset:[dx+offset[0]*k,dy+offset[1]*k,offset[2]*k],scale:[scale[0]*k,scale[1]*k,scale[2]*k],angle,tilt});
  }
  // Follow the wall sideways to the second site. Both pieces briefly share
  // the table, never the same x extent or a synthetic contact between strata.
  const site=s.site??0;
  // Accelerate horizontally once a section reaches the edge of the table.
  // Each piece keeps its proportions through the entire lateral movement.
  const slide=(t:number,spacing:number)=>t*(spacing+88*smooth(.48,1,Math.abs(t)));
  if(site<1){
    dx=slide(-site,32);dy=-4*sin(site*Math.PI);
    const distantSuburb=s.city>0.85&&s.target[2]>38;
    if(!distantSuburb)add(Part.Plot);
    const ruin=1-smooth(0,.8,s.roads);
    add(Part.Piers,origin,[1,.235+.765*ruin,1]);
    if(ruin>.01)add(Part.Doors,origin,[1,ruin,1]);
    if(!distantSuburb&&s.roads<.08&&s.lift<.36)add(Part.Crowd,[0,-smooth(.1,.36,s.lift)*3,0]);
    function lift(part:Part,delay:number,apart:number){
      const y=apart*smooth(delay,.5,s.lift)+46*smooth(.5+delay*.6,1,s.lift);
      if(y<45)add(part,[0,y,0]);
    }
    lift(Part.Lintels,.26,1.62);lift(Part.Tower,.19,4.25);lift(Part.Balcony,.12,7.4);
    if(s.lift>.005)lift(Part.Truss,.06,9.4);
    lift(Part.Roof,0,12.1);
    // Three successive resurfacing strokes, deliberately unequal. The steps
    // are illustrative and do not assign measured thicknesses to dynasties.
    const level=.21*smooth(0,.37,s.roads)+.46*smooth(.3,.69,s.roads)+.33*smooth(.61,1,s.roads);
    if(level>0)add(Part.Road,origin,[1,level,1]);
    if(s.roads>.6)add(Part.Travellers,[0,5.18*level-1.9*(1-smooth(.6,.96,s.roads)),0]);
  }
  // Each section moves clear of the next one before the camera settles.
  if(site>0&&site<2){
    dx=slide(1-site,site<1?32:15);dy=-2*sin(PI*Math.abs(site-1));
    add(Part.Bridge);
  }
  if(site>1&&site<3){
    dx=slide(2-site,site<2?15:36);dy=-2*sin(PI*Math.abs(site-2));
    add(Part.Bank);
  }
  if(s.field>0&&s.lens<1){
    dx=slide(1-s.field,36)+s.lens*8;dy=-38*s.lens;
    add(Part.Field,[0,0,68*smooth(.32,.96,s.lens)]);
    if(s.dig<.9999)add(Part.Spoil,[0,-13*s.dig,0],[1,1-s.dig,1]);
  }
  if(s.lens>0){
    dx=-13*(1-s.lens);dy=-7*(1-s.lens)+2*sin(Math.PI*s.lens);
    k=9*s.lens;
    add(Part.Coin,[-.83,.08,-.07],one,.14+s.turn*1.15,-.18-.82*sin(s.turn*PI));
    add(Part.Sherd,[1.05,.1,.16],[.89,.89,.89],-.52-s.turn*.42,.28);
  }
  return pieces;
}

export function createScene(canvas:HTMLCanvasElement, casting?:Awaited<ReturnType<typeof castingData>>) {
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true,powerPreference:'high-performance'});
  if(!gl) throw Error('WebGL2 unavailable');
  const main=program(gl,vertex,fragment,['pos','normal','colour','material']);
  const light=program(gl,vertex,depth,['pos','normal','colour','material']);
  const models=workshop();
  const meshes=models.map(({part,vertices})=>{
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    attributes(gl,main,[['pos',3],['normal',3],['colour',3],['material',1]]);
    return {part,vao,count:vertices.length/10};
  });
  gl.bindVertexArray(null);
  function texture(unit:number) {
    gl!.activeTexture(gl!.TEXTURE0+unit);
    gl!.bindTexture(gl!.TEXTURE_2D,gl!.createTexture());
  }
  const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  const maxAniso=aniso?Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1;
  function tuneTexture(){
    gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_MIN_FILTER,gl!.LINEAR_MIPMAP_LINEAR);
    gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_MAG_FILTER,gl!.LINEAR);
    if(aniso&&maxAniso>1)gl!.texParameterf(gl!.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,maxAniso);
  }
  texture(0);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,noise());
  gl.generateMipmap(gl.TEXTURE_2D);tuneTexture();
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  texture(15);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG16F,256,256,0,gl.RG,gl.FLOAT,createHiNoise());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
  const dbg=gl.getExtension('WEBGL_debug_renderer_info');
  const gpuName=dbg?String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)):'';
  const lowPower=/610m|uhd|iris|intel|vega [3678]|mali|adreno|swiftshader/i.test(gpuName);
  texture(1);
  const face=gl.getParameter(gl.TEXTURE_BINDING_2D);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([141,107,74,255]));
  gl.generateMipmap(gl.TEXTURE_2D);tuneTexture();
  // The optional close-up materials load after the first paint. A quiet
  // fallback colour remains available even if either image is unavailable.
  const maps=['oxide','glaze'].map((name,i)=>{
    gl.activeTexture(gl.TEXTURE3+i);
    const map=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,map);
    const base=new Uint8Array(i?[183,191,180,255]:[107,95,59,255]);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,base);
    gl.generateMipmap(gl.TEXTURE_2D);tuneTexture();
    return async()=>{
      const pic=new Image();pic.src=`/kaifeng/${name}.webp`;
      await pic.decode();
      if(gl.isContextLost()||!gl.isTexture(map))return;
      gl.activeTexture(gl.TEXTURE3+i);gl.bindTexture(gl.TEXTURE_2D,map);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pic);
      gl.generateMipmap(gl.TEXTURE_2D);tuneTexture();
    };
  });
  maps.push(async()=>{
    const img=new Image();img.src='/kaifeng/section-sm.webp';await img.decode();
    if(gl.isContextLost())return;
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,face);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);tuneTexture();
  });
  const dim=lowPower?1280:2048;
  const buffer=gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE2);
  const shadow=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,shadow);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,dim,dim);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shadow,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Depth texture unavailable');
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.useProgram(main.p);
  gl.uniform1i(main.u.grain,0);gl.uniform1i(main.u.face,1);gl.uniform1i(main.u.penumbra,2);
  gl.uniform1i(main.u.oxide,3);gl.uniform1i(main.u.glaze,4);gl.uniform1i(main.u.hiNoise,15);
  gl.uniform1f(main.u.spread,.51/dim);
  gl.enable(gl.DEPTH_TEST);
  let width=1,height=1;
  const resize=(w:number,h:number,ratio:number)=>{
    width=w;height=h;
    const W=Math.round(w*ratio),H=Math.round(h*ratio);
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
  };
  const wards=createWards(gl),lens=createLens(gl,lowPower);
  const portalFBO=gl.createFramebuffer()!;
  const portalTex=gl.createTexture()!;
  const portalDepth=gl.createRenderbuffer()!;
  let portalW=0,portalH=0;
  function ensurePortal(){
    const pW=Math.max(480,Math.min(lowPower?768:1024,Math.round(width*0.55)));
    const pH=Math.max(300,Math.min(lowPower?480:640,Math.round(height*0.55)));
    if(portalW===pW&&portalH===pH)return {pW,pH};
    portalW=pW;portalH=pH;
    gl.activeTexture(gl.TEXTURE12);
    gl.bindTexture(gl.TEXTURE_2D,portalTex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,portalW,portalH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,portalFBO);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,portalTex,0);
    gl.bindRenderbuffer(gl.RENDERBUFFER,portalDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,portalW,portalH);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,portalDepth);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    return {pW,pH};
  }
  const coin=casting?mint(gl,models,casting,lens,portalTex,lowPower):undefined;
  // Reuse the last colour AND depth buffers at rest. Only moving geometry
  // is redrawn; the view and shadows are invalidated by any camera change.
  function frameBuffer(){
    const frame=gl!.createFramebuffer();
    const attachments=[gl!.createRenderbuffer(),gl!.createRenderbuffer()];
    let w=0,h=0;
    return ()=>{
      gl!.bindFramebuffer(gl!.FRAMEBUFFER,frame);
      if(w===canvas.width&&h===canvas.height)return frame;
      w=canvas.width;h=canvas.height;
      attachments.forEach((buf,i)=>{
        gl!.bindRenderbuffer(gl!.RENDERBUFFER,buf);
        gl!.renderbufferStorage(gl!.RENDERBUFFER,i?gl!.DEPTH_COMPONENT24:gl!.RGBA8,w,h);
        gl!.framebufferRenderbuffer(gl!.FRAMEBUFFER,i?gl!.DEPTH_ATTACHMENT:gl!.COLOR_ATTACHMENT0,gl!.RENDERBUFFER,buf);
      });
      return frame;
    };
  }
  const streets=frameBuffer(),traffic=frameBuffer();
  let portalSize='';
  let previous='',lastShadowTime=0,activeSun:Float32Array|null=null,lastShadowSize=0,lastShadowZ=0,life:(time:number)=>void=()=>{};
  const draw=(shot:Shot,night:boolean)=>{
    const yaw=shot.yaw*rad,pitch=shot.pitch*rad;
    const eye:V3=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
    const matrix=orthographic(eye,shot.target,shot.span,shot.span*height/width,110,shot.x*2-1,1-shot.y*2);
    const perspective=shot.city,wide=smooth(230,1810,shot.span)*perspective,extent=1+(264+620*wide)*perspective**6;
    const distance=shot.span*.92;
    const camPos:V3=[
      shot.target[0]+eye[0]*distance,
      shot.target[1]+eye[1]*distance,
      shot.target[2]+eye[2]*distance,
    ];
    if(perspective>0){
      // Preserve framing at the gate while bringing the vanishing point down
      // to street level. At the measuring table the projection is orthographic.
      for(let j=0;j<4;j++){
        const d=(j===3?dot(eye,shot.target):-eye[j])/distance;
        matrix[j*4+3]+=perspective*d;
        matrix[j*4]+=(shot.x*2-1)*perspective*d;
        matrix[j*4+1]+=(1-shot.y*2)*perspective*d;
        matrix[j*4+2]=mix(matrix[j*4+2],d+(j===3?.96:0),perspective);
      }
      wards.prepare(matrix,shot.span,width,extent,shot.tide,perspective,wide,shot.epoch);
    }
    const size=49+shot.field*9+42*sin(Math.PI*shot.field)+24*sin(Math.PI*shot.lens)+perspective*max(12,shot.span*1.28-49);
    const weather=shot.epoch<1?shot.epoch:shot.tide;
    const stormWave=smooth(.015,.30,weather)*(1-smooth(.39,.72,weather));
    const duskWave=smooth(.40,.61,weather)*(1-smooth(.68,.97,weather));
    const dynasty=shot.dynasty??2;
    const stormAmt=shot.storm??(shot.epoch>=1?stormWave:0);
    const duskAmt=shot.dusk??duskWave;
    const wet=perspective>0?(shot.storm!==undefined?stormAmt:(shot.epoch<1?.55*stormWave:stormWave)):0;
    const storm=perspective>0&&shot.epoch>=1?stormAmt:0;
    const dusk=perspective>0?duskAmt:0;
    const horizon=shot.y-.92*Math.tan(pitch)*width/height;
    const sunlight=unit([-.58+1.58*dusk,.90-.68*dusk,.51]);
    const nowSec=performance.now()*.001;
    const halation=.085+.115*dusk;
    const shadowZ=perspective*Math.round(shot.target[2]*dim/size)*size/dim;
    const sun=orthographic(sunlight,[0,4-9*shot.field+5*shot.lens,shadowZ],size,size,size+40);
    const parts=perspective>0&&shot.span>240?[]:assemble(shot);
    const inMotion=shot.moving&&perspective>0;
    const paint=(pass:typeof main,view:Float32Array)=>{
      gl.useProgram(pass.p);
      gl.uniformMatrix4fv(pass.u.view,false,view);
      const canCull=shot.city>0.5&&shot.lift<0.01;
      for(const {part,offset,scale,angle,tilt} of parts) {
        const cullPart=canCull&&(part===Part.Tower||part===Part.Roof||part===Part.Piers||part===Part.Balcony);
        if(cullPart)gl.enable(gl.CULL_FACE);else gl.disable(gl.CULL_FACE);
        const mesh=meshes[part];
        gl.bindVertexArray(mesh.vao);
        gl.uniform3fv(pass.u.offset,offset);gl.uniform3fv(pass.u.scale,scale);
        gl.uniform1f(pass.u.angle,angle);gl.uniform1f(pass.u.tilt,tilt);
        gl.drawArrays(gl.TRIANGLES,0,mesh.count);
      }
      gl.disable(gl.CULL_FACE);
    };
    const signature=[shot.dynasty??2,Math.round((shot.storm??-1)*40),Math.round((shot.dusk??-1)*40),Math.round(shot.epoch*80),Math.round(shot.tide*80),Math.round(shot.target[2]*perspective*4),Math.round(shot.lift*80),Math.round(shot.roads*80),Math.round(shot.site*80),Math.round(shot.dig*80),Math.round(shot.turn*80),Math.round(shot.field*80),Math.round(shot.lens*80),Math.round(extent),Math.round(size),Math.round((shot.city?shot.pitch:0)*8)].join('/');
    const shadowNeeded=!activeSun||!inMotion||nowSec*1000-lastShadowTime>(lowPower?155:45)||Math.abs(size-lastShadowSize)/Math.max(1,lastShadowSize)>0.14||Math.abs(shadowZ-lastShadowZ)>size*0.12;
    if(!activeSun||(signature!==previous&&shadowNeeded)) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
      gl.viewport(0,0,dim,dim);gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.3,1.6);
      if((shot.span<130&&shot.target[2]<45)||!inMotion)paint(light,sun);
      if(perspective>0)wards.draw(sun,sun,eye,camPos,extent,night,0,dynasty,stormAmt,duskAmt,'shadow');
      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      previous=signature;lastShadowTime=nowSec*1000;
      activeSun=sun;lastShadowSize=size;lastShadowZ=shadowZ;
    }
    const drawSun=activeSun!;
    const base=perspective>0&&!inMotion&&wet<.02&&dusk<.02?streets():null;
    const useEarlyZSky=perspective>=0.96;
    if(perspective>0)lens.capture(canvas.width,canvas.height);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    if(perspective>0&&!useEarlyZSky){
      wards.skyDome(horizon,night,stormAmt,duskAmt,nowSec,false);
    }
    if(perspective>0){
      wards.draw(matrix,drawSun,eye,camPos,extent,night,nowSec,dynasty,stormAmt,duskAmt,'city');
    }
    gl.useProgram(main.p);
    gl.uniform1f(main.u.tide,weather);gl.uniform3fv(main.u.sunlight,sunlight);
    gl.uniform1f(main.u.night,night?1:0);
    gl.uniform1f(main.u.wallLight,shot.highlight);
    gl.uniform1f(main.u.stormAmt,stormAmt);
    gl.uniform1f(main.u.duskAmt,duskAmt);
    gl.uniform1f(main.u.cityMix,perspective);
    gl.uniform3fv(main.u.eye,eye);
    gl.uniformMatrix4fv(main.u.sun,false,drawSun);
    paint(main,matrix);
    if(base){
      if(useEarlyZSky)wards.skyDome(horizon,night,stormAmt,duskAmt,nowSec,true);
      lens.resolve(wide*.64,base,0,halation,0,dusk,nowSec,horizon,0);
      const moving=traffic();
      const blit=(a:WebGLFramebuffer|null,b:WebGLFramebuffer|null,mask:number)=>{
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER,a);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,b);
        gl.blitFramebuffer(0,0,canvas.width,canvas.height,0,0,canvas.width,canvas.height,mask,gl.NEAREST);
      };
      life=time=>{
        blit(base,moving,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        wards.draw(matrix,drawSun,eye,camPos,extent,night,time,dynasty,stormAmt,duskAmt,'life');
        blit(moving,null,gl.COLOR_BUFFER_BIT);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      };
      life(nowSec);
    }else if(perspective>0){
      wards.draw(matrix,drawSun,eye,camPos,extent,night,nowSec,dynasty,stormAmt,duskAmt,'life');
      if(useEarlyZSky)wards.skyDome(horizon,night,stormAmt,duskAmt,nowSec,true);
      lens.resolve(wide*.64,null,0,halation,storm,dusk,nowSec,horizon,wet);
      life=time=>{
        lens.capture(canvas.width,canvas.height);
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        if(!useEarlyZSky)wards.skyDome(horizon,night,stormAmt,duskAmt,time,false);
        wards.draw(matrix,drawSun,eye,camPos,extent,night,time,dynasty,stormAmt,duskAmt,'city');
        paint(main,matrix);
        wards.draw(matrix,drawSun,eye,camPos,extent,night,time,dynasty,stormAmt,duskAmt,'life');
        if(useEarlyZSky)wards.skyDome(horizon,night,stormAmt,duskAmt,time,true);
        lens.resolve(wide*.64,null,0,halation,storm,dusk,time,horizon,wet);
      };
    }else{
      life=()=>{};
    }
    return (point:V3)=>onScreen(matrix,point,width,height)!;
  };
  // Render the live Song floodplain behind the square bore into a dedicated
  // RGBA8 texture so mint.ts can sample it directly with rack-focus blur.
  function portal(shot:Shot){
    const {pW,pH}=ensurePortal();
    const key=`${pW}x${pH}`;
    if(portalSize===key)return;
    const yaw=shot.yaw*rad,pitch=shot.pitch*rad;
    const eye:V3=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
    const matrix=orthographic(eye,shot.target,shot.span,shot.span*height/width,110,shot.x*2-1,1-shot.y*2);
    const perspective=shot.city,wide=smooth(230,1810,shot.span)*perspective,extent=1+(264+620*wide)*perspective**6;
    const distance=shot.span*.92;
    const camPos:V3=[
      shot.target[0]+eye[0]*distance,
      shot.target[1]+eye[1]*distance,
      shot.target[2]+eye[2]*distance,
    ];
    for(let j=0;j<4;j++){
      const d=(j===3?dot(eye,shot.target):-eye[j])/distance;
      matrix[j*4+3]+=perspective*d;
      matrix[j*4]+=(shot.x*2-1)*perspective*d;
      matrix[j*4+1]+=(1-shot.y*2)*perspective*d;
      matrix[j*4+2]=mix(matrix[j*4+2],d+(j===3?.96:0),perspective);
    }
    wards.prepare(matrix,shot.span,width,extent,shot.tide,perspective,wide,shot.epoch);
    const weather=shot.epoch<1?shot.epoch:shot.tide;
    const dusk=smooth(.42,.63,weather)*(1-smooth(.69,.98,weather));
    const sunlight=unit([-.58+1.58*dusk,.90-.68*dusk,.51]);
    const size=49+perspective*max(12,shot.span*1.28-49);
    const shadowZ=perspective*Math.round(shot.target[2]*dim/size)*size/dim;
    const sun=orthographic(sunlight,[0,4,shadowZ],size,size,size+40);
    gl.bindFramebuffer(gl.FRAMEBUFFER,buffer);
    gl.viewport(0,0,dim,dim);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.3,1.6);
    const horizon=shot.y-.92*Math.tan(pitch)*width/height;
    wards.draw(sun,sun,eye,camPos,extent,false,0,2,0,0,'shadow');
    gl.disable(gl.POLYGON_OFFSET_FILL);
    // Compact direct render into portalFBO (no MSAA/SSGI needed for the blurred bore preview)
    gl.bindFramebuffer(gl.FRAMEBUFFER,portalFBO);
    gl.viewport(0,0,pW,pH);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    wards.draw(matrix,sun,eye,camPos,extent,false,0,2,0,0,'city');
    wards.skyDome(horizon,false,0,0,0,true);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    portalSize=key;previous='';activeSun=null;
  }
  return {draw,resize,models,coin,portal,lowPower,animate:(time:number)=>life(time),materials:()=>Promise.allSettled(maps.map(load=>load()))};
}
export type Scene=ReturnType<typeof createScene>;
