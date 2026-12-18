// node --test tests/   (Node 24 strips TypeScript types natively)
import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveHeaderTheme as resolve } from "../src/scripts/header-theme.ts";

const H = 84;
const line = H / 2;
const band = (theme, top, bottom, fullBleed = true) => ({ theme, top, bottom, fullBleed });

test("no themed block underneath -> ivory page", () => {
  assert.equal(resolve([], H, "ivory"), "ivory");
});
test("flips only once the midline is clearly inside the new band", () => {
  assert.equal(resolve([band("slate", line + 1, 900)], H, "ivory"), "ivory");
  assert.equal(resolve([band("slate", line - 3, 900)], H, "ivory"), "ivory");
  assert.equal(resolve([band("slate", line - 10, 900)], H, "ivory"), "slate");
});
test("leaving a band uses the same hysteresis", () => {
  assert.equal(resolve([band("slate", -500, line + 3)], H, "slate"), "slate");
  assert.equal(resolve([band("slate", -500, line - 10)], H, "slate"), "ivory");
});
test("a dark card inside an ivory section never flips the header", () => {
  assert.equal(resolve([band("slate", -100, 400, false)], H, "ivory"), "ivory");
});
test("nested full-bleed bands: innermost wins", () => {
  assert.equal(resolve([band("ivory", -900, 900), band("slate", -50, 300)], H, "ivory"), "slate");
});
