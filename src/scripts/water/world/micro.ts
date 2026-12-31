/** The small end of the journey, on a studio sweep: the fins and gates of transistors with their electrons; the copper
    wiring stacked above them; the whole package of an accelerator taken apart layer by layer. */
import { World, type Puff, type Renderer } from "../engine";
import { C, E, Geo, M, frame, hex, mix3, motes, move, night, day, place, rng, screw, streaks, type Scene, type V3 } from "./kit";

export function sweep(r: Renderer, w: World, y: number, fade: number) {
  const g = new Geo();
  g.ground(-fade * 2.2, fade * 2.2, -fade * 2.2, fade * 2.2, 8, 8, () => y, () => [0.5, 0.5, 0.5], M.water);
  r.batch(w, g, [place([0, 0, 0], 0, 1, [1, 1, 1], [0, 0, fade, -1])], "water", false);
  w.mirrorY = y;
}
export function studio(n: boolean, o: { sun?: V3; glow?: number; ao?: number; key?: number } = {}) {
  const k = o.key ?? 1;
  return n
    ? night({ sun: o.sun ?? [-0.5, 0.7, 0.35], sunCol: [0.8 * k, 0.95 * k, 1.35 * k], sky: [0.008, 0.012, 0.024], gnd: [0.03 * k, 0.022 * k, 0.018 * k], fog: [0.0015, 0.002, 0.004], fogP: [0, 0, 0, 0.1], stars: 0, clouds: 0, rays: 0, ao: [0.9, o.ao ?? 1], glow: o.glow ?? 1.25, thresh: 1.0, exposure: 1.3, vignette: 0.34, contrast: 1.26, lift: [0, 0.001, 0.004], box: 1.25 })
    : day({ sun: o.sun ?? [-0.52, 0.68, 0.42], sunCol: [2.8, 2.66, 2.46], sky: [0.66, 0.72, 0.84], gnd: [0.42, 0.40, 0.37], fog: [1.02, 1.05, 1.10], fogP: [0, 0, 0, 0.15], clouds: 0, rays: 0, ao: [1, o.ao ?? 1], glow: o.glow ?? 0.3, thresh: 2.2, exposure: 0.95, vignette: 0.08, sat: 1.28, contrast: 1.3, box: 0.32 });
}

/** an eight-sided gem around a fin: the grown source or drain */
function epi(g: Geo, at: V3, rx: number, ry: number, rz: number, col: V3) {
  const p: V3[] = [[at[0] - rx, at[1], at[2]], [at[0] + rx, at[1], at[2]], [at[0], at[1] - ry, at[2]], [at[0], at[1] + ry, at[2]], [at[0], at[1], at[2] - rz], [at[0], at[1], at[2] + rz]];
  const f = [[0, 3, 5], [5, 3, 1], [1, 3, 4], [4, 3, 0], [0, 5, 2], [5, 1, 2], [1, 4, 2], [4, 0, 2]];
  for (const [a, b, c] of f) {
    const u: V3 = [p[b][0] - p[a][0], p[b][1] - p[a][1], p[b][2] - p[a][2]], v: V3 = [p[c][0] - p[a][0], p[c][1] - p[a][1], p[c][2] - p[a][2]];
    const n: V3 = [u[2] * v[1] - u[1] * v[2], u[0] * v[2] - u[2] * v[0], u[1] * v[0] - u[0] * v[1]];
    const l = Math.hypot(...n) || 1, nn: V3 = [-n[0] / l, -n[1] / l, -n[2] / l];
    g.tri(g.vert(p[a], nn, col, M.plastic), g.vert(p[c], nn, col, M.plastic), g.vert(p[b], nn, col, M.plastic));
  }
}

// ---------------------------------------------------------------- one transistor, then billions (1 unit = 5 nm)
const PITCH: V3 = [16.8, 0, 8.6];
/** a FinFET: the fin along x (source left, drain right), the gate folded over it along z. `clear` gathers the parts
    left out of the solid form so that the hero's channel can be seen through glass */
