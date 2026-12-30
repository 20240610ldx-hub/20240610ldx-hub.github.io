/**
 * Structured specification for the Claude Code-style interactive source workbench
 * ("源码与改稿") on /ascii and /en/ascii. Pure data — safe to import from Node tests.
 */

export type FileId = "glyphs" | "machine" | "decide" | "redone";
export type StageMode = "machine" | "landscape";
export type CameraId = "cloud" | "peak" | "boat" | "bank" | "full";
export type HunkId = "shape-match" | "clip" | "cloud" | "hill" | "sail" | "bank";

export interface BiText {
  zh: string;
  en: string;
}

export interface BenchPreset {
  id: string;
  target: "ramp" | "shapes" | "cloudChars";
  label: BiText;
  value: string;
}

export interface BenchFileMeta {
  id: FileId;
  name: BiText;
  shortName: BiText;
  path: string;
  ext: "ts" | "js";
  status: "A" | "M";
  added: number;
  removed: number;
  stageMode: StageMode;
  defaultCamera?: CameraId;
  anchorId: string;
  summary: BiText;
  children?: { hunkId: HunkId; label: BiText; camera: CameraId }[];
}

export interface BenchHunkMeta {
  id: HunkId;
  fileId: FileId;
  title: BiText;
  note: BiText;
  undoLabel: BiText;
  redoLabel: BiText;
  camera?: CameraId;
  lineStart: number;
  lineEnd: number;
  added: number;
  removed: number;
}

export interface CameraSpec {
  id: CameraId;
  label: BiText;
  /** Center in shanhai logical units (960 × 1212) */
  x: number;
  y: number;
  /** Zoom factor relative to 340px canvas width */
  zoom: number;
  /** Optional cell crop [c0, r0, c1, r1] for fast live terrain rebuild while dragging */
  crop: [number, number, number, number] | null;
}

export const BENCH_CAMERAS: CameraSpec[] = [
  { id: "cloud", label: { zh: "云与题字", en: "Clouds" }, x: 430, y: 120, zoom: 0.72, crop: [0, 0, 191, 66] },
  { id: "peak", label: { zh: "主峰受光", en: "Main peak" }, x: 650, y: 490, zoom: 0.92, crop: [60, 32, 186, 128] },
  { id: "boat", label: { zh: "河湾水船", en: "Boat & river" }, x: 400, y: 785, zoom: 1.15, crop: [30, 86, 132, 168] },
  { id: "bank", label: { zh: "近岸牧牛", en: "Bank & ox" }, x: 310, y: 950, zoom: 0.85, crop: [0, 114, 156, 201] },
  { id: "full", label: { zh: "全卷", en: "Full scroll" }, x: 480, y: 606, zoom: 0.35, crop: null },
];

