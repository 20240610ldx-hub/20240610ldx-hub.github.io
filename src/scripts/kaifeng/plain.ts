/** An illustrative alluvial plain. Plan coordinates refer to the miniature,
 * not to a georeferenced survey. The channel runs west to east across the
 * enclosures, bending south below the palace. */
import { attributes, program } from '../gl';
import { daylight,atmosphere,agxCode } from './daylight';
import { grain, weather } from './alluvium';
const { sin,cos }=Math;
export function channel(z:number){
  const bend=Math.max(0,z-40);
  return -384-.49*z+46*sin(z*.006)+24*cos(z*.013)+Math.min(1,bend/480)*(215*sin(bend*.005)+96*cos(bend*.008));
}
export const riverWidth=(z:number)=>16+3*sin(.026*z)+Math.min(1,Math.max(0,z/450))*(20+12*sin(z*.009));

// Each strip is a real cross-section with levees, banks and a low floodplain.
function plainMesh(){
  const vertices:number[]=[],indices:number[]=[];
  const steps=280;
  let columns=0;
  for(let j=0;j<=steps;j++){
    const z=2700-j*32.14,centre=channel(z),r=riverWidth(z);
    const row:[number,number,number][]=[];
    for(const s of [-1,1]){
      const edge=centre+s*r;
      const side:[number,number,number][]=[[edge,.16,0],[edge,.16,1],[edge+s*2,.38,1],[edge+s*4,1.45,1],[edge+s*8,1.18,1],[edge+s*11,.52,1]];
      const limit=6500-s*edge;
      for(let i=0;i<=20;i++){
        const d=15+(limit-15)*(i/20)**1.24,x=edge+s*d;
        const outside=Math.max(Math.abs(x)-1180,z-291,-z-2010,0);
        const broad=(1.15*sin(.0047*x+.002*z)+.72*cos(.0061*z-.003*x)+.48*sin(.0021*x+.008*z));
        const undulation=broad*Math.min(1,outside/260)+(3.5*sin(.019*x+.005*z)+2.4*cos(.032*z)+6.3*sin(.007*z+.011*x))*Math.min(1,outside/260);
        side.push([x,undulation-.31,1]);
      }
      row.push(...(s===-1?side.reverse():side));
    }
    columns=row.length;
    for(let i=0;i<columns;i++){
      const [x,y,land]=row[i];
      vertices.push(x,y,z,land,Math.abs(x-centre)-r,Math.sign(x-centre));
      if(i&&j){const k=j*columns+i;indices.push(k-columns-1,k-1,k,k-columns-1,k,k-columns);}
    }
  }
  return {v:new Float32Array(vertices),i:new Uint32Array(indices)};
}
const vert=`#version 300 es
precision highp float;
in vec3 pos;
in vec2 type;
in float bankSide;
uniform mat4 view,sun;
uniform float epoch;
out vec3 p,q;
out vec2 bank;
void main(){
  p=pos;bank=type;
  float pulse=smoothstep(.03,.32,epoch)*(1.-smoothstep(.38,.82,epoch));
  float bend=sin(.005*p.z)+.45*cos(.011*p.z);
  float bankSign=bankSide;
  float strength=smoothstep(260.,610.,p.z);
  p.x+=pulse*strength*(95.*bend+bankSign*79.)*exp(-max(type.y,0.)*.0018);
  p.y+=strength*pulse*6.*exp(-max(type.y,0.)*.007);
  if(type.x<.5)p.y+=pulse*1.4;
  q=(sun*vec4(p,1.)).xyz*.5+.5;gl_Position=view*vec4(p,1.);
}`;
const frag=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 p,q;
in vec2 bank;
uniform sampler2DShadow depth;
uniform float tide,night,wide,extent,reveal,horizon,epoch,clock,stormAmt,duskAmt,dynasty;
uniform vec2 viewport;
uniform vec3 camPos;
out vec4 pixel;
${grain}
${weather}
${daylight}
${atmosphere}
${agxCode}
float ridge(float t){float w=max(.01,fwidth(t));return (1.-smoothstep(.025,.04+w,abs(fract(t+.5)-.5)))*(1.-smoothstep(.12,.45,w));}
void main(){
  float rad=max(abs(p.x)/16.,abs(p.z)/9.5)/extent;
  if(reveal<.96 && rad>=1.)discard;
  vec2 v=p.xz;

  float delta=noise(v*.013), grainy=mix(noise(v*.29),.5,smoothstep(.7,3.,length(fwidth(v))));
  vec3 c;
  if(bank.x<.5){
    // Animated Yellow River / Bian River PBR water with Fresnel sky reflection
    float s=stormAmt,e=duskAmt;
    float footprint=length(fwidth(v));
    float detailFade=1.-smoothstep(.25,2.2,footprint);
    vec2 w1=v*vec2(.08,.36)+vec2(0.,clock*.45);
    vec2 w2=v*vec2(.22,.82)+vec2(clock*.18,clock*.72);
    float h0=fbmFast(w1)*.60+fbmFast(w2)*.40;
    vec3 nWater=vec3(0.,1.,0.);
    if(detailFade>0.02){
      float hx=fbmFast(w1+vec2(.22,0.))*.60+fbmFast(w2+vec2(.22,0.))*.40;
      float hz=fbmFast(w1+vec2(0.,.22))*.60+fbmFast(w2+vec2(0.,.22))*.40;
      nWater=normalize(vec3((h0-hx)*.55*detailFade,1.,(h0-hz)*.55*detailFade));
    }
    vec3 V=normalize(camPos-p);
    float ndotv=max(dot(nWater,V),0.);
    float fres=0.03+0.97*pow(1.-ndotv,4.5);
    vec3 clearDeep=mix(vec3(.09,.26,.32),vec3(.18,.41,.43),clamp(.25+.50*delta+.25*h0,0.,1.));
    vec3 floodMud=mix(vec3(.32,.24,.15),vec3(.48,.36,.22),clamp(.30+.50*delta,0.,1.));
    vec3 deepWater=mix(clearDeep,floodMud,s*.78);
    vec3 refl=waterSkyReflect(reflect(-V,nWater),s,e,clock);
    c=mix(deepWater,refl,clamp(.24+fres*.72,0.,0.90));
    float bar=smoothstep(.58,.84,noise(v*.018)+.16*delta)*smoothstep(-22.,-3.,bank.y);
    c=mix(c,vec3(.58,.50,.36)*(.84+.22*grainy),bar*(1.-.65*s));
    c*=.76+.24*smoothstep(-.5,6.,-bank.y);
    vec3 sunDir=normalize(vec3(-.58+1.58*e,.90-.68*e,.51));
    vec3 sunCol=mix(mix(vec3(1.06,.94,.78),vec3(.46,.55,.68),s*.70),vec3(1.42,.92,.50),e*.88);
    c+=sunCol*specularBRDF(nWater,V,sunDir,.065)*1.35*(.68+.32*(1.-s));
  }else{
    // Patchwork field boundaries follow different alignments on either bank.
    vec2 bend=vec2(noise(v*.0023),noise(v*.0038+21.));
    vec2 a=v*mat2(.85,-.36,.36,.85)+vec2(113.,97.)*bend+vec2(9.,12.)*delta;
    float band=floor(a.y/162.);
    vec2 plot=vec2(a.x/(19.+49.*hash(vec2(band,7.)))+band*5.,a.y/54.);
    plot.y+=.18*sin(plot.x*.81);
    float field=.44*hash(floor(plot))+.56*noise(v*.0068);
    float lane=max(ridge(plot.x*.5),ridge(plot.y*.5));
    vec3 crop=mix(vec3(.23,.32,.16),vec3(.49,.52,.26),smoothstep(.04,.58,field));
    crop=mix(crop,vec3(.74,.63,.41),smoothstep(.50,.92,field));
    crop=mix(crop,vec3(.58,.46,.28),duskAmt*.45);
    float ditch=abs(noise(v*.0034+9.)+.11*delta-.48);
    float inundated=stormAmt*(1.-smoothstep(.04,.31,ditch));
    float grove=1.-smoothstep(.052,.167,ditch+.11*grainy);
    c=mix(crop,vec3(.52,.43,.28),lane*.48);
    c=mix(c,vec3(.14,.25,.15)*(.72+.62*grainy),grove);
    c=mix(c,vec3(.24,.44,.42),1.-smoothstep(.0,.011,ditch));
    c=mix(c,vec3(.38,.42,.39)+delta*.16,inundated);
    float loop=max(abs(v.x)-1080.,max(v.y,-1920.-v.y));
    float meadow=smoothstep(10.,152.,loop)*(1.-smoothstep(152.,324.,loop));
    c=mix(c,vec3(.34,.42,.18)*(.70+.56*grainy),meadow*.20);
    c*=.80+.30*delta+.12*grainy-.16*ridge(a.x*.21+field);
    float halfX=mix(mix(320.,560.,clamp(dynasty,0.,1.)),1080.,clamp(dynasty-1.,0.,1.));
    float minZ=mix(mix(-560.,-1020.,clamp(dynasty,0.,1.)),-1920.,clamp(dynasty-1.,0.,1.));
    float maxZ=mix(mix(20.,40.,clamp(dynasty,0.,1.)),0.,clamp(dynasty-1.,0.,1.));
    float edge=max(abs(v.x)-halfX,max(v.y-maxZ,minZ-v.y));
    float town=(1.-smoothstep(0.,38.,edge))*smoothstep(.02,.41,epoch);
    float imperial=1.-smoothstep(10.,13.,abs(v.y+1041.));
    imperial*=smoothstep(-129.,-104.,v.x);
    float crossroad=1.-smoothstep(5.,7.,abs(v.x-493.));
    c=mix(c,mix(vec3(.52,.43,.31),vec3(.82,.72,.56),max(imperial,crossroad))*(.88+.20*grainy),town);
    float trail=abs(v.x-(v.y-188.)*.18*sin(.004*v.y));
    if(v.y>225.)c=mix(c,vec3(.74,.62,.44),1.-smoothstep(4.6,7.,trail));
    c=mix(c,vec3(.36,.40,.21)*(.74+.52*delta),1.-smoothstep(4.,16.,bank.y));
    c=mix(c,vec3(.72,.61,.44),1.-smoothstep(0.,2.1,abs(bank.y-6.)));
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    if(n.y<0.)n=-n;
    // Tactile farmland terrain relief: field bunds, ploughing ridges, canal banks & micro soil
    float tFade=1.-smoothstep(.6,4.5,length(fwidth(v)));
    if(tFade>0.015){
      float tf0=fbmFast(v*.045);
      float tfx=fbmFast((v+vec2(1.4,0.))*.045);
      float tfz=fbmFast((v+vec2(0.,1.4))*.045);
      float furrowG=cos(a.x*1.3)*.22*tFade;
      float bundG=lane*.35*tFade;
      n=normalize(n+vec3((tf0-tfx)*1.9+furrowG,0.,(tf0-tfz)*1.9+bundG)*tFade);
    }
    vec3 V=normalize(camPos-p);
    vec3 sunDir=normalize(vec3(-.58+1.58*duskAmt,.90-.68*duskAmt,.51));
    float lDiff=burleyDiffuse(n,V,sunDir,.88);
    vec3 lFill=mix(vec3(.46,.48,.46),vec3(.30,.36,.44),stormAmt*.70);
    vec3 lSun=mix(mix(vec3(.96,.86,.70),vec3(.36,.44,.58),stormAmt*.72),vec3(1.38,.90,.52),duskAmt*.86);
    c*=(lFill+lSun*lDiff)*(.82+.22*noise(v*.0023)+.09*grainy);
  }
  if(all(greaterThan(q,vec3(.001)))&&all(lessThan(q,vec3(.999)))){
    float ts=1.3/float(textureSize(depth,0).x);
    float sh=(texture(depth,q+vec3(-ts,-ts,-.0004))+texture(depth,q+vec3(ts,-ts,-.0004))+texture(depth,q+vec3(-ts,ts,-.0004))+texture(depth,q+vec3(ts,ts,-.0004)))*.25;
    c*=.64+.36*sh;
  }
  float fade=reveal>.96?1.:smoothstep(.55,.91,reveal)*mix(1.-smoothstep(.59,1.,rad),1.,smoothstep(.88,.96,reveal));
  c=airlightState(sunlightPatchState(c,v,stormAmt,clock),p,wide,stormAmt,duskAmt);
  vec2 screen=gl_FragCoord.xy/viewport;
  float end=smoothstep(mix(1190.,2670.,wide),mix(2150.,4910.,wide),max(abs(v.x),-v.y));
  c=gradeState(c,stormAmt,duskAmt);
  if(end>0.005){
    // Lightweight analytical horizon blend matching heavensState at h ≈ 0 (zero 20-noise cloud taps)
    vec3 hzBase=mix(vec3(.82,.83,.78),vec3(.28,.34,.40),stormAmt*.95);
    hzBase=mix(hzBase,vec3(.96,.83,.56),duskAmt*.90);
    vec2 hp=vec2(screen.x-.53,0.)*vec2(1.34,1.);
    float hGlare=exp(-length((hp-vec2(.44,.16))*vec2(1.85,2.9))*2.2);
    hzBase+=vec3(.26,.20,.12)*hGlare*(1.-.78*stormAmt)+vec3(.30,.22,.10)*hGlare*duskAmt;
    vec3 sky=gradeState(hzBase,stormAmt,duskAmt)+vec3(.12,.068,.018)*duskAmt;
    c=mix(c,sky,end);
  }
  c=agxFromSrgb(c,.96);
  pixel=vec4(c*mix(vec3(1.),vec3(.79,.815,.86),night)*fade,fade);
}`;
export function createPlain(gl:WebGL2RenderingContext){
  const surface=program(gl,vert,frag),vao=gl.createVertexArray();
  gl.useProgram(surface.p);if(surface.u.hiNoise)gl.uniform1i(surface.u.hiNoise,15);
  const {v,i}=plainMesh();gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
  attributes(gl,surface,[['pos',3],['type',2],['bankSide',1]]);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,i,gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return (view:Float32Array,sun:Float32Array,camPos:Float32Array|number[],tide:number,night:boolean,wide:number,extent:number,reveal:number,horizon:number,epoch:number,clock:number,stormAmt:number,duskAmt:number,dynasty:number)=>{
    if(reveal<.55)return;
    const u=surface.u;
    gl.useProgram(surface.p);gl.bindVertexArray(vao);
    gl.uniformMatrix4fv(u.view,false,view);gl.uniformMatrix4fv(u.sun,false,sun);
    gl.uniform3fv(u.camPos,camPos);gl.uniform1f(u.clock,clock);
    gl.uniform1f(u.stormAmt,stormAmt);gl.uniform1f(u.duskAmt,duskAmt);gl.uniform1f(u.dynasty,dynasty);
    gl.uniform1f(u.epoch,epoch);gl.uniform1f(u.horizon,horizon);gl.uniform2f(u.viewport,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.uniform1i(u.depth,2);gl.uniform1f(u.tide,tide);gl.uniform1f(u.wide,wide);gl.uniform1f(u.extent,extent);
    gl.uniform1f(u.reveal,reveal);gl.uniform1f(u.night,night?1:0);
    gl.drawElements(gl.TRIANGLES,i.length,gl.UNSIGNED_INT,0);gl.bindVertexArray(null);
  };
}
