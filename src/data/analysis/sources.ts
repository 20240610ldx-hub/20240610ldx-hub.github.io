/**
 * The spinach study's report: where the story of the misplaced decimal point came from, who passed
 * it on and what changed on the way. Every statement about a source is this study's own reading,
 * unless the note says it was only seen as quoted by someone else; the arithmetic is worked out in
 * the appendix. The ten sheets themselves are in data/forms/copies.ts.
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
    { h: "问题", id: "why" },
    "“菠菜补铁的说法，来自一个点错的小数点。”这个故事常被用来教人核对出处。那么它自己的出处在哪里？",
    "我们找来十种讲法，从 1972 年伦敦的一场就职演讲，到 2026 年一家地方新闻网站的科普短文，逐份记下它说了什么、引了谁、比前一份多了什么、少了什么；再回到 1846 年以来的化验数据里，去找那个小数点。",
    "这不是替菠菜说话。鲜菠菜每 100 克含铁约 2.7 毫克，与别的绿叶菜差不多[^1]。要问的是：一个谁也指不出在哪一页的错误，怎样成了人人会讲的事实。",

    { h: "语气", id: "hedge" },
    "本德 1972 年的原话留有余地：菠菜的名声“很可能”出自一个点错的小数点。他说追查的人是荷兰的 den Hartog 教授，又提到 Wolff 的分析、1920 年的一本手册，还有 Schupan 1937 年的重测[^2]。五年后他写信给《旁观者》周刊，“很可能”成了“似乎”，替他追查的人不再出现[^3]。",
    "1981 年，血液学家哈姆林在《英国医学杂志》写了一篇谈造假的文章，说德国化学家在 1930 年代“已经证明”前人点错了小数点[^4]。他没有给出人名，也没有给出文献；文末列了十三条，没有一条讲菠菜。",
    { slot: "hedges" },
    "第二年，本德自己的教科书也改成了肯定的说法：这个看法“可以追溯到”1870 年的一处誊写错误[^5]。是他又查到了什么，还是受了前一年那篇文章的影响，现有材料说明不了。",
    "接着乱的是年代。照哈姆林的说法，错误出在 1890 年代，查出来是在 1930 年代。1989 年的《医学中的愚行与谬误》引了他，却把犯错的人放进 1930 年代，把查证的功劳记在哈姆林名下；这一段就排在“同一句话说三遍就成真”的谬误下面[^6]。1995 年，《内科学杂志》的一篇论文又写了一遍同样的错，论文题目是《引用不当怎样散布假数据》[^7]。",

    { h: "细节", id: "detail" },
    "第一份交代了四条来历，没有大力水手。到 2012 年，能读到的节选里一条来历也没有，却有了名字 Erich，有了笔记本，有了一对数字：3.5 毫克写成了 35 毫克[^8]。最像亲眼所见的部分，恰恰最晚才出现。",
    { slot: "threads" },
    "人名的变化可以一步步看清。Emil Wolff 确有其人，1871 年编过一本植物灰分分析的汇编。本德写作 E. von Wolff；BBC 网站 2006 年的一篇文章少写了一个 f[^9]；2012 年那本书把 E. 补成了 Erich；第二年，中文报纸据英国报纸译作埃里希·冯·沃尔夫[^10]。",
    "2012 年那本书叫《事实的半衰期》，讲的正是知识怎样过时。书付印以后，作者阿贝斯曼才知道这个例子本身是错的，当年九月就在《连线》上承认了[^11]。第二年夏天，书里的这一页照样登上了英国和中国的报纸。",
    "2023 年，一篇被多家网站转载的网文给故事配上了文献，写作 1981 年《英国医学杂志》的《菠菜富含铁的神话是如何成为都市学术传说的》[^12]。这个题目属于另一篇论文，2019 年才出版，用了 82 页说明小数点的故事站不住[^13]。到 2026 年，一家地方新闻网站再讲一遍，没有“可能”，也没有出处[^14]。",

    { h: "数字", id: "number" },
    "Wolff 1871 年的书是汇编，不是他自己的化验。第 101 页上菠菜有两行：扎尔米勒 1846 年一行，理查森 1848 年一行[^15]。把灰分里的氧化铁折成铁，每 100 克干菠菜是 239 毫克和 537 毫克。1892 年邦格重新化验，得 32.7 毫克，并且当场写明，书里的数高了 16 倍[^16]。",
    "所以错误是真的，1892 年就有人指出来了。只是它不像小数点的错：点错一位，差的正好是 10 倍，而这两行分别是邦格那个数的 7.3 倍和 16.4 倍。各自挪回一位，得 23.9 和 53.7，都不是 32.7。它们为什么偏高，现有材料还说不准。",
    { slot: "ruler" },
    "3.5 和 35 这一对，倒是两个数都有人测到过。1960 年，一篇德文文章说鲜菠菜每公斤含铁 30—40 毫克，不是许多手册里写的 300—400 毫克[^17]。而在美国农业部 1907 年的一张表里，同一份菠菜，鲜的 3.8 毫克，去掉水以后 37 毫克，差 9.7 倍[^18]。菠菜九成是水，拿掉水，数字自然大约乘十，用不着谁点错什么。",
    "这是最省事的解释，还不是查实的来历：没有材料能证明，哪一位抄表的人真的看混了两栏。但误会很容易发生。1912 年的一本食物手册把一个鲜重的数和一个干重的数并排列着，0.0045 和 0.045，看上去正好差十倍[^19]。",
    { note: "亨泽尔 1909 年测得干菠菜 311 毫克，是邦格的 9.5 倍，最接近“十倍”，萨顿也猜过故事是从这里来的。但他的鲜重也同样偏高，25.4 毫克，两栏彼此对得上，不像是点错了一位[^20]。", title: "唯一接近十倍的一组" },

    { h: "更正", id: "repair" },
    "追到后来，更正也连成了一条链。2010 年三月，犯罪学者萨顿断定小数点是哈姆林编出来的[^21]。同年有读者找到了本德的信，结论只好改写。哈姆林在博客上认了错，说自己大概是从《读者文摘》上看来的[^22]。2014 年，雷克达尔理清了几篇文章的引用关系，认为没有迹象表明那个小数点真的点错过[^23]。到 2019 年，德文材料又把“高了十倍”的说法推早到 1960 年。",
    { slot: "slips" },
    "真点错过的倒也有。1898 年，巴尔的摩一份德文报把菠菜的毫克印成了克，差一千倍；1939 年，《科学》杂志的一张表把利马豆的数字点错一位，第二年更正[^24]。两处都不是故事里说的那一个。",

    { h: "这个结果可以怎样用", id: "use" },
    {
      list: [
        "<b>先看语气在哪一份变硬。</b>从“很可能”到“已经证明”，如果中间没有新材料，后一份就不比前一份更可信。",
        "<b>细节不是证据。</b>名字、笔记本和准确的数字让人觉得有人见过；要问的是，它们第一次出现在哪一年。",
        "<b>引到自己读过的那一份。</b>没读到原件，就写明是从谁那里转述的。这一条链上每次出错，几乎都出在省掉了这一步。",
      ],
    },

    { h: "哪些话不能说过头", id: "limits" },
    {
      list: [
        "没有找到，不等于没有。能说的只是：查到的材料里，没有一份指得出那个小数点点错在哪一页、哪个数上。",
        "本德的讲稿、拉松的论文、1960 年的德文刊物、1920 年的手册，都没有见到原件，只见到别人的引述。对 1920 年手册里究竟列了多少铁，两位研究者的说法相反，本研究不作判断。",
        "十份是挑出来的，不是全部。挑的标准是读得到内容，而且比前面的讲法有变化；中文的三份靠检索得到，不能说明中文世界里最早是谁写的。",
        "先后不等于师承。十份里，三份写明引了前面的哪一份，一份是同一位作者重写，其余六份只能说内容相承。",
        "den Hartog 教授到底说过什么，没有留下文字。有研究者猜本德把菠菜和利马豆的那次更正记混了，这也只是猜测。",
        "菠菜的铁含量随品种、土壤和水分变化，能吸收多少又是另一回事；这里不提供营养建议。",
      ],
    },

    { h: "逐份出处", id: "ledger" },
    "每一份都标明核对到哪一步。没有读到原件的，写明是从谁那里看到的。所有网址都在 2026 年 12 月 22 日读取。",

    { h: "数字怎样折算", id: "units" },
    "旧文献有的记氧化铁，有的记铁；有的按灰分算，有的按干物质或鲜重算。这里一律折成每 100 克所含的铁。氧化铁里铁占 69.943%。以 Wolff 表里理查森那一行为例，纯灰分占干物质 16.70%，灰分里氧化铁占 4.60%：",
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
    `Arbesman, S. (2012). <i>The Half-Life of Facts</i>，第 83—84 页。读的是${a(U.excerpt, "公开节选")}。`,
    "BBC h2g2 (2006). Spinach – The Truth。未见原页，据萨顿 2010 整段引用。",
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
  minutes: 13,
  blocks: [
    { h: "The question", id: "why" },
    "“Spinach got its name for iron from a misplaced decimal point.” The story is often told to teach people to check their sources. So what is its own source?",
    "We gathered ten tellings, from an inaugural lecture in London in 1972 to a short science column on a local Chinese news site in 2026. For each we noted what is said, who is cited, and what was gained or lost against the telling before—then went back to the lab analyses made since 1846 to look for the decimal point itself.",
    "None of this is a case for spinach. Raw, it holds about 2.7 mg of iron per 100 g, much like other leafy greens[^1]. The question is how a mistake that nobody can point to on any page became a fact that everybody can tell.",

    { h: "Tone", id: "hedge" },
    "Arnold Bender's words in 1972 leave room for doubt: the fame of spinach “may well” have grown from a misplaced decimal point. He credits the tracing to a Professor den Hartog of Holland, and mentions Wolff's analyses, a handbook of 1920 and a new measurement by a Professor Schupan in 1937[^2]. When he writes to <i>The Spectator</i> five years later, “may well” has become “appears”, and the man who traced it is gone[^3].",
    "In 1981 the haematologist Terence Hamblin, in an article on fraud for the <i>British Medical Journal</i>, says that German chemists “had shown” in the 1930s that the original workers misplaced the point[^4]. He gives no names and no reference. Of the thirteen items in his list, none is about spinach.",
    { slot: "hedges" },
    "A year later Bender's own textbook is certain too: the belief “can be traced back to” a slip in transcription in 1870[^5]. Whether he had found something new, or had been swayed by the article of the year before, the record does not say.",
    "Next to go astray are the dates. In Hamblin the mistake is made in the 1890s and found in the 1930s. <i>Follies and Fallacies in Medicine</i> (1989) cites him, but puts the people who erred in the 1930s and gives Hamblin the credit for the detective work. The passage stands directly under the fallacy that a thing said three times is true[^6]. In 1995 the same slip appears again in the <i>Journal of Internal Medicine</i>, in a paper called “The dissemination of false data through inadequate citation”[^7].",

    { h: "Detail", id: "detail" },
    "The first telling names four sources and has no Popeye. By 2012 the published excerpt names none, but it has a first name, Erich, a notebook, and a pair of numbers: 3.5 milligrams that became 35[^8]. The parts that sound most like an eyewitness are the ones that arrive last.",
    { slot: "threads" },
    "The chemist's name can be followed step by step. Emil Wolff existed; in 1871 he published a compilation of plant ash analyses. Bender writes E. von Wolff. A page on the BBC's site drops an f in 2006[^9]. The book of 2012 fills out the E. to Erich, and the next year a Chinese newspaper, working from a British one, spells that out in Chinese characters[^10].",
    "That book, <i>The Half-Life of Facts</i>, is about how knowledge goes out of date. Its author, Samuel Arbesman, learned that this example was itself wrong only after the book had gone to press, and said so in <i>Wired</i> that September[^11]. The following summer the page was in British and Chinese newspapers all the same.",
    "In 2023 a widely reposted Chinese article gives the story a reference: “How the myth that spinach is rich in iron became an urban academic legend”, supposedly in the <i>British Medical Journal</i> in 1981[^12]. That title belongs to a different paper, published in 2019, which takes 82 pages to show that the decimal-point story does not hold[^13]. In 2026 a local Chinese news site tells it once more, with no “may” and no source[^14].",

    { h: "Number", id: "number" },
    "Wolff's book of 1871 is a compilation; the analyses are not his. Page 101 has two rows for spinach, one from Saalmüller in 1846 and one from Richardson in 1848[^15]. With the iron oxide in the ash converted to iron, they come to 239 and 537 mg per 100 g of dry spinach. In 1892 Gustav von Bunge measured again, found 32.7 mg, and wrote there and then that the figure in the book was sixteen times too high[^16].",
    "So there was an error, and it was pointed out in 1892. It just does not look like a decimal point. A point one place out makes a factor of exactly 10, and these two rows are 7.3 and 16.4 times Bunge's figure. Move each point back and you get 23.9 and 53.7; neither is 32.7. Why they were so high, the record does not settle.",
    { slot: "ruler" },
    "The pair 3.5 and 35 is another matter: both numbers have been measured. In 1960 a German article said that fresh spinach has 30–40 mg of iron per kilogram, not the 300–400 printed in many handbooks[^17]. And in a table from the US Department of Agriculture in 1907, one and the same sample gives 3.8 mg fresh and 37 mg once the water is taken out, a factor of 9.7[^18]. Spinach is nine-tenths water. Take the water away and the number grows about tenfold, without anyone misplacing anything.",
    "This is the simplest explanation, not a proven origin: nothing shows that any particular copyist confused the two columns. But the confusion is easy. A food handbook of 1912 prints one fresh figure and one dry figure side by side, 0.0045 and 0.045, which look exactly ten times apart[^19].",
    { note: "In 1909 Haensel found 311 mg in dried spinach, 9.5 times Bunge's figure and the nearest to “tenfold”; Sutton once guessed that the story began here. But his fresh figure is high as well, at 25.4 mg. The two agree with each other, which is not what a slipped point looks like[^20].", title: "The one set that comes close to ten" },

    { h: "Repair", id: "repair" },
    "In the end the corrections form a chain of their own. In March 2010 the criminologist Mike Sutton concluded that Hamblin had made the decimal point up[^21]. Later that year a reader found Bender's letter, and the conclusion had to be rewritten. Hamblin admitted the mistake on his blog, and thought he had got the story from <i>Reader's Digest</i>[^22]. In 2014 Ole Bjørn Rekdal sorted out who had cited whom, and found no sign that the point had ever slipped[^23]. By 2019, German sources had pushed the claim of “ten times too high” back to 1960.",
    { slot: "slips" },
    "Real slips did happen. In 1898 a German-language paper in Baltimore printed spinach's milligrams as grams, a thousandfold error. In 1939 a table in <i>Science</i> put the point one place out for butter beans, and it was corrected the next year[^24]. Neither is the one in the story.",

    { h: "What this is good for", id: "use" },
    {
      list: [
        "<b>Look for the copy where the tone hardens.</b> If nothing new turns up between “may well” and “had shown”, the later telling is no more reliable than the earlier.",
        "<b>Detail is not evidence.</b> A name, a notebook and exact numbers suggest that someone was there. Ask in which year each of them first appears.",
        "<b>Cite the copy you read.</b> If you did not see the original, say whose account you are passing on. Nearly every error in this chain comes from leaving that out.",
      ],
    },

    { h: "What this does not show", id: "limits" },
    {
      list: [
        "Not found is not the same as never there. What can be said is that no source seen here points to the page, or the number, where the point was misplaced.",
        "Bender's lecture, Larsson's paper, the German notes of 1960 and the handbook of 1920 were seen only as quoted by others. Two researchers contradict each other on how much iron that handbook lists; this study does not decide between them.",
        "The ten tellings are chosen, not complete. They are ones whose content could be read and that changed something. The three Chinese ones were found by searching and do not show who told it first in Chinese.",
        "Coming later is not the same as being copied from. Three of the ten name an earlier one, one is the same author again, and for the other six only the content links them.",
        "No written trace remains of what Professor den Hartog said. One researcher suspects that Bender confused spinach with the butter-bean correction; that too is a guess.",
        "Iron in spinach varies with variety, soil and water, and how much the body absorbs is another question. Nothing here is dietary advice.",
      ],
    },

    { h: "Source by source", id: "ledger" },
    "Each entry says how far it was checked. Where the original was not seen, it says through whom it was. All addresses were read on 22 December 2026.",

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
    `Arbesman, S. (2012). <i>The Half-Life of Facts</i>, pp. 83–84. Read in a ${a(U.excerpt, "published excerpt")}.`,
    "BBC h2g2 (2006). Spinach – The Truth. Original page not seen; quoted at length by Sutton (2010).",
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
    stats: [
      { num: "10 份文本", lbl: "1972—2026 传播链", sub: "仅 3 份注明前源，其余仅内容相承" },
      { num: "9 年", lbl: "猜测硬成“已证明”", sub: "1972 至 1981 年，未增一条新证据" },
      { num: "9.7 倍", lbl: "鲜重与干重自然之差", sub: "菠菜含水九成，去水即近十倍" },
      { num: "0 处原页", lbl: "查实的点错小数点", sub: "旧表实偏高 7.3 倍与 16.4 倍" },
    ],
    patterns: [
      "<b>先丢的是犹豫。</b>九年里，“很可能”变成了“已经证明”，中间没有添过一条证据。",
      "<b>后添的是细节。</b>化学家的名字、笔记本、3.5 和 35 这对数字，都是四十年后才有的；那时来历已经丢光了。",
      "<b>算术对不上。</b>点错一位只会差 10 倍，而十九世纪那两个偏高的数，是正确值的 7.3 倍和 16.4 倍。3.5 和 35 倒都有人测到过：一个是鲜菜，一个是干菜。",
      "<b>更正也会走样。</b>来纠正的人自己也抄错过；其中一篇的题目，后来成了这个故事的参考文献。",
    ],
    setup: [
      "每一份都记下作者、年份、题目、它怎么说、它引了谁、比前一份变了什么，还有本研究核对到哪一步：读过全文、读了一部分，还是只见到别人的引述。",
      "叠片上的文字不是原文。每一份都由本研究改写成同样顺序的几行，才好逐行比对；原话只出现在“语气”那张图里。字迹的新旧也不是画上去的：一个词传过几份，就在你的浏览器里复印几次。",
      { note: "十份里只有三份写明引了前面的哪一份，还有一份是同一位作者重写。其余的，只能说内容相承，不能说谁抄了谁。", title: "先后不等于师承" },
    ],
    findings: [
      { id: "hedge", h: "“很可能”变成“已经证明”，只用了九年，中间没有添过一条证据。" },
      { id: "detail", h: "丢的是来历，添的是细节：故事越讲越具体，出处越来越少。" },
      { id: "number", h: "算术对不上：点错一位是 10 倍，那两个数差的是 7.3 倍和 16.4 倍。" },
      { id: "repair", h: "来纠正它的人也抄错过。" },
    ],
    after: ["use", "limits"],
    appendix: ["ledger", "units"],
    authors: ["资料查找、核对、换算与写作：Dongxu Lee。查找与核对过程中使用了 AI 辅助，文中的判断由作者负责。", "这条链上最难的几段，靠的是几位研究者先做的工作：萨顿、雷克达尔、Mielewczik 与 Moll，还有 Dagg。他们彼此意见不同的地方，文中照实写出。"],
  },
  en: {
    intro: "why",
    stats: [
      { num: "10 copies", lbl: "Tellings, 1972–2026", sub: "Only 3 cite a prior telling; 1 is self-rewritten" },
      { num: "9 years", lbl: "“May well” to “shown”", sub: "Tone hardened with zero new evidence added" },
      { num: "9.7 ×", lbl: "Fresh vs. dried iron", sub: "Spinach is ~90% water—no slip needed" },
      { num: "0 pages", lbl: "Verified decimal slips", sub: "1871 rows were 7.3× and 16.4× off, not 10×" },
    ],
    patterns: [
      "<b>Doubt goes first.</b> Within nine years “may well” became “had shown”, with no evidence added in between.",
      "<b>Detail comes last.</b> The chemist's first name, the notebook and the pair 3.5 and 35 turn up forty years on, when every source has been lost.",
      "<b>The arithmetic does not fit.</b> A point one place out makes a factor of 10. The two inflated nineteenth-century figures are 7.3 and 16.4 times the right one. But 3.5 and 35 have both been measured: one is fresh spinach, the other dried.",
      "<b>Corrections drift too.</b> Those who came to put it right made copying errors of their own, and the title of one of their papers ended up as the story's reference.",
    ],
    setup: [
      "For each telling the study recorded author, year and title, what it says, whom it cites, what changed against the one before, and how far it could be checked: read in full, read in part, or seen only as quoted by others.",
      "The words on the sheets are not the originals. Each telling is restated here in the same few lines and the same order, so that they can be compared; the authors' own words appear only in the figure on tone. Nor is the wear drawn on: a word that has come through five tellings is photocopied five times in your browser.",
      { note: "Only three of the ten name the earlier telling they rely on, and one is the same author again. For the rest, the content connects them; who copied whom cannot be said.", title: "Later is not the same as copied from" },
    ],
    findings: [
      { id: "hedge", h: "Within nine years “may well” became “had shown”, and no evidence was added in between." },
      { id: "detail", h: "Sources drop out and details come in: the story grows more precise as its origins vanish." },
      { id: "number", h: "The arithmetic does not fit: a slipped point is a factor of 10, and those two figures are out by 7.3 and 16.4." },
      { id: "repair", h: "The people who came to correct it made copying errors too." },
    ],
    after: ["use", "limits"],
    appendix: ["ledger", "units"],
    authors: ["Research, checking, conversions and writing: Dongxu Lee. AI tools helped with searching and checking; the judgements are the author's own.", "The hardest stretches of this chain were first worked out by others: Sutton, Rekdal, Mielewczik and Moll, and Dagg. Where they disagree, the text says so."],
  },
};
