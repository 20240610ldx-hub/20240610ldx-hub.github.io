/** Pure real-time GPU clock for the Kaifeng six-dynasty epic opening.
 * 90.5s reversible 9-segment arc across coin prologue, Wei Daliang,
 * Tang Bianzhou, Northern Song Dongjing, Jin Bianjing, Ming Kaifeng,
 * the 1642 flood, golden dusk silt deposition, Qing rebuilding,
 * and ceremonial Shuntian Gate push. */
export const first=-.88;
const keys = [
  [first, 0.0],
  [0.00,  8.0],
  [0.22,  13.2],
  [0.40,  17.5],
  [0.62,  22.4],
  [0.80,  26.5],
  [1.02,  32.6],
  [1.22,  38.0],
  [1.42,  43.0],
  [1.60,  47.5],
  [1.78,  52.2],
  [1.94,  56.5],
  [2.35,  62.2],
  [2.66,  67.5],
  [2.94,  72.0],
  [3.22,  76.0],
  [3.58,  80.8],
  [3.92,  84.5],
  [4.42,  90.5],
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
