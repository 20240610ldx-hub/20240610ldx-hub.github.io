// the records behind the "promised years" study: each outcome must follow from its own dates
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const list = JSON.parse(read("src/data/forms/promises.json"));
const TODAY = "2026-12-22";
const year = (d) => Number(d.slice(0, 4));

test("every promise has its words, its year and its source, once", () => {
  assert.equal(new Set(list.map((p) => p.id)).size, list.length);
  for (const p of list) {
    for (const k of ["who", "what", "term"]) assert.ok(p[k][0] && p[k][1], `${p.id}: ${k} in both languages`);
    assert.match(p.said, /^20\d\d-\d\d-\d\d$/, p.id);
    assert.ok(p.said >= "2004-01-01" && p.said < "2026-12-01" && p.y >= year(p.said), `${p.id}: dates`);
    assert.match(p.src, /^https?:\/\//, p.id);
  }
});

test("each outcome follows from the dates", () => {
  for (const p of list) {
    if (p.st === "kept") assert.ok(p.done && year(p.done) <= p.y, p.id);
    if (p.st === "late") assert.ok(p.done && year(p.done) > p.y, p.id);
    if (p.st === "missed") assert.ok(!p.done && p.y < year(TODAY), p.id);
    if (p.st === "open") assert.ok(!p.done && p.y >= year(TODAY), p.id);
    if (p.done) assert.ok(p.done > p.said && p.done <= TODAY, p.id);
    if (p.st !== "open") assert.match(p.out, /^https?:\/\//, `${p.id}: source of the outcome`);
  }
});

test("the table offered for download holds the same promises", () => {
  const { records } = JSON.parse(read("public/data/research/promised-years/promises.json"));
  assert.deepEqual(records.map((r) => [r.id, r.promised_year, r.done_on ?? ""]).sort(), list.map((p) => [p.id, p.y, p.done]).sort());
});
