/**
 * What the export-control ledger works out from its records (data/studies/politics-measures.ts):
 * days between dates, the wait since the other side's last document, the notice between
 * announcement and force, the spans each document has been through, and the counts the text uses.
 * tests/ledger.test.mjs checks them against the published files.
 */
import { MEASURES, READ, type Measure, type Side, type State, type Thread } from "../studies/politics-measures.ts";
import type { Lang } from "../../i18n/ui";

type L = Record<Lang, string>;
export { MEASURES, READ, type Measure, type Side, type State, type Thread };

const DAY = 86_400_000;
export const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

export const FIRST = MEASURES[0].announced;
export const SPAN = days(FIRST, READ);

export const THREADS: { id: Thread | "all"; name: L; about: L }[] = [
  { id: "all", name: { zh: "全部", en: "All" }, about: { zh: "", en: "" } },
  { id: "ga", name: { zh: "镓", en: "Gallium" }, about: { zh: "", en: "" } },
  { id: "gr", name: { zh: "石墨", en: "Graphite" }, about: { zh: "", en: "" } },
  { id: "re", name: { zh: "稀土", en: "Rare earths" }, about: { zh: "", en: "" } },
  { id: "ch", name: { zh: "芯片", en: "Chips" }, about: { zh: "", en: "" } },
  { id: "eq", name: { zh: "芯片设备", en: "Chip tools" }, about: { zh: "", en: "" } },
  { id: "uav", name: { zh: "无人机", en: "Drones" }, about: { zh: "", en: "" } },
];
export const inThread = (m: Measure, t: Thread | "all") => t === "all" || m.threads.includes(t);

/** days since the last document on the strip, and since the other side's last, within one thread */
export interface Wait {
  /** since the last earlier date on the strip; from the strip's first day for the first */
  since: number;
  /** since the other side's last earlier document; none before it has published any */
  other?: { days: number; id: string };
}
export const waits = (t: Thread | "all"): Map<string, Wait> => {
  const list = MEASURES.filter((m) => inThread(m, t));
  return new Map(
    list.map((m) => {
      const before = list.filter((k) => k.announced < m.announced);
      const last = before.at(-1);
      const other = before.filter((k) => k.side !== m.side).at(-1);
      return [m.id, { since: days(last?.announced ?? FIRST, m.announced), other: other && { days: days(other.announced, m.announced), id: other.id } }];
    }),
  );
};

/** the notice a document gives: days from announcement to force */
export const notice = (m: Measure) => (m.force ? days(m.announced, m.force) : undefined);

/** the stretches of a document's life: waiting for its date, open for comment, applying, paused */
export type SpanKind = "wait" | "draft" | "force" | "pause";
export interface LifeSpan {
  kind: SpanKind;
  from: string;
  to: string;
}
export const life = (m: Measure, until = READ): LifeSpan[] => {
  const out: LifeSpan[] = [];
  const end = m.ended && m.ended < until ? m.ended : until;
  const add = (kind: SpanKind, from: string, to: string) => {
    if (from < to) out.push({ kind, from, to: to < until ? to : until });
  };
  if (!m.force) {
    add("draft", m.announced, end);
    return out;
  }
  const stop = m.pause && m.state !== "part" ? m.pause[0] : end;
  add("wait", m.announced, m.force < stop ? m.force : stop);
  if (m.force < stop) add("force", m.force, stop);
  if (m.pause && m.state !== "part") add("pause", m.pause[0], m.pause[1] < until ? m.pause[1] : until);
  return out;
};
/** days a document has actually applied, up to READ */
export const applied = (m: Measure) => life(m).filter((s) => s.kind === "force").reduce((n, s) => n + days(s.from, s.to), 0);

/** each time the strip changes side: the first document of a side after the other's last, one per date */
export interface Turn {
  from: string;
  to: string;
  date: string;
  days: number;
}
export const turns = (list: Measure[] = MEASURES): Turn[] =>
  list.flatMap((m, i) => {
    const p = list[i - 1];
    return p && p.side !== m.side ? [{ from: p.id, to: m.id, date: m.announced, days: days(p.announced, m.announced) }] : [];
  });
/** the six documents that pause others, or carry a pause on */
export const PAUSING = ["cn-2025-70", "cn-2025-72", "us-2025-19846", "us-2026-22793", "cn-2026-58", "cn-2026-59"];
/**
 * How short the turns would be if the two calendars had nothing to do with each other: the Chinese
 * dates are moved as one block by 1, 2, … days round the period, and the median turn taken each time.
 */
export const shifted = (list: Measure[] = MEASURES) => {
  const N = SPAN + 1;
  const on = (s: Side) => [...new Set(list.filter((m) => m.side === s).map((m) => days(FIRST, m.announced)))];
  const [us, cn] = [on("us"), on("cn")];
  const med = (k: number) => {
    const a = [...us.map((d) => [d, 0]), ...cn.map((d) => [(d + k) % N, 1])].sort((x, y) => x[0] - y[0]);
    return median(a.flatMap((x, i) => (i && a[i - 1][1] !== x[1] ? [x[0] - a[i - 1][0]] : [])));
  };
  const real = median(turns(list).map((t) => t.days));
  const all = Array.from({ length: N - 1 }, (_, i) => med(i + 1)).sort((a, b) => a - b);
  return { real, typical: all[all.length >> 1], share: all.filter((v) => v <= real).length / all.length };
};

export const by = (id: string) => {
  const m = MEASURES.find((k) => k.id === id);
  if (!m) throw new Error(`no record ${id}`);
  return m;
};
export const count = (f: (m: Measure) => boolean) => MEASURES.filter(f).length;
export const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const k = s.length >> 1;
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
};

export const STATES: Record<State, { name: L; about: L }> = {
  force: { name: { zh: "生效中", en: "In force" }, about: { zh: "文件写明的生效日已到，未见撤销、暂停或取代", en: "Its date has come and it has not been withdrawn, suspended or replaced" } },
  part: { name: { zh: "部分暂停", en: "Part suspended" }, about: { zh: "一部分条款暂停，其余仍然有效", en: "Some provisions are suspended and the rest apply" } },
  paused: { name: { zh: "暂停", en: "Suspended" }, about: { zh: "由后来的文件暂停到写明的日期", en: "Suspended by a later document until a stated date" } },
  due: { name: { zh: "待生效", en: "Not yet in force" }, about: { zh: "已经公布，生效日还没到", en: "Published, with its date still ahead" } },
  draft: { name: { zh: "征求意见", en: "Proposed" }, about: { zh: "公开征求意见，尚未定稿", en: "Out for comment and not final" } },
  adopted: { name: { zh: "已定稿", en: "Adopted" }, about: { zh: "征求意见后写进了后来的正式文件", en: "A proposal since written into a final document" } },
  replaced: { name: { zh: "已被取代", en: "Replaced" }, about: { zh: "由后来的文件取代或接续", en: "Replaced or continued by a later document" } },
  withdrawn: { name: { zh: "已撤销", en: "Withdrawn" }, about: { zh: "由后来的文件明文撤销", en: "Expressly revoked by a later document" } },
};
