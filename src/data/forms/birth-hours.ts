/** Shared names, numbers and small helpers for the hour-of-birth study (components/birth, scripts/birth).
 *  Every number comes from studies/birth-hours-data.json, which tools/birth/export.py writes. */
import type { Lang } from "../../i18n/ui";
import D from "../studies/birth-hours-data.json";

export { D };
export type Country = "jp" | "us" | "br" | "mx";
export const COUNTRIES: Country[] = ["jp", "us", "br", "mx"];
export type Pair = Record<Lang, string>;
const p = (zh: string, en: string): Pair => ({ zh, en });

export const NAME: Record<Country, Pair> = { jp: p("日本", "Japan"), us: p("美国", "United States"), br: p("巴西", "Brazil"), mx: p("墨西哥", "Mexico") };
export const SHORT: Record<Country, Pair> = { jp: p("日本", "Japan"), us: p("美国", "US"), br: p("巴西", "Brazil"), mx: p("墨西哥", "Mexico") };
export const YEAR: Record<Country, number> = D.latest;
/** caesarean share of births: registries for three countries; Japan's vital statistics lack it, so
 *  it is the September 2023 survey of hospitals and clinics */
export const CS: Record<Country, number> = {
  jp: (D.jpSurvey.hospital.cs + D.jpSurvey.clinic.cs) / (D.jpSurvey.hospital.births + D.jpSurvey.clinic.births),
  us: D.countries.us.cesarean,
  br: D.countries.br.cesarean,
  mx: D.countries.mx.cesarean,
};

export const DAYS: Record<Lang, string[]> = { zh: ["周一", "周二", "周三", "周四", "周五", "周六", "周日"], en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] };
export const hourName = (h: number, lang: Lang) => (lang === "zh" ? `${h} 时` : `${String(h).padStart(2, "0")}:00`);

/** an institution inside a country, as the group keys of the data name it */
export const GROUP: Record<string, Pair> = {
  "place:hospital": p("医院", "Hospital"),
  "place:clinic": p("诊所", "Clinic"),
  "place:birth_centre": p("助产所／分娩中心", "Birth centre"),
  "place:home": p("自宅", "Home"),
  "place:home_planned": p("计划在家", "Planned home"),
  "pay:medicaid": p("医疗补助（Medicaid）", "Medicaid"),
  "pay:private": p("私人保险", "Private insurance"),
  "pay:self": p("自费", "Self-pay"),
  "attend:doctor": p("医生接生", "Doctor"),
  "attend:cnm": p("认证护士助产士接生", "Certified nurse-midwife"),
  "attend:midwife": p("其他助产士接生", "Other midwife"),
  "sector:public": p("公立医院", "Public"),
  "sector:nonprofit": p("非营利医院", "Non-profit"),
  "sector:forprofit": p("营利医院", "For-profit"),
  "sector:ssa": p("卫生部医院", "Health ministry"),
  "sector:imss": p("社会保险（IMSS）", "Social security (IMSS)"),
  "sector:issste": p("公务员保险（ISSSTE）", "Civil servants (ISSSTE)"),
  "sector:public_other": p("其他公立", "Other public"),
  "sector:private": p("私立医院", "Private"),
  "sector_first:public": p("公立医院", "Public"),
  "sector_first:nonprofit": p("非营利医院", "Non-profit"),
  "sector_first:forprofit": p("营利医院", "For-profit"),
  "sector_first:ssa": p("卫生部医院", "Health ministry"),
  "sector_first:imss": p("社会保险（IMSS）", "Social security (IMSS)"),
  "sector_first:issste": p("公务员保险（ISSSTE）", "Civil servants (ISSSTE)"),
  "sector_first:public_other": p("其他公立", "Other public"),
  "sector_first:private": p("私立医院", "Private"),
  "pay_first:medicaid": p("医疗补助（Medicaid）", "Medicaid"),
  "pay_first:private": p("私人保险", "Private insurance"),
  "pay_first:self": p("自费", "Self-pay"),
};

/** how far a week's cell stands from the natural clock's, as one of nine steps: 0 far fewer … 4 about as many … 8 far more */
export const STEPS = [-0.8, -0.5, -0.25, -0.1, 0.1, 0.25, 0.5, 0.8];
export function step(observed: number, natural: number) {
  const x = Math.log2(Math.max(observed, 1e-9) / Math.max(natural, 1e-9));
  let i = 0;
  while (i < STEPS.length && x > STEPS[i]) i++;
  return i;
}
/** "82% more than at nature's hours" */
export const against = (observed: number, natural: number, lang: Lang) => {
  const r = observed / natural - 1;
  const n = Math.round(Math.abs(r) * 100);
  if (n < 3) return lang === "zh" ? "和自然钟点差不多" : "about as at nature’s hours";
  return lang === "zh" ? `比自然钟点${r > 0 ? "多" : "少"} ${n}%` : `${n}% ${r > 0 ? "above" : "below"} nature’s hours`;
};

export const pct = (x: number, digits = 0) => `${(x * 100).toFixed(digits)}%`;
export const num = (n: number, lang: Lang) => n.toLocaleString(lang === "zh" ? "zh-CN" : "en-US");
/** hours 0..23 of a week: the whole week folded into one day */
export const foldHours = (week: number[]) => Array.from({ length: 24 }, (_, h) => Array.from({ length: 7 }, (_, d) => week[d * 24 + h]).reduce((a, b) => a + b, 0));
export const foldDays = (week: number[]) => Array.from({ length: 7 }, (_, d) => week.slice(d * 24, d * 24 + 24).reduce((a, b) => a + b, 0));
export const unit = (v: number[]) => {
  const t = v.reduce((a, b) => a + b, 0);
  return v.map((x) => x / t);
};
export const tvOf = (p: number[], q: number[]) => {
  const a = unit(p), b = unit(q);
  return 0.5 * a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0);
};
