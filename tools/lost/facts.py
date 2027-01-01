"""Figures taken by hand from published sources, each with where it was read. Nothing here is computed."""

# Book of Sui, bibliography (隋书·经籍志), preface: holdings of successive court libraries, in scrolls (卷).
# Different libraries counted differently (some with Buddhist and Daoist books, some without), so only the
# order of magnitude and the collapses after each disaster are comparable.
# Two counts follow 《古今书最》 (in 《广弘明集》 3, appended to Ruan Xiaoxu's preface to the Seven Records), not the Sui
# preface: 13,219 for the Seven Summaries (the preface has 33,090) and 14,582 for 431 (the preface has 64,582, which
# looks like a slip of 一 to 六: the other four digits agree).
HOLDINGS = [
    # year (approximate), scrolls or None for an event, kind, zh, en
    (-6, 13219, "count", "刘歆《七略》（《隋志》序作 33,090）", "Liu Xin, Seven Summaries (the Sui preface has 33,090)"),
    (23, None, "loss", "王莽末年长安兵起", "Fall of Wang Mang, Chang’an burns"),
    (190, None, "loss", "董卓迁都，缣帛书卷被军人拿去做帷囊", "Dong Zhuo moves the capital; soldiers make bags of silk scrolls"),
    (280, 29945, "count", "西晋荀勖《中经新簿》（《古今书最》作 20,935）", "Western Jin court catalogue (20,935 in the older table)"),
    (311, None, "loss", "永嘉之乱，“靡有孑遗”", "Sack of Luoyang: ‘not one left’"),
    (340, 3014, "count", "东晋李充清点", "Eastern Jin recount"),
    (431, 14582, "count", "宋谢灵运《四部目录》（《隋志》作 64,582，当是讹字）", "Liu Song catalogue (the Sui preface’s 64,582 looks like a slip)"),
    (473, 15704, "count", "宋王俭《目录》（《古今书最》作 15,074）", "Wang Jian’s catalogue (15,074 in the older table)"),
    (490, 18010, "count", "齐秘阁《四部书目》", "Southern Qi catalogue"),
    (501, None, "loss", "齐末兵火烧秘阁", "Qi palace library burns"),
    (502, 23106, "count", "梁初文德殿藏书", "Early Liang palace library"),
    (552, 70000, "count", "梁元帝江陵所聚，七万余卷", "Emperor Yuan of Liang at Jiangling, over 70,000"),
    (554, None, "loss", "江陵城破，梁元帝焚书", "Jiangling falls; the emperor burns the books"),
    (561, 8000, "count", "北周初年", "Early Northern Zhou"),
    (577, 15000, "count", "北周平齐后", "After the conquest of Qi"),
    (610, 30000, "count", "隋秘书省，三万余卷", "Sui palace library, over 30,000"),
    (622, None, "loss", "运书船过底柱沉没，“十不一二”", "Barges founder on the Yellow River: ‘not one or two in ten’ survive"),
    (656, 36708, "count", "《隋书·经籍志》见存四部", "Book of Sui bibliography, extant"),
]

# David Pierce, The Survival of American Silent Feature Films: 1912–1929 (CLIR & Library of Congress, 2013).
FILMS_TOTAL = 10919                       # p. 1
FILMS_FORMS = [("完整 · 原版 35 毫米", "Complete, original 35 mm", 1575), ("完整 · 外国版 35 毫米", "Complete, foreign-release 35 mm", 768),
               ("完整 · 仅小格式", "Complete, small gauge only", 406), ("残缺", "Incomplete", 562), ("完全失传", "Completely lost", 7608)]  # pp. 1, 26, 60
