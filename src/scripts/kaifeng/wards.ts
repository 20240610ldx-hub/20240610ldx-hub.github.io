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
uniform float clock,extent,epoch,dynasty,stormAmt,duskAmt;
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
  float wWei=clamp(1.-abs(dynasty-0.),0.,1.);
  float wTang=clamp(1.-abs(dynasty-1.),0.,1.);
  float wJin=clamp(1.-abs(dynasty-3.),0.,1.);
  float wMing=clamp(1.-abs(dynasty-4.),0.,1.);
  if(m==3){
    N=rot*normalize(normal/size);
    float sway=sin(clock*2.8+seed*19.+centre.x*.15)*max(0.,p.y-.25)*size.y*(.018+.075*stormAmt);
    world.x+=sway;
    world.z+=sway*.38*cos(clock*1.9+seed*11.);
  }
  // Dynasty-specific architectural proportions:
  // Wei Daliang: wider, lower rammed-earth gaotai platforms
  if((m==2||m==5)&&wWei>.01){
    world.xz*=1.+.14*wWei;
    world.y*=1.-.18*wWei;
  }
  // Jin Bianjing & Ming Kaifeng: taller, heavier fortified ramparts
  if(surface==14&&(wJin>.01||wMing>.01)){
    world.y*=1.+.16*wJin+.14*wMing;
  }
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
  // City blocks share a wavefront modulated by the historical dynasty footprint.
  float phase=.04+.25*clamp(length((centre.xz-vec2(-140.,-940.))/vec2(1620.,1320.)),0.,1.)+.055*seed;
  float built=smoothstep(phase,phase+.17,epoch);
  bool isTower=(m==1&&abs(size.x-size.z)<.005&&centre.y>2.5)||(m==4&&params.y==0.&&centre.y>2.0&&abs(size.x-size.z)<.005);
  float weiCore=(1.-smoothstep(180.,310.,abs(centre.x)))*smoothstep(-580.,-420.,centre.z)*(1.-smoothstep(-10.,45.,centre.z));
  float tangCore=(1.-smoothstep(420.,560.,abs(centre.x)))*smoothstep(-1020.,-860.,centre.z)*(1.-smoothstep(12.,76.,centre.z));
  float dynScale=1.;
  if(wWei>.001)dynScale=mix(dynScale,isTower?0.:weiCore,wWei);
  if(wWei>.001&&params.y==1.)dynScale*=1.-wWei;
  if(wTang>.001)dynScale=mix(dynScale,tangCore,wTang);
  if(params.y>=20.&&params.y<30.&&dynasty<1.85){
    dynScale*=smoothstep(1.35,1.85,dynasty);
  }
  if(m!=3&&m!=9&&surface!=15&&surface!=12){
    built*=dynScale;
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
uniform float extent,night,tide,reveal,wide,epoch,clock,dynasty,stormAmt,duskAmt;
uniform vec3 eye,camPos;
out vec4 pixel;
${grain}
${weather}
${daylight}
${agxCode}
float seam(float u,float width){float e=fwidth(u);return (1.-smoothstep(width,width+max(.001,e),abs(fract(u+.5)-.5)))*(1.-smoothstep(.23,.54,e));}
float leafCluster(vec3 w){
  return fbmFast(w.xz*3.8+vec2(w.y*6.4,-w.y*3.4))*.70+fbmFast(w.xy*5.2+vec2(w.z*2.6,-w.z*1.4))*.30;
}
void main(){
  float radius=max(abs(world.x)/16.,abs(world.z)/9.5);
  if(radius>extent)discard;
  float alpha=reveal>.96?1.:smoothstep(.05,.44,reveal)*(1.-smoothstep(.44,.99,radius/extent));
  if(world.z>10.&&reveal<=.96)alpha*=smoothstep(.70,.91,reveal);
  if(alpha<.001)discard;
  vec3 n=normalize(N);if(dot(n,eye)<0.)n=-n;
  vec3 c=ink;
  vec2 p=world.xz;
  float footprint=length(fwidth(world));
  float sStorm=stormAmt;
  float sDusk=duskAmt;
  float puddle=0.;
  float leafVal=0.5;
  float wWei=clamp(1.-abs(dynasty-0.),0.,1.);
  float wTang=clamp(1.-abs(dynasty-1.),0.,1.);
  float wJin=clamp(1.-abs(dynasty-3.),0.,1.);
  float wMing=clamp(1.-abs(dynasty-4.),0.,1.);
  float wQing=clamp(1.-abs(dynasty-5.),0.,1.);
  if(surface==0&&abs(n.y)<.38&&ink.r>.20&&ink.r<.46&&ink.g<.36){
    // Longitudinal rough bark fissures on trunks & heavy timbers
    float bFade=1.-smoothstep(.04,.22,footprint);
    if(bFade>0.02){
      float theta=abs(n.x)>abs(n.z)?p.y:p.x;
      float bark0=fbmFast(vec2(theta*14.,world.y*2.6));
      float barkX=fbmFast(vec2((theta+.04)*14.,world.y*2.6));
      float barkY=fbmFast(vec2(theta*14.,(world.y+.06)*2.6));
      vec3 bTang=abs(n.x)>abs(n.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);
      n=normalize(n+(bTang*(bark0-barkX)*1.6+vec3(0.,1.,0.)*(bark0-barkY)*.4)*bFade);
      c*=.68+.46*bark0;
    }
  }
  if(surface==1){
    float x=abs(n.x)>abs(n.z)?p.y:p.x;
    c*=1.+.15*seam(5.15*x,.045)-.17*seam(6.*world.y,.06);
    c=mix(c,vec3(.54,.285,.16),smoothstep(.82,.98,seed)*.16);
    c=mix(c,vec3(.30,.40,.42),smoothstep(.03,.21,seed)*.07);
    float cavity=seam(5.15*x,.112);
    float moss=mix(noise(p*.45+seed)*noise(p*2.3),.25,smoothstep(.1,.8,footprint));
    vec3 bitangent=abs(n.x)>abs(n.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);
    float detail=1.-smoothstep(.04,.18,fwidth(x));
    n=normalize(n+bitangent*detail*(.36*sin(32.36*x)+.062*(noise(p*13.)-.5)));
    c*=1.-.19*cavity;
    float eaveDust=mix(.84,1.,smoothstep(0.,.38,fract(world.y*.32)));
    c*=eaveDust;
    float glint=pow(max(0.,dot(n,normalize(eye+vec3(-.58,.92,.51)))),18.);
    c=c*(.81+.30*seed+.12*moss)+glint*vec3(.16,.19,.22);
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
    // Rising ground dampness & crisp under-eave overhang AO
    float baseDamp=mix(.72,1.0,smoothstep(0.,1.4,world.y));
    float underEave=mix(.62,1.0,smoothstep(1.0,.68,uv.y));
    c*=baseDamp*underEave;
    c+=vec3(.035,.022,.014)*seam(t*18.,.03);
  }else if(surface==3){
    // Layered 3D leaf-cluster micro-relief, deep cavity AO, and natural canopy colour gradient
    float leafFade=1.-smoothstep(.08,.75,footprint);
    float lf0=leafCluster(world);
    leafVal=lf0;
    if(leafFade>0.10){
      float epsL=.11;
      float lfx=leafCluster(world+vec3(epsL,0.,0.));
      float lfy=leafCluster(world+vec3(0.,epsL,0.));
      float lfz=leafCluster(world+vec3(0.,0.,epsL));
      vec3 lGrad=vec3(lf0-lfx,lf0-lfy,lf0-lfz);
      n=normalize(n+lGrad*(2.35*leafFade+.45));
    }
    // Deep interstitial leaf-gap self-occlusion
    float cavity=smoothstep(.22,.78,lf0);
    float fineBlade=mix(noise(world.xz*18.+world.y*11.),.5,smoothstep(.03,.20,footprint));
    // Cool dark pine core -> rich olive-jade mid-canopy -> warm sunlit tip green
    vec3 deepPine=c*vec3(.36,.48,.38);
    vec3 lushMid=c*vec3(.92,1.08,.76);
    vec3 tipGold=c*vec3(1.18,1.26,.68);
    float crownH=smoothstep(.24,.94,uv.y);
    c=mix(deepPine,lushMid,smoothstep(.15,.72,crownH*.68+cavity*.42));
    c=mix(c,tipGold,smoothstep(.64,.98,crownH)*cavity*.58);
    c=mix(c,vec3(.63,.448,.20),sDusk*.16);
    c*=.64+.48*cavity+.18*fineBlade;
    c+=vec3(.07,.06,.008)*crownH*cavity;
  }else if(surface==12){
    // Animated moat & pond water with dual-layer FBM ripple normals, storm raindrop rings,
    // wall/lantern reflections, and sky Fresnel reflection
    float detailFade=1.-smoothstep(.08,1.0,footprint);
    vec2 w1=p*vec2(.32,1.35)-vec2(clock*.55,0.);
    vec2 w2=p*vec2(.84,2.55)+vec2(clock*.32,clock*.14);
    float h0=fbmFast(w1)*.62+fbmFast(w2)*.38;
    if(detailFade>0.02){
      float hx=fbmFast(w1+vec2(.14,0.))*.62+fbmFast(w2+vec2(.14,0.))*.38;
      float hz=fbmFast(w1+vec2(0.,.14))*.62+fbmFast(w2+vec2(0.,.14))*.38;
      vec2 rip=sStorm>.04?rainRipples(p*1.4,clock)*sStorm*.18*detailFade:vec2(0.);
      n=normalize(vec3((h0-hx)*.48*detailFade+rip.x,1.,(h0-hz)*.48*detailFade+rip.y));
    }
    vec3 V=normalize(camPos-world);
    float ndotv=max(dot(n,V),0.);
    float fres=0.03+0.97*pow(1.-ndotv,4.5);
    vec3 clearDeep=mix(vec3(.07,.22,.27),vec3(.16,.37,.38),clamp(.28+.48*noise(p*.094)+.24*h0,0.,1.));
    vec3 stormDeep=vec3(.09,.15,.20);
    vec3 deepWater=mix(clearDeep,stormDeep,sStorm*.82);
    vec3 refl=waterSkyReflect(reflect(-V,n),sStorm,sDusk,clock);
    // Soft warm wall & swaying lantern reflection along the moat edge facing Shuntian Gate
    if(p.y<64.){
      float nearWall=(1.-smoothstep(46.,64.,p.y))*(.26+.20*sin(p.x*.12+h0*3.));
      vec3 wallRefl=mix(vec3(.56,.44,.28),vec3(.82,.50,.22),max(sDusk,sStorm*.55)*.65);
      refl=mix(refl,wallRefl,clamp(nearWall,0.,.42));
    }
    c=mix(deepWater,refl,clamp(.26+fres*.70,0.,0.92));
    // Natural bank and bridge-pier darkening for depth grounding
    float bankDist=smoothstep(0.,4.2,min(abs(p.y-47.),abs(p.y-70.)));
    float underBridge=smoothstep(4.2,9.5,abs(p.x))*step(45.,p.y)*step(p.y,72.)+(1.-step(45.,p.y)*step(p.y,72.));
    c*=(.78+.22*bankDist)*(.72+.28*clamp(underBridge,0.,1.));
  }else if(surface==14){
    vec2 earth=vec2(abs(n.x)>abs(n.z)?p.y:p.x,world.y);
    float strata=world.y+.052*noise(earth*.45)+.014*noise(earth*5.);
    c*=.86+.17*noise(earth*.63)+.13*noise(earth*vec2(.76,6.))-.08*seam(strata*4.,.03);
    c*=.78+.22*smoothstep(.0,1.2,world.y);
    // Ming & Qing blue-grey brick cladding transforming the older rammed-earth rampart
    float brickEra=clamp(wMing+wQing,0.,1.);
    if(brickEra>.01&&abs(n.y)<.72){
      vec2 bUv=earth*vec2(.85,2.2);
      bUv.x+=mod(floor(bUv.y),2.)*.5;
      float mortar=max(seam(bUv.x,.045),seam(bUv.y,.07));
      float brickTone=.84+.24*hash(floor(bUv));
      vec3 mingBrick=vec3(.38,.40,.41)*brickTone*(1.-.34*mortar);
      c=mix(c,mingBrick,brickEra*.88);
    }
  }else if(surface==15){
    // Tactile farmland: raised field bunds, sculpted ploughing furrows, and wind-rippled wheat/grass tufts
    float fFade=1.-smoothstep(.10,.95,footprint);
    float f=seed>.5?p.x:p.y;
    float along=seed>.5?p.y:p.x;
    float windWave=sin(along*.26+clock*1.85+seed*7.)*.14;
    float ridge=.5+.5*sin(f*3.8+noise(p*.12)*2.1+seed*4.);
    float tuft=fbmFast(p*vec2(2.6,6.4)+vec2(windWave,0.));
    if(fFade>0.02){
      float tuftX=fbmFast((p+vec2(.14,0.))*vec2(2.6,6.4)+vec2(windWave,0.));
      float tuftZ=fbmFast((p+vec2(0.,.14))*vec2(2.6,6.4)+vec2(windWave,0.));
      float furrowSlope=cos(f*3.8+noise(p*.12)*2.1+seed*4.)*(seed>.5?1.:0.);
      float furrowSlopeZ=cos(f*3.8+noise(p*.12)*2.1+seed*4.)*(seed>.5?0.:1.);
      vec3 fNorm=vec3(furrowSlope*.42+(tuft-tuftX)*1.85,1.,furrowSlopeZ*.42+(tuft-tuftZ)*1.85);
      n=normalize(mix(n,normalize(fNorm),fFade*.88));
    }
    // Furrow bottom soil shadow vs sunlit golden-green cereal tips
    vec3 soilDark=vec3(.30,.24,.13);
    vec3 cropGreen=mix(vec3(.24,.36,.13),vec3(.52,.57,.22),tuft);
    vec3 ripeGold=vec3(.78,.67,.28);
    float ripePatch=smoothstep(.48,.86,noise(p*.034+seed));
    c=mix(cropGreen,ripeGold,ripePatch*.52);
    c=mix(soilDark,c,.38+.62*smoothstep(.10,.88,ridge*.65+tuft*.45));
    c*=.84+.24*tuft-.12*seam(f*1.2+.5,.08);
    // Slight ground-level grass/crop edge pooling during storms
    puddle=sStorm*smoothstep(.66,.88,noise(p*.11+seed*9.))*(1.-ridge)*.35;
  }else if(surface==11||surface==13){
    float gFade=1.-smoothstep(.08,.82,footprint);
    float macro=fbmFast(p*.28);
    float grit=fbmFast(p*2.6);
    float gritX=grit;
    float gritZ=grit;
    if(gFade>0.02){
      gritX=fbmFast((p+vec2(.12,0.))*2.6);
      gritZ=fbmFast((p+vec2(0.,.12))*2.6);
    }
    float microPeb=mix(noise(p*11.5),.5,smoothstep(.03,.24,footprint));
    if(surface==13){
      if(p.y>=74.){
        // West-suburb compacted earth road with carved twin wheel ruts, gravel & grassy verges
        float center=p.x+.18*sin(p.y*.22);
        float dRut=abs(center)-1.25;
        float rutDepth=exp(-dRut*dRut/.09);
        float rutSlope=(-2.*dRut/.09)*rutDepth*sign(center);
        float crown=-.08*clamp(center,-3.6,3.6);
        float gravelX=(grit-gritX)*1.65;
        float gravelZ=(grit-gritZ)*1.65;
        n=normalize(mix(n,normalize(vec3(rutSlope*.68+crown+gravelX,1.,gravelZ)),gFade));
        float grassEdge=smoothstep(3.1,4.8,abs(center)+(macro-.5)*1.4);
        vec3 dirtCol=mix(vec3(.48,.38,.25),vec3(.70,.58,.41),clamp(.35+.50*grit+.15*microPeb,0.,1.));
        dirtCol*=1.-.30*rutDepth;
        vec3 vergeGrass=mix(vec3(.24,.34,.15),vec3(.48,.50,.22),grit)*(.78+.32*microPeb);
        c=mix(c*.62+dirtCol*.46,vergeGrass,grassEdge*.78);
        // Storm rainwater collects inside wheel ruts and low gravel depressions
        puddle=sStorm*clamp(rutDepth*.88+smoothstep(.58,.82,1.-macro)*.55,0.,1.);
      }else{
        // Weathered staggered bluestone flagstones across bridge & gate approach
        vec2 sUv=p*vec2(.55,.42);
        sUv.x+=mod(floor(sUv.y),2.)*.5;
        float sEdgeX=abs(fract(sUv.x+.5)-.5);
        float sEdgeY=abs(fract(sUv.y+.5)-.5);
        float mortar=max(seam(sUv.x,.045),seam(sUv.y,.055));
        float bevX=sign(fract(sUv.x+.5)-.5)*smoothstep(.38,.48,sEdgeX)*.38;
        float bevY=sign(fract(sUv.y+.5)-.5)*smoothstep(.36,.47,sEdgeY)*.38;
        n=normalize(mix(n,normalize(vec3(bevX+(grit-gritX)*1.2,1.,bevY+(grit-gritZ)*1.2)),gFade));
        float slabTone=.84+.26*hash(floor(sUv));
        c=mix(c,vec3(.50,.52,.50)*slabTone,.38)*(.86+.20*microPeb)*(1.-.36*mortar);
        puddle=sStorm*smoothstep(.52,.78,1.-macro)*.72*(1.-mortar*.6);
      }
    }else{
      // Worn courtyard & street rammed-earth/flagstone paving with moss crevices & storm puddles
      vec2 cUv=p*vec2(.32,.32);
      cUv.x+=mod(floor(cUv.y),2.)*.5;
      float cMortar=max(seam(cUv.x,.03),seam(cUv.y,.03));
      float h0=fbm(p*1.15)*.6+grit*.4;
      n=normalize(mix(n,normalize(vec3((grit-gritX)*1.55,1.,(grit-gritZ)*1.55)),gFade));
      float slabVar=.86+.22*hash(floor(cUv));
      c=c*slabVar*(.82+.22*h0+.10*microPeb)*(1.-.22*cMortar);
      // Subtle damp green-brown moss near shadowed seams
      float moss=smoothstep(.60,.86,macro)*cMortar;
      c=mix(c,vec3(.24,.31,.18),moss*.45);
      puddle=sStorm*smoothstep(.56,.82,1.-macro)*.68;
    }
  }
  vec3 q=shadowCoord; q.z-=.00060;
  float sunlight=1.;
  if(all(greaterThan(q,vec3(.002)))&&all(lessThan(q,vec3(.998)))){
    float ts=1.55/float(textureSize(depth,0).x);
    float theta=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))*6.283185;
    float pen=0.;
    for(int i=0;i<6;i++){
      float r=sqrt((float(i)+.5)/6.)*ts;
      float a=float(i)*2.399963+theta;
      pen+=texture(depth,q+vec3(cos(a)*r,sin(a)*r,0.));
    }
    pen/=6.;
    sunlight=mix(1.,pen,smoothstep(.0,.12,.5-max(abs(q.x-.5),abs(q.y-.5))));
    c=mix(c,vec3(.52,.43,.31),0.);
  }
  // Six-dynasty authentic architectural colour & material transformation:
  // Wei Daliang (rammed earth ochre & charcoal clay roof),
  // Tang Bianzhou (whitewashed lime walls, vermilion cinnabar columns, deep slate roof),
  // Jin Bianjing (austere dark iron-grey roof & dark lacquer halls),
  // Ming & Qing Kaifeng (blue-grey brick walls & deep slate gable roofs).
  if(surface==1){
    c=mix(c,c*vec3(.58,.55,.52)+vec3(.07,.06,.05),wWei*.82);
    c=mix(c,vec3(.19,.24,.28)*(.76+.36*seed),wTang*.55);
    c=mix(c,vec3(.20,.21,.22)*(.78+.34*seed),wJin*.52);
    c=mix(c,vec3(.24,.27,.29)*(.80+.32*seed),clamp(wMing+wQing,0.,1.)*.45);
  }else if(surface==2){
    c=mix(c,vec3(.62,.48,.30)*(.84+.24*seed),wWei*.78);
    c=mix(c,vec3(.88,.84,.76)*(.90+.14*seed),wTang*.72);
    c=mix(c,vec3(.44,.45,.46)*(.86+.20*seed),clamp(wMing+wQing,0.,1.)*.52);
  }else if(surface==5){
    c=mix(c,vec3(.60,.42,.26)*(.86+.20*seed),wWei*.80);
    c=mix(c,vec3(.76,.22,.14)*(.86+.22*seed),wTang*.78);
    c=mix(c,vec3(.48,.18,.14)*(.84+.22*seed),wJin*.55);
  }
  vec3 V=normalize(camPos-world);
  vec3 sun=normalize(vec3(-.58+1.58*sDusk,.90-.68*sDusk,.51));
  float matRough=surface==12?.055:surface==1?.36:surface==3?.50:surface==14?.84:.78;
  float direct=burleyDiffuse(n,V,sun,matRough);
  // Three-tone hemisphere indirect illumination: cool Rayleigh zenith, warm horizon, warm ground bounce
  vec3 zenithFill=mix(vec3(.28,.44,.64),vec3(.20,.28,.38),sStorm*.78);
  vec3 horizonFill=mix(vec3(.50,.48,.44),vec3(.30,.36,.42),sStorm*.70);
  vec3 groundBounce=mix(vec3(.40,.28,.17),vec3(.16,.15,.14),sStorm*.65);
  vec3 fill=mix(horizonFill,zenithFill,clamp(n.y,0.,1.));
  fill+=groundBounce*max(0.,-n.y)*.58;
  // Subtle storm darkening of wet roofs, walls, stone streets, leaves, and puddles
  float wetness=sStorm*(surface==1||surface==3||surface==11||surface==13||surface==14||surface==15?1.:0.);
  if(wetness>.01)c*=1.-mix(.16,.34,puddle)*wetness;
  float materialSun=sunlight;
  vec3 sunCol=mix(mix(vec3(1.08,.95,.78),vec3(.40,.49,.62),sStorm*.72),vec3(1.56,.96,.50),sDusk*.88);
  vec3 light=sunCol*direct*materialSun;
  vec3 lit=surface==12?c*(.84+.16*materialSun):c*(fill+light)*(.68+.32*materialSun);
  if(surface==1||surface==3||surface==12||surface==14||surface==11||surface==13||surface==15){
    float wetRough=surface==12?.055:surface==1?mix(.36,.16,wetness):surface==3?mix(.50,.22,wetness):mix(.82,.26,wetness);
    wetRough=mix(wetRough,.065,puddle);
    float gloss=specularBRDF(n,V,sun,wetRough);
    lit+=gloss*materialSun*mix(vec3(1.04,.96,.84),vec3(1.36,.92,.54),sDusk)*(surface==12?1.45:surface==3?.58:1.05);
    // Wet rainwater sheen & mirror-sharp puddle sky reflections during storm
    if(wetness>.02||puddle>.02){
      vec3 pn=normalize(mix(n,vec3(0.,1.,0.),puddle*.85));
      float wf=0.04+0.96*pow(1.-max(dot(pn,V),0.),4.0);
      vec3 sRefl=waterSkyReflect(reflect(-V,pn),sStorm,sDusk,clock);
      float reflAmt=max(wetness*(surface==1?.36:surface==3?.18:.24),puddle*.82);
      lit=mix(lit,lit+sRefl*wf*reflAmt,1.-puddle*.45);
      if(puddle>.02)lit=mix(lit,sRefl*(.78+.22*wf),puddle*clamp(.28+wf*.68,0.,.82));
    }
  }
  // Directional canopy self-shadowing & view-dependent backlit foliage translucency
  if(surface==3){
    float crownSun=smoothstep(.20,.86,leafVal+dot(n,sun)*.22);
    float sss=pow(clamp(dot(-V,sun),0.,1.),2.8)*(.35+.65*smoothstep(.25,.95,uv.y));
    vec3 sssCol=mix(vec3(.20,.30,.05),vec3(.48,.36,.09),sDusk*.88);
    lit*=mix(.78,1.08,crownSun);
    lit+=sssCol*sss*(.48+.52*materialSun);
  }
  // Warm amber lantern / window glow in the dark storm & golden dusk
  float lantern=max(sStorm,sDusk)*smoothstep(.05,.35,epoch);
  if(lantern>.02&&(surface==2||surface==5)){
    float win=step(.18,uv.y)*step(uv.y,.52)*step(.32,fract(abs(n.x>n.z?uv.z:uv.x)*3.5));
    float flick=.82+.18*sin(seed*43.1+clock*3.2);
    lit+=vec3(.92,.48,.16)*win*lantern*flick*.65*step(.52,seed);
  }
  if(surface!=12&&surface!=15&&surface!=11&&surface!=13)lit*=mix(.82,1.,smoothstep(0.,1.7,world.y));
  lit*=.91+.14*noise(p*.037);
  lit=mix(vec3(dot(lit,vec3(.24,.67,.09))),lit,1.06);
  lit=mix(lit,sunlightPatchState(lit,p,sStorm,clock),.56+.44*wide);
  lit=airlightState(lit,world,wide,sStorm,sDusk)+vec3(.010,.010,.008);
  lit=gradeState(lit,sStorm,sDusk);
  lit=agxFromSrgb(lit,.96);
  lit*=mix(vec3(1.),vec3(.79,.815,.86),night);
  pixel=vec4(lit*alpha,alpha);
}`;
const sky=`#version 300 es
precision highp float;
out vec4 pixel;
uniform float horizon,night,stormAmt,duskAmt,clock,reveal;
uniform vec2 viewport;
${grain}
${weather}
${daylight}
${agxCode}
${atmosphere}
void main(){
  vec2 st=gl_FragCoord.xy/viewport;
  float h=clamp((st.y-1.+horizon)/max(.1,horizon),0.,1.);
  vec3 c=heavensState(st,horizon,stormAmt,duskAmt,clock);
  float alpha=smoothstep(.47,.98,reveal);

  c=gradeState(c,stormAmt,duskAmt)+vec3(.12,.068,.018)*duskAmt*exp(-3.*h);
  c=agxFromSrgb(c,.96);
  pixel=vec4(c*mix(vec3(1.),vec3(.79,.815,.86),night)*alpha,alpha);
}`;

const shadowVertex=`#version 300 es
precision highp float;
${groundMotion}
in vec3 pos,normal,colour,centre,size,tint,params;
in float material;
uniform mat4 view;
uniform float clock,extent,epoch,dynasty,stormAmt;
void main(){
  float c=cos(params.x),s=sin(params.x);
  mat3 rot=mat3(c,0.,-s, 0.,1.,0., s,0.,c);
  float seed=params.z;
  int m=int(material+.5);
  int surface=m==4?int(params.y+.5)+10:m;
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
  vec3 world=rot*(p*size);
  vec3 N=rot*(normal/size);
  float wWei=clamp(1.-abs(dynasty-0.),0.,1.);
  float wTang=clamp(1.-abs(dynasty-1.),0.,1.);
  float wJin=clamp(1.-abs(dynasty-3.),0.,1.);
  float wMing=clamp(1.-abs(dynasty-4.),0.,1.);
  if(m==3){
    float sway=sin(clock*2.8+seed*19.+centre.x*.15)*max(0.,p.y-.25)*size.y*(.018+.075*stormAmt);
    world.x+=sway;
    world.z+=sway*.38*cos(clock*1.9+seed*11.);
  }
  if((m==2||m==5)&&wWei>.01){
    world.xz*=1.+.14*wWei;
    world.y*=1.-.18*wWei;
  }
  if(surface==14&&(wJin>.01||wMing>.01)){
    world.y*=1.+.16*wJin+.14*wMing;
  }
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
  float phase=.04+.25*clamp(length((centre.xz-vec2(-140.,-940.))/vec2(1620.,1320.)),0.,1.)+.055*seed;
  float built=smoothstep(phase,phase+.17,epoch);
  bool isTower=(m==1&&abs(size.x-size.z)<.005&&centre.y>2.5)||(m==4&&params.y==0.&&centre.y>2.0&&abs(size.x-size.z)<.005);
  float weiCore=(1.-smoothstep(180.,310.,abs(centre.x)))*smoothstep(-580.,-420.,centre.z)*(1.-smoothstep(-10.,45.,centre.z));
  float tangCore=(1.-smoothstep(420.,560.,abs(centre.x)))*smoothstep(-1020.,-860.,centre.z)*(1.-smoothstep(12.,76.,centre.z));
  float dynScale=1.;
  if(wWei>.001)dynScale=mix(dynScale,isTower?0.:weiCore,wWei);
  if(wWei>.001&&params.y==1.)dynScale*=1.-wWei;
  if(wTang>.001)dynScale=mix(dynScale,tangCore,wTang);
  if(params.y>=20.&&params.y<30.&&dynasty<1.85){
    dynScale*=smoothstep(1.35,1.85,dynasty);
  }
  if(m!=3&&m!=9&&surface!=15&&surface!=12){
    built*=dynScale;
    world.y=world.y*built-(1.-built)*4.;
    anchor.y*=built;
  }
  world+=anchor;
  if(abs(params.y)==1. && m!=9 && centre.y>.099){
    world.y+=silt(world.xz)-3.*smoothstep(.02,.14,tide)*(1.-smoothstep(.85,.98,tide));
  }
  if(max(abs(world.x)/16.,abs(world.z)/9.5)>extent){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  gl_Position=view*vec4(world,1.);
}`;

export function createWards(gl:WebGL2RenderingContext){
  const binding=['pos','normal','colour','material','centre','size','tint','params'];
  const day=program(gl,vertex,fragment,binding),shadow=program(gl,shadowVertex,`#version 300 es
  precision highp float;
  void main(){}`,binding);
  const air=program(gl,`#version 300 es
  void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,1.,1.);}`,sky);
  const water=program(gl,floodVertex,floodFragment,['point']);
  for(const pr of [day,air,water]){gl.useProgram(pr.p);if(pr.u.hiNoise)gl.uniform1i(pr.u.hiNoise,15);}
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
    const visibleCells:{w:number;lots:number[]}[]=[];
    for(const cell of groups.values()){
      const {x,z,radius}=cell;
      const w=x*view[3]+z*view[11]+view[15];
      if(abs(x*view[0]+z*view[8]+view[12])>w+radius*(sx+reach)||
        abs(x*view[1]+z*view[9]+view[13])>w+radius*(sy+reach)||
        abs(x)>extent*16+radius||abs(z)>extent*9.5+radius)continue;
      visibleCells.push({w,lots:cell.lots});
    }
    visibleCells.sort((a,b)=>a.w-b.w);
    for(const cell of visibleCells){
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
        const minAcross=wide>.15?.72:.52;
        if(across<minAcross || (role===0&&shape==='block'&&across<(wide>.15?1.15:1.08)))continue;
      }
      // Radius in CSS pixels, not world distance. Reserve the timber and
      // canopy clusters for objects whose details can actually resolve.
      if(across<(wide>.15?1.72:1.55) && shape==='tree')continue;
      if(epoch<.03&&shape!=='tree'&&shape!=='field')continue;
      const level=across>136?2:across>(shape==='tree'?34:32)?1:0;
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
  function draw(view:Float32Array,sun:Float32Array,eye:V3,camPos:V3,extent:number,night:boolean,time:number,dynasty:number,stormAmt:number,duskAmt:number,pass:'shadow'|'city'|'life'){
    // Draw opaque floodwater/silt bed FIRST so hardware Early-Z skips shading submerged terrain underneath
    if(pass==='city'&&tide>0&&reveal>.92){
      gl.useProgram(water.p);gl.bindVertexArray(floodVAO);
      gl.uniform1f(water.u.tide,tide);gl.uniform1f(water.u.night,night?1:0);
      gl.uniform1f(water.u.clock,time);gl.uniform3fv(water.u.camPos,camPos);
      gl.uniform1f(water.u.stormAmt,stormAmt);gl.uniform1f(water.u.duskAmt,duskAmt);
      gl.uniformMatrix4fv(water.u.view,false,view);gl.uniformMatrix4fv(water.u.sun,false,sun);gl.uniform1i(water.u.depth,2);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    }
    if(pass==='city')plain(view,sun,camPos,epoch<1?epoch:tide,night,wide,extent,reveal,skyline,epoch,time,stormAmt,duskAmt,dynasty);
    const p=pass==='shadow'?shadow:day;
    gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.view,false,view);gl.uniform1f(p.u.extent,extent);
    gl.uniform1f(p.u.epoch,epoch);gl.uniform1f(p.u.clock,time);gl.uniform1f(p.u.tide,tide);
    gl.uniform1f(p.u.dynasty,dynasty);gl.uniform1f(p.u.stormAmt,stormAmt);gl.uniform1f(p.u.duskAmt,duskAmt);
    if(pass!=='shadow'){
      gl.uniformMatrix4fv(p.u.sun,false,sun);gl.uniform3fv(p.u.eye,eye);gl.uniform3fv(p.u.camPos,camPos);gl.uniform1i(p.u.depth,2);
      gl.uniform1f(p.u.night,night?1:0);gl.uniform1f(p.u.reveal,reveal);gl.uniform1f(p.u.wide,wide);
    }
    if(pass!=='life')gl.enable(gl.CULL_FACE);
    for(const treePass of [false,true]){
      for(const b of buffers){
        if(!b.count||b.active!==(pass==='life')||(b.shape==='tree')!==treePass)continue;
        if(pass==='shadow'&&b.vertices<60&&b.count>350)continue;
        gl.bindVertexArray(b.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,b.vertices,b.count);
      }
    }
    if(pass!=='life')gl.disable(gl.CULL_FACE);
    gl.bindVertexArray(null);
  }
  function skyDome(horizon:number,night:boolean,stormAmt:number,duskAmt:number,time:number,earlyZ=false){
    skyline=horizon;
    gl.useProgram(air.p);gl.bindVertexArray(null);
    if(earlyZ){
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.EQUAL);
      gl.depthMask(false);
    }else{
      gl.disable(gl.DEPTH_TEST);
    }
    gl.uniform1f(air.u.stormAmt,stormAmt);gl.uniform1f(air.u.duskAmt,duskAmt);gl.uniform1f(air.u.clock,time);
    gl.uniform1f(air.u.reveal,reveal);
    gl.uniform1f(air.u.horizon,horizon);gl.uniform1f(air.u.night,night?1:0);
    gl.uniform2f(air.u.viewport,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(earlyZ){
      gl.depthMask(true);
      gl.depthFunc(gl.LESS);
    }else{
      gl.enable(gl.DEPTH_TEST);
    }
  }
  return {prepare,draw,skyDome};
}
