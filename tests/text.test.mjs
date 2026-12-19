import { test } from "node:test";
import assert from "node:assert/strict";
import { phrases } from "../src/lib/text.ts";

test("phrases end at Chinese punctuation and keep it", () => {
  assert.deepEqual(phrases("采集信号、核验来源、形成判断——并回到出处。"), ["采集信号、", "核验来源、", "形成判断——", "并回到出处。"]);
});

test("a long phrase may also break before an opening quote", () => {
  assert.deepEqual(phrases("一个采购情报系统，怎样学会区分“没有”和“没采到”"), ["一个采购情报系统，", "怎样学会区分", "“没有”和“没采到”"]);
});

test("quotes joined by 和 / 与 stay together, and a leading quote does not split", () => {
  assert.deepEqual(phrases("“没有”与“没采到”"), ["“没有”与“没采到”"]);
});

test("text without punctuation passes through whole", () => {
  assert.deepEqual(phrases("思维蒸馏工厂"), ["思维蒸馏工厂"]);
});
