// The direction pages' own instruments quote numbers from the studies: keep them in step.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('the pegboard’s balls add up to the study’s table of falls by score third', () => {
  const {balls} = JSON.parse(read('src/data/forms/pegboard.json'));
  const rows = read('public/data/research/necessity-and-chance/decades.csv').split(/\r?\n/).filter((r) => r.startsWith('main,'));
  ['low', 'middle', 'high'].forEach((name, third) => {
    const [, , decades, fell] = rows.find((r) => r.split(',')[1] === name).split(',');
    const mine = balls.filter((b) => b[3] === third);
    assert.equal(mine.length, Number(decades), name);
    assert.equal(((100 * mine.filter((b) => b[2] < 0).length) / mine.length).toFixed(1), Number(fell).toFixed(1), name);
  });
});

test('the silt specimen asks for the number of years the yearly table gives', () => {
  const {years} = JSON.parse(read('src/data/studies/yellow-river-silt-data.json'));
  const {river} = JSON.parse(read('src/data/forms/geography.json'));
  const mud = years.find((r) => r[0] === 1958)[2];
  let sum = 0, need = 0;
  for (const r of [...years].sort((a, b) => b[0] - a[0])) {
    sum += r[2];
    need += 1;
    if (sum >= mud) break;
  }
  assert.equal(river.need, need);
});

test('the copy stack offers as lost only what the first telling had and the newest has not', async () => {
  const {DETAILS, SHEETS} = await import('../src/data/forms/copies.ts');
  const lost = JSON.parse(read('src/components/field/CopyStack.astro').match(/const LOST = (\[[\d, ]*\]);/)[1]);
  assert.ok(lost.length > 0);
  for (const i of lost) {
    assert.ok(DETAILS[i].on.includes(0), DETAILS[i].label.zh);
    assert.ok(!DETAILS[i].on.includes(SHEETS.length - 1), DETAILS[i].label.zh);
  }
});
