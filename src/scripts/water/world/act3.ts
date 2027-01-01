/** The last three sets: the planet by night; a hall in the desert beside a hall by a cold sea; and two halls of one
    megawatt each with their year's water standing in two tanks, where the reader turns the knob. */
import { World, type Puff, type Renderer } from "../engine";
import { C, E, Geo, M, conifer, day, flow, frame, hall, hex, house, mix3, motes, move, night, person, pipe, place, plume, pylon, rack, rng, smoothPath, streaks, wires, type Scene, type State, type V3 } from "./kit";
import { fanBlades, towerCell } from "./act1";
import { studio, sweep } from "./micro";
import { earthTexture, onGlobe } from "../planet";
import { fbm, smooth } from "../geo";

// ---------------------------------------------------------------- the planet (radius 100)
export const PLACES = { virginia: [39.0, -77.5], arizona: [33.45, -112.35], dalles: [45.6, -121.2], ireland: [53.35, -7.5], hamina: [60.57, 27.2] } as const;

export const earth: Scene = {
  id: "earth",
  world: "earth",
  wipe: 1,
  focus: { mark: "arizona", of: "from" },
  edge: [0.5, 1.2, 2.6],
  build(r) {
    r.setEarth(earthTexture());
    const w = new World();
    w.lo = [-110, -110, -110]; w.hi = [110, 110, 110];
    w.globe = true;
    const g = new Geo();
    g.ball([0, 0, 0], 100, 192, 128, [1, 1, 1], M.earth);
    r.batch(w, g, [place([0, 0, 0])], "solid", false);
    const air = new Geo();
    air.ball([0, 0, 0], 104.2, 128, 80, [1, 1, 1], M.air);
    r.batch(w, air, [place([0, 0, 0])], "glass", false);
    for (const [name, [lat, lon]] of Object.entries(PLACES)) {
      const a = onGlobe(lat, lon, 100), b = onGlobe(lat, lon, name === "virginia" ? 114 : 110);
      flow(r, w, [a, b], 0.55, name === "hamina" || name === "ireland" ? E.cold : E.power, { dash: 3.5, speed: 0.9, bright: 1.2 });
      const tip = new Geo();
      tip.ball(b, 1.1, 14, 10, name === "hamina" || name === "ireland" ? E.cold : E.power, M.glow);
      r.batch(w, tip, [place([0, 0, 0])], "solid", false);
      w.marks[name] = b;
    }
    return w;
  },
  look: () => night({ sun: onGlobe(8, 142, 1), sunCol: [2.5, 2.4, 2.25], sky: [0, 0, 0], gnd: [0, 0, 0], fog: [0, 0, 0], fogP: [0, 0, 0, 0], stars: 2, clouds: 0, ao: [0, 1], rays: 0, exposure: 1.0, glow: 0.32, thresh: 1.3, vignette: 0.22, lift: [0, 0, 0.002], contrast: 1.16, sat: 1.15 }),
  cam(p, a) {
    const m = move([
      [0, onGlobe(26, -110, 178), onGlobe(44, -101, 92), 40],
      [0.3, onGlobe(34, -98, 322), [0, 0, 0], 33],
      [0.64, onGlobe(42, -22, 318), [0, 0, 0], 33],
      [1, onGlobe(32, 6, 400), [0, 0, 0], 32],
    ], p, false);
    return frame(m, a, 1, 4000, { ox: 0.24, oy: 0.24, tall: 2.3 });
  },
};

/** a flat-topped hill with its beds showing */
function mesa(g: Geo, at: V3, w: number, h: number, seed: number) {
  const rows: V3[][] = [];
  const prof: [number, number][] = [[1.55, 0], [1.05, 0.18], [0.86, 0.34], [0.84, 0.52], [0.72, 0.56], [0.7, 0.74], [0.64, 0.78], [0.62, 0.97], [0.56, 1], [0.01, 1.02]];
  for (const [r, y] of prof)
    rows.push(Array.from({ length: 57 }, (_, i) => {
      const a = (i / 56) * Math.PI * 2;
      const k = 0.78 + 0.44 * fbm(Math.cos(a) * 3 + seed * 9, Math.sin(a) * 3 + y * 1.6, 4, seed);
      return [at[0] + Math.cos(a) * w * 0.5 * r * k, at[1] + y * h, at[2] + Math.sin(a) * w * 0.5 * r * k] as V3;
    }));
  g.surface(rows, (p) => (Math.floor((p[1] / h) * 9) % 3 === 0 ? hex("#a8603e") : Math.floor((p[1] / h) * 9) % 3 === 1 ? hex("#c4825a") : hex("#d29a6a")), M.sand, true);
}

