/**
 * The smallholder study's analysis: a literature-review & research-design essay laying out ten
 * core papers (2018–2025) before fieldwork begins. Every claim about a paper is this study's own
 * reading; no empirical results of our own exist yet, and the text says so plainly.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis } from "./types";

const REFS_ZH = [
  "叶敬忠, 豆书龙, 张明皓. 小农户和现代农业发展：如何有机衔接？[J]. 中国农村经济, 2018(11): 64-79.",
  "殷浩栋, 霍鹏, 汪三贵. 农业农村数字化转型：现实表征、影响机理与推进策略[J]. 改革, 2020(12): 48-56.",
  "赵春江. 智慧农业发展现状及战略目标研究[J]. 智慧农业, 2019, 1(1): 1-7.",
  "苏岚岚, 彭艳玲. 农民数字素养、乡村精英身份与乡村数字治理参与[J]. 农业技术经济, 2022(1): 34-50.",
  "杜凤君, 赵晓颖, 郑军, 等. 数字素养能否促进农户绿色生产？——基于 CLES 数据[J]. 世界农业, 2023(10): 97-109.",
  "冯朝睿, 徐宏宇. 当前数字乡村建设的实践困境与突破路径[J]. 云南师范大学学报（哲学社会科学版）, 2021, 53(5): 93-102.",
  "孙凝晖, 张玉成, 王竑晟, 等. 农业模拟器：用智能技术打通黑土地保护的数据流[J]. 中国科学院院刊, 2021, 36(10): 1165-1174.",
  "李文欢, 王桂霞. 社会资本、技术认知对黑土区农户保护性耕作技术采纳行为的影响[J]. 中国生态农业学报, 2022, 30(10): 1675-1686.",
  "尤诗雨, 郎宇, 王桂霞. 农户黑土地保护性耕作技术采纳意愿及影响因素分析——以“梨树模式”为例[J]. 中国农机化学报, 2024, 45(6): 264-269.",
  "刘晓洁, 辛良杰, 麻吉亮, 等. 黑土地保护性利用技术模式的区域适宜性评估与推广机制研究[J]. 中国科学院院刊, 2025, 40(11): 2049-2060.",
];

// the English page lists the same papers, with the titles translated in brackets
const REFS_EN = [
  "Ye Jingzhong, Dou Shulong, Zhang Minghao (2018). Smallholders and modern agricultural development: How to link them organically? <i>China Rural Economy</i>, 2018(11), 64–79 (in Chinese).",
  "Yin Haodong, Huo Peng, Wang Sangui (2020). Digital transformation of agriculture and rural areas: Features, mechanisms and strategies. <i>Reform</i>, 2020(12), 48–56 (in Chinese).",
  "Zhao Chunjiang (2019). The development status and strategic goals of smart agriculture. <i>Smart Agriculture</i>, 1(1), 1–7 (in Chinese).",
  "Su Lanlan, Peng Yanling (2022). Farmers' digital literacy, rural elite status and participation in digital village governance. <i>Journal of Agrotechnical Economics</i>, 2022(1), 34–50 (in Chinese).",
  "Du Fengjun, Zhao Xiaoying, Zheng Jun, et al. (2023). Can digital literacy promote farmers' green production? Evidence from CLES data. <i>World Agriculture</i>, 2023(10), 97–109 (in Chinese).",
  "Feng Chaorui, Xu Hongyu (2021). Practical difficulties and ways forward in building the digital village. <i>Journal of Yunnan Normal University (Humanities and Social Sciences)</i>, 53(5), 93–102 (in Chinese).",
  "Sun Ninghui, Zhang Yucheng, Wang Hongsheng, et al. (2021). Agricultural simulator: Connecting the data flow of black-soil protection with intelligent technology. <i>Bulletin of the Chinese Academy of Sciences</i>, 36(10), 1165–1174 (in Chinese).",
  "Li Wenhuan, Wang Guixia (2022). Effects of social capital and technology cognition on farmers' adoption of conservation tillage in the black-soil region. <i>Chinese Journal of Eco-Agriculture</i>, 30(10), 1675–1686 (in Chinese).",
  "You Shiyu, Lang Yu, Wang Guixia (2024). Farmers' willingness to adopt conservation tillage on black soil and its determinants: The Lishu model. <i>Journal of Chinese Agricultural Mechanization</i>, 45(6), 264–269 (in Chinese).",
  "Liu Xiaojie, Xin Liangjie, Ma Jiliang, et al. (2025). Regional suitability and promotion mechanisms of technical models for the protective use of black soil. <i>Bulletin of the Chinese Academy of Sciences</i>, 40(11), 2049–2060 (in Chinese).",
];

const zh: Analysis = {
  title: "小农何以行：数智赋能与小农户响应的研究现状与研究意义",
  dek: "无人机、传感器与智能农机已经开到了黑土地的村口，小农户接不接、接到什么程度、靠什么才接得住？十篇核心文献逐篇摊开在书桌上：已经知道的，还不知道的，和这项研究准备补上的那一块。",
  date: "2026 年 12 月",
  minutes: 13,
  blocks: [
    { h: "开到村口的工具", id: "why" },
    "卫星遥感、物联网传感器与智能农机，正一步步开进中国的田间地头。这套以数字与智能工具重塑耕作逻辑的“数智赋能”，被很多人视作破解“大国小农”困局、衔接小农户与现代农业的一把新钥匙。",
    "放进东北黑土地，这道题的分量立刻沉了下来。",
    "黑土地常被称为“耕地中的大熊猫”，一头拴着生态底线，一头拴着国家粮仓。可图纸上的技术方案再严密，落到地里成与不成，最终仍取决于千家万户小农的真实选择——当工具真正摆在村口，他们接不接、用到哪一步、又靠什么才接得住？",
    "这项研究尚处于设计阶段，还未进入田野采集数据。下面记录的是动身之前的一轮书桌盘点：十篇发表于 2018—2025 年的代表性文献已经讲清了什么、空在哪里，以及我们准备在哪个空位里落笔。",

    { h: "技术怎样到村", id: "supply" },
    "翻开第一摞卡片，几乎所有作者都站在技术供给这一边。殷浩栋等人的判断颇具代表性：数字化转型能改写农业生产方式、催生新业态、重塑乡村公共服务，可网络底座滞后、产业数字化偏慢、数字技能培训缺口，又实打实地拖着后腿[^2]。",
    "赵春江沿着技术演进梳理了智慧农业的现状与目标，指出物联网、大数据与人工智能正在成为农业新的增长点[^3]。具体到东北黑土，孙凝晖等提出用“农业模拟器”打通保护数据流，让黑土地走向“依靠数据决策、智能农机执行”，画出了一条相当清晰的技术嵌入路线[^7]。",
    { slot: "road" },
    "这些研究回答的是“工具能干什么、蓝图该怎么画”。但站在整条链条最末端、要真金白银把工具搬进自家地里的小农户，在这摞文献里多半只是被赋能的对象，很少真正开口说话。",

    { h: "小农户与数字素养", id: "literacy" },
    "小农户接不住，再好的技术也只能停在村口。叶敬忠等早就提醒：小农户与现代农业如何有机衔接，才是中国农业现代化的主要矛盾——任何外来技术或制度，最终都要回到小农户的现实处境里过筛子[^1]。",
    "顺着农户如何回应数字工具追下去，学界逐渐把“数字素养”推到核心位置。苏岚岚与彭艳玲的测度显示，农民数字素养在不同群体间分化剧烈，并直接拉开了参与乡村数字治理的深浅[^4]。杜凤君等基于中国土地经济调查（CLES）数据的实证进一步说明，数字素养能通过缓解信贷约束、强化长期决策推动农户转向绿色生产——但这种推力对本身数字环境好、受教育程度高的农户明显更有效[^5]。",
    "几项研究指向同一个麻烦：数字鸿沟与经济鸿沟叠在一起，赋能的红利在小农户内部分布得并不均匀。",
    "接受程度，于是成了赋能落地绕不开的门槛。",

    { h: "黑土地上的采纳", id: "adoption" },
    "把视野收窄到黑土地保护，田头调查呈现出更立体的农民画像。李文欢、王桂霞在典型黑土区调查了 <b>625 户</b>种植户，发现社会资本与技术认知都在正向推动保护性耕作的采纳；而且在不同经营规模、不同年龄段的农户身上，起作用的路径并不一样[^8]。尤诗雨等以“梨树模式”为样本，则清晰识别出经济激励、技术培训与示范带动对采纳意愿的拉动[^9]。",
    {
      side: "在李文欢、王桂霞（2022）的 625 户样本里，农户觉得一项耕作技术<b>“有用”</b>，分量明显重于觉得它<b>“好用”</b>。操作界面顺不顺手只是其次，能不能稳住收成、省下人工、看得见账面回报，才决定农民愿不愿意把手伸出去。",
      title: "为什么“有用”比“好用”更重",
    },
    "换句话说，黑土地上要不要换一种耕法，从来不只是一本补贴账：村里的熟人网络、对风险的判断、有没有人手把手带，全在天平上。研究数智赋能时，如果只把小农户当成对价格和补贴作反应的经济人，一定会漏掉最要紧的一半。",

    { h: "什么措施管用", id: "measures" },
    "既然单靠下发工具走不通，什么措施才推得动？冯朝睿、徐宏宇把数字乡村的现实梗阻归为“三难”——城乡数字鸿沟难弥合、农业数字化转型难推进、乡村数字治理体系难形成，主张弥合鸿沟、培育素养与完善制度同步推进[^6]。",
    "刘晓洁等从区域适宜性切入，强调黑土地保护模式必须和各地自然禀赋、农户真实需求严丝合缝，配以定制化技术支持与培训才谈得上实效[^10]。",
    "十篇文献读到这里，浮出一个几乎一致的共识：管用的赋能，得靠技术、培训、组织与政策打一套组合拳。可其中哪一拳真起作用、起多大作用，这十篇里还没有一篇放在同一套框架里比较过。",

    { h: "三处空白，和我们要补的那一块", id: "gaps" },
    "把四摞卡片并排摆开，技术路径、数字素养、保护性耕作采纳各自已有扎实积累，但交界处仍有三道显眼的空隙：",
    {
      list: [
        "<b>单向的赋能假设。</b>多数研究默认技术是自上而下单向输入的，较少在“赋能—响应”的双向拉扯里打量小农户自身的能动性。",
        "<b>紧扣黑土地与数智工具的微观实证偏少。</b>真正同时落到黑土情境、又盯住小农户对数智工具接受程度的田野证据仍不多见。",
        "<b>组合拳缺少同框比较。</b>“哪些措施真正有效”常被笼统提及，却缺少把各项措施放进同一套实证框架里辨识比重的检验。",
      ],
      ordered: true,
    },
    "这正是本研究打算落笔的位置：在数智赋能黑土地的具体框架里，先把小农户的接受程度与关键卡点描画清楚，再逐项甄别真正起正向作用的赋能措施。",
    { note: "本研究尚处于设计阶段，这一页没有本研究自己的实证结果；田野调查与实证完成后，结果会补在这里。", title: "研究所处的阶段" },

    { h: "为什么值得补这一块", id: "significance" },
    {
      contrast: {
        left: {
          tag: "理论上 · 在供给与响应之间架桥",
          head: "把单向输入改写为双向互动",
          body: "一头是宏观层的技术蓝图，一头是微观田头的耕作抉择，中间缺一座连起“技术赋能”与“主体响应”的桥。把技术接受理论放进黑土地小农户的真实权衡里，才能说清工具与人如何彼此塑造。",
        },
        right: {
          tag: "实践上 · 找准卡点，避免错位",
          head: "让培训、补贴与示范落到刀刃上",
          body: "农技推广最贵的浪费往往不是缺硬件，而是供给热情与农户需求错位。分清卡在成本、认知、信任还是配套服务，把真正有效的措施从组合拳里挑出来，才能让小农户成为黑土地保护的主角。",
        },
      },
    },

    { h: "哪些话不能说过头", id: "limits" },
    "这一页里的每一条结论都来自既有文献，不是本研究的实证发现——我们尚未进入田野收集一手数据。此外，这十篇文献是围绕四个核心问题选取的代表性研究，并非穷尽式的系统综述，不能拿来推算某个研究方向的发文总量或整体趋势。",
    "各篇实证研究的抽样地区、样本结构与调查年份各不相同，结论不能直接横向拼接，也不能简单外推至整个东北黑土区。对各篇文献的概括出自作者阅读，引用请以原文为准。",

    { h: "文献怎样选、怎样读", id: "reading" },
    "围绕四个问题取代表性研究：技术怎样到村；小农户的处境与数字素养；黑土地保护技术的采纳；什么措施管用。十篇文献发表于 2018—2025 年。",
    "每篇记录研究对象、证据类型与核心结论，并将两类文献分开对照：四篇基于农户调查数据的实证研究（苏岚岚、彭艳玲；杜凤君等；李文欢、王桂霞；尤诗雨等），其余六篇为论述、战略研判或区域评估。前一类回答“农户怎样回应”，后一类回答“技术与政策该怎样布局”。两类并排放在书桌上，空白处自然就露了出来。",
  ],
  notes: REFS_ZH,
};

const en: Analysis = {
  title: "How smallholders move: the state of research on digital empowerment and smallholder response, and why it matters",
  dek: "Drones, sensors and smart tractors have reached the edge of Northeast China's black soil. Do smallholders take them up, how far, and what makes them stick? Ten core papers laid out on one desk: what is known, what is missing, and the empty slot this study plans to fill.",
  date: "December 2026",
  minutes: 14,
  blocks: [
    { h: "Tools at the village gate", id: "why" },
    "Remote sensing, field sensors, and smart machinery are steadily arriving at China’s village gates. Many look to this “digital empowerment”—digital and intelligent tools reshaping how farms operate—as a new lever for bridging smallholders and modern agriculture.",
    "Set on Northeast China's black soil, the stakes sharpen immediately.",
    "Known as “the giant panda of farmland,” black soil anchors both ecology and national grain security. Yet no technical blueprint succeeds on paper alone; on the ground it turns on what households actually do once the machinery reaches the lane—whether they take it up, how far, and what makes it stick.",
    "This study is still at its design stage, before fieldwork begins. What follows is the desk audit behind that design: what ten representative papers from 2018–2025 have established, where the blank spot sits, and why we plan to work there.",

    { h: "How tools reach the village", id: "supply" },
    "The first stack of cards looks out from the supply side. Yin and colleagues offer a broad frame: digital transformation can remake production, spark rural enterprises, and modernize public services, yet lagging networks, slow industrial uptake, and scarce digital training steadily hold it back [^2].",
    "Zhao Chunjiang maps the trajectory and goals of smart agriculture, casting the internet of things, big data, and AI as farm growth’s next engine [^3]. On the black soil itself, Sun and colleagues propose an “agricultural simulator” to wire conservation data end to end—moving toward farming “decided by data and carried out by smart machinery” [^7].",
    { slot: "road" },
    "These papers answer what the technology can do and how infrastructure ought to be laid out. The smallholder standing at the far end of the chain—the person who must pay for and run the tools on real plots—mostly appears as an object to be empowered, rarely as an actor with a vote.",

    { h: "Smallholders and digital literacy", id: "literacy" },
    "If smallholders cannot absorb the tools, supply stops at the village gate. Ye and colleagues remind us that linking smallholders organically to modern agriculture remains the central tension of China’s farm transition: every outside tool or policy must pass the test of smallholder reality [^1].",
    "Tracing how farmers respond has pushed digital literacy to centre stage. Su and Peng measured rural digital literacy and found sharp stratification across groups, strongly shaping how deeply farmers participate in digital village governance [^4]. Using China Land Economic Survey (CLES) data, Du and colleagues confirm that digital literacy nudges households toward green production by easing credit constraints and lengthening planning horizons—yet the effect lands strongest on better-educated households already living in richer digital environments [^5].",
    "Together they point to an uncomfortable layering: the digital divide sits right atop the economic divide, distributing the gains unevenly across rural households.",
    "Acceptance becomes a threshold empowerment cannot avoid.",

    { h: "Adoption on black soil", id: "adoption" },
    "Zoom in on black-soil conservation and field surveys sketch a richer farmer than textbook price models assume. Surveying <b>625 households</b> in a typical black-soil zone, Li and Wang found that both social capital and technology cognition drive adoption of conservation tillage, with distinct mechanisms across farm sizes and age cohorts [^8]. Studying the “Lishu model,” You Shiyu and colleagues likewise documented clear boosts from financial incentives, hands-on training, and local demonstrations [^9].",
    {
      side: "In Li and Wang’s (2022) 625-household black-soil survey, <b>perceived usefulness</b> outweighed <b>perceived ease of use</b>. Whether a tool looks slick matters far less than whether it visibly protects yield, saves labour, and pays back on the household ledger.",
      title: "Why “useful” outweighs “easy”",
    },
    "In short, adopting conservation practices is never a pure subsidy calculation: neighbourhood networks, trust, and practical coaching sit right beside price. Research on digital empowerment that treats smallholders only as reacting to prices and subsidies will miss something essential.",

    { h: "What measures work", id: "measures" },
    "If pushing hardware alone stalls, what moves the needle? Feng and Xu frame digital-village construction around “three difficulties”—closing the urban–rural digital divide, advancing farm digitalisation, and building digital governance—calling for coordinated gains in access, literacy, and institutions [^6].",
    "Liu and colleagues approach from regional suitability, stressing that black-soil conservation models spread only when tailored to local natural endowments and real household demand through customized technical support and training [^10].",
    "Across all ten cards, one consensus stands out: effective empowerment requires a coordinated package of technology, training, organization, and policy. None of these ten papers compares, within one frame, which part of the combination really works, and how much.",

    { h: "Three gaps—and the slot this study plans to fill", id: "gaps" },
    "Set all four stacks on one table and the mature literature still leaves three clear openings:",
    {
      list: [
        "<b>One-way empowerment.</b> Too many accounts treat digital tools as a one-way push from above, under-examining smallholder agency inside a two-way exchange of empowerment and response.",
        "<b>Thin black-soil empirical evidence.</b> Field studies anchored simultaneously in Northeast black-soil conservation and smallholder acceptance of digital tools remain scarce.",
        "<b>Untested packages.</b> Everyone endorses a “mix of measures,” yet systematic side-by-side comparison of which levers actually drive uptake is still missing.",
      ],
      ordered: true,
    },
    "That empty intersection is where this study sets its sights: mapping smallholders’ actual acceptance and bottlenecks on the black soil, then testing which support measures genuinely move adoption.",
    { note: "This study is at its design stage, and this page holds none of its own empirical results; they will be added here once fieldwork and analysis are complete.", title: "Where the study stands" },

    { h: "Why filling that slot matters", id: "significance" },
    {
      contrast: {
        left: {
          tag: "For theory · Bridging supply and response",
          head: "From one-way input to two-way exchange",
          body: "Macro papers argue how digital systems should be built; micro field surveys watch why a household adopts or declines a tillage method. Grounding acceptance theory in black-soil trade-offs connects the two halves.",
        },
        right: {
          tag: "For practice · Finding where delivery stalls",
          head: "Aiming training, subsidies, and demos accurately",
          body: "The costliest waste in farm extension is rarely missing hardware—it is supply pushing past household demand. Separating cost, literacy, trust, and service bottlenecks lets support hit what actually works.",
        },
      },
    },

    { h: "What must not be over-read", id: "limits" },
    "Every empirical finding cited on this page belongs to the ten reviewed papers, not to this study—no new field data have been collected yet. The ten works are representative readings chosen around four questions rather than a systematic review, and cannot measure overall publication volume or trends.",
    "Because the four survey-based papers differ in region, sample frame, and year, their numbers cannot be compared directly or generalized to the entire black-soil belt. Each summary reflects the author’s reading; cite the original papers.",

    { h: "How the papers were chosen and read", id: "reading" },
    "Representative studies were selected around four questions: how technology reaches the village, smallholders’ situation and digital literacy, adoption of black-soil conservation, and which measures work. The ten papers appeared between 2018 and 2025.",
    "For each paper we noted its subject, evidence type, and main finding, keeping two groups separate: four empirical household-survey studies (Su and Peng; Du et al.; Li and Wang; You et al.) and six strategy, argument, or regional-assessment papers. The first kind answers how farmers respond; the second, how technology and policy should be laid out. Laid side by side on one desk, the blank slot shows itself.",
  ],
  notes: REFS_EN,
};

export const smallholder: Record<Lang, Analysis> = { zh, en };
