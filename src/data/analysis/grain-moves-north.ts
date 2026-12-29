/**
 * The granary study's long report. Numbers that this study worked out are read from
 * grain-moves-north-data.json; figures from other people's work are written in the text with a
 * footnote. Figure places: pole, gap, factors, push, crops, transfers.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis, Block } from "./types";
import type { AnalysisLayout } from "./layout";
import D from "../studies/grain-moves-north-data.json";

const a = (href: string, t: string) => `<a href="${href}">${t}</a>`;
/** two decimals, halves rounded up (1.545 is 1.55, as in the study's cards) */
const f2 = (x: number) => (Math.round(x * 100 + 1e-6) / 100).toFixed(2);
const f1 = (x: number) => x.toFixed(1);
const num = (x: number) => x.toLocaleString("en-US");
const cap = D.grain3.cap, cen = D.grain3.cen;
const [capShift, capKm] = D.shift.cap, [cenShift, cenKm] = D.shift.cen;
type Year = keyof typeof D.grain;
const G = (y: Year) => D.grain[y];
const parts = D.decomp.cap.parts as [number, number, number, string][];
const by = D.push.by as Record<string, number>;
const eq = D.equal;
/** 10,000 t to million tonnes */
const mt = (x: number, d = 1) => (Math.abs(x) / 100).toFixed(d);
const T = D.transfer;

const U = {
  bulletin: "https://www.stats.gov.cn/xxgk/sjfb/zxfb2020/202612/t20261211_1966059.html",
  nbs: "https://data.stats.gov.cn",
  census: "https://www.stats.gov.cn/sj/pcsj/rkpc/d7c/202111/P020211126523667366751.pdf",
  yearbook: "https://www.stats.gov.cn/sj/ndsj/2026/html/C02-05.jpg",
  iss: "https://warp.ndl.go.jp/web/20161105001912/web.iss.u-tokyo.ac.jp/kyoten/research/ISS_China_Series_No.16.pdf",
  usda: "https://ageconsearch.umn.edu/record/154783",
  guan: "https://doi.org/10.15957/j.cnki.jjdl.2025.11.018",
  plos: "https://doi.org/10.1371/journal.pone.0303258",
  ming: "https://zh.wikisource.org/wiki/明史/卷79",
  shi: "http://sxyk.henu.edu.cn/info/1014/2757.htm",
  zhong: "http://theory.people.com.cn/n1/2024/1116/c40531-40362550.html",
  hu: "https://caas.cn/xwzx/mtxw/53d2f12d53d94c2d90af3d105adbf85f.htm",
  cheng: "https://doi.org/10.13872/j.1000-0275.2026.0275",
  food: "https://doi.org/10.1038/s43016-026-01373-6",
  haihe: "http://www.mwr.gov.cn//xw/mtzs/gmrb/202510/t20251001_2055158.html",
  cui: "https://doi.org/10.16030/j.cnki.issn.1000-3665.202306022",
  zhang: "https://doi.org/10.12097/j.issn.1671-2552.2023.07.012",
  li: "https://jour.hhu.edu.cn/szybhen/article/abstract/20260220",
  ucl: "https://discovery.ucl.ac.uk/id/eprint/10059075/",
  dalin: "https://eprints.lse.ac.uk/62725/",
  divert: "http://www.news.cn/government/20261214/70126166cee8451badf1c19acd9f97d5/c.html",
  black: "https://www.cas.cn/zt/kjzt/htlc/htzc/202105/t20210512_4787740.shtml",
  returns: "https://www.ruralchina.cn/xcyj/BCMultimediaChart?ID=5596098&SiteID=18&type=ImageTable",
  wei: "http://rdi.cssn.cn/gzsn/202409/t20240920_5784862.shtml",
  law: "https://www.gov.cn/yaowen/liebiao/202312/content_6923387.htm",
};

/* ---- tables shared by the two languages ---- */
const YEARS: Year[] = ["1949", "1957", "1965", "1980", "1990", "2000", "2003", "2005", "2010", "2015", "2020", "2026"];
const pointTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["年份", "平衡点（省会）", "平衡点（几何中心）", "北方占比"] : ["Year", "Balance point (capitals)", "Balance point (centroids)", "Northern share"],
    rows: YEARS.map((y) => [y, `${f2(G(y)[0])}°N`, `${f2(G(y)[2])}°N`, `${f1(G(y)[3])}%`]),
    caption: zh
      ? "表 1. 粮食的平衡点和北方 15 省区市的产量占比。单年数受当年天气影响，正文的首尾比较用三年平均。1977 年以前，分省数加总与公布的全国数有出入，最大的一年约 4%。"
      : "Table 1. Grain’s balance point, and the 15 northern provinces’ share of output. Single years carry that year’s weather; the comparisons in the text use three-year means. Before 1978 the provinces do not add up exactly to the published national total; in the worst year they are about 4% off.",
    num: [1, 2, 3],
    stack: true,
  },
});
const PERIODS: [keyof typeof D.decomp, string, string][] = [
  ["cap_staples_1979_1990", "1979—81 到 1990—92", "1979–81 to 1990–92"],
  ["cap_staples_1990_2002", "1990—92 到 2002—04", "1990–92 to 2002–04"],
  ["cap_staples_2002_2013", "2002—04 到 2013—15", "2002–04 to 2013–15"],
  ["cap_staples_2013_2023", "2013—15 到 2023—25", "2013–15 to 2023–25"],
  ["cap_staples_1979_2023", "首尾相比", "Start to end"],
];
const periodTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["时段", "北移", "面积", "作物结构", "单产"] : ["Period", "Shift", "Area", "Crop mix", "Yield"],
    rows: PERIODS.map(([k, z, e]) => {
      const d = D.decomp[k], p = d.parts as [number, number, number, string][];
      return [zh ? z : e, `${f2(d.total)}°`, p[0][3], p[1][3], p[2][3]];
    }),
    caption: zh
      ? "表 2. 只算稻谷、小麦、玉米三种主粮时，各时段北移的度数和三项各占多少。它们的平衡点比全部粮食走得远（3.53 度比 2.89 度），面积的份额也更大。"
      : "Table 2. For rice, wheat and maize alone: the shift in each period and what each factor accounts for. The three staples moved farther than all grain (3.53° against 2.89°), and area’s share is larger.",
    num: [1, 2, 3, 4],
    total: true,
    stack: true,
  },
});
const waterTable = (zh: boolean): Block => ({
  table: {
    head: zh ? ["算的是什么", "年份", "亿立方米/年", "出处"] : ["What was counted", "Years", "km³ a year", "Source"],
    rows: zh
      ? [
          ["北方到南方，粮食", "2004—2013 年平均", "426", "Jiang 等 2017，转引"],
          ["北方到南方，农产品", "转引处未写年份", "520", "Ma 等 2006，转引"],
          ["所有省际粮食贸易", "2020", "1276", "Wang 等 2026，新闻稿"],
          ["所有省际食物贸易", "2005", "1830", "Dalin 等 2014"],
          ["东北输出，雨水加灌溉水", "1990—2022 年平均", "501", "李博等 2026，本文折算"],
          ["东北输出，只算灌溉水", "1990—2022 年平均", "119", "同上"],
        ]
      : [
          ["North to south, grain", "mean of 2004–2013", "42.6", "Jiang et al. 2017, as cited"],
          ["North to south, farm products", "year not given where cited", "52.0", "Ma et al. 2006, as cited"],
          ["All grain traded between provinces", "2020", "127.6", "Wang et al. 2026, news item"],
          ["All food traded between provinces", "2005", "183", "Dalin et al. 2014"],
          ["Out of the northeast, rain and irrigation", "mean of 1990–2022", "50.1", "Li et al. 2026, our division"],
          ["Out of the northeast, irrigation only", "mean of 1990–2022", "11.9", "as above"],
        ],
    caption: zh
      ? "表 3. 几种“虚拟水”的算法。它们数的范围、作物和年份都不同，不能相减，也不能挑一个当作定论。"
      : "Table 3. Several counts of “virtual water”. They differ in scope, crops and years; they cannot be subtracted from one another, and no single one is the answer.",
    num: [2],
    stack: true,
  },
});

