/** Looking east from outside Shuntian Gate (+x south, +z west).
 * The opposed gate, rectangular barbican, flanking platforms, moat and the
 * two gardens are topological constraints. Individual lots are invented.
 * Dimensions here are miniature units, deliberately NOT the T1 metre grid. */
import { cross, sub, unit, rgb, type V3 } from '../gl';

import {channel,riverWidth} from './plain';

export const shapes=['house','hall','tree','block','field','roof','cone','person','bird','boat','ox'] as const;
export type Shape=typeof shapes[number];
export const moving=(s:Shape)=>['person','bird','boat','ox'].includes(s);
export interface Lot { x:number; y:number; z:number; radius:number; shape:Shape; data:number[] }
const {PI,sin,cos,abs,min,max}=Math;
const glaze='#626c6c',timber='#784632',brick='#938779',ochre='#be986e',white='#dac9a7';
const greys=['#4e5a5e','#6b736e','#596368','#7c7a6c','#576261','#616969','#8e8571'];
const greens=['#495b42','#747946','#72703d','#43583e','#3e5945','#697745','#81834c'];
const robes=['#444a50','#b27e50','#e7dac0','#556469','#823826','#d29b65'];
const pigments=new Map<string,V3>();
function paint(c:string){if(!pigments.has(c))pigments.set(c,rgb(c));return pigments.get(c)!;}

// Every model has the same footprint and anchor at all three levels of detail.
// The farthest tile has a real ridge and sloping planes, never a facing quad.

