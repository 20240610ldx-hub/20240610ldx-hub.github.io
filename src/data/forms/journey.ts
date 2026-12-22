/**
 * The opening of the local-governance study: a walk down (and up) one river. Each step holds a
 * line of text, a camera on the baked landscape (tools/terrain), and what is there to see. The
 * landscape is imagined; the facts in the lines are the study's (data/studies/governance.ts).
 */
import type { Key } from "../../scripts/terrain";
import type { L as Text } from "../research";

export interface JourneyStep {
  text: Text;
  /** screens of scroll the step takes */
  len: number;
  key: Key;
}
export interface JourneyPin {
  at: [number, number];
  up?: number;
  /** steps during which it shows, as fractions of the journey's step numbers */
  from: number;
  to: number;
  label: Text;
  note?: Text;
  tone: "ink" | "clay" | "sky";
}
export interface JourneyWalk {
  from: number;
  to: number;
  path: [number, number][];
  fig: number;
  mirror?: boolean;
  label: Text;
}

/** the title's camera, before the first step */
export const START: Key = { eye: [11.6, 1.5, 9.4], at: [6.2, 0.95, 3.0] };

export const STEPS: JourneyStep[] = [
  {
    text: { zh: "一百多年来，地方的现代化，常常从一个人走进来开始。", en: "For more than a century, a place has often begun to modernise when one person walked in." },
    len: 1.1,
    key: { eye: [12.4, 0.78, 8.7], at: [8.4, 0.42, 5.6] },
  },
  {
    text: { zh: "2011 年，武汉大约有五千个工地同时开工。", en: "In 2011 about five thousand building sites were open in Wuhan at once." },
    len: 1.2,
    key: { eye: [19.4, 2.5, 10.6], at: [16.6, 0.1, 5.9], city: 0.55, sites: 1 },
  },
  {
    text: { zh: "每周六，一把手把各个部门拉到一张桌上，当场拍板。地铁从长江底下穿了过去。", en: "Every Saturday the city's top leader sat the departments down at one table and decided on the spot. The metro went under the Yangtze." },
    len: 1.2,
    key: { eye: [17.9, 2.0, 9.3], at: [16.4, 0.1, 5.7], city: 1, sites: 0.35, metro: 1 },
  },
  {
    text: { zh: "逆江而上，进了峡谷，是国家级贫困县巴东。50 万人里，有 16.7 万人贫困。", en: "Upriver, inside the gorges, lies Badong, a nationally designated poor county: 167,000 of its 500,000 people were poor." },
    len: 1.2,
    key: { eye: [9.9, 1.7, 8.0], at: [5.6, 0.45, 4.7], contour: 0.35, city: 1, metro: 1 },
  },
  {
    text: { zh: "一位县委书记把工程腐败的账摊开在会上。三年里，322 个村通了水泥路。", en: "A county secretary laid the accounts of corrupt projects on the table. In three years, 322 villages were linked by concrete roads." },
    len: 1.4,
    key: { eye: [8.6, 3.1, 9.0], at: [5.3, 0.35, 4.9], contour: 0.75, roads: 1, city: 1, metro: 1 },
  },
  {
    text: { zh: "2016 年底，两个人先后离开：一个调走，一个辞职。", en: "At the end of 2016 both men left: one was transferred, the other resigned." },
    len: 1.2,
    key: { eye: [14.6, 4.6, 14.2], at: [11.0, -0.2, 5.6], contour: 0.4, roads: 1, city: 1, metro: 1 },
  },
  {
    text: { zh: "路还在。巴东脱贫摘帽，是三年多以后的事，文件上没有那位县委书记的名字。", en: "The roads stayed. Badong left the poverty list more than three years later, and the county secretary’s name was not on the notice." },
    len: 1.2,
    key: { eye: [7.2, 2.4, 8.2], at: [5.3, 0.5, 4.6], contour: 0.55, roads: 1, city: 1, metro: 1 },
  },
  {
    text: { zh: "人走以后，靠什么留下来？", en: "After they leave, what keeps it going?" },
    len: 1.1,
    key: { eye: [10.6, 5.6, 13.4], at: [8.2, 0.2, 4.6], contour: 1, roads: 1, city: 1, metro: 1 },
  },
];

export const WALKS: JourneyWalk[] = [
  // along the bank, into the valley
  { from: 0.45, to: 1.3, path: [[0.4588, 0.5882], [0.4478, 0.5837], [0.438, 0.575]], fig: 21, mirror: true, label: { zh: "主官", en: "The leader" } },
  // out of the city
  { from: 5.4, to: 6.5, path: [[0.600, 0.605], [0.587, 0.635], [0.570, 0.6627], [0.552, 0.70]], fig: 5, label: { zh: "调往云南", en: "Transferred" } },
  // down out of the county
  { from: 5.4, to: 6.5, path: [[0.30, 0.52], [0.34, 0.60], [0.39, 0.70], [0.45, 0.72]], fig: 39, label: { zh: "辞去公职", en: "Resigned" } },
];

export const PINS: JourneyPin[] = [
  { at: [0.70, 0.50], up: 0.62, from: 1.35, to: 3.2, label: { zh: "武汉", en: "Wuhan" }, note: { zh: "约 5,000 个工地，2011", en: "about 5,000 sites, 2011" }, tone: "clay" },
  { at: [0.665, 0.455], up: 0.1, from: 2.75, to: 3.35, label: { zh: "地铁 2 号线，2012", en: "Metro line 2, 2012" }, tone: "sky" },
  { at: [0.243, 0.40], up: 0.12, from: 3.8, to: 4.62, label: { zh: "巴东", en: "Badong" }, note: { zh: "2014 年初贫困发生率 39.09%", en: "poverty rate 39.09%, early 2014" }, tone: "ink" },
  { at: [0.243, 0.40], up: 0.12, from: 6.7, to: 7.45, label: { zh: "2020 年 4 月，脱贫摘帽", en: "Off the poverty list, April 2020" }, note: { zh: "贫困发生率 0.34%", en: "poverty rate 0.34%" }, tone: "clay" },
  { at: [0.2747, 0.3638], up: 0.03, from: 4.7, to: 5.4, label: { zh: "322 个村通水泥路", en: "322 villages linked by road" }, tone: "clay" },
];