/* ---- Chinese ---- */
const zh: Analysis = {
  title: "粮仓往北搬：四十五年，三百多公里",
  dek: "把每个省的粮食挂上一根刻着纬度的扁担。1980 年，粮食和人几乎在同一个纬度上平衡。到 2025 年，两个平衡点隔着将近 400 公里。",
  date: "2026 年 12 月",
  minutes: 15,
  blocks: [
    { h: "问题", id: "why" },
    `先设想一根很长的扁担。上面刻着纬度，从海口的 20 度到哈尔滨的 45 度。每个省在自己省会的纬度上挂一只袋子，袋子里装着这一年打下的粮食。肩膀放在哪里，才挑得平？那个位置就是全国粮食的<b>平衡点</b>。`,
    `1980 年，肩膀要放在北纬 ${f2(G("1980")[0])} 度。同一年把袋子里的粮食换成人，肩膀只需要挪 ${f2(D.gap["1980"][0])} 度。那时候，粮食和人大致在同一个地方平衡。`,
    `2025 年，粮食的平衡点在 ${f2(G("2025")[0])} 度，人的在 ${f2(D.pop.pop_res["2025"][0])} 度，差了 ${f2(D.gap["2025"][0])} 度，约 395 公里。`,
    "这篇报告回答三件事：粮食往北走了多少，人往哪里走，两者拉开的这些年里，水、土和种粮的人各自怎样了。前两件可以算出来；第三件只能列出查得到的事实，不能从扁担上推出来。",
    { eq: "\\varphi(t)=\\frac{\\sum_i w_i(t)\\,\\varphi_i}{\\sum_i w_i(t)}", n: "1" },
    "式中 $\\varphi_i$ 是第 $i$ 个省的省会纬度，$w_i(t)$ 是它在 $t$ 年的产量或人口。纬度 1 度折合 111 公里。",
    {
      note: "本文的“北方”指秦岭—淮河一线以北，按省归类有 15 个：北京、天津、河北、山西、内蒙古、辽宁、吉林、黑龙江、山东、河南、陕西、甘肃、青海、宁夏、新疆。江苏和安徽跨线，算在南方，另外算一遍归北方的结果。平衡点是平均数：它落在河南，不等于粮食都长在河南。",
      title: "两个约定",
    },

    { h: "平衡点停了三十年，又走了三百多公里", id: "balance" },
    { slot: "pole" },
    `1949—1951 年三年平均，平衡点在北纬 ${f2(cap["1949"][0])} 度。1979—1981 年是 ${f2(cap["1979"][0])} 度。中间三十年，它随着年成在 32.3 度到 33.1 度之间来回摆，首尾相比几乎没有动。`,
    `后来的四十五年不一样。2001—2003 年到了 ${f2(cap["2001"][0])} 度，2024—2026 年到了 ${f2(cap["2024"][0])} 度。从 1979—1981 年算起，一共北移 <b>${f2(capShift)} 度，约 ${capKm} 公里</b>。放到地面上，起点在河南南部的确山附近，终点在河南北部的浚县附近。`,
    "这段路走得不匀。最快的是 2003 年到 2013 年，十年走了 1.6 度。2010 年，平衡点越过了郑州的纬度。2015 年以后明显慢下来，到 2026 年的十一年里只走了 0.28 度。",
    pointTable(true),
    `产量占比说的是同一件事。北方在 1980 年占 ${f1(G("1980")[3])}%，2005 年第一次过半，2026 年占 ${f1(G("2026")[3])}%[^1]。把江苏、安徽也算进北方，是从 ${f1(D.wide_north["1980"])}% 升到 ${f1(D.wide_north["2026"])}%。线划在哪里，水平会变，方向不变。`,
    `省会未必是一个省种粮的中心。黑龙江和内蒙古的粮食大多长在省会以北或以东，用省会会把它们看得偏南。所以事先定了第二种算法，把袋子挂在各省的几何中心：从 ${f2(cen["1979"][0])} 度到 ${f2(cen["2024"][0])} 度，北移 ${f2(cenShift)} 度，约 ${cenKm} 公里，比主算法多 21 公里。`,
    "别人也算过。关付新和吴云天同样用省会，得到 1978 年在驻马店一带，2022 年到了邯郸，比这里的终点再靠北一些，原因没有查明[^2]。他们写的“共移动约 784 公里”，看上去是把每年的路程累加起来，与这里的直线距离不是一回事。Ma 等人算 2000—2020 年，在 33.34 度到 35.55 度之间，与表 1 接近[^3]。",

    { h: "人没有跟着粮食走", id: "people" },
    { slot: "gap" },
    `人口挂上同一根扁担。口径最一致的是 1990 年以后的四次普查[^4]：平衡点从北纬 ${f2(D.pop.pop_census["1990"][0])} 度到 ${f2(D.pop.pop_census["2020"][0])} 度，三十年<b>南移 0.43 度，约 48 公里</b>（按未取整的数算）。换成几何中心，是 ${f2(Math.abs(D.pop_shift[1]))} 度。常住人口的数还在往南，2025 年是 ${f2(D.pop.pop_res["2025"][0])} 度[^5]。`,
    "南移的四分之三左右来自广东和海南。1990 年到 2020 年，广东的人口占比从 5.6% 升到 8.9%，东北三省合计从 8.8% 降到 7.0%。往北拉的也有，主要是新疆和北京，力量小得多。",
    "所以两个点分开，大部分是粮食走出来的。人只往反方向挪了一小段。",
    `1980 年两点几乎重合，那时各省的人均产量差得还不算远。那一年黑龙江人均产粮 456 千克，广东 346 千克，全国平均 ${eq["1980-pop_iss"].per_head} 千克，江苏、湖南、浙江都高出平均。2025 年，黑龙江人均 2733 千克，广东 103 千克，浙江 99 千克，全国平均 ${eq["2025-pop_res"].per_head} 千克。`,
    {
      side: "1980 年没有普查，用的是汇编里的年末总人口；2025 年用的是常住人口。两种数法不同，所以图上不连线。1980 年的数只用来说明当时两点挨得很近。人户分离在那时还少，这个判断对口径不敏感。",
      title: "口径",
    },

    { h: "种粮的地换了位置", id: "land" },
    `一个省的产量变多，有三种可能：种粮的地多了，改种了产量高的作物，或者每亩打得更多。把 1979—1981 年到 2023—2025 年的 ${f2(D.decomp.cap.total)} 度拆开，<b>面积占 ${parts[0][3]}，作物结构占 ${parts[1][3]}，单产占 ${parts[2][3]}</b>。`,
    { slot: "factors" },
    "全国种粮的地总数变化不大，从 1.173 亿公顷到 1.192 亿公顷。换的是位置：北方从 5810 万公顷增加到 7010 万公顷，南方从 5920 万公顷减少到 4910 万公顷。浙江从 338 万公顷减到 104 万，广东和海南从 533 万减到 251 万，黑龙江从 733 万增加到 1475 万。",
    "单产也在起作用，只是南北都涨了，互相抵掉一部分。北方每公顷从 2.25 吨提高到 6.05 吨，南方从 3.29 吨提高到 5.74 吨。四十多年前南方高出近一半，现在北方略高。",
    periodTable(true),
    "分段看，1980 年代是单产和面积各占一半，1990 年代以后以面积为主。北移最快的 2002—2004 年到 2013—2015 年，面积占了 88%。",
    { slot: "push" },
    `再问是哪些省推动的。黑龙江一省推了 ${f2(by.Heilongjiang)} 度，占四分之一强。第二位是广东和海南，${f2(by.Guangdong)} 度：它们在南端，自己变轻，平衡点就往北移。接下来是吉林 ${f2(by.Jilin)} 度、内蒙古 ${f2(by.InnerMongolia)} 度、新疆 ${f2(by.Xinjiang)} 度。合起来，北方变重占 ${f2(D.push.north)} 度，南方变轻占 ${f2(D.push.south)} 度。`,
    `这也不只是黑龙江的事。把它从扁担上拿掉，北移仍有 ${f2(D.push.without_heilongjiang)} 度；把东北三省和内蒙古都拿掉，还有 ${f2(D.push.without_northeast4)} 度。`,
    {
      derive: "三项是怎样分开的",
      steps: [
        "第 $i$ 个省的产量写成面积、作物比例和单产的乘积：$$Q_i=A_i\\sum_c s_{ic}\\,y_{ic}$$ 其中 $A_i$ 是种粮面积，$s_{ic}$ 是作物 $c$ 占的比例，$y_{ic}$ 是它的单产。作物分稻谷、小麦、玉米和其他。",
        "把三样依次从旧值换成新值，每换一样，记下平衡点移动了多少。先换哪样会影响结果，三样共有六种次序，全部算一遍再取平均，这就是沙普利分解。",
        `六种次序里，面积最少 ${f2(parts[0][1])} 度，最多 ${f2(parts[0][2])} 度；结构 ${f2(parts[1][1])}—${f2(parts[1][2])} 度；单产 ${f2(parts[2][1])}—${f2(parts[2][2])} 度。面积始终排第一。改用北方占比来拆，面积占 48%，结构 21%，单产 31%。`,
      ],
    },
    {
      note: "拆分说明变化出在哪一项，不说明为什么。南方种粮的地为什么少了，收益、非农就业、城市用地和政策都有人讨论，它们在同一段时间里一起变，这里的数据分不开。",
      title: "拆分不是原因",
    },

    { h: "水稻和玉米往北，小麦没有动", id: "crops" },
    { slot: "crops" },
    `三种主粮各有各的平衡点。从 1979—1981 年到 2023—2025 年，稻谷从 ${f2(D.crops.rice[0])} 度到 ${f2(D.crops.rice[2])} 度，走得最远；玉米从 ${f2(D.crops.corn[0])} 度到 ${f2(D.crops.corn[2])} 度；小麦从 ${f2(D.crops.wheat[0])} 度到 ${f2(D.crops.wheat[2])} 度，等于没动。`,
    `<b>水稻</b>是两头一起变。北端，黑龙江的稻田从 1980 年的 21 万公顷扩到 2025 年的 335 万公顷，产量从 79.5 万吨到 2514 万吨。南端，一年种两季的地方少了：全国早稻面积从 1980 年的 1111 万公顷减到 2026 年的 474 万公顷[^6]。北方的稻谷占比从 ${f1(D.crop_north.rice["1980"])}% 升到 ${f1(D.crop_north.rice["2025"])}%。`,
    `<b>玉米</b>是重量增加最多的一种，从 6260 万吨到 30123 万吨，如今北方占 ${f1(D.crop_north.corn["2025"])}%。北方的玉米面积从 1458 万公顷增加到 3591 万公顷，超过了稻谷和小麦在北方的总和。`,
    "<b>小麦</b>没有往北，而是往中间收。河北、山东、河南、安徽、江苏五省的份额，从 1980 年的 53% 升到 2025 年的 80%；北方的小麦面积反而从 1964 万公顷减到 1603 万公顷。",

    { h: "从漕船到“北粮南运”", id: "flow" },
    "粮食跨过南北运，早就有，方向正好相反。《明史》记载，成化八年（1472 年）把运往京师的漕粮定为每年四百万石，其中南粮占八成多[^7]。一石粳糙米大约合今天 77.5 千克[^8]，四百万石就是<b>约 31 万吨糙米</b>。一石有多重，要看装的是什么、用哪种斛；如果按每石 60 千克折，就只有 24 万吨。",
    { slot: "transfers" },
    `新中国头三十年，国家计划调拨的方向仍是南方往外给。把《中国粮食数据集》里的分省数加起来[^9]，南方 16 省从 1953 年到 1977 年每年都是净调出，1957 年 ${Math.round(T["1957"][0])} 万吨，1959 年 ${Math.round(T["1959"][0])} 万吨。1978 年转为净调入 ${Math.round(-T["1978"][0])} 万吨，此后到 1988 年年年净调入，1988 年是 ${Math.round(-T["1988"][0])} 万吨。`,
    `1978 年看上去是个转折，不过这不等于北方从那年起养南方。1980 年南方净调入 ${Math.round(-T["1980"][0])} 万吨，北方自己净调入 ${Math.round(-T["1980"][1])} 万吨。两边都缺，差额只能来自进口或库存。北方产量超过南方，要等到 2005 年。`,
    "1988 年以后，没有查到公开的分省调运数。报刊和论文里的“净调出”，多是用产量减去估算的消费量。各家数法不同，名单也就不同：",
    {
      list: [
        "钟钰数全国的省：2003 年有 16 个省区净调出，合计 5032.52 万吨；2023 年剩 7 个，合计 12862.37 万吨，占产量的 18.5%[^10]。这 7 个是黑龙江、吉林、辽宁、内蒙古、安徽、河南、新疆。",
        "胡培松只数 13 个主产区里净调出率高于 5% 的：2003 年 10 个，2023 年 5 个[^11]。",
        "程爱馨等人数主产区里净调出的：2004 年 10 个，2024 年 5 个[^12]。",
      ],
    },
    "三种说法的方向一致：往外给粮的省少了。钟钰和程爱馨等人还给出了总量，两家算出来的总量都涨了。",
    `本研究只做了一道更简单的算术。假如全国人人分到一样多的粮食，哪些省有余，哪些省不够？1980 年要换省的粮食占产量 ${f1(eq["1980-pop_iss"].moved_share)}%，2025 年占 ${f1(eq["2025-pop_res"].moved_share)}%。2025 年北方多出 ${eq["2025-pop_res"].north} 万吨，单黑龙江就有 6671 万吨；广东少 5234 万吨，浙江少 2753 万吨。1980 年的浙江，还多出 187 万吨。`,
    {
      contrast: {
        left: { tag: "算出来的余缺", head: "2025 年 1.81 亿吨", body: "产量减去“人口 × 全国人均产量”。不管饲料、加工、库存和进出口，也不管各地吃得一样不一样。它回答的是：粮食和人错开了多少。" },
        right: { tag: "估算的调运", head: "2020 年 1.28 亿吨", body: "Wang 等人在《自然-食品》上的估计，1980 年是 2210 万吨[^13]。这篇只读到摘要和浙江大学的新闻稿。它回答的是：有多少粮食真的换了省。" },
      },
    },

    { h: "三本账", id: "bill" },
    "粮食往北集中的这些年，水、土和种粮的人也在变。下面只列查得到的事实。它们与北移发生在同一段时间里，不等于由北移造成。",
    { h3: "水" },
    `1980 年到 2025 年，北方的灌溉面积从 ${Math.round(D.irr["1980"][0] / 10)} 万公顷增加到 ${Math.round(D.irr["2025"][0] / 10)} 万公顷，其中东北三省和内蒙古从 327 万增加到 1507 万。内蒙古的数在 2020 年到 2025 年之间跳了一大截，可能换了统计办法，这个增幅宜看作约数。`,
    "华北是被谈得最多的地方，而它正在好转。水利部的数字是，2022 年与 2018 年相比，京津冀治理区浅层地下水平均回升 2.25 米，深层回升 6.72 米，一年少采约 40 亿立方米。官员同时说明，这几年雨水偏多，外调水也充裕[^14]。",
    "东北的三江平原走在另一个方向上。1997 年到 2021 年，建三江垦区的地下水位平均下降 10.30 米。下降的速度在放慢，从每年 0.59 米到 0.41 米，再到 0.32 米。降幅超过 10 米的有 3669 平方公里；平原上四分之三以上的地方，降幅不到 5 米[^15]。引来的地表水 2021 年替下了约 2 亿立方米地下水，而近年每年超采约 5 亿立方米；模型估计，漏斗中心要到 2040 年前后才稳定下来[^16]。",
    "粮食运走了，种它用掉的水也算跟着走了，这叫<b>虚拟水</b>。各家算出来的数差得很远：",
    waterTable(true),
    "“北方到南方”的两个数转引自同一篇论文[^17]，食物贸易的数来自 Dalin 等人[^18]。东北的数里，雨水占四分之三以上，灌溉水平均每年约 119 亿立方米[^19]。作个大小上的对照：南水北调东中线通水十二年，一共调水 929 亿立方米，平均每年约 77 亿[^20]。两者一个是算出来的，一个是渠里流的，不能相抵。",
    { h3: "土" },
    "国家的黑土地保护规划写道，近 60 年来，东北黑土耕作层的有机质含量下降了三分之一，部分地区下降了一半[^21]。流传更广的一句“黑土层薄了四十厘米”，规划里没有，这里不用。",
    { h3: "种粮的人" },
    "稻谷、小麦、玉米三种粮食平均每亩净利润，2011 年是 251 元，2015 年 20 元，2019 年亏 31 元，2021 年 117 元，2024 年亏 76 元[^22]。这里的成本包括自家人工和自家土地的折价，所以账面亏损不等于农户手里没有现金。同一时期，每亩用工从 6.79 天降到 3.86 天。",
    "地方财政也分出了高低。2021 年，主产区人均财政收入 6341 元，主销区 16398 元；2001 年差 1287 元，二十年后差 10056 元[^23]。产粮多的省区，财政反而更紧。",
    "13 个主产省区，是 2003 年 12 月财政部的一份文件划定的。2024 年 6 月 1 日起施行的《粮食安全保障法》，要求主销区“稳定和提高粮食自给率”[^24]。钟钰估计，2023 年主销区的自给率不到 20%。这条法律能不能让平衡点停下来，现在还看不出来：2024 年以来，它每年仍往北挪几公里。",

    { h: "说到哪一步", id: "limits" },
    {
      list: [
        "<b>可以确定的。</b>粮食的平衡点往北走了约三度，两种算法和两篇论文方向一致；起点另有一份资料核对过。人口的平衡点同期略往南。北方产量 2005 年过半。",
        "<b>推断。</b>北移以面积为主，来自本研究的拆分；换用北方占比或只算三大主粮，面积仍排第一，比例在 48% 到 67% 之间。",
        "<b>不清楚的。</b>1988 年以后各省之间到底运了多少粮；虚拟水该取哪个数；南方少种的粮，有多少是因为收益，有多少是因为城市占地，有多少是因为人走了。",
        "<b>没有做的。</b>省内的位置没有细分。粮食在一个省里面怎样移动，这根扁担看不见，由此带来的偏差有多大也没有估计。",
      ],
    },
    "早年的数字也要打折扣。1949 年到 1970 年代的分省产量是后来补编的，加总与全国数有出入。它们足够说明“那三十年没有明显移动”，不够说明某一年偏了零点几度。",

    { h: "附录：怎么算的", id: "method" },
    "规则在计算重心之前写好，之后的改动逐条留了记录。下面是会影响结果的几条。",
    { h3: "区划" },
    "1966—1977 年，内蒙古东部划给了黑龙江、吉林和辽宁。国家数据网按当年的区划给数，直接用会看到一次假的移动。这几年四省区改用按现行区划整理的数。1978 年没有这样的数，照当年区划画出，不作首尾比较。",
    "重庆 1997 年设市以前，数字并在四川里；海南 1988 年建省以前，多数年份并在广东里。那些年份的代表点取两地加权的固定位置，权重是单列以后头五年的产量。",
    { h3: "修订" },
    "第三次全国农业普查以后，国家统计局修订了 2007—2017 年的产量。这里用的都是修订后的数。",
    "薯类折成粮食的比例，1963 年以前是四斤折一斤，1964 年起是五斤折一斤。把早年也改成五比一，试算的几年里平衡点最多南移 0.05 度，不影响结论，所以照原数使用。",
    { h3: "首尾" },
    "首尾都取三年平均：1949—1951、1979—1981、2024—2026 年。面积、结构和单产要用到分作物的数，而 2026 年的分作物数还没有公布到省，所以拆分的终点是 2023—2025 年，总位移是 2.89 度，不是 2.93 度。",
    { h3: "看到结果以后加做的" },
    "各省推动了多少度，是事后加算的：用一省占比的变化，乘以它的纬度与首尾平衡点中点之差。各省相加等于总位移。1980 年的人口平衡点也是事后加的，只用来说明两点当时挨得近。",
    { h3: "没有做成的" },
    "原计划用地市产量算出黑龙江、内蒙古、新疆的省内中心，再算一遍。能公开读到的地市数年份和口径都不齐，没有做。",

    { h: "附录：怎么核对的", id: "checks" },
    {
      list: [
        "<b>真的挑得平。</b>每一年各省对平衡点的力矩相加，都小于百万分之一；用四舍五入以后的数重算，平衡点差不到 0.01 度。",
        "<b>加总。</b>分省产量相加，再与公布的全国数比。1978 年以后，除 1982 年和 1987 年差 0.3% 和 0.5%，核对过的年份都一致；1963—1977 年，差别在 −4.0% 到 +1.5% 之间。",
        "<b>第二个来源。</b>用美国农业部 1992 年公报转录的分省产量重算[^25]，1979、1980、1981 年是 32.88、32.78、32.76 度，这里是 32.85、32.74、32.71 度。",
        "<b>错印。</b>《数据集》里有三处明显的印刷错误：海南 2006 年的粮食、辽宁 1981 年和湖南 1962 年的人口。都改过，并留了记录。",
      ],
    },

    { h: "附录：数据与出处", id: "sources" },
    `产量、面积和灌溉面积来自${a(U.nbs, "国家统计局国家数据网")}的分省年度数据，2018—2026 年用${a(U.bulletin, "粮食产量公告")}补齐和核对。1966—1977 年的四省区和 1990 年以前的人口，来自${a(U.iss, "《中国粮食数据集》")}（张馨元编，东京大学社会科学研究所，2016 年），它的底本是《全国各省、自治区、直辖市历史统计资料汇编（1949—1989）》。1979—1981 年 13 个省的粮食总面积，来自${a(U.usda, "美国农业部统计公报 844 号")}。`,
    "全部资料读到 2026 年 12 月 29 日为止。每份材料读了全文、段落还是摘要，写在下载页的 sources.csv 里。这里没有画行政区划图。",
  ],
  notes: [
    `${a(U.bulletin, "国家统计局关于 2026 年粮食产量数据的公告")}，2026 年 12 月 11 日；占比为本研究计算。`,
    `${a(U.guan, "关付新、吴云天，《中国粮食生产空间变迁及其动力机制》")}，《经济地理》2025 年第 45 卷第 11 期，读了有关段落。`,
    `${a(U.plos, "Ma 等，PLOS ONE，2024 年，e0303258")}，读了有关段落。`,
    `${a(U.census, "第七次全国人口普查主要数据")}，表 8，列有 1990、2000、2010、2020 年分省人口。`,
    `${a(U.yearbook, "《中国统计年鉴 2026》表 2-5")}，年末常住人口。`,
    `1980 年见${a(U.usda, "美国农业部统计公报 844 号")}表 40；2026 年见国家统计局同一份公告。`,
    `${a(U.ming, "《明史》卷七十九，食货三")}：“北粮七十五万五千六百石，南粮三百二十四万四千四百石。”`,
    `${a(U.shi, "胡铁球，《清代各地“仓斗”形成的机制》")}：一标准仓石粳糙米约合 155 市斤。折成吨是本研究算的。`,
    `${a(U.iss, "《中国粮食数据集》")}表 3-7，底本为《当代中国粮食工作史料》。粮食年度，贸易粮，计划数。有些省某些年份空缺，加总时没有计入，名单见下载的表。`,
    `${a(U.zhong, "钟钰，经济日报，2024 年 11 月 16 日")}。`,
    `${a(U.hu, "胡培松谈主产区利益补偿")}，农民日报，中国农业科学院网站转载。`,
    `${a(U.cheng, "程爱馨、王帅、钟钰，《农业现代化研究》2026 年第 47 卷第 5 期")}，读了有关段落。`,
    `${a(U.food, "Wang 等，Nature Food，2026 年，7(6)：565—576")}，只读到摘要；1980 年和 2020 年的数见摘要与浙江大学新闻稿。`,
    `${a(U.haihe, "光明日报，2025 年，水利部网站转载")}。`,
    `${a(U.cui, "崔虎群等，《水文地质工程地质》2023 年第 50 卷第 6 期")}。10 米和 5 米两项是 2021 年与 1980 年相比。`,
    `${a(U.zhang, "张梦南等，《地质通报》2023 年第 42 卷第 7 期")}，读了有关段落。`,
    `${a(U.ucl, "Wang 等，全国粮食贸易虚拟水流动的优化")}，其中转引 Jiang 等（2017）和 Ma 等（2006）；两篇原文没有读到。`,
    `${a(U.dalin, "Dalin 等，2014 年")}，作者存档稿，读了有关段落。`,
    `${a(U.li, "李博等，《水资源保护》2026 年第 42 卷第 2 期")}：1990—2022 年合计 16520 亿立方米，其中灌溉水 3915 亿。年均数是本研究除出来的。`,
    `${a(U.divert, "新华社，2026 年 12 月 14 日")}；年均数是本研究除出来的。`,
    `${a(U.black, "《东北黑土地保护规划纲要（2017—2030 年）》")}。`,
    `${a(U.returns, "村落调查研究数据库")}转引历年《全国农产品成本收益资料汇编》，没有核对原书。`,
    `${a(U.wei, "魏后凯、贾小玲，《中国粮食主产区萎缩态势及其福利损失》")}，2024 年，读了有关段落。`,
    `${a(U.law, "《中华人民共和国粮食安全保障法》")}第二十六条。13 个主产省区的划定，见魏后凯、贾小玲同一篇文章。`,
    `${a(U.usda, "美国农业部经济研究局，统计公报 844 号，1992 年")}，表 26。`,
  ],
};