export function mesh(shape:Shape,level:number,compact=false) {
  const out:number[]=[];
  function face(a:V3,b:V3,c:V3,d:V3|null,mat:number,ink='#ffffff') {
    const n=unit(cross(sub(b,a),sub(c,a)));
    const tint=paint(ink);
    for(const p of d?[a,b,c,a,c,d]:[a,b,c])out.push(...p,...n,...tint,mat);
  }
  function box(x:number,y:number,z:number,w:number,h:number,l:number,m:number,c?:string){
    const p=(u:number,v:number,a:number):V3=>[x+u*w*.5,y+v*h,z+a*l*.5];
    for(const i of [-1,1]){
      face(p(-i,0,i),p(i,0,i),p(i,1,i),p(-i,1,i),m,c);
      face(p(i,0,i),p(i,0,-i),p(i,1,-i),p(i,1,i),m,c);
    }
    face(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),m,c);
  }
  function spire(y:number,r:number,t:number,h:number,m:number,c?:string,n=8){
    for(let j=0;j<n;j++){
      const p=(i:number,d:number,v:number):V3=>[d*cos(i*PI*2/n),v,d*sin(i*PI*2/n)];
      face(p(j+1,r,y),p(j,r,y),p(j,t,y+h),t?p(j+1,t,y+h):null,m,c);
    }
  }
  function roof(base:number,high:number,w:number,d:number) {
    const grand=shape==='hall', ridge=w*(grand?.55:.68);
    const rows=[1,2,4][level],num=[1,3,6][level];
    for(let j=0;j<4;j++){
      const s=j<2?1:-1,side=j%2;
      const p=(u:number,t:number):V3=>{
        const x=(1-t)*w+t*ridge,z=(1-t)*d;
        const bend=level===0?0:(grand?.091:.048)*abs(u)**4*(1-t);
        return [s*x*(side?1:u),base+high*(.66*t+.34*t*t)+bend,s*z*(side?-u:1)];
      };
      for(let k=0;k<num;k++){
        const u=2*k/num-1,v=u+2/num;
        for(let l=0;l<rows;l++){
          const a=l/rows,b=(l+1)/rows;
          face(p(u,a),p(v,a),p(v,b),side&&l===rows-1?null:p(u,b),1);
        }
        if(level){const a=p(u,0),b=p(v,0);face(b,a,[a[0],a[1]-.043,a[2]],[b[0],b[1]-.043,b[2]],0,'#433830');}
      }
    }
    if(level)box(0,base+high-.01,0,ridge*2+.08,.041,.046,0,'#545855');
    if(level===2)for(const s of [-1,1])box(s*(ridge+.018),base+high,0,.034,.088,.05,0,'#4b504e');
  }
  if(shape==='house'||shape==='hall'||shape==='roof'){
    const high=shape==='hall',eave=high?.73:.63;
    if(shape!=='roof'){
      box(0,0,0,.87,eave,.84,high?5:2,high?'#984d33':'#d4bd97');
      if(level>0)box(0,0,0,.93,.09,.91,0,'#948875');
      if(level===2){
        for(let i=-3;i<=3;i++)for(const s of [-1,1])box(i*.142,.06,.425*s,.015,eave-.067,.026,0,high?'#a75d3e':'#785437');
        box(0,eave-.085,0,.96,.054,.92,0,'#653c2b');
        for(const side of [-1,1]){
          box(0,.17,.433*side,.84,.023,.021,0,'#754a2c');
          box(0,.108,.473*side,.96,.028,.088,0,'#9a8d7a');
          for(let j=-4;j<=4;j++)box(j*.099,eave-.043,.49*side,.021,.03,.089,0,'#744029');
          if(high){
            for(let j=-7;j<=7;j++)box(j*.06,.421,side*.468,.009,.098,.009,0,'#8e432a');
            box(0,.51,.468*side,.91,.019,.02,0,'#ac5a31');
          }
        }
      }
      if(high){roof(.42,.18,.535,.542);box(0,.32,0,.96,.046,.935,0,'#8b4f35');}
    }
    roof(shape==='roof'?0:eave,shape==='roof'?1:1-eave,.52,.54);
  }else if(shape==='tree'){
    // A forked trunk carries staggered sprays. Smaller clusters break up the
    // silhouette while the far canopy keeps roughly the same overall volume.
    const n=(compact?[5,6,8]:[6,8,10])[level],tiers=(compact?[2,3,3]:[2,3,4])[level];
    if(level)box(0,0,0,.038,.65,.038,0,'#52432d');
    for(let k=0;k<(compact?[1,6,14]:[1,8,31])[level];k++){
      const a=k*2.4,r=k===0?0:.19+.137*sin(k*7.1);
      const dx=r*cos(a),dz=r*sin(a),dy=k?.65+.18*cos(k*8.6):.69;
      if(k>0&&k<9&&level===2){
        const u:V3=[-.02,.24,0],v:V3=[.02,.24,.02];
        face(u,v,[dx+.018,dy,dz],[dx,dy,dz-.015],0,'#675338');
        face(v,u,[dx,dy,dz-.015],[dx+.018,dy,dz],0,'#675338');
      }
      const point=(i:number,j:number):V3=>{
        const a=i*2*PI/n,lat=j*PI/tiers;
        const radius=k===0?[.48,.274,.242][level]:(k<6?.217:.142)*(1+.39*sin(k*4));
        const rad=radius*sin(lat)*(1+.28*sin(3*a+4*k+j)+.09*cos(7*a+k));
        return [dx+rad*cos(a),dy-radius*.78*cos(lat)+.12*rad*cos(a*2),dz+rad*sin(a)];
      };
      const softFace=(a:V3,b:V3,c:V3,d:V3|null)=>{
        const fn=unit(cross(sub(b,a),sub(c,a)));
        const tint=paint('#ffffff');
        const cen:V3=[dx,dy-.10,dz];
        for(const p of d?[a,b,c,a,c,d]:[a,b,c]){
          const sn=unit(sub(p,cen));
          const bl=unit([fn[0]*.32+sn[0]*.68,fn[1]*.32+sn[1]*.68,fn[2]*.32+sn[2]*.68]);
          out.push(...p,...bl,...tint,3);
        }
      };
      for(let i=0;i<n;i++)for(let j=0;j<tiers;j++){
        const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
        if(j===0)softFace(a,d,c,null);
        else if(j===tiers-1)softFace(a,c,b,null);
        else softFace(a,d,c,b);
      }
    }
  }else if(shape==='person'){
    spire(.13,.166,.105,.64,8,undefined,5);spire(.77,.094,.09,.18,8,'#49311d',5);
    spire(.91,.163,0,.092,8,'#d2ab73',6);
    for(const s of [-1,1])box(.064*s,0,0,.06,.29,.09,8,'#332f2d');
  }else if(shape==='bird'){
    for(const s of [-1,1]){
      face([0,0,0],[s*.48,.125,-.14],[s*.36,.12,.16],[0,0,.11],9);
      face([s*.48,.125,-.14],[s*.94,.06,.07],[s*.36,.12,.16],null,9);
    }
  }else if(shape==='boat'){
    for(const side of [-1,1]){
      for(let k=0;k<6;k++){
        const pt=(t:number,h:number):V3=>[t,.015+.17*h+.64*t*t,side*(.36-.66*t*t)*(.72+.28*h)];
        const x=k/6-.5;face(pt(x,0),pt(x+1/6,0),pt(x+1/6,1),pt(x,1),0,'#633c24');
        face(pt(x,1),pt(x+1/6,1),[x+1/6,.185+.64*(x+1/6)**2,0],[x,.185+.64*x*x,0],0,'#98673c');
      }
    }
    box(-.1,.19,0,.54,.18,.62,0,'#8c6639');
    for(let i=0;i<12;i++){
      const p=(i:number,x:number):V3=>[x,.37+.47*sin(i*PI/12),.362*cos(i*PI/12)];
      face(p(i,-.4),p(i,.2),p(i+1,.2),p(i+1,-.4),0,'#b6905f');
    }
    for(let k=0;k<4;k++){
      const x=k*.18-.37;
      for(let i=0;i<6;i++){
        const pt=(u:number,j:number):V3=>[u,.375+.47*sin(j*PI/6),.365*cos(j*PI/6)];
        face(pt(x,i),pt(x+.011,i),pt(x+.011,i+1),pt(x,i+1),0,'#5e3d22');
      }
    }
    for(const s of [-1,1])face([-.23,.035,s*.38],[-1.15,.035,s*.96],[-.52,.035,s*.68],null,0,'#c4c5aa');
  }else if(shape==='ox'){
    box(0,.32,0,.68,.53,.62,0,'#48372b');box(0,.51,.38,.43,.39,.39,0,'#604632');
    for(const s of [-1,1]){box(.33*s,.78,.49,.45,.059,.062,0,'#c6b995');for(const t of [-1,1])box(.22*s,0,t*.24,.10,.49,.09,8,'#42362b');}
  }else if(shape==='field'){
    const n=[2,5,10][level];
    const point=(i:number,j:number):V3=>{
      const x=i/n-.5,z=j/n-.5;
      const edge=Math.max(abs(x),abs(z));
      const raised=edge>.49?.34:0;
      return [x+.012*sin(z*7.),.24+.12*sin(x*7.+z*4.2)+raised,z+.017*cos(x*6.)];
    };
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      face(point(i,j),point(i,j+1),point(i+1,j+1),point(i+1,j),4);
    }
  }else if(shape==='cone')spire(0,.5,.036,1,1,undefined,8);
  else box(0,0,0,1,1,1,4);
  return new Float32Array(out);
}

