import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cityStory} from '../src/data/studies/shrinking-cities.ts';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const data = JSON.parse(read('public/data/research/shrinking-cities/enrolment.json'));
const {chicago, chicagoAfter, cpsEnrolment, composition} = data;

test('the numbers the opening states are the ones in the appendix records', () => {
  const schools = chicago.schools;
  assert.equal(schools.length, 47);
  const receivers = new Map(schools.flatMap((s) => s.to.map((t) => [t.name, t])));
  assert.equal(receivers.size, 48);
  assert.equal([...receivers.values()].filter((t) => t.use < 70).length, 37);
  assert.equal(schools.filter((s) => s.movedIn).length, 15);
  assert.deepEqual([receivers.get('Cather').use, receivers.get('Cather').level[0]], [30, 1]);
  assert.equal(schools.find((s) => s.name === 'Altgeld').use, 48);
  assert.deepEqual([chicago.fallCPS - chicago.otherCPS, chicago.may - chicago.fallCPS], [6598, 646]);
  // the two constants the shots count with
  const src = read('src/scripts/closures/opening.ts');
  assert.match(src, /const TOTALS = \[6598, 3464, 646\];/);
  assert.match(src, /const ENROLMENT = \[403461, 304687\];/);
});

test('afterwards: enrolment fell by a quarter and the maths gap of displaced pupils stayed', () => {
  const [first, last] = [cpsEnrolment.series[0], cpsEnrolment.series.at(-1)];
  assert.deepEqual([first, last], [[2012, 403461], [2026, 304687]]);
  assert.equal(((1 - last[1] / first[1]) * 100).toFixed(1), '24.5');
  assert.deepEqual(chicagoAfter.nweaMath.closed.map((v) => v[0]), [-0.12, -0.1, -0.05, -0.12, -0.11]);
  assert.ok(chicagoAfter.nweaMath.closed.at(-1)[1] > 0);
  assert.equal(chicagoAfter.nweaRead.closed[1][1], 0);
});

test('composition rows are percentages and the closed schools differ from the district as stated', () => {
  const row = Object.fromEntries(composition.rows.map(([k, ...v]) => [k, v]));
  assert.deepEqual(row.black, [88, 88, 39]);
  assert.ok(composition.rows.every(([, ...v]) => v.every((n) => n >= 0 && n <= 100)));
});

test('every figure placed by chapter title has its chapter', () => {
  const titles = new Set(cityStory.sections.map((s) => s.title.zh));
  const src = read('src/data/studies/city-measures.ts');
  const block = src.slice(src.indexOf('cityFigures'), src.indexOf('export const seatsChapter'));
  const keys = [...block.matchAll(/'([^']+)':'[a-z]+'/g)].map((m) => m[1]);
  assert.ok(keys.length >= 10);
  for (const k of keys) assert.ok(titles.has(k), k);
  assert.ok(titles.has(src.match(/seatsChapter='([^']+)'/)[1]));
});

test('the city layout gives each school one block of its own', () => {
  const meta = JSON.parse(read('public/closures/meta.json'));
  const cells = [...Object.values(meta.closed), ...Object.values(meta.receiving)].map(String);
  assert.equal(Object.keys(meta.closed).length, 47);
  assert.equal(Object.keys(meta.receiving).length, 48);
  assert.equal(new Set(cells).size, cells.length);
  for (const c of cells) assert.equal(meta.plan[c], undefined);
  for (const kind of Object.values(meta.plan)) assert.ok(meta.kinds.includes(kind), kind);
});
