import {project, smooth, mix, label, noise, type Frame} from './stage';
import {districts,schoolNames,streetNames} from '../../lib/world/commute';
import {SCHOOLS} from '../../lib/world/school-math';

const tower=document.querySelector<HTMLImageElement>('[data-tower]')!;
const skyInk='#172033', lit='#fff3d9';
const projectors=Array.from({length:3},()=>document.createElement('canvas'));
let printed=false;
// Separate the existing night print into building, warm windows and a second bank of lights.
// The sky is blue; the original ink is neutral. Decode once, never read pixels on scroll.
function separate(){
  const w=tower.naturalWidth,h=tower.naturalHeight;
  const layers=projectors.map(el=>{el.width=w;el.height=h;return el.getContext('2d')!;});
  layers[0].drawImage(tower,0,0);
  const image=layers[0].getImageData(0,0,w,h), data=image.data;
  const lights=layers.slice(1).map(c=>c.createImageData(w,h));
  for(let p=0;p<data.length;p+=4){
    const x=(p/4%w)/w,y=Math.floor(p/4/w)/h;
    const r=data[p],g=data[p+1],b=data[p+2];
    if(x<.181||x>.824||y<.005||y<.995*x-.35||b-r>15){data[p+3]=0;continue;}
    if(r>95 && r>=b){
      const floor=Math.floor((y-.96*x+.36)*10);
      const bank=r-g>84||floor%3===1?0:1;
      const light=lights[bank].data;
      light[p]=r;light[p+1]=g;light[p+2]=b;light[p+3]=255;
      data[p]=15;data[p+1]=19;data[p+2]=26;
    }else{data[p]+=4;data[p+1]+=8;data[p+2]+=13;}
  }
  layers[0].putImageData(image,0,0);
  layers.slice(1).forEach((c,i)=>c.putImageData(lights[i],0,0));
  printed=true;
}

const railHeight=({stacked,h}:Frame)=>stacked?Math.max(107,h*.15):h<=540?58:Math.max(86,h*.106);

