/** One reversible camera rail. The city, gate, people and terrain are 3D meshes.
 * There is no orbit control until the camera reaches the cutaway. */
import {createWeave} from './weave';
import {traceEvidence} from './proof';
import {bindFlight, first} from './flight';
import type { Scene, Shot } from './renderer';
import type { V3 } from '../gl';
const {min,max,abs,sin,cos,PI}=Math;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const clamp=(x:number)=>min(1,max(0,x));
const ease=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
// Arrival and hold at each chapter, in viewport heights. The camera is a
// function of progress, not a chain of callbacks that can overtake each other.
const approach=2.7;
const stops=[first,2.35,2.94,3.58,...[2.89,3.95,5.03,6.05,7.08,8.15,9.14,10.1,11.06,12.46].map(x=>x+approach)];
const cuts=[first,1.94,2.66,3.22,...[2.31,3.49,4.54,5.62,6.66,7.68,8.64,9.61,10.61,11.94].map(x=>x+approach)];
const last=stops.length-1,lead=4.0,extraA=14.0,extraB=12.6,extraC=2.2;
const extraTotal=extraA+extraB+extraC;
const run=17.2+lead+(extraTotal-1.8);
// 9-segment paced scroll rail: coin prologue, five historical dynasties
// (Wei Daliang -> Tang Bianzhou -> Song Dongjing -> Jin Bianjing -> Ming Kaifeng),
// 1642 flood, golden dusk silt, Qing rebuilding, and Shuntian Gate push.
const rail=(p:number)=>p<0
  ? lead*(1-p/first)
  : lead+p+extraA*ease(0,1.94,p)+extraB*ease(1.94,3.92,p)+extraC*ease(3.92,4.42,p);
const railEnd=rail(4.42);
function progress(distance:number){
  if(distance<lead)return first*(1-distance/lead);
  if(distance>=railEnd)return distance-lead-extraTotal;
  let lo=0,hi=4.42;
  for(let i=0;i<24;i++){const mid=(lo+hi)*.5;if(rail(mid)<distance)lo=mid;else hi=mid;}
  return (lo+hi)*.5;
}
const gate:Shot={yaw:0,pitch:15,target:[0,5,0],span:42,x:.675,y:.47,field:0,site:0,city:0,tide:0,epoch:0,lift:0,roads:0,dig:0,lens:0,highlight:0,turn:0};
const shots:Shot[]=[gate,
  {...gate,yaw:27,pitch:16,span:43,target:[0,12.1,0],lift:.5},
  {...gate,yaw:12,pitch:46,span:38,target:[0,1.2,1.4],lift:1},
  {...gate,yaw:17,pitch:19,span:39,target:[0,1,1],lift:1,roads:1},
  {...gate,yaw:-19,pitch:15,span:17,target:[0,3.6,0],site:1,lift:1,roads:1},
  {...gate,yaw:16,pitch:12,span:12.3,target:[0,2.58,-.4],site:2,lift:1,roads:1},
  {...gate,yaw:-31,pitch:30,span:54,target:[0,-5,2],lift:1,roads:1,field:1,site:3,dig:.38},
  {...gate,yaw:9,pitch:12,span:52,target:[0,-5,1],field:1,site:3,dig:1,highlight:1},
  {...gate,yaw:-9,pitch:65,span:42.84,target:[.36,0,0],field:1,site:3,dig:1,lens:1,turn:1},
  {...gate,pitch:4,span:52,target:[0,-5,1],field:1,site:3,dig:1},
];
function track(x:number) {
  let index=0;
  while(index<shots.length-1 && x>=stops[index+4])index++;
  const a=shots[index],b=shots[min(shots.length-1,index+1)];
  const t=index===shots.length-1?0:ease(index===0?2.13+approach:stops[index+3]+.17,stops[index+4],x);
  const s={...a};
  for(const key of ['yaw','pitch','span','lift','roads','field','site','dig','highlight','turn','lens'] as const) s[key]=mix(a[key],b[key],t);
  s.target=a.target.map((v,j)=>mix(v,b.target[j],t)) as V3;
  // Each hand-off has its own camera sentence. The meshes remain continuous,
  // while the eye provides the sense of travelling through an argument.
  if(index===0){
    const arc=sin(PI*t);
    s.yaw+=18*arc;s.pitch+=8*arc;s.span+=4*arc;
    s.target[1]+=4.8*arc;s.target[2]+=1.8*arc;
  }else if(index===1){
    const hinge=sin(PI*t);
    s.yaw-=14*hinge;s.pitch+=11*hinge;s.target[0]+=4.5*hinge;
    s.target[2]-=3.4*hinge;s.span-=3.5*hinge;
  }else if(index===2){
    const through=sin(PI*t);
    s.pitch-=12*through;s.yaw+=8*through;s.target[1]-=3.2*through;
    s.target[2]+=5.5*through;s.span+=6*through;
  }else if(index>=3&&index<=5){
    const cross=sin(PI*t);
    s.span+=[16,7,19][index-3]*cross;
    s.pitch+=cross*(index===4?-6:6);
    s.yaw+=cross*(index===5?-9:5);
    s.target[1]-=cross*1.5;
  }else if(index===6){
    s.pitch-=7*sin(PI*t);s.yaw+=11*sin(PI*t);s.span-=4*sin(PI*t);
  }else if(index===7){
    const into=sin(PI*t);
    s.target[0]-=into*9;s.target[1]+=into*2.4;s.target[2]-=into*1.6;
    s.span-=9*into;s.yaw-=18*into;s.pitch+=15*into;s.turn+=.16*into;
  }else if(index===8){
    const reveal=sin(PI*t);
    s.target[0]+=reveal*3.6;s.target[1]-=reveal*4.2;s.target[2]+=reveal*2.2;
    s.span+=7*reveal;s.yaw+=19*reveal;s.pitch-=22*reveal;s.turn+=.12*reveal;
  }
  return s;
}

