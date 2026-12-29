/** The report follows contacts, not a synthetic section made from unrelated sites. Source keys are shared with
 * the three CSVs; the figures its { slot } blocks ask for are in components/dig. */
import type { Lang } from '../../i18n/ui';
import type { Analysis, Block } from './types';
import type { AnalysisLayout } from './layout';
import { kaifeng as study } from '../studies/kaifeng';

const sources = [
  ['M', 'https://img.dpm.org.cn/Uploads/File/2019/11/25/u5ddbb7e042505.pdf', '孟凡人，《北宋东京开封府城的形制布局》，《故宫学刊》，2008 年。外城与水门见第 348–352 页，西门北古马道见第 355 页，州桥见第 369–370 页。早期勘探与试掘据此综述。', 'Meng Fanren, The layout of Northern Song Dongjing, 2008 (PDF, Chinese). A review of the early surveys and trials. Outer wall and water gates, pp. 348–352; old ramp, p. 355; Zhou Bridge, pp. 369–370.'],
  ['H', 'https://www.chnmus.net/ch/information/dynamic/details.html?id=510172655053866677', '秦莹莹记刘春迎讲座《揭秘开封城下城》，河南博物院，2014 年。六城名单取自“开封城下城概述”。', 'Qin Yingying, Henan Museum, 2014. The overview in this account of a lecture by Liu Chunying supplies the list of six.'],
  ['D', 'https://www.kfdsw.com/index/detail/id/254.html', '《开封地方文化全书》“战国时期魏国大梁城”，开封党史方志网 2025 年刊载。地望、范围和埋深均为推测。', 'Kaifeng local cultural encyclopaedia, entry on Daliang, posted in 2025. The location, extent and burial depth are estimates.'],
  ['J', 'https://finance.sina.cn/2025-04-23/detail-ineuctzu3188328.d.html', '国家文物局，景龙门发掘项目介绍，2025 年，新浪转载。取内城北墙和楼台两处文字。', 'National Cultural Heritage Administration, Jinglong Gate project, 2025, via Sina. See the inner north wall and the platform.'],
  ['G', 'https://www.hnswwkgyjy.cn/NewsView.php?News_ID=604', '葛奇峰，《北宋东京城顺天门遗址》，2018 年。链接为河南省文物考古研究院原站。读到转存文本，用原站检索摘录核对门道和路土；未能直连原站，未取得 2019 年《华夏考古》简报全文。', 'Ge Qifeng, Shuntian Gate, 2018. The link is to the Henan institute. A copy was checked against indexed passages on the gates and roads. Direct access to the original site and full access to the 2019 journal report were unavailable.'],
  ['W', 'https://www3.xinhuanet.com/culture/20230213/5d258763114b46fa84b6fc98f657c805/c.html', '王三营，《考古重现北宋东京州桥》，《人民日报》2023 年 2 月 11 日第 8 版，新华网转载。桥与石壁的断代经过。', 'Wang Sanying on excavating and dating Zhou Bridge, People’s Daily, 11 February 2023, p. 8, via Xinhua.'],
  ['B', 'https://www.gulou.gov.cn/kfsglqwz/c00173/pc/content/content_1889528367726137344.html', '《开封州桥：再现汴京繁华盛景》，开封市鼓楼区政府网站，2023 年。北侧石壁尺寸据文中王三营介绍。', 'Gulou District, Kaifeng, 2023. Measurements of the north facing as reported by Wang Sanying.'],
  ['K', 'https://www.kankanews.com/detail/xMwLGXbWvQD', '毛睿、马越，州桥及附近汴河遗址项目报道，看看新闻，2023 年。东侧探方的河堤、河底与西侧探方的桥面分列。', 'Mao Rui and Ma Yue on Zhou Bridge and the Bian, Knews, 2023. The eastern channel excavation is distinguished from the western bridge excavation.'],
  ['F', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7048742/?report=classic', 'Storozum 等，开封 1642 年黄河洪水的地质考古证据，Scientific Reports 10，3765（2020）。表 1、图 3–9 和讨论。', 'Storozum et al., Geoarchaeological evidence of the AD 1642 Yellow River flood that destroyed Kaifeng, Scientific Reports 10, 3765 (2020). Table 1, figures 3–9 and discussion.'],
];

const sections = [
  ['trench', '外城西墙', '隔着一堵墙，宋代在多深的地方？', 'The outer wall', 'How far down is the Song dynasty?'],
  ['daliang', '从大梁数起', '到大梁门北边找大梁', 'Daliang', 'Looking for Daliang at Daliang Gate'],
  ['gates', '城墙与城门', '一堵墙先后属于两座城', 'Walls and gates', 'One wall belonged to two cities in turn'],
  ['bridge', '州桥与汴河', '桥是明代的，海马是宋代的', 'Zhou Bridge', 'A Ming bridge and a Song sea horse'],
  ['floods', '两场洪水', '翻倒的陶器里，也存了一段地层', 'Two floods', 'An overturned pot held a section of its own'],
];

const report = (lang: Lang): Analysis => {
  const zh = lang === 'zh';
  const t = (cn: string, en: string) => (zh ? cn : en);
  const downloadHref = zh ? '/research/kaifeng/download/' : '/en/research/kaifeng/download/';
  const heading = (i: number) => ({ h: sections[i][zh ? 2 : 4], id: sections[i][0] });

  const blocks: Block[] = [
    { h: t('一把尺子够吗', 'Is a measuring tape enough?'), id: 'why' },
    t('在开封，顺着今天的中山路走，走的是北宋御街的方向。隔着脚下的路面和泥沙，州桥还在原来的过河处。既然在街上能认出从前的路，往下挖，能不能把从前的城一座座数出来？', 'Follow Zhongshan Road through Kaifeng today and you are walking in the direction of the Northern Song imperial avenue. Under the street and the silt, Zhou Bridge still marks the crossing. If you can pick out an old road by walking down a modern one, can you count the cities by digging down?'),
    t('先把“六座”这个数放在一边。去城西，只找一座，北宋东京。', 'Set the number six aside for a moment. Go west and look for just one city: Dongjing, the Northern Song capital.'),
    heading(0),
    t('外城西墙南段，考古队开了一条东西长 46 米的探沟，编号 T1。沟横穿城墙。墙顶只剩 4 米宽，往下越来越宽，到墙脚有 34.2 米。两边各有十二三层堆积。', 'On the southern stretch of the outer city’s west wall the excavators opened trench T1, running 46 metres from east to west. It cut right across the wall. Only four metres of its width survived at the top. At the foot it spread to 34.2 metres. Twelve or thirteen layers had built up on either side.'),
    t('站在墙外往下量，<b>约 8 米</b>开始见到宋代文化层。换到墙内，得量到<b>近 11 米</b>。', 'Stand outside the wall and the first Song deposits appear <b>about 8 metres</b> below ground. Move to the inside and it takes <b>nearly 11 metres</b> to reach them.'),
    { slot: 'wall' },
    t('要是墙里墙外各掉了一枚宋钱，能不能顺着钱把两边连起来？翻到探沟东侧的第九层，这里真有宋钱，也有宋砖。一起出土的还有明代的钱和瓷片。发掘者把这一层归在明代。', 'Could a Song coin on either side help match the layers? Look at the ninth layer east of the wall. There really were Song coins there, and bricks too. Alongside them lay Ming coins and pottery sherds. The excavators assigned the layer to the Ming.'),
    t('这让人少走两条弯路。<b>钱的年纪未必是土的年纪。埋得深浅也要看从哪儿起量。</b>两把尺子分别立在发掘时墙内外的地表上。单凭这两个读数，算不出宋代地面哪边高出多少。', 'Two distinctions matter here. <b>A coin can be older than the earth around it. A depth depends on where the measure starts.</b> Both measurements began at the ground surface on their own side of the wall. By themselves they cannot tell us how much higher one side stood in Song times.'),
    heading(1),
    t('河南博物院记下的一场讲座，从战国魏都大梁一直数到清代开封。五代和北宋的东京合算一座，明清开封却算两座。元代没有单列。', 'In a lecture recorded by Henan Museum, the count runs from Daliang, capital of Wei during the Warring States period, to Qing Kaifeng. Dongjing counts once for the Five Dynasties and the Northern Song together. Ming and Qing Kaifeng count separately. The Yuan gets no entry to itself.'),
    { slot: 'cities' },
    t('开封今天的西门恰好叫大梁门。门北有条登城的马道。这里有一份难得的记录，写了一直往下追到生土的经过。', 'The west gate of present-day Kaifeng happens to be called Daliang Gate. By an old ramp just north of it, an unusually useful account follows the wall all the way down to natural soil.'),
    t('到地下 3 米，记的是明清西墙，两朝写在一起。接下来，<b>从 3 米到 11 米，同是一段北宋内城西墙。</b>上部内侧还见得到包墙的青砖，下部钻探只见夯土。到了底下，一层砖瓦，再有夯土和砖瓦。地下 11 至 11.4 米这段，辨认出唐汴州西墙的基础。', 'At three metres the record names the Ming and Qing west wall, the two periods together. <b>From three to eleven metres, the account follows a single wall of the Northern Song inner city.</b> Small facing bricks survived high on its inner side. Probes lower down found rammed earth. At the base came brick and tile, then more rammed earth and another bed of brick and tile. Between 11 and 11.4 metres the investigators identified the foundations of Tang Bianzhou’s west wall.'),
    t('再往下就是生土。', 'Then came natural soil.'),
    { slot: 'core' },
    t('地方史说，魏都大梁可能与今城部分重叠，位置偏西北。常见的“地下 12 至 14 米”，在《开封地方文化全书》里明写着是推测。要让这个数落在图上，至少得有一处标得出位置的探孔，还得知道孔里的东西凭什么能定为大梁。这里缺的正是这一步。', 'Local history places Daliang a little to the north-west, partly overlapping the present city. The often repeated 12 to 14 metres is expressly an estimate in Kaifeng’s local cultural encyclopaedia. To put that number on a section we would need a location for a borehole and a reason to assign what it intercepted to Daliang. That link is missing.'),
    heading(2),
    t('换到景龙门，反倒可以同时指给人看唐代的汴州和北宋的东京。', 'At Jinglong Gate, by contrast, you can point to Tang Bianzhou and Northern Song Dongjing at the same time.'),
    t('指的是同一段夯土。', 'You would be pointing at the same stretch of rammed earth.'),
    t('考古人员把墙身和附近的地层剖开，判断这段北墙晚唐就开始筑了。它原来守着汴州，后来成了五代、北宋东京的内城北墙。工匠不断修补增筑。北宋晚期重修景龙门，开基槽又挖掉了旧墙东段的一部分。', 'Cutting through the wall and the deposits beside it, archaeologists dated the start of work to the late Tang. Bianzhou’s northern defence became the north wall of Dongjing’s inner city. Builders repaired it and added to it. When they rebuilt Jinglong Gate late in the Northern Song, their foundation trench cut into its eastern stretch.'),
    { slot: 'platform' },
    t('发掘区北部还剩下一座楼台的台基，平面像个 T 字。到南端看，北宋晚期的台基压着旧墙。走到北端，台基又成了下面的那一件，上面是金代皇城的北墙。发掘者写的“金南京”，就是名单里的金代汴京，指开封。', 'North of the gate, the surviving base of a building is shaped like a T. At its south end, the late Northern Song base lies over the old wall. Walk to its north end and the base is now the lower feature, beneath the north wall of the Jin imperial enclosure. The excavation calls this city Nanjing, the Jin southern capital. Like Bianjing in the list, that name here means Kaifeng.'),
    t('这里能排出先后，却画不出一条铅直线同时穿过图里的两处接缝。', 'The order is clear. But no single vertical line passes through both contacts in the drawing.'),
    { h3: t('门不在了，路还在', 'The gate went, the road stayed') },
    t('外城西边的顺天门又叫新郑门。后周的迎秋门只有一条门道，北宋工匠在旧基上夯土，修成了三条门道。后来城门废弃，人照旧从这里走。葛奇峰记述，元、明、清的路土一层接着一层，叠了五米多。名单上跳过去的元代，在路上看得见。', 'In the western outer wall, Shuntian Gate was also known as Xinzheng Gate. Its Later Zhou predecessor, Yingqiu, had a single passage. Northern Song builders rammed earth on its foundations and made three. People still passed this way after the gate fell out of use. Ge Qifeng describes more than five metres of successive road deposits from the Yuan, Ming and Qing. The Yuan, skipped in the list, appears in the road.'),
    { slot: 'gate' },
    heading(3),
    t('顺着御街往南走，汴河横在面前。州桥接上了两截御街。宋人写过桥边刻在石头上的海马和云。等到 2021 年，考古队把桥面大半清理出来，摆在眼前的却是明代的桥。', 'Going south down the imperial avenue, you would have come to the Bian River. Zhou Bridge joined the two ends of the road. A Song writer described the sea horses and clouds carved into the stone by the bridge. By 2021, when most of the paving was exposed, the excavators were looking at a Ming bridge.'),
    t('青石板上覆着明末洪水留下的淤泥。砖砌的拱券、大量使用的白石灰，都把年代指向明代。王三营回忆，当时已经有人主张停下来。', 'Late Ming flood silt covered the paving slabs. The brick arch and liberal use of white lime pointed to a Ming rebuilding. Wang Sanying recalls that there were calls to stop digging.'),
    t('他们往旁边挪了挪。', 'The team moved sideways.'),
    t('在桥东北角，向外撇出的砖砌翼墙接上河岸。顺着明代补砌的砖壁往下清，石头上先露出牡丹、卷草，接着是云和一只独角兽的头。等到整匹海马露出来，前后还有两只飞鹤。', 'At the north-east corner, the flared brick wing of the bridge met the riverbank. Below a Ming brick repair the team found stone. Peonies and scrolls appeared first, then clouds and the head of a beast with one horn. When the whole sea horse emerged, it had a crane flying ahead and another behind.'),
    { slot: 'crossing' },
    t('看起来像宋人写的，还得排除明代照样重刻的可能。河里疏浚过，靠水一面的泥沙已不管用。考古队转到石壁背面，剖开夯土，找到的瓷片没有一片晚于宋代。再看石块上的编码，拿雕法和巩义宋陵的石刻比对，才把雕饰定在北宋。', 'A match with a Song description did not rule out a Ming copy. Dredging had disturbed the silt on the river side. The team looked behind the facing instead. In the rammed earth they found no pottery later than the Song. They examined the masons’ marks and compared the carving with sculpture at the imperial tombs in Gongyi before assigning the reliefs to the Northern Song.'),
    t('桥东还有一组数。按 2023 年的项目报道，东侧探方里唐宋河堤距地表 9.5 至 10 米，河底最深处 14.5 米。<b>那是从地面量到河底，不是从水面量到河底。</b>更不能把这条河底线一直画到西边的明桥底下。', 'The 2023 project coverage gives another pair of measurements. East of the bridge the Tang–Song banks lay 9.5 to 10 metres below ground. The deepest part of the bed was 14.5 metres down. <b>That measure starts at the ground, not at the water surface.</b> Nor can the bed be drawn straight through to the Ming bridge in the western excavation.'),
    { h3: t('城墙上有个缺口', 'A gap in the wall') },
    t('跟着汴河往东出城。勘探在外城东墙找到约 35 米宽的缺口，外面还有一道围护的遗迹，由此推测这里是东水门。西墙土城村南也有个约 25 米宽的缺口，推测是西水门。勘探量到的是缺口，给缺口安上名字还要另找根据。', 'Follow the Bian out of town to the east. Surveyors found a gap about 35 metres wide in the outer wall, with traces of an enclosure beyond. They proposed it as the east water gate. A gap about 25 metres across south of Tucheng on the west wall is a candidate for the west water gate. Measuring a gap is one thing. Putting a name to it takes another line of evidence.'),
    heading(4),
    t('一场洪水只持续很短的时间，留下的泥沙却能帮人对照相隔很远的几处遗址。', 'A single flood can leave traces that help archaeologists match deposits at distant sites.'),
    t('论文里编号 S3 的一处院落，发掘时找到一件翻倒的陶器。洪水带来的泥沙进了陶器，到今天还能看出一层一层。另一处叫新街口，屋倒了，墙塌了，院子里留下一块写着崇祯十年的木匾。那是 1637 年，离明末那场大水还有五年。', 'At the site numbered S3 in the paper the excavators found a ceramic vessel on its side. Inside it the sediment left by the flood still lay in distinct beds. At Xinjiekou, among collapsed houses and walls, a courtyard yielded a wooden plaque dated to the tenth year of the Chongzhen reign. That was 1637, five years before the flood.'),
    t('回到新郑门。宋代的外城门，到了明代已经在城外。这里的水在路上切出一道沟，底下是沙，上面填着偏红的粉砂。研究者在沟的上下取样测年，结合瓷片和史料，判断它很可能是 1642 年那场洪水冲出来的。', 'Return to Xinzheng. The Song gate now stood outside the Ming perimeter. Water cut a channel through old road surfaces. At the bottom lay sand, with reddish silt above it. Samples from below and above the cut, together with ceramics and historical accounts, led the researchers to attribute it to the flood of 1642.'),
    { slot: 'sites' },
    t('过了将近两百年，新郑门一带已有清代人家。1841 年的大水把院落埋了。明城墙以内的四处，研究者都没有辨认出这样明确的一层。', 'Nearly two centuries later, families were living at Xinzheng. The flood of 1841 buried their courtyards. At none of the four sites inside the Ming perimeter could the researchers identify an equally clear deposit from that event.'),
    t('在同一处，水有时把东西盖住，有时又把旧路连同路底下的土一起冲走。拿水患的次数去数开封的城，也会数错。', 'At one place water could cover a courtyard, or scour away a road and the earth beneath it. Counting floods would give us the wrong count of cities too.'),
    { h: t('再走几步', 'A few steps farther'), id: 'limits' },
    t('开封城下有没有城？有。能不能在一个地方，把名单上的六座城从头到尾看一遍？<b>这九份材料里，找不到这样一处。</b>', 'Are there cities beneath Kaifeng? Yes. Is there one place to see all six in order? <b>Not in the nine sources examined here.</b>'),
    t('想看金墙压着宋台基，去台基北端。想看宋台基压着更早的墙，往南走。要找宋人写的海马，离开桥面，转到河岸。', 'To see a Jin wall over a Song platform, go to the north end. To see the platform over an older wall, walk south. To find the sea horses described in the Song, step off the bridge and turn to the bank.'),
    t(`三十九条记录排在<a href="#setup">后面一节</a>，每条注明从哪里量起、出自哪份材料。<a href="${downloadHref}">下载页</a>有三张中英对照的表。`, `All thirty-nine records are laid out <a href="#setup">in the next section</a>, each with its starting point and its source. Three bilingual tables are on the <a href="${downloadHref}">download page</a>.`),
    { h: t('附录：九份材料', 'Appendix: Nine sources'), id: 'sources' },
    t('代号与下载表、三十九条记录相同。M 采用刊页页码，PDF 阅读器显示的页数少 341。J 是发掘项目介绍，不是完整简报。', 'The keys match the download tables. For M subtract 341 from the printed page to get the PDF page. J is a project account, not a full excavation report.'),
    { list: sources.map(([id, url, cn, en]) => `<a href="${url}" rel="noopener"><b>${id}</b> · ${t(cn, en)}</a>`) },
  ];
  return {
    title: study.title[lang],
    dek: t('一条探沟穿过宋代的城墙。墙里、墙外，考古队找到了两个不同的深度。', 'One trench crossed a Song city wall. On either side, the excavators found a different depth.'),
    date: t('2026 年 12 月', 'December 2026'),
    minutes: zh ? 11 : 12,
    blocks,
    notes: [],
  };
};

const layout = (lang: Lang): AnalysisLayout => {
  const zh = lang === 'zh';
  return {
    intro: 'why',
    patterns: zh
      ? [
          '同一条探沟里，城墙外约 8 米见到宋代文化层，城墙内要到近 11 米。两个数各从自己那边的地面量起。',
          '常说的“大梁在地下 12 至 14 米”是推测。今天西门北边一直探到生土，最深见到的是唐代的墙基。',
          '唐代汴州的北墙，后来成了北宋东京内城的北墙。名单里没有的元代，留在顺天门五米多厚的路土里。',
          '州桥挖出来的拱桥是明代的。北宋的海马刻在桥边的河岸上，石壁顶端离地面约 6.8 米。',
          '1642 年的大水在五处剖面都认得出来。1841 年的，只在明城外的新郑门认得出来。',
        ]
      : [
          'In one trench, Song deposits begin about 8 m down outside the city wall and nearly 11 m down inside it. Each figure starts at the ground on its own side.',
          'The familiar “12 to 14 metres” for Daliang is an estimate. North of today’s west gate the record runs down to natural soil, and the oldest thing in it is a Tang footing.',
          'The north wall of Tang Bianzhou became the north wall of the Song inner city. The Yuan, missing from the list, survives in more than five metres of road at Shuntian Gate.',
          'The arch dug up at Zhou Bridge is Ming. The Song sea horses are carved on the bank beside it, the top of the facing about 6.8 m below ground.',
          'The flood of 1642 can be made out at all five sections. That of 1841 can be made out only at Xinzheng, outside the Ming wall.',
        ],
    findings: sections.map((row) => ({ id: row[0], h: row[zh ? 2 : 4] })),
    after: ['limits'],
    appendix: ['sources'],
    setupPlacement: 'back',
    setupTitle: zh ? '三十九条记录，从哪里量起' : 'Thirty-nine records, and where each one starts',
    setup: [
      study.method.lead[lang],
      { slot: 'tags' },
      { h3: zh ? '开头那张图，哪些有根据' : 'What the opening picture rests on' },
      zh
        ? '切开的土里，西门北的城墙、外城西墙和两侧的宋代堆积、瓮城的两层路、明代桥拱、宋代石壁、河床、东墙缺口的夯土，都摆在记录写明的深度上。它们实际相距几公里，图里为了看得见才排到一起，中间的土层和器物是画上去的。'
        : 'In the cut earth, the walls north of the west gate, the outer wall with the Song deposits on either side, the two roads in the barbican, the Ming arch, the Song facing, the riverbed and the rammed earth in the east wall stand at the depths on record. They lie kilometres apart and are set side by side only so that they can be seen. The layers and objects between them are drawn in.',
      zh
        ? '地上的六片街市都是想象：镜头不动，每朝的房屋、树木和行人按一般样式摆放，不对应任何一处发掘。清、明、宋、唐的地面取某一处的读数，金代的深度没有查到，大梁的取地方史的推测。两场大水的水位和沙层厚薄也只是示意。'
        : 'The six streets above it are imagined. The eye stays put while houses, trees and people of a general type for each period take their places; none corresponds to an excavation. The Qing, Ming, Song and Tang ground levels each borrow a reading from one site. None was found for the Jin, and Daliang’s is the local history’s estimate. Water levels and silt thickness in the two floods are only indicated.',
      ...study.method.steps.flatMap((step): Block[] => [{ h3: step.title[lang] }, ...step.body.map((p) => p[lang])]),
      zh
        ? '论文 F 图 9c 纵轴是相对于平均海平面的高程。图注另述现代地表以下的深浅，两者不能混读。洪水对照图仅采用五个点对两场洪水的判读。图中的地点按编号排列，点间距离没有地理含义。'
        : 'The vertical axis of F, figure 9c, is elevation above mean sea level. Its caption separately discusses depth below the modern surface. Our comparison shows only the identification of the two floods at five sites. The site order follows the paper’s numbering and carries no distance information.',
    ],
    authors: [
      zh
        ? '选题、核查与写作：Dongxu Lee。资料检索、双语初稿和制图脚本借助了 AI 助手，文中的判断由作者负责。'
        : 'Topic, verification and writing: Dongxu Lee. An AI assistant helped with the search, bilingual draft and illustration scripts. The judgements are the author’s own.',
    ],
  };
};

export const kaifeng: Record<Lang, Analysis> = { zh: report('zh'), en: report('en') };
export const kaifengLayout: Record<Lang, AnalysisLayout> = { zh: layout('zh'), en: layout('en') };
