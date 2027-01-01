/** The jokes brought before the court (figure 14): retold in our own words, each with its verdict and the evidence.
 *  true: the figures bear it out; half: partly; open: the evidence cannot settle it. */
import type { L } from "../research";

export interface Case {
  joke: L;
  src: L;
  /** what the joke claims, put as a sentence that can be checked */
  claim: L;
  verdict: "true" | "half" | "open";
  why: L;
  more?: [string, L];
}

export const CASES: Case[] = [
  {
    joke: { zh: "列车停了。勃列日涅夫拉上窗帘，自己前后摇晃，假装车还在开。", en: "The train stops. Brezhnev pulls down the curtains and rocks back and forth, pretending that it is moving." },
    src: { zh: "CIA 解密的苏联笑话汇编", en: "Declassified CIA list of Soviet jokes" },
    claim: { zh: "勃列日涅夫时期经济停下来了，只是在装作还在走。", en: "Under Brezhnev the economy stopped and only pretended to move." },
    verdict: "half",
    why: {
      zh: "停下来不对：1975 年以后人均 GDP 仍在增长，1975—1989 年年均约 1%。停住的是追赶，对美国的比值从 1975 年起一路下降。官方统计把增速说得更高，Khanin 重算的数字则低得多。",
      en: "It did not stop: output per head still grew by about 1% a year in 1975–89. What stopped was the catching up, with the ratio to the United States falling from 1975. Official figures put growth higher; Khanin’s recalculation puts it much lower.",
    },
    more: ["fig-guess", { zh: "看实测线", en: "See the series" }],
  },
  {
    joke: { zh: "“听说明天要下雪。”“这个队我可不排。”", en: "“Snow is due tomorrow.” “Well, that is one queue I’m not joining.”" },
    src: { zh: "Ben Lewis，Prospect，2006 转述（苏联阵营的经济笑话）", en: "As retold by Ben Lewis, Prospect, 2006 (a Soviet-bloc joke about the economy)" },
    claim: { zh: "店门口排长队，是因为东西生产不出来。", en: "The queues formed because not enough was produced." },
    verdict: "half",
    why: {
      zh: "以肉为例。按粮农组织口径，1985 年苏联人均肉类供应 65 公斤，是美国 110 公斤的六成，1961 年只有 40 公斤，产量并没有下降。店里买不到，还因为价格定得低、工资涨得快：钱追着肉跑。",
      en: "Take meat. On FAO figures the supply of meat in 1985 was 65 kg a head, 60% of the American 110 kg, and up from 40 kg in 1961, so production had not fallen. The empty shops also came from low fixed prices and fast-rising wages: money was chasing the meat.",
    },
    more: ["fig-ruler", { zh: "看肉和热量", en: "Meat and calories" }],
  },
  {
    joke: { zh: "我们是没有鱼的那家；没有肉的那家在马路对面。", en: "This is the shop with no fish. The shop with no meat is across the street." },
    src: { zh: "CIA 解密的苏联笑话汇编", en: "Declassified CIA list of Soviet jokes" },
    claim: { zh: "短缺是普遍的，不是一两样东西。", en: "Shortage was general, not a matter of one or two goods." },
    verdict: "true",
    why: {
      zh: "1990 年四机构研究说，国营商店里能找到的东西很少，以物易物和黑市扩散；估计超额流动性约 2500 亿卢布。货币工资 1989 年增 9.4%，官方零售价指数只增 2.0%。",
      en: "The 1990 study reported few goods in state shops, with barter and black markets spreading, and estimated excess money balances of about 250 billion roubles. In 1989 wages rose 9.4% and the official retail price index 2.0%.",
    },
    more: ["fig-budget", { zh: "看工资和物价", en: "Wages and prices" }],
  },
  {
    joke: { zh: "资本主义站在悬崖边上，共产主义很快就要超过它。", en: "Capitalism stands on the edge of the abyss, and communism will soon overtake it." },
    src: { zh: "Ben Lewis，Prospect，2006 转述", en: "As retold by Ben Lewis, Prospect, 2006" },
    claim: { zh: "苏联一直在向超过美国靠近。", en: "The Soviet Union was steadily closing on the United States." },
    verdict: "half",
    why: {
      zh: "1928 到 1975 年确实在靠近，比值翻了一倍，但从来没超过三分之一多一点；1975 年之后在后退。",
      en: "It was, from 1928 to 1975, when the ratio doubled, but it never got much past a third, and after 1975 it fell back.",
    },
    more: ["fig-levels", { zh: "看五国曲线", en: "See the five lines" }],
  },
  {
    joke: { zh: "要是科学家发明了共产主义，他们会先拿狗做实验。", en: "Had scientists invented communism, they would have tried it on dogs first." },
    src: { zh: "CIA 解密的苏联笑话汇编", en: "Declassified CIA list of Soviet jokes" },
    claim: { zh: "计划经济没有先小范围试错的机制。", en: "The planned economy had no way of trying things out on a small scale first." },
    verdict: "open",
    why: {
      zh: "苏联其实做过不少试点（如 1965 年前后的企业改革），问题是很少推得开、也常被收回。没有证据能量出“能不能试错”这件事，列在存疑里。",
      en: "The Soviet Union did run pilots, around the enterprise reforms of 1965 for instance; they seldom spread and were often withdrawn. There is no measure of an economy’s power to experiment, so the case stays open.",
    },
  },
];
