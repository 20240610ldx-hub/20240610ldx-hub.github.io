/** Shared, world-anchored lighting, Blender 5 AgX tone mapping, and dynamic
 * storm/sunset atmosphere. All passes share sun and cloud coordinates so
 * fields, streets, floodwater, and roofs turn stormy and golden together. */
export const agxCode = `
vec3 agxDefaultContrastApprox(vec3 x){
  vec3 x2 = x * x;
  vec3 x4 = x2 * x2;
  return + 15.5     * x4 * x2
         - 40.14    * x4 * x
         + 31.96    * x4
         - 6.868    * x2 * x
         + 0.4298   * x2
         + 0.1191   * x
         - 0.00232;
}
vec3 agx(vec3 color){
  // Troy Sobotka's AgX inset/outset matrices (Blender 5 / column-major GLSL)
  const mat3 agxInset = mat3(
    0.842479062253094, 0.0423282422610123, 0.0423756549057051,
    0.0784335999999992, 0.878468636469772, 0.0784336,
    0.0792237451477643, 0.0791661274605434, 0.879142973793104
  );
  const mat3 agxOutset = mat3(
    1.19687900512017, -0.0528968517574562, -0.0529716355144438,
    -0.0980208811401368, 1.15190312990417, -0.0980434501171241,
    -0.0990297440797205, -0.0989611768448433, 1.15107367264116
  );
  vec3 c = agxInset * max(color, vec3(0.0));
  c = clamp(log2(max(c, vec3(1e-6))), -12.47393, 4.026069);
  c = (c + 12.47393) / 16.5;
  c = agxDefaultContrastApprox(c);
  c = agxOutset * c;
  // Blender 5 AgX - Medium High Contrast look.
  // Troy Sobotka's agxDefaultContrastApprox already outputs display-encoded sRGB [0,1].
  c = pow(max(c, vec3(0.0)), vec3(1.16));
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(luma), c, 1.12);
  return clamp(c, 0.0, 1.0);
}
vec3 agxFromSrgb(vec3 srgb, float exposure){
  vec3 lin = pow(max(srgb, vec3(0.0)), vec3(2.2)) * exposure;
  return agx(lin);
}
`;