function fet(g: Geo, clear: Geo | null, hero = false) {
  g.box([0, -1.2, 0], [16.72, 2.4, 8.52], hex("#252d3d"), M.metal, 0.12);
  for (const s of [-1, 1]) g.box([0, 0.45, s * 2.4], [16.72, 0.9, 3.72], hex("#c3ccd9"), M.plastic, 0.1);
  g.box([0, 0.45, 0], [16.72, 0.9, 0.9], hex("#8fa0bb"), M.plastic);
  if (!clear) g.box([0, 2.85, 0], [14, 3.9, 0.9], hex("#5c8ed6"), M.metal, 0.16);
  for (const x of [-4.7, 4.7]) epi(g, [x, 3.7, 0], 1.75, 2.0, 1.85, x < 0 ? hex("#3d9c86") : hex("#41918f"));
  // the thin insulator, the gate metal over it, the spacers behind
  for (const s of [-1, 1]) (clear && s > 0 ? clear : g).box([0, 2.95, s * 0.56], [3.0, 4.1, 0.16], hex("#f0d778"), clear && s > 0 ? M.glass : M.plastic);
  g.box([0, 2.85, -1.72], [3.0, 3.9, 2.16], hex("#c59a4c"), M.gold, 0.18);
  (clear ?? g).box([0, 2.85, 1.72], [3.0, 3.9, 2.16], hex("#e3bb6a"), clear ? M.glass : M.gold, 0.18);
  g.box([0, 5.75, 0], [3.0, 1.9, 5.6], hex("#c59a4c"), M.gold, 0.22);
  for (const x of [-1.78, 1.78]) g.box([x, 3.8, -1.9], [0.42, 5.8, 2.0], hex("#e6e0d0"), M.plastic, 0.1);
  // contacts up to the first wires
  for (const x of [-4.7, 4.7]) {
    g.box([x, 7.6, 0], [1.5, 4.2, 2.3], hex("#b9c1cc"), M.gold, 0.3);
    g.box([x, 10.0, hero ? -1.6 : 0], [2.0, 0.8, hero ? 6.0 : 5.0], hex("#cf7f45"), M.gold, 0.16);
  }
  g.box([0, 8.2, -1.7], [1.3, 3.2, 1.3], hex("#b9c1cc"), M.gold, 0.3);
  g.box([0, 10.1, -3.0], [2.0, 0.8, 3.6], hex("#cf7f45"), M.gold, 0.16);
}

