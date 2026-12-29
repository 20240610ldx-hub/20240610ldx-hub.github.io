/**
 * The report of the "where the operators went" study. Counts and estimates are read from
 * studies/switchboard-operators-data.json, which the study's script writes after checking that the
 * tables add up. Each source's reading depth is given in its note: read in full or in part, or seen
 * only as a search extract. Claims about today's AI are marked as causal, descriptive or forecast.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import D from "../studies/switchboard-operators-data.json";

const a = (href: string, text: string) => `<a href="${href}" rel="noopener">${text}</a>`;
const U = {
  wb110: "https://fraser.stlouisfed.org/title/change-manual-dial-operation-telephone-industry-6601",
  dol66: "https://eric.ed.gov/?id=ED015257",
  hearing: "https://archive.org/details/congress-automation-and-technological-change",
  fg: "https://doi.org/10.1093/qje/qjae005",
  fgdraft: "https://conference.nber.org/conf_papers/f152892.pdf",
  census58: "https://www2.census.gov/library/publications/1958/demographics/occupational-trends-1958.pdf",
  hsus: "https://www2.census.gov/library/publications/1975/compendia/hist_stats_colonial-1970/hist_stats_colonial-1970p1-chD.pdf",
  wb286: "https://fraser.stlouisfed.org/title/women-telephone-workers-changing-technology-5551",
  oews: "https://www.bls.gov/news.release/ocwage.t01.htm",
  oes12: "https://permanent.access.gpo.gov/websites/www.bls.gov/oes/2012/may/oes_nat.htm",
  oes99: "https://permanent.access.gpo.gov/lps1301/www.bls.gov/oes/1999/i_table1.pdf",
  sa98: "https://www2.census.gov/library/publications/1998/compendia/statab/118ed/tables/sasec13.pdf",
  tech: "https://www.census.gov/content/dam/Census/library/working-papers/2003/demo/techpaper2000.pdf",
  bessen: "https://www.imf.org/external/pubs/ft/fandd/2015/03/bessen.htm",
  nyt: "https://www.nytimes.com/1974/05/25/archives/article-9-no-title-terms-of-newspaper-contract-are-announced-here.html",
  whb: "https://www.whb.cn/zhuzhan/tj/20200527/350826.html",
  bj: "http://cn.obj.cc/article-9515-1.html",
  bj2: "http://mp.weixin.qq.com/s?__biz=MzA3MzU3MzU5NQ==&mid=2650974990&idx=1&sn=83bf582d38fbd14feea3fb7cf03a8d92",
  wh: "https://whfzg.org.cn/book/dfz/bookread/id/994/category_id/360551.html",
  wh2: "http://szfzg.wuhan.gov.cn/upload/book/20220518/cf4f2cfa4613fd8b6e80cbf0163dfd5f.pdf",
  mpt: "https://www.srrc.org.cn/article22223.aspx",
  cww: "http://zhuanti.cww.net.cn/news/html/2009/9/25/2009925848465575.htm",
  asia: "https://www.asiainfo.com/zh_cn/preview_content_4839.html",
  canaries: "https://digitaleconomy.stanford.edu/app/uploads/2026/08/Canaries_August2026.pdf",
  ladder: "https://cep.lse.ac.uk/pubs/download/dp2193.pdf",
  danes: "https://www.brookings.edu/articles/still-waters-rapid-currents-early-labor-market-transformation-under-generative-ai/",
  eig: "https://eig.org/ai-and-jobs-the-final-word/",
  anth1: "https://www.anthropic.com/research/labor-market-impacts",
  anth2: "https://www.anthropic.com/research/economic-index-december-2026-report",
  msft: "https://github.com/microsoft/working-with-ai",
};

const B = D.board, O = B.by_outcome, Y = D.one_year_later, I = D.incumbents, K = D.cohorts, P = D.peak;
const others = B.temporary + B.occasional;
const n0 = (x: number) => x.toLocaleString("en-US");
const s1 = (x: number) => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toFixed(1);
const m1 = (x: number) => Math.abs(x).toFixed(1);
type Est = { pp: number; lo?: number; hi?: number };
const est = (e: Est, zh: boolean) => (e.lo === undefined ? `${s1(e.pp)}${zh ? "（余数）" : " (remainder)"}` : zh ? `${s1(e.pp)}（${s1(e.lo)} 到 ${s1(e.hi!)}）` : `${s1(e.pp)} (${s1(e.lo)} to ${s1(e.hi!)})`);
const drop = (k: keyof typeof D.changes_within_segment) => String(Math.abs(D.changes_within_segment[k]));
type Row = [number, number, string, string, string];
const at = (o: keyof typeof D.series, y: number, seg: string) => (D.series[o] as Row[]).find((r) => r[0] === y && r[2] === seg)![1];

const KINDS = [
  ["retained", "留下", "Kept"],
  ["transferred", "调走", "Transferred"],
  ["resigned", "辞职", "Resigned"],
  ["laid_off", "被裁", "Laid off"],
] as const;
const listTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["去向", "正式工", "临时工", "替班", "合计"] : ["Outcome", "Regular", "Temporary", "Occasional", "All"],
    rows: [
      ...KINDS.map(([k, z, e]) => [zh ? z : e, n0(O[k].regular), n0(O[k].temporary), n0(O[k].occasional), n0(O[k].all)]),
      [zh ? "合计" : "Total", n0(B.regular), n0(B.temporary), n0(B.occasional), n0(B.total)],
    ],
    caption: zh
      ? "表 1. 1930 年 7 月 14 日割接前册上的接线员，后来各去了哪里（人）。替班的是结了婚、随叫随到的老接线员。来自妇女局公报 110 号第 6 页的表和正文，两处对得上。"
      : "Table 1. Operators on the books just before the change of 14 July 1930, and what became of them. The occasional ones were former operators, mostly married, who came in when called. From the table and text on page 6 of Women’s Bureau Bulletin 110, which agree.",
    num: [1, 2, 3, 4],
    total: true,
  },
});

const AGES = [
  ["all", "全部", "All"],
  ["16-20", "16—20 岁", "16–20"],
  ["21-25", "21—25 岁", "21–25"],
  ["26+", "26 岁以上", "26 and over"],
] as const;
const decadeTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["十年后", ...AGES.map((x) => x[1])] : ["Ten years later", ...AGES.map((x) => x[2])],
    rows: (
      [
        ["still_operator", "仍在电话公司做接线员", "Still an operator in the telephone industry"],
        ["other_telephone_job", "在电话公司做别的", "Another job in the telephone industry"],
        ["operator_elsewhere", "在别的行业做接线员", "Operator in another industry"],
        ["other_work_residual", "做其他工作", "Any other work"],
        ["not_working", "不工作", "Not working"],
      ] as const
    ).map(([k, z, e]) => [zh ? z : e, ...AGES.map(([g]) => est(I[g][k] as Est, zh))]),
    caption: zh
      ? "表 2. 城市改了自动，十年后每一种去向的比例变了多少（百分点），与没有改的城市相比。括号里是 95% 区间，由原表的标准误算出。五行相加为零；“做其他工作”是由另外四行推出来的余数，没有区间。据 Feigenbaum 与 Gross 的表 6、表 7。"
      : "Table 2. How much a change to dial moved the share in each outcome ten years later, in percentage points, against cities that had not changed. Brackets give 95% intervals worked out from the printed standard errors. The five rows sum to zero; “any other work” is what the other four leave, so it has no interval. From Tables 6 and 7 of Feigenbaum and Gross.",
    num: [1, 2, 3, 4],
    stack: true,
  },
});

const JOBS = [
  ["telephone operator", "接线员", "Telephone operator"],
  ["typist or secretary", "打字员、速记员和秘书", "Typist, stenographer, secretary"],
  ["restaurant", "餐馆", "Restaurant work"],
  ["beautician", "美容院", "Beauty parlour"],
  ["sales clerk", "店员", "Sales clerk"],
  ["office clerk", "其他文员", "Other office clerk"],
  ["office machines", "办公机器操作员", "Office-machine operator"],
] as const;
const COHORTS = ["16-18", "19-22", "23-25"] as const;
const cohortTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["有工作的人里，做这一行的比例", "16—18 岁", "19—22 岁", "23—25 岁"] : ["Share of those working who are in", "16–18", "19–22", "23–25"],
    rows: [
      ...JOBS.map(([k, z, e]) => [zh ? z : e, ...COHORTS.map((c) => { const j = K[c].jobs[k]; return j.se ? `${s1(j.pp)} (${j.se.toFixed(1)})` : "0.0"; })]),
      [zh ? "没有列出的职业（余数）" : "Jobs not listed (remainder)", ...COHORTS.map((c) => s1(K[c].unlisted))],
    ],
    caption: zh
      ? "表 3. 城市改了自动以后，年轻女性从事各种工作的比例变了多少（百分点），括号里是标准误。人群是在美国出生的白人女性，城市在 10 万人以下。据 Feigenbaum 与 Gross 的表 5；余数是我们算的。"
      : "Table 3. How the jobs held by young women shifted after a city went to dial, in percentage points, with standard errors in brackets. White women born in the United States, in cities of up to 100,000. From Table 5 of Feigenbaum and Gross; the remainder is our own sum.",
    num: [1, 2, 3],
    stack: true,
  },
});

const seg = (o: keyof typeof D.series, zh: boolean, list: [number, string][]) => list.map(([y, g]) => `${y}${zh ? "：" : ": "}${n0(Math.round(at(o, y, g) / 1000))}`).join(zh ? "；" : "; ");
const fourTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["职业", "普查，1910—1970", "人口调查，1983—2002", "雇主调查，1999—2025"] : ["Occupation", "Census, 1910–1970", "Household survey, 1983–2002", "Employer survey, 1999–2025"],
    rows: [
      [zh ? "接线员" : "Telephone operators", seg("operators", zh, [[1910, "A"], [1930, "A"], [1950, "B"], [1970, "B"]]), seg("operators", zh, [[1983, "C"], [2002, "C"]]), seg("operators", zh, [[1999, "D"], [2012, "D"], [2025, "D"]])],
      [zh ? "打字员" : "Typists", zh ? "没有单列" : "Not listed alone", seg("typists", zh, [[1983, "C"], [2002, "C"]]), seg("typists", zh, [[1999, "D"], [2012, "D"], [2025, "D"]])],
      [zh ? "银行柜员" : "Bank tellers", seg("tellers", zh, [[1950, "B"], [1970, "B"]]), seg("tellers", zh, [[1983, "C"], [2002, "C"]]), seg("tellers", zh, [[1999, "D"], [2012, "D"], [2025, "D"]])],
      [zh ? "排字工" : "Typesetters", seg("typesetters", zh, [[1910, "A"], [1930, "A"], [1950, "B"], [1970, "B"]]), zh ? "未查到" : "Not found", seg("typesetters", zh, [[1999, "D"], [2012, "D"], [2025, "D"]])],
    ],
    caption: zh
      ? "表 4. 美国四种职业的人数（千人）[^10]。每一列是一种统计，只能在同一格里前后比，不能横着接。雇主调查里，打字员含文字处理员；排字工对应的是印前技术员，范围更宽。1960 年分类下的 1950 年数与 1950 年分类略有出入。"
      : "Table 4. Numbers in four American occupations, in thousands[^10]. Each column is a different count: compare within a cell, not across. In the employer survey typists include word processors, and typesetters are represented by the wider group of prepress technicians. The 1950 figures here use the 1960 classification and differ slightly from the 1950 one.",
    stack: true,
  },
});

const sameTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["比什么", "接线员", "今天的 AI", "能不能比"] : ["What is compared", "Operators", "AI today", "Does it carry over?"],
    rows: zh
      ? [
          ["被换掉的是什么", "接通本地电话，这份工作的主要任务", "许多职业里的一部分任务", "不同"],
          ["范围和速度", "一城一夜，全国从 1919 年到 1978 年", "同时进入许多行业；最近一年，用 AI 的美国企业从 17% 到 25%[^13]", "不同"],
          ["谁来决定，有没有预告", "一家公司，提前两三年排好日程", "各家企业自己决定，没有共同的日程", "不同"],
          ["从哪里减人", "先停招正式工，等人自然离开", "工资单数据里，差距主要来自少招，不是多裁[^14]", "相像"],
          ["先碰到的是谁", "后来者少了岗位，没有少就业；在岗的年长者受损", "目前看到变化的是 22—25 岁，年长的看不出", "还不能下结论"],
          ["别处有没有新岗位", "办公室和餐馆当时都在招人", "说法不一", "不清楚"],
          ["能不能跟到同一批人", "能，隔十年的普查可以对上名字", "时间还不够", "现在比不了"],
        ]
      : [
          ["What was replaced", "Connecting local calls, the main task of the job", "Some of the tasks in many jobs", "No"],
          ["Reach and speed", "One city in one night; the whole network from 1919 to 1978", "Many industries at once; American firms using AI went from 17% to 25% in the past year[^13]", "No"],
          ["Who decides, and is there notice", "One company, with a timetable set two or three years ahead", "Each firm for itself, with no common timetable", "No"],
          ["Where the numbers are cut", "Hiring of regulars stops first, then people leave in the ordinary way", "In payroll data the gap comes mainly from less hiring, not more leaving[^14]", "Alike"],
          ["Who is touched first", "Newcomers lost openings but not employment; older incumbents lost out", "So far the change shows at ages 22–25 and not among older workers", "Too early to say"],
          ["Is there new work elsewhere", "Offices and restaurants were both hiring", "Accounts differ", "Unclear"],
          ["Can the same people be followed", "Yes, by matching names between censuses ten years apart", "Not enough time has passed", "Not yet"],
        ],
    caption: zh ? "表 5. 把接线员的历史拿来想今天的 AI，逐条看哪些能比。" : "Table 5. Setting the operators beside AI today, point by point.",
    stack: true,
  },
});

const evidenceTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["研究", "看的是谁", "看到什么", "性质"] : ["Study", "Whom it covers", "What it finds", "Kind"],
    rows: zh
      ? [
          ["Brynjolfsson 等，2026 年 8 月版[^14]", "美国 ADP 工资单，2022 年 11 月到 2026 年 6 月", "22—25 岁：接触 AI 最多的两档职业少 11%，最少的三档多 10%；整个年龄组少 1.9%。年长的没有这种差距", "观察"],
          ["Lambert、Schindler，2026 年 6 月[^15]", "美英加澳 2.43 亿次新聘用、4.07 亿条招聘广告，2017—2025 年", "单看 AI，新人占比降约 5 个百分点；和远程办公放在一起，AI 的作用常与零分不清，远程办公的作用仍在", "因果设计，靠平行趋势假定"],
          ["Humlum、Vestergaard，2026 年 10 月[^16]", "丹麦 2.5 万人的问卷接上行政记录，到 2024 年底", "收入和工时的平均变化，超过 2% 的可以排除；新人岗位在减少，用了 AI 的单位并没有减得更多", "因果设计，靠平行趋势假定"],
          ["Eckhardt、Goldschlag，2025 年 8 月[^17]", "美国人口调查，2022 年到 2025 年初", "失业率：接触 AI 最多的五分之一升 0.30 个百分点，最少的升 0.94", "观察"],
          ["Massenkoff、McCrory（Anthropic），2026 年 3 月[^18]", "美国人口调查，加上 Claude 的使用记录", "失业看不出变化；22—25 岁进入接触多的职业的机会比 2022 年低 14%，刚刚够得上统计显著", "观察"],
        ]
      : [
          ["Brynjolfsson and others, August 2026[^14]", "American ADP payrolls, November 2022 to June 2026", "Ages 22–25: down 11% in the two most exposed fifths of occupations, up 10% in the three least; the whole age group down 1.9%. No such gap among older workers", "Descriptive"],
          ["Lambert and Schindler, June 2026[^15]", "243 million hires and 407 million job ads in the US, UK, Canada and Australia, 2017–2025", "Taken alone, AI goes with a fall of about 5 points in the junior share of hires; taken with working from home, its part is often indistinguishable from zero while the other remains", "Causal design, resting on parallel trends"],
          ["Humlum and Vestergaard, October 2026[^16]", "25,000 Danish workers surveyed and linked to official records, to the end of 2024", "Average changes in pay and hours above 2% are ruled out; junior jobs are falling, but no faster at workplaces that took up AI", "Causal design, resting on parallel trends"],
          ["Eckhardt and Goldschlag, August 2025[^17]", "US household survey, 2022 to early 2025", "Unemployment rose 0.30 points in the most exposed fifth and 0.94 in the least", "Descriptive"],
          ["Massenkoff and McCrory (Anthropic), March 2026[^18]", "US household survey, with records of how Claude is used", "No visible change in unemployment; at ages 22–25 the rate of entry to exposed jobs is 14% below 2022, just barely significant", "Descriptive"],
        ],
    caption: zh ? "表 6. 五项公开研究，结论不一致，并列在这里。数字取自各文，口径不同，不能相加。" : "Table 6. Five public studies that do not agree, set side by side. The figures are each paper’s own, on different bases, and cannot be added.",
    stack: true,
  },
});

const zh: Analysis = {
  title: "接线员去了哪里：一份工作消失的时候，谁在名单上",
  dek: `自动交换机几乎换掉了一整个职业。同一件事，有人说正式工几乎没有裁员，有人说在岗的人十年后境况更差，有人说年轻人的就业没有受影响，还有人说接线员其实越来越多。四句话都有数据，因为它们数的不是同一批人。`,
  date: "2026 年 12 月",
  minutes: 15,
  blocks: [
    { h: "问题", id: "why" },
    `1930 年 7 月 14 日午夜，美国新英格兰一座近二十万人口的工业城市，全城的电话从人工交换改成了拨号。改之前，接线员坐在交换台前，看见一盏小灯亮起，就把塞绳插进那个插孔，问清要接哪里，再把另一头插进对方的插孔。改之后，拨号盘替她做了这件事。那天册上有 ${B.total} 名接线员[^1]。`,
    "这几年谈 AI 与工作，常有人提起接线员。她们之所以合适，是因为这份工作的主要任务被机器整个接了过去，而且留下了少见的好材料：有一座城市的逐人名单，有能把同一个人接到十年后的普查，也有一百多年的职业人数。",
    `“接线员去了哪里”其实是三个问题。当时<b>在岗的人</b>后来怎样？本来会去做接线员的<b>后来者</b>去了哪里？<b>这份工作</b>用了多久消失？三个问题的答案不一样，听上去甚至互相矛盾。这篇报告分开回答，最后再看哪些能拿来想今天的 AI。`,
    { slot: "board" },

    { h: "名单", id: "list" },
    `公司在 1927 年初就决定三年后改自动，并从那年 10 月起换了招人的办法：正式工走一个，不再补正式工，只招临时工顶上。来应聘的人要在申请表上签一条盖上去的说明，写着这份工作做不长；公司还派人到家里，向家长讲明白。最后半年来不及培训新手，又请回一批结了婚的老接线员替班[^1]。`,
    `所以到了那一夜，册上的 ${B.total} 人分成两类：${B.regular} 名正式工，${others} 名临时和替班的。`,
    { slot: "list" },
    listTable(true),
    `正式工裁了 ${O.laid_off.regular} 人，占 ${B.share_laid_off.regular}%；其余的人裁了 ${O.laid_off.temporary + O.laid_off.occasional} 人，占 ${B.share_laid_off.others}%。调走的 ${O.transferred.all} 人里，只有 2 人还留在本市。半年以后，留下的 ${O.retained.all} 人又因为正常辞职减到 249 人，不到割接前半年 547 人的一半。`,
    `要公平地说，这个安排事先讲明了，按报告的说法，被裁的人多数当时也不急着再找工作。可是一年以后，调查员找到了其中 ${Y.visited} 人，听到的就不全是这样。${Y.lost_time_reported} 人讲了失业的时间：${Y.lost_3m_plus} 人至少三个月没有活干，其中 ${Y.lost_10m_plus} 人十个月以上；做满全年的 ${Y.full_year} 人。离开电话公司、说了工资的 ${Y.outside_pay.n} 人里，${Y.outside_pay.less} 人挣得比以前少。1930 年夏天正是大萧条，难处有一部分来自这里。`,
    { quote: "I’ve walked and walked, looking for a job.", by: "一名被裁的接线员，1931 年前后，妇女局公报 110 号第 8 页（“我走啊走，一直在找工作。”）" },
    { h3: "同一张表，三十三年以后" },
    `1966 年，美国劳工部出了一份讲电话业技术与人力的报告，说接线员减少，几乎没有靠裁员，主要是因为流动大，每年约四分之一的人离开。它举了一个例子：某地 312 名正式接线员，只有 4 人因为割接被裁[^2]。报告没有写出处，但两个数与 1933 年那张表完全相同，应当就是同一座城市。`,
    `两个数都没有错。报告也提到公司会用临时工填空缺，只是没有说临时工裁了多少。表上另外 ${others} 个人，和其中被裁的 112 人，在转述里不见了。`,
    `工会数出来的又是另一个样子。1955 年，美国通信工人工会主席在国会作证，列出 1949 年底到 1954 年两个州的割接：密歇根有关的局原有 1,414 人，改完剩 273 人，裁了 761 人；俄亥俄原有 612 人，剩 278 人，裁了 189 人[^3]。把他念出的去向加起来，两州分别比总数少 ${D.union_1955.Michigan.unexplained} 人和 ${D.union_1955.Ohio.unexplained} 人，证词没有解释。这是工会的数，也没有分正式和临时。`,
    { note: "妇女局的名单是一座城市的观察，没有对照。它能说明减人是怎样安排的，不能说明各地都是这个比例。同一份公报里的第二座城市只改了约三分之一，61 名被裁的人同样全是半年内招来的临时工。", title: "这一节能说到哪一步" },

    { h: "十年后", id: "decade" },
    "要知道在岗的人后来怎样，得找到同一个人。美国的普查留下了姓名，可是女性结婚以后多半改姓，过去的办法接不上。Feigenbaum 与 Gross 借用公开的家谱资料，把 1920 年和 1930 年的女接线员接到十年后的普查，再拿住在同一片街区、年龄和家庭情况相近的其他职业妇女作对照。比较的是两类城市：十年里改了自动的，和没有改的[^4]。",
    { slot: "decade" },
    `没有改的城市里，接线员十年后仍在电话公司接线的比例，比对照妇女高 ${I.all.base_still_operator_over_controls} 个百分点。改了的城市里，这个数少了 ${m1(I.all.still_operator.pp)}，约三分之一。`,
    decadeTable(true),
    `少掉的 ${m1(I.all.still_operator.pp)} 个百分点里，约有一半对应着不工作的增加。年长的更明显：26 岁以上的人原本最可能一直做下去，改自动以后，仍做接线员的少了 ${m1(I["26+"].still_operator.pp)}，不工作的多了 ${m1(I["26+"].not_working.pp)}。年轻的方向相同，但区间宽，21—25 岁一组跨过零。`,
    "转到电话公司别的岗位，或者去别的行业继续接线，都只接住了很小一部分。",
    `还在工作的人，工作也变差了一些。没有改的城市里，老接线员十年后所在的职业，通常的收入比对照妇女的职业高约 8%；改了以后，这个差距缩小了约 6 个百分点。落到更低收入档的比例，高出 ${D.incumbents_pay.lower_decile_pp.est} 个百分点（${D.incumbents_pay.lower_decile_pp.lo} 到 ${D.incumbents_pay.lower_decile_pp.hi}）。这里量的是职业通常的收入，不是她们各自挣了多少。`,
    {
      side: "“不工作”不等于“失业”。当时很多妇女婚后离开工作，改没改自动都一样；研究比的是两类城市之差。作者也看了结婚和生育，没有找到能解释这个差别的明显变化。",
      title: "边注 · 不工作是什么意思",
    },

    { h: "后来的人", id: "cohort" },
    "一座城市改了自动，十六到二十五岁的年轻女性里做接线员的，马上少了 50% 到 80%，以后也没有回来。这里说的是在美国出生的白人女性，当时的接线员绝大多数从她们当中招。接线员流动很大，有的公司内部文件说一年要走四成，所以一个岗位背后是好几个人的机会[^4]。",
    `可是她们有工作的比例没有跟着降。16—18 岁的估计是 ${s1(K["16-18"].working.pp)} 个百分点（${s1(K["16-18"].working.lo)} 到 ${s1(K["16-18"].working.hi)}），19—22 岁 ${s1(K["19-22"].working.pp)}，23—25 岁为零。上学、结婚、生孩子的比例也看不出变化。`,
    { slot: "cohort" },
    cohortTable(true),
    "少掉的接线员岗位，大致由打字、秘书和餐馆的工作补上。各个年龄不一样：19—22 岁的多去做打字员和秘书，收入与接线员相近；16—18 岁的更多去了餐馆和美容院，收入低一些。",
    "这里还有一层。论文另外查了别的人受没受影响：打字和秘书的总人数在增长，多半装得下新来的人；餐馆的总人数没有明显增加，年轻白人女性多出来的位置，可能有一部分原来是黑人女性的。这个估计只在 10% 的水平上显著，作者也说要小心看[^4]。",
    "两项结果放在一起，就是这段历史最常被引用的一句话：<b>代价主要由当时在岗的人承担，后来的人绕了过去</b>。这句话有一个前提：旁边正好有别的门开着。二三十年代，办公室对女职员的需求一直在涨。",

    { h: "这份工作本身", id: "occupation" },
    `如果只看人数，会得到一个很不一样的故事。普查里的接线员，1920 年 ${n0(at("operators", 1920, "A"))} 人，1930 年 ${n0(at("operators", 1930, "A"))} 人，1940 年退到 ${n0(at("operators", 1940, "A"))} 人，1950 年又升到 ${n0(at("operators", 1950, "A"))} 人[^5]。此后继续增加，1970 年是 42.1 万人[^6]，在我们查到的普查里最多。`,
    { slot: "occupation" },
    `同一时期，贝尔系统的拨号电话从 1920 年的约 3% 到 1930 年的 32%、1940 年的 60%，六十年代中期接近全部[^4]。自动化快完成的时候，接线员反而最多。原因有三个。`,
    {
      list: [
        "<b>电话多了。</b>妇女局 1963 年估计，如果拨号电话停在 1921 年的水平，1960 年电话业要用 75 万以上的接线员，实际用了 22.5 万[^7]。",
        "<b>难接的还要人接。</b>自动交换先换掉的是本地电话。长途、查号、报警，很长时间仍靠人。",
        `<b>交换台搬了家。</b>1920 年，电话公司以外的接线员只占 ${D.where_the_boards_were["1920"].elsewhere_pct}%，1940 年占 ${D.where_the_boards_were["1940"].elsewhere_pct}%[^4]。拿 1960 年的普查减去电话业的人数，约 ${D.outside_by_difference["1960"]}% 在医院、旅馆和各家公司的总机上。`,
      ],
    },
    { slot: "boards" },
    `电话公司里的接线员 1953 年到顶，29 万人，十年后剩 18.9 万人[^2]。全国的总数又撑了近二十年，然后也垮下来。普查按同一套分类重算，1990 年 23.9 万人，2000 年 16.6 万人[^8]。雇主调查里，2012 年 13.6 万人，2025 年 ${n0(P.y2025)} 人[^9]，约为 1970 年的 ${P.y2025_pct_of_peak}%。这几个数口径不同，只能看大概。`,
    `贝尔系统 1919 年装上第一处自动局，1978 年改完最后一处，前后 ${D.timeline.years} 年。从第一处自动局算起，职业人数减到最多时的一半，用了七十多年。在一座城市里，同样的事只要一夜，或者按招工算，三年。`,
    { note: "普查、人口调查和雇主调查的口径不同，所以图上分段画，段与段之间不连。1999 年雇主调查数出 29.9 万名接线员，比同期人口调查多出一倍上下，断口就有这么大。", title: "人数怎样接" },

    { h: "另外三种工作", id: "others" },
    "接线员是一种走法。查数据以前，我们先定下另外三种一起看：打字员、银行柜员、排字工。",
    { slot: "others" },
    fourTable(true),
    `<b>打字员</b>接住过不少本来会去接线的姑娘，后来自己也被接走了。这一次没有一台机器专门来做打字员的事，是每个人的桌上都有了键盘，活散给了所有人。雇主调查里，1999 年到 2025 年少了 ${drop("typists D 1999-2025")}%。`,
    `<b>银行柜员</b>常被用来说明“机器多了，人也多了”。Bessen 的说法是：一家城市支行需要的柜员从 1988 年的 20 人降到 2004 年的 13 人，开一家支行便宜了，城市支行多了 43%，所以取款机铺开时柜员没有减少[^11]。这在当时站得住，雇主调查里 1999 年到 2012 年还多了 ${drop("tellers D 1999-2012")}%。只是故事没有停在那里：2012 年到 2025 年，柜员少了 ${drop("tellers D 2012-2025")}%。用同一个例子，讲到哪一年，结论就不一样。`,
    "<b>排字工</b>从 1930 年到 1960 年一直在十八九万人上下，照相排版和电脑来了以后才垮。1974 年，纽约几家报纸与印刷工会谈成一笔交换：报社可以随意使用自动排版，名单上约 1,800 名排字工得到终身雇用的保证[^12]。这也是一份名单。写在上面的人保住了工作，后来的人没有名单可上。",
    "四种工作放在一起，看不出一条统一的规律。能说的是，人数在十年二十年里没有减少，不等于以后也不会减少。",

    { h: "拿来想 AI", id: "today" },
    "先说清楚：历史类比不是预测。能做的是一条一条看，哪些像，哪些不像。",
    sameTable(true),
    { slot: "today" },
    { h3: "现在看到了什么" },
    "关于年轻人的就业，2025 年以来的研究说法不一。",
    evidenceTable(true),
    "第一项和第二项的分歧还没有解决。斯坦福的作者用了第二项研究的远程办公指标再算一遍，说差距基本还在；第二项的作者用自己的数据，得出相反的结论。难处在于，接触 AI 多的职业，往往也正是容易远程办公的职业；第二项研究给出的等级相关是 0.77。",
    "这里有一处与接线员的历史相像。工资单数据里，接触 AI 多的职业少了年轻人，而 22—25 岁这个年龄组的总就业大致持平。岗位少了，人没有明显少了工作，当年的后来者也是这样。但这项研究只描述，不能说是 AI 造成的；它的主分析也只数全职雇员，作者说加上兼职和临时工，结果大体一样。",
    "还有一处不像。当年的代价落在在岗的年长者身上，今天的数据里，年长者看不出变化。也许真的不同，也许只是还没有到时候。接线员的结果，是隔了十年、把同一个人找回来才知道的。",
    { h3: "暴露度说的是什么" },
    "有几项研究给各种职业打分，看 AI 能碰到其中多少任务。微软根据对话记录算出的分数里，电话接线员是 0.34，在 785 种职业里排第 30；总机接线员 0.30，排第 96[^19]。这不是说三成接线员会被替代。这份工作在 2025 年只剩 3 万多人，机器早已来过一回，现在的分数说的是剩下的那部分任务。",
    "Anthropic 的最新报告说，总的失业和工资里还看不到 AI 的影响，年轻人在接触多的职业里减少得更多，它没有给出数字[^13]。Anthropic 是 AI 公司，数据来自自己产品的用户；协助这项研究的 AI 助手也是它的产品，读者可以把这一点考虑进去。",
    { h3: "可以带走的三个问法" },
    {
      list: [
        "<b>数的是谁？</b>有人说“几乎没有裁员”，就问临时工、外包和没有续约的人算不算在内。",
        "<b>看到哪一年？</b>柜员在 2012 年是一个好消息，在 2025 年不是。",
        "<b>旁边的门开着吗？</b>后来的姑娘就业没有减少，是办公室和餐馆接住了她们，餐馆的位置还可能是别人让出来的。今天有没有这样的门，现有的数据答不了。",
      ],
      ordered: true,
    },

    { h: "中国的情形", id: "china" },
    "全国有过多少话务员，我们没有找到正式出版的数字，所以这里不拿美国的数来推，只写查到的几处。",
    "起步并不晚，收尾很晚。武汉的市内电话 1934 年就有了自动局，最后一台人工磁石交换机到 1985 年底才拆，在新沟镇，只有 50 门[^20]。全国的情况，据 2009 年的一篇回顾，改革开放以前约有三分之一的市内电话和长途要靠人工接，1995 年才基本完成从人工网到自动网的过渡[^21]。1997 年 8 月，邮电部宣布县以上城市都用上了程控交换[^21]。",
    "长途台消失得快得多。武汉的人工长途台 1988 年扩到 69 席，1994 年剩 8 席；经人工接续的长途，1986 年占 86%，1989 年占 64%[^20]。北京的 113 长途台，七十年代末到九十年代初最盛，话务员最多时 700 多人，2003 年人工长途电路全部关闭[^22]。",
    "人去了哪里，只找到一篇回忆文章：从 1994 年底起话务量急降，先是几十人下岗待业三个月，后来被安排到传达室、宿舍值班室和食堂，也有一批去了寻呼台，又做起话务员；到 2003 年，近 500 人都已转岗，或者“离岗休养”[^23]。另一篇文章也说几百名话务员全部转岗，没有细节，两篇未必各有来历。这是单位内部的安排，与美国那张名单不是一回事。",
    "剩下的 114 查号台，现在也碰上了 AI。2025 年 4 月，一家软件公司说，它给天津联通做的系统试运行时，“系统过滤率超过80%”。这是厂商自己的说法，没有解释过滤率怎样算，也没有讲话务员有多少、去了哪里[^24]。",

    { h: "能说到哪一步", id: "limits" },
    {
      list: [
        "<b>已经证实的。</b>1930 年那座城市 534 人的去向；普查和劳工统计里的人数；割接后本地接线员大幅减少。二十处改自动的电话局里，几乎全部改成拨号的有 15 处，接线员从 3,379 人减到 1,291 人[^4]。",
        "<b>有可信对照的估计。</b>在岗者十年后的去向，后来者的就业。主要来自 10 万人以下的城市；作者用大城市另算过后来者，结果相近；在岗者没有看到同样的核对。在岗者的样本是能在家谱上找到的人，作者用加权作了校正。",
        "<b>推断。</b>1966 年报告引的就是 1933 年那座城市；1960 年约四成接线员在电话公司以外，这是拿两种统计相减得到的。",
        "<b>不清楚的。</b>被裁的临时工十年后怎样；全中国有过多少话务员；今天接触 AI 多的职业里，没有招进来的年轻人去了哪里。1980 年普查的接线员人数也没有查到。",
      ],
    },
    "论文的数字取自作者 2021 年 7 月的会议稿，正式版 2024 年发表。正式版里能查到的几处（在业的全部估计、仍做接线员的基数、8 个和 7 个百分点的表述），与会议稿一致；其余没有逐格对过。",

    { h: "规则与改动", id: "rule" },
    "规则写在下载文件之前。写的时候，检索摘录里已经看到过一部分数，包括论文的主要估计、名单的总数和普查的几个年份，规则里都列了出来。那以后才算的，是各职业在哪一年到顶、什么时候减半，以及各段统计之间的断口。",
    {
      list: [
        "三种影响各用各的材料。职业人数不用来推断个人去向。",
        "分类分段使用，增减百分比只在一段里算。",
        "“减半”指第一次低于最高值的一半，只有普查年份时写成范围；“几乎消失”指不到最高值的十分之一。",
        "去向表加不到总数的，写出差额。",
        "AI 的研究只收 2025 年以后公开、能读到原文或作者说明的，看到下降的和看不到的都收。",
        "事先押了一句可以被推翻的话：从第一处自动局到职业人数减半，用了 50 年以上，而在一座城市里减少只要一两年。结果没有推翻它。",
      ],
    },
    "主要改动有两处。拨号电话比例的曲线是规则写定以后加的，从论文的图上读出。另外，原来打算用国际电信联盟 1929 年期刊里的一个数，作为上海的话务员人数。检索结果说那是上海的，翻到原页，写的是一个欧洲国家的电话局，已经删去。",

    { h: "材料", id: "sources" },
    `人数来自${a(U.census58, "普查局《1900—1950 年职业趋势》")}、${a(U.hsus, "《美国历史统计》第 D 章")}、${a(U.sa98, "《统计摘要》1998 年版")}、${a(U.tech, "普查局 2003 年分类对照报告")}，以及劳工统计局的雇主调查（${a(U.oes99, "1999")}、${a(U.oes12, "2012")}、${a(U.oews, "2025")}）。这些都是美国联邦政府出版物。电话业的人数见${a(U.dol66, "劳工部 1966 年报告")}表 1。拨号电话的比例从 Feigenbaum 与 Gross 会议稿的图 1 读出，1930 年和 1940 年与正文写的 32%、60% 相同。`,
    "全部材料读到 2026 年 12 月 29 日为止。",
  ],
  notes: [
    `${a(U.wb110, "Ethel L. Best（1933），The Change from Manual to Dial Operation in the Telephone Industry")}，美国劳工部妇女局公报 110 号，第 4—9 页。读了全文，名单表核对过扫描页。`,
    `${a(U.dol66, "Technology and Manpower in the Telephone Industry, 1965–75")}，劳工部人力研究公报 13 号，1966 年，表 1 与第 17—18 页。读了相关章节。`,
    `${a(U.hearing, "Joseph A. Beirne 的证词")}，国会自动化与技术变革听证会，1955 年 10 月 25 日，第 343 页。读了相关段落，没有核对他提到的表 9 和表 10。`,
    `${a(U.fg, "Feigenbaum、Gross（2024），Answering the Call of Automation")}，<i>Quarterly Journal of Economics</i> 139(3)。文中数字取自${a(U.fgdraft, "2021 年 7 月的会议稿")}：表 2、表 4—8、图 1，以及附录转载的劳工统计局 1932 年的表。`,
    `${a(U.census58, "Kaplan、Casey（1958），Occupational Trends in the United States, 1900 to 1950")}，表 6。核对过扫描页。`,
    `${a(U.hsus, "Historical Statistics of the United States, Colonial Times to 1970")}，系列 D 182、351、355、382。核对过扫描页。`,
    `${a(U.wb286, "Women Telephone Workers and Changing Technology")}，妇女局公报 286 号，1963 年。读了相关段落。`,
    `${a(U.tech, "美国普查局（2003），The Relationship Between the 1990 Census and Census 2000 Industry and Occupation Classification Systems")}，表 9。`,
    `劳工统计局职业就业与工资统计，${a(U.oews, "2025 年 5 月")}与${a(U.oes12, "2012 年 5 月")}：总机接线员（43-2011）与电话接线员（43-2021）之和。`,
    `${a(U.sa98, "Statistical Abstract of the United States 1998")}，表 672；2002 年数取自劳工统计局年平均表。`,
    `${a(U.bessen, "Bessen（2015），Toil and Technology")}，国际货币基金组织《金融与发展》52(1)。按他给的两个数相乘，城市支行的柜员总数约为原来的 ${Math.round(D.bessen_check * 100)}%，接近持平。`,
    `${a(U.nyt, "《纽约时报》1974 年 5 月 25 日")}。只读到检索摘录。`,
    `${a(U.anth2, "Anthropic Economic Index report: Undercurrents")}，2026 年 12 月 15 日。读了网页全文；企业使用 AI 的比例为该报告所引。`,
    `${a(U.canaries, "Brynjolfsson、Chandar、Chen，Canaries in the Coal Mine?")}，2026 年 8 月版。读了正文主要章节。`,
    `${a(U.ladder, "Lambert、Schindler（2026），The Broken Ladder")}，伦敦政治经济学院经济绩效中心讨论文件 2193。读了摘要和引言。`,
    `${a(U.danes, "Humlum、Vestergaard（2026），Still waters, rapid currents")}，布鲁金斯学会，2026 年 10 月 6 日。读了作者的说明，没有读论文。`,
    `${a(U.eig, "Eckhardt、Goldschlag（2025），AI and Jobs: The Final Word (Until the Next One)")}，Economic Innovation Group。读了网页全文。`,
    `${a(U.anth1, "Massenkoff、McCrory（2026），Labor market impacts of AI")}，Anthropic，2026 年 3 月 5 日。读了网页全文。`,
    `${a(U.msft, "Tomlinson 等，Working with AI")} 公布的分数表，2026 年 12 月 29 日的版本；名次是我们排的。早先版本的分数和名次不同。`,
    `${a(U.wh, "《武汉市志简明读本》长途电话")}与${a(U.wh2, "《武汉市志（1980—2000）》通信技术")}。网站当时打不开，只读到检索摘录。`,
    `${a(U.cww, "通信世界网 2009 年 9 月 25 日的回顾")}，引工业和信息化部材料；${a(U.mpt, "吴基传访谈")}，原载《人民邮电报》。读了两篇全文，前一篇网页编码有误，按残存文字辨认。`,
    `${a(U.whb, "《“113”长途台揭秘》")}，京报网，2020 年 5 月 27 日，文汇网转载。读了全文。`,
    `${a(U.bj, "《声来最难忘：长话拨通先要甜美转接》")}。只读到检索摘录，原发报刊没有查到。另一篇是${a(U.bj2, "《细说北京长话大楼40年》")}，也只读到摘录。`,
    `${a(U.asia, "亚信科技 2025 年 4 月 21 日新闻稿")}。`,
  ],
};

const en: Analysis = {
  title: "Where the operators went: when a job disappears, who is on the list",
  dek: "Automatic switching replaced almost an entire occupation. Some say hardly a regular operator was laid off; some that those at the board were worse off ten years later; some that young women’s employment was untouched; and some that there were more and more operators. Each has figures behind it, because each counts different people.",
  date: "December 2026",
  minutes: 15,
  blocks: [
    { h: "The question", id: "why" },
    `At midnight on 14 July 1930, a manufacturing city of nearly 200,000 in New England changed all its telephones from manual working to the dial. Until then an operator sat before a switchboard, saw a small lamp light, put a cord into the jack beside it, asked for the number and put the other end into the jack of the person called. From then on a dial did it for her. That night there were ${B.total} operators on the books[^1].`,
    "Operators come up often when people talk about AI and work. They suit the purpose, since a machine took over the main task of their job outright. They also left unusually good records: a list of names from one city, censuses in which the same woman can be found ten years apart, and more than a century of headcounts.",
    "“Where did the operators go?” is really three questions. What happened to the <b>people at the board</b>? Where did the young women go who <b>would have come after them</b>? And how long did <b>the job itself</b> take to disappear? The answers differ, and can sound as if they contradict one another. This report takes them one at a time, and then asks what carries over to AI.",
    { slot: "board" },

    { h: "The list", id: "list" },
    "The company decided early in 1927 to change over in three years’ time, and from that October it hired differently. When a regular operator left, no regular took her place; a temporary did. Applicants signed a clause stamped on the form saying the job would not last, and someone from the company called at their homes to explain it to their parents. In the last six months, with no time to train beginners, it brought back former operators, mostly married, to fill in[^1].",
    `So on the night itself the ${B.total} were of two kinds: ${B.regular} regulars, and ${others} temporary or occasional.`,
    { slot: "list" },
    listTable(false),
    `Of the regulars, ${O.laid_off.regular} were laid off, or ${B.share_laid_off.regular}%. Of the others, ${O.laid_off.temporary + O.laid_off.occasional} were, or ${B.share_laid_off.others}%. Only 2 of the ${O.transferred.all} transferred stayed in the city. Six months later ordinary resignations had brought the ${O.retained.all} who were kept down to 249, less than half of the 547 on the books six months before the change.`,
    `In fairness, the terms had been made plain, and the report says most of those laid off were in no hurry for another job. A year later an investigator found ${Y.visited} of them and heard a more mixed account. Of these, ${Y.lost_time_reported} described the time they had lost: ${Y.lost_3m_plus} had been without work for at least three months, ${Y.lost_10m_plus} of those for ten or more, and ${Y.full_year} had worked the whole year. Of ${Y.outside_pay.n} who had left the telephone company and gave their pay, ${Y.outside_pay.less} earned less than before. The summer of 1930 was the start of the Depression, which accounts for part of this.`,
    { quote: "I’ve walked and walked, looking for a job.", by: "An operator who was laid off, about 1931. Women’s Bureau Bulletin 110, p. 8" },
    { h3: "The same table, thirty-three years on" },
    "In 1966 the Labor Department published a report on technology and staffing in the telephone industry. Operators had been reduced with hardly any layoffs, it said, chiefly because about a quarter of them left every year. It gave an example: in one community, out of 312 regular operators, only 4 had to be laid off because of the change to dial[^2]. No source is given, but both numbers are exactly those of the table published in 1933, and the city is almost certainly the same.",
    `Neither number is wrong. The report does mention that companies filled vacancies with temporary workers; it does not say how many of them were laid off. The other ${others} people in the table, and the 112 of them who lost their jobs, dropped out in the retelling.`,
    `The union counted differently again. In 1955 the president of the Communications Workers of America gave Congress figures for exchanges converted in two states between late 1949 and 1954. In Michigan 1,414 employees became 273, with 761 laid off; in Ohio 612 became 278, with 189 laid off[^3]. The outcomes he listed fall short of the totals by ${D.union_1955.Michigan.unexplained} and ${D.union_1955.Ohio.unexplained}, which the testimony does not explain. These are a union’s figures, and they do not separate regular from temporary staff.`,
    { note: "The Women’s Bureau list describes one city, with nothing to compare it to. It shows how the cuts were arranged, not that the proportions were the same everywhere. In the bulletin’s second city, where about a third of the telephones changed over, all 61 of those laid off were again temporary staff hired in the previous six months.", title: "How far this section goes" },

    { h: "Ten years on", id: "decade" },
    "To learn what became of the women at the board, one has to find the same women again. The census recorded names, but most women changed theirs on marriage and older methods lost them. Feigenbaum and Gross used public family trees to link women who were operators in 1920 and 1930 to the census ten years later, and matched them with women in other jobs who lived in the same few streets and were alike in age and family. They then compared cities that went over to dial in the decade with cities that did not[^4].",
    { slot: "decade" },
    `Where nothing changed, the share of operators still working a telephone company’s board ten years later was ${I.all.base_still_operator_over_controls} percentage points above the matched women. Where the dial came, that figure was ${m1(I.all.still_operator.pp)} lower, or about a third.`,
    decadeTable(false),
    `About half of those ${m1(I.all.still_operator.pp)} points is matched by a rise in not working. It shows most among the older women, who had been the likeliest to stay for good: at 26 and over, the share still operating fell by ${m1(I["26+"].still_operator.pp)} points and the share not working rose by ${m1(I["26+"].not_working.pp)}. For the younger ones the direction is the same but the intervals are wide, and at 21–25 the interval includes zero.`,
    "Other jobs in the telephone company, or a switchboard in another industry, took in very few.",
    `Those who still worked had also slipped a little. Where nothing changed, former operators were in occupations that usually paid about 8% more than those of the matched women; the dial took about 6 points off that lead. The share who had moved to a lower-paying group of occupations was ${D.incumbents_pay.lower_decile_pp.est} points higher (${D.incumbents_pay.lower_decile_pp.lo} to ${D.incumbents_pay.lower_decile_pp.hi}). This measures what an occupation usually paid, not what each woman earned.`,
    {
      side: "Not working is not the same as unemployed. Many women left work on marriage in those years, dial or no dial; what the study measures is the difference between the two kinds of city. The authors also looked at marriage and children and found no clear change that would explain it.",
      title: "Note · What “not working” means",
    },

    { h: "Those who came after", id: "cohort" },
    "When a city went over to dial, the number of women aged 16 to 25 working as operators fell at once by 50 to 80% and did not recover. This refers to white women born in the United States, from whom most operators were hired. Turnover was heavy, as high as 40% a year in one internal company memorandum, so each post stood for the chances of several women[^4].",
    `The share of them with work did not follow. At 16–18 the estimate is ${s1(K["16-18"].working.pp)} points (${s1(K["16-18"].working.lo)} to ${s1(K["16-18"].working.hi)}), at 19–22 it is ${s1(K["19-22"].working.pp)}, and at 23–25 it is zero. Nor is there a visible change in the shares at school, married or with children.`,
    { slot: "cohort" },
    cohortTable(false),
    "Typing, secretarial work and restaurants roughly made up for the lost places at the switchboard, though not alike at every age. Women of 19 to 22 mostly became typists and secretaries, which paid about as well. Those of 16 to 18 went more to restaurants and beauty parlours, which paid less.",
    "There is something more here. The paper also asked whether other people were affected. Typing and secretarial work was growing, and could mostly take the newcomers in. Restaurant work as a whole did not clearly grow, and some of the places gained by young white women may have been lost by Black women. That estimate is significant only at the 10% level, and the authors advise caution[^4].",
    "Put together, the two results give the sentence most often quoted from this history: <b>the cost fell mainly on those already in the job, and those who came later found a way round</b>. It holds on a condition, which is that other doors were open. Through these decades offices wanted more and more women clerks.",

    { h: "The job itself", id: "occupation" },
    `A headcount tells a very different story. The census found ${n0(at("operators", 1920, "A"))} operators in 1920 and ${n0(at("operators", 1930, "A"))} in 1930; the number slipped to ${n0(at("operators", 1940, "A"))} in 1940 and rose to ${n0(at("operators", 1950, "A"))} in 1950[^5]. It went on rising to 421,000 in 1970[^6], the most in any census we found.`,
    { slot: "occupation" },
    "Over the same years the share of Bell telephones with a dial went from about 3% in 1920 to 32% in 1930, 60% in 1940 and nearly all by the mid-1960s[^4]. Operators were at their most numerous when automation was all but complete. Three things explain it.",
    {
      list: [
        "<b>There were more calls.</b> In 1963 the Women’s Bureau estimated that, had dialling stayed where it was in 1921, the telephone industry would have needed more than 750,000 operators in 1960. It had 225,000[^7].",
        "<b>The hard calls still needed someone.</b> Automatic switching first took over local calls. Long distance, directory enquiries and emergencies stayed with people for a long time.",
        `<b>The boards moved.</b> In 1920 only ${D.where_the_boards_were["1920"].elsewhere_pct}% of operators worked outside the telephone companies; in 1940 it was ${D.where_the_boards_were["1940"].elsewhere_pct}%[^4]. Taking the industry’s own count from the 1960 census leaves about ${D.outside_by_difference["1960"]}% at the switchboards of hospitals, hotels and offices.`,
      ],
    },
    { slot: "boards" },
    `Inside the telephone companies operators peaked at 290,000 in 1953 and were down to 189,000 ten years later[^2]. The national total held for almost two decades more and then gave way too. On a single classification, the census has 239,000 in 1990 and 166,000 in 2000[^8]. The survey of employers has 136,000 in 2012 and ${n0(P.y2025)} in 2025[^9], about ${P.y2025_pct_of_peak}% of the 1970 figure. These counts are made on different bases and give only the broad picture.`,
    `The Bell System opened its first dial office in 1919 and converted its last manual one in 1978, ${D.timeline.years} years in all. Counting from that first office, the occupation took more than seventy years to fall to half its peak. In a single city the same thing took one night or, going by the hiring, three years.`,
    { note: "The census, the household survey and the survey of employers count differently, so the chart draws them as separate lines with gaps between. In 1999 the employers’ survey counted 299,000 operators, roughly twice what the household survey showed at about that time. That is how wide the gaps are.", title: "Joining the counts" },

    { h: "Three other jobs", id: "others" },
    "Operators went one way. Before looking at any data we chose three more occupations to set beside them: typists, bank tellers and typesetters.",
    { slot: "others" },
    fourTable(false),
    `<b>Typists.</b> Typing took in many of the young women who might have been operators, and was later taken over in its turn. No machine came to do the typist’s job as such. Everyone got a keyboard, and the work was spread among them all. In the employers’ survey the number fell ${drop("typists D 1999-2025")}% between 1999 and 2025.`,
    `<b>Bank tellers</b> are the usual example of more machines and more people too. In Bessen’s account an urban branch needed 20 tellers in 1988 and 13 in 2004, which made branches cheaper to run; there came to be 43% more of them in cities, and tellers did not decrease as cash machines spread[^11]. That held at the time, and the employers’ survey shows ${drop("tellers D 1999-2012")}% more tellers in 2012 than in 1999. The story went on, though: between 2012 and 2025 their number fell ${drop("tellers D 2012-2025")}%. What the example proves depends on the year it stops.`,
    "<b>Typesetters</b> stood at 180,000 to 190,000 from 1930 to 1960 and gave way only when photographic and computer setting arrived. In 1974 several New York newspapers struck a bargain with the printers’ union: the papers could automate as they pleased, and about 1,800 named printers were guaranteed work for life[^12]. That, too, was a list. Those on it kept their jobs, and for those who might have followed there was no list to be on.",
    "The four do not follow one rule. What can be said is that a job which has not shrunk in ten or twenty years may still do so.",

    { h: "Thinking about AI", id: "today" },
    "A historical comparison is not a forecast. What it allows is to go through the points one by one and ask which are alike.",
    sameTable(false),
    { slot: "today" },
    { h3: "What has been seen so far" },
    "Studies of young people’s employment since 2025 do not agree.",
    evidenceTable(false),
    "The first two are in open disagreement. The Stanford authors ran their figures again with the other study’s measure of remote work and report that the gap largely remains; the other two, with their own data, find the opposite. The difficulty is that the jobs most exposed to AI are often the ones easiest to do from home; the second study puts the rank correlation at 0.77.",
    "One thing here resembles the operators. In the payroll data the exposed occupations have fewer young people, while employment for the 22–25 age group as a whole is about level. Places went, and people are not clearly out of work, which is also how it was for those who came after the operators. But that study describes, and does not claim that AI is the cause. Its main analysis also counts only full-time employees; the authors say that adding part-time and temporary staff gives much the same result.",
    "Another thing does not resemble them. The cost then fell on older women already in the job, and today’s figures show nothing among older workers. The difference may be real, or it may be too soon. What happened to the operators is known only because someone went and found the same women ten years later.",
    { h3: "What an exposure score says" },
    "Several studies score occupations by how many of their tasks AI can touch. In Microsoft’s, worked out from records of conversations, telephone operators score 0.34 and rank 30th of 785 occupations; switchboard operators score 0.30 and rank 96th[^19]. That does not mean a third of them will be replaced. Under 40,000 people did either job in 2025. The machine has been through once already, and the score describes the tasks that are left.",
    "Anthropic’s latest report says AI has not visibly affected overall unemployment or pay, and that junior employment has fallen more in exposed occupations, without giving a figure[^13]. Anthropic is an AI company and its data come from the users of its own product. The AI assistant that helped with this study is also its product, and readers may wish to bear that in mind.",
    { h3: "Three questions to take away" },
    {
      list: [
        "<b>Who is being counted?</b> When someone says there were hardly any layoffs, ask whether temporary staff, contractors and people whose terms were not renewed are included.",
        "<b>Up to which year?</b> Bank tellers were good news in 2012 and are not in 2025.",
        "<b>Are other doors open?</b> The young women who came later were taken in by offices and restaurants, and in restaurants perhaps at someone else’s cost. Whether there are such doors now, the data so far cannot say.",
      ],
      ordered: true,
    },

    { h: "In China", id: "china" },
    "We found no published figure for how many operators China had. American numbers are not used to fill the gap, and only what was found is set down here.",
    "The start was not late, but the end was. Wuhan had automatic local telephones from 1934, and the last manual board, with 50 lines in the town of Xingou, was taken out only at the end of 1985[^20]. For the country as a whole, a review published in 2009 says about a third of local and long-distance calls were still connected by hand before the reforms of the late 1970s, and that the passage from a manual to an automatic network was largely complete in 1995[^21]. In August 1997 the ministry announced that every city of county rank and above had computer-controlled exchanges[^21].",
    "The long-distance desks went much faster. Wuhan’s was enlarged to 69 positions in 1988 and had 8 in 1994; calls put through by hand were 86% of the long-distance total in 1986 and 64% in 1989[^20]. Beijing’s desk, reached by dialling 113, was at its height from the late 1970s to the early 1990s, with over 700 operators at most. By 2003 all its manual circuits had been closed[^22].",
    "On where the people went we found one reminiscence. Traffic dropped sharply from the end of 1994. A first few dozen were laid off for three months and then found places in the gatehouse, the dormitory office and the canteen; some went to a paging service and became operators again. By 2003 nearly 500 had been moved to other work or put on what was called rest leave[^23]. Another article also says that several hundred operators were all moved to other work, without details, and the two may share a source. These were arrangements inside one employer, unlike the American list.",
    "The directory-enquiry desk that remains, 114, has now met AI as well. In April 2025 a software company said that the system it built for Tianjin Unicom had a “filter rate” above 80% in trial running. That is the supplier’s own claim. It does not say how the rate is worked out, how many operators there were or where they went[^24].",

    { h: "How far this goes", id: "limits" },
    {
      list: [
        "<b>Established.</b> What became of the 534 in one city in 1930; the counts in the census and labour statistics; the sharp fall in local operators after a change to dial. Of twenty exchanges surveyed at the time, 15 went almost wholly to dial, and their operators fell from 3,379 to 1,291[^4].",
        "<b>Estimated against a credible comparison.</b> Where the women at the board were ten years later, and employment among those who came after. Both come mainly from cities of up to 100,000. For those who came after, the authors report similar results in large cities; for those at the board we saw no such check. The women followed are those who could be found in family trees, which the authors correct for by weighting.",
        "<b>Inferred.</b> That the 1966 report was quoting the city of the 1933 bulletin; and that about four operators in ten worked outside the telephone companies in 1960, which comes from subtracting one kind of count from another.",
        "<b>Not known.</b> How the temporary staff who were laid off fared ten years later; how many operators China ever had; where the young people are who have not been hired into the jobs most exposed to AI. Nor did we find the census count of operators for 1980.",
      ],
    },
    "The paper’s figures are taken from its authors’ conference draft of July 2021; the final version appeared in 2024. Where the final version could be checked (all the estimates for still working, the base rates for still operating, and the statements of 8 and 7 points) it agrees with the draft. The rest has not been compared cell by cell.",

    { h: "The rule and what changed", id: "rule" },
    "The rule was written before any file was downloaded. By then search extracts had already shown some of the numbers, among them the paper’s main estimates, the totals of the list and several census years, and the rule says so. What was worked out afterwards is when each occupation peaked and halved, and how wide the gaps are between one count and the next.",
    {
      list: [
        "Each of the three effects uses its own material. Headcounts are not used to infer where a person went.",
        "Classifications are used in segments, and percentage changes are worked out only within one.",
        "“Halved” means the first time a count falls below half its peak, given as a range where only census years exist; “almost gone” means below a tenth.",
        "Where a table of destinations falls short of its total, the gap is printed.",
        "Studies of AI are included only if public since 2025 and readable in the original or in the authors’ own account, whether or not they find a decline.",
        "One statement was put down beforehand that the data could have overturned: that the occupation took more than 50 years from the first dial office to fall by half, while in a single city the fall took a year or two. It was not overturned.",
      ],
    },
    "There were two main changes. The curve of telephones with a dial, read off a figure in the paper, was added after the rule was written. And one number was dropped: a 1929 journal of the international telegraph union was to have supplied the number of operators in Shanghai. A search result said the figure was Shanghai’s; the page itself turned out to describe the telephone service of a European country.",

    { h: "Materials", id: "sources" },
    `The counts come from the Census Bureau’s ${a(U.census58, "Occupational Trends, 1900 to 1950")}, ${a(U.hsus, "Historical Statistics of the United States, chapter D")}, the ${a(U.sa98, "Statistical Abstract for 1998")}, the Bureau’s ${a(U.tech, "2003 paper on classifications")}, and the Bureau of Labor Statistics survey of employers (${a(U.oes99, "1999")}, ${a(U.oes12, "2012")}, ${a(U.oews, "2025")}). All are publications of the United States government. Figures for the telephone industry are in Table 1 of the ${a(U.dol66, "Labor Department’s 1966 report")}. The share of telephones with a dial was read off Figure 1 of the conference draft by Feigenbaum and Gross; for 1930 and 1940 the readings match the 32% and 60% given in their text.`,
    "Everything was read by 29 December 2026.",
  ],
  notes: [
    `${a(U.wb110, "Ethel L. Best (1933), The Change from Manual to Dial Operation in the Telephone Industry")}, Women’s Bureau Bulletin 110, US Department of Labor, pp. 4–9. Read in full; the list checked against the scanned page.`,
    `${a(U.dol66, "Technology and Manpower in the Telephone Industry, 1965–75")}, Manpower Research Bulletin 13, US Department of Labor, 1966, Table 1 and pp. 17–18. Relevant sections read.`,
    `${a(U.hearing, "Testimony of Joseph A. Beirne")}, hearings on Automation and Technological Change, US Congress, 25 October 1955, p. 343. Relevant passages read; his Tables 9 and 10 were not checked.`,
    `${a(U.fg, "Feigenbaum and Gross (2024), Answering the Call of Automation")}, <i>Quarterly Journal of Economics</i> 139(3). Figures here are from the ${a(U.fgdraft, "conference draft of July 2021")}: Tables 2 and 4–8, Figure 1, and the Bureau of Labor Statistics table of 1932 reproduced in its appendix.`,
    `${a(U.census58, "Kaplan and Casey (1958), Occupational Trends in the United States, 1900 to 1950")}, Table 6. Checked against the scanned page.`,
    `${a(U.hsus, "Historical Statistics of the United States, Colonial Times to 1970")}, series D 182, 351, 355 and 382. Checked against the scanned pages.`,
    `${a(U.wb286, "Women Telephone Workers and Changing Technology")}, Women’s Bureau Bulletin 286, 1963. Relevant passages read.`,
    `${a(U.tech, "US Census Bureau (2003), The Relationship Between the 1990 Census and Census 2000 Industry and Occupation Classification Systems")}, Table 9.`,
    `Bureau of Labor Statistics, Occupational Employment and Wage Statistics, ${a(U.oews, "May 2025")} and ${a(U.oes12, "May 2012")}: switchboard operators (43-2011) plus telephone operators (43-2021).`,
    `${a(U.sa98, "Statistical Abstract of the United States 1998")}, Table 672; the 2002 figures are from the Bureau of Labor Statistics annual averages.`,
    `${a(U.bessen, "Bessen (2015), Toil and Technology")}, <i>Finance &amp; Development</i> 52(1), International Monetary Fund. Multiplying his two figures puts tellers in urban branches at about ${Math.round(D.bessen_check * 100)}% of where they began, which is close to level.`,
    `${a(U.nyt, "The New York Times, 25 May 1974")}. Seen only as a search extract.`,
    `${a(U.anth2, "Anthropic Economic Index report: Undercurrents")}, 15 December 2026. Web version read in full; the share of firms using AI is as cited there.`,
    `${a(U.canaries, "Brynjolfsson, Chandar and Chen, Canaries in the Coal Mine?")}, version of August 2026. Main sections read.`,
    `${a(U.ladder, "Lambert and Schindler (2026), The Broken Ladder")}, Centre for Economic Performance Discussion Paper 2193, London School of Economics. Abstract and introduction read.`,
    `${a(U.danes, "Humlum and Vestergaard (2026), Still waters, rapid currents")}, Brookings, 6 October 2026. The authors’ account was read, not the paper.`,
    `${a(U.eig, "Eckhardt and Goldschlag (2025), AI and Jobs: The Final Word (Until the Next One)")}, Economic Innovation Group. Web version read in full.`,
    `${a(U.anth1, "Massenkoff and McCrory (2026), Labor market impacts of AI")}, Anthropic, 5 March 2026. Web version read in full.`,
    `Scores published with ${a(U.msft, "Tomlinson and others, Working with AI")}, as they stood on 29 December 2026; the ranking is ours. Earlier versions gave other scores and ranks.`,
    `${a(U.wh, "Wuhan gazetteer, concise edition, on long-distance calls")}, and ${a(U.wh2, "the volume for 1980–2000 on communications technology")}, in Chinese. The site could not be reached and these were seen only as search extracts.`,
    `${a(U.cww, "A review of 25 September 2009")} citing the industry ministry, and ${a(U.mpt, "an interview with the former minister Wu Jichuan")}, both in Chinese. Both read; the first page is badly encoded and was made out from what remains.`,
    `${a(U.whb, "Beijing Daily’s website, 27 May 2020")}, as reprinted by Wenhui; in Chinese. Read in full.`,
    `${a(U.bj, "A reminiscence of the Beijing long-distance desk")}, in Chinese. Seen only as a search extract; where it first appeared was not found. The other article is ${a(U.bj2, "a history of the Beijing long-distance building")}, also seen only as an extract.`,
    `${a(U.asia, "AsiaInfo press release, 21 April 2025")}, in Chinese.`,
  ],
};

export const switchboard: Record<Lang, Analysis> = { zh, en };

export const switchboardLayout: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    leadSub: "从 1930 年一座城市的 534 人名单说起，再用把同一批人接到十年后的研究、一百多年的职业人数，和 2025 年以来的 AI 研究，分开回答三个常被混在一起的问题。",
    stats: [
      { num: `${O.laid_off.regular} / ${B.regular}`, lbl: "正式工被裁", sub: `临时和替班的是 112 / ${others}` },
      { num: `${s1(I["26+"].not_working.pp)}`, lbl: "26 岁以上十年后不工作，百分点", sub: `95% 区间 ${s1(I["26+"].not_working.lo)} 到 ${s1(I["26+"].not_working.hi)}` },
      { num: "42.1 万", lbl: "1970 年的接线员，查到的普查里最多", sub: "那时贝尔的电话几乎全是拨号" },
      { num: `${(P.y2025 / 1e4).toFixed(1)} 万`, lbl: "2025 年还在做的人", sub: `约为 1970 年的 ${P.y2025_pct_of_peak}%，口径不同` },
    ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: "研究档案",
    setupTitle: "三本账怎样分开记",
    setup: [
      "在岗者、后来者和整个职业，各用各的材料：逐人的名单和连接两次普查的研究，按城市比较的研究，以及普查和劳工统计的人数。哪一本账也不替另一本作证。",
      "规则写在下载文件之前。去向表的每一行每一列都加过总数，加不到的写出差额。",
      { note: "“割接”指一座城市或一个电话局从人工交换改成拨号；“在岗者”指割接时已经在做接线员的人；“后来者”指割接以后才到工作年龄的人；“接触 AI 多”指一种职业里 AI 能碰到的任务多，不等于会被替代。", title: "几个说法" },
    ],
    findings: [
      { id: "list", kicker: "1930 年的名单", h: "裁员几乎全落在临时工身上，后来的转述只提正式工" },
      { id: "decade", kicker: "同一批人", h: "十年后，在岗的人更少留在这一行，年长的更多不再工作" },
      { id: "cohort", kicker: "后来的人", h: "接线的岗位少了，年轻女性的就业没有少" },
      { id: "occupation", kicker: "这份工作", h: "自动化五十年，人数才到顶；再过五十年，几乎没有了" },
      { id: "others", kicker: "另外三种工作", h: "打字员、柜员、排字工，各有各的走法" },
      { id: "today", kicker: "今天的 AI", h: "减人的办法相像，结局还不能比" },
    ],
    after: ["china", "limits"],
    afterMeta: {
      china: { kicker: "对照", h: "中国：市话改得早，人工台收得晚" },
      limits: { kicker: "边界", h: "这篇研究能说到哪一步" },
    },
    appendix: ["rule", "sources"],
    authors: ["选题：Dongxu Lee。文献查找、计算与初稿借助了 AI 助手，文中的判断由作者负责。"],
  },
  en: {
    intro: "why",
    leadSub: "Starting from a list of 534 people in one city in 1930, and going on to a study that finds the same women ten years later, a century of headcounts and the research on AI since 2025, this report keeps apart three questions that are often run together.",
    stats: [
      { num: `${O.laid_off.regular} of ${B.regular}`, lbl: "Regular operators laid off", sub: `Temporary and occasional: 112 of ${others}` },
      { num: s1(I["26+"].not_working.pp), lbl: "Points more not working ten years on, aged 26 and over", sub: `95% interval ${s1(I["26+"].not_working.lo)} to ${s1(I["26+"].not_working.hi)}` },
      { num: "421,000", lbl: "Operators in 1970, the most in any census found", sub: "Almost every Bell telephone had a dial by then" },
      { num: n0(P.y2025), lbl: "Still doing the job in 2025", sub: `About ${P.y2025_pct_of_peak}% of 1970, on a different count` },
    ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: "Study file",
    setupTitle: "Keeping three ledgers apart",
    setup: [
      "The people at the board, those who came after and the occupation each have their own material: a list of individuals and a study linking two censuses; comparisons across cities; and the headcounts of the census and labour statistics. None is used as evidence for another.",
      "The rule was written before the files were downloaded. Every row and column of the tables of destinations was added up, and where one falls short the gap is printed.",
      { note: "“The change” or “going to dial” means a city or exchange moving from manual switching to the dial. “Those at the board” were already operators when it came; “those who came after” reached working age later. An occupation “exposed” to AI has many tasks AI can touch, which is not the same as being replaced.", title: "Terms" },
    ],
    findings: [
      { id: "list", kicker: "The list of 1930", h: "Nearly all the layoffs fell on temporary staff, and the retelling mentioned only the regulars" },
      { id: "decade", kicker: "The same women", h: "Ten years on, fewer were still operators and more of the older ones were not working" },
      { id: "cohort", kicker: "Those who came after", h: "The switchboard jobs went; young women’s employment did not" },
      { id: "occupation", kicker: "The job", h: "Fifty years into automation it was at its peak; fifty years later it was all but gone" },
      { id: "others", kicker: "Three other jobs", h: "Typists, tellers and typesetters each went their own way" },
      { id: "today", kicker: "AI today", h: "The way jobs are cut looks alike; the ending cannot yet be compared" },
    ],
    after: ["china", "limits"],
    afterMeta: {
      china: { kicker: "A comparison", h: "China: local calls automated early, the last manual desks closed late" },
      limits: { kicker: "Limits", h: "How far this study goes" },
    },
    appendix: ["rule", "sources"],
    authors: ["Topic: Dongxu Lee. An AI assistant helped with the literature search, the calculations and the first draft; the judgements are the author’s own."],
  },
};
