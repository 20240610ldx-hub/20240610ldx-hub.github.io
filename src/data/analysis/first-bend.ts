/**
 * The report of the First Bend study: ninety-three years of geologists walking into Yunnan, counting
 * pebbles, dating zircons, and arguing over where the Jinsha used to run — written with deliberate
 * variation in paragraph rhythm and paired with seven custom terrain and geological plates.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import { firstBend as S } from "../studies/first-bend";
import SOURCES from "../forms/bend-sources.json";

const DEM =
  "Copernicus DEM GLO-30, produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.";

const READ: Record<string, { zh: string; en: string }> = {
  full: { zh: "读过全文", en: "read in full" },
  part: { zh: "读了主要部分", en: "main parts read" },
  quoted: { zh: "只见到摘要或引述", en: "abstract or quotation only" },
};

const source = (x: (typeof SOURCES)[number], zh: boolean) => {
  const by = `${zh ? x.authors_zh : x.authors_en}${zh ? "，" : ", "}${x.year}${zh ? " 年" : ""}`;
  const r = READ[x.read];
  const named = x.doi ? `<a href="https://doi.org/${x.doi}" rel="noopener">${by}</a>` : by;
  return zh
    ? `${named}${x.published_in ? `，${x.published_in}` : ""}（${r.zh}）`
    : `${named}${x.published_in ? `, ${x.published_in.replace("（录用稿）", " (accepted manuscript)")}` : ""} (${r.en})`;
};

const zhBlocks: Block[] = [
  { h: "一条江的九十年悬案", id: "why" },
  "从青藏高原一路奔向东南的金沙江，在滇西北的石鼓镇突然煞住，不到一公里之内折出一个 110 度的急弯，掉头朝东北劈进玉龙雪山与哈巴雪山之间。站到高处俯瞰，那道弯像一把硬生生拗折的银尺。",
  "它从前究竟是不是一直往南流的？为了弄清这个问题，本研究把 1933 年至今的 <b>24 份</b>中外文献摊开逐一核对——能找原文的绝不靠转述——又在 30 米精度的 Copernicus 地形数据上把石鼓、宽谷与虎跳峡重新量了一遍。",
  "九十多年过去，工具从手绘地形图换到钻机、再到激光测锆石，答案却一改再改。下面的河汊图，记着每一拨人站到了哪一条水路上。",

  { h: "地图上的猜想：江原来一直往南", id: "map" },
  "1930 年代的地理学家摊开地图，几乎一眼就认定了这是一起“河流袭夺”：古金沙江原本顺着山势径直南下，直到长江的源头一路向西溯源切开山岭，把这条大江拦腰截走。",
  { slot: "turn" },
  "图上的破绽太显眼了。石鼓的弯折得太急，几条支流汇入干流的角度又像是逆着江水；而就在急弯正南，一条宽阔得不成比例的谷地一路伸向剑川，谷底却只躺着几条小溪和一串湖泊。早年间民间本就有传说，巴可在 1912 年记下、巴尔博在 1936 年转述：当地人相信金沙江上游从前往南流，经漾濞汇进了澜沧江。学界很快分成两派——丁文江认为它入了澜沧江，李春昱（1933）和巴尔博（1936）则认为它经高出江面 600 米的风口直下剑川，最后并入红河。",
  "但 1959 年真正走进山里的任美锷等人回头翻看这些早期论文，只甩下一句极不客气的评语：“大部是从地图上来分析，或仅根据走马看花的路线观察。”（《地理学报》，1959，第 136 页）",

  { h: "进山去看：拐点不在石鼓，在下游的三股水", id: "field" },
  "1959 年，任美锷与四位同事把脚印踩进了石鼓周边的河谷。他们的第一个结论就颠覆了地图派的直觉：“石鼓附近的弯曲不是袭夺湾，而是两组断层线的汇合点。”（《地理学报》，1959，第 153 页）",
  "在他们看来，江水真正改道的地方并不在石鼓，而在东北方约 9 公里外的<b>三股水</b>。古金沙江是在那里掉头向南，经雄古、白汉场流向剑川。他们摆出了四样野外证据：长达约 50 公里的宽谷、谷坡上的三级阶地、串珠状的洼地与湖泊，以及龙应村一带出露的砾岩——里面混杂着与石鼓周边相似的大理岩和火成岩。至于江水过了剑川究竟去了哪条海，五位作者非常诚实：“关于这个问题，因牵涉的地区很广，我们未曾亲临调查，尚不能定论。”（同上，第 154 页）",
  { slot: "profile" },
  "那次考察还留下一桩阴差阳错的公案。任美锷一行上山寻找李春昱提到的古河风口，在海拔约 2,700 米的高原面上找到一处洼地，却不见半点河流冲刷的痕迹。四年后才有人点破：他们找错地方了。李春昱说的风口根本不在高原顶上，就躺在宽谷里，高出江面约 600 米。我们在 30 米地形数据上重新沿谷底走了一遍，连通金沙江与剑湖的最低分水处海拔 <b>2,398 米</b>，高出石鼓江面 <b>581 米</b>——和九十多年前那双眼睛估出的数字，差得并不远。",

  { h: "把石头再数一遍：宽谷更像断裂造的", id: "stones" },
  "1959 年的报告里，有一处小小的留白：雄古田地里捡到过几块磨得滚圆的“江边石”，作者谨慎地注明“还待考证”。四年后，沈玉昌和杨逸畴进村一打听，谜底让人哭笑不得——“证实那几块卵石是牧童从江边带上来抛弃在山坡上的。”（《地理学报》，1963，第 99 页）",
  "牧童的石头撤下去了，更致命的拆台来自龙应村那片砾岩。沈玉昌、杨逸畴逐块敲开来看，里面清一色是石灰岩和大理岩化的灰岩，并无火成岩；1989 年何浩生等人索性做了统计，龙应村砾岩里石灰岩高达 <b>93%</b>。回头数金沙江自己留下的河床砾石，石灰岩少得多——1963 年数出来是 <b>10%—15%</b>，1989 年数出来是 <b>30%—47%</b>。两拨人自己对不上，可离 93% 都差了十万八千里。",
  { slot: "pebbles" },
  "紧接着，宽谷两侧的“河流阶地”也站不住了。1982 年，许仲路与李行健实测东侧顶面高程，发现它在 20 公里距离内居然从北往南拔高了约 <b>530 米</b>——“显然，这是任何河流阶地所不可能有的现象。”（《地理学报》，1982，第 331 页）2016 年，Wei 等人（<em>Gondwana Research</em>）干脆在谷里打了两口钻孔：一口在 97 米处碰到基岩，另一口打到 69 米仍未见底，取上来的全是山前冲积扇和沼泽沉积，连一捧像样的大河河砂都没有。就连主张古河改道的 Clark 等人（<em>Tectonics</em>，2004）也承认，石鼓往南这条宽谷多半是剑川断裂拉开的一串断陷盆地，并非废弃的古河道。",
  { slot: "valleys" },
  "我们用同一把尺子在地形数据里量过谷宽：分水处两侧的宽谷，其实只有石鼓以上金沙江本谷宽度的六到八成。",
  "不过，宽谷不是江留下的，不等于江从来没有往南流过。何浩生等人细数过的江边阶地，只管得到最近两百多万年。",

  { h: "沙粒说起一条更早的江", id: "sand" },
  "把时间轴猛地往回拨十倍，故事又翻了一页。",
  "剑川城西海拔 2,500—3,000 米的山坡上，压着一套最厚约 <b>800 米</b>的古老河流砂岩。2004 年，Clark 等人注意到它和往南通向红河上游的另外三处砂岩长得极像，于是猜想：几千万年前，曾有一条大河从今天的高地之上奔向红河。2021 年之后，几支团队陆续对这套老砂岩里的碎屑锆石和钾长石测年、追来源，读出了一段相似的转折——下部沙粒带着金沙江上游的岩石指纹，到了上部突然换成了本地石头的成分。一条古江，似乎真的曾在远古流过剑川，后来断了。",
  { slot: "dates" },
  "可它究竟什么时候断的？各家论文吵得不可开交。Zheng 等人（<em>Geology</em>，2021）用剑川盆地的沉积与火山岩定年，推算转向在约 <b>3,500 万年前</b>以后启动、<b>2,800 万年前</b>以后完成；Zhang 等人（<em>Geomorphology</em>，2023）把截止线推到不晚于 <b>3,700 万年前</b>；另一支团队（<em>Geomorphology</em>，2022）从支流纵剖面反推，给出 <b>2,800 万至 2,000 万年前</b>。再往早一点看，Kong 等人（<em>G-Cubed</em>，2012）测的是更靠西的通甸、马登、南涧一线河砂（埋藏 170 万至 870 万年以上），一口咬定第一湾迟至 <b>170 万至 130 万年前</b>才成形。到了 2025 年，Cao 等人（<em>PNAS</em>）又把红河一票否决：江从前接的是澜沧江，压根没进过红河。",
  {
    side: "锆石硬得惊人。一颗几千万年前从上游冲下来的锆石，埋进老砂岩里，后来山抬起来、老砂岩被雨水冲垮，这颗锆石又被搬进新地层里二次安家——测出来依然像从远方来的。正因为这种“再循环”，同一套双河组砂岩，2023 年的论文判它来自本地，2026 年的 <em>EPSL</em> 论文却判它来自远方；加上剑川砂岩里量到的古水流方向并不一律向南，Li 等人（<em>JGR Earth Surface</em>，2024）汇总全部已发表锆石后只能摊手：现有数据既不足以支持、也不足以否定古金沙江曾接入红河。",
    title: "为什么同一把沙，能读出相反的答案",
  },

  { h: "也许，江水拐了不止一次", id: "twice" },
  "正当人们以为“早改道”还是“晚改道”总得二选一时，2026 年 Zhao 等人（<em>Earth and Planetary Science Letters</em>）抛出了第三种可能：江可能往南折返过不止一次。",
  "他们在大理盆地的大松坪剖面取了十个样。670 万年以前的砂层里，<b>71%—84%</b> 的锆石来自金沙江上游；620 万年以来的砂层里，绝大多数却换成了近处来源。作者据此推断，大约 <b>740 万年前</b>金沙江又一次改道南下、灌进大理盆地，直到 <b>640 万年前</b>才摆回今天的方向。有趣的是，大松坪的砾石早在 1959 年就写进了任美锷的待查清单；1963 年沈玉昌查过剖面顶部，九成以上是本地石头。六十多年后，新研究往更深的层位挖了下去。",
  { slot: "caves" },
  "但这个新故事还带着两道硬伤。老层位一共只采到两个样；而且论文的数值模型只要换一组地表侵蚀参数，第二次转向就会凭空消失（作者认为原参数更贴合当地）。更绕不开的是另一组实打实的高度：2016 年 McPhillips 等人（<em>Geophysical Research Letters</em>）在石鼓以西的三个溶洞里发现了江水带进去的石英砾石，海拔分别为 <b>2,285、2,905 和 3,320 米</b>，埋藏年龄约 <b>920 万至 1,240 万年</b>。按今天的高程看，早在 920 万年前，金沙江就已经切到今天宽谷分水处以下 113 米的位置；要让它在 740 万年前重新翻回南边，河床必须先被抬起来。2026 年论文的解释是玉龙与哈巴雪山抬升快过江水下切、把江面垫高了——但究竟垫高了多少，正文没有算。",
  "我们拿今天的地形替它算了一笔账。如果把石鼓下游 44 公里的虎跳峡上口彻底堵死（那里江面海拔 1,796 米），江水必须连涨约 <b>600 米</b>、漫过 2,398 米的分水处，才会往南经剑川翻进澜沧江水系。到那时，上游会蓄起一片面积至少 <b>1,250 平方公里</b>、蓄水量超过 <b>326 立方千米</b>的巨湖；按石鼓附近 1954—1955 年平均每秒 1,640 立方米的流量、且不计蒸发渗漏，灌满它需要 <b>6.3 年</b>。",
  "当然，这笔账算的是今天的山。从来没有证据表明，虎跳峡口站过这样一道六百米高的大坝。",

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
  "回到原文并非多此一举——2012 年的一篇英文论文曾把沈玉昌、杨逸畴列在“支持河流袭夺”的阵营里，而翻开 1963 年《地理学报》原文，两人的结论恰恰相反。",
  { h3: "二、地形实测：分水处、谷宽与假想之坝" },
  "所有地形量算均基于 30 米分辨率的 Copernicus DEM GLO-30。分水处定义为连通金沙江面与剑湖的最低鞍部；在给高程叠加随机噪声重算 24 次的敏感性检验中，该鞍部高出石鼓江面的高度落在 <b>575 至 589 米</b>之间。谷宽在高于谷底 50、100、200 米三个切面上分别量取：分水处南北各 5 公里内的中位数为 <b>749、1,133、1,836 米</b>，石鼓以上 60 公里金沙江本谷为 <b>1,173、1,535、2,264 米</b>；换用不同统计口径，前者与后者之比始终在 <b>0.56 至 0.86</b> 之间。",
  "假想堵江试验将坝址设在石鼓下游 44 公里处（江面 1,796 米）：水位涨至 2,398 米即向南翻入剑川—澜沧江水系，而向东绕行则需涨至 2,664 米。湖泊面积按 2,394 米水位计算，因数据北界截于北纬 28 度，所得 1,250 平方公里与 326 立方千米均为下限；按石鼓水文站 1954—1955 年均流量 1,640 立方米/秒（未扣蒸发渗漏）折算，蓄满耗时 6.3 年。",
  `地形数据版权声明：${DEM}`,

  { h: "附录：出处", id: "sources" },
  "以下 24 份材料按年份排列，括号内注明实际阅读深度；每篇所看对象、指向水系与方法局限均收入可下载数据表。",
  { list: SOURCES.map((x) => source(x, true)) },
  { h3: "地表与地名" },
  '开场地形的地表颜色依据 <a href="https://esa-worldcover.org/en" rel="noopener">ESA WorldCover 2021</a> (<a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.',
  '地名坐标：© <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a> (ODbL).',
];

const enBlocks: Block[] = [
  { h: "Ninety years at one sharp corner", id: "why" },
  "Coming down off the Tibetan Plateau to the south-east, the Jinsha River hits the town of Shigu and executes a 110-degree hairpin within a single kilometre, swinging north-east to slice straight between Yulong and Haba Snow Mountains. From the air it looks like a silver ruler snapped in two.",
  "Did the river once keep going south? To trace how that question has been answered—and overturned—this study compared <b>24 works</b> from 1933 to 2026, reading originals whenever they could be found, and re-measured the ground around Shigu, the valley to its south, and Tiger Leaping Gorge on 30-metre Copernicus terrain data.",
  "Over ninety years the tools moved from ink maps to rock hammers, drill rigs, and laser-dated grains of sand, yet the verdict refused to stay still. The braided channels below show where each group of authors sent the old river.",

  { h: "A guess from the map: the river once ran straight on south", id: "map" },
  "To geologists unfolding maps in the 1930s, Shigu looked like a textbook river capture: an ancient Jinsha that once flowed straight south until the headwaters of the Yangtze ate westward through the mountains and stole it.",
  { slot: "turn" },
  "On paper the clues practically shouted. The turn was unnaturally abrupt; tributaries met the main stem at barbed angles, as if aiming the other way; and directly south stretched a broad valley holding only small creeks and a string of lakes. Local memory ran along the same line—recorded by Jacques Bacot in 1912 and retold by G. B. Barbour in 1936—that the upper river once emptied south into the Mekong via Yangbi. Even then the map readers split over the outlet: Ding Wenjiang sent the old river to the Mekong, while Li Chunyu (1933) and Barbour (1936) sent it over a wind gap 600 metres above the river, down through Jianchuan, and into the Red River.",
  "When Ren Mei’e and his colleagues finally walked those hills in 1959, their verdict on the early literature was blunt: “mostly analysis from maps, or no more than a hurried look along the road.” (<em>Acta Geographica Sinica</em>, 1959, p. 136)",

  { h: "Going to look: the turn was not at Shigu, but at Sangushui", id: "field" },
  "Ren Mei’e’s five-person field party inverted the map-room consensus on its very first point. “The curve near Shigu is not an elbow of capture,” they wrote in 1959. “It is where two sets of faults meet.” (p. 153)",
  "In their reconstruction, the old river had actually turned south about 9 km farther north-east, at <b>Sangushui</b>, running past Xionggu and Baihanchang to Jianchuan. They stacked four pieces of field evidence: a wide valley roughly 50 km long, three terrace levels, a chain of hollows and lakes, and a conglomerate at Longying village containing marble and igneous rock resembling outcrops near Shigu. Beyond Jianchuan they refused to guess: “The area involved is very wide and we have not been to look, so this cannot yet be settled.” (p. 154)",
  { slot: "profile" },
  "That expedition also produced a quiet comedy of cross-purposes. Searching for the wind gap described before them, Ren’s team inspected a plateau hollow at about 2,700 m and found no trace of a river. Four years later another team pointed out they had looked in the wrong place: Li Chunyu’s gap sat down inside the wide valley itself, roughly 600 m above the river. Measured afresh on 30-metre terrain data for this study, the lowest saddle connecting the Jinsha to Jianhu Lake stands at <b>2,398 m</b>—exactly <b>581 m</b> above the water at Shigu, remarkably close to Li’s 1933 estimate.",

  { h: "The stones counted again: a fault valley, not a river bed", id: "stones" },
  "One loose end in the 1959 report was a handful of water-rounded “riverside stones” found in the fields at Xionggu, marked as needing verification. In 1963 Shen Yuchang and Yang Yichou simply asked the locals. “Those few pebbles proved to have been brought up from the river by herd boys and dropped on the slope.” (<em>Acta Geographica Sinica</em>, 1963, p. 99)",
  "Worse trouble waited in the Longying conglomerate. Shen and Yang broke open the clasts and found only limestone and marbled limestone, with no igneous rock at all; in 1989 He Haosheng and colleagues counted <b>93%</b> limestone there. By contrast, gravel beds laid down by the Jinsha itself carry far less limestone—<b>10–15%</b> in the 1963 count, <b>30–47%</b> in 1989. Those two counts disagree with each other, yet both sit worlds away from 93%.",
  { slot: "pebbles" },
  "Then the “river terraces” collapsed too. In 1982 Xu Zhonglu and Li Xingjian surveyed the eastern bench and found it climbing roughly <b>530 m</b> southward over 20 km—“which plainly no river terrace could do.” (<em>Acta Geographica Sinica</em>, 1982, p. 331) In 2016 Wei et al. (<em>Gondwana Research</em>) drilled two boreholes into the valley floor: one hit bedrock at 97 m, the other was still in sediment at 69 m, and both pulled up alluvial-fan and swamp deposits with zero big-river sand. Even Clark et al. (<em>Tectonics</em>, 2004), champions of ancient capture, conceded that the valley itself was most likely carved by the Jianchuan Fault.",
  { slot: "valleys" },
  "Measured with one yardstick on our terrain data, the valley around the divide is only six- to eight-tenths as wide as the Jinsha’s own gorge above Shigu.",
  "Yet proving the river did not carve this valley does not prove it never ran south. The terraces He and colleagues studied only reach back two million years or so.",

  { h: "The sand remembers a much older river", id: "sand" },
  "Wind the clock back ten times further, and the trail reappears in solid stone.",
  "High in the hills west of Jianchuan, at 2,500 to 3,000 m, sits an ancient river sandstone up to <b>800 m</b> thick. In 2004 Clark and colleagues linked it tentatively with three similar outcrops leading toward the head of the Red River. Since 2021, teams dating individual zircon and feldspar grains in that sandstone have read a common shift: sand near the base carries the fingerprint of the upper Jinsha, while higher beds turn local. Tens of millions of years ago, a major river may indeed have flowed south through Jianchuan—and then been cut off.",
  { slot: "dates" },
  "Ask when, and consensus scatters across thirty-five million years. Zheng et al. (<em>Geology</em>, 2021) place the reorganization beginning after about <b>35 million years ago</b> and finishing after <b>28 million</b>. Zhang et al. (<em>Geomorphology</em>, 2023) push the cutoff to no later than <b>37 million years ago</b>, while another study (<em>Geomorphology</em>, 2022) inverts tributary profiles to get <b>28 to 20 million</b>. Farther west along Tongdian, Madeng, and Nanjian, Kong et al. (<em>G-Cubed</em>, 2012) dated buried river sand (1.7 to >8.7 Ma) and argued the First Bend formed only <b>1.7 to 1.3 million years ago</b>. Then in 2025 Cao et al. (<em>PNAS</em>) ruled out the Red River altogether: the old river drained to the Mekong, never to the Red.",
  {
    side: "Zircon is almost indestructible. A crystal washed off the plateau tens of millions of years ago can be locked into sandstone, eroded out when the mountains rise, and re-buried in a younger basin—still looking as though it just arrived from upstream. Because of that recycling, the exact same Shuanghe Formation is read as local by a 2023 paper and as distant by a 2026 paper in <em>EPSL</em>. Combined with ancient currents in the Jianchuan sandstone that do not all point south, Li et al. (<em>JGR Earth Surface</em>, 2024) pooled every published zircon dataset and concluded it can neither support nor refute a former link to the Red River.",
    title: "Why the same handful of sand yields opposite answers",
  },

  { h: "It may have turned more than once", id: "twice" },
  "Just when the debate seemed boxed into “early capture” versus “late capture,” Zhao et al. (<em>Earth and Planetary Science Letters</em>, 2026) offered a third twist: the river may have swung south again.",
  "From ten samples at the Dasongping section in the Dali Basin, they found that <b>71–84%</b> of zircons older than 6.7 million years matched the upper Jinsha, whereas sand younger than 6.2 million came mostly from nearby rock. They infer a second southward diversion into Dali around <b>7.4 million years ago</b>, swinging back north-east by <b>6.4 million</b>. Dasongping’s gravels had been sitting on Ren Mei’e’s open-questions list since 1959; Shen and Yang checked the top in 1963 and found over nine-tenths local pebbles. Six decades later, the drill went deeper.",
  { slot: "caves" },
  "The claim is still young, and two obstacles stand in its way. Only two samples anchor the older stretch, and swapping erosion parameters in the paper’s landscape model makes the second turn disappear (though the authors argue their baseline set fits best). Harder still are three river-pebble caves west of Shigu dated by McPhillips et al. (<em>Geophysical Research Letters</em>, 2016) at <b>2,285, 2,905, and 3,320 m</b>, buried for roughly <b>9.2 to 12.4 million years</b>. By modern elevations, the river had already incised 113 m below the wide valley’s divide by 9.2 million years ago. To spill south again at 7.4 million, its bed would first have had to be lifted—by rapid uplift of the Yulong and Haba massifs, the 2026 paper suggests, without putting a figure on how high.",
  "We tested the geometry on today’s mountains. Plug the head of Tiger Leaping Gorge 44 km below Shigu (river elevation 1,796 m), and water must rise roughly <b>600 m</b> to top the 2,398 m saddle and drain south into the Mekong. That reservoir would flood at least <b>1,250 km²</b> and hold more than <b>326 km³</b>; at the 1954–1955 mean discharge near Shigu (1,640 m³/s, ignoring evaporation and seepage), filling it would take <b>6.3 years</b>.",
  "That sum belongs to today’s relief. Nothing in the rock says such a dam ever stood there.",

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
  "Going back to the source pays off: one 2012 paper placed Shen Yuchang and Yang Yichou in the pro-capture camp, whereas their 1963 paper argued the exact opposite.",
  { h3: "2. Terrain measurements and the imaginary dam" },
  "All ground measurements use 30-metre Copernicus DEM GLO-30. The divide is the lowest saddle connecting the Jinsha to Jianhu Lake; across 24 runs with random elevation noise added, its height above Shigu stays between <b>575 and 589 m</b>. Valley widths at 50, 100, and 200 m above the floor yield medians of <b>749, 1,133, and 1,836 m</b> within 5 km of the divide, versus <b>1,173, 1,535, and 2,264 m</b> along the 60 km of Jinsha valley above Shigu (width ratios <b>0.56 to 0.86</b> across variants).",
  "The blockage test places a dam 44 km downstream of Shigu (river at 1,796 m): water spills south at 2,398 m versus eastward at 2,664 m. Lake extent is computed at 2,394 m and clipped at 28° N, making 1,250 km² and 326 km³ strict lower bounds; dividing by the 1954–1955 Shigu gauge mean (1,640 m³/s, no losses) gives 6.3 years.",
  `Terrain credit: ${DEM}`,

  { h: "Appendix: Sources", id: "sources" },
  "Listed chronologically with reading depth in brackets; what each work examined, where it routed the river, and its limits appear in the downloadable tables.",
  { list: SOURCES.map((x) => source(x, false)) },
  { h3: "Land cover and place names" },
  'Land colours in the opening relief are based on <a href="https://esa-worldcover.org/en" rel="noopener">ESA WorldCover 2021</a> (<a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.',
  'Place coordinates: © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a> (ODbL).',
];

const report = (l: Lang): Analysis => ({
  title: S.title[l],
  dek: S.dek[l],
  date: l === "zh" ? "2026 年 12 月" : "December 2026",
  minutes: l === "zh" ? 10 : 12,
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
        ]
      : [
          { id: "map", kicker: "On the map", h: "A guess from the map: the river once ran straight on south" },
          { id: "field", kicker: "Into the hills, 1959", h: "Going to look: the turn was not at Shigu, but at Sangushui" },
          { id: "stones", kicker: "Herd boys & pebbles", h: "The stones counted again: a fault valley, not a river bed" },
          { id: "sand", kicker: "Thirty-million-year sand", h: "The sand remembers a much older river" },
          { id: "twice", kicker: "More than one turn?", h: "It may have turned more than once" },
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
