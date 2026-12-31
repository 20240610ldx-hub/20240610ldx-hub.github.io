export interface Cooling {
  pue: number;
  siteWater: number; // litres consumed per IT kWh
}
export interface PowerScenario extends Cooling {
  gridWater: number; // litres consumed per facility kWh
}

export const defaults = { a: { pue: 1.35, siteWater: 0.02 }, b: { pue: 1.20, siteWater: 0.7 }, gridWater: 4 };

export function powerResult(scenario: PowerScenario, hours = 8760, itMw = 1) {
  const itKwh = itMw * 1000 * hours;
  const facilityKwh = itKwh * scenario.pue;
  const siteLitres = itKwh * scenario.siteWater;
  const gridLitres = facilityKwh * scenario.gridWater;
  return { itKwh, facilityKwh, siteLitres, gridLitres, totalLitres: siteLitres + gridLitres };
}

/** Solve siteA + pueA × grid = siteB + pueB × grid. The shared IT load cancels. */
export function breakEvenGridWater(a: Cooling, b: Cooling) {
  if (a.pue === b.pue) return null;
  const crossing = (b.siteWater - a.siteWater) / (a.pue - b.pue);
  return crossing < 0 ? null : crossing;
}

export function compareCooling(a: Cooling, b: Cooling, gridWater: number, zh: boolean) {
  const rows = [a,b].map(setup => powerResult({ ...setup, gridWater }));
  const diff = Math.round(rows[0].totalLitres - rows[1].totalLitres);
  const cross = breakEvenGridWater(a,b);
  const lower = diff < 0 ? (zh ? '甲' : 'A') : (zh ? '乙' : 'B');
  const amount = (Math.abs(diff) / 1000).toLocaleString('en-US',{maximumFractionDigits:3});
  const verdict = diff === 0 ? (zh ? '两者全年耗水相等。' : 'Annual consumption is equal.')
    : zh ? `${lower}方案每年少耗 ${amount} 立方米水。` : `${lower} saves ${amount} m³ of water a year.`;
  const note = cross !== null ? (zh ? `供电耗水强度约为 ${cross.toFixed(2)} L/kWh 时，两者打平。` : `The two break even at about ${cross.toFixed(2)} L/kWh of supplied electricity.`)
    : diff === 0 ? (zh ? '在任何供电强度下都一样。' : 'They match at any supply intensity.')
    : (zh ? '在非负的供电耗水强度下，两者不会打平。' : 'There is no break-even point at a non-negative intensity.');
  const delta = (value: number) => (value > 0 ? '+' : value < 0 ? '−' : '') + (Math.abs(value)/1000).toLocaleString('en-US');
  const onSite = delta(rows[0].siteLitres-rows[1].siteLitres);
  const upstream = delta(rows[0].gridLitres-rows[1].gridLitres);
  const transfer = zh ? `乙换成甲：现场 ${onSite} m³，发电侧 ${upstream} m³。` : `Switch B to A: ${onSite} m³ on site, ${upstream} m³ at generation.`;
  return { rows, verdict, note, transfer, cross };
}
