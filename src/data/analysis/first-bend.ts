/**
 * The report of the First Bend study (Journal Feature 2.0 edition): ninety-three years of
 * geologists walking into Yunnan, counting pebbles, dating zircons, and arguing over where the
 * Jinsha used to run — enriched with geological mechanism explainers, head-to-head evidence
 * contrasts, an interactive four-generation tribunal, and the full 24-work archival table.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import { firstBend as S } from "../studies/first-bend";
import SOURCES from "../forms/bend-sources.json";

const DEM =
  "Copernicus DEM GLO-30, produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.";

const READ: Record<string, { zh: string; en: string }> = {
  full: { zh: "全文", en: "full text" },
  part: { zh: "主干", en: "main parts" },
  quoted: { zh: "摘引", en: "abstract / quote" },
};

const ROUTE: Record<string, { zh: string; en: string }> = {
  "Red River": { zh: "红河", en: "Red River" },
  Mekong: { zh: "澜沧江", en: "Mekong" },
  "Yangbi valley": { zh: "漾濞谷", en: "Yangbi valley" },
  "no southward river": { zh: "未南流", en: "No southward river" },
  undecided: { zh: "南流，去向未定", en: "South, outlet open" },
  "south through Jianchuan": { zh: "南经剑川", en: "South via Jianchuan" },
  "not stated": { zh: "未明说去向", en: "Not stated" },
  "not the Red River": { zh: "非红河", en: "Not Red River" },
  "not settled": { zh: "现有数据难定", en: "Unsettled" },
  "possibly the Mekong": { zh: "可能入澜沧江", en: "Possibly Mekong" },
};

const sourceTable = (zh: boolean): Block => ({
  table: {
    head: zh
      ? ["年份", "作者与出处", "看什么证据", "指向水系与年代", "局限与备注"]
      : ["Year", "Authors & venue", "Evidence examined", "Outlet & timing", "Limits & notes"],
    rows: SOURCES.map((x) => {
      const who = zh ? x.authors_zh : x.authors_en;
      const venue = x.published_in ? (zh ? x.published_in : x.published_in.replace("（录用稿）", " (accepted)")) : "";
      const linked = x.doi ? `<a href="https://doi.org/${x.doi}" rel="noopener">${who}</a>` : who;
      const depth = READ[x.read][zh ? "zh" : "en"];
      const route = ROUTE[x.old_river_went_to]?.[zh ? "zh" : "en"] ?? x.old_river_went_to;
      const when = zh ? x.when_zh : x.when_en;
      const lim = zh ? x.limits_zh : x.limits_en;
      return [
        x.year,
        `${linked}${venue ? `<br>${venue}` : ""}（${depth}）`.replace("（", zh ? "（" : " (").replace("）", zh ? "）" : ")"),
        zh ? x.looked_at_zh : x.looked_at_en,
        when ? `${route}<br>${when}` : route,
        lim || (zh ? "—" : "—"),
      ];
    }),
    caption: zh
      ? "表 1. 1933—2026 年 24 份长江第一湾核心文献档案表（按年份排列，括号内标明实际阅读深度；带链接者可直接打开 DOI 原文）。"
      : "Table 1. All 24 core works on the First Bend (1933–2026), ordered chronologically with reading depth noted; linked authors open the DOI record.",
    fold: 8,
    stack: true,
  },
});

const zhBlocks: Block[] = [
  { h: "一条江的九十年悬案", id: "why" },
  "从青藏高原一路奔向东南的金沙江，在滇西北的石鼓镇突然煞住，不到一公里之内折出一个 110 度的急弯，掉头朝东北劈进玉龙雪山与哈巴雪山之间。站到高处俯瞰，那道弯像一把硬生生拗折的银尺。",
  "它从前究竟是不是一直往南流的？",
  "为了弄清这道中国地貌史上最著名的悬案，本研究把 1933 年至今的 <b>24 份</b>中外文献摊开逐一核对——能找原文的绝不靠转述，五篇 1959 至 1991 年的中文经典野外论文全部通读原件——又在 30 米精度的 Copernicus 地形数据上，把石鼓、石鼓以南的宽谷与虎跳峡重新量了一遍。",
  "九十三年过去，地质学家手里的工具从铅笔地形图换到地质锤、岩芯钻机、再到激光剥蚀测锆石，答案却一改再改。下面的河汊图，记着每一拨人站到了哪一条水路上。",

  { h: "地图上的猜想：江原来一直往南", id: "map" },
  "1930 年代的地理学家摊开地图，几乎一眼就认定了这是一起教科书式的“河流袭夺”：古金沙江原本顺着山势径直南下，直到长江的源头一路向西溯源切开山岭，在石鼓把这条大江拦腰截走。",
  { slot: "turn" },
  "图上的破绽太显眼了。石鼓的弯折得太急，几条支流汇入干流的角度又像是逆着江水；而就在急弯正南，一条宽阔得不成比例的谷地一路伸向剑川，谷底却只躺着几条小溪和一串湖泊。早年间民间本就有传说，巴可在 1912 年记下、巴尔博在 1936 年转述：当地人相信金沙江上游从前往南流，经漾濞汇进了澜沧江。学界很快分成两派——丁文江认为它入了澜沧江，李春昱（1933）和巴尔博（1936）则认为它经高出江面 600 米的风口直下剑川，最后并入红河；1945 年米士在地质填图手稿中把拐点略向东挪，仍指向第四纪初的袭夺。",
  {
    explainer: {
      tag: "地貌拆解 · 为什么只看地图极容易“一眼判袭夺”？",
      title: "急弯、倒钩支流与风口，未必只有“袭夺”一种造法",
      lead: "早期地图派手里有三张王牌，可这三张牌在构造活跃的横断山区，每一张都有另一个解释：",
      items: [
        { k: "110° 急弯（袭夺湾）", v: "河流被截走确实会拐急弯；但两组不同方向的断裂带交汇时，江水顺着破碎带走，同样能画出尖锐的“V”字折角。" },
        { k: "倒钩状支流", v: "支流逆着干流方向汇入常被当成“干流倒流”的铁证；但在断层控制区，支流也常沿着次级断层斜切而来。" },
        { k: "干涸风口与宽谷", v: "风口可以是古河被抢走后留下的空鞍部，也可以是剑川断裂拉开的串珠状断陷盆地——光看等高线分不清，必须进山敲石头。" },
      ],
      source: "据李春昱（1933）、巴尔博（1936）、任美锷等（1959）与沈玉昌、杨逸畴（1963）争论焦点整理。",
    },
  },
  "1956 年李承三曾怀疑宽谷是冰川刨出来的，1957 年袁复礼又主张那只是一道深切的河曲。但真正打破纸面推演的，是 1959 年走进山里的野外队。任美锷等人回头翻看前二十多年的论文，只甩下一句极不客气的评语：“大部是从地图上来分析，或仅根据走马看花的路线观察。”（《地理学报》，1959，第 136 页）",

  { h: "进山去看：拐点不在石鼓，在下游的三股水", id: "field" },
  "1959 年，任美锷与包浩生、韩同春、王飞燕、黄培华把脚印踩进了石鼓周边的河谷。他们的第一个结论就颠覆了地图派的直觉：“石鼓附近的弯曲不是袭夺湾，而是两组断层线的汇合点。”（《地理学报》，1959，第 153 页）",
  "在他们看来，江水真正改道的地方并不在石鼓，而在东北方约 9 公里外的<b>三股水</b>。古金沙江是在那里掉头向南，经雄古、白汉场流向剑川。他们摆出了四样野外证据：长达约 50 公里的宽谷、谷坡上的三级阶地、串珠状的洼地与湖泊，以及龙应村一带出露的砾岩——里面混杂着与石鼓周边相似的大理岩和火成岩。至于江水过了剑川究竟去了哪条海，五位作者非常诚实：“关于这个问题，因牵涉的地区很广，我们未曾亲临调查，尚不能定论。”（同上，第 154 页）",
  { slot: "profile" },
  "那次考察还留下一桩阴差阳错的公案。任美锷一行上山寻找李春昱提到的古河风口，在海拔约 2,700 米的高原面上找到一处洼地，却不见半点河流冲刷的痕迹。四年后才有人点破：他们找错地方了。李春昱说的风口根本不在高原顶上，就躺在宽谷里，高出江面约 600 米。",
  "我们在 30 米地形数据上重新沿谷底走了一遍，连通金沙江与剑湖的最低分水处海拔 <b>2,398 米</b>，高出石鼓江面 <b>581 米</b>（在 24 次叠加随机高程噪声的敏感性检验中稳定落在 575—589 米）——和九十多年前那双眼睛估出的数字，差得并不远。",

  { h: "把石头再数一遍：宽谷更像断裂造的", id: "stones" },
  "1959 年的报告里，有一处小小的留白：雄古田地里捡到过几块磨得滚圆的“江边石”，作者谨慎地注明“还待考证”。",
  "四年后，沈玉昌和杨逸畴进村一打听，谜底让人哭笑不得——“证实那几块卵石是牧童从江边带上来抛弃在山坡上的。”（《地理学报》，1963，第 99 页）",
  "牧童的石头撤下去了，更致命的拆台来自龙应村那片砾岩。沈玉昌、杨逸畴逐块敲开来看，里面清一色是石灰岩和大理岩化的灰岩，并无火成岩；1989 年何浩生等人索性做了统计，龙应村砾岩里石灰岩高达 <b>93%</b>。回头数金沙江自己留下的河床砾石，石灰岩少得多——1963 年数出来是 <b>10%—15%</b>，1989 年数出来是 <b>30%—47%</b>。两拨人自己对不上，可离 93% 都差了十万八千里。",
  { slot: "pebbles" },
  "紧接着，宽谷两侧的“河流阶地”也站不住了。1982 年，许仲路与李行健实测东侧顶面高程，发现它在 20 公里距离内居然从北往南拔高了约 <b>530 米</b>——“显然，这是任何河流阶地所不可能有的现象。”（《地理学报》，1982，第 331 页）",
  "最后一块盖棺的石头落在了 2016 年。Wei 等人（<em>Gondwana Research</em>）干脆把钻机拉进宽谷打了两口钻孔：一口在 97 米处碰到基岩，另一口打到 69 米仍未见底，取上来的岩芯全是山前冲积扇和沼泽沉积，连一捧像样的大河河砂都没有。就连主张古河改道的 Clark 等人（<em>Tectonics</em>，2004）也承认，石鼓往南这条宽谷多半是剑川断裂拉开的一串断陷盆地，并非废弃的古河道。",
  {
    contrast: {
      left: {
        tag: "1959 野外初判 · 古河宽谷论",
        head: "四项野外地貌，指向三股水改道",
        body: "50 公里宽谷、谷坡三级阶地、雄古田间磨圆卵石、龙应村含火成岩砾岩——初看环环相扣，把改道时间定在第四纪早中期。",
      },
      right: {
        tag: "1963—2016 四重拆台 · 断陷盆地论",
        head: "逐项复查之后，四张牌无一成立",
        body: "卵石是牧童从江边带上的（1963）；龙应村砾岩 93% 为灰岩、不像金沙江（1963/1989）；东侧“阶地”反坡升 530 米（1982）；97 米与 69 米钻孔全无大河砂（2016）。",
      },
    },
  },
  { slot: "valleys" },
  "我们用同一把尺子在地形数据里量过谷宽：在高于谷底 50、100、200 米三个切面上，分水处南北各 5 公里内的宽谷中位数为 749、1,133、1,836 米，只相当于石鼓以上 60 公里金沙江本谷宽度（1,173、1,535、2,264 米）的六到八成。",
  {
    side: "这次逐篇查原件，还抓出一个颇具警示意味的文献错位：2012 年一篇颇有影响力的英文论文，竟把沈玉昌、杨逸畴（1963）列进了“支持河流袭夺”的阵营里。翻开《地理学报》1963 年第 2 期原件，两人的核心结论恰恰是“没有袭夺，宽谷是一串断陷盆地”。二手转述走样一次，后面十篇跟着错。",
    title: "侦探手记 · 为什么非查 1963 年原件不可",
  },
  "不过，宽谷不是江留下的，不等于江从来没有往南流过。何浩生等人细数过的江边阶地，只管得到最近两百多万年。",

  { h: "沙粒说起一条更早的江", id: "sand" },
  "把时间轴猛地往回拨十倍，故事又翻了一页。",
  "剑川城西海拔 2,500—3,000 米的山坡上，压着一套最厚约 <b>800 米</b>的古老河流砂岩。2004 年，Clark 等人注意到它和往南通向红河上游的另外三处砂岩长得极像，于是猜想：几千万年前，曾有一条大河从今天的高地之上奔向红河。2021 年之后，几支团队陆续对这套老砂岩里的碎屑锆石和钾长石测年、追来源，读出了一段相似的转折——下部沙粒带着金沙江上游的岩石指纹，到了上部突然换成了本地石头的成分。一条古江，似乎真的曾在远古流过剑川，后来断了。",
  { slot: "dates" },
  {
    explainer: {
      tag: "测年原理 · 怎么靠一捧沙粒替大江验身份？",
      title: "碎屑锆石 U-Pb 定年、钾长石铅同位素与溶洞核素，各量什么？",
      lead: "二十一世纪之后，争论的主战场从山坡搬进了实验室。三件主力仪器分别回答三件不同的事：",
      items: [
        { k: "碎屑锆石 U-Pb（追来源）", v: "不同山系长出的锆石带着独特的结晶年龄谱；把剑川砂岩里几百颗锆石的年龄分布，拿去和金沙江上游基岩比对，就能猜这捧沙是不是从高原冲下来的。" },
        { k: "钾长石铅同位素（补验证）", v: "钾长石不像锆石那样耐多次搬运，风化几次就碎了，因此能帮学者分辨“这粒沙是刚从上游冲来，还是从旁边老地层里倒腾出来的”。" },
        { k: "溶洞石英埋藏年龄（定深切）", v: "江水把石英砾石冲进岸边溶洞、隔绝宇宙射线后，里面的铝-26 与铍-10 以不同速率衰变，测二者比值就能算出河床当年就在这个洞口高度（如 McPhillips 2016；而 Kong 2012 的铝测量误差高达 24%—87%）。" },
      ],
      source: "据 Kong（2012）、McPhillips（2016）、Zheng（2021）、Zhang（2023）与 Li（2024）方法章节归纳。",
    },
  },
  "可它究竟什么时候断的？各家论文吵得不可开交。Zheng 等人（<em>Geology</em>，2021）用剑川盆地的沉积与火山岩定年，推算转向在约 <b>3,500 万年前</b>以后启动、<b>2,800 万年前</b>以后完成；Zhang 等人（<em>Geomorphology</em>，2023）把截止线推到不晚于 <b>3,700 万年前</b>；另一支团队（<em>Geomorphology</em>，2022）从三条支流纵剖面反推，给出 <b>2,800 万至 2,000 万年前</b>。",
  "再往早一点看，Kong 等人（<em>G-Cubed</em>，2012）测的是更靠西的通甸、马登、南涧一线河砂（埋藏 170 万至 870 万年以上），一口咬定第一湾迟至 <b>170 万至 130 万年前</b>才成形。到了 2025 年，Cao 等人（<em>PNAS</em>）结合峡谷冷却史与红河沿岸沉积，直接把红河一票否决：古金沙江当年接的是澜沧江，压根没进过红河。",
  {
    side: "锆石硬得惊人。一颗几千万年前从上游冲下来的锆石，埋进老砂岩里，后来山抬起来、老砂岩被雨水冲垮，这颗锆石又被搬进新地层里二次安家——测出来依然像从远方来的。正因为这种“再循环”，同一套双河组砂岩，2023 年的论文判它来自本地，2026 年的 <em>EPSL</em> 论文（679 卷）却判它来自远方；加上剑川砂岩里量到的古水流方向并不一律向南，Li 等人（<em>JGR Earth Surface</em>，2024）汇总全部已发表锆石后只能摊手：现有数据既不足以支持、也不足以否定古金沙江曾接入红河。",
    title: "为什么同一把沙，能读出相反的答案",
  },

  { h: "也许，江水拐了不止一次", id: "twice" },
  "正当人们以为“早改道”还是“晚改道”总得二选一时，2026 年 Zhao 等人（<em>Earth and Planetary Science Letters</em>，686 卷）抛出了第三种可能：江可能往南折返过不止一次。",
  "他们在大理盆地的大松坪剖面取了十个样。670 万年以前的砂层里，<b>71%—84%</b> 的锆石来自金沙江上游；620 万年以来的砂层里，绝大多数却换成了近处来源。作者据此推断，大约 <b>740 万年前</b>金沙江又一次改道南下、灌进大理盆地，直到 <b>640 万年前</b>才摆回今天的方向。有趣的是，大松坪的砾石早在 1959 年就写进了任美锷的待查清单；1963 年沈玉昌查过剖面顶部，九成以上是本地石头。六十多年后，新研究往更深的层位挖了下去。",
  { slot: "caves" },
  "但这个新故事迎面撞上了两道硬约束——一道在样本与模型内部，另一道就在石鼓西边的溶洞高度里。",
  {
    contrast: {
      left: {
        tag: "2016 溶洞实测 · 920 万年前已深切",
        head: "江床早已低于分水处 113 米",
        body: "McPhillips 等（2016）在石鼓西侧三处溶洞（海拔 2,285、2,905、3,320 米）测出 920 万—1,240 万年埋藏的江河石英砾石。按今日高程，920 万年前江水已切到 2,398 米分水处之下 113 米。",
      },
      right: {
        tag: "2026 大松坪假说 · 740 万年前再翻南坡",
        head: "仅 2 个老层位样本，且对参数敏感",
        body: "要让 920 万年前已切深的江在 740 万年前重新翻回南边，必须先靠玉龙与哈巴雪山快速抬升把江面垫高——可老层位仅采到 2 个样，且地貌模型换一组侵蚀参数，二次转向便会消失。",
      },
    },
  },
  "2026 年论文提出玉龙与哈巴雪山抬升快过江水下切、把江面垫高了——但究竟垫高了多少，正文没有算。我们拿今天的地形替它算了一笔几何账。",
  {
    explainer: {
      tag: "30m 地形算账 · 如果堵死虎跳峡上口，江水要涨多高？",
      title: "一道 600 米假想大坝与一座 6.3 年才灌满的巨湖",
      lead: "把坝址设在石鼓下游 44 公里的虎跳峡上口（江面海拔 1,796 米），基于 Copernicus DEM GLO-30 做水文淹没模拟：",
      items: [
        { k: "溢流门槛对比", v: "江水需连涨约 <b>600 米</b>、漫过 <b>2,398 米</b>分水鞍部才会向南翻入剑川—澜沧江水系；若想向东绕行，则需涨至 2,664 米。" },
        { k: "巨湖下限规模", v: "按 2,394 米水位计（数据北界截于北纬 28°），上游至少会淹出 <b>1,250 平方公里</b>水面、蓄水逾 <b>326 立方千米</b>。" },
        { k: "灌满需要多久", v: "按石鼓水文站 1954—1955 年均流量 1,640 立方米/秒、不计蒸发渗漏折算，填满这座湖要 <b>6.3 年</b>。" },
      ],
      body: "当然，这笔账量的是今天的山——从来没有地质证据表明虎跳峡口站过这样一道六百米高的大坝。它的作用是把“垫高河床重新翻越南坡”这件事的几何门槛摆到台面上。",
      source: "基于 Copernicus DEM GLO-30 自行量算，详细边界与敏感性见文末附录。",
    },
  },

  { h: "四代证据的科学法庭", id: "tribunal" },
  "把九十三年的 24 份材料合上，最值得带走的或许不是“红河、澜沧江、没南流究竟谁赢了”，而是一条地学研究最容易被忽略的尺度纪律：<b>不同时代的学者，其实在各自不同的时间窗口里举证</b>。",
  "1963 年到 2016 年的砾石、阶地与钻孔，把“石鼓以南宽谷是近期古河道”批得体无完肤；但它们管不到三千万年前的高地老砂岩。反过来，哪怕 3,500 万年前古金沙江真的从高地南下过，也救不活 1959 年在宽谷里画出的那条第四纪古河。下面的交互对照把四代工具摆在同一根地质时间轴上，一眼看清每一代赢了什么、又漏了什么。",
  { slot: "tribunal" },

  { h: "悬而未决的边界", id: "limits" },
  "江从前往哪里流、究竟在哪个百万年改的道，学界至今没有拍板，本研究也不强行站队。",
  "我们自己量出的 581 米，是今天的地表高差，并不等于江水向下切了整整 581 米——据赵希涛等（2015），石鼓一带的谷底下面还埋着 <b>190 至 250 米</b>厚的沉积物。宽谷比金沙江本谷窄，单凭这一条也不能反证大江从未经过。文献上亦有未尽之处：几篇英文论文的在线附录未能读到，丁文江早年谈论石鼓的那段原文也未检得（只读到了他谈雅砻江的几页与 1963 年的转述）。",
  {
    quote: "石鼓的江水今天还是往东北流。它从前去了哪里，要等下一把沙来说。",
    by: "本研究结语 · 长江第一湾九十年证据核查",
  },

  { h: "附录：怎样做的", id: "method" },
  { h3: "一、文献核查：逐篇标明读到哪一步" },
  "24 份材料中，8 份读过全文，11 份读了主要部分，5 份仅见到摘要或他文引述；1959 年至 1991 年的五篇中文经典论文全部寻得原文通读。另有两处单值引用：剑川砂岩海拔取自郑洪波等（2017）综述，石鼓谷底沉积厚度取自赵希涛等（2015）。",
  { h3: "二、地形实测：分水处、谷宽与假想之坝" },
  "所有地形量算均基于 30 米分辨率的 Copernicus DEM GLO-30。分水处定义为连通金沙江面与剑湖的最低鞍部；在给高程叠加随机噪声重算 24 次的敏感性检验中，该鞍部高出石鼓江面的高度落在 <b>575 至 589 米</b>之间。谷宽在高于谷底 50、100、200 米三个切面上分别量取：分水处南北各 5 公里内的中位数为 <b>749、1,133、1,836 米</b>，石鼓以上 60 公里金沙江本谷为 <b>1,173、1,535、2,264 米</b>；换用不同统计口径，前者与后者之比始终在 <b>0.56 至 0.86</b> 之间。",
  "假想堵江试验将坝址设在石鼓下游 44 公里处（江面 1,796 米）：水位涨至 2,398 米即向南翻入剑川—澜沧江水系，而向东绕行则需涨至 2,664 米。湖泊面积按 2,394 米水位计算，因数据北界截于北纬 28 度，所得 1,250 平方公里与 326 立方千米均为下限；按石鼓水文站 1954—1955 年均流量 1,640 立方米/秒（未扣蒸发渗漏）折算，蓄满耗时 6.3 年。",
  `地形数据版权声明：${DEM}`,

  { h: "附录：全部 24 份文献档案", id: "sources" },
  "以下按年份完整列出 24 份核心材料，标明实际阅读深度、所看证据、指向水系与方法局限；点击作者名可直达 DOI 原始页面，完整结构化数据可在下载页获取。",
  sourceTable(true),
  { h3: "地表与地名" },
  '开场地形的地表颜色依据 <a href="https://esa-worldcover.org/en" rel="noopener">ESA WorldCover 2021</a> (<a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.',
  '地名坐标：© <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a> (ODbL).',
];

const enBlocks: Block[] = [
  { h: "Ninety years at one sharp corner", id: "why" },
  "Coming down off the Tibetan Plateau to the south-east, the Jinsha River hits the town of Shigu and executes a 110-degree hairpin within a single kilometre, swinging north-east to slice straight between Yulong and Haba Snow Mountains. From the air it looks like a silver ruler snapped in two.",
  "Did the river once keep going south?",
  "To trace how China’s most famous geomorphological puzzle has been answered—and overturned—this study audited <b>24 works</b> from 1933 to 2026, reading originals whenever available (including all five classic 1959–1991 Chinese field papers in full), and re-measured Shigu, the southern wide valley, and Tiger Leaping Gorge on 30-metre Copernicus terrain data.",
  "Over ninety-three years the tools moved from ink maps to rock hammers, borehole rigs, and laser-dated zircon grains, yet the verdict refused to stay still. The braided channels below show where each group of authors sent the old river.",

  { h: "A guess from the map: the river once ran straight on south", id: "map" },
  "To geologists unfolding maps in the 1930s, Shigu looked like a textbook river capture: an ancient Jinsha that once flowed straight south until the headwaters of the Yangtze ate westward through the mountains and stole it.",
  { slot: "turn" },
  "On paper the clues practically shouted. The turn was unnaturally abrupt; tributaries met the main stem at barbed angles, as if aiming the other way; and directly south stretched a broad valley holding only small creeks and a string of lakes. Local memory ran along the same line—recorded by Jacques Bacot in 1912 and retold by G. B. Barbour in 1936—that the upper river once emptied south into the Mekong via Yangbi. Even then the map readers split over the outlet: Ding Wenjiang sent the old river to the Mekong, Li Chunyu (1933) and Barbour (1936) sent it over a wind gap 600 metres above the river toward the Red River, and Peter Misch (1945) shifted the bend slightly east while keeping early-Quaternary capture.",
  {
    explainer: {
      tag: "Geomorphology · Why maps alone make capture look deceptively obvious",
      title: "A hairpin turn, barbed tributaries, and a wind gap have more than one maker",
      lead: "The early map-room case rested on three visual clues—yet in an active fault zone like western Yunnan, each admits a structural rival:",
      items: [
        { k: "110° hairpin bend", v: "River capture produces a sharp elbow, but two intersecting fault zones can guide a river through an equally sudden V-shaped corner." },
        { k: "Barbed tributaries", v: "Tributaries joining against the trunk flow suggest flow reversal, yet fault-guided side streams can intersect at reverse angles without capture." },
        { k: "Wind gap & wide valley", v: "An oversize dry valley may be a beheaded river bed—or a string of tectonic grabens pulled open along the Jianchuan Fault. Contours cannot tell; only rock can." },
      ],
      source: "Synthesised from debates across Li (1933), Barbour (1936), Ren et al. (1959), and Shen & Yang (1963).",
    },
  },
  "Li Chengsan (1956) suspected glacial carving and Yuan Fuli (1957) an entrenched meander, yet it took a full field team in 1959 to break map-room speculation. Looking back at twenty-five years of papers, Ren Mei’e and his colleagues delivered a blunt verdict: “mostly analysis from maps, or no more than a hurried look along the road.” (<em>Acta Geographica Sinica</em>, 1959, p. 136)",

  { h: "Going to look: the turn was not at Shigu, but at Sangushui", id: "field" },
  "Ren Mei’e’s five-person field party inverted the map-room consensus on its very first point. “The curve near Shigu is not an elbow of capture,” they wrote in 1959. “It is where two sets of faults meet.” (p. 153)",
  "In their reconstruction, the old river had actually turned south about 9 km farther north-east, at <b>Sangushui</b>, running past Xionggu and Baihanchang to Jianchuan. They stacked four pieces of field evidence: a wide valley roughly 50 km long, three terrace levels, a chain of hollows and lakes, and a conglomerate at Longying village containing marble and igneous rock resembling outcrops near Shigu. Beyond Jianchuan they refused to guess: “The area involved is very wide and we have not been to look, so this cannot yet be settled.” (p. 154)",
  { slot: "profile" },
  "That expedition also produced a quiet comedy of cross-purposes. Searching for the wind gap described before them, Ren’s team inspected a plateau hollow at about 2,700 m and found no trace of a river. Four years later another team pointed out they had looked in the wrong place: Li Chunyu’s gap sat down inside the wide valley itself, roughly 600 m above the river.",
  "Measured afresh on 30-metre terrain data for this study, the lowest saddle connecting the Jinsha to Jianhu Lake stands at <b>2,398 m</b>—exactly <b>581 m</b> above the water at Shigu (holding between 575 and 589 m across 24 noise-perturbation runs), remarkably close to Li’s 1933 eye estimate.",

  { h: "The stones counted again: a fault valley, not a river bed", id: "stones" },
  "One loose end in the 1959 report was a handful of water-rounded “riverside stones” found in the fields at Xionggu, marked as needing verification.",
  "In 1963 Shen Yuchang and Yang Yichou simply asked the villagers. “Those few pebbles proved to have been brought up from the river by herd boys and dropped on the slope.” (<em>Acta Geographica Sinica</em>, 1963, p. 99)",
  "Worse trouble waited in the Longying conglomerate. Shen and Yang broke open the clasts and found only limestone and marbled limestone, with no igneous rock at all; in 1989 He Haosheng and colleagues counted <b>93%</b> limestone there. By contrast, gravel beds laid down by the Jinsha itself carry far less limestone—<b>10–15%</b> in the 1963 count, <b>30–47%</b> in 1989. Those two counts disagree with each other, yet both sit worlds away from 93%.",
  { slot: "pebbles" },
  "Then the “river terraces” collapsed too. In 1982 Xu Zhonglu and Li Xingjian surveyed the eastern bench and found it climbing roughly <b>530 m</b> southward over 20 km—“which plainly no river terrace could do.” (<em>Acta Geographica Sinica</em>, 1982, p. 331)",
  "The final nail fell in 2016 when Wei et al. (<em>Gondwana Research</em>) drilled two boreholes into the valley floor: one hit bedrock at 97 m, the other was still in sediment at 69 m, and both pulled up alluvial-fan and swamp deposits with zero big-river sand. Even Clark et al. (<em>Tectonics</em>, 2004), champions of ancient capture, conceded that the valley itself was most likely carved by the Jianchuan Fault.",
  {
    contrast: {
      left: {
        tag: "1959 Fieldwork · Old river valley",
        head: "Four field clues pointing to a Sangushui turn",
        body: "A 50 km valley, three terraces, rounded stones at Xionggu, and igneous clasts reported at Longying—seeming to lock in an early-to-mid Quaternary capture.",
      },
      right: {
        tag: "1963–2016 Re-tests · Tectonic fault trough",
        head: "Checked item by item, none of the four held up",
        body: "Herd boys dropped the Xionggu pebbles (1963); Longying is 93% limestone vs. 10–47% in the Jinsha (1963/1989); the east bench climbs 530 m southward (1982); 97 m and 69 m cores hold zero big-river sand (2016).",
      },
    },
  },
  { slot: "valleys" },
  "Measured with one yardstick on our terrain data at 50, 100, and 200 m above the floor, the valley within 5 km of the divide (medians 749, 1,133, and 1,836 m) is only six- to eight-tenths as wide as the Jinsha’s own gorge above Shigu (1,173, 1,535, and 2,264 m).",
  {
    side: "Going back to original journals caught a striking citation error: a widely cited 2012 English paper placed Shen Yuchang and Yang Yichou (1963) in the pro-capture camp. Open <em>Acta Geographica Sinica</em> 29(2) itself, and their thesis is the exact opposite—no capture, and a chain of fault basins.",
    title: "Archive catch · Why reading the 1963 original mattered",
  },
  "Yet proving the river did not carve this valley does not prove it never ran south. The terraces He and colleagues studied only reach back two million years or so.",

  { h: "The sand remembers a much older river", id: "sand" },
  "Wind the clock back ten times further, and the trail reappears in solid stone.",
  "High in the hills west of Jianchuan, at 2,500 to 3,000 m, sits an ancient river sandstone up to <b>800 m</b> thick. In 2004 Clark and colleagues linked it tentatively with three similar outcrops leading toward the head of the Red River. Since 2021, teams dating individual zircon and feldspar grains in that sandstone have read a common shift: sand near the base carries the fingerprint of the upper Jinsha, while higher beds turn local. Tens of millions of years ago, a major river may indeed have flowed south through Jianchuan—and then been cut off.",
  { slot: "dates" },
  {
    explainer: {
      tag: "Dating primer · How laboratory grains act as a river’s passport",
      title: "Detrital zircon U-Pb, feldspar Pb isotopes, and cave burial ages",
      lead: "After 2004 the argument moved from road cuts to mass spectrometers, with three tools answering three different questions:",
      items: [
        { k: "Detrital zircon U-Pb (provenance)", v: "Mountain belts crystallise zircons with distinct age spectra; matching hundreds of grains in Jianchuan sandstone against upper-Jinsha bedrock tests whether sand came from the plateau." },
        { k: "Feldspar Pb isotopes (first-cycle check)", v: "Unlike ultra-hard zircon, feldspar breaks down quickly during repeated erosion, helping separate fresh upstream sand from grains recycled out of nearby older rock." },
        { k: "Cave quartz burial dating (incision depth)", v: "Once river quartz is washed into a cave and shielded from cosmic rays, ²⁶Al and ¹⁰Be decay at different rates, timing when the river flowed at that cave’s elevation (McPhillips 2016; Kong 2012 carried 24–87% Al errors)." },
      ],
      source: "Compiled from method sections of Kong (2012), McPhillips (2016), Zheng (2021), Zhang (2023), and Li (2024).",
    },
  },
  "Ask when, and consensus scatters across thirty-five million years. Zheng et al. (<em>Geology</em>, 2021) place the reorganization beginning after about <b>35 million years ago</b> and finishing after <b>28 million</b>. Zhang et al. (<em>Geomorphology</em>, 2023) push the cutoff to no later than <b>37 million years ago</b>, while another study (<em>Geomorphology</em>, 2022) inverts three tributary profiles to get <b>28 to 20 million</b>.",
  "Farther west along Tongdian, Madeng, and Nanjian, Kong et al. (<em>G-Cubed</em>, 2012) dated buried river sand (1.7 to >8.7 Ma) and argued the First Bend formed only <b>1.7 to 1.3 million years ago</b>. Then in 2025 Cao et al. (<em>PNAS</em>) combined gorge cooling histories and Red River sediments to rule out the Red River altogether: the old river drained to the Mekong, never to the Red.",
  {
    side: "Zircon is almost indestructible. A crystal washed off the plateau tens of millions of years ago can be locked into sandstone, eroded out when the mountains rise, and re-buried in a younger basin—still looking as though it just arrived from upstream. Because of that recycling, the exact same Shuanghe Formation is read as local by a 2023 paper and as distant by a 2026 paper in <em>EPSL</em> (vol. 679). Combined with ancient currents in the Jianchuan sandstone that do not all point south, Li et al. (<em>JGR Earth Surface</em>, 2024) pooled every published zircon dataset and concluded it can neither support nor refute a former link to the Red River.",
    title: "Why the same handful of sand yields opposite answers",
  },

  { h: "It may have turned more than once", id: "twice" },
  "Just when the debate seemed boxed into “early capture” versus “late capture,” Zhao et al. (<em>Earth and Planetary Science Letters</em>, vol. 686, 2026) offered a third twist: the river may have swung south again.",
  "From ten samples at the Dasongping section in the Dali Basin, they found that <b>71–84%</b> of zircons older than 6.7 million years matched the upper Jinsha, whereas sand younger than 6.2 million came mostly from nearby rock. They infer a second southward diversion into Dali around <b>7.4 million years ago</b>, swinging back north-east by <b>6.4 million</b>. Dasongping’s gravels had been sitting on Ren Mei’e’s open-questions list since 1959; Shen and Yang checked the top in 1963 and found over nine-tenths local pebbles. Six decades later, the drill went deeper.",
  { slot: "caves" },
  "Yet this new twist collides head-on with two hard constraints—one inside the samples and model, the other carved into the limestone caves west of Shigu.",
  {
    contrast: {
      left: {
        tag: "2016 Cave gravels · Already deep by 9.2 Ma",
        head: "River bed lay 113 m below the southern divide",
        body: "McPhillips et al. (2016) dated river quartz inside three caves west of Shigu (2,285, 2,905, and 3,320 m) to 9.2–12.4 Ma. By modern elevation, the river had already cut 113 m below the 2,398 m saddle.",
      },
      right: {
        tag: "2026 Dasongping claim · Second turn at 7.4 Ma",
        head: "Two older samples and parameter sensitivity",
        body: "Spilling south again at 7.4 Ma requires rapid uplift of Yulong and Haba massifs to lift the bed—yet only two samples anchor the older layer, and changing erosion parameters makes the second turn vanish.",
      },
    },
  },
  "The 2026 paper proposes that rapid uplift of Yulong and Haba outpaced incision and lifted the river bed—without putting a figure on how high. We tested the geometry on today’s mountains.",
  {
    explainer: {
      tag: "30 m DEM check · Plugging the head of Tiger Leaping Gorge",
      title: "A 600-metre imaginary dam and a lake that takes 6.3 years to fill",
      lead: "Placing a hypothetical blockage 44 km below Shigu (river elevation 1,796 m) on Copernicus DEM GLO-30 gives the exact geometric threshold:",
      items: [
        { k: "Spillway heights", v: "Water must rise roughly <b>600 m</b> to top the <b>2,398 m</b> southern saddle into the Jianchuan–Mekong system; escaping east requires 2,664 m." },
        { k: "Minimum reservoir", v: "Evaluated at 2,394 m (clipped at 28° N), the flooded basin covers at least <b>1,250 km²</b> and holds more than <b>326 km³</b>." },
        { k: "Filling time", v: "Dividing by the 1954–1955 Shigu gauge mean of 1,640 m³/s (ignoring evaporation and seepage) yields <b>6.3 years</b>." },
      ],
      body: "That sum belongs strictly to today’s relief—no geological evidence suggests such a 600 m dam ever existed. It simply puts a concrete scale on what “lifting the river back over the southern divide” demands.",
      source: "Computed from Copernicus DEM GLO-30; boundary conditions and sensitivity details appear in the appendix.",
    },
  },

  { h: "The geological tribunal: four generations of evidence", id: "tribunal" },
  "Close all 24 works spanning ninety-three years and the sharpest takeaway is not which outlet won a vote, but a rule of geological scale: <b>each generation of researchers stood in a different slice of time</b>.",
  "Pebble counts, terraces, and boreholes from 1963 to 2016 demolished the idea that the wide valley south of Shigu is a young abandoned bed—yet they cannot reach a 30-million-year-old highland river. Conversely, proving an ancient Eocene river flowed south cannot revive a Quaternary channel through Jianchuan. The interactive tribunal below aligns all four generations on one stratigraphic ruler.",
  { slot: "tribunal" },

  { h: "Where the evidence stops", id: "limits" },
  "Where the old river went—and in which million-year slice it turned—remains unsettled in geology, and this study leaves it open.",
  "Our 581 m figure is a modern elevation difference, not a pure incision depth: <b>190 to 250 m</b> of buried sediment still underlies the valley floor at Shigu (Zhao Xitao et al., 2015). Nor does a narrower valley by itself prove no river passed through. Gaps remain in our own reading too: online supplements to several English papers were inaccessible, and Ding Wenjiang’s original passage on Shigu could not be located (only his Yalong pages and 1963 quotations were seen).",
  {
    quote: "At Shigu the water still turns north-east. Where it used to go is for the next handful of sand to say.",
    by: "Closing note · Ninety years of evidence at the First Bend",
  },

  { h: "Appendix: How it was done", id: "method" },
  { h3: "1. Reading originals and marking depth" },
  "Of the 24 works, 8 were read in full, 11 in their main sections, and 5 only as abstracts or quotations; all five classic Chinese field papers from 1959 to 1991 were obtained and read in full. Two additional papers supplied a single figure each: Zheng Hongbo et al. (2017) for the height of the Jianchuan sandstone, and Zhao Xitao et al. (2015) for valley-floor sediment thickness at Shigu.",
  { h3: "2. Terrain measurements and the imaginary dam" },
  "All ground measurements use 30-metre Copernicus DEM GLO-30. The divide is the lowest saddle connecting the Jinsha to Jianhu Lake; across 24 runs with random elevation noise added, its height above Shigu stays between <b>575 and 589 m</b>. Valley widths at 50, 100, and 200 m above the floor yield medians of <b>749, 1,133, and 1,836 m</b> within 5 km of the divide, versus <b>1,173, 1,535, and 2,264 m</b> along the 60 km of Jinsha valley above Shigu (width ratios <b>0.56 to 0.86</b> across variants).",
  "The blockage test places a dam 44 km downstream of Shigu (river at 1,796 m): water spills south at 2,398 m versus eastward at 2,664 m. Lake extent is computed at 2,394 m and clipped at 28° N, making 1,250 km² and 326 km³ strict lower bounds; dividing by the 1954–1955 Shigu gauge mean (1,640 m³/s, no losses) gives 6.3 years.",
  `Terrain credit: ${DEM}`,

  { h: "Appendix: All 24 source works", id: "sources" },
  "Listed chronologically with reading depth, evidence examined, proposed outlet, and method limits; linked author names open the DOI page, and full structured tables are available for download.",
  sourceTable(false),
  { h3: "Land cover and place names" },
  'Land colours in the opening relief are based on <a href="https://esa-worldcover.org/en" rel="noopener">ESA WorldCover 2021</a> (<a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.',
  'Place coordinates: © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a> (ODbL).',
];

const report = (l: Lang): Analysis => ({
  title: S.title[l],
  dek: S.dek[l],
  date: l === "zh" ? "2026 年 12 月" : "December 2026",
  minutes: l === "zh" ? 18 : 19,
  blocks: l === "zh" ? zhBlocks : enBlocks,
  notes: [],
});

export const firstBend: Record<Lang, Analysis> = { zh: report("zh"), en: report("en") };

const layout = (l: Lang): AnalysisLayout => {
  const zh = l === "zh";
  return {
    intro: "why",
    leadSub: zh
      ? "从 1933 年的手绘地图到 2026 年的大松坪锆石，九十三年、24 份文献与 30 米地形实测，看看一条大江的古流向如何被一次次推翻。"
      : "From 1933 ink maps to 2026 Dasongping zircons: ninety-three years, 24 works, and 30-metre terrain measurements tracing how an ancient river kept changing course in print.",
    stats: zh
      ? [
          { num: "24 份", lbl: "九十三年核心文献", sub: "1933—2026 年：8 份全文 · 11 份主干 · 5 份摘引" },
          { num: "581 m", lbl: "分水鞍部高出江面", sub: "30m DEM 实测 2,398 m；24 次加噪 575—589 m" },
          { num: "93%", lbl: "龙应村砾岩灰岩比", sub: "金沙江本河砾石仅 10%—47%，否决近期古河道" },
          { num: "37–1.3 Ma", lbl: "改道年代分歧跨度", sub: "各家测年横跨三千五百多万年，尚无定论" },
        ]
      : [
          { num: "24", lbl: "Core works (93 yrs)", sub: "1933–2026: 8 full text · 11 main parts · 5 abstracts" },
          { num: "581 m", lbl: "Divide above river", sub: "2,398 m saddle on 30 m DEM (575–589 m across noise)" },
          { num: "93%", lbl: "Longying limestone", sub: "vs. 10–47% in Jinsha gravels; rules out young river" },
          { num: "37–1.3 Ma", lbl: "Spread of ages", sub: "Published turning dates span >35 million years" },
        ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: zh ? "读法与尺子" : "Method",
    setupTitle: zh ? "不按篇数算输赢" : "No counting of heads",
    setup: [
      zh
        ? "整理这九十三年的争论，我们只守两条规矩：第一，能查到原文的绝不拿别人转述当真；第二，不靠论文篇数投票——不同团队盯的是不同年代的地层，两百万年的阶地驳不倒三千万年前的砂岩。至于“第一湾何时成形”和“长江何时全线贯通”，是两道不同的题，这里只答前一道。"
        : "Two rules guided this ninety-three-year audit: never rely on second-hand summaries when the original paper can be read, and never settle geology by headcount. A two-million-year river terrace cannot overturn a thirty-million-year sandstone—and “when the First Bend formed” is kept strictly apart from “when the whole Yangtze joined up.”",
    ],
    findings: zh
      ? [
          { id: "map", kicker: "地图上的急弯", h: "地图上的猜想：江原来一直往南" },
          { id: "field", kicker: "1959 年进山", h: "进山去看：拐点不在石鼓，在下游的三股水" },
          { id: "stones", kicker: "牧童与石头", h: "把石头再数一遍：宽谷更像断裂造的" },
          { id: "sand", kicker: "三千万年前的沙", h: "沙粒说起一条更早的江" },
          { id: "twice", kicker: "拐了不止一次？", h: "也许，江水拐了不止一次" },
          { id: "tribunal", kicker: "科学法庭", h: "四代证据工具，站在不同的时间层里" },
        ]
      : [
          { id: "map", kicker: "On the map", h: "A guess from the map: the river once ran straight on south" },
          { id: "field", kicker: "Into the hills, 1959", h: "Going to look: the turn was not at Shigu, but at Sangushui" },
          { id: "stones", kicker: "Herd boys & pebbles", h: "The stones counted again: a fault valley, not a river bed" },
          { id: "sand", kicker: "Thirty-million-year sand", h: "The sand remembers a much older river" },
          { id: "twice", kicker: "More than one turn?", h: "It may have turned more than once" },
          { id: "tribunal", kicker: "The tribunal", h: "Four generations of tools, four slices of time" },
        ],
    after: ["limits"],
    afterMeta: zh
      ? {
          limits: {
            kicker: "悬而未决",
            h: "现有证据能说到哪一步",
          },
        }
      : {
          limits: {
            kicker: "Still open",
            h: "Where the evidence stops",
          },
        },
    appendix: ["method", "sources"],
    authors: [
      zh
        ? "选题、核查与写作：Dongxu Lee。文献查找、地形脚本与初稿整理借助了 AI 助手，文中所有判断由作者负责。"
        : "Topic, verification and writing: Dongxu Lee. An AI assistant helped with literature search, terrain scripts and drafting; all judgements are the author's own.",
    ],
  };
};

export const firstBendLayout: Record<Lang, AnalysisLayout> = { zh: layout("zh"), en: layout("en") };