export const gate: Scene = {
  id: "gate",
  world: "gate",
  wipe: 9,
  focus: { mark: "base", of: "to" },
  edge: [0.5, 1.6, 2.4],
  build(r) {
    const w = new World();
    w.lo = [-40, -3, -34]; w.hi = [40, 14, 34];
    w.psoft = 0.5;
    const g = new Geo(), clear = new Geo();
    fet(g, clear, true);
    r.batch(w, g);
    const fin = new Geo();
    fin.box([0, 2.85, 0], [14, 3.9, 0.9], hex("#3f7fe0"), M.glass, 0.16);
    r.batch(w, fin, [place([0, 0, 0], 0, 1, [1, 1, 1], [0.3, 0, 0, 0])], "glass");
    r.batch(w, clear, [place([0, 0, 0], 0, 1, [1, 1, 1], [0.05, 0, 0, 0])], "glass");
    const one = new Geo();
    fet(one, null);
    const cells: V3[] = [];
    for (let i = -6; i <= 6; i++) for (let j = -8; j <= 6; j++) if (i || j) cells.push([i * PITCH[0], 0, j * PITCH[2]]);
    w.parts.cells = cells;
    w.parts.array = r.batch(w, one, cells.map((c) => place([c[0], -30, c[2]])), "solid", true);
    // the gate's own lamp: lit while it holds the channel open
    const tell = new Geo();
    tell.box([0, 10.0, -1.7], [1.32, 0.22, 1.32], [0.2, 1.1, 2.0], M.glow, 0.05);
    w.parts.tell = r.batch(w, tell, [place([0, 0, 0])], "solid", false);
    const R = rng(3);
    const run: Puff[] = [];
    for (let i = 0; i < 110; i++) {
      const y = 1.5 + R() * 3.0, z = (R() - 0.5) * 0.5 + 0.12, a = -6.4 + R() * 9;
      run.push({ a: [a, y, z], b: [a + 2, y, z], c: [a + 4, y, z], col: [0.25, 1.0, 2.3], phase: R(), size: 0.085, speed: 0.55 + R() * 0.5, kind: 1 });
    }
    w.parts.run = r.puffs(w, run, "electrons");
    const wait: Puff[] = motes([-4.7, 3.6, 0.3], [2.6, 2.6, 2.6], 70, 0.07, [0.3, 1.1, 2.4], 5);
    r.puffs(w, wait, "waiting");
    w.parts.heat = r.puffs(w, motes([0, 6.6, 0], [4, 4, 6], 70, 0.08, [2.4, 0.6, 0.12], 8), "heat");
    sweep(r, w, -2.45, 120);
    w.lamps = [{ p: [0, 4, 3.6], s: 7, c: [0.35, 0.8, 1.0] }, { p: [-14, 12, 14], s: 60, c: [1.0, 0.86, 0.66] }];
    w.marks = { source: [-4.7, 5.6, 1.6], gate: [0, 6.8, 2.6], drain: [4.7, 5.6, 1.6], fin: [3.1, 4.8, 0.45], oxide: [6.6, 0.95, 3.6], base: [0, 2, 0] };
    return w;
  },
  look: (n) => studio(n, { ao: 1.2, key: 1.25 }),
  cam(p, a) {
    const m = move([
      [0, [-12.5, 12.0, 24], [0, 4.4, 0], 30],
      [0.28, [-17, 13, 26], [0, 4.0, 0], 30],
      [0.62, [-30, 34, 50], [0, 1.0, -5], 31],
      [1, [-40, 80, 92], [0, -2, -10], 31],
    ], p);
    const c = frame(m, a, 0.5, 900, { ox: 0.26, oy: 0.3 });
    c.focus = Math.hypot(...m.eye.map((v, i) => v - [0, 4, 0][i]));
    c.blur = 0.9 * (1 - p);
    return c;
  },
  tick(r, w, p, t) {
    const u = (t / 2.8) % 1, on = u < 0.66;
    (w.parts.run as any).amount = on ? Math.min(1, u * 12, (0.66 - u) * 14) : 0.0;
    (w.parts.heat as any).amount = on ? 0.12 : Math.exp(-(u - 0.66) * 7);
    r.update(w, w.parts.tell, [place([0, 0, 0], 0, 1, [1, 1, 1], [on ? 1.2 : -0.85, 0, 0, 0])], false);
    w.lamps[0].s = on ? 8 : 1.5;
    // the neighbours come up out of the floor, ring after ring
    r.update(w, w.parts.array, (w.parts.cells as V3[]).map((c) => {
      const d = Math.hypot(c[0] / PITCH[0], c[2] / PITCH[2] / 1.6);
      const k = Math.min(1, Math.max(0, (p - 0.2 - d * 0.045) / 0.2));
      return place([c[0], -30 * (1 - k * k * (3 - 2 * k)), c[2]]);
    }), true);
  },
};

