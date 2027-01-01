/** What each figure of the hour-of-birth report is given, cut from the study's data (server side only: the browser
 *  gets just the piece of the one figure, as JSON inside it). */
import type { Lang } from "../../i18n/ui";
import { D, COUNTRIES, CS, GROUP, NAME, SHORT, foldHours, hourName, type Country } from "./birth-hours";
import type { BoundData, Clock, CsGroup, Day, Fac, GapRow, Gest, GuessData, Land, Lane, Panel, Point, Series, SixSet, Target, Xmas, Year } from "../../scripts/birth/draw";

const unit = (a: number[]) => {
  const t = a.reduce((s, x) => s + x, 0);
  return a.map((x) => x / t);
};
type Weeks = keyof typeof D.weeks;
const W = (k: string) => D.weeks[k as Weeks];
const moved = (x: number, zh: boolean) => (zh ? `换钟点 ${Math.round(x * 100)}%` : `moved ${Math.round(x * 100)}%`);
const natWeek = (c: Country) => D.countries[c].natural;
const groupsOf = (c: Country) => D.groups.filter((g) => g.c === c);
const gname = (c: Country, k: string, lang: Lang) => `${SHORT[c][lang]}${lang === "zh" ? "·" : " · "}${GROUP[k][lang]}`;

export function guessData(): GuessData {
  return { natural: unit(foldHours(D.countries.jp.natural)), actual: unit(foldHours(D.countries.jp.week)) };
}

export function weekPanels(lang: Lang): Panel[] {
  const zh = lang === "zh";
  const rows: [string, Country, string][] = [
    ["jp.hospital", "jp", zh ? "日本·医院" : "Japan · hospitals"], ["jp.clinic", "jp", zh ? "日本·诊所" : "Japan · clinics"],
    ["us.all", "us", zh ? "美国·全部" : "United States · all"], ["br.public", "br", zh ? "巴西·公立" : "Brazil · public"],
    ["br.forprofit", "br", zh ? "巴西·营利" : "Brazil · for-profit"], ["mx.ssa", "mx", zh ? "墨西哥·卫生部医院" : "Mexico · health ministry"],
    ["mx.private", "mx", zh ? "墨西哥·私立" : "Mexico · private"], ["mx.ssa.planned", "mx", zh ? "墨西哥·卫生部医院的计划剖宫产" : "Mexico · ministry hospitals’ planned caesareans"],
  ];
  return rows.map(([k, c, title]) => ({ title, note: moved(W(k).tv, zh), week: W(k).week, natural: natWeek(c) }));
}

export function paradoxPoints(lang: Lang): Point[] {
  const pts: Point[] = COUNTRIES.map((c) => ({ c, name: NAME[c][lang], cs: CS[c], tv: D.countries[c].tv, ci: D.countries[c].ci, country: true }));
  for (const c of COUNTRIES)
    for (const g of groupsOf(c)) {
      if (!/^(place:(hospital|clinic)|pay:|sector:)/.test(g.k) || !(g.k in GROUP)) continue;
      if (c === "us" && !g.k.startsWith("pay:")) continue;
      const survey = c === "jp" ? D.jpSurvey[g.k.slice(6) as "hospital" | "clinic"] : null;
      const cs = survey ? survey.cs / survey.births : (g as { cesarean?: number }).cesarean;
      if (cs === undefined) continue;
      const name = c === "jp" ? (lang === "zh" ? `日本·${g.k === "place:clinic" ? "诊所" : "医院"}` : `Japan · ${g.k === "place:clinic" ? "clinics" : "hospitals"}`) : gname(c, g.k, lang).replace(lang === "zh" ? "医院" : " hospital", "").replace(/（[^）]*）| \([^)]*\)/, "");
      // mid-label the group name is not capitalised, which the tags in paradoxSVG rely on
      pts.push({ c, name: name.replace(/ · [A-Z]/, (m) => m.toLowerCase()), cs, tv: g.tv });
    }
  return pts;
}

