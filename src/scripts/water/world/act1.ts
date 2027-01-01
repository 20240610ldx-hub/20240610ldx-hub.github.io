/** The blade: eight accelerators under copper cold plates, seen close and then by their heat. Centimetres. */
import { World } from "../engine";
import { studio, sweep } from "./micro";
import { C, E, Geo, M, flow, frame, hex, mix3, motes, move, place, rack, railing, rng, screw, smoothPath, type Scene, type V3 } from "./kit";

// ---------------------------------------------------------------- the blade
const MODS: V3[] = [-10.5, 10.5].flatMap((x) => [-24, -8, 8, 24].map((z) => [x, 0, z] as V3));
export const HERO: V3 = [-10.5, 0, 8];
const hose = (g: Geo, pts: V3[], r: number) => {
  const line = smoothPath(pts, 14);
  g.tube(line, r, 12, hex("#1a1b1f"), M.paint);
  let run = 0;
  for (let i = 1; i < line.length; i++) {
    run += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1], line[i][2] - line[i - 1][2]);
    if (run > r * 0.62) {
      run = 0;
      const a = line[i - 1], b = line[i];
      const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const l = Math.hypot(...d) || 1;
      g.cyl(b, [b[0] + (d[0] / l) * r * 0.2, b[1] + (d[1] / l) * r * 0.2, b[2] + (d[2] / l) * r * 0.2], r * 1.07, r * 1.07, 12, hex("#2b2d33"), M.metal, false);
    }
  }
};
function fitting(g: Geo, at: V3, col: V3) {
  g.cyl(at, [at[0], at[1] + 0.35, at[2]], 0.95, 0.95, 6, C.steel, M.metal);
  g.cyl([at[0], at[1] + 0.35, at[2]], [at[0], at[1] + 1.0, at[2]], 0.66, 0.66, 20, C.steel, M.metal);
  g.cyl([at[0], at[1] + 0.62, at[2]], [at[0], at[1] + 0.82, at[2]], 0.74, 0.74, 24, col, M.paint);
  g.cyl([at[0], at[1] + 1.0, at[2]], [at[0], at[1] + 1.25, at[2]], 0.56, 0.5, 20, C.steel, M.metal);
}

