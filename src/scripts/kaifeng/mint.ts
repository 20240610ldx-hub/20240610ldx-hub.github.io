/** A real square bore in a cast bronze coin. Only the instance transforms are
 * exported from Blender; the meshes are shared with the city below.
 * Shaded with full-resolution Cycles PBR maps (oxide.webp + oxide-surface.webp),
 * dual-scale cast micro-grain, matte verdigris vs satin antique bronze vs
 * lathe-brushed bevel rings, dramatic raking chiaroscuro lighting, 5 studio
 * softboxes IBL, 2048x2048 9-tap Vogel-disk PCF shadows, ACES Filmic tone
 * mapping, and a live rack-focus portal inside the square bore. */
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
uniform sampler2D oxide, oxideSurface;
uniform sampler2DShadow depth;
uniform vec3 eye,sun;
uniform float frame;
out vec4 pixel;

const float PI=3.14159265;

float ign(vec2 p){
  return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715))));
}

// Replicate the 5 Cycles area softboxes from aperture.py with strong warm/cool
// chiaroscuro separation so bronze never reads like uniform yellow plastic.
vec3 studioEnv(vec3 r,float rough){
  float sp=mix(48.,3.2,rough*rough);
  // Rich celadon-slate studio envelope (not dead black)
  vec3 base=mix(vec3(.048,.076,.074),vec3(.135,.198,.208),smoothstep(-.4,.7,r.y));
  // 'Sky': broad cool slate-cyan zenith dome
  vec3 skyDir=normalize(vec3(.50,.60,.62));
  base+=vec3(.42,.68,.76)*pow(max(dot(r,skyDir),0.),mix(5.,1.7,rough))*.64;
  // 'Late sun': crisp champagne-ivory key softbox
  vec3 keyDir=normalize(vec3(-.74,.44,-.50));
  base+=vec3(1.95,1.56,1.05)*pow(max(dot(r,keyDir),0.),sp)*.95;
  // 'Thin rim': narrow intense golden strip catching the bevel rings
  vec3 rimDir=normalize(vec3(-.34,.22,.91));
  base+=vec3(2.10,1.38,.66)*pow(max(dot(r,rimDir),0.),sp*1.35)*.86;
  // 'Bounce': restrained warm ivory counter-fill
  vec3 bncDir=normalize(vec3(.18,.68,-.71));
  base+=vec3(.82,.74,.62)*pow(max(dot(r,bncDir),0.),mix(4.2,1.4,rough))*.30;
  // 'From beneath': warm amber bounce rising out of the bore
  vec3 subDir=normalize(vec3(.0,-.92,.38));
  base+=vec3(.76,.48,.24)*pow(max(dot(r,subDir),0.),2.8)*.30;
  return base;
}

