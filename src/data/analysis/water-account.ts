/**
 * The report of the water study. Numbers come from data/studies/water-account-data.json; pages and tables are in the
 * notes. Claims are tagged: record (a meter or a published count), estimate (modelled), scenario (a hypothetical we
 * set), judgment (the author's). A citation is written [^key]; keys are numbered in the order they first appear.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";

const k = (cls: string, t: string) => `<span class="wk wk-${cls}">${t}</span>`;
const F = k("f", "记录"), E = k("e", "估算"), S = k("s", "情景"), J = k("j", "判断");
const f = k("f", "Record"), e = k("e", "Estimate"), s = k("s", "Scenario"), j = k("j", "Judgment");

const zh: Block[] = [
  { h: "开篇", id: "start" },
  "问一个 AI 问题要用掉多少水？2025 年，两个答案同时在流传。一个来自谷歌：Gemini 应用里一条中位数意义上的文字提问，耗水 0.26 毫升，大约五滴[^google]。另一个来自报纸：让 GPT-4 写一封一百词的邮件，要 519 毫升，一瓶有余[^wapo]。两个数相差约两千倍。",
  "它们量的其实不是同一件事。一个只算机房现场，一个大概算上了发电；一个是一条短提问，一个是一封邮件；两边假设的耗电量也差得很远。可是数字离开原文以后，这些限定全部脱落，只剩下“五滴”和“一瓶”，在两个阵营里各自流传。一边据此说人工智能几乎不用水，另一边说每聊一次就倒掉一瓶。",
  "这份研究沿着电流倒查：从晶体管到芯片，到机房，到电网，一直查到电厂背后的水库。一路上找到三个选择，它们决定了最后那个数：边界画在哪里；水库蒸发掉的水记给谁；问的是平均的一度电，还是因为新机房而多用的那一度电。换掉前两个，数字能变几十倍。换掉第三个，连结论的方向都会变。",
  `先给一个可以立刻复算的例子。两座假想的 1 兆瓦机房，一座风冷，一座带冷却塔。把美国电网背后的水库蒸发全部记给发电，带冷却塔的那座每年少耗约 810 立方米水；把蒸发按水库的各项用途分摊，风冷那座每年少耗约 3,090 立方米。设备一模一样，胜负换了人。${S}`,
  "全文的数字分四种：记录，指电表、公开账目一类直接读到的数；估算，指模型推出来的数；情景，指为了比较而设定的假想条件；判断，指作者的看法。四种分开标注，读者可以只取信其中一种。",
  {
    explainer: {
      tag: "读之前",
      title: "五个会反复出现的词",
      items: [
        { k: "取水与耗水", v: "取水是从河湖、地下或市政管网引进的水。耗水只算其中没有回到当地水循环的部分，主要是蒸发。" },
        { k: "现场水与发电水", v: "现场水是机房冷却直接耗掉的水。发电水是为机房供电的电厂（包括水电站的水库）耗掉的水。" },
        { k: "PUE", v: "机房总用电除以 IT 设备用电。1.20 表示服务器每用 1 度电，全楼要用 1.2 度。" },
        { k: "WUE", v: "现场耗水除以 IT 用电，单位是升每度。要留意分子用的是取水还是耗水。" },
        { k: "平均与边际", v: "平均是把一年的总耗水摊到每度电上；边际是指多接一份负荷时，实际多出来的那部分。" },
      ],
    },
  },
  { slot: "ruler" },

  // ---------------------------------------------------------------- 1
  { h: "一瓶和五滴，量的不是同一件事", id: "spread" },
  "先把公开数字摆在一把尺上。上图用对数刻度，从十分之一毫升一直到一升，每向右走一格，数字大十倍。谷歌和 OpenAI 首席执行官奥尔特曼给出的数挤在左边，都是零点几毫升：奥尔特曼 2025 年写道，一次平均的 ChatGPT 提问用电 0.34 瓦时、用水约十五分之一茶匙[^altman]。李鹏飞、任绍磊等人按地点估算的 GPT-3 回答落在 7 到 48 毫升之间[^li]。法国公司 Mistral 把硬件制造也算进去，自家助手一次约 400 词元的回答是 45 毫升[^mistral]。邮件那个数在最右端。",
  { h3: "谷歌的五滴是怎么来的" },
  "谷歌的数最容易核对，因为它的论文把每一步都写出来了。中位提问耗电 0.24 瓦时，由四笔组成：加速器 0.14、主机处理器和内存 0.06、为突发流量待命的机器 0.02、制冷与配电 0.02[^google]。论文还给了一个“通行做法”的数：只量正在计算的芯片，挑利用率最高的机房，得到 0.10 瓦时。两个口径相差 2.4 倍，里面换了两样东西，一是取样的机房，二是算进来的设备。",
  "“中位”这个词在这里有特定意思。研究者没有把所有提问逐条排队取中间那一条，而是先算出每个模型处理一条提问的平均耗电，按这个耗电量把模型从低到高排开，再沿着这条队伍累加各模型的提问量，累计到一半处那个模型的值就是中位数[^google]。长问题和短问题的差别，在第一步就已经被平均掉了。",
  { slot: "waterfall" },
  `水的那一步更短。谷歌用上一年支持大模型的机房的平均耗水强度，每度 IT 用电 1.15 升，乘上分给这条提问的 IT 电量（0.24 减去制冷配电那 0.02），约得 0.25 毫升，和论文公布的 0.26 毫升对得上。${F}这个算法只管机房现场。为这 0.24 瓦时发电时耗掉的水，没有算进去。`,
  "需要说明的是，这篇论文主要关心的是能耗和碳排放，水只占一小节。它同时报告，一年之内同类提问的中位能耗降到原来的三十三分之一，碳足迹降到四十四分之一[^google]。引用它的数字时，日期和产品名应当一起带上。",
  { h3: "李和任的算法：两头都算" },
  "加州大学河滨分校的团队把机房现场和发电两头都算上[^li]。他们假设一条中等长度的回答耗服务器电 4 瓦时，是谷歌中位数的十几倍；发电端用世界资源研究所给美国电网的系数，每度 3.14 升[^wri]；现场强度和 PUE 取微软公布的各地年均值。公式很简单：耗水等于服务器电量乘以现场强度，加上服务器电量乘以 PUE 再乘以发电端强度。",
  "同一个公式放到不同地方，结果差得很远。按他们的表 1，一条回答在爱尔兰约 7.1 毫升，美国平均 16.9 毫升，亚利桑那 29.9 毫升，华盛顿州 47.5 毫升。华盛顿州高，几乎全是因为发电端：那里水电多，世界资源研究所把水库蒸发记在发电上，当地电网每度电的系数超过 9 升。后面几节会回到这一点。",
  "下面的小工具把能耗、边界和地点三项拆开给你拨。同一条“回答”能从 0.002 毫升走到约 47 毫升。尺上只有最右端那封邮件的 519 毫升够不着：那要换任务本身，邮件更长，模型更大。",
  { slot: "rack" },
  `${J}一个“每次回答用多少水”的数字，至少要带四个标签才能引用：什么任务、哪个模型、算没算发电、在哪里和什么时候。缺一个，它就只能用来比较同一套方法量出来的两样东西。`,
  { side: "训练一个模型也要用电用水。李和任估算，在美国的微软机房训练 GPT-3 共耗水约 540 万升，其中现场约 70 万升[^li]。Mistral 的生命周期评估称，Large 2 模型训练加上 18 个月使用，耗水 28.1 万立方米，其中包含硬件制造[^mistral]。两个数的边界不同，不能相减。", title: "训练的水账" },
  { note: "尺上各点来自不同产品、不同任务、不同年份。把它们放在一起，是为了看方法的差别，不能用来给模型排名。引用旧数时请连同日期。", title: "不要拿这张图比产品" },

  "看下一节的数字之前，先猜一个。数据中心耗的水有两处：一处在机房里，冷却时当场蒸发；一处在发电厂和水库，替机房用的电蒸发。讨论大多盯着前一处，因为冷却塔就立在机房旁边。",
  { slot: "guess" },
  "揭晓的三个百分比，分子相同，分母不同。分子是机房现场的 660 亿升；分母里发电那一端，随水库规则从约 2,000 亿升变到约 9,000 亿升。现场的数有一份全国报告直接支撑，发电端的数里藏着一个选择。下一节从直接支撑的那个数讲起。",

  // ---------------------------------------------------------------- 2
  { h: "机房里的水只是小头", id: "site" },
  `美国劳伦斯伯克利国家实验室（LBNL）2024 年底的报告给出了全国的账[^lbnl]。2023 年，数据中心用电约 176 太瓦时（1 太瓦时等于 10 亿度），占全国用电的 4.4%。机房现场直接耗水约 660 亿升，而 2014 年只有 212 亿升。发这些电耗掉的水接近 8,000 亿升，约为现场的十二倍。${E}`,
  { slot: "account" },
  "这本账里，AI 只是一部分。报告按设备拆开看：2023 年，用 GPU 加速的 AI 服务器耗电超过 40 太瓦时，常规服务器接近 60 太瓦时，存储约 16 太瓦时，其余是网络设备和制冷配电[^lbnl]。2017 年时加速服务器还不到 2 太瓦时。这几年涨得最快的是 AI，但电表上最大的部分还不是它。",
  { h3: "水在机房里去了哪儿" },
  "服务器用掉的电几乎全部变成热。热要么交给空气，要么交给水。冷却塔的办法是让一部分水蒸发：按常温下水的汽化热，蒸发 1 升水大约带走 0.67 千瓦时的热。换句话说，如果 1 度电产生的热全靠蒸发带走，要用掉约 1.5 升水；实际的塔还要排掉一部分浓缩了盐分的水，再补新水，用得更多。",
  "蒸发掉的水离开了本地水系，这是耗水。排回河里或污水厂的那部分不算耗水，但算取水。机房的进水总表量的是取水，通常大于耗水。两家公司公布的“每度电用多少水”，可能一家用取水做分子，另一家用耗水，后文会看到具体的例子。",
  "风冷机房几乎不蒸发水，代价是风扇和压缩机多耗电，天越热越费电。LBNL 按冷却方式模拟了各类机房的 PUE 和现场耗水强度[^lbnl]。大型机房里，液冷加干冷器的现场耗水接近零，PUE（1.09）还略低于用冷却塔做水侧节能的方案（1.12，约 2.2 升每度 IT 电），两头都占优。冷却塔能换到电，是对上干冷器加绝热（PUE 1.20，0.23 升）这类方案：PUE 低 0.08，每度 IT 电多耗约 2 升水。小型和中型机房里，水冷机组比风冷机组省电明显得多，代价是每度 IT 电多耗近 3 升水。",
  { slot: "systems" },
  `报告还预计，随着大型机房和液冷增多，全美机房的平均 PUE 会从 2014 年的 1.6、2023 年的 1.4 降到 2028 年的 1.15 到 1.35；现场耗水强度则从每度 0.36 升左右升到 0.45 到 0.48 升[^lbnl]。${E}省电和省水在这里朝相反方向走。`,
  { h3: "发电端：燃料之间差几个数量级" },
  "发电端的账更大，而且随燃料差得很远。美国国家可再生能源实验室的 Macknick 等人汇总文献，给出各类发电的耗水中位数[^macknick]。带冷却塔的煤电和核电约 2.6 升每度；带冷却塔的燃气联合循环约 0.8 升，直流冷却的约 0.4 升，干冷的不到 0.01 升；风电和光伏接近零。水电的中位数是 17 升每度，范围从 5 升到 68 升，前提是把水库表面的全部蒸发都记给发电。",
  { slot: "fuels" },
  "这张图里，水电的中位数约是带冷却塔的煤电、核电的 6.5 倍，是带冷却塔燃气联合循环的 20 倍以上；它的范围本身就超过一个数量级。它决定了很多地区的总账，也带出下一节的问题：那些水，真的是发电用掉的吗？",

  // ---------------------------------------------------------------- 3
  { h: "水库的蒸发，记给谁", id: "reservoir" },
  "大坝很少只为发电。防洪、灌溉、城市供水、航运、养鱼和旅游常常共用一座水库。水面每天在太阳下蒸发，这些水没有流进任何一台水轮机，却总要有人认。认多少，取决于一条人定的规则。",
  { h3: "一座水库，八个答案" },
  "挪威学者 Bakken 等人用印度戈达瓦里河上的 Sri Ram Sagar 工程做了示范[^bakken]。水库面积 453 平方公里，每年蒸发约 7.7 亿立方米水；电站装机 36 兆瓦，每年发电约 2.4 亿度。他们换了八种分摊办法。全部记给第一用途饮水，发电耗水是零；全部记给发电，是每度 3,248 升；按用水量分、按工程投资分、按经济收益分，落在 334 到 3,121 升之间。",
  { slot: "bakken" },
  "这八个数没有一个是测量出来的。测量能告诉我们水库一年蒸发了多少立方米，测不出其中有多少“属于”电。同一篇综述还收集了大量单站估计，最高的是埃及阿斯旺大坝，每度 6,250 升；作者指出，很多极高的值来自水面本身就很大的水库，有的原本就是天然湖泊[^bakken]。",
  { h3: "按经济收益分" },
  "美国阿贡国家实验室的 Lee 等人选了经济收益这条路[^lee]。他们按水库的装机大小和用途数目给出分摊系数：只发电的水库承担全部蒸发；一座装机超过 500 兆瓦、有四种以上用途的水库，发电只承担 13%。下面是这套系数。",
  { slot: "allocation" },
  `照这套办法，全美水电的耗水系数从每度 63.8 升降到 16.8 升；在多用途水库里，发电一共只认下 23% 的蒸发。${E}即便如此，它仍是热电厂平均 1.25 升的十三倍。多用途水库的发电量占美国水电的三分之二，却占了发电水库蒸发量的 96%，所以分不分摊，全国数字差得很大。`,
  "蒸发量本身也是估出来的。Lee 等人用 2010 到 2015 年气象站蒸发皿的观测，乘以 0.75 的折算系数推出湖面蒸发，再乘上大坝清单里的水库面积，然后减去建坝前这片土地本来就有的蒸散，得到的是净耗水[^lee]。蒸发皿和大水面的差别、清单里面积的精度，都会带进结果。",
  { side: "建坝以前，这片土地上的河流和植被本来就在蒸发。严格的“净耗水”应当减去建坝前的部分。本文用的 Lee 等系数已经减过，是净值；许多其他公开数字是毛值，两者不能直接比。Bakken 等发现，在能比较的三项研究里，净值只有毛值的 12% 到 60%[^bakken]。", title: "毛蒸发和净蒸发" },
  "数据中心研究里的规则也不统一。弗吉尼亚理工和 LBNL 的 Siddik 等人 2024 年发布的逐小时数据，把蒸发记给水库的第一用途：第一用途是发电的水库，蒸发全记给电；否则一点不记[^siddik24]。LBNL 报告里美国数据中心的 4.52 升，用的就是这套数据。作者同时给出两端的情形：在各电网之间调入调出的电里，全部记给电约每度 26 到 30 升，按第一用途约 9 到 12 升，一点不记约 1 到 2 升（从原图读出）。",
  "他们 2021 年对全美数据中心的估计同样敏感：改变蒸发记账方式，数据中心的平均耗水强度在每度 3.25 到 12 升之间变动，基线取 7.1 升；水电只占用电的约 11.5%，却占间接用水的近七成[^siddik21]。",

  { h3: "如果不挑规则呢" },
  "到这里，每个数都要先指定一条规则才算得出来。换一种做法：承认我们不知道哪条规则对，把三条都当作可能，再把水电蒸发系数本身的不确定性放进去，反复抽样。抽样是处理不确定性的常用办法，抽得越多，结果通常越稳。",
  { slot: "draws" },
  `抽几次试试。开头几次忽左忽右；抽到几千次，直方图的轮廓定下来了，但它很宽，而且分成几团颜色。把记账规则固定住，分布立刻收窄；把蒸发系数固定住，只剩三根柱子。${S}`,
  "两种不确定性的性质不同。蒸发系数可以靠更好的测量缩小：更准的水面蒸发、更细的逐坝数据。规则的分歧靠测量缩不掉，只能靠约定。把两者合成一个“误差范围”写给读者，读者会以为只要再测准一些，答案就出来了。",

  // ---------------------------------------------------------------- 4
  { h: "换一条规则，排名就换", id: "rules" },
  "Lee 等人按北美电力可靠性委员会（NERC）的八个区域给出了水电系数和发电结构[^lee]。我们用同一套表做了三种算法：水库蒸发全部记给发电；按原文的经济收益分摊；一点不记。美国电网平均每度电耗水分别是 5.15 升、2.18 升和 1.12 升。中间那个是原文结果，另外两个是本文换算。",
  { slot: "rules" },
  "换算的办法很简单。某区域的电网系数，等于热电等部分加上水电份额乘水电系数。原表给了分摊后的水电贡献和分摊后的水电系数，两者相除得到水电在发电量里的份额；把系数换成不分摊的值，或换成零，再加回热电部分，就得到另外两种结果。",
  "看各区域的名次更清楚。一点不记时，西部电网（WECC）在八个区域里第三省水；全部记给发电时，它掉到第七。中东部（RFC）反过来，从第六升到第二。得克萨斯（TRE）几乎没有水电，水电只占发电的 0.2%，可它那几座水库每发一度电摊到的蒸发极高：不分摊时水电系数是 5,627 升每度。结果全记时它仍排在最后。东北部（NPCC）的水库蒸发最少，不分摊也只有 1.2 升。",
  "得州的数字为什么这么极端？Lee 等的解释是：发电量取决于过水量，而不是水库大小。一些以防洪、供水为主的水库面积很大，发电机组却很少开，分母很小，系数就很大[^lee]。这样的数字算术上没错，但用它来评价“用电耗了多少水”很勉强。",
  `${J}所以，跨地区比较水强度，必须先说清水库规则。两个团队各自合理的选择，能让同一座机房的“间接水”相差好几倍。LBNL 的 4.52 升来自另一套数据和第一用途规则，不能和这里的三个数直接比大小[^lbnl]。`,

  // ---------------------------------------------------------------- 5
  { h: "同一套设备，换规则换胜负", id: "duel" },
  "回到开头那两座机房。甲用风冷干冷器，PUE 1.35，现场每度 IT 电耗水 0.02 升。乙带冷却塔，PUE 1.20，现场 0.70 升。两边 IT 负载都是 1 兆瓦，全年运行。甲省现场水，但要多买电，多买的电在别处耗水。总账等于现场水，加上总用电乘以发电端系数。",
  "两边打平的发电端系数很好算：现场水的差除以 PUE 的差，即（0.70 − 0.02）÷（1.35 − 1.20），约 4.53 升每度。低于它，风冷更省水；高于它，冷却塔更省水。下图把这条分界画出来，你可以拖动两套方案。",
  { slot: "phase" },
  `把上一节的三个系数代进去。蒸发一点不记（1.12 升）：风冷每年少耗约 4,480 立方米。按用途分摊（2.18 升）：风冷少耗约 3,090 立方米。全部记给发电（5.15 升）：冷却塔少耗约 810 立方米。西部电网全部记账是每度 9.28 升，冷却塔优势更大；同一个西部电网一点不记是 0.81 升，风冷稳赢。${S}`,
  "这组参数是特意挑在分界附近的：现场水差 0.68 升，PUE 差 0.15，接近部分时间开湿式冷却的混合方案。换成 LBNL 的中位数，结论会不一样。中型机房里风冷机组对水冷机组，打平点约 9.1 升每度，只有西部和得州在“全记”规则下超过它。大型机房里，干冷器加绝热对冷却塔水侧节能的打平点约 24 升每度，风冷机组的风侧节能加绝热对它约 43 升，任何一种规则下都是这两种省水方案总耗水更少；液冷加干冷器两头都占优，没有打平点[^lbnl]。",
  "所以胜负会不会翻转，要看两套方案的差距长什么样：干冷方案多费的电越多、省下的现场水越少，规则的影响就越大。凡是写着“换成某种冷却能省水”的结论，应当同时写出它假设的发电端系数和水库规则。",
  { note: "PUE 和现场耗水随气候、季节和负载变化。本节的数值是为了说明分界怎样移动而设的假想组合。真实选址要按当地全年逐时气象和实际供电来源计算。", title: "这是情景，不是实测" },

  { h3: "换成一个真实的决定" },
  "分界线画出来容易，落到一个地方，就要回答谁来承担。下面把问题放进一个缺水的小镇。参数沿用前面两座机房，规模放大一百倍，再加一个再生水的选项。",
  { slot: "council" },
  `选哪一个都有人付账。风冷把水留在镇上，代价是一年多用约 1.3 亿度电，相当于一万两千户左右美国家庭的用量[^eia]，远处电厂和水库的水照样在耗。自来水冷却塔最省电，压力落在居民的供水上：按 USGS 的公共供水人均生活用水（每天 82 加仑，约 310 升）[^usgs]，5 万人的镇居民生活用水一年约 566 万立方米（不含工商业和公共用水），这座塔一年蒸发约 61 万立方米，相当于它的一成多。再生水看起来两全，实际是把本来回到河里的水蒸发掉了。${S}`,
  "真实的镇议会还要问三件这里没算的事：旱年的取水上限写进了谁的合同；机房能不能在限水期切换到干冷运行；这些再生水是否早已许诺给了别的用户。三个问题都不需要先知道哪条水库规则正确，就能在今天问清。",

  // ---------------------------------------------------------------- 6
  { h: "平均的一度电，不是多用的那一度", id: "marginal" },
  "前面所有的系数都是平均值：把一个电网全年发电耗的水，摊到每一度电上。它回答的是责任问题：现有的水耗里，数据中心该认多少。",
  "建一座新机房时要问的是另一件事：因为它多出来的这些电，哪里会多蒸发多少水。水电在这里很特别。多数水库式和径流式水电一年能发多少，由来水决定，和接不接一座机房关系不大；多出来的需求通常要靠能随叫随到的电厂。美国环保署估算节电效果的工具 AVERT，就把风、光、径流水电一类当作“必须接收”的电源：出力由天气和河流决定，负荷变化时跟着调的主要是化石燃料机组[^avert]。",
  { slot: "dispatch" },
  `在美国西北电力池，水电占净发电量 38.7%，燃气 24.8%，煤 16.4%[^egrid]。平均数里水电的蒸发占了大头；可是多接一兆瓦负荷，短期内多开的多半是燃气机组，按 Macknick 的中位数，带冷却塔的联合循环每度约 0.8 升[^macknick]。用这个数重算两座机房，风冷每年少耗约 4,900 立方米，和“全部记给发电”的结论正好相反。${E}`,
  `${J}两本账各有用处，混在一起就会出错。写年报、分责任，用平均口径，并写明水库规则。比较选址和冷却方案，用新增负荷会调动的机组，再加上长期会为这些负荷新建的电源。后一项最难，因为那些电厂还没建起来。`,
  "这里还有一层常见的混淆。企业买“绿电”合同，账面上可以把用电记成风电或光伏；可是在合同之外，电网的实际调度并不会因此改变。LBNL 的估算按机房所在平衡区的实际发电结构计，不计购电合同，也不计机房自备电源[^lbnl]。水的账比碳的账更难用合同搬走：水是在某一座电厂、某一座水库里蒸发的。",
  { h3: "一个地点能把平均值拉多远" },
  "地点平均值还会被一两个地点拉动。荷兰研究者 de Vries-Gao 把 Meta 公布的 13 个美国数据中心用电量，逐一乘上当地电网的耗水系数[^devries]。俄勒冈州 Prineville 一处占样本电量的 13%，却占估计发电耗水的 42%。把这一行从表里拿掉，样本的加权平均从每度 3.50 升降到 2.34 升。反过来去掉得克萨斯州的 Fort Worth，平均值上升。Prineville 的系数是 Fort Worth 的十六倍。",
  { slot: "sites" },
  "这张表里的水都是估出来的，没有一个来自机房的水表，也没有说明发电端按什么规则记水库。它同样不能说明搬家能省多少：工作量搬走了，接手地点的电网要多发电，又回到了上一段的问题。",

  // ---------------------------------------------------------------- 7
  { h: "同一升水，代价不同", id: "place" },
  "升可以相加，缺水的代价不能。丰水河段多蒸发一百万升，和旱季靠地下水的小城多蒸发一百万升，后果相差很远。国际能源署把已识别的 AI 专用数据中心容量叠到水压力地图上：约 34% 位于基线水压力高或极高的地区[^ieap]。分母是兆瓦，数据里没有冷却方式，所以推不出那些地方实际蒸发了多少水。",
  { slot: "stress" },
  "放到全球看，国际能源署估计数据中心相关耗水约三分之二来自一次能源供应和发电，约四分之一来自机房直接冷却，其余来自芯片制造[^ieap]。地方尺度又是另一番样子。弗吉尼亚州 2024 年的一项立法审查发现，数据中心只占全州取水的不到 0.5%，可是在审查的六家供水公司之一里，它占到用水量的 21%（不含再生水）[^ieap]。全州总量会掩盖单个供水系统的压力。",
  "水也开始影响项目审批。2024 年，智利一家环境法院部分撤销了谷歌 Cerrillos 数据中心项目的批准，要求环评计入气候变化对可用水量的影响；公司此前已提出把水冷塔换成风冷机组[^ieap]。",
  { h3: "达尔斯：一座小城的账" },
  `俄勒冈州的达尔斯（The Dalles）是一个更小的现场。这座小城里，谷歌的数据中心 2012 年用掉全市供水的约 12%；2024 年，它在当地的三处数据中心用掉约三分之一，每天约一百万加仑[^opb]。当地媒体和环保组织转引的市政记录显示，用水从 2012 年的 1.04 亿加仑增到 2024 年的 4.34 亿加仑（二手转述，未说明是取水还是耗水）。谷歌环境报告列出达尔斯 2024 年取水 4.611 亿加仑、耗水 3.614 亿加仑[^genv]。${F}市政府正计划从胡德山国家森林一带多引水；市方称扩容是因为人口增长，并非为了谷歌，OPB 对这一解释提出质疑[^opb]。`,
  { slot: "dalles" },
  "达尔斯也在西北电力池里，那里的电大量来自哥伦比亚河的水电。按平均口径、全记规则，当地机房的“间接水”会显得很大；按边际口径，多用的电又更可能来自燃气。可对这座城市的居民来说，这两个数都不如现场取水要紧：那是从他们自己的水源里拿走的。",
  `${J}对本地居民来说，全国平均系数没有意义。要看的是枯水月里这家机房占本地供水的多少，替代水源是什么，扩建会不会改变水价和取水许可。这几项，公开资料里大多缺着。`,

  // ---------------------------------------------------------------- 8
  { h: "能查账的地方很少", id: "visible" },
  "国际能源署 2026 年的展望是：全球数据中心用电从 2025 年约 485 太瓦时增到 2030 年约 950 太瓦时；2025 年总用电增长 17%，其中专为 AI 建的数据中心增长 50%[^ieak]。LBNL 预计美国数据中心到 2028 年用电 325 到 580 太瓦时，占全国用电的 6.7% 到 12%；仅超大规模机房的现场耗水就可能达到 600 亿到 1,240 亿升，而 2023 年全部机房是 660 亿升[^lbnl]。",
  "用电在涨，水账跟着涨，全球 AI 的总耗水有人估过：de Vries-Gao 估计 2025 年在 3,100 亿到 7,600 亿升之间[^devries]；李和任此前估计 2027 年为 3,800 亿到 6,000 亿升[^li]。这两组数都依赖对 AI 总用电和耗水强度的假设，同样受水库规则影响。能逐年复核的记录很少。",
  `爱尔兰是少见的例外。中央统计局按电表识别数据中心，逐年发布[^cso]：2015 年 1,240 吉瓦时，占全国计量用电的 5%；2025 年 7,663 吉瓦时，占 23%。十年间全国计量用电多了约 8,400 吉瓦时，其中约四分之三来自数据中心。${F}这本账里只有电，没有水。统计局也提醒，数据中心没有现成的行业标签，名单会随新设施和复核修订。`,
  { slot: "ireland" },
  "运营商披露的东西各不相同。微软称亚利桑那西谷最新的 AI 数据中心冷却将不用水，只有员工生活用少量水[^ops]。谷歌则按机房公布水量：芬兰哈米纳机房抽芬兰湾海水冷却、向当地供热，2024 年取水 300 万加仑、排水 270 万、耗水 30 万（不含海水）[^genv]。所引微软页面没有给出可以比较的取水、耗水序列。",
  "公开数据在改善。欧盟要求 IT 装机功率 500 千瓦以上的数据中心申报能耗、用水、余热以及 PUE 和 WUE；美国一些州开始在大型负荷的审批里要求披露[^ieap]。可是指标的定义还不一致：国际能源署对照各家公开做法发现，谷歌的 WUE 分子用耗水，微软、亚马逊和 Meta 用取水。亚马逊举例说，按它的冷却假设，以耗水计的 0.56 升每度换成以取水计是 0.84 升，高出五成[^ieap]。",

  // ---------------------------------------------------------------- 9
  { h: "一张水标签应当写什么", id: "label" },
  `${J}食品包装上写着每份多少、含什么、按什么算。AI 用水的数字也需要这样一张标签。下面是一个建议：任何单次回答或单座机房的水数字，旁边应当列出这几项。`,
  "读到这里，可以回头检验几句话。下面放着六个说法，换一换边界和水库规则，看哪几句站得住。",
  { slot: "claims" },
  `六句话里，没有一句在所有设置下都成立。“机房用掉一半以上的水”只在只算现场时成立，“一年超过 5,000 亿升”在本图的三种换算里只在水库全记时成立（LBNL 按第一用途规则的发电端约 8,000 亿升，连现场约 8,660 亿升，同样超过），“得州比西部省水”只在分摊时成立。每一句话都默默带着一套设置，引用时把设置写出来，争论就能落到实处。${J}`,
  { slot: "label" },
  "写全这些不会让数字变小，但会让它能被检查。读者能看出两条新闻为什么打架；做选址的人能分开责任账和决策账；做冷却设计的人能知道自己的结论在哪条规则下成立；监管者可以要求同一张表，比较不同公司时不再比定义。",
  "看到下面几种说法时，值得多问一句：",
  { list: [
    "<b>“每次回答只要几滴水”</b>：算发电了吗？只算现场的数常小几倍到十几倍。",
    "<b>“水电地区的机房最费水”</b>：水库蒸发按什么规则记？全记和分摊能差两到四倍。",
    "<b>“换一种冷却就能省水”</b>：多用的电从哪来，按平均系数还是按新增机组算？",
    "<b>“数据中心只占全国用水的零点几”</b>：在它所在的供水系统里，枯水月占多少？",
  ] },

  // ---------------------------------------------------------------- after
  { h: "局限", id: "limits" },
  "本文不做新的测量，全部数字来自公开报告、论文和官方统计，各自的年份、模型和边界不同。美国以外的资料少得多，中国的数据中心和水库没有纳入，因为没有找到可以逐项核对的公开序列。",
  "三种水库规则的换算用的是 Lee 等 2018 年论文里的区域表：蒸发按 2010 到 2015 年蒸发皿数据估算并扣除建坝前的蒸散（净值，不能和毛值数字直接比），发电结构为论文所取年份，和今天的电网不同；区域内部差异很大。换一套数据，绝对值会变。排名是否同样洗牌，应当用逐平衡区数据再检验。",
  "两座机房是假想情景，PUE 和现场耗水取常见量级，没有逐时气象。边际机组按“短期内主要调动燃气”处理，这是简化：有的电网边际是煤，有的时段水电会调峰；长期看，新增需求还会带来新建电源。",
  "每次回答的小工具按公开假设做线性换算，没有考虑批处理、缓存、模型版本和回答长度的分布。报纸那个邮件估计、USGS 的人均用水和达尔斯的市政年水量只读到二手转述；国际能源署 2026 年的总量数字经二手资料核对，原文页面拒绝自动读取。开场的三维场景是示意，不对应任何具体工厂、机房或水库。",
  { h: "我的判断", id: "judgment" },
  "AI 的水账里，最值得公众盯住的是两件事：缺水地方的枯水月，以及新增负荷到底由什么电源供应。单次回答几毫升的争论传得快，却很难推动任何一个选址决定。",
  "水库规则应当和数字一起公布。我的倾向是：责任账按水库的经济用途分摊，同时给出全部记账和完全不记两个端点；决策账按新增负荷会调动和会新建的电源计算。这是作者的选择，不是唯一合理的做法。",
  "最后一句给读者：下次看到“一瓶”或“五滴”，先找它的标签。找不到，就当它还没有算完。",
  { h: "复算", id: "calc" },
  "下面几行是本文自己做的换算，照着算一遍即可核对。更完整的输入在下载页。",
  { table: {
    head: ["项目", "算式", "结果"],
    num: [2],
    rows: [
      ["发电端水（美国 2023）", "176 × 10⁹ kWh × 4.52 L/kWh", "约 7,955 亿升"],
      ["现场平均强度", "66 × 10⁹ L ÷ 176 × 10⁹ kWh", "0.375 L/kWh"],
      ["谷歌现场水", "(0.24 − 0.02) Wh × 1.15 L/kWh", "0.253 mL"],
      ["两机房打平系数", "(0.70 − 0.02) ÷ (1.35 − 1.20)", "4.53 L/kWh"],
      ["西部电网，蒸发全记", "0.81 + (2.73 ÷ 12.6) × 39.1", "9.28 L/kWh"],
      ["美国电网，蒸发全记", "1.12 + (1.06 ÷ 16.8) × 63.8", "5.15 L/kWh"],
      ["爱尔兰占比（2025）", "7,663 ÷ 32,986", "23.2%"],
    ],
    caption: "输入与公式可在下载页的 JSON 文件里逐项复核。",
  } },
  { h: "资料与出处", id: "sources" },
  "注释按正文引用顺序排列，给出页码或表号；从图上读出的数在注释或正文里注明。",
];

const en: Block[] = [
  { h: "Opening", id: "start" },
  "How much water does one question to an AI use? In 2025 two answers circulated at once. Google reported that a median text prompt in its Gemini apps consumes 0.26 millilitres, about five drops[^google]. A newspaper estimate put a 100-word email written by GPT-4 at 519 millilitres, more than a bottle[^wapo]. The two differ about two thousandfold.",
  "They do not measure the same thing. One counts only the data centre; the other seems to include power generation. One is a short prompt, the other an email, and they assume very different amounts of electricity. Once a number leaves its source, the qualifications drop off. Only “five drops” and “a bottle” remain, each passed around by its own camp: one says AI barely uses water, the other that every chat pours out a bottle.",
  "This study follows the current backwards: from transistor to chip, to hall, to grid, all the way to the reservoir behind a power station. Three choices along the way decide the final number: where the boundary is drawn; who is charged with what a reservoir evaporates; and whether we ask about the average kilowatt-hour or the extra one a new data centre draws. Changing the first two moves the figure by tens of times. Changing the third can reverse the conclusion.",
  `An example you can recompute. Two hypothetical 1 MW halls, one air-cooled, one with a cooling tower. Charge all the reservoir evaporation behind the US grid to power and the tower hall consumes about 810 m³ less a year. Share the evaporation among each reservoir's uses and the air-cooled hall consumes about 3,090 m³ less. Same equipment, different winner. ${s}`,
  "Numbers here come in four kinds, marked apart: records, read off meters or published accounts; estimates, produced by models; scenarios, conditions set for comparison; and judgments, the author's own. Readers can trust one kind and not another.",
  {
    explainer: {
      tag: "Before reading",
      title: "Five terms that keep coming back",
      items: [
        { k: "Withdrawal and consumption", v: "Withdrawal is water taken from rivers, lakes, the ground or a town supply. Consumption is the part that does not return to the local water cycle, mostly by evaporating." },
        { k: "Site water and power water", v: "Site water is consumed cooling the data centre itself. Power water is consumed by the plants that supply it, hydro reservoirs included." },
        { k: "PUE", v: "Total facility electricity over IT electricity. 1.20 means the building uses 1.2 kWh for every kWh the servers use." },
        { k: "WUE", v: "Site water over IT electricity, in litres per kWh. Check whether the numerator is withdrawal or consumption." },
        { k: "Average and marginal", v: "Average spreads a year's water over every kWh. Marginal is what extra load actually adds." },
      ],
    },
  },
  { slot: "ruler" },

  { h: "A bottle and five drops measure different things", id: "spread" },
  "Put the public figures on one ruler. The chart uses a logarithmic scale from a tenth of a millilitre to a litre: each step right is ten times larger. Google and OpenAI's Sam Altman sit at the left with a few tenths of a millilitre; Altman wrote in 2025 that an average ChatGPT query uses 0.34 Wh and about a fifteenth of a teaspoon of water[^altman]. Estimates for a GPT-3 answer by Pengfei Li, Shaolei Ren and colleagues run from 7 to 48 mL by location[^li]. Mistral, counting hardware manufacture too, reports 45 mL for a 400-token answer from its assistant[^mistral]. The email sits at the far right.",
  { h3: "Where Google's five drops come from" },
  "Google's figure is the easiest to check, because its paper writes out every step. The median prompt uses 0.24 Wh: 0.14 in accelerators, 0.06 in host processors and memory, 0.02 in machines held idle for spikes, 0.02 in cooling and power delivery[^google]. The paper also gives the figure computed the common way, metering only the working chips in the busiest sites: 0.10 Wh. The 2.4-fold gap changes two things at once, the sites sampled and the equipment counted.",
  "“Median” has a particular meaning here. The researchers did not line up every prompt and take the middle one. They computed each model's average energy per prompt, ranked the models by that figure, then added up prompts along the ranked list; the model serving the 50th-percentile prompt gives the value[^google]. Long and short questions were already averaged away in the first step.",
  { slot: "waterfall" },
  `The water step is shorter. Google multiplies the IT energy attributed to the prompt (0.24 less the 0.02 of cooling and power) by the previous year's average water intensity of the sites serving large models, 1.15 L per IT kWh, giving about 0.25 mL, consistent with the published 0.26. ${f} It covers the data centre only. The water consumed to generate the 0.24 Wh is not in it.`,
  "The paper is mainly about energy and carbon; water gets one short section. It also reports that within a year the median energy of the same kind of prompt fell to a thirty-third, and its carbon footprint to a forty-fourth[^google]. Quote its numbers with their date and product.",
  { h3: "Li and Ren: count both ends" },
  "The team at the University of California, Riverside counts both the site and the power[^li]. They assume 4 Wh of server energy for a medium-length answer, more than ten times Google's median; take the World Resources Institute's factor for US electricity, 3.14 L/kWh[^wri]; and use Microsoft's annual site intensity and PUE for each region. The formula is simple: server energy times site intensity, plus server energy times PUE times the power intensity.",
  "One formula, very different places. In their Table 1 an answer is about 7.1 mL in Ireland, 16.9 mL on the US average, 29.9 mL in Arizona and 47.5 mL in Washington State. Washington is high almost entirely because of power: it has much hydro, the World Resources Institute charges reservoir evaporation to generation, and its grid factor there exceeds 9 L/kWh. Later sections return to this.",
  "The tool below lets you turn three assumptions: energy, boundary and location. One “answer” runs from 0.002 mL to about 47 mL. Only the 519 mL email at the far right of the ruler stays out of reach; for that the task itself must change, to a longer email and a bigger model.",
  { slot: "rack" },
  `${j} A water-per-answer figure needs at least four labels before it is quoted: which task, which model, whether generation counts, and where and when. Missing any, it can only compare two things measured the same way.`,
  { side: "Training uses power and water too. Li and Ren estimate that training GPT-3 in Microsoft's US data centres consumed about 5.4 million litres, some 700,000 of them on site[^li]. Mistral's life-cycle assessment puts training Large 2 plus 18 months of use at 281,000 m³, hardware included[^mistral]. The boundaries differ, so the two cannot be subtracted.", title: "The water of training" },
  { note: "The points on the ruler come from different products, tasks and years. They are plotted together to show differences of method, not to rank models. Quote old figures with their dates.", title: "Do not use this chart to compare products" },

  "Before the next section's numbers, a guess. A data centre's water goes in two places: in the hall, evaporated by its cooling, and at power stations and reservoirs, evaporated on its behalf. Most talk is about the first, because the towers stand next to the building.",
  { slot: "guess" },
  "The three percentages share a numerator and differ in the denominator. The numerator is the 66 billion litres evaporated on site; the generation side of the denominator runs from about 200 to about 900 billion litres as the reservoir rule changes. A national report supports the site figure directly; the other one carries a choice inside it. The next section starts with the direct one.",
  { h: "The water in the hall is the smaller part", id: "site" },
  `Lawrence Berkeley National Laboratory's report of late 2024 gives the national account[^lbnl]. In 2023 US data centres used about 176 TWh (1 TWh is a billion kWh), 4.4% of the country's electricity. They consumed about 66 billion litres on site, up from 21.2 billion in 2014. Generating their electricity consumed nearly 800 billion litres, about twelve times as much. ${e}`,
  { slot: "account" },
  "AI is only part of this account. Split by equipment, GPU-accelerated AI servers used more than 40 TWh in 2023, conventional servers nearly 60, storage about 16, and the rest went to networking and cooling[^lbnl]. In 2017 accelerated servers used under 2 TWh. AI grew fastest, but it is not yet the largest part of the meter.",
  { h3: "Where the water goes in the hall" },
  "Almost all the electricity a server uses becomes heat, handed to air or water. A cooling tower's method is to evaporate part of the water: at room temperature, evaporating a litre carries off about 0.67 kWh of heat. So if the heat from one kWh left by evaporation alone, it would take about 1.5 L; a real tower also blows down water that has grown salty and replaces it, using more.",
  "What evaporates leaves the local system: consumption. What goes back to a river or sewer is not consumption but still withdrawal. A hall's intake meter measures withdrawal, usually larger than consumption. Two companies' “water per kWh” may put withdrawal in one numerator and consumption in the other, as a concrete case below shows.",
  "Air-cooled halls evaporate almost nothing, but their fans and compressors use more power, the more so the hotter it is. LBNL modelled PUE and site water intensity for each kind of cooling[^lbnl]. Among large sites, liquid cooling with dry coolers uses nearly no water and also has a slightly lower PUE (1.09) than a waterside economiser with towers (1.12, about 2.2 L per IT kWh), so it wins on both counts. Towers do buy power against options such as dry coolers with adiabatic assist (PUE 1.20, 0.23 L): 0.08 lower in PUE for about 2 L more water per IT kWh. In small and mid-size halls, water-cooled chillers save far more power than air-cooled ones, at a cost of nearly 3 L per IT kWh.",
  { slot: "systems" },
  `The report also expects the national average PUE to fall from 1.6 in 2014 and 1.4 in 2023 to between 1.15 and 1.35 by 2028 as large halls and liquid cooling spread, while site water intensity rises from about 0.36 L/kWh to 0.45–0.48[^lbnl]. ${e} Saving power and saving water move in opposite directions here.`,
  { h3: "Power: orders of magnitude between fuels" },
  "The power side is larger and depends heavily on fuel. Macknick and colleagues at the National Renewable Energy Laboratory pooled the literature[^macknick]. Coal and nuclear with cooling towers consume about 2.6 L/kWh; gas combined cycle with towers about 0.8, once-through about 0.4, dry-cooled under 0.01; wind and solar close to nothing. Hydro's median is 17 L/kWh, with a range of 5 to 68, on condition that all evaporation from the reservoir surface is charged to power.",
  { slot: "fuels" },
  "Hydro's median is about 6.5 times that of coal or nuclear with towers and more than 20 times that of a gas combined cycle with a tower, and its range alone spans more than an order of magnitude. It decides the total in many regions, and raises the next question: is that water really used to make electricity?",

  { h: "Who is charged with a reservoir's evaporation", id: "reservoir" },
  "Dams are seldom built for power alone. Flood control, irrigation, town supply, shipping, fisheries and recreation often share one reservoir. Its surface evaporates under the sun every day. None of that water passes a turbine, yet someone has to carry it. How much is a matter of a rule that people choose.",
  { h3: "One reservoir, eight answers" },
  "Bakken and colleagues in Norway showed this with the Sri Ram Sagar project on India's Godavari River[^bakken]. The reservoir covers 453 km² and evaporates about 770 million m³ a year; the plant is 36 MW and makes about 240 GWh a year. They tried eight ways of dividing the water. Charge it all to the first use, drinking water, and power consumes nothing; all to power, and it is 3,248 L/kWh; divide by water use, investment or economic return and it falls between 334 and 3,121.",
  { slot: "bakken" },
  "None of the eight is a measurement. Measurement can say how many cubic metres a reservoir evaporates in a year, not how many of them “belong” to electricity. The same review collects many single-plant estimates; the highest, Egypt's Aswan, is 6,250 L/kWh. The authors note that many extreme values come from very large water surfaces, some of them natural lakes to begin with[^bakken].",
  { h3: "Dividing by economic benefit" },
  "Lee and colleagues at Argonne took economic benefit[^lee], with shares set by plant size and the number of purposes: a reservoir used only for power carries all its evaporation; one over 500 MW with four or more purposes charges power only 13%.",
  { slot: "allocation" },
  `Applied nationally, hydro's factor falls from 63.8 to 16.8 L/kWh, and power carries only 23% of the evaporation of multipurpose reservoirs. ${e} It is still thirteen times the thermal average of 1.25. Multipurpose dams make two-thirds of US hydropower but account for 96% of the evaporation of reservoirs that generate, so sharing or not moves the national figure a great deal.`,
  "The evaporation itself is an estimate. Lee and colleagues scaled pan-evaporation readings from 2010–2015 by a coefficient of 0.75 and multiplied by reservoir areas in the national dam inventory, then subtracted the evapotranspiration the land had before the dam, which leaves net consumption[^lee]. The gap between a pan and a lake, and the accuracy of the listed areas, carry into the result.",
  { side: "Before the dam, the land under the reservoir was already evaporating water. Net consumption subtracts that. Lee et al.'s factors, used here, are net; many other published figures are gross, and the two should not be compared directly. Bakken and colleagues found that in three comparable studies the net figures were only 12 to 60% of the gross[^bakken].", title: "Gross and net" },
  "Data-centre studies do not share one rule either. Siddik and colleagues at Virginia Tech and LBNL released hourly data in 2024 that charge evaporation to each dam's primary purpose: all of it to power where power comes first, none otherwise[^siddik24]. The 4.52 L/kWh for US data centres in LBNL's report uses these data. They also give both ends: for electricity traded between grid regions, about 26 to 30 L/kWh if all is charged, 9 to 12 by primary purpose, 1 to 2 if none (read from their chart).",
  "Their 2021 estimate of US data centres was as sensitive: depending on how evaporation is counted, average water intensity moves between 3.25 and 12 L/kWh, against a baseline of 7.1. Hydro supplied only about 11.5% of the electricity yet nearly 70% of the indirect water[^siddik21].",

  { h3: "What if no rule is picked" },
  "So far every figure needs a rule before it can be computed. Try the other way: admit we do not know which rule is right, treat all three as possible, add the uncertainty in the hydro evaporation figure itself, and draw at random again and again. Sampling is the usual tool for uncertainty, and more draws usually settle things.",
  { slot: "draws" },
  `Draw a few. The first results jump about; after some thousands the histogram holds its shape, but it is wide and falls into bands of colour. Fix the accounting rule and the spread closes at once; fix the evaporation figure and three columns remain. ${s}`,
  "The two uncertainties are different in kind. Better measurement can shrink the evaporation figure: better open-water evaporation, dam-by-dam data. No measurement shrinks the disagreement over the rule; only a convention can. Folding both into one error bar invites the reader to think that a finer measurement would give the answer.",
  { h: "Change the rule and the ranking changes", id: "rules" },
  "Lee and colleagues give hydro factors and generation mixes for the eight regions of the North American Electric Reliability Corporation (NERC)[^lee]. We computed each three ways from their tables: all evaporation to power; their economic shares; none. The US grid average is 5.15, 2.18 and 1.12 L/kWh. The middle figure is theirs; the other two are our recalculation.",
  { slot: "rules" },
  "The method is simple. A region's grid factor is the thermal and other part plus hydro's share times hydro's factor. The tables give hydro's shared contribution and shared factor; dividing one by the other gives hydro's share of generation. Swap in the unshared factor, or zero, and add the other part back.",
  "Ranks show it best. With nothing charged, the western grid (WECC) is third most sparing of eight; with all charged, seventh. The mid-Atlantic and Ohio region (RFC) rises from sixth to second. Texas (TRE) has almost no hydro, 0.2% of generation, but its few reservoirs evaporate so much for each kWh, 5,627 L unshared, that it still comes last when all is charged. The Northeast (NPCC) evaporates least: 1.2 L even unshared.",
  "Why is Texas so extreme? Lee and colleagues explain that output depends on the water passed, not on reservoir size. Some reservoirs built for flood control and supply are large while their generators seldom run; the denominator is small and the factor huge[^lee]. The arithmetic is right, but using it to say how much water electricity consumed is a stretch.",
  `${j} So regions cannot be compared until the reservoir rule is stated. Two reasonable teams can put a data centre's indirect water several times apart. LBNL's 4.52 comes from other data and the primary-purpose rule, and cannot be ranked against these three numbers[^lbnl].`,

  { h: "Same equipment, different winner", id: "duel" },
  "Back to the two halls. A uses dry coolers: PUE 1.35, 0.02 L of water on site per IT kWh. B has a cooling tower: PUE 1.20, 0.70 L. Both run 1 MW of IT load all year. A saves water on site but buys more power, which consumes water elsewhere. The total is site water plus all electricity times the power factor.",
  "The power factor at which they tie is easy: the difference in site water over the difference in PUE, (0.70 − 0.02) ÷ (1.35 − 1.20), about 4.53 L/kWh. Below it the air-cooled hall saves water; above it the tower does. The chart draws the line, and you can move both halls.",
  { slot: "phase" },
  `Put in the three factors. Nothing charged (1.12): the air-cooled hall consumes about 4,480 m³ less a year. Shared (2.18): about 3,090 m³ less. All charged (5.15): the tower hall consumes about 810 m³ less. The western grid with all charged is 9.28 L/kWh, favouring the tower more; the same grid with nothing charged is 0.81, and the air-cooled hall wins outright. ${s}`,
  "These parameters were picked near the line: 0.68 L apart in site water and 0.15 in PUE, like a hybrid that runs wet part of the time. LBNL's medians tell a different story. For mid-size halls, air-cooled against water-cooled chillers tie at about 9.1 L/kWh, which only the West and Texas exceed with all charged. For large halls, against a tower economiser, dry coolers with adiabatic assist tie at about 24 L/kWh and airside economising with adiabatic air-cooled chillers at about 43, so both use less water under any rule; liquid cooling with dry coolers wins on both counts and has no tie point[^lbnl].",
  "Whether the winner flips depends on the gap between the designs: the more extra power the dry option needs and the less site water it saves, the more the rule matters. Any claim that switching cooling saves water should state the power factor and reservoir rule it assumes.",
  { note: "PUE and water use vary with climate, season and load. These are hypothetical values chosen to show how the line moves. A real siting study needs hourly weather and the actual supply.", title: "A scenario, not a measurement" },

  { h3: "Turn it into a decision" },
  "A tie line is easy to draw; in a particular place someone has to carry the cost. Put the question to a small town short of water. The parameters are those of the two halls above, a hundred times larger, with reclaimed water added as a third option.",
  { slot: "council" },
  `Every choice sends a bill to someone. Dry coolers leave the town's water alone at the price of about 130 GWh more power a year, what some twelve thousand American homes use[^eia], and the water still goes at distant plants and reservoirs. Towers on tap water use the least power and put the weight on residents: at the USGS public-supply figure of 82 gallons (310 L) per person per day[^usgs], residents of a town of 50,000 use about 5.66 million cubic metres a year at home (industry and public use excluded), and the towers evaporate about 610,000, a tenth as much again. Reclaimed water looks like both, but it evaporates water that would have returned to the river. ${s}`,
  "A real council would ask three more things the model leaves out: whose contract carries the drought-year withdrawal limit; whether the hall can switch to dry running when water is rationed; and whether the reclaimed water was already promised to someone else. None of them needs the reservoir question settled first.",
  { h: "The average kilowatt-hour is not the extra one", id: "marginal" },
  "Every factor so far is an average: a grid's water for the year spread over its electricity. It answers a question of responsibility: how much of today's consumption is the data centre's.",
  "Building a new hall asks something else: where will the extra electricity it draws evaporate more water, and how much? Hydro behaves oddly here. What most storage and run-of-river plants make in a year is set by inflow, not by whether a data centre connects; extra demand mostly falls to plants that can be called on. The US EPA's AVERT tool, which estimates the effect of saving energy, treats wind, sun and river flow as must-take sources whose output follows nature, while fossil units mostly follow load[^avert].",
  { slot: "dispatch" },
  `In the Northwest Power Pool, hydro supplies 38.7% of net generation, gas 24.8%, coal 16.4%[^egrid]. Hydro's evaporation dominates the average, but an added megawatt, in the short run, mostly runs gas; by Macknick's medians a combined cycle with a tower consumes about 0.8 L/kWh[^macknick]. Recompute the two halls with that and the air-cooled one saves about 4,900 m³ a year, the reverse of the all-charged verdict. ${e}`,
  `${j} Both accounts are useful, and mixing them goes wrong. For reports and responsibility, use averages and state the reservoir rule. For choosing sites and cooling, use the generators new load will move and the plants built for it over time. The last is hardest, because they do not exist yet.`,
  "A common confusion sits here too. A company that buys a “green power” contract can book its use as wind or solar, but the grid's dispatch does not change because of the contract. LBNL's estimate uses the actual mix of each balancing area and ignores purchase contracts and on-site generation[^lbnl]. Water is harder than carbon to move by contract: it evaporates at a particular plant and a particular reservoir.",
  { h3: "How far one site can pull an average" },
  "Averages over places can be pulled by one or two of them. Alex de Vries-Gao multiplied the electricity Meta reports for 13 US data centres by each grid's water factor[^devries]. Prineville, Oregon, is 13% of the electricity and 42% of the estimated power water. Remove its row and the weighted average falls from 3.50 to 2.34 L/kWh; remove Fort Worth, Texas, instead and it rises. Prineville's factor is sixteen times Fort Worth's.",
  { slot: "sites" },
  "All the water in that table is estimated, none read from a data centre's meter, and it does not say how reservoirs are charged. Nor does it show what moving would save: move the work and the receiving grid must generate more, which returns to the question above.",

  { h: "The same litre costs differently", id: "place" },
  "Litres add up; scarcity does not. A million litres evaporated on a full river and a million from a small town's dry-season groundwater have very different consequences. The IEA laid identified AI-dedicated capacity over a water-stress map: about 34% sits where baseline stress is high or extremely high[^ieap]. The denominator is megawatts, and without cooling types the water evaporated there cannot be derived.",
  { slot: "stress" },
  "Worldwide, the IEA attributes about two-thirds of data-centre water consumption to primary energy and power, about a quarter to direct cooling and the rest to chipmaking[^ieap]. Locally it looks different. A 2024 legislative review in Virginia found data centres drew under 0.5% of the state's water but 21% of use at one of the six utilities examined (excluding reclaimed water)[^ieap]. Statewide totals can hide pressure on a single system.",
  "Water has begun to affect permits. In 2024 a Chilean environmental court partly annulled approval of Google's Cerrillos data centre and required the assessment to account for climate change's effect on water availability; the company had already proposed replacing water towers with air-cooled chillers[^ieap].",
  { h3: "The Dalles: one small town's books" },
  `The Dalles, Oregon, is a smaller case. There Google's data centres used about 12% of the city's water in 2012; in 2024 its three local sites used about a third, roughly a million gallons a day[^opb]. City records quoted by local media and campaigners put the rise from 104 million gallons in 2012 to 434 million in 2024 (second-hand, and not said to be withdrawal or consumption). Google's environmental report lists 461.1 million gallons withdrawn and 361.4 million consumed at The Dalles in 2024[^genv]. ${f} The city plans to draw more from the Mount Hood forest; officials say the expansion is for population growth, not for Google, a reason OPB questions[^opb].`,
  { slot: "dalles" },
  "The Dalles is in the Northwest Power Pool, much of whose electricity is Columbia River hydro. Averaged and all charged, the halls' indirect water looks large; at the margin the extra power more likely comes from gas. For residents neither figure matters as much as the intake on site: that water comes out of their own supply.",
  `${j} For residents a national average means nothing. What matters is the hall's share of local supply in the dry months, what else could be used, and whether expansion changes water rates or withdrawal permits. Most of that is missing from public records.`,

  { h: "Few places can check the books", id: "visible" },
  "The IEA's 2026 outlook has data-centre electricity rising from about 485 TWh in 2025 to about 950 TWh in 2030; total demand grew 17% in 2025, that of AI-focused centres 50%[^ieak]. LBNL expects US data centres to use 325 to 580 TWh in 2028, 6.7 to 12% of national electricity, with hyperscale sites alone consuming 60 to 124 billion litres on site, against 66 billion for all data centres in 2023[^lbnl].",
  "Power is rising and water with it. Some have estimated AI's total: de Vries-Gao puts 2025 at 310 to 760 billion litres[^devries]; Li and Ren earlier put 2027 at 380 to 600 billion[^li]. Both rest on assumptions about AI's total power and water intensity, and both are touched by the reservoir rule. Records that can be checked year by year are rare.",
  `Ireland is an exception. Its statistics office identifies data centres from meters and publishes each year[^cso]: 1,240 GWh in 2015, 5% of metered electricity; 7,663 GWh in 2025, 23%. Of about 8,400 GWh of growth in metered demand over the decade, about three-quarters came from data centres. ${f} The account has electricity only, no water. The office also warns that data centres have no ready statistical label, so the list is revised as sites open and are reviewed.`,
  { slot: "ireland" },
  "What operators disclose varies. Microsoft says its newest AI data centres in Arizona's West Valley will use no water for cooling, only a little for staff[^ops]. Google publishes volumes by site: Hamina in Finland, cooled with seawater from the Gulf of Finland and supplying heat to the town, withdrew 3.0 million gallons in 2024, discharged 2.7 million and consumed 0.3 million, seawater excluded[^genv]. The Microsoft page cited gives no withdrawal or consumption series to compare.",
  "Disclosure is improving. The EU requires data centres of 500 kW IT power or more to report energy, water, waste heat, PUE and WUE; some US states now ask for disclosure when approving large loads[^ieap]. But definitions differ. Comparing public practice, the IEA found Google's WUE counts consumption, while Microsoft, Amazon and Meta count withdrawal. Amazon's own example turns 0.56 L/kWh counted as consumption into 0.84 counted as withdrawal, half as much again[^ieap].",

  { h: "What a water label should say", id: "label" },
  `${j} A food label says how much per serving, of what, and on what basis. A water figure for AI needs one too. A proposal: any water figure for an answer or a data centre should list these lines.`,
  "With this in hand, test some sayings. Six are set out below; change the boundary and the reservoir rule and see which stand.",
  { slot: "claims" },
  `None of the six holds under every setting. "More than half of the water is used in the building" holds only when the site alone is counted; "over 500 billion litres a year" only, among the chart's three recalculations, when every reservoir litre is charged (LBNL's own first-use figure of about 800 billion for generation, 866 with the halls, also exceeds it); "Texas is thriftier than the West" only when evaporation is shared by use. Each saying carries a setting it does not state. Write the setting down and the argument can begin. ${j}`,
  { slot: "label" },
  "Filling them in will not make numbers smaller, but it makes them checkable. Readers can see why two headlines disagree; planners can keep responsibility and decision apart; designers can see under which rule their conclusion holds; regulators can ask for the same table and stop comparing definitions.",
  "Four claims worth a second question:",
  { list: [
    "<b>“Each answer takes a few drops”</b>: does it include power? Site-only figures are often several to a dozen times smaller.",
    "<b>“Data centres in hydro regions use the most water”</b>: how is reservoir evaporation charged? All against shared can differ two to four times.",
    "<b>“Switching cooling saves water”</b>: where does the extra power come from, an average factor or the plants that will run?",
    "<b>“Data centres are a sliver of national water use”</b>: what share of its own supply system in the dry months?",
  ] },

  { h: "Limits", id: "limits" },
  "This study makes no new measurements. Every number comes from published reports, papers and official statistics, with different years, models and boundaries. There is far less outside the US, and China's data centres and reservoirs are left out for lack of public series that can be checked line by line.",
  "The three reservoir rules are recalculated from the regional tables of Lee et al. (2018): evaporation from 2010–2015 pan data less pre-dam evapotranspiration (net values, not comparable with gross figures) and a generation mix older than today's grid, with large differences inside each region. Other data would change the values. Whether the reshuffle holds should be tested on balancing-area data.",
  "The two halls are hypothetical, with PUE and water use of a common order and no hourly weather. Treating gas as the marginal source is a simplification: some grids run coal at the margin, some hours use hydro for peaks, and over the long run new demand brings new plants.",
  "The per-answer tool scales published assumptions linearly, ignoring batching, caching, model versions and the spread of answer lengths. The email figure, the USGS per-person figure and The Dalles' yearly city records were read only second-hand, and the IEA's 2026 totals were checked through secondary reports because the page refuses automated reading. The opening's 3D scenes are schematic and depict no actual plant, hall or reservoir.",
  { h: "My reading", id: "judgment" },
  "Two things in AI's water account deserve public attention: the dry months in water-short places, and what actually powers the new load. Arguments over a few millilitres an answer travel fast and move no siting decision.",
  "Reservoir rules should be published with the numbers. I would share evaporation by the reservoir's economic uses for responsibility, showing both ends too, and compute decision accounts from the generation new load will move and build. That is my choice, not the only reasonable one.",
  "A last word to readers: next time you see “a bottle” or “five drops”, look for its label. Without one, treat the sum as unfinished.",
  { h: "Recalculation", id: "calc" },
  "These are the study's own conversions; work them through to check. Fuller inputs are on the download page.",
  { table: {
    head: ["Item", "Formula", "Result"],
    num: [2],
    rows: [
      ["Power water, US 2023", "176 × 10⁹ kWh × 4.52 L/kWh", "≈795 bn L"],
      ["Average site intensity", "66 × 10⁹ L ÷ 176 × 10⁹ kWh", "0.375 L/kWh"],
      ["Google site water", "(0.24 − 0.02) Wh × 1.15 L/kWh", "0.253 mL"],
      ["Tie factor, two halls", "(0.70 − 0.02) ÷ (1.35 − 1.20)", "4.53 L/kWh"],
      ["West, all charged", "0.81 + (2.73 ÷ 12.6) × 39.1", "9.28 L/kWh"],
      ["US, all charged", "1.12 + (1.06 ÷ 16.8) × 63.8", "5.15 L/kWh"],
      ["Ireland's share, 2025", "7,663 ÷ 32,986", "23.2%"],
    ],
    caption: "Inputs and formulas can be checked line by line in the JSON files on the download page.",
  } },
  { h: "Sources", id: "sources" },
  "Notes are numbered in the order cited and give pages or tables; values read from charts are marked.",
];

const a = (href: string, t: string) => `<a href="${href}" rel="noopener">${t}</a>`;
export const SOURCES: Record<string, { url: string; zh: string; en: string; name: string }> = {
  google: { name: "Elsworth et al., Measuring the environmental impact of delivering AI at Google scale (arXiv 2508.15734)", url: "https://arxiv.org/abs/2508.15734", zh: "摘要与表 1；中位数为按提问量加权的模型均值中位数。", en: "Abstract and Table 1; the median is the prompt-weighted median of model means." },
  wapo: { name: "Washington Post and UC Riverside estimate, as reported by Yahoo Finance", url: "https://finance.yahoo.com/news/ai-doesn-t-just-require-184439147.html", zh: "二手转述，本文未读到原文。", en: "Read second-hand; the original was not seen." },
  altman: { name: "Sam Altman, The Gentle Singularity (2025)", url: "https://blog.samaltman.com/the-gentle-singularity", zh: "每次提问 0.34 瓦时、约 0.000085 加仑；边界未说明。", en: "0.34 Wh and about 0.000085 gallons a query; boundary unstated." },
  li: { name: "Li, Yang, Islam, Ren, Making AI Less “Thirsty” (arXiv 2304.03271v5, 2025)", url: "https://arxiv.org/abs/2304.03271", zh: "表 1（按地点的每请求耗水、假设能耗 4 瓦时）；训练用水见引言；2027 年全球估计见附录。", en: "Table 1 (water per request by location, 4 Wh assumed); training in the introduction; the 2027 estimate in the appendix." },
  mistral: { name: "Mistral AI, Our contribution to a global environmental standard for AI (2025-07-22)", url: "https://mistral.ai/news/our-contribution-to-a-global-environmental-standard-for-ai", zh: "400 词元回答 45 毫升（含硬件上游，不含用户终端）；Large 2 训练 28.1 万立方米。", en: "45 mL for a 400-token answer (hardware upstream in, user devices out); 281,000 m³ for Large 2." },
  wri: { name: "Reig et al., Guidance for calculating water use embedded in purchased electricity (WRI, 2020)", url: "https://www.wri.org/research/guidance-calculating-water-use-embedded-purchased-electricity", zh: "附录 1；水电按库面蒸发计，不分摊。", en: "Appendix 1; hydro counted as reservoir evaporation, unallocated." },
  usgs: { name: "Dieter et al., Estimated use of water in the United States in 2015, USGS Circular 1441 (2018)", url: "https://pubs.usgs.gov/publication/cir1441", zh: "公共供水人均生活用水 82 加仑/天（经二手转述核对）。", en: "Public-supply domestic use of 82 gallons per person per day (checked against a secondary report)." },
  eia: { name: "U.S. EIA, FAQ: How much electricity does an American home use?", url: "https://www.eia.gov/tools/faqs/faq.php?id=97", zh: "2022 年居民用户平均 10,791 kWh。", en: "Average residential customer, 10,791 kWh in 2022." },
  lbnl: { name: "Shehabi et al., 2024 United States Data Center Energy Usage Report (LBNL-2001637)", url: "https://escholarship.org/uc/item/32d6m0d1", zh: "p.5、p.47—50（图 4.4 为读图值）、p.55—58。", en: "Pages 5, 47–50 (Figure 4.4 read from the chart), 55–58." },
  macknick: { name: "Macknick et al., Operational water consumption and withdrawal factors for electricity generating technologies, ERL 7 045802 (2012)", url: "https://doi.org/10.1088/1748-9326/7/4/045802", zh: "表 1、2（由 gal/MWh 换算）。", en: "Tables 1 and 2 (converted from gal/MWh)." },
  bakken: { name: "Bakken et al., Water consumption from hydropower plants, HESS 17, 3983 (2013)", url: "https://hess.copernicus.org/articles/17/3983/2013/", zh: "表 4、6（p.3995—3996）及第 2—3 节。", en: "Tables 4 and 6 (pp. 3995–3996) and sections 2–3." },
  lee: { name: "Lee, Han, Elgowainy, Regional water consumption for hydro and thermal electricity generation in the United States, Applied Energy 210 (2018)", url: "https://www.osti.gov/biblio/1427501", zh: "表 1—3、图 6。“全记”“不记”两种算法为本文换算。", en: "Tables 1–3 and Figure 6. The all and none variants are our recalculation." },
  siddik24: { name: "Siddik et al., Spatially and temporally detailed water and carbon footprints of U.S. electricity generation and use, Water Resources Research 60 (2024)", url: "https://doi.org/10.1029/2024WR038350", zh: "方法节与图 4（读图值，为电网间调拨电量）。", en: "Methods and Figure 4 (read from the chart; electricity traded between regions)." },
  siddik21: { name: "Siddik, Shehabi, Marston, The environmental footprint of data centers in the United States, ERL 16 064017 (2021)", url: "https://doi.org/10.1088/1748-9326/abfba1", zh: "正文与补充材料 p.S4。", en: "Article and supplement p. S4." },
  avert: { name: "US EPA, AVERT User Manual v4.2", url: "https://www.epa.gov/system/files/documents/2023-10/avert-user-manual-v4.2.pdf", zh: "p.5。", en: "Page 5." },
  egrid: { name: "US EPA, eGRID2023 summary tables", url: "https://www.epa.gov/egrid", zh: "表 2（各子区域净发电燃料占比）。", en: "Table 2 (net generation by fuel and subregion)." },
  devries: { name: "de Vries-Gao, The carbon and water footprints of data centers and what this could mean for AI, Patterns (2025)", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12827721/", zh: "表 4；2025 年 AI 总量见摘要。", en: "Table 4; the 2025 AI total in the summary." },
  ieap: { name: "IEA, Powering Artificial Intelligence (2026)", url: "https://www.iea.org/files/cd360a30-aaef-43cd-84e6-a125c3a0bc67/PoweringArtificialIntelligence.pdf", zh: "p.28、p.30—32。", en: "Pages 28, 30–32." },
  ieak: { name: "IEA, Key Questions on Energy and AI (2026)", url: "https://www.iea.org/reports/key-questions-on-energy-and-ai/executive-summary", zh: "执行摘要；原页面拒绝自动读取，数字经二手资料核对。", en: "Executive summary; the page refuses automated reading, figures checked through secondary reports." },
  cso: { name: "CSO Ireland, Data Centres Metered Electricity Consumption 2025", url: "https://www.cso.ie/en/releasesandpublications/ep/p-dcmec/datacentresmeteredelectricityconsumption2025/keyfindings/", zh: "年度序列表与背景说明。", en: "Annual table and background notes." },
  genv: { name: "Google, 2025 Environmental Report", url: "https://www.gstatic.com/gumdrop/sustainability/google-2025-environmental-report.pdf", zh: "p.110：按机房列出 2024 年取水、排水、耗水（百万加仑）；p.102：水量指标不含海水。", en: "Page 110: withdrawal, discharge and consumption by site for 2024 (million gallons); page 102: water metrics exclude seawater." },
  opb: { name: "OPB, As Google’s water demands grow, The Dalles aims to pull more from Mount Hood forest (2026-01-15)", url: "https://www.opb.org/article/2026/01/15/as-googles-water-demands-grow-the-dalles-aims-to-pull-more-from-mount-hood-forest/", zh: "12% 与三分之一、每天约一百万加仑；1.04 亿与 4.34 亿加仑为当地媒体和 WaterWatch 转引的市政记录（二手）。", en: "12% and a third, about a million gallons a day; the 104 and 434 million gallon figures are city records quoted by local media and WaterWatch (second-hand)." },
  ops: { name: "Microsoft, Understanding Microsoft Datacenters in West Valley; Google Data Centers, Hamina", url: "https://local.microsoft.com/blog/understanding-microsoft-datacenters-in-west-valley/", zh: `运营商自述。哈米纳见 ${a("https://datacenters.google/locations/hamina-finland/", "Google Data Centers, Hamina")}。`, en: `Operators' own statements. For Hamina see ${a("https://datacenters.google/locations/hamina-finland/", "Google Data Centers, Hamina")}.` },
};

/** numbers the citations in the order they appear and lists their notes */
function cited(blocks: Block[], lang: Lang) {
  const order: string[] = [];
  const number = (key: string) => {
    let i = order.indexOf(key);
    if (i < 0) {
      if (!SOURCES[key]) throw new Error(`unknown source ${key}`);
      order.push(key);
      i = order.length - 1;
    }
    return i + 1;
  };
  const sub = (t: string) => t.replace(/\[\^([a-z0-9]+)\]/g, (_, key: string) => `[^${number(key)}]`);
  const walk = (v: unknown): unknown =>
    typeof v === "string" ? sub(v) : Array.isArray(v) ? v.map(walk) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([key, x]) => [key, walk(x)])) : v;
  const out = walk(blocks) as Block[];
  return { blocks: out, notes: order.map((key) => `${a(SOURCES[key].url, SOURCES[key].name)}. ${SOURCES[key][lang]}`), keys: order };
}

