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
  const groups = materials.map(() => [] as number[]);
  const c = new T.Color();
  for (let i = 0; i < n; i++) {
    const j = i * 10, kind = v[j+9];
    const x = v[j], y = v[j+1], z = v[j+2];
    const nx = Math.abs(v[j+3]), ny = Math.abs(v[j+4]);
    // Replace only the south section. The survey rods, turf and trench ends stay.
    if (model.part === Part.Field && kind === Surface.Bed && v[j+5] > .99) continue;
    groups[kind].push(i);
    xyz.set([x,y,z],3*i);
    normals.set([v[j+3],v[j+4],v[j+5]],3*i);
    c.setRGB(v[j+6],v[j+7],v[j+8],T.SRGBColorSpace);
    if (kind === Surface.Bed || kind === Surface.Soil) {
      c.set(ny>.65 ? 0x898050 : 0x94704c);
    }
    if (kind === Surface.Earth) c.multiplyScalar(.72);
    if (kind === Surface.Path) c.set(0xb89663);
    if (kind === Surface.Gravel) c.set(0xb98955);
    if (kind === Surface.Tile) c.multiplyScalar(.84);
    if (kind === Surface.Wood) c.multiplyScalar(.85);
    if (kind === Surface.Track) c.set(0xa0744c);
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
  g.setAttribute('normal',new T.BufferAttribute(normals,3));
  g.setAttribute('position',new T.BufferAttribute(xyz,3));
  g.setAttribute('color',new T.BufferAttribute(colours,3));
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  return new T.Mesh(g,materials);
}