FILMS_FOREIGN_ONLY = (886, 210)           # p. 58: survive only in foreign-release versions; of those repatriated
# Table 1, p. 41: studio, surviving copies that came from the studio, from elsewhere, lost
FILMS_STUDIOS = [
    ("Paramount", 156, 205, 861), ("Universal", 8, 252, 690), ("Fox Film", 66, 70, 683), ("First National", 33, 87, 294),
    ("R-C / FBO", 2, 123, 324), ("Metro", 53, 56, 285), ("Pathé", 0, 121, 257), ("Vitagraph", 2, 38, 312),
    ("MGM", 128, 23, 71), ("Goldwyn", 27, 53, 133), ("Selznick / Select", 8, 36, 146), ("Warner Bros.", 23, 44, 120),
    ("Columbia", 13, 56, 58), ("Louis B. Mayer", 11, 3, 23), ("Kalem", 1, 1, 19),
]

# Pew Research Center, When Online Content Disappears (17 May 2024), first chart: % of pages sampled from each year's
# Common Crawl that were no longer accessible in October 2023.
PEW = [(2013, 38), (2014, 35), (2015, 31), (2016, 30), (2017, 26), (2018, 31), (2019, 32), (2020, 27), (2021, 22), (2022, 15), (2023, 8)]
PEW_OTHER = {"all": 25, "news_pages_with_broken_link": 23, "government_pages_with_broken_link": 21, "wikipedia_pages_with_dead_reference": 54}

# Vines et al., Current Biology 24 (2014), Table 1 (read from the authors' preprint, arXiv 1312.5670):
# year, data reported lost, extant but not shared, received. 516 papers in all; only informative replies count here.
VINES = [(1991, 4, 1, 1), (1993, 7, 0, 1), (1995, 7, 2, 6), (1997, 2, 3, 4), (1999, 1, 0, 6), (2001, 4, 0, 8),
         (2003, 2, 0, 11), (2005, 1, 0, 13), (2007, 4, 1, 16), (2009, 5, 6, 12), (2011, 0, 7, 23)]

# 顾实《汉书艺文志讲疏》(Commercial Press 1924; Shanghai Guji reprint 1987). His own two tables of the books still extant,
# 见存六艺今古文表 (p. 95) and 见存百家真伪书表 (pp. 247-251), transcribed by eye from the page images and matched to
# this study's (class, title). 士礼 stands in both columns of the first table: 礼古经 (old script) and 经 (new script).
def _titles(s):
    return [(cls, t) for cls, names in (part.split(":") for part in s.split()) for t in names.split(",")]


GUSHI = {
    "classics": _titles("易:易经,古杂 尚书:尚书古文经,尚书传,周书 诗:毛诗,毛诗故训传 礼:礼古经,礼经,礼记,周官经,军礼司马法 "
                        "春秋:春秋古经,春秋经,左氏传,公羊传,谷梁传,国语,战国策 论语:鲁,孔子三朝 孝经:孝经,尔雅,小尔雅,弟子职 小学:别字"),
    "genuine": _titles("儒家:晏子,子思,曾子,公孙尼子,孟子,孙卿子,陆贾,贾谊,桓宽盐铁论,刘向所序,扬雄所序 道家:鬻子,筦子,老子邻氏经传,庄子,黄帝铭 "
                       "法家:商君,慎子,韩子 名家:公孙龙子 墨家:墨子 纵横家:苏子 杂家:吕氏春秋,淮南内,东方朔 "
                       "赋:屈原赋,宋玉赋,庄夫子赋,贾谊赋,枚乘赋,司马相如赋,淮南王赋,淮南王群臣赋,上所自造赋,刘向赋,王褒赋,司马迁赋,扬雄赋,孙卿赋 "
                       "歌诗:高祖歌诗,泰一杂甘泉寿宫歌诗,宗庙歌诗 兵权谋:吴孙子兵法 兵形势:尉缭 形法:山海经 医经:黄帝内经"),
    "forged": _titles("道家:文子,关尹子,列子 名家:尹文子 赋:太常蓼侯孔臧赋"),
    "doubtful": _titles("道家:太公,鹖冠子 名家:邓析 杂家:伍子胥 歌诗:汉兴以来兵所诛灭歌诗,出行巡狩及游歌诗,李夫人及幸贵人歌诗,吴楚汝南歌诗,邯郸河间歌诗,黄门倡车忠等歌诗 "
                        "兵权谋:吴起,庞煖 天文:图书秘记 历谱:许商算术,杜忠算术 经方:神农黄帝食禁"),
}

