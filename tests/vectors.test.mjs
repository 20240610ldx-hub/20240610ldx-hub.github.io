import { test } from "node:test";
import assert from "node:assert/strict";
import { terms, tfidf, cosine, neighbours, sharedTerms } from "../src/lib/vectors.ts";

test("Chinese runs become segmented words without cross-boundary fragments", () => {
  assert.deepEqual(terms("情报的核验"), ["情报", "核验"]);
  assert.ok(!terms("我们的系统").includes("的系"));
  assert.ok(!terms("七条原则与笔记本和一张表").includes("条原"));
  assert.ok(!terms("七条原则与笔记本和一张表").includes("记本"));
  assert.ok(!terms("七条原则与笔记本和一张表").includes("张表"));
  assert.ok(terms("七条原则与笔记本").includes("原则"));
});

test("English words are lower-cased, stop words dropped, plurals folded", () => {
  assert.deepEqual(terms("The Skills of a process"), ["skill", "process"]);
});

test("mixed text keeps Latin product names", () => {
  assert.ok(terms("用 Codex 编排 Agent").includes("codex"));
});

test("vectors are unit length and self-similar", () => {
  const vs = tfidf(["情报 采集 核验", "排版 字体 网格", "情报 核验 溯源"]);
  for (const v of vs) assert.ok(Math.abs(cosine(v, v) - 1) < 1e-9);
});

test("neighbours rank the closer text first and skip unrelated ones", () => {
  const vs = tfidf(["采购情报 漏报 召回 日报", "排版 字号 网格 字体", "采购情报 召回 判定 日报", "字体 回退 行高"]);
  const nb = neighbours(vs, 3);
  assert.equal(nb[0][0].index, 2);
  assert.ok(nb[0].every((n) => n.index !== 1 && n.index !== 3));
  assert.ok(sharedTerms(vs[0], vs[2], 5).includes("召回"));
});
