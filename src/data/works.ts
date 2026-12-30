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

export interface WorkFigure {
  file: string | L;
  width: number;
  height: number;
  alt: L;
  caption: L;
}

export interface Section {
  id: string;
  title: L;
  body: Record<Lang, Block[]>;
  image?: WorkFigure;
  inset?: WorkFigure & { after: number };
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
  /** A work that is itself a page of this site: where it lives, instead of a write-up at /work/<slug>. */
  page?: string;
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
    // its page is the work itself (views/AsciiView.astro)
    slug: "type-landscape",
    page: "/ascii",
    stage: "present",
    featured: 7,
    coverLabel: { zh: "放大镜压着一座黑白的山，镜里的山由一根根斜杠和竖线排成", en: "A magnifying glass over a black-and-white mountain; inside it the mountain is rows of slashes and upright strokes" },
    period: "2026.12",
    visibility: "public",
    title: { zh: "字山水", en: "Landscape in Type" },
    summary: {
      zh: "用键盘上的字排成的一幅山水，跟着武汉的太阳和节气变。可以拿放大镜看每个字怎么来的，也可以把自己的图放进去排。",
      en: "A landscape set in the characters of a keyboard, keeping the hours and seasons of Wuhan. Look at any of them through a lens to see how it got there, or have a picture of your own set.",
    },
    role: { zh: "题目与取舍", en: "Subject and choices" },
    stack: ["Canvas", "TypeScript", "ASCII"],
    lede: {
      zh: "拿键盘上的字作画。墨的浓淡靠字的疏密，山的走势靠笔画的方向，河面几乎不着一字。",
      en: "Pictures made of the characters on a keyboard. How dark the ink is depends on how thickly they stand, how a mountain runs on which way their strokes lean. The river is left blank.",
    },
  },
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
      zh: "苏轼得了二十三分。写到这里，我自己也觉得好笑。东坡一生应过好些场试，晚近又添了一场，题目是我出的，卷子是机器做的，批卷的也是机器。末了，倒把他的名字端端正正填在分数上头。",
      en: "Su Shi scored twenty-three. I have to laugh as I write that. The poet sat a fair number of examinations in his lifetime. Here was one more. I supplied the questions, a machine sat the exam and a machine marked it. Somehow it was his name that ended up beside the grade.",
    },
    sections: [
      {
        id: "mao",
        title: { zh: "毛泽东 Skill 和一份答非所问的卷子", en: "The Mao Skill changes the question" },
        body: {
          zh: [
            "我把搜集来的文章、书信、谈话，按人物分头整理，从中拣出一个人遇事先问什么，在哪一种情形下又肯改主意，写成可装进 Codex 的一份份 Skill。为着不必每做一个人就从头发明一套办法，才有了这座工厂。",
            "这座工厂的代表作，我愿推毛泽东 Skill。它同蒋介石的一份合在一处，叫 mao-chiang-wisdom-skills。到二〇二六年十二月二十日，GitHub 上有201 人给这个仓库点了星，在我的公开项目里居首。倘有人问，这件东西究竟有何用处，我愿意先把五月二十日测试的头一道题翻给他看。",
            "提问的人做项目碰到了技术瓶颈，觉得选错了路，前途暗淡，心里很打鼓。末一句是，“我该怎么面对这种失败的挫败感？”",
            "照题面说，该劝他几句。模型借着毛泽东 Skill 作答，讲了一通实践，忽然冒出这么几问。",
            "“是技术方案选错了，还是你对工具的理解不够？是架构设计的问题，还是实现细节卡住了？是单点困难，还是整条路都是死胡同？”",
            "我以为最有用的地方，在它把题目中的“这种失败”四个字扣下了。题中明说的一件事是做不下去。至于已经失败，尤其是起初便走错了路，乃是出题人的一番解释。劝他勿灰心，很近人情，只怕连同这番解释也一并承认了。一个人正苦于打不通一处关节，无端又得了一个须从头改行的判词，岂不冤枉。",
            "不过，倘若来问的恰是个连日不得安睡的人，才说一句心里打鼓，便劈面挨了这许多问，也够他受的。这一点暂且存下。图里画得出他的难题，画不出他此刻还有多少气力答题。",
          ],
          en: [
            "I read essays, correspondence and conversations for the questions a person asks first and the circumstances under which they change their mind. The factory grew out of trying to do that more than once, packaging each result as a Codex Skill.",
            "The collection containing the Mao Zedong and Chiang Kai-shek Skills had 201 stars on 20 December 2026, more than any other public repository on my account. Asked what it is good for, I would start with the first question from the 20 May test.",
            "Someone hits a technical obstacle, suspects the whole project was a mistake and asks how to bear the discouragement of failure. After a long answer about practice, the model running the Mao Skill asks a series of questions.",
            "“Is the technical approach wrong, or do you need a better grasp of the tools? Is the architecture at fault, or are you stuck on an implementation detail? Is this one obstacle, or is the whole road a dead end?”",
            "What I like is the hesitation over the word “failure”. Work has stalled. That the project has failed, that it was misguided from the start, is the questioner’s interpretation. Comforting someone can quietly concede that interpretation.",
            "Yet imagine being short of sleep for days, admitting you are frightened and getting this examination in return. The diagram has room for the problem. It has no place for how much strength the questioner has left.",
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
        title: { zh: "把姓名糊起来", en: "Covering the names" },
        body: {
          zh: [
            "我原想，若能仿照旧时阅卷的办法，把姓名糊起来，单凭答卷认得出谁是谁，便算有几分成功。后来觉得这主意也有漏洞。把“老夫”换作“鄙人”，把长句裁作短句，极容易叫人猜中。猜中了腔口，于我有何益？",
            "索性换个问法。读罢两张卷子，明日早起，各要我去办什么事？",
            "标准题里有一道，眼前两个机会，一个安稳，长进甚慢，一个风险大，或能另开局面。苏轼那一份问，“你的判断是亲眼所见、亲身验证，还是凭臆断、凭「据说」？”林肯那一份问，“这件事里，你唯一不能牺牲的是什么？”这是两次模型答卷的原话，均非人物语录。",
            "依头一张办，我得去寻个在那处做过事的人，请他说一说上星期一整天究竟办了些什么。依后一张办，我须先独坐片刻，想一想纵使待遇加倍，有哪一件事也不肯拿去换。两位也许同劝我留下，明日的日程却已各异。这比认出两副口音来，好玩得多。",
          ],
          en: [
            "I thought of covering the names as examiners once did. Could a reader tell who was who? Then I saw the loophole. Change the pronoun, shorten the sentences and a reader can guess the voice. What have I gained?",
            "A better question occurred to me. After reading each answer, what would I actually do tomorrow morning?",
            "A standard case offers security with slow growth or a risk that might open doors. The Su Shi Skill asks whether I have seen the evidence for myself. The Lincoln Skill asks what I cannot sacrifice. These are translations of model answers, not historical quotations.",
            "One sends me to someone who has held the job to ask what occupied an ordinary Monday. The other requires a quiet half hour to decide what I would keep even at twice the salary. Both could advise staying. My calendar would already look different.",
          ],
        },
      },
      {
        id: "approach",
        title: { zh: "“目见耳闻”四字的来路", en: "How a question travels" },
        body: {
          zh: [
            "回头查苏轼的卷子，倒有一件巧事。《石钟山记》里，寺僧使小童持斧，在乱石中择一二扣之。石头响了没有？响了。苏轼信了没有？不信。后来他夜里同苏迈坐了小船，到绝壁底下去听。文章末了才有那句“事不目见耳闻，而臆断其有无，可乎？”",
            "若从全篇里单剪出末一句，写一条“须亲自查证”的原则，手续极齐全，篇名有了，逐字核过了，校验脚本也就放行了。可是寺僧扣石，苏轼何尝没有亲眼见，亲耳闻？妙处恰恰在于，同是亲验，拿斧头敲一块石头所得的证据，答不了山何以得名的问题。",
            "所以，上一节我说要去问在职的人，还欠半句。若我想知道自己进去了能不能学到东西，却只问对方“贵处可有培养新人的制度”，而对方果然拿来一本章程给我看，虽也目见耳闻，恐怕仍在岸上扣石。",
            "工厂里由材料到证据卡，由原则到判断次序，再编成 SKILL.md，分七段来做。最容易检查的一段，是引文本身有没有那几个字。最难的一段，是把旧事移来解释新事的时候，究竟落下了什么。前一段我敢交给脚本，后一段我得常常回来重读。写这一页，便又重读了一回。",
          ],
          en: [
            "In his account of Stone Bell Mountain, Su Shi watches a boy strike rocks with an axe at a monk’s bidding. The rocks ring. He remains unconvinced. He later takes a boat beneath the cliff with his son and listens at night. At the end he asks how one can judge without seeing or hearing for oneself.",
            "Extract the last sentence as a rule about firsthand evidence and the citation checks pass. But he had also seen and heard the axe. A stone ringing under a blow could not settle the origin of the mountain’s name. Two firsthand observations bear very differently on the question.",
            "So my proposed interview needs work. If I want to know whether I will learn on the job and ask only whether a training policy exists, someone may show me a perfectly genuine handbook. I am still on shore, striking rocks.",
            "The seven stages of the factory take source material through evidence cards, principles and an order of decisions into SKILL.md. A script can check the wording. What got lost on the journey from the old case to the new takes another reading. Writing this page occasioned one.",
          ],
        },
      },
      {
        id: "evaluation",
        title: { zh: "扣去的两分", en: "What the grade conceals" },
        body: {
          zh: [
            "且回到那二十三分。五月二十九日，苏轼 Skill 做了十二轮对话，DeepSeek V4 Pro 的综合评判，满分二十五，得二十三。我另抽出表达自然度一项，依问答先后排在下图。第六、第八、第九轮低下去，翻看批语，三处竟犯了同一条。",
            "第六轮请他讲所用的方法，答着答着，出来了“第一步”“第二念”。第八轮问身后之事，便有“其一”“其二”。第九轮品评今人，先拿出“第一把尺”。我在规矩里明写着戒除这类套语，阅卷的照章办事，原无可议。若说三个低柱合起来恰好扣去两分，便又是看图说话了。综合分另有评法。",
            "我只替第六题有点不平。人家指定要听步骤，分几层讲，有何不可？第十一题干脆指定只交三行表格，那一轮的自然度倒拿了五分，另一项“人物口吻”却只得三分。若把表格改写成其一其二，文气便坏了么？至此我才看清，出题人、立规矩的人、写批语的人，三家心目中的“自然”，未必是同一件事。",
          ],
          en: [
            "On 29 May, DeepSeek V4 Pro gave a twelve-turn Su Shi dialogue 23 out of 25 overall. The chart isolates naturalness of expression. The same complaint appears at all three dips.",
            "In turn six the answer numbered its steps. In eight it enumerated points about events after the author’s lifetime. In nine it introduced a “first yardstick” for judging a living person. My own instructions discouraged formulaic numbering. The grader followed them. The overall score has a separate calculation.",
            "I have some sympathy for the sixth answer. The question asked for a method. Why should it not proceed in stages? Turn eleven demanded a three-row table and got full marks for naturalness but only three for voice. Would writing those same rows as numbered sentences have ruined the prose? The examiner, rule writer and grader may each have meant a different thing by natural.",
          ],
        },
        inset: {
          after: 2,
          file: { zh: "su-shi-scores-zh.svg", en: "su-shi-scores-en.svg" }, width: 560, height: 336,
          alt: { zh: "12 轮表达自然度评分中第 6、8、9 轮为 2、3、2 分，其余均为 5 分", en: "Naturalness scores were 2, 3 and 2 on turns 6, 8 and 9, and 5 on the other nine turns." },
          caption: { zh: "2026 年 5 月 29 日，DeepSeek V4 Pro 单次评测。橙色标出被判为套用序号的轮次。图中只取表达自然度一项，不能由此加总出综合分。", en: "One DeepSeek V4 Pro run on 29 May 2026. Orange marks formulaic numbering. Naturalness is one dimension and does not sum to the overall score." },
        },
        image: {
          file: { zh: "skill-rubric-zh.svg", en: "skill-rubric-en.svg" }, width: 440, height: 354,
          alt: { zh: "第六轮自然度 2 分、人物口吻 5 分，第十一轮分别为 5 分和 3 分。", en: "Turn 6 scored 2 for naturalness and 5 for voice. Turn 11 scored 5 and 3 respectively." },
          caption: { zh: "同一次评测，每项 1 至 5 分，圆方重叠处为同分。单看头两行，照格式交了表格，话说得自然了，东坡的口吻却淡了。这是两道不同的题，不能据此断言是表格之故。", en: "Two turns from the same run, rated 1–5. Overlapping marks are ties. The table scored higher on naturalness and lower on voice. The questions differed too, so the format alone cannot explain the gap." },
        },
      },
      {
        id: "limits",
        title: { zh: "若把规矩倒过来考一考", en: "Examining the examiner" },
        body: {
          zh: [
            "给模型出难题，颇容易上瘾。它答坏一次，我便可添一条禁令，下一次果然少犯。照此办理，日久天长，人物越做越多，人人谨慎周详，谁也不肯冒犯那一册日渐加厚的规矩。设若末了请来的二十余人，都有同一个好脾气，同一种分寸，那倒真是我的罪过了。",
            "我还留了十道不计分的题，每题另起一席，免得它顺着上一题的口风往下说。其中有一类，专问一个人所持最坚的道理，到了自己一生中，何以偏有一回做不到。读这样的答卷，我宁可多花些工夫去查那件使他为难的事。最怕只消两句好听话，生平一大抵牾，就此讲圆。",
          ],
          en: [
            "Every poor answer tempts me to add another prohibition. With enough amendments the twenty-odd people I have tried to describe might all acquire the same impeccable manners. That would be my doing.",
            "Ten further questions carry no marks and each starts a fresh session. One asks where a person failed to live by a cherished principle. I want to look up the difficult episode. An elegant answer can explain away a lifetime’s contradiction in two sentences.",
          ],
        },
      },
      {
        id: "result",
        title: { zh: "还给问话的人", en: "Returning the question" },
        body: {
          zh: [
            "现在再看开头那道题。我愿留下那几句追问，却不愿替问话的人规定，当日一定要把它们答完。一个人说心里打鼓，我尽管有一部《实践论》在手，也还欠他一句，究竟是想一道想想办法，还是想先歇一歇？",
            "这句话，在图上没有地方安放。写完了工厂的种种办法，倒觉得应当给它留个地方。",
          ],
          en: [
            "I would keep the questions about the technical obstacle. I would give the person who asked for help some say in when to answer them. Even with On Practice at hand I owe them one question. Shall we work this out together now, or would you like a rest first?",
            "That question has no place in my diagram. Having written out the workings of the factory, I think it deserves one.",
          ],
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
      zh: "做磐隐情报雷达，我颇费过一番心思，想替一个素不相识的人省下两分钟。后来才晓得，这两分钟，有时又万万省不得。",
      en: "I put a surprising amount of work into saving two minutes for someone I might never meet. Building Panyin’s procurement radar taught me that sometimes those are precisely the two minutes I ought to ask for.",
    },
    sections: [
      {
        id: "entry",
        title: { zh: "替人拆信的差事", en: "Opening somebody else’s mail" },
        body: {
          zh: [
            "我去实习，领到一件差事。各处每日公布的采购、政策消息，劳烦机器先读过，择出同公司有干系的，送到销售手里。原先各人自己上网翻找，譬如各人自己到门房取信。",
            "如今雇了我这么一个代拆信的，第一等本领，自然是认得哪封信不必送。",
            "需求里有四个字，我起初看着极顺眼，叫“少而准”。想来谁肯一早开了企业微信，先翻几十条同自己毫无干系的公告？",
            "后来把事情掉过来看。多送了一封，收信人瞧一眼，说送错了，我隔日可改。少送了一封，收信人既不知道有这封信，如何来告诉我送错了？",
            "若我专拣那些有十成把握的送，送一封中一封，月终考绩，好看得很。可惜考我的人同我一样，桌上只有送到的这几封。",
            "磐隐这个系统，往后许多看似琐碎的地方，譬如为什么首页留一块地方报自己的毛病，为什么有了分档还留一栏待人工，都从这桩不甚公平的考绩里生出来。",
          ],
          en: [
            "During my internship I was asked to have a machine read the day’s procurement and policy notices and forward the relevant ones to sales. It was rather like hiring someone to open the mail.",
            "The obvious qualification was knowing what to discard.",
            "“Few and accurate” sounded excellent. Who wants to start the day with dozens of irrelevant notices?",
            "Then I tried reversing the transaction. Deliver a letter to the wrong person and they can tell me tomorrow. Withhold a letter and how will they know to complain?",
            "I could forward only the surest bets and achieve a magnificent record. The person marking my performance would have exactly the same stack of letters on the desk as I did.",
            "That unfair examination explains some unlikely uses of space on the homepage, including a prominent account of the system’s own troubles and a queue of decisions it has declined to make.",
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
        title: { zh: "礼拜一的 1,668 条公告", en: "A Monday with 1,668 notices" },
        body: {
          zh: [
            "有一个礼拜一，接口送回一千六百六十八条，扣过旧账，新增八条。这两数单挑哪一个给人看，都有些冤枉。说查了一千多条，怎么一件可做的也难寻？说只得八条，莫非程序睡过了头？两下一对，才知道这回收回来的大半是旧日公告。礼拜六礼拜日过去，网站上的旧文章又没跟着放假。",
            "八条也还不够说明问题。甲处八条，乙处零条，究竟乙处无事，抑或我压根儿没有到过乙处？头一个接口便教我学了个乖。查询的参数写岔了，它照样客客气气答复成功，列表空，总数零。同一日当真没有公告，答复也如此。那一个“成功”，原来只管到了有人应门为止。",
            "于是每一回去看，存下批次，记明来处、时间、读回几条、认出几条，连失败的缘故也一并记下。网页上原该摆列表的地方若已换了模样，先报一声。原文、附件留底，今日读错，明日尚能取旧卷重勘。",
            "下图是我拿演示库故意让一栏归零的情形，别处的好消息并未因此取消，这一栏的毛病也不许它们遮住。",
            "这番手脚又曾做过了头。起初，两天不见新增也要报警。偏有些栏目一礼拜只肯发一两回。照此说来，人家每礼拜倒有大半时候须向我的机器请病假。后来把来源自己更新得慢，和我这一趟读不成，分开料理。",
            "警铃天天响，最先坏掉的恐怕是听铃人的耳朵。",
          ],
          en: [
            "On one Monday the feed returned 1,668 entries. Eight were new. Either figure alone seemed to accuse somebody of negligence. How could so much reading turn up so little? Or had the collector slept in? Side by side the numbers made sense. Most of the weekend’s reading was old material.",
            "Eight new items from A and zero from B still do not say whether I visited B. The first interface returned success, an empty list and a zero count both when we supplied the wrong query and when there really were no notices.",
            "Each visit now leaves a record of its timing, response, parsed rows and failures. The collector checks the expected page structure and retains source text and attachments for a second reading.",
            "In the demo one feed goes quiet. Good news from other feeds need not disappear or conceal the warning.",
            "We overdid it once. Two days without additions would raise an alarm. Some columns publish only once or twice a week. We had to distinguish their leisurely habits from our own failure to read them.",
            "Ring a bell every day and the first thing to wear out may be the listener.",
          ],
        },
        image: {
          file: "bid-warning.webp", width: 2720, height: 1720,
          alt: { zh: "左侧提示一个采集栏目异常，右侧仍能看到商机和待核验数量", en: "The homepage shows one feed warning alongside new leads and reviews." },
          caption: { zh: "本地实机演示，使用虚构数据。左侧提示一个栏目异常，右侧仍有 3 条 A 档新增。两个状态可以同时成立。", en: "Local build with fictional data. One feed has failed while three new A-grade leads are still visible." },
        },
        inset: {
          after: 1,
          file: { zh: "bid-notices-zh.svg", en: "bid-notices-en.svg" }, width: 440, height: 312,
          alt: { zh: "一格一条公告。1,668 条返回记录中 1,660 条已见，新增 8 条。", en: "Of 1,668 records returned, 1,660 had been seen and eight were new." },
          caption: { zh: "那一回的采集账，一点一条，末行八个深色点是新增，只占 0.48%。为便于点清，旧的排在前头。至于这八条中有几桩值得办的事，尚须另查。", en: "One Monday batch, sorted for counting. Each dot is a record. The last eight were new (0.48% of returns). This tells us nothing about how many were worth pursuing." },
        },
      },
      {
        id: "approach",
        title: { zh: "同一件事，为什么要送两回", en: "When the same letter should arrive twice" },
        body: {
          zh: [
            "采得了，还得认信。采购意向说要置办一套系统，正式招标另出一纸，过几日改期，又出一纸。若照篇数算，平添了几宗生意。若见题目大同小异，一笔勾掉后来那两张，收信人照着头一张上的日子预备材料，耽误事的恰是我替他省下的那一眼。",
            "我把项目编号当作卷宗号。一宗归一宗，意向、招标、变更、答疑、中标，各纸仍各存。销售上回看过这一宗，今番又送到眼前，总得有个再打搅他的理由。期限挪了，资格条文改了，先前不明白的一款有了答复，便都值得再看。至于页面上换个行款，标题多了两个空格，原可不劳他过目。",
            "有意思的是，一篇公告的价值还会随人而异。招标已毕，眼下无从报名，对于赶标书的人，诚然迟了。对于当初说这宗颇有把握的人，中标结果却是头一张值得细读的回信。把这类回信一概算作过期，做推荐的便只管开方，永远不必回诊。",
          ],
          en: [
            "An intention, a tender and a change of deadline can describe a single purchase. Count the pages and business looks plentiful. Suppress the later notices as near duplicates and the salesperson prepares for the wrong date.",
            "I use the project code as a file number and keep the individual documents. Every second interruption needs a reason. A deadline moved, an eligibility clause changed, a clarification arrived. A change in spacing hardly qualifies.",
            "An award notice arrives too late for the person preparing a bid. For the person who recommended the opportunity, it is the first reply worth studying. Throw out everything past its deadline and the recommender will never have to revisit a prediction.",
          ],
        },
        inset: {
          after: 2,
          file: { zh: "bid-history-zh.svg", en: "bid-history-en.svg" }, width: 440, height: 288,
          alt: { zh: "招标、延期和中标三张公告。逐条计数多算两宗，只留首条则漏掉改期和结果。", en: "Treating notices as separate jobs overcounts. Keeping only the first misses the extension and award." },
          caption: { zh: "假设同一项目先后出了三张公告。向下只读“延期”一栏，三种记法便有三个去处，另添一宗、略去不记、改回原卷。", en: "Three illustrative notices for one project. Read down the middle column. An extension becomes a new job, disappears entirely or updates the existing file." },
        },
      },
      {
        id: "review",
        title: { zh: "凭什么说这一家能投", en: "What makes a bidder eligible?" },
        body: {
          zh: [
            "检索里有个极小的笑话。找 AI 二字，连英文 CHAIN 也有份。给英文词补一道边界，这件事就完了。",
            "另有许多题目通篇不见 AI，却在附件里认真要人辨认扫描件。这样的漏法，给字母加一百道边界也无用。",
            "后来开两条路。一路凭词，技术名目之外，也认应用场合和基础设施。一路凭采购单位，遇着平日须留意的单位，标题再平淡，也先取来读读。两路合并，不过取得了一张候选单。把入选候选单当成值得投标，犹如收了名帖，便当亲事说成了。",
            "轮到模型读标书，我要它把需求、资格、限制各从哪一句得来，连同原话交回。程序回到正文和附件逐字寻找，再由规则定档。试想一份文件，前头许联合体投标，后头补充条款另有限制。把前一句一字不差地抄给我，能证明它没有杜撰这句话，却不能证明它读完了后一句。",
            "所以我颇看重下面这张不大漂亮的三栏表。左边排着没断完的案子，中间放转来的缘故和原件，右边给人落笔。证据对不上、材料截断、前后结论抵牾，都可送来。还留了个“暂存，看下一个”。倘若为了使待办归零，硬逼人此刻在甲乙丙里拣一个，那一番周折，无非把机器的冒失改由人签字罢了。",
          ],
          en: [
            "The letters AI occur in CHAIN. A word boundary sorts that out.",
            "No number of word boundaries will find a requirement for scanned text recognition buried in the attachment to a blandly titled tender.",
            "One path searches technical terms, applications and infrastructure. Another brings in notices from buyers of interest regardless of title. Their union is a reading list. It is a long way from a recommendation to bid.",
            "The model extracts requirements and qualifications with their supporting words. Code checks the passages against the originals and rules assign grades. Suppose an early clause allows joint bids and a supplement narrows the permission. An exact quotation proves the first sentence exists. It cannot prove the next one was read.",
            "This is why I value the three columns below. Pending cases sit beside the reasons for referral and the source documents, with room for a person to decide or defer. Forcing a grade simply to clear the queue would put a human signature on the machine’s haste.",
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
        title: { zh: "那两分钟", en: "The two minutes" },
        body: {
          zh: [
            "简报进企业微信，紧要的另有日间提醒。看到这里，或许有人要问，既然漏掉可惜，何不统统发去，让销售自己挑？此问大好。我若这样办，倒把当初领来的差事原封奉还了。",
            "我现在想，要省的，是人人各自翻过那一千六百六十八条的工夫。至于一款资格有两个解法，须请熟悉业务的人读一回，恰是该花那两分钟的地方。机器若真能替人省出这一小段闲暇，又能在要紧处老老实实把两页纸摊开，说一句，此处我拿不准，请你看，便很对得起它在桌上占的那点地方了。",
            "至于究竟漏掉几封信，仍须另派一回差事。偶尔撇开那叠精选，回头从没送出去的旧卷中抽几封读读。若只凭收件人的好评来答，这篇文章开头那场便宜考绩，原封未动。",
          ],
          en: [
            "The digest goes out through WeCom with extra alerts for urgent leads. Why not send everything and let sales decide? That would return my assignment unopened.",
            "The time worth saving is the time everyone would otherwise spend on those 1,668 entries. A difficult clause with two plausible readings deserves the two minutes. A machine that lays out both pages and asks for help has earned its desk space.",
            "How many letters went missing remains a separate question. Occasionally one must set the shortlist aside and sample what never went out. Judging by grateful recipients alone would bring us right back to that wonderfully easy examination.",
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
      zh: "我这本笔记本里，有一笔加法颇为可疑。九点一加一点九，得十。有人肯替我把账重新算一遍，自然是十一。我却想请他慢一点，且让那个十在纸上多住一会。",
      en: "There is a suspicious sum in my notebook. Nine point one and one point nine make ten. Anyone willing to run it again will get eleven. I would like to leave the ten on the page a little longer.",
    },
    sections: [
      {
        id: "stale",
        title: { zh: "一笔舍不得擦的错账", en: "A sum worth leaving on the page" },
        body: {
          zh: [
            "请看图里第一格。沈阳出现两回，一回是 9.1，一回是 1.9。第二格把同名的放在一处相加，第三格拣各处总数中最大的一个印出来。底下一行小字，明明白白写着 max=10.0。其余几个数又都小，想赖在别处也赖不成。",
            "这几行是演示用的假数据。我做 NovaLab 这本科研笔记，倒很愿意保存这一张有错的截图。假如拿纸笔算，改了前一页的数，后页的合计当然不会自己动，稍有记性的人还晓得翻回去查。",
            "电脑就有这么一种讨巧的地方，新的字和旧的字排得一样端正，墨色一般深浅，连涂改的一点痕迹也没有。印在末尾，便仿佛是末了算的。",
            "其实图中一共留了两份稿子。上半截是眼下的写法，下半截是上回运行的结果。它们各有自己的年月。",
            "单元格编号旁那个小小的 stale，便是我给旧稿所作的批注。旧数可以供我比较，已经不便拿它作新稿的证了。",
          ],
          en: [
            "Shenyang appears twice in the first cell, with values of 9.1 and 1.9. The second cell sums by place. The third prints the largest total, max=10.0. The other entries are too small to explain it.",
            "These are invented data. I am rather fond of this flawed screenshot. If I change a figure on the first page of a paper ledger, I know I ought to check the sum overleaf.",
            "A computer sets the old and new figures in equally fresh ink. Whatever comes last on the page looks as though it was calculated last.",
            "There are two drafts on screen. The code belongs to the current one, the output to an earlier run.",
            "The word stale beside each cell number is my marginal note. I can keep the old number for comparison while withholding it as evidence for the new draft.",
          ],
        },
        image: {
          file: "nova-stale.webp", width: 1440, height: 900,
          alt: { zh: "三个 Python 单元标有 stale，底部仍显示上次的最大值 10.0", en: "Three stale Python cells with the previous maximum of 10.0 still visible" },
          caption: { zh: "沿单元编号往下看，stale 标记一直传到打印结果的第三格。", en: "Follow the stale labels next to the cell numbers all the way down to the print statement." },
        },
      },
      {
        id: "trial",
        title: { zh: "把两个数掉个头", en: "Swapping the numbers" },
        body: {
          zh: [
            "为了弄清这个批注究竟有多少效力，写本文时又拿实际内核做了个小试验。另起四格，甲写两个数，乙求和，丙印出这个和。丁与前三位素无来往，独自印一个 2026。先照项目测试里的办法，假定四格均已算过，把过期记号清掉。",
            "第一回，甲里的 9.1 和 0.9 改作 9.1 和 1.9。问内核哪几格须重新过目，报来甲乙丙。很好。再清掉记号，把 9.1 和 1.9 掉个头，改作 1.9 和 9.1。明知加起来仍是十一，内核照旧报来甲乙丙。两回都没惊动丁。",
            "乍看第二回有些笨。可是乙格若改作取头一个数，单单掉个头，答数便不同。机器若要先知道下面每一笔新账究竟变没变，往往得先把那笔账算过。原想省一遍工，倒已经做了一遍工。",
            "至此我才觉得，过期二字下得很轻，分寸正好。它说这张凭单须重验，至于验罢仍是十一，原也无妨。",
          ],
          en: [
            "For this essay I tried a four-cell example in the actual kernel. A holds two numbers, B sums them, C prints the result. D independently prints 2026. Following the test fixture I cleared the stale flags to represent an already executed notebook.",
            "Changing 9.1 and 0.9 to 9.1 and 1.9 flagged A, B and C. I reset the flags and reversed those last two numbers. The sum is still eleven. Again the kernel returned A, B and C. It left D alone both times.",
            "This looks wasteful until B takes the first element instead of summing. Reversing the inputs now matters. To find out whether every answer changed, the notebook might have to do the very work it hoped to avoid.",
            "Stale is a modest claim. The result needs checking. It may well survive.",
          ],
        },
        inset: {
          after: 2,
          file: { zh: "nova-cells-zh.svg", en: "nova-cells-en.svg" }, width: 440, height: 289,
          alt: { zh: "两次修改都标记甲、乙、丙三格，丁不受影响。第一次和从 10 变成 11，第二次仍是 11。", en: "Both edits flag A, B and C but leave D alone. The sum changes from 10 to 11, then stays at 11." },
          caption: { zh: "第一行是底稿。淡红处依 NovaLab 内核实测标出，数值另按算式列明。末行只调换两数的次序，乙丙虽仍是十一，也都须过目。", en: "The top row is the starting state. Shading shows the kernel’s recorded stale flags. The numbers are calculated separately. Even when the sum stays at 11, both dependent cells are flagged." },
        },
      },
      {
        id: "approach",
        title: { zh: "丁何以幸免", en: "Why D was spared" },
        body: {
          zh: [
            "笔记本把每一格 Python 拆开，记下它立过哪些名字，又借用过别格的哪些名字。乙用甲的数，丙用乙的和，两条线一接，甲虽没同丙说过话，改了甲，也得去知会丙。丁在纸面上离丙最近，倒不相干。若只图省事，从改动的一行往下统统重来，丁便白受牵连。",
            "为这几条线，我也向用笔记本的人讨了一点方便。同一个名字，不许今天在甲格定义，明天又在丁格另立一个。两格彼此等着对方先算，也要报出来。人家在草稿本上随手试试，原有把 x 写上十遍的自由。",
            "我既要他少写九遍，便欠他一个说得过去的缘故。隔了半个月再打开，光看纸上的字，就该能辨认此处的 x 究竟承谁的上文，用不着把半个月前按键的次序也背下来。",
            "这办法仍有管不到处。譬如代码原封未动，所读的文件被人换过。同一行字，明日去读，已是另一宗材料。单凭语法里找来的这几条线，无从知道昨夜文件夹里发生了什么。",
            "说一本笔记可以重算，离说一项研究可以重做，尚隔着好几层手续。",
          ],
          en: [
            "The kernel reads each Python cell for the names it defines and the names it borrows. C depends on B and B on A. D is nearest to C on the page and has no connection to it.",
            "There is a price. Separate cells cannot both define the same name, and circular dependencies must be resolved. A scratchpad affords the luxury of defining x ten times.",
            "My reason for asking people to give up some of that freedom is that a fortnight later they should be able to identify which x a calculation uses without remembering the order of their keystrokes.",
            "Identical code can read a file someone replaced overnight. A graph of names alone cannot tell me what happened in that folder.",
            "Rerunning a notebook falls well short of reproducing a study.",
          ],
        },
      },
      {
        id: "review",
        title: { zh: "这一回且慢按 Tab", en: "Before pressing Tab" },
        body: {
          zh: [
            "说到重算，我也不敢一味主张勤快。求和多做一遍，不过白费片刻，若下一格恰把表写回原文件，多做一遍，有时连供你比对的旧稿也没有了。所以做了三种处置，可让相干的格子接着算，可单作记号，也可临到要算先问一声。手头正在试一幅图，与正要交一张表，脾气自当不同。",
            "下图另开一局。助手说替我把合计数留一位小数，顺便起个名字。左边原稿，右边改稿，只添了寥寥几个字。倘本意是嫌表上小数太多，给读者看的时候少印几位也就够了。此处添的 round(1)，却把以后还要拿去用的数一道改了。",
            "试拿 10.03 和 10.04 来，列在纸上，都印作 10.0，自无不可。存在手里的也都变作 10.0，下一格再问孰大，岂非平白多了一个并列第一？所以红绿两栏摆在这里，我颇愿它碍手一回。",
            "按 Tab 便收，按 Esc 便退。至于这一位小数该在哪儿省掉，须得做这张表的人拿主意。",
          ],
          en: [
            "An extra sum is cheap. An extra write to a file can erase the previous version. NovaLab can rerun the affected cells, mark them or ask before proceeding.",
            "In a different run the assistant offers to round totals to one decimal place and name the result. The small addition on the right, round(1), changes the values consumed by later cells. I might only have wanted a tidier display.",
            "Print 10.03 and 10.04 as 10.0 and the table looks fine. Store them that way and the next cell may find a tie for first place. This is one interruption I welcome.",
            "Tab accepts the proposal and Esc declines it. Only the person making the table knows where the precision can be spared.",
          ],
        },
        image: {
          file: "nova-diff.webp", width: 1440, height: 900,
          alt: { zh: "第二格的红绿代码对照，附接受和拒绝按钮", en: "Red and green code comparison in cell two with Accept and Reject controls" },
          caption: { zh: "右侧多了 round(1)。建议仍在等待确认，原代码保留在左侧。", en: "The proposed round(1) appears on the right. The original stays on the left while approval is pending." },
        },
      },
      {
        id: "limits",
        title: { zh: "合上本子以前", en: "Before closing the book" },
        body: {
          zh: [
            "本子存作普通的 Python 文件，一页有一页的内核。请外面的模型帮忙，需给它看代码、报错、变量结构，有时还给一小段预览。预览限在四千零九十六字节以内。莫小看这点地方，一句人名地址绰绰有余，代码本身也可能早把材料写进去了。因而我宁肯把外发的项目列给人看，材料不便外传时，留在本机，配离线模型使用。",
            "还有一件应当附记。开头那笔演示数据，沈阳的两行，年份一为 2024，一为 2025。即便重算得了十一，倘有人竟把它题作“沈阳某年人口”，这本子也会泰然地让他印出来。",
            "算术我已替它辩护了半天，临了倒要替那个十说句公道话。它至少还挂着一张叫人起疑的字条。",
          ],
          en: [
            "Each tab has its own kernel and the notebook is an ordinary Python file. An external assistant can receive code, errors, variable structure and a preview capped at 4,096 bytes. A name and address fit comfortably inside that limit. The code itself may contain data. I want the user to see what goes out and be able to choose an offline model.",
            "One last detail. The two Shenyang rows are labelled 2024 and 2025. After a flawless rerun, someone could still put “Population of Shenyang in a single year” above eleven. The notebook would let them.",
            "For all my objections to ten, at least it carried a note inviting doubt.",
          ],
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
      zh: "一棵树上长了五篇论文。若有同学问我，五篇论文也值得动用一棵三维的红杉么？我想，照实说，拿半张纸抄五行题目，眼下便抄完了。我这一棵，只怕连树皮的纹理还没载完。",
      en: "Five papers on a redwood. Does a reading list of five really warrant a three-dimensional tree? In all honesty I could copy the titles onto half a sheet of paper before the bark texture finished loading.",
    },
    sections: [
      {
        id: "tree",
        title: { zh: "半张纸的好处", en: "In defence of half a sheet of paper" },
        body: {
          zh: [
            "这是我在学校做的一件参赛作品，取名溯源。做这种东西，很容易替读书人设想种种苦处，末了一一配给他按钮。我自己也是个学生，深知按钮多一个，便又多了一件可以借口用功而暂且不必读书的事。调树色，挪枝条，细看一张纸签怎样从叶后翻出来，皆饶有兴味。至于那篇英文论文，横竖已经收进来了，明日读亦可。",
            "且把这一层嫌疑摆在前头。下图的题目是铝合金薄壁多腔防撞梁。五篇文章，分作三枝，二、二、一。左边是照旧的一张单子。我有意没有把这张颇煞风景的单子撤掉。知道作者，记得题名头几个字，径往左边找，谁耐烦在林子里辨树叶？",
            "若只依稀记得，上次读到弯曲的时候，有一篇同旁边那篇恰好可以对读，题目倒一个字也记不真了，事情便两样。我想试试，能否把读到这里时左右放着哪几篇，也同题名、年份一道存起来。纸摊在一张大桌上，本来有这点好处。收进文件夹，反而失了。",
            "树替我试的是这件事。下次来，容我先认出一根枝，再去认字。至于能否比半张纸快，我没有作过这样的比较，姑且不替它报捷。",
          ],
          en: [
            "I made ClaimMap as a student competition entry. It is easy to imagine a reader’s troubles and supply a button for each. As a student I also know how many respectable ways a new button gives me to put off reading. The colour of the tree can occupy a delightful afternoon. The paper is safely filed. Tomorrow will do.",
            "The demo holds five papers on thin-walled aluminium crash beams, grouped two, two and one. I kept the unromantic list on the left. Remember the first words of the title and you can go straight there.",
            "Sometimes all I remember is that while reading about bending I set one paper beside another for comparison. I wanted to save that arrangement along with the authors and dates. Papers spread over a desk have this property. They tend to lose it in a folder.",
            "The tree is an experiment in finding a branch before recognising a title. I have never timed it against half a sheet of paper.",
          ],
        },
        image: {
          file: "claim-tree.webp", width: 1500, height: 680,
          alt: { zh: "五篇文献在三维红杉上分为三支，左栏为论文清单", en: "A five-paper reading list alongside a redwood with three labelled branches" },
          caption: { zh: "枝头的 2、2、1 是各支的篇数。树下的色带说明叶片与当前问题的相关程度。", en: "The branch counts are 2, 2 and 1. The colour scale below the tree indicates relevance to the question." },
        },
      },
      {
        id: "focus",
        title: { zh: "得了一百分的论文", en: "The paper that scored a hundred" },
        body: {
          zh: [
            "点开那片最红的叶子，右边展开一页标本。文章题作 Bending Collapse of Thin-Walled Multi-Cell Square Tubes。右栏顶上，有两个字很是神气，叫作“核心”，旁边又添了个 100。",
            "若我是赶着交作业的那一个，见了这一百分，恨不能把它连同篇名一起端端正正写进脚注。偏有一问很扫兴。我要写的是“用同样多的材料，添了内隔板，梁便更经得起弯折”，这一篇究竟许不许我这么写？",
            "看小图，能辨认出加载的位置和支承的办法。再看一眼，若只把原有的方管拦腰添几道壁，原先的壁厚一毫不减，材料已经用得多了。梁强了些，究竟强在格子分得好，还是强在多费了铝？若规定总质量相同，便得问哪一处减了厚度。带着这句话去翻尺寸表，忽然有了非看不可的几栏。",
            "我在这里举的是读图时该生的疑问，并没有据这一张小图断定原作者漏做了哪一项试验。恰相反，原文大可早已交代清楚。马虎的往往是写综述的我，把人家费半篇篇幅才交代停当的条件，到了自己纸上，省作一个“更”字。",
          ],
          en: [
            "Open the reddest leaf. The specimen on the right is Bending Collapse of Thin-Walled Multi-Cell Square Tubes. The label calls it a core paper and gives it 100.",
            "Tempting to carry that fine number straight into a footnote. But suppose I want to say that, for the same amount of material, adding partitions improves bending resistance. Does this figure license the sentence?",
            "I can see where the load and supports go. If I add partitions without thinning the original walls, I have used more aluminium. If I hold mass constant, where did the thickness come out? Suddenly there are columns in the dimensions table I have a reason to read.",
            "These are questions prompted by the image, not findings about an omission in the paper. The authors may have dealt with them at length. It is the reviewer who can compress half a paper’s worth of conditions into the single word “better”.",
          ],
        },
        inset: {
          after: 2,
          file: "claim-focus.webp", width: 1440, height: 900,
          alt: { zh: "红色叶片特写，右侧论文标本页展开三点弯曲示意图和摘要", en: "Close-up of a red leaf alongside the paper’s bending diagram and abstract." },
          caption: { zh: "论文标本页。先读图里的加载方式，再决定要不要把这篇论文放进比较组。", en: "The specimen view. Check how the load is applied before including the paper in a comparison." },
        },
        image: {
          file: { zh: "claim-section-zh.svg", en: "claim-section-en.svg" }, width: 440, height: 303,
          alt: { zh: "外宽相同的三根方管。原管截面积 1,536 平方毫米，等厚加隔板后为 1,904，减薄至约 3.19 毫米后恢复原用量。", en: "Adding a partition raises section area from 1,536 to 1,904 square millimetres. Thinning all walls to about 3.19 mm restores the original area." },
          caption: { zh: "我另画的算例，非论文数据。取同材同长、外边 100 毫米的直角方管。中图只添一片 4 毫米厚的隔板，便多用约 24% 的料。右图连隔板一同减薄，才好按等重来比。至于谁更耐弯，此图答不了。", en: "Illustration, independent of the paper. Assume sharp corners, 100 mm outer sides, equal lengths and one material. A 4 mm partition adds 24% more material. Thinning all walls restores equal mass. Bending strength remains an open question." },
        },
      },
      {
        id: "timeline",
        title: { zh: "早两年的人，未必是先生", en: "An earlier date confers no disciples" },
        body: {
          zh: [
            "再把五篇文章摊作年表。头一幅左栏的第一篇，在此处上排，仍旧是片红叶子。如今很易看出哪一篇在前。讲一门学问的来龙去脉，有了先后，笔下顿觉方便。“早在某年，某氏已经提出……继而某氏又在此基础上……”一段小小的学术史，眼看便要成了。",
            "我做这幅图，倒愈来愈怕“继而”以下那七个字。前后两篇若没有互引，或是同读了第三篇，或是各从各的难处着想，碰巧想到一处，年表上看去一般无二。纵然引了，后人也许正为驳前人而引。把参考书目查一遍，才好说他见过谁。要说他承了谁的办法，还须去读引用处上下几行。",
            "有些文献一时查不出年份。排图的人最不喜欢这等钉子户，往队尾一送，省事得很。可是读图的人会把队尾看作最新。我只好另辟一处，老老实实写上“年份待核”。少了一点齐整，总比无端替人排了辈分好。",
          ],
          en: [
            "Lay the five papers out by year and the red leaf from the first list reappears in the top lane. The chronology almost writes a little history for me. “As early as this year, so-and-so proposed … Building on that work …”",
            "It is the phrase “building on” that worries me. Both authors may have read a third paper, or arrived independently. Even a citation may introduce a rebuttal. A bibliography tells me whose name appears. To describe the debt I must read the surrounding sentences.",
            "A missing year is inconvenient for a designer. Put the item at the end and readers will take it for the newest. I gave undated papers a separate place labelled “year unverified”.",
          ],
        },
        image: {
          file: "claim-time.webp", width: 1440, height: 860,
          alt: { zh: "文脉年表把同一批叶片排在三条平行的研究分支上", en: "The five leaves arranged across three parallel research lanes in the timeline" },
          caption: { zh: "上排的红叶对应《Bending Collapse of Thin-Walled Multi-Cell Square Tubes》，也就是图 1 左栏的第一篇。", en: "The red leaf in the top lane is Bending Collapse of Thin-Walled Multi-Cell Square Tubes, first in the reading list in Figure 1." },
        },
      },
      {
        id: "notes",
        title: { zh: "一条颇不相干的便签", en: "A note from another subject" },
        body: {
          zh: [
            "几张验收图里，我独喜欢下面这张。满树讲的都是铝合金，粉红纸签上却堂而皇之写着，“这个比较方法能否用于口述史？”",
            "大约再没有比这更不像一条参考文献的了。然而读书读到一半，忽然想起隔壁一门功课来，正是常有的事。照规矩把它塞进某一篇的摘要，日后连自己也会疑心，研究汽车防撞梁的人，竟旁及口述史。随手关掉，又觉得可惜。于是给它一张小纸，许它待在书旁，许它同另一张纸牵线。",
            "这里有一桩我自己造出来的麻烦。用笔在书眉上划一线，墨水是我的，铅字是人家的，隔三年也还分得出。到了屏幕上，题名、摘句、机器写的相关理由、我随手作的联想，都从同一副字模里出来。一根线拉得笔直，两头扣得严丝合缝，简直比许多真正的引证还像真。故而每看见一根线，我得容人追问，究竟是谁连的？",
          ],
          en: [
            "My favourite acceptance screenshot puts a pink question among all that aluminium. “Could this comparison method be used in oral history?”",
            "It would make an absurd addition to a paper’s abstract. Yet remembering a problem from another class halfway through a reading is entirely ordinary. I wanted to give that thought a scrap of paper beside the book and let the reader connect it to another note.",
            "This creates a problem of my own making. On paper the ink in the margin is mine and the printed type belongs to the author. On screen the title, quotation, machine assessment and passing fancy come out of the same typeface. A perfectly drawn line can look more authoritative than a real citation. Who drew it?",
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
        title: { zh: "天黑以后", en: "After dark" },
        body: {
          zh: [
            "到此应当承认，山色、草地、随天光变暗的树，很多地方是我自己喜欢，才做进去的。若一定要替远处那座乞力马扎罗山也开列一条提高科研效率的功劳，实在难为它了。",
            "不过，夜景同白日并排看，有一点可以验收。换了天色，清单还在原处，枝上的二、二、一也没有对调。读者在此处认过了路，换一回灯光，不该又劳他认一遍。至于他肯不肯因喜欢这片景色，再回来读那半篇论文，且待他自己说。",
          ],
          en: [
            "I put in the mountain, the grass and the changing light because I wanted to see them. It would be hard on Kilimanjaro to demand evidence of improved research productivity as well.",
            "One thing I can check is whether readers have to learn the way again after dark. The list stays put. The branches still read two, two and one. Whether anyone returns for the unfinished paper because they like the view is for them to say.",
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
        title: { zh: "落笔时，且收起那棵树", en: "When it is time to write" },
        body: {
          zh: [
            "写到文稿里，溯源可以照眼前这一段找回几处原文，插入引注，末了把书目随 Markdown 一同取出。做到这一步，我倒希望那一百分的红叶子暂且退开，让我同原文单独对一对。",
            "比方前面那句话，眼下还没查着两组的用料，便把“用同样多的材料”几字圈起来，等我去查。若查罢竟须把整句话划掉，这半日翻书便已有了结果。可惜在通常的写作统计上，倒是少写了一行。",
          ],
          en: [
            "While I draft, ClaimMap retrieves passages for the paragraph at hand, inserts citations and exports a Markdown bibliography. At that point I would like the red leaf and its hundred points to step aside.",
            "Circle “for the same amount of material” until I have checked it. If an afternoon in the literature makes me cross out the whole sentence, the afternoon has produced a result. By the usual measure of a writing day, I am one line behind.",
          ],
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
      zh: "宋人记天关客星，写了“岁余稍没”四个字。我在程序里也替它写了一笔，六百四十二天。两相比较，仿佛我隔了近千年，所知倒比当日守在天底下的人还精确些。这个便宜，我不敢占。",
      en: "The old account of the guest star at Tianguan says that after more than a year it gradually faded. In my program I wrote 642 days. Nearly a millennium later I seem to know the matter more precisely than the people who watched it. I cannot quite take credit for that.",
    },
    sections: [
      {
        id: "guest",
        title: { zh: "多出来的那一天", en: "The extra day" },
        body: {
          zh: [
            "观星是我做的一架离线天文馆。要说它的来历，倒不妨先看一件小得不能再小的事。把年月拨回一〇五四年，天关近旁多出一颗星，日子往后推，它渐渐暗去。推到哪一日，才好叫它从画面上消失呢？",
            "书里用一个“稍”字，尽了责任。我写程序，若也在那一行填一个“稍”字，机器却断然不肯通融。它每画一帧都来问，此刻还画不画？画多亮？同一件事，到了两种笔底下，各有各的难处。",
            "我把天关客星这一条记录翻开。里头存着《宋会要辑稿》和《宋史》的摘文，也存着作图要用的几项数，极盛取负六等，可见期取六百四十二日。程序以所记那一天作极盛，往前拨四天，叫它由暗而明，往后则把星等一路推到六等。再过一天，函数不再给它一个亮度。于是有了干净利落的第六百四十三天。",
            "这个日子，若说是我那段程序的事，确凿无疑。若说那天恰有个人在某处抬头，前一晚尚且看得明白，这一晚便再看不见，凭我这一行程序，哪里说得上来。莫说千年前，就是今日同站一处，你我两人的眼力还不见得一般。",
          ],
          en: [
            "StellarView is an offline planetarium. Set the date to 1054 and a star appears near Tianguan. Move forward and it fades. On which day should I stop drawing it?",
            "A chronicler can write “gradually”. The program asks on every frame whether to draw the star and how bright to make it.",
            "The record keeps historical passages alongside rendering parameters. I use a peak magnitude of minus six and a visibility window of 642 days. The model rises over four days to a peak on the recorded date, then moves linearly in magnitude towards six. One day beyond the window the function returns no brightness at all. Thus I have a quite definite day 643.",
            "That date is a fact about my function. It says little about whether someone stood outside on two successive evenings and saw the star on only the first. Even standing side by side today, you and I might disagree.",
          ],
        },
        inset: {
          after: 3,
          file: { zh: "stellar-fade-zh.svg", en: "stellar-fade-en.svg" }, width: 440, height: 344,
          alt: { zh: "模型用四天由正六等升至负六等，再用 642 天降至正六等。", en: "The model brightens from magnitude +6 to −6 in four days and fades to +6 over 642 days." },
          caption: { zh: "照观星的光变函数作图，极盛日记作零。为看清左边四天，特将这一段横轴放大。右边走到第 321 日恰为零等，乃程序推算，史书里并无这一笔。", en: "StellarView’s rendering model, with the four-day rise enlarged. Day zero is the assumed peak. Magnitude zero on day 321 comes from interpolation, not an observation." },
        },
      },
      {
        id: "verify",
        title: { zh: "谁来考这颗星", en: "What the tests examine" },
        body: {
          zh: [
            "这次翻检观星的源代码，单在 src 目录下就数得一百一十九个测试文件。这个数目倘印在介绍页上，颇有精密仪器的气派。单拿客星这一份出来看，倒都是些老实问题。记录当日亮度合不合设定？过了一百日、四百日，次序有没有弄反？可见期末一日，是否恰到六等？再添一日，果然隐去了么？",
            "星等这把尺子有些别扭，数目愈大，星愈暗。若是我把加减号写反，宋人那颗星便要一天亮过一天，及至规定的末日，忽地熄灭。测试能拦住我闹这种笑话。可是那四日的上升，六百多日之间每日怎样暗下去，都照我给的法子推出来。叫程序依我之法算，再依我之法校，二者相合，至多表明我没有自相矛盾。",
            "所以岁差那边另有几道我较喜欢的题。先把时刻拨到星表所用的基准，转换前后应当仍在原处。再把天球整体转一转，两星相隔的角度不该因此伸缩。还有一道，拿米乌斯《天文算法》例 21.b 里英仙座的一颗星来核。头两道查我自家的首尾，后一题总算请了个外人来。",
          ],
          en: [
            "I counted 119 test files under src in the version I revisited. The guest-star tests ask modest questions. Is the peak where I put it? Have I reversed the order at days 100 and 400? Does the last day reach magnitude six? Is the next one outside the window?",
            "Larger magnitudes mean fainter stars. A sign error could make the star brighten until it vanished. A test can spare me that embarrassment. But a test derived from my own four-day rise and subsequent decline can establish only that the implementation agrees with its assumptions.",
            "I particularly like three checks on precession. At the catalogue epoch the transformation should leave positions unchanged. A rigid rotation should preserve the angular separation between two stars. Then there is example 21.b for a star in Perseus from Meeus’s Astronomical Algorithms. At last we have invited an outside examiner.",
          ],
        },
      },
      {
        id: "approach",
        title: { zh: "谁的北方", en: "Whose north?" },
        body: {
          zh: [
            "在这架天文馆里，勾陈一、帝星、织女一、河鼓二，都得用两数记明在天球上何处。名字倒有一种诱人的便利。譬如说到北极星，仿佛古今凡指南道北的，都可循着这三个字找到今日这一颗。岁差算进去，便不容如此省事。把年头往远处拨，今日离北天极很近的那颗星，未必还占着这份便利。",
            "我把中国的三垣二十八宿同西方星座并列，许人随手切换。按钮只须按一下，委实太方便了。两套线画在同一片天上，笔画一般粗细，叫人疑心古今中外不过各替几颗星另起了个名。其实连哪几颗该同看，哪一片空地也值得给个名字，画线的人各有主张。换了一回线条，眼光便换了一回。",
            "拿天关来说，今日知道这一带有蟹状星云，再回来看客星，眼睛自有去处。当日记它的人，先须从极熟的一片天里，认出一件素来没有的东西。我们费心把星的位置推回去，却把答案预先印在旁边了。",
          ],
          en: [
            "The star we call Polaris today does not keep the same distance from the celestial pole through the centuries. Precession makes it inconvenient to carry a familiar name backwards in time as though it were a permanent address.",
            "StellarView lets a reader switch between the Chinese enclosures and lunar mansions and Western constellations. I may have made this too easy. The identical line weight makes them look like two sets of names for a common drawing. The choice of which stars belong together, even which gaps deserve notice, changes where the eye goes.",
            "Knowing the Crab Nebula gives a modern visitor somewhere to look. An observer of the guest star had to notice a newcomer in a deeply familiar sky. I have taken pains to move the stars back in time and left the answer printed beside them.",
          ],
        },
        inset: {
          after: 1,
          file: { zh: "stellar-pole-zh.svg", en: "stellar-pole-en.svg" }, width: 440, height: 322,
          alt: { zh: "公元 185 年帝星距北天极约 8.85 度、勾陈一约 10.74 度。到 2000 年两者分别约 15.84 度和 0.74 度。", en: "Kochab and Polaris lie 8.85° and 10.74° from the pole in 185 CE. By 2000 the distances are 15.84° and 0.74°." },
          caption: { zh: "取项目星表的两颗星，以观星的岁差程序推算，未计恒星自行。曲线越低，离北天极越近。公元 185 年，两星中帝星较近。到了 1054 年，勾陈一约隔 5.9°，帝星已隔 12.0°。", en: "The project’s precession routine applied to two fixed J2000 positions, ignoring stellar proper motion. Lower is closer. Kochab was nearer in 185 CE. By 1054 Polaris was 5.9° from the pole and Kochab 12.0°." },
        },
      },
      {
        id: "laniakea",
        title: { zh: "且把镜头往后让一让", en: "Stepping back" },
        body: {
          zh: [
            "我还有一件很不合考据脾气的嗜好，爱把鼠标滚轮一直往后拨。头顶几颗认得的星散了，近邻的恒星、银河、本星系群依次退去，到了下图这一站，中央又有一团亮得出奇。若把下头那一行字遮住，单看一个亮心，四下星星点点，倒很容易以为方才离开不远。",
            "这便是画面给我的第二个难题。尺幅总共这么大，一团东西占了半屏，走了老远，另一团又占半屏。看上去大小相仿，可供比较的那把尺子早已换过许多回。缩放若不连贯，人看不出两站的关系。若连贯得太好，又仿佛乘一架极快的车，沿途景致尽可拿肉眼看见。",
            "所以旅程到了拉尼亚凯亚，我仍把站名、尺度同进度留在下面。颇占地方。偶尔让眼睛离开那片亮光，去读一读底下那几个小字，正是我所希望的停顿。",
          ],
          en: [
            "I also like to keep turning the wheel. Familiar stars disperse, the Milky Way and Local Group recede, and a bright knot fills the centre again. Cover the legend and it is surprisingly easy to imagine we have barely moved.",
            "One bright object occupies half the screen. Much later another does too. The ruler has changed several times. Break the journey into abrupt cuts and the relationship disappears. Make it perfectly smooth and the scenes begin to look like views from the window of a very fast train.",
            "At Laniakea I still reserve space for the name, scale and progress. The moment when the eye drops from the bright centre to read those small words is a pause I wanted.",
          ],
        },
        image: {
          file: "stellar-cluster.webp", width: 1440, height: 960,
          alt: { zh: "观星的拉尼亚凯亚视图，蓝白光点密集地聚在中央", en: "Blue and white points converge in the centre of the Laniakea view" },
          caption: { zh: "拉尼亚凯亚。试着记住中央亮斑和右上方稀疏区域的明暗差别。", en: "Laniakea. Compare the bright core with the sparser field in the upper right." },
        },
      },
      {
        id: "web",
        title: { zh: "一场不能倒放的天象", en: "A sky without a rewind button" },
        body: {
          zh: [
            "再让一步，到了宇宙网，光聚在两旁。我倒喜欢看当中那一大块暗处。顺着右边的细丝看，几处分岔，几处合拢，才把这片空地方的形状衬了出来。走到此地，前头那一颗客星，早已无从指给人看了。",
            "我可以随时把旅程倒过来。回到银河，回到天关，把年份改回去，再看一遍。晓得明日它还亮，晓得六百多日之后它要隐去，晓得千年之后的人要怎样称呼它留下的东西。一切都晓得了，独有一件最切身的事忘了。",
            "那人看见它的头一晚，哪里晓得明日还有没有呢？",
            "我若再做一回古今对照，想试试把旁边那张说明先合起来，连那条走得到头的进度也暂且藏了。许人自己在星间找一找。找到之后，且停在那一晚，毋庸急着替他过完余下的六百四十二天。",
          ],
          en: [
            "At the cosmic web I find myself looking at the dark middle. The threads on the right fork and rejoin until the empty region acquires an outline. By now I could hardly point out the guest star.",
            "I can reverse the journey, come back to Tianguan and play it again. I know the star will shine tomorrow. I know what later observers will call its remnant. In all this knowledge I have forgotten something rather immediate.",
            "On the first evening, how could an observer know whether it would be there tomorrow?",
            "If I revisited this scene I would try closing the explanation and hiding the progress bar with its perfectly knowable end. Let someone find the star. Then leave them that first evening without hurrying through the next 642 days.",
          ],
        },
        image: {
          file: "stellar-web.webp", width: 1440, height: 960,
          alt: { zh: "宇宙网视图，右侧蓝白细丝在暗区边缘交汇", en: "Bright filaments meet along the edge of a dark region in the cosmic web view" },
          caption: { zh: "宇宙网。右侧的细丝和左侧的亮团之间，留着大片暗区。", en: "The cosmic web. A broad void separates the threads on the right from the bright mass on the left." },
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
      zh: "一张空表，送进去一条帖子，回说重复。旧库里偶有重帖，倒还罢了。偏是为防混入旧账，特地另开的一个空库。写这篇小记，原想拿三条假数据演一遍去重的办法，不料第一条就把自己难住了。",
      en: "An empty table, one post, and the answer came back “duplicate”. I had opened a fresh in-memory database expressly to keep earlier entries out. I had set out to demonstrate deduplication with three invented records. I got stuck on the first.",
    },
    sections: [
      {
        id: "identity",
        title: { zh: "且把三条账记明白", en: "Three entries in the ledger" },
        body: {
          zh: [
            "我做这套采集程序，起因是一份汽车舆情的数据需求。九个平台，四十一个车系，帖子归帖子，评论归评论，末了须交成几张彼此对得上的表。主帖二十七栏，十三栏必填，评论另有十一栏。把这些数目开列出来，倒像一件很有规模的事业。其实要问它一句极平常的话，倒费踌躇。",
            "譬如有三处见到一篇车评。先在甲站的车系页见到，后在甲站搜索页又见到，末了在乙站见到一篇，编号适巧相同。问这一日共得几篇？",
            "若我是替人查这篇车评传得有多远，前两回露面，倒都有记下的价值。若我是替编辑备一份剪报，两张一模一样的剪报订在一处，未免可笑。至于乙站那一篇，纵然一字不差，底下聚着另一班读者，议论也自不同。把它撕去，连那一班人的话也就无处安放了。",
            "我取了一个极笨的办法。一个平台的一张帖子占一行。平台和帖号两个都同，算重见。换了平台，帖号相同也照收。这个规矩一立，所回答的问题便定了，问的是收存了几个可以各自挂上评论的帖子。",
          ],
          en: [
            "I built the collector for an automotive research brief covering nine platforms and forty-one model lines. The post table has twenty-seven fields, thirteen required. Comments have eleven of their own. A substantial inventory, until somebody asks a very ordinary question.",
            "A review turns up on a model page and again in search. A second site has a post with the same number. How many posts did we find?",
            "For a study of visibility, both appearances on the first site matter. An editor making a press file would find identical clippings tiresome. On the second site even a verbatim copy may have an entirely different conversation beneath it. Throw it away and there is nowhere to put that conversation.",
            "I settled on one row per platform and post ID. This counts places where a discussion can be attached. It settles very little about how many distinct ideas circulated.",
          ],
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
        id: "empty",
        title: { zh: "空库里来的重帖", en: "A duplicate in an empty database" },
        body: {
          zh: [
            "照这本账，三次应当添两行。为免旧账搀进来，我用项目里的存储程序，另开一个只活在内存里的空库。第一回图省事，只填平台、帖号、点赞数。连送三回，回回报新增零、重复一。再从表里往外读，一行也无。",
            "程序委实冤枉。主帖的评论数、分享数原是必填的，我把它们空着，数据库不肯收，很有道理。可是程序也冤枉了我。它用的是 SQLite 的 INSERT OR IGNORE，遇到重号不写，遇到这两栏不许空而偏偏空着，也不写。往下只查添了几行，凡没添进去的，一律在“重复”名下记上一笔。",
            "这里有两件事，须分开说。这是我拿不齐全的字典直接试存储层所得的结果。平日采集，前头还有整理格式的手续。凭这次试验便说九个平台都在丢帖，未免武断。然而凭一张报表说，未入库的已经查明确系重帖，也一样武断。",
            "我从前怕一条东西记上两次，特地设法防它。及至防住了，一条东西一次也没记上，倒也能借这条规矩领一张收据。颇有些讽刺意味。",
          ],
          en: [
            "I opened an in-memory database with the project's storage code. To save time I supplied only the platform, ID and like count. Three calls each reported zero additions and one duplicate. A direct read found no rows.",
            "I had omitted the required comment and share counts. The database was quite right to refuse the rows. The surprising part was the receipt. SQLite’s INSERT OR IGNORE skipped both a conflicting key and a missing mandatory count. The caller checked the number of inserted rows and booked every refusal as a duplicate.",
            "I passed incomplete dictionaries straight to the storage layer. Normal collection also has a preparation step. This experiment cannot establish that live feeds lost posts. It does establish that the duplicate total alone cannot tell us why a record was refused.",
            "I had been so intent on keeping a post from being entered twice that a post entered zero times could now get a receipt saying it was already there.",
          ],
        },
      },
      {
        id: "order",
        title: { zh: "照旧是两篇，赞数却不同", en: "Two posts either way" },
        body: {
          zh: [
            "把必填项补齐，再试，果然收了两篇。甲站的七三一号，头一回三个赞，第二回三十个赞，乙站五个。读出来，甲三乙五。另开一个空库，单把甲站两次送入的次序掉换，读出来，甲三十乙五。两本账册，篇数相同，重复数相同，连哪两篇也相同。倘使拿去合计热度，一本是八，一本便是三十五了。",
            "我特意把“送入的次序”几字写清楚。程序保留的是先写进去的那一笔。哪个页面先采，哪一批先交，哪一回因故耽搁，都可以左右它。说它是发帖时的数目，固然不确，说是截至交表时的数目，亦无根据。",
            "假如只为找回原帖，这点毛病无关宏旨。若要据此断言某车这几日忽然受人注意，少不得另记一份随时间变动的账，每回看到几时、几赞，逐笔留底。至于从未再去看过的日子，空着就是。把前日的三赞抄到今日，再画一条平线，读的人还道整整两天没有人按过那个钮。",
          ],
          en: [
            "After I filled in the required fields, the expected two posts appeared. Post 731 on site A had three likes on one sighting and thirty on the next. The post on B had five. I read back three and five. In a fresh database I reversed just the two entries from A. Now I read thirty and five. Same posts, same duplicate count, total likes either eight or thirty-five.",
            "The order here is the order of insertion. Page order, batch order and delays can all affect it. The surviving figure need not be the count at publication or at delivery.",
            "For a reading list that may be fine. A claim about growing interest requires a separate history of observations and their times. Carrying three likes forward over an unobserved day would draw a reassuring flat line where nobody actually looked.",
          ],
        },
        inset: {
          after: 1,
          file: { zh: "post-order-zh.svg", en: "post-order-en.svg" }, width: 440, height: 283,
          alt: { zh: "甲站先写入 3 赞或 30 赞，乙站始终为 5 赞。两次读回的合计相差 27。", en: "Site A first enters with 3 or 30 likes. Site B always has 5. The two totals differ by 27." },
          caption: { zh: "同样三笔虚构记录，分两回送入空库，条尾是读回的合计。两回各存两帖、各报一次重复。换一个先后，八便成了三十五。", en: "Two fresh databases, the same three fictional records. Both runs stored two posts and rejected one duplicate. Reversing two writes alone moved the total from 8 to 35." },
        },
      },
      {
        id: "export",
        title: { zh: "一篇无人答话的文章", en: "A post with no replies" },
        body: {
          zh: [
            "再说评论。姑且设甲有十人答话，乙无人理会。图查阅方便，把主帖与回话横着接起来，一行一答，甲便在表里出现十回，乙倘用的是只取两边都有的接法，竟连姓名也一并抹去。若这时按行数算各车系的声量，大家正在热烈争论的那一篇，也就替自己多投了九票。",
            "所以我把两张表分交。要数帖，先在主帖表里数。要看讨论，再循着原帖找回去。时间统一到东八区，属地只留到省，这些是为了便于并读。平台上原来各不相同的“看过”“赞过”“转过”，虽可安放在齐整的栏里，涵义未必从此齐一。",
          ],
          en: [
            "Suppose A has ten replies and B has none. Join posts to replies using only matching rows and A appears ten times while B vanishes. A row count now gives the most disputed article nine extra votes.",
            "I export the tables separately. Count posts in one and follow the links to read the discussion in the other. A common time zone and province-level locations make the rows easier to read together. Identical column headings cannot guarantee that two platforms count a view or a share the same way.",
          ],
        },
        inset: {
          after: 1,
          file: { zh: "post-join-zh.svg", en: "post-join-en.svg" }, width: 440, height: 286,
          alt: { zh: "只保留匹配的回复后，有十条回复的甲帖出现十遍，无回复的乙帖消失。", en: "An inner join repeats post A ten times and drops post B because it has no replies." },
          caption: { zh: "假设一条回复占一行，只收两表都对得上的记录。右边十行都出于甲。纵把右栏重帖再删一遍，也找不回乙了。", en: "Illustrative inner join with one row per reply. All ten rows belong to A. Even deduplicating the result cannot bring B back." },
        },
      },
      {
        id: "approach",
        title: { zh: "何日算是查过", en: "Which days did we check?" },
        body: {
          zh: [
            "九个平台各有各的脾气。一个账号昨天还进得去，今日要重新登录。页面开得好好的，正文只肯露半截。把一张日历交给程序，叫它逐日照办容易，叫它事后说明哪一日到底办成了几分，难得多。我把登录探活、到期预警、低频轮询和演练分开做，便为着哪一处停下来，能有个地方可查。",
            "还有一层不大惹人注意。四十一个车系是事先开给程序的单子。凡未列名者，本来就没有同等的机会入选。一个人恰巧不提车名，或单说一句“这毛病我也有”，离开了上文，连他在说哪一辆车也难断定。表做得再齐，拿来代天下车主说话，总嫌冒昧。",
          ],
          en: [
            "A login that worked yesterday can expire today. A page may open while showing only an excerpt. Session checks, expiry warnings, low-frequency scheduling and dry runs help locate interruptions after the fact.",
            "The forty-one model lines were chosen in advance. Others never had the same chance of inclusion. Someone who replies “Mine does that too” may not even name the car. A tidy export is a poor warrant for speaking on behalf of all drivers.",
          ],
        },
      },
      {
        id: "limits",
        title: { zh: "在收据上添一栏", en: "One more line on the receipt" },
        body: {
          zh: [
            "倘再改这套程序，我愿先把收据改一改。新增若干，确已重见若干，因缺项退回若干。退回的，写明所缺，容人补正。至于某日某帖究有多少人赞同，且容我再问一句，您是哪一天去看的？",
            "原想替三条记录作个注脚，写到这里，反欠了第一条记录一张退条。",
          ],
          en: [
            "My first revision would be a better receipt. How many were new, how many were confirmed repeats, how many came back for missing fields? State which fields, so they can be supplied. And before reporting a like count, give the date of the observation.",
            "I set out to annotate three entries. I still owe the first one a rejection slip.",
          ],
        },
      },
    ],
  },

  // ───────────────────────────── Archive ─────────────────────────────
  {
    slug: "dialog-transcribe",
    coverLabel: { zh: "两口编钟下方，黑红两行短横记录两路声音", en: "Two bronze bells above rows of black and red strokes representing two voices." },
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
    coverLabel: { zh: "青铜锣的弧纹向外延伸，与朱红色录音波形相交", en: "Arcs radiate from a green bronze gong through a vermilion audio waveform." },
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
    coverLabel: { zh: "五枚金黄方块从方格纸排入靛蓝古钱的方孔", en: "Five yellow squares lead from a grid into the square opening of an indigo coin." },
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
    coverLabel: { zh: "深绿底上，一束白光穿过三棱镜，分成三道色带", en: "A beam of white light splits into three bands of colour through a prism on dark green." },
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
    coverLabel: { zh: "墨线穿过蓝白相间的折页，起伏之后渐渐平直", en: "An undulating ink line straightens across blue and cream accordion folds." },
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
    coverLabel: { zh: "一扇蓝色桌面窗口叠在黑色木窗格上", en: "A blue desktop window overlaps a black wooden lattice." },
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
    coverLabel: { zh: "一道飞白墨痕斜穿朱红圆盘", en: "A sweeping dry brushstroke crosses a vermilion disc." },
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
    coverLabel: { zh: "朱红底上两栏长短不一的白线，与成排的木活字背面并列", en: "Two columns of cream rules on red sit beside rows of wood type seen from the back." },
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
/** has a write-up of its own at /work/<slug> */
export const hasWriteUp = (w: Work) => Boolean(w.featured && w.sections?.length && !w.page);
export const hasPage = (w: Work) => Boolean(w.page || hasWriteUp(w));
/** where a work with a page is (unlocalised) */
export const workPath = (w: Work) => w.page ?? `/work/${w.slug}`;
