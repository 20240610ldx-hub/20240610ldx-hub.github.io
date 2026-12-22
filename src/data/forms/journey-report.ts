/**
 * What the drawn figures of the local-governance report say (components/journey/). Every fact is
 * in the study's published text (data/analysis/governance.ts, data/studies/governance.ts); only
 * titles, labels and notes are written here. Times are decimal years; an event the text dates by
 * year only is drawn at the middle of that year.
 */
import type { L } from "../research";

export type Tone = "sky" | "clay" | "leaf" | "ink";
/** a date as a decimal year: the end of a month is its last tenth */
const at = (y: number, m: number, d = 15) => y + (m - 1 + d / 31) / 12;
export const LEFT = at(2016, 12);
export const SPAN: [number, number] = [2007.6, 2026.5];

// ---- the two men side by side in time (TwoTerms)
export interface Post {
  from: number;
  to: number;
  tone: Tone;
  label: L;
  /** no room for the words in the bar: they stand outside it */
  out?: boolean;
}
export interface Event {
  at: number;
  /** how far out the label stands, in rows */
  row: number;
  when: L;
  what: L;
  hollow?: boolean;
  /** the words run to the left of the mark */
  end?: boolean;
}
export const TERMS: { name: L; place: L; tone: Tone; posts: Post[]; events: Event[] }[] = [
  {
    name: { zh: "阮成发", en: "Ruan Chengfa" },
    place: { zh: "武汉，约九年", en: "Wuhan, about nine years" },
    tone: "sky",
    posts: [
      { from: at(2008, 1), to: 2011.5, tone: "sky", label: { zh: "武汉市长", en: "Mayor of Wuhan" } },
      { from: 2011.5, to: LEFT, tone: "sky", label: { zh: "武汉市委书记", en: "Party secretary of Wuhan" } },
      { from: LEFT, to: at(2020, 11), tone: "ink", label: { zh: "云南代省长、省长", en: "Governor of Yunnan" } },
      { from: at(2020, 11), to: at(2021, 10), tone: "ink", out: true, label: { zh: "云南省委书记", en: "Party secretary of Yunnan" } },
      { from: at(2021, 10), to: SPAN[1], tone: "ink", label: { zh: "全国人大社会建设委员会副主任委员", en: "Vice-chair, NPC committee on social development" } },
    ],
    events: [
      { at: at(2008, 12, 28), row: 6, when: { zh: "2008.12.28", en: "28 Dec 2008" }, what: { zh: "长江隧道通车", en: "Yangtze tunnel opens" } },
      { at: 2011.5, row: 5, when: { zh: "2011", en: "2011" }, what: { zh: "同时在建的工地约 5,000 个", en: "About 5,000 building sites open at once" } },
      { at: at(2012, 12, 28), row: 4, when: { zh: "2012.12.28", en: "28 Dec 2012" }, what: { zh: "地铁 2 号线开通，从长江底下穿过", en: "Metro line 2 opens, under the Yangtze" } },
      { at: at(2014, 12, 16), row: 3, when: { zh: "2014.12", en: "Dec 2014" }, what: { zh: "提出“让城市安静下来”", en: "Calls to ‘let the city be quiet’" } },
      { at: at(2015, 12, 31), row: 2, when: { zh: "2015 年底", en: "End of 2015" }, what: { zh: "地铁运营近 126 公里", en: "Nearly 126 km of metro running" } },
      { at: at(2016, 7, 6), row: 1, when: { zh: "2016.7", en: "July 2016" }, what: { zh: "特大暴雨，多处内涝", en: "Record rain and flooding" } },
    ],
  },
  {
    name: { zh: "陈行甲", en: "Chen Xingjia" },
    place: { zh: "巴东，五年", en: "Badong, five years" },
    tone: "clay",
    posts: [
      { from: at(2011, 10), to: LEFT, tone: "clay", label: { zh: "巴东县委书记", en: "Party secretary of Badong" } },
      { from: 2017.02, to: SPAN[1], tone: "leaf", label: { zh: "在深圳创办儿童公益基金会，2018 年起试点白血病救助", en: "Sets up a children’s charity in Shenzhen; leukaemia pilot from 2018" } },
    ],
    events: [
      { at: at(2014, 6), row: 4, when: { zh: "2014.6", en: "June 2014" }, what: { zh: "“农民办事不出村”上央视《焦点访谈》", en: "‘Business without leaving the village’ on CCTV" } },
      { at: at(2015, 3, 2), row: 3, when: { zh: "2015.3.2", en: "2 March 2015" }, what: { zh: "在县纪委全会上把三笔账摊开", en: "Lays out three sets of accounts" } },
      { at: at(2015, 6, 30), row: 2, when: { zh: "2015.6.30", en: "30 June 2015" }, what: { zh: "获评全国优秀县委书记", en: "Outstanding county secretary" } },
      { at: at(2016, 9), row: 1, when: { zh: "2016.9", en: "Sept 2016" }, what: { zh: "向省委提出辞职", en: "Asks to resign" } },
      { at: at(2020, 4), row: 3, hollow: true, when: { zh: "2020.4", en: "April 2020" }, what: { zh: "巴东摘帽，他已离开三年多", en: "Badong leaves the poverty list" } },
      { at: at(2025, 12, 28), row: 1, end: true, when: { zh: "2025 年底", en: "End of 2025" }, what: { zh: "累计服务 540 名患儿", en: "540 children served" } },
      { at: at(2026, 1, 20), row: 2, end: true, when: { zh: "2026.1", en: "Jan 2026" }, what: { zh: "薪酬引发争议，宣布交棒、不再领薪", en: "Pay dispute; hands over, no more salary" } },
    ],
  },
];

