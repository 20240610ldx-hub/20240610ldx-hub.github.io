/**
 * The report of 寒门出贵子吗 (examination-mobility). Every number from the China Biographical Database is read from
 * studies/examination-mobility-data.json, which tools/keju/build.py counts from the release named there; the official
 * and published figures are cited in the notes. Each kind of statement is marked in the text: record, estimate,
 * scenario or the author's judgement.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import D from "../studies/examination-mobility-data.json";

const a = (href: string, text: string) => `<a href="${href}" rel="noopener">${text}</a>`;
const U = {
  cbdb: `https://huggingface.co/datasets/cbdb/cbdb-sqlite/tree/main/history`,
  terms: "https://github.com/cbdb-project/cbdb_sqlite/blob/master/LICENSE.md",
  elman: "https://www.princeton.edu/~elman/documents/Civil_Service_Examinations.pdf",
  ho: "https://www.fulcrum.org/concern/monographs/3197xm16b",
  ms70: "https://zh.wikisource.org/wiki/%E6%98%8E%E5%8F%B2_(%E7%B6%AD%E5%9F%BA%E6%96%87%E5%BA%AB%E9%BB%9E%E6%A0%A1%E6%9C%AC)/%E5%8D%B770",
  ms69: "https://zh.wikisource.org/wiki/%E6%98%8E%E5%8F%B2_(%E7%B6%AD%E5%9F%BA%E6%96%87%E5%BA%AB%E9%BB%9E%E6%A0%A1%E6%9C%AC)/%E5%8D%B769",
  ms75: "https://zh.wikisource.org/wiki/%E6%98%8E%E5%8F%B2_(%E7%B6%AD%E5%9F%BA%E6%96%87%E5%BA%AB%E9%BB%9E%E6%A0%A1%E6%9C%AC)/%E5%8D%B775",
  ms289: "https://zh.wikisource.org/wiki/%E6%98%8E%E5%8F%B2_(%E7%B6%AD%E5%9F%BA%E6%96%87%E5%BA%AB%E9%BB%9E%E6%A0%A1%E6%9C%AC)/%E5%8D%B7289",
  ms40: "https://zh.wikisource.org/wiki/%E6%98%8E%E5%8F%B2_(%E7%B6%AD%E5%9F%BA%E6%96%87%E5%BA%AB%E9%BB%9E%E6%A0%A1%E6%9C%AC)/%E5%8D%B740",
  qsg: "https://zh.wikisource.org/wiki/%E6%B8%85%E5%8F%B2%E7%A8%BF/%E5%8D%B7108",
  jngy: "https://zh.wikipedia.org/wiki/%E6%B1%9F%E5%8D%97%E8%B4%A1%E9%99%A2",
  gk: "https://zh.wikipedia.org/wiki/%E6%99%AE%E9%80%9A%E9%AB%98%E7%AD%89%E5%AD%A6%E6%A0%A1%E6%8B%9B%E7%94%9F%E5%85%A8%E5%9B%BD%E7%BB%9F%E4%B8%80%E8%80%83%E8%AF%95",
  nbs: "https://www.stats.gov.cn/sj/ndsj/2025/indexch.htm",
  gk24: "https://english.www.gov.cn/news/202406/07/content_WS6662aefac6d0868f4e8e7e8f.html",
  gk26: "http://english.scio.gov.cn/in-depth/2026-06/08/content_118536237.html",
  li: "https://doi.org/10.1017/S0305741015000314",
  reap: "https://fsi9-prod.s3.us-west-1.amazonaws.com/s3fs-public/277-inequality_pathway_to_college.pdf",
  cd: "https://www.chinadaily.com.cn/a/202209/22/WS632bc472a310fd2b29e7926c.html",
  silent: "https://link.springer.com/article/10.1007/BF03397084",
  fu: "https://yiqinfu.github.io/posts/china-college-admissions-regional-inequalities-tsinghua/",
  wu: "https://doi.org/10.1177/2057150X16688144",
  wikiExam: "https://en.wikipedia.org/wiki/Imperial_examination",
  bj: "https://www.nber.org/papers/w35556",
  shiue: "https://ideas.repec.org/a/cup/jechis/v85y2025i2p370-410_3.html",
  jk: "https://papers.ssrn.com/sol3/papers.cfm?abstract_id=3255796",
};

const P = D.pooled, S = D.stock.drop, L = D.lineage, Q = D.qing;
/** the date on the release's file name, written out */
const day = (zh: boolean) => {
  const [y, m, d] = [D.releaseDate.slice(0, 4), +D.releaseDate.slice(4, 6), +D.releaseDate.slice(6)];
  return zh ? `${y} 年 ${m} 月 ${d} 日` : `${d} ${["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][m - 1]} ${y}`;
};
const licence = (zh: boolean) =>
  zh
    ? `本研究只读 2026 年 6 月 2 日单机版发布之前录入、且在单机版数据量以内的记录，按 ${a(U.terms, "CBDB 数据授权条款")}，这部分仍适用 CC BY-NC-SA 4.0。`
    : `Only records entered before the standalone release of 2 June 2026, and within its volume, are read; under the ${a(U.terms, "CBDB data licensing terms")} these remain CC BY-NC-SA 4.0.`;
/** 57 → 五成七 */
const cheng = (x: number) => {
  const n = Math.round(x), c = "一二三四五六七八九";
  return `${c[Math.floor(n / 10) - 1]}成${c[(n % 10) - 1] ?? ""}`;
};
const r = (x: number) => Math.round(x);
const n0 = (x: number) => x.toLocaleString("en-US");
const reg = (y: number) => D.regions.find((q) => q.year === y)!;
const prov = (name: string) => Q.provinces.find((p) => p.name === name)!.shares;
const pop = D.pop1393, popAll = pop.s + pop.n + pop.c;
const HH: Record<string, [string, string]> = { 民戶: ["民户", "Civilian"], 軍戶: ["军户", "Military"], 官戶: ["官户", "Official"], 匠戶: ["匠户", "Artisan"], 竈戶: ["灶户", "Salt-boiler"], 未詳: ["未详", "Unrecorded"] };
const houseTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["户类", "进士人数", "三代无官的比例"] : ["Household", "Graduates", "No office in three generations"],
    rows: D.household.map(([k, n, v]) => [HH[k as string][zh ? 0 : 1], (n as number).toLocaleString("en-US"), `${v}%`]),
    caption: zh ? "表 1. 按登科录所记户类分的寒门比例，1430—1610 年。" : "Table 1. Share of newcomers by the household category the rosters record, 1430–1610.",
    num: [1, 2],
    stack: true,
  },
});
const recTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["登科年份", "进士", "父祖有荣衔或散官", "父祖记为生员", "人均记兄弟", "兄弟有官职功名"] : ["Years", "Graduates", "Ancestors with titles", "Ancestors as licentiates", "Brothers listed per man", "Brothers with office or degree"],
    rows: D.recording.map((r) => [`${r.from}–${r.to}`, r.jinshi.toLocaleString("en-US"), `${r.honor}%`, `${r.sheng}%`, String(r.brothers), `${r.brothersWith}%`]),
    caption: zh ? "表 2. 登科录记录习惯的变化：后期的榜记得细得多。" : "Table 2. How the rosters’ recording habits changed: later ones record far more.",
    num: [1, 2, 3, 4, 5],
    stack: true,
  },
});
const C = D.coverage, RH = D.rollHumble;
const late = D.exams.filter((e) => e.year >= 1586 && e.year <= 1610);
const lateAll = late.map((e) => e.share[31]), lateBase = late.map((e) => e.share[1]);

const notes = (zh: boolean) => [
  zh
    ? `China Biographical Database (CBDB)，哈佛大学等，版本 ${a(U.cbdb, D.release)}（${day(true)}）。${licence(true)}本研究的全部计数见 tools/keju/build.py。`
    : `China Biographical Database (CBDB), Harvard University and partners, release ${a(U.cbdb, D.release)} of ${day(false)}. ${licence(false)} Every count here is made by tools/keju/build.py.`,
  `${a(U.elman, "Benjamin A. Elman (1991), Political, Social, and Cultural Reproduction via Civil Service Examinations in Late Imperial China")}, <i>Journal of Asian Studies</i> 50(1), pp. 7–28. ${zh ? "本文引其第 14、17、18 页。" : "Cited here at pp. 14, 17 and 18."}`,
  `${a(U.ho, "Ho Ping-ti (1962), The Ladder of Success in Imperial China")}; E. A. Kracke (1947), <i>Harvard Journal of Asiatic Studies</i> 10. ${zh ? "何炳棣划分官员阶层与平民的界线见原书第 40—41 页（本研究读了第 1—52 页）。他的统计表和 Kracke 的文章没有读到，两人的三个比例仍转引自 Elman 第 18 页。" : "Ho’s line between the official class and commoners is at pp. 40–41 (pp. 1–52 were read for this study). His tables and Kracke’s article were not seen, so their three percentages are quoted through Elman, p. 18."}`,
  `${a(U.ms70, "《明史》卷七十·选举二")}${zh ? "（维基文库点校本）。" : " (History of the Ming, chapter 70; Wikisource collated text), in Chinese."}`,
  `${a(U.ms40, "《明史》卷四十至四十六·地理志")}${zh ? "，各府、布政司洪武二十六年编户口数。南直隶按府分入南卷和中卷。" : ", households and mouths of 1393 by prefecture and province. The Southern Metropolitan Region is split between the southern and central rolls by prefecture."}`,
  `${a(U.qsg, "《清史稿》卷一百八·选举三")}${zh ? "（维基文库）。" : " (Draft History of the Qing, chapter 108; Wikisource), in Chinese."}`,
  zh ? `${a(U.jngy, "“江南贡院”条目")}，同治十二年（1873 年）考试号舍 20644 间。维基百科中文版，2026 年 12 月 31 日读取。` : `${a(U.jngy, "“Jiangnan Examination Hall”")}, Chinese Wikipedia, read on 31 December 2026: 20,644 cells in 1873.`,
  zh ? `${a(U.gk, "“普通高等学校招生全国统一考试”条目")}：招生办法在 1938—1977 年间的变化，以及 1977 年约 570 万人参加考试、录取 27.3 万人。维基百科中文版。` : `${a(U.gk, "The gaokao article")} of the Chinese Wikipedia: the changes of admission methods from 1938 to 1977, and about 5.7 million sitting the 1977 exam with 273,000 admitted.`,
  zh ? `国家统计局《中国统计年鉴 2025》${a(U.nbs, "表 21-9、表 21-13")}：普通、职业本专科招生数和高等教育毛入学率。` : `National Bureau of Statistics, <i>China Statistical Yearbook 2025</i>, ${a(U.nbs, "tables 21-9 and 21-13")}: intake of undergraduate and junior-college students and the gross enrolment ratio of higher education.`,
  `${a(U.gk24, "gov.cn, 7 June 2024")}; ${a(U.gk26, "SCIO, 8 June 2026")}. ${zh ? "2024 年报名 1342 万，2026 年约 1290 万。" : "13.42 million registered in 2024 and about 12.9 million in 2026."}`,
  `${a(U.li, "Li, Loyalka, Rozelle, Wu and Xie (2015), Unequal Access to College in China")}, <i>The China Quarterly</i> 221, pp. 185–207. ${zh ? "本研究读的是摘要。" : "The abstract was read."}`,
  `${a(U.reap, "Loyalka and others (2014), Inequalities in the Pathway to College in China")}, Rural Education Action Program Working Paper 277. ${zh ? "数据来自宁夏。" : "The data are from Ningxia."}`,
  zh ? `${a(U.cd, "China Daily，2022 年 9 月 22 日")}，报道教育部高校学生司负责人在发布会上的介绍。` : `${a(U.cd, "China Daily, 22 September 2022")}, reporting a Ministry of Education press conference.`,
  zh ? `梁晨、张浩、李兰、阮丹青、康文林、李中清《无声的革命：北京大学、苏州大学学生社会来源研究，1949—2002》（三联书店，2013），第 9、106、112—115、127—128、201、216 页；${a(U.silent, "英文文章版")}。表 1-1 引《第二次中国教育年鉴》，表 3-3 引自杨为学《高考文献》（上）第 525 页。` : `Liang Chen, Zhang Hao, Li Lan, Ruan Danching, Cameron Campbell and James Lee, <i>A Silent Revolution: Social Origins of Peking University and Soochow University Students, 1949–2002</i> (in Chinese, 2013), pp. 9, 106, 112–115, 127–128, 201 and 216; ${a(U.silent, "an article version in English")}. Its table 1-1 comes from the Nationalist education ministry’s second China Education Yearbook, and table 3-3 from Yang Xuewei, <i>Gaokao wenxian</i>, vol. 1, p. 525.`,
  `${a(U.jk, "Jiang and Kung, Social Mobility in Pre-Industrial China")} (SSRN); ${a(U.shiue, "Carol H. Shiue (2025), Social Mobility in the Long Run: Tongcheng, 1300 to 1900")}, <i>Journal of Economic History</i> 85(2). ${zh ? "两篇读的是摘要。" : "Abstracts read."}`,
  `${a(U.ms69, "《明史》卷六十九·选举一")}${zh ? "（维基文库点校本），学校与生员。" : " (History of the Ming, chapter 69), on schools and licentiates; in Chinese."}`,
  `${a(U.ms289, "《明史》卷二百八十九·忠义一")}${zh ? "，孙燧传。" : " (History of the Ming, chapter 289), the biography of Sun Sui; in Chinese."}`,
  `${a(U.ms75, "《明史》卷七十五·职官四")}${zh ? "，递运所。" : " (History of the Ming, chapter 75), on the transport stations; in Chinese."}`,
  `${a(U.fu, "Yiqin Fu (2018), Regional Inequalities in Chinese College Admissions")}${zh ? "，个人数据分析：清华大学 2006—2013 年新生名单。" : ", a data analysis of Tsinghua student rosters of 2006–2013."}`,
  `${a(U.wu, "Wu Xiaogang (2017), Higher education, elite formation and social stratification in contemporary China")}, <i>Chinese Journal of Sociology</i> 3(1), pp. 3–31. ${zh ? "引其第 13、16—17、24 页。" : "Cited at pp. 13, 16–17 and 24."}`,
  zh ? `${a(U.wikiExam, "英文维基百科“Imperial examination”条目")}引 Kuhn：1148、1256 两份名录里约 57% 的进士祖上三代没有做过官。` : `${a(U.wikiExam, "“Imperial examination”")}, English Wikipedia, citing Kuhn: about 57% of graduates on the lists of 1148 and 1256 had no office in three generations.`,
  zh
    ? `潘光旦、费孝通《科举与社会流动》，清华大学《社会科学》第 4 卷第 1 期（1947 年 10 月），第 1—22 页；本研究引第 4—5、8、11—17 页。原文四代无功名者 129 人，说其中“三人”第五代有下级功名，据此记五代无功名 122 人；129 减 122 是 7，“三”可能是“七”之误，这里照原文记 122。第 13 页表中住处未明者父亲无功名印作 35.59%，按人数（48/157）应为 30.6%，本研究按人数计。`
    : `Pan Guangdan and Fei Xiaotong (1947), 科举与社会流动 (The examinations and social mobility), <i>Tsinghua Social Sciences</i> 4(1), pp. 1–22, in Chinese; cited at pp. 4–5, 8 and 11–17. The article gives 129 with no degree in four generations, says “three” of them had a lower degree in the fifth, and records 122 for five; 129 less 122 is 7, so “three” may be a misprint for “seven”. The 122 is kept as printed. The table on p. 13 prints 35.59% for fathers without a degree among families with no recorded address; the counts (48 of 157) give 30.6%, which is used here.`,
  `${a(U.bj, "Ying Bai and Ruixue Jia (2026), Meritocracy and the Networks It Forged: China’s Imperial Examination")}, NBER Working Paper 35556, pp. 2–3. ${zh ? "读的是工作论文版本；作者主页另列有同名文章刊于 <i>The ANNALS of the American Academy of Political and Social Science</i> 718(1), pp. 138–164，本研究没有看到刊本。" : "The working-paper version was read; an author’s page also lists an article of the same title in <i>The ANNALS of the American Academy of Political and Social Science</i> 718(1), pp. 138–164, which was not seen."}`,
];

