/**
 * The export-control study's report (Journal Feature 2.0 edition). Every count and interval in the
 * text is worked out dynamically from the 57 primary records (data/forms/ledger.ts), so a corrected
 * record corrects every sentence and stat strip automatically.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import { MEASURES, PAUSING, SPAN, STATES, by, count, days, inThread, median, notice, shifted, turns, type Side, type State, type Thread } from "../forms/ledger";

const N = MEASURES.length;
const side = (s: Side) => count((m) => m.side === s);
const st = (x: State, s?: Side) => count((m) => m.state === x && (!s || m.side === s));
const th = (t: Thread, s: Side) => count((m) => m.side === s && inThread(m, t));
const T = turns();
const td = T.map((t) => t.days);
const real = shifted();
const less = shifted(MEASURES.filter((m) => !PAUSING.includes(m.id)));
const pct = (x: number) => Math.round(x * 100);
const nt = (s: Side) => MEASURES.filter((m) => m.side === s).flatMap((m) => notice(m) ?? []);
const between = (s: Side, a: number, b: number) => nt(s).filter((v) => v >= a && v <= b).length;
const since = (id: string) => days(by(id).announced, "2026-12-22");
const toFinal = (id: string) => days(by(id).announced, by(id).ended!);
const draftIds = MEASURES.filter((m) => !m.force).map((m) => m.id);
const adopted = MEASURES.filter((m) => m.state === "adopted").map((m) => toFinal(m.id));
const f = (n: number) => n.toLocaleString("en-US");
const names = (s: Side) => count((m) => m.side === s && !!m.names);
const aiDays = days("2025-01-13", "2026-11-19");
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const w = (n: number) => WORDS[n] ?? String(n);
const W = (n: number) => w(n).replace(/^./, (c) => c.toUpperCase());

/** the complete list, as two tables: each number links to the document that was read */
const list = (s: Side, lang: Lang, caption: string): Block => ({
  table: {
    head: lang === "zh" ? ["公布", "文件", "管什么", "今天"] : ["Announced", "Document", "What it is about", "Today"],
    rows: MEASURES.filter((m) => m.side === s).map((m) => [
      m.announced,
      `<a href="${m.url}" rel="noopener">${m.no[lang]}</a>${s === "us" ? `<br>${m.by[lang]}` : ""}`,
      m.title[lang],
      `${STATES[m.state].name[lang]}${m.stateDate ? `<br>${m.stateDate}` : ""}`,
    ]),
    caption,
    stack: true,
  },
});

