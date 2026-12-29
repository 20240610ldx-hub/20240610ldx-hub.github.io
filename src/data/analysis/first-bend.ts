/**
 * The report of the First Bend study, in the order the answer changed: the map, the field, the stones, the sand,
 * a second turn. Figures are drawn by components/bend; the measured facts and quotations are those of
 * data/studies/first-bend.ts, and the page adds nothing that is not there or in public/data/research/first-bend.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import { firstBend as S } from "../studies/first-bend";
import SOURCES from "../forms/bend-sources.json";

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
      ? "表 1. 24 份材料，按年份排，括号里写明读到哪一步。"
      : "Table 1. The 24 works in order of year; the brackets say how much of each was read.",
    fold: 8,
    stack: true,
  },
});

type Row = [id: string, zh: string, en: string];
const SECTIONS: Row[] = [
  ["map", "地图上的猜想：江原来一直往南", "A guess from the map: the river once ran straight on south"],
  ["field", "进山去看：拐点不在石鼓，在下游的三股水", "Going to look: the turn was not at Shigu but farther down, at Sangushui"],
  ["stones", "把石头再数一遍：宽谷更像断裂造的，不像江留下的", "The stones counted again: the valley looks like the work of faults, not of the river"],
  ["sand", "沙粒说起一条更早的江", "The sand tells of an older river"],
  ["twice", "也许拐了不止一次", "It may have turned more than once"],
  ["ages", "证据各有各的年纪", "Each kind of evidence has an age of its own"],
];
const heading = (id: string, l: Lang): Block => ({ h: SECTIONS.find((r) => r[0] === id)![l === "zh" ? 1 : 2], id });

const zhBlocks: Block[] = [
  { h: "一个急弯，九十多年的争论", id: "why" },
  "金沙江是长江的上游，从青藏高原一路往东南流。到了云南丽江西边的石鼓镇，它在一公里之内转过 110 度，掉头往东北，钻进玉龙雪山和哈巴雪山之间的虎跳峡。这道弯就叫长江第一湾。",
  "石鼓正南有一条宽谷，看上去像是给大江留的，里面却只有小溪和几个湖。江从前是不是一直往南流的？",
  "本研究比对了 1933 年到 2026 年的 <b>24 份</b>材料，能读到原文的都读原文，又在 30 米精度的地形数据上把石鼓、宽谷和虎跳峡重新量了一遍。",

  heading("map", "zh"),
  "1930 年代的地理学家摊开地图，看见的多半是一次“袭夺”：古金沙江原来顺着山势直往南去，后来长江的源头往西越伸越长，切穿山岭，在石鼓把它截了过去。",
  { slot: "turn" },
  "图上的依据有三样。弯得太急；几条支流汇进来的角度，像是逆着江水；急弯正南又有一条宽谷，一路伸到剑川。民间也有传说，巴可 1912 年记下，巴尔博 1936 年转述：江的上游从前往南流，经漾濞注入澜沧江。",
  "江往南去了哪里，当时就有两说。丁文江说入澜沧江。李春昱（1933）和巴尔博（1936）说，江经过一处高出江面 600 米的风口到剑川，最后入红河。",
  "这三样依据，每一样都还有别的解释。两组断裂交会的地方，江顺着破碎带走，也会折成尖角。支流沿着次一级的断裂斜插进来，也会像倒着流。空着的宽谷，可以是断流的旧河床，也可以是断层拉开的一串盆地。只看等高线分不出来，得进山看石头。",
  "1956 年李承三怀疑宽谷是冰川刨的，1957 年袁复礼说那只是一道切得很深的河曲。1959 年，任美锷等人从山里回来，对前二十多年的讨论写了一句评语：“大部是从地图上来分析，或仅根据走马看花的路线观察。”（《地理学报》，1959，第 136 页）",

  heading("field", "zh"),
  "1959 年，任美锷、包浩生、韩同春、王飞燕、黄培华五人发表了实地考察的结果。第一条就和地图上的看法不同：“石鼓附近的弯曲不是袭夺湾，而是两组断层线的汇合点。”（《地理学报》，1959，第 153 页）",
  "他们认为，江真正改道的地方在石鼓东北约 9 公里的<b>三股水</b>。古金沙江从那里转向南，经雄古、白汉场到剑川。证据有四样：一条约 50 公里长的宽谷，谷坡上的三级阶地，一串洼地和湖，还有龙应村的砾岩，里面有石鼓一带的大理岩和火成岩。江过了剑川往哪里去，他们照实写道：“关于这个问题，因牵涉的地区很广，我们未曾亲临调查，尚不能定论。”（同上，第 154 页）",
  { slot: "profile" },
  "他们也去找过李春昱说的风口，在海拔约 2700 米的高原面上找到一处洼地，没有河流的痕迹。四年后有人指出，那不是李春昱说的地方：他的风口就在宽谷里，高出江面约 600 米。",
  "本研究沿谷底重新量了一遍。连通金沙江和剑湖的最低处，也就是分水处，海拔 <b>2398 米</b>，高出石鼓江面 <b>581 米</b>。给高程加上随机误差重算 24 次，这个数在 575 到 589 米之间，和九十多年前李春昱的数相近。",

  heading("stones", "zh"),
  "1959 年的报告里有一处存疑。雄古的田里有几块磨得很圆的石头，当地人叫“江边石”，作者写的是“还待考证”。",
  "四年后，沈玉昌、杨逸畴去打听清楚了，“证实那几块卵石是牧童从江边带上来抛弃在山坡上的。”（《地理学报》，1963，第 99 页）",
  "更要紧的是龙应村的砾岩。沈、杨二人说，里面全是石灰岩和大理岩化的灰岩，没有火成岩。1989 年何浩生等人作了统计，石灰岩占 <b>93%</b>。金沙江自己留下的砾石里，石灰岩少得多：1963 年说占 <b>10%—15%</b>，1989 年说占 <b>30%—47%</b>。这两个数彼此对不上，但都远低于 93%。",
  { slot: "pebbles" },
  "谷两边的“阶地”也有问题。1982 年许仲路、李行健量出，东侧的顶面在 20 公里之内往南升高了约 <b>530 米</b>，“显然，这是任何河流阶地所不可能有的现象。”（《地理学报》，1982，第 331 页）",
  "2016 年，Wei 等人报告了谷里的两个钻孔（<em>Gondwana Research</em>）。一个在 97 米处碰到基岩，一个打到 69 米还没有见底，取上来的是冲积扇和沼泽的沉积，没有大河的砂。连主张江改过道的 Clark 等人（<em>Tectonics</em>，2004）也写道，这条谷多半是剑川断裂造的，不是废弃的河道。",
  "1959 年的四样证据里，阶地和砾岩没有经住复查。宽谷和湖还在，但断裂也能造出来。",
  { slot: "valleys" },
  "本研究用同一种量法比过两条谷的宽窄。在高出谷底 50、100、200 米的三个高度上，分水处南北各 5 公里的宽谷，中位数是 749、1133、1836 米；石鼓以上 60 公里的金沙江谷，是 1173、1535、2264 米。前者只有后者的六到八成。",
  "不过，宽谷不是江留下的，不等于江从来没有往南流过。何浩生等人看的江边阶地，只管得到最近两百多万年。",

  heading("sand", "zh"),
  "再早的事，要去问剑川城西的山。海拔 2500—3000 米的坡上，有一套最厚约 <b>800 米</b>的老河流砂岩。2004 年 Clark 等人注意到，它和南边通向红河上游的三处砂岩很像，猜想它们是同一条南流大河留下的。",
  "2021 年以来，几个团队给砂岩里的矿物颗粒测年龄、找来历，读出一段相近的变化：下部的砂来自金沙江上游一带，到上部换成了本地的石头。照这样读，几千万年前有一条江往南流过剑川，后来断了。",
  "一粒砂怎么说得出来历？锆石结晶的时候，把年龄锁在了里面。各处山系的锆石，年龄搭配不同，数上几百粒，就能猜这把砂从哪片山上下来。钾长石的铅同位素也因地而异。它不耐磨，多搬几次就碎了，正好帮着分辨：这把砂是刚从上游来的，还是从旁边的老地层里翻出来的。",
  { slot: "dates" },
  "什么时候断的，各家不同。Zheng 等人（<em>Geology</em>，2021）说，约 <b>3500 万年前</b>以后开始，<b>2800 万年前</b>以后才完成。Zhang 等人（<em>Geomorphology</em>，2023）说，不晚于约 <b>3700 万年前</b>。另一篇（<em>Geomorphology</em>，2022）从三条支流的坡度反推，是 <b>2800 万至 2000 万年前</b>。",
  "Kong 等人（<em>Geochemistry, Geophysics, Geosystems</em>，2012）看的是西边通甸、马登、南涧一线的河砂，埋了 170 万年到 870 万年以上。他们说，第一湾到 <b>170 万至 130 万年前</b>才形成。不过铝的测量误差有 24%—87%，锆石也可能是从老砂岩里翻出来的。",
  "江往南去，最后归了哪条江，也没有谈拢。先看今天的水怎么走。",
  { slot: "basins" },
  "Clark 等人和 Kong 等人都让古金沙江进红河。Cao 等人（<em>PNAS</em>，2025）把峡谷的冷却历史和红河沿岸的沉积放在一起看，认为江原来接的是澜沧江，从来没有进过红河。",
  "分歧有一部分出在砂本身。锆石很耐磨。几千万年前它从上游冲下来，埋进砂岩；后来山抬起来，砂岩被冲垮，它又埋进新的地层，看上去仍像远处来的。同一组砂岩，2023 年的论文算本地，2026 年的一篇（<em>Earth and Planetary Science Letters</em>，679 卷）算远方。剑川砂岩里量到的古水流，方向也不是一律向南。Li 等人（<em>JGR Earth Surface</em>，2024）汇总了已发表的锆石年龄，结论是既不足以支持、也不足以否定江曾经接到红河。",

  heading("twice", "zh"),
  "2026 年，Zhao 等人（<em>Earth and Planetary Science Letters</em>，686 卷）提出，江往南拐过不止一次。",
  "他们在大理盆地的大松坪取了十个样。670 万年以前的砂，锆石有 <b>71%—84%</b> 来自金沙江上游；620 万年以来的，多半来自近处。他们由此推断，大约 <b>740 万年前</b>江又往南改过一次道，流进大理盆地，到 <b>640 万年前</b>转回今天的方向。大松坪的砾石，1959 年就列在以后要查的问题里；1963 年查到顶部的砾石九成以上是本地的。这一次看的是更深的层位。",
  "这个说法还很新。老的那一段只有两个样；模型里换一组侵蚀参数，第二次转向就不出现，作者认为原来那组与当地更合。",
  "还有一件事要解释。石鼓以西的三个溶洞里，有江水带进去的石英砾石。砾石进了洞，照不到宇宙射线，里面的铝-26 和铍-10 各按各的快慢衰变，量两者的比例，就能算出埋了多久。McPhillips 等人（<em>Geophysical Research Letters</em>，2016）算出，最低的一处海拔 2285 米，埋了约 920 万年；最高的一处 3320 米，约 1240 万年。",
  { slot: "caves" },
  "按今天的高程看，920 万年前江已经切到分水处以下。要在 740 万年前再往南流，江面得先抬上去。Zhao 等人的解释是，玉龙雪山和哈巴雪山升得比江切得快，把江垫高了；要高多少，正文没有写。",
  "拿今天的地形可以试一次。把石鼓下游 44 公里的虎跳峡上口堵死，水要涨约 <b>600 米</b>，才会从分水处往南翻，经剑川流进澜沧江水系。那时的湖至少有 <b>1250 平方公里</b>，按石鼓的平均流量，灌满要 <b>6.3 年</b>。这笔账算的是今天的山，没有证据说那里有过这样一道坝。<a href=\"#bend-hand\">开头那块地形</a>的最后一屏，可以自己把水位拉上去，也可以在分水处两边各放一滴水。",

  heading("ages", "zh"),
  "把 24 份材料放在一起看，许多争论其实没有碰面，因为各人手里的东西年纪不同。",
  "地图只看得见今天的形状，看不出年纪。江边的阶地，说的是最近两百多万年。溶洞里的砾石，埋了九百多万到一千两百多万年。剑川的老砂岩，要往回数三千万年上下。",
  "1963 年到 2016 年的复查，问的是宽谷是不是一条不久前的旧河道，答案多半是否。它管不到三千万年前的事。反过来，就算那时真有一条江从剑川往南去，也证明不了 1959 年画在宽谷里的那条路。",

  { h: "还缺什么", id: "limits" },
  "江从前往哪里流、什么时候改的道，这里不下结论。照现有的材料看，有三处最要紧的地方还空着：大松坪老的那一段只有两个样；剑川同一组砂岩，两篇论文读出相反的来历；玉龙雪山和哈巴雪山把江垫高了多少，还没有人给出数来。",
  S.closing.statement.zh,

  { h: "附录：全部 24 份材料", id: "sources" },
  "按年份排，写明读到哪一步、看的是什么、说江往哪里去、有什么限制。点作者名可以打开原文页面，整理好的表在下载页。",
  sourceTable(true),
  { h3: "地表与地名" },
  '开场地形的地表颜色依据 <a href="https://esa-worldcover.org/en" rel="noopener">ESA WorldCover 2021</a> (<a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.',
  '地名坐标：© <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a> (ODbL).',
];

const enBlocks: Block[] = [
  { h: "One sharp turn, ninety years of argument", id: "why" },
  "The Jinsha is the upper Yangtze. It comes down from the Tibetan Plateau to the south-east as far as Shigu, a town west of Lijiang in Yunnan. There it turns through 110 degrees within a kilometre and heads north-east, into Tiger Leaping Gorge between the Yulong and Haba mountains. The turn is called the First Bend of the Yangtze.",
  "Due south of Shigu lies a wide valley that looks as if it had been made for a great river. It holds only small streams and a few lakes. Did the river once keep going south?",
  "This study compared <b>24 works</b> from 1933 to 2026, reading the originals wherever they could be had, and measured Shigu, the wide valley and Tiger Leaping Gorge afresh on 30-metre terrain data.",

  heading("map", "en"),
  "Geographers unfolding their maps in the 1930s mostly saw a river capture. The old Jinsha had run straight on south, they thought, until the head of the Yangtze worked its way west through the mountains and took it at Shigu.",
  { slot: "turn" },
  "The map offered three grounds. The turn is too sharp. Several tributaries come in at an angle, as if the river ran the other way. And due south of the turn a wide valley leads all the way to Jianchuan. There was a tradition too, noted by Jacques Bacot in 1912 and retold by G. B. Barbour in 1936: the upper river once ran south and emptied into the Mekong by way of Yangbi.",
  "Where the old river had gone was in dispute from the start. Into the Mekong, said Ding Wenjiang. Li Chunyu (1933) and Barbour (1936) took it through a gap 600 metres above the present river to Jianchuan, and so to the Red River.",
  "Each of the three grounds can be explained in another way. Where two sets of faults meet, a river following the broken rock also turns a sharp corner. Tributaries that follow lesser faults may slant in as if they ran backwards. An empty wide valley may be an abandoned bed, or a string of basins pulled open by a fault. Contours cannot tell these apart. Somebody had to go and look at the stones.",
  "In 1956 Li Chengsan suspected that glaciers had carved the valley; in 1957 Yuan Fuli took it for a deeply cut meander. In 1959 Ren Mei’e and his colleagues came back from the hills and summed up the previous quarter-century as “mostly analysis from maps, or no more than a hurried look along the road.” (<em>Acta Geographica Sinica</em>, 1959, p. 136)",

  heading("field", "en"),
  "In 1959 Ren Mei’e, Bao Haosheng, Han Tongchun, Wang Feiyan and Huang Peihua published what they had found on the ground. Their first point went against the maps: “The curve near Shigu is not an elbow of capture. It is where two sets of faults meet.” (<em>Acta Geographica Sinica</em>, 1959, p. 153)",
  "The river had really changed course, they said, at <b>Sangushui</b>, about 9 km north-east of Shigu, where the old Jinsha swung south past Xionggu and Baihanchang to Jianchuan. They had four kinds of evidence: a wide valley some 50 km long, three levels of terrace on its sides, a chain of hollows and lakes, and a conglomerate at Longying village holding marble and igneous rock like that around Shigu. On where it went beyond Jianchuan they were frank: “The area involved is very wide and we have not been to look, so this cannot yet be settled.” (p. 154)",
  { slot: "profile" },
  "They also went looking for Li Chunyu’s gap, and found a hollow in the plateau at about 2,700 m with no trace of a river. Four years later it was pointed out that this was not the place he meant: his gap was in the wide valley itself, some 600 m above the river.",
  "For this study the valley floor was measured again. The lowest place at which the Jinsha and Jianhu Lake can be joined, the sill, stands at <b>2,398 m</b>, <b>581 m</b> above the river at Shigu. With random error added to the heights and the search run 24 times, the figure stays between 575 and 589 m, close to Li Chunyu’s of ninety years ago.",

  heading("stones", "en"),
  "The report of 1959 left one thing open. In the fields at Xionggu lay a few well-rounded stones that people there called “riverside stones”. The authors marked them as still to be verified.",
  "Four years later Shen Yuchang and Yang Yichou asked around. “Those few pebbles proved to have been brought up from the river by herd boys and dropped on the slope.” (<em>Acta Geographica Sinica</em>, 1963, p. 99)",
  "The conglomerate at Longying mattered more. Shen and Yang said it was all limestone and marbled limestone, with no igneous rock. In 1989 He Haosheng and colleagues counted <b>93%</b> limestone in it. The gravel the Jinsha itself has left holds far less: <b>10–15%</b> according to the paper of 1963, <b>30–47%</b> according to that of 1989. Those two do not agree with each other, but both are well short of 93%.",
  { slot: "pebbles" },
  "The “terraces” along the valley were in trouble too. In 1982 Xu Zhonglu and Li Xingjian found that the top of the eastern one climbs about <b>530 m</b> southward within 20 km, “which plainly no river terrace could do.” (<em>Acta Geographica Sinica</em>, 1982, p. 331)",
  "In 2016 Wei and colleagues reported two boreholes in the valley (<em>Gondwana Research</em>). One met bedrock at 97 m; the other had not reached it at 69 m. Both brought up alluvial-fan and swamp deposits, with no sand from a large river. Even Clark and colleagues (<em>Tectonics</em>, 2004), who do believe the river changed course, wrote that the valley was most likely made by the Jianchuan Fault and was not an abandoned river valley.",
  "Of the four kinds of evidence of 1959, the terraces and the conglomerate did not survive the second look. The valley and the lakes are still there, but a fault can make those as well.",
  { slot: "valleys" },
  "The two valleys were measured in one way for this study. At 50, 100 and 200 m above the floor, the medians for the wide valley within 5 km of the sill are 749, 1,133 and 1,836 m. For the Jinsha’s own valley over the 60 km above Shigu they are 1,173, 1,535 and 2,264 m. The first is six- to eight-tenths as wide as the second.",
  "But that the river did not leave this valley does not mean it never ran south. The river terraces He and colleagues studied speak only for the last two million years or so.",

  heading("sand", "en"),
  "For anything older one has to ask the hills west of Jianchuan. At 2,500 to 3,000 m lies an old river sandstone up to about <b>800 m</b> thick. In 2004 Clark and colleagues noticed how like it are three outcrops farther south, leading on to the head of the Red River, and suggested that one large river running south had left them all.",
  "Since 2021 several teams have dated the mineral grains in the sandstone and traced where they came from. They read a similar change: the lower sand came from the country of the upper Jinsha, the upper part from rock near by. Read this way, a river ran south through Jianchuan tens of millions of years ago and was then cut off.",
  "How does a grain of sand say where it came from? A zircon locks in its age as it crystallises. Each range of mountains has its own mix of zircon ages, so a few hundred grains are enough to guess which hills a handful of sand came down from. The lead isotopes in feldspar also differ from place to place. Feldspar wears out: moved a few times, it breaks up. That helps to tell sand fresh from upstream from sand turned out of older beds near by.",
  { slot: "dates" },
  "They differ on when. Zheng and colleagues (<em>Geology</em>, 2021) have the change begin after about <b>35 million years ago</b> and end after <b>28 million</b>. Zhang and colleagues (<em>Geomorphology</em>, 2023) put it no later than about <b>37 million</b>. Another paper (<em>Geomorphology</em>, 2022), working back from the slopes of three tributaries, gives <b>28 to 20 million</b>.",
  "Kong and colleagues (<em>Geochemistry, Geophysics, Geosystems</em>, 2012) studied river sand farther west, around Tongdian, Madeng and Nanjian, buried for between 1.7 and more than 8.7 million years. The First Bend, they say, formed only <b>1.7 to 1.3 million years ago</b>. But the aluminium measurements carry errors of 24–87%, and the zircons may have been turned out of older sandstone.",
  "Nor is it agreed which river the old one joined. It helps to see first where the water goes today.",
  { slot: "basins" },
  "Clark, Kong and their colleagues all take the old Jinsha to the Red River. Cao and colleagues (<em>PNAS</em>, 2025), setting the cooling history of the gorges beside sediments along the Red River, hold that it once joined the Mekong and never reached the Red River at all.",
  "Part of the trouble is the sand itself. Zircon is hard-wearing. Tens of millions of years ago a grain washes down from upstream and is buried in sandstone. Later the hills rise, the sandstone is worn away, and the grain is buried again in new beds, still looking as if it came from far off. One formation is counted as local by the paper of 2023 and as distant by one of 2026 (<em>Earth and Planetary Science Letters</em>, vol. 679). Nor do the ancient currents measured in the Jianchuan sandstone all point south. Li and colleagues (<em>JGR Earth Surface</em>, 2024) gathered the published zircon ages and concluded that they can neither support nor refute a former link to the Red River.",

  heading("twice", "en"),
  "In 2026 Zhao and colleagues (<em>Earth and Planetary Science Letters</em>, vol. 686) proposed that the river had turned south more than once.",
  "They took ten samples at Dasongping, in the Dali Basin. In the sand older than 6.7 million years, <b>71–84%</b> of the zircons came from the upper Jinsha; in the sand younger than 6.2 million, most came from near by. They infer that the river turned south once more about <b>7.4 million years ago</b>, into that basin, and swung back to its present course by <b>6.4 million</b>. The gravel at Dasongping was already on the list of open questions in 1959. In 1963 the pebbles at the top were found to be more than nine-tenths local. This time it was the deeper beds that were read.",
  "The idea is new. Only two of the samples are from the older part, and with a different set of erosion parameters in the model the second turn does not appear, though the authors consider their own set the better fit.",
  "There is something else to explain. Three caves west of Shigu hold quartz pebbles carried in by the river. Once inside, out of reach of cosmic rays, the aluminium-26 and beryllium-10 in them decay each at its own rate, and the ratio of the two tells how long they have been buried. McPhillips and colleagues (<em>Geophysical Research Letters</em>, 2016) found that the pebbles in the lowest cave, at 2,285 m, have been there for about 9.2 million years, and those in the highest, at 3,320 m, for about 12.4 million.",
  { slot: "caves" },
  "Going by today’s heights, the river had cut below the sill by 9.2 million years ago. To run south again at 7.4 million it would first have had to be raised. The answer Zhao and colleagues give is that the Yulong and Haba mountains rose faster than the river could cut, and lifted its bed. The main text does not say by how much.",
  "On today’s ground it can be tried. Block the head of Tiger Leaping Gorge, 44 km below Shigu, and the water must climb about <b>600 m</b> before it spills south over the sill and runs by Jianchuan into the Mekong system. The lake would cover at least <b>1,250 km²</b>, and at the river’s average flow at Shigu would take <b>6.3 years</b> to fill. The sum is done on today’s mountains. Nothing shows that such a dam ever stood there. On the last screen of <a href=\"#bend-hand\">the block at the top of this page</a> you can raise the water yourself, or let a drop fall on either side of the sill.",

  heading("ages", "en"),
  "Set the 24 works side by side, and many of the arguments turn out never to meet, because the things people held in their hands were of different ages.",
  "A map shows the shape of the land today and says nothing of its age. The terraces by the river speak for the last two million years or so. The pebbles in the caves have been buried for between nine and thirteen million. The old sandstone at Jianchuan takes us back some thirty million.",
  "The second looks of 1963 to 2016 asked whether the wide valley was a river bed abandoned not long ago, and mostly answered no. They cannot speak for thirty million years ago. And if a river did run south through Jianchuan then, that does not prove the course drawn down the wide valley in 1959.",

  { h: "What is still missing", id: "limits" },
  "Where the river used to go, and when it changed, is not settled here. In the works read for this study three gaps matter most. The older part of Dasongping rests on two samples. Two papers read opposite origins into the same sandstone at Jianchuan. And no one has yet put a figure on how far the Yulong and Haba mountains raised the river.",
  S.closing.statement.en,

  { h: "Appendix: All 24 works", id: "sources" },
  "In order of year, with how much of each was read, what it looked at, where it sends the river and what limits it. The authors’ names open the original page; the tidy tables are on the download page.",
  sourceTable(false),
  { h3: "Land cover and place names" },
  'Land colours in the opening relief are based on <a href="https://esa-worldcover.org/en" rel="noopener">ESA WorldCover 2021</a> (<a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>). © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.',
  'Place coordinates: © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a> (ODbL).',
];

const report = (l: Lang): Analysis => ({
  title: S.title[l],
  dek: S.dek[l],
  date: l === "zh" ? "2026 年 12 月" : "December 2026",
  minutes: l === "zh" ? 12 : 14,
  blocks: l === "zh" ? zhBlocks : enBlocks,
  notes: [],
});

export const firstBend: Record<Lang, Analysis> = { zh: report("zh"), en: report("en") };

const layout = (l: Lang): AnalysisLayout => {
  const zh = l === "zh";
  return {
    intro: "why",
    patterns: zh
      ? [
          "1930 年代的人看地图，说江原来一直往南。1959 年进山的人说，石鼓的弯是断层造成的，江改道的地方还在下游。",
          "石鼓以南的宽谷更像断裂造的。1959 年举出的阶地和砾岩，后来都没有经住复查。",
          "剑川城西的老砂岩里，也许留着一条几千万年前往南流的江。它什么时候断的，各家相差几千万年。",
          "2026 年有人提出，江在七百多万年前又往南流过一次。这个说法还很新，老的那一段只有两个样。",
          "要让今天的江重新往南，水得涨高约六百米。翻过去，进的是澜沧江，不是红河。",
        ]
      : [
          "People reading maps in the 1930s said the river had once run straight on south. The party that went into the hills in 1959 said faults had made the curve at Shigu, and the river had changed course farther down.",
          "The wide valley south of Shigu looks like the work of faults. The terraces and the conglomerate put forward in 1959 did not survive a second look.",
          "The old sandstone west of Jianchuan may hold a river that ran south tens of millions of years ago. Estimates of when it was cut off differ by tens of millions of years.",
          "In 2026 it was proposed that the river ran south once more, some seven million years ago. The idea is new, and only two samples come from the older part.",
          "For today’s river to run south again, the water would have to rise about 600 metres. It would then join the Mekong, not the Red River.",
        ],
    findings: SECTIONS.map(([id, a, b]) => ({ id, h: zh ? a : b })),
    after: ["limits"],
    appendix: ["sources"],
    setupPlacement: "back",
    setupTitle: zh ? "怎样读，怎样量" : "How it was read and measured",
    setup: [S.method.lead[l], ...S.method.steps.flatMap((m): Block[] => [{ h3: m.title[l] }, ...m.body.map((b) => b[l])])],
    authors: [
      zh
        ? "选题、核查与写作：Dongxu Lee。文献查找、地形计算与初稿借助了 AI 助手，文中的判断由作者负责。"
        : "Topic, verification and writing: Dongxu Lee. An AI assistant helped with the literature search, the terrain calculations and the draft; the judgements are the author’s own.",
    ],
  };
};

export const firstBendLayout: Record<Lang, AnalysisLayout> = { zh: layout("zh"), en: layout("en") };
