/**
 * The report of the Yangtze fishing-ban study: a field-dispatch & causal-attribution feature that
 * weaves three distinct ledgers — official Ministry bulletins, peer-reviewed papers, and this
 * study's own re-analysis of 570 open net samples — around five rope-and-twine figures.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import { yangtzeBan as S } from "../studies/yangtze-ban";
import SOURCES from "../forms/net-sources.json";

const READ: Record<string, string> = {
  "full text, checked page by page": "全文，逐页核对",
  "news release only": "只有新闻稿",
  "full text": "全文",
  "web transcript": "网页实录",
  passages: "相关段落",
  "main text; supplement not read": "正文；补充材料没有读到",
  "re-analysed": "重算",
  "abstract only": "只有摘要",
  abstract: "摘要",
  table: "表格",
  "abstract and passages": "摘要和相关段落",
};

const sourceList = (l: Lang): Block => {
  const zh = l === "zh";
  return {
    list: SOURCES.map(
      (x) =>
        `<a href="${x.url}" rel="noopener">${zh ? x.title_zh : x.title_en}</a>${zh ? "（" : " ("}${zh ? READ[x.how_read] ?? x.how_read : x.how_read}${zh ? "）" : ")"}`,
    ),
  };
};

const zhBlocks: Block[] = [
  { h: "一张网，三本账", id: "why" },
  "2021 年元旦零点，长江干流收起了最后一批生产性渔网。到 2025 年底，这场全球规模最大的内陆水域全面禁渔刚好走完一半。五年过去，江面安静了，新闻里常能看见成群结队的江豚和跃出水面的大鱼，但所有关注这条江的人，心里其实都在问同一个更难回答的问题：<b>长江的鱼，到底回来了多少？</b>",
  "要回答这件事，只听一种声音远远不够。我们把能拿到的公开材料全部摊在桌面上，拆成三本彼此独立的账来对：第一本是官方账——逐页核对的 2020 年与 2025 年《长江流域水生生物资源及生境状况公报》，以及 2026 年 1 月的新闻发布会实录；第二本是学术账——2026 年发表在 <em>Science</em> 上的主干流评估、<em>npj Biodiversity</em> 的方法学商榷、官方中期评估团队发表在 <em>The Innovation Water</em> 的论文，以及多篇流域与渔民生计调查；第三本是我们自己动手算的账——下载 <em>Science</em> 论文公开在 Dryad 上的 <b>570 次</b>干流采样原始数据，按采样点逐年、逐江段、逐种网具重新核验。",
  "三本账并排放开，一个比“大获全胜”或“毫无起色”都复杂得多的图景浮了出来：干流里的鱼确实明显长重了，但这笔账究竟该记在禁渔头上，还是记在大水年、早期保护区、人工放流，甚至一次未在论文正文说明的“中途换网”头上，每一段江、每一种鱼，给出的答案都不一样。",

  { h: "干流的鱼重了三倍多，尾数却几乎原地不动", id: "heavier" },
  "先看最硬的一组变化。在干流中下游 57 个固定采样点、跨越 2018 至 2023 年的 570 次采集中，每 10 平方米监测网捕到的鱼类生物量中位数，从禁渔前三年（2018—2020 年）的 <b>43.9 克</b>跃升至禁渔后三年（2021—2023 年）的 <b>155.0 克</b>，是原来的 <b>3.5 倍</b>（按采样点整组重抽样一万次的 95% 置信区间为 2.8—4.5 倍）；若按算术平均数计，则是原来的 <b>3.1 倍</b>。57 个采样点里，有 <b>52 个</b>在禁渔后变重了。这与 Xiong 等人在 2026 年 <em>Science</em> 论文中报告的方向一致——论文正文给出的中位数生物量增幅为 209%、物种丰富度增加 13%，不过我们用同一份公开数据重算时，未能逐位复现 209% 这个确切数值。",
  "真正耐人寻味的反差藏在“尾数”里。按中位数算，每片网捕到的鱼是禁渔前的 <b>1.05 倍</b>（95% 区间 0.79—1.30 倍），看不出统计意义上的增减；换成算术平均数，甚至是 <b>0.79 倍</b>（0.66—0.94 倍），反而略有减少。两种统计口径说法不一，能稳妥下结论的只有一句：<b>网里的鱼并没有变多，只是变大了。</b>",
  "拆开物种构成，这个看似矛盾的现象立刻变得合乎生态直觉。新增的重量几乎全部来自能长到 20 厘米以上的较大体型鱼类——这一类群的生物量升至禁渔前的 <b>4.6 倍</b>，领涨的五种是鳊、鲢、三角鲂、鳙和鳜；与此同时，最大体长不足 20 厘米的小型鱼类，尾数反而减少了约三分之一。官方中期评估团队在 <em>The Innovation Water</em>（2026）上报告的全流域渔获平均体长，也从 2021 年的 <b>21.7 厘米</b>拉长到 2024 年的 <b>24.3 厘米</b>。在商业捕捞停止之后，过去往往没等长大就被捞走的经济鱼类和肉食性鱼类终于活过了繁殖季，体型迅速膨胀，而处于食物链底端的小型杂鱼则重新承受起了来自大鱼的捕食压力。",
  {
    side: "本文自始至终把<b>官方公报</b>、<b>同行评审论文</b>与<b>本研究对公开数据的重算</b>三类来源严格分开标注。之所以不揉成一团，是因为它们在同一个问题上并不总说同一种话——例如 <em>Science</em> 论文给出“增加 209%”而同源数据重算得“3.5 倍”，又如论文与公报对 2021—2023 年下游江段的走势一升一降。把分歧摆在明处，本身就是核查的一部分。",
    title: "为什么三本账必须分开记",
  },

  { h: "最大的一跳出现在 2020 年，那一年下游还悄悄换了网", id: "a-year-early" },
  "如果只把六年粗暴地切成“前三年”和“后三年”，3.5 倍看起来像是 2021 年元旦钟声敲响后一蹴而就的奇迹。可只要把 570 次采样按年份逐一拆开，曲线的真实拐点立刻显得耐人寻味：全干流渔获中位数在 2018 年是 <b>23.0 克</b>，2019 年是 <b>34.7 克</b>，到 <b>2020 年</b>突然一跃跳上 <b>107.7 克</b>；到了全面禁渔正式落地的 2021 年，中位数反而回落到 <b>91.1 克</b>，随后才在 2022 年（155.8 克）和 2023 年（213.4 克）继续走高。",
  "换句话说，六年里最陡峭的那一级台阶，出现在全面禁渔之前的 2020 年。那一年长江上同时发生了三件事：其一，依据《农业农村部通告〔2019〕4 号》，流域内 <b>332 个水生生物保护区</b>已于 2020 年 1 月 1 日率先全面禁捕，早于干流整整一年；其二，2020 年是罕见的大水年，据 2020 年官方公报第 23 页，大通水文站全年径流量高达 <b>11,180 亿立方米</b>，比多年平均多出 <b>24%</b>，充沛的洪水极大地扩张了鱼类的育肥与栖息空间；其三，也是藏在 Dryad 原始数据表里、却未见于 <em>Science</em> 论文正文的一件事——<b>监测网具在 2020 年换了规格</b>。",
  { slot: "years" },
  "翻查原始记录可以清楚看到：2018 与 2019 年，中下游全部采样统一使用 <b>540 平方米</b>的大网；2020 年起，下游绝大多数采样点换成了 <b>375 平方米</b>的网，中游则继续沿用 540 平方米（且当年中游因疫情与汛情仅留下 15 次有效采样）；到 2022—2023 年，中下游又统一换成了 <b>400 平方米</b>的新网。网具面积、网目组合和下网方式的变化，都会直接改写单位面积的捕捞效率，因此把不同网具的年份连成一条折线，等于拿两把不同的尺子量同一条江。",
  "看到 2020 年这一跳之后，我们补做了一项严格限定在“同一种网”内部的比较：只看始终使用 540 平方米网的中游江段，全面禁渔头一年（2021 年）的渔获中位数是 2018—2019 年的 <b>1.8 倍</b>（95% 区间 1.1—2.9 倍）；只看使用 375 平方米网的下游江段，2021 年则是 2020 年的 <b>0.97 倍</b>（0.56—1.79 倍），几乎没有变化。作为旁证，早在 2017 年就率先禁渔的赤水河，在禁渔五年后四个江段的日渔获分别增加了约四成到一倍多（Liu 等，<em>Ecological Processes</em>，2023）。综合起来看，鱼变重了这一点站得住脚；但在“3.5 倍”这个亮眼倍数里，究竟有多少归功于全面禁渔，又有多少混入了保护区先行、大水年与中途换网的叠加，现有公开数据分不开。",

  { h: "顺江而下看五年：上游和中游翻了一倍多，下游与两湖几乎没动", id: "which-reaches" },
  "如果想避开换网的干扰，看禁渔以后这五年江里到底怎么走，口径最统一的材料是 2025 年官方公报（第 11—15 页）。它用同一套标准——1,000 平方米监测网作业 1 小时的渔获千克数——给出了 2021 至 2025 年各主要水体的连续走势。顺着江水从上游往下游走，整条长江分成了截然不同的两半。",
  "长江上游从 2021 年的 <b>1.2 千克</b>稳步攀升至 2025 年的 <b>2.8 千克</b>，中游从 <b>1.3 千克</b>涨到 <b>3.1 千克</b>，两段都翻了一倍有余；长江口从极低的起点（<b>0.3 千克</b>）拉升至 <b>2.3 千克</b>。可目光移向其余水体，画面骤然平缓下来：三峡库区五年间几乎停在原地（<b>2.2 → 2.3 千克</b>），整个长江下游也只在 <b>1.2 → 1.3 千克</b>的窄幅里徘徊。更值得留意的是通江两湖——洞庭湖从 <b>4.7 千克</b>微降至 <b>4.4 千克</b>；鄱阳湖则从 <b>5.5 千克</b>一路下探到 2024 年的 <b>2.5 千克</b>，2025 年才回调至 <b>4.1 千克</b>。公报第 9 页对此直言不讳：鄱阳湖水生生物完整性指数等级偏低，主要受持续低枯水位拖累，监测到的鱼类资源量明显低于历史水平。",
  { slot: "reaches" },
  {
    contrast: {
      left: {
        tag: "上游与中游干流",
        head: "连续五年稳步翻倍",
        body: "2021—2025 年同口径监测中，上游（1.2 → 2.8 kg）与中游（1.3 → 3.1 kg）双双增至两倍以上，长江口也自 0.3 kg 升至 2.3 kg。但这五年全落在全面禁渔之后，呈现的是禁渔后的内部走势，不能直接换算为“比禁渔前高几倍”。",
      },
      right: {
        tag: "下游、两湖与口径分歧",
        head: "横盘、枯水与两套数据的矛盾",
        body: "下游五年几乎原地踏步（1.2 → 1.3 kg），洞庭、鄱阳两湖未见净增且深陷低水位冲击。更棘手的是，2021—2023 年下游在 <em>Science</em> 数据里由 124 克升至 190 克，在公报里却由 1.2 千克降至 1.0 千克——两套监测对同一段江给出了相反的方向。",
      },
    },
  },

  { h: "家鱼苗在禁渔头一年就跳到四倍多，那批鱼来不及长大", id: "fry" },
  "在所有被反复引用的利好数字里，监利断面的“四大家鱼”（青、草、鲢、鳙）苗汛最抓人眼球。2020 年公报（第 14 页）记录当年漂过监利的四大家鱼鱼苗为 <b>12.3 亿尾</b>；到了 2025 年公报（第 31 页），2021 年的数值猛然跃至约 <b>58.7 亿</b>，到 2025 年更攀上 <b>94.8 亿</b>——禁渔第一年就比前一年高出近四倍。",
  "但鱼类的生物钟不会跟着红头文件加速。对照联合国粮农组织（FAO）《中国的综合养鱼》（表 1.4）记录的华中、华东池塘性成熟年龄：生长最快的鲢鱼也要 <b>3—4 年</b>才能初次产卵，草鱼需要 <b>4—5 年</b>，鳙鱼约 <b>5 年</b>，青鱼则长达 <b>5—7 年</b>；在温度更低、饵料竞争更强的天然大江里，成熟只会更晚。这意味着，2021 年春夏涌入江心产卵的亲鱼，在禁渔令生效之前早就已经长成了——头一年翻了四倍多的苗汛，<b>绝不可能是“禁渔后出生的新一代鱼”带来的</b>。",
  { slot: "fry" },
  "什么力量能让 2021 年的卵苗瞬间放大？至少有四股线索绞在一起。第一是存量亲鱼不再在产卵前夕被渔网拦截，留下来产卵的成鱼立刻变多；第二是水情与三峡等梯级水库针对产卵期实施的人工生态调度放水；第三是持续多年的增殖放流——发表于 <em>PeerJ</em>（2019，e6836）的亲子鉴定时已发现，2016 与 2017 年长江采到的野生鲢仔鱼中，分别有 <b>10.4%</b> 和 <b>11.6%</b> 是人工放流亲鱼的后代。而第四股线索直接落在统计尺子上：据《中国环境报》2024 年 8 月报道，全流域统一的监测网络正是在 2020 年底至 2021 年建成的，监利断面的统计口径也恰在 2021 年由“鱼苗”悄然改为“卵苗”（同时计入受精卵与鱼苗）。这四股力量各占几成，现有公开资料无法拆清；真正要检验禁渔后出生的那一代家鱼有没有顶上来，至少要从 2024—2025 年以后的曲线看起。",

  { h: "江豚正在变多，但中华鲟和长江鲟没有回来", id: "not-back" },
  "如果把目光从经济鱼类移向长江的旗舰物种，你会看见禁渔政策最真实的能力边界——<b>有些危机只需要把网收起来就能止血，有些危机却横亘着渔网以外的高墙。</b>",
  "好消息属于长江江豚。根据 Huang 等人（2020）摘要与 2022、2025 年官方公报，全流域江豚数量从 2017 年的 <b>1,012 头</b>（95% 区间 791—1,233 头），增长到 2022 年的 <b>1,249 头</b>，再到 2025 年的 <b>1,426 头</b>——其中干流 690 头、鄱阳湖 542 头、洞庭湖 194 头（2025 年公报第 24—28 页）。必须附上一句审慎的注脚：2022 与 2025 年两次普查在公开材料中未查到误差范围，而且 2017 至 2022 年横跨了全面禁渔的起点，无法精确切分禁渔前后各自涨了多少；但从连续两次攀升与干流、两湖同步增加的格局看，饵料鱼充沛与误捕减少，确实给了江豚喘息的窗口。",
  { slot: "animals" },
  "坏消息则沉重得多，属于洄游性大鱼。每年秋季洄游到葛洲坝下唯一残存产卵场的中华鲟繁殖群体，1983—1984 年尚有 <b>2,176 尾</b>，到 2020 年跌至 <b>13 尾</b>，2025 年只剩 <b>11 尾</b>，且野外自然繁殖已经<b>连续中断九年</b>。2025 年全流域监测到的 <b>1,606 尾</b>长江鲟，则全部来自人工放流，尚无野外自我维持的迹象。至于曾经的“中国淡水鱼之王”白鲟，早在禁渔令启动前就已被确证灭绝（Zhang 等，<em>Science of the Total Environment</em>，2020）。正如 Xiong 等人在 <em>Science</em> 论文中指出的那样：葛洲坝与三峡大坝截断了溯江而上的通道，对于中华鲟和长江鲟，收起渔网可以让残存的个体多活几年，却无法把它们送回上游早已消失或被阻隔的产卵场。",

  { h: "水里休养生息的另一面：六十岁以上的退捕渔民最难转身", id: "ashore" },
  "长江禁渔不仅是一场生态实验，也是一场涉及 <b>23.1 万名</b>退捕渔民的生计迁徙。2026 年 1 月 30 日的新闻发布会上，官方通报全部退捕渔民已建档立卡，就业与收入“总体稳定”。但当视野从“总体均值”下沉到不同年龄段和不同湖区，同一场退捕呈现出相当悬殊的冷暖。",
  "Li 等人（<em>The Innovation Water</em>，2026）在 2020 至 2025 年间持续追踪了 <b>3,881 名</b>退捕渔民。数据按退捕时的年龄切开后，一条陡峭的断层立刻显现：45 岁以下的年轻人里，<b>92.4%</b> 在 2021—2025 年五年间一直有稳定工作；45—54 岁组为 <b>88.8%</b>；55—59 岁组滑落至 <b>63.4%</b>；而 <b>60 岁以上</b>的老人，一直有工作的比例只有 <b>17.2%</b>。论文作者指出，高龄组退出劳动市场多半属于自然退休。但对照另一项收入指标，焦虑并没有随退休消散——在五年里至少有三年收入低于当地农村居民人均可支配收入的比例，45 岁以下为 <b>35.7%</b>，45—54 岁为 <b>32.3%</b>，55—59 岁升至 <b>39.6%</b>，到 60 岁以上攀升至 <b>53.7%</b>，超过一半。",
  { slot: "fishers" },
  "地方抽样调查也映照出这种分化。一项 2023 年覆盖湖南 11 个县的调查显示，退捕渔户的年均家庭收入从退捕前的 <b>10.31 万元</b>降至 <b>6.43 万元</b>，最高收入组与最低收入组的差距从 <b>4 倍</b>拉大到 <b>8 倍</b>。而在鄱阳湖区针对 365 户渔民的两年追踪中（<em>Sustainability</em>，2024），家庭农业与渔业收入虽然下降，但财政补偿填补了一部分缺口，使得总收入的统计变化并不显著。面对官方“总体稳定”与几项地方调查的落差，最忌讳拿一个数字去简单否定另一个：它们覆盖的年份、地域、是否计入一次性退捕补偿与社保口径各不相同，彼此不能直接相减。能看清的事实是，年轻渔民大多已在岸上接住了新活计，真正经不起波动、最依赖持续托底的，是那些在船上干了一辈子、年过六十才第一次踏上陆地的人。",

  { h: "为什么全文只写“禁渔后”，不写“因为禁渔”", id: "limits" },
  "读到这里，你也许已经注意到本文的一处克制：无论数字涨了多少，我们始终只写“禁渔后发生了什么”，从不轻易写“因为禁渔所以发生了什么”。这不是文字洁癖，而是方法论上的硬约束——十年禁渔覆盖了整条长江干流及主要通江湖泊，<b>江上并没有留出一段“不禁渔的长江”作为对照组</b>。",
  "在 2018 到 2025 年这短短八年里，长江同时经历了一场极端大水（2020）、持续低枯水位（2022—2024）、332 个保护区先行禁捕、大规模人工增殖放流、梯级水库生态调度，以及两次监测网具与统计口径的切换。当所有旋钮被同时拧动，没有任何单组前后对比能够把其中一只手的功劳干净地剥离出来。这也正是我们对 570 次采样补做“加入逐年时间趋势”检验时看到的现象：一旦在模型里控制住原本就在走高的年份趋势，禁渔前后的阶跃效应便不再显著（0.76 倍，95% 区间 0.49—1.16 倍）。承认分不清，并不意味着否认禁渔的价值，而是把科学的诚实留给后半场。",
  {
    quote: "鱼确实重了。要算清原因，后五年得用同一张网接着量。",
    by: "本研究结语 · 长江十年禁渔中期核查",
  },

  { h: "附录：怎样做的", id: "method" },
  { h3: "一、官方公报：先对口径，再画折线" },
  "2020 年公报的干流渔获指标是“单船日均渔获量”，2025 年公报则改为“1,000 平方米监测网作业 1 小时渔获量”。两者量纲与捕捞努力量完全不同，无法首尾相接，因此本文拒绝用两份公报相除来计算“比禁渔前翻了几倍”。文中连成折线的，仅限于 2025 年公报内部统一口径的 2021—2025 年序列；其中公报只画图而未印出具体数字的年份，采用像素量图并以同图已印数字校准，图中一律以空心点标示其约数身份。",
  { h3: "二、570 次公开采样的重算与敏感性检验" },
  "原始采样表取自 Xiong 等人（<em>Science</em>，2026）公开在 Dryad 的数据集：覆盖干流中下游 57 个采样点，2018—2023 年每年 7 月与 12 月采样，核心指标为每 10 平方米网的渔获重量（克）。主比较将 2018—2020 年划为“前”、2021—2023 年划为“后”，比较中位数比值；95% 置信区间通过按采样点整组有放回重抽样 10,000 次得到，以尊重同一点位跨年的相关性。",
  "在打开数据之前，我们预先写定了四项检查：逐年拆解、剔除 2020 年、按季节与江段拆分，以及将水位和径流量纳入回归模型。结果显示，控制水情后前后比值几乎不变（分别为 3.2 倍和 3.3 倍）。而在观察到 2020 年异常跃升与网具更替后，我们追加了两项事后检验：仅在同规格网具内部比较（中游 540 m² 网 2021 vs 2018—2019 得 1.8 倍；下游 375 m² 网 2021 vs 2020 得 0.97 倍），以及加入逐年线性趋势项的模型（阶跃比值降至 0.76 倍，95% 区间 0.49—1.16 倍）。",
  { h3: "三、归因核查清单与未采用的数字" },
  "对每一条生态回升线索，本文都逐一追问五件事：水情变了吗？人工放流变了吗？水库生态调度变了吗？监测网具或站点变了吗？禁渔之前趋势是否已经向上？只要其中任何一项无法排除，文本便只陈述“禁渔后”，不作“因为禁渔”的因果归因。",
  {
    note: "两处资料边界需要向读者交代：其一，<em>Science</em> 论文的补充材料未能打开（换网细节作者或许在那里作过说明），2021 年公报未检得全文，2022—2024 年仅读到新闻稿。其二，官方中期评估曾称 2024 年干流单位资源量比 2021 年“平均增长 123.7%”。按 2025 年公报各江段图试算，若把各江段自身涨幅直接做简单算术平均，可得约 110%（计入读图误差为 91%—143%），主要被起点仅 0.3 千克的长江口大幅拉高；若改按各江段千克数汇总平均，同期增幅约 67%。由于官方确切算法未获证实，正文没有采用 123.7% 这一数字。",
    title: "没有读到的材料，和没有采用的口径",
  },

  { h: "附录：出处", id: "sources" },
  "以下 18 份材料全部在 2026 年 12 月 23 日读取核对；每条后面的括号内注明了实际读到的范围。",
  sourceList("zh"),
];

const enBlocks: Block[] = [
  { h: "One net, three ledgers", id: "why" },
  "At midnight on 1 January 2021, the last commercial fishing nets came out of the Yangtze’s main stem. By the end of 2025, the world’s largest freshwater fishing moratorium had reached its midpoint. The river is quieter now, and news clips routinely show pods of finless porpoises and large fish breaking the surface. Yet beneath the headlines lies a harder question: <b>how much of the Yangtze’s fish has actually come back?</b>",
  "No single ledger can answer that on its own. To test the claim, we laid every accessible public record side by side across three strictly separated accounts: the official ledger—the 2020 and 2025 <em>Bulletins on Aquatic Life and Habitat in the Yangtze Basin</em> read page by page, plus the January 2026 press-conference transcript; the peer-reviewed ledger—the 2026 <em>Science</em> main-stem assessment, its methodological critique in <em>npj Biodiversity</em>, the official mid-term review team’s paper in <em>The Innovation Water</em>, and regional fisher surveys; and our own ledger—a re-analysis of all <b>570 net samples</b> deposited on Dryad alongside the <em>Science</em> paper, checked year by year, reach by reach, and net by net.",
  "Read together, those three accounts yield a verdict subtler than either triumph or skepticism. Fish in the main river have unmistakably grown heavier. Yet how much of that gain belongs to the ban—and how much to a historic flood, early reserve closures, hatchery stocking, or an unmentioned change of sampling nets—splits sharply by stretch of water and by species.",

  { h: "Main-river fish weigh three and a half times as much—without growing more numerous", id: "heavier" },
  "Start with the hardest signal in the data. Across 57 fixed sampling sites on the middle and lower Yangtze between 2018 and 2023 (570 net samples in all), the median fish biomass per 10 m² of net climbed from <b>43.9 g</b> in the three years before the ban (2018–2020) to <b>155.0 g</b> in the three years after (2021–2023)—a <b>3.5-fold</b> jump (95% site-cluster bootstrap interval, 2.8 to 4.5). By the arithmetic mean, the catch rose <b>3.1 times</b>. At <b>52 of the 57 sites</b>, the catch grew heavier. The direction matches Xiong et al. (<em>Science</em>, 2026), who reported a 209% rise in median biomass and a 13% gain in species richness, though our re-analysis of the same Dryad dataset did not reproduce the exact 209% headline figure.",
  "The twist sits in the headcount. Measured by the median, the number of fish per 10 m² of net stood at <b>1.05 times</b> the pre-ban level (95% interval 0.79 to 1.30)—no discernible change at all. Measured by the mean, abundance actually dipped to <b>0.79 times</b> (0.66 to 0.94). Because the two summaries disagree, all the evidence supports is one restrained statement: <b>there are not more fish in the net, only larger ones.</b>",
  "Split the catch by body size and the paradox resolves itself. Nearly all the added weight came from larger-bodied species—those capable of growing past 20 cm gained <b>4.6 times</b> in biomass, led by white Amur bream, silver carp, black Amur bream, bighead carp, and mandarin fish. Meanwhile, smaller-bodied species fell by roughly a third in number. Across the broader basin, Li et al. (<em>The Innovation Water</em>, 2026) likewise found mean catch length stretching from <b>21.7 cm</b> in 2021 to <b>24.3 cm</b> in 2024. Once commercial nets come out of the water, slow-growing commercial fish and predators survive past maturity, putting weight onto the community while tightening predation on smaller forage species.",
  {
    side: "Throughout this report, <b>official bulletins</b>, <b>peer-reviewed papers</b>, and <b>this study’s own re-analysis</b> are labelled apart. They do not always tell the same story: <em>Science</em> reports “+209%” where our re-run of the same 570 samples gives 3.5×, and the paper and official bulletin point in opposite directions on the lower reach in 2021–2023. Keeping the three ledgers separate makes those seams visible.",
    title: "Why the three ledgers stay separate",
  },

  { h: "The biggest leap arrived in 2020—the same year the lower reach switched nets", id: "a-year-early" },
  "Lumping six years into “before” and “after” makes 3.5× look like an instant rebound triggered on 1 January 2021. Break the 570 samples out year by year, however, and the curve tells a stranger story. Median catch across the main stem stood at <b>23.0 g</b> in 2018 and <b>34.7 g</b> in 2019, then vaulted to <b>107.7 g</b> in <b>2020</b>—a full year before the main-stem ban took effect. In 2021, the first year of full closure, the median actually stepped back to <b>91.1 g</b> before climbing to 155.8 g in 2022 and 213.4 g in 2023.",
  "Three things collided in 2020. First, under Ministry of Agriculture and Rural Affairs Notice 2019 No. 4, <b>332 aquatic reserves</b> had already closed on 1 January 2020, twelve months ahead of the main river. Second, 2020 brought extraordinary high water: according to page 23 of the 2020 bulletin, discharge past Datong Station reached <b>1,118 km³</b>, <b>24%</b> above the long-term mean, flooding side channels and feeding grounds. Third—buried in the raw Dryad table and never mentioned in the main text of the <em>Science</em> paper—<b>the sampling net itself changed size in 2020</b>.",
  { slot: "years" },
  "In 2018 and 2019, every site on both reaches fished a <b>540 m²</b> net. In 2020, most lower-reach sites switched to a <b>375 m²</b> net while the middle reach kept the 540 m² gear (with only 15 middle-reach samples logged that year). By 2022–2023, both reaches moved again to a <b>400 m²</b> net. Because gear dimensions and mesh geometry shape catch efficiency per square metre, drawing a single unbroken trend across a net swap blends ecology with instrumentation.",
  "After spotting the 2020 jump, we added a strictly same-net comparison. Restricted to the 540 m² net in the middle reach, 2021 catches stood at <b>1.8 times</b> the 2018–2019 level (95% interval 1.1 to 2.9). Restricted to the 375 m² net in the lower reach, 2021 was <b>0.97 times</b> the 2020 level (0.56 to 1.79)—essentially flat. For independent context, on the Chishui River, closed since 2017, daily catches across four reaches rose by between two-fifths and a little over double within five years (Liu et al., <em>Ecological Processes</em>, 2023). That Yangtze fish got heavier is credible; how much of the headline 3.5× belongs to the ban rather than early reserves, floodwater, and new nets, these data cannot separate.",

  { h: "Downstream divergence: upper and middle reaches doubled while the lower river and lakes stalled", id: "which-reaches" },
  "To follow the river across all five post-ban years on a single yardstick, the cleanest record is the 2025 official bulletin (pp. 11–15), which reports hourly catch in kilograms from a standardized 1,000 m² monitoring net for 2021–2025. Moving downstream from Sichuan to the sea, the basin splits cleanly in two.",
  "The upper Yangtze climbed from <b>1.2 kg</b> in 2021 to <b>2.8 kg</b> in 2025, and the middle Yangtze from <b>1.3 kg</b> to <b>3.1 kg</b>—both more than doubling. The estuary rose from a very low floor of <b>0.3 kg</b> to <b>2.3 kg</b>. Elsewhere, the line barely budged: Three Gorges Reservoir moved from <b>2.2 to 2.3 kg</b>, and the lower Yangtze stayed flat at <b>1.2 to 1.3 kg</b>. The two great river-connected lakes fared worse still. Dongting slipped from <b>4.7 to 4.4 kg</b>, while Poyang plunged from <b>5.5 kg</b> to <b>2.5 kg</b> in 2024 before recovering partway to <b>4.1 kg</b> in 2025—a decline the bulletin’s page 9 explicitly links to prolonged low water depressing fish abundance well below historical levels.",
  { slot: "reaches" },
  {
    contrast: {
      left: {
        tag: "Upper & Middle Main Stem",
        head: "More than doubled in five years",
        body: "Under uniform 2021–2025 monitoring, upper (1.2 → 2.8 kg) and middle (1.3 → 3.1 kg) reaches doubled, and the estuary climbed from 0.3 to 2.3 kg. Yet all five years sit after full closure—showing post-ban trajectory rather than a before-versus-after ratio.",
      },
      right: {
        tag: "Lower River, Lakes & Disagreement",
        head: "Flat water, drought, and conflicting curves",
        body: "The lower reach stayed flat (1.2 → 1.3 kg) and both lakes lost ground under drought. Worse, for 2021–2023 the lower reach rose from 124 g to 190 g in the <em>Science</em> data while slipping from 1.2 kg to 1.0 kg in the official bulletin.",
      },
    },
  },

  { h: "Carp fry jumped fourfold in year one—before any ban-born fish could spawn", id: "fry" },
  "Among the ban’s most widely cited milestones is the surge of four-major-carp larvae (black, grass, silver, and bighead carp) drifting past Jianli. The 2020 bulletin (p. 14) logged <b>1.23 billion</b> fry; the 2025 bulletin (p. 31) shows the count jumping to roughly <b>5.87 billion</b> in 2021 and reaching <b>9.48 billion</b> by 2025—more than quadrupling in the very first year of full closure.",
  "Fish biology puts an immediate brake on simple cause-and-effect. Even in warm ponds across central and eastern China, FAO’s <em>Integrated Fish Farming in China</em> (Table 1.4) puts first maturity at <b>3–4 years</b> for silver carp, <b>4–5 years</b> for grass carp, about <b>5 years</b> for bighead, and <b>5–7 years</b> for black carp—and wild river fish mature no faster. Every adult carp that spawned in the spring of 2021 had already grown up before the main-stem ban began. That first fourfold leap could not have come from a generation hatched under the ban.",
  { slot: "fry" },
  "Four distinct forces are braided into that jump. First, adult spawners already in the river were no longer fished out on the way to spawning grounds. Second, hydrology and ecological water releases from upstream dams were timed to trigger spawning. Third, hatchery releases contribute directly: a genetic parentage study (<em>PeerJ</em>, 2019, e6836) found that <b>10.4%</b> and <b>11.6%</b> of wild silver carp larvae sampled in 2016 and 2017 were offspring of released hatchery broodstock. Fourth, the ruler changed at the exact same moment: a unified basin-wide monitoring network came online between late 2020 and 2021 (<em>China Environment News</em>, August 2024), and the Jianli tally switched from “fry” to “eggs and fry.” Existing records cannot divide the surge among these four; only curves from 2024–2025 onward can begin to test whether ban-born cohorts have started spawning.",

  { h: "The porpoise is gaining ground; the two sturgeons are not back", id: "not-back" },
  "Turn from commercial carps to the Yangtze’s flagship wildlife, and the true boundary of a fishing ban comes into sharp focus: <b>some declines respond as soon as the nets come out; others run headlong into walls of concrete.</b>",
  "The encouraging trajectory belongs to the Yangtze finless porpoise. Combining the 2017 survey (Huang et al., 2020, abstract) with the 2022 and 2025 official bulletins, basin-wide numbers rose from <b>1,012</b> in 2017 (95% interval 791–1,233) to <b>1,249</b> in 2022 and <b>1,426</b> in 2025—split across 690 in the main stem, 542 in Poyang Lake, and 194 in Dongting Lake (2025 bulletin, pp. 24–28). Two caveats belong beside the gain: no confidence intervals were found in public releases for 2022 or 2025, and the 2017–2022 span straddles the start of the ban. Still, richer prey and fewer net entanglements appear to have given the porpoise real breathing room.",
  { slot: "animals" },
  "For the river’s great migratory fishes, the picture remains stark. The wild spawning group of Chinese sturgeon reaching the lone remaining spawning ground below Gezhouba Dam collapsed from <b>2,176</b> in 1983–1984 to <b>13</b> in 2020 and just <b>11</b> in 2025—marking <b>nine consecutive years with no detected natural breeding</b>. Every single one of the <b>1,606</b> Yangtze sturgeon recorded in 2025 came from hatchery releases. The Chinese paddlefish was declared extinct before the ban began (Zhang et al., <em>Science of the Total Environment</em>, 2020). As Xiong et al. (<em>Science</em>, 2026) note, Gezhouba and the Three Gorges Dam sever the migration corridor: pulling nets out of the river helps individual fish survive longer, but it cannot restore passage to lost upstream spawning beds.",

  { h: "The other side of recovery: fishers over sixty carry the heaviest transition", id: "ashore" },
  "A ten-year moratorium is also a livelihood transition for <b>231,000 registered former fishers</b>. At the 30 January 2026 press conference, officials reported that all 231,000 are on file and that their incomes are “stable overall.” Look beneath the aggregate average by age and locality, however, and the transition splits sharply.",
  "Li et al. (<em>The Innovation Water</em>, 2026) tracked <b>3,881 former fishers</b> continuously from 2020 to 2025. Among those under 45 when they gave up their boats, <b>92.4%</b> stayed in work throughout 2021–2025; for ages 45–54, <b>88.8%</b>; for ages 55–59, <b>63.4%</b>; and for those <b>60 and over</b>, just <b>17.2%</b>—a drop the authors attribute largely to gradual retirement. Yet low income tracks the same slope in reverse: the share whose annual income fell below the local rural per-capita average in at least three of the five years was <b>35.7%</b> under 45, <b>32.3%</b> at 45–54, <b>39.6%</b> at 55–59, and <b>53.7%</b>—more than half—among those 60 and older.",
  { slot: "fishers" },
  "Regional field surveys echo that unevenness. A 2023 survey across 11 counties in Hunan found mean annual household income among former fishing families dropping from <b>103,100</b> to <b>64,300 yuan</b>, while the ratio between the top and bottom income brackets doubled from <b>4 to 8</b>. Around Poyang Lake, a two-year study of 365 households (<em>Sustainability</em>, 2024) found agricultural and fishing income falling, but compensation buffered enough of the loss to leave total household income statistically unchanged. Because these surveys differ in sampling frame, years, and accounting for one-off buyouts, one cannot simply be subtracted from another or used to dismiss it. What stands out clearly is who absorbed the landing: younger fishers mostly found new footing ashore, while those stepping off a boat for the first time past age sixty remain the most exposed.",

  { h: "Why this report says “after the ban,” never “because of it”", id: "limits" },
  "Across six chapters, this report has held to one verbal discipline: it describes what changed <em>after</em> the ban, never claiming it happened <em>because</em> of the ban. That is not stylistic caution—it is a structural limit of the evidence. Because the moratorium closed the entire main river and its connected lakes at once, <b>there is no unbanned Yangtze left running beside it as a control</b>.",
  "Between 2018 and 2025, extreme flooding (2020), prolonged drought (2022–2024), early closure of 332 reserves, large-scale hatchery stocking, ecological dam operations, and two shifts in monitoring gear all turned at the same time. That confounding shows up immediately in our post-hoc check of the 570 Dryad samples: once a plain yearly trend is included in the model, no discrete before-versus-after step can be distinguished at all (0.76×, 95% interval 0.49 to 1.16). Saying plainly what the data cannot separate does not diminish the recovery—it defines what the second half of the decade must measure better.",
  {
    quote: "The fish are heavier. To work out why, the next five years need measuring with the same net.",
    by: "Closing judgement · Mid-term review of the Yangtze fishing ban",
  },

  { h: "Appendix: How it was done", id: "method" },
  { h3: "1. Official bulletins: align the unit before drawing a line" },
  "For the main stem, the 2020 bulletin reports a day’s catch per boat, while the 2025 bulletin reports an hour’s catch per 1,000 m² of standardized monitoring net. Because those units do not join, no “times the pre-ban level” ratio was computed across them. Only the 2025 bulletin’s uniform 2021–2025 series is plotted as connected lines; years lacking a printed figure were digitized from the bulletin’s charts, calibrated against printed years, and marked with hollow circles as approximations.",
  { h3: "2. Re-analysing the 570 open samples" },
  "The raw sampling table comes from the Dryad repository of Xiong et al. (<em>Science</em>, 2026): 57 sites on the middle and lower main river, sampled in July and December from 2018 to 2023, expressed as grams of fish per 10 m² of net. Our primary comparison sets 2021–2023 against 2018–2020 by median ratio, with 95% intervals computed by resampling whole sites with replacement 10,000 times.",
  "Four checks were pre-specified before opening the data: year-by-year trajectories, dropping 2020, stratifying by season and reach, and adjusting for water level and river discharge (which barely moved the ratio, yielding 3.2× and 3.3×). Two additional checks were added after spotting the 2020 jump and gear swap: strictly same-net comparisons (middle reach 540 m² net: 1.8× for 2021 vs 2018–2019; lower reach 375 m² net: 0.97× for 2021 vs 2020) and a model including a yearly trend (step ratio 0.76×, 95% interval 0.49–1.16).",
  { h3: "3. Attribution checklist and excluded figures" },
  "Every reported rebound was tested against five questions: Did water levels or discharge change? Did hatchery stocking? Did reservoir operations? Did monitoring gear or sites? Was the rise already under way before 2021? Wherever any one of the five could not be ruled out, the text restricts itself to “after the ban.”",
  {
    note: "Two boundaries in the source record remain open. First, the online supplement to Xiong et al. (2026) could not be accessed—its authors may document the net-size change there; likewise, the full 2021 bulletin was not located, and only news releases were seen for 2022–2024. Second, the official mid-term review cited a “123.7% average increase” in main-stem fish density between 2021 and 2024. Reconstructing that figure from the 2025 bulletin’s charts suggests an unweighted mean of each reach’s own percentage gain (~110%, or 91%–143% allowing for reading error), heavily skewed by the estuary’s low 0.3 kg baseline; averaging kilograms directly yields ~67%. Because the exact official formula could not be confirmed, the 123.7% figure is not used in the main text.",
    title: "What could not be read, and what was left out",
  },

  { h: "Appendix: Sources", id: "sources" },
  "All 18 sources below were read and checked on 23 December 2026; brackets note how much of each document was examined.",
  sourceList("en"),
];

const report = (l: Lang): Analysis => ({
  title: S.title[l],
  dek: S.dek[l],
  date: l === "zh" ? "2026 年 12 月" : "December 2026",
  minutes: l === "zh" ? 11 : 13,
  blocks: l === "zh" ? zhBlocks : enBlocks,
  notes: [],
});

export const yangtzeBan: Record<Lang, Analysis> = { zh: report("zh"), en: report("en") };

const layout = (l: Lang): AnalysisLayout => {
  const zh = l === "zh";
  return {
    intro: "why",
    leadSub: zh
      ? "把官方公报、同行评审论文与 570 次原始采样的重算分开摊开，看看五年过去，哪些回升站得住脚，哪些仍卡在口径与大坝之间。"
      : "Separating official bulletins, peer-reviewed papers, and a fresh re-analysis of 570 net samples to see which recoveries hold up—and which stop at the dam or the ruler.",
    patterns: [],
    setupPlacement: "back",
    setupKicker: zh ? "核查纪律" : "Protocol",
    setupTitle: zh ? "打开数据前的几条规矩" : "Rules set down before opening the data",
    setup: [
      zh
        ? "这项中期核查遵循一条简单的顺序：先写规则，再算数据。官方说法、同行评审论文的结论与本研究对公开原始表的重算，全篇分开标注、绝不混写；监测网具或统计口径发生过断裂的年份，图上断开，绝不连成一条平滑的假曲线。"
        : "This mid-term audit followed one strict sequence: write the rules before opening the spreadsheet. Official statements, peer-reviewed claims, and our own re-analysis of public raw data are labelled apart throughout, and series broken by a change of net or metric are never stitched into a single line.",
      zh
        ? "面对每一处回升，我们都按同一张五问清单核验——水情、放流、水库调度、监测方法与既有趋势；详细口径换算、一万次采样点重抽样、水情与年份趋势敏感性模型以及 18 份出处清单，均收在文末附录中。"
        : "Every rebound is weighed against the same five-question screen—hydrology, stocking, dam operations, monitoring gear, and pre-existing trend. Unit reconciliations, 10,000-draw site-cluster bootstraps, sensitivity models, and all 18 source citations follow in the appendices.",
    ],
    findings: zh
      ? [
          { id: "heavier", kicker: "重量与尾数", h: "干流的鱼重了三倍多，尾数却几乎原地不动" },
          { id: "a-year-early", kicker: "中途换掉的网", h: "最大的一跳出现在 2020 年，那一年下游还悄悄换了网" },
          { id: "which-reaches", kicker: "顺江而下的分叉", h: "上游和中游翻了一倍多，下游与两湖几乎没动" },
          { id: "fry", kicker: "家鱼的生物钟", h: "家鱼苗在禁渔头一年就跳到四倍多，那批鱼来不及长大" },
          { id: "not-back", kicker: "江豚与双鲟", h: "江豚正在变多，但中华鲟和长江鲟没有回来" },
          { id: "ashore", kicker: "岸上的账", h: "水里休养生息的另一面：六十岁以上的退捕渔民最难转身" },
        ]
      : [
          { id: "heavier", kicker: "Weight vs. headcount", h: "Main-river fish weigh three and a half times as much—without growing more numerous" },
          { id: "a-year-early", kicker: "The net swap", h: "The biggest leap arrived in 2020—the same year the lower reach switched nets" },
          { id: "which-reaches", kicker: "A split river", h: "Upper and middle reaches doubled while the lower river and lakes stalled" },
          { id: "fry", kicker: "Carp biology", h: "Carp fry jumped fourfold in year one—before any ban-born fish could spawn" },
          { id: "not-back", kicker: "Porpoise & sturgeon", h: "The porpoise is gaining ground; the two sturgeons are not back" },
          { id: "ashore", kicker: "Life ashore", h: "The other side of recovery: fishers over sixty carry the heaviest transition" },
        ],
    after: ["limits"],
    afterMeta: zh
      ? {
          limits: {
            kicker: "归因的边界",
            h: "为什么全文只写“禁渔后”，不写“因为禁渔”",
          },
        }
      : {
          limits: {
            kicker: "Limits of attribution",
            h: "Why this report says “after the ban,” never “because of it”",
          },
        },
    appendix: ["method", "sources"],
    authors: [
      zh
        ? "选题、核查纪律、判断与写作：Dongxu Lee。文献检索、重算脚本与初稿整理借助了 AI 助手，文中所有数据核对与最终判断均由作者独立负责。"
        : "Topic, audit protocol, judgements and writing: Dongxu Lee. An AI assistant helped with literature search, re-analysis scripts and drafting; all verification and final judgements are the author's own.",
    ],
  };
};

export const yangtzeBanLayout: Record<Lang, AnalysisLayout> = { zh: layout("zh"), en: layout("en") };