/* ---- English ---- */
const en: Analysis = {
  title: "The granary moves north: 45 years, more than 300 kilometres",
  dek: "Hang every Chinese province’s grain on a carrying pole marked in latitude. In 1980 grain and people balanced at almost the same point. By 2025 the two points were nearly 400 kilometres apart.",
  date: "December 2026",
  minutes: 16,
  blocks: [
    { h: "The question", id: "why" },
    "Picture a very long carrying pole, the kind laid across one shoulder with a load at each end. It is marked in latitude, from Haikou at 20° to Harbin at 45°. Each province hangs a bag at the latitude of its capital, filled with the grain it harvested that year. Where must the shoulder go for the pole to stay level? That place is the country’s <b>balance point</b> for grain.",
    `In 1980 the shoulder went at ${f2(G("1980")[0])}° north. Swap the grain in the bags for people, and it had to move by only ${f2(D.gap["1980"][0])}°. Grain and people balanced in roughly the same place.`,
    `In 2025 grain balanced at ${f2(G("2025")[0])}° and people at ${f2(D.pop.pop_res["2025"][0])}°. The difference, ${f2(D.gap["2025"][0])}°, is about 395 km.`,
    "This report asks three things: how far north the grain has gone, which way people went, and what happened to water, soil and grain farmers while the two drew apart. The first two can be calculated. For the third there are only facts to set side by side; the pole does not explain them.",
    { eq: "\\varphi(t)=\\frac{\\sum_i w_i(t)\\,\\varphi_i}{\\sum_i w_i(t)}", n: "1" },
    "Here $\\varphi_i$ is the latitude of province $i$’s capital and $w_i(t)$ its output, or population, in year $t$. One degree of latitude is taken as 111 km.",
    {
      note: "“The north” means the provinces above the Qinling–Huai line, 15 of them: Beijing, Tianjin, Hebei, Shanxi, Inner Mongolia, Liaoning, Jilin, Heilongjiang, Shandong, Henan, Shaanxi, Gansu, Qinghai, Ningxia and Xinjiang. Jiangsu and Anhui straddle the line; they are counted in the south, with a second count that puts them in the north. The balance point is an average. That it falls in Henan does not mean the grain grows in Henan.",
      title: "Two conventions",
    },

    { h: "Thirty years of standing still, then more than 300 km", id: "balance" },
    { slot: "pole" },
    `Averaged over 1949–51, the balance point was at ${f2(cap["1949"][0])}°N. Over 1979–81 it was at ${f2(cap["1979"][0])}°N. In between it swung with the harvests, from about 32.3° to 33.1°, and ended almost where it began.`,
    `The next forty-five years were different. By 2001–03 it had reached ${f2(cap["2001"][0])}°, and by 2024–26, ${f2(cap["2024"][0])}°. Counted from 1979–81 that is <b>${f2(capShift)}° north, about ${capKm} km</b>. On the ground, it runs from near Queshan in southern Henan to near Xunxian in the north of the same province.`,
    "The pace was uneven. The quickest stretch was 2003 to 2013, 1.6° in ten years. In 2010 the point passed the latitude of Zhengzhou. After 2015 it slowed sharply: 0.28° in the eleven years to 2026.",
    pointTable(false),
    `Shares of output tell the same story. The north grew ${f1(G("1980")[3])}% of the grain in 1980, passed half for the first time in 2005, and stood at ${f1(G("2026")[3])}% in 2026[^1]. Put Jiangsu and Anhui in the north and the figures are ${f1(D.wide_north["1980"])}% and ${f1(D.wide_north["2026"])}%. Where the line is drawn changes the level but not the direction.`,
    `A capital is not always the middle of a province’s farmland. Most of the grain in Heilongjiang and Inner Mongolia grows north or east of the capital, so using capitals places it too far south. A second method was therefore fixed in advance, with each bag hung at the province’s geometric centre. It gives ${f2(cen["1979"][0])}° to ${f2(cen["2024"][0])}°, a shift of ${f2(cenShift)}° or about ${cenKm} km, 21 km more than the main method.`,
    "Others have done similar sums. Guan and Wu, also using capitals, put the centre near Zhumadian in 1978 and at Handan in 2022, somewhat north of the end point here; the reason for the difference was not found[^2]. Their “784 km in all” appears to add up each year’s wandering, which is not the same thing as the straight line used here. Ma and colleagues, for 2000–2020, found a range of 33.34° to 35.55°, close to Table 1[^3].",

    { h: "People did not follow the grain", id: "people" },
    { slot: "gap" },
    `Population goes on the same pole. The most consistent counts are the four censuses since 1990[^4]. Their balance point went from ${f2(D.pop.pop_census["1990"][0])}°N to ${f2(D.pop.pop_census["2020"][0])}°N, <b>0.43° south, about 48 km</b>, in thirty years (worked from unrounded figures). By geometric centres it is ${f2(Math.abs(D.pop_shift[1]))}°. Figures for residents show the drift continuing, to ${f2(D.pop.pop_res["2025"][0])}° in 2025[^5].`,
    "About three-quarters of it comes from Guangdong and Hainan. Between 1990 and 2020 Guangdong went from 5.6% of the population to 8.9%, while the three northeastern provinces together went from 8.8% to 7.0%. Some places pulled north, chiefly Xinjiang and Beijing, but with much less force.",
    "So the gap was opened mostly by grain. People moved a short way in the other direction.",
    `When the two points all but coincided in 1980, output per head did not yet differ so widely between provinces. Heilongjiang grew 456 kg a head that year, Guangdong 346 kg, and the country ${eq["1980-pop_iss"].per_head} kg; Jiangsu, Hunan and Zhejiang were all above that average. In 2025 Heilongjiang grew 2,733 kg a head, Guangdong 103, Zhejiang 99, and the country ${eq["2025-pop_res"].per_head}.`,
    {
      side: "There was no census in 1980, so that year uses the year-end totals in a published compilation, while 2025 uses residents. The two are counted differently, and the chart does not join them. The 1980 figure serves only to show how close the points were. Few people then lived away from where they were registered, so the conclusion does not hang on the choice.",
      title: "How people were counted",
    },

    { h: "The land changed places", id: "land" },
    `A province’s output can grow in three ways: more land under grain, a switch to heavier-yielding crops, or more from each hectare. Taking apart the ${f2(D.decomp.cap.total)}° between 1979–81 and 2023–25, <b>area accounts for ${parts[0][3]}, the mix of crops for ${parts[1][3]} and yield for ${parts[2][3]}</b>.`,
    { slot: "factors" },
    "The total sown to grain barely changed, from 117.3 to 119.2 million hectares. What changed was where it lay. The north went from 58.1 to 70.1 million hectares and the south from 59.2 to 49.1 million. Zhejiang fell from 3.38 to 1.04 million, Guangdong with Hainan from 5.33 to 2.51 million, and Heilongjiang rose from 7.33 to 14.75 million.",
    "Yield mattered too, but it rose on both sides, and part of the effect cancels. The north went from 2.25 to 6.05 tonnes a hectare, the south from 3.29 to 5.74. Forty-odd years ago the south was ahead by nearly half. Now the north is slightly ahead.",
    periodTable(false),
    "Period by period, the 1980s were half yield and half area; from the 1990s on, area led. In the fastest stretch, 2002–04 to 2013–15, it accounted for 88%.",
    { slot: "push" },
    `Which provinces did it? Heilongjiang alone moved the point ${f2(by.Heilongjiang)}°, more than a quarter of the total. Next came Guangdong with Hainan, ${f2(by.Guangdong)}°: they sit at the southern end, and as they grew lighter the balance point moved north. Then Jilin (${f2(by.Jilin)}°), Inner Mongolia (${f2(by.InnerMongolia)}°) and Xinjiang (${f2(by.Xinjiang)}°). In all, the north getting heavier accounts for ${f2(D.push.north)}° and the south getting lighter for ${f2(D.push.south)}°.`,
    `It is not only Heilongjiang’s doing. Take that province off the pole and the shift is still ${f2(D.push.without_heilongjiang)}°. Take off all three northeastern provinces and Inner Mongolia, and ${f2(D.push.without_northeast4)}° remains.`,
    {
      derive: "How the three were separated",
      steps: [
        "Write province $i$’s output as area times crop shares times yields: $$Q_i=A_i\\sum_c s_{ic}\\,y_{ic}$$ where $A_i$ is the area under grain, $s_{ic}$ the share of crop $c$ and $y_{ic}$ its yield. The crops are rice, wheat, maize and the rest.",
        "Change the three from old to new, one at a time, and note how far the balance point moves at each step. The answer depends on which goes first, so all six orders are worked through and averaged. This is a Shapley decomposition.",
        `Across the six orders, area ranges from ${f2(parts[0][1])}° to ${f2(parts[0][2])}°, crop mix from ${f2(parts[1][1])}° to ${f2(parts[1][2])}° and yield from ${f2(parts[2][1])}° to ${f2(parts[2][2])}°. Area always comes first. Taking apart the northern share instead gives area 48%, crop mix 21% and yield 31%.`,
      ],
    },
    {
      note: "The breakdown shows which term changed, not why. Low returns, work off the farm, land taken for cities and policy have all been offered as reasons for the south’s shrinking grain area. They moved together over the same years, and these data cannot separate them.",
      title: "A breakdown is not a cause",
    },

    { h: "Rice and maize went north; wheat did not", id: "crops" },
    { slot: "crops" },
    `Each staple has a balance point of its own. Between 1979–81 and 2023–25 rice went farthest, from ${f2(D.crops.rice[0])}° to ${f2(D.crops.rice[2])}°. Maize went from ${f2(D.crops.corn[0])}° to ${f2(D.crops.corn[2])}°. Wheat went from ${f2(D.crops.wheat[0])}° to ${f2(D.crops.wheat[2])}°, which is to say nowhere.`,
    `<b>Rice</b> changed at both ends. In the north, Heilongjiang’s paddies grew from 0.21 million hectares in 1980 to 3.35 million in 2025, and its crop from 0.8 to 25.1 million tonnes. In the south, fewer fields are planted twice a year: early rice shrank from 11.11 million hectares in 1980 to 4.74 million in 2026[^6]. The north’s share of the rice crop rose from ${f1(D.crop_north.rice["1980"])}% to ${f1(D.crop_north.rice["2025"])}%.`,
    `<b>Maize</b> added the most weight, going from 62.6 to 301.2 million tonnes, ${f1(D.crop_north.corn["2025"])}% of it now from the north. The northern maize area grew from 14.6 to 35.9 million hectares, more than the north’s rice and wheat put together.`,
    "<b>Wheat</b> drew inward rather than north. Hebei, Shandong, Henan, Anhui and Jiangsu went from 53% of the crop in 1980 to 80% in 2025, while the north’s wheat area actually fell, from 19.6 to 16.0 million hectares.",

    { h: "From tribute barges to “northern grain, southern tables”", id: "flow" },
    "Grain has long been hauled between south and north, but in the opposite direction. The <i>History of the Ming</i> records that in 1472 the tribute grain sent to the capital was fixed at four million <i>shi</i> a year, more than four-fifths of it from the south[^7]. A <i>shi</i> of husked japonica rice weighed roughly 77.5 kg in today’s units[^8], so four million come to <b>about 310,000 tonnes</b> of brown rice. The weight depends on what was in the measure and which measure it was; at 60 kg to the <i>shi</i> the total would be only 240,000.",
    { slot: "transfers" },
    `For most of the People’s Republic’s first three decades, planned state transfers still ran out of the south. Adding up the provincial figures in the China Grain Data Assembly[^9], the 16 southern provinces were net senders every year from 1953 to 1977: ${mt(T["1957"][0])} million tonnes in 1957, ${mt(T["1959"][0])} million in 1959. In 1978 they took in ${mt(T["1978"][0])} million net, and they went on taking grain in every year to 1988, when the figure was ${mt(T["1988"][0])} million.`,
    `1978 looks like a turning point, but it does not mark the north beginning to feed the south. In 1980 the south took in ${mt(T["1980"][0])} million tonnes net and the north ${mt(T["1980"][1])} million. Both were short, and the difference can only have come from imports or stocks. The north did not out-produce the south until 2005.`,
    "No public figures for transfers between provinces were found after 1988. The “net outflows” in newspapers and papers are mostly output less estimated consumption, and since each author counts differently, so do the lists:",
    {
      list: [
        "Zhong Yu counts all provinces: 16 with a net outflow in 2003, 50.3 million tonnes in all, and seven in 2023, with 128.6 million, or 18.5% of output[^10]. The seven are Heilongjiang, Jilin, Liaoning, Inner Mongolia, Anhui, Henan and Xinjiang.",
        "Hu Peisong counts only those of the 13 designated main producers that send out more than 5% of their grain: ten in 2003, five in 2023[^11].",
        "Cheng Aixin and colleagues count main producers with any net outflow: ten in 2004, five in 2024[^12].",
      ],
    },
    "All three point the same way: fewer provinces have grain to give. Zhong and Cheng also give totals, and in both the total has grown.",
    `This study did a simpler sum. If everyone in the country had the same amount of grain, which provinces would have some over, and which too little? In 1980, ${f1(eq["1980-pop_iss"].moved_share)}% of output would have had to change province; in 2025, ${f1(eq["2025-pop_res"].moved_share)}%. The north would have been ${mt(eq["2025-pop_res"].north)} million tonnes over in 2025, Heilongjiang alone 66.7 million. Guangdong would have been 52.3 million short and Zhejiang 27.5 million. In 1980 Zhejiang had 1.9 million to spare.`,
    {
      contrast: {
        left: { tag: "A surplus on paper", head: "181 million tonnes, 2025", body: "Output less population times the national average. It ignores feed, processing, stocks and trade, and assumes everyone eats alike. The question it answers: how far apart are grain and people?" },
        right: { tag: "Estimated trade", head: "128 million tonnes, 2020", body: "An estimate by Wang and colleagues in Nature Food, up from 22.1 million in 1980[^13]. Only the abstract and a university news item could be read. The question it answers: how much grain really changed province?" },
      },
    },

    { h: "Three accounts", id: "bill" },
    "While grain gathered in the north, water, soil and farmers were changing too. What follows is only what could be found on record. It happened over the same years as the move north, which does not make the move its cause.",
    { h3: "Water" },
    `Between 1980 and 2025 irrigated land in the north grew from ${f1(D.irr["1980"][0] / 1000)} to ${f1(D.irr["2025"][0] / 1000)} million hectares; in the three northeastern provinces and Inner Mongolia it went from 3.3 to 15.1 million. Inner Mongolia’s figure jumps between 2020 and 2025, perhaps because the way of counting changed, so the increase is best read as approximate.`,
    "North China is the region most often discussed, and it is recovering. The water ministry’s figures are that between 2018 and 2022, in the treated parts of Beijing, Tianjin and Hebei, shallow groundwater rose 2.25 m on average and deep groundwater 6.72 m, with about 4 km³ less pumped a year. Its officials add that these were wet years, and that transferred water was plentiful[^14].",
    "The Sanjiang Plain in the far northeast is going the other way. In the Jiansanjiang reclamation area, groundwater fell 10.30 m on average between 1997 and 2021. The fall is slowing, from 0.59 m a year to 0.41 and then 0.32. It exceeds 10 m over 3,669 km², while across more than three-quarters of the plain it is under 5 m[^15]. In 2021 river water brought in by canal replaced about 0.2 km³ of groundwater, against recent over-pumping of about 0.5 km³ a year. A model suggests the centre of the depression will not settle until around 2040[^16].",
    "When grain is shipped, the water used to grow it can be said to go along. This is called <b>virtual water</b>, and the estimates are far apart:",
    waterTable(false),
    "The two north-to-south figures are quoted from a single paper[^17], and the one for food comes from Dalin and colleagues[^18]. In the northeastern figure more than three-quarters is rain; irrigation comes to about 11.9 km³ a year[^19]. For scale, the eastern and middle routes of the South–North Water Transfer delivered 92.9 km³ in their first twelve years, about 7.7 a year[^20]. One is a calculation and the other ran down a canal, so they cannot be set off against each other.",
    { h3: "Soil" },
    "The government’s plan for protecting black soil says that over some sixty years the organic matter in the northeast’s plough layer fell by a third, and by half in places[^21]. The better-known line, that the black soil has thinned by forty centimetres, is not in the plan and is not used here.",
    { h3: "The people who farm" },
    "Net profit on rice, wheat and maize averaged 251 yuan a <i>mu</i> (a fifteenth of a hectare) in 2011, 20 in 2015, a loss of 31 in 2019, a profit of 117 in 2021 and a loss of 76 in 2024[^22]. Costs here include a price for the family’s own labour and land, so a loss on paper does not mean the household has no cash. Over the same period labour fell from 6.79 to 3.86 days a <i>mu</i>.",
    "Local budgets drew apart as well. In 2021 government revenue was 6,341 yuan a head in the main producing provinces and 16,398 in the main consuming ones. The gap was 1,287 yuan in 2001 and 10,056 twenty years later[^23]. The places that grow the most grain have less to spend.",
    "The 13 main producing provinces were named in a finance ministry document of December 2003. The Food Security Law, in force since 1 June 2024, tells the main consuming areas to “stabilise and raise” their self-sufficiency in grain[^24]. Zhong Yu puts that self-sufficiency below 20% in 2023. Whether the law can bring the balance point to rest cannot be told yet: since 2024 it has gone on creeping north by a few kilometres a year.",

    { h: "How far this goes", id: "limits" },
    {
      list: [
        "<b>Established.</b> Grain’s balance point moved about three degrees north. Two methods and two published papers agree on the direction, and a second source confirms the starting point. Population’s moved slightly south. The north passed half of output in 2005.",
        "<b>Inferred.</b> That the shift is mainly a matter of area rests on this study’s own breakdown. Using the northern share, or the three staples alone, area still comes first, at between 48% and 67%.",
        "<b>Unclear.</b> How much grain has really moved between provinces since 1988; which figure for virtual water to use; and how much of the south’s lost grain is due to low returns, how much to building, and how much to people leaving.",
        "<b>Not done.</b> Nothing was resolved within provinces. How grain has moved inside each one is invisible to this pole, and the error that brings was not estimated.",
      ],
    },
    "The early figures need a discount as well. Provincial output from 1949 to the 1970s was compiled afterwards, and does not add up exactly to the national total. It is good enough to say that nothing much moved in those thirty years. It is not good enough to say that one year was off by a few tenths of a degree.",

    { h: "Appendix: how it was calculated", id: "method" },
    "The rule was written before any balance point was worked out, and later changes were logged one by one. These are the ones that matter to the results.",
    { h3: "Borders" },
    "In 1966–1977 eastern Inner Mongolia was attached to Heilongjiang, Jilin and Liaoning. The official database follows the borders of the day, and used as it stands it would show a move that never happened. For those years the four units use figures compiled on present-day borders. No such figures exist for 1978, which is drawn on the borders of the day and never used as an end point.",
    "Before Chongqing became a municipality in 1997 its figures sit inside Sichuan’s, and before 1988 most of Hainan’s sit inside Guangdong’s. For those years the pair is placed at a fixed point, weighted by output in the first five years after they were reported apart.",
    { h3: "Revisions" },
    "After the third agricultural census, the statistics bureau revised output for 2007–2017. The revised figures are used throughout.",
    "Tubers were converted to grain at four to one up to 1963 and at five to one from 1964. Putting the early years on five to one moves the balance point south by 0.05° at most in the years tried, which changes nothing, so the figures are used as published.",
    { h3: "End points" },
    "Each end is a three-year mean: 1949–51, 1979–81 and 2024–26. The breakdown needs figures by crop, and for 2026 these have not yet been published by province, so it ends at 2023–25. That is why its total is 2.89° and not 2.93°.",
    { h3: "Added after seeing the results" },
    "How far each province moved the balance point was worked out afterwards: the change in its share, times the distance between its latitude and the midpoint of the two balance points. The provinces add up to the whole shift. The 1980 population point was also added later, and only shows how close the two points then were.",
    { h3: "Planned but not done" },
    "The plan included a third method, placing Heilongjiang, Inner Mongolia and Xinjiang at centres worked out from prefecture-level output. The prefecture figures that can be read openly do not match in years or definitions, and it was dropped.",

    { h: "Appendix: how it was checked", id: "checks" },
    {
      list: [
        "<b>The pole does balance.</b> In every year the provinces’ moments about the balance point add up to less than one millionth. Reworked from rounded figures, the point moves by less than 0.01°.",
        "<b>Sums.</b> The provinces were added up and compared with published national output. From 1978 on they agree in every year checked but 1982 and 1987, which are off by 0.3% and 0.5%. In 1963–1977 they are between 4.0% below and 1.5% above it.",
        "<b>A second source.</b> Provincial output transcribed in a US Department of Agriculture bulletin of 1992[^25] gives 32.88°, 32.78° and 32.76° for 1979, 1980 and 1981, against 32.85°, 32.74° and 32.71° here.",
        "<b>Misprints.</b> The China Grain Data Assembly has three plain misprints: Hainan’s grain in 2006, and the populations of Liaoning in 1981 and Hunan in 1962. All three were corrected and logged.",
      ],
    },

    { h: "Appendix: data and sources", id: "sources" },
    `Output, area and irrigated land come from the ${a(U.nbs, "National Bureau of Statistics’ provincial database")}, completed and checked for 2018–2026 with its ${a(U.bulletin, "yearly announcements of grain output")}. The four units in 1966–1977, and population before 1990, come from the ${a(U.iss, "China Grain Data Assembly")} (ed. Xin Yuan Zhang, Institute of Social Science, University of Tokyo, 2016), which draws on the official compilation of provincial statistics for 1949–1989. Total grain area for 13 provinces in 1979–1981 comes from ${a(U.usda, "USDA Statistical Bulletin 844")}.`,
    "Everything was read by 29 December 2026. Whether a source was read in full, in part or as an abstract is noted in sources.csv on the download page. No administrative map is drawn here.",
  ],
  notes: [
    `${a(U.bulletin, "National Bureau of Statistics, announcement of 2026 grain output")}, 11 December 2026 (in Chinese); the shares are this study’s.`,
    `${a(U.guan, "Guan Fuxin and Wu Yuntian, on the changing geography of China’s grain production")}, <i>Economic Geography</i> (China) 45(11), 2025; relevant passages read.`,
    `${a(U.plos, "Ma and others, PLOS ONE, 2024, e0303258")}; relevant passages read.`,
    `${a(U.census, "Major figures of the 2020 census")}, Table 8, with provincial populations for 1990, 2000, 2010 and 2020 (in Chinese).`,
    `${a(U.yearbook, "China Statistical Yearbook 2026, Table 2-5")}, residents at year-end.`,
    `For 1980, ${a(U.usda, "USDA Statistical Bulletin 844")}, Table 40; for 2026, the bureau’s announcement cited above.`,
    `${a(U.ming, "History of the Ming, chapter 79")}: 755,600 <i>shi</i> from the north and 3,244,400 from the south (in Chinese).`,
    `${a(U.shi, "Hu Tieqiu, on granary measures in the Qing")}: one standard <i>shi</i> of husked japonica is about 155 modern <i>jin</i> of 500 g. The conversion to tonnes is this study’s.`,
    `${a(U.iss, "China Grain Data Assembly")}, Table 3-7, drawn from a compilation on China’s grain administration. Grain years, trade grain, planned quantities. Some provinces are blank in some years and are left out of the sums; the downloadable table lists them.`,
    `${a(U.zhong, "Zhong Yu, Economic Daily, 16 November 2024")} (in Chinese).`,
    `${a(U.hu, "Hu Peisong on compensating the main producing areas")}, Farmers’ Daily, on the site of the Chinese Academy of Agricultural Sciences.`,
    `${a(U.cheng, "Cheng, Wang and Zhong, Research of Agricultural Modernization 47(5), 2026")}; relevant passages read.`,
    `${a(U.food, "Wang and others, Nature Food 7(6), 565–576, 2026")}, from the abstract only; the figures for 1980 and 2020 are from the abstract and a Zhejiang University news item.`,
    `${a(U.haihe, "Guangming Daily, 2025, on the water ministry’s site")} (in Chinese).`,
    `${a(U.cui, "Cui Huqun and others, Hydrogeology & Engineering Geology 50(6), 2023")}. The 10 m and 5 m areas compare 2021 with 1980.`,
    `${a(U.zhang, "Zhang Mengnan and others, Geological Bulletin of China 42(7), 2023")}; relevant passages read.`,
    `${a(U.ucl, "Wang and others, Optimization of virtual water flow via grain trade within China")}, citing Jiang et al. (2017) and Ma et al. (2006), neither of which was read.`,
    `${a(U.dalin, "Dalin and others, 2014")}, the authors’ archived version; relevant passages read.`,
    `${a(U.li, "Li Bo and others, Water Resources Protection 42(2), 2026")}: 1,652 km³ over 1990–2022, of which 391.5 was irrigation water. The yearly averages are this study’s division.`,
    `${a(U.divert, "Xinhua, 14 December 2026")}; the yearly average is this study’s division.`,
    `${a(U.black, "Outline plan for protecting the northeast’s black soil, 2017–2030")} (in Chinese).`,
    `${a(U.returns, "A village-survey database’s chart")} of the yearly national survey of farm costs and returns; the original volumes were not checked.`,
    `${a(U.wei, "Wei Houkai and Jia Xiaoling, on the shrinking of the main producing areas")}, 2024; relevant passages read.`,
    `${a(U.law, "Food Security Law of the People’s Republic of China")}, article 26 (in Chinese). On the naming of the 13 producers, see Wei and Jia, cited above.`,
    `${a(U.usda, "USDA Economic Research Service, Statistical Bulletin 844, 1992")}, Table 26.`,
  ],
};

