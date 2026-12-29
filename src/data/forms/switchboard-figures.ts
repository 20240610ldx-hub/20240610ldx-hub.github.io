/**
 * The boards in the report: what stands where on each, in millimetres from the lower left corner of the picture, once for a
 * wide page (956 across) and once for a phone (358). Counts are read from the study's checked data. The page sets the
 * lettering from here (components/switchboard/Board.astro); scripts/switchboard/figures.ts draws the rest.
 * One lamp is always the same number of people within a figure, and the figure says how many.
 */
import D from "../studies/switchboard-operators-data.json";
import { PX, PY } from "./switchboard-size";

type Rect = [number, number, number, number];
type Says = { zh: string; en: string };
/** picture: 0–2 opal, 3 amber, 4 amber with a bar, 5 nothing, 6 a jack without a lamp */
export interface Cell { x: number; y: number; k: number; on: number; peg?: number; t: number }
export interface Label extends Says { x: number; y: number; to?: "l" | "r"; c?: string }
export interface Strand { pts: [number, number][]; c: number; r: number }
export interface Form {
  w: number; h: number;
  cells: Cell[];
  /** wood: left, bottom, right, top; the last figure is 1 when its grain runs upwards */
  woods: [number, number, number, number, 0 | 1][];
  /** boxes that throw a shade on the page; green cloth; cords pinned along a course; brass pins */
  boxes: Rect[]; cloths: Rect[]; strands: Strand[]; pins: [number, number][];
  labels: Label[];
}
const blank = (w: number, h: number): Form => ({ w, h, cells: [], woods: [], boxes: [], cloths: [], strands: [], pins: [], labels: [] });
const both = (s: string): Says => ({ zh: s, en: s });
const wan = (n: number): Says => ({ zh: `${(n / 1e4).toFixed(1)} 万`, en: (Math.round(n / 1000) * 1000).toLocaleString("en-US") });
const white = (i: number) => (i * 7) % 3;

/** a field of `cols` × `rows` places from its upper left corner; `who(i)` is the i-th, row by row or column by column */
function field(f: Form, x: number, top: number, cols: number, rows: number, who: (i: number) => Omit<Cell, "x" | "y"> | null, down = false) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const w = who(down ? c * rows + r : r * cols + c);
    f.cells.push({ x: x + (c + 0.5) * PX, y: top - (r + 0.5) * PY, ...(w ?? { k: 5, on: 0, t: 0 }) });
  }
}
/** a frame: the outside, and how wide its left, bottom, right and top pieces are */
function frame(f: Form, [x0, y0, x1, y1]: Rect, [l, b, r, t]: Rect, shade = true) {
  f.woods.push([x0, y0, x0 + l, y1, 1], [x1 - r, y0, x1, y1, 1], [x0 + l, y0, x1 - r, y0 + b, 0], [x0 + l, y1 - t, x1 - r, y1, 0]);
  if (shade) f.boxes.push([x0, y0, x1, y1]);
}
/** room left round the outside for the shade */
const M = 8;

// ───────── one call, the way it was put through
export const CALL = { from: [3, 0], to: [10, 1] };
function call(tall: boolean): Form {
  const cols = tall ? 9 : 16, rows = tall ? 4 : 3, b = 9, f = blank(cols * PX + 2 * b, rows * PY + 2 * b);
  frame(f, [0, 0, f.w, f.h], [b, b, b, b], false);
  field(f, b, f.h - b, cols, rows, (i) => ({ k: white(i), on: 0, t: 0 }));
  return f;
}

