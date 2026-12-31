/** Act two and the dam: one stretch of country, a metre to the unit, that the camera crosses in a single flight.
    To the south the substation that feeds the data halls, the halls with their cooling towers, then the line of
    masts running north over fields to a power station with its great towers and its river, and beyond, a valley
    closed by an arch dam with its lake among mountains. */
import { World, type Puff } from "../engine";
import { C, E, Geo, M, broadLite, car, conifer, day, night, frame, hall, hex, house, mix3, move, person, pipe, place, plume, pylon, railing, rng, sag, smoothPath, streaks, wires, type Scene, type V3 } from "./kit";
import { fanBlades, towerCell } from "./act1";
import { fbm, noise, smooth } from "../geo";

export const DAM_Z = -1250;
export const LEVEL = 60;
export const CREST = 66;
const HALF = 135;
const PLANT: V3 = [70, 0, -700];
const RIVER_Z = -825;
export const arcZ = (x: number) => DAM_Z - 55 * Math.max(0, 1 - (x / HALF) ** 2);

const gorgeX = (z: number) => (z < DAM_Z ? 46 * Math.sin((z - DAM_Z) / 190) : 0) * smooth(0, 260, DAM_Z - z);
const riverCentre = (x: number) => RIVER_Z + 36 * Math.sin(x / 260) + 16 * Math.sin(x / 97 + 1);
const downstream = (z: number) => Math.min(1, Math.max(0, (z - DAM_Z - 60) / (riverCentre(0) - DAM_Z - 60)));

/** the ground */
export function H(x: number, z: number) {
  // the plain, gently uneven, flat where people have built
  let h = (fbm(x / 340, z / 340, 4, 3) - 0.5) * 7;
  h *= smooth(120, 320, Math.hypot(x, (z + 10) * 1.25)) * smooth(130, 260, Math.hypot(x - PLANT[0], z - PLANT[2]));
  // the river across the plain
  const dr = Math.abs(z - riverCentre(x));
  h = h * smooth(20, 60, dr) - 7 * (1 - smooth(16, 40, dr)) * smooth(-1100, -880, z);
  // the channel from the dam down to it
  const tz = downstream(z);
  const cx = -30 * Math.sin(tz * 3.1) * tz;
  if (z > arcZ(0) - 5 && z < riverCentre(x) + 10) {
    const dc = Math.abs(x - cx);
    h = Math.min(h, -6 + 30 * smooth(34 + 20 * tz, 80 + 30 * tz, dc));
  }
  // mountains: from the dam's line northward, and in a wall far off; above the dam the bed of the lake
  const north = smooth(-930, -1180, z);
  if (north > 0) {
    const up = z < (Math.abs(x) < HALF ? arcZ(x) : DAM_Z) - 2;
    const valleyHalf = up ? (118 + 250 * smooth(0, 380, DAM_Z - z) - 150 * smooth(620, 900, DAM_Z - z) + 26 * Math.sin(z / 93)) * smooth(-2420, -2080, z) - 40 * (1 - smooth(-2420, -2080, z)) : HALF - 6 + 40 * smooth(0, 160, z - DAM_Z);
    const arm = up ? Math.max(0, fbm(x / 210, z / 210, 4, 12) - 0.54) * 900 * smooth(120, 300, DAM_Z - z) : 0;
    const off = Math.abs(x - gorgeX(z)) - valleyHalf - Math.min(arm, 240);
    const rise = Math.max(0, off - (up ? 12 : 0));
    let m = rise * (0.72 + 0.5 * fbm(x / 260, z / 260, 4, 2)) + (fbm(x / 52, z / 52, 4, 31) - 0.5) * 22 * smooth(0, 60, rise);
    const roof = 150 + 190 * fbm(x / 150, z / 150, 5, 8) + 120 * smooth(-1900, -2600, z);
    m = Math.min(m, roof + (fbm(x / 80, z / 80, 4, 5) - 0.5) * 50);
    if (up) h = -34 + 98 * smooth(-6, 14, off) + m;
    else h += m * north;
  }
  return h;
}
const groundCol = (x: number, y: number, z: number, ny: number): V3 => {
  const built = 1 - smooth(10, 60, Math.max(Math.abs(x) - 190, Math.abs(z - 30) - 150));
  const yard = 1 - smooth(10, 40, Math.max(Math.abs(x - PLANT[0]) - 190, Math.abs(z - PLANT[2]) - 70));
  const t = Math.max(built, yard);
  return mix3([0.5, 0.5, 0.5], [0.62, 0.55, 0.47], t);
};

export interface Land {
  fans: { at: V3 }[];
}

