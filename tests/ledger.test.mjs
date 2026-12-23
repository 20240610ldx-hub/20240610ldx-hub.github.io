import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MEASURES, READ, applied, by, days, life, notice, turns, waits } from "../src/data/forms/ledger.ts";
import { ROWS } from "../src/data/forms/ledger-strip.ts";
import { files } from "../tools/ledger/files.mjs";

test("records are in order, unique, dated and sourced", () => {
  const ids = new Set();
  let last = "";
  for (const m of MEASURES) {
    assert.ok(!ids.has(m.id), m.id);
    ids.add(m.id);
    assert.ok(m.announced >= last && m.announced <= READ, m.id);
    last = m.announced;
    if (m.force) assert.ok(m.force >= m.announced, `${m.id} in force before it was announced`);
    assert.match(m.url, /^https:\/\/(www\.federalregister\.gov|(www|fms)\.mofcom\.gov\.cn|swj\.changzhou\.gov\.cn)\//);
    for (const r of m.refs ?? []) assert.ok(by(r).announced <= m.announced, `${m.id} refers forward to ${r}`);
    for (const f of [m.title, m.what, m.no]) assert.ok(f.zh && f.en, m.id);
  }
});

test("a state agrees with its dates", () => {
  for (const m of MEASURES) {
    if (m.state === "due") assert.ok(m.force > READ, m.id);
    if (m.state === "force") assert.ok(m.force <= READ && !m.ended && !m.pause, m.id);
    if (["paused", "part"].includes(m.state)) assert.ok(m.pause && m.pause[1] >= READ && m.stateDate === m.pause[1], m.id);
    if (["replaced", "withdrawn", "adopted"].includes(m.state)) assert.ok(m.ended && m.ended <= READ && m.stateDate === m.ended, m.id);
    if (["draft", "adopted"].includes(m.state)) assert.equal(notice(m), undefined, m.id);
  }
});

test("lives have no gaps, and only what was in force counts as applied", () => {
  for (const m of MEASURES) {
    const l = life(m);
    for (let i = 1; i < l.length; i++) assert.equal(l[i].from, l[i - 1].to, m.id);
  }
  for (const n of [55, 56, 57, 58]) assert.equal(applied(by(`cn-2025-${n}`)), 0);
  assert.equal(applied(by("us-2025-19001")), 42);
  assert.equal(applied(by("cn-2025-62")), 29);
  assert.equal(applied(by("us-2025-00636")), 675);
});

test("the ruler counts every day, and a wait is the difference of two dates", () => {
  assert.equal(ROWS.reduce((n, r) => n + r.g, 0), days(MEASURES[0].announced, READ));
  for (const [id, w] of waits("all")) if (w.other) assert.equal(w.other.days, days(by(w.other.id).announced, by(id).announced));
  const t = turns();
  assert.equal(t.length, 26);
  for (const x of t) assert.notEqual(by(x.from).side, by(x.to).side);
});

test("the counts written out in words are still right", () => {
  // data/studies/politics.ts and the headings of data/analysis/politics.ts name these
  const n = (f) => MEASURES.filter(f).length;
  assert.equal(n(() => true), 57);
  assert.deepEqual([n((m) => m.side === "us"), n((m) => m.side === "cn")], [25, 32]);
  assert.deepEqual([n((m) => m.state === "force" && m.side === "us"), n((m) => m.state === "force" && m.side === "cn")], [18, 16]);
  assert.deepEqual(["paused", "part", "due", "draft"].map((s) => n((m) => m.state === s)), [7, 1, 2, 3]);
});

test("the published files are the ones these records make", () => {
  for (const [name, text] of Object.entries(files()))
    assert.equal(readFileSync(new URL(`../public/data/research/us-china-export-controls/${name}`, import.meta.url), "utf8").replaceAll("\r\n", "\n"), text, `${name}: run node tools/ledger/export.mjs`);
});
