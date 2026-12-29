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
float cloudShade(vec2 p,float clock){
  vec2 h=p*vec2(.00165,.00218)+vec2(3.41+clock*.012,6.7+clock*.005);
  return smoothstep(.42,.74,fbmFast(h*1.35));
}
vec3 sunlightPatchState(vec3 base,vec2 p,float sStorm,float clock){
  vec3 shadowTint=mix(vec3(.72,.80,.90),vec3(.52,.60,.70),sStorm);
  vec3 sunTint=mix(vec3(1.14,1.10,1.02),vec3(.92,.95,.99),sStorm);
  return base*mix(sunTint,shadowTint,cloudShade(p,clock)*.65);
}
vec3 sunlightPatch(vec3 base,vec2 p,float time){
  return sunlightPatchState(base,p,cloud(time),0.);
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
// Subtle distant storm-cloud shimmer (zero harsh strobing).
float sheetLightning(float t, float storm){
  float gate=smoothstep(.45,.82,storm);
  float ph=fract(t/9.5);
  float f1=exp(-pow((ph-.22)/.035,2.));
  return gate*clamp(f1*.42,0.,.42);
}
// Single-cell contained expanding raindrop ripple gradient for storm water surfaces.
vec2 rainRipples(vec2 p, float t){
  vec2 cell=floor(p), local=fract(p);
  vec2 rnd=vec2(hash(cell),hash(cell+vec2(17.3,31.7)));
  float age=fract(t*(1.15+.55*rnd.x)+rnd.y);
  vec2 d=local-(.30+.40*rnd);
  float dist=length(d);
  float radius=age*.40;
  float ring=sin((dist-radius)*38.)*exp(-abs(dist-radius)*16.)*(1.-age)*step(.008,dist);
  return (d/max(dist,.008))*ring;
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
  vec3 clearR=mix(vec3(.95,.91,.80),vec3(.16,.38,.66),pow(elev,.52));
  vec3 stormR=mix(vec3(.32,.40,.48),vec3(.08,.13,.20),pow(elev,.60));
  vec3 duskR=mix(vec3(.98,.78,.48),vec3(.24,.32,.48),pow(elev,.54));
  vec3 sky=mix(clearR,stormR,sStorm*.94);
  sky=mix(sky,duskR,sDusk*.92);
  // Crisp reflected sunlit cloud-tops & silver-lined streaks
  vec2 cUv=r.xz/max(.18,up+.22)+vec2(time*.018,time*.009);
  float cBand=fbmFast(cUv*1.45);
  float cMask=smoothstep(.40,.72,cBand)*smoothstep(.02,.28,up);
  vec3 clearC=mix(vec3(.66,.74,.84),vec3(1.02,.98,.92),smoothstep(.44,.72,cBand));
  vec3 stormC=mix(vec3(.42,.48,.56),vec3(.08,.12,.18),smoothstep(.48,.78,cBand));
  vec3 duskC=mix(vec3(.38,.36,.40),vec3(1.04,.82,.50),smoothstep(.44,.74,cBand));
  vec3 cCol=mix(clearC,stormC,sStorm*.94);
  cCol=mix(cCol,duskC,sDusk*.88);
  return mix(sky,cCol,cMask*.62);
}
vec3 airlightState(vec3 c,vec3 world,float wide,float s,float e){
  float far=max(0.,-world.z)+.23*abs(world.x);
  float heightFactor=exp(-max(0.,world.y)*mix(.075,.028,wide));
  float distance=far*mix(.00125+s*.00105,.000175+s*.00034,wide)+max(0.,far-1800.)*.00058;
  distance+=far*heightFactor*mix(.00048,.00012,wide)*(1.+.65*max(s,e*.7));
  vec3 transmission=exp(-distance*vec3(1.22,1.04,.84));
  vec3 clearAir=mix(vec3(.62,.74,.84),vec3(.92,.88,.78),smoothstep(480.,3100.,far));
  vec3 stormAir=mix(vec3(.20,.27,.35),vec3(.29,.36,.44),smoothstep(350.,2700.,far));
  vec3 duskAir=mix(vec3(.80,.62,.40),vec3(.96,.76,.48),smoothstep(360.,2900.,far));
  vec3 air=mix(clearAir,stormAir,s);
  air=mix(air,duskAir,e*.92);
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
  // Clear day sky (warm cream horizon -> deep Rayleigh azure zenith)
  vec3 sky=mix(vec3(.94,.90,.78),vec3(.16,.38,.68),pow(elevation,.46));
  // Heavy storm-slate indigo overcast sky
  vec3 stormSky=mix(vec3(.30,.38,.46),vec3(.07,.11,.18),pow(elevation,.50));
  sky=mix(sky,stormSky,s*.95);
  // Rich coral-gold sunset into steel-indigo zenith
  vec3 duskSky=mix(vec3(.98,.75,.44),vec3(.22,.30,.46),pow(elevation,.48));
  sky=mix(sky,duskSky,e*.92);

  vec2 p=vec2(st.x-.53,h)*vec2(1.34,1.);
  float glare=exp(-length((p-vec2(.44,.16))*vec2(1.85,2.9))*2.2);
  sky+=vec3(.28,.22,.13)*glare*(1.-.78*s)+vec3(.34,.24,.11)*glare*e;

  vec2 plane=vec2(p.x*1.12,1.)/(.16+h*2.6)+vec2(.04*time,1.1);
  vec2 warp=vec2(fbmFast(plane*1.3+vec2(2.1,-1.7)),fbmFast(plane*1.3+vec2(-3.4,4.2)));
  float density=fbmFast(plane*1.55+warp*.34*s)*.74+noise(plane*4.8+warp*.2)*.26;
  float vapour=fbmFast(plane*4.4+vec2(5.2,-1.5)+warp*.22);
  float dSun=fbmFast(plane*1.55+vec2(.11-.20*e,-.08)+warp*.34*s);
  float cloudLit=clamp(.56+(density-dSun)*2.4,0.,1.);
  float cover=smoothstep(.38-.18*s,.64-.10*s,density+.13*(vapour-.5));
  float body=smoothstep(.46-.10*s,.76,density+.08*vapour);

  // Volumetric sunlit cloud crests vs cool-shadowed bellies + Mie silver-lining
  vec3 clearCloud=mix(vec3(.56,.66,.78),vec3(1.02,.98,.92),cloudLit);
  vec3 stormCloud=mix(vec3(.07,.10,.16),vec3(.44,.52,.60),cloudLit);
  vec3 duskCloud=mix(vec3(.34,.34,.38),vec3(1.06,.82,.48),cloudLit);
  vec3 cumulus=mix(clearCloud,stormCloud,s);
  cumulus=mix(cumulus,duskCloud,e*.90);
  cumulus+=mix(vec3(.22,.18,.12),vec3(.36,.24,.10),e)*glare*(1.-body*.55)*(1.-.65*s);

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
