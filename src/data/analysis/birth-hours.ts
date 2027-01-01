/**
 * The report of the hour-of-birth study. Headline numbers are read from studies/birth-hours-data.json, which
 * tools/birth/export.py writes from the registries' files; the few others are from the sources in the notes.
 * What is measured, what is inferred and what the author judges are said apart in the text.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import { COUNTRIES, CS, D, type Country } from "../forms/birth-hours";
import { blockRatios, csSummary } from "../../scripts/birth/draw";

const a = (href: string, text: string) => `<a href="${href}" rel="noopener">${text}</a>`;
const U = {
  jp: "https://www.e-stat.go.jp/dbview?sid=0003411915",
  us: "https://www.cdc.gov/nchs/data_access/vitalstatsonline.htm",
  mx: "http://dgis.salud.gob.mx/contenidos/basesdedatos/da_nacimientos_gobmx.html",
  facility: "https://www.mhlw.go.jp/toukei/saikin/hw/iryosd/23/dl/02sisetu05.pdf",
  epidural: "https://www.mhlw.go.jp/content/10802000/001658011.pdf",
  law: "https://www.mhlw.go.jp/content/12401000/001759823.pdf",
  macfarlane: "https://doi.org/10.1136/bmj.2.6153.1670",
  martin: "https://doi.org/10.1371/journal.pone.0198183",
  costa: "https://doi.org/10.1016/j.jhealeco.2018.03.004",
  tita: "https://doi.org/10.1056/nejmoa0803267",
  arrive: "https://doi.org/10.1056/nejmoa1800566",
  cfm: "https://portal.cfm.org.br/noticias/cfm-define-criterios-para-realizacao-de-parto-cesariano/",
  ans: "https://proqualis.fiocruz.br/atonormativo/resolucao-normativa-rn-no-368-de-6-de-janeiro-de-2015",
  db200: "https://www.cdc.gov/nchs/products/databriefs/db200.htm",
  hiramatsu: "https://hiramatsu-lc.com/blog/%E5%88%86%E5%A8%A9%E6%99%82%E5%88%BB%E3%80%81%E6%98%BC%E9%96%93%EF%BC%9F%E5%A4%9C%E9%96%93%EF%BC%9F",
  tkmt: "https://tkmt-lab.github.io/ja/essays/lucky-day-births/",
  rule: "https://github.com/20240610ldx-hub/20240610ldx-hub.github.io/blob/main/tools/birth/rule.md",
};

const { jp, us, br, mx } = D.countries;
const p1 = (x: number) => `${(x * 100).toFixed(1)}%`;
const p0 = (x: number) => `${Math.round(x * 100)}%`;
const n = (x: number) => x.toLocaleString("en-US");
const g = (c: string, k: string) => D.groups.find((x) => x.c === c && x.k === k)!;
const M = D.modes as Record<string, { tv: number; weekend: number }>;
const B = D.bounds;
const T = D.jpTrend.all, T0 = T[0], T1 = T.at(-1)!;
const usT = D.usTrend, us0 = usT[0], us1 = usT.at(-1)!;
const brF = D.brTrend.forprofit, brP = D.brTrend.public;
// the year before ANS rule 368 took effect; earlier years are on the chart only
const brF13 = brF.find((r) => r.y === 2013)!, brF14 = brF.find((r) => r.y === 2014)!, brP14 = brP.find((r) => r.y === 2014)!;
const share = (r: { weeks: Record<string, number> }, k: string) => r.weeks[k] ?? 0;
const G = D.gest as unknown as Record<string, Record<string, number>>;
const births = jp.n + us.n + br.n + mx.n;
// ── the days round Christmas 2023, the caesarean share by hour, Japan by survey year, Brazil's low-risk first births
type Xm = { alt: Record<string, { before: number; holiday: number; after: number; moved: number }> };
const X = D.christmas as unknown as Record<"br.public" | "br.forprofit" | "mx.ssa" | "mx.private", Xm>;
const moved = (...k: (keyof typeof X)[]) => k.flatMap((g) => Object.values(X[g].alt).map((a) => a.moved));
const lo = (v: number[]) => `${Math.round(Math.min(...v) * 100)}%`, hi = (v: number[]) => `${Math.round(Math.max(...v) * 100)}%`;
const xBF = X["br.forprofit"].alt["oct-nov"], xMP = X["mx.private"].alt["oct-nov"];
const hours = csSummary({ key: "us", name: "us", ...(D.csCells as Record<string, { n: number[]; cs: number[] }>)["us.hospital"] });
const J = (y: number, place: string) => D.jpYears.find((r) => r.y === y && r.place === place)!;
/** how far the actual weekend ratio lies below what caesareans alone could do, in points */
const short = (y: number, place: string) => ((J(y, place).bound - J(y, place).observed) * 100).toFixed(1);
const early = (sector: "public" | "forprofit", y: number) => (D.brFirst[sector] as number[][]).find((r) => r[0] === y)![1];
const closed = early("forprofit", 2014) - early("public", 2014) - (early("forprofit", 2018) - early("public", 2018));
/** the types of institution compared inside each country, and how far apart they stand */
const TYPES = {
  jp: ["place:hospital", "place:clinic"],
  us: ["pay:medicaid", "pay:private", "pay:self"],
  br: ["sector:public", "sector:nonprofit", "sector:forprofit"],
  mx: ["sector:ssa", "sector:imss", "sector:public_other", "sector:issste", "sector:private"],
} as const;
const spread = (v: number[]) => Math.max(...v) - Math.min(...v);
const gap = (c: keyof typeof TYPES) => spread(TYPES[c].map((k) => g(c, k).tv));
/** the same among low-risk first births only */
const gapFirst = (c: "us" | "br" | "mx") => spread(TYPES[c].map((k) => g(c, k.replace("sector:", "sector_first:").replace("pay:", "pay_first:")).tv));
const between = spread([jp.tv, us.tv, br.tv, mx.tv]);
/** percentage points, one decimal */
const pt = (x: number) => (x * 100).toFixed(1);

const table = (zh: boolean): Block => ({
  table: {
    head: zh ? ["", "日本 2024", "美国 2023", "巴西 2023", "墨西哥 2023"] : ["", "Japan 2024", "US 2023", "Brazil 2023", "Mexico 2023"],
    rows: [
      [zh ? "出生数（有时刻）" : "Births with an hour", n(jp.n), n(us.n), n(br.n), n(mx.n)],
      [zh ? "剖宫产占比" : "Caesarean share", `${p1(CS.jp)}*`, p1(CS.us), p1(CS.br), p1(CS.mx)],
      [zh ? "引产占比" : "Induction share", "—", p1(us.induced!), p1(br.induced!), "—"],
      [zh ? "周末比（周末日均÷工作日日均）" : "Weekend ÷ weekday", p0(jp.weekend), p0(us.weekend), p0(br.weekend), p0(mx.weekend)],
      [zh ? "自然钟点组的周末比" : "Same, nature’s births", p0(D.countries.jp.nat.weekend), p0(us.nat.weekend), p0(br.nat.weekend), p0(mx.nat.weekend)],
      [zh ? "换了钟点的出生" : "Share moved", p1(jp.tv), p1(us.tv), p1(br.tv), p1(mx.tv)],
      [zh ? "95% 区间" : "95% interval", `${p1(jp.ci![0])}–${p1(jp.ci![1])}`, `${p1(us.ci![0])}–${p1(us.ci![1])}`, `${p1(br.ci![0])}–${p1(br.ci![1])}`, `${p1(mx.ci![0])}–${p1(mx.ci![1])}`],
    ],
    caption: zh
      ? `表 1. 四国的基本数。* 日本的剖宫产占比来自 2023 年 9 月的医疗机构调查，其余来自同年的出生登记。日本登记里没有引产和分娩方式。自然钟点组一行，日本为 ${D.countries.jp.nat.years.join("—")} 年合并。`
      : `Table 1. The four countries at a glance. * Japan’s caesarean share is from the September 2023 survey of medical facilities; the others are from the same year’s registries, and Japan’s records neither induction nor way of birth. In the row for nature’s births, Japan pools ${D.countries.jp.nat.years.join(" and ")}.`,
    num: [1, 2, 3, 4],
  },
});

// where the missing births are missing from, and whether the day can be chosen (tools/birth/luck.py)
const blocksOf = (c: Country, from = 8, to = 18, flat = false) => blockRatios(D.countries[c].week, D.countries[c].natural, from, to, flat);
/** the smallest share of the shortfall outside the day, over three ways of drawing the day and two yardsticks */
const nightLow = Math.min(...COUNTRIES.flatMap((c) => [[8, 18], [7, 19], [9, 17]].flatMap(([a, b]) => [blocksOf(c, a, b).night, blocksOf(c, a, b, true).night])));
const SIX = D.chosen.sixDays["medical.day"], SIXN = D.chosen.sixDays["medical.night"], SIXH = D.chosen.sixDays["natural.all"];
const taianExtra = Math.round((SIX.births[0] * (1 - 1 / SIX.ratio[0])) / 11 / 10) * 10;
const CUT = D.chosen.cutoff["medical.day"], CUTN = D.chosen.cutoff["medical.night"], CUTA = D.chosen.cutoff["medical.all"], CUT0 = D.chosen.cutoff["medical.h0"];
const CUTH = D.chosen.cutoff["hospital.day"], CUTC = D.chosen.cutoff["clinic.day"];
const leap = D.chosen.leapDay["medical.day"].years.map(([, births, usual]) => p0(1 - births / usual));
/** the same share with only 22 to 6 counted as night */
const nightNarrow = Math.min(...COUNTRIES.flatMap((c) => [blocksOf(c, 6, 22).night, blocksOf(c, 6, 22, true).night]));
/** births that would have to change cell, as counts (each country's own year) */
const movedN = (c: Country) => D.countries[c].n * D.countries[c].tv;
const movedAll = COUNTRIES.reduce((sum, c) => sum + movedN(c), 0);
const wan = (x: number) => `${Math.round(x / 1e4)} 万`, thousands = (x: number) => n(Math.round(x / 1e3) * 1000);
const MOON = D.chosen.moon, FIRSTS = D.chosen.firsts;
const firstApril = FIRSTS.find(([m]) => m === 4)![1], firstLow = Math.min(...FIRSTS.filter(([m]) => m !== 4).map(([, r]) => r));
const signedPct = (x: number) => `${x < 0 ? "−" : "+"}${p0(Math.abs(x))}`;
const signedPt = (x: number) => `${x < 0 ? "−" : "+"}${(Math.abs(x) * 100).toFixed(1)}`;
/** the first bet as first written: every institutional grouping of the rule's table, near-natural ones included */
const ANY: Record<string, string[][]> = {
  jp: [["place:hospital", "place:clinic", "place:birth_centre", "place:home"]],
  us: [["pay:medicaid", "pay:private", "pay:self"], ["attend:doctor", "attend:cnm", "attend:midwife"], ["place:hospital", "place:birth_centre", "place:home_planned"]],
  br: [[...TYPES.br]],
  mx: [[...TYPES.mx]],
};
const anyGap = (c: Country) => Math.max(...ANY[c].map((keys) => spread(keys.map((k) => g(c, k).tv))));
/** births an hour from midnight to six against one to seven in the afternoon, in nature's day */
const nightOver = (c: Country) => {
  const day = D.countries[c].natural.slice(0, 24);
  const mean = (from: number, to: number) => day.slice(from, to).reduce((sum, x) => sum + x, 0) / (to - from);
  return (mean(0, 6) / mean(13, 19)).toFixed(1);
};
/** years run together: 2015—2018、2022—2023 */
const spans = (years: number[], dash: string, join: string) =>
  years
    .reduce<number[][]>((runs, y) => (runs.length && runs.at(-1)![1] === y - 1 ? ((runs.at(-1)![1] = y), runs) : [...runs, [y, y]]), [])
    .map(([a, b]) => (a === b ? `${a}` : `${a}${dash}${b}`))
    .join(join);
/** the lowest caesarean share of any hour of the week */
const csLow = (key: string) => {
  const c = (D.csCells as Record<string, { n: number[]; cs: number[] }>)[key];
  return Math.min(...c.n.map((births, i) => c.cs[i] / births));
};
const JPH = D.jpTrend.hospital, JPC = D.jpTrend.clinic, ISSSTE = g("mx", "sector:issste"), ATT = D.attendVaginal;

