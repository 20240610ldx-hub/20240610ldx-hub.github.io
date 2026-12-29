import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Part, Surface, type Model } from './maquette';
import { assemble, smooth, type Shot } from './renderer';
import type { V3 } from '../gl';

// Keep one set of architectural parts, one projection and one scroll state for
// the city and the close-ups. Only the exposed cut and finds use Blender meshes.
function makePart(model: Model, materials: T.Material[]) {
  const g = new T.BufferGeometry();
  const v = model.vertices;
  const n = v.length / 10;
  const xyz = new Float32Array(n * 3), normals = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2), colours = new Float32Array(n * 3);
  const witness=new Float32Array(n);
  const groups = materials.map(() => [] as number[]);
  const c = new T.Color();
  for (let i = 0; i < n; i++) {
    const j = i * 10, kind = v[j+9];
    const x = v[j], y = v[j+1], z = v[j+2];
    const nx = Math.abs(v[j+3]), ny = Math.abs(v[j+4]);
    // Replace only the south section. The survey rods, turf and trench ends stay.
    if (model.part === Part.Field && kind === Surface.Bed && v[j+5] > .99) continue;
    // Preserve just the passages, the exposed road edge, the vault and the
    // height of the ashlar courses. Imagined timberwork recedes into paper.
    if(model.part===Part.Plot&&kind===Surface.Path&&y>0)witness[i]=1;
    if(model.part===Part.Road&&kind===Surface.Track)witness[i]=1;
    // Only the reveals at the two ends of the recorded clear span.
    if(model.part===Part.Bridge&&kind===Surface.Stone&&Math.abs(Math.abs(x)-2.9)<.045&&y<=2.89)witness[i]=1;
    if(model.part===Part.Bank&&kind===Surface.Relief)witness[i]=.78;
    groups[kind].push(i);
    xyz.set([x,y,z],3*i);
    normals.set([v[j+3],v[j+4],v[j+5]],3*i);
    c.setRGB(v[j+6],v[j+7],v[j+8],T.SRGBColorSpace);
    if (kind === Surface.Bed || kind === Surface.Soil) {
      c.set(ny>.65 ? 0x898050 : 0x94704c);
    }
    if (kind === Surface.Earth) c.multiplyScalar(.72);
    if (kind === Surface.Path && model.part!==Part.Plot) c.set(0xb89663);
    if (kind === Surface.Gravel && model.part!==Part.Road) c.set(0xb98955);
    if (kind === Surface.Tile) c.multiplyScalar(.84);
    if (kind === Surface.Wood) c.multiplyScalar(.85);
    if (kind === Surface.Track && model.part!==Part.Road) c.set(0xa0744c);
    c.toArray(colours,3*i);
    const u = nx > .75 ? z : x, w = ny > .65 ? z : y;
    const scale = kind === Surface.Brick ? 3.5 : kind === Surface.Wood ? 2.6 : 5;
    uv.set([u/scale,w/scale],2*i);
  }
  const index = new Uint32Array(n);
  let cursor = 0;
  groups.forEach((ids,i) => {
    if(!ids.length) return;
    index.set(ids,cursor);
    g.addGroup(cursor,ids.length,i);
    cursor += ids.length;
  });
  g.setIndex(new T.BufferAttribute(index.subarray(0,cursor),1));
  g.setAttribute('witness',new T.BufferAttribute(witness,1));
  g.setAttribute('normal',new T.BufferAttribute(normals,3));
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('color',new T.BufferAttribute(colours,3));
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  return new T.Mesh(g,materials);
}

