/** The text of the ledger's published files, by name. */
import { MEASURES, READ, STATES, applied, by, inThread, life, notice, shifted, turns, waits, PAUSING, SPAN, FIRST, THREADS } from "../../src/data/forms/ledger.ts";

const cell = (v) => {
  const s = v === undefined || v === null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
const csv = (rows) => {
  const head = Object.keys(rows[0]);
  return `${[head, ...rows.map((r) => head.map((h) => r[h]))].map((r) => r.map(cell).join(",")).join("\n")}\n`;
};

export function files() {
  const w = waits("all");
  const measures = MEASURES.map((m) => ({
    id: m.id,
    side: m.side,
    number_zh: m.no.zh,
    number_en: m.no.en,
    issued_by_or_citation: m.side === "us" ? m.by.en : m.by.zh,
    announced: m.announced,
    in_force: m.force,
    notice_days: notice(m),
    title_zh: m.title.zh,
    title_en: m.title.en,
    what_zh: m.what.zh,
    what_en: m.what.en,
    state: m.state,
    state_date: m.stateDate,
    suspended_from: m.pause?.[0],
    suspended_until: m.pause?.[1],
    ended: m.ended,
    days_applied: applied(m),
    note_zh: m.note?.zh,
    note_en: m.note?.en,
    materials: m.threads.join(" "),
    changes: (m.refs ?? []).join(" "),
    names_other_side: m.names ? 1 : 0,
    // no document says it answers one of the other side (full texts searched on READ)
    says_it_responds: 0,
    days_since_other_side: w.get(m.id).other?.days,
    other_side_document: w.get(m.id).other?.id,
    url: m.url,
    read: READ,
  }));
  const intervals = turns().map((t) => ({ from: t.from, from_side: by(t.from).side, from_date: by(t.from).announced, to: t.to, to_side: by(t.to).side, to_date: t.date, days: t.days }));
  const spans = MEASURES.flatMap((m) => life(m).map((s) => ({ id: m.id, side: m.side, span: s.kind, from: s.from, to: s.to })));
  const json = {
    read: READ,
    first: FIRST,
    span_days: SPAN,
    states: Object.fromEntries(Object.entries(STATES).map(([k, v]) => [k, { ...v.name, definition_zh: v.about.zh, definition_en: v.about.en }])),
    materials: Object.fromEntries(THREADS.filter((t) => t.id !== "all").map((t) => [t.id, { ...t.name, us: MEASURES.filter((m) => m.side === "us" && inThread(m, t.id)).length, cn: MEASURES.filter((m) => m.side === "cn" && inThread(m, t.id)).length }])),
    turns: { n: intervals.length, ...shifted(), without_suspensions: shifted(MEASURES.filter((m) => !PAUSING.includes(m.id))) },
    measures,
  };
  return { "measures.csv": csv(measures), "intervals.csv": csv(intervals), "spans.csv": csv(spans), "ledger.json": `${JSON.stringify(json, null, 1)}\n` };
}
