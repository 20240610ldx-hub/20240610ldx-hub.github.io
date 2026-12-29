/**
 * The granary study: where China's grain output and its people balance on a carrying pole marked
 * in latitude, 1949–2026, how the two points came apart, and what is on the bill. The numbers are in
 * grain-moves-north-data.json (written by a script, not by hand) and in
 * public/data/research/grain-moves-north/; the yearly table the pole can be drawn from is
 * grain-moves-north-pole.json. The balance point is an average, not a place where grain grows, and
 * a surplus worked out per head is not a shipment. Nothing is drawn on an administrative map.
 */
import type { DotGroup, Study, Tone } from "../research";
import D from "./grain-moves-north-data.json";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });
/** one dot is 5 million tonnes */
const dots = (y: "1980" | "2026") => D.tons[y].map((t) => Math.round(t / 500));
const [north80, south80] = dots("1980");
const [north26, south26] = dots("2026");
const cap = D.grain3.cap, km = D.shift.cap[1];
const [area, mix, yields] = D.decomp.cap.parts.map((p) => p[3]);
const f2 = (x: number) => x.toFixed(2);

export const grainMovesNorth: Study = {
  slug: "grain-moves-north",
  field: "social",
  topic: "rural",
  date: "2026-12-29",
  cover: { scene: "sh-adoption", tone: "peach" },
  pages: ["overview", "download"],
  crowd: "folk",
  title: { zh: "粮仓往北搬：四十五年，三百多公里", en: "The granary moves north: 45 years, more than 300 kilometres" },
  dek: {
    zh: "把各省的粮食挂上一根刻着纬度的扁担，平衡点从河南南部移到了河南北部。人没有跟着走，还往南偏了一点。同一段时间里，水、土和种粮的人各有一本账。",
    en: "Hang each province’s grain on a carrying pole marked in latitude, and the balance point has moved from the south of Henan to its north. People did not follow; they drifted slightly south. Over the same years water, soil and the people who farm have each run up an account of their own.",
  },
  period: { zh: "1949—2026 年", en: "1949–2026" },
  hero: [
    {
      text: { zh: `粮食的平衡点头三十年几乎没动，后四十五年往北走了约 ${km} 公里。`, en: `Grain’s balance point hardly moved for thirty years, then went about ${km} km north in forty-five.` },
      from: { zh: "发现 01 · 平衡点", en: "Finding 01 · Balance" },
    },
    {
      text: { zh: "1980 年，粮食和人几乎在同一个纬度上平衡。到 2025 年，两点相隔约 395 公里。", en: "In 1980 grain and people balanced at almost the same latitude. By 2025 the two points were about 395 km apart." },
      from: { zh: "发现 02 · 人", en: "Finding 02 · People" },
    },
    {
      text: { zh: "北移的一半以上来自种粮面积，单产只占两成多。", en: "More than half of the shift comes from where grain is sown; yields account for under a quarter." },
      from: { zh: "发现 03 · 地", en: "Finding 03 · Land" },
    },
    {
      text: { zh: "南方从净调出变成净调入，是在 1978 年。那时北方也在等粮。", en: "The south turned from sender to receiver in 1978, when the north was waiting for grain as well." },
      from: { zh: "发现 05 · 调运", en: "Finding 05 · Transfers" },
    },
    {
      text: { zh: "2024 年，三种粮食平均每亩净亏 76 元。", en: "In 2024 the three main grains lost 76 yuan a mu on average." },
      from: { zh: "发现 06 · 账", en: "Finding 06 · The bill" },
    },
  ],
  intro: {
    before: { zh: "这项研究整理了", en: "This study put together" },
    count: D.province_years.toLocaleString("en-US"),
    after: {
      zh: "条分省粮食产量，一省一年算一条，从 1949 年到 2026 年。每年把它们挂上同一根扁担，看肩膀放在哪个纬度才挑得平，再换成人口挑一遍。",
      en: "yearly figures for provincial grain output, from 1949 to 2026, and hung them on one carrying pole, year by year, to find the latitude at which it balances. Population was put on the same pole.",
    },
    tail: { zh: "下面是扁担上读得出来的，和读不出来的。", en: "Here is what the pole shows, and what it cannot." },
  },
  dots: {
    caption: {
      zh: "每个点是 500 万吨粮食。北方指秦岭—淮河一线以北的 15 个省区市，江苏和安徽算在南方。",
      en: "Each dot is 5 million tonnes of grain. The north is the 15 provinces above the Qinling–Huai line; Jiangsu and Anhui are counted in the south.",
    },
    unit: "个",
    key: [
      { tone: "kraft", label: { zh: "北方", en: "North" } },
      { tone: "olive", label: { zh: "南方", en: "South" } },
    ],
    groups: [
      C("1980 年 · 北方", "1980 · North", north80, "kraft"),
      C("1980 年 · 南方", "1980 · South", south80, "olive"),
      C("2026 年 · 北方", "2026 · North", north26, "kraft"),
      C("2026 年 · 南方", "2026 · South", south26, "olive"),
    ],
  },
  findings: [
    {
      id: "balance",
      more: "balance",
      title: { zh: "平衡点停了三十年，然后往北走了三百多公里", en: "The balance point stood still for thirty years, then moved more than 300 km north" },
      deck: [
        {
          quote: {
            zh: `三年平均的平衡点：1949—1951 年北纬 ${f2(cap["1949"][0])} 度，1979—1981 年 ${f2(cap["1979"][0])} 度，2024—2026 年 ${f2(cap["2024"][0])} 度。`,
            en: `Balance point, three-year means: ${f2(cap["1949"][0])}°N in 1949–51, ${f2(cap["1979"][0])}°N in 1979–81, ${f2(cap["2024"][0])}°N in 2024–26.`,
          },
          source: { zh: "本研究计算，以省会代表各省", en: "This study’s calculation, each province placed at its capital" },
        },
        {
          quote: { zh: "2026 年全国粮食总产量 72235 万吨。", en: "National grain output in 2026 was 722.35 million tonnes." },
          source: { zh: "官方 · 国家统计局公告，2026 年 12 月 11 日", en: "Official · National Bureau of Statistics, 11 December 2026" },
        },
        {
          quote: {
            zh: "同样用省会作代表点，粮食生产重心 1978 年在北纬 33 度附近，2022 年在 36 度附近。",
            en: "Also placing provinces at their capitals, the centre of grain output was near 33°N in 1978 and near 36°N in 2022.",
          },
          source: { zh: "论文 · 据关付新、吴云天，《经济地理》，2025 年", en: "Paper · after Guan and Wu, Economic Geography (China), 2025" },
        },
      ],
      body: [
        {
          zh: `从 1979—1981 年到 2024—2026 年，平衡点北移 ${f2(D.shift.cap[0])} 度，约 ${km} 公里，从河南确山附近到了浚县附近。换一种算法，用各省的几何中心代替省会，是 ${f2(D.shift.cen[0])} 度，约 ${D.shift.cen[1]} 公里。两种算法相差约 21 公里，方向一致。`,
          en: `From 1979–81 to 2024–26 the point moved ${f2(D.shift.cap[0])}° north, about ${km} km, from near Queshan to near Xunxian, both in Henan. With each province placed at its geometric centre instead of its capital, the shift is ${f2(D.shift.cen[0])}°, about ${D.shift.cen[1]} km. The two methods differ by about 21 km and agree on direction.`,
        },
        {
          zh: "走得最快的是 2003 年到 2013 年，十年 1.6 度。2015 年以后慢了下来，十一年只走了 0.28 度。北方产量第一次超过南方是在 2005 年，2026 年占 60.5%。",
          en: "It moved fastest between 2003 and 2013, 1.6° in ten years. Since 2015 it has slowed, to 0.28° in eleven. The north first out-produced the south in 2005, and grew 60.5% of the grain in 2026.",
        },
      ],
    },
    {
      id: "people",
      more: "people",
      title: { zh: "人没有跟着粮食走，还往南偏了一点", en: "People did not follow the grain; they drifted slightly south" },
      deck: [
        {
          quote: {
            zh: `人口的平衡点：1990 年北纬 ${f2(D.pop.pop_census["1990"][0])} 度，2020 年 ${f2(D.pop.pop_census["2020"][0])} 度，南移约 48 公里。`,
            en: `Population’s balance point: ${f2(D.pop.pop_census["1990"][0])}°N in 1990, ${f2(D.pop.pop_census["2020"][0])}°N in 2020, about 48 km south.`,
          },
          source: { zh: "本研究计算，四次人口普查", en: "This study’s calculation from four censuses" },
        },
        {
          quote: {
            zh: `粮食与人口两个平衡点的纬度差：1980 年 ${f2(D.gap["1980"][0])} 度，2025 年 ${f2(D.gap["2025"][0])} 度。`,
            en: `Difference in latitude between the two balance points: ${f2(D.gap["1980"][0])}° in 1980, ${f2(D.gap["2025"][0])}° in 2025.`,
          },
          source: { zh: "本研究计算；1980 年用年末总人口，2025 年用常住人口", en: "This study’s calculation; year-end population for 1980, residents for 2025" },
        },
        {
          quote: {
            zh: "2025 年人均粮食产量：黑龙江 2733 千克，广东 103 千克，全国 510 千克。",
            en: "Grain grown per resident in 2025: Heilongjiang 2,733 kg, Guangdong 103 kg, the country 510 kg.",
          },
          source: { zh: "本研究计算，据国家统计局产量与常住人口", en: "This study’s calculation from official output and resident population" },
        },
      ],
      body: [
        {
          zh: "1980 年，两个点只差 0.05 度，几乎重合。那时浙江、江苏、湖南的人均产量都高于全国平均。到 2025 年，两点相隔 3.56 度，约 395 公里。其中大部分是粮食走出来的，人口只往反方向挪了一小段。",
          en: "In 1980 the two points were 0.05° apart, close to the same spot. Zhejiang, Jiangsu and Hunan then all grew more per head than the national average. By 2025 the points were 3.56° apart, about 395 km. Most of that is grain moving; people shifted only a little, the other way.",
        },
        {
          zh: "人口南移约四分之三来自广东和海南。广东在全国人口里的占比，从 1990 年的 5.6% 升到 2020 年的 8.9%；东北三省合计从 8.8% 降到 7.0%。",
          en: "About three-quarters of the southward drift comes from Guangdong and Hainan. Guangdong’s share of the population rose from 5.6% in 1990 to 8.9% in 2020, while that of the three northeastern provinces fell from 8.8% to 7.0%.",
        },
      ],
    },
    {
      id: "land",
      more: "land",
      title: { zh: "一半以上的北移来自种粮的地，不是单产", en: "More than half the shift is land, not yield" },
      deck: [
        {
          quote: {
            zh: `把 ${f2(D.decomp.cap.total)} 度的北移拆开：种粮面积占 ${area}，作物结构占 ${mix}，单产占 ${yields}。`,
            en: `The ${f2(D.decomp.cap.total)}° shift taken apart: area ${area}, crop mix ${mix}, yield ${yields}.`,
          },
          source: { zh: "本研究计算，1979—1981 年到 2023—2025 年", en: "This study’s calculation, 1979–81 to 2023–25" },
        },
        {
          quote: {
            zh: "种粮面积：北方从 5810 万公顷增加到 7010 万公顷，南方从 5920 万公顷减少到 4910 万公顷。",
            en: "Land sown to grain: the north rose from 58.1 to 70.1 million hectares, the south fell from 59.2 to 49.1 million.",
          },
          source: { zh: "本研究汇总，国家统计局与美国农业部转录数", en: "This study’s totals from official figures and a USDA transcription of them" },
        },
        {
          quote: {
            zh: "每公顷产量：北方从 2.25 吨提高到 6.05 吨，南方从 3.29 吨提高到 5.74 吨。",
            en: "Yield per hectare: the north rose from 2.25 to 6.05 tonnes, the south from 3.29 to 5.74.",
          },
          source: { zh: "本研究汇总，同上", en: "This study’s totals, as above" },
        },
      ],
      body: [
        {
          zh: "全国种粮的地前后差不多，都在 1.2 亿公顷上下，换了位置。浙江从 338 万公顷减到 104 万公顷，广东和海南从 533 万减到 251 万，黑龙江从 733 万增加到 1475 万。",
          en: "The country sows about as much land to grain as it did, close to 120 million hectares; the land is in different places. Zhejiang went from 3.38 to 1.04 million hectares, Guangdong with Hainan from 5.33 to 2.51, and Heilongjiang from 7.33 to 14.75.",
        },
        {
          zh: "推动平衡点最多的是黑龙江，0.82 度；第二是广东和海南，0.37 度，靠的是自己变轻。去掉黑龙江再算，北移还有 2.18 度。这是账目上的拆分，说明变化出在哪里，不说明为什么会变。",
          en: "Heilongjiang moved the balance point most, by 0.82°. Second came Guangdong with Hainan, 0.37°, by getting lighter. Leave Heilongjiang out and the shift is still 2.18°. This is bookkeeping: it shows where the change happened, not why.",
        },
      ],
    },
    {
      id: "crops",
      more: "crops",
      title: { zh: "水稻和玉米往北走，小麦留在原地", en: "Rice and maize went north; wheat stayed where it was" },
      deck: [
        {
          quote: {
            zh: `各自的平衡点，1979—1981 年到 2023—2025 年：稻谷从 ${f2(D.crops.rice[0])} 度到 ${f2(D.crops.rice[2])} 度，玉米从 ${f2(D.crops.corn[0])} 度到 ${f2(D.crops.corn[2])} 度，小麦从 ${f2(D.crops.wheat[0])} 度到 ${f2(D.crops.wheat[2])} 度。`,
            en: `Each crop’s own balance point, 1979–81 to 2023–25: rice ${f2(D.crops.rice[0])}° to ${f2(D.crops.rice[2])}°, maize ${f2(D.crops.corn[0])}° to ${f2(D.crops.corn[2])}°, wheat ${f2(D.crops.wheat[0])}° to ${f2(D.crops.wheat[2])}°.`,
          },
          source: { zh: "本研究计算", en: "This study’s calculation" },
        },
        {
          quote: {
            zh: "黑龙江稻谷：1980 年 21 万公顷、79.5 万吨，2025 年 335 万公顷、2514 万吨。",
            en: "Rice in Heilongjiang: 0.21 million hectares and 0.8 million tonnes in 1980, 3.35 million hectares and 25.1 million tonnes in 2025.",
          },
          source: { zh: "官方 · 国家统计局分省年度数据", en: "Official · National Bureau of Statistics, annual data by province" },
        },
        {
          quote: {
            zh: "全国早稻面积：1980 年 1111 万公顷，2026 年 474 万公顷。",
            en: "Early rice across the country: 11.11 million hectares in 1980, 4.74 million in 2026.",
          },
          source: { zh: "美国农业部公报 844 号，表 40；国家统计局公告，2026 年", en: "USDA Statistical Bulletin 844, Table 40; National Bureau of Statistics, 2026" },
        },
      ],
      body: [
        {
          zh: "1980 年北方的稻谷占全国 6.9%，2025 年占 21.5%。南方少的主要是一年两熟的稻：早稻面积少了一多半。",
          en: "The north grew 6.9% of the country’s rice in 1980 and 21.5% in 2025. What the south lost was mostly double-cropped rice: the area of early rice has more than halved.",
        },
        {
          zh: "玉米从 6260 万吨增加到 30123 万吨，北方占八成多。小麦的平衡点没有动，只是更集中了：河北、山东、河南、安徽、江苏五省的份额从 53% 升到 80%。",
          en: "Maize went from 62.6 to 301.2 million tonnes, more than four-fifths of it in the north. Wheat’s balance point did not move, but the crop drew together: Hebei, Shandong, Henan, Anhui and Jiangsu went from 53% of it to 80%.",
        },
      ],
    },
    {
      id: "flow",
      more: "flow",
      title: { zh: "南方转为净调入是在 1978 年，那时北方也缺粮", en: "The south began taking grain in 1978, when the north was short too" },
      deck: [
        {
          quote: {
            zh: "成化八年始定四百万石，自后以为常。北粮七十五万五千六百石，南粮三百二十四万四千四百石。",
            en: "In 1472 the grain sent to the capital was fixed at four million shi a year: 755,600 from the north, 3,244,400 from the south.",
          },
          source: { zh: "史料 · 《明史》卷七十九", en: "Archive · History of the Ming, chapter 79 (our paraphrase)" },
        },
        {
          quote: {
            zh: "国家计划调拨：南方 16 省 1953—1977 年每年净调出，1957 年 426 万吨；1978—1988 年每年净调入，1988 年 681 万吨。",
            en: "Planned state transfers: the 16 southern provinces sent grain out on balance every year from 1953 to 1977 (4.3 million tonnes in 1957) and took it in every year from 1978 to 1988 (6.8 million in 1988).",
          },
          source: { zh: "本研究汇总，据《中国粮食数据集》表 3-7；部分省份当年空缺", en: "This study’s totals from China Grain Data Assembly, Table 3-7; some provinces are blank in some years" },
        },
        {
          quote: {
            zh: "2003 年，16 个省区净调出 5032.52 万吨；2023 年，7 个省区净调出 12862.37 万吨。",
            en: "In 2003, 16 provinces had a net outflow, 50.3 million tonnes in all; in 2023, seven did, with 128.6 million.",
          },
          source: { zh: "报道 · 钟钰，经济日报，2024 年 11 月 16 日；按产量减消费量估算", en: "Press · Zhong Yu, Economic Daily, 16 November 2024; output less estimated consumption" },
        },
      ],
      body: [
        {
          zh: "1978 年不能算“北粮南运”的开头。1978—1988 年，除 1985 年外，北方自己每年也是净调入。两边加起来还缺的，只能靠进口或库存补。北方产量超过南方，是 2005 年的事。",
          en: "1978 was not the start of northern grain feeding the south. In every year from 1978 to 1988 but 1985 the north was a net receiver as well; what both lacked could only come from imports or stocks. The north did not out-produce the south until 2005.",
        },
        {
          zh: "1988 年以后，没有查到公开的分省调运数。常见的数字是用产量减去估算的消费量得来的。本研究只做了一道更简单的算术：假如人人分到一样多，2025 年北方多出约 1.45 亿吨。这是余缺，不是运量。",
          en: "No public figures for transfers between provinces were found after 1988. The numbers usually quoted are output less estimated consumption. This study did simpler arithmetic: if everyone had an equal share, the north would have been about 145 million tonnes over in 2025. That is a surplus on paper, not a shipment.",
        },
      ],
    },
    {
      id: "bill",
      more: "bill",
      title: { zh: "同一段时间里，水、土和种粮的人各有一本账", en: "Over the same years, water, soil and farmers each ran up an account" },
      deck: [
        {
          quote: {
            zh: "三江平原的建三江，1997—2021 年地下水位下降 10.30 米，下降的速度在变慢。",
            en: "At Jiansanjiang on the Sanjiang Plain, groundwater fell 10.30 m between 1997 and 2021, and the fall is slowing.",
          },
          source: { zh: "论文 · 据崔虎群等，《水文地质工程地质》，2023 年", en: "Paper · after Cui et al., Hydrogeology & Engineering Geology, 2023" },
        },
        {
          quote: {
            zh: "近 60 年来，东北黑土耕作层的有机质含量下降三分之一，部分地区下降一半。",
            en: "Over some sixty years, organic matter in the northeast’s plough layer fell by a third, and by half in places.",
          },
          source: { zh: "官方 · 据《东北黑土地保护规划纲要（2017—2030 年）》", en: "Official · after the outline plan for black soil, 2017–2030" },
        },
        {
          quote: {
            zh: "2021 年人均财政收入：主产区 6341.48 元，主销区 16397.89 元。",
            en: "Government revenue per head in 2021: 6,341 yuan in the main grain-growing provinces, 16,398 in the main grain-buying ones.",
          },
          source: { zh: "论文 · 魏后凯、贾小玲，2024 年", en: "Paper · Wei and Jia, 2024" },
        },
      ],
      body: [
        {
          zh: "水的账不是一路变坏。华北治理区 2022 年与 2018 年相比，浅层地下水平均回升 2.25 米，深层回升 6.72 米，官方说调水和丰水年都有帮助。压力更明显的变化在东北：东北三省和内蒙古的灌溉面积，从 1980 年的 327 万公顷增加到 2025 年的 1507 万公顷。",
          en: "The water account does not only get worse. In the treated parts of North China, shallow groundwater rose 2.25 m on average between 2018 and 2022 and deep groundwater 6.72 m; officials credit transferred water and wet years as well. The larger change is in the northeast, where irrigated land in three provinces and Inner Mongolia went from 3.27 million hectares in 1980 to 15.07 million in 2025.",
        },
        {
          zh: "种粮的收益起伏很大。稻谷、小麦、玉米平均每亩净利润，2011 年 251 元，2019 年亏 31 元，2021 年 117 元，2024 年亏 76 元。这里的成本算进了自家的人工和地。这些变化和北移同时发生，资料说不清谁引起了谁。",
          en: "Returns swing widely. Net profit on rice, wheat and maize averaged 251 yuan a mu in 2011, a loss of 31 in 2019, a profit of 117 in 2021 and a loss of 76 in 2024, counting the family’s own labour and land as costs. All this happened while grain moved north; the material does not show which caused which.",
        },
      ],
    },
  ],
  method: {
    lead: {
      zh: "规则先写下，再算重心。主算法和替代算法一起报告，看到结果以后加做的都注明。",
      en: "The rule was written before any centre was worked out. The main method and its alternative are reported together, and whatever was added after seeing the results is marked.",
    },
    steps: [
      {
        title: { zh: "一根刻着纬度的扁担", en: "A pole marked in latitude" },
        body: [
          {
            zh: "每个省在省会的纬度上挂一只袋子，袋子的重量是当年的粮食产量。肩膀放在哪里才挑得平，哪里就是产量加权的平均纬度。人口照同样的办法算。替代算法把袋子挪到各省的几何中心。首尾比较用三年平均，免得一年的天气左右结果。",
            en: "Each province hangs a bag at the latitude of its capital, as heavy as that year’s grain. The point at which the pole stays level is the output-weighted mean latitude. Population is handled the same way. The alternative hangs each bag at the province’s geometric centre. Ends are compared as three-year means, so that one year’s weather does not decide them.",
          },
        ],
      },
      {
        title: { zh: "三个会造出假北移的地方", en: "Three things that could fake a move north" },
        body: [
          {
            zh: "第一，内蒙古东部 1970 年代曾划归东北三省，1966—1977 年四省区改用按现行区划整理的数。第二，第三次农业普查以后修订过 2007—2017 年的产量，这里用的是修订后的数。第三，重庆、海南单列以前并在四川、广东里，代表点取固定的加权位置，不让它在单列那年跳一下。",
            en: "First, eastern Inner Mongolia was attached to the northeastern provinces in the 1970s, so figures on present-day borders are used for those four in 1966–77. Second, output for 2007–2017 was revised after the third agricultural census, and the revised figures are used. Third, before Chongqing and Hainan were reported apart they sit inside Sichuan and Guangdong at a fixed weighted point, so nothing jumps in the year they split.",
          },
        ],
      },
      {
        title: { zh: "把位移拆成面积、结构和单产", en: "Splitting the shift into area, crop mix and yield" },
        body: [
          {
            zh: "一省的产量等于种粮面积、各作物所占比例和各作物单产相乘再相加。把三样依次从旧值换成新值，共有六种次序，取平均。次序不同，面积的份额在 1.55 到 1.70 度之间，三项的排名不变。只算稻谷、小麦、玉米时，面积占 67%。",
            en: "A province’s output is its grain area, times the share of each crop, times that crop’s yield, added up. The three are changed from old to new in each of the six possible orders, and the results averaged. Depending on the order, area accounts for 1.55° to 1.70°, and it stays the largest. For rice, wheat and maize alone, area’s share is 67%.",
          },
        ],
      },
      {
        title: { zh: "没有找到的，和没有采用的", en: "What was not found, and what was not used" },
        body: [
          {
            zh: "1988 年以后的分省调运量没有公开来源。《自然-食品》2026 年的一篇论文只读到摘要和学校的新闻稿。流传很广的“黑土变薄四十厘米”不在规划纲要里，这里没有用。",
            en: "There is no public source for transfers between provinces after 1988. A 2026 paper in Nature Food was read only as an abstract and a university news item. The widely repeated claim that black soil has thinned by 40 cm is not in the outline plan, and is not used.",
          },
        ],
      },
    ],
  },
  caveat: {
    zh: "平衡点是一个平均数，不是粮食长得最多的地方，也不说明粮食运到了哪里。面积、收益、非农就业和用水同时在变，这里只写它们一起变，不写谁引起了谁。",
    en: "The balance point is an average. It is not where most grain grows, and it says nothing about where grain is shipped. Area, returns, off-farm work and water use all changed at once; this study reports that they changed together, not which caused which.",
  },
  avail: { line: { zh: "八张整理好的表可以下载", en: "Eight tidy tables can be downloaded" } },
  closing: {
    statement: {
      zh: "粮食往北走了三百多公里，人往南偏了几十公里。中间这一段，每年都得有人种，有人运。",
      en: "Grain has gone more than 300 km north and people a few dozen south. Every year somebody has to farm that gap, and somebody has to carry the grain across it.",
    },
    links: [
      { label: { zh: "2026 年粮食产量公告", en: "The 2026 output figures (in Chinese)" }, href: "https://www.stats.gov.cn/xxgk/sjfb/zxfb2020/202612/t20261211_1966059.html" },
      { label: { zh: "国家数据网", en: "National Data (in Chinese)" }, href: "https://data.stats.gov.cn" },
      { label: { zh: "《中国粮食数据集》", en: "China Grain Data Assembly" }, href: "https://warp.ndl.go.jp/web/20161105001912/web.iss.u-tokyo.ac.jp/kyoten/research/ISS_China_Series_No.16.pdf" },
      { label: { zh: "三江平原地下水论文", en: "The Sanjiang groundwater paper (in Chinese)" }, href: "https://doi.org/10.16030/j.cnki.issn.1000-3665.202306022" },
    ],
  },
};
