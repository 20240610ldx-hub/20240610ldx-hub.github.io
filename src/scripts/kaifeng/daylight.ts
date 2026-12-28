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
  // Punchy AgX look (subtle contrast & saturation lift matching Blender's Look)
  c = pow(max(c, vec3(0.0)), vec3(1.12));
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(luma), c, 1.10);
  return clamp(c, 0.0, 1.0);
}
vec3 agxFromSrgb(vec3 srgb, float exposure){
  vec3 lin = pow(max(srgb, vec3(0.0)), vec3(2.2)) * exposure;
  return pow(agx(lin), vec3(1.0 / 2.2));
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
vec3 airlightWeather(vec3 c,vec3 world,float wide,float time){
  float s=cloud(time);
  float e=evening(time);
  float far=max(0.,-world.z)+.23*abs(world.x);
  float distance=far*mix(.00138+s*.00065,.000185,wide)+max(0.,far-1800.)*.00062;
  vec3 transmission=exp(-distance*vec3(1.16,1.02,.88));
  vec3 clearAir=mix(vec3(.73,.78,.76),vec3(.93,.90,.82),smoothstep(550.,3300.,far));
  vec3 stormAir=mix(vec3(.32,.39,.46),vec3(.44,.50,.56),smoothstep(400.,2900.,far));
  vec3 duskAir=mix(vec3(.76,.54,.36),vec3(.96,.72,.44),smoothstep(400.,3100.,far));
  vec3 air=mix(clearAir,stormAir,s);
  air=mix(air,duskAir,e*.92);
  return mix(air,c,transmission);
}
vec3 airlight(vec3 c,vec3 world,float wide){
  return airlightWeather(c,world,wide,0.);
}`;

export const atmosphere=`
vec3 heavens(vec2 st,float horizon,float time){
  float s=cloud(time);
  float e=evening(time);
  float h=max(0.,st.y-1.+horizon);
  float elevation=smoothstep(.0,.42,h);
  // Clear day sky
  vec3 sky=mix(vec3(.94,.93,.85),vec3(.22,.50,.76),pow(elevation,.46));
  // Storm-slate overcast sky
  vec3 stormSky=mix(vec3(.42,.48,.54),vec3(.13,.19,.26),pow(elevation,.55));
  sky=mix(sky,stormSky,s*.92);
  // Molten amber-copper sunset gradient
  vec3 duskSky=mix(vec3(1.18,.68,.30),vec3(.24,.30,.46),pow(elevation,.48));
  sky=mix(sky,duskSky,e*.88);

  vec2 p=vec2(st.x-.53,h)*vec2(1.34,1.);
  float glare=exp(-length((p-vec2(.44,.19))*vec2(1.85,2.8))*2.1);
  sky+=vec3(.32,.23,.14)*glare*(1.-.65*s)+vec3(.62,.34,.12)*glare*e;

  vec2 plane=vec2(p.x*1.1,1.)/(.18+h*2.8)+vec2(1.55*time,1.1);
  float density=fbm(plane*1.5);
  float vapour=fbm(plane*4.7+vec2(5.2,-1.5));
  float cover=smoothstep(.40-.12*s,.65-.06*s,density+.12*(vapour-.5));
  float body=smoothstep(.50-.08*s,.78,density+.07*vapour);

  // Clear clouds -> heavy dark storm bellies -> sunlit copper-edged parting clouds
  vec3 clearCloud=mix(vec3(1.03,1.01,.96),vec3(.69,.77,.83),body);
  vec3 stormCloud=mix(vec3(.50,.56,.62),vec3(.14,.18,.23),body);
  vec3 duskCloud=mix(vec3(1.18,.78,.46),vec3(.34,.30,.36),body);
  vec3 cumulus=mix(clearCloud,stormCloud,s);
  cumulus=mix(cumulus,duskCloud,e*.86);

  // Silver-slate breaks piercing the storm clouds
  float rift=smoothstep(.32,.56,density)*smoothstep(.65,.42,vapour)*s;
  cumulus+=vec3(.18,.22,.26)*rift;

  sky=mix(sky,cumulus,clamp(cover*(.90+.09*s),0.,1.)*smoothstep(.0,.095,h));
  return sky;
}`;
