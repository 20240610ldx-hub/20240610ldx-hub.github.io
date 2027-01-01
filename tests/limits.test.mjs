import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {allocation} from '../src/lib/world/seats.ts';
import {NEIGHBORHOODS, SCHOOLS, scenarios} from '../src/lib/world/school-math.ts';
import {districts} from '../src/lib/world/commute.ts';

test('both policies conserve pupils, respect open seats and never average away an unplaced child',()=>{
  Object.values(scenarios).forEach((open,i)=>{
    for(let capacity=300;capacity<=900;capacity+=10){
      const a=allocation(i,capacity), b=allocation(i,capacity,'longest');
      for(const plan of [a,b]) {
        assert.equal(plan.shortage,Math.max(900-capacity*open.length,0));
        const sums=[0,0,0];let km=0;
        plan.rows.forEach(({trips,waiting},k)=>{
          let n=waiting;
          for(const t of trips){
            assert.ok(t.n>0 && Number.isInteger(t.n));
            const id=SCHOOLS[t.school].id;
            assert.ok(open.includes(id));assert.equal(t.distance,NEIGHBORHOODS[k].distances[id]);
            n+=t.n; km+=t.n*t.distance; sums[t.school]+=t.n;
          }
          assert.equal(n,NEIGHBORHOODS[k].pupils);
        });
        assert.deepEqual(sums,plan.loads);assert.ok(Math.max(...sums)<=capacity);
        assert.equal(sums.reduce((a,b)=>a+b,0)+plan.shortage,900);
        if(plan.shortage) assert.equal(plan.stats,null);
        else assert.ok(Math.abs(plan.stats.mean-km/900)<1e-10);
      }
      if(!a.shortage){
        assert.ok(a.stats.pupilKm<=b.stats.pupilKm);
        assert.ok(a.stats.longest>=b.stats.longest);
        if(capacity>=Math.max(...districts[i].loads))assert.deepEqual(a.loads,districts[i].loads);
      }
    }
  });
  assert.throws(()=>allocation(0,-2));assert.throws(()=>allocation(7,450));
});

test('north closure: South Gate gives up 160 places; the marginal walk changes at 570',()=>{
  const a=allocation(1,600);
  assert.deepEqual(a.rows[5].trips.map(t=>t.n),[30,160]);
  assert.deepEqual(a.loads,[0,600,300]);assert.equal(a.stats.addedKm,236);
  assert.equal(allocation(1,560).stats.addedKm,256);
  assert.equal(allocation(1,570).stats.addedKm,245);
  assert.equal(allocation(1,580).stats.addedKm,242);
  assert.equal(allocation(1,400).shortage,100);
});

test('at East closure, an 18 pupil-km exchange protects the longest trip, not the biggest detour',()=>{
  const a=allocation(3,450), b=allocation(3,450,'longest');
  assert.deepEqual([a.stats.pupilKm,b.stats.pupilKm],[1265,1283]);
  assert.deepEqual([a.stats.longest,b.stats.longest],[2.8,2.1]);
  assert.deepEqual([a.rows[5].trips[0].n,b.rows[3].trips[0].n],[90,90]);
  assert.equal(b.rows[5].trips.length,1);
});
