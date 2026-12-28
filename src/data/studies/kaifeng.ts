/** Evidence cards paraphrase their sources. The codes match the download tables.
 * A trench, a reused wall and a city name are different units of evidence. */
import type { Study } from "../research";

export const kaifeng: Study = {
  slug: "kaifeng",
  field: "natural",
  topic: "geography",
  date: "2026-12-26",
  cover: { scene: "gv-rules", tone: "cactus" },
  pages: ["overview", "analysis", "explore", "download"],
  title: { zh: "开封城下的六座城", en: "The six cities beneath Kaifeng" },
  dek: {
    zh: "在开封，找一处地方往下挖，能把六座城一座座挖出来吗？查到的发掘记录里，没有这样的地方。就连宋代的文化层，隔一堵墙，埋深也不一样。",
    en: "Can one trench reveal six cities? None we examined did. Even the first Song deposits lie at different depths on opposite sides of a wall.",
  },
  period: { zh: "战国至清代", en: "Warring States to Qing" },
  hero: [
    {
      text: { zh: "同一条探沟，墙外约 8 米见宋代文化层，墙内要到近 11 米。", en: "In one trench, Song deposits began about 8 m down outside the wall and nearly 11 m down inside it." },
      from: { zh: "发现 01 · 墙的两边", en: "Finding 01 · Across the wall" },
    },
    {
      text: { zh: "大梁门北边，唐代的墙基下面就到了生土。", en: "North of Daliang Gate, the Tang wall foundations sat on undisturbed soil." },
      from: { zh: "发现 02 · 大梁", en: "Finding 02 · Daliang" },
    },
    {
      text: { zh: "汴州的北城墙，后来成了东京的内城北墙。", en: "The north wall of Bianzhou became the north wall of Dongjing’s inner city." },
      from: { zh: "发现 03 · 旧墙新门", en: "Finding 03 · Walls and gates" },
    },
    {
      text: { zh: "州桥挖出来的拱桥是明代的。要找宋代的海马，得去桥边。", en: "The arch they uncovered at Zhou Bridge was Ming. The Song sea horses were on the riverbank." },
      from: { zh: "发现 04 · 州桥", en: "Finding 04 · Zhou Bridge" },
    },
    {
      text: { zh: "1642 年的大水在路上冲出一道沟。1841 年的大水把清代院落埋了。", en: "One flood cut a channel through roads in 1642. Another buried Qing courtyards in 1841." },
      from: { zh: "发现 05 · 洪水", en: "Finding 05 · Floods" },
    },
  ],
  intro: {
    before: { zh: "这项研究对照了", en: "This study compared" },
    count: "9",
    after: {
      zh: "份材料，逐处查明挖到了什么、从哪里起量，再回头数开封城下的城。",
      en: "sources, checking what was found at each site and where each measurement began before counting the cities beneath Kaifeng.",
    },
    tail: { zh: "从一条横穿城墙的探沟看起。", en: "Start with a trench across a city wall." },
  },
  dots: {
    caption: { zh: "每个点是一份材料。同一次发掘，有时会写进好几份材料。", en: "Each dot is a source. Several may describe the same excavation." },
    unit: "份",
    groups: [
      { code: { zh: "发掘者撰文、项目介绍与实测论文", en: "Field accounts and research" }, n: 4, tone: "olive" },
      { code: { zh: "考古综述", en: "Archaeological review" }, n: 1, tone: "kraft" },
      { code: { zh: "发掘报道", en: "News reports" }, n: 2, tone: "sky" },
      { code: { zh: "讲座纪要与地方史", en: "Lecture notes and local history" }, n: 2, tone: "gray" },
    ],
  },
  findings: [
    {
      id: "trench",
      more: "trench",
      title: { zh: "隔一堵墙，宋代在多深的地方？", en: "How far down is the Song dynasty? It depends which side of the wall you’re on" },
      deck: [
        {
          quote: { zh: "探沟东西长 46 米。残存的城墙剖面呈梯形，底宽 34.2 米，顶上只剩 4 米宽。", en: "The trench ran 46 m east to west. In section the surviving wall was a trapezoid, 34.2 m across at the base and just 4 m across at the top." },
          source: { zh: "综述 M · 孟凡人，2008 年，第 348–349 页，图四", en: "Review M · Meng Fanren, 2008, pp. 348–349, fig. 4" },
        },
        {
          quote: { zh: "西边是城外，地表下约 8 米始见宋代文化层。东边是城内，深近 11 米。", en: "Song deposits first appeared about 8 m below the surface to the west, outside the wall, and nearly 11 m down to the east, inside it." },
          source: { zh: "综述 M · 第 350 页，外城西墙 T1", en: "Review M · p. 350, trench T1, west wall of the outer city" },
        },
        {
          quote: { zh: "墙内第九层，宋砖、宋钱和明代的钱、瓷片在一起。", en: "Layer 9 inside the wall held Song bricks and coins alongside Ming coins and pottery sherds." },
          source: { zh: "综述 M · 第 350 页，T1 东侧", en: "Review M · p. 350, east side of T1" },
        },
      ],
      body: [
        {
          zh: "假如在开封地下每到一个朝代就有一层，想找北宋东京，带一把尺子就够了。先在外城西墙南段试试。考古队从东往西开了一条探沟，剖开夯土墙，墙的两边各有十二三层堆积。",
          en: "If each dynasty had left a level of its own beneath Kaifeng, a measuring tape would be enough to find Dongjing, the Northern Song capital. Try the southern stretch of its western outer wall. An east–west trench cut through the rammed earth, exposing twelve or thirteen layers on either side.",
        },
        {
          zh: "在墙外挖到约 8 米，已经见到宋代人活动留下的堆积。在墙内照这个深度挖，还得再往下找。两边都是从各自的地表量起，不能就此说宋代城里比城外低了 3 米。",
          en: "About 8 m down on the outside, the excavators had reached traces of life in the Song city. At that depth on the inside, they still had farther to go. Each depth starts at the local ground surface. The figures don’t tell us that the ground inside the Song city was 3 m lower.",
        },
        {
          zh: "单凭挖出一枚宋钱也不行。墙内第九层里就有宋钱，考古人员仍把它归入明代。钱铸好的时候，那层土还没堆起来。",
          en: "A Song coin would not settle it either. There was one in the ninth layer inside the wall, yet the excavators assigned that layer to the Ming. The coin was already old when the deposit formed.",
        },
      ],
    },
    {
      id: "daliang",
      more: "daliang",
      title: { zh: "六座城的名单，从大梁数起", en: "The list of six begins with Daliang" },
      deck: [
        {
          quote: { zh: "魏大梁、唐汴州、五代及北宋东京、金汴京、明开封、清开封。", en: "Daliang of Wei, Tang Bianzhou, Dongjing of the Five Dynasties and Northern Song, Jin Bianjing, Ming Kaifeng and Qing Kaifeng." },
          source: { zh: "讲座纪要 H · 河南博物院，刘春迎讲座，2014 年", en: "Lecture H · Liu Chunying at Henan Museum, 2014" },
        },
        {
          quote: { zh: "大梁城址尚未探明。地下约 12 至 14 米，是推测的埋深。", en: "The site of Daliang has yet to be established. The depth of about 12 to 14 m is an estimate." },
          source: { zh: "地方史 D · 《开封地方文化全书》，开封党史方志网刊载", en: "Local history D · Kaifeng’s local cultural encyclopaedia, posted by the city’s local history office" },
        },
        {
          quote: { zh: "西门北侧，地表下 3 至 11 米是宋内城西墙，11 至 11.4 米是唐汴州西墙基础。", en: "North of the west gate, the west wall of the Song inner city lay 3 to 11 m down. The foundations of Bianzhou’s Tang wall lay at 11 to 11.4 m." },
          source: { zh: "综述 M · 第 355 页，古马道发掘与钻探", en: "Review M · p. 355, excavation and probing at the old ramp" },
        },
      ],
      body: [
        {
          zh: "“六座”是怎样数出来的？河南博物院的一份讲座纪要把五代和北宋的东京算作一座，把明清两代的开封分开算，元代没有单列。换到一个具体地方，这套数法很快就不够用了。",
          en: "How do we get to six? In Henan Museum’s account of a lecture, the Five Dynasties and the Northern Song share one entry, Dongjing. Ming and Qing Kaifeng get one each. The Yuan has no separate entry. Try applying that count to a single site.",
        },
        {
          zh: "今天开封西门叫大梁门。门北有一条登城的马道。考古人员在这里往下追，记录把明清西墙合在一起写。再往下，光是宋墙就从地下 3 米延伸到 11 米。钻探穿过唐代墙基，底下已是没有人工堆筑痕迹的生土。",
          en: "Kaifeng’s west gate today is called Daliang Gate. Just to the north, by an old ramp up the wall, the account treats the Ming and Qing wall together. Below it, the Song wall alone extends from 3 to 11 m down. Beneath the Tang foundations the probe reached natural soil.",
        },
        {
          zh: "这里没有接着出现战国魏都大梁。地方史把大梁的大致位置放在今城偏西北一带，却没有给出一个探孔，能让人指着里面的一段夯土说，这就是大梁城墙。这个点见了生土，别处的地下仍然值得找。",
          en: "There was no further wall here belonging to Daliang, capital of Wei in the Warring States period. A local history places it roughly to the north-west of the present city centre, but identifies no borehole in which a particular stretch of rammed earth can be assigned to Daliang. Reaching natural soil here says nothing about what lies elsewhere.",
        },
      ],
    },
    {
      id: "gates",
      more: "gates",
      title: { zh: "城换了名字，墙还在用", en: "A new name for the city, the same wall still in use" },
      deck: [
        {
          quote: { zh: "景龙门旁的北墙，晚唐开始夯筑，修补增筑，直到金代才废弃。", en: "Work on the north wall beside Jinglong Gate began in the late Tang. Repairs and additions kept it in use until the Jin." },
          source: { zh: "项目介绍 J · 景龙门发掘，2025 年，国家文物局稿转载", en: "Project J · Jinglong Gate, 2025, reprint of a National Cultural Heritage Administration account" },
        },
        {
          quote: { zh: "北宋晚期楼台的台基，南部压着旧城北墙，北部又被金南京皇城北墙压住。", en: "The south end of a late Northern Song platform overlies the older city wall. Its north end lies under the north wall of the Jin imperial enclosure." },
          source: { zh: "项目介绍 J · 景龙门发掘区北部", en: "Project J · northern part of the Jinglong excavation" },
        },
        {
          quote: { zh: "后周迎秋门只有一道门道。北宋人在旧基上夯土，建起了有三道门道的顺天门。", en: "The Later Zhou gate, Yingqiu, had one passage. On its foundations the Northern Song builders rammed earth for a gate with three passages, Shuntian." },
          source: { zh: "发掘者撰文 G · 葛奇峰，2018 年，城门沿革", en: "Field account G · Ge Qifeng, 2018, history of the gate" },
        },
      ],
      body: [
        {
          zh: "到景龙门，唐汴州和北宋东京可以指给人看。指的是同一段墙。汴州的北墙到了五代、北宋，成了东京内城的北墙。北宋晚期重修景龙门，工匠开挖基槽，把旧墙东段挖掉了一部分。",
          en: "At Jinglong Gate you can point to Tang Bianzhou and Northern Song Dongjing with one finger. Bianzhou’s north wall became the north wall of Dongjing’s inner city under the Five Dynasties and the Northern Song. When builders rebuilt the gate late in the Northern Song, they cut foundation trenches into the eastern stretch of the old wall.",
        },
        {
          zh: "要看金代汴京，发掘记录里还得认一个名字：金南京，指的也是开封。金代皇城的北墙压在宋代一座楼台的北半部。要看楼台怎样压着更老的城墙，得走到台基南边去。把两处关系合画成一根土柱，连脚下这几步路都省掉了。",
          en: "To find Jin Bianjing in this account, look for another name for Kaifeng: Nanjing, the Jin southern capital. Its imperial wall covers the northern half of a Song platform. To see where the platform overlies the older wall, you have to walk to its southern end. A single column showing all three would erase that walk.",
        },
        {
          zh: "再往西，到外城的顺天门，又叫新郑门。这里确实有门摞门。后来城门废弃，人还从这里走，元、明、清的路土一层层叠了五米多。六座城的名单里没有单列的元代，在路上留下了痕迹。",
          en: "Farther west, at Shuntian Gate in the outer wall, also called Xinzheng Gate, one gate really did stand over another. People kept coming through after the gate fell out of use. Road deposits from the Yuan, Ming and Qing built up to more than five metres. The Yuan, missing from the list of six, is there in the road.",
        },
      ],
    },
    {
      id: "bridge",
      more: "bridge",
      title: { zh: "找宋代的州桥，先挖出一座明桥", en: "Looking for a Song bridge, the team found a Ming one" },
      deck: [
        {
          quote: { zh: "早年试掘，在皮鞋厂门前路面下约 4.3 米见到州桥，桥面铺着青石板。", en: "An early trial excavation found the stone paving of Zhou Bridge about 4.3 m below the road outside a shoe factory." },
          source: { zh: "综述 M · 第 369–370 页，州桥试掘", en: "Review M · pp. 369–370, trial excavation at Zhou Bridge" },
        },
        {
          quote: { zh: "桥东北角接上河岸的地方，明代补砌的砖壁下面，先露出牡丹和卷草，后来才露出一匹海马。", en: "At the north-east corner where the bridge met the bank, peonies and scrolls emerged beneath Ming brickwork. Then a sea horse came into view." },
          source: { zh: "发掘者撰文 W · 王三营，2023 年", en: "Field account W · Wang Sanying, 2023" },
        },
        {
          quote: { zh: "北侧石壁的顶端埋在地表下约 6.8 米。石壁高 5.3 米，其中有雕饰的部分高 3.3 米。", en: "The top of the north stone wall lay about 6.8 m below ground. The wall stood 5.3 m high, including 3.3 m of carving." },
          source: { zh: "报道 B · 开封市鼓楼区政府网站，2023 年，引王三营", en: "Report B · Gulou District, Kaifeng, 2023, citing Wang Sanying" },
        },
      ],
      body: [
        {
          zh: "东京的御街南北走，汴河东西流，交会的地方就是州桥。桥面上盖着明末洪水留下的淤泥，底下是青砖砌的拱券。发掘者判断，露出来的是明代重修的桥。",
          en: "Dongjing’s imperial avenue ran north to south and the Bian River ran east to west. They crossed at Zhou Bridge. Silt from a late Ming flood covered the paving. Below it was a brick arch. The team concluded that the bridge they had exposed was a Ming rebuilding.",
        },
        {
          zh: "桥边的石壁却更早。明代疏浚过河道，水里这一侧的淤泥帮不上忙。考古队转到石壁背后，夯土里找到的瓷片没有一片晚于宋代。再拿海马、飞鹤的雕法和巩义宋陵的石刻比，才把这段石壁定在北宋。",
          en: "The stone facing beside it was older. Ming dredging had disturbed the silt on the river side. The team turned to the rammed earth behind the facing. None of the pottery there was later than the Song. They also compared the carving of the sea horses and cranes with sculptures at the Song imperial tombs in Gongyi before dating the reliefs to the Northern Song.",
        },
        {
          zh: "沿汴河往东走，还有一个容易认错的数。据 2023 年的项目报道，桥东发掘区里，唐宋河底最深处距地表 14.5 米。再到外城东墙，勘探记录说缺口宽约 35 米，推测是汴河出城的水门。前一个数不是水深，后一个数也不是量了一座出土的闸门。",
          en: "Follow the river east. A 2023 account of the excavation east of the bridge puts the deepest part of the Tang–Song riverbed at 14.5 m below ground. Farther on, a gap about 35 m wide in the eastern outer wall is thought to mark the water gate where the river left the city. One figure measures burial depth, not water depth. The other measures a gap, not a surviving sluice gate.",
        },
      ],
    },
    {
      id: "floods",
      more: "floods",
      title: { zh: "同一场洪水，在城里城外留下了什么？", en: "What did the same flood leave on either side of the city wall?" },
      deck: [
        {
          quote: { zh: "新郑门的剖面上，1642 年的洪水冲破了原有的路面。沟底是沙，上面填着偏红的粉砂。", en: "At Xinzheng Gate the flood of 1642 cut through older roads. Sand lined the channel bed, with reddish silt above it." },
          source: { zh: "实测论文 F · Storozum 等，2020 年，图 3 与正文", en: "Field study F · Storozum et al., 2020, fig. 3 and text" },
        },
        {
          quote: { zh: "新郑门发掘区的南北两头挖到清代院落就停了，别处继续挖到宋代。", en: "The excavators stopped at Qing compounds in the north and south of the site. Elsewhere they went down to the Song surface." },
          source: { zh: "实测论文 F · 图 2 与正文", en: "Field study F · fig. 2 and text" },
        },
        {
          quote: { zh: "五处剖面都认出了 1642 年洪水的痕迹。明城墙以内的四处，没有认出明确的 1841 年洪水层。", en: "All five sections showed traces attributed to the 1642 flood. The four inside the Ming wall showed no clear deposit from the flood of 1841." },
          source: { zh: "实测论文 F · 图 9c 与讨论", en: "Field study F · fig. 9c and discussion" },
        },
      ],
      body: [
        {
          zh: "再回新郑门。宋代它是外城的一道门，到了明代，这里已在城外。1642 年，水从老路上冲过去，把原来的地层切开了。到了 1841 年，这里已有清代人家。又一次洪水带来的泥沙，盖住了院落。",
          en: "Back at Xinzheng Gate, the city limits had changed. The site of a gate in the Song outer wall now lay outside the Ming city. In 1642 floodwater tore through older deposits along its path. By 1841 people had made homes here. Sediment from another flood buried their courtyards.",
        },
        {
          zh: "研究者在新郑门和明城内的四处剖面里都认出了 1642 年的洪水。到 1841 年，只有城外的新郑门留下了能明确辨认的洪水层。论文图 9c 纵轴标的是海拔；要从图上读埋深，还得知道各处地表在哪儿。",
          en: "Researchers identified the flood of 1642 at Xinzheng Gate and at four sites inside the Ming walls. Only Xinzheng, outside the walls, showed a clear deposit from 1841. The vertical scale in figure 9c is elevation above mean sea level. Reading burial depth from it would require the ground level at each site.",
        },
        {
          zh: "所以，在一处挖下去能见到六座城吗？这次查到的记录里，没有一处把这六座都挖了出来。能在原地看清的，有一道门怎样盖在旧门上，一面石壁怎样被后来的桥挡住，一条路又怎样被水冲断。要把它们拼成开封，还得在城里走一走。",
          en: "So can one excavation take us through all six cities? None of the records examined here shows all six in one place. What survives in place is a gate built on another gate, a carved wall partly hidden by a later bridge, a road cut by a flood. To put Kaifeng together, you still have to walk across it.",
        },
      ],
    },
  ],
  method: {
    lead: {
      zh: "先照录一种常见的六城分法，再把每项发现放回它所在的探沟、墙段或河岸。要算同一处，材料得说清楚哪一样压着哪一样，或是谁挖破了谁。",
      en: "Start with one common list of six. Place each find back in its trench, wall or riverbank. For a claim of superposition at one spot, look for an account of what lies on what, or what cuts through what.",
    },
    steps: [
      {
        title: { zh: "同一个地名，先分清发掘位置", en: "Separate excavations that share a place name" },
        body: [{
          zh: "顺天门早年试掘的 T2 在瓮城门北端，约 4 米深处的车辙路面被推测为明代，5.7 米深处见宋路。后来的主城门发掘和新郑门采样剖面分别记，不能拿一处的深度填另一处的空白。",
          en: "Early trench T2 lay at the north end of the barbican gate at Shuntian. A rutted road about 4 m down was tentatively dated to the Ming; a Song road was found at 5.7 m. The later excavation of the main gate and the sampled section at Xinzheng are separate records. Depths from one cannot fill gaps in another.",
        }],
      },
      {
        title: { zh: "分开记埋深、高程和厚度", en: "Keep depth, elevation and thickness apart" },
        body: [{
          zh: "埋深从当时当地的地表或路面向下量。论文 F 表 1 里，新郑门 L14 的木炭样本在海拔 66.1 米处，H231 的在 68.5 米处。它们是两个取样点，不是两次洪水的水位。论文还说明抢救性发掘限制了测绘精度。没有共同的地表高程，不把海拔换算成埋深。",
          en: "Depth runs down from the ground or road at the time and place of excavation. In table 1 of study F, charcoal from L14 at Xinzheng was at 66.1 m above mean sea level and charcoal from H231 at 68.5 m. These are sample positions, not flood levels. The authors note limits on surveying during rescue work. Without a surveyed surface to tie them to, elevations stay as elevations.",
        }],
      },
      {
        title: { zh: "区分所见、推断和全城概括", en: "Separate observations, interpretations and city-wide accounts" },
        body: [{
          zh: "水门缺口的宽度有勘探记录，缺口是不是水门要另作判断。六城表在说明里保留了大梁城的估计埋深，实测栏留空。下载表逐条给出出处，凡经综述或新闻转述的，不当成亲读了原发掘简报。记录均为转述。",
          en: "A survey can measure a gap. Identifying it as a water gate is a further step. The cities table notes the estimate for Daliang. Its measured depth remains blank. Each entry gives its source. A review or news report is not counted as access to the original excavation report. The entries paraphrase their sources.",
        }],
      },
    ],
  },
  caveat: {
    zh: "这里只核对了九份公开材料，没有重新测绘开封地下，也没有查遍所有探孔。没有在这些记录里见到六城同处叠压，不能据此断言别处一定没有。大梁城的具体位置和实测埋深仍留空。",
    en: "This is a reading of nine public sources, not a new survey of Kaifeng or a census of every borehole. No single sequence of six appears in these records. That does not rule one out elsewhere. The precise site and measured depth of Daliang remain open.",
  },
  avail: { line: { zh: "下载六城、考古记录和出处三张表", en: "Download the cities, field evidence and sources" } },
  closing: {
    statement: { zh: "在开封，往下挖能看见从前。换一处挖，看见的从前又不一样。", en: "Dig down in Kaifeng and you meet the past. Move a little way along and you meet a different part of it." },
    links: [
      { label: { zh: "孟凡人，外城西墙", en: "Meng, the west wall (Chinese)" }, href: "https://img.dpm.org.cn/Uploads/File/2019/11/25/u5ddbb7e042505.pdf#page=9" },
      { label: { zh: "开封党史方志网，大梁城", en: "Local history of Daliang (Chinese)" }, href: "https://www.kfdsw.com/index/detail/id/254.html" },
      { label: { zh: "景龙门发掘项目", en: "Jinglong Gate (Chinese)" }, href: "https://finance.sina.cn/2025-04-23/detail-ineuctzu3188328.d.html" },
      { label: { zh: "王三营，州桥", en: "Wang, Zhou Bridge (Chinese)" }, href: "https://www3.xinhuanet.com/culture/20230213/5d258763114b46fa84b6fc98f657c805/c.html" },
      { label: { zh: "Storozum 等，洪水剖面", en: "Storozum et al., flood sections" }, href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7048742/?report=classic" },
    ],
  },
};
