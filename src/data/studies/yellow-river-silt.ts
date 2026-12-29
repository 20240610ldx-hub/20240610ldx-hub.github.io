/**
 * The Yellow River silt study: how much less sediment passes Tongguan than in the mid-twentieth
 * century, where the missing part went, and whether the clearer water can last. Load, concentration,
 * erosion and deposition are kept apart; stations are never joined into one line; shares from
 * different papers are set side by side with their baselines and never averaged. The numbers are in
 * yellow-river-silt-data.json (written by scripts, not by hand) and public/data/research/yellow-river-silt/.
 */
import type { DotGroup, Study, Tone } from "../research";
import DATA from "./yellow-river-silt-data.json";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });
/** years at Tongguan whose mean concentration was in [lo, hi) kg/m³ */
const n = (lo: number, hi: number) => DATA.years.filter((r) => Number(r[3]) >= lo && Number(r[3]) < hi).length;

export const yellowRiverSilt: Study = {
  slug: "yellow-river-silt",
  field: "natural",
  topic: "geography",
  date: "2026-12-29",
  cover: { scene: "gv-rules", tone: "peach" },
  pages: ["overview", "analysis", "download"],
  title: { zh: "黄河还黄吗", en: "Is the Yellow River still yellow?" },
  dek: {
    zh: "在潼关装一米深的黄河水，静置到沙沉底。二十世纪五六十年代，筒底平均积 27 毫米；最近十年，4.4 毫米。少掉的沙大多没有离开山坡，可 2025 年 7 月有一天，筒底又能积到 216 毫米。",
    en: "Fill a glass cylinder with a metre of Yellow River water at Tongguan and let it settle. In the 1950s and 60s it left 27 mm of silt on average; in the last ten years, 4.4 mm. Most of the missing silt never left the hillsides. Yet on one day in July 2025 the cylinder would have held 216 mm.",
  },
  period: { zh: "1919—2025 年", en: "1919–2025" },
  hero: [
    {
      text: { zh: "一米深的水，从前沉下 27 毫米沙，现在 4.4 毫米。", en: "A metre of water used to drop 27 mm of silt. Now it drops 4.4." },
      from: { zh: "发现 01 · 少了多少", en: "Finding 01 · How much less" },
    },
    {
      text: { zh: "2010 年代的雨比五六十年代略多，沙只有九分之一。", en: "The 2010s had slightly more rain than the 1950s and 60s, and a ninth of the silt." },
      from: { zh: "发现 02 · 雨", en: "Finding 02 · Rain" },
    },
    {
      text: { zh: "每少过去十吨沙，约有九吨是根本没有冲下来的。", en: "Of every ten tonnes that no longer pass, about nine were never washed off the land." },
      from: { zh: "发现 03 · 沙去了哪里", en: "Finding 03 · Where it went" },
    },
    {
      text: { zh: "2025 年 7 月 28 日，潼关每立方米水里有 291 公斤沙。", en: "On 28 July 2025 every cubic metre at Tongguan carried 291 kg of silt." },
      from: { zh: "发现 04 · 几天的老样子", en: "Finding 04 · A few old days" },
    },
    {
      text: { zh: "大中型淤地坝，近一半已经拦不住沙。", en: "Nearly half of the larger check dams can no longer hold silt back." },
      from: { zh: "发现 05 · 能不能维持", en: "Finding 05 · Can it last" },
    },
  ],
  intro: {
    before: { zh: "这项研究排出了潼关站", en: "This study lines up" },
    count: "70",
    after: {
      zh: "年的逐年水沙记录，再把几篇归因论文并排放在一起，看黄河的沙少了多少，又少在哪里。",
      en: "years of water and sediment records at Tongguan, then sets the papers that explain the change side by side, to see how much silt has gone and where.",
    },
    tail: { zh: "从一只一米高的玻璃筒看起。", en: "Start with a glass cylinder one metre tall." },
  },
  dots: {
    caption: {
      zh: "每个点是潼关的一年，按全年平均每立方米水里有多少公斤沙来分。最浑的一组里没有 1998 年以后的年份，最清的一组里没有 2008 年以前的年份。",
      en: "Each dot is one year at Tongguan, sorted by the kilograms of silt in an average cubic metre of water. No year after 1998 is in the muddiest group, and none before 2008 in the clearest.",
    },
    unit: "年",
    key: [
      { tone: "clay", label: { zh: "30 公斤以上", en: "30 kg or more" } },
      { tone: "kraft", label: { zh: "15—30 公斤", en: "15 to 30 kg" } },
      { tone: "heather", label: { zh: "7.5—15 公斤", en: "7.5 to 15 kg" } },
      { tone: "sky", label: { zh: "不到 7.5 公斤", en: "under 7.5 kg" } },
    ],
    groups: [
      C("30 公斤以上", "30 kg or more", n(30, 999), "clay"),
      C("15—30 公斤", "15 to 30 kg", n(15, 30), "kraft"),
      C("7.5—15 公斤", "7.5 to 15 kg", n(7.5, 15), "heather"),
      C("不到 7.5 公斤", "Under 7.5 kg", n(0, 7.5), "sky"),
    ],
  },
  findings: [
    {
      id: "how-much-less",
      title: { zh: "沙少了八成五到九成一", en: "Between 85% and 91% of the silt is gone" },
      deck: [
        {
          quote: {
            zh: "潼关站年输沙量，1956—1969 年平均 16.16 亿吨，2016—2025 年平均 1.93 亿吨。",
            en: "Tongguan passed 1,616 million tonnes a year on average in 1956–1969, and 193 million in 2016–2025.",
          },
          source: { zh: "官方与公开数据 · 本研究求平均", en: "Official and open data · averaged by this study" },
        },
        {
          quote: {
            zh: "潼关下游的老站陕县，1919—1959 年平均约 16 亿吨。",
            en: "At Shanxian, the older station downstream, the average for 1919–1959 was about 1,600 million tonnes.",
          },
          source: { zh: "论文 · 刘晓燕等，《人民黄河》，2026 年", en: "Paper · Liu Xiaoyan et al., Yellow River, 2026" },
        },
        {
          quote: {
            zh: "每立方米水里的沙，从 36.7 公斤降到 5.9 公斤。",
            en: "The silt in each cubic metre of water went from 36.7 kg to 5.9 kg.",
          },
          source: { zh: "本研究计算：年输沙量除以年径流量", en: "This study: yearly load divided by yearly runoff" },
        },
      ],
      body: [
        {
          zh: "换一个起点，或者换一段“现在”，结果都落在 85% 到 91% 之间。起点用过三个：陕县 1919—1959 年、潼关 1956—1959 年、潼关 1956—1969 年；“现在”用过两个：2001—2020 年和 2016—2025 年。",
          en: "Whichever starting point and whichever “now” are used, the fall is between 85% and 91%. Three starting points were tried (Shanxian 1919–1959, Tongguan 1956–1959 and Tongguan 1956–1969) and two versions of now (2001–2020 and 2016–2025).",
        },
        {
          zh: "装一瓶 500 毫升的水，从前平均有 18 克沙，沉下去约有七张银行卡叠起来那么厚；现在 3 克，一张卡。水也少了四分之一，但减少的沙里，水量变化只占一成多，其余都因为水变清了。这是一笔账，不是原因：水少，也可能是因为草木多了、引水多了。",
          en: "A 500 ml bottle used to hold 18 g of silt on average, which settles about as thick as seven stacked bank cards. Now it holds 3 g, one card. There is also a quarter less water, but that accounts for only about a seventh of the fall; the rest is because the water is clearer. This is bookkeeping, not a cause: there may be less water because there are more plants, or because more is drawn off.",
        },
      ],
    },
    {
      id: "rain",
      title: { zh: "雨没有变少，沙少了", en: "The rain did not shrink. The silt did" },
      deck: [
        {
          quote: {
            zh: "潼关以上年降水：1956—1969 年平均 483 毫米，2010—2019 年 506 毫米。同期年输沙量从 16.16 亿吨降到 1.77 亿吨。",
            en: "Rain above Tongguan averaged 483 mm a year in 1956–1969 and 506 mm in 2010–2019. The yearly load went from 1,616 to 177 million tonnes.",
          },
          source: { zh: "公开数据 · 本研究对照，看到数据以后加做", en: "Open data · this study’s comparison, added after seeing the data" },
        },
        {
          quote: {
            zh: "按 2010—2025 年的雨和 1970 年代以前的地面推算，潼关每年应有 17.7 亿吨沙。",
            en: "With the rain of 2010–2025 falling on the land as it was before the 1970s, Tongguan would pass an estimated 1,770 million tonnes a year.",
          },
          source: { zh: "论文 · 刘晓燕等，2026 年（推算）", en: "Paper · Liu Xiaoyan et al., 2026 (an estimate)" },
        },
        {
          quote: {
            zh: "1997—2006 年与 1960 年代相比，减少的沙里降雨占 50.3%。",
            en: "Comparing 1997–2006 with the 1960s, rainfall explains 50.3% of the fall.",
          },
          source: { zh: "姚文艺等，2011 年；转引自张建等，2023 年", en: "Yao Wenyi et al., 2011, as quoted by Zhang Jian et al., 2023" },
        },
      ],
      body: [
        {
          zh: "2023 年和 1969 年，潼关流过的水几乎一样多，都是 270 亿立方米左右。1969 年带着 12.1 亿吨沙，2023 年不到 1 亿吨。最近十年里有八年能在五六十年代找到水量相近的年份，沙只有那时的 6% 到 57%，居中的一对是 18%。",
          en: "Almost the same amount of water passed Tongguan in 2023 as in 1969, about 27 billion cubic metres. In 1969 it carried 1,210 million tonnes of silt; in 2023, fewer than 100 million. Eight of the last ten years can be matched with years of similar flow in the 1950s and 60s. They carried between 6% and 57% as much silt, with the middle pair at 18%.",
        },
        {
          zh: "雨占多少，取决于拿哪几年来比。九十年代到 2006 年偏旱，论文算出雨占一半；把时段延到 2000—2015 年或 2000—2021 年，约占两成；2010 年以后雨偏多，这一份就没有了，甚至是反过来的。几个数都对，说的是不同的年份。",
          en: "Rain’s share depends on which years are compared. The 1990s to 2006 were dry, and one paper gives rain half. Over 2000–2015 or 2000–2021 it is about a fifth. Since 2010 there has been more rain than usual, and its share is nothing, or less than nothing. These figures do not contradict one another; they describe different years.",
        },
      ],
    },
    {
      id: "where-it-went",
      title: { zh: "少掉的沙，约九成没有离开山坡和沟", en: "About nine-tenths of the missing silt never left the slopes and gullies" },
      deck: [
        {
          quote: {
            zh: "五个入黄控制站以上，每年冲下来的沙从 17.60 亿吨（1919—1959 年）减到 4.66 亿吨（2010—2019 年）。",
            en: "Above five stations that gauge the silt on its way to Tongguan, the amount washed off the land fell from 1,760 million tonnes a year (1919–1959) to 466 million (2010–2019).",
          },
          source: { zh: "论文 · 刘晓燕等，2021 年，表 3", en: "Paper · Liu Xiaoyan et al., 2021, Table 3" },
        },
        {
          quote: {
            zh: "2010—2019 年地面变化减下来的沙里，林草占 50.1%，梯田 34.1%，淤地坝 8.8%，水库 7%。",
            en: "Of the silt saved by changes to the land in 2010–2019, plants account for 50.1%, terraces 34.1%, check dams 8.8% and reservoirs 7%.",
          },
          source: { zh: "刘晓燕等；转引自李小平等综述，2026 年", en: "Liu Xiaoyan et al., as quoted in a 2026 review by Li Xiaoping et al." },
        },
        {
          quote: {
            zh: "2000—2015 年，工程和水土保持减下来的沙里，坡面措施占 45.2%，淤地坝 35.0%，水库 19.8%。",
            en: "Of the silt saved by engineering and conservation in 2000–2015, slope measures account for 45.2%, check dams 35.0% and reservoirs 19.8%.",
          },
          source: { zh: "论文 · 张建等，《人民黄河》，2023 年", en: "Paper · Zhang Jian et al., Yellow River, 2023" },
        },
      ],
      body: [
        {
          zh: "五站每年少过去 14.26 亿吨。其中 12.94 亿吨是坡面和沟道没有再产出来的，约占九成；坝、水库和引水比从前每年多留下 2.22 亿吨；宁夏到内蒙古的河道从淤变冲，反而添了 0.89 亿吨。前两项加起来超过十成，第三项把它抵回来。",
          en: "These stations pass 1,426 million tonnes a year less than they did. Of that, 1,294 million, about nine-tenths, is no longer produced on slopes and in gullies. Dams, reservoirs and irrigation keep back 222 million more than they used to. The channel through Ningxia and Inner Mongolia, once silting and now scouring, adds 89 million back.",
        },
        {
          zh: "没有冲下来，靠的是草木、梯田，也有雨的强弱。草木占多少，几篇论文说得接近，在五成到五成七之间；淤地坝的差别就大了，从不到一成到三成半。各家的基准年、范围和算法都不同，所以这里并排列出，不取平均。",
          en: "What keeps it on the land is plants and terraces, and also how hard the rain falls. The papers roughly agree on plants, at 50% to 57%. On check dams they do not: from under a tenth to over a third. Their base years, areas and methods all differ, so they are set side by side here and not averaged.",
        },
      ],
    },
    {
      id: "old-days",
      title: { zh: "一年里还有几天，它是老样子", en: "For a few days a year it is the old river" },
      deck: [
        {
          quote: {
            zh: "2025 年 7 月 28 日，潼关站最大含沙量 291 公斤每立方米。",
            en: "On 28 July 2025 the concentration at Tongguan peaked at 291 kg/m³.",
          },
          source: { zh: "官方 · 《黄河泥沙公报 2025》，表 1", en: "Official · Yellow River Sediment Bulletin 2025, Table 1" },
        },
        {
          quote: {
            zh: "同一场洪水里，北洛河交口河站到过 1070 公斤每立方米。",
            en: "In the same flood the Beiluo, a tributary, reached 1,070 kg/m³ at Jiaokou.",
          },
          source: { zh: "官方 · 《中国河流泥沙公报 2025》，第 38—40 页", en: "Official · River Sediment Bulletin of China 2025, pp. 38–40" },
        },
        {
          quote: {
            zh: "无定河三场相似的暴雨，1964、1994、2017 年，各冲下 0.84、0.80、0.78 亿吨沙。",
            en: "Three similar storms on the Wuding River, in 1964, 1994 and 2017, brought down 84, 80 and 78 million tonnes.",
          },
          source: { zh: "论文 · 张建等，2023 年，表 3", en: "Paper · Zhang Jian et al., 2023, Table 3" },
        },
      ],
      body: [
        {
          zh: "那一刻从潼关舀一米深的水，能沉下约 216 毫米沙，是近十年平均的约五十倍。年平均把这样的日子抹平了：2025 年全年输沙 2.58 亿吨，在 2000 年以来只排第九。",
          en: "A metre of water taken at that moment would have dropped about 216 mm of silt, some fifty times the average of the last ten years. Yearly means smooth such days away: the whole of 2025 brought 258 million tonnes, only the ninth highest since 2000.",
        },
        {
          zh: "年与年之间也不稳。最近十年，最多的 2018 年是 3.73 亿吨，最少的 2023 年是 0.95 亿吨，差将近四倍。三场暴雨的对比说明，草和梯田管得住平常的雨，遇上很大的雨就弱得多。",
          en: "Years differ too. In the last ten, 2018 brought the most at 373 million tonnes and 2023 the least at 95 million, almost a fourfold gap. The three storms suggest that plants and terraces cope with ordinary rain and do much less against the heaviest.",
        },
      ],
    },
    {
      id: "can-it-last",
      title: { zh: "能维持一阵，但要一直养着", en: "It can last a while, if it is looked after" },
      deck: [
        {
          quote: {
            zh: "到 2019 年，近一半的大、中型淤地坝已经失去拦沙能力。",
            en: "By 2019 nearly half of the large and medium check dams could no longer trap silt.",
          },
          source: { zh: "论文 · 刘晓燕等，2021 年", en: "Paper · Liu Xiaoyan et al., 2021" },
        },
        {
          quote: {
            zh: "黄土高原的植被恢复，正在接近水资源能承受的上限。",
            en: "Revegetation on the Loess Plateau is approaching the limit its water can sustain.",
          },
          source: { zh: "论文 · Feng 等，2016 年（只读到摘要）", en: "Paper · Feng et al., 2016 (abstract only)" },
        },
        {
          quote: {
            zh: "2022—2025 年，马莲河上游同样的雨冲下的沙，又回到 1996 年以前的水平。",
            en: "In 2022–2025 the upper Malian River gave as much silt for the same rain as it did before 1996.",
          },
          source: { zh: "论文 · 刘晓燕等，2026 年", en: "Paper · Liu Xiaoyan et al., 2026" },
        },
      ],
      body: [
        {
          zh: "坝和水库会淤满。照现在的速度，到 2070 年前后，潼关以上现有的坝库每年只能再留下约 0.4 亿吨，比现在少八成多。如果草木和梯田保持 2010 年代的样子，也不再建新坝，每年进黄河的沙会回到约 4.55 亿吨：比现在多，仍远少于从前。",
          en: "Dams and reservoirs fill up. At the present rate those above Tongguan will hold back only about 40 million tonnes a year by around 2070, over 80% less than now. If plants and terraces stay as they were in the 2010s and no dams are added, about 455 million tonnes a year will enter the river: more than now, and still far less than before.",
        },
        {
          zh: "剩下的主要靠草木。马莲河和北洛河上游，近几年梯田和淤地坝都在增加，沙却反弹了，论文作者认为主要因为 7 月的植被变稀。各家预测今后几十年潼关每年的沙，大多在 1.4 亿到 5 亿吨之间；给大工程定设计沙量的人，建议按 8 亿吨留余地。",
          en: "What remains depends mostly on plants. In the upper Malian and Beiluo, terraces and check dams have increased in recent years and yet the silt has come back, mainly, the authors think, because July plant cover has thinned. Most forecasts for Tongguan over the coming decades lie between 140 and 500 million tonnes a year; engineers setting the load for large works advise allowing for 800 million.",
        },
      ],
    },
    {
      id: "downstream",
      title: { zh: "水清了，下游在往下切，河口在等沙", en: "Clearer water cuts the bed downstream and leaves the delta short" },
      deck: [
        {
          quote: {
            zh: "下游河道 2008—2017 年平均每年冲走 0.90 亿立方米，2018—2025 年平均 0.26 亿立方米。",
            en: "The lower channel lost 90 million m³ of its bed a year in 2008–2017 and 26 million a year in 2018–2025.",
          },
          source: { zh: "官方 · 历年公报；本研究逐年相加", en: "Official · yearly bulletins, added up by this study" },
        },
        {
          quote: {
            zh: "小浪底水库 1997—2025 年淤积 36.54 亿立方米。",
            en: "Xiaolangdi Reservoir took in 3.654 billion m³ of silt between 1997 and 2025.",
          },
          source: { zh: "官方 · 《中国河流泥沙公报 2025》，表 2-9", en: "Official · River Sediment Bulletin of China 2025, Table 2-9" },
        },
        {
          quote: {
            zh: "河口要不进不退，每年约需 2.6 亿吨沙。",
            en: "For the delta to hold its ground it needs about 260 million tonnes a year.",
          },
          source: { zh: "论文 · 胡春宏等，《水科学进展》，2023 年", en: "Paper · Hu Chunhong et al., Advances in Water Science, 2023" },
        },
      ],
      body: [
        {
          zh: "几十年来一直淤高的下游河床，从小浪底水库开始拦沙和调水冲沙以后转为下切。这股劲头在变弱：2019 年和 2022 年，河道又各淤了一年。小浪底留给泥沙的库容，按公报和水利部网站的数字算，已经用掉约 48%。",
          en: "The bed of the lower river rose for decades, then began to cut down once Xiaolangdi Reservoir started trapping silt and releasing flushing flows. That is weakening: in 2019 and again in 2022 the channel silted up. Worked from the bulletin and the ministry’s website, about 48% of the space Xiaolangdi keeps for silt has been used.",
        },
        {
          zh: "最靠近海的利津站，2016—2025 年平均每年过沙 1.71 亿吨，只有 2018 到 2020 三年到过 2.6 亿吨。不过河口需要多少沙，论文之间差得很大，从 0.6 亿到 2.6 亿吨都有；三角洲是不是在后退，这里不下判断。",
          en: "Lijin, the last station before the sea, passed 171 million tonnes a year on average in 2016–2025 and reached 260 million only in 2018, 2019 and 2020. Papers disagree widely on what the delta needs, from 60 to 260 million tonnes, so this study does not say whether it is retreating.",
        },
      ],
    },
  ],
  method: {
    lead: {
      zh: "先写规则，再看逐年数和归因论文；后来改动的地方都留了记录。输沙量、含沙量、侵蚀量和淤积量分开写，不同测站不连成一条线。",
      en: "The rules were written before the yearly figures and the papers on causes were opened, and every later change was logged. Load, concentration, erosion and deposition are kept apart, and no two stations are joined into one line.",
    },
    steps: [
      {
        title: { zh: "主站用潼关", en: "Tongguan is the main station" },
        body: [
          {
            zh: "潼关收住了黄土高原绝大部分来沙，又在三门峡和小浪底两座大水库的上游。2003—2025 年的数读自水利部公报，更早的取自一份公开数据集。两者重叠的年份，输沙量最多差 1.9%。",
            en: "Tongguan receives nearly all the silt of the Loess Plateau and lies upstream of two big reservoirs, Sanmenxia and Xiaolangdi. Figures for 2003–2025 were read from the ministry’s bulletins and earlier ones from an open dataset. Where the two overlap, the loads differ by 1.9% at most.",
          },
        ],
      },
      {
        title: { zh: "玻璃筒怎样换算", en: "How the cylinder is worked out" },
        body: [
          {
            zh: "全年输沙量除以全年径流量，得到平均每立方米水里的沙；再按沉实以后每立方米 1350 公斤折成厚度。换成 1200 或 1500 公斤，27 毫米会变成 31 或 24 毫米，4.4 毫米会变成 4.9 或 4.0 毫米。刚沉下来的泥更松，会更厚。",
            en: "The year’s load divided by the year’s runoff gives the silt in an average cubic metre, which is turned into a thickness at 1,350 kg per cubic metre of settled silt. At 1,200 or 1,500 kg, 27 mm becomes 31 or 24, and 4.4 becomes 4.9 or 4.0. Freshly settled mud is looser and would stand higher.",
          },
        ],
      },
      {
        title: { zh: "原因只并列，不平均", en: "Causes are set side by side, not averaged" },
        body: [
          {
            zh: "每篇归因论文都记下范围、基准期、变化期、方法和阅读深度。范围不同的不放在同一根轴上比大小；论文没有拆开的因子，不替它拆。",
            en: "For each paper the area, base period, later period, method and depth of reading were noted. Papers on different areas are not ranked on one axis, and factors a paper leaves together are not split for it.",
          },
        ],
      },
      {
        title: { zh: "没有弄清的", en: "What is not settled" },
        body: [
          {
            zh: "1952—1955 年的潼关数，不同版本的公报倒推出来不一致，所以逐年表从 1956 年开始。《自然·地球科学》2016 年那篇常被引用的归因论文，只读到摘要和别人的转述，而两处转述的工程份额不同，一处 64%，一处 54%。",
            en: "Editions of the bulletin imply different values for Tongguan in 1952–1955, so the yearly table begins in 1956. The much-cited 2016 paper on causes in Nature Geoscience was read only as an abstract and through others, who quote its share for engineering differently: 64% in one place and 54% in another.",
          },
        ],
      },
    ],
  },
  caveat: {
    zh: "这里没有自己做归因模型。草木、梯田、坝和雨各占多少，都来自别人的论文，换一个基准年就会变；本研究算的是账，不是因果。",
    en: "No attribution model was built here. The shares given to plants, terraces, dams and rain come from other people’s papers and shift with the base year. What this study worked out is an account, not a cause.",
  },
  avail: { line: { zh: "十张整理好的表可以下载", en: "Ten tidy tables can be downloaded" } },
  closing: {
    statement: {
      zh: "平常的日子，黄河清了很多。下大雨的那几天，它还是黄河。",
      en: "On ordinary days the Yellow River runs much clearer. On the few days of heavy rain, it is still the Yellow River.",
    },
    links: [
      { label: { zh: "《中国河流泥沙公报 2025》", en: "River Sediment Bulletin of China 2025 (in Chinese)" }, href: "http://www.mwr.gov.cn/sj/tjgb/zghlnsgb/202605/P020260617521354481273.pdf" },
      { label: { zh: "《黄河泥沙公报 2025》", en: "Yellow River Sediment Bulletin 2025 (in Chinese)" }, href: "http://yrcc.gov.cn/gzfw/nsgb/202606/P020260605424735029659.pdf" },
      { label: { zh: "1934—2025 年入黄泥沙变化", en: "Liu et al., 2026 (in Chinese)" }, href: "https://doi.org/10.3969/j.issn.1000-1379.2026.05.001" },
      { label: { zh: "河龙区间归因论文", en: "Gao et al., 2019 (in Chinese)" }, href: "https://doi.org/10.11821/dlxb201909004" },
    ],
  },
};
