/** Pure real-time GPU clock for the Kaifeng opening.
 * 43.5s cinematic 6-movement arc across coin prologue, banking city orbit,
 * low-altitude storm flood plunge, golden-dusk crane pull-back, reborn-street
 * dolly, and heroic Shuntian Gate push. */
export const first=-.88;
const keys = [
  [first, 0.0],
  [0.0,   7.5],
  [0.24,  9.6],
  [0.52, 12.2],
  [0.82, 15.0],
  [1.12, 17.6],
  [1.55, 21.6],
  [1.96, 25.4],
  [2.32, 29.2],
  [2.68, 32.8],
  [3.12, 36.4],
  [3.65, 39.8],
  [4.05, 41.8],
  [4.42, 43.5],
] as const;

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
