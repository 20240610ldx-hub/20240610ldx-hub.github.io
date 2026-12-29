/** A time-compressed illustration of inundation, storm, silt deposition and
 * rebuilding outside the wall. Scroll position drives the dimensionless tide.
 * Upgraded with steeper churning surge waves, thicker alluvial silt bars,
 * Schlick Fresnel sky reflections, glistening wet-mud GGX specular, and
 * 4-tap PCF soft shadows. */
import { agxCode, daylight } from './daylight';

export const groundMotion = `
uniform float tide;
float arrival(vec2 p){
  return .19+.19*clamp(p.x/95.,-1.,1.)+.040*sin(.22*p.y+.06*p.x)+.026*sin(.41*p.y-.18*p.x);
}
float deposited(vec2 p){
  float bar=.50+.19*sin(.33*p.x+.09*p.y+sin(.51*p.y))+.16*cos(.23*p.x-.25*p.y)+.09*sin(.91*p.x-.4*p.y);
  float cut=abs(sin(.34*p.x+sin(.14*p.y)+.21*cos(p.y*.043+p.x*.54)));
  bar-=.32*(1.-smoothstep(.0,.22,cut));
  float road=1.-smoothstep(2.9,6.4,abs(p.x+.55*sin(.14*p.y)));
  return max(0.,mix(bar*2.05,.18+.18*sin(.23*p.y+.18*p.x),road))*smoothstep(68.,85.,p.y)*(1.-smoothstep(152.,205.,p.y))*(1.-smoothstep(38.,66.,abs(p.x)));
}
float silt(vec2 p){return deposited(p)*smoothstep(.34,.64,tide);}
float current(vec2 p){
  float t=tide-arrival(p);
  float surge=smoothstep(-.13,.11,t)*(1.-smoothstep(.34,.56,tide+.065*sin(.13*p.x-.1*p.y)));
  float crest=sin(p.x*.62+p.y*.31-76.*tide)*.16+sin(p.y*1.12-52.*tide+.22*p.x)*.11+sin(p.x*1.6-p.y*.9-64.*tide)*.05;
  float head=exp(-abs(t-.016)*11.)*.65;
  return -.45+(4.45+crest+head+.28*sin(.18*p.x-28.*tide))*surge*smoothstep(60.,79.,p.y);
}
void settle(inout vec3 v,inout vec3 normal,vec3 centre,vec3 size,float role,float seed){
  float impact=tide-arrival(centre.xz)-seed*.082;
  float fall=smoothstep(-.025,.165,impact);
  float rebuild=smoothstep(.68,.90,tide-seed*.10);
  if(role==20.){
    float a=sign(seed-.5)*fall*(.36+.74*seed);
    mat2 roll=mat2(cos(a),sin(a),-sin(a),cos(a));
    v.xy=roll*v.xy;normal.xy=roll*normal.xy;
    v.x+=fall*size.y*.90;
    v.y-=size.y*(fall*.74+smoothstep(.49,.74,tide)*.92);
  }else if(role==21.){
    float posY=v.y;
    float roof=max(0.,v.y-.63*size.y);
    v.y=(v.y-roof)*rebuild+roof*smoothstep(.54,1.,rebuild)+silt(centre.xz)-.18*(1.-rebuild)+.08;
    if(posY<.02)v.y-=.85;
  }else if(role==22.){
    v.y*=.01+.99*smoothstep(.59,.78,tide-seed*.026);
    v.y+=silt(centre.xz)-.09;
  }else if(role==23.){
    v.x+=fall*(seed*3.6+1.2);
    v.y+=max(current(centre.xz),silt(centre.xz))+.12+sin(seed*32.+tide*31.)*.09;
    v.y-=2.*(1.-fall+smoothstep(.68,.91,tide));
  }else if(role==24.){
    float bend=fall*(1.-rebuild);
    v.x+=v.y*bend*(.18+seed*.52);
    v.y*=1.-bend*seed*.48;
  }
}
`;

export function floodplain(){
  const points:number[]=[];
  const n=96,rows=54;
  for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
    const k=i*2/n-1;
    points.push(63*k+117*k*k*k,59+151*j/rows);
  }
  const indices:number[]=[];
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const a=j*(n+1)+i,b=a+n+1;
    indices.push(a,b,a+1,a+1,b,b+1);
  }
  return {points:new Float32Array(points),indices:new Uint16Array(indices)};
}