const zhBlocks: Block[] = [
  { h: "问题", id: "why" },
  "同一种技术到了不同的国家，结果常常不一样。这句话几乎人人都同意，可是很难查。农业机械、移动支付、生成式人工智能，换一个国家，使用的人、花的钱、统计的口径全换了，最后只能比几个总数，再讲一个故事。人们常说瓶颈在四个地方：技术本身够不够好，组织会不会用，制度给了什么激励，社会信不信它。四种说法都讲得通，缺的是一个能把它们分开看的场景。",
  "这项研究换了一个办法：挑一种到处几乎一样的技术，引产和剖宫产。催产素、硬膜外麻醉、剖宫产手术在东京、纽约、圣保罗和墨西哥城差别不大，医生也都会做。它作用的每一次出生又都登记了时间：出生证明上写着日期和时刻。",
  "时间本身就是线索。没有人干预的时候，临产可以发生在任何一个钟点，周末和工作日没有理由不同。一旦有人可以决定“什么时候开始”，这个决定就要落进某个人的日程：医生的门诊和手术时段、护士和麻醉科的班次、医院的收费和假期。钟表于是成了一件现成的量具，量的是一套技术被谁、按什么节奏使用。",
  `这个现象本身不算新发现。1978 年一项针对英格兰和威尔士的分析就指出，1970—1976 年的出生按星期成周期，周二到周五多、周日最少，圣诞节尤其少，作者认为很大程度上与择期干预有关[^macfarlane]。怀疑的人还可以再说两句：钟点偏移无非是剖宫产做得多少的另一种说法；各国的偏移多半只是孕妇不一样，钱多、年纪大、头胎多的地方自然更常动手术。如果是这样，看钟点就是白费力气。`,
  `所以这项研究要回答三个可能被推翻的问题。第一，四个国家各有多少出生离开了“自然的钟点”，这个比例和剖宫产率对得上吗？第二，同一个国家里，不同机构、付费方和接生者之间差多少，只看低风险的产妇，差别还在吗？第三，规则变了以后，钟点跟着变吗？材料是日本、美国、巴西、墨西哥四国的出生登记，合计约 ${(births / 1e4).toFixed(0)} 万次出生[^jp][^us][^br][^mx]。规则在下载任何微观数据之前写好，押了两个可能落空的说法；后面会看到第一个按收紧后的版本基本落空了。`,
  { slot: "guess" },
  "往下读之前，请先在上面画一条你以为的曲线。多数人会把高峰画在上午或午后，这是对的；高峰有多高、夜里有多低，通常猜得不准。",
  { h3: "四个国家，四套接生的办法" },
  "选这四国，是因为它们的登记都细到钟点或星期，而接生的组织方式差得很远。日本的出生约一半在产科诊所，有分娩业务的诊所平均约 2 名产科医生，医院约 7.6 名[^facility]；正常分娩不走医疗保险，产妇拿一笔定额的“出产育儿一时金”（2023 年 4 月起为 50 万日元）去付给机构，各地价格不一。剖宫产在四国里做得最少。",
  `美国以医院和医生为主，引产很常见（2023 年 ${p0(us.induced!)}），分娩镇痛（硬膜外或腰麻）是常规（${p0(us.epidural!)}），付费方大多是私人保险或面向低收入者的医疗补助（Medicaid）。巴西公私两套并行：公立系统（SUS）照顾多数人，私立部门剖宫产极多，全国剖宫产率 ${p0(CS.br)}。墨西哥按就业身份分了好几个系统：没有社会保险的人去卫生部（SSA）的医院，正式职工去社会保险局（IMSS），公务员去 ISSSTE，付得起的去私立；全国剖宫产率 ${p0(CS.mx)}。`,
  "为什么没有中国？本研究没有找到公开的、按钟点或星期汇总的全国出生数据。能看到的是单家医院的记录：北京一家三级医院 2013—2023 年的研究发现，阴道分娩时刻的圆统计平均值多落在下午 2 时到 3 时[^wang]；论文没有给出逐时分布，也没有看剖宫产。中国的出生医学证明记着出生时刻，哪天能按机构类型汇总公开，这里的算法可以原样用上。",
  table(true),

  { h: "没有人排班的时候", id: "nature" },
  "要说“偏”，得先说清楚相对于什么。理想的对照是一点干预都没有的出生。现实里最接近的，是那些不用引产药、不做手术、也不用等医生到场的地方：美国计划在家和独立分娩中心里未引产的顺产，日本在助产所和自宅的出生，巴西和墨西哥医疗机构以外的顺产。本研究把它们叫作“自然钟点”，取它们 24 小时的曲线，再平均铺到星期一到星期日。",
  `这些出生在一周里确实很匀。日本把 2014—2024 年的助产所和自宅出生合起来（${n(B.natural.births)} 例），周末日均是工作日的 ${p0(B.natural.weekend)}；美国 2023 年是 ${p0(us.nat.weekend)}（${n(us.nat.n)} 例），巴西 ${p0(br.nat.weekend)}（${n(br.nat.n)} 例），墨西哥 ${p0(mx.nat.weekend)}（${n(mx.nat.n)} 例）。一天之内却不平：0 时到 6 时平均每小时的出生，是下午 1 时到 7 时的 ${nightOver("jp")} 倍（日本）、${nightOver("us")} 倍（美国）、${nightOver("br")} 倍（巴西）和 ${nightOver("mx")} 倍（墨西哥）。大样本的证据与此一致：英格兰 2005—2014 年 509 万次单胎出生里，自然发动的分娩以凌晨 1 时到 7 时最多、下午最少，周六、周日只比日均少 1%—2%[^martin]。`,
  "所以“自然的一周”七天几乎一样，一天之内夜里高、下午低。开场里那片水面就是它：高出水面的柱子，是这个钟点的出生比自然该给的多；沉下去的，是少了的。把水面以上的全部倒进水面以下的坑里，刚好填平，这就是后面要用的数字。",
  "这把尺子有三处要留心。样本小；选择在家或分娩中心生的人本来就不一样，多是经产、低风险；日本的“自宅”里混着来不及去医院的急产。后面“换一把尺子”里会把它换掉，看结论剩下多少。",
  { slot: "weeks" },
  "把八组出生按同一种画法排开，差别一眼能看见。日本医院在工作日上午 9 时起一道整齐的台阶，下午 1、2 时最浓；诊所的高峰更集中在下午 1 时前后。墨西哥私立医院从早上 7 时就开始发红；卫生部医院的计划剖宫产几乎全挤在上午和午后，凌晨那几列是深蓝。美国和墨西哥卫生部医院的颜色淡一些。周末那两行大多偏蓝，夜里尤其；但在巴西和墨西哥的图里，周末白天有不少格子偏红。",

  { h: "剖宫产最少的日本，一周挪得最多", id: "four" },
  "怎样把“偏了多少”压成一个数？把实际一周和自然一周的 168 个格子对应相减，取绝对值加总，再除以二。读法很直白：至少要把这么大比例的出生换一个格子，两个一周才会一模一样。打个比方，一周只有两个格子、自然各占一半，实际是 70% 和 30%，就至少要挪 20%。它是下限，不是被干预的人数：两个方向相反的挪动互相抵消掉的部分看不见。",
  `结果是：日本 ${p1(jp.tv)}（95% 区间 ${p1(jp.ci![0])}—${p1(jp.ci![1])}），巴西 ${p1(br.tv)}（${p1(br.ci![0])}—${p1(br.ci![1])}），墨西哥 ${p1(mx.tv)}（${p1(mx.ci![0])}—${p1(mx.ci![1])}），美国 ${p1(us.tv)}（${p1(us.ci![0])}—${p1(us.ci![1])}）。从自然钟点里随机抽同样多的出生，偶然起伏能造出的“挪动”不到 1%，这些差距远在偶然之上。换一个说法（这个量法是看过主要结果以后补的），把一周当成首尾相接的时间轴，让自然的一周变成实际的一周，平均每个孩子至少要沿时间挪 ${D.rulers.emd_hours.jp.toFixed(1)} 小时（日本）、${D.rulers.emd_hours.us.toFixed(1)} 小时（美国）、${D.rulers.emd_hours.br.toFixed(1)} 小时（巴西）、${D.rulers.emd_hours.mx.toFixed(1)} 小时（墨西哥）。换成人数，按各国所取的那一年算，四国合起来至少有约 ${wan(movedAll)}个出生换了钟点：美国约 ${wan(movedN("us"))}，巴西约 ${wan(movedN("br"))}，墨西哥约 ${wan(movedN("mx"))}，日本约 ${wan(movedN("jp"))}。`,
  `反直觉的地方在剖宫产。四国剖宫产占比大约是：日本 ${p0(CS.jp)}[^facility]，美国 ${p0(CS.us)}，墨西哥 ${p0(CS.mx)}，巴西 ${p0(CS.br)}。做得最少的国家挪得最多；做得最多的两个国家，一个排第二，一个排第三。“钟点偏移就是剖宫产多少的另一种说法”，在国与国之间不成立。`,
  { slot: "paradox" },
  `可是在国内，这条线常常是成立的。日本医院剖宫产 ${p0(D.jpSurvey.hospital.cs / D.jpSurvey.hospital.births)}、挪动 ${p1(g("jp", "place:hospital").tv)}，诊所 ${p0(D.jpSurvey.clinic.cs / D.jpSurvey.clinic.births)}、${p1(g("jp", "place:clinic").tv)}；巴西营利医院剖宫产 ${p0(g("br", "sector:forprofit").cesarean!)}、挪动 ${p1(g("br", "sector:forprofit").tv)}，公立 ${p0(g("br", "sector:public").cesarean!)}、${p1(g("br", "sector:public").tv)}；墨西哥私立医院 ${p0(g("mx", "sector:private").cesarean!)}、${p1(g("mx", "sector:private").tv)}，卫生部医院 ${p0(g("mx", "sector:ssa").cesarean!)}、${p1(g("mx", "sector:ssa").tv)}。在多数国内比较里，剖宫产多的类别钟点也偏得多。墨西哥的公务员保险医院是例外：剖宫产 ${p0(ISSSTE.cesarean!)}，比私立少，挪动却更多（${p1(ISSSTE.tv)}）。这是相关，不是因果。一跨国就接不上了：决定一个国家整体位置的，是别的东西。`,
  "接下来先检验这个排名站不站得住。挪动比例只是量法之一，用它得出的名次，换一种量法可能翻过来。",
  { slot: "rulers" },
  "十种量法下日本都排第一，这个结论稳。后三名不稳：按“周末缺口”量，美国超过巴西和墨西哥；按工作日 8—18 时的超额量，美国超过墨西哥；按节日缺口，墨西哥高于巴西。所以本研究只说日本挪得最多，不给另外三国排名次。换尺子也换掉了“自然钟点”这个最容易被质疑的前提：拿四国合并的、美国的、乃至完全均匀的一周当基准，日本依旧在最前面。",
  "还有一个必须交代的性质：样本越小，挪动比例算出来越大，因为随机的起伏总会被算成“挪动”。一家一年几百个出生的小医院，直接算出的数会虚高。下面可以亲手抽一抽。",
  { slot: "sampler" },
  `抽 20 个时，算出的比例接近九成；抽 200 个时还有四成上下；抽 2,000 个时仍高出一两个百分点；抽到两万个，才和全部出生的数（日本 ${p0(jp.tv)}）重合。所以每一组都同时算了噪声底。后面逐家机构的分析改看工作时段占比，它不会因为样本小而系统偏高，并且只收一年 500 次出生以上的机构。`,

  { h3: "缺掉的主要是夜里" },
  "说起钟点偏移，常见的数是周末比工作日少生多少，听上去问题出在医生周末不上班。把一周切成四块看一看：工作日和周末，各分成 8—18 时和其余时间。",
  { slot: "blocks" },
  `四个国家缺掉的出生，绝大部分在白天以外：日本 ${p0(blocksOf("jp").night)}，美国 ${p0(blocksOf("us").night)}，巴西 ${p0(blocksOf("br").night)}，墨西哥 ${p0(blocksOf("mx").night)}。周末白天缺得很少：日本是自然该给的 ${p0(blocksOf("jp").ratio[2])}，美国 ${p0(blocksOf("us").ratio[2])}，巴西和墨西哥反而多于自然该给的（${p0(blocksOf("br").ratio[2])}、${p0(blocksOf("mx").ratio[2])}）。换成 7—19 时或 9—17 时划白天，或者拿完全均匀的一周当基准，这个比例最低也有 ${p0(nightLow)}；即使只把 22 时到次日 6 时这八个钟头算作夜里，少掉的部分也至少有 ${p0(nightNarrow)} 落在里面。也就是说，出生主要是从夜里搬进了工作日白天。周末比好算、好比较，却只照到了这件事的一角；本研究把 168 格逐格相减，就是为了不漏掉昼夜之间的搬运。`,

  { h: "日本的周末", id: "japan" },
  `日本的形状最清楚。2024 年的 ${n(jp.n)} 次出生里，周末日均只有工作日的 ${p0(jp.weekend)}；上午 9 时和下午 1—2 时各有一道墙，周二下午 1、2 时的出生约是自然钟点的 3 倍。这个形状还在变深：2014 年周末比是 ${p0(T0[2])}，挪动比例 ${p1(T0[1])}；到 2024 年是 ${p0(T1[2])} 和 ${p1(T1[1])}。同一时期出生数从 ${(T0[4] / 1e4).toFixed(0)} 万降到 ${(T1[4] / 1e4).toFixed(0)} 万。周末比在两类机构里都下降：医院从 ${p0(JPH[0][2])} 到 ${p0(JPH.at(-1)![2])}，诊所从 ${p0(JPC[0][2])} 到 ${p0(JPC.at(-1)![2])}。`,
  "剖宫产在日本做得少，却不代表钟点不受安排。可以先算一个下限：把剖宫产全部放进工作日，其余出生照自然钟点走，周末最低能降到多少？",
  { slot: "bound" },
  `算下来，周末日均最低只能到工作日的 ${p0(B.all.bound)}，实际是 ${p0(B.all.observed)}（取 2023 年，与剖宫产比例同年）。分开看也一样：医院剖宫产占 ${p0(B.hospital.cs)}，下限 ${p0(B.hospital.bound)}，实际 ${p0(B.hospital.observed)}；诊所占 ${p0(B.clinic.cs)}，下限 ${p0(B.clinic.bound)}，实际 ${p0(B.clinic.observed)}。即使让剖宫产周末一例也不做，实际数仍然够不着。要对上，在剖宫产全部排进工作日之外，还得有约 6% 的阴道分娩被挪到工作日。这一步是推论，前提是没有被安排的出生都按自然钟点。`,
  "哪些阴道分娩会被安排时间？引产是一种。另一种是这几年增长很快的“计划无痛分娩”：定好日子入院，用药催产，打硬膜外麻醉。厚生劳动省 2026 年 2 月的一份资料显示，无痛分娩占分娩的比例从 2020 年 9 月的 8.6% 升到 2023 年 9 月的 13.8%。它汇总的网站登记信息里，能做无痛分娩的机构有 840 家（其中 700 家可应产妇要求做），540 家（64%）采用计划分娩，能 24 小时实施的只有 332 家。同一份资料还写着：295 家地区周产期母子医疗中心里，只有 96 家全天有麻醉科医生在院[^epidural]。麻醉人手不够时，想用硬膜外，就得把分娩排进有人的时段。这是一个说得通的机制；它贡献了多少，本研究的数据证明不了，人口动态统计里没有分娩方式。",
  `这道缺口不是一直这么大。医疗设施调查每三年做一次，可以把同样的推算往回做。2014 年医院和诊所合起来，剖宫产全排进工作日时周末比最低 ${p0(J(2014, "all").bound)}，实际 ${p0(J(2014, "all").observed)}，两者几乎重合，剖宫产大致够解释（下限按自然周末比 ${p0(B.natural.weekend)} 算）。但医院单看，实际已比下限低 ${short(2014, "hospital")} 个百分点；基准换成完全均匀的一周，合起来的下限是 ${p0(J(2014, "all").boundEven)}，也就不够解释了。2017 年实际比下限低 ${short(2017, "all")} 个百分点，2020 年低 ${short(2020, "all")}，2023 年低 ${short(2023, "all")}。需要别的安排来解释的那一块，主要是最近三年长出来的。同一时期，无痛分娩占分娩的比例从 ${p1(J(2020, "all").epidural!)} 升到 ${p1(J(2023, "all").epidural!)}。分开看方向一致：诊所的无痛分娩涨得多（${p1(J(2020, "clinic").epidural!)}→${p1(J(2023, "clinic").epidural!)}），缺口开得大（${short(2020, "clinic")}→${short(2023, "clinic")} 个百分点）；医院涨得少（${p1(J(2020, "hospital").epidural!)}→${p1(J(2023, "hospital").epidural!)}），缺口开得小一些（${short(2020, "hospital")}→${short(2023, "hospital")}）。`,
  { slot: "japangap" },
  "两类机构、两个时点对得上，还算不上因果。2020 年正逢疫情，入院和引产的安排可能反常；引产即使不打麻醉，也会把出生推向工作日。它给出的是一个可以接着查的方向：如果无痛分娩继续普及而麻醉排班照旧，缺口还会扩大。2026 年 9 月那次设施调查的结果公布后，就知道对不对。",
  "另一个特点是出生场所。日本 2024 年约 45% 的出生在只有少数医生的产科诊所，诊所的高峰比医院更尖，集中在下午 1 时前后。一家产科诊所的博客写道，本院计划好的剖宫产几乎都在 13 时做[^hiramatsu]，这只是一家的说法，不能代表全体。诊所剖宫产比例大约只有医院的一半，周末的日均出生却也比工作日少三成。",
  "节日是一次天然的检查：节日和周末一样缺人手，却不固定在星期几上，可以排除“周末就是和平时不一样”的解释。",
  { slot: "holidays" },
  "2024 年日本节日的出生数比前后四周同一星期几少 32%；元旦医院少 55%，诊所少 45%。墨西哥和巴西的私立机构同样明显，圣诞节分别少 66% 和 64%；两国公立机构少得多，墨西哥卫生部医院 29%，巴西公立 20%。自然临产不认节日，缺口只能来自可以挑日子的那部分出生。",
  { h3: "缺掉的孩子去了哪里" },
  "节日那天少生，不等于总数少了：孩子总要出来，问题是换到了哪一天。把 2023 年 12 月中下旬逐天摊开，和那个秋天同一星期几的平时相比。",
  { slot: "christmas" },
  `按 10—11 月的平时算，巴西营利医院 23—25 日少了 ${n(-xBF.holiday)} 例，前一周和后几天多出 ${n(xBF.before + xBF.after)} 例；墨西哥私立医院少 ${n(-xMP.holiday)} 例，补回 ${p0(xMP.moved)}。换另外两种“平时”，这两组补回的比例在 ${lo(moved("br.forprofit", "mx.private"))} 到 ${hi(moved("br.forprofit", "mx.private"))} 之间：缺掉的那几天，多半就在近旁生掉了。公立部门是另一回事。巴西公立医院补回 ${lo(moved("br.public"))}—${hi(moved("br.public"))}，结论随基线摇摆；墨西哥卫生部医院三种算法都看不到补回，它整个 12 月都在下行，季节变化盖过了节日。加利福尼亚的一项研究用更宽的窗口看到同一件事：节日当天和之后出生少 18%，缺掉的出生挪到节前 11 天到节后 16 天之间，约一半是剖宫产，高风险的更常改期，婴儿健康上几乎看不出坏处[^jole]。本研究只看前后几天，能确认的是营利和私立机构的缺口多半在近旁补上。日本黄金周前后也明显偏多，但那个时节的基线本身在爬升，算不出可靠的比例。`,
  { h3: "能不能挑日子" },
  "前面说的都是挑时段。日子本身能不能挑？有些日子不靠星期几和节假日起作用，要紧的是人怎么看它们。计算之前，量法和对六曜的押注已经写进规则文件[^rule]。",
  "第一类是六曜。日本很多日历至今印着大安、佛灭等六个字样，按旧历推算，和星期几、节假日都不挂钩：大安宜办喜事，佛灭诸事不宜。押的是：医院和诊所的白天，大安比佛灭多出生 1% 以上；夜里以及助产所和自宅，差别不到 1%。下注前已经知道有人用 2018—2025 年的日本数据看过吉日偏好，那篇网文报告大安只在白天略多[^tkmt]，所以这一项是换了更长年份和量法的复查，不是盲测。",
  { slot: "sixdays" },
  `白天这一条押中了。2014—2024 年的 ${n(SIX.days[0])} 个大安日里，医院和诊所 8—18 时的出生比平时多 ${p1(SIX.ratio[0] - 1)}；${n(SIX.days[5])} 个佛灭日里少 ${p1(1 - SIX.ratio[5])}；两者相差 ${pt(SIX.diff)} 个百分点（95% 区间 ${pt(SIX.diffCi[0])}—${pt(SIX.diffCi[1])}）。夜里 0—6 时相差 ${signedPt(SIXN.diff)} 个百分点，区间跨过零，和押的一样。助产所和自宅相差 ${signedPt(SIXH.diff)} 个百分点，也在 1% 以内，可出生太少，区间宽到几个百分点，这一项算不上检验。折成人数，大安日的白天一年合计多出约 ${n(taianExtra)} 个出生。偏移很小，但出现在该出现的地方。`,
  `六曜按旧历排，有人会怀疑起作用的其实是月相。六种日子在旧历一个月里每六天轮一回，月初、月中、月末都会碰到：大安日有 ${p1(MOON.nearFullShare[0])} 落在初十三到十七，佛灭日是 ${p1(MOON.nearFullShare[5])}。直接按月相分组，满月前后白天的出生是平时的 ${p1(MOON.full.ratio)}，朔日前后是 ${p1(MOON.new.ratio)}。月亮解释不了大安和佛灭的差别。这一项是看过结果以后补查的。`,
  "第二类日子换来的东西实在得多。日本按 4 月 1 日分学年：4 月 1 日出生的孩子和此前一年里出生的孩子同级，是班里最小的；4 月 2 日出生的晚一年入学，是下一级里最大的。经济学家 Shigeoka 发现，每年有 1,800 多个出生从截止日前一周挪到后一周[^shigeoka]。他的解释是：同级里年纪大的孩子功课占优，有些家长看重这个长期的好处，胜过早一年入学能省下的托育费用。",
  { slot: "cutoff" },
  `2014—2024 年的数据里，这件事看得一清二楚。4 月 1 日医院和诊所白天的出生比平时少 ${p0(1 - CUT.apr1)}，11 年里年年偏少；4 月 2 日多 ${p0(CUT.apr2 - 1)}。分开看白天：医院两天是 ${signedPct(CUTH.apr1 - 1)} 和 ${signedPct(CUTH.apr2 - 1)}，诊所是 ${signedPct(CUTC.apr1 - 1)} 和 ${signedPct(CUTC.apr2 - 1)}。夜里动得少（4 月 1 日 ${signedPct(CUTN.apr1 - 1)}，4 月 2 日 ${signedPct(CUTN.apr2 - 1)}），助产所和自宅看不出缺口。算全天，截止日前一周平均每年少 ${n(Math.round(-CUTA.missingPerYear))} 个出生，后一周多 ${n(Math.round(CUTA.extraPerYear))} 个。换一种对照期，少掉的数在 ${n(Math.round(-CUTA.missingMarchOnly))} 到 ${n(Math.round(-CUTA.missingAprilOnly))} 之间。缺掉的没有全部在后一周出现。4 月 1 日也是日本年度交替、医院人事调动的日子，缺口里可能混着这一部分。是不是每个月的 1 日本来就少生？按前后四周同一星期几比较，4 月 1 日白天只有平时的 ${p0(firstApril)}，2 月到 12 月其余各月的 1 日最低也有 ${p0(firstLow)}。这一项也是看过结果以后补查的。`,
  `4 月 2 日 0 时那一个钟头也比平时多 ${p0(CUT0.apr2 - 1)}，11 年里有 ${CUT0.apr2Above} 年偏多。Takahashi 报告 2001 年以前这个钟头显著偏多，并怀疑出生证上有不实填报[^takahashi]；按本研究的量法，2014—2024 年它仍然偏多。数据分不清是深夜的出生被记到了第二天，还是有人把产程拖过了零点。`,
  `2 月 29 日四年才轮到一次。Takahashi 早已报告，2000 年以后医院和诊所在 2 月 29 日和 4 月 1 日下午 1 时到 5 时的出生少约三成半[^takahashi]，这里用 2014—2024 年复查。2016、2020、2024 年的这一天，医院和诊所白天的出生比同一星期几分别少 ${leap.join("、")}（2020 年那天是周六，本来就少排分娩）。`,
  `有办法挑日子，不等于有人去挑。美国一项研究没有发现家长为了让孩子早一年入学而调整出生时间，截止日附近的挪动只出现在截止日碰上周末或节假日的时候[^dce]。在日本，大安只让当天白天多出 ${p0(SIX.ratio[0] - 1)} 上下，4 月 1 日白天少了 ${p0(1 - CUT.apr1)}（主要怀疑是学年分界，也可能混有年度交替的人事调动）。挑得多厉害，要看这个日子换得来什么。这是作者的判断。`,

  { h: "同一个国家里", id: "inside" },
  `把出生按分娩方式拆开，先看到的是技术本身的指纹。美国 2023 年，自然发动的顺产只有 ${p1(M["us.spontaneous"].tv)} 换了钟点，周末是工作日的 ${p0(M["us.spontaneous"].weekend)}；引产后顺产 ${p1(M["us.induced"].tv)}；试产后剖宫产 ${p1(M["us.trial"].tv)}；不经试产直接做的剖宫产 ${p1(M["us.scheduled"].tv)}，周末只有工作日的 ${p0(M["us.scheduled"].weekend)}，单是早上 8 时这一个钟头就占 14%。美国卫生统计中心用 2013 年数据做过同样的观察[^db200]。巴西和墨西哥也一样：剖宫产的钟面鼓向上午和下午，顺产接近圆。`,
  { slot: "modes" },
  `技术的指纹在每个国家都差不多，差别在于各国让哪些出生走哪条路。事先写下的第一个说法是：同一国内部，不同制度分组之间挪动比例的最大差距，大过国与国之间的最大差距。按原话，分组里包括助产所、自宅和计划在家，它在日本（${pt(anyGap("jp"))} 个百分点）、美国（${pt(anyGap("us"))}）和墨西哥（${pt(anyGap("mx"))}）成立，在巴西（${pt(anyGap("br"))}）不成立。可是接近自然钟点的那些分组，本来就是用来定义自然钟点的出生，几乎必然拉开差距。所以数据下载以后、算任何分组结果之前（那时已经看过日本分场所的逐时分布和周末比），又定了一个只比医院类分组的严格版本，并以它为准。先猜一下严格版的结果。`,
  { slot: "groups" },
  `按严格版本，这个说法多半不成立。国与国之间最大差 ${pt(between)} 个百分点；日本医院和诊所差 ${pt(gap("jp"))}，美国三种支付方式只差 ${pt(gap("us"))}，巴西公立、非营利、营利之间差 ${pt(gap("br"))}，只有墨西哥的五个系统之间差 ${pt(gap("mx"))}。美国尤其出乎意料：医疗补助和私人保险付费的医院出生，钟几乎一样，自费的偏移略小。按接生者分差得更大：认证护士助产士接生的挪了 ${p1(g("us", "attend:cnm").tv)}，医生接生的 ${p1(g("us", "attend:doctor").tv)}，人数很少的其他助产士 ${p1(g("us", "attend:midwife").tv)}。但这主要反映分娩方式：只看顺产，认证护士助产士和医生是 ${p1(ATT.cnm)} 对 ${p1(ATT.doctor)}。`,
  `第二个说法是：只看低风险初产妇（初产、单胎、足月，美国另要求头位），差距仍保留一半以上。它在巴西成立：公立 ${p1(g("br", "sector_first:public").tv)}，非营利 ${p1(g("br", "sector_first:nonprofit").tv)}，营利 ${p1(g("br", "sector_first:forprofit").tv)}，差距还剩原来的 ${p0(gapFirst("br") / gap("br"))}。墨西哥也成立：卫生部医院 ${p1(g("mx", "sector_first:ssa").tv)}，社保医院 ${p1(g("mx", "sector_first:imss").tv)}，私立 ${p1(g("mx", "sector_first:private").tv)}，公务员保险 ${p1(g("mx", "sector_first:issste").tv)}。美国不成立，因为三种支付方式本来就没差多少（从 ${pt(gap("us"))} 缩到 ${pt(gapFirst("us"))} 个百分点）。日本的表里没有胎次和胎位，这一项做不了。`,
  "这说明巴西和墨西哥私立机构的钟点偏移不只是“病人不一样”。同样是头胎、单胎、足月，在营利或私立机构里更常落进工作时间。它仍然不是因果证据：选择去私立医院的人，对日期的偏好可能本来就不同。",
  "再往下一层，逐家看。巴西和墨西哥的出生证带机构代码，一年 500 次出生以上的机构，巴西有 1,196 家，墨西哥 705 家。",
  { slot: "facilities" },
  "总体上，剖宫产占比高的机构，工作日白天的出生也更集中，两国的秩相关分别是 0.55 和 0.50。分开看类别，两国就不一样了：巴西的公立和非营利医院内部仍有明显联系（0.68 和 0.57），营利医院只有 0.29，那里剖宫产已经高到八成以上，多做几个点改变不了钟点；墨西哥各系统内部都很弱（0.07—0.29），总体的相关主要来自系统之间的差别。换句话说，在墨西哥，决定钟点的更像是“这是哪个系统的医院”；在巴西公立和非营利医院里，“这家医院做多少剖宫产”也很重要。这一节是看过主要结果以后做的探索，规则里没有写。",

  { h: "谁在排钟点", id: "who" },
  "把时间切到一刻钟，能看到排班留下的痕迹。",
  { slot: "shifts" },
  "墨西哥卫生部医院的计划剖宫产，上午 9—10 时最多，7 时几乎没有（只占当天的 0.4%），14 时和 20 时前后又各有一个低谷；同一批医院的顺产几乎是一条平线。巴西公立医院的剖宫产在 13 时和 19 时塌下去。这几处低谷落在公立医院常见的换班时间附近，像是交接班时没有人开台。这是推论，没有查到官方的班次表。",
  "私立和营利机构是另一种样子。墨西哥私立医院的计划剖宫产在 7 时陡然开台（从 6 时的 2.3% 跳到 7 时的 7.1%、8 时的 14.0%），之后一路缓降；巴西营利医院也是从 7 时起。开台早、下午少、夜里几乎没有，像一张按医生日程订的手术单。",
  "归纳起来有三种排法。第一种是订手术单：医生和产妇约好日子和钟点，剖宫产最典型，私立机构最彻底。第二种是按班次：公立医院的手术室和麻醉跟着班表走，换班处出现缺口。第三种是走流程：引产从某个时间点给药，孩子在几个到十几个小时以后出生，钟点被推向下午和夜里，偏移比手术单小得多。同一种技术走哪条路，决定了它在钟表上长什么样。",
  { h3: "几点生的，大致能猜出怎么生的" },
  `反过来读同一批记录：只知道一个孩子生在几点，能猜出多少关于它怎么生的？美国医院工作日 8—18 时出生的，${p1(hours.day)} 是剖宫产，夜里和周末出生的是 ${p1(hours.off)}；周二早上 8 点出生的孩子有 ${p0(hours.tue)} 是剖宫产，周日凌晨 3 点只有 ${p0(hours.sun)}。巴西营利医院、墨西哥私立医院总体剖宫产在八成以上，多数格子颜色很深；最低的钟点降到 ${p0(csLow("br.forprofit"))} 和 ${p0(csLow("mx.private"))}，深浅仍然跟着工作时间走。这些数说的是构成：白天剖宫产占比高，一部分因为剖宫产排在白天，一部分因为顺产均匀地散在全天。`,
  { slot: "cshour" },
  "西班牙公立医院的一项研究用过同样的线索：急诊剖宫产在夜里前半段更多，而产妇的特征和白天没有差别，作者认为这与医生的作息有关，并发现这类没有医学指征的手术会压低新生儿的阿普加评分，但没有严重到带来更坏的结局[^costa]。那是一项用钟点做工具变量的因果研究。本研究没有走这一步，只描述钟点。",
  "一个有用的反问是：只用“排一部分，其余听其自然”这样简单的规则，能不能画出某家机构的一周？下面可以自己试。",
  { slot: "fit" },
  "日本医院的一周，最好的拟合是把 38% 的出生排进工作日 9—18 时，能解释偏离的 87%（按平方和算）；诊所是 28%、10—18 时。巴西营利医院要排 41%、7—20 时，解释 72%。拟合得好，说明大部分偏离可以用“工作日白天”这一个因素描述；拟合不了的部分，是夜里的高峰、午休、换班和节日这些更细的纹路。",

  { h: "孕周也偏早", id: "weeks" },
  "排时间有两个方向：往白天排，也可以往前排。要赶在工作日做完，一个办法是不等自然临产，出生的孕周就可能向 37、38 周聚拢。下面是各系统之间的对比，不是因果证据。",
  { slot: "gest" },
  `墨西哥私立医院的出生有 ${p0(G["mx.private"]["38"])} 在第 38 周，卫生部医院是 ${p0(G["mx.ssa"]["38"])}，社保医院 ${p0(G["mx.imss"]["38"])}；巴西营利医院 ${p0(G["br.forprofit"]["38"])}，公立 ${p0(G["br.public"]["38"])}。美国全部出生里 37—38 周的比例从 2014 年的 ${p0(share(us0, "37") + share(us0, "38"))} 升到 2023 年的 ${p0(share(us1, "37") + share(us1, "38"))}，同一时期引产率从 ${p0(us0.induced!)} 升到 ${p0(us1.induced!)}。`,
  "提前一两周有没有代价？一项针对择期重复剖宫产的研究显示，和 39 周相比，37 周和 38 周做手术，新生儿不良结局的调整后比值比分别是 2.1 和 1.5，其中包括呼吸问题和进新生儿重症监护[^tita]。反过来，一项随机试验在低风险初产妇里发现，39 周引产并没有让剖宫产变多，反而从 22.2% 降到 18.6%，新生儿严重并发症没有显著差别[^arrive]。两者合起来提示：要紧的可能不是“排时间”本身，而是排到哪一周、排给什么样的产妇。本研究的登记数据回答不了结局，这里只记录时间往前挪了多少。",

  { h: "规则变了以后", id: "rules" },
  `最后看规则。美国 2014—2023 年引产率从 ${p0(us0.induced!)} 升到 ${p0(us1.induced!)}。按直觉，多引产会让出生更集中在工作日。结果相反：引产后顺产的周末比从 ${p0(us0.inducedVaginal.weekend)} 升到 ${p0(us1.inducedVaginal.weekend)}，全部出生的周末比从 ${p0(us0.weekend)} 升到 ${p0(us1.weekend)}，挪动比例从 ${p1(us0.tv)} 降到 ${p1(us1.tv)}。引产后顺产的钟面在 2014 年有一段下午 1 时到 5 时的高台（每小时 6.6% 上下），2023 年摊成了 5.3%—5.7% 的缓坡。`,
  "一种解释是：引产多到一定程度，就不再只是周一到周五预约的少数安排，而成了产房的日常流程，药从下午和夜里开始用。这是描述性的推断，没有查到底。同一时期，随机试验让 39 周引产变得更容易被接受[^arrive]，引产人群本身也变了；单凭时间序列分不开这些原因。可以确定的只是：同一项技术用得更多，不一定让一周更偏。",
  "巴西是反过来的例子。私立和营利机构的剖宫产长期很高。健康保险监管局 2015 年发布、当年 7 月生效的一项规定，让参保孕妇可以查到按保险公司、医院和医生分列的剖宫产比例，并要求使用产程图和产检记录卡[^ans]；2016 年联邦医学委员会规定，低风险孕妇按个人意愿做剖宫产须满 39 周[^cfm]。",
  { slot: "rules" },
  `规则出台前的两年，营利医院几乎没有动：2013 年剖宫产率 ${p0(brF13.cesarean!)}、周末比 ${p0(brF13.weekend)}，2014 年是 ${p0(brF14.cesarean!)} 和 ${p0(brF14.weekend)}。之后营利医院的剖宫产率从 2014 年的 ${p0(brF14.cesarean!)} 降到 2023 年的 ${p0(brF.at(-1)!.cesarean!)}，周末比从 ${p0(brF14.weekend)} 回到 ${p0(brF.at(-1)!.weekend)}，挪动比例从 ${p1(brF14.tv)} 降到 ${p1(brF.at(-1)!.tv)}：动了，幅度不大，38 周仍然占 ${p0(share(brF.at(-1)!, "38"))}。公立医院的剖宫产率同期从 ${p0(brP14.cesarean!)} 升到 ${p0(brP.at(-1)!.cesarean!)}，挪动比例从 ${p1(brP14.tv)} 升到 ${p1(brP.at(-1)!.tv)}。两条线在慢慢靠拢。同样要提醒，这是没有对照组的时间序列，疫情、就医人群的变化都混在里面，不能说是规则的效果。`,
  `有人做过带对照组的检验。一项研究用 2015—2017 年的出生记录和机构登记，以公立和公立签约医院为对照做双重差分，样本限于足月、单胎、头位、18—35 岁产妇的第一胎：39 周规定之后，私立医院 39 周以前出生的比例相对公立少了 2.3 个百分点（允许两类医院各有趋势时是 1.7）；39 周以前的计划剖宫产少了约四分之一，但加入趋势后只剩约 1 个百分点，不再显著；剖宫产总率没有显著变化[^melo]。看来是一部分手术推到了 39 周以后，总数没有少。本研究用自己的数粗看同一件事：低风险初产（Robson 第 1、2 组）里 37—38 周出生的比例，营利医院从 2014 年的 ${p1(early("forprofit", 2014))} 降到 2018 年的 ${p1(early("forprofit", 2018))}，公立医院几乎没动（${p1(early("public", 2014))}→${p1(early("public", 2018))}），两者之差缩小了 ${pt(closed)} 个百分点。逐年看，营利医院的降幅一大半发生在 2015 年当年（降到 ${p1(early("forprofit", 2015))}），早于 2016 年的 39 周规定。低风险这一项在规则前只有 2014 年一个点（2013 年的记录没有 Robson 分组），分不清它是不是本来就在降。2018 年以后营利医院又有回升，2023 年是 ${p1(early("forprofit", 2023))}，但公立医院升得更多（${p1(early("public", 2023))}），两者之差继续缩小。这个粗看没有控制任何变量，样本和论文也不完全一样，只能比方向。上面那张图的指标可以切到“低风险初产的 37—38 周占比”。`,

  { h: "同一种技术，排进了谁的一周", id: "meaning" },
  "回到开头的问题。为什么同一种技术在不同地方用成了不同的样子？对引产和剖宫产来说，这项研究能把四种说法分开一些。",
  { list: [
    "<b>技术本身</b>：本研究挑的就是到处一样的技术，这一项是设计的前提，没有检验。在有分娩方式记录的三个国家，同一种方式的钟面形状相近：剖宫产鼓向白天，顺产大体接近圆。",
    "<b>组织与排班</b>的证据最直接。开台时间、换班处的缺口、节日的空白、麻醉人手与计划分娩，都指向“谁在什么时候有空”。",
    "<b>付费方与规则</b>的作用看来比预想的小：美国两类主要付费方的钟几乎一样；巴西 2016 年 39 周规定之后，有对照的研究看到私立医院低风险第一胎的过早出生略有减少，本研究自己的序列分不出是不是规定的作用，钟点也只挪回一点。巴西的所有制、墨西哥的系统归属差别明显得多，但收费、排班和病人构成都缠在里面，这项研究分不开。",
    "<b>偏好</b>能量到一部分：六曜、学年分界和 2 月 29 日都让一些出生换了日子，幅度大小看来取决于这个日子换得来什么。私立机构的差距里有多少是产妇自己选的，登记数据仍分不开；社会信任这一项，本研究没有数据。",
  ] },
  `剖宫产率说的是“做多少”，钟点说的是“什么时候做、谁说了算”，两件事可以分开走：日本做得最少，排得最紧；美国引产越来越多，一周反而变平。把“制度差异”落到一张日程表上，比一句笼统的“国情不同”多给了一个可以测、可以改的地方。这是作者的判断。`,
  "怀疑的人还可以问三件事。第一，是不是病人不一样？巴西和墨西哥只看低风险初产妇，差距大半还在；美国本来就没有多少差距可解释；日本没法检查，这是缺口。第二，排时间难道不好吗？把分娩放在人手最足的时段，本身可能是一项安全措施；1978 年那项研究看到周末出生的围产儿死亡率较高，但只做了粗率比较，作者自己说不能下结论[^macfarlane]。本研究不回答好不好，只回答排了多少。第三，尺子是不是歪的？换成四国合并的、美国的、完全均匀的尺子，日本仍是第一。",
  "下面的开关能把一类出生从账上拿掉，看剩下的一周长什么样。",
  { slot: "switches" },
  "它只是拆账。在美国拿掉未试产剖宫产，挪动比例从 16.6% 降到 11.4%，剩下的仍然不平；在墨西哥拿掉计划剖宫产，从 17.2% 降到 14.9%；日本拿掉医院，剩下的诊所和少量院外出生仍有 23.8% 换了钟点，拿掉诊所则是 28.6%。没有哪一个单独的部分能解释全部。",
  "这对别的技术有什么用？“制度差异”常常被写成笼统的一项。钟点这个例子给出一种可以照搬的量法：找一种每次使用都留下时间戳的技术，和“没人安排时”的分布比。移动支付、远程问诊、生成式人工智能都有时间戳，问它们改变了什么之前，可以先问它们被排进了谁的时间。这只是一个建议，还没有做。",
  "几年内会有一次可以观察的变化。日本 2026 年通过的健康保险法修正案（令和 8 年法律第 31 号）要在公布后两年内改掉正常分娩的付费方式，由医保按统一的基本单价支付；过渡期内机构仍可沿用原来的一时金[^law]。这次改的是价格怎么定、钱从哪里走，没有直接改变谁在什么时候值班。如果改革后诊所的周末比明显变化，说明收费和经营也在排钟点；如果几乎不变，人手是更可能的原因。2030 年前后可以用同一张 e-Stat 表来看，不过表里分不出哪家诊所换了新办法。",

  { h: "方法", id: "method" },
  "单位是“一周的钟点”：星期一到星期日乘以 0—23 时，共 168 格。日本直接用人口动态统计里按出生场所、月、日、时交叉的计数；美国公开文件只给月份和星期几；巴西和墨西哥用出生证上的日期和时间。每格计数按那一年该星期几的天数折成日均，再归一化。出生时刻缺失的不计。",
  `<b>自然钟点</b>：取同国同年干预最少的出生的 24 小时曲线（美国：计划在家和分娩中心里未引产的顺产；日本：助产所和自宅；巴西、墨西哥：医疗机构以外的顺产），平均铺到七天。日本单一年份不足 5,000 例时与相邻年份合并。自然组自己的周末比若偏离 1 超过 5%，按规则改用它实测的 168 格。四国正文所用的最近一年都在 5% 以内；日本 ${spans(D.jpNatMeasured, "—", "、")} 年超过，用了实测值，两种做法算出的挪动比例相差不到 0.7 个百分点。`,
  "<b>挪动比例</b> $= \\tfrac12\\sum_i |p_i - q_i|$，其中 $p$ 是实际分布，$q$ 是自然钟点。<b>噪声底</b>：从 $q$ 重复抽与该组同样多的出生，取距离的 97.5% 分位。<b>区间</b>：对该组和自然组同时做 2,000 次自助抽样，扣除偏差。<b>搬运距离</b>：把一周看成首尾相接的圆，求把 $q$ 变成 $p$ 平均每个出生至少移动的小时数。",
  "<b>排班模型</b>：周钟约等于 $(1-s)\\,q + s\\,u_{[a,b)}$，$u$ 是工作日 $[a,b)$ 时段内的均匀分布，$a$ 在 6—10 时、$b$ 在 14—20 时之间，最小二乘同时选 $a, b, s$。<b>下限推算</b>：剖宫产中份额 $x$、阴道分娩中份额 $y$ 平均落在五个工作日，其余按自然钟点的周末比；对医疗设施调查的四个年份分别做。",
  "<b>节日缺口</b>：节日当天出生数与前后四周同一星期几（不含节日）的平均相比。<b>低风险初产</b>：初产、单胎、足月（美国另要求头位），巴西用出生证上的 Robson 第 1、2 组。",
  "<b>能不能挑日子</b>（只用日本的逐日数据）：旧历按日本时间的朔和中气推算（tools/birth/kyureki.py），用已知的闰月、旧历新年和 2024 年 12 月的六曜日历核对过。对照是前后四周同一星期几的平均；学年截止日用 3 月 5—25 日与 4 月 9—28 日。",
  `事先写的规则、两次澄清、看过主要结果以后补做的内容，以及后来对六曜的押注（算之前写下），都记在${a(U.rule, "规则文件")}里[^rule]。事先写下的预测里，“国内差距大于国别差距”按原话在日本、美国、墨西哥成立，按只比医院类分组的严格版本（以它为准）基本不成立；低风险组的差距在巴西和墨西哥成立、在美国不成立；“大安多于佛灭”在医院和诊所的白天成立（此前已有人报告过类似的结果）。探索性的内容（按分娩方式、十五分钟曲线、机构散点、搬运距离、下限推算与分年缺口、节日前后、按钟点的剖宫产占比、昼夜四块、换尺子里规则没写的几种基准和时段、拿掉某一类出生）在页面上照此标明。`,

  { h: "数据与局限", id: "data" },
  "日本 e-Stat 出生第 7 表[^jp]，美国卫生统计中心出生公开文件[^us]，巴西 DATASUS 的 SINASC 与机构登记 CNES[^br]，墨西哥卫生部的 SINAC 公开数据[^mx]。下载日期是 2026 年 12 月 31 日和 2027 年 1 月 1 日。页面上的汇总数可以在下载页取得。",
  { list: [
    "四国登记口径不同。日本没有分娩方式记录，本研究用的出生 7 表也没有孕周；剖宫产比例来自医疗机构调查，和钟点不是同一批记录；美国只有星期没有日期，做不了节日。",
    "巴西和墨西哥的出生时间由填证人记录，整点和半点略有聚集，影响十五分钟曲线的细节，不影响按小时的结论。",
    "自然钟点样本小且自我选择。换尺子可以检验名次，换不掉“什么才算自然”这个定义。",
    "机构、付费方、产妇选择纠缠在一起，本研究不做因果推断，也不评价哪种安排对母婴更好。",
    "能不能挑日子只用日本的数据检验：六曜和 4 月 1 日分学年是日本的做法，2 月 29 日没有在其他国家做。",
    "机构层面不公开名称和代码，少于 10 例的格子不公开。",
  ] },
];