const zhBlocks: Block[] = [
  { h: "一个问了六十年的问题", id: "why" },
  "“寒门出贵子”是中国人很熟的一句话。说的人有两种用法：一种拿它作证，说考试给了穷人家的孩子一条路；另一种拿它叹气，说现在寒门越来越难出贵子了。两种说法都要回答同一个问题：考上的人里，有多少来自没有功名、没有学历的人家？",
  "历史学界为这个问题吵了很久。1947 年，潘光旦和费孝通数过 915 份清代朱墨卷：直系五代里查不到任何功名的，只有一成三[^22]。1962 年，何炳棣在《明清社会史论》里根据一批进士名录查祖上三代，认为明清科举带来了可观的社会流动：按 Elman 后来的转述，明代进士约 49.5%、清代约 37.6% 祖上三代都是平民身份[^3]。更早的 Kracke 用南宋两份题名录得出类似结论。1991 年 Elman 反驳说，这些数字高估了很多：只查父、祖、曾祖，漏掉了伯叔、族人和姻亲；能坐进考场的人本来就是被挑过的，九成以上的人口早在第一步之前就被挡在外面[^2]。",
  "两派看的是同一类材料，分歧一大半在“寒门”两个字上。本研究想问一个更窄、也更要紧的问题：<b>考上的人里寒门的比例下降了，是考试变得不公平了吗？</b>",
  "这个问题不能靠常识回答。直觉会说当然是：寒门少了，路就窄了。怀疑这个直觉的人会说：考上的人里有多少寒门，还取决于考场外有多少“非寒门”。如果做官的人家一代代攒起来，而名额不变，即使每场考试对每个考生一视同仁，榜上的寒门也会变少。反过来怀疑的人又会问：你怎么知道攒起来的人家没有靠关系多占名额？要分清这两种情况，需要三样东西：一份记下祖上身份、样本足够大的名单；把“寒门”的各种定义都算一遍；以及一个关于人家怎样累积的算术。下面依次来做。",
  { slot: "guess" },
  "名单来自中国历代人物传记资料库（CBDB）。明代的进士登科录在每个进士名下写着曾祖、祖父、父亲的名字和官职，资料库把这些逐条录了进来[^1]。本研究取 1430 年到 1610 年之间有登科录或同年录可查的 " + `${D.rosters} 场考试，共 ${n0(D.jinshi)} 名进士。` + "更早几榜的登科录几乎不记祖上官职，不能用来比较，本研究不算进去（下载页的表里仍然列着）。",

  { h: "一张卷子怎样走到榜上", id: "paper" },
  "进士榜上的数字，来自一套运行了几百年的程序。明代的规定写得很细[^4]：逢子、午、卯、酉年，各省举行乡试，考中的是举人；次年举人到京师会试；会试中式者再由皇帝亲自策问，叫殿试，分一、二、三甲。一甲只有三人，就是状元、榜眼、探花。乡试在八月，会试在二月，都从初九日起分三场，场与场之间隔三天。",
  "考中进士就能做官。状元授翰林院修撰，榜眼、探花授编修，二、三甲里考选庶吉士的也进翰林院，其余分授给事中、御史、主事、知州、知县等官[^4]。所以一张进士榜同时是一张任官名单：榜上多一个名字，下一代里通常就多一户“官宦人家”。这一点在后面算存量时很要紧。",
  "清代南京的考场叫江南贡院，同治十二年（1873 年）有号舍两万零六百四十四间[^7]。按明代定下的规矩，考生每人一间号房，由一名兵丁看守，称为号军；考官一进贡院，内外门户一律封锁，里面的主考、同考叫内帘官，外面的监临、提调叫外帘官[^4]。开场里那一片灯，就是照这个规模画的。",
  "谁能走进去？不是人人都可以。明代乡试的应试者，是国子监和府、州、县学的生员，还没做官的读书人，以及品级以外的小官，都要经官府申举；学校训导、罢职闲居的官吏、倡优之家和正在守父母丧的人，一律不许[^4]。下面请你先判断几个人能不能考。",
  { slot: "who" },
  "考场里最要紧的一道手续是弥封和誊录。考生在卷首写上三代姓名、籍贯、年龄和所治经书，交卷后卷首封住、编号；考生用墨写的原卷叫墨卷，另有专人用红笔整卷抄录，叫朱卷，对读无误后，考官看的是朱卷[^4]。批卷的人看不到名字，也认不出笔迹。",
  "这道手续解释了两件事。其一是本研究的数据从哪里来：卷首的三代姓名和官职，后来刻进了登科录。其二是出身的优势主要起在哪里。考官若照章办事，批卷时并不知道卷子出自谁家，官宦子弟的优势更多在进场之前：能不能读到可以进场的程度，家里有没有书、请不请得起好老师、经不经得起一考再考。这正是 Elman 强调的地方[^2]。",
  "生员是进考场的资格，也是功名的起点。明初规定府学四十人，州学、县学依次减十人，师生每人每月领米六斗，官府供给鱼肉；后来又添了增广生和附学生，实际人数远远超过最初的定额[^16]。年过五十、屡试不中而自愿告退的生员，可以赐冠带、免差役[^16]。还有另一条路：纳粮纳马可以捐监生[^16]。下面把“功名”单独算时要记得，监生里既有考出来的，也有买来的。",

  { h: "发现一：一半还是七成，取决于谁算寒门", id: "define" },
  `按最常见的算法，父亲、祖父、曾祖父三代都没做过官就算寒门，这 ${n0(D.jinshi)} 名进士里寒门占 ${P[1].toFixed(1)}%。何炳棣给出的明代数是 49.5%，他的线划得更严：官员、吏员，加上进士、举人、贡生和监生都算广义的官员阶层，生员仍算平民[^3]。照他这条线重数这批进士，得 ${D.ho}%，和他只差约 ${Math.round(D.ho - 49.5)} 个百分点，余下的差距来自取的年份和样本。`,
  "这个数对定义非常敏感。只看父亲一代，寒门一下升到 " + `${r(P[0])}%。` + "把进士、举人、贡生、监生这些功名也算进去，降到 " + `${r(P[3])}%（登科录很少记生员，把生员加上几乎不变）；` + "再把荣誉头衔（明代登科录里常见的“壽官”“義官”“冠帶”之类）和封赠的散官算进去，降到 " + `${r(P[15])}%；` + "再看兄弟，只剩 " + `${r(P[31])}%。` + `从${cheng(P[0])}到${cheng(P[31])}，同一批人，同一本名单。下面这张图可以自己拨。`,
  { slot: "lab" },
  "哪一种定义对？这取决于想问什么。问的是“考生的直系长辈里有没有人替他铺过官场的路”，三代有无官职就够了。问的是“这个家庭有没有读书考试的传统”，功名比官职更要紧：一个没做过官的监生，家里同样有书、有钱请先生、知道考试怎么考。问的是“他背后有没有一个能帮忙的家族”，兄弟、伯叔和姻亲都该算进去，而登科录大多不写伯叔和姻亲。定义越宽，寒门越少。任何一个单独的数字，都要先说清楚它用的是哪一条。",
  "荣誉头衔值得单独说一句。壽官是地方给高年长者的冠带，義官常见于捐输之后，它们不是职位，却说明这户人家在乡里有名望、有余财。把它们算作“有身份”，寒门从 " + `${r(P[7])}% 降到 ${r(P[15])}%。` + "这类头衔在弘治以后的登科录里越记越多，所以用它做跨时段比较要格外小心。",
  "兄弟这一项更敏感，也更难解释。兄弟考中进士，可能说明家里本来就能供几个儿子读书，也可能是哥哥中了以后带起了弟弟。前一种是出身的优势，后一种是考中之后才有的优势。后来的同年录记的兄弟最详细，1586 到 1610 年那几榜按三代官职算寒门占 " + `${r(Math.min(...lateBase))}—${r(Math.max(...lateBase))}%，` + "把兄弟和荣衔、功名都算上只剩 " + `${r(Math.min(...lateAll))}—${r(Math.max(...lateAll))}%。` + "记得越细，寒门越少。这是材料本身的性质，跨朝代比较时必须记在心里。",
  "南宋的数可以做一次对照。宝祐四年（1256 年）的登科录记三代相当完整，" + `${D.song["1256"].n} 名进士里 ${D.song["1256"].no_office} 人三代无官，占 ${D.song["1256"].share}%，` + "和研究者常引的约 57% 相近[^21]。绍兴十八年（1148 年）那份在资料库里大多只录了父亲，不能和它比，本研究不用。",
  "下面可以从 1430 到 1610 年的进士里随手抽几个看看。多抽几次会发现，真正“一望便知”的寒门和世家都不多，大量的人落在中间：祖父是个训导，父亲是监生；或者三代无官，可哥哥已经中了进士。",
  { slot: "draw" },
  { h3: "按户类分" },
  "登科录还记了每个进士的户类。军户、匠户、灶户世代承担军役、工役和盐役，和普通民户不同，但都可以应试。",
  houseTable(true),
  "官户本来就是官员之家的户类，三代无官的仍有两成；匠户和灶户出身的进士里，三代无官的接近七成，明显高于民户。这些户类里原本做官的人家少，考中的自然多是新人。这份数据能说明的是：军户、匠户、灶户都有人中进士，户籍身份没有把考场的门关上。是什么把多数人挡在门外，户类表回答不了。推测是读书要花的时间和钱；潘光旦、费孝通看清代朱墨卷时作过类似的推论[^22]，那批卷子同样不记经济状况。",
  { h3: "怀疑者会怎么反驳" },
  "拿几百年前的名单说话，至少要过三道质疑。第一，记录习惯在变。下表按时段统计：父祖带荣衔的比例从几乎没有升到近两成，兄弟里有官职或功名的从百分之几升到四成多，生员要到最后几榜才成规模。记得越细，寒门看起来越少。所以 1430 到 1610 年的下降里，可能有一部分只是记录变细了。按“只算官职”比较时受影响较小，但不能排除。",
  recTable(true),
  `第二，缺榜。资料库里 1430 到 1610 年能查到中式年份的明代进士有 ${n0(C.all)} 人，这些名录覆盖了其中 ${C.share}%。没被覆盖的那些进士，籍贯分布和覆盖到的几乎一样：南卷地区 ${C.out.s}% 对 ${C.in.s}%，北卷 ${C.out.n}% 对 ${C.in.n}%，中卷 ${C.out.c}% 对 ${C.in.c}%。缺榜带来的偏差至少在地域上很小；出身上是否有偏，无从检验。`,
  "第三，有些头衔是后来追赠的。儿子做了官，父亲常常受同样官衔的“封赠”。登科录记的是考试当时的情形，本人带来的封赠还没有发生；可是兄长或伯叔做官带给父祖的赠衔，和实任官职分不开。这会让寒门比例略微偏低。三道质疑都不能推翻结论的方向，但它们说明，单个百分数后面应当带着定义和误差。",


  { h3: "清代：九百一十五份朱墨卷" },
  "清代有一类比登科录更细的材料。中式者常把自己的试卷刻印出来分送亲友，卷首附一份履历，写明世居地址和祖上、亲属的功名，这类刻本叫朱墨卷。1947 年，潘光旦和费孝通收集到 915 份，出自康熙末年到宣统年间的优贡、拔贡、举人和进士，只看直系上行五代的功名[^22]。",
  "结果和前面的开关一样敏感。只看父亲，没有功名的占 33.4%；加上祖父是 21.0%；加上曾祖 16.6%；查到高祖 14.1%；查满五代只剩 13.3%[^22]。这里的“功名”连生员也算，比本研究说的“无官”严得多，两组百分数的高低不能直接相比。能比的是方向：多查一代，寒门就少一截。",
  { slot: "panfei" },
  "朱墨卷还记着家住哪里。住处可辨的 758 份里，城里的占 52.5%，镇上的 6.3%，乡下的 41.2%，而潘、费引当时的调查说乡居者约占全国人口的九成[^22]。按两人的口径把一部分镇归进乡村，一成人口的城镇出了过半的科举人物，九成人口的乡村出了不到 44%；按人头算，两边相差十倍以上（这个倍数是本研究按他们的数换算的，只能看量级）。可是考上的人里，不论住城住乡，父亲没有功名的都在三分之一上下。两人的解释是：只要有条件应考，城乡子弟取中的机会相近，差别在能不能去考[^22]。朱墨卷不记经济状况，他们推断能走到这一步的人，大多不必靠自己下田谋生[^22]。还要注意，这批卷子是当时在北平收得到的刻本，直隶、江苏、浙江、山东四省占了一半以上；刻卷要花钱，样本会偏向家境较好的人（作者判断）。",

  { h: "一条记录，和它后面的一百四十年", id: "record" },
  "一个百分数太抽象，看一条真实的记录。下面是弘治六年（1493 年）登科录里的一名进士。",
  {
    explainer: {
      tag: "登科录里的一条",
      title: "孙燧，弘治六年进士",
      lead: "第三甲第一百八十七名，时年二十九岁，浙江余姚人。",
      items: [
        { k: "曾祖", v: "孙逊益，监察御史" },
        { k: "祖父", v: "孙孟宏，赐冠带（荣衔，不是官职）" },
        { k: "父亲", v: "孙新存，递运所大使" },
        { k: "兄弟", v: "兄五人、弟二人，都没有记官职或功名" },
      ],
      source: "CBDB 所录《弘治六年进士登科录》",
    },
  },
  "按本研究的基本标准，他不算寒门：曾祖做过监察御史，父亲有官职。可父亲这个递运所大使，管的是一处转运粮物的站点[^18]，祖父只有冠带，七个兄弟没有一个记了功名。在很多人的直觉里，这样的人家谈不上世家。定义划出的那条线，两边的人实际处境可能很近。",
  "后来的事是另一种面貌。正德十四年（1519 年），宁王朱宸濠在南昌起兵，时任江西巡抚的孙燧不从，被杀。嘉靖帝即位后追赠他礼部尚书，谥忠烈，荫一子为官[^17]。长子孙堪受荫入锦衣卫，又中武会试第一；次子孙墀以选贡出身做到尚宝卿；三子孙陞嘉靖十四年中进士，官至尚书。孙辈里孙鑨、孙鑛做到尚书，孙鋌做到侍郎；再往后还出了大学士孙如游。《明史》说这一家“并以文章行谊世其家”[^17]。",
  { slot: "family" },
  `资料库记下的亲属里，至少有 ${D.sun.length} 名直系后代考中进士，分布在 1535 到 1637 年间；史书提到的大学士孙如游没有出现在这组记录里，所以这个数只是下限。这是挑出来的一户，不能代表明代的一般人家。它的用处是让两件事变得具体：登科录上的“起点”只是一个瞬间；起点之后还有别的力量，朝廷的追赠和荫官给了这一支声望和位置，后面几代则是自己考中的。统计里的一个个“非寒门”，背后是这样长短不一的链条。`,

  { h: "发现二：看不见的那一半是兄弟、族人和姻亲", id: "hidden" },
  "Elman 的批评有两层。第一层是旁系和姻亲：一个三代无官的年轻人，可能有个做御史的堂叔，或娶了尚书的孙女。第二层是幸存者偏差：只回头查考中者的家世，看不到那些读了一辈子书却没有考中的人，更看不到根本进不了考场的人[^2]。第二层没有办法从进士名单里补救。第一层可以从材料里间接试一试。",
  "资料库记的亲属关系主要来自登科录本身，伯叔和姻亲大多没有。换一个办法：看同一个县、同一个姓，前九十年里有没有人中过进士。在一个宗族聚居的社会里，同县同姓往往意味着同宗，当然也会有只是碰巧同姓的。所以要和“碰巧”比：按这个姓在全省进士里的比例，算出随机情况下前辈里出现同姓的机会。",
  { slot: "lineage" },
  `结果是：三代无官的进士里，${L.humble.observed}% 在同县有九十年内的同姓前辈进士，碰巧的预期是 ${L.humble.chance}%；三代有官的进士里，这个数是 ${L.office.observed}% 对 ${L.office.chance}%。也就是说，祖上做过官的人，身后还更常有一个出过进士的同姓圈子；而登科录上的“寒门”，也有一部分背后站着同姓前辈，超过碰巧的那一截大约 ${r(L.humble.observed - L.humble.chance)} 个百分点。`,
  "这个代理很粗。同姓不一定同宗，跨县的宗族算不到，改籍、冒籍也会打乱对应。它只能说明方向：按直系三代划出来的寒门里，混着一批有宗族背景的人，因此“寒门比例”高估了真正白手起家的比例。高估多少，这份材料回答不了。",
  "宗族的作用有据可查。明清的宗族常置义田、设族学，资助子弟读书赴考；考中的人又把声望和关系带回宗族。Elman 正是据此把科举看作精英的自我再生产[^2]。另一类研究得出不同的侧重：Jiang 和 Kung 用清代数据发现，衡量能力的指标能稳定预测能否中进士，直接衡量财富的指标不能；Shiue 追踪安徽桐城几个宗族的家谱，发现代际流动在几百年里变化缓慢，十九世纪高于十七世纪[^15]。这些结论看的是不同层级、不同地方，不能相互抵消。",
  "进士身上还有两个细节可以拿来对照。其一是年龄：三代无官的进士登第时中位年龄 " + `${D.age.humble.median} 岁，有官的 ${D.age.office.median} 岁，` + "相差不大。考上的寒门并没有多考很多年。一个可能的原因是幸存者偏差：走得慢、耗不起的寒门子弟早已退出，榜上只剩走得顺的。其二是名次：一甲（前三名）在有官人家出身者中占 " + `${D.jia.office["1"]}%，寒门中占 ${D.jia.humble["1"]}%；二甲分别是 ${D.jia.office["2"]}% 和 ${D.jia.humble["2"]}%。` + "名次上的差别有，但很小。作者判断：出身的作用主要在走到殿试之前。",

  { h: "发现三：寒门比例下降，单凭它说明不了公平与否", id: "arithmetic" },
  `把寒门比例按科排开，能看到一条先降后平的线：1430—1466 年的几榜平均 ${S.early}%，到 1520—1583 年降到 ${S.late}%。最常见的读法是：明代中叶以后，考试被官宦人家把持，寒门的路窄了。`,
  { slot: "trend" },
  `先做一道算术。每科取进士的人数相对稳定：成化十一年（1475 年）以后，会试大体以三百名为常[^4]；资料库里 1450 到 1643 年的各科平均 ${D.perExam[1].mean} 人。可是“做过官的人家”是会累积的：一个人考中进士、做了官，他的儿子、孙子、曾孙三代都不再算寒门。登科录上的官职大约要三代才会“过期”。前九十年里资料库收录的进士人数，1430 年时约三千，到 1530 年代超过九千，是原来的三倍。即使考试对每一个考生完全一样，只要有官人家的儿子中进士的机会比别人高，寒门在榜上的比例就会随着这类人家增多而下降。`,
  `要让寒门比例从 ${S.early}% 降到 ${S.late}%，需要的累积有多大？只需算一个比：榜上“有官 : 无官”的比值变成原来的 ${S.factor} 倍。如果两类人家各自考中的机会之比不变，只要官宦人家在全国户数里的份额比从前增加四成多，就能解释全部下降。而同一时期，前九十年进士累计数变成了原来的 ${S.stock} 倍。`,
  `图里那条虚线是这样来的：把每一科榜上“有官”和“无官”的人数之比，设为前九十年进士累计数的一个固定倍数，用 ${D.stock.rows.length} 场考试定出这个倍数，再倒过来算每一科应有的寒门比例。它只有一个参数，好处是假设摆在明处：累积的只是进士人家，别的做官途径没有算；官宦人家也从不败落。这两条显然都不成立，所以这条线只用来说明累积的力量有多大，不能当预测。`,
  "所以，这条下降的线本身不能证明考试变得不公平。反过来，它也不能证明考试一直同样公平。如果只按进士存量做最简单的推算（图中的虚线），寒门比例本应降得比实际更多。可能的原因有几种：做官人家守不住身份，几代以后掉出去了；进士以外还有举人、贡生、荫袭等许多做官途径，存量并没有按进士的速度增长；人口增长带来了更多无官的考生；或者考试对寒门的相对机会确实提高了。材料不足以在它们之间分出高下。",
  "这里的关键是分清三个量。第一是名额，即每场取多少人。第二是有功名人家的多少。第三是相对机会，即同样年纪的两个年轻人，一个出身官宦、一个出身平民，考中的机会之比。公不公平只看第三个。可是历史名单只给出“榜上寒门占多少”，它是三个量混在一起的结果。下面这张图可以自己拨一拨。",
  { slot: "levers" },
  "把明代的情形代进去，会看到一件反直觉的事。官宦人家在全国户数里的比例，没有直接记录；按洪武二十六年约一千万户、几代之内做过官的人家不过十几万户估计，应在百分之一上下，甚至更低。这是作者的估计，不是统计。在这个比例下，要让榜上寒门只占一半多一点，官宦子弟考中的机会必须是平民子弟的几十倍到上百倍。即使把官宦人家估到百分之五，这个倍数也有十几倍。<b>榜上一半寒门，和机会相差几十倍，可以同时成立。</b>因为平民人家实在太多，每家机会极小，加在一起仍能占去榜上的一半。",
  "这也解释了两派为什么都能从同一份材料里找到根据。何炳棣看到的是榜上有一半寒门，说明门没有关死；Elman 看到的是能进场的人本来就极少、官宦子弟占尽先机。两个观察都对，它们量的是两个不同的东西：前者是榜的构成，后者是每个孩子的机会。同样的算术后面还会出现一次：1990 年代后期的北京大学，农民子女仍占学生的一成五，按《无声的革命》的数字，他们和单位负责人子女的入学机会却相差几十倍。",

  { h: "发现四：名额按地方分，公平和择优此消彼长", id: "rolls" },
  "出身之外，还有一条界线是地方。洪武三十年（1397 年）丁丑会试，考官刘三吾等取中的五十二人全是南方人。朱元璋认为偏私，处死了几名考官和复审官员，把刘三吾发配戍边，又亲自阅卷，另取北方人六十一名，史称“南北榜”[^4]。在资料库里，这一年两榜合计南方进士占 " + `${reg(1397).s}%。`,
  "名额按地方分，不只在会试。乡试的录取名额也按省分定：洪熙元年（1425 年）起有定额，正统年间南直隶、北直隶各一百名，江西六十五名，其他省份递减，云南最少，二十名[^4]。一个云南读书人和一个江西读书人，从第一步起面对的就是两条不同的线。",
  "此后二十多年没有分卷，南方人在榜上占绝对多数：永乐二年（1404 年）" + `${reg(1404).s}%，永乐十三年 ${reg(1415).s}%，永乐二十二年 ${reg(1424).s}%。` + "洪熙元年（1425 年）定南人十分之六、北人十分之四；宣德、正统间改为南、北、中三卷，百人中南取五十五、北三十五、中十[^4]。规定一落地，榜上立刻变了样：宣德二年（1427 年）南方降到 " + `${reg(1427).s}%，北方升到 ${reg(1427).n_}%。`,
  { slot: "shares" },
  "这套制度还留下一次天然实验。景泰二年（1451 年）朝廷恢复永乐旧例，取消分卷。当科北方进士从上一科的 " + `${reg(1448).n_}% 掉到 ${reg(1451).n_}%。` + "给事中随即请求恢复分卷，景泰五年照办，北方回到 " + `${reg(1454).n_}%，下一科 ${reg(1457).n_}%。` + "成化二十二年（1486 年），大学士万安等四川籍官员主导，让南北各减两名、增给中卷；次年中卷占比升到 " + `${reg(1487).c}%，弘治二年复旧后回到 ${reg(1490).c}%[^4]。` + "名单上的变化与史书记载的规定逐一对得上。",
  "名额的规则还常常跟着掌权者走。正德三年（1508 年），给事中赵铎承刘瑾的意思，增加陕西、河南、山东、山西的乡试名额，又把会试中卷的名额拆开，南北各取一百五十名。史书说得很直白：刘瑾是陕西人，阁臣焦芳是河南人，各徇其私。刘瑾、焦芳一倒，旧制随即恢复[^4]。从资料库看，1508 和 1511 两科的地域构成和前后各科没有两样，这项改动很可能没来得及在会试上生效。",
  "分卷公平吗？洪武二十六年的户口显示，南卷各地约占全国人口的 " + `${(100 * pop.s / popAll).toFixed(0)}%，北卷 ${(100 * pop.n / popAll).toFixed(0)}%，中卷 ${(100 * pop.c / popAll).toFixed(0)}%[^5]。` + "按人口说，南方拿五成五并没有占便宜；不分卷时占到八成，超过了它的人口份额。可是按成绩说，如果南方考生的卷面普遍更好，分卷就意味着一部分分数更高的南方举子落榜，换成分数较低的北方举子。哪一种公平更要紧，明代朝堂上争过不止一次。景泰二年取消分卷时，给事中李侃就反对，说礼部“欲专以文词，多取南人”[^4]。下面请你当一回主考官。",
  { slot: "examiner" },
  `分卷不只改变地域，也牵动出身。按三代官职算，南卷地区的进士里寒门占 ${RH.s[1]}%，北卷 ${RH.n[1]}%，中卷 ${RH.c[1]}%；1500 年以前南北差得更大（${RH["s-early"][1]}% 对 ${RH["n-early"][1]}%），之后缩小（${RH["s-late"][1]}% 对 ${RH["n-late"][1]}%）。竞争更激烈的南方，榜上的新人反而更多。一种可能是南方读书人家的面更宽，能走进考场的平民多；另一种可能是北方分到的名额按人口算更宽裕，官宦子弟容易占得更稳。这份材料分不出是哪一种。`,
  "清代把这套办法推得更细。顺治、康熙年间沿用南北中卷；康熙五十一年（1712 年），以各省取中多寡不均、边省或有遗漏为由，废去南北官民等字号，改为分省取中，按应试人数钦定各省中额[^6]。之后边远省份的份额明显上升：广西在 1712 年以前占 " + `${prov("廣西")[0]}%，之后半个世纪 ${prov("廣西")[1]}%；贵州 ${prov("貴州")[0]}% → ${prov("貴州")[1]}%；云南 ${prov("雲南")[0]}% → ${prov("雲南")[1]}%。` + "江苏从 " + `${prov("江蘇")[0]}% 降到 ${prov("江蘇")[1]}%。`,
  { slot: "qing" },

  { h: "规则怎样防着关系", id: "fence" },
  "弥封和誊录防的是认名字、认笔迹。关系还有别的走法，规则就一层层加上去。清代规定，考官、房考、监临、提调等人的子孙和宗族一律回避[^6]。买通关节的处罚极重：顺治十四年（1657 年），顺天同考官受贿取中举人，事发后七人被处死，家产抄没，亲属流放边地[^6]。",
  "更难办的是不行贿也能占便宜的情形。万历年间，首辅张居正的两个儿子先后以榜眼、状元及第，几位大学士的儿子也相继中进士；有御史上疏说辅臣之子不宜取中，反被贬官。大学士王锡爵的儿子王衡考了顺天乡试第一，引来弹劾，覆试仍列第一，直到王锡爵去位后才以榜眼及第[^4]。清代康熙二十三年（1684 年），都御史徐元文和侍讲学士徐乾学的儿子一同中了顺天乡试，皇帝见当科南方监生的名额尽归江浙，下令严查，两人都在被黜之列[^6]。一张匿名的卷子能挡住作弊，挡不住别的优势，也挡不住人们的怀疑。",
  "考场里认不出人，放榜以后就认得了。进士尊取中自己的考官为座师，这层关系会跟着人走。Bai 和 Jia 追踪了清代 112 科 24,269 名进士的仕途：名次每靠前十个百分位，做到三品以上的可能性高 3 个百分点（基数是 12.6%）；考官在考后十年里身居中央要职的年数越多，门生升到高位的可能越大，高出一个标准差，可能性高 17%；名次靠前的人从这层关系里得益更多，两者相互加强。两位研究者认为，这正是成功看上去仍像凭本事的原因[^23]。本研究读的是这篇论文的工作稿。",
  "清代最直接的办法是按出身设上限。康熙三十九年（1700 年），皇帝认为“搢绅之家多占中额，有妨寒畯进身之路”，当科把大臣子弟一律置于三甲，随后在乡试中另设“官卷”，限定官员子弟能占的名额；乾隆二十三年又定大省二十卷中一名、中省十五卷、小省十卷[^6]。这是历史上很少见的一种做法：在匿名的考试里单独为某一类出身划线。它说明清廷自己也知道，一视同仁的考卷并不带来一视同仁的结果。",
  "今天对应的问题是加分和特殊通道。教育部 2022 年介绍，高考加分项目已大幅缩减；同一场发布会上，广东一位教育官员说，当地只有烈士子女、退役军人等四类考生还能加分，前两类分别加 20 分和 5 分（总分 750 分）。2020 年起另有“强基计划”，39 所高校招收基础学科拔尖学生，到 2022 年累计超过 1.8 万人[^13]。加分和强基都是在卷面分之外开的口子，方向和官卷相反：官卷限制某一类人最多占多少，加分给某一类人多一点机会。怎样才算公平，各方看法不同。",

  { h: "中间的七十年", id: "between" },
  "从 1905 年废科举到 1977 年恢复高考，隔着七十二年。科举废除后的三十多年里，各大学多是自己招生、自己出题；1938 到 1940 年，国统区的公立院校办过三年统一招生考试，1941 年起停办[^14]。1952 年起，全国高等学校一律参加统一招生考试，也就是后来人们熟悉的高考[^8]。",
  "1966 年招生考试中止，改为推荐与选拔相结合。1970 年起实行“自愿报名、群众推荐、领导批准、学校复审”，从有两年以上实践经验的工人、农民和解放军中招收学员；1973 年一度加试文化课，很快又停了。1977 年邓小平提出“不再搞群众推荐”，当年冬天恢复考试，办法是自愿报名、统一考试、择优录取[^8]。",
  "考试的年月里，榜上的构成同样可以由政策划定。《无声的革命》引官方文献：全国高校新生里工农出身的，1958 年占 55.3%，1964 年占 70.1%；所谓剥削家庭出身的从 17.0% 降到 5.3%。当时招生把政治条件放在第一位，成绩相当时工农子女等几类考生优先录取，一些保密和特殊专业偏向出身好的考生；以 1958 年的江苏为例，13290 个招生指标里有 2694 个让工农子弟免试入学[^14]。推荐时期（1972—1977 年），北京大学学生父母中有人务农的占 32.5%、有人做工的占 25.6%；1978 到 1999 年分别是 18.1% 和 18.0%，父母中有专业技术人员的则从 10.1% 升到 44.8%[^14]。这几十年全社会的职业构成也在变，农民在减少。书的作者强调的是另一面：改革开放以后，两校工农子女的比例没有出现大幅下降[^14]。",
  "这段历史给了一个对照：取消考试并没有取消选拔，只是换了一种挑人的办法。考试按卷面分，推荐按评议和批准。哪一种办法让哪一类人上得去，需要另外的数据才能回答，本研究没有做。能确定的是，1905 年和 1966 年的改变，改的都是“谁能走进那扇门”的规则。",
  "1947 年潘光旦和费孝通在结论部分问过：学堂代替科举以后，没有凭借的人出头的比例，“是大于百分之十三呢，还是小于此数呢”[^22]？这个问题至今没有按同一口径回答过。下面能给出的，是几组口径各不相同的数。",

  { h: "发现五：门开大了很多，差距换了地方", id: "today" },
  "把考试的门放在一把尺子上。Elman 估计，1850 年前后全国约两百万人应童试，三万人成为生员，一千五百人中举，三百人中进士[^2]。照这几个数算，从第一步走到最后一步约每六千七百人里一个，Elman 取整说是六千分之一。1977 年恢复高考，约 570 万人走进考场，录取 27.3 万人，不到百分之五[^8]。到 2024 年，全国高考报名 1342 万人[^10]，高等教育毛入学率 60.8%，在学人数已相当于适龄人口的六成[^9]。",
  { slot: "gate" },
  "几个数不能直接相比。古代的应考者是任何年龄的男子，可以一考几十年；高考的考生大多是十八岁上下的男女。毛入学率是在校人数与适龄人口之比，也不等于高考录取率。但数量级的差别是清楚的：门从万分之几开到过半。普通、职业本专科招生从 1978 年的 40.2 万增加到 2024 年的 1068.9 万[^9]。",
  { slot: "intake" },
  { h3: "两所大学的学籍卡：构成和机会是两回事" },
  "要回答高考时代寒门占多少，最直接的材料之一，是梁晨、李中清等人整理的北京大学和苏州大学学籍卡，时间从 1949 到 2002 年[^14]。书里按学生父母的职业归类（苏大只看父亲），再和同期人口普查里各职业人口的份额相比，得出“辈出率”：学生占比除以人口占比，等于 1 就是和人口比例一样[^14]。",
  { slot: "careers" },
  "1995 到 1999 年，北大学生里农民子女占 15.0%，工人子女占 20.8%；单位负责人子女和专业技术人员子女各占 39.2%。这里按父母任一人的职业计，几类之间有重叠；书里另按父亲的职业计，北大工农子女合起来自 1981 年以来一直在四分之一左右[^14]。看构成，工农子女不算少。看机会是另一回事。工人占在业人口 15.9%，辈出率 1.3，和人口比例大致相当；农民占 64.3%，辈出率（15.0÷64.3）只有 0.23；单位负责人只占 1.7%，辈出率 23。两个辈出率相除约一百倍[^14]。苏州大学主要面向江苏招生，差距小得多，同期相除约二十倍[^14]。",
  "这又是前面明代的那道算术：榜上的“寒门”可以占四分之一到将近一半，机会同时可以相差几十倍。书的作者看重构成：五十年间两校的生源从单一走向多样，改革开放以后工农子女的比例没有大幅下降；干部子女比例的上升，他们认为很大程度上来自改革后企业和管理人员增多，党政干部在家长里的份额实际在缓慢减少[^14]。关心机会是否均等的读者会看辈出率。两种读法用的是同一张表。",
  "读这些数要记住几件事。北大按父母任一人的职业归类，一个学生可能同时算进两类，各类相加会超过百分之百。书里归进“负责人”一类的，是大多数担任各类职务的人，从村委会治保主任到国家某委员会主任，作者自己说，这样得到的是“最大化”的干部比例[^14]。普查里的“单位负责人”窄得多，两者相除，负责人子女的辈出率偏高。另一头，农民子女的辈出率也偏高：人口一栏是在业人口的构成，不是同龄孩子的构成，农村家庭子女通常更多；按父母任一人计，农民子女的比例也明显高于只看父亲[^14]。两头的偏差把倍数推向相反的方向，负责人口径这一头多半更大，所以上面的一百倍应当看作偏高，量级是几十倍（作者判断）。两所大学也代表不了全国高校。",
  { h3: "差距换了地方" },
  "门开大以后，“寒门”的含义变了。古代问的是有没有功名，今天最接近的问法是父母有没有上过大学，或者是不是来自农村和贫困地区。差距仍然存在，但集中到了别处。第一处是学校层级。李宏彬、Loyalka、Rozelle 等人用 2003 年全部高考考生的数据发现，贫困县农村青年上大学的机会只有城市青年的七分之一，上“211”高校的机会只有十一分之一[^11]。越往上走，差距越大。",
  "省份也是一条线。大学在高考前分省定招生计划，怎么定并不公开。一项用清华大学 2006—2013 年新生名单做的分析发现，北京考生进清华的机会大约是邻近河南考生的 30 倍[^19]。作者同时提醒，公开的分省计划只算高考名额，保送等途径不在其中，而这些途径在较富裕的省份更多[^19]。这是一所大学、一个时段的计算，不能推到所有学校；它说明的是考场里一视同仁，各省考生面对的名额却并不一样。",
  "再看进了大学以后落在哪一层。吴晓刚分析了首都大学生成长追踪调查 2009 年首轮访问的北京 15 所高校 4771 名学生[^20]。精英大学学生里，认为家庭属于中上层或上层的占 29.6%，非“211”大学是 14.6%；来自村镇的是 19.2% 对 32.8%；高中是省级或国家级重点的占 79.8% 对 39.4%；保送生在精英大学占 14.5%，在另外两类大学只有 1.6%[^20]。回归分析里按发生比算，中上层和上层家庭的学生得到特殊招生的机会高 47%，省会和北京的学生是村镇学生的两倍半左右[^20]。后一点值得和明清的弥封放在一起看。按作者的读法，绕过卷面分的通道，最容易向有条件的家庭倾斜。",
  "第二处是考场之前。Loyalka 等人用宁夏的行政数据跟踪整个升学过程：贫困县只有约六成学生参加中考，非贫困县几乎全员参加；2010 年非贫困县有 53% 的学生升入普通高中，贫困县只有 38%，这个差距和当年大学入学的差距（1.64 倍）大小相近[^12]。作者的结论是，决定大学机会的分岔在高中入口就已经拉开。这和科举时代的情形对得上：那时的分岔也在童试之前，在一个孩子能不能读书识字上。两所大学的学籍卡上也看得见高中这道分岔：向北大送过学生的约 6500 所中学里，前 15% 送出了超过七成学生；1981 年首批办好的 695 所重点中学，恢复高考以后大体供应北大一半生源，1995 年以后超过一半，它们多在省会和少数重要城市[^14]。",
  "今天说“寒门”，常见的算法至少有三种：父母没上过大学的“第一代大学生”、农村户籍、来自贫困县。三种划法圈出的人并不相同，和前面拨开关时一样，先讲清算法，才能比大小。",
  "政策上对应的做法是专项计划。教育部 2012 年起在重点高校单列名额招收农村和贫困地区学生，2012 年约 1 万人，2021 年 13.1 万人，十年累计超过 95 万人[^13]。这和清代分省取中是同一类工具：在一场“一视同仁”的考试之外，另划一块名额给条件较差的地方。区别在于，清代的中额按省分，今天的专项还按户籍和县分。各省招生计划本身的差异，各方有不同看法：一种认为分省定额保护了教育薄弱省份，另一种认为它让考生多的大省录取更难。这项研究没有可靠的分省录取率数据，不对此下判断。",
  { slot: "compare" },

  { h: "发现六：下一代的“第一代大学生”会变少", id: "next" },
  "现在的大学新生里，父母没上过大学的人很多。原因和明代前期榜上新人多相似：大学学历是最近才普及的。2025 年十八岁的孩子，父母大多在 1995 到 2000 年前后到了上大学的年纪，那时高等教育毛入学率只有 7% 到 12%[^9]。绝大多数父母不可能有大学学历，即使大学生的子女机会高好几倍，新生里的多数仍然是“第一代”。",
  "2045 年的十八岁，父母在 2018 年前后上大学，毛入学率已接近一半。到那时，即使相对机会完全不变，名校里“第一代大学生”的比例也会大幅下降。下面是一个情景推算：父母学历的份额取自历年毛入学率，相对机会由你来定。",
  { slot: "next" },
  "这是情景，不是预测。它假定招生规模大体稳定、相对机会不变、毛入学率可以代替父母这一代的大学学历比例，三条都可能不成立。它想说明的只有一点：二十年后若看到“名校里寒门越来越少”，先要问有多少是算术，有多少是机会真的在收窄。能回答后一个问题的，是分出身的录取机会之比，而不是榜上的构成。",
  "最后把视角从一张榜换到一个家庭。明清的官宦人家能守几代？下面的模拟用前面那组明代参数：有功名人家占百分之一，他们的孩子考中的机会是别人家的 75 倍。即便如此，这样的孩子考中的把握也只有四成多，连续三代都考中的不到一成。机会相差悬殊，和“富不过三代”可以同时成立。下面可以抽一个家庭，沿着世代往下走。",
  { slot: "walk" },
  "门变宽以后，这条链条的样子会变。名额多到一半人能过时，有学历家庭的孩子大多能保住学历，代际的延续明显增强。这并不意味着考试更不公平；它意味着“考上”这件事不再能把人分得那么开，分层会挪到学校、专业和之后的工作上去。",

  "要回答“今天寒门是不是更难了”，缺的是一种很朴素的数据：按父母学历、户籍和家乡分出的录取机会，分学校层次，隔几年算一次，用同一套口径。现有的公开研究各看一个片段，有的是 2003 年的全国考生，有的是一个自治区，有的是北京的一批大学。把它们接成一条线，会把口径差别当成趋势。",

  { h: "什么反复出现，什么真的变了", id: "patterns" },
  "把明清和今天放在一起，有几件事一再出现。下面是作者的归纳，还不是检验过的规律。",
  {
    ordered: true,
    list: [
      "<b>能传下去的凭证，会把榜上的新人慢慢挤少。</b>明代做官人家几代之内都不算寒门，这样的人家一代代累积；即使阅卷公正，新人的比例也会下降。今天学历在两代之间传递，道理相同：只要学历高的父母能让孩子考得更好一点，“第一代”的比例就会随着这类父母增多而下降。",
      "<b>榜的构成和每个孩子的机会是两回事。</b>明代进士一半多祖上三代无官，官宦子弟和平民子弟的机会估计相差几十倍；1990 年代后期的北大，农民子女占一成五，和单位负责人子女的机会相差几十倍[^14]。只看榜，会高估门的公平。",
      "<b>防作弊的规则挡不住备考的优势。</b>弥封和誊录让考官认不出人，今天的答卷同样隐去姓名。分岔于是移到考场之前：明代是能不能读书识字，今天是能不能上高中、上什么样的高中[^12]。",
      "<b>绕过卷面分的通道，最容易向有优势的人倾斜。</b>明代有品官子弟的荫监和纳粟的例监[^16]，当代研究发现特殊招生政策有利于条件好的家庭[^20]。清代设官卷限制官员子弟[^6]，是少见的反向操作。",
      "<b>地方名额总要在考试之外划线。</b>南北中卷、分省取中、分省招生计划和专项计划，都在择优和均衡之间取舍；线划在哪里，常常取决于谁握着划线的笔，万安和刘瑾是两个例子[^4]。",
      "<b>门开得越宽，差距越往上移。</b>科举时代最大的差距在能不能进场、能不能中；高等教育过半以后，差距更多落在学校层次、专业和毕业之后。",
    ],
  },
  "真正变了的同样很多。门宽从万分之几到过半；女子进了考场；考中不再意味着做官，也不再带来免役一类的身份特权；义务教育普及以后，绝大多数孩子能读到初中，“能不能进场”这道最高的门槛大体拆掉了。",
  "用同一套指标比古今，能比的是结构：名单怎样构成，名额怎样分，差距出现在哪一层。不能直接比的是数值：寒门的定义不同，考生的年龄和身份也不同。图 16 那张表逐项列了两边各自能说什么。",

  { h: "这项研究能说到哪一步", id: "limits" },
  "第一，资料库的亲属和官职信息主要来自登科录与同年录，覆盖的是进士，不是全体考生。没有考中的人是什么出身，这份数据完全看不见。",
  "第二，各科记录的详略不同。早期几榜几乎不记祖上官职，后期的同年录记得更细。本研究只在 1430 年以后做比较，并把官职、功名、荣衔分开开关，但记录习惯的变化仍可能影响趋势。封赠的职衔若未注明“赠”“封”，会被当作实任，使寒门比例略偏低。",
  "第三，“同县同姓”只是宗族的粗略代理。官宦人家占户数的比例没有记录，相对机会的倍数只能给量级。",
  "第四，今天的部分用了官方统计、几项公开研究、一部两所大学的学籍研究和一项个人做的名单分析，仍没有可比的全国进士录式名单。古今两端的“寒门”定义不同，表里逐项写明了能比和不能比的地方。",
  "第五，清代部分引用何炳棣的比例和潘光旦、费孝通对朱墨卷的统计，本研究没有看到原卷，无法按本研究的定义重数；那批卷子也不是随机样本。资料库里清代进士的亲属主要来自中央研究院的人名权威资料和各地方志，不是应试者自己填写的朱卷、齿录；李中清—康文林团队整理的清代科举记录尚未公开。",
  "什么样的新证据会改变这里的判断？若能找到记下落第者的乡试、会试考生名册，相对机会就能直接算出来，不必靠估计；若发现后期登科录系统地漏记官职，寒门比例的下降会更明显；若把伯叔和姻亲补进亲属关系，寒门的比例会更低，下降的趋势未必改变。",
];