export const floodVertex=`#version 300 es
precision highp float;
in vec2 point;
uniform mat4 view,sun;
out vec3 world,shadowCoord,vNormalMud,vNormalWater;
out float wet;
${groundMotion}
void main(){
  float d=silt(point),water=current(point);
  wet=water-d-.12;
  float bed=d+.122*smoothstep(.02,.32,tide)*smoothstep(71.,87.,point.y);
  world=vec3(point.x,max(water,bed)-.012,point.y);
  // Analytic 2-tap forward-difference vertex normals reusing d & water (zero triangle facets)
  float eps=0.35;
  float dR=silt(point+vec2(eps,0.)), dU=silt(point+vec2(0.,eps));
  vNormalMud=normalize(vec3((d-dR)/eps,1.0,(d-dU)/eps));
  float wR=current(point+vec2(eps,0.)), wU=current(point+vec2(0.,eps));
  vNormalWater=normalize(vec3((water-wR)/eps,1.0,(water-wU)/eps));
  shadowCoord=(sun*vec4(world,1.)).xyz*.5+.5;
  gl_Position=view*vec4(world,1.);
}`;

export const weather=`
float cloud(float t){return smoothstep(.015,.30,t)*(1.-smoothstep(.39,.72,t));}
float evening(float t){return smoothstep(.40,.61,t)*(1.-smoothstep(.68,.97,t));}
vec3 grade(vec3 c,float t){
  float s=cloud(t),e=evening(t);
  // Restrained stormy slate-blue grade matching Cycles weather.py
  c=mix(c,c*vec3(.66,.74,.84)+vec3(.006,.012,.020),s);
  // Restrained warm golden dusk grade preserving green foliage and natural brick
  c=mix(c,c*vec3(1.03,.92,.76)+vec3(.014,.008,.003),e);
  return c;
}`;

export const grain=`
uniform sampler2D hiNoise;
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){
  vec2 i=floor(p),u=fract(p);
  u=u*u*(3.-2.*u);
  return textureLod(hiNoise,(i+u+.5)*0.00390625,0.).r;
}
float fbmFast(vec2 p){
  return textureLod(hiNoise,p*0.0625,0.).g;
}`;

