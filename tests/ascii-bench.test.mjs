import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const glyphsSrc = readFileSync(join(root, "src/scripts/ascii/glyphs.ts"), "utf8");
const benchFilesSrc = readFileSync(join(root, "src/scripts/ascii/bench-files.ts"), "utf8");
const shanhaiSrc = readFileSync(join(root, "src/scripts/ascii/shanhai.js"), "utf8");
const skySrc = readFileSync(join(root, "src/scripts/ascii/sky.ts"), "utf8");

test("glyphs.ts guards empty inputs and exposes flatSpan threshold", () => {
  assert.match(glyphsSrc, /const safeChars = chars\.length \? chars : " "/);
  assert.match(glyphsSrc, /const safeRamp = ramp\.length \? ramp : " "/);
  assert.match(glyphsSrc, /chooser\(shapes: Shape\[], ramp = RAMP, flatSpan = 1\.5\)/);
  assert.match(glyphsSrc, /if \(hi - lo < flatSpan \/ \(LEVELS - 1\)\)/);
});

test("chooser tone-only bypasses shape matching when flatSpan is high", () => {
  const LEVELS = 6;
  const makeChooser = (shapes, ramp = " .:-=+*#%@", flatSpan = 1.5) => {
    const safeRamp = ramp.length ? ramp : " ";
    const tone = (v) => {
      let m = 0;
      for (let i = 0; i < 6; i++) m += v[i] / 6;
      return safeRamp[Math.round(Math.max(0, Math.min(1, m)) * (safeRamp.length - 1))];
    };
    const shape = (v) => {
      const lo = Math.min(...v), hi = Math.max(...v);
      if (hi - lo < flatSpan / (LEVELS - 1)) return tone(v);
      let best = Infinity, c = "";
      for (const s of shapes) {
        const e = s.v.reduce((sum, x, i) => sum + (x - v[i]) ** 2, 0);
        if (e < best) [best, c] = [e, s.c];
      }
      return c || tone(v);
    };
    return { tone, shape };
  };
  const edge = [0, 1, 0, 1, 0, 1];
  const shapes = [{ c: "|", v: [0, 1, 0, 1, 0, 1] }, { c: "_", v: [0, 0, 0, 0, 1, 1] }];
  const withShape = makeChooser(shapes, " .#", 1.5);
  const toneOnly = makeChooser(shapes, " .#", 99);
  assert.equal(withShape.shape(edge), "|");
  assert.equal(toneOnly.shape(edge), ".");
  assert.equal(makeChooser(shapes, "", 99).shape(edge), " ");
});

test("shanhai.js preserves baked CHARS indices 0..14 and uses safe charSlot()", () => {
  const m = shanhaiSrc.match(/export const CHARS = \[([^\]]+)\]/);
  assert.ok(m, "CHARS array must exist");
  const expectedPrefix = ["█", "▪", "#", "+", "|", "/", "\\\\", "-", "~", "_", ":", ";", ".", ",", "'"];
  const items = [...m[1].matchAll(/'([^']*)'|"([^"]*)"/g)].map((x) => x[1] ?? x[2]);
  assert.ok(items.length >= 15, "CHARS must keep all 15 baked slots");
  expectedPrefix.forEach((tok, idx) => {
    assert.equal(items[idx], tok, `CHARS[${idx}] must stay ${tok} for shanhai.gz compatibility`);
  });
  assert.match(shanhaiSrc, /function charSlot\(c\)/);
  assert.match(shanhaiSrc, /charSlot\(n\.char\)/);
});

