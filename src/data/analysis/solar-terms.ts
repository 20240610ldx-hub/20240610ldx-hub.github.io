/**
 * Feature essay for the solar terms study ("Do the solar terms still hold?").
 *
 * Editorial architecture: Scientific American / Nature phenology & climate feature — opens with the
 * two clocks embedded in the twenty-four terms (the astronomical sky clock vs. the terrestrial
 * weather clock), places the 12-term lacquer verdict plate at the threshold, moves through six
 * narrative chapters with ancient Han epigraphs, three print-journal explainers, marginalia,
 * summer-vs-winter & steelmanning contrast cards, a 12-station interactive migration plate, and a
 * full 12-station archival DataTable.
 *
 * Every date, interval, station count, ERA5 correction and caveat is preserved verbatim from
 * studies/solar-terms.ts and data/forms/shipan.json.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import SHIPAN from "../forms/shipan.json";

const a = (href: string, text: string) => `<a href="${href}" rel="noopener">${text}</a>`;
const MPI = "https://www.mpiwg-berlin.mpg.de/feature-story/chinese-maps-cosmographs";
const HUAINAN = "https://zh.wikisource.org/zh-hans/淮南子/天文訓";

type DM = [number, number];
const fmtDate = (dm: DM | null, zh: boolean) => {
  if (!dm) return zh ? "不破 0℃" : "No freeze";
  return zh
    ? `${dm[0]}/${dm[1]}`
    : `${["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][dm[0]]} ${dm[1]}`;
};

// JSON infers number[] for a month/day pair. Check its shape before using it as a tuple.
const asDate = (value?: number[]): DM | null => {
  if (!value) return null;
  if (value.length !== 2) throw new Error('Expected [month, day] in the station table');
  return [value[0], value[1]];
};
const fmtPair = (at: (number[][] | null)[] | undefined, zh: boolean) => {
  const o = asDate(at?.[0]?.[0]);
  const n = asDate(at?.[1]?.[0]);
  if (!o && !n) return zh ? "均不破 0℃" : "Never <0 °C";
  return `${fmtDate(o, zh)}→${fmtDate(n, zh)}`;
};

const stationTable = (l: Lang): Block => {
  const zh = l === "zh";
  const list = [...SHIPAN.places.slice(2), SHIPAN.places[1]];
  return {
    table: {
      head: zh
        ? ["台站", "立春解冻 (>0℃)", "惊蛰转暖 (>5℃)", "入夏 (>22℃)", "入秋 (<22℃)", "初霜 (≤2℃)"]
        : ["Station", "Thaw (>0 °C)", "5 °C onset", "Summer (>22 °C)", "Autumn (<22 °C)", "First frost (≤2 °C)"],
      rows: list.map((p, idx) => {
        const m = p.marks;
        const label = idx === list.length - 1 ? (zh ? `${p.zh}（对照）` : `${p.en} (ref)`) : zh ? p.zh : p.en;
        return [
          label,
          fmtPair(m.thaw?.at, zh),
          fmtPair(m.five?.at, zh),
          fmtPair(m.warm?.at, zh),
          fmtPair(m.cool?.at, zh),
          fmtPair(m.frost?.at, zh),
        ];
      }),
      caption: zh
        ? "表 1. 黄河中下游 11 站及武汉对照站 1951—1980 年与 1996—2025 年五项冷暖物候中位数对照表（全部经 ERA5 均一化订正）。"
        : "Table 1. Station-by-station median dates (1951–1980 → 1996–2025) across eleven Yellow River stations and Wuhan, after ERA5 homogenization.",
      fold: 6,
      stack: true,
    },
  };
};

const ZH: Analysis = {
  title: "二十四节气还准吗：十二个名字与七十五年气温",
  dek: "二十四节气里其实藏着两只表：一只是挂在天上的黄道表，地球每转十五度一格，两千年来分毫不差；另一只是写在名字里的物候表——解冻、惊蛰、霜降、大寒，那是秦汉人在黄河中下游摸着风雪定下的刻度。拿七十五年逐日气温去对表，天上的表没动，地上的冷暖已经错开了半个节气。",
  date: "2026 年 12 月",
  minutes: 16,
  blocks: [
    { h: "两只走得不一样快的表", id: "why" },
    "每年立春、立秋前后，社交媒体上总会响起同一场争论：节气究竟还准不准？争论之所以常年各说各话，是因为人们把两件事混在了一起——问日子（太阳行至黄经 315° 是不是立春），答案永远是准的，轨道力学不会因为地球变暖而慢半拍。",
    "真正会走样的，是节气附带的那张“天气说明书”。",
    "两千多年前，黄河中下游的历法家把一年切成二十四段，顺手用当时最贴切的风物为它们命名：立春“东风解冻”，惊蛰虫蚁醒转，霜降草木黄落，大寒水泽腹坚。这些名字在华北平原流传至今，是因为它们曾经确实踩在季节的鼓点上。",
    "为了查清这张古老刻度偏移了多少，我们调取了 1951 年以来黄河中下游十一个气象站（外加长江中游的武汉作对照）共七十五年的逐日气温，把早段三十年（1951—1980 年）与近三十年（1996—2025 年）并排摆开。剩下十二个直接点名冷暖的节气放进温度计下核对——稳稳对得上的，只剩四个。",
    {
      explainer: {
        tag: "历法拆解 · 为什么 24 个节气里只把 12 个放进温度计下核对？",
        title: "先分清四种命名逻辑，再决定温度计能判哪一半",
        lead: "二十四节气的名字并非全在讲冷暖。为了不拿温度计去错判风雅农事，本研究在下载数据前就把二十四节气拆成四组：",
        items: [
          { k: "纯天文方位（4 个 · 不判）", v: "春分、秋分、夏至、冬至只标定日照与昼夜长短，由地球公转轨道锁死，与气候冷暖无关。" },
          { k: "草木农事（4 个 · 不判）", v: "清明、谷雨、小满、芒种描述的是物候与耕作节律，单靠温度计无法替代植物开花与麦穗灌浆观测。" },
          { k: "露与雪（4 个 · 不判）", v: "白露、寒露、小雪、大雪同时依赖空气湿度、露点与降水相态，纯气温序列不足以裁决。" },
          { k: "冷暖直指（12 个 · 逐一实测）", v: "立春、雨水、惊蛰、立夏、小暑、大暑、立秋、处暑、霜降、立冬、小寒、大寒——全部以古籍本义或国家四季标准转为明确温度阈值，交由 75 年逐日气温裁决。" },
        ],
        source: "据《逸周书·时训解》《淮南子·天文训》及国家气候季节划分标准（22℃ 门槛）分类。",
      },
    },

    { h: "“东风解冻”早了十天，赶在立春之前", id: "thaw" },
    { quote: "立春之日，东风解冻。", by: "《逸周书·时训解》" },
    { quote: "距日冬至四十六日而立春，阳气冻解。", by: "《淮南子·天文训》" },
    "在北方农耕社会里，日均温越过 0℃ 是一道肉眼可见的门槛：河冰松动，冻了一冬的表土在午后化开，犁铧才下得去地。以日均温稳定升过 0℃ 代表“解冻”，1951—1980 年黄河中下游十一站的中位数落在 <b>2 月 8 日</b>（95% 区间 2 月 3 日至 2 月 13 日）——虽在立春十五天窗口内，统计把握却刚好卡在 95% 判定线上，勉强算说不准。",
    "到了 1996—2025 年，悬念彻底消失了。",
    "十一站解冻的中位数整整前移十天，落到 <b>1 月 29 日</b>（95% 区间 1 月 25 日至 2 月 2 日），稳稳退进了前一个节气“大寒”里。紧随其后的惊蛰同步提前——日均温升过 5℃ 的门槛从早段的 <b>3 月 7 日</b>挪到了近三十年的 <b>2 月 25 日</b>，也快了十天。",
    { slot: "thaw" },
    "把十一站摊开单看，会发现气候变暖并不是整齐划一的齐步走。位置偏北、海拔偏高的惠民（2 月 24 日 → 2 月 8 日）、介休（2 月 24 日 → 2 月 14 日）与延安（2 月 26 日 → 2 月 15 日），当年要拖到 2 月下旬才解冻，如今提前一两周后，反倒正好跌进了立春的十五天里；而在偏南的郑州、徐州和西安，近三十年的三十年平均气温曲线甚至不再跌破零度线——整整一个冬天平均都不结冰，“东风解冻”失去了可以解的对象。",

    { h: "春天提前十来天，秋天只推迟四到六天", id: "spring-and-autumn" },
    "如果把二十四个节气的气温逐一比对前后两个三十年，会看到一条几乎全线抬升的曲线：全部二十四个节气都在变暖，升温幅度从 <b>0.4℃ 到 2.3℃</b> 不等，其中“雨水”升得最猛。但真正耐人寻味的不是“变暖了”本身，而是四季挪步时的明显失衡。",
    "把温度差换算成日历上的天数：过去要在“雨水”那天才等得到的暖意，如今提前约 <b>12 天</b>就上门（95% 区间 7 到 17 天）；惊蛰提前 <b>11 天</b>，清明提前 <b>10 天</b>，立春甚至提前了 <b>16 天</b>。可一转身到了秋天，脚步立刻慢了下来——白露的温度只晚来 <b>6 天</b>，霜降只晚来 <b>4 天</b>；小暑、立冬与大雪的升温更是微弱到尚不能排除零变化。",
    { slot: "shift" },
    {
      explainer: {
        tag: "机制拆解 · 同样多暖 1—2℃，为什么春天动辄早半个月、秋天只慢四五天？",
        title: "冰雪反馈与升温坡度，把冬末春初的变暖放大成了双倍天数",
        lead: "把温度计上的“度”翻译成日历上的“天”，背后有两股力量在推着春天快跑：",
        items: [
          { k: "地表反照率正反馈", v: "冬末春初，西伯利亚冷高压趋弱、地表积雪与浅层冻土提前消融，裸露的深色土壤吸收更多太阳辐射，形成“越暖越早融、越早融越暖”的自加速循环。" },
          { k: "日均温斜率杠杆", v: "立春到雨水之间气温爬坡原本较缓，同样抬高 1.5—2℃，在日历轴上横向挪出的天数就被成倍拉长（立春达 16 天、雨水约 12 天）；而秋季受副热带高压撤退节律牵制，温度推移迟钝得多。" },
          { k: "背景变暖与热岛叠加", v: "钱诚等基于 1961—2010 年黄河中下游台站估算，2 月中旬至 5 月初节气提前 5—17 天，其中约 2—4 天来自台站周边城市热岛——大头仍是区域气候背景变暖。" },
        ],
        source: "据本站 11 站 24 节气等温日移位重算（shipan.json）与钱诚等（1961—2010）研究整理。",
      },
    },
    {
      side: "同样在变暖，为何东亚的春天总是跑得比秋天快？一部分原因写在气候机制里：冬末春初时，西伯利亚冷高压趋弱、地表积雪与冻土提前消融，裸露的土地吸收更多太阳辐射；而秋季降温节奏受大尺度环流与副热带高压退却主导，推移要迟钝得多。另外，各节气日温升坡度本身也有节律差异，同样多出一度半，换算成的天数也各不相同。",
      title: "为什么春天跑得比秋天快",
    },

    { h: "立秋不是入秋，七十年前也不是", id: "start-of-autumn" },
    { quote: "立秋之日，凉风至。", by: "《逸周书·时训解》" },
    { quote: "又五日，水泽腹坚。", by: "《逸周书·时训解》，说大寒" },
    "每年 8 月上旬“立秋”一到，总有人抱怨暑热难当，以为是全球变暖毁掉了老祖宗的历法。可把数据倒拨回七十年前，立秋从来就不是气象意义上的秋天。",
    "按现行国家标准，日均温稳定降到 22℃ 以下才算入秋：1951—1980 年，十一站中位数是 <b>9 月 8 日</b>，已比立秋晚整整 <b>32 天</b>；近三十年只是进一步推到 <b>9 月 12 日</b>，晚了 <b>36 天</b>。",
    "元凶不是气候失常，而是地表热惯性。天文体系里的“四立”卡在二至与二分正中，量的是太阳辐射强弱的转折；大气与陆地吸热、散热却要慢上半拍，气温波峰通常比太阳高度角滞后三十天上下。所以 8 月初太阳虽已南撤，华北大地积攒的暑热正处巅峰；真正贴近气象入秋的，从来是直白道出“暑气到此为止”的处暑——即便在近三十年，它也只比入秋早了几天。",
    {
      contrast: {
        left: {
          tag: "热极的确定性",
          head: "大暑：两段时期都是第一热",
          body: "无论是 1951—1980 年还是 1996—2025 年，大暑在十一站都稳居二十四节气最热一位；紧挨着的小暑居第二热，盛夏的峰值位置几乎纹丝不动。",
        },
        right: {
          tag: "冷极的悬案",
          head: "小寒与大寒：半度之差难定输赢",
          body: "十一站三十年均值里，小寒确实都比大寒低约 0.5℃，民间因此常说“小寒胜大寒”。但逐年细数，小寒更冷的年份早段只占 16/30、晚段占 18/30，波动太大，尚不足以盖棺定论。",
        },
      },
    },

    { h: "霜降见不见霜，取决于你站在哪一站", id: "frost" },
    { quote: "霜降之日，豺乃祭兽。又五日，草木黄落。", by: "《逸周书·时训解》" },
    "如果只看十一站合起来的中位数，霜降看上去是一张体面的“合格卷”：以秋天夜里日最低气温首次降到 2℃ 及以下代表初霜，早段中位数是 <b>10 月 27 日</b>，晚段推迟到 <b>11 月 2 日</b>——前后两段都稳稳落在霜降的十五天里。",
    "可只要把镜头推近到单个台站，这张整齐的平均值立刻裂成两截。黄土高原和晋中盆地的延安与介休，还没进霜降就已经迎来了第一场霜（介休两段都在 10 月 10—11 日左右，延安由 10 月 11 日微推至 10 月 16 日）；而中原平原上的郑州，初霜从 <b>11 月 5 日</b>一路退到 <b>11 月 15 日</b>，苏北的徐州从 <b>11 月 3 日</b>退到 <b>11 月 16 日</b>，关中的西安也由 10 月 30 日推到 <b>11 月 17 日</b>——全数越过霜降，落进了立冬之后。",
    { slot: "frost" },
    "需要老实交代的是，霜降这条发现的数据底座比前面几条要脆一些。2013 年之后，GHCN-Daily 里国内台站的逐日最低气温出现大面积缺测，近三十年里多数站只剩 17 到 21 个完整年份可用；郑州的有效记录实际停在 2012 年，西安更是只有 12 年且止步于 2008 年。如果剔除延安、介休、卢氏这三个存在迁站或口径疑点的台站，晚段中位数会直接滑到 <b>11 月 8 日</b>——恰好迈出霜降的门槛。",

    { h: "搬到武汉，一套黄河历法的水土不服", id: "wuhan" },
    "二十四节气原是黄河中下游的产物，如今却成了全国通行的日常时间表。把它往南搬过秦岭淮河，放到长江中游的武汉（单独核算，绝不混入前面十一站），立刻就能看见一套地方物候词典跨纬度使用时的错位。",
    "武汉的三十年平均气温在前后两段都从未跌破 0℃，立春在这里无冻可解；惊蛰对应的 5℃ 门槛更是早在 <b>1 月 28 日</b>便已越过；初霜在早段要等到 <b>11 月 21 日</b>，近三十年更是拖到 <b>12 月 4 日</b>，整整比黄河中下游晚了一个月，早已进入小雪、大雪时节。唯一意外严丝合缝的是“立夏”：日均温稳定升过 22℃ 的入夏日，从早段的 <b>5 月 20 日</b>提前到 <b>5 月 8 日</b>——原本在黄河流域显得偏早的立夏，到了变暖后的江城反而踩得正准。",
    { slot: "move" },
    "但读武汉站的曲线时，必须打上一笔“台站折价”。2010 年武汉国家气象站从吴家山迁往更偏郊野的慈惠农场，拿它和同坐标 ERA5 再分析气温一对照，迁站当年读数骤降约 1℃（<b>−0.89℃</b>），此后几年差值才慢慢收窄（2024 年回到 +0.01℃）；而且武汉的初霜晚段数据同样止步于 2012 年。既有气候学文献估算，1961—2015 年武汉站记录到的升温里，大约四分之三来自城市自身扩张。",

    { h: "十二站物候年表：把每一座城市摊开看", id: "stations-map" },
    "中位数能告诉你黄河流域的整体方向，却掩盖了高原与平原、黄河北与长江中游之间长达半个月的地理错位。切换下面五项冷暖门槛，你可以直接看到全部十一个黄河站加上武汉对照站，各自从 1951—1980 年滑向 1996—2025 年的真实落点。",
    { slot: "stations" },
    {
      quote: "日子由太阳定，名字是照着两千年前黄河中下游的气候起的。太阳一分未差，走样的是大地上的冷暖。",
      by: "二十四节气两只时钟的错位",
    },

    { h: "这篇研究能说到哪一步", id: "limits" },
    "把结论收进十一个温度计撑得住的边界里。它们只是一条穿过黄河中下游的采样带，不能代表整个黄河流域，更不能外推到全国——同省之内，山谷与平原的初霜就能相差半月。多数台站也缺乏完整的迁站档案，我们亦未剥离城市热岛，因此测到的“提前”与“推迟”，是全球背景变暖与站点周边城市化叠加后的总结果。",
    "另外，日最低气温 ≤2℃ 只是初霜的代理指标，不等于观测员清晨在草叶上亲眼见霜；挪动阈值会改变惊蛰（5℃）与霜降的归类边界。不过对最核心的“立春解冻已赶在立春之前”，换用另一套平滑算法复算，日期相差不到两天，方向稳如磐石。",
    {
      contrast: {
        left: {
          tag: "最强的反方辩护（Steelmanning）",
          head: "“节气本就是弹性农事框架，不是温度计考卷”",
          body: "捍卫古历的学者会指出：秦汉历法家从未把“立春”当成全国同步越过 0℃ 的机械按钮，传统农谚本来就讲究“南早北晚、高寒低暖”的因地制宜，且农民看的是日照、风向、土壤墒情与物候综合体，而非单一气温阈值。用现代城市气象站去判古历“对不上”，未免把灵活的太阳历框架读得太死板。",
        },
        right: {
          tag: "本研究的核查立场",
          head: "“把两只表拆开，恰恰是为了保护古历不被误读”",
          body: "正因为今天社交媒体、天气预报与科普文章仍反复把“立春解冻”“立秋凉风”“霜降见霜”当成字面气象承诺来争论，拿 75 年逐日气温把“天文黄道表一分未差”和“地表冷暖已移位半个节气”拆开算清，才能让争论回到事实：古历的太阳骨架依然精密，只是它承载的两千年前华北物候刻度，在 21 世纪需要带着地理与变暖的眼光重新读。",
        },
      },
    },

    { h: "选站与年代", id: "stations" },
    "节气体系成型于黄河中下游，因此选站框定在北纬 34°—37.5°、东经 106°—119°、海拔 1000 米以下，纳入前后两段三十年缺测率均低于 20% 的全部站点，共十一个：惠民、介休、延安、济南、安阳、兖州、运城、郑州、徐州、卢氏、西安。西安在初轮筛选时遗漏、后按原规则补入，补入前后 1996—2025 年所有节气的判定结论未发生任何变化。全部逐日气温取自美国国家海洋和大气管理局（NOAA）的 GHCN-Daily 数据集；运城与徐州记录始于 1956 年。",
    "之所以拿 1951—1980 年作为历史参照，是因为古气候综述估计，秦汉时期中国东中部的冬半年气温只比这三十年高约 0.27℃，在现代仪器观测序列里它最接近节气定型年代的冷暖底色。当然，这只是一项基于既有综述的合理参照，并非对两千年前逐日气温的实测检验。",
    stationTable("zh"),

    { h: "防着假的变暖", id: "warming" },
    "做长序列气象对比，最怕把“换数据口径”误当成“气候剧变”。逐站核查发现，十一个站全部换过数据来源：西安在 2009 年 1 月 1 日，其余十站在 2013 年 1 月 1 日。拿同地点 ERA5 再分析资料逐月比对，换源之后站点中位数凭空跳高了 <b>0.25℃</b>，超过预注册设定的 0.2℃ 警戒线，因此全部按逐站逐月差值进行了均一化订正。",
    {
      explainer: {
        tag: "气象侦探档案 · 四起差点骗过肉眼的“假气候跃变”",
        title: "在动笔算变暖之前，先把换源、迁站和坏年份逐一剔干净",
        lead: "长序列气温数据从来不是拿来就能直接相减的。逐站对齐 ERA5 再分析气温后，我们挖出了四起仪器/口径断点：",
        items: [
          { k: "十站换源虚高（2013.1.1）", v: "除西安外十个站点同日切换数据源，与同坐标 ERA5 比对发现中位数凭空跃升 <b>+0.25℃</b>，触及预注册 0.2℃ 阈值，遂对全部站点做逐站逐月均一化订正。" },
          { k: "延安同日迁站骤降（−0.87℃）", v: "延安在 2013 年元旦当天不升反降 0.87℃——追查史料，它恰在当日从旧址迁往更冷的新址。" },
          { k: "西安坏年份剔除（2006 年）", v: "西安站 2006 年全年读数系统性偏低近 <b>4℃</b>，属明显错误记录，已整年剔除；用同一规则扫遍全库未见第二处。" },
          { k: "武汉迁站折价（2010 年 −0.89℃）", v: "武汉国家站从吴家山迁至慈惠农场当年，相对 ERA5 骤降 0.89℃，十余年后才逐步收敛，提醒读者单站降温未必是气候回调。" },
        ],
        source: "据 NOAA GHCN-Daily 与同坐标 ERA5 逐月再分析资料比对记录。",
      },
    },
    "我们顺手做了一整套敏感性压力测试：不做来源订正、剔除延安/介休/卢氏三个有疑点的台站，或把晚段截止在换源前的 2012 年——解冻提前、惊蛰提前与立秋远早于入秋的方向全部纹丝不动（仅截至 2012 年时提前天数缩减两到三天）。立冬的结论相对脆弱：早段原本就在统计边界上说不准，剔除那三个站后早段便转成了“对得上”。",

    { h: "关于页首这只汉代式盘", id: "board" },
    `页首的盘仿的是汉代用于推步时日的式盘：圆板叠在方板上，天圆地方，拨转天盘即可对照节令方位。形制参照安徽阜阳双古堆汝阴侯墓出土的${a(MPI, "漆木六壬式盘")}——该墓封于公元前 165 年，方盘边长 13.5 厘米，圆盘直径不到 10 厘米。此处只借其形制与大致比例，铭文、纹饰与磨痕均为重绘，并非考古复原。`,
    `二十四节气的环列方位依${a(HUAINAN, "《淮南子·天文训》")}所记：斗柄指子为冬至，每过十五日移一格，周而复始。汉代原物将北斗直接绘在天盘之上，这里特意将其抬升为一只可独立旋转的小盘；天盘外缘的圆孔、漆槽里随气候游走的骨片与金片，则是为呈现本研究中“天盘不动、物候漂移”而增设的读数机关。`,
  ],
  notes: [],
};

const EN: Analysis = {
  title: "Do the solar terms still hold? Twelve names against 75 years of temperature",
  dek: "Hidden inside China’s twenty-four solar terms are two different clocks. One is astronomical—fixed by every 15 degrees the Earth travels along the ecliptic, unerringly accurate for two millennia. The other is written into the names themselves—thawing rivers, waking insects, descending frost—stamped from the climate of the Yellow River valley in Qin and Han times. Set against seventy-five years of daily thermometers, the sky clock has not budged, while the seasons on the ground have slipped half a term away.",
  date: "December 2026",
  minutes: 17,
  blocks: [
    { h: "Two clocks running out of step", id: "why" },
    "Every February and August, the same debate flares across Chinese social media: do the traditional solar terms still work? Asked about calendar dates—whether the Sun hits 315° of ecliptic longitude at Start of Spring—the answer is always yes. Orbital mechanics does not slow for a warming planet.",
    "What drifts is the seasonal field guide baked into the names.",
    "Two thousand years ago, calendar makers along the middle and lower Yellow River sliced the solar year into twenty-four segments and named each after vivid cues in the fields: east winds melting ice, insects stirring, leaves yellowing under frost. Those names endured across the North China Plain because, for centuries, they kept real time with the land.",
    "To measure how far the old weather labels have pulled away from the sky clock, we assembled seventy-five years of daily temperatures (1951–2025) from eleven Yellow River stations—plus Wuhan on the Yangtze as a southern control—setting 1951–1980 beside 1996–2025. Of the twelve names speaking directly of warmth and cold, only four still land squarely on schedule.",
    {
      explainer: {
        tag: "Calendar anatomy · Why only 12 of the 24 terms face the thermometer",
        title: "Four distinct naming families, pre-sorted before opening the data",
        lead: "Not every solar-term name makes a temperature claim. To avoid grading poetry with a thermometer, all twenty-four terms were sorted into four groups beforehand:",
        items: [
          { k: "Pure astronomy (4 · unjudged)", v: "Spring/Autumn Equinox and Summer/Winter Solstice mark orbital geometry and day length—immune to climate warming." },
          { k: "Crops & phenology (4 · unjudged)", v: "Clear and Bright, Grain Rain, Grain Buds, and Grain in Ear describe plant and farm cycles beyond daily air temperature alone." },
          { k: "Dew & snow (4 · unjudged)", v: "White Dew, Cold Dew, Slight Snow, and Great Snow depend on humidity, dew point, and precipitation phase." },
          { k: "Direct warmth & cold (12 · tested)", v: "Start of Spring, Rain Water, Awakening of Insects, Start of Summer, Lesser/Greater Heat, Start of Autumn, End of Heat, Frost’s Descent, Start of Winter, Lesser/Greater Cold—each mapped to a classical or national temperature threshold." },
        ],
        source: "Classified from Yi Zhou Shu, Huainanzi, and China’s national 22 °C seasonal standard.",
      },
    },

    { h: "The thaw that Start of Spring speaks of now arrives before it", id: "thaw" },
    { quote: "On the day spring starts, the east wind melts the ice.", by: "Yi Zhou Shu, “Shixun”; translated for this study" },
    { quote: "Forty-six days from the winter solstice spring starts, and the warm breath thaws what was frozen.", by: "Huainanzi, “Tianwen”; translated for this study" },
    "Across northern China’s farming belt, a daily mean crossing 0 °C is a physical hinge: river ice loosens, frozen topsoil softens by afternoon, and plows can bite again. In 1951–1980, the eleven-station median thaw fell on <b>8 February</b> (95% interval 3 to 13 February)—inside Start of Spring, though right on the 95% statistical edge, leaving it formally undecided.",
    "By 1996–2025, the ambiguity had vanished.",
    "The regional median thaw jumped ten full days earlier to <b>29 January</b> (25 January to 2 February), firmly inside Greater Cold. Awakening of Insects followed in lockstep: the 5 °C threshold shifted from <b>7 March</b> in the early era to <b>25 February</b> today.",
    { slot: "thaw" },
    "Read station by station, warming reshuffles the map unevenly. Cooler northern and upland stations—Huimin (24 Feb → 8 Feb), Jiexiu (24 Feb → 14 Feb), and Yan’an (26 Feb → 15 Feb)—used to thaw late in February and have now slid neatly <em>into</em> Start of Spring. Further south, in Zhengzhou, Xuzhou, and Xi’an, the thirty-year daily average curve no longer dips below zero at all: with no winter freeze left on average, there is nothing for the east wind to thaw.",

    { h: "Spring arrives ten days early; autumn lingers only four to six days late", id: "spring-and-autumn" },
    "Line up all twenty-four solar terms between the two thirty-year eras and the entire year has warmed, by <b>0.4 °C to 2.3 °C</b>, with Rain Water warming most sharply. Yet the most striking pattern is not the warming itself—it is the asymmetry between the two shoulders of the year.",
    "Translated from degrees into calendar days, the warmth that once belonged to Rain Water now arrives roughly <b>12 days</b> ahead of schedule (95% interval 7 to 17 days); Awakening of Insects comes <b>11 days</b> early, Clear and Bright <b>10 days</b> early, and Start of Spring <b>16 days</b> early. By autumn, the shift slows to less than half that pace: White Dew’s coolness arrives <b>6 days</b> late and Frost’s Descent only <b>4 days</b> late, while warming during Lesser Heat, Start of Winter, and Greater Snow is too slight to rule out zero change.",
    { slot: "shift" },
    {
      explainer: {
        tag: "Climate mechanism · Why 1–2 °C of warming moves spring twice as far as autumn",
        title: "Surface albedo feedback and seasonal slope stretch late-winter days",
        lead: "Converting degrees of warming into calendar-day shifts exposes two physical levers pushing spring ahead:",
        items: [
          { k: "Snow-and-soil feedback", v: "As the Siberian winter high weakens and snow or frozen ground clears earlier, darker exposed soil absorbs extra solar radiation, amplifying late-winter and early-spring warming." },
          { k: "The seasonal slope lever", v: "Because daily temperatures climb more gently between Start of Spring and Rain Water, adding 1.5–2 °C shifts isotherms 10–16 days earlier, whereas autumn cooling tracks the slower monsoon retreat." },
          { k: "Background vs. urban heat", v: "Qian et al. (1961–2010) found mid-February to early-May terms advancing 5–17 days across the same corridor, with roughly 2–4 days attributable to urban heat islands—leaving regional warming as the main driver." },
        ],
        source: "Derived from our 11-station isothermal shift estimates (shipan.json) alongside Qian et al. (1961–2010).",
      },
    },
    {
      side: "Why does East Asian spring outrun autumn under warming? Part of the answer lies in surface feedback as snow and frozen ground clear earlier in late winter; autumn cooling, governed more tightly by large-scale monsoon retreat, yields far more slowly—and differing seasonal temperature slopes turn the same degree of warming into unequal shifts in days.",
      title: "Why spring races ahead of autumn",
    },

    { h: "Start of Autumn is not when autumn begins—and was not seventy years ago", id: "start-of-autumn" },
    { quote: "On the day autumn starts, the cool wind arrives.", by: "Yi Zhou Shu, “Shixun”; translated for this study" },
    { quote: "Five days more, and the ponds are frozen to the core.", by: "Yi Zhou Shu, “Shixun”, on Greater Cold; translated for this study" },
    "Every early August, people step out into sweltering heat on Start of Autumn and blame climate change for breaking the old calendar. Yet the thermometer record shows Start of Autumn was never meteorological autumn even seventy years ago. Under China’s national standard—daily mean dropping below 22 °C—autumn began across the eleven stations on <b>8 September</b> in 1951–1980, a full <b>32 days</b> after Start of Autumn; in 1996–2025 it slipped four days further to <b>12 September</b>, <b>36 days</b> behind.",
    "The culprit is thermal inertia rather than broken tradition. Astronomically, the four “Starts” sit halfway between solstices and equinoxes, marking inflections in incoming sunlight. Land and air heat up and cool down roughly a month behind solar radiation, so early August catches northern China right at peak stored heat. The term whose name actually matches the break in heat has always been End of Heat (Chushu)—and even that now sits a few days early.",
    {
      contrast: {
        left: {
          tag: "Certainty at the peak",
          head: "Greater Heat: hottest in both eras",
          body: "In both 1951–1980 and 1996–2025, Greater Heat ranks first across the eleven stations, with Lesser Heat second—the midsummer thermal crest has scarcely budged.",
        },
        right: {
          tag: "An unsettled winter proverb",
          head: "Lesser vs. Greater Cold: half a degree apart",
          body: "Averaged over thirty years, Lesser Cold runs about 0.5 °C colder than Greater Cold at all eleven stations. Year by year, however, it won only 16 of 30 early winters and 18 of 30 recent ones—too close to call definitively.",
        },
      },
    },

    { h: "Whether Frost’s Descent brings frost depends on where you stand", id: "frost" },
    { quote: "On the day frost descends, the dholes lay out their prey. Five days more, and leaves yellow and fall.", by: "Yi Zhou Shu, “Shixun”; translated for this study" },
    "Judged solely by the eleven-station median, Frost’s Descent still passes inspection. Defining first frost as the first autumn night at or below 2 °C, the median moved from <b>27 October</b> in 1951–1980 to <b>2 November</b> in 1996–2025—both comfortably inside the term’s fifteen-day window.",
    "Zoom in to individual stations, however, and that calm median splits cleanly apart. Upland Jiexiu and Yan’an on the Loess Plateau already see frost before Frost’s Descent begins (around 10–16 October). Down on the plains, Zhengzhou’s first frost retreated from <b>5 to 15 November</b>, Xuzhou’s from <b>3 to 16 November</b>, and Xi’an’s from 30 October to <b>17 November</b>—all pushed past Frost’s Descent into Start of Winter.",
    { slot: "frost" },
    "This result rests on thinner ice than the spring findings. Daily minimums drop out heavily across Chinese GHCN-Daily stations after 2013, leaving most stations with only 17 to 21 usable years in the later window; Zhengzhou’s record stops in 2012, and Xi’an has just 12 years ending in 2008. Exclude three stations with site or quality doubts (Yan’an, Jiexiu, and Lushi) and the later regional median steps to <b>8 November</b>—just outside Frost’s Descent.",

    { h: "Carried south to Wuhan, a Yellow River calendar runs out of tune", id: "wuhan" },
    "Born along the Yellow River, the twenty-four terms are nonetheless observed nationwide. Carry them south across the Qinling–Huaihe divide to Wuhan on the middle Yangtze—analysed strictly on its own and never pooled into the eleven-station verdict—and the friction of exporting a regional phenology calendar becomes vivid.",
    "Wuhan’s thirty-year daily mean stays above freezing in both eras, leaving Start of Spring nothing to thaw; its 5 °C threshold already passes by <b>28 January</b>. Its first frost arrived on <b>21 November</b> in the early period and <b>4 December</b> more recently, trailing the Yellow River by a full month. One label, paradoxically, snapped <em>into</em> alignment: Start of Summer (22 °C onset) advanced from <b>20 May</b> to <b>8 May</b>, landing squarely inside the term’s fifteen days.",
    { slot: "move" },
    "Wuhan’s thermometer comes with a steep caveat. In 2010 the national station relocated from Wujiashan to Cihui Farm; set against ERA5 reanalysis at the same coordinates, readings plunged by nearly 1 °C (<b>−0.89 °C</b>) that very year before gradually converging again (+0.01 °C by 2024), and its later frost record likewise stops in 2012. Prior research estimates that roughly three-quarters of Wuhan’s 1961–2015 station warming reflects urban expansion.",

    { h: "Twelve stations laid bare: one corridor, two weeks apart", id: "stations-map" },
    "Regional medians show the direction of change across the Yellow River plain, yet hide two-week spreads between Loess Plateau uplands, North China lowland cities, and the middle Yangtze. Switch through the five thresholds below to inspect every single station’s shift from 1951–1980 to 1996–2025.",
    { slot: "stations" },
    {
      quote: "The Sun sets the dates; the names were coined from the climate of the Yellow River two thousand years ago. The Sun has not drifted by a minute; the seasons on the ground have.",
      by: "The divergence between the two clocks",
    },

    { h: "How far these findings reach", id: "limits" },
    "Keep the claims inside what eleven thermometers can carry. First, eleven stations form a transect across the middle and lower Yellow River—not the entire basin, still less all of China, where first frost can vary by two weeks within a single province. Second, complete station-move histories are unavailable for most sites and urban heat has not been stripped out; the shifts measured here capture global warming and local urbanization combined.",
    "Third, air temperature ≤2 °C is a proxy for first frost, not a human observer spotting rime on grass at dawn. Shifting the thresholds alters edge verdicts for Awakening of Insects and Frost’s Descent—yet recomputing the Start of Spring thaw with an alternative smoothing algorithm changes the date by less than two days, leaving the headline conclusion intact.",
    {
      contrast: {
        left: {
          tag: "Strongest Counter-Case (Steelmanning)",
          head: "“The solar terms were a flexible farming framework, not a thermometer quiz”",
          body: "Defenders of the traditional calendar note that Qin and Han astronomers never treated Start of Spring as a rigid nationwide 0 °C switch. Farmers always adjusted locally by altitude and latitude, reading wind, soil moisture, and buds together rather than a single threshold—making a literal thermometer test beside the point.",
        },
        right: {
          tag: "Why This Audit Still Matters",
          head: "“Separating the two clocks protects the calendar from misreading”",
          body: "Precisely because modern headlines and social feeds still debate “thaw at Start of Spring” and “cool winds at Start of Autumn” as literal weather promises, splitting the unmoving sky clock from seventy-five years of drifting surface temperatures puts the argument on solid ground: the solar architecture remains exact, while its two-thousand-year-old Yellow River weather labels now need geographic and climatic translation.",
        },
      },
    },

    { h: "Stations and comparison eras", id: "stations" },
    "Because the solar terms arose along the middle and lower Yellow River, selection was bounded beforehand to 34–37.5° N, 106–119° E, below 1,000 m, taking every NOAA GHCN-Daily station with at least 80% daily coverage in both thirty-year windows: Huimin, Jiexiu, Yan’an, Jinan, Anyang, Yanzhou, Yuncheng, Zhengzhou, Xuzhou, Lushi, and Xi’an (eleven in all; Yuncheng and Xuzhou begin in 1956). Xi’an was missed in the first pull and added under the identical rule; not a single 1996–2025 verdict changed.",
    "We chose 1951–1980 as the historical benchmark because palaeoclimate syntheses estimate Qin–Han winter half-year temperatures in eastern and central China at only about 0.27 °C above that window—making it the closest instrumental proxy for the climate in which the names took shape. That link is a contextual inference, not a direct daily test of antiquity.",
    stationTable("en"),

    { h: "Guarding against false warming", id: "warming" },
    "In long thermometer series, a silent switch in data feed can masquerade as climate change. Auditing every station revealed a source changeover at all eleven sites—1 January 2009 in Xi’an and 1 January 2013 at the other ten. Benchmarked against ERA5 reanalysis, the median station jumped <b>+0.25 °C</b> right at the changeover, breaching our pre-registered 0.2 °C threshold, so every station was homogenized month by month.",
    {
      explainer: {
        tag: "Data detective · Four artificial temperature jumps caught before analysis",
        title: "Separating real climate shifts from feed switches, site moves, and bad years",
        lead: "Raw meteorological archives can never be subtracted blindly. Cross-checking every station month by month against ERA5 reanalysis flagged four discontinuities:",
        items: [
          { k: "Ten-station feed jump (1 Jan 2013)", v: "Ten stations switched data sources on the same day, creating a spurious <b>+0.25 °C</b> median leap relative to ERA5—above our 0.2 °C threshold, triggering full monthly homogenization." },
          { k: "Yan’an site relocation (−0.87 °C)", v: "On that same date Yan’an plunged −0.87 °C—matching a documented move to a colder hilltop location." },
          { k: "Xi’an corrupt year (2006)", v: "Xi’an’s 2006 daily series ran nearly <b>4 °C</b> too cold all year and was excluded; running the identical outlier filter across all station-years found no second defect." },
          { k: "Wuhan suburban move (2010, −0.89 °C)", v: "Relocating from Wujiashan to Cihui Farm dropped station readings −0.89 °C below ERA5 in 2010 before slowly re-converging over the next decade." },
        ],
        source: "Homogenization log comparing NOAA GHCN-Daily against colocated ERA5 monthly series.",
      },
    },
    "Sensitivity checks—skipping homogenization, dropping the three questionable stations (Yan’an, Jiexiu, Lushi), or truncating the late window at 2012—leave the advance of Start of Spring, Awakening of Insects, and the lag of Start of Autumn completely unchanged in direction (truncating at 2012 trims the spring advance by two to three days). Start of Winter is softer: undecided in the full early sample, it holds in the early era once those three stations are removed.",

    { h: "About the Han diviner’s board", id: "board" },
    `The interactive board at the head of this page follows the Han-dynasty cosmograph (shipan): a circular heaven plate rotating atop a square earth plate to reckon seasons and directions. Its proportions echo ${a(MPI, "a lacquered liuren board")} unearthed from the 165 BC tomb of the Marquis of Ruyin at Shuanggudui, Fuyang (13.5 cm square base, heaven disc just under 10 cm across). Only the silhouette and spirit come from the artefact; every glyph, ornament, and wear mark is drawn anew rather than archaeologically reconstructed.`,
    `The ring of twenty-four solar terms follows ${a(HUAINAN, "the Huainanzi, “Tianwen”")}: the Big Dipper’s handle points due north (zi) at Winter Solstice and steps one notch every fifteen days around the year. While the ancient artefact paints the Dipper flat onto heaven, here it rises on an independent dial—and the recessed rim pits and drifting bone and gilt slips in the lacquer channel were invented for this study to visualize an unmoving sky clock beside drifting earth temperatures.`,
  ],
  notes: [],
};

export const solarTermsReport: Record<Lang, Analysis> = { zh: ZH, en: EN };

const layout = (lang: Lang): AnalysisLayout => {
  const zh = lang === "zh";
  return {
    intro: "why",
    leadSub: zh
      ? "对照 1951—1980 与 1996—2025 两段三十年逐日气温，用黄河中下游十一站与武汉站重检古历冷暖。"
      : "Testing ancient seasonal labels against 1951–1980 and 1996–2025 daily temperatures across eleven Yellow River stations and Wuhan.",
    stats: zh
      ? [
          { num: "4 / 12", lbl: "近三十年稳稳对得上", sub: "其余 12 个属纯天文或农事雨雪，留白不判" },
          { num: "−10 天", lbl: "立春解冻中位数前移", sub: "2 月 8 日 → 1 月 29 日，稳稳退进大寒" },
          { num: "+36 天", lbl: "入秋晚于立秋天数", sub: "1951—1980 已晚 32 天，根源在地表热惯性" },
          { num: "11 + 1 站", lbl: "75 年逐日气温档案", sub: "黄河中下游 11 站 + 武汉对照，ERA5 均一化" },
        ]
      : [
          { num: "4 / 12", lbl: "Terms still holding", sub: "12 others are purely solar, crop, or dew/snow" },
          { num: "−10 d", lbl: "Spring thaw advance", sub: "Feb 8 → Jan 29, now firmly inside Greater Cold" },
          { num: "+36 d", lbl: "Autumn lag past term", sub: "Already 32 d late in 1951–1980 (thermal inertia)" },
          { num: "11 + 1", lbl: "75-year daily stations", sub: "11 Yellow River sites + Wuhan, ERA5 homogenized" },
        ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: zh ? "研究档案 · 预注册规则" : "Method · Pre-registered rule",
    setupTitle: zh ? "先定尺子，再下气温" : "Fixed rules before downloading temperatures",
    setup: zh
      ? [
          "分析规则在下载任何气象数据之前写定；后续因源数据变更与漏站作出的每一处修订，均连同日期与理由记录在案。",
          { h3: "1800 个节气日逐一核算" },
          "太阳沿黄道每走 15° 定为一个节气。我们按天文定义独立算出 1951—2025 年全部 1800 个交节时刻，再与香港天文台公布历表逐条核对：仅两日有差异，且都在午夜零点前后一分钟以内，遂从历表。每个节气自交节日算至下一节气前一日，约十五天。",
          { h3: "把古书里的冷暖翻译成可测量的阈值" },
          "判准以节气名与秦汉古籍本义为准：言“解冻”看日均温升过 0℃，言“惊蛰”看升过 5℃，言“霜降”看秋夜日最低温首次 ≤2℃，言“立冬”看首次 ≤0℃；立夏、立秋、处暑无直接物候温度可依，统一采用现行国家入夏/入秋标准的 22℃。观测中位数落在自身十五天内判“对得上”，偏出十五天以内判“差一点”，再远判“对不上”；重抽样 95% 区间跨过边界的诚实记为“说不准”。二分二至属纯天文，清明、谷雨、小满、芒种关乎草木农事，白露、寒露、小雪、大雪需湿度或降雪记录，共十二个不作判定。",
        ]
      : [
          "The test rules were written down before any temperature records were downloaded, and every later revision for source switches or station audits was logged with its date and reason.",
          { h3: "1,800 solar-term dates computed and checked" },
          "Each solar term starts when the Sun advances 15° along the ecliptic. All 1,800 dates across 1951–2025 were computed from orbital longitude and cross-checked one by one against Hong Kong Observatory tables: only two differed, both within one minute of midnight, and the published dates were adopted. Each term runs through the day before the next, about fifteen days.",
          { h3: "Turning ancient names into measurable thresholds" },
          "Criteria follow the names and classical glosses: thaw means daily mean rising past 0 °C, Awakening of Insects past 5 °C, Frost’s Descent the first autumn night ≤2 °C, Start of Winter ≤0 °C. Where no classical threshold exists (Start of Summer, Start of Autumn, End of Heat), China’s national 22 °C summer/autumn standard is used. Dates inside a term’s fifteen-day window hold; within fifteen days outside are close; further off miss; and where bootstrap 95% intervals straddle a boundary the verdict stays undecided. Solstices, equinoxes, crop-phenology terms, and dew/snow terms (twelve in all) are left unjudged.",
        ],
    findings: [
      {
        id: "thaw",
        h: zh ? "“东风解冻”早了十天，赶在立春之前" : "The thaw that Start of Spring speaks of now arrives before it",
        kicker: zh ? "失约的解冻" : "The early thaw",
      },
      {
        id: "spring-and-autumn",
        h: zh ? "春天提前十来天，秋天只推迟四到六天" : "Spring arrives ten days early; autumn lingers only four to six days late",
        kicker: zh ? "失衡的春秋" : "Lopsided seasons",
      },
      {
        id: "start-of-autumn",
        h: zh ? "立秋不是入秋，七十年前也不是" : "Start of Autumn is not when autumn begins—and was not seventy years ago",
        kicker: zh ? "滞后的体感" : "Thermal lag",
      },
      {
        id: "frost",
        h: zh ? "霜降见不见霜，取决于你站在哪一站" : "Whether Frost’s Descent brings frost depends on where you stand",
        kicker: zh ? "霜线南移" : "The frost line",
      },
      {
        id: "wuhan",
        h: zh ? "搬到武汉，一套黄河历法的水土不服" : "Carried south to Wuhan, a Yellow River calendar runs out of tune",
        kicker: zh ? "过江的历法" : "South of the river",
      },
      {
        id: "stations-map",
        h: zh ? "十二站物候年表：把每一座城市摊开看" : "Twelve stations laid bare: one corridor, two weeks apart",
        kicker: zh ? "十二站年表" : "Station ledger",
      },
    ],
    after: ["limits"],
    afterMeta: {
      limits: {
        kicker: zh ? "审慎边界" : "Caveats",
        h: zh ? "这篇研究能说到哪一步" : "How far these findings reach",
      },
    },
    appendix: ["stations", "warming", "board"],
    authors: [
      zh
        ? "选题与取舍：Dongxu Lee。资料查找、计算与初稿借助了 AI 助手，文中的判断由作者负责。"
        : "Topic and choices: Dongxu Lee. An AI assistant helped with the search for sources, the calculations and the first draft; the judgements are the author's own.",
    ],
  };
};
export const solarTermsLayout: Record<Lang, AnalysisLayout> = { zh: layout("zh"), en: layout("en") };