function promenade(f:Frame,recede:number){
  const {ctx:c,w,h,time,dark,stacked,at}=f;
  const down=smooth(0,1.21,at);
  const horizon=h-railHeight(f);
  const unit=Math.min(w,h*1.85);
  const sky=c.createLinearGradient(0,0,0,horizon);
  sky.addColorStop(0,dark?'#141413':'#faf9f5');
  sky.addColorStop(.63,dark?'#283350':'#e5e2df');
  sky.addColorStop(1,dark?'#a15457':'#f48a6c');
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  c.save();
  c.globalAlpha=down*(dark?.25:.55);c.fillStyle=dark?'#0a1428':'#a996a2';c.fillRect(0,0,w,h);c.restore();
  const sunX=w*(stacked?.42:.557)-unit*down*.068;
  const sunY=h*(stacked?.521:.39)+down*unit*.23;
  const sunR=Math.min(unit*(stacked?.18:.102),h*.16);
  c.fillStyle=dark?'#ffd3b2':'#ed5c35';c.beginPath();c.arc(sunX,sunY,sunR,0,Math.PI*2);c.fill();
  c.save();c.globalAlpha=.67;c.strokeStyle=dark?'#fbdfbf':'#f3e5d5';
  for(let n=0;n<12;n++){
    const x=sunX-sunR*1.25+noise(n)*unit*.067-down*unit*.075, y=sunY+sunR*(.37+n*.053);
    c.beginPath();c.moveTo(x,y);c.lineTo(x+sunR*(1.1+.7*noise(n*19)),y);c.lineWidth=.6+noise(n+19)*2.3;c.stroke();
  }
  c.restore();
  // The flock turns as a unit. Its position follows the camera rather than the wall clock.
  for(let i=1;i<16;i++){
    const x=sunX-sunR*.91+unit*noise(i)*.22+unit*(at*.058+time*.006);
    const y=sunY-sunR*.96+(Math.abs(i-8)*.009+noise(i+11)*.05)*unit-down*unit*.21;
    const wing=(.0035+.005*noise(i+5))*unit, lift=wing*(.32+Math.sin(i*12+time*3+at*8)*.52);
    c.strokeStyle=dark?lit:skyInk;c.lineWidth=1.2;c.beginPath();c.moveTo(x-wing,y-lift);c.quadraticCurveTo(x-wing*.26,y-lift*.85,x,y);c.quadraticCurveTo(x+wing*.23,y-lift,x+wing,y-lift*.7);c.stroke();
  }
  // Three depths of skyline. The foreground block is the actual hand-printed window texture.
  for(let depth=0;depth<3;depth++){
    const stride=unit*(.037+depth*.019);
    const drift=(at*.4+recede*1.7)*stride*(depth+1);
    for(let k=-1;k<=Math.ceil((w+drift)/stride)+2;k++){
      const x=k*stride-drift,seed=100*depth+k;
      const ht=Math.min(h*.29,unit*(.04+depth*.03+noise(seed+10)*.122))*(.4+.6*smooth(.32,.9,x/w));
      const top=horizon-ht;
      c.fillStyle=(dark?['#6c5361','#36405b','#222c44']:['#c37b6c','#8c6265','#44425a'])[depth];
      c.fillRect(x,top,stride+1,ht+1);
      c.fillRect(x+stride*.09,top-ht*.056,stride*.36,ht*.07);
      if(noise(seed+44)>.68)c.fillRect(x+stride*.56,top-ht*.21,1.2,ht*.23);
      if(depth===0)continue;
      c.fillStyle=depth===1?'#f8ccb292':'#ffdaacb8';
      const step=Math.max(5,stride/8);
      for(let i=1;i<=6;i++)for(let j=1;j*step<ht;j++){
        if(noise(i+j*53+seed*121)<.24-down*.15)c.fillRect(x+step*i,top+j*step,step*.43,step*.32);
      }
    }
  }
  if(printed){
    const draw=(centre:number,high:number,flip:boolean,litLevel:number)=>{
      const ht=high*1.012,wide=ht*1.5;
      c.save();c.translate(centre,horizon-ht);if(flip)c.scale(-1,1);
      c.drawImage(projectors[0],-wide/2,0,wide,ht);
      c.globalAlpha=litLevel;c.drawImage(projectors[1],-wide/2,0,wide,ht);
      c.globalAlpha=litLevel*(1-down*.972);c.drawImage(projectors[2],-wide/2,0,wide,ht);
      c.restore();
    };
    const drift=unit*(at*.025+.093*recede);
    draw(w*.42-drift,Math.min(unit*.125,h*.175),true,.82);
    draw(w*.203-drift,Math.min(unit*.096,h*.138),false,.61);
    draw(w*.624-drift,unit*.209,true,.84);
    draw(w*.92-drift,unit*.29,true,.82);
    draw(w*(stacked?.85:.835)-drift,Math.min(h*(stacked?.435:.73),unit*.69),false,1);
  }
  c.fillStyle=skyInk;c.fillRect(0,horizon-2,w,h-horizon+2);
  const rail=horizon-1;
  c.fillStyle='#77808b';c.fillRect(0,rail,w,1.3);
  const length=unit*.195, carriage=length/4, high=length*.14;
  const pos=(w*(stacked?.19:.12)+unit*(time*.013+at*.24))%(w+length)-length*.22;
  for(let i=0;i<4;i++){
    const x=pos+i*carriage;
    c.fillStyle='#e44929';c.fillRect(x,rail-high,carriage-2,high);
    c.fillStyle='#252739';c.fillRect(x,rail-high-2,carriage-5,3);
    for(let col=0;col<6;col++){
      c.fillStyle=noise(i*5+col)>.28?'#ffe3b3':'#3d3b44';
      c.fillRect(x+2+col*(carriage-5)/6,rail-high*.8,(carriage-5)/8,high*.46);
    }
  }
  const gap=unit*.197;
  c.strokeStyle=skyInk;c.lineWidth=1.15;
  for(let i=-1;i<w/gap+3;i++){
    const x=i*gap-(unit*at*.09)%gap, top=rail-unit*.065;
    c.fillStyle=skyInk;c.fillRect(x,top-4,2.5,unit*.065+4);
    c.beginPath();c.moveTo(x,top);c.quadraticCurveTo(x+gap/2,top+gap*.08,x+gap,top);c.stroke();
    c.fillRect(x-3,top+5,10,2);
  }
}