export const daylight=`
float fbm(vec2 p){
  mat2 turn=mat2(1.64,-1.21,1.21,1.64);
  float s=.52*noise(p);
  p=turn*p+3.7;s+=.26*noise(p);
  p=turn*p-5.3;s+=.13*noise(p);
  p=turn*p+15.7;s+=.065*noise(p);
  return s+.032*noise(turn*p);
}
float fbm3(vec2 p){
  mat2 turn=mat2(1.64,-1.21,1.21,1.64);
  float s=.57*noise(p);
  p=turn*p+3.7;s+=.285*noise(p);
  p=turn*p-5.3;return s+.145*noise(p);
}
float cloudShade(vec2 p,float time){
  vec2 h=p*vec2(.00165,.00218)+vec2(3.41+time*2.1,6.7);
  float m=.63*noise(h)+.245*noise(h*2.15)+.125*noise(h*5.1);
  return smoothstep(.39,.69,m);
}
vec3 sunlightPatch(vec3 base,vec2 p,float time){
  float s=cloud(time);
  vec3 shadowTint=mix(vec3(.60,.70,.82),vec3(.38,.48,.62),s);
  vec3 sunTint=mix(vec3(1.18,1.13,1.04),vec3(.88,.91,.96),s);
  return base*mix(sunTint,shadowTint,cloudShade(p,time));
}
// Disney Principled Burley Rough Diffuse (same model as Blender Cycles Principled BSDF).
float burleyDiffuse(vec3 n, vec3 v, vec3 l, float rough){
  float nl=max(dot(n,l),0.), nv=max(dot(n,v),0.001);
  vec3 h=normalize(v+l);
  float lh=max(dot(l,h),0.);
  float fd90=0.5+2.0*lh*lh*rough;
  float fl=1.0+(fd90-1.0)*pow(1.0-nl,5.0);
  float fv=1.0+(fd90-1.0)*pow(1.0-nv,5.0);
  return nl*fl*fv;
}
// Deterministic distant sheet-lightning double-pulse shared by storm clouds and floodwater.
float sheetLightning(float t, float storm){
  float gate=smoothstep(.35,.72,storm);
  float ph=fract(t/5.5);
  float f1=exp(-pow((ph-.14)/.014,2.));
  float f2=.65*exp(-pow((ph-.185)/.018,2.));
  return gate*clamp(f1+f2,0.,1.);
}
// Lightweight 2x2 procedural expanding raindrop ripple gradient for storm water surfaces.
vec2 rainRipples(vec2 p, float t){
  vec2 cell=floor(p), local=fract(p);
  vec2 grad=vec2(0.);
  for(int j=0;j<2;j++) for(int i=0;i<2;i++){
    vec2 g=cell+vec2(float(i),float(j));
    vec2 rnd=vec2(hash(g),hash(g+vec2(17.3,31.7)));
    float age=fract(t*(1.05+.55*rnd.x)+rnd.y);
    vec2 d=local-(vec2(float(i),float(j))+.15+.70*rnd);
    float dist=length(d);
    float radius=age*.68;
    float ring=sin((dist-radius)*34.)*exp(-abs(dist-radius)*14.)*(1.-age)*step(.01,dist);
    grad+=(d/max(dist,.01))*ring;
  }
  return grad;
}
// Dielectrics use GGX + Schlick Fresnel + correlated masking.
float specularBRDF(vec3 n, vec3 v, vec3 l, float roughness){
  vec3 h=normalize(v+l);
  float nl=max(dot(n,l),0.),nv=max(dot(n,v),.025),nh=max(dot(n,h),0.);
  float a=roughness*roughness,aa=a*a;
  float f=.04+.96*pow(1.-clamp(dot(h,v),0.,1.),5.);
  float d=nh*nh*(aa-1.)+1.;
  float vis=.5/max(.02,nl*mix(nv,1.,a)+nv*mix(nl,1.,a));
  return min(.58,f*vis*aa*nl/(3.14159*d*d));
}
// Consistent procedural sky reflection for floodwater, moat, and Yellow River.
vec3 waterSkyReflect(vec3 r, float sStorm, float sDusk, float time){
  float up=clamp(r.y,0.,1.);
  float elev=smoothstep(0.,.52,up);
  vec3 clearR=mix(vec3(.92,.90,.82),vec3(.28,.50,.72),pow(elev,.55));
  vec3 stormR=mix(vec3(.36,.43,.50),vec3(.11,.16,.22),pow(elev,.62));
  vec3 duskR=mix(vec3(.95,.82,.56),vec3(.38,.45,.48),pow(elev,.56));
  vec3 sky=mix(clearR,stormR,sStorm*.94);
  sky=mix(sky,duskR,sDusk*.90);
  // Subtle reflected cloud streaks along grazing reflections
  vec2 cUv=r.xz/max(.18,up+.22)+vec2(time*.018,time*.009);
  float cBand=fbm3(cUv*1.45);
  float cMask=smoothstep(.42,.74,cBand)*smoothstep(.02,.28,up);
  vec3 clearC=vec3(.95,.93,.88);
  vec3 stormC=mix(vec3(.40,.46,.52),vec3(.09,.13,.18),smoothstep(.48,.78,cBand));
  vec3 duskC=mix(vec3(.98,.86,.62),vec3(.48,.46,.42),smoothstep(.48,.76,cBand));
  vec3 cCol=mix(clearC,stormC,sStorm*.94);
  cCol=mix(cCol,duskC,sDusk*.86);
  return mix(sky,cCol,cMask*.58);
}
vec3 airlightState(vec3 c,vec3 world,float wide,float s,float e){
  float far=max(0.,-world.z)+.23*abs(world.x);
  float distance=far*mix(.00138+s*.00110,.000185+s*.00038,wide)+max(0.,far-1800.)*.00062;
  vec3 transmission=exp(-distance*vec3(1.16,1.02,.88));
  vec3 clearAir=mix(vec3(.73,.78,.76),vec3(.92,.89,.80),smoothstep(550.,3300.,far));
  vec3 stormAir=mix(vec3(.22,.29,.36),vec3(.30,.37,.44),smoothstep(350.,2700.,far));
  vec3 duskAir=mix(vec3(.74,.62,.44),vec3(.88,.76,.54),smoothstep(400.,3100.,far));
  vec3 air=mix(clearAir,stormAir,s);
  air=mix(air,duskAir,e*.90);
  return mix(air,c,transmission);
}
vec3 airlightWeather(vec3 c,vec3 world,float wide,float time){
  return airlightState(c,world,wide,cloud(time),evening(time));
}
vec3 gradeState(vec3 c,float s,float e){
  // Restrained stormy slate-blue grade matching Cycles weather.py
  c=mix(c,c*vec3(.66,.74,.84)+vec3(.006,.012,.020),s);
  // Restrained warm golden dusk grade preserving green foliage and natural brick
  c=mix(c,c*vec3(1.03,.92,.76)+vec3(.014,.008,.003),e);
  return c;
}
vec3 airlight(vec3 c,vec3 world,float wide){
  return airlightWeather(c,world,wide,0.);
}`;

