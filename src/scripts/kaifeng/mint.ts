/** A real square bore in a cast bronze coin. Only the instance transforms are
 * exported from Blender; the meshes are shared with the city below.
 * Shaded with full-resolution Cycles PBR maps (oxide.webp + oxide-surface.webp),
 * dual-scale cast micro-grain, vivid mineral verdigris vs satin antique bronze
 * vs anisotropic lathe-brushed rim rings, glazed miniature roof-tile ribs,
 * 2048x2048 16-tap Vogel-disk PCF soft shadows, Blender 5 AgX tone mapping,
 * dramatic chiaroscuro volumetric shaft, and a live rack-focus bore portal. */
import {attributes,camera,program,sunView,unit,cross,type V3} from '../gl';
import type {createLens} from './lens';
import {mesh} from './dongjing';
import {agxCode} from './daylight';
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
uniform sampler2D oxide, oxideSurface;
uniform sampler2DShadow depth;
uniform vec3 eye,sun;
uniform float frame;
out vec4 pixel;

const float PI=3.14159265;
${agxCode}

float ign(vec2 p){
  return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715))));
}

// Replicate the 5 Cycles area softboxes from aperture.py with rich warm/cool separation.
vec3 studioEnv(vec3 r,float rough){
  float sp=mix(56.,3.4,rough*rough);
  // Deep celadon-slate studio envelope (not dead black)
  vec3 base=mix(vec3(.052,.084,.082),vec3(.145,.215,.225),smoothstep(-.4,.7,r.y));
  // 'Sky': cool slate-cyan zenith dome
  vec3 skyDir=normalize(vec3(.50,.60,.62));
  base+=vec3(.48,.78,.88)*pow(max(dot(r,skyDir),0.),mix(5.,1.7,rough))*.70;
  // 'Late sun': crisp champagne-ivory key softbox
  vec3 keyDir=normalize(vec3(-.74,.44,-.50));
  base+=vec3(2.25,1.76,1.14)*pow(max(dot(r,keyDir),0.),sp)*1.05;
  // 'Thin rim': narrow intense amber strip catching the lathe-brushed bevel rings
  vec3 rimDir=normalize(vec3(-.34,.22,.91));
  base+=vec3(2.45,1.52,.72)*pow(max(dot(r,rimDir),0.),sp*1.40)*.94;
  // 'Bounce': warm ivory counter-fill
  vec3 bncDir=normalize(vec3(.18,.68,-.71));
  base+=vec3(.88,.80,.66)*pow(max(dot(r,bncDir),0.),mix(4.2,1.4,rough))*.32;
  // 'From beneath': warm amber bounce rising out of the square bore
  vec3 subDir=normalize(vec3(.0,-.92,.38));
  base+=vec3(.86,.54,.26)*pow(max(dot(r,subDir),0.),2.8)*.34;
  return base;
}

float distributionGGX(float nh,float rough){
  float a=rough*rough;
  float a2=a*a;
  float d=nh*nh*(a2-1.)+1.;
  return a2/max(PI*d*d,1e-4);
}
// Anisotropic GGX lobe for lathe-brushed circumferential metal sheen along the coin rim.
float distributionGGXAniso(vec3 n,vec3 h,vec3 t,vec3 b,float ax,float ay){
  float th=dot(t,h)/ax;
  float bh=dot(b,h)/ay;
  float nh=max(dot(n,h),0.);
  float d=th*th+bh*bh+nh*nh;
  return 1./max(PI*ax*ay*d*d,1e-4);
}
float geometrySchlick(float nv,float rough){
  float r=rough+1.;
  float k=(r*r)/8.;
  return nv/max(nv*(1.-k)+k,1e-4);
}
float burleyDiffuse(float nl,float nv,float lh,float rough){
  float fd90=0.5+2.0*lh*lh*rough;
  return nl*(1.0+(fd90-1.0)*pow(1.0-nl,5.0))*(1.0+(fd90-1.0)*pow(1.0-nv,5.0));
}
vec3 fresnelRough(float cosTheta,vec3 F0,float rough){
  return F0+(max(vec3(1.-rough),F0)-F0)*pow(clamp(1.-cosTheta,0.,1.),5.);
}

