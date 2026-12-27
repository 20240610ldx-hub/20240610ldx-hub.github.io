/** A time-compressed illustration of inundation and rebuilding outside the wall.
 * The dimensionless tide is scroll position, never a flood date or measurement.
 * The same displacement is used in the sun pass, at the foot of each new post
 * and on the tessellated surface. Reversing the scroll retraces every vertex. */
export const groundMotion = `
uniform float tide;
float arrival(vec2 p){
  return .21+.19*clamp(p.x/95.,-1.,1.)+.038*sin(.22*p.y+.06*p.x)+.024*sin(.41*p.y-.18*p.x);
}
float deposited(vec2 p){
  float bar=.43+.16*sin(.33*p.x+.09*p.y+sin(.51*p.y))+.13*cos(.23*p.x-.25*p.y)+.07*sin(.91*p.x-.4*p.y);
  float cut=abs(sin(.34*p.x+sin(.14*p.y)+.21*cos(p.y*.043+p.x*.54)));
  bar-=.25*(1.-smoothstep(.0,.22,cut));
  float road=1.-smoothstep(2.9,6.4,abs(p.x+.55*sin(.14*p.y)));
  return max(0.,mix(bar*1.52,.14+.15*sin(.23*p.y+.18*p.x),road))*smoothstep(70.,86.,p.y)*(1.-smoothstep(150.,202.,p.y))*(1.-smoothstep(36.,63.,abs(p.x)));
}
float silt(vec2 p){return deposited(p)*smoothstep(.35,.64,tide);}
float current(vec2 p){
  float t=tide-arrival(p);
  float surge=smoothstep(-.135,.115,t)*(1.-smoothstep(.43,.73,tide+.068*sin(.13*p.x-.1*p.y)));
  float crest=sin(p.x*.94+p.y*.41-92.*tide)*.16+sin(p.y*1.75-55.*tide+.25*p.x)*.11;
  float head=exp(-abs(t-.018)*12.)*.74;
  return -.45+(3.88+crest+head+.32*sin(.2*p.x-30.*tide))*surge*smoothstep(62.,80.,p.y);
}
void settle(inout vec3 v,inout vec3 normal,vec3 centre,vec3 size,float role,float seed){
  float impact=tide-arrival(centre.xz)-seed*.085;
  float fall=smoothstep(-.025,.175,impact);
  float rebuild=smoothstep(.68,.90,tide-seed*.10);
  if(role==20.){
    // Frame racks at the sill. The roof stays rigid until the rafters hit the mud.
    float a=sign(seed-.5)*fall*(.31+.66*seed);
    mat2 roll=mat2(cos(a),sin(a),-sin(a),cos(a));
    v.xy=roll*v.xy;normal.xy=roll*normal.xy;
    v.x+=fall*size.y*.82;
    v.y-=size.y*(fall*.71+smoothstep(.49,.74,tide)*.90);
  }else if(role==21.){
    // Raise the frame from its foot. Eaves and ridge open after the posts.
    float posY=v.y;
    float roof=max(0.,v.y-.63*size.y);
    v.y=(v.y-roof)*rebuild+roof*smoothstep(.54,1.,rebuild)+silt(centre.xz)-.18*(1.-rebuild)+.08;
    if(posY<.02)v.y-=.81;
  }else if(role==22.){
    v.y*=.01+.99*smoothstep(.59,.78,tide-seed*.026);
    v.y+=silt(centre.xz)-.09;
  }else if(role==23.){
    v.x+=fall*(seed*3.+1.);
    v.y+=max(current(centre.xz),silt(centre.xz))+.10+sin(seed*32.+tide*27.)*.065;
    v.y-=2.*(1.-fall+smoothstep(.68,.91,tide));
  }else if(role==24.){
    float bend=fall*(1.-rebuild);
    v.x+=v.y*bend*(.13+seed*.45);
    v.y*=1.-bend*seed*.43;
  }
}
`;

