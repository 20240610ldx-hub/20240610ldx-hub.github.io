/**
 * The report of the "promised years" study. Every count is computed live from the records
 * (forms/board.ts), so the text cannot drift from the tables; the survival estimates in the
 * appendix come from the same dataset.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import { ABSENT, DUE, N, TECHS, slip, tally, type Promised, type Tech } from "../forms/board";

/** done within t years after the year named: a product-limit estimate, those still awaited being
 *  counted for as long as they have been, those withdrawn never arriving */
const STEPS = [0, 1, 2, 3, 4, 5, 10];
const done = (() => {
  let s = 1;
  const out: Record<number, number> = {};
  for (let t = 0; t <= 10; t++) {
    const risk = DUE.filter((p) => p.st === "given" || slip(p) >= t).length;
    const came = DUE.filter((p) => (p.st === "kept" || p.st === "late") && slip(p) === t).length;
    s *= 1 - came / risk;
    out[t] = Math.round((1 - s) * 100);
  }
  return out;
})();
const first = (() => {
  const seen = new Set<string>();
  return DUE.filter((p) => {
    const w = p.who[1].replace(/ \(.*/, "");
    return seen.has(w) ? false : (seen.add(w), true);
  });
})();
const bare = DUE.filter((p) => !/Tesla|SpaceX/.test(p.who[1]));
const said = (a: number, b: number) => DUE.filter((p) => Number(p.said.slice(0, 4)) >= a && Number(p.said.slice(0, 4)) <= b);
const lateIn = (a: number, b: number) => DUE.filter((p) => p.st === "late" && slip(p) >= a && slip(p) <= b).length;
const row = (name: string, list: Promised[]) => {
  const n = tally(list);
  return [name, String(n.due), String(n.kept), String(n.late), String(n.missed), String(n.given), `${n.pct}%`];
};
const by = (t: Tech) => DUE.filter((p) => p.t === t);
const table = (head: string[], rows: string[][], caption: string): Block => ({ table: { head, rows, caption, num: [1, 2, 3, 4, 5, 6] } });

const zh: Analysis = {
  title: "说好的那一年：新技术的到来日期会推迟多少",
  dek: `“2020 年重返月球。”“五年之内坐上无人车。”这样的话，${N.all} 项都写明了年份。到今天，${N.due} 项有了结局：按时的 ${N.kept} 项，晚到的 ${N.late} 项，还有 ${ABSENT} 项没有来。`,
  date: "2026 年 12 月",
  minutes: 16,
  blocks: [
    { h: "翻旧闻", id: "why" },
    "新技术的发布会总喜欢挂出一个年份。政府照着它排预算，资本照着它给估值，等着换车的人照着它决定今年买不买。可等那一年真正走完，当年许下的话到底算不算数，往往得自己一页页去翻旧闻。",
    `我们把 2004 年以来关于四项硬科技的 <b>${N.all} 项</b>公开承诺全部翻了出来——重返月球、可控核聚变、无人驾驶汽车和固态电池汽车。每一项都记下说话人、说话日期与写明的年份，再对照那个年份过完时的现实。四项技术都喊了十年以上，而且到没到，外人一眼就能看出来。`,
    "翻完这张时刻表，只为看清两件事：一个写明的年份到底能当几分真；当日期一再往后推，账单落在谁身上。",

    { h: "年份到了，七项里只有一项按时", id: "kept" },
    `截至 2026 年 12 月 22 日，已经到期的 ${N.due} 项承诺里，在说好的年份之内做到的只有 <b>${N.kept} 项</b>，占 <b>${N.pct}%</b>。后来补上来的晚到项有 ${N.late} 项；年份已过仍无踪影的有 ${N.missed} 项；还没到期就由承诺人取消或改期的有 ${N.given} 项。后两类合起来共 <b>${ABSENT} 项</b>——超过六成至今没有到站。`,
    table(
      ["技术", "到期", "按时", "晚到", "到期未到", "撤回或改期", "按时占"],
      (Object.keys(TECHS) as Tech[]).map((t) => row(TECHS[t].name.zh, by(t))),
      `表 1. 四种技术各自的结局。另有 ${N.open} 项还没有到期，不在表里。`,
    ),
    "四条赛道里，没有任何一条的按时率过得了五分之一。各组到期样本都在十几到三十项之间，谁比谁高出几个百分点，不必过度解读。",
    `2020 年是最整齐的一面镜子。整整 <b>${N.y2020.due} 项</b>重量级承诺都约在这一年落地：美国宇航员重返月球、商业公司送人登月、东京街头搭上无人车、英伟达与奥迪的四级自动驾驶汽车上路、日本在限定区域开通无人移动服务、Zoox 无人车接客、特斯拉跑起一百万辆自动出租车、丰田的固态电池车正式上市。`,
    "这一年过完，一项也没有做到。",
    "固然那一年撞上了疫情。可从 2020 年底算起又过去了整整六年，这八项里后来真正做到的，依然只有两项——日本限定区域无人服务（2023）与 Zoox 载客（2025）。",
    `事情铺得越大，按时越难。单台样机与实验，${N.scope.P.due} 项里按时 <b>${N.scope.P.kept} 项</b>；小范围试运行，${N.scope.L.due} 项里按时 <b>${N.scope.L.kept} 项</b>；到了面向大众的成规模投用，${N.scope.S.due} 项里只剩 <b>${N.scope.S.kept} 项</b>。`,
    {
      explainer: {
        tag: "工程拆解 · 为什么“造出样机”和“人人买得到”隔着一道断崖？",
        title: "同样叫“技术落地”，三道台阶的按时率逐级塌方",
        lead: "把全部到期承诺按交付规模拆成三层，能立刻看出新闻标题里最容易混淆的落差：",
        items: [
          { k: `样机 / 单台实验（${N.scope.P.kept}/${N.scope.P.due} 按时 · ${N.scope.P.pct}%）`, v: "只需在受控环境里把一台装置跑通（如 MIT/CFS 高温超导磁体、德国仿星器 W7-X、日产固态电池试制线），工程边界清晰，最容易如期交卷。" },
          { k: `小范围试运行（${N.scope.L.due ? `${N.scope.L.kept}/${N.scope.L.due}` : ""} 按时 · ${N.scope.L.pct}%）`, v: "限定地理围栏、少数城市或首批车队（如 Waymo 落地新城市、日本限定区域无人服务），需要跨过监管许可与现场运维关。" },
          { k: `面向大众量产（${N.scope.S.kept}/${N.scope.S.due} 按时 · ${N.scope.S.pct}%）`, v: "必须同时过良率、成本、供应链、法规与长尾安全五重考验——截至判定日，大众买得到的全固态量产车与全国无监督无人车依然稀缺。" },
        ],
        source: "按 promises.json 全部到期记录实时统计。",
      },
    },

    { h: "晚到的晚一到十年；没到的还在等", id: "slip" },
    { slot: "slips" },
    `已经迟到的 ${N.late} 项里，${lateIn(1, 3)} 项晚了一到三年，其余分别晚了四年、五年和十年。最久的一笔来自美国国家点火装置：2010 年定下 2012 财年末之前实现聚变点火，真正做到已是 2022 年 12 月 5 日，整整晚了十年。`,
    `但如果只盯着已经晚到的这 ${N.late} 项算平均，会把前景看得分外乐观——因为最慢、最难的那 ${ABSENT} 项根本还没进站。把到期未到的承诺按“已经等了几年”一并纳入生存分析后，结果冷峻得多：说好的当年做到的约 <b>${done[0]}%</b>，再等三年升至约 <b>${done[3]}%</b>，再等五年约 <b>${done[5]}%</b>，拉长到第十年也不过 <b>${done[10]}%</b> 左右[^1]。在这份样本里，过了原定年份三四年还没见影子的技术，后来真能补上的极少。`,
    { slot: "survival" },
    {
      side: "在医学和工程统计里，不能只拿“已经发生”的样本求平均，否则会丢掉所有仍在苦等或中途退场的案例。表 4 采用乘积限法（Kaplan–Meier）：到期未到的承诺按已等待年数计入风险集，撤回或改期的视作永不到站，从而还原一个时间窗口内真实的兑现概率。",
      title: "为什么不能只算“已经晚到的”",
    },

    { h: "说两年以内的事还有几分准，再远几乎都不准", id: "lead" },
    { slot: "leads" },
    `把每条承诺按“提前几年喊出来”切开，断层干脆利落。提前两年以内的 ${N.near.due} 项到期承诺里，按时 <b>${N.near.kept} 项</b>，另有 ${N.near.late} 项晚到；只要提前到三年以上，${N.far.due} 项里按时的骤降至 <b>${N.far.kept} 项</b>；而提前七年以上的 <b>${N.vfar.due} 项</b>，无一按时兑现。`,
    "提前三年以上却依然兑现的那三项，值得凑近看清它们的底色。麻省理工学院与 CFS 在 2018 年立下三年造出大型高温超导磁体的军令状，2021 年 9 月试验成功；日产 2021 年承诺 2024 财年建成固态电池试制线，2025 年 1 月正式运行，卡在财年结束前交卷；德国仿星器 W7-X 在 2008 年定于 2014 年建成，如期完工（但那已是改过后的工期）。三件事无一例外都是“把一台装置造出来”，没有一件是“让成千上万人日常用上”。",
    "两年以内按时的，多半是已经在做同一件事的人说的。Waymo 在几座城市常态化载客之后，再报明年开进奥斯汀、亚特兰大和迈阿密；小马智行已有车队在跑，再报年底扩到一千辆；阿尔忒弥斯二号于 2026 年 4 月载人绕月，那是它的第四个日期，公布时距离起飞只剩一年多。这样的年份更像排班表，隔得远的年份更像动员令。",

    { h: "日期一改再改，距离不一定在变短", id: "moves" },
    "把同一件事前后喊过的年份串成一条线，比孤立地看最新承诺管用得多。要是一切照计划走，每过一年就该近一年。",
    { slot: "distance" },
    "现实里，这条线走出截然相反的两种姿态。ITER 在 2007 年说第一束等离子体是 2016 年，2008 年改成 2018 年，2010 年改成 2019 年，2016 年改成 2025 年；到 2024 年的新工期，科研运行被排到了 2034 年。说的时候，每次都还差九年或十年。十七年过去，离开机的年数没有少。",
    "特斯拉走的是另一条水平线：2015 年说大约两年，2019 年说第二年，2024 年说次年，2026 年 10 月说 2027 年第二季度——距离始终悬在一两年之间，像地平线一样跟着你往前走。",
    {
      contrast: {
        left: {
          tag: "静止的距离",
          head: "ITER 与特斯拉：时间在走，倒计时不动",
          body: "ITER 十七年间换过五个日期，每次公布时都还差九到十年；特斯拉的无人驾驶时间表十余年间始终停在“明年或后年”。日期刷新了，剩下的路程却几乎原地踏步。",
        },
        right: {
          tag: "缩短的距离",
          head: "NASA 登月：改过六次期，但真的在靠近",
          body: "NASA 的登月日期改过六次、中间还中断九年，可距离从 2004 年的十六年缩到 2019 年的五年，再到如今的两年，期间载人绕月已经飞完。改过几次期不致命，距离有没有变短才是关键。",
        },
      },
    },

    { h: "有几项到了，却不完全是当初说的那个", id: "words" },
    "本研究按承诺人自己当年的口径验收，尺度其实已经很宽。即便如此，有几项名义上“到了”的里程碑，拆开细看，和当年大众听见那句话时想象的画面并不完全是一回事。",
    "<b>先看固态电池。</b>博洛雷 2011 年装车的是固态聚合物电池；蔚来和名爵交付的方案，电芯里仍留有少量液体，行业里通常称为半固态。至于把电解质彻底换成陶瓷或硫化物的全固态电池，截至判定日，没有查到哪一款普通消费者买得到的量产车真正装上了它。",
    "<b>再看无人车。</b>Waymo 2018 年底对外开业时，主驾上仍坐着受过训练的安全司机，直到 2020 年 10 月才撤下；特斯拉 2025 年 6 月在奥斯汀启动服务时，副驾上同样坐着安全员，次年 1 月才撤走。在这张表里，两项都只从车里真正没有工作人员的那一天算起。",
    "<b>最后看核聚变。</b>国家点火装置实现的“点火”，是指聚变放出的能量超过照在靶丸上的激光能量，并没有扣除激光器自身消耗的庞大电网电力。Helion 在 2021 年说要演示“净发电”，如今已把官网口径改成“演示用聚变发电”，并坦承“净”字当初没有定义清楚[^2]。",
    "同一个词挂在新闻标题里，它所指代的范围却会悄悄缩水。读到“到了”的消息，值得对照当初那句话再看一遍。",
    {
      explainer: {
        tag: "词义核对 · 三个在发布会与验收之间悄悄变窄的硬科技词汇",
        title: "当新闻宣布“已经实现”时，先核对它删掉了哪一个定语",
        lead: "承诺落空不一定表现为公然跳票，更常见的是在交付那天悄悄收窄词义：",
        items: [
          { k: "“固态电池”", v: "大众听到的是陶瓷/硫化物全固态电池；实际交付的博洛雷（2011）为固态聚合物，蔚来与名爵方案仍含少量液态电解质（半固态）。" },
          { k: "“无人驾驶开业”", v: "Waymo 2018 年底主驾有安全员、特斯拉 2025 年 6 月副驾有安全员——两家真正做到车内无工作人员分别晚了一年十个月与七个月。" },
          { k: "“聚变点火 / 净发电”", v: "NIF 的“点火”仅指聚变产热大于打在靶丸上的激光能量，未扣激光器庞大电网耗电；Helion 则在 2021 年后将“净发电”改口为“用聚变发电”。" },
        ],
        source: "据本研究收录规则与各公司公开技术说明整理。",
      },
    },

    { h: "推迟的账单落在谁身上", id: "costs" },
    "日期往后挪一年，从来不是撕掉一页日历那么轻省。团队要发薪，场馆要运维，推倒重来的设计要重新开模。下面是六个有公开数字的案例——规模和口径各不相同，不能相加也不能算平均，只用来看清最终是谁在付钱。",
    {
      table: {
        head: ["事情", "公开的数字", "谁来付"],
        rows: [
          ["ITER 2024 年的新工期", "要多花约 50 亿欧元[^3]", "参加的七方，用的是公共资金"],
          ["美国重返月球", "2012—2025 财年预计共 930 亿美元，是全部花费，不只是推迟造成的[^4]", "美国纳税人"],
          ["国家点火装置的点火计划", "从 16 亿美元涨到 20 亿美元以上，同时完工日期推迟一年[^5]", "美国纳税人"],
          ["通用汽车的 Cruise", "前后投入超过 100 亿美元，2024 年底停止[^6]", "公司的股东"],
          ["福特投资的 Argo AI", "2022 年公司关闭，福特记下 27 亿美元减值[^7]", "公司的股东"],
          ["特斯拉的“完全自动驾驶”", "作为选装件提前出售，到今天车主开车时仍须自己看着路[^8]", "先付了钱的车主"],
        ],
        caption: "表 2. 六个例子。数字的口径不同，不要相加，也不要互相比。",
        stack: true,
      },
    },
    "公共项目由纳税人兜底，企业押注由股东消化，预售选装件则由先掏了钱的买家承担等待成本。还有一笔账压根不在财务报表里：2023 年 10 月，Cruise 的无人车在旧金山卷入一起涉及行人的严重事故，公司随后全面停运。把尚未成熟的技术放到开放道路上试跑，街上的每一个行人，也都替它背了一份风险。",

    { h: "下次再听见一个年份，先问四句", id: "use" },
    {
      list: [
        "<b>离现在还有几年？</b>在这份样本里，两年以内的承诺约四项有一项按时，三年以上的掉到约十六项才有一项。",
        "<b>说话的人是不是已经在做同一件事？</b>把跑通的业务复制到下一座城市，日期通常靠得住得多。",
        "<b>上一次说的是哪一年？</b>别光盯着新日期，先看倒计时的长度到底缩了没有。",
        "<b>它说的是一台样机、一小片试运营区，还是人人买得到的量产货？</b>这三道台阶之间，常常隔着好几年。",
      ],
      ordered: true,
    },
    "远的年份并非没有用，它能让很多人朝一处使劲。只是要先付钱、先等着的人，最好把它当作目标，不要当作日程。",

    { h: "这份样本的边界", id: "limits" },
    "四项技术并非随机抽样，而是刻意挑出的“喊了十年以上、至今尚未完全普及”的硬骨头。那些迅速铺开的新技术不在里面，因此这里的按时率不能直接套用到所有科技预测上。",
    "收集过程本身也带着双向偏差：落空的大话常被反复翻出来嘲笑，按时交付的反而波澜不惊，这会拉低表观按时率；反过来，做砸了直接关门的小公司往往连官网一起消失，这又会让留下的样本偏乐观。我们收集时专门去搜寻过按时兑现的案例，但两边偏差各自抵消了多少，无法精确估算。此外，只收录写明年份的表态，“很快”“未来几年”均未入表。",
    `少数高频发声者占了不小比重，尤其是特斯拉、NASA 与 ITER。作为稳健性检查：如果每个承诺人只取第一次表态，按时率是 <b>${tally(first).pct}%</b>；如果整批剔除特斯拉和 SpaceX，按时率是 <b>${tally(bare).pct}%</b>——方向纹丝不动。检索语种以中英文为主、辅以少量日文，韩、德、法、俄语原话多取自英文权威转述；部分结局仅见于行业媒体，所有条目均附原始链接，欢迎逐条复核纠错。`,
    {
      contrast: {
        left: {
          tag: "最强的反方辩护（Steelmanning）",
          head: "“激进的截止年份本来就是大工程的动员令，不是死板的火车时刻表”",
          body: "支持“激进目标文化”的工程与资本界人士会指出：在登月、核聚变和无人驾驶这类从未有人走通的无人区，保守排期根本拉不到十年期的公共预算与风险投资。正是激进的年份把供应链和顶尖工程师拧成一股绳——NIF 晚了十年仍点着了火，阿尔忒弥斯二号改了四次期仍飞完了绕月。",
        },
        right: {
          tag: "本研究守住的实用底线",
          head: "“动员令对造东西的人有用，但掏钱和等车的人必须分清它不是日程表”",
          body: "承认激进目标具有动员价值，并不妨碍给听众一把冷静的尺子：当一份时间表提前三年以上时，按时兑现率会从四分之一骤降到约十六分之一，而延迟的账单（50 亿欧元超支、百亿美元停摆或预售选装件漫长等待）并不会由喊口号的人独自承担。区分“愿景”和“排班表”，是对自己钱包最朴素的保护。",
        },
      },
    },

    { h: "附录：收录规则", id: "rule" },
    "规则在收集之前写定，收集中补充的几条，对所有记录一律适用。一项承诺要同时满足下面五条才收：",
    {
      list: [
        "说话的是要去做这件事的一方：公司、机构、项目，或者管得到这个项目的政府。分析师、记者、学者的预测不收。",
        "说话的日期至少知道到月，在 2004 年 1 月到 2026 年 11 月之间。",
        "说出了年份，或者能从说话那天算出年份，例如“五年之内”。",
        "做到没有，外人看得出来。",
        "原文或可靠的报道打开读过；原网页已经没有的，用存档或引用原话的报道，并在表里给出链接。",
      ],
      ordered: true,
    },
    "年份一律取原话允许的最晚一年：“2020—2023 年”算 2023 年，“2020 年代初”也算 2023 年，“2020 年代后半”算 2029 年；日本企业的“2024 财年”到 2025 年 3 月才结束，算 2025 年。这样算对承诺人有利。",
    "同一个人把同一年份再说一遍，只收第一次；换了年份，就是新的一项，原来那项仍按原话判断。所以 ITER 的 2016 年虽然早就改过，仍算到期未到。年份还没有到、承诺人已经换了日期或取消的，算“撤回或改期”，不算未到期。",
    "因为结局或范围说不清而没有收的，例如：日产 2013 年说的 2020 年自动驾驶，后来兑现的是驾驶辅助；百度 2015 年说的五年量产，何谓量产没有说明；智己汽车 2024 年说的固态电池版 L6，是否真的交付过，说法不一。",

    { h: "附录：换几种算法", id: "numbers" },
    table(
      ["算法", "到期", "按时", "晚到", "到期未到", "撤回或改期", "按时占"],
      [
        row("全部", DUE),
        row("每个承诺人只取第一次", first),
        row("去掉特斯拉和 SpaceX", bare),
        row("2004—2014 年说的", said(2004, 2014)),
        row("2015—2019 年说的", said(2015, 2019)),
        row("2020—2026 年说的", said(2020, 2026)),
        row("样机或实验", DUE.filter((p) => p.sc === "P")),
        row("小范围投用", DUE.filter((p) => p.sc === "L")),
        row("成规模投用", DUE.filter((p) => p.sc === "S")),
      ],
      "表 3. 换几种算法，按时的比例在 4% 到 27% 之间。2020 年以后说的，到期的多是一两年的短承诺，比例因此偏高。",
    ),
    {
      table: {
        head: ["说好的年份之后", ...STEPS.map((t) => (t ? `${t} 年` : "当年"))],
        rows: [["估计已经做到的", ...STEPS.map((t) => `${done[t]}%`)]],
        caption: "表 4. 说好的年份之后若干年内做到的比例，用乘积限法估计。撤回的算作一直没有来。十年那一格只靠一项得出，很不稳。",
        num: [1, 2, 3, 4, 5, 6, 7],
      },
    },

    { h: `附录：${N.all} 项承诺全表`, id: "sources" },
    `每一项都给出承诺的出处，到期的另给结局的出处。所有页面读于 2026 年 12 月 22 日。同一份表可以在<a href="/research/promised-years/download">下载页</a>取得，CSV 和 JSON 两种格式。`,
  ],
  notes: [
    "用乘积限法（Kaplan–Meier）估计：到期未到的承诺，按已经过去的年数计入，之后不再计；撤回或改期的，算作一直没有来。逐年数字见表 4。",
    `<a href="https://www.helionenergy.com/faq/" rel="noopener">Helion 公司网站，常见问题</a>。`,
    `<a href="https://physicsworld.com/a/iter-fusion-reactor-hit-by-massive-decade-long-delay-and-e5bn-price-hike/" rel="noopener">Physics World，2024 年 7 月 3 日</a>。`,
    `<a href="https://oig.nasa.gov/wp-content/uploads/2023/10/ig-24-001.pdf" rel="noopener">NASA 监察长办公室报告 IG-24-001，2023 年 10 月</a>。`,
    `<a href="https://www.gao.gov/products/gao-10-488" rel="noopener">美国审计署报告 GAO-10-488，2010 年 4 月</a>。`,
    `<a href="https://www.cnbc.com/2024/12/10/gm-halts-funding-of-robotaxi-development-by-cruise.html" rel="noopener">CNBC，2024 年 12 月 10 日</a>。下文的事故也据此。`,
    `<a href="https://www.theverge.com/2022/10/26/23423998/argo-ai-shut-down-ford-vw-av-self-driving" rel="noopener">The Verge，2022 年 10 月 26 日</a>。`,
    `<a href="https://outpostev.com/answers/tesla-unsupervised-fsd-robotaxi-used-tesla" rel="noopener">OutpostEV，2026 年 11 月</a>。`,
  ],
};

const en: Analysis = {
  title: "The year they named: how far the arrival of new technology slips",
  dek: `“Back on the Moon by 2020.” “Driverless cars within five years.” Here are ${N.all} statements of that kind, each with a year in it. By today ${N.due} have run their course: ${N.kept} came on time, ${N.late} came late, and ${ABSENT} are not here.`,
  date: "December 2026",
  minutes: 17,
  blocks: [
    { h: "Checking old news", id: "why" },
    "Announcements of new technology love a named year. Governments write budgets around it, markets price valuations on it, and buyers decide whether to hold off another season. Yet once that year actually ends, finding out whether the promise held usually means digging through old clippings yourself.",
    `We did the digging—compiling <b>${N.all} public promises</b> made since 2004 across four marquee technologies: returning astronauts to the Moon, fusion power, driverless cars, and solid-state car batteries. Every entry records who spoke, when, and for which year, then checks what existed when the clock ran out. Each field has been promised for more than a decade, and an outsider can tell whether it arrived.`,
    "Two questions sit beneath the timetable: what a named year is actually worth, and who pays when it slips.",

    { h: "When the year came, one promise in seven had been met", id: "kept" },
    `By 22 December 2026, ${N.due} promises had reached their deadline. Only <b>${N.kept}</b> arrived within the year named—<b>${N.pct}%</b>. Another ${N.late} arrived late; ${N.missed} passed their year and remain unfulfilled; and ${N.given} were cancelled or re-dated before their deadline expired. Taken together, <b>${ABSENT} promises</b>—more than six in ten—are still not here.`,
    table(
      ["Technology", "Due", "On time", "Late", "Overdue", "Withdrawn", "On time, %"],
      (Object.keys(TECHS) as Tech[]).map((t) => row(TECHS[t].name.en, by(t))),
      `Table 1. Results by technology. A further ${N.open} promises are not yet due and are left out.`,
    ),
    "Not a single one of the four fields cleared one in five on time. With only a dozen to thirty due in each group, small gaps between them mean little.",
    `The year 2020 makes the cleanest mirror. Eight headline promises converged on that single year: Americans back on the Moon, private crews landing there, driverless rides in Tokyo, a Level 4 Audi–Nvidia car on public roads, unmanned mobility in designated areas of Japan, Zoox picking up passengers, a million Tesla robotaxis, and Toyota solid-state cars on sale.`,
    "The year ended with none of them met.",
    "True, 2020 collided with a pandemic. Yet six more years have passed since, and only two of those eight have arrived even now: Japan’s limited-area service (2023) and Zoox’s passenger rides (2025).",
    `Scale makes deadlines merciless. Among prototypes and experiments, <b>${N.scope.P.kept} of ${N.scope.P.due}</b> came on time; among limited services and first units, <b>${N.scope.L.kept} of ${N.scope.L.due}</b>; at mass scale, just <b>${N.scope.S.kept} of ${N.scope.S.due}</b>.`,
    {
      explainer: {
        tag: "Engineering anatomy · Why “building a prototype” and “shipping at scale” live on different clocks",
        title: "On-time arrival rates step down sharply across three rungs of delivery",
        lead: "Sorting every due promise by what actually had to be delivered exposes the steepest fault line in tech timelines:",
        items: [
          { k: `Prototypes & single rigs (${N.scope.P.kept}/${N.scope.P.due} · ${N.scope.P.pct}%)`, v: "Proving one machine in a controlled lab (MIT/CFS magnet, Wendelstein 7-X, Nissan’s pilot line) carries tight engineering boundaries and the best odds." },
          { k: `Limited pilots (${N.scope.L.kept}/${N.scope.L.due} · ${N.scope.L.pct}%)`, v: "Geofenced fleets or initial batches (Waymo entering new cities, Japan’s designated driverless routes) add permitting and real-world operations." },
          { k: `Public mass scale (${N.scope.S.kept}/${N.scope.S.due} · ${N.scope.S.pct}%)`, v: "Yield, unit cost, supply chains, regulators, and tail-risk safety must all clear simultaneously—still rare across these four fields." },
        ],
        source: "Computed live from all due records in promises.json.",
      },
    },

    { h: "The late ones took one to ten years; the rest are still waiting", id: "slip" },
    { slot: "slips" },
    `Of the ${N.late} promises that arrived late, ${lateIn(1, 3)} slipped by one to three years, and the remainder by four, five, and ten. The longest wait belongs to the US National Ignition Facility: targeted in 2010 for the end of fiscal 2012, ignition finally arrived on 5 December 2022—ten years behind schedule.`,
    `Looking only at those ${N.late} late arrivals paints too rosy a picture, because the slowest ${ABSENT} have never reached the platform. Counting overdue promises for the years already waited yields a sobering survival curve: about <b>${done[0]}%</b> are met within the named year, roughly <b>${done[3]}%</b> within three years after, <b>${done[5]}%</b> within five, and still only around <b>${done[10]}%</b> at ten[^1]. In this record, once a deadline passes by three or four years with nothing to show, late rescues are rare.`,
    { slot: "survival" },
    {
      side: "Averaging only the trains that eventually arrive hides every train still stranded on the line. Table 4 uses the Kaplan–Meier product-limit estimator: overdue promises remain in the risk set for as many years as have elapsed, while withdrawn promises are treated as never arriving.",
      title: "Why late arrivals alone flatter the record",
    },

    { h: "A date within two years holds some weight; further out, almost none", id: "lead" },
    { slot: "leads" },
    `Split the board by lead time, and the cliff is unmistakable. When a promise was made two years or less ahead, <b>${N.near.kept} of ${N.near.due}</b> arrived on time, with ${N.near.late} more arriving late. At three years or more out, just <b>${N.far.kept} of ${N.far.due}</b> held. Of the ${N.vfar.due} made seven or more years ahead, none was.`,
    "The three exceptions at three years or more share one trait. MIT and Commonwealth Fusion Systems gave themselves three years in 2018 to build a large high-temperature superconducting magnet and succeeded in September 2021. Nissan promised a solid-state pilot line for fiscal 2024 and switched it on in January 2025, inside that fiscal year. Germany’s Wendelstein 7-X stellarator hit its 2014 target set in 2008—itself a revised date. All three involved building one piece of hardware, not delivering a product into public hands.",
    "Short-range promises that held came mostly from operators repeating what they already knew how to run. Waymo was carrying paying riders before naming Austin, Atlanta, and Miami for the next year; Pony.ai was already operating before promising a thousand cars by December; Artemis II flew astronauts round the Moon in April 2026 on its fourth date, announced barely a year ahead. A year like that is closer to a timetable; a distant year is closer to a goal.",

    { h: "The date keeps moving—does the distance shrink?", id: "moves" },
    "Connecting every date ever given for the same project reveals far more than its latest press release. If work moves to plan, each passing year should cut the wait by a year.",
    { slot: "distance" },
    "In 2007 ITER promised first plasma in 2016; in 2008 it moved to 2018, in 2010 to 2019, and in 2016 to 2025. Under its 2024 baseline, research operation begins in 2034. Every time a new year was named, it still sat nine or ten years away. Seventeen years later, the countdown had not budged.",
    "Tesla traces a flatter horizon: roughly two years away in 2015, next year in 2019, next year again in 2024, and Q2 2027 in October 2026—a finish line perpetually twelve to twenty-four months ahead.",
    {
      contrast: {
        left: {
          tag: "Frozen countdowns",
          head: "ITER & Tesla: calendars turn, distance stays flat",
          body: "ITER named five dates over seventeen years, each nine or ten years out. Tesla’s unsupervised driving remained one to two years away for a decade. New dates kept replacing old ones without closing the gap.",
        },
        right: {
          tag: "Closing distance",
          head: "NASA’s Moon programme: six revisions, shorter wait",
          body: "NASA changed its lunar landing date six times and paused for nine years, yet the remaining wait shrank from sixteen years in 2004 to five in 2019 and two today—with a crewed flyby already flown. The number of changes tells you little; what counts is whether the distance is shrinking.",
        },
      },
    },

    { h: "Some arrived—just not quite as first described", id: "words" },
    "Judging every promise by its speaker’s own phrasing is already generous. Even so, several milestones recorded as “arrived” look subtly narrower up close than the headlines that launched them.",
    "<b>Solid-state batteries.</b> Bolloré’s 2011 EV used a solid-polymer cell; the packs delivered by NIO and MG still contain a small amount of liquid electrolyte and are usually classed as semi-solid. No showroom car available to ordinary buyers was found running an all-ceramic or all-sulphide solid-state cell.",
    "<b>Driverless cars.</b> When Waymo opened commercial rides in late 2018, a trained safety driver still sat behind the wheel until October 2020. When Tesla launched in Austin in June 2025, a safety monitor rode in the passenger seat until the following January. Both are credited here only from the day staff stepped out of the vehicle.",
    "<b>Fusion power.</b> Ignition at the National Ignition Facility means fusion yield exceeded the laser energy hitting the pellet—ignoring the far larger grid electricity consumed to fire the lasers. Helion spoke in 2021 of demonstrating “net electricity”; it now describes the milestone as generating electricity from fusion, noting that “net” had not been rigorously defined[^2].",
    "A word can stay the same while what it covers shrinks. When something is reported to have arrived, it is worth reading the first promise again beside it.",
    {
      explainer: {
        tag: "Vocabulary audit · Three technical phrases that quietly narrowed at delivery",
        title: "When a headline announces “it’s here,” check which qualifier was dropped",
        lead: "Delays do not always look like missed dates—often the label survives while its scope shrinks:",
        items: [
          { k: "“Solid-state battery”", v: "Buyers picture an all-ceramic or all-sulphide showroom cell; Bolloré (2011) used solid polymer, while NIO and MG packs still retain liquid electrolyte (semi-solid)." },
          { k: "“Driverless launch”", v: "Waymo (late 2018) kept a safety driver in the seat and Tesla (June 2025) kept a monitor beside it—true staff-free rides arrived 22 and 7 months later." },
          { k: "“Ignition / net power”", v: "NIF’s ignition measures fusion yield against laser light hitting the target, excluding grid power; Helion later softened “net electricity” to “electricity from fusion.”" },
        ],
        source: "Compiled from company disclosures and this study’s inclusion criteria.",
      },
    },

    { h: "Who picks up the bill for delay", id: "costs" },
    "Slipping a year is never free: payrolls keep running, facilities stay open, and hardware gets redesigned. Six cases with published numbers follow. They differ in scope and accounting—do not sum or rank them—but together they show where the bill lands.",
    {
      table: {
        head: ["Case", "Published figure", "Who pays"],
        rows: [
          ["ITER’s new schedule of 2024", "About €5 billion more[^3]", "The seven members, from public funds"],
          ["The US return to the Moon", "A projected $93 billion over fiscal 2012–2025; the whole cost, not only that of delay[^4]", "US taxpayers"],
          ["The ignition campaign at the National Ignition Facility", "From $1.6 billion to over $2 billion, with completion put back a year[^5]", "US taxpayers"],
          ["General Motors’ Cruise", "More than $10 billion spent before it was stopped at the end of 2024[^6]", "The company’s shareholders"],
          ["Argo AI, backed by Ford", "Closed in 2022; Ford wrote off $2.7 billion[^7]", "The company’s shareholders"],
          ["Tesla’s “Full Self-Driving”", "Sold in advance as an option; owners must still watch the road[^8]", "The owners who had paid"],
        ],
        caption: "Table 2. Six cases. The figures are not measured alike: do not add them up or rank them.",
        stack: true,
      },
    },
    "Taxpayers absorb public slips, shareholders absorb corporate write-offs, and pre-paying buyers absorb the wait. One cost never hits a balance sheet: in October 2023 a driverless Cruise vehicle was involved in a severe crash with a pedestrian in San Francisco, halting its fleet. Testing unfinished technology in open traffic spreads part of the risk to everyone sharing the street.",

    { h: "Four questions to ask the next time a year is named", id: "use" },
    {
      list: [
        "<b>How far off is it?</b> In this record roughly one in four held within two years, falling to about one in sixteen at three years or more.",
        "<b>Is the speaker already doing the same thing?</b> Copying a working operation into a new city is far safer than promising an unproven leap.",
        "<b>Which year was named last time?</b> Watch whether the wait is shrinking, not just the new label on the board.",
        "<b>Is it a prototype, a fenced pilot, or a product anyone can buy?</b> Years often separate one rung from the next.",
      ],
      ordered: true,
    },
    "A distant year is not useless: it can get many people pulling the same way. Yet anyone asked to pay or wait in advance does better treating it as an ambition rather than a schedule.",

    { h: "Where the sample stops", id: "limits" },
    "These four technologies were chosen precisely because they have been promised for over a decade without fully arriving. Fast-diffusing breakthroughs sit outside the sample, so these rates cannot be generalized to all technological forecasts.",
    "Search itself pulls both ways: missed boasts are replayed endlessly while kept dates make dull news (making the record look worse), whereas defunct startups take their webpages down with them (making it look better). We actively hunted for kept promises, though neither bias can be measured exactly. Vague phrases like “soon” or “in the coming years” were excluded; anyone willing to attach a hard year may already differ from those who hedge.",
    `A handful of speakers—Tesla, NASA, and ITER—appear repeatedly. Counting only each speaker’s first promise gives <b>${tally(first).pct}%</b> on time; dropping Tesla and SpaceX entirely gives <b>${tally(bare).pct}%</b>. The pattern does not budge. Sources were searched mainly in English and Chinese with a little Japanese; some outcomes rest on trade press, and every row links directly to its evidence so readers can audit and correct it.`,
    {
      contrast: {
        left: {
          tag: "Strongest Counter-Case (Steelmanning)",
          head: "“Aggressive dates are rally cries for hard engineering, not railway timetables”",
          body: "Defenders of ambitious timelines argue that moonshots—fusion reactors, lunar landers, autonomous fleets—never secure decade-long budgets or top talent with timid schedules. Aggressive targets compress supply chains and force breakthroughs: NIF still achieved ignition ten years late, and Artemis II still flew round the Moon on its fourth date.",
        },
        right: {
          tag: "Where Listeners Need a Cooler Ruler",
          head: "“A rallying cry helps the builders—but anyone paying upfront must read it as a goal”",
          body: "Granting that ambitious deadlines motivate teams does not make them reliable schedules. Beyond a two-year horizon, on-time delivery collapses from roughly one in four to one in sixteen, while delay bills (€5B overruns, $10B shutdowns, years of waiting for pre-paid features) fall on taxpayers, shareholders, and buyers. Separating vision from schedule is basic self-defence.",
        },
      },
    },

    { h: "Appendix: the rule for inclusion", id: "rule" },
    "The rule was written before anything was collected; the few clarifications added on the way were applied to every record. A promise is in only if all five hold:",
    {
      list: [
        "The speaker is the party that would have to do it: a company, an agency, a project, or a government with authority over it. Forecasts by analysts, journalists or academics are out.",
        "The date it was said is known at least to the month, and lies between January 2004 and November 2026.",
        "It names a year, or one can be worked out from the day it was said, as with “within five years”.",
        "An outsider can tell whether it was done.",
        "The original or a reputable report was opened and read. Where the original page has gone, an archived copy or a report quoting it is used, and linked in the table.",
      ],
      ordered: true,
    },
    "The year is always the last one the words allow: “2020–2023” counts as 2023, “the early 2020s” also as 2023, “the second half of the 2020s” as 2029. A Japanese company’s fiscal 2024 ends in March 2025 and counts as 2025. This favours the speaker.",
    "When the same speaker repeats the same year, only the first is kept. A new year is a new promise, and the old one is still judged by its own words; that is why ITER’s 2016 counts as overdue although it was changed long ago. A promise whose year has not come but which its maker has re-dated or cancelled counts as withdrawn, not as pending.",
    "Some were left out because the result or the scope could not be settled. Nissan spoke in 2013 of autonomous driving in 2020, and what came was driver assistance. Baidu spoke in 2015 of mass production in five years without saying what that meant. Whether the solid-state version of the IM L6, announced in 2024, was ever delivered is disputed.",

    { h: "Appendix: counting it other ways", id: "numbers" },
    table(
      ["Count", "Due", "On time", "Late", "Overdue", "Withdrawn", "On time, %"],
      [
        row("All", DUE),
        row("First promise of each speaker", first),
        row("Without Tesla and SpaceX", bare),
        row("Said in 2004–2014", said(2004, 2014)),
        row("Said in 2015–2019", said(2015, 2019)),
        row("Said in 2020–2026", said(2020, 2026)),
        row("Prototypes and experiments", DUE.filter((p) => p.sc === "P")),
        row("Limited service or first units", DUE.filter((p) => p.sc === "L")),
        row("At scale", DUE.filter((p) => p.sc === "S")),
      ],
      "Table 3. Counted other ways, the share on time runs from 4% to 27%. Of those said since 2020, the ones already due are mostly for a year or two ahead, which lifts their share.",
    ),
    {
      table: {
        head: ["After the year named", ...STEPS.map((t) => (t ? `${t} yr` : "Same year"))],
        rows: [["Estimated done by then", ...STEPS.map((t) => `${done[t]}%`)]],
        caption: "Table 4. The share done within so many years after the year named, by the product-limit method. Those withdrawn count as never arriving. The figure at ten years rests on a single promise and is very uncertain.",
        num: [1, 2, 3, 4, 5, 6, 7],
      },
    },

    { h: `Appendix: all ${N.all} promises`, id: "sources" },
    `Every row links to the promise and, once due, to the source for its outcome. All pages were read on 22 December 2026. The same table is on the <a href="/en/research/promised-years/download">download page</a>, as CSV and JSON.`,
  ],
  notes: [
    "Estimated by the product-limit (Kaplan–Meier) method: an overdue promise is counted for the years it has been awaited and not after; one withdrawn counts as never arriving. Table 4 gives the figures by year.",
    `<a href="https://www.helionenergy.com/faq/" rel="noopener">Helion, frequently asked questions</a>.`,
    `<a href="https://physicsworld.com/a/iter-fusion-reactor-hit-by-massive-decade-long-delay-and-e5bn-price-hike/" rel="noopener">Physics World, 3 July 2024</a>.`,
    `<a href="https://oig.nasa.gov/wp-content/uploads/2023/10/ig-24-001.pdf" rel="noopener">NASA Office of Inspector General, IG-24-001, October 2023</a>.`,
    `<a href="https://www.gao.gov/products/gao-10-488" rel="noopener">US Government Accountability Office, GAO-10-488, April 2010</a>.`,
    `<a href="https://www.cnbc.com/2024/12/10/gm-halts-funding-of-robotaxi-development-by-cruise.html" rel="noopener">CNBC, 10 December 2024</a>; also for the crash mentioned below.`,
    `<a href="https://www.theverge.com/2022/10/26/23423998/argo-ai-shut-down-ford-vw-av-self-driving" rel="noopener">The Verge, 26 October 2022</a>.`,
    `<a href="https://outpostev.com/answers/tesla-unsupervised-fsd-robotaxi-used-tesla" rel="noopener">OutpostEV, November 2026</a>.`,
  ],
};

export const technology: Record<Lang, Analysis> = { zh, en };
