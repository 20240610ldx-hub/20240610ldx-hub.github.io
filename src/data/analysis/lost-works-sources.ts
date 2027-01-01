/**
 * The footnotes of the lost-works study, numbered in the order the report first cites them.
 * `read` says how far each source was read; the study's download page prints the same list.
 */
import type { Lang } from "../../i18n/ui";

export interface Source {
  url: string;
  zh: string;
  en: string;
}
const ws = (t: string) => `https://zh.wikisource.org/wiki/${encodeURI(t)}`;

export const SOURCES: Source[] = [
  { url: ws("漢書_(維基文庫點校本)/卷030"), zh: "班固《汉书》卷三十《艺文志》。维基文库点校本，2026 年 12 月 31 日读取全文。", en: "Ban Gu, Book of Han, chapter 30, the bibliography. Wikisource edition, read in full on 31 December 2026." },
  { url: ws("隋書_(維基文庫點校本)/卷32"), zh: "《隋书》卷三十二至三十五《经籍志》。维基文库点校本，全文逐行处理。", en: "Book of Sui, chapters 32–35, the bibliography. Wikisource; processed line by line." },
  { url: "https://zh.wikipedia.org/wiki/%E9%A9%AC%E7%8E%8B%E5%A0%86%E5%B8%9B%E4%B9%A6", zh: "出土简帛篇目：中文维基百科“马王堆帛书”“银雀山汉简”（2026 年 12 月 31 日读取）；海昏侯《论语·智道》见新华网日文版 2026 年 4 月 15 日报道（读摘要）。《地典》、北大简《周驯》未核原整理本。", en: "Contents of the excavated finds: Chinese Wikipedia on the Mawangdui and Yinqueshan manuscripts (read 31 December 2026); Xinhua’s Japanese service, 15 April 2026, on the Zhidao chapter from the Haihun tomb (summary only). Di Dian and the Peking University Zhou Xun were not checked against their editions." },
  { url: ws("隋書_(維基文庫點校本)/卷49"), zh: "《隋书》卷四十九《牛弘传》，上表请开献书之路。维基文库点校本，读相关段落。", en: "Book of Sui, chapter 49, biography of Niu Hong, with the memorial asking for books. Wikisource; the passage read." },
  { url: "https://doi.org/10.1111/j.1467-9469.2009.00638.x", zh: "Chao, A. (1984). Scandinavian Journal of Statistics 11: 265–270（估计式经下列论文转引）；Chao, A. 等 (2009). Ecology 90: 1125–1133（最少再抽样量）。两篇原文未读，公式按 Kestemont 补充材料。", en: "Chao, A. (1984), Scandinavian Journal of Statistics 11: 265–270, and Chao et al. (2009), Ecology 90: 1125–1133. Neither read in the original; the formulae are as given in Kestemont’s supplement." },
  { url: "https://doi.org/10.1126/science.abl7655", zh: "Kestemont, M.、Karsdorp, F.、de Bruijn, E.、Driscoll, M.、Kapitan, K. A.、Ó Macháin, P.、Sawyer, D.、Sleiderink, R.、Chao, A. (2022). Forgotten books. Science 375: 765–769。读安特卫普大学机构库的作者版全文，表 1 见第 9–10 页。", en: "Kestemont, M., Karsdorp, F., de Bruijn, E., Driscoll, M., Kapitan, K. A., Ó Macháin, P., Sawyer, D., Sleiderink, R. and Chao, A. (2022). Forgotten books. Science 375: 765–769. Author’s version in the University of Antwerp repository, read in full; Table 1 is on pp. 9–10." },
  { url: "https://github.com/mikekestemont/forgotten-books", zh: "论文的代码与数据仓库（CC BY-SA 4.0），读 datasets/master 下的七张表。", en: "The paper’s code and data (CC BY-SA 4.0); the seven spreadsheets under datasets/master." },
  { url: "https://gwern.net/doc/statistics/survival-analysis/2022-kestemont-supplement.pdf", zh: "Kestemont 等 (2022) 的补充材料：方法、表 S1、S2 与语料说明。读全文（第三方转存）。", en: "Supplementary materials to Kestemont et al. (2022): methods, Tables S1–S2 and the corpora. Read in full (a third-party copy)." },
  { url: "https://www.clir.org/pubs/reports/pub158/", zh: "Pierce, D. (2013). The Survival of American Silent Feature Films: 1912–1929. CLIR 与美国国会图书馆。用到第 1、21–30、41、57–60 页。", en: "Pierce, D. (2013). The Survival of American Silent Feature Films: 1912–1929. CLIR and the Library of Congress. Pages 1, 21–30, 41 and 57–60." },
  { url: "https://zh.wikipedia.org/wiki/%E5%9B%9B%E5%BA%93%E5%85%A8%E4%B9%A6", zh: "《四库全书》七阁的下落与禁毁书约 3,100 种：通行记载，见中文维基百科“四库全书”（2026 年 12 月 31 日读取）。", en: "The fates of the seven Siku sets and the figure of some 3,100 banned works: standard accounts, as in Chinese Wikipedia (read 31 December 2026)." },
  { url: "https://english.news.cn/20230304/3f1f5f28c6f24b5b916d79a384f8c996/c.html", zh: "《永乐大典》：册卷数与现存数量见新华社 2023 年 3 月 4 日英文报道；1875、1894 年的数字见英文维基百科“Yongle Encyclopedia”。", en: "The Yongle encyclopedia: size and survivors from Xinhua, 4 March 2023; the figures for 1875 and 1894 from English Wikipedia." },
  { url: "https://www.loebclassics.com/display/LCL504/2008/volume.xml", zh: "欧里庇得斯：Loeb 古典丛书《残篇》卷的说明（约 90 部中存 18 部）；“精选本”与字母序剧目见英文维基百科“Euripides”。", en: "Euripides: the Loeb Classical Library’s note on the fragments (18 of ‘ninety or so’ survive); the select and alphabetical plays from English Wikipedia." },
  { url: "https://arxiv.org/abs/1312.5670", zh: "Vines, T. H. 等 (2014). The availability of research data declines rapidly with article age. Current Biology 24: 94–97。读作者预印本，分年计数见表 1。原始数据在 Dryad（10.5061/dryad.q3g37），本研究未取到。", en: "Vines, T. H. et al. (2014). The availability of research data declines rapidly with article age. Current Biology 24: 94–97. Authors’ preprint; yearly counts in Table 1. The raw file at Dryad (10.5061/dryad.q3g37) was not obtained." },
  { url: "https://zh.wikipedia.org/wiki/%E6%88%BF%E5%B1%B1%E7%9F%B3%E7%B6%93", zh: "房山石经：缘起与刻造经过见中文维基百科“房山石经”“静琬”（2027 年 1 月 1 日读取）；现存 14,278 块见北京旅游网日文版（读摘要）。", en: "The Fangshan stone sutras: their origin and carving from Chinese Wikipedia (read 1 January 2027); the count of 14,278 slabs from the Japanese site of Visit Beijing (summary only)." },
  { url: "https://www.pewresearch.org/data-labs/2024/05/17/when-online-content-disappears/", zh: "Chapekis, A.、Bestvater, S.、Remy, E.、Rivero, G. (2024). When Online Content Disappears. Pew Research Center，2024 年 5 月 17 日。读全文，逐年数据读自图 1。", en: "Chapekis, A., Bestvater, S., Remy, E. and Rivero, G. (2024). When Online Content Disappears. Pew Research Center, 17 May 2024. Read in full; yearly figures from the first chart." },
  { url: "https://www.cs.odu.edu/~mweigle/papers/alkwai-tois17-preprint.pdf", zh: "Alkwai, L. M.、Nelson, M. L.、Weigle, M. C. (2017). Comparing the archival rate of Arabic, English, Danish, and Korean language web pages. ACM TOIS 36(1)。读作者预印本的摘要与表 XXVIII。", en: "Alkwai, L. M., Nelson, M. L. and Weigle, M. C. (2017). Comparing the archival rate of Arabic, English, Danish, and Korean language web pages. ACM TOIS 36(1). Authors’ preprint: abstract and Table XXVIII." },
];

export const cite = (lang: Lang) => SOURCES.map((s) => `<a href="${s.url}" rel="noopener">${s[lang]}</a>`);