export function buildLand(r: import("../engine").Renderer): World {
  const w = new World();
  w.lo = [-500, -20, -600]; w.hi = [500, 200, 400];
  w.soft = 2.0;
  w.psoft = 8;
  w.mirrorY = null;
  const R = rng(101);

  // ------------------------------------------------ the ground, in two grades of detail
  const onField = (x: number, z: number, y: number) => {
    if (y > 9 || Math.max(Math.abs(x) - 230, Math.abs(z - 30) - 170) < 0 || Math.abs(z - riverCentre(x)) < 75) return false;
    if (Math.abs(x - PLANT[0]) < 240 && Math.abs(z - PLANT[2]) < 110) return false;
    return z > -980;
  };
  const near = new Geo();
  near.ground(-720, 720, -940, 520, 240, 243, H, groundCol, M.field);
  r.batch(w, near, [place([0, 0, 0])], "solid", false);
  const wild = new Geo();
  wild.ground(-760, 760, -3400, -938, 260, 400, H, () => [0.5, 0.5, 0.5], M.rock);
  r.batch(w, wild, [place([0, 0, 0])], "solid", true);
  const rim = new Geo();
  rim.ground(-2600, -718, -3400, 900, 50, 120, (x, z) => (fbm(x / 500, z / 500, 4, 6) - 0.3) * 190 * smooth(720, 1100, -x), () => [0.5, 0.5, 0.5], M.rock);
  rim.ground(718, 2600, -3400, 900, 50, 120, (x, z) => (fbm(x / 500, z / 500, 4, 7) - 0.3) * 190 * smooth(720, 1100, x), () => [0.5, 0.5, 0.5], M.rock);
  rim.ground(-760, 760, -4600, -3390, 60, 40, (x, z) => 120 + fbm(x / 420, z / 420, 5, 9) * 520 * smooth(-3390, -3700, z), () => [0.5, 0.5, 0.5], M.rock);
  r.batch(w, rim, [place([0, 0, 0])], "solid", false);

  const g = new Geo();
  // ------------------------------------------------ the data campus and its substation
  g.box([0, -0.05, 30], [380, 0.2, 300], hex("#8f8a7e"), M.ground);
  for (const [x, z, wx, wz] of [[0, 96, 380, 9], [-62, 30, 9, 300], [96, 30, 9, 300], [0, -56, 380, 9]]) g.box([x, 0.1, z], [wx, 0.12, wz], hex("#2e2f33"), M.asphalt);
  for (let x = -180; x < 185; x += 9) g.box([x, 0.18, 96], [4.5, 0.02, 0.25], C.white, M.matte);
  const halls: [number, number, number, number][] = [[-22, -12, 62, 46], [52, -12, 62, 46], [-22, 50, 62, 46], [52, 50, 62, 46], [-122, -12, 96, 46], [-122, 50, 96, 46], [146, -12, 72, 46], [146, 50, 72, 46], [-22, 140, 62, 56], [52, 140, 62, 56]];
  for (const [x, z, wx, wz] of halls) hall(g, [x, 0, z], wx, 11, wz, { band: C.blue });
  // cooling towers in a row behind each pair of halls
  const cells: V3[] = [];
  for (const [x0, z0, n] of [[-48, -40, 14], [-48, 18, 14], [-164, -40, 14], [118, -40, 9]] as [number, number, number][])
    for (let i = 0; i < n; i++) {
      const x = x0 + i * 6.6;
      towerCell(g, x, z0 - 2, 1.15);
      cells.push([x, 6.6, z0 - 2]);
    }
  // the substation: a gravel yard, gantries, transformers with fins and bushings, breakers, the control house
  const SY = 66;
  g.box([0, 0.1, SY + 0], [0.1, 0.1, 0.1], C.stone, M.matte);
  const yard = { x: -150, z: 104 };
  g.box([yard.x + 30, 0.16, yard.z + 34], [104, 0.1, 64], hex("#6d675c"), M.sand);
  const gantry = (x: number, z: number, wdt: number, ht: number) => {
    for (const s of [-1, 1]) {
      for (const dz of [-0.6, 0.6]) g.cyl([x + (s * wdt) / 2, 0, z + dz], [x + (s * wdt) / 2, ht, z], 0.16, 0.12, 6, C.steel, M.metal);
      for (let y = 1; y < ht; y += 1.6) g.cyl([x + (s * wdt) / 2, y, z - 0.6 * (1 - y / ht)], [x + (s * wdt) / 2, y + 1.4, z + 0.6 * (1 - (y + 1.4) / ht)], 0.05, 0.05, 3, C.steel, M.metal, false);
    }
    for (const dy of [0, -1.1]) g.cyl([x - wdt / 2, ht + dy, z], [x + wdt / 2, ht + dy, z], 0.1, 0.1, 6, C.steel, M.metal);
    for (let k = 0; k < wdt; k += 1.3) g.cyl([x - wdt / 2 + k, ht, z], [x - wdt / 2 + k + 0.65, ht - 1.1, z], 0.05, 0.05, 3, C.steel, M.metal, false);
    for (let p = -1; p <= 1; p++) for (let d = 0; d < 6; d++) g.cyl([x + p * wdt * 0.28, ht - 1.5 - d * 0.22, z], [x + p * wdt * 0.28, ht - 1.62 - d * 0.22, z], 0.22, 0.22, 10, hex("#7c4a2e"), M.plastic);
  };
  for (let i = 0; i < 4; i++) {
    gantry(yard.x + 4 + i * 23, yard.z + 14, 18, 14);
    gantry(yard.x + 4 + i * 23, yard.z + 54, 18, 14);
  }
  for (let i = 0; i < 4; i++) {
    const x = yard.x + 6 + i * 22, z = yard.z + 34;
    g.box([x, 0.5, z], [8.6, 1.0, 6.6], C.concrete, M.concrete, 0.1);
    g.box([x, 3.1, z], [5.6, 4.2, 4.0], hex("#8a9489"), M.paint, 0.3);
    for (let k = 0; k < 16; k++) for (const s of [-1, 1]) g.box([x - 2.6 + k * 0.345, 2.9, z + s * 2.75], [0.09, 3.4, 1.3], hex("#79837a"), M.paint, 0.02);
    g.cyl([x - 2.2, 5.7, z - 1.0], [x + 2.2, 5.7, z - 1.0], 0.6, 0.6, 14, hex("#8a9489"), M.paint);
    for (let p = -1; p <= 1; p++) {
      for (let d = 0; d < 9; d++) g.cyl([x + p * 1.7, 5.2 + d * 0.3, z + 0.9], [x + p * 1.7, 5.36 + d * 0.3, z + 0.9], 0.34 - d * 0.012, 0.34 - d * 0.012, 10, hex("#7c4a2e"), M.plastic);
      g.cyl([x + p * 1.7, 5.0, z + 0.9], [x + p * 1.7, 8.2, z + 0.9], 0.1, 0.1, 8, C.steel, M.metal);
      g.tube(sag([x + p * 1.7, 8.2, z + 0.9], [x + p * 4.6, 12.3, yard.z + 14], 0.6, 10), 0.07, 4, C.steel, M.metal, false);
      g.tube(sag([x + p * 1.7, 8.2, z + 0.9], [x + p * 4.6, 12.3, yard.z + 54], 0.6, 10), 0.07, 4, C.steel, M.metal, false);
    }
    g.box([x, 2.2, z - 6], [0.3, 8, 9].map((v, k) => (k === 0 ? v : v * 0.55)) as V3, C.concrete, M.concrete, 0.06);
  }
  g.box([yard.x + 92, 2.6, yard.z + 34], [9, 5.2, 16], C.ivory, M.window, 0.15);
  g.box([yard.x + 92, 5.4, yard.z + 34], [9.6, 0.4, 16.6], C.dark, M.matte, 0.08);
  for (let x = yard.x - 22; x <= yard.x + 86; x += 2.2) for (const z of [yard.z + 1, yard.z + 67]) g.cyl([x, 0, z], [x, 2.3, z], 0.04, 0.04, 5, C.dark, M.metal);
  for (const z of [yard.z + 1, yard.z + 67]) for (const y of [0.5, 2.2]) g.cyl([yard.x - 22, y, z], [yard.x + 86, y, z], 0.03, 0.03, 4, C.dark, M.metal);
  for (const [x, z] of [[yard.x + 30, yard.z + 24], [yard.x + 33, yard.z + 25], [yard.x + 71, yard.z + 45]]) person(g, [x, 0.2, z], C.orange, 1.8, C.yellow);
  // lamps along the campus roads
  for (let x = -176; x <= 180; x += 32) for (const z of [103, -63]) {
    g.cyl([x, 0, z], [x, 7.5, z], 0.14, 0.1, 8, C.dark, M.metal);
    g.box([x, 7.6, z + (z > 0 ? -0.8 : 0.8)], [0.3, 0.18, 1.5], C.dark, M.metal, 0.04);
    g.box([x, 7.5, z + (z > 0 ? -1.2 : 1.2)], [0.24, 0.03, 0.7], [2.6, 2.0, 1.2], M.glow);
  }
  // cars parked in rows
  const cars: number[][][] = [[], [], []];
  for (let i = 0; i < 64; i++) {
    const x = -176 + (i % 32) * 3.0 + (i > 31 ? 228 : 0), z = 110 + Math.floor(i / 32) * 0;
    if (R() < 0.3) continue;
    cars[i % 3].push(place([x, 0.1, z], R() < 0.5 ? 0 : Math.PI, 1));
  }
  [hex("#e8e6e0"), hex("#7a1f1a"), hex("#22344e")].forEach((col, i) => r.batch(w, car(col), cars[i]));

  // ------------------------------------------------ the masts: from the station south to the substation
  const mast = new Geo();
  const ends = pylon(mast, 44);
  const spots: [V3, number][] = ([[PLANT[0] - 10, -628], [44, -520], [12, -410], [-24, -300], [-66, -196], [-108, -92], [-128, 36], [-132, 104]] as [number, number][]).map(([x, z]) => [[x, Math.max(0, H(x, z)) - 0.2, z], -0.14] as [V3, number]);
  spots[spots.length - 1] = [[-127, -0.2, 118], 0];
  spots[spots.length - 2] = [[-198, -0.2, 34], -0.55];
  r.batch(w, mast, spots.slice(0, -1).map(([p, yaw]) => place(p, yaw)));
  const lineGeo = new Geo();
  const lines = wires(lineGeo, spots, ends, 0.13, 7);
  r.batch(w, lineGeo, [place([0, 0, 0])], "solid", false);
  // power running south along the wires, and water with it from the north
  const puls: any[] = [];
  lines.forEach((pts, k) => puls.push(...streaks(pts, E.power, 14, 0.42, 0.55, 40 + k)));
  w.parts.pulses = r.puffs(w, puls, "pulses");

  // ------------------------------------------------ the power station
  const [px, , pz] = PLANT;
  g.box([px, 0.02, pz], [360, 0.2, 130], hex("#8f8a7e"), M.ground);
  const tower = (x: number, z: number, hgt: number, base: number) => {
    const prof: [number, number][] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const throat = 0.62, at = 0.74;
      const rr = base * Math.sqrt(throat * throat + (t < at ? (1 - throat * throat) * ((at - t) / at) ** 2 : 0.55 * (1 - throat * throat) * ((t - at) / at) ** 2 * 2.4));
      prof.push([rr, 7 + t * (hgt - 7)]);
    }
    g.lathe([x, 0, z], prof, 72, (y) => (y > hgt - 5 ? hex("#8d877b") : hex("#c4bfb2")), M.concrete);
    g.lathe([x, 0, z], prof.map(([r, y]) => [r - 0.7, y] as [number, number]), 72, hex("#4a4740"), M.concrete, true);
    for (let k = 0; k < 44; k++) {
      const a = (k / 44) * 6.283;
      const r0 = prof[0][0];
      for (const s of [-1, 1]) g.cyl([x + Math.cos(a) * (r0 + 1.6), 0, z + Math.sin(a) * (r0 + 1.6)], [x + Math.cos(a + s * 0.07) * r0, 7.2, z + Math.sin(a + s * 0.07) * r0], 0.45, 0.4, 6, C.concrete, M.concrete, false);
    }
    g.cyl([x, 0, z], [x, 1.2, z], base + 3, base + 3, 72, C.concrete, M.concrete);
    return hgt;
  };
  const towers: V3[] = [[px - 88, 0, pz - 12], [px - 26, 0, pz - 30]];
  towers.forEach(([x, , z], i) => tower(x, z, 86 - i * 6, 27 - i * 2));
  // turbine hall, boiler house, tank, the striped chimney with its lamps, the pumps by the river
  g.box([px + 56, 11, pz - 4], [76, 22, 34], hex("#c9c2b2"), M.paint, 0.4);
  g.box([px + 56, 22.6, pz - 4], [78, 1.4, 36], C.dark, M.matte, 0.3);
  for (let i = 0; i < 12; i++) g.box([px + 22 + i * 6.3, 12, pz + 13.1], [3.6, 13, 0.3], hex("#27323d"), M.window, 0.1);
  g.box([px + 68, 19, pz - 40], [44, 38, 26], hex("#9aa0a6"), M.paint, 0.4);
  for (let y = 6; y < 38; y += 6) g.box([px + 68, y, pz - 26.8], [44.5, 0.4, 0.5], C.dark, M.metal);
  for (const x of [px + 52, px + 68, px + 84]) pipe(g, [[x, 24, pz - 26], [x, 29, pz - 16], [x, 23, pz - 10]], 1.5, hex("#b9b4a8"), { every: 7 });
  const chim: V3 = [px + 116, 0, pz - 36];
  for (let i = 0; i < 12; i++) g.cyl([chim[0], i * 9.5, chim[2]], [chim[0], (i + 1) * 9.5, chim[2]], 5.0 - i * 0.2, 5.0 - (i + 1) * 0.2, 24, i % 2 ? hex("#e8e2d6") : hex("#a93a2c"), M.paint, i === 11);
  for (const y of [57, 114]) for (let a = 0; a < 6.28; a += 1.57) g.ball([chim[0] + Math.cos(a) * (5.2 - y / 48), y, chim[2] + Math.sin(a) * (5.2 - y / 48)], 0.5, 8, 6, [3, 0.25, 0.1], M.glow);
  g.cyl([px + 132, 0, pz + 16], [px + 132, 12, pz + 16], 13, 13, 40, hex("#d8d4c8"), M.paint);
  g.ball([px + 132, 12, pz + 16], [13, 3, 13], 40, 12, hex("#d8d4c8"), M.paint);
  for (const x of [px - 20, px - 6]) pipe(g, [[x, 1.6, pz + 14], [x, 1.6, pz - 60], [x + 4, 1.6, pz - 100], [x + 4, -3, riverCentre(x) + 14]], 1.5, hex("#2f6a5e"), { every: 8 });
  g.box([px - 9, 1.6, riverCentre(px - 9) + 30], [26, 5.2, 12], C.ivory, M.window, 0.3);
  // the station's own yard and masts' first stop
  for (let i = 0; i < 4; i++) gantry(px - 46 + i * 17, pz + 42, 13, 12);
  for (let i = 0; i < 4; i++) {
    g.box([px - 46 + i * 17, 2.2, pz + 26], [6, 4.4, 4.4], hex("#8a9489"), M.paint, 0.3);
    for (let p = -1; p <= 1; p++) g.tube(sag([px - 46 + i * 17 + p * 1.6, 6.8, pz + 26], [px - 46 + i * 17 + p * 3.6, 10.6, pz + 42], 0.5, 8), 0.07, 4, C.steel, M.metal, false);
    g.tube(sag([px - 46 + i * 17, 10.8, pz + 42], [spots[0][0][0] - 6 + i * 4, 29, spots[0][0][2]], 2.5, 16), 0.09, 4, C.dark, M.metal, false);
  }

  // ------------------------------------------------ the dam
  const nx = 260;
  const xs = Array.from({ length: nx }, (_, i) => -HALF + (2 * HALF * i) / (nx - 1));
  const face: V3[][] = [], back: V3[][] = [];
  for (let j = 0; j <= 56; j++) {
    const y = -8 + (CREST + 8) * (j / 56);
    const batter = Math.max(CREST - y - 4, 0) ** 1.05 * 0.5;
    face.push(xs.map((x) => [x, y, arcZ(x) + 5 + batter] as V3));
    back.push(xs.map((x) => [x, y, arcZ(x) - 5 - Math.max(CREST - y, 0) * 0.05] as V3));
  }
  const conc = hex("#b3ab9b");
  g.surface(face, conc, M.concrete);
  g.surface(back, conc, M.concrete, true);
  g.surface([xs.map((x) => [x, CREST, arcZ(x) - 5] as V3), xs.map((x) => [x, CREST, arcZ(x) + 5] as V3)], hex("#c9c3b4"), M.concrete, true);
  for (const s of [-4.4, 4.4]) railing(g, Array.from({ length: 41 }, (_, i) => { const x = -HALF + (i * HALF) / 20; return [x, CREST, arcZ(x) + s] as V3; }), 1.3, C.ivory, 2.2, 0.12);
  for (let k = -3; k <= 3; k++) {
    const x = k * 11.5;
    g.box([x - 5.75, (LEVEL - 16 + CREST + 6) / 2, arcZ(x - 5.75) + 7], [2.6, CREST + 6 - (LEVEL - 16), 16], hex("#cbc5b6"), M.concrete, 0.3);
    if (k < 3) {
      g.box([x, LEVEL - 4.5, arcZ(x) + 2.5], [9, 11, 1.0], hex("#4a5258"), M.metal, 0.2);
      for (let y = LEVEL - 9; y < LEVEL + 1; y += 2) g.box([x, y, arcZ(x) + 3.2], [9.2, 0.35, 0.4], C.steel, M.metal);
      g.box([x, CREST + 5.6, arcZ(x) + 4], [11.6, 1.0, 9], hex("#cbc5b6"), M.concrete, 0.15);
      g.box([x, CREST + 7, arcZ(x) + 2], [3, 1.8, 3], C.blue, M.paint, 0.2);
    }
  }
  g.box([xs[0] + HALF - 40.25, (LEVEL - 16 + CREST + 6) / 2, arcZ(-40.25) + 7], [2.6, CREST + 6 - (LEVEL - 16), 16], hex("#cbc5b6"), M.concrete, 0.3);
  for (const tx of [-64, 64]) {
    g.box([tx, CREST + 6.5, arcZ(tx)], [10, 13, 13], hex("#d4cdbd"), M.window, 0.3);
    g.box([tx, CREST + 13.6, arcZ(tx)], [11.4, 1.2, 14.4], C.roof, M.matte, 0.3);
    g.cyl([tx, CREST + 14, arcZ(tx)], [tx, CREST + 20, arcZ(tx)], 0.14, 0.07, 6, C.dark, M.metal);
  }
  for (let x = -124; x <= 124; x += 15.5) {
    g.cyl([x, CREST, arcZ(x) - 3.6], [x, CREST + 4.2, arcZ(x) - 3.6], 0.12, 0.09, 6, C.dark, M.metal);
    g.ball([x, CREST + 4.35, arcZ(x) - 3.6], 0.34, 8, 6, [2.4, 1.8, 1.0], M.glow);
  }
  for (const x of [-105, -82, 82, 105]) g.box([x, 30, arcZ(x) + 5 + 17], [3, 56, 9], conc, M.concrete, 0.4);
  // penstocks down to the power houses at the foot
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const x = s * (52 + k * 14);
      pipe(g, [[x, 40, arcZ(x) + 14], [x, 24, arcZ(x) + 30], [x, 6, arcZ(x) + 44], [x, 5, arcZ(x) + 56]], 2.6, hex("#4f6f74"), { every: 9 });
    }
    const hx = s * 66, hz = arcZ(66) + 66;
    g.box([hx, 6, hz], [46, 14, 20], hex("#d0c9b8"), M.window, 0.5);
    g.box([hx, 13.8, hz], [48, 1.6, 22], C.roof, M.matte, 0.4);
    for (let k = 0; k < 3; k++) {
      const x = hx - 14 + k * 14;
      for (const dx of [-3.5, 3.5]) g.cyl([x + dx, -1, hz + 19], [x + dx, 16, hz + 19], 0.3, 0.25, 6, C.steel, M.metal);
      g.cyl([x - 4.5, 16, hz + 19], [x + 4.5, 16, hz + 19], 0.25, 0.25, 6, C.steel, M.metal);
    }
  }
  // the chute's two walls
  for (const s of [-1, 1]) g.box([s * 42, 2, arcZ(0) + 70], [2.4, 14, 84], conc, M.concrete, 0.3);
  // a road along the east shore and houses below
  const road: V3[] = [];
  for (let z = -1010; z >= -1225; z -= 18) road.push([150 + 40 * smooth(-1040, -1180, z) - 40 * smooth(-1180, -1230, z), 0, z]);
  for (let i = 0; i < road.length; i++) road[i][1] = Math.max(1.5, H(road[i][0], road[i][2])) + 0.6;
  for (let i = 0; i < road.length - 1; i++) g.tube([road[i], road[i + 1]], 3.2, 6, hex("#565350"), M.asphalt);
  r.batch(w, g);

  // ------------------------------------------------ water
  const lake = new Geo();
  lake.ground(-520, 520, -2620, DAM_Z - 3, 130, 170, () => LEVEL, () => C.water, M.water);
  // keep the lake inside its dam: rows behind the arc are pulled back to it
  for (let i = 0; i < lake.n; i++) {
    const q = i * 11, x = lake.v[q], z = lake.v[q + 2];
    if (Math.abs(x) <= HALF + 8) {
      const lim = arcZ(Math.min(HALF, Math.max(-HALF, x))) - 4;
      if (z > lim) lake.v[q + 2] = lim;
    }
  }
  r.batch(w, lake, [place([0, 0, 0], 0, 1, [1, 1, 1], [1, 0, 0.07, 0.8])], "water", false);
  // vapour off the lake, in ten lots, each in two colours: written off to power, or to something else
  const lots: { power: any; other: any }[] = [];
  for (let k = 0; k < 10; k++) {
    const list: Puff[] = [];
    for (let i = 0; i < 16; i++) {
      let x = 0, z = 0;
      for (let tries = 0; tries < 40; tries++) {
        x = -230 + R() * 460;
        z = -1330 - R() * 700;
        if (H(x, z) < LEVEL - 8) break;
      }
      plume(list, [x, LEVEL + 1, z], 6, 70, 12, [22, 0, -10], 300 + k * 37 + i, 0.04);
    }
    const power = r.puffs(w, list.map((q) => ({ ...q, col: [1.25, 0.66, 0.16] as V3 })), "evap");
    const other = r.puffs(w, list.map((q) => ({ ...q, col: [0.86, 0.93, 0.97] as V3 })), "evap");
    lots.push({ power, other });
  }
  w.parts.lots = lots;
  const river = new Geo();
  river.ground(-720, 720, -900, -750, 200, 24, () => -3.2, () => C.water, M.water);
  river.ground(-60, 60, arcZ(0) + 20, -895, 12, 60, () => -3.2, () => C.water, M.water);
  r.batch(w, river, [place([0, 0, 0], 0, 1, [1, 1, 1], [0, 0, 0.11, 1])], "water", false);
  // the chute: white water over the sill, and spray where it lands
  const chute = new Geo();
  const sheet: V3[][] = [];
  for (let j = 0; j <= 40; j++) {
    const t = j / 40, y = LEVEL - 10 - t * (LEVEL - 7);
    const batter = Math.max(CREST - y - 4, 0) ** 1.05 * 0.5;
    sheet.push(Array.from({ length: 80 }, (_, i) => {
      const x = -36 + (72 * i) / 79;
      return [x, y + 0.8 * (noise(x / 2.5, t * 18, 4) - 0.5) * t * 3, arcZ(x) + 6.4 + batter + 3.2 * t * t + 0.7 * Math.sin(x * 1.9 + t * 9) * t] as V3;
    }));
  }
  chute.surface(sheet, [0.72, 0.82, 0.84], M.snow, false);
  for (let i = 0; i < 260; i++) {
    const x = -38 + R() * 76, z = arcZ(x) + 42 + R() * R() * 34;
    chute.ball([x, -2.6 + R() * 1.2, z], [1.2 + R() * 2.4, 0.5 + R(), 1.2 + R() * 2.4], 8, 5, [0.66, 0.74, 0.76], M.snow);
  }
  r.batch(w, chute, [place([0, 0, 0])], "solid", false);
  const falls: any[] = [];
  for (let i = 0; i < 520; i++) {
    const x = -34 + R() * 68;
    const top: V3 = [x, LEVEL - 9, arcZ(x) + 7], mid: V3 = [x, LEVEL * 0.42, arcZ(x) + 24], bot: V3 = [x + (R() - 0.5) * 4, -1, arcZ(x) + 41 + R() * 6];
    falls.push({ a: top, b: mid, c: bot, col: [0.55, 0.72, 0.78], phase: R(), size: 0.34, speed: 0.34 + R() * 0.1, kind: 1 });
  }
  r.puffs(w, falls, "falls");
  const spray: Puff[] = [];
  for (let k = 0; k < 9; k++) plume(spray, [-32 + k * 8, -1, arcZ(-32 + k * 8) + 45], 26, 17, 3.4, [0, 0, 9], 60 + k, 0.11);
  r.puffs(w, spray, "spray");

  // ------------------------------------------------ vapour: from the great towers, the chimney and the campus
  const big: Puff[] = [];
  towers.forEach(([x, , z], i) => plume(big, [x, 86 - i * 6, z], 150, 120 + i * 14, 13, [80, 0, -34], 80 + i, 0.028, E.vapour, 1.6));
  w.parts.steam = r.puffs(w, big, "steam");
  const smoke: Puff[] = [];
  plume(smoke, [chim[0], 115, chim[2]], 60, 60, 4, [60, 0, -26], 90, 0.035, [0.62, 0.62, 0.64]);
  r.puffs(w, smoke, "smoke");
  const small: Puff[] = [];
  cells.forEach((c, i) => plume(small, [c[0], c[1] + 0.3, c[2]], 16, 15, 1.9, [8, 0, -3], 200 + i, 0.09));
  w.parts.campus = r.puffs(w, small, "campus");

  // ------------------------------------------------ woods, hedgerow trees, houses
  const broad: number[][] = [], pine: number[][] = [];
  const clear = (x: number, z: number) => {
    if (Math.max(Math.abs(x) - 200, Math.abs(z - 40) - 165) < 0) return false;
    if (Math.abs(x - PLANT[0]) < 200 && Math.abs(z - PLANT[2]) < 82) return false;
    if (Math.abs(z - riverCentre(x)) < 30) return false;
    for (const [p] of spots) if (Math.hypot(x - p[0], z - p[2]) < 13) return false;
    return true;
  };
  for (let i = 0; i < 9000 && broad.length < 2400; i++) {
    const x = -700 + R() * 1400, z = -980 + R() * 1480;
    if (!clear(x, z) || noise(x / 70, z / 70, 77) < 0.60) continue;
    const y = H(x, z);
    if (y > 16) continue;
    broad.push(place([x, y - 0.3, z], R() * 6, [7 + R() * 5, 7 + R() * 6, 7 + R() * 5], [0.85 + R() * 0.3, 0.85 + R() * 0.3, 0.85]));
  }
  for (let i = 0; i < 90000 && pine.length < 9500; i++) {
    const x = -700 + R() * 1400, z = -2500 + R() * 1560;
    const y = H(x, z);
    const onLake = z < DAM_Z && y < LEVEL + 4;
    if (onLake || y < 2 || y > 210 || noise(x / 95, z / 95, 55) < 0.40) continue;
    if (Math.abs(H(x + 6, z) - y) + Math.abs(H(x, z + 6) - y) > 11) continue;
    if (Math.abs(x) < HALF + 24 && Math.abs(z - arcZ(x)) < 46) continue;
    if (Math.abs(x) < 96 && z > DAM_Z - 60 && z < DAM_Z + 70) continue;
    if (x > 70 && x < 165 && z > -1185 && z < -1045) continue;
    pine.push(place([x, y - 1.2, z], R() * 6, [9 + R() * 6, 11 + R() * 9, 9 + R() * 6], [0.8 + R() * 0.4, 0.85 + R() * 0.3, 0.8 + R() * 0.3]));
  }
  for (let i = 0; i < 700; i++) {
    const x = -200 + R() * 400, z = 266 + R() * 80;
    pine.push(place([x, -0.2, z], R() * 6, 6 + R() * 6));
  }
  r.batch(w, broadLite(4), broad);
  r.batch(w, conifer(9), pine);
  const homes: number[][][] = [[], [], []];
  for (const [cx, cz, n] of [[-330, -180, 46], [300, -300, 40], [-250, -560, 26], [330, 80, 34], [-360, 230, 30]] as [number, number, number][])
    for (let i = 0; i < n; i++) {
      const x = cx + (R() - 0.5) * 150, z = cz + (R() - 0.5) * 120;
      if (!clear(x, z)) continue;
      homes[i % 3].push(place([x, H(x, z), z], R() < 0.5 ? R() * 0.3 : Math.PI / 2 + R() * 0.3, 1 + R() * 0.25));
    }
  [1, 2, 3].forEach((k, i) => r.batch(w, house(k * 13), homes[i]));
  // the country road that follows the masts
  const way = new Geo();
  const rp: V3[] = smoothPath([[-62, 0, -56], [-92, 0, -150], [-70, 0, -270], [-6, 0, -420], [60, 0, -540], [40, 0, -640]], 16).map(([x, , z]) => [x, H(x, z) + 0.25, z]);
  way.surface([rp.map(([x, y, z]) => [x - 4, y, z] as V3), rp.map(([x, y, z]) => [x + 4, y, z] as V3)], hex("#3a3a3c"), M.asphalt, false);
  r.batch(w, way, [place([0, 0, 0])], "solid", false);

  // lamps for the night
  w.lamps = [
    { p: [-90, 12, 96], s: 180, c: [1.0, 0.74, 0.4] },
    { p: [30, 12, 96], s: 180, c: [1.0, 0.74, 0.4] },
    { p: [-60, 10, 130], s: 160, c: [0.7, 0.84, 1.0] },
    { p: [px + 50, 16, pz + 24], s: 300, c: [1.0, 0.74, 0.4] },
    { p: [-64, CREST + 12, arcZ(64) + 14], s: 260, c: [1.0, 0.76, 0.44] },
    { p: [64, CREST + 12, arcZ(64) + 14], s: 260, c: [1.0, 0.76, 0.44] },
    { p: [0, 12, arcZ(0) + 56], s: 200, c: [0.5, 0.75, 1.0] },
  ];
  w.parts.fans = r.batch(w, fanBlades(), cells.map((c) => place([c[0], 6.45, c[2]], 0, 1.15)), "solid", false);
  w.parts.cells = cells;
  w.parts.towers = towers;
  w.marks = {
    substation: [-100, 16, 138], halls: [-22, 13, -12], meter: [-122, 9, 138], cooling: [-12, 12, -42], campusSteam: [-24, 26, 18],
    line: [-24, 46, -300], station: [PLANT[0] - 88, 92, pz - 12], turbine: [px + 56, 24, pz - 4], river: [px - 60, 0, riverCentre(px - 60)],
    dam: [0, CREST + 8, arcZ(0)], lake: [0, LEVEL, -1640], shore: [170, LEVEL + 20, -1420], gates: [0, LEVEL - 4, arcZ(0) + 4],
  };
  return w;
}

