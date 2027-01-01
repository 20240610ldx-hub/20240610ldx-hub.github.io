/**
 * The words of the study's opening (components/soviet/Opening.astro) and the slips that are pinned to it. The jokes are
 * retold in our own words; where each comes from is given under the slip and again in the report's notes.
 */
import type { L } from "../research";

/** one line of narration per shot, in the order the stage takes them (scripts/soviet/opening.ts keys the camera to them) */
export const LINES: L[] = [
  {
    zh: "先讲个亚美尼亚电台笑话。听众问：人们常说共产主义已经出现在地平线上，什么叫地平线？电台答：一条想象中的线，你越走近，它越往后退。",
    en: "An Armenian Radio joke first. A listener asks: we are told communism is already on the horizon, so what is a horizon? Radio answers: an imaginary line that moves away as you approach it.",
  },
  {
    zh: "1928 年，第一个五年计划发车。苏联的人均产出是美国的 19%，九年后是 30%。代价里有 1932—33 年的大饥荒和 1937—38 年的大清洗，数以百万计的人死去。这一笔只记下来，不开玩笑。",
    en: "In 1928 the first five-year plan pulls out. Soviet output per head is 19% of the American level; nine years later, 30%. The price includes the famine of 1932–33 and the terror of 1937–38, with deaths in the millions. That is recorded here, and not joked about.",
  },
  {
    zh: "1941 年战争爆发，苏联死亡约两千七百万人。1946 年，比值退回两成。",
    en: "War comes in 1941 and costs about 27 million Soviet lives. By 1946 the ratio is back to a fifth.",
  },
  {
    zh: "1959 年夏天，美国在莫斯科办展览，搬来一间样板厨房。赫鲁晓夫对尼克松说：我们建国还不到 42 年，再过 7 年就和美国一样高，超过你们的时候会挥挥手。",
    en: "Summer 1959: an American exhibition in Moscow, with a model kitchen. Khrushchev tells Nixon: we have existed almost 42 years, in another 7 we will be level with America, and as we pass you we will wave.",
  },
  {
    zh: "1961 年的党纲写得更正式：在 1961—1970 这十年里，按人均产量超过美国。1970 年到了，比值是 37%。",
    en: "The Party Programme of 1961 puts it in writing: in the decade 1961–70 the USSR will pass the United States in output per head. In 1970 the ratio is 37%.",
  },
  {
    zh: "笑话里，列车开到勃列日涅夫手里就停了。他让人拉上窗帘、摇晃车厢，装作还在开。数据里，比值在 1975 年到顶，37.7%，此后一路往回走。",
    en: "In the joke the train stops under Brezhnev, who has the curtains drawn and the carriage rocked so that it seems to move. In the data the ratio peaks in 1975 at 37.7% and then slides back.",
  },
  {
    zh: "戈尔巴乔夫拉开窗帘，笑话里他还带头喊：没有铁轨了！油价腰斩，赤字滚大，商店货架空了。",
    en: "Gorbachev opens the curtains, and in the joke leads the cheering: there are no rails! The oil price halves, the deficit swells and the shelves empty.",
  },
  {
    zh: "1991 年 12 月 25 日晚，克里姆林宫降下红旗，升起俄罗斯的三色旗。",
    en: "On the evening of 25 December 1991 the red flag comes down over the Kremlin and the Russian tricolour goes up.",
  },
  {
    zh: "追得这么快的车，为什么会慢下来？慢下来为什么会散架？用同一把尺子量，两种制度到底跑成什么样？身后，还有一列车开了过来。",
    en: "Why did a train that gained so fast slow down? Why did slowing turn into breaking up? Measured with one ruler, how did the two systems run? And behind, another train is coming.",
  },
];

export interface Slip {
  /** shown while the opening's place is in [from, to) */
  from: number;
  to: number;
  text: L;
  src: L;
}
export const SLIPS: Slip[] = [
  {
    from: 0.0,
    to: 1.0,
    text: { zh: "“亚美尼亚电台”是苏联时代流传的一类问答笑话。", en: "“Armenian Radio” was a Soviet genre of question-and-answer jokes." },
    src: { zh: "流传版本很多，原始出处未考", en: "Many versions in circulation; no original source found" },
  },
  {
    from: 3.25,
    to: 4.0,
    text: { zh: "资本主义站在悬崖边上。共产主义很快就要超过它了。", en: "Capitalism stands at the edge of the abyss. Soon communism will overtake it." },
    src: { zh: "Ben Lewis 转述，Prospect，2006", en: "As retold by Ben Lewis, Prospect, 2006" },
  },
  {
    from: 4.2,
    to: 5.0,
    text: { zh: "赫鲁晓夫下令：把身后的铁轨拆下来，铺到前面去。", en: "Khrushchev orders: take up the track behind us and lay it in front." },
    src: { zh: "CIA 解密的苏联笑话汇编", en: "Declassified CIA list of Soviet jokes" },
  },
  {
    from: 6.2,
    to: 7.0,
    text: { zh: "肉为什么不够？向共产主义走得太快，牲口跟不上。", en: "Why is there no meat? We are marching to communism so fast the cattle cannot keep up." },
    src: { zh: "CIA 解密的苏联笑话汇编", en: "Declassified CIA list of Soviet jokes" },
  },
];
