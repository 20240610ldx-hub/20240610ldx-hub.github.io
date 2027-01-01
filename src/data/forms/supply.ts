/**
 * Where things are on the study's relief (scripts/supply/*): water lanes, pipelines, ports, and the camera's keys for
 * the one long take of the opening. Places are [longitude, latitude]. Lanes and pipelines are drawn from public
 * descriptions of the routes and are schematic; no line here is a border.
 */
import { METRES, unworld, world, type Key } from "../../scripts/supply/camera";

export type LL = [number, number];

/** sailing lanes; the first point of each Gulf lane is the loading port */
export const LANES: Record<string, LL[]> = {
  tanura: [[50.25, 26.75], [51.2, 26.9], [52.9, 26.35], [54.3, 26.15], [55.6, 26.35], [56.15, 26.68], [56.55, 26.55], [56.8, 26.1], [57.2, 25.5], [58.4, 24.9], [60.5, 23.8], [64.5, 21.6]],
  kuwait: [[48.45, 29.05], [49.4, 28.4], [50.6, 27.6], [52.3, 26.6], [54.3, 26.2], [55.6, 26.38], [56.15, 26.7], [56.55, 26.57], [56.8, 26.12], [57.25, 25.5], [58.5, 24.9], [61, 23.4], [64.5, 21.0]],
  basra: [[48.85, 29.65], [49.7, 28.9], [50.9, 27.9], [52.4, 26.7], [54.3, 26.22], [55.6, 26.4], [56.16, 26.72], [56.57, 26.58], [56.83, 26.1], [57.3, 25.45], [58.6, 24.85], [61.2, 23.6], [64.5, 22.0]],
  laffan: [[51.75, 26.0], [52.5, 26.25], [53.6, 26.05], [54.6, 26.05], [55.6, 26.3], [56.14, 26.65], [56.53, 26.52], [56.78, 26.08], [57.15, 25.52], [58.3, 24.95], [60.5, 23.6], [64.5, 20.6]],
  jebel: [[55.0, 25.1], [55.2, 25.5], [55.45, 26.0], [55.8, 26.4], [56.2, 26.66], [56.52, 26.5], [56.75, 26.05], [57.1, 25.55], [58.2, 25.0], [60.5, 23.4], [64.5, 20.0]],
  abbas: [[56.25, 27.05], [56.45, 26.85], [56.62, 26.6], [56.85, 26.15], [57.3, 25.55], [58.6, 25.0], [61.5, 23.8], [64.5, 22.5]],
  // the outlets that do not pass the strait
  yanbu: [[37.95, 24.0], [37.9, 22.9], [38.6, 21.2], [39.9, 18.9], [41.4, 16.2], [42.6, 14.0], [43.33, 12.6], [44.6, 12.0], [47.5, 12.4], [52, 13.5], [58, 15], [64.5, 15.5]],
  yanbuNorth: [[37.95, 24.0], [36.9, 25.2], [35.3, 26.7], [34.2, 27.7], [33.45, 28.45], [32.9, 29.3], [32.57, 29.93], [32.55, 30.7], [32.35, 31.35], [31.2, 32.4], [30.2, 33.0]],
  fujairah: [[56.45, 25.2], [56.9, 25.1], [57.6, 24.8], [58.9, 24.0], [60.6, 22.6], [62.8, 20.8], [65.5, 19.4]],
  ceyhan: [[35.85, 36.75], [35.6, 36.2], [34.6, 35.4], [33.0, 34.25], [31.4, 33.8], [30.0, 33.6]],
};

export const PIPES: { id: string; path: LL[] }[] = [
  // Saudi East–West crude line, Abqaiq to Yanbu
  { id: "petroline", path: [[49.68, 25.93], [48.4, 25.45], [46.9, 25.05], [45.0, 24.7], [42.8, 24.45], [40.6, 24.3], [39.2, 24.2], [38.07, 24.08]] },
  // Abu Dhabi crude line, Habshan to Fujairah
  { id: "adcop", path: [[53.62, 23.85], [54.4, 24.15], [55.25, 24.55], [55.95, 24.95], [56.34, 25.15]] },
  // Iraq–Türkiye line, Kirkuk to Ceyhan
  { id: "itp", path: [[44.35, 35.47], [43.6, 36.4], [42.6, 37.1], [40.8, 37.15], [38.6, 37.25], [36.6, 37.05], [35.9, 36.92]] },
];