// ---------------------------------------------------------------- how the land is lit
const look = (n: boolean, haze = 1) =>
  n
    ? night({ sun: [0.5, 0.42, 0.58], sunCol: [0.30, 0.44, 0.82], fogP: [0.00046 * haze, 0.008, 0, 0.8], ao: [0.8, 3.2], glow: 1.1, exposure: 1.5, thresh: 0.85 })
    : day({ sun: [-0.74, 0.42, 0.40], sunCol: [4.3, 3.25, 2.2], sky: [0.22, 0.40, 0.82], fog: [0.80, 0.72, 0.66], fogP: [0.00044 * haze, 0.0085, 0, 1.2], ao: [0.95, 3.2], rays: 0.5 });

/** the sun's box follows what is being looked at, so shadows stay crisp where the eye is */
function shadowBox(w: World, at: V3, size: number) {
  const snap = size / 16;
  const x = Math.round(at[0] / snap) * snap, z = Math.round(at[2] / snap) * snap;
  w.lo = [x - size, -12, z - size];
  w.hi = [x + size, 190, z + size];
}
function turn(r: import("../engine").Renderer, w: World, t: number) {
  r.update(w, w.parts.fans, (w.parts.cells as V3[]).map((c, i) => place([c[0], 6.45, c[2]], t * 5 + i, 1.15)), false);
  w.mirrorY = null;
  w.paint[1] = 0;
  for (const lot of w.parts.lots as { power: any; other: any }[]) lot.power.visible = lot.other.visible = false;
}