export async function createCloseup(canvas: HTMLCanvasElement, models: Model[]) {
  const loader = new T.TextureLoader();
  async function map(name: string, colour=false, tile=false) {
    const texture = await loader.loadAsync(`/kaifeng/${name}.webp`);
    texture.flipY=false;
    if(colour) texture.colorSpace=T.SRGBColorSpace;
    if(tile) texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.anisotropy=4;
    return texture;
  }
  const manifest = await fetch('/kaifeng/assets/manifest.json').then(r=>r.json());
  if(manifest.version!==2 || manifest.asset!=='excavation.glb') throw Error('Incompatible excavation kit');
  const [kit,oxide,ceramic,cut,patina,crazing,sediment,soil,wood,brick] = await Promise.all([
    new GLTFLoader().loadAsync('/kaifeng/assets/'+manifest.asset),
    map('oxide',true),map('glaze',true),map('section',true),map('oxide-surface'),
    map('glaze-surface'),map('section-surface'),map('soil-surface',false,true),
    map('wood-surface',false,true),map('brick-surface',false,true),
  ]);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1,1,1,-1,.05,300);
  const wall = {value:0};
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
  const bronze=new T.MeshStandardMaterial({color:0xe8e3d6,map:oxide,bumpMap:patina,bumpScale:.093,metalness:1,metalnessMap:patina,roughnessMap:patina,side:T.DoubleSide});
  const glaze=new T.MeshPhysicalMaterial({color:0xfffefa,map:ceramic,bumpMap:crazing,bumpScale:.034,roughnessMap:crazing,clearcoat:.48,clearcoatRoughness:.15,side:T.DoubleSide});
  // Rough edges remain unglazed and scatter light at grazing angles.
  const body=new T.MeshStandardMaterial({color:0xc59f72,roughness:.97,bumpMap:soil,bumpScale:.06,side:T.DoubleSide});
  function extract(name:string,material:T.Material){
    const obj=kit.scene.getObjectByName(name);
    if(!(obj instanceof T.Mesh) || !obj.geometry.attributes.uv) throw Error(`Missing geometry: ${name}`);
    obj.material.dispose(); obj.material=material;
    return obj;
  }
  const materials=Array.from({length:Surface.Lamp+1},(_,i)=>{
    const surface=i===Surface.Brick?brick:i===Surface.Wood?wood:
      [Surface.Path,Surface.Soil,Surface.Earth,Surface.Bed,Surface.Gravel,Surface.Track].includes(i)?soil:null;
    const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
      roughness:i===Surface.Tile?.46:.95,bumpMap:surface,bumpScale:surface===brick?.075:surface===wood?.018:.053,roughnessMap:surface});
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
  const parts=models.map(model=>{
    const group=new T.Group();
    if(model.part===Part.Coin)group.add(extract('Coin',bronze));
    else if(model.part===Part.Sherd)group.add(extract('Glaze',glaze),extract('Fracture',body));
    else{
      group.add(makePart(model,materials));
      if(model.part===Part.Field)group.add(extract('Section',section));
    }
    group.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=o.receiveShadow=true;});
    scene.add(group);
    return group;
  });
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  // Broad studio reflections in the glaze and on polished high points only.
  const room = new RoomEnvironment(),pmrem = new T.PMREMGenerator(renderer);
  const env=pmrem.fromScene(room,.025);
  room.dispose();pmrem.dispose();
  scene.environment=env.texture;
  scene.environmentIntensity=.29;
  const sun=new T.DirectionalLight(0xffedd3,2.28);
  const sky=new T.HemisphereLight(0xe8f2ff,0xb88866,.64);
  const rim=new T.DirectionalLight(0xffebc7,.97);
  rim.position.set(4,9,-16);
  sun.castShadow=true;
  const resolution=innerWidth<700?1024:2048;
  sun.shadow.mapSize.set(resolution,resolution);
  sun.shadow.bias=-.00013;
  sun.shadow.normalBias=.019;
  const floor=new T.Mesh(new T.PlaneGeometry(184,184),new T.ShadowMaterial({color:0x37251c,opacity:.17}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
  scene.add(sun,sun.target,sky,rim,floor);
  const target=new T.Vector3(),axis=new T.Vector3(),screen=new T.Vector3();
  let width=0,height=0,previousShadow='';
  function render(s:Shot,w:number,h:number,ratio:number,night:boolean){
    const W=Math.round(w*ratio),H=Math.round(h*ratio);
    if(W!==width || H!==height){renderer.setSize(W,H,false);width=W;height=H;}
    const yaw=s.yaw*Math.PI/180,pitch=s.pitch*Math.PI/180;
    const vertical=s.span*h/w;
    camera.left=-s.x*s.span;camera.right=(1-s.x)*s.span;
    camera.top=s.y*vertical;camera.bottom=(s.y-1)*vertical;
    camera.updateProjectionMatrix();
    target.set(...s.target);
    axis.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
    camera.position.copy(target).addScaledVector(axis,125);camera.lookAt(target);
    parts.forEach(o=>o.visible=false);
    for(const piece of assemble(s)){
      const group=parts[piece.part];group.visible=true;
      group.position.set(...piece.offset);group.scale.set(...piece.scale);
      group.rotation.set(piece.tilt,piece.angle,0,'XYZ');
    }
    wall.value=s.highlight;
    const zoom=smooth(.12,.96,s.lens);
    const half=26+14*Math.sin(Math.PI*s.field)-7*zoom;
    Object.assign(sun.shadow.camera,{left:-half,right:half,top:half,bottom:-half,near:.5,far:172});
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.position.copy(target);
    sun.position.copy(target).add(new T.Vector3(-38+11*zoom,59-22*zoom,32+18*zoom));
    floor.position.y=-3.84-9.2*s.field+9.4*zoom;
    floor.material.opacity=(night?.23:.125)*(1-smooth(0,.35,s.lens))*(1-Math.sin(Math.PI*s.field));
    floor.visible=floor.material.opacity>.005;
    renderer.toneMappingExposure=(night?.78:.87)-.18*zoom;
    // Orbit affects the camera, not the light or the mesh in light space.
    const key=[s.lift,s.roads,s.dig,s.field,s.turn,s.lens,...s.target].join('/');
    renderer.shadowMap.needsUpdate=previousShadow!==key;
    previousShadow=key;
    renderer.render(scene,camera);
    return (v:V3)=>{
      screen.set(...v).project(camera);
      return {x:(screen.x+1)*w/2,y:(1-screen.y)*h/2,w:1};
    };
  }
  function dispose(){
    scene.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
    for(const m of [...materials,section,bronze,glaze,body,floor.material])m.dispose();
    for(const t of [oxide,ceramic,cut,patina,crazing,sediment,soil,wood,brick])t.dispose();
    env.dispose();sun.shadow.dispose();renderer.dispose();
  }
  return {render,dispose};
}
export type Closeup=Awaited<ReturnType<typeof createCloseup>>;
