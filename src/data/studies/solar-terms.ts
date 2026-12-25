/**
 * The solar terms study: what the names of the terms say about warmth and cold, set against daily
 * temperatures at eleven stations of the middle and lower Yellow River and at Wuhan, 1951-1980 and
 * 1996-2025. The rule was fixed before the temperatures were downloaded. Tables in
 * public/data/research/solar-terms/, described in solar-terms-download.ts. Verdicts are for the eleven
 * stations together; Wuhan is reported beside them and never counted in.
 */
import type { DotGroup, Study, Tone } from "../research";

const C = (zh: string, en: string, zhNames: string, enNames: string, n: number, tone: Tone): DotGroup => ({
  code: { zh, en }, label: { zh: zhNames, en: enNames }, n, tone,
});

export const solarTerms: Study = {
  slug: "solar-terms",
  field: "natural",
  topic: "urban",
  date: "2026-12-23",
  cover: { scene: "gv-rules", tone: "cactus" },
  pages: ["overview", "download"],
  title: { zh: "二十四节气还准吗：十二个名字与七十五年气温", en: "Do the solar terms still hold? Twelve names against 75 years of temperature" },
  dek: {
    zh: "节气的日子由太阳定，一直是准的；要查的是名字。在黄河中下游，立春说的解冻已经从 2 月 8 日提前到 1 月 29 日，赶在了立春前面。",
    en: "The Sun fixes the dates of the solar terms, and those hold. The names are another matter. Along the middle and lower Yellow River the thaw that Start of Spring speaks of has moved from 8 February to 29 January, ahead of the term itself.",
  },
  period: { zh: "1951—2025 年", en: "1951–2025" },
  hero: [
    { text: { zh: "“东风解冻”早了十天，赶在了立春前面。", en: "The thaw comes ten days sooner, ahead of Start of Spring." }, from: { zh: "发现 01 · 解冻", en: "Finding 01 · Thaw" } },
    { text: { zh: "雨水的气温提前十二天到，霜降的气温只晚来四天。", en: "Rain Water's warmth arrives twelve days early; the chill of Frost's Descent, only four days late." }, from: { zh: "发现 02 · 春与秋", en: "Finding 02 · Spring and autumn" } },
    { text: { zh: "立秋以后，还要再过一个多月才入秋。", en: "After Start of Autumn, autumn is still more than a month away." }, from: { zh: "发现 03 · 立秋", en: "Finding 03 · Start of Autumn" } },
    { text: { zh: "郑州的初霜，已经到了立冬以后。", en: "In Zhengzhou the first frost now waits until after Start of Winter." }, from: { zh: "发现 04 · 霜降", en: "Finding 04 · Frost's Descent" } },
    { text: { zh: "武汉的初霜，比黄河中下游晚大约一个月。", en: "Wuhan's first frost comes about a month after the Yellow River's." }, from: { zh: "发现 05 · 武汉", en: "Finding 05 · Wuhan" } },
  ],
  intro: {
    before: { zh: "这项研究用", en: "This study took daily temperatures since 1951 from" },
    count: "12",
    after: { zh: "个气象站 1951 年以来的逐日气温，核对节气名字里说的冷热。", en: "weather stations and checked what the names of the solar terms say about warmth and cold." },
    tail: { zh: "下面是查到的。", en: "Here is what it found." },
  },
  dots: {
    caption: {
      zh: "每个点是一个节气，按 1996—2025 年黄河中下游十一站的结果归堆。十二个名字没有说到冷热，或者缺少资料，不判。",
      en: "Each dot is one solar term, grouped by the result at the eleven Yellow River stations in 1996–2025. Twelve names say nothing of warmth or cold, or lack the data to test them, and are not judged.",
    },
    unit: "个",
    groups: [
      C("对得上", "Holds", "霜降、立冬、小寒、大暑", "Frost's Descent, Start of Winter, Lesser Cold, Greater Heat", 4, "olive"),
      C("差一点", "Within 15 days", "立春、惊蛰、处暑", "Start of Spring, Awakening of Insects, End of Heat", 3, "kraft"),
      C("对不上", "Further off", "雨水、立秋", "Rain Water, Start of Autumn", 2, "clay"),
      C("说不准", "Undecided", "立夏、小暑、大寒", "Start of Summer, Lesser Heat, Greater Cold", 3, "heather"),
      C("不判", "Not judged", "其余十二个", "The other twelve", 12, "gray"),
    ],
  },
  findings: [
    {
      id: "thaw",
      title: { zh: "立春说的解冻，已经赶在立春前面", en: "The thaw that Start of Spring speaks of now comes before it" },
      deck: [
        { quote: { zh: "立春之日，东风解冻。", en: "On the day spring starts, the east wind melts the ice." }, source: { zh: "《逸周书·时训解》", en: "Yi Zhou Shu, “Shixun”; translated for this study" } },
        { quote: { zh: "距日冬至四十六日而立春，阳气冻解。", en: "Forty-six days from the winter solstice spring starts, and the warm breath thaws what was frozen." }, source: { zh: "《淮南子·天文训》", en: "Huainanzi, “Tianwen”; translated for this study" } },
      ],
      body: [
        {
          zh: "把解冻算作日均温升过 0℃。1951—1980 年，十一站的中位数是 2 月 8 日（95% 区间为 2 月 3 日到 2 月 13 日），在立春的十五天里，只是把握刚好在 95% 上下，正卡在判定的线上。1996—2025 年是 1 月 29 日（1 月 25 日到 2 月 2 日），还在大寒里，这一条很稳。惊蛰也早了：日均温升过 5℃ 的日子，从 3 月 7 日移到 2 月 25 日。",
          en: "Take the thaw to be the day the daily mean rises past 0 °C. In 1951–1980 the median of the eleven stations was 8 February (95% interval 3 to 13 February), inside the fifteen days of Start of Spring, though with a confidence of just about 95%, right on the line for calling it. In 1996–2025 it was 29 January (25 January to 2 February), still in Greater Cold, and that is firm. Awakening of Insects has slipped too: the daily mean passes 5 °C on 25 February, where it used to be 7 March.",
        },
        {
          zh: "各站并不一样。惠民、介休、延安原先解冻晚，现在反而落进了立春；郑州、徐州和西安的三十年平均气温已经不到零下，没有冻可解。",
          en: "The stations differ. Huimin, Jiexiu and Yan'an used to thaw late and now fall within Start of Spring. In Zhengzhou, Xuzhou and Xi'an the thirty-year average no longer drops below zero, so there is nothing left to thaw.",
        },
      ],
    },
    {
      id: "spring-and-autumn",
      title: { zh: "春天提前十来天，秋天只推迟四到六天", en: "Spring comes about ten days sooner, autumn four to six days later" },
      deck: [],
      body: [
        {
          zh: "二十四个节气都变暖了，幅度从 0.4 到 2.3℃，雨水最多。换成日子：从前雨水那天的气温，现在提前约 12 天就到（95% 区间 7 到 17 天），惊蛰提前 11 天，清明 10 天；白露的气温晚来 6 天，霜降 4 天。小暑、立冬、大雪三个节气升温小，还不能排除没有变化。",
          en: "All twenty-four terms have warmed, by 0.4 to 2.3 °C, Rain Water the most. Put in days, the temperature that used to belong to Rain Water now arrives about 12 days sooner (95% interval 7 to 17), that of Awakening of Insects 11 and that of Clear and Bright 10. White Dew's comes 6 days later and that of Frost's Descent 4. For Lesser Heat, Start of Winter and Greater Snow the warming is small enough that no change cannot be ruled out.",
        },
        {
          zh: "这和前人的结果方向一致。钱诚等人算过 1961—2010 年的黄河中下游，2 月中到 5 月初的节气提前了 5 到 17 天，其中 2 到 4 天来自城市化。两边的站点、年份和算法不同，数字不能直接相比。",
          en: "Earlier work points the same way. For 1961–2010 Qian and colleagues found the terms from mid-February to early May coming 5 to 17 days sooner in this region, 2 to 4 of those days owed to urban growth. The stations, years and method are not the same, so the figures cannot be compared one for one.",
        },
      ],
    },
    {
      id: "start-of-autumn",
      title: { zh: "立秋不是入秋，七十年前也不是", en: "Start of Autumn is not when autumn starts, and was not seventy years ago" },
      deck: [
        { quote: { zh: "立秋之日，凉风至。", en: "On the day autumn starts, the cool wind arrives." }, source: { zh: "《逸周书·时训解》", en: "Yi Zhou Shu, “Shixun”; translated for this study" } },
        { quote: { zh: "又五日，水泽腹坚。", en: "Five days more, and the ponds are frozen to the core." }, source: { zh: "《逸周书·时训解》，说大寒", en: "Yi Zhou Shu, “Shixun”, on Greater Cold; translated for this study" } },
      ],
      body: [
        {
          zh: "今天的国家标准以日均温降到 22℃ 以下为入秋。1951—1980 年，这一天是 9 月 8 日，比立秋晚 32 天；1996—2025 年是 9 月 12 日，晚 36 天。说暑气到头的处暑更近一些，现在也早了几天。",
          en: "China's national standard starts autumn when the daily mean falls below 22 °C. In 1951–1980 that was 8 September, 32 days after Start of Autumn; in 1996–2025 it was 12 September, 36 days after. End of Heat, whose name says the heat is over, comes closer but is now a few days early as well.",
        },
        {
          zh: "大暑在两段时期都是最热的一个。大寒未必最冷：十一站的小寒都比大寒低一点，平均约半度。可是逐年去看，小寒更冷的在早段三十年里有 16 年，晚段有 18 年，差别还不足以下定论。",
          en: "Greater Heat was the hottest term in both periods. Greater Cold may not be the coldest: at all eleven stations Lesser Cold runs a little lower, by about half a degree on average. Year by year, though, it was the colder of the two in only 16 of the first thirty years and 18 of the last, which is not enough to settle it.",
        },
      ],
    },
    {
      id: "frost",
      title: { zh: "霜降见不见霜，要看在哪里", en: "Whether Frost's Descent brings frost depends on where you are" },
      deck: [
        { quote: { zh: "霜降之日，豺乃祭兽。又五日，草木黄落。", en: "On the day frost descends, the dholes lay out their prey. Five days more, and leaves yellow and fall." }, source: { zh: "《逸周书·时训解》", en: "Yi Zhou Shu, “Shixun”; translated for this study" } },
      ],
      body: [
        {
          zh: "把秋天日最低气温第一次降到 2℃ 当作初霜。十一站的中位数早段是 10 月 27 日，晚段是 11 月 2 日，都在霜降的十五天里。分开看却差得远：介休和延安没到霜降就见霜；郑州从 11 月 5 日推到 11 月 15 日，徐州从 11 月 3 日推到 11 月 16 日，都到了立冬以后。",
          en: "Take the first frost to be the first autumn night at or below 2 °C. The median of the eleven stations was 27 October in the early period and 2 November in the later one, both inside the fifteen days of Frost's Descent. One by one they are far apart. Jiexiu and Yan'an have frost before the term begins. In Zhengzhou it has moved from 5 to 15 November and in Xuzhou from 3 to 16 November, both past Start of Winter.",
        },
        {
          zh: "这一条比前面几条弱。2013 年以后最低气温缺得多，晚段多数站只有 17 到 21 年可用，郑州实际只到 2012 年，西安只到 2008 年、共 12 年。去掉三个有疑点的站，晚段的中位数会变成 11 月 8 日，正好出了霜降。",
          en: "This finding is weaker than the ones above. Many daily minimums are missing after 2013, so most stations have only 17 to 21 usable years in the later period; Zhengzhou's stop at 2012, and Xi'an has 12, none after 2008. Without three doubtful stations the later median becomes 8 November, just outside the term.",
        },
      ],
    },
    {
      id: "wuhan",
      title: { zh: "搬到武汉，有的名字落空，有的合上了", en: "Carried to Wuhan, some names fall flat and one fits" },
      deck: [],
      body: [
        {
          zh: "武汉单独算，不计入前面的十一站。这里的三十年平均气温，前后两段都不到零下，立春无冻可解。初霜早段在 11 月 21 日，晚段在 12 月 4 日，比黄河中下游晚大约一个月。立夏却合上了：日均温升过 22℃ 的日子从 5 月 20 日提前到 5 月 8 日，现在稳稳落在立夏里。",
          en: "Wuhan, on the Yangtze, is worked out on its own and not counted among the eleven. Its thirty-year average stays above zero in both periods, so Start of Spring has nothing to thaw. The first frost came on 21 November in the early period and 4 December in the later one, about a month behind the Yellow River. Start of Summer does fit: the daily mean now passes 22 °C on 8 May, not 20 May, well inside the term.",
        },
        {
          zh: "武汉的数要打折扣看。气象站 2010 年从吴家山迁到慈惠农场，与再分析资料一比，当年就低了约 1℃；初霜的晚段也只到 2012 年。另有研究估计，1961—2015 年武汉站的升温约有四分之三来自城市。",
          en: "Wuhan's figures need a discount. The station moved from Wujiashan to Cihui Farm in 2010, and against reanalysis data it read about 1 °C lower from that year; its later frost record also stops at 2012. Another study puts about three-quarters of the station's warming in 1961–2015 down to the city.",
        },
      ],
    },
  ],
  method: {
    lead: { zh: "先写好规则，再下载气温。后来的改动都记了日期和原因。", en: "The rule was written before any temperatures were downloaded, and later changes were logged with their date and reason." },
    steps: [
      {
        title: { zh: "节气的日子自己算", en: "The dates are computed" },
        body: [{
          zh: "太阳在黄道上每走 15° 是一个节气，按这个定义算出 1951—2025 年的 1800 个日子，再与香港天文台公布的历表逐个核对。只有两个不同，都离零点不到一分钟，改用公布的日子。一个节气算到下一个节气的前一天，约十五天。",
          en: "A term begins each time the Sun has moved 15° along the ecliptic. The 1,800 dates for 1951–2025 were computed from that definition and checked one by one against the tables published by the Hong Kong Observatory. Two differed, both within a minute of midnight, and the published dates were used. A term runs until the day before the next one, about fifteen days.",
        }],
      },
      {
        title: { zh: "把名字换成量得出的事", en: "Names turned into things that can be measured" },
        body: [{
          zh: "以名字和古书的本义为主，说解冻就看 0℃，说霜就看夜里的最低气温；立夏没有这样的说法，用国家标准的 22℃。日子落在自己的十五天里算对得上，偏出十五天以内算差一点，再远算对不上；重抽样里结果不够稳的，算说不准。二分二至讲的是太阳，清明、谷雨、小满、芒种要看草木和庄稼，白露、寒露、小雪、大雪要有湿度或降雪记录，都不判。",
          en: "The name itself and the old texts come first: a thaw means 0 °C, a frost means the night's lowest reading. Start of Summer has no such wording, so the national standard's 22 °C is used. A date inside the term's own fifteen days holds; up to fifteen days outside is close; beyond that it is off; and where resampling does not give a steady answer it is undecided. The solstices and equinoxes speak of the Sun; Clear and Bright, Grain Rain, Grain Full and Grain in Ear need records of plants and crops; White Dew, Cold Dew and the two Snows need humidity or snowfall. None of these is judged.",
        }],
      },
      {
        title: { zh: "选站和选年份", en: "Stations and years" },
        body: [
          {
            zh: "节气多半起于黄河中下游，所以在北纬 34 到 37.5 度、东经 106 到 119 度、海拔 1000 米以下，取两段时期记录都够八成的站，共十一个：惠民、介休、延安、济南、安阳、兖州、运城、郑州、徐州、卢氏、西安。西安是初选时漏掉、后来补上的，补上前后，1996—2025 年的判定没有变。数据来自美国国家海洋和大气管理局的 GHCN-Daily。运城和徐州从 1956 年起才有。",
            en: "The terms most likely arose along the middle and lower Yellow River. Between 34 and 37.5° N and 106 and 119° E, below 1,000 m, every station with at least 80% of days in both periods was taken, eleven in all: Huimin, Jiexiu, Yan'an, Jinan, Anyang, Yanzhou, Yuncheng, Zhengzhou, Xuzhou, Lushi and Xi'an. Xi'an was missed at first and added later; none of the results for 1996–2025 changed when it was. The data are from NOAA's GHCN-Daily. Yuncheng and Xuzhou begin only in 1956.",
          },
          {
            zh: "拿 1951—1980 年作比，是因为它大概更接近节气定型的年代：有综述估计，秦汉时东中部的冬半年只比这三十年高 0.27℃。这是推想，没有另作检验。",
            en: "The years 1951–1980 serve as the comparison because they are probably nearer to the age when the terms took shape: one review puts the winter half-year of Qin and Han times in eastern and central China only 0.27 °C above that period. This is an inference and was not tested here.",
          },
        ],
      },
      {
        title: { zh: "防着假的变暖", en: "Guarding against false warming" },
        body: [
          {
            zh: "十一站的数据都换过来源，西安在 2009 年 1 月 1 日，其余在 2013 年 1 月 1 日。用 ERA5 再分析资料一比，换来源以后中位数高了 0.25℃，超过事先定的 0.2℃，于是逐站逐月订正。延安低了 0.87℃，查下来，它正是那一天迁到了更冷的新址。西安 2006 年整年低了将近 4℃，是坏数据，没有用；用同一条标准查过所有的站和年份，没有第二处。",
            en: "The data for all eleven stations changed source, Xi'an's on 1 January 2009 and the others' on 1 January 2013. Set against the ERA5 reanalysis, the median station reads 0.25 °C higher afterwards, above the 0.2 °C limit fixed beforehand, so each station was corrected month by month. Yan'an dropped by 0.87 °C, and it turned out to have moved to a colder site on that very day. Xi'an's readings for 2006 run nearly 4 °C too low all year; they are faulty and were left out. The same test found no other such year at any station.",
          },
          {
            zh: "解冻、惊蛰和立秋的结果，不订正、去掉三个有疑点的站（延安、介休、卢氏）、晚段只算到 2012 年，方向都不变；只算到 2012 年时，提前的天数少两三天。立冬的结果弱一些：早段本来就说不准，去掉那三个站，早段也对得上。",
            en: "The results for the thaw, Awakening of Insects and Start of Autumn keep their direction without the correction, without three doubtful stations (Yan'an, Jiexiu and Lushi), and with the later period cut at 2012, though in the last case the advance is two or three days shorter. Start of Winter is less secure: its early result was undecided to begin with, and without those three stations it held then as well.",
          },
        ],
      },
    ],
  },
  caveat: {
    zh: "十一个站不能代表整个黄河流域，更不能代表全国。多数站的迁站记录没有查到，城市的影响也没有扣除，所以升温里有一部分是城市自己的热。初霜用气温代替，不是地面上真的看见了霜。阈值换一换，惊蛰和霜降的结果会变；立春的解冻换一套算法，相差不到两天。",
    en: "Eleven stations do not stand for the whole Yellow River basin, still less for China. Most of their moves could not be traced and the effect of urban growth was not removed, so part of the warming is the cities' own heat. First frost is inferred from air temperature; nobody saw it on the ground. With other thresholds the results for Awakening of Insects and Frost's Descent change; with a second method the date of the thaw differs by less than two days.",
  },
  avail: { line: { zh: "24 个节气的温度、12 个名字的判定和历年初霜日，都可以下载", en: "Temperatures for the 24 terms, the results for 12 names and the first-frost dates can be downloaded" } },
  closing: {
    statement: { zh: "日子由太阳定，名字是照着当年的气候起的。太阳没有变。", en: "The Sun sets the dates; the names were given by the climate of their day. The Sun has not changed." },
    links: [],
  },
};