float distributionGGX(float nh,float rough){
  float a=rough*rough;
  float a2=a*a;
  float d=nh*nh*(a2-1.)+1.;
  return a2/max(PI*d*d,1e-4);
}
float geometrySchlick(float nv,float rough){
  float r=rough+1.;
  float k=(r*r)/8.;
  return nv/max(nv*(1.-k)+k,1e-4);
}
vec3 fresnelRough(float cosTheta,vec3 F0,float rough){
  return F0+(max(vec3(1.-rough),F0)-F0)*pow(clamp(1.-cosTheta,0.,1.),5.);
}
vec3 filmic(vec3 x){
  return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.);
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
  // Dual-scale micro-grain attenuated by footprint so close-ups feel cast while far views never shimmer
  float fineFade=1.-smoothstep(.003,.022,length(fwidth(uv)));
  float microP=texture(oxideSurface,uv*3.7).r;
  float pbrH=mix(oxPbr.r,oxPbr.r*.72+microP*.28,fineFade);
  float pbrR=clamp(oxPbr.g+(microP-.5)*.14*fineFade,.08,.96);
  float pbrM=oxPbr.b;

  // Restrained museum-grade antique bronze / champagne-gold / mineral verdigris palette
  vec3 umberBronze=pow(vec3(.64,.43,.22),vec3(2.2));
  vec3 satinBronze=pow(vec3(.78,.56,.30),vec3(2.2));
  vec3 champagneGold=pow(vec3(.92,.72,.38),vec3(2.2));
  vec3 verdigris=pow(vec3(.19,.45,.40),vec3(2.2));

  vec3 albedo;
  float rough=.42;
  float metallic=.0;

  if(kind<0){
    float radius=length(world.xz);
    float edge=max(abs(world.x),abs(world.z));
    float outerLip=smoothstep(86.2,89.4,radius);
    float innerLip=1.-smoothstep(24.8,28.8,edge);
    float topMask=smoothstep(0.45,0.75,n.y);
    float lip=clamp(outerLip+innerLip,0.,1.);

    // Sculpt the 4 concentric burnished torus moulding rings from aperture.py:
    // r = 85.3, 86.7, 89.85, 96.0
    float ringA=exp(-pow((radius-85.3)/.34,2.))*topMask;
    float ringB=exp(-pow((radius-86.7)/.46,2.))*topMask;
    float ringC=exp(-pow((radius-89.85)/.38,2.))*topMask;
    float ringD=exp(-pow((radius-96.0)/.44,2.))*topMask;
    float rings=clamp(ringA*.75+ringB+ringC*.95+ringD,0.,1.);

    float boreRing=exp(-pow((edge-26.2)/.48,2.))*topMask;
    float rimMask=clamp(lip*.88+rings+boreRing,0.,1.);

    // Strong contrast: chalky matte verdigris vs satin antique bronze field vs burnished bevel
    vec3 fieldBase=pow(oxColor,vec3(2.15));
    float patinaMask=smoothstep(.42,.74,oxColor.g-oxColor.r*.76+.20*pbrH);
    vec3 bronzeField=mix(umberBronze*(.62+.46*pbrH),satinBronze*(.66+.42*pbrH),smoothstep(.25,.78,oxColor.r-oxColor.b+.12));
    vec3 chalkyPatina=mix(fieldBase*.76,verdigris*(.74+.36*pbrH),.68);
    vec3 fieldCol=mix(bronzeField,chalkyPatina,patinaMask*.86);

    // Subtle lathe-brushed circumferential sheen along the raised outer rim
    float brush=sin(radius*3.8)*.5+.5;
    vec3 rimCol=mix(satinBronze*(.76+.22*pbrH+.06*brush),champagneGold,clamp(rings*.88+boreRing*.78,0.,1.));
    albedo=mix(fieldCol,rimCol,rimMask);

    if(isSideWall){
      bool innerWall=edge<40.;
      float wallAO=innerWall?mix(.28,1.,smoothstep(-3.6,5.2,world.y)):mix(.58,1.,smoothstep(-4.,6.5,world.y));
      albedo=mix(umberBronze*.86,pow(oxColor,vec3(2.2))*.68,innerWall?.24:.52)*wallAO;
      metallic=innerWall?.84:.76;
      rough=innerWall?.28:.38;
      float stria=texture(oxideSurface,vec2(sideUV.x*1.8,sideUV.y*.4)).r;
      albedo*=.86+.26*stria;
      // Gentle lower bounce on outer vertical wall so it never drops to a dead dark band
      if(!innerWall)albedo+=satinBronze*.08*(1.-smoothstep(-6.,2.,world.y));
    }else{
      // Crisp physical separation: matte mineral patina (m=0.08, r=0.72)
      // vs satin cast bronze (m=0.85, r=0.30..0.40)
      // vs lathe-brushed rim ridges (m=0.94, r=0.16..0.24)
      float fieldMetallic=mix(mix(.85,.66,pbrR),.08,patinaMask*.92);
      float fieldRough=mix(mix(.30,.42,pbrR),.72,patinaMask*.92);
      metallic=mix(fieldMetallic,mix(.88,.94,clamp(rings+boreRing*.6,0.,1.)),rimMask);
      rough=clamp(mix(fieldRough,mix(.24,.16,clamp(rings+boreRing*.6,0.,1.))+(brush-.5)*.025,rimMask),.15,.78);

      // Strong dark cavity AO where steps and bore lips meet the recessed field
      float stepAO=.60+.40*smoothstep(0.,2.6,min(abs(radius-86.5),abs(edge-26.6)));
      albedo*=stepAO*mix(.48,1.,smoothstep(-3.5,4.8,world.y));

      // Mipmapped central-difference bump with 88% attenuation on raised rim
      float e=.0015;
      float hL=texture(oxideSurface,uv-vec2(e,0.)).r;
      float hR=texture(oxideSurface,uv+vec2(e,0.)).r;
      float hD=texture(oxideSurface,uv-vec2(0.,e)).r;
      float hU=texture(oxideSurface,uv+vec2(0.,e)).r;
      float bumpAmp=(1.10+.35*patinaMask)*(1.-.88*rimMask);
      vec3 bump=vec3((hL-hR)*bumpAmp,0.,(hD-hU)*bumpAmp);

      vec2 rDir=radius>.01?world.xz/radius:vec2(1.,0.);
      float ringSlope=
        ((radius-85.3)/.12)*ringA*.38+
        ((radius-86.7)/.21)*ringB*.52+
        ((radius-89.85)/.15)*ringC*.46+
        ((radius-96.0)/.19)*ringD*.54;
      float roll=sin(PI*clamp((radius-88.)/11.,0.,1.)-PI*.5)*.22*step(88.,radius);
      n=normalize(n+vec3(rDir.x,0.,rDir.y)*(clamp(ringSlope,-.45,.45)+roll)+bump);
    }
  }else if(kind==1){
    // Mineral oxidized celadon glazed roofs (matte-satin, not toy plastic)
    albedo=pow(vec3(.14,.36,.32),vec3(2.2))*(.84+.26*pbrH);
    metallic=.14;rough=.38;
  }else if(kind==2){
    // Deep slate-verdigris roofs
    albedo=pow(vec3(.09,.20,.20),vec3(2.2))*(.84+.26*pbrH);
    metallic=.20;rough=.44;
  }else if(kind==3){
    // Dark roasted bronze walls & timber
    albedo=pow(vec3(.41,.26,.15),vec3(2.2))*(.82+.28*pbrH);
    metallic=.18;rough=.60;
  }else if(kind==4){
    // Restrained champagne-gilt palace eaves
    albedo=pow(vec3(.78,.60,.30),vec3(2.2))*(.88+.22*pbrH);
    metallic=.86;rough=.24;
  }else{
    albedo=satinBronze*(.80+.28*pbrH);
    metallic=.82;rough=.32;
  }

  // Strong grounded contact AO where miniature buildings seat onto the coin face
  if(kind>=0){
    float seat=pow(smoothstep(4.18,6.9,world.y),1.35);
    albedo*=mix(.42,1.,seat);
  }

  // 2048x2048 9-tap Vogel-disk PCF shadow with IGN rotation
  float nl=max(dot(n,sun),0.);
  float nv=max(dot(n,v),.001);
  float bias=.00050+.0013*(1.-nl);
  vec3 at=q-vec3(0.,0.,bias);
  float texel=1.5/float(textureSize(depth,0).x);
  float phi=ign(gl_FragCoord.xy)*6.283185;
  float shade=0.;
  for(int i=0;i<9;i++){
    float r=sqrt((float(i)+.5)/9.)*texel;
    float a=float(i)*2.399963+phi;
    shade+=texture(depth,at+vec3(cos(a)*r,sin(a)*r,0.));
  }
  shade/=9.;

  // Dramatic raking Cook-Torrance GGX key light with deep shadow contrast
  vec3 h=normalize(sun+v);
  float nh=max(dot(n,h),0.);
  float hv=max(dot(h,v),0.);
  vec3 F0=mix(vec3(.04),albedo,metallic);
  vec3 F=fresnelRough(hv,F0,rough);
  float D=distributionGGX(nh,rough);
  float G=geometrySchlick(nl,rough)*geometrySchlick(nv,rough);
  vec3 specDirect=(D*G*F)/max(4.*nl*nv,1e-4);
  vec3 kD=(vec3(1.)-F)*(1.-metallic);
  vec3 direct=(kD*albedo/PI+specDirect)*vec3(2.75,2.02,1.24)*nl*(.04+.96*shade);

  // Cool celadon-slate shadow fill from opposite quadrant
  vec3 fillDir=normalize(vec3(.56,.58,.59));
  float nFill=max(dot(n,fillDir),0.);
  vec3 fill=(kD*albedo/PI)*vec3(.22,.36,.42)*nFill;

  // Crisp grazing rim backlight to separate silhouettes cleanly
  float rimFactor=pow(1.-nv,4.)*smoothstep(-.15,.65,n.y);
  vec3 edgeRim=mix(vec3(.26,.38,.40),champagneGold*.85,metallic)*rimFactor*.28;

  // Analytical 5-softbox studio IBL reflection
  vec3 r=reflect(-v,n);
  vec3 Fenv=fresnelRough(nv,F0,rough);
  vec3 envSpec=studioEnv(r,rough)*Fenv*(1.-rough*.28);
  vec3 envDiff=(vec3(1.)-Fenv)*(1.-metallic)*albedo*mix(vec3(.065,.10,.098),vec3(.21,.27,.28),.5+.5*n.y);

  // Warm amber bounce rising inside the square bore ('From beneath')
  float inBore=(1.-smoothstep(-4.,6.2,world.y))*float(kind<0)*(1.-smoothstep(24.,32.,max(abs(world.x),abs(world.z))));
  vec3 boreBounce=vec3(.24,.12,.04)*inBore*(.65+.35*smoothstep(100.,210.,frame));

  vec3 lit=(direct+fill+edgeRim+envSpec+envDiff+boreBounce)*mix(.76,1.,smoothstep(-4.8,6.5,world.y));
  vec3 mapped=pow(filmic(lit*1.06),vec3(1./2.2));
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

  // Atmospheric celadon-slate chiaroscuro backdrop (never pitch-black)
  float d=length((uv-vec2(.54,.46))*vec2(.92,1.15));
  vec3 sky=mix(vec3(.114,.180,.176),vec3(.055,.098,.098),smoothstep(0.,.86,d));

  // Dramatic warm golden volumetric light shaft angling from upper-right
  float shaftCoord=(uv.x*.78+uv.y*.42-.68)+frame*.00035;
  float shaft=exp(-11.*shaftCoord*shaftCoord)*smoothstep(0.,0.95,uv.x+.15)*smoothstep(0.,0.85,uv.y+.1);
  sky+=vec3(.12,.105,.072)*shaft;

  // Soft warm ambient halo behind the coin silhouette
  vec2 coinCenter=vec2(.69,.48);
  sky+=vec3(.11,.092,.062)*exp(-4.2*dot(uv-coinCenter,uv-coinCenter));

  // Subtle soft grounding shadow halo beneath the coin's lower rim
  vec2 under=(uv-vec2(.69,.18))*vec2(1.4,3.8);
  sky*=1.-.26*exp(-dot(under,under));

  // Fine drifting dust motes illuminated predominantly inside the volumetric shaft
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

  float shaftLit=.38+.92*shaft;
  sky+=vec3(.74,.65,.48)*(mote1*.28+mote2*.18)*shaftLit;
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
  const dim=innerWidth<760?1024:2048;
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
    // Dramatic lower-angle raking key sun for long sculptural shadows across bronze
    const sun=unit([-1.0,.56,.28-frame*.003]),light=sunView(sun,[-102,-10,-102],[102,34,102]);
    gl.enable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,dim,dim);
    gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(sunPass.p);
    gl.uniformMatrix4fv(sunPass.u.view,false,light);gl.uniform1f(sunPass.u.frame,t);paint();
    lensPass.capture(W,H);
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
    const halation=0.30*(1-Math.min(1,Math.max(0,(frame-184)/66)));
    lensPass.resolve(.86,null,span/.6,halation);
  };
}
