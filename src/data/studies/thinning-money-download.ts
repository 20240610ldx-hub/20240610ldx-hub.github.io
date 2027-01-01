/** What the thinning-money download page offers (data/downloads.ts). The CSV files are written by
 *  tools/thin/export.py from the same JSON the pages read. */
import type { DownloadInfo } from "../downloads";

const base = "/data/research/thinning-money";
export const thinningMoneyDownload: DownloadInfo = {
  intro: [
    {
      zh: "这里是图表背后的数据：钱币成色与麦价，43 段大幅降债的拆账，18 国每十年的货币增速与通胀，九个国家 2026 年的利率、增速和财政余额，金圆券汇价，1937—1949 年中国的物价、发钞和财政，以及英国三百年的债务率。",
      en: "The data behind the figures: coin fineness and wheat prices, the split of 43 large falls in debt, money growth and inflation by decade for 18 countries, rates, growth and balances for nine countries in 2026, gold yuan exchange rates, China’s prices, notes and public finance in 1937–49, and three centuries of British debt.",
    },
    {
      zh: "古代数字从已发表的研究中转录，每行带出处；现代数字由脚本从国际货币基金组织、JST 宏观历史数据库和英格兰银行的公开文件计算。取数日期 2026 年 12 月 31 日。",
      en: "Ancient figures are transcribed from published studies, each row with its source; modern figures are computed by script from public files of the IMF, the JST Macrohistory Database and the Bank of England. Retrieved 31 December 2026.",
    },
  ],
  files: [
    {
      path: `${base}/debt_episodes.csv`,
      title: { zh: "大幅降债的拆账", en: "Large falls in public debt" },
      format: "CSV",
      about: { zh: "18 国 1816—2024 年符合规则的 43 段，其中 33 段可拆账。单位：国民收入的百分点。", en: "The 43 falls in 18 countries over 1816–2024 that meet the rule, 33 of them decomposed. In points of GDP." },
      fields: [
        ["iso, country, start, end", { zh: "国家与起止年份", en: "Country and years" }],
        ["debt_start, debt_end", { zh: "公债占 GDP 的百分比", en: "Gross public debt, per cent of GDP" }],
        ["interest, growth, inflation, primary, other", { zh: "各项对债务率变化的贡献；负数表示压低。数据不齐的段落留空", en: "Contribution of each term to the change; negative lowers debt. Blank where data are missing" }],
        ["lead, lead_net, lead_rg, lead_balance", { zh: "四种记法下最大的压低项：账面；利息与通胀合成实际利息；利息与名义增长合成 r−g；结余先抵利息", en: "Largest term pushing debt down under four counts: books; inflation netted against interest; interest against nominal growth (r − g); surplus against interest first" }],
      ],
    },
    {
      path: `${base}/money_inflation_decades.csv`,
      title: { zh: "货币增速与通胀（每十年）", en: "Money growth and inflation by decade" },
      format: "CSV",
      about: { zh: "由 JST 宏观历史数据库第 6 版计算，按该库许可（CC BY-NC-SA 4.0）分享。", en: "Computed from release 6 of the JST Macrohistory Database and shared under its licence (CC BY-NC-SA 4.0)." },
      fields: [
        ["iso, decade_start", { zh: "国家与十年的起点", en: "Country and first year of the decade" }],
        ["money_growth_pct, inflation_pct", { zh: "广义货币和消费价格的年均增速", en: "Average yearly growth of broad money and consumer prices" }],
      ],
    },
    {
      path: `${base}/roman_silver.csv`,
      title: { zh: "第纳尔含银量", en: "Silver in the denarius" },
      format: "CSV",
      about: { zh: "钻孔或溶解取样的测定结果，按时段给平均值和样本数。", en: "Averages from drilled or dissolved samples, with the number of coins." },
      fields: [
        ["year_mid, period", { zh: "时段中点与名称", en: "Middle and name of the span" }],
        ["silver_pct, coins", { zh: "含银百分比与取样枚数", en: "Silver, per cent, and coins sampled" }],
        ["study, source", { zh: "分析者与本研究读到的出处", en: "Analysts, and where this study read the figure" }],
      ],
    },
    {
      path: `${base}/wheat_egypt.csv`,
      title: { zh: "罗马埃及的麦价", en: "Wheat prices in Roman Egypt" },
      format: "CSV",
      about: { zh: "Harper（2016）给出的分期均值。", en: "Period averages reported by Harper (2016)." },
      fields: [["from, to, mean_drachmas, low, high, n", { zh: "时段、每阿塔巴均价、范围和条数（德拉克马）", en: "Span, mean price per artaba, range and number of prices (drachmas)" }]],
    },
    {
      path: `${base}/wheat_egypt_points.csv`,
      title: { zh: "单个麦价", en: "Single wheat prices" },
      format: "CSV",
      about: { zh: "从 Harper（2016）图 2 读出的 33 个价格。", en: "The 33 prices read from Harper (2016), Figure 2." },
      fields: [["year_ad, drachmas_per_artaba, source", { zh: "年份、每阿塔巴价格（德拉克马）、出处", en: "Year, price per artaba (drachmas), source" }]],
    },
    {
      path: `${base}/today_2026.csv`,
      title: { zh: "九个国家，2026 年", en: "Nine countries in 2026" },
      format: "CSV",
      about: { zh: "由 IMF 2026 年 10 月《世界经济展望》和《财政监测》计算。", en: "Computed from the IMF World Economic Outlook and Fiscal Monitor of October 2026." },
      fields: [
        ["debt_2025_pct, primary_2026_pct, net_interest_2026_pct", { zh: "2025 年末债务率、2026 年基本余额与净利息（占 GDP）", en: "Debt at end-2025; primary balance and net interest in 2026, per cent of GDP" }],
        ["net_interest_rate_pct, growth_nominal_pct", { zh: "净利息率（净利息支出÷上年末总债务）与名义增速", en: "Net interest rate (net interest over the previous year’s gross debt) and nominal growth" }],
        ["inflation_pct, real_net_rate_pct", { zh: "当年通胀与扣除通胀后的净利息率", en: "That year’s inflation and the net interest rate less it" }],
        ["stabilising_pct", { zh: "让债务率不变所需的基本余额（正数为盈余）", en: "Primary balance that would hold the ratio still (positive is surplus)" }],
      ],
    },
    {
      path: `${base}/gold_yuan_rates.csv`,
      title: { zh: "金圆券兑美元", en: "Gold yuan per US dollar" },
      format: "CSV",
      about: { zh: "《美国对外关系文件》所收电报中的汇价。", en: "Rates from cables printed in Foreign Relations of the United States." },
      fields: [["date, per_usd, market, frus_document", { zh: "日期、汇价、官价或市价、文件号", en: "Date, rate, official or market, document" }]],
    },
    {
      path: `${base}/china_gold_yuan_notes.csv`,
      title: { zh: "金圆券发行额", en: "Gold yuan notes" },
      format: "CSV",
      about: { zh: "转录自张公权（1958）表 26。", en: "Transcribed from Chang (1958), Table 26." },
      fields: [["date, notes_million_gold_yuan, official_per_usd, market_per_usd, source", { zh: "日期、发行额（百万元）、官价与市价", en: "Date, notes outstanding (millions), official and market rates" }]],
    },
    {
      path: `${base}/china_1948_49.csv`,
      title: { zh: "上海批发物价指数，1948—1949", en: "Shanghai wholesale prices, 1948–49" },
      format: "CSV",
      about: { zh: "张公权（1958）表 A-4。", en: "Chang (1958), Table A-4." },
      fields: [["date, shanghai_wholesale_index, base, source", { zh: "月份、指数（1937 年 1—6 月 = 100）、币种", en: "Month, index (January–June 1937 = 100), currency" }]],
    },
    {
      path: `${base}/china_finance_1937_48.csv`,
      title: { zh: "民国财政与发钞，1937—1948", en: "China’s public finance and notes, 1937–48" },
      format: "CSV",
      about: { zh: "张公权（1958）表 B-1 与 B-3；原表数字照录，1948 年为 1—6 月。", en: "Chang (1958), Tables B-1 and B-3, as printed; 1948 is January to June." },
      fields: [["year, spending_million_fabi, money_revenue, deficit_as_printed, land_tax_in_kind_value, notes_outstanding_year_end, source", { zh: "支出、货币收入、原表赤字、田赋征实折价、年末发行额（百万元法币）", en: "Spending, money revenue, printed deficit, grain tax value, notes at year end (million fabi)" }]],
    },
    {
      path: `${base}/britain_debt.csv`,
      title: { zh: "英国公债，1700—2024", en: "British public debt, 1700–2024" },
      format: "CSV",
      about: { zh: "1829 年以前取英格兰银行，1830 年以后取 IMF。", en: "Bank of England to 1829, the IMF from 1830." },
      fields: [["year, debt_pct_gdp", { zh: "年份与公债占 GDP 百分比", en: "Year and debt, per cent of GDP" }]],
    },
  ],
  steps: [
    { zh: "拆账规则见 tools/thin/RULES.md，计算见 tools/thin/debt.py；改阈值重跑即可复核结论是否变化。", en: "The rules are in tools/thin/RULES.md and the computation in tools/thin/debt.py; change the thresholds and rerun to see whether the results move." },
    { zh: "单个降债段的 primary 与 other 两列对财政数据来源很敏感（见报告里的美国例子），引用总体计数比引用单段可靠。", en: "The primary and other columns of a single fall depend on the fiscal source (see the United States example in the report); the tallies are safer to quote than one fall." },
    { zh: "古代数字分属不同钱种、地区和方法，不要连成一条线或相互换算。", en: "The ancient figures belong to different coins, places and methods; do not join them into one series or convert one into another." },
    { zh: "“其他”一项包括违约、重组、汇率重估、资产出售和数据不接缝，不要把它解释成某一种原因。", en: "“Other” holds default, restructuring, revaluation, asset sales and mismatches between sources; do not read it as one cause." },
  ],
  left: [
    { zh: "元代逐年发钞数。它是 Guan、Palma、Wu 整理的数据集，请从论文附表 A1 或其复现包取得。", en: "The yearly Yuan issues: they are the dataset compiled by Guan, Palma and Wu; take them from Table A1 or their replication package." },
    { zh: "罗马钱币的逐枚测定。Butcher 与 Ponting 的数据存于英国考古数据服务（ADS），下载须接受其条款。", en: "The coin-by-coin Roman analyses: Butcher and Ponting’s data are held by the Archaeology Data Service under its own terms." },
    { zh: "IMF、JST 和英格兰银行的原始表格。请从原机构下载，链接在报告里。", en: "The original IMF, JST and Bank of England tables: download them from their publishers, linked in the report." },
  ],
  version: { zh: "第 1 版 · 2026 年 12 月 31 日", en: "Version 1 · 31 December 2026" },
  bibtex: `@misc{lee2026thinning,
  author = {Lee, Dongxu},
  title  = {How money wears thin: from Roman silver to modern debt},
  year   = {2026},
  note   = {Version 1. Data retrieved 31 December 2026},
  url    = {https://20240610ldx-hub.github.io/en/research/thinning-money/download}
}`,
};
