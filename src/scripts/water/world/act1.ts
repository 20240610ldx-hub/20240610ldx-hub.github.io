/** Act one, heat and the edge of water: a blade with eight accelerators under copper cold plates, then the pod that
    holds them, its closed loop inside and its cooling tower outside. Centimetres for the blade, metres for the pod. */
import { World, type Puff } from "../engine";
import { studio, sweep } from "./micro";
import { C, E, Geo, M, broadleaf, car, conifer, day, night, flow, frame, hall, hex, mix3, motes, move, person, pipe, place, plume, rack, railing, rng, screw, smoothPath, valve, type Scene, type V3 } from "./kit";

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

// ---------------------------------------------------------------- the pod and its tower
export function meterDial(g: Geo, col: V3) {
  // a spinning dial, drawn at the origin, facing +z
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283;
    g.box([Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0], [0.05, 0.05, 0.02], col, M.glow);
  }
  g.box([0.07, 0, 0.012], [0.16, 0.035, 0.01], [1.4, 1.4, 1.4], M.glow);
}
export function meterBox(g: Geo, at: V3, col: V3) {
  g.cyl([at[0], at[1], at[2]], [at[0], at[1] + 1.15, at[2]], 0.08, 0.08, 10, C.steel, M.metal);
  g.box([at[0], at[1] + 1.55, at[2]], [1.05, 0.85, 0.36], hex("#dcd4c0"), M.paint, 0.1);
  g.box([at[0], at[1] + 1.55, at[2] + 0.185], [0.88, 0.68, 0.01], C.black, M.matte, 0.02);
  g.cyl([at[0], at[1] + 1.55, at[2] + 0.19], [at[0], at[1] + 1.55, at[2] + 0.2], 0.3, 0.3, 40, C.dark, 19);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 6.283;
    g.box([at[0] + Math.cos(a) * 0.26, at[1] + 1.55 + Math.sin(a) * 0.26, at[2] + 0.205], [0.012, 0.012, 0.004], col, M.glow);
  }
  g.cyl([at[0] - 0.7, at[1] + 0.55, at[2]], [at[0] + 0.7, at[1] + 0.55, at[2]], 0.15, 0.15, 16, C.steel, M.metal);
  g.cyl([at[0] - 0.22, at[1] + 0.55, at[2]], [at[0] + 0.22, at[1] + 0.55, at[2]], 0.27, 0.27, 18, C.copper, 14);
  for (const s of [-0.6, 0.6]) g.cyl([at[0] + s - 0.04, at[1] + 0.55, at[2]], [at[0] + s + 0.04, at[1] + 0.55, at[2]], 0.21, 0.21, 16, C.steel, M.metal);
}

export const TOWER_X = 12.2;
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