// ───────── the list, twice: the 312 regulars and the 222 others
const O = D.board.by_outcome;
function list(tall: boolean): Form {
  const runs = [
    { n: 312, zh: "正式工 312 人", en: "312 regulars", lit: O.retained.regular + O.transferred.regular, out: O.resigned.regular, cut: O.laid_off.regular, who: (i: number) => white(i) },
    { n: 222, zh: "临时工和替班的 222 人", en: "222 temporary and occasional", lit: O.retained.temporary + O.retained.occasional + O.transferred.temporary, out: O.resigned.temporary + O.resigned.occasional, cut: O.laid_off.temporary + O.laid_off.occasional,
      who: (i: number) => { // within each outcome the temporary come first
        for (const g of [O.retained, O.transferred, O.resigned, O.laid_off]) { if (i < g.temporary + g.occasional) return i < g.temporary ? 3 : 4; i -= g.temporary + g.occasional; }
        return 3;
      } },
  ];
  const e = 12, rail = tall ? 30 : 23, cols = tall ? [26, 26] : [26, 19], rows = tall ? [12, 9] : [12, 12], gap = 14;
  const f = blank((tall ? cols[0] : cols[0] + cols[1]) * PX + 2 * e + (tall ? 0 : gap) + 2 * M, (tall ? rows[0] + rows[1] : rows[0]) * PY + rail * (tall ? 4 : 2) + 2 * M);
  frame(f, [M, M, f.w - M, f.h - M], [e, rail, e, rail]);
  let x = M + e, top = f.h - M - rail;
  runs.forEach((r, k) => {
    const w = cols[k] * PX, h = rows[k] * PY;
    field(f, x, top, cols[k], rows[k], (i) => (i < r.n ? { k: r.who(i), on: i < r.lit ? 1 : 0, peg: i >= r.lit + r.out ? 1 : 0, t: i / r.n } : null), !tall);
    const lo = top - h - rail / 2;
    f.labels.push({ x: x + 2, y: top + rail / 2, zh: r.zh, en: r.en, to: "l", c: "b" });
    f.labels.push({ x: x + 2, y: lo, zh: `留下或调走 ${r.lit}`, en: `Kept or transferred ${r.lit}`, to: "l" }, { x: x + w - 2, y: lo, zh: `辞职 ${r.out}，被裁 ${r.cut}`, en: `Resigned ${r.out}, laid off ${r.cut}`, to: "r" });
    if (k === 0) tall ? f.woods.push([M + e, lo - rail * 1.5, f.w - M - e, lo + rail / 2, 0]) : f.woods.push([x + w, M + rail, x + w + gap, f.h - M - rail, 1]);
    if (tall) top = lo - rail * 1.5; else x += w + gap;
  });
  return f;
}

// ───────── ten years on: for every hundred operators
const AGES = [["all", "全部", "All ages"], ["16-20", "16—20 岁", "16–20"], ["21-25", "21—25 岁", "21–25"], ["26+", "26 岁以上", "26 and over"]] as const;
function decade(tall: boolean): Form {
  const cols = 10, W = cols * PX, e = tall ? 9 : 12, gap = tall ? 9 : 12, rail = tall ? 21 : 21, per = tall ? 2 : 4, H = 5 * PY + 3 * rail;
  const f = blank(per * W + (per - 1) * gap + 2 * e + 2 * M, (4 / per) * H + 2 * M);
  f.boxes.push([M, M, f.w - M, f.h - M]);
  AGES.forEach(([id, zh, en], k) => {
    const I = D.incumbents[id], c = k % per, r = Math.floor(k / per), x = M + e + c * (W + gap), top = f.h - M - r * H, all = Math.round(I.base_still_operator_over_controls), gone = Math.round(-I.still_operator.pp), more = Math.round(I.not_working.pp);
    f.woods.push([c ? x : M, top - rail, c < per - 1 ? x + W : f.w - M, top, 0]);
    field(f, x, top - rail, cols, 4, (i) => (i < all ? { k: white(i), on: i < all - gone ? 1 : 0, t: i / 40 } : null));
    const m = top - rail - 4 * PY;
    f.woods.push([x, m - rail, x + W, m, 0]);
    field(f, x, m - rail, cols, 1, (i) => (i < more ? { k: 6, on: 0, t: 0 } : null));
    f.woods.push([c ? x : M, top - H, c < per - 1 ? x + W : f.w - M, top - H + rail, 0]);
    // uprights
    if (c === 0) f.woods.push([M, top - H + rail, M + e, top - rail, 1]);
    f.woods.push(c < per - 1 ? [x + W, top - H, x + W + gap, top, 1] : [x + W, top - H + rail, f.w - M, top - rail, 1]);
    const lo = (-I.still_operator.pp).toFixed(1), up = I.not_working.pp.toFixed(1);
    f.labels.push({ x: x + 2, y: top - rail / 2, zh, en, to: "l", c: "b" });
    f.labels.push({ x: x + 2, y: m - rail / 2, zh: `仍在接线的少了 ${lo}`, en: `${lo} fewer operators`, to: "l" });
    f.labels.push({ x: x + 2, y: m - rail - PY - rail / 2, zh: `不工作的多了 ${up}`, en: `${up} more not working`, to: "l" });
  });
  return f;
}

