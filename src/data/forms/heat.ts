/**
 * The opening of the urban-agriculture study: one imagined city and its fields (tools/heat),
 * measured from above and then changed. Each step holds a line of text and a state of the ground;
 * the numbers in the lines and on the labels are the study's (data/research.ts, data/analysis/upa.ts).
 */
import type { View } from "../../scripts/heatfield";
import type { L as Text } from "../research";

/** where the camera and the ground are at the end of a step; what is left out stays at 0 */
export type HeatKey = Pick<View, "eye" | "at"> & Partial<View>;
export interface HeatStep {
  text: Text;
  /** screens of scroll the step takes */
  len: number;
  key: HeatKey;
}
export interface HeatPin {
  at: [number, number];
  /** height of the label's foot above the ground */
  up?: number;
  from: number;
  to: number;
  label: Text;
  note?: Text;
  tone: "ink" | "leaf" | "straw" | "hot" | "sky";
  /** left out where there is no room for it */
  wide?: boolean;
}

export const START: HeatKey = { eye: [5.9, 1.95, 10.6], at: [9.2, 0.15, 5.2] };

export const STEPS: HeatStep[] = [
  {
    text: { zh: "夏天的上午，卫星从城市上空掠过，量下每一块地面有多热。", en: "On a summer morning a satellite passes over the city and measures how hot each piece of ground is." },
    len: 1.7,
    key: { eye: [8.6, 5.6, 12.6], at: [9.3, 0, 4.9], scan: 1 },
  },
  {
    text: { zh: "城边的农田，给挨着它的街区降温，强度的中位数是 2.60 K。", en: "Farmland at the city’s edge cools the built-up land beside it; the median cooling intensity is 2.60 K." },
    len: 1.3,
    key: { eye: [4.75, 1.75, 8.35], at: [7.55, 0.25, 5.75], scan: 1, rings: 1, stand: 1 },
  },
  {
    text: { zh: "把农田换成一座采摘园，凉意还在，却弱了一截。", en: "Turn that farmland into a pick-your-own orchard, and it still cools, but less." },
    len: 1.3,
    key: { eye: [4.95, 1.6, 8.0], at: [7.6, 0.28, 5.7], scan: 1, rings: 1, swap: 1, stand: 1 },
  },
  {
    text: { zh: "六种陆地型城郊农业，没有一种比得上普通农田。", en: "None of the six land-based types of urban agriculture matches ordinary farmland." },
    len: 1.4,
    key: { eye: [8.3, 4.6, 12.3], at: [9.35, 0.1, 5.2], scan: 1, swap: 1, farms: 1 },
  },
  {
    text: { zh: "受益的人也很少。一千名居民里，只有十六人住的地方凉了 0.1 K 以上。", en: "Few people benefit. Of every thousand residents, only sixteen live where it is cooler by 0.1 K or more." },
    len: 1.4,
    key: { eye: [9.0, 5.3, 10.4], at: [9.7, 0, 4.7], scan: 1, swap: 1, farms: 1, people: 1 },
  },
  {
    text: { zh: "把农园搬到最热的街区旁边，搬走的那些能多降四成温。可是只有 45% 找得到新址。", en: "Move the farms next to the hottest blocks, and those that move cool 41% more. But only 45% can find a site." },
    len: 1.5,
    key: { eye: [6.3, 3.2, 9.2], at: [9.7, 0.2, 4.6], scan: 1, swap: 1, farms: 1, people: 0.35, move: 1 },
  },
  {
    text: { zh: "拿城边的农田去换，得不偿失：农田原有的凉一并丢了，总的降温只剩眼下的 0.74，城市更热。", en: "Turn farmland into these farms, and its own cooling is lost: only 0.74 of today’s cooling is left, and the city is hotter." },
    len: 1.5,
    key: { eye: [10.2, 3.9, 11.5], at: [9.5, 0.1, 5.0], scan: 1, swap: 1, farms: 1, convert: 1 },
  },
  {
    text: { zh: "城郊农业能给城市边缘添一点凉，替代不了农田。", en: "Urban agriculture can add some cooling at the city’s edge. It cannot replace the farmland." },
    len: 1.3,
    key: { eye: [6.6, 2.7, 11.2], at: [9.3, 0.1, 5.1] },
  },
];

const type = (at: [number, number], zh: string, en: string, v: string, wide = false): HeatPin => ({
  at, up: 0.02, from: 3.4, to: 4.08, label: { zh, en }, note: { zh: `比农田少 ${v} K`, en: `${v} K less than farmland` }, tone: "leaf", wide,
});
export const PINS: HeatPin[] = [
  { at: [7.15, 6.25], up: 0.05, from: 1.5, to: 2.18, label: { zh: "普通农田", en: "Ordinary farmland" }, note: { zh: "降温强度 2.60 K", en: "Cooling intensity 2.60 K" }, tone: "straw" },
  { at: [7.15, 6.25], up: 0.05, from: 2.4, to: 3.12, label: { zh: "采摘园", en: "Pick-your-own orchard" }, note: { zh: "降温强度 1.78 K", en: "Cooling intensity 1.78 K" }, tone: "leaf" },
  type([7.15, 6.25], "采摘园", "Pick-your-own", "0.56"),
  type([8.85, 7.66], "休闲农庄", "Leisure farm", "0.43"),
  type([10.8, 6.9], "科教基地", "Teaching farm", "0.69"),
  type([12.35, 5.88], "设施园艺", "Horticulture", "0.69", true),
  type([13.08, 4.3], "畜禽养殖", "Livestock farm", "0.43", true),
  type([6.68, 4.75], "其他生产基地", "Other production", "0.49", true),
  { at: [10.95, 6.42], up: 0.06, from: 4.5, to: 5.1, label: { zh: "一千人里的十六人", en: "Sixteen in a thousand" }, note: { zh: "住处凉了 0.1 K 以上", en: "Cooler by 0.1 K or more" }, tone: "sky" },
  { at: [9.05, 4.95], up: 0.05, from: 5.55, to: 6.05, label: { zh: "搬到热点旁", en: "Beside a hot spot" }, note: { zh: "降温量是原来的 1.41 倍", en: "1.41 times its former cooling" }, tone: "leaf" },
  { at: [9.6, 7.35], up: 0.05, from: 6.45, to: 7.05, label: { zh: "农田换成农园", en: "Farmland traded for farms" }, note: { zh: "净降温剩 0.74 倍", en: "0.74 of the cooling is left" }, tone: "hot" },
];