const enBlocks: Block[] = [
  { h: "A question argued for sixty years", id: "why" },
  "“A poor gate can produce a great man” is a saying most Chinese know. It is used in two ways: as proof that examinations gave the poor a road, and as a lament that the road is closing. Both uses need the same number. Of those who passed, how many came from families without degrees or office?",
  "Historians have argued about it for a long time. In 1947 Pan Guangdan and Fei Xiaotong counted 915 Qing examination papers: only a little over thirteen in a hundred had no degree anywhere in five generations of the direct line[^22]. In 1962 Ho Ping-ti traced the three generations behind Ming and Qing <i>jinshi</i>, the holders of the highest degree, and found considerable movement: as Elman later summarised it, about 49.5% of Ming and 37.6% of Qing graduates came from families of commoner status for three generations[^3]. Edward Kracke had found something similar in two Song lists. In 1991 Benjamin Elman answered that these figures were far too high. Looking only at fathers, grandfathers and great-grandfathers leaves out uncles, lineages and marriage ties, and those who reached an examination hall were already a selected few: more than nine in ten people were shut out before the first step[^2].",
  "Both camps read the same kind of material, and much of the gap lies in what “poor family” means. This study asks a narrower question, and I think a more pointed one: <b>when the share of newcomers among the winners falls, has the examination become less fair?</b>",
  "Common sense does not settle it. The first instinct says yes: fewer newcomers, narrower road. A sceptic replies that the share of newcomers also depends on how many families outside the hall are not newcomers. If official families pile up generation after generation while the number of places stays fixed, newcomers will thin out even if every paper is marked the same way. A second sceptic asks how anyone knows the families that piled up did not buy themselves extra places. Telling these apart takes a large roster that records ancestry, every reasonable definition of a newcomer, and some arithmetic about how families accumulate. The rest of this page does the three in turn.",
  { slot: "guess" },
  "The roster comes from the China Biographical Database (CBDB). Ming examination rosters list under each graduate the names and posts of his great-grandfather, grandfather and father, and the database has entered them one by one[^1]. This study takes the " + `${D.rosters} examinations between 1430 and 1610 whose rosters survive in it, ${n0(D.jinshi)} graduates in all. ` + "Earlier rosters record almost no ancestral posts, so they are left out of the comparison; the download tables still list them.",

  { h: "How a paper reached the list", id: "paper" },
  "The figures on the lists come out of a procedure that ran for centuries. The Ming rules are detailed[^4]. In years of the rat, horse, rabbit and rooster each province held a provincial examination, whose graduates were <i>juren</i>; the next year they sat the metropolitan examination in the capital; those who passed were then questioned by the emperor himself in the palace examination and ranked in three classes. The first class had only three men. The provincial examinations fell in the eighth month and the metropolitan in the second, each in three sessions three days apart, beginning on the ninth.",
  "Passing meant office. The first of the list became a compiler in the Hanlin Academy, the second and third junior compilers; some of the second and third classes were chosen as bachelors of the Academy, and the rest became supervising secretaries, censors, secretaries of ministries, department or county magistrates[^4]. A list of graduates was therefore also a list of appointments: most names on it meant one more official family in the next generation. That matters when the stock is counted later.",
  "The Qing examination hall in Nanjing had 20,644 cells in 1873[^7]. Under the Ming rules each candidate had a cell of his own, watched by a soldier. Once the examiners entered, the gates were sealed: the chief and associate examiners inside were “inner curtain” officials, the supervisors outside “outer curtain” ones[^4]. The sea of lamps in the opening is drawn to that scale.",
  "Who could go in? Not everyone. Ming candidates for the provincial examination were students of the Imperial Academy and of prefectural and county schools, scholars not yet in office and petty officers below the ranks, each put forward by the authorities. School instructors, dismissed officials, households of entertainers and those in mourning for a parent were barred[^4]. Judge a few people before reading on.",
  { slot: "who" },
  "The most important step in the hall was sealing and copying. A candidate wrote at the head of his paper the names of three generations, his native place, age and chosen classic. The head was sealed and numbered; his own script, the “ink paper”, was copied out in full in red, and after proofreading the examiners read the red copy[^4]. Graders saw no name and no handwriting.",
  "That explains two things. The first is where this study’s data come from: the three generations and their posts at the head of the paper were later printed in the graduate rosters. The second is where family advantage mostly worked. An honest grader did not know whose paper it was, so officials’ sons gained more before the hall: whether they could read well enough to sit, whether there were books and a good teacher at home, whether the family could keep them sitting again and again. This is Elman’s point[^2].",
  "Being a licentiate was the ticket into the hall and the first step of rank. The early Ming allowed forty in a prefectural school and ten fewer in each lower grade, with six pecks of rice a month and fish and meat from the authorities; later extra and attached licentiates were added, and numbers far outgrew the first quota[^16]. A licentiate over fifty who had failed repeatedly could retire with a cap and gown and freedom from labour service[^16]. There was another road: a gift of grain or horses bought a place as an Academy student[^16]. When degrees are counted below, keep in mind that some of those Academy students earned their place and some bought it.",

  { h: "Finding 1: half or seven in ten, depending on who counts", id: "define" },
  `By the usual rule, a graduate is a newcomer if none of his father, grandfather and great-grandfather held office. By that rule ${P[1].toFixed(1)}% of the ${n0(D.jinshi)} graduates were newcomers. Ho’s figure for the Ming is 49.5%, and his line is drawn more strictly: officials, subofficials and holders of the jinshi, juren, gongsheng and jiansheng degrees form an official class, while licentiates remain commoners[^3]. Counting these graduates by his line gives ${D.ho}%, about ${Math.round(D.ho - 49.5)} points above his figure; the rest comes from different years and samples.`,
  `The figure moves a great deal with the definition. Count the father alone and newcomers rise to ${r(P[0])}%. Add degrees (metropolitan and provincial graduates, tribute and Imperial Academy students) and they fall to ${r(P[3])}% (licentiates are rarely recorded, so adding them changes almost nothing). Add honorary ranks and conferred prestige titles, such as the “longevity official” or “righteous official” caps common in the rosters, and they fall to ${r(P[15])}%. Count brothers too and only ${r(P[31])}% remain. From ${r(P[0])} to ${r(P[31])} in a hundred: the same men and the same roster. The figure below lets you turn the switches.`,
  { slot: "lab" },
  "Which definition is right depends on the question. If it is whether a man’s direct forebears could open official doors for him, posts over three generations will do. If it is whether his household knew how to study for examinations, degrees matter more than posts: an Imperial Academy student who never held office still had books, money for a tutor and knowledge of the papers. If it is whether a kin network stood behind him, brothers, uncles and in-laws all belong, and the rosters mostly leave out the last two. The wider the definition, the fewer the newcomers. A single figure means little until its rule is stated.",
  `Honorary titles deserve a word. A “longevity official” was an old man given a cap and gown by the county; “righteous official” often followed a donation. Neither was a post, but each shows a household with standing and spare money. Counting them takes newcomers from ${r(P[7])}% to ${r(P[15])}%. Rosters record them more and more often after about 1500, which makes comparisons over time delicate.`,
  `Brothers are more delicate still. A brother with a degree may mean the family could already keep several sons at study, or that one success lifted the next. The first is an advantage of origin and the second comes after winning. The later cohort rosters record brothers most fully: in the examinations of 1586 to 1610, ${r(Math.min(...lateBase))}–${r(Math.max(...lateBase))}% were newcomers by posts alone, and only ${r(Math.min(...lateAll))}–${r(Math.max(...lateAll))}% once brothers, titles and degrees are counted. The more a roster records, the fewer newcomers it shows. Any comparison across dynasties has to carry that in mind.`,
  `The Song offers one check. The roster of 1256 records three generations almost completely: of ${D.song["1256"].n} graduates, ${D.song["1256"].no_office} had no office behind them, ${D.song["1256"].share}%, close to the figure of about 57% usually quoted for the Song lists[^21]. The roster of 1148 mostly records only fathers in the database, so it cannot be compared and is not used.`,
  "Draw a few graduates of 1430 to 1610 at random below. After a while it becomes clear that plain cases of a poor scholar or a great house are few. Many sit in between: a grandfather who was a county instructor and a father in the Imperial Academy, or three generations without office and an elder brother who has already passed.",
  { slot: "draw" },
  { h3: "By household category" },
  "The rosters also give each man’s household category. Military, artisan and salt-boiling households owed hereditary service, unlike ordinary civilian households, yet all could sit.",
  houseTable(false),
  "Official households are officials’ families by definition, and still a fifth of their graduates had no office in three generations. Among artisan and salt households nearly seven in ten did, well above civilians. Few such households had held office before, so those who passed were mostly newcomers. What these data show is that military, artisan and salt households all produced graduates: household status did not shut the door of the hall. What did keep most people out, the table cannot say. My guess is the time and money that study took; Pan and Fei inferred much the same from the Qing papers[^22], which record nothing about wealth either.",
  { h3: "What a sceptic would say" },
  "A list centuries old has to answer three objections. First, the recording changed. The table counts by period: ancestors with honorary titles rise from almost none to nearly a fifth, brothers with office or degree from a few per cent to over four in ten, and licentiates appear in numbers only in the last examinations. The more is recorded, the fewer newcomers appear. Part of the fall between 1430 and 1610 may therefore be better recording. Comparing posts alone limits the effect but cannot remove it.",
  recTable(false),
  `Second, missing examinations. The database has ${n0(C.all)} Ming graduates of 1430–1610 with a dated degree, and these rosters cover ${C.share}% of them. Those outside the rosters come from almost exactly the same places as those inside: the southern roll ${C.out.s}% against ${C.in.s}%, the northern ${C.out.n}% against ${C.in.n}%, the central ${C.out.c}% against ${C.in.c}%. The gaps skew geography very little; whether they skew family background cannot be tested.`,
  "Third, some titles were conferred afterwards. A son in office often earned his father the same rank as an honour. A roster records the moment of the examination, before the graduate’s own honours could reach his forebears, but honours earned by an elder brother or an uncle cannot be told from real posts. This lowers the share of newcomers a little. None of the three objections turns the direction of the result, but they show why a single percentage should travel with its definition and its error.",


  { h3: "The Qing: 915 examination papers" },
  "The Qing left something fuller than the graduate rosters. Successful candidates often had their own examination papers printed for relatives and friends, with a pedigree at the front giving the family’s home and the degrees of forebears and kin. In 1947 Pan Guangdan and Fei Xiaotong collected 915 of them, from tribute students, provincial graduates and jinshi of the late Kangxi to the Xuantong reigns, and looked at the degrees in five generations of the direct line[^22].",
  "The result moves like the switches above. By the father alone 33.4% had no degree in the family; adding the grandfather, 21.0%; the great-grandfather, 16.6%; one generation more, 14.1%; over five, only 13.3%[^22]. “Degree” here includes licentiates, far stricter than the “no office” of this study, so the two sets of levels cannot be compared. The direction can: every generation traced removes newcomers.",
  { slot: "panfei" },
  "The papers also record where families lived. Of 758 with an address that can be placed, 52.5% were in walled cities, 6.3% in market towns and 41.2% in villages, while by a survey Pan and Fei cite about nine people in ten lived in the country[^22]. On their reckoning, with part of the towns counted as country, the urban tenth of the people produced over half the candidates and the rural nine tenths under 44%: more than a tenfold difference per head (my conversion of their figures, good for the order of magnitude only). Yet among those who passed, about a third had fathers without a degree, in town and country alike. Their explanation is that those able to sit had similar chances, and the difference lay in being able to sit[^22]. The papers say nothing about wealth; the two infer that most who got so far did not have to work the land for a living[^22]. These are the printed papers that could be found in Beiping, over half of them from Zhili, Jiangsu, Zhejiang and Shandong, and printing cost money, so the sample leans to the better off (my judgement).",

  { h: "One entry and the hundred and forty years after it", id: "record" },
  "A percentage is abstract. Here is one real entry, from the roster of 1493.",
  {
    explainer: {
      tag: "One entry of a graduate roster",
      title: "Sun Sui, jinshi of 1493",
      lead: "187th of the third class, aged 29, from Yuyao in Zhejiang.",
      items: [
        { k: "Great-grandfather", v: "Sun Xunyi, investigating censor" },
        { k: "Grandfather", v: "Sun Menghong, granted cap and gown (an honour, not a post)" },
        { k: "Father", v: "Sun Xincun, head of a transport station" },
        { k: "Brothers", v: "Five elder and two younger, none with a recorded post or degree" },
      ],
      source: "Roster of the 1493 examination, as entered in CBDB",
    },
  },
  "By the basic rule here he is no newcomer: his great-grandfather was a censor and his father held a post. But that post was in charge of one station for moving grain and goods[^18], his grandfather had only an honorary cap, and none of his seven brothers had a degree. Many would not call this a great house. People on either side of a definition’s line can be much alike.",
  "What followed looks different. In 1519 the Prince of Ning rose in Nanchang, and Sun Sui, then governor of Jiangxi, refused to join and was killed. The Jiajing emperor posthumously made him Minister of Rites with the name “Loyal and Fierce” and granted one son an office by privilege[^17]. The eldest son, Sun Kan, entered the guards by that privilege and then came first in the military examination; the second, Sun Chi, reached a senior post as a selected tribute student; the third, Sun Sheng, passed as jinshi in 1535 and became a minister. Among the grandsons Sun Long and Sun Kuang became ministers and Sun Ting a vice-minister, and later came a grand secretary, Sun Ruyou. The History of the Ming says the family kept its standing by learning and conduct[^17].",
  { slot: "family" },
  `The database’s kin records link at least ${D.sun.length} direct descendants of Sun Sui who passed the metropolitan examination, between 1535 and 1637. The grand secretary Sun Ruyou, named in the History, is not among them, so this is a floor. This is one picked family, not a typical one. It makes two things concrete: the “starting point” on a roster is one moment; and after it other forces work, here a posthumous honour and a privileged office that gave the line its standing, while later generations passed on their own. Behind each “not a newcomer” in the figures is a chain of this kind, long or short.`,

  { h: "Finding 2: the half we cannot see is brothers, kin and in-laws", id: "hidden" },
  "Elman made two points. The first is about collateral and marriage ties: a man with three untitled generations may have a censor for an uncle or a minister’s granddaughter for a wife. The second is survivor bias: tracing only the winners’ families misses those who studied all their lives and failed, and those who never reached the hall[^2]. Nothing in a list of graduates can repair the second. The first can be tested indirectly.",
  "The database’s kin mostly come from the rosters themselves, which seldom name uncles or in-laws. Another route is to ask whether someone with the same surname from the same county had passed in the previous ninety years. Where lineages lived together, the same surname in the same county often meant the same clan, though sometimes it was coincidence. So it has to be set against chance: given how common that surname was among graduates of the province, how often would a namesake turn up anyway?",
  { slot: "lineage" },
  `Among graduates with no office behind them, ${L.humble.observed}% had a namesake graduate from their county within ninety years, against ${L.humble.chance}% expected by chance. Among those with office behind them the figures are ${L.office.observed}% and ${L.office.chance}%. Men from official families more often also had a circle of namesakes who had passed, and some of the rosters’ newcomers had one too: about ${r(L.humble.observed - L.humble.chance)} points above chance.`,
  "The proxy is crude. A shared surname need not mean a shared ancestor, clans spread across counties are missed, and changes of registration muddle the match. It shows a direction only: the newcomers defined by three direct generations include some with a lineage behind them, so their share overstates how many truly started from nothing. By how much, this material cannot say.",
  "Lineages did act. Ming and Qing clans often held endowed land and ran schools that paid for members to study and travel to examinations, and those who passed brought prestige and connections home. That is why Elman reads the system as elites reproducing themselves[^2]. Other work stresses other things. Jiang and Kung find with Qing data that measures of ability predict success at the highest level and direct measures of wealth do not. Carol Shiue, following the genealogies of several clans in Tongcheng, finds that movement between generations changed slowly over centuries and was higher in the nineteenth century than in the seventeenth[^15]. These studies look at different levels and places and do not cancel one another.",
  `Two details of the graduates can be compared. Age: the median age at passing was ${D.age.humble.median} for newcomers and ${D.age.office.median} for the rest, hardly different. Newcomers did not need many more years. One possible reason is survivor bias: those who moved slowly and could not afford to go on had already dropped out. Rank: ${D.jia.office["1"]}% of men from official families were placed in the top three, against ${D.jia.humble["1"]}% of newcomers, and ${D.jia.office["2"]}% against ${D.jia.humble["2"]}% in the second class. The gap in ranking exists but is small. My reading is that origin did its work mostly before the palace examination.`,

  { h: "Finding 3: a falling share of newcomers does not show unfairness", id: "arithmetic" },
  `Set the share of newcomers out examination by examination and it falls, then levels off: ${S.early}% on average in 1430–1466, ${S.late}% in 1520–1583. The usual reading is that official families took over the examinations after the mid-Ming and the road for others narrowed.`,
  { slot: "trend" },
  `Do the arithmetic first. The number passed at each examination was fairly steady: from 1475 the metropolitan quota was usually three hundred[^4], and examinations of 1450–1643 in the database average ${D.perExam[1].mean}. But families that had held office accumulate: once a man passes and takes a post, his son, grandson and great-grandson are no longer newcomers. A post takes about three generations to lapse from a roster. The number of graduates in the database over the previous ninety years was about 3,000 in 1430 and over 9,000 by the 1530s. Even if each candidate was marked alike, so long as sons of official families were more likely to pass than others, newcomers would lose ground as such families multiplied.`,
  `How much accumulation would the fall from ${S.early}% to ${S.late}% need? One ratio answers it: the odds of an official background among graduates rose ${S.factor}-fold. If the two kinds of family kept the same relative chance of passing, official families needed only to grow their share of all households by a little over four in ten to explain the whole fall. Over the same years the ninety-year count of graduates grew ${S.stock}-fold.`,
  `The dashed line is made like this: at each examination the ratio of graduates with office behind them to those without is set to a fixed multiple of the graduates of the previous ninety years; the multiple is fitted over the ${D.stock.rows.length} examinations, and the share of newcomers it implies is worked back for each. It has one parameter, and its assumptions are in plain view: only graduate families accumulate, other routes to office are ignored, and official families never decline. Neither is true, so the line shows how strong accumulation can be, not what should have happened.`,
  "So the falling line does not show that the examinations became less fair. Neither does it show that they stayed equally fair. The simplest accumulation model (the dashed line) predicts a steeper fall than actually happened. There are several possible reasons: official families lost their standing after a few generations; there were many routes to office besides this degree, so the stock did not grow as fast as graduates; population growth brought more candidates without office; or newcomers’ relative chances did improve. The material cannot choose among them.",
  "Three quantities need to be kept apart. One is places, how many pass each time. The second is how many families already hold the credential. The third is relative chance: of two young men of the same age, one from an official family and one not, the ratio of their chances. Fairness is only the third. A historical roster gives only the share of newcomers on the list, which mixes all three. Turn them yourself below.",
  { slot: "levers" },
  "Put Ming values in and something counter-intuitive appears. The share of official families among all households is not recorded. With about ten million registered households in 1393 and perhaps a hundred thousand or so that had held office within a few generations, it was about one in a hundred or less. That is my estimate, not a statistic. At that share, for newcomers to be only a little over half the list, sons of officials had to be dozens to a hundred times more likely to pass than sons of commoners. Even putting official families at five in a hundred still needs more than ten times. <b>Half the list from new families and chances dozens of times apart can both be true.</b> Commoner households were so many that, each with a tiny chance, together they still filled half the list.",
  "This also shows why both camps find support in the same rosters. Ho saw that half the list was new, so the door was never shut. Elman saw how few could get in and how far ahead officials’ sons began. Both observations hold. They measure different things: what the list is made of, and what each child’s chances are. The same arithmetic returns below: at Peking University in the late 1990s, farmers’ children were still 15% of students, while by the figures of <i>A Silent Revolution</i> their chances and those of the children of heads of organisations differed tens of times.",

  { h: "Finding 4: places by region trade fairness against marks", id: "rolls" },
  `Besides family there is the line of place. In the metropolitan examination of 1397 the chief examiner Liu Sanwu passed fifty-two candidates, all southerners. The Hongwu emperor judged this partial, had examiners and reviewers executed and Liu Sanwu exiled, read papers himself and passed sixty-one northerners, the “South and North lists”[^4]. In the database the two lists together are ${reg(1397).s}% southern.`,
  "Places were divided by region below the capital too. Provincial quotas were fixed from 1425, and in the Zhengtong reign (1436–1449) the two metropolitan regions had a hundred each, Jiangxi sixty-five and others fewer, Yunnan twenty at the bottom[^4]. A scholar from Yunnan and one from Jiangxi faced different lines from the first step.",
  `For the next two decades there were no regional quotas and southerners dominated: ${reg(1404).s}% in 1404, ${reg(1415).s}% in 1415, ${reg(1424).s}% in 1424. In 1425 the court set six in ten for the south and four for the north; under the Xuande and Zhengtong reigns there were three rolls, south, north and centre, taking 55, 35 and 10 in a hundred[^4]. The list changed at once: in 1427 southerners fell to ${reg(1427).s}% and northerners rose to ${reg(1427).n_}%.`,
  { slot: "shares" },
  `The system left a natural experiment behind. In 1451 the court went back to the earlier rule and dropped the rolls. The northern share fell from ${reg(1448).n_}% at the previous examination to ${reg(1451).n_}%. Supervising secretaries asked for the rolls back, they returned in 1454, and the north recovered to ${reg(1454).n_}% and then ${reg(1457).n_}%. In 1486, led by Sichuanese officials including Grand Secretary Wan An, two places each were moved from south and north to the centre; the centre’s share rose to ${reg(1487).c}% the next year and was back to ${reg(1490).c}% once the old rule was restored[^4]. The roster moves match the rules in the histories one by one.`,
  "Quotas also followed whoever held power. In 1508 a supervising secretary acting for the eunuch Liu Jin raised the provincial quotas of Shaanxi, Henan, Shandong and Shanxi and broke up the central roll so that south and north took 150 each. The History is blunt: Liu came from Shaanxi and Grand Secretary Jiao Fang from Henan, each favouring his own. When they fell the old rule returned[^4]. The examinations of 1508 and 1511 in the database look like those around them, so the change probably never reached the metropolitan examination.",
  `Were the rolls fair? By the registers of 1393 the southern areas held about ${(100 * pop.s / popAll).toFixed(0)}% of the people, the north ${(100 * pop.n / popAll).toFixed(0)}% and the centre ${(100 * pop.c / popAll).toFixed(0)}%[^5]. By population, 55 places in a hundred did not favour the south; eight in ten without rolls was above its share of people. By marks, if southern papers were generally better, the rolls meant some southerners were failed in favour of northerners with weaker ones. Which fairness matters more was argued at court more than once. When the rolls were dropped in 1451, the supervising secretary Li Kan objected that the ministry wished to go by literary style alone and so take more southerners[^4]. Take the chief examiner’s seat below.`,
  { slot: "examiner" },
  `The rolls moved family background too. By posts over three generations, newcomers were ${RH.s[1]}% of southern-roll graduates, ${RH.n[1]}% of northern and ${RH.c[1]}% of central; before 1500 the gap was wider (${RH["s-early"][1]}% against ${RH["n-early"][1]}%) and afterwards narrower (${RH["s-late"][1]}% against ${RH["n-late"][1]}%). The south, where competition was fiercer, had more newcomers on its list. Perhaps its pool of literate households was wider, so more commoners reached the hall; or the north’s places, generous for its population, let officials’ sons keep a firmer hold. This material cannot tell.`,
  `The Qing went further. Under the Shunzhi and Kangxi emperors the three rolls continued. In 1712, because provinces’ numbers were uneven and frontier provinces might get none, the rolls and the official and commoner marks were abolished in favour of quotas by province, set by the emperor according to the number of candidates[^6]. Frontier provinces gained at once: Guangxi held ${prov("廣西")[0]}% of graduates before 1712 and ${prov("廣西")[1]}% in the half century after, Guizhou went from ${prov("貴州")[0]}% to ${prov("貴州")[1]}%, Yunnan from ${prov("雲南")[0]}% to ${prov("雲南")[1]}%, while Jiangsu fell from ${prov("江蘇")[0]}% to ${prov("江蘇")[1]}%.`,
  { slot: "qing" },

  { h: "How the rules guarded against connections", id: "fence" },
  "Sealing and copying stopped names and handwriting. Connections had other routes, and rules were piled on. In the Qing, sons, grandsons and clansmen of examiners and supervisors had to be excluded[^6]. Bribery was punished severely: in 1657, when associate examiners in the capital region had passed candidates for money, seven people were executed, their property seized and their families sent to the frontier[^6].",
  "Harder were advantages that needed no bribe. Under the Wanli emperor two sons of the chief grand secretary Zhang Juzheng passed second and first in the empire, and sons of other grand secretaries followed; a censor who said ministers’ sons should not be passed was demoted. Wang Heng, son of Grand Secretary Wang Xijue, came first in the capital provincial examination, was impeached, came first again on retesting, and passed second in the empire only after his father left office[^4]. In 1684 the sons of two senior Qing officials passed together in the capital; seeing that that year’s places for southern Academy students had all gone to Jiangsu and Zhejiang, the emperor ordered an inquiry, and both were struck off[^6]. An anonymous paper can stop cheating. It cannot stop other advantages, or suspicion.",
  "In the hall a candidate was anonymous; once the list was out he was not. A graduate honoured the examiner who passed him as his teacher, and the tie stayed with him. Ying Bai and Ruixue Jia follow the careers of 24,269 Qing jinshi from 112 examinations. A rank ten percentiles better goes with a chance 3 points higher of reaching the third rank or above, from a base of 12.6%. Ties to examiners who held central office in the ten years after the examination help too: one standard deviation more goes with a 17% higher chance. Better-ranked candidates gained more from such ties, so the two reinforced each other, which the authors argue is why success still looked like merit[^23]. What was read is the working-paper version.",
  "The most direct Qing answer was a cap by background. In 1700 the emperor said gentry families held so much of the quota that they blocked the way for poor scholars. That year all sons of senior ministers were placed in the third class, and a separate “official roll” was then introduced in the provincial examinations to limit what officials’ sons could take; in 1758 it was fixed at one place for every twenty such papers in large provinces, fifteen in middling and ten in small ones[^6]. Drawing a line for one background inside an anonymous examination is rare in history. It shows that the court knew identical papers did not bring identical results.",
  "Today’s counterpart is bonus points and special channels. In 2022 the Ministry of Education said bonus points had been cut back sharply; at the same briefing a Guangdong official said only four kinds of candidates there still receive them, among them children of martyrs, with twenty points, and demobilised soldiers, with five, out of 750. Since 2020 a “strong foundations” plan has let 39 universities recruit students gifted in basic subjects, more than 18,000 by 2022[^13]. Both open a door beside the paper score, the opposite direction to the official roll: that capped what one group could take, bonus points give one group a little more. People disagree about what fairness requires.",

  { h: "The seventy years between", id: "between" },
  "Seventy-two years lie between the end of the imperial examinations in 1905 and the gaokao of 1977. For some three decades universities mostly admitted on their own papers; public universities in the Nationalist-held areas held a unified examination from 1938 to 1940 and dropped it from 1941[^14]. From 1952 all institutions took part in one national examination, the gaokao people know[^8].",
  "In 1966 the examination was suspended in favour of recommendation and selection. From 1970 places went to workers, peasants and soldiers with at least two years of work, through “voluntary application, recommendation by the masses, approval by leaders and review by the school”; a paper on general knowledge was added in 1973 and soon dropped. In 1977 Deng Xiaoping said recommendation by the masses should end, and that winter the examination returned: voluntary application, one examination, admission on merit[^8].",
  "In examination years too, policy could set the make-up of an intake. <i>A Silent Revolution</i> quotes official compilations: students of worker or peasant origin were 55.3% of the national intake in 1958 and 70.1% in 1964, while those of “exploiting-class” origin fell from 17.0% to 5.3%; political standing came first in admission, workers’ and peasants’ children were among the groups preferred when marks were equal, and some restricted subjects favoured the right origin; in Jiangsu in 1958, 2,694 of 13,290 places went to workers’ and peasants’ children without examination[^14]. Under recommendation (1972–1977), 32.5% of Peking University students had a parent in farming and 25.6% one in industry; for 1978–1999 the figures were 18.1% and 18.0%, while those with a professional parent rose from 10.1% to 44.8%[^14]. Society’s occupations were changing too, with fewer farmers. The book’s authors stress another side: after reform began, the share of workers’ and farmers’ children at the two universities did not fall sharply[^14].",
  "The episode offers a comparison. Abolishing examinations did not abolish selection; it changed how people were picked. Examinations go by marks, recommendation by appraisal and approval. Which let which people through needs other data, and this study did not look. What is certain is that the changes of 1905 and 1966 were changes to the rule of who could walk through the door.",
  "In their concluding discussion Pan and Fei asked whether, once schools had replaced the examinations, people with nothing behind them made up more or less than thirteen in a hundred of those who rose[^22]. Nobody has answered it with the same measure. What follows are several measures that differ.",

  { h: "Finding 5: the gate opened wide, and the gap moved", id: "today" },
  "Put the gates on one scale. Elman estimates that around 1850 about two million men sat the first examinations, thirty thousand became licentiates, fifteen hundred passed the provincial examinations and three hundred the metropolitan one[^2]. On those figures that is about one in 6,700 from first step to last; Elman rounds it to one in 6,000. In 1977, when the gaokao returned, about 5.7 million sat and 273,000 were admitted, under five in a hundred[^8]. In 2024, 13.42 million registered for the gaokao[^10] and the gross enrolment ratio of higher education was 60.8%: enrolment equals six in ten of the age group[^9].",
  { slot: "gate" },
  "These figures cannot be compared directly. Imperial candidates were men of any age who could try for decades; gaokao candidates are mostly men and women of about eighteen. A gross enrolment ratio is students enrolled over the population of that age, not an admission rate. The order of magnitude is clear all the same: from a few in ten thousand to more than half. Undergraduate and junior-college intake rose from 402,000 in 1978 to 10.689 million in 2024[^9].",
  { slot: "intake" },
  { h3: "Two universities’ student files: make-up and chance" },
  "One of the most direct sources on how many students of the gaokao era came from modest families is the files of Peking and Soochow universities, 1949–2002, assembled by Liang Chen, James Lee and colleagues[^14]. The book sorts students by their parents’ occupation (the father only at Soochow) and sets the shares against the census. Its “production rate” is the share of students over the share of the working population; 1 means parity[^14].",
  { slot: "careers" },
  "In 1995–1999 farmers’ children were 15.0% of Peking University students and workers’ 20.8%; the children of heads of organisations and of professionals were 39.2% each. These count either parent, so the groups overlap; counting the father alone, the book puts workers’ and farmers’ children together at about a quarter of Peking University students from 1981 on[^14]. By make-up, workers’ and farmers’ children are not few. Chance is another matter. Workers were 15.9% of the working population, a rate of 1.3, about parity; farmers were 64.3%, a rate of 0.23 (15.0 over 64.3); heads of organisations were 1.7%, a rate of 23. One rate is about a hundred times the other[^14]. Soochow, which recruits mainly in Jiangsu, shows a far smaller gap, about twentyfold[^14].",
  "This is the Ming arithmetic again: between a quarter and nearly half of a list can be newcomers while chances differ tens of times. The book’s authors weigh the make-up: over fifty years the intake of both universities grew from narrow to varied, and after reform the share of workers’ and farmers’ children did not fall sharply; the rise in cadres’ children they put down largely to more firms and managers, while party and government officials slowly lost share among parents[^14]. A reader who cares about equal chances will look at the rates. Both readings use the same table.",
  "Some cautions. Peking University counts either parent, so one student can appear in two rows and the rows add to more than 100. What the book puts under heads of organisations is most people holding any post, from a village committee’s security officer to the head of a state commission, and its authors call the result a maximised share of cadres[^14]. The census class is far narrower, so the rate for heads’ children is too high. In the other direction, the rate for farmers’ children is too high as well: the population column is the working population and not the children of an age group, rural families usually had more children, and counting either parent gives a clearly higher share of farmers’ children than counting the father[^14]. The two push the multiple opposite ways; the broad class of heads is probably the larger error, so read the hundredfold as high and the order of magnitude as tens (my judgement). And two universities cannot stand for all.",
  { h3: "Where the gap went" },
  "As the gate widened, “poor family” changed meaning. Then the question was degrees; today the nearest is whether a child’s parents went to university, or whether they come from the countryside or a poor county. Gaps remain but have moved. The first place is the tier of institution. Using every gaokao candidate of 2003, Li Hongbin, Prashant Loyalka, Scott Rozelle and colleagues found rural youth from poor counties seven times less likely than urban youth to get into any college and eleven times less likely to reach a “Project 211” university[^11]. The higher the tier, the wider the gap.",
  "The province is a line too. Universities set places by province before the gaokao, and do not say how. An analysis of Tsinghua student rosters for 2006–2013 found that a Beijing candidate was about thirty times as likely as one from neighbouring Henan to get in[^19]. It also notes that published provincial plans cover only exam places, leaving out recommendation routes that are more common in richer provinces[^19]. This is one university in one period and cannot stand for all. It shows that candidates marked alike in the hall face unequal numbers of places.",
  "Then the tier a student lands in. Wu Xiaogang analysed 4,771 students at 15 Beijing universities, first surveyed in 2009[^20]. At elite universities 29.6% put their family in the upper or upper-middle class, against 14.6% at universities outside Project 211; students from villages and townships were 19.2% against 32.8%; those from provincial or national key high schools 79.8% against 39.4%. Admission without examination, on recommendation, brought in 14.5% of elite students and 1.6% elsewhere[^20]. In the regressions, students from upper and upper-middle families had 47% higher odds of special admission, and those from provincial capitals and Beijing about two and a half times the odds of village and township students[^20]. The last point is worth setting beside the sealed papers of the Ming and Qing. As the author reads it, channels around the paper score tilt most readily towards families with means.",
  "The second place is before the hall. Following the whole path with administrative data from Ningxia, Loyalka and others found that only about six in ten students in poor counties took the high-school entrance examination, against nearly all elsewhere; in 2010, 53% of students from other counties went on to academic high school and 38% from poor ones, a gap close to the gap in university entry that year (1.64 times)[^12]. They conclude that the fork has already opened at the door of high school. That matches the imperial case, where the fork opened before the first examination, in whether a child could learn to read. The university files show the fork at high school too: of about 6,500 schools that sent students to Peking University, the top 15% sent over 70%; the 695 key schools designated in 1981 supplied about half its students after the gaokao returned and more than half from 1995, most of them in provincial capitals and a few other cities[^14].",
  "“Poor family” today is counted in at least three ways: first-generation students whose parents did not go to university, students registered as rural, and students from poor counties. The three circles differ, and as with the switches earlier, the rule has to be stated before the numbers can be compared.",
  "The policy answer has been special plans. From 2012 the Ministry of Education reserved places at leading universities for students from rural and poor areas: about 10,000 in 2012 and 131,000 in 2021, more than 950,000 over the decade[^13]. It is the same kind of tool as the Qing provincial quotas, a block of places set aside for weaker places beside an examination that treats everyone alike. The Qing divided by province; today’s plans divide also by household registration and county. On the provincial quotas of the general plan there are different views: that they protect provinces with weaker schooling, or that they make entry harder in populous provinces. This study has no reliable admission rates by province and takes no side.",
  { slot: "compare" },

  { h: "Finding 6: fewer first-generation students next time", id: "next" },
  "Many of today’s new students are the first in their family at university, for much the same reason the earlier Ming lists held more newcomers: the credential has only recently become common. A child of eighteen in 2025 has parents who were of university age around 1995–2000, when the gross enrolment ratio was 7–12%[^9]. Most could not have had a degree, so even if graduates’ children had several times the chance, most new students would still be first-generation.",
  "Those turning eighteen in 2045 have parents who were students around 2018, when the ratio was near half. By then the share of first-generation students at leading universities will fall a long way even if relative chances never change. Below is a scenario: the parents’ share with degrees is taken from past enrolment ratios, and you set the relative chance.",
  { slot: "next" },
  "This is a scenario, not a forecast. It assumes places stay roughly steady, relative chances stay fixed and the enrolment ratio can stand for the parents’ share with degrees, and any of these may fail. It makes one point: if in twenty years there are “fewer poor students at top universities”, ask first how much is arithmetic and how much is chance really narrowing. The answer to the second lies in the ratio of admission chances by background, not in the make-up of the list.",
  "Last, change the view from one list to one family. How long could a Ming or Qing official family hold on? The simulation below uses the Ming values from above: one family in a hundred holds the credential and its children are 75 times likelier to pass. Even so, such a child passes only a little over four times in ten, and fewer than one family in ten passes three generations running. Vast differences in chance and “wealth does not last three generations” can both be true. Draw a family below and walk down it.",
  { slot: "walk" },
  "When the gate widens, the chain looks different. If half can pass, most children of graduates keep the degree and continuity across generations grows. That does not mean the examination is less fair. It means passing no longer separates people so sharply, and sorting moves to institutions, subjects and jobs afterwards.",

  "To say whether newcomers find it harder now, one plain kind of data is missing: admission chances by parents’ education, household registration and home county, by tier of institution, measured the same way every few years. Published studies each see a slice, one the national candidates of 2003, one a single autonomous region, one a set of universities in Beijing. Joining them into a line would mistake differences of method for a trend.",

  { h: "What repeats and what really changed", id: "patterns" },
  "Set the imperial examinations beside today and some things come back again and again. These are my summaries, not tested laws.",
  {
    ordered: true,
    list: [
      "<b>A credential that can be handed down slowly crowds newcomers off the list.</b> Ming official families stayed outside the “poor” for generations and piled up; even with honest grading the share of newcomers fell. Degrees pass between generations today in the same way: as long as educated parents help a child do a little better, the share of first-generation students falls as such parents multiply.",
      "<b>What a list is made of and what each child’s chance is are different things.</b> Over half of Ming graduates had no office behind them while officials’ and commoners’ sons differed, by my estimate, tens of times in chance; at Peking University in the late 1990s farmers’ children were 15% of students, and their chances and those of the children of heads of organisations differed tens of times[^14]. Reading the list alone flatters the door.",
      "<b>Rules against cheating do not remove the advantage of preparation.</b> Sealing and copying hid the candidate from the examiner, and today’s papers hide names too. The fork moves before the hall: whether a child could read in the Ming, whether a child reaches high school and which one today[^12].",
      "<b>Channels around the paper score lean most easily towards the advantaged.</b> The Ming had privileged studentships for officials’ sons and purchased ones[^16]; research today finds special admissions benefit better-off families[^20]. The Qing official roll, which capped officials’ sons[^6], is a rare move the other way.",
      "<b>Places by region are always drawn beside the examination.</b> Three rolls, provincial quotas, provincial admission plans and special plans all trade marks for balance, and where the line falls often depends on who holds the pen, as with Wan An and Liu Jin[^4].",
      "<b>The wider the gate, the higher the gap moves.</b> In the examination age the largest gaps were in getting into the hall and passing; with more than half now in higher education, they sit in the tier of institution, the subject and what follows.",
    ],
  },
  "Much has changed too. The gate went from a few in ten thousand to more than half; women sit; passing no longer means office, or privileges such as freedom from labour service; with compulsory schooling nearly every child reads through lower secondary, so the highest threshold, getting into the hall at all, is largely gone.",
  "With one set of measures, structure can be compared: how a list is made up, how places are divided, where the gap appears. Numbers cannot be compared directly, since “poor family” and the candidates themselves differ. The table in Figure 16 says what each side can show.",

  { h: "How far this goes", id: "limits" },
  "First, the database’s kin and posts come mostly from examination and cohort rosters, which cover graduates and not all candidates. What those who failed came from is invisible here.",
  "Second, rosters differ in detail. The early ones record almost no posts and the late cohort rosters record far more. Comparisons are made only from 1430, with posts, degrees and titles switched separately, but changes in recording habits may still affect the trend. A conferred title not marked as such would count as a post and slightly lower the share of newcomers.",
  "Third, the same county and surname is only a rough proxy for lineage, and the share of official households is unrecorded, so relative chances can be given only as orders of magnitude.",
  "Fourth, the modern part rests on official statistics, a few published studies, one book on two universities’ files and one individual’s analysis of student rosters; there is still no national roster like the Ming ones. “Poor family” means different things at the two ends, and the table states what can and cannot be compared.",
  "Fifth, the Qing part rests on Ho’s proportion and on Pan and Fei’s count of examination papers; I have not seen the papers and could not recount them by this study’s rules, and they are not a random sample. The kin of Qing graduates in the database come mainly from Academia Sinica’s name authority file and local gazetteers, not from the forms candidates filled in themselves, and the Qing examination records compiled by the Lee–Campbell group are not public.",
  "What new evidence would change these readings? Rosters of candidates who failed would let relative chances be measured instead of estimated; if late rosters turned out to omit posts systematically, the fall in newcomers would be steeper; and adding uncles and in-laws to the kin would lower the share of newcomers without necessarily changing the trend.",
];

