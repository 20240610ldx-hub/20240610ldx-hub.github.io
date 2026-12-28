/** Workshop for the opening. The gate is a conjectural miniature, NOT a measured
 * plan. Measured spans and heights are local to their individual exhibits. */
import { cross, sub, unit, rgb, type V3 } from '../gl';

export enum Part { Plot, Piers, Doors, Tower, Roof, Road, Field, Spoil, Coin, Sherd, Travellers, Lintels, Crowd, Balcony, Truss, Bridge, Bank }
export enum Surface { Matt, Earth, Tile, Brick, Soil, Bronze, Glaze, Flag, Path, Bed, Wood, Track, Leaves, Gravel, Lamp, Stone, Water, Relief }
const { sin, cos, PI, abs } = Math;
const tau = 2*PI;
const clay='#ba8251', loess='#c69a64', brick='#8b8170', stone='#b5a68b', ink='#353532';
const teak='#87462f', dark='#55291f', lacquer='#a65435', gold='#e6b760', tile='#47585a', crest='#344346', pine='#596535';
const colours = new Map<string,V3>();
export type Model = { part:Part; vertices:Float32Array };

export function workshop() {
  let seed=1642;
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const pick=(xs:string[])=>xs[Math.floor(rand()*xs.length)];
  const models:Model[]=[];
  // Pack straight into typed pages instead of holding the whole city as boxed numbers.
  const page=new Float32Array(300000);
  let pages:Float32Array[]=[],used=0;
  function pack(part:Part) {
    const vertices=new Float32Array(pages.length*page.length+used);
    pages.forEach((slice,i)=>vertices.set(slice,i*page.length));
    vertices.set(page.subarray(0,used),pages.length*page.length);
    models.push({part,vertices});pages=[];used=0;
  }
  function face(a:V3,b:V3,c:V3,d:V3|null,col:string,mat=Surface.Matt,light=1) {
    const normal=unit(cross(sub(b,a),sub(c,a)));
    if(!colours.has(col)) colours.set(col,rgb(col));
    const [r,g,k]=colours.get(col)!;
    for(const v of d?[a,b,c,a,c,d]:[a,b,c]) {
      if(used===page.length){pages.push(page.slice());used=0;}
      page[used++]=v[0];page[used++]=v[1];page[used++]=v[2];
      page[used++]=normal[0];page[used++]=normal[1];page[used++]=normal[2];
      page[used++]=r*light;page[used++]=g*light;page[used++]=k*light;page[used++]=mat;
    }
  }
  function box(x:number,y:number,z:number,w:number,h:number,l:number,col:string,mat=Surface.Matt, taper=0) {
    const p=(i:number,j:number,k:number):V3=>[x+i*(w/2-j*taper),y+j*h,z+k*(l/2-j*taper)];
    for(const s of [-1,1]) {
      face(p(-s,0,s),p(s,0,s),p(s,1,s),p(-s,1,s),col,mat);
      face(p(s,0,s),p(s,0,-s),p(s,1,-s),p(s,1,s),col,mat);
    }
    face(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),col,mat);
    face(p(1,0,1),p(-1,0,1),p(-1,0,-1),p(1,0,-1),col,mat);
  }
  function rod(a:V3,b:V3,r:number,col:string,n=5,end=r,mat=Surface.Matt) {
    const axis=unit(sub(b,a)), u=unit(cross(axis, abs(axis[1])>.9?[1,0,0]:[0,1,0])), v=cross(axis,u);
    const edge=(o:V3,t:number,R:number)=>o.map((q,j)=>q+R*(u[j]*cos(t)+v[j]*sin(t))) as V3;
    for(let i=0;i<n;i++) {
      const t=tau*i/n,s=tau*(i+1)/n;
      const p=edge(b,t,end),q=edge(b,s,end);
      face(edge(a,t,r),edge(a,s,r),q,p,col,mat);
      face(b,p,q,null,col,mat);
    }
  }
  function blob(x:number,y:number,z:number,w:number,h:number,l:number,col:string,mat=Surface.Matt) {
    const pt=(t:number,a:number):V3=>[x+cos(t)*cos(a)*w,y+h*sin(a),z+sin(t)*cos(a)*l];
    for(let j=0;j<3;j++)for(let i=0;i<5;i++) {
      const a=-PI/2+j*PI/3, b=a+PI/3,t=i*tau/5,s=t+tau/5;
      const light=.86+rand()*.18;
      if(j===2) face(pt(t,a),pt(t,b),pt(s,a),null,col,mat,light);
      else face(pt(t,a),pt(t,b),pt(s,b),j===0?null:pt(s,a),col,mat,light);
    }
  }
  // A kiln-fired hip roof. Separate pans, rounded tile rolls, drip ends and
  // ridges all follow the same rise of the four corners.
  function roof(y:number,w:number,d:number,h:number,ridge:number) {
    for(let f=0;f<4;f++) {
      const end=f%2===1, sign=f<2?1:-1, span=end?d:w, runs=Math.ceil(span*2/.205);
      const point=(u:number,t:number,extra=0):V3=>{
        const a=abs(u),bend=.76*a**5*(1-t)**2;
        const x=(1-t)*w+t*ridge,z=(1-t)*d;
        return [sign*x*(end?1:u),y+h*(.56*t+.44*t*t)+bend+extra,sign*z*(end?-u:1)];
      };
      for(let i=0;i<runs;i++) {
        const u=2*i/runs-1, v=2*(i+1)/runs-1;
        const grey=pick([tile,'#435557','#4d5e60','#516266','#465757']);
        for(let j=0;j<7;j++) {
          const a=j/7,b=(j+1)/7;
          face(point(u,a),point(v,a),point(v,b),point(u,b),grey,Surface.Tile);
          face(point(u,a,-.19),point(v,a,-.19),point(v,b,-.19),point(u,b,-.19),dark,Surface.Wood);
          if(j<6||!end) rod(point(u,a),point(u,b),.048,grey,4,.044);
        }
        face(point(u,0),point(v,0),point(v,0,-.22),point(u,0,-.22),crest);
        face(point(u,0,-.22),point(v,0,-.22),point(v,0,-.32),point(u,0,-.32),teak);
        rod(point(u,0,-.06),point(u,-.014,-.06),.065,'#657476',6);
        if(i%2===0) rod(point(u,.33,-.3),point(u,.006,-.28),.058,clay,4);
      }
      for(let j=0;j<12;j++) {
        const edge=(n:number)=>point(1,n/12,.08+.32*Math.max(0,1-n/2)**2);
        rod(edge(j),edge(j+1),.115,crest,6);
      }
      for(let j=1;j<=4;j++) rod(point(.998,j*.052,.12),point(.998,j*.052,.43),.113,'#62726c',6,.045);
      rod(point(1,.04,.18),point(1,-.04,.54),.12,crest,6,.045);
    }
    box(0,y+h,0,ridge*2+.43,.3,.31,crest);
    box(0,y+h+.24,0,ridge*2+.55,.14,.38,tile);
    for(const s of [-1,1]) {
      rod([s*(ridge-.63),y+h+.23,0],[s*(ridge+.27),y+h+.62,0],.2,crest,7,.34);
      rod([s*(ridge+.17),y+h+.56,0],[s*(ridge+.42),y+h+1.26,0],.34,crest,7,.045);
      rod([s*(ridge+.25),y+h+.54,0],[s*(ridge-.02),y+h+.99,0],.24,tile,6,.1);
    }
  }
  function lantern(x:number,y:number,z:number) {
    rod([x,y,z],[x,y-.36,z],.018,dark);
    blob(x,y-.55,z,.205,.29,.205,'#ef6418',Surface.Lamp);
    for(const dy of [-.81,-.29])rod([x,y+dy,z],[x,y+dy+.044,z],.104,ink,8);
    rod([x,y-.81,z],[x,y-1.06,z],.012,lacquer,4,.044);
  }
  function storey(y:number,w:number,d:number,h:number,n:number) {
    box(0,y,0,w*2-.35,h-.14,d*2-.35,dark,Surface.Wood);
    for(let f=0;f<4;f++) {
      const side=f%2, sign=f<2?1:-1, a=side?d:w,b=side?w:d,count=side?3:n;
      const bar=(x:number,v:number,z:number,L:number,H:number,D:number,col:string)=>
        box(sign*(side?b+z:x),y+v,sign*(side?-x:b+z),side?D:L,H,side?L:D,col,Surface.Wood);
      const pitch=2*a/count;
      for(let i=0;i<=count;i++) {
        const x=-a+i*pitch;
        if(!side)lantern(sign*x,y+h-.16,sign*(b+1.35));
        bar(x,0,0,.23,h,.23,teak);bar(x,0,.02,.3,.14,.32,stone);
        bar(x,h-.64,.03,.28,.19,.27,gold);
        // Three progressively projecting bracket arms.
        for(let j=0;j<3;j++) {
          bar(x,h-.54+j*.185,.17+j*.15,.48+j*.38,.12,.25,j===1?'#50706b':teak);
          bar(x,h-.62+j*.185,.17+j*.15,.17,.14,.68,teak);
        }
        if(i===count) continue;
        for(let k=0;k<4;k++) {
          const c=x+pitch*(k+.5)/4;
          bar(c,0,-.14,pitch/4-.035,h-.68,.08,teak);
          bar(c,.69,-.087,pitch/4-.10,h-1.47,.034,'#292722');
          for(let j=-1;j<=1;j++)bar(c+j*.105,.69,-.06,.024,h-1.46,.04,clay);
        }
        for(let j=0;j<4;j++)bar(x+pitch/2,.73+j*(h-1.6)/3,-.045,pitch-.18,.025,.035,clay);
      }
      bar(0,h-.77,0,2*a+.4,.12,.28,lacquer);
      bar(0,h-.14,.66,2*a+1.7,.21,.23,teak);
      bar(0,h-.19,.78,2*a+1.73,.044,.04,gold);
      for(const v of [.18,.63])bar(0,v,.83,2*a+1.78,.07,.09,lacquer);
      for(let j=0;j<=count*5;j++)bar((2*j/(count*5)-1)*(a+.82),0,.83,.074,j%5===0?.87:.64,.075,teak);
    }
  }
  function flag(x:number,y:number,z:number,h:number) {
    rod([x,y,z],[x,y+h,z],.05,dark,6,.03);
    rod([x,y+h,z],[x,y+h+.28,z],.075,gold,5,.005);
    for(let i=0;i<19;i++) {
      const p=(j:number,b:number):V3=>[x+j*.099,y+h-.12-b*(1.24-.014*j)+.11*sin(j*.4)-.013*j,z+.14*sin(j*.5)];
      face(p(i,0),p(i+1,0),p(i+1,1),p(i,1),i===16?gold:'#98462a',Surface.Flag);
    }
  }
  function tree(x:number,z:number,height:number) {
    const lean=rand()*.8-.4;
    rod([x,0,z],[x+lean,height*.81,z],.16,ink,6,.045);
    for(let i=0;i<14;i++) {
      const t=i*2.4,q=i/14,h=height*(.32+q*.58),w=height*(.12+.28*(1-q))*(.6+.5*rand());
      const a=x+cos(t)*w+lean,b=z+sin(t)*w;
      rod([x+lean*h/height,h-.24,z],[a,h+.25,b],.056,ink,4,.019);
      const colour=pick(['#657435','#889346','#999240','#5c6c30','#596c33']);
      for(let j=0;j<10;j++){
        const r=rand()*.144*height,u=rand()*tau;
        blob(a+r*cos(u),h+.37+rand()*.35-r*.17,b+r*sin(u),.25+rand()*.22,.18+rand()*.19,.32,colour,Surface.Leaves);
      }
    }
  }
  function person(x:number,z:number,y=0,survey=false) {
    const coat=survey?'#de5425':pick([teak,'#eee1b1','#4c6264','#566879','#bd8242']);
    for(const s of [-1,1]) rod([x+s*.09,y,z+s*.08],[x+s*.07,y+.48,z],.05,ink);
    rod([x,y+(survey?.41:.19),z],[x,y+.94,z],.18,coat,7,.135);
    blob(x,y+1.055,z,.103,.14,.107,'#89503a');
    rod([x,y+1.13,z],[x,y+1.24,z],.21,survey?'#faf2db':'#cfa258',8,.07);
    for(const s of [-1,1])rod([x+s*.1,y+.89,z],[x+s*.18,y+.54,z+.09],.069,coat);
  }
  function cart(x:number,z:number) {
    box(x,.54,z,1.16,.14,2,dark);box(x,.69,z,1.05,.37,1.65,clay);
    for(const s of [-1,1]) {
      const p=(a:number,r:number):V3=>[x+s*.67,.48+r*cos(a),z+r*sin(a)];
      for(let k=0;k<16;k++) {
        rod(p(k*PI/8,.46),p((k+1)*PI/8,.46),.045,dark);
        rod(p(k*PI/8,0),p(k*PI/8,.46),.019,dark,4);
      }
      rod([x+s*.41,.58,z],[x+s*.41,.77,z+2.7],.038,dark);
    }
    for(let k=0;k<16;k++) {
      const p=(i:number,t:number):V3=>[x+cos(i*PI/16)*.61,1.02+sin(i*PI/16)*.6,z+t];
      face(p(k,-.94),p(k+1,-.94),p(k+1,.94),p(k,.94),'#d5b783');
      for(const t of [-.85,0,.85])rod(p(k,t),p(k+1,t),.023,dark,4);
    }
    person(x,z+2.49);
  }
  // The three routes cross a continuous ground plane. Wear is illustrative.
  box(0,-3.8,0,32,3.79,19,loess,Surface.Earth);
  box(0,-.055,0,32,.05,19,loess,Surface.Path);
  for(const x of [-5.6,0,5.6]){
    const tread=(i:number,j:number):V3=>{
      const z=j*.5,u=i/12,drift=.09*sin(z*.5+x)+.035*cos(z*1.3);
      const groove=Math.exp(-(((abs(u-drift)-.68)/.119)**2));
      return [x+u,.068-.047*groove-.023*abs(u)+.006*sin(3*u+z),z];
    };
    for(let i=-18;i<18;i++)for(let j=-19;j<19;j++){
      const a=tread(i,j),b=tread(i+1,j);
      const wear=1-Math.min(1,Math.max(0,(Math.min(a[1],b[1])-.007)/.036));
      face(a,tread(i,j+1),tread(i+1,j+1),b,'#d6b67e',Surface.Path,
        (.95+.048*sin(i*.47+j*.32)-.24*wear)*(1-.17*(abs(j)<8?1:0)));
    }
    for(const z of [-4.27,4.27])for(let i=-2;i<=2;i++)
      box(x+i*.55,0,z,.535,.083+.012*cos(i),.24,'#91806a',Surface.Brick);
  }
  for(const s of [-1,1]) {
    tree(s*13.8,s*6,4.8);tree(s*11.4,s*7.4,3.35);tree(s*14.7,-s*6.8,4.2);
    for(let j=0;j<33;j++)blob(s*(10+rand()*5.5),.06,(rand()>.5?-1:1)*(4.4+rand()*4.5),rand()*.62,.12+rand()*.34,.46,pick([pine,'#9f904f','#858349']));
  }
  pack(Part.Plot);
  for(const s of [-1,1]) {
    // Outer shoulders, battered earth with stone plinths and protective brick courses.
    box(s*11.58,0,0,8.82,5.05,7.7,loess,Surface.Earth,.52);
    box(s*11.58,0,0,8.88,.62,7.77,brick,Surface.Brick,.07);
    box(s*11.58,4.92,0,7.98,.24,6.93,brick,Surface.Brick);
    box(s*2.83,0,0,2.41,5.17,8.06,clay,Surface.Earth,.07);
    for(const t of [-1,1]) {
      box(s*2.83,0,t*3.97,2.42,4.85,.24,stone,Surface.Brick);
      box(s*12.44,5.1,t*3.17,6.19,.54,.36,brick,Surface.Brick);
      for(let i=0;i<5;i++){
        box(s*(9.8+i*1.26),5.61,t*3.17,.81,.72,.38,brick,Surface.Brick);
        box(s*(9.8+i*1.26),6.31,t*3.17,.9,.1,.46,crest);
      }
    }
  }
  pack(Part.Piers);
  for(const x of [-5.6,0,5.6]) {
    const w=x?1.55:1.64;
    for(const s of [-1,1]) {
      for(let j=0;j<=5;j++) {
        const z=j*1.62-4.05;
        rod([x+s*(w-.11),0,z],[x+s*(w-.11),4.42,z],.14,teak,8,.14,Surface.Wood);
        if(j<5){
          box(x+s*(w-.04),.14,z+.81,.11,.38,1.62,stone,Surface.Brick);
          box(x+s*(w-.10),3.92,z+.81,.22,.2,1.62,dark,Surface.Wood);
          for(let k=0;k<6;k++)box(x+s*(w-.035),.52,z+.135+k*.27,.069,3.4,.257,
            k%3===1?'#815039':'#975b3c',Surface.Wood);
        }
        box(x+s*(w-.11),0,z,.38,.33,.39,brick,Surface.Brick);
        box(x+s*(w-.22),3.97,z,.64,.22,.32,teak);
        box(x+s*(w-.22),4.18,z,.89,.18,.38,dark);
      }
      box(x+s*(w-.32),0,-1,.12,4.09,2.73,teak,Surface.Wood);
      for(let j=0;j<5;j++)box(x+s*(w-.32),.38+j*.74,-1,.165,.09,2.8,dark);
      // Rings and horizontal fittings on the open leaves.
      for(let j=0;j<4;j++)for(let k=0;k<7;k++)
        rod([x+s*(w-.32),.71+j*.75,.19-.367*k],[x+s*(w-.45),.71+j*.75,.19-.367*k],.041,gold,5,.02);
    }

  }
  for(const s of [-1,1]){
    for(const t of [-1,1])flag(s*11.7,5.18,t*2.65,3.85);
    for(const t of [-1,1]){
      // A plank sign on each wing, with a wind-bell hanging from the small eaves.
      for(let k=0;k<3;k++)box(s*(9.8+k*1.2),4.62,t*3.54,.42,.45,.36,dark);
      for(let j=0;j<2;j++)person(s*(10.3+j*2.85),t*1.66,5.16);
    }
  }

  pack(Part.Doors);
  box(0,5.08,0,19.45,.48,8.83,stone,Surface.Brick);
  box(0,5.48,0,19.7,.15,9.16,brick);
  storey(5.63,8.4,3.57,2.94,7);
  roof(8.55,10.4,5.55,1.78,5.5);
  pack(Part.Tower);
  roof(12.1,8.67,4.48,3.12,5.1);
  pack(Part.Roof);
  // Cross-sections of resurfacing, with no calendar assigned to an interface.
  // The displayed lower bound refers only to the centre of the road.
  const rut=(x:number,z:number)=>{
    const centre=x<0?-1.99+.12*sin(.36*z):2.52+.17*sin(.29*z+1.2);
    return Math.exp(-(((abs(x-centre)-.62)/.18)**2));
  };
  const ground=(x:number,z:number)=>{
    const g=abs(x+.41*sin(.27*z)+.21*sin(.63*z));
    const crown=5.28*Math.max(0,Math.min(1,(12.35-g+.55*sin(x*.9+z*.27))/6.54));
    const wash=.075*sin(z*.68+x*.54)+.044*sin(x*2.14+z)+.025*sin(z*1.73+x*.29);
    return Math.max(.002,crown-.004*x*x+wash-.136*rut(x,z));
  };
  const edge=(i:number,j:number):V3=>[i/6,ground(i/6,j/2),j/2];
  const strata=['#a7784d','#90603f','#bc9059','#cda069','#966b49','#aa7953','#bc905c','#845f42','#c09b66','#98714d','#d7b482'];
  const levels=[0,.154,.193,.25,.37,.395,.57,.67,.705,.82,.94,1];
  function contact([x,y,z]:V3,k:number):V3{
    const t=levels[k],u=x+.28*z;
    const drift=.23*sin(.49*u+5*t)+.105*cos(1.24*u-3*t)+.058*sin(u*2.7+8*t);
    const pinch=.21*Math.exp(-(((u-3+9*t)/2.6)**2));
    const worn=Math.max(0,Math.min(1,(abs(x)-4)/6));
    const layer=t+t*(1-t)*(drift-pinch);
    return [x,y*Math.max(0,layer-worn*.55*(1-layer)),z];
  }
  for(let i=-78;i<78;i++){
    for(let j=-19;j<19;j++){
      const a=edge(i,j),b=edge(i,j+1),c=edge(i+1,j+1),d=edge(i+1,j);
      const x=(a[0]+d[0])*.5,z=(a[2]+b[2])*.5;
      const shoulder=abs(x+.4*sin(z))>5.15;
      const tone=(.98+.055*cos(.86*x+z*.37)+.025*sin(i*17+j*29))*(1-.32*rut(x,z));
      face(a,b,c,d,shoulder?'#b08754':'#dab37a',Surface.Gravel,tone);
    }
    for(const j of [-19,19]){
      const a=edge(i,j),b=edge(i+1,j);
      for(let k=0;k<strata.length;k++){
        const v=[contact(a,k),contact(b,k),contact(b,k+1),contact(a,k+1)] as const;
        if(v[0][1]===v[3][1]&&v[1][1]===v[2][1])continue;
        if(v[0][1]===v[3][1])face(v[0],v[1],v[2],null,strata[k],Surface.Track);
        else if(v[1][1]===v[2][1])face(v[0],v[1],v[3],null,strata[k],Surface.Track);
        else if(j>0)face(...v,strata[k],Surface.Track);
        else face(v[1],v[0],v[3],v[2],strata[k],Surface.Track);
      }
    }
  }
  // Eroded margins and occasional brick fragments exposed in the cut.
  for(let i=0;i<72;i++){
    const x=rand()*18-9,z=9.48,y=ground(x,z)*(.08+rand()*.83);
    box(x,y,z,.065+rand()*.29,.03+rand()*.055,.09,pick(['#513f31','#9f5a39','#d9b784']),Surface.Brick);
  }
  for(let j=0;j<115;j++){
    const z=rand()*18-9,x=(rand()>.5?1:-1)*(5.2+rand()*6.8),y=ground(x,z);
    if(j%3)blob(x,y,z,.17+rand()*.33,.12+rand()*.28,.28,pick([pine,'#858641','#988346']),Surface.Leaves);
    else box(x,y-.04,z,.12+rand()*.23,.095,.26,pick([brick,'#a76442','#7d6851']),Surface.Brick,.02);
  }
  pack(Part.Road);
  // T1. The front face covers exactly 46 x 13 in model coordinates.
  box(0,-13,0,46,13,8,'#fff',Surface.Bed);
  for(let i=0;i<10;i++) {
    const x=-21+i*4.64;
    rod([x,0,2.98],[x,.77,2.98],.042,teak);
    if(i<9)for(let k=0;k<5;k++){
      const q=(n:number):V3=>[x+4.64*n/5,.69-.125*sin(n*PI/5),2.98];
      rod(q(k),q(k+1),.018,'#fff1c7',4);
    }
  }
  for(const x of [-19.5,-17,15,18.6,21])tree(x,-2,2.3+rand()*3.3);
  for(let j=0;j<390;j++) {
    const x=rand()*45-22.5,z=rand()*7.6-3.8;
    if(abs(x)<4)continue;
    rod([x,0,z],[x+.06,.1+rand()*.36,z],.039,pick([pine,'#9f904f','#858349']),3,.005);
  }
  for(let j=0;j<14;j++)box(.82,j*.2,1.93,.09,.2,.09,j%2?lacquer:'#fff4d6');
  person(1.22,1.89,0,true);person(-7,1.15,0,true);
  pack(Part.Field);
  box(0,-13,7.02,46,13,6.04,loess,Surface.Soil);
  pack(Part.Spoil);
  specimens();
  cart(-2,-3.4);
  for(let i=0;i<10;i++)person(1.7+rand()*2.23,rand()*15-7.5);
  for(const s of [-1,1])for(let j=0;j<6;j++) {
    const x=s*(5.5+rand()*.18),z=-8+j*3.15;
    rod([x,-.12,z],[x,.46,z],.054,dark);
  }
  pack(Part.Travellers);
  for(const x of [-5.6,0,5.6]) {
    const w=x?1.55:1.64;
    for(const s of [-1,1]) {
      for(const sign of [-1,1])lantern(x+sign*1.16,4.32,s*4.35);
      box(x,4.27,s*4.05,w*2+.03,.45,.32,teak);
      box(x,4.62,s*4.05,w*2+.12,.07,.38,gold);
    }
    box(x,4.38,0,2*w+.04,.78,8.14,dark,Surface.Wood);
    for(let k=0;k<11;k++)box(x,5.13,k*.736-3.7,2*w,.08,.708,teak,Surface.Wood);
  }
  pack(Part.Lintels);
  cart(-.62,5.52);person(.96,-6.39);
  for(const s of [-1,1]) {
    for(let j=0;j<5;j++)person(s*(3.32+rand()*3.3),s*(4.8+rand()*3.9));
    person(s*1.17,s*4.86);
  }
  pack(Part.Crowd);
  box(0,9.35,0,14.57,.21,6.99,teak,Surface.Wood);
  storey(9.37,6.42,2.65,2.77,5);
  pack(Part.Balcony);
  // Expose the tie beams, purlins and raking rafters when the upper roof lifts.
  for(const s of [-1,1]) {
    for(let k=0;k<5;k++) {
      const t=k/5,y=12.05+3.12*(.56*t+.44*t*t);
      box(0,y-.14,s*(1-t)*4.4,16.35-6.2*t,.135,.14,teak,Surface.Wood);
    }
  }
  for(let j=-3;j<=3;j++) {
    const x=j*1.65;
    box(x,11.68,0,.23,.25,6.55,teak,Surface.Wood);
    for(let k=0;k<3;k++) {
      box(x,11.91+k*.84,0,.2,.2,5.6-1.76*k,teak,Surface.Wood);
      for(const s of [-1,1])box(x,12.1+k*.84,s*(1.68-.78*k),.15,.68,.16,dark,Surface.Wood);
    }
    box(x,14.4,0,.14,.43,.14,teak,Surface.Wood);
  }
  box(0,14.78,0,10.16,.21,.25,teak,Surface.Wood);
  pack(Part.Truss);

  // The trial section gives a 5.8 m clear span, a 3.7 m rise and 2.88 m
  // exposed below springing. The curvature, course lengths and water are illustrative.
  const spring=2.88,span=2.9,rise=3.7,deck=7.62,half=6.25,depth=2.1;
  const slate=['#827d71','#928977','#716f66','#a4947d','#888271','#958f80'];
  const ashlar=()=>pick(slate);
  const arc=(a:number,r:number,z:number):V3=>[(span+r)*cos(a),spring+(rise+r)*sin(a),z];
  const rings=[0,.32,.56,.81];
  for(let layer=0;layer<3;layer++){
    const n=34+layer*4,lo=rings[layer],hi=rings[layer+1];
    for(let i=0;i<n;i++){
      const a=PI*i/n,b=PI*(i+1)/n;
      for(const side of [-1,1]){
        const z=side*(depth+.046+(.022*rand())+(layer===0?.064:0));
        const c=ashlar();
        const wedge=(a1:number,b1:number,inset:number,at:number,colour:string)=>
          face(arc(a1,lo+inset,at),arc(a1,hi-inset,at),arc(b1,hi-inset,at),arc(b1,lo+inset,at),colour,Surface.Stone);
        wedge(a,b,0,z-side*.012,'#453e34');
        wedge(a+.0026,b-.0026,.009,z,c);
      }
      if(layer===0)for(let j=0;j<10;j++){
        const z=-2.23+j*.446;
        face(arc(a,0,z),arc(b,0,z),arc(b,0,z+.446),arc(a,0,z+.446),ashlar(),Surface.Stone,.54+.26*abs(j-4.5)/4.5);
      }
    }
  }
  // Clip each row of masonry to the OUTSIDE of the vault. Leave the
  // entire intrados open, including the view along the river.
  const abut=(y:number)=>3.68*Math.sqrt(Math.max(0,1-((y-spring)/4.48)**2));
  for(const side of [-1,1]){
    for(let j=0;j<9;j++){
      const y=j*.32;
      box(side*(half+span)/2,y,0,half-span,.32,depth*2,ashlar(),Surface.Brick);
      for(let k=0;k<6;k++)box(side*(span+.019),y,-1.75+.7*k,.039,.308,.691,ashlar(),Surface.Stone);
    }
    for(let row=0;row<19;row++){
      const y0=row<9?row*.32:spring+(row-9)*(deck-spring)/10;
      const y1=row<9?y0+.32:spring+(row-8)*(deck-spring)/10;
      for(const front of [-1,1]){
        const z=front*(depth+.008);
        // Split the row at the curve, keeping the partial brick at each jamb.
        const start=(y:number)=>row<9?span:abut(y);
        const course=(left:number,right:number,low:number,high:number,d:number,c:string)=>{
          const n=row<9?1:12;
          for(let h=0;h<n;h++){
            let y=low+(high-low)*h/n;
            const t=low+(high-low)*(h+1)/n;
            if(right<=start(t))continue;
            if(right<=start(y))y=spring+4.48*Math.sqrt(1-(right/3.68)**2);
            const a:V3=[side*Math.max(left,start(y)),y,d],b:V3=[side*right,y,d];
            const u:V3=[side*Math.max(left,start(t)),t,d],v:V3=[side*right,t,d];
            if(abs(a[0]-b[0])<.00001)face(u,b,v,null,c,Surface.Stone);
            else face(a,b,v,u,c,Surface.Stone);
          }
        };
        course(0,half,y0,y1,z,'#50483f');
        for(let x=start(y1);x<half-.03;){
          const end=Math.min(half,x+.45+rand()*.57);
          course(x+.008,end-.008,y0+.008,y1-.008,z+front*(.015+.009*rand()),ashlar());
          x=end;
        }
      }
    }
    box(side*(half-.12),spring,0,.24,deck-spring,depth*2,'#786956',Surface.Brick);
    box(side*4.57,spring-.09,0,3.36,.14,4.42,'#b2a688',Surface.Stone);
    box(side*4.59,0,0,3.32,.37,4.37,'#555644',Surface.Stone);
  }
  box(0,deck-.18,0,half*2,.22,4.4,'#574f43',Surface.Stone);
  for(let j=0;j<6;j++)for(let i=0;i<10;i++){
    const x=-half+(i+.5)*1.25,z=(j-2.5)*.75;
    box(x,deck,z,1.237,.19+rand()*.022,.737,pick(['#817f73','#77796f','#969486','#a09986']),Surface.Stone,.016);
  }
  // A thin slice of water through the arch. No hydrometric scale is implied.
  box(0,-.46,0,half*2,.46,8.1,'#69523e',Surface.Earth);
  const wave=(x:number,z:number):V3=>{
    const ripple=.009*sin(8*z+1.9*x+sin(2*x))+.005*cos(21*z-3*x+sin(3*z))+.003*sin(33*z+11*x);
    return [x,.18+ripple*Math.min(1,(half-abs(x))*5,(4.05-abs(z))*5),z];
  };
  for(let i=-40;i<40;i++)for(let j=-27;j<27;j++){
    const x=i*half/40,z=j*.15;
    face(wave(x,z),wave(x,z+.15),wave(x+half/40,z+.15),wave(x+half/40,z),'#477d77',Surface.Water,
      (.91+.06*sin(7*z+x*.6+sin(3*x))+.085*rand())*(.51+.49*Math.min(1,abs(z)/2.85)));
  }
  for(const side of [-1,1]){
    box(0,0,side*4.04,half*2,.179,.02,'#284f49',Surface.Water);
    box(side*(half-.01),0,0,.02,.179,8.1,'#284f49',Surface.Water);
  }
  pack(Part.Bridge);

  // North bank, on its own base. The lower two metres are uncarved.
  // Sixteen courses share the remaining 3.3 metres of the 5.3 m facing.
  box(0,0,-.78,9.1,5.29,1.45,'#5d5446',Surface.Stone);
  for(let j=0;j<22;j++){
    const carved=j>=6,h=carved?3.3/16:2/6,y=carved?2+(j-6)*h:j*h;
    let x=-4.55;
    while(x<4.549){
      const width=4.55-x<1.78?4.55-x:.79+.86*rand(),d=.54+.026*rand();
      box(x+width/2,y+.005,-d/2,width-.011,h-.01,d,ashlar(),carved?Surface.Relief:Surface.Stone);
      x+=width;
    }
  }
  pack(Part.Bank);
  return models;

  function specimens() {
    // A generic cash coin: neither an inscription nor a die attribution is invented.
    const patina='#736544',lip='#ab9156';
    for(let j=0;j<128;j++) {
      const point=(index:number,r:number,y:number):V3=>{
        const t=tau*index/128;
        const radius=r<0?-r/Math.max(abs(sin(t)),abs(cos(t))):r;
        return [cos(t)*radius,y,sin(t)*radius];
      };
      const profile=[[-.21,-.077],[-.21,.078],[-.253,.08],[-.266,.047],[.87,.047],[.89,.082],[.98,.082],[1,.059],[1,-.06],[.98,-.082],[.89,-.082],[.87,-.05],[-.266,-.05],[-.253,-.08],[-.21,-.077]];
      for(let k=1;k<profile.length;k++) {
        const [r,y]=profile[k-1],[s,v]=profile[k];
        face(point(j,r,y),point(j+1,r,y),point(j+1,s,v),point(j,s,v),k===4||k===12?patina:lip,Surface.Bronze);
      }
    }
    pack(Part.Coin);
    const bounds=Array.from({length:33},()=>rand()*.064);
    const piece=(i:number,j:number,b:number):V3=>{
      const u=i/32,v=j/20;
      const x=(u-.5)*(1.56-.93*v)+.13*v+.13*sin(4*v),z=(v-.5)*1.63+.12*sin(5*u+.3)+bounds[i]+.032*sin(39*u);
      return [x,.33*x*x+.31*z*z-.11*b,z];
    };
    for(let i=0;i<32;i++)for(let j=0;j<20;j++) {
      for(const b of [0,1])face(piece(i,j,b),piece(i+1,j,b),piece(i+1,j+1,b),piece(i,j+1,b),b?'#899f8d':'#b4c3ae',Surface.Glaze);
      const side=(x:number,z:number,a:number,b:number)=>face(piece(x,z,0),piece(a,b,0),piece(a,b,1),piece(x,z,1),'#d9bc91',Surface.Earth);
      if(j===0||j===19)side(i,j?20:0,i+1,j?20:0);
      if(i===0||i===31)side(i?32:0,j,i?32:0,j+1);
    }
    pack(Part.Sherd);
  }
}
