import {NEIGHBORHOODS,SCHOOLS,scenarios,assignSchools,schoolStats} from './school-math.ts';

const base=assignSchools(NEIGHBORHOODS,SCHOOLS,scenarios.all);

export function commute(open:string[]){
  const rows=assignSchools(NEIGHBORHOODS,SCHOOLS,open).map((row,i)=>({
    ...row, baseline:base[i].distance, farther:row.distance>base[i].distance,
  }));
  const loads=SCHOOLS.map(s=>rows.filter(r=>r.school.id===s.id).reduce((sum,r)=>sum+r.neighborhood.pupils,0));
  const extra=rows.reduce((sum,r)=>sum+(r.farther?r.neighborhood.pupils:0),0);
  const stats=schoolStats(rows);
  const addedKm=Math.round(stats.pupilKm-schoolStats(base).pupilKm);
  return {rows,loads,extra,addedKm,...stats};
}

export const districts=Object.values(scenarios).map(commute);

/** Minimum number for whom the nearest-school rule cannot hold; not a new assignment. */
export function seatPressure(loads:number[],capacity:number){
  const places=loads.filter(n=>n>0).length*capacity;
  const unmet=loads.reduce((sum,n)=>sum+Math.max(0,n-capacity),0);
  const shortage=Math.max(0,loads.reduce((a,b)=>a+b,0)-places);
  return {unmet,shortage};
}
export const schoolNames={zh:SCHOOLS.map(s=>s.label),en:['North','Central','East']};
export const streetNames={zh:NEIGHBORHOODS.map(s=>s.label),en:['Northwest','North Gate','West Market','Midtown','East Bank','South Gate']};