/** ports named on the relief; `out`: does not use the strait */
export const PORTS: { id: string; at: LL; zh: string; en: string; out?: boolean; portwatch?: string[] }[] = [
  { id: "laffan", at: [51.59, 25.91], zh: "拉斯拉凡", en: "Ras Laffan", portwatch: ["port1090"] },
  { id: "tanura", at: [50.12, 26.67], zh: "拉斯坦努拉", en: "Ras Tanura", portwatch: ["port1091", "port526"] },
  { id: "jubail", at: [49.66, 27.06], zh: "朱拜勒", en: "Jubail", portwatch: ["port24"] },
  { id: "basra", at: [48.82, 29.68], zh: "巴士拉", en: "Basra", portwatch: ["port2479", "port20", "port1341"] },
  { id: "kuwait", at: [48.15, 29.05], zh: "艾哈迈迪", en: "Al Ahmadi", portwatch: ["port743"] },
  { id: "ruwais", at: [52.71, 24.13], zh: "鲁韦斯", en: "Ruwais", portwatch: ["port512"] },
  { id: "jebel", at: [55.08, 25.0], zh: "杰贝阿里", en: "Jebel Ali", portwatch: ["port744"] },
  { id: "yanbu", at: [38.07, 23.95], zh: "延布", en: "Yanbu", out: true, portwatch: ["port570", "port1408"] },
  { id: "fujairah", at: [56.36, 25.2], zh: "富查伊拉", en: "Fujairah", out: true, portwatch: ["port362"] },
  { id: "ceyhan", at: [35.9, 36.88], zh: "杰伊汉", en: "Ceyhan", out: true },
];

/** water names, drawn lightly on the relief */
export const SEAS: { at: LL; zh: string; en: string; from?: number; to?: number }[] = [
  { at: [52.2, 27.35], zh: "波斯湾", en: "Persian Gulf", from: 2e5 },
  { at: [59.4, 24.35], zh: "阿曼湾", en: "Gulf of Oman", from: 2e5 },
  { at: [56.55, 26.95], zh: "霍尔木兹海峡", en: "Strait of Hormuz", from: 2e5, to: 9e5 },
  { at: [39.2, 19.6], zh: "红海", en: "Red Sea", from: 1.6e6 },
  { at: [43.6, 11.6], zh: "曼德海峡", en: "Bab el-Mandeb", from: 1.6e6 },
  { at: [60.5, 17.5], zh: "阿拉伯海", en: "Arabian Sea", from: 1.6e6 },
  { at: [33.2, 33.9], zh: "地中海", en: "Mediterranean", from: 1.6e6 },
];

/**
 * The long take. The first key holds behind the title; one more for each line. The close keys look across the
 * moored ship into a low sun in the west-south-west; then up through the cloud to the whole Gulf and beyond.
 */
/** the loading platform the close shot is built around, off Ras Tanura */
export const PLATFORM: LL = [50.186, 26.664];
/** a point near it, in metres east and south */
const P = (east: number, south: number): LL => {
  const [x, z] = world(PLATFORM);
  return unworld(x + east / METRES, z + south / METRES);
};