export const silicon: Scene = {
  id: "silicon",
  world: "silicon",
  wipe: 9,
  focus: { mark: "rack", of: "to" },
  edge: [2.4, 0.8, 0.2],
  build(r) {
    const w = new World();
    w.lo = [-30, -3, -42]; w.hi = [30, 12, 42];
    w.soft = 3.0;
    w.psoft = 1;
    const R = rng(7);
    const base = new Geo();
    // the tray: floor, walls with slots, handles; the board on standoffs
    base.box([0, -2.3, 0], [58, 0.6, 86], C.steel, M.metal, 0.2);
    for (const x of [-28.6, 28.6]) {
      base.box([x, -0.6, 0], [0.8, 3.6, 86], C.steel, M.metal, 0.3);
      for (let z = -38; z <= 38; z += 2.4) base.box([x + (x > 0 ? 0.42 : -0.42), -0.5, z], [0.06, 1.7, 1.2], C.black, M.matte, 0.02);
    }
    for (const z of [-42.6, 42.6]) {
      base.box([0, -1.0, z], [58, 2.8, 0.7], C.dark, M.paint, 0.2);
      for (let x = -26; x <= 26; x += 1.9) base.box([x, -0.9, z + (z > 0 ? 0.36 : -0.36)], [1.2, 1.8, 0.08], C.black, M.matte, 0.02);
      for (const x of [-22, 22]) {
        base.tube(smoothPath([[x - 3, -0.4, z], [x - 3, 0.3, z * 1.045], [x + 3, 0.3, z * 1.045], [x + 3, -0.4, z]], 8), 0.45, 10, C.steel, M.metal);
      }
    }
    base.box([0, -0.25, 0], [54, 0.5, 80], C.chip, M.board, 0.08);
    for (const x of [-25, -12, 0, 12, 25]) for (const z of [-37, -16, 16, 37]) screw(base, [x, 0, z], 0.55);
    // parts strewn between the modules: ceramic and tantalum, inductors, tall capacitors
    for (let i = 0; i < 5200; i++) {
      const x = -26 + R() * 52, z = -38.5 + R() * 77;
      if (MODS.some((m) => Math.abs(x - m[0]) < 7.0 && Math.abs(z - m[2]) < 6.6)) continue;
      const k = R();
      if (k < 0.70) {
        const l = 0.16 + R() * 0.22, yaw = R() < 0.5;
        const s: V3 = yaw ? [l, 0.11, l * 0.55] : [l * 0.55, 0.11, l];
        base.box([x, 0.055, z], s, R() < 0.55 ? hex("#9a7448") : R() < 0.6 ? C.black : hex("#c8b48a"), M.matte, 0.02);
        const e: V3 = yaw ? [l * 0.18, 0.12, l * 0.57] : [l * 0.57, 0.12, l * 0.18];
        for (const d of [-0.5, 0.5]) base.box([x + (yaw ? d * l : 0), 0.06, z + (yaw ? 0 : d * l)], e, C.white, M.metal);
      } else if (k < 0.82) {
        const h = 0.4 + R() * 0.7;
        base.cyl([x, 0, z], [x, h, z], 0.26, 0.26, 12, C.steel, M.metal);
        base.cyl([x, h, z], [x, h + 0.02, z], 0.24, 0.24, 12, C.dark, M.matte);
      } else if (k < 0.92) base.box([x, 0.16, z], [0.5 + R() * 0.8, 0.32, 0.5 + R() * 0.6], C.chip, M.paint, 0.07);
      else if (k < 0.96) base.box([x, 0.28, z], [0.95, 0.56, 0.95], hex("#4b4e55"), M.metal, 0.2);
      else base.box([x, 0.02, z], [0.06, 0.05, 0.8 + R() * 2.2], C.gold, M.gold);
    }
    // power stages in ranks beside every module
    for (const m of MODS) {
      const s = Math.sign(m[0]);
      for (let k = -4; k <= 4; k++) {
        const z = m[2] + k * 1.38;
        base.box([m[0] + s * 8.0, 0.55, z], [1.3, 1.1, 1.12], hex("#3a3d44"), M.paint, 0.22);
        base.box([m[0] + s * 8.0, 1.11, z], [0.66, 0.02, 0.5], C.stone, M.matte);
        base.box([m[0] + s * 9.6, 0.12, z], [0.8, 0.24, 0.62], C.black, M.paint, 0.05);
        base.cyl([m[0] - s * 7.3, 0, z], [m[0] - s * 7.3, 0.95, z], 0.45, 0.45, 16, C.steel, M.metal);
        base.cyl([m[0] - s * 7.3, 0.95, z], [m[0] - s * 7.3, 0.97, z], 0.42, 0.42, 16, hex("#6b5a9a"), M.paint);
      }
    }
    // edge connectors with their gold
    for (const z of [-36.5, 36.5])
      for (let x = -18; x <= 18; x += 9) {
        base.box([x, 0.85, z], [7.6, 1.7, 1.8], C.black, M.paint, 0.25);
        base.box([x, 1.72, z], [6.8, 0.05, 1.0], C.dark, M.matte);
        for (let k = -3.3; k <= 3.3; k += 0.3) base.box([x + k, 1.77, z], [0.12, 0.08, 0.9], C.gold, 18);
      }
    r.batch(w, base);

    // one module: substrate, stiffener, its ring of capacitors, screws with their springs
    const mod = new Geo();
    mod.box([0, 0.22, 0], [13.2, 0.44, 12.2], hex("#123427"), M.board, 0.12);
    for (const [x, z, wx, wz] of [[0, -5.6, 12.4, 0.7], [0, 5.6, 12.4, 0.7], [-6.0, 0, 0.7, 10.6], [6.0, 0, 0.7, 10.6]]) mod.box([x, 0.62, z], [wx, 0.36, wz], C.steel, M.metal, 0.1);
    for (const [x, z] of [[-5.9, -5.5], [5.9, -5.5], [-5.9, 5.5], [5.9, 5.5]]) {
      mod.cyl([x, 0.4, z], [x, 0.9, z], 0.62, 0.62, 18, C.steel, M.metal);
      const spring: V3[] = Array.from({ length: 60 }, (_, i) => [x + Math.cos(i * 0.9) * 0.36, 0.9 + i * 0.017, z + Math.sin(i * 0.9) * 0.36]);
      mod.tube(spring, 0.07, 6, C.steel, M.metal, false);
      screw(mod, [x, 1.9, z], 0.34);
    }
    for (let i = 0; i < 260; i++) {
      const x = -5.3 + R() * 10.6, z = -4.9 + R() * 9.8;
      if (Math.abs(x) < 4.0 && Math.abs(z) < 2.9) continue;
      mod.box([x, 0.5, z], [0.17, 0.12, 0.1], R() < 0.65 ? hex("#9a7448") : C.stone, M.matte, 0.02);
    }
    mod.box([0, 0.47, 0], [8.0, 0.06, 5.6], C.gold, 18, 0.02);
    r.batch(w, mod, MODS.map((m) => place(m)));
    const die = new Geo();
    die.box([0, 0.62, 0], [4.3, 0.34, 3.6], C.chip, M.die, 0.03);
    r.batch(w, die, MODS.map((m, i) => place(m, 0, 1, [1, 1, 1], [0, 0.6 + 0.4 * (((i * 37) % 10) / 10), 0, 0])));
    const hbm = new Geo();
    for (const x of [-2.95, 2.95])
      for (const z of [-1.28, 0, 1.28]) {
        for (let l = 0; l < 6; l++) hbm.box([x, 0.5 + l * 0.045, z], [1.22, 0.034, 1.12], l % 2 ? hex("#2a3040") : hex("#151820"), M.metal, 0.008);
        hbm.box([x, 0.78, z], [1.16, 0.03, 1.06], hex("#232b3a"), 19, 0.01);
        hbm.box([x - 0.35, 0.8, z - 0.35], [0.16, 0.005, 0.16], C.white, M.matte);
      }
    r.batch(w, hbm, MODS.map((m) => place(m)));

    // cold plates on all but the open one: fins under a clear lid, held by a frame, two fittings each
    const lidded = MODS.filter((m) => !(m[0] === HERO[0] && m[2] === HERO[2]));
    const plate = new Geo();
    for (let x = -3.75; x <= 3.75; x += 0.26) plate.box([x, 1.28, 0], [0.09, 0.78, 6.4], C.copper, 14, 0.025);
    plate.box([0, 0.86, 0], [8.8, 0.16, 7.4], C.copper, 14, 0.05);
    for (const [x, z, wx, wz] of [[0, -3.95, 9.4, 0.75], [0, 3.95, 9.4, 0.75], [-4.55, 0, 0.75, 7.2], [4.55, 0, 0.75, 7.2]]) plate.box([x, 1.55, z], [wx, 1.55, wz], C.copper, 14, 0.18);
    for (const [x, z] of [[-4.55, -3.95], [4.55, -3.95], [-4.55, 3.95], [4.55, 3.95], [0, -3.95], [0, 3.95]]) screw(plate, [x, 2.33, z], 0.3);
    fitting(plate, [0, 2.36, -2.5], C.blue);
    fitting(plate, [0, 2.36, 2.5], C.red);
    plate.box([0, 2.33, 0], [3.4, 0.03, 0.9], C.dark, M.paint, 0.01);
    r.batch(w, plate, lidded.map((m) => place(m)));
    const lid = new Geo();
    lid.box([0, 2.02, 0], [8.5, 0.62, 7.2], hex("#bfe0ee"), M.glass, 0.25);
    r.batch(w, lid, lidded.map((m) => place(m, 0, 1, [1, 1, 1], [0, 0, 0, 0])), "glass");
    // the open module's plate, lifted: its fins face down
    const lift = new Geo();
    for (const [x, z, wx, wz] of [[0, -3.95, 9.4, 0.75], [0, 3.95, 9.4, 0.75], [-4.55, 0, 0.75, 7.2], [4.55, 0, 0.75, 7.2]]) lift.box([x, 0, z], [wx, 1.4, wz], C.copper, 14, 0.18);
    lift.box([0, 0.55, 0], [8.6, 0.3, 7.2], C.copper, 14, 0.06);
    for (let x = -3.75; x <= 3.75; x += 0.26) lift.box([x, -0.05, 0], [0.09, 0.9, 6.4], C.copper, 14, 0.025);
    fitting(lift, [0, 0.7, -2.5], C.blue);
    fitting(lift, [0, 0.7, 2.5], C.red);
    for (const [x, z] of [[-4.55, -3.95], [4.55, -3.95], [-4.55, 3.95], [4.55, 3.95]]) screw(lift, [x, 0.72, z], 0.3);
    const liftAt: V3 = [HERO[0] - 3.2, 10.2, HERO[2] - 10.6];
    r.batch(w, lift, [place(liftAt, 0.14)]);

    // hoses: cold from the middle manifold, warm out to the side ones
    const hoses = new Geo();
    for (const m of lidded) {
      const s = Math.sign(m[0]);
      hose(hoses, [[-s * 0.01 + s * 1.9, 3.0, m[2] - 2.5], [m[0] - s * 4.6, 5.4, m[2] - 2.5], [m[0] - s * 0.4, 4.4, m[2] - 2.5], [m[0], 3.55, m[2] - 2.5]], 0.5);
      hose(hoses, [[m[0], 3.55, m[2] + 2.5], [m[0] + s * 1.0, 5.3, m[2] + 2.5], [m[0] + s * 7.4, 5.2, m[2] + 2.5], [s * 22.3, 3.3, m[2] + 2.5]], 0.5);
    }
    const s0 = Math.sign(HERO[0]);
    hose(hoses, [[-1.6, 3.0, HERO[2] - 2.5], [-3.5, 10, HERO[2] - 6], [liftAt[0] + 2, 12.6, liftAt[2] - 2.2], [liftAt[0], 11.6, liftAt[2] - 2.5]], 0.5);
    hose(hoses, [[liftAt[0], 11.6, liftAt[2] + 2.5], [liftAt[0] - 4, 13, liftAt[2] + 3], [-22.6, 8, HERO[2] - 1], [s0 * 22.3, 3.3, HERO[2] + 2.5]], 0.5);
    r.batch(w, hoses);
    // the manifolds, their rails running the length of the tray, and the light of what flows in them
    const rails = new Geo();
    for (const [x, col] of [[-1.9, C.blue], [1.9, C.blue], [-22.3, C.red], [22.3, C.red]] as [number, V3][]) {
      rails.cyl([x, 3.0, -38], [x, 3.0, 38], 0.9, 0.9, 20, C.steel, M.metal);
      for (let z = -34; z <= 34; z += 8.5) rails.cyl([x, 3.0, z - 0.3], [x, 3.0, z + 0.3], 1.0, 1.0, 20, col, M.paint);
      for (let z = -30; z <= 30; z += 20) rails.box([x, 1.0, z], [1.5, 2.2, 1.2], C.dark, M.paint, 0.2);
    }
    r.batch(w, rails);
    for (const [x, col, dir] of [[-1.9, E.cold, 1], [1.9, E.cold, 1], [-22.3, E.warm, -1], [22.3, E.warm, -1]] as [number, V3, number][]) flow(r, w, [[x, 3.93, -36], [x, 3.93, 36]], 0.14, col, { dash: 3.4, speed: 0.75 * dir, bright: 1.1 });
    for (const m of lidded) {
      const s = Math.sign(m[0]);
      flow(r, w, smoothPath([[s * 1.9, 3.55, m[2] - 2.5], [m[0] - s * 4.6, 5.95, m[2] - 2.5], [m[0] - s * 0.4, 4.95, m[2] - 2.5], [m[0], 4.1, m[2] - 2.5]], 10), 0.11, E.cold, { dash: 1.8, speed: 1.0 });
      flow(r, w, smoothPath([[m[0], 4.1, m[2] + 2.5], [m[0] + s * 1.0, 5.85, m[2] + 2.5], [m[0] + s * 7.4, 5.75, m[2] + 2.5], [s * 22.3, 3.85, m[2] + 2.5]], 10), 0.11, E.warm, { dash: 1.8, speed: 0.85 });
      // coolant in the fins, seen through the lid
      for (let x = -3.62; x <= 3.62; x += 0.52) flow(r, w, [[m[0] + x, 1.2, m[2] - 3.0], [m[0] + x, 1.2, m[2] + 3.0]], 0.055, mix3(E.cold, E.warm, (x + 3.7) / 7.4), { dash: 1.2, speed: 0.9, seg: 4, bright: 0.65 });
    }
    r.puffs(w, motes([HERO[0], 6, HERO[2]], [30, 10, 30], 260, 0.035, [0.9, 0.95, 1.0], 9));
    sweep(r, w, -2.66, 170);
    w.marks = { die: [HERO[0], 0.8, HERO[2]], hbm: [HERO[0] + 2.95, 0.82, HERO[2] + 1.28], plate: [liftAt[0], 11.6, liftAt[2]], supply: [-1.9, 4.2, -2] };
    return w;
  },
  look: (n) => studio(n, { ao: 1.3, key: 1.3 }),
  cam(p, a) {
    const die: V3 = [HERO[0], 0.9, HERO[2]];
    const m = move([
      [0, [-58, 56, 66], [0, -2, 1], 30],
      [0.36, [-40, 30, 32], [-6, 1, 4], 30],
      [0.66, [-24, 18, 23], [-9, 1.8, 6], 30],
      [1, [-14.2, 7.4, 14.6], [-10.6, 0.8, 7.8], 30],
    ], p);
    const c = frame(m, a, 1, 420, { ox: 0.24, oy: 0.34 });
    c.focus = Math.hypot(die[0] - m.eye[0], die[1] - m.eye[1], die[2] - m.eye[2]);
    c.blur = 0.35 + 2.2 * Math.max(0, (p - 0.4) / 0.6);
    return c;
  },
  tick(_r, w, p, _t, s) {
    w.heat = 0.3 + 0.7 * s.load;
    // the scan comes in from the right and comes to rest across the hero die: half as seen, half as heat
    const k = Math.min(1, Math.max(0, (p - 0.42) / 0.46));
    w.scan = k > 0 ? 34 + (HERO[0] - 34) * k * k * (3 - 2 * k) : -999;
  },
};

