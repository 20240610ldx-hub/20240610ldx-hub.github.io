/** The one drawing on the stage. Every pixel is a ray from a level eye through the cut face; each city's
 *  picture carries the height of what the ray met, so earth and water can be laid over it exactly. */
export const VERT = `#version 300 es
in vec2 p;
void main(){ gl_Position = vec4(p, 0., 1.); }`;

export const FRAG = `#version 300 es
precision highp float; precision highp int;
out vec4 o;
uniform vec2 uSize;            // canvas, px
uniform vec3 uView;            // metres across the face at the left edge, height at the top edge, metres a px
uniform sampler2D uA, uB, uKA, uKB, uCut, uN, uS;
uniform vec4 uBoat[2];         // where its middle lies on the face, its waterline there, which way it goes, whether it is there
uniform vec4 uRA, uRB, uRKA, uRKB; // where in its file each picture lies: v offset, v scale, texel w, texel h
uniform vec2 uLev;             // ground of the lower (older) and the upper city
uniform vec4 uSoil;            // level of the bare earth; how much of the upper city stands 0..1; its ground 0..1; wind or water 0/1
uniform vec4 uWater;           // level, strength, foam, time
uniform vec4 uAir;             // dust, storm, night, paper
uniform vec3 uHazeA, uHazeB, uPaper;
uniform float uMix, uReach, uLive, uOut;
const float EYE = 24.5, FAR = 95., TALL = 50., WIDE = 100., HZ = .22;

// Every look-up names its own level of detail. The branches below differ from pixel to pixel, and there the
// card's own guess is undefined: it showed as pale steps round every tree. \`s\` is how far a pixel spans, in p.
float lod(float s){ return max(0., log2(s*256.)); }
float n1(vec2 p, float s){ return textureLod(uN, p, lod(s)).r; }
float fbm(vec2 p, float s){ return .64*textureLod(uN, p, lod(s)).r + .36*textureLod(uN, p*3.1 + .17, lod(s*3.1)).g; }

/** the picture's own coordinates of a point on the face */
vec2 frame(vec2 f){ return vec2(f.x/WIDE + .5, (EYE + HZ*TALL - f.y)/TALL); }
vec2 inside(vec4 R, vec2 q){ return vec2(q.x, R.x + clamp((q.y - .10)/.90, .5*R.w, 1. - .5*R.w)*R.y); }
vec3 light(sampler2D k, vec4 R, vec2 q, float z){ return textureLod(k, inside(R, q), max(0., log2(z/WIDE/R.z) - .25)).rgb; }
/** height above that city's own ground; -99 where the ray met nothing */
float height(sampler2D k, vec4 R, vec2 q){
  if(q.y < .10) return -99.;
  float c = textureLod(k, inside(R, q), 0.).r*255.;
  if(c < 9.) return -99.;
  float s = (c - 16.)/239.; return s*abs(s)*64. - 4.;
}

vec3 sky(vec2 f, vec3 haze, float storm, float t){
  float h = max(0., f.y - EYE);                       // metres above the horizon, on the face
  float up = 1. - exp(-h/9.5);
  vec3 deep = mix(vec3(.52,.67,.83), vec3(.21,.24,.29), storm);
  vec3 c = mix(mix(haze, vec3(.47,.49,.50), storm*.85), deep, up*.86);
  // clouds lie on a level sheet overhead, so they close up toward the horizon
  float d = 30./(h + 4.2);
  vec2 q = vec2(f.x*.0060*(.35 + .65*d*.32) + t*.0016, d*.060);
  float k = uView.z*.03, body = fbm(q, k), fine = fbm(q*3.7 + .4, k*3.7), wisp = fbm(q*vec2(9.,11.) + .1, k*10.);
  float cover = mix(.560, .43, storm);
  float dens = body + (fine - .5)*.20 + (wisp - .5)*.075;
  float a = smoothstep(cover, cover + .16, dens);
  float lit = clamp(.62 + (dens - fbm(q + vec2(-.012,.020), k) - (fine-.5)*.1)*5., 0., 1.);
  vec3 cl = mix(mix(vec3(.79,.81,.84), vec3(1.,.99,.965), lit), mix(vec3(.24,.26,.29), vec3(.45,.47,.49), lit), storm);
  cl = mix(cl, mix(haze, vec3(.42,.44,.46), storm), exp(-h/6.5)*.8);
  return mix(c, cl, a*mix(.80,1.,storm)*smoothstep(.0, 3.2, h));
}

vec3 earth(vec2 w, float lev, float wet, float px){
  vec3 base = textureLod(uCut, vec2(.5 + clamp(w.x/900., -.42, .42), clamp(-lev/15., .02, .97)), 5.).rgb;
  float a = fbm(w*.0041, px*.0062), b = fbm(w*.027, px*.040), c = n1(w*.21, px*.32);
  float fade = 1./(1. + px*2.4);
  float rip = sin(w.y*2.1 + w.x*.45 + b*26.)*.5+.5;
  float H = a*7. + b*2.1 + (rip*.13 + c*.35)*fade;
  float e = .35 + px;
  vec2 v = w + vec2(-e, -e*.7);
  float b2 = fbm(v*.027, px*.040);
  float H2 = fbm(v*.0041, px*.0062)*7. + b2*2.1 + ((sin(v.y*2.1 + v.x*.45 + b2*26.)*.5+.5)*.13 + n1(v*.21, px*.32)*.35)*fade;
  float l = clamp(.80 + (H - H2)/e*.62, .28, 1.32);
  vec3 col = base*mix(.80, 1.16, smoothstep(.36,.64, a*.5+b*.5))*l*1.05;
  return mix(col, col*vec3(.60,.57,.55), wet);
}

vec3 air(vec3 c, float dist, vec3 haze){ return mix(c, haze, 1. - exp(-pow(max(dist - 25., 0.)/uReach, .92))); }

/** a boat from the sheet, premultiplied, with its broken image in the water; two lie one above the other */
vec4 boat(vec2 f, vec4 b, float row, float t){
  vec2 q = vec2((f.x - b.x)*b.z/18. + .5, (b.y + 7.4 - f.y)/9.);
  if(q.x < .01 || q.x > .99 || q.y < .01 || q.y > .99) return vec4(0.);
  float l = max(0., log2(uView.z*40.));
  vec4 c = textureLod(uS, vec2(q.x, (q.y + row)*.5), l);
  float under = b.y - f.y;
  if(under > .0){
    float n = n1(vec2(f.x*.11, f.y*.9 + t*.12), .02) - .5;
    vec4 r = textureLod(uS, vec2(q.x + n*.03, (clamp(.8222 - under/9.*1.15, .01, .82) + row)*.5), l + 1.);
    c += r*vec4(.42,.46,.44,.50)*(1. - c.a)*smoothstep(1.5, .1, under);
  }
  return c*b.w;
}
/** a loose string of birds a long way off */
float birds(vec2 f, float t){
  float a = 0.;
  for(int i = 0; i < 7; i++){
    float k = float(i);
    vec2 c = vec2(mod(-t*1.15 + 34. + k*1.7 + sin(k*9.)*.6, 150.) - 75., 29.2 + sin(t*.11)*.8 - abs(k - 2.5)*.42 + sin(k*5.)*.25);
    vec2 d = f - c; float w = .62 - .05*mod(k,3.), flap = sin(t*7.5 + k*1.9)*.26 + .08;
    float y = d.y - abs(d.x)*flap*(1.6 - abs(d.x)/w);
    float th = .075*(1. - smoothstep(.0, w, abs(d.x)));
    a = max(a, (1. - smoothstep(th, th + uView.z*1.1, abs(y)))*step(abs(d.x), w));
  }
  return a;
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 f = vec2(uView.x + px.x*uView.z, uView.y - px.y*uView.z);
  float t = uWater.w, storm = uAir.y;
  vec3 haze = mix(uHazeA, uHazeB, uMix);
  haze = mix(haze, vec3(.44,.45,.45), storm*.8);
  float soil = uSoil.x, front = max(soil, uLev.x);
  if(uSoil.z > .5) front = max(front, uLev.y);
  float lip = .10*(n1(vec2(f.x*.013,.31), .001) - .5) + .05*(n1(vec2(f.x*.09,.77), .003) - .5);
  vec3 col;
  float down = f.y - EYE;
  if(f.y < front + lip*2. + .06){
    // the cut face
    vec2 u = vec2(f.x/WIDE + .5, -f.y/15.);
    col = textureLod(uCut, clamp(u, vec2(.001), vec2(.999)), max(0., log2(uView.z/WIDE*float(textureSize(uCut, 0).x)) - .25)).rgb;
    float d = front + lip*2. + .06 - f.y;
    col *= mix(.62, 1., smoothstep(0., .30, d));
    col = mix(col, col*vec3(.70,.72,.78), storm*.55);
    if(uAir.w > 0.){
      // taken back to a pencil drawing on the page
      vec3 g = vec3(.3,.59,.11); float e = .12;
      float dy = dot(textureLod(uCut, u + vec2(0., e/15.), 1.5).rgb - textureLod(uCut, u - vec2(0., e/15.), 1.5).rgb, g);
      float dx = dot(textureLod(uCut, u + vec2(e/WIDE, 0.), 1.5).rgb - textureLod(uCut, u - vec2(e/WIDE, 0.), 1.5).rgb, g);
      float ink = smoothstep(.10, .34, length(vec2(dx,dy)))*.26*(1. - smoothstep(.55, 1., uAir.w));
      col = mix(col, uPaper*(1. - ink) , smoothstep(0., .8, uAir.w));
    }
  } else {
    vec2 q = frame(f);
    float ground = down < -.02 ? 1. : 0.;
    float ts = (soil - EYE)/min(down, -.02);
    vec2 ws = vec2(f.x*ts, FAR*(ts - 1.));
    float hb = uSoil.y > 0. ? height(uKB, uRKB, q) : -99.;
    float ha = height(uKA, uRKA, q);
    float zb = hb + uLev.y, za = ha + uLev.x, dist = 9999.;
    bool city = false, open = false; float zp = -99.;
    if(hb > -90.){
      float tb = (zb - EYE)/(abs(down) < .02 ? -.02 : down); tb = tb > .9 && tb < 90. ? tb : 90.;
      vec2 wb = vec2(f.x*tb, FAR*(tb - 1.));
      // the upper city goes quarter by quarter, from its ridges down
      float turn = clamp(.62*smoothstep(0., 700., length(wb - vec2(7.,20.))) + .55*(fbm(wb*.0062, .01) - .28), 0., 1.);
      float k = clamp(uSoil.y*1.75 - .75*(1. - turn), 0., 1.);
      float cut = k >= 1. ? 99. : 62.*k*k*k;
      if(hb < cut && hb > .55){ col = light(uB, uRB, q, uView.z); city = true; dist = (tb - 1.)*FAR; zp = zb; }
      else if(hb <= .55 || uSoil.z >= 1.){
        vec3 g = light(uB, uRB, q, uView.z);
        float keep = hb <= .55 ? uSoil.z : 0.;
        if(keep > 0.){
          vec3 e = air(earth(ws, soil, 0., uView.z*ts), (ts - 1.)*FAR, haze);
          col = mix(e, g, keep); city = true; dist = (tb - 1.)*FAR; zp = zb;
        }
      }
    }
    if(!city){
      // no more of a tower shows than has been dug clear
      if(ha > -90. && za > soil - .02 && za < soil + uOut){
        col = light(uA, uRA, q, uView.z); zp = za;
        float ta = (za - EYE)/(abs(down) < .02 ? -.02 : down); dist = ta > .9 && ta < 90. ? (ta - 1.)*FAR : 8000.;
        // earth still clings where a roof has only just come clear
        float cling = 1. - smoothstep(.0, .55, za - soil);
        if(soil > uLev.x + .3) col = mix(col, air(textureLod(uCut, vec2(.5, clamp(-soil/15.,.02,.97)), 5.).rgb*.92, dist, haze), cling*.6*step(.3, fbm(ws*.09, uView.z*ts*.09)+.1));
      } else if(ground > .5){
        float pxm = uView.z*ts;
        col = earth(ws, soil, uSoil.w*.55, pxm);
        // what sticks out of it throws a shadow away from the sun
        float sh = 0.;
        for(int i = 0; i < 6; i++){
          float r = .5*pow(1.62, float(i));
          float h = height(uKA, uRKA, q + vec2(-r*.0095, r*.0016)/ts) + uLev.x - soil;
          sh = max(sh, smoothstep(.0, .5, h - r*.55));
        }
        col *= 1. - .46*sh*(1. - storm*.7);
        dist = (ts - 1.)*FAR; zp = soil;
        col = air(col, dist, haze);
      } else { col = sky(f, haze, storm, t); open = true; }
    }
    // clouds pass over the land
    if(ground > .5 && dist < 2600.){
      float tt = dist/FAR + 1.; vec2 w = vec2(f.x*tt, dist);
      float cs = smoothstep(.47, .60, fbm(w*.00115 + vec2(t*.0011, 0.), .002));
      col *= 1. - .22*cs*(1. - storm)*uLive*smoothstep(2600., 700., dist);
    }
    // water
    if(uWater.y > 0. && ground > .5){
      float lvl = uWater.x, tw = (lvl - EYE)/down;
      if(zp < lvl && tw > .99){
        vec2 w = vec2(f.x*tw, FAR*(tw - 1.)); float pxm = uView.z*tw, fd = 1./(1. + pxm*1.6);
        float a = fbm(w*.013 + vec2(t*.010, -t*.006), pxm*.02), b = fbm(w*.057*vec2(1.,1.7) + vec2(t*.034, t*.017), pxm*.11), c2 = n1(w*.23*vec2(1.,1.9) + vec2(t*.07, -t*.05), pxm*.45);
        float run = fbm(w*vec2(.006,.041) + vec2(t*.030, b*.10), pxm*.05);
        float slope = (a - .5)*1.3 + ((b - .5)*1.5 + (c2 - .5)*.9)*fd;
        float fres = clamp(.16 + 5.2/(tw*7. + 6.) + .10*tw + slope*.75, .05, .95);
        vec3 mud = mix(vec3(.42,.30,.18), vec3(.62,.47,.30), smoothstep(.36,.62,run))*(1. + slope*.7)*mix(1.,.80,storm);
        vec3 re = mix(haze, mix(vec3(.55,.68,.84), vec3(.62,.66,.70), storm), .60);
        vec3 wc = mix(mud, re, fres*.70);
        wc += vec3(.30,.31,.30)*smoothstep(.56,.70, b*.6 + c2*.4)*fd*(.35 + .65*fres);
        float dw = (w.y);
        float deep = clamp((lvl - zp)/1.1, 0., 1.);
        float foam = smoothstep(.40, .0, lvl - zp)*smoothstep(.42,.62, b + .1)*uWater.z;
        wc = mix(wc, vec3(.80,.76,.68)*mix(1.,.72,storm), foam*.75);
        wc = air(wc, dw, haze);
        col = mix(col, wc, max(.35, deep)*uWater.y);
      }
    }
    // the canal glitters; both taps must lie on the water, or the packed key lights the rims of trees
    if(uLive > 0. && zp > -50. && dist > 5. && dist < 40. && abs((city ? hb : ha) + 2.3) < .16){
      vec2 e = vec2(.0016, .0022);
      float h1 = city ? height(uKB, uRKB, q + e) : height(uKA, uRKA, q + e), h2 = city ? height(uKB, uRKB, q - e) : height(uKA, uRKA, q - e);
      if(abs(h1 + 2.3) < .16 && abs(h2 + 2.3) < .16){
        vec2 w = vec2(f.x*(dist/FAR+1.), dist);
        float g = textureLod(uN, w*vec2(.045,.13) + vec2(t*.021, t*.013), 1.).r*textureLod(uN, w*vec2(.083,.21) - vec2(t*.017, 0.), 1.).g;
        col += vec3(.80,.84,.80)*smoothstep(.30,.62,g)*.22*uLive*(1. - storm);
      }
    }
    for(int i = 0; i < 2; i++) if(uBoat[i].w > 0.){
      vec4 b = boat(f, uBoat[i], float(i), t);
      if(b.a > 0. && !(zp > -50. && (dist < (i == 0 ? 17. : 21.) || ((city ? hb : ha) > -1.9 && dist < 27.)))) col = col*(1. - b.a) + b.rgb;
    }
    if(open && f.y > 26. && f.y < 32. && uLive*(1. - storm)*(1. - uAir.x) > .01) col = mix(col, vec3(.16,.17,.18), birds(f, t)*.75*(1. - storm)*(1. - uAir.x));
    // wind-blown dust; rain
    if(uAir.x > 0.){
      float r = min(dist, 1600.);
      vec2 s = vec2(f.x*.010 - t*.16, f.y*.034);
      float gust = fbm(s, uView.z*.03)*.75 + fbm(s*vec2(2.7,3.3) - vec2(t*.21,0.), uView.z*.1)*.45;
      float d = uAir.x*(.16 + .84*(1. - exp(-r/310.)))*smoothstep(.30,.78,gust + .16 + .22*uAir.x);
      vec3 dust = mix(vec3(.80,.66,.46), haze, .30);
      col = mix(col, dust, clamp(d, 0., .93));
    }
    if(storm > 0. && (ground > .5 || zp > -50.)) col = mix(col, mix(haze, vec3(.47,.49,.50), storm*.85), storm*(1. - exp(-pow(max(dist - 60., 0.)/520., .9))));
    col = mix(col, col*vec3(.60,.65,.74), storm*.62);
    if(storm > .05){
      vec2 s = vec2(f.x*.55 + f.y*.13, f.y*.030 + t*2.6);
      float r = textureLod(uN, s*vec2(.33,.5), 0.).a*textureLod(uN, s*vec2(.71,.9) + .3, 0.).b;
      col += vec3(.5,.55,.6)*smoothstep(.42,.58,r)*.34*storm;
    }
    if(uAir.w > 0.) col = mix(col, uPaper, uAir.w);
  }
  if(uAir.z > 0. && uAir.w < 1.){
    // after dark: moonlight, a little warmth left in the walls
    float l = dot(col, vec3(.3,.59,.11));
    vec3 night = mix(vec3(l), col, .62)*vec3(.34,.43,.62)*1.12 + vec3(.006,.010,.022);
    night += vec3(.30,.16,.05)*smoothstep(.10,.34, col.r - col.b)*l*.55;
    col = mix(col, mix(night, uPaper, uAir.w), uAir.z);
  }
  o = vec4(col, 1.);
}`;
