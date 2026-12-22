/**
 * The opening of the smallholder study: ten core papers as catalogue cards on a desk, dealt,
 * sorted and laid against three questions, until one place stays empty. What each card says is
 * the study's own reading (data/analysis/smallholder.ts); which of the three questions a paper
 * answers is judged from its title and subject, and the page says so.
 */
import type { L } from "../research";

export type Tone = "sky" | "olive" | "kraft";
export interface Card {
  year: number;
  /** what the small face shows */
  name: L;
  by: L;
  title: L;
  journal: L;
  /** the finding, the part between bars underlined by hand */
  says: L;
  tone: Tone;
  /** which pile, by the question it answers */
  pile: number;
  /** speaks of digital tools; is set on the black soil; looks at how smallholders respond */
  asks: [boolean, boolean, boolean];
}

export const PILES: L[] = [
  { zh: "技术怎样到村", en: "How tools reach the village" },
  { zh: "小农户与数字素养", en: "Smallholders and literacy" },
  { zh: "黑土地上的采纳", en: "Adoption on black soil" },
  { zh: "什么措施管用", en: "What measures work" },
];
export const ASKS: L[] = [
  { zh: "讲数智赋能", en: "Speaks of digital tools" },
  { zh: "落在黑土地", en: "Set on the black soil" },
  { zh: "看小农户怎样回应", en: "Looks at how smallholders respond" },
];
export const TONES: { tone: Tone; label: L }[] = [
  { tone: "sky", label: { zh: "技术供给一侧", en: "The supply side" } },
  { tone: "olive", label: { zh: "小农户一侧", en: "The smallholder's side" } },
  { tone: "kraft", label: { zh: "措施与制度", en: "Measures and institutions" } },
];

export const CARDS: Card[] = [
  {
    year: 2019, name: { zh: "赵春江", en: "Zhao" }, by: { zh: "赵春江", en: "Zhao Chunjiang" },
    title: { zh: "智慧农业发展现状及战略目标研究", en: "The development status and strategic goals of smart agriculture" },
    journal: { zh: "智慧农业", en: "Smart Agriculture" },
    says: { zh: "物联网、大数据、人工智能，正在成为|农业新的增长点|。", en: "The internet of things, big data and AI are becoming |a new source of farm growth|." },
    tone: "sky", pile: 0, asks: [true, false, false],
  },
  {
    year: 2020, name: { zh: "殷浩栋", en: "Yin" }, by: { zh: "殷浩栋、霍鹏、汪三贵", en: "Yin Haodong, Huo Peng, Wang Sangui" },
    title: { zh: "农业农村数字化转型：现实表征、影响机理与推进策略", en: "Digital transformation of agriculture and rural areas" },
    journal: { zh: "改革", en: "Reform" },
    says: { zh: "数字化转型能变革生产方式，却被|网络、产业与技能|拖了后腿。", en: "It can change how farming is done, but |networks, industry and skills| hold it back." },
    tone: "sky", pile: 0, asks: [true, false, false],
  },
  {
    year: 2021, name: { zh: "孙凝晖", en: "Sun" }, by: { zh: "孙凝晖、张玉成、王竑晟 等", en: "Sun Ninghui, Zhang Yucheng, Wang Hongsheng, et al." },
    title: { zh: "农业模拟器：用智能技术打通黑土地保护的数据流", en: "Agricultural simulator: Connecting the data flow of black-soil protection" },
    journal: { zh: "中国科学院院刊", en: "Bulletin of the CAS" },
    says: { zh: "打通黑土地保护的数据流，让生产|依靠数据决策|。", en: "Connect the data of black-soil protection, so that farming is |decided by data|." },
    tone: "sky", pile: 0, asks: [true, true, false],
  },
  {
    year: 2018, name: { zh: "叶敬忠", en: "Ye" }, by: { zh: "叶敬忠、豆书龙、张明皓", en: "Ye Jingzhong, Dou Shulong, Zhang Minghao" },
    title: { zh: "小农户和现代农业发展：如何有机衔接？", en: "Smallholders and modern agricultural development: How to link them organically?" },
    journal: { zh: "中国农村经济", en: "China Rural Economy" },
    says: { zh: "小农户与现代农业的|有机衔接|，是农业现代化的主要矛盾。", en: "|Linking smallholders| with modern agriculture is the main problem of farm modernisation." },
    tone: "olive", pile: 1, asks: [false, false, true],
  },
  {
    year: 2022, name: { zh: "苏岚岚", en: "Su" }, by: { zh: "苏岚岚、彭艳玲", en: "Su Lanlan, Peng Yanling" },
    title: { zh: "农民数字素养、乡村精英身份与乡村数字治理参与", en: "Farmers' digital literacy, rural elite status and participation in digital village governance" },
    journal: { zh: "农业技术经济", en: "J. of Agrotechnical Economics" },
    says: { zh: "数字素养在不同群体之间|分化明显|，左右着参与的深度。", en: "Digital literacy is |sharply divided| between groups, and shapes how far they take part." },
    tone: "olive", pile: 1, asks: [true, false, true],
  },
  {
    year: 2023, name: { zh: "杜凤君", en: "Du" }, by: { zh: "杜凤君、赵晓颖、郑军 等", en: "Du Fengjun, Zhao Xiaoying, Zheng Jun, et al." },
    title: { zh: "数字素养能否促进农户绿色生产？——基于 CLES 数据", en: "Can digital literacy promote farmers' green production? Evidence from CLES data" },
    journal: { zh: "世界农业", en: "World Agriculture" },
    says: { zh: "数字素养推动绿色生产，对|受教育水平高的农户|更管用。", en: "Literacy moves farms toward green production, more so |where schooling is higher|." },
    tone: "olive", pile: 1, asks: [true, false, true],
  },
  {
    year: 2022, name: { zh: "李文欢", en: "Li" }, by: { zh: "李文欢、王桂霞", en: "Li Wenhuan, Wang Guixia" },
    title: { zh: "社会资本、技术认知对黑土区农户保护性耕作技术采纳行为的影响", en: "Social capital, technology cognition and the adoption of conservation tillage in the black-soil region" },
    journal: { zh: "中国生态农业学报", en: "Chinese J. of Eco-Agriculture" },
    says: { zh: "625 户：|“有用”的认知|，比“好用”的认知分量更重。", en: "625 households: |seeing it as useful| weighs more than seeing it as easy." },
    tone: "olive", pile: 2, asks: [false, true, true],
  },
  {
    year: 2024, name: { zh: "尤诗雨", en: "You" }, by: { zh: "尤诗雨、郎宇、王桂霞", en: "You Shiyu, Lang Yu, Wang Guixia" },
    title: { zh: "农户黑土地保护性耕作技术采纳意愿及影响因素分析——以“梨树模式”为例", en: "Farmers' willingness to adopt conservation tillage on black soil: The Lishu model" },
    journal: { zh: "中国农机化学报", en: "J. of Chinese Agricultural Mechanization" },
    says: { zh: "|经济激励、技术培训、示范带动|，都明显影响采纳的意愿。", en: "|Incentives, training and demonstration| all clearly affect willingness to adopt." },
    tone: "olive", pile: 2, asks: [false, true, true],
  },
  {
    year: 2021, name: { zh: "冯朝睿", en: "Feng" }, by: { zh: "冯朝睿、徐宏宇", en: "Feng Chaorui, Xu Hongyu" },
    title: { zh: "当前数字乡村建设的实践困境与突破路径", en: "Practical difficulties and ways forward in building the digital village" },
    journal: { zh: "云南师范大学学报（哲社版）", en: "J. of Yunnan Normal University" },
    says: { zh: "鸿沟难弥合，转型难推进，治理难形成：|三难并存|。", en: "The divide, the transition, the governance: |three things hard at once|." },
    tone: "kraft", pile: 3, asks: [true, false, false],
  },
  {
    year: 2025, name: { zh: "刘晓洁", en: "Liu" }, by: { zh: "刘晓洁、辛良杰、麻吉亮 等", en: "Liu Xiaojie, Xin Liangjie, Ma Jiliang, et al." },
    title: { zh: "黑土地保护性利用技术模式的区域适宜性评估与推广机制研究", en: "Regional suitability and promotion of technical models for the protective use of black soil" },
    journal: { zh: "中国科学院院刊", en: "Bulletin of the CAS" },
    says: { zh: "技术模式要|对上当地的禀赋和农户的需求|，才推得开。", en: "A model spreads only when it |fits the place and what farmers need|." },
    tone: "kraft", pile: 3, asks: [false, true, false],
  },
];