export async function createCloseup(canvas: HTMLCanvasElement, models: Model[], lowPower = false) {
  const loader = new T.TextureLoader();
  async function map(name: string, colour=false, tile=false) {
    const texture = await loader.loadAsync(`/kaifeng/${name}.webp`);
    texture.flipY=false;
    if(colour) texture.colorSpace=T.SRGBColorSpace;
    if(tile) texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.anisotropy=4;
    return texture;
  }
  const [soil,wood,brick]=await Promise.all(['soil','wood','brick'].map(name=>map(`${name}-surface`,false,true)));
  const textures=[soil,wood,brick],accessoryMaterials:T.Material[]=[];
  let ready=false,disposed=false;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1,1,1,-1,.05,300);
  const wall = {value:0};
  const materials=Array.from({length:Surface.Relief+1},(_,i)=>{
    const surface=i===Surface.Brick?brick:i===Surface.Wood?wood:i===Surface.Stone||i===Surface.Relief?soil:
      [Surface.Path,Surface.Soil,Surface.Earth,Surface.Bed,Surface.Gravel,Surface.Track].includes(i)?soil:null;
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
      roughness:i===Surface.Tile?.34:.95,envMapIntensity:i===Surface.Tile?.85:1.0,bumpMap:surface,bumpScale:surface===brick?.075:surface===wood?.018:.053,roughnessMap:surface});
    if(i===Surface.Water){
      mat.roughness=.58;mat.metalness=.04;mat.envMapIntensity=.16;
      mat.map=soil;
      mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          vec2 p=vMapUv;
          float eddy=texture2D(map,p*.7).g;
          float ripples=texture2D(map,vec2(p.x*.55,p.y*2.4+.21*eddy)).r;
          float gleam=smoothstep(.68,.91,ripples+.15*eddy);
          diffuseColor.rgb*=.76+.45*ripples;
          diffuseColor.rgb+=vec3(.09,.14,.13)*gleam;
        `);
      };
    }
    if(i===Surface.Track||i===Surface.Soil||i===Surface.Earth){
      // Use dimensional bedding only on earth faces. Nothing here denotes
      // one deposition per dynasty or one layer per flood.
      mat.customProgramCacheKey=()=>`earth-${i}`;
      mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 p=vRoughnessMapUv;
          float grain=texture2D(roughnessMap,p).r;
          float lift=p.y+.012*texture2D(roughnessMap,p*.61).g+.009*grain+.006*sin(p.x*3.);
          float sediment=texture2D(roughnessMap,vec2(p.x*.07,lift*1.81)).r;
          float joint=abs(fract(lift*${i===Surface.Earth?'41.0':'5.14'})-.5);
          float ao=1.-smoothstep(.01,.04+fwidth(lift)*3.,joint);
          diffuseColor.rgb*=vec3(.81,.776,.735)*(.32+grain*.73+sediment*.75-.23*ao);
        `);
      };
    }else if(surface){
      mat.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 p=vRoughnessMapUv;
          float relief=texture2D(roughnessMap,p).r;
          diffuseColor.rgb*=clamp(.21+relief*1.46,.37,1.27);
          diffuseColor.rgb*=.86+.23*texture2D(roughnessMap,p*3.24).r;
        `);
      };
    }
    return mat;
  });
  // A single material pass. No duplicate camera, depth clear or image overlay.
  const proof={value:0},paper={value:new T.Color()};
  function survey(mat:T.Material,mask:boolean){
    const compile=mat.onBeforeCompile.bind(mat),key=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>`survey:${mask}:${key}`;
    mat.onBeforeCompile=(shader,renderer)=>{
      compile(shader,renderer);
      Object.assign(shader.uniforms,{proof,paper});
      if(mask)shader.vertexShader='attribute float witness; varying float keep;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        keep=witness;`);
      shader.fragmentShader=`uniform float proof; uniform vec3 paper;
        ${mask?'varying float keep;':''}
      `+shader.fragmentShader.replace('#include <colorspace_fragment>',`#include <colorspace_fragment>
        if(proof>0.){
          float y=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
          vec3 printColour=mix(paper,vec3(y),.30);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,printColour,proof*(1.-${mask?'keep':'0.'}));
        }`);
    };
  }
  for(const mat of materials)survey(mat,true);
  const parts=models.map(model=>{
    const group=new T.Group();
    if(model.part!==Part.Coin&&model.part!==Part.Sherd)group.add(makePart(model,materials));
    group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=o.receiveShadow=true;});
    scene.add(group);
    return group;
  });
  // Sample the author's relief drawing in object space. Only the fronts of
  // the 16 carved courses have a raised surface. Gaps remain actual joints.
  async function carve(){
    const img=new Image();img.src='/kaifeng/carving.webp';await img.decode();
    if(disposed)return;
    const w=240,h=90,stamp=document.createElement('canvas');stamp.width=w;stamp.height=h;
    const ctx=stamp.getContext('2d')!;ctx.drawImage(img,0,0,w,h);
    const values=ctx.getImageData(0,0,w,h).data;
    const g=new T.PlaneGeometry(9.1,3.3,w-1,h-1),v=g.attributes.position;
    const rgb=new Float32Array(v.count*3);
    for(let i=0;i<v.count;i++){
      const t=values[4*i]/255;
      v.setZ(i,.071*t-.015);
      const row=Math.floor(i/w)/h*16;
      const stone=.81+.12*Math.sin(Math.floor(row)*17+Math.floor(i%w/31));
      rgb.set([.34*stone,.30*stone,.227*stone],i*3);
    }
    g.setAttribute('color',new T.BufferAttribute(rgb,3));g.computeVertexNormals();
    // Receive light in the same stone grain as the surrounding ashlar.
    const uv=g.attributes.uv;
    for(let i=0;i<v.count;i++)uv.setXY(i,v.getX(i)/5,(3.65+v.getY(i))/5);
    g.setAttribute('witness',new T.BufferAttribute(new Float32Array(v.count),1));
    const carving=new T.Mesh(g,materials[Surface.Stone]);
    carving.position.set(0,3.65,0);carving.castShadow=carving.receiveShadow=true;
    parts[Part.Bank].add(carving);previousShadow='';
  }
  // A rising surface uncovers successive bands on the cut face. Leave
  // compacted interfaces fixed below it, even during a reverse scrub.
  const road=parts[Part.Road],roadMesh=road.children[0] as T.Mesh;
  const position=roadMesh.geometry.getAttribute('position') as T.BufferAttribute;
  const original=position.array.slice();
  roadMesh.geometry.computeBoundingSphere();
  let previousLevel=1;
  function resurface(){
    const level=road.scale.y;
    road.scale.y=1;
    if(level===previousLevel)return;
    previousLevel=level;
    for(let i=1;i<original.length;i+=3){
      const x=original[i-1],y=original[i],z=original[i+1];
      const limit=level*(5.54+(1-level)*(.12*z+.32*Math.sin(x*.63)));
      position.array[i]=level===1?y:Math.min(y,limit+.08*y*level*(1-level));
    }
    position.needsUpdate=true;
  }
  // Keep the gate independent of the later finds and section textures.
  async function prepare(){
    const manifest = await fetch('/kaifeng/assets/manifest.json').then(r=>r.json());
    if(manifest.version!==2 || manifest.asset!=='excavation.glb') throw Error('Incompatible excavation kit');
    const [kit,oxide,ceramic,cut,patina,crazing,sediment] = await Promise.all([
      new GLTFLoader().loadAsync('/kaifeng/assets/'+manifest.asset),
      map('oxide',true),map('glaze',true),map('section',true),map('oxide-surface'),
      map('glaze-surface'),map('section-surface'),
    ]);
    const section = new T.MeshStandardMaterial({map:cut,bumpMap:sediment,bumpScale:.064,roughnessMap:sediment,side:T.DoubleSide});
    section.onBeforeCompile = shader => {
      shader.uniforms.wallLight=wall;
      shader.fragmentShader='uniform float wallLight;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float x=vMapUv.x*46.,h=12.25-13.*vMapUv.y;
        float rim=min(h,min(8.7,min((x-5.9)*8.7/16.2,(40.1-x)*8.7/14.))-h);
        float aa=max(fwidth(rim),.035);
        diffuseColor.rgb*=mix(1.,.48+.94*smoothstep(-aa,aa,rim),wallLight);
        diffuseColor.rgb+=vec3(.92,.67,.32)*(1.-smoothstep(.012,.037+aa,abs(rim)))*wallLight;
      `);
    };
    const bronze=new T.MeshStandardMaterial({color:0xe8e3d6,map:oxide,bumpMap:patina,bumpScale:.093,metalness:1,metalnessMap:patina,roughness:.42,roughnessMap:patina,envMapIntensity:1.15,side:T.DoubleSide});
    const glaze=new T.MeshPhysicalMaterial({color:0xfffefa,map:ceramic,bumpMap:crazing,bumpScale:.034,roughnessMap:crazing,clearcoat:.72,clearcoatRoughness:.08,envMapIntensity:1.25,side:T.DoubleSide});
    // Rough edges remain unglazed and scatter light at grazing angles.
    const body=new T.MeshStandardMaterial({color:0xc59f72,roughness:.97,bumpMap:soil,bumpScale:.06,side:T.DoubleSide});
    function extract(name:string,material:T.Material){
      const obj=kit.scene.getObjectByName(name);
      if(!(obj instanceof T.Mesh) || !obj.geometry.attributes.uv) throw Error(`Missing geometry: ${name}`);
      obj.material.dispose(); obj.material=material;
      return obj;
    }
    for(const mat of [section,bronze,glaze,body])survey(mat,false);
    accessoryMaterials.push(section,bronze,glaze,body);
    textures.push(oxide,ceramic,cut,patina,crazing,sediment);
    parts[Part.Coin].add(extract('Coin',bronze));
    parts[Part.Sherd].add(extract('Glaze',glaze),extract('Fracture',body));
    parts[Part.Field].add(extract('Section',section));
    for(const id of [Part.Coin,Part.Sherd,Part.Field])parts[id].traverse(o=>{
      if(o instanceof T.Mesh)o.castShadow=o.receiveShadow=true;
    });
    if(disposed){releaseParts();return;}
    ready=true;
  }
  // The foreground spoil is removed in narrow adjoining cuts, each with
  // a closed top and end. The 46 m long surveyed face behind it never moves.
  const spoil=parts[Part.Spoil];
  const oldSpoil=spoil.children[0] as T.Mesh;
  spoil.remove(oldSpoil);oldSpoil.geometry.dispose();
  const count=64,strip=new T.BoxGeometry(46/count,13,6.04);
  const colors=new Float32Array(strip.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3)colors.set([.49,.31,.16],i);
  strip.setAttribute('color',new T.BufferAttribute(colors,3));
  strip.setAttribute('witness',new T.BufferAttribute(new Float32Array(strip.attributes.position.count),1));
  const cuts=new T.InstancedMesh(strip,materials[Surface.Soil],count);
  cuts.castShadow=cuts.receiveShadow=true;cuts.frustumCulled=false;
  const matrix=new T.Matrix4();spoil.add(cuts);
  function excavate(dig:number){
    for(let j=0;j<count;j++){
      const x=(j+.5)/count;
      const exposed=smooth(.46*x,.54+.46*x,dig);
      const remaining=Math.max(.0001,1-exposed);
      matrix.makeScale(1,remaining,1);
      matrix.setPosition(46*x-23,-13+6.5*remaining,7.02);
      cuts.setMatrixAt(j,matrix);
    }
    cuts.instanceMatrix.needsUpdate=true;
  }
  // A real line of light passes beneath each opening, traced along the
  // ground rather than attached to the viewport. The centre way leads.
  const traces=new T.Group();scene.add(traces);
  const trail=new T.MeshBasicMaterial({color:0xffe5a2,toneMapped:false});
  const stroke=new T.BoxGeometry(.042,.011,1);
  for(const x of [0,-5.6,5.6])for(const edge of [-1,1]){
    const line=new T.Mesh(stroke,trail);line.position.set(x+edge*1.06,.108,0);traces.add(line);
  }
  // Coin and sherd rise together from one horizon, then fan out. The
  // silhouette that opened the story now fits beside a second find.
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.toneMapping=T.AgXToneMapping;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.type=T.PCFShadowMap;
  // Broad studio reflections in the glaze and on polished high points only.
  const room = new RoomEnvironment(),pmrem = new T.PMREMGenerator(renderer);
  const env=pmrem.fromScene(room,.025);
  room.dispose();pmrem.dispose();
  scene.environment=env.texture;
  scene.environmentIntensity=.46;
  const sun=new T.DirectionalLight(0xfff0d8,2.55);
  const sky=new T.HemisphereLight(0xd8e8ff,0xb47e58,.68);
  const rim=new T.DirectionalLight(0xffebc7,1.05);
  rim.position.set(4,9,-16);
  sun.castShadow=true;
  const resolution=lowPower?1280:2048;
  sun.shadow.mapSize.set(resolution,resolution);
  sun.shadow.bias=-.00013;
  sun.shadow.normalBias=.019;
  const floor=new T.Mesh(new T.PlaneGeometry(184,184),new T.ShadowMaterial({color:0x37251c,opacity:.17}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
  scene.add(sun,sun.target,sky,rim,floor);
  const target=new T.Vector3(),axis=new T.Vector3(),screen=new T.Vector3();
  let width=0,height=0,previousShadow='',lastShadowMs=0;
  function render(s:Shot,w:number,h:number,ratio:number,night:boolean){
    const effRatio=Math.min(ratio,lowPower?1.0:(s.moving?1.35:1.75));
    const W=Math.round(w*effRatio),H=Math.round(h*effRatio);
    if(W!==width || H!==height){renderer.setSize(W,H,false);width=W;height=H;}
    const yaw=s.yaw*Math.PI/180,pitch=s.pitch*Math.PI/180;
    const vertical=s.span*h/w;
    camera.left=-s.x*s.span;camera.right=(1-s.x)*s.span;
    camera.top=s.y*vertical;camera.bottom=(s.y-1)*vertical;
    camera.updateProjectionMatrix();
    target.set(...s.target);
    axis.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    const perspective=s.perspective??0;
    camera.position.copy(target).addScaledVector(axis,125);camera.lookAt(target);
    if(perspective){
      // Match Blender's 33.12 mm lens at the gate, then straighten into
      // an orthographic drawing without swapping models or blending images.
      const k=perspective/(39*.92),e=camera.projectionMatrix.elements;
      e[11]=-k;e[15]=1-125*k;
      e[8]=-k*e[12];e[9]=-k*e[13];e[12]*=e[15];e[13]*=e[15];
      e[10]=-.009;e[14]=-125*.009;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    parts.forEach(o=>o.visible=false);
    for(const piece of assemble(s)){
      const group=parts[piece.part];group.visible=true;
      group.position.set(...piece.offset);group.scale.set(...piece.scale);
      group.rotation.set(piece.tilt,piece.angle,0,'XYZ');
    }
    if(road.visible)resurface();
    if(spoil.visible){
      spoil.scale.y=1;spoil.position.y=0;
      excavate(s.dig);
    }
    traces.visible=s.lift>.51&&s.roads<.25&&s.field===0;
    if(traces.visible)traces.children.forEach((line,i)=>{
      const k=Math.floor(i/2),length=17.7*smooth(.54+k*.105,.87+k*.065,s.lift)*(1-smooth(0,.25,s.roads));
      line.visible=length>.005;line.scale.z=length;line.position.z=8.85-length/2;
    });
    if(s.lens>0&&s.lens<1){
      const fan=Math.sin(s.lens*Math.PI);
      parts[Part.Coin].position.x+=2.25*fan;
      parts[Part.Sherd].position.x-=2.05*fan;
      parts[Part.Sherd].position.z-=6*fan;
      parts[Part.Coin].rotation.z+=.54*fan;
    }
    proof.value=s.proof??0;
    if(night||s.lens>.6)paper.value.setRGB(.135,.157,.14);
    else paper.value.setRGB(.975,.953,.909);
    wall.value=s.highlight;
    const zoom=smooth(.12,.96,s.lens);
    const river=smooth(0,1,s.site)*(1-smooth(2,3,s.site));
    const half=26+14*Math.sin(Math.PI*s.field)-7*zoom-15*river;
    floor.position.y=-3.84-9.2*s.field+9.4*zoom+river*(3.37+.46*smooth(1,2,s.site));
    floor.material.opacity=(1-.85*proof.value)*(night?.26:.18)*(1-smooth(0,.35,s.lens))*(1-Math.abs(Math.sin(Math.PI*s.site)));
    floor.visible=floor.material.opacity>.005;
    renderer.toneMappingExposure=(night?.92:1.04)-.16*zoom;
    // Orbit affects the camera, not the light or the mesh in light space.
    // Keep sun.shadow.camera and sun.position strictly locked to the rendered shadow map.
    const key=[s.site,s.lift,s.roads,s.dig,s.field,s.turn,s.lens,...s.target].join('/');
    const nowMs=performance.now();
    const shouldShadow=!previousShadow||(previousShadow!==key&&(!s.moving||nowMs-lastShadowMs>(lowPower?95:40)));
    if(shouldShadow){
      Object.assign(sun.shadow.camera,{left:-half,right:half,top:half,bottom:-half,near:.5,far:172});
      sun.shadow.camera.updateProjectionMatrix();
      sun.target.position.copy(target);
      sun.position.copy(target).add(new T.Vector3(-38+11*zoom,59-22*zoom,32+18*zoom));
      previousShadow=key;lastShadowMs=nowMs;
    }
    renderer.shadowMap.needsUpdate=shouldShadow;
    renderer.render(scene,camera);
    return (v:V3)=>{
      screen.set(...v).project(camera);
      return {x:(screen.x+1)*w/2,y:(1-screen.y)*h/2,w:1};
    };
  }
  function releaseParts(){
    scene.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
    for(const m of [...materials,...accessoryMaterials,floor.material])m.dispose();
    for(const t of textures)t.dispose();
  }
  function dispose(){
    disposed=true;releaseParts();
    cuts.dispose();trail.dispose();env.dispose();sun.shadow.dispose();renderer.dispose();
  }
  requestAnimationFrame(()=>{
    if(disposed)return;
    renderer.setSize(64,64,false);
    renderer.shadowMap.needsUpdate=true;
    renderer.render(scene,camera);
    renderer.clear();
    width=0;height=0;previousShadow='';
  });
  return {render,dispose,carve,prepare,get ready(){return ready;}};
}
export type Closeup=Awaited<ReturnType<typeof createCloseup>>;
