import test from "node:test";
import assert from "node:assert/strict";

// Mirror depthOf logic from src/scripts/back-nav.ts to guard hierarchy monotonicity.
const stripEn = (p) => {
  const c = p.replace(/\/$/, "") || "/";
  if (c === "/en") return "/";
  return c.startsWith("/en/") ? c.slice(3) : c;
};
const depthOf = (basePath) => {
  const p = stripEn(basePath);
  if (p === "/") return 0;
  if (["/work", "/writing", "/research", "/about", "/search"].includes(p)) return 1;
  if (p === "/research/international" || p === "/research/archive" || p === "/ascii" || p.startsWith("/work/stage/") || p.startsWith("/research/field/")) return 2;
  if (/^\/research\/[^/]+\/(analysis|explore|download)$/.test(p)) return 4;
  if (/^\/(work|writing|research)\/[^/]+$/.test(p)) return 3;
  return 1;
};

test("back-nav hierarchy is strictly ordered so backing up never loops", () => {
  assert.equal(depthOf("/"), 0);
  assert.equal(depthOf("/en/"), 0);
  assert.equal(depthOf("/research"), 1);
  assert.equal(depthOf("/en/research/international/"), 2);
  assert.equal(depthOf("/research/archive"), 2);
  assert.equal(depthOf("/search"), 1);
  assert.equal(depthOf("/research/field/population"), 2);
  assert.equal(depthOf("/work/stage/verify"), 2);
  assert.equal(depthOf("/research/dormitory-life"), 3);
  assert.equal(depthOf("/work/novalab"), 3);
  assert.equal(depthOf("/writing/mind-distill-factory-retrospective"), 3);
  assert.equal(depthOf("/research/dormitory-life/explore"), 4);
  // Regression guard: study (3) -> field (2) must NOT be adopted as referrer
  assert.ok(depthOf("/research/dormitory-life") >= depthOf("/research/field/population"));
  // Valid upward referrers: home/research/search/field -> study
  assert.ok(depthOf("/") < depthOf("/research/dormitory-life"));
  assert.ok(depthOf("/research") < depthOf("/research/dormitory-life"));
  assert.ok(depthOf("/search") < depthOf("/research/dormitory-life"));
  assert.ok(depthOf("/research/field/population") < depthOf("/research/dormitory-life"));
});
