/** A time-compressed illustration of inundation, storm, silt deposition and
 * rebuilding outside the wall. Scroll position drives the dimensionless tide.
 * Upgraded with steeper churning surge waves, thicker alluvial silt bars,
 * Schlick Fresnel sky reflections, glistening wet-mud GGX specular, and
 * 4-tap PCF soft shadows. */
import { agxCode } from './daylight';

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
  float surge=smoothstep(-.13,.11,t)*(1.-smoothstep(.44,.74,tide+.068*sin(.13*p.x-.1*p.y)));
  float crest=sin(p.x*.94+p.y*.41-108.*tide)*.28+sin(p.y*1.75-68.*tide+.25*p.x)*.19+sin(p.x*2.4-p.y*1.3-85.*tide)*.09;
  float head=exp(-abs(t-.016)*10.)*1.15;
  return -.45+(5.35+crest+head+.44*sin(.2*p.x-36.*tide))*surge*smoothstep(60.,79.,p.y);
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
  const n=160,rows=88;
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
out vec3 world,shadowCoord;
out float wet;
${groundMotion}
void main(){
  float d=silt(point),water=current(point);
  wet=water-d-.12;
  float bed=d+.122*smoothstep(.02,.32,tide)*smoothstep(71.,87.,point.y);
  world=vec3(point.x,max(water,bed)-.012,point.y);
  shadowCoord=(sun*vec4(world,1.)).xyz*.5+.5;
  gl_Position=view*vec4(world,1.);
}`;

export const weather=`
float cloud(float t){return smoothstep(.015,.30,t)*(1.-smoothstep(.39,.72,t));}
float evening(float t){return smoothstep(.40,.61,t)*(1.-smoothstep(.68,.97,t));}
vec3 grade(vec3 c,float t){
  float s=cloud(t),e=evening(t);
  // Dramatic stormy indigo-slate overcast
  c=mix(c,c*vec3(.48,.58,.72)+vec3(.010,.020,.034),s);
  // Restrained molten amber-copper sunset with rich shadow depth
  c=mix(c,c*vec3(1.04,.82,.62)+vec3(.026,.010,.005),e);
  return c;
}`;

export const grain=`
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}`;

export const floodFragment=`#version 300 es
precision highp float;
precision highp sampler2DShadow;
uniform sampler2DShadow depth;
uniform float tide,night;
in vec3 world,shadowCoord;
in float wet;
out vec4 pixel;
${grain}
${weather}
${agxCode}
float wetGGX(vec3 n, vec3 v, vec3 l, float rough){
  vec3 h=normalize(v+l);
  float nl=max(dot(n,l),0.),nv=max(dot(n,v),.02),nh=max(dot(n,h),0.);
  float a=rough*rough,a2=a*a;
  float d=nh*nh*(a2-1.)+1.;
  float D=a2/max(3.14159*d*d,1e-4);
  float f=.04+.96*pow(1.-clamp(dot(h,v),0.,1.),5.);
  return min(1.4,D*f*nl*.38);
}
void main(){
  if(world.y<.001)discard;
  vec2 p=world.xz;
  float s=cloud(tide),e=evening(tide);
  float r=noise(p*.42);
  vec2 st=vec2(p.x*.67-64.*tide,p.y*3.4+p.x*.85+3.1*r);
  float eddy=noise(st)+.42*noise(st*2.7);
  float sand=noise(p*vec2(.41,1.15)+r)+.20*noise(p*3.7);
  float pore=mix(noise(p*32.),.5,smoothstep(.08,.36,length(fwidth(p))));
  vec2 g=vec2(p.x+.45*sin(.67*p.y)+.47*r,p.y);
  float runoff=abs(noise(g*vec2(.48,.083))+.057*sand-.52);
  float paths=1.-smoothstep(.006,.058,runoff);
  float veins=1.-smoothstep(.003,.042,abs(noise(g*vec2(1.11,.174))+.074*sand-.45));
  float edge=wet+.28*(eddy-.63);
  float shore=smoothstep(-.045,.067,edge);
  float damp=smoothstep(-.75,.06,edge)*(1.-smoothstep(.68,.96,tide));
  float settled=smoothstep(.71,.965,tide);
  float verge=smoothstep(4.3,12.,abs(p.x)+r*1.4);

  // Richer sculpted silt & wet mud albedo
  vec3 bed=mix(vec3(.38,.26,.17),vec3(.74,.61,.44),sand*.76);
  bed*=1.-.36*damp-(.32*paths+.26*veins*paths)*(1.-.92*settled)+.14*(pore-.5);
  bed=mix(bed,vec3(.75,.60,.39)*(.82+.24*sand+.10*pore),settled*(1.-verge));
  bed=mix(bed,mix(vec3(.20,.34,.14),vec3(.68,.63,.29),.65*sand+.18*pore),verge*settled*smoothstep(.31,.76,r+.24*noise(p*.07)));
  float tracks=abs(p.x+.225*sin(p.y*.27));
  bed*=1.-.22*(1.-smoothstep(.02,.13,abs(tracks-1.18)))*smoothstep(.72,.97,tide);

  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec3 viewDir=normalize(vec3(.18,.58,.80));
  vec3 sunDir=normalize(vec3(-.58+1.55*e,.86-.64*e,.51));
  vec3 skyCol=mix(mix(vec3(.76,.85,.88),vec3(.26,.32,.40),s),vec3(1.12,.68,.32),e);

  // Glistening wet-mud GGX specular on freshly uncovered silt shoals
  float mudRough=mix(.78,.26,damp);
  vec3 mudLit=bed*(.58+.44*max(0.,dot(n,sunDir)))+vec3(.96,.80,.56)*wetGGX(n,viewDir,sunDir,mudRough)*damp*(.45+.50*e);

  // Churning muddy-amber floodwater with Schlick Fresnel sky reflection & lacy foam
  float fres=0.04+0.96*pow(1.-clamp(dot(n,viewDir),0.,1.),4.);
  vec3 deepMud=mix(vec3(.22,.14,.07),vec3(.56,.40,.20),.25+.55*r);
  vec3 sss=vec3(.44,.30,.14)*smoothstep(.65,1.25,eddy)*.38;
  vec3 stream=mix(deepMud+sss,skyCol,clamp(fres*.60+.12*eddy,0.,0.78));
  float foam=smoothstep(.82,1.18,eddy)*.58+(1.-smoothstep(.0,.30,abs(edge)))*.70;
  vec3 foamCol=mix(vec3(.94,.92,.86),vec3(.74,.78,.82),s*.65);
  foamCol=mix(foamCol,vec3(.96,.78,.58),e*.50);
  stream=mix(stream,foamCol,clamp(foam,0.,1.));
  stream+=mix(vec3(.88,.82,.68),vec3(1.02,.68,.38),e)*wetGGX(n,viewDir,sunDir,.22)*(.50+.40*r);

  // 4-tap PCF soft shadow
  vec3 q=shadowCoord;q.z-=.00085;
  float lit=1.;
  if(all(greaterThan(q,vec3(.003)))&&all(lessThan(q,vec3(.997)))){
    float ts=1.2/float(textureSize(depth,0).x);
    lit=(texture(depth,q+vec3(-ts,-ts,0.))+texture(depth,q+vec3(ts,-ts,0.))+texture(depth,q+vec3(-ts,ts,0.))+texture(depth,q+vec3(ts,ts,0.)))*.25;
  }

  vec3 c=mix(mudLit,stream,shore);
  c*=.60+.40*lit;
  c=grade(c,tide)*(1.-.14*night);
  pixel=vec4(agxFromSrgb(c,mix(1.06,.82,e)),1.);
}`;