// ---------------------------------------------------------------- the desert and the cold sea (metres)
const FAN_Y = 3.55;
function saguaro(g: Geo, x: number, z: number, s: number) {
  const c = hex("#5c7d46");
  const limb = (pts: V3[], r: number) => g.tube(smoothPath(pts, 6), r * s, 10, c, M.foliage);
  limb([[x, 0, z], [x, 4.6 * s, z]], 0.34);
  g.ball([x, 4.6 * s, z], 0.34 * s, 10, 8, c, M.foliage);
  limb([[x, 2.0 * s, z], [x - 0.9 * s, 2.3 * s, z], [x - 1.0 * s, 3.6 * s, z]], 0.22);
  g.ball([x - 1.0 * s, 3.6 * s, z], 0.22 * s, 8, 6, c, M.foliage);
  limb([[x, 2.7 * s, z], [x + 0.85 * s, 2.95 * s, z], [x + 0.95 * s, 3.9 * s, z]], 0.2);
  g.ball([x + 0.95 * s, 3.9 * s, z], 0.2 * s, 8, 6, c, M.foliage);
}

export const twins: Scene = {
  id: "twins",
  world: "twins",
  wipe: 4,
  edge: [0.9, 1.2, 2.0],
  build(r) {
    const w = new World();
    w.lo = [-78, -4, -55]; w.hi = [88, 30, 55];
    w.psoft = 2;
    w.mirrorY = -1.45;
    const R = rng(91);
    const g = new Geo();
    // ---- the desert half
    const dune = (x: number, z: number) => (fbm(x / 17, z / 17, 4, 2) - 0.45) * 5 * smooth(22, 55, Math.hypot(x + 32, (z - 6) * 1.2)) * smooth(1, 14, -x);
    g.ground(-240, -0.35, -200, 120, 150, 180, dune, () => hex("#d2a36a"), M.sand);
    g.box([-30, 0.05, 6], [44, 0.1, 44], hex("#a89a84"), M.concrete);
    hall(g, [-30, 0, -8], 30, 9, 22, { band: C.orange });
    const fans: V3[] = [];
    for (const z of [10, 17, 24])
      for (let x = -46; x <= -16; x += 10) {
        for (const [dx, dz] of [[-3.8, -2], [3.8, -2], [-3.8, 2], [3.8, 2]]) g.box([x + dx, 1.1, z + dz], [0.22, 2.2, 0.22], C.steel, M.metal, 0.03);
        g.box([x, 2.7, z], [8.4, 1.1, 4.8], hex("#c7c9c4"), M.paint, 0.12);
        for (let k = -3.9; k <= 3.9; k += 0.26) g.box([x + k, 2.7, z + 2.42], [0.09, 0.95, 0.05], C.dark, M.metal);
        for (const dx of [-2.1, 2.1]) {
          g.cyl([x + dx, 3.25, z], [x + dx, 3.75, z], 1.75, 1.7, 26, hex("#b9bcb8"), M.paint, false);
          g.cyl([x + dx, 3.25, z], [x + dx, 3.3, z], 1.66, 1.66, 26, C.black, M.matte);
          fans.push([x + dx, FAN_Y, z]);
        }
        pipe(g, [[x - 4.3, 2.4, z], [x - 5, 1.2, z], [x - 5, 1.2, z - 3]], 0.22, hex("#8a4f36"));
      }
    w.parts.fans = fans;
    for (const [x, z, s] of [[-62, 22, 1.3], [-70, -4, 1], [-57, 38, 0.9], [-8, 36, 1.1], [-78, 30, 1.2], [-52, -34, 1.4], [-10, -36, 0.9], [-92, 6, 1.5]]) saguaro(g, x, z, s);
    for (let i = 0; i < 240; i++) {
      const x = -130 + R() * 126, z = -80 + R() * 150;
      if (Math.hypot(x + 30, z - 6) < 30) continue;
      g.ball([x, dune(x, z), z], [0.3 + R() * 1.1, 0.25 + R() * 0.5, 0.3 + R() * 1.1], 7, 5, mix3(hex("#8a6a4a"), hex("#b8906a"), R()), M.sand);
      if (R() < 0.5) g.ball([x + 1.6, dune(x + 1.6, z) + 0.2, z], [0.55, 0.45, 0.55], 7, 5, hex("#77804f"), M.foliage);
    }
    // mesas far off
    for (const [x, z, wx, hgt, seed] of [[-150, -150, 70, 26, 1], [-70, -175, 46, 34, 2], [-16, -190, 40, 20, 3], [-210, -90, 50, 30, 4]]) mesa(g, [x, 0, z], wx, hgt, seed);
    // ---- the coast
    g.ground(0.35, 240, -200, 13, 130, 120, (x, z) => (fbm(x / 23, z / 23, 4, 4) - 0.45) * 4 * smooth(24, 50, Math.hypot(x - 40, z + 4)) - 3.6 * smooth(8, 14, z), () => [0.76, 0.79, 0.84], M.snow);
    g.box([30, 0.02, 1], [40, 0.08, 20], hex("#8f9296"), M.concrete);
    for (let i = 0; i < 260; i++) {
      const x = 2 + R() * 150, z = 10.5 + R() * 4.5;
      g.ball([x, -0.7 - R() * 0.9, z], [0.5 + R() * 1.4, 0.5 + R() * 0.8, 0.5 + R() * 1.4], 7, 5, mix3(hex("#454a50"), hex("#6d737b"), R()), M.matte);
    }
    hall(g, [30, 0, -8], 30, 9, 22, { band: C.teal });
    // sea water in, sea water back out, and the heat carried off to the houses
    pipe(g, [[22, 2.4, 3.4], [22, 2.4, 8], [22, 0.6, 13], [21, -2.6, 20], [21, -3.4, 30]], 0.85, hex("#2f6a5e"), { every: 3.6 });
    pipe(g, [[37, 2.4, 3.4], [37, 2.4, 9], [38, 0.4, 13], [40, -2.6, 19], [44, -3.2, 26]], 0.7, hex("#8a4a36"), { every: 3.2 });
    g.box([29, 1.6, 5.6], [8, 3.2, 4], hex("#d8dcd8"), M.window, 0.2);
    for (const x of [26, 29, 32]) g.cyl([x, 3.2, 5.6], [x, 4.0, 5.6], 0.8, 0.8, 18, C.steel, M.metal);
    pipe(g, [[45.2, 3.2, -6], [50, 3.2, -6], [53, 1.2, -3], [60, 1.2, -1], [80, 1.2, -2]], 0.42, hex("#a5452e"), { every: 4 });
    for (let x = 52; x < 82; x += 5) g.box([x, 0.5, -1.4], [0.4, 1.1, 0.7], C.concrete, M.concrete, 0.05);
    for (const [x, z] of [[24, 9.5], [34, 9.5]]) person(g, [x, 0.05, z], C.orange, 1.8, C.yellow);
    r.batch(w, g);
    // houses under snow
    const snowRoof = (h: Geo) => {
      for (let i = 0; i < h.n; i++) {
        const q = i * 11;
        if (h.v[q + 4] > 0.3 && h.v[q + 1] > 2.5) { h.v[q + 6] = 0.78; h.v[q + 7] = 0.81; h.v[q + 8] = 0.86; h.v[q + 9] = M.snow; }
      }
      return h;
    };
    const homes: number[][][] = [[], [], []];
    [[58, -10, 0], [68, -12, 0.15], [78, -9, -0.1], [58, 6.5, 3.2], [69, 5.5, 3.0], [80, 6, 3.3], [63, -24, 0.3], [76, -26, -0.2], [90, -16, 0.4], [92, 2, 3.0]].forEach(([x, z, yaw], i) => homes[i % 3].push(place([x, 0, z], yaw, 0.82)));
    [7, 14, 23].forEach((s, i) => r.batch(w, snowRoof(house(s)), homes[i]));
    const pines: number[][] = [];
    for (let i = 0; i < 1500 && pines.length < 560; i++) {
      const x = 3 + R() * 190, z = -130 + R() * 138;
      if (Math.hypot(x - 32, z + 6) < 30 || (x > 50 && x < 96 && z > -32 && z < 12)) continue;
      pines.push(place([x, (fbm(x / 23, z / 23, 4, 4) - 0.45) * 4 * smooth(24, 50, Math.hypot(x - 40, z + 4)) - 0.3, z], R() * 6, 4 + R() * 6, [1.25, 1.3, 1.45]));
    }
    r.batch(w, conifer(12), pines);
    // ---- the lines that feed them: thick with pulses in the desert, thinner by the sea
    const mast = new Geo();
    const ends = pylon(mast, 26);
    const spotsA: [V3, number][] = [[[-100, 0, -62], 0.9], [[-66, 0, -26], 0.9]];
    const spotsB: [V3, number][] = [[[92, 0, -62], -0.9], [[58, 0, -34], -0.9]];
    r.batch(w, mast, [...spotsA, ...spotsB].map(([p, yaw]) => place(p, yaw)));
    const wg = new Geo();
    const la = wires(wg, spotsA, ends, 0.1, 2.4), lb = wires(wg, spotsB, ends, 0.1, 2.4);
    for (let i = 0; i < 3; i++) {
      wg.tube(smoothPath([[-66 - 3 + i * 3, 20, -26], [-55, 13, -19 + i], [-45, 9.8, -10 + i * 2]], 10), 0.1, 4, C.dark, M.metal, false);
      wg.tube(smoothPath([[58 - 3 + i * 3, 20, -34], [52, 13, -22 + i], [45, 9.8, -12 + i * 2]], 10), 0.1, 4, C.dark, M.metal, false);
    }
    r.batch(w, wg, [place([0, 0, 0])], "solid", false);
    const pa: any[] = [], pb: any[] = [];
    la.forEach((l, i) => pa.push(...streaks(l, E.power, 16, 0.3, 0.9, 70 + i)));
    lb.forEach((l, i) => pb.push(...streaks(l, E.power, 8, 0.26, 0.6, 130 + i)));
    for (let i = 0; i < 3; i++) {
      pa.push(...streaks(smoothPath([[-69 + i * 3, 20, -26], [-55, 13, -19 + i], [-45, 9.8, -10 + i * 2]], 10), E.power, 14, 0.32, 1.1, 200 + i));
      pb.push(...streaks(smoothPath([[55 + i * 3, 20, -34], [52, 13, -22 + i], [45, 9.8, -12 + i * 2]], 10), E.power, 7, 0.28, 0.7, 230 + i));
    }
    r.puffs(w, pa);
    r.puffs(w, pb);
    // flows in the pipes
    flow(r, w, smoothPath([[21, -3.4, 30], [21, -2.6, 20], [22, 0.6, 13], [22, 2.4, 8], [22, 2.4, 3.4]].map(([x, y, z]) => [x, y + 0.95, z] as V3), 10), 0.22, E.cold, { dash: 3, speed: 0.8 });
    flow(r, w, smoothPath([[37, 2.4, 3.4], [37, 2.4, 9], [38, 0.4, 13], [40, -2.6, 19], [44, -3.2, 26]].map(([x, y, z]) => [x, y + 0.8, z] as V3), 10), 0.2, E.warm, { dash: 3, speed: 0.7 });
    flow(r, w, smoothPath([[45.2, 3.75, -6], [50, 3.75, -6], [53, 1.75, -3], [60, 1.75, -1], [80, 1.75, -2]], 10), 0.16, E.warm, { dash: 2.6, speed: 0.9 });
    // the sea
    const sea = new Geo();
    sea.ground(0.35, 700, 9, 500, 110, 80, () => -1.45, () => C.deep, M.water);
    r.batch(w, sea, [place([0, 0, 0], 0, 1, [1, 1, 1], [0, 0, 0.22, 0.9])], "water", false);
    // the line between the two
    const split = new Geo();
    split.box([0, 0.25, -46], [1.1, 0.9, 132], C.dark, M.paint, 0.12);
    split.box([0, 0.74, -46], [0.16, 0.06, 132], [1.5, 1.5, 1.5], M.glow);
    r.batch(w, split, [place([0, 0, 0])], "solid", false);
    w.parts.blades = r.batch(w, fanBlades(), fans.map((f) => place(f, 0, 1.1)), "solid", false);
    r.puffs(w, motes([-31, 7, 17], [34, 6, 20], 150, 0.09, [1.6, 0.8, 0.3], 14));
    const snowfall: any[] = [];
    for (let i = 0; i < 700; i++) snowfall.push({ a: [2 + R() * 90, 3 + R() * 22, -40 + R() * 70], b: [0, 0, 0], c: [2.5, 2.5, 2.5], col: [0.85, 0.9, 1.0], phase: R(), size: 0.05 + R() * 0.05, speed: 0.05 + R() * 0.05, kind: 2 });
    r.puffs(w, snowfall);
    const vapour: Puff[] = [];
    for (const x of [26, 29, 32]) plume(vapour, [x, 4.2, 5.6], 12, 6, 0.6, [2.5, 0, -1], Math.round(x), 0.09);
    r.puffs(w, vapour);
    w.lamps = [
      { p: [-30, 8, 8], s: 40, c: [1.0, 0.72, 0.4] },
      { p: [30, 8, 8], s: 40, c: [0.75, 0.86, 1.0] },
      { p: [68, 4, 0], s: 30, c: [1.0, 0.7, 0.36] },
    ];
    w.marks = { desert: [-30, 11, -2], dry: [-36, 4.5, 24], feed: [-55, 14, -19], coast: [30, 11, -2], intake: [21.5, 2.2, 13], outfall: [39, 1.2, 14], heat: [62, 3.4, -1] };
    return w;
  },
  look: (n) =>
    n
      ? night({ sun: [-0.3, 0.55, 0.5], fogP: [0.0021, 0.03, 0, 0.6], ao: [0.85, 1.1], glow: 1.1, exposure: 1.45 })
      : day({ sun: [-0.72, 0.44, 0.34], sunCol: [3.9, 3.1, 2.25], fogP: [0.0021, 0.03, 0, 1.1], ao: [0.95, 1.1], rays: 0.3 }),
  cam(p, a) {
    const m = move([
      [0, [-70, 9, 52], [-32, 4, 10], 40],
      [0.3, [-52, 30, 70], [-28, 3, 2], 36],
      [0.6, [6, 11, 46], [30, 2, 6], 42],
      [0.8, [54, 16, 40], [50, 3, -3], 40],
      [1, [2, 66, 124], [2, 0, -6], 36],
    ], p, false);
    return frame(m, a, 1, 1800, { ox: 0.2, oy: 0.28 });
  },
  tick(r, w, _p, t) {
    r.update(w, w.parts.blades, (w.parts.fans as V3[]).map((f, i) => place(f, t * 7 + i, 1.1)), false);
  },
};

