/**
 * The spinach study's report: an archival-detective essay tracing where the story of the misplaced
 * decimal point came from, how it hardened and mutated across ten tellings, and what the nineteenth-
 * century lab tables actually say. Every statement about a source is this study's own reading unless
 * explicitly marked as seen only through quotation; the unit conversions are worked out in the appendix.
 */
import type { Lang } from "../../i18n/ui";
import type { Analysis } from "./types";
import type { AnalysisLayout } from "./layout";

const a = (href: string, text: string) => `<a href="${href}" rel="noopener">${text}</a>`;
const U = {
  usda: "https://fdc.nal.usda.gov/food-details/168462/nutrients",
  spectator: "http://archive.spectator.co.uk/article/9th-july-1977/18/iron-in-spinach",
  bmj: "https://doi.org/10.1136/bmj.283.6307.1671",
  follies: "https://archive.org/details/skrabanek-mccormick-follies-and-fallacies-in-medicine-1998",
  larsson: "https://doi.org/10.1111/j.1365-2796.1995.tb01222.x",
  excerpt: "https://delanceyplace.com/view-archives.php?p=2225",
  wired: "https://www.wired.com/2012/09/opinion-errors-knowledge-crowdfixing/",
  mail: "https://www.dailymail.co.uk/sciencetech/article-2354580/Popeyes-legendary-love-spinach-actually-misplaced-decimal-point.html",
  qnck: "http://qnck.cyol.com/html/2013-07/17/nw.D110000qnck_20130717_2-35.htm",
  ithome: "https://www.ithome.com/0/695/694.htm",
  tongnan: "https://www.cqtn.com/web/article/1521194826899419136/web/content_1521194826899419136.htm",
  mm: "https://doi.org/10.17875/gup2018-1125",
  wolff: "https://archive.org/details/aschenanalysenv00wolfgoog",
  bunge: "https://archive.org/details/sim_biological-chemistry_1892_16",
  sherman: "https://archive.org/details/ironinfooditsfun185sher",
  tibbles: "https://archive.org/details/b21536016",
  haensel: "https://archive.org/details/sim_biochemische-zeitschrift-beitraege-zur-chemischen_1909_16",
  sutton: "https://dl.icdst.org/pdfs/files/21c8747708fd28275703e0bba98be7f9.pdf",
  blog: "http://mutated-unmuated.blogspot.co.uk/2010/12/spinach-i-was-right-for-wrong-reason.html",
  rekdal: "https://doi.org/10.1177/0306312714535679",
  dagg: "https://historiesofecology.blogspot.com/search/label/spinach-iron",
};
export const SOURCE_LINKS = U;

