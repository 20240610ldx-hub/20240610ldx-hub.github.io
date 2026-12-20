/**
 * The local-governance study: two local leaders, one city and one county, read against the long
 * run of Chinese local government. The facts come from two figure dossiers written for documentary
 * films, every line checked to a source and graded (A: mainstream reporting or official notices;
 * B: the person's own account; C: self-media only, never used as fact). Nothing graded C is used
 * here; B is always marked as the person's own account. A private recollection in the first
 * dossier is left out, as are unproven claims about living officials, and the names of anyone
 * not convicted.
 */
import type { DotGroup, Study, Tone } from "../research";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });

export const governance: Study = {
  slug: "local-governance",
  field: "social",
  topic: "governance",
  date: "2026-12-20",
  cover: { scene: "gv-county", tone: "heather" },
  pages: ["overview", "analysis"],
  crowd: "folk",
  title: { zh: "人走以后：两位地方主官与中国地方治理", en: "After they leave: two local leaders and Chinese local government" },
  dek: {
    zh: "武汉九年的大建设，巴东五年的反腐与修路：一位主官能把一地推多远，人走以后又靠什么留下来。从晚清督抚到今天的县委书记，这个问题问了一百多年。",
    en: "Nine years of building in Wuhan, five years of anti-corruption and roads in Badong: how far one leader can push a place, and what keeps it going once they leave. From late-Qing governors to today's county secretaries, the question is more than a century old.",
  },
  period: { zh: "2026 年", en: "2026" },
  hero: [
    {
      text: { zh: "2011 年，武汉同时在建的工地大约有五千个。", en: "In 2011 Wuhan had about five thousand building sites open at once." },
      from: { zh: "发现 02 · 武汉", en: "Finding 02 · Wuhan" },
    },
    {
      text: { zh: "他每周六主持城建协调会，会开得像吵架。", en: "Every Saturday he chaired the city-building meeting, and it ran like a quarrel." },
      from: { zh: "发现 02 · 协调", en: "Finding 02 · Coordination" },
    },
    {
      text: { zh: "一个 300 万元的工程，开工前就送出去 120 万。", en: "On a 3-million-yuan project, 1.2 million had gone in bribes before work began." },
      from: { zh: "发现 03 · 巴东", en: "Finding 03 · Badong" },
    },
    {
      text: { zh: "一个好官能把一个县扫干净，却保证不了下一任也这样。", en: "A good official can clean up a county, but cannot promise the next one will." },
      from: { zh: "发现 03 · 人治的极限", en: "Finding 03 · The limit of one person" },
    },
    {
      text: { zh: "巴东脱贫摘帽时，他已经离开三年多了。", en: "When Badong left the poverty list, he had been gone for more than three years." },
      from: { zh: "发现 04 · 接力", en: "Finding 04 · The relay" },
    },
    {
      text: { zh: "人走以后还在起作用的，是写进规则里的东西。", en: "What still works after a person leaves is what was written into rules." },
      from: { zh: "发现 04 · 制度", en: "Finding 04 · Rules" },
    },
  ],
  intro: {
    before: { zh: "这项研究把两位地方主官的", en: "This study checked" },
    count: "55",
    after: { zh: "件事逐条核对到出处，再放回晚清以来的地方治理里看。", en: "events in the careers of two local leaders, one by one against their sources, and set them in the long run of local government since the late Qing." },
    tail: { zh: "下面是它们说明的。", en: "Here is what they show." },
  },
  dots: {
    caption: {
      zh: "每个点是人物档案时间线上核实过的一件事，按人物与阶段归堆；颜色表示这一段他在主政一座城、主政一个县，还是已经离开。",
      en: "Each dot is one verified event on a dossier's timeline, grouped by person and stage. Colour shows whether he was running a city, running a county, or had left.",
    },
    unit: "件",
    key: [
      { tone: "sky", label: { zh: "主政一座城市", en: "Running a city" } },
      { tone: "clay", label: { zh: "主政一个县", en: "Running a county" } },
      { tone: "olive", label: { zh: "离开体制以后", en: "After leaving office" } },
      { tone: "gray", label: { zh: "任前与任后的履历", en: "Career before and after" } },
    ],
    groups: [
      C("阮成发 · 任前", "Ruan · before", 8, "gray"),
      C("阮成发 · 武汉", "Ruan · Wuhan", 10, "sky"),
      C("阮成发 · 此后", "Ruan · after", 2, "gray"),
      C("陈行甲 · 任前", "Chen · before", 7, "gray"),
      C("陈行甲 · 巴东", "Chen · Badong", 17, "clay"),
      C("陈行甲 · 此后", "Chen · after", 11, "olive"),
    ],
  },
  findings: [
    {
      id: "a-century",
      more: "history",
      scene: "gv-eras",
      title: { zh: "从晚清督抚到今天的县委书记，地方的现代化常常从一个人开始", en: "From late-Qing governors to today's county secretaries, local modernisation has often begun with one person" },
      deck: [
        {
          quote: { zh: "制度好可以使坏人无法任意横行，制度不好可以使好人无法充分做好事，甚至会走向反面。", en: "A good system can stop bad people from running wild; a bad one can keep good people from doing good, or even turn them the other way." },
          source: { zh: "邓小平，1980 · 《党和国家领导制度的改革》", en: "Deng Xiaoping, 1980 · On the reform of the system of Party and state leadership" },
        },
        {
          quote: { zh: "也有武汉人把阮成发和张之洞相提并论。这样的评价是否恰当，留给历史。", en: "Some in Wuhan set Ruan Chengfa beside Zhang Zhidong. Whether that is fair is for history to say." },
          source: { zh: "人物档案 · 阮成发 · 尾声", en: "Dossier · Ruan Chengfa · Epilogue" },
        },
        {
          quote: { zh: "陈行甲用五年证明了一个人的意志能走多远，又用十年去找比个人更靠得住的东西。", en: "Chen Xingjia spent five years showing how far one person's will can go, and ten more looking for something more dependable than a person." },
          source: { zh: "人物档案 · 陈行甲 · 立意", en: "Dossier · Chen Xingjia · Premise" },
        },
      ],
      body: [
        {
          zh: "1889 年张之洞调任湖广总督，在湖北一待近十八年：办汉阳铁厂、湖北枪炮厂，力主修芦汉铁路，兴学堂、派留学。一座内陆城市第一次站上潮头，靠的是一位手握财权、兵权的督抚。",
          en: "Zhang Zhidong became Governor-General of Huguang in 1889 and stayed in Hubei for nearly eighteen years: he built the Hanyang ironworks and the Hubei arsenal, pressed for the Beijing–Hankou railway, opened schools and sent students abroad. An inland city first came to the front because one governor held its money and its troops.",
        },
        {
          zh: "此后一百多年，这个样式反复出现：1930 年代的县政建设与乡村建设实验，倚重的是晏阳初、梁漱溟这样的人；改革开放以后，财政分权与按经济绩效考核干部，让一位有抱负的市委书记、县委书记能在任期内把一地推得很远。",
          en: "In the century since, the pattern has come back again and again. The county reform and rural reconstruction experiments of the 1930s leaned on people such as Yan Yangchu and Liang Shuming. After reform began, fiscal decentralisation and the judging of officials by economic results let an ambitious city or county secretary push a place a long way within one term.",
        },
        {
          zh: "反过来的问题也一直在：发动靠一个人，延续靠什么？本研究挑了两个当代个案，一座副省级城市、一个国家级贫困县，看主官的力量从哪里来、代价由谁付、人走以后留下了什么。",
          en: "The converse question has never gone away: if one person starts it, what keeps it going? This study takes two recent cases, a sub-provincial city and a nationally designated poor county, to see where a leader's power comes from, who pays its costs and what stays once they have gone.",
        },
      ],
      figure: {
        name: "timeline",
        w: 1120,
        h: 800,
        alt: {
          zh: "时间线：上行为阮成发，1995 年任武昌区委书记，2008—2016 年主政武汉（先任市长，2011 年起任市委书记），2016 年底调任云南；下行为陈行甲，2011 年 10 月到任巴东县委书记，2016 年底辞职，2017 年起做公益。标出武汉长江隧道、地铁 2 号线、2016 年内涝，巴东 2015 年讲话、获评全国优秀县委书记、2020 年脱贫摘帽。",
          en: "Timeline. Top: Ruan Chengfa, Wuchang district secretary from 1995, in charge of Wuhan 2008–2016 (mayor, then party secretary from 2011), moved to Yunnan at the end of 2016. Bottom: Chen Xingjia, Badong county secretary from October 2011, resigned at the end of 2016, in charity work from 2017. Marked: the Wuhan Yangtze tunnel, metro line 2, the 2016 floods; Badong's 2015 speech, the national county-secretary award and leaving the poverty list in 2020.",
        },
      },
    },
    {
      id: "the-city",
      more: "city",
      scene: "gv-city",
      title: { zh: "一把手能让五千个工地同时开工，靠的是越过部门的亲自协调", en: "A city's top leader could open five thousand building sites at once by coordinating across departments himself" },
      deck: [
        {
          quote: { zh: "我知道，在网络上有人叫我“满城挖”。", en: "I know some people online call me 'Dig-up-the-whole-city'." },
          source: { zh: "阮成发，2011 · 湖北省人代会（据《楚天都市报》）", en: "Ruan Chengfa, 2011 · Hubei People's Congress (per Chutian Metropolis Daily)" },
        },
        {
          quote: { zh: "据媒体报道，那些年他每周六都主持城建协调会，风雨无阻；知情人说，这个会更像“吵架会”。", en: "By press accounts he chaired a city-building meeting every Saturday in those years, rain or shine; people who attended said it was more like a quarrel." },
          source: { zh: "人物档案 · 阮成发（据第一财经，2016）", en: "Dossier · Ruan Chengfa (per Yicai, 2016)" },
        },
        {
          quote: { zh: "让城市安静下来。", en: "Let the city be quiet." },
          source: { zh: "阮成发，2014 年 12 月 16 日", en: "Ruan Chengfa, 16 December 2014" },
        },
      ],
      body: [
        {
          zh: "阮成发 2008 年初出任武汉市长，2011 年起任市委书记，主政武汉前后约九年。2008 年底长江隧道通车；2011 年全市同时在建的工地约有五千个；2012 年底地铁 2 号线开通，是武汉第一条地铁，也是第一条从长江底下穿过的地铁。到 2015 年底，地铁运营里程近 126 公里，当年城建投资计划约 1,770 亿元。",
          en: "Ruan Chengfa became mayor of Wuhan early in 2008 and its party secretary in 2011, about nine years in charge. The Yangtze road tunnel opened at the end of 2008; in 2011 about five thousand sites were under construction at once; at the end of 2012 metro line 2 opened, Wuhan's first metro line and the first in China to run under the Yangtze. By the end of 2015 the metro ran nearly 126 km, and that year's city-building investment plan was about 177 billion yuan.",
        },
        {
          zh: "大建设最难的往往不是技术，是协调：钱从哪里来，地怎么拆，管线归谁迁。在条块分割的科层里，这些事各有主管部门，彼此可以推诿。每周六的协调会，是一把手亲自把部门拉到一张桌上、当场拍板；这正是学界所说的“运动型治理”：用自上而下的动员，越过常规科层的迟缓。",
          en: "The hardest part of building on that scale is seldom engineering; it is coordination: where the money comes from, how land is cleared, who moves the pipes. In a bureaucracy divided by sector and by level, each of these has its own department, and each can pass it on. The Saturday meeting put the departments at one table with the top leader, who decided on the spot. Scholars call this campaign-style governance: mobilisation from the top that cuts through the slowness of routine bureaucracy.",
        },
        {
          zh: "代价同样真实：大规模举债，2014 年被境外媒体当作城建高负债的典型；扬尘、噪音、拆迁纠纷；2016 年夏天的特大暴雨，让一座管网尚未补齐的城市严重内涝。一把手能推动的，主要是任期之内看得见的工程。",
          en: "The costs were just as real: heavy borrowing, singled out by foreign media in 2014 as a case of debt-driven building; dust, noise and disputes over demolition; and in the summer of 2016 record rains flooded a city whose drains had not caught up. What a top leader can drive is, above all, what can be seen within a term.",
        },
      ],
    },
    {
      id: "the-county",
      more: "county",
      scene: "gv-county",
      title: { zh: "一位县委书记能把一个县扫干净，却保证不了下一任也这样", en: "A county secretary could clean up a county, but could not promise the next one would" },
      deck: [
        {
          quote: { zh: "300 万的项目送出去 120 万。", en: "A 3-million project, and 1.2 million handed out in bribes." },
          source: { zh: "陈行甲，2015 年 3 月 2 日 · 县纪委全会讲话", en: "Chen Xingjia, 2 March 2015 · speech to the county discipline commission" },
        },
        {
          quote: { zh: "我没有私愤，只有公愤。", en: "I have no private grudge, only public anger." },
          source: { zh: "陈行甲，2015 年 8 月 · 县城建设大会（据澎湃新闻）", en: "Chen Xingjia, August 2015 · county building conference (per The Paper)" },
        },
        {
          quote: { zh: "当县委书记收钱是很容易的，不收钱才是真不容易。", en: "Taking money as a county secretary is easy; not taking it is what is hard." },
          source: { zh: "陈行甲（据经济观察网，2024）", en: "Chen Xingjia (per Economic Observer, 2024)" },
        },
      ],
      body: [
        {
          zh: "2011 年 10 月，陈行甲从湖北最富的县之一宜都，调任国家级贫困县巴东的县委书记：50 万人里有 16.7 万贫困人口。到任头一年半，他接待了 30 批集体上访；他公开个人邮箱，讲话全部上网，建网上问政平台。",
          en: "In October 2011 Chen Xingjia moved from Yidu, one of Hubei's richest counties, to be party secretary of Badong, a nationally designated poor county: 167,000 of its 500,000 people were poor. In his first eighteen months he received thirty group petitions; he published his own email address, put every speech online and set up an online forum for questions to the government.",
        },
        {
          zh: "2015 年 3 月，他在县纪委全会上把账摊开：看守所搬迁，国家拨款 2,984 万元，最终结算近 8,000 万；清理吃空饷 216 人，每年白支出约 648 万。案子移交司法，原县长、一名副县长先后被判刑；据他本人的说法，他直接指挥的反腐中落网的官员和不法商人共 87 人。同年他获评全国优秀县委书记。",
          en: "In March 2015 he set out the accounts to the county's discipline commission: moving the detention centre had been funded at 29.84 million yuan and finally cost nearly 80 million; 216 ghost employees had been drawing about 6.48 million a year. The cases went to court, and a former county head and a deputy county head were sentenced; by his own account, the anti-corruption work he directed caught 87 officials and businessmen. That year he was named one of the country's outstanding county secretaries.",
        },
        {
          zh: "代价落在他一个人身上：有人传话“你住的地方我们知道”，公安在他车上加装了简易排爆装置；他一度患上重度焦虑和抑郁。2016 年底他辞去公职。一个县的规矩能被一个人改变，也就可能随这个人的离开而松动；县委书记的权力集中，使他既能动员一切，也几乎孤立无援。",
          en: "The costs fell on him alone. Word reached him that 'we know where you live', and the police fitted his car with a simple bomb-detection device; for a time he suffered severe anxiety and depression. At the end of 2016 he resigned. If one person can change a county's rules, those rules can loosen when the person goes; the concentration of power in a county secretary lets him mobilise everything and leaves him almost alone.",
        },
      ],
    },
    {
      id: "what-stays",
      more: "after",
      scene: "gv-rules",
      title: { zh: "人走以后还在起作用的，是写进规则里的东西", en: "What still works after a person leaves is what was written into rules" },
      deck: [
        {
          quote: { zh: "2020 年 4 月，巴东脱贫摘帽。那时他已经离开三年多了，摘帽的文件上没有他的名字。", en: "In April 2020 Badong left the poverty list. He had been gone for more than three years, and his name was not on the notice." },
          source: { zh: "人物档案 · 陈行甲 · 尾声", en: "Dossier · Chen Xingjia · Epilogue" },
        },
        {
          quote: { zh: "他留下的东西，有的写在判决书里，有的写在医保目录里，都不再需要他本人在场。", en: "What he left is written in court judgments and in the medical insurance list, and none of it needs him there any more." },
          source: { zh: "人物档案 · 陈行甲 · 尾声", en: "Dossier · Chen Xingjia · Epilogue" },
        },
        {
          quote: { zh: "让好的结果，不再取决于碰没碰上一个好人。", en: "So that a good outcome no longer depends on happening to get a good official." },
          source: { zh: "人物档案 · 陈行甲 · 立意", en: "Dossier · Chen Xingjia · Premise" },
        },
      ],
      body: [
        {
          zh: "巴东的贫困发生率，从 2014 年初的 39.09% 降到 2020 年的 0.34%。他任内三年投资 26 亿多元，322 个村通了水泥路；终点线却是后来人冲过的。武汉的地铁，也在他调离后照着规划继续延伸。修进土地里的路、写进规划里的线，比任何一个人留得久。",
          en: "Badong's poverty rate fell from 39.09% at the start of 2014 to 0.34% in 2020. In three years of his term more than 2.6 billion yuan was invested and 322 villages were linked by concrete roads, but the finish line was crossed by those who came after. Wuhan's metro, too, kept extending along its plan after he left. Roads built into the land and lines written into a plan outlast any one person.",
        },
        {
          zh: "陈行甲离开体制后做的事，看上去与反腐无关，其实是同一件事。他创办的基金会在广东河源试点儿童白血病救助，据他的说法，患儿家庭的因病致贫率从 58.8% 降到 9.4%；基金会委托高校为两种儿童白血病药做卫生技术评估，两药先后进入国家医保目录，他本人说“不敢说都是我们的功劳”。救一个孩子靠钱，救下一个孩子靠目录。",
          en: "What Chen did after leaving office looks unrelated to fighting corruption and is in fact the same work. The foundation he set up piloted support for children with leukaemia in Heyuan, Guangdong; by his account, the share of their families pushed into poverty by illness fell from 58.8% to 9.4%. It commissioned universities to assess two childhood leukaemia drugs, and both later entered the national medical insurance list; he says he 'would not claim it was all our doing'. Money saves one child; a list saves the next.",
        },
        {
          zh: "规则也会落到他自己身上。2026 年初，基金会年报显示他一年税前收入约 73 万元，引起争议；民政部门问询后，基金会称没有问题，他宣布交棒、此后不再领薪。人们争的已不是一个人收不收钱，而是一项事业靠什么赢得信任：靠一个人的清贫，还是靠一本经得起查的账。",
          en: "Rules reach him too. Early in 2026 the foundation's annual report showed he had earned about 730,000 yuan before tax in a year, and a dispute followed; after questions from the civil affairs authorities the foundation said nothing was amiss, and he announced he would hand over and take no further salary. What was argued over was no longer whether one man takes money, but how an undertaking earns trust: by one person's austerity, or by accounts that stand up to inspection.",
        },
      ],
    },
  ],
  method: {
    lead: {
      zh: "材料从哪里来，怎样分级，怎样核对；两个个案怎样放回长时段里比较；哪些说法删掉了，为什么。",
      en: "Where the material comes from, how it is graded and checked; how the two cases are set in the long run and compared; which claims were cut, and why.",
    },
    steps: [
      {
        title: { zh: "两份人物档案", en: "Two dossiers" },
        body: [
          {
            zh: "材料来自两份为人物纪录视频写的事实底稿：阮成发（武汉，2008—2016 年）与陈行甲（巴东，2011—2016 年，及此后的公益）。底稿的原则是：片中每一句话都要能在底稿里找到出处。",
            en: "The material comes from two fact files written for documentary films: Ruan Chengfa (Wuhan, 2008–2016) and Chen Xingjia (Badong, 2011–2016, and his charity work since). Their rule: every line in the film must be traceable to a source in the file.",
          },
          {
            zh: "两份时间线共 55 件事：阮成发 20 件，以官方简历与主流媒体报道为据；陈行甲 35 件，其中 30 件出自主流媒体或官方通报（A 级），5 件出自他本人的自传或访谈（B 级）。B 级的事实在正文里一律标明“据他本人的说法”。",
            en: "The two timelines hold 55 events: 20 for Ruan, resting on his official résumé and mainstream reporting; 35 for Chen, of which 30 come from mainstream reporting or official notices (grade A) and 5 from his own memoir or interviews (grade B). Grade-B facts are always marked in the text as his own account.",
          },
        ],
      },
      {
        title: { zh: "逐条核查，删掉站不住的", en: "Check every claim, cut what does not stand" },
        body: [
          {
            zh: "选题时的设想被逐条核对过。站不住的删掉：“死亡悬赏”查无出处，改用有据可查的威胁与排爆装置；“调到云南相当于流放”不准确，那是正省部级的升迁；“世界政治的模范”没有依据，只用可查的荣誉。只见于自媒体的说法（C 级）一律不作事实使用。",
            en: "The ideas the project started with were checked one by one, and what did not stand was cut: a 'bounty on his life' has no source, so the documented threats and bomb-detection device are used instead; 'banished to Yunnan' is wrong, the move was a promotion to full provincial rank; 'a model for world politics' has no basis, so only verifiable honours are used. Claims found only on self-media (grade C) are never used as fact.",
          },
          {
            zh: "涉及在世的具体官员，未经证实的指控一概不写；有判决的案件只说职务，不点名；第一份底稿里作者本人的一段私人回忆，因无法公开核实，也不用。",
            en: "No unproven accusation against a living official appears; convicted cases are named by post only; and a private recollection in the first file, which cannot be publicly checked, is left out.",
          },
        ],
      },
      {
        title: { zh: "放回长时段", en: "Into the long run" },
        body: [
          {
            zh: "两个个案不是孤例。分析把它们放进晚清以来地方治理的三次转折：督抚坐大与地方新政；民国的县政建设与乡村建设；改革开放后的财政分权与地方竞争。用来对照的，是学界关于压力型体制、运动型治理、晋升锦标赛与项目制的成熟研究。",
            en: "The two cases are not one-offs. The analysis sets them in three turns of local government since the late Qing: governors growing powerful and their local reforms; Republican county reform and rural reconstruction; fiscal decentralisation and local competition after reform. The comparisons draw on established research on the pressure-driven system, campaign-style governance, the promotion tournament and project-based governance.",
          },
          {
            zh: "比较的问题始终是同一个：主官的力量从哪里来，代价由谁承担，人走以后留下了什么。",
            en: "The comparison asks the same question throughout: where a leader's power comes from, who bears its costs, and what remains once they have gone.",
          },
        ],
      },
    ],
  },
  avail: {
    line: {
      zh: "两份人物档案的时间线、核查记录与长时段的分析，都在完整分析里。",
      en: "The two timelines, the record of checks and the long-run analysis are all in the full analysis.",
    },
  },
  caveat: {
    zh: "两个个案说明的是机制，不是统计规律；两人的经历不代表所有地方主官。B 级事实出自本人讲述，已逐处标明。文中涉及的评价，凡有争议的都并列写出，不替读者下结论。",
    en: "Two cases show mechanisms, not statistical regularities, and these two careers do not stand for every local leader. Grade-B facts come from the person's own account and are marked wherever they appear. Where a judgement is disputed, the sides are set out together, and the reader is left to decide.",
  },
  closing: {
    statement: {
      zh: "贪官可以一个一个抓，孩子可以一个一个救；只有写进制度里的，才会在人走以后继续起作用。",
      en: "Corrupt officials can be caught one at a time, and children saved one at a time; only what is written into rules keeps working after the person has gone.",
    },
    links: [],
  },
};
