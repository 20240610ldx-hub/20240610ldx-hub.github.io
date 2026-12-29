/** What the opening says of each city, and the eight places with measured depths that the picture comes apart
 *  into. Depths, spans and codes as in public/data/research/kaifeng/evidence.csv; `crop` is where on the drawn
 *  face (tools/kaifeng/deep/cut.py) the piece was cut, in metres. */
import type { Lang } from "../../i18n/ui";

type L = Record<Lang, string>;
export interface Core {
  name: L;
  /** what its zero is */
  from: L;
  codes: string;
  crop: [number, number] | null;
  /** depth at which the first Song remains are recorded, for lining the places up */
  song: number | null;
  parts: { from: number; to: number; open?: 1; guess?: 1; t: L }[];
  under?: L;
  never?: L;
}
export const CORES: Core[] = [
  { name: { zh: "今西门北", en: "West gate ramp" }, from: { zh: "从地表量", en: "from the ground" }, codes: "R1 R2 R3", crop: [-49.4, -44.6], song: 3,
    parts: [{ from: 2.4, to: 3, open: 1, t: { zh: "明清城墙", en: "Ming–Qing wall" } }, { from: 3, to: 11, t: { zh: "北宋内城墙", en: "Song inner wall" } }, { from: 11, to: 11.4, t: { zh: "唐代墙基", en: "Tang footing" } }, { from: 11.4, to: 12.4, open: 1, t: { zh: "生土", en: "Natural soil" } }] },
  { name: { zh: "外城西墙外", en: "Outside the west wall" }, from: { zh: "从地表量", en: "from the ground" }, codes: "T1W", crop: [-43.6, -38.8], song: 8,
    parts: [{ from: 8, to: 9.2, open: 1, t: { zh: "宋代文化层", en: "Song deposits" } }] },
  { name: { zh: "外城西墙内", en: "Inside the west wall" }, from: { zh: "从地表量", en: "from the ground" }, codes: "T1E", crop: [-13.2, -8.4], song: 11,
    parts: [{ from: 10.95, to: 12.1, open: 1, t: { zh: "宋代文化层", en: "Song deposits" } }] },
  { name: { zh: "顺天门瓮城", en: "Shuntian barbican" }, from: { zh: "从地表量", en: "from the ground" }, codes: "T2A–T2D", crop: [2.2, 7], song: 5.7,
    parts: [{ from: 4, to: 4.8, t: { zh: "带车辙的路，推测明代", en: "Rutted road, perhaps Ming" } }, { from: 5.7, to: 6.8, t: { zh: "宋代的路", en: "Song road" } }] },
  { name: { zh: "州桥", en: "Zhou Bridge" }, from: { zh: "从路面量", en: "from the street" }, codes: "Z1", crop: [20.8, 25.6], song: null,
    parts: [{ from: 4.3, to: 7.3, open: 1, t: { zh: "明代拱桥", en: "Ming arch" } }] },
  { name: { zh: "汴河北岸", en: "North bank" }, from: { zh: "从地表量", en: "from the ground" }, codes: "Z3–Z5", crop: [29.3, 34.1], song: 6.8,
    parts: [{ from: 6.8, to: 12.1, t: { zh: "北宋石壁", en: "Song stone facing" } }] },
  { name: { zh: "州桥东侧河道", en: "River east of the bridge" }, from: { zh: "从地表量", en: "from the ground" }, codes: "Z6 Z7", crop: [37.5, 42.3], song: null,
    parts: [{ from: 9.5, to: 14.5, t: { zh: "唐宋河道", en: "Tang–Song river" } }] },
  { name: { zh: "外城东墙缺口", en: "Gap in the east wall" }, from: { zh: "从地表量", en: "from the ground" }, codes: "WE", crop: [45.2, 50], song: null,
    parts: [{ from: 4.5, to: 8, t: { zh: "夯土，疑为水门", en: "Rammed earth, a water gate?" } }] },
  { name: { zh: "大梁", en: "Daliang" }, from: { zh: "没有找到", en: "never found" }, codes: "DL", crop: null, song: null,
    parts: [{ from: 12, to: 14, guess: 1, t: { zh: "推测的深度", en: "An estimate" } }], never: { zh: "没有探孔", en: "No borehole" } },
];