// ---------------------------------------------------------------- one megawatt, two ways (metres, on the studio floor)
export const IT_KWH = 8_760_000;
/** a year's water in thousands of cubic metres: [at the site, at generation] */
export const year = (pue: number, site: number, grid: number): [number, number] => [(IT_KWH * site) / 1e6, (IT_KWH * pue * grid) / 1e6];
export const SCALE = 1 / 10.5; // metres of tank to a thousand cubic metres

export const duel: Scene = {
  id: "duel",
  world: "duel",
  wipe: 8,
  edge: [0.5, 1.6, 2.2],
  build(r) {
    const w = new World();
    w.lo = [-16, -1, -12]; w.hi = [16, 16, 8];
    w.psoft = 0.6;
    const g = new Geo();
    const glass = new Geo();
    for (const [i, x] of [-5.0, 5.0].entries()) {
      g.box([x, 0.2, 0], [5.0, 0.4, 5.0], hex("#3a3f47"), M.metal, 0.08);
      for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) g.box([x + dx, 6.4, dz], [0.09, 12, 0.09], C.steel, M.metal, 0.02);
      for (const dz of [-2.2, 2.2]) g.box([x, 12.4, dz], [4.5, 0.09, 0.09], C.steel, M.metal, 0.02);
      for (const dx of [-2.2, 2.2]) g.box([x + dx, 12.4, 0], [0.09, 0.09, 4.5], C.steel, M.metal, 0.02);
      for (let h = 1; h <= 11; h++) g.box([x - 2.2, 0.4 + h, 2.21], [h % 5 === 0 ? 0.75 : 0.4, 0.035, 0.035], C.steel, M.metal);
      glass.box([x, 6.4, 0], [4.42, 12.0, 4.42], hex("#bcd8e6"), M.glass, 0.04);
      // the hall behind each: a rank of racks, then the way it sheds its heat
      for (let k = 0; k < 5; k++) rack(g, [x - 1.35 + k * 0.66, 0, -5.4], 0, 300 + i * 10 + k);
      if (i === 0) {
        for (const dx of [-1.2, 1.2]) {
          for (const [ax, az] of [[-0.9, -0.7], [0.9, -0.7], [-0.9, 0.7], [0.9, 0.7]]) g.box([x + dx + ax, 1.4, -8.4 + az], [0.1, 2.8, 0.1], C.steel, M.metal);
          g.box([x + dx, 3.1, -8.4], [2.1, 0.55, 1.7], hex("#c7c9c4"), M.paint, 0.06);
          g.cyl([x + dx, 3.35, -8.4], [x + dx, 3.62, -8.4], 0.8, 0.78, 24, hex("#b9bcb8"), M.paint, false);
          g.cyl([x + dx, 3.35, -8.4], [x + dx, 3.4, -8.4], 0.76, 0.76, 24, C.black, M.matte);
        }
      } else towerCell(g, x, -8.6, 0.55);
    }
    r.batch(w, g);
    r.batch(w, glass, [place([0, 0, 0])], "glass");
    w.parts.fans = r.batch(w, fanBlades(), [place([-6.2, 3.55, -8.4], 0, 0.52), place([-3.8, 3.55, -8.4], 0, 0.52)], "solid", false);
    const col = new Geo();
    col.box([0, 0.5, 0], [4.3, 1, 4.3], [1, 1, 1], M.glass, 0);
    const site = r.batch(w, col, [place([0, 0, 0]), place([0, 0, 0])], "glass");
    const grid = r.batch(w, col, [place([0, 0, 0]), place([0, 0, 0])], "glass");
    w.parts.site = site; w.parts.grid = grid;
    const ring = new Geo();
    for (const [x, z, wx, wz] of [[0, -2.18, 4.4, 0.07], [0, 2.18, 4.4, 0.07], [-2.18, 0, 0.07, 4.4], [2.18, 0, 0.07, 4.4]]) ring.box([x, 0, z], [wx, 0.07, wz], [1, 1, 1], M.glow);
    w.parts.ring = r.batch(w, ring, [place([0, 0, 0]), place([0, 0, 0])], "solid", false);
    const line = new Geo();
    for (let x = -7.2; x < 7.2; x += 0.5) line.box([x + 0.13, 0, 2.34], [0.26, 0.035, 0.035], [1, 1, 1], M.glow);
    w.parts.line = r.batch(w, line, [place([0, 0, 0]), place([0, 0, 0])], "solid", false);
    const puffs: Puff[] = [];
    plume(puffs, [5, 3.9, -8.6], 60, 6, 0.55, [1.6, 0, -0.6], 500, 0.09);
    r.puffs(w, puffs);
    r.puffs(w, motes([0, 7, 0], [18, 10, 8], 200, 0.02, [0.7, 0.85, 1.0], 41));
    const bubbles: any[] = [];
    const B = rng(77);
    for (let i = 0; i < 160; i++) {
      const x = (i % 2 ? 5 : -5) + (B() - 0.5) * 3.8, z = (B() - 0.5) * 3.8;
      bubbles.push({ a: [x, 0.5, z], b: [x + (B() - 0.5) * 0.4, 2.6, z], c: [x, 4.9, z], col: [0.9, 0.95, 1.0], phase: B(), size: 0.018, speed: 0.12 + B() * 0.16, kind: 1 });
    }
    r.puffs(w, bubbles, "bubbles");
    sweep(r, w, -0.02, 46);
    w.lamps = [{ p: [-5, 1.0, 2.8], s: 4, c: [0.4, 0.75, 1.0] }, { p: [5, 1.0, 2.8], s: 4, c: [0.4, 0.75, 1.0] }, { p: [0, 11, 8], s: 40, c: [1.0, 0.92, 0.8] }];
    w.marks = { a: [-5, 5, 2.2], b: [5, 5, 2.2], aSite: [-5, 0.5, 2.2], bSite: [5, 0.5, 2.2], aHall: [-5, 4.4, -7], bHall: [5, 4.4, -7] };
    w.parts.h = [-1, -1];
    return w;
  },
  look: (n) => studio(n, { ao: 0.8, key: 1.2 }),
  cam(p, a) {
    const m = move([
      [0, [-7.5, 7.2, 22.5], [0, 4.6, -1], 34],
      [0.5, [0, 8.6, 24], [0, 4.7, -1], 34],
      [1, [6.8, 7.6, 22.8], [0, 4.7, -1], 34],
    ], p);
    return frame(m, a, 0.5, 600, { ox: 0.24, oy: 0.3, tall: 2.0 });
  },
  tick(r: Renderer, w: World, _p: number, t: number, s: State) {
    const totals = [0, 1].map((i) => year(s.pue[i], s.site[i], s.grid));
    // the columns move towards their new height
    const h = w.parts.h as number[];
    const target = totals.map(([a, b]) => (a + b) * SCALE);
    for (let i = 0; i < 2; i++) h[i] = h[i] < 0 || Math.abs(h[i] - target[i]) < 0.002 ? target[i] : h[i] + (target[i] - h[i]) * 0.16;
    const x = [-5, 5];
    const siteH = totals.map(([a], i) => Math.min(a * SCALE, h[i]));
    r.update(w, w.parts.site, x.map((px, i) => place([px, 0.4, 0], 0, [1, Math.max(siteH[i], 0.001), 1], [0.08, 0.45, 1.0], [0.62, 0, 0, 0])), false);
    r.update(w, w.parts.grid, x.map((px, i) => place([px, 0.4 + siteH[i], 0], 0, [1, Math.max(h[i] - siteH[i], 0.001), 1], [1.0, 0.55, 0.08], [0.52, 0, 0, 0])), false);
    const same = Math.abs(h[0] - h[1]) < 0.03;
    const cols: V3[] = same ? [[1.6, 1.6, 1.6], [1.6, 1.6, 1.6]] : [h[0] < h[1] ? [0.2, 1.5, 0.7] : [1.8, 0.6, 0.15], h[1] < h[0] ? [0.2, 1.5, 0.7] : [1.8, 0.6, 0.15]];
    r.update(w, w.parts.ring, x.map((px, i) => place([px, 0.4 + h[i], 0], 0, 1, cols[i])), false);
    r.update(w, w.parts.line, [0, 1].map((i) => place([0, 0.4 + h[i], 0], 0, 1, cols[i])), false);
    r.update(w, w.parts.fans, [place([-6.2, 3.55, -8.4], t * 8, 0.52), place([-3.8, 3.55, -8.4], t * 8 + 1, 0.52)], false);
    w.marks.a = [-5, 0.4 + h[0], 2.2];
    w.marks.b = [5, 0.4 + h[1], 2.2];
  },
};
