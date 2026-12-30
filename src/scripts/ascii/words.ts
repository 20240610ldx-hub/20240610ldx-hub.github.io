/** What the lens says about a spot on the landscape: what it is, and how its characters come to be there. */
import { PART } from "./shanhai.js";

type Two = readonly [zh: string, en: string];
export type Said = { name: Two; why: Two };
const say = (name: Two, why: Two): Said => ({ name, why });
const P = PART as Record<string, number>;

export const KIND: Record<number, Said> = {
  [P.sky]: say(["天", "The sky"], ["上面三成几乎全空着，只放云、日月和题字。", "The top third is all but empty: clouds, the sun or the moon, and the title."]),
  [P.cloud]: say(["云", "Cloud"], ["越靠云心，横着的笔画越密，往外散成点。没有轮廓线。", "Level strokes, closest at the middle, thinning out to dots. There is no outline."]),
  [P.title]: say(["题字", "The title"], ["四个字各占 13 乘 13 个小格，用 # 拼出来。", "Each of the four words is pieced together from # on a grid of 13 by 13."]),
  [P.seal]: say(["印", "The seal"], ["到了夜里，墨都翻成浅色，只有它还是红的。", "At night all the ink turns pale. This stays red."]),
  [P.far3]: say(["最远的一重山", "The farthest range"], ["墨只有主峰的四分之一，字也最稀。远近就靠这两样。", "A quarter of the main peak's ink, and the fewest characters. Distance is made of those two."]),
  [P.far2]: say(["第二重远山", "The second range"], ["墨是主峰的四成多。到山脚再稀下去，像隐在雾里。", "A little over four tenths of the main peak's ink, thinning towards the foot as if into mist."]),
  [P.far1]: say(["第三重远山", "The third range"], ["墨是主峰的一半多一点，从这一重开始分得出明暗两面。", "Rather more than half the main peak's ink, and the first range with a light side and a dark one."]),
  [P.middle]: say(["中景的小山", "The hills between"], ["墨是主峰的三分之二，垫在远近之间，免得一下子从淡跳到浓。", "Two thirds of the main peak's ink, put in so that pale does not jump straight to dark."]),
  [P.left]: say(["左边的山", "The hill on the left"], ["", ""]),
  [P.right]: say(["主峰", "The main peak"], ["", ""]),
  [P.water]: say(["河", "The river"], ["水是留出来的。两岸的草停在哪里，哪里就是水边。", "The water is what was left. Where the grass stops on either side, there is the edge."]),
  [P.shore]: say(["水边", "The water's edge"], ["贴着水的这一圈，字排得比滩上密，河岸才看得出来。", "Characters stand closer here than on the flats behind, and so the bank can be made out."]),
  [P.flood]: say(["滩地", "The flats"], ["离水越远，字越多，草是从滩上慢慢长起来的。", "The farther from the water the more characters: the grass comes up little by little."]),
  [P.field]: say(["田", "Fields"], ["村边的几块梯田。田里几乎不落字，只画田埂。", "Terraces by the hamlet. Hardly anything is set inside them; only the ridges are drawn."]),
  [P.ground]: say(["岸上", "The bank"], ["越近的地方，字排得越密。", "The nearer the ground, the closer the characters."]),
  [P.dark]: say(["近岸", "The near bank"], ["从 + 换到 #，一层比一层黑。", "From + to #, each darker than the last."]),
  [P.black]: say(["近岸最黑的地方", "The blackest part"], ["整格涂满，再用纸色刻几笔草。前面压得住，后面的山才退得远。", "The cell is filled in, then grass is cut back out of it in the colour of the paper. A heavy front sends the hills back."]),
  [P.stone]: say(["石头", "A stone"], ["几个 # 围着一小块黑。", "A few # round a small piece of black."]),
  [P.path]: say(["小路", "A path"], ["顺着一条线排斜杠，每四格换一个冒号。断断续续，才像踩出来的。", "Slashes along a line, every fourth one a colon. It looks trodden because it is broken."]),
  [P.house]: say(["村舍", "A house"], ["先在纸里立一间有地板、有屋檐的房子，再把每条边换成 _ / \\ |。", "A house with a floor and eaves is stood up in space first, then each of its edges is turned into _ / \\ |."]),
};
/** the two or three faces of a hill, by how much of the light is turned away */
export const FACE: [upTo: number, said: Said][] = [
  [0.38, say(["受光的一面", "the lit side"], ["光从左上来。这边用 : . / 这些轻的笔画，落字也少，看着就亮。", "The light comes from the upper left. Light strokes here, : . and /, and fewer of them."])],
  [0.7, say(["明暗交界", "where light turns to shade"], ["斜笔和竖笔混着用，明暗是慢慢转过去的。", "Leaning strokes mixed with upright ones, so that the light goes round slowly."])],
  [9, say(["背光的一面", "the shaded side"], ["光从左上来。背光这边多是竖笔，还掺进 #，山就沉下去了。", "The light comes from the upper left. Mostly upright strokes here, with # among them, and the hill gains weight."])],
];
export const LIVE: Record<string, Said> = {
  boat: say(["船", "The boat"], ["十二行字，一行一行打出来的。它在水上轻轻晃。", "Twelve lines of type, typed one after another. It rocks a little."]),
  ox: say(["牛和骑牛的人", "The ox and its rider"], ["十行字。最后两行有四种写法，轮着换，牛就走起来了。", "Ten lines of type. The last two are written four ways, and taking them in turn makes it walk."]),
  sun: say(["太阳", "The sun"], ["位置按武汉的太阳算。高的时候是一团淡点，越近地平线排得越实。", "It stands where Wuhan's sun stands: pale dots when high, set solid near the horizon."]),
  moon: say(["月亮", "The moon"], ["圆缺是今天的。", "Its phase is today's."]),
  spring: say(["山花", "Blossom"], ["只开在近处的山坡和水边。这一季的颜色只有它。", "Only on the near slopes and by the water. It is the one colour this season has."]),
  summer: say(["荷叶", "Lotus"], ["贴着近处的水边长，字是 o 和 @，偶尔一朵 * 是花。", "It grows along the near water, o and @ for leaves and now and then a * in flower."]),
  autumn: say(["红叶", "Red leaves"], ["只长在近处的山坡和水边。这一季的颜色只有它。", "Only on the near slopes and by the water. It is the one colour this season has."]),
  winter: say(["雪", "Snow"], ["只积在峰顶，离山脊越远越稀。", "Only on the tops, thinner the farther it is from the ridge."]),
};
export const REFLECTION = say(["倒影", "A reflection"], ["山影落在水里的地方，多放几笔竖线。", "Where a hill lies in the water, a few more upright strokes."]);