const zh: Analysis = {
  title: "没人找到的小数点：菠菜含铁的故事怎样抄成事实",
  dek: "一位德国化学家点错了小数点，菠菜的铁多算了十倍，于是有了大力水手。这个故事有名有姓，有年份，有数字。沿着出处一份份往回走，走到头，那个小数点并不在那里。",
  date: "2026 年 12 月",
  minutes: 12,
  blocks: [
    { h: "一个用来教人核对出处的故事", id: "why" },
    "“菠菜补铁的说法，来自一个点错的小数点。”这几乎是科普写作里最顺手的一则反面教材——拿来教人不要轻信传闻，务必查证原始出处。",
    "可它自己的出处在哪里？",
    "我们挑出十种讲法，从 1972 年伦敦的一场教授就职演讲，一直追到 2026 年一家地方新闻网站的微科普短文，逐份对照它说了什么、引了谁、比前一份多了哪句又丢了哪句；然后再翻回 1846 年以来的植物灰分化验表，顺着行号去找那颗据说点错了位置的小数点。",
    "这并不是替菠菜翻案——鲜菠菜每 100 克含铁约 2.7 毫克，跟别的绿叶菜差不多[^1]。真正值得看清的是：一个谁也指不出在哪一页的失误，怎样在半个世纪里抄成了一条人尽皆知的常识。",

    { h: "九年里，“很可能”硬成了“已经证明”", id: "hedge" },
    "1972 年，营养学家本德在伦敦的就职演讲里提起这件事，措辞其实相当克制：菠菜的名声“很可能”出自一个点错的小数点。他老老实实交代了四条线索——替他追查此事的荷兰教授 den Hartog、Wolff 的分析、1920 年的一本手册，以及 Schupan 在 1937 年的重测[^2]。",
    "仅仅五年后，他给《旁观者》周刊写信重提旧事，“很可能”悄悄换成了“似乎”，替他追查的 den Hartog 教授也从信里消失了[^3]。",
    "真正把语气彻底焊死的是 1981 年。血液学家哈姆林在《英国医学杂志》写了一篇谈学术造假的文章，笔锋一转，称德国化学家在 1930 年代“已经证明”前人点错了小数点[^4]。人名没有，文献没有；文末列了整整十三条参考文献，没有一条讲菠菜。",
    { slot: "hedges" },
    "第二年，本德自己合著的教科书也改了口风，径直写下这一说法“可以追溯到”1870 年的一处誊写错误[^5]。究竟是他找到了新材料，还是被前一年的医学顶刊文章带硬了语气，现有档案给不出答案。",
    "语气一旦变硬，年代就开始乱飞。在哈姆林笔下，错误出在 1890 年代，被揭穿是在 1930 年代。1989 年，《医学中的愚行与谬误》转引了他，顺手把犯错的人搬进了 1930 年代，把查证的功劳记在哈姆林名下——讽刺的是，这一段就紧挨在“同一句话说三遍就成真”的谬误标题下面[^6]。到了 1995 年，《内科学杂志》一篇题为《引用不当怎样散布假数据》的论文，照单全收地又抄了一遍同样的错[^7]。",

    { h: "丢的是来历，添的是细节", id: "detail" },
    "故事传到四十年后，出现了一个极耐人寻味的倒挂：越靠近亲眼所见的细节，出现得越晚。",
    { slot: "threads" },
    "化学家名字的演变几乎可以逐字还原。Emil Wolff 确有其人，1871 年编过一本植物灰分分析汇编；本德写作 E. von Wolff；2006 年 BBC 网站的一篇短文漏打了一个 f，变成 Wolf[^8]；2012 年的畅销书干脆把缩写 E. 补全成了一个并不存在的名字 Erich[^9]；次年夏天，中文报纸照着英国报纸，稳稳当当译作了“埃里希·冯·沃尔夫”[^10]。",
    {
      contrast: {
        left: {
          tag: "1972 · 伦敦就职演讲",
          head: "四条来历，一句“很可能”",
          body: "点出 den Hartog、Wolff、1920 年手册与 1937 年重测四条线索；没有大力水手，没有笔记本，也没有 3.5 与 35 这对数字，全程留有余地。",
        },
        right: {
          tag: "2012 · 《事实的半衰期》节选",
          head: "零条来历，满纸现场感",
          body: "公开节选里一条原始出处也没剩下，却凭空多出名字 Erich、随身笔记本、大力水手，以及 3.5 毫克错写成 35 毫克的精准细节。",
        },
      },
    },
    "更荒诞的还在后面。2012 年那本书就叫《事实的半衰期》，专讲知识如何过时。书刚付印，作者阿贝斯曼便得知这个例子本身是错的，当年九月就在《连线》杂志公开认错[^11]。可第二年夏天，书里印着“埃里希·冯·沃尔夫”的那一页，照样漂洋过海登上了英国和中国的报纸。",
    "2023 年，一篇被多家网站转载的中文网文甚至替故事配上了“权威文献”，煞有介事地写作 1981 年《英国医学杂志》的《菠菜富含铁的神话是如何成为都市学术传说的》[^12]。那个标题确有其文，只不过它发表在 2019 年，而且作者花了整整 <b>82 页</b>论证的恰恰是“小数点故事站不住脚”[^13]。再到 2026 年，地方新闻网站重述一遍时，“可能”和出处都已洗得干干净净[^14]。",

    { h: "算术对不上：不是十倍，是 7.3 倍和 16.4 倍", id: "number" },
    "翻开 Wolff 1871 年的原书就会发现，那只是一部数据汇编，里面的化验并非他自己做的。第 101 页上菠菜一共两行：一行是扎尔米勒 1846 年的测定，一行是理查森 1848 年的测定[^15]。把灰分里的氧化铁换算成铁，每 100 克干菠菜分别是 <b>239 毫克</b>和 <b>537 毫克</b>。1892 年，邦格重新化验只测得 <b>32.7 毫克</b>，并在论文里当场点明，汇编里的数字高出了 16 倍[^16]。",
    "所以十九世纪确实出过错，而且 1892 年就有人揪出来了。只是它怎么算都不像小数点点错了一位——点错一位差的是整整 10 倍，这两行却是邦格数值的 <b>7.3 倍</b>和 <b>16.4 倍</b>。各自挪回一位，得 23.9 和 53.7，都不是 32.7。它们究竟为什么偏高，现有材料还说不准。",
    { slot: "ruler" },
    "倒是流传最广的 3.5 和 35 这一对，两个数都实打实被人测到过。1960 年一篇德文文章指出，鲜菠菜每公斤含铁 30—40 毫克，并不是许多手册印的 300—400 毫克[^17]；更早之前，美国农业部 1907 年的一张化验表里，同一份菠菜样品，鲜重测得 <b>3.8 毫克</b>，烘干去水后测得 <b>37 毫克</b>，正好相差 <b>9.7 倍</b>[^18]。",
    "菠菜九成是水。拿掉水，数字自然大约乘十，根本用不着谁手滑点错小数点。",
    "这当然只是最省事的解释，还算不上抓了现行——没有证据能指认哪位抄表员真的看混了鲜重与干重两栏。但看混实在太容易了：1912 年的一本食物手册就把鲜重 <b>0.0045</b> 和干重 <b>0.045</b> 并排印在一起，扫一眼过去，可不正是差了十倍[^19]。",
    { note: "亨泽尔 1909 年测得干菠菜 311 毫克，是邦格的 9.5 倍，最接近“十倍”，萨顿也曾猜想故事源于此处。但他的鲜重同样偏高（25.4 毫克），两栏彼此对得上，并不像单独点错了一位小数点[^20]。", title: "唯一接近十倍的一组化验" },

    { h: "来纠正它的人，自己也抄错过", id: "repair" },
    "追查到最后，连“辟谣”本身也排成了一条互相修补的链。",
    "2010 年三月，犯罪学者萨顿搜不到早期证据，断定小数点是哈姆林在 1981 年凭空编出来的[^21]。同一年，有读者翻出了本德 1977 年写给《旁观者》的信，萨顿的结论只好立刻改写；哈姆林本人也在博客上坦承失察，回忆自己大概是从《读者文摘》上看来的[^22]。2014 年，雷克达尔顺藤摸瓜理清了学术圈层层转引的脉络，确认没有迹象表明那个小数点真的点错过[^23]。直到 2019 年，德文文献又把“高了十倍”的说法一路推早回了 1960 年。",
    { slot: "slips" },
    "历史档案里，真点错过小数点或写错单位的倒不是没有：1898 年，巴尔的摩一份德文报纸把菠菜含铁的毫克印成了克，差了一千倍；1939 年，《科学》杂志一张表格把利马豆的数值点错了一位，次年刊登了更正[^24]。",
    "只是这两处，都不是故事里传颂的那一个。",

    { h: "读到这种故事时，三件顺手能做的事", id: "use" },
    {
      list: [
        "<b>先看语气在哪一份变硬。</b>从“很可能”变成“已经证明”，如果中间没有添过一条新证据，后一份就不比前一份更可信。",
        "<b>别把细节当证据。</b>人名、笔记本和精确到小数点后一位的数字很像目击记录；真正该问的是，它们第一次出现在哪一年。",
        "<b>引到自己亲眼读过的那一份。</b>没见到原件，就老老实实写明是从谁那里转述的——这条链上几乎每一次翻车，都出在省掉了这一步。",
      ],
    },
    {
      quote: "一个谁也指不出在哪一页的错误，往往比真正的化验数据活得更久。",
      by: "本研究笔记 · 菠菜含铁传播链核查",
    },

    { h: "哪些话不能说过头", id: "limits" },
    "没有找到，并不等于历史上一定没发生过。本研究能稳妥说出的只有一句：在查到的全部公开材料里，没有一份指得出那个小数点究竟点错在哪本书、哪一页、哪个数上。",
    "有几份关键文献我们也没能拿到原件：本德 1972 年的讲稿、拉松 1995 年的论文全文、1960 年的德文刊物，以及 1920 年那本营养手册，都只见到了后人的转引。对于 1920 年手册里究竟列了多少铁，两位现代研究者的说法甚至互相矛盾，本研究不作裁断。此外，den Hartog 教授当年究竟说过什么，至今没有留下任何书面记录；有研究者猜测本德把菠菜和 1939 年利马豆的那次更正记混了，那也同样只是猜测。",
    "入选的十种讲法是挑选出来的样本，而非穷举：标准是能读到具体文本、且相较前一份出现了清晰变异；其中三篇中文材料靠公开检索得来，不能代表中文世界最早的源头。另需提醒一句：菠菜的实际含铁量随品种、土壤与水分波动，人体能吸收多少更是另一回事，本文不提供任何营养建议。",

    { h: "逐份出处", id: "ledger" },
    "下面列出全部十种讲法的核对记录，每一份都标明核对到哪一步。没有读到原件的，写明是从谁那里看到的。所有网址都在 2026 年 12 月 22 日读取。",

    { h: "数字怎样折算", id: "units" },
    "旧文献有的记氧化铁，有的记单质铁；有的按灰分算，有的按干物质或鲜重算。这里一律折成每 100 克所含的铁。氧化铁里铁占 69.943%。以 Wolff 表里理查森那一行为例，纯灰分占干物质 16.70%，灰分里氧化铁占 4.60%：",
    { eq: "16.70\\% \\times 4.60\\% \\times 0.69943 = 0.537\\%" },
    "也就是每 100 克干菠菜 537 毫克。扎尔米勒那一行同样算法：16.27% × 2.10% × 0.69943，得 239 毫克。",
    {
      table: {
        head: ["来源", "鲜菠菜", "干菠菜", "干重为邦格的"],
        rows: [
          ["扎尔米勒 1846", "—", "239", "7.3 倍"],
          ["理查森 1848", "—", "537", "16.4 倍"],
          ["布森戈 1872", "4.5", "39.1", "1.2 倍"],
          ["邦格 1892", "4.36", "32.7", "1"],
          ["谢尔曼 1907", "3.8", "37", "1.1 倍"],
          ["亨泽尔 1909", "25.4", "311", "9.5 倍"],
          ["美国农业部，现行", "2.71", "31.5", "1.0 倍"],
        ],
        num: [1, 2, 3],
        caption: "每 100 克含铁，毫克。布森戈的干重是邦格替他算的；亨泽尔的样品是风干的；美国农业部的干重由鲜重和含水量 91.4% 算出。",
      },
    },
  ],
  notes: [
    `美国农业部 ${a(U.usda, "FoodData Central")}，生菠菜，编号 168462：铁 2.71 毫克，水 91.4 克（每 100 克）。`,
    "Bender, A. E. (1972). <i>The Wider Knowledge of Nutrition</i>，伦敦大学伊丽莎白女王学院就职演讲，第 11 页。未见原件，据哈姆林和 Dagg 的整段引用。",
    `Bender, A. (1977). ${a(U.spectator, "Iron in spinach")}. <i>The Spectator</i>, 7 月 9 日，第 18 页。读过全文。`,
    `Hamblin, T. J. (1981). ${a(U.bmj, "Fake!")} <i>British Medical Journal</i>, 283, 1671–1674。读了第 1671 和 1674 页。`,
    "Bender, A. E., & Bender, D. A. (1982). <i>Nutrition for Medical Students</i>，第 55 页。未见原件，据雷克达尔 2014 引用。",
    `Skrabanek, P., & McCormick, J. (1989). ${a(U.follies, "<i>Follies and Fallacies in Medicine</i>")}。读的是 1998 年版第 31 页。`,
    `Larsson, K. S. (1995). ${a(U.larsson, "The dissemination of false data through inadequate citation")}. <i>Journal of Internal Medicine</i>, 238, 445–450。未见全文，那句话据雷克达尔 2014 引用。`,
    "BBC h2g2 (2006). Spinach – The Truth。未见原页，据萨顿 2010 整段引用。",
    `Arbesman, S. (2012). <i>The Half-Life of Facts</i>，第 83—84 页。读的是${a(U.excerpt, "公开节选")}。`,
    `《大力水手与菠菜的美丽误会》，${a(U.qnck, "《青年参考》")}2013 年 7 月 17 日第 35 版；它所据的英国报道是 ${a(U.mail, "<i>Daily Mail</i>")}，2013 年 7 月。`,
    `Arbesman, S. (2012). ${a(U.wired, "《连线》文章")}，2012 年 9 月。`,
    `苏澄宇，《大力水手喜欢吃菠菜，原因是化学家小数点点错位置》，把科学带回家，${a(U.ithome, "IT之家转载")}，2023 年 5 月 27 日。读过全文。`,
    `Mielewczik, M., & Moll, J. (2019). ${a(U.mm, "Spinach in Blunderland: How the myth that spinach is rich in iron became an urban academic legend")}. <i>Annals of the History and Philosophy of Biology</i>, 21 (2016), 61–142。正文读过全文。`,
    `《微科普 | 你敢信？吃菠菜根本不补铁》，${a(U.tongnan, "潼南网")}，2026 年 6 月 29 日。读过全文。`,
    `Wolff, E. (1871). ${a(U.wolff, "<i>Aschen-Analysen</i>")}，第 101 页，第 51、52 行。读过该页。`,
    `Bunge, G. (1892). Weitere Untersuchungen über die Aufnahme des Eisens. ${a(U.bunge, "<i>Zeitschrift für physiologische Chemie</i>")}, 16, 173–186。读过第 181 页及其注。`,
    "Schwietzer (1960)，据 Mielewczik 与 Moll 注 204、205 转引。未见原件。",
    `Sherman, H. C. (1907). ${a(U.sherman, "<i>Iron in Food and Its Functions in Nutrition</i>")}，美国农业部公报 185，第 57 页表 13。那份菠菜含水 89.9%。`,
    `Tibbles, W. (1912). ${a(U.tibbles, "<i>Foods: Their Origin, Composition and Manufacture</i>")}，第 4—5 页。`,
    `Haensel, E. (1909). ${a(U.haensel, "<i>Biochemische Zeitschrift</i>")}, 16, 9–19。原文给的是氧化铁：风干 0.450% 与 0.440%，鲜 0.0363%。`,
    `Sutton, M. (2010). ${a(U.sutton, "Spinach, iron and Popeye")}. <i>Internet Journal of Criminology</i>。读了前 26 页。`,
    `Hamblin, T. (2010). ${a(U.blog, "Spinach – I was right for the wrong reason")}，博客，2010 年 12 月 23 日。读过全文。`,
    `Rekdal, O. B. (2014). ${a(U.rekdal, "Academic urban legends")}. <i>Social Studies of Science</i>, 44, 638–654。读过正文。`,
    `报纸一处据 Mielewczik 与 Moll；利马豆一处据 ${a(U.dagg, "Dagg 的博客")}，他读到的更正在 <i>Journal of Home Economics</i> 1940 年第 32 卷。两处都未见原件。`,
  ],
};