const Z = cited(zh, "zh"), EN = cited(en, "en");

export const waterAccount: Record<Lang, Analysis> = {
  zh: { title: "一瓶水，还是五滴：AI 的用水账记在谁头上", dek: "公开说法从 0.26 毫升到 519 毫升，相差约两千倍。沿着电流倒查到水库，这笔账有多大，取决于三个选择。", date: "2026 年 12 月", minutes: 36, blocks: Z.blocks, notes: Z.notes },
  en: { title: "A bottle or five drops: whose water is it when AI answers", dek: "Public figures run from 0.26 to 519 millilitres, two thousand times apart. Follow the current back to the reservoir and the size of the bill turns on three choices.", date: "December 2026", minutes: 34, blocks: EN.blocks, notes: EN.notes },
};

const findings = (z: boolean) => [
  { id: "spread", h: z ? "一瓶和五滴，量的不是同一件事" : "A bottle and five drops measure different things", kicker: z ? "两千倍从哪来" : "Where the gap comes from" },
  { id: "site", h: z ? "机房里的水只是小头" : "The water in the hall is the smaller part", kicker: z ? "现场与发电" : "Site and power" },
  { id: "reservoir", h: z ? "水库的蒸发，记给谁" : "Who is charged with a reservoir's evaporation", kicker: z ? "一座水库八个答案" : "One reservoir, eight answers" },
  { id: "rules", h: z ? "换一条规则，排名就换" : "Change the rule and the ranking changes", kicker: z ? "重新洗牌" : "A reshuffle" },
  { id: "duel", h: z ? "同一套设备，换规则换胜负" : "Same equipment, different winner", kicker: z ? "冷却方案" : "Cooling" },
  { id: "marginal", h: z ? "平均的一度电，不是多用的那一度" : "The average kilowatt-hour is not the extra one", kicker: z ? "两本账" : "Two accounts" },
  { id: "place", h: z ? "同一升水，代价不同" : "The same litre costs differently", kicker: z ? "地点" : "Place" },
  { id: "visible", h: z ? "能查账的地方很少" : "Few places can check the books", kicker: z ? "增长与可见度" : "Growth and visibility" },
  { id: "label", h: z ? "一张水标签应当写什么" : "What a water label should say", kicker: z ? "建议" : "A proposal" },
];

