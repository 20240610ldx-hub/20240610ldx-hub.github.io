/** Validate the public contract after rendering, not just the source types. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
const root = process.argv[2] || 'dist';
const text = path => readFileSync(join(root, path),'utf8');
const {studies,categories} = JSON.parse(text('data/research/records.json'));
assert.equal(new Set(studies.map(s=>s.slug)).size,studies.length);
for (const locale of ['zh','en']) {
  const page = url => text(`${locale==='en'?'en/':''}${url}/index.html`);
  const index = page('research/archive');
  for (const s of studies) {
    const k = s.slug;
    assert.ok(index.includes(`id="${k}"`),k);
    assert.ok(page(`research/${k}`).includes(`data-record="${k}"`),k);
    const claims=Object.entries(s.evidence);
    assert.ok(claims.length>=2,k);
    for (const [kind] of claims) assert.ok(Object.hasOwn(categories,kind),kind);
    for (const field of [s.title,s.source,s.method,s.limits,...Object.values(s.evidence)]) assert.ok(field[locale]?.trim(), k);
    for (const path of s.links) assert.ok(page(path.slice(1)).includes('<h1'),path);
  }
}
console.log(`${studies.length} bilingual records, their evidence and all linked editions verified.`);
