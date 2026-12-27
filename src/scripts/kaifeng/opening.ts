/** One reversible camera rail. The city, gate, people and terrain are 3D meshes.
 * There is no orbit control until the camera reaches the cutaway. */
import {bindFlight} from './flight';
import type { Scene, Shot } from './renderer';
import type { V3 } from '../gl';
const {min,max,abs,sin,cos,PI}=Math;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const clamp=(x:number)=>min(1,max(0,x));
const ease=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
// Arrival and hold at each chapter, in viewport heights. The camera is a
// function of progress, not a chain of callbacks that can overtake each other.
const approach=2.7;
const stops=[0,1.70,2.26,2.91,...[2.89,3.95,5.03,6.15,7.14,8.1,9.06].map(x=>x+approach)];
const cuts=[0,1.12,1.96,2.51,...[2.31,3.49,4.54,5.62,6.64,7.61,8.61].map(x=>x+approach)];
const last=stops.length-1,run=13.8;
// The first 2.55 viewport heights are dedicated to the aerial descent. Keep
// the original excavation timings independent of the length of that flight.
const rail=(p:number)=>p+1.8*ease(0,.75,p);
function progress(distance:number){
  if(distance>=2.55)return distance-1.8;
  if(distance<=0)return 0;
  let lo=0,hi=.75;
  for(let i=0;i<18;i++){const mid=(lo+hi)*.5;if(rail(mid)<distance)lo=mid;else hi=mid;}
  return (lo+hi)*.5;
}
const gate:Shot={yaw:0,pitch:15,target:[0,5,0],span:42,x:.675,y:.47,field:0,city:0,tide:0,epoch:0,lift:0,roads:0,dig:0,lens:0,highlight:0,turn:0};
const shots:Shot[]=[gate,
  {...gate,yaw:27,pitch:16,span:43,target:[0,12.1,0],lift:.5},
  {...gate,yaw:9,pitch:53,span:40,target:[0,1.2,1.4],lift:1},
  {...gate,yaw:22,pitch:22,target:[0,1,1],lift:1,roads:1},
  {...gate,yaw:-31,pitch:30,span:54,target:[0,-5,2],lift:1,roads:1,field:1,dig:.38},
  {...gate,yaw:9,pitch:12,span:52,target:[0,-5,1],field:1,dig:1,highlight:1},
  {...gate,yaw:-9,pitch:65,span:42.84,target:[.36,0,0],field:1,dig:1,lens:1,turn:1},
  {...gate,pitch:4,span:52,target:[0,-5,1],field:1,dig:1},
];
function track(x:number) {
  let index=0;
  while(index<shots.length-1 && x>=stops[index+4])index++;
  const a=shots[index],b=shots[min(shots.length-1,index+1)];
  const t=index===shots.length-1?0:ease(index===0?2.13+approach:stops[index+3]+.17,stops[index+4],x);
  const s={...a};
  for(const key of ['yaw','pitch','span','lift','roads','field','dig','highlight','turn','lens'] as const) s[key]=mix(a[key],b[key],t);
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
  }else if(index===3){
    const cross=sin(PI*t);
    s.span+=31*cross;s.field=ease(.04,.96,t);s.yaw+=9*cross;
    s.target[0]-=13*cross;s.target[2]+=7*cross;s.pitch-=5*cross;
  }else if(index===4){
    const sink=sin(PI*t);
    s.dig=mix(.38,1,ease(6.15,7.12,x-approach));
    s.pitch-=7*sink;s.yaw+=11*sink;s.target[2]+=5*sink;s.span-=4*sink;
  }else if(index===5){
    const into=sin(PI*t);
    s.target[0]-=into*9;s.target[1]+=into*2.4;s.target[2]-=into*1.6;
    s.span-=9*into;s.yaw-=18*into;s.pitch+=15*into;s.turn+=.16*into;
  }else if(index===6){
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
  const next=get<HTMLButtonElement>('.next'),play=get<HTMLButtonElement>('.play');
  const marks=[...root.querySelectorAll<HTMLElement>('[data-for]')];
  const labels=new Map(Array.from(root.querySelectorAll<HTMLElement>('[data-label]'),el=>[el.dataset.label!,el]));
  const paths=[...root.querySelectorAll<SVGPathElement>('.lines path')];
  const zh=document.documentElement.lang.startsWith('zh');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),short=matchMedia('(max-height:539px)'),compact=matchMedia('(max-width:959px)');
  const flat=()=>reduce.matches||short.matches;
  let scene:Scene|undefined,closeup:import('./three-closeup').Closeup|undefined,closeLoading=false,loading=false,failed=false,loadedFinds=false;
  let closeFailed=false;
  let W=1,H=1,idle=0,ratio=1,above=0,chrome=0,visible=true,shown=false,current=-1;
  let goal=0,place=0,frame=0,previous=0,late=0,spin=0,pitch=0,queued=0;
  let auto=0,travel:{start:number;from:number;to:number;duration:number}|undefined;
  let hold:{id:number;x:number;y:number;spin:number;pitch:number}|undefined;
  function wake(){if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(render);}
  const flight=bindFlight(get<HTMLVideoElement>('[data-flight]'),get<HTMLCanvasElement>('[data-scrub]'),wake);
  function pause(){
    if(flight.playing)goal=place;
    flight.stop();clearTimeout(auto);auto=0;root.removeAttribute('data-playing');
    play.setAttribute('aria-label',play.dataset.play!);
  }
  function take(i:number){
    if(i===current)return;
    current=i;root.dataset.view=String(i);
    voices.forEach((v,j)=>{
      v.inert=i!==j;v.setAttribute('aria-hidden',String(i!==j));v.toggleAttribute('data-current',i===j);
      if(j===i)buttons[j].setAttribute('aria-current','step');else buttons[j].removeAttribute('aria-current');
    });
    const label=i===last?(zh?'阅读报告':'Read report'):i===0&&!flat()?(zh?'向下滚动':'Scroll down'):(zh?'下一幕':'Next view');
    next.querySelector('span')!.textContent=label;next.setAttribute('aria-label',label);
    shown=false;marks.forEach(el=>el.removeAttribute('data-on'));
    above=voices[current].offsetHeight+get('.text').offsetTop+8;
    hold=undefined;
  }
  function layout(){
    W=space.clientWidth||1;H=space.clientHeight||1;
    above=voices[max(0,current)].offsetHeight+get('.text').offsetTop+8;
    ratio=min(devicePixelRatio||1,2,1820/W,1520/H);
    wake();
  }
  function scroll(){
    const rect=root.getBoundingClientRect();
    const gap=max(0,rect.top-60);
    if(gap!==chrome){chrome=gap;stage.style.setProperty('--chrome',`${gap}px`);}
    document.documentElement.toggleAttribute('data-past-opening',rect.bottom<80);
    if(!flight.playing&&!flat()&&root.offsetHeight&&!failed)goal=progress(clamp((60-rect.top)/max(1,rect.height-stage.offsetHeight))*run);
    wake();
  }
  function align(value:number){
    goal=value;
    if(!flat()){
      const y=root.getBoundingClientRect().top+scrollY-60+(root.offsetHeight-stage.offsetHeight)*rail(goal)/run;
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
    if(current===last){place=0;align(0);take(0);}
    if(flight.play(place)){travel=undefined;wake();}else advance();
  });
  buttons.forEach((button,i)=>button.addEventListener('click',()=>{pause();go(i);}));
  next.addEventListener('click',()=>{pause();go(current+1);});
  root.addEventListener('click',e=>{if((e.target as Element).closest('a')){pause();travel=undefined;}});
  function manual(e:Event){
    if((e.target as Element)?.closest?.('.transport'))return;
    if(e instanceof KeyboardEvent&&!['PageUp','PageDown','Home','End','ArrowUp','ArrowDown',' '].includes(e.key))return;
    if(flight.playing)align(place);
    pause();travel=undefined;
  }
  for(const key of ['wheel','touchstart','keydown'])window.addEventListener(key,manual,{passive:true});
  function fallback(){
    dropCloseup();pause();scene=undefined;failed=true;loading=false;travel=undefined;place=goal=0;
    root.removeAttribute('data-ready');root.removeAttribute('data-live');root.removeAttribute('data-turn');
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
    if(closeLoading||closeup||closeFailed||!scene)return;
    closeLoading=true;
    try{
      const module=await import('./three-closeup');
      if(!scene)return;
      closeup=await module.createCloseup(threeCanvas,scene.models);
      wake();
    }catch(error){console.warn('Kaifeng close-up unavailable',error);dropCloseup();}
    finally{closeLoading=false;}
  }
  async function load(){
    if(loading||failed||scene)return;
    loading=true;
    try {
      const img=new Image();img.src='/kaifeng/section-sm.webp';
      const [renderer]=await Promise.all([import('./renderer'),img.decode()]);
      scene=renderer.createScene(canvas,img);loading=false;root.setAttribute('data-ready','');wake();
    }catch(error){console.warn('Kaifeng opening unavailable',error);fallback();}
  }
  // Guides are projected anew when the reader turns a model, not pinned to the screen.
  function annotate(project:ReturnType<Scene['draw']>,s:Shot,settled:boolean){
    const point=(x:number,y:number,z:number)=>project(s.lens>.6?[x*9,y*9,z*9]:[x,y,z]);
    const pos=(name:string,x:number,y:number,angle=0)=>{
      const el=labels.get(name)!;
      const pad=el.offsetWidth*.5+4;
      el.style.transform=`translate(${min(W-pad,max(pad,x))}px,${min(H-13,max(13,y))}px) translate(-50%,-50%) rotate(${angle}rad)`;
    };
    const p=(v:V3)=>{const a=project(v);return `${a.x},${a.y}`;};
    const dimension=(j:number,name:string,a:V3,b:V3,dy:number)=>{
      const u=project(a),v=project(b),angle=Math.atan2(v.y-u.y,v.x-u.x);
      const nx=-sin(angle),ny=cos(angle);
      const xy=(q:typeof u,d:number)=>`${q.x+nx*d} ${q.y+ny*d}`;
      paths[j].setAttribute('d',`M${xy(u,dy-5)}L${xy(u,dy+5)}M${xy(u,dy)}L${xy(v,dy)}M${xy(v,dy-5)}L${xy(v,dy+5)}`);
      pos(name,(u.x+v.x)/2+nx*(dy+16),(u.y+v.y)/2+ny*(dy+16),angle);
    };
    // Soft contact shadow beneath the projected footprint.
    if(s.lens>.6){
      const a=point(-.83,-.18,-.07),b=point(1.05,-.19,.16),r=9*W/s.span;
      shadow.style.clipPath=`ellipse(${r*.93}px ${r*.77}px at ${a.x+5}px ${a.y+r*.086}px)`;
      extra.style.clipPath=`ellipse(${r*.59}px ${r*.58}px at ${b.x+7}px ${b.y+r*.12}px)`;
    }else{
      extra.style.clipPath='inset(100%)';
      const gate=s.field<.5,w=gate?16:23,z=gate?9.5:4,y=gate?-3.8:-13;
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
    }else if(index===3)dimension(4,'length',[-23,-13,10.04],[23,-13,10.04],12);
    else if(index===4){
      dimension(5,'base',[-17.1,-13,4],[17.1,-13,4],13);
      const a=point(0,-8.4,4);pos('wall',a.x,a.y);
    }else if(index===5){
      const a=point(-.83,0,0),b=point(1.02,0,.16);
      pos('coin',a.x,a.y+9*W/s.span*1.19+12);pos('sherd',b.x,b.y+9*W/s.span*1.12+12);
    }else if(index===6){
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
      if(flight.ended){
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
    const film=flight.available&&!failed;
    if(!scene&&!failed&&(!film||max(place,goal)>2.33))void load();
    if(!scene&&!failed&&!film){place=min(place,.94);if(travel)travel.start+=dt;}
    if(film){
      root.setAttribute('data-ready','');
      if(place<4.96)flight.seek(place);else flight.release();
    }
    const filmMix=film?(scene?1-ease(4.42,4.96,place):1):0;
    root.style.setProperty('--film',String(filmMix));
    root.style.setProperty('--pan',`${50+5*sin(ease(.82,2.45,place)*PI)}%`);
    root.toggleAttribute('data-film',filmMix>0);
    if(failed){place=0;return;}
    let i=0;while(i<last&&place>=cuts[i+1])i++;
    take(i);
    const s=track(place),phone=compact.matches,stack=phone&&!short.matches;
    const exhibit=ease(.29,.86,s.lens);
    root.style.setProperty('--exhibit',String(exhibit));
    root.toggleAttribute('data-specimen',exhibit>.54);
    const x=place-approach;
    const room=stack?max(108,H-above-86-chrome):H;
    const width=phone?W:W*.65;
    const fit=max(s.span,(32+16*ease(1.7,2.8,x)*(1-ease(3.1,3.9,x))+7*sin(PI*s.field)+6*ease(5.7,6.2,x)*(1-ease(6.2,7,x)))*width/room);
    const tableY=stack?(above+room*.52)/H:.47;
    const tableX=phone?.5:.675;
    const city=1-ease(1.72,2.30,x);
    const close=ease(1.54,2.30,x);
    const far=phone?max(188,302*W/H):max(345,190*W/H);
    const titleBottom=get<HTMLElement>('[data-say="0"]').offsetHeight+get('.text').offsetTop;
    const horizon=max(stack?.30:.24,(titleBottom+10)/H);
    const centre=max(stack?.60:.55,horizon+.21);
    const initial=Math.atan((centre-horizon)*H/(W*.92))*180/PI;
    const bank=ease(0,1.56,place),crossing=ease(2.94,4.32,place);
    const terrace=max(42,58*W/H);
    const sweep=ease(1.18,2.35,place)*(1-ease(2.37,3.34,place));
    const plunge=ease(1.38,1.89,place)*(1-ease(1.89,2.29,place));
    const street=terrace*(1-.36*ease(1.22,2.87,place)-.33*plunge);
    const push=ease(3.89,4.43,place);
    const span=mix(mix(Math.exp(mix(Math.log(far),Math.log(street),bank)),max(25,23*W/H),push),fit*W/width,close);
    const panorama=1-ease(0,.78,place);
    const aerial=span*Math.pow(10,panorama);
    s.city=city;
    // Weather and terrain begin changing while the reader is still high above
    // the city. The full flood only arrives after the western approach is clear.
    s.epoch=ease(.026,.64,place);
    s.tide=ease(1.01,3.02,place);
    s.x=tableX;s.y=tableY;
    if(city>0){
      // First arc over the pool. Keep a common row of roofs in the foreground
      // during the flood, then clear the barbican on a rising, axial approach.
      const attention=bank*(1-crossing);
      s.x=mix(mix(phone?.5:.61,.49,bank),tableX,close)-.087*panorama*(phone?0:1);
      s.y=mix(mix(centre,.618,bank)-.105*crossing,tableY,close);
      const pitchAtStreet=Math.atan(.385*H/(W*.92))*180/PI;
      s.pitch=mix(mix(mix(initial,min(30,pitchAtStreet),bank),8,crossing)+11*sin(PI*crossing),s.pitch,close);
      s.yaw+=-17*sin(PI*ease(.05,3.67,place))+7*sin(PI*close)-22*panorama;
      // Swing across the current at roof height, then return on the road axis.
      s.yaw+=55*sweep;
      s.y+=.036*sweep;
      s.pitch+=-min(7,pitchAtStreet*.44)*plunge+1.5*sweep;
      s.y-=panorama*(stack?.025:.025);
      s.pitch=mix(s.pitch,Math.atan((centre-horizon+.06)*H/(W*.92))*180/PI,panorama);
      s.target=[-3*attention-3*sweep-179*sin(PI*panorama),mix(1.1*bank,6.4,crossing)+(s.target[1]-6.4)*close+1.84*plunge,mix(mix(14,103,bank),0,crossing)-448*panorama+6*sweep];
    }
    root.style.setProperty('--city',String(city));root.toggleAttribute('data-city',city>.02);
    const leave=ease(.105,.28,place);
    root.style.setProperty('--caption',String(ease(1.12,1.37,place)*(1-ease(3.04,3.48,place))));
    root.toggleAttribute('data-exchange',(place>3.48&&place<cuts[4])||
      (place>stops[6]+.31&&place<stops[7]-.30)||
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
    previous=animated?now:0;
    clearTimeout(idle);
    if(scene&&max(goal,place)>2.33)void loadCloseup();
    if(filmMix===1){
      root.removeAttribute('data-three-active');
      if(hold)hold=undefined;
      if(animated)wake();
      return;
    }
    if(scene){
      if(closeFailed&&!loadedFinds && max(goal,place)>7.7){loadedFinds=true;void scene.materials().then(wake);}
      if(animated)late=dt>35?min(12,late+1):max(0,late-.25);
      s.span=aerial;s.yaw+=spin;s.pitch+=pitch;
      const density=animated||hold?min(ratio,late>5?1:1.25):ratio;
      const night=document.documentElement.dataset.mode==='dark';
      let project:ReturnType<Scene['draw']>|undefined;
      if(film && city>0){
        // Match the last gate frame, then orbit and separate its timberwork.
        const t=ease(4.42,5,place);
        s.city=0;s.x=mix(.5,tableX,t);s.y=mix(.513,tableY,t);
        s.yaw=mix(0,s.yaw,t);s.pitch=mix(8,s.pitch,t);
        s.span=mix(39*min(1,W/H*9/16),fit*W/width,t);
      }
      if(closeup&&s.city===0){
        try{project=closeup.render(s,W,H,density,night);}
        catch(error){console.warn('Close-up render failed',error);dropCloseup();}
      }
      root.toggleAttribute('data-three-active',!!project);
      if(!project){
        scene.resize(W,H,density);project=scene.draw(s,night);
      }
      const settled=current>=4&&place>stops[current]-.105&&place<stops[current]+.185;
      if(!settled&&shown){marks.forEach(el=>el.removeAttribute('data-on'));shown=false;}
      if(city<1)annotate(project,s,settled);
      const specimen=s.lens>.6;
      const transfer=sin(PI*s.field);
      shadow.style.opacity=String((1-transfer)*(specimen?ease(.6,1,s.lens):1-ease(0,.46,s.lens)));
      extra.style.opacity=String(ease(.6,1,s.lens));
    }
    if(animated && scene)wake();
    else if(!film && scene && city>.8&&(s.tide<.15||s.tide>.85)&&!reduce.matches&&!hold){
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
    if(!root.hasAttribute('data-turn')||!e.isPrimary||e.button!==0||!scene)return;
    pause();hold={id:e.pointerId,x:e.clientX,y:e.clientY,spin,pitch};canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!hold||hold.id!==e.pointerId||!root.hasAttribute('data-turn'))return;
    const bound=current===4?52:current===9?48:current===10?8:19;
    spin=max(-bound,min(bound,hold.spin+(e.clientX-hold.x)/W*135));
    const start=shots[current-3].pitch;
    if(e.pointerType!=='touch'&&current!==10)pitch=max(6-start,min(min(77-start,16),hold.pitch+(e.clientY-hold.y)/H*51));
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