const enBlocks: Block[] = [
  { h: "The question", id: "why" },
  "The same technology often turns out differently in different countries. Almost everyone agrees, and it is hard to check. With farm machinery, mobile payments or generative AI, the country changes who uses it, what it costs and how it is counted, and all that is left is a few totals and a story. Four bottlenecks are usually offered: the technology itself, the ability of organisations to use it, the incentives institutions set, and whether society trusts it. All four sound plausible. What is missing is a setting where they can be told apart.",
  "This study takes another route: a technology that is nearly the same everywhere, the induction of labour and caesarean section. Oxytocin, epidurals and the operation itself differ little between Tokyo, New York, São Paulo and Mexico City, and doctors everywhere know how to do them. And every birth it acts on is timed: each certificate carries a date and a time.",
  "The time is evidence. Left alone, labour can start at any hour, and there is no reason for weekdays and weekends to differ. Once someone can decide when it starts, the decision has to fit into somebody’s diary: a doctor’s clinic and operating list, the shifts of nurses and anaesthetists, a hospital’s fees and holidays. The clock becomes a ready-made instrument for measuring who uses a technology and to what rhythm.",
  "The pattern is not new. In 1978 an analysis of England and Wales found that births in 1970–76 followed a weekly cycle, most on Tuesdays to Fridays, fewest on Sundays and very few at Christmas, and put it down largely to elective intervention[^macfarlane]. A sceptic can add two things. A shifted clock is just another way of saying how many caesareans are done; and the differences between countries are mostly different mothers, with more operations wherever they are richer, older or having a first child. If so, there is nothing to learn from the hour.",
  `So the study asks three questions that could come out against it. How many births in each of four countries have left nature’s hours, and does that share go with the caesarean rate? Inside a country, how far apart are institutions, payers and birth attendants, and does the gap remain among low-risk mothers? When the rules change, does the clock follow? The material is the birth registration of Japan, the United States, Brazil and Mexico, about ${(births / 1e6).toFixed(2)} million births[^jp][^us][^br][^mx]. The rule was written before any microdata were downloaded, with two bets that could lose; in its stricter form the first largely did.`,
  { slot: "guess" },
  "Before reading on, draw the curve you expect. Most people put the peak in the morning or early afternoon, which is right. How high it is, and how low the night, is usually a surprise.",
  { h3: "Four countries, four ways of delivering" },
  "These four record the hour or the weekday, and organise birth very differently. In Japan about half of births happen in obstetric clinics, which average about two obstetric doctors against 7.6 in hospitals[^facility]. Normal birth is outside health insurance: mothers receive a fixed childbirth lump sum (500,000 yen since April 2023) and pay the institution, whose prices vary by region. Japan operates least of the four.",
  `The United States relies on hospitals and doctors; induction is common (${p0(us.induced!)} in 2023) and epidural or spinal pain relief routine (${p0(us.epidural!)}), paid for mostly by private insurance or by Medicaid for those on low incomes. Brazil runs a public system (SUS) alongside a private sector that operates on most of its mothers; the national caesarean share is ${p0(CS.br)}. Mexico splits care by employment: those without social insurance go to health ministry (SSA) hospitals, formal workers to the social security institute (IMSS), civil servants to ISSSTE and those who can pay to private hospitals; the caesarean share is ${p0(CS.mx)}.`,
  "Why not China? The study found no public national tabulation of births by hour or weekday. What can be seen are single-hospital records: a study of one tertiary hospital in Beijing over 2013–2023 found that the circular mean time of vaginal births mostly fell between 2 and 3 p.m.[^wang]; it shows no hourly distribution and did not look at caesareans. China’s birth certificate records the time of birth. Were it tabulated by type of institution, the same method would apply unchanged.",
  table(false),

  { h: "When nobody sets a rota", id: "nature" },
  "To say the week is skewed, one has to say against what. The ideal would be births with no intervention at all. The nearest thing in real records is birth where nobody induces, operates or waits for a doctor: uninduced vaginal births at home by plan or in free-standing birth centres in the US, births in midwives’ birth centres and at home in Japan, vaginal births outside health facilities in Brazil and Mexico. The study calls this nature’s hours: it takes the 24-hour curve of those births and spreads it evenly from Monday to Sunday.",
  `These births really are even across the week. Pooling Japan’s birth-centre and home births of 2014–2024 (${n(B.natural.births)}), a weekend day saw ${p0(B.natural.weekend)} as many as a weekday; the United States in 2023 ${p0(us.nat.weekend)} (${n(us.nat.n)} births), Brazil ${p0(br.nat.weekend)} (${n(br.nat.n)}) and Mexico ${p0(mx.nat.weekend)} (${n(mx.nat.n)}). Within a day it is far from flat: an hour from midnight to six holds ${nightOver("jp")} times as many births as one from 1 to 7 p.m. in Japan, ${nightOver("us")} in the US, ${nightOver("br")} in Brazil and ${nightOver("mx")} in Mexico. A far larger sample agrees: among 5.09 million singleton births in England in 2005–2014, spontaneous births after spontaneous labour were most frequent between 1 and 7 a.m., least in the afternoon, and only 1–2% below the daily average at weekends[^martin].`,
  "So nature’s week is much the same on all seven days, higher at night and lower in the afternoon. It is the water in the opening: a column standing out of it holds more births than nature would give that hour, a column below it fewer. Pour everything above the water into the hollows below and it fills them exactly, which is the number used from here on.",
  "This yardstick has three weaknesses. The sample is small; mothers who choose home or a birth centre differ, mostly having had a child before and at low risk; and Japan’s ‘home’ includes births that simply did not reach hospital. Changing the ruler below tests how much of the result depends on it.",
  { slot: "weeks" },
  "Drawn the same way, the eight weeks differ at a glance. Japan’s hospitals start a neat step at nine on weekdays and are deepest at one and two; its clinics bunch around one. Mexico’s private hospitals turn red from seven; the planned caesareans of its ministry hospitals crowd into the morning and early afternoon, with deep blue columns before dawn. The United States and Mexico’s ministry hospitals are somewhat paler. The two weekend rows lean blue, above all at night, though in the Brazilian and Mexican panels many weekend daytime cells are red.",

  { h: "Japan operates least and moves most", id: "four" },
  "How is the skew put into one number? Subtract nature’s week from the actual week cell by cell, add the absolute differences and halve. It reads simply: at least this share of births would have to change cell for the two weeks to match. If a week had two cells that nature splits evenly and births fell 70 to 30, at least 20% would have to move. It is a floor, not a count of interventions: moves in opposite directions that cancel out are invisible.",
  `Japan comes out at ${p1(jp.tv)} (95% interval ${p1(jp.ci![0])}–${p1(jp.ci![1])}), Brazil at ${p1(br.tv)} (${p1(br.ci![0])}–${p1(br.ci![1])}), Mexico at ${p1(mx.tv)} (${p1(mx.ci![0])}–${p1(mx.ci![1])}) and the United States at ${p1(us.tv)} (${p1(us.ci![0])}–${p1(us.ci![1])}). Drawing the same number of births at random from nature’s hours would fake less than 1% of movement, so these gaps are far beyond chance. Put another way, with a measure added after the main results: treating the week as a loop, turning nature’s week into the real one means carrying each birth at least ${D.rulers.emd_hours.jp.toFixed(1)} hours on average in Japan, ${D.rulers.emd_hours.us.toFixed(1)} in the US, ${D.rulers.emd_hours.br.toFixed(1)} in Brazil and ${D.rulers.emd_hours.mx.toFixed(1)} in Mexico. Counted in births, taking each country’s year, at least ${(movedAll / 1e6).toFixed(2)} million births would have to change hour: about ${thousands(movedN("us"))} in the US, ${thousands(movedN("br"))} in Brazil, ${thousands(movedN("mx"))} in Mexico and ${thousands(movedN("jp"))} in Japan.`,
  `The surprise is in the caesareans. Their shares are about ${p0(CS.jp)} in Japan[^facility], ${p0(CS.us)} in the US, ${p0(CS.mx)} in Mexico and ${p0(CS.br)} in Brazil. The country that operates least moves most; of the two that operate most, one comes second and one third. ‘A shifted clock is just how many caesareans are done’ does not hold between countries.`,
  { slot: "paradox" },
  `Inside a country, though, the line often holds. Japan’s hospitals operate on ${p0(D.jpSurvey.hospital.cs / D.jpSurvey.hospital.births)} and move ${p1(g("jp", "place:hospital").tv)}, its clinics ${p0(D.jpSurvey.clinic.cs / D.jpSurvey.clinic.births)} and ${p1(g("jp", "place:clinic").tv)}; Brazil’s for-profit hospitals ${p0(g("br", "sector:forprofit").cesarean!)} and ${p1(g("br", "sector:forprofit").tv)}, its public ones ${p0(g("br", "sector:public").cesarean!)} and ${p1(g("br", "sector:public").tv)}; Mexico’s private hospitals ${p0(g("mx", "sector:private").cesarean!)} and ${p1(g("mx", "sector:private").tv)}, its ministry ones ${p0(g("mx", "sector:ssa").cesarean!)} and ${p1(g("mx", "sector:ssa").tv)}. In most comparisons inside a country, the categories that operate more are also more skewed. Mexico’s civil servants’ hospitals are an exception: ${p0(ISSSTE.cesarean!)} caesarean, less than private care, yet more moved (${p1(ISSSTE.tv)}). This is a correlation, not a cause. Across borders it breaks: something else decides where a whole country stands.`,
  "Before going on, is that ranking sound? The share moved is one measure among several, and another might reverse it.",
  { slot: "rulers" },
  "Japan comes first under all ten measures; that much is solid. The other three are not: by weekend shortfall the US passes Brazil and Mexico, by the weekday 8–18 excess the US passes Mexico, by the holiday gap Mexico is above Brazil. So the study says Japan moves most and does not rank the rest. Changing the ruler also removes the most doubtful premise, nature’s hours: against the four pooled, against the US, or against a perfectly even week, Japan is still in front.",
  "One property has to be stated. The smaller the sample, the larger the share moved comes out, because random ups and downs always count as movement. A small hospital with a few hundred births a year would read too high. Try it yourself.",
  { slot: "sampler" },
  `With 20 births drawn the share comes out near nine-tenths; with 200 it is still about four-tenths; with 2,000 it is still a point or two high; only around 20,000 does it meet the figure for all births (${p0(jp.tv)} for Japan). So every group also has a chance floor. The facility-by-facility analysis further down looks at the weekday-daytime share instead, which small samples do not push upward, and takes only facilities with at least 500 births a year.`,

  { h3: "What goes missing is mostly the night" },
  "The figure most often quoted for a shifted clock is how many fewer births weekends see, which sounds like a matter of doctors not working weekends. Cut the week in four instead: weekdays and weekends, each into 8 to 18 and the rest.",
  { slot: "blocks" },
  `In all four countries the missing births are overwhelmingly outside the daytime: Japan ${p0(blocksOf("jp").night)}, the US ${p0(blocksOf("us").night)}, Brazil ${p0(blocksOf("br").night)}, Mexico ${p0(blocksOf("mx").night)}. Weekend daytime is not short by much: Japan’s is ${p0(blocksOf("jp").ratio[2])} of what nature would give and the US ${p0(blocksOf("us").ratio[2])}, while Brazil’s and Mexico’s are above it (${p0(blocksOf("br").ratio[2])} and ${p0(blocksOf("mx").ratio[2])}). Drawing the day as 7 to 19 or 9 to 17, or measuring against a perfectly even week, the share is never below ${p0(nightLow)}; counting only the eight hours from 22 to 6 as night, at least ${p0(nightNarrow)} of the shortfall still falls there. Births have moved mainly from the night into weekday daytime. The weekend ratio is easy to compute and compare, but it sees only a corner of this; subtracting all 168 cells is what catches the movement between night and day.`,

  { h: "Japan’s weekends", id: "japan" },
  `Japan’s shape is the clearest. Among ${n(jp.n)} births in 2024, a weekend day saw ${p0(jp.weekend)} as many as a weekday; walls stand at nine and at one to two, and on a Tuesday those two afternoon hours hold about three times nature’s share. The shape is deepening: in 2014 the weekend ratio was ${p0(T0[2])} and the share moved ${p1(T0[1])}; by 2024 they were ${p0(T1[2])} and ${p1(T1[1])}, while births fell from ${(T0[4] / 1e6).toFixed(2)} million to ${(T1[4] / 1e6).toFixed(2)} million. The weekend ratio fell in both kinds of institution: from ${p0(JPH[0][2])} to ${p0(JPH.at(-1)![2])} in hospitals and from ${p0(JPC[0][2])} to ${p0(JPC.at(-1)![2])} in clinics.`,
  "Operating little does not mean the hour is left alone. First, a floor: put every caesarean on a weekday, let all other births follow nature, and how low can weekends go?",
  { slot: "bound" },
  `No lower than ${p0(B.all.bound)} of a weekday. The actual figure is ${p0(B.all.observed)} (2023, the year of the caesarean share). The same holds apart: hospitals operate on ${p0(B.hospital.cs)}, the floor is ${p0(B.hospital.bound)} and the fact ${p0(B.hospital.observed)}; clinics ${p0(B.clinic.cs)}, ${p0(B.clinic.bound)} and ${p0(B.clinic.observed)}. Even with not one caesarean at weekends, the real figure is out of reach. To match it, besides every caesarean on a weekday, about 6% of vaginal births must also be moved there. That is an inference, assuming births nobody schedules follow nature.`,
  "Which vaginal births get a time? Induced ones, for a start. Another kind has grown fast: planned epidural birth, with admission on a set day, drugs to start labour and an epidural. A health ministry deck of February 2026 puts epidural deliveries at 8.6% in September 2020 and 13.8% in September 2023. In its compilation of website listings, 840 facilities offer epidural birth (700 of them on request); 540 (64%) plan the delivery and only 332 can give it round the clock. The same deck notes that only 96 of 295 regional perinatal centres have an anaesthetist in the building at all hours[^epidural]. Where anaesthetists are scarce, wanting an epidural means fitting the birth into hours when one is there. It is a plausible mechanism; how much it contributes this data cannot show, since vital statistics do not record the way of birth.",
  `The shortfall has not always been this wide. The facility survey runs every three years, so the same floor can be taken back. In 2014, for hospitals and clinics together, the lowest weekend ratio with every caesarean on a weekday was ${p0(J(2014, "all").bound)} and the actual one ${p0(J(2014, "all").observed)}: almost the same, so caesareans were roughly enough (taking nature’s weekend ratio as ${p0(B.natural.weekend)}). Hospitals on their own were already ${short(2014, "hospital")} points below their floor, and against a perfectly even week the combined floor is ${p0(J(2014, "all").boundEven)}, which caesareans cannot account for. The actual figure fell short of the floor by ${short(2017, "all")} points in 2017, ${short(2020, "all")} in 2020 and ${short(2023, "all")} in 2023. The part that needs some other arrangement has mostly grown in the last three years. Over the same years epidurals rose from ${p1(J(2020, "all").epidural!)} of deliveries to ${p1(J(2023, "all").epidural!)}. Split by type the direction agrees: clinics’ epidural share rose more (${p1(J(2020, "clinic").epidural!)} to ${p1(J(2023, "clinic").epidural!)}) and their gap opened more (${short(2020, "clinic")} to ${short(2023, "clinic")} points); hospitals’ rose less (${p1(J(2020, "hospital").epidural!)} to ${p1(J(2023, "hospital").epidural!)}) and their gap less (${short(2020, "hospital")} to ${short(2023, "hospital")}).`,
  { slot: "japangap" },
  "Two kinds of institution at two dates can line up without one causing the other. 2020 was a pandemic year, when admissions and induction may have been unusual, and induction without anaesthesia also pushes births into weekdays. It gives a direction to check: if epidurals keep spreading while anaesthetists’ rotas stay as they are, the gap should widen. The survey of September 2026 will show whether it has.",
  "The other feature is where births happen. About 45% of Japan’s births in 2024 were in obstetric clinics with few doctors, whose peak is sharper than the hospitals’ and sits around one o’clock. One maternity clinic’s blog says that nearly all its planned caesareans are done in the 13:00 hour[^hiramatsu]; that is one clinic, not all. Clinics operate about half as often as hospitals, yet their weekend days still see three-tenths fewer births than weekdays.",
  "Holidays are a natural check. They are short-handed like weekends but fall on any weekday, which rules out ‘weekends are just different’.",
  { slot: "holidays" },
  "In 2024 Japan’s holidays saw 32% fewer births than the same weekday in the four weeks either side; New Year’s Day 55% fewer in hospitals and 45% in clinics. Private care in Mexico and Brazil shows it as strongly, with 66% and 64% fewer at Christmas; public care far less, 29% in Mexico’s ministry hospitals and 20% in Brazil’s public ones. Spontaneous labour does not know the holidays; the gap can only come from births whose day could be chosen.",
  { h3: "Where did the missing births go?" },
  "Fewer births on a holiday does not mean fewer births in all: the child arrives some day, and the question is which. Lay late December 2023 out day by day against the usual for the same weekday that autumn.",
  { slot: "christmas" },
  `Taking October and November as usual, Brazil’s for-profit hospitals had ${n(-xBF.holiday)} fewer births on 23–25 December and ${n(xBF.before + xBF.after)} extra in the week before and the days after; Mexico’s private hospitals had ${n(-xMP.holiday)} fewer and made up ${p0(xMP.moved)}. With the other two baselines these two groups make up between ${lo(moved("br.forprofit", "mx.private"))} and ${hi(moved("br.forprofit", "mx.private"))}: most of what was missing arrived close by. Public care differs. Brazil’s public hospitals make up ${lo(moved("br.public"))}–${hi(moved("br.public"))}, depending on the baseline; Mexico’s ministry hospitals show none under any of the three, their births falling all through December so that the season swamps the holiday. A study of California, with a wider window, found the same: 18% fewer births on and just after holidays, the missing ones moved to between 11 days before and 16 days after, caesareans about half of them, high-risk births moved more often, and little sign of harm to the babies[^jole]. This study looks only a few days either side; what it can confirm is that in for-profit and private care most of the gap is filled nearby. Japan’s Golden Week is also flanked by busy days, but its baseline is climbing at that time of year, so no reliable share can be given.`,
  { h3: "Can the day be chosen?" },
  "So far this is about choosing the hour. Can the day itself be chosen? Some days act through neither the weekday nor the list of holidays; what matters is how people regard them. The measures, and a bet on the rokuyō, were written into the rule file before computing[^rule].",
  "The first is the rokuyō. Many Japanese calendars still print six labels, Taian and Butsumetsu among them, which follow the old lunar calendar and have nothing to do with weekdays or holidays: Taian is good for celebrations, Butsumetsu bad for everything. The bet: in hospitals and clinics by day, Taian has at least 1% more births than Butsumetsu; at night, and in birth centres and homes, the difference is under 1%. It was already known that someone had looked at lucky days in Japan’s births of 2018–2025; that web essay reports slightly more on Taian, in the daytime only[^tkmt]. So this is a recheck over more years with a different measure, not a blind test.",
  { slot: "sixdays" },
  `The daytime bet came off. On the ${n(SIX.days[0])} Taian days of 2014–2024, births in hospitals and clinics between 8 and 18 ran ${p1(SIX.ratio[0] - 1)} above the usual; on the ${n(SIX.days[5])} Butsumetsu days ${p1(1 - SIX.ratio[5])} below: a gap of ${pt(SIX.diff)} points (95% interval ${pt(SIX.diffCi[0])}–${pt(SIX.diffCi[1])}). At night the two differ by ${signedPt(SIXN.diff)} points, with an interval across zero, as bet. In birth centres and homes the difference is ${signedPt(SIXH.diff)} points, also under 1%, but births are too few and the interval too wide for this to count as a test. In numbers, Taian daytimes add about ${n(taianExtra)} births a year. A small shift, and where one would expect it.`,
  `The labels follow the old lunar calendar, so one may suspect the Moon. Within a lunar month the six come round every six days, at its start, middle and end alike: ${p1(MOON.nearFullShare[0])} of Taian days and ${p1(MOON.nearFullShare[5])} of Butsumetsu days fall on the 13th to 17th of the lunar month. Grouped by phase instead, daytime births near the full moon are ${p1(MOON.full.ratio)} of the usual and near the new moon ${p1(MOON.new.ratio)}. The Moon does not explain the gap. This was checked after seeing the result.`,
  "The second kind buys something more solid. Japan’s school year divides after 1 April: a child born that day joins those born over the previous year and is the youngest of the class; one born on 2 April starts a year later and is the oldest of the next. The economist Hitoshi Shigeoka found that more than 1,800 births a year are shifted from the week before the cutoff to the week after[^shigeoka]. His reading: older children in a class do better at school, and some parents value that lasting gain above the childcare saved by starting a year earlier.",
  { slot: "cutoff" },
  `The data of 2014–2024 show it plainly. On 1 April, daytime births in hospitals and clinics fall ${p0(1 - CUT.apr1)} short of the usual, short in every one of the 11 years; on 2 April they run ${p0(CUT.apr2 - 1)} over. Apart, by day, the two dates are ${signedPct(CUTH.apr1 - 1)} and ${signedPct(CUTH.apr2 - 1)} in hospitals and ${signedPct(CUTC.apr1 - 1)} and ${signedPct(CUTC.apr2 - 1)} in clinics. Nights move little (${signedPct(CUTN.apr1 - 1)} on 1 April, ${signedPct(CUTN.apr2 - 1)} on 2 April), and birth centres and homes show no gap. Counting all hours, the week before the cutoff is short by ${n(Math.round(-CUTA.missingPerYear))} births a year and the week after has ${n(Math.round(CUTA.extraPerYear))} extra; with another choice of comparison period the shortfall lies between ${n(Math.round(-CUTA.missingMarchOnly))} and ${n(Math.round(-CUTA.missingAprilOnly))}. Not all the missing births reappear the following week. 1 April also opens Japan’s fiscal year, when hospital staff move posts, which may be part of the gap. Is the first of any month short? Against the same weekday in the four weeks either side, daytime births on 1 April are ${p0(firstApril)} of the usual, while the first of every other month from February to December is at least ${p0(firstLow)}. This check too was added after seeing the result.`,
  `The single hour from midnight on 2 April is also ${p0(CUT0.apr2 - 1)} above usual, high in ${CUT0.apr2Above} of 11 years. Takahashi reported that hour as significantly high until 2001 and suspected fictitious reporting on birth certificates[^takahashi]; by this study’s measure it was still high in 2014–2024. The data cannot tell whether births late in the evening are recorded on the next day or some labours are held past midnight.`,
  `29 February comes round once in four years. Takahashi had already reported that after 2000, births in hospitals and clinics from 1 to 5 p.m. fell about 35% short on 29 February and 1 April[^takahashi]; this rechecks it for 2014–2024. On that day in 2016, 2020 and 2024, daytime births in hospitals and clinics were ${leap[0]}, ${leap[1]} and ${leap[2]} below the same weekday (in 2020 it was a Saturday, with few scheduled births anyway).`,
  `Having the means to choose a day does not mean anyone will. A United States study found no evidence that parents time births so a child can start school a year sooner; shifts near a cutoff appeared only where it fell on a weekend or holiday[^dce]. In Japan, Taian adds about ${p0(SIX.ratio[0] - 1)} to its daytime, while 1 April loses ${p0(1 - CUT.apr1)} of its daytime births, mainly it seems to the school-year line, though the staff changes of the new fiscal year may be part of it. How hard people choose depends on what the day buys. That is the author’s judgment.`,

  { h: "Inside a country", id: "inside" },
  `Split by way of birth, the technology’s own fingerprint appears. In the US in 2023, only ${p1(M["us.spontaneous"].tv)} of spontaneous vaginal births had moved, with weekends at ${p0(M["us.spontaneous"].weekend)} of weekdays; induced vaginal births ${p1(M["us.induced"].tv)}; caesareans after labour ${p1(M["us.trial"].tv)}; caesareans without labour ${p1(M["us.scheduled"].tv)}, with weekends at ${p0(M["us.scheduled"].weekend)} and 14% of them in the single hour from 8 a.m. The National Center for Health Statistics saw the same in 2013 data[^db200]. Brazil and Mexico look alike: caesarean clocks bulge into morning and afternoon, vaginal ones are nearly round.`,
  { slot: "modes" },
  `The fingerprint is much the same everywhere; what differs is which births each country sends down which road. The first bet, as written, was that the widest gap in share moved between institutional groups inside a country would exceed the widest gap between countries. Counting birth centres, births at home and planned home births, it holds in Japan (${pt(anyGap("jp"))} points), the US (${pt(anyGap("us"))}) and Mexico (${pt(anyGap("mx"))}), not in Brazil (${pt(anyGap("br"))}). But the near-natural groups are the very births that define nature’s hours, so a gap was all but certain. So after the data were downloaded and before any group result (by then the hourly pattern of Japan’s places of birth had been seen), a stricter version comparing only hospital-type groups was added and made the one that counts. Guess how it came out.`,
  { slot: "groups" },
  `In the strict version, mostly it was not. Countries differ by at most ${pt(between)} points; Japan’s hospitals and clinics by ${pt(gap("jp"))}, the three US payers by only ${pt(gap("us"))}, Brazil’s public, non-profit and for-profit hospitals by ${pt(gap("br"))}; only Mexico’s five systems, at ${pt(gap("mx"))}, differ more than countries do. The US is the oddest: hospital births paid by Medicaid and by private insurance keep almost the same clock, self-pay is skewed a little less. The gap is wider by attendant: ${p1(g("us", "attend:cnm").tv)} moved for certified nurse-midwives, ${p1(g("us", "attend:doctor").tv)} for doctors, ${p1(g("us", "attend:midwife").tv)} for the small number of other midwives. That mostly reflects the way of birth: among vaginal births alone, nurse-midwives and doctors stand at ${p1(ATT.cnm)} and ${p1(ATT.doctor)}.`,
  `The second bet was that among low-risk first births (first, single, at term, head-down in the US) more than half the gap would remain. It holds in Brazil: public ${p1(g("br", "sector_first:public").tv)}, non-profit ${p1(g("br", "sector_first:nonprofit").tv)}, for-profit ${p1(g("br", "sector_first:forprofit").tv)}, ${p0(gapFirst("br") / gap("br"))} of the gap left. It holds in Mexico: ministry ${p1(g("mx", "sector_first:ssa").tv)}, social security ${p1(g("mx", "sector_first:imss").tv)}, private ${p1(g("mx", "sector_first:private").tv)}, civil servants’ ${p1(g("mx", "sector_first:issste").tv)}. It fails in the US, where the three payers were close to begin with (${pt(gap("us"))} points shrinking to ${pt(gapFirst("us"))}). Japan’s table has neither parity nor presentation.`,
  "So the shift in Brazil’s and Mexico’s private care is not only different patients: the same first, single, term births more often land in working hours there. This is still not causal evidence; people who choose private hospitals may prefer to choose their date.",
  "One level further down, facility by facility: certificates in Brazil and Mexico carry a facility code, and 1,196 facilities in Brazil and 705 in Mexico had at least 500 births in the year.",
  { slot: "facilities" },
  "Overall, facilities that operate more also gather more births into weekday daytime, with rank correlations of 0.55 and 0.50. Within categories the two countries part. In Brazil’s public and non-profit hospitals the link holds (0.68 and 0.57); in its for-profit ones it is only 0.29, where caesareans already run above four in five and a few points more change nothing. In Mexico every system’s internal correlation is weak (0.07–0.29), so the overall link comes mainly from differences between systems. In Mexico, then, the clock looks set by which system a hospital belongs to; in Brazil’s public and non-profit hospitals, how much the hospital operates matters too. This section was explored after the main results and was not in the rule.",

  { h: "Who sets the hour", id: "who" },
  "Cut the day into quarter hours and the rota leaves marks.",
  { slot: "shifts" },
  "Planned caesareans in Mexico’s ministry hospitals peak at nine to ten, almost vanish at seven (0.4% of the day’s), and dip again around two and eight in the evening, while vaginal births in the same hospitals run nearly flat. Caesareans in Brazil’s public hospitals sag at one and seven p.m. These dips sit near usual shift changes in public hospitals, as if nobody opens a theatre while handing over. That is an inference; no official rota was found.",
  "Private and for-profit care looks different. Planned caesareans in Mexico’s private hospitals start abruptly at seven (from 2.3% in the six o’clock hour to 7.1% at seven and 14.0% at eight) and then slide down; Brazil’s for-profit hospitals also start at seven. An early start, a thin afternoon and almost nothing at night look like an operating list drawn up around a doctor’s diary.",
  "Three ways of fixing an hour show up. Booking: doctor and mother agree a day and time, typical of caesareans and most complete in private care. Shifts: in public hospitals theatres and anaesthesia follow the rota, leaving gaps at handover. Process: induction starts a drug at some hour and the child arrives several hours later, pushing births into afternoon and night with a much smaller skew than booking. Which road a technology takes decides its shape on the clock.",
  { h3: "Born when, and probably how" },
  `Read the same records the other way: knowing only when a child was born, how much can be guessed about how? In US hospitals ${p1(hours.day)} of births on weekdays from 8 to 18 were caesareans, against ${p1(hours.off)} at night and weekends: ${p0(hours.tue)} of babies born on a Tuesday at 8 a.m., only ${p0(hours.sun)} of those born on a Sunday at 3 a.m. In Brazil’s for-profit and Mexico’s private hospitals more than four births in five are caesareans overall and most cells are dark; the lowest hours fall to ${p0(csLow("br.forprofit"))} and ${p0(csLow("mx.private"))}, and the shade still follows working hours. These are compositions: daytime shares are high partly because caesareans are booked by day and partly because vaginal births are spread evenly round the clock.`,
  { slot: "cshour" },
  "A study of Spanish public hospitals used the same clue: emergency caesareans were more frequent in the first part of the night although mothers looked the same as by day; the authors linked it to doctors’ time and found that such unwarranted operations lower Apgar scores, though not so far as to cause graver outcomes[^costa]. That was a causal study with the hour as instrument. This one does not take that step; it describes hours.",
  "A useful question back: can so simple a rule, scheduling some births and leaving the rest to nature, draw a given institution’s week? Try it.",
  { slot: "fit" },
  "For Japan’s hospitals the best fit puts 38% of births into weekdays 9 to 18 and explains 87% of the skew (in squares); clinics, 28% into 10 to 18. Brazil’s for-profit hospitals need 41% into 7 to 20, explaining 72%. A good fit means most of the skew can be described by one thing, weekday daytime; what it misses are the finer grain of night peaks, lunch breaks, handovers and holidays.",

  { h: "The weeks run early too", id: "weeks" },
  "An hour can be fixed in two directions: into the day, and earlier. One way to finish within a weekday is not to wait for labour, so births may gather at 37 and 38 weeks. What follows compares systems and is not evidence of cause.",
  { slot: "gest" },
  `In Mexico’s private hospitals ${p0(G["mx.private"]["38"])} of births are at 38 weeks, against ${p0(G["mx.ssa"]["38"])} in ministry and ${p0(G["mx.imss"]["38"])} in social security hospitals; in Brazil ${p0(G["br.forprofit"]["38"])} in for-profit and ${p0(G["br.public"]["38"])} in public ones. In the US the share born at 37–38 weeks rose from ${p0(share(us0, "37") + share(us0, "38"))} in 2014 to ${p0(share(us1, "37") + share(us1, "38"))} in 2023, as induction rose from ${p0(us0.induced!)} to ${p0(us1.induced!)}.`,
  "Does a week or two matter? A study of elective repeat caesareans found adjusted odds of adverse newborn outcomes of 2.1 at 37 weeks and 1.5 at 38, against 39, including breathing problems and intensive care[^tita]. A randomised trial in low-risk first-time mothers, on the other hand, found that induction at 39 weeks did not add caesareans but cut them from 22.2% to 18.6%, with no significant difference in serious newborn harm[^arrive]. Together they suggest that what matters may be which week and which mother, more than fixing a time as such. Registration data cannot speak to outcomes; this study only records how far the time moved.",

  { h: "When the rules change", id: "rules" },
  `Last, the rules. From 2014 to 2023 induction in the US rose from ${p0(us0.induced!)} to ${p0(us1.induced!)}. One would expect more induction to push births into weekdays. The opposite happened: weekends for induced vaginal births rose from ${p0(us0.inducedVaginal.weekend)} to ${p0(us1.inducedVaginal.weekend)} of weekdays, for all births from ${p0(us0.weekend)} to ${p0(us1.weekend)}, and the share moved fell from ${p1(us0.tv)} to ${p1(us1.tv)}. The induced clock had a plateau from one to five p.m. in 2014 (about 6.6% an hour); by 2023 it had spread into a gentle slope of 5.3–5.7%.`,
  "One reading: once induction is common enough, it stops being a few Monday-to-Friday bookings and becomes routine on the ward, with drugs started through afternoons and nights. That is a description, not an established cause. Over the same years a trial made induction at 39 weeks more acceptable[^arrive] and the induced population itself changed, and a time series cannot separate these. What is clear is only that using a technique more need not skew the week more.",
  "Brazil is the opposite case. Caesareans in private and for-profit care had long been very high. A rule of the health insurance regulator, issued in 2015 and in force from July that year, gave insured women access to caesarean rates by insurer, hospital and doctor, and required the partograph and a prenatal record card[^ans]; in 2016 the federal medical council required 39 weeks for a low-risk caesarean on request[^cfm].",
  { slot: "rules" },
  `In the two years before the rules the for-profit figures hardly moved: a caesarean share of ${p0(brF13.cesarean!)} and a weekend ratio of ${p0(brF13.weekend)} in 2013, ${p0(brF14.cesarean!)} and ${p0(brF14.weekend)} in 2014. Afterwards the for-profit caesarean share fell from ${p0(brF14.cesarean!)} in 2014 to ${p0(brF.at(-1)!.cesarean!)} in 2023, weekends went from ${p0(brF14.weekend)} back to ${p0(brF.at(-1)!.weekend)} of weekdays and the share moved from ${p1(brF14.tv)} to ${p1(brF.at(-1)!.tv)}: movement, not much of it, with 38 weeks still at ${p0(share(brF.at(-1)!, "38"))}. Over the same years public hospitals’ caesareans rose from ${p0(brP14.cesarean!)} to ${p0(brP.at(-1)!.cesarean!)} and their share moved from ${p1(brP14.tv)} to ${p1(brP.at(-1)!.tv)}. The lines are slowly converging. Again, this is a series without a control, mixed with the pandemic and changes in who goes where, and cannot be called the effect of the rules.`,
  `One study has run the test with a control group. Using birth records and the facility register for 2015–2017, with public and publicly contracted hospitals as controls and a sample of first births that were at term, single and head-down to mothers aged 18 to 35, it found that after the 39-week rule the share born before 39 weeks in private hospitals fell 2.3 points relative to public ones (1.7 when each kind of hospital is allowed its own trend). Scheduled caesareans before 39 weeks fell by about a quarter, but with trends only about 1 point remains, no longer significant; the overall caesarean rate did not change significantly[^melo]. Some operations seem to have moved past 39 weeks rather than disappeared. A rough look at the same thing here: among low-risk first births (Robson groups 1 and 2), the share born at 37–38 weeks fell in for-profit hospitals from ${p1(early("forprofit", 2014))} in 2014 to ${p1(early("forprofit", 2018))} in 2018, while public hospitals hardly moved (${p1(early("public", 2014))} to ${p1(early("public", 2018))}), narrowing the difference by ${pt(closed)} points. More than half of the for-profit fall came within 2015 (to ${p1(early("forprofit", 2015))}), before the 39-week rule of 2016. This measure has a single point before the rules, 2014, as the 2013 records carry no Robson group, so whether it was already falling cannot be told. After 2018 the for-profit share rose again, to ${p1(early("forprofit", 2023))} in 2023, but the public share rose more (${p1(early("public", 2023))}) and the difference went on narrowing. With no controls and a somewhat different sample, only the direction can be compared. The chart above can be switched to this measure.`,

  { h: "Whose week the same tool is fitted into", id: "meaning" },
  "Back to the question. Why is the same technology used so differently? For induction and caesarean section, the study can pull the four explanations partly apart.",
  { list: [
    "<b>The technology itself</b> was chosen to be the same everywhere, so it is a premise here and was not tested. In the three countries that record the way of birth, the same way draws a similar clock: caesareans bulge into the day, vaginal births are close to round.",
    "<b>Organisation and rotas</b> have the most direct evidence. Theatre start times, gaps at handovers, empty holidays, anaesthetists and planned delivery all point to who is free when.",
    "<b>Payers and rules</b> seem to matter less than expected: the two main US payers keep almost the same clock. After Brazil’s 39-week rule of 2016, a study with controls saw slightly fewer early first births among low-risk mothers in private hospitals; this study’s own series cannot tell whether the rule did it, and the hours moved back only a little. Ownership in Brazil and system in Mexico matter far more, but fees, rotas and patient mix are bundled inside them and this study cannot separate them.",
    "<b>Preference</b> can partly be measured: the rokuyō, the school-year line and 29 February all move some births to other days, by amounts that seem to follow what the day buys. How much of the private-care gap is mothers’ own choice registries still cannot separate, and the study has no data on social trust.",
  ] },
  "The caesarean rate says how much is done; the hour says when and who decides, and the two can part: Japan operates least and schedules hardest; the US induces more and its week grows flatter. Turning ‘institutions differ’ into a timetable gives something that can be measured and changed, beyond ‘each country is different’. That is the author’s judgment.",
  "A sceptic may ask three more things. Are the patients just different? Among low-risk first births most of the gap remains in Brazil and Mexico; the US had little gap to explain; Japan cannot be checked, which is a hole. Is scheduling bad? Putting births where staff are thickest may be a safety measure; the 1978 study saw higher perinatal mortality for weekend births but compared crude rates only and said so[^macfarlane]. This study does not judge good or bad, only how much is scheduled. Is the ruler crooked? Against the four pooled, the US, or a perfectly even week, Japan is still first.",
  "The switches below take one kind of birth off the books to see the week that remains.",
  { slot: "switches" },
  "It only takes the total apart. Without scheduled caesareans the US share moved falls from 16.6% to 11.4% and the week is still not level; without planned caesareans Mexico’s falls from 17.2% to 14.9%; without hospitals, what remains in Japan (clinics and a few births outside hospital) has still moved 23.8%, without clinics 28.6%. No single part explains it all.",
  "What use is this for other technologies? ‘Institutional differences’ is often one vague item. The clock offers a measure that can be copied: take a technology that time-stamps each use and compare with the pattern when nobody arranges it. Mobile payments, telemedicine and generative AI all leave time stamps; before asking what they changed, one could ask whose time they were fitted into. That is a suggestion, not yet done.",
  "A change worth watching is coming. An amendment to Japan’s health insurance law passed in 2026 (Act No. 31 of Reiwa 8) will, within two years of promulgation, change how normal birth is paid for, with insurance paying a uniform basic price per delivery; for a transitional period facilities may keep the old lump sum[^law]. It changes how the price is set and paid, not directly who is on duty when. If clinics’ weekends move visibly afterwards, fees and business were setting the hour too; if they barely move, staffing is the likelier cause. The same e-Stat table can be read around 2030, though it cannot tell which clinics switched.",

  { h: "Method", id: "method" },
  "The unit is the hour of the week: Monday to Sunday times 0–23, 168 cells. Japan’s counts come from vital statistics crossed by place, month, day and hour; the US public file gives month and weekday only; Brazil and Mexico give the date and time on the certificate. Each cell is turned into a daily mean using the number of that weekday in the year, then normalised. Births without a time are left out.",
  `<b>Nature’s hours</b>: the 24-hour curve of the least medicalised births of the same country and year (US: uninduced vaginal births planned at home or in birth centres; Japan: birth centres and home; Brazil and Mexico: vaginal births outside health facilities), spread evenly over seven days. Japan’s years are pooled with neighbours when below 5,000. By the rule, if the natural group’s own weekend ratio differs from 1 by more than 5%, its measured week is used. All four were within 5% in the latest year; Japan’s ${spans(D.jpNatMeasured, "–", " and ")} were not and use the measured week, which changes the share moved by less than 0.7 points.`,
  "<b>Share moved</b> $= \\tfrac12\\sum_i |p_i - q_i|$, with $p$ the actual and $q$ the natural distribution. <b>Chance floor</b>: the 97.5th percentile of the distance for samples of the group’s size drawn from $q$. <b>Intervals</b>: 2,000 bootstrap draws of both the group and the natural births, bias removed. <b>Carrying distance</b>: with the week as a loop, the least mean hours each birth must move to turn $q$ into $p$.",
  "<b>Schedule model</b>: the week is about $(1-s)\\,q + s\\,u_{[a,b)}$, $u$ uniform on weekdays between $a$ and $b$, with $a$ from 6 to 10 and $b$ from 14 to 20, chosen with $s$ by least squares. <b>Floor</b>: a share $x$ of caesareans and $y$ of vaginal births fall evenly on the five weekdays, the rest follow nature’s weekend ratio; done for each of the four years of the facility survey.",
  "<b>Holiday gap</b>: births on the day against the mean of the same weekday in the four weeks either side, holidays excluded. <b>Low-risk first births</b>: first, single, at term (and head-down in the US); in Brazil the certificate’s Robson groups 1 and 2.",
  "<b>Choosing the day</b> (Japan’s daily data only): the old calendar is computed from new moons and principal solar terms in Japan time (tools/birth/kyureki.py) and checked against known leap months, lunar new years and a published calendar of December 2024. The usual is the mean of the same weekday in the four weeks either side; for the school cutoff, 5–25 March and 9–28 April.",
  `The rule written beforehand, two clarifications, what was added after seeing the main results and a later bet on the rokuyō, written before computing it, are all logged in the ${a(U.rule, "rule file")}[^rule]. Of the predictions written beforehand, a wider gap inside countries than between them held as written in Japan, the US and Mexico and largely failed in the strict, hospital-only version that counts; the low-risk gap held in Brazil and Mexico and failed in the US; more births on Taian than on Butsumetsu held in hospitals and clinics by day (something like it had been reported before). Exploratory parts (by way of birth, quarter-hour curves, facility points, carrying distance, the floor and the gap by year, the days round holidays, caesarean share by hour, the day and night blocks, the baselines and hours of the rulers that the rule did not name, and taking kinds of birth out) are marked as such.`,

  { h: "Data and limits", id: "data" },
  "Japan’s e-Stat birth table 7[^jp], the NCHS natality public-use files[^us], Brazil’s SINASC and facility register CNES from DATASUS[^br], and Mexico’s SINAC open data[^mx], downloaded on 31 December 2026 and 1 January 2027. The aggregates on this page are on the download page.",
  { list: [
    "The registries differ. Japan records no way of birth, the table used here has no weeks of gestation, and its caesarean share comes from a facility survey, not the same records; the US gives weekdays without dates, so no holidays.",
    "Times in Brazil and Mexico are written by whoever fills in the certificate, with some heaping on the hour and half hour; it blurs the quarter-hour detail, not the hourly results.",
    "Nature’s hours rest on a small, self-selected group. Changing the ruler tests the ranking, not the definition of what is natural.",
    "Institutions, payers and mothers’ choices are entangled; the study makes no causal claim and does not judge which arrangement is better for mother or child.",
    "Choosing the day was tested on Japan only: the rokuyō and the 1 April school line are Japanese, and 29 February was not examined elsewhere.",
    "Facilities are not named or coded, and cells with fewer than 10 births are not published.",
  ] },
];

