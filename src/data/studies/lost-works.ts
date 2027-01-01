/**
 * The lost-works study: how much of what was written is gone, which parts, and whether the web loses things the
 * way manuscripts did. Counts come from lost-works-data.json, which tools/lost/build.py writes from the sources.
 */
import type { DotGroup, Study, Tone } from "../research";
import D from "./lost-works-data.json";

const C = (zh: string, en: string, n: number, tone: Tone): DotGroup => ({ code: { zh, en }, n, tone });
const H = D.han, T = H.total, R = H.rates;
const pct = (x: number) => Math.round(x * 100);
const bie = D.sui.cats.find((c) => c.zh === "别集")!;
const union = D.kestemont.find((r) => r.key === "union")!;
const lost = T.n - T.now - T.disputed - T.dug;

export const lostWorks: Study = {
  slug: "lost-works",
  field: "social",
  topic: "sources",
  date: "2027-01-01",
  cover: { scene: "gv-rules", tone: "gray" },
  coverLabel: {
    zh: "一卷摊开的竹简缺了一支，两道编绳空荡荡地穿过虚线画出的缺口。",
    en: "An unrolled bamboo-slip scroll with one slip missing, two binding cords crossing a dashed outline.",
  },
  pages: ["overview", "download"],
  crowd: "folk",
  title: {
    zh: "失传了多少：一份两千年前的书单、几千页抄本和打不开的网址",
    en: "How much is lost: a two-thousand-year-old book list, medieval manuscripts and dead links",
  },
  dek: {
    zh: `汉朝皇家藏书总目里有 ${T.n} 部书，今天能读到的只有 ${T.now} 部。能不能从留下来的东西里算出丢掉了多少？两千年前的书和今天的网页，是不是按同一套规律消失？`,
    en: `Of ${T.n} titles in the Han imperial library’s catalogue, ${T.now} can still be read. Can what survives tell us how much is gone, and did books two thousand years ago vanish by the same rules as web pages today?`,
  },
  period: { zh: "公元前 26 年—2026 年", en: "26 BC – 2026" },
  hero: [
    { text: { zh: `汉代书单上的 ${T.n} 部书，今天还能读到 ${T.now} 部。`, en: `Of ${T.n} books on the Han list, ${T.now} can still be read.` }, from: { zh: "汉书·艺文志", en: "Book of Han, bibliography" } },
    { text: { zh: `头六百多年，每百年丢掉约 ${pct(R.per_century1)}%；之后一千三百多年，每百年约 ${(R.per_century2 * 100).toFixed(1)}%。`, en: `About ${pct(R.per_century1)}% went each century for the first six hundred years, about ${(R.per_century2 * 100).toFixed(1)}% a century since.` }, from: { zh: "两次清点", en: "Two counts" } },
    { text: { zh: `《隋志》著录和注出的个人文集共 ${bie.stated![1]} 部，唐初朝廷书库里只有 ${bie.stated![0]} 部。`, en: `Of ${bie.stated![1]} individual collections the Sui bibliography lists or notes, the Tang court library held ${bie.stated![0]}.` }, from: { zh: "隋书·经籍志", en: "Book of Sui, bibliography" } },
    { text: { zh: `中世纪的骑士与英雄叙事，估计至多还有 ${pct(union.works)}% 的作品、${pct(union.docs)}% 的抄本在世。`, en: `At most about ${pct(union.works)}% of medieval tales of chivalry and heroes survive, and ${pct(union.docs)}% of their manuscripts.` }, from: { zh: "像数物种一样", en: "Counted like species" } },
    { text: { zh: "2013 年存在的网页，十年后有 38% 打不开了。", en: "Ten years on, 38% of the web pages of 2013 no longer load." }, from: { zh: "皮尤研究中心，2024", en: "Pew Research Center, 2024" } },
  ],
  intro: {
    before: { zh: "公元前 26 年起，刘向父子校理皇家藏书，记下了", en: "From 26 BC, Liu Xiang and Liu Xin catalogued the imperial library and listed" },
    count: String(T.n),
    after: { zh: "部书。今天能读到的，是其中很小一部分。", en: "books. Only a small part of them can be read today." },
    tail: { zh: "下面从这份书单说起。", en: "The story starts from that list." },
  },
  dots: {
    caption: { zh: `每个点是一部书：《汉书·艺文志》按书名拆出的 ${T.n} 条。`, en: `Each dot is one book: the ${T.n} titles of the Book of Han’s bibliography.` },
    unit: "部",
    key: [
      { tone: "olive", label: { zh: "传世或部分传世", en: "Transmitted, wholly or partly" } },
      { tone: "sky", label: { zh: "靠出土重见", en: "Recovered by excavation" } },
      { tone: "gray", label: { zh: "有同名书，真伪存疑", en: "A book of the name, disputed" } },
      { tone: "clay", label: { zh: "佚", en: "Lost" } },
    ],
    groups: [C("传世", "Transmitted", T.now, "olive"), C("出土", "Excavated", T.dug, "sky"), C("存疑", "Disputed", T.disputed, "gray"), C("佚", "Lost", lost, "clay")],
  },
  findings: [
    {
      id: "list",
      more: "han",
      title: { zh: "传下来的很偏：经书两成，占卜历算几乎全没了", en: "What survives leans one way: a fifth of the classics, almost none of the divination books" },
      deck: [],
      body: [{ zh: `六艺类留下约 ${pct(H.by[0].now / H.by[0].n)}%，术数类 ${H.by[4].n} 部只剩《山海经》。被官学和读书人一直抄的书留得下来；换代就过时的实用书，即使当年可能抄得不少，也没有传下来。`, en: `About ${pct(H.by[0].now / H.by[0].n)}% of the classics survive; of ${H.by[4].n} books on calendars and divination, only the Classic of Mountains and Seas. Books that schools and readers kept copying lasted; practical books superseded by the next generation did not.` }],
    },
    {
      id: "rates",
      more: "time",
      title: { zh: "大部分丢失发生在最初几百年", en: "Most of the loss came in the first few centuries" },
      deck: [],
      body: [{ zh: `到 656 年《隋书·经籍志》时，${T.n} 部里只剩 ${T.held656} 部有著录；从那以后到今天，又丢了 ${T.held656 - T.now} 部。`, en: `By 656, when the Book of Sui’s bibliography was compiled, ${T.held656} of ${T.n} were still recorded; since then only ${T.held656 - T.now} more have gone.` }],
    },
    {
      id: "unseen",
      more: "count",
      title: { zh: "“没见过的”能估出下限，不能估准", en: "The unseen can be bounded from below, not measured" },
      deck: [],
      body: [{ zh: `复算中世纪抄本的生态学估计，结果与论文一致；可只要抽掉一部分抄本，估出的原有作品数就明显变少。它只能当下限。`, en: `The ecologists’ estimate for medieval manuscripts recomputes exactly; yet take away some of the manuscripts and the estimated original shrinks. It is a lower bound.` }],
    },
    {
      id: "copies",
      more: "even",
      title: { zh: "复本分得匀、分开放，活下来的就多", en: "Spread copies evenly and keep them apart, and more survives" },
      deck: [],
      body: [{ zh: `法语叙事作品若把抄本平均分配，按单件存活率算应当能留下 ${pct(D.kestemont[0].even)}%，而估计实际至多约 ${pct(D.kestemont[0].works)}%。四库七阁毁掉三座，分处别地的几部传了下来。`, en: `Had French narrative manuscripts been shared equally among works, about ${pct(D.kestemont[0].even)}% would have kept a copy; the estimate is that at most about ${pct(D.kestemont[0].works)}% did. Of the seven Four Treasuries sets, three were destroyed; those kept elsewhere came through.` }],
    },
    {
      id: "web",
      more: "web",
      title: { zh: "网页丢得更快，刚发布时丢得最快", en: "Web pages go faster, fastest just after publication" },
      deck: [],
      body: [{ zh: "皮尤的逐年数据用固定速率拟合得很差，用随年龄下降的丢失率拟合得好得多：熬过头几年的页面更可能继续存在。读者可以先画一条自己的曲线再看答案。", en: "Pew’s yearly figures fit a fixed rate badly and a rate that falls with age far better: pages that survive their first years tend to stay. Draw your own curve before looking." }],
    },
  ],
  method: {
    lead: { zh: "两份古代书目逐条编码和重数；中世纪抄本的公开数据自己复算；估计方法做子抽样和边界敏感性检验；网页、科研数据、无声电影用已发表的实测数。", en: "Two ancient bibliographies coded and recounted line by line; the public medieval data recomputed; the estimator tested by subsampling and by shifting the boundaries between works; published measurements for web pages, research data and silent film." },
    steps: [
      {
        title: { zh: "账本", en: "Ledgers" },
        body: [{ zh: `《汉志》拆成 ${T.n} 条，按“传世、部分、存疑、出土、佚”编码；《隋志》读出 ${D.sui.entries} 条现存书和 ${D.sui.lost} 个“梁有而亡”的书名。`, en: `The Han list split into ${T.n} titles and coded; ${D.sui.entries} held books and ${D.sui.lost} titles noted as lost read out of the Sui bibliography.` }],
      },
      {
        title: { zh: "复算", en: "Recomputation" },
        body: [{ zh: "自己写的 Chao1 和最少再抽样量估计，逐项对上论文表 1；区间按 Chao 的自助法。", en: "Our own Chao1 and minimum-sample estimators match the paper’s Table 1 item by item; intervals by Chao’s bootstrap." }],
      },
      {
        title: { zh: "检验", en: "Tests" },
        body: [{ zh: "抽掉抄本看估计怎样缩水；改变“一部作品”的界线看结果怎样移动；用出土简帛查书单漏了多少。", en: "Removing manuscripts to see the estimate shrink; moving the boundary of “a work”; checking the book list against excavated texts." }],
      },
    ],
  },
  avail: { line: { zh: "编码表、复算结果和所有派生数据可以下载", en: "The coding tables, the recomputation and every derived figure can be downloaded" } },
  caveat: {
    zh: "《汉志》存佚编码和出土文本对应是本研究的判断，下载表给出理由（直接按佚处理的条目除外）。中世纪估计只覆盖叙事文学，且是存世率的上限。换算成“每百年”“半数年限”假定段内均匀丢失。协助本研究的 AI 助手是 Anthropic 公司的产品。",
    en: "Coding what survives of the Han list and matching excavated texts are this study’s judgements; the download gives the reasons (titles simply counted as lost have none). The medieval estimates cover narrative literature only and are upper bounds on survival. Per-century and half-life figures assume even loss within a period. The AI assistant that helped with this study is Anthropic’s product.",
  },
  closing: { statement: { zh: "丢失从来看得见的少。想知道丢了什么，先要有人列过清单。", en: "Loss is mostly invisible. To know what has gone, someone must first have made a list." }, links: [] },
};