export const meter: Scene = {
  id: "meter",
  world: "land",
  wipe: 0,
  build: buildLand,
  look: (n) => look(n, 0.85),
  cam(p, a) {
    const m = move([
      [0, [-166, 7, 196], [-124, 7, 142], 40],
      [0.45, [-108, 26, 214], [-108, 6, 134], 38],
      [1, [-40, 98, 240], [-52, 6, 62], 36],
    ], p);
    return frame(m, a, 1, 6000, { ox: 0.2, oy: 0.3 });
  },
  tick(r, w, p, t) {
    turn(r, w, t);
    shadowBox(w, [-80, 0, 90 - p * 40], 150);
  },
};

export const onsite: Scene = {
  id: "onsite",
  world: "land",
  wipe: 0,
  build: buildLand,
  look: (n) => look(n, 0.85),
  cam(p, a) {
    const m = move([
      [0, [-40, 98, 240], [-52, 6, 62], 36],
      [0.5, [-98, 40, -30], [-28, 6, -30], 36],
      [1, [-64, 15, -62], [4, 10, -40], 42],
    ], p);
    return frame(m, a, 1, 6000, { ox: 0.2, oy: 0.3 });
  },
  tick(r, w, p, t) {
    turn(r, w, t);
    shadowBox(w, [-30, 0, 20 - p * 40], 130);
  },
};