const notes = (zh: boolean): Record<string, string> => {
  const colon = zh ? "：" : ": ", stop = zh ? "。" : ".", year = (y: string) => (zh ? `（${y}）` : ` (${y})`);
  return {
  jp: `${a(U.jp, zh ? "e-Stat 人口动态调查 出生 7 表" : "e-Stat, Vital Statistics, birth table 7")}${colon}${zh ? "出生数，按出生场所、月、日、时，2014—2024 年。" : "births by place, month, day and hour, 2014–2024."}`,
  us: `${a(U.us, zh ? "美国卫生统计中心出生公开文件" : "NCHS Vital Statistics, natality public-use files")}${colon}2014, 2016, 2018, 2020, 2023${stop}`,
  br: zh ? `巴西卫生部 DATASUS：SINASC（出生）与 CNES（机构登记），文件服务器 ftp.datasus.gov.br/dissemin/publicos，2013—2023 年中的 ${D.brTrend.public.length} 年。` : `Brazil’s DATASUS: SINASC (births) and CNES (facility register), file server ftp.datasus.gov.br/dissemin/publicos, ${D.brTrend.public.length} years of 2013–2023.`,
  mx: `${a(U.mx, zh ? "墨西哥卫生部 SINAC 公开数据" : "Mexico’s health ministry, SINAC open data")}${colon}2023${stop}`,
  facility: `${a(U.facility, zh ? "厚生劳动省《令和 5 年医疗设施（静态·动态）调查·病院报告概况》，表 14、表 15（印刷页码第 17 页）" : "MHLW, Overview of the 2023 Survey of Medical Institutions and Hospital Report, tables 14 and 15 (p. 17)")}${colon}${zh ? "2014、2017、2020、2023 年各年 9 月的分娩、剖宫产与无痛分娩件数，以及 2023 年分娩机构的担当医师数。" : "deliveries, caesareans and epidurals in September of 2014, 2017, 2020 and 2023, and doctors in charge of births in 2023."}`,
  epidural: `${a(U.epidural, zh ? "厚生劳动省《安全的无痛分娩提供体制》资料（2026 年 2 月 18 日）" : "MHLW deck on the safe provision of epidural birth (18 February 2026)")}${zh ? "，PDF 第 3、13、18 页；网站登记信息截至 2024 年 8 月，不是全数调查。" : ", PDF pages 3, 13 and 18; website listings as of August 2024, not a complete survey."}`,
  macfarlane: `Macfarlane A. ${a(U.macfarlane, "Variations in number of births and perinatal mortality by day of week in England and Wales")}. BMJ 1978;2:1670–3.`,
  martin: `Martin P, Cortina-Borja M, et al. ${a(U.martin, "Timing of singleton births by onset of labour and mode of birth in NHS maternity units in England, 2005–2014")}. PLOS ONE 2018;13:e0198183.`,
  costa: `Costa-Ramón AM, Rodríguez-González A, Serra-Burriel M, Campillo-Artero C. ${a(U.costa, "It’s about time: Cesarean sections and neonatal health")}. J Health Econ 2018;59:46–59.`,
  tita: `Tita ATN, et al. ${a(U.tita, "Timing of elective repeat cesarean delivery at term and neonatal outcomes")}. N Engl J Med 2009;360:111–20.`,
  arrive: `Grobman WA, et al. ${a(U.arrive, "Labor induction versus expectant management in low-risk nulliparous women")}. N Engl J Med 2018;379:513–23.`,
  cfm: `${a(U.cfm, zh ? "巴西联邦医学委员会第 2.144/2016 号决议的说明" : "Brazil’s Federal Council of Medicine on Resolution 2,144/2016")}${year("2016")}${stop}`,
  ans: `${a(U.ans, zh ? "巴西健康保险监管局第 368 号规范决议" : "Brazil’s ANS, Normative Resolution 368")}${year("2015")}${stop}`,
  law: `${a(U.law, zh ? "厚生劳动省医疗保险部会资料：健康保险法等部分修正法（令和 8 年法律第 31 号）概要" : "MHLW insurance committee papers on the 2026 amendment to the Health Insurance Act (Act No. 31)")}${year(zh ? "2026 年 10 月" : "October 2026")}${zh ? "，PDF 第 3、4、7 页" : ", PDF pages 3, 4 and 7"}${stop}`,
  db200: `Mathews TJ, Curtin SC. ${a(U.db200, "When are babies born: morning, noon, or night? Birth certificate data for 2013")}. NCHS Data Brief 200, 2015.`,
  hiramatsu: `${a(U.hiramatsu, "分娩時刻、昼間？夜間？")}${colon}${zh ? "ちくご・ひらまつ産婦人科医院的博客，2018 年 8 月 31 日。" : "blog of the Chikugo Hiramatsu maternity clinic, in Japanese, 31 August 2018."}`,
  tkmt: `${a(U.tkmt, "日本の赤ちゃんは大安より「ゾロ目」に集まる ── 629万人の出生データ")}${colon}${zh ? "关于日本 2018—2025 年出生数据的网文，未经同行评议。" : "a web essay in Japanese on Japan’s births of 2018–2025, not peer reviewed."}`,
  rule: `${a(U.rule, zh ? "研究规则与改动记录" : "The study’s rule and change log")}${zh ? "（tools/birth/rule.md）。" : " (tools/birth/rule.md)."}`,
  jole: `Jacobson M, Kogelnik M, Royer H. ${a("https://doi.org/10.1086/712493", "Holiday, just one day out of life: birth timing and postnatal outcomes")}. J Labor Econ 2021;39(S2):S651–S702.`,
  shigeoka: `Shigeoka H. ${a("https://www.nber.org/papers/w21402", "School entry cutoff date and the timing of births")}. NBER Working Paper 21402, 2015.`,
  dce: `Dickert-Conlin S, Elder T. ${a("https://ideas.repec.org/a/eee/ecoedu/v29y2010i5p826-841.html", "Suburban legend: school cutoff dates and the timing of births")}. Econ Educ Rev 2010;29(5):826–841.`,
  takahashi: `Takahashi M. ${a("https://doi.org/10.1007/s12199-016-0560-0", "The distinctive characteristics of the hourly distribution of live births on specific days in Japan")}. Environ Health Prev Med 2016;21:501–522.`,
  wang: `Wang D, Wei T, Zhao F, Huang J. ${a("https://doi.org/10.1136/bmjopen-2023-076987", "Fertility policy changes, maternal and foetal characteristics and birth timing patterns at a tertiary referral centre in Beijing")}. BMJ Open 2024;14:e076987.`,
  melo: `Melo L. ${a("https://doi.org/10.1590/0101-41615122lbm", "Restricting the timing of elective CS: evidence from Brazil")}. Estudos Econômicos 2021;51(2):245–283.`,
  };
};

