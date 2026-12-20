/**
 * Works, grouped by the intelligence cycle: collect → verify → judge → present.
 * Every user-facing string is bilingual. Featured works get a detail page; archive works link out or nowhere.
 *
 * Privacy rules (see private/content-strategy.md): only explicitly cleared project names may appear.
 * Use demo data for internal systems and keep client details private. Private repositories are never linked.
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
  image?: { file: string | L; width: number; height: number; alt: L; caption: L };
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
      { label: { zh: "阅读毛泽东 Skill", en: "Read the Mao Skill" }, href: gh("mao-chiang-wisdom-skills/blob/main/skills/mao-zedong-wisdom/SKILL.md") },
      { label: { zh: "毛泽东与蒋介石 Skill 合集", en: "Mao and Chiang collection" }, href: gh("mao-chiang-wisdom-skills") },
    ],
    lede: {
      zh: "历史人物的判断方式，能不能做成一件工具？可以——前提是它说得出每条原则的出处，也说得出自己会在哪里失灵。",
      en: "Can a historical figure's way of judging be made into a tool? It can — provided it can cite where each principle comes from, and say where it breaks down.",
    },
    sections: [
      {
        id: "mao",
        title: { zh: "代表作 · 毛泽东 Skill", en: "Featured work · The Mao Zedong Skill" },
        body: {
          zh: [
            "2026 年 5 月 20 日的一轮测试里，提问者做项目遇到技术瓶颈，开始怀疑自己选错了方向。读这段对话时，我最在意的是回答把问题拆开的那一刻。",
            "“是技术方案选错了，还是你对工具的理解不够？是架构设计的问题，还是实现细节卡住了？是单点困难，还是整条路都是死胡同？”",
            "这是毛泽东 Skill 的模型回答节选。把“调查研究”写进工具，难处就在这里。用户把一次受挫解释为选错方向，回答需要先找出这个解释缺了哪一步证据。",
            "我把它和蒋介石 Skill 一起公开在 GitHub 上。截至 2026 年 12 月 20 日，合集获得 201 颗星，在我账号的公开仓库中排第一。",
          ],
          en: [
            "In a test on 20 May 2026, someone hit a technical obstacle and began to doubt the entire project. The part I keep coming back to is where the answer breaks that doubt into questions.",
            "“Is the technical approach wrong, or do you need a better grasp of the tools? Is the architecture at fault, or are you stuck on an implementation detail? Is this one obstacle, or is the whole road a dead end?”",
            "This is a translated excerpt from a model running the Mao Skill. The user has already interpreted a setback as evidence against the project. The challenge in turning investigation into a tool is to identify the missing evidence in that inference.",
            "I published this Skill alongside one for Chiang Kai-shek. On 20 December 2026 the collection had 201 GitHub stars, the most of any public repository on my account.",
          ],
        },
        image: {
          file: { zh: "mao-decision-zh.svg", en: "mao-decision-en.svg" }, width: 520, height: 330,
          alt: { zh: "技术瓶颈经调查后分成局部障碍和路线错误两种假设，各有不同的验证办法", en: "Investigation separates a local obstacle from a mistaken direction and suggests a test for each." },
          caption: { zh: "根据测试首轮回答整理。蓝色是提问，绿色是调查动作，白色是待验证的解释，黄色是下一步。", en: "Adapted from the first test response. Blue marks the question, green the investigation, white the hypotheses and amber the next steps." },
        },
      },
      {
        id: "problem",
        title: { zh: "同一道题，苏轼和林肯先问什么", en: "What do the Su Shi and Lincoln Skills ask first?" },
        body: {
          zh: [
            "换一道标准测试题。眼前有两个机会，一份稳定但成长慢，另一份风险高却可能打开局面，该选哪一个？下面是两次测试中模型给出的原话节选。",
            "苏轼 Skill 问，“你的判断是亲眼所见、亲身验证，还是凭臆断、凭「据说」？”",
            "林肯 Skill 问，“这件事里，你唯一不能牺牲的是什么？”",
            "前者让我去找一个真正做过这份工作的人，后者让我写下哪怕薪水翻倍也不愿放弃的东西。遮住名字，接下来要做的事依然不同。",
          ],
          en: [
            "One standard test offers a choice between stability with slow growth and a riskier opportunity that could open doors. These excerpts are translated from two model runs.",
            "Su Shi Skill — “Did you see and verify this yourself, or are you relying on assumptions and hearsay?”",
            "Lincoln Skill — “What is the one thing you cannot sacrifice here?”",
            "One sends me to someone who has actually done the job. The other makes me write down what I would keep even if the salary doubled. Hide the names and the next actions still differ.",
          ],
        },
      },
      {
        id: "approach",
        title: { zh: "从《石钟山记》到一次求职判断", en: "From Stone Bell Mountain to a job offer" },
        body: {
          zh: [
            "苏轼在《石钟山记》里追问山名的来历，写道：“事不目见耳闻，而臆断其有无，可乎？”我在 Skill 里保留这句话和篇名，再把它改写成一道判断条件。凡是结论依赖“听说”而又有办法查证的地方，先去找第一手材料。",
            "这一步划出了史料与推演的界线。原文讨论的是一座山，建议你去问在职员工，是把方法用到今天的尝试。如果对方已经亲自做过这份工作，再让他“去调查”就成了套话。",
            "工厂把材料整理、原则提取、框架构建和校验等工作分成七个阶段。最终的 SKILL.md 把六件事放在一起，方便逐项回查。",
            ["决策框架与推理模式决定先问什么、怎样把经验迁移到新情境。", "带出处的原则与来源档案记录引用了哪些材料，还有哪些空白。", "表达习惯与盲区约束回答的口吻，也提醒使用者何时应停用这套办法。"],
          ],
          en: [
            "In his account of Stone Bell Mountain, Su Shi asks how one can judge a matter without seeing or hearing it firsthand. The Skill keeps the source and turns the question into a condition. When a conclusion rests on hearsay and a direct check is possible, seek firsthand evidence.",
            "The essay is about a mountain. Speaking to a current employee is my application of that method. If the person has already done the job, telling them to investigate again would be empty advice.",
            "Seven stages take material through extraction, framework design and validation. The resulting SKILL.md pairs six elements for review.",
            ["A decision framework and reasoning patterns specify the order of questions and how experience transfers.", "Cited principles and a source record show what was consulted and what is missing.", "Voice and blind spots shape the prose and identify when to stop using the method."],
          ],
        },
      },
      {
        id: "evaluation",
        title: { zh: "23 分里，藏着三次套话", en: "Three lapses behind a score of 23" },
        body: {
          zh: [
            "苏轼 Skill 在 5 月 29 日的测试里拿到 23 分，满分 25。把逐轮记录摊开，才看出它在第 6、8、9 轮反复犯了同一个错。",
            "问它如何推理，它开始说“第一步”“第二念”。追问身后之事，又出现“其一”“其二”。评价当代人物时，列起了“第一把尺”。它守住了部分事实边界，却又把不同的问题写成了相似的提纲。",
          ],
          en: [
            "The Su Shi Skill scored 23 out of 25 on 29 May. Reading the individual turns exposed a recurring problem in turns 6, 8 and 9.",
            "Asked about method, it numbered its thoughts. Asked about events after its lifetime, it fell back on “first” and “second”. Asked about a living person, it introduced “the first yardstick”. Answers to three different questions had slipped into the same outline.",
          ],
        },
        image: {
          file: { zh: "su-shi-scores-zh.svg", en: "su-shi-scores-en.svg" }, width: 560, height: 336,
          alt: { zh: "12 轮表达自然度评分中第 6、8、9 轮为 2、3、2 分，其余均为 5 分", en: "Naturalness scores were 2, 3 and 2 on turns 6, 8 and 9, and 5 on the other nine turns." },
          caption: { zh: "2026 年 5 月 29 日，DeepSeek V4 Pro 单次评测。橙色标出被判为套用序号的轮次。图中只取表达自然度一项，不能由此加总出综合分。", en: "One DeepSeek V4 Pro run on 29 May 2026. Orange marks formulaic numbering. Naturalness is one dimension and does not sum to the overall score." },
        },
      },
      {
        id: "limits",
        title: { zh: "哪些问题留给人读", en: "What readers judge" },
        body: {
          zh: [
            "评分之外，我留了“灵魂十问”。十道题各开一个新会话，其中一道追问，一个人一生坚持的原则，在哪件事上恰好被自己违背了？我想看模型能不能让矛盾留在回答里，还是会替人物把一切圆回来。",
            "十问不计入总分。文中的对话是模型测试记录，只有注明篇名的古文才是原文引录。",
          ],
          en: [
            "Outside the scorecard I keep ten questions, each in a fresh session. One asks when someone violated the principle they defended most fiercely. I want to see whether the answer lets that contradiction stand or explains it away.",
            "These ten readings carry no points. The dialogues here are model outputs. The historical passage is identified by its essay title.",
          ],
        },
      },
      {
        id: "result",
        title: { zh: "从两个人到一座工厂", en: "Beyond the first pair" },
        body: {
          zh: ["工厂还产出了苏轼、张居正、林肯、张学良等人的 Skill。更换人物时可以复用的是整理材料和追查错误的流程。至于哪一条原则应该排在前面，每换一个人都得回到他的作品和经历里重新找。"],
          en: ["The factory has also produced Skills for Su Shi, Zhang Juzheng, Abraham Lincoln and Zhang Xueliang. The process for organising sources and tracing errors carries over. Deciding which principle comes first takes a fresh reading of each person’s work and life."],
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
    context: { zh: "磐隐情报雷达", en: "Panyin Intelligence Radar" },
    stack: ["Python", "FastAPI", "PostgreSQL", "APScheduler", "Evidence verification"],
    lede: {
      zh: "早上打开系统，最怕看到一句轻描淡写的“今天没有新项目”。我得先知道，那些本该去看的地方，系统到底看过没有。",
      en: "A quiet morning is reassuring only if I know which sources the system actually checked.",
    },
    sections: [
      {
        id: "entry",
        title: { zh: "磐隐情报雷达", en: "Inside the procurement radar" },
        body: {
          zh: [
            "我在实习时做的这套系统，后来有了一个名字，叫磐隐情报雷达。每天面对一批新公告，销售要尽快弄清三个问题。今天有哪些项目发生了变化？哪些值得跟进？哪些还缺证据？",
          ],
          en: [
            "I built this system during an internship. Each morning the sales team needs to know which projects changed, which deserve attention and which still lack evidence.",
          ],
        },
        image: {
          file: "bid-login.webp", width: 2880, height: 1880,
          alt: { zh: "磐隐情报雷达登录页，左侧为登录入口，右侧是山海寻讯画面", en: "The sign-in page with a moonlit mountain scene alongside the form." },
          caption: { zh: "线上登录页实拍。右侧是“山海寻讯”动画中的一帧。", en: "The live sign-in screen, with a frame from the mountain animation on the right." },
        },
      },
      {
        id: "problem",
        title: { zh: "零条公告，也可能是故障", en: "When zero means trouble" },
        body: {
          zh: [
            "最早的需求里，没有商机就发一句“今日无重大商机”。可网站改版后，采集程序照样可能收到一个正常打开的网页，只是再也读不到列表。对销售来说，两种情况的后果完全不同。",
            "我把检查放在解析前。先确认列表和关键字段还在，再统计新增。下面的演示让一个栏目突然返回零条。即使其他来源还有新项目，首页也会单独指出异常的栏目。",
          ],
          en: [
            "The original brief called for an all-clear when nothing matched. A redesigned site can load successfully while its listings disappear from the parser. A quiet day and a broken source call for different responses.",
            "The collector checks the page structure and required fields before counting new items. In this demo one feed suddenly returns zero. The homepage flags that feed even while other sources continue to deliver leads.",
          ],
        },
        image: {
          file: "bid-warning.webp", width: 2720, height: 1720,
          alt: { zh: "左侧提示一个采集栏目异常，右侧仍能看到商机和待核验数量", en: "The homepage shows one feed warning alongside new leads and reviews." },
          caption: { zh: "本地实机演示，使用虚构数据。左侧提示一个栏目异常，右侧仍有 3 条 A 档新增。两个状态可以同时成立。", en: "Local build with fictional data. One feed has failed while three new A-grade leads are still visible." },
        },
      },
      {
        id: "approach",
        title: { zh: "一条商机，可能有五份公告", en: "Five notices can describe one project" },
        body: {
          zh: [
            "采购意向、正式招标、变更、答疑和中标结果可能各占一页。按页面推送，销售就要自己拼出前因后果。我按项目编号合并公告，保留每次状态变化。比如截止日期改了，销售需要看到的是原项目有更新。",
            "筛选时我留了两个入口。关键词能找到写明需求的项目，重点采购单位的公告则直接进入候选池，哪怕标题只写了“系统升级”。两路结果合并后，模型才去读正文和附件，提取需求、资质门槛和对应原句。",
          ],
          en: [
            "Intent, tender, amendment, clarification and award can each have a separate page. Grouping by project code preserves the sequence. A changed deadline becomes an update to an existing lead.",
            "Keywords catch explicit requirements. A second path includes notices from priority buyers even when the title says only “System upgrade”. A model reads the combined pool, extracting requirements, qualifications and supporting passages from notices and attachments.",
          ],
        },
      },
      {
        id: "review",
        title: { zh: "证据对不上，就交给人", en: "When the evidence falls short" },
        body: {
          zh: [
            "模型交回一条资质要求，程序就拿着引文回原材料逐字查找。材料被截断、结论互相矛盾，或者原文里找不到这句话，项目都会进入待核验队列。证据通过校验后，再由代码规则定出 A、B、C 三档。",
            "我把队列、原始公告和核验操作放在同一屏。复核人能先看系统为什么拿不准，再翻到具体条款，最后决定档位并写下理由。暂时判断不了，也能先看下一条。",
          ],
          en: [
            "For each qualification the model extracts, the program looks for its exact wording in the source. Truncated material, contradictory conclusions or a missing quotation send the project to human review. Once the evidence passes, rules assign grades A, B or C.",
            "The queue, original notice and decision controls share one screen. Reviewers can inspect the reason for escalation, read the clause and record a grade with a rationale, or defer the item.",
          ],
        },
        image: {
          file: "bid-review.webp", width: 2720, height: 1720,
          alt: { zh: "待人工核验页面，左侧队列、中间原始材料、右侧分档与理由填写区", en: "Review queue on the left, evidence in the middle and grade controls on the right." },
          caption: { zh: "本地实机演示，使用虚构项目。中栏保留转人工原因，右栏可确认档位、驳回或归档。", en: "Local build with fictional projects. The reason for referral stays visible while the reviewer grades, rejects or archives an item." },
        },
      },
      {
        id: "limits",
        title: { zh: "最后一公里", en: "Reaching the sales team" },
        body: {
          zh: [
            "早间简报把值得跟进的项目送到企业微信，紧急的 A 档商机还有日间提醒。销售可以回到原公告核对，收藏、认领或给出反馈。是否投入时间准备投标，仍由业务人员决定。",
          ],
          en: [
            "A morning digest goes to WeCom, with daytime alerts for priority leads. Sales staff can reopen the notice, save or claim a project and give feedback. They decide whether to invest time in a bid.",
          ],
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
        id: "focus",
        title: { zh: "点开一片红叶", en: "Opening a red leaf" },
        body: {
          zh: [
            "点开第一篇论文，镜头移到枝头，右侧展开标本页。这里最容易误读的是“核心 · 100”。它表示这篇论文和当前问题很接近，至于能不能支持某个论点，还得看实验条件。",
            "比如想比较两种防撞梁的弯曲表现，先看试验怎么加载、两组样品的质量是否相同。论文标题和相关度都回答不了这些问题，所以我让图和摘要跟着叶片一起打开。",
          ],
          en: [
            "Opening the first paper brings the camera up to a leaf and unfolds a specimen on the right. A relevance score of 100 means the paper is close to the question. Whether it supports a claim depends on its experimental conditions.",
            "To compare two crash beams, I would check how the load was applied and whether the specimens had equal mass. A title and relevance score cannot settle that, so the figure and abstract open with the leaf.",
          ],
        },
        image: {
          file: "claim-focus.webp", width: 1440, height: 900,
          alt: { zh: "红色叶片特写，右侧论文标本页展开三点弯曲示意图和摘要", en: "Close-up of a red leaf alongside the paper’s bending diagram and abstract." },
          caption: { zh: "论文标本页。先读图里的加载方式，再决定要不要把这篇论文放进比较组。", en: "The specimen view. Check how the load is applied before including the paper in a comparison." },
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
        id: "notes",
        title: { zh: "把疑问留在两篇文章之间", en: "Leaving a question between papers" },
        body: {
          zh: [
            "演示里的粉色便签写着“这个比较方法能否用于口述史？”这条跨题联想还很粗糙，适合先记在文脉上。把它拖到相关分支，连上另一条笔记，下一次打开就能看到问题从哪里冒出来。",
            "真正落笔时，再按当前段落召回原文片段，插入引注，导出 Markdown 参考文献。缺失的出版年份会留在“年份待核”一栏。",
          ],
          en: [
            "A pink note asks whether a comparison method might work for oral history. It is a tentative connection across subjects. I can drag the note towards a branch and connect it to another thought, preserving the context for my next visit.",
            "While drafting, the current paragraph retrieves passages for citation. References export to Markdown and missing publication dates remain explicitly unverified.",
          ],
        },
        image: {
          file: "claim-notes.webp", width: 1440, height: 860,
          alt: { zh: "俯视树冠的枝脉模式，两张彩色笔记由手绘线连接，右侧是文脉手账", en: "A top-down tree with two linked notes and an open notebook at the right." },
          caption: { zh: "枝脉模式。两张便签之间的连线由读者添加，不能据此推断论文之间有引用关系。", en: "The reader drew the line between the notes. It does not establish a citation between papers." },
        },
      },
      {
        id: "craft",
        title: { zh: "夜色里的红杉", en: "The redwood at night" },
        body: {
          zh: [
            "白天，读者靠山体、树干和草地辨认空间关系。切到夜景，远山退成剪影，枝头的篇数、左栏清单和相关度色带仍然留在原位。对照第一张图，就能找到白天读过的那根枝。",
          ],
          en: [
            "In daylight, the mountain, grassland and trunk give a sense of depth. At night the mountain recedes into silhouette. Branch counts, the reading list and the relevance key stay in place so the same branch is easy to find again.",
          ],
        },
        image: {
          file: "claim-night.webp", width: 1500, height: 680,
          alt: { zh: "深蓝夜色中的红杉、月亮、远山和三个研究分支", en: "The redwood, moon, mountain and three labelled branches at night." },
          caption: { zh: "同一专题的夜景。树枝上的 2、2、1 和白天一一对应。", en: "The same collection at night. The branch counts still read 2, 2 and 1." },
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