// ---------------------------------------------------------------- a cooling tower cell and its fan (the twin halls use them)
export function towerCell(g: Geo, x: number, z: number, k = 1) {
  g.box([x, 0.4 * k, z], [4.8 * k, 0.8 * k, 4.8 * k], C.concrete, M.concrete, 0.1 * k);
  g.box([x, 2.6 * k, z], [3.6 * k, 3.6 * k, 3.6 * k], C.black, M.matte);
  for (let j = 0; j < 12; j++)
    for (const s of [-1, 1]) {
      g.box([x + s * 1.98 * k, (1.0 + j * 0.29) * k, z], [0.3 * k, 0.05 * k, 4.0 * k], hex("#b9c0b0"), M.paint);
      g.box([x, (1.0 + j * 0.29) * k, z + s * 1.98 * k], [4.0 * k, 0.05 * k, 0.3 * k], hex("#b9c0b0"), M.paint);
    }
  for (const dx of [-2.12, -0.7, 0.7, 2.12]) for (const s of [-1, 1]) {
    g.box([x + dx * k, 2.6 * k, z + s * 2.12 * k], [0.13 * k, 3.8 * k, 0.13 * k], C.steel, M.metal, 0.02 * k);
    g.box([x + s * 2.12 * k, 2.6 * k, z + dx * k], [0.13 * k, 3.8 * k, 0.13 * k], C.steel, M.metal, 0.02 * k);
  }
  g.box([x, 4.62 * k, z], [4.6 * k, 0.28 * k, 4.6 * k], hex("#c9cdbf"), M.paint, 0.08 * k);
  railing(g, [[x - 2.25 * k, 4.76 * k, z - 2.25 * k], [x + 2.25 * k, 4.76 * k, z - 2.25 * k], [x + 2.25 * k, 4.76 * k, z + 2.25 * k], [x - 2.25 * k, 4.76 * k, z + 2.25 * k], [x - 2.25 * k, 4.76 * k, z - 2.25 * k]], 1.0 * k, C.yellow, 0.75 * k, 0.03 * k);
  g.lathe([x, 4.76 * k, z], [[1.68 * k, 0], [1.55 * k, 0.4 * k], [1.51 * k, 0.85 * k], [1.66 * k, 1.45 * k], [1.72 * k, 1.52 * k], [1.6 * k, 1.56 * k], [1.42 * k, 0.9 * k], [1.45 * k, 0.4 * k], [1.56 * k, 0.04 * k]], 56, hex("#d8dbcd"), M.paint);
  for (let j = 0; j < 18; j++) for (const s of [-0.28, 0.28]) g.cyl([x + s * k, (0.9 + j * 0.24) * k, z + 2.3 * k], [x + s * k, (0.9 + j * 0.24 + 0.02) * k, z + 2.3 * k], 0.02 * k, 0.02 * k, 4, C.yellow, M.paint);
  for (const s of [-0.28, 0.28]) g.cyl([x + s * k, 0.6 * k, z + 2.3 * k], [x + s * k, 5.7 * k, z + 2.3 * k], 0.035 * k, 0.035 * k, 6, C.yellow, M.paint);
}
export function fanBlades() {
  const g = new Geo();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283, ca = Math.cos(a), sa = Math.sin(a);
    const pts: V3[] = [[0.25, -0.12, 0.07], [1.36, -0.3, 0.14], [1.36, 0.26, -0.12], [0.25, 0.12, -0.07]].map(([x, z, y]) => [ca * x - sa * z, y, sa * x + ca * z]);
    g.face([pts[0], pts[1], pts[2], pts[3]] as [V3, V3, V3, V3], C.dark, M.metal);
  }
  g.cyl([0, -0.25, 0], [0, 0.2, 0], 0.28, 0.24, 18, C.dark, M.metal);
  g.ball([0, 0.2, 0], [0.24, 0.14, 0.24], 14, 8, C.steel, M.metal);
  return g;
}
