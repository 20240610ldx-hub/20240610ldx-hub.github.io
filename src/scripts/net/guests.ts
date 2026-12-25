/**
 * What else the river holds in the later scenes, by the same hand as the five fish (fish.ts): the
 * Chinese sturgeon, the finless porpoise, and two boats hauled out for good. Same thousandths, same
 * room (BOX); the animals face left, upstream.
 */
import { area, blot, brush, contour, disc, eye, fin, frame, hull, lateral, mix, nick, seeded, through, wash, type Body, type P, type Shape, type Tint } from "./fish";

export type Guest = "sturgeon" | "porpoise" | "boat" | "turned";
type Drawn = { tints: Record<Tint, string>; shapes: Shape[] };

/** 中华鲟: a long armoured body, five rows of bony plates, the snout a spade, the tail uneven */
const sturgeon = (r: () => number): Drawn => {
  const b: Body = { gill: 206, sl: 806, top: [[0, 6], [34, -10], [84, -27], [140, -46], [206, -62], [300, -76], [400, -76], [500, -68], [600, -54], [700, -36], [760, -25], [806, -21]], bot: [[2, 14], [40, 24], [92, 33], [150, 46], [206, 58], [300, 68], [400, 68], [500, 59], [600, 45], [700, 26], [760, 14], [806, 9]] };
  const fr = frame(b), out: Shape[] = [];
  // the tail: the back runs on into the long upper lobe
  fin({ base: [[790, 4], [806, 8], [822, 6]], edge: [[856, 88], [872, 58], [886, 22]], rays: 9, bow: 0.05, a: 0.6, w: 3 }, r, out);
  const lobe = area(through([[786, -23], [842, -34], [916, -70], [1000, -128], [960, -76], [908, -22], [866, 10], [820, 12], [786, 11]], 8));
  out.push({ d: lobe, c: "paper", a: 1 }, { d: lobe, c: "fin", a: 0.62 });
  let rays = "";
  for (let i = 0; i < 15; i++) {
    const t = i / 14, a: P = mix([836, -26], [972, -108], t), e: P = mix([872, 6], [984, -106], t);
    rays += brush([a, mix(mix(a, e, 0.5), [a[0] + 14, a[1] + 14], 0.4), e], 2.8, r, { n: 5 });
  }
  out.push({ d: rays, c: "ink", a: 0.5 }, { d: brush([[780, -24], [850, -38], [922, -74], [1000, -129]], 7.5, r, { land: 0.2, lift: 0.4 }), c: "ink", a: 0.92 });
  fin({ base: [[664, -42], [704, -34], [742, -27]], edge: [[704, -122], [736, -90], [772, -44]], rays: 13, bow: -0.05, a: 0.62, w: 3 }, r, out);
  fin({ base: [[708, 22], [732, 18], [754, 14]], edge: [[744, 84], [762, 64], [778, 36]], rays: 8, bow: 0.06, a: 0.55, w: 3 }, r, out);
  fin({ base: [[560, 50], [590, 46], [616, 42]], edge: [[626, 92], [646, 78], [654, 56]], rays: 7, bow: 0.05, a: 0.55, w: 3 }, r, out);
  out.push({ d: hull(fr, b), c: "paper", a: 1 });
  out.push({ d: wash(fr, 3, 827, 0.16, r, 0.05), c: "wash", a: 0.72 }, { d: wash(fr, 3, 827, -0.3, r, 0.05), c: "back", a: 0.6 }, { d: area(fr.strip(150, 790, () => 0.62, () => 1)), c: "white", a: 0.5 });
  // rough skin between the rows
  let grit = "";
  for (let i = 0; i < 260; i++) {
    const p = fr.on(210 + r() * 590, -0.86 + r() * 1.3);
    grit += disc(p[0], p[1], 0.9 + r() * 1.3);
  }
  out.push({ d: grit, c: "ink", a: 0.34 });
  // the plates: each a low shield with a keel, its point to the tail
  const plate = (x: number, y: number, w: number, h: number, turn = 0) => {
    const q = (dx: number, dy: number): P => [x + dx * Math.cos(turn) - dy * Math.sin(turn), y + dx * Math.sin(turn) + dy * Math.cos(turn)];
    return { face: area(through([q(-w * 0.5, 0), q(-w * 0.12, -h * 0.55), q(w * 0.6, 0), q(-w * 0.12, h * 0.55), q(-w * 0.5, 0)], 5)), keel: brush([q(-w * 0.42, 0), q(w * 0.1, -h * 0.05), q(w * 0.58, 0)], 2.6, r, { n: 4 }), rim: brush([q(-w * 0.12, -h * 0.55), q(w * 0.6, 0), q(-w * 0.12, h * 0.55)], 2.4, r, { n: 4 }) };
  };
  let face = "", rim = "";
  const lay = (x0: number, x1: number, n: number, v: (x: number) => number, w: number, h: number) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * i) / (n - 1), k = 1 - 0.45 * (i / (n - 1)), p = fr.on(x, v(x)), q = fr.on(x + 8, v(x + 8));
      const s = plate(p[0], p[1], w * k * (0.92 + r() * 0.16), h * k * (0.92 + r() * 0.16), Math.atan2(q[1] - p[1], 8));
      face += s.face;
      rim += s.keel + s.rim;
    }
  };
  lay(222, 780, 33, () => 0.12, 21, 25);
  lay(236, 566, 11, () => 0.8, 30, 17);
  out.push({ d: face, c: "blush", a: 0.95 }, { d: rim, c: "ink", a: 0.72 });
  // along the back they stand up like a saw
  let saw = "", edge = "";
  for (let i = 0; i < 13; i++) {
    const x = 196 + i * 36.5, k = 0.7 + 0.5 * Math.sin((Math.PI * (i + 2)) / 15), y = fr.T(x), h = 17 * k;
    const p: P[] = [[x - 15 * k, fr.T(x - 15 * k) + 3], [x + 2, y - h * 0.62], [x + 17 * k, y - h], [x + 19 * k, fr.T(x + 19 * k) + 4]];
    saw += area([...through(p, 4), [x, y + 9]]);
    edge += brush(p, 3.6, r, { n: 4 });
  }
  out.push({ d: saw, c: "blush", a: 1 }, { d: edge, c: "ink", a: 0.88 });
  out.push({ d: lateral(b, fr, () => 0.12, r, 17, 1.6), c: "white", a: 0.4 });
  // the head: bony plates meeting in seams, the gill cover, a small eye
  out.push({ d: area(through([[150, -40], [196, -46], [214, 0], [200, 44], [156, 36], [140, 0]], 6)), c: "blush", a: 0.36 });
  out.push({ d: brush([[158, -46], [202, -38], [216, 4], [202, 48], [160, 48]], 5.6, r) + brush([[60, -18], [104, -26], [150, -30], [198, -46]], 2.8, r) + brush([[132, -44], [146, -12], [136, 20]], 3, r) + brush([[20, 2], [70, -4], [118, 4]], 2.4, r) + brush([[166, -22], [184, 4], [178, 28]], 2.6, r), c: "ink", a: 0.78 });
  let pits = "";
  for (let i = 0; i < 26; i++) pits += disc(18 + r() * 100, 8 + r() * 16, 0.9 + r());
  out.push({ d: pits, c: "ink", a: 0.5 });
  // four barbels before the mouth, which hangs under the head
  out.push({ d: [66, 73, 80, 87].map((x, i) => brush([[x, 28], [x - 3 - i, 46], [x + 4, 64 + (i % 2) * 5]], 3.4, r, { n: 5, lift: 0.7 })).join("") + brush([[106, 35], [122, 50], [142, 46]], 6, r), c: "ink", a: 0.86 });
  eye(104, -8, 6.6, out, r);
  fin({ base: [[214, 42], [226, 62]], edge: [[352, 88], [330, 112], [254, 104]], rays: 10, bow: -0.05, a: 0.62, w: 3, ink: 0.62 }, r, out);
  contour(b, r, out, 6.6);
  return { tints: { paper: "#e9dfc4", wash: "#8f8a70", back: "#4d4c40", blush: "#cfc09a", fin: "#7d7860", mark: "#3a382d", ink: "#1b1a15", iris: "#cdb67a", white: "#fbf5e2" }, shapes: out };
};

