/**
 * The dormitory study: sixteen interviews about staying in. The interviews are in dorm-interviews.ts;
 * every number here is counted from them, person by person, and none is taken over from the group's
 * original report, which counted coded passages (its "stays in 12, does not 5" adds up to more than
 * sixteen people). No university, subject or year of study is named, and names keep the family name only.
 */
import type { Study } from "../research";

export const DORM = "dormitory-life";

export const dorm: Study = {
  slug: DORM,
  field: "social",
  topic: "population",
  date: "2026-12-22",
  cover: { scene: "ln-crowd", tone: "gray" },
  pages: ["overview", "explore"],
  title: { zh: "论宅：十六个大学生为什么待在宿舍", en: "Staying in: why sixteen students keep to their rooms" },
  dek: {
    zh: "十六次访谈，九个问题。同样待在宿舍，有人在充电，有人在躲，有人只是没处可去；想改变的，都是说自己宅的人。",
    en: "Sixteen interviews, nine questions. In the same rooms some recharge, some hide and some simply have nowhere to go; and everyone who wants to change calls themselves one who stays in.",
  },
  period: { zh: "2025 年", en: "2025" },
  hero: [
    { text: { zh: "待了一天以后，仿佛整个世界和我已经无关了。", en: "After a day in, it's as if the whole world had nothing to do with me." }, from: { zh: "访谈 08 · 李*", en: "Interview 08 · Li *" } },
    { text: { zh: "确实很快乐，但是一种虚幻的快乐。", en: "It truly is happiness, but an unreal kind." }, from: { zh: "访谈 12 · 薛**", en: "Interview 12 · Xue **" } },
    { text: { zh: "上学的时候，也没有什么地方可以去啊。", en: "In term time there's nowhere to go anyway." }, from: { zh: "访谈 16 · 鲍**", en: "Interview 16 · Bao **" } },
  ],
  intro: {
    before: { zh: "这项研究访谈了", en: "This study interviewed" },
    count: "16",
    after: { zh: "名男大学生，问他们课余为什么待在宿舍。", en: "male undergraduates about why they spend their free time in the dormitory." },
    tail: { zh: "下面是他们说的。", en: "Here is what they said." },
  },
  dots: { caption: { zh: "", en: "" }, unit: "人", groups: [] },
  findings: [
    {
      id: "words",
      title: { zh: "同一个“宅”字，十六个人说的不是一回事", en: "One word, and sixteen people do not mean the same by it" },
      deck: [],
      body: [
        {
          zh: "有人说，除去睡觉，一天得有八个小时待在一处才算宅；有人说，正常时间有一半在宿舍就算；有人说，在宿舍里学习不算。还有一位大部分时间都待在宿舍，却说“待在宿舍不算是宅”。按各人自己的说法，十一个人宅，五个人不宅。",
          en: "One says it takes eight waking hours in one place. One says half of your normal time in the dormitory will do. One says studying there does not count. And one, who spends most of his time in the room, says that “being in the dormitory isn't staying in”. By their own accounts eleven stay in and five do not.",
        },
      ],
    },
    {
      id: "screens",
      title: { zh: "人人的一天都落在屏幕上，问起缘由，只有三个人提到屏幕", en: "Every day ends up on a screen, yet only three name the screen as the reason" },
      deck: [],
      body: [
        {
          zh: "说起宅着的一天，十六个人都说到手机、电脑或游戏。换个问法，问为什么不出去，答案就散开了：七个人不想应酬，四个人没处去或没人约，四个人嫌花钱，四个人嫌费力气。屏幕多半是待下来以后的事，不是待下来的缘由。",
          en: "Describing a day in, all sixteen speak of a phone, a computer or games. Ask instead why they do not go out, and the answers scatter: seven would rather not deal with people, four have nowhere to go or nobody to go with, four mind the cost, four mind the effort. For most, the screen is what they do once they have stayed, not why they stay.",
        },
      ],
    },
    {
      id: "likeness",
      title: { zh: "提问给的词是“充电区”，更多的人选了“避难所”", en: "Offered “a charging station”, more of them chose “a shelter”" },
      deck: [],
      body: [
        {
          zh: "问宿舍像什么时，提纲里举了充电区和避难所两个例子。打了比方的十一个人里，四个说避难所，三个说充电，两个说像家，一个说是舒适圈，还有一个说像啃老族：“没什么事做，然后天天花钱。”想躲开的多半是人情往来和可去可不去的活动。",
          en: "Asked what the dormitory is like, they were given two examples, a charging station and a shelter. Of the eleven who made a comparison, four said a shelter, three a charger, two home, one a comfort zone, and one said it was like living off one's parents: “Nothing to do, and spending money every day.” What they shelter from is mostly social duty, and activities one could take or leave.",
        },
      ],
    },
    {
      id: "nights",
      title: { zh: "记得住的好时候多半有人在，糟的时候饿着肚子", en: "The good times they remember mostly have company in them; the bad ones, an empty stomach" },
      deck: [],
      body: [
        {
          zh: "五个人讲了特别好的一次，其中三次是和别人在一起：冬夜关了灯跟同学玩，几个人都在、各自专注做事，和朋友打了一下午游戏。四个人讲了特别糟的一次，两次是玩到没吃饭，一次睡到傍晚七点多，醒来宿舍里一个人也没有，还有一次是突然断了电。",
          en: "Five told of an especially good time, and in three of those others were there: playing with classmates after lights out on a winter night, everyone in the room absorbed in their own work, an afternoon of games with friends. Four told of an especially bad one: twice they had gone without meals, once a man slept until past seven in the evening and woke to an empty room, and once the power went off.",
        },
      ],
    },
    {
      id: "dawn",
      title: { zh: "想改变的六个人，都是说自己宅的人", en: "The six who want to change all say they stay in" },
      deck: [],
      body: [
        {
          zh: "说自己不宅的五个人里，四个答了最后一问，都想保持现状。说自己宅的十一个人里，四个想继续，六个想改变，一个说要“让未来的自己做出选择”。他们想改的不是待在宿舍本身，而是待完之后的感觉：“一天一点事儿也没干，全玩了。”",
          en: "Of the five who say they do not stay in, four answered the last question, and all four would keep things as they are. Of the eleven who say they do, four would go on, six want to change, and one would “let my future self choose”. What they want to change is less the room than the feeling afterwards: “Not one thing done all day. It all went on play.”",
        },
      ],
    },
  ],
  method: { lead: { zh: "", en: "" }, steps: [] },
  avail: { line: { zh: "十六份访谈的整理稿都可以逐份读，每段回答标着它谈到了什么。", en: "All sixteen edited interviews can be read one by one, each answer marked with what it speaks of." } },
  caveat: {
    zh: "十六个人说明的是可能的缘由有哪几种，不是各种缘由占多少。他们来自同一所大学的同一个学院，都是男生，结论不能推到别的学生身上。",
    en: "Sixteen people can show what kinds of reasons there are, not how common each one is. They come from one college of one university and are all men; nothing here can be extended to other students.",
  },
  closing: { statement: { zh: "", en: "" }, links: [] },
};

