import type { L } from "../research";

type PowerStory = {
  title: L;
  dek: L;
  intro: L[];
  sections: { title: L; paragraphs: L[]; refs: number[] }[];
  method: L;
  limits: L;
  judgment: L;
  sources: { name: string; url: string; locator: L }[];
};

export const powerStory: PowerStory = {
  title: {
    zh: "AI 的水电账单：谁在为算力降温？",
    en: "AI’s utility bill: who pays to keep the servers cool?",
  },
  dek: {
    zh: "机房少蒸发一升水，发电厂会多耗多少？从美国的估算、爱尔兰的电表和两座相隔半个地球的机房说起。",
    en: "If a server room saves a litre of water, how much more might a power station consume? A closer look at US estimates, Irish meters and two very different cooling systems.",
  },
  intro: [
    {
      zh: "芬兰湾的海水流进一座机房，带走服务器的热。海水进了管道，算不算这座机房“用掉”的水？若换成电动制冷机，水表安静了，几百公里外的电厂又怎样？",
      en: "Seawater enters a data centre on the Gulf of Finland and carries heat away from the servers. Does every litre that enters the pipe count as water used up? If an electric chiller quiets the water meter, what happens at a power station hundreds of kilometres away?",
    },
    {
      zh: "取水量记的是引了多少水。耗水量只记其中未回到当地水循环的部分，譬如冷却塔蒸发掉的水。厂门口的一只水表，既答不了后一个问题，也读不出发电的耗水。",
      en: "Withdrawal measures how much water is taken. Consumption counts the part that does not return to the local water cycle, such as evaporation at a cooling tower. An intake meter alone cannot tell us that amount, let alone the water consumed to supply electricity.",
    },
  ],
  sections: [
    {
      title: { zh: "水表之外，还有一本账", en: "Beyond the water meter" },
      paragraphs: [
        {
          zh: "LBNL 对美国 2023 年的估算给出了一组很好的防混淆数字：数据中心用电约 176 TWh，现场直接耗水约 660 亿升，电力生产带来的间接耗水接近 8,000 亿升。这里的“直接”是设施现场的水；“间接”是在电网和发电环节消耗的水，不是把同一桶水再算一遍。后一项折算为 4.52 L/kWh，是报告给出的电力侧平均因子，不是某个机房的冷却强度。",
          en: "LBNL’s estimate for the United States in 2023 is a useful guard against false precision: data centres used about 176 TWh of electricity, consumed about 66 billion litres on site, and were associated with nearly 800 billion litres of water consumption for electricity generation. “Direct” is water at the facility; “indirect” is water consumed in the power system, not the same bucket counted twice. The latter becomes 4.52 L/kWh in the report: a grid-side average, not a cooling intensity for one building.",
        },
        {
          zh: "把 176 TWh 换成 1,760 亿千瓦时，乘以每千瓦时 4.52 升，得 7,955 亿升左右，与报告的近 8,000 亿升相合。发电一项约为现场的十二倍。这是美国当年机房所在地区电源结构下的估算。拿它除以全年的 AI 提问次数，连分子都用错了：存储、视频和普通云服务也在这只电表里。",
          en: "Multiply 176 billion kWh by 4.52 litres per kWh: about 795.5 billion litres, consistent with the report’s rounded figure. That is roughly twelve times the on-site estimate, given the regional power mixes serving US facilities that year. Dividing by the number of AI prompts would start with the wrong numerator. Storage, video and ordinary cloud services are on that meter too.",
        },
      ],
      refs: [3],
    },
    {
      title: { zh: "电表能认出 AI 吗？", en: "Can a meter recognise AI?" },
      paragraphs: [
        {
          zh: "IEA 2026 年的更新展望预计，全球数据中心用电从 2025 年约 485 TWh 增至 2030 年约 950 TWh，接近翻倍；2025 年总数据中心用电增长 17%，其中 AI 重点数据中心增长 50%。这两个层次必须分开读：950 TWh 是全部数据中心的展望，不是 AI 独占的用电量；AI 的增长率也不是每个机房的实测值。",
          en: "The IEA’s 2026 outlook puts global data-centre electricity at about 485 TWh in 2025 and about 950 TWh in 2030, close to a doubling. Total data-centre demand grew 17% in 2025, while AI-focused data centres grew 50%. Read those layers separately: 950 TWh is the outlook for all data centres, not an AI-only total, and the AI growth rate is not a measurement from every facility.",
        },
        {
          zh: "爱尔兰给了一个少见的国家级实测窗口。中央统计局按电表和运营者资料识别出的数据中心，2024 年用电 6969 GWh，占全国计量用电 22%；2023 年是 6335 GWh，2024 年增加 10%。这不是 AI 用电，也不含未计量的其他能源，却把“算力会不会挤压电网”变成了可以逐年复核的国家账。CSO 也提醒，数据中心并没有一个天然存在的统计标签，名单会因新设施和复核而修订。",
          en: "Ireland offers an unusually clear national meter. Data centres identified from meters and operator information used 6,969 GWh in 2024, 22% of all metered electricity; the 2023 figure was 6,335 GWh, so the increase was 10%. This is not AI electricity and does not include unmetered energy sources, but it turns “could compute crowd out the grid?” into a national account that can be checked each year. The CSO also warns that data centres have no natural statistical label: the list can change as facilities open and meters are reassessed.",
        },
      ],
      refs: [1, 4, 5],
    },
    {
      title: { zh: "沙漠的风，海湾的水", en: "Desert air, seawater" },
      paragraphs: [
        {
          zh: "美国西部，微软在亚利桑那西谷的社区说明中称，最新的 AI 数据中心将“不用水冷却”，只需少量员工用水。这是运营商的设计声明，不是一组公开的现场取水读数；同一地区旧设施和新设施不能因此被视为同一种冷却。它说明的是：在高温、缺水的地方，设计可以把水账压低，但也要继续追问新增的机械制冷用电。",
          en: "In the US West, Microsoft says in its West Valley community material that its newest AI data centres will use no water for cooling and only minimal water for staff. That is an operator design claim, not a published site-level withdrawal series; older and newer facilities cannot be treated as one cooling system. It does show the trade-off to ask about in a hot, water-constrained place: less local cooling water may come with more mechanical-cooling electricity.",
        },
        {
          zh: "芬兰哈米纳靠海。Google 说当地机房用芬兰湾海水冷却，还计划把余热送给居民和商户。页面没有给出足以同亚利桑那对比的取水量和耗水量。再读百度的年报，水冷和自然冷却模块写在公司层面，不能仅凭同段出现了阳泉，就给这座机房填上一个耗水系数。",
          en: "In coastal Hamina, Google describes seawater cooling from the Gulf of Finland and plans to send waste heat to homes and businesses. Its account lacks comparable withdrawal and consumption volumes. Baidu’s annual filing illustrates another pitfall: it describes water cooling and free cooling across its data centres. The mention of Yangquan nearby does not give us a water intensity for that particular site.",
        },
      ],
      refs: [6, 7, 8],
    },
    {
      title: { zh: "水紧的地方，机房一定费水吗？", en: "What a water-stress map cannot tell us" },
      paragraphs: [
        {
          zh: "国际能源署把已识别的 AI 专用容量同水压力分布对照。到 2026 年 9 月，约 34% 的容量落在基线水压力高或极高的地区。分母是容量，不是机房数，更不是用水量。资料里缺了冷却方式，这张图只能告诉人往哪里查，不能告诉人那里蒸发了多少水。",
          en: "In September 2026, the IEA located about 34% of identified AI-dedicated capacity in areas of high or extremely high baseline water stress. The denominator is capacity, not a count of buildings or a volume of water. With cooling technology missing from the underlying data, this tells us where to look, not how much water evaporated there.",
        },
        {
          zh: "若再把边界往外推，国际能源署估计，数据中心相关耗水约三分之二在一次能源供应和发电，约四分之一在机房直接冷却，其余在芯片制造。这里算了制造，美国那两笔账没有。两组比例不宜互相套用。",
          en: "On a wider boundary, the IEA attributes roughly two-thirds of data-centre water consumption to primary energy supply and electricity generation, one-quarter to direct cooling and the remainder to chipmaking. That includes manufacturing. The two US lines above do not. The shares are not interchangeable.",
        },
      ],
      refs: [2],
    },
    {
      title: { zh: "换一套冷却设备，谁省了水？", en: "When does a change in cooling save water?" },
      paragraphs: [
        {
          zh: "假设一座机房的 IT 设备常年以 1 兆瓦运行，全年 8,760 小时，设备就用去 876 万千瓦时。制冷、配电也要用电。设施总用电除以 IT 用电，叫作电能使用效率指标（PUE）。若 PUE 是 1.20，电表走的就是 1,051.2 万千瓦时。",
          en: "Run 1 MW of IT equipment for 8,760 hours and the equipment uses 8.76 million kWh. Cooling and power distribution draw electricity too. Power usage effectiveness (PUE) is total facility electricity divided by IT electricity. At a PUE of 1.20, the meter records 10.512 million kWh.",
        },
        {
          zh: "按下图初值，甲每千瓦时 IT 用电比乙少耗 0.68 升现场水，却要多买 0.15 千瓦时电。供电每千瓦时若耗 4 升，甲还省 0.08 升；若耗 5 升，甲反而多耗 0.07 升。两套设备都没改，变的只是电从哪里来。",
          en: "At the initial settings, A saves 0.68 litres on site per IT kWh but buys 0.15 kWh more electricity than B. If supply consumes 4 litres per kWh, A still saves 0.08 litres. At 5 litres, A consumes 0.07 litres more. Neither cooling system has changed. Only the source of power has.",
        },
      ],
      refs: [],
    },
  ],
  method: {
    zh: "先用 IEA 2026 的全球展望确定总量和预测的边界，再用 LBNL 2024 报告拆开美国 2023 年的设施用电、现场直接耗水与发电间接耗水；用爱尔兰 CSO 的电表序列检验国家层面的可观测性。项目案例只取运营商或公司年报的原话，标成设计或披露，不把它们当成独立测量。所有换算保留原单位；没有把 IT kWh、设施 kWh、取水量和耗水量互相替代。",
    en: "The method starts with the IEA 2026 outlook to set the boundary between global totals and forecasts. It then uses the LBNL 2024 report to separate US facility electricity, direct on-site consumption and indirect generation-related consumption in 2023, and Ireland’s CSO meter series to test what can be observed at national scale. Project examples are taken only from operator pages or company filings and labeled as designs or disclosures, not independent measurements. Original units are retained; IT kWh, facility kWh, withdrawal and consumption are never substituted for one another.",
  },
  limits: {
    zh: "LBNL 的美国数字是模型估算，不能代表每座机房；其 176 TWh 也不是 AI 专项，更不是纯 IT 分母。IEA 的 2026—2030 数字是展望，水压力分析不能推出现场耗水。CSO 只统计计量电力，且数据中心名单会修订。微软、Google 和百度的项目材料是运营商披露，缺少可比的取水、耗水和排放序列；哈米纳的海水冷却不等于零水影响，企业层面的水冷说明也不能给出阳泉的耗水强度。",
    en: "LBNL’s US figures are modeled estimates, not measurements from every building; its 176 TWh is not AI-specific and is not an IT-only denominator. The IEA’s 2026–2030 numbers are an outlook, and its water-stress map cannot be converted into site consumption. CSO counts metered electricity only, and its data-centre population can be revised. Microsoft, Google and Baidu provide operator disclosures rather than comparable withdrawal, consumption and discharge series; Hamina’s seawater cooling is not zero water impact, and corporate disclosures give no intensity for Yangquan.",
  },
  judgment: {
    zh: "若由我审一份选址说明，我会要两行数：枯水月在本流域净耗多少，为多买的电又在哪条河上耗了多少。两地的水可以按升相加，缺水的代价却未必等价。",
    en: "In a siting review I would ask for two entries: net consumption in the local basin in a dry month, and where the extra electricity consumes water. Litres add up across rivers. The consequences of scarcity need not.",
  },
  sources: [
    {
      name: "IEA, Key Questions on Energy and AI (2026)",
      url: "https://www.iea.org/reports/key-questions-on-energy-and-ai/executive-summary",
      locator: {
        zh: "执行摘要：“Our updated data centre electricity demand outlook”；2025 年总用电增长与 AI 重点数据中心增长。",
        en: "Executive summary, “Our updated data centre electricity demand outlook”; 2025 total and AI-focused data-centre growth.",
      },
    },
    {
      name: "IEA, Powering Artificial Intelligence (2026)",
      url: "https://www.iea.org/files/cd360a30-aaef-43cd-84e6-a125c3a0bc67/PoweringArtificialIntelligence.pdf#page=31",
      locator: {
        zh: "第 31 页：AI 专用容量与基线水压力；数据中心价值链中发电、直接冷却和芯片制造的水耗分解。",
        en: "p. 31: AI-dedicated capacity and baseline water stress; water-consumption split across generation, direct cooling and chip manufacturing.",
      },
    },
    {
      name: "Lawrence Berkeley National Laboratory, 2024 United States Data Center Energy Usage Report",
      url: "https://eta-publications.lbl.gov/sites/default/files/2024-12/lbnl-2024-united-states-data-center-energy-usage-report.pdf#page=55",
      locator: {
        zh: "第 52 页：2023 年 176 TWh；第 55 页：现场直接耗水 660 亿升；第 57 页：接近 8000 亿升间接耗水与 4.52 L/kWh。",
        en: "pp. 52, 55 and 57: 176 TWh in 2023; 66 billion litres of direct consumption; nearly 800 billion litres indirect and 4.52 L/kWh.",
      },
    },
    {
      name: "Ireland Central Statistics Office, Data Centres Metered Electricity Consumption 2024",
      url: "https://www.cso.ie/en/releasesandpublications/ep/p-dcmec/datacentresmeteredelectricityconsumption2024/keyfindings/",
      locator: {
        zh: "Key Findings：2024 年 6969 GWh、占计量用电 22%、同比增长 10%；2023 年 6335 GWh。",
        en: "Key Findings: 6,969 GWh in 2024, 22% of metered electricity, up 10%; 6,335 GWh in 2023.",
      },
    },
    {
      name: "Ireland Central Statistics Office, Background Notes for Data Centres Metered Electricity Consumption 2024",
      url: "https://www.cso.ie/en/releasesandpublications/ep/p-dcmec/datacentresmeteredelectricityconsumption2024/backgroundnotes/",
      locator: {
        zh: "Background Notes：ESB Networks 电表覆盖、数据中心识别方法、仅统计计量电力与名单可修订的限制。",
        en: "Background Notes: ESB Networks meter coverage, identification method, electricity-only scope and revisable population.",
      },
    },
    {
      name: "Microsoft, Understanding Microsoft Datacenters in West Valley",
      url: "https://local.microsoft.com/blog/understanding-microsoft-datacenters-in-west-valley/",
      locator: {
        zh: "Arizona West Valley：微软关于最新 AI 数据中心不使用冷却水、员工用水极少的运营商声明；无现场取水序列。",
        en: "Arizona West Valley: Microsoft’s operator claim that newest AI datacentres use no cooling water and minimal staff water; no site withdrawal series.",
      },
    },
    {
      name: "Google Data Centers, Hamina, Finland",
      url: "https://datacenters.google/locations/hamina-finland/",
      locator: {
        zh: "Hamina：使用芬兰湾海水冷却；余热回收项目拟向居民与商户供热；页面未给取水量或耗水量。",
        en: "Hamina: seawater from the Bay of Finland for cooling; heat recovery for homes and businesses; no withdrawal or consumption volume.",
      },
    },
    {
      name: "Baidu, 2025 Form 20-F, Environmentally Sustainable Mindset",
      url: "https://www.sec.gov/Archives/edgar/data/1329099/000119312526109289/d38065d20f.htm",
      locator: {
        zh: "公司层面的水冷、自然冷却披露，不能据此认定单一设施的读数。",
        en: "Corporate disclosure on water cooling and free cooling; no site-level intensity inferred.",
      },
    },
  ],
};