test("bench-files.ts defines all 4 files, 6 hunks, presets, and bilingual labels", () => {
  for (const id of ["\"glyphs\"", "\"machine\"", "\"decide\"", "\"redone\""]) {
    assert.ok(benchFilesSrc.includes(`id: ${id}`), `missing file ${id}`);
  }
  for (const id of ["\"shape-match\"", "\"clip\"", "\"cloud\"", "\"hill\"", "\"sail\"", "\"bank\""]) {
    assert.ok(benchFilesSrc.includes(`id: ${id}`), `missing hunk ${id}`);
  }
  for (const cam of ["\"cloud\"", "\"peak\"", "\"boat\"", "\"bank\"", "\"full\""]) {
    assert.ok(benchFilesSrc.includes(`id: ${cam}`), `missing camera ${cam}`);
  }
  assert.ok(benchFilesSrc.includes("BENCH_PRESETS"));
  const zhCount = (benchFilesSrc.match(/\bzh:\s*"/g) || []).length;
  const enCount = (benchFilesSrc.match(/\ben:\s*"/g) || []).length;
  assert.equal(zhCount, enCount, "every bilingual entry must have both zh and en");
  assert.ok(zhCount >= 35, `expected rich bilingual entries, got ${zhCount}`);
});

test("sky.ts exports 24 solar terms, pentads, and continuous Wuhan sky helpers", () => {
  for (const name of ["solarTermAt", "wuhanMinutesNow", "formatClock", "skyAtWuhanMinutes"]) {
    assert.match(skySrc, new RegExp(`export function ${name}\\b`), `sky.ts must export ${name}`);
  }
  const RAD = Math.PI / 180;
  const DAY = 86400000;
  const termsZh = [
    "立春", "雨水", "惊蛰", "春分", "清明", "谷雨",
    "立夏", "小满", "芒种", "夏至", "小暑", "大暑",
    "立秋", "处暑", "白露", "秋分", "寒露", "霜降",
    "立冬", "小雪", "大雪", "冬至", "小寒", "大寒",
  ];
  const termAt = (ms) => {
    const n = (ms - 946728000000) / DAY;
    const anomaly = (357.528 + 0.9856003 * n) * RAD;
    const lon = (((280.46 + 0.9856474 * n + 1.915 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly)) % 360) + 360) % 360;
    const shifted = (((lon - 315) % 360) + 360) % 360;
    const index = Math.floor(shifted / 15) % 24;
    const pentad = Math.min(2, Math.floor((shifted % 15) / 5));
    return { index, zh: termsZh[index], pentad };
  };
  assert.equal(termAt(Date.parse("2026-12-23T00:00:00Z")).zh, "冬至");
  const dec30 = termAt(Date.parse("2026-12-30T12:00:00Z"));
  assert.equal(dec30.zh, "冬至");
  assert.equal(dec30.pentad, 1);
  assert.equal(termAt(Date.parse("2026-06-22T12:00:00Z")).zh, "夏至");
  assert.equal(termAt(Date.parse("2026-02-05T00:00:00Z")).zh, "立春");
  const seen = new Set();
  const start = Date.parse("2026-01-01T00:00:00Z");
  for (let d = 0; d < 365; d++) seen.add(termAt(start + d * DAY).zh);
  assert.equal(seen.size, 24, "must cover all 24 solar terms in a year");
});

test("bench-sources.ts and SOURCE_MODULES cover all 14 runtime ascii files", () => {
  const benchSourcesSrc = readFileSync(join(root, "src/scripts/ascii/bench-sources.ts"), "utf8");
  const expectedFiles = [
    "glyphs.ts",
    "machine.ts",
    "shanhai.js",
    "sky.ts",
    "leaves.ts",
    "glass.ts",
    "made.ts",
    "lesson.ts",
    "screen.ts",
    "also-dorm.ts",
    "page.ts",
    "words.ts",
    "sixteen.ts",
    "tones.ts",
  ];
  for (const file of expectedFiles) {
    assert.ok(benchSourcesSrc.includes(`./${file}?raw`), `bench-sources.ts must import ./${file}?raw`);
    assert.ok(benchFilesSrc.includes(`filename: "${file}"`), `SOURCE_MODULES must list ${file}`);
  }
});

test("SiteHeader.astro isolates .fold-track and .gap so wordmark always expands cleanly", () => {
  const headerAstro = readFileSync(join(root, "src/components/SiteHeader.astro"), "utf8");
  const headerTs = readFileSync(join(root, "src/scripts/header-theme.ts"), "utf8");
  assert.match(headerAstro, /class="fold-track"/);
  assert.match(headerAstro, /flex:\s*0\s+0\s+auto;/);
  assert.match(headerAstro, /--wm-track:\s*0\.14em;/);
  assert.match(headerTs, /querySelector<HTMLElement>\("\.fold-track"\)/);
  assert.match(headerTs, /getBoundingClientRect\(\)\.width/);
});