/** A slightly finer grid along the road. Away from the moving front, water and
 * silt share the same envelope so a receding wave uncovers uneven shoals. */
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
float cloud(float t){return smoothstep(.015,.32,t)*(1.-smoothstep(.4,.76,t));}
float evening(float t){return smoothstep(.42,.63,t)*(1.-smoothstep(.69,.98,t));}
vec3 grade(vec3 c,float t){
  c=mix(c,c*vec3(.66,.74,.86)+vec3(.023,.038,.053),cloud(t));
  return mix(c,c*vec3(1.09,.94,.79)+vec3(.042,.018,.016),evening(t));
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
void main(){
  if(world.y<.001)discard;
  vec2 p=world.xz;
  float r=noise(p*.42);
  vec2 st=vec2(p.x*.67-54.*tide,p.y*3.3+p.x*.85+2.9*r);
  float eddy=noise(st)+.38*noise(st*2.7);
  float sand=noise(p*vec2(.41,1.15)+r)+.18*noise(p*3.7);
  float pore=noise(p*34.);
  vec2 g=vec2(p.x+.45*sin(.67*p.y)+.47*r,p.y);
  float runoff=abs(noise(g*vec2(.48,.083))+.057*sand-.52);
  float paths=1.-smoothstep(.006,.058,runoff);
  float veins=1.-smoothstep(.003,.042,abs(noise(g*vec2(1.11,.174))+.074*sand-.45));
  float edge=wet+.28*(eddy-.63);
  float shore=smoothstep(-.045,.067,edge);
  float damp=smoothstep(-.58,.05,edge)*(1.-smoothstep(.64,.95,tide));
  vec3 bed=mix(vec3(.46,.323,.217),vec3(.79,.661,.489),sand*.76);
  float settled=smoothstep(.71,.965,tide);
  float verge=smoothstep(4.3,12.,abs(p.x)+r*1.4);
  bed*=1.-.28*damp-(.29*paths+.24*veins*paths)*(1.-.93*settled)+.16*(pore-.5);
  bed=mix(bed,vec3(.77,.609,.389)*(.81+.26*sand+.12*pore),settled*(1.-verge));
  bed=mix(bed,mix(vec3(.22,.36,.133),vec3(.73,.69,.29),.65*sand+.21*pore),verge*settled*smoothstep(.31,.76,r+.24*noise(p*.07)));
  float tracks=abs(p.x+.225*sin(p.y*.27));
  bed*=1.-.19*(1.-smoothstep(.02,.13,abs(tracks-1.18)))*smoothstep(.72,.97,tide);
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec3 stream=mix(vec3(.42,.277,.145),vec3(.836,.626,.346),.21+.57*r);
  float reflectance=clamp(.28+.34*n.z+.25*eddy+.22*n.x,0.,1.);
  stream=mix(stream,vec3(.75,.822,.846),reflectance*.42);
  float foam=smoothstep(.87,1.21,eddy)*.47+(1.-smoothstep(.0,.26,abs(edge)))*.59;
  stream=mix(stream,vec3(1.,.965,.84),clamp(foam,0.,1.));
  stream+=vec3(.38,.32,.22)*smoothstep(1.,1.29,eddy+.3*n.x);
  stream+=vec3(.45,.383,.23)*pow(max(0.,dot(n,normalize(vec3(-.24,1.,.27)))),55.)*r;
  vec3 q=shadowCoord;q.z-=.0009;
  float lit=1.;
  if(all(greaterThan(q,vec3(.003)))&&all(lessThan(q,vec3(.997))))lit=texture(depth,q);
  vec3 c=mix(bed*(.81+.31*max(0.,dot(n,normalize(vec3(-.58,.92,.51))))),stream,shore);
  c*=.67+.33*lit;
  pixel=vec4(grade(c,tide)*(1.-.14*night),1.);
}`;
