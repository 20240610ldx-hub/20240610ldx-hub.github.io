/**
 * The water study (slug ai-water-energy), rebuilt: what a registry, the research index, the archive and the download
 * page need. The report is in data/analysis/water-account.ts, the numbers in water-account-data.json. These entries
 * take the place of the earlier ones built in city-measures.ts, which still carries the other feature.
 */
import type { Study } from "../research";
import type { Note } from "../records";

export const WATER_SLUG = "ai-water-energy";
const t = (zh: string, en: string) => ({ zh, en });

export const waterStudy: Study = {
  slug: WATER_SLUG,
  field: "natural",
  topic: "technology",
  date: "2026-12-31",
  cover: { scene: "board", tone: "gray" },
  title: t("一瓶水，还是五滴：AI 的用水账记在谁头上", "A bottle or five drops: whose water is it when AI answers"),
  dek: t(
    "AI 回答一个问题要用多少水？公开说法从 0.26 毫升到 519 毫升。沿着电流从晶体管查到水库，再走到地球夜面，看这笔账的大小取决于哪三个选择。",
    "How much water does one AI answer use? Public figures run from 0.26 to 519 millilitres. Follow the current from a transistor to a reservoir and out to the night side of the Earth, and see which three choices set the bill.",
  ),
  period: t("2012—2030（含展望）", "2012–2030, including projections"),
  hero: [
    { text: t("公开说法相差约两千倍：谷歌的中位提问 0.26 毫升，一封邮件的报道 519 毫升。", "Public figures differ two thousandfold: 0.26 mL for Google's median prompt, 519 mL for a reported email."), from: t("两个数字", "Two numbers") },
    { text: t("美国数据中心发电端耗水约是机房现场的十二倍。", "US data centres' electricity consumes about twelve times the water they do on site."), from: t("2023 年估算", "2023 estimate") },
    { text: t("同一座水库，八种记账办法，从每度 0 升到 3248 升。", "One reservoir, eight ways to keep the books: 0 to 3,248 litres per kWh."), from: t("水库分摊", "Reservoir allocation") },
    { text: t("换一条水库规则，两座机房里更省水的那座就换了人。", "Change the reservoir rule and the thriftier of two halls changes."), from: t("情景", "Scenario") },
  ],
  intro: {
    before: t("一项研究，", "One study, "),
    count: "23",
    after: t(" 份材料", " sources"),
    tail: t("从晶体管到水库。", "From transistor to reservoir."),
  },
  dots: { caption: t("资料来源", "Sources"), unit: "份", groups: [{ code: t("份资料", "sources"), n: 23, tone: "sky" }] },
  findings: [
    { id: "rules", title: t("水库规则决定名次", "The reservoir rule sets the ranking"), deck: [], body: [t("美国电网每度电耗水按全记、分摊、不记分别是 5.15、2.18 和 1.12 升。", "US grid water per kWh: 5.15 all charged, 2.18 shared, 1.12 none.")] },
    { id: "duel", title: t("规则还能换掉胜负", "It can change the winner"), deck: [], body: [t("两座假想机房，全记时冷却塔省水，分摊时风冷省水。", "Of two hypothetical halls, the tower saves water if all is charged, air cooling if shared.")] },
    { id: "marginal", title: t("决策要看多用的电", "Decisions need the extra power"), deck: [], body: [t("按本文的简化假定，新增负荷短期内由燃气满足，账面平均里的水电蒸发不会因此增加。", "On our simplifying assumption that new load is met by gas in the short run, hydro evaporation in the average does not grow.")] },
    { id: "label", title: t("水数字需要标签", "Water figures need labels"), deck: [], body: [t("任务、模型、是否算发电、地点时间、水库规则、平均或边际。", "Task, model, whether power counts, place and time, reservoir rule, average or marginal.")] },
  ],
  method: { lead: t("读原文、记口径、按公开表复算。", "Read the originals, record each boundary, recompute from published tables."), steps: [] },
  caveat: t(
    "全部数字来自公开报告、论文和官方统计，各自的年份、模型和边界不同。两座机房是假想情景；边际机组按燃气处理是简化。",
    "All numbers come from published reports, papers and official statistics with differing years, models and boundaries. The two halls are hypothetical; treating gas as the margin is a simplification.",
  ),
  avail: { line: t("下载数字、情景表与出处", "Numbers, scenarios and sources") },
  closing: { statement: t("看到“一瓶”或“五滴”，先找它的标签。", "Next time you see a bottle or five drops, look for the label."), links: [{ label: t("研究索引", "Research index"), href: "/research" }] },
  pages: ["overview", "download"],
};

export const waterNote: Note = {
  source: t("LBNL、IEA、爱尔兰统计局、EPA 等公开报告与数据，Google、Mistral 等公司披露，水库分摊研究。", "Reports and data from LBNL, the IEA, CSO Ireland and the EPA, disclosures by Google, Mistral and others, and work on reservoir allocation."),
  method: t("逐条读原文记下口径；按 Lee 等区域表重算三种水库规则；两座假想机房复算打平点。", "Each figure read at source with its boundary; three reservoir rules rebuilt from Lee et al.'s regional tables; the tie point of two hypothetical halls computed."),
  evidence: {
    fact: t("爱尔兰 2025 年数据中心用电占全国计量用电的 23%。", "In Ireland, data centres took 23% of metered electricity in 2025."),
    estimate: t("美国数据中心 2023 年发电端耗水约 8000 亿升，约为现场的十二倍。", "In 2023 US data centres' electricity consumed about 800 bn L of water, about twelve times their on-site use."),
    scenario: t("两座 1 兆瓦机房：蒸发全记时冷却塔省水，分摊时风冷省水。", "Two 1 MW halls: the tower saves water if all evaporation is charged, air cooling if shared."),
    judgment: t("责任账按经济用途分摊水库蒸发，决策账按新增负荷会调动和会新建的电源。", "Share reservoir evaporation by economic use for responsibility; for decisions, use the plants new load moves and builds."),
  },
};