/** 江豚: blunt and smooth, no beak and no back fin, the mouth turned up at its corner */
const porpoise = (r: () => number): Drawn => {
  const b: Body = { gill: 200, sl: 884, top: [[10, 18], [11, -12], [24, -44], [58, -70], [112, -84], [170, -88], [250, -98], [350, -104], [460, -98], [580, -80], [700, -56], [800, -32], [884, -13]], bot: [[10, 20], [26, 38], [66, 52], [140, 74], [240, 94], [350, 101], [470, 93], [590, 73], [700, 49], [800, 27], [884, 13]] };
  const fr = frame(b), out: Shape[] = [];
  // the flukes lie flat, so one sees them edge-on and a little from above
  const far = area(through([[872, -8], [918, -34], [966, -70], [990, -76], [968, -40], [930, -8], [896, 6]], 8)), near = area(through([[868, 4], [916, 6], [962, 34], [1000, 74], [952, 62], [908, 36], [872, 18]], 8));
  out.push({ d: far + near, c: "back", a: 1 }, { d: near, c: "wash", a: 0.4 });
  out.push({ d: brush([[874, -10], [920, -36], [990, -76]], 5, r) + brush([[990, -76], [950, -22], [902, 6]], 3.6, r) + brush([[872, 4], [930, 10], [1000, 74]], 4, r) + brush([[1000, 74], [936, 54], [872, 19]], 5, r), c: "ink", a: 0.9 });
  out.push({ d: hull(fr, b), c: "paper", a: 1 });
  out.push({ d: wash(fr, 11, 905, 0.6, r, 0.06), c: "wash", a: 0.9 }, { d: wash(fr, 11, 905, 0.02, r, 0.07), c: "back", a: 0.55 }, { d: wash(fr, 60, 905, -0.66, r, 0.04), c: "mark", a: 0.4 });
  // light along the shoulder, dragged with a dry brush
  let light = "";
  for (let i = 0; i < 46; i++) {
    const x = 90 + r() * 640, v = -0.5 + r() * 0.42, a = fr.on(x, v), e = fr.on(x + 30 + r() * 80, v + (r() - 0.5) * 0.03);
    light += nick(e, mix(a, e, 0.5), a, 1.2 + r() * 2.2);
  }
  out.push({ d: light, c: "white", a: 0.34 });
  // the low ridge that stands where a fin would be
  let ridge = "";
  for (let i = 0; i < 34; i++) {
    const x = 430 + i * 11.5;
    ridge += disc(x, fr.T(x) + 5 + r() * 2.4, 1.2 + r());
  }
  out.push({ d: brush([[414, fr.T(414) + 9], [600, fr.T(600) + 9], [830, fr.T(830) + 7]], 3, r) + ridge, c: "ink", a: 0.42 });
  out.push({ d: brush([[10, 20], [34, 27], [66, 25], [92, 13]], 5, r, { land: 0.06, lift: 0.5 }) + brush([[134, -76], [146, -82], [158, -81]], 5, r), c: "ink", a: 0.86 });
  out.push({ d: disc(104, -6, 6.2, 5.4), c: "ink", a: 1 }, { d: disc(102, -7.6, 1.6), c: "white", a: 0.8 }, { d: brush([[92, -12], [104, -16], [117, -9]], 2.6, r), c: "ink", a: 0.6 });
  const flip = area(through([[226, 56], [252, 78], [290, 128], [340, 170], [384, 184], [370, 150], [336, 100], [296, 62], [256, 46], [226, 56]], 7));
  out.push({ d: flip, c: "back", a: 1 }, { d: flip, c: "wash", a: 0.24 }, { d: brush([[228, 58], [256, 82], [294, 132], [384, 185]], 6, r) + brush([[384, 184], [362, 136], [308, 72], [262, 46]], 4.4, r) + brush([[264, 68], [308, 112], [350, 156]], 2.4, r), c: "ink", a: 0.86 });
  contour(b, r, out, 7);
  return { tints: { paper: "#b3bab2", wash: "#87918f", back: "#5b6769", blush: "#b9b3a4", fin: "#6a7675", mark: "#3b4649", ink: "#171b1b", iris: "#c9cbb8", white: "#eef0e4" }, shapes: out };
};