export function rulerData(lang: Lang) {
  const zh = lang === "zh";
  const R = D.rulers as unknown as Record<string, Record<string, number>>;
  const M: [string, string, string, "pct" | "h"][] = [
    ["tv_own", zh ? "挪动比例，对照本国的自然钟点" : "Share moved, against each country’s own nature", zh ? "正文用的量法" : "The measure used in the text", "pct"],
    ["tv_pooled", zh ? "对照四国合并的自然钟点" : "Against nature pooled across the four", zh ? "四国用同一把尺子" : "One yardstick for all", "pct"],
    ["tv_us", zh ? "对照美国的自然钟点" : "Against nature as measured in the US", zh ? "换成样本最大的一把" : "The yardstick with the largest sample", "pct"],
    ["tv_flat", zh ? "对照完全均匀的一周" : "Against a perfectly even week", zh ? "不用任何自然钟点" : "No natural clock at all", "pct"],
    ["weekend_gap", zh ? "周末缺口" : "Weekend shortfall", zh ? "周末日均比工作日少多少" : "How far a weekend day falls short of a weekday", "pct"],
    ["work_8_18", zh ? "工作日 8—18 时的超额" : "Excess in weekdays, 8 to 18", zh ? "比均匀分布多出多少个百分点" : "Points above an even spread", "pct"],
    ["work_9_17", zh ? "工作日 9—17 时的超额" : "Excess in weekdays, 9 to 17", zh ? "换一个时段" : "A narrower window", "pct"],
    ["work_7_19", zh ? "工作日 7—19 时的超额" : "Excess in weekdays, 7 to 19", zh ? "再换一个时段" : "A wider window", "pct"],
    ["holiday_gap", zh ? "节日缺口" : "Holiday shortfall", zh ? "节日比平时少多少；美国公开文件没有日期" : "How far holidays fall short; the US file has no dates", "pct"],
    ["emd_hours", zh ? "搬运距离" : "Carrying distance", zh ? "平均每个孩子至少要沿时间挪几个小时" : "Least mean hours each birth must be carried", "h"],
  ];
  return M.map(([key, name, desc, unit]) => ({ key, name, desc, unit, v: COUNTRIES.map((c) => (R[key][c] === undefined ? null : R[key][c])) }));
}

export function boundData(): BoundData {
  const g = D.bounds;
  return { natural: g.natural.weekend, groups: { all: g.all, hospital: g.hospital, clinic: g.clinic } };
}

export function modeTabs(lang: Lang) {
  const zh = lang === "zh", M = D.modes as Record<string, { hours: number[]; tv: number; weekend: number }>;
  const note = (m: { tv: number; weekend: number }) => (zh ? `换钟点 ${Math.round(m.tv * 100)}% · 周末 ${Math.round(m.weekend * 100)}%` : `moved ${Math.round(m.tv * 100)}% · weekend ${Math.round(m.weekend * 100)}%`);
  const clock = (k: string, title: string): Clock => ({ title, hours: M[k].hours, note: note(M[k]) });
  const jp = (k: string, title: string): Clock => ({ title, hours: unit(foldHours(W(k).week)), note: note(W(k)) });
  return [
    { key: "us", name: NAME.us[lang], natural: D.countries.us.nat.hours, clocks: [clock("us.spontaneous", zh ? "自然发动的顺产" : "Spontaneous vaginal"), clock("us.induced", zh ? "引产后顺产" : "Induced vaginal"), clock("us.trial", zh ? "试产后剖宫产" : "Caesarean after labour"), clock("us.scheduled", zh ? "未试产剖宫产" : "Caesarean without labour")] },
    { key: "br", name: NAME.br[lang], natural: D.countries.br.nat.hours, clocks: [clock("br.public.V", zh ? "公立·顺产" : "Public · vaginal"), clock("br.public.C", zh ? "公立·剖宫产" : "Public · caesarean"), clock("br.forprofit.V", zh ? "营利·顺产" : "For-profit · vaginal"), clock("br.forprofit.C", zh ? "营利·剖宫产" : "For-profit · caesarean")] },
    { key: "mx", name: NAME.mx[lang], natural: D.countries.mx.nat.hours, clocks: [clock("mx.vaginal", zh ? "卫生部医院·顺产" : "Ministry · vaginal"), clock("mx.urgent", zh ? "急诊剖宫产" : "Urgent caesarean"), clock("mx.ssa.planned", zh ? "卫生部医院·计划剖宫产" : "Ministry · planned caesarean"), clock("mx.private.planned", zh ? "私立·计划剖宫产" : "Private · planned caesarean")] },
    { key: "jp", name: NAME.jp[lang], natural: D.countries.jp.nat.hours, clocks: [jp("jp.hospital", zh ? "医院" : "Hospitals"), jp("jp.clinic", zh ? "诊所" : "Clinics")] },
  ];
}