// ---- three turns in more than a century (ThreeBends)
export interface Bend {
  years: L;
  name: L;
  cells: L[];
}
export const BEND_ROWS: L[] = [
  { zh: "谁来推动", en: "Who pushed" },
  { zh: "凭什么", en: "By what means" },
  { zh: "留下的难题", en: "The problem left" },
  { zh: "学界的概括", en: "What scholars call it" },
];
export const BENDS: Bend[] = [
  {
    years: { zh: "1889—1906", en: "1889–1906" },
    name: { zh: "督抚与地方新政", en: "Governors and local reform" },
    cells: [
      { zh: "手握财权与兵权的督抚：湖广总督张之洞", en: "A governor holding money and troops: Zhang Zhidong of Huguang" },
      { zh: "就地筹饷，自练兵勇", en: "Revenue and troops raised locally" },
      { zh: "成就与亏空系于一人；铁厂长期亏损，后来招商承办", en: "Achievements and deficits hung on one man; the ironworks lost money and went to merchants" },
      { zh: "太平天国以后，“地方权重”", en: "After the Taiping war, ‘the provinces grew strong’" },
    ],
  },
  {
    years: { zh: "1920—1930 年代", en: "1920s–1930s" },
    name: { zh: "县政建设与乡村建设", en: "County reform and rural reconstruction" },
    cells: [
      { zh: "少数有理想、有声望的人：定县的晏阳初，邹平的梁漱溟", en: "A few idealistic, respected people: Yan Yangchu in Ding county, Liang Shuming in Zouping" },
      { zh: "平民教育与实验县；1939 年推行“新县制”", en: "Mass education, experimental counties; in 1939 the ‘new county system’" },
      { zh: "国家向基层的汲取增加了，治理能力没有相应提高", en: "The state took more from the countryside without governing it better" },
      { zh: "国家政权的<b>“内卷化”</b>（杜赞奇）；<b>“双轨政治”</b>瓦解（费孝通）；<b>“集权的简约治理”</b>（黄宗智）", en: "<b>Involution</b> of state power (Duara); <b>dual-track politics</b> coming apart (Fei Xiaotong); <b>centralised minimalism</b> (Philip Huang)" },
    ],
  },
  {
    years: { zh: "1980 年代至今", en: "1980s to today" },
    name: { zh: "分权、竞争与约束", en: "Decentralisation, competition and constraint" },
    cells: [
      { zh: "有抱负的市委书记、县委书记", en: "Ambitious city and county secretaries" },
      { zh: "财政包干、分税制后的土地收入、专项资金与举债", en: "Fiscal contracts, land sales after tax-sharing, earmarked money and borrowing" },
      { zh: "代价外溢；2012 年以后约束收紧，激励与约束怎样平衡", en: "Costs spill over; constraints tighten after 2012, and the two must be balanced" },
      { zh: "<b>“晋升锦标赛”</b>（周黎安）；<b>“压力型体制”</b>（荣敬本等）；<b>“项目制”</b>（渠敬东）", en: "<b>Promotion tournament</b> (Zhou Li-An); <b>pressure-driven system</b> (Rong Jingben et al.); <b>projects</b> (Qu Jingdong)" },
    ],
  },
];
/** marks along the river: how far along (0..1), which bank the words stand on */
export const MARKS: { t: number; up: boolean; year: L; what: L; bend: number }[] = [
  { t: 0.085, up: false, bend: 0, year: { zh: "1889", en: "1889" }, what: { zh: "张之洞督鄂", en: "Zhang Zhidong arrives" } },
  { t: 0.225, up: true, bend: 0, year: { zh: "1890", en: "1890" }, what: { zh: "汉阳铁厂动工", en: "Hanyang ironworks begun" } },
  { t: 0.345, up: true, bend: 0, year: { zh: "1906", en: "1906" }, what: { zh: "芦汉铁路通车", en: "Railway to Beijing" } },
  { t: 0.47, up: false, bend: 1, year: { zh: "1920—30 年代", en: "1920s–30s" }, what: { zh: "定县、邹平的实验", en: "Ding county, Zouping" } },
  { t: 0.585, up: false, bend: 1, year: { zh: "1939", en: "1939" }, what: { zh: "新县制", en: "New county system" } },
  { t: 0.7, up: true, bend: 2, year: { zh: "1994", en: "1994" }, what: { zh: "分税制", en: "Tax-sharing" } },
  { t: 0.8, up: true, bend: 2, year: { zh: "2008", en: "2008" }, what: { zh: "大规模投资", en: "Great investment" } },
  { t: 0.885, up: true, bend: 2, year: { zh: "2014", en: "2014" }, what: { zh: "修订《预算法》", en: "Budget Law revised" } },
];