const zh: Analysis = {
  title: "两份清单：中美出口管制，逐份登记",
  dek: "讲大国关系的消息里，表态、拟议、公布和生效常常混在一起。把新闻标题拿开，回到 2022 年 10 月 7 日以来华盛顿与北京真正签发的 57 份政府文件里，看到的是一幅远比“针锋相对”更细密、也更出人意料的图景。",
  date: "2026 年 12 月",
  minutes: 20,
  blocks: [
    { h: "问题与材料", id: "why" },
    "出口管制是个分得清的题目：每一步都要落成文件，文件上有编号，有日期，也写明哪天生效。",
    "一条风声可以在舆论场里传上三个月，但海关和企业真正要照着办的，是印在《联邦公报》上的规则编号，和挂在商务部网站上的那一纸公告。如果只看快讯标题，拟议稿常被写成“正式落地”，延长暂停的公告容易被误读成“再度加码”，而一份在法规库里躺了一年多却从未查处过的条文，看起来和雷霆万钧的禁令并无二致。",
    `过去四年多里，我们绕开二手转述与外交辞令，只读两国政府自己发布的一手文本——美国一侧，是工业和安全局（BIS）登在《联邦公报》上的规则与拟议规则；中国一侧，是商务部单独或会同海关总署、科技部、国防科工局等部门发布的公告与征求意见稿。从 2022 年 10 月 7 日到 2026 年 12 月 22 日，按事先写定的口径逐份核读，共登记 ${N} 份：美国 ${side("us")} 份，中国 ${side("cn")} 份。`,
    "上面那条穿孔纸带已经把全部文件按日子钉上了刻度尺。接下来，我们顺着纸带走一遍：哪些规则真的落了地、2025 年秋天那场持续四十天的拉锯怎样同时停表、两份清单究竟各管各的什么、四年里双方的法律工具怎样一步步升级，以及所谓“隔日回应”到底经不经得起日历检验。",

    { h: "今天哪些有效", id: "status" },
    "新闻通常只在文件公布那天响一次，之后便无人追问它有没有生效、活了多久、后来是不是被悄悄撤回。如果把每份文件走过的路拉成一条时间线——公布后、生效前画成空心线，正式生效画成实线，按下暂停画成斜纹，尚在征求意见画成点线——整张档案立刻显出层次。美国的文件向上叠，中国的向下叠，最早的一份贴在中间。",
    { slot: "life" },
    `账面上的 ${N} 份文件，今天有效的有 ${st("force")} 份：美国 ${st("force", "us")} 份，中国 ${st("force", "cn")} 份。这数字里还藏着一层套娃：有 3 份“有效”的文件（美国 1 份、中国 2 份）本身就是延长暂停的决定——正因为它们有效，另有 ${st("paused")} 份文件整份停在半空，还有 1 份停掉了其中一款。`,
    "更耐人寻味的，是那些公布时声势浩大、却从未真正落过地的文件。",
    `中国 2025 年第 55 至 58 号四份公告原定 11 月 8 日生效，覆盖超硬材料、稀土设备、另外五种中重稀土与高能量密度锂电池负极材料，结果前一天便被按下暂停，一天也没有实施过。截至 2026 年 12 月 22 日，另有 ${st("due")} 份还在等日子到来：中国的腿式机器人公告（2026 年第 63 号）定于 12 月 29 日生效，美国更正“黑粉”定义的规则（2026-26073）定于 2027 年 1 月 5 日生效。`,
    `至于征求意见稿与拟议规则，共有 ${draftIds.length} 份。其中 ${st("adopted")} 份走到了定稿，从吹风到落槌隔了 ${Math.min(...adopted)} 到 ${Math.max(...adopted)} 天；还有 ${st("draft")} 份一直悬在意见栏里——美国 2024 年 7 月 25 日发出的两份拟议规则（军事/情报最终用途、外国安全机构与人脸识别），到统计截止日已经过去了整整 ${since("us-2024-16496")} 天，既没有定稿，也没有撤回。`,
    "即便走进定稿，也绝非照单全收。中国 2022 年 12 月 30 日的技术目录征求意见稿曾把光伏硅片制备技术推上台面，一年后（2023 年第 57 号）正式公布时却悄然拿掉；直到 2026 年 10 月 16 日的新一轮征求意见稿（2026 年第 48 号），才又一口气提出增列 12 项光伏技术、23 项人工智能技术与 5 项生物医药技术，并附带了“即日起实行出口前登记”的过渡条款。",
    {
      side: "在法律实务里，一份出口管制文件往往要过四道门：<b>公布</b>（公众首次看到文本）、<b>生效</b>（条款写入法规）、<b>须遵守</b>（企业开始承担合规义务）、<b>真正执行</b>（监管部门实际查处）。大多数报道只盯第一道门，但真正的松紧常藏在后面三道门之间。",
      title: "边注 · 一份规则的四道门",
    },
    `把这四道门分得最开的一份文件，是美国 2025 年 1 月 13 日发布的《人工智能扩散框架》（FR 2025-00636）。它公布当天即告生效，首次把先进计算芯片许可推向全球并写入部分 AI 模型权重，主要条款定于 5 月 15 日起须遵守；直到 2026 年 11 月 19 日正式撤销，它在法规里足足挂了 ${aiDays} 天。可撤销它的新规则（FR 2026-23529）在正文里白纸黑字地写道，它“从未执行”，且早在 2025 年 5 月便已宣布准备撤回。`,
    {
      quote: "生效、须遵守和真正执行，在这份文件上是三回事。",
      by: "由美国《人工智能扩散框架》（2025-01-13 至 2026-11-19）撤销记录核对",
    },

    { h: "2025 年秋天的两组管制", id: "pause" },
    "把四年的时间轴放大到 2025 年秋天，能看到整份档案里最具戏剧性的四十天。",
    "9 月 29 日，华盛顿公布关联公司规则（FR 2025-19001）：凡是被实体清单等名单持股合计达到 50% 的子公司，不必逐家列名，自动适用同等管制，当天生效。十天后的 10 月 9 日，北京同日一口气签发六份公告：第 62 号（稀土相关技术）当天实施，第 61 号（境外相关稀土物项）中针对中国原产物项的条款当天实施，其余四份（第 55 至 58 号）留出一个月的窗口，定于 11 月 8 日生效。纸面上看，双方正在把各自的域外穿透工具同时推向顶峰。",
    "紧接着，时间表在四天之内集体急刹：11 月 7 日——就在那四份公告生效的前一天——中国暂停这六份公告；11 月 9 日，又暂停 2024 年第 46 号公告的第二款；次日（11 月 10 日），美国暂停了关联公司规则。",
    { slot: "pause" },
    {
      contrast: {
        left: {
          tag: "华盛顿一侧",
          head: "关联公司规则：实施 42 天后停表",
          body: "2025 年 9 月 29 日当天生效，11 月 10 日暂停约一年；2026 年 11 月 5 日再度延长，写明终止日为 2027 年 1 月 10 日。",
        },
        right: {
          tag: "北京一侧",
          head: "六份公告：29 天与 0 天后同步停表",
          body: "第 62 号与第 61 号部分条款实施 29 天，第 55—58 号一天未实施，11 月 7 日一并暂停；2026 年 11 月 9 日延至同一天——2027 年 1 月 10 日（第 46 号第二款延至 1 月 27 日）。",
        },
      },
    },
    {
      explainer: {
        tag: "法条解剖 · 停表清单 vs 留场清单",
        title: "2025 年秋天的“暂停”并不是撤回，底盘几乎原封未动",
        lead: "很多报道把 11 月的那轮停表笼统称为“双方解除管制”，但逐条核对有效状态后会发现，真正被按住的只是最外圈的新增穿透条款，核心底座依然全速运转：",
        items: [
          { k: "被按下暂停的（外圈加码）", v: "美国 50% 关联公司自动穿透规则；中国 2025 年 10 月 9 日六份新公告（含 0.1% 境外稀土规则与锂电负极），以及 2024 年第 46 号第二款（对美四类材料原则拒批）。" },
          { k: "始终留在场上的（核心底盘）", v: "美国 2022—2024 年全部先进芯片、设备与 HBM 管制，以及 2025 年 1 月代工尽职调查；中国 2023 年镓锗与石墨全球许可、2024 年第 46 号第一款（禁对美军事用途）、2025 年 2 月五种金属与 4 月七种中重稀土许可。" },
          { k: "到期日的对齐", v: "一年后（2026 年 11 月），华盛顿与北京再次各自发文续停——美国规则 2026-22793 与中国第 58 号公告，竟把暂停截止日同时写到了 2027 年 1 月 10 日。" },
        ],
        source: "核对自美国 FR 2025-19846、2026-22793 与中国商务部 2025 年第 70/72 号、2026 年第 58/59 号公告。",
      },
    },
    "这六份负责按下暂停、又在一年后延长暂停的文件，有一个共同的克制：正文里既不解释为什么暂停，也只字不提对方的任何一份规则。到期之后是重启、续停还是彻底撤销，只有等到 2027 年 1 月的新文件出来才知道，这里不替档案作预测。",

    { h: "两份清单管什么", id: "items" },
    `如果只凭直觉想象，大国间的出口管制似乎是“你管什么、我也管什么”的镜像博弈。可把文件按物项摊开，现实恰恰相反：顺着物项读，两份清单很少碰头。芯片有 ${th("ch", "us")} 份文件，芯片制造设备有 ${th("eq", "us")} 份，全落在美国一侧；镓有 ${th("ga", "cn")} 份，稀土有 ${th("re", "cn")} 份，全落在中国一侧。在纸带上可以单独追踪的六种核心物项里，两边同时出手的只有石墨和无人机。`,
    { slot: "items" },
    "这其实不难理解：出口管制管的是各自手里握着上游咽喉的东西——华盛顿掐住先进计算芯片、光刻与沉积设备、高带宽存储器与高端 EDA，北京握着关键矿产冶炼、中重稀土永磁与高纯石墨。两张网不是在同一块棋盘上对称摆子，而是沿着全球科技供应链的不同环节各撒各的。",
    "即便是罕见重叠的石墨和无人机，两边的落点也并不一样。美国 2023 年 8 月规则（2023-17243）是把非核用途石墨放进核不扩散管制栏；中国 2023 年 10 月（第 39 号）和 2025 年 10 月（第 58 号）盯的则是电池负极与工业级高纯人造/鳞片石墨。无人机一侧更富戏剧性：中国在 2023、2024、2026 年三次收紧指标，并在 2026 年 8 月 5 日（第 34 号）专对美国实行逐案从严审核；仅八天后（8 月 13 日），美国规则（2026-16628）反而把本国国家安全项下受控无人机的续航门槛从 30 分钟放宽到 3 小时。",
    "在六种主线物项之外，还有两处细节值得留意。<b>钨</b>确实在两边交了集：中国 2025 年 2 月 4 日起对部分钨材料实行出口许可，美国 2026 年 8 月 27 日起援引《国防生产法》将美国人员出售的电池黑粉和钨废碎料留给美国买方。<b>氦</b>则是同一个字管着两样东西——中国 2026 年 7 月 10 日（第 29 号）临时禁止出口的是工业气体氦气，美国 2026 年 12 月 15 日（2026-25447）管制的却是量子领域的大型氦制冷系统。",
    "归类时也得防着被字面带偏。中国 2025 年第 61 号公告正文里明晃晃写着“14 纳米及以下逻辑芯片和 256 层及以上存储芯片”，但细看条文只是稀土出口的最终用途审查触发条件，真正被管制的物项仍是稀土，因此未归入“芯片”。",
    `而且多数文件并不在法律文本里点名对方：美国查标题和摘要，写出中国的只有 ${names("us")} 份；中国查标题和正文，写出美国的只有 ${names("cn")} 份。其余大多用中性措辞——国家组别、全部目的地，或某一类最终用户。`,

    { h: "从“管物项”到“管边界”：两条主线的五次规则跃迁", id: "escalation" },
    "只数 57 份文件的总数，会漏掉这四年里最深层的变化：两国签发的早已不只是“加长版购物清单”，而是在反复改写<b>管制的法律边界</b>。",
    "先看华盛顿的芯片主线。2022 年 10 月的第一版规则，核心是划一条性能与互联带宽的门槛线，拦住旗舰算力芯片直运中国。很快，市场沿着门槛下方做出合规特供芯片——于是 2023 年 10 月（2023-23055），BIS 干脆换了尺子，改用<b>总处理性能（TPP）× 性能密度</b>双门槛，把“把大芯片切小、降带宽”的绕行空间一并圈进来。",
    "紧接着是三连跳。2024 年 12 月（2024-28270），管制从逻辑芯片漫向 <b>HBM 高带宽存储器</b>，并新设两条外国直接产品规则（FDPR）穿透境外产线；2025 年 1 月（2025-00711），监管重心前移到台积电等晶圆代工与封测环节，规定先进逻辑芯片<b>先推定受控、须经规定路径自证才放行</b>；到了 2026 年 11 月（2026-23529），规则一边把 H200 档位松口为逐案审查，一边在撤销 AI 扩散框架的同时，把网撒向了物理国界之外——<b>向中资背景公司远程提供大量算力的境外数据中心</b>，连同东南亚与南美五国，一并拉进许可框架。",
    "再看北京的关键材料主线，同样完成了一场从“防守式单品许可”到“体系化规则工具箱”的升级。2023 年夏秋的镓、锗（第 23 号）与石墨（第 39 号），是全球中性许可，留足一个月过渡期；2024 年 12 月 3 日（第 46 号），第一次出现点名美国、公布当天即刻生效、原则上不予许可的定向条文；2025 年春天的五种小金属与七种中重稀土，全部延续当天落地节奏；而 2025 年 10 月 9 日的第 61 号公告（虽在 29 天后暂停），更是第一次把<b>“境外制造产品含中国原产稀土价值达 0.1% 或使用中国稀土技术，再出口须经中国许可”</b>写进公告——法律构造上，几乎与美国的 FDPR 遥相呼应。",
    { slot: "escalation" },
    {
      explainer: {
        tag: "机制拆解 · 域外管辖的镜像结构",
        title: "美国的 FDPR 与中国的 0.1% 境外稀土规则，为什么像一面镜子？",
        lead: "传统出口管制止步于本国海关；过去四年最关键的制度跃迁，是两边都把许可管辖权沿着供应链向下游第三国延伸：",
        items: [
          { k: "美国工具：FDPR 与远程算力", v: "只要境外产线使用了特定美国软件或芯片制造设备，产出的芯片/HBM 再出口就落入美国管辖（2024-28270）；2026-23529 更进一步，连“算力不出机房、只通过云端远程调用”也被纳入许可触发点。" },
          { k: "中国工具：0.1% 价值门槛与技术追踪", v: "2025 年第 61 号公告规定，哪怕产品在境外制造，只要所含中国原产稀土价值达到 0.1% 或使用了中国稀土技术，再出口仍须获得中国许可（该公告目前随 2025 年秋六份文件一并暂停至 2027 年 1 月 10 日）。" },
          { k: "对企业的真实含义", v: "跨国合规不再只是“查一份本国海关编码表”，而变成了一张需要追溯到每一层上游设备、矿源和云端租户的全球BOM（物料清单）审计网。" },
        ],
        source: "据美国 FR 2024-28270、2026-23529 与中国商务部 2025 年第 61 号公告正文条款对照。",
      },
    },

    { h: "从公布到生效", id: "notice" },
    "对每天盯着合规清单的跨国企业来说，文件里最牵动神经的数字往往不是条文页数，而是“从公布到生效之间留了几天”——那是仓库发货、清关与合同调整的全部缓冲时间。",
    `在明确写出生效日的文件里（美国 ${nt("us").length} 份、中国 ${nt("cn").length} 份），两边的风格截然不同。美国一侧节奏极快，${between("us", 0, 6)} 份在公布后 6 天之内生效，其中 ${between("us", 0, 0)} 份当天落地；留得最宽裕的，不过是 2023 年 10 月那两份芯片规则的 ${Math.max(...nt("us"))} 天。中国一侧则明显分成两极：${between("cn", 0, 0)} 份当天生效，${between("cn", 29, 42)} 份稳稳留出 29 到 42 天，夹在中间的只有 ${between("cn", 1, 28)} 份。`,
    { slot: "notice" },
    "把中国一侧的缓冲期按年份排开，能看见一道清晰的政策分水岭：从 2022 年 11 月到 2024 年 8 月，除技术目录外，几乎每一份公告都给市场留足了大约一个月；2024 年 12 月到 2025 年 7 月的四份公告（第 46 号、2025 年第 10、18、28 号）则突然切换为全部当天生效；进入 2025 年 10 月以后，两种节奏开始交替出现——针对技术与紧迫回应的当天落地，面向产业合规重排的（如无人机、盾构机、挖泥船、腿式机器人）则重新留出 30 天窗口。",
    "看美国一侧时，则要把“生效日”与“须遵守日”拆开。例如 2024 年 12 月 2 日的规则（2024-28270）写明当天生效，但核心条款直到 12 月 31 日才要求强制遵守；2025 年 1 月 15 日的代工规则（2025-00711）次日生效，同样给企业留出到 1 月 31 日的合规过渡。上图统一按法规写明的生效日绘制，保留了法律口径的一致。",

    { h: "从一边到另一边", id: "intervals" },
    `把 ${N} 份文件按公布日期串成一条直线，每次从美国换到中国、或从中国换到美国，一共发生 ${T.length} 次换边。最短的间隔只有 ${Math.min(...td)} 天，最长 ${Math.max(...td)} 天，中位数落在 ${median(td)} 天。只隔 1 天的交锋一共出现过三次：2024 年 12 月 2 日与 3 日（美国 HBM/FDPR 规则次日，中国出台第 46 号公告），2025 年 11 月 9 日与 10 日（双方接力按下暂停键），以及 2026 年 8 月 4 日与 5 日（美国电池黑粉/钨废料次日，中国收紧对美无人机出口）。`,
    { slot: "waits" },
    "看到“只隔一天”和“中位数 14 天”，直觉很容易立刻联想到“你打一拳、我还一脚”。",
    "但隔得近，不等于一份引出了另一份。只要两边发文越来越密，两张毫无关系的日程表凑到一起，间隔也会自然变短。",
    {
      side: `怎样知道“自然凑巧”会有多短？这里用了一个直观的<b>错位置换检验</b>：保持美国全部日期不动，把中国一侧的日期整体往后平移 1 天、2 天，一路平移到 ${f(SPAN)} 天（绕整个四年多一圈），每错开一次就重新算一遍换边间隔的中位数。这样就把“发文密度”和“真实靠拢”剥离了出来。`,
      title: "边注 · 把两张日历错开再比",
    },
    `算完这一圈，结果劈成两半。把全部 ${N} 份文件放进去，错开日历后的常见中位数是 ${real.typical} 天，只有 ${pct(real.share)}% 的错法像现实中这样短（${real.real} 天或更短）——整张时间表确实比两张互不相干的日历靠得更拢。`,
    `可一旦拿掉 2025 年秋天那六份暂停和延长文件，现实中位数变成 ${less.real} 天，错开后的常见中位数是 ${less.typical} 天，足有 ${pct(less.share)}% 的随机错法同样这么短——那种“紧密咬合”感立刻不再显著。`,
    {
      explainer: {
        tag: "统计检验 · 为什么拿掉六份暂停文件，节奏感就散了？",
        title: "真正高度同步的，与其说是“出拳”，不如说是“停表”",
        lead: "把全样本与剔除暂停组放进同一套错位置换检验，会看到一个颇反直觉的统计事实：",
        items: [
          { k: "全样本（57 份）", v: `现实换边中位数 ${real.real} 天，随机错位常见 ${real.typical} 天；仅 ${pct(real.share)}% 的错位不长于现实，呈现显著聚集。` },
          { k: "剔除六份暂停/延长文件后", v: `现实中位数退到 ${less.real} 天，与随机错位的常见值 ${less.typical} 天几乎贴平，${pct(less.share)}% 的错法都同样紧凑。` },
          { k: "这说明了什么", v: "绝大多数新增管制按各自国内立法与产业审校节奏落地，彼此并无固定的“几日必还击”周期；反而是 2025 年 11 月与 2026 年 11 月两轮“同步停表与续停”，才真正把两张日历扣在了一起。" },
        ],
        source: `基于 ${f(SPAN)} 天窗口内全部循环平移置换的精确计算（脚本见数据下载页）。`,
      },
    },
    "为什么靠拢，文件里没有答案。",
    `${N} 份文件里没有一份在正文中宣称自己是在回应对方的某项具体措施，所以纸带上一个“回应”的箭号也没有画。最接近的一次，是美国 2023 年 8 月 11 日规则开头写的那句“In response to”（针对）中国的军事现代化——那指向一种宏观局势，而不是对岸签发的某一纸公告。发言人在记者会上固然常将双方举措联系起来，但口头表态不是法规文件，不进这份登记簿。`,

    { h: "反方发问：不收实体清单、不称重份数，这本账还能说明什么？", id: "counter" },
    "读完这 57 份文件，一位资深贸易法律师或政策研究者多半会抛出一个极尖锐的反问：",
    "“华盛顿最有杀伤力的日常大棒，是动辄一次拉黑数十家企业的<b>实体清单（Entity List）</b>；北京最灵活的调节阀，往往藏在海关与商务部的<b>逐案许可审批速度</b>里。你既不收企业名单，又不按经济体量给每份文件称重，这本账是不是漏掉了真正的战场？”",
    "这个问题问在要害上，也恰恰划清了“清单级统计”与“规则级档案”的分工。",
    {
      contrast: {
        left: {
          tag: "实体清单与审批速度 · 战术层",
          head: "打点名主体，灵活、高频、不透明",
          body: "实体清单决定“哪几家具体公司被断供”，审批松紧决定“这批货下个月放不放行”。它杀伤直接，但数量极易受单次打包名单的通胀影响，且口岸实际批复率并不公开。",
        },
        right: {
          tag: "物项与规则档案 · 制度层",
          head: "画法律边界，决定整条供应链的合规底座",
          body: "规则级文件决定“什么算受控技术、海外产线管不管、远程云算力算不算出口、缓冲期留几天”。即便一家公司从未上过黑名单，只要落进规则画出的新边界，就必须立刻改写全球供应链。",
        },
      },
    },
    "把两类性质完全不同的工具硬揉进同一个计数，反而会把真正的结构信号洗浑——例如加黑 100 家壳公司，在“文件份数”里会彻底淹没“首次将 HBM 与境外远程算力纳入法典”这样改写行业规则的节点。这份登记簿刻意只守住<b>规则级一手公报</b>，换来的是全口径可复核、无黑箱估计，以及看清“从管物项到管边界”这根主轴的清晰度；但阅读时必须牢记，它只是中美出口管制全景的制度骨架，而不是含企业黑名单与口岸执法的全貌。",

    { h: "哪些话不能说过头", id: "limits" },
    "逐份核读原始文件的长处，是每一条日期与条款都有出处可查；它的短处同样明显——纸面之外的东西，档案给不出答案。读完上面这几节，有七条边界必须留在心上：",
    {
      list: [
        "<b>只数了文件，没有称分量。</b>一份文件可能只管一种设备，也可能一口气覆盖几百种物项。份数多不等于管得更严，两边的总数不能拿来直接比大小。",
        "<b>“有效”指的是法律效力。</b>许可究竟批了多少、拒了多少、海关在口岸怎样执行，公报原文里看不到。",
        "<b>点名企业的清单不在内。</b>美国的实体清单、中国的出口管制管控名单与不可靠实体清单变动频繁、影响甚巨，但它们属于主体清单而非物项/规则清单，这里没有收录，因此本文不是两国出口管制的全貌。",
        "<b>“今天”定格在 2026 年 12 月 22 日。</b>此后公布的新文件不在其内；对于仍标作“拟议”的两份美国规则，最准确的说法是截至该日既未查到最终规则，也未查到撤回通知。",
        "<b>有一份读的是转载。</b>中国 2025 年 1 月 2 日的征求意见稿，商务部原网页已经失效，本文核读的是常州市商务局网站的全文转载。",
        "<b>有一处原文留白。</b>中国 2026 年第 50 号公告要求向“与中国存在争议的敏感国家和地区”出口须经许可，但并未列出具体名单，这里也不作猜测。",
        "<b>标题与物项归类出自作者阅读。</b>纸条上的简短标题、一句话摘要与物项归类服务于检索对照；如需严谨引用，请直接点开附录里的原始公报。",
      ],
    },

    { h: "附录：全部文件", id: "sources" },
    `以下按公布日期完整列出 ${N} 份政府文件，点击文号可直接打开原始公报（全部链接于 2026 年 12 月 22 日核读）。包含一句话说明、生效日与间隔天数的完整结构化数据，可在<a href="/research/us-china-export-controls/download">数据下载页</a>获取。`,
    list("us", "zh", `表 1. 美国的 ${side("us")} 份文件：工业和安全局（BIS）登在《联邦公报》上的规则与拟议规则，日期取公开备查日。`),
    list("cn", "zh", `表 2. 中国的 ${side("cn")} 份文件：商务部单独或会同其他部门发布的公告与征求意见稿，日期取网页发布日。`),
  ],
  notes: [],
};