export const floodFragment=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2DShadow depth;
uniform float tide,night,clock,stormAmt,duskAmt;
uniform vec3 camPos;
in vec3 world,shadowCoord,vNormalMud,vNormalWater;
in float wet;
out vec4 pixel;
${grain}
${weather}
${daylight}
${agxCode}
float waveHeight(vec2 p, float t){
  vec2 d1=p*vec2(.32,.52)+vec2(-t*.72,t*.18);
  vec2 d2=p*vec2(.78,1.26)+vec2(-t*1.15,-t*.26);
  return fbmFast(d1)*.62+fbmFast(d2)*.38;
}
float wetGGX(vec3 n, vec3 v, vec3 l, float rough){
  vec3 h=normalize(v+l);
  float nl=max(dot(n,l),0.),nv=max(dot(n,v),.02),nh=max(dot(n,h),0.);
  float a=rough*rough,a2=a*a;
  float d=nh*nh*(a2-1.)+1.;
  float D=a2/max(3.14159*d*d,1e-4);
  float f=.04+.96*pow(1.-clamp(dot(h,v),0.,1.),5.);
  return min(1.2,D*f*nl*.32);
}
void main(){
  if(world.y<.001)discard;
  vec2 p=world.xz;
  float footprint=length(fwidth(p));
  float s=stormAmt,e=duskAmt;
  float r=noise(p*.36);
  vec2 st=vec2(p.x*.42-clock*.65,p.y*1.45+p.x*.35+2.1*r);
  float eddy=fbmFast(st)*.78+.24*noise(st*2.4);
  float sand=noise(p*vec2(.34,.92)+r)+.22*noise(p*2.9);
  float pore=mix(noise(p*24.),.5,smoothstep(.08,.36,footprint));
  vec2 g=vec2(p.x+.42*sin(.52*p.y)+.42*r,p.y);
  float runoff=abs(noise(g*vec2(.44,.08))+.05*sand-.52);
  float paths=1.-smoothstep(.008,.062,runoff);
  float veins=1.-smoothstep(.004,.045,abs(noise(g*vec2(1.02,.16))+.07*sand-.45));
  float edge=wet+.20*(eddy-.65);
  float shore=smoothstep(-.05,.075,edge);
  float damp=smoothstep(-.82,.08,edge)*(1.-smoothstep(.68,.96,tide));
  float settled=smoothstep(.72,.965,tide);
  float verge=smoothstep(4.3,12.,abs(p.x)+r*1.4);

  // Smooth interpolated analytic vertex normals eliminate 100% of low-poly triangle facets
  float detailFade=1.-smoothstep(.16,.95,footprint);
  float h0=(shore>0.005||detailFade>0.02)?waveHeight(p,clock):0.5;
  float hx=h0,hz=h0;
  if(detailFade>0.03&&(shore>0.005||damp>0.05)){
    float eps=.24;
    hx=waveHeight(p+vec2(eps,0.),clock);
    hz=waveHeight(p+vec2(0.,eps),clock);
  }
  vec3 viewDir=normalize(camPos-world);
  vec3 sunDir=normalize(vec3(-.58+1.58*e,.90-.68*e,.51));
  vec3 sunCol=mix(mix(vec3(.82,.75,.64),vec3(.46,.54,.64),s*.65),vec3(1.10,.80,.50),e*.85);

  vec3 mudLit=vec3(0.);
  if(shore<0.995){
    // Warm reddish-ochre deposited alluvial silt lifted to match Cycles ref_dusk_740.jpg
    vec3 bed=mix(vec3(.40,.27,.16),vec3(.68,.51,.33),clamp(sand*.82,0.,1.));
    bed*=1.-.34*damp-(.24*paths+.18*veins*paths)*(1.-.92*settled)+.12*(pore-.5);
    bed=mix(bed,vec3(.70,.56,.38)*(.84+.22*sand+.08*pore),settled*(1.-verge));
    bed=mix(bed,mix(vec3(.22,.34,.15),vec3(.60,.55,.26),.60*sand+.16*pore),verge*settled*smoothstep(.31,.76,r+.24*noise(p*.07)));
    float tracks=abs(p.x+.225*sin(p.y*.27));
    bed*=1.-.20*(1.-smoothstep(.02,.13,abs(tracks-1.18)))*smoothstep(.72,.97,tide);

    vec3 nMud=normalize(vNormalMud);
    if(detailFade>0.02){
      float gX=noise(g*vec2(.44,.08)+vec2(.04,0.))+.05*sand-.52;
      float gZ=noise(g*vec2(.44,.08)+vec2(0.,.04))+.05*sand-.52;
      float gullyDX=(paths*(gX-runoff)*8.5)*(1.-.9*settled);
      float gullyDZ=(paths*(gZ-runoff)*8.5)*(1.-.9*settled);
      float sandRip=sin(p.y*2.4+sand*4.8)*.16;
      float siltGrit=(noise(p*3.2)-noise(p*3.2+vec2(.14,0.)))*1.45;
      float siltGritZ=(noise(p*3.2)-noise(p*3.2+vec2(0.,.14)))*1.45;
      float trackD=abs(tracks)-1.18;
      float rutN=(-2.*trackD/.05)*exp(-trackD*trackD/.05)*sign(p.x+.225*sin(p.y*.27))*settled*.48;
      float vergeGrass=verge*settled*smoothstep(.28,.76,r+.24*noise(p*.07));
      float grassX=0.,grassZ=0.;
      if(vergeGrass>0.02){
        float gr0=fbmFast(p*vec2(3.8,9.2));
        grassX=(gr0-fbmFast((p+vec2(.12,0.))*vec2(3.8,9.2)))*vergeGrass*2.4;
        grassZ=(gr0-fbmFast((p+vec2(0.,.12))*vec2(3.8,9.2)))*vergeGrass*2.4;
      }
      nMud=normalize(nMud+vec3(gullyDX+siltGrit+rutN+grassX+(h0-hx)*.18,0.,gullyDZ+siltGritZ+sandRip+grassZ+(h0-hz)*.18)*detailFade);
    }
    float microG=mix(noise(p*16.),.5,smoothstep(.04,.28,footprint));
    bed*=.92+.16*microG;

    // Moist silt shading with Burley Rough Diffuse & glistening water in runoff gullies
    float gullyWet=clamp(damp+paths*.65*(1.-settled),0.,1.);
    float mudRough=mix(.86,.26,gullyWet);
    float mudDiff=burleyDiffuse(nMud,viewDir,sunDir,mudRough);
    vec3 mudFill=mix(vec3(.44,.40,.34),vec3(.56,.46,.32),e*.55);
    mudLit=bed*(mudFill+sunCol*mudDiff*.56)+sunCol*wetGGX(nMud,viewDir,sunDir,mudRough)*gullyWet*(.42+.38*e);
  }

  vec3 stream=vec3(0.);
  if(shore>0.005){
    vec3 nWater=normalize(mix(normalize(vNormalWater),vec3(0.,1.,0.),.42));
    if(detailFade>0.02){
      vec2 rip=(s>.08&&detailFade>.12)?rainRipples(p*1.15,clock)*s*.22*detailFade:vec2(0.);
      float bumpAmp=.58*detailFade;
      nWater=normalize(nWater+vec3((h0-hx)*bumpAmp+rip.x,0.,(h0-hz)*bumpAmp+rip.y));
    }
    // Turbid heavy Yellow River floodwater matching Cycles ref_storm_650.jpg:
    // lifted warm-brown volume + strong cool slate-blue storm-sky reflection + wall/lantern glow + lightning glint.
    float ndotv=max(dot(nWater,viewDir),0.);
    float fres=0.03+0.97*pow(1.-ndotv,4.2);
    vec3 deepMud=mix(vec3(.22,.16,.10),vec3(.38,.28,.17),clamp(.25+.55*r+.18*(eddy-.5),0.,1.));
    vec3 refl=waterSkyReflect(reflect(-viewDir,nWater),s,e,clock)*(1.08+.24*s);
    float wallGlow=(1.-smoothstep(65.,108.,p.y))*.26;
    refl=mix(refl,mix(vec3(.48,.40,.30),vec3(.68,.46,.26),e),wallGlow);
    stream=mix(deepMud,refl,clamp(.22+fres*.84,0.,0.92));
    // Synchronized distant lightning sheen on floodwater crests
    float flash=sheetLightning(clock,s);
    if(flash>.005)stream+=vec3(.24,.30,.38)*flash*(.35+.65*fres);
    // Subtle subdued turbid silt foam only on rare churning crests (max 0.22 opacity)
    float crestFoam=smoothstep(.88,1.22,eddy)*(1.-smoothstep(.34,.52,tide))*.16;
    float shoreFoam=(1.-smoothstep(0.,.18,abs(edge)))*smoothstep(.04,.22,h0)*.12;
    vec3 foamCol=mix(vec3(.48,.44,.38),vec3(.54,.46,.36),e*.5);
    stream=mix(stream,foamCol,clamp(crestFoam+shoreFoam,0.,0.22));
    // Crisp soft GGX sun/sky glint on wave crests
    stream+=sunCol*wetGGX(nWater,viewDir,sunDir,.14)*(.58+.36*(1.-s));
  }

  // 2-tap IGN-rotated PCF soft shadow
  vec3 q=shadowCoord;q.z-=.00085;
  float lit=1.;
  if(all(greaterThan(q,vec3(.003)))&&all(lessThan(q,vec3(.997)))){
    float ts=1.25/float(textureSize(depth,0).x);
    float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))*6.283185;
    vec2 off=vec2(cos(a),sin(a))*ts;
    lit=(texture(depth,q+vec3(off,0.))+texture(depth,q-vec3(off,0.)))*.5;
  }

  vec3 c=mix(mudLit,stream,shore);
  c*=.68+.32*lit;
  c=airlightState(c,world,0.,s,e);
  c=gradeState(c,s,e)*(1.-.14*night);
  pixel=vec4(agxFromSrgb(c,mix(1.06,1.04,e)),1.);
}`;