/** the lines, one to a state of the desk (scripts/desk.ts) */
export const LINES: { text: L; len: number }[] = [
  { text: { zh: "数字技术送到了黑土地的村口。小农户接不接？先把十篇核心文献摊在桌上。", en: "Digital tools have reached the villages of the black soil. Will smallholders take them up? Start with ten core papers on a desk." }, len: 1.2 },
  { text: { zh: "按各自回答的问题，理成四摞。", en: "Sorted by the question each one answers, they make four piles." }, len: 1 },
  { text: { zh: "技术怎样到村？三篇都在讲技术能做什么、该怎样布局。小农户在里面，多半只是被赋能的对象。", en: "How do tools reach the village? Three papers say what the technology can do and how to lay it out. In them the smallholder is mostly on the receiving end." }, len: 1.35 },
  { text: { zh: "到了小农户这一头，数字素养分化明显，红利也分得不均匀。", en: "At the smallholder's end, digital literacy is sharply divided, and the gains are uneven." }, len: 1.35 },
  { text: { zh: "在黑土地上，要不要采用保护性耕作，背后不只是一本经济账。", en: "On the black soil, whether to take up conservation tillage is not only a matter of money." }, len: 1.2 },
  { text: { zh: "什么措施管用？都说要打组合拳，可哪一拳真起作用，这十篇里没有一篇放在一起比过。", en: "What works? A combination, they agree. Which part of it counts, none of the ten compares." }, len: 1.2 },
  { text: { zh: "再拿三句话去问这十篇，各归各位。", en: "Now put three questions to the ten, and let each find its place." }, len: 1.15 },
  { text: { zh: "三句都答“是”的，这十篇里一篇也没有。", en: "Of these ten, not one answers yes to all three." }, len: 1.1 },
  { text: { zh: "空着的这一格，就是这项研究要写的。", en: "The place left empty is what this study sets out to write." }, len: 1.2 },
];
export const BLANK: { head: L; lines: L[]; stamp: L } = {
  head: { zh: "小农何以行", en: "How smallholders move" },
  lines: [
    { zh: "黑土地上的小农户，接受到什么程度？", en: "How far do smallholders on the black soil accept it?" },
    { zh: "什么在影响他们？", en: "What shapes that?" },
    { zh: "哪些措施真有正向作用？", en: "Which measures really help?" },
  ],
  stamp: { zh: "研究设计阶段", en: "Design stage" },
};