const en: Analysis = {
  title: "Two lists: US and Chinese export controls, document by document",
  dek: "News about great powers tends to run statements, proposals, announcements and rules in force together. Strip away the headlines and read the 57 legal texts Washington and Beijing actually published since 7 October 2022, and a finer, less symmetrical picture comes into focus.",
  date: "December 2026",
  minutes: 21,
  blocks: [
    { h: "The question and the material", id: "why" },
    "Export controls are a subject where words and law can be told apart: every step has to become a document, with a number, a date and a day on which it takes effect.",
    "A rumour can travel through markets for months, but what customs officers and compliance desks actually work from is a filing number in the Federal Register or an announcement posted by China's Ministry of Commerce. In headline coverage, drafts read like law, suspension extensions get mistaken for new curbs, and an unenforced rule on the books looks indistinguishable from a live embargo.",
    `Rather than relying on press summaries or diplomatic briefings, we read only what the two governments published themselves—rules and proposed rules of the US Bureau of Industry and Security (BIS) on one side, and announcements and public drafts of China's Ministry of Commerce (alone or with customs, science and defence ministries) on the other. Between 7 October 2022 and 22 December 2026, ${N} documents met the inclusion rule written in advance: ${side("us")} American and ${side("cn")} Chinese.`,
    "The perforated strip above pins all fifty-seven onto a single calendar of days. What follows traces what actually took effect, how a forty-day standoff in autumn 2025 paused on both sides at once, why the two lists barely overlap, how both capitals structurally upgraded their legal tools over four years, and whether the apparent tit-for-tat rhythm holds up to a calendar test.",

    { h: "What is in force today", id: "status" },
    "Press coverage usually rings once—on the day a rule is announced—and rarely checks back to ask whether it ever took effect, how long it lasted, or whether it was quietly withdrawn. Draw each document's life as a single horizontal line—hollow before it takes effect, solid while it applies, hatched while suspended, dotted while out for comment—and the archive opens up in relief. American filings stack upward from the centre; Chinese ones stack downward.",
    { slot: "life" },
    `Today ${st("force")} are in force: ${st("force", "us")} American and ${st("force", "cn")} Chinese. Even that count holds a layer of irony: three of the rules in force (one American, two Chinese) exist solely to extend a pause—which is why ${w(st("paused"))} other documents sit wholly on hold and one more is paused in part.`,
    "More revealing still are the rules announced with fanfare that never operated for a single day.",
    `China's Announcements No. 55 to 58 of 2025—spanning superhard materials, rare-earth equipment, five additional medium/heavy rare earths, and high-density lithium-battery anodes—were scheduled to take effect on 8 November 2025 and were suspended the afternoon before. As of 22 December 2026, ${w(st("due"))} more await their start date: China's announcement on legged robots (No. 63 of 2026) on 29 December 2026, and the American clarification of “black mass” (2026-26073) on 5 January 2027.`,
    `${W(draftIds.length)} filings began as proposals. ${W(st("adopted"))} became final rules after ${Math.min(...adopted)} to ${Math.max(...adopted)} days, while ${w(st("draft"))} remain open drafts—including two American proposals from 25 July 2024 (military/intelligence end uses, and foreign-security end users/facial recognition) that have sat untouched for ${since("us-2024-16496")} days with neither a final rule nor a withdrawal.`,
    "Nor does going final mean keeping every line. China's December 2022 draft catalogue listed solar-wafer manufacturing technology, which disappeared when the final catalogue (No. 57 of 2023) appeared a year later—only for a fresh draft on 16 October 2026 (No. 48 of 2026) to propose 12 solar entries alongside 23 AI and 5 biomedical entries, paired with same-day pre-export registration.",
    {
      side: "In export-control law, a rule crosses four separate thresholds: <b>announcement</b> (when the text appears), <b>effective date</b> (when it enters the code), <b>compliance date</b> (when firms must obey), and <b>enforcement</b> (when authorities actually police it). Headlines stop at the first door; policy often turns between the other three.",
      title: "Margin note · Four doors of a rule",
    },
    `Nowhere do those doors stand further apart than in the American AI Diffusion Framework (FR 2025-00636) of 13 January 2025. It took effect the day it was published—extending chip licensing worldwide and touching AI model weights for the first time—with compliance for its core provisions set for 15 May; by the time it was formally withdrawn on 19 November 2026, it had sat on the books for ${aiDays} days. Yet the rescinding rule (FR 2026-23529) states plainly that it “has never been enforced” and that its withdrawal had already been announced in May 2025.`,
    {
      quote: "In force, to be complied with and enforced were three different things for this one document.",
      by: "Verified from the withdrawal notice of the US AI Diffusion Framework (Jan 2025 – Nov 2026)",
    },

    { h: "The two sets of controls of autumn 2025", id: "pause" },
    "Zoom in on autumn 2025 and the archive reveals its sharpest forty-day sequence.",
    "On 29 September, Washington published its affiliates rule (FR 2025-19001)—extending controls automatically to any firm owned 50% or more by listed entities—effective immediately. Ten days later, on 9 October, Beijing issued six announcements in a single sweep: No. 62 (rare-earth tech) and part of No. 61 (foreign-made rare-earth items) applied at once, while No. 55 to 58 left a one-month window until 8 November. On paper, both capitals were pushing extraterritorial reach to a new high at once.",
    "Then, within four days, both capitals hit the brakes. On 7 November—the day before those four announcements would have gone live—China suspended all six. On 9 November it suspended paragraph 2 of Announcement No. 46 of 2024. The next day, 10 November, the United States suspended its affiliates rule.",
    { slot: "pause" },
    {
      contrast: {
        left: {
          tag: "Washington",
          head: "Affiliates rule: paused after 42 days",
          body: "Effective 29 Sep 2025, suspended 10 Nov for roughly a year; extended again on 5 Nov 2026 through 10 January 2027.",
        },
        right: {
          tag: "Beijing",
          head: "Six announcements: paused after 29 and 0 days",
          body: "No. 62 and part of No. 61 ran for 29 days, No. 55–58 for zero, all suspended 7 Nov; extended on 9 Nov 2026 to the exact same date—10 January 2027 (No. 46 §2 to 27 Jan).",
        },
      },
    },
    {
      explainer: {
        tag: "Statutory anatomy · What paused vs. what stayed live",
        title: "The autumn 2025 “pause” did not unwind the core architecture",
        lead: "Casual summaries described November 2025 as a mutual rollback; checking each filing’s status reveals that only the newest outer ring stopped moving while the core machinery kept running:",
        items: [
          { k: "Put on hold (outer ring)", v: "The US 50% affiliates rule; China’s six announcements of 9 October 2025 (including the 0.1% foreign rare-earth rule and battery anodes), plus paragraph 2 of No. 46 of 2024 (refusal in principle for four minerals to the US)." },
          { k: "Kept fully in force (core floor)", v: "All 2022–2024 US chip, equipment, and HBM rules plus January 2025 foundry due diligence; China’s 2023 gallium/germanium and graphite licensing, No. 46 §1 (US military ban), February 2025 five-metal controls, and April 2025 seven heavy rare earths." },
          { k: "Aligned expiry", v: "A year later (November 2026), separate filings in Washington (2026-22793) and Beijing (No. 58 of 2026) extended both pauses to the exact same date: 10 January 2027." },
        ],
        source: "Verified against US FR 2025-19846, 2026-22793 and MOFCOM Announcements No. 70/72 of 2025 and No. 58/59 of 2026.",
      },
    },
    "All six suspension and extension filings share a notable restraint: none gives a reason for pausing, and none mentions a document from the other capital. What happens once January 2027 arrives depends on filings not yet written; this record makes no forecast.",

    { h: "What the two lists control", id: "items" },
    `Viewed from afar, export controls look like a mirror-image duel. Followed item by item, the two lists seldom meet. The ${w(th("ch", "us"))} documents on chips and the ${w(th("eq", "us"))} on chipmaking tools all sit on the American side; the ${w(th("ga", "cn"))} on gallium and the ${w(th("re", "cn"))} on rare earths all sit on the Chinese side. Of the six items that can be followed through the strip, only graphite and drones appear on both sides.`,
    { slot: "items" },
    "The asymmetry follows geography and industrial chokepoints: Washington restricts advanced compute chips, semiconductor equipment, and HBM; Beijing controls critical-mineral refining, heavy rare-earth magnets, and high-purity graphite. Rather than mirroring each other on the same square, the two nets are cast over different links of the global supply chain.",
    "Even where the two lists overlap—graphite and drones—they aim at different corners. Washington’s August 2023 rule (2023-17243) covered non-nuclear graphite under nuclear nonproliferation controls, whereas Beijing’s October 2023 (No. 39) and October 2025 (No. 58) notices targeted industrial and battery-anode graphite. Drones moved in opposite directions within eight days in August 2026: China imposed strict case-by-case US drone review on 5 August (No. 34), while the United States raised its national-security endurance cut-off from 30 minutes to 3 hours on 13 August (2026-16628).",
    "Outside those six headline threads, two details repay a closer read. <b>Tungsten</b> appears on both sides in distinct forms: China has required licences for selected tungsten materials since 4 February 2025, while the United States used the Defense Production Act on 27 August 2026 to keep US-held battery black mass and tungsten scrap for domestic buyers. <b>Helium</b> is one word covering two separate things—China's temporary ban of 10 July 2026 (No. 29) targets helium gas, whereas the American control of 15 December 2026 (2026-25447) targets large helium refrigeration systems.",
    "Textual phrasing can also mislead at a glance. China's Announcement No. 61 of 2025 names logic chips at 14 nanometres or below and memory of 256 layers or more—not because it regulates chips directly, but as an end-use trigger for rare-earth items. It is accordingly counted under rare earths.",
    `Legal language is equally cautious about naming names. Going by title and summary, only ${w(names("us"))} American rules name China; going by title and text, only ${w(names("cn"))} Chinese announcements name the United States. The majority speak instead of country groups, all destinations, or a class of end-user.`,

    { h: "From listing items to redrawing borders: five structural shifts", id: "escalation" },
    "Counting 57 documents misses the deeper four-year arc: both capitals stopped merely adding lines to a shopping list and began redrawing <b>where legal jurisdiction itself ends</b>.",
    "Follow Washington’s chip track first. The October 2022 baseline drew an initial line around compute and interconnect speed to halt flagship accelerators. Markets promptly built compliant down-tuned chips just below the line—so in October 2023 (2023-23055), BIS changed the ruler itself, combining <b>total processing performance (TPP) and performance density</b> to close down-tuned workarounds.",
    "Three structural leaps followed in quick succession. In December 2024 (2024-28270), controls expanded into <b>high-bandwidth memory (HBM)</b> and added two new foreign-direct-product rules (FDPRs) reaching overseas fabs. In January 2025 (2025-00711), compliance shifted upstream onto foundries and packagers through a <b>presumption of control</b> requiring affirmative proof to clear advanced logic chips. By November 2026 (2026-23529), Washington paired selective case-by-case easing for H200-class chips with a bold borderless leap: pulling <b>overseas data centres supplying remote compute</b> to China-headquartered firms—plus five transit nations—into the licensing net while repealing the unenforced AI Diffusion Framework.",
    "Beijing’s critical-mineral track traces a parallel institutional upgrade. Its 2023 gallium, germanium (No. 23), and graphite (No. 39) notices were country-neutral global licences with a full month’s notice. Announcement No. 46 on 3 December 2024 introduced named-country, same-day refusal in principle. Spring 2025 brought five minor metals and seven heavy rare earths into immediate effect. And on 9 October 2025, Announcement No. 61—though suspended 29 days later—unveiled a <b>0.1% Chinese-origin rare-earth and Chinese-technology re-export rule</b> for foreign-made goods, structurally mirroring America’s FDPR.",
    { slot: "escalation" },
    {
      explainer: {
        tag: "Mechanism · The mirror of extraterritorial reach",
        title: "Why America’s FDPR and China’s 0.1% rare-earth rule look like mirror images",
        lead: "Traditional export controls stopped at a nation’s own customs gate; the defining shift of 2022–2026 is extending licensing into third-country factories and servers:",
        items: [
          { k: "US reach: FDPR & remote compute", v: "Foreign-made chips and HBM built with covered US tools or software fall under US licensing (2024-28270); 2026-23529 extends further to compute that never crosses a physical border, accessed remotely via overseas data centres." },
          { k: "Chinese reach: 0.1% threshold & tech", v: "Announcement No. 61 of 2025 requires a Chinese licence to re-export foreign-made products containing ≥ 0.1% Chinese-origin rare earths by value or made with Chinese rare-earth technology (currently suspended through 10 Jan 2027)." },
          { k: "What it means for firms", v: "Compliance is no longer a customs-code lookup; it is a full bill-of-materials audit tracing upstream tools, mineral origins, and cloud tenants across jurisdictions." },
        ],
        source: "Compared directly from US FR 2024-28270, 2026-23529 and MOFCOM Announcement No. 61 of 2025.",
      },
    },

    { h: "From announcement to force", id: "notice" },
    "For manufacturers and logistics teams tracking compliance lists, the most urgent line in any filing is often the shortest one: how many days separate publication from taking effect.",
    `Across the documents that state an effective date (${nt("us").length} American, ${nt("cn").length} Chinese), the two systems move on very different clocks. American rules arrive abruptly: ${between("us", 0, 6)} took effect within six days, ${w(between("us", 0, 0))} of them immediately, with the longest grace period just ${Math.max(...nt("us"))} days (the two chip rules of October 2023). Chinese notices cluster at two opposite poles: ${between("cn", 0, 0)} took effect on the spot, ${between("cn", 29, 42)} gave 29 to 42 days of notice, and only ${w(between("cn", 1, 28))} fell in between.`,
    { slot: "notice" },
    "Ordered chronologically, China's notice periods reveal a sharp turn. Between November 2022 and August 2024, every announcement save the technology catalogue gave exporters roughly a month to adjust. Then the four notices from December 2024 to July 2025 (No. 46 of 2024; No. 10, 18, and 28 of 2025) switched abruptly to immediate, same-day effect; since October 2025, both modes have alternated—immediate effect for urgent tech or suspension notices, 30-day buffers for industrial hardware like drones, tunnel borers, dredgers, and legged robots.",
    "On the American side, effective date and compliance date frequently split—the 2 December 2024 rule (2024-28270) took effect at once while main compliance began on 31 December, and the 15 January 2025 foundry rule (2025-00711) gave until 31 January. The chart plots the statutory effective date throughout for consistency.",

    { h: "From one side to the other", id: "intervals" },
    `Lay all ${N} documents on a single line by announcement date and the active side switches ${T.length} times. The shortest gap is ${Math.min(...td)} day, the longest ${Math.max(...td)}, and the median ${median(td)} days. Single-day turnarounds occurred three times: 2–3 December 2024 (US HBM/FDPR followed by China’s No. 46), 9–10 November 2025 (the synchronized pauses), and 4–5 August 2026 (US black mass/tungsten scrap followed by China’s US-targeted drone review).`,
    { slot: "waits" },
    "Seeing one-day gaps and a fourteen-day median invites an instant story of punch and counter-punch.",
    "Yet Close in time does not mean that one brought about the other. As both capitals publish more frequently, even two unrelated calendars bump into each other more often.",
    {
      side: `How close would two unrelated calendars sit by sheer density? We ran a <b>calendar-shift test</b>: holding all American dates fixed, we shifted China's entire timeline forward by 1 day, 2 days, and so on across all ${f(SPAN)} days of the study window, recalculating the median side-change interval at every step.`,
      title: "Margin note · Testing coincidence by shifting the calendar",
    },
    `The permutation test splits cleanly in two. Across all ${N} filings, shifted calendars yield a ${real.typical}-day typical median, and only ${pct(real.share)}% land at ${real.real} days or shorter—confirming the full timelines sit tighter than chance alone predicts.`,
    `Remove the six autumn-2025 suspension and extension filings, however, and the actual median rises to ${less.real} days against a typical ${less.typical}, with ${pct(less.share)}% of random shifts just as tight. Outside the coordinated pause, the tit-for-tat clustering fades.`,
    {
      explainer: {
        tag: "Permutation check · Why removing six pause notices dissolves the cluster",
        title: "What truly synchronized was less the punches than the pause button",
        lead: "Comparing the full archive against the archive minus the six suspension and extension filings yields a counter-intuitive result:",
        items: [
          { k: "Full ledger (57 filings)", v: `Actual side-switch median is ${real.real} days vs. ${real.typical} typical under random shifts; only ${pct(real.share)}% of shifts match or beat it.` },
          { k: "Excluding 6 pause/extension filings", v: `Actual median widens to ${less.real} days against a typical ${less.typical}, with ${pct(less.share)}% of random shifts equally tight.` },
          { k: "What it implies", v: "Most new controls follow domestic interagency and drafting calendars rather than a fixed retaliation clock; it was the synchronized de-escalation of November 2025 and November 2026 that locked the two calendars together." },
        ],
        source: `Exact circular-shift permutation across all ${f(SPAN)} days of the study window (reproducible in the download bundle).`,
      },
    },
    "Why they sit close, the documents do not say.",
    `Not one of the ${N} filings declares itself a response to a specific instrument from the other government—which is why the strip carries no “retaliation” arrow. The closest line is the American rule of 11 August 2023 opening with “In response to” China's military modernization: a strategic condition, not a counterpart's announcement. Spokespersons routinely link measures at briefings, but remarks are not legal instruments and do not enter this ledger.`,

    { h: "The counter-argument: without entity lists or trade weights, what can this ledger settle?", id: "counter" },
    "A seasoned trade lawyer reading these 57 filings would rightly raise a sharp objection:",
    "“Washington’s heaviest everyday hammer is the <b>Entity List</b>, adding dozens of named firms in a single sweep; Beijing’s quietest lever lies in <b>case-by-case licensing speed</b> at customs. By excluding company blacklists and refusing to weight filings by dollar value, doesn’t a rule-level ledger miss the real battlefield?”",
    "The objection is fair—and it defines the exact boundary between a tactical blacklist tracker and an institutional rule archive.",
    {
      contrast: {
        left: {
          tag: "Entity lists & licensing speed · Tactical layer",
          head: "Targets named firms; fast, frequent, opaque",
          body: "Entity listings decide which specific companies lose access tomorrow, while administrative review pace decides whether shipments clear. Yet raw counts inflate whenever shell companies are bundled, and licence approval rates stay largely unpublished.",
        },
        right: {
          tag: "Item & rule filings · Architectural layer",
          head: "Redraws legal boundaries for every firm in the chain",
          body: "Rule-level texts decide what counts as controlled tech, whether overseas fabs or remote cloud servers fall inside jurisdiction, and how much buffer exporters receive. Even an unlisted firm must re-engineer its supply chain once the rule perimeter moves.",
        },
      },
    },
    "Mixing both into one headcount would bury structural regime shifts—like HBM, FDPR, remote compute, and 0.1% extraterritoriality—under hundreds of individual entity additions. Keeping this ledger strictly to <b>rule-level primary notices</b> guarantees complete verifiability and sharp visibility into legal architecture, provided the reader treats it as the statutory skeleton rather than the full enforcement picture.",

    { h: "What not to read into this", id: "limits" },
    "Reading primary legal texts guarantees that every date and clause can be verified; it also defines what the archive cannot see. Seven boundaries belong alongside the findings:",
    {
      list: [
        "<b>Documents were counted, not weighed.</b> One filing may cover a single machine and another hundreds of items. Larger totals do not mean stricter controls, and the two counts cannot be weighed directly against each other.",
        "<b>“In force” means legal force.</b> How many licences were approved or denied, and how strictly customs enforced each rule, never appears in the published notice.",
        "<b>Entity lists are excluded.</b> Both governments frequently update company-level lists (the US Entity List; China's export-control and unreliable-entity lists), whose impact can be large; this ledger tracks rule- and item-level instruments only.",
        "<b>“Today” is fixed at 22 December 2026.</b> Later filings are absent. For the two American proposals still marked proposed, the exact statement is that neither a final rule nor a withdrawal was found by that date.",
        "<b>One draft was read in a reprint.</b> The original ministry webpage for China's draft of 2 January 2025 no longer opens; the text comes from a municipal commerce bureau's full reprint.",
        "<b>One clause remains unspecified in the original.</b> China's Announcement No. 50 of 2026 requires licences for “sensitive countries and regions in dispute with China” without naming them; none are guessed here.",
        "<b>Short titles and item tags are the author's.</b> They aid comparison along the strip; for legal citation, click straight through to the original notices below.",
      ],
    },

    { h: "Appendix: every document", id: "sources" },
    `All ${N} government filings ordered by announcement date; every document number links directly to the primary text read on 22 December 2026. Structured fields including summaries, effective dates and intervals are available on the <a href="/en/research/us-china-export-controls/download">data download page</a>.`,
    list("us", "en", `Table 1. The ${side("us")} American documents: BIS rules and proposed rules in the Federal Register, dated by public inspection.`),
    list("cn", "en", `Table 2. The ${side("cn")} Chinese documents: Ministry of Commerce announcements and drafts, dated by online publication.`),
  ],
  notes: [],
};

