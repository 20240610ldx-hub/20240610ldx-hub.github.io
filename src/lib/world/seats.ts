import {NEIGHBORHOODS, SCHOOLS, scenarios} from './school-math.ts';
import {districts} from './commute.ts';

const distances = NEIGHBORHOODS.map(n => SCHOOLS.map(s => Math.round(n.distances[s.id] * 10)));
const layouts = Object.values(scenarios);
const limits = [...new Set(distances.flat())].sort((a,b) => a-b);
type Edge = {to:number; capacity:number; cost:number; reverse:number};

// Transportation on this town's integer distance matrix. An augmenting path can undo
// an earlier choice via a reverse edge. A greedy walk through the streets cannot.
function fill(index:number, seats:number, limit:number) {
  const start = 0, school = NEIGHBORHOODS.length + 1, end = school + SCHOOLS.length;
  const graph:Edge[][] = Array.from({length:end+1}, () => []);
  function join(a:number,b:number,capacity:number,cost:number) {
    const outgoing = {to:b,capacity,cost,reverse:graph[b].length};
    const incoming = {to:a,capacity:0,cost:-cost,reverse:graph[a].length};
    graph[a].push(outgoing); graph[b].push(incoming);
    return incoming; // reverse capacity is current flow
  }
  const links = NEIGHBORHOODS.map(({pupils},i) => {
    join(start,i+1,pupils,0);
    return distances[i].map((d,j) => join(i+1,school+j,d<=limit ? pupils : 0,d));
  });
  SCHOOLS.forEach(({id},j) => join(school+j,end,layouts[index].includes(id)?seats:0,0));
  let assigned = 0;
  while (assigned < districts[0].pupils) {
    const best = graph.map(()=>Infinity), prev = graph.map(()=>-1), path:Edge[]=[];
    best[start] = 0;
    // Bellman–Ford on eleven vertices; strict improvement keeps ties deterministic.
    for(let pass=0; pass<end; pass++) {
      let changed = false;
      for(let a=0; a<end; a++) for(const e of graph[a]) {
        if(e.capacity && best[a]+e.cost < best[e.to]) {
          best[e.to] = best[a]+e.cost; prev[e.to] = a; path[e.to] = e; changed = true;
        }
      }
      if(!changed) break;
    }
    if(prev[end]===-1) break;
    let n = Infinity;
    for(let v=end; v!==start; v=prev[v]) n = Math.min(n,path[v].capacity);
    for(let v=end; v!==start; v=prev[v]) {
      path[v].capacity -= n; graph[v][path[v].reverse].capacity += n;
    }
    assigned += n;
  }
  return {assigned, links};
}

export type Objective = 'total'|'longest';
export function allocation(index:number, seats:number, objective:Objective='total') {
  if(!layouts[index] || !Number.isInteger(seats) || seats<0) throw new RangeError('Invalid layout or seat count');
  const {pupils,pupilKm:baseline} = districts[0];
  const shortage = Math.max(0,pupils-seats*layouts[index].length);
  // Test successively longer one-way trip limits. The first feasible one minimises
  // the worst trip. Among solutions within that bound, minimise total pupil-km.
  let solution = fill(index,seats,Infinity);
  if (objective==='longest' && !shortage) {
    for(const cap of limits) {
      const trial = fill(index,seats,cap);
      if(trial.assigned===pupils) {solution=trial;break;}
    }
  }
  const loads = SCHOOLS.map(()=>0);
  let tenths=0, longest=0, rerouted=0, beyondNearest=0;
  const rows = solution.links.map((row,i) => {
    const trips = row.flatMap(({capacity:n},j)=>{
      if(!n) return [];
      const d=distances[i][j];
      loads[j]+=n; tenths+=n*d; longest=Math.max(longest,d);
      if(SCHOOLS[j]!==districts[0].rows[i].school) rerouted+=n;
      if(SCHOOLS[j]!==districts[index].rows[i].school) beyondNearest+=n;
      return [{school:j, n, distance:d/10}];
    });
    return {trips,waiting:NEIGHBORHOODS[i].pupils-trips.reduce((sum,t)=>sum+t.n,0)};
  });
  const stats = shortage ? null : {pupilKm:tenths/10, addedKm:(tenths-Math.round(baseline*10))/10,
    mean:tenths/10/pupils, longest:longest/10, rerouted, beyondNearest};
  return {rows, loads, shortage, stats};
}
