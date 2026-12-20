/**
 * The smallholder study, at the stage of its literature review: what ten core papers establish
 * about digital tools reaching smallholders on Northeast China's black soil, and what they leave
 * open. Every finding here is the literature's, retold from the study's own review; none is an
 * empirical result of this study, which has not yet collected its data.
 */
import type { DotGroup, Study, Tone } from "../research";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });

export const smallholder: Study = {
  slug: "smallholder-response",
  field: "social",
  topic: "rural",
  date: "2026-12-20",
  cover: { scene: "sh-adoption", tone: "cactus" },
  pages: ["overview", "analysis"],
  crowd: "folk",
  title: { zh: "小农何以行：数智赋能与小农户的响应", en: "How smallholders move: digital tools and the farmers who receive them" },
  dek: {
    zh: "数字技术到了黑土地上，小农户接不接、接到什么程度、靠什么接得住：十篇核心文献读下来，已经知道的，还不知道的，和这项研究要补的那一块。",
    en: "When digital tools reach the black soil, do smallholders take them up, how far, and what helps them hold on? Ten core papers: what is known, what is not, and the gap this study sets out to fill.",
  },
  period: { zh: "2026 年 · 研究设计阶段", en: "2026 · Design stage" },
  hero: [
    {
      text: { zh: "数智赋能的研究，多半站在技术供给一侧。", en: "Most research on digital empowerment stands on the side of supplying the technology." },
      from: { zh: "发现 01 · 技术供给", en: "Finding 01 · Supply" },
    },
    {
      text: { zh: "小农户接不接受、接受到什么程度，直接关系到赋能的成效。", en: "Whether smallholders accept it, and how far, decides what empowerment achieves." },
      from: { zh: "发现 02 · 接受程度", en: "Finding 02 · Acceptance" },
    },
    {
      text: { zh: "数字鸿沟与经济鸿沟叠在一起，红利在小农户之间分得并不均匀。", en: "The digital divide lies on top of the economic one, and the gains are shared unevenly among smallholders." },
      from: { zh: "发现 02 · 数字素养", en: "Finding 02 · Digital literacy" },
    },
    {
      text: { zh: "要不要采用保护性耕作，背后不只是一本经济账。", en: "Whether to take up conservation tillage is not only a matter of money." },
      from: { zh: "发现 03 · 黑土地", en: "Finding 03 · Black soil" },
    },
    {
      text: { zh: "“有用”的认知，比“好用”的认知分量更重。", en: "Believing a technique is useful weighs more than believing it is easy." },
      from: { zh: "发现 03 · 认知", en: "Finding 03 · Perception" },
    },
    {
      text: { zh: "管用的赋能往往不是一项技术硬推下去，而是一套组合拳。", en: "Empowerment that works is seldom one technology pushed down; it is a combination of measures." },
      from: { zh: "发现 04 · 措施", en: "Finding 04 · Measures" },
    },
  ],
  intro: {
    before: { zh: "这项研究先把", en: "This study began by reading" },
    count: "10",
    after: { zh: "篇核心文献逐篇读过：从技术怎样到村，一直读到小农户怎样回应。", en: "core papers one by one, from how the technology reaches the village to how smallholders answer it." },
    tail: { zh: "下面是文献告诉我们的，和它还没回答的。", en: "Here is what the literature shows, and what it has not yet answered." },
  },
  dots: {
    caption: {
      zh: "每个点是一篇核心文献，按它回答的问题归堆；颜色表示它站在哪一侧看问题：技术供给、小农户，还是措施与制度。",
      en: "Each dot is one core paper, grouped by the question it answers. Colour shows the side it looks from: supplying the technology, the smallholder, or measures and institutions.",
    },
    unit: "篇",
    key: [
      { tone: "sky", label: { zh: "技术供给一侧", en: "The supply side" } },
      { tone: "olive", label: { zh: "小农户一侧", en: "The smallholder's side" } },
      { tone: "kraft", label: { zh: "措施与制度", en: "Measures and institutions" } },
    ],
    groups: [
      C("技术怎样到村", "How tools reach the village", 3, "sky"),
      C("小农户与数字素养", "Smallholders and digital literacy", 3, "olive"),
      C("黑土地上的采纳", "Adoption on black soil", 2, "olive"),
      C("什么措施管用", "What measures work", 2, "kraft"),
    ],
  },
  findings: [
    {
      id: "supply-side",
      more: "supply",
      scene: "sh-supply",
      title: { zh: "数智赋能的研究，多半站在技术供给一侧", en: "Most research on digital empowerment stands on the supply side" },
      deck: [
        {
          quote: { zh: "数字化转型能够变革农业生产方式、催生乡村新业态、创新公共服务供给。", en: "Digital transformation can change how farming is done, give rise to new rural businesses and renew how public services are delivered." },
          source: { zh: "研究现状 · 引殷浩栋等（2020）", en: "Literature review · after Yin et al. (2020)" },
        },
        {
          quote: { zh: "用“农业模拟器”把黑土地保护的数据流打通，让生产走向“依靠数据决策、智能农机执行”。", en: "An 'agricultural simulator' to connect the data flows of black-soil conservation, so that farming is 'decided by data and carried out by smart machinery'." },
          source: { zh: "研究现状 · 引孙凝晖等（2021）", en: "Literature review · after Sun et al. (2021)" },
        },
        {
          quote: { zh: "这些成果大多站在技术供给与顶层设计一侧，对处在赋能末端的小农户，讨论还不算充分。", en: "Most of this work stands on the side of technology supply and top-level design; the smallholder at the far end of empowerment is still little discussed." },
          source: { zh: "研究现状 · 第一段", en: "Literature review · paragraph 1" },
        },
      ],
      body: [
        {
          zh: "数智赋能，指数字技术与智能技术渗入经济社会各领域、并重塑其运行逻辑。放到农业农村，它常被寄望为破解“大国小农”难题的突破口：数字化转型能变革生产方式、催生新业态、创新公共服务，可网络基础设施滞后、产业数字化偏慢、数字技能教育跟不上，又实实在在地拖了后腿。",
          en: "Digital empowerment means digital and intelligent technologies entering every part of economic and social life and reshaping how it works. In farming and the countryside it is often hoped to break the problem of 'a large country of small farms': digital transformation can change production, create new businesses and renew public services, while lagging networks, slow digitalisation and too little digital-skills training hold it back.",
        },
        {
          zh: "技术演进的脉络也很清楚：以物联网、大数据、人工智能为核心的智慧农业，正在长成农业新的增长点；具体到黑土地，有人提出用“农业模拟器”打通保护的数据流，让生产走向数据决策、智能农机执行。",
          en: "The technical line is clear as well. Smart agriculture built on the internet of things, big data and artificial intelligence is growing into a new source of farm growth; for the black soil in particular, an 'agricultural simulator' has been proposed to connect the data of conservation, so that decisions come from data and smart machines carry them out.",
        },
        {
          zh: "这些研究回答的是“技术能做什么、该怎样布局”。处在赋能末端、真正要把技术用在自家地里的小农户，在这条线索里大多只是被赋能的对象，很少作为会选择、会讨价还价、也会拒绝的一方出场。",
          en: "These studies answer what the technology can do and how it should be laid out. The smallholder at the far end, who must actually use it on their own land, appears in this line mostly as the object of empowerment, rarely as a party who chooses, bargains and sometimes refuses.",
        },
      ],
      figure: {
        name: "literature",
        w: 1120,
        h: 800,
        alt: {
          zh: "文献图：十篇核心文献按发表年份（2018—2025）横排，按回答的问题分四行：技术怎样到村（2019、2020、2021）、小农户与数字素养（2018、2022、2023）、黑土地上的采纳（2022、2024）、什么措施管用（2021、2025）。圆点颜色表示视角：技术供给、小农户、措施与制度；空心为论述或评估，实心为用农户调查数据的实证。",
          en: "Literature chart: ten core papers placed by year of publication (2018–2025) across, in four rows by the question they answer: how tools reach the village (2019, 2020, 2021), smallholders and digital literacy (2018, 2022, 2023), adoption on black soil (2022, 2024), what measures work (2021, 2025). Dot colour shows the vantage: supply, smallholder, or measures and institutions; hollow dots are reviews or assessments, solid ones empirical work on farm-household survey data.",
        },
      },
    },
    {
      id: "literacy",
      more: "literacy",
      scene: "sh-literacy",
      title: { zh: "数字素养在小农户之间分化，红利分得并不均匀", en: "Digital literacy divides smallholders, and the gains are shared unevenly" },
      deck: [
        {
          quote: { zh: "小农户与现代农业发展的有机衔接，才是中国农业现代化的主要矛盾。", en: "Linking smallholders organically with modern agriculture is the main problem of China's farm modernisation." },
          source: { zh: "研究现状 · 引叶敬忠等（2018）", en: "Literature review · after Ye et al. (2018)" },
        },
        {
          quote: { zh: "农民数字素养在不同群体之间分化得相当明显，并显著左右着农民参与乡村数字治理的深度。", en: "Farmers' digital literacy differs sharply between groups and strongly shapes how deeply they take part in digital village governance." },
          source: { zh: "研究现状 · 引苏岚岚、彭艳玲（2022）", en: "Literature review · after Su & Peng (2022)" },
        },
        {
          quote: { zh: "数字鸿沟与经济鸿沟叠在一起，赋能的红利在小农户内部分布得并不均匀。", en: "The digital divide lies on top of the economic divide, and the gains of empowerment are unevenly spread among smallholders." },
          source: { zh: "研究现状 · 第二段", en: "Literature review · paragraph 2" },
        },
      ],
      body: [
        {
          zh: "小农户是赋能能不能落地的关键一环。叶敬忠等提醒，小农户与现代农业发展的有机衔接才是农业现代化的主要矛盾：外部再好的技术或制度，也得回到小农户的现实处境里去检验。",
          en: "Smallholders are the link on which empowerment lands or fails. Ye and colleagues warn that linking smallholders with modern agriculture is the main problem of farm modernisation: however good a technology or institution from outside, it has to be tested against the smallholder's actual situation.",
        },
        {
          zh: "顺着农户接受与响应这条线索，数字素养被推到了核心变量的位置。苏岚岚、彭艳玲测度了农民数字素养，发现它在不同群体之间分化明显，并显著影响农民参与乡村数字治理的深度；杜凤君等用中国土地经济调查（CLES）数据印证，数字素养经由缓解信贷约束、强化长期生产决策等路径，推动农户采纳绿色生产行为，而且对数字环境好、受教育水平高的农户更管用。",
          en: "Following the line of how farmers accept and respond, digital literacy has moved to the centre. Su and Peng measured farmers' digital literacy and found it sharply divided between groups and strongly tied to how far farmers take part in digital village governance. Du and colleagues, with China Land Economic Survey (CLES) data, confirm that digital literacy moves households toward green production by easing credit constraints and strengthening long-term decisions, and that it works better where the digital environment is good and schooling is higher.",
        },
        {
          zh: "几项研究指向同一个麻烦：越是本来就有条件的农户，越能从数字技术里得到好处。接受程度于是成了赋能落地绕不开的门槛，而门槛的高低，在小农户之间并不一样。",
          en: "These studies point to the same trouble: the households already better placed gain most from digital tools. Acceptance becomes a threshold empowerment cannot avoid, and its height differs from one smallholder to the next.",
        },
      ],
    },
    {
      id: "not-just-money",
      more: "adoption",
      scene: "sh-adoption",
      title: { zh: "要不要采用保护性耕作，不只是一本经济账", en: "Taking up conservation tillage is not only a matter of money" },
      deck: [
        {
          quote: { zh: "社会资本与技术认知都能正向推动农户采纳保护性耕作，其中“有用”的认知比“好用”的认知分量更重。", en: "Social capital and how farmers perceive a technique both push them toward conservation tillage, and seeing it as useful weighs more than seeing it as easy." },
          source: { zh: "研究现状 · 引李文欢、王桂霞（2022），625 户种植户", en: "Literature review · after Li & Wang (2022), 625 households" },
        },
        {
          quote: { zh: "经济激励、技术培训、示范带动等因素，对采纳意愿有明显影响。", en: "Economic incentives, technical training and demonstration all clearly affect the willingness to adopt." },
          source: { zh: "研究现状 · 引尤诗雨等（2024），“梨树模式”", en: "Literature review · after You et al. (2024), the Lishu model" },
        },
        {
          quote: { zh: "农户要不要响应黑土地保护技术，背后并不只是一本经济账，社会网络、认知水平与外部支持同样在起作用。", en: "Whether farmers respond to black-soil conservation is not just a sum of money: social networks, understanding and outside support all play a part." },
          source: { zh: "研究现状 · 第三段", en: "Literature review · paragraph 3" },
        },
      ],
      body: [
        {
          zh: "黑土地保护这一块，农户的技术接受与采纳已有专门的观察。李文欢、王桂霞用典型黑土区 625 户种植户做样本：社会资本与技术认知都正向推动农户采纳保护性耕作，“有用”的认知比“好用”的认知分量更重；而且种植规模不同、年龄不同，农户的响应机制也各不一样。",
          en: "On black-soil conservation, how farmers accept and adopt techniques has been studied in its own right. Li and Wang, with 625 farming households in a typical black-soil area, find that social capital and perception both push adoption of conservation tillage, that perceived usefulness weighs more than perceived ease, and that the response works differently by farm size and by age.",
        },
        {
          zh: "尤诗雨等以吉林“梨树模式”为例，识别出经济激励、技术培训、示范带动对采纳意愿的明显影响。邻居用了、示范田看得见、有人手把手教，常常比补贴的数额更能让人下决心。",
          en: "You and colleagues, taking the Lishu model in Jilin as their case, identify clear effects of economic incentives, training and demonstration on the willingness to adopt. A neighbour who has tried it, a demonstration field one can see and someone to show how often decide more than the size of a subsidy.",
        },
        {
          zh: "换句话说，小农户的响应是一个嵌在社会网络与认知里的决定。把赋能只当作价格或补贴问题，会漏掉一半。",
          en: "In other words, a smallholder's response is a decision embedded in social networks and in how the technique is understood. To treat empowerment only as a matter of prices or subsidies misses half of it.",
        },
      ],
    },
    {
      id: "combination",
      more: "measures",
      scene: "sh-measures",
      title: { zh: "管用的赋能是一套组合拳；哪一拳真起作用，还没人比过", en: "Empowerment that works is a combination of measures, and no one has yet compared which of them count" },
      deck: [
        {
          quote: { zh: "城乡数字鸿沟难弥合、农业数字化转型难推进、乡村数字治理体系难形成。", en: "The urban–rural digital divide is hard to close, farm digitalisation hard to push, and digital village governance hard to build." },
          source: { zh: "研究现状 · 引冯朝睿、徐宏宇（2021）", en: "Literature review · after Feng & Xu (2021)" },
        },
        {
          quote: { zh: "技术模式的推广，得跟当地的自然禀赋、跟农户的实际需求对上号，靠定制化的技术支持与培训才谈得上效果。", en: "A technique spreads only when it fits local conditions and farmers' real needs, with tailored support and training." },
          source: { zh: "研究现状 · 引刘晓洁等（2025）", en: "Literature review · after Liu et al. (2025)" },
        },
        {
          quote: { zh: "“到底哪些措施真正有效”，至今缺一套系统的机制辨识与比较。", en: "'Which measures actually work' still lacks a systematic identification and comparison of mechanisms." },
          source: { zh: "研究现状 · 第五段", en: "Literature review · paragraph 5" },
        },
      ],
      body: [
        {
          zh: "什么样的措施能把数智赋能黑土地推起来？冯朝睿、徐宏宇把数字乡村建设的困境概括为“三难”，主张从缩小鸿沟、培育素养、完善制度几处协同发力；刘晓洁等从区域适宜性评估切入，强调推广要与当地禀赋和农户需求对上号。共识是：管用的赋能，是技术、培训、组织与政策的组合拳。",
          en: "What measures can carry digital empowerment on the black soil? Feng and Xu sum up the troubles of building the digital village as three 'hards' and argue for closing the divide, building literacy and improving institutions together; Liu and colleagues start from regional suitability and stress that promotion must fit local conditions and farmers' needs. The consensus: empowerment that works combines technology, training, organisation and policy.",
        },
        {
          zh: "文献留下三处缺口。其一，赋能多被当成单向的技术输入，很少从“赋能—响应”的双向互动里看小农户的能动性；其二，真正落在黑土地、又盯住小农户接受程度的实证还少；其三，哪些措施真正有效，缺一套系统的机制辨识与比较。",
          en: "The literature leaves three gaps. First, empowerment is mostly treated as a one-way input of technology, seldom as a two-way exchange of empowerment and response in which smallholders act. Second, empirical work set on the black soil that also tracks smallholders' acceptance is still scarce. Third, which measures really work lacks a systematic identification and comparison of mechanisms.",
        },
        {
          zh: "这项研究的着力点正在这里：在数智赋能黑土地的框架下，把小农户的接受程度及其影响因素描画清楚，再从中甄别出确有正向作用的关键措施。它还在设计阶段，实证结果出来以后，会补在这里。",
          en: "That is where this study puts its weight: within the frame of digital empowerment on the black soil, to describe smallholders' acceptance and what shapes it, and from that to pick out the measures that really help. It is still at the design stage; the empirical results will be added here when they exist.",
        },
      ],
    },
  ],
  method: {
    lead: {
      zh: "文献怎样选、怎样读，三处缺口怎样得出；以及这一阶段能说什么、不能说什么。",
      en: "How the papers were chosen and read, how the three gaps were drawn out, and what can and cannot be said at this stage.",
    },
    steps: [
      {
        title: { zh: "四个问题，十篇文献", en: "Four questions, ten papers" },
        body: [
          {
            zh: "围绕四个问题取代表性的研究：技术怎样到村；小农户的处境与数字素养；黑土地保护技术的采纳；什么措施管用。十篇文献发表于 2018—2025 年，刊于《中国农村经济》《改革》《农业技术经济》《中国科学院院刊》等期刊。",
            en: "Representative studies were taken for four questions: how the technology reaches the village; smallholders' situation and digital literacy; adoption of black-soil conservation techniques; and which measures work. The ten papers appeared between 2018 and 2025 in journals including China Rural Economy, Reform, Journal of Agrotechnical Economics and Bulletin of the Chinese Academy of Sciences.",
          },
        ],
      },
      {
        title: { zh: "逐篇读：对象、证据、结论", en: "Reading each: subject, evidence, conclusion" },
        body: [
          {
            zh: "每篇记下研究对象、证据类型和主要结论，并区分两类：四篇用农户调查数据做实证（数字素养两篇、黑土地采纳两篇），其余是论述、战略研究或区域评估。前一类回答“农户怎样回应”，后一类回答“技术与政策该怎样布局”。",
            en: "For each paper the subject, the kind of evidence and the main conclusion were noted, and two kinds kept apart: four are empirical studies on farm-household survey data (two on digital literacy, two on adoption on black soil); the rest are arguments, strategy studies or regional assessments. The first kind answers how farmers respond; the second, how technology and policy should be laid out.",
          },
        ],
      },
      {
        title: { zh: "从文献到缺口", en: "From the papers to the gaps" },
        body: [
          {
            zh: "把两类研究并排放，缺口就显出来：供给侧的论证很多，落到黑土地、又以小农户为单位的实证很少；措施被一一列举，却没有放在同一套框架里比较。三处缺口与本研究的问题由此而来。",
            en: "Set side by side, the two kinds show the gaps: many arguments from the supply side, few empirical studies set on the black soil with the smallholder as the unit; measures listed one by one but never compared within one frame. The three gaps, and this study's questions, follow from that.",
          },
        ],
      },
    ],
  },
  avail: {
    line: {
      zh: "十篇文献的逐篇笔记、三处缺口与这项研究的设计，都在完整分析里。",
      en: "Notes on each of the ten papers, the three gaps and the design of this study are all in the full analysis.",
    },
  },
  caveat: {
    zh: "这是一项进行中的研究：这里写的是文献已经说明的和还没回答的，不是本研究的实证结论。对各篇文献的概括出自作者阅读，引用请以原文为准。",
    en: "This is a study in progress: what is written here is what the literature shows and leaves open, not empirical results of this study. The summaries of each paper are the author's reading; cite the originals.",
  },
  closing: {
    statement: {
      zh: "技术送到了村口；接不接、怎样接，要回到小农户自己的处境里去问。",
      en: "The technology has reached the village gate; whether and how it is taken in must be asked from where the smallholders stand.",
    },
    links: [],
  },
};
