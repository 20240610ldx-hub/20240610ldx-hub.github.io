import type { L } from './research';

export const recordNotes: Record<string, {
  source: L;
  method: L;
  evidence: Partial<Record<'fact' | 'estimate' | 'scenario' | 'judgment', L>>;
}> = {
  'urban-agriculture-cooling': {
    source: {
      zh: '国际对读用 Tomatis 等（2024）表 5、6。原报告表 2、5、6 用到高德地图兴趣点、Landsat 8/9 地表温度和 GHS-POP 2025 人口数据。',
      en: 'International comparison: Tomatis et al. (2024), Tables 5–6. The original Tables 2, 5 and 6 draw on Amap points of interest, Landsat 8/9 surface temperatures and GHS-POP 2025 population data.',
    },
    method: {
      zh: '先量每块地与周边的地表温差，再在同城将陆地型与普通农田、水产养殖与小水体比较。',
      en: 'The study measured how much cooler each patch was than its surroundings, then compared land-based sites with cropland and aquaculture with small water bodies in the same city.',
    },
    evidence: {
      fact: {
        zh: '卫星在上午十点半左右过境，研究取了 2023 至 2025 年每年 6 至 8 月的晴空观测。',
        en: 'The satellites passed overhead around 10:30 a.m., and the study used clear-sky observations from June through August in 2023–2025.',
      },
      estimate: {
        zh: '模型估计，七类陆地型斑块在 480 米范围内的全地表降温强度比普通农田低 0.42 至 0.69 K。',
        en: 'Across the seven land-based types, the model put cooling over all surfaces within 480 metres at 0.42–0.69 K less than for ordinary cropland.',
      },
      scenario: {
        zh: '若把斑块等面积迁到炎热的空地上，模拟中各市人口加权热超额的降幅中位数为 1.56 毫开尔文。',
        en: 'Moving patches to hot vacant land while keeping their area fixed would cut population-weighted excess heat by a median of 1.56 millikelvins across cities.',
      },
      judgment: {
        zh: '改占农田虽能让更多居民受益，原有农田损失的降温却可能抵消这份收益。',
        en: 'Converting cropland may reach more residents, yet the cooling lost from the original fields can outweigh that gain.',
      },
    },
  },
  'liaoning-school-age': {
    source: {
      zh: '报告表 2、3 依据辽宁省人口普查和年度国民经济和社会发展统计公报。',
      en: 'Tables 2 and 3 draw on Liaoning’s population censuses and annual statistical bulletins on economic and social development.',
    },
    method: {
      zh: '把每个年龄的孩子逐年往上推一岁，计入死亡和迁移，再按县级人口总数校准。',
      en: 'The study advanced each age group one year at a time, allowed for deaths and migration, and checked the totals against county populations.',
    },
    evidence: {
      fact: {
        zh: '辽宁省统计公报记载，2023 年跨省净流入 8.6 万人，2025 年净流入 4.5 万人。',
        en: 'Liaoning’s bulletins recorded net inflows from other provinces of 86,000 people in 2023 and 45,000 in 2025.',
      },
      estimate: {
        zh: '基准推算下，2030 年全省有 1,200,197 名 6 至 11 岁儿童，比校准后的 2025 年少 34.8%。',
        en: 'The baseline projection puts the number of children aged 6–11 at 1,200,197 in 2030, down 34.8% from the calibrated 2025 figure.',
      },
      scenario: {
        zh: '低、高两种情景分别假定 2026 至 2030 年全省每年净流出 11.5 万人或净流入 8.6 万人。',
        en: 'From 2026 through 2030, the low case assumes 115,000 net departures a year and the high case assumes 86,000 net arrivals.',
      },
      judgment: {
        zh: '到 2030 年满六岁的孩子在 2024 年底前都已出生，今后几年的出生率变化难以扭转这轮下降。',
        en: 'Everyone who will be at least six in 2030 was born by the end of 2024, leaving little scope for new births to reverse the decline.',
      },
    },
  },
  'smallholder-response': {
    source: {
      zh: '“小农户与数字素养”一节对读《农业技术经济》2022 年第 1 期与《世界农业》2023 年第 10 期的两项研究。',
      en: '“Smallholders and digital literacy” compares studies in Journal of Agrotechnical Economics (2022, issue 1) and World Agriculture (2023, issue 10).',
    },
    method: {
      zh: '按研究对象和实际考察的行为整理十篇文献，把四篇农户调查与六篇政策、战略或区域研究分开读。',
      en: 'The review sorted ten papers by whom and what they studied, separating four household surveys from six policy, strategy or regional studies.',
    },
    evidence: {
      fact: {
        zh: '川渝调查询问了 654 户农户，分别记录通用、社交、创意和安全四方面的数字素养。',
        en: 'The Sichuan–Chongqing survey covered 654 households and recorded general, social, creative and safety skills separately.',
      },
      estimate: {
        zh: '用 2021 年中国土地经济调查数据拟合的模型显示，受教育程度较高的农户中，数字素养与绿色生产的正向关联更强。',
        en: 'A model using the 2021 China Land Economic Survey found a stronger positive link between digital literacy and greener farming among better-educated farmers.',
      },
      judgment: {
        zh: '几项调查分别考察村务参与、绿色生产和采纳意愿，难以据此给补贴、培训和邻里示范排出先后。',
        en: 'Surveys of village affairs, farming practices and willingness to adopt them give little basis for ranking subsidies, training and demonstrations by neighbours.',
      },
    },
  },
  'local-governance': {
    source: {
      zh: '报告表 1 和表 3 分别核对了《第一财经》的武汉城建报道和湖北省政府 2020 年的贫困县摘帽通报。',
      en: 'Tables 1 and 3 check Yicai’s coverage of construction in Wuhan and the Hubei government’s 2020 notice on counties leaving the poverty list.',
    },
    method: {
      zh: '把武汉和巴东的 55 件事按时间排开，区分官方通报、媒体原始报道和当事人自述，再核对哪些事跨过了任期。',
      en: 'Two timelines place 55 events against terms of office, distinguishing official notices and original reporting from personal recollections.',
    },
    evidence: {
      fact: {
        zh: '湖北省政府在 2020 年 4 月批准巴东退出贫困县序列，距上任县委书记离任已过三年多。',
        en: 'Hubei approved Badong’s removal from the poverty list in April 2020, more than three years after the former county party secretary left office.',
      },
      judgment: {
        zh: '修路和正式摘帽分属不同任期，追踪项目和资金如何延续，才看得清几届班子各自做了什么。',
        en: 'Road building and formal removal from the list fell in different terms, so tracing projects and funding helps distinguish successive administrations’ contributions.',
      },
    },
  },
  'dormitory-life': {
    source: {
      zh: '2025 年宿舍生活访谈的两组回答见报告第 02 节边注“行为与归因的错位”。',
      en: 'Section 02 of the 2025 dormitory interviews report compares the two sets of answers in its sidebar on screen use and motives.',
    },
    method: {
      zh: '把每人讲的“典型一天”和“为何不出去”分开计数，后一个问题只计有记录的回答。',
      en: 'The study tallied accounts of a typical day separately from reasons for staying in, counting only recorded answers to each question.',
    },
    evidence: {
      fact: {
        zh: '16 人讲一天怎么过时都提到屏幕，解释为何不出门的 15 人中只有 3 人提到手机或游戏。',
        en: 'All 16 mentioned screens when describing their day, and only 3 of the 15 who gave reasons for staying in cited phones or games.',
      },
      judgment: {
        zh: '在这些叙述里，手机和游戏更像是留下以后打发时间的办法，对出门与否的解释力有限。',
        en: 'In these accounts, phones and games help explain how students passed the time once indoors more than why they stayed in.',
      },
    },
  },
  'spinach-decimal-point': {
    source: {
      zh: '原数见《灰分分析》1871 年版第 101 页第 51、52 行和《生理化学杂志》1892 年第 16 卷第 181 页。',
      en: 'The figures appear in Aschen-Analysen (1871), page 101, rows 51–52, and Zeitschrift für physiologische Chemie (1892), volume 16, page 181.',
    },
    method: {
      zh: '先按氧化铁中铁占 69.943% 换算，再把两份旧化验都折成每 100 克干菠菜含铁多少毫克。',
      en: 'The study used iron’s 69.943% share of iron oxide to express both early assays in milligrams of iron per 100 grams of dry spinach.',
    },
    evidence: {
      fact: {
        zh: '1871 年的汇编收了 1846 年和 1848 年两次菠菜化验，1892 年的复测报告给出每 100 克干重含铁 32.7 毫克。',
        en: 'The 1871 compilation lists spinach assays from 1846 and 1848, and the 1892 retest reports 32.7 mg of iron per 100 g dry weight.',
      },
      estimate: {
        zh: '两行旧数据换算后分别为 239 和 537 毫克，约为复测值的 7.3 倍和 16.4 倍。',
        en: 'The two entries convert to 239 and 537 mg, about 7.3 and 16.4 times the later result.',
      },
      scenario: {
        zh: '若把两个旧数的小数点各向左移一位，得到的是 23.9 和 53.7 毫克。',
        en: 'Moving each decimal point one place to the left would give 23.9 and 53.7 mg.',
      },
      judgment: {
        zh: '两次偏差都难用一次小数点错位解释，旧化验为什么偏高仍待查证。',
        en: 'A one-place slip fits neither discrepancy, leaving the cause of the high readings open.',
      },
    },
  },
  'promised-years': {
    source: {
      zh: '附录承诺全表的“激光聚变点火”一行对照了美国审计署 GAO-10-488 号报告和劳伦斯利弗莫尔国家实验室的点火公告。',
      en: 'The “Laser fusion ignition” row in the appendix pairs US audit report GAO-10-488 with the ignition announcement from Lawrence Livermore National Laboratory.',
    },
    method: {
      zh: '逐项保留项目方最初说的年份和验收条件，找到首次满足条件的记录，再算相隔几年。',
      en: 'For each promise, the study compared the stated target year with the first documented result that met the original conditions.',
    },
    evidence: {
      fact: {
        zh: '国家点火装置把目标定在 2012 财年末前，实验室报告实现点火的日期是 2022 年 12 月 5 日。',
        en: 'The National Ignition Facility targeted the end of fiscal 2012 and reported achieving ignition on 5 December 2022.',
      },
      estimate: {
        zh: '按实现年份减去目标年份，点火晚了 10 年，在样本中已兑现的承诺里迟到最久。',
        en: 'Ignition came ten years after the target year, the longest delay among fulfilled promises in the sample.',
      },
      judgment: {
        zh: '点火只把聚变放能与打到靶上的激光能量相比，凭这项结果还判断不了整套装置能否净发电。',
        en: 'Ignition compares fusion yield with laser energy at the target, so it leaves the question of net electricity generation open.',
      },
    },
  },
  'us-china-export-controls': {
    source: {
      zh: '报告“2025 年秋天的两组管制”一节对读美国《联邦公报》2025-19001 号规则和中国商务部第 55 至 58、61、62 号公告。',
      en: 'The autumn 2025 section pairs US Federal Register rule 2025-19001 with Chinese Ministry of Commerce notices 55–58, 61 and 62.',
    },
    method: {
      zh: '逐条核对公布、生效和暂停日期，遇到分批生效的公告就分条计算实际生效天数。',
      en: 'The study tracked publication, effective and suspension dates, counting days in force separately for provisions that took effect in stages.',
    },
    evidence: {
      fact: {
        zh: '中国第 55 至 58 号公告原定 2025 年 11 月 8 日生效，商务部于 11 月 7 日宣布暂停。',
        en: 'China scheduled notices 55–58 to take effect on 8 November 2025 and announced their suspension on 7 November.',
      },
      estimate: {
        zh: '从生效算到首次暂停，美国关联公司规则实施了 42 天，中国第 62 号公告和第 61 号部分条款实施了 29 天。',
        en: 'Before the first suspension, the US Affiliates Rule ran for 42 days and China’s notice 62 and parts of notice 61 ran for 29.',
      },
      judgment: {
        zh: '同日公布的措施有的已生效，有的全程暂停，单数文件份数容易高估企业实际面对的限制。',
        en: 'Some measures issued together took effect while others never did, so document counts can overstate the restrictions firms faced.',
      },
    },
  },
  'necessity-and-chance': {
    source: {
      zh: '增长盲测用麦迪森项目数据库 2023 版和 V-Dem 第 16 版，表 4 首行的推演见注 15。',
      en: 'The tests use Maddison Project Database 2023 and V-Dem version 16, and note 15 gives the source for the first row of Table 4.',
    },
    method: {
      zh: '每次留出一国，用其余国家的数据预测该国增长，比较只用起点收入和再加上此前五年法治均分的误差。',
      en: 'For each country held out, the study tested whether adding its five-year average rule-of-law score improved growth forecasts based on starting income alone.',
    },
    evidence: {
      fact: {
        zh: 'V-Dem 的法治指数在 0 到 1 之间，汇集了法院独立、行政公正和腐败等方面的专家评分。',
        en: 'V-Dem’s rule-of-law index combines expert ratings of judicial independence, impartial administration and corruption on a scale from 0 to 1.',
      },
      estimate: {
        zh: '加入法治得分后，预测误差降幅最大的是 40 年期，估计为 1.5%，95% 区间为 −0.8% 至 4.8%。',
        en: 'Adding the score reduced prediction error most at 40 years, by an estimated 1.5% with a 95% interval of −0.8% to 4.8%.',
      },
      scenario: {
        zh: '若大部分产出和税收来自自动化，治安和国防也少用人力，政府对普通劳动者的依赖可能减弱。',
        en: 'If automation supplied most output and tax revenue and security and defence needed fewer people, governments might depend less on ordinary workers.',
      },
      judgment: {
        zh: '起点收入可能已经反映了制度多年积累的影响，法治得分额外提供的预测信息有限，仍难据此判断制度作用的大小。',
        en: 'Starting income may already reflect decades of institutional effects, so a small gain in predictive accuracy tells us little about their total influence.',
      },
    },
  },
  'solar-terms': {
    source: {
      zh: '报告的立秋一节对读《逸周书·时训解》和 NOAA 的 GHCN-Daily 逐日气温记录。',
      en: 'The section on Start of Autumn compares the Shixun chapter of Yi Zhou Shu with daily temperatures from NOAA’s GHCN-Daily archive.',
    },
    method: {
      zh: '以日均温稳定降到 22℃ 以下为入秋，比较黄河中下游 11 站在 1951—1980 年和 1996—2025 年的入秋日期中位数。',
      en: 'The study took a sustained drop in daily mean temperature below 22°C as autumn’s onset and compared medians across 11 stations in 1951–1980 and 1996–2025.',
    },
    evidence: {
      fact: {
        zh: '《逸周书·时训解》把凉风到来的日子记作立秋当天。',
        en: 'The Shixun chapter places the arrival of a cool wind on the day of Start of Autumn.',
      },
      estimate: {
        zh: '按气温算出的入秋日期中位数从 9 月 8 日推迟到 9 月 12 日，与立秋相隔的天数从 32 天增至 36 天。',
        en: 'Median autumn onset shifted from 8 to 12 September, widening the gap after the solar term from 32 to 36 days.',
      },
      judgment: {
        zh: '早期记录里两者已相差一个多月，近几十年的变暖只能解释其中一小部分。',
        en: 'The gap already exceeded a month in the earlier records, so recent warming can explain only a small part of it.',
      },
    },
  },
  'yangtze-ban': {
    source: {
      zh: '报告附录第二节用 2026 年《科学》长江干流研究存放在 Dryad 的原始采样表，复算了 570 次采样。',
      en: 'Part 2 of the methods appendix reanalyses 570 sampling events from the Dryad tables accompanying the 2026 Science study of the Yangtze main stem.',
    },
    method: {
      zh: '把 57 个点的渔获折成每 10 平方米网的重量和尾数，比较 2018—2020 年与 2021—2023 年的中位数。',
      en: 'Across 57 sites, the study compared median catch weight and fish counts per 10 square metres of net in 2018–2020 and 2021–2023.',
    },
    evidence: {
      fact: {
        zh: '采样表中，2018 至 2019 年用的是 540 平方米网，2020 年下游已有 48 次采样换用 375 平方米网。',
        en: 'The logs list 540 m² nets in 2018–2019 and 375 m² nets for 48 lower-river samples in 2020.',
      },
      estimate: {
        zh: '全面禁渔后三年的渔获重量中位数是前三年的 3.5 倍，尾数中位数则是 1.05 倍。',
        en: 'Median catch weight in the three years after the full ban was 3.5 times the earlier median, while the ratio for fish counts was 1.05.',
      },
      judgment: {
        zh: '重量跳升最大的一年恰逢洪水和换网，又早于全面禁渔，很难把增重全归给禁渔。',
        en: 'The biggest jump coincided with flooding and a gear change before the full ban, making it hard to attribute the whole increase to the ban.',
      },
    },
  },
  'first-bend': {
    source: {
      zh: '报告“把石头再数一遍”一节引《冈瓦纳研究》2016 年的钻孔记录，地形测算用 Copernicus DEM GLO-30。',
      en: '“The stones counted again” cites boreholes reported in Gondwana Research (2016), and the terrain calculations use Copernicus DEM GLO-30.',
    },
    method: {
      zh: '沿谷底找出金沙江通往剑湖的最低分水点，给地形高程加上随机误差后再量 24 次。',
      en: 'The study located the lowest divide between the Jinsha and Jianhu Lake, then repeated the measurement 24 times with random errors added to the elevations.',
    },
    evidence: {
      fact: {
        zh: '谷中一个钻孔在 97 米深处见到基岩，另一个钻到 69 米仍未见底，两孔都未取到大河的砂。',
        en: 'One borehole reached bedrock at 97 metres and the other was still in sediment at 69 metres, with no large-river sand in either core.',
      },
      estimate: {
        zh: '测得分水点比今天的石鼓江面高 581 米，重复测量所得高差在 575 至 589 米之间。',
        en: 'The divide lies an estimated 581 metres above today’s river at Shigu, with repeat measurements ranging from 575 to 589 metres.',
      },
      scenario: {
        zh: '按今天的地形，若完全堵住虎跳峡上口，水位约需上涨 600 米才能向南溢出。',
        en: 'On today’s terrain, fully blocking the head of Tiger Leaping Gorge would require a rise of about 600 metres before water spilled south.',
      },
      judgment: {
        zh: '石鼓一带的谷底还埋着 190 至 250 米厚的沉积物，今天的高差难以直接代表江水下切的深度。',
        en: 'With 190–250 metres of sediment beneath the valley floor near Shigu, today’s height difference is a poor measure of how deeply the river cut.',
      },
    },
  },
  'kaifeng': {
    source: {
      zh: 'T1 探沟两侧的埋深见《故宫学刊》2008 年《北宋东京开封府城的形制布局》第 350 页。',
      en: 'Page 350 of the Palace Museum’s 2008 study of Northern Song Dongjing records both depths in trench T1.',
    },
    method: {
      zh: '沿横穿西墙的 46 米探沟，分别从墙内外的发掘地表量到最先出现宋代文化层的位置。',
      en: 'Along the 46-metre trench across the west wall, the excavators measured down to the first Song deposits from the local ground surface on each side.',
    },
    evidence: {
      fact: {
        zh: '墙外约 8 米深处始见宋代文化层，墙内要到近 11 米，东侧第九层还同时出土了宋钱和明瓷。',
        en: 'Song deposits first appeared about 8 metres down outside the wall and nearly 11 inside, with Song coins and Ming ceramics together in eastern layer 9.',
      },
      estimate: {
        zh: '两侧从各自地表量起的埋深相差近 3 米。',
        en: 'The two burial depths differ by nearly 3 metres when measured from their respective ground surfaces.',
      },
      judgment: {
        zh: '缺少两侧地表的相对高程，单凭埋深差还看不出宋代哪边地面更高。',
        en: 'Without the relative elevations of the two ground surfaces, the depths alone cannot tell us which side stood higher in Song times.',
      },
    },
  },
  'yellow-river-silt': {
    source: {
      zh: '报告表 1 拼接了 Figshare 黄河六站年表和水利部《中国河流泥沙公报》，“能不能维持”一节引《人民黄河》2021 年第 7 期。',
      en: 'Table 1 combines the six-station Figshare series with the River Sediment Bulletin of China, and the outlook draws on Yellow River (2021, issue 7).',
    },
    method: {
      zh: '按时段计算潼关站的年均输沙量，再把新旧两段中径流量相差不超过一成的年份配对比较。',
      en: 'The study averaged annual sediment loads at Tongguan by period, then paired years across periods whose runoff differed by at most 10%.',
    },
    evidence: {
      fact: {
        zh: '潼关站年表记载，1969 年径流量为 268.4 亿立方米，2023 年为 270.3 亿立方米。',
        en: 'Tongguan recorded annual runoff of 26.84 billion cubic metres in 1969 and 27.03 billion in 2023.',
      },
      estimate: {
        zh: '潼关年均输沙量从 1956—1969 年的 16.16 亿吨降到 2016—2025 年的 1.93 亿吨，降幅约 88%。',
        en: 'Mean annual sediment load fell about 88%, from 1.616 billion tonnes in 1956–1969 to 193 million in 2016–2025.',
      },
      scenario: {
        zh: '若不建新坝且植被、梯田和坝地维持 2010—2019 年的状态，研究推演到 2070 年前后每年入黄泥沙约为 4.55 亿吨。',
        en: 'With no new dams and vegetation, terraces and dam fields held at 2010–2019 conditions, the 2021 study projects about 455 million tonnes entering the river annually around 2070.',
      },
      judgment: {
        zh: '1969 年和 2023 年水量相近，过沙量却相差十多倍，仅靠水量变化很难解释减沙幅度。',
        en: 'Similar flows carried over ten times as much sediment in 1969 as in 2023, so changes in water volume alone explain little of that gap.',
      },
    },
  },
  'grain-moves-north': {
    source: {
      zh: '报告表 1 和“种粮的地换了位置”一节采用国家统计局国家数据网分省年表和历年粮食产量公告。',
      en: 'Table 1 and “The land changed places” use provincial series from the National Bureau of Statistics’ National Data portal and its annual grain bulletins.',
    },
    method: {
      zh: '用各省粮食产量给省会纬度加权，取三年平均，再改用各省几何中心复算。',
      en: 'The study weighted provincial capital latitudes by grain output, took three-year averages and repeated the calculation using provincial geographic centres.',
    },
    evidence: {
      fact: {
        zh: '分省数据记载，黑龙江水稻种植面积从 1980 年的 21 万公顷增至 2025 年的 335 万公顷。',
        en: 'Provincial records put Heilongjiang’s rice area at 210,000 hectares in 1980 and 3.35 million hectares in 2025.',
      },
      estimate: {
        zh: '从 1979—1981 年到 2024—2026 年，按省会计算的粮食重心北移约 326 公里，按几何中心算约 347 公里。',
        en: 'From 1979–1981 to 2024–2026, the centre of grain output shifted north about 326 km using capitals and 347 km using geographic centres.',
      },
      scenario: {
        zh: '若按常住人口平分 2025 年的粮食产量，约有 1.81 亿吨粮食需要跨省调配。',
        en: 'Dividing the 2025 harvest equally among residents would require moving about 181 million tonnes across provincial borders.',
      },
      judgment: {
        zh: '把面积、作物结构和单产换六种顺序来算，面积都排第一，北移的主因看来是种粮的地换了位置。',
        en: 'Planted area ranked first in all six ways of ordering the calculation, suggesting that changes in where farmers grew grain mattered most.',
      },
    },
  },
  'switchboard-operators': {
    source: {
      zh: '报告表 1 核对美国劳工部妇女局第 110 号公报第 6 页，“这份工作本身”一节另引第 286 号公报。',
      en: 'Table 1 checks page 6 of US Women’s Bureau Bulletin 110, and “The job itself” draws on Bulletin 286.',
    },
    method: {
      zh: '按改用拨号前的用工身份分组，逐组核对留任、调职、辞职和被裁人数，再用各组原人数算裁员率。',
      en: 'The study grouped operators by employment status before dialling, checked who stayed, transferred, resigned or lost a job, and calculated layoff rates within each group.',
    },
    evidence: {
      fact: {
        zh: '1930 年 7 月 14 日改用拨号时，名册上有 312 名正式工、179 名临时工和 43 名替班工。',
        en: 'At the change to dial service on 14 July 1930, the roster listed 312 regular, 179 temporary and 43 occasional operators.',
      },
      estimate: {
        zh: '正式工中 4 人被裁，裁员率为 1.3%，临时工和替班工合计 112 人被裁，裁员率为 50.5%。',
        en: 'Layoffs affected 4 regular operators (1.3%) and 112 temporary or occasional operators (50.5%).',
      },
      scenario: {
        zh: '妇女局估计，若拨号电话的普及程度停在 1921 年，1960 年电话业就需要超过 75 万名接线员。',
        en: 'The Women’s Bureau estimated that if dial use had stayed at its 1921 level, the telephone industry would have needed over 750,000 operators in 1960.',
      },
      judgment: {
        zh: '公司提前用临时工填补正式工空缺，单看正式工的去留就会漏掉这次改制中的大部分裁员。',
        en: 'The company filled vacancies with temporary staff ahead of the change, so following regular workers alone misses most of the layoffs.',
      },
    },
  },
  'examination-mobility': {
    source: {
      zh: '计数取自中国历代人物传记资料库里的明代登科录与同年录，名额与人口取自《明史》《清史稿》；清代朱墨卷引潘光旦、费孝通（1947），两所大学学籍引《无声的革命》，当代数字取自国家统计局年鉴和公开研究。',
      en: 'Counts come from the Ming examination and cohort rosters in the China Biographical Database, quotas and population from the histories of the Ming and Qing; the Qing examination papers are counted by Pan and Fei (1947), the two universities’ files by A Silent Revolution, and modern figures come from the statistical yearbook and published studies.',
    },
    method: {
      zh: '一个进士的父、祖、曾祖和兄弟只取同一份录里的记载，官职、功名、荣衔、兄弟分开设开关，逐种定义计算寒门比例，再与按进士存量推算的模型比较。',
      en: 'For each graduate only the kin recorded by the same roster count; posts, degrees, titles and brothers are switched separately, the share of newcomers is counted under each rule, and it is set against a model of the accumulating stock of official families.',
    },
    evidence: {
      fact: {
        zh: '1397 年南北榜之后，洪熙元年定南人十分之六、北人十分之四；景泰二年取消分卷的当科，北方进士占比降到 17.9%。',
        en: 'After the 1397 lists the court fixed six in ten for the south in 1425; in 1451, when the rolls were dropped, the northern share fell to 17.9%.',
      },
      estimate: {
        zh: '1430—1610 年的登科录里，父、祖、曾祖都没有官职的进士约占 57%，把兄弟、功名和荣衔也算上约占 39%。',
        en: 'In rosters of 1430–1610, about 57% of graduates had no office in three generations, and about 39% once brothers, degrees and titles count.',
      },
      scenario: {
        zh: '按父母一代的高等教育毛入学率推算，即使相对机会不变，名校里第一代大学生的比例在 2040 年代也会明显低于今天。',
        en: 'Taking parents’ degrees from past enrolment ratios, the share of first-generation students at top universities would be far lower in the 2040s even with relative chances unchanged.',
      },
      judgment: {
        zh: '榜上寒门比例下降本身不能说明考试变得不公平，要分清名额、官宦人家存量和相对机会。',
        en: 'A falling share of newcomers does not by itself show unfairness: places, the stock of official families and relative chance have to be told apart.',
      },
    },
  },
  'soviet-collapse': {
    source: {
      zh: 'Maddison Project 2023；Easterly 与 Fischer（1995）的增长核算表；IMF、世界银行、OECD 与欧洲复兴开发银行 1990 年的联合研究；美国农业部 PSD 数据库；美国国会图书馆的苏联国别研究；解密的 CIA 文件。',
      en: 'The Maddison Project 2023; the growth-accounting tables of Easterly and Fischer (1995); the 1990 joint study by the IMF, World Bank, OECD and EBRD; the USDA PSD database; the Library of Congress country study of the USSR; declassified CIA documents.',
    },
    method: {
      zh: '用长期人均 GDP 比较苏联与其他经济体，复算增长核算和 CES 生产函数，再把 1985—1990 年的财政、货币和外汇账逐项对照，用简化模型演示计划内部的激励。',
      en: 'Soviet output per head is set against other economies over the long run; the growth accounting and CES production function are recomputed; the budget, money and foreign-currency accounts of 1985–90 are checked item by item; simplified models show the incentives inside the plan.',
    },
    evidence: {
      fact: {
        zh: '1991 年 3 月 17 日全联盟公投，约 80% 的选民投票，76.4% 赞成保留联盟，六个共和国抵制。',
        en: 'In the all-union referendum of 17 March 1991 about 80% voted, 76.4% of them to keep the union; six republics boycotted it.',
      },
      estimate: {
        zh: '复算 Easterly 与 Fischer 的 CES 估计，四个十年的劳均产出增速与原表相差不到 0.2 个百分点（年均）。',
        en: 'Rerun, Easterly and Fischer’s CES estimate returns output per worker within 0.2 points a year of their table in each of four decades.',
      },
      scenario: {
        zh: '假设 1985 年起石油外汇收入停在 1984 年的水平、其他一切不变，1985—1989 年累计会多收约 500 亿美元（按盖达尔图 5 的读数；他正文的数字更大）。',
        en: 'Had hard-currency oil earnings stayed at their 1984 level from 1985, all else unchanged, the five years to 1989 would have brought in about $50 billion more (on Gaidar’s Figure 5; the number in his text is larger).',
      },
      judgment: {
        zh: '长期放缓让体制变脆，1985 年后的财政与货币失控让危机到来，联邦结构决定它以解体收场。',
        en: 'The long slowdown made the system brittle, the loss of fiscal and monetary control after 1985 brought on the crisis, and the federal structure settled that it would end in break-up.',
      },
    },
  },
  'birth-hours': {
    source: {
      zh: '日本 e-Stat 出生表 7（2014—2024 年），美国 NCHS 出生公开文件（2014—2023 年），巴西 SINASC 与 CNES（2013—2023 年），墨西哥 SINAC（2023 年）。',
      en: 'Japan’s e-Stat birth table 7 (2014–2024), the NCHS natality public-use files (2014–2023), Brazil’s SINASC and CNES (2013–2023) and Mexico’s SINAC (2023).',
    },
    method: {
      zh: '把出生按星期几和小时排进 168 格，与同国干预最少出生的钟点逐格比较；规则在下载微观数据前写好。',
      en: 'Births were placed in 168 weekday-hour cells and compared cell by cell with the hours of the least medicalised births in the same country; the rule was written before the microdata were downloaded.',
    },
    evidence: {
      fact: {
        zh: '2024 年日本的周末日均出生数是工作日的 62%，2014 年是 72%。',
        en: 'In 2024 Japan’s weekend days saw 62% as many births as its weekdays, against 72% in 2014.',
      },
      estimate: {
        zh: '要变回自然钟点的一周，日本至少要挪动 26% 的出生，巴西 25%，墨西哥和美国各约 17%。',
        en: 'To match nature’s week, at least 26% of births in Japan would have to move, 25% in Brazil and about 17% each in Mexico and the United States.',
      },
      scenario: {
        zh: '即使日本的剖宫产全部排在工作日，周末日均出生最低也有工作日的 68%。',
        en: 'Even if every Japanese caesarean were on a weekday, a weekend day would still see at least 68% as many births as a weekday.',
      },
      judgment: {
        zh: '决定一周形状的主要是谁来排时间、照什么排，而不只是剖宫产做得多不多。',
        en: 'The shape of a week depends mainly on who sets the hour and by what rule, not only on how many caesareans are done.',
      },
    },
  },
  'thinning-money': {
    source: {
      zh: '钱币成色主要取自钻孔与化学分析（Butcher、Ponting 等），麦价取自 Harper（2016），中国材料引《汉书》《宋史》《元史》《明史》，元代发钞量取自 Guan、Palma 与 Wu，金圆券汇价引美国外交文件，民国物价与财政取自张公权（1958），长期数据用 IMF、JST 与英格兰银行。',
      en: 'Coin fineness mainly from drilled and chemical analyses (Butcher, Ponting and others), wheat prices from Harper (2016), Chinese cases from the Han, Song, Yuan and Ming histories, Yuan note issues from Guan, Palma and Wu, gold yuan rates from US diplomatic cables, Republican prices and finance from Chang Kia-ngau (1958), long-run data from the IMF, JST and the Bank of England.',
    },
    method: {
      zh: '规则先写定：把每一段大幅降债的逐年变化拆成利息、增长、通胀、基本盈余和其他，并换阈值、价格指标、收支数据来源和记法复算。',
      en: 'With rules fixed in advance, each large fall in debt was split year by year into interest, growth, inflation, primary balance and a remainder, and recomputed under other thresholds, price measures, budget data and ways of counting.',
    },
    evidence: {
      fact: {
        zh: '1948 年 8 月金圆券限额 20 亿元，1949 年 3 月初美国总领事馆电报称发行额已达 710 亿元。',
        en: 'The gold yuan was capped at 2 billion in August 1948; a US consulate cable reported 71 billion in circulation in early March 1949.',
      },
      estimate: {
        zh: '1980 年后开始的 10 段可拆账大幅降债，分项记账时 8 段的最大单项是基本财政盈余（不含利息）。',
        en: 'Of ten decomposable large reductions begun since 1980, counted term by term, the biggest item in eight was the primary surplus (before interest).',
      },
      scenario: {
        zh: '“当一回财政官”是示意模型，参数是设定的，不对任何现实经济作预测。',
        en: 'The treasurer game is an illustrative model with chosen parameters and forecasts no real economy.',
      },
      judgment: {
        zh: '钱变薄往往是借不到、收不上而开支停不下时剩下的路；失控多发生在兑付和回收渠道断掉、规则突然改变之后。',
        en: 'Money tends to wear thin when a state cannot borrow or tax enough and cannot stop spending; it runs away after redemption and reflux break and rules change abruptly.',
      },
    },
  },
  'lost-works': {
    source: {
      zh: '《汉志》《隋志》逐条用维基文库点校本；中世纪抄本复算用 Kestemont 等 (2022) 公开数据；网页数据取自 Pew (2024) 图 1。',
      en: 'The two bibliographies from the Wikisource editions; the manuscripts recomputed from the public data of Kestemont et al. (2022); web pages from Pew (2024), first chart.',
    },
    method: {
      zh: '书目按书名拆条编码并重数亡书；抄本用 Chao1 估下限，再做子抽样和作品界线的敏感性检验。',
      en: 'The catalogues were split by title, coded and recounted; manuscripts give a Chao1 lower bound, tested by subsampling and by moving the boundaries between works.',
    },
    evidence: {
      fact: {
        zh: '《隋书·经籍志》记别集现存 437 部，连注明已亡的合 886 部。',
        en: 'The Book of Sui bibliography records 437 individual collections held, and 886 counting those it notes as lost.',
      },
      estimate: {
        zh: '六种中世纪叙事文学合计，估计至多约 68% 的作品和 9% 的抄本存世。',
        en: 'Across six medieval vernaculars, at most an estimated 68% of works and 9% of manuscripts survive.',
      },
      scenario: {
        zh: '若法语叙事抄本平均分给各部作品，按单件存活率算约 97% 的作品能留下一件。',
        en: 'Had French narrative manuscripts been shared equally among works, about 97% of works would have kept a copy.',
      },
      judgment: {
        zh: '丢书的偏向更像取决于谁在继续抄和教，而不只取决于火灾和战乱。',
        en: 'Which books were lost seems to turn on who went on copying and teaching them as much as on fire and war.',
      },
    },
  },
  'supply-chain': {
    source: {
      zh: 'IMF PortWatch 的逐日海峡与港口估计，UN Comtrade 16 个进口方的月度进口记录，EIA《全球能源安全数据》2026 年 11 月版。',
      en: 'IMF PortWatch daily strait and port estimates, monthly import records of 16 importers from UN Comtrade, and EIA’s Global Energy Security Data of November 2026.',
    },
    method: {
      zh: '规则写在全量下载之前；当时已看过各国报了哪些月份、试查过一格、几条未核原文的搜索摘要。做法是逐个“进口方×货类”比较 2026 年与 2025 年 4—7 月的进口量，用上一年的同样比较划出平常起伏，再换 54 种量法重判。',
      en: 'The rules were written before the full download; by then I had seen which months each country had filed, queried one cell as a trial and read a few unchecked search summaries. each importer and commodity is compared over April–July 2026 and 2025, the same comparison a year earlier sets the ordinary range, and every verdict is judged again under 54 measures.',
    },
    evidence: {
      fact: {
        zh: '2025 年平均每天约 86 艘船经过霍尔木兹海峡；2026 年 3 月 2 日，船舶定位信号只记录到 4 艘。',
        en: 'About 86 ships a day passed the Strait of Hormuz in 2025; on 2 March 2026 ship receivers recorded 4.',
      },
      estimate: {
        zh: '4—7 月，海湾港口少装的货只有约 15% 经别的出口运走；海湾份额与各类货缺口的秩相关是负的（13 类货，样本小）。',
        en: 'In April–July only about 15% of the tonnage lost at Gulf ports left by another outlet; the rank correlation between Gulf share and shortfall was negative.',
      },
      judgment: {
        zh: '按格子中位数，副产品补回比例低于主产品（33% 对 55%）。由此判断，最脆的环节不是量最大的原油，而是硫磺、氦这类跟着主产品走、几乎没有战略储备的副产品。',
        en: 'In the median cell by-products were replaced less than main products (33% against 55%). My reading is that the weakest link was not crude, the largest flow, but by-products such as sulphur and helium that follow their main product and have little in the way of strategic stocks.',
      },
    },
  },
};
