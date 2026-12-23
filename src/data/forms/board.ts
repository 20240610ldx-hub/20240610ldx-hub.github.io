/**
 * The arrivals board of the "promised years" study: the promises (promises.json, written from the
 * study's table), the sixteen trains that stand on the board, what each row says at the end of any
 * year, and the lines of the opening. The page prints the board from this at build time and the
 * script turns the flaps from it, so both always say the same.
 */
import type { Lang } from "../../i18n/ui";
import type { L } from "../research";
import raw from "./promises.json";

export type Tech = "M" | "F" | "D" | "B";
export type Outcome = "kept" | "late" | "missed" | "given" | "open";
export interface Promised {
  id: string;
  t: Tech;
  /** the train it belongs to, when its maker named several years for one arrival */
  k: string;
  who: [string, string];
  what: [string, string];
  /** P prototype, L limited or pilot, S at scale */
  sc: "P" | "L" | "S";
  said: string;
  term: [string, string];
  /** the last year the words allow */
  y: number;
  st: Outcome;
  done: string;
  note: [string, string];
  src: string;
  out: string;
}
export const PROMISES = raw as unknown as Promised[];

/** the day every promise was judged */
export const TODAY = "2026-12-22";
export const FIRST = 2004;
export const LAST = 2026;
const yr = (d: string) => Number(d.slice(0, 4));
export const lead = (p: Promised) => p.y - yr(p.said);
/** years late: when it came, or how long it has been awaited */
export const slip = (p: Promised) => (p.st === "late" ? yr(p.done) - p.y : p.st === "missed" ? LAST - p.y : 0);
/** a date as a fraction of a year */
export const when = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  return y + (Date.UTC(y, m - 1, day) - Date.UTC(y, 0, 1)) / (Date.UTC(y + 1, 0, 1) - Date.UTC(y, 0, 1));
};

export const TECHS: Record<Tech, { mark: L; name: L; arrival: L }> = {
  M: { mark: { zh: "月", en: "M" }, name: { zh: "重返月球", en: "Back to the Moon" }, arrival: { zh: "航天员登上月面", en: "a crew on the lunar surface" } },
  F: { mark: { zh: "聚", en: "F" }, name: { zh: "核聚变", en: "Fusion power" }, arrival: { zh: "输出多于输入，或者向电网供电", en: "more energy out than in, or electricity on the grid" } },
  D: { mark: { zh: "车", en: "D" }, name: { zh: "无人驾驶汽车", en: "Driverless cars" }, arrival: { zh: "载客时车里没有人负责驾驶", en: "carrying the public with no one aboard responsible for driving" } },
  B: { mark: { zh: "电", en: "B" }, name: { zh: "固态电池汽车", en: "Solid-state batteries" }, arrival: { zh: "装在顾客买得到的车里", en: "in a car that customers can buy" } },
};
export const OUTCOMES: { id: Outcome; name: L; more: L }[] = [
  { id: "kept", name: { zh: "按时", en: "On time" }, more: { zh: "在说好的年份之内做到", en: "done within the year named" } },
  { id: "late", name: { zh: "晚到", en: "Late" }, more: { zh: "后来做到了", en: "done, after the year named" } },
  { id: "missed", name: { zh: "到期未到", en: "Overdue" }, more: { zh: "年份已过，还没有做到", en: "the year has passed and it is not done" } },
  { id: "given", name: { zh: "撤回或改期", en: "Withdrawn" }, more: { zh: "承诺人取消了，或者没到期就换了年份", en: "cancelled by its maker, or re-dated before its year" } },
  { id: "open", name: { zh: "未到期", en: "Not yet due" }, more: { zh: "年份还没有过完，不算失败", en: "the year is not over; not counted as failed" } },
];