// ---------------------------------------------------------------- the wiring above them (1 unit = 100 nm)
export const wires: Scene = {
  id: "wires",
  world: "wires",
  wipe: 9,
  focus: { mark: "die", of: "to" },
  edge: [2.2, 1.2, 0.4],
  build(r) {
    const w = new World();
    w.lo = [-20, -2, -20]; w.hi = [20, 24, 20];
    w.psoft = 0.4;
    const R = rng(29);
    const g = new Geo();
    const S = 16;
    // the transistors below, as a field of small bright gates
    g.box([0, -0.7, 0], [2 * S + 2, 0.8, 2 * S + 2], hex("#232a38"), M.metal, 0.2);
    for (let x = -S + 0.5; x < S; x += 0.94) for (let z = -S + 0.6; z < S; z += 1.3) if (R() < 0.8) g.box([x, -0.22, z], [0.3, 0.16, 0.9], R() < 0.5 ? hex("#4d4334") : hex("#2f3d55"), M.plastic, 0.04);
    let y = 0.18;
    const lines: { pts: V3[]; t: number }[] = [];
    let below: { axis: number; at: number; y: number }[] = [];
    for (let L = 0; L < 13; L++) {
      const t = 0.055 * Math.pow(1.33, L), pitch = t * (L < 4 ? 3.6 : 3.1), axis = L % 2;
      const here: { axis: number; at: number; y: number }[] = [];
      for (let p = -S + pitch / 2; p < S; p += pitch) {
        let s = -S + R() * 3;
        while (s < S - 0.5) {
          const len = Math.min(S - s, 1.5 + R() * (4 + L * 1.6));
          const gap = 0.25 + R() * (0.6 + t * 4);
          const col = L > 10 ? hex("#b9c0c8") : mix3(hex("#c9773c"), hex("#e2a064"), R());
          const size: V3 = axis ? [t * 1.1, t * 1.25, len] : [len, t * 1.25, t * 1.1];
          const at: V3 = axis ? [p, y, s + len / 2] : [s + len / 2, y, p];
          g.box(at, size, col, L > 10 ? M.metal : 14, t * 0.22);
          if (R() < (L > 4 ? 0.5 : 0.07)) lines.push({ pts: axis ? [[p, y + t * 0.75, s], [p, y + t * 0.75, s + len]] : [[s, y + t * 0.75, p], [s + len, y + t * 0.75, p]], t });
          s += len + gap;
        }
        here.push({ axis, at: p, y });
      }
      // vias down to the layer below
      if (below.length)
        for (let i = 0; i < Math.min(240, here.length * 4); i++) {
          const a = here[Math.floor(R() * here.length)], b = below[Math.floor(R() * below.length)];
          const x = a.axis ? a.at : b.at, z = a.axis ? b.at : a.at;
          g.box([x, (a.y + b.y) / 2, z], [t * 0.62, a.y - b.y, t * 0.62], hex("#d8b384"), 14, t * 0.1);
        }
      below = here;
      y += t * 1.25 * (L < 12 ? 1.0 : 1) + 0.055 * Math.pow(1.33, L + 1) * 1.6;
    }
    // the pads and solder bumps on top
    const top = y + 0.2;
    for (let x = -S + 3; x < S; x += 6.4)
      for (let z = -S + 3; z < S; z += 6.4) {
        g.cyl([x, top - 0.5, z], [x, top, z], 1.5, 1.5, 24, hex("#c9a25c"), M.gold);
        g.ball([x, top + 0.85, z], [1.35, 1.1, 1.35], 24, 16, hex("#c7ccd2"), M.metal);
      }
    r.batch(w, g);
    // signals running
    const run: any[] = [];
    for (const { pts, t } of lines) {
      if (t < 0.13 || R() < 0.45) continue;
      const col: V3 = R() < 0.82 ? [0.25, 0.85, 1.7] : [2.0, 0.85, 0.2];
      run.push(...streaks(pts, col, 1, Math.max(0.02, t * 0.2), 0.2 + R() * 0.45, Math.floor(R() * 1e6)));
    }
    w.parts.run = r.puffs(w, run, "signals");
    r.puffs(w, motes([0, 5, 0], [26, 12, 26], 300, 0.028, [0.7, 0.85, 1.0], 17));
    sweep(r, w, -1.15, 40);
    w.lamps = [{ p: [-8, 3, 8], s: 26, c: [0.3, 0.7, 1.0] }, { p: [9, 5, -6], s: 30, c: [1.0, 0.6, 0.25] }, { p: [0, top + 7, 12], s: 120, c: [1.0, 0.9, 0.75] }];
    w.marks = { base: [0, 0.4, 0], copper: [5, 2.6, 5], via: [-5, 4.6, 4], bump: [3, top + 1.9, 3] };
    return w;
  },
  look: (n) => studio(n, { ao: 1.0, glow: n ? 1.35 : 0.45, key: 0.8 }),
  cam(p, a) {
    const m = move([
      [0, [23, 10, 31], [0, 2.0, 2], 36],
      [0.35, [27, 13, 30], [0, 3.0, 0], 36],
      [0.68, [27, 19, 28], [0, 4.8, 0], 34],
      [1, [8, 58, 40], [0, 3, 0], 32],
    ], p);
    const c = frame(m, a, 0.3, 500, { ox: 0.24, oy: 0.3 });
    c.blur = 0.9 - 0.5 * p;
    c.focus = Math.hypot(...m.eye.map((v, i) => v - [2, 2, 12][i]));
    return c;
  },
};

