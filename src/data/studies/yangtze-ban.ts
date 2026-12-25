/**
 * The Yangtze fishing-ban study: what has come back in the first five years of the ten-year ban, and
 * how much of it can be put down to the ban. Three kinds of source are kept apart throughout:
 * official bulletins, peer-reviewed papers, and this study's own re-analysis of the open sampling
 * data. The numbers are in yangtze-ban-data.json (written by a script, not by hand) and in
 * public/data/research/yangtze-ban/. There is no stretch of the river without a ban to compare with,
 * so nothing here says "because of the ban". Nothing is drawn on an administrative map.
 */
import type { DotGroup, Study, Tone } from "../research";
import DATA from "./yangtze-ban-data.json";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });
/** sampling sites whose own median catch rose, and fell, from 2018–2020 to 2021–2023 */
const [midUp, midDown] = DATA.sites.Middle;
const [lowUp, lowDown] = DATA.sites.Lower;

export const yangtzeBan: Study = {
  slug: "yangtze-ban",
  field: "natural",
  topic: "urban", // the author's choice for now: no field covers rivers and wildlife yet
  date: "2026-12-23",
  cover: { scene: "gv-rules", tone: "cactus" },
  pages: ["overview", "download"],
  title: { zh: "禁渔过半：长江的鱼回来了多少", en: "Half-way through the ban: how much of the Yangtze’s fish is back" },
  dek: {
    zh: "干流的鱼重了不少，尾数没怎么变。多了几倍，要看怎么比：全部采样算下来是 3.5 倍；只看没换过网的江段，头一年约 1.8 倍。",
    en: "Catches in the main river are much heavier, though not more numerous. How much heavier depends on the comparison: 3.5 times over all samples, about 1.8 times in the first year where the net stayed the same.",
  },
  period: { zh: "2015—2025 年", en: "2015–2025" },
  hero: [
    {
      text: { zh: "同样大的一片网，捕到的鱼有禁渔前的 3.5 倍重，尾数几乎没变。", en: "The same area of net now holds 3.5 times the weight of fish, and hardly more of them." },
      from: { zh: "发现 01 · 重量", en: "Finding 01 · Weight" },
    },
    {
      text: { zh: "最大的一跳出现在 2020 年，比全面禁渔早一年。", en: "The biggest jump came in 2020, a year before the full ban." },
      from: { zh: "发现 02 · 时间", en: "Finding 02 · Timing" },
    },
    {
      text: { zh: "家鱼苗在禁渔头一年就跳到四倍多，那时禁渔后出生的鱼还没有长大。", en: "Carp fry rose more than fourfold in the first year of the ban, before any fish born under it had grown up." },
      from: { zh: "发现 04 · 鱼苗", en: "Finding 04 · Fry" },
    },
    {
      text: { zh: "回到坝下产卵的中华鲟只有 11 尾，连续九年没有监测到自然繁殖。", en: "Only 11 Chinese sturgeon came to the dam to spawn, and none has been found breeding in the wild for nine years." },
      from: { zh: "发现 05 · 没有回来的", en: "Finding 05 · Not back" },
    },
  ],
  intro: {
    before: { zh: "这项研究重算了一篇论文公开的", en: "This study re-worked" },
    count: "570",
    after: {
      zh: "次采样，又逐页读了 2020 年和 2025 年的官方公报，看禁渔以后长江的鱼回来了多少。",
      en: "net samples published with a paper, and read the official bulletins for 2020 and 2025 page by page, to see how much of the Yangtze’s fish has come back since the ban.",
    },
    tail: { zh: "下面是这些材料能说到的地步。", en: "Here is how far the material goes." },
  },
  dots: {
    caption: {
      zh: "每个点是干流上的一个采样点，比的是它自己在禁渔前三年和后三年的渔获重量，看哪一段更重。",
      en: "Each dot is one sampling site on the main river, by whether its own catch was heavier in the three years after the ban than in the three before.",
    },
    unit: "个",
    key: [
      { tone: "olive", label: { zh: "禁渔后更重", en: "Heavier after" } },
      { tone: "clay", label: { zh: "禁渔后更轻", en: "Lighter after" } },
    ],
    groups: [
      C("中游 · 更重", "Middle reach · heavier", midUp, "olive"),
      C("中游 · 更轻", "Middle reach · lighter", midDown, "clay"),
      C("下游 · 更重", "Lower reach · heavier", lowUp, "olive"),
      C("下游 · 更轻", "Lower reach · lighter", lowDown, "clay"),
    ],
  },
  findings: [
    {
      id: "heavier",
      title: { zh: "干流的鱼更重了，尾数没怎么变", en: "The main river’s fish weigh more, but there are not more of them" },
      deck: [
        {
          quote: {
            zh: "禁渔后三年与前三年相比，干流鱼类总生物量的中位数增加 209%，种类数增加 13%，尾数变化不大。",
            en: "Median fish biomass in the main river was 209% higher in the three years after the ban than in the three before, and species richness 13% higher; abundance changed little.",
          },
          source: { zh: "论文 · Xiong 等，《科学》，2026 年", en: "Paper · Xiong et al., Science, 2026" },
        },
        {
          quote: {
            zh: "用同一份数据重算，中位数是原来的 3.5 倍，平均数是原来的 3.1 倍。方向与论文一致，数值没有完全复现。",
            en: "Re-worked from the same data, the median is 3.5 times what it was and the mean 3.1 times. The direction agrees with the paper; the exact figure was not reproduced.",
          },
          source: { zh: "本研究重算", en: "This study’s re-analysis" },
        },
        {
          quote: {
            zh: "全流域渔获的平均体长，从 2021 年的 21.7 厘米增加到 2024 年的 24.3 厘米。",
            en: "Across the basin, the mean length of fish caught rose from 21.7 cm in 2021 to 24.3 cm in 2024.",
          },
          source: { zh: "论文 · Li 等，The Innovation Water，2026 年", en: "Paper · Li et al., The Innovation Water, 2026" },
        },
      ],
      body: [
        {
          zh: "每 10 平方米网的渔获，中位数从 2018—2020 年的 43.9 克变成 2021—2023 年的 155.0 克，是原来的 3.5 倍（95% 区间 2.8—4.5 倍）。尾数是原来的 1.05 倍（0.79—1.30 倍），看不出增减；换成平均数是 0.79 倍（0.66—0.94 倍），反而少了，两种算法说法不一，能说的只是没有变多。57 个采样点里，52 个变重了。",
          en: "The median catch per 10 m² of net went from 43.9 g in 2018–2020 to 155.0 g in 2021–2023, 3.5 times as much (95% interval 2.8 to 4.5). The number of fish was 1.05 times what it had been (0.79 to 1.30), which is no clear change; by the mean it was 0.79 times (0.66 to 0.94), a fall. The two do not agree, so all that can be said is that there are not more fish. At 52 of the 57 sites the catch got heavier.",
        },
        {
          zh: "重量来自体型大的种类：能长到 20 厘米以上的，重量是原来的 4.6 倍；长不到的，尾数少了约三分之一。增加最多的是鳊、鲢、三角鲂、鳙和鳜。",
          en: "The weight came from larger species. Those that can grow beyond 20 cm weighed 4.6 times as much as before, while smaller species fell by about a third in number. White Amur bream, silver carp, black Amur bream, bighead carp and mandarin fish gained most.",
        },
      ],
    },
    {
      id: "a-year-early",
      title: { zh: "最大的一跳在 2020 年，比全面禁渔早一年", en: "The biggest jump came in 2020, a year before the full ban" },
      deck: [
        {
          quote: {
            zh: "332 个保护区自 2020 年 1 月 1 日起禁捕；长江干流最迟自 2021 年 1 月 1 日起，暂定禁捕十年。",
            en: "Fishing ends in 332 reserves on 1 January 2020, and in the main river by 1 January 2021 at the latest, for a provisional ten years.",
          },
          source: { zh: "官方 · 农业农村部通告〔2019〕4 号", en: "Official · Ministry of Agriculture and Rural Affairs, Notice 2019 No. 4" },
        },
        {
          quote: {
            zh: "只比 540 平方米的网，中游 2021 年的渔获是 2018—2019 年的 1.8 倍（1.1—2.9 倍）。下游只比 375 平方米的网，2021 年是 2020 年的 0.97 倍（0.56—1.79 倍）。",
            en: "With the 540 m² net alone, the middle reach’s catch in 2021 was 1.8 times that of 2018–2019 (1.1 to 2.9). With the 375 m² net alone, the lower reach’s catch in 2021 was 0.97 times that of 2020 (0.56 to 1.79).",
          },
          source: { zh: "本研究重算，看到数据以后加做", en: "This study’s re-analysis, added after seeing the data" },
        },
        {
          quote: {
            zh: "2020 年大通站径流量 11180 亿立方米，比多年平均多 24%。",
            en: "The river carried 1,118 km³ past Datong in 2020, 24% above the long-term mean.",
          },
          source: { zh: "官方 · 2020 年公报，第 23 页", en: "Official · 2020 bulletin, p. 23" },
        },
      ],
      body: [
        {
          zh: "渔获中位数 2018 年是 23.0 克，2019 年 34.7 克，2020 年一下到了 107.7 克，2021 年 91.1 克，2023 年 213.4 克。2020 年有 332 个保护区先禁了渔，那年又是大水年；下游多数采样点的网，也在这一年从 540 平方米换成 375 平方米。换网这件事，论文正文没有提到。",
          en: "The median catch was 23.0 g in 2018 and 34.7 g in 2019, then 107.7 g in 2020, 91.1 g in 2021 and 213.4 g in 2023. In 2020 the ban had already begun in 332 reserves and the river ran high. That was also the year most lower-reach sites changed from a 540 m² net to one of 375 m², which the main text of the paper does not mention.",
        },
        {
          zh: "只在同一种网之间比，中游头一年约为 1.8 倍，下游没有变化。2017 年就先禁渔的赤水河，四个江段的日渔获分别增加了约四成到一倍多。鱼变重了，这一点可信；3.5 倍里有多少来自禁渔，这份数据分不出来。",
          en: "Comparing like nets with like, the middle reach rose about 1.8 times in the first year and the lower reach did not change. On the Chishui River, closed since 2017, daily catches in four reaches rose by between two-fifths and a little over double. That the fish got heavier is believable; how much of the 3.5 times is due to the ban, these data cannot say.",
        },
      ],
    },
    {
      id: "which-reaches",
      title: { zh: "五年里涨的是上游和中游，下游几乎没动", en: "Over five years the upper and middle reaches rose; the lower reach hardly moved" },
      deck: [
        {
          quote: {
            zh: "2021 年到 2025 年，1000 平方米监测网作业 1 小时的渔获：上游 1.2 到 2.8 千克，中游 1.3 到 3.1 千克，下游 1.2 到 1.3 千克。",
            en: "Catch per hour from 1,000 m² of monitoring net, 2021 to 2025: upper reach 1.2 to 2.8 kg, middle reach 1.3 to 3.1 kg, lower reach 1.2 to 1.3 kg.",
          },
          source: { zh: "官方 · 2025 年公报，第 11—15 页；2021 年读自图", en: "Official · 2025 bulletin, pp. 11–15; 2021 read from its charts" },
        },
        {
          quote: {
            zh: "鄱阳湖的完整性指数等级较低，主要因为受低枯水位持续影响，与历史记录相比监测到的鱼类资源量较低。",
            en: "Poyang Lake’s integrity index grades low mainly because of prolonged low water, with fewer fish than in the historical record.",
          },
          source: { zh: "官方 · 2025 年公报，第 9 页", en: "Official · 2025 bulletin, p. 9" },
        },
        {
          quote: {
            zh: "论文数据里，下游 2021 年到 2023 年从 124 克升到 190 克；公报的下游同期从 1.2 千克降到 1.0 千克。两套监测对下游的说法不同。",
            en: "In the paper’s data the lower reach went from 124 g to 190 g between 2021 and 2023; in the bulletin it went from 1.2 kg to 1.0 kg. The two sets of monitoring disagree about it.",
          },
          source: { zh: "本研究对照", en: "This study’s comparison" },
        },
      ],
      body: [
        {
          zh: "2025 年公报按江段给出了五年的数，口径一致。上游和中游都涨到两倍多；三峡库区从 2.2 千克到 2.3 千克，下游从 1.2 千克到 1.3 千克；长江口从 0.3 千克涨到 2.3 千克，起点很低。",
          en: "The 2025 bulletin gives five years by reach, all measured in one way. The upper and middle reaches more than doubled. The Three Gorges reservoir went from 2.2 to 2.3 kg and the lower reach from 1.2 to 1.3 kg; the estuary rose from 0.3 to 2.3 kg, from a very low start.",
        },
        {
          zh: "两个大湖没有涨。洞庭湖从 4.7 千克到 4.4 千克；鄱阳湖从 5.5 千克跌到 2024 年的 2.5 千克，2025 年回到 4.1 千克。这五年都在全面禁渔之后，所以它说的是禁渔以后怎样走，不是禁渔前后差多少。",
          en: "The two great lakes did not rise. Dongting went from 4.7 to 4.4 kg; Poyang fell from 5.5 to 2.5 kg in 2024 and came back to 4.1 kg in 2025. All five years fall after the full ban, so they show how things have gone since, not the difference the ban made.",
        },
      ],
    },
    {
      id: "fry",
      title: { zh: "家鱼苗头一年就跳到四倍多，不会是禁渔后出生的鱼带来的", en: "Carp fry rose fourfold in the first year, too soon for fish born under the ban" },
      deck: [
        {
          quote: {
            zh: "监利断面的家鱼卵苗：2020 年 12.3 亿尾，2021 年约 58.7 亿，2025 年 94.8 亿。",
            en: "Eggs and fry of the four major carps passing Jianli: 1.23 billion in 2020, about 5.87 billion in 2021, 9.48 billion in 2025.",
          },
          source: { zh: "官方 · 2020 年公报第 14 页；2025 年公报第 31 页，2021 年读自图", en: "Official · 2020 bulletin, p. 14; 2025 bulletin, p. 31, with 2021 read from its chart" },
        },
        {
          quote: {
            zh: "在华中和华东的池塘里，鲢要 3—4 年成熟，鳙约 5 年，草鱼 4—5 年，青鱼 5—7 年。",
            en: "In ponds in central and eastern China, silver carp mature at 3–4 years, bighead at about 5, grass carp at 4–5 and black carp at 5–7.",
          },
          source: { zh: "参考资料 · 联合国粮农组织，《中国的综合养鱼》表 1.4", en: "Reference · FAO, Integrated Fish Farming in China, Table 1.4" },
        },
        {
          quote: {
            zh: "2016 年和 2017 年采到的鲢仔鱼里，10.4% 和 11.6% 是人工放流亲鱼的后代。",
            en: "Of the silver carp larvae sampled in 2016 and 2017, 10.4% and 11.6% were the offspring of released hatchery fish.",
          },
          source: { zh: "论文 · PeerJ，2019 年，e6836", en: "Paper · PeerJ, 2019, e6836" },
        },
      ],
      body: [
        {
          zh: "家鱼指青鱼、草鱼、鲢、鳙。它们从孵出到能产卵，最快也要三四年。2021 年来产卵的鱼，禁渔以前就已经长大了，所以头一年的增加不会是禁渔后出生的鱼带来的。",
          en: "The four major carps are black, grass, silver and bighead. The quickest of them take three or four years from hatching to spawning. The fish that spawned in 2021 had grown up before the ban, so the first year’s rise cannot have come from fish born under it.",
        },
        {
          zh: "可能的原因有几样：产卵的亲鱼没有再被捕走，水情合适，水库为产卵放水，放流的亲鱼也在产卵。监测也变了：全流域统一的监测网是 2020 年底到 2021 年建起来的，统计的对象从“鱼苗”改成了“卵苗”。各占多少，现有资料分不开。",
          en: "Several things could explain it: spawning fish were no longer caught, the water suited them, reservoirs released water for spawning, and released fish spawned too. The monitoring also changed. A single basin-wide network was set up between late 2020 and 2021, and the count went from fry to eggs and fry. The material does not allow these to be told apart.",
        },
      ],
    },
    {
      id: "not-back",
      title: { zh: "江豚在增加，中华鲟和长江鲟没有回来", en: "The porpoise is increasing; the two sturgeons are not back" },
      deck: [
        {
          quote: {
            zh: "江豚：2017 年 1012 头，95% 区间 791—1233 头。",
            en: "Yangtze finless porpoise in 2017: 1,012, with a 95% interval of 791 to 1,233.",
          },
          source: { zh: "论文 · Huang 等，2020 年（摘要）", en: "Paper · Huang et al., 2020 (abstract)" },
        },
        {
          quote: {
            zh: "2025 年江豚：干流 690 头，鄱阳湖 542 头，洞庭湖 194 头。中华鲟繁殖群体 11 尾，自然繁殖已连续中断九年。",
            en: "Porpoises in 2025: 690 in the main river, 542 in Poyang Lake, 194 in Dongting Lake. Chinese sturgeon: a spawning group of 11, with no natural breeding for nine years running.",
          },
          source: { zh: "官方 · 2025 年公报，第 24—28 页", en: "Official · 2025 bulletin, pp. 24–28" },
        },
        {
          quote: {
            zh: "葛洲坝和三峡大坝挡住了洄游的路。对长江鲟这样的鱼，禁渔能让单条鱼活得更久，却不能让它们回到原来的产卵场。",
            en: "The Gezhouba and Three Gorges dams bar the way. For fish such as the Yangtze sturgeon the ban helps individuals survive, but it does not take them back to their old spawning grounds.",
          },
          source: { zh: "论文 · 据 Xiong 等，《科学》，2026 年", en: "Paper · after Xiong et al., Science, 2026" },
        },
      ],
      body: [
        {
          zh: "江豚从 2017 年的 1012 头，到 2022 年的 1249 头，再到 2025 年的 1426 头。后两次没有查到误差范围；2017 年到 2022 年之间又跨着禁渔的起点，分不出哪一段涨得多。",
          en: "Porpoises went from 1,012 in 2017 to 1,249 in 2022 and 1,426 in 2025. No margin of error was found for the last two counts, and the years from 2017 to 2022 straddle the start of the ban, so the rise cannot be divided between before and after.",
        },
        {
          zh: "到葛洲坝下产卵的中华鲟，1983—1984 年有 2176 尾，2020 年 13 尾，2025 年 11 尾。2025 年监测到的 1606 尾长江鲟，全部是人工放流的。白鲟在禁渔以前就灭绝了。",
          en: "The Chinese sturgeon that spawn below the Gezhouba dam numbered 2,176 in 1983–1984, 13 in 2020 and 11 in 2025. All 1,606 Yangtze sturgeon recorded in 2025 had been released by people. The Chinese paddlefish was extinct before the ban began.",
        },
      ],
    },
    {
      id: "ashore",
      title: { zh: "上岸的渔民里，六十岁以上的人最难", en: "Of the fishers who came ashore, those over sixty have had it hardest" },
      deck: [
        {
          quote: {
            zh: "23.1 万退捕渔民已建档立卡，收入总体稳定。",
            en: "The 231,000 fishers who gave up their boats are on file, and their incomes are stable overall.",
          },
          source: { zh: "官方 · 2026 年 1 月 30 日发布会", en: "Official · press conference, 30 January 2026" },
        },
        {
          quote: {
            zh: "湖南 11 个县：渔户年均收入从退捕前的 10.31 万元降到 6.43 万元，最高与最低一档的差距从 4 倍扩大到 8 倍。",
            en: "In 11 counties of Hunan, mean annual household income fell from 103,100 to 64,300 yuan after the boats were given up, and the ratio of the top to the bottom group went from 4 to 8.",
          },
          source: { zh: "论文 · 湖南调查，2023 年", en: "Paper · Hunan survey, 2023" },
        },
        {
          quote: {
            zh: "鄱阳湖区 365 户，两年：农业收入减少了；补偿弥补了一部分损失，总收入的变化不显著。",
            en: "Among 365 households around Poyang Lake over two years, farm income fell; compensation made up part of the loss, and the change in total income was not significant.",
          },
          source: { zh: "论文 · Sustainability，2024 年，16(11)，4401", en: "Paper · Sustainability, 2024, 16(11), 4401" },
        },
      ],
      body: [
        {
          zh: "一项研究从 2020 年到 2025 年跟踪了 3881 名退捕渔民。45 岁以下的人，92.4% 在 2021—2025 年一直有工作；60 岁以上的只有 17.2%，作者说这多半是逐渐退休。五年里至少三年收入低于当地农村人均水平的，45 岁以下占 35.7%，60 岁以上占 53.7%。",
          en: "One study followed 3,881 former fishers from 2020 to 2025. Of those under 45, 92.4% were in work throughout 2021–2025; of those aged 60 and over, 17.2%, which its authors put down largely to retirement. The share with incomes below the local rural average in at least three of the five years was 35.7% under 45 and 53.7% from 60 up.",
        },
        {
          zh: "关于收入，官方和几项调查说法不一。它们问的人、年份和算法都不同，不能相减，也不能拿一个否定另一个。",
          en: "On incomes, the official account and the surveys do not agree. They asked different people in different years and counted differently, so one cannot be subtracted from another, or used to dismiss it.",
        },
      ],
    },
  ],
  method: {
    lead: {
      zh: "先写规则，再算数据。官方说法、论文结论和自己重算的结果分开标注；口径变过的数不连成一条线。",
      en: "The rule was written before the data were opened. Official statements, papers and this study’s own results are labelled apart, and figures measured in different ways are never joined into one line.",
    },
    steps: [
      {
        title: { zh: "公报：先对口径，再看涨跌", en: "The bulletins: what was measured, then how it moved" },
        body: [
          {
            zh: "2020 年公报的干流数是一条船一天捕多少，2025 年公报是 1000 平方米监测网一小时捕多少，两者接不上，所以没有拿来算“比禁渔前多几倍”。只有 2025 年公报自己的 2021—2025 年序列连成了线。没有印出数字的年份从图上量，再用印出的年份校准，都是约数。",
            en: "For the main river the 2020 bulletin gives a day’s catch per boat, and the 2025 bulletin an hour’s catch per 1,000 m² of monitoring net. The two do not join, and no “times the level before the ban” was worked out from them. Only the 2025 bulletin’s own series for 2021–2025 is drawn as a line. Years without a printed figure were measured off the charts and checked against years with one; they are approximate.",
          },
        ],
      },
      {
        title: { zh: "570 次采样：怎样重算", en: "The 570 samples: how they were re-worked" },
        body: [
          {
            zh: "数据来自《科学》2026 年的一篇论文，作者公开在 Dryad：干流中下游 57 个采样点，2018—2023 年，每年 7 月和 12 月。指标是每 10 平方米网的渔获重量；禁渔前指 2018—2020 年，禁渔后指 2021—2023 年，比的是中位数。区间用按采样点整组重抽样的办法得到，共一万次。",
            en: "The data were published on Dryad with a 2026 paper in Science: 57 sites on the middle and lower river, sampled in July and December from 2018 to 2023. The measure is weight of fish per 10 m² of net. “Before” is 2018–2020, “after” is 2021–2023, and medians are compared. The intervals come from resampling whole sites ten thousand times.",
          },
          {
            zh: "事先写下的检查有四项：逐年看，去掉 2020 年，分季节和江段，再把水位和流量放进模型。加入水情以后，倍数几乎不变（3.2 倍和 3.3 倍）。同一种网之间的比较，还有加入逐年趋势的模型，是看到 2020 年那一跳之后补做的；一加上逐年趋势，禁渔前后的差别就看不出来了（0.76 倍，区间 0.49—1.16 倍）。",
            en: "Four checks were set down in advance: year by year, without 2020, by season and reach, and with water level and flow in a model. Allowing for the water barely changes the ratio (3.2 and 3.3 times). The same-net comparisons, and a model with a yearly trend, were added after the 2020 jump had been seen. Once a yearly trend is included, no difference between before and after can be made out (0.76 times, interval 0.49 to 1.16).",
          },
        ],
      },
      {
        title: { zh: "归因：每一条回升问五件事", en: "Causes: five questions for every recovery" },
        body: [
          {
            zh: "水情变了吗？放流变了吗？水库调度变了吗？监测的方法或站点变了吗？禁渔以前就在涨吗？只要有一样排除不了，就只写“禁渔后”，不写“因为禁渔”。",
            en: "Did the water change? Did stocking? Did the way reservoirs are run? Did the monitoring? Was the rise already under way? If any one of these could not be ruled out, the text says “after the ban”, never “because of the ban”.",
          },
        ],
      },
      {
        title: { zh: "没有读到的，和没有采用的", en: "What could not be read, and what was not used" },
        body: [
          {
            zh: "论文的补充材料没能打开，换网一事作者也许在那里说明过。2021 年公报没有找到，2022—2024 年只看到新闻稿。",
            en: "The paper’s supplement could not be opened, and its authors may explain the change of nets there. The 2021 bulletin was not found, and for 2022–2024 only news releases were seen.",
          },
          {
            zh: "官方中期评估说，2024 年干流单位资源量比 2021 年“平均增长 123.7%”。推测是把各江段的涨幅直接平均：用公报的图试算约为 110%，计入读图误差在 91%—143% 之间，主要由起点只有 0.3 千克的长江口拉高。改按千克数平均，同一时期增长约 67%。算法没有得到证实，所以正文没有用这个数。",
            en: "The official mid-term review says fish in the main river rose “123.7% on average” between 2021 and 2024. It is probably the plain mean of each reach’s own growth: worked from the bulletin’s charts that gives about 110%, or 91% to 143% allowing for reading error, pulled up by the estuary, which began at only 0.3 kg. Averaging the kilograms instead gives about 67%. The method has not been confirmed, so the figure is not used.",
          },
        ],
      },
    ],
  },
  caveat: {
    zh: "禁渔覆盖了整条长江，没有一段没禁渔的江可以对照，所以这里只比较前后，不把差别都算给禁渔。同一时期，水情、放流、水库调度和监测方法都在变。",
    en: "The ban covers the whole river, and no stretch was left open to compare with. This study sets before against after and does not credit the ban with all of the difference: water, stocking, reservoir operation and monitoring were changing in the same years.",
  },
  avail: { line: { zh: "七张整理好的表可以下载", en: "Seven tidy tables can be downloaded" } },
  closing: {
    statement: {
      zh: "鱼确实重了。要算清原因，后五年得用同一张网接着量。",
      en: "The fish are heavier. To work out why, the next five years need measuring with the same net.",
    },
    links: [
      { label: { zh: "2025 年公报", en: "The 2025 bulletin (in Chinese)" }, href: "https://cjyzbgs.moa.gov.cn/ztzl/202604/t20260401_6482860.htm" },
      { label: { zh: "2020 年公报", en: "The 2020 bulletin (in Chinese)" }, href: "https://cjyzbgs.moa.gov.cn/ztzl/202212/t20221212_6416919.htm" },
      { label: { zh: "《科学》论文", en: "The paper in Science" }, href: "https://doi.org/10.1126/science.adu5160" },
      { label: { zh: "论文的公开数据", en: "The paper’s open data" }, href: "https://doi.org/10.5061/dryad.wdbrv1635" },
    ],
  },
};
