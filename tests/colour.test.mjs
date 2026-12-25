import assert from "node:assert/strict";
import test from "node:test";
import { rgb } from "../src/scripts/gl.ts";

test("a colour reads the same however the build has written it", () => {
  assert.deepEqual(rgb("#000"), [0, 0, 0]);
  assert.deepEqual(rgb(" #fff"), [1, 1, 1]);
  assert.deepEqual(rgb("#aabbcc"), rgb("#abc"));
  assert.deepEqual(rgb("#00000080"), rgb("#0008"));
  assert.deepEqual(rgb("rgb(255 0 51 / 0.5)"), [1, 0, 0.2]);
});
