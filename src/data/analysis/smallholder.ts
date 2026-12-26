/**
 * The smallholder study's analysis: a journal-depth literature review & research-design essay
 * laying out ten core papers (2018–2025) alongside official baseline context (CAS Northeast Black
 * Soil White Paper 2020; Third National Agricultural Census) before fieldwork begins. Every claim
 * about a paper is this study's own reading; no empirical results of our own exist yet, and the
 * text says so plainly.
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
  "中国科学院. 东北黑土地白皮书（2020）[R]. 哈尔滨: 中国科学院, 2021.",
  "国务院第三次全国农业普查领导小组办公室, 国家统计局. 第三次全国农业普查主要数据公报[R]. 北京: 2017.",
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
  "Chinese Academy of Sciences (2021). <i>White Paper on Northeast China's Black Soil (2020)</i>. Harbin: CAS (in Chinese).",
  "National Bureau of Statistics of China (2017). <i>Communiqué on Major Data of the Third National Agricultural Census</i>. Beijing (in Chinese).",
];

const zh: Analysis = {
  title: "小农何以行：数智赋能与小农户响应的研究现状与研究意义",
  dek: "无人机、传感器与智能农机已经开到了黑土地的村口，小农户接不接、接到什么程度、靠什么才接得住？十篇核心文献逐篇摊开在书桌上：已经知道的，还不知道的，和这项研究准备补上的那一块。",
  date: "2026 年 12 月",
  minutes: 22,
  blocks: [
    { h: "开到村口的工具", id: "why" },
    "卫星遥感、物联网传感器与智能农机，正一步步开进中国的田间地头。这套以数字与智能工具重塑耕作逻辑的“数智赋能”，被很多人视作破解“大国小农”困局、衔接小农户与现代农业的一把新钥匙。",
    "放进东北黑土地，这道题的分量立刻沉了下来。",
    "根据中国科学院发布的《东北黑土地白皮书（2020）》，东北黑土区总面积达 <b>109 万平方千米</b>，其中典型黑土耕地 <b>1,853.33 万公顷</b>（约 2.78 亿亩），商品粮调出量占到全国的三分之一[^11]。这块被称为“耕地中的大熊猫”的土地，同时拴着生态底线与国家粮仓。但长期高强度耕作之后，黑土层正在肉眼可见地“变薄、变瘦、变硬”：开垦前动辄 50—60 厘米的厚黑土，如今大面积降至 20—30 厘米，有机质含量也从开垦前的 6%—11% 跌至 1.5%—5%；而在自然条件下，形成 1 厘米黑土往往需要 200—400 年[^11]。",
    "更棘手的是，守在这块土地上的，并不是清一色的西方大农场。第三次全国农业普查给出了中国农业最硬的底色：全国小农户数量占农业经营主体总数的 <b>98% 以上</b>，经营着全国约 <b>70%</b> 的耕地，吸纳着近九成农业从业人员[^12]。一边是刻不容缓的黑土地“科技会战”，另一边是分散在千家万户田埂上的小农账本——图纸上的智能方案再严密，落到地里成与不成，最终都要过小农户的双手。",
    "这项研究尚处于设计阶段，还未进入田野采集数据。",
    "下面记录的，是动身下乡之前的一轮书桌盘点：把 2018—2025 年间十篇代表性核心文献逐篇摊开，看清既有学界究竟把哪几段路修通了、在哪几处卡住了壳、反方又会提出什么最锋利的质疑，以及我们准备在哪个空白格子里落笔。",

    { h: "技术怎样到村", id: "supply" },
    "翻开第一摞蓝色索引签卡片，几乎所有作者都站在技术供给这一边往前望。",
    "赵春江从宏观技术演进梳理智慧农业的现状与战略目标，把物联网感知、农业大数据与人工智能算法视作现代农业的新增长点——在他的蓝图里，耕作正从“看天吃饭、凭经验下种”走向精准感知与智能决策[^3]。殷浩栋、霍鹏与汪三贵则把视角放进更宽广的农业农村数字化转型：数字技术确实能够重构生产方式、催生乡村新业态、创新公共服务供给，可真正下沉到县域与村口时，三处硬约束一直拖着后腿——农村网络基础设施相对滞后、农业产业数字化进程偏慢、农民数字技能教育严重跟不上[^2]。",
    "具体落到东北黑土地，技术派走得更远。孙凝晖等人在中国科学院“黑土粮仓”科技会战的专题中，提出了一种极具雄心的工程构想——<b>“农业模拟器”</b>[^7]。它的核心思路不是单点卖几台传感器，而是借鉴科研“第五范式”，把遥感卫星、探地雷达与田间传感器采集到的全要素数据汇入信息空间，通过高粒度建模与实时仿真，跑通一条<b>“观察—判断—决策—执行”的智能 OODA 闭环</b>，最终实现黑土地保护“依靠数据决策、智能农机执行”[^7]。",
    { slot: "road" },
    {
      explainer: {
        tag: "机制拆解 · 供给侧的技术闭环",
        title: "“农业模拟器”与 OODA 环画得极严密，唯独少画了一个节点",
        lead: "孙凝晖等（2021）用计算科学的语言重绘了黑土地保护，但在工程闭环与村口现实之间，隔着一道很薄却极硬的墙：",
        items: [
          { k: "观察（Observe）", v: "卫星遥感、探地雷达与田间物联网实时回传土壤墒情、有机质与地温。" },
          { k: "判断与决策（Orient / Decide）", v: "信息空间里的全要素模拟器推演不同耕作、施肥与秸秆还田方案的长期水土与产量后果。" },
          { k: "执行（Act）", v: "智能农机与无人机按处方图下田作业，把模拟出的最优路径直接落进土层。" },
          { k: "被折叠的节点", v: "谁来为这套系统买单？如果模型建议免耕覆秸、但农户担心明春地温偏低晚出苗，谁有权按下“不执行”？" },
        ],
        source: "据孙凝晖等（2021，《中国科学院院刊》）与殷浩栋等（2020，《改革》）综合拆解。",
      },
    },
    "这三篇文献合在一起，把“技术能做什么、顶层该怎样布局、半路哪几段路基没修好”讲得相当透彻。可一路顺着供给链往下走，真正要把工具搬进自家地里、承担减产或赔钱风险的小农户，在蓝色这一摞卡片里几乎没有正面特写——他们大多只作为“被赋能的对象”出现，很少被当作会算账、会观望、也会用脚投票的决策主体。",

    { h: "小农户与数字素养", id: "literacy" },
    "把镜头摇回村口，第二摞绿色卡片讲的则是另一套逻辑：技术接不住，再亮的蓝图也只能悬在半空。",
    "叶敬忠、豆书龙与张明皓早在 2018 年就点破了中国农业现代化的主要矛盾——不是要不要消灭小农、照搬西方大农场，而是<b>小农户如何与现代农业实现有机衔接</b>[^1]。面对第三次农普呈现的“98% 经营主体、70% 耕地”格局，过去一度流行的“去小农化”想象并不成立；任何从城里和实验室送下去的新技术或新制度，最终都必须在分散小农的现实生计里过筛子[^1]。",
    "顺着小农户如何接住数字工具往下查，两项扎实的微观调查把<b>“数字素养”</b>推到了舞台中央，也揭开了同一套工具进村后的残酷分化。",
    { h3: "切片一：川渝 654 户，谁真正接住了乡村数字治理？" },
    "苏岚岚与彭艳玲在四川省和重庆市的国家数字乡村试点与非试点地区，走访了 <b>654 户农户</b>[^4]。他们没有把“会不会用微信”当成粗糙代理，而是把农民数字素养拆成了四把尺子——<b>数字化通用素养、社交素养、创意素养与安全素养</b>；同时，又把村里的能人细分为体制内精英、体制外经济能人与双重身份精英[^4]。",
    "测出来的结果很冷静。整体上看，农民的数字素养与参与数字治理的深度都还处在低位；更重要的是，数字素养对参与数字化党群教育、村务管理与民主监督的正向推力，在具有<b>体制内或双重身份的乡村精英</b>身上明显更强，而普通农户乃至单纯的体制外经济能人，并没有享受到同等的跃升[^4]。",
    { h3: "切片二：2021 年 CLES 调查，数字素养怎样变成绿色耕作？" },
    "如果说川渝样本看的是村务治理，杜凤君等人基于 2021 年<b>中国土地经济调查（CLES）</b>数据的有序 Probit 实证，则直接把链条接到了田间生产[^5]。他们的关键贡献在于打开了黑箱：数字素养并不是神奇地让农民“突然更有环保情怀”，而是实打实地沿着两条经济中介起作用——一方面帮助农户获取金融与农资信息、<b>缓解信贷约束</b>；另一方面帮助他们看清跨季市场与生态收益、<b>强化长期生产决策</b>，从而推动绿色生产行为的采纳[^5]。",
    "但异质性检验给出了一个让人背脊发凉的注脚：这条正向路径，在<b>本身所处数字环境更好、受教育水平更高</b>的农户身上最管用[^5]。",
    "几项研究指向同一个麻烦：数字鸿沟与经济鸿沟叠在一起，赋能的红利在小农户内部分布得并不均匀。",
    "接受程度，于是成了赋能落地绕不开的门槛。",
    {
      quote: "越是本来就具备文化、信息与组织优势的农户，越能把免费的数字工具折算成真金白银；工具本身未必排斥弱势小农，但素养与资金的两道筛子，把原有的差距又放大了一轮。",
      by: "综合苏岚岚、彭艳玲（2022）与杜凤君等（2023）实证发现的机制归纳",
    },

    { h: "黑土地上的采纳", id: "adoption" },
    "上面两项调查虽然扎实，却都还没踩在东北黑土上。把地图缩到东北黑土带，田头调查呈现出更立体的农民画像——在这里，要不要换一种耕法，牵动的是全家一整年的现金流。",
    "以吉林梨树县总结出的<b>“梨树模式”</b>为例，它代表了目前黑土地保护性耕作的旗舰技术体系：秋收后不再把玉米秸秆一烧了之或翻埋深耕，而是让秸秆覆盖地表，来年春天用专用免耕播种机直接破茬下种，并辅以宽窄行交替休耕。从土壤学账本看，这套做法能显著减少风蚀水蚀、保墒增碳，是遏制黑土变薄的硬招。",
    "可站在东北四月下旬的田埂上，农民脑子里打的是另一副算盘。",
    {
      explainer: {
        tag: "田头算账 · 为什么“梨树模式”在书上完美，在春播时却让人犹豫",
        title: "生态收益是十年慢账，春播风险是当年硬账",
        lead: "理解黑土区小农户的犹豫，必须把农学实验田的视角换回普通农户的春耕日程：",
        items: [
          { k: "地温与出苗风险", v: "东北无霜期短，厚厚的地表秸秆在早春会遮挡阳光、降低耕层地温；若遇低温春涝，出苗晚几天就可能影响秋收成熟度。" },
          { k: "专用农机门槛", v: "普通播种机在厚秸秆上容易拥堵架空，必须依赖重型免耕播种机；单户小农买不起，只能等合作社或农机手排期，错过农时谁负责？" },
          { k: "除草与病虫转移", v: "免耕后地表残茬改变草相与虫源，传统耕作经验部分失效，前两三年往往面临学习阵痛。" },
          { k: "账期错配", v: "黑土有机质回升要看三到五年的长期积累，但化肥、农机服务费和家庭开支，今年秋天就要结清。" },
        ],
        source: "田野决策机制背景，结合李文欢、王桂霞（2022）与尤诗雨等（2024）所讨论的黑土保护性耕作情境整理。",
      },
    },
    "正因如此，当你再读黑土区仅有的两篇微观农户调查，每一个统计显著的变量瞬间都有了体温。",
    "李文欢与王桂霞在典型黑土区调查了 <b>625 户</b>种植户，检验社会资本与技术认知如何推动保护性耕作的采纳[^8]。他们发现了三层极有意思的结构：第一，社会资本（村内熟人信任、互助与信息网络）和技术认知都显著正向拉动采纳；第二，拆开技术认知，农户觉得技术<b>“有用”</b>的分量明显重于觉得它<b>“好用”</b>；第三，这种响应并非铁板一块——不同经营规模、不同年龄段的农户，驱动采纳的路径各不相同[^8]。",
    {
      side: "为什么在 625 户黑土样本里，<b>“有用”</b>重过<b>“好用”</b>？对一季定全年的种植户来说，软件界面漂不漂亮、流程省不省两步点击只是锦上添花；真正决定他们把手伸出去的，是“隔壁老张按这个法子种了一年，苗齐不齐、省没省人工、年底有没有少打粮”。",
      title: "田头版 TAM：有用压过好用",
    },
    "尤诗雨、郎宇与王桂霞紧接着以吉林“梨树模式”为具体对象，进一步拆解了采纳意愿的外部推手：<b>经济激励、技术培训与示范带动</b>三者都对农户采纳保护性耕作的意愿产生清晰的正向影响[^9]。补贴托底降低第一年的试错恐惧，培训补上新农艺的操作盲区，而把示范田直接种在村口路边，则是最有说服力的风险消除器。",
    "换句话说，黑土地上要不要换一种耕法，从来不只是一本补贴账：村里的熟人网络、对减产风险的直觉判断、有没有人手把手带，全在天平上。研究数智赋能时，如果只把小农户当成对价格和补贴作反应的经济人，一定会漏掉最要紧的一半。",

    { h: "什么措施管用", id: "measures" },
    "既然单靠发传感器、推 App 走不通，学界开出的药方长什么样？第四摞褐色卡片指向了制度与配套。",
    "冯朝睿与徐宏宇把当前数字乡村建设的现实梗阻压缩为<b>“三难”</b>——城乡数字鸿沟难弥合、农业数字化转型难推进、乡村数字治理体系难形成[^6]。他们反对把数字乡村当成单纯的硬件采购工程，主张缩小接入鸿沟、培育农民素养、完善治理制度三条线必须协同咬合[^6]。",
    "刘晓洁、辛良杰、麻吉亮等人在 2025 年发表的最新研究，则把“因地制宜”落到了黑土区的空间格局上[^10]。东北黑土带并不是一块均质的黑板——三江平原低温冷湿、松嫩平原西部风沙半干旱、东部漫川漫岗水土流失突出，不同亚区的气候、坡度与作物结构差异极大。他们的区域适宜性评估直指要害：黑土地保护模式不能“一刀切”照搬单一模板，必须和当地自然禀赋、农户真实生产需求严丝合缝，配以<b>定制化的技术支持与针对性培训</b>，推广才谈得上实效[^10]。",
    "十篇文献读到这里，浮出一个几乎一致的共识：管用的赋能，得靠技术、培训、组织与政策打一套组合拳。",
    "可其中哪一拳真起作用、起多大作用，这十篇里还没有一篇放在同一套框架里比较过。",
    "把四篇实证调查检验过的因素和结果排进一只文献目录柜，问题立刻露了馅：苏岚岚测了数字素养与数字治理，杜凤君测了数字素养与绿色生产，李文欢测了社会资本、技术认知与保护性耕作，尤诗雨测了激励、培训、示范与采纳意愿——每一家都拉开了一两个抽屉，却没有哪一列是从头开到底的。在资源有限的县乡财政里，如果补贴、培训、示范和数字服务只能先保两项，既有文献其实给不出排序。",

    { h: "反方发问：土地托管与合作社，能不能绕开小农户？", id: "counter" },
    "写到这里，必须先替最挑剔的农业经济学家递出一把刀。",
    "一个极有分量的反方质疑会这样问：东北本就是中国户均耕地规模最大的片区之一，这些年村级合作社、大型农机服务组织和<b>“土地全程托管”</b>铺开得极快。既然无人机飞防、免耕播种机和遥感监测完全可以由合作社统一采购、专业机手统一作业，小农户只要签份托管协议就行——那我们费这么大劲研究小农户自己的数字素养与技术接受，是不是多此一举？",
    "这个反问打得很准，绝不能轻轻带过。如果农业社会化服务已经彻底替小农接管了一切决策，把“小农个人会用多少数字工具”当成核心解释变量，确实会失焦。",
    "但只要把镜头再往村里推近半步，会发现社会化服务并没有把小农户从决策桌上抹掉，只是<b>改写了他们面临的选择题</b>：",
    {
      contrast: {
        left: {
          tag: "反方设想 · 服务替代小农",
          head: "工具交给合作社，小农不必懂技术",
          body: "只要农机合作社与托管组织掌握智能农机、遥感处方与免耕播种技术，小农只需按亩付费购买服务，数字鸿沟便可在组织层面被直接绕开。",
        },
        right: {
          tag: "田头现实 · 委托权仍在农户手里",
          head: "选不选托管、信不信新耕法，仍由小农拍板",
          body: "把地交给谁管、允不允许在自家承包地上留秸秆免耕、怎样核验托管方有没有偷工减料或错失农时——这本身就是一场更高阶的信息甄别与信任博弈。",
        },
      },
    },
    "更何况，服务组织在黑土带内部的覆盖并不均匀：连片大田、交通便利的示范村容易凑成托管规模，而地块细碎、年龄偏高、留守经营的边缘农户，恰恰最难被商业化农服顺畅兜住。因此，真正严谨的研究设计不能把“小农”想象成必须亲自开智能拖拉机的个体户，也不能假设合作社能自动替所有人做主——在即将展开的田野调查中，我们必须把<b>“直接采纳型小农”</b>与<b>“经由托管/合作社间接接入型小农”</b>分开测量，看数字素养、信任与政策组合在两条路径里各自起什么作用。",

    { h: "三处空白，和我们要补的那一块", id: "gaps" },
    "把四摞卡片和反方的追问一并摊回书桌，技术路径、数字素养、保护性耕作采纳各自已有扎实积累，但交界处仍有三道显眼的空隙：",
    {
      list: [
        "<b>单向的赋能假设。</b>多数研究默认技术是自上而下单向输入的，较少在“赋能—响应”的双向拉扯里打量小农户自身的能动性——包括他们如何选择性接受、如何借由社会化服务间接接入，以及在什么条件下理性拒绝。",
        "<b>紧扣黑土地与数智工具的微观实证偏少。</b>研究数字素养的调查（如川渝治理、CLES 绿色生产）多未落到东北黑土地的特殊生态与农时风险里；而扎根黑土地的采纳研究（如 625 户保护性耕作、梨树模式）又尚未把“数智赋能工具”作为核心解释变量纳入检验。",
        "<b>组合拳缺少同框比较。</b>“哪些措施真正有效”常被笼统提及，却缺少把经济激励、技术培训、田间示范、数字信息服务与社会化托管放进同一套实证框架里辨识比重的同框检验。",
      ],
      ordered: true,
    },
    "这正是本研究打算落笔的位置：在数智赋能黑土地的具体框架里，先把小农户的接受程度与关键卡点描画清楚，再逐项甄别真正起正向作用的赋能措施。",
    {
      explainer: {
        tag: "田野动身前 · 研究设计检验清单",
        title: "这三处空白，准备怎样落成可测量的田野问题？",
        lead: "在真正进入东北黑土区问卷与访谈之前，我们将把上述文献缺口拆成四组可检验的操作化维度（具体抽样与量表将在田野预调研后最终定稿）：",
        items: [
          { k: "响应的梯度", v: "不再只问“愿不愿意”的二分题，而是区分“听说—了解—经托管间接使用—亲自采纳—持续复种”五个真实梯级。" },
          { k: "素养与风险双轨", v: "同时测量数字素养（参照苏岚岚等四维结构）、感知有用性/易用性（参照李文欢等）以及春播地温/减产的感知风险。" },
          { k: "双路径对照", v: "把“直接自营采纳”与“通过合作社/土地托管接入”分开记账，正面回应反方关于社会化服务替代效应的检验。" },
          { k: "措施同框比重", v: "在同一份黑土农户样本内，并行评估补贴、培训、邻里示范、数字农情推送与农机服务可得性对采纳梯度的相对贡献。" },
        ],
        source: "计划中的田野操作化框架；尚未采集一手样本数据。",
      },
    },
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
    "这一页里的每一条结论都来自既有文献与公开统计，不是本研究的实证发现——我们尚未进入田野收集一手数据。此外，这十篇文献是围绕四个核心问题选取的代表性研究，并非穷尽式的系统综述，不能拿来推算某个研究方向的发文总量或整体趋势。",
    "各篇实证研究的抽样地区、样本结构与调查年份各不相同（例如川渝 654 户聚焦乡村数字治理、2021 年 CLES 聚焦绿色生产、黑土区 625 户聚焦保护性耕作），结论不能直接横向拼接，也不能简单外推至整个东北黑土区。对各篇文献的概括出自作者阅读，引用请以原文为准。",

    { h: "文献怎样选、怎样读", id: "reading" },
    "围绕四个问题取代表性研究：技术怎样到村；小农户的处境与数字素养；黑土地保护技术的采纳；什么措施管用。十篇文献发表于 2018—2025 年。",
    "每篇记录研究对象、证据类型与核心结论，并将两类文献分开对照：四篇基于农户调查数据的实证研究（苏岚岚、彭艳玲；杜凤君等；李文欢、王桂霞；尤诗雨等），其余六篇为论述、战略研判或区域评估。前一类回答“农户怎样回应”，后一类回答“技术与政策该怎样布局”。两类并排放在书桌上，空白处自然就露了出来。",
    {
      table: {
        head: ["年份", "作者与期刊", "视角归类", "证据与样本", "核心发现", "留下的空位"],
        rows: [
          ["2018", "叶敬忠等 · 《中国农村经济》[^1]", "小农户一侧", "理论与政策论述", "小农户与现代农业有机衔接是中国农业现代化主要矛盾，反思“去小农化”", "未专门展开数智工具与黑土情境"],
          ["2019", "赵春江 · 《智慧农业》[^3]", "技术供给", "战略与技术综述", "物联网、大数据、AI 正成为农业新增长点", "侧重宏观技术演进，少触及小农微观接受"],
          ["2020", "殷浩栋等 · 《改革》[^2]", "技术供给", "机理与策略分析", "数字化转型变革生产与服务，但受制于网络、产业与技能三处短板", "停留在宏中观机制，缺农户层面实证检验"],
          ["2021", "冯朝睿、徐宏宇 · 《云南师大学报》[^6]", "措施与制度", "实践困境分析", "概括数字乡村“三难”，主张鸿沟、素养与制度协同推进", "缺不同措施之间的实证比重比较"],
          ["2021", "孙凝晖等 · 《中国科学院院刊》[^7]", "技术供给", "工程架构设计", "提出基于第五范式与 OODA 环的黑土“农业模拟器”", "聚焦数据与农机闭环，未纳入小农决策变量"],
          ["2022", "苏岚岚、彭艳玲 · 《农业技术经济》[^4]", "小农户一侧", "川渝 654 户实证", "构建四维数字素养；精英身份（尤其体制内/双重精英）驱动显著更强", "因变量为乡村治理参与，非东北黑土耕作"],
          ["2022", "李文欢、王桂霞 · 《中国生态农业学报》[^8]", "小农户一侧", "黑土区 625 户实证", "社会资本与技术认知促采纳，“有用”重于“好用”，规模与年龄分化", "未引入数智赋能工具与数字素养变量"],
          ["2023", "杜凤君等 · 《世界农业》[^5]", "小农户一侧", "2021 CLES 实证", "数字素养经缓解信贷约束与强化长期决策促绿色生产，高学历更受益", "非东北黑土保护性耕作专项样本"],
          ["2024", "尤诗雨等 · 《中国农机化学报》[^9]", "小农户一侧", "吉林“梨树模式”实证", "经济激励、技术培训、示范带动均明显影响保护性耕作采纳意愿", "聚焦传统农艺推广，未与数字赋能同框检验"],
          ["2025", "刘晓洁等 · 《中国科学院院刊》[^10]", "措施与制度", "区域适宜性评估", "黑土保护模式须匹配区域自然禀赋与农户需求，定制支持与培训", "侧重宏观适宜区划，未做农户微观措施排序"],
        ],
        caption: "书桌十篇核心文献（2018—2025）档案对照表。四篇实证调查与六篇理论/战略/评估研究并列排开，所有概括均出自作者阅读，引用请以原文为准。",
        fold: 5,
        stack: true,
      },
    },
  ],
  notes: REFS_ZH,
};

const en: Analysis = {
  title: "How smallholders move: the state of research on digital empowerment and smallholder response, and why it matters",
  dek: "Drones, sensors and smart tractors have reached the edge of Northeast China's black soil. Do smallholders take them up, how far, and what makes them stick? Ten core papers laid out on one desk: what is known, what is missing, and the empty slot this study plans to fill.",
  date: "December 2026",
  minutes: 22,
  blocks: [
    { h: "Tools at the village gate", id: "why" },
    "Remote sensing, field sensors, and smart machinery are steadily arriving at China’s village gates. Many look to this “digital empowerment”—digital and intelligent tools reshaping how farms operate—as a new lever for bridging smallholders and modern agriculture.",
    "Set on Northeast China's black soil, the stakes sharpen immediately.",
    "According to the Chinese Academy of Sciences’ <i>White Paper on Northeast China's Black Soil (2020)</i>, the region spans <b>1.09 million square kilometres</b>, with <b>18.53 million hectares</b> of typical black-soil farmland supplying roughly one third of China’s commercial grain outflow[^11]. Often called “the giant panda of farmland,” this soil anchors both ecology and national grain security. Yet decades of intensive cultivation have left it visibly thinner, leaner, and harder: topsoil that once ran 50–60 cm deep has shrunk widely to 20–30 cm, organic matter has dropped from 6%–11% before reclamation to 1.5%–5%, and nature needs 200–400 years to rebuild a single centimetre[^11].",
    "Nor is this landscape worked by uniform Western megafarms. China’s Third National Agricultural Census established the bedrock reality of “a large country of small farms”: smallholders account for <b>more than 98%</b> of all farming entities, work roughly <b>70%</b> of the nation’s cropland, and hold nearly nine-tenths of the farm workforce[^12]. On one side stands an urgent national campaign to save the black soil with smart technology; on the other sit millions of household ledgers at the edge of the field. No engineering blueprint succeeds on paper alone—it must pass through smallholder hands.",
    "This study is still at its design stage, before fieldwork begins.",
    "What follows is the desk audit behind that design: ten representative core papers from 2018–2025 laid out side by side to show which stretches of road have been paved, where the literature stalls, what the sharpest counter-argument looks like, and where we intend to dig.",

    { h: "How tools reach the village", id: "supply" },
    "Open the first blue-tabbed stack of cards and nearly every author looks outward from the supply side.",
    "Zhao Chunjiang traces the technical arc and strategic goals of smart agriculture, casting IoT sensing, agricultural big data, and AI algorithms as farm growth’s next engine—moving cultivation from weather-watching and habit toward precision sensing and data-guided decisions[^3]. Yin Haodong, Huo Peng, and Wang Sangui widen the lens to rural digital transformation: digital tools can remake production, spark rural enterprises, and renew public services, yet three stubborn constraints pull back the whole push at county and village level—lagging rural networks, slow industrial digitalisation, and a deep shortage of digital-skills training[^2].",
    "On the black soil itself, engineers push the vision further still. In a special issue backing the CAS “Black Soil Granary” initiative, Sun Ninghui and colleagues propose an ambitious architecture—an <b>“agricultural simulator”</b>[^7]. Rather than dropping isolated sensors into fields, they draw on “fifth-paradigm” computational science to fuse satellite remote sensing, ground-penetrating radar, and live field telemetry into a real-time <b>OODA loop (Observe–Orient–Decide–Act)</b>, aiming for black-soil conservation “decided by data and carried out by smart machinery”[^7].",
    { slot: "road" },
    {
      explainer: {
        tag: "Mechanism · The supply-side technical loop",
        title: "The “agricultural simulator” closes the data loop—but leaves out one node",
        lead: "Sun et al. (2021) recast black-soil protection in the language of systems engineering, yet one thin, stubborn wall sits between the digital loop and the village lane:",
        items: [
          { k: "Observe", v: "Satellites, ground-penetrating radar, and field sensors stream real-time soil moisture, organic matter, and temperature." },
          { k: "Orient & Decide", v: "A whole-element simulator tests tillage, fertiliser, and straw-mulch scenarios in silico to select an optimal plan." },
          { k: "Act", v: "Smart tractors and drones execute prescription maps directly on the plot." },
          { k: "The folded node", v: "Who pays for the loop—and when the model recommends straw-mulched no-till while a farmer worries cold spring soil will delay germination, who holds the veto?" },
        ],
        source: "Synthesised from Sun et al. (2021, <i>Bulletin of the CAS</i>) and Yin et al. (2020, <i>Reform</i>).",
      },
    },
    "Taken together, these three studies map clearly what digital tools can do and where infrastructure breaks along the way. Yet the smallholder at the far end of the chain—the person who must shoulder the cash outlay and yield risk on real plots—seldom gets a close-up in this blue stack, appearing mostly as a passive recipient rather than a bargaining, calculating actor.",

    { h: "Smallholders and digital literacy", id: "literacy" },
    "Swing the camera down to the village lane, and the green stack tells a different story: if smallholders cannot absorb the tools, supply halts at the gate.",
    "As early as 2018, Ye Jingzhong, Dou Shulong, and Zhang Minghao named the central tension of China’s farm transition: not how to sweep smallholders aside for Western-style megafarms, but <b>how to link smallholders organically with modern agriculture</b>[^1]. Against the census reality of 98% of farms and 70% of cropland, fantasies of “de-smallholderisation” do not hold; every tool or policy dispatched from laboratories must survive the sieve of smallholder livelihoods[^1].",
    "Tracing how farmers actually answer digital tools brings <b>digital literacy</b> to centre stage—and two empirical surveys expose how unevenly the gains split once tools arrive.",
    { h3: "Case slice 1: 654 households in Sichuan and Chongqing" },
    "Su Lanlan and Peng Yanling surveyed <b>654 farm households</b> across national digital-village pilot and non-pilot areas in Sichuan and Chongqing[^4]. Rather than using a crude smartphone yes/no proxy, they built a four-dimensional measure—<b>general, social, creative, and safety digital literacy</b>—and distinguished institutional village elites, economic elites outside the system, and dual-identity elites[^4].",
    "The verdict is sobering. Average digital literacy and participation in digital village governance remain low; more strikingly, digital literacy’s positive lift on joining digital governance is markedly stronger among <b>institutional and dual-identity rural elites</b>, whereas ordinary smallholders—and even purely economic elites without institutional ties—do not see the same jump[^4].",
    { h3: "Case slice 2: 2021 CLES data on green production" },
    "If the Sichuan–Chongqing survey tracks governance, Du Fengjun and colleagues connect digital literacy directly to farming practice using 2021 <b>China Land Economic Survey (CLES)</b> data in an ordered probit framework[^5]. Opening the black box, they show that digital literacy does not magically convert farmers into environmentalists; it operates through two concrete economic channels—helping households access information that <b>eases credit constraints</b>, and sharpening visibility into multi-season returns that <b>strengthens long-term production decisions</b>[^5].",
    "Yet their heterogeneity tests add a sobering footnote: the boost lands strongest on households with <b>higher schooling and richer local digital environments</b>[^5].",
    "Together these studies point to an uncomfortable layering: the digital divide sits right atop the economic divide, distributing empowerment gains unevenly across smallholders.",
    "Acceptance becomes a threshold empowerment cannot avoid.",
    {
      quote: "Households already equipped with schooling, networks, and institutional footing convert free digital tools into concrete gains fastest; the tool rarely excludes weaker smallholders by design, yet literacy and credit filters widen the original gap.",
      by: "Synthesis of empirical mechanisms in Su & Peng (2022) and Du et al. (2023)",
    },

    { h: "Adoption on black soil", id: "adoption" },
    "Neither survey above was conducted on Northeast black soil. Narrow the map to the black-soil belt and field studies sketch a farmer far richer—and far more rational—than textbook subsidy models assume.",
    "Take Jilin’s flagship <b>“Lishu model”</b> of conservation tillage: instead of burning maize stalks or deep-ploughing bare earth every autumn, straw stays on the surface as mulch, specialised no-till drills slice narrow slots to sow directly in spring, and wide–narrow rows rotate fallow strips. On an agronomic ledger, it slashes wind and water erosion while rebuilding soil carbon.",
    "Stand on a black-soil ridge in late April, however, and a household runs a much tighter ledger.",
    {
      explainer: {
        tag: "Field ledger · Why the Lishu model looks flawless on paper yet gives farmers pause in spring",
        title: "Ecological gain is a ten-year ledger; spring germination risk is due this autumn",
        lead: "To read smallholder hesitation fairly, trade the experimental station’s horizon for one household’s spring calendar:",
        items: [
          { k: "Cold soil & emergence", v: "Northeast China’s frost-free window is short; thick surface straw shades early spring sun, slows topsoil warming, and risks delayed emergence in wet, cold springs." },
          { k: "Machinery bottleneck", v: "Conventional drills clog in heavy straw, requiring heavy no-till seeders. Smallholders cannot own them individually and must queue for cooperative machinery—at the mercy of narrow planting windows." },
          { k: "Weeds & learning curve", v: "Leaving residue shifts weed and pest patterns, rendering old tillage intuition unreliable during the first two or three transition seasons." },
          { k: "Horizon mismatch", v: "Soil organic matter recovers over three to five years, while seed, custom machinery fees, and household bills come due at harvest." },
        ],
        source: "Field decision context grounded in the black-soil conservation setting studied by Li & Wang (2022) and You et al. (2024).",
      },
    },
    "Seen through that spring ledger, every statistically significant variable in the two black-soil household surveys immediately acquires weight.",
    "Surveying <b>625 farming households</b> in a typical black-soil region, Li Wenhuan and Wang Guixia tested how social capital and technology cognition shape conservation-tillage adoption[^8]. Three results stand out: both social capital (neighbourhood trust and information ties) and cognition drive adoption; inside cognition, <b>perceived usefulness</b> outweighs <b>perceived ease of use</b>; and the driving pathways diverge sharply across farm sizes and age cohorts[^8].",
    {
      side: "Why did <b>perceived usefulness</b> outweigh <b>perceived ease of use</b> across 625 black-soil households? When one harvest funds a whole year, a slick interface is secondary; what moves a farmer’s hand is watching a trusted neighbour’s field hold its stand, save labour, and come through autumn without a yield penalty.",
      title: "Field-level TAM: useful over easy",
    },
    "Focusing directly on Jilin’s “Lishu model,” You Shiyu, Lang Yu, and Wang Guixia trace the external levers on adoption willingness: <b>economic incentives, technical training, and local demonstration</b> all exert clear positive effects[^9]. Subsidies cushion first-year downside, training fills agronomic blind spots, and a working demo plot along the village road speaks louder than any brochure.",
    "In short, choosing a tillage system on black soil is never a pure price equation: social networks, risk intuition, and hands-on coaching sit right beside money. Research on digital empowerment that treats smallholders only as reacting to prices and subsidies will miss something essential.",

    { h: "What measures work", id: "measures" },
    "If pushing hardware down alone stalls, what does the literature recommend instead? The fourth brown-tabbed stack turns to institutions and tailored delivery.",
    "Feng Chaorui and Xu Hongyu distil the bottlenecks of digital-village building into <b>“three difficulties”</b>: bridging the urban–rural digital divide, advancing farm digitalisation, and establishing digital village governance—arguing that access, literacy, and institutional design must advance together rather than as isolated hardware grants[^6].",
    "In 2025, Liu Xiaojie, Xin Liangjie, Ma Jiliang, and colleagues anchor that lesson in Northeast China’s geography[^10]. The black-soil belt is no uniform slab: the cold, wet Sanjiang Plain, the windy semi-arid western Songnen Plain, and the sloping hills of eastern Jilin and Liaoning face sharply different erosion and moisture regimes. Their regional suitability assessment stresses that conservation models fail when stamped out uniformly; promotion works only when matched to local endowments and real household demand with <b>customised technical support and targeted training</b>[^10].",
    "Across all ten cards, one consensus stands out: effective empowerment requires a coordinated package of technology, training, organisation, and policy.",
    "None of these ten papers compares, within one frame, which part of the combination really works, and how much.",
    "File the four survey-based studies into one catalogue cabinet—factors along the rows, outcomes along the columns—and the gap shows at a glance. Su and Peng tested literacy against governance; Du et al. tested literacy against green farming; Li and Wang tested social capital and cognition against tillage adoption; You et al. tested incentives, training, and demos against willingness. Each study pulled open one or two drawers, yet not a single column stands open top to bottom. For a county budget that can afford only two priorities first, the literature still cannot rank the package.",

    { h: "The counter-argument: can land trusteeship bypass smallholders?", id: "counter" },
    "Before naming our research gaps, we owe the sharpest objection to agricultural economists who study Northeast China.",
    "A tough critic would put it plainly: average plots in Northeast China are already larger than in the south, and village cooperatives plus <b>full-process land trusteeship (agricultural socialised services)</b> are expanding rapidly. If cooperatives buy the drones, run the heavy no-till seeders, and read the satellite prescription maps while smallholders simply sign a service contract, why spend fieldwork measuring individual smallholders’ digital literacy and acceptance at all?",
    "It is a serious challenge—and ducking it would weaken any study design. If service providers truly made every agronomic call on households’ behalf, treating individual gadget fluency as the main bottleneck would miss the mark.",
    "Look half a step closer at village contracts, though, and socialised services do not remove smallholders from the decision table; they <b>rewrite the choice smallholders face</b>:",
    {
      contrast: {
        left: {
          tag: "The objection · Service substitution",
          head: "Hand tools to co-ops; bypass the literacy gap",
          body: "Once machinery cooperatives and trusteeship providers operate smart tractors, drones, and no-till drills, smallholders simply pay per mu—sidestepping individual digital divides at the organisational layer.",
        },
        right: {
          tag: "Village reality · Delegation is still a choice",
          head: "Who to trust, and whether to accept new tillage, stays with the household",
          body: "Choosing whether to sign a trusteeship contract, permitting straw-mulched no-till on contracted land, and verifying whether a provider cut corners or missed the planting window remain high-stakes information and trust decisions.",
        },
      },
    },
    "Coverage is uneven too: contiguous flat plots near main roads attract commercial trusteeship easily, while fragmented plots and ageing households sit at the fringe of service networks. A rigorous design therefore must neither assume every smallholder drives a smart tractor alone nor pretend co-ops settle everything automatically—our planned fieldwork explicitly separates <b>direct adopters</b> from <b>service-mediated adopters</b> to test how literacy, trust, and policy mixes operate along both routes.",

    { h: "Three gaps—and the slot this study plans to fill", id: "gaps" },
    "Set all four stacks and the counter-argument back on one table, and a mature literature still leaves three unmistakable openings:",
    {
      list: [
        "<b>One-way empowerment.</b> Too many accounts treat digital tools as a one-way push from above, under-examining smallholder agency inside a two-way exchange of empowerment and response—including selective uptake, service-mediated adoption, and rational refusal.",
        "<b>Thin black-soil empirical evidence on digital tools.</b> Digital-literacy surveys (Sichuan–Chongqing governance, CLES green farming) rarely sit inside the black soil’s acute spring-temperature and erosion trade-offs, while black-soil tillage surveys (the 625-household and Lishu studies) have not yet placed digital empowerment tools at the centre.",
        "<b>Untested packages.</b> Everyone endorses a “mix of measures,” yet systematic side-by-side comparison of incentives, training, demonstration, digital advisories, and socialised services within one household frame is still missing.",
      ],
      ordered: true,
    },
    "That empty intersection is where this study sets its sights: mapping smallholders’ actual acceptance and bottlenecks on the black soil, then testing which support measures genuinely move adoption.",
    {
      explainer: {
        tag: "Before fieldwork · Operationalisation checklist",
        title: "Turning three literature gaps into measurable field questions",
        lead: "Before entering Northeast black-soil counties with questionnaires and interviews, we translate the three openings into four testable dimensions (final sampling and scales to be locked after pre-testing):",
        items: [
          { k: "Adoption ladder", v: "Replace binary “willing or not” items with a five-step gradient: heard of → understood → service-mediated use → direct trial → sustained multi-season use." },
          { k: "Literacy × risk", v: "Measure four-dimensional digital literacy (after Su & Peng), perceived usefulness vs. ease (after Li & Wang), and perceived spring emergence / yield risk side by side." },
          { k: "Two pathways", v: "Track direct self-managed uptake separately from cooperative/trusteeship-mediated uptake to test the service-substitution counter-argument head-on." },
          { k: "In-frame ranking", v: "Compare subsidies, hands-on training, neighbour demos, digital advisories, and machinery-service access within the same black-soil household sample." },
        ],
        source: "Planned field operationalisation framework; no primary survey data have been collected yet.",
      },
    },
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
    "Every empirical finding cited on this page belongs to the ten reviewed papers and published official reports, not to this study—no new field data have been collected yet. The ten works are representative readings chosen around four questions rather than a systematic review, and cannot measure overall publication volume or trends.",
    "Because the four survey-based papers differ in region, outcome, sample frame, and year (654 households in Sichuan–Chongqing governance, 2021 CLES green farming, 625 black-soil households, and Jilin’s Lishu model), their numbers cannot be compared directly or generalised to the entire black-soil belt. Each summary reflects the author’s reading; cite the original papers.",

    { h: "How the papers were chosen and read", id: "reading" },
    "Representative studies were selected around four questions: how technology reaches the village, smallholders’ situation and digital literacy, adoption of black-soil conservation, and which measures work. The ten papers appeared between 2018 and 2025.",
    "For each paper we noted its subject, evidence type, and main finding, keeping two groups separate: four empirical household-survey studies (Su and Peng; Du et al.; Li and Wang; You et al.) and six strategy, argument, or regional-assessment papers. The first kind answers how farmers respond; the second, how technology and policy should be laid out. Laid side by side on one desk, the blank slot shows itself.",
    {
      table: {
        head: ["Year", "Authors & journal", "Vantage", "Evidence / sample", "Core finding", "What stays open"],
        rows: [
          ["2018", "Ye et al. · <i>China Rural Economy</i>[^1]", "Smallholder", "Theoretical & policy essay", "Linking smallholders organically with modern farming is the core tension; critiques “de-smallholderisation”", "Does not focus on digital tools or black-soil conservation"],
          ["2019", "Zhao · <i>Smart Agriculture</i>[^3]", "Supply side", "Strategic & technical review", "IoT, big data, and AI are emerging as new drivers of agricultural growth", "Macro technical arc; limited view of smallholder uptake"],
          ["2020", "Yin et al. · <i>Reform</i>[^2]", "Supply side", "Mechanism & strategy study", "Digitalisation reshapes farming and services, held back by networks, slow industry uptake, and skills", "Macro–meso analysis without household-level survey tests"],
          ["2021", "Feng & Xu · <i>J. Yunnan Normal Univ.</i>[^6]", "Measures", "Institutional diagnosis", "Summarises “three difficulties” of digital villages; urges coordinated access, literacy, and governance", "No empirical ranking across competing policy levers"],
          ["2021", "Sun et al. · <i>Bulletin of the CAS</i>[^7]", "Supply side", "Engineering architecture", "Proposes a fifth-paradigm “agricultural simulator” and OODA loop for black-soil protection", "Closes the sensor–machine loop without smallholder decision nodes"],
          ["2022", "Su & Peng · <i>J. Agrotech. Econ.</i>[^4]", "Smallholder", "654 households (Sichuan & Chongqing)", "Four-dimensional digital literacy; institutional & dual-identity elites gain far more governance lift", "Outcome is village digital governance, not black-soil farming"],
          ["2022", "Li & Wang · <i>Chin. J. Eco-Agric.</i>[^8]", "Smallholder", "625 black-soil households", "Social capital & cognition drive conservation tillage; usefulness outweighs ease; size/age heterogeneity", "Does not integrate digital empowerment tools or digital literacy"],
          ["2023", "Du et al. · <i>World Agriculture</i>[^5]", "Smallholder", "2021 CLES survey (ordered probit)", "Digital literacy boosts green farming via credit relief & long-term planning; stronger for higher schooling", "Not anchored in Northeast black-soil conservation tillage"],
          ["2024", "You et al. · <i>J. Chin. Agric. Mech.</i>[^9]", "Smallholder", "Jilin “Lishu model” survey", "Economic incentives, technical training, and demonstrations significantly lift adoption willingness", "Examines traditional extension without digital-tool comparison"],
          ["2025", "Liu et al. · <i>Bulletin of the CAS</i>[^10]", "Measures", "Regional suitability assessment", "Conservation models must match regional endowments and farmer demand with tailored support & training", "Regional zoning focus; lacks household-level measure ranking"],
        ],
        caption: "Archival comparison matrix of the ten core papers (2018–2025) on the desk, pairing four household surveys beside six argument, architecture, and regional studies. Summaries reflect the author’s reading; cite originals.",
        fold: 5,
        stack: true,
      },
    },
  ],
  notes: REFS_EN,
};

export const smallholder: Record<Lang, Analysis> = { zh, en };