// Each pupil takes a strand. Changes in destination are interpolated only between settled scenarios.
function routes(f:Frame, amount:number){
  const {ctx:c,x,y,size,at,dark,zh,ink}=f;
  const scale=size/800, normal=dark?'#4097df':'#16639c', change=dark?'#db723d':'#b24421';
  const north=smooth(1.97,2.53,at), central=smooth(2.97,3.53,at);
  const from=central>0?1:0, to=central>0?2:1, morph=central||north;
  const mode=morph<.5?from:to;
  const lang=zh?'zh':'en';
  const left=-228,right=227;
  const font=Math.max(18,11.5/scale);
  const origins=[-211,-129,-47,35,117,199];
  c.save();c.translate(x,y);c.scale(scale,scale);c.globalAlpha=amount;
  const coords=districts.slice(0,3).map(d=>{
    const offsets=d.loads.map(n=>-n/2);
    return d.rows.map(r=>{
      const school=SCHOOLS.indexOf(r.school),count=r.neighborhood.pupils;
      const end=(school-1)*185+(offsets[school]+count/2)*.315;
      offsets[school]+=count;return end;
    });
  });
  for(let changed=0;changed<=1;changed++){
    districts[mode].rows.forEach((row,k)=>{
      if(Number(row.farther)!==changed)return;
      const head=origins[k],tail=mix(coords[from][k],coords[to][k],morph);
      const bend=(t:number)=>3*t*(1-t)*(1-t)*(-39)+3*t*t*(1-t)*39+left*(1-t)**3+right*t**3;
      const n=row.neighborhood.pupils;
      const colour=changed?change:normal;
      c.strokeStyle=colour;c.fillStyle=colour;
      c.save();c.globalAlpha*=.18*amount;c.lineWidth=n*.315;c.beginPath();c.moveTo(left,head);c.bezierCurveTo(-39,head,39,tail,right,tail);c.stroke();c.restore();
      c.lineWidth=changed?2:1.15;c.beginPath();c.moveTo(left,head);c.bezierCurveTo(-39,head,39,tail,right,tail);c.stroke();
      for(let i=0;i<n;i++){
        const j=i+k*230, offset=(i-n*.5)*.308;
        const t=(noise(j+53)+f.time*.093+at*.326)%1;
        const dx=bend(t),dy=mix(head,tail,t*t*(3-2*t))+offset;
        const rise=smooth(.02,.81,amount-noise(j)*.17);
        // A window breaks into lights; each light finds its strand, also when scrolling backwards.
        const u=noise(j+41),v=noise(j+123);
        const px=mix(175+u*243,dx,rise)-Math.sin(rise*Math.PI)*(400+v*190);
        const py=mix(-145+v*248+u*124,dy,rise)-Math.sin(rise*Math.PI)*(256-340*u);
        if(changed){c.beginPath();c.arc(px,py,2.8,0,Math.PI*2);c.fill();}
        else c.fillRect(px-2,py-2,4,4);
      }
    });
  }
  c.globalAlpha=amount;
  for(let i=0;i<6;i++){
    const r=districts[mode].rows[i], top=origins[i];
    c.fillStyle=r.farther?change:normal;
    c.fillRect(left-6,top-r.neighborhood.pupils*.1575,6,r.neighborhood.pupils*.315);
    label(c,streetNames[lang][i],left-20,top-font*.58,font,ink,'right',550);
    label(c,String(r.neighborhood.pupils),left-20,top+font*.65,font*.93,ink,'right');
  }
  for(let i=0;i<3;i++){
    const count=districts[mode].loads[i],height=mix(districts[from].loads[i],districts[to].loads[i],morph)*.315;
    const loc=(i-1)*185;
    c.fillStyle=ink;c.fillRect(right,loc-height/2,6,height);
    if(!count){c.strokeStyle=change;c.lineWidth=3;c.beginPath();c.moveTo(right-7,loc-9);c.lineTo(right+11,loc+9);c.moveTo(right-7,loc+9);c.lineTo(right+11,loc-9);c.stroke();}
    label(c,schoolNames[lang][i],right+25,loc-font*.59,font,ink,'left',620);
    label(c,count?String(count):(zh?'撤校':'Closed'),right+25,loc+font*.65,font,ink,'left');
  }
  label(c,zh?'街区 → 学校 · 一个光点代表一名学生':'Neighbourhood → school · one light per pupil',0,-318,font,ink);
  label(c,mode===0?(zh?'三校共 900 人，单程均值 1.13 公里':'900 pupils · mean trip 1.13 km'):
    zh?`圆点改道 ${districts[mode].extra} 人　·　单程多走 ${districts[mode].addedKm} 人公里`:`${districts[mode].extra} rerouted (circles) · +${districts[mode].addedKm} pupil-km`,0,316,font,ink,'center',580);
  c.restore();
}

function city(f:Frame){
  const {ctx:c,w,h,at,paper}=f;
  const pull=smooth(.86,1.68,at);
  const floor=h-railHeight(f);
  if(pull<1){
    c.save();
    // Move toward the last orange window as the apartment block dissolves.
    const anchorX=w*.74,anchorY=h*.52;
    c.translate(anchorX,anchorY);c.scale(1+pull*.57,1+pull*.57);c.translate(-anchorX,-anchorY);
    promenade(f,pull);c.restore();
    c.save();c.globalAlpha=smooth(.06,.85,pull);c.fillStyle=paper;c.fillRect(0,0,w,h);c.restore();
  }
  if(pull>0)routes(f,pull);
  c.fillStyle=skyInk;c.fillRect(0,floor+2,w,h-floor);
}

const redraw=project('windows',[1.27,1.27,1.13,1.38],city,(step,zh)=>{
  const lang=zh?'zh':'en';
  const origins=[-211,-129,-47,35,117,199];
  const districtIndex=Math.max(0,Math.min(districts.length-1,step-2));
  return districts[districtIndex].rows.map((row,k)=>{
    const name=streetNames[lang][k], dest=schoolNames[lang][SCHOOLS.indexOf(row.school)];
    const diff=(row.distance-row.baseline).toFixed(1);
    const route=`${name} → ${dest} · ${row.distance.toFixed(1)} km`;
    const note=row.farther?`+${diff} km`:(zh?'不变':'unchanged');
    return {left:-395,top:origins[k]-39,width:215,height:78,detail:`${route} (${note})`};
  });
});
tower.decode().then(()=>{separate();redraw?.();}).catch(()=>{});