interface Words {
  label: string;
  alt: string;
  today: { body: string; aside: string };
  cities: { id: string; name: string; when: string; body: string; aside: string; more?: string; h?: string }[];
  stack: { h: string; body: string; aside: string; more?: string; name?: string; when?: string };
  apart: { h: string; body: string; aside: string; more?: string; name?: string; when?: string };
  line: { h: string; body: string; label: string; zero: string; zeros: string[]; why: string[] };
  levels: { d: number; name: string; guess?: boolean }[];
}
export const DIG: Record<Lang, Words> = {
  zh: {
    label: "往下挖",
    alt: "从同一个位置看开封：上面是清代的街市，前面切开十五米深的土层，土里压着城墙、旧路、拱桥、石壁和河道。往下滚动，地面一层层降低，露出更早的城。",
    today: {
      body: "往下滚，就是往下挖。",
      aside: "前面切开的土深十五米，墙、路、桥按发掘记录的深度摆放。地上的街坊是想象的。",
    },
    cities: [
      { id: "ming", name: "明 · 开封", when: "1368—1644", body: "1642 年大水灌城，退走时留下一层偏红的粉沙。揭开这层沙，是砖墙围着的明代街市。", aside: "州桥一处，明代桥面在今天路面下约 4.3 米。沙有多厚是示意。", more: "floods" },
      { id: "jin", name: "金 · 汴京", when: "1127—1233", body: "金人住进宋人的城。皇城北墙往北推，压住了北宋楼台的半边台基。", aside: "没有查到金代地面的埋深，这里放在宋、明之间。", more: "gates" },
      { id: "song", name: "北宋 · 东京", when: "960—1127", body: "汴河穿城而过，御街从州桥上跨过去，店铺朝街开门。", aside: "外城西墙外，约 8 米深处开始见到宋代文化层；墙里要到近 11 米。这里取 8 米。", more: "trench" },
      { id: "tang", name: "唐 · 汴州", when: "781—907", body: "坊墙夹着大街。这座城的北墙，后来成了东京内城的北墙。", aside: "今西门北边，唐代墙基在 11 到 11.4 米，再往下是生土。", more: "daliang" },
      { id: "liang", name: "战国魏 · 大梁", when: "前 364—前 225", body: "秦军引河水灌城，魏国就此亡了。到这一层，画面全凭想象。", aside: "大梁的城址至今没有找到。12 到 14 米是地方史的推测，没有探孔可以核对。", more: "daliang" },
    ],
    stack: { h: "填回去，就是那张有名的图", body: "一座城压着一座城，两千两百年，十三米。讲到开封的“城摞城”，画出来大致就是这样。", aside: "大水画了两次：前 225 年和 1642 年。" },
    apart: { h: "可是没有一处工地挖出过这张图", body: "擦掉画上去的，只留下记录里有深度的几块。它们不在一个地方，各从自己脚下的地面往下量。", aside: "三代城墙叠在一处的，只有今西门北：明清、北宋、唐。", more: "trench" },
    line: { h: "同样的深度，挖到的不是同一个朝代", body: "上下拖动红线，看每一处在这个深度挖到了什么。", label: "深度", zero: "从哪里量起", zeros: ["各从自己的地面量", "把宋代对齐"], why: ["空着的地方是没有记录，不是没有东西。", "把五处最早见到的宋代遗存摆到同一条线上，五处的地面就高低不齐了。它们离地面 3 到 11 米。"] },
    levels: [{ d: 0.6, name: "清" }, { d: 4.3, name: "明" }, { d: 6.2, name: "金", guess: true }, { d: 8, name: "北宋" }, { d: 11, name: "唐" }, { d: 13, name: "魏大梁", guess: true }],
  },
  en: {
    label: "Digging down",
    alt: "Kaifeng from a single spot: a Qing street above, and in front fifteen metres of earth cut open, with city walls, old roads, an arched bridge, a carved bank and a riverbed inside it. Scrolling lowers the ground and older cities appear.",
    today: {
      body: "Scroll down to dig down.",
      aside: "The cut is 15 m deep. Its walls, roads and bridge stand at the depths excavators recorded; the streets above are imagined.",
    },
    cities: [
      { id: "ming", name: "Ming Kaifeng", when: "1368–1644", body: "In 1642 a flood filled the city and left a sheet of reddish silt. Under it lie the streets of a brick-walled town.", aside: "At Zhou Bridge the Ming paving is about 4.3 m below the modern street. The thickness of the silt is only indicated.", more: "floods" },
      { id: "jin", name: "Jin Bianjing", when: "1127–1233", body: "The Jin moved into the Song city. Their palace wall, pushed north, sits on half of a Song platform.", aside: "No depth for the Jin ground was found; it is placed here between Song and Ming.", more: "gates" },
      { id: "song", name: "Song Dongjing", when: "960–1127", body: "The Bian River ran through it, the imperial avenue crossed on Zhou Bridge, and the shops opened on to the street.", aside: "Song deposits begin about 8 m down outside the west wall and nearly 11 m down inside it. The picture uses 8 m.", more: "trench" },
      { id: "tang", name: "Tang Bianzhou", when: "781–907", body: "Ward walls line the avenue. The city’s north wall later became the north wall of Dongjing’s inner city.", aside: "North of today’s west gate the Tang footing lies at 11 to 11.4 m, on natural soil.", more: "daliang" },
      { id: "liang", name: "Daliang of Wei", when: "364–225 BCE", body: "Qin turned a river into the city, and that was the end of Wei. At this level everything in the picture is imagined.", aside: "Daliang has never been located. A local history estimates 12 to 14 m; there is no borehole to check it against.", more: "daliang" },
    ],
    stack: { h: "Fill it in, and you have the famous picture", body: "City on city, 2,200 years in thirteen metres. Tell the story of Kaifeng and this is roughly what gets drawn.", aside: "Two floods are shown: 225 BCE and 1642." },
    apart: { h: "But no one has ever dug this picture up", body: "Rub out what was painted in and keep only the pieces with a recorded depth. They come from different places, each measured down from its own ground.", aside: "City walls of three periods lie one on another at only one spot, north of today’s west gate: Ming–Qing, Song and Tang.", more: "trench" },
    line: { h: "The same depth is not the same dynasty", body: "Drag the red line up and down to see what each place holds at that depth.", label: "Depth", zero: "Where to measure from", zeros: ["Each from its own ground", "Line up the Song"], why: ["A blank means no record, not that nothing is there.", "Put the first Song remains at five places on one line and the ground above them no longer agrees. They lie 3 to 11 m down."] },
    levels: [{ d: 0.6, name: "Qing" }, { d: 4.3, name: "Ming" }, { d: 6.2, name: "Jin", guess: true }, { d: 8, name: "Song" }, { d: 11, name: "Tang" }, { d: 13, name: "Daliang", guess: true }],
  },
};
