/** Indexed H.264 seeks. Each GOP is independently decodable. Keep compressed ranges
 * for the current clip and release each decoder surface immediately. Used only for manual scrubbing on WebCodecs browsers. */
interface Index {
  width:number; height:number; description:number[];
  packets:Array<[offset:number,size:number,key:number,display:number]>;
}
export async function scrubber(canvas: HTMLCanvasElement, src:string, onError:()=>void) {
  const response=await fetch(src.replace(/\.mp4$/,'.json'));
  if(!response.ok)throw Error('No frame index');
  const {width,height,description,packets}:Index=await response.json();
  const codec='avc1.'+description.slice(1,4).map(v=>v.toString(16).padStart(2,'0')).join('');
  const config:VideoDecoderConfig={codec,description:new Uint8Array(description),optimizeForLatency:true};
  if(!(await VideoDecoder.isConfigSupported(config)).supported)throw Error('AVC decoder unavailable');
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('No display surface');
  canvas.width=width;canvas.height=height;
  // A decoder can own fewer surfaces than a GOP. Never pin one across
  // callbacks: copy the small look-ahead into reusable canvas textures.
  // Bound the cache by decoded pixels. A 1080p RGBA surface takes 7.9 MiB.
  const cache=new Map<number,HTMLCanvasElement>();
  const capacity=matchMedia('(max-width:767px)').matches?8:16;
  function surface(i:number){
    const existing=cache.get(i);
    if(existing)return existing;
    if(cache.size>=capacity){
      let far=-1;
      const score=(k:number)=>Math.abs(k-target)+(direction*(k-target)<0?capacity:0);
      for(const k of cache.keys())if(far<0||score(k)>score(far))far=k;
      const slot=cache.get(far)!;cache.delete(far);return slot;
    }
    const slot=document.createElement('canvas');slot.width=width;slot.height=height;return slot;
  }
  // Keep visited byte ranges so reversing does not fetch them again.
  const pages=new Map<number,ArrayBuffer>();
  const requests=new Map<number,AbortController>();
  const starts:number[]=[];
  const saveData=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData;
  let keys=0;
  packets.forEach((packet,i)=>{if(packet[2]&&keys++%2===0)starts.push(i);});
  starts.push(packets.length);
  const pageOf=(i:number)=>starts.findIndex(frame=>frame>i)-1;
  async function fetchPage(page:number){
    if(page<0||page>=starts.length-1||pages.has(page)||requests.has(page))return;
    const ctrl=new AbortController();requests.set(page,ctrl);
    const start=packets[starts[page]][0];
    const [last,size]=packets[starts[page+1]-1];
    const end=last+size-1;
    try{
      const r=await fetch(src,{headers:{Range:`bytes=${start}-${end}`},signal:ctrl.signal});
      if(r.status!==206||!r.headers.get('Content-Range')?.startsWith(`bytes ${start}-${end}/`)){
        void r.body?.cancel();throw Error('Range unsupported');
      }
      const bytes=await r.arrayBuffer();
      if(ctrl.signal.aborted||closed)return;
      if(bytes.byteLength!==end-start+1)throw Error('Incomplete range');
      pages.set(page,bytes);decode();
    }catch{if(!ctrl.signal.aborted&&!closed){dispose();onError();}}
    finally{if(requests.get(page)===ctrl)requests.delete(page);}
  }
  if(starts[0]!==0)throw Error('Missing first keyframe');
  let target=-1,displayed=-1,direction=1,busy=false,closed=false;
  const decoder=new VideoDecoder({
    output(frame){
      const i=Math.round(frame.timestamp*.00006);
      try{
        if(closed||target<0)return;
        if(i===target){
          if(i!==displayed){ctx!.drawImage(frame,0,0);displayed=i;canvas.dataset.frame=String(i);}
        }
        const ahead=direction*(i-target);
        if(ahead>=0&&ahead<capacity&&!cache.has(i)){
          const slot=surface(i);
          slot.getContext('2d',{alpha:false})!.drawImage(frame,0,0);
          cache.set(i,slot);
        }
      }finally{frame.close();}
    },
    error(){dispose();onError();},
  });
  decoder.configure(config);
  function paint(i:number){
    if(i===displayed || closed)return;
    const frame=cache.get(i);if(!frame)return;
    ctx!.drawImage(frame,0,0);
    displayed=i;
    canvas.dataset.frame=String(i);
  }
  function decode(){
    if(closed||target<0||target>=packets.length)return;
    const page=pageOf(target);
    for(const [p,ctrl] of requests)if(Math.abs(page-p)>1){ctrl.abort();requests.delete(p);}
    void fetchPage(page);
    if(!saveData&&pages.has(page))void fetchPage(page+direction);
    if(busy)return;
    let at=target;
    if(cache.has(at)){
      paint(at);
      // Prepare the next group before the playhead crosses its key frame.
      for(let j=1;j<=4;j++){
        at+=direction;
        if(at<0||at>=packets.length)return;
        if(!cache.has(at))break;
      }
      if(cache.has(at))return;
    }
    const p=pageOf(at),bytes=pages.get(p);
    if(!bytes){void fetchPage(p);return;}
    const base=packets[starts[p]][0];
    while(at>0&&!packets[at][2])at--;
    busy=true;
    try{
      do{
        const [offset,size,key,display]=packets[at];
        decoder.decode(new EncodedVideoChunk({type:key?'key':'delta',timestamp:Math.round(display*1e6/60),data:new Uint8Array(bytes,offset-base,size)}));
        at++;
      }while(at<packets.length&&!packets[at][2]);
      decoder.flush().then(()=>{
        busy=false;
        if(closed||target<0||displayed===target)return;
        if(cache.has(target))paint(target);
        else{
          // A fast fling may overtake decoding; show the nearest complete
          // picture once, not each obsolete intermediate frame in the GOP.
          let best=displayed;
          for(const i of cache.keys())if(best<0||Math.abs(i-target)<Math.abs(best-target))best=i;
          if(best>=0)paint(best);
          decode();
        }
      }).catch(()=>{if(!closed){dispose();onError();}});
    }catch{dispose();onError();}
  }
  function hide(){
    target=displayed=-1;delete canvas.dataset.frame;
    for(const ctrl of requests.values())ctrl.abort();
    requests.clear();
    for(const slot of cache.values())slot.width=slot.height=0;
    cache.clear();
  }
  function dispose(){
    closed=true;hide();pages.clear();if(decoder.state!=='closed')decoder.close();
  }
  return {hide,dispose,get frame(){return displayed;},seek(i:number){
    if(i===target||closed)return;
    direction=i>=target?1:-1;target=i;paint(i);decode();
  }};
}
