import {project, smooth, mix, label, noise, type Frame} from './stage';

const tau=Math.PI*2;
const palette=(dark:boolean)=>dark?['#4097df','#db723d']:['#16639c','#b24421'];
const quant=(n:number,zh:boolean)=>zh?`${(n*10).toLocaleString('en-US')} 亿升`:`${n} bn L`;
const chamber=document.querySelector<HTMLElement>('[data-water-totals]')!;
const site=Number(chamber.dataset.site), grid=Number(chamber.dataset.grid);
const groups=Math.floor(grid/site);

// Local board coordinates are projected onto a rotating oblique plane. The trace bundles are
// deliberately unquantified: only the equal-sized drops in the ledger are units of water.
function processor(f:Frame, angle:number, lift:number, charge:number){
  const {ctx:c,time,at,dark}=f;
  const cos=Math.cos(angle),sin=Math.sin(angle), pitch=.46+.09*charge;
  const metal=dark?'#a7c9d1':'#345469';
  const orange=dark?'#ff854b':'#de4f21';
  const edge=dark?'#739caf':'#80a5ac';
  function plane(z:number, draw:()=>void){
    c.save();c.translate(0,z);c.transform(cos,pitch*sin,-sin,pitch*cos,0,0);draw();c.restore();
  }
  function slab(r:number,top:number,depth:number,face:string,side:string){
    for(let k=0;k<2;k++){
      const x0=k?r:-r,y0=k?-r:r;
      const x=x0*cos-y0*sin, y=top+pitch*(x0*sin+y0*cos);
      const x1=r*(cos-sin),y1=top+r*pitch*(cos+sin);
      c.beginPath();c.moveTo(x,y);c.lineTo(x1,y1);c.lineTo(x1,y1+depth);c.lineTo(x,y+depth);c.closePath();
      c.fillStyle=k?side:'#172e3d';c.fill();c.strokeStyle=metal;c.lineWidth=1;c.stroke();
      if(depth>8){
        c.beginPath();
        for(let i=1;i<55;i++){
          const u=i/55;c.moveTo(mix(x,x1,u),mix(y,y1,u)+1);c.lineTo(mix(x,x1,u),mix(y,y1,u)+depth-2);
        }
        c.strokeStyle=k?'#061a27':'#738f99';c.lineWidth=2;c.stroke();
      }
    }
    plane(top,()=>{c.fillStyle=face;c.fillRect(-r,-r,2*r,2*r);c.strokeStyle=edge;c.lineWidth=2;c.strokeRect(-r,-r,2*r,2*r);});
  }
  plane(33,()=>{
    for(let side=0;side<4;side++){
      c.rotate(Math.PI/2);
      for(let i=-19;i<=19;i++){
        const j=i+side*41+27, t=noise(j),u=i*9.6;
        const elbow=324+Math.abs(i)*3.5, end=elbow+170+t*750;
        const offset=u*(.5+Math.abs(i)*.018);
        c.beginPath();c.moveTo(u,182);c.lineTo(u,elbow);c.lineTo(u+offset,elbow+Math.abs(offset));c.lineTo(u+offset,end);
        c.lineWidth=t>.8?3.5:1.45;c.strokeStyle=t>.84?orange:metal;
        c.save();c.globalAlpha*=.22+.23*t;c.stroke();c.restore();
        c.beginPath();c.arc(u+offset,end,4,0,tau);c.stroke();
        if(t>.47){
          c.save();c.lineWidth=3;c.strokeStyle=t>.72?orange:'#238bb2';
          c.setLineDash([19,1240]);c.lineDashOffset= (time*104+at*425+j*171)%1259;
          c.beginPath();c.moveTo(u,182);c.lineTo(u,elbow);c.lineTo(u+offset,elbow+Math.abs(offset));c.lineTo(u+offset,end);c.stroke();c.restore();
        }
      }
    }
  });
  slab(202,17,23,'#155065','#203d54');
  plane(15,()=>{
    for(let k=0;k<4;k++){
      c.rotate(Math.PI/2);
      for(let n=-18;n<=18;n++){
        const u=n*9;
        c.fillStyle= n%5===0?'#f37635':'#b7d7d6';c.fillRect(u-2,174,5,23);
        c.strokeStyle='#6aa1ad';c.lineWidth=1.6;c.beginPath();c.moveTo(u,171);c.lineTo(u,152);c.lineTo(u*.75,124);c.stroke();
      }
      c.fillStyle='#ffcf9b';c.beginPath();c.arc(186,186,4,0,tau);c.fill();
    }
  });
  slab(155,-8-lift*.28,13,'#c0d6d6','#455f6c');
  slab(140,-18-lift*.46,9,'#1b3544','#234966');
  plane(-19-lift*.46,()=>{
    c.fillStyle='#dfa57c';
    for(let i=-11;i<=11;i++)for(let j=-11;j<=11;j++)c.fillRect(i*11-2,j*11-2,4,4);
  });
  const top=-37-lift;
  slab(103,top,16,'#14212d','#4b5965');
  plane(top-1,()=>{
    c.fillStyle='#feab6c';c.fillRect(-94,-94,188,188);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*23-91,y=j*23-91;
      c.fillStyle=(i+j)%3===0?'#e1572f':'#8d372c';c.fillRect(x,y,21,21);
      c.fillStyle=noise(i*17+j)>.38?'#ff9963':'#ffcf91';
      for(let k=0;k<5;k++)c.fillRect(x+2+3.5*k,y+2,2,17);
    }
    c.strokeStyle='#fbdbab';c.lineWidth=3;c.strokeRect(-93,-93,186,186);
    c.beginPath();c.moveTo(0,93);c.lineTo(0,-93);c.moveTo(-93,0);c.lineTo(93,0);c.stroke();
  });
  if(charge>.001){
    c.save();c.globalAlpha*=charge;
    const glow=c.createRadialGradient(0,top,0,0,top,190);glow.addColorStop(0,'#fffab6e0');glow.addColorStop(.48,'#ff662675');glow.addColorStop(1,'#f56d1700');
    c.fillStyle=glow;c.fillRect(-190,top-190,380,380);
    for(let i=1;i<=108;i++){
      const u=(noise(i)+at*.73+time*.07)%1;
      const x=Math.cos(i*2.4)*118*Math.sqrt(noise(i+101)) + 16*Math.sin(u*6+i);
      const y=top-210*u+Math.sin(i*2.4)*48*noise(i+101);
      c.fillStyle=i%2?orange:'#fca34a';c.fillRect(x,y,2.6,2+u*10);
    }
    c.restore();
  }
}