// ───────── those who came after: for every thousand young women with a job
const JOBS = [
  ["telephone operator", "接线员", "Operators", 11], ["typist or secretary", "打字、秘书", "Typing, secretarial", 5], ["restaurant", "餐馆", "Restaurants", 7],
  ["beautician", "美容", "Beauty", 2], ["sales clerk", "店员", "Shops", 2], ["office clerk", "文员", "Clerks", 2], ["unlisted", "没列出的", "Not listed", 3],
] as const;
const COHORTS = [["16-18", "16—18 岁", "16–18"], ["19-22", "19—22 岁", "19–22"], ["23-25", "23—25 岁", "23–25"]] as const;
const per1000 = (c: (typeof COHORTS)[number][0], j: (typeof JOBS)[number][0]) => Math.round((j === "unlisted" ? D.cohorts[c].unlisted : D.cohorts[c].jobs[j].pp) * 10);
const sign = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
function cohort(tall: boolean): Form {
  if (tall) {
    const cols = 22, side = 98, e = 8, rail = 25, thin = 3.5, lines = [JOBS[0], JOBS[1], JOBS[2]], H = rail + 4 * PY + 3 * thin, f = blank(side + cols * PX + e + 2 * M, 3 * H + 10 + 2 * M);
    f.boxes.push([M, M, f.w - M, f.h - M]);
    f.woods.push([f.w - M - e, M, f.w - M, f.h - M, 1], [M, M, f.w - M - e, M + 10, 0]);
    COHORTS.forEach(([id, zh, en], k) => {
      let y = f.h - M - k * H;
      f.woods.push([M, y - rail, f.w - M - e, y, 0]);
      f.labels.push({ x: M + 4, y: y - rail / 2, zh, en, to: "l", c: "b" });
      y -= rail;
      const rest = JOBS.slice(3).reduce((a, j) => a + per1000(id, j[0]), 0);
      [...lines.map((j) => [per1000(id, j[0]), j[0] === "typist or secretary" ? "打字秘书" : j[1], j[0] === "typist or secretary" ? "Typing" : j[2]] as const), [rest, "其他合计", "All others"] as const].forEach(([n, z, g], q) => {
        f.woods.push([M, y - PY - (q < 3 ? thin : 0), M + side, y, 0]);
        if (q < 3) f.woods.push([M + side, y - PY - thin, f.w - M - e, y - PY, 0]);
        field(f, M + side, y, cols, 1, (i) => (i < Math.abs(n) ? { k: white(i), on: n > 0 ? 1 : 0, peg: n < 0 ? 1 : 0, t: i / 22 } : null));
        f.labels.push({ x: M + 4, y: y - PY / 2, zh: z, en: g, to: "l" }, { x: M + side - 4, y: y - PY / 2, ...both(sign(n)), to: "r", c: "b" });
        y -= PY + thin;
      });
    });
    return f;
  }
  const e = 12, g = 8, wide = 16, head = 20, rail = 18, f = blank(2 * M + 2 * e + 32 * PX + 5 * g + wide, 2 * M + head + 3 * (2 * PY + rail));
  f.boxes.push([M, M, f.w - M, f.h - M]);
  f.woods.push([M, M, M + e, f.h - M, 1], [f.w - M - e, M, f.w - M, f.h - M, 1], [M + e, f.h - M - head, f.w - M - e, f.h - M, 0]);
  COHORTS.forEach(([id, zh, en], k) => {
    const top = f.h - M - head - k * (2 * PY + rail), lo = top - 2 * PY;
    let x = M + e;
    f.woods.push([x, lo - rail, f.w - M - e, lo, 0]);
    JOBS.forEach(([job, z, n, cols], q) => {
      const v = per1000(id, job), w = cols * PX;
      field(f, x, top, cols, 2, (i) => (i < Math.abs(v) ? { k: white(i), on: v > 0 ? 1 : 0, peg: v < 0 ? 1 : 0, t: (x / f.w) * 0.7 + (i / 22) * 0.3 } : null));
      if (!k) f.labels.push({ x: x + w / 2, y: f.h - M - head / 2, zh: z, en: n });
      if (!q) f.labels.push({ x: x + 2, y: lo - rail / 2, zh, en, to: "l", c: "b" }, { x: x + w - 2, y: lo - rail / 2, ...both(sign(v)), to: "r", c: "b" });
      else f.labels.push({ x: x + w / 2, y: lo - rail / 2, ...both(sign(v)), c: "b" });
      const gap = q ? g : wide;
      if (q < JOBS.length - 1) f.woods.push([x + w, lo, x + w + gap, top, 1]);
      x += w + gap;
    });
  });
  return f;
}

