/**
 * Works, grouped by the intelligence cycle: collect → verify → judge → present.
 * Every user-facing string is bilingual. Featured works get a detail page; archive works link out or nowhere.
 *
 * Privacy rules (see private/content-strategy.md): internship and client work is anonymised —
 * no company, client, city or real data. Private repositories are never linked.
 */
import type { Lang } from "../i18n/ui";

export type L = Record<Lang, string>;
/** A body block: a paragraph, or a bullet list. */
export type Block = string | string[];
export type Stage = "collect" | "verify" | "judge" | "present";

export interface Section {
  id: string;
  title: L;
  body: Record<Lang, Block[]>;
  image?: { file: string; width: number; height: number; alt: L; caption: L };
  example?: { caption: L; rows: Record<Lang, string[][]> };
}

export interface Work {
  slug: string;
  stage: Stage;
  /** Position in the featured set (1 = first). Featured works get a detail page. */
  featured?: number;
  period: string;
  visibility: "public" | "private";
  title: L;
  summary: L;
  role?: L;
  context?: L;
  stack: string[];
  links?: { label: L; href: string }[];
  lede?: L;
  sections?: Section[];
  /** What the collage cover shows (alt text where the cover stands alone). */
  coverLabel?: L;
}

export const STAGES: { id: Stage; n: string; name: L; desc: L; /** the stage page's "aim" paragraph */ aim: L }[] = [
  {
    id: "collect",
    n: "01",
    name: { zh: "采集", en: "Collect" },
    desc: {
      zh: "把散在公开渠道里的信号收进来：稳定、去重，每一条都能回到原始页面。",
      en: "Bring in signals scattered across public sources — reliably, without duplicates, each traceable to the page it came from.",
    },
    aim: {
      zh: "采集最怕的不是漏掉一条，而是漏了却不知道：爬虫崩了、登录过期了，结果看上去只是“今天很平静”。所以我做的采集系统都把“没有新内容”和“没采到”分开记，来源失联就报出来；频率刻意压低，宁可慢一点，也要长期跑得住。",
      en: "The worst failure in collection is not a missed item but a miss nobody notices: a crashed crawler or an expired login looks like a quiet day. So my collectors record “nothing new” separately from “could not fetch”, and a source that goes dark is reported. Request rates stay deliberately low; slower is fine if it keeps running.",
    },
  },
  {
    id: "verify",
    n: "02",
    name: { zh: "核验", en: "Verify" },
    desc: {
      zh: "让每个结论都能对照原文：引文、数据和运行状态，都经得起回查。",
      en: "Make every claim checkable against its source — citations, data and runtime state alike.",
    },
    aim: {
      zh: "核验要回答两件事：眼前这个结果，现在还成立吗？它的出处还找得到吗？NovaLab 让过期的输出自己亮出来，溯源让写下的每一段都能召回原文；拿不准的地方，比如文献的年份，就标成“待核”，而不是替读者猜一个。",
      en: "Verification asks two things of any result: does it still hold, and can its source still be found? NovaLab makes stale output show itself; ClaimMap lets every paragraph recall its sources. Where something can’t be confirmed — a paper’s year, say — it is marked unverified rather than guessed.",
    },
  },
  {
    id: "judge",
    n: "03",
    name: { zh: "判断", en: "Judge" },
    desc: {
      zh: "把判断做成可检查的流程：标准写在明处，失效的边界也写在明处。",
      en: "Turn judgment into a process you can inspect, with the criteria stated — and the limits stated too.",
    },
    aim: {
      zh: "判断最难检查，因为它常常只是一个“感觉”。我的做法是把它拆开：先排除什么、再权衡什么，每条原则带着出处，正反两方都要说话，最后标出这套思路会在哪里失灵。采不采纳，仍然由人决定。",
      en: "Judgment is the hardest step to check, because it often arrives as a feeling. I take it apart: what to rule out first, what to weigh after, a citation for every principle, a case made for and against, and a note on where the reasoning breaks down. Whether to act on it stays with a person.",
    },
  },
  {
    id: "present",
    n: "04",
    name: { zh: "呈现", en: "Present" },
    desc: {
      zh: "把结论交到人手里。排版、交互和画面，决定一条情报会不会被读到。",
      en: "Hand the conclusion to a person. Typography, interaction and image decide whether it gets read.",
    },
    aim: {
      zh: "一条没人读的情报，等于没有。呈现要做的，是让读的人愿意停下来、看得懂、找得到出处。我的习惯是先量后改：界面逐项测量、校对，画面背后的推算用测试守着——好看不能拿准确去换。",
      en: "Intelligence nobody reads might as well not exist. Presenting it means getting a reader to stop, understand, and find the source. My habit is to measure before changing anything: interfaces are measured and checked item by item, and the calculations behind an image are guarded by tests. Looking good is never paid for with accuracy.",
    },
  },
];

const gh = (repo: string) => `https://github.com/20240610ldx-hub/${repo}`;
const SOURCE: L = { zh: "源代码", en: "Source code" };

