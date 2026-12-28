/** Shared, world-anchored lighting. All passes use the same sun and cloud
 * coordinates, so fields, streets and roofs pass through shade together. */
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
  vec2 h=p*vec2(.00165,.00218)+vec2(3.41+time*1.9,6.7);
  float m=.63*noise(h)+.245*noise(h*2.15)+.125*noise(h*5.1);
  return smoothstep(.43,.705,m);
}
vec3 sunlightPatch(vec3 base,vec2 p,float time){
  return base*mix(vec3(1.16,1.13,1.06),vec3(.63,.717,.831),cloudShade(p,time));
}
// Dielectrics have a weak normal reflection. Use a GGX lobe, Schlick
// Fresnel and the correlated masking approximation, with roughness by surface.
float specularBRDF(vec3 n, vec3 v, vec3 l, float roughness){
  vec3 h=normalize(v+l);
  float nl=max(dot(n,l),0.),nv=max(dot(n,v),.025),nh=max(dot(n,h),0.);
  float a=roughness*roughness,aa=a*a;
  float f=.04+.96*pow(1.-clamp(dot(h,v),0.,1.),5.);
  float d=nh*nh*(aa-1.)+1.;
  float vis=.5/max(.02,nl*mix(nv,1.,a)+nv*mix(nl,1.,a));
  return min(.41,f*vis*aa*nl/(3.14159*d*d));
}
vec3 airlight(vec3 c,vec3 world,float wide){
  float far=max(0.,-world.z)+.23*abs(world.x);
  float distance=far*mix(.00138,.000175,wide)+max(0.,far-1850.)*.00062;
  vec3 transmission=exp(-distance*vec3(1.16,1.02,.88));
  // Warm golden-ivory atmospheric horizon haze matching Cycles ref_02 / ref_03
  vec3 air=mix(vec3(.73,.78,.76),vec3(.93,.90,.82),smoothstep(550.,3300.,far));
  return mix(air,c,transmission);
}`;

// The same sky function at the far end of the plain prevents a visible
// line where the finite grid ends, even when the flight is banking.
export const atmosphere=`
vec3 heavens(vec2 st,float horizon,float time){
  float h=max(0.,st.y-1.+horizon);
  float elevation=smoothstep(.0,.39,h);
  vec3 sky=mix(vec3(.945,.944,.865),vec3(.23,.53,.78),pow(elevation,.46));
  vec2 p=vec2(st.x-.53,h)*vec2(1.34,1.);
  float glare=exp(-length((p-vec2(.44,.21))*vec2(2.,3.))*2.3);
  sky+=vec3(.28,.215,.14)*glare;
  vec2 plane=vec2(p.x*1.1,1.)/(.18+h*2.8)+vec2(1.36*time,1.1);
  float density=fbm(plane*1.5);
  float vapour=fbm(plane*4.7+vec2(5.2,-1.5));
  float cover=smoothstep(.427,.65,density+.116*(vapour-.5));
  float body=smoothstep(.53,.79,density+.07*vapour);
  vec3 cumulus=mix(vec3(1.035,1.02,.974),vec3(.708,.786,.84),body);
  sky=mix(sky,cumulus,cover*.91*smoothstep(.0,.105,h));
  sky=mix(sky,vec3(.48,.552,.615),cloud(time)*(.155+.56*cover)*elevation);
  return sky;
}`;