export const grainMovesNorth: Record<Lang, Analysis> = { zh, en };

export const grainMovesNorthLayout: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    leadSub: `用 ${num(D.province_years)} 条分省产量和四次人口普查，每年称一次，看粮食和人各在哪个纬度上平衡，再查水、土和种粮的人在同一段时间里怎样了。`,
    stats: [
      { num: `${capKm} 公里`, lbl: "粮食平衡点北移", sub: `1979—81 到 2024—26；换几何中心为 ${cenKm} 公里` },
      { num: "48 公里", lbl: "人口平衡点南移", sub: "1990 到 2020 年，四次普查" },
      { num: parts[0][3], lbl: "北移来自种粮面积", sub: `作物结构 ${parts[1][3]}，单产 ${parts[2][3]}` },
      { num: `${f1(G("2026")[3])}%`, lbl: "2026 年北方产量占比", sub: `1980 年 ${f1(G("1980")[3])}%，2005 年过半` },
    ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: "口径",
    setupTitle: "称之前定下的规矩",
    setup: [
      "规则先写，重心后算。每个省放在省会的纬度上，另用几何中心再算一遍，两种结果都报告。首尾用三年平均，口径不同的人口数不连成线。",
      "分省余缺是按人均算出来的，不是调运量。水、土和收益的数字只与北移并列，不写成它的结果。",
    ],
    findings: [
      { id: "balance", kicker: "平衡点", h: "平衡点停了三十年，又走了三百多公里" },
      { id: "people", kicker: "人口", h: "人没有跟着粮食走" },
      { id: "land", kicker: "面积、结构、单产", h: "种粮的地换了位置" },
      { id: "crops", kicker: "三种主粮", h: "水稻和玉米往北，小麦没有动" },
      { id: "flow", kicker: "调运", h: "从漕船到“北粮南运”" },
      { id: "bill", kicker: "水、土、人", h: "三本账" },
    ],
    after: ["limits"],
    afterMeta: { limits: { kicker: "边界", h: "说到哪一步" } },
    appendix: ["method", "checks", "sources"],
    authors: ["选题、规则、判断与写作：Dongxu Lee。资料查找、计算脚本和初稿借助了 AI 助手，文中的判断由作者负责。"],
  },
  en: {
    intro: "why",
    leadSub: `With ${num(D.province_years)} yearly figures for provincial output and four censuses, this report finds the latitude at which grain and people balance, then looks at what happened to water, soil and farmers over the same years.`,
    stats: [
      { num: `${capKm} km`, lbl: "Grain’s balance point, north", sub: `1979–81 to 2024–26; ${cenKm} km by geometric centres` },
      { num: "48 km", lbl: "Population’s, south", sub: "1990 to 2020, four censuses" },
      { num: parts[0][3], lbl: "Of the shift is area", sub: `Crop mix ${parts[1][3]}, yield ${parts[2][3]}` },
      { num: `${f1(G("2026")[3])}%`, lbl: "Northern share, 2026", sub: `${f1(G("1980")[3])}% in 1980; over half since 2005` },
    ],
    patterns: [],
    setupPlacement: "back",
    setupKicker: "Ground rules",
    setupTitle: "What was settled before weighing",
    setup: [
      "The rule came first and the balance points second. Each province sits at the latitude of its capital; a second run uses geometric centres, and both results are given. Ends are three-year means, and population figures counted differently are never joined in one line.",
      "Provincial surpluses are worked out per head and are not shipments. Figures on water, soil and returns are set beside the move north, not presented as its result.",
    ],
    findings: [
      { id: "balance", kicker: "The balance point", h: "Thirty years of standing still, then more than 300 km" },
      { id: "people", kicker: "Population", h: "People did not follow the grain" },
      { id: "land", kicker: "Area, crops, yield", h: "The land changed places" },
      { id: "crops", kicker: "Three staples", h: "Rice and maize went north; wheat did not" },
      { id: "flow", kicker: "Transfers", h: "From tribute barges to “northern grain, southern tables”" },
      { id: "bill", kicker: "Water, soil, farmers", h: "Three accounts" },
    ],
    after: ["limits"],
    afterMeta: { limits: { kicker: "Limits", h: "How far this goes" } },
    appendix: ["method", "checks", "sources"],
    authors: ["Topic, rules, judgements and writing: Dongxu Lee. An AI assistant helped find sources, write the calculation scripts and draft the text; the judgements are the author’s own."],
  },
};
