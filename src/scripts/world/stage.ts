import {runOpening, clamp01} from '../opening';

export const smooth = (a:number,b:number,x:number) => {
  const t=clamp01((x-a)/(b-a));
  return t*t*(3-2*t);
};
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export function noise(n:number){
  const v=Math.sin(91.345*n+34.71)*47453.457;
  return v-Math.floor(v);
}
export type Mark={left:number;top:number;width:number;height:number;detail:string};
export type Frame={
  ctx:CanvasRenderingContext2D; w:number; h:number; x:number; y:number; size:number;
  at:number; time:number; zh:boolean; dark:boolean; stacked:boolean; still:boolean; ink:string; paper:string;
};

/** Shared playback and projection only. In portrait, reserve a band for the story above the print. */
export function project(kind:string, lens:number[], paint:(f:Frame)=>void, marks:(step:number,zh:boolean)=>Mark[]){
  const root=document.querySelector<HTMLElement>(`[data-opening=${kind}]`);
  if(!root)return;
  const canvas=root.querySelector<HTMLCanvasElement>('canvas[data-cinema]')!;
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx){root.dataset.flat='';return;}
  const chapters=[...root.querySelectorAll<HTMLElement>('[data-scene]')];
  const zh=root.dataset.lang==='zh';
  let time=0, ratio=1, last=-1, lastWidth=0, dirty=true;
  const play=root.querySelector('[data-play]')!;
  const inspect=root.querySelector<HTMLElement>('[data-inspect]')!;
  const buttons=[...inspect.querySelectorAll('button')];
  const output=inspect.querySelector('output')!;
  const hint=inspect.querySelector<HTMLElement>('.instruction')!;
  let selected=-1, currentStep=-1;
  function show(index:number){
    hint.hidden=index>=0;output.hidden=index<0;
    output.value=buttons[index]?.ariaLabel??'';
  }
  function select(index:number){
    selected=index;
    buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===index)));
    show(index);
  }
  buttons.forEach((b,i)=>{
    b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show(i);});
    b.addEventListener('pointerleave',()=>show(selected));
    b.addEventListener('focus',()=>show(i));
    b.addEventListener('blur',()=>show(selected));
    b.addEventListener('click',()=>{
      if(play.getAttribute('aria-pressed')==='true') (play as HTMLButtonElement).click();
      select(selected===i?-1:i);
    });
    b.addEventListener('keydown',e=>{if(e.key==='Escape')select(-1);});
  });
  // Hit areas use the drawing's 800-unit coordinate space, not canvas backing pixels.
  function position(step:number,x:number,y:number,size:number){
    inspect.style.setProperty('--side',`${size}px`);
    inspect.style.setProperty('--cx',`${x}px`);
    inspect.style.setProperty('--cy',`${y}px`);
    if(step===currentStep)return;
    currentStep=step;
    const areas=step<2?[]:marks(step,zh);
    inspect.hidden=!areas.length;
    buttons.forEach((b,i)=>{
      const area=areas[i];
      b.hidden=!area;
      if(!area)return;
      b.setAttribute('aria-label',area.detail);
      b.style.left=`${(400+area.left)/8}%`;
      b.style.top=`${(400+area.top)/8}%`;
      b.style.width=`${area.width/8}%`;
      b.style.height=`${area.height/8}%`;
    });
    select(-1);
  }
  const stage=runOpening(root,{lens,chapters,lag:.115,
    size(s){
      if(!s.vw || !s.vh)return;
      ratio=Math.min(devicePixelRatio,2,Math.sqrt(3200000/(s.vw*s.vh)))*Math.max(.7,s.fine);
      canvas.width=Math.round(s.vw*ratio);canvas.height=Math.round(s.vh*ratio);dirty=true;
    },
    recolour(){dirty=true;},
    draw(at,s,dt){
      if(document.documentElement.hasAttribute('data-focus'))return;
      const w=s.vw, h=s.vh;
      if(!w||!h)return;
      const playing=play.getAttribute('aria-pressed')==='true'&&!s.still && root.getBoundingClientRect().bottom>0;
      if(!playing && at===last && lastWidth===w && !dirty)return;
      if(playing)time+=dt;
      last=at;lastWidth=w;dirty=false;
      const stacked=matchMedia("(max-width:960px) and (orientation:portrait),(max-width:767px)").matches && !(h<=540 && w>h);
      const dark=document.documentElement.dataset.mode==='dark';
      const x=stacked?w*.5:Math.min(w*.7,w/2+395);
      const y=stacked?(h*.59-20):h*.475;
      const size=stacked?Math.min(w*.97,h*.47):Math.min(w*.556,h*.78,1000);
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.save();
      const paper=dark?'#141413':'#faf9f5', ink=dark?'#faf9f5':'#141413';
      ctx.fillStyle=paper;ctx.fillRect(0,0,w,h);
      const step=Math.min(Math.max(0,chapters.length-1),at<.15?0:Math.floor(at+.78));
      position(step,x,y,size);
      paint({ctx,w,h,x,y,size,at,time,zh,dark,stacked,still:s.still,ink,paper});
      ctx.restore();
      if(!root.hasAttribute('data-painted'))root.setAttribute('data-painted','');
    }
  });
  return ()=>{dirty=true;stage?.kick();};
}

export function label(c:CanvasRenderingContext2D, text:string, x:number, y:number, size:number, ink:string, align:CanvasTextAlign='center', weight=500){
  c.font=`${weight} ${size}px "Hanken Grotesk", "Segoe UI", "Microsoft YaHei", sans-serif`;
  c.fillStyle=ink;c.textAlign=align;c.textBaseline='middle';c.fillText(text,x,y);
}