// ───────── the job, 1900 to 2025: one lamp to ten thousand
type Row = [number, number, string, string, string];
const of = (job: keyof typeof D.series, seg: string) => (D.series[job] as Row[]).filter((r) => r[2] === seg);
const op = (y: number, seg: string) => of("operators", seg).find((r) => r[0] === y)![1];
const COUNTS = [
  { zh: "普查，1950 年的分类", en: "Census, 1950 classes", ys: [1900, 1910, 1920, 1930, 1940, 1950].map((y) => [y, op(y, "A")]) },
  { zh: "1960、70 年的分类", en: "1960 and 1970", ys: [1960, 1970].map((y) => [y, op(y, "B")]) },
  { zh: "2000 年的分类", en: "2000 classes", ys: [1990, 2000].map((y) => [y, op(y, "check")]) },
  { zh: "雇主调查", en: "Survey of employers", ys: [2012, 2019, 2025].map((y) => [y, op(y, "D")]) },
];
const SHARE = D.dial_share as Record<string, number>, KNOTS = [1913, 1917, 1920, 1923, 1926, 1929, 1932, 1935, 1938, 1941, 1944, 1947, 1950, 1953, 1956, 1960, 1965, 1970];
function occupation(tall: boolean): Form {
  if (tall) {
    const cols = 21, side = 96, e = 8, rail = 24, thin = 3.5, all = COUNTS.flatMap((c) => c.ys), rows = all.map(([, n]) => Math.ceil(Math.round(n / 1e4) / cols)), dial = 62;
    const f = blank(side + cols * PX + e + 2 * M, 2 * M + rail * 4 + rows.reduce((a, b) => a + b * PY + thin, 0) + rail + dial + rail);
    f.boxes.push([M, M, f.w - M, f.h - M]);
    f.woods.push([f.w - M - e, M, f.w - M, f.h - M, 1]);
    let y = f.h - M, q = 0;
    COUNTS.forEach((c) => {
      f.woods.push([M, y - rail, f.w - M - e, y, 0]);
      f.labels.push({ x: M + 4, y: y - rail / 2, zh: c.zh, en: c.en, to: "l" });
      y -= rail;
      c.ys.forEach(([yr, n]) => {
        const h = rows[q++] * PY, m = Math.round(n / 1e4);
        f.woods.push([M, y - h, M + side, y, 0], [M, y - h - thin, f.w - M - e, y - h, 0]);
        field(f, M + side, y, cols, h / PY, (i) => (i < m ? { k: white(i), on: 1, t: 1 - y / f.h } : null));
        f.labels.push({ x: M + 4, y: y - PY / 2, ...both(String(yr)), to: "l", c: "b" }, { x: M + side - 3, y: y - PY / 2, zh: wan(n).zh, en: `${Math.round(n / 1000)}k`, to: "r" });
        y -= h + thin;
      });
    });
    f.woods.push([M, y - rail, f.w - M - e, y, 0], [M, M, f.w - M - e, M + rail, 0], [M, M + rail, M + 8, M + rail + dial, 1]);
    f.labels.push({ x: M + 4, y: y - rail / 2, zh: "同一时期，拨号电话占多少", en: "Share of telephones with a dial", to: "l" });
    const X = (yr: number) => M + 26 + ((yr - 1913) / 57) * (f.w - 2 * M - e - 50), Y = (s: number) => M + rail + 9 + (s / 100) * (dial - 20);
    course(f, X, Y);
    f.cloths.push([M + 8, M + rail, f.w - M - e, M + rail + dial]);
    for (const yr of [1920, 1930, 1940, 1950, 1970]) f.labels.push({ x: X(yr), y: M + rail / 2, zh: `${yr}`, en: `${yr}` }, { x: X(yr) + (yr < 1945 ? 5 : 0), y: Y(SHARE[yr]) + (yr === 1920 ? 12 : -12), ...both(`${SHARE[yr]}%`), to: yr < 1945 ? "l" : undefined });
    return f;
  }
  const rows = 14, e = 14, gap = 10, up = 20, low = 32, dial = 46, colsOf = (k: number) => COUNTS[k].ys.length * 4 - 1, all = COUNTS.reduce((a, _, k) => a + colsOf(k), 0);
  const f = blank(2 * M + 2 * e + 3 * gap + all * PX, 2 * M + up + rows * PY + low + dial + 9);
  frame(f, [M, M, f.w - M, f.h - M], [e, 9, e, up]);
  const top = f.h - M - up, lo = top - rows * PY;
  f.woods.push([M + e, lo - low, f.w - M - e, lo, 0]);
  let x = M + e;
  const mid: Record<number, number> = {};
  COUNTS.forEach((c, k) => {
    const cols = colsOf(k), w = cols * PX;
    field(f, x, top, cols, rows, (i) => {
      const col = i % cols, r = rows - 1 - Math.floor(i / cols), at = Math.floor(col / 4), s = col % 4;
      if (s === 3) return null;
      const n = Math.round(c.ys[at][1] / 1e4), j = r * 3 + s;
      return j < n ? { k: white(j), on: 1, t: ((x + col * PX) / f.w) * 0.8 + (r / rows) * 0.2 } : null;
    });
    f.labels.push({ x: x + 2, y: top + up / 2, zh: c.zh, en: c.en, to: "l" });
    c.ys.forEach(([yr, n], q) => {
      const cx = (mid[yr] = x + (q * 4 + 1.5) * PX);
      f.labels.push({ x: cx, y: lo - 10, ...both(String(yr)), c: "b" }, { x: cx, y: lo - 22, ...wan(n) });
    });
    if (k < 3) f.woods.push([x + w, lo, x + w + gap, top, 1]);
    x += w + gap;
  });
  const y0 = M + 9, X = (yr: number) => {
    const ys = [1910, 1920, 1930, 1940, 1950, 1960, 1970], i = Math.min(5, Math.floor((yr - 1910) / 10));
    return mid[ys[i]] + ((yr - ys[i]) / 10) * (mid[ys[i + 1]] - mid[ys[i]]);
  }, Y = (s: number) => y0 + 8 + (s / 100) * (dial - 16);
  f.cloths.push([M + e, y0, f.w - M - e, y0 + dial]);
  course(f, X, Y);
  for (const yr of [1920, 1930, 1940, 1950, 1960, 1970]) f.labels.push({ x: X(yr) + 5, y: Y(SHARE[yr]) + (yr === 1920 ? 8 : -10), ...both(`${SHARE[yr]}%`), to: "l" });
  f.labels.push({ x: M + e + 4, y: y0 + dial - 10, zh: "拨号电话占多少", en: "Telephones with a dial", to: "l" });
  return f;
}
function course(f: Form, X: (y: number) => number, Y: (s: number) => number) {
  f.strands.push({ pts: KNOTS.map((y) => [X(y), Y(SHARE[y])]), c: 0, r: 2.1 });
  f.pins.push([X(1913), Y(SHARE[1913])], [X(1970), Y(SHARE[1970])]);
}