export function laneData(lang: Lang) {
  const zh = lang === "zh";
  const lane = (c: Country, keys: string[], lows: (k: string) => string | null): Lane => ({
    c,
    name: NAME[c][lang],
    total: D.countries[c].tv,
    rows: keys.map((k) => {
      const all = groupsOf(c).find((g) => g.k === k)!, lk = lows(k), low = lk ? groupsOf(c).find((g) => g.k === lk) : undefined;
      return { name: GROUP[k][lang].replace(/（[^）]*）| \([^)]*\)/, ""), all: all.tv, low: low?.tv };
    }),
  });
  const lanes = [
    lane("jp", ["place:hospital", "place:clinic"], () => null),
    lane("us", ["pay:medicaid", "pay:private", "pay:self"], (k) => k.replace("pay:", "pay_first:")),
    lane("br", ["sector:public", "sector:nonprofit", "sector:forprofit"], (k) => k.replace("sector:", "sector_first:")),
    lane("mx", ["sector:ssa", "sector:imss", "sector:public_other", "sector:issste", "sector:private"], (k) => k.replace("sector:", "sector_first:")),
  ];
  const spread = (v: number[]) => Math.max(...v) - Math.min(...v);
  return {
    lanes,
    between: spread(COUNTRIES.map((c) => D.countries[c].tv)),
    within: lanes.map((l) => ({ name: l.name, gap: spread(l.rows.map((r) => r.all)) })),
    note: zh ? "日本的表里没有胎次和胎位，低风险组没有" : "Japan’s table lacks parity and presentation, so it has no low-risk group",
  };
}

export function facData(lang: Lang): Record<"br" | "mx", Fac> {
  const one = (c: "br" | "mx"): Fac => {
    const f = D.facilities[c];
    // hundreds of births and parts in a thousand, to keep the page light
    const rows = f.rows.map(([s, n, cs, work, wk]) => [s, Math.round(n / 100), Math.round(cs * 1000), Math.round(work * 1000), Math.round(wk * 1000)]);
    return { order: f.order, names: f.order.map((k) => GROUP[`sector:${k}`][lang].replace(/（[^）]*）| \([^)]*\)/, "")), rows, rho: f.summary.all.rho };
  };
  return { br: one("br"), mx: one("mx") };
}

export function shiftSeries(lang: Lang): Series[] {
  const zh = lang === "zh", S = D.shifts as Record<string, { q: number[] }>;
  const list: [string, string, boolean?][] = [
    ["mx.ssa", zh ? "墨西哥·卫生部医院计划剖宫产" : "Mexico · ministry planned caesareans"],
    ["mx.imss", zh ? "墨西哥·社保医院计划剖宫产" : "Mexico · IMSS planned caesareans"],
    ["mx.private", zh ? "墨西哥·私立计划剖宫产" : "Mexico · private planned caesareans"],
    ["br.public", zh ? "巴西·公立剖宫产" : "Brazil · public caesareans"],
    ["br.forprofit", zh ? "巴西·营利剖宫产" : "Brazil · for-profit caesareans"],
    ["us.scheduled", zh ? "美国·未试产剖宫产" : "US · caesareans without labour"],
    ["mx.ssa.vaginal", zh ? "对照：墨西哥卫生部医院顺产" : "For comparison: ministry vaginal births", true],
  ];
  return list.map(([k, name, ref]) => ({ name, q: S[k].q, ref }));
}

export function fitTargets(lang: Lang): (Target & { key: string })[] {
  const zh = lang === "zh";
  const rows: [string, Country, string][] = [
    ["jp.hospital", "jp", zh ? "日本·医院" : "Japan · hospitals"], ["jp.clinic", "jp", zh ? "日本·诊所" : "Japan · clinics"],
    ["us.all", "us", zh ? "美国·全部" : "United States"], ["br.forprofit", "br", zh ? "巴西·营利医院" : "Brazil · for-profit"],
    ["br.public", "br", zh ? "巴西·公立医院" : "Brazil · public"], ["mx.private", "mx", zh ? "墨西哥·私立" : "Mexico · private"],
  ];
  return rows.map(([key, c, name]) => ({ key, name, week: W(key).week, natural: natWeek(c), s: W(key).s, from: W(key).from, to: W(key).to, r2: W(key).r2 }));
}

