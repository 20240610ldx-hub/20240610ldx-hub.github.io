import type {V3} from '../gl';

// Only draw the relation described by the record. The strokes follow the
// same camera as the model. They are not additional surveyed coordinates.
export function traceEvidence(index:number,project:(p:V3)=>{x:number;y:number},line:SVGPathElement,ticks:SVGPathElement){
  let ink='',guide='';
  function stroke(...path:V3[]){
    return path.map((p,i)=>{const {x,y}=project(p);return `${i?'L':'M'}${x},${y}`;}).join('');
  }
  function rule(a:V3,b:V3){
    const p=project(a),q=project(b),angle=Math.atan2(q.y-p.y,q.x-p.x);
    const dx=5*Math.sin(angle),dy=-5*Math.cos(angle);
    ink+=stroke(a,b);
    for(const v of [p,q])ink+=`M${v.x-dx},${v.y-dy}l${2*dx},${2*dy}`;
  }
  switch(index){
    case 4:case 5:
      for(const x of [-5.6,0,5.6]){
        ink+=stroke([x-1,.12,8.7],[x-1,.12,4.15],[x+1,.12,4.15],[x+1,.12,8.7]);
        if(index===5)guide+=stroke([x,.12,4.1],[x,.12,-8.7]);
      }
      break;
    case 6:
      for(const x of [-3.3,0,3.3])guide+=stroke([x,.05,9.5],[x,5.12,9.5]);
      for(const y of [.05,5.12])ink+=stroke([-4.8,y,9.5],[4.8,y,9.5]);
      break;
    case 7:
      for(const x of [-2.9,2.9])guide+=stroke([x,.23,2.24],[x,2.88,2.24]);
      rule([-2.9,2.88,2.24],[2.9,2.88,2.24]);
      break;
    case 8:
      for(let i=0;i<=16;i++){
        const y=2+3.3*i/16;
        ink+=stroke([-4.55,y,0],[-4.55+(i%4?.14:.29),y,0]);
      }
      for(const y of [2,5.3])guide+=stroke([-4.55,y,0],[4.55,y,0]);
      break;
    case 9:
      for(const x of [-23,23])guide+=stroke([x,0,4],[x,0,-4]);
      rule([-23,0,4],[23,0,4]);
      break;
    case 10:
      ink+=stroke([-17.1,-12.25,4],[-.9,-3.55,4],[3.1,-3.55,4],[17.1,-12.25,4],[-17.1,-12.25,4]);
      rule([-.9,-3.55,4],[3.1,-3.55,4]);guide+=stroke([1.1,-3.55,4],[1.1,-12.25,4]);
      break;
    case 11:{
      // A shared bracket, not two invented find spots on the trench face.
      const a=project([-7.47,0,-.63]),b=project([9.45,0,1.44]);
      const y=Math.max(a.y,b.y)+Math.abs(b.x-a.x)*.47;
      guide+=`M${a.x} ${a.y}V${y}H${b.x}V${b.y}`;
      ink+=`M${a.x-4} ${y}h8M${b.x-4} ${y}h8`;break;
    }
    case 12:
      for(const x of [-20,20]){
        const sign=Math.sign(x);
        ink+=stroke([x-sign*1.6,0,4],[x+sign*1.6,0,4]);
        for(let j=1;j<(x<0?11:8);j++)ink+=stroke([x,-j,4],[x+sign*(j%5?.48:1.05),-j,4]);
      }
  }
  line.setAttribute('d',ink);ticks.setAttribute('d',guide);
}