const en: Analysis = {
  title: "The decimal point nobody found: how a story about spinach was copied into fact",
  dek: "A German chemist misplaced a decimal point, spinach was credited with ten times its iron, and so we got Popeye. The story has a name, a date and a pair of numbers. Followed back source by source to where it should begin, the decimal point is not there.",
  date: "December 2026",
  minutes: 12,
  blocks: [
    { h: "A parable about checking sources", id: "why" },
    "“Spinach got its reputation for iron from a misplaced decimal point.” Few anecdotes are pulled out more eagerly to lecture people about verifying original sources.",
    "So what is its own source?",
    "We gathered ten tellings—from a professor’s inaugural lecture in London in 1972 to a short science column on a local Chinese news site in 2026—logging what each claims, whom it cites, and what was added or dropped along the way. Then we opened the chemical ash tables going back to 1846 to hunt for the decimal point itself.",
    "This is no brief for spinach: raw, it carries about 2.7 mg of iron per 100 g, much like other leafy greens[^1]. The puzzle is how a slip nobody can locate on any page hardened into universal fact.",

    { h: "Within nine years, “may well” hardened into “had shown”", id: "hedge" },
    "Arnold Bender’s 1972 lecture in London left generous room for doubt: spinach’s fame “may well” have sprung from a misplaced decimal point. He named four leads—Professor den Hartog of Holland who traced it, Wolff’s analyses, a 1920 handbook, and a 1937 re-measurement by Professor Schupan[^2].",
    "Five years later, in a letter to <em>The Spectator</em>, “may well” softened into “appears,” and Professor den Hartog quietly dropped out of the letter[^3].",
    "The tone locked shut in 1981. Writing on scientific fraud in the <em>British Medical Journal</em>, haematologist Terence Hamblin declared that German chemists in the 1930s “had shown” the original workers misplaced the decimal point[^4]. He offered no names and no citation—his thirteen references at the end contained not a single item on spinach.",
    { slot: "hedges" },
    "A year later Bender’s own medical textbook turned equally certain: the belief “can be traced back to” an 1870 transcription slip[^5]. Whether he had turned up new evidence or simply absorbed the prior year’s <em>BMJ</em> essay, the record does not say.",
    "Once certainty set in, the dates began drifting. In Hamblin, the mistake happened in the 1890s and was caught in the 1930s. <em>Follies and Fallacies in Medicine</em> (1989) cited Hamblin yet relocated the blunder to the 1930s and credited Hamblin with uncovering it—placing the paragraph directly beneath the fallacy that anything repeated three times becomes true[^6]. In 1995 the <em>Journal of Internal Medicine</em> copied that exact mistake into a paper titled “The dissemination of false data through inadequate citation”[^7].",

    { h: "Sources drop out while eyewitness details multiply", id: "detail" },
    "Forty years into the chain, a neat inversion appears: the details that sound most like an eyewitness arrive last.",
    { slot: "threads" },
    "Watch the chemist’s name mutate step by step. Emil Wolff was a real scholar who compiled plant-ash tables in 1871. Bender wrote E. von Wolff. A 2006 BBC page dropped the second f[^8]. By 2012 a bestselling book expanded the initial E. into an invented first name, Erich[^9]—and the next summer a Chinese newspaper, translating from a British one, faithfully rendered Erich von Wolf in Chinese characters[^10].",
    {
      contrast: {
        left: {
          tag: "1972 · London inaugural lecture",
          head: "Four leads, one cautious “may well”",
          body: "Names den Hartog, Wolff, a 1920 handbook, and a 1937 re-check. No Popeye, no lab notebook, and no 3.5-versus-35 pair.",
        },
        right: {
          tag: "2012 · The Half-Life of Facts excerpt",
          head: "Zero sources, vivid eyewitness colour",
          body: "Not a single archival citation survives in the published excerpt—yet now there is Erich, a notebook, Popeye, and an exact slip from 3.5 mg to 35 mg.",
        },
      },
    },
    "The irony kept compounding. That 2012 book—<em>The Half-Life of Facts</em>—was about how facts decay. Its author, Samuel Arbesman, learned the spinach story was wrong only after going to press and publicly owned up in <em>Wired</em> that September[^11]. The following summer, the same page still ran verbatim in British and Chinese newspapers.",
    "In 2023 a widely reposted Chinese article even attached a scholarly reference: “How the myth that spinach is rich in iron became an urban academic legend,” supposedly from the 1981 <em>BMJ</em>[^12]. That title belongs to a real paper—published in 2019—whose <b>82 pages</b> are devoted to dismantling the decimal-point myth[^13]. By 2026 a local Chinese news site told it once more with neither “may” nor a source[^14].",

    { h: "The arithmetic does not fit: 7.3× and 16.4×, not 10×", id: "number" },
    "Wolff’s 1871 volume was a compilation, not his own bench work. Page 101 holds two spinach rows: Saalmüller (1846) and Richardson (1848)[^15]. Converting ash iron oxide into elemental iron yields <b>239 mg</b> and <b>537 mg</b> per 100 g of dry spinach. In 1892 Gustav von Bunge measured fresh samples, got <b>32.7 mg</b>, and wrote on the spot that the table figure stood sixteen times too high[^16].",
    "So an error existed—and was caught in 1892. It just does not look like a slipped decimal point. Shifting a point one place multiplies by exactly 10, whereas these two rows sit <b>7.3</b> and <b>16.4 times</b> above Bunge. Shift them back and you get 23.9 and 53.7—neither is 32.7. Why they were so high, the record does not settle.",
    { slot: "ruler" },
    "The famous 3.5 and 35 pair is another matter: both figures have actually been measured. A 1960 German note warned that fresh spinach holds 30–40 mg of iron per kilogram rather than the 300–400 printed in handbooks[^17]. Earlier still, a 1907 USDA table reported a single sample at <b>3.8 mg</b> fresh and <b>37 mg</b> dry—a factor of <b>9.7</b>[^18].",
    "Spinach is nine-tenths water. Dry it out and the number jumps roughly tenfold, with no careless clerk required.",
    "That is the cleanest explanation, not a smoking gun: no archive catches a specific copyist mixing up the two columns. Yet the mix-up sits right on the page—a 1912 food handbook prints a fresh figure and a dry figure side by side as <b>0.0045</b> and <b>0.045</b>, looking ten times apart at a glance[^19].",
    { note: "In 1909 Haensel found 311 mg in dried spinach—9.5 times Bunge, the closest match to “tenfold,” and Sutton once wondered if the legend began here. Yet Haensel’s fresh value was equally inflated (25.4 mg); both columns agree with each other, ruling out a single misplaced point[^20].", title: "The one analysis near tenfold" },

    { h: "Even the debunkers copied mistakes", id: "repair" },
    "Follow the corrections long enough and they braid into a second chain of their own.",
    "In March 2010 criminologist Mike Sutton concluded Hamblin had invented the decimal-point tale outright[^21]. Months later a reader unearthed Bender’s 1977 letter, forcing a rewrite; Hamblin owned up on his blog, guessing he had picked it up from <em>Reader’s Digest</em>[^22]. In 2014 Ole Bjørn Rekdal mapped the academic citation chain and found no evidence the point ever slipped[^23]. By 2019 German archival work pushed the “ten times too high” claim back to 1960.",
    { slot: "slips" },
    "Real decimal and unit slips did happen elsewhere in the record: in 1898 a German-language newspaper in Baltimore printed spinach milligrams as grams (off by a thousand), and in 1939 a <em>Science</em> table misplaced a decimal point for butter beans before printing a correction the following year[^24].",
    "Neither is the slip in the legend.",

    { h: "Three habits this chain is good for", id: "use" },
    {
      list: [
        "<b>Watch where the tone hardens.</b> When “may well” turns into “had shown” with zero new evidence in between, the later telling carries no extra authority.",
        "<b>Never mistake detail for proof.</b> First names, notebooks, and exact numbers feel witnessed—always ask which year each detail first appeared.",
        "<b>Cite the copy you actually read.</b> If you never saw the original, name the intermediary. Nearly every error along this chain came from skipping that line.",
      ],
    },
    {
      quote: "A mistake nobody can point to on any page often outlives the lab tables it was meant to explain.",
      by: "Study note · Tracing the spinach iron legend",
    },

    { h: "What this does not show", id: "limits" },
    "Not found is not proof of non-existence. All this audit establishes is that no source examined here can point to the book, page, or figure where a decimal point was misplaced.",
    "Several key links were read only through quotation: Bender’s 1972 lecture, Larsson’s full 1995 paper, the 1960 German note, and the 1920 handbook—on whose iron number two modern researchers directly contradict each other, leaving this study neutral. Nor did Professor den Hartog leave a written trace; one scholar’s guess that Bender mixed up spinach with the 1939 butter-bean correction remains a guess.",
    "The ten tellings are a curated chain of readable, visibly mutating texts rather than an exhaustive census, and the three Chinese pieces were surfaced by search rather than proving the earliest Chinese telling. Finally, iron in spinach varies with cultivar, soil, and moisture—and absorption is another question entirely; nothing here is dietary advice.",

    { h: "Source by source", id: "ledger" },
    "Each entry below records how far it was checked. Where the original was not seen, it names the intermediary. All URLs were read on 22 December 2026.",

    { h: "How the numbers were converted", id: "units" },
    "Older papers give iron oxide or iron, as a share of ash, of dry matter or of fresh weight. Here everything is iron per 100 g. Iron makes up 69.943% of iron oxide. For Richardson's row in Wolff's table, pure ash is 16.70% of dry matter and iron oxide 4.60% of the ash:",
    { eq: "16.70\\% \\times 4.60\\% \\times 0.69943 = 0.537\\%" },
    "That is 537 mg per 100 g of dry spinach. Saalmüller's row works out the same way: 16.27% × 2.10% × 0.69943 gives 239 mg.",
    {
      table: {
        head: ["Source", "Fresh", "Dry", "Dry, against Bunge"],
        rows: [
          ["Saalmüller 1846", "—", "239", "7.3 ×"],
          ["Richardson 1848", "—", "537", "16.4 ×"],
          ["Boussingault 1872", "4.5", "39.1", "1.2 ×"],
          ["Bunge 1892", "4.36", "32.7", "1"],
          ["Sherman 1907", "3.8", "37", "1.1 ×"],
          ["Haensel 1909", "25.4", "311", "9.5 ×"],
          ["USDA, current", "2.71", "31.5", "1.0 ×"],
        ],
        num: [1, 2, 3],
        caption: "Iron, mg per 100 g. Boussingault's dry figure was worked out by Bunge; Haensel's sample was air-dried; the USDA dry figure follows from the fresh one and a water content of 91.4%.",
      },
    },
  ],
  notes: [
    `USDA ${a(U.usda, "FoodData Central")}, spinach, raw, no. 168462: iron 2.71 mg, water 91.4 g per 100 g.`,
    "Bender, A. E. (1972). <i>The Wider Knowledge of Nutrition</i>. Inaugural lecture, Queen Elizabeth College, University of London, p. 11. Original not seen; quoted in full by Hamblin and by Dagg.",
    `Bender, A. (1977). ${a(U.spectator, "Iron in spinach")}. <i>The Spectator</i>, 9 July, p. 18. Read in full.`,
    `Hamblin, T. J. (1981). ${a(U.bmj, "Fake!")} <i>British Medical Journal</i>, 283, 1671–1674. Pages 1671 and 1674 read.`,
    "Bender, A. E., & Bender, D. A. (1982). <i>Nutrition for Medical Students</i>, p. 55. Original not seen; quoted by Rekdal (2014).",
    `Skrabanek, P., & McCormick, J. (1989). ${a(U.follies, "<i>Follies and Fallacies in Medicine</i>")}. Page 31 read in the 1998 edition.`,
    `Larsson, K. S. (1995). ${a(U.larsson, "The dissemination of false data through inadequate citation")}. <i>Journal of Internal Medicine</i>, 238, 445–450. Not seen in full; the sentence is quoted by Rekdal (2014).`,
    "BBC h2g2 (2006). Spinach – The Truth. Original page not seen; quoted at length by Sutton (2010).",
    `Arbesman, S. (2012). <i>The Half-Life of Facts</i>, pp. 83–84. Read in a ${a(U.excerpt, "published excerpt")}.`,
    `${a(U.qnck, "<i>Qingnian Cankao</i>")}, 17 July 2013, p. 35 (in Chinese); the British report it draws on is in the ${a(U.mail, "<i>Daily Mail</i>")}, July 2013.`,
    `Arbesman, S. (2012). ${a(U.wired, "Article in <i>Wired</i>")}, September 2012.`,
    `Su Chengyu (2023). Why Popeye likes spinach: a chemist misplaced the decimal point (in Chinese). ${a(U.ithome, "Reposted by ITHome")}, 27 May 2023. Read in full.`,
    `Mielewczik, M., & Moll, J. (2019). ${a(U.mm, "Spinach in Blunderland: How the myth that spinach is rich in iron became an urban academic legend")}. <i>Annals of the History and Philosophy of Biology</i>, 21 (2016), 61–142. Main text read in full.`,
    `A science column on ${a(U.tongnan, "Tongnan's news site")} (in Chinese), 29 June 2026. Read in full.`,
    `Wolff, E. (1871). ${a(U.wolff, "<i>Aschen-Analysen</i>")}, p. 101, rows 51 and 52. Page read.`,
    `Bunge, G. (1892). Weitere Untersuchungen über die Aufnahme des Eisens. ${a(U.bunge, "<i>Zeitschrift für physiologische Chemie</i>")}, 16, 173–186. Page 181 and its note read.`,
    "Schwietzer (1960), as cited by Mielewczik and Moll, notes 204 and 205. Original not seen.",
    `Sherman, H. C. (1907). ${a(U.sherman, "<i>Iron in Food and Its Functions in Nutrition</i>")}. USDA Bulletin 185, p. 57, Table 13. That sample was 89.9% water.`,
    `Tibbles, W. (1912). ${a(U.tibbles, "<i>Foods: Their Origin, Composition and Manufacture</i>")}, pp. 4–5.`,
    `Haensel, E. (1909). ${a(U.haensel, "<i>Biochemische Zeitschrift</i>")}, 16, 9–19. The paper gives iron oxide: 0.450% and 0.440% air-dried, 0.0363% fresh.`,
    `Sutton, M. (2010). ${a(U.sutton, "Spinach, iron and Popeye")}. <i>Internet Journal of Criminology</i>. First 26 pages read.`,
    `Hamblin, T. (2010). ${a(U.blog, "Spinach – I was right for the wrong reason")}. Blog, 23 December 2010. Read in full.`,
    `Rekdal, O. B. (2014). ${a(U.rekdal, "Academic urban legends")}. <i>Social Studies of Science</i>, 44, 638–654. Main text read.`,
    `The newspaper is from Mielewczik and Moll; the butter beans from ${a(U.dagg, "Dagg's blog")}, which places the correction in the <i>Journal of Home Economics</i>, vol. 32 (1940). Neither original was seen.`,
  ],
};

