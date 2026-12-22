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

test("a figure stays on the line with its unit or measure word", async () => {
  const { glue } = await import("../src/lib/text.ts");
  assert.equal(glue("弱 0.42 到 0.69 K，"), "弱 0.42\u00a0到 0.69\u00a0K，");
  assert.equal(glue("30 m grid, 103 座城市"), "30\u00a0m grid, 103\u00a0座城市");
  assert.equal(glue("Landsat 8 and 9"), "Landsat 8 and 9");
  assert.equal(glue("0.5 means"), "0.5 means");
});

test("glueHtml leaves tags and attributes alone", async () => {
  const { glueHtml } = await import("../src/lib/text.ts");
  assert.equal(glueHtml('<a href="/x 2 年">2 年</a> 30 m'), '<a href="/x 2 年">2\u00a0年</a> 30\u00a0m');
});
