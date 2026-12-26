/**
 * The First Bend study: why the Jinsha turns back on itself at Shigu, told as ninety years of evidence
 * changing the answer. What a paper says, what is quoted at second hand and what was measured here are
 * kept apart throughout. The sources and every measured number are in public/data/research/first-bend/
 * (written by a script, not by hand). The papers disagree, and nothing here is settled by counting them;
 * "when the bend formed" is never run together with "when the whole Yangtze joined up".
 * The page sets the hero and the deck in quotation marks of its own, so they carry none here. A deck
 * source beginning 原话 / Verbatim is the paper's own sentence; the others are summaries.
 */
import type { DotGroup, Study, Tone } from "../research";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });
/** has to appear wherever the terrain is used; the overview shows the caveat but not the method */
const DEM =
  "Copernicus DEM GLO-30, produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.";

export const firstBend: Study = {
  slug: "first-bend",
  field: "natural",
  topic: "geography",
  date: "2026-12-23",
  cover: { scene: "gv-rules", tone: "cactus" },
  pages: ["overview", "download"],
  title: { zh: "长江第一湾：江为什么拐了弯", en: "The First Bend of the Yangtze: why the river turned" },
  dek: {
    zh: "金沙江流到石鼓，突然掉头往东北。九十多年来，人们先看地图，再进山，再数石头，再给沙粒测年龄，答案一改再改。江从前往哪里流，至今没有定论。",
    en: "At Shigu the Jinsha turns sharply and heads north-east. For ninety years people have looked at the map, gone into the hills, counted the stones and dated the sand, and the answer has kept changing. Where the river used to go is still not settled.",
  },
  period: { zh: "1933—2026 年", en: "1933–2026" },
  hero: [
    {
      text: { zh: "1930 年代的说法：江原来一直往南，后来被抢了去。", en: "The view in the 1930s: the river once ran straight on south, until another one took it." },
      from: { zh: "发现 01 · 地图", en: "Finding 01 · Map" },
    },
    {
      text: { zh: "1959 年进山的人说，石鼓的弯是断层造成的，江改道的地方还在下游。", en: "The party of 1959 said faults had made the curve at Shigu, and the river had changed course farther down." },
      from: { zh: "发现 02 · 现场", en: "Finding 02 · Field" },
    },
    {
      text: { zh: "山坡上的‘江边石’，是牧童从江边带上去的。", en: "The ‘riverside stones’ on the hillside had been carried up by herd boys." },
      from: { zh: "发现 03 · 石头", en: "Finding 03 · Stones" },
    },
    {
      text: { zh: "剑川的老砂岩里，也许留着一条几千万年前往南流的江。", en: "The old sandstone at Jianchuan may hold a river that ran south tens of millions of years ago." },
      from: { zh: "发现 04 · 沙粒", en: "Finding 04 · Sand" },
    },
    {
      text: { zh: "要让今天的江重新往南流，水得涨高六百米。", en: "For today’s river to run south again, the water would have to rise 600 metres." },
      from: { zh: "发现 05 · 水位", en: "Finding 05 · Water" },
    },
  ],
  intro: {
    before: { zh: "这项研究比对了", en: "This study compared" },
    count: "24",
    after: {
      zh: "份材料，又在 30 米精度的地形上把石鼓一带重新量了一遍，看答案是怎样一步步改过来的。",
      en: "works, and measured the ground around Shigu afresh on 30-metre terrain data, to see how the answer changed step by step.",
    },
    tail: { zh: "下面是查到的。", en: "Here is what it found." },
  },
  dots: {
    caption: {
      zh: "每个点是一份材料，按本研究读到哪一步归堆。",
      en: "Each dot is one work, grouped by how much of it was read for this study.",
    },
    unit: "份",
    groups: [
      C("读过全文", "Read in full", 8, "olive"),
      C("读了主要部分", "Main parts read", 11, "kraft"),
      C("只见到摘要或引述", "Abstract or quotation only", 5, "gray"),
    ],
  },
  findings: [
    {
      id: "map",
      title: { zh: "地图上的猜想：江原来一直往南", en: "A guess from the map: the river once ran straight on south" },
      deck: [
        {
          quote: {
            zh: "当地人相传，江的上游从前往南流，经漾濞注入澜沧江。",
            en: "Local tradition held that the upper river once emptied south into the Mekong, by way of Yangbi.",
          },
          source: { zh: "传说 · 巴可 1912 年记，巴尔博 1936 年转述", en: "Tradition · noted by Bacot in 1912, retold by Barbour in 1936" },
        },
        {
          quote: {
            zh: "风口高出今天的江面 600 米。往南有一条长谷通到剑川，谷里有几个湖。",
            en: "The gap stands 600 metres above the present river. South of it a long valley leads to Jianchuan, with several lakes in it.",
          },
          source: { zh: "论文 · 李春昱，1933 年，据沈玉昌、杨逸畴 1963 年引文", en: "Paper · Li Chunyu, 1933, as quoted by Shen and Yang, 1963" },
        },
        {
          quote: {
            zh: "大部是从地图上来分析，或仅根据走马看花的路线观察。",
            en: "Mostly analysis from maps, or no more than a hurried look along the road.",
          },
          source: { zh: "原话 · 任美锷等评前人，《地理学报》，1959 年，第 136 页", en: "Verbatim · Ren Mei’e et al. on earlier work, Acta Geographica Sinica, 1959, p. 136 (translated)" },
        },
      ],
      body: [
        {
          zh: "金沙江是长江的上游，从青藏高原往东南流，到石鼓在一公里之内转过 110 度，掉头往东北。1930 年代的看法是，江原来从这里继续往南，后来长江的源头往西越伸越长，把它截了过去。地理学上叫“袭夺”。",
          en: "The Jinsha, the upper Yangtze, comes down from the Tibetan Plateau to the south-east. At Shigu it turns through 110 degrees within a kilometre and heads north-east. The view in the 1930s was that it had once carried on south, until the head of the Yangtze, working its way west, cut in and took it. Geographers call this river capture.",
        },
        {
          zh: "依据主要是地形：弯得太急；支流汇进来的方向像是逆着江水；南边有一条宽谷，里面只有小溪和几个湖。江往南去了哪里，当时就有两说：丁文江说入澜沧江，李春昱和巴尔博说入红河。1959 年任美锷等人回头看，说这些讨论“大部是从地图上来分析，或仅根据走马看花的路线观察”。",
          en: "The grounds were mostly the lie of the land. The turn is too sharp; tributaries join as if the river ran the other way; and to the south is a wide valley with only small streams and a few lakes in it. Where the old river had gone was in dispute from the start: into the Mekong, said Ding Wenjiang; into the Red River, said Li Chunyu and G. B. Barbour. Looking back in 1959, Ren Mei’e and his co-authors called it mostly analysis from maps, or no more than a hurried look along the road.",
        },
      ],
    },
    {
      id: "field",
      title: { zh: "进山去看：拐点不在石鼓，在下游的三股水", en: "Going to look: the turn was not at Shigu but farther down, at Sangushui" },
      deck: [
        {
          quote: {
            zh: "石鼓附近的弯曲不是袭夺湾，而是两组断层线的汇合点。",
            en: "The curve near Shigu is not an elbow of capture. It is where two sets of faults meet.",
          },
          source: { zh: "原话 · 任美锷等，《地理学报》，1959 年，第 153 页", en: "Verbatim · Ren Mei’e et al., Acta Geographica Sinica, 1959, p. 153 (translated)" },
        },
        {
          quote: {
            zh: "关于这个问题，因牵涉的地区很广，我们未曾亲临调查，尚不能定论。",
            en: "The area involved is very wide and we have not been to look, so this cannot yet be settled.",
          },
          source: { zh: "原话 · 同上，第 154 页，说的是江过剑川以后的去向", en: "Verbatim · the same paper, p. 154, on where the river went beyond Jianchuan (translated)" },
        },
        {
          quote: {
            zh: "宽谷里最高的地方海拔 2398 米，高出石鼓江面 581 米。",
            en: "The highest point along the floor of the wide valley is at 2,398 m, 581 m above the river at Shigu.",
          },
          source: { zh: "本研究 · 在地形数据上量得", en: "This study · measured on terrain data" },
        },
      ],
      body: [
        {
          zh: "1959 年，任美锷等五人发表了实地考察的结果。他们说，石鼓这个弯是断层造成的；江真正改道的地方在三股水，石鼓东北约 9 公里。古金沙江从那里转向南，经雄古、白汉场到剑川。证据有四样：一条约 50 公里长的宽谷，三级阶地，一串洼地和湖，还有龙应村的砾岩，里面有石鼓一带的大理岩和火成岩。江过了剑川往哪里去，他们没有去查，写的是“尚不能定论”。",
          en: "In 1959 Ren Mei’e and four colleagues published what they had found on the ground. Faults, they said, had made the curve at Shigu. The river had really changed course at Sangushui, about 9 km to the north-east, where the old Jinsha swung south past Xionggu and Baihanchang to Jianchuan. They had four kinds of evidence: a wide valley some 50 km long, three levels of terrace, a chain of hollows and lakes, and a conglomerate at Longying village holding marble and igneous rock like that around Shigu. They had not followed the route beyond Jianchuan, and wrote that where it led could not yet be settled.",
        },
        {
          zh: "他们也去找过前人说的风口，找到的是海拔约 2700 米的高原面上一处洼地，没有河流的痕迹。四年后有人指出，那不是李春昱说的地方：李春昱的风口就在宽谷里，高出江面约 600 米。本研究在地形数据上量，宽谷最高处高出石鼓江面 581 米，与他的数相近。",
          en: "They also went looking for the gap described before them, and found a hollow in the plateau at about 2,700 m with no trace of a river. Four years later it was pointed out that this was not the place Li Chunyu meant: his gap was in the wide valley itself, some 600 m above the river. Measured on terrain data for this study, the valley’s highest point stands 581 m above the river at Shigu, close to his figure.",
        },
      ],
    },
    {
      id: "stones",
      title: { zh: "把石头再数一遍：宽谷更像断裂造的，不像江留下的", en: "The stones counted again: the valley looks like the work of faults, not of the river" },
      deck: [
        {
          quote: {
            zh: "证实那几块卵石是牧童从江边带上来抛弃在山坡上的。",
            en: "Those few pebbles proved to have been brought up from the river by herd boys and dropped on the slope.",
          },
          source: { zh: "原话 · 沈玉昌、杨逸畴，《地理学报》，1963 年，第 99 页", en: "Verbatim · Shen Yuchang and Yang Yichou, Acta Geographica Sinica, 1963, p. 99 (translated)" },
        },
        {
          quote: {
            zh: "在 20 公里距离内，‘阶面’海拔从北向南增高了约 530 米，显然，这是任何河流阶地所不可能有的现象。",
            en: "Within 20 km the ‘terrace’ rises about 530 m from north to south, which plainly no river terrace could do.",
          },
          source: { zh: "原话 · 许仲路、李行健，《地理学报》，1982 年，第 331 页", en: "Verbatim · Xu Zhonglu and Li Xingjian, Acta Geographica Sinica, 1982, p. 331 (translated)" },
        },
        {
          quote: {
            zh: "谷里两个钻孔取上来的，是冲积扇和沼泽的沉积，没有大河的砂。",
            en: "Two boreholes in the valley brought up alluvial-fan and swamp deposits, and no sand from a large river.",
          },
          source: { zh: "论文 · Wei 等，Gondwana Research，2016 年", en: "Paper · Wei et al., Gondwana Research, 2016" },
        },
      ],
      body: [
        {
          zh: "雄古的田里有几块磨得很圆的石头，当地人叫“江边石”，1959 年写的是“还待考证”。1963 年沈玉昌、杨逸畴打听清楚了，是牧童从江边带上来扔在山坡上的。龙应村那片砾岩，他们说全是石灰岩和大理岩化的灰岩，没有火成岩；1989 年何浩生等人统计，石灰岩占 93%。金沙江自己留下的砾石层里，石灰岩要少得多：1963 年说占 10%—15%，1989 年说占 30%—47%。这两个数彼此对不上，但都远低于 93%。",
          en: "In the fields at Xionggu lay a few well-rounded stones that people there called “riverside stones”; the paper of 1959 left them to be verified. In 1963 Shen Yuchang and Yang Yichou asked around and learned that herd boys had carried them up from the river and dropped them on the slope. The conglomerate at Longying, they said, was all limestone and marbled limestone, with no igneous rock. In 1989 He Haosheng and colleagues counted 93% limestone in it. The gravel beds the Jinsha itself has left hold far less: 10–15% according to the paper of 1963, 30–47% according to that of 1989. Those two do not agree with each other, but both are well short of 93%.",
        },
        {
          zh: "谷两边的“阶地”也有问题。1982 年有人量出，东侧的顶面 20 公里之内往南升高了约 530 米，河流的阶地不会这样。2016 年的论文报告了谷里两个钻孔，一个在 97 米处碰到基岩，一个打到 69 米还没有见底，取上来的是冲积扇和沼泽的沉积，没有大河的砂。连主张江改过道的 Clark 等人，2004 年也写道，这条谷多半是剑川断裂造的，不是废弃的河道。",
          en: "The “terraces” along the valley were in trouble too. In 1982 the eastern one was found to climb about 530 m southward within 20 km, which river terraces do not do. A paper of 2016 reported two boreholes in the valley: one met bedrock at 97 m, the other had not reached it at 69 m, and both brought up alluvial-fan and swamp deposits with no sand from a large river. Even Clark and colleagues, who do believe the river changed course, wrote in 2004 that the valley was most likely made by the Jianchuan Fault and was not an abandoned river valley.",
        },
        {
          zh: "本研究用同一种量法比较，分水处两侧的谷，宽度只有石鼓以上江谷的六到八成。不过，谷不是江留下的，不等于江从来没有往南流过。何浩生等人看的阶地，只管得到最近两百多万年。",
          en: "Measured in one way throughout for this study, the valley near its highest point is six- to eight-tenths as wide as the river’s own valley above Shigu. But that the river did not leave this valley does not mean it never ran south. The river terraces He and colleagues studied speak only for the last two million years or so.",
        },
      ],
    },
    {
      id: "sand",
      title: { zh: "沙粒说起一条更早的江：几千万年前，它也许往南流过剑川", en: "The sand tells of an older river, which may have run south through Jianchuan tens of millions of years ago" },
      deck: [
        {
          quote: {
            zh: "剑川城西的河流砂岩最厚约 800 米，往南到红河上游还有三处相似的，可能是同一条南流大河留下的。",
            en: "The river sandstone west of Jianchuan is up to about 800 m thick. Three similar outcrops lead on to the head of the Red River, and may be what is left of one large river running south.",
          },
          source: { zh: "论文 · Clark 等，Tectonics，2004 年", en: "Paper · Clark et al., Tectonics, 2004" },
        },
        {
          quote: {
            zh: "通甸、马登、南涧的河砂埋藏了 170 万年到 870 万年以上。第一湾是 170 万至 130 万年前才形成的。",
            en: "River sand at Tongdian, Madeng and Nanjian has been buried for between 1.7 and more than 8.7 million years. The First Bend formed only 1.7 to 1.3 million years ago.",
          },
          source: { zh: "论文 · Kong 等，Geochemistry, Geophysics, Geosystems，2012 年", en: "Paper · Kong et al., Geochemistry, Geophysics, Geosystems, 2012" },
        },
        {
          quote: {
            zh: "现有的锆石数据，既不足以支持、也不足以否定江曾经接到红河。",
            en: "The zircon data now available can neither support nor refute a former link to the Red River.",
          },
          source: { zh: "论文 · Li 等，JGR Earth Surface，2024 年", en: "Paper · Li et al., JGR Earth Surface, 2024" },
        },
      ],
      body: [
        {
          zh: "剑川城西的山上有一套老砂岩，今天在海拔 2500—3000 米。2004 年 Clark 等人猜想，它和南边三处相似的砂岩，是同一条南流大河留下的。2021 年以来的几篇论文给砂里的矿物颗粒测年龄、找来历，认为下部的砂来自金沙江上游一带，到上部换成了本地的石头。照这样读，几千万年前有一条江往南流过剑川，后来断了。",
          en: "In the hills west of Jianchuan is an old sandstone, now 2,500 to 3,000 m above the sea. In 2004 Clark and colleagues suggested that it and three similar outcrops to the south were left by one large river running south. Several papers since 2021 have dated the mineral grains in it and traced where they came from. The lower sand, they find, came from the country of the upper Jinsha, and the upper part from rock near by. Read this way, a river ran south through Jianchuan tens of millions of years ago and was then cut off.",
        },
        {
          zh: "什么时候断的，各家不同。2021 年的一篇说，约 3500 万年前以后开始，2800 万年前以后才完成；2023 年的一篇说，不晚于约 3700 万年前；2022 年的一篇从支流的坡度反推，是 2800 万至 2000 万年前。2012 年 Kong 等人看的是西边通甸、马登一线的河砂，说江到 170 万至 130 万年前才改道。2025 年又有一篇认为，江原来接的是澜沧江，从来没有进过红河。",
          en: "They differ on when. A paper of 2021 has the change begin after about 35 million years ago and end after 28 million. One of 2023 puts it no later than about 37 million. One of 2022, working back from the slopes of tributaries, gives 28 to 20 million. Kong and colleagues, in 2012, studied river sand farther west, around Tongdian and Madeng, and had the river change course only 1.7 to 1.3 million years ago. And a paper of 2025 holds that the river once joined the Mekong and never reached the Red River at all.",
        },
        {
          zh: "分歧有一部分出在沙粒本身。锆石很耐磨，会从老砂岩里冲出来，再埋进新的地层，看上去仍像远处来的。同一组砂岩，2023 年的论文算本地，2026 年的论文算远方。剑川砂岩里量到的古水流，方向也不是一律向南。2024 年有人把已发表的锆石年龄汇总起来，结论是既不足以支持、也不足以否定江曾经接到红河。",
          en: "Part of the trouble is the sand itself. Zircon is hard-wearing. It washes out of old sandstone and is buried again in new beds, still looking as if it came from far away. One formation is counted as local by the paper of 2023 and as distant by one of 2026. Nor do the ancient currents measured in the Jianchuan sandstone all point south. In 2024 the published zircon ages were gathered together, and the conclusion was that they can neither support nor refute a former link to the Red River.",
        },
      ],
    },
    {
      id: "twice",
      title: { zh: "也许拐了不止一次", en: "It may have turned more than once" },
      deck: [
        {
          quote: {
            zh: "大松坪剖面里，670 万年以前的砂，锆石有 71%—84% 来自金沙江上游；620 万年以来的，多半来自近处。",
            en: "At Dasongping, 71–84% of the zircons in sand older than 6.7 million years came from the upper Jinsha. In sand younger than 6.2 million years most came from near by.",
          },
          source: { zh: "论文 · Zhao 等，Earth and Planetary Science Letters，2026 年", en: "Paper · Zhao et al., Earth and Planetary Science Letters, 2026" },
        },
        {
          quote: {
            zh: "石鼓以西的三个溶洞里有江水带进去的石英砾石，海拔 2285、2905 和 3320 米，已经埋了约 920 万至 1240 万年。",
            en: "Three caves west of Shigu, at 2,285, 2,905 and 3,320 m, hold quartz pebbles carried in by the river and buried for about 9.2 to 12.4 million years.",
          },
          source: { zh: "论文 · McPhillips 等，Geophysical Research Letters，2016 年", en: "Paper · McPhillips et al., Geophysical Research Letters, 2016" },
        },
        {
          quote: {
            zh: "在虎跳峡上口把江堵死，水要涨到约 2398 米才会往南翻出去，比那里的江面高约 600 米。",
            en: "With the river blocked at the head of Tiger Leaping Gorge, the water would spill south at about 2,398 m, some 600 m above the river there.",
          },
          source: { zh: "本研究 · 用今天的地形推算", en: "This study · worked out on today’s terrain" },
        },
      ],
      body: [
        {
          zh: "2026 年，Zhao 等人在大理盆地的大松坪取了十个样。670 万年以前的砂，锆石有七成以上来自金沙江上游；620 万年以来的，多半来自近处。他们由此推断，大约 740 万年前江又往南改过一次道，流进大理盆地，到 640 万年前转回今天的方向。大松坪的砾石，1959 年就列在以后要查的问题里；1963 年查到顶部的砾石九成以上是本地的。这一次看的是更深的层位。",
          en: "In 2026 Zhao and colleagues took ten samples at Dasongping, in the Dali Basin. In the sand older than 6.7 million years more than seven-tenths of the zircons came from the upper Jinsha; in the sand younger than 6.2 million most came from near by. They infer that the river turned south once more about 7.4 million years ago, into that basin, and swung back to its present course by 6.4 million. The gravel at Dasongping was already on the list of open questions in 1959. In 1963 the pebbles at the top were found to be more than nine-tenths local. This time it was the deeper beds that were read.",
        },
        {
          zh: "这个说法还很新。老的那一段只有两个样；模型里换一组侵蚀参数，第二次转向就不出现，作者认为原来那组与当地更合。还有一件事要解释：石鼓以西的一个溶洞里，有江水带进去的砾石，海拔 2285 米，埋了约 920 万年。按今天的高程看，江那时已经切到宽谷的最高处以下，要再往南流，江面得先抬上去。论文的解释是，玉龙雪山和哈巴雪山升得比江切得快，把江垫高了；要高多少，正文没有写。",
          en: "The idea is new. Only two of the samples are from the older part, and with a different set of erosion parameters in the model the second turn does not appear, though the authors consider their own set the better fit. There is something else to explain. A cave west of Shigu, at 2,285 m, holds pebbles that the river carried in and that have been buried for about 9.2 million years. Going by today’s heights, the river had by then cut below the top of the wide valley, and to run south again it would first have had to be raised. The paper’s answer is that the Yulong and Haba mountains rose faster than the river could cut, and lifted its bed. The main text does not say by how much.",
        },
        {
          zh: "拿今天的地形试一次：把虎跳峡上口堵死，水要涨约 600 米，才会翻过宽谷的最高处，经剑川流进澜沧江水系。那时的湖至少有 1250 平方公里，按石鼓的平均流量，灌满要六年以上。这笔账算的是今天的山，没有证据说那里有过这样一道坝。",
          en: "On today’s ground it can be tried. Block the head of Tiger Leaping Gorge, and the water must climb about 600 m before it crosses the top of the wide valley and runs by Jianchuan into the Mekong system. The lake would cover at least 1,250 km², and at the river’s average flow at Shigu would take more than six years to fill. The sum is done on today’s mountains. Nothing shows that such a dam ever stood there.",
        },
      ],
    },
  ],
  method: {
    lead: {
      zh: "先写规则，再找论文。能读到原文的，不用别人的转述；地形自己量。",
      en: "The rules were written before the papers were gathered. Originals were read in preference to other people’s accounts of them, and the ground was measured afresh.",
    },
    steps: [
      {
        title: { zh: "读：每份材料写明读到哪一步", en: "Reading: how much of each work was read" },
        body: [
          {
            zh: "24 份材料里，8 份读过全文，11 份读了主要部分，5 份只见到摘要或别人的引述。1959 年到 1991 年的五篇中文论文，都找到原文读完了。另有两处只是取数：剑川砂岩的海拔取自郑洪波等 2017 年的综述，石鼓谷底沉积物的厚度取自赵希涛等 2015 年的论文。",
            en: "Of the 24 works, 8 were read in full and the main parts of 11 more; 5 were seen only as an abstract or a quotation. The five Chinese papers from 1959 to 1991 were all found and read through. Two more were used for a single figure each: a 2017 review by Zheng Hongbo and colleagues for the height of the Jianchuan sandstone, and a 2015 paper by Zhao Xitao and colleagues for the thickness of sediment under the valley at Shigu.",
          },
          {
            zh: "读原文有时会改掉转述里的错。2012 年的一篇论文把沈玉昌、杨逸畴列在赞成江改道的一边；他们 1963 年写的正好相反。",
            en: "Going back to the original sometimes corrects the account. A paper of 2012 lists Shen and Yang among those who supported a change of course. What they wrote in 1963 was the opposite.",
          },
        ],
      },
      {
        title: { zh: "比：不按篇数算输赢", en: "Comparing: no counting of heads" },
        body: [
          {
            zh: "每种说法都列出看的是什么、说是什么时候、有什么限制。各家用的方法和地层不同，不能靠票数定。“第一湾什么时候成形”和“长江什么时候全线贯通”是两个问题，这里只讲前一个。",
            en: "Each view is set down with what it looked at, the date it gives and what limits it. The methods and the rocks differ, so the matter cannot be put to a vote. When the First Bend formed and when the whole Yangtze joined up are two questions, and only the first is dealt with here.",
          },
        ],
      },
      {
        title: { zh: "量：分水处、谷宽和峡谷", en: "Measuring: the high point, the valley, the gorge" },
        body: [
          {
            zh: "分水处取的是连通江面与剑湖的最低点。给高程加上噪声重算 24 次，它高出江面的数在 575 到 589 米之间。谷宽在离谷底 50、100、200 米的高度各量一次：分水处两侧各 5 公里，中位数是 749、1133、1836 米；石鼓以上 60 公里的江谷，是 1173、1535、2264 米。换几种量法，前者与后者之比在 0.56 到 0.86 之间。",
            en: "The high point is the lowest place at which the river and the lake at Jianchuan can be joined. With noise added to the heights and the search run 24 times, it stands 575 to 589 m above the river. Valley width was taken at 50, 100 and 200 m above the floor. For 5 km either side of the high point the medians are 749, 1,133 and 1,836 m; for the river’s valley over the 60 km above Shigu they are 1,173, 1,535 and 2,264 m. However it is measured, the ratio of the first to the second stays between 0.56 and 0.86.",
          },
          { zh: `地形数据：${DEM}`, en: `Terrain data: ${DEM}` },
        ],
      },
      {
        title: { zh: "堵：一道假想的坝", en: "Blocking: an imaginary dam" },
        body: [
          {
            zh: "坝设在石鼓下游 44 公里，那里江面 1796 米。水位到 2398 米就往南翻，往东绕出去要到 2664 米。湖的面积按水位 2394 米算，北边只算到北纬 28 度的数据边缘，所以 1250 平方公里、326 立方千米都是下限。流量用石鼓附近水文站 1954 年和 1955 年的平均值，每秒 1640 立方米，没有扣掉蒸发和渗漏；这样算出来是 6.3 年。",
            en: "The dam stands 44 km below Shigu, where the river is at 1,796 m. Water spills south at 2,398 m; to get out eastward it would have to reach 2,664 m. The lake is taken at 2,394 m and is cut off by the edge of the data at 28° N, so 1,250 km² and 326 km³ are both minimums. The flow is the average for 1954 and 1955 at a station near Shigu, 1,640 m³ a second, with nothing taken off for evaporation or seepage. That gives 6.3 years.",
          },
        ],
      },
    ],
  },
  caveat: {
    zh: `江从前往哪里流、什么时候改的道，学界说法不一，这里也不下结论。581 米是今天的高差，不等于江往下切了多少：石鼓一带的谷底还埋着 190 至 250 米厚的沉积物。宽谷比江谷窄，单凭这一条也不能说江没有来过。几篇英文论文的附录没有读到，丁文江讲石鼓的原文也没有找到。地形数据：${DEM}`,
    en: `Where the river used to go, and when it changed, is still argued over, and nothing is concluded here. The 581 m is a difference in height today, not the depth the river has cut: 190 to 250 m of sediment lies buried under the valley floor around Shigu. That the wide valley is narrower than the river’s own does not by itself show the river was never there. The supplements to several of the English papers were not read, and Ding Wenjiang’s own words on Shigu were not found. Terrain data: ${DEM}`,
  },
  avail: { line: { zh: "四张整理好的表可以下载", en: "Four tidy tables can be downloaded" } },
  closing: {
    statement: {
      zh: "石鼓的江水今天还是往东北流。它从前去了哪里，要等下一把沙来说。",
      en: "At Shigu the water still turns north-east. Where it used to go is for the next handful of sand to say.",
    },
    links: [
      { label: { zh: "任美锷等，1959 年", en: "Ren et al., 1959 (in Chinese)" }, href: "https://www.geog.com.cn/CN/10.11821/xb195902003" },
      { label: { zh: "Clark 等，2004 年", en: "Clark et al., 2004" }, href: "https://doi.org/10.1029/2002TC001402" },
      { label: { zh: "Kong 等，2012 年", en: "Kong et al., 2012" }, href: "https://doi.org/10.1029/2012GC004140" },
      { label: { zh: "Wei 等，2016 年", en: "Wei et al., 2016" }, href: "https://doi.org/10.1016/j.gr.2015.02.006" },
      { label: { zh: "Zhao 等，2026 年", en: "Zhao et al., 2026" }, href: "https://doi.org/10.1016/j.epsl.2026.120054" },
    ],
  },
};
