import { test } from "node:test";
import assert from "node:assert/strict";
import { districts, seatPressure } from "../src/lib/world/commute.ts";
import { NEIGHBORHOODS, SCHOOLS, assignSchools, schoolStats } from "../src/lib/world/school-math.ts";

test("all three schools assign every synthetic neighborhood to the nearest open school", () => {
  const rows = assignSchools(NEIGHBORHOODS, SCHOOLS, ["north", "central", "east"]);
  assert.equal(rows.length, 6);
  assert.deepEqual(rows.map((row) => row.school.id), ["north", "north", "central", "central", "east", "central"]);
  assert.equal(schoolStats(rows).pupils, 900);
});

test("closing the north school increases the burden on the northwest neighborhood", () => {
  const all = schoolStats(assignSchools(NEIGHBORHOODS, SCHOOLS, ["north", "central", "east"]));
  const closed = assignSchools(NEIGHBORHOODS, SCHOOLS, ["central", "east"]);
  const nw = closed.find((row) => row.neighborhood.id === "nw");
  assert.equal(nw?.school.id, "central");
  assert.equal(nw?.distance, 2.2);
  assert.ok(schoolStats(closed).weightedMean > all.weightedMean);
});

test("enough seats in town can still leave 160 pupils without a seat at the nearest school", () => {
  const [all, north, centre] = districts;
  assert.deepEqual(seatPressure(all.loads,600), {unmet:0, shortage:0});
  assert.deepEqual(seatPressure(north.loads,600), {unmet:160, shortage:0});
  assert.deepEqual(seatPressure(north.loads,400), {unmet:360, shortage:100});
  assert.deepEqual(seatPressure(centre.loads,600), {unmet:0, shortage:0});
  assert.equal(north.addedKm,188);
  assert.equal(centre.addedKm,304);
});

test("refuses a scenario with no schools", () => {
  assert.throws(() => assignSchools(NEIGHBORHOODS, SCHOOLS, []), /At least one school/);
});