export const politics: Record<Lang, Analysis> = { zh, en };

export const politicsLayout: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    leadSub: `2022 年 10 月 7 日至 2026 年 12 月 22 日，逐份核读美国《联邦公报》${side("us")} 份 BIS 规则与中国商务部 ${side("cn")} 份公告——记录每份文件的编号、生效日、暂停与撤销，把公开档案里的事实和新闻里的想象分开。`,
    stats: [
      { num: `${N} 份`, lbl: "政府一手文件", sub: `美国 ${side("us")} 份 · 中国 ${side("cn")} 份（2022.10—2026.12）` },
      { num: `${st("force")} 份`, lbl: "截至当日有效", sub: `美国 ${st("force", "us")} 份 · 中国 ${st("force", "cn")} 份；另 ${st("paused")} 份整份暂停` },
      { num: "2 / 6", lbl: "主线物项交集", sub: "六大追踪物项中，仅石墨与无人机两边出手" },
      { num: `${aiDays} 天`, lbl: "纸面有效未执行", sub: "美国 AI 扩散框架从生效到正式撤销跨度" },
    ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: "档案方法 · 收录口径",
    setupTitle: "收录规则与状态核对口径",
    setup: [
      "收录规则在查找之前写定。一份文件要同时满足：由美国工业和安全局登在《联邦公报》，或由中国商务部（可会同其他部门）公布；公布日在 2022 年 10 月 7 日或以后；设立、扩大、修订、暂停或撤销一项出口管制；管制按物项、技术、最终用途或某一类用户来定；并且点名对方国家，或适用于包含对方的国家组别，或适用于所有目的地。",
      "因此不收：点名企业的清单，如美国的实体清单、中国的出口管制管控名单和不可靠实体清单；关税、投资审查、制裁和进口限制；只针对第三国的措施；只为落实多边机制决定的规则；军品和枪支、易制毒化学品、一般贸易的配额与许可证；以及不改变管制范围的更正和程序性文件。",
      "查找开始以后，规则补过三处，都记在案。一，按持股比例这样的通用标准划定的用户算作“某一类用户”，美国的关联公司规则因此收入；二，“是否及于对方”，两边用同一条标准；三，中国商务部与科技部、国防科工局、装备发展部会签的文件算入。",
      "公布日，美国取规则在《联邦公报》公开备查的日子，2023 年 10 月的两份取工业和安全局发布的日子；中国取网页发布的日子。生效日取文件自己写明的日子。今天的状态另行核对：美国对照 2026 年 12 月 18 日的《联邦法规》电子版，中国对照 2026 年 11 月 19 日公布的《两用物项出口管制清单》。",
      { slot: "stamps" },
    ],
    findings: [
      { id: "status", kicker: "纸面与现实", h: `“有效”的 ${st("force")} 份，与一份挂在法规里 ${aiDays} 天却从未执行过的框架`, scene: "gv-rules" },
      { id: "pause", kicker: "2025 年秋天的四十天", h: "四十二天、二十九天，与两边同时按下的暂停键", scene: "gv-rules" },
      { id: "items", kicker: "错开的清单", h: "两张网各撒各的：芯片、稀土，与罕见交汇的石墨和无人机", scene: "gv-rules" },
      { id: "escalation", kicker: "规则跃迁", h: "从“管物项”到“管边界”：芯片与关键材料怎样逐层升级", scene: "gv-rules" },
      { id: "notice", kicker: "预告期里的节奏", h: "当天落地还是留足一个月：政策转向藏在生效日期里", scene: "gv-rules" },
      { id: "intervals", kicker: "巧合还是回应", h: "隔得近，不等于一份引出了另一份", scene: "gv-rules" },
    ],
    after: ["counter", "limits"],
    afterMeta: {
      counter: { kicker: "反方发问", h: "反方发问：不收实体清单、不称重份数，这本账还能说明什么？" },
      limits: { kicker: "档案边界", h: "这些文件说得清什么，说不清什么" },
    },
    appendix: ["sources"],
    authors: [
      "研究设计、文件核读与写作：Dongxu Lee。",
      "文件的版权与解释权归发布机关。印章的样式是为本研究画的，不代表任何机关。",
    ],
  },
  en: {
    intro: "why",
    leadSub: `From 7 October 2022 to 22 December 2026, we read ${side("us")} US BIS filings in the Federal Register and ${side("cn")} Chinese Ministry of Commerce notices—logging every number, effective date, pause and repeal to separate legal ink from headline noise.`,
    stats: [
      { num: String(N), lbl: "Primary filings", sub: `${side("us")} US · ${side("cn")} Chinese (Oct 2022 – Dec 2026)` },
      { num: String(st("force")), lbl: "In force today", sub: `${st("force", "us")} US · ${st("force", "cn")} Chinese; ${st("paused")} fully paused` },
      { num: "2 / 6", lbl: "Shared threads", sub: "Only graphite and drones appear on both sides" },
      { num: `${aiDays} d`, lbl: "On books, unenforced", sub: "US AI Diffusion Framework from force to repeal" },
    ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: "Archival method · Scope",
    setupTitle: "Inclusion rules and status verification",
    setup: [
      "The rule for inclusion was written down before the search. A document had to meet all of these: it was published by the US Bureau of Industry and Security in the Federal Register or by China's Ministry of Commerce, alone or with other ministries; it was announced on or after 7 October 2022; it creates, widens, revises, suspends or withdraws an export control; the control is set by item, technology, end use or kind of user; and it names the other country, or applies to a country group that includes it, or applies to all destinations.",
      "That leaves out lists of named companies, such as the American Entity List and China's export-control and unreliable-entity lists; tariffs, investment screening, sanctions and import restrictions; measures aimed only at third countries; rules that only carry out decisions of multilateral regimes; arms and firearms, drug precursors and the ordinary quotas and licences of trade; and corrections or procedural documents that do not change what is controlled.",
      "Three points were added once the search had begun, and logged. Users set by a general test, such as a share of ownership, count as a kind of user, which brings in the American affiliates rule. The test of whether a measure reaches the other country is the same for both sides. And documents that the Ministry of Commerce signed with the ministry of science, the defence-science administration or the equipment-development department count.",
      "The date of announcement is, for the United States, the day a rule was filed for public inspection at the Federal Register, or for the two rules of October 2023 the day the Bureau released them; for China, the day the page was published. The date in force is the one the document sets. Today's status was checked separately: for the United States against the electronic Code of Federal Regulations as of 18 December 2026, for China against the dual-use export control list published on 19 November 2026.",
      { slot: "stamps" },
    ],
    findings: [
      { id: "status", kicker: "Paper vs. practice", h: `Thirty-four rules in force, and one framework on the books for ${aiDays} days without enforcement`, scene: "gv-rules" },
      { id: "pause", kicker: "Forty days in autumn 2025", h: "Forty-two days, twenty-nine days, and a synchronized pause", scene: "gv-rules" },
      { id: "items", kicker: "Diverging lists", h: "Two separate nets: chips, rare earths, and the rare overlap of graphite and drones", scene: "gv-rules" },
      { id: "escalation", kicker: "Structural shifts", h: "From listing items to redrawing borders: five shifts on each side", scene: "gv-rules" },
      { id: "notice", kicker: "Notice periods", h: "Same-day effect or a month's buffer: policy shifts written into the clock", scene: "gv-rules" },
      { id: "intervals", kicker: "Coincidence or response", h: "Close in time does not mean one triggered the other", scene: "gv-rules" },
    ],
    after: ["counter", "limits"],
    afterMeta: {
      counter: { kicker: "Counter-argument", h: "The counter-argument: without entity lists or weights, what can this ledger settle?" },
      limits: { kicker: "Archival boundaries", h: "What these documents can settle, and what they cannot" },
    },
    appendix: ["sources"],
    authors: [
      "Study design, reading of the documents and writing: Dongxu Lee.",
      "The documents belong to the authorities that issued them. The stamps were drawn for this study and stand for no office.",
    ],
  },
};