export const WORKS: Work[] = [
  // ───────────────────────────── Featured ─────────────────────────────
  {
    slug: "mind-distill-factory",
    stage: "judge",
    featured: 1,
    coverLabel: { zh: "一部翻开的线装书、一只冒着热气的青铜甗，三滴墨落在坐标纸上", en: "An open thread-bound book and a steaming bronze vessel; three ink drops fall onto graph paper" },
    period: "2026.05 — 08",
    visibility: "public",
    title: { zh: "思维蒸馏工厂", en: "Mind Distill Factory" },
    summary: {
      zh: "把思想家的材料、判断习惯与失效边界，蒸馏成可安装、可检验的 Codex Skill。",
      en: "Distils a thinker's sources, habits of judgment and blind spots into Codex Skills you can install and test.",
    },
    role: { zh: "设计与实现", en: "Design and build" },
    stack: ["Codex Skills", "Python", "Source annotation", "Evaluation"],
    links: [
      { label: SOURCE, href: gh("Mind-Distill-Factory") },
      { label: { zh: "案例：mao-chiang-wisdom-skills", en: "Case: mao-chiang-wisdom-skills" }, href: gh("mao-chiang-wisdom-skills") },
    ],
    lede: {
      zh: "历史人物的判断方式，能不能做成一件工具？可以——前提是它说得出每条原则的出处，也说得出自己会在哪里失灵。",
      en: "Can a historical figure's way of judging be made into a tool? It can — provided it can cite where each principle comes from, and say where it breaks down.",
    },
    sections: [
      {
        id: "problem",
        title: { zh: "拿同一道难题试两次", en: "One dilemma, two readings" },
        body: {
          zh: ["标准测试集里有一道选择题。一个机会稳定，成长慢，另一个风险大，却可能打开新局面。可以把它分别交给两位思想家的 Skill，遮住名字和名言，看看还能不能分辨出两套判断方法。", "比如，一份回答先问你能承受几个月没有收入，另一份先问这个机会能不能用两周试做。前者在找承受损失的底线，后者在找降低试错成本的办法。即使最后都建议你留下，判断过程也有差别。这是一个示例，实际评测还要回查各自的依据。"],
          en: ["One test asks you to choose between a steady job with slow growth and a risky opportunity that could open doors. Give it to two Skills, hide the names and quotations, and see whether you can still tell their reasoning apart.", "Imagine one asks how long you can go without income. The other asks whether you could try the new role for two weeks. One tests how much loss you can absorb, the other how cheaply you can experiment. Both might advise staying. In an evaluation I would still need to check the sources behind each approach."],
        },
      },
      {
        id: "approach",
        title: { zh: "把判断写进一个文件", en: "A decision process in one file" },
        image: {
          file: "skill-anatomy.svg", width: 1180, height: 560,
          alt: { zh: "SKILL.md 的结构图，决策框架与来源、表达和盲区的关系", en: "The decision framework, sources, voice and blind spots around SKILL.md" },
          caption: { zh: "安装时只需要一个 SKILL.md。回看一次回答时，可以从它采用的原则一路查回材料。", en: "One SKILL.md is installed. To review an answer, follow the principle it used back to the source." },
        },
        body: {
          zh: [
            "工厂把蒸馏拆成七个阶段，产出由校验脚本把关。每个 Skill 都包含同样六个模块：",
            [
              "过滤链式的决策框架：先排除什么，再权衡什么",
              "带出处的原则：每一条都能回到原始文献",
              "推理模式：旧经验怎样迁移到新问题上",
              "表达基因：用八个维度描述语气与措辞",
              "盲区：这个人物在历史上反复犯过的错",
              "来源档案：用了哪些材料，没用哪些",
            ],
          ],
          en: [
            "The factory splits distillation into seven stages, with a validation script guarding the output. Every Skill carries the same six modules:",
            [
              "A filter-chain decision framework: what to rule out first, what to weigh after",
              "Principles with citations, each traceable to a primary source",
              "Reasoning patterns: how old experience carries over to new problems",
              "Expression DNA: eight dimensions of tone and phrasing",
              "Blind spots: the mistakes this figure made again and again",
              "Provenance: which materials were used, and which were not",
            ],
          ],
        },
      },
      {
        id: "evaluation",
        title: { zh: "哪一部分值得打分", en: "What deserves a score?" },
        body: {
          zh: [
            "我还会追问一段生平经历。回答里，哪些是当事人做过的事，哪些是后人的解释，哪些是模型把旧经验搬到今天的推演？三者混在一起，一句很有说服力的建议就可能变成一段伪史。",
            "这类问题放进固定的 12 轮对话。另有一组“灵魂十问”，每道题都在新会话里单独问。譬如，一个人一生最坚持的原则，在哪件事上恰好被他自己违背了？这一组保留问答原文，留给人读。",
          ],
          en: [
            "I also ask for an episode from the person's life. Can the answer separate the event, a later interpretation and the model’s application to a job offer today? Blur those distinctions and convincing advice can turn into invented history.",
            "A fixed 12-turn conversation tests distinctions like these. A separate set of ten questions starts a fresh session for each answer. Where did the person break the very principle they defended most fiercely? I keep these exchanges for readers to judge.",
          ],
        },
        image: {
          file: "runtime-evaluation-loop.svg", width: 1220, height: 520,
          alt: { zh: "评测流程分为标准对话和单独阅读的十问两路", en: "Evaluation branches into a scored dialogue and ten independent readings" },
          caption: { zh: "上方的标准对话生成评分表。下方的十问即使答得动人，也不会给总分加分。", en: "The upper path produces the scorecard. Even a moving answer on the lower path earns no extra points." },
        },
      },
      {
        id: "limits",
        title: { zh: "它不做什么", en: "What it won't do" },
        body: {
          zh: ["它不替人做决定。Skill 给出的，是某种思路放到眼前问题上的推演，并标出它可能出错的地方；采不采纳，由使用者判断。"],
          en: ["It does not decide for you. A Skill shows how one way of thinking would play out on your problem and marks where it is likely to be wrong. Whether to act on it is your call."],
        },
      },
      {
        id: "result",
        title: { zh: "结果", en: "Where it stands" },
        body: {
          zh: ["工厂已经产出苏轼、张居正、林肯、张学良等人物的 Skill。其中一组近现代政治人物的 Skill 以 mao-chiang-wisdom-skills 公开，在 GitHub 上获得两百余颗星。"],
          en: ["The factory has produced Skills for Su Shi, Zhang Juzheng, Abraham Lincoln, Zhang Xueliang and others. One set, covering two modern Chinese political leaders, is public as mao-chiang-wisdom-skills and has passed 200 stars on GitHub."],
        },
      },
    ],
  },
  {
    slug: "procurement-intelligence",
    stage: "collect",
    featured: 2,
    coverLabel: { zh: "算盘、罗盘与一叠账页；坐标纸上散落的墨点里，只有三个被朱砂圈出", en: "An abacus, a compass and a stack of ledger sheets; of the ink dots on graph paper, only three are circled in red" },
    period: "2026",
    visibility: "private",
    title: { zh: "政企采购情报系统", en: "Public Procurement Intelligence" },
    summary: {
      zh: "每天清晨读完公开的采购与政策公告，只把值得跟进的线索送到销售手里。",
      en: "Reads the day's public procurement and policy notices before dawn, and hands sales only the leads worth following.",
    },
    role: { zh: "实习 · 架构与实现", en: "Internship · architecture and build" },
    context: { zh: "某 AI 公司内部系统", en: "Internal system at an AI company" },
    stack: ["Python", "Scheduled collection", "Local LLM serving", "Rules + model grading"],
    lede: {
      zh: "这是我在一家 AI 公司实习时做的系统。需求文档写得很完整，但我读完认为其中有三处会让系统悄悄失效——后来大部分设计，都来自对这三处的修正。",
      en: "I built this during an internship at an AI company. The requirements were thorough, but I found three places where they would let the system fail quietly. Most of the design came from fixing those three.",
    },
    sections: [
      {
        id: "morning",
        title: { zh: "早上六点，先看哪一条", en: "What to read first at 6 a.m." },
        body: {
          zh: ["假设今天只有一条标题平平的“档案管理系统升级”。点开采购意向，正文里有两项要求，扫描件识别和跨库检索。只搜标题里的“人工智能”，这条线索就丢了。我希望销售读完第一行就知道，为什么值得打开原公告。"],
          en: ["Imagine a single notice titled “Records system upgrade”. Inside, the buyer asks for scanned text recognition and search across archives. A title filter for “AI” would miss both. The first line of the brief should tell a salesperson why the original is worth opening."],
        },
        example: {
          caption: { zh: "晨报节选示意 · 内容与来源均为虚构", en: "Illustrative morning brief · fictional notices and sources" },
          rows: {
            zh: [["信号", "晨报摘要", "下一步"], ["采购意向", "档案系统升级，需识别扫描件并跨库检索", "回查原文"], ["甲站", "已检查，无新增公告", "例行检查"], ["乙站", "列表读取失败，新增数量未知", "排查故障"]],
            en: [["Signal", "Brief", "Next step"], ["Intent", "Records upgrade with OCR and cross-archive search", "Read the notice"], ["Source A", "Checked, no new notices", "Regular check"], ["Source B", "List unavailable, count unknown", "Check the job"]],
          },
        },
      },
      {
        id: "problem",
        title: { zh: "三个问题", en: "Three problems" },
        body: {
          zh: [
            [
              "静默失败。原规则要求没有商机时输出“今日无重大商机”。可爬虫崩溃、IP 被封、网站改版，也都会表现成“今天很平静”。",
              "发现得太晚。原方案只盯招标公告，等文件挂出，技术参数往往已经定了。更早的采购意向和后续的中标结果都被漏掉了。",
              "召回与精确搞反。原文追求“少而准”。可误报的代价是销售多看两分钟，漏报的代价可能是一个大项目；而且真实的标题很少直接写“智能体”。",
            ],
          ],
          en: [
            [
              "Silent failure. The spec said to report “no major leads today” when nothing matched. A crashed crawler, a blocked IP or a redesigned site would all look like a quiet day.",
              "One step late. It watched only tender notices. It missed earlier statements of intent. By the time a tender appears, the technical requirements are often fixed. Award results were not watched at all.",
              "Recall and precision reversed. The spec asked for fewer, more accurate items. But a false positive costs a salesperson two minutes, while a miss can cost a large project — and real titles rarely say “AI agent” outright.",
            ],
          ],
        },
      },
      {
        id: "approach",
        title: { zh: "从采购意向追到中标结果", en: "From intent to award" },
        body: {
          zh: [
            "从公告到晨报，要经过采集、归一化、判定和分发四步。",
            [
              "采集层把“没有新公告”和“没采到”分开记录。任何一个来源失联，都会写进日报，而不是被当成空结果。",
              "监控范围向前延到采购意向，向后延到中标结果：在参数写定之前进场，也能复盘最后是谁中标。",
              "判定层偏向召回，宁可多送一条；由本地部署的大模型分级，并写下理由。每条线索都附原公告链接。",
              "每天 06:00 批量运行，结果送到销售日常使用的消息渠道。",
            ],
          ],
          en: [
            "Four layers: collection, normalisation, judgment, distribution.",
            [
              "Collection records “no new notices” separately from “could not fetch”. A source that goes dark shows up in the daily report instead of passing as an empty result.",
              "Coverage moves earlier, to procurement intentions, and later, to award results — arrive before the requirements are written, and review who won.",
              "Judgment leans toward recall: better one lead too many. A locally deployed model grades each lead and writes down why. Every lead links to the original notice.",
              "The batch runs at 06:00 every day and lands in the messaging channel sales already use.",
            ],
          ],
        },
      },
      {
        id: "limits",
        title: { zh: "它不做什么", en: "What it won't do" },
        body: {
          zh: ["它只处理公开发布的采购与政策信息，不替销售做跟进决定。出于保密，这里不展示单位名称、地区与真实数据。"],
          en: ["It reads only publicly published procurement and policy notices, and it does not decide what sales should pursue. Out of confidentiality, organisations, regions and real data are left out of this page."],
        },
      },
    ],
  },
  {
    slug: "novalab",
    stage: "verify",
    featured: 3,
    coverLabel: { zh: "一架浑仪、一排算筹，坐标纸上一条阶梯线自左上流向右下", en: "An armillary sphere and a row of counting rods; a stepped line runs down a sheet of graph paper" },
    period: "2026.10",
    visibility: "public",
    title: { zh: "NovaLab", en: "NovaLab" },
    summary: {
      zh: "本地优先的反应式科研笔记本：改了上游，下游自动标为过期；原始数据永不离开本机。",
      en: "A local-first reactive notebook: change something upstream and everything downstream is marked stale. Raw data never leaves the machine.",
    },
    role: { zh: "设计与实现", en: "Design and build" },
    stack: ["Tauri", "React 19", "TypeScript", "Python kernel", "MCP"],
    links: [{ label: SOURCE, href: gh("novalab") }],
    lede: {
      zh: "笔记本最常见的错，是屏幕上的输出和内存里的变量早就对不上了。我想让旧结果留在屏幕上，方便比较，也让人一眼看出哪些数字已经不能引用。",
      en: "The most common notebook bug is an output that no longer matches what is in memory. I wanted to keep the old output for comparison while making it clear which numbers were no longer safe to cite.",
    },
    sections: [
      {
        id: "stale",
        title: { zh: "屏幕上的 10.0 还能用吗", en: "Can I still use 10.0?" },
        body: {
          zh: ["演示笔记本只有三个单元。第一格录入各地人口，第二格按地区求和，第三格打印最大值。第一格里，沈阳的两条演示数据是 9.1 和 1.9，加起来应当是 11.0。最下面却还写着 10.0。"],
          en: ["The demo has three cells. The first enters population data, the second sums it by county, and the third prints the largest total. The two demo entries for Shenyang, 9.1 and 1.9, add up to 11.0. The output still says 10.0."],
        },
        image: {
          file: "nova-stale.webp", width: 1440, height: 900,
          alt: { zh: "三个 Python 单元标有 stale，底部仍显示上次的最大值 10.0", en: "Three stale Python cells with the previous maximum of 10.0 still visible" },
          caption: { zh: "沿单元编号往下看，stale 标记一直传到打印结果的第三格。", en: "Follow the stale labels next to the cell numbers all the way down to the print statement." },
        },
      },
      {
        id: "review",
        title: { zh: "让改动停在确认之前", en: "Reviewing a proposed edit" },
        body: {
          zh: ["另一轮演示里，助手建议把合计值保留一位小数，还给结果起了个名字。第二处看起来只是整理代码，第一处却可能影响后面的比较。把它们并排摊开，才能决定要不要接受这次修改。"],
          en: ["In another run the assistant rounds the totals to one decimal place and names the resulting series. The name helps readability, but rounding can change a later comparison. I want to see both changes before accepting the edit."],
        },
        image: {
          file: "nova-diff.webp", width: 1440, height: 900,
          alt: { zh: "第二格的红绿代码对照，附接受和拒绝按钮", en: "Red and green code comparison in cell two with Accept and Reject controls" },
          caption: { zh: "右侧多了 round(1)。建议仍在等待确认，原代码保留在左侧。", en: "The proposed round(1) appears on the right. The original stays on the left while approval is pending." },
        },
      },
      {
        id: "approach",
        title: { zh: "依赖关系与数据边界", en: "Dependencies and data previews" },
        body: {
          zh: [
            [
              "反应式内核：从每个单元的语法树里提取定义与引用，建成依赖图。改动一个单元，下游即标为过期，可以级联重跑、只做标记，或者先问一句。",
              "Agent 修错闭环：报错被自动捕获，生成修复建议，以行内的红绿 diff 呈现；按 Tab 采纳并重跑。Agent 的改动永远先暂存，不直接写入。",
              "隐私硬边界：发给模型的只有代码、报错、依赖图、变量结构和极小的数据预览。预览在桥接层被硬截断在 4KB——靠代码，而不是靠提示词自觉；界面上看得到每一次外发。",
              "模型解耦：可以接任意云端或本地模型；用离线模型时，可以完全断网运行。",
            ],
          ],
          en: [
            [
              "A reactive kernel: definitions and references are extracted from each cell's syntax tree into a dependency graph. Edit one cell and everything downstream is marked stale — rerun the cascade, only mark it, or ask first.",
              "An agent fix loop: a traceback becomes a suggested fix shown as an inline diff. Tab accepts and reruns. Agent edits are always staged, never written directly.",
              "A hard privacy boundary: only code, tracebacks, the graph, variable schemas and a tiny preview ever leave the process. Previews are cut at 4 KB in the bridge — by code, not by asking the model nicely — and every outbound call is visible in the UI.",
              "Any model: cloud or local providers. With an offline model it runs with the network unplugged.",
            ],
          ],
        },
      },
      {
        id: "limits",
        title: { zh: "它不做什么", en: "What it won't do" },
        body: {
          zh: ["它不是协作平台，也不托管数据。一个标签页就是一个 .py 文件和一个内核进程；文件就是全部，可以转换为 marimo 格式，也能导出 .ipynb。"],
          en: ["It is not a collaboration platform and hosts no data. One tab is one .py file and one kernel process. The file is the whole story; it converts to marimo and exports to .ipynb."],
        },
      },
    ],
  },
  {
    slug: "claimmap",
    stage: "verify",
    featured: 4,
    coverLabel: { zh: "一棵古松，枝间别着几张空白纸签，朱红丝线把纸签连回树干", en: "An old pine with blank slips pinned among its branches, red threads tying each slip back to the trunk" },
    period: "2026.11",
    visibility: "private",
    title: { zh: "溯源 ClaimMap", en: "ClaimMap" },
    summary: {
      zh: "面向大学生的文献研究与写作工具：每个专题长成一棵三维红杉，每篇论文是一片叶子，写到哪里，就能回到哪里的原文。",
      en: "A literature research and writing tool for students. Each topic grows into a 3D redwood, each paper is a leaf, and every paragraph you write can go back to its sources.",
    },
    role: { zh: "设计与实现", en: "Design and build" },
    context: { zh: "软件创新大赛参赛作品", en: "Software innovation competition entry" },
    stack: ["Python", "React", "three.js", "Vite", "Playwright"],
    lede: {
      zh: "写论文时最先丢掉的，是“这句话出自哪里”。溯源把相关度、引用关系和原文片段一直摆在眼前，写到哪一段，就召回哪一段的出处。",
      en: "The first thing lost when writing a paper is where a sentence came from. ClaimMap keeps relevance, citations and source passages in view, and recalls the right sources for the paragraph you are writing.",
    },
    sections: [
      {
        id: "tree",
        title: { zh: "五篇论文，三根树枝", en: "Five papers on three branches" },
        body: {
          zh: ["拿“铝合金薄壁多腔防撞梁”这个专题试一遍。左栏列了五篇文章，篇名里的“薄壁”“吸能”“弯曲”来回出现。把它们放到树上，就能先按研究方向挑一根枝，再决定读哪篇。"],
          en: ["Take a small collection on thin-walled aluminium crash beams. The same terms keep turning up in the five titles on the left. On the tree I can choose a line of research before choosing a paper."],
        },
        image: {
          file: "claim-tree.webp", width: 1500, height: 680,
          alt: { zh: "五篇文献在三维红杉上分为三支，左栏为论文清单", en: "A five-paper reading list alongside a redwood with three labelled branches" },
          caption: { zh: "枝头的 2、2、1 是各支的篇数。树下的色带说明叶片与当前问题的相关程度。", en: "The branch counts are 2, 2 and 1. The colour scale below the tree indicates relevance to the question." },
        },
      },
      {
        id: "timeline",
        title: { zh: "换个角度读这五篇", en: "Reading the same set by year" },
        body: {
          zh: ["要追问哪篇在先、哪篇可能沿用了前人的办法，树冠就不够用了。切到“文脉”的年表，每条横线保留一个研究方向，叶子按年代排开。沿线找到相邻的两篇，再回到原文核对它们到底有没有相互引用。"],
          en: ["The canopy makes chronology hard to read. In the timeline each branch gets a horizontal lane and papers take their places by year. I can pick two neighbours, then check the texts to see whether one actually cites the other."],
        },
        image: {
          file: "claim-time.webp", width: 1440, height: 860,
          alt: { zh: "文脉年表把同一批叶片排在三条平行的研究分支上", en: "The five leaves arranged across three parallel research lanes in the timeline" },
          caption: { zh: "上排的红叶对应《Bending Collapse of Thin-Walled Multi-Cell Square Tubes》，也就是上一张图左栏的第一篇。", en: "The red leaf in the top lane is Bending Collapse of Thin-Walled Multi-Cell Square Tubes, first in the previous reading list." },
        },
      },
      {
        id: "approach",
        title: { zh: "从叶片回到原文", en: "From a leaf to a passage" },
        body: {
          zh: [
            [
              "叶子的颜色从淡黄到绯红，表示与研究问题的相关程度。点开一片叶子，是这篇文献的“标本页”：摘要、相关性说明、原文片段、引用与被引。",
              "“脉络”模式把最初的检索、研究分支与文章之间的关系，画成树干里的金色丝线。",
              "二维的“文脉”视图提供径向谱系与时间轴；没有注明年份的文献单独列入“年份待核”，不猜。",
              "写作时按当前段落召回原文片段，插入引注，导出 Markdown 参考文献；支持 DOI 查源与 PDF 导入。",
            ],
          ],
          en: [
            [
              "Leaf colour runs from pale yellow to crimson, by relevance to the research question. Open a leaf for the paper's specimen page: abstract, why it matters, source passages, what it cites and what cites it.",
              "Trace mode draws the path from the first search through each branch of the research to every paper as golden threads inside the trunk.",
              "A 2D view offers a radial lineage and a timeline. Papers without a known year get their own column — “year unverified” — rather than a guess.",
              "While you write, passages are recalled for the current paragraph; citations insert inline and export as a Markdown bibliography. DOI lookup and PDF import are built in.",
            ],
          ],
        },
      },
      {
        id: "craft",
        title: { zh: "画面", en: "The picture" },
        body: {
          zh: ["默认是墨线漫画画风，致敬 Moebius 的清晰线条。草原、金合欢、远处的乞力马扎罗都是真实几何，远景按距离与海拔混入天空的颜色。"],
          en: ["The default style is inked comic line, a nod to Moebius's ligne claire. The savanna, the acacias and Kilimanjaro on the horizon are real geometry, with distance and altitude blended into the sky."],
        },
      },
      {
        id: "limits",
        title: { zh: "它不做什么", en: "What it won't do" },
        body: {
          zh: ["AI 只负责解释相关性、核对论断和辅助写作，用的是你自己配置的模型服务。哪篇文献重要、论点怎么立，仍由写作者决定。"],
          en: ["AI explains relevance, checks claims and helps with drafting, using a model service you configure. Which papers matter and what the argument is remain the writer's decisions."],
        },
      },
    ],
  },
  {
    slug: "stellarview",
    stage: "present",
    featured: 5,
    coverLabel: { zh: "星图拓片、一支铜制窥管，几道同心弧线向远处展开", en: "A star-map rubbing and a brass sighting tube; concentric arcs open out into the distance" },
    period: "2026.07",
    visibility: "private",
    title: { zh: "观星 StellarView", en: "StellarView" },
    summary: {
      zh: "Stellarium 是望远镜，观星是说书人：从头顶的星空一镜到底，推到宇宙微波背景。",
      en: "Stellarium is a telescope; StellarView is a storyteller. One continuous zoom from the sky overhead to the cosmic microwave background.",
    },
    role: { zh: "设计与实现", en: "Design and build" },
    stack: ["React 19", "TypeScript", "three.js", "Vite", "Electron", "Vitest"],
    lede: {
      zh: "一座离线的桌面天文馆。它想回答的不只是“那颗星在哪里”，还有“一千年前的人，在那里看见了什么”。",
      en: "An offline desktop planetarium. It answers not only where a star is, but what people saw there a thousand years ago.",
    },
    sections: [
      {
        id: "laniakea",
        title: { zh: "拉远镜头，中心还剩什么", en: "What stays in the centre?" },
        body: {
          zh: ["在“自动旅行”里，有一段路很容易迷失方向。镜头已经远到看不清熟悉的星座，画面中央又聚起一团亮光。我把这一站的名字、尺度和进度放在画面下方，让人能停下来读一读，再接着往外走。"],
          en: ["There is a disorienting stretch in the automatic tour. Familiar constellations have disappeared and a bright knot fills the centre. I put the stop name, scale and progress below the scene so you can pause to get your bearings."],
        },
        image: {
          file: "stellar-cluster.webp", width: 1440, height: 960,
          alt: { zh: "观星的拉尼亚凯亚视图，蓝白光点密集地聚在中央", en: "Blue and white points converge in the centre of the Laniakea view" },
          caption: { zh: "拉尼亚凯亚。试着记住中央亮斑和右上方稀疏区域的明暗差别。", en: "Laniakea. Compare the bright core with the sparser field in the upper right." },
        },
      },
      {
        id: "web",
        title: { zh: "再退一步，看见空隙", en: "Pull back to see the gaps" },
        body: {
          zh: ["到了宇宙网这一站，我最想让人看见的是画面中间那块暗处。顺着右边的亮线往上看，细丝在几个地方交汇，暗处的轮廓才渐渐显出来。两张截图下方的进度条，标出了这两站在同一趟旅程里的位置。"],
          en: ["At the cosmic web stop I want the eye to settle on the dark space in the middle. Trace the bright threads up the right side. Their intersections outline the gap. The progress bar in both frames locates each stop along the same journey."],
        },
        image: {
          file: "stellar-web.webp", width: 1440, height: 960,
          alt: { zh: "宇宙网视图，右侧蓝白细丝在暗区边缘交汇", en: "Bright filaments meet along the edge of a dark region in the cosmic web view" },
          caption: { zh: "宇宙网。右侧的细丝和左侧的亮团之间，留着大片暗区。", en: "The cosmic web. A broad void separates the threads on the right from the bright mass on the left." },
        },
      },
      {
        id: "approach",
        title: { zh: "回到古人头顶的夜空", en: "Back to the historical night sky" },
        body: {
          zh: [
            [
              "多尺度旅程：头顶星空、邻近恒星、银河系、本星系群、宇宙网、宇宙微波背景，一镜到底的三维缩放。",
              "双星名体系：中国的三垣二十八宿与希腊星座并行，可以切换，可以点选查档。",
              "时光机：带岁差修正的历史回放——“那一年，北极星还不是这一颗”；SN 1054 等历史客星叠加在真实星位上，附史料原文。",
              "节气与农历：二十四节气、七十二候、定朔定气的农历，都由天文推算得出。",
            ],
          ],
          en: [
            [
              "A multi-scale journey: the sky overhead, nearby stars, the Milky Way, the Local Group, the cosmic web and the microwave background, in one continuous 3D zoom.",
              "Two sky cultures: the Chinese enclosures and lunar mansions alongside the Greek constellations — switchable, each with its own record.",
              "A time machine: historical playback with precession, so you can see the year the pole star was a different star. Guest stars such as SN 1054 sit at their true positions with the historical records.",
              "Solar terms and the lunar calendar: the 24 terms, the 72 pentads and the calendar itself are all computed astronomically.",
            ],
          ],
        },
      },
      {
        id: "verify",
        title: { zh: "怎么确认它是对的", en: "How it stays right" },
        body: {
          zh: ["星历、岁差、黄经与定朔都在项目内实现，没有依赖重型天文库；76 个测试文件守着这些推算。"],
          en: ["Ephemerides, precession, ecliptic longitude and new-moon timing are implemented in the project without a heavy astronomy library, and 76 test files guard the calculations."],
        },
      },
    ],
  },
  {
    slug: "opinion-collection",
    stage: "collect",
    featured: 6,
    coverLabel: { zh: "一卷竹简、一格格空白活字，彩色圆点流进一张表格", en: "A roll of bamboo slips and rows of blank movable type; coloured dots flow into a grid" },
    period: "2026.12",
    visibility: "private",
    title: { zh: "多平台舆情采集底座", en: "Multi-platform Opinion Collection" },
    summary: {
      zh: "九个内容平台、41 个车系，汇成一张表：统一结构、全局去重，登录状态有人值守。",
      en: "Nine platforms and 41 car models in one table: a shared schema, global deduplication, and sessions that are watched over.",
    },
    role: { zh: "设计与实现", en: "Design and build" },
    context: { zh: "为一份舆情数据需求自建", en: "Built for an opinion-data requirement" },
    stack: ["Python", "Playwright", "SQLite"],
    lede: {
      zh: "难的不是“抓下来”，而是九个平台的数据能不能放进同一张表，并且长期、稳定、低频地跑下去。",
      en: "The hard part is not fetching. It is getting nine platforms into one table, and keeping it running — steadily, slowly, for a long time.",
    },
    sections: [
      {
        id: "identity",
        title: { zh: "采到三次，应该算几条", en: "Three sightings. How many posts?" },
        body: {
          zh: ["同一篇车评可能同时出现在车系页和搜索结果里。按采集次数算，它会占两行。要是只按帖子编号去重，另一个平台碰巧也有一条同号帖子，又会把它误删。"],
          en: ["One review can surface on a model page and again in search. Counting each sighting gives it two rows. Deduplicating by post ID alone has the opposite problem when another platform uses the same number."],
        },
        example: {
          caption: { zh: "去重演示 · 虚构编号，三次采集留下两条主帖", en: "Fictional IDs · three sightings leave two posts" },
          rows: {
            zh: [["入口", "平台", "帖子编号", "入库结果"], ["车系页", "甲", "731", "新增一条"], ["搜索页", "甲", "731", "已有记录"], ["搜索页", "乙", "731", "新增一条"]],
            en: [["Entry", "Site", "Post ID", "Result"], ["Model page", "A", "731", "Added"], ["Search", "A", "731", "Existing"], ["Search", "B", "731", "Added"]],
          },
        },
      },
      {
        id: "export",
        title: { zh: "评论为什么另存一张表", en: "Why comments get their own table" },
        body: {
          zh: ["假设第一篇车评有十条回复，第二篇一条也没有。每条回复都抄一遍主帖，统计时就很容易把一篇文章算十次，也容易漏掉没人回复的那篇。交付时我把主帖和评论分开，数文章看主帖表，想读讨论再查评论表。"],
          en: ["Suppose the first review has ten replies and the second has none. Repeating the post for every reply can inflate the first review tenfold and lose the second entirely. I export posts and comments separately so readers can count posts first and look up the discussion afterwards."],
        },
      },
      {
        id: "approach",
        title: { zh: "九个平台如何对齐", en: "Aligning nine platforms" },
        body: {
          zh: [
            [
              "统一的数据结构：主帖 27 列（其中 13 列必采），评论 11 列；时间统一到东八区，IP 属地清洗到省级。",
              "全局去重：以“帖子 ID + 平台”为主键写入 SQLite，导出 UTF-8 CSV。",
              "统一调度：一条命令跑全部平台或全部车系，支持循环与演练模式。",
              "状态运维：批量探活、到期预警与续期，失效即告警，而不是悄悄采回一堆空结果。",
            ],
          ],
          en: [
            [
              "One schema: 27 columns per post (13 required) and 11 per comment, times normalised to UTC+8, IP locations cleaned to province level.",
              "Global deduplication: post ID plus platform is the primary key in SQLite, exported as UTF-8 CSV.",
              "One scheduler: a single command runs every platform or every car model, with cycle and dry-run modes.",
              "Session upkeep: batch health checks, expiry warnings and renewal. A broken session raises an alert instead of quietly returning empty results.",
            ],
          ],
        },
      },
      {
        id: "limits",
        title: { zh: "它不做什么", en: "What it won't do" },
        body: {
          zh: ["它只负责把数据稳定地收进来，不做情感分析或结论。采集频率刻意压低；需求方与具体数据不在此展开。"],
          en: ["It only brings data in, steadily; it does no sentiment analysis and draws no conclusions. Request rates are kept deliberately low. The requester and the data stay off this page."],
        },
      },
    ],
  },

  // ───────────────────────────── Archive ─────────────────────────────
  {
    slug: "dialog-transcribe",
    coverLabel: { zh: "木架上悬着一大一小两口编钟，下方展开一条写满短横的账纸", en: "Two bronze chime bells on a wooden frame; below, a ledger strip of short ink dashes unrolls" },
    stage: "collect",
    period: "2026.06",
    visibility: "public",
    title: { zh: "dialog-transcribe", en: "dialog-transcribe" },
    summary: {
      zh: "中文多人对话视频 → 结构化笔录与摘要。WhisperX 转写并区分说话人，本地大模型做角色映射与摘要。",
      en: "Chinese multi-speaker video into structured transcripts and summaries. WhisperX with speaker diarisation; a local LLM maps voices to roles and summarises.",
    },
    stack: ["WhisperX", "pyannote", "Local LLM"],
    links: [{ label: SOURCE, href: gh("dialog-transcribe") }],
  },
  {
    slug: "meeting-memory",
    coverLabel: { zh: "一面铜锣的声纹在坐标纸上荡开，流进一只装满纸条的文书匣", en: "Ripples from a bronze gong spread across graph paper into a document box of folded slips" },
    stage: "collect",
    period: "2026.11 — 12",
    visibility: "private",
    title: { zh: "iOS 会议外脑", en: "iOS Meeting Memory" },
    summary: {
      zh: "为客户做的 iOS AI 助手：会议录音离线转写，存进个人知识库，配套网关与转写服务端。",
      en: "An iOS AI assistant built for a client: meetings transcribed offline into a personal knowledge base, with its own gateway and speech server.",
    },
    context: { zh: "客户项目", en: "Client project" },
    stack: ["SwiftUI", "FastAPI", "Offline ASR"],
  },
  {
    slug: "free-stockdb",
    coverLabel: { zh: "坐标纸上一排高低不一的朱红与石绿长条，旁边叠着几枚方孔钱", en: "A row of cinnabar and malachite bars of different heights on graph paper, beside a stack of square-holed coins" },
    stage: "collect",
    period: "2026.10",
    visibility: "public",
    title: { zh: "free-stockdb", en: "free-stockdb" },
    summary: {
      zh: "A 股日 K、分钟 K 与 ETF 分钟数据的本地量化引擎：增量同步、本地缓存、复权、回测与指标计算。",
      en: "A local quant data engine for China A-share daily and minute bars and ETF minute data: incremental sync, caching, price adjustment, backtests and indicators.",
    },
    stack: ["Python"],
    links: [{ label: SOURCE, href: gh("free-stockdb") }],
  },
  {
    slug: "prisma-research-flow",
    coverLabel: { zh: "一只三棱镜把一束光分成蓝、绿、黄三道色带，旁边是半局围棋", en: "A prism splits one beam into blue, green and yellow bands, beside a go board mid-game" },
    stage: "judge",
    period: "2026.04",
    visibility: "public",
    title: { zh: "Prisma 研究流", en: "Prisma Research Flow" },
    summary: {
      zh: "Claude Code 原生的多 Agent 研究引擎：论点先行、正反对抗，把研究问题写成带表格与情景推演的智库式报告。",
      en: "A Claude Code-native multi-agent research engine: thesis-driven and adversarial, it turns a question into a think-tank report with tables and scenarios.",
    },
    stack: ["Claude Code", "Multi-agent", "Hooks"],
    links: [{ label: SOURCE, href: gh("Prisma-research-flow-V1") }],
  },
  {
    slug: "tobedone",
    coverLabel: { zh: "砚台边搁着一支笔，墨线从砚中流出、分岔成几个墨点；旁边半开一册经折装", en: "A brush rests on an inkstone; an ink line runs out and branches into dots; an accordion book lies half open" },
    stage: "judge",
    period: "2026.04",
    visibility: "public",
    title: { zh: "ToBeDone", en: "ToBeDone" },
    summary: {
      zh: "完全用自然语言搭起来的多 Agent 深度研究工作流，零代码产出研究报告。",
      en: "A multi-agent deep-research workflow built entirely in natural language — research reports with zero code.",
    },
    stack: ["Multi-agent", "Prompting"],
    links: [{ label: SOURCE, href: gh("ToBeDone") }],
  },
  {
    slug: "pilaude",
    coverLabel: { zh: "书案前立着一扇窗格，案上横一把铜尺，窗后升起一轮石青色的圆", en: "A lattice window behind a scholar's desk with a bronze ruler across it; an azurite disc rises behind the window" },
    stage: "present",
    period: "2026.10",
    visibility: "public",
    title: { zh: "Pilaude", en: "Pilaude" },
    summary: {
      zh: "Windows 优先的本地 Pi Agent 桌面工作区，界面经过逐项测量与校对。",
      en: "A Windows-first desktop workspace for the local Pi agent, with an interface measured and checked item by item.",
    },
    stack: ["React", "TypeScript", "Desktop"],
    links: [{ label: SOURCE, href: gh("pilaude") }],
  },
  {
    slug: "illustration-skills",
    coverLabel: { zh: "竹笔筒里插着三支笔，旁边一笔画成的墨圈，两块错版的色纸", en: "Three brushes in a bamboo pot, a single-stroke ink circle, and two cut-paper shapes printed out of register" },
    stage: "present",
    period: "2026.07 — 10",
    visibility: "public",
    title: { zh: "插画 Skill", en: "Illustration Skills" },
    summary: {
      zh: "给 Claude Code 与 Codex 用的插画 Skill：明暗双主题的极简手绘墨线，以及满版的社论插画。",
      en: "Illustration Skills for Claude Code and Codex: minimal hand-drawn ink for light and dark themes, and full-bleed editorial art.",
    },
    stack: ["Agent Skills", "SVG", "Image generation"],
    links: [{ label: SOURCE, href: gh("ink-illustration-skill") }],
  },
  {
    slug: "this-site",
    coverLabel: { zh: "一方雕版、一盘字面磨平的活字，一把尺，朱红与石青两条并立如版面的两栏", en: "A carved printing block, a tray of blank movable type, a ruler, and a cinnabar and an azurite bar standing like two columns" },
    stage: "present",
    period: "2026.12",
    visibility: "public",
    title: { zh: "本站", en: "This site" },
    summary: {
      zh: "从 anthropic.com 的版式研究出发、为中英双语重新校准的设计系统，用 Astro 构建。",
      en: "A design system that starts from a study of anthropic.com and is re-tuned for Chinese and English, built with Astro.",
    },
    stack: ["Astro", "CSS", "SVG"],
    links: [{ label: SOURCE, href: gh("20240610ldx-hub.github.io") }],
  },
];

export const featured = WORKS.filter((w) => w.featured).sort((a, b) => a.featured! - b.featured!);
export const byStage = (stage: Stage) => WORKS.filter((w) => w.stage === stage).sort((a, b) => (a.featured ?? 99) - (b.featured ?? 99));
export const stageOf = (id: Stage) => STAGES.find((s) => s.id === id)!;
/** A stage's own page (unlocalised): /work/stage/collect */
export const stagePath = (id: Stage) => `/work/stage/${id}`;
export const hasPage = (w: Work) => Boolean(w.featured && w.sections?.length);
