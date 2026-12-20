/**
 * The local-governance study's analysis: the two dossiers retold as an argument about local
 * government in the long run. Facts graded B (the person's own account) are marked in the text;
 * nothing graded C is used. The scholarship cited is standard and listed in the notes.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis } from "./types";

const zh: Analysis = {
  title: "人走以后：从武汉与巴东看中国地方治理的发动与延续",
  dek: "一位主官能把一座城、一个县推多远，代价由谁承担，人走以后又靠什么留下来。两个当代个案，放回晚清以来一百多年的地方治理里看。",
  date: "2026 年 12 月",
  minutes: 22,
  blocks: [
    { h: "问题与材料", id: "why" },
    "中国的地方治理里，有一句几乎人人同意、又人人知道不够的话：一个地方能不能变好，要看碰没碰上一个好的“一把手”。这句话描述的是一个真实的机制，主官的意志和权力确实能把一地推得很远；它也暴露了一个老问题：发动靠一个人，延续靠什么？",
    "本研究用两个当代个案来看这个问题。一个在城市：阮成发 2008—2016 年主政武汉，先任市长，后任市委书记，主持了一轮被市民称为“满城挖”的大建设。一个在县：陈行甲 2011—2016 年任国家级贫困县巴东的县委书记，以反腐和修路著称，辞职后转做公益，又在医保目录、基金会治理这些“规则”上留下痕迹。",
    "两个人的处境、手段与结局都不同，问的却是同一组问题：主官的力量从哪里来？代价由谁承担？人走以后留下了什么？把它们放回晚清以来地方治理的长时段里，个案就不只是两段个人经历，而是一个反复出现的结构。",
    {
      fig: "timeline",
      kind: "chart",
      title: "两段履历，一条时间轴。",
      note: "色条为任职：蓝为主政城市，橙为主政县，绿为公益，灰为其他任职；圆点为核实过的事件，空心点为巴东摘帽，其时陈行甲已离任。只用 A 级来源。",
      alt: "时间线：阮成发 2008—2016 年主政武汉，标出长江隧道、约五千个工地、地铁 2 号线、内涝；陈行甲 2011—2016 年任巴东县委书记，2017 年起做公益，标出 2015 年讲话、全国优秀县委书记、辞职、2020 年巴东摘帽与 2026 年不再领薪。",
    },

    { h: "一百多年里的三次转折", id: "history" },
    "晚清以降的地方治理，至少经历了三次大的转折。每一次，都有人凭一己之力把一地推向前；每一次，也都留下了同一个难题。孔飞力把近代国家建设的“根本性议程”概括为几组相互牵制的难题，其中之一，是国家的财政需要与地方社会的需要如何调和[^1]。下面三段，都可以看作对这一议程的不同回答。",
    { h3: "督抚与地方新政" },
    "太平天国以后，督抚就地筹饷、自练兵勇，地方权重。张之洞 1889 年调任湖广总督，在湖北近十八年：汉阳铁厂 1890 年动工，湖北枪炮厂、纺织诸局相继设立；他力主修芦汉铁路，1906 年全线通车；又兴两湖书院、派学生出洋。武汉第一次站上时代潮头，靠的是一位手握财权与兵权的督抚。其成就与亏空同样系于一人：铁厂长期亏损，后来不得不招商承办。",
    { h3: "县政建设与乡村建设" },
    "民国时期，县成为国家建设的前线。1920—1930 年代，晏阳初领导的平民教育促进会在河北定县、梁漱溟在山东邹平先后开展实验，各地还设有一批“实验县”；1939 年国民政府颁行《县各级组织纲要》，推行“新县制”。这些实验倚重的仍是少数有理想、有声望的人。杜赞奇对华北农村的研究指出，这一时期国家向基层的汲取增加了，治理能力却没有相应提高，他称之为国家政权的“内卷化”[^2]。费孝通所说的“双轨政治”，即自上而下的行政与自下而上的乡绅自治并行[^3]，此时正在瓦解；黄宗智所概括的依靠半正式人员的“集权的简约治理”[^4]，难以承担新的任务。",
    { h3: "分权、竞争与约束" },
    "改革开放以后，地方获得了前所未有的激励。1980 年代财政包干，1994 年分税制把财权上收、事权留在地方，土地出让收入逐渐成为地方财政的重要来源[^5]；干部考核与经济绩效挂钩，被周黎安概括为“晋升锦标赛”[^6]；县乡在“压力型体制”下把上级指标层层分解，限期完成[^7]；专项资金越来越多以“项目制”下达[^8]；中央也有意让地方先行试验，成功的再推广[^9]。2008 年以后的大规模投资，多借地方融资平台举债完成。",
    "约束随后加强：2014 年修订《预算法》，同年国务院出台加强地方政府性债务管理的意见（国发〔2014〕43 号），开始为地方举债立规矩；2012 年以后，作风建设与反腐持续推进；2013—2020 年的脱贫攻坚，以驻村帮扶和逐级考核把资源压到最基层，到 2020 年底，全国 832 个贫困县全部摘帽。武汉与巴东的两段经历，正好落在激励最强、约束开始收紧的这十年里。",

    { h: "城市：武汉的九年", id: "city" },
    "阮成发是武汉人，1979 年从服装厂工人起步，历任武昌区委书记、武汉市委秘书长、黄石市长、湖北省政府秘书长、襄樊市委书记、湖北省副省长。2008 年初他出任武汉市长，2011 年起任市委书记，到 2016 年 12 月调任云南，主政武汉约九年。",
    {
      table: {
        head: ["时间", "事件"],
        rows: [
          ["2008 年 1 月", "任武汉市长（2007 年 12 月任代市长）"],
          ["2008 年 12 月 28 日", "武汉长江隧道通车"],
          ["2011 年", "升任市委书记；全市同时在建工地约 5,000 个；在省人代会上回应“满城挖”的绰号"],
          ["2012 年 12 月 28 日", "地铁 2 号线开通：武汉第一条地铁，也是第一条穿越长江的地铁"],
          ["2014 年", "被境外媒体当作城建高负债的典型报道；12 月提出“让城市安静下来”，同时表示大建设“投入不减，力度不减”"],
          ["2015 年", "城建投资计划约 1,770 亿元；年底地铁运营近 126 公里"],
          ["2016 年 7 月", "特大暴雨内涝（6 月 30 日至 7 月 6 日累计降雨 560.5 毫米）"],
          ["2016 年 12 月", "调任云南代省长"],
        ],
        caption: "表 1. 武汉九年的几个节点。据新华网简历、第一财经（2016）、澎湃新闻（2014、2016）等报道整理。",
      },
    },
    "这样规模的建设，难点不在工程，而在协调。钱从哪里来，地怎么拆，管线归谁迁，交通怎么导：每一件事都有主管部门，每个部门都可以说“这不归我”。据第一财经报道，那些年阮成发每周六主持城建协调会，风雨无阻；会上调度资金和人力，对扯皮的问题当场拍板，知情人说那更像“吵架会”[^12]。",
    "周雪光把这种做法放在“运动型治理”的框架里理解：常规科层按部就班，遇到需要集中资源办大事的时候，上级以动员打断常规，把注意力和资源集中到一个目标上[^10]。武汉的周六协调会，是这种机制在一座城市里的日常形态：一把手亲自把条块拉到一张桌上。它解释了五千个工地为什么能同时开工，也解释了为什么这种速度很难被复制给一位没有同样权力和意志的继任者。",
    "代价同样真实。大规模建设倚重举债，武汉一度被视为负债最高的中国城市之一；扬尘、噪音、拆迁纠纷让市民怨声载道；2016 年夏天的特大暴雨中，多处严重内涝，提醒人们地下管网和地上的高楼一样需要很多年才能补齐。晋升锦标赛的逻辑偏向任期内看得见的工程[^6]，看不见的部分，往往留给后任和市民。",
    { quote: "我会顶着骂名继续挖下去。", by: "阮成发（据第一财经，2016）" },
    "评价也一直有分歧。有人把他与张之洞相提并论，有人记住的是堵车与债务。本研究不替读者下结论，只指出一点：他调离以后，地铁网照着规划继续延伸，那些年挖开的路如今每天有人在走。写进规划、修进土地里的东西，比任何一位主官留得久。",

    { h: "县：巴东的五年", id: "county" },
    "陈行甲 1971 年生于湖北兴山的山村，大学读数学，毕业后回乡，从基层一路做到宜都市长；其间读过清华大学首届公共管理硕士，公派赴芝加哥大学进修。2011 年 10 月，他从湖北最富的县之一调任巴东县委书记。巴东是国家级贫困县，50 万人里有 16.7 万贫困人口。",
    "他到任时的第一件事，是在干部见面会上做“四不承诺”：不搞个人说了算、不搞小圈子、不搞另起炉灶、不收钱收礼。头一年半里，他接待了 30 批集体上访；2012 年五六月间，一个多月内发生 4 起群众自杀事件。他公开个人邮箱，把讲话的文字和视频全部上网，取消专发书记讲话的县委通报，建网上问政平台。2014 年 6 月，“农民办事不出村”上了央视《焦点访谈》。",
    {
      table: {
        head: ["事项", "数额"],
        rows: [
          ["一个 300 万元的镇级工程", "开工前送出约 120 万元"],
          ["看守所搬迁", "国家拨款 2,984 万元，中标价 2,932 万元，最终结算近 8,000 万元"],
          ["清理吃空饷", "216 人，每年白支出约 648 万元"],
        ],
        caption: "表 2. 2015 年 3 月 2 日县纪委全会讲话里的三笔账。据《中国青年报》《南方周末》2015 年报道整理。",
      },
    },
    "2015 年 3 月的那次脱稿讲话，把三笔账当众摊开，讲话稿被网友整理成文，24 小时阅读超过 10 万。此前一年，新修河堤被举报质量问题，牵出“中标大王”案。案件一一移交司法：一名副县长因索贿被判刑，原县长后以受贿罪被判刑。据他本人的说法，他直接指挥的反腐中，抓捕的官员和不法商人共 87 人，其中局长 9 人，牵出县领导 5 人。",
    "代价落在他一个人身上。2015 年 8 月，他在县城建设大会上公开了自己受到的威胁：有人传话说“你住的地方我们知道”；公安在他的车上加装了简易排爆装置；州纪委书记说，巴东的县委书记和纪委书记晚上都不单独外出。他也公开了针对自己的“七宗罪”举报信，回应说：“我没有私愤，只有公愤。”2012 年夏天，他一度患重度焦虑和抑郁（据他本人的说法）。",
    "同年 6 月 30 日，他获评全国优秀县委书记，全国 102 人。2016 年 9 月，他被列为州级领导干部考察对象；同月向省委提出辞职，三次挽留后获批。12 月，他在告别信里写自己“敢说是个不收钱的县委书记”。",
    "荣敬本等描述的“压力型体制”，在这里显出它的两面[^7]：县委书记处在指标与责任层层下压的枢纽上，权力高度集中，因而能动员一切资源去破一个局；也正因为一切系于一身，他几乎孤立无援，而且总要离开。一个县的规矩能被一个人改变，也就可能随这个人的离开而松动。",

    { h: "人走以后", id: "after" },
    "两个人都走了。留下来的，是什么？",
    "巴东 2020 年 4 月经湖北省政府批准退出贫困县，那时陈行甲已经离开三年多。贫困发生率从 2014 年初的 39.09% 降到 2020 年的 0.34%；他任内三年投资 26 亿多元，322 个村通了水泥路，跑的是其中最难的一棒，终点线却是后来人冲过的。摘帽靠的是一整套接力：项目、资金、驻村帮扶与逐级考核，而不是某一个人。",
    "陈行甲离开体制以后做的事，看上去与反腐无关，其实是同一件事。2017 年他在深圳创办儿童公益基金会；2018 年起在广东河源试点儿童白血病救助，此后复制到青海、甘肃，到 2025 年底累计服务 540 名患儿。据他本人的说法，河源患儿家庭的因病致贫率从 58.8% 降到 9.4%；基金会委托北京大学、复旦大学为两种儿童白血病药物做卫生技术评估，两药先后进入国家医保目录，每年为全国患者节省约 2.5 亿元，他自己说“不敢说都是我们的功劳”。",
    "这里有一个值得注意的转向：在巴东，他靠个人意志去抓一个个贪官；在医保这件事上，他做的是让证据进入一套规则。救一个孩子靠钱；把药写进目录，救的是下一个、再下一个，而且不需要他本人在场。",
    "规则也会落到他自己身上。2026 年 1 月，基金会年报显示他 2024 年税前收入约 73 万元（2023 年为 90.27 万元），引发争议；民政部门问询后，基金会称不存在问题。他宣布交棒，此后不再从基金会领薪。人们争的已经不是一个人收不收钱，而是一项事业靠什么赢得信任：靠一个人的清贫，还是靠一本经得起查的账。",
    "阮成发 2016 年底调任云南代省长，2017 年 1 月当选省长，2020 年 11 月任云南省委书记，2021 年 10 月卸任，随后任全国人大社会建设委员会副主任委员。武汉的地铁、隧道与环线，按规划继续延伸和运营。",

    { h: "现状与展望", id: "outlook" },
    "把两个个案与一百多年的经验放在一起，可以看出三条反复出现的规律。",
    {
      list: [
        "<b>发动机是主官。</b>在条块分割的体制里，跨部门、跨层级的事往往要靠一把手亲自协调才推得动。从张之洞办厂，到武汉的周六协调会，再到巴东县委书记亲自督办案件，主官集中的权力与注意力，能在任期内办成常规科层办不成的事。",
        "<b>代价会外溢。</b>激励偏向任期之内看得见的成果，代价往往由别处承担：债务留给后任，内涝留给市民，风险与病痛留给主官本人。没有相应的约束，发动机越强，外溢越大。",
        "<b>传动轴是规则。</b>能把一位主官的成果传给下一任的，不是他的个人品质，而是写下来的东西：规划、预算、判决书、医保目录、公开的账目。张之洞的铁厂靠后来的招商承办才得以延续；巴东的摘帽靠一整套接力；联爱工程的成果，最终落在国家目录里。",
      ],
    },
    "现状是，约束一侧在过去十年里明显加强：地方举债有了预算法与专门文件的硬约束，巡视、问责与反腐常态化。随之而来的新问题，是激励与约束怎样平衡：约束太弱，一把手可以把代价甩给未来；约束太强，普通官员可能宁可不做不错。近年提出的容错纠错机制，就是对后一种担忧的回应。",
    "展望未来，关键也许不在于找到更多陈行甲或阮成发，而在于让普通的官员在好的规则里也能把事做成：把跨部门协调从一把手的周六例会，变成常设的机制；把财政与债务放到公开、可查的预算里；让卫生技术评估这样的第三方证据进入决策；让社会组织的账目像政府的账目一样经得起查。邓小平在 1980 年说过，制度问题“更带有根本性、全局性、稳定性和长期性”[^11]。一百多年来的地方治理，大概都在回答这句话。",

    { h: "哪些话不能说过头", id: "limits" },
    {
      list: [
        "两个个案说明的是机制，不是统计规律。两人都是知名人物，本身就有“幸存者”的偏差：更多默默无闻的主官，经历可能完全不同。",
        "陈行甲的部分事实出自他本人的自传或访谈（B 级），文中都已标明“据他本人的说法”，包括 87 人的数字、因病致贫率的变化与医保节省的金额。",
        "对阮成发的评价有明显分歧。本研究并列写出成就与代价，不对其历史地位下结论。",
        "两份档案原是为纪录视频准备的事实底稿；它们的取舍，服务于叙事，也会带来遗漏。",
      ],
    },
    { note: "文中凡涉及在世官员的未经证实的说法，一概未用；有判决的案件只写职务，不点名。", title: "关于点名" },

    { h: "材料、分级与核查", id: "sources" },
    "每一条事实都按出处分级：A 级为主流媒体原始报道或官方通报；B 级为本人自传或访谈自述；C 级只见于自媒体，不作事实使用。两份时间线共 55 件事：阮成发 20 件，以新华网官方简历与第一财经、澎湃新闻等报道为据；陈行甲 35 件，A 级 30 件、B 级 5 件。",
    "选题之初的设想逐条核查，站不住的删掉或改写：",
    {
      table: {
        head: ["最初的说法", "核查结果", "处理"],
        rows: [
          ["阮成发是武汉“前市长”", "部分准确：2008—2010 年任市长，大建设高峰期（2011—2016）已任市委书记", "称“主政武汉九年”，分清两个阶段"],
          ["调到云南“相当于流放”", "不准确：由副省部级升任正省部级，后任省委书记", "删去"],
          ["陈行甲被“死亡悬赏”", "查无出处", "改用有据可查的威胁与排爆装置"],
          ["把巴东从贫困带到正常水平", "不准确：巴东 2020 年 4 月摘帽，已在他离任三年多以后", "讲成接力"],
          ["世界政治界的模范", "没有依据", "只用可查的荣誉"],
          ["“一身正气、一身杀气、一身朝气”出自《人民日报》", "实为湖北省巡视组组长所说（据《南方周末》2015）", "写对出处"],
        ],
        caption: "表 3. 设想与核查（节选）。完整的核查记录随两份人物档案保存。",
      },
    },

    { h: "附录：来源", id: "appendix" },
    "主要来源：新华网（2016）阮成发简历；第一财经（2016）关于武汉城建协调会的报道；澎湃新闻（2014）关于“满城挖”与五千个工地的报道、（2016）关于武汉暴雨内涝的报道；澎湃新闻（2016 年 8 月 16 日）、《南方周末》（2015）、《中国青年报》（2015）、《新京报》（2016 年 12 月）关于巴东的报道；湖北省人民政府（2020）关于贫困县摘帽的通报；《中国经营报》（2021、2024）、经济观察网（2024）、《环球人物》（2024 年第 2 期）的人物报道；奔流新闻（2026 年 1 月 19 日）、澎湃新闻与封面新闻（2026 年 1 月 20 日）关于薪酬争议的报道。陈行甲的自传《在峡江的转弯处》（2021）作为 B 级来源使用。",
  ],
  notes: [
    "孔飞力. 中国现代国家的起源[M]. 陈兼, 陈之宏, 译. 北京: 生活·读书·新知三联书店, 2013. 原著：Kuhn, P. A. (2002). <i>Origins of the Modern Chinese State</i>. Stanford University Press.",
    "杜赞奇. 文化、权力与国家：1900—1942 年的华北农村[M]. 王福明, 译. 南京: 江苏人民出版社, 1996.",
    "费孝通. 乡土重建[M]. 上海: 观察社, 1948.",
    "黄宗智. 集权的简约治理——中国以准官员和纠纷解决为主的半正式基层行政[J]. 开放时代, 2008(2): 10-29.",
    "周飞舟. 分税制十年：制度及其影响[J]. 中国社会科学, 2006(6): 100-115.",
    "周黎安. 中国地方官员的晋升锦标赛模式研究[J]. 经济研究, 2007(7): 36-50.",
    "荣敬本, 等. 从压力型体制向民主合作体制的转变：县乡两级政治体制改革[M]. 北京: 中央编译出版社, 1998.",
    "渠敬东. 项目制：一种新的国家治理体制[J]. 中国社会科学, 2012(5): 113-130.",
    "Heilmann, S. (2008). Policy experimentation in China's economic rise. <i>Studies in Comparative International Development</i>, 43(1), 1–26.",
    "周雪光. 运动型治理机制：中国国家治理的制度逻辑再思考[J]. 开放时代, 2012(9): 105-125.",
    "邓小平. 党和国家领导制度的改革（1980 年 8 月 18 日）[M]//邓小平文选：第二卷. 北京: 人民出版社, 1994.",
    "第一财经. 曾主政武汉 9 年的阮成发任云南代省长[N]. 2016-12.",
  ],
};

const en: Analysis = {
  title: "After they leave: how local change in China starts and lasts, seen from Wuhan and Badong",
  dek: "How far one leader can push a city or a county, who pays for it, and what keeps it going once they have gone. Two recent cases, set in more than a century of Chinese local government.",
  date: "December 2026",
  minutes: 24,
  blocks: [
    { h: "The question and the material", id: "why" },
    "Chinese local government has a saying that nearly everyone accepts and everyone knows is not enough: whether a place does well depends on whether it gets a good 'number one'. It describes a real mechanism, for a leader's will and power can carry a place a long way; and it exposes an old problem: if one person starts it, what keeps it going?",
    "This study looks at the problem through two recent cases. One is a city: Ruan Chengfa ran Wuhan from 2008 to 2016, first as mayor and then as party secretary, and presided over a building drive residents nicknamed 'dig up the whole city'. The other is a county: Chen Xingjia was party secretary of Badong, a nationally designated poor county, from 2011 to 2016, known for fighting corruption and building roads; after resigning he turned to charity and left a mark on rules, from the medical insurance list to how a foundation is governed.",
    "The two differ in setting, means and outcome, but ask the same questions: where does a leader's power come from, who bears its costs, and what remains when they leave? Set in the long run of local government since the late Qing, the cases are less two personal stories than one recurring structure.",
    {
      fig: "timeline",
      kind: "chart",
      title: "Two careers on one time axis.",
      note: "Bars are posts: blue running a city, orange running a county, green charity, gray other posts. Dots are verified events; the hollow dot is Badong leaving the poverty list, after Chen had gone. Grade-A sources only.",
      alt: "Timeline: Ruan Chengfa in charge of Wuhan 2008–2016, marking the Yangtze tunnel, about five thousand sites, metro line 2 and the floods; Chen Xingjia Badong's party secretary 2011–2016 and in charity from 2017, marking the 2015 speech, the national award, his resignation, Badong leaving the poverty list in 2020 and no more salary in 2026.",
    },

    { h: "Three turns in more than a century", id: "history" },
    "Local government since the late Qing has gone through at least three great turns. Each time, someone pushed a place forward almost single-handed; each time, the same problem was left behind. Philip Kuhn summed up the 'constitutional agenda' of modern state-building as a few problems that pull against each other, one of them how to reconcile the fiscal needs of the state with the needs of local society [^1]. The three periods below can be read as different answers to that agenda.",
    { h3: "Governors and local reform" },
    "After the Taiping war, provincial governors raised their own revenue and troops, and the provinces grew strong. Zhang Zhidong became Governor-General of Huguang in 1889 and stayed in Hubei for nearly eighteen years: work on the Hanyang ironworks began in 1890, followed by the Hubei arsenal and textile mills; he pressed for the Beijing–Hankou railway, completed in 1906; he founded academies and sent students abroad. Wuhan first came to the front because one governor held its money and its troops. Its achievements and its deficits hung on the same man: the ironworks lost money for years and was eventually handed to merchants to run.",
    { h3: "County reform and rural reconstruction" },
    "Under the Republic the county became the front line of state-building. In the 1920s and 1930s Yan Yangchu's Mass Education Movement worked in Ding county, Hebei, and Liang Shuming in Zouping, Shandong, alongside a number of official 'experimental counties'; in 1939 the Nationalist government issued its outline for county organisation, the 'new county system'. These experiments still leaned on a few idealistic, respected people. Prasenjit Duara's study of North China villages finds that in this period the state took more from the countryside without governing it better, which he calls the 'involution' of state power [^2]. What Fei Xiaotong called 'dual-track politics', administration from above running beside gentry self-rule from below [^3], was coming apart; the 'centralised minimalism' Philip Huang describes, which relied on semi-formal intermediaries [^4], could not carry the new tasks.",
    { h3: "Decentralisation, competition and constraint" },
    "After reform began, localities gained incentives they had never had. Fiscal contracting in the 1980s and the tax-sharing reform of 1994 moved revenue upward and left spending duties below, and land sales became a major source of local revenue [^5]; officials were judged by economic results, what Zhou Li-An calls a 'promotion tournament' [^6]; counties and townships broke targets from above into pieces under a 'pressure-driven system' [^7]; more and more earmarked money came down as projects [^8]; and the centre let localities experiment first, spreading what worked [^9]. The great investment after 2008 was largely financed by borrowing through local financing vehicles.",
    "Constraints followed. In 2014 the Budget Law was revised, and the State Council issued its opinion on strengthening the management of local government debt (Guofa [2014] No. 43), setting rules for local borrowing; after 2012, campaigns on official conduct and against corruption continued; and the poverty campaign of 2013–2020 pushed resources to the lowest level through resident work teams and assessment at every level, until all 832 poor counties had left the list by the end of 2020. The stories of Wuhan and Badong fall exactly in the decade when incentives were strongest and constraints began to tighten.",

    { h: "The city: Wuhan's nine years", id: "city" },
    "Ruan Chengfa is from Wuhan. He started work in a garment factory in 1979 and rose through posts as party secretary of Wuchang district, secretary-general of the Wuhan party committee, mayor of Huangshi, secretary-general of the Hubei government, party secretary of Xiangfan and vice-governor of Hubei. He became mayor of Wuhan early in 2008 and party secretary in 2011, and left for Yunnan in December 2016, about nine years in charge.",
    {
      table: {
        head: ["When", "What"],
        rows: [
          ["January 2008", "Mayor of Wuhan (acting from December 2007)"],
          ["28 December 2008", "Wuhan Yangtze River tunnel opens"],
          ["2011", "Becomes party secretary; about 5,000 sites under construction at once; answers the nickname 'dig up the whole city' at the provincial congress"],
          ["28 December 2012", "Metro line 2 opens: Wuhan's first metro line and the first to cross under the Yangtze"],
          ["2014", "Reported abroad as a case of debt-driven building; in December calls to 'let the city be quiet' while keeping investment 'undiminished'"],
          ["2015", "City-building investment plan about 177 billion yuan; metro nearly 126 km by year end"],
          ["July 2016", "Record rain and flooding (560.5 mm from 30 June to 6 July)"],
          ["December 2016", "Moves to Yunnan as acting governor"],
        ],
        caption: "Table 1. Milestones of Wuhan's nine years, from Xinhua's official résumé and reporting by Yicai (2016) and The Paper (2014, 2016).",
      },
    },
    "On that scale the hard part is not engineering but coordination: where the money comes from, how land is cleared, who moves the pipes, how traffic is diverted. Each has a department in charge, and each department can say it is not its business. According to Yicai, in those years Ruan chaired a city-building meeting every Saturday, rain or shine, allocating money and people and settling disputes on the spot; those present said it was more like a quarrel [^12].",
    "Zhou Xueguang places this within 'campaign-style governance': routine bureaucracy moves step by step, and when resources must be concentrated on something big, superiors break routine with mobilisation and focus attention and money on one goal [^10]. Wuhan's Saturday meeting was that mechanism's everyday form in a city: the top leader pulling departments and levels to one table. It explains how five thousand sites could open at once, and why such speed is hard to hand on to a successor without the same power and will.",
    "The costs were real. Building on that scale relied on debt, and Wuhan was for a time seen as one of China's most indebted cities; dust, noise and demolition disputes angered residents; and in the record rains of summer 2016 much of the city flooded, a reminder that drains, like towers, take years to catch up. The tournament's logic favours what can be seen within a term [^6]; what cannot be seen is often left to successors and residents.",
    { quote: "I will carry on digging, and bear the abuse.", by: "Ruan Chengfa (per Yicai, 2016)" },
    "Judgements still differ. Some set him beside Zhang Zhidong; others remember the traffic and the debt. This study draws no conclusion for the reader and points out one thing: after he left, the metro kept extending along its plan, and the roads dug up in those years are walked every day. What is written into plans and built into the ground outlasts any leader.",

    { h: "The county: Badong's five years", id: "county" },
    "Chen Xingjia was born in 1971 in a mountain village in Xingshan, Hubei, studied mathematics, went home after graduating and rose from the grass roots to be mayor of Yidu; along the way he took Tsinghua's first Master of Public Administration and studied at the University of Chicago on a government scholarship. In October 2011 he moved from one of Hubei's richest counties to be party secretary of Badong, a nationally designated poor county where 167,000 of 500,000 people were poor.",
    "His first act was a pledge at his first meeting with cadres, the 'four nots': no one-man rule, no cliques, no going it alone, no money or gifts. In his first eighteen months he received thirty group petitions; in May and June 2012 there were four suicides of residents in little more than a month. He published his email address, put the text and video of every speech online, abolished the circular that carried only the secretary's speeches and set up an online forum for questions to the government. In June 2014 his scheme letting farmers do official business without leaving the village was featured on CCTV's Focus Report.",
    {
      table: {
        head: ["Item", "Amount"],
        rows: [
          ["A 3-million-yuan township project", "About 1.2 million yuan handed out before work began"],
          ["Moving the detention centre", "Funded at 29.84 million, contracted at 29.32 million, finally costing nearly 80 million"],
          ["Ghost employees removed", "216 people, about 6.48 million yuan a year"],
        ],
        caption: "Table 2. Three sets of accounts from the speech to the county discipline commission, 2 March 2015, from reporting by China Youth Daily and Southern Weekly (2015).",
      },
    },
    "That unscripted speech in March 2015 laid the accounts out in public; a transcript posted online was read more than 100,000 times in a day. A year earlier, complaints about a new river embankment had uncovered a 'bid king' case. The cases went to court one by one: a deputy county head was sentenced for extortion, and a former county head later for taking bribes. By Chen's own account, the anti-corruption work he directed caught 87 officials and businessmen, among them nine bureau chiefs, and implicated five county leaders.",
    "The costs fell on him. At a county building conference in August 2015 he made public the threats he had received: word that 'we know where you live'; a simple bomb-detection device the police had fitted to his car; the prefecture's discipline secretary saying that Badong's party and discipline secretaries no longer went out alone at night. He also made public a complaint accusing him of 'seven sins', and answered: 'I have no private grudge, only public anger.' In summer 2012 he had suffered severe anxiety and depression (by his own account).",
    "On 30 June 2015 he was named one of 102 outstanding county party secretaries nationwide. In September 2016 he was shortlisted for promotion to prefecture level; that month he asked the province to let him resign, and after three refusals it agreed. In his farewell letter in December he wrote that he 'dared to say he was a county secretary who took no money'.",
    "The pressure-driven system Rong Jingben and colleagues describe shows both its faces here [^7]. A county secretary sits at the hub where targets and responsibilities are pressed down; power is concentrated, so he can mobilise everything to break a deadlock; and because everything rests on him, he is nearly alone, and he must eventually leave. If one person can change a county's rules, those rules can loosen when he goes.",

    { h: "After they leave", id: "after" },
    "Both men left. What stayed?",
    "Badong left the poverty list in April 2020 with the provincial government's approval, more than three years after Chen had gone. Its poverty rate fell from 39.09% at the start of 2014 to 0.34% in 2020; in three years of his term more than 2.6 billion yuan was invested and 322 villages got concrete roads. He ran the hardest leg, and others crossed the line. Leaving the list took a whole relay of projects, money, resident work teams and assessment, not one person.",
    "What Chen did after leaving office looks unrelated to fighting corruption and is the same work. In 2017 he set up a children's charity foundation in Shenzhen; from 2018 it piloted support for children with leukaemia in Heyuan, Guangdong, later in Qinghai and Gansu, serving 540 children by the end of 2025. By his account, the share of Heyuan families pushed into poverty by a child's illness fell from 58.8% to 9.4%; the foundation commissioned Peking and Fudan universities to assess two childhood leukaemia drugs, both later entered the national medical insurance list, saving patients about 250 million yuan a year, and he says he 'would not claim it was all our doing'.",
    "There is a turn worth noticing. In Badong he relied on his own will to catch corrupt officials one by one; with the insurance list he got evidence into a set of rules. Money saves one child; putting a drug on the list saves the next one, and the one after, without him being there.",
    "Rules reach him too. In January 2026 the foundation's annual report showed he had earned about 730,000 yuan before tax in 2024 (902,700 in 2023), and a dispute followed; after questions from the civil affairs authorities the foundation said nothing was wrong. He announced he would hand over and take no further salary from it. What was argued over was no longer whether one man takes money, but how an undertaking earns trust: by one person's austerity, or by accounts that stand up to inspection.",
    "Ruan became acting governor of Yunnan at the end of 2016, governor in January 2017 and Yunnan party secretary in November 2020, stepped down in October 2021 and became a vice-chair of the National People's Congress committee on social development. Wuhan's metro, tunnels and ring roads went on extending and running along their plans.",

    { h: "Where things stand, and where they may go", id: "outlook" },
    "Set the two cases beside more than a century of experience and three regularities recur.",
    {
      list: [
        "<b>The engine is the leader.</b> In a system divided by sector and level, work across departments and levels often moves only when the top leader coordinates it personally. From Zhang Zhidong's factories to Wuhan's Saturday meetings and a county secretary overseeing cases himself, a leader's concentrated power and attention get done within a term what routine bureaucracy cannot.",
        "<b>The costs spill over.</b> Incentives favour results visible within a term, and the costs often fall elsewhere: debt on successors, floods on residents, risk and illness on the leader himself. Without matching constraints, the stronger the engine, the larger the spillover.",
        "<b>The drive shaft is rules.</b> What carries a leader's results to the next is not his character but what is written down: plans, budgets, court judgments, the insurance list, published accounts. Zhang's ironworks survived only when merchants took it on; Badong left the poverty list through a relay; the leukaemia programme's results ended up in a national list.",
      ],
    },
    "Today the constraint side has clearly strengthened over the past decade: local borrowing faces the hard limits of the Budget Law and dedicated rules, and inspection, accountability and anti-corruption have become routine. With that comes a new problem, the balance of incentive and constraint: too little constraint, and a leader can push costs into the future; too much, and an ordinary official may prefer doing nothing to doing wrong. The tolerance-and-correction mechanisms proposed in recent years answer the second worry.",
    "Looking ahead, the key may lie less in finding more people like Chen or Ruan than in letting ordinary officials get things done under good rules: turning cross-department coordination from the top leader's Saturday meeting into a standing mechanism; putting finance and debt into public budgets that can be checked; letting third-party evidence such as health technology assessment into decisions; and holding charities' accounts to the same scrutiny as the government's. Deng Xiaoping said in 1980 that the question of systems is 'more fundamental, comprehensive, stable and long-term' [^11]. More than a century of local government has, in a sense, been answering that sentence.",

    { h: "What must not be over-read", id: "limits" },
    {
      list: [
        "Two cases show mechanisms, not statistical regularities. Both men are well known, which is itself a survivor bias: the many little-known leaders may have had quite different experiences.",
        "Some of Chen's facts come from his own memoir or interviews (grade B) and are marked 'by his own account', including the figure of 87, the change in illness-driven poverty and the insurance savings.",
        "Judgements of Ruan differ sharply. This study sets achievements and costs side by side and draws no conclusion about his place in history.",
        "The two dossiers were written as fact files for documentary films; their choices serve a narrative and may leave things out.",
      ],
    },
    { note: "No unproven claim about a living official is used; convicted cases are named by post, not by name.", title: "On naming" },

    { h: "Material, grading and checks", id: "sources" },
    "Every fact is graded by source: A for mainstream reporting or official notices; B for the person's own memoir or interviews; C for claims found only on self-media, never used as fact. The two timelines hold 55 events: 20 for Ruan, resting on Xinhua's official résumé and reporting by Yicai, The Paper and others; 35 for Chen, 30 graded A and 5 graded B.",
    "The project's first ideas were checked one by one, and what did not stand was cut or rewritten:",
    {
      table: {
        head: ["First idea", "What the check found", "Handling"],
        rows: [
          ["Ruan was Wuhan's 'former mayor'", "Partly right: mayor 2008–2010; by the building peak (2011–2016) he was party secretary", "Say 'in charge of Wuhan for nine years', keeping the two stages apart"],
          ["Moving to Yunnan was 'banishment'", "Wrong: a promotion from vice-ministerial to full ministerial rank, later provincial party secretary", "Cut"],
          ["A 'bounty' on Chen's life", "No source", "Use the documented threats and bomb-detection device"],
          ["He brought Badong out of poverty", "Wrong: Badong left the list in April 2020, over three years after he left", "Tell it as a relay"],
          ["A model for world politics", "No basis", "Use only verifiable honours"],
          ["'Upright, fierce and youthful' came from People's Daily", "In fact said by the head of a provincial inspection team (per Southern Weekly, 2015)", "Attribute correctly"],
        ],
        caption: "Table 3. First ideas and checks (selection). The full record is kept with the two dossiers.",
      },
    },

    { h: "Appendix: sources", id: "appendix" },
    "Main sources: Xinhua (2016), Ruan Chengfa's résumé; Yicai (2016) on Wuhan's city-building meetings; The Paper (2014) on 'dig up the whole city' and the five thousand sites, and (2016) on Wuhan's floods; The Paper (16 August 2016), Southern Weekly (2015), China Youth Daily (2015) and Beijing News (December 2016) on Badong; the Hubei provincial government (2020) on counties leaving the poverty list; China Business Journal (2021, 2024), Economic Observer (2024) and Global People (2024, no. 2) profiles; Benliu News (19 January 2026), The Paper and Cover News (20 January 2026) on the salary dispute. Chen's memoir, At the Bend of the Gorge (2021), is used as a grade-B source.",
  ],
  notes: [
    "Kuhn, P. A. (2002). <i>Origins of the Modern Chinese State</i>. Stanford University Press.",
    "Duara, P. (1988). <i>Culture, Power, and the State: Rural North China, 1900–1942</i>. Stanford University Press.",
    "Fei Xiaotong (1948). <i>Xiangtu chongjian</i> [Rural reconstruction]. Shanghai: Guancha.",
    "Huang, P. C. C. (2008). Centralized minimalism: Semiformal governance by quasi-officials and dispute resolution in China. <i>Modern China</i>, 34(1), 9–35. (Chinese version: <i>Open Times</i>, 2008(2), 10–29.)",
    "Zhou Feizhou (2006). Ten years of the tax-sharing system: the institution and its effects. <i>Social Sciences in China</i>, 2006(6), 100–115 (in Chinese).",
    "Zhou Li-An (2007). Governing China's local officials: An analysis of promotion tournament model. <i>Economic Research Journal</i>, 2007(7), 36–50 (in Chinese).",
    "Rong Jingben et al. (1998). <i>From a Pressure-Driven System to a Democratic Cooperative System</i>. Beijing: Central Compilation and Translation Press (in Chinese).",
    "Qu Jingdong (2012). Project-based governance: A new system of state governance. <i>Social Sciences in China</i>, 2012(5), 113–130 (in Chinese).",
    "Heilmann, S. (2008). Policy experimentation in China's economic rise. <i>Studies in Comparative International Development</i>, 43(1), 1–26.",
    "Zhou Xueguang (2012). The campaign-style governance mechanism: Rethinking the institutional logic of state governance in China. <i>Open Times</i>, 2012(9), 105–125 (in Chinese).",
    "Deng Xiaoping (1980, 18 August). On the reform of the system of Party and state leadership. In <i>Selected Works of Deng Xiaoping</i>, vol. 2. Beijing: People's Publishing House, 1994.",
    "Yicai (2016, December). Ruan Chengfa, nine years in charge of Wuhan, becomes acting governor of Yunnan (in Chinese).",
  ],
};

export const governance: Record<Lang, Analysis> = { zh, en };