const zh: Analysis = {
  title: "寒门出贵子吗：从科举到高考的流动账",
  dek: `明代进士里祖上三代没做过官的约占${cheng(P[1])}，换一种定义可以是${cheng(P[0])}，也可以是${cheng(P[31])}。这个比例后来降过，可单凭它说不出考试是不是变得不公平。用 ${n0(D.jinshi)} 名进士的名单重新算一遍，再一路算到今天的高考。`,
  date: "2026 年 12 月",
  minutes: 55,
  blocks: zhBlocks,
  notes: notes(true),
};

const en: Analysis = {
  title: "Who gets through: a ledger of mobility from the imperial examinations to the gaokao",
  dek: `About ${r(P[1])} in a hundred Ming graduates had no office in three generations; a different rule makes it ${r(P[0])}, or ${r(P[31])}. The share later fell, but that alone does not show the examinations had grown less fair. A recount of ${n0(D.jinshi)} graduates, carried on to today’s gaokao.`,
  date: "December 2026",
  minutes: 55,
  blocks: enBlocks,
  notes: notes(false),
};

/** the notes take their numbers in the order the text first cites them */
function cited(a: Analysis): Analysis {
  const order: number[] = [];
  const text = JSON.stringify(a.blocks).replace(/\[\^(\d+)\]/g, (_, n: string) => {
    let i = order.indexOf(Number(n));
    if (i < 0) i = order.push(Number(n)) - 1;
    return `[^${i + 1}]`;
  });
  return { ...a, blocks: JSON.parse(text) as Block[], notes: [...order.map((n) => a.notes[n - 1]), ...a.notes.filter((_, i) => !order.includes(i + 1))] };
}