const HOLIDAY_EN: Record<string, string> = {
  元旦: "New Year’s Day", 劳动节: "Labour Day", 独立日: "Independence Day", 圣母节: "Our Lady of Aparecida", 亡灵节: "All Souls’ Day", 共和国日: "Republic Day",
  圣诞节: "Christmas", 耶稣受难日: "Good Friday", 宪法日: "Constitution Day", 华雷斯诞辰: "Juárez’s birthday", 革命日: "Revolution Day", Tiradentes: "Tiradentes",
  元日: "New Year’s Day", 成人の日: "Coming of Age Day", 建国記念の日: "National Foundation Day", 天皇誕生日: "Emperor’s Birthday", 春分の日: "Spring equinox",
  昭和の日: "Showa Day", 憲法記念日: "Constitution Day", みどりの日: "Greenery Day", こどもの日: "Children’s Day", 海の日: "Marine Day", 山の日: "Mountain Day",
  敬老の日: "Respect for the Aged Day", 秋分の日: "Autumn equinox", スポーツの日: "Sports Day", 文化の日: "Culture Day", 勤労感謝の日: "Labour Thanksgiving", 休日: "Substitute holiday",
};
const HOLIDAY_ZH: Record<string, string> = { Tiradentes: "拔牙者纪念日", 成人の日: "成人日", 建国記念の日: "建国纪念日", 春分の日: "春分日", 昭和の日: "昭和日", 憲法記念日: "宪法纪念日", みどりの日: "绿色日", こどもの日: "儿童节", 海の日: "海之日", 山の日: "山之日", 敬老の日: "敬老日", 秋分の日: "秋分日", スポーツの日: "体育日", 文化の日: "文化日", 勤労感謝の日: "勤劳感谢日", 休日: "补假", 天皇誕生日: "天皇生日", 元日: "元旦" };
export function yearData(lang: Lang): (Year & { key: string; gap: number; births: number })[] {
  const zh = lang === "zh";
  const rows: [string, number, string][] = [
    ["jp:2024:hospital", 2024, zh ? "日本·医院 2024" : "Japan · hospitals, 2024"], ["jp:2024:clinic", 2024, zh ? "日本·诊所 2024" : "Japan · clinics, 2024"],
    ["br:2023:public", 2023, zh ? "巴西·公立 2023" : "Brazil · public, 2023"], ["br:2023:forprofit", 2023, zh ? "巴西·营利 2023" : "Brazil · for-profit, 2023"],
    ["mx:2023:ssa", 2023, zh ? "墨西哥·卫生部医院 2023" : "Mexico · ministry hospitals, 2023"], ["mx:2023:private", 2023, zh ? "墨西哥·私立 2023" : "Mexico · private, 2023"],
  ];
  type H = { official: number; each: { date: string; name: string }[] };
  return rows.map(([key, year, name]) => {
    const h = (D.holidays as Record<string, H>)[key];
    const days = (D.daily as Record<string, number[]>)[key];
    return { key, name, year, days, gap: h.official, births: days.reduce((a, b) => a + b, 0), holidays: Object.fromEntries(h.each.map((e) => [e.date, zh ? (HOLIDAY_ZH[e.name] ?? e.name) : (HOLIDAY_EN[e.name] ?? e.name)])) };
  });
}

export function gestData(lang: Lang): Gest[] {
  const zh = lang === "zh";
  const rows: [keyof typeof D.gest, string][] = [
    ["us.all", zh ? "美国·全部" : "United States"], ["br.public", zh ? "巴西·公立" : "Brazil · public"], ["br.forprofit", zh ? "巴西·营利" : "Brazil · for-profit"],
    ["mx.ssa", zh ? "墨西哥·卫生部医院" : "Mexico · ministry"], ["mx.imss", zh ? "墨西哥·社保医院" : "Mexico · IMSS"], ["mx.private", zh ? "墨西哥·私立" : "Mexico · private"],
  ];
  const keys = ["lt34", "34-36", "37", "38", "39", "40", "41", "42"] as const;
  return rows.map(([k, name]) => ({ name, share: keys.map((w) => (D.gest[k] as unknown as Record<string, number>)[w] ?? 0) }));
}