// ───────── where the boards stood: one lamp to two thousand
const PLACES = [1910, 1920, 1930, 1940] as const;
function boards(tall: boolean): Form {
  const a = 7, b = 3, e = 7, cap = 6, near = 9, far = 26, per = tall ? 2 : 4, foot = tall ? 46 : 40, head = 0;
  const n = PLACES.map((y) => { const q = D.where_the_boards_were[y]; return [Math.round(q.telephone_companies / 2), Math.round(q.elsewhere / 2)]; }), high = (m: number, c: number) => Math.ceil(m / c) * PY + 2 * e + cap;
  const pair = a * PX + b * PX + 4 * e + near, lines = Array.from({ length: 4 / per }, (_, r) => Math.max(...n.slice(r * per, (r + 1) * per).map(([m]) => high(m, a))) + foot + head);
  const f = blank(per * pair + (per - 1) * far + 2 * M, lines.reduce((s, h) => s + h, 0) + M);
  PLACES.forEach((yr, k) => {
    const c = k % per, r = Math.floor(k / per), base = lines.slice(r + 1).reduce((s, h) => s + h, 0) + foot, q = D.where_the_boards_were[yr];
    let x = M + c * (pair + far);
    ([[n[k][0], a, q.telephone_companies], [n[k][1], b, q.elsewhere]] as const).forEach(([m, cols, real], j) => {
      const rows = Math.ceil(m / cols), w = cols * PX + 2 * e, h = rows * PY + 2 * e;
      frame(f, [x, base, x + w, base + h], [e, e, e, e]);
      f.woods.push([x - 3, base + h, x + w + 3, base + h + cap, 0]);
      field(f, x + e, base + h - e, cols, rows, (i) => (i < m ? { k: white(i), on: 1, t: (k + j * 0.5) / 4 + (i / m) * 0.12 } : null));
      const name = j ? { zh: "别处", en: "Elsewhere" } : { zh: `${yr} 年`, en: `${yr}` };
      f.labels.push({ x, y: base - 10, ...name, to: "l", c: j ? "ink" : "ink b" }, { x, y: base - (tall ? 26 : 24), zh: `${(real / 10).toFixed(1)} 万人`, en: `${Math.round(real)},000`, to: "l", c: "ink" });
      x += w + near;
    });
  });
  return f;
}