export function initOpening(root:HTMLElement) {
  const get=<T extends Element=HTMLElement>(selector:string)=>root.querySelector<T>(selector)!;
  const stage=get('[data-stage]'),space=get('[data-space]');
  const canvas=get<HTMLCanvasElement>('[data-world]'),threeCanvas=get<HTMLCanvasElement>('[data-three-close]'),shadow=get('.cast'),extra=get('.extra');
  const voices=[...root.querySelectorAll<HTMLElement>('[data-say]')];
  const buttons=[...root.querySelectorAll<HTMLButtonElement>('[data-index]')];
  const locks=[...root.querySelectorAll<HTMLButtonElement>('[data-lock]')];
  const ink=get<SVGPathElement>('[data-proof]'),ticks=get<SVGPathElement>('[data-ticks]');
  const next=get<HTMLButtonElement>('.next'),play=get<HTMLButtonElement>('.play');
  const marks=[...root.querySelectorAll<HTMLElement>('[data-for]')];
  const eraCards=[...root.querySelectorAll<HTMLElement>('[data-era]')];
  const eraStrip=get('[data-era-strip]');
  const eraBtns=[...root.querySelectorAll<HTMLButtonElement>('[data-era-btn]')];
  const labels=new Map(Array.from(root.querySelectorAll<HTMLElement>('[data-label]'),el=>[el.dataset.label!,el]));
  const paths=[...root.querySelectorAll<SVGPathElement>('.lines path')];
  const zh=document.documentElement.lang.startsWith('zh');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),short=matchMedia('(max-height:539px)'),compact=matchMedia('(max-width:959px)');
  const flat=()=>reduce.matches||short.matches;
  let scene:Scene|undefined,closeup:import('./three-closeup').Closeup|undefined,closeLoading=false,loading=false,failed=false,loadedFinds=false;
  let closeFailed=false,preparing=false,carving=false;
  let W=1,H=1,idle=0,settleTimer=0,prewarmTimer=0,ratio=1,above=0,chrome=0,visible=true,shown=false,current=-1;
  let settledRest=true,slicedBgDrawn=false;
  let goal=first,place=first,frame=0,previous=0,late=0,spin=0,pitch=0,queued=0;
  let auto=0,travel:{start:number;from:number;to:number;duration:number}|undefined;
  let hold:{id:number;x:number;y:number;spin:number;pitch:number}|undefined;
  function wake(){if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(render);}
  const flight=bindFlight();
  function pause(){
    if(flight.playing)goal=place;
    flight.stop();clearTimeout(auto);auto=0;root.removeAttribute('data-playing');
    play.setAttribute('aria-label',play.dataset.play!);
  }
  const weave=createWeave(get('[data-weave]'),reduce,pause);
  let locked=false,strength=0,fromStrength=0,change=0;
  function lock(on:boolean){
    locked=on;root.toggleAttribute('data-locked',on);
    for(const b of locks)b.setAttribute('aria-pressed',String(on));
    fromStrength=strength;change=performance.now();layout();
  }
  locks.forEach((b,i)=>b.addEventListener('click',()=>{
    pause();travel=undefined;align(stops[i+4]);lock(!locked);
  }));
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&locked)lock(false);});
  function take(i:number){
    if(i===current)return;
    current=i;root.dataset.view=String(i);
    voices.forEach((v,j)=>{
      v.inert=i!==j;v.setAttribute('aria-hidden',String(i!==j));v.toggleAttribute('data-current',i===j);
      if(j===i)buttons[j].setAttribute('aria-current','step');else buttons[j].removeAttribute('aria-current');
    });
    buttons[last].removeAttribute('aria-current');
    if(i===last)buttons[last].setAttribute('aria-current','step');
    const label=i===last?(zh?'阅读报告':'Read report'):i===0&&!flat()?(zh?'向下滚动':'Scroll down'):(zh?'下一幕':'Next view');
    next.querySelector('span')!.textContent=label;next.setAttribute('aria-label',label);
    shown=false;marks.forEach(el=>el.removeAttribute('data-on'));
    above=voices[min(last-1,current)].offsetHeight+get('.text').offsetTop+8;
    hold=undefined;
  }
  function activeDensity(movingOrHold:boolean){
    if(scene?.lowPower){
      return min(devicePixelRatio||1,0.84,1210/W,756/H);
    }
    if(settledRest&&!movingOrHold)return ratio;
    return late>6?min(ratio,1.15):min(ratio,1.45);
  }
  function layout(){
    W=space.clientWidth||1;H=space.clientHeight||1;
    above=voices[min(last-1,max(0,current))].offsetHeight+get('.text').offsetTop+8;
    slicedBgDrawn=false;
    ratio=scene?.lowPower
      ? min(devicePixelRatio||1,0.84,1210/W,756/H)
      : min(devicePixelRatio||1,1.85,2560/W,1600/H);
    wake();
  }
  function scroll(){
    const rect=root.getBoundingClientRect();
    const gap=max(0,rect.top-40);
    if(gap!==chrome){chrome=gap;stage.style.setProperty('--chrome',`${gap}px`);}
    document.documentElement.toggleAttribute('data-past-opening',rect.bottom<80);
    if(!flight.playing&&!flat()&&root.offsetHeight&&!failed)goal=progress(clamp((40-rect.top)/max(1,rect.height-stage.offsetHeight))*run);
    wake();
  }
  function align(value:number){
    goal=value;
    if(!flat()){
      const y=root.getBoundingClientRect().top+scrollY-40+(root.offsetHeight-stage.offsetHeight)*rail(goal)/run;
      window.scrollTo({top:y,behavior:'instant'});
    }
  }
  function go(i:number,playing=false){
    if(i>last||failed){pause();location.hash='report';return;}
    align(stops[i]);
    const duration=playing?[1800,7500,2200,2350,place>=4.41?2380:4900][i]??2150:min(3600,1050+abs(place-goal)*650);
    travel=reduce.matches?undefined:{start:performance.now(),from:place,to:goal,duration};
    if(reduce.matches)place=goal;
    wake();
  }
  function advance(){
    go(current===last?0:current+1,true);
    auto=window.setTimeout(goal===stops[last]?pause:advance,(travel?.duration??0)+(goal<stops[4]?1750:4300));
  }
  play.addEventListener('click',()=>{
    if(root.hasAttribute('data-playing')){pause();travel=undefined;align(place);wake();return;}
    root.setAttribute('data-playing','');play.setAttribute('aria-label',play.dataset.pause!);
    if(current===last){place=first;align(first);take(0);}
    if(flight.play(place)){travel=undefined;wake();}else advance();
  });
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{pause();go(i);}));
  eraBtns.forEach(button=>button.addEventListener('click',()=>{
    const targetP=Number(button.dataset.eraJump);
    pause();align(targetP);
    travel=reduce.matches?undefined:{start:performance.now(),from:place,to:targetP,duration:min(2800,900+abs(place-targetP)*750)};
    if(reduce.matches)place=targetP;
    wake();
  }));
  next.addEventListener('click',()=>{
    pause();
    if(place<-.08&&!flat()){
      align(.04);
      travel={from:place,to:goal,start:performance.now(),duration:Math.max(800,(goal-place)*3900)};
      wake();
    }else go(current+1);
  });
  root.addEventListener('click',e=>{if((e.target as Element).closest('a')){pause();travel=undefined;}});
  function manual(e:Event){
    if((e.target as Element)?.closest?.('.transport,[data-lock],[data-weave]'))return;
    if(e instanceof KeyboardEvent&&!['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(e.key))return;
    if(flight.playing)align(place);
    pause();travel=undefined;
  }
  for(const key of ['wheel','touchstart','keydown'])window.addEventListener(key,manual,{passive:true});
  function fallback(){
    get<HTMLImageElement>('.static-gate img').src='/kaifeng/gate.webp';
    dropCloseup();pause();scene=undefined;failed=true;loading=false;travel=undefined;place=goal=0;
    root.removeAttribute('data-coin');root.removeAttribute('data-sectioning');root.removeAttribute('data-ready');root.removeAttribute('data-live');root.removeAttribute('data-turn');
    root.removeAttribute('data-film');root.removeAttribute('data-specimen');root.setAttribute('data-static','');root.removeAttribute('data-cruise');root.removeAttribute('data-exchange');
    root.style.removeProperty('--copy');root.style.removeProperty('--rise');take(0);wake();
  }
  function dropCloseup(){
    closeFailed=true;
    closeup?.dispose();closeup=undefined;
    root.removeAttribute('data-three-active');wake();
  }
  threeCanvas.addEventListener('webglcontextlost',dropCloseup);
  addEventListener('pagehide',e=>{if(!e.persisted)closeup?.dispose();});
  async function loadCloseup(){
    if(closeLoading||closeup||closeFailed)return;
    closeLoading=true;
    try{
      const [module,kit]=await Promise.all([import('./three-closeup'),import('./maquette')]);
      closeup=await module.createCloseup(threeCanvas,scene?.models??kit.workshop(),scene?.lowPower??false);
      if(!carving){carving=true;window.setTimeout(()=>{void closeup?.carve().then(wake).catch(error=>console.warn('Carving unavailable',error));},350);}
      wake();
    }catch(error){console.warn('Kaifeng close-up unavailable',error);dropCloseup();}
    finally{closeLoading=false;}
  }
  async function load(){
    if(loading||failed||scene)return;
    loading=true;
    try {
      const [renderer,casting]=await Promise.all([import('./renderer'),import('./mint').then(m=>m.castingData())]);
      scene=renderer.createScene(canvas,casting);loading=false;root.setAttribute('data-ready','');layout();
      window.setTimeout(()=>{if(!closeup&&!closeFailed)void loadCloseup();},250);
      wake();
    }catch(error){console.warn('Kaifeng opening unavailable',error);fallback();}
  }
  // Guides are projected anew when the reader turns a model, not pinned to the screen.
  function annotate(project:ReturnType<Scene['draw']>,s:Shot,settled:boolean){
    const point=(x:number,y:number,z:number)=>project(s.lens>.6?[x*9,y*9,z*9]:[x,y,z]);
    const pos=(name:string,x:number,y:number,angle=0)=>{
      const el=labels.get(name)!;
      const pad=(Math.abs(cos(angle))*el.offsetWidth+Math.abs(sin(angle))*el.offsetHeight)*.5+4;
      const padY=(Math.abs(sin(angle))*el.offsetWidth+Math.abs(cos(angle))*el.offsetHeight)*.5+4;
      el.style.transform=`translate(${min(W-pad,max(pad,x))}px,${min(H-padY,max(padY,y))}px) translate(-50%,-50%) rotate(${angle}rad)`;
    };
    const p=(v:V3)=>{const a=project(v);return `${a.x},${a.y}`;};
    const dimension=(j:number,name:string,a:V3,b:V3,dy:number)=>{
      const u=project(a),v=project(b),angle=Math.atan2(v.y-u.y,v.x-u.x);
      const nx=-sin(angle),ny=cos(angle);
      const xy=(q:typeof u,d:number)=>`${q.x+nx*d} ${q.y+ny*d}`;
      paths[j].setAttribute('d',`M${xy(u,dy-5)}L${xy(u,dy+5)}M${xy(u,dy)}L${xy(v,dy)}M${xy(v,dy-5)}L${xy(v,dy+5)}`);
      const gap=dy+Math.sign(dy)*(W<420?11:15);
      pos(name,(u.x+v.x)/2+nx*gap,(u.y+v.y)/2+ny*gap,angle);
    };
    // Soft contact shadow beneath the projected footprint.
    if(s.lens>.6){
      const a=point(-.83,-.18,-.07),b=point(1.05,-.19,.16),r=9*W/s.span;
      shadow.style.clipPath=`ellipse(${r*.93}px ${r*.77}px at ${a.x+5}px ${a.y+r*.086}px)`;
      extra.style.clipPath=`ellipse(${r*.59}px ${r*.58}px at ${b.x+7}px ${b.y+r*.12}px)`;
    }else{
      extra.style.clipPath='inset(100%)';
      const [w,z,y]=[[16,9.5,-3.8],[6.25,4.05,-.46],[4.55,.04,0],[23,4,-13]][Math.round(s.site)];
      const outline=[[-w,-z],[w,-z],[w,z],[-w,z]].map(([x,z])=>{
        const a=point(x,y,z);return `${a.x+W*.008}px ${a.y+H*.012}px`;
      });
      shadow.style.clipPath=`polygon(${outline.join(',')})`;
    }
    if(!settled)return;
    const index=current-4;
    if(index===0){
      // The leaders bend away from the silhouette rather than sitting over the eaves.
      const leader=(j:number,name:string,origin:V3,side:number)=>{
        const a=project(origin),pad=labels.get(name)!.offsetWidth*.5+9;
        const outer=side===1?W-pad:Math.max(pad,W*s.x-W/s.span*19+pad);
        const endY=a.y-H*.075;
        const endX=outer-side*pad;
        paths[8+j].setAttribute('d',`M${a.x} ${a.y}L${endX-side*8} ${endY}H${endX}`);
        pos(name,outer,endY);
      };
      leader(0,'rafters',[-4.6,22.2,1.5],-1);
      leader(1,'gates',[6,3,4],1);
    }else if(index===1){
      [-5.6,0,5.6].forEach((x,j)=>{
        paths[j].setAttribute('d',`M${p([x,.13,8.9])}L${p([x,.13,3.92])}M${p([x-.34,.13,4.72])}L${p([x,.13,3.92])}L${p([x+.34,.13,4.72])}`);
      });
      const a=point(0,-3.8,9.5);pos('ways',a.x,a.y+20);
    }else if(index===2){
      const a=point(3.8,5.1,9.5),b=point(3.8,0,9.5);
      paths[3].setAttribute('d',`M${a.x-5},${a.y}h10m-5,0V${b.y}m-5,0h10`);
      pos('road',a.x,point(3.8,-3.8,9.5).y+21);
    }else if(index===3){
      dimension(10,'span',[-2.9,.25,2.24],[2.9,.25,2.24],13);
    }else if(index===4){
      const left=s.yaw<0?-1.5:0,right=s.yaw>0?-1.5:0;
      dimension(11,'height',[-4.55,0,left],[-4.55,5.3,left],-10);
      dimension(12,'carved',[4.55,2,right],[4.55,5.3,right],10);
    }else if(index===5)dimension(4,'length',[-23,-13,10.04],[23,-13,10.04],12);
    else if(index===6){
      dimension(5,'base',[-17.1,-13,4],[17.1,-13,4],13);
      const a=point(0,-8.4,4);pos('wall',a.x,a.y);
    }else if(index===7){
      const a=point(-.83,0,0),b=point(1.02,0,.16);
      pos('coin',a.x,a.y+9*W/s.span*1.19+12);pos('sherd',b.x,b.y+9*W/s.span*1.12+12);
    }else if(index===8){
      for(const j of [0,1]){
        const x=j?20:-20,top=point(x,0,4),tip=point(x,j?-8:-11,4);
        paths[j+6].setAttribute('d',`M${top.x-5},${top.y}h10m-5,0L${tip.x},${tip.y}m-5,0h10`);
        pos(j?'west':'east',tip.x+(j?-1:1)*(labels.get(j?'west':'east')!.offsetWidth/2+12),tip.y);
        pos(j?'out':'in',top.x,point(x,6,-3).y-17);
      }
    }
    if(!shown){shown=true;for(const el of marks)el.toggleAttribute('data-on',Number(el.dataset.for)===index);}
  }

  function render(now:number){
    frame=0;
    if(!visible||document.hidden||!root.offsetHeight)return;
    const dt=previous?min(80,now-previous):16;
    const before=place;
    if(flight.playing){
      place=goal=flight.position;
      // Native playback owns the compositor. Avoid layout and style changes
      // on display ticks which cannot affect any visible cue.
      if(!flight.ended&&before===place){wake();return;}
      if(flight.ended){
        // Leave the last frame on screen while the exhibit is prepared. Do
        // not synchronously build two copies of the city mid-playback.
        if(!closeup&&!closeFailed){void loadCloseup();return;}
        flight.stop();
        go(4,true);
        auto=window.setTimeout(advance,(travel?.duration??0)+3800);
      }
    }else if(travel){
      const f=clamp((now-travel.start)/travel.duration);
      place=mix(travel.from,travel.to,ease(0,1,f));
      if(f===1)travel=undefined;
    }else place=reduce.matches?goal:mix(place,goal,1-Math.exp(-dt/154));
    if(abs(goal-place)<.001)place=goal;
    const end=ease(stops[last-1]+.16,stops[last]-.10,place);
    const woven=end===1&&!failed;
    root.toggleAttribute('data-deep',end>=.74&&!failed);
    root.toggleAttribute('data-weaving',end>0&&!failed);
    root.toggleAttribute('data-woven',woven);
    if(end>0){
      const sweep=ease(.15,.88,end);
      stage.style.setProperty('--selvage',`${100*(1-sweep)}%`);
      stage.style.setProperty('--unravel',`${100*sweep}%`);
      stage.style.setProperty('--remaining',String(1-ease(.01,.18,end)));
      stage.style.setProperty('--unfold',String(ease(.86,1,end)));
      stage.style.setProperty('--legend',String(ease(.48,.68,end)));
      stage.style.setProperty('--seam',String(sin(PI*sweep)));
    }
    weave.render(failed?0:end,woven);
    if(woven){
      if(short.matches&&current!==last)window.scrollBy({top:root.getBoundingClientRect().top-40,behavior:'instant'});
      take(last);flight.release();clearTimeout(idle);previous=0;
      for(const key of ['data-turn','data-three-active','data-city','data-film','data-cut','data-coin','data-approach','data-sectioning','data-specimen'])root.removeAttribute(key);
      if(travel||goal!==place)wake();return;
    }
    const film=flight.available&&!failed;
    if(!flight.available&&!flight.playing&&!travel&&root.hasAttribute('data-playing')&&!auto)pause();
    root.toggleAttribute('data-realtime',!flight.available);
    if(place<4.42)root.removeAttribute('data-sectioning');
    const aperture=!failed&&place<0;
    root.toggleAttribute('data-coin',aperture);
    // The square travels right to centre, then gives way to the actual sky.
    const passage=ease(-.23,0,place);
    root.style.setProperty('--day',String(passage));
    root.style.setProperty('--bank',`${50*ease(first,-.56,place)}%`);
    const showChronicle=ease(.02,.10,place)*(1-ease(1.88,1.94,place));
    const showEraStrip=ease(.02,.10,place)*(1-ease(4.02,4.20,place));
    root.style.setProperty('--chronicle',String(showChronicle));
    root.style.setProperty('--era-strip',String(showEraStrip));
    eraStrip.toggleAttribute('data-on',showEraStrip>.5);
    const activeEra=place<.40?0:place<.80?1:place<1.22?2:place<1.60?3:place<2.98?4:5;
    eraCards.forEach((el,idx)=>el.toggleAttribute('data-active',showChronicle>.05&&idx===activeEra));
    eraBtns.forEach((el,idx)=>{if(idx===activeEra&&showEraStrip>.1)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');});
    if(!failed){
      if(!film || (!closeup&&max(place,goal)>3.2) || (closeup&&!closeup.ready&&max(place,goal)>stops[7]))void load();
      if(film&&!flight.playing&&max(place,goal)>.2)void loadCloseup();
    }
    if(closeup&&!carving&&max(place,goal)>=stops[7]){
      carving=true;
      void closeup.carve().then(wake).catch(error=>console.warn('Carving unavailable',error));
    }
    if(closeup&&!preparing&&max(place,goal)>stops[8]){
      preparing=true;
      void closeup.prepare().then(wake).catch(error=>{console.warn('Kaifeng finds unavailable',error);dropCloseup();});
    }
    const waitCloseup=!!(closeup&&!closeup.ready&&place>stops[8]+.17);
    if(waitCloseup&&!scene){
      if(place!==goal||travel)wake();
      return;
    }
    if(!scene&&!failed&&!film){
      if(travel)travel.start+=dt;
      return;
    }
    // The film is an opaque foreground plate. A moving survey edge cuts
    // it away, with the same gate in perspective directly underneath.
    const cut=film?(closeup||scene?ease(4.42,4.78,place):0):1;
    if(film){
      root.toggleAttribute('data-ready',true);
      if(cut<1)flight.seek(min(place,4.78));else flight.release();
    }
    root.style.setProperty('--edge',`${cut*100}%`);
    root.toggleAttribute('data-cut',cut>0&&cut<1);
    root.style.setProperty('--pan',`${50+5*sin(ease(.82,2.45,place)*PI)+29*(1-ease(first,-.5,place))}%`);
    root.toggleAttribute('data-film',cut<1);
    if(failed){place=0;return;}
    let i=0;while(i<last-1&&place>=cuts[i+1])i++;
    take(i);
    // No geometry, projection or layout reads are needed for either film layer.
    if(cut===0){
      root.style.setProperty('--proof','0');
      const leave=ease(-.832,-.716,place);
      root.style.setProperty('--copy',String(1-leave));
      root.style.setProperty('--rise',`${-25*leave}px`);
      root.style.setProperty('--caption',String(ease(1.12,1.37,place)*(1-ease(3.04,3.48,place))));
      root.style.setProperty('--city','1');
      root.style.setProperty('--exhibit','0');
      root.toggleAttribute('data-city',true);root.toggleAttribute('data-approach',true);
      root.toggleAttribute('data-cruise',leave===1);
      root.toggleAttribute('data-exchange',place>3.48);
      for(const key of ['data-turn','data-specimen','data-three-active'])root.removeAttribute(key);
      hold=undefined;spin=pitch=0;previous=place!==goal?now:0;
      clearTimeout(idle);
      if(flight.playing||travel||place!==goal)wake();
      return;
    }
    const s=track(place),phone=compact.matches,stack=phone&&!short.matches;
    if(aperture&&scene?.coin){
      root.style.setProperty('--proof','0');
      const f=264*(1-place/first);
      const active=flight.playing||!!travel||goal!==place;
      const leave=ease(-.827,-.708,place);
      root.style.setProperty('--copy',String(1-leave));
      root.style.setProperty('--rise',`${-25*leave}px`);
      root.toggleAttribute('data-cruise',leave===1);
      root.toggleAttribute('data-approach',true);root.toggleAttribute('data-city',true);
      for(const key of ['data-turn','data-specimen','data-three-active','data-exchange'])root.removeAttribute(key);
      root.style.setProperty('--city','1');root.style.setProperty('--exhibit','0');
      clearTimeout(idle);clearTimeout(settleTimer);previous=active?now:0;
      if(active)settledRest=false;
      if(active&&!scene.lowPower&&dt>40)late=min(10,late+1);
      else if(!active&&settledRest)late=0;
      const coinRatio=activeDensity(active);
      scene.resize(W,H,coinRatio);
      s.city=1;s.yaw=-22;s.pitch=14;s.target=[-220,0,-390];s.span=3260;
      s.x=.5;s.y=.57;scene.portal(s);
      scene.coin(f,active);
      if(active){
        settleTimer=window.setTimeout(()=>{settledRest=true;slicedBgDrawn=false;wake();},180);
        wake();
      }else if(!settledRest){
        settleTimer=window.setTimeout(()=>{settledRest=true;slicedBgDrawn=false;wake();},180);
      }
      return;
    }
    const exhibit=ease(.29,.86,s.lens);
    root.style.setProperty('--exhibit',String(exhibit));
    root.toggleAttribute('data-specimen',exhibit>.54);
    const x=place-approach;
    const room=stack?max(98,H-above-(innerHeight<=740?62:84)-chrome):H;
    const width=phone?W:W*.65;
    const gateHeight=32-6*ease(.5,1,s.lift)-6*s.roads;
    const vertical=s.site<=1?mix(gateHeight,12,s.site):s.site<=2?mix(12,7.7,s.site-1):mix(7.7,32,s.site-2);
    const fit=max(s.span,(vertical+16*ease(1.7,2.8,x)*(1-ease(3.1,3.9,x))+7*sin(PI*s.field)+6*ease(7.7,8.2,x)*(1-ease(8.2,9,x)))*width/room);
    const exchange=Math.abs(sin(PI*s.site));
    const tableY=stack?(above+room*(H<580?.46:.5))/H:.47;
    const tableX=phone?.5:.675-.175*exchange*exchange;
    const city=1-ease(1.72,2.30,x);
    const close=ease(1.54,2.30,x);
    const far=phone?max(188,302*W/H):max(345,190*W/H);
    const titleBottom=get<HTMLElement>('[data-say="0"]').offsetHeight+get('.text').offsetTop;
    const horizon=max(stack?.30:.24,(titleBottom+10)/H);
    const centre=max(stack?.60:.55,horizon+.21);
    s.city=city;
    // Six-dynasty state: 0=Wei Daliang, 1=Tang Bianzhou, 2=Song Dongjing,
    // 3=Jin Bianjing, 4=Ming Kaifeng, 5=Qing Kaifeng (returns to Song at gate close-up).
    const d1=ease(.30,.48,place);
    const d2=ease(.70,.88,place);
    const d3=ease(1.12,1.30,place);
    const d4=ease(1.50,1.68,place);
    const d5=ease(2.85,3.26,place);
    const dReturn=ease(3.96,4.42,place);
    s.dynasty=mix(d1+d2+d3+d4+d5,2.0,dReturn);
    s.epoch=ease(0,.34,place)*.52+ease(.34,.82,place)*.48;
    s.tide=ease(1.94,3.72,place);
    // Decoupled art-directed weather per dynasty (crisp sunlit daylight for Tang, Song & Qing).
    const weiFlood=ease(.18,.28,place)*(1-ease(.34,.44,place))*.14;
    const jinClouds=ease(1.18,1.36,place)*(1-ease(1.48,1.62,place))*.08;
    const mingOminous=ease(1.66,1.94,place)*.22;
    const flood1642Storm=ease(1.94,2.24,place)*(1-ease(2.58,2.88,place));
    s.storm=min(1,max(weiFlood,jinClouds,mingOminous,flood1642Storm));
    const weiDawn=ease(.02,.18,place)*(1-ease(.32,.46,place))*.26;
    const jinAutumn=ease(1.20,1.38,place)*(1-ease(1.54,1.68,place))*.52;
    const duskRecede=ease(2.60,2.84,place)*(1-ease(3.12,3.46,place));
    s.dusk=min(1,max(weiDawn,jinAutumn,duskRecede));
    s.x=tableX;s.y=tableY;

    // 9-segment cinema choreography (100% smoothly blended & reversible):
    // 0.00 -> 0.40  Wei Daliang: high misty dawn terrace over the Honggou
    // 0.40 -> 0.80  Tang Bianzhou: clear side-glide along the bright Bian Canal
    // 0.80 -> 1.22  Northern Song Dongjing: grand sunny sweeping aerial orbit
    // 1.22 -> 1.60  Jin Bianjing: diagonal amber-lit plunge toward thickened rampart
    // 1.60 -> 1.94  Ming Kaifeng: low skim along blue-grey brick wall into west suburb
    // 1.94 -> 2.66  1642 Flood: low 3/4 street push beneath brooding storm clouds
    // 2.66 -> 3.22  Dusk Silt: golden 15.5 deg low crane pullback (god-rays + red silt)
    // 3.22 -> 3.92  Qing Rebuilding: axial west-road dolly framing raised new houses
    // 3.92 -> 4.42  Shuntian Gate: ceremonial low-angle push into Three.js AgX exhibit
    const mTang=ease(.30,.72,place);
    const mSong=ease(.72,1.16,place);
    const mJin=ease(1.16,1.56,place);
    const mMing=ease(1.56,1.94,place);
    const mFlood=ease(1.94,2.66,place);
    const mDusk=ease(2.66,3.22,place);
    const mQing=ease(3.22,3.92,place);
    const mGate=ease(3.92,4.42,place);

    let cYaw=mix(-24,-10,ease(0,.40,place));
    cYaw=mix(cYaw,28,mTang);
    cYaw=mix(cYaw,-22,mSong);
    cYaw=mix(cYaw,18,mJin);
    cYaw=mix(cYaw,-10,mMing);
    cYaw=mix(cYaw,26,mFlood);
    cYaw=mix(cYaw,-14,mDusk);
    cYaw=mix(cYaw,0,mQing);
    cYaw=mix(cYaw,0,ease(3.92,4.24,place));

    let cPitch=mix(14,19,ease(0,.40,place));
    cPitch=mix(cPitch,22,mTang);
    cPitch=mix(cPitch,25,mSong);
    cPitch=mix(cPitch,17,mJin);
    cPitch=mix(cPitch,14,mMing);
    cPitch=mix(cPitch,11.5,mFlood);
    cPitch=mix(cPitch,15.5,mDusk);
    cPitch=mix(cPitch,13.5,mQing);
    const pitchDip=sin(PI*ease(3.92,4.26,place));
    cPitch=mix(cPitch,8,mGate)-2.0*pitchDip;

    let cSpan=mix(3260,1180,ease(0,.40,place));
    cSpan=mix(cSpan,760,mTang);
    cSpan=mix(cSpan,1020,mSong);
    cSpan=mix(cSpan,240,mJin);
    cSpan=mix(cSpan,112,mMing);
    cSpan=mix(cSpan,52,mFlood);
    cSpan=mix(cSpan,66,mDusk);
    cSpan=mix(cSpan,56,mQing);
    cSpan=mix(cSpan,39,mGate)-4*sin(PI*ease(3.92,4.26,place));

    let cTX=mix(-220,-60,ease(0,.40,place));
    cTX=mix(cTX,-90,mTang);
    cTX=mix(cTX,0,mSong);
    cTX=mix(cTX,-18,mJin);
    cTX=mix(cTX,0,mMing);
    cTX=mix(cTX,-4,mFlood);
    cTX=mix(cTX,-3,mDusk);
    cTX=mix(cTX,0,mQing);

    let cTY=mix(0,2.0,ease(0,.40,place));
    cTY=mix(cTY,2.6,mTang);
    cTY=mix(cTY,3.2,mSong);
    cTY=mix(cTY,3.0,mJin);
    cTY=mix(cTY,2.4,mMing);
    cTY=mix(cTY,2.0,mFlood);
    cTY=mix(cTY,2.4,mDusk);
    cTY=mix(cTY,2.2,mQing);
    cTY=mix(cTY,6.4,mGate)-1.2*pitchDip;

    let cTZ=mix(-390,-260,ease(0,.40,place));
    cTZ=mix(cTZ,-320,mTang);
    cTZ=mix(cTZ,-180,mSong);
    cTZ=mix(cTZ,16,mJin);
    cTZ=mix(cTZ,86,mMing);
    cTZ=mix(cTZ,114,mFlood);
    cTZ=mix(cTZ,106,mDusk);
    cTZ=mix(cTZ,74,mQing);
    cTZ=mix(cTZ,0,mGate);

    const aerial=mix(cSpan,fit*W/width,close);
    if(city>0){
      const baseX=mix(mix(.5,phone?.5:.54,mTang),.5,mMing);
      const baseY=mix(mix(.57,centre,mTang*.55),mix(.58,.513,mGate),mFlood);
      s.x=mix(baseX,tableX,close);
      s.y=mix(baseY,tableY,close);
      s.yaw=mix(cYaw,s.yaw,close);
      s.pitch=mix(cPitch,s.pitch,close);
      s.target=[
        mix(cTX,s.target[0],close),
        mix(cTY,s.target[1],close),
        mix(cTZ,s.target[2],close),
      ];
    }
    root.style.setProperty('--city',String(city));root.toggleAttribute('data-city',city>.02);
    const leave=1;
    root.style.setProperty('--caption',String(ease(1.94,2.14,place)*(1-ease(3.74,4.08,place))));
    root.toggleAttribute('data-exchange',(place>3.96&&place<cuts[4])||
      exchange>.36||
      (stack&&place>stops[4]+.17&&place<stops[5]-.16)||
      (s.lens>.08&&s.lens<.84));
    root.style.setProperty('--copy',String(1-leave));
    root.style.setProperty('--rise',`${-32*leave}px`);
    root.toggleAttribute('data-cruise',leave===1);
    root.toggleAttribute('data-approach',city>.42);
    root.toggleAttribute('data-turn',current>=4&&city===0);
    const moving=abs(place-before)>.0001||!!travel;
    if(moving&&!hold){spin*=Math.exp(-dt/150);pitch*=Math.exp(-dt/150);}
    if(current<4)spin=pitch=0;
    const animated=flight.playing||!!travel||place!==goal;
    s.moving=animated;
    previous=animated?now:0;
    clearTimeout(idle);clearTimeout(prewarmTimer);clearTimeout(settleTimer);
    if(animated||hold)settledRest=false;
    else if(!settledRest)settleTimer=window.setTimeout(()=>{settledRest=true;slicedBgDrawn=false;wake();},180);
    if(!film&&scene&&!flight.playing){
      if(max(goal,place)>3.65)void loadCloseup();
      else if(!animated&&!closeup&&!closeFailed){
        prewarmTimer=window.setTimeout(()=>{if(!flight.playing&&!travel&&place===goal)void loadCloseup();},900);
      }
    }
    if(scene||closeup){
      if(scene&&closeFailed&&!loadedFinds && max(goal,place)>stops[8]){loadedFinds=true;void scene.materials().then(wake);}
      if(animated&&!scene?.lowPower&&dt>40)late=min(10,late+1);
      else if(!animated&&settledRest)late=0;
      s.span=aerial;s.yaw+=spin;s.pitch+=pitch;
      if(!film&&city>0){
        const lock=ease(3.9,4.42,place)*(1-ease(4.78,5,place));
        s.span=mix(s.span,39,lock);s.x=mix(s.x,.5,lock);s.y=mix(s.y,.513,lock);
        s.pitch=mix(s.pitch,8,lock);s.yaw*=1-lock;
        s.target[1]=mix(s.target[1],6.4,lock);
      }
      const density=activeDensity(animated||!!hold);
      const night=document.documentElement.dataset.mode==='dark';
      let project:ReturnType<Scene['draw']>|undefined;
      const slicing=!film&&closeup&&place>=4.42&&place<4.78;
      root.toggleAttribute('data-sectioning',!!slicing);
      if(!slicing)slicedBgDrawn=false;
      if(slicing&&scene&&!slicedBgDrawn){
        const edge=ease(4.42,4.78,place);
        root.style.setProperty('--edge',`${100*edge}%`);
        scene.resize(W,H,density);
        scene.draw({...gate,pitch:8,target:[0,6.4,0],span:39,x:.5,y:.513,city:1,tide:1,epoch:1},night);
        slicedBgDrawn=true;
      }else if(slicing){
        const edge=ease(4.42,4.78,place);
        root.style.setProperty('--edge',`${100*edge}%`);
      }
      if((film||closeup&&place>=4.42) && city>0){
        // Match the last gate frame, then orbit and separate its timberwork.
        const t=ease(4.78,5.02,place);
        const portrait=film&&matchMedia('(max-aspect-ratio:10/11) and (min-height:540px)').matches;
        const imageH=H*(portrait?.78:1);
        const sourceW=max(W,imageH*16/9);
        const sourceH=sourceW*9/16;
        const shift=portrait?.5:matchMedia('(min-aspect-ratio:19/10)').matches?.15:.35;
        const cy=film?(H-imageH+sourceH*.513-(sourceH-imageH)*shift)/H:.513;
        s.perspective=1-t;
        s.target[1]=mix(6.4,s.target[1],t);
        s.city=0;s.x=mix(.5,tableX,t);s.y=mix(cy,tableY,t);
        s.yaw=mix(0,s.yaw,t);s.pitch=mix(8,s.pitch,t);
        s.span=mix(film?39*W/sourceW:39,fit*W/width,t);
      }
      const distance=place-stops[current];
      const focus=current<4?0:ease(-.21,-.025,distance)*(1-ease(.17,.32,distance));
      // A quiet automatic emphasis on arrival. Lock holds the full survey
      // treatment across views until the reader releases it.
      strength=reduce.matches?+locked:mix(fromStrength,+locked,ease(0,320,now-change));
      if(strength!==+locked)wake();
      s.proof=focus*(.08+.92*strength);
      if(current===11)s.proof*=.33;
      if(current===10)s.proof*=.56;
      const emphasis=focus*(.24+.76*strength);
      root.style.setProperty('--proof',String(emphasis));
      if(closeup&&!waitCloseup&&s.city===0){
        try{project=closeup.render(s,W,H,density,night);}
        catch(error){console.warn('Close-up render failed',error);dropCloseup();}
      }
      root.toggleAttribute('data-three-active',!!project);
      if(!project&&scene){
        scene.resize(W,H,density);project=scene.draw(s,night);
      }
      if(!project){wake();return;}
      if(end>0){
        const a=project([-20,-5,4]),b=project([20,-5,4]);
        weave.unwind(a.x,b.x,(a.y+b.y)/2);
      }
      const settled=current>=4&&place>stops[current]-.105&&(place<stops[current]+.185||current===last-1);
      if(!settled&&shown){marks.forEach(el=>el.removeAttribute('data-on'));shown=false;}
      if(city<1)annotate(project,s,settled);
      if(emphasis>0)traceEvidence(current,project,ink,ticks);
      const specimen=s.lens>.6;
      shadow.style.opacity=String((1-s.proof*.78)*(1-exchange)*(specimen?ease(.6,1,s.lens):1-ease(0,.46,s.lens)));
      extra.style.opacity=String(ease(.6,1,s.lens));
    }
    if(animated && (scene||closeup))wake();
    else if(!film && scene && place<4.42 && city>.8&&(s.tide<.15||s.tide>.85)&&!reduce.matches&&!hold){
      // The camera is still. Reuse depth and redraw the moving meshes only.
      const traffic=()=>{
        if(!visible||frame||document.hidden||!scene||!root.offsetHeight)return;
        scene.animate(performance.now()/1000);
        idle=window.setTimeout(traffic,late>5?90:60);
      };
      idle=window.setTimeout(traffic,60);
    }
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!root.hasAttribute('data-turn')||!e.isPrimary||e.button!==0||(!scene&&!closeup))return;
    pause();hold={id:e.pointerId,x:e.clientX,y:e.clientY,spin,pitch};canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!hold||hold.id!==e.pointerId||!root.hasAttribute('data-turn'))return;
    const bound=current===4?52:current===11?48:current===12?8:current===7||current===8?28:19;
    spin=max(-bound,min(bound,hold.spin+(e.clientX-hold.x)/W*135));
    const start=shots[current-3].pitch;
    if(e.pointerType!=='touch'&&current!==12)pitch=max(6-start,min(min(77-start,16),hold.pitch+(e.clientY-hold.y)/H*51));
    wake();
  });
  canvas.addEventListener('lostpointercapture',()=>{hold=undefined;wake();});
  canvas.addEventListener('webglcontextlost',fallback);
  function reset(){
    pause();root.toggleAttribute('data-flat',flat());layout();scroll();place=goal;take(max(0,current));wake();
  }
  root.setAttribute('data-live','');reset();
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;root.toggleAttribute('data-off',!visible);if(visible){scroll();wake();}else pause();
  }).observe(stage);
  new MutationObserver(()=>{layout();wake();}).observe(document.documentElement,{attributes:true,attributeFilter:['data-mode','data-focus']});
  const resize=new ResizeObserver(layout);resize.observe(stage);voices.forEach(v=>resize.observe(v));
  addEventListener('scroll',()=>{if(!queued)queued=requestAnimationFrame(()=>{queued=0;scroll();});},{passive:true});
  reduce.addEventListener('change',reset);short.addEventListener('change',reset);
  addEventListener('resize',()=>{layout();scroll();wake();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else wake();});
}
