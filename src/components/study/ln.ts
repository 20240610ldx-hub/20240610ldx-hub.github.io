/**
 * The data the Liaoning figures share: the published pictures' values, rounded to what is drawn
 * (data/analysis/liaoning-figures.json), the province's yearly path (tools/data/liaoning.json) and
 * the city table. Cities and the province only; nothing below county level.
 */
import type { Lang } from "../../i18n/ui";
import fig from "../../data/analysis/liaoning-figures.json";
import tools from "../../../tools/data/liaoning.json";

export type CityRow = { name: string; path: number[]; low: number[]; base: number[]; high: number[]; zero: number[]; p5: number[]; p10: number[]; p90: number[]; p95: number[]; enrol: number[] };
export const LF = fig as unknown as {
  cities: CityRow[];
  external: Record<"total" | "primary" | "junior", { chen: Band; zhang: Band; ours: { path: number[]; low: number[]; base: number[]; high: number[] } }> & {
    enrol: Record<"primary" | "junior", number[]>;
    worldpop: Record<string, Record<string, number>>;
    s04: Record<string, Record<string, number>>;
    obs: number[];
  };
  enrolment: Record<"primary" | "junior", [string, number, number, number, number][]>;
};
type Band = { mid: number[]; lo: number[]; hi: number[] };
export const PATH = tools.path as unknown as Record<string, Record<string, [number, number]>>;
const EN: Record<string, string> = {
  沈阳市: "Shenyang", 大连市: "Dalian", 鞍山市: "Anshan", 抚顺市: "Fushun", 本溪市: "Benxi", 丹东市: "Dandong", 锦州市: "Jinzhou",
  营口市: "Yingkou", 阜新市: "Fuxin", 辽阳市: "Liaoyang", 盘锦市: "Panjin", 铁岭市: "Tieling", 朝阳市: "Chaoyang", 葫芦岛市: "Huludao",
};
export const city = (name: string, lang: Lang) => (lang === "zh" ? name.replace(/市$/, "") : EN[name]);
export const pct = (v: number, d = 1) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(d)}%`;
