/** Orthographic miniature, with a second view along the sunlight for cast shadows.
 * Keep the profile texture in the block's coordinates as the cut advances. */
import { daylight } from './daylight';
import { weather,grain as noiseCode } from './alluvium';
export const vertex = `#version 300 es
precision highp float;
in vec3 pos, normal, colour;
in float material;
uniform mat4 view, sun;
uniform vec3 offset, scale;
uniform float angle, tilt;
out vec3 local, world, N, pigment, shadowUV;
flat out int kind;
void main() {
  kind = int(material+.5);
  local = pos;
  float s=sin(angle), c=cos(angle), st=sin(tilt), ct=cos(tilt);
  mat3 rotate = mat3(c,0.,-s, s*st,ct,c*st, s*ct,-st,c*ct);
  vec3 p = pos * scale;
  world = rotate*p + offset;
  N = rotate * (normal/scale);
  pigment = colour;
  shadowUV=(sun*vec4(world,1.)).xyz*.5+.5;
  gl_Position = view*vec4(world,1.);
}`;

export const depth = `#version 300 es
precision highp float;
void main(){}`;

export const fragment = `#version 300 es
precision highp float;
precision highp sampler2DShadow;
in vec3 local, world, N, pigment, shadowUV;
flat in int kind;
uniform sampler2D grain, face, oxide, glaze;
uniform sampler2DShadow penumbra;
uniform vec3 eye,sunlight;
uniform float tide;
${weather}
${noiseCode}
${daylight}
uniform float night, spread, wallLight;
out vec4 pixel;

float shade(vec3 q, float cosine){
  // Smooth screen-space Interleaved Gradient Noise eliminates per-voxel shadow jitter.
  float theta=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))*6.283185;
  mat2 turn=mat2(cos(theta),sin(theta),-sin(theta),cos(theta));
  q.z -= .00010+.00038*(1.-cosine);
  float amount=0.;
  for(int i=0;i<10;i++) {
    float a=float(i)*2.4;
    vec2 off=turn*vec2(cos(a),sin(a))*sqrt(float(i)+.2)*spread;
    amount+=texture(penumbra,q+vec3(off,0.));
  }
  return amount*.1;
}
float band(float t, float width) {return 1.-smoothstep(width,width+max(.001,fwidth(t)),abs(fract(t+.5)-.5));}
void main(){
  vec3 n=normalize(N); if (dot(n,eye)<0.) n=-n;
  vec3 sun=sunlight;
  float cosSun=max(0.,dot(n,sun));
  float lit=shade(shadowUV,cosSun);
  vec3 p=local;
  vec2 uv=abs(n.y)>.68?p.xz:vec2(abs(n.x)>.72?p.z:p.x,p.y);
  vec4 fleck=texture(grain,uv/6.2);
  vec4 pat=texture(grain,uv/17.);
  vec3 c=pigment;

  float sharp=1.-smoothstep(.04,.22,length(fwidth(uv)));
  float chalk=((fleck.x-.5)*.32+(pat.z-.5)*.11+(fleck.y-.5)*.19)*(.35+.65*sharp);
  float gloss=.025;
  if(kind==3){
    vec2 st=uv*vec2(1.72,4.05)+.014*(fleck.rg-.5)*sharp;
    st.x+=mod(floor(st.y),2.)*.5;
    float mortar=max(band(st.x,.018),band(st.y,.036));
    c*=1.01+.17*(hash(floor(st))-.5)*sharp-.26*mortar*sharp;
    float pores=mix(.5,noise(uv*38.),sharp);
    c*=.916+.156*pores;
    n=normalize(n+vec3(fleck.g-.5,pores-.5,pat.r-.5)*.19*sharp);
  }else if(kind==1 || kind==11){
    float y=p.y+.085*(fleck.z-.5)+.2*(pat.z-.5);
    c*=.96+.22*(texture(grain,uv*vec2(.04,.63)).x-.5)-.088*band(y*6.,.023);
    if(kind==11){
      float s=texture(grain,vec2(uv.x*.01,y*.34)).x;
      c=mix(vec3(.55,.34,.22),vec3(.84,.68,.46),s);
      float lift=y+.19*sin(uv.x*.41)+.19*pat.z+.05*sin(uv.x*2.);
      c*=.86+.27*texture(grain,vec2(.04*uv.x,lift*.28)).z-.25*band(lift*1.3,.018);
      if(n.y>.8)c=vec3(.68,.54,.36)*(1.-.25*band((p.x+.06*fleck.r)*.62,.045));
    }
  }else if(kind==13){
    c*=mix(vec3(.62,.79,.45),vec3(1.2,1.07,.95),smoothstep(.1,1.15,p.y+fleck.z-.65));
    c*=1.+(fleck.r-.5)*.25;
  }else if(kind==12){
    c*=1.07+.42*(fleck.g-.4);
  }else if(kind==2){
    gloss=.18;
    float run=abs(n.x)>.62?p.z:p.x;
    n=normalize(n+vec3(.063*(fleck.g-.5),.043*(pat.g-.5),.06*sin(run*30.6)));
    c*=1.+(fleck.z-.5)*.27-.21*band(p.y*4.,.033);
  }else if(kind==10){
    c*=.96+.19*(texture(grain,uv*vec2(.2,1.)).z-.5);
  }else if(kind==4 || kind==9){
    if(kind==9 && abs(n.z)>.8){
      c=texture(face,clamp(vec2(p.x/46.+.5,-p.y/13.),.002,.998)).rgb;
    }else{
      vec2 q=vec2(uv.x*.017+.48,p.y*.77);
      c=mix(vec3(.37,.245,.15),vec3(.72,.49,.27),texture(grain,q*.27).b);
      c*=.93+.2*texture(grain,q).r-.09*band((uv.y+.14*pat.z)*2.4,.02);
    }
    if(abs(n.y)>.65){
      float grass=smoothstep(.15,1.,.28+.31*pat.z+.23*fleck.z+.28*(1.-smoothstep(.6,3.,abs(p.x))));
      c=mix(vec3(.49,.5,.21),vec3(.78,.625,.39),grass);
      c*=.97+.24*(fleck.g-.5);
    }else if(kind==9&&n.z>.8){
      // The trapezoid is outlined only in the south section. No contact is inferred on the sides.
      float x=p.x+23., h=12.25+p.y;
      float rim=min(h,min(8.7,min((x-5.9)*8.7/16.2,(40.1-x)*8.7/14.))-h);
      float inside=smoothstep(-.04,.05,rim);
      c*=mix(1.,.6+inside*.56,wallLight);
      c+=vec3(.55,.44,.24)*(1.-smoothstep(.02,.095,abs(rim)))*wallLight;
      chalk*=.4;
    }
  }else if(kind==8){
    float a=abs(p.x+.12*sin(p.z*.7)+.14*(fleck.r-.5));
    float verge=smoothstep(7.45,10.8,a+2.4*(pat.z-.5)+fleck.g);
    c=mix(vec3(.82,.677,.46),vec3(.55,.56,.28),verge);
    c*=1.02-.13*band((a-.77)/1.56,.022)*(1.-verge)+.13*(fleck.g-.5);
    c*=1.-.12*smoothstep(2.,4.,abs(p.z))*(1.-smoothstep(4.,5.2,abs(p.z)));
    if(a>8. && a<9.6)c*=.65+.39*fleck.z;
  }else if(kind==5 || kind==6){
    vec4 f=texture(grain,p.xz*2.41);
    if(kind==5){
      vec3 metal=texture(oxide,p.xz*.435+.5).rgb;
      float wear=smoothstep(.049,.076,abs(p.y));
      float edge=length(p.xz);
      c=metal*(.89+wear*.19);
      c*=1.-.48*exp(-abs(edge-.87)*139.);
      c+=vec3(.15,.103,.034)*exp(-abs(edge-.965)*164.);
      c*=1.-.4*exp(-abs(max(abs(p.x),abs(p.z))-.264)*98.);
      gloss=.11+.28*wear;
      n=normalize(n+.25*(f.rgb-.5));
      chalk*=.34;
    }else{
      c=texture(glaze,p.xz*.51+.5).rgb*.91;
      chalk*=.19;gloss=.19;
      n=normalize(n+.037*(f.rgb-.5));
    }
  }
  c*=1.+chalk;
  float roughness=kind==6?.24:kind==5?.46:kind==2?.53:kind==3?.78:.88;
  float spec=specularBRDF(n,eye,sun,roughness)*(.31+gloss*3.1);
  vec3 ambient=mix(vec3(.75,.73,.69),vec3(.52,.56,.62),night);
  vec3 direct=vec3(.49,.46,.4)+night*vec3(.14,.095,.04);
  float sky=.87+.13*n.y;
  vec3 colour=c*(sky*ambient+direct*cosSun*lit)+spec*lit;
  colour*=.83+.17*lit;
  // Keep paper whites, stone, timber and vegetation in the same daylight.
  float grey=dot(colour,vec3(.24,.65,.11));
  colour=mix(vec3(grey),colour,kind==5||kind==6?1.:.97);
  colour=colour*.96+vec3(.021,.026,.029);
  pixel=vec4(grade(colour,tide),1.);
}`;