export function christmasData(lang: Lang): Xmas[] {
  const zh = lang === "zh";
  const names = { "br.forprofit": zh ? "巴西·营利医院" : "Brazil · for-profit", "br.public": zh ? "巴西·公立医院" : "Brazil · public", "mx.private": zh ? "墨西哥·私立" : "Mexico · private", "mx.ssa": zh ? "墨西哥·卫生部医院" : "Mexico · ministry hospitals" };
  const C = D.christmas as unknown as Record<string, Omit<Xmas, "name">>;
  return (Object.keys(names) as (keyof typeof names)[]).map((k) => ({ name: names[k], days: C[k].days, usual: C[k].usual, alt: C[k].alt }));
}

export function gapData(): GapRow[] {
  return D.jpYears.filter((r) => r.place !== "all").map((r) => ({ y: r.y, place: r.place as "hospital" | "clinic", observed: r.observed, bound: r.bound, boundEven: r.boundEven, epidural: r.epidural }));
}

export function csData(lang: Lang): CsGroup[] {
  const zh = lang === "zh";
  const names = { "us.hospital": zh ? "美国·医院" : "US · hospitals", "br.public": zh ? "巴西·公立" : "Brazil · public", "br.forprofit": zh ? "巴西·营利" : "Brazil · for-profit", "mx.ssa": zh ? "墨西哥·卫生部医院" : "Mexico · ministry", "mx.private": zh ? "墨西哥·私立" : "Mexico · private" };
  const C = D.csCells as Record<string, { n: number[]; cs: number[] }>;
  return (Object.keys(names) as (keyof typeof names)[]).map((k) => ({ key: k, name: names[k], n: C[k].n, cs: C[k].cs }));
}

export function ruleData(lang: Lang) {
  const zh = lang === "zh";
  const years = D.usTrend.map((r) => r.y);
  const share = (r: { weeks: Record<string, number> }, ...w: string[]) => w.reduce((s, k) => s + (r.weeks[k] ?? 0), 0);
  type Row = (typeof D.usTrend)[number];
  const us = [
    { key: "induced", name: zh ? "引产率" : "Induction", unit: "", range: [0, 0.4], lines: [{ name: zh ? "引产率" : "Induced", cls: "c-us", v: D.usTrend.map((r: Row) => r.induced!) }] },
    { key: "wk", name: zh ? "周末比" : "Weekend ratio", range: [0.4, 0.8], lines: [{ name: zh ? "引产后顺产" : "Induced vaginal", cls: "c-us", v: D.usTrend.map((r: Row) => r.inducedVaginal.weekend) }, { name: zh ? "全部出生" : "All births", cls: "c-jp", v: D.usTrend.map((r: Row) => r.weekend) }] },
    { key: "early", name: zh ? "37—38 周占比" : "Born at 37–38 weeks", range: [0.2, 0.32], lines: [{ name: zh ? "37—38 周" : "Weeks 37–38", cls: "c-us", v: D.usTrend.map((r: Row) => share(r as unknown as { weeks: Record<string, number> }, "37", "38")) }] },
  ];
  const sectors = [["public", zh ? "公立" : "Public", "c-jp"], ["nonprofit", zh ? "非营利" : "Non-profit", "c-mx"], ["forprofit", zh ? "营利" : "For-profit", "c-br"]] as const;
  const br = [
    { key: "cs", name: zh ? "剖宫产率" : "Caesarean share", range: [0.3, 0.9], lines: sectors.map(([k, n, cls]) => ({ name: n, cls, v: D.brTrend[k].map((r) => r.cesarean!) })) },
    { key: "wk", name: zh ? "周末比" : "Weekend ratio", range: [0.5, 0.9], lines: sectors.map(([k, n, cls]) => ({ name: n, cls, v: D.brTrend[k].map((r) => r.weekend) })) },
    { key: "w38", name: zh ? "38 周占比" : "Born at 38 weeks", range: [0.12, 0.32], lines: sectors.map(([k, n, cls]) => ({ name: n, cls, v: D.brTrend[k].map((r) => (r.weeks as Record<string, number>)["38"]) })) },
    { key: "low", name: zh ? "低风险初产的 37—38 周占比" : "Low-risk first births at 37–38 weeks", range: [0.24, 0.48], lines: sectors.map(([k, n, cls]) => ({ name: n, cls, v: D.brTrend[k].map((r) => (D.brFirst[k] as number[][]).find((f) => f[0] === r.y)?.[1] ?? null) })) },
  ];
  return {
    us: { name: NAME.us[lang], years, metrics: us, events: [{ at: 2018.6, name: zh ? "ARRIVE 试验发表" : "ARRIVE published" }] },
    br: { name: NAME.br[lang], years: D.brTrend.public.map((r) => r.y), metrics: br, events: [{ at: 2015, name: zh ? "监管局第 368 号决议" : "ANS rule 368" }, { at: 2016.4, name: zh ? "按需剖宫产须满 39 周" : "39 weeks on request" }] },
  };
}