export const BENCH_FILES: BenchFileMeta[] = [
  {
    id: "glyphs",
    name: { zh: "glyphs.ts", en: "glyphs.ts" },
    shortName: { zh: "glyphs.ts", en: "glyphs.ts" },
    path: "src/scripts/ascii",
    ext: "ts",
    status: "A",
    added: 81,
    removed: 0,
    stageMode: "machine",
    anchorId: "code-glyphs",
    summary: {
      zh: "字符机的选字引擎：把每个字在真实字体里测成 2×3 六个格子的墨量，再挑轮廓最像的字。",
      en: "The machine's chooser: every glyph is measured in the real font across 2×3 sixths, then matched by stroke shape.",
    },
  },
  {
    id: "machine",
    name: { zh: "machine.ts", en: "machine.ts" },
    shortName: { zh: "machine.ts", en: "machine.ts" },
    path: "src/scripts/ascii",
    ext: "ts",
    status: "M",
    added: 18,
    removed: 6,
    stageMode: "machine",
    anchorId: "code-machine",
    summary: {
      zh: "反差与字号管线：切掉最暗与最亮的 1.5% 再拉伸，避免照片转字符后发灰。",
      en: "Contrast and cell fill pipeline: cuts the darkest and lightest 1.5% before stretching so photos stay crisp.",
    },
  },
  {
    id: "decide",
    name: { zh: "shanhai.js · decide()", en: "shanhai.js · decide()" },
    shortName: { zh: "decide()", en: "decide()" },
    path: "src/scripts/ascii",
    ext: "js",
    status: "A",
    added: 92,
    removed: 0,
    stageMode: "landscape",
    defaultCamera: "peak",
    anchorId: "code-decide",
    summary: {
      zh: "山水的核心判据：每格算出落字机会，再与固定骰子 noise(x, y) 对比。",
      en: "The core rule of the landscape: each cell computes its chance and throws a fixed die, noise(x, y).",
    },
  },
  {
    id: "redone",
    name: { zh: "shanhai.js · 改过的四处", en: "shanhai.js · 4 revisions" },
    shortName: { zh: "改过的四处", en: "4 revisions" },
    path: "src/scripts/ascii",
    ext: "js",
    status: "M",
    added: 34,
    removed: 28,
    stageMode: "landscape",
    defaultCamera: "cloud",
    anchorId: "code-redone",
    summary: {
      zh: "四处试错后定稿的 diff：点任一处都能把代码退回第一稿，看画面怎么坏掉又怎么救回来。",
      en: "Four diffs that stayed after revision. Revert any hunk to its first draft and watch the picture change.",
    },
    children: [
      { hunkId: "cloud", label: { zh: "云", en: "Clouds" }, camera: "cloud" },
      { hunkId: "hill", label: { zh: "山体受光", en: "Hills" }, camera: "peak" },
      { hunkId: "sail", label: { zh: "帆与牛", en: "Sail & ox" }, camera: "boat" },
      { hunkId: "bank", label: { zh: "近岸浓墨", en: "Near bank" }, camera: "bank" },
    ],
  },
];

export const BENCH_HUNKS: BenchHunkMeta[] = [
  {
    id: "shape-match",
    fileId: "glyphs",
    title: { zh: "只看明暗 → 改看六宫格形状", en: "Brightness ramp → 2×3 shape match" },
    note: {
      zh: "平缓的灰阶仍走明暗表；一旦一格里出现明暗落差，就遍历字库挑六维距离最短的字。",
      en: "Flat cells stay on the ramp; wherever an edge crosses a cell, search the glyph set for the nearest 6-part shape.",
    },
    undoLabel: { zh: "退回：只看明暗", en: "Revert: tone only" },
    redoLabel: { zh: "恢复：形状匹配", en: "Apply: shape match" },
    lineStart: 54,
    lineEnd: 68,
    added: 8,
    removed: 2,
  },
  {
    id: "clip",
    fileId: "machine",
    title: { zh: "直接映射 0..1 → 裁掉两端 1.5%", en: "Raw 0..1 → 1.5% percentile cut" },
    note: {
      zh: "日常照片极少同时出现纯黑和纯白，直接映射整幅发灰。先切两端极端值再拉开，主体立刻跳出来。",
      en: "Photographs rarely hit pure black and white. Cutting the outer 1.5% tails wakes up the contrast.",
    },
    undoLabel: { zh: "退回：不裁两端", en: "Revert: raw 0..1" },
    redoLabel: { zh: "恢复：分位数裁切", en: "Apply: clip tails" },
    lineStart: 46,
    lineEnd: 56,
    added: 5,
    removed: 2,
  },
  {
    id: "cloud",
    fileId: "redone",
    title: { zh: "云 · cloudMarks()", en: "Clouds · cloudMarks()" },
    note: {
      zh: "第一稿用斜杠排，看着像下雨。换成横着的 - 和 ~，云才平下来。",
      en: "The first draft used slashes, and it looked like rain. Level strokes, - and ~, let the clouds lie flat.",
    },
    undoLabel: { zh: "退回初稿", en: "Revert draft" },
    redoLabel: { zh: "恢复定稿", en: "Apply final" },
    camera: "cloud",
    lineStart: 229,
    lineEnd: 241,
    added: 5,
    removed: 3,
  },
  {
    id: "hill",
    fileId: "redone",
    title: { zh: "山 · shadeSide & rim", en: "Hills · shadeSide & rim" },
    note: {
      zh: "原来拿 H 和 # 把山填满，哪里都一样重。改成左边亮、右边暗，山才立起来。",
      en: "They had been packed with H and #, as heavy everywhere. With the left side lit and the right in shade they stand up.",
    },
    undoLabel: { zh: "退回初稿", en: "Revert draft" },
    redoLabel: { zh: "恢复定稿", en: "Apply final" },
    camera: "peak",
    lineStart: 604,
    lineEnd: 626,
    added: 8,
    removed: 4,
  },
  {
    id: "sail",
    fileId: "redone",
    title: { zh: "帆与牛 · 手打字符阵列", en: "Sail & ox · hand-typed sprites" },
    note: {
      zh: "方帆像一扇门。两边改成斜杠鼓出去，才像吃着风。下面每一行都能直接改，河上的船实时跟着变。",
      en: "A square sail looked like a door. Slashes at both sides swell it out, and it has wind in it. Edit any line below.",
    },
    undoLabel: { zh: "退回方帆", en: "Revert square" },
    redoLabel: { zh: "恢复鼓帆", en: "Apply curved" },
    camera: "boat",
    lineStart: 716,
    lineEnd: 730,
    added: 12,
    removed: 12,
  },
  {
    id: "bank",
    fileId: "redone",
    title: { zh: "近岸 · PART.black", en: "Near bank · PART.black" },
    note: {
      zh: "也试过把涂黑的格子全换成 #。匀是匀了，压不住，最后又换了回来。",
      en: "The filled cells were once all changed to #. It was even, and had no weight, so they were changed back.",
    },
    undoLabel: { zh: "退回全 #", en: "Revert all #" },
    redoLabel: { zh: "恢复浓墨 █", en: "Apply solid █" },
    camera: "bank",
    lineStart: 628,
    lineEnd: 636,
    added: 4,
    removed: 2,
  },
];