void main(){
  vec3 v=normalize(eye-world),n=normalize(N);
  if(dot(n,v)<0.)n=-n;

  bool isSideWall=abs(n.y)<0.55;
  vec2 topUV=clamp(world.xz*.00485+.5,0.002,0.998);
  vec2 sideUV=fract(vec2((abs(n.x)>abs(n.z)?world.z:world.x)*.012,world.y*.065+.5));
  vec2 uv=isSideWall?sideUV:topUV;

  vec3 oxColor=texture(oxide,uv).rgb;
  vec3 oxPbr=texture(oxideSurface,uv).rgb; // R=height, G=roughness, B=metallic
  float fineFade=1.-smoothstep(.003,.022,length(fwidth(uv)));
  float microP=texture(oxideSurface,uv*3.7).r;
  float pbrH=mix(oxPbr.r,oxPbr.r*.70+microP*.30,fineFade);
  float pbrR=clamp(oxPbr.g+(microP-.5)*.16*fineFade,.08,.96);

  vec3 umberBronze=pow(vec3(.62,.40,.20),vec3(2.2));
  vec3 satinBronze=pow(vec3(.80,.56,.28),vec3(2.2));
  vec3 champagneGold=pow(vec3(.96,.74,.40),vec3(2.2));
  // Silvery-turquoise malachite verdigris matching Cycles ref_00_coin.jpg
  vec3 verdigris=pow(vec3(.24,.64,.55),vec3(2.2));
  vec3 paleVerdigris=pow(vec3(.44,.76,.68),vec3(2.2));

  vec3 albedo;
  float rough=.42;
  float metallic=.0;
  float anisoWeight=0.;
  vec3 tangentDir=vec3(1.,0.,0.);

  if(kind<0){
    float radius=length(world.xz);
    float edge=max(abs(world.x),abs(world.z));
    float outerLip=smoothstep(86.2,89.4,radius);
    float innerLip=1.-smoothstep(24.8,28.8,edge);
    float topMask=smoothstep(0.45,0.75,n.y);
    float lip=clamp(outerLip+innerLip,0.,1.);

    // Sculpt the 4 concentric burnished torus moulding rings from aperture.py
    float ringA=exp(-pow((radius-85.3)/.34,2.))*topMask;
    float ringB=exp(-pow((radius-86.7)/.46,2.))*topMask;
    float ringC=exp(-pow((radius-89.85)/.38,2.))*topMask;
    float ringD=exp(-pow((radius-96.0)/.44,2.))*topMask;
    float rings=clamp(ringA*.75+ringB+ringC*.95+ringD,0.,1.);

    float boreRing=exp(-pow((edge-26.2)/.48,2.))*topMask;
    float rimMask=clamp(lip*.88+rings+boreRing,0.,1.);

    // Vivid organic silvery-turquoise patina blooms vs rich coppery-bronze field
    vec3 fieldBase=pow(oxColor,vec3(2.15));
    float greenLead=oxColor.g-oxColor.r*.56;
    float patinaMask=smoothstep(.04,.32,greenLead+.16*(pbrH-.42));
    // Boost patina clusters slightly using oxide green channel + low-freq variation
    float patinaVein=smoothstep(.46,.76,oxColor.g*.72+oxColor.b*.45-oxColor.r*.32);
    patinaMask=clamp(max(patinaMask,patinaVein*.88),0.,1.);

    float copper=smoothstep(.20,.72,oxColor.r-oxColor.b+.14);
    vec3 bronzeField=mix(umberBronze*(.58+.48*pbrH),satinBronze*(.68+.44*pbrH),copper);
    vec3 mineralPatina=mix(verdigris*(.70+.36*pbrH),paleVerdigris,smoothstep(.55,.88,pbrH+oxColor.b*.25));
    vec3 chalkyPatina=mix(fieldBase*.72,mineralPatina,.82);
    vec3 fieldCol=mix(bronzeField,chalkyPatina,patinaMask*.90);

    // Lathe-brushed circumferential sheen along the raised rim
    float brush=sin(radius*4.2)*.5+.5;
    vec3 rimCol=mix(satinBronze*(.76+.22*pbrH+.08*brush),champagneGold,clamp(rings*.90+boreRing*.80,0.,1.));
    albedo=mix(fieldCol,rimCol,rimMask);

    vec2 rDir=radius>.01?world.xz/radius:vec2(1.,0.);
    tangentDir=normalize(vec3(-rDir.y,0.,rDir.x));

    if(isSideWall){
      bool innerWall=edge<40.;
      float wallAO=innerWall?mix(.28,1.,smoothstep(-3.6,5.2,world.y)):mix(.58,1.,smoothstep(-4.,6.5,world.y));
      albedo=mix(umberBronze*.86,pow(oxColor,vec3(2.2))*.68,innerWall?.24:.52)*wallAO;
      metallic=innerWall?.86:.78;
      rough=innerWall?.26:.36;
      float stria=texture(oxideSurface,vec2(sideUV.x*1.8,sideUV.y*.4)).r;
      albedo*=.86+.26*stria;
      if(!innerWall)albedo+=satinBronze*.10*(1.-smoothstep(-6.,2.,world.y));
    }else{
      float fieldMetallic=mix(mix(.86,.66,pbrR),.06,patinaMask*.94);
      float fieldRough=mix(mix(.28,.40,pbrR),.76,patinaMask*.94);
      metallic=mix(fieldMetallic,mix(.89,.95,clamp(rings+boreRing*.6,0.,1.)),rimMask);
      rough=clamp(mix(fieldRough,mix(.22,.15,clamp(rings+boreRing*.6,0.,1.))+(brush-.5)*.025,rimMask),.14,.80);
      anisoWeight=outerLip*topMask*.85;

      float stepAO=.58+.42*smoothstep(0.,2.6,min(abs(radius-86.5),abs(edge-26.6)));
      albedo*=stepAO*mix(.46,1.,smoothstep(-3.5,4.8,world.y));

      float e=.0015;
      float hL=texture(oxideSurface,uv-vec2(e,0.)).r;
      float hR=texture(oxideSurface,uv+vec2(e,0.)).r;
      float hD=texture(oxideSurface,uv-vec2(0.,e)).r;
      float hU=texture(oxideSurface,uv+vec2(0.,e)).r;
      float bumpAmp=(1.15+.42*patinaMask)*(1.-.88*rimMask);
      vec3 bump=vec3((hL-hR)*bumpAmp,0.,(hD-hU)*bumpAmp);

      float ringSlope=
        ((radius-85.3)/.12)*ringA*.40+
        ((radius-86.7)/.21)*ringB*.54+
        ((radius-89.85)/.15)*ringC*.48+
        ((radius-96.0)/.19)*ringD*.56;
      float roll=sin(PI*clamp((radius-88.)/11.,0.,1.)-PI*.5)*.24*step(88.,radius);
      n=normalize(n+vec3(rDir.x,0.,rDir.y)*(clamp(ringSlope,-.48,.48)+roll)+bump);
    }
  }else if(kind==1){
    // Glazed malachite celadon roofs with fine tile-rib micro-normal shading
    float tileFreq=abs(n.x)>abs(n.z)?world.z*3.6:world.x*3.6;
    float ribFade=1.-smoothstep(.35,1.25,fwidth(tileFreq));
    float rib=sin(tileFreq*PI)*ribFade;
    albedo=pow(vec3(.13,.40,.35),vec3(2.2))*(.84+.24*pbrH+.08*rib);
    metallic=.18;rough=.34;
    vec3 ribAxis=abs(n.x)>abs(n.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);
    n=normalize(n+ribAxis*rib*.16);
  }else if(kind==2){
    float tileFreq=abs(n.x)>abs(n.z)?world.z*3.6:world.x*3.6;
    float ribFade=1.-smoothstep(.35,1.25,fwidth(tileFreq));
    float rib=sin(tileFreq*PI)*ribFade;
    albedo=pow(vec3(.085,.22,.21),vec3(2.2))*(.84+.24*pbrH+.07*rib);
    metallic=.24;rough=.40;
    vec3 ribAxis=abs(n.x)>abs(n.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);
    n=normalize(n+ribAxis*rib*.14);
  }else if(kind==3){
    albedo=pow(vec3(.42,.26,.15),vec3(2.2))*(.82+.28*pbrH);
    metallic=.20;rough=.58;
  }else if(kind==4){
    albedo=pow(vec3(.86,.64,.30),vec3(2.2))*(.88+.22*pbrH);
    metallic=.90;rough=.20;
  }else{
    albedo=satinBronze*(.80+.28*pbrH);
    metallic=.84;rough=.30;
  }

  // Deep grounded contact AO where miniature halls meet the coin surface
  if(kind>=0){
    float seat=pow(smoothstep(4.18,7.1,world.y),1.45);
    albedo*=mix(.38,1.,seat);
  }

  // 8-tap IGN-rotated Vogel-disk PCF shadow for creamy penumbras at half the texture cost
  float nl=max(dot(n,sun),0.);
  float nv=max(dot(n,v),.001);
  float bias=.00048+.0013*(1.-nl);
  vec3 at=q-vec3(0.,0.,bias);
  float texel=1.75/float(textureSize(depth,0).x);
  float phi=ign(gl_FragCoord.xy)*6.283185;
  float shade=0.;
  for(int i=0;i<8;i++){
    float r=sqrt((float(i)+.5)/8.)*texel;
    float a=float(i)*2.399963+phi;
    shade+=texture(depth,at+vec3(cos(a)*r,sin(a)*r,0.));
  }
  shade*=.125;

  // Cook-Torrance GGX direct light with optional anisotropic brushed sheen on the rim
  vec3 h=normalize(sun+v);
  float nh=max(dot(n,h),0.);
  float hv=max(dot(h,v),0.);
  vec3 F0=mix(vec3(.04),albedo,metallic);
  vec3 F=fresnelRough(hv,F0,rough);
  float D=distributionGGX(nh,rough);
  if(anisoWeight>0.01){
    vec3 tVec=normalize(tangentDir-n*dot(tangentDir,n));
    vec3 bVec=cross(n,tVec);
    float aBase=rough*rough;
    float Daniso=distributionGGXAniso(n,h,tVec,bVec,max(.04,aBase*2.4),max(.03,aBase*.55));
    D=mix(D,Daniso,anisoWeight);
  }
  float G=geometrySchlick(nl,rough)*geometrySchlick(nv,rough);
  vec3 specDirect=(D*G*F)/max(4.*nl*nv,1e-4);
  vec3 kD=(vec3(1.)-F)*(1.-metallic);
  float nlBurley=burleyDiffuse(nl,nv,hv,rough);
  vec3 direct=(kD*albedo/PI*nlBurley+specDirect*nl)*vec3(3.25,2.38,1.46)*(.03+.97*shade);

  // Cool celadon-slate shadow fill
  vec3 fillDir=normalize(vec3(.56,.58,.59));
  float nFill=max(dot(n,fillDir),0.);
  vec3 fill=(kD*albedo/PI)*vec3(.22,.36,.42)*nFill;

  // Crisp grazing rim backlight catching lathe-brushed rim & square bore bevels
  float rimFactor=pow(1.-nv,3.6)*smoothstep(-.15,.65,n.y);
  vec3 edgeRim=mix(vec3(.28,.44,.46),champagneGold*.98,metallic)*rimFactor*.38;

  // Analytical 5-softbox studio IBL (2-lobe fast path for matte miniature walls/roofs)
  vec3 r=reflect(-v,n);
  vec3 Fenv=fresnelRough(nv,F0,rough);
  vec3 envSpec;
  if(kind>=1&&kind<=3){
    vec3 skyFill=mix(vec3(.052,.084,.082),vec3(.24,.36,.40),smoothstep(-.4,.7,r.y));
    envSpec=skyFill*Fenv*(1.-rough*.22);
  }else{
    envSpec=studioEnv(r,rough)*Fenv*(1.-rough*.22);
  }
  vec3 envDiff=(vec3(1.)-Fenv)*(1.-metallic)*albedo*mix(vec3(.048,.075,.072),vec3(.16,.22,.23),.5+.5*n.y);

  // Warm amber bounce rising inside the square bore
  float inBore=(1.-smoothstep(-4.,6.2,world.y))*float(kind<0)*(1.-smoothstep(24.,32.,max(abs(world.x),abs(world.z))));
  vec3 boreBounce=vec3(.34,.18,.062)*inBore*(.72+.28*smoothstep(100.,210.,frame));

  vec3 lit=(direct+fill+edgeRim+envSpec+envDiff+boreBounce)*mix(.74,1.,smoothstep(-4.8,6.5,world.y));
  // Single Blender 5 AgX pass calibrated for luminous gilded bevels & deep antique bronze shadows
  vec3 mapped=agx(lit*1.36);
  pixel=vec4(mapped,1.);
}`;

const empty=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D portalTex;
uniform vec3 eye,up,right,dir;
uniform vec2 aim,ratio;
uniform float frame;
out vec4 pixel;
void main(){
  vec2 st=(uv-aim)*ratio;
  vec3 ray=-dir+right*st.x+up*st.y;
  vec3 p=eye-ray*(eye.y/ray.y);

  // Live Song floodplain visible directly inside the square bore, with smooth
  // rack-focus depth blur and warm golden depth haze clearing as we dive in.
  if(max(abs(p.x),abs(p.z))<22.&&ray.y<0.){
    float blur=(1.-smoothstep(105.,225.,frame))*.016;
    vec3 col=texture(portalTex,uv).rgb;
    if(blur>.0005){
      vec3 acc=col*1.4;
      float wSum=1.4;
      for(int i=0;i<8;i++){
        float a=float(i)*.785398;
        vec2 off=vec2(cos(a),sin(a))*blur;
        acc+=texture(portalTex,clamp(uv+off,0.002,0.998)).rgb;
        wSum+=1.;
      }
      col=acc/wSum;
    }
    float veil=(1.-smoothstep(110.,225.,frame))*.42;
    float grad=clamp((p.z+22.)/44.,0.,1.);
    vec3 warmHaze=mix(vec3(.50,.37,.22),vec3(.78,.60,.36),grad);
    pixel=vec4(mix(col,warmHaze,veil),1.);
    return;
  }

  // Deep celadon-slate chiaroscuro studio backdrop with sculpted volumetric beam
  float d=length((uv-vec2(.54,.46))*vec2(.92,1.15));
  vec3 sky=mix(vec3(.078,.122,.118),vec3(.028,.052,.054),smoothstep(0.,.86,d));

  // Sculpted warm golden diagonal spotlight shaft from upper-right
  float shaftCoord=(uv.x*.76+uv.y*.44-.67)+frame*.00035;
  float shaft=exp(-9.5*shaftCoord*shaftCoord)*smoothstep(0.,0.92,uv.x+.18)*smoothstep(0.,0.85,uv.y+.12);
  sky+=vec3(.135,.110,.068)*shaft;

  // Soft warm ambient halo behind the coin silhouette
  vec2 coinCenter=vec2(.69,.48);
  sky+=vec3(.125,.102,.068)*exp(-4.0*dot(uv-coinCenter,uv-coinCenter));

  // Subtle grounding shadow beneath the lower rim + gentle cinema edge vignette
  vec2 under=(uv-vec2(.69,.18))*vec2(1.4,3.8);
  sky*=1.-.28*exp(-dot(under,under));
  vec2 vig=uv-.5;
  sky*=1.-.18*dot(vig,vig);

  // Fine drifting dust motes catching light inside the volumetric shaft
  float t=frame*.0014;
  vec2 g1=uv*vec2(26.,15.)+vec2(t*1.1,-t*.55);
  vec2 c1=floor(g1),f1=fract(g1)-.5;
  float h1=fract(sin(dot(c1,vec2(12.9898,78.233)))*43758.5453);
  vec2 o1=vec2(fract(h1*17.1)-.5,fract(h1*31.7)-.5)*.58;
  float mote1=smoothstep(.085,.012,length(f1-o1))*smoothstep(.76,.97,h1);

  vec2 g2=uv*vec2(48.,27.)+vec2(-t*.7,-t*.85);
  vec2 c2=floor(g2),f2=fract(g2)-.5;
  float h2=fract(sin(dot(c2,vec2(41.231,19.873)))*29384.21);
  vec2 o2=vec2(fract(h2*23.3)-.5,fract(h2*11.9)-.5)*.62;
  float mote2=smoothstep(.065,.010,length(f2-o2))*smoothstep(.82,.98,h2);

  float shaftLit=.34+1.05*shaft;
  sky+=vec3(.78,.68,.50)*(mote1*.30+mote2*.20)*shaftLit;
  pixel=vec4(sky,1.);
}`;