// ───────── four jobs, on one scale
const FOUR = [
  { job: "operators", zh: "接线员", en: "Telephone operators", segs: ["A", "B", "C", "D"], c: 1, say: [[1930, "A", "up"], [1970, "B", "up"], [2025, "D", "right"]] },
  { job: "typists", zh: "打字员", en: "Typists", segs: ["C", "D"], c: 0, say: [[1983, "C", "left"], [2002, "C", "right"], [1999, "D", "left"], [2025, "D", "right"]], none: { zh: "1970 年以前没有单列", en: "Not counted alone before 1970" } },
  { job: "tellers", zh: "银行柜员", en: "Bank tellers", segs: ["B", "C", "D"], c: 4, say: [[1950, "B", "up"], [1970, "B", "up"], [2012, "D", "up"], [2025, "D", "right"]] },
  { job: "typesetters", zh: "排字工", en: "Typesetters", segs: ["A", "B", "D"], c: 3, say: [[1930, "A", "up"], [1970, "B", "up"], [2025, "D", "right"]] },
] as const;
function others(tall: boolean): Form {
  const per = tall ? 1 : 2, W = tall ? 176 : 228, H = tall ? 72 : 82, e = 9, rail = tall ? 14 : 12, f = blank(per * W + (per + 1) * e + 2 * M, (4 / per) * (H + rail) + e + 2 * M);
  f.boxes.push([M, M, f.w - M, f.h - M]);
  f.woods.push([M, f.h - M - e, f.w - M, f.h - M, 0]);
  FOUR.forEach((j, k) => {
    const c = k % per, r = Math.floor(k / per), x0 = M + e + c * (W + e), y1 = f.h - M - e - r * (H + rail), y0 = y1 - H;
    const X = (y: number) => x0 + 10 + ((y - 1900) / 125) * (W - (tall ? 36 : 40)), Y = (n: number) => y0 + 5 + (n / 906000) * (H - 16);
    f.cloths.push([x0, y0, x0 + W, y1]);
    f.woods.push([x0, y0 - rail, x0 + W, y0, 0], [x0 - e, y0 - rail, x0, y1, 1]);
    if (c === per - 1) f.woods.push([x0 + W, y0 - rail, x0 + W + e, y1, 1]);
    for (const seg of j.segs) {
      const pts = of(j.job, seg).sort((a, b) => a[0] - b[0]).map((q): [number, number] => [X(q[0]), Y(q[1])]);
      f.strands.push({ pts, c: j.c, r: 1.35 });
      f.pins.push(...pts);
    }
    f.labels.push({ x: x0 + 5, y: y1 - 9, zh: j.zh, en: j.en, to: "l", c: "b" });
    for (const [y, seg, side] of j.say) {
      const n = of(j.job, seg).find((q) => q[0] === y)![1];
      f.labels.push({ x: X(y) + (side === "right" ? 5 : side === "left" ? -5 : 0), y: Y(n) + (side === "up" ? 8 : 0), ...wan(n), to: side === "right" ? "l" : side === "left" ? "r" : undefined });
    }
    if ("none" in j) f.labels.push({ x: x0 + 5, y: y0 + 9, ...j.none, to: "l", c: "dim" });
    for (const y of [1900, 1925, 1950, 1975, 2000, 2025]) f.labels.push({ x: X(y), y: y0 - rail / 2, ...both(String(y)), c: "small" });
  });
  return f;
}

