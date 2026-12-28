/** The report follows contacts, not a synthetic section made from unrelated sites.
 * Source keys are shared with the three CSVs; inline figures belong to KaifengView and AnalysisView. */
import type { Lang } from '../../i18n/ui';
import type { Analysis, Block } from './types';
import type { AnalysisLayout } from './layout';
import { kaifeng as study } from '../studies/kaifeng';
import { kaifengRaw, LABELS } from '../explore/kaifeng';

const sources = [
  ['M', 'https://img.dpm.org.cn/Uploads/File/2019/11/25/u5ddbb7e042505.pdf', '孟凡人，《北宋东京开封府城的形制布局》，《故宫学刊》，2008 年。外城与水门见第 348–352 页，西门北古马道见第 355 页，州桥见第 369–370 页。早期勘探与试掘据此综述。', 'Meng Fanren, The layout of Northern Song Dongjing, 2008 (PDF, Chinese). A review of the early surveys and trials. Outer wall and water gates, pp. 348–352; old ramp, p. 355; Zhou Bridge, pp. 369–370.'],
  ['H', 'https://www.chnmus.net/ch/information/dynamic/details.html?id=510172655053866677', '秦莹莹记刘春迎讲座《揭秘开封城下城》，河南博物院，2014 年。六城名单取自“开封城下城概述”。', 'Qin Yingying, Henan Museum, 2014. The overview in this account of a lecture by Liu Chunying supplies the list of six.'],
  ['D', 'https://www.kfdsw.com/index/detail/id/254.html', '《开封地方文化全书》“战国时期魏国大梁城”，开封党史方志网 2025 年刊载。地望、范围和埋深均为推测。', 'Kaifeng local cultural encyclopaedia, entry on Daliang, posted in 2025. The location, extent and burial depth are estimates.'],
  ['J', 'https://finance.sina.cn/2025-04-23/detail-ineuctzu3188328.d.html', '国家文物局，景龙门发掘项目介绍，2025 年，新浪转载。取内城北墙和楼台两处文字。', 'National Cultural Heritage Administration, Jinglong Gate project, 2025, via Sina. See the inner north wall and the platform.'],
  ['G', 'https://www.hnswwkgyjy.cn/NewsView.php?News_ID=604', '葛奇峰，《北宋东京城顺天门遗址》，2018 年。链接为河南省文物考古研究院原站。读到转存文本，用原站检索摘录核对门道和路土；未能直连原站，未取得 2019 年《华夏考古》简报全文。', 'Ge Qifeng, Shuntian Gate, 2018. The link is to the Henan institute. A copy was checked against indexed passages on the gates and roads. Direct access to the original site and full access to the 2019 journal report were unavailable.'],
  ['W', 'https://www3.xinhuanet.com/culture/20230213/5d258763114b46fa84b6fc98f657c805/c.html', '王三营，《考古重现北宋东京州桥》，《人民日报》2023 年 2 月 11 日第 8 版，新华网转载。桥与石壁的断代经过。', 'Wang Sanying on excavating and dating Zhou Bridge, People’s Daily, 11 February 2023, p. 8, via Xinhua.'],
  ['B', 'https://www.gulou.gov.cn/kfsglqwz/c00173/pc/content/content_1889528367726137344.html', '《开封州桥：再现汴京繁华盛景》，开封市鼓楼区政府网站，2023 年。北侧石壁尺寸据文中王三营介绍。', 'Gulou District, Kaifeng, 2023. Measurements of the north facing as reported by Wang Sanying.'],
  ['K', 'https://www.kankanews.com/detail/xMwLGXbWvQD', '毛睿、马越，州桥及附近汴河遗址项目报道，看看新闻，2023 年。东侧探方的河堤、河底与西侧探方的桥面分列。', 'Mao Rui and Ma Yue on Zhou Bridge and the Bian, Knews, 2023. The eastern channel excavation is distinguished from the western bridge excavation.'],
  ['F', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7048742/?report=classic', 'Storozum 等，开封 1642 年黄河洪水的地质考古证据，Scientific Reports 10，3765（2020）。表 1、图 3–9 和讨论。', 'Storozum et al., Geoarchaeological evidence of the AD 1642 Yellow River flood that destroyed Kaifeng, Scientific Reports 10, 3765 (2020). Table 1, figures 3–9 and discussion.'],
];

const sections = [
  ['trench', '外城西墙', '隔着一堵墙，宋代在多深的地方？', 'The outer wall', 'How far down is the Song dynasty?'],
  ['daliang', '从大梁数起', '到大梁门北边找大梁', 'Daliang', 'Looking for Daliang at Daliang Gate'],
  ['gates', '城墙与城门', '一堵墙先后属于两座城', 'Walls and gates', 'One wall belonged to two cities in turn'],
  ['bridge', '州桥与汴河', '桥是明代的，海马是宋代的', 'Zhou Bridge', 'A Ming bridge and a Song sea horse'],
  ['floods', '两场洪水', '翻倒的陶器里，也存了一段地层', 'Two floods', 'An overturned pot held a section of its own'],
];

const report = (lang: Lang): Analysis => {
  const zh = lang === 'zh';
  const t = (cn: string, en: string) => (zh ? cn : en);
  const raw = kaifengRaw();
  const exploreHref = zh ? '/research/kaifeng/explore/' : '/en/research/kaifeng/explore/';
  const downloadHref = zh ? '/research/kaifeng/download/' : '/en/research/kaifeng/download/';
  const heading = (i: number) => ({ h: sections[i][zh ? 2 : 4], id: sections[i][0] });

  const citiesRows = raw.cities.map((c) => [
    String(c.entry),
    c.period[lang],
    `<b>${c.name[lang]}</b>`,
    c.caseText[lang],
    c.records.join(' · '),
    c.sources.join(' · '),
  ]);

  const sourcesRows = raw.sources.map((s) => [
    `<b>${s.id}</b>`,
    String(s.year),
    LABELS.sourceKind[s.kind][lang],
    s.author[lang],
    s.read[lang],
  ]);

  const floodRows = zh
    ? [
        ['S1', '新郑门（明城外）', '辨认出（冲沟切过旧路）', '辨认出（掩埋清代院落）', 'F1 · F2 · F3 · F4'],
        ['S2', '永宁王府（明城内）', '辨认出（清初在其上复居）', '未辨明', 'F5'],
        ['S3', 'Dichen Xiyuan（明城内）', '辨认出（翻倒陶器内留分层）', '未辨明', 'F5'],
        ['S4', '新街口（明城内）', '辨认出（倒塌院落见崇祯十年木匾）', '未辨明', 'F5'],
        ['S5', '御龙湾（明城内）', '辨认出（晚明房屋内出当时钱币）', '未辨明', 'F5'],
      ]
    : [
        ['S1', 'Xinzhengmen (outside)', 'Identified (channel cuts roads)', 'Identified (buries Qing homes)', 'F1 · F2 · F3 · F4'],
        ['S2', 'Yongning Wangfu (inside)', 'Identified (early Qing reoccupation)', 'No clear evidence', 'F5'],
        ['S3', 'Dichen Xiyuan (inside)', 'Identified (bedded inside overturned pot)', 'No clear evidence', 'F5'],
        ['S4', 'Xinjiekou (inside)', 'Identified (1637 plaque in ruins)', 'No clear evidence', 'F5'],
        ['S5', 'Yulongwan (inside)', 'Identified (late Ming coins in ruins)', 'No clear evidence', 'F5'],
      ];

  const blocks: Block[] = [
    { h: t('一把尺子够吗', 'Is a measuring tape enough?'), id: 'why' },
    t('在开封，顺着今天的中山路走，走的是北宋御街的方向。隔着脚下的路面和泥沙，州桥还在原来的过河处。既然在街上能认出从前的路，往下挖，能不能把从前的城一座座数出来？', 'Follow Zhongshan Road through Kaifeng today and you are walking in the direction of the Northern Song imperial avenue. Under the street and the silt, Zhou Bridge still marks the crossing. If you can pick out an old road by walking down a modern one, can you count the cities by digging down?'),
    t('先把“六座”这个数放在一边。去城西，只找一座，北宋东京。', 'Set the number six aside for a moment. Go west and look for just one city: Dongjing, the Northern Song capital.'),
    heading(0),
    t('外城西墙南段，考古队开了一条东西长 46 米的探沟，编号 T1。沟横穿城墙。墙顶只剩 4 米宽，往下越来越宽，到墙脚有 34.2 米。两边各有十二三层堆积。', 'On the southern stretch of the outer city’s west wall the excavators opened trench T1, running 46 metres from east to west. It cut right across the wall. Only four metres of its width survived at the top. At the foot it spread to 34.2 metres. Twelve or thirteen layers had built up on either side.'),
    t('站在墙外往下量，<b>约 8 米</b>开始见到宋代文化层。换到墙内，得量到<b>近 11 米</b>。', 'Stand outside the wall and the first Song deposits appear <b>about 8 metres</b> below ground. Move to the inside and it takes <b>nearly 11 metres</b> to reach them.'),
    {
      contrast: {
        left: {
          tag: t('T1 西侧 · 城外（T1W）', 'T1 West · Outside (T1W)'),
          head: t('当地地表下约 8 米始见宋代文化层', 'First Song deposits ~8 m below local ground'),
          body: t('墙外第九层下部见到夯土，发掘者推测可能是明代倚着旧墙修筑的土堤。这里从墙外地表起量，未与墙内高程联测。', 'Rammed earth low in layer 9 outside was interpreted as a possible Ming embankment against the old wall. Measured from outside ground only.'),
        },
        right: {
          tag: t('T1 东侧 · 城内（T1E · T1M）', 'T1 East · Inside (T1E · T1M)'),
          head: t('当地地表下近 11 米才见宋代文化层', 'First Song deposits nearly 11 m down'),
          body: t('东侧第九层既出宋砖、宋钱，也出明代瓷片与明钱，发掘者仍将该层归在明代——钱的年代不等于埋下这层土的年代。', 'Layer 9 inside held Song bricks and coins alongside Ming sherds and coins, so it was assigned to the Ming. A coin can predate its deposit.'),
        },
      },
    },
    t('要是墙里墙外各掉了一枚宋钱，能不能顺着钱把两边连起来？翻到探沟东侧的第九层，这里真有宋钱，也有宋砖。一起出土的还有明代的钱和瓷片。发掘者把这一层归在明代。', 'Could a Song coin on either side help match the layers? Look at the ninth layer east of the wall. There really were Song coins there, and bricks too. Alongside them lay Ming coins and pottery sherds. The excavators assigned the layer to the Ming.'),
    t('这让人少走两条弯路。<b>钱的年纪未必是土的年纪。埋得深浅也要看从哪儿起量。</b>两把尺子分别立在发掘时墙内外的地表上。单凭这两个读数，算不出宋代地面哪边高出多少。', 'Two distinctions matter here. <b>A coin can be older than the earth around it. A depth depends on where the measure starts.</b> Both measurements began at the ground surface on their own side of the wall. By themselves they cannot tell us how much higher one side stood in Song times.'),
    {
      explainer: {
        tag: t('标尺盘点 · 39 条记录', 'Scale audit · 39 records'),
        title: t('四种不能混读的垂直与尺寸口径', 'Four measurement scales that must not be mixed'),
        lead: t('如果把所有“米数”排在一张表里比高低，不同起算面会被误画成同一套地层。', 'Putting every metre figure on one vertical chart mistakes separate datums for one stratigraphy.'),
        items: [
          {
            k: t('地表下埋深 · 11 条', 'Below ground · 11'),
            v: t('T1W、T1E、T2A、T2C、R1、R2、R3、Z3、Z6、Z7、WED——各从当时当地地表往下量，未作跨点高程联测。', 'T1W, T1E, T2A, T2C, R1–R3, Z3, Z6, Z7, WED—each starts at local surface without cross-site levelling.'),
          },
          {
            k: t('路面下埋深 · 1 条', 'Below street · 1'),
            v: t('Z1（州桥早期试掘，原皮鞋厂门前当时路面下约 4.3 m），与周边近代地表起算的读数分开保存。', 'Z1 (Zhou Bridge early trial, ~4.3 m below street at excavation), kept separate from ground-based readings.'),
          },
          {
            k: t('构筑物与堆积尺寸 · 12 条', 'Sizes & thickness · 12'),
            v: t('探沟长（T1L）、墙宽与残高（T1B/T1T/T1H/J1）、石壁高（Z4/Z5）、缺口宽（WW/WE）及路土堆积厚（T2B/T2D/G2）。', 'Trench length (T1L), walls & facing (T1B/T1T/T1H/J1/Z4/Z5), gaps (WW/WE), and deposit thickness (T2B/T2D/G2).'),
          },
          {
            k: t('平均海平面高程 · 2 条', 'Elevation (AMSL) · 2'),
            v: t('F3（66.1 m）与 F4（68.5 m），为新郑门 S1 东剖面表 1 中的木炭取样点海拔，不是水位或埋深。', 'F3 (66.1 m) and F4 (68.5 m), charcoal sample elevations in Study F table 1—neither water levels nor depths.'),
          },
          {
            k: t('无米数关系 · 13 条', 'No metres · 13'),
            v: t('只记录叠压、切割、沿用、推测或洪水对照（如 T1N、T1M、DL、J2–J4、G1、Z2、Z8、WEI、F1–F2、F5）。', 'Contacts, reuse, cuts, estimates or flood correlations only (T1N, T1M, DL, J2–J4, G1, Z2, Z8, WEI, F1–F2, F5).'),
          },
        ],
        source: t('口径与下载表 evidence.csv 逐条一致。', 'Locked row-for-row to downloadable evidence.csv.'),
      },
    },
    {
      title: t('怎样读探沟的南壁', 'Reading the south face of T1'),
      side: t('孟凡人综述的图四画的是 T1 南壁。人朝南看，左手是东，是城里；右手是西，是城外。图上的层号给一处处堆积编号，不是给朝代排座次。', 'Figure 4 in Meng Fanren’s review shows the south face of the trench. Facing south, you have east on your left, inside the wall, and west on your right, outside. The numbers on the section identify deposits, not dynasties.'),
    },
    heading(1),
    t('河南博物院记下的一场讲座，从战国魏都大梁一直数到清代开封。五代和北宋的东京合算一座，明清开封却算两座。元代没有单列。', 'In a lecture recorded by Henan Museum, the count runs from Daliang, capital of Wei during the Warring States period, to Qing Kaifeng. Dongjing counts once for the Five Dynasties and the Northern Song together. Ming and Qing Kaifeng count separately. The Yuan gets no entry to itself.'),
    { slot: 'cities' },
    {
      table: {
        head: zh
          ? ['序号', '时期', '城名', '这九份材料能说明什么 / 还缺什么', '记录号', '出处']
          : ['No.', 'Period', 'Name', 'What these nine sources show / what is missing', 'Records', 'Sources'],
        rows: citiesRows,
        caption: t('据河南博物院讲座纪要（H）整理六城名单，并与 downloads/cities.csv 逐行对应。序号不是地层顺序。', 'The six entries follow Henan Museum lecture account (H) and match cities.csv row by row. Numbers are not strata.'),
        num: [0],
        stack: true,
      },
    },
    t('开封今天的西门恰好叫大梁门。门北有条登城的马道。这里有一份难得的记录，写了一直往下追到生土的经过。', 'The west gate of present-day Kaifeng happens to be called Daliang Gate. By an old ramp just north of it, an unusually useful account follows the wall all the way down to natural soil.'),
    t('到地下 3 米，记的是明清西墙，两朝写在一起。接下来，<b>从 3 米到 11 米，同是一段北宋内城西墙。</b>上部内侧还见得到包墙的青砖，下部钻探只见夯土。到了底下，一层砖瓦，再有夯土和砖瓦。地下 11 至 11.4 米这段，辨认出唐汴州西墙的基础。', 'At three metres the record names the Ming and Qing west wall, the two periods together. <b>From three to eleven metres, the account follows a single wall of the Northern Song inner city.</b> Small facing bricks survived high on its inner side. Probes lower down found rammed earth. At the base came brick and tile, then more rammed earth and another bed of brick and tile. Between 11 and 11.4 metres the investigators identified the foundations of Tang Bianzhou’s west wall.'),
    t('再往下就是生土。', 'Then came natural soil.'),
    t('地方史说，魏都大梁可能与今城部分重叠，位置偏西北。常见的“地下 12 至 14 米”，在《开封地方文化全书》里明写着是推测。要让这个数落在图上，至少得有一处标得出位置的探孔，还得知道孔里的东西凭什么能定为大梁。这里缺的正是这一步。', 'Local history places Daliang a little to the north-west, partly overlapping the present city. The often repeated 12 to 14 metres is expressly an estimate in Kaifeng’s local cultural encyclopaedia. To put that number on a section we would need a location for a borehole and a reason to assign what it intercepted to Daliang. That link is missing.'),
    heading(2),
    t('换到景龙门，反倒可以同时指给人看唐代的汴州和北宋的东京。', 'At Jinglong Gate, by contrast, you can point to Tang Bianzhou and Northern Song Dongjing at the same time.'),
    t('指的是同一段夯土。', 'You would be pointing at the same stretch of rammed earth.'),
    t('考古人员把墙身和附近的地层剖开，判断这段北墙晚唐就开始筑了。它原来守着汴州，后来成了五代、北宋东京的内城北墙。工匠不断修补增筑。北宋晚期重修景龙门，开基槽又挖掉了旧墙东段的一部分。', 'Cutting through the wall and the deposits beside it, archaeologists dated the start of work to the late Tang. Bianzhou’s northern defence became the north wall of Dongjing’s inner city. Builders repaired it and added to it. When they rebuilt Jinglong Gate late in the Northern Song, their foundation trench cut into its eastern stretch.'),
    { slot: 'platform' },
    t('发掘区北部还剩下一座楼台的台基，平面像个 T 字。到南端看，北宋晚期的台基压着旧墙。走到北端，台基又成了下面的那一件，上面是金代皇城的北墙。发掘者写的“金南京”，就是名单里的金代汴京，指开封。', 'North of the gate, the surviving base of a building is shaped like a T. At its south end, the late Northern Song base lies over the old wall. Walk to its north end and the base is now the lower feature, beneath the north wall of the Jin imperial enclosure. The excavation calls this city Nanjing, the Jin southern capital. Like Bianjing in the list, that name here means Kaifeng.'),
    t('这里能排出先后，却画不出一条铅直线同时穿过图里的两处接缝。', 'The order is clear. But no single vertical line passes through both contacts in the drawing.'),
    {
      contrast: {
        left: {
          tag: t('景龙门 · J1–J4', 'Jinglong Gate · J1–J4'),
          head: t('同一堵墙沿用 + 错位叠压', 'One reused wall + offset contacts'),
          body: t('晚唐夯土墙一直修补沿用到北宋（残高约 3.3 m）；T 形楼台台基南端压旧墙、北端被金南京皇城北墙所压，需沿台基走开才能同时看清两处接缝。', 'The late Tang wall served through the Northern Song (~3.3 m high). South and north ends of the T-shaped platform show different contacts—offset horizontally.'),
        },
        right: {
          tag: t('顺天门主城门 · G1–G2', 'Shuntian main gate · G1–G2'),
          head: t('旧基新门 + 元明清五米路土', 'Gate on gate + >5 m road earth'),
          body: t('北宋三道门道直接叠压在后周迎秋门一道门道基础上；城门废弃后人照旧通行，元、明、清路土累积超过 5 m——名单略过的元代留在路上。', 'Three Song passages rest on one Later Zhou passage. After abandonment, Yuan–Ming–Qing road deposits built past 5 m—keeping the Yuan visible.'),
        },
      },
    },
    { h3: t('门不在了，路还在', 'The gate went, the road stayed') },
    t('外城西边的顺天门又叫新郑门。后周的迎秋门只有一条门道，北宋工匠在旧基上夯土，修成了三条门道。后来城门废弃，人照旧从这里走。葛奇峰记述，元、明、清的路土一层接着一层，叠了五米多。名单上跳过去的元代，在路上看得见。', 'In the western outer wall, Shuntian Gate was also known as Xinzheng Gate. Its Later Zhou predecessor, Yingqiu, had a single passage. Northern Song builders rammed earth on its foundations and made three. People still passed this way after the gate fell out of use. Ge Qifeng describes more than five metres of successive road deposits from the Yuan, Ming and Qing. The Yuan, skipped in the list, appears in the road.'),
    heading(3),
    t('顺着御街往南走，汴河横在面前。州桥接上了两截御街。宋人写过桥边刻在石头上的海马和云。等到 2021 年，考古队把桥面大半清理出来，摆在眼前的却是明代的桥。', 'Going south down the imperial avenue, you would have come to the Bian River. Zhou Bridge joined the two ends of the road. A Song writer described the sea horses and clouds carved into the stone by the bridge. By 2021, when most of the paving was exposed, the excavators were looking at a Ming bridge.'),
    t('青石板上覆着明末洪水留下的淤泥。砖砌的拱券、大量使用的白石灰，都把年代指向明代。王三营回忆，当时已经有人主张停下来。', 'Late Ming flood silt covered the paving slabs. The brick arch and liberal use of white lime pointed to a Ming rebuilding. Wang Sanying recalls that there were calls to stop digging.'),
    t('他们往旁边挪了挪。', 'The team moved sideways.'),
    t('在桥东北角，向外撇出的砖砌翼墙接上河岸。顺着明代补砌的砖壁往下清，石头上先露出牡丹、卷草，接着是云和一只独角兽的头。等到整匹海马露出来，前后还有两只飞鹤。', 'At the north-east corner, the flared brick wing of the bridge met the riverbank. Below a Ming brick repair the team found stone. Peonies and scrolls appeared first, then clouds and the head of a beast with one horn. When the whole sea horse emerged, it had a crane flying ahead and another behind.'),
    { slot: 'crossing' },
    {
      explainer: {
        tag: t('州桥三组独立读数', 'Three separate readings at Zhou Bridge'),
        title: t('西侧明桥、北岸宋壁、东侧汴河各从哪里起量', 'Different excavations and datums around one crossing'),
        items: [
          {
            k: t('西侧明代桥面 · Z1', 'West Ming deck · Z1'),
            v: t('早期试掘（原皮鞋厂门前）在当时路面下约 4.3 m 见到青石板桥面；桥拱与白石灰砖砌指向明代重建。', 'Early trial outside the former shoe factory found stone paving ~4.3 m below the street at the time; brick arch points to Ming rebuilding.'),
          },
          {
            k: t('北岸北宋石壁 · Z3–Z5', 'North Song facing · Z3–Z5'),
            v: t('石壁顶埋于当地地表下约 6.8 m，通高 5.3 m；其中有纹饰的十六层雕石高 3.3 m（已计入全高，不可重复相加）。', 'Top ~6.8 m below local ground; total height 5.3 m, including 3.3 m across sixteen carved courses (not additive).'),
          },
          {
            k: t('东侧唐宋汴河 · Z6–Z7', 'East Bian channel · Z6–Z7'),
            v: t('2023 年报道口径：唐宋河堤距地表 9.5–10 m，河底最深处距地表 14.5 m——不是水深，也不得直画到西侧明桥底下。', '2023 project coverage: Tang–Song banks 9.5–10 m below ground; deepest bed 14.5 m below ground—not water depth, not transferable to Z1.'),
          },
        ],
        source: t('出处分见 M（pp. 369–370）、B（鼓楼区政府引王三营）、K（看看新闻 2023）。', 'Sources: M (pp. 369–370), B (Gulou District citing Wang), K (Knews 2023).'),
      },
    },
    t('看起来像宋人写的，还得排除明代照样重刻的可能。河里疏浚过，靠水一面的泥沙已不管用。考古队转到石壁背面，剖开夯土，找到的瓷片没有一片晚于宋代。再看石块上的编码，拿雕法和巩义宋陵的石刻比对，才把雕饰定在北宋。', 'A match with a Song description did not rule out a Ming copy. Dredging had disturbed the silt on the river side. The team looked behind the facing instead. In the rammed earth they found no pottery later than the Song. They examined the masons’ marks and compared the carving with sculpture at the imperial tombs in Gongyi before assigning the reliefs to the Northern Song.'),
    t('桥东还有一组数。按 2023 年的项目报道，东侧探方里唐宋河堤距地表 9.5 至 10 米，河底最深处 14.5 米。<b>那是从地面量到河底，不是从水面量到河底。</b>更不能把这条河底线一直画到西边的明桥底下。', 'The 2023 project coverage gives another pair of measurements. East of the bridge the Tang–Song banks lay 9.5 to 10 metres below ground. The deepest part of the bed was 14.5 metres down. <b>That measure starts at the ground, not at the water surface.</b> Nor can the bed be drawn straight through to the Ming bridge in the western excavation.'),
    { h3: t('城墙上有个缺口', 'A gap in the wall') },
    t('跟着汴河往东出城。勘探在外城东墙找到约 35 米宽的缺口，外面还有一道围护的遗迹，由此推测这里是东水门。西墙土城村南也有个约 25 米宽的缺口，推测是西水门。勘探量到的是缺口，给缺口安上名字还要另找根据。', 'Follow the Bian out of town to the east. Surveyors found a gap about 35 metres wide in the outer wall, with traces of an enclosure beyond. They proposed it as the east water gate. A gap about 25 metres across south of Tucheng on the west wall is a candidate for the west water gate. Measuring a gap is one thing. Putting a name to it takes another line of evidence.'),
    heading(4),
    t('一场洪水只持续很短的时间，留下的泥沙却能帮人对照相隔很远的几处遗址。', 'A single flood can leave traces that help archaeologists match deposits at distant sites.'),
    t('论文里编号 S3 的一处院落，发掘时找到一件翻倒的陶器。洪水带来的泥沙进了陶器，到今天还能看出一层一层。另一处叫新街口，屋倒了，墙塌了，院子里留下一块写着崇祯十年的木匾。那是 1637 年，离明末那场大水还有五年。', 'At the site numbered S3 in the paper the excavators found a ceramic vessel on its side. Inside it the sediment left by the flood still lay in distinct beds. At Xinjiekou, among collapsed houses and walls, a courtyard yielded a wooden plaque dated to the tenth year of the Chongzhen reign. That was 1637, five years before the flood.'),
    t('回到新郑门。宋代的外城门，到了明代已经在城外。这里的水在路上切出一道沟，底下是沙，上面填着偏红的粉砂。研究者在沟的上下取样测年，结合瓷片和史料，判断它很可能是 1642 年那场洪水冲出来的。', 'Return to Xinzheng. The Song gate now stood outside the Ming perimeter. Water cut a channel through old road surfaces. At the bottom lay sand, with reddish silt above it. Samples from below and above the cut, together with ceramics and historical accounts, led the researchers to attribute it to the flood of 1642.'),
    { slot: 'sites' },
    {
      table: {
        head: zh
          ? ['编号', '地点（相对明城墙）', '1642 年洪水', '1841 年洪水', '记录号']
          : ['ID', 'Site (relative to Ming wall)', '1642 flood', '1841 flood', 'Records'],
        rows: floodRows,
        caption: t('据 Storozum 等（2020，F）图 3–9 与讨论。只对照能否辨认出洪水堆积，“未辨明”不等于洪水没有到达。', 'After Storozum et al. (2020, F), figs. 3–9 and discussion. Recognition only; “no clear evidence” does not prove absence of flooding.'),
        stack: true,
      },
    },
    {
      note: t('<b>海拔不是埋深：</b>论文 F 表 1 中新郑门 S1 东剖面的两枚木炭样本 <code>F3</code>（L14，元层位）与 <code>F4</code>（H231，清层位）分别位于海拔 <b>66.1 m</b> 与 <b>68.5 m</b>（平均海平面基准）。这是两个采样点高程，不是两次洪水位，也未反算为地表以下埋深。', '<b>Elevation is not depth:</b> Charcoal samples <code>F3</code> (L14, Yuan context) and <code>F4</code> (H231, Qing context) in Study F table 1 stand at <b>66.1 m</b> and <b>68.5 m</b> AMSL. They are sample positions, not floodwater heights, and are not converted to depth below ground.'),
      title: t('读新郑门高程时的边界', 'Boundary note on Xinzheng elevations'),
    },
    t('过了将近两百年，新郑门一带已有清代人家。1841 年的大水把院落埋了。明城墙以内的四处，研究者都没有辨认出这样明确的一层。', 'Nearly two centuries later, families were living at Xinzheng. The flood of 1841 buried their courtyards. At none of the four sites inside the Ming perimeter could the researchers identify an equally clear deposit from that event.'),
    t('在同一处，水有时把东西盖住，有时又把旧路连同路底下的土一起冲走。拿水患的次数去数开封的城，也会数错。', 'At one place water could cover a courtyard, or scour away a road and the earth beneath it. Counting floods would give us the wrong count of cities too.'),
    { h: t('再走几步', 'A few steps farther'), id: 'limits' },
    t('开封城下有没有城？有。能不能在一个地方，把名单上的六座城从头到尾看一遍？<b>这九份材料里，找不到这样一处。</b>', 'Are there cities beneath Kaifeng? Yes. Is there one place to see all six in order? <b>Not in the nine sources examined here.</b>'),
    t('想看金墙压着宋台基，去台基北端。想看宋台基压着更早的墙，往南走。要找宋人写的海马，离开桥面，转到河岸。', 'To see a Jin wall over a Song platform, go to the north end. To see the platform over an older wall, walk south. To find the sea horses described in the Song, step off the bridge and turn to the bank.'),
    t(`如果想按地点、年代、起算基准或主张等级逐条检索全部 39 条记录，或并排对照任意两处遗址的独立标尺，可以前往<a href="${exploreHref}">探索页</a>，或<a href="${downloadHref}">下载三张双语 CSV 数据表</a>自行核验。`, `To filter all 39 records by locus, period, datum or claim grade—or compare two sites side by side on separate local rulers—open the <a href="${exploreHref}">explore page</a>, or <a href="${downloadHref}">download the three bilingual CSV tables</a>.`),
    { h: t('附录：九份材料', 'Appendix: Nine sources'), id: 'sources' },
    t('代号与下载表相同。M 采用刊页页码，PDF 阅读器显示的页数少 341。J 是发掘项目介绍，不是完整简报。', 'The keys match the download tables. For M subtract 341 from the printed page to get the PDF page. J is a project account, not a full excavation report.'),
    {
      table: {
        head: zh
          ? ['代号', '年份', '类别', '作者 / 发布机构', '查阅范围与边界']
          : ['ID', 'Year', 'Type', 'Author / Institution', 'What was consulted & limits'],
        rows: sourcesRows,
        caption: t('与 downloadable sources.csv 一一对应；G 未能直连原站，F 中口径不一的 1841 年沉积厚度未采用。', 'Matches downloadable sources.csv; G could not be reached directly, and inconsistent 1841 thickness figures in F were omitted.'),
        num: [1],
        stack: true,
      },
    },
    { list: sources.map(([id, url, cn, en]) => `<a href="${url}" rel="noopener"><b>${id}</b> · ${t(cn, en)}</a>`) },
  ];
  return {
    title: study.title[lang],
    dek: t('一条探沟穿过宋代的城墙。墙里、墙外，考古队找到了两个不同的深度。', 'One trench crossed a Song city wall. On either side, the excavators found a different depth.'),
    date: t('2026 年 12 月', 'December 2026'),
    minutes: zh ? 12 : 13,
    blocks,
    notes: [],
  };
};

const layout = (lang: Lang): AnalysisLayout => {
  const zh = lang === 'zh';
  return {
    intro: 'why',
    leadSub: zh
      ? '九份公开材料、三十九条核验记录、三套互不换算的垂直标尺——把“开封城下有六座城”拆回每一条探沟、墙段与河岸。'
      : 'Nine public sources, 39 verified records, and three incompatible vertical scales—tracing the familiar list of six back to each trench, wall and riverbank.',
    stats: zh
      ? [
          { num: '9 份 / 39 条', lbl: '逐条核验公开材料', sub: '4 份发掘实测 · 1 份综述 · 2 份报道 · 2 份史志' },
          { num: '8 m vs 11 m', lbl: '外城西墙 T1 两侧宋层', sub: '墙外约 8 m、墙内近 11 m，各自地表起量' },
          { num: '11.4 m', lbl: '西门北钻至生土', sub: '明清 3 m · 宋 3–11 m · 唐 11–11.4 m，未见大梁' },
          { num: '0 / 9 处', lbl: '单点连见六城记录', sub: '记录仅见局部叠压，须跨点拼接' },
        ]
      : [
          { num: '9 / 39', lbl: 'Source-checked records', sub: '4 field · 1 review · 2 news · 2 history' },
          { num: '8 m vs 11 m', lbl: 'Song layer across T1', sub: '~8 m outside vs ~11 m inside, separate datums' },
          { num: '11.4 m', lbl: 'Natural soil, west ramp', sub: 'Ming–Qing 3 · Song 3–11 · Tang 11–11.4 m' },
          { num: '0 of 9', lbl: 'One-site six-city stack', sub: 'Contacts are local; Kaifeng is pieced together' },
        ],
    patterns: zh
      ? [
          '<b>隔墙异深。</b>外城西墙 T1 墙外约 8 m 始见宋层，墙内近 11 m，两把尺子各从当地地表起量；东侧第九层同出宋钱与明瓷明钱，钱龄不等于土龄。',
          '<b>大梁未实测。</b>今大梁门北古马道在 11–11.4 m 唐墙基下即见生土；常见“魏大梁地下 12–14 m”在地方史里明写为推测，缺乏可核对探孔。',
          '<b>旧墙新名与元代路土。</b>景龙门同一段晚唐夯土沿用到北宋，T 形楼台两处接缝彼此错位；顺天门名单略过的元代，留在超过 5 m 的连续路土里。',
          '<b>桥明岸宋。</b>州桥露出的拱桥是明代重建（路面下约 4.3 m），北宋海马石雕在北岸明砖之下（地表下约 6.8 m，通高 5.3 m），东侧河底 14.5 m 不是水深。',
          '<b>洪水并不均等。</b>明城内外五处剖面均辨认出 1642 年洪水，城内四处却未辨明 1841 年洪水层；且新郑门木炭海拔（66.1 / 68.5 m）不可混作埋深。',
        ]
      : [
          '<b>Different depths across one wall.</b> Song deposits start ~8 m down outside T1 and nearly 11 m inside, each from local ground; Layer 9 mixes Song coins with Ming finds.',
          '<b>Daliang remains an estimate.</b> Probes north of Daliang Gate hit natural soil beneath Tang footings at 11–11.4 m; the 12–14 m Daliang figure has no named borehole.',
          '<b>Reused walls and Yuan roads.</b> At Jinglong Gate a late Tang wall served Dongjing, while a platform splits two contacts horizontally; Yuan layers survive in >5 m of Shuntian road earth.',
          '<b>Ming bridge, Song bank.</b> The exposed arch is Ming (~4.3 m below street), Song reliefs sit on the north bank (~6.8 m down, 5.3 m high), and the 14.5 m east riverbed is below ground, not water.',
          '<b>Uneven flood traces.</b> All five sections record 1642, while the four inside the Ming wall show no clear 1841 deposit; S1 charcoal elevations (66.1 / 68.5 m AMSL) are not depths.',
        ],
    findings: sections.map((row) => ({ id: row[0], kicker: row[zh ? 1 : 3], h: row[zh ? 2 : 4] })),
    after: ['limits'],
    afterMeta: {
      limits: {
        kicker: zh ? '核查边界' : 'Scope & limits',
        h: zh ? '再走几步：这九份材料能说到哪一步' : 'A few steps farther: what nine sources can show',
      },
    },
    appendix: ['sources'],
    setupPlacement: 'back',
    setupKicker: zh ? '读图与核查' : 'Method',
    setupTitle: zh ? '三种米数，三种起点' : 'What each measurement starts from',
    setup: [
      study.method.lead[lang],
      { h3: zh ? '开场模型的依据' : 'What informs the opening scene' },
      zh
        ? '开场把城郭放在钱面上，是借一枚宋钱引出断代问题，不是钱纹或城址的复原。瓮城和门道的关系参照材料 G。城外街北的金明池与相对的琼林苑，另据孟元老<a href="https://www.hugbear.net/hugbear/viewinfobook566.html">《东京梦华录》卷七</a>，只取相对方位。这条布景参考不计入文末九份材料。街坊、田园、木构和人物为想象。水来、落淤与重建把漫长过程压缩在一段虚构街景里，不指向顺天门的一次灾变，也不表示六城在此层层叠压。'
        : 'The city on a coin introduces a question about dating. It depicts neither an actual coin design nor a site plan. The barbican and passages follow source G. The relative positions of Jinming Pool and Qionglin Garden come from Meng Yuanlao’s <a href="https://www.hugbear.net/hugbear/viewinfobook566.html">Dongjing meng Hua lu, book 7</a>, a scenic reference separate from the nine sources below. Streets, fields, timber structures and people are imagined. Flooding, deposition and rebuilding compress long processes into one fictional street. They do not document a disaster at Shuntian Gate or place six cities in a single section.',
      ...study.method.steps.flatMap((step): Block[] => [{ h3: step.title[lang] }, ...step.body.map((p) => p[lang])]),
      zh
        ? '论文 F 图 9c 纵轴是相对于平均海平面的高程。图注另述现代地表以下的深浅，两者不能混读。洪水对照图仅采用五个点对两场洪水的判读。图中的地点按编号排列，点间距离没有地理含义。'
        : 'The vertical axis of F, figure 9c, is elevation above mean sea level. Its caption separately discusses depth below the modern surface. Our comparison shows only the identification of the two floods at five sites. The site order follows the paper’s numbering and carries no distance information.',
    ],
    authors: [
      zh
        ? '选题、核查与写作：Dongxu Lee。资料检索、双语初稿和制图脚本借助了 AI 助手，文中的判断由作者负责。'
        : 'Topic, verification and writing: Dongxu Lee. An AI assistant helped with the search, bilingual draft and illustration scripts. The judgements are the author’s own.',
    ],
  };
};

export const kaifeng: Record<Lang, Analysis> = { zh: report('zh'), en: report('en') };
export const kaifengLayout: Record<Lang, AnalysisLayout> = { zh: layout('zh'), en: layout('en') };
