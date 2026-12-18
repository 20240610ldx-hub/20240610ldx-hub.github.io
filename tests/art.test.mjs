import { test } from "node:test";
import assert from "node:assert/strict";
import { artFor, heightFor, VARIANTS, W } from "../src/lib/art.ts";

const STAGES = ["collect", "verify", "judge", "present"];
const RATIOS = ["1/1", "4/3", "3/2", "16/9", "2/1"];
const SLUGS = ["mind-distill-factory", "procurement-intelligence", "novalab", "claimmap", "stellarview", "opinion-collection", "a", "zz-top"];

test("same stage + slug always draws the same picture", () => {
  for (const s of STAGES) assert.deepEqual(artFor(s, "novalab"), artFor(s, "novalab"));
});

test("different slugs vary within a stage", () => {
  for (const s of STAGES) {
    const pics = new Set(SLUGS.map((slug) => JSON.stringify(artFor(s, slug).shapes)));
    assert.equal(pics.size, SLUGS.length, `${s} repeats a picture`);
  }
});

test("every circle stays inside the frame at every ratio", () => {
  for (const s of STAGES)
    for (const ratio of RATIOS)
      for (const slug of SLUGS)
      for (const v of [undefined, 0, 1, 2]) {
        const H = heightFor(ratio);
        for (const sh of artFor(s, slug, ratio, v).shapes) {
          if (sh.kind !== "circle") continue;
          assert.ok(sh.cx - sh.r >= 0 && sh.cx + sh.r <= W, `${s}/${slug}/${ratio}/v${v} circle leaves x`);
          assert.ok(sh.cy - sh.r >= 0 && sh.cy + sh.r <= H, `${s}/${slug}/${ratio}/v${v} circle leaves y`);
        }
      }
});

test("each motif has a field, a bilingual label and at least two shapes", () => {
  for (const s of STAGES) {
    const a = artFor(s, "x");
    assert.match(a.field, /^#[0-9a-f]{6}$/);
    assert.ok(a.label.zh && a.label.en);
    assert.ok(a.shapes.length >= 2);
  }
});

test("pinned variants differ structurally within a stage", () => {
  for (const s of ["collect", "verify"]) {
    const kinds = new Set([0, 1, 2].map((v) => artFor(s, "same-seed", "4/3", v).shapes.map((x) => x.kind).join()));
    assert.ok(kinds.size >= 2, `${s} variants share a structure`);
  }
  assert.deepEqual(artFor("judge", "x", "1/1", VARIANTS.judge), artFor("judge", "x", "1/1", 0), "variant wraps around");
});