// ───────── how long before anybody knew: one lamp to a year
const SPANS = [
  { zh: "1920—1930 年", en: "1920 to 1930", a: { zh: "两次普查，对上了人", en: "Two censuses, matched" }, n: 10 },
  { zh: "1930—1940 年", en: "1930 to 1940", a: { zh: "两次普查，对上了人", en: "Two censuses, matched" }, n: 10 },
  { zh: "2022 年 11 月起", en: "Since November 2022", a: { zh: "AI，工资单数据", en: "AI, payroll records" }, n: 3 + 7 / 12 },
];
function today(tall: boolean): Form {
  const e = tall ? 5 : 6, side = tall ? 0 : 62, rail = tall ? 15 : 5, f = blank(2 * M + 2 * e + side + 10 * PX, 2 * M + 3 * (PY + rail) + (tall ? 11 : 11));
  f.boxes.push([M, M, f.w - M, f.h - M]);
  f.woods.push([f.w - M - e, M, f.w - M, f.h - M, 1], [M, M, f.w - M - e, M + 11, 0]);
  if (tall) f.woods.push([M, M + 11, M + e, f.h - M, 1]);
  SPANS.forEach((s, k) => {
    const x = M + e + side, top = f.h - M - k * (PY + rail) - rail;
    f.woods.push([tall ? M + e : M + e + side, top, f.w - M - e, top + rail, 0]);
    if (!tall) f.woods.push([M, top - PY, M + e + side, top + (k ? rail : rail), 0]);
    field(f, x, top, 10, 1, (i) => (i < s.n ? { k: white(i), on: Math.min(1, s.n - i), t: (k + i / 10) / 3 } : { k: 6, on: 0, t: 0 }));
    if (tall) f.labels.push({ x: M + e + 1, y: top + rail / 2, zh: `${s.zh}，${s.a.zh}`, en: `${s.en}. ${s.a.en}`, to: "l" });
    else f.labels.push({ x: M + 5, y: top - 6.5, zh: s.zh, en: s.en, to: "l", c: "b" }, { x: M + 5, y: top - 13.5, ...s.a, to: "l" });
  });
  f.labels.push({ x: f.w - M - e - 1, y: M + 5.5, zh: "过去了 3 年 7 个月，满十年要到 2032 年 11 月", en: "3 years 7 months so far; ten years will be up in November 2032", to: "r" });
  return f;
}

export const FIGURES = { call, list, decade, cohort, occupation, boards, others, today };
export type FigureId = keyof typeof FIGURES;
