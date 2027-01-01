/**
 * Words and numbers the supply study's opening and figures share. Every number is computed here from
 * data/studies/supply-chain-data.json (written by tools/supply/analyse.py), so text and pictures cannot drift apart.
 */
import D from "../studies/supply-chain-data.json";
import EIA from "../../../tools/supply/eia.json";
import { MARKS } from "./supply";

const h = D.hormuz;
const t0 = Date.parse(h.start);
const dayIndex = (s: string) => Math.round((Date.parse(s) - t0) / 864e5);
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
export const ratio = (route: keyof typeof D.readings.portwatch, q: string, col = 0) => {
  const pw = D.readings.portwatch[route] as Record<string, number[]>;
  return pw[q][col] / pw[q.replace("26", "25")][col];
};
export const eiaRatio = (route: keyof typeof EIA.oil_mbd, q: string) => {
  const s = EIA.oil_mbd[route] as number[];
  return s[EIA.quarters.indexOf(q)] / s[EIA.quarters.indexOf(q.replace("26", "25"))];
};

export const N = {
  avg2025: mean(h.total.slice(dayIndex("2025-01-01"), dayIndex("2026-01-01"))),
  march2: h.total[dayIndex("2026-03-02")],
  after: mean(h.total.slice(dayIndex("2026-03-01"))),
  end: h.end,
  /** April–July 2026 against 2025: tonnes less loaded inside the Gulf, tonnes more loaded outside */
  lostMt: (D.h1.export.in0 - D.h1.export.in1) / 1e6,
  gainedMt: (D.h1.export.out1 - D.h1.export.out0) / 1e6,
  back: D.h1.export.back,
  eiaQ3: eiaRatio("hormuz", "3Q26"),
  aisQ3: ratio("hormuz", "3Q26"),
};

const pct = (x: number) => Math.round(x * 100);
const day = (s: string, zh: boolean) => {
  const d = new Date(s);
  return zh ? `${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日` : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
};

export const OPEN = {
  marks: MARKS,
  choices: [
    { id: "crude", zh: "原油", en: "Crude oil" },
    { id: "lng", zh: "液化天然气", en: "LNG" },
    { id: "urea", zh: "尿素", en: "Urea" },
    { id: "sulphur", zh: "硫磺", en: "Sulphur" },
    { id: "methanol", zh: "甲醇", en: "Methanol" },
    { id: "raregas", zh: "氦等稀有气体", en: "Helium and rare gases" },
  ],
  /** each line begins with its place or date, set apart by a line break */
  lines: (zh: boolean) =>
    zh
      ? [
          "拉斯坦努拉 · 沙特东海岸\n一艘超级油轮靠上泊位。装满一船，大约两百万桶原油。",
          "波斯湾 · 2025 年\n原油、天然气、化肥和铝，从这样的码头装船。海上只有一条路出去。",
          `霍尔木兹海峡\n那条路就是它，最窄处约 40 公里。2025 年，平均每天 ${Math.round(N.avg2025)} 艘船从这里穿过。`,
          `2026 年 2 月 28 日\n开战。${day("2026-03-02", true)}，定位系统上只剩 ${N.march2} 艘船。`,
          "另一扇门\n沙特把原油改经东西管道送到红海边的延布，阿联酋从富查伊拉出海。",
          `4 至 7 月\n多数货没有别的门。海湾里的港口少装了 ${(N.lostMt / 100).toFixed(1)} 亿吨，海峡外的港口只多装了 ${(N.gainedMt / 100).toFixed(1)} 亿吨。`,
          `看不见的船\nEIA 估计第三季度过峡的石油是上年同期的 ${pct(N.eiaQ3)}%，定位信号记录到的过峡船只（全部船型）只有 ${pct(N.aisQ3)}%。`,
          "进口国的账本\n那么，进口国最后少收了什么？",
        ]
      : [
          "Ras Tanura · Saudi Arabia’s east coast\nA very large crude carrier comes alongside. A full load is about two million barrels.",
          "The Persian Gulf · 2025\nCrude, gas, fertiliser and aluminium load at berths like this. By sea there is one way out.",
          `The Strait of Hormuz\nThis is that way out, about 40 kilometres across at its narrowest. In 2025 an average of ${Math.round(N.avg2025)} ships a day passed through.`,
          `28 February 2026\nWar. On ${day("2026-03-02", false)} ship receivers saw ${N.march2}.`,
          "Other doors\nSaudi Arabia sent crude down its East–West line to Yanbu on the Red Sea; the Emirates loaded at Fujairah.",
          `April to July\nMost cargoes had no other door. Gulf ports loaded ${Math.round(N.lostMt)} million tonnes less; ports outside the strait loaded ${Math.round(N.gainedMt)} million more.`,
          `The ships you cannot see\nEIA puts third-quarter oil through the strait at ${pct(N.eiaQ3)}% of a year earlier; ships of all types that signalled were ${pct(N.aisQ3)}%.`,
          "The importers’ books\nSo what did the importing countries finally go without?",
        ],
  notes: (zh: boolean) =>
    zh
      ? [
          "码头、油轮与厂区是按常见形制建的模型，放在公开高程数据与卫星影像给出的真实海岸上，不是对某一泊位的测绘。",
          "同上。",
          "近处的船队是示意模型；地图上的船按当天实际过峡数画，航道走向示意。IMF PortWatch，按船舶定位信号。",
          "时间轴上的标记见正文第一节。",
          "金线是沙特东西管道、阿布扎比原油管道和伊拉克至土耳其管道，走向示意。",
          "虚柱：2025 年 4 至 7 月装船量；实柱：2026 年同期。IMF PortWatch 按船舶信号估算，关应答器的船会漏掉，富查伊拉很可能少算。",
          "暗船按 EIA 石油通量的比例补画，位置示意，不代表任何一艘船。",
          "答案要看各国海关的进口记录，报告从这里开始。",
        ]
      : [
          "The berth, ship and works are models of the usual kind set on the coast as public elevation data and satellite imagery have it, not a survey of one berth.",
          "As above.",
          "The line of tankers close by is illustrative; ships on the map are drawn at each day’s transit count, on schematic lanes. IMF PortWatch, from ship signals.",
          "The marks on the timeline are explained in the first section.",
          "Gold lines: the Saudi East–West line, Abu Dhabi’s crude line and the Iraq–Türkiye line, schematic.",
          "Glass column: loaded April–July 2025; solid: the same months of 2026. IMF PortWatch estimates from ship signals miss ships that switch off; Fujairah is likely undercounted.",
          "Dark ships are added in proportion to EIA’s oil flow; their places are illustrative and stand for no particular ship.",
          "The answer is in the importers’ customs records; the report starts there.",
        ],
};