/** planks: strakes laid along a hull between two lines, each its own shade, with nails and seams */
function planks(on: (t: number, v: number) => P, rows: number, r: () => number, out: Shape[], butt: number) {
  for (let k = 0; k < rows; k++) {
    const a = k / rows, z = (k + 1) / rows, edge = (v: number) => Array.from({ length: 19 }, (_, i) => on(i / 18, v));
    out.push({ d: area([...edge(a), ...edge(z).reverse()]), c: k % 2 ? "wash" : "blush", a: 0.28 + r() * 0.34 });
    let grain = "", nails = "";
    for (let i = 0; i < 26; i++) {
      const t = r() * 0.9, v = a + (z - a) * (0.14 + r() * 0.72), l = 0.03 + r() * 0.09;
      grain += nick(on(t, v), on(t + l / 2, v + (r() - 0.5) * 0.02), on(t + l, v), 1.4 + r() * 1.6);
    }
    for (let i = 0; i < 15; i++) {
      const p = on(0.05 + i * 0.064 + r() * 0.012, z - 0.045);
      nails += disc(p[0], p[1], 2 + r() * 0.8);
    }
    out.push({ d: grain, c: "ink", a: 0.3 }, { d: nails, c: "ink", a: 0.6 });
    if (k) out.push({ d: brush(edge(a), 4, r, { land: 0.04, lift: 0.06, n: 3 }), c: "ink", a: 0.8 });
    const t = (butt + k * 0.37) % 0.8 + 0.1;
    out.push({ d: brush([on(t, a), on(t + 0.003, (a + z) / 2), on(t, z)], 3, r, { n: 4 }), c: "ink", a: 0.7 });
  }
}
const WOOD = { paper: "#b08a5c", wash: "#7a5c3c", back: "#4c3a28", blush: "#c79f6b", fin: "#b9a06c", mark: "#8d7a4e", ink: "#201911", iris: "#d8c48e", white: "#efe0b8" };