/** Helical sections of a drop. Back and front strands use different line weights. */
function lens(f:Frame, dissolve:number){
  const {ctx:c,at,time,dark}=f;
  const phase=time*.55+at*3.5;
  c.save();c.translate(0,-202+dissolve*104);c.scale(1+dissolve*.32,1-dissolve*.45);
  for(let k=0;k<65;k++){
    const t=(k+.4)/65;
    const w=131*Math.sin(Math.PI*t**1.75)**.83;
    const y=295*t-164;
    const dx=(noise(k+19)-.5)*dissolve*165;
    c.beginPath();c.ellipse(dx,y,w,w*.228,0,0,tau);
    c.strokeStyle=dark?'#65c5ff99':'#267fba91';c.lineWidth=1.25;c.stroke();
    c.beginPath();c.ellipse(dx,y,w,w*.228,0,.05+phase*.15+k*.032,3.64+phase*.15+k*.032);
    c.strokeStyle=dark?'#5aa4ed':'#094b84';c.lineWidth=3.1;c.stroke();
    for(let j=0;j<7;j++){
      const a=noise(k*9+j)*tau+phase;
      const radius=1.1+1.4*noise(k*17+j);
      c.fillStyle=j===0?(dark?'#ff9c69':'#cd552b'):j%3?'#2ea3cd':dark?'#fff':'#052d5d';
      c.beginPath();c.arc(dx+w*Math.cos(a),y+w*.228*Math.sin(a),radius,0,tau);c.fill();
    }
  }
  for(let n=0;n<11;n++){
    c.beginPath();
    for(let i=0;i<=75;i++){
      const t=i/75, a=t*4+phase+n*tau/11, w=131*Math.sin(Math.PI*t**1.75)**.83;
      c.lineTo(w*Math.cos(a),295*t-164+w*.228*Math.sin(a));
    }
    c.strokeStyle=dark?'#96d2fc':'#0e669b';c.lineWidth=1.2;c.stroke();
  }
  c.restore();
}