export const BENCH_PRESETS: BenchPreset[] = [
  { id: "ramp-default", target: "ramp", label: { zh: "默认", en: "Default" }, value: " .:-=+*#%@" },
  { id: "ramp-blocks", target: "ramp", label: { zh: "方块 ░▒▓█", en: "Blocks" }, value: " ░▒▓█" },
  { id: "ramp-min", target: "ramp", label: { zh: "极简 .:+", en: "Minimal" }, value: " .:+*#" },
  {
    id: "shapes-default",
    target: "shapes",
    label: { zh: "默认 58 字", en: "Default 58" },
    value: " .,:;'`\"^~-_=+*<>/\\|()[]{}lcvxoszjtfrLJTYVXAHNMWZ7#%&@$",
  },
  { id: "shapes-sketch", target: "shapes", label: { zh: "钢笔速写", en: "Pen sketch" }, value: " .,:;-_/\\|()" },
  { id: "shapes-blocks", target: "shapes", label: { zh: "纯方块", en: "Blocks" }, value: " ░▒▓█▄▀▌▐" },
  { id: "shapes-caps", target: "shapes", label: { zh: "大写字母", en: "Capitals" }, value: " .ILTVYAXHMWO" },
  { id: "cloud-default", target: "cloudChars", label: { zh: "平笔", en: "Flat" }, value: ".-~_:" },
  { id: "cloud-mist", target: "cloudChars", label: { zh: "雾点", en: "Mist" }, value: " .,:;" },
  { id: "cloud-heavy", target: "cloudChars", label: { zh: "重云", en: "Heavy" }, value: ":-=~#" },
];

export const DEFAULT_RAMP = " .:-=+*#%@";
export const DEFAULT_SHAPES = " .,:;'`\"^~-_=+*<>/\\|()[]{}lcvxoszjtfrLJTYVXAHNMWZ7#%&@$";
export const DEFAULT_CLOUD_CHARS = ".-~_:";