// ---------------------------------------------------------------- the package, taken apart (1 unit = 1 cm)
export const chip: Scene = {
  id: "chip",
  world: "chip",
  wipe: 9,
  focus: { mark: "die", of: "to" },
  edge: [2.4, 0.9, 0.25],
  build(r) {
    const w = new World();
    w.lo = [-6.5, -2, -6.5]; w.hi = [6.5, 9, 6.5];
    w.soft = 3;
    const R = rng(61);
    const layers: ReturnType<Renderer["batch"]>[] = [];
    const layer = (g: Geo, par: [number, number, number, number] = [0, 0, 0, 0], kind: "solid" | "glass" = "solid") => {
      const b = r.batch(w, g, [place([0, 0, 0], 0, 1, [1, 1, 1], par)], kind);
      layers.push(b);
      return b;
    };
    // 0 the substrate, its balls and capacitors
    const sub = new Geo();
    sub.box([0, 0, 0], [6.4, 0.22, 6.4], hex("#1c4a2c"), M.plastic, 0.05);
    sub.box([0, 0.115, 0], [6.0, 0.012, 6.0], hex("#245c38"), M.board);
    for (let x = -2.9; x <= 2.9; x += 0.29) for (let z = -2.9; z <= 2.9; z += 0.29) sub.ball([x, -0.17, z], [0.09, 0.07, 0.09], 8, 6, hex("#c7ccd2"), M.metal);
    for (let i = 0; i < 260; i++) {
      const x = -2.9 + R() * 5.8, z = -2.9 + R() * 5.8;
      if (Math.abs(x) < 2.35 && Math.abs(z) < 2.35) continue;
      const lay = R() < 0.5;
      sub.box([x, 0.17, z], lay ? [0.2, 0.1, 0.1] : [0.1, 0.1, 0.2], hex("#a98150"), M.matte, 0.012);
      for (const d of [-1, 1]) sub.box([x + (lay ? d * 0.085 : 0), 0.17, z + (lay ? 0 : d * 0.085)], lay ? [0.035, 0.11, 0.105] : [0.105, 0.11, 0.035], C.white, M.metal);
    }
    for (const [x, z, wx, wz] of [[0, -3.0, 6.3, 0.22], [0, 3.0, 6.3, 0.22], [-3.0, 0, 0.22, 5.8], [3.0, 0, 0.22, 5.8]]) sub.box([x, 0.3, z], [wx, 0.34, wz], C.steel, M.metal, 0.05);
    layer(sub);
    // 1 the silicon interposer with its microbumps
    const inter = new Geo();
    inter.box([0, 0.3, 0], [4.5, 0.08, 4.5], hex("#3b4256"), M.metal, 0.02);
    for (let x = -2.1; x <= 2.1; x += 0.17) for (let z = -2.1; z <= 2.1; z += 0.17) inter.ball([x, 0.23, z], 0.036, 6, 4, hex("#d8b05c"), M.gold);
    for (let i = 0; i < 240; i++) inter.box([-2.15 + R() * 4.3, 0.345, -2.15 + R() * 4.3], [0.04 + R() * 0.5, 0.004, 0.012], hex("#c9a25c"), M.gold);
    layer(inter);
    // 2 the compute die and the memory beside it: five stacks and one blank to keep it level
    const die = new Geo();
    die.box([0, 0, 0], [4.3, 0.34, 3.6], C.chip, M.die, 0.015);
    const dieB = r.batch(w, die, [place([0, 0.45, 0], 0, [0.6, 0.62, 0.86], [1, 1, 1], [0, 1, 0, 0])]);
    const hbm = new Geo();
    let k = 0;
    for (const x of [-1.78, 1.78])
      for (const z of [-1.07, 0, 1.07]) {
        const blank = k++ === 5;
        for (let l = 0; l < 9; l++) hbm.box([x, 0.375 + l * 0.026, z], [0.86, 0.02, 0.98], blank ? hex("#8b9098") : l % 2 ? hex("#39435a") : hex("#1a1f2b"), M.metal, 0.004);
        hbm.box([x, 0.615, z], [0.82, 0.02, 0.94], blank ? hex("#9aa0a8") : hex("#232c3e"), blank ? M.metal : M.plastic, 0.004);
      }
    layer(hbm);
    // 3 the thermal paste
    const tim = new Geo();
    tim.box([0, 0.72, 0], [4.45, 0.035, 3.35], hex("#c3c7cc"), M.plastic, 0.01);
    layer(tim);
    // 4 the cold plate with its fins and fittings
    const plate = new Geo();
    plate.box([0, 0.9, 0], [5.6, 0.22, 5.0], C.copper, 14, 0.06);
    for (let x = -2.2; x <= 2.2; x += 0.14) plate.box([x, 1.2, 0], [0.05, 0.38, 3.9], C.copper, 14, 0.012);
    for (const [x, z, wx, wz] of [[0, -2.3, 5.6, 0.4], [0, 2.3, 5.6, 0.4], [-2.6, 0, 0.4, 4.2], [2.6, 0, 0.4, 4.2]]) plate.box([x, 1.24, z], [wx, 0.46, wz], C.copper, 14, 0.08);
    for (const [x, z] of [[-2.55, -2.25], [2.55, -2.25], [-2.55, 2.25], [2.55, 2.25]]) screw(plate, [x, 1.47, z], 0.14);
    layer(plate);
    // 5 the lid, clear, with the two fittings
    const lid = new Geo();
    lid.box([0, 1.56, 0], [5.0, 0.18, 4.6], hex("#bfe0ee"), M.glass, 0.08);
    const lidB = layer(lid, [0.03, 0, 0, 0], "glass");
    const fit = new Geo();
    for (const [z, col] of [[-1.55, C.blue], [1.55, C.red]] as [number, V3][]) {
      fit.cyl([0, 1.62, z], [0, 1.95, z], 0.36, 0.36, 24, C.steel, M.metal);
      fit.cyl([0, 1.78, z], [0, 1.88, z], 0.42, 0.42, 24, col, M.plastic);
      fit.cyl([0, 1.95, z], [0, 2.15, z], 0.26, 0.24, 20, C.steel, M.metal);
    }
    for (const [x, z, wx, wz] of [[0, -2.3, 5.0, 0.07], [0, 2.3, 5.0, 0.07], [-2.5, 0, 0.07, 4.6], [2.5, 0, 0.07, 4.6]]) fit.box([x, 1.56, z], [wx, 0.2, wz], C.steel, M.metal, 0.02);
    const fitB = layer(fit);
    w.parts.layers = [layers[0], layers[1], dieB, layers[2], layers[3], layers[4], lidB, fitB];
    // heat rising through the stack, coolant crossing the fins
    const heat: any[] = [], cool: any[] = [];
    for (let i = 0; i < 90; i++) {
      const x = -1.2 + R() * 2.4, z = -1.4 + R() * 2.8;
      heat.push({ a: [x, 0.55, z], b: [x, 1.0, z], c: [x, 1.5, z], col: [2.4, 0.75 + R() * 0.4, 0.12], phase: R(), size: 0.022, speed: 0.35 + R() * 0.4, kind: 1 });
    }
    for (let x = -2.13; x <= 2.14; x += 0.28)
      for (let j = 0; j < 4; j++) {
        const c: V3 = mix3([0.15, 0.7, 1.7], [2.0, 0.6, 0.12], (j + 0.5) / 4);
        cool.push({ a: [x, 1.3, -1.9 + j * 0.95], b: [x, 1.3, -1.9 + j * 0.95 + 0.47], c: [x, 1.3, -1.9 + j * 0.95 + 0.95], col: c, phase: R(), size: 0.03, speed: 0.6 + R() * 0.3, kind: 1 });
      }
    w.parts.heatUp = r.puffs(w, heat, "heatUp");
    w.parts.cool = r.puffs(w, cool, "cool");
    r.puffs(w, motes([0, 3, 0], [9, 5, 9], 160, 0.012, [0.8, 0.9, 1.0], 71));
    sweep(r, w, -0.95, 13);
    w.lamps = [{ p: [-4.5, 3.5, -3], s: 12, c: [0.45, 0.65, 1.0] }, { p: [4.5, 2.5, 3.5], s: 10, c: [1.0, 0.72, 0.45] }];
    w.marks = { substrate: [2.9, 0.3, 2.9], interposer: [2.25, 0.34, 2.25], die: [0, 0.6, 0], hbm: [1.78, 0.62, 1.07], tim: [2.2, 0.74, 1.6], plate: [2.8, 1.45, 2.4], lid: [2.4, 1.66, 2.2] };
    w.parts.base = { ...w.marks };
    return w;
  },
  look: (n) => studio(n, { ao: 0.55, key: 2.1 }),
  cam(p, a) {
    const m = move([
      [0, [3.0, 10.4, 9.6], [0, 0.7, 0], 34],
      [0.3, [9.6, 8.4, 9.6], [0, 2.5, 0], 36],
      [0.66, [12.6, 7.4, 6.8], [0, 3.1, 0], 36],
      [1, [8.4, 7.6, 11.8], [0, 3.0, 0], 36],
    ], p);
    const c = frame(m, a, 0.4, 200, { ox: 0.22, oy: 0.28 });
    c.blur = 0.5;
    c.focus = Math.hypot(...m.eye.map((v, i) => v - [0, 2.6, 0][i]));
    return c;
  },
  tick(r, w, p, _t, st) {
    w.lamps[0].s = st.night ? 34 : 12;
    w.lamps[1].s = st.night ? 28 : 10;
    // the stack comes apart, then settles a little before we leave
    const open = Math.min(1, Math.max(0, (p - 0.08) / 0.45));
    const e = open * open * (3 - 2 * open);
    const gaps = [0, 0.75, 1.5, 2.05, 2.75, 3.6, 4.55, 4.55];
    (w.parts.layers as { kind: string }[]).forEach((b: any, i) => {
      const dy = gaps[i] * e;
      if (i === 2) r.update(w, b, [place([0, 0.45 + dy, 0], 0, [0.6, 0.62, 0.86], [1, 1, 1], [0, 1, 0, 0])], true);
      else r.update(w, b, [place([0, dy, 0], 0, 1, [1, 1, 1], [i === 6 ? 0.03 : 0, 0, 0, 0])], true);
    });
    const base = w.parts.base as Record<string, V3>;
    const lift: Record<string, number> = { substrate: 0, interposer: 0.75, die: 1.5, hbm: 2.05, tim: 2.75, plate: 3.6, lid: 4.55 };
    for (const k of Object.keys(base)) w.marks[k] = [base[k][0], base[k][1] + lift[k] * e, base[k][2]];
    (w.parts.heatUp as any).amount = 1 - e * 0.85;
    (w.parts.cool as any).amount = 1 - e;
    w.heat = 0.85;
  },
};
