/** The lost-works report in both languages, and how its sections are laid out on the long-form page. */
import type { Lang } from "../../i18n/ui";
import type { Analysis } from "./types";
import type { AnalysisLayout } from "./layout";
import { zh } from "./lost-works-zh";
import { en } from "./lost-works-en";

export const lostWorks: Record<Lang, Analysis> = { zh, en };

const FINDINGS = [
  ["han", "汉代六百多部书，传到今天的约一成，丢得很偏", "书单", "About a tenth of the Han list survives, and what went was not random", "The list"],
  ["school", "官学会断，被后人选来作注的本子才传下来", "师承", "Official schools died; the text a later commentator chose lived", "Teachers"],
  ["time", "丢得快慢差得很远：最初几百年丢掉大部分", "两次清点", "Most of the loss came in the first few centuries", "Two counts"],
  ["sui", "记过名字的个人文集，唐初朝廷书库里只剩一半", "梁有，亡", "The Tang court library held only half the individual collections on record", "Lost since the Liang"],
  ["count", "只剩一件的书有多少，能推出丢了多少种", "像数物种一样", "How many works survive in one copy says how many are gone", "Like species"],
  ["floor", "这个估计只能当下限", "什么时候会错", "The estimate is only a floor", "Where it fails"],
  ["tombs", "墓里挖出的书，很多不在书单上", "书单之外", "Many books from the tombs are not on the list", "Off the list"],
  ["even", "复本分得越匀，丢掉的书种越少", "复本", "Spread copies evenly and fewer books are lost", "Copies"],
  ["far", "分开放、放得远，常常比放得多更要紧", "分散", "Apart and far away often matters more than many", "Dispersal"],
  ["media", "每换一次介质，没人重抄的就停在原地", "换介质", "Each change of medium leaves behind what nobody copies", "Media"],
  ["purge", "有意的删除，专挑某一类内容", "删除", "Deliberate removal picks its targets", "Removal"],
  ["web", "网页丢得更快，越新越容易丢", "今天", "Web pages go faster, the newest fastest", "Today"],
  ["rules", "两边都成立的规律，和一条反过来的", "古今对照", "Rules that hold on both sides, and one that has turned round", "Then and now"],
] as const;

const layout = (lang: Lang): AnalysisLayout => ({
  intro: "why",
  patterns: [],
  setup: [],
  findings: FINDINGS.map(([id, zhH, zhK, enH, enK]) => ({ id, h: lang === "zh" ? zhH : enH, kicker: lang === "zh" ? zhK : enK })),
  after: ["doubt", "limits"],
  afterMeta: lang === "zh" ? { doubt: { h: "一个怀疑者会怎么说", kicker: "反方" }, limits: { h: "这项研究能说到哪一步", kicker: "局限" } } : { doubt: { h: "What a sceptic would say", kicker: "Objections" }, limits: { h: "How far this study goes", kicker: "Limits" } },
  appendix: ["a-ledger", "a-chao", "a-models", "a-sim", "a-data"],
  authors: [
    lang === "zh"
      ? "选题、框架与结论：Dongxu Lee。文献查找、数据处理、代码与初稿借助了 Anthropic 公司的 Claude。"
      : "Question, design and conclusions: Dongxu Lee. Literature search, data processing, code and first draft with help from Anthropic’s Claude.",
  ],
});

export const lostWorksLayout: Record<Lang, AnalysisLayout> = { zh: layout("zh"), en: layout("en") };
