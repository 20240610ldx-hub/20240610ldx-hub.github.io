/** Indexed H.264 seeks. Each GOP is independently decodable. Cache at most
 * two adjacent groups and release decoder surfaces as soon as they fall out
 * of the window. Used only for manual scrubbing on WebCodecs browsers. */
interface Index {
  description:number[];
  packets:Array<[offset:number,size:number,key:number]>;
}
export async function scrubber(canvas: HTMLCanvasElement, bytes:ArrayBuffer, onError:()=>void) {
  const response=await fetch('/kaifeng/flight.json');
  if(!response.ok)throw Error('No frame index');
  const {description,packets}:Index=await response.json();
  const codec='avc1.'+description.slice(1,4).map(v=>v.toString(16).padStart(2,'0')).join('');
  const config:VideoDecoderConfig={codec,description:new Uint8Array(description),optimizeForLatency:true};
  if(!(await VideoDecoder.isConfigSupported(config)).supported)throw Error('AVC decoder unavailable');
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('No display surface');
  canvas.width=1920;canvas.height=1080;
  const cache=new Map<number,VideoFrame>();
  const pending=new Set<number>();
  let target=-1,displayed=-1,direction=1,busy=false,closed=false;
  const decoder=new VideoDecoder({
    output(frame){
      const i=Math.round(frame.timestamp*.00006);
      pending.delete(i);
      if(closed||target<0||Math.abs(i-target)>14){frame.close();return;}
      cache.get(i)?.close();cache.set(i,frame);
      if(i===target||Math.abs(i-target)<Math.abs(displayed-target))paint(i);
      while(cache.size>12){
        const first=cache.keys().next().value!;cache.get(first)?.close();cache.delete(first);
      }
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
    if(busy||closed||target<0||target>=packets.length)return;
    let at=target;
    if(cache.has(at)){
      paint(at);
      // Prepare the next group before the playhead crosses its key frame.
      at+=direction*4;
      if(at<0||at>=packets.length||cache.has(at))return;
    }
    if(pending.has(at))return;
    while(at>0&&!packets[at][2])at--;
    busy=true;
    try{
      do{
        const [offset,size,key]=packets[at];
        pending.add(at);
        decoder.decode(new EncodedVideoChunk({type:key?'key':'delta',timestamp:Math.round(at*1e6/60),data:new Uint8Array(bytes,offset,size)}));
        at++;
      }while(at<packets.length&&!packets[at][2]);
      decoder.flush().then(()=>{
        busy=false;pending.clear();
        if(!closed&&target>=0&&!cache.has(target))decode();
      }).catch(()=>{if(!closed){dispose();onError();}});
    }catch{dispose();onError();}
  }
  function hide(){
    target=displayed=-1;delete canvas.dataset.frame;
    for(const frame of cache.values())frame.close();
    cache.clear();
  }
  function dispose(){
    closed=true;hide();if(decoder.state!=='closed')decoder.close();
  }
  return {hide,dispose,seek(i:number){
    if(i===target||closed)return;
    direction=i>=target?1:-1;target=i;paint(i);decode();
  }};
}
