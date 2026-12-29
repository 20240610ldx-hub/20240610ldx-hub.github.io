/**
 * The report of the Yellow River silt study. One object runs through it: a glass cylinder holding a
 * metre of water from Tongguan. Measured figures, estimates taken from papers and open questions are
 * told apart in the text; figures are placed as slots and described in the private figures.md.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import DATA from "../studies/yellow-river-silt-data.json";

const READ: Record<string, string> = {
  "full text": "全文",
  "relevant pages": "相关页",
  "relevant sections": "相关章节",
  tables: "原始表",
  "tables, checked against the bulletins": "原始表，与公报核对",
  "abstract, and figures quoted by others": "摘要，数字见他人转述",
  "abstract only": "仅摘要",
  "search extracts only": "仅检索摘录",
  passage: "相关段落",
};
const KIND: Record<string, { zh: string; en: string }> = {
  official: { zh: "官方公报", en: "Official" },
  paper: { zh: "论文", en: "Paper" },
  data: { zh: "公开数据", en: "Open data" },
  press: { zh: "新闻", en: "Press" },
  history: { zh: "史书", en: "History" },
};

const sourceTable = (l: Lang): Block => ({
  table: {
    head: l === "zh" ? ["类别", "出处", "读到哪里"] : ["Kind", "Source", "How far read"],
    rows: DATA.sources.map((s) => [KIND[s.kind][l], `<a href="${s.url}" rel="noopener">${s[l]}</a>`, l === "zh" ? (READ[s.read] ?? s.read) : s.read]),
    caption:
      l === "zh"
        ? "表 3. 全部出处，访问日期都是 2026 年 12 月 29 日。"
        : "Table 3. Every source, all accessed on 29 December 2026.",
    fold: 10,
    stack: true,
  },
});

const zhBlocks: Block[] = [
  { h: "一米深的水", id: "why" },
  "找一只一米高的玻璃筒，在潼关装满黄河水，放着不动，等沙全部沉到底。",
  "如果装的是 1956 到 1969 年间平均的一筒水，筒底会积 <b>27 毫米</b>的沙。装最近十年平均的一筒，是 <b>4.4 毫米</b>。最浑的 1959 年有 45 毫米，最清的 2015 年只有 2.1 毫米。",
  "可是 2025 年 7 月 28 日，要是赶在沙最多的时候舀一筒，会积到 <b>216 毫米</b>，超过筒高的五分之一。",
  "这几个数说的是同一处断面。黄河平常确实清了很多，下大雨的那几天又会变回去。这篇报告先把潼关七十年的记录逐年排开，再去问：少掉的沙到哪里去了，雨、草木、梯田和坝各起了多大作用，这样的清还能维持多久。",

  { h: "沙少了多少", id: "less" },
  "潼关在黄河由南折向东的拐弯处。黄土高原来的沙，绝大部分都要从这里过；三门峡和小浪底两座大水库又都在它下游，所以拿它看上游来了多少沙，比别的站干净。",
  "先分清两个量。一年里有多少沙流过这个断面，叫<b>输沙量</b>，单位是亿吨。一立方米水里有多少公斤沙，叫<b>含沙量</b>。水多的年份，沙可以多而水仍然清；水少的年份，沙不多水也可以很浑。玻璃筒量的是含沙量。",
  { slot: "cylinders" },
  "1956—1969 年，潼关平均每年过沙 16.16 亿吨。2016—2025 年是 1.93 亿吨，少了 88%。换别的起点也差不多：用下游老站陕县 1919—1959 年的 16 亿吨作起点，用潼关最早有逐年记录的 1956—1959 年作起点，或者把“现在”放宽到 2001—2020 年，六种算法都落在 <b>85% 到 91%</b> 之间。",
  {
    table: {
      head: ["时段", "径流量（亿立方米）", "输沙量（亿吨）", "含沙量（公斤每立方米）", "筒底的沙（毫米）", "潼关以上年降水（毫米）"],
      rows: [
        ["1956—1969", "440.6", "16.16", "36.7", "27.2", "483"],
        ["1970—1979", "357.8", "13.17", "36.8", "27.3", "465"],
        ["1980—1989", "369.7", "7.81", "21.1", "15.6", "467"],
        ["1990—1999", "249.3", "7.90", "31.7", "23.5", "446"],
        ["2000—2009", "210.5", "3.11", "14.8", "11.0", "453"],
        ["2010—2019", "280.3", "1.77", "6.3", "4.7", "506"],
        ["2016—2025", "325.4", "1.93", "5.9", "4.4", "—"],
      ],
      caption: "表 1. 潼关站各时段的年平均。含沙量用输沙量除以径流量。最后两行有重叠；降水数据只到 2019 年。",
      num: [1, 2, 3, 4, 5],
      stack: true,
    },
  },
  "表里有一处容易看漏。九十年代的输沙量已经减到从前的一半，含沙量却有 31.7 公斤，比八十年代还高。那十年是水和沙一起少，河并没有变清。真正变清是 2000 年以后的事，到 2008 年前后又下了一个台阶。",
  "换成手边的东西：一瓶 500 毫升、约 20 厘米高的水，从前平均带 18 克沙，沉到底约 5.4 毫米，相当于七张银行卡叠起来。现在是 3 克，不到 1 毫米，一张卡多一点。",
  "从前还有一种常见的说法：黄河一年 16 亿吨沙，堆成一米高、一米宽的土堤，能绕赤道 27 圈。按每立方米 1.48 吨算，确实是 27 圈。同样的堤，照最近十年的沙量只够绕 3.3 圈。",
  { side: "把输沙量看成“水量 × 含沙量”，可以把减少的部分记成两笔。从 1956—1969 年到 2016—2025 年，水量变化占 14%，含沙量变化占 86%；如果“现在”取 2001—2020 年，是 28% 和 72%。这只是记账。水少，本身可能就是草木多了、引水多了的结果。", title: "两笔账" },

  { h: "雨没有变少", id: "rain" },
  "最先要排除的是雨。如果只是雨下得少了，那么雨一回来，沙也会回来。",
  "潼关以上的年降水，1956—1969 年平均 483 毫米，2010—2019 年平均 506 毫米。后面这十年的雨略多，沙只有前面的九分之一。",
  "也可以拿水量相近的年份来比。2023 年潼关流过 270.3 亿立方米水，1969 年是 268.4 亿。1969 年带着 12.1 亿吨沙，2023 年是 0.95 亿吨。最近十年里有八年，能在 1956—1969 年间找到水量相差不超过一成的年份，一共配出 24 对。沙最少的一对只有从前的 6%，最多的一对是 57%，排在中间的是 18%。",
  { slot: "pairs" },
  "年降水的总数会掩盖下雨的方式。冲得动黄土的主要是大雨和暴雨。黄河水利委员会的刘晓燕等人只算冲得动土的有效降雨，结论是同样一毫米这样的雨，2010—2019 年冲下来的沙比 1930—1969 年少 79%（《人民黄河》，2021）。他们后来又推算，用 2010—2025 年的雨，配 1970 年代以前的地面，潼关每年应当过沙 17.7 亿吨（《人民黄河》，2026）。这是模型推算，不是实测，但方向很清楚：变的主要是地面。",
  "那么为什么有论文说雨占了一半？因为比的年份不同。",
  {
    table: {
      head: ["比较的时段", "基准", "降雨占减沙的份额", "出处"],
      rows: [
        ["1997—2006", "1960—1969", "50.3%", "姚文艺等，2011 年；转引自张建等，2023 年"],
        ["2000—2015", "作者采用的天然状态", "约 20%", "张建等，2023 年"],
        ["2000—2021", "约 1950 年代至 1968", "约 17%—23%", "Fan 等，2026 年"],
        ["2010—2025", "1970 年代以前的地面", "没有；汛期雨偏多", "刘晓燕等，2026 年"],
      ],
      caption: "表 2. 降雨占多少，随比较的年份而变。各家范围和方法不同，不能相减。",
      stack: true,
    },
  },
  "从九十年代到 2006 年，黄河中游偏旱，那时算出来雨占一半，并不奇怪。时段往后延，把后来多雨的年份也包括进来，雨的份额就缩到两成左右。只看 2010 年以后，雨不但没有帮着减沙，还在往反方向推。",

  { h: "少掉的沙到哪里去了", id: "ledger" },
  "沙从山坡到潼关，路上会被拦几道。刘晓燕等人把这笔账算到了各个年代：每年从坡面和沟道冲下来多少，淤地坝留下多少，支流和干流的水库留下多少，灌溉引水带走多少，宁夏和内蒙古的河道淤了或冲了多少，最后剩多少流过龙门、河津、咸阳、张家山和状头五个站。",
  { slot: "ledger" },
  "1919—1959 年，每年冲下来 17.60 亿吨，几乎全部流走，过五站的有 16.35 亿吨。到 2010—2019 年，冲下来的只有 4.66 亿吨，过五站的是 2.08 亿吨。",
  "一共少过去 14.26 亿吨。我按他们的表拆成三项：<b>12.94 亿吨，约九成，是坡面和沟道没有再产出来</b>；2.22 亿吨是坝、水库和引水比从前多留下的；宁蒙河段原先每年淤一些，现在变成冲，反而添进来 0.89 亿吨。前两项相加多于总数，第三项把它抵回来。",
  "中间几十年的走法不一样。七十年代冲下来的沙不比从前少，有 18.58 亿吨，那是坡上开荒最厉害的时候；可坝库和灌溉每年留下 5.04 亿吨，是历年最多的。所以七八十年代变少，头一份功劳是拦；2000 年以后变少，主要因为冲下来的就少。",
  {
    explainer: {
      tag: "名词",
      title: "淤地坝是什么",
      lead: "黄土高原的沟里，横着筑一道土坝，不为蓄水，专等洪水把泥沙带来。",
      items: [
        { k: "怎么拦沙", v: "洪水进坝，水慢下来，沙沉在坝后，一层层垫高。" },
        { k: "淤满以后", v: "坝后成了一块平地，可以种庄稼。它不再拦沙，但沟底被垫高，沟坡不容易再塌，还能少冲一些。" },
        { k: "有多少", v: "到 2016 年，潼关以上有 55,124 座，大多数是小型坝。" },
      ],
      source: "据刘晓燕等，《人民黄河》，2021 年。",
    },
  },
  "没有冲下来，是谁的功劳？这一步没有哪个站能直接量，只能靠模型。几篇论文并排放在一起，是这样：",
  { slot: "shares" },
  {
    list: [
      "整个黄土高原，2010—2019 年，只算地面变化：林草 50.1%，梯田 34.1%，淤地坝 8.8%，水库 7%（刘晓燕等；转引自李小平等的综述，2026 年）。",
      "河口镇到龙门一段，2000—2017 年对 1952—1979 年：植被 54%，梯田 17%，淤地坝 17%，水库和引水 12%（高海东等，《地理学报》，2019 年）。",
      "潼关以上，2000—2015 年，只算工程和水土保持：坡面措施 45.2%，淤地坝 35.0%，水库 19.8%。坡面措施里草木和梯田没有分开（张建等，《人民黄河》，2023 年）。",
      "黄河，2000—2010 年：植被约 57%（Wang 等，《自然·地球科学》，2016 年；只读到摘要和他人转述）。",
    ],
  },
  "说法一致的是草木：在把它单列出来的三篇里，都占五成到五成七。分歧大的是淤地坝，从 8.8% 到 35%，最高的是最低的四倍。范围不同是一个原因，另一个原因是算什么：一座已经淤满的坝，算它今年拦了多少沙，和算它让沟坡少塌了多少，是两种数。还有的把雨先扣掉，有的没有。所以这里不求平均，也不说哪篇更对。",
  "还能确定的是先后。几篇论文都认为，二十世纪后期减沙主要靠坝和水库，2000 年以后草木和梯田才成了主角。",

  { h: "2025 年 7 月 28 日", id: "flood" },
  "年平均是把一年摊平了看。黄河的沙不是平摊着来的。",
  "2025 年 7 月下旬，陕北下了大雨。北洛河上游吴起站洪峰每秒 4200 立方米，每立方米水里有 734 公斤沙。25 日到 26 日，洪水走到下游的交口河站，含沙量到了 1070 公斤。28 日，潼关站测到当年最高的 291 公斤。",
  { slot: "flood" },
  "换成玻璃筒，潼关那一刻是 216 毫米，约为近十年平均的五十倍；交口河是 793 毫米，筒里大半是泥。那只 500 毫升的瓶子，在潼关会装进约 146 克沙，沉下来有 4 厘米多。",
  "这样的日子没有让 2025 年变成大沙年。全年过潼关的沙是 2.58 亿吨，在 2000 年以来只排第九。最近十年里最多的是 2018 年，3.73 亿吨；最少的 2023 年，0.95 亿吨。两年相差将近四倍。",
  "几天的大水说明不了趋势，但能说明一件事：遇上特别大的雨，地面的改变能帮的忙有限。张建等人找了无定河的三场暴雨，雨量和雨区大小相近，分别在 1964、1994 和 2017 年，冲下来的沙是 0.84、0.80 和 0.78 亿吨，五十多年里几乎没有差别。他们估计，如果 1933 年那样的暴雨再来一次，单是一场洪水就可能让潼关过沙 17 亿吨。1933 年陕县全年是 39.1 亿吨，是有记录以来最多的一年。",
  "也有相反的证据。河口镇到龙门一段，2010—2025 年汛期雨多了一成多，暴雨多了一倍，每年下来的沙却只有 0.75 亿吨，从前是 9 亿吨（刘晓燕等，2026）。把两边放在一起，比较稳妥的说法是：平常的雨和一般的暴雨，现在的地面管得住；少见的特大暴雨还管不住，这样的雨要多大才算，论文还没有给出一致的答案。",

  { h: "能不能维持", id: "last" },
  "要看两样东西：坝库还能拦多久，草木能不能一直长着。",
  "<b>坝库在变满。</b>到 2019 年，黄土高原近一半的大、中型淤地坝已经不能再拦沙；陕北 1989 年以前修的，84% 已经失效。照 2010 年以来的速度，到 2070 年前后，潼关以上现有的坝库每年只能再留下约 0.4 亿吨，比现在少 83%。如果那时草木、梯田和坝地还保持 2010—2019 年的样子，也不建新坝，每年进黄河的沙会回到约 4.55 亿吨（刘晓燕等，2021）。这比现在多，约为从前的四分之一。",
  "<b>草木已经接近水的上限。</b>黄土高原本来就缺水，草木越多，喝掉的水越多。2016 年《自然·气候变化》的一篇论文认为，那里的植被恢复正在接近水资源能承受的上限。这篇只读到摘要。意思是靠继续多种来减沙，余地不大，往后更要紧的是保住已有的。",
  "<b>有的地方已经在反弹。</b>马莲河上游在 2022—2025 年，北洛河上游在 2024 和 2025 年，同样的雨冲下来的沙明显多了，马莲河上游甚至回到了 1996 年以前的样子。那几年两处的梯田和淤地坝都在增加，作者认为主要原因是 7 月的植被变稀（刘晓燕等，2026）。北洛河的把口站状头，2025 年输沙回到了 1 亿吨。",
  { slot: "clock" },
  "以后会怎样，各家说得不一样。穆兴民等估计潼关多年平均约 1.4 亿吨，在 1 亿到 5 亿之间起伏；张红武等算今后 30 年为 2.2 亿到 2.4 亿；胡春宏等认为会稳定在 3 亿左右；王光谦等给出 10 年、20 年、50 年后的 2.83 亿、3.13 亿和 4.12 亿；刘晓燕等认为 2070 年以前不超过 3 亿，之后回到 4 亿到 5 亿。",
  "没有哪家认为会回到 16 亿吨。但给大型水利工程定设计沙量的张建等人，建议按 8 亿吨来准备。预测多年平均，和为最坏的年份留余地，是两回事。",

  { h: "下游的河床和入海口", id: "lower" },
  "沙少了，对下游大体是好事。黄河下游的河床几十年里一直往上淤，成了高出两岸的“悬河”。2002 年起，小浪底水库多次放大水冲沙，加上上游来沙少，河床开始往下切。到 2020 年，下游累计冲走约 29.8 亿吨泥沙，主河槽平均降低 2.6 米（胡春宏等，2023）。",
  { slot: "channel" },
  "这股劲头正在变弱。把历年公报的数加起来，2008—2017 年平均每年冲走 0.90 亿立方米，2018—2025 年只有 0.26 亿立方米。2019 年和 2022 年还倒过来淤了。细沙先被冲走，留下的河床越来越粗，也越来越涩：高村站同样是每秒 4000 立方米的流量，流速比小浪底运用以前慢了约四成（李小平等，2026）。",
  "小浪底也在用掉自己的余地。1997 年到 2025 年，库里淤了 36.54 亿立方米。它留给泥沙的库容是 75.5 亿立方米，用掉约 48%。",
  "河口的情形相反，那里需要沙。离海最近的利津站，1956—1969 年平均每年过沙 11.73 亿吨，2016—2025 年是 1.71 亿吨。胡春宏等人算出，三角洲要大体不进不退，每年约需 2.6 亿吨；最近十年只有 2018、2019 和 2020 年够这个数。另一篇 2026 年的论文按近年的面积变化算，需要的沙少得多，约 0.6 亿吨，这一篇只读到检索摘录。前一个数是后一个的四倍多，所以三角洲现在是进是退，这里不下结论。",

  { h: "更早的黄河", id: "before" },
  "黄河从什么时候开始黄？没有人量过，只能从下游平原和三角洲埋着的沙反推，各家差得很远。",
  "北宋以前，任美锷估计每年只有 0.5 亿到 2 亿吨，师长兴等估计 6.2 亿到 6.8 亿吨，景可、陈永宗估计唐代以前约 11.6 亿吨。往后各家才慢慢靠拢：到十九、二十世纪之交，都在十几亿吨。所以，“现在的沙量已经回到古代”这句话，按任美锷的数勉强说得通，按另外两家的就不成立。",
  "古人留下过一句话。王莽时的张戎说：“河水重濁，號為一石水而六斗泥。”（《漢書·溝洫志》）照字面，一筒水沉下来，六成是泥，合每立方米约 810 公斤。这是民间的说法，不是测量，拿来形容平常的黄河是夸张了。但在 2025 年 7 月的北洛河，比这更浑。",
  "多出来的沙最后去了哪里，开封可以看到一段。1642 年和 1841 年的两场大水，在城里留下了厚厚的淤泥，见<a href=\"/research/kaifeng\">《开封城下的六座城》</a>。",

  { h: "还说不准的", id: "limits" },
  {
    list: [
      "<b>原因都是别人算的。</b>草木、梯田、坝和雨的份额来自论文里的模型。本研究只做了记账和配对，没有做归因。",
      "<b>“没有冲下来”里也有雨。</b>泥沙账里产沙减少的 12.94 亿吨，包括雨的强弱变化，不能全算给草木和梯田。",
      "<b>几篇归因论文的作者有重合。</b>刘晓燕等人的结果在本文用到好几次，它们彼此印证，但不算四份独立的证据。",
      "<b>早年的数修订过。</b>1952—1955 年的潼关数，不同版本的公报倒推出来不一致，所以逐年表从 1956 年开始。",
      "<b>有两篇没读到正文。</b>Wang 等 2016 年和 Feng 等 2016 年只读到摘要。前者的工程份额，两处转述分别写成 64% 和 54%，本文没有采用。",
      "<b>玻璃筒是换算，不是实验。</b>刚沉下的泥含水多，会比这里的厚度更厚，要压实才到这个数。",
    ],
  },

  { h: "怎样算的", id: "method" },
  "规则写在看逐年数和归因论文之前，后来的改动都记了下来。最大的一处改动是起点：原打算用潼关的五十年代，查到的逐年表却从 1956 年开始，四年里又有 1958、1959 两个大沙年，于是另加 1956—1969 年作主要起点，三个起点一起给范围。",
  "潼关 2003—2025 年的径流量和输沙量读自水利部历年《中国河流泥沙公报》，1956—2002 年取自一份公开数据集。2003—2024 年两边都有，输沙量最大相差 1.9%。各年代的平均又和穆兴民等 2026 年论文里的数对过，一致。2025 年公报里“近 5 年平均”一行与逐年数对不上，没有采用。",
  { derive: "从含沙量到玻璃筒里的厚度", steps: ["一米高的水柱，底面每平方米上有 1 立方米水，沙的质量就是含沙量 $C$（公斤）。", "沉实以后每立方米 $\\rho = 1350$ 公斤，厚度为 $$h = \\frac{C}{\\rho}$$", "1956—1969 年：$36.67 / 1350 = 0.0272$ 米，即 27.2 毫米。$\\rho$ 取 1200 或 1500 时是 30.6 和 24.4 毫米。", "2016—2025 年是 4.4 毫米（4.0—4.9），2025 年 7 月 28 日是 216 毫米（194—243）。1350 这个值取自高海东等 2019 年。"] },
  { derive: "水量和含沙量各占多少", steps: ["输沙量 $S = Q \\cdot C$。用对数平均分解：$$\\Delta S_Q = L \\ln\\frac{Q_1}{Q_0},\\quad L = \\frac{S_1 - S_0}{\\ln S_1 - \\ln S_0}$$", "从 1956—1969 年到 2016—2025 年，$\\Delta S = -14.23$ 亿吨，其中水量 $-2.03$，含沙量 $-12.20$。"] },
  "降水对照、泥沙账的拆分和下游冲淤量的相加，是看到数据以后加做的，文中凡用到都按事后分析对待。逐年表、配对表、泥沙账、归因和预测都在<a href=\"/research/yellow-river-silt/download\">下载页</a>。",

  { h: "出处", id: "sources" },
  sourceTable("zh"),
];

const enBlocks: Block[] = [
  { h: "A metre of water", id: "why" },
  "Take a glass cylinder one metre tall, fill it with Yellow River water at Tongguan, and leave it until all the silt has settled.",
  "An average cylinder from the years 1956 to 1969 would have <b>27 mm</b> of silt at the bottom. An average one from the last ten years would have <b>4.4 mm</b>. The muddiest year, 1959, gives 45 mm; the clearest, 2015, gives 2.1.",
  "But a cylinder filled on 28 July 2025, at the moment the river carried most, would have settled to <b>216 mm</b>, more than a fifth of its height.",
  "All of these describe the same cross-section. On ordinary days the Yellow River really is much clearer; for a few days of heavy rain it goes back to what it was. This report first lays out seventy years of records at Tongguan. Then it asks where the missing silt is, how much rain, plants, terraces and dams each had to do with it, and how long the clearer water can last.",

  { h: "How much less", id: "less" },
  "Tongguan stands where the river, having run south, turns east. Nearly all the silt from the Loess Plateau has to pass it, and the two big reservoirs, Sanmenxia and Xiaolangdi, are both downstream. That makes it the cleanest place to see how much the upper basin sends down.",
  "Two quantities need keeping apart. The <b>load</b> is how much silt passes in a year, in tonnes. The <b>concentration</b> is how many kilograms are in a cubic metre of water. A wet year can carry plenty of silt in fairly clear water, and a dry year can be muddy with little silt in all. The cylinder measures concentration.",
  { slot: "cylinders" },
  "In 1956–1969 Tongguan passed 1,616 million tonnes a year on average. In 2016–2025 it passed 193 million, 88% less. Other starting points give much the same. One is the 1,600 million tonnes recorded in 1919–1959 at Shanxian, an older station downstream; another is 1956–1959, the first years with yearly figures at Tongguan. “Now” can also be widened to 2001–2020. All six combinations fall between <b>85% and 91%</b>.",
  {
    table: {
      head: ["Years", "Runoff (km³)", "Load (million t)", "Concentration (kg/m³)", "Silt in the cylinder (mm)", "Rain above Tongguan (mm a year)"],
      rows: [
        ["1956–1969", "44.1", "1,616", "36.7", "27.2", "483"],
        ["1970–1979", "35.8", "1,317", "36.8", "27.3", "465"],
        ["1980–1989", "37.0", "781", "21.1", "15.6", "467"],
        ["1990–1999", "24.9", "790", "31.7", "23.5", "446"],
        ["2000–2009", "21.1", "311", "14.8", "11.0", "453"],
        ["2010–2019", "28.0", "177", "6.3", "4.7", "506"],
        ["2016–2025", "32.5", "193", "5.9", "4.4", "—"],
      ],
      caption: "Table 1. Yearly means at Tongguan. Concentration is load divided by runoff. The last two rows overlap; the rainfall data end in 2019.",
      num: [1, 2, 3, 4, 5],
      stack: true,
    },
  },
  "One line of the table is easy to miss. By the 1990s the load had halved, yet the concentration, 31.7 kg, was higher than in the 1980s. Water and silt had shrunk together, and the river was no clearer. The clearing came after 2000, with another step down around 2008.",
  "In more familiar terms, a 500 ml bottle about 20 cm tall used to carry 18 g of silt, which settles to about 5.4 mm, or seven stacked bank cards. Now it carries 3 g, which settles to less than a millimetre, a little over one card.",
  "There is an old way of picturing the river’s load: pile a year’s 1.6 billion tonnes into a bank one metre high and one metre wide, and it goes round the equator 27 times. At 1.48 tonnes per cubic metre, that is right. The load of the last ten years would go round 3.3 times.",
  { side: "Load is runoff times concentration, so the fall can be entered as two items. From 1956–1969 to 2016–2025, the change in runoff accounts for 14% and the change in concentration for 86%. With 2001–2020 as “now”, the split is 28% and 72%. This is bookkeeping only: there may be less water because there are more plants, or because more is drawn off.", title: "Two entries" },

  { h: "The rain did not shrink", id: "rain" },
  "The first thing to rule out is rain. If it had simply rained less, the silt would come back with the rain.",
  "Above Tongguan, rainfall averaged 483 mm a year in 1956–1969 and 506 mm in 2010–2019. The later decade had slightly more rain and a ninth of the silt.",
  "Years with similar flow can also be compared. In 2023, 27.0 km³ of water passed Tongguan; in 1969 it was 26.8. The water of 1969 carried 1,210 million tonnes of silt, that of 2023 carried 95 million. Eight of the last ten years can be matched with years in 1956–1969 whose runoff was within a tenth, making 24 pairs. In the lowest pair the later year had 6% as much silt, in the highest 57%, and in the middle one 18%.",
  { slot: "pairs" },
  "A yearly total hides how the rain falls, and it is mainly heavy rain that moves loess. Liu Xiaoyan and colleagues at the Yellow River Conservancy Commission counted only the rain strong enough to erode. By their reckoning, a millimetre of it brought down 79% less silt in 2010–2019 than in 1930–1969 (<i>Yellow River</i>, 2021). In a later paper they estimate that the rain of 2010–2025, falling on the land as it was before the 1970s, would send 1,770 million tonnes a year past Tongguan (2026). That is a model’s answer and not a measurement, but it points clearly to the land as the main thing that changed.",
  "Why, then, does one paper give rain half the credit? Because it compares different years.",
  {
    table: {
      head: ["Years compared", "Baseline", "Rain’s share of the fall", "Source"],
      rows: [
        ["1997–2006", "1960–1969", "50.3%", "Yao Wenyi et al., 2011, quoted by Zhang Jian et al., 2023"],
        ["2000–2015", "the authors’ natural state", "about 20%", "Zhang Jian et al., 2023"],
        ["2000–2021", "about 1950s to 1968", "about 17–23%", "Fan et al., 2026"],
        ["2010–2025", "land as before the 1970s", "none; flood seasons were wetter", "Liu Xiaoyan et al., 2026"],
      ],
      caption: "Table 2. Rain’s share changes with the years compared. Areas and methods differ, so the rows cannot be subtracted from one another.",
      stack: true,
    },
  },
  "The middle basin was dry from the 1990s to 2006, so it is no surprise that rain came out at half. Extend the period to take in the wetter years that followed and its share drops to about a fifth. Since 2010 rain has not helped at all; it has pushed the other way.",

  { h: "Where the missing silt is", id: "ledger" },
  "Between a hillside and Tongguan, silt can be stopped several times. Liu and colleagues worked out the account decade by decade: how much was washed off slopes and gullies, how much stayed behind check dams, in tributary reservoirs and in reservoirs on the main river, how much left with irrigation water, how much the channel through Ningxia and Inner Mongolia took in or gave up, and how much was left to pass five stations: Longmen, Hejin, Xianyang, Zhangjiashan and Zhuangtou.",
  { slot: "ledger" },
  "In 1919–1959, 1,760 million tonnes a year were washed off and nearly all of it went on: 1,635 million passed the five stations. In 2010–2019 only 466 million were washed off, and 208 million passed.",
  "That is 1,426 million tonnes a year less. From their table I split it three ways. <b>About nine-tenths, 1,294 million, is silt the slopes and gullies no longer give up.</b> Another 222 million is what dams, reservoirs and irrigation keep back beyond what they used to. The channel through Ningxia and Inner Mongolia, which once took silt in, now scours and adds 89 million. The first two come to more than the total, and the third brings it back.",
  "The decades in between went differently. In the 1970s, when clearing of the slopes was at its worst, as much was washed off as before, 1,858 million tonnes; but dams, reservoirs and irrigation held back 504 million a year, more than at any other time. The fall of the 1970s and 80s was first of all a matter of trapping. Since 2000 it has mostly been that less is washed off.",
  {
    explainer: {
      tag: "Term",
      title: "What a check dam is",
      lead: "An earth dam across a gully in the loess, built to catch the mud that floods bring, with little interest in the water.",
      items: [
        { k: "How it traps silt", v: "Floodwater slows behind the dam and drops its load, layer on layer." },
        { k: "When it is full", v: "Behind it lies a flat field that can be farmed. It traps no more, but the raised gully floor steadies the sides, so they shed less." },
        { k: "How many", v: "55,124 above Tongguan in 2016, most of them small." },
      ],
      source: "After Liu Xiaoyan et al., Yellow River, 2021.",
    },
  },
  "What keeps the rest on the land? No station measures that directly; it takes a model. Set side by side, the papers say this:",
  { slot: "shares" },
  {
    list: [
      "The Loess Plateau, 2010–2019, counting only changes to the land: plants 50.1%, terraces 34.1%, check dams 8.8%, reservoirs 7% (Liu Xiaoyan et al., as quoted in a 2026 review by Li Xiaoping et al.).",
      "From Hekou to Longmen, 2000–2017 against 1952–1979: plants 54%, terraces 17%, check dams 17%, reservoirs and diversion 12% (Gao Haidong et al., <i>Acta Geographica Sinica</i>, 2019).",
      "Above Tongguan, 2000–2015, counting only engineering and conservation: slope measures 45.2%, check dams 35.0%, reservoirs 19.8%. Plants and terraces are not separated within slope measures (Zhang Jian et al., <i>Yellow River</i>, 2023).",
      "The Yellow River, 2000–2010: plants about 57% (Wang et al., <i>Nature Geoscience</i>, 2016; read only as an abstract and through others).",
    ],
  },
  "On plants they agree: the three papers that count them separately put them between 50% and 57%. On check dams they do not: 8.8% to 35%, a fourfold spread. The areas differ, and so does what is being counted. How much silt a full dam caught this year is one number; how much less its gully sheds because the floor has risen is another. Some papers take rain out first and some do not. So nothing is averaged here, and no paper is declared the right one.",
  "The order of events is firmer. Several papers agree that dams and reservoirs did most of the work in the late twentieth century, and that plants and terraces took over after 2000.",

  { h: "28 July 2025", id: "flood" },
  "A yearly mean spreads the silt evenly over the year. The river does not.",
  "In late July 2025 heavy rain fell on northern Shaanxi. At Wuqi, on the upper Beiluo River, the flood peaked at 4,200 cubic metres a second with 734 kg of silt in each cubic metre. On 25 and 26 July, further down at Jiaokou, the concentration reached 1,070 kg. On 28 July Tongguan recorded its highest of the year, 291 kg.",
  { slot: "flood" },
  "In the cylinder, that moment at Tongguan is 216 mm, some fifty times the average of the last ten years. Jiaokou is 793 mm: most of the cylinder is mud. The 500 ml bottle filled at Tongguan would hold about 146 g, settling to over 4 cm.",
  "Days like these did not make 2025 a heavy year. In all, 258 million tonnes passed Tongguan, the ninth highest total since 2000. In the last ten years the most was 373 million in 2018 and the least 95 million in 2023, nearly a fourfold difference.",
  "A few days of flood say nothing about a trend, but they do show that against very heavy rain the changed land can only help so much. Zhang Jian and colleagues found three storms on the Wuding River with similar rainfall over a similar area, in 1964, 1994 and 2017. They brought down 84, 80 and 78 million tonnes, hardly any difference in over fifty years. If the storm of 1933 came again, they estimate, that one flood could send 1,700 million tonnes past Tongguan. The whole of 1933 brought 3,910 million at Shanxian, the most on record.",
  "There is evidence the other way too. Between Hekou and Longmen, flood seasons in 2010–2025 had over a tenth more rain than usual and twice the usual rain from storms, yet only 75 million tonnes a year came down, against 900 million in earlier times (Liu et al., 2026). Taken together, the safer statement is that the land now copes with ordinary rain and common storms, but not with the rare extreme. How large a storm has to be to count as one, the papers do not yet agree.",

  { h: "Can it last", id: "last" },
  "That depends on two things: how long dams and reservoirs can go on trapping, and whether the plants stay.",
  "<b>The dams are filling.</b> By 2019 nearly half of the large and medium check dams on the Loess Plateau could no longer trap silt; of those built in northern Shaanxi before 1989, 84% had stopped working. At the rate seen since 2010, the dams and reservoirs above Tongguan will hold back only about 40 million tonnes a year by around 2070, 83% less than now. If plants, terraces and dam fields are then still as they were in 2010–2019 and no dams have been added, about 455 million tonnes a year will reach the river (Liu et al., 2021). That is more than now, and about a quarter of what it used to be.",
  "<b>The plants are close to what the water allows.</b> The plateau is dry, and more plants drink more. A 2016 paper in <i>Nature Climate Change</i>, read here only as an abstract, finds that revegetation there is approaching the limit its water can sustain. There is little room, then, to cut the silt further by planting more. Keeping what is there matters more.",
  "<b>In some places the silt is already coming back.</b> In the upper Malian in 2022–2025, and the upper Beiluo in 2024 and 2025, the same rain brought down markedly more silt; the upper Malian was back to where it stood before 1996. Terraces and check dams were increasing in both, and the authors put the change mainly down to thinner plant cover in July (Liu et al., 2026). At Zhuangtou, near the mouth of the Beiluo, the 2025 load was back to 100 million tonnes.",
  { slot: "clock" },
  "Forecasts differ. For Tongguan, Mu Xingmin and colleagues expect a long-term mean of about 140 million tonnes a year, moving between 100 and 500 million. Zhang Hongwu and colleagues give 220 to 240 million for the next thirty years. Hu Chunhong and colleagues expect about 300 million. Wang Guangqian and colleagues give 283, 313 and 412 million after ten, twenty and fifty years. Liu Xiaoyan and colleagues expect no more than 300 million before 2070 and 400 to 500 million after it.",
  "Nobody expects a return to 1,600 million. But Zhang Jian and colleagues, whose concern is the load that large works should be designed for, advise preparing for 800 million. Forecasting an average and leaving room for the worst years are different jobs.",

  { h: "The lower river and the sea", id: "lower" },
  "For the lower river, less silt is mostly good news. For decades its bed kept rising until the river ran above the land on either side. From 2002 Xiaolangdi Reservoir repeatedly released flushing flows, and with less silt arriving from above, the bed began to cut down. By 2020 the lower river had lost about 2,980 million tonnes and its main channel had dropped by 2.6 m on average (Hu et al., 2023).",
  { slot: "channel" },
  "That is slowing. Added up from the yearly bulletins, the channel lost 90 million cubic metres a year in 2008–2017 and only 26 million in 2018–2025. In 2019 and 2022 it silted up instead. The fine sand goes first; what stays behind is coarser and rougher. At Gaocun, a flow of 4,000 cubic metres a second now moves about 40% more slowly than it did before Xiaolangdi (Li Xiaoping et al., 2026).",
  "Xiaolangdi is using up its own room as well. Between 1997 and 2025 it took in 3.654 km³ of silt, about 48% of the 7.55 km³ set aside for it.",
  "At the river’s mouth it is the reverse: the delta needs silt. Lijin, the last station before the sea, passed 1,173 million tonnes a year in 1956–1969 and 171 million in 2016–2025. Hu and colleagues work out that the delta needs about 260 million a year to stay roughly where it is, which only 2018, 2019 and 2020 provided in the last ten years. A 2026 paper, working from recent changes in area, puts the need far lower, at about 60 million; it was read only in search extracts. With a fourfold gap between them, this report does not say whether the delta is growing or shrinking.",

  { h: "Before the records", id: "before" },
  "When did the Yellow River turn yellow? Nobody measured it. The load can only be worked back from the silt buried in the plain and the delta, and the answers are far apart.",
  "For the centuries before the Northern Song, Ren Mei’e puts it at only 50 to 200 million tonnes a year, Shi Changxing and colleagues at 620 to 680 million, and Jing Ke and Chen Yongzong at about 1,160 million before the Tang. The estimates draw together later, and by around 1900 all are well over a billion. So the claim that the river is back to its ancient load just about holds on Ren’s figures and fails on the other two.",
  "One old saying survives. In the time of Wang Mang, about two thousand years ago, an official named Zhang Rong reported that the river was so thick people said a measure of its water was six-tenths mud (<i>Book of Han</i>). Taken literally, that is about 810 kg per cubic metre. It was a saying and not a measurement, and for an ordinary day it exaggerates. The Beiluo in July 2025 was thicker.",
  "Some of the silt can still be seen where it ended up. The floods of 1642 and 1841 left deep mud in Kaifeng, described in <a href=\"/en/research/kaifeng\">The six cities beneath Kaifeng</a>.",

  { h: "What remains uncertain", id: "limits" },
  {
    list: [
      "<b>The causes are other people’s estimates.</b> The shares for plants, terraces, dams and rain come from models in published papers. This study kept accounts and matched years; it did not model causes.",
      "<b>“Never washed off” includes rain.</b> The 1,294 million tonnes no longer produced reflect changes in how hard it rains as well as plants and terraces.",
      "<b>The papers are not all independent.</b> Results from Liu Xiaoyan and colleagues appear here several times. They support one another but should not be counted as separate evidence.",
      "<b>Early figures have been revised.</b> Editions of the bulletin imply different values for Tongguan in 1952–1955, so the yearly table begins in 1956.",
      "<b>Two papers were read only as abstracts:</b> Wang et al., 2016, and Feng et al., 2016. The first one’s share for engineering is quoted as 64% in one place and 54% in another, and is not used here.",
      "<b>The cylinder is a conversion and not an experiment.</b> Freshly settled mud holds a lot of water and would stand higher until it compacted.",
    ],
  },

  { h: "How it was worked out", id: "method" },
  "The rules were written before the yearly figures and the papers on causes were read, and later changes were logged. The largest concerns the starting point. The plan was to use the 1950s at Tongguan, but the yearly table begins in 1956, and two of its first four years, 1958 and 1959, were exceptionally muddy. So 1956–1969 was added as the main baseline, and all three are reported as a range.",
  "Runoff and load at Tongguan for 2003–2025 were read from the Ministry of Water Resources’ yearly sediment bulletins; 1956–2002 come from an open dataset. For 2003–2024, which both cover, the loads differ by 1.9% at most. The decade means also match those in a 2026 paper by Mu Xingmin and colleagues. One row in the 2025 bulletin, the “five-year mean”, does not agree with the yearly figures and was not used.",
  { derive: "From concentration to millimetres in the cylinder", steps: ["Over each square metre of base, a column one metre high holds one cubic metre of water, so the mass of silt equals the concentration $C$ in kilograms.", "At $\\rho = 1350$ kg per cubic metre of settled silt, the thickness is $$h = \\frac{C}{\\rho}$$", "For 1956–1969, $36.67 / 1350 = 0.0272$ m, or 27.2 mm. With $\\rho$ at 1200 or 1500 it is 30.6 or 24.4 mm.", "For 2016–2025 it is 4.4 mm (4.0–4.9), and for 28 July 2025 it is 216 mm (194–243). The value 1350 is the one used by Gao et al., 2019."] },
  { derive: "Runoff’s part and concentration’s part", steps: ["Load is $S = Q \\cdot C$. With a log-mean split, $$\\Delta S_Q = L \\ln\\frac{Q_1}{Q_0},\\quad L = \\frac{S_1 - S_0}{\\ln S_1 - \\ln S_0}$$", "From 1956–1969 to 2016–2025, $\\Delta S = -1423$ million tonnes, of which runoff is $-203$ and concentration $-1220$."] },
  "The rainfall comparison, the split of the sediment account and the summing of the lower channel were added after the data had been seen, and should be read that way. The yearly table, the matched years, the account, the shares and the forecasts are on the <a href=\"/en/research/yellow-river-silt/download\">download page</a>.",

  { h: "Sources", id: "sources" },
  sourceTable("en"),
];

export const yellowRiverSilt: Record<Lang, Analysis> = {
  zh: {
    title: "黄河还黄吗",
    dek: "一米深的黄河水，从前沉下 27 毫米沙，现在 4.4 毫米。少掉的沙，约九成没有离开山坡和沟；下大雨的那几天，河还是老样子。",
    date: "2026 年 12 月",
    minutes: 12,
    blocks: zhBlocks,
    notes: [],
  },
  en: {
    title: "Is the Yellow River still yellow?",
    dek: "A metre of Yellow River water used to drop 27 mm of silt. Now it drops 4.4. About nine-tenths of what is missing never left the slopes and gullies, and for a few days of heavy rain the river is what it always was.",
    date: "December 2026",
    minutes: 14,
    blocks: enBlocks,
    notes: [],
  },
};

const layout = (l: Lang): AnalysisLayout => {
  const zh = l === "zh";
  return {
    intro: "why",
    leadSub: zh ? "潼关七十年的水沙记录，和几篇说法不一的归因论文。" : "Seventy years of records at Tongguan, and the papers that disagree about the causes.",
    stats: zh
      ? [
          { num: "27 → 4.4 毫米", lbl: "一米深的水沉下的沙", sub: "潼关，1956—1969 年与 2016—2025 年" },
          { num: "85%—91%", lbl: "输沙量减少", sub: "三个起点、两段“现在”，六种算法" },
          { num: "约九成", lbl: "少掉的沙没有冲下来", sub: "五站泥沙账，2010—2019 年" },
          { num: "216 毫米", lbl: "2025 年 7 月 28 日", sub: "潼关当年最大含沙量，291 公斤每立方米" },
        ]
      : [
          { num: "27 → 4.4 mm", lbl: "Silt from a metre of water", sub: "Tongguan, 1956–1969 and 2016–2025" },
          { num: "85–91%", lbl: "Fall in the yearly load", sub: "Three baselines, two versions of now" },
          { num: "About 9 in 10", lbl: "Of the missing silt never washed off", sub: "Account for five stations, 2010–2019" },
          { num: "216 mm", lbl: "On 28 July 2025", sub: "The year’s peak at Tongguan, 291 kg/m³" },
        ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: zh ? "做法" : "Approach",
    setupTitle: zh ? "数从哪里来，怎样比" : "Where the figures come from and how they are compared",
    setup: zh
      ? [
          "主站用潼关，1956—2025 年逐年一行；陕县、花园口和利津各自成列，不和潼关连成一条线。",
          "输沙量、含沙量、侵蚀量和淤积量分开写。实测的数、论文推算的数和还不清楚的，在文中分别说明。",
          { note: "归因份额随基准年、范围和方法而变，本文只并列，不平均。", title: "先说一个前提" },
        ]
      : [
          "Tongguan is the main station, one row a year from 1956 to 2025. Shanxian, Huayuankou and Lijin are kept in columns of their own and never joined to it.",
          "Load, concentration, erosion and deposition are kept apart, and the text says which figures were measured, which are estimates from papers, and what is not known.",
          { note: "Shares given to each cause change with the base years, the area and the method. They are set side by side here and not averaged.", title: "One condition first" },
        ],
    findings: zh
      ? [
          { id: "less", h: "从 1956—1969 年到最近十年，潼关每年过的沙少了 88%；换别的算法，在 85% 到 91% 之间。", kicker: "少了多少" },
          { id: "rain", h: "2010 年代的雨比五六十年代略多，沙只有九分之一。", kicker: "雨" },
          { id: "ledger", h: "少掉的沙，约九成没有离开山坡和沟；草木占一半上下，淤地坝占多少，论文之间能差四倍。", kicker: "沙去了哪里" },
          { id: "flood", h: "一年里仍有几天，黄河和从前一样浑。", kicker: "几天的老样子" },
          { id: "last", h: "坝库在变满，草木接近水的上限；多数预测认为几十年内回不到从前，但会比现在多一些。", kicker: "能不能维持" },
          { id: "lower", h: "下游河床还在往下切，只是越来越慢；河口够不够沙，还没有定论。", kicker: "下游与河口" },
        ]
      : [
          { id: "less", h: "From 1956–1969 to the last ten years, the silt passing Tongguan fell by 88%; other ways of counting give 85% to 91%.", kicker: "How much less" },
          { id: "rain", h: "The 2010s had slightly more rain than the 1950s and 60s, and a ninth of the silt.", kicker: "Rain" },
          { id: "ledger", h: "About nine-tenths of the missing silt never left the slopes and gullies. Plants account for roughly half; on check dams the papers differ fourfold.", kicker: "Where it went" },
          { id: "flood", h: "For a few days a year the river is as muddy as it ever was.", kicker: "A few old days" },
          { id: "last", h: "Dams are filling and plants are near the limit of their water. Most forecasts see no return to the old load within decades, but somewhat more silt than now.", kicker: "Can it last" },
          { id: "lower", h: "The lower river is still cutting down, more slowly each decade. Whether the delta gets enough silt is unsettled.", kicker: "Downstream" },
        ],
    after: ["before", "limits"],
    afterMeta: zh
      ? { before: { kicker: "往前看" }, limits: { kicker: "局限" } }
      : { before: { kicker: "Further back" }, limits: { kicker: "Limits" } },
    appendix: ["method", "sources"],
    authors: zh
      ? [
          "选题、核查与写作：Dongxu Lee。",
          "文献查找、脚本与初稿整理借助了 AI 助手，文中所有判断由作者负责。",
          "感谢水利部、黄河水利委员会历年公报的编写者，以及公开整理数据的研究者。",
        ]
      : [
          "Topic, verification and writing: Dongxu Lee.",
          "An AI assistant helped to find literature, write scripts and prepare the first draft; all judgements are the author’s own.",
          "Thanks to those who compile the yearly bulletins of the Ministry of Water Resources and the Yellow River Conservancy Commission, and to the researchers who publish their data.",
        ],
  };
};

export const yellowRiverSiltLayout: Record<Lang, AnalysisLayout> = { zh: layout("zh"), en: layout("en") };
