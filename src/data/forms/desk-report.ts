/**
 * The figures of the smallholder report (components/desk/): ten papers in a card drawer, the road
 * from supply to the smallholder's field, the field itself, the cabinet of what has been tested,
 * and the plan. Everything here is taken from the review's own text (data/analysis/smallholder.ts)
 * and from the cards of the opening (./desk.ts); the study has collected no data, and says so.
 */
import type { L } from "../research";
import { ASKS, CARDS, PILES, type Tone } from "./desk";

// ------------------------------------------------------------------ 1. the drawer and its ledger

/** the four papers that work with farm-household survey data; the rest argue, plan or assess */
const SURVEY = new Set(["Su", "Du", "Li", "You"]);
export interface DrawerCard {
  name: L;
  year: number;
  tone: Tone;
  /** which rows of the ledger are ticked */
  rows: boolean[];
}
export const ROWS: { group: "pile" | "ask" | "all" | "data"; label: L }[] = [
  ...PILES.map((label) => ({ group: "pile" as const, label })),
  ...ASKS.map((label) => ({ group: "ask" as const, label })),
  { group: "all", label: { zh: "三句都答“是”", en: "Yes to all three" } },
  { group: "data", label: { zh: "用农户调查数据", en: "Uses household survey data" } },
];
export const DRAWER: DrawerCard[] = CARDS.map((c) => ({
  name: c.name,
  year: c.year,
  tone: c.tone,
  rows: [...PILES.map((_, i) => c.pile === i), ...c.asks, c.asks.every(Boolean), SURVEY.has(c.name.en)],
})).sort((a, b) => a.year - b.year);
export const GROUPS: Record<"pile" | "ask" | "data", L> = {
  pile: { zh: "它回答哪个问题", en: "The question it answers" },
  ask: { zh: "再拿三句话去问它", en: "Three questions put to it" },
  data: { zh: "凭什么说", en: "What it rests on" },
};

// ------------------------------------------------------------------ 2. the road to the field

export interface Stop {
  art: "mast" | "wire" | "works" | "school" | "field";
  name: L;
  text: L;
  /** whose words, and the note they carry in the text */
  by?: { who: L; note: number }[];
  broken?: boolean;
}
export const ROAD: Stop[] = [
  {
    art: "mast",
    name: { zh: "技术能做什么", en: "What the tools can do" },
    text: { zh: "物联网、大数据、人工智能；用“农业模拟器”打通黑土地保护的数据流", en: "The internet of things, big data, AI; an ‘agricultural simulator’ to connect the data of black-soil protection" },
    by: [{ who: { zh: "赵春江 2019", en: "Zhao 2019" }, note: 3 }, { who: { zh: "孙凝晖等 2021", en: "Sun et al. 2021" }, note: 7 }],
  },
  { art: "wire", name: { zh: "网络", en: "Networks" }, text: { zh: "基础设施相对滞后", en: "Infrastructure lags behind" }, by: [{ who: { zh: "殷浩栋等 2020", en: "Yin et al. 2020" }, note: 2 }], broken: true },
  { art: "works", name: { zh: "产业", en: "Industry" }, text: { zh: "数字化偏慢", en: "Slow to digitalise" }, broken: true },
  { art: "school", name: { zh: "技能", en: "Skills" }, text: { zh: "数字技能教育跟不上", en: "Too little digital-skills training" }, broken: true },
  {
    art: "field",
    name: { zh: "自家地里", en: "Their own land" },
    text: { zh: "真正要用技术的小农户，在这条线索里多半只是被赋能的对象", en: "The smallholder who must use the tools is here mostly the object of empowerment" },
  },
];

// ------------------------------------------------------------------ 4. the cabinet

export const FACTORS: L[] = [
  { zh: "数字素养", en: "Digital literacy" },
  { zh: "社会资本", en: "Social capital" },
  { zh: "技术认知", en: "Perception" },
  { zh: "经济激励", en: "Incentives" },
  { zh: "技术培训", en: "Training" },
  { zh: "示范带动", en: "Demonstration" },
];
export const OUTCOMES: L[] = [
  { zh: "参与数字治理的深度", en: "How far they join digital governance" },
  { zh: "绿色生产行为", en: "Green production" },
  { zh: "采纳保护性耕作", en: "Adopting conservation tillage" },
  { zh: "采纳的意愿", en: "Willingness to adopt" },
];
/** which survey looked at which factor for which outcome: [factor, outcome, paper] */
export const TESTED: [number, number, L][] = [
  [0, 0, { zh: "苏岚岚 2022", en: "Su 2022" }],
  [0, 1, { zh: "杜凤君 2023", en: "Du 2023" }],
  [1, 2, { zh: "李文欢 2022", en: "Li 2022" }],
  [2, 2, { zh: "李文欢 2022", en: "Li 2022" }],
  [3, 3, { zh: "尤诗雨 2024", en: "You 2024" }],
  [4, 3, { zh: "尤诗雨 2024", en: "You 2024" }],
  [5, 3, { zh: "尤诗雨 2024", en: "You 2024" }],
];
/** what the papers without survey data argue for: cards left on top of the cabinet */
export const ARGUED: { who: L; note: number; text: L }[] = [
  { who: { zh: "冯朝睿、徐宏宇 2021", en: "Feng and Xu 2021" }, note: 6, text: { zh: "缩小鸿沟、培育素养、完善制度", en: "Close the divide, build literacy, improve institutions" } },
  { who: { zh: "刘晓洁等 2025", en: "Liu et al. 2025" }, note: 10, text: { zh: "对上当地禀赋与农户需求，定制化支持与培训", en: "Fit the place and farmers’ needs, with tailored support and training" } },
];