const layout = (z: boolean): AnalysisLayout => ({
  intro: "start",
  stats: z
    ? [
        { num: "2000×", lbl: "两种公开说法之差", sub: "0.26 毫升对 519 毫升" },
        { num: "12×", lbl: "发电端与现场之比", sub: "美国数据中心，2023 年估算" },
        { num: "0—3248", lbl: "升 / 度", sub: "同一座水库，八种记法" },
        { num: "34%", lbl: "AI 容量在缺水地区", sub: "IEA，按兆瓦计" },
      ]
    : [
        { num: "2000×", lbl: "between two public figures", sub: "0.26 against 519 mL" },
        { num: "12×", lbl: "power side over site", sub: "US data centres, 2023 estimate" },
        { num: "0–3248", lbl: "L per kWh", sub: "one reservoir, eight rules" },
        { num: "34%", lbl: "of AI capacity in dry places", sub: "IEA, by megawatt" },
      ],
  patterns: z
    ? [
        "<b>边界决定量级。</b>只算机房现场，一次回答不到一毫升；算上发电，常常是几毫升到几十毫升。",
        "<b>水库规则决定名次。</b>蒸发全记、分摊或不记，美国电网平均每度电耗水 5.15、2.18、1.12 升，各区域重新排队。",
        "<b>规则还能决定胜负。</b>在省水差距小、耗电差距大的两种冷却之间，换一条水库规则，更省水的就换一个。",
        "<b>决策要看新增的电。</b>按本文的简化假定，多用的一度电多半来自燃气，账面平均数里的水电蒸发并不会因为多接一座机房而增加。",
      ]
    : [
        "<b>The boundary sets the order of magnitude.</b> Site only, an answer is under a millilitre; with power, often several to tens.",
        "<b>The reservoir rule sets the ranking.</b> All, shared or none: 5.15, 2.18 or 1.12 L/kWh on the US grid, and regions change places.",
        "<b>It can also set the winner.</b> Between two cooling designs close in water and far apart in power, a change of rule changes which saves water.",
        "<b>Decisions need the extra power.</b> The next kilowatt-hour mostly comes from gas; hydro evaporation in the average does not grow when a data centre connects.",
      ],
  setupPlacement: "back",
  setupTitle: z ? "怎样做这项研究" : "How the study was done",
  setupKicker: z ? "方法" : "Method",
  setup: z
    ? [
        "材料分四层。第一层是公开的“每次回答”数字，逐条读原文，记下任务、模型、能耗和是否算发电。第二层是美国数据中心的总账（LBNL）和各类发电的耗水系数（Macknick 等的汇总、阿贡实验室的区域表）。第三层是水库分摊的方法研究（Bakken、Lee、Siddik）。第四层是地点与时间的记录：爱尔兰电表、达尔斯市政供水、国际能源署的水压力叠图和政策汇编。",
        "本文自己做的计算有三类，都能用下载页的数字复算：把 Lee 等人的区域表按“全记”和“不记”重新合成电网系数；两座假想机房的年耗水和打平点；站点表的加权平均与逐一剔除。凡是换算，都在正文或复算表里写出算式。",
        "核对时，凡是能拿到原文的，都打开原文查页码和表号；只读到二手资料的几处（报纸的邮件估计、国际能源署 2026 年总量、USGS 的人均用水、达尔斯的市政年水量）在注释里写明。",
        "开场的三维场景是示意，用来说明尺度和流向，不对应任何具体工厂、机房或水库。机房、院子、沙漠园区和水库几幕是离线光线追踪渲染的画面，随滚动在浏览器里推进；蒸汽、扬尘、水流、湖面蒸发和电线由浏览器实时绘制。地球上的城市灯光按主要城市位置绘制，海岸线是手绘草图，不能用来量距离。",
      ]
    : [
        "The material comes in four layers. First, public per-answer figures, each read at source for task, model, energy and whether generation counts. Second, the US account for data centres (LBNL) and water factors by fuel (Macknick's synthesis and Argonne's regional tables). Third, work on dividing reservoir evaporation (Bakken, Lee, Siddik). Fourth, records of place and time: Irish meters, The Dalles' water, the IEA's water-stress overlay and policy survey.",
        "The study's own calculations are of three kinds, all reproducible from the download page: grid factors rebuilt from Lee et al.'s tables with all or none of the evaporation charged; yearly water and the tie point for two hypothetical halls; a weighted average and leave-one-out on the site table. Every conversion is written out in the text or the recalculation table.",
        "Wherever the original could be obtained it was opened and checked for page and table; the places read only second-hand (the newspaper's email estimate, the IEA's 2026 totals, the USGS per-person figure and The Dalles' city records) say so in the notes.",
        "The opening's 3D scenes are schematic, showing scale and flow, not any actual plant, hall or reservoir. The machine hall, its yard, the desert campus and the reservoir are path-traced offline and moved through in the browser as you scroll; vapour, dust, water flow, lake evaporation and wires are drawn live. City lights on the globe are painted at the places of large cities; coastlines are a hand sketch, not for measuring.",
      ],
  findings: findings(z),
  after: ["limits", "judgment"],
  appendix: ["calc", "sources"],
  authors: [z ? "选题与判断：Dongxu Lee。文献查找、复算、三维场景和初稿借助了 AI 助手。" : "Topic and judgments: Dongxu Lee. An AI assistant helped with the literature search, the recalculation, the 3D scenes and the first draft."],
});

export const waterAccountLayout: Record<Lang, AnalysisLayout> = { zh: layout(true), en: layout(false) };