# Repositories outside Britain among those in Kestemont's English table.
ENGLISH_ABROAD = ("Copenhagen, Danish Royal Library", "Dublin, Trinity College", "Naples, Biblioteca Nazionale", "New Haven, Beinecke Library",
                  "New York, Pierpont Morgan Library", "Philadelphia, Rosenbach Foundation", "Princeton University Library",
                  "San Marino, Huntington Library", "Tokyo, Takamiya")

# Alkwai, Nelson & Weigle, ACM TOIS (2017), Table XXVIII: share of crawled URIs with at least one archived copy.
ALKWAI = [("英语", "English", 137950, 99384), ("阿拉伯语", "Arabic", 297742, 158904), ("丹麦语", "Danish", 99019, 35539), ("韩语", "Korean", 7965, 2614)]

# The seven manuscript sets of the Siku quanshu (四库全书), 1782–1787 (standard accounts).
SIKU = [("文渊阁", "Wenyuan", "北京紫禁城", "Forbidden City, Beijing", "kept", "1949 年运台，今在台北故宫", "Moved to Taiwan in 1949; now in Taipei"),
        ("文溯阁", "Wensu", "沈阳", "Shenyang", "kept", "今在甘肃省图书馆", "Now in the Gansu Provincial Library"),
        ("文源阁", "Wenyuan (Summer Palace)", "北京圆明园", "Old Summer Palace", "lost", "1860 年英法联军焚毁圆明园", "Burned with the palace by British and French troops, 1860"),
        ("文津阁", "Wenjin", "承德避暑山庄", "Chengde", "kept", "今在国家图书馆", "Now in the National Library of China"),
        ("文宗阁", "Wenzong", "镇江金山寺", "Zhenjiang", "lost", "1853 年毁于太平天国战事", "Destroyed in the Taiping war, 1853"),
        ("文汇阁", "Wenhui", "扬州", "Yangzhou", "lost", "1853 年毁于太平天国战事", "Destroyed in the Taiping war, 1853"),
        ("文澜阁", "Wenlan", "杭州", "Hangzhou", "part", "1861 年散失，后经丁氏兄弟搜救与补抄", "Scattered in 1861; partly recovered and recopied")]

# Yongle dadian (永乐大典): 22,937 juan in 11,095 volumes; about 400 volumes survive (Xinhua, 4 March 2023: under 4%).
YONGLE = {"volumes": 11095, "juan": 22937, "now": 414}

