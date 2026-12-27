// Node 24. Export the very same architecture that the reader takes apart.
import {stripTypeScriptTypes} from 'node:module';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
const out=resolve('.astro/kaifeng/film');
mkdirSync(out,{recursive:true});
const done=new Set();
function prepare(path){
  const dest=resolve(out,path.split(/[\\/]/).pop().replace('.ts','.mjs'));
  if(done.has(dest))return dest;
  done.add(dest);
  let src=stripTypeScriptTypes(readFileSync(path,'utf8'),{mode:'transform'});
  src=src.replace(/from ['"]([.][^'"]+)['"]/g,(_,s)=>`from '${pathToFileURL(prepare(resolve(dirname(path),s+'.ts'))).href}'`);
  writeFileSync(dest,src);
  return dest;
}
const load=name=>import(pathToFileURL(prepare(resolve(`src/scripts/kaifeng/${name}.ts`))).href);
const {district,mesh,shapes}=await load('dongjing');
const {workshop,Part}=await load('maquette');
const {channel,riverWidth}=await load('plain');
const lots=district();
const gate=workshop().filter(({part})=>[Part.Plot,Part.Piers,Part.Doors,Part.Tower,Part.Roof,Part.Balcony,Part.Lintels,Part.Truss,Part.Crowd].includes(part));
for(const shape of shapes)for(const level of [0,1,2])writeFileSync(resolve(out,shape+level+'.bin'),mesh(shape,level));
writeFileSync(resolve(out,'gate.bin'),Buffer.concat(gate.map(g=>Buffer.from(g.vertices.buffer))));
writeFileSync(resolve(out,'lots.json'),JSON.stringify(lots.map(l=>[l.shape,...l.data])));
writeFileSync(resolve(out,'river.json'),JSON.stringify(Array.from({length:1601},(_,j)=>{const z=j*5-4600;return [channel(z),z,riverWidth(z)]})));
console.log(lots.length,'lots');
