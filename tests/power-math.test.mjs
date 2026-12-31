import { test } from "node:test";
import assert from "node:assert/strict";
import { powerResult, breakEvenGridWater, compareCooling, defaults } from "../src/lib/world/power-math.ts";

test("changing only the grid factor by 0.02 reverses the default comparison", () => {
  const {a,b}=defaults;
  const trial=compareCooling(a,b,4.52,false);
  assert.match(trial.verdict,/A saves 17.52/);
  assert.match(trial.transfer,/−5,956.8.*\+5,939.28/);
  assert.match(compareCooling(a,b,4.54,false).verdict,/B saves 8.76/);
});

test("1 MW result keeps IT, facility and water boundaries separate", () => {
  const r = powerResult({ pue: 1.2, siteWater: 0.5, gridWater: 4 });
  assert.equal(r.itKwh, 8_760_000);
  assert.equal(r.facilityKwh, 10_512_000);
  assert.equal(r.siteLitres, 4_380_000);
  assert.equal(r.gridLitres, 42_048_000);
  assert.equal(r.totalLitres, 46_428_000);
});

test("break-even grid intensity is independent of the chosen 1 MW horizon", () => {
  const a = { pue: 1.35, siteWater: 0.02 }, b = { pue: 1.2, siteWater: 0.7 };
  const threshold = breakEvenGridWater(a,b);
  assert.ok(Math.abs(threshold - 68/15) < 1e-10);
  for (const hours of [1, 8760]) {
    const delta = gridWater => powerResult({...a, gridWater}, hours).totalLitres - powerResult({...b, gridWater}, hours).totalLitres;
    assert.ok(Math.abs(delta(threshold)) < 1e-7);
    assert.ok(delta(4) < 0 && delta(5) > 0);
  }
  assert.equal(breakEvenGridWater(a,a), null);
  assert.equal(breakEvenGridWater(b,{...a,siteWater:1}), null);
  assert.equal(powerResult({...a,gridWater:0},0).totalLitres,0);
});