export const examinationMobility: Record<Lang, Analysis> = { zh: cited(zh), en: cited(en) };

export const examinationMobilityLayout: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    patterns: [],
    setupPlacement: "back",
    setupTitle: "怎样数出这些数",
    setup: [
      `从 CBDB 里取所有以某份明代登科录、序齿录或同年总录为来源、且该录不少于 50 人的进士，共 ${D.allRosters} 场考试、${n0(D.allJinshi)} 人；正文比较用 1430—1610 年的 ${D.rosters} 场、${n0(D.jinshi)} 人。`,
      "一个人的父、祖、曾祖和兄弟，只取同一份录里记下的亲属、官职和功名，避免把后来别处史料补进来的信息混入。官职、功名（进士、举人、贡生、监生）、生员、荣衔散官和兄弟各设一个开关，32 种组合全部算好，页面上的切换只是换一组现成的数。",
      "进士的籍贯按当时的行政归属上推到布政司；卫所按所属都司或所在地归卷；南直隶中凤阳、庐州二府和滁、徐、和三州归中卷。人口用《明史》地理志洪武二十六年口数。",
      "清代朱墨卷和两所大学学籍卡的数字是引用他人的统计，本研究没有重数。",
      "文中的估计、情景和作者判断会直接写明；没有这样标注的数字来自史料原文、数据库计数或公开研究，出处见注。",
    ],
    findings: [
      { id: "paper", h: "一张卷子怎样走到榜上" },
      { id: "define", h: "一半还是七成，取决于谁算寒门" },
      { id: "record", h: "一条记录，和它后面的一百四十年" },
      { id: "hidden", h: "看不见的那一半是兄弟、族人和姻亲" },
      { id: "arithmetic", h: "寒门比例下降，单凭它说明不了公平与否" },
      { id: "rolls", h: "名额按地方分，公平和择优此消彼长" },
      { id: "fence", h: "规则怎样防着关系" },
      { id: "between", h: "中间的七十年" },
      { id: "today", h: "门开大了很多，差距换了地方" },
      { id: "next", h: "下一代的“第一代大学生”会变少" },
      { id: "patterns", h: "什么反复出现，什么真的变了" },
    ],
    after: ["limits"],
    afterMeta: { limits: { h: "这项研究能说到哪一步" } },
    appendix: [],
    authors: ["选题与判断：Dongxu Lee。文献查找、计算与初稿借助了 AI 助手。"],
  },
  en: {
    intro: "why",
    patterns: [],
    setupPlacement: "back",
    setupTitle: "How the numbers were counted",
    setup: [
      `Every graduate in CBDB cited from a Ming examination or cohort roster with at least 50 entries: ${D.allRosters} examinations, ${n0(D.allJinshi)} people. The comparisons use the ${D.rosters} of 1430–1610, ${n0(D.jinshi)} people.`,
      "Fathers, grandfathers, great-grandfathers and brothers, and their posts and degrees, are taken only as that same roster records them, so information added later from other sources does not slip in. Posts, degrees (metropolitan and provincial graduates, tribute and Academy students), licentiates, honorary titles and brothers each have a switch; all 32 combinations are computed in advance.",
      "Native places are traced up to the province as it then stood; military households are placed by their guard’s command or location; in the Southern Metropolitan Region, Fengyang and Luzhou prefectures and the Chu, Xu and He departments go to the central roll. Population figures are those of 1393 in the History of the Ming.",
      "The figures from the Qing examination papers and from the two universities’ files are other people’s counts, quoted and not recounted here.",
      "Estimates, scenarios and my own judgements are said to be such in the text; figures without those words come from the histories, database counts or published work, cited in the notes.",
    ],
    findings: [
      { id: "paper", h: "How a paper reached the list" },
      { id: "define", h: "Half or seven in ten, depending on who counts" },
      { id: "record", h: "One entry and the years after it" },
      { id: "hidden", h: "The half we cannot see: brothers, kin and in-laws" },
      { id: "arithmetic", h: "A falling share of newcomers does not show unfairness" },
      { id: "rolls", h: "Places by region trade fairness against marks" },
      { id: "fence", h: "How the rules guarded against connections" },
      { id: "between", h: "The seventy years between" },
      { id: "today", h: "The gate opened wide, and the gap moved" },
      { id: "next", h: "Fewer first-generation students next time" },
      { id: "patterns", h: "What repeats, and what changed" },
    ],
    after: ["limits"],
    afterMeta: { limits: { h: "How far this goes" } },
    appendix: [],
    authors: ["Topic and judgements: Dongxu Lee. An AI assistant helped with the literature search, the calculations and the first draft."],
  },
};