function ledger(f:Frame){
  const {ctx:c,ink,at,zh,size,dark}=f;
  const [blue,rust]=palette(dark);
  const start=smooth(1.08,1.48,at), incoming=smooth(1.86,2.66,at), combine=smooth(2.97,3.67,at);
  const scale=800/size;
  const height=Math.max(19,12*scale);
  c.save();
  const left=mix(0,-274,incoming), spacing=mix(27,13,incoming);
  const localY=mix(18,-25,incoming);
  const mark=new Path2D('M0 -1.4C-.25 -.8 -1 -.2 -1 .35A1 1 0 0 0 1 .35C1 -.2 .25 -.8 0 -1.4Z');
  const dot=(x:number,y:number,r:number)=>{
    c.save();c.translate(x,y);c.scale(r,r);c.fill(mark);c.restore();
  };
  c.fillStyle=blue;
  for(let i=0;i<site;i++){
    const m=smooth(1.02+noise(i)*.28,1.55+noise(i)*.23,at);
    if(m>0)dot(mix(0,left+(i%11-5)*spacing,m),mix(190,localY+(Math.floor(i/11)-2.5)*spacing,m)-Math.sin(Math.PI*m)*130,spacing*.358*m);
  }
  c.globalAlpha=start;
  const font=Math.max(29,15*scale);
  label(c,quant(site,zh),left,localY-spacing*3-height*2.45,font,ink,'center',640);
  label(c,zh?'现场直接耗水':'On site',left,localY-spacing*3-height*1.16,height,ink);
  c.fillStyle=rust;
  for(let i=0;i<grid;i++){
    const m=smooth(1.82+i/grid*.35,2.32+i/grid*.36,at);
    if(m===0)continue;
    const group=Math.floor(i/site), remainder=i%site;
    const x0=98+(i%40-19.5)*12, y0=-18+(Math.floor(i/40)-9.5)*12;
    const x1=group<groups?98+((group%3)-1)*166+((remainder%11)-5)*13:98+(remainder-3.5)*13;
    const y1=group<groups?-38+(Math.floor(group/3)-1.5)*93+(Math.floor(remainder/11)-2.5)*13:174;
    const t=smooth(0,1,combine*1.27-.26*noise(i));
    dot(mix(420+80*noise(i),mix(x0,x1,t),m),mix(-450+noise(i+29)*280,mix(y0,y1,t),m)+Math.sin(Math.PI*m)*62,4.25*m+.4*t);
  }
  c.globalAlpha=smooth(2.04,2.46,at);
  const top=mix(-146,-224,combine);
  label(c,(zh?'近 ':'≈ ')+quant(grid,zh),98,top-height*2.45,font,ink,'center',640);
  label(c,zh?'发电间接耗水':'Electricity supply',98,top-height*1.16,height,ink);
  c.globalAlpha=start;
  label(c,zh?'一滴代表 10 亿升 · 按约数绘制':'One drop = 1 billion litres · rounded',0,243,height,ink);
  c.restore();
}

function current(f:Frame){
  const {ctx:c,w,h,x,y,size,at,stacked,zh,ink,paper}=f;
  const ignite=smooth(.02,.67,at), resolve=smooth(.91,1.63,at);
  const level=y+size*(.18-.10*ignite+.32*resolve);
  c.save();c.translate(x,level);c.scale(size/800,size/800);
  c.globalAlpha=1-resolve;
  if(resolve<1)processor(f,.665+ignite*.41+resolve*.24,67*ignite,ignite*(1-resolve));
  c.restore();
  // Paper margin for the copy, even on tall, narrow displays.
  const fade=stacked?c.createLinearGradient(0,h*.32,0,h*.44):c.createLinearGradient(w*.35,0,w*.52,0);
  fade.addColorStop(0,paper);fade.addColorStop(1,paper+'00');
  c.fillStyle=fade;c.fillRect(0,0,w,h);
  const lower=c.createLinearGradient(0,h*(stacked?.73:.78),0,h*(stacked?.865:.94));
  lower.addColorStop(0,paper+'00');lower.addColorStop(1,paper);c.fillStyle=lower;c.fillRect(0,0,w,h);
  if(ignite<1){
    c.save();c.translate(x,level);c.scale(size/800,size/800);c.globalAlpha=1-ignite;lens(f,ignite);c.restore();
  }
  if(ignite>0&&resolve<1){
    c.save();c.globalAlpha=ignite*(1-resolve);
    const quiet=c.createRadialGradient(x,y-size*.27,0,x,y-size*.27,size*.263);
    quiet.addColorStop(0,paper);quiet.addColorStop(.56,paper+'ed');quiet.addColorStop(1,paper+'00');
    c.fillStyle=quiet;c.fillRect(x-size*.3,y-size*.55,size*.6,size*.54);
    label(c,`${chamber.dataset.twh} TWh`,x,y-size*.301,Math.max(28,size*.086),ink,'center',600);
    label(c,zh?'美国数据中心全年用电估算':'Estimated US data-centre electricity',x,y-size*.225,Math.max(13,size*.024),ink);c.restore();
  }
  if(at>1){
    c.save();c.translate(x,y);c.scale(size/800,size/800);ledger(f);c.restore();
  }
}
project('circuit',[1.06,1.04,1.24,1.2],current,(step,zh)=>{
  const detail=zh?`现场约 ${quant(site,zh)} · 蒸发等净耗水，不是取水量`:`On site ≈ ${quant(site,zh)} · consumed, not withdrawn`;
  if(step===2)return [{left:-155,top:-66,width:310,height:168,detail}];
  const ratio=(grid/site).toFixed(1);
  return [
    {left:-352,top:-69,width:156,height:88,detail},
    {left:-152,top:step===3?-146:-224,width:500,height:step===3?253:417,
      detail:zh?`发电近 ${quant(grid,zh)} · 约为现场的 ${ratio} 倍`:`Power generation ≈ ${quant(grid,zh)} · ${ratio}× on site`},
  ];
});
