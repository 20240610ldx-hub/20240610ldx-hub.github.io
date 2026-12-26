/**
 * Feature essay for the solar terms study ("Do the solar terms still hold?").
 *
 * Editorial architecture: Scientific American / Nature phenology & climate feature — opens with the
 * two clocks embedded in the twenty-four terms (the astronomical sky clock vs. the terrestrial
 * weather clock), places the 12-term lacquer verdict plate at the threshold, moves through five
 * narrative chapters with ancient Han epigraphs, marginalia, a summer-vs-winter contrast card, and
 * moves pre-registered methodology and data homogenization cleanly to the back.
 *
 * Every date, interval, station count, ERA5 correction and caveat is preserved verbatim from
 * studies/solar-terms.ts and data/forms/shipan.json.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";

const a = (href: string, text: string) => `<a href="${href}" rel="noopener">${text}</a>`;
const MPI = "https://www.mpiwg-berlin.mpg.de/feature-story/chinese-maps-cosmographs";
const HUAINAN = "https://zh.wikisource.org/zh-hans/淮南子/天文訓";

const ZH: Analysis = {
  title: "二十四节气还准吗：十二个名字与七十五年气温",
  dek: "二十四节气里其实藏着两只表：一只是挂在天上的黄道表，地球每转十五度一格，两千年来分毫不差；另一只是写在名字里的物候表——解冻、惊蛰、霜降、大寒，那是秦汉人在黄河中下游摸着风雪定下的刻度。拿七十五年逐日气温去对表，天上的表没动，地上的冷暖已经错开了半个节气。",
  date: "2026 年 12 月",
  minutes: 11,
  blocks: [
    { h: "两只走得不一样快的表", id: "why" },
    "每年立春、立秋前后，社交媒体上总会响起同一场争论：节气究竟还准不准？争论之所以常年各说各话，是因为人们把两件完全不同的事混在了一起。如果问的是日子——太阳行至黄经 315° 是不是立春、行至 135° 是不是立秋——答案永远是准的，轨道力学不会因为地球变暖而慢半拍。",
    "真正会走样的，是节气附带的那张“天气说明书”。两千多年前，黄河中下游的历法家把一年切成二十四段，顺手用当时最贴切的风物为它们命名：立春要“东风解冻”，惊蛰要虫蚁醒转，霜降要草木黄落，大寒要水泽腹坚。这些名字之所以在华北平原流传至今，是因为它们曾经确实踩在季节的鼓点上。",
    "为了查清这张古老刻度在今天偏移了多少，我们调取了 1951 年以来黄河中下游十一个气象站（外加长江中游的武汉作对照）共七十五年的逐日气温，把早段三十年（1951—1980 年）与近三十年（1996—2025 年）并排摆开。二十四个节气里，二分二至只谈太阳方位，清明、谷雨、小满、芒种关乎草木农事，露与雪依赖湿度和降水记录，全部留白不判；剩下十二个直接点名冷暖的节气，放进今天的温度计下逐一核对——结果，稳稳对得上的只剩四个。",

    { h: "“东风解冻”早了十天，赶在立春之前", id: "thaw" },
    { quote: "立春之日，东风解冻。", by: "《逸周书·时训解》" },
    { quote: "距日冬至四十六日而立春，阳气冻解。", by: "《淮南子·天文训》" },
    "在北方农耕社会里，日均温越过 0℃ 是一道肉眼可见的门槛：河冰开始松动，冻了一冬的表土在午后化开，犁铧才下得去地。我们把日均温稳定升过 0℃ 的那一天当作“解冻”。在 1951—1980 年间，黄河中下游十一站的中位数落在 2 月 8 日（95% 区间为 2 月 3 日至 2 月 13 日）——正好在立春的十五天窗口里，只是统计把握刚巧卡在 95% 判定线上，勉强算说不准。",
    "到了 1996—2025 年，悬念彻底消失了：十一站解冻的中位数整整前移了十天，落到 1 月 29 日（95% 区间 1 月 25 日至 2 月 2 日），稳稳退进了前一个节气“大寒”里。紧随其后的惊蛰同样提前——日均温升过 5℃、蛰虫开始活跃的门槛，从早段的 3 月 7 日挪到了近三十年的 2 月 25 日，也快了十天。",
    { slot: "thaw" },
    "把十一站摊开单看，会发现气候变暖并不是整齐划一的齐步走。位置偏北、海拔偏高的惠民、介休与延安，当年要拖到 2 月下旬才解冻，如今提前一两周后，反倒正好跌进了立春的十五天里；而在偏南的郑州、徐州和西安，近三十年的日均温曲线甚至不再跌破零度线——整整一个冬天平均都不结冰，“东风解冻”失去了可以解的对象。",

    { h: "春天提前十来天，秋天只推迟四到六天", id: "spring-and-autumn" },
    "如果把二十四个节气的气温逐一比对前后两个三十年，会看到一条几乎全线抬升的曲线：全部二十四个节气都在变暖，升温幅度从 0.4℃ 到 2.3℃ 不等，其中“雨水”升得最猛。但真正耐人寻味的不是“变暖了”本身，而是四季挪步时的明显失衡。",
    "把温度差换算成日历上的天数：过去要在“雨水”那天才等得到的暖意，如今提前约 12 天就上门（95% 区间 7 到 17 天）；惊蛰提前 11 天，清明提前 10 天，立春甚至提前了 16 天。可一转身到了秋天，脚步立刻慢了下来——白露的温度只晚来 6 天，霜降只晚来 4 天；小暑、立冬与大雪的升温更是微弱到尚不能排除零变化。",
    { slot: "shift" },
    {
      side: "同样在变暖，为何东亚的春天总是跑得比秋天快？一部分原因写在气候机制里：冬末春初时，西伯利亚冷高压趋弱、地表积雪与冻土提前消融，裸露的土地吸收更多太阳辐射，形成“越暖越早融、越早融越暖”的正反馈，把春季升温成倍放大；而秋季降温节奏受大尺度环流与副热带高压退却主导，推移要迟钝得多。另外，春季日温升坡度本身也有节律差异，同样多出一度半，换算成的天数也各不相同。",
      title: "为什么春天跑得比秋天快",
    },
    "这组数字的方向与既有气象学研究吻合。钱诚等人基于 1961—2010 年黄河中下游台站估算，2 月中旬到 5 月初的节气整体提前了 5 到 17 天，其中大约 2 到 4 天可归因于周边城市化热岛。由于两边选站范围、起止年份与平滑动算法不同，具体天数不宜一对一硬比，但“春快秋慢”的格局如出一辙。",

    { h: "立秋不是入秋，七十年前也不是", id: "start-of-autumn" },
    { quote: "立秋之日，凉风至。", by: "《逸周书·时训解》" },
    { quote: "又五日，水泽腹坚。", by: "《逸周书·时训解》，说大寒" },
    "每年 8 月上旬“立秋”一到，总有人抱怨天气依旧酷热难当，以为是全球变暖毁掉了老祖宗的历法。但把数据倒拨回七十年前，立秋其实从来就不是气象意义上的秋天。按现行国家标准，日均温稳定降到 22℃ 以下才算入秋：1951—1980 年，十一站的中位数是 9 月 8 日，已经比立秋晚了整整 32 天；近三十年只是进一步推到 9 月 12 日，晚了 36 天。",
    "这背后的元凶不是气候失常，而是地球表面的热惯性。在天文体系里，“四立”（立春、立夏、立秋、立冬）卡在二至与二分正中，衡量的是太阳辐射强弱的转折点；可大气与陆地吸热、散热都要慢上半拍，气温的波峰与波谷通常比太阳高度角滞后三十天上下。所以 8 月初太阳虽然开始南撤，华北大地积攒的暑热正处在巅峰；真正贴近气象入秋的，从来是名字直白道出“暑气到此为止”的处暑——即便在近三十年里，它也只比入秋早了几天。",
    {
      contrast: {
        left: {
          tag: "热极的确定性",
          head: "大暑：两段时期都是第一热",
          body: "无论是 1951—1980 年还是 1996—2025 年，大暑在十一站都稳居二十四节气最热一位；紧挨着的小暑居第二热，盛夏的峰值位置几乎纹丝不动。",
        },
        right: {
          tag: "冷极的悬案",
          head: "小寒与大寒：半度之差难定输赢",
          body: "十一站三十年均值里，小寒确实都比大寒低约 0.5℃，民间因此常说“小寒胜大寒”。但逐年细数，小寒更冷的年份早段只占 16/30、晚段占 18/30，波动太大，尚不足以盖棺定论。",
        },
      },
    },

    { h: "霜降见不见霜，取决于你站在哪一站", id: "frost" },
    { quote: "霜降之日，豺乃祭兽。又五日，草木黄落。", by: "《逸周书·时训解》" },
    "如果只看十一站合起来的中位数，霜降看上去是一张体面的“合格卷”：以秋天夜里日最低气温首次降到 2℃ 及以下代表初霜，早段中位数是 10 月 27 日，晚段推迟到 11 月 2 日——前后两段都稳稳落在霜降的十五天里。",
    "可只要把镜头推近到单个台站，这张整齐的平均值立刻裂成两截。黄土高原和晋中盆地的延安与介休，还没进霜降就已经迎来了第一场霜（介休两段都在 10 月 10—11 日左右）；而中原平原上的郑州，初霜从 11 月 5 日一路退到 11 月 15 日，苏北的徐州从 11 月 3 日退到 11 月 16 日，关中的西安也推到 11 月 17 日——全数越过霜降，落进了立冬之后。",
    { slot: "frost" },
    "需要老实交代的是，霜降这条发现的数据底座比前面几条要脆一些。2013 年之后，GHCN-Daily 里国内台站的逐日最低气温出现大面积缺测，近三十年里多数站只剩 17 到 21 个完整年份可用；郑州的有效记录实际停在 2012 年，西安更是只有 12 年且止步于 2008 年。如果剔除延安、介休、卢氏这三个存在迁站或口径疑点的台站，晚段中位数会直接滑到 11 月 8 日——恰好迈出霜降的门槛。",

    { h: "搬到武汉，一套黄河历法的水土不服", id: "wuhan" },
    "二十四节气原是黄河中下游的产物，如今却成了全国通行的日常时间表。把它往南搬过秦岭淮河，放到长江中游的武汉（单独核算，绝不混入前面十一站），立刻就能看见一套地方物候词典跨纬度使用时的错位。",
    "武汉的三十年平均气温在前后两段都从未跌破 0℃，立春在这里无冻可解；初霜在早段要等到 11 月 21 日，近三十年更是拖到 12 月 4 日，整整比黄河中下游晚了一个月，早已进入小雪、大雪时节。唯一意外严丝合缝的是“立夏”：日均温稳定升过 22℃ 的入夏日，从早段的 5 月 20 日提前到 5 月 8 日——原本在黄河流域显得偏早的立夏，到了变暖后的江城反而踩得正准。",
    { slot: "move" },
    "但读武汉站的曲线时，必须打上一笔“台站折价”。2010 年武汉国家气象站从吴家山迁往更偏郊野的慈惠农场，拿它和同坐标 ERA5 再分析气温一对照，迁站当年读数骤降约 1℃（−0.89℃），此后几年差值才慢慢收窄；而且武汉的初霜晚段数据同样止步于 2012 年。既有气候学文献估算，1961—2015 年武汉站记录到的升温里，大约四分之三来自城市自身扩张。",
    {
      quote: "日子由太阳定，名字是照着两千年前黄河中下游的气候起的。太阳一分未差，走样的是大地上的冷暖。",
      by: "二十四节气两只时钟的错位",
    },

    { h: "这篇研究能说到哪一步", id: "limits" },
    "把结论收进它站得住的边界里：第一，十一个气象站只是一条穿过黄河中下游的采样带，不能代表整个黄河流域，更不能外推到全国——即便在同省之内，山谷与平原的初霜就能相差半月。第二，多数台站缺乏完整的历史迁站档案，我们也未剥离城市热岛效应，因此这里测到的“提前”与“推迟”，是全球背景变暖与站点周边城市化叠加后的总结果。",
    "第三，本文用日最低气温 ≤2℃ 推算初霜，并非气象观测员清晨在草叶上亲眼见霜；若改换阈值，惊蛰（5℃）与霜降的归类边界会随之挪动。不过对核心结论“立春解冻已赶在立春之前”，换用另一套平滑算法复算，日期相差不到两天，方向稳如磐石。",

    { h: "选站与年代", id: "stations" },
    "节气体系成型于黄河中下游，因此选站框定在北纬 34°—37.5°、东经 106°—119°、海拔 1000 米以下，纳入前后两段三十年缺测率均低于 20% 的全部站点，共十一个：惠民、介休、延安、济南、安阳、兖州、运城、郑州、徐州、卢氏、西安。西安在初轮筛选时遗漏、后按原规则补入，补入前后 1996—2025 年所有节气的判定结论未发生任何变化。全部逐日气温取自美国国家海洋和大气管理局（NOAA）的 GHCN-Daily 数据集；运城与徐州记录始于 1956 年。",
    "之所以拿 1951—1980 年作为历史参照，是因为古气候综述估计，秦汉时期中国东中部的冬半年气温只比这三十年高约 0.27℃，在现代仪器观测序列里它最接近节气定型年代的冷暖底色。当然，这只是一项基于既有综述的合理参照，并非对两千年前逐日气温的实测检验。",

    { h: "防着假的变暖", id: "warming" },
    "做长序列气象对比，最怕把“换数据口径”误当成“气候剧变”。逐站核查发现，十一个站全部换过数据来源：西安在 2009 年 1 月 1 日，其余十站在 2013 年 1 月 1 日。拿同地点 ERA5 再分析资料逐月比对，换源之后站点中位数凭空跳高了 0.25℃，超过预注册设定的 0.2℃ 警戒线，因此全部按逐站逐月差值进行了均一化订正。延安在换源当天反倒骤降 0.87℃——追查史料，它恰恰就在那一天搬到了更冷的新址。此外，西安 2006 年全年读数系统性偏低近 4℃，属明显坏数据，已予剔除；用同一异常筛查标准扫遍全部站点与年份，未再发现第二处。",
    "我们顺手做了一整套敏感性压力测试：不做来源订正、剔除延安/介休/卢氏三个有疑点的台站，或把晚段截止在换源前的 2012 年——解冻提前、惊蛰提前与立秋远早于入秋的方向全部纹丝不动（仅截至 2012 年时提前天数缩减两到三天）。立冬的结论相对脆弱：早段原本就在统计边界上说不准，剔除那三个站后早段便转成了“对得上”。",

    { h: "关于页首这只汉代式盘", id: "board" },
    `页首的盘仿的是汉代用于推步时日的式盘：圆板叠在方板上，天圆地方，拨转天盘即可对照节令方位。形制参照安徽阜阳双古堆汝阴侯墓出土的${a(MPI, "漆木六壬式盘")}——该墓封于公元前 165 年，方盘边长 13.5 厘米，圆盘直径不到 10 厘米。此处只借其形制与大致比例，铭文、纹饰与磨痕均为重绘，并非考古复原。`,
    `二十四节气的环列方位依${a(HUAINAN, "《淮南子·天文训》")}所记：斗柄指子为冬至，每过十五日移一格，周而复始。汉代原物将北斗直接绘在天盘之上，这里特意将其抬升为一只可独立旋转的小盘；天盘外缘的圆孔、漆槽里随气候游走的骨片与金片，则是为呈现本研究中“天盘不动、物候漂移”而增设的读数机关。`,
  ],
  notes: [],
};

const EN: Analysis = {
  title: "Do the solar terms still hold? Twelve names against 75 years of temperature",
  dek: "Hidden inside China’s twenty-four solar terms are two different clocks. One is astronomical—fixed by every 15 degrees the Earth travels along the ecliptic, unerringly accurate for two millennia. The other is written into the names themselves—thawing rivers, waking insects, descending frost—stamped from the climate of the Yellow River valley in Qin and Han times. Set against seventy-five years of daily thermometers, the sky clock has not budged, while the seasons on the ground have slipped half a term away.",
  date: "December 2026",
  minutes: 12,
  blocks: [
    { h: "Two clocks running out of step", id: "why" },
    "Every February and August, the same debate flares across Chinese social media: do the traditional solar terms still work? The argument goes in circles because it fuses two entirely different claims. If you ask about the calendar dates—whether the Sun reaches 315° of ecliptic longitude at Start of Spring or 135° at Start of Autumn—the answer is always yes. Orbital mechanics does not slow down for a warming planet.",
    "What drifts is the seasonal field guide baked into the names. Two thousand years ago, calendar makers along the middle and lower Yellow River sliced the solar year into twenty-four segments and named each after the most vivid cue in the fields: east winds melting ice at Start of Spring, dormant insects stirring at Awakening of Insects, leaves yellowing under first frost at Frost’s Descent. Those names endured across the North China Plain because, for centuries, they kept real time with the land.",
    "To measure how far the old weather labels have pulled away from the sky clock, we assembled seventy-five years of daily temperatures (1951–2025) from eleven weather stations across the middle and lower Yellow River—plus Wuhan on the Yangtze as a southern control—and set the first thirty years (1951–1980) beside the most recent thirty (1996–2025). Twelve of the twenty-four terms are left unjudged because they name purely astronomical points, crop phenology, or dew and snow requiring humidity or snowfall logs. Of the twelve names that speak directly of warmth and cold, only four still land squarely on schedule.",

    { h: "The thaw that Start of Spring speaks of now arrives before it", id: "thaw" },
    { quote: "On the day spring starts, the east wind melts the ice.", by: "Yi Zhou Shu, “Shixun”; translated for this study" },
    { quote: "Forty-six days from the winter solstice spring starts, and the warm breath thaws what was frozen.", by: "Huainanzi, “Tianwen”; translated for this study" },
    "Across northern China’s farming belt, a daily mean temperature crossing 0 °C is a physical hinge: river ice loosens, frozen topsoil softens by afternoon, and plows can bite again. Defining the thaw as that 0 °C crossing, the eleven-station median in 1951–1980 fell on 8 February (95% interval 3 to 13 February)—inside the fifteen-day window of Start of Spring, though sitting right on the 95% statistical boundary, leaving it formally undecided.",
    "By 1996–2025, the ambiguity had vanished. The regional median thaw jumped ten full days earlier to 29 January (95% interval 25 January to 2 February), firmly inside the preceding term, Greater Cold. Awakening of Insects followed in lockstep: the 5 °C threshold when overwintering insects stir shifted from 7 March in the early period to 25 February today.",
    { slot: "thaw" },
    "Read station by station, warming reshuffles the map unevenly. Cooler northern and upland stations—Huimin, Jiexiu, and Yan’an—used to thaw late in February and have now slid neatly <em>into</em> Start of Spring. Further south, in Zhengzhou, Xuzhou, and Xi’an, the thirty-year daily average curve no longer dips below zero at all: with no winter freeze left on average, there is nothing for the east wind to thaw.",

    { h: "Spring arrives ten days early; autumn lingers only four to six days late", id: "spring-and-autumn" },
    "Line up all twenty-four solar terms between the two thirty-year eras and the entire year has warmed, by 0.4 °C to 2.3 °C, with Rain Water warming most sharply. Yet the most striking pattern is not the warming itself—it is the asymmetry between the two shoulders of the year.",
    "Translated from degrees into calendar days, the warmth that once belonged to Rain Water now arrives roughly 12 days ahead of schedule (95% interval 7 to 17 days); Awakening of Insects comes 11 days early, Clear and Bright 10 days early, and Start of Spring 16 days early. By autumn, the shift slows to less than half that pace: White Dew’s coolness arrives 6 days late and Frost’s Descent only 4 days late, while warming during Lesser Heat, Start of Winter, and Greater Snow is too slight to rule out zero change.",
    { slot: "shift" },
    {
      side: "Why does East Asian spring outrun autumn under warming? Part of the answer lies in surface feedback: as the Siberian winter high weakens and snow or frozen ground clears earlier in late winter, darker exposed soil absorbs more sunlight, amplifying late-winter and early-spring heating. Autumn cooling, governed more tightly by large-scale monsoon retreat, yields far more slowly—and differing seasonal temperature slopes also turn the same degree of warming into unequal shifts in days.",
      title: "Why spring races ahead of autumn",
    },
    "The direction echoes published climatology. Using 1961–2010 station series across the same corridor, Qian and colleagues found solar terms from mid-February to early May advancing by 5 to 17 days, with 2 to 4 of those days attributable to urban growth. Because station sets, periods, and smoothing differ, the figures cannot be matched one for one—yet the lopsided spring-versus-autumn rhythm is unmistakable.",

    { h: "Start of Autumn is not when autumn begins—and was not seventy years ago", id: "start-of-autumn" },
    { quote: "On the day autumn starts, the cool wind arrives.", by: "Yi Zhou Shu, “Shixun”; translated for this study" },
    { quote: "Five days more, and the ponds are frozen to the core.", by: "Yi Zhou Shu, “Shixun”, on Greater Cold; translated for this study" },
    "Every early August, people step out into sweltering heat on Start of Autumn and blame climate change for breaking the old calendar. Yet the thermometer record shows Start of Autumn was never meteorological autumn even seventy years ago. Under China’s national standard—daily mean dropping below 22 °C—autumn began across the eleven stations on 8 September in 1951–1980, a full 32 days after Start of Autumn; in 1996–2025 it slipped four days further to 12 September, 36 days behind.",
    "The culprit is thermal inertia rather than broken tradition. Astronomically, the four “Starts” sit halfway between solstices and equinoxes, marking inflections in incoming sunlight. Land and air heat up and cool down roughly a month behind solar radiation, so early August catches northern China right at peak stored heat. The term whose name actually matches the break in heat has always been End of Heat (Chushu)—and even that now sits a few days early.",
    {
      contrast: {
        left: {
          tag: "Certainty at the peak",
          head: "Greater Heat: hottest in both eras",
          body: "In both 1951–1980 and 1996–2025, Greater Heat ranks first across the eleven stations, with Lesser Heat second—the midsummer thermal crest has scarcely budged.",
        },
        right: {
          tag: "An unsettled winter proverb",
          head: "Lesser vs. Greater Cold: half a degree apart",
          body: "Averaged over thirty years, Lesser Cold runs about 0.5 °C colder than Greater Cold at all eleven stations. Year by year, however, it won only 16 of 30 early winters and 18 of 30 recent ones—too close to call definitively.",
        },
      },
    },

    { h: "Whether Frost’s Descent brings frost depends on where you stand", id: "frost" },
    { quote: "On the day frost descends, the dholes lay out their prey. Five days more, and leaves yellow and fall.", by: "Yi Zhou Shu, “Shixun”; translated for this study" },
    "Judged solely by the eleven-station median, Frost’s Descent still passes inspection. Defining first frost as the first autumn night at or below 2 °C, the median moved from 27 October in 1951–1980 to 2 November in 1996–2025—both comfortably inside the term’s fifteen-day window.",
    "Zoom in to individual stations, however, and that calm median splits cleanly apart. Upland Jiexiu and Yan’an on the Loess Plateau already see frost before Frost’s Descent begins (around 10–16 October). Down on the plains, Zhengzhou’s first frost retreated from 5 to 15 November, Xuzhou’s from 3 to 16 November, and Xi’an’s to 17 November—all pushed past Frost’s Descent into Start of Winter.",
    { slot: "frost" },
    "This result rests on thinner ice than the spring findings. Daily minimums drop out heavily across Chinese GHCN-Daily stations after 2013, leaving most stations with only 17 to 21 usable years in the later window; Zhengzhou’s record stops in 2012, and Xi’an has just 12 years ending in 2008. Exclude three stations with site or quality doubts (Yan’an, Jiexiu, and Lushi) and the later regional median steps to 8 November—just outside Frost’s Descent.",

    { h: "Carried south to Wuhan, a Yellow River calendar runs out of tune", id: "wuhan" },
    "Born along the Yellow River, the twenty-four terms are nonetheless observed nationwide. Carry them south across the Qinling–Huaihe divide to Wuhan on the middle Yangtze—analysed strictly on its own and never pooled into the eleven-station verdict—and the friction of exporting a regional phenology calendar becomes vivid.",
    "Wuhan’s thirty-year daily mean stays above freezing in both eras, leaving Start of Spring nothing to thaw. Its first frost arrived on 21 November in the early period and 4 December more recently, trailing the Yellow River by a full month. One label, paradoxically, snapped <em>into</em> alignment: Start of Summer (22 °C onset) advanced from 20 May to 8 May, landing squarely inside the term’s fifteen days.",
    { slot: "move" },
    "Wuhan’s thermometer comes with a steep caveat. In 2010 the national station relocated from Wujiashan to Cihui Farm; set against ERA5 reanalysis at the same coordinates, readings plunged by nearly 1 °C (−0.89 °C) that very year before gradually converging again, and its later frost record likewise stops in 2012. Prior research estimates that roughly three-quarters of Wuhan’s 1961–2015 station warming reflects urban expansion.",
    {
      quote: "The Sun sets the dates; the names were coined from the climate of the Yellow River two thousand years ago. The Sun has not drifted by a minute; the seasons on the ground have.",
      by: "The divergence between the two clocks",
    },

    { h: "How far these findings reach", id: "limits" },
    "Keep the claims inside what eleven thermometers can carry. First, eleven stations form a transect across the middle and lower Yellow River—not the entire basin, still less all of China, where first frost can vary by two weeks within a single province. Second, complete station-move histories are unavailable for most sites and urban heat has not been stripped out; the shifts measured here capture global warming and local urbanization combined.",
    "Third, air temperature ≤2 °C is a proxy for first frost, not a human observer spotting rime on grass at dawn. Shifting the thresholds alters edge verdicts for Awakening of Insects and Frost’s Descent—yet recomputing the Start of Spring thaw with an alternative smoothing algorithm changes the date by less than two days, leaving the headline conclusion intact.",

    { h: "Stations and comparison eras", id: "stations" },
    "Because the solar terms arose along the middle and lower Yellow River, selection was bounded beforehand to 34–37.5° N, 106–119° E, below 1,000 m, taking every NOAA GHCN-Daily station with at least 80% daily coverage in both thirty-year windows: Huimin, Jiexiu, Yan’an, Jinan, Anyang, Yanzhou, Yuncheng, Zhengzhou, Xuzhou, Lushi, and Xi’an (eleven in all; Yuncheng and Xuzhou begin in 1956). Xi’an was missed in the first pull and added under the identical rule; not a single 1996–2025 verdict changed.",
    "We chose 1951–1980 as the historical benchmark because palaeoclimate syntheses estimate Qin–Han winter half-year temperatures in eastern and central China at only about 0.27 °C above that window—making it the closest instrumental proxy for the climate in which the names took shape. That link is a contextual inference, not a direct daily test of antiquity.",

    { h: "Guarding against false warming", id: "warming" },
    "In long thermometer series, a silent switch in data feed can masquerade as climate change. Auditing every station revealed a source changeover at all eleven sites—1 January 2009 in Xi’an and 1 January 2013 at the other ten. Benchmarked against ERA5 reanalysis, the median station jumped +0.25 °C right at the changeover, breaching our pre-registered 0.2 °C threshold, so every station was homogenized month by month. Yan’an actually dropped −0.87 °C on that day—matching a documented move to a colder site. Xi’an’s 2006 readings ran nearly 4 °C too low all year and were excluded as corrupt; screening every station-year found no second anomaly.",
    "Sensitivity checks—skipping homogenization, dropping the three questionable stations (Yan’an, Jiexiu, Lushi), or truncating the late window at 2012—leave the advance of Start of Spring, Awakening of Insects, and the lag of Start of Autumn completely unchanged in direction (truncating at 2012 trims the spring advance by two to three days). Start of Winter is softer: undecided in the full early sample, it holds in the early era once those three stations are removed.",

    { h: "About the Han diviner’s board", id: "board" },
    `The interactive board at the head of this page follows the Han-dynasty cosmograph (shipan): a circular heaven plate rotating atop a square earth plate to reckon seasons and directions. Its proportions echo ${a(MPI, "a lacquered liuren board")} unearthed from the 165 BC tomb of the Marquis of Ruyin at Shuanggudui, Fuyang (13.5 cm square base, heaven disc just under 10 cm across). Only the silhouette and spirit come from the artefact; every glyph, ornament, and wear mark is drawn anew rather than archaeologically reconstructed.`,
    `The ring of twenty-four solar terms follows ${a(HUAINAN, "the Huainanzi, “Tianwen”")}: the Big Dipper’s handle points due north (zi) at Winter Solstice and steps one notch every fifteen days around the year. While the ancient artefact paints the Dipper flat onto heaven, here it rises on an independent dial—and the recessed rim pits and drifting bone and gilt slips in the lacquer channel were invented for this study to visualize an unmoving sky clock beside drifting earth temperatures.`,
  ],
  notes: [],
};

export const solarTermsReport: Record<Lang, Analysis> = { zh: ZH, en: EN };

const layout = (lang: Lang): AnalysisLayout => {
  const zh = lang === "zh";
  return {
    intro: "why",
    leadSub: zh
      ? "对照 1951—1980 与 1996—2025 两段三十年逐日气温，用黄河中下游十一站与武汉站重检古历冷暖。"
      : "Testing ancient seasonal labels against 1951–1980 and 1996–2025 daily temperatures across eleven Yellow River stations and Wuhan.",
    patterns: [],
    setupPlacement: "back",
    setupKicker: zh ? "研究档案 · 预注册规则" : "Method · Pre-registered rule",
    setupTitle: zh ? "先定尺子，再下气温" : "Fixed rules before downloading temperatures",
    setup: zh
      ? [
          "分析规则在下载任何气象数据之前写定；后续因源数据变更与漏站作出的每一处修订，均连同日期与理由记录在案。",
          { h3: "1800 个节气日逐一核算" },
          "太阳沿黄道每走 15° 定为一个节气。我们按天文定义独立算出 1951—2025 年全部 1800 个交节时刻，再与香港天文台公布历表逐条核对：仅两日有差异，且都在午夜零点前后一分钟以内，遂从历表。每个节气自交节日算至下一节气前一日，约十五天。",
          { h3: "把古书里的冷暖翻译成可测量的阈值" },
          "判准以节气名与秦汉古籍本义为准：言“解冻”看日均温升过 0℃，言“惊蛰”看升过 5℃，言“霜降”看秋夜日最低温首次 ≤2℃，言“立冬”看首次 ≤0℃；立夏、立秋、处暑无直接物候温度可依，统一采用现行国家入夏/入秋标准的 22℃。观测中位数落在自身十五天内判“对得上”，偏出十五天以内判“差一点”，再远判“对不上”；重抽样 95% 区间跨过边界的诚实记为“说不准”。二分二至属纯天文，清明、谷雨、小满、芒种关乎草木农事，白露、寒露、小雪、大雪需湿度或降雪记录，共十二个不作判定。",
        ]
      : [
          "The test rules were written down before any temperature records were downloaded, and every later revision for source switches or station audits was logged with its date and reason.",
          { h3: "1,800 solar-term dates computed and checked" },
          "Each solar term starts when the Sun advances 15° along the ecliptic. All 1,800 dates across 1951–2025 were computed from orbital longitude and cross-checked one by one against Hong Kong Observatory tables: only two differed, both within one minute of midnight, and the published dates were adopted. Each term runs through the day before the next, about fifteen days.",
          { h3: "Turning ancient names into measurable thresholds" },
          "Criteria follow the names and classical glosses: thaw means daily mean rising past 0 °C, Awakening of Insects past 5 °C, Frost’s Descent the first autumn night ≤2 °C, Start of Winter ≤0 °C. Where no classical threshold exists (Start of Summer, Start of Autumn, End of Heat), China’s national 22 °C summer/autumn standard is used. Dates inside a term’s fifteen-day window hold; within fifteen days outside are close; further off miss; and where bootstrap 95% intervals straddle a boundary the verdict stays undecided. Solstices, equinoxes, crop-phenology terms, and dew/snow terms (twelve in all) are left unjudged.",
        ],
    findings: [
      {
        id: "thaw",
        h: zh ? "“东风解冻”早了十天，赶在立春之前" : "The thaw that Start of Spring speaks of now arrives before it",
        kicker: zh ? "失约的解冻" : "The early thaw",
      },
      {
        id: "spring-and-autumn",
        h: zh ? "春天提前十来天，秋天只推迟四到六天" : "Spring arrives ten days early; autumn lingers only four to six days late",
        kicker: zh ? "失衡的春秋" : "Lopsided seasons",
      },
      {
        id: "start-of-autumn",
        h: zh ? "立秋不是入秋，七十年前也不是" : "Start of Autumn is not when autumn begins—and was not seventy years ago",
        kicker: zh ? "滞后的体感" : "Thermal lag",
      },
      {
        id: "frost",
        h: zh ? "霜降见不见霜，取决于你站在哪一站" : "Whether Frost’s Descent brings frost depends on where you stand",
        kicker: zh ? "霜线南移" : "The frost line",
      },
      {
        id: "wuhan",
        h: zh ? "搬到武汉，一套黄河历法的水土不服" : "Carried south to Wuhan, a Yellow River calendar runs out of tune",
        kicker: zh ? "过江的历法" : "South of the river",
      },
    ],
    after: ["limits"],
    afterMeta: {
      limits: {
        kicker: zh ? "审慎边界" : "Caveats",
        h: zh ? "这篇研究能说到哪一步" : "How far these findings reach",
      },
    },
    appendix: ["stations", "warming", "board"],
    authors: [
      zh
        ? "选题与取舍：Dongxu Lee。资料查找、计算与初稿借助了 AI 助手，文中的判断由作者负责。"
        : "Topic and choices: Dongxu Lee. An AI assistant helped with the search for sources, the calculations and the first draft; the judgements are the author's own.",
    ],
  };
};
export const solarTermsLayout: Record<Lang, AnalysisLayout> = { zh: layout("zh"), en: layout("en") };
