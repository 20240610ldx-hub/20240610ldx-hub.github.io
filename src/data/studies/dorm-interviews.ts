/**
 * The sixteen interviews of the dormitory study, as they are shown on the site.
 *
 * What was done to them, and nothing more: a speech recogniser wrote them down; the fillers were
 * taken out and plain recognition errors put right by reading each one against its context. A word
 * that could only be guessed at, and anything cut because it points to a person, a place or a
 * programme of study, is in square brackets. Names keep the family name only. `==…==` marks the
 * words an answer's codes rest on. The English is a translation of the edited Chinese.
 *
 * Two or more people can share a masked name, so each has a number; the numbers follow no list.
 */
import type { L } from "../research";

/** the nine things everyone was asked, after the interview guide */
export const QUESTIONS: { id: string; h: L; ask: L; alt?: L }[] = [
  { id: "define", h: { zh: "什么样才算宅", en: "What counts as staying in" }, ask: { zh: "在你个人的理解中，什么样的状态可以称之为“宅”？", en: "In your own understanding, what state counts as zhai, “staying in”?" } },
  { id: "self", h: { zh: "你算宅吗", en: "Whether you are one" }, ask: { zh: "按这个理解，你认为自己是一个宅的人吗？", en: "By that understanding, are you someone who stays in?" } },
  { id: "week", h: { zh: "上一周怎么过的", en: "How last week went" }, ask: { zh: "回顾过去一周，除了上课、吃饭，课余时间是怎样分配的？", en: "Looking back at last week, apart from classes and meals, how did your free time divide up?" } },
  { id: "day", h: { zh: "宅着的一天", en: "A day of staying in" }, ask: { zh: "你宅在宿舍的典型一天是什么样的？花时间最多的是什么，它哪一点最吸引你？", en: "What is a typical day of staying in like? What takes most of it, and what draws you to that?" } },
  { id: "why", h: { zh: "为什么不出去", en: "Why not go out" }, ask: { zh: "是什么促使你待在宿舍，而不是参与其他活动？", en: "What makes you stay in the dormitory rather than do something else?" } },
  { id: "feel", h: { zh: "待着是什么心情", en: "How it feels" }, ask: { zh: "这样的时间里，通常是什么心情？有没有哪一次感觉特别好，或者特别糟？", en: "What mood goes with it? Was there a time that felt especially good, or especially bad?" } },
  { id: "effect", h: { zh: "它改变了什么", en: "What it does to you" }, ask: { zh: "宅对你的学习、专业和社交有哪些影响？", en: "What has staying in done to your studies, your subject and your social life?" } },
  { id: "like", h: { zh: "宿舍像什么", en: "What the dormitory is like" }, ask: { zh: "打个比方，宅在宿舍对你来说像什么？充电区，避难所，还是别的？", en: "If you had to compare it to something, what is it: a charging station, a shelter, something else?" }, alt: { zh: "总体来看，宅在宿舍对你有怎样的意义？", en: "On the whole, what does staying in mean to you?" } },
  { id: "next", h: { zh: "以后还宅吗", en: "Whether it goes on" }, ask: { zh: "展望未来，你希望保持现在的状态，还是有所改变？", en: "Looking ahead, would you keep things as they are, or change them?" } },
];

/** what an answer speaks of; one answer can carry several */
export const CODES: Record<string, L> = {
  place: { zh: "待在一处", en: "Staying put" },
  alone: { zh: "少跟人来往", en: "Few people" },
  absorbed: { zh: "沉在一件事里", en: "Lost in one thing" },
  quiet: { zh: "不想应酬", en: "No small talk" },
  money: { zh: "出门花钱", en: "Going out costs" },
  effort: { zh: "出门费力", en: "Going out tires" },
  nowhere: { zh: "没处去，没人约", en: "Nowhere, no one" },
  pull: { zh: "手机和游戏", en: "Phone and games" },
  ease: { zh: "舒服", en: "Comfort" },
  relax: { zh: "放松", en: "At ease" },
  flow: { zh: "沉浸", en: "Immersed" },
  empty: { zh: "空虚", en: "Hollow" },
  score: { zh: "看输赢", en: "Win or lose" },
  mates: { zh: "有人一起", en: "In company" },
  meals: { zh: "误了饭点", en: "Missed meals" },
  studyless: { zh: "学得少了", en: "Less study" },
  fewer: { zh: "来往少了", en: "Fewer ties" },
  gain: { zh: "有所得", en: "Something gained" },
  noeffect: { zh: "没什么影响", en: "No effect" },
};
export type Code = keyof typeof CODES;

/** the codes gathered under six themes, for colour; an answer without one of them stays grey */
export const THEMES: { id: string; name: L; codes: string[] }[] = [
  { id: "people", name: { zh: "人情往来", en: "Other people" }, codes: ["quiet", "alone", "fewer"] },
  { id: "cost", name: { zh: "出门不易", en: "What going out takes" }, codes: ["nowhere", "money", "effort"] },
  { id: "screen", name: { zh: "屏幕与游戏", en: "Screens and games" }, codes: ["pull", "absorbed", "flow", "score"] },
  { id: "ease", name: { zh: "舒服放松", en: "Ease" }, codes: ["ease", "relax"] },
  { id: "low", name: { zh: "空虚与耽误", en: "Hollow, or lost" }, codes: ["empty", "meals", "studyless"] },
  { id: "good", name: { zh: "有伴，有所得", en: "Company, something gained" }, codes: ["mates", "gain"] },
];
/** the themes an answer speaks of, in the order of its codes */
export const themesOf = (a: { codes?: string[] }) => [...new Set((a.codes ?? []).flatMap((c) => THEMES.filter((t) => t.codes.includes(c)).map((t) => t.id)))];

export type Self = "yes" | "no";
export type Like = "shelter" | "charge" | "home" | "nest" | "sponge";
export type Next = "keep" | "change" | "open";
export interface Answer {
  q: string;
  zh: string;
  en: string;
  codes?: string[];
  /** a follow-up the interviewer put, when the answer needs it */
  ask?: L;
  /** asked in the other wording (QUESTIONS[].alt) */
  alt?: boolean;
}
export interface Person {
  n: number;
  name: L;
  self: Self;
  /** whether they said so, or it is read from how they describe their time */
  selfBy: "said" | "told";
  like?: Like;
  next?: Next;
  /** hours of the day on which the light would be on, where the person named clock times: up, to bed */
  up?: [number, number];
  bed?: number;
  /** the recording stops early, or an answer is missing */
  gap?: L;
  line: L;
  a: Answer[];
}
const N = (zh: string, en: string): L => ({ zh, en });