export function switchData(lang: Lang) {
  const zh = lang === "zh", C = D.components as Record<string, number[]>;
  const list = (c: Country, parts: [string, string][]) => ({ key: c, name: NAME[c][lang], natural: natWeek(c), parts: parts.map(([k, name]) => ({ key: k, name, counts: C[k] })) });
  return [
    list("us", [["us:spontaneous", zh ? "自然发动的顺产" : "Spontaneous vaginal"], ["us:induced", zh ? "引产后顺产" : "Induced vaginal"], ["us:cs_trial", zh ? "试产后剖宫产" : "Caesarean after labour"], ["us:cs_scheduled", zh ? "未试产剖宫产" : "Caesarean without labour"], ["us:other", zh ? "院外与未填" : "Outside hospital or unstated"]]),
    list("br", [["br:public_V", zh ? "公立顺产" : "Public vaginal"], ["br:public_C", zh ? "公立剖宫产" : "Public caesarean"], ["br:nonprofit_V", zh ? "非营利顺产" : "Non-profit vaginal"], ["br:nonprofit_C", zh ? "非营利剖宫产" : "Non-profit caesarean"], ["br:forprofit_V", zh ? "营利顺产" : "For-profit vaginal"], ["br:forprofit_C", zh ? "营利剖宫产" : "For-profit caesarean"], ["br:other", zh ? "其他" : "Other"]]),
    list("mx", [["mx:vaginal", zh ? "顺产与器械助产" : "Vaginal"], ["mx:cs_planned", zh ? "计划剖宫产" : "Planned caesarean"], ["mx:cs_urgent", zh ? "急诊剖宫产" : "Urgent caesarean"], ["mx:cs_unknown", zh ? "类型未填的剖宫产" : "Caesarean, type unstated"], ["mx:other", zh ? "院外与未填" : "Outside or unstated"]]),
    list("jp", [["jp:hospital", zh ? "医院出生" : "Hospital births"], ["jp:clinic", zh ? "诊所出生" : "Clinic births"], ["jp:other", zh ? "助产所、在家和其他" : "Birth centres, home, other"]]),
  ];
}

export function samplerData(lang: Lang) {
  return COUNTRIES.map((c) => ({ key: c, name: NAME[c][lang], week: D.countries[c].week, natural: D.countries[c].natural, tv: D.countries[c].tv, weekend: D.countries[c].weekend, n: D.countries[c].n }));
}

export { hourName };

export function landData(lang: Lang): Land[] {
  return COUNTRIES.map((c) => ({ c, name: NAME[c][lang], week: D.countries[c].week, natural: D.countries[c].natural }));
}

/** the three groups of days each of the two "can the day be chosen" figures can show */
export const CHOSEN = ["medical.day", "medical.night", "natural.all"] as const;
export type Chosen = (typeof CHOSEN)[number];
export function sixData(): Record<Chosen, SixSet> {
  const s = D.chosen.sixDays as unknown as Record<string, SixSet>;
  return Object.fromEntries(CHOSEN.map((k) => [k, { ratio: s[k].ratio, ci: s[k].ci, days: s[k].days, diff: s[k].diff, diffCi: s[k].diffCi }])) as Record<Chosen, SixSet>;
}
export function cutoffData(): Record<Chosen, Day[]> {
  const s = D.chosen.cutoffProfile as unknown as Record<string, Day[]>;
  return Object.fromEntries(CHOSEN.map((k) => [k, s[k]])) as Record<Chosen, Day[]>;
}

/** figures whose numbers the browser fetches instead of carrying in the page (pages/data/research/birth-hours-figures) */
export const FETCHED: Record<string, (lang: Lang) => unknown> = {
  weeks: weekPanels, modes: modeTabs, facilities: facData, shifts: shiftSeries, fit: fitTargets,
  holidays: yearData, switches: switchData, sampler: samplerData, christmas: christmasData, cshour: csData,
};