export const sources: Record<Lang, Analysis> = { zh, en };

export const sourcesLayout: Record<Lang, AnalysisLayout> = {
  zh: {
    intro: "why",
    leadSub: "十种讲法、半个世纪的转述与 1846 年以来的灰分化验表：顺着复印机里的字迹往回找，那个小数点从头到尾不在那里。",
    patterns: [],
    setupPlacement: "back",
    setupKicker: "灯箱与叠片",
    setupTitle: "这十张叠片是怎么做出来的",
    setup: [
      "每一份都记下作者、年份、题目、它怎么说、它引了谁、比前一份变了什么，还有本研究核对到哪一步：读过全文、读了一部分，还是只见到别人的引述。",
      "叠片上的文字不是原文。每一份都由本研究改写成同样顺序的几行，才好逐行比对；原话只出现在“语气”那张图里。字迹的新旧也不是画上去的：一个词传过几份，就在你的浏览器里复印几次。",
      { note: "十份里只有三份写明引了前面的哪一份，还有一份是同一位作者重写。其余的，只能说内容相承，不能说谁抄了谁。", title: "先后不等于师承" },
    ],
    findings: [
      { id: "hedge", kicker: "语气变硬", h: "九年里，“很可能”硬成了“已经证明”" },
      { id: "detail", kicker: "细节增殖", h: "丢的是来历，添的是细节" },
      { id: "number", kicker: "十倍的算术", h: "算术对不上：不是十倍，是 7.3 倍和 16.4 倍" },
      { id: "repair", kicker: "更正的链条", h: "来纠正它的人，自己也抄错过" },
    ],
    after: ["use", "limits"],
    afterMeta: {
      use: { kicker: "核查习惯", h: "读到这种故事时，三件顺手能做的事" },
      limits: { kicker: "证据边界", h: "哪些话不能说过头" },
    },
    appendix: ["ledger", "units"],
    authors: [
      "资料查找、核对、换算与写作：Dongxu Lee。查找与核对过程中使用了 AI 辅助，文中的判断由作者负责。",
      "这条链上最难的几段，靠的是几位研究者先做的工作：萨顿、雷克达尔、Mielewczik 与 Moll，还有 Dagg。他们彼此意见不同的地方，文中照实写出。",
    ],
  },
  en: {
    intro: "why",
    leadSub: "Ten tellings, fifty-four years of copying, and chemical ash tables back to 1846: follow the toner back to the glass, and the decimal point is not there.",
    patterns: [],
    setupPlacement: "back",
    setupKicker: "The Light Table",
    setupTitle: "How the ten sheets were assembled",
    setup: [
      "For each telling the study recorded author, year and title, what it says, whom it cites, what changed against the one before, and how far it could be checked: read in full, read in part, or seen only as quoted by others.",
      "The words on the sheets are not the originals. Each telling is restated here in the same few lines and the same order, so that they can be compared; the authors' own words appear only in the figure on tone. Nor is the wear drawn on: a word that has come through five tellings is photocopied five times in your browser.",
      { note: "Only three of the ten name the earlier telling they rely on, and one is the same author again. For the rest, the content connects them; who copied whom cannot be said.", title: "Later is not the same as copied from" },
    ],
    findings: [
      { id: "hedge", kicker: "Hardening tone", h: "Within nine years, “may well” hardened into “had shown”" },
      { id: "detail", kicker: "Invented details", h: "Sources drop out while eyewitness details multiply" },
      { id: "number", kicker: "Arithmetic of ten", h: "The arithmetic does not fit: 7.3× and 16.4×, not 10×" },
      { id: "repair", kicker: "Drifting debunks", h: "Even the debunkers copied mistakes" },
    ],
    after: ["use", "limits"],
    afterMeta: {
      use: { kicker: "Reading habits", h: "Three habits this chain is good for" },
      limits: { kicker: "Evidence limits", h: "What this does not show" },
    },
    appendix: ["ledger", "units"],
    authors: [
      "Research, checking, conversions and writing: Dongxu Lee. AI tools helped with searching and checking; the judgements are the author's own.",
      "The hardest stretches of this chain were first worked out by others: Sutton, Rekdal, Mielewczik and Moll, and Dagg. Where they disagree, the text says so.",
    ],
  },
};
