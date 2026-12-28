/** The master is 30 fps (transcoded from the 60 fps Cycles render). Camera keys are in seconds, independent of decoding.
 * Native playback owns the clock once a cached Blob URL is ready; while streaming,
 * Play uses the already-streaming two-tier WebCodecs scrubber instead of opening a
 * duplicate HTTP download for the <video> element. */
const fps = 30;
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

// The same reversible clock drives the real-time and comparison scenes.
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

export function bindFlight(
  video:HTMLVideoElement,
  canvas:HTMLCanvasElement,
  wake:()=>void,
  live:boolean,
  onProgress?:(ratio:number,done:boolean)=>void,
){
  if(live)return modelClock();
  let wanted=0, issued=-1, broken=false, playing=false;
  let scrub:Awaited<ReturnType<typeof import('./scrub').scrubber>>|undefined;
  const src=video.dataset.src!;
  const previewSrc=video.dataset.preview;
  const finish=keys[keys.length-1][1];
  const endFrame=Math.round(finish*fps);
  let started=false,destroyed=false,native=false,useFrames=false,clock=0,raf=0,fallbackTimer=0;
  let previewBlobUrl:string|null=null,hdBlobUrl:string|null=null;
  function revokeBlobs(){
    if(previewBlobUrl){URL.revokeObjectURL(previewBlobUrl);previewBlobUrl=null;}
    if(hdBlobUrl){URL.revokeObjectURL(hdBlobUrl);hdBlobUrl=null;}
  }
  function stream(){if(!video.hasAttribute('src'))video.src=src;}
  function nativeOnly(){native=true;useFrames=false;scrub=undefined;issued=-1;clearTimeout(fallbackTimer);stream();if(playing)startNative();else flush();}
  function switchToFrames(){
    if(useFrames||!playing||video.readyState>=2)return;
    useFrames=true;clock=performance.now()-(wanted/fps)*1000;
    video.pause();
    void load();frameTick();
  }
  function frameTick(){
    cancelAnimationFrame(raf);
    if(!playing||!useFrames)return;
    const elapsed=Math.min(finish,(performance.now()-clock)/1000);
    const drawn=scrub?.frame??-1;
    const desired=Math.min(endFrame,Math.round(elapsed*fps));
    // The decoded canvas is the clock. Cap the requested lead so a slow
    // decoder slows the sequence instead of letting copy advance into the
    // next exhibit before its frame has been painted.
    wanted=Math.min(desired,Math.max(0,drawn)+4);
    scrub?.seek(wanted);
    wake();
    if(drawn<endFrame)raf=requestAnimationFrame(frameTick);
  }
  function onBlob(rank:1|2,blob:Blob){
    if(destroyed)return;
    const url=URL.createObjectURL(blob);
    if(rank===1){
      const prev=previewBlobUrl;
      previewBlobUrl=url;
      if(!playing&&!hdBlobUrl&&video.src!==url){
        video.src=url;issued=-1;
      }
      if(prev&&video.src!==prev)URL.revokeObjectURL(prev);
    }else{
      const prev=hdBlobUrl;
      hdBlobUrl=url;
      if(!playing&&video.src!==url){
        video.src=url;issued=-1;
      }
      if(prev&&video.src!==prev)URL.revokeObjectURL(prev);
    }
  }
  async function load(){
    if(started||broken)return;
    started=true;
    if(!('VideoDecoder' in window)){nativeOnly();return;}
    try{
      const module=await import('./scrub');
      scrub=await module.scrubber(canvas,src,previewSrc,nativeOnly,onProgress,onBlob);
      if(destroyed)scrub.dispose();else if(useFrames)frameTick();else if(!playing)flush();
    }catch{if(!destroyed)nativeOnly();}
  }
  addEventListener('pagehide',e=>{
    if(e.persisted)return;
    destroyed=true;scrub?.dispose();revokeBlobs();
  });
  function flush(){
    if(broken||playing||wanted<0)return;
    if(scrub){scrub.seek(wanted);return;}
    if(!native||video.readyState<1||video.seeking||issued===wanted)return;
    try{
      const time = wanted===0 ? 0 : (wanted+.2)/fps;
      if(Math.abs(video.currentTime-time)>.002)video.currentTime=time;
      issued=wanted;
    }catch{fail();}
  }
  function stop(){
    if(!playing)return;
    playing=false;
    useFrames=false;
    clearTimeout(fallbackTimer);
    cancelAnimationFrame(raf);
    video.pause();
    issued=-1;
    // Upgrade idle <video> source if HD blob arrived during playback.
    if(hdBlobUrl&&video.src!==hdBlobUrl)video.src=hdBlobUrl;
  }
  function fail(){stop();broken=true;scrub?.dispose();revokeBlobs();wake();}
  video.addEventListener('error',fail);
  function startNative(){
    if(!playing)return;
    if(video.readyState>=1)video.currentTime=wanted/fps;
    video.play().catch(error=>{if(playing&&error.name!=='AbortError')fail();});
  }
  video.addEventListener('loadedmetadata',()=>{if(playing&&!useFrames)startNative();else flush();});
  video.addEventListener('playing',()=>{if(playing)scrub?.hide();});
  video.addEventListener('seeked',flush);
  video.addEventListener('ended',wake);
  video.muted=true;
  const supported =
    video.canPlayType('video/mp4; codecs="avc1.4d401f"') ||
    video.canPlayType('video/mp4; codecs="avc1.64001f"') ||
    video.canPlayType('video/mp4; codecs="avc1.64002a"');
  if(video.error||!supported)broken=true;
  return {
    get available(){return !broken;},
    get playing(){return playing;},
    get position(){
      if(useFrames&&playing){
        const drawn=scrub?.frame??-1;
        return interpolate((drawn>=0?drawn:wanted)/fps,1);
      }
      return interpolate(video.readyState?video.currentTime:wanted/fps,1);
    },
    get ended(){return useFrames&&playing?(scrub?.frame??-1)>=endFrame:video.ended;},
    play(position:number){
      if(broken||position>=4.42)return false;
      wanted=Math.round(interpolate(position,0)*fps);playing=true;useFrames=false;
      const readyBlob=hdBlobUrl??previewBlobUrl;
      if(readyBlob){
        if(video.src!==readyBlob)video.src=readyBlob;
        startNative();
        clearTimeout(fallbackTimer);
        fallbackTimer=window.setTimeout(()=>{if(playing&&video.readyState<2)switchToFrames();},1000);
      }else if(native){
        stream();startNative();
        clearTimeout(fallbackTimer);
        fallbackTimer=window.setTimeout(()=>{if(playing&&video.readyState<2)switchToFrames();},1000);
      }else{
        // Still streaming via scrubber: avoid a competing duplicate HTTP download.
        switchToFrames();
      }
      return true;
    },
    stop,
    release(){if(wanted!==-1){scrub?.hide();wanted=-1;}},
    seek(position:number){
      if(playing)return;
      wanted=Math.round(interpolate(position,0)*fps);
      if(!scrub&&video.readyState>=2&&!video.seeking&&Math.abs(video.currentTime*fps-wanted)<=1.01)return;
      if(!started)void load();
      if(started)flush();
    },
  };
}
