/** Pure real-time GPU clock for the Kaifeng opening.
 * Camera keys are in seconds, driving the WebGL2 / Three.js scene at native refresh rate
 * forward and backward with zero video download or frame buffering. */
// Negative rail coordinates belong to the prologue. Zero still marks the
// first frame over the floodplain, so later cameras retain their old cues.
export const first=-.88;
// In the last 40 exposures (at 60 fps) the plain is already moving through the hole.
const offset=(264-40)/60;
const keys = [[first,0],[0,264/60],...[
  [.19,1],[.36,44/24],[.58,76/24],[.76,102/24],[1.12,130/24],
  [1.70,165/24],[1.96,189/24],[2.26,209/24],[2.51,225/24],[2.91,249/24],
  [3.55,276/24],[4.03,299/24],[4.42,13.5],
].map(([p,t])=>[p,t+offset])];
function interpolate(x:number, from:0|1){
  const to=1-from;
  for(let i=1;i<keys.length;i++){
    const a=keys[i-1], b=keys[i];
    if(x<b[from])return a[to]+(b[to]-a[to])*Math.max(0,x-a[from])/(b[from]-a[from]);
  }
  return keys[keys.length-1][to];
}

function modelClock(){
  let start=0,playing=false,elapsed=0;
  return {
    get available(){return false;},
    get playing(){return playing;},
    get position(){elapsed=(performance.now()-start)/1000;return interpolate(elapsed,1);},
    get ended(){return elapsed>=keys[keys.length-1][1];},
    play(p:number){
      if(p>=4.42)return false;
      elapsed=interpolate(p,0);start=performance.now()-elapsed*1000;
      playing=true;return true;
    },
    stop(){playing=false;},seek(_position:number){},release(){},
  };
}

export function bindFlight(){
  return modelClock();
}
