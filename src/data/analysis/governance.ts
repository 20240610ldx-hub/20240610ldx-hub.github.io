/**
 * The local-governance study's analysis: two dossiers — Wuhan and Badong — set inside more than a
 * century of Chinese local government. Facts graded B (the person's own account) are explicitly
 * marked; nothing graded C is used; all scholarship is cited in the notes.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis } from "./types";
import { LEDGER } from "../forms/journey-ledger";

/** table 2 is drawn as well as told: the published words, then squares at one scale */
const zhLed = LEDGER.zh([
  "开工前送出约 120 万元",
  "国家拨款 2,984 万元，中标价 2,932 万元，最终结算近 8,000 万元",
  "216 人，每年白支出约 648 万元",
]);
const enLed = LEDGER.en([
  "About 1.2 million yuan handed out before work began",
  "Funded at 29.84 million, contracted at 29.32 million, finally costing nearly 80 million",
  "216 people, about 6.48 million yuan a year",
]);

const zh: Analysis = {
  title: "人走以后：从武汉与巴东看中国地方治理的发动与延续",
  dek: "一位主官能把一座城、一个县推多远，代价由谁承担，人走以后又靠什么留下来。两个当代个案，放回晚清以来一百多年的地方治理里看。",
  date: "2026 年 12 月",
  minutes: 24,
  blocks: [
    { h: "发动靠一个人，延续靠什么", id: "why" },
    "谈中国的地方治理，有一句听过无数遍的话，说得对，却远远不够：一个地方能不能变好，要看碰没碰上一个好的“一把手”。",
    "这句话点中了一台真实的机器——主官的意志与集中权力，确实能把一座城或一个县推得很远。可它也顺手暴露了一个更古老的难题：发动靠一个人，人走以后，延续靠什么？",
    "我们把镜头落在两位当代主官身上。一个在省会大城：阮成发 2008—2016 年主政武汉，先任市长、后任市委书记，主持了一轮被市民叫作“满城挖”的超级基建。一个在武陵山区的县城：陈行甲 2011—2016 年任国家级贫困县巴东的县委书记，以铁腕反腐与修路闻名，辞职后转入公益，又在国家医保目录和基金会治理这些“规则”上留下了痕迹。",
    "两个人的处境、手段与结局都不同，问的却是同一组问题：主官的力量从哪里来？代价由谁承担？人走以后留下了什么？把它们放回晚清以来地方治理的长时段里，就能在两段个人经历背后，看出一个反复出现的结构。",

    { h: "一百多年里的三次转折", id: "history" },
    "晚清以降的地方治理，至少拐过三个大弯。每一次，都有人几乎凭一己之力把一地推向前；每一次，也都在身后留下同一道考题。孔飞力曾把近代中国国家建设的“根本性议程”归结为几组相互牵制的张力，其中核心的一条，正是国家财政需求与地方社会需求如何调和[^1]。下面三段历史，都是对这道题的不同作答。",
    { slot: "bends" },
    { h3: "督抚与地方新政" },
    "太平天国以后，督抚就地筹饷、自练兵勇，地方权重。1889 年张之洞调任湖广总督，主政湖北近十八年：1890 年汉阳铁厂动工，湖北枪炮厂与纺织诸局接连落成；他力主修筑的芦汉铁路于 1906 年全线通车；与此同时兴办两湖书院、派遣学生出洋。",
    "武汉第一次站上时代潮头，靠的是一位手握财权与兵权的督抚。只是成就与亏空同样系于一人：汉阳铁厂长期亏损，后来不得不招商承办才得以续命。",
    { h3: "县政建设与乡村建设" },
    "进入民国，国家建设的前线往下沉到了县。1920—1930 年代，晏阳初率平民教育促进会扎进河北定县，梁漱溟在山东邹平开展乡村建设，各地亦设有一批“实验县”；1939 年国民政府颁行《县各级组织纲要》，推行“新县制”。",
    "但这些实验倚重的仍是少数有理想、有声望的领头人。杜赞奇研究华北农村时指出，这一时期国家向基层的财政汲取节节攀升，治理能力却并未同步增强，他称之为国家政权的“内卷化”[^2]。费孝通笔下自上而下的行政与自下而上的乡绅自治并行的“双轨政治”[^3]正在解体；黄宗智所概括的依靠半正式人员的“集权的简约治理”[^4]，也再难承接现代化的新担子。",
    { h3: "分权、竞争与约束" },
    "改革开放后，地方获得了前所未有的激励。1980 年代财政包干，1994 年分税制上收财权而将大量事权留在地方，土地出让收入由此成为地方财政的支柱[^5]；干部考核紧扣经济绩效，形成周黎安所称的“晋升锦标赛”[^6]；县乡则在“压力型体制”下把上级指标层层分解、限期交卷[^7]；专项资金越来越多地通过“项目制”下达[^8]；中央亦鼓励地方先行试点、成熟后再推广[^9]。2008 年之后的城建大潮，大多借地方融资平台举债撬动。",
    "紧接着，约束开始收紧：2014 年修订《预算法》，同年国务院印发加强地方政府性债务管理的意见（国发〔2014〕43 号），给地方举债画下红线；2012 年起作风建设与反腐持续推进；2013—2020 年脱贫攻坚以驻村帮扶和逐级考核把资源压到最基层，至 2020 年底全国 832 个贫困县全部摘帽。武汉与巴东的两段经历，正好落在激励最强、约束开始收紧的这十年里。",
    {
      explainer: {
        tag: "概念速读 · 读懂百年地方治理的六把学术钥匙",
        title: "不同时代换了制度外壳，反复出现的是六组治理机制",
        lead: "社会学与政治学界用六个高频概念解剖中国地方治理，它们分别对应前文三条历史转折：",
        items: [
          { k: "双轨政治 / 简约治理", v: "费孝通与黄宗智用来概括传统基层：正式官僚止于县衙，县以下依靠乡绅与半正式准官员维持低成本运转。" },
          { k: "国家政权内卷化", v: "杜赞奇（1988）观察 1900—1942 年华北农村：国家财政汲取能力变强，但基层公共服务与合法治理能力反而在退化。" },
          { k: "晋升锦标赛", v: "周黎安（2007）概括改革开放后的官员激励：地方主官围绕可量化经济增长展开跨区竞逐，极易放大任期内可见工程。" },
          { k: "压力型体制与项目制", v: "荣敬本等（1998）与渠敬东（2012）剖析的县乡现实：指标与专项资金自上而下层层打包压实，责任最终收束在主官一人。" },
          { k: "运动型治理", v: "周雪光（2012）指出的非常规机制：常规科层难以跨部门协同时，由高层强力动员打断惯例，集中资源攻坚。" },
        ],
        source: "据文末注释 [^1]—[^10] 相关学术文献整理。",
      },
    },

    { h: "城市：武汉的九年", id: "city" },
    "阮成发是土生土长的武汉人。1975 年从服装厂工人起步，一路历任武昌区委书记、武汉市委秘书长、黄石市长、湖北省政府秘书长、襄樊市委书记、湖北省副省长。2008 年初他出任武汉市长，2011 年升任市委书记，直至 2016 年 12 月调任云南，主政武汉整整九年。",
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
    "五千个工地同时铺开，最难的从来不是画图纸，而是协调。钱从哪块地来，房子怎么拆，地下管线归谁迁，主干道怎么导流——每一件事背后都有主管局委，每一个部门也都能理直气壮地说“这不归我”。据第一财经报道，那些年阮成发每周六主持城建协调会，风雨无阻；会上现场调度资金与人力，扯皮的难题当场拍板，知情人私下说，那更像一场“吵架会”[^12]。",
    { slot: "saturday" },
    "学界把这种打法归入周雪光所说的“运动型治理”：常规科层习惯按部就班，一旦需要集中资源啃硬骨头，上级便以强动员打断常规，将注意力和财力瞬间拧向单一目标[^10]。武汉的周六协调会，就是这种机制在省会城市里的常态化版本——由一把手亲自把条块拉到同一张桌子上。它解释了五千个工地为何能一起动起来，也解释了这种速度为何极难完整交给一位不具备同等权力与意志的继任者。",
    {
      explainer: {
        tag: "机制解剖 · 周六“吵架会”究竟在疏通哪三道科层死结？",
        title: "五千个工地同时破土，难的不是施工图，是跨部门权责接口",
        lead: "在条块分割的城市政府里，每一条跨江地铁和隧道都会同时撞上三堵部门墙：",
        items: [
          { k: "资金与土地拼盘", v: "1994 年分税制后地方财权收窄，大基建高度依赖土地出让与地方融资平台举债，需发改、财政、国土与城投同步拍板。" },
          { k: "拆迁与地下管线", v: "水、电、气、通信分属不同垂直系统（条），街道与区政府管属地（块），常规公文流转往往耗时数月。" },
          { k: "交通导流与民怨缓冲", v: "主干道围挡引发的拥堵与施工扬尘由市民直接承受；没有最高主官现场背书，没有哪个部门敢先签封路令。" },
        ],
        source: "据第一财经（2016）、澎湃新闻（2014、2016）及周雪光（2012）整理。",
      },
    },
    "代价同样摆在台面上。巨额城建倚重举债，武汉一度被视为负债率最高的中国城市之一；漫长的扬尘、拥堵与拆迁纠纷让市民怨声载道；2016 年 7 月的特大暴雨引发全城多处严重内涝，冷峻地提醒人们：看不见的地下排水管网，和看得见的摩天大楼一样，需要经年累月才能修好。晋升锦标赛的逻辑天然偏向任期内看得见的工程[^6]，看不见的账单，往往留给后任与市民。",
    { quote: "我会顶着骂名继续挖下去。", by: "阮成发（据第一财经，2016）" },
    "评价至今仍两极分化。有人把他与张之洞相提并论，有人记住的是堵车与债务。这里不替读者下结论，只记下一个事实：那些年修进土地里的地铁、隧道与桥，比任何一位主官留得都久。",

    { h: "县：巴东的五年", id: "county" },
    "陈行甲 1971 年生于湖北兴山山村，大学读数学，毕业后返乡从基层做到宜都市长，其间念过清华大学首届公共管理硕士，并获公派赴芝加哥大学进修。2011 年 10 月，他从湖北最富的县之一调任巴东县委书记。那是国家级贫困县，全县 50 万人里有 16.7 万贫困人口。",
    "上任第一天，他在干部见面会上立下“四不承诺”：不搞个人说了算、不搞小圈子、不搞另起炉灶、不收钱收礼。现实很快给了他下马威——头一年半里他接了 30 批集体上访；2012 年五六月间，短短一个多月接连发生 4 起群众自杀事件。他索性公开个人邮箱，把所有讲话文字和视频上网，撤掉专发书记讲话的县委通报，搭建网上问政平台。2014 年 6 月，“农民办事不出村”上了央视《焦点访谈》。",
    {
      table: {
        head: ["事项", "数额"],
        rows: [
          ["一个 300 万元的镇级工程", zhLed[0]],
          ["看守所搬迁", zhLed[1]],
          ["清理吃空饷", zhLed[2]],
        ],
        caption: "表 2. 2015 年 3 月 2 日县纪委全会讲话里的三笔账。据《中国青年报》《南方周末》2015 年报道整理。一个小方格是 10 万元，三行同一比例。",
      },
    },
    "2015 年 3 月的县纪委全会上，他脱稿把这三笔账当众摊开，网友整理的讲话稿 24 小时阅读破十万。前一年，新修河堤被举报质量问题，顺藤摸瓜牵出了“中标大王”案。涉案者一一移交司法：一名副县长因索贿获刑，原县长随后以受贿罪获刑。据他本人的说法，由他直接指挥的反腐行动先后抓捕官员与不法商人 <b>87 人</b>，其中局长 9 人，牵出县领导 5 人。",
    "代价几乎全落在了他一个人身上。",
    "2015 年 8 月，他在全县城建大会上公开了自己收到的威胁：有人递话“你住的地方我们知道”；公安部门在他的车上装了简易排爆装置；州纪委书记证实，巴东的县委书记和纪委书记晚上都不敢单独出门。他也把针对自己的“七宗罪”匿名举报信摊到阳光下，回了一句：“我没有私愤，只有公愤。”2012 年夏天，他一度患重度焦虑和抑郁（据他本人的说法）。",
    "同年 6 月 30 日，他获评全国优秀县委书记，全国 102 人。2016 年 9 月，他被列为州级领导干部考察对象，却在同月向省委递交辞呈，三次挽留后终获批准。12 月，他在告别信里写自己“敢说是个不收钱的县委书记”。",
    "荣敬本等学者剖析的“压力型体制”，在巴东显出了最锋利的两面[^7]：县委书记立于指标与责任层层下压的枢纽，权力高度集中，所以能拧起全部资源去破开一个死局；也正因为千钧系于一身，他往往孤立无援，而且终有一天要调离。靠一个人硬掰过来的规矩，也随时可能随着这个人的离开而重新松动。",

    { h: "人走以后", id: "after" },
    "两个人都走了。留下来的，是什么？",
    "2020 年 4 月，巴东经湖北省政府批准正式退出贫困县序列——那时陈行甲已离开三年多。全县贫困发生率从 2014 年初的 <b>39.09%</b> 降至 2020 年的 <b>0.34%</b>；他任内三年投入 26 亿多元、322 个村通了水泥路，跑的是极其关键的一棒，但冲过终点线的是后来人。摘帽靠的是项目、资金、驻村帮扶与逐级考核这一整套接力，非某一人之力。",
    "离开体制以后，陈行甲做的事看似与县域反腐毫不相干，骨子里却是同一件事。2017 年他在深圳创办儿童公益基金会；2018 年起在广东河源试点儿童白血病救助，随后推广至青海、甘肃，到 2025 年底累计服务 <b>540 名</b>患儿。据他本人的说法，河源患儿家庭的因病致贫率由 <b>58.8%</b> 降至 <b>9.4%</b>；基金会还委托北京大学、复旦大学为两种儿童白血病药物做卫生技术评估，两药随后先后进入国家医保目录，每年为全国患者节省约 2.5 亿元——对此他自己也说“不敢说都是我们的功劳”。",
    "这里藏着一次耐人寻味的转向：在巴东，他靠个人意志去抓一个个贪官；在医保目录这件事上，他做的是把科学证据送进一套制度规则。救一个孩子靠钱；把药写进目录，救的是下一个、再下一个，而且不需要他本人在场。",
    {
      contrast: {
        left: {
          tag: "巴东五年 · 靠个人破局",
          head: "权力高度集中，风险也系于一身",
          body: "面对盘根错节的工程腐败，一把手以公开讲话与强力督办打开缺口；但威胁、病痛与去留同样拴在一人身上，人走之后，规矩能否维持全看继任。",
        },
        right: {
          tag: "离开体制后 · 把证据写进规则",
          head: "不靠本人在场，也能持续运转",
          body: "借第三方卫生技术评估推动药物入医保，把一次性的募款救助变成长期有效的制度条款；而 2026 年的薪酬风波也证明，公开账目同样约束发起人本人。",
        },
      },
    },
    "规则迟早也会落到他自己身上。2026 年 1 月，基金会年报披露他 2024 年税前薪酬约 <b>73 万元</b>（2023 年为 <b>90.27 万元</b>），旋即引发舆论争议；民政部门问询后，基金会回应不存在违规，他本人则宣布交棒、此后不再从基金会领薪。这场争论的要害并不在数字高低，而在一项公共事业究竟靠什么赢得信任：靠创始人的道德清贫，还是靠一本经得起公众查验的账。",
    "至于阮成发，2016 年底调任云南代省长，2017 年 1 月当选省长，2020 年 11 月任云南省委书记，2021 年 10 月卸任，后任全国人大社会建设委员会副主任委员。",

    { h: "机制与走向", id: "outlook" },
    "把两个当代个案放进一百多年的脉络里，三条反复出现的机制清晰可见。",
    { slot: "mechanism" },
    {
      list: [
        "<b>发动机是主官。</b>在条块分割的体制里，跨部门、跨层级的事往往要靠一把手亲自协调才推得动。从张之洞办厂，到武汉的周六协调会，再到巴东县委书记亲自督办案件，主官集中的权力与注意力，能在任期内办成常规科层办不成的事。",
        "<b>代价会外溢。</b>激励偏向任期内看得见的成果，代价往往落在别处：债务留给后任，内涝留给市民，风险与病痛留给主官本人。没有匹配约束，发动机越强，外溢越大。",
        "<b>传动轴是规则。</b>能把一位主官的成果传给下一任的，不是个人品格，而是写进白纸黑字里的规划、预算、判决书、医保目录与公开账目。张之洞的铁厂靠招商承办续命；巴东的摘帽靠整套接力；白血病救助最终沉淀在国家医保目录里。",
      ],
    },
    "过去十年，约束那一侧明显收紧了：地方举债套上了预算法与专门文件的硬笼子，巡视、问责与反腐成为常态。新难题随之浮出水面——激励与约束怎样拿捏平衡？约束太松，一把手可以把账单甩给未来；约束太死，普通官员又可能宁可不干，也不愿犯错。近年提出的容错纠错机制，就是对后一种担忧的回应。",
    {
      contrast: {
        left: {
          tag: "强人破局派的最强辩护（Steelmanning）",
          head: "“在基建欠账或利益板结期，强力主官就是最快打破僵局的解”",
          body: "支持“能人治城 / 强人破局”的观察者会指出：如果坐等条块部门慢吞吞按常规程序协调，武汉可能晚十年才跨江通地铁，巴东的工程腐败窝案也未必撕得开缺口。在特定攻坚窗口，把权力和责任集中到敢拍板的主官手里，本身就是一种高效的动员制度。",
        },
        right: {
          tag: "本研究守住的制度边界",
          head: "“强人能按下启动键，却解决不了可复制性与代价外溢”",
          body: "承认强人能按下启动键，并不意味着它能充当长期底盘：一方面，没有同等意志和筹码的继任者无法照搬周六协调会或铁腕督办；另一方面，缺乏对等预算与审计约束时，债务、内涝和人身风险会成倍外溢。治理真正成熟的标准，不是寄望下一位奇才，而是让普通官员在好规则里也能做成事。",
        },
      },
    },
    "往更长远处看，与其指望不断出现下一个陈行甲或阮成发，不如让普通官员在好规则里也能把事办成：把跨部门协调从一把手的周六例会变成常设机制；把财政与债务放进公开、可审计的预算；让卫生技术评估这类第三方证据常态化进入公共决策；也让公益组织的账目像政府账目一样经得起查。邓小平在 1980 年讲过，制度问题“更带有根本性、全局性、稳定性和长期性”[^11]。一百多年来的地方治理，兜兜转转，大概都在回答这一句话。",

    { h: "个案能说到哪一步", id: "limits" },
    "两个个案解剖的是机制，而不是统计规律。阮成发与陈行甲都是聚光灯下的知名人物，本身就带着显著的“幸存者偏差”——无数默默无闻的地方主官，他们的空间与遭遇可能完全不同。",
    "关于材料口径，两件事必须交代清楚：第一，陈行甲的部分事实取自其本人自传或公开访谈（B 级），包括反腐抓捕 87 人、河源因病致贫率下降以及医保节省金额，文中均已逐处标明“据他本人的说法”；第二，两份人物档案最初是为纪录视频准备的事实底稿，取舍服务于叙事主线，难免存在遗漏。至于对阮成发功过的两极评价，本研究将成就与代价并列呈现，不对其历史地位作结。",
    { note: "文中凡涉及在世官员的未经证实的说法，一概未用；有判决的案件只写职务，不点名。", title: "关于点名" },

    { h: "材料、分级与核查", id: "sources" },
    "每一条事实都按出处分为三级：A 级为主流媒体原始报道或官方通报；B 级为本人自传或访谈自述；C 级只见于自媒体，一概不作事实使用。两份时间线共 55 件事：阮成发 20 件，以新华网官方简历及第一财经、澎湃新闻等报道为据；陈行甲 35 件，A 级 30 件、B 级 5 件。",
    "选题之初收集到的常见传言逐条核验，站不住的一律删改：",
    {
      table: {
        head: ["最初的说法", "核查结果", "处理"],
        rows: [
          ["阮成发是武汉“前市长”", "<b>部分准确</b>：2008—2010 年任市长，大建设高峰期（2011—2016）已任市委书记", "称“主政武汉九年”，分清两个阶段"],
          ["调到云南“相当于流放”", "<b>不准确</b>：由副省部级升任正省部级，后任省委书记", "删去"],
          ["陈行甲被“死亡悬赏”", "<b>查无出处</b>", "改用有据可查的威胁与排爆装置"],
          ["把巴东从贫困带到正常水平", "<b>不准确</b>：巴东 2020 年 4 月摘帽，已在他离任三年多以后", "讲成接力"],
          ["世界政治界的模范", "<b>没有依据</b>", "只用可查的荣誉"],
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
  minutes: 25,
  blocks: [
    { h: "One person starts it—what keeps it going?", id: "why" },
    "There is a familiar saying about Chinese local government, true as far as it goes, yet nowhere near enough: whether a place flourishes depends on whether it lands a good “number one.”",
    "The line names a real engine—a top leader’s will and concentrated authority can push a city or county remarkably far. It also exposes an older riddle: if one person starts the motion, what keeps it turning after they leave?",
    "We trace that riddle through two contemporary careers. One runs a provincial capital: Ruan Chengfa led Wuhan from 2008 to 2016, first as mayor and then as party secretary, driving a construction surge residents nicknamed “dig up the whole city.” The other runs a mountain county: Chen Xingjia served as party secretary of Badong, a nationally designated poor county, from 2011 to 2016, renowned for anti-corruption and village roads before resigning into charity work—where he left a mark on written rules, from the national medical insurance list to foundation governance.",
    "Their settings, methods, and endings could hardly look more different. Set in the long run of local government since the late Qing, the cases are less two personal stories than one recurring structure.",

    { h: "Three turns in more than a century", id: "history" },
    "Chinese local government since the late Qing has rounded at least three sharp bends. Each time, individuals pushed a locality forward almost single-handed; each time, the same structural question stayed behind. Philip Kuhn framed the “constitutional agenda” of modern Chinese state-building as enduring tensions—central among them how to reconcile the fiscal needs of the state with the needs of local society [^1]. The three eras below offer three successive answers.",
    { slot: "bends" },
    { h3: "Governors and local reform" },
    "After the Taiping war, provincial governors raised revenue and armies locally, shifting weight to the provinces. Appointed Governor-General of Huguang in 1889, Zhang Zhidong spent nearly eighteen years in Hubei: groundbreaking the Hanyang ironworks in 1890, founding the Hubei arsenal and textile mills, pushing through the Beijing–Hankou railway completed in 1906, opening academies, and sending students abroad.",
    "Wuhan first came to the front because one governor held its money and its troops. Its triumphs and deficits hung on the same shoulders: the ironworks bled money for years and survived only when handed over to merchant management.",
    { h3: "County reform and rural reconstruction" },
    "Under the Republic, state-building moved down to the county. In the 1920s and 1930s Yan Yangchu’s Mass Education Movement worked in Ding County, Hebei, and Liang Shuming in Zouping, Shandong, alongside official “experimental counties”; in 1939 the Nationalist government promulgated the “new county system.”",
    "Yet those experiments still depended on a handful of idealistic, charismatic figures. Studying North China villages, Prasenjit Duara found the state extracting more from the countryside without governing it any better—what he called state “involution” [^2]. Fei Xiaotong’s “dual-track politics,” pairing formal administration above with gentry self-rule below [^3], was fraying; Philip Huang’s “centralised minimalism” built on semi-formal intermediaries [^4] could no longer carry modern demands.",
    { h3: "Decentralisation, competition and constraint" },
    "Reform after 1978 gave localities unprecedented drive. Fiscal contracting in the 1980s was followed by the 1994 tax-sharing reform, which pulled revenue upward while leaving spending duties below, turning land sales into a pillar of local finance [^5]. Cadre promotion tied to economic growth formed what Zhou Li-An calls a “promotion tournament” [^6]; counties and townships split targets downward under a “pressure-driven system” [^7]; earmarked funds flowed through “project-based governance” [^8]; and the centre invited local pilots before scaling what worked [^9]. After 2008, vast urban buildouts were funded largely via local financing vehicles.",
    "Constraints tightened soon after. The revised Budget Law and State Council Document No. 43 (2014) put formal walls around local debt; sustained discipline and anti-corruption drives began after 2012; and the 2013–2020 poverty campaign pushed resident work teams and multi-tier audits down to the village until all 832 poor counties exited the list by late 2020. Wuhan and Badong unfolded squarely across that decade—when local incentives peaked and constraints began closing in.",
    {
      explainer: {
        tag: "Concept guide · Six scholarly lenses on Chinese local government",
        title: "Institutional shells change across eras, yet six mechanisms keep recurring",
        lead: "Historians, sociologists, and economists use six classic concepts to map how local governance works below the centre:",
        items: [
          { k: "Dual-track & centralised minimalism", v: "Fei Xiaotong and Philip Huang’s portrait of imperial governance: formal state offices stopped at the county seat, relying on gentry and semi-formal intermediaries below." },
          { k: "State involution", v: "Prasenjit Duara (1988) on North China (1900–1942): fiscal extraction expanded while legitimate local governance capacity stagnated." },
          { k: "Promotion tournament", v: "Zhou Li-An (2007): career advancement tied to quantifiable local GDP growth incentivizes visible, term-bounded mega-projects." },
          { k: "Pressure-driven & project governance", v: "Rong et al. (1998) and Qu Jingdong (2012): targets and earmarked funds cascade downward until accountability converges on the local chief." },
          { k: "Campaign-style governance", v: "Zhou Xueguang (2012): periodic top-down mobilisation interrupts siloed routine to push breakthrough tasks through." },
        ],
        source: "Synthesized from cited works in notes [^1]–[^10].",
      },
    },

    { h: "The city: Wuhan’s nine years", id: "city" },
    "Born in Wuhan, Ruan Chengfa started in a garment factory in 1975 before rising through Wuchang district secretary, Wuhan municipal party secretary-general, mayor of Huangshi, Hubei government secretary-general, Xiangfan party secretary, and vice-governor of Hubei. He took office as mayor of Wuhan in early 2008, became party secretary in 2011, and departed for Yunnan in December 2016—nine years at the helm.",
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
          ["July 2016", "Extreme rain and flooding (560.5 mm from 30 June to 6 July)"],
          ["December 2016", "Moves to Yunnan as acting governor"],
        ],
        caption: "Table 1. Milestones of Wuhan's nine years, from Xinhua's official résumé and reporting by Yicai (2016) and The Paper (2014, 2016).",
      },
    },
    "Running five thousand building sites at once is less an engineering test than a coordination war: where money comes from, how plots are cleared, which bureau relocates pipes, how arteries reroute traffic. Every slice belongs to a separate bureau, and every bureau can claim a deadlock belongs elsewhere. According to Yicai, Ruan chaired a city-building meeting every Saturday, rain or shine—allocating funds and resolving turf fights on the spot; insiders called it closer to a weekly quarrel [^12].",
    { slot: "saturday" },
    "Sociologist Zhou Xueguang calls this pattern “campaign-style governance”: routine bureaucracy moves in silos until superiors interrupt routine with top-down mobilisation to concentrate attention and resources on one target [^10]. Wuhan’s Saturday table made mobilisation a weekly urban habit—the top leader physically pulling agencies into one room. That explains how five thousand sites broke ground together, and why such tempo rarely transfers intact to a successor lacking equal clout and will.",
    {
      explainer: {
        tag: "Mechanism breakdown · Three bureaucratic deadlocks the Saturday table had to break",
        title: "Opening 5,000 sites is less about blueprints than cutting across agency walls",
        lead: "In China’s matrix of vertical ministries (tiao) and territorial governments (kuai), mega-projects collide with three bottlenecks:",
        items: [
          { k: "Land & financing vehicles", v: "After 1994 tax-sharing narrowed local revenues, rapid infrastructure hinged on land leases and debt platforms needing simultaneous sign-off across finance, planning, and land bureaus." },
          { k: "Clearance & buried utilities", v: "Water, power, gas, and telecoms report up separate vertical chains while districts manage demolition—routine memos stall for months." },
          { k: "Traffic & public backlash", v: "No single bureau wants to sign off on closing main arteries unless the city’s top leader personally absorbs the public blame." },
        ],
        source: "Drawn from Yicai (2016), The Paper (2014, 2016), and Zhou Xueguang (2012).",
      },
    },
    "The price was just as concrete. Debt mounted until Wuhan ranked among China’s most indebted cities; dust, gridlock, and demolition friction exhausted residents; and when extreme rains struck in July 2016, severe flooding across the city showed that underground drains, like towers, take decades to build. Tournament incentives tilt toward what is visible inside a term [^6]; what lies underground falls to successors and citizens.",
    { quote: "I will carry on digging, and bear the abuse.", by: "Ruan Chengfa (per Yicai, 2016)" },
    "Verdicts remain split. Some set him beside Zhang Zhidong; others remember the traffic and the debt. We issue no verdict here—only note that the tunnels, bridges, and metro lines poured into Wuhan’s soil outlast any single officeholder.",

    { h: "The county: Badong’s five years", id: "county" },
    "Born in 1971 in a mountain village in Xingshan, Hubei, Chen Xingjia studied mathematics, returned home, and climbed from the grassroots to mayor of Yidu—earning a place in Tsinghua’s inaugural MPA cohort and studying at the University of Chicago on a state scholarship. In October 2011 he moved from one of Hubei’s wealthiest counties to become party secretary of Badong, a nationally designated poor county where 167,000 of 500,000 residents lived in poverty.",
    "He opened his first cadre meeting with “four nots”: no one-man rule, no cliques, no wiping the slate for vanity projects, no taking money or gifts. Reality hit hard: thirty group petitions in eighteen months, and four resident suicides in little over a month during May–June 2012. He published his personal email, posted full speech texts and videos online, scrapped the bulletin reserved for the secretary’s speeches, and launched an online public-inquiry forum. In June 2014 his scheme letting farmers do official business without leaving the village was featured on CCTV's Focus Report.",
    {
      table: {
        head: ["Item", "Amount"],
        rows: [
          ["A 3-million-yuan township project", enLed[0]],
          ["Moving the detention centre", enLed[1]],
          ["Ghost employees removed", enLed[2]],
        ],
        caption: "Table 2. Three sets of accounts from the speech to the county discipline commission, 2 March 2015, from reporting by China Youth Daily and Southern Weekly (2015). One small square is 100,000 yuan, at one scale in all three rows.",
      },
    },
    "At the March 2015 county discipline plenum, Chen laid those three ledgers bare off-the-cuff; an online transcript topped 100,000 views in 24 hours. A year earlier, complaints over a shoddy embankment had blown open a local “bid king” ring. Prosecutions followed: a deputy county head was convicted of soliciting bribes, and a former county head later convicted of taking bribes. By Chen’s own account, the crackdown he directed arrested <b>87 officials and businessmen</b>, including nine bureau chiefs, implicating five county leaders.",
    "The blowback landed squarely on one man.",
    "At an August 2015 county meeting he disclosed the threats: messages warning “we know where you live,” a basic bomb-detection device fitted to his car by police, and the prefecture discipline chief noting neither Badong’s party secretary nor its discipline secretary dared walk out alone at night. He also aired an anonymous complaint accusing him of “seven sins,” replying: “I have no private grudge, only public anger.” In summer 2012 he suffered severe anxiety and depression (by his own account).",
    "On 30 June 2015 he was named one of 102 outstanding county party secretaries nationwide. Shortlisted for prefecture-level promotion in September 2016, he submitted his resignation instead and received approval after three requests to reconsider. In his December farewell letter he wrote that he “dared to say he was a county secretary who took no money.”",
    "The pressure-driven system described by Rong Jingben and colleagues reveals both edges here [^7]: standing at the apex of downward targets, a county secretary commands enough concentrated power to smash entrenched deadlocks—yet precisely because everything hinges on one officeholder, he stands largely alone, and sooner or later he leaves.",

    { h: "After they leave", id: "after" },
    "Both men moved on. What stayed behind?",
    "Badong left the poverty list in April 2020 with the provincial government's approval, more than three years after Chen had gone. Poverty incidence fell from <b>39.09%</b> in early 2014 to <b>0.34%</b> in 2020; over three years of Chen’s term more than 2.6 billion yuan was invested and 322 villages gained concrete roads. He ran a vital leg, while others crossed the tape. Leaving the list took a whole relay of projects, money, resident work teams and assessment, not one person.",
    "What Chen built outside government looks worlds apart from county anti-corruption, yet serves the exact same logic. In 2017 he founded a children’s charity in Shenzhen; starting in 2018 it piloted childhood leukaemia aid in Heyuan, Guangdong, expanding to Qinghai and Gansu and reaching <b>540 children</b> by late 2025. By his account, illness-driven poverty among Heyuan patient families fell from <b>58.8%</b> to <b>9.4%</b>. Commissioning Peking and Fudan universities to run health technology assessments on two paediatric leukaemia drugs helped both enter China’s national medical insurance list—saving patients an estimated 250 million yuan annually, an achievement he cautions he “would not claim was all our doing.”",
    "Notice the shift. In Badong he relied on his own will to catch corrupt officials one by one; with the insurance list he got evidence into a set of rules. Cash rescues one child; placing a drug on the national list rescues the next, and the next after that, without the founder needing to be in the room.",
    {
      contrast: {
        left: {
          tag: "Badong · Willpower breaks the jam",
          head: "Concentrated authority, concentrated peril",
          body: "Unscripted speeches and hands-on anti-corruption broke local capture—yet threats, burnout, and continuity all hung on one officeholder who would inevitably depart.",
        },
        right: {
          tag: "After office · Evidence written into rules",
          head: "Systems that run without the founder",
          body: "Health technology assessments turned charitable relief into permanent national insurance coverage—and the 2026 pay dispute showed public accounting binds the founder too.",
        },
      },
    },
    "Rules reach their maker as well. In January 2026 the foundation’s annual report disclosed pre-tax pay of about <b>730,000 yuan</b> for 2024 (<b>902,700 yuan</b> in 2023), sparking public debate. After inquiries from civil affairs regulators the foundation reported no violations, and Chen announced he would hand over leadership and take no further salary. The dispute comes down to how an undertaking earns trust: by one person's austerity, or by accounts that stand up to inspection.",
    "Ruan became acting governor of Yunnan in late 2016, governor in January 2017, and Yunnan party secretary in November 2020 before stepping down in October 2021 to serve as a vice-chair of the National People’s Congress social development committee.",

    { h: "Mechanisms and where things stand", id: "outlook" },
    "Set the two cases beside more than a century of experience and three regularities recur.",
    { slot: "mechanism" },
    {
      list: [
        "<b>The engine is the leader.</b> In a fragmented matrix of bureaus and tiers, cross-cutting action often moves only when the top leader intervenes personally—from Zhang Zhidong’s mills to Wuhan’s Saturday table and Badong’s anti-corruption push.",
        "<b>The costs spill over.</b> Incentives reward outcomes visible inside one term while pushing costs elsewhere: debt onto successors, floods onto residents, personal peril onto the leader. Without matching guardrails, the stronger the engine, the wider the spillover.",
        "<b>The drive shaft is rules.</b> What survives a departure is never personal character alone, but written instruments—plans, budgets, court verdicts, insurance lists, and audited accounts. Zhang’s ironworks survived through merchant management; Badong exited poverty via an institutional relay; leukaemia aid endures inside the national drug list.",
      ],
    },
    "Over the past decade the constraint side has visibly tightened: the Budget Law and debt rules hem in local borrowing, while inspection and anti-corruption have become routine. That brings a fresh dilemma—balancing incentive against constraint. Too weak, and leaders offload costs onto tomorrow; too rigid, and ordinary officials choose inaction over risk. Recent tolerance-and-correction frameworks are an attempt to answer that second fear.",
    {
      contrast: {
        left: {
          tag: "Strongest Counter-Case (Steelmanning)",
          head: "“During infrastructure catch-up or entrenched capture, a forceful chief is the fastest breaker of jams”",
          body: "Defenders of strong-leader mobilisation argue that waiting for siloed bureaus to coordinate politely would have delayed Wuhan’s river-crossing metro by a decade and left Badong’s procurement rings intact. In narrow breakthrough windows, concentrating power and blame in one decisive officeholder works.",
        },
        right: {
          tag: "Where the Institutional Ceiling Lies",
          head: "“One leader can start the engine, but cannot guarantee replication or contain spillover”",
          body: "Granting that strong leaders press the starter button does not make personal rule a durable operating system: successors rarely inherit identical clout or zeal, and without matching budget and audit guardrails, debt, flood deficits, and personal peril compound. Mature governance lets ordinary officials deliver inside durable rules.",
        },
      },
    },
    "Over the long haul, the real prize is less finding another Chen or Ruan than building rules under which ordinary officials can deliver: turning the top leader’s Saturday meeting into standing inter-agency coordination, putting debt into transparent budgets, feeding third-party health assessments into policy, and holding charities to public-grade audits. As Deng Xiaoping put it in 1980, institutional questions are “more fundamental, comprehensive, stable and long-term” [^11]. More than a century of Chinese local government keeps circling back to that line.",

    { h: "What two cases cannot prove", id: "limits" },
    "Two careers illuminate mechanisms, not statistical averages. Both men are famous—an obvious survivor bias when thousands of quieter local leaders operate under very different constraints.",
    "Two source boundaries matter here. Several of Chen’s figures—87 arrested, the Heyuan poverty drop, and estimated insurance savings—come from his memoir or interviews (grade B) and are marked “by his own account” wherever cited. Both dossiers began as documentary fact files, whose narrative selection inevitably omits other angles. On Ruan’s legacy, achievements and costs stand side by side without a verdict.",
    { note: "No unproven claim about a living official is used; convicted cases are named by post, not by name.", title: "On naming" },

    { h: "Material, grading and checks", id: "sources" },
    "Every fact is graded by source: A for mainstream reporting or official notices; B for the person's own memoir or interviews; C for claims found only on self-media, never used as fact. The two timelines hold 55 events: 20 for Ruan, resting on Xinhua's official résumé and reporting by Yicai, The Paper and others; 35 for Chen, 30 graded A and 5 graded B.",
    "The project's first ideas were checked one by one, and what did not stand was cut or rewritten:",
    {
      table: {
        head: ["First idea", "What the check found", "Handling"],
        rows: [
          ["Ruan was Wuhan's 'former mayor'", "<b>Partly right</b>: mayor 2008–2010; by the building peak (2011–2016) he was party secretary", "Say 'in charge of Wuhan for nine years', keeping the two stages apart"],
          ["Moving to Yunnan was 'banishment'", "<b>Wrong</b>: a promotion from vice-ministerial to full ministerial rank, later provincial party secretary", "Cut"],
          ["A 'bounty' on Chen's life", "<b>No source</b>", "Use the documented threats and bomb-detection device"],
          ["He brought Badong out of poverty", "<b>Wrong</b>: Badong left the list in April 2020, over three years after he left", "Tell it as a relay"],
          ["A model for world politics", "<b>No basis</b>", "Use only verifiable honours"],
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