/** what the windows say at each step: the interviewees' own words, cut to the size of a window */
export const SAID: Record<"define" | "pull" | "good" | "bad" | "next", Record<number, { zh: string; en: string }>> = {
  define: {
    1: { zh: "只要能不出去就不出去。", en: "If you can avoid going out, you don't." },
    2: { zh: "正常时间一半都要待在宿舍。", en: "Half your normal time is spent there." },
    3: { zh: "停留在虚拟世界，在电脑上跟别人交流。", en: "Living in the virtual world, talking through a computer." },
    4: { zh: "无论方不方便，都待在那个屋子里面。", en: "Convenient or not, staying in that room." },
    5: { zh: "在学习，我认为这不应该称之为宅。", en: "Studying in there shouldn't be called staying in." },
    6: { zh: "他更倾向于选择在家的活动。", en: "Leaning to what can be done at home." },
    7: { zh: "至少有八个小时宅在一个地方，才算得上宅。", en: "At least eight hours in one place before it counts." },
    8: { zh: "一天的绝大部分时间都在宿舍吧。", en: "Spending most of the day in the dormitory." },
    9: { zh: "较少的社交，喜欢独自一个人做自己的事。", en: "Less socialising. Doing your own things alone." },
    10: { zh: "每天趴在宿舍里面，就是没地方想去。", en: "Sprawled in the room, nowhere you want to go." },
    11: { zh: "空闲时间大部分都待在家里。", en: "Spending most free time at home." },
    12: { zh: "不仅想待在这里，而且沉迷于某一些东西。", en: "Not only wanting to be there, but lost in something." },
    13: { zh: "除了上课吃饭，其他时间就不出去。", en: "Apart from classes and meals you don't go out." },
    14: { zh: "不受外界干扰的一个状态。", en: "Undisturbed from outside." },
    15: { zh: "每天待在宿舍里打游戏。", en: "In the room playing games every day." },
    16: { zh: "待在宿舍不算是宅。", en: "Being in the dormitory isn't staying in." },
  },
  pull: {
    4: { zh: "更为舒适，躺在床上打游戏。", en: "More comfortable: lying in bed with a game." },
    12: { zh: "有一件值得他沉迷的事，在网络空间中。", en: "Something worth being lost in, online." },
    13: { zh: "因为这个游戏，对我吸引力太大了。", en: "Because games pull at me too hard." },
  },
  good: {
    4: { zh: "冬天夜里，一起玩，灯关了之后，这种感觉特别好。", en: "A winter night, playing together after lights out. Wonderful." },
    5: { zh: "我们几个人都在的情况下，大家都在专注做事。", en: "All of us in the room, everyone absorbed in their work." },
    11: { zh: "打了一下午游戏，和朋友。", en: "An afternoon of games with friends." },
    13: { zh: "下午打游戏，连赢了两把，高兴坏了。", en: "Won twice in a row and was over the moon." },
    15: { zh: "社团的工作，在宿舍里就能完成，比较充实的。", en: "Finished my society's work in the room. Fulfilling." },
  },
  bad: {
    2: { zh: "一睁眼就 12 点了，中午也没有吃饭。", en: "I opened my eyes and it was noon. No lunch." },
    3: { zh: "中饭晚饭都没吃，晚上饿得有点晕了。", en: "Neither lunch nor dinner. Dizzy with hunger by night." },
    8: { zh: "睡到傍晚 7 点多，宿舍里一个人也没有。", en: "Slept past seven in the evening. Nobody in the room." },
    16: { zh: "突然断电了，要交电费，我还不会交。", en: "The power went off, and I didn't know how to pay." },
  },
  next: {
    1: { zh: "暂时没有想改的。", en: "Nothing I want to change for now." },
    2: { zh: "现在这个比较宅的状态是非常好的。", en: "This way of staying in is very good." },
    3: { zh: "可能也会考虑让自己多宅一宅。", en: "I might even think of staying in more." },
    4: { zh: "我觉得目前就可以，现在就挺好的。", en: "It's fine as it is. It's good now." },
    5: { zh: "（录音到这里停了）", en: "(the recording stops here)" },
    6: { zh: "把更多的时间花在一些户外的地方。", en: "To spend more time out of doors." },
    7: { zh: "并没有说有多么的理想，但是也不坏。", en: "It isn't ideal, but it isn't bad." },
    8: { zh: "我也不应该在宿舍里面继续颓废。", en: "I shouldn't go on wasting away in here either." },
    9: { zh: "继续宅吧，挺好的。", en: "I'll go on staying in. It's quite good." },
    10: { zh: "也该改变自己，要不然以后活不下去了。", en: "Time I changed, or I won't get by later." },
    11: { zh: "尽可能还是减少一些宅的时间吧。", en: "As far as I can, stay in a bit less." },
    12: { zh: "让未来的自己做出选择。", en: "Let my future self choose." },
    13: { zh: "稍微改变一下吧，是不是太颓废了。", en: "Change a little. Isn't this too much idling?" },
    14: { zh: "大概率应该是接着宅。", en: "Most likely go on staying in." },
    15: { zh: "多参加一些活动，多认识一些人。", en: "Join more things, get to know more people." },
    16: { zh: "保持这种状态吧，很正常的一种状态。", en: "Keep it. A perfectly normal state." },
  },
};

