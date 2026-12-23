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

export interface Part {
  id: string;
  h: string;
  ps: string[];
  quote?: { n: number; text: string };
}
export interface Report {
  dek: string;
  sections: Part[];
  refsH: string;
  refs: string[];
}

/** the report under the opening, in plain paragraphs */
export const REPORT: Record<"zh" | "en", Report> = {
  zh: {
    dek: "“宅”常被当成一种毛病来谈，先认定它不好，再找对策。这项研究换个问法：请待在宿舍里的人自己说，那是什么样的日子，为什么这样过，还要不要这样过下去。",
    sections: [
      {
        id: "reading",
        h: "放在一起读",
        ps: [
          "把五条放在一起，“宅”更像一个装了好几种处境的词。同样是晚上十一点亮着的窗，里面可能是忙了一天回来歇着的人，可能是不愿应付人情往来的人，也可能只是没处可去的人。三种处境看上去一样，要不要改变、该由谁来改变，却完全不同。",
          "累了歇着，不需要谁来纠正。不愿应酬多半是性情，十六个人里有七个提到。没处可去则不只是个人的事：校区偏，进城要花时间和钱，社团不对胃口，平常约不到人。",
          "真正让人不舒服的，是待完一天觉得什么也没留下。提到空虚的人，讲的是事情没做、别人都出去了，或者一整天只有游戏；而同样待在宿舍，把社团的工作做完的那一次，说的却是“比较充实的”。所以<b>要紧的也许不是待在哪里，而是有没有得选，以及这一天有没有留下点什么</b>。这是我读完十六份访谈的看法，不是访谈直接证明的结论。",
        ],
        quote: { n: 7, text: "没有什么其他可供选择的。" },
      },
      {
        id: "method",
        h: "怎样做的",
        ps: [
          "访谈在 2025 年秋天进行，由一个四人小组完成，我是其中之一。受访的十六人是同一所大学同一个学院的男本科生，用目的性抽样加滚雪球找到，条件是课余常待在宿舍、以手机或电脑消遣。访谈是半结构的，照一份提纲问，按回答追问。录音由软件转成文字。",
          "小组当时按扎根理论的做法，用 MAXQDA 分三步编码：四百多条原始语句，二百五十九个初始概念，归成十一个范畴、四个主范畴，再连成一条“意识、情境、行为、反馈”的线索。",
          "这一页没有沿用那份报告里的频次。它数的是编码片段，一个人说三次就记三次，所以“自认比较宅”十二加“自认不宅”五，比受访的人还多。这里把十六份转录稿重读一遍，<b>一个人在一件事上只算一次</b>。重数之后有一处看法变了：原报告把“充电区”列为主要的正面意义，出现十四次；按人数，说充电的是三个，说避难所的是四个。",
        ],
      },
      {
        id: "limits",
        h: "它不能说明什么",
        ps: [
          "<b>人数少，来源窄。</b>十六个人能看出缘由有哪几种，看不出各占多少，也不能代表女生、其他学院或别的学校。",
          "<b>问法会引导回答。</b>提纲在问比方时先给了“充电区、避难所”两个例子，个别访谈里，采访的人也替对方说过半句。",
          "<b>访的是熟人。</b>滚雪球找来的人彼此认识，十六人里有两位就是小组成员，说话可能更放得开，也可能更顾着对方。",
          "<b>记录有缺。</b>05 号的录音在中途停了，10 号有一问没有录上，另有三位自己没有说算不算宅，由他们讲的作息判断。转录稿里听不清、只能猜的字放在方括号里。",
        ],
      },
      {
        id: "privacy",
        h: "关于受访的人",
        ps: ["姓名只留姓，名用星号代替，编号与任何名单都不对应。能指向学校、专业、第三个人的话都删去了，删去的地方用方括号标出。原始录音和未经整理的文字稿不公开。"],
      },
    ],
    refsH: "小组报告参考的文献",
    refs: [
      "沈燎, 张益斌, 楼仁功. 大学生“宅”现象调查研究[J]. 当代青年研究, 2010(7): 49–52.",
      "郭秀荣, 韦迎春, 商金艳, 等. 新媒体环境下大学生“宅”现象解析[J]. 中国青年研究, 2012(5): 79–83.",
      "王建明, 王俊豪. 公众低碳消费模式的影响因素模型与政府管制政策：基于扎根理论的一个探索性研究[J]. 管理世界, 2011(4): 58–68.",
    ],
  },
  en: {
    dek: "Zhai, “staying in”, is usually discussed as a failing: it is taken to be bad, and then remedies are sought. This study asks a different question. It lets the people in the rooms say what those days are like, why they live them so, and whether they mean to go on.",
    sections: [
      {
        id: "reading",
        h: "Read together",
        ps: [
          "Set side by side, the five findings make “staying in” look like one word holding several situations. Behind a window lit at eleven at night there may be someone resting after a busy day, someone who would rather not deal with people, or someone who simply has nowhere to go. From outside the three look alike. Whether anything should change, and who should change it, is quite different for each.",
          "Resting needs nobody's correction. Disliking company is mostly temperament; seven of the sixteen speak of it. Having nowhere to go is not only a private matter: the campus is remote, town costs time and money, the clubs do not appeal, there is nobody to call.",
          "What truly weighs on people is a day that leaves nothing behind. Those who speak of feeling hollow describe tasks undone, everyone else gone out, or a whole day of games; while the time one of them finished his society's work, in the same room, was “fulfilling”. So <b>what matters may be less where one stays than whether there was a choice, and whether the day left something</b>. That is my reading after sixteen interviews, not something they prove.",
        ],
        quote: { n: 7, text: "There was nothing else to choose." },
      },
      {
        id: "method",
        h: "How it was done",
        ps: [
          "The interviews were held in the autumn of 2025 by a group of four, of whom I was one. The sixteen are male undergraduates of one college of one university, found by purposive and snowball sampling among those who often spend their free time in the dormitory with a phone or a computer. The interviews were semi-structured: a guide, and follow-ups to the answers. Software turned the recordings into text.",
          "The group then coded them in the manner of grounded theory, in three steps with MAXQDA: over four hundred statements, 259 initial concepts, eleven categories under four main ones, joined into a line from awareness and circumstance to behaviour and feedback.",
          "This page does not carry over that report's frequencies. They count coded passages, so someone who says a thing three times is counted three times, and “thinks he stays in”, twelve, plus “thinks he does not”, five, comes to more people than were interviewed. Here the sixteen transcripts were read again and <b>each person counts once for each thing</b>. One view changed as a result: the report gave “a charging station” as the main positive meaning, with fourteen passages; counted by people, three say a charger and four a shelter.",
        ],
      },
      {
        id: "limits",
        h: "What it cannot show",
        ps: [
          "<b>Few people, from one place.</b> Sixteen can show what kinds of reasons there are, not their shares, and cannot stand for women, other colleges or other universities.",
          "<b>Questions lead.</b> The guide offered “a charging station, a shelter” as examples when asking for a comparison, and now and then an interviewer finished a sentence for the other.",
          "<b>These are acquaintances.</b> People found by snowball know one another, and two of the sixteen were members of the group. They may have spoken more freely, or more considerately.",
          "<b>The record has gaps.</b> Recording 05 stops partway, one answer of number 10 was not recorded, and three people never said whether they stay in; that is read from how they describe their days. Words that could only be guessed at are in square brackets.",
        ],
      },
      {
        id: "privacy",
        h: "About the people interviewed",
        ps: ["Only family names are kept, given names are starred out, and the numbers follow no list. Anything pointing to a university, a subject or a third person was removed, with square brackets where it stood. The recordings and the unedited transcripts are not published."],
      },
    ],
    refsH: "Works the group's report drew on",
    refs: [
      "Shen L., Zhang Y., Lou R. A survey of “zhai” among university students. Contemporary Youth Research, 2010(7): 49–52. (In Chinese)",
      "Guo X., Wei Y., Shang J., et al. Student “zhai” in the new-media environment. China Youth Study, 2012(5): 79–83. (In Chinese)",
      "Wang J., Wang J. Factors in the public's low-carbon consumption and policy: an exploratory study based on grounded theory. Management World, 2011(4): 58–68. (In Chinese)",
    ],
  },
};