export const KEYS: { wide: Key[]; tall: Key[] } = {
  wide: [
    // low over the water off her bow, looking up into the sunset behind the refinery
    { at: P(138, -1), h: 15, dist: 100, pitch: 95.2, yaw: 105, fov: 40, off: [0, -0.13] },
    { at: P(40, -35), h: 12, dist: 430, pitch: 81, yaw: 137, fov: 38, off: [0.1, -0.08] },
    { at: P(1102, -689), h: 10, dist: 483, pitch: 82.86, yaw: 267, fov: 40, off: [0.2, -0.16], lead: 1.8 },
    { at: [53.5, 26.0], h: 0, dist: 1.18e6, pitch: 47, yaw: 188, fov: 34, off: [0.14, -0.02] },
    { at: [56.2, 26.3], h: 0, dist: 4.6e5, pitch: 55, yaw: 214, fov: 34, off: [0.18, -0.02] },
    { at: [47.0, 24.6], h: 0, dist: 3.0e6, pitch: 34, yaw: 180, fov: 34, off: [0.22, -0.02] },
    { at: [47.4, 25.6], h: 0, dist: 2.3e6, pitch: 52, yaw: 187, fov: 34, off: [0.14, -0.06] },
    { at: [55.4, 26.0], h: 0, dist: 7.0e5, pitch: 38, yaw: 188, fov: 34, off: [0.18, -0.02] },
    { at: [52.6, 25.6], h: 0, dist: 1.7e6, pitch: 22, yaw: 180, fov: 34, off: [0.1, 0] },
  ],
  tall: [
    { at: P(214.9, -40.5), h: 66.9, dist: 95, pitch: 78.5, yaw: 85.7, fov: 52, off: [0.09, -0.09] },
    { at: P(36, -56), h: 12, dist: 520, pitch: 74.6, yaw: 134, fov: 54, off: [0.05, -0.09] },
    { at: P(1102, -689), h: 10, dist: 620, pitch: 81, yaw: 252, fov: 56, off: [0.08, -0.06], lead: 1.8 },
    { at: [53.3, 26.3], h: 0, dist: 1.5e6, pitch: 36, yaw: 224, fov: 40, off: [0, -0.2] },
    { at: [56.2, 26.3], h: 0, dist: 7.0e5, pitch: 50, yaw: 228, fov: 40, off: [0, -0.18] },
    { at: [46.5, 25.5], h: 0, dist: 5.0e6, pitch: 24, yaw: 218, fov: 40, off: [0, -0.18] },
    { at: [47.6, 26.0], h: 0, dist: 4.1e6, pitch: 46, yaw: 222, fov: 40, off: [0, -0.18] },
    { at: [55.5, 26.0], h: 0, dist: 1.05e6, pitch: 32, yaw: 220, fov: 40, off: [0, -0.18] },
    { at: [52.4, 25.8], h: 0, dist: 2.4e6, pitch: 15, yaw: 222, fov: 40, off: [0, -0.1] },
  ],
};

/** the days played: the first pair loops behind the title, then one pair for each line */
export const DAYS: [string, string][] = [
  ["2025-03-01", "2025-09-30"],
  ["2025-01-01", "2025-03-31"],
  ["2025-04-01", "2025-06-30"],
  ["2025-07-01", "2025-12-31"],
  ["2026-02-20", "2026-03-10"],
  ["2026-04-01", "2026-07-22"],
  ["2026-04-01", "2026-07-22"],
  ["2026-07-01", "2026-09-30"],
  ["2026-09-30", "2026-09-30"],
];

/**
 * A key the camera passes through between one line and the next. Leaving the berth it draws back until the moored
 * ship and the line putting out to sea are in one frame. On the long climb it orbits as it rises: from behind
 * the line of ships round to face the sunset over the coast they came from, then on to look north over the whole Gulf.
 */
export const VIA: { wide: Record<number, Key>; tall: Record<number, Key> } = {
  wide: { 1: { at: P(297, -185), h: 10, dist: 950, pitch: 80, yaw: 217, fov: 38, off: [0, -0.08] }, 2: { at: [50.15, 26.66], h: 0, dist: 2.6e4, pitch: 76, yaw: 80, fov: 50, off: [0.06, -0.05] } },
  tall: { 1: { at: P(466, -291), h: 10, dist: 1100, pitch: 80, yaw: 244, fov: 50, off: [0, -0.08] }, 2: { at: [50.15, 26.66], h: 0, dist: 3.4e4, pitch: 74, yaw: 68, fov: 60, off: [0, -0.14] } },
};

/** how much of the scroll each line takes, in screens: the long pull up and away gets the most */
export const LENS = [1.25, 1.35, 2.1, 1.45, 1.45, 1.5, 1.4, 1.8];

/** marks on the timeline */
export const MARKS: { day: string; zh: string; en: string }[] = [
  { day: "2026-02-28", zh: "开战", en: "War" },
  { day: "2026-04-07", zh: "停火", en: "Ceasefire" },
  { day: "2026-04-13", zh: "美方封锁", en: "US blockade" },
  { day: "2026-06-17", zh: "备忘录", en: "MoU" },
  { day: "2026-07-08", zh: "停火破裂", en: "Truce ends" },
  { day: "2026-07-20", zh: "胡塞封锁沙特", en: "Houthi embargo" },
];