const keys=[
  [0,320,-36,36,4,8,.685,.48],
  [64,198,-14,22,26,10,.55,.49],
  [118,98,12,15,38,9,.49,.54],
  [172,110,26,38,20,6,.49,.61],
  [222,88,8,74,1,1,.5,.51],
  [259,56,0,88,0,0,.5,.5],
  [302,8,0,89.98,0,0,.5,.5],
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
  const img=new Image();img.src='/kaifeng/oxide.webp';
  const surf=new Image();surf.src='/kaifeng/oxide-surface.webp';
  const [buf]=await Promise.all([
    fetch('/kaifeng/casting.bin').then(r=>{if(!r.ok)throw Error('Missing casting');return r.arrayBuffer();}),
    img.decode(),
    surf.decode(),
  ]);
  return {records:new Int16Array(buf),img,surf};
}

export function mint(
  gl:WebGL2RenderingContext,
  models:Model[],
  data:Awaited<ReturnType<typeof castingData>>,
  lensPass:ReturnType<typeof createLens>,
  portalTex:WebGLTexture,
  lowPower=false,
){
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
  const dim=1024;
  const depth=gl.createTexture(),fb=gl.createFramebuffer(),oxide=gl.createTexture(),oxideSurf=gl.createTexture();
  const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  const maxAniso=aniso?Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1;
  function upload(unitIndex:number,tex:WebGLTexture,img:HTMLImageElement){
    gl.activeTexture(gl.TEXTURE0+unitIndex);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
    if(aniso&&maxAniso>1)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,maxAniso);
  }
  upload(7,oxide,data.img);
  upload(9,oxideSurf,data.surf);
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
  let lastShadowT=-999;
  return (frame:number,moving=false)=>{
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
    const sun=unit([-1.0,.54,.28-frame*.003]),light=sunView(sun,[-102,-10,-102],[102,34,102]);
    gl.enable(gl.DEPTH_TEST);
    if(Math.abs(t-lastShadowT)>=1.2||(!moving&&t!==lastShadowT)){
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,dim,dim);
      gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(sunPass.p);
      gl.uniformMatrix4fv(sunPass.u.view,false,light);gl.uniform1f(sunPass.u.frame,t);paint();
      lastShadowT=t;
    }
    const fast=lowPower||moving;
    lensPass.capture(W,H,fast);
    gl.viewport(0,0,W,H);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);gl.useProgram(air.p);
    gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,portalTex);
    gl.uniform1i(air.u.portalTex,12);
    gl.uniform3fv(air.u.eye,eye);gl.uniform3fv(air.u.dir,dir);gl.uniform3fv(air.u.right,right);gl.uniform3fv(air.u.up,up);
    gl.uniform2f(air.u.aim,x,1-yScreen);gl.uniform2f(air.u.ratio,lens,lens/aspect);gl.uniform1f(air.u.frame,frame);
    gl.drawArrays(gl.TRIANGLES,0,3);gl.enable(gl.DEPTH_TEST);
    gl.useProgram(metal.p);gl.uniformMatrix4fv(metal.u.view,false,m);gl.uniformMatrix4fv(metal.u.light,false,light);
    gl.uniform3fv(metal.u.eye,eye);gl.uniform3fv(metal.u.sun,sun);gl.uniform1f(metal.u.frame,t);
    gl.uniform1i(metal.u.depth,8);gl.uniform1i(metal.u.oxide,7);gl.uniform1i(metal.u.oxideSurface,9);
    paint();gl.bindVertexArray(null);
    const halation=0.22*(1-Math.min(1,Math.max(0,(frame-184)/66)));
    lensPass.resolve(.86,null,span/.6,halation,0,0,frame/60,0.30,0,fast);
  };
}