export const PEOPLE: Person[] = [
  {
    n: 1, name: N("付**", "Fu **"), self: "no", selfBy: "said", like: "home", next: "keep",
    line: N("像家一样，反正就很舒服。", "Like home. It's just comfortable."),
    a: [
      { q: "define", zh: "==只要能不出去就不出去==，一直在家里待着，干什么事儿都在家里。在学校，就是在宿舍。", en: "==If you can avoid going out, you don't.== You stay at home all the time and do everything at home. At university, that means the dormitory.", codes: ["place"] },
      { q: "self", zh: "不算。我喜欢在宿舍，但不是非要待在宿舍不可，==该出去还是会出去==，也经常会单纯为了出去玩儿玩儿出去。", en: "No. I like being in the dormitory, but I don't have to be there. ==When I should go out, I go==, and I often go out just for fun." },
      { q: "week", zh: "待在宿舍里。现在外面比较冷，暂时也没什么娱乐活动，所以一般都选在宿舍里。", en: "In the dormitory. It's cold outside now and there isn't much on, so I usually choose to be in.", codes: ["place"] },
      { q: "day", zh: "如果有学习任务的话，在宿舍也会学习；没有的话，会选择睡觉和玩电脑。时间最多的是玩电脑。", en: "If there's study to do I do it in the room. If not, I sleep or use the computer. Most of the time goes to the computer.", codes: ["pull"] },
      { q: "why", zh: "从小没这个习惯，也不想再去培养这个习惯了，还是更偏好待在宿舍。我==不是很喜欢集体活动==。交友的话，有几个关系特别好的就可以，不想把［圈子扩得太大］。", en: "I never had the habit as a child and don't want to grow it now; I'd rather be in the room. I ==don't much like group activities==. For friends, a few very close ones are enough, I don't want to [widen the circle].", codes: ["quiet"] },
      { q: "feel", zh: "感觉很==放松==，更偏积极一些。", en: "Very ==relaxed==, on the positive side.", codes: ["relax"] },
      { q: "effect", zh: "总体来说==没啥影响==，就是正常的生活。更偏积极吧。", en: "Overall ==not much effect==, it's ordinary life. More positive than not.", codes: ["noeffect"] },
      { q: "like", zh: "==像家一样==。不是临时休息的地方，反正就很舒服，有啥事儿就可以干啥。", en: "==Like home.== Not a stopover. It's just comfortable, and I can do whatever I need to.", codes: ["ease"] },
      { q: "next", zh: "暂时没有想改的。目前也没什么必须要为了哪件事儿改变现在生活的这么一个需求。", en: "Nothing I want to change for now. There's nothing that demands I change how I live." },
    ],
  },
  {
    n: 2, name: N("侯**", "Hou **"), self: "yes", selfBy: "said", like: "shelter", next: "keep", up: [9, 10],
    line: N("平时的校园生活真真假假的，我更愿意沉浸在自己的世界里。", "Campus life is part true, part false. I'd rather sink into my own world."),
    a: [
      { q: "define", zh: "在宿舍待的时间比较长。除了睡觉以外，==正常时间一半都要待在宿舍==，我觉得这样可能比较宅吧。", en: "Spending a long time in the dormitory. Apart from sleep, ==half your normal time is spent there==; I'd call that staying in.", codes: ["place"] },
      { q: "self", zh: "我觉得==我是个宅人吧==，毕竟我每天在宿舍待的时间确实很长，睡得比较晚，起得也比较晚，打游戏、听歌、看视频，花费的时间会比较多。", en: "I think ==I am==. I really do spend a long time in the room every day, go to sleep late and get up late, and games, music and videos take a lot of time." },
      { q: "week", zh: "周一到周五白天大部分时间在上课，下午要么校园跑，要么在图书馆，晚上就在宿舍打游戏放松。周末白天一般是图书馆，下午一般是体育场，晚上再回来放松一会儿。", en: "Monday to Friday, mostly classes by day, then the campus run or the library in the afternoon, and games in the room at night. At weekends the library by day, the sports ground in the afternoon, then back to unwind.", codes: ["relax"] },
      { q: "day", zh: "可能这一天都没有课的情况下，9 点多才起床，刷牙洗脸，中午出去吃饭，下午就在宿舍打游戏，或者看书，这一天都会在寝室度过吧。花的时间最多的，肯定是打游戏。游戏不仅放松心情，更重要的是==和朋友在一块打，比较有意思==。", en: "On a day with no classes I get up after nine, wash, go out for lunch, then games or a book in the room all afternoon; the whole day passes there. Games take the most time. They relax me, but what matters more is ==playing with friends, that's the fun of it==.", codes: ["pull", "mates"] },
      { q: "why", zh: "最主要的原因可能是，==出去的时间成本和经济成本都比较高==。在宿舍，不管是花在吃喝上还是玩上，成本肯定是要比出去小的。出去玩，还要考虑通勤时间。学习压力大的话，我主要放松的方式就是宅在宿舍，打打游戏。", en: "The main reason may be that ==going out costs a lot, in time and in money==. In the room, whatever I spend on food or fun is bound to be less. Going out also means travel time. When study weighs on me, staying in and playing games is my main way to unwind.", codes: ["money", "effort"] },
      { q: "feel", zh: "第一感觉就是==愉悦==，第二是放松。说一次比较烂的吧：周六，一睁眼就 12 点了，中午也没有吃饭，下午我也没有出去，==蓬头垢面地在宿舍看了会儿小说==，晚上饿了，出去觅食一下，然后回来接着玩游戏。", en: "First ==pleasure==, then ease. A bad one: a Saturday, I opened my eyes and it was noon. No lunch. I didn't go out in the afternoon either, ==just sat there unwashed, reading a novel==. In the evening I got hungry, went foraging, and came back to the game.", codes: ["relax", "meals"] },
      { q: "effect", zh: "如果是在宿舍看书的话，对我的学业可能有正向的影响。对生活的影响可能也不是很大，我觉得==这就是一种正常的生活方式==。", en: "If I'm reading in the room, it may even help my studies. On my life the effect isn't great either. I think ==it's simply a normal way to live==.", codes: ["gain", "noeffect"] },
      { q: "like", zh: "==避难所吧==。我不太喜欢和陌生的人打交道，也不太擅长这个。平时的校园生活真真假假的，掺杂着个人情感因素比较多，所以我还是更愿意沉浸在自己的世界里。", en: "==A shelter.== I don't much like dealing with strangers and I'm not good at it. Campus life is part true, part false, with a lot of personal feeling mixed in, so I'd rather sink into my own world.", codes: ["quiet"] },
      { q: "next", zh: "包的。我觉得现在这个比较宅的状态是非常好的。从经济上考虑，要是每天出去玩的话，自己的钱包有点收不住。在宿舍，书是随时可以拿到的，不管自己想不想看，扫两眼，也有点学习的欲望。", en: "For sure. I think this way of staying in is very good. Thinking of money, going out every day would run through my wallet. In the room the books are at hand; whether or not I feel like it, a glance at them gives me some wish to study.", codes: ["money"] },
    ],
  },
  {
    n: 3, name: N("周**", "Zhou **"), self: "no", selfBy: "said", like: "charge", next: "keep",
    line: N("不用主动或者被动去社交，也不会有人去说你。", "You needn't socialise, by choice or otherwise, and nobody says a word about you."),
    a: [
      { q: "define", zh: "平常很少出宿舍门，或者说很少主动跟别人交际，更多是==停留在虚拟世界==，在电脑上、电子产品上跟别人交流，这就算比较宅吧。", en: "Rarely leaving the dormitory, rarely seeking people out, ==living mostly in the virtual world==, talking to others through a computer or a phone. That would count.", codes: ["place", "alone"] },
      { q: "self", zh: "我觉得==我不是吧==，因为我平常也会出去跟别人交际，也会经常外出跟别人沟通。", en: "I think ==I'm not==. I do go out and see people, and I'm often out talking with others." },
      { q: "week", zh: "大部分会用来去图书馆复习或者看书，也会和同学、朋友一块出去聚餐、游玩，有些时候就是待在宿舍，休息一下，看一下电视。", en: "Mostly the library, revising or reading. Also meals and outings with classmates or friends. Sometimes I'm in the room, resting or watching something.", codes: ["mates"] },
      { q: "day", zh: "我宅的一天，睡觉会占据大部分时间。醒来以后在宿舍填下肚子，剩下的时间看看手机，玩玩游戏。手机的短视频设计得很贴合我们的喜好，==有时候一看就停不下来==。", en: "On such a day, sleep takes most of it. I wake, fill my stomach in the room, and the rest goes to the phone and games. Short videos are built to fit what we like; ==sometimes once I start I can't stop==.", codes: ["pull"] },
      { q: "why", zh: "一个可能是宿舍的封闭性吧，==在宿舍会觉得有一点安全感==。在这个小环境，你就不用主动或者被动去社交，因为跟别人交际也是会耗费自己的一些精力。你可以做自己想做的事情，也不会有人去说你。", en: "One thing may be that it's closed in: ==it gives a bit of a sense of safety==. In that small space you needn't socialise, by choice or otherwise, and dealing with people does use up energy. You can do what you want and nobody says a word about you.", codes: ["quiet", "effort"] },
      { q: "feel", zh: "比较==慵懒、放松==，心境偏宁静、安详一点。比较糟糕的一次：宅在宿舍打了一天游戏，==中饭晚饭都没吃==，结果晚上饿得有点晕了。", en: "==Lazy and relaxed==, a mood on the calm, peaceful side. A bad one: I stayed in and played games all day, ==ate neither lunch nor dinner==, and by night was dizzy with hunger.", codes: ["relax", "meals"] },
      { q: "effect", zh: "有利有弊吧。不用去参加太多社交，可以留自己的时间去学习；但也会被手机、游戏==转移注意力==。对社交的影响不会特别大，因为可以在手机上沟通。但如果长时间宅着，现实意义上不见面，==关系可能就会有点疏远==。", en: "It cuts both ways. With fewer social duties I keep time for study, but the phone and games ==draw my attention away==. Its effect on social life isn't great, since we can talk by phone. But after a long time without meeting in person, ==people may drift apart==.", codes: ["gain", "studyless", "fewer"] },
      { q: "like", zh: "我觉得相当于是==我的充电器吧==。忙完一天就宅在宿舍，听会儿歌，玩会儿游戏，给自己充充电，忘掉一些烦恼，舒缓一下自己。", en: "It's something like ==my charger==. After a busy day I stay in, listen to music, play a while, recharge, forget some worries and ease off.", codes: ["relax"] },
      { q: "next", zh: "现在这个状态我算是比较满意的。但也有一部分原因是专业压力确实很重，导致我没有太多时间保持宅的状态。如果学习压力不是那么重，我可能也会考虑==让自己多宅一宅==，留一个更多独处的空间。", en: "I'm fairly content with how it is. But partly that's because the pressure of my subject is heavy and leaves little time to stay in. If it weren't, I might think of ==staying in more==, to have more room alone." },
    ],
  },
  {
    n: 4, name: N("宋**", "Song **"), self: "no", selfBy: "said", like: "home", next: "keep", up: [10, 10],
    line: N("跟同学玩、有社交的时候，才会主动选择待在宿舍。", "Only when I'm with classmates do I choose to stay in."),
    a: [
      { q: "define", zh: "应该是==避免出门==，无论方不方便，都待在那个屋子里面。对于我们学生来说，就是经常性地待在宿舍。", en: "==Avoiding going out==: whether or not it's convenient, staying in that room. For us students, being in the dormitory as a habit.", codes: ["place"] },
      { q: "self", zh: "==不是==。我平时会健身，会打球，偶尔会出去写写作业，或者出去吃饭。", en: "==No.== I work out, play ball, sometimes go out to do my assignments or to eat." },
      { q: "week", zh: "一般下午有时间的话会去健身，没时间的话会睡个一会儿午觉，夜里有时候会写［习题］。周末如果有活动，会参加；没活动，可能会出去吃饭。宿舍里外，可能==五五分吧==。", en: "Afternoons I go to the gym if there's time, or nap if there isn't; at night I sometimes do [exercises]. At weekends I join in if something's on, or go out to eat. In and out of the room, ==perhaps half and half==." },
      { q: "day", zh: "早上可能会睡到 10 点钟，起床玩一会儿手机，洗个澡，中午去吃饭，下午出去，夜里回来打游戏，每天都还是保证外出活动的。待在宿舍，一个人玩游戏、刷视频==都会腻==，不会持续很长时间；出去打球、健身，会更多彩一点。", en: "I might sleep till ten, look at my phone, take a shower, go out for lunch, be out in the afternoon and come back at night to play. I make sure to get out every day. Alone in the room, games and videos ==go stale==, they don't last long; ball games and the gym have more colour.", codes: ["pull"] },
      { q: "why", zh: "待在宿舍肯定==更为舒适==，躺在床上打游戏。如果有朋友喊打游戏的话，可能在宿舍时间长一点。尤其是==跟同学玩、有社交的情况下==，才会选择主动待在宿舍。", en: "The room is certainly ==more comfortable==: lying in bed with a game. If a friend calls me to play, I may stay longer. Above all it's ==when I'm playing with classmates, when there's company==, that I choose to stay in.", codes: ["ease", "pull", "mates"] },
      { q: "feel", zh: "挺舒服的，比如舒适，比如==放松==。特别好的一次：冬天夜里，跟［几个同学］在一个宿舍一起玩，灯关了之后，==这种感觉特别好==。", en: "Comfortable: at home, ==at ease==. An especially good one: a winter night, playing with [some classmates] in one room after the lights went out. ==That felt wonderful.==", codes: ["relax", "mates"] },
      { q: "effect", zh: "待在宿舍肯定会==减少跟外面的社交==，但给自己留一些自由的空间，也相对更好一点。对学习影响不大；但对一些长期性的、需要积累的事，比如英语，==可能会有点负面影响==。", en: "It certainly ==cuts down contact with the outside==, though keeping some free space for myself is relatively better. On study the effect is small, but for long-term things that need building up, like English, ==it may do some harm==.", codes: ["fewer", "studyless", "gain"] },
      { q: "like", zh: "可能就是==自己的小家吧==。没有什么特殊的地方，就是休息的地方。", en: "Perhaps ==my own small home==. Nothing special about it, just where I rest.", codes: ["ease"] },
      { q: "next", zh: "我觉得目前就可以，没有特别宅，也没有太多的［社交］。现在就挺好的。", en: "I think it's fine as it is: not staying in too much, not too much [socialising] either. It's good now." },
      { q: "next", ask: N("你怎么看身边那些比较宅的人？", "What do you make of people around you who stay in a lot?"), zh: "我觉得这是==个人的一个生活选择吧==。可能有的人就不喜欢社交，或者认为那些社交没有什么意义，而且跟个人的目标也有关。", en: "I think it's ==a person's own choice of how to live==. Some may not like socialising, or see no point in that kind of it, and it depends on what they are after." },
    ],
  },
  {
    n: 5, name: N("宋**", "Song **"), self: "no", selfBy: "said", up: [14, 14],
    gap: N("录音在第六问中途停了，后面三问没有记录。", "The recording stops partway through the sixth question; the last three are missing."),
    line: N("睡觉的话确实能忘记很多事情，没有人会来打扰我。", "Asleep, you really do forget many things, and nobody comes to disturb me."),
    a: [
      { q: "define", zh: "不太会出宿舍门。如果在宿舍里做自己的事情，比如在学习，我认为这不应该称之为宅。我理解的宅，第一是经常不出房间门；第二是在房间里做的，是==与自己目前的生活状态不太匹配的一些事情==。", en: "Hardly leaving the dormitory. If you're in there doing your own work, studying say, I don't think that should be called staying in. To me it means, first, seldom leaving the room, and second, that what you do in it ==doesn't fit the stage of life you're in==.", codes: ["place"] },
      { q: "self", zh: "按照我刚才的标准，==我好像不是==。我一出门，就经常不回房间。", en: "By the standard I just gave, ==it seems I'm not==. Once I go out I'm often not back." },
      { q: "week", zh: "有时候会出去运动运动，比如校园跑，其他时间要整理一些笔记，再有时间的话，就开始刷抖音、打游戏了。", en: "Sometimes I go out for exercise, like the campus run; other times I put notes in order; and if there's still time, it's Douyin and games.", codes: ["pull"] },
      { q: "day", zh: "下午 2 点起床，点个外卖，在宿舍里吃饭，然后立马开始刷抖音，一直刷到晚上再上床睡觉。花费时间最多的是==睡觉==。睡觉的话确实能忘记很多事情，没有人会来打扰我。", en: "Up at two in the afternoon, order food, eat it in the room, then straight to Douyin until it's night and time for bed. What takes most time is ==sleep==. Asleep, you really do forget many things, and nobody comes to disturb me.", codes: ["pull", "quiet"] },
      { q: "why", zh: "如果是真待在宿舍的话，我觉得比较平静，==没有人会忽然叫我出去干活==，也没有人让我东跑西跑。", en: "If I really stay in, it's peaceful: ==nobody suddenly calls me out to do a job==, nobody sends me running here and there.", codes: ["quiet"] },
      { q: "feel", zh: "在宿舍还是比较==放松==的，压力会小很多。有特别好的经历，就是在宿舍里，我们几个人都在的情况下，==大家都在专注做事==……", en: "It's rather ==relaxed==, with much less pressure. There was an especially good time: all of us in the room, ==everyone absorbed in their work==…", codes: ["relax", "mates"] },
    ],
  },
  {
    n: 6, name: N("曹**", "Cao **"), self: "yes", selfBy: "said", like: "charge", next: "change",
    line: N("在外累了之后，能够在寝室里面放下一些戒备。", "Tired from being out, I can lower my guard in the room."),
    a: [
      { q: "define", zh: "一个人==在自己能够支配的时间里==，更多地选择待在自己的家里；在家的活动和对外的活动当中，他更倾向于选择在家的活动。住在学校的话，就是宿舍。", en: "When someone, ==with time that is theirs to use==, mostly chooses to be at home, and between doing things at home and going out leans to home. At university, that's the dormitory.", codes: ["place"] },
      { q: "self", zh: "==我认为是的==。首先要有一个更大的驱动性，我才会出去；出去可能要面对一些更复杂的情况，在寝室里面，我可以更好地处理自己的事情。", en: "==I'd say yes.== It takes a stronger push to get me out. Outside there may be more complicated situations; in the room I can handle my own affairs better.", codes: ["quiet"] },
      { q: "week", zh: "一部分时间是在寝室里面休息，另外一部分时间可能会出去处理一些必要的任务，比如校园跑。在寝室里，有些时候玩玩手机，打打游戏，有些时候比较困，可能就睡会儿觉。", en: "Part of it resting in the room, part of it out on things that must be done, like the campus run. In the room it's sometimes the phone and games, sometimes, when I'm sleepy, a nap.", codes: ["relax", "pull"] },
      { q: "day", zh: "可能周末吧，睡到自然醒，收拾收拾之后就吃午饭，下午玩玩，再做一些老师布置的任务。这段时间花得最多的可能就是玩手机，它可以为我提供很多自己感兴趣的东西，也==比较低成本的娱乐==。", en: "A weekend, say: I sleep until I wake, tidy up, have lunch, play in the afternoon and do some set work. Lately the phone takes the most time. It gives me a lot of what interests me, and it's ==cheap entertainment==.", codes: ["pull", "money"] },
      { q: "why", zh: "可能有季节方面的因素：冬天比较寒冷，我就不是很愿意出去，夏天又比较热。再一个，要出去的话，我个人是==比较倾向于有朋友在一起==，就会受一些他人的影响。再一个，外出或多或少会涉及==经济上的问题==。", en: "The season may play a part: winter is cold and I'm not keen to go out, and summer is hot. Then, if I do go, I ==like to have friends along==, so it depends on others. And going out always touches ==on money==, more or less.", codes: ["nowhere", "money"] },
      { q: "feel", zh: "在比较忙之后再待在宿舍的话，我心情会比较==放松==，也比较自由。但如果是放假之后，长时间待在家里，我可能会感觉比较沉闷。", en: "After a busy stretch, being in the room feels ==relaxed== and free. But in the holidays, at home for a long time, I may find it stifling.", codes: ["relax"] },
      { q: "effect", zh: "过多地宅在寝室，可能稍微有一点==影响我学习的自觉性==。但也比较分阶段，在需要复习的时刻，这样一个比较安静或者私密的环境，能让我的学习状态更好。宅的时间太多，可能不利于==和朋友们的线下沟通==。", en: "Staying in too much may ==weaken my self-discipline in study== a little. But it depends on the time: when I need to revise, a quiet, private place helps. And too much of it doesn't help ==seeing friends in person==.", codes: ["studyless", "fewer", "gain"] },
      { q: "like", zh: "我认为更像是==一个充电区==，或者说类似［于家］一样的感觉。和室友们关系都比较融洽，能够彼此提供很多需要的帮助。在外累了之后，能够在寝室里面放下一些戒备，好好休息一下。", en: "More ==a charging station==, or something [like home]. I get on well with my roommates and we give each other a lot of help. Tired from being out, I can lower my guard in the room and rest properly.", codes: ["relax", "mates"] },
      { q: "next", zh: "我还是期待自己能够把更多的时间花在一些==户外的地方==，无论是学习还是生活，让自己的作息更加健康。", en: "I'd hope to spend more time ==out of doors==, for study and for living, and keep healthier hours." },
    ],
  },
  {
    n: 7, name: N("李**", "Li **"), self: "yes", selfBy: "told", next: "keep", up: [8, 12],
    line: N("现在这种状态，并没有说多么的理想，但是也不坏。", "It isn't ideal, but it isn't bad."),
    a: [
      { q: "define", zh: "首先你得有==一个固定的地方==去宅，宿舍也好，家里的卧室也好。第二，一定要有个大概的时间区间。除去八个小时的睡眠，我们还有 16 个小时可以支配，我认为你得==至少有八个小时==宅在一个地方，这样才算得上宅。", en: "First you need ==a fixed place== to stay in, a dormitory or a bedroom at home. Second, a rough stretch of time. Take away eight hours of sleep and we have sixteen to use; I think you need ==at least eight hours== in one place before it counts.", codes: ["place"] },
      { q: "week", zh: "吃饭之后，我还得散步，散步转转，==就转回宿舍宅去了==。宅的话，我通常会刷会儿手机，看会儿电脑。除去这些，不是在上课、吃饭、散步，就是在宿舍。", en: "After a meal I take a walk, and the walk ==takes me back to the room==. There I look at my phone, then the computer. If I'm not in class, eating or walking, I'm in the dormitory.", codes: ["place", "pull"] },
      { q: "day", zh: "大概分两种宅吧。一种是除去必要的事务，就待在宿舍，复习一下课件，看会儿国内外的要闻，再打会儿游戏，上会儿 B 站。另一种是双休日，早上睡到自然醒。夏天大概八九点就醒，==冬天睡眠质量非常好==，可能十一二点。醒了之后也不干什么正事儿，没有人叫我出去的话，我就待在宿舍了。", en: "There are two kinds. One is that outside what must be done I'm in the room: I go over slides, read the news from home and abroad, play a bit, watch Bilibili. The other is the weekend, when I sleep until I wake: eight or nine in summer, while ==in winter the sleep is excellent== and it may be eleven or twelve. Then I do nothing serious, and if nobody calls me out I stay in.", codes: ["pull"] },
      { q: "why", zh: "校区环境优美，但是有非常大的缺点，就是==地理位置非常偏僻==。出校门也没有什么去处，要去的话，也要花好多时间坐地铁进城。学校内部也没有什么特别吸引我的社团活动。社交的圈子也局限于室友和几个玩得比较好的朋友，他们也是比较宅的人。所以我就选择宅了，==因为没有什么其他可供选择的==。", en: "The campus is lovely but has one great flaw: ==it's far from everything==. There's nowhere to go outside the gate, and getting into town takes a long metro ride. No club on campus draws me. My circle is my roommates and a few good friends, who stay in too. So I chose to stay in, ==because there was nothing else to choose==.", codes: ["nowhere"] },
      { q: "feel", zh: "首先我是==非常享受==这一过程的。其实你宅的时候，基本上体会不到时间的流逝，我觉得能用==“心流”==这两个字来描述我的状态。", en: "First, I ==thoroughly enjoy== it. When you stay in you hardly feel time pass; I think the word ==“flow”== describes it.", codes: ["flow"] },
      { q: "effect", zh: "得分正反两个方面。学习不局限于有具体纲领、具体时间线的那种方式，还应该自己漫无目的地去探索，这其实就是一个==厚积薄发的过程==。再从反面来说，说得难听一点，==其实大部分时间就是玩==，玩就必然会挤占你一部分专业学习的时间。", en: "There are two sides. Learning isn't only the kind with an outline and a timetable; one should also explore without aim, and that is ==slow storing-up that pays off later==. On the other side, to put it bluntly, ==most of the time is just play==, and play is bound to take time from study.", codes: ["gain", "studyless"] },
      { q: "like", alt: true, zh: "对我而言，更像是==对开放时间的一种探索==。你不知道途中会遇见什么会引发你某种兴趣的事物，从而让你走向一条完全未知的道路。", en: "For me it's more ==an exploration of open time==. You don't know what you'll meet on the way that wakes some interest and sends you down a road you never knew.", codes: ["gain"] },
      { q: "next", zh: "我还是想继续保持这种状态。环境比较稳定了，内心也没有什么特别的事情来激发我，做出某种重大的改变。并没有说有多么的理想，==但是也不坏==，所以也就没有什么特别的理由去改变，也很符合我国的中庸之道。", en: "I'd like to keep it. Things are settled, and nothing inside me calls for some great change. It isn't ideal, ==but it isn't bad==, so there's no particular reason to change. It suits our doctrine of the mean." },
    ],
  },
  {
    n: 8, name: N("李*", "Li *"), self: "yes", selfBy: "said", like: "charge", next: "change", up: [11.5, 12],
    line: N("待了一天以后，仿佛整个世界和我已经无关了。", "After a day in, it's as if the whole world had nothing to do with me."),
    a: [
      { q: "define", zh: "可能是==一天的绝大部分时间都在宿舍吧==。比如下午没课，我可能会去校园跑，或者去别的地方待着；如果这些时间也在宿舍，我觉得就是挺宅的。", en: "Probably ==spending most of the day in the dormitory==. On a free afternoon I might do the campus run or be somewhere else; if I'm in the room for that too, I'd call it staying in.", codes: ["place"] },
      { q: "self", zh: "我觉得==我算是一个比较宅的人吧==。除了吃饭和上课，还有一些必要的体育活动，大部分时间都在宿舍度过，而不是去校内或者校外的一些地方。", en: "I think ==I do stay in rather a lot==. Apart from meals, classes and the required exercise, most of my time is spent in the room, not elsewhere on campus or off it." },
      { q: "week", zh: "如果把这些时间分成十份儿的话，可能有==三四份儿==左右在图书馆吧，毕竟在备考；有一两份可能是在校园跑，或者在校园里的其他地方；剩下的绝大部分时间都是在宿舍当中度过。", en: "Cut that time into ten parts and ==three or four== might be the library, since I'm preparing for exams; one or two the campus run or other places on campus; nearly all the rest is the room." },
      { q: "day", zh: "起来得很晚，甚至可以说临近中午起来。去食堂吃一口饭，回来可能躺在宿舍里面刷手机，或者接着睡一觉。傍晚的时候再出去校园跑，吃口饭再回来。花时间最多的应该是==无所事事地刷手机==。", en: "I get up very late, close to noon. I eat something in the canteen, come back and lie there with my phone or sleep again. Towards evening I go out for the campus run, eat, and come back. What takes most time is ==looking at my phone with nothing to do==.", codes: ["pull"] },
      { q: "why", zh: "平常都很累了，出去参加活动，我觉得可能也会很累，==不想去耗费这个体力和精力==。还有金钱成本：在宿舍，我这一天可能不用花什么钱；出去玩儿的话，==打车啊、门票啊、吃饭啊==，各种钱就会很多。现在已有的社交环境能够满足我的社交需求。", en: "I'm tired as it is, and going to something would tire me more; ==I don't want to spend the strength==. Then there's money: in the room I may spend almost nothing all day; going out it's ==taxis, tickets, food==, and it adds up. The company I already have is enough for me.", codes: ["effort", "money"] },
      { q: "feel", zh: "刚开始会感觉特别==放松==，终于可以好好地宅在宿舍玩一玩。但待了一天以后，就会有一种==与世隔绝的感觉==，看着朋友圈里大家都出去玩了，就会感觉莫名的空虚。坏的经历：一天啥也不干，刷手机，累了就睡，睡到傍晚 7 点多，==宿舍里一个人也没有==，因为大家都在外面干自己的事儿。", en: "At first it's very ==relaxing==, a proper day in at last. But after a day of it comes ==a feeling of being cut off==: I see on my feed that everyone has gone out, and feel hollow without knowing why. A bad one: I did nothing all day, looked at my phone, slept when tired, slept until past seven in the evening, and ==there was nobody in the room==, because everyone was out doing something.", codes: ["relax", "empty"] },
      { q: "effect", zh: "可能是负面影响多一些吧。==人是群居动物嘛==，宅在宿舍里面，这种独居的方式，肯定不利于社交。再一个就是学习，在宿舍里学习的话，==效率没有去图书馆或者教室高==。", en: "More harm than good, I think. ==People are social animals==; living apart in a room can't help that. And study: in the room ==I get less done than in the library or a classroom==.", codes: ["fewer", "studyless"] },
      { q: "like", zh: "我觉得就是==一个充电区吧==，累的时候来宿舍里待一会儿。如果精力充足的话，还是不要在宿舍里宅着吧。", en: "I'd say ==a charging station==: a place to come for a while when tired. If you have the energy, better not to stay in.", codes: ["relax"] },
      { q: "next", zh: "还是减少这种宅在宿舍里的生活习惯吧。身边同学都是健身啊，各种积极向上的生活状态，==我也不应该在宿舍里面继续颓废==。", en: "I should cut down this habit of staying in. My classmates work out and live in all sorts of active ways; ==I shouldn't go on wasting away in the room either==." },
    ],
  },
  {
    n: 9, name: N("李**", "Li **"), self: "yes", selfBy: "said", like: "shelter", next: "keep", up: [11, 11],
    line: N("躲进小楼成一统。", "“Hide in a small room, and it is a world of its own.”"),
    a: [
      { q: "define", zh: "直白点说，就是==较少的社交==，喜欢独自一个人做自己的事，与社会接触面少一点。", en: "Put plainly, ==less socialising==: liking to do your own things alone, with less contact with society.", codes: ["alone"] },
      { q: "self", zh: "==我觉得应该是==。因为我不是很喜欢社交，我感觉一个人做自己的［事］更舒服。", en: "==I think I must be.== I don't much like socialising; doing my own [thing] alone is more comfortable.", codes: ["quiet", "ease"] },
      { q: "week", zh: "除了偶尔去健身房、学习之外，就是在宿舍，通过手机，进行一些娱乐活动。", en: "Apart from the gym now and then, and study, I'm in the room, entertaining myself with my phone.", codes: ["pull"] },
      { q: "day", zh: "没课的情况下，早上睡到自然醒，一般就是 11 点差不多。去吃饭，回宿舍，想健身的话健身，不想健身的话就直接打游戏，到晚上再吃饭，吃完饭再回宿舍。花费时间最多的是玩手机：==以很小的接触面，可以进行广泛的娱乐活动==。", en: "With no class I sleep until I wake, about eleven. I eat, come back, go to the gym if I feel like it and straight to games if I don't, eat again in the evening and come back. The phone takes most time: ==through a very small contact surface, a very wide range of fun==.", codes: ["pull"] },
      { q: "why", zh: "==性格原因==，可能有一些经济原因，==不想花钱==。", en: "==My character==, and perhaps some economic reasons: ==I don't want to spend money==.", codes: ["quiet", "money"] },
      { q: "feel", zh: "一般有两种。一种是一天宅得比较有成就感［……］，挺少的。另一种，有一些必要的事、任务，==想完成，但没有完成，就会感到比较空虚==。", en: "There are two kinds. One is when a day in feels like an achievement […], which is rare. The other, when something that had to be done, a task, ==is wanted done and isn't, and then it feels rather hollow==.", codes: ["empty"] },
      { q: "effect", zh: "==社交会很少==，与他人社交的能力会有些得不到锻炼。我们专业可能也需要与他人社交，所以可能也不适合专业发展。", en: "==There's little social contact==, and the skill of it gets no exercise. My subject may need dealing with people too, so it may not suit that either.", codes: ["fewer"] },
      { q: "like", zh: "==避难所吧==，可以逃避外界的繁杂。躲进小楼成一统。", en: "==A shelter==, I'd say. It lets me escape the clutter outside. “Hide in a small room, and it is a world of its own.”", codes: ["quiet"] },
      { q: "next", zh: "在增加社交的情况下，专心做自己的事。我感觉就是==继续宅吧，挺好的==。", en: "With a little more social life, keep to my own work. I think I'll just ==go on staying in; it's quite good==." },
    ],
  },
  {
    n: 10, name: N("王**", "Wang **"), self: "yes", selfBy: "told", next: "change", up: [12.5, 12.5], bed: 28,
    gap: N("第五问的回答没有录上。", "The answer to the fifth question was not recorded."),
    line: N("12:30 起床，2 点吃完，一直玩到凌晨 4 点。", "Up at 12:30, done eating by 2, then play until 4 in the morning."),
    a: [
      { q: "define", zh: "非常非常的懒，==每天趴在宿舍里面==，就是没地方想去。一天到晚除了睡觉、吃饭，要不就玩。", en: "Very, very lazy: ==sprawled in the dormitory every day==, with nowhere you want to go. From morning to night, sleep, eat, or play.", codes: ["place"] },
      { q: "week", zh: "一般都是在宿舍打游戏。在宿舍里面度过的，==95%==，这是连上吃饭、睡觉。", en: "Usually games in the room. Time spent in there: ==95%==, counting meals and sleep.", codes: ["place", "pull"] },
      { q: "day", zh: "12:30 起床点外卖，2 点吃完，开始玩玩游戏，==一直玩到凌晨 4 点==。", en: "Up at 12:30, order food, done eating by 2, then games, ==until 4 in the morning==.", codes: ["pull"] },
      { q: "feel", zh: "==开心==。平常打游戏，摸到什么非常珍贵的物品的时候，我很开心；但有时候打游戏==打输了，就很上头==，是生气的一种情绪。", en: "==Happy.== When I find something very precious in the game I'm delighted. But sometimes ==I lose, and it goes to my head==; that's a kind of anger.", codes: ["score"] },
      { q: "effect", zh: "产生了==非常大的正面影响==。我可以自己一个人在宿舍专心研究某样东西，也不用被其他人打扰。", en: "==A very large positive effect.== I can study something by myself in the room, and nobody disturbs me.", codes: ["gain", "quiet"] },
      { q: "like", alt: true, zh: "更宏观一点的，它能让我==变得更加专注于一件事==。", en: "On a larger view, it lets me ==concentrate more on one thing==.", codes: ["gain"] },
      { q: "next", zh: "应该是有所改变吧，［……］也该改变自己，［不能再像以前那样宅在宿舍］，==要不然以后活不下去了==。", en: "It should change. […] It's time I changed myself, [not stay in as before], ==or I won't get by later==." },
    ],
  },
  {
    n: 11, name: N("王**", "Wang **"), self: "yes", selfBy: "said", like: "shelter", next: "change",
    line: N("总是在玩，总是在放松，也不是很好。", "Always playing, always relaxing: that isn't good either."),
    a: [
      { q: "define", zh: "==空闲时间大部分都待在家里==，不总是经常出去玩，这种我觉得可以称之为宅。学生的话，就是待在宿舍。", en: "==Spending most free time at home== and not often going out; I'd call that staying in. For a student, it's being in the dormitory.", codes: ["place"] },
      { q: "self", zh: "==我算是比较宅的吧==。我不是那种特别喜欢动的人，有时候就喜欢在宿舍里躺着，比较舒服。出去的话，反正就给我一种很累的感觉。", en: "==I'd say I am, rather.== I'm not one for moving about; sometimes I just like lying in the room, it's comfortable. Going out somehow gives me a feeling of being tired.", codes: ["ease", "effort"] },
      { q: "week", zh: "要么就去自习室，要么就在宿舍，要么就再出去遛遛，就这几种吧。但是待在宿舍的时间占得更长。", en: "The study room, or the dormitory, or a stroll outside, those are the choices. The dormitory takes the longest.", codes: ["place"] },
      { q: "day", zh: "［……］和一些朋友打游戏，要么就是刷手机、刷抖音，要么就躺一会儿，就那样就过去了。能让我很放松，==不用去想很多事情==，没什么心理的负担，什么都可以放放。", en: "[…] games with some friends, or the phone, Douyin, or lying down for a bit, and so the day goes. It relaxes me: ==I don't have to think about much==, there's no weight on the mind, everything can be put down for a while.", codes: ["pull", "relax", "mates"] },
      { q: "why", zh: "因为==在宿舍会比较舒服==，为了放松。出去的话没有什么需求，隔一段时间出去一次，我也就差不多满足了。", en: "Because ==it's comfortable in the room==, and to relax. I don't feel much need to go out; once in a while is about enough for me.", codes: ["ease", "effort"] },
      { q: "feel", zh: "感觉==很平淡吧，很放松==，没有什么负担。非常好的一次，就是==打了一下午游戏，和朋友==。我觉得更偏向于和朋友一起玩。", en: "==Uneventful, relaxed==, no burden. A very good one was ==an afternoon of games with friends==. It was more the being with friends.", codes: ["relax", "mates"] },
      { q: "effect", zh: "专业学习方面的时间==可能就会少一些了==。在宿舍的话，基本上都是在玩。社交也可能会阻碍一些，也不一定全是负面，就像你刚才说的网上社交，好坏参半吧。", en: "The time for study ==may well be less==. In the room it's basically all play. It may hold back social life a little, though not all for the worse: there's the online kind you mentioned. Half good, half bad.", codes: ["studyless", "fewer"] },
      { q: "like", zh: "有点更像是一个让我放松休息的地方吧。像家一样，哈哈。就是==避难所==。", en: "More a place to relax and rest. Like home, ha. ==A shelter==, then.", codes: ["relax"] },
      { q: "next", zh: "尽可能还是==减少一些宅的时间吧==。总是待在宿舍的话，可能就在宿舍玩儿之类的，别的事情就做得比较少了。总是在玩，总是在放松，也不是很好。", en: "As far as I can, ==stay in a bit less==. Always in the room means playing there, and other things get done less. Always playing, always relaxing: that isn't good either." },
    ],
  },
  {
    n: 12, name: N("薛**", "Xue **"), self: "yes", selfBy: "said", next: "open", up: [7, 8], bed: 23.5,
    line: N("确实很快乐，但是一种虚幻的快乐。", "It truly is happiness, but an unreal kind."),
    a: [
      { q: "define", zh: "是一种难以形容的复杂的状态。具体而言有两个主要特征，一是想待在一个地方，典型的就是待在宿舍，或者在家里；第二，不仅想待在这里，而且==沉迷于某一些东西==，或者是电脑，或者是电视，或者是图书，各种东西都行。", en: "A complicated state, hard to describe. It has two main features. One, you want to be in one place, typically the dormitory or home. Two, you not only want to be there but are ==lost in something==: a computer, the television, books, anything will do.", codes: ["place", "absorbed"] },
      { q: "week", zh: "在宿舍度过的时间肯定==有一半以上==，哪怕抛除了睡觉。我虽然一直自认为宅，但目前做出了一些改变，但仍然是［宅］的。一方面喜欢跑去某一个［清静］的地方，沉迷于书；另一方面，也有一半的时间会在宿舍待着，有电脑的看电脑。前一周我电脑坏了，只能看平板。", en: "Certainly ==more than half== the time was in the room, even leaving out sleep. I've always thought of myself as one who stays in; lately I've made some changes, but I still [do]. On one hand I like to run off somewhere [quiet] and lose myself in books; on the other, half the time I'm in the room, at the computer when I have one. Last week mine broke and I only had a tablet.", codes: ["place", "absorbed"] },
      { q: "day", zh: "早上七八点起床，洗个脸，就开始坐在电脑面前，==一坐坐到中午==，吃完饭回来睡个觉，下午可能继续坐在电脑面前。先打会儿游戏，看会儿 B 站，再打会儿游戏，再看会儿新闻。电脑看累了，会去玩会儿手机，再其次去看会儿纸质书。", en: "Up at seven or eight, wash my face, sit down at the computer and ==sit there till noon==. Lunch, a nap, and in the afternoon back to it: some games, some Bilibili, more games, then the news. When I tire of the computer there's the phone, and after that a paper book.", codes: ["pull", "absorbed"] },
      { q: "day", ask: N("这样的一天规律吗？", "Is such a day a regular one?"), zh: "按照宅的过程来讲，他是==十分按时的==，只不过按的不是平常的时。好比喻，我会按时在 12 点吃饭，也会按时在晚上 11 点、12 点才上床。这都是很按时的。", en: "By the clock of staying in, ==it is very punctual==, just not the usual clock. For instance, I eat punctually at twelve, and just as punctually don't go to bed until eleven or twelve at night. All very punctual." },
      { q: "why", zh: "一方面是我本身的原因：既然能宅起来，说明有一件==值得他沉迷的事==，在网络空间中，或者在独自的空间中寻求快乐。另外一方面则是环境的因素，在学校，不怎么喜欢出去玩，==不怎么喜欢出去交际==。相互影响。", en: "Partly it's me: to be able to stay in, there must be ==something worth being lost in==, happiness sought online or in a space of one's own. Partly it's the surroundings: at university, not much liking to go out, ==not much liking to mix==. Each feeds the other.", codes: ["pull", "quiet"] },
      { q: "feel", zh: "是==很享受的心情==。沉浸进去，确实很快乐，但是==一种虚幻的快乐==，人就是会不禁地想沉浸其中。", en: "==Enjoyment.== You sink in, and it truly is happiness, but ==an unreal kind==, and still one can't help wanting to sink into it.", codes: ["flow"] },
      { q: "effect", zh: "对学习产生不了什么特别大的影响，==哪怕不宅，也不影响我不学==。他唯一的影响，无非是让你卷不起来罢了，因为更多的精力会放置在享受上。对交际而言，它会让你不那么注重身外之物，更专注于那一点。有好有坏，因人而异，不好评价。", en: "It hasn't much effect on study: ==even if I didn't stay in, I could still not study==. All it does is keep you out of the race, because more energy goes to enjoyment. As for company, you care less for outward things and more for that one point. Good and bad, different for each; hard to judge.", codes: ["noeffect"] },
      { q: "like", alt: true, zh: "给了我==一个［……］聚精会神的机会==，几乎不会被外界打扰太多，可以消化在生活、学习上遇到的一些不大不小的压力。也有一些东西，是只能==自己向内发掘==的。", en: "It has given me ==[…] a chance to concentrate==, with little disturbance from outside, and to digest the middling pressures of life and study. And there are things you can only ==dig out of yourself==.", codes: ["gain", "quiet"] },
      { q: "next", zh: "我个人不喜欢把未来挂在口头中，我喜欢==让未来的自己做出选择==。不管他是宅还是不宅，找到适合自己的，就是最好的。他可以努力，也可以躺平，但是他最好不要让自己后悔。", en: "I don't like to keep the future on my lips; I'd rather ==let my future self choose==. Staying in or not, what suits him is best. He can strive or lie flat, but he had better not make himself regret it." },
    ],
  },
  {
    n: 13, name: N("陈**", "Chen **"), self: "yes", selfBy: "said", like: "nest", next: "change",
    line: N("只要找我玩，我都会出去。", "If anyone asks me out, I go."),
    a: [
      { q: "define", zh: "咱们现在都在学校嘛，宅主要就是宅在寝室。一天==除了上课吃饭，其他时间就不出去==，差不多就是宅了。", en: "We're all at university now, so it mainly means the dormitory. ==Apart from classes and meals you don't go out all day==: that's about it.", codes: ["place"] },
      { q: "self", zh: "==我认为我是==。", en: "==I think I am.==" },
      { q: "week", zh: "出去主要就是校园跑、拿快递，然后就是在宿舍玩儿。", en: "I go out mainly for the campus run and to pick up parcels. Otherwise I'm playing in the room.", codes: ["place"] },
      { q: "day", zh: "主要是看课程安排吧。如果安排得比较紧密，没有大块儿时间，我就玩手机、刷短视频；大块儿时间就打开电脑，学习一些东西，打游戏。花费最多的是玩电子产品。==好玩啊，然后让我放松。==", en: "It depends on the timetable. If it's packed and there's no long stretch, it's the phone and short videos. With a long stretch I turn on the computer, learn something, play games. Most time goes to screens. ==They're fun, and they relax me.==", codes: ["pull", "relax"] },
      { q: "why", zh: "因为这个游戏，还有［短视频］，==对我吸引力太大了==。", en: "Because games, and [short videos], ==pull at me too hard==.", codes: ["pull"] },
      { q: "feel", zh: "看我这==游戏打得顺不顺畅==啊。打得不顺畅，很难受，很烦躁；打得很顺畅的话，就非常开心。有一次下午打游戏，==连［赢］了两把，高兴坏了==。特别糟糕的没有，我的大学过得挺舒服的。", en: "Depends on ==whether the game goes well==. If it doesn't, I feel awful and irritable; if it does, I'm very happy. One afternoon ==I [won] twice in a row and was over the moon==. Nothing especially bad; university has been comfortable.", codes: ["score"] },
      { q: "effect", zh: "我在宿舍打游戏，==学习成绩肯定是自然不用说了==。社交圈子也小，社交的人也少。", en: "I play games in the room, so ==my marks go without saying==. The circle is small, and so are the numbers in it.", codes: ["studyless", "fewer"] },
      { q: "like", zh: "是==一个舒适圈儿==。", en: "==A comfort zone.==", codes: ["ease"] },
      { q: "like", ask: N("什么能让你迈出舒适圈？", "What would get you out of it?"), zh: "［……］或者就是硬性要求，让我去参加个会议什么的。==只要找我玩，我都会出去==。出去打会儿球，我就去；你出去吃个饭，我就去吧。", en: "[…] or a hard requirement, to attend some meeting or other. ==If anyone asks me out, I go.== A bit of ball, I'll go; a meal, I'll go.", codes: ["mates"] },
      { q: "next", zh: "==稍微改变一下吧，是不是太颓废了==。准备有什么想法，目前还没有。", en: "==Change a little, perhaps; isn't this too much idling?== As for a plan, I haven't one yet." },
    ],
  },
  {
    n: 14, name: N("韩**", "Han **"), self: "yes", selfBy: "told", next: "keep",
    line: N("相当于是自己的一个隐私空间。", "It amounts to a private space of one's own."),
    a: [
      { q: "define", zh: "自己一个人==沉浸在一个特［定的］场所里面==，做自己想要去做的一些事情，不受外界干扰的一个状态。", en: "Being by yourself, ==immersed in one particular place==, doing what you want to do, undisturbed from outside.", codes: ["place", "absorbed"] },
      { q: "week", zh: "我就是典型的事儿比较少的一个类型。没有什么事的话，大部分时间都会待在宿舍里面，干自己的一些事情。比例 ==70% 以上吧==。", en: "I'm the type with few things on. If there's nothing, I'm in the room most of the time with my own affairs. ==Over 70%==, I'd say.", codes: ["place"] },
      { q: "day", zh: "如果是假期，上午睡到自然醒，有任务的话，先把任务完成一下；没有什么事儿的话，看看手机，出去吃饭，回来之后就是==看手机、睡觉、吃饭，就这三个事情==。", en: "On a holiday I sleep until I wake. If there's a task I finish it first. If not, I look at my phone, go out to eat, and after that it's ==phone, sleep, food, just those three==.", codes: ["pull"] },
      { q: "why", zh: "一个是==个人兴趣和性格的原因==。有一些人就是不太喜欢人际交往，或者一些活动之类的，就喜欢待在宿舍干一些自己想要做的一些事情，也==免受外界打扰==，可以更多地沉浸在自己的小世界里面。", en: "==Interest and character==, for one. Some people don't much like mixing, or activities and so on; they like to stay in and do what they want to do, ==free of disturbance==, and sink further into their own small world.", codes: ["quiet"] },
      { q: "feel", zh: "如果是做自己喜欢的事儿的话，是那种==沉浸式的状态==。如果是那种无所事事的宅在宿舍的话，就是一种很平静、很稳定的一个状态。", en: "If I'm doing something I like, ==immersion==. If I'm staying in with nothing to do, it's a very calm, very steady state.", codes: ["flow"] },
      { q: "effect", zh: "==不可避免的会对社交产生一些影响==，毕竟你都宅在宿舍里面了，与他人之间的交流和交往也会相应地减少。学习的话，看自己的风格，像我一样，自己一个人学习，没有什么影响。", en: "==It's bound to affect social life==: you're in the room, after all, so there's less exchange with others. Study depends on your style; for someone like me, who studies alone, there's no effect.", codes: ["fewer", "noeffect"] },
      { q: "like", alt: true, zh: "主要也是为自己提供==一个不被外人打扰的空间==吧，能自己沉浸式地做一些事情，就相当于是自己的一个隐私空间。", en: "Mainly it gives me ==a space where nobody disturbs me==, to do things immersed. It amounts to a private space of one's own.", codes: ["quiet"] },
      { q: "next", zh: "我的话，大概率应该是==接着宅==。因为自身性格原因，我向外人际交往的那种［意向］，或者是能力，也不是很强。", en: "For me, most likely ==go on staying in==. It's my character: the [wish] to deal with people, or the ability, isn't strong." },
    ],
  },
  {
    n: 15, name: N("高**", "Gao **"), self: "yes", selfBy: "said", like: "sponge", next: "change",
    line: N("一天一点事儿也没干，全玩了。", "Not one thing done all day. It all went on play."),
    a: [
      { q: "define", zh: "每天==待在宿舍里打游戏==，天天一点儿不出门那种。其他生活正常，就是业余时间偏好在宿舍待着。", en: "==In the dormitory playing games== every day, never setting foot outside. The rest of life normal, but free time spent in the room by preference.", codes: ["place"] },
      { q: "self", zh: "==我觉得我自己挺宅的==。我除了上课吃饭，其他如果没有活动的话，我都在宿舍待着。", en: "==I think I stay in quite a lot.== Apart from classes and meals, if nothing's on, I'm in the room." },
      { q: "week", zh: "上完课，吃完饭，下午没有课、闲着的时候，我在宿舍。如果有其他活动的话，我会去的。", en: "Class over, meal over, no class in the afternoon and nothing to do: I'm in the room. If something's on, I'll go.", codes: ["place"] },
      { q: "day", zh: "比如说周三，下午没课，上午就一节课。我中午吃个饭，就躺宿舍里，==直接待一下午==。做的最多的是玩手机。因为无聊嘛，==也没有什么其他的爱好==，只能玩游戏。", en: "Take Wednesday: one class in the morning, none after. I have lunch and lie down in the room, ==for the whole afternoon==. Mostly it's the phone. Because I'm bored, ==and I've no other hobby==; there's only games.", codes: ["pull", "empty"] },
      { q: "why", zh: "因为==社交圈子比较小==，平常也没什么一起出去玩的朋友，所以就宅在宿舍。目前还没遇到比较让我感兴趣的活动。", en: "Because ==my circle is small== and I've no friends to go out with, so I stay in. I haven't yet met an activity that interests me.", codes: ["nowhere"] },
      { q: "feel", zh: "就感觉特别无聊，==感觉挺空虚的，一天一点事儿也没干，全玩了==。但是有时候我在宿舍也不光是玩。我参加一些社团，里面有些工作，我直接在宿舍里就能完成，这个时候还是==比较充实的，比较满足的==。", en: "Very bored, ==rather hollow: not one thing done all day, it all went on play==. But sometimes I'm not only playing. I'm in some societies, and some of their work I can finish right there in the room. Then it's ==fulfilling, satisfying==.", codes: ["empty", "gain"] },
      { q: "effect", zh: "对于学习的话，我感觉没什么太大的影响。但是==对于社交的话，我感觉负面影响是比较大的==，因为我平时宅在宿舍，基本没什么社交。", en: "On study I don't feel much effect. ==On social life I feel the harm is considerable==, because staying in I have hardly any.", codes: ["noeffect", "fewer"] },
      { q: "like", zh: "==像啃老族==。没什么事做，然后天天花钱。", en: "==Like living off one's parents.== Nothing to do, and spending money every day.", codes: ["empty"] },
      { q: "next", zh: "我希望有所改变，希望能出去，==多参加一些活动，多认识一些人==，扩大一下自己的社交圈子。", en: "I hope to change: to go out, ==join more things, get to know more people==, and widen my circle." },
    ],
  },
  {
    n: 16, name: N("鲍**", "Bao **"), self: "no", selfBy: "said", like: "shelter", next: "keep",
    line: N("上学的时候，也没有什么地方可以去啊。", "In term time there's nowhere to go anyway."),
    a: [
      { q: "define", zh: "基本上==每天都不出门==，吃喝拉撒都在一个室内解决，或者是一个楼里解决，基本上一周不出去几次。像放那种长假，五一、国庆，如果你五天期间不出去，我觉得就是这样。", en: "Basically ==not going out any day==, everything done in one room or one building, out only a few times a week. If you don't go out in the five days of a long holiday, I'd say that's it.", codes: ["place"] },
      { q: "self", zh: "==我认为我不是一个宅的人==，因为我放假挺喜欢出去的。", en: "==I don't think I'm one==, because I like going out in the holidays." },
      { q: "self", ask: N("可你其实大部分时间还是待在宿舍？", "But you do spend most of your time in the room?"), zh: "对。但我的定义就是，==待在宿舍不算是宅==。在我的理解里，那个宅就是以往网络上说的那种［……］，可能有点贬义。", en: "Yes. But by my definition ==being in the dormitory isn't staying in==. To me the word is the one people used online […], a little derogatory." },
      { q: "week", zh: "打游戏，还有校园跑和打篮球。", en: "Games, and the campus run, and basketball.", codes: ["pull"] },
      { q: "day", zh: "起得比较晚吧，中午出去吃个饭，有的时候吃完饭校园走一会儿，回来打游戏、睡觉。刷视频一天可能就比较多了，三五个小时。==刷着刷着，那么长时间就过去了==，不是一整段，是一天零碎时间。", en: "I get up late, go out for lunch, sometimes walk round campus afterwards, then come back to games and sleep. Videos may take rather a lot, three to five hours a day. ==You keep scrolling and all that time is gone==; not in one stretch, in scraps through the day.", codes: ["pull"] },
      { q: "why", zh: "==上学的时候，也没有什么地方可以去啊==，就在宿舍待着。那种活动没什么用，［是为了加分］去的。", en: "==In term time there's nowhere to go anyway==, so I'm in the room. Those activities are no use; people go [for the credits].", codes: ["nowhere", "quiet"] },
      { q: "feel", zh: "没有什么特别的心情和感受，就是正常地消磨时间，==挺放松的==。糟糕的一次：在宿舍里面，==突然断电了==，要交电费，然后我还不会交。", en: "No special mood, just passing time in the ordinary way; ==quite relaxed==. A bad one: I was in the room and ==the power went off==, the bill had to be paid, and I didn't know how.", codes: ["relax"] },
      { q: "effect", zh: "不去图书馆，学习时间比较少。对学习影响比较大，==因为我不爱学习==。［……］宅不宅，我可能学的都比较少。", en: "Not going to the library, I study less. The effect on study is fairly large, ==because I don't like studying==. […] Staying in or not, I'd probably study little either way.", codes: ["studyless"] },
      { q: "like", zh: "应该就是==避难所==，逃离比较烦的事情。各种各样的活动啊，不想去参加，就待在宿舍里，找个理由。", en: "==A shelter==, I suppose, away from tiresome things. All sorts of activities I don't want to join: I stay in, as an excuse.", codes: ["quiet"] },
      { q: "next", zh: "保持这种状态吧。我不觉得这种状态有什么不好的，我感觉就是==很正常的一种状态==。", en: "Keep it. I don't see anything wrong with it. I feel it's ==a perfectly normal state==." },
    ],
  },
];

/** why they stay in, one person counted once for each reason they gave when asked why (question 5) */
export const WHY = ["quiet", "nowhere", "money", "effort", "ease", "pull"] as const;
export const reasons = (code: string) => PEOPLE.filter((p) => p.a.some((x) => x.q === "why" && x.codes?.includes(code)));
export const plain = (s: string) => s.replace(/==/g, "");