export const atmosphere=`
vec3 heavensState(vec2 st,float horizon,float s,float e,float time){
  float h=max(0.,st.y-1.+horizon);
  float elevation=smoothstep(.0,.42,h);
  // Clear day sky (warm cream horizon -> serene cerulean zenith)
  vec3 sky=mix(vec3(.94,.91,.81),vec3(.28,.50,.72),pow(elevation,.48));
  // Heavy storm-slate overcast sky matching Cycles ref_storm_580/650
  vec3 stormSky=mix(vec3(.34,.41,.48),vec3(.09,.13,.19),pow(elevation,.52));
  sky=mix(sky,stormSky,s*.95);
  // Restrained warm-gold cream sunset into cool slate-blue upper sky (ref_dusk_740)
  vec3 duskSky=mix(vec3(.96,.83,.56),vec3(.38,.45,.48),pow(elevation,.46));
  sky=mix(sky,duskSky,e*.90);

  vec2 p=vec2(st.x-.53,h)*vec2(1.34,1.);
  float glare=exp(-length((p-vec2(.44,.16))*vec2(1.85,2.9))*2.2);
  sky+=vec3(.26,.20,.12)*glare*(1.-.78*s)+vec3(.30,.22,.10)*glare*e;

  vec2 plane=vec2(p.x*1.12,1.)/(.16+h*2.6)+vec2(.04*time,1.1);
  vec2 warp=vec2(fbm3(plane*1.3+vec2(2.1,-1.7)),fbm3(plane*1.3+vec2(-3.4,4.2)));
  float density=fbm(plane*1.55+warp*.34*s);
  float vapour=fbm3(plane*4.4+vec2(5.2,-1.5)+warp*.22);
  float cover=smoothstep(.38-.18*s,.64-.10*s,density+.13*(vapour-.5));
  float body=smoothstep(.46-.10*s,.76,density+.08*vapour);

  // Soft warm-white cumulus -> brooding charcoal-blue storm bellies -> cream-edged parting clouds
  vec3 clearCloud=mix(vec3(.98,.96,.90),vec3(.68,.75,.80),body);
  vec3 stormCloud=mix(vec3(.38,.45,.53),vec3(.08,.12,.17),body);
  vec3 duskCloud=mix(vec3(.96,.85,.62),vec3(.44,.43,.40),body);
  vec3 cumulus=mix(clearCloud,stormCloud,s);
  cumulus=mix(cumulus,duskCloud,e*.88);

  // Cool silver-blue rifts breaking between low storm bellies
  float rift=smoothstep(.30,.54,density)*smoothstep(.66,.40,vapour)*s;
  cumulus+=vec3(.13,.17,.21)*rift;

  // Bring storm deck smoothly down toward the horizon to eliminate bright horizon gaps
  float horizonBlend=smoothstep(.0,mix(.095,.055,s),h);
  // Soften horizon-band brightness slightly so distant roof gaps blend smoothly into mist
  vec3 skyHorizon=mix(sky,mix(vec3(.82,.83,.78),vec3(.28,.34,.40),s),1.-smoothstep(.0,.055,h));
  sky=mix(skyHorizon,cumulus,clamp(cover*(.86+.13*s),0.,1.)*horizonBlend);
  return sky;
}
vec3 heavens(vec2 st,float horizon,float time){
  return heavensState(st,horizon,cloud(time),evening(time),time*12.);
}`;