export function district(){
  let seed=979;
  function random(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;}
  const range=(a:number,b:number)=>a+random()*(b-a);
  const pick=(a:string[])=>a[Math.floor(random()*a.length)];
  const lots:Lot[]=[];
  function place(shape:Shape,x:number,y:number,z:number,w:number,h:number,d:number,c:string,angle=0,style=0){
    lots.push({shape,x,y:y+h/2,z,radius:Math.hypot(w,h,d)*.54,data:[x,y,z,w,h,d,...paint(c),angle,style,random()]});
  }
  const slab=(x:number,z:number,w:number,d:number,c:string,y=0,h=.075,angle=0,style=0)=>place('block',x,y,z,w,h,d,c,angle,style);
  const tree=(x:number,z:number,h:number)=>place('tree',x,0,z,h*range(.58,1.14),h,h*range(.61,.93),pick(greens),range(0,6),z>75?24:0);
  const house=(x:number,z:number,w:number,d:number,angle=0,grand=false,y=0)=>place(grand?'hall':'house',x,y,z,w,grand?w*.56:range(.48,.72)*Math.min(w,d*1.6),d,grand?glaze:pick(greys),angle);
  function tower(x:number,z:number,h:number){
    slab(x,z,h*.53,h*.51,stone,0,1.2);
    for(let j=0;j<7;j++){
      const w=h*(.42-.036*j),y=h*j*.123+1.2;
      slab(x,z,w*.59,w*.59,timber,y,h*.108);
      place('cone',x,y+h*.083,z,w,h*.082,w,glaze);
    }
    place('cone',x,h*.936,z,.68,h*.13,.68,'#b6945b');
  }
  const stone='#b1a58e';
  // The land continues well beyond the camera frustum; both edges disappear
  // through aerial perspective, not a painted horizon or a raised backdrop.
  slab(0,-24,530,144,'#beaf8b',-1,.977,0,1);
  slab(0,169,645,198,'#aaa578',-1,.965,0,1);
  slab(0,59,2200,23,'#728f88',-1,1.08,0,2);
  slab(0,-154,8.4,288,'#d6bc90',-.022,.04,0,3);
  // Large irregular wards split into walled plots; front shops, side rooms,
  // gardens and temples share streets, not a regular lattice of prefab roofs.
  function compound(x:number,z:number,w:number,d:number,angle:number,rank:number){
    const at=(u:number,v:number)=>[x+u*cos(angle)+v*sin(angle),z+v*cos(angle)-u*sin(angle)] as const;
    const half=w/2,deep=d/2;
    const hall=(u:number,v:number,b:number,l:number,turn=0,big=false)=>{
      const [a,q]=at(u,v);house(a,q,b,l,angle+turn,big);
    };
    const shrub=(u:number,v:number)=>{const [a,q]=at(u,v);tree(a,q,range(2.7,7.6));};
    const type=random();
    if(rank===2){
      slab(x,z,w-.3,d-.4,'#c6b797',-.024,.19,angle);
      hall(0,-d*.21,w*.59,d*.33,0,true);
      hall(0,d*.37,w*.31,d*.19);
      for(const s of [-1,1]) {hall(w*.38*s,d*.12,d*.49,w*.163,PI/2);shrub(w*.24*s,d*.05);}
    }else if(type<.14 && rank!==1){
      for(let k=0;k<7;k++)shrub(range(-.37,.37)*w,range(-.37,.37)*d);
    }else{
      const width=w*range(.56,.85),L=d*range(.29,.49);
      hall((random()-.5)*(w-width)*.69,-deep+L*.6,width,L);
      if(type<.46){
        hall(-.27*w,.21*d,.42*d,.33*w,PI/2);hall(.26*w,.24*d,.39*d,.34*w,PI/2);
      }else if(type<.81)hall(range(-.13,.13)*w,.29*d,w*.65,d*.31);
      else hall(.26*w,.21*d,d*.5,w*.29,PI/2);
      if(rank!==0||random()<.38)shrub(-.12*w,.07*d);
    }
    if(rank>0){
      for(const s of [-1,1]){
        const [a,b]=at(half*s,0);slab(a,b,.175,d,'#b3a48b',0,1.32,angle);
        const [u,v]=at(w*.318*s,deep);slab(u,v,w*.36,.21,stone,0,1.15,angle);
      }
    }
  }
  // Leave an unbroken corridor at x=0 for the western approach. Beyond the
  // inner wall roofs meet a different network of lanes, not an endless axis.
  const limits=[-9,-41,-76,-124,-170,-224,-288,-340,-413,-512,-640,-802];
  for(let j=0;j<limits.length-1;j++){
    const z0=limits[j],depth=z0-limits[j+1];
    const outer=j<6;
    for(const s of [-1,1]){
      let x=outer?7:range(1,11);
      const edge=305+abs(z0)*.69;
      while(x<edge){
        const w=range(26,71),a=(x+w*.5)*s;
        const far=abs(a)>165||j>4;
        const rows=max(1,Math.round(depth/range(far?20:13,far?27:21)));
        const bearing=range(-.16,.16);
        const monastery=random()<.105;
        if(monastery){
          compound(a,z0-depth/2,min(w-5,40),min(depth-6,39),bearing,2);
          if(random()<.22)tower(a+s*w*.36,z0-depth*.28,range(13,28));
        }else{
          for(let v=0;v<rows;v++){
            const n=max(1,Math.round(w/range(far?16:11,far?24:16)));
            for(let k=0;k<n;k++){
              const q=s*(x+2+(w-4)*(k+.5)/n),z=z0-2-(depth-4)*(v+.5)/rows;
              const B=(w-4)/n,D=(depth-4)/rows;
              if(far && abs(q)>170 && random()<.18)continue;
              if(far && (abs(z)>392||abs(q)>313)){
                house(q,z,B*.86,D*.72,bearing+(random()<.3?PI/2:0));
                if(random()<.24)tree(q+4,z+7,7);
              }else compound(q+range(-.48,.48),z+range(-.42,.42),B-.8,D-.6,bearing+range(-.04,.04),far?0:1);
            }
          }
        }
        x+=w+range(.9,4.5);
      }
    }
  }
  // Large open precincts break the roof carpet. Their courts are legible from
  // above, while smaller halls and trees still give the camera something to
  // discover on the descent.
  for(let i=0;i<17;i++){
    const x=range(-455,455),z=range(-734,-91),w=range(46,92),d=range(38,88);
    if(abs(x)<52||abs(z+287)<28)continue;
    compound(x,z,w,d,range(-.09,.09),2);
    if(random()<.46)slab(x+range(-8,8),z+range(-8,8),range(9,18),range(14,34),'#729794',.11,.025,range(-.08,.08),2);
  }
  // Several narrow water courses, each with its own banks and interruptions.
  for(let i=0;i<7;i++){
    const x=-470+i*148+range(-23,23);
    for(let j=0;j<4;j++){
      const z=-122-j*118+range(-8,8),w=range(3.1,6.2),d=range(49,92);
      slab(x+sin(j*1.8+i)*7,z,w,d,'#6b8f8a',-.02,.07,range(-.03,.03),2);
      for(const side of [-1,1])for(let k=0;k<3;k++)tree(x+side*(w*.5+range(3,7)),z+range(-d*.45,d*.45),range(3.7,8.5));
    }
  }
  // Profile of the western rampart, secondary towers and inner enclosure.
  function wall(a:number,b:number,z:number,h:number,thick:number,detailed:boolean){
    const length=b-a,x=(a+b)/2;
    slab(x,z,length,thick,ochre,0,h,0,4);slab(x,z,length,thick*.93,stone,h,.18);
    for(const s of [-1,1])slab(x,z+s*thick*.443,length,.29,brick,h,.68);
    if(detailed)for(let i=a+.47;i<b;i+=1.26)slab(i,z+thick*.444,.73,.37,brick,h+.62,.65);
  }
  for(const s of [-1,1]){
    wall(s<0?-335:15.8,s<0?-15.8:335,0,5.5,7.23,true);

    wall(s<0?-37:4.2,s<0?-4.2:37,45,4.3,4.5,true);
    slab(36*s,23.4,3.9,43,ochre,0,4.27,0,4);slab(36*s,23.4,4.06,43,brick,4.24,.4);
    for(let j=0;j<32;j++)slab(s*37.6,4+j*1.28,.44,.78,brick,4.6,.55);
    for(let j=0;j<4;j++)house(s*(61+j*69),0,10,5.6,0,true,5.6);
    slab(24*s,20,11.2,9.2,stone,0,1.4);house(24*s,20,10.7,7,0,true,1.4);
    for(let j=0;j<14;j++)tree(s*range(14,30),range(27,39),range(2.3,5.4));
    for(let j=0;j<180;j++){
      const x=s*range(41,320),z=range(9,44);
      if(j%7===0)house(x,z,range(5,9),4,range(-.22,.22));else tree(x,z,range(3,8.8));
    }
    for(let i=0;i<42;i++){
      const z=-11-i*3.39;
      if(i%5===0)tree(s*5.85,z,5.4);
      else if(random()>.17)place('roof',s*6,1.8,z,2.45,.75,2.26,pick(robes));
    }
  }
  tower(-94,-114,24);tower(107,-65,21);tower(47,-231,28);

  // A central opening through the outer barbican and bridge; no hall sits
  // on the road. Only the upper part of the outer gate spans the carriageway.
  house(0,45,12,6,0,true,4.31);
  slab(0,45,8.6,5.2,timber,3.81,.55);
  slab(0,45,9.1,5.35,'#95673a',4.20,.15);
  for(let i=0;i<17;i++)slab(-4+i*.5,45,.24,5.65,'#583320',4.02,.24);
  slab(0,54,8,87,'#cdbc97',-.012,.046,0,3);
  slab(0,59,8,23,'#b1946c',.02,.17,0,3);
  for(const s of [-1,1]){
    slab(s*3.83,59,.12,24,'#805137',.81,.128);
    slab(4.07*s,44.9,.33,5.25,'#624730',0,4.53);
    slab(s*3.81,45,.32,4.35,timber,0,4.3);
    slab(s*3.8,47.3,.93,.74,stone,0,.56);
    for(let j=0;j<4;j++)slab(s*3.83,49+j*6.52,.31,.31,'#9b6440',.16,1.06);
    for(let j=0;j<20;j++)slab(s*3.83,47+j*1.24,.15,.15,stone,.17,.84);
    slab(0,s<0?47.7:70.3,2170,1.4,stone,-.61,1.02);
    for(let j=0;j<34;j++){
      const x=range(9,260);
      for(let k=0;k<4;k++)tree(s*(x+range(-3,3)),range(72,78),range(2.7,7.8));
    }
  }
  // Outside the gate: north is left. Jinming Pool to the north of the road,
  // Qionglin Garden to its south. Banks and planting are not measured outlines.
  for(const s of [-1,1])for(let j=0;j<11;j++){
    const z=86+17*j;
    for(let x=5;x<355;){
      const w=range(11,36),u=x+w*.5;x+=w;
      // Keep agricultural field meshes clear of the Jinming Pool basin to avoid z-fighting.
      const px=s*u;
      if(((px+77)/49)**2+((z-119)/37)**2<1.08)continue;
      const c=pick(['#92914b','#968944','#a6a263','#81834c','#b6985d','#acac6d','#c1aa70']);
      place('field',px,-.012,z,w-.58,.18,range(14.6,16.2),c,range(-.035,.035),5);
      if(random()<.35 && (u>125||z>162))for(let q=0;q<4;q++)tree(s*(x+range(-.9,.9)),z+range(-8,7),range(1.8,4.9));
    }
  }
  // A lobed shore, pavilion and a long arched footbridge.
  for(let j=0;j<84;j++){
    const v=(j-41.5)/42,r=Math.sqrt(1-v*v),x=-77+3*sin(v*6);
    const w=88*r*(1+.065*sin(v*9)+.034*cos(v*17)),z=119+v*33;
    slab(x,z,w,.84,'#729794',.06,.045,0,2);
    for(const sign of [-1,1])if(random()<.72)tree(x+sign*(w*.5+range(0,3.7)),z,range(3,8));
  }
  for(let j=0;j<38;j++){
    const x=range(33,112),z=range(82,148);
    for(let i=0;i<5;i++)tree(x+range(-6,6),z+range(-4,4),range(3,10));
  }
  slab(-73,107,14,11,stone,.08,.38);house(-73,107,13,8,0,true,.46);
  for(let j=0;j<24;j++){
    const z=113+j*1.64,y=.23+1.62*sin(j*PI/23);
    slab(-73,z,3.58,1.68,'#b6956b',y,.24);
    for(const s of [-1,1]){
      slab(-73+s*1.65,z,.15,.15,timber,.07,y+1.07);
      slab(-73+s*1.65,z,.17,1.69,timber,y+1,.15);
    }
  }
  house(48,97,14,9,0,true);house(71,110,11,7,0,true);
  slab(0,166,10.3,180,'#cfb991',.045,.035,0,3);
  // Street frontage: irregular gaps for lanes and yards. Each rebuilt bay has
  // its own foundation, exposed posts and roof, independent of the old frame.
  for(const s of [-1,1]){
    for(let z=82;z<179;){
      const w=range(5.4,10.8),d=range(4.6,7.1),x=s*range(9.6,14),a=PI/2+range(-.17,.17);
      const h=range(3.6,6.4);
      place('house',x,0,z,w,h,d,pick(greys),a,20);
      if(random()<.76)place('house',x+s*9,0,z+1,w*.78,h*.78,d*.92,pick(greys),a+.08,20);
      const u=x+s*range(-.6,1.8),v=z+range(-.8,.8);
      place('house',u,0,v,w*.91,h*1.08,d,pick(greys),PI/2,21);
      for(const side of [-1,1])for(const e of [-1,1]){
        slab(u+side*d*.38,v+e*w*.365,.19,.19,'#69452b',0,h*.69,0,22);
        slab(x+side*range(1,2.6),z+e*range(1,3),range(.7,3.4),.24,'#583f2a',0,.18,range(-1.2,1.2),23);
      }
      if(random()<.74){
        const gap=range(4,10);tree(s*range(6.8,14.8),z+w*.5+gap*.45,range(4,8));z+=gap;
      }
      z+=w+1.65;
    }
    for(let i=0;i<65;i++){
      const x=s*range(16,64),z=range(82,154);
      slab(x,z,range(.5,2.4),range(.09,.57),pick([timber,brick,glaze]),0,.13,range(-1,1),23);
    }
  }
  for(let i=0;i<64;i++)place('person',(i%2?-1:1)*range(.32,1.28),.14,random()*154,1,1.25,1,pick(robes),0,i%2?1:-1);
  for(let i=0;i<8;i++)place('ox',i%2?2.6:-2.6,.1,random()*145,1.38,1.15,1.68,'#67422a',i%2?0:PI,i%2?1:-1);
  for(let i=0;i<7;i++)place('boat',i*46-155,.095,55+5*(i%2),7,1.9,1.65,timber,i%2?0:PI,i%2?1:-1);
  for(let j=0;j<13;j++)place('bird',j*2.86-42,18+random()*3,72-abs(5-j)*2,1,1,1,'#303632',-.35,1);
  // The greater city. Generate groups of transverse lanes and open courts,
  // leaving gaps for the waterway, the palace and both circuits of ramparts.
  const palace=(x:number,z:number)=>x>-456&&x< -108&&z< -839&&z> -1242;
  const rows=[-18,-98,-177,-238,-315,-422,-518,-605,-705,-785,-863,-991,-1110,-1221,-1328,-1412,-1495,-1602,-1697,-1773,-1895];
  for(let j=1;j<rows.length;j++){
    const d=rows[j-1]-rows[j]-13,z0=rows[j]+6;
    for(let x=-1060;x<1040;){
      const w=range(52,135),a=x;x+=w+range(5,20);
      if(abs(a+w*.5)<300&&z0> -790)continue;
      const park=random()<.13,rich=random()<.076;
      const n=Math.max(2,Math.round(w/range(14,25))),m=Math.max(2,Math.round(d/range(10,21)));
      const bearing=range(-.125,.125),ink=pick(greys);
      for(let k=0;k<n;k++)for(let v=0;v<m;v++){
        const u=a+(k+.5)*w/n,z=z0+(v+.5)*d/m;
        if(abs(u)>1062||palace(u,z)||u> -110&&abs(z+1041)<36||abs(u-493)<12||z> -780&&abs(u)<305+abs(z)*.69)continue;
        if(park||random()<.14){if(random()<.68)tree(u,z,range(6,14));continue;}
        if(rich&&k===1&&v===1){house(u,z,w/n*1.5,d/m*1.55,bearing,true);continue;}
        if(rich&&k<3&&v<3)continue;
        const turn=random()<.21;
        place('house',u+range(-1.5,1.5),0,z+range(-.9,.9),turn?d/m*.81:w/n*.90,range(5.8,11.9),turn?w/n*.71:d/m*.77,random()<.44?ink:pick(greys),bearing+(turn?PI/2:0));
      }
      if(random()<.067&&!palace(a,z0))tower(a,z0,range(24,48));
    }
  }
  // A north–south ceremonial precinct with successive halls and side courts.
  for(const s of [-1,1]){
    slab(-283+s*169,-1041,5,388,'#965338',0,8);
    slab(-283,-1041+s*191,342,6,'#a45d44',0,8);
    for(let j=0;j<4;j++){
      const x=-283+s*(38+j*36);
      for(let k=0;k<5;k++){
        const z=-1180+k*69;
        if(j===0){if(s===1){slab(-283,z,53,54,white,.02,1.5);house(-283,z,41,28,PI/2,true,1.5);}}
        else {house(x,z,31,18,PI/2,true);house(x+8,z+25,18,9);tree(x-11,z-18,11);}
      }
    }
    if(s===1){
      slab(-108,-1041,14,66,stone,.17,3.2);house(-108,-1041,54,24,PI/2,true,3.37);
      const bridge=channel(-1041);
      slab(bridge,-1041,2*riverWidth(-1041)+38,21,stone,.28,3.9);
      for(let x=-81;x<1064;x+=21){
        if(abs(x-bridge)<riverWidth(-1041)+17||abs(x-513)<22)continue;
        for(const d of [-1,1]){tree(x,-1041+d*15,9);house(x,-1041+d*26,16,9,0,x%7===0);}
      }
    }
    for(let i=0;i<10;i++){
      const z=-1910+192*(i+.5);
      slab(1080*s,z,17,187,ochre,0,12,0,4);slab(1080*s,z,14,187,brick,12,1.45);
      slab(1100*s,z,19,194,'#537572',-.5,.62,0,2);
      house(1080*s,z+78,19,13,PI/2,true,13);
    }
    slab(s*513,-1004,10,777,ochre,0,9,0,4);
    for(let j=0;j<8;j++)house(s*513,-665-j*96,15,10,PI/2,true,9);
  }
  for(const z of [0,-1916,-617,-1391]){
    const half=z===0||z===-1916?1080:515;
    const bends=z===0?[[-1080,-830,-7],[-830,-560,3],[-560,-390,-4],[335,670,-3],[670,1080,7]]:null;
    if(bends){
      for(const [a,b,shift] of bends){
        if(b-a<4)continue;
        const x=(a+b)/2;
        slab(x,z+shift,b-a-4,15,ochre,0,12+(abs(x)>700?2:0),0,4);
        slab(x,z+shift,b-a-4,14,brick,12+(abs(x)>700?2:0),1.1);
        for(let q=a+24;q<b-15;q+=38)slab(q,z+shift-7.6,.52,1.08,brick,13,.9);
        if(random()<.8)house(x,z+shift,range(18,29),12,0,true,abs(x)>700?15.1:13.1);
      }
    }else for(let a=-half;a<half;){
      const w=Math.min(56,half-a),x=a+w/2;a+=w;
      if(abs(x-channel(z))<44)continue;
      const h=half===1080?12:9;
      slab(x,z,w+.1,15,ochre,0,h,0,4);slab(x,z,w+.1,14,brick,h,1.1);
      if(random()<.37)house(x,z,20,13,0,true,h+1.1);
    }
  }
  // Broken front-wall silhouette, water-mouth structures and corner masses.
  for(const x of [-1030,-856,-704,-473,453,681,868,1035]){
    if(abs(x)<340)continue;
    const h=range(15,24),z=range(-3,4);
    slab(x,z,30,27,ochre,0,h,0,4);slab(x,z,29,25,brick,h,1.4);
    house(x,z,22,13,0,true,h+1.4);
  }
  for(const x of [-276,278]){
    slab(x,3,32,19,stone,.14,4.6);
    slab(x,0,25,8,timber,4.42,4.8);
    for(const side of [-1,1])slab(x+side*12,0,.55,15,brick,4.6,4.1);
  }
  // Small holdings on the plain, with orchard clusters, towpaths and bridges.
  for(let j=0;j<280;j++){
    const x=range(-2350,2350),z=range(-2800,1660);
    if(abs(x)<1120&&z<270&&z> -1960)continue;
    for(let i=0;i<range(6,24);i++){
      const u=x+range(-69,69),v=z+range(-36,36);
      if(random()<.31)house(u,v,range(10,24),9,range(-.4,.4));else tree(u,v,range(7,19));
    }
  }
  for(let z=-2520;z<1690;z+=range(6,24)){
    const x=channel(z),w=riverWidth(z);
    for(const s of [-1,1])if(random()<.72)tree(x+s*(w+range(7,15)),z,range(4,12));
    if(random()<.29)place('boat',x+range(-9,9),.24,z,15,4,5,'#845136',1.91);
  }
  for(const z of [-1722,-1350,-912,-483,-208,388,941]){
    const x=channel(z),w=riverWidth(z);
    slab(x,z,2*w+21,9,stone,.42,2.3);
    for(const s of [-1,1])slab(x,z+s*4,2*w+21,.6,timber,2.72,.91);
  }
  // Shelter belts follow meanders and old field margins, with discontinuous
  // crowns and occasional openings onto the river.
  for(let j=0;j<82;j++){
    const z0=range(230,1740),x0=range(-1960,1960),az=range(-1.5,1.5);
    for(let i=0;i<39;i++){
      const u=i*7+range(-4,4),v=37*sin(i*.14)+range(-18,18);
      const x=x0+u*cos(az)+v*sin(az),z=z0+v*cos(az)-u*sin(az);
      if(z<269||abs(x-(z-188)*.18*sin(.004*z))<13)continue;
      tree(x,z,range(8,23));
    }
  }
  for(let z=240;z<1730;z+=range(6,19)){
    const x=(z-188)*.18*sin(.004*z);
    if(random()<.84)tree(x+range(-19,-9),z,range(6,13));
    if(random()<.28)house(x+range(16,40),z,range(8,14),7,.1);
  }
  for(let j=0;j<185;j++){
    const south=random()<.5?1:-1,z=range(-1900,0),x=south*range(1120,1230);
    for(let k=0;k<range(4,12);k++){
      if(random()<.67)tree(x+range(-26,26),z+range(-27,27),range(7,18));else house(x+range(-22,22),z+range(-20,20),range(9,18),range(5,10),range(-.31,.31));
    }
  }
  for(let j=0;j<135;j++){
    const x=range(-1120,1120),z=range(78,197);
    if(abs(x)<133)continue;
    for(let k=0;k<7;k++)tree(x+range(-18,18),z+range(-17,17),range(6,16));
    if(random()<.88)house(x,z,range(8,18),range(6,9),range(-.26,.26));
  }
  for(let j=0;j<265;j++){
    const x=range(-1010,1010),z=range(-1890,-108);
    if(palace(x,z)||abs(x)<35||abs(x+273)<20||z> -410&&abs(x)<250)continue;
    for(let i=0;i<range(3,15);i++)tree(x+range(-27,27),z+range(-8,8),range(7,18));
  }
  for(const lot of lots){
    if(lot.shape==='house'&&lot.z< -112&&lot.data[1]===0&&Math.abs(lot.x-channel(lot.z))<268)lot.data[10]=30;
  }
  return lots.filter(lot=>{
    const {x,z,shape,data}=lot;
    if(z> -60&&z<220&&abs(x)<310||moving(shape)||data[4]<3||data[10]===4)return true;
    if(shape==='hall'||shape==='house'||shape==='tree'){
      if(abs(x-channel(z))<riverWidth(z)+5)return false;
      if(abs(z+1041)<14&&x> -90&&x<1070)return false;
    }
    return true;
  });
}