export const grid: Scene = {
  id: "grid",
  world: "land",
  wipe: 0,
  build: buildLand,
  look: (n) => look(n, 0.85),
  cam(p, a) {
    const m = move([
      [0, [-64, 15, -62], [4, 10, -40], 42],
      [0.16, [-128, 58, -30], [-80, 30, -200], 46],
      [0.4, [-72, 50, -196], [-10, 30, -370], 46],
      [0.62, [4, 46, -368], [40, 34, -560], 46],
      [0.82, [-118, 58, -505], [36, 52, -715], 46],
      [1, [-205, 112, -450], [30, 56, -712], 42],
    ], p, false);
    return frame(m, a, 1, 6000, { ox: 0.2, oy: 0.3 });
  },
  tick(r, w, p, t) {
    turn(r, w, t);
    const k = Math.min(1, p / 0.85);
    shadowBox(w, [-40 + 60 * k, 0, -60 - 640 * k], 210);
  },
};

export const dam: Scene = {
  id: "dam",
  world: "land",
  wipe: 8,
  edge: [0.5, 1.6, 2.2],
  build: buildLand,
  look: (n) => look(n, 0.85),
  cam(p, a) {
    const m = move([
      [0, [-205, 112, -450], [30, 56, -712], 42],
      [0.16, [-150, 120, -820], [-10, 44, -1150], 40],
      [0.32, [118, 20, -1075], [-14, 40, -1270], 40],
      [0.48, [112, 92, -1150], [-16, 56, -1300], 40],
      [0.68, [150, 235, -1050], [-10, 40, -1420], 40],
      [1, [40, 350, -965], [-14, 2, -1530], 40],
    ], p, false);
    return frame(m, a, 1 + 2 * smooth(0, 0.2, p), 9000, { ox: 0.2, oy: 0.3 - 0.04 * smooth(0, 0.3, p) });
  },
  tick(r, w, p, t, s) {
    turn(r, w, t);
    const k = smooth(0, 0.3, p);
    shadowBox(w, [0, 0, -712 - 540 * k - 260 * smooth(0.55, 0.9, p)], 210 + 240 * smooth(0.55, 0.9, p));
    w.mirrorY = p > 0.42 ? LEVEL : null;
    const show = smooth(0.6, 0.8, p);
    const share = [1, 0.23, 0][s.rule];
    w.paint = [share, show, 24, 0];
    (w.parts.lots as { power: any; other: any }[]).forEach((lot, i) => {
      const charged = (i + 0.5) / 10 < share;
      lot.power.visible = charged;
      lot.other.visible = !charged;
      lot.power.amount = lot.other.amount = show * 0.42;
    });
  },
};

