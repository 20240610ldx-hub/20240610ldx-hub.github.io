/**
 * Build-time raw source registry for all 14 runtime files of《字山水》.
 * Imported lazily by bench.ts so initial page load stays light, and by CodeBench.astro
 * frontmatter at build time for exact line counts.
 */
import glyphs from "./glyphs.ts?raw";
import machine from "./machine.ts?raw";
import shanhai from "./shanhai.js?raw";
import sky from "./sky.ts?raw";
import leaves from "./leaves.ts?raw";
import glass from "./glass.ts?raw";
import made from "./made.ts?raw";
import lesson from "./lesson.ts?raw";
import screen from "./screen.ts?raw";
import alsoDorm from "./also-dorm.ts?raw";
import page from "./page.ts?raw";
import words from "./words.ts?raw";
import sixteen from "./sixteen.ts?raw";
import tones from "./tones.ts?raw";
import type { SourceModuleId } from "./bench-files";

export const RAW_SOURCES: Record<SourceModuleId, string> = {
  glyphs,
  machine,
  shanhai,
  sky,
  leaves,
  glass,
  made,
  lesson,
  screen,
  "also-dorm": alsoDorm,
  page,
  words,
  sixteen,
  tones,
};