# Excavated manuscripts and the Book of Han: does the catalogue list them? yes / maybe / no, with why.
# Yinqueshan tomb 1 (excavated 1972) and Mawangdui tomb 3 (1973). The judgements are this study's and meant to be argued with.
TOMBS = [
    ("y", "晏子", "Yanzi", "yes", "儒家《晏子》八篇", "Yanzi, 8 chapters (Confucians)"),
    ("y", "尉缭子", "Wei Liaozi", "yes", "兵形势、杂家均著录", "Listed under military and miscellaneous writers"),
    ("y", "六韬", "Six Secret Teachings", "yes", "道家《太公》", "Part of Taigong (Daoists)"),
    ("y", "孙子兵法", "Sunzi", "yes", "《吴孙子兵法》", "Art of War of Sunzi of Wu"),
    ("y", "孙膑兵法", "Sun Bin", "yes", "《齐孙子》", "Sunzi of Qi"),
    ("y", "地典", "Di Dian", "yes", "兵阴阳《地典》", "Di Dian (military yin-yang)"),
    ("y", "唐勒", "Tang Le", "maybe", "整理者疑非唐勒作，或为宋玉赋", "Editors doubt it is Tang Le’s; maybe Song Yu’s"),
    ("y", "守法守令等十三篇", "Laws and ordinances (13 chapters)", "no", "书目中找不到对应", "Nothing corresponds"),
    ("y", "论政论兵诸篇", "Essays on government and war", "maybe", "或散在诸家，无从认定", "May belong anywhere"),
    ("y", "阴阳时令占候诸书", "Calendrical and divination texts", "maybe", "书目同类很多，对不上具体书", "Many like it, none certain"),
    ("y", "相狗方", "Judging dogs", "maybe", "形法有《相六畜》", "Cf. Judging the Six Domestic Animals"),
    ("y", "作酱法", "Making sauces", "no", "书目不收", "Not the kind of book listed"),
    ("m", "周易", "Changes", "yes", "《易经》", "The Changes classic"),
    ("m", "老子（甲、乙本）", "Laozi", "yes", "道家有《老子》经传注说", "Laozi with commentaries (Daoists)"),
    ("m", "易传诸篇", "Commentaries on the Changes", "maybe", "部分与《系辞》相同", "Partly like the received Appended Phrases"),
    ("m", "黄帝四经", "Four Classics of the Yellow Emperor", "maybe", "《黄帝四经》，比定有争议", "Identification disputed"),
    ("m", "九主等佚书", "Nine Rulers and other lost texts", "maybe", "或与《伊尹》有关", "Perhaps related to Yi Yin"),
    ("m", "五行", "Five Conducts", "maybe", "或属《子思》一派", "Perhaps of the school of Zisi"),
    ("m", "战国纵横家书", "Letters of the Warring States strategists", "maybe", "内容与《苏子》《战国策》相涉", "Overlaps with Su Qin material"),
    ("m", "春秋事语", "Narratives of the Spring and Autumn", "no", "书目无此书", "Not listed"),
    ("m", "丧服图", "Mourning chart", "no", "书目无此书", "Not listed"),
    ("m", "刑德", "Punishment and Virtue", "maybe", "五行有《刑德》七卷", "Cf. Punishment and Virtue, 7 scrolls"),
    ("m", "五星占", "Planetary divination", "maybe", "天文有五星占书数种", "Several planet books are listed"),
    ("m", "天文气象杂占", "Omens of sky and weather", "maybe", "同类很多，对不上", "Many like it, none certain"),
    ("m", "阴阳五行", "Yin-yang and Five Phases", "maybe", "同类很多，对不上", "Many like it, none certain"),
    ("m", "出行占", "Travel divination", "no", "书目无此书", "Not listed"),
    ("m", "木人占", "Figurine divination", "no", "书目无此书", "Not listed"),
    ("m", "相马经", "Judging horses", "maybe", "形法有《相六畜》", "Cf. Judging the Six Domestic Animals"),
    ("m", "宅位宅形图", "House-siting charts", "maybe", "形法有《宫宅地形》", "Cf. Siting of Palaces and Houses"),
    ("m", "足臂十一脉灸经", "Eleven vessels of arms and legs", "no", "书目无此书", "Not listed"),
    ("m", "阴阳十一脉灸经", "Eleven yin-yang vessels", "no", "书目无此书", "Not listed"),
    ("m", "脉法与死候", "Vessel methods and death signs", "no", "书目无此书", "Not listed"),
    ("m", "五十二病方", "Recipes for fifty-two ailments", "no", "经方十一家无此名", "Not among the recipe books"),
    ("m", "却谷食气", "Giving up grain", "maybe", "或属神仙家", "Perhaps among the immortality arts"),
    ("m", "导引图", "Exercise chart", "maybe", "神仙有《黄帝杂子步引》", "Cf. Yellow Emperor’s Pacing and Stretching"),
    ("m", "养生方与杂疗方", "Nurturing-life and assorted recipes", "no", "书目无此书", "Not listed"),
    ("m", "胎产书", "Book of childbirth", "no", "书目无此书", "Not listed"),
    ("m", "十问、合阴阳等房中书", "Texts on the arts of the bedchamber", "maybe", "房中八家，对不上具体书", "Eight schools listed, none certain"),
    ("m", "杂禁方", "Charms", "no", "书目无此书", "Not listed"),
]
