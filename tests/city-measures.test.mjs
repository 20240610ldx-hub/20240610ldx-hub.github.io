import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cityStory} from '../src/data/studies/shrinking-cities.ts';
import {powerStory} from '../src/data/studies/ai-water-energy.ts';
import {NEIGHBORHOODS,SCHOOLS,scenarios,assignSchools,schoolStats} from '../src/lib/world/school-math.ts';
import {compareCooling,defaults} from '../src/lib/world/power-math.ts';

const data = path => readFileSync(new URL(`../public/data/research/${path}`,import.meta.url),'utf8');
const cities = JSON.parse(data('shrinking-cities/cities.json'));
const power = JSON.parse(data('ai-water-energy/accounts.json'));
const complete = value => assert.ok(value.zh.trim() && value.en.trim());

test('every figure and source has an attribution and both languages',()=>{
  for(const story of [cityStory,powerStory]){
    const references = new Set(story.sections.flatMap(s=>s.refs));
    for(const i of references) assert.ok(story.sources[i-1]?.url);
    for(const [i,s] of story.sources.entries()){
      assert.ok(references.has(i+1),s.name);
      assert.equal(new URL(s.url).protocol,'https:');complete(s.locator);
    }
    for(const s of story.sections) [s.title,...s.paragraphs].forEach(complete);
  }
  for(const r of [...power,...cities]){
    const sources=(r.region?powerStory:cityStory).sources;
    for(const url of [r.url,r.startUrl].filter(Boolean)) assert.ok(sources.some(s=>s.url.split('#')[0]===url.split('#')[0]),url);
    complete(r.note);complete(r.place??r.region);
  }
});

test('Valladolid pairs count the same gardens against the same five references in each period',()=>{
  const sites=data('urban-agriculture-cooling/valladolid.csv').trim().split(/\r?\n/).slice(1).map(row=>row.split(','));
  const pairs=sites.filter(r=>r[1]==='garden').flatMap(g=>sites.filter(r=>r[1]==='built').map(b=>[g,b]));
  assert.equal(pairs.length,20);
  assert.deepEqual([3,4,5].map(i=>pairs.filter(([g,b])=>Number(g[i])<Number(b[i])).length),[19,18,6]);
});

test('annualisation uses the actual intervals; register counts are not spliced into official counts',()=>{
  assert.deepEqual(cities.map(c=>100*((c.after/c.before)**(1/(c.end-c.start))-1)).map(x=>x.toFixed(2)),['-1.10','-0.47','-0.31','1.29']);
  const c=cities.find(c=>c.place.en==='Leipzig');
  assert.deepEqual([c.after/c.before,c.registerAfter/c.registerBefore,c.registerAfter/c.before].map(r=>((r-1)*100).toFixed(1)),['6.6','6.6','8.0']);
});

test('the reported, estimated and projected power rows remain distinct',()=>{
  const us=power.filter(r=>r.region.en==='United States');
  assert.ok(us.every(r=>r.status==='estimate' && r.year===2023));
  const value=unit=>us.find(r=>r.unit===unit).value;
  assert.equal((value('TWh')*value('L/kWh')).toFixed(1),'795.5');
  assert.deepEqual(power.filter(r=>r.status==='reported'&&r.unit==='TWh').map(r=>r.value).sort(),[6.335,6.969]);
  assert.equal(power.find(r=>r.year===2030).status,'scenario');
  const {a,b}=defaults;
  assert.match(compareCooling(a,b,4,false).verdict,/A saves 700.8/);
  assert.match(compareCooling(a,b,5,false).verdict,/B saves 613.2/);
  assert.match(compareCooling(a,a,0,false).note,/any/);
});

test('two closures differ in the worst and the average trip even at equal pupil counts',()=>{
  const stats=Object.values(scenarios).map(open=>schoolStats(assignSchools(NEIGHBORHOODS,SCHOOLS,open)));
  assert.ok(stats.every(r=>r.pupils===900));
  assert.deepEqual(stats.map(r=>Math.round(r.pupilKm)),[1015,1203,1319,1141,1329]);
  assert.ok(stats[1].longest>stats[2].longest && stats[1].weightedMean<stats[2].weightedMean);
});