/** footnotes are written by name; number them in the order the text first calls them */
function numbered(blocks: Block[], zh: boolean): { blocks: Block[]; notes: string[] } {
  const order: string[] = [], src = notes(zh);
  const sub = (s: string) =>
    s.replace(/\[\^([a-z]\w*)\]/g, (_, k: string) => {
      if (!(k in src)) throw new Error(`no note called ${k}`);
      if (!order.includes(k)) order.push(k);
      return `[^${order.indexOf(k) + 1}]`;
    });
  const walk = (x: unknown): unknown =>
    typeof x === "string" ? sub(x) : Array.isArray(x) ? x.map(walk) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v)])) : x;
  return { blocks: blocks.map(walk) as Block[], notes: order.map((k) => src[k]) };
}

export const birth: Record<Lang, Analysis> = {
  zh: {
    title: "出生的钟点：同一套接生技术，排出了不同的一周",
    dek: "引产和剖宫产在哪里都是同一套东西。把日本、美国、巴西和墨西哥的 835 万次出生按星期和钟点排开，就能看到这套东西被排进了谁的一周。剖宫产做得最少的日本，离“自然的一周”最远。",
    date: "2027 年 1 月",
    minutes: 30,
    ...numbered(zhBlocks, true),
  },
  en: {
    title: "The hour of birth: the same tools, a different week",
    dek: "Induction and caesarean section are the same tools everywhere. Lay 8.35 million births in Japan, the United States, Brazil and Mexico out by weekday and hour and you see whose week those tools were fitted into. Japan, which operates least, sits furthest from nature’s week.",
    date: "January 2027",
    minutes: 32,
    ...numbered(enBlocks, false),
  },
};