// ---- what goes on after the day they left (Afterwards)
export interface Trace {
  tone: Tone;
  /** how it is drawn: what it is made of */
  mark: "brush" | "relay" | "debt" | "tunnel" | "rail" | "road" | "text";
  from: number;
  /** the text gives no exact start: the stroke fades in up to here */
  soft?: number;
  to?: number;
  name: L;
  how: L;
  /** words in the empty part after the line */
  after?: L;
}
export const TRACES: { group: L; note: L; rows: Trace[] }[] = [
  {
    group: { zh: "系于一人的", en: "Tied to one person" },
    note: { zh: "在场才有", en: "there only while he is" },
    rows: [
      { tone: "sky", mark: "brush", from: at(2008, 1), name: { zh: "每周六的城建协调会", en: "The Saturday building meeting" }, how: { zh: "一把手亲自主持，当场拍板", en: "chaired by the top leader himself" }, after: { zh: "没有同样权力和意志的继任者很难复制", en: "hard to hand on to a successor without the same power and will" } },
      { tone: "clay", mark: "brush", from: at(2011, 10), name: { zh: "一个人改变的县里规矩", en: "A county’s rules, changed by one person" }, how: { zh: "“四不承诺”，讲话上网，网上问政", en: "the ‘four nots’, speeches online, a forum" }, after: { zh: "可能随这个人的离开而松动", en: "can loosen when he goes" } },
    ],
  },
  {
    group: { zh: "交给后来人的", en: "Handed to those who came after" },
    note: { zh: "有人接手", en: "someone else takes over" },
    rows: [
      { tone: "sky", mark: "debt", from: at(2008, 1), soft: 2011, name: { zh: "城建的债务", en: "The building debt" }, how: { zh: "大规模建设倚重举债", en: "building on that scale relied on borrowing" } },
      { tone: "clay", mark: "relay", from: at(2011, 10), to: at(2020, 4), name: { zh: "巴东脱贫", en: "Badong out of poverty" }, how: { zh: "项目、资金、驻村帮扶与逐级考核", en: "projects, money, resident teams, assessment" }, after: { zh: "2020 年 4 月摘帽", en: "off the list, April 2020" } },
    ],
  },
  {
    group: { zh: "修进土地里的", en: "Built into the ground" },
    note: { zh: "比任何一位主官留得久", en: "outlasts any leader" },
    rows: [
      { tone: "sky", mark: "tunnel", from: at(2008, 12, 28), name: { zh: "武汉长江隧道", en: "Wuhan’s Yangtze tunnel" }, how: { zh: "2008 年 12 月通车", en: "opened December 2008" } },
      { tone: "sky", mark: "rail", from: at(2012, 12, 28), name: { zh: "地铁 2 号线", en: "Metro line 2" }, how: { zh: "2012 年 12 月开通", en: "opened December 2012" } },
      { tone: "clay", mark: "road", from: at(2011, 10), soft: 2015, name: { zh: "322 个村的水泥路", en: "Concrete roads to 322 villages" }, how: { zh: "他任内三年间修通", en: "built in three years of his term" } },
    ],
  },
  {
    group: { zh: "写进文书和规则里的", en: "Written into documents and rules" },
    note: { zh: "不再需要他本人在场", en: "none of it needs him there" },
    rows: [
      { tone: "clay", mark: "text", from: 2014, soft: 2017, name: { zh: "判决书", en: "Court judgments" }, how: { zh: "原县长、一名副县长先后被判刑", en: "a former county head and a deputy sentenced" } },
      { tone: "leaf", mark: "text", from: 2018, soft: 2021.5, name: { zh: "医保目录里的两种药", en: "Two drugs on the insurance list" }, how: { zh: "高校做评估，先后进入国家目录", en: "assessed by universities, then listed" } },
      { tone: "leaf", mark: "text", from: 2017, soft: 2018.5, name: { zh: "基金会的年报", en: "The foundation’s annual report" }, how: { zh: "2026 年 1 月，问到了他自己的薪酬", en: "in January 2026 it raised his own pay" } },
    ],
  },
];
