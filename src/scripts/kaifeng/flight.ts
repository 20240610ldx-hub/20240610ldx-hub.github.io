/** The master is 60 fps. Camera keys are in seconds, independent of decoding.
 * Native playback owns the clock during auto. While scrubbing we keep at most
 * one seek in flight, dropping stale destinations on rapid direction changes. */
const fps = 60;
const keys = [
  [0,0],[.19,1],[.36,44/24],[.58,76/24],[.76,102/24],[1.12,130/24],
  [1.70,165/24],[1.96,189/24],[2.26,209/24],[2.51,225/24],[2.91,249/24],
  [3.55,276/24],[4.03,299/24],[4.42,13.5],
];
function interpolate(x:number, from:0|1){
  const to=1-from;
  for(let i=1;i<keys.length;i++){
    const a=keys[i-1], b=keys[i];
    if(x<b[from])return a[to]+(b[to]-a[to])*Math.max(0,x-a[from])/(b[from]-a[from]);
  }
  return keys[keys.length-1][to];
}

export function bindFlight(video:HTMLVideoElement, canvas:HTMLCanvasElement,wake:()=>void){
  let wanted=0, issued=-1, broken=false, playing=false;
  let scrub:Awaited<ReturnType<typeof import('./scrub').scrubber>>|undefined;
  let started=false,destroyed=false,url='';
  function nativeOnly(){scrub=undefined;issued=-1;flush();}
  async function load(){
    if(started||broken)return;
    started=true;
    const src=video.dataset.src!;
    if(!('VideoDecoder' in window)){
      video.src=src;return;
    }
    try{
      const response=await fetch(src);
      if(!response.ok)throw Error('Flight unavailable');
      const blob=await response.blob();
      if(destroyed)return;
      url=URL.createObjectURL(blob);video.src=url;
      try{
        const module=await import('./scrub');
        scrub=await module.scrubber(canvas,await blob.arrayBuffer(),nativeOnly);
        if(destroyed)scrub.dispose();else if(!playing&&wanted>0)scrub.seek(wanted);
      }catch{nativeOnly();}
    }catch{fail();}
  }
  addEventListener('pagehide',e=>{
    if(e.persisted)return;
    destroyed=true;scrub?.dispose();if(url)URL.revokeObjectURL(url);
  });
  function flush(){
    if(broken||playing||wanted<0)return;
    if(scrub){scrub.seek(wanted);return;}
    if(video.readyState<1||video.seeking||issued===wanted)return;
    try{
      const time = wanted===0 ? 0 : (wanted+.2)/fps;
      if(Math.abs(video.currentTime-time)>.002)video.currentTime=time;
      issued=wanted;
    }catch{fail();}
  }
  function stop(){
    if(!playing)return;
    playing=false;
    video.pause();
    issued=-1;
  }
  function fail(){stop();broken=true;scrub?.dispose();wake();}
  video.addEventListener('error',fail);
  function startNative(){
    if(!playing||!video.readyState)return;
    video.currentTime=wanted/fps;
    video.play().catch(error=>{if(playing&&error.name!=='AbortError')fail();});
  }
  video.addEventListener('loadedmetadata',()=>{if(playing)startNative();else flush();});
  video.addEventListener('playing',()=>{if(playing)scrub?.hide();});
  video.addEventListener('seeked',flush);
  video.addEventListener('ended',wake);
  video.muted=true;
  if(video.error||!video.canPlayType('video/mp4; codecs="avc1.64002a"'))broken=true;
  return {
    get available(){return !broken;},
    get playing(){return playing;},
    get position(){return interpolate(video.readyState?video.currentTime:wanted/fps,1);},
    get ended(){return video.ended;},
    play(position:number){
      if(broken||position>=4.42)return false;
      wanted=Math.round(interpolate(position,0)*fps);playing=true;
      void load();startNative();
      return true;
    },
    stop,
    release(){if(wanted!==-1){scrub?.hide();wanted=-1;}},
    seek(position:number){
      if(playing)return;
      wanted=Math.round(interpolate(position,0)*fps);
      if(!started&&(position>0||!matchMedia('(prefers-reduced-motion: reduce)').matches))void load();
      if(started)flush();
    },
  };
}