export interface StatCard {
  num: string;
  lbl: string;
  sub: string;
}
export interface VoicePull {
  n: number;
  text: string;
  ctx: string;
  cool?: boolean;
}
export interface ContrastPair {
  left: { tag: string; n: number; text: string; ctx: string };
  right: { tag: string; n: number; text: string; ctx: string };
}
export type MagBlock =
  | { kind: "p"; html: string }
  | { kind: "note"; title: string; text: string }
  | { kind: "voice"; voice: VoicePull }
  | { kind: "pair"; pair: ContrastPair }
  | { kind: "diagram"; id: "reasons" | "model" | "trajectory" | "counts" | "anatomy" | "clock" };

export interface Part {
  id: string;
  no: string;
  kicker: string;
  h: string;
  blocks: MagBlock[];
}
export interface MethodBox {
  kicker: string;
  h: string;
  ps: string[];
  limitsTitle: string;
  limits: string[];
  privacyTitle: string;
  privacy: string;
}
export interface Report {
  dek: string;
  dekSub: string;
  stats: StatCard[];
  sections: Part[];
  box: MethodBox;
  refsH: string;
  refs: string[];
}

/** the magazine feature report under the night building opening */
export const REPORT: Record<"zh" | "en", Report> = {
  zh: {
    dek: "在关于大学生的公共讨论里，“宅”几乎总是以一个已经定性的毛病出场：先认定它消极、颓废、不利于成长，再顺理成章地开出“多出门、多社交”的药方。可如果把脚步放慢，先不急着纠正，而是推开晚上十一点还亮着灯的十六扇宿舍门，听里面的人自己讲一讲——那其实是一个远比“懒”和“沉迷手机”复杂得多的日常世界。",
    dekSub: "2025 年秋天，我们四人小组以半结构深度访谈记录了同一学院十六位男本科生的宿舍日常，并用扎根理论完成了三步编码；搬上这个网页时，我们又把十六份转录稿逐字重读、按人重数，让数据的严谨和人的温度留在同一页里。",
    stats: [
      { num: "16", lbl: "位深度受访者", sub: "9 个核心问题，整理稿逾一万两千字" },
      { num: "400+ → 4", lbl: "扎根理论三步编码", sub: "259 初始概念归入 11 范畴、4 主范畴" },
      { num: "11 / 5", lbl: "自认宅 vs 不宅", sub: "按本人说法与作息重数，一人只计一次" },
      { num: "6 / 11", lbl: "想改变现状的人", sub: "全部来自自认宅者；不宅者中 0 人想改" },
    ],
    sections: [
      {
        id: "label",
        no: "01",
        kicker: "概念与标签",
        h: "同一个“宅”字，十六个人划出了十六条边界",
        blocks: [
          {
            kind: "note",
            title: "边注 · 词源的漂移",
            text: "“宅”源自日语“御宅族（おたく）”，最初专指对动漫、漫画、游戏与小说抱有极致热情的亚文化群体。进入中文校园语境后，它褪去了专精色彩，泛化为“空间上久留宿舍 + 媒介上依赖网络”的青年日常标签，也顺带染上了几分贬义。",
          },
          {
            kind: "p",
            html: "国内多项高校调查给出过惊人一致的宏观轮廓：超过八成的大学生有过“宅”的经历，近六成在课余选择留在寝室，少数人的日均在寝时长甚至超过十小时。然而，宏观百分比掩盖了一个在访谈第一分钟就暴露出来的事实——<b>当事人口中的“宅”，根本不是同一件事</b>。",
          },
          {
            kind: "p",
            html: "有人按时钟丈量：07 号认真算了一笔账，扣掉八小时睡眠，一天剩下十六小时可支配，“至少有八个小时待在一个地方，才算得上宅”；02 号的门槛更低，正常时间有一半在宿舍就算。有人按屋里在做什么来划界：05 号明确反对把“在宿舍学习”叫作宅，他觉得只有干那些“与自己目前生活状态不太匹配的事”，才配得上这个字。",
          },
          {
            kind: "p",
            html: "而 16 号干脆把这顶帽子摘了下来——他大部分课余都在宿舍度过，却坚持“待在宿舍不算是宅，我放假挺喜欢出去的”。在他眼里，这个词带着点挥之不去的贬义。",
          },
          {
            kind: "voice",
            voice: {
              n: 12,
              text: "按照宅的过程来讲，他是十分按时的，只不过按的不是平常的时。十二点吃饭，晚上十一二点上床，都很按时。",
              ctx: "12 号早七八点起床、电脑看累了看手机、手机看累了翻纸质书——“宅”在他那里不是失序，而是另一套自洽的时钟。",
            },
          },
          {
            kind: "p",
            html: "按各人自评加上作息核对，十六人里十一位算宅，五位不算。可从楼下仰望夜里十一点四十分亮着的十六扇窗，灯光的亮度一模一样。",
          },
          {
            kind: "p",
            html: "外人看到的是同一种静止，屋里装着的却是十六种彼此错位的自我理解。",
          },
          {
            kind: "diagram",
            id: "anatomy",
          },
        ],
      },
      {
        id: "screens",
        no: "02",
        kicker: "表面与推力",
        h: "屏幕是留下来以后发生的事，不是把人拴在屋里的绳子",
        blocks: [
          {
            kind: "p",
            html: "如果只看“宅着的一天怎么过”，结论似乎毫无疑问：<b>十六个人，无一例外都谈到了手机、电脑或游戏</b>。10 号在没课的日子里中午十二点半起床，外卖吃完从下午两点一直玩到凌晨四点；16 号说自己每天在零碎缝隙里能刷掉三五个小时短视频，“刷着刷着，那么长时间就过去了”；03 号则点出了算法的黏性——短视频设计得太贴合喜好，“有时候一看就停不下来”。",
          },
          {
            kind: "note",
            title: "边注 · 行为与归因的错位",
            text: "在“典型一天”里，16/16 人提及屏幕娱乐；但在“为何不出去”一问中（15 人有记录），仅 3 人把手机或游戏列为留在宿舍的直接原因，远少于不想应酬（7 人）、没处可去（4 人）、花钱（4 人）与费力（4 人）。",
          },
          {
            kind: "p",
            html: "可一旦换个问法——不问“待在宿舍干什么”，而问“是什么让你不出去”——屏幕立刻退到了幕后。真正把人留在宿舍里的，往往是一笔再清醒不过的现实账：",
          },
          {
            kind: "p",
            html: "<b>第一笔是人情账（7 人）。</b>03 号把宿舍的封闭性形容为一种难得的安全感：“在这个小环境，你不用主动或者被动去社交，也不会有人去说你。”02 号说得更直白，“平时的校园生活真真假假的，掺杂着个人情感因素比较多”，他更愿意缩回自己的世界；05 号则坦承，留在寝室最大的平静是“没有人会忽然叫我出去干活，也没有人让我东跑西跑”。",
          },
          {
            kind: "p",
            html: "<b>第二笔是开销与体力账（各 4 人）。</b>08 号掰着指头算：在宿舍待一天几乎不用花钱，一出门就是打车、门票、吃饭，账单立刻滚起来；02 号笑称每天出去玩“钱包有点收不住”；06 号加上了季节的砝码——冬天太冷、夏天太热，出门先要跨过一道体力的门槛。",
          },
          {
            kind: "p",
            html: "<b>第三笔是空间与同伴账（4 人）。</b>07 号讲出了很多大学新校区的共同处境：环境优美，但位置偏僻，出了校门无处可去，进城坐地铁来回耗掉大半天，校内又缺乏真正对胃口的社团，身边玩得好的室友也一样爱宅——“所以我选择宅了，因为没有什么其他可供选择的。”16 号的话更像一声反问：“上学的时候，也没有什么地方可以去啊。”",
          },
          {
            kind: "diagram",
            id: "reasons",
          },
          {
            kind: "voice",
            voice: {
              n: 7,
              text: "出校门也没有什么去处，坐地铁进城要花好多时间……所以我选择宅了，因为没有什么其他可供选择的。",
              ctx: "当外部选项变得昂贵、遥远或无趣，“留下来”并不是败给了手机，而是理性权衡后的默认解。",
              cool: true,
            },
          },
          {
            kind: "p",
            html: "于是因果颠倒的错觉被拆穿了：<b>很多时候，不是手机把大学生拽回了宿舍，而是出门太累、太贵、太无处可去，人留下来之后，才顺手点亮了离床头最近的那块屏幕。</b>",
          },
        ],
      },
      {
        id: "mechanism",
        no: "03",
        kicker: "机制与模型",
        h: "四股力量怎样把人留在一间屋里",
        blocks: [
          {
            kind: "p",
            html: "为了看清这些零散感受之间如何咬合，小组在原始分析中用扎根理论把四百余条访谈语句逐级归拢，提炼出一条由四个主范畴构成的动态线索：<b>“宅”的心理意识</b>是内驱力，<b>个体实施成本</b>与<b>社会参照规范</b>在中间一内一外地调节门槛，而待在宿舍后的<b>意义与情绪体验</b>形成反馈闭环，反过来加固或动摇下一次的选择。",
          },
          {
            kind: "diagram",
            id: "model",
          },
          {
            kind: "p",
            html: "在这个模型里，最容易被外人忽略的是<b>宿舍微环境与社交媒体的双重拉扯</b>。",
          },
          {
            kind: "p",
            html: "宿舍从来不是绝对的孤岛——室友同样偏宅、打游戏在寝室里就能完成陪伴，04 号甚至说，自己只有在“跟同学玩、有社交的情况下”才会主动待在宿舍；但与此同时，手机屏幕也是一扇随时可能刺痛人的窗。当 08 号在宿舍里刷到朋友圈里别人聚餐、出游的照片时，外部参照瞬间把他的独处照成了落单，“待了一天以后，仿佛整个世界和我已经无关了”。",
          },
          {
            kind: "p",
            html: "另一处值得留意的机制是<b>习惯的自我强化</b>。一开始也许只是某天累了、外面太冷、没人可约，于是在床上躺了一下午；久而久之，不愿折腾变成默认选项，出门反而成了需要额外意志力才能启动的“大工程”。正如 06 号所说：“首先要有一个更大的驱动性，我才会出去。”",
          },
        ],
      },
      {
        id: "warmth",
        no: "04",
        kicker: "温度与分水岭",
        h: "同在一间宿舍，有人充了电，有人醒来饿着肚子",
        blocks: [
          {
            kind: "p",
            html: "把十六份访谈摊开来读，最动人的不是某种整齐划一的“困境”，而是同一间几平方米的屋子里截然相反的两种体温。问起“有没有哪一次感觉特别好，或者特别糟”，五个人讲了记得住的好时候，四个人讲了刺骨的糟时候——把它们放在一起，分水岭几乎一眼可见。",
          },
          {
            kind: "pair",
            pair: {
              left: {
                tag: "记得住的好时候 · 多半有伴或有所得",
                n: 4,
                text: "冬天夜里，跟几个同学在一个宿舍一起玩，灯关了之后，这种感觉特别好。",
                ctx: "另外两个好时刻同样带着人味或完成感：05 号记得几个人都在宿舍、各自专注做事的安静；15 号记得在寝室里做完社团工作的“比较充实、满足”。",
              },
              right: {
                tag: "记得住的糟时候 · 孤单、空虚与失律",
                n: 8,
                text: "一天啥也不干，刷手机，累了就睡，睡到傍晚七点多，醒来宿舍里一个人也没有。",
                ctx: "另两位则直接饿出了生理不适：02 号周六一睁眼已过正午，蓬头垢面看小说；03 号打了一天游戏没吃午饭晚饭，晚上饿得发晕。",
              },
            },
          },
          {
            kind: "p",
            html: "即使是一个人待着，体验也分出高下。06 号把宿舍叫作“能放下戒备的充电区”；07 号用“心流”形容自己漫无目的看新闻、逛网站、翻课件的下午，说那是“对开放时间的一种探索”，是一种厚积薄发；12 号则说，有些东西“只能自己向内发掘”，但他也异常清醒地补了一句——游戏带来的沉浸，“确实很快乐，但是一种虚幻的快乐”。",
          },
          {
            kind: "voice",
            voice: {
              n: 15,
              text: "感觉挺空虚的，一天一点事儿也没干，全玩了……可有时候在宿舍把社团工作做完，还是比较充实、满足的。",
              ctx: "15 号把空虚时的自己比作“啃老族”，却在同一段回答里无意间给出了答案：让这一天变重的不是“没出门”，而是“什么都没留下”。",
            },
          },
          {
            kind: "p",
            html: "这或许是十六份访谈交出的最深一层启示：<b>真正让人感到安心还是愧疚的，并不是身体待在门里还是门外，而是“有没有得选”，以及关上门的这几个小时，究竟是在替自己蓄力，还是被惯性悄悄掏空。</b>",
          },
          {
            kind: "diagram",
            id: "clock",
          },
        ],
      },
      {
        id: "wishes",
        no: "05",
        kicker: "两类人的愿望",
        h: "不是把所有人都拉出门，而是把“主动选择”还给他们",
        blocks: [
          {
            kind: "p",
            html: "访谈的最后一个问题把十六个人清晰地分成了两组：<b>认为自己“不宅”的五个人里（四人有记录），没有一个人想改变现状</b>；03 号甚至坦言，如果专业课压力轻一些，“可能也会考虑让自己多宅一宅，留一个更多独处的空间”。而真正说出“想改变”的六个人（06、08、10、11、13、15 号），<b>全部来自自认“宅”的那十一位</b>。",
          },
          {
            kind: "diagram",
            id: "trajectory",
          },
          {
            kind: "p",
            html: "听听他们怎么形容自己想改的东西，很少有人讨厌安静或独处本身，他们抗拒的是被惯性拖着走的失控感：10 号带着点危机感地说“也该改变自己，要不然以后活不下去了”；11 号说“总是在玩，总是在放松，也不是很好”；13 号反问自己“是不是太颓废了”；而 12 号则给出了一份近乎克制的留白——“让未来的自己做出选择。他可以努力，也可以躺平，但是他最好不要让自己后悔。”",
          },
          {
            kind: "voice",
            voice: {
              n: 13,
              text: "只要找我玩，我都会出去。出去打会儿球我就去，出去吃个饭我就去。稍微改变一下吧，是不是太颓废了。",
              ctx: "许多自称“宅”的学生并不是拒绝世界，而是缺少那一声轻巧的邀约与低门槛的出口。",
              cool: true,
            },
          },
          {
            kind: "p",
            html: "回头看我们原报告里的思考，最可取的不是“如何根治宅病”，而是<b>承认“宅”具有双重性，并认真区分两类截然不同的愿望</b>。",
          },
          {
            kind: "p",
            html: "对于平时紧绷、渴望一段不被打扰时光的人，应当承认宿舍作为精神充电区与私密空间的合法价值，不必用“群居”“合群”的标尺制造额外焦虑；而对于困在空虚与惯性里、真心想走出去或想把屋里时间过扎实的人，光靠说教毫无用处——他们需要的，是离宿舍更近一点的公共去处、少一点“为了加分”的形式主义活动、多一点能把小圈子向外牵一牵的真实同伴，以及把刷手机的被动消磨，慢慢挪向读书、兴趣或同伴协作的一点支点。",
          },
          {
            kind: "p",
            html: "当一扇门不再因为外面无处可去而紧闭，也不再因为怕被评判而不敢关上，待在宿舍，才真正回到它本来的样子：一种不必羞愧、也随时可以推门走出去的日常选择。",
          },
        ],
      },
      {
        id: "audit",
        no: "06",
        kicker: "方法透明度",
        h: "一次公开的口径自查：为什么我们重数了原报告的数字",
        blocks: [
          {
            kind: "p",
            html: "这项研究最初是一份《质性研究方法》课程小组报告。当时我们用 MAXQDA 对十六份转录稿做三步扎根编码，统计了每个范畴的<b>编码片段频次</b>——谁在访谈里反复提到一件事，就会被记下好几次。那套数字刻画了谈话的“情绪声量”，却也埋下了一个容易误导读者的隐患：比如“自认比较宅”记 12 次、“自认不宅”记 5 次，加起来是 17，超过了受访总人数 16。",
          },
          {
            kind: "note",
            title: "边注 · 饱和度检验",
            text: "原小组报告预留了约 1/3 访谈记录用于理论饱和度检验，未出现新的核心范畴或关系路径，说明“意识—情境—行为—反馈”四主范畴对这批同质样本已具内部解释力。",
          },
          {
            kind: "p",
            html: "把这项研究做成公开网页时，我们重新逐字通读了十六份整理稿，改按<b>“一人一事只计一次”</b>重新核账。这一步自查改写了一处原报告的核心判断：原报告把“充电区”排在正面意义之首（14 条编码片段），但按人数统计，在十一位打了比方的受访者里，把宿舍比作<b>避难所</b>的有 4 人（02、09、11、16 号），略多于比作<b>充电区</b>的 3 人（03、06、08 号）。",
          },
          {
            kind: "p",
            html: "把新旧两套口径并排公开，正是为了提醒自己也提醒读者：质性研究里的数字，永远要先问清它数的是“话”，还是“人”。",
          },
          {
            kind: "diagram",
            id: "counts",
          },
        ],
      },
    ],
    box: {
      kicker: "Box 1 · 研究档案与边界",
      h: "这项研究怎样做出来，以及它不能说明什么",
      ps: [
        "<b>田野与编码：</b>访谈于 2025 年秋季由四人小组完成（作者为成员之一），采用目的性抽样结合滚雪球抽样，面向同一所大学同一个学院的十六位男本科生开展半结构深度访谈。提纲围绕“现象—行为—动机—意义”四层递进设计八个开放题（整理为探索页九栏），录音经语音转写后逐份核校，再经开放式编码（400+ 语句 → 259 初始概念）、主轴编码（11 范畴 → 4 主范畴）与选择性编码建构理论故事线。",
      ],
      limitsTitle: "四条必须写明的方法边界",
      limits: [
        "<b>样本小且高度同质：</b>十六人来自同一所高校同一学院且全为男生，它能展现“为什么宅”的类型谱系，不能推断各类型在更大群体中的比例，也不能外推到女生、其他学科或不同区位的院校。",
        "<b>提问方式存在引导痕迹：</b>提纲在询问比喻时先给出了“充电区、避难所”两个示例，个别访谈中采访者也接过对方半句话，阅读比喻分布时需计入这一语境。",
        "<b>熟人网络的双刃剑：</b>滚雪球抽样意味着受访者与小组彼此相熟（其中两位本身即为小组成员），既让谈话更松弛坦白，也可能带来某种顾及面子的克制。",
        "<b>记录并非毫无缺口：</b>05 号录音在第六问中途中断，10 号第五问未录上，另有三位未直接表态“算不算宅”，系由其自述作息判断；转录稿中听不清而按上下文补全的字均标在方括号内。",
      ],
      privacyTitle: "受访者隐私与伦理脱敏",
      privacy: "公开版仅保留姓氏（名以星号遮蔽），编号经打乱不对应任何原始名单；凡可能指向具体学校、学院、专业、年级或第三人的语句均已删去并以方括号标示。原始录音及未脱敏文稿不予公开。",
    },
    refsH: "参考文献（原小组报告）",
    refs: [
      "沈燎, 张益斌, 楼仁功. 大学生“宅”现象调查研究[J]. 当代青年研究, 2010(7): 49–52.",
      "郭秀荣, 韦迎春, 商金艳, 等. 新媒体环境下大学生“宅”现象解析[J]. 中国青年研究, 2012(5): 79–83.",
      "王洁. 互联网背景下大学生“宅”现象的原因、影响及对策研究[D]. 重庆邮电大学, 2017.",
      "祝欢, 张帆, 李晴晴. 大学生宿舍“宅”现象调查——以南京高校为例[J]. 劳动保障世界, 2019(20): 73–75.",
      "王建明, 王俊豪. 公众低碳消费模式的影响因素模型与政府管制政策：基于扎根理论的一个探索性研究[J]. 管理世界, 2011(4): 58–68.",
    ],
  },
  en: {
    dek: "In public talk about university students, zhai—“staying in”—almost always arrives pre-convicted: first assumed to be idle and harmful, then handed the obvious remedy of going out more. Yet if we slow down and open the sixteen lit dormitory doors at eleven at night, letting the people inside describe their own days, we meet a quiet, human world far more layered than laziness or screen addiction.",
    dekSub: "In autumn 2025, a group of four conducted semi-structured interviews with sixteen male undergraduates from one college and coded them in three grounded-theory stages. For this public edition we reread every transcript line by line and recounted by person—keeping methodological rigour and human warmth on the same page.",
    stats: [
      { num: "16", lbl: "In-depth interviews", sub: "9 core questions, over 12,000 Chinese characters" },
      { num: "400+ → 4", lbl: "Grounded-theory coding", sub: "259 concepts → 11 categories → 4 core themes" },
      { num: "11 / 5", lbl: "Stays in vs. does not", sub: "Recounted strictly one person per tally" },
      { num: "6 / 11", lbl: "Wanting a change", sub: "All six call themselves stayers-in; 0 among the rest" },
    ],
    sections: [
      {
        id: "label",
        no: "01",
        kicker: "Words & boundaries",
        h: "One word, and sixteen people draw sixteen different borders",
        blocks: [
          {
            kind: "note",
            title: "Margin note · How the word drifted",
            text: "Zhai entered Chinese from Japanese otaku, originally denoting intense devotees of anime, comics and games. On Chinese campuses it broadened into a catch-all for spending long hours indoors online—picking up a faint note of disapproval along the way.",
          },
          {
            kind: "p",
            html: "Campus surveys across China sketch a strikingly uniform surface: over eighty percent of undergraduates report periods of staying in, and nearly six in ten spend much of their free time in the dormitory. Yet those percentages hide something that surfaced in the very first minute of interviewing: <b>the people inside the rooms do not agree on what the word means</b>.",
          },
          {
            kind: "p",
            html: "Some measure it by the clock: No. 07 subtracts eight hours of sleep from twenty-four and insists you need “at least eight hours in one place before it counts”; No. 02 sets the bar at half of waking time. Others draw a moral line: No. 05 refuses to call studying in the dormitory zhai—it counts only when what you do “doesn't fit the stage of life you're in”. And No. 16 rejects the label altogether: though he spends most free afternoons in his room, he loves going out during holidays and hears the word as slightly derogatory.",
          },
          {
            kind: "voice",
            voice: {
              n: 12,
              text: "By the clock of staying in, it is very punctual, just not the usual clock. Lunch at twelve, bed at eleven or twelve at night—all very punctual.",
              ctx: "Up at seven or eight, moving from computer to phone to paper books—for No. 12, staying in is not disorder but an alternate, self-consistent routine.",
            },
          },
          {
            kind: "p",
            html: "Counted by their own words and daily schedules, eleven count as staying in and five do not.",
          },
          {
            kind: "p",
            html: "From the courtyard at twenty to midnight, all sixteen lit windows look alike; behind the glass sit sixteen distinct ways of naming a life.",
          },
          {
            kind: "diagram",
            id: "anatomy",
          },
        ],
      },
      {
        id: "screens",
        no: "02",
        kicker: "Surface vs. pull",
        h: "The screen is what happens after they stay, not what keeps them inside",
        blocks: [
          {
            kind: "p",
            html: "Ask what a day indoors looks like and the verdict seems open and shut: <b>all sixteen mention a phone, a computer or games</b>. No. 10 wakes at 12:30 and plays from two in the afternoon until four in the morning; No. 16 loses three to five hours a day to short videos “in scraps through the day”; No. 03 notes how precisely short feeds are built to fit one's taste—“once I start I can't stop.”",
          },
          {
            kind: "note",
            title: "Margin note · Behaviour vs. reason",
            text: "All 16 describe screens in a typical day, yet when asked why they do not go out (15 recorded), only 3 name phones or games—far behind avoiding social friction (7), nowhere to go (4), cost (4) and effort (4).",
          },
          {
            kind: "p",
            html: "Shift the question from <em>what you do inside</em> to <em>why you do not go out</em>, and screens step into the background. What keeps most of them indoors is a sober set of everyday ledgers:",
          },
          {
            kind: "p",
            html: "<b>Social friction (7 people).</b> No. 03 describes the closed room as a small pocket of safety where “you needn't socialise, by choice or otherwise, and nobody says a word about you.” No. 02 finds campus life “part true, part false” and prefers his own world; No. 05 values the calm of knowing “nobody suddenly calls me out to do a job.”",
          },
          {
            kind: "p",
            html: "<b>Money and energy (4 people each).</b> No. 08 does the arithmetic: indoors costs almost nothing, whereas going out means taxis, tickets and meals; No. 02 jokes that going out daily would drain his wallet; No. 06 adds cold winters and hot summers to the threshold.",
          },
          {
            kind: "p",
            html: "<b>Nowhere to go and nobody to call (4 people).</b> No. 07 sums up a common geography of suburban campuses: pleasant grounds, far from town, a long metro ride to anywhere lively, clubs that hold no draw, and close friends who stay in too—“because there was nothing else to choose.” No. 16 puts it even more plainly: “In term time there's nowhere to go anyway.”",
          },
          {
            kind: "diagram",
            id: "reasons",
          },
          {
            kind: "voice",
            voice: {
              n: 7,
              text: "There's nowhere to go outside the gate, and getting into town takes a long metro ride… So I chose to stay in, because there was nothing else to choose.",
              ctx: "When the outside feels distant, costly or uninviting, staying in is less a surrender to screens than the sensible default.",
              cool: true,
            },
          },
          {
            kind: "p",
            html: "The causal arrow flips: <b>for most of these students, screens do not pull them back into the dormitory; once cost, fatigue and thin campus options leave them inside, they reach for the brightest thing within arm's length.</b>",
          },
        ],
      },
      {
        id: "mechanism",
        no: "03",
        kicker: "Mechanism & model",
        h: "Four forces that keep a student inside a room",
        blocks: [
          {
            kind: "p",
            html: "To trace how these pieces lock together, the original team coded over four hundred interview statements with grounded theory into a four-part storyline: <b>mental framing</b> drives the impulse, <b>personal costs</b> and <b>social reference norms</b> moderate how hard it is to step outside, and the <b>meaning felt afterwards</b> loops back to reinforce or unsettle the next choice.",
          },
          {
            kind: "diagram",
            id: "model",
          },
          {
            kind: "p",
            html: "What outsiders often miss is the <b>double pull of roommates and social feeds</b>.",
          },
          {
            kind: "p",
            html: "A dormitory is rarely pure solitude: roommates share games and small circles, and No. 04 chooses to stay in specifically when classmates are playing together. Yet the same phone brings other people's outings onto the pillow—when No. 08 scrolls past friends dining out, a calm afternoon turns sudden and lonely: “as if the whole world had nothing to do with me.”",
          },
          {
            kind: "p",
            html: "Habit quietly compounds the loop. What begins as a tired afternoon or a freezing weekend becomes the path of least resistance, until leaving the room requires a fresh push—as No. 06 puts it, “it takes a stronger drive to get me out.”",
          },
        ],
      },
      {
        id: "warmth",
        no: "04",
        kicker: "Warmth & hollowness",
        h: "In the same rooms, some recharge while others wake up hungry",
        blocks: [
          {
            kind: "p",
            html: "Read across all sixteen transcripts, the sharpest contrast is not between “staying in” and “going out”, but between two completely different temperatures inside the very same walls. Five students recalled a time that felt especially good, and four recalled one that felt awful—set side by side, the dividing line is unmistakable.",
          },
          {
            kind: "pair",
            pair: {
              left: {
                tag: "Good times remembered · Company or purpose",
                n: 4,
                text: "A winter night, playing with classmates in one room after the lights went out. That felt wonderful.",
                ctx: "The other bright memories share the same warmth: No. 05 recalling everyone in the room quietly absorbed in their own work; No. 15 finishing society tasks indoors and feeling “fulfilling, satisfying.”",
              },
              right: {
                tag: "Bad times remembered · Empty rooms & missed meals",
                n: 8,
                text: "Did nothing all day, looked at my phone, slept until past seven in the evening—and nobody was in the room.",
                ctx: "Two others hit physical hunger: No. 02 woke at noon on Saturday and read unwashed without lunch; No. 03 played straight through both lunch and dinner until he felt dizzy.",
              },
            },
          },
          {
            kind: "p",
            html: "Even solitude splits in two. No. 06 calls the room a charger where he can “lower my guard”; No. 07 borrows the word “flow” for afternoons of wandering curiosity—“an exploration of open time”; No. 12 notes that some things “you can only dig out of yourself”, while adding with disarming honesty that game immersion is “truly happiness, but an unreal kind.”",
          },
          {
            kind: "voice",
            voice: {
              n: 15,
              text: "Rather hollow: not one thing done all day, it all went on play… Yet when I finish society work right there in the room, it feels fulfilling and satisfying.",
              ctx: "No. 15 compares his idle days to “sponging off one's parents”, yet in the same breath shows that what weighs on him is not the room itself, but a day that leaves nothing behind.",
            },
          },
          {
            kind: "p",
            html: "That is the core reading these sixteen voices point to: <b>what separates nourishment from regret is rarely whether the door stayed shut, but whether there was a real choice—and whether those hours left something behind.</b>",
          },
          {
            kind: "diagram",
            id: "clock",
          },
        ],
      },
      {
        id: "wishes",
        no: "05",
        kicker: "Two kinds of wishes",
        h: "Not pulling everyone out, but handing back a choice",
        blocks: [
          {
            kind: "p",
            html: "The final question splits the sixteen right down the seam: <b>among the five who say they do not stay in (four recorded), not one wants to change</b>—No. 03 even remarks that if coursework eased, he might “stay in more, to have more room alone.” Every single person who wants to change (six students: Nos. 06, 08, 10, 11, 13, 15) comes from the eleven who say they stay in.",
          },
          {
            kind: "diagram",
            id: "trajectory",
          },
          {
            kind: "p",
            html: "Listen closely to what they want to change and it is seldom quietness itself, but the drift of inertia: No. 10 warns himself “it's time I changed, or I won't get by later”; No. 11 says “always playing, always relaxing isn't good either”; No. 13 asks whether this is “too much idling”; and No. 12 leaves a remarkably measured space: “let my future self choose—he can strive or lie flat, just don't let himself regret it.”",
          },
          {
            kind: "voice",
            voice: {
              n: 13,
              text: "If anyone asks me out, I go. A bit of ball, I'll go; a meal, I'll go. Change a little, perhaps—isn't this too much idling?",
              ctx: "Many students who call themselves stayers-in are not turning their backs on the world; they are waiting for an easy invitation and somewhere worth going.",
              cool: true,
            },
          },
          {
            kind: "p",
            html: "What remains most valuable from our original report is its refusal to treat staying in as a single ailment. Instead, it separates <b>two distinct wishes</b>: students under heavy strain need permission for undisturbed rest without being scolded for keeping to themselves; students caught in hollow inertia do not need lectures, either—they need closer public spaces, fewer credit-chasing formalities, small low-pressure invitations from peers, and a gentle bridge from passive scrolling toward purposeful solitude or shared outings.",
          },
          {
            kind: "p",
            html: "When a door stays shut neither because nowhere else exists nor opens only out of guilt, staying in returns to what it always ought to be: an ordinary choice you can take without shame, and step out of whenever you wish.",
          },
        ],
      },
      {
        id: "audit",
        no: "06",
        kicker: "Methodological audit",
        h: "Why we recounted our own numbers in public",
        blocks: [
          {
            kind: "p",
            html: "This study began as a qualitative-methods course report in which we coded the transcripts with MAXQDA and tallied <b>coded-passage frequencies</b>. Passage counts capture how vividly a theme echoes through conversation, yet they carry a quiet trap: someone who revisits an idea three times is counted three times, so “stays in” (12) plus “does not” (5) totalled 17—more than the sixteen people interviewed.",
          },
          {
            kind: "note",
            title: "Margin note · Saturation check",
            text: "Roughly one third of the transcripts were held for a theoretical saturation check in the original report; no new core category or link emerged, supporting internal coherence within this homogeneous sample.",
          },
          {
            kind: "p",
            html: "Before publishing this page, we reread every edited transcript and recounted strictly on <b>one person, one count</b>. One headline shifted as a result: the report placed “charging station” first among positive meanings (14 passages), whereas by headcount among the eleven who gave a likeness, <b>shelter</b> (4 people: Nos. 02, 09, 11, 16) slightly edges out <b>charger</b> (3 people: Nos. 03, 06, 08).",
          },
          {
            kind: "p",
            html: "Showing both ledgers side by side is a small reminder for any qualitative work: always ask whether a number counts utterances, or people.",
          },
          {
            kind: "diagram",
            id: "counts",
          },
        ],
      },
    ],
    box: {
      kicker: "Box 1 · Study dossier & limits",
      h: "How the study was built, and what it cannot claim",
      ps: [
        "<b>Fieldwork & coding:</b> Conducted in autumn 2025 by a group of four (including the author) using purposive and snowball sampling among sixteen male undergraduates from one college of one university. Semi-structured interviews followed an eight-question guide (nine panels on the explore page) moving from definition and routine to motive and meaning, transcribed and verified before three-stage grounded coding in MAXQDA (400+ statements → 259 initial concepts → 11 categories → 4 core categories).",
      ],
      limitsTitle: "Four boundaries to keep in view",
      limits: [
        "<b>Small, homogeneous sample:</b> Sixteen men from one college of one university can map what kinds of reasons exist, not their population shares, and cannot speak for women, other disciplines or differently sited campuses.",
        "<b>Leading examples in the guide:</b> When asking for a metaphor, the guide named “charging station” and “shelter” as examples, and interviewers occasionally finished a phrase; likeness counts should be read with that prompt in mind.",
        "<b>Acquaintance dynamics:</b> Snowball sampling meant interviewees knew the team (two were group members themselves), encouraging candour on some points and tact on others.",
        "<b>Incomplete recordings:</b> Recording 05 stops partway through question 6, question 5 of No. 10 was not captured, and three interviewees did not explicitly self-label (read from their routines); unclear words inferred from context appear in square brackets.",
      ],
      privacyTitle: "Anonymisation & ethics",
      privacy: "Only family names are retained with given names starred out, and numbers follow no roster. References to university, college, major, year or third parties were stripped and marked in brackets. Raw audio and unedited transcripts remain private.",
    },
    refsH: "References (original group report)",
    refs: [
      "Shen L., Zhang Y., Lou R. A survey of “zhai” among university students. Contemporary Youth Research, 2010(7): 49–52. (In Chinese)",
      "Guo X., Wei Y., Shang J., et al. Student “zhai” in the new-media environment. China Youth Study, 2012(5): 79–83. (In Chinese)",
      "Wang J. Causes, impacts and countermeasures of university students' “zhai” in the internet era [Master's thesis]. Chongqing University of Posts and Telecommunications, 2017. (In Chinese)",
      "Zhu H., Zhang F., Li Q. A survey of dormitory “zhai” among university students: Nanjing campuses. Labour Security World, 2019(20): 73–75. (In Chinese)",
      "Wang J., Wang J. Factors in the public's low-carbon consumption and policy: an exploratory study based on grounded theory. Management World, 2011(4): 58–68. (In Chinese)",
    ],
  },
};