export const boundary: Scene = {
  id: "boundary",
  world: "boundary",
  wipe: 3,
  edge: [2.0, 1.3, 0.35],
  build(r) {
    const w = new World();
    w.lo = [-22, -0.5, -18]; w.hi = [30, 12, 20];
    w.psoft = 1.2;
    w.mirrorY = null;
    const R = rng(11);
    const g = new Geo();
    // the yard: concrete, a road, gravel, kerbs, painted lines
    g.ground(-90, 100, -90, 46, 95, 68, () => -0.03, () => hex("#6f6a5f"), M.ground);
    g.box([2, -0.02, 0.5], [30, 0.06, 13], C.concrete, M.concrete);
    g.box([0, -0.01, 12.4], [120, 0.06, 6.4], hex("#2c2d30"), 15);
    for (const z of [9.1, 15.7]) g.box([0, 0.08, z], [120, 0.18, 0.28], C.stone, M.concrete, 0.04);
    for (let x = -56; x < 60; x += 4.2) g.box([x, 0.025, 12.4], [2.0, 0.01, 0.16], C.white, M.matte);
    for (const [x, z] of [[-9, 6.4], [-3, 6.4], [3, 6.4], [9, 6.4]]) g.box([x, 0.02, z], [2.6, 0.02, 0.8], C.black, M.metal);
    // the pod: a grating floor on beams, two ranks of racks, the frame and its roof
    g.box([0, 0.12, 0], [10.8, 0.24, 5.2], C.dark, M.paint, 0.06);
    for (let x = -5.2; x <= 5.2; x += 0.16) g.box([x, 0.25, 0], [0.05, 0.02, 5.0], C.steel, M.metal);
    for (let i = 0; i < 10; i++) rack(g, [-4.3 + i * 0.63, 0.26, -1.18], 0, 30 + i);
    for (let i = 0; i < 10; i++) rack(g, [-4.3 + i * 0.63, 0.26, 1.18], Math.PI, 60 + i);
    for (const x of [-5.3, -2.65, 0, 2.65, 5.3]) for (const z of [-2.5, 2.5]) g.box([x, 1.75, z], [0.09, 3.1, 0.09], C.steel, M.metal, 0.015);
    for (const z of [-2.5, 2.5]) for (const y of [0.3, 3.3]) g.box([0, y, z], [10.7, 0.11, 0.11], C.steel, M.metal, 0.015);
    for (const x of [-5.3, -2.65, 0, 2.65, 5.3]) g.box([x, 3.3, 0], [0.11, 0.11, 5.0], C.steel, M.metal, 0.015);
    for (let x = -5.0; x <= 5.0; x += 1.0) g.box([x, 3.4, 0], [0.5, 0.05, 4.9], hex("#31343a"), M.paint, 0.01);
    // cable trays with their bundles, above each rank
    for (const z of [-1.3, 1.3]) {
      for (const dz of [-0.22, 0.22]) g.box([-1.45, 2.66, z + dz], [6.6, 0.05, 0.03], C.steel, M.metal);
      for (let x = -4.6; x < 1.8; x += 0.22) g.box([x, 2.64, z], [0.03, 0.02, 0.46], C.steel, M.metal);
      const cols = [hex("#d0a020"), hex("#1d5fa0"), hex("#1f2126"), hex("#d0a020"), hex("#9a2418"), hex("#1f2126")];
      cols.forEach((col, k) => g.tube(Array.from({ length: 30 }, (_, i) => [-4.6 + i * 0.22, 2.69 + 0.012 * Math.sin(i * 1.3 + k), z - 0.16 + k * 0.064 + 0.01 * Math.cos(i * 2.1 + k)] as V3), 0.024, 6, col, M.matte, false));
    }
    // the coolant unit: a cabinet of pumps and a plate exchanger, gauges and valves
    g.box([3.75, 1.15, 0], [1.25, 1.85, 3.0], C.ivory, M.paint, 0.1);
    for (let i = 0; i < 9; i++) g.box([4.39, 0.6 + i * 0.13, -0.6], [0.03, 0.05, 1.2], C.dark, M.metal);
    for (let i = 0; i < 24; i++) g.box([4.42, 1.15, 0.45 + i * 0.04], [0.03, 1.2, 0.016], C.steel, M.metal);
    g.box([4.45, 1.15, 0.45], [0.06, 1.36, 0.08], C.dark, M.metal);
    g.box([4.45, 1.15, 1.4], [0.06, 1.36, 0.08], C.dark, M.metal);
    for (const z of [-0.85, 0.85]) {
      g.cyl([3.75, 2.05, z], [3.75, 2.36, z], 0.34, 0.34, 24, C.blue, M.paint);
      g.cyl([3.75, 2.36, z], [3.75, 2.5, z], 0.2, 0.2, 18, C.steel, M.metal);
    }
    for (const [y, z] of [[1.75, -1.2], [1.75, 1.2]]) {
      g.cyl([4.38, y, z], [4.44, y, z], 0.14, 0.14, 24, C.white, 19);
      g.box([4.45, y + 0.04, z], [0.004, 0.09, 0.015], C.red, M.matte);
    }
    // two loops of pipe: inside the pod, and out to the tower
    pipe(g, [[3.75, 2.4, -0.85], [3.75, 3.0, -0.85], [2.6, 3.0, -0.7], [-4.4, 3.0, -0.7]], 0.1, C.blue, { every: 1.3 });
    pipe(g, [[-4.4, 3.0, 0.7], [2.6, 3.0, 0.7], [3.75, 3.0, 0.85], [3.75, 2.4, 0.85]], 0.1, C.red, { every: 1.3 });
    for (let i = 0; i < 10; i++) {
      const x = -4.3 + i * 0.63;
      pipe(g, [[x, 3.0, -0.7], [x, 2.95, -1.05], [x, 2.5, -1.18]], 0.035, C.blue, { seg: 8 });
      pipe(g, [[x, 2.5, 1.18], [x, 2.95, 1.05], [x, 3.0, 0.7]], 0.035, C.red, { seg: 8 });
    }
    const out: V3[] = [[4.4, 1.35, -1.05], [5.6, 1.35, -1.05], [6.4, 1.4, -1.05], [6.9, 4.2, -1.05], [8.2, 5.0, -1.05], [9.8, 4.55, -0.8], [10.6, 3.7, -0.6]];
    const home: V3[] = [[10.0, 0.7, 1.0], [8.6, 0.6, 1.0], [6.4, 0.65, 1.0], [5.3, 0.9, 1.0], [4.4, 0.9, 1.0]];
    pipe(g, out, 0.17, C.red, { every: 1.4 });
    pipe(g, home, 0.17, C.blue, { every: 1.4 });
    for (const [x, y, z] of [[6.9, 0.65, 1.0], [5.9, 1.35, -1.05]]) valve(g, [x, y + 0.1, z], 0.16);
    for (const x of [6.9, 8.4]) g.box([x, 0.25, 1.0], [0.14, 0.5, 0.3], C.steel, M.metal);
    // the tower
    towerCell(g, TOWER_X, 0);
    // the water main along the road, its two meters and their branches
    g.cyl([-40, 0.55, 7.6], [48, 0.55, 7.6], 0.32, 0.32, 18, hex("#2f6a5e"), M.paint);
    for (let x = -36; x < 46; x += 5.5) {
      g.cyl([x - 0.1, 0.55, 7.6], [x + 0.1, 0.55, 7.6], 0.4, 0.4, 18, hex("#2f6a5e"), M.metal);
      g.box([x + 2.6, 0.12, 7.6], [0.4, 0.3, 0.7], C.concrete, M.concrete, 0.05);
    }
    meterBox(g, [7.4, 0, 4.6], E.cold.map((v) => v * 0.55) as V3);
    meterBox(g, [14.6, 0, 4.6], E.warm.map((v) => v * 0.45) as V3);
    pipe(g, [[6.0, 0.55, 7.6], [6.3, 0.55, 5.0], [6.7, 0.55, 4.6]], 0.13, hex("#2f6a5e"));
    pipe(g, [[8.1, 0.55, 4.6], [9.6, 0.55, 4.2], [10.4, 0.55, 2.4]], 0.13, C.blue);
    pipe(g, [[13.6, 0.55, 2.4], [13.7, 0.55, 4.2], [13.9, 0.55, 4.6]], 0.13, C.red);
    pipe(g, [[15.3, 0.55, 4.6], [16.0, 0.55, 5.4], [16.2, 0.55, 7.6]], 0.13, hex("#2f6a5e"));
    valve(g, [6.35, 0.7, 5.9], 0.14, C.yellow);
    // people, a van, lamp posts, a fence
    person(g, [-6.4, 0, 4.2], C.blue, 1.76, C.yellow);
    person(g, [-5.6, 0, 4.6], C.orange, 1.7, C.white);
    person(g, [8.6, 0, 6.0], C.orange, 1.8, C.yellow);
    g.add(car(hex("#e9e6df")), [-11, 0, 10.6], Math.PI / 2);
    g.add(car(hex("#2c4a6e")), [19, 0, 14.0], -Math.PI / 2);
    for (const x of [-14, 0, 14, 28]) {
      g.cyl([x, 0, 16.6], [x, 5.6, 16.6], 0.1, 0.07, 10, C.dark, M.metal);
      g.box([x, 5.65, 16.1], [0.24, 0.14, 1.0], C.dark, M.metal, 0.04);
      g.box([x, 5.57, 15.8], [0.18, 0.02, 0.5], [2.4, 1.9, 1.2], M.glow);
    }
    for (let x = -40; x <= 44; x += 2.0) g.cyl([x, 0, -12], [x, 2.1, -12], 0.035, 0.035, 6, C.dark, M.metal);
    for (const y of [0.35, 1.95]) g.cyl([-40, y, -12], [44, y, -12], 0.025, 0.025, 5, C.dark, M.metal);
    // behind: the data halls this pod is one small piece of
    hall(g, [-24, 0, -34], 30, 11, 34, { band: C.blue });
    hall(g, [14, 0, -38], 30, 11, 34, { band: C.blue });
    hall(g, [52, 0, -32], 30, 11, 30, { band: C.blue });
    r.batch(w, g);
    // the fan, the dials, trees and far hills
    w.parts.fan = r.batch(w, fanBlades(), [place([TOWER_X, 5.75, 0])]);
    const dial = new Geo();
    meterDial(dial, [1.2, 1.2, 1.2]);
    w.parts.dials = r.batch(w, dial, [place([7.4, 1.55, 4.82]), place([14.6, 1.55, 4.82])], "solid", false);
    const trees: number[][] = [[], []];
    for (let i = 0; i < 520; i++) {
      const x = -88 + R() * 186, z = R() < 0.82 ? -88 + R() * 34 : 20 + R() * 22;
      if (z > -54 && z < 18) continue;
      const s = 3.2 + R() * 4.5;
      trees[i % 2].push(...[place([x, -0.05, z], R() * 6, s, [0.9 + R() * 0.2, 0.9 + R() * 0.2, 0.9])]);
    }
    r.batch(w, broadleaf(5), trees[0] as any);
    r.batch(w, conifer(8), trees[1] as any);
    const hills = new Geo();
    for (const [z0, z1, base, amp] of [[-260, -130, 0, 34], [-420, -262, 6, 74]]) hills.ground(-420, 420, z0, z1, 120, 26, (x, z) => base * Math.min(1, Math.max(0, (z1 - z) / 60)) + amp * Math.max(0, Math.sin(((z - z1) / (z0 - z1)) * 3.14159)) * (0.35 + 0.65 * Math.abs(Math.sin(x * 0.017 + Math.sin(x * 0.006) * 3 + z * 0.01))), () => hex("#7f7f7f"), 16);
    r.batch(w, hills, [place([0, -0.5, 0])], "solid", false);
    // the clear walls
    const glass = new Geo();
    glass.box([0, 1.8, 2.54], [10.5, 2.9, 0.03], hex("#a8d4e4"), M.glass);
    glass.box([0, 1.8, -2.54], [10.5, 2.9, 0.03], hex("#a8d4e4"), M.glass);
    glass.box([-5.34, 1.8, 0], [0.03, 2.9, 5.0], hex("#a8d4e4"), M.glass);
    r.batch(w, glass, [place([0, 0, 0])], "glass");
    const basin = new Geo();
    basin.ground(TOWER_X - 2.3, TOWER_X + 2.3, -2.3, 2.3, 4, 4, () => 0.82, () => hex("#0d3c46"), M.water);
    r.batch(w, basin, [place([0, 0, 0], 0, 1, [1, 1, 1], [0, 0, 2.2, 0.7])], "water", false);
    // light in the loops
    const lit = (pts: V3[], col: V3, rad: number, dash: number, speed = 0.7) => flow(r, w, smoothPath(pts, 8), rad, col, { dash, speed });
    lit([[3.75, 3.12, -0.85], [2.6, 3.12, -0.7], [-4.4, 3.12, -0.7]], E.cold, 0.04, 0.8);
    lit([[-4.4, 3.12, 0.7], [2.6, 3.12, 0.7], [3.75, 3.12, 0.85]], E.warm, 0.04, 0.8);
    lit(out.map(([x, y, z]) => [x, y + 0.2, z]), E.warm, 0.065, 1.3);
    lit(home.map(([x, y, z]) => [x, y + 0.2, z]), E.cold, 0.065, 1.3);
    lit([[6.0, 0.72, 7.4], [6.4, 0.72, 5.0], [7.4, 0.72, 4.6], [9.6, 0.72, 4.2], [10.4, 0.72, 2.4]], E.cold, 0.06, 1.0, 1.1);
    lit([[13.6, 0.72, 2.4], [13.8, 0.72, 4.3], [14.6, 0.72, 4.6], [16.0, 0.72, 5.4], [16.2, 0.72, 7.3]], E.warm, 0.06, 1.0, 0.45);
    // vapour from the stack, drops falling inside, warm air over the pod, motes among the racks
    const puffs: Puff[] = [];
    plume(puffs, [TOWER_X, 6.3, 0], 170, 13, 1.5, [5.5, 0, -2.4], 3, 0.075);
    r.puffs(w, puffs);
    const drops: any[] = [];
    for (let i = 0; i < 220; i++) {
      const s = i % 4, u = -1.8 + R() * 3.6;
      const x = TOWER_X + (s === 0 ? 1.86 : s === 1 ? -1.86 : u), z = s === 2 ? 1.86 : s === 3 ? -1.86 : u;
      drops.push({ a: [x, 4.3, z], b: [x, 2.6, z], c: [x, 0.85, z], col: [0.35, 0.65, 0.95], phase: R(), size: 0.018, speed: 0.55 + R() * 0.25, kind: 1 });
    }
    r.puffs(w, drops);
    r.puffs(w, motes([-1.4, 1.8, 0], [6, 2.2, 1.6], 120, 0.012, [0.8, 0.9, 1.0], 21));
    w.lamps = [
      { p: [-3, 3.1, 0], s: 2.2, c: [0.75, 0.86, 1.0] },
      { p: [0, 3.1, 0], s: 2.2, c: [0.75, 0.86, 1.0] },
      { p: [3, 3.1, 0], s: 2.0, c: [1.0, 0.86, 0.66] },
      { p: [0, 5.4, 15.8], s: 30, c: [1.0, 0.75, 0.42] },
      { p: [14, 5.4, 15.8], s: 30, c: [1.0, 0.75, 0.42] },
      { p: [TOWER_X + 2.6, 2.2, 2.8], s: 6, c: [0.4, 0.75, 1.0] },
    ];
    w.marks = { intake: [7.4, 2.15, 4.82], drain: [14.6, 2.15, 4.82], loop: [-1.2, 3.25, -0.7], plume: [TOWER_X + 2.5, 13.5, -1.0], rack: [-1.5, 1.6, 1.18], tower: [TOWER_X, 6.4, 0], unit: [3.75, 2.4, 0] };
    return w;
  },
  look(n) {
    return n
      ? night({ fogP: [0.0052, 0.05, 0, 0.6], ao: [0.85, 0.55], glow: 1.05, exposure: 1.35 })
      : day({ sun: [-0.82, 0.40, 0.22], sunCol: [4.4, 3.3, 2.2], fogP: [0.0030, 0.05, 0, 1.0], ao: [1, 0.55], rays: 0.5 });
  },
  cam(p, a) {
    const m = move([
      [0, [-4.6, 1.95, 0.12], [0.8, 1.6, -0.06], 52],
      [0.22, [-8.4, 2.35, 0.3], [0.6, 1.6, 0], 44],
      [0.45, [-8.0, 6.2, 12.6], [3.0, 1.7, 0.2], 34],
      [0.72, [3.2, 6.6, 18.6], [8.0, 2.6, 0.8], 33],
      [1, [6.4, 1.6, 15.5], [11.0, 6.4, -1], 42],
    ], p);
    const c = frame(m, a, 0.15, 900, { ox: 0.2, oy: 0.3 });
    c.blur = p < 0.16 ? 1.4 * (1 - p / 0.16) : 0;
    c.focus = 4.5;
    return c;
  },
  tick(r, w, _p, t) {
    r.update(w, w.parts.fan, [place([TOWER_X, 5.75, 0], t * 5.5)], false);
    const spin = (x: number, speed: number) => {
      const c = Math.cos(-t * speed), s = Math.sin(-t * speed);
      return [c, -s, 0, x, s, c, 0, 1.55, 0, 0, 1, 4.82, 1, 1, 1, 0, 0, 0, 0];
    };
    r.update(w, w.parts.dials, [spin(7.4, 3.4), spin(14.6, 0.7)], false);
  },
};
