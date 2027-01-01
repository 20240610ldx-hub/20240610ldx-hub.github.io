/**
 * "How money wears thin": what governments have done when short of money, from the Roman denarius to today's debt.
 * Counts and estimates come from thinning-money-data.json, which tools/thin/build.py writes from the downloaded
 * datasets; figures typed from publications carry their source there and on the pages.
 */
import type { Study } from "../research";
import D from "./thinning-money-data.json";

const done = D.episodes.filter((e) => e.parts);
const market = D.by_era.market;

export const thinningMoney: Study = {
  slug: "thinning-money",
  field: "social",
  topic: "development",
  date: "2026-12-31",
  cover: { scene: "gv-rules", tone: "gray" },
  coverLabel: {
    zh: "一枚方孔圆钱的拓片旁，五道钱边一道比一道薄。",
    en: "Beside the rubbing of a round coin with a square hole, five coin edges grow thinner one after another.",
  },
  pages: ["overview", "download"],
  crowd: "folk",
  title: {
    zh: "钱是怎样变薄的：从罗马银币到现代国债",
    en: "How money wears thin: from Roman silver to modern debt",
  },
  dek: {
    zh: "政府缺钱时，有加税、借钱、掺铜、印钞几条路。罗马银币的银子掉了九成多，有记录的麦价只翻了一倍，随后稳了一百年，274 年以后才猛涨；两百年的债务数据里，1980 年以后的大幅降债，分项记账时多以基本财政盈余（不含利息）为最大单项。钱什么时候失控，看的不只是成色和债务。",
    en: "A government short of money can tax, borrow, debase or print. Rome’s silver coin lost over nine-tenths of its silver while the recorded price of wheat about doubled, then held for a century before leaping after 274; since 1980, counted item by item, the primary surplus (which excludes interest) has usually been the largest single item in large debt cuts. When money runs away, fineness and debt are not the whole story.",
  },
  period: { zh: "公元前 27 年—2026 年", en: "27 BC – 2026" },
  hero: [
    {
      text: { zh: "第纳尔从几乎纯银降到含银不到 5%，埃及的麦价到 274 年以后才跳了约十倍。", en: "The denarius went from nearly pure silver to under 5%; Egypt’s wheat price jumped about tenfold only after 274." },
      from: { zh: "发现 01 · 罗马", en: "Finding 01 · Rome" },
    },
    {
      text: { zh: `1980 年以后开始的 ${market.n} 段大幅降债，分项记账时 ${market.lead.primary} 段的最大单项是基本财政盈余（不含利息）；让结余先抵利息，则 ${market.lead_balance.growth} 段以增长为最大项。`, en: `Counted item by item, the primary surplus, which excludes interest, is the largest single item in ${market.lead.primary} of the ${market.n} large debt falls since 1980; net of interest, growth leads in ${market.lead_balance.growth}.` },
      from: { zh: "发现 03 · 化债", en: "Finding 03 · Paying down" },
    },
    {
      text: { zh: "货币每年增长超过一成时，通胀紧跟着上去；增长慢的时候，两者关系很松。", en: "When money grows by more than 10% a year, inflation follows closely; when it grows slowly, the link is loose." },
      from: { zh: "发现 04 · 货币与物价", en: "Finding 04 · Money and prices" },
    },
  ],
  intro: {
    before: { zh: "两千年里，政府缺钱时试过很多办法。本研究拆了", en: "For two thousand years governments short of money have tried many things. This study breaks down" },
    count: String(done.length),
    after: { zh: "段大幅降债，再回头看几次著名的钱变薄。", en: "large falls in public debt, and looks back at famous cases of money wearing thin." },
    tail: { zh: "下面从一枚银币说起。", en: "It begins with one silver coin." },
  },
  dots: {
    caption: { zh: `每个点是一段大幅降债，按分项记账时最大的单项分色（${done.length} 段）。`, en: `Each dot is one large fall in debt, coloured by its largest single item (${done.length}).` },
    unit: "段",
    key: [
      { tone: "sky", label: { zh: "基本盈余", en: "Primary surplus" } },
      { tone: "clay", label: { zh: "通胀", en: "Inflation" } },
      { tone: "olive", label: { zh: "经济增长", en: "Growth" } },
      { tone: "gray", label: { zh: "其他", en: "Other" } },
    ],
    groups: (["primary", "inflation", "growth", "other"] as const).map((k, i) => ({
      code: [
        { zh: "结余最大", en: "Surplus" },
        { zh: "通胀最大", en: "Inflation" },
        { zh: "增长最大", en: "Growth" },
        { zh: "其他", en: "Other" },
      ][i],
      n: done.filter((e) => e.lead === k).length,
      tone: (["sky", "clay", "olive", "gray"] as const)[i],
    })),
  },
  findings: [
    {
      id: "rome",
      title: { zh: "银子掉了九成多，麦价 274 年后才猛涨", en: "The silver went long before the price leapt" },
      deck: [
        { quote: { zh: "尼禄改制前的第纳尔含银约 98%，改制后约 82%；到 270 年代不到 5%。", en: "About 98% silver before Nero’s reform and 82% after it; under 5% by the 270s." }, source: { zh: "Butcher、Ponting 与 Haklai-Rotenberg", en: "Butcher & Ponting; Haklai-Rotenberg" } },
        { quote: { zh: "埃及麦价：165 年以前 8.1 德拉克马，166—249 年 17.2，250—274 年 16.6。", en: "Wheat in Egypt: 8.1 drachmas before 165, 17.2 in 166–249, 16.6 in 250–274." }, source: { zh: "Harper（2016）", en: "Harper (2016)" } },
      ],
      body: [{ zh: "有记录的价格没有随金属含量同步上涨：165 年以后翻了一倍，此后稳了一百年。价格断点出现在 274 年币制改革前后。埃及用自己的铸币，这里的价格只能代表一个行省。", en: "The recorded price did not rise in step with the falling metal: it about doubled after 165 and then held for a century. The break comes around the reform of 274. Egypt used its own coinage, so the price speaks for one province." }],
    },
    {
      id: "china",
      title: { zh: "锚没了，能撑多久看开支和回收", en: "Without an anchor, spending and take-back decided how long paper lasted" },
      deck: [{ quote: { zh: "元代纸钞的年发行额（折合中统钞）从 1260 年的 7.3 万锭到 1355 年的 4950 万锭。", en: "Yearly issues of Yuan notes, in Zhongtong terms, rose from 73 thousand ding in 1260 to 49.5 million in 1355." }, source: { zh: "Guan、Palma、Wu（2024），附表 A1", en: "Guan, Palma & Wu (2024), Table A1" } }],
      body: [{ zh: "宋、元的纸钱起初有限额、兑现或回收的办法，开支一大就守不住。明钞从一开始就很少回收。", en: "Song and Yuan notes began with quotas, redemption or ways of taking them back; heavy spending broke these. Ming notes were hardly taken back at all." }],
    },
    {
      id: "britain",
      title: { zh: "1980 年以后，单项最大的多是基本盈余", en: "Since 1980 the largest single item is mostly the primary surplus" },
      deck: [{ quote: { zh: `1980 年后开始的 ${market.n} 段大幅降债，分项记账时 ${market.lead.primary} 段的最大单项是基本财政盈余（不含利息）。`, en: `Counted item by item, the primary surplus, which excludes interest, is the largest single item in ${market.lead.primary} of the ${market.n} large reductions begun since 1980.` }, source: { zh: "本研究，IMF 长期财政数据", en: "This study, IMF long-run fiscal data" } }],
      body: [{ zh: `让结余先抵利息，则 ${market.lead_balance.growth} 段的最大项是经济增长。1940—1979 年开始的降债，账面上常由通胀打头，那离不开当时的管制。换阈值、价格指标和收支数据来源，分项记账的结论不变；换记法时哪里会变，报告里写明。`, en: `Net of interest, growth leads in ${market.lead_balance.growth} of them. In falls begun in 1940–79 the books often put inflation first, which depended on the controls of the time. Changing the thresholds, the price index or the source of the budget figures does not change the item-by-item result; the report shows where another way of counting does.` }],
    },
    {
      id: "money",
      title: { zh: "印得很快时，物价才紧跟着涨", en: "Prices track money only when it grows fast" },
      deck: [{ quote: { zh: "18 国的 244 个十年：货币年增不到 7% 时斜率 0.49；超过 10% 时 1.53。", en: "244 country-decades in 18 countries: a slope of 0.49 below 7% money growth, 1.53 above 10%." }, source: { zh: "本研究，JST 宏观历史数据库", en: "This study, JST Macrohistory Database" } }],
      body: [{ zh: "相关不等于因果；十年平均也抹掉了时间先后。", en: "A correlation, not a proof of cause; decade averages also erase which came first." }],
    },
  ],
  method: {
    lead: { zh: "数据从哪里来，降债的账怎样拆。", en: "Where the data came from and how the falls in debt were broken down." },
    steps: [
      {
        title: { zh: "钱币与史料", en: "Coins and texts" },
        body: [{ zh: "罗马成色用钻孔或溶解取样的化学分析，270 年代的两个数例外，取自综述、部分依据表面分析；中国材料引正史原文；金圆券汇价引美国外交文件里的电报，发行量与物价据张公权（1958）。", en: "Roman fineness from drilled or dissolved samples, except two figures for the 270s, taken from a survey and resting partly on surface analyses; Chinese cases from the dynastic histories; gold yuan rates from cables printed in Foreign Relations of the United States, note issue and prices from Chang Kia-ngau (1958)." }],
      },
      {
        title: { zh: "降债分段与拆账", en: "Cutting and splitting the falls" },
        body: [{ zh: "规则在计算前写定：从高点降 30 个百分点以上且降幅至少为高点的四分之一。每年的变化拆成利息、增长、通胀、基本盈余和其他。", en: "Rules fixed before computing: a fall of at least 30 points and a quarter of the peak. Each year’s change is split into interest, growth, inflation, primary balance and a remainder." }],
      },
    ],
  },
  caveat: {
    zh: "古代的价格和钱币成色来自不同地区、不同样本，不能当作同一种钱的时间序列；降债拆账是记账分解，不说明因果；今天部分用的是国际货币基金组织 2026 年 10 月的预测。本研究不构成投资建议。",
    en: "Ancient prices and coin analyses come from different places and samples and are not one series of one money; the split of debt changes is accounting, not causation; the part on today uses IMF forecasts of October 2026. Nothing here is investment advice.",
  },
  avail: { line: { zh: "图表数据可下载复核。", en: "The data behind the figures can be downloaded." } },
  closing: { statement: { zh: "钱变薄，常常是别的路走不通的结果。", en: "Money wears thin mostly when the other roads are shut." }, links: [] },
};
