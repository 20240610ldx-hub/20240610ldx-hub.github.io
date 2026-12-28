// One thread per entry in the museum list. The crossings are compositional,
// not coordinates, depth ranks or links between archaeological deposits.
const dye=['#e0c38f','#92b3a1','#dc8358','#a298c5','#e0b36a','#74b8ba'];
const {sin,cos,PI}=Math;
const smooth=(x:number)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
const knots=[
  [2.7,2.4,1.8,1.1,1.6,.5],
  [4.9,4.8,3.8,2.2,1.1,1.5],
  [3.5,3.1,3.4,4.1,3.3,2.5],
  [5.6,5.1,4.3,2.9,2.6,3.5],
  [.65,.94,2.4,3.8,4.7,4.5],
  [1.4,1.6,1.3,1.7,4.1,5.5],
];
function spline(row:number[],t:number){
  const n=Math.min(4,Math.floor(t*5)),a=row[Math.max(0,n-1)],b=row[n],c=row[n+1],d=row[Math.min(5,n+2)],u=t*5-n;
  return b+.5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(3*(b-c)+d-a)));
}
export function createWeave(panel:HTMLElement,reduce:MediaQueryList,pause:()=>void){
  const cloth=panel.querySelector<HTMLCanvasElement>('[data-cloth]')!;
  const ctx=cloth.getContext('2d');
  const shuttle=panel.parentElement!.querySelector<SVGSVGElement>('[data-unwind]')!;
  const strands=[...shuttle.querySelectorAll('path')];
  strands.forEach((el,i)=>{
    el.setAttribute('stroke',dye[i]);el.setAttribute('stroke-width','1.3');
    if(i===0)el.setAttribute('stroke-dasharray','3 6');
  });
  const buttons=[...panel.querySelectorAll<HTMLButtonElement>('[data-thread]')];
  const details=[...panel.querySelectorAll<HTMLElement>('[data-finding]')];
  let selected=2,frame=0,progress=0,shown=false;
  let weights=buttons.map((_,i)=>+(i===selected));
  const lines:Path2D[]=[];
  let topFirst:number[]=[];
  const noise=(n:number)=>{const q=sin(n*134.6+12.41)*3517.241;return q-Math.floor(q);};
  function paint(){
    if(!ctx||!shown)return;
    const w=cloth.clientWidth,h=cloth.clientHeight,ratio=Math.min(2,devicePixelRatio||1);
    if(!w||!h)return;
    if(cloth.width!==Math.round(w*ratio)||cloth.height!==Math.round(h*ratio)){
      cloth.width=Math.round(w*ratio);cloth.height=Math.round(h*ratio);
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
    const step=h/6,n=88;
    // Fine warp across the loose ends. Frayed edges, alternating over/under
    // strokes and a lifted selvedge give each band a separate thickness.
    for(let j=0;j<67;j++){
      const x=w*(.16+j*.0102),r=noise(j+9);
      ctx.fillStyle=`rgba(199,188,150,${.026+.085*r})`;
      ctx.fillRect(x,h*(.05+.17*noise(j)),.6,h*(.63+.22*r));
    }
    const order=[3,0,5,2,1,4].sort((a,b)=>weights[a]-weights[b]);
    topFirst=order.slice().reverse();
    for(const i of order){
      const lock=weights[i],phase=smooth((progress-.026*i)/.83);
      const curve=Array.from({length:n+1},(_,j)=>{
        const u=j/n,fold=sin(u*PI),lift=sin(2*PI*u+i*.81);
        const y=step*(spline(knots[i],u)-lock*.28*fold+.025*lift*fold);
        const spread=smooth((phase+.33*u-.26)/.74);
        const width=Math.min(step*.29,w*.068)*(.48+fold*.59+.28*lift)*(.87+.25*lock)*(.11+.89*spread);
        const origin=h*.51+step*.054*(i-2.5);
        return {x:u*w,y:origin+(y-origin)*spread,width};
      });
      const yarn=(t:number,start:number,end:number,seed:number)=>{
        const path=new Path2D();
        for(let j=start;j<=end;j++){
          const {x,y,width}=curve[j];
          const v=y+t*width+.48*(noise(seed+j)-.5)+t*.63*sin(j*.37+seed);
          if(j===start)path.moveTo(x,v);else path.lineTo(x,v);
        }
        return path;
      };
      const line=yarn(0,0,n,0);lines[i]=line;
      ctx.save();ctx.globalAlpha=.6+.4*lock;
      if(i!==0){
        const body=new Path2D();
        curve.forEach(({x,y,width},j)=>j?body.lineTo(x,y-width):body.moveTo(x,y-width));
        for(let j=n;j>=0;j--){const {x,y,width}=curve[j];body.lineTo(x,y+width);}
        body.closePath();ctx.shadowColor='#041412';ctx.shadowBlur=7+8*lock;ctx.shadowOffsetY=4+4*lock;
        ctx.fillStyle='#10201c';ctx.fill(body);ctx.shadowColor='transparent';
      }
      const count=i===0?9:progress<1?14:30;
      for(let k=0;k<count;k++){
        const seed=i*101+k,t=k/(count-1)*2-1;
        ctx.strokeStyle=k===0||k===count-1?'#f5daad':dye[i];
        ctx.lineWidth=(.62+noise(seed)*.77)*(1+.32*lock);
        ctx.globalAlpha=(.27+.64*noise(seed+33))*(.7+.3*lock);
        if(i===0)ctx.setLineDash([2+noise(seed)*9,3+noise(seed+8)*6]);
        const start=Math.floor((i===0?.1:.16)*n*noise(seed));
        const end=n;
        const thread=yarn(t,start,end,seed);
        if(i===0){
          // No located wall for Daliang: break the band rather than join it.
          ctx.save();ctx.beginPath();ctx.rect(0,0,w*(.34+.055*noise(seed)),h);
          ctx.rect(w*(.55-.04*noise(seed)),0,w,h);ctx.clip();ctx.stroke(thread);ctx.restore();
        }else ctx.stroke(thread);
      }
      if(i!==0){
        ctx.globalAlpha=.26+.25*lock;ctx.lineWidth=.72;ctx.strokeStyle=dye[i];
        for(let j=14;j<n-3;j+=2){
          const {x,y,width}=curve[j];ctx.beginPath();ctx.moveTo(x-1,y-width);ctx.lineTo(x+1,y+width);ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
  // Carry a short skein from the measuring plane to the expanding weave.
  // The six loose ends separate only after leaving the section.
  function unwind(left:number,right:number,y:number){
    const canvas=cloth.getBoundingClientRect(),base=shuttle.getBoundingClientRect();
    const sweep=smooth((progress-.15)/.73),edge=base.width*(1-sweep);
    const a=Math.max(left,Math.min(edge,right)),open=smooth((progress-.08)/.44);
    const b=Math.max(a,canvas.right-base.left);
    shuttle.style.opacity=String(smooth(progress/.115)*(1-smooth((progress-.43)/.18)));
    strands.forEach((el,i)=>{
      const gap=(i-2.5)*2;
      const start=left+(a-left)*.27;
      const endY=canvas.top-base.top+canvas.height*((i+.5)/6);
      const finish=y+gap+(endY-y-gap)*open*smooth((b-a)/(base.width*.21));
      el.setAttribute('d',`M${start} ${y+gap}H${a}C${a+(b-a)*.46} ${y+gap} ${a+(b-a)*.55} ${finish} ${b} ${finish}`);
    });
  }
  function choose(i:number){
    pause();if(i===selected)return;
    selected=i;buttons.forEach((b,k)=>{b.setAttribute('aria-pressed',String(k===i));details[k].hidden=k!==i;});
    const from=weights,start=performance.now();cancelAnimationFrame(frame);
    function animate(now:number){
      const t=reduce.matches?1:smooth((now-start)/420);
      weights=from.map((v,k)=>v+((k===i?1:0)-v)*t);paint();
      if(t<1&&shown)frame=requestAnimationFrame(animate);
    }
    animate(start);
  }
  buttons.forEach((b,i)=>{
    b.addEventListener('click',()=>choose(i));
    b.addEventListener('keydown',event=>{
      if(!['ArrowUp','ArrowDown'].includes(event.key))return;
      event.preventDefault();const k=(i+(event.key==='ArrowUp'?5:1))%6;
      buttons[k].focus({preventScroll:true});choose(k);
    });
  });
  cloth.addEventListener('click',e=>{
    if(!ctx)return;
    ctx.save();ctx.resetTransform();ctx.lineWidth=Math.max(20,cloth.clientHeight/14);
    const i=topFirst.find(k=>ctx.isPointInStroke(lines[k],e.offsetX,e.offsetY));ctx.restore();
    if(i!==undefined)choose(i);
  });
  new ResizeObserver(paint).observe(cloth);
  function render(p:number,active:boolean){
    if(p===progress&&shown===(p>0)&&panel.inert===!active)return;
    panel.inert=!active;panel.setAttribute('aria-hidden',String(!active));
    shown=p>0;progress=p;
    if(!shown){cancelAnimationFrame(frame);weights=buttons.map((_,i)=>+(i===selected));return;}
    paint();
  }
  return {render,unwind};
}
