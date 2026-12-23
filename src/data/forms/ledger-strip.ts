/**
 * The strip of the export-control study, laid out: one grid row per date, each holding the days up to
 * the next date; each side's slips span the rows up to that side's next date, so slips of the two
 * sides may stand beside each other while the ruler between them still counts every day.
 * Everything a material's own view needs (spans, waits) is worked out here, at build time, so the
 * strip can be followed without a script.
 */
import { FIRST, MEASURES, READ, THREADS, days, inThread, turns, waits, type Measure, type Side, type Thread } from "./ledger.ts";
import type { Lang } from "../../i18n/ui";

type L = Record<Lang, string>;
export type T = Thread | "all";
export const TS: T[] = THREADS.map((t) => t.id);

export interface Row {
  date: string;
  side: Side;
  /** grid row, from 1 */
  r: number;
  /** days to the next date (the last row: to the day of reading) */
  g: number;
  items: Measure[];
  threads: T[];
  /** how many rows the slips may span, by thread */
  span: Partial<Record<T, number>>;
  /** 1 January, where it falls inside this row */
  year?: { y: number; at: number };
  /** the first of each month inside this row, in days from its start */
  months: number[];
}

const dates = [...new Set(MEASURES.map((m) => m.announced))];
export const ROWS: Row[] = dates.map((date, i) => {
  const items = MEASURES.filter((m) => m.announced === date);
  const next = dates[i + 1] ?? READ;
  const g = days(date, next);
  const months: number[] = [];
  let year: Row["year"];
  const d = new Date(`${date}T00:00:00Z`);
  for (let k = 1; k <= g; k++) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDate() === 1) months.push(k);
    if (d.getUTCDate() === 1 && d.getUTCMonth() === 0) year = { y: d.getUTCFullYear(), at: k };
  }
  const threads = TS.filter((t) => items.some((m) => inThread(m, t)));
  const span: Row["span"] = {};
  for (const t of threads) {
    const j = dates.findIndex((x, n) => n > i && MEASURES.some((m) => m.announced === x && m.side === items[0].side && inThread(m, t)));
    span[t] = (j < 0 ? dates.length : j) - i;
  }
  return { date, side: items[0].side, r: i + 1, g, items, threads, span, year, months };
});

/** each change of side, by thread: the rows it runs between and its days */
export interface Gap {
  t: T;
  from: number;
  to: number;
  days: number;
  /** the side of the document that ends the wait */
  side: Side;
}
const rowOf = (date: string) => dates.indexOf(date) + 1;
export const GAPS: Gap[] = TS.flatMap((t) =>
  turns(MEASURES.filter((m) => inThread(m, t))).map((x) => {
    const to = rowOf(x.date);
    const from = rowOf(MEASURES.find((m) => m.id === x.from)!.announced);
    return { t, from, to, days: x.days, side: ROWS[to - 1].side };
  }),
);

/** days since the other side's last document, for each record in each thread it belongs to */
export const OTHER: Record<string, Partial<Record<T, number>>> = {};
for (const t of TS)
  for (const [id, w] of waits(t)) if (w.other) (OTHER[id] ??= {})[t] = w.other.days;

export const START = FIRST;

/** what a material's own strip shows, in a few sentences */
export const SAYS: Record<Thread, L> = {
  ga: {
    zh: "镓有六份文件，都在中国一侧。出口许可自 2023 年 8 月 1 日起一直有效。2024 年 12 月 3 日规定对美国原则上不予许可，这一款自 2025 年 11 月 9 日起暂停，现在写明到 2027 年 1 月 27 日。另两份讲提镓技术。",
    en: "Six documents on gallium, all on the Chinese side. The export licence has applied since 1 August 2023. On 3 December 2024 licences for the United States were in principle refused; that paragraph has been suspended since 9 November 2025, now until 27 January 2027. Two more concern the technology for extracting gallium.",
  },
  gr: {
    zh: "石墨有八份文件：中国七份，美国一份（非核用途的石墨）。中国的石墨许可自 2023 年 12 月 1 日起有效；人造石墨负极材料的管制 2025 年 10 月 9 日公布，没到生效日就暂停了。",
    en: "Eight documents on graphite: seven Chinese and one American (graphite for non-nuclear use). China's graphite licence has applied since 1 December 2023; the control on artificial-graphite anode materials, announced on 9 October 2025, was suspended before its date came.",
  },
  re: {
    zh: "稀土有九份文件，都在中国一侧。七种中重稀土的许可自 2025 年 4 月 4 日起有效。同年 10 月 9 日又公布四份，11 月 7 日一并暂停，现在写明到 2027 年 1 月 10 日。",
    en: "Nine documents on rare earths, all on the Chinese side. The licence for seven medium and heavy rare earths has applied since 4 April 2025. Four more came on 9 October that year and were suspended together on 7 November, now until 10 January 2027.",
  },
  ch: {
    zh: "芯片有十份文件，都在美国一侧。2022 年 10 月的管制多次修订，至今有效。2025 年 1 月的人工智能扩散框架从未执行，2026 年 11 月 19 日撤销。2026 年 1 月起，一部分芯片对华出口由推定拒绝改为逐案审查。",
    en: "Ten documents on chips, all on the American side. The controls of October 2022, revised several times, still apply. The AI diffusion framework of January 2025 was never enforced and was withdrawn on 19 November 2026. Since January 2026 some chips for China have been reviewed case by case instead of being presumed refused.",
  },
  eq: {
    zh: "芯片设备有七份文件，都在美国一侧，今天全部有效。这里的“设备”也包括造芯片用的软件与技术。",
    en: "Seven documents on chip tools, all on the American side and all in force today. “Tools” here includes the software and technology for making chips.",
  },
  uav: {
    zh: "无人机有六份文件：中国五份，美国一份。中国 2023 年的两份公告先后被 2024 年第 31 号和 2026 年第 49 号取代；对美国的出口自 2026 年 8 月 5 日起逐案从严审核。美国 2026 年 8 月 13 日放宽了一部分无人机的管制。",
    en: "Six documents on drones: five Chinese and one American. China's two announcements of 2023 gave way to No. 31 of 2024 and then to No. 49 of 2026; exports to the United States have been reviewed strictly, case by case, since 5 August 2026. The United States eased some of its drone controls on 13 August 2026.",
  },
};