/** a small river boat, its bow to the left, a mat roof amidships */
const boat = (r: () => number): Drawn => {
  const out: Shape[] = [];
  const top = through([[-14, -86], [90, -34], [260, 12], [480, 30], [700, 16], [880, -28], [1004, -84]], 12), low = through([[34, -14], [110, 74], [240, 128], [470, 146], [720, 136], [880, 84], [974, 0]], 12);
  const pick = (c: P[], t: number) => c[Math.min(c.length - 1, Math.max(0, Math.round(t * (c.length - 1))))];
  const on = (t: number, v: number): P => mix(pick(top, t), pick(low, t), v);
  const far = through([[-14, -86], [110, -72], [280, -44], [480, -34], [690, -42], [880, -70], [1004, -84]], 12);
  // inside, in shadow: ribs, thwarts, the far side
  out.push({ d: area([...far, ...[...top].reverse()]), c: "back", a: 1 });
  let ribs = "";
  for (let i = 1; i < 17; i++) ribs += brush([pick(far, i / 17), mix(pick(far, i / 17), pick(top, i / 17), 0.96)], 6, r, { n: 4, lift: 0.1 });
  out.push({ d: ribs, c: "wash", a: 0.9 }, { d: brush(far.filter((_, i) => i % 6 === 0), 9, r, { land: 0.05, lift: 0.05, n: 4 }), c: "blush", a: 0.9 });
  for (const x of [0.2, 0.8]) out.push({ d: area([pick(far, x), pick(far, x + 0.035), pick(top, x + 0.05), pick(top, x + 0.012)]), c: "blush", a: 0.95 });
  // the mat roof, bent over bamboo hoops
  const hoop = (x: number, k: number): P[] => through([[x - 6, 10], [x - 8, -60 * k], [x + 12, -128 * k], [x + 46, -168 * k], [x + 84, -176 * k]], 8);
  const A = hoop(300, 1), Z = hoop(592, 1.02);
  const roof = area([...A, ...[...Z].reverse()]);
  out.push({ d: area([...through([[676, -180], [706, -160], [722, -100], [722, -20], [716, 6]], 8), [590, 14], ...Z]), c: "back", a: 1 }, { d: roof, c: "fin", a: 1 });
  let weave = "", dark = "";
  for (let i = 0; i <= 30; i++)
    for (let j = 0; j < 15; j++) {
      const u = i / 30, v = j / 15, q = (a: number, b: number): P => mix(A[Math.min(A.length - 1, Math.round(b * (A.length - 1)))], Z[Math.min(Z.length - 1, Math.round(b * (Z.length - 1)))], a);
      if (r() < 0.1) continue;
      const p = q(u, v), e = q(Math.min(1, u + 0.03), Math.min(1, v + 0.065));
      if ((i + j) % 2) weave += nick(p, mix(p, e, 0.5), e, 4 + r() * 2);
      else dark += nick([p[0] + 5, p[1]], [p[0], p[1] - 4], [e[0] - 5, e[1]], 2.4 + r());
    }
  out.push({ d: weave, c: "white", a: 0.42 }, { d: dark, c: "ink", a: 0.5 });
  let hoops = "";
  for (const u of [0, 0.34, 0.67, 1]) hoops += brush(A.map((p, i) => mix(p, Z[i], u)).filter((_, i) => i % 4 === 0), u % 1 ? 5 : 9, r, { land: 0.04, lift: 0.05, n: 5 });
  out.push({ d: hoops + brush([A[A.length - 1], mix(A[A.length - 1], Z[Z.length - 1], 0.5), Z[Z.length - 1]], 7, r, { n: 6 }) + brush([[676, -180], [706, -160], [722, -100], [722, -20], [716, 6]], 7, r), c: "ink", a: 0.9 });
  // the near side
  const hull = area([...top, ...[...low].reverse()]);
  out.push({ d: hull, c: "paper", a: 1 });
  planks(on, 4, r, out, 0.21);
  out.push({ d: area([...Array.from({ length: 25 }, (_, i) => on(i / 24, 0.74 + 0.05 * Math.sin(i * 1.3))), ...Array.from({ length: 25 }, (_, i) => on(1 - i / 24, 1))]), c: "back", a: 0.42 });
  out.push({ d: brush(top.filter((_, i) => i % 6 === 0), 15, r, { land: 0.04, lift: 0.04, low: 0.5, n: 5 }), c: "blush", a: 1 }, { d: brush(top.filter((_, i) => i % 6 === 0).map(([x, y]) => [x, y + 9] as P), 5, r, { land: 0.04, lift: 0.04, n: 5 }) + brush(top.filter((_, i) => i % 6 === 0).map(([x, y]) => [x, y - 8] as P), 4, r, { land: 0.04, lift: 0.04, n: 5 }) + brush(low.filter((_, i) => i % 6 === 0), 10, r, { land: 0.05, lift: 0.05, n: 5 }) + brush([[-14, -86], [4, -44], [36, -10]], 10, r) + brush([[1004, -84], [996, -40], [972, 2]], 9, r), c: "ink", a: 0.94 });
  // an oar shipped along the side, with its rope
  out.push({ d: brush([[60, -92], [420, -14], [930, 58]], 11, r, { land: 0.02, lift: 0.04, low: 0.7 }), c: "ink", a: 0.92 }, { d: brush([[62, -93], [420, -15.5], [926, 56]], 6, r, { land: 0.02, lift: 0.04, low: 0.7 }), c: "blush", a: 1 }, { d: area(through([[884, 40], [952, 42], [1010, 62], [1012, 78], [950, 76], [884, 62]], 5)), c: "blush", a: 1 }, { d: brush([[884, 40], [952, 42], [1010, 62], [1012, 78], [950, 76], [884, 62]], 4.4, r), c: "ink", a: 0.9 });
  return { tints: WOOD, shapes: out };
};