const layout = (zh: boolean): AnalysisLayout => ({
  intro: "why",
  stats: zh
    ? [
        { num: `${(births / 1e4).toFixed(0)} 万`, lbl: "次出生", sub: "日本、美国、巴西、墨西哥的出生登记" },
        { num: p0(jp.tv), lbl: "日本至少要换钟点的出生", sub: "四国最多，剖宫产最少" },
        { num: p0(jp.weekend), lbl: "日本周末比工作日", sub: "2014 年还是 72%" },
        { num: p0(B.all.bound), lbl: "只靠剖宫产，周末比最低", sub: `实际 ${p0(B.all.observed)}，够不着` },
      ]
    : [
        { num: `${(births / 1e6).toFixed(2)}m`, lbl: "births", sub: "registries of Japan, the US, Brazil and Mexico" },
        { num: p0(jp.tv), lbl: "at least moved in Japan", sub: "most of four, with fewest caesareans" },
        { num: p0(jp.weekend), lbl: "Japan’s weekend vs weekday", sub: "72% in 2014" },
        { num: p0(B.all.bound), lbl: "lowest weekend ratio from caesareans alone", sub: `fact: ${p0(B.all.observed)}, out of reach` },
      ],
  patterns: zh
    ? [
        "<b>做得少，排得紧。</b>日本剖宫产最少，挪动比例却最高；剖宫产解释不了它的周末。",
        "<b>国内像剖宫产，国际不像。</b>同一国里，剖宫产多的类别多半钟点也偏得多；跨国以后这条线断了。",
        "<b>不只是病人。</b>只看低风险初产妇，巴西和墨西哥营利、私立机构的偏移大半还在。",
        "<b>排班留痕。</b>换班处的缺口、早上 7 时的开台、节日的空白，都指向谁在什么时候有空。",
        `<b>缺的主要是夜里。</b>四国少掉的出生至少有 ${p0(Math.min(...COUNTRIES.map((c) => blocksOf(c).night)))} 落在 8—18 时以外，只看周末会漏掉大头。`,
        `<b>日子也会挑。</b>在日本，大安的白天略多，4 月 1 日的白天少 ${p0(1 - CUT.apr1)}。`,
      ]
    : [
        "<b>Little surgery, tight schedule.</b> Japan operates least and moves most; caesareans cannot explain its weekends.",
        "<b>A line inside countries, not across.</b> Within a country, the kinds of institution that operate more mostly move more; across borders the line breaks.",
        "<b>Not just the patients.</b> Among low-risk first births, most of the private-care gap in Brazil and Mexico remains.",
        "<b>Rotas leave marks.</b> Gaps at handovers, starts at seven and empty holidays all point to who is free when.",
        `<b>Mostly the night.</b> At least ${p0(Math.min(...COUNTRIES.map((c) => blocksOf(c).night)))} of each country’s missing births fall outside 8 to 18; weekends alone miss most of it.`,
        `<b>Days get chosen too.</b> In Japan, Taian draws slightly more daytime births and 1 April loses ${p0(1 - CUT.apr1)} of them.`,
      ],
  setupPlacement: "back",
  setup: [],
  findings: (zh
    ? [
        ["nature", "没有人排班的时候，七天几乎一样", "对照"],
        ["four", "剖宫产最少的日本，一周挪得最多", "四国"],
        ["japan", "光靠剖宫产，解释不了日本的周末", "日本"],
        ["inside", "同一个国家里，医院之间的差别常常没有国与国那么大", "机构"],
        ["who", "钟点上留着排班的痕迹", "排班"],
        ["weeks", "钟点偏得多的机构，37、38 周出生也多", "孕周"],
        ["rules", "规则变了以后，钟点有动，方向不止一个", "规则"],
        ["meaning", "同一种技术，排进了谁的一周", "结论"],
      ]
    : [
        ["nature", "When nobody sets a rota, the seven days are nearly alike", "Yardstick"],
        ["four", "Japan operates least and moves its week the most", "Four countries"],
        ["japan", "Caesareans alone cannot explain Japan’s weekends", "Japan"],
        ["inside", "Inside a country, kinds of hospital often differ less than countries do", "Institutions"],
        ["who", "The rota leaves its marks on the clock", "Rotas"],
        ["weeks", "Where the clock is more skewed, more births come at 37–38 weeks", "Weeks"],
        ["rules", "After the rules changed the clock moved, not all one way", "Rules"],
        ["meaning", "Whose week the same tool is fitted into", "Conclusion"],
      ]
  ).map(([id, h, kicker]) => ({ id, h, kicker })),
  after: [],
  appendix: ["method", "data"],
  authors: zh
    ? ["选题：Dongxu Lee。资料查找、计算、图表与初稿借助了 AI 助手，文中的判断由作者负责。数字由脚本从四国公开的登记文件算出，规则和改动记录公开。"]
    : ["Topic: Dongxu Lee. An AI assistant helped find sources, do the calculations, draw the figures and draft the text; the judgements are the author’s own. Numbers are computed by script from the four registries’ public files, and the rule and its changes are public."],
});

export const birthLayout: Record<Lang, AnalysisLayout> = { zh: layout(true), en: layout(false) };