/* ---------- counts, for the text and the figures ---------- */
export const DUE = PROMISES.filter((p) => p.st !== "open");
const count = (list: Promised[], st: Outcome) => list.filter((p) => p.st === st).length;
export const tally = (list: Promised[]) => {
  const n = { due: list.length, kept: count(list, "kept"), late: count(list, "late"), missed: count(list, "missed"), given: count(list, "given") };
  return { ...n, pct: Math.round((100 * n.kept) / n.due) };
};
const mid = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b), h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
const slips = (st: Outcome) => DUE.filter((p) => p.st === st).map(slip);
export const BINS: { id: string; lo: number; hi: number; name: L }[] = [
  { id: "a", lo: 0, hi: 2, name: { zh: "2 年以内", en: "Up to 2 years" } },
  { id: "b", lo: 3, hi: 4, name: { zh: "3—4 年", en: "3–4 years" } },
  { id: "c", lo: 5, hi: 6, name: { zh: "5—6 年", en: "5–6 years" } },
  { id: "d", lo: 7, hi: 99, name: { zh: "7 年以上", en: "7 years or more" } },
];
export const inBin = (b: { lo: number; hi: number }) => DUE.filter((p) => lead(p) >= b.lo && lead(p) <= b.hi);
export const N = {
  all: PROMISES.length,
  open: PROMISES.length - DUE.length,
  ...tally(DUE),
  makers: new Set(PROMISES.map((p) => p.who[1].replace(/ \(.*/, ""))).size,
  lateMid: mid(slips("late")),
  lateMax: Math.max(...slips("late")),
  missMid: mid(slips("missed")),
  missMax: Math.max(...slips("missed")),
  near: tally(inBin(BINS[0])),
  far: tally(inBin({ lo: 3, hi: 99 })),
  vfar: tally(inBin(BINS[3])),
  y2020: tally(DUE.filter((p) => p.y === 2020)),
  by: Object.fromEntries((["M", "F", "D", "B"] as Tech[]).map((t) => [t, tally(DUE.filter((p) => p.t === t))])) as Record<Tech, ReturnType<typeof tally>>,
  scope: Object.fromEntries((["P", "L", "S"] as const).map((k) => [k, tally(DUE.filter((p) => p.sc === k))])) as Record<"P" | "L" | "S", ReturnType<typeof tally>>,
};
/** not here, whether overdue or taken back */
export const ABSENT = N.missed + N.given;

/* ---------- the trains ---------- */
export interface Train {
  key: string;
  t: Tech;
  who: L;
  to: L;
  /** left out of the opening on phones */
  minor?: boolean;
  /** left out there too when the screen is short */
  tiny?: boolean;
  /** taken off the timetable for a while, or for good after it had arrived */
  stop?: { from: string; to?: string; why: L; src: string };
}
export const TRAINS: Train[] = [
  {
    key: "nasa",
    t: "M",
    who: { zh: "NASA", en: "NASA" },
    to: { zh: "登月", en: "Moon landing" },
    stop: {
      from: "2010-02-01",
      to: "2019-03-26",
      why: { zh: "2010 年 2 月，新一届政府的预算取消了登月计划，九年里没有日期。", en: "In February 2010 a new administration’s budget cancelled the programme; for nine years there was no date." },
      src: "http://news.bbc.co.uk/2/hi/science/nature/8489097.stm",
    },
  },
  { key: "orbit", t: "M", who: { zh: "NASA", en: "NASA" }, to: { zh: "载人绕月", en: "Moon flyby" }, tiny: true },
  { key: "russia", t: "M", who: { zh: "俄罗斯", en: "Russia" }, to: { zh: "登月", en: "Moon landing" }, minor: true },
  { key: "china", t: "M", who: { zh: "中国", en: "China" }, to: { zh: "登月", en: "Moon landing" } },
  { key: "iter", t: "F", who: { zh: "ITER", en: "ITER" }, to: { zh: "第一束等离子体", en: "first plasma" } },
  { key: "nif", t: "F", who: { zh: "NIF", en: "NIF" }, to: { zh: "激光点火", en: "laser ignition" }, tiny: true },
  { key: "sparc", t: "F", who: { zh: "CFS", en: "CFS" }, to: { zh: "净能量", en: "net energy" }, minor: true },
  { key: "helion", t: "F", who: { zh: "Helion", en: "Helion" }, to: { zh: "净发电", en: "net power" } },
  { key: "waymo", t: "D", who: { zh: "Waymo", en: "Waymo" }, to: { zh: "无人车", en: "driverless rides" } },
  { key: "tesla", t: "D", who: { zh: "特斯拉", en: "Tesla" }, to: { zh: "无人车", en: "driverless cars" } },
  {
    key: "gm",
    t: "D",
    who: { zh: "通用", en: "GM Cruise" },
    to: { zh: "无人出租车", en: "robotaxis" },
    minor: true,
    stop: {
      from: "2024-12-10",
      why: { zh: "2023 年 10 月发生一起涉及行人的严重事故后停运，2024 年 12 月通用停止出资。", en: "Service stopped after a serious crash involving a pedestrian in October 2023; GM ended the funding in December 2024." },
      src: "https://www.cnbc.com/2024/12/10/gm-halts-funding-of-robotaxi-development-by-cruise.html",
    },
  },
  { key: "zoox", t: "D", who: { zh: "Zoox", en: "Zoox" }, to: { zh: "无人出租车", en: "robotaxis" }, tiny: true },
  { key: "bollore", t: "B", who: { zh: "博洛雷", en: "Bolloré" }, to: { zh: "固态聚合物电池车", en: "solid polymer" }, minor: true },
  { key: "toyota", t: "B", who: { zh: "丰田", en: "Toyota" }, to: { zh: "固态电池车", en: "solid-state car" } },
  { key: "nio", t: "B", who: { zh: "蔚来", en: "NIO" }, to: { zh: "150 度电池包", en: "150 kWh pack" }, tiny: true },
  { key: "saic", t: "B", who: { zh: "上汽", en: "SAIC" }, to: { zh: "全固态电池", en: "all-solid-state" } },
];
export const callsOf = (key: string) => PROMISES.filter((p) => p.k === key).sort((a, b) => a.said.localeCompare(b.said));

/** what the script needs of a train: when each year was named, when it came, when it was off */
export interface Run {
  calls: [said: number, due: number][];
  came: number;
  off: [from: number, to: number] | null;
}
export const RUNS: Run[] = TRAINS.map((t) => {
  const c = callsOf(t.key);
  const came = c.map((p) => p.done).filter(Boolean).sort()[0];
  return { calls: c.map((p) => [yr(p.said), p.y]), came: came ? yr(came) : 0, off: t.stop ? [yr(t.stop.from), t.stop.to ? yr(t.stop.to) - 1 : 9999] : null };
});

/* ---------- what a row says ---------- */
export type Tag = "none" | "set" | "moved" | "now" | "late" | "came" | "off";
export interface Row {
  first: string;
  due: string;
  moves: string;
  tag: Tag;
  /** years late, or the year it came */
  n: number;
}
/** a row as it stood at the end of a year (for 2026: today) */
export function rowAt(r: Run, year: number): Row {
  const c = r.calls.filter(([said]) => said <= year);
  if (!c.length) return { first: "", due: "", moves: "", tag: "none", n: 0 };
  const [said, due] = c[c.length - 1];
  const base = { first: String(c[0][1]), due: String(due), moves: c.length > 1 ? String(c.length - 1) : "" };
  if (r.off && year >= r.off[0] && year <= r.off[1]) return { ...base, tag: "off", n: 0 };
  if (r.came && year >= r.came) return { ...base, tag: "came", n: r.came };
  if (due < year) return { ...base, tag: "late", n: year - due };
  if (due === year) return { ...base, tag: "now", n: 0 };
  return { ...base, tag: c.length > 1 && said === year ? "moved" : "set", n: 0 };
}
export const tagText = (r: Row, lang: Lang) => {
  const zh = lang === "zh";
  switch (r.tag) {
    case "none":
      return "";
    case "set":
      return zh ? "计划" : "Scheduled";
    case "moved":
      return zh ? "改点" : "Retimed";
    case "now":
      return zh ? "今年到期" : "Due this year";
    case "late":
      return zh ? `晚点 ${r.n} 年` : `Late ${r.n} yr${r.n > 1 ? "s" : ""}`;
    case "came":
      return zh ? `${r.n} 年到` : `Came ${r.n}`;
    case "off":
      return zh ? "停运" : "Cancelled";
  }
};
/** the board of a year in a sentence */
export function saysAt(year: number, lang: Lang) {
  const rows = RUNS.map((r) => rowAt(r, year)).filter((r) => r.tag !== "none");
  const of = (t: Tag) => rows.filter((r) => r.tag === t).length;
  const [late, came, off, now, moved] = [of("late"), of("came"), of("off"), of("now"), of("moved")];
  if (lang === "zh") {
    const bits = [came ? `到了 ${came} 趟` : "一趟也没有到", late && `晚点 ${late} 趟`, now && `今年到期 ${now} 趟`, moved && `刚改点 ${moved} 趟`, off && `停运 ${off} 趟`].filter(Boolean);
    return `${year === LAST ? "今天" : `${year} 年底`}，牌上有 ${rows.length} 趟车：${bits.join("，")}。`;
  }
  const bits = [came ? `${came} arrived` : "none arrived", late && `${late} late`, now && `${now} due that year`, moved && `${moved} just retimed`, off && `${off} cancelled`].filter(Boolean);
  return `${year === LAST ? "Today" : `At the end of ${year}`} the board lists ${rows.length} train${rows.length > 1 ? "s" : ""}: ${bits.join(", ")}.`;
}

/* ---------- the opening ---------- */
export const STEPS: { year: number; len: number; text: L }[] = [
  {
    year: 2004,
    len: 1.1,
    text: { zh: "2004 年 1 月，美国说：到 2020 年，让航天员重返月球。牌子上有了第一趟车。", en: "January 2004. The United States says its astronauts will be back on the Moon by 2020. The board has its first train." },
  },
  {
    year: 2012,
    len: 1.4,
    text: { zh: "到 2012 年，谷歌说无人车只要五年，丰田说固态电池车不晚于 2020 年。登月那趟已经停运。", en: "By 2012 Google gives driverless cars five years, and Toyota puts solid-state batteries in cars by 2020. The Moon train has been cancelled." },
  },
  {
    year: 2017,
    len: 1.3,
    text: { zh: "2017 年，谷歌和特斯拉说的年份到了。两趟车都没有来。", en: "2017 is the year Google and Tesla had named. Neither train comes in." },
  },
  {
    year: 2020,
    len: 1.3,
    text: { zh: `一共有 ${N.y2020.due} 项承诺落在 2020 年。这一年过完，一项也没有做到。`, en: `In all, ${N.y2020.due === 8 ? "eight" : N.y2020.due} promises fall due in 2020. The year ends with none of them met.` },
  },
  {
    year: 2024,
    len: 1.4,
    text: { zh: "有的车一直在改点。ITER 说过五个年份，每次说的时候，都还差九年或十年。", en: "Some trains keep being retimed. ITER has named five years, and each time the date was nine or ten years off." },
  },
  {
    year: 2026,
    len: 1.3,
    text: { zh: `今天，${N.due} 项承诺有了结局：按时 ${N.kept} 项，晚到 ${N.late} 项，${ABSENT} 项没有来。`, en: `Today ${N.due} promises have run their course: ${N.kept} on time, ${N.late} late, ${ABSENT} not here.` },
  },
  {
    year: 2026,
    len: 1,
    text: { zh: "往下看它们晚了多少、为什么，也可以自己把钟拨回任何一年。", en: "Read on for how late and why, or set the clock back to any year yourself." },
  },
];
