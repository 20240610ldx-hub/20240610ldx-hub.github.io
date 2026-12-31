import type { L } from '../research';

export const cityStory = {
  title: {
    zh: "人口减少之后，城市会变成什么？",
    en: "What remains when a city shrinks?",
  } as L,
  dek: {
    zh: "底特律十年少了七万多人，道路却不会短去一成。把四座城市的账翻到学校这一页，看看谁要多走一段路。",
    en: "Detroit lost more than 74,000 people in a decade. Its streets did not get a tenth shorter. A study of four cities and the distance to the school gate.",
  } as L,
  intro: [
    {
      zh: "一条街搬走了十户人家，水管还得通到街尾。若把街尾的小学撤了，许多人家门前的路倒像是长了一截。人少了，一座城市究竟是变小了，还是变远了？",
      en: "Ten families move away. The water main still has to reach the end of the street. Close the school there and the street seems to get longer for the families who stay. Has the city grown smaller, or have its destinations grown farther apart?",
    },
    {
      zh: "联合国《世界城市化展望 2025》估计，2015 至 2025 年间，全球有三千多座城市人口减少。这里选择四座都有公开人口记录的城市，以 2020 年为共同终点，先看一座城少了多少人，再问留下的人离服务有多远。",
      en: "The UN’s World Urbanization Prospects 2025 estimates that more than 3,000 cities lost population from 2015 to 2025. For four cities with public records, I take a common end date of 2020. First, how much did the population change? Then, how far do those who stay have to go for services?",
    },
  ] as L[],
  sections: [
    {
      title: {
        zh: "同一座城，两个数",
        en: "One city, two counts",
      } as L,
      paragraphs: [
        {
          zh: '四座城市不能简单排成一条榜。底特律比较的是 2010 与 2020 年 4 月 1 日的美国十年普查；北九州是 2015 与 2020 年 10 月 1 日的日本人口普查；开姆尼茨和莱比锡则是市统计系统的年末人口存量。它们都是真实人口，但不是同一把尺子。联合国的“城市”也按自己的全球城市定义统计，不等于每个国家的市界。',
          en: 'The four cities cannot simply be ranked in one league table. Detroit uses the U.S. decennial census on April 1, 2010 and 2020; Kitakyushu uses Japan’s Population Census on October 1, 2015 and 2020; Chemnitz and Leipzig use year-end population series from their city statistical systems. All are real population counts, but not the same ruler. The UN’s “city” is also a global statistical definition, not every country’s municipal boundary.',
        },
        {
          zh: "莱比锡恰好有两套数。按官方人口序列，2015 至 2020 年从 560,472 人增至 597,493 人；按主要居所登记册，从 567,846 人增至 605,407 人。各算各的，增幅都是 6.6% 左右。若把前一套的起点接到后一套的终点，增幅便成了 8.0%。多出来的这一个多百分点，哪条街上也找不着。",
          en: "Leipzig keeps two series. From 2015 to 2020 the official count rose from 560,472 to 597,493; the main-residence register rose from 567,846 to 605,407. Either series gives growth of about 6.6%. Splice the start of the first to the end of the second and growth jumps to 8.0%. You won’t find those extra percentage points on any street.",
        },
      ] as L[],
      refs: [1, 8],
    },
    {
      title: {
        zh: '四座城市：下降不是同一种速度',
        en: 'Four cities: decline does not have one speed',
      } as L,
      paragraphs: [
        {
          zh: '底特律从 713,777 人降到 639,111 人，十年少 74,666，下降 10.5%，按复合年率约为每年 1.10%。北九州从 961,286 降到 939,029，五年少 22,257，下降 2.3%，年化约 0.47%。开姆尼茨从 248,878 降到 245,051，少 3,827，下降 1.5%，年化约 0.31%。',
          en: 'Detroit fell from 713,777 to 639,111 people: 74,666 fewer over ten years, down 10.5%, or about 1.10% a year when compounded. Kitakyushu fell from 961,286 to 939,029: 22,257 fewer over five years, down 2.3%, or about 0.47% a year. Chemnitz fell from 248,878 to 245,051: 3,827 fewer, down 1.5%, or about 0.31% a year.',
        },
        {
          zh: "同在德国萨克森州，莱比锡五年却多了 37,021 人，年均增长约 1.29%。即使换用和开姆尼茨更接近的主要居所登记口径，一增一减的方向也不变。至于增长是否来自邻城的人口搬迁，单凭两头的数，答不出来。",
          en: "In the same German state of Saxony, Leipzig gained 37,021 residents, about 1.29% a year. The contrast with Chemnitz survives a switch to the more closely matched main-residence register. Endpoint counts cannot tell us whether residents moved from one city to the other.",
        },
      ] as L[],
      refs: [3, 4, 5, 6, 7, 8],
    },
    {
      title: {
        zh: '服务不会按人口比例自动缩小',
        en: 'Services do not automatically shrink in proportion to people',
      } as L,
      paragraphs: [
        {
          zh: "假设一段管网的年固定开支 F 不动，使用者有 N 人，每人分摊 F/N。若使用者按底特律的人口比例减少 10.46%，每人分摊便要多 11.68%。这是把分母换了一遍，并非市政账上的涨价。",
          en: "Suppose a water main costs a fixed F each year and serves N people. The share per person is F/N. Cut the user base by 10.46%, as in Detroit’s population figures, and each share rises by 11.68%. That is an exercise in changing the denominator, not an observed rise in water bills.",
        },
        {
          zh: "底特律实际做的是清理危房。2020 年选民通过 N 号提案，2025 年 7 月拆到第八千栋。这些房子散落在何处，决定了拆完以后能否少养一段管道。北九州的规划则希望把住宅、商业、医疗和福利设施向若干中心集中。开姆尼茨按学生预测调整校网，另有削减托幼名额的决定。拆房、引导居住、调整学位，改的是三样不同的东西。",
          en: "Detroit tackled dangerous vacant homes. Voters approved Proposal N in 2020; the 8,000th demolition came in July 2025. Where those houses stood matters to whether any length of pipe can be retired. Kitakyushu’s plan aims to concentrate housing, shops, health care and welfare services in local centres. Chemnitz updated school planning using pupil projections and separately voted to cut childcare places. Removing buildings, steering settlement and adjusting places change different parts of a city.",
        },
      ] as L[],
      refs: [9, 10, 11, 12],
    },
    {
      title: {
        zh: '距离是空间问题，不是总量问题',
        en: 'Distance is a spatial problem, not a headcount problem',
      } as L,
      paragraphs: [
        {
          zh: "把每条街的学生都按同一比例减去两成，学校照旧开着。路程不变，学生加权的平均数也不变。若三所学校每所的年固定成本相等且不变，每个学生要分摊的固定成本却增加四分之一。",
          en: "Take one pupil in five out of every neighbourhood, leaving all schools open. Neither the routes nor the pupil-weighted mean distance changes. If each school has the same unchanged annual fixed cost, the share per pupil rises by a quarter.",
        },
        {
          zh: "经合组织建议，人口稀疏的地方可以共用设施，或让一个地点兼办几种服务。可是把两所学校并成一所，校舍省下来的钱，和孩子多走的路，该怎样放在一起算？在下面这座假想小城里，先撤北校，再改撤东校。两次都少一所，受影响的孩子却不在同一条街上。",
          en: "The OECD suggests sharing facilities or housing several services under one roof in sparsely populated regions. But how do we weigh savings on buildings against longer trips for children? In the imagined town below, close the north school, then close the east one instead. The same number of schools remains, but different children pay the price.",
        },
      ] as L[],
      refs: [2],
    },
    {
      title: {
        zh: "还需要哪张表？",
        en: "What evidence is still missing?",
      } as L,
      paragraphs: [
        {
          zh: "要把这个实验搬到现实里，先要一张分年龄的居住分布表，一张标出校门、过街处与可走道路的图，再加一张各校还能收多少学生的表。一个空座位隔着没有人行桥的河，和一个空座位在隔壁街，不能算作同一份供给。",
          en: "To repeat the exercise in a real town we would need an age-specific residential distribution, a network of school gates, crossings and walkable streets, and spare places at each school. A vacant seat across a river without a footbridge is not the same offer as a vacant seat on the next street.",
        },
        {
          zh: "另篇辽宁学龄人口研究讨论不同迁移假设下，孩子的数目会怎样变。它提供的是情景推算，不是这四座城市的第五组观测，更不能据此给哪一所学校画上叉。",
          en: "The separate Liaoning study asks how the school-age population might change under different migration assumptions. Its projections are not a fifth set of observations, still less a list of schools to close.",
        },
      ] as L[],
      refs: [],
    },
  ],
  method: {
    zh: '数据表只收四个城市的官方人口数，人口变化率按 after / before − 1 计算，年化变化率按 (after / before)^(1 / 年数) − 1 计算。比较先写清参考日、地理单元和“普查／登记／官方存量”的类别，再谈比例。服务部分只摘录城市或 OECD 明确写出的政策动作；F/N 是说明固定成本与分母关系的代数，不是虚构的城市预算。',
    en: 'The data table contains official population counts for four cities only. Change is calculated as after / before − 1, and the annualised rate as (after / before)^(1 / years) − 1. The comparison identifies the reference date, geography and category—census, register or official stock—before discussing percentages. The service section reports only actions stated by the cities or the OECD. F/N is algebra showing the relation between fixed cost and denominator, not an invented city budget.',
  } as L,
  limits: {
    zh: '这不是全球收缩城市排名，也不是成本核算。底特律的区间是十年普查，另外三城是五年序列；德国两城的统计概念也不完全相同。本文没有找到可在四城间严格对齐的每人服务成本、校点坐标或实际通学距离，因此不声称人口下降造成了某项政策，也不声称某次撤并一定提高或降低了可达性。城市边界变化、未登记迁移和疫情时期的统计扰动，都可能影响读数。',
    en: 'This is neither a global ranking of shrinking cities nor a cost account. Detroit spans two decennial censuses; the other three span five-year series, and the two German concepts are not identical. I did not find per-person service costs, school-site coordinates or observed travel distances that could be strictly aligned across all four cities. I therefore do not claim that population decline caused a policy, or that a particular consolidation definitely improved or worsened access. Boundary changes, unregistered moves and pandemic-era statistical disturbances may affect the readings.',
  } as L,
  judgment: {
    zh: "我主张把撤并方案里的“平均通学距离”旁边空出两栏：哪条街多走得最远，那里有几个孩子。平均数管全城的账，这两栏才看得见街尾的人家。",
    en: "Beside the average journey in a closure proposal I would leave room for two more entries. Which street takes the longest detour, and how many children live there? A citywide average can hide the families at the end of the street.",
  } as L,
  sources: [
    {
      name: 'UN DESA, World Urbanization Prospects 2025',
      url: 'https://population.un.org/wup/assets/Publications/undesa_pd_2025_wup2025_summary_of_results_final.pdf#page=41',
      locator: { zh: '摘要第 27 页，2015—2025 年收缩城市', en: 'Summary of Results, p. 27, shrinking cities in 2015–2025' } as L,
    },
    {
      name: 'OECD, Shrinking Smartly and Sustainably',
      url: 'https://www.oecd.org/en/publications/shrinking-smartly-and-sustainably_f91693e3-en/full-report/a-policy-framework-and-policy-recommendations-to-address-demographic-change_9bb55cde.html',
      locator: { zh: '政策框架：稀疏人口、服务可达性、紧凑规划与跨辖区合作', en: 'Policy framework: sparse populations, service access, compact planning and inter-municipal cooperation' } as L,
    },
    {
      name: 'U.S. Census Bureau, QuickFacts: Detroit city, Michigan',
      url: 'https://www.census.gov/quickfacts/fact/table/detroitcitymichigan/POP645224',
      locator: { zh: '2010 与 2020 年 4 月 1 日人口普查数', en: 'April 1 population census counts for 2010 and 2020' } as L,
    },
    {
      name: 'Statistics Bureau of Japan, 2020 Population Census: Major Results',
      url: 'https://www.stat.go.jp/english/data/kokusei/2020/summary/pdf/major_results.pdf#page=47',
      locator: { zh: '北九州市 2015、2020 年人口及五年变化', en: 'Kitakyushu population in 2015 and 2020, and five-year change' } as L,
    },
    {
      name: 'Statistics Bureau of Japan, 2015 Population Census',
      url: 'https://www.stat.go.jp/english/data/kokusei/2015/final_en/pdf/s01.pdf#page=3',
      locator: { zh: '2015 年人口普查最终结果', en: 'Final 2015 Population Census results' } as L,
    },
    {
      name: 'City of Chemnitz, population at the end of 2015',
      url: 'https://www.chemnitz.de/en/news/press/press-releases/detail/chemnitz-continues-to-grow-248878-inhabitants-at-the-end-of-the-year',
      locator: { zh: '2015 年 12 月 31 日主要居所人口 248,878', en: '248,878 main-residence residents on December 31, 2015' } as L,
    },
    {
      name: 'City of Chemnitz, Population statistics 2020',
      url: 'https://www.chemnitz.de/en/news/press/press-releases/detail/population-statistics-2020',
      locator: { zh: '2020 年 12 月 31 日主要居所人口 245,051', en: '245,051 main-residence residents on December 31, 2020' } as L,
    },
    {
      name: 'City of Leipzig, Statistical Yearbook 2024, population stock',
      url: 'https://statistik.leipzig.de/statpubl/content/12_statistik-und-wahlen/jahrbuecher/Kapitel02.pdf#page=4',
      locator: { zh: 'PDF 第 4、8 页，官方人口存量：2015 年 560,472，2020 年 597,493；并列登记人口口径', en: 'PDF pp. 4 and 8, official population stock: 560,472 in 2015 and 597,493 in 2020; register series shown separately' } as L,
    },
    {
      name: 'City of Detroit, Proposal N demolition milestone',
      url: 'https://detroitmi.gov/news/mayor-community-celebrate-8000th-proposal-n-demolition-led-construction-and-demolition-department',
      locator: { zh: '2014 年以来住宅拆除、Proposal N 的 8,000 栋目标及 2025 年达成', en: 'Residential demolitions since 2014, Proposal N’s 8,000-structure target and its 2025 completion' } as L,
    },
    {
      name: 'City of Kitakyushu, compact city policy',
      url: 'https://www.city.kitakyushu.lg.jp/contents/07900339.html',
      locator: { zh: '人口减少与超高龄化下，把住宅、商业、医疗、福利等功能集中到中心', en: 'Concentrating housing, commerce, medical care and welfare in centres amid population decline and rapid ageing' } as L,
    },
    {
      name: 'City of Chemnitz, update of school-network planning',
      url: 'https://www.chemnitz.de/en/news/press/press-releases/detail/city-council-confirms-the-update-of-the-city-of-chemnitzs-school-network-planning',
      locator: { zh: '依据学生预测更新学校网络规划', en: 'Updating school-network planning against pupil projections' } as L,
    },
    {
      name: 'City of Chemnitz, reduction of childcare places',
      url: 'https://www.chemnitz.de/en/news/press/press-releases/detail/city-council-decides-to-further-reduce-childcare-places-for-creche-and-kindergarten-children',
      locator: { zh: '出生率与需求下降背景下调整托幼容量', en: 'Adjusting childcare capacity as birth rates and demand fall' } as L,
    },
  ],
};
