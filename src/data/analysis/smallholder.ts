/**
 * The smallholder study's analysis: its literature review and statement of significance, retold
 * paper by paper. Every claim about a paper is the study's own reading of it; the study has no
 * empirical results yet, and says so.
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
  dek: "数字技术到了黑土地上，小农户接不接、接到什么程度、靠什么接得住？十篇核心文献逐篇读下来：已经知道的，还不知道的，和这项研究要补的那一块。",
  date: "2026 年 12 月",
  minutes: 14,
  blocks: [
    { h: "问题", id: "why" },
    "数智赋能，指数字技术与智能技术不断渗入经济社会各领域，并在这一过程中重塑其运行逻辑。放到农业农村，它常被寄望为破解“大国小农”难题、推进农业现代化的一个突破口。",
    "东北黑土地是一个更具体的场景。它既牵着生态价值，又连着粮食安全，被称作“耕地中的大熊猫”；黑土地保护早已上升为国家战略。可保护到底成不成，最终要看千家万户小农的实际行动：技术送到了村口，小农户接不接、接到什么程度、又靠什么才接得住？",
    "这项研究还在设计阶段。这一页写的是它的研究现状与研究意义：十篇核心文献已经说明了什么、还没回答什么，以及本研究要补的那一块。",

    { h: "技术怎样到村", id: "supply" },
    "第一条线索从技术供给出发。殷浩栋等给出了较为完整的判断：数字化转型能够变革农业生产方式、催生乡村新业态、创新公共服务供给，可网络基础设施相对滞后、产业数字化偏慢、数字技能教育跟不上，又实实在在地拖了后腿[^2]。",
    "赵春江从技术演进的脉络出发，梳理智慧农业的现状与战略目标，认为以物联网、大数据、人工智能为核心的技术体系，正在长成农业新的增长点[^3]。落到黑土地，孙凝晖等提出用“农业模拟器”把黑土地保护的数据流打通，让生产走向“依靠数据决策、智能农机执行”，为数智技术嵌入黑土地保护勾画了技术路径[^7]。",
    "这些成果回答的是“技术能做什么、该怎样布局”，大多站在技术供给与顶层设计一侧。处在赋能末端、真正要把技术用在自家地里的小农户，在这条线索里多半只是被赋能的对象，讨论还不算充分。",

    { h: "小农户与数字素养", id: "literacy" },
    "小农户是赋能能不能真正落地的关键一环。叶敬忠等提醒，小农户与现代农业发展的有机衔接，才是中国农业现代化的主要矛盾；外部再好的技术或制度，也得回到小农户的现实处境里去检验[^1]。",
    "顺着农户对数字技术的接受与响应这条线索，学界慢慢把数字素养推到了核心变量的位置。苏岚岚、彭艳玲测度了农民数字素养，发现它在不同群体之间分化得相当明显，并显著左右着农民参与乡村数字治理的深度[^4]。杜凤君等借助中国土地经济调查（CLES）数据进一步印证：数字素养会经由缓解信贷约束、强化长期生产决策等路径，推动农户采纳绿色生产行为，而且这种推动对数字环境好、受教育水平高的农户更为管用[^5]。",
    "几项研究指向同一个麻烦：数字鸿沟与经济鸿沟叠在一起，赋能的红利在小农户内部分布得并不均匀。接受程度，于是成了赋能落地绕不开的门槛。",

    { h: "黑土地上的采纳", id: "adoption" },
    "在黑土地保护这一块，农户的技术接受与采纳行为已经有了专门的观察。李文欢、王桂霞以典型黑土区 625 户种植户为样本，发现社会资本与技术认知都能正向推动农户采纳保护性耕作；其中“有用”的认知比“好用”的认知分量更重，而且种植规模不同、年龄不同，农户的响应机制也各不一样[^8]。",
    "尤诗雨等以“梨树模式”为例，识别出经济激励、技术培训、示范带动等因素对采纳意愿的明显影响[^9]。",
    "换句话说，农户要不要响应黑土地保护技术，背后并不只是一本经济账：社会网络、认知水平与外部支持同样在起作用。这也提示，研究数智赋能时，若只把小农户当作对价格与补贴作出反应的个体，会漏掉一半。",

    { h: "什么措施管用", id: "measures" },
    "什么样的措施才能把数智赋能黑土地真正推起来？冯朝睿、徐宏宇把数字乡村建设的困境概括为“三难”：城乡数字鸿沟难弥合、农业数字化转型难推进、乡村数字治理体系难形成，主张从缩小鸿沟、培育素养、完善制度几处协同发力[^6]。",
    "刘晓洁等从区域适宜性评估切入，强调黑土地保护性利用技术模式的推广，得跟当地的自然禀赋、跟农户的实际需求对上号，靠定制化的技术支持与培训才谈得上效果[^10]。",
    "这里透出一个共识：管用的赋能，往往不是把某项技术硬推下去，而是技术、培训、组织与政策的组合拳。可组合拳里哪一拳真起作用、起多大作用，还没有人放在同一套框架里比较过。",

    { h: "三处缺口与本研究", id: "gaps" },
    "梳理下来，数智赋能的技术路径、农户数字素养、黑土地保护技术采纳这几个方向，成果已经相当可观，可深化的余地依然存在。",
    {
      list: [
        "<b>单向的赋能。</b>不少研究把数智赋能默认成一种单向的技术输入，较少从“赋能—响应”的双向互动里去打量小农户自身的能动性。",
        "<b>缺少落地的实证。</b>真正落到黑土地这一具体情境、又盯住小农户接受程度的实证，还比较少见。",
        "<b>措施没有比较。</b>“到底哪些措施真正有效”，至今缺一套系统的机制辨识与比较。",
      ],
      ordered: true,
    },
    "本研究的着力点正在于此：在数智赋能黑土地的框架下，把小农户的接受程度及其影响因素描画清楚，再从中甄别出对赋能确有正向作用的关键措施。",
    { note: "本研究尚处于设计阶段，这一页没有本研究自己的实证结果；实证完成后，结果会补在这里。", title: "研究所处的阶段" },

    { h: "研究意义", id: "significance" },
    { h3: "理论上" },
    "本研究想把数智赋能与小农户响应放进同一个分析框架，补上以往“重技术供给、轻主体响应”的短板。过去的文献，要么在宏观层面论证数智赋能农业有多必要，要么在微观层面盯着农户的技术采纳行为，两头之间始终缺一座桥。本研究选黑土地保护做具体情境，把技术接受与采纳行为的理论嵌进小农户面对赋能时的真实决策，去刻画“赋能—响应”如何双向互动。",
    "这既有助于把小农户的能动性看得更透，也能为数字乡村建设背景下的农户行为研究添一个新的观察角度；围绕兼具生态价值与粮食安全意义的黑土地展开，也能让数智赋能在特定农业情境中的理论解释更加丰满。",
    { h3: "实践上" },
    "把小农户对数智赋能黑土地的接受程度、以及背后的影响因素厘清楚，就能找出赋能落地究竟卡在哪里，免得技术供给与农户需求各说各话。更要紧的是，甄别出那些真正有正向作用的措施，可以为技术推广、培训服务与政策支持提供有的放矢的参考，用更低的成本把赋能效果提上来。",
    "再往远看，让小农户愿意接受、主动用起数智技术，既是小农户与现代农业有机衔接的必经之路，也关系到黑土地保护与粮食安全，对农业绿色转型与乡村振兴而言，分量不轻。",

    { h: "哪些话不能说过头", id: "limits" },
    {
      list: [
        "这一页的每一条结论都是文献的，不是本研究的；本研究还没有收集数据。",
        "对各篇文献的概括出自作者的阅读，难免取舍；引用时请以原文为准。",
        "十篇文献是围绕四个问题选取的代表性研究，不是系统综述，不能据此判断某一方向研究的总体数量或趋势。",
        "各篇实证研究的样本、地区与年份不同，结论不能直接相互比较或推广到全部黑土区。",
      ],
    },

    { h: "文献怎样选、怎样读", id: "reading" },
    "围绕四个问题取代表性的研究：技术怎样到村；小农户的处境与数字素养；黑土地保护技术的采纳；什么措施管用。十篇文献发表于 2018—2025 年。",
    "每篇记下研究对象、证据类型与主要结论，并区分两类：四篇用农户调查数据做实证（苏岚岚、彭艳玲；杜凤君等；李文欢、王桂霞；尤诗雨等），其余是论述、战略研究或区域评估。前一类回答“农户怎样回应”，后一类回答“技术与政策该怎样布局”。两类并排放，缺口就显出来。",
    {
      fig: "literature",
      kind: "chart",
      title: "十篇核心文献，按发表年份与回答的问题。",
      note: "实心为用农户调查数据的实证，空心为论述、战略研究或区域评估；颜色表示视角：技术供给、小农户、措施与制度。",
      alt: "文献图：十篇核心文献按年份 2018—2025 横排，按问题分四行，实心四篇为农户调查实证。",
    },
  ],
  notes: REFS_ZH,
};

const en: Analysis = {
  title: "How smallholders move: the state of research on digital empowerment and smallholder response, and why it matters",
  dek: "When digital tools reach the black soil, do smallholders take them up, how far, and what helps them hold on? Ten core papers read one by one: what is known, what is not, and the gap this study sets out to fill.",
  date: "December 2026",
  minutes: 15,
  blocks: [
    { h: "The question", id: "why" },
    "Digital empowerment means digital and intelligent technologies entering every part of economic and social life and, in doing so, reshaping how it works. In farming and the countryside it is often hoped to break the problem of 'a large country of small farms' and to carry agricultural modernisation forward.",
    "The black soil of Northeast China is a more concrete setting. It carries ecological value and food security at once, and is called 'the giant panda of farmland'; its protection is national strategy. Yet whether protection succeeds depends in the end on what millions of smallholders actually do. The technology has reached the village gate: do smallholders take it up, how far, and what helps them hold on?",
    "This study is still at its design stage. This page sets out its review of the research and why it matters: what ten core papers have shown, what they have not answered, and the gap this study means to fill.",

    { h: "How tools reach the village", id: "supply" },
    "The first line of research starts from supply. Yin and colleagues give a fairly complete assessment: digital transformation can change how farming is done, create new rural businesses and renew public services, while lagging networks, slow digitalisation and too little digital-skills training hold it back [^2].",
    "Zhao Chunjiang traces the technology's development and sets out the state and strategic goals of smart agriculture, seeing a system built on the internet of things, big data and artificial intelligence as a new source of farm growth [^3]. On the black soil, Sun and colleagues propose an 'agricultural simulator' to connect the data flows of conservation, so that farming is 'decided by data and carried out by smart machinery', sketching a technical path for digital tools in black-soil protection [^7].",
    "These studies answer what the technology can do and how it should be laid out, and most stand on the side of supply and top-level design. The smallholder at the far end, who must actually use the tools on their own land, is here mostly the object of empowerment, and still little discussed.",

    { h: "Smallholders and digital literacy", id: "literacy" },
    "Smallholders are the link on which empowerment lands or fails. Ye and colleagues warn that linking smallholders organically with modern agriculture is the main problem of China's farm modernisation; however good a technology or institution from outside, it must be tested against the smallholder's real situation [^1].",
    "Following how farmers accept and respond to digital tools, scholars have moved digital literacy to the centre. Su and Peng measured farmers' digital literacy and found it sharply divided between groups and strongly tied to how deeply farmers take part in digital village governance [^4]. Du and colleagues, using China Land Economic Survey (CLES) data, confirm that digital literacy moves households toward green production by easing credit constraints and strengthening long-term decisions, and that it works better for households with a good digital environment and more schooling [^5].",
    "These studies point to one trouble: the digital divide lies on top of the economic divide, and the gains of empowerment are unevenly spread among smallholders. Acceptance becomes a threshold empowerment cannot avoid.",

    { h: "Adoption on black soil", id: "adoption" },
    "On black-soil conservation, farmers' acceptance and adoption have been studied in their own right. Li and Wang, with a sample of 625 farming households in a typical black-soil area, find that social capital and perception both push adoption of conservation tillage; perceived usefulness weighs more than perceived ease, and the response works differently by farm size and by age [^8].",
    "You and colleagues, taking the Lishu model as their case, identify clear effects of economic incentives, training and demonstration on the willingness to adopt [^9].",
    "In other words, whether farmers respond to conservation techniques is not just a sum of money: social networks, understanding and outside support all play a part. Research on digital empowerment that treats smallholders only as reacting to prices and subsidies will miss half of it.",

    { h: "What measures work", id: "measures" },
    "What measures can carry digital empowerment on the black soil? Feng and Xu sum up the troubles of building the digital village as three 'hards': the urban–rural digital divide is hard to close, farm digitalisation hard to push, digital village governance hard to build; they argue for closing the divide, building literacy and improving institutions together [^6].",
    "Liu and colleagues start from regional suitability, stressing that technical models for the protective use of black soil spread only when they fit local conditions and farmers' needs, with tailored support and training [^10].",
    "A consensus shows through: empowerment that works is seldom one technology pushed down, but a combination of technology, training, organisation and policy. Which part of the combination really works, and how much, no one has yet compared within one frame.",

    { h: "Three gaps and this study", id: "gaps" },
    "Taken together, the work on technical paths, farmers' digital literacy and adoption of black-soil conservation is substantial, and there is still room to go deeper.",
    {
      list: [
        "<b>One-way empowerment.</b> Many studies assume empowerment is a one-way input of technology, and seldom look at smallholders' own agency in a two-way exchange of empowerment and response.",
        "<b>Little grounded evidence.</b> Empirical work set in the black soil that also tracks smallholders' acceptance is still rare.",
        "<b>No comparison of measures.</b> 'Which measures actually work' still lacks a systematic identification and comparison of mechanisms.",
      ],
      ordered: true,
    },
    "That is where this study puts its weight: within the frame of digital empowerment on the black soil, to describe smallholders' acceptance and what shapes it, and from that to pick out the key measures that really help.",
    { note: "This study is at its design stage, and this page holds none of its own empirical results; they will be added here when the work is done.", title: "Where the study stands" },

    { h: "Why it matters", id: "significance" },
    { h3: "For theory" },
    "The study aims to put digital empowerment and smallholder response into one analytical frame, filling the gap left by work that is 'heavy on supply, light on response'. Earlier research either argues at the macro level how necessary digital empowerment is, or follows farmers' adoption behaviour at the micro level, with no bridge between the two. Taking black-soil conservation as the setting, the study builds theories of technology acceptance and adoption into the real decisions smallholders make when empowerment arrives, to describe how empowerment and response interact.",
    "That should show smallholders' agency more clearly and add a new angle to research on farmer behaviour in the building of the digital village; and working on a soil that carries both ecological value and food security should enrich the explanation of digital empowerment in a particular farming setting.",
    { h3: "For practice" },
    "Making clear how far smallholders accept digital empowerment on the black soil, and why, shows where it gets stuck, so that technology supply and farmers' needs stop talking past each other. Above all, picking out the measures that really help gives technology extension, training and policy support a target, and raises the effect at lower cost.",
    "Further ahead, smallholders who are willing to accept and use digital tools are the road by which they join modern agriculture, and matter for black-soil protection and food security; for the green transition of agriculture and rural revitalisation, that weighs a good deal.",

    { h: "What must not be over-read", id: "limits" },
    {
      list: [
        "Every conclusion on this page is the literature's, not this study's; the study has not yet collected data.",
        "The summaries of each paper are the author's reading and involve choices; cite the originals.",
        "The ten papers are representative studies chosen around four questions, not a systematic review, and say nothing about how much research exists in any direction or how it is trending.",
        "The empirical studies differ in sample, region and year, so their conclusions cannot be compared directly or extended to the whole black-soil region.",
      ],
    },

    { h: "How the papers were chosen and read", id: "reading" },
    "Representative studies were taken for four questions: how the technology reaches the village; smallholders' situation and digital literacy; adoption of black-soil conservation; and which measures work. The ten papers appeared between 2018 and 2025.",
    "For each, the subject, the kind of evidence and the main conclusion were noted, and two kinds kept apart: four are empirical studies on farm-household survey data (Su and Peng; Du et al.; Li and Wang; You et al.); the rest are arguments, strategy studies or regional assessments. The first kind answers how farmers respond; the second, how technology and policy should be laid out. Set side by side, they show the gaps.",
    {
      fig: "literature",
      kind: "chart",
      title: "Ten core papers, by year and by the question they answer.",
      note: "Solid dots are empirical studies on farm-household survey data; hollow ones arguments, strategy studies or regional assessments. Colour shows the vantage: supply, smallholder, or measures and institutions.",
      alt: "Literature chart: ten core papers by year, 2018–2025, in four rows by question; the four solid dots are survey-based empirical studies.",
    },
  ],
  notes: REFS_EN,
};

export const smallholder: Record<Lang, Analysis> = { zh, en };
