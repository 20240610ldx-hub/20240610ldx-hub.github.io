/**
 * The report of the "promised years" study. Every count is taken from the records themselves
 * (forms/board.ts), so the text cannot drift from the table; the estimates in the appendix are
 * worked out here from the same records.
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
  minutes: 14,
  blocks: [
    { h: "问题", id: "why" },
    "新技术的消息里常带着一个年份。政府照着它排预算，投资人照着它估价，买车的人照着它决定等不等。那一年过完以后，话兑现了没有，往往要自己去翻旧闻才知道。",
    `这项研究做的就是翻旧闻：收集 2004 年以来关于四种技术的 ${N.all} 项公开承诺，记下谁、哪天、说的是哪一年，再看那一年过完时发生了什么。四种技术是重返月球、核聚变、无人驾驶汽车和固态电池汽车。它们都已经说了十年以上，到没到，外人也看得出来。`,
    "想弄清两件事：离真正用上还有多远，说出来的年份能当几分真；日期往后推的时候，代价落在谁头上。",

    { h: "按时的有多少", id: "kept" },
    `到期的 ${N.due} 项承诺里，${N.kept} 项在说好的年份之内做到，占 ${N.pct}%；${N.late} 项后来做到了；${N.missed} 项年份已过，还没有做到；${N.given} 项由承诺人取消，或者没到期就换了年份。把后两类加在一起，有 ${ABSENT} 项到今天没有来，占六成多。`,
    table(
      ["技术", "到期", "按时", "晚到", "到期未到", "撤回或改期", "按时占"],
      (Object.keys(TECHS) as Tech[]).map((t) => row(TECHS[t].name.zh, by(t))),
      `表 1. 四种技术各自的结局。另有 ${N.open} 项还没有到期，不在表里。`,
    ),
    "四种技术里，按时的都不到五分之一。每一种到期的只有十几到三十项，谁高谁低不必当真。",
    `2020 年是最整齐的一个例子。${N.y2020.due} 项承诺落在这一年：美国人重返月球，商业公司送人登月，东京街头坐得到无人车，英伟达和奥迪的四级自动驾驶汽车上路，日本在限定地区开通无人移动服务，Zoox 的无人车接客，特斯拉有一百万辆自动出租车，丰田的固态电池车上市。这一年过完，一项也没有做到。那年有疫情，但到今天又过了六年，后来做到的也只有两项：日本在 2023 年，Zoox 在 2025 年。`,
    `事情越大越难。样机和实验 ${N.scope.P.due} 项里 ${N.scope.P.kept} 项按时，小范围投用 ${N.scope.L.due} 项里 ${N.scope.L.kept} 项，成规模投用 ${N.scope.S.due} 项里 ${N.scope.S.kept} 项。`,

    { h: "晚了多少", id: "slip" },
    { slot: "slips" },
    `晚到的 ${N.late} 项里，晚一到三年的有 ${lateIn(1, 3)} 项，其余晚四年、五年和十年。最久的是美国的国家点火装置：2010 年说 2012 财年末之前实现聚变点火，2022 年 12 月 5 日做到，晚了十年。`,
    `只看晚到的这 ${N.late} 项，会把事情看得太好，因为最慢的那些还没有到，也就没有算进来。把到期未到的也按已经等了多久算上，得到的估计是：说好的那一年之内做到的约 ${done[0]}%，再过三年约 ${done[3]}%，再过五年约 ${done[5]}%，到第十年也只有 ${done[10]}% 左右[^1]。换句话说，在这份样本里，年份过去三四年还没有来的，后来才来的很少。`,

    { h: "说得越远，越不准", id: "lead" },
    { slot: "leads" },
    `从说话那年到所说的年份，隔两年以内的有 ${N.near.due} 项到期，${N.near.kept} 项按时，另有 ${N.near.late} 项晚到；隔三年以上的有 ${N.far.due} 项，按时的只有 ${N.far.kept} 项；隔七年以上的 ${N.vfar.due} 项，一项也没有。`,
    "隔了三年以上还按时的那三项，值得单独看。麻省理工学院和 CFS 在 2018 年说三年之内做出大型高温超导磁体，2021 年 9 月试验成功。日产在 2021 年说 2024 财年建成固态电池试制线，2025 年 1 月投入运行，还在那个财年之内。德国的仿星器 W7-X 在 2008 年说 2014 年建成，也做到了，不过那已经是改过的工期。三件都是造出一台东西，不是让很多人用上。",
    "两年以内按时的，多半是已经在做同一件事的人说的。Waymo 在几座城市载客以后，说明年开进奥斯汀、亚特兰大和迈阿密；小马智行已经在载客，说年底车队到一千辆；阿尔忒弥斯二号在 2026 年 4 月载人绕月，那是它的第四个日期，说的时候只差一年多。这样的年份更像日程，隔得远的年份更像目标。",

    { h: "改了日期，近了没有", id: "moves" },
    "把同一件事前后说过的年份连起来看，更能看出离它还有多远。要是一切照计划走，每过一年就该近一年。",
    { slot: "distance" },
    "ITER 在 2007 年说第一束等离子体是 2016 年，2008 年改说 2018 年，2010 年改说 2019 年，2016 年改说 2025 年；2024 年的新工期把开始科研运行排在 2034 年。说的时候，每次都还差九年或十年。十七年过去，离开机的年数没有少。",
    "特斯拉是另一种情形。2015 年说大约两年，2019 年说第二年，2024 年说次年，2026 年 10 月说 2027 年第二季度，距离一直在一两年上下。",
    "也有真的在变近的。NASA 的登月日期改过六次，中间还停过九年，可是距离从 2004 年的十六年，缩到 2019 年的五年，再到今天的两年，其间载人绕月已经完成。所以，改过几次期并不说明问题，要看距离是不是在变短。",

    { h: "到了的，是不是当初说的那个", id: "words" },
    "本研究按承诺人自己的说法判断做到没有，对他们已经算宽。有几项到是到了，和一般人听到那句话时想的却不完全一样。",
    {
      list: [
        "<b>固态电池。</b>博洛雷 2011 年装车的是固态聚合物电池；蔚来和名爵交付的，电芯里仍有少量液体，通常叫半固态。把电解质全部换成陶瓷或硫化物的全固态电池，到今天没有查到装在哪一款顾客买得到的车里。",
        "<b>无人车。</b>Waymo 2018 年底开业时，车上仍坐着受过训练的司机，到 2020 年 10 月才撤下；特斯拉 2025 年 6 月在奥斯汀开业时，副驾上坐着安全员，次年 1 月才撤下。这两项都按车里没有人的那天算。",
        "<b>聚变。</b>国家点火装置的点火，是说聚变放出的能量超过照在靶上的激光，没有算激光器自己耗掉的电。Helion 在 2021 年说演示“净发电”，现在把目标改称“演示用聚变发电”，并说“净”字当初没有定义清楚[^2]。",
      ],
    },
    "同一个词，范围会悄悄变小。读到“到了”的消息，值得对照当初那句话再看一遍。",

    { h: "推迟的代价谁来付", id: "costs" },
    "推迟本身就要花钱：队伍要养，场地要付，设计要重来。下面是有公开数字的几个例子。它们是挑出来的，规模各不相同，不能拿来算平均，只能看出付账的是哪几种人。",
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
    "公共项目由纳税人付，公司的项目由股东付，先收钱后交货的由买家付。还有一种代价不在账上：2023 年 10 月，Cruise 的无人车在旧金山卷入一起涉及行人的严重事故，公司随后停运。在路上试一项还没有做好的技术，路上的人也担了一份风险。",

    { h: "听到一个年份时，可以问的四件事", id: "use" },
    {
      list: [
        `<b>离现在几年？</b>在这份样本里，两年以内的大约四项有一项按时，三年以上的大约十六项有一项。`,
        "<b>说话的人是不是已经在做同一件事？</b>把做过的事换个地方再做一次，日期通常靠得住些。",
        "<b>上一次说的是哪一年？</b>看距离有没有变短，不要只看新日期。",
        "<b>说的是样机，是一小片地方，还是人人买得到？</b>这三样中间常常隔着好几年。",
      ],
      ordered: true,
    },
    "远的年份并非没有用，它能让很多人朝一处使劲。只是要先付钱、先等着的人，最好把它当作目标，不要当作日程。",

    { h: "局限", id: "limits" },
    {
      list: [
        "<b>技术是挑出来的。</b>四种都是说了十年以上、还没有完全到来的技术。很快就普及的技术不在里面，所以这里的比例不能推到所有新技术上。",
        "<b>承诺是找来的，不是抽样抽来的。</b>落空的大话常被人反复提起，按时的反而没有新闻，这会让结果显得更差；做不下去就关门的小公司，网页一起消失，这会让结果显得更好。收集时专门去找过按时的例子，两边各偏了多少，说不准。",
        "<b>只收写明年份的话。</b>“很快”“未来几年”都没有收。肯说年份的人，本来就和不肯说的不一样。",
        "<b>同一个承诺人会出现几次。</b>特斯拉、NASA 和 ITER 的次数最多。每个承诺人只取第一次，按时的比例是 " + `${tally(first).pct}%；去掉特斯拉和 SpaceX，是 ${tally(bare).pct}%。结论的方向不变。`,
        "<b>材料以英文和中文为主，</b>另有少量日文。韩文、德文、法文和俄文的原话多半是从英文报道里读到的。",
        "<b>有的结局只有行业媒体可查。</b>表里每一项都附了链接，可以逐条复核；发现错误，欢迎指出。",
      ],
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
  minutes: 15,
  blocks: [
    { h: "The question", id: "why" },
    "News of a technology often carries a year. Governments budget by it, investors price by it, and people who need a car decide by it whether to wait. Whether the year was kept is something you usually have to look up in old news yourself.",
    `This study looked it up. It gathers ${N.all} public promises made since 2004 about four technologies, notes who said what on which day and for which year, and checks what had happened when that year was over. The four are a return to the Moon, fusion power, driverless cars and solid-state batteries for cars. Each has been promised for more than ten years, and an outsider can tell whether it has arrived.`,
    "Two things are at issue: how far these technologies are from real use, and so what a named year is worth; and who bears the cost when the year moves.",

    { h: "How many came on time", id: "kept" },
    `Of the ${N.due} promises that have run their course, ${N.kept} were met within the year named, or ${N.pct}%. Another ${N.late} were met later. ${N.missed} are past their year and still not done, and ${N.given} were cancelled by their makers or given a new year before the old one was up. The last two groups together make ${ABSENT} that are not here today, more than six in ten.`,
    table(
      ["Technology", "Due", "On time", "Late", "Overdue", "Withdrawn", "On time, %"],
      (Object.keys(TECHS) as Tech[]).map((t) => row(TECHS[t].name.en, by(t))),
      `Table 1. Results by technology. A further ${N.open} promises are not yet due and are left out.`,
    ),
    "In none of the four did as many as one in five come on time. With only a dozen to thirty due in each, the differences between them mean little.",
    `The year 2020 makes the neatest example. Eight promises fell due in it: Americans back on the Moon; a company landing paying crews there; driverless cars to ride in Tokyo; a Level 4 car from Nvidia and Audi; unmanned transport in selected areas of Japan; Zoox’s driverless cars picking up passengers; a million Tesla robotaxis; Toyota cars with solid-state batteries. The year ended with none of them met. It was the year of the pandemic, but six more have passed since, and only two of the eight have come: Japan’s in 2023 and Zoox’s in 2025.`,
    `The bigger the thing, the harder it was. Of prototypes and experiments, ${N.scope.P.kept} of ${N.scope.P.due} came on time; of limited services and first units, ${N.scope.L.kept} of ${N.scope.L.due}; of arrivals at scale, ${N.scope.S.kept} of ${N.scope.S.due}.`,

    { h: "How late they were", id: "slip" },
    { slot: "slips" },
    `Of the ${N.late} that came late, ${lateIn(1, 3)} took one to three years more, and the rest four, five and ten. The longest was the US National Ignition Facility: in 2010 ignition was planned by the end of fiscal 2012, and it came on 5 December 2022, ten years late.`,
    `Those ${N.late} alone give too kind a picture, because the slowest have not arrived and so are not among them. If the overdue ones are counted for as long as they have been awaited, the estimate is this: about ${done[0]}% are done within the year named, about ${done[3]}% within three years after it, about ${done[5]}% within five, and only some ${done[10]}% within ten[^1]. In this sample, in other words, few of the promises still unmet three or four years past their date were met afterwards.`,

    { h: "The further off, the less it holds", id: "lead" },
    { slot: "leads" },
    `Where no more than two years lay between the saying and the year, ${N.near.due} promises have come due; ${N.near.kept} were on time and ${N.near.late} more came late. Where three years or more lay between, ${N.far.due} have come due and ${N.far.kept} were on time. Of the ${N.vfar.due} made seven or more years ahead, none was.`,
    "The three that held over three years or more deserve a look. In 2018 MIT and Commonwealth Fusion Systems gave themselves three years for a large high-temperature superconducting magnet, and it worked in September 2021. In 2021 Nissan said its pilot line for solid-state batteries would be ready in fiscal 2024; it was running in January 2025, still inside that fiscal year. In 2008 the German stellarator Wendelstein 7-X was to be complete by 2014, and was, though that date was already a revised one. All three are a matter of building one thing, not of putting it in many hands.",
    "Most of those kept within two years were made by people already doing the same thing. Waymo was carrying passengers in several cities when it named Austin, Atlanta and Miami for the following year. Pony.ai was already running a service when it said a thousand cars by December. Artemis II took a crew round the Moon in April 2026 on the fourth date it was given, named little more than a year ahead. A year like that is closer to a timetable; a distant year is closer to a goal.",

    { h: "Did a new date bring it nearer?", id: "moves" },
    "Joining up the years given to one thing shows better how far off it is. If all went to plan, every year that passed would bring it a year nearer.",
    { slot: "distance" },
    "In 2007 ITER put its first plasma in 2016; in 2008 it said 2018, in 2010 it said 2019, and in 2016 it said 2025. The new schedule of 2024 puts the start of research operation in 2034. At each saying the date was nine or ten years off. Seventeen years on, the number of years until it runs has not come down.",
    "Tesla is a different case. In 2015 it was about two years, in 2019 the next year, in 2024 the next year again, and in October 2026 the second quarter of 2027. The distance has stayed at one or two years.",
    "Some things really are getting nearer. NASA’s landing date has been changed six times and was off the timetable altogether for nine years, but the distance has gone from sixteen years in 2004 to five in 2019 and two today, and in the meantime a crew has flown round the Moon. The number of changes tells you little; what counts is whether the distance is shrinking.",

    { h: "Was what came the thing that was promised?", id: "words" },
    "Each promise is judged by its maker’s own words, which is generous. Several did arrive, though not quite as someone hearing the promise would have pictured.",
    {
      list: [
        "<b>Solid-state batteries.</b> The cell Bolloré put in a car in 2011 was a solid polymer one. Those delivered by NIO and MG still hold a little liquid and are usually called semi-solid. No car that a customer can buy was found with a cell whose electrolyte is all ceramic or sulphide.",
        "<b>Driverless cars.</b> When Waymo opened at the end of 2018 there was still a trained driver aboard, who left only in October 2020. When Tesla opened in Austin in June 2025 there was a monitor in the passenger seat until the following January. Both are dated here from the day the car was empty of staff.",
        "<b>Fusion.</b> Ignition at the National Ignition Facility means that the fusion gave off more energy than the laser light on the target, without counting the electricity the lasers used. Helion spoke in 2021 of showing “net electricity”; it now calls the goal electricity from fusion, and says that “net” had not been well defined[^2].",
      ],
    },
    "A word can stay the same while what it covers shrinks. When something is reported to have arrived, it is worth reading the first promise again beside it.",

    { h: "Who pays for the delay", id: "costs" },
    "Delay costs money in itself: teams are kept on, sites are paid for, designs are done again. Here are some cases with published figures. They were picked, they differ in scale, and no average can be taken from them; they show only what kinds of people pay.",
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
    "Taxpayers pay for public projects, shareholders for a company’s, and buyers where the money was taken first. One cost is in no account. In October 2023 a driverless Cruise car was in a serious crash in San Francisco involving a pedestrian, and the company took its cars off the road. When an unfinished technology is tried out in traffic, everyone in the traffic carries part of the risk.",

    { h: "Four things to ask when a year is named", id: "use" },
    {
      list: [
        "<b>How far off is it?</b> In this sample about one in four held within two years, and about one in sixteen at three years or more.",
        "<b>Is the speaker already doing the same thing?</b> A date for doing again, elsewhere, what has been done before is usually safer.",
        "<b>Which year was named last time?</b> See whether the distance has shrunk, not only what the new date is.",
        "<b>Is it a prototype, a service in one small area, or something anyone can buy?</b> Several years often lie between them.",
      ],
      ordered: true,
    },
    "A distant year is not useless: it can get many people pulling the same way. But those asked to pay or wait beforehand would do better to take it as a goal than as a timetable.",

    { h: "Limits", id: "limits" },
    {
      list: [
        "<b>The technologies were picked.</b> All four have been promised for over ten years and have not fully arrived. Those that spread quickly are not here, so the shares cannot be carried over to new technology in general.",
        "<b>The promises were searched for, not sampled.</b> Bold claims that failed are retold often, while a date that was kept makes no news, which makes the results look worse; small companies that closed took their web pages with them, which makes the results look better. Kept promises were deliberately searched for. How far each bias goes is not known.",
        "<b>Only statements with a year are in.</b> “Soon” and “in the coming years” are not. People willing to name a year may differ from those who are not.",
        `<b>Some speakers appear several times,</b> Tesla, NASA and ITER most of all. With only the first promise of each speaker, ${tally(first).pct}% were on time; without Tesla and SpaceX, ${tally(bare).pct}%. The direction of the findings does not change.`,
        "<b>The material is mostly in English and Chinese,</b> with a little Japanese. Statements first made in Korean, German, French or Russian were mostly read in English reports.",
        "<b>Some outcomes are documented only in the trade press.</b> Every row has its links and can be checked one by one; corrections are welcome.",
      ],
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