/** another, turned keel up on two baulks */
const turned = (r: () => number): Drawn => {
  const out: Shape[] = [];
  for (const x of [230, 742]) out.push({ d: blot(x, 142, 44, 17, r, 0, 8), c: "back", a: 1 }, { d: brush([[x - 42, 138], [x, 128], [x + 42, 138]], 5, r), c: "ink", a: 0.8 });
  const top = through([[4, 98], [70, 26], [200, -34], [360, -62], [560, -66], [750, -44], [890, 6], [992, 84]], 12), low = through([[4, 98], [120, 106], [300, 124], [500, 130], [700, 124], [870, 108], [992, 84]], 14);
  const pick = (c: P[], t: number) => c[Math.min(c.length - 1, Math.max(0, Math.round(t * (c.length - 1))))];
  const on = (t: number, v: number): P => mix(pick(top, t), pick(low, t), v);
  out.push({ d: area([...top, ...[...low].reverse()]), c: "paper", a: 1 });
  planks(on, 5, r, out, 0.4);
  // pale patches where the oil has worn off, and new caulking along two seams
  let worn = "";
  for (let i = 0; i < 16; i++) {
    const p = on(0.08 + r() * 0.84, 0.1 + r() * 0.8);
    worn += blot(p[0], p[1], 14 + r() * 34, 3 + r() * 6, r);
  }
  out.push({ d: worn, c: "white", a: 0.3 }, { d: brush(Array.from({ length: 9 }, (_, i) => on(0.1 + i * 0.06, 0.4)), 7, r) + brush(Array.from({ length: 7 }, (_, i) => on(0.5 + i * 0.06, 0.6)), 7, r), c: "white", a: 0.66 });
  out.push({ d: brush(top.filter((_, i) => i % 6 === 0), 13, r, { land: 0.05, lift: 0.05, n: 5 }) + brush(low.filter((_, i) => i % 7 === 0), 11, r, { land: 0.05, lift: 0.05, n: 5 }) + brush([[60, 104], [300, 132], [520, 140], [760, 130], [930, 104]], 5, r), c: "ink", a: 0.94 });
  return { tints: WOOD, shapes: out };
};

const SET = { sturgeon, porpoise, boat, turned };
export const GUESTS = Object.keys(SET) as Guest[];
export const drawGuest = (id: Guest, seed = 5): Drawn => SET[id](seeded(seed * 97 + id.length));
